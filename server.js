// ANTARCTIC EXPRESS - Servidor Web Service (Render)
// Serve o jogo (ficheiros estáticos) E o multijogador real por WebSocket em /ws.
// Substitui os "bots" falsos: os jogadores na mesma sala (código de 6 dígitos) veem-se uns aos
// outros em tempo real. Isto corre como "Web Service" no Render, não como "Static Site",
// porque um Static Site não consegue manter ligações WebSocket persistentes.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8'
};

// ---- Servidor HTTP: ficheiros estáticos do jogo ----
const server = http.createServer((req, res) => {
  let reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.normalize(path.join(ROOT, reqPath));

  // Nunca servir fora da pasta do projeto
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 - Não encontrado');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

// ---- Servidor WebSocket: salas por código de 6 dígitos ----
const wss = new WebSocketServer({ server, path: '/ws' });

/** rooms: Map<code, { config, players: Map<id, {ws, name, avatar, state}> }> */
const rooms = new Map();
let nextId = 1;

function getRoom(code) {
  if (!rooms.has(code)) rooms.set(code, { config: {}, players: new Map() });
  return rooms.get(code);
}

function broadcastRoomState(code) {
  const room = rooms.get(code);
  if (!room) return;
  const players = [...room.players.entries()].map(([id, p]) => ({
    id, name: p.name, x: p.state.x, depth: p.state.depth,
    anim: p.state.anim, frame: p.state.frame, facing: p.state.facing, hp: p.state.hp
  }));
  const payload = JSON.stringify({ type: 'state', players });
  room.players.forEach(p => { if (p.ws.readyState === 1) p.ws.send(payload); });
}

wss.on('connection', (ws) => {
  const id = 'p' + (nextId++);
  let myRoomCode = null;

  ws.send(JSON.stringify({ type: 'welcome', id }));

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (e) { return; }

    if (msg.type === 'join') {
      const code = String(msg.room || '').slice(0, 6);
      if (!/^\d{6}$/.test(code)) return;
      myRoomCode = code;
      const room = getRoom(code);
      room.players.set(id, { ws, name: msg.name || id, avatar: msg.avatar || null, state: {} });
      ws.send(JSON.stringify({ type: 'room_config', config: room.config }));
      broadcastRoomState(code);
    } else if (msg.type === 'config' && myRoomCode) {
      // Anfitrião define dificuldade / PvP / opções da partida para quem entra depois
      const room = getRoom(myRoomCode);
      room.config = { diff: msg.diff, pvp: msg.pvp, mod: msg.mod };
      room.players.forEach(p => { if (p.ws.readyState === 1) p.ws.send(JSON.stringify({ type: 'room_config', config: room.config })); });
    } else if (msg.type === 'state' && myRoomCode) {
      const room = rooms.get(myRoomCode);
      if (!room || !room.players.has(id)) return;
      room.players.get(id).state = { x: msg.x, depth: msg.depth, anim: msg.anim, frame: msg.frame, facing: msg.facing, hp: msg.hp };
      broadcastRoomState(myRoomCode);
    }
  });

  ws.on('close', () => {
    if (!myRoomCode) return;
    const room = rooms.get(myRoomCode);
    if (!room) return;
    room.players.delete(id);
    if (room.players.size === 0) rooms.delete(myRoomCode);
    else broadcastRoomState(myRoomCode);
  });
});

server.listen(PORT, () => {
  console.log(`Antarctic Express a correr em http://localhost:${PORT} (WebSocket em /ws)`);
});
