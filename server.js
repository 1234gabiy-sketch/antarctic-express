"use strict";

const express = require("express");
const helmet = require("helmet");
const path = require("node:path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MAX_ATTEMPTS = 3;
const ACCEPT_SCORE = 70;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const API_BASE = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
const WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT = 8;
const rateBuckets = new Map();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: "24kb", strict: true }));

function rateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  let bucket = rateBuckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    rateBuckets.set(key, bucket);
  }

  bucket.count += 1;
  res.set("RateLimit-Limit", String(RATE_LIMIT));
  res.set("RateLimit-Remaining", String(Math.max(0, RATE_LIMIT - bucket.count)));

  if (bucket.count > RATE_LIMIT) {
    return res.status(429).json({
      error: "Limite temporário atingido. Tenta novamente mais tarde."
    });
  }

  if (rateBuckets.size > 2000) {
    for (const [ip, item] of rateBuckets) {
      if (now >= item.resetAt) rateBuckets.delete(ip);
    }
  }
  next();
}

function safeText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function parseJson(text) {
  if (typeof text !== "string") return null;
  const cleaned = text.trim()
    .replace(/^\uFEFF/, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

async function askModel({ system, user, maxTokens = 700, json = false }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada no servidor.");

  const response = await fetch(`${API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.2,
      max_tokens: maxTokens,
      ...(json ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ]
    })
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.error && payload.error.message
      ? payload.error.message
      : `Fornecedor de IA respondeu com HTTP ${response.status}`;
    throw new Error(message);
  }

  const output = payload.choices?.[0]?.message?.content;
  if (typeof output !== "string" || !output.trim()) {
    throw new Error("O modelo devolveu uma resposta vazia.");
  }
  return output.trim();
}

function buildFallback(task, format) {
  const safeTask = task.replace(/[\r\n]+/g, " ").slice(0, 240);
  if (format === "json") {
    return JSON.stringify({
      status: "fallback",
      message: "IA indisponível. Pedido guardado para implementação manual.",
      requestedTask: safeTask
    }, null, 2);
  }
  if (format === "code") {
    return [
      "// Fallback Megazord: a API de IA não está configurada ou está indisponível.",
      "// Define OPENAI_API_KEY no ambiente do servidor para ativar os agentes.",
      `// Pedido: ${safeTask.replace(/\*\//g, "* /")}`,
      "throw new Error('Megazord indisponível: configurar OPENAI_API_KEY.');"
    ].join("\n");
  }
  return [
    "MEGAZORD EM MODO FALLBACK",
    "A IA não está configurada ou não respondeu.",
    `Pedido recebido: ${safeTask}`,
    "Configura OPENAI_API_KEY nas Environment Variables do Render."
  ].join("\n");
}

async function runMegazord({ task, context, format }) {
  const chiefRaw = await askModel({
    maxTokens: 350,
    json: true,
    system: [
      "És a IA CHEFE do Megazord, um orquestrador de tarefas de software.",
      "Devolve apenas JSON válido com: objective (string), steps (array de strings, máximo 5), constraints (array de strings), expected_output (string).",
      "Sê económico. Não inventes requisitos. Preserva a estrutura e as tecnologias fornecidas."
    ].join(" "),
    user: JSON.stringify({ task, context, format })
  });

  const plan = parseJson(chiefRaw);
  if (!plan || typeof plan.objective !== "string" || !Array.isArray(plan.steps)) {
    throw new Error("A IA Chefe devolveu um plano inválido.");
  }

  let best = null;
  let lastAudit = null;
  const history = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const specialistOutput = await askModel({
      maxTokens: format === "code" ? 1400 : 1000,
      system: [
        "És a IA ESPECIALISTA. Produz o resultado solicitado sem introduções, sem explicações exteriores e sem texto de conversa.",
        "Segue o plano e o contexto. Se o formato for code, devolve código completo e executável, sem omissões.",
        "Nunca incluas chaves, tokens, passwords ou credenciais reais. Usa variáveis de ambiente para segredos.",
        "Não afirmes que executaste testes que não executaste."
      ].join(" "),
      user: JSON.stringify({
        task,
        context,
        format,
        plan,
        attempt,
        previousAudit: lastAudit,
        instruction: attempt === 1
          ? "Gera a primeira versão."
          : "Corrige apenas os problemas apontados pelo Fiscal. Preserva o que já funciona."
      })
    });

    const auditRaw = await askModel({
      maxTokens: 300,
      json: true,
      system: [
        "És a IA FISCAL. Aplica a Regra da Banana Torta.",
        "Aceita resultados com pelo menos 70 pontos em 100 se forem funcionalmente utilizáveis.",
        "REJEITA apenas se estiver partido, não responder ao pedido ou estiver totalmente errado.",
        "Não exijas perfeição, refatorações cosméticas ou melhorias opcionais.",
        "Devolve apenas JSON válido: score (0-100), accepted (boolean), broken (boolean), totally_wrong (boolean), issues (array de strings), correction_prompt (string).",
        "Se o resultado for utilizável, accepted deve ser true. Não confundas falta de testes executados com código partido."
      ].join(" "),
      user: JSON.stringify({ task, format, plan, candidate: specialistOutput })
    });

    const audit = parseJson(auditRaw) || {
      score: 70,
      accepted: true,
      broken: false,
      totally_wrong: false,
      issues: ["Fiscal devolveu JSON inválido; aplicada aceitação tolerante."],
      correction_prompt: ""
    };

    const score = Math.max(0, Math.min(100, Number(audit.score) || 0));
    const accepted = audit.accepted === true || (
      score >= ACCEPT_SCORE && audit.broken !== true && audit.totally_wrong !== true
    );

    const candidate = {
      output: specialistOutput,
      score,
      attempt,
      accepted,
      audit: {
        broken: audit.broken === true,
        totally_wrong: audit.totally_wrong === true,
        issues: Array.isArray(audit.issues) ? audit.issues.slice(0, 8) : []
      }
    };

    history.push({
      attempt,
      score,
      accepted,
      issues: candidate.audit.issues
    });

    if (!best || candidate.score > best.score) best = candidate;
    lastAudit = {
      score,
      accepted,
      issues: candidate.audit.issues,
      correction_prompt: safeText(audit.correction_prompt, 1500)
    };

    if (accepted) {
      best = candidate;
      break;
    }
  }

  return {
    status: best.accepted ? "accepted" : "best-effort",
    output: best.output,
    score: best.score,
    attempts: history.length,
    maxAttempts: MAX_ATTEMPTS,
    plan,
    audit: best.audit,
    history
  };
}

// A aplicação atual continua a ser servida como ficheiros estáticos.
// Lista explícita para nunca publicar server.js, package.json ou ficheiros .env.
const publicFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/game.js", ["game.js", "text/javascript; charset=utf-8"]],
  ["/audio.js", ["audio.js", "text/javascript; charset=utf-8"]]
]);

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "antarctic-express-megazord",
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    model: MODEL,
    maxAttempts: MAX_ATTEMPTS
  });
});

app.post("/api/megazord", rateLimit, async (req, res) => {
  const task = safeText(req.body?.task, 12000);
  const context = safeText(req.body?.context, 12000);
  const format = ["text", "code", "json"].includes(req.body?.format)
    ? req.body.format
    : "code";

  if (task.length < 3) {
    return res.status(400).json({ error: "O campo task precisa de pelo menos 3 caracteres." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      status: "fallback",
      output: buildFallback(task, format),
      attempts: 0,
      maxAttempts: MAX_ATTEMPTS,
      error: "OPENAI_API_KEY não configurada."
    });
  }

  try {
    const result = await runMegazord({ task, context, format });
    return res.json(result);
  } catch (error) {
    console.error("[Megazord]", error.message);
    return res.status(502).json({
      status: "fallback",
      output: buildFallback(task, format),
      attempts: 0,
      maxAttempts: MAX_ATTEMPTS,
      error: "Falha na cadeia de agentes. Foi aplicado o fallback seguro."
    });
  }
});

app.get("*", (req, res) => {
  const entry = publicFiles.get(req.path);
  if (!entry) return res.status(404).type("text").send("Not found");
  res.type(entry[1]).sendFile(path.join(__dirname, entry[0]));
});

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ error: "JSON inválido." });
  }
  console.error("[Server]", error.message);
  return res.status(500).json({ error: "Erro interno do servidor." });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Antarctic Express + Megazord ativo na porta ${PORT}`);
});