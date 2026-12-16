import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMegazord } from "./agents/megazord.js";
import { getAIConfig } from "./agents/llm.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 32 * 1024;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};
const rateBuckets = new Map();

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

function rateLimited(req) {
  const key = req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { start: now, count: 0 };
  if (now - bucket.start > 60_000) {
    bucket.start = now;
    bucket.count = 0;
  }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  if (rateBuckets.size > 2000) {
    for (const [ip, item] of rateBuckets) if (now - item.start > 60_000) rateBuckets.delete(ip);
  }
  return bucket.count > 12;
}

async function readJSON(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > MAX_BODY) {
      const error = new Error("Pedido demasiado grande.");
      error.status = 413;
      throw error;
    }
  }
  try {
    return JSON.parse(raw || "{}");
  } catch {
    const error = new Error("JSON inválido.");
    error.status = 400;
    throw error;
  }
}

async function serveStatic(req, res, pathname) {
  const requested = pathname === "/" ? "/index.html" : decodeURIComponent(pathname);
  const filePath = path.resolve(ROOT, "." + requested);
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, "index.html")) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("Not a file");
    const body = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY"
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    return send(res, 200, {
      ok: true,
      service: "antarctic-express-megazord",
      aiConfigured: Boolean(getAIConfig().apiKey),
      maxAttempts: 3
    });
  }

  if (url.pathname === "/api/megazord" && req.method === "POST") {
    if (rateLimited(req)) return send(res, 429, { error: "Limite temporário atingido. Tenta novamente dentro de um minuto." });
    if (!req.headers["content-type"]?.includes("application/json")) {
      return send(res, 415, { error: "Usa Content-Type: application/json." });
    }

    try {
      const body = await readJSON(req);
      const task = typeof body.task === "string" ? body.task.trim() : "";
      const context = typeof body.context === "string" ? body.context.trim() : "";
      if (!task || task.length > 8000 || context.length > 12000) {
        return send(res, 400, { error: "task obrigatório (máx. 8000 caracteres); context até 12000." });
      }
      const result = await runMegazord({ task, context });
      return send(res, 200, result);
    } catch (error) {
      const status = error.code === "AI_NOT_CONFIGURED" ? 503 : (error.status || 502);
      return send(res, status, {
        error: status === 503 ? "IA não configurada. Define AI_API_KEY nas Environment Variables do Render." : error.message,
        code: error.code || "MEGAZORD_ERROR"
      });
    }
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD, POST" });
    return res.end("Method Not Allowed");
  }
  return serveStatic(req, res, url.pathname);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`ANTARCTIC EXPRESS + MEGAZORD a ouvir na porta ${PORT}`);
});

process.on("SIGTERM", () => server.close(() => process.exit(0)));
