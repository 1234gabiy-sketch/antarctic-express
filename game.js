// ANTARCTIC EXPRESS: RUMO A EUROPA - Motor 2D Lateral (Canvas, pixel art) + Lógica de Jogo
// Vista: terceira pessoa, lateral, com perspetiva ligeiramente de cima (parede atrás/acima, chão em baixo)

const STAGES = [
  { id: 1, name: "SETOR 1: ESTAÇÃO MCMURDO", tracks: true, boss: "URSO POLAR CIBERNÉTICO", sky: "#1e3a5f", ground: "#9fb4c9" },
  { id: 2, name: "SETOR 2: PLANÍCIE DE ROSS", tracks: true, boss: "ENXAME DE DRONES GLACIAIS", sky: "#1d4ed8", ground: "#b7c6d9" },
  { id: 3, name: "SETOR 3: MONTES TRANSANTÁRTICOS", tracks: true, boss: "TITÃ DE GRANITO CONGELADO", sky: "#334155", ground: "#8fa0b3" },
  { id: 4, name: "SETOR 4: ABISMO VOSTOK", tracks: true, boss: "VERME DO LAGO SUBGLACIAL", sky: "#172033", ground: "#5c6c80" },
  { id: 5, name: "SETOR 5: AURORA MAGNÉTICA", tracks: true, boss: "SENTINELA AURORA-X", sky: "#07362b", ground: "#7fae95", aurora: true },
  { id: 6, name: "SETOR 6: CÂNION DO FIM DO MUNDO", tracks: true, boss: "GUARDIÃO DO ÚLTIMO CARRIL", sky: "#3a1030", ground: "#b98fae", aurora: true },
  { id: 7, name: "SETOR 7: PONTE DE GELO INTERPLANETÁRIA", tracks: false, boss: "COLOSSO DA PONTE ORBITAL", sky: "#1e1b4b", ground: "#a6b3e8" },
  { id: 8, name: "SETOR 8: MAR CONGELADO DE JÚPITER", tracks: false, boss: "ARRAIA CÓSMICA DE GELO", sky: "#452007", ground: "#e0ad7a" },
  { id: 9, name: "SETOR 9: CROSTA EXTERIOR DE EUROPA", tracks: false, boss: "COLOSSO DE EUROPA", sky: "#172554", ground: "#8fc3e8" },
  { id: 10, name: "SETOR 10: TÚNEL ABISSAL DE EUROPA", tracks: false, boss: "LEVIATÃ DO NÚCLEO DE EUROPA", sky: "#020617", ground: "#123049", tunnel: true }
];

const STAGE_SECONDS = 120; // cada setor dura exatamente 2 minutos de condução contínua
const SAFEZONE_AT = 60;    // área segura/loja ao meio da fase (120 -> 60 restantes)
const SAFEZONE_WINDOW = 20; // segundos de janela em que a loja está acessível

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// ==================== 20 CLASSES DE AVATAR (raridade ponderada) ====================
// peso = 1/denom; comuns 1/10, raros 1/30, épicos 1/60, míticos 1/100, secreto 1/455
const CLASSES = [
  { id: 'fogueiro', name: 'Fogueiro', rarity: 'comum', denom: 10, desc: 'Combustível rende +15%.', bonus: { fuelEff: 0.15 } },
  { id: 'batedor', name: 'Batedor de Gelo', rarity: 'comum', denom: 10, desc: '+10% velocidade de movimento.', bonus: { speed: 0.10 } },
  { id: 'atirador', name: 'Atirador Nortenho', rarity: 'comum', denom: 10, desc: '+10% cadência de tiro.', bonus: { fireRate: 0.10 } },
  { id: 'ferreiro', name: 'Ferreiro de Bordo', rarity: 'comum', denom: 10, desc: 'Melhorias do comboio custam -1 sucata.', bonus: { repairDiscount: 1 } },
  { id: 'cacador', name: 'Caçador de Criaturas', rarity: 'comum', denom: 10, desc: '+15% sucata largada por inimigos.', bonus: { scrapDrop: 0.15 } },
  { id: 'explorador', name: 'Explorador Ártico', rarity: 'comum', denom: 10, desc: '+1 slot inicial na mochila.', bonus: { backpack: 1 } },
  { id: 'mercador', name: 'Mercador Ambulante', rarity: 'comum', denom: 10, desc: 'Preços na loja -10%.', bonus: { shopDiscount: 0.10 } },
  { id: 'resistente', name: 'Peito-de-Ferro', rarity: 'comum', denom: 10, desc: '+15 vida máxima.', bonus: { maxHp: 15 } },
  { id: 'recruta', name: 'Recruta Veterano', rarity: 'comum', denom: 10, desc: 'Começa com +10 moedas.', bonus: { startCoins: 10 } },
  { id: 'engenheiro', name: 'Engenheiro Júnior', rarity: 'comum', denom: 10, desc: 'Combustível gasto -10%.', bonus: { fuelEff: 0.10 } },
  { id: 'piromante', name: 'Piromante', rarity: 'raro', denom: 30, desc: 'Lança-chamas causa +25% dano.', bonus: { flameDmg: 0.25 } },
  { id: 'duelista', name: 'Duelista Polar', rarity: 'raro', denom: 30, desc: '+20% dano de carabina.', bonus: { rifleDmg: 0.20 } },
  { id: 'sobrevivente', name: 'Sobrevivente Nato', rarity: 'raro', denom: 30, desc: '+25 vida máxima, regenera devagar.', bonus: { maxHp: 25, regen: 0.5 } },
  { id: 'saqueador', name: 'Saqueador de Gelo', rarity: 'raro', denom: 30, desc: '+30% sucata e moedas de saque.', bonus: { scrapDrop: 0.3, coinDrop: 0.3 } },
  { id: 'maquinista_chefe', name: 'Maquinista-Chefe', rarity: 'epico', denom: 60, desc: 'Condução mais eficiente: combustível -20%.', bonus: { fuelEff: 0.2 } },
  { id: 'cacador_elite', name: 'Caçador de Elite', rarity: 'epico', denom: 60, desc: '+35% dano em todas as armas.', bonus: { allDmg: 0.35 } },
  { id: 'guardiao', name: 'Guardião do Comboio', rarity: 'epico', denom: 60, desc: '+40 vida máxima, -15% dano recebido.', bonus: { maxHp: 40, dmgReduction: 0.15 } },
  { id: 'lenda_glacial', name: 'Lenda Glacial', rarity: 'mitico', denom: 100, desc: '+25% velocidade e +50% cadência de tiro.', bonus: { speed: 0.25, fireRate: 0.5 } },
  { id: 'arcano_europa', name: 'Arcano de Europa', rarity: 'mitico', denom: 100, desc: 'O combustível nunca desce abaixo de 20%.', bonus: { fuelFloor: 20 } },
  { id: 'herdeiro_leviata', name: 'Herdeiro do Leviatã', rarity: 'secreto', denom: 455, desc: 'LENDÁRIO: +50% dano, +30% velocidade e cadência, +60 vida.', bonus: { allDmg: 0.5, speed: 0.3, fireRate: 0.3, maxHp: 60, fuelEff: 0.3 } }
];
const RARITY_COLORS = { comum: '#94a3b8', raro: '#38bdf8', epico: '#a855f7', mitico: '#f97316', secreto: '#facc15' };

function rollClass() {
  const weights = CLASSES.map(c => 1 / c.denom);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < CLASSES.length; i++) {
    r -= weights[i];
    if (r <= 0) return CLASSES[i];
  }
  return CLASSES[CLASSES.length - 1];
}
function getClassById(id) { return CLASSES.find(c => c.id === id) || CLASSES[0]; }
function getClassBonus() { return getClassById(avatarConfig.classId).bonus || {}; }

// Carteira persistente da conta (moedas e sucata acumuladas fora das corridas) + giros de classe.
// "Moeda-sucata" = a média entre as duas, usada só para pagar giros de classe extra.
let wallet = { coins: 0, scrap: 0, freeRerollUsed: false };
const REROLL_COST = 100;

function loadWallet() {
  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (currentUser && db[currentUser] && db[currentUser].wallet) {
    wallet = Object.assign({ coins: 0, scrap: 0, freeRerollUsed: false }, db[currentUser].wallet);
  } else {
    wallet = { coins: 0, scrap: 0, freeRerollUsed: false };
  }
}

function saveWallet() {
  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (currentUser && db[currentUser]) {
    db[currentUser].wallet = wallet;
    localStorage.setItem('ae_users', JSON.stringify(db));
  }
}

function bankRunEarnings() {
  wallet.coins += Math.round(gameState.coins);
  wallet.scrap += Math.round(gameState.scrap);
  saveWallet();
}

// Estado Global do Utilizador e Definições
let currentUser = null;
let authMode = 'login';
let settings = {
  sound: true, controls: 'auto', gameMode: 'campaign', sensitivity: 5,
  mods: { infiniteCoal: false, doubleDamage: false, permaBlizzard: false, lowGravity: false, fastEnemies: false, richDrops: false }
};

let avatarConfig = {
  head: '#c98a6b',   // tom de pele
  torso: '#8f2f3d',  // cor do casaco (rampa "cloth")
  arms: '#5fa8c9',   // tom dos óculos de neve (rampa "ice")
  legs: '#6b4532',   // cor das calças/botas (rampa "leather")
  hat: 'ushanka',
  classId: 'fogueiro'
};

// Estado Multijogador
let activeRoom = null;
let mockRooms = [
  { code: '104928', name: 'Expresso Luso-Polar', diff: 'normal', pvp: 'off', mod: 'standard', players: ['CapitãoTuga', 'GeloMan'] },
  { code: '774120', name: 'Caçadores de Europa', diff: 'hard', pvp: 'on', mod: 'blizzard', players: ['ProRobloxPT'] }
];

// ==================== LIGAÇÃO MULTIJOGADOR REAL (WebSocket, opcional) ====================
// Quando este site corre como Web Service no Render (ver server.js), liga-se automaticamente
// ao mesmo anfitrião em /ws. Se o servidor não existir (ex.: ainda em Static Site), falha em
// silêncio e o jogo continua em solo sem "bots" falsos.
const MultiplayerClient = {
  ws: null, connected: false, remotePlayers: {}, myId: null,
  connect(roomCode) {
    try {
      const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
      this.ws = new WebSocket(proto + location.host + '/ws');
      this.ws.onopen = () => {
        this.connected = true;
        this.send({ type: 'join', room: roomCode, name: currentUser, avatar: avatarConfig });
      };
      this.ws.onmessage = (ev) => {
        try { this.handleMessage(JSON.parse(ev.data)); } catch (e) { /* ignore */ }
      };
      this.ws.onclose = () => { this.connected = false; this.remotePlayers = {}; };
      this.ws.onerror = () => { this.connected = false; };
    } catch (e) { this.connected = false; }
  },
  handleMessage(msg) {
    if (msg.type === 'welcome') this.myId = msg.id;
    else if (msg.type === 'state') {
      const next = {};
      (msg.players || []).forEach(p => { if (p.id !== this.myId) next[p.id] = p; });
      this.remotePlayers = next;
    } else if (msg.type === 'room_config' && activeRoom) {
      Object.assign(activeRoom, msg.config);
    }
  },
  send(obj) { if (this.ws && this.connected) { try { this.ws.send(JSON.stringify(obj)); } catch (e) {} } },
  sendState() {
    this.send({ type: 'state', x: player.x, depth: player.depth, anim: player.anim, frame: player.frame, facing: player.facing, hp: gameState.playerHp });
  },
  disconnect() { if (this.ws) { try { this.ws.close(); } catch (e) {} } this.ws = null; this.connected = false; this.remotePlayers = {}; }
};

// ==================== CARREGAMENTO DE SPRITES (gerados no Pixelwright) ====================
const SPRITE_BASE = 'assets/sprites/maquinista/';
const ANIM_FRAMES = { idle: 4, walk: 11, jump: 4, shoot: 5 };
const rawSprites = {}; // nome -> [Image,...]
const spriteLoadPromises = [];

Object.entries(ANIM_FRAMES).forEach(([anim, count]) => {
  rawSprites[anim] = [];
  for (let i = 0; i < count; i++) {
    const img = new Image();
    const p = new Promise(res => { img.onload = res; img.onerror = res; });
    img.src = `${SPRITE_BASE}${anim}_${String(i).padStart(2, '0')}.png`;
    rawSprites[anim].push(img);
    spriteLoadPromises.push(p);
  }
});

function loadSingle(path) {
  const img = new Image();
  spriteLoadPromises.push(new Promise(res => { img.onload = res; img.onerror = res; }));
  img.src = path;
  return img;
}

const bgImage = loadSingle('assets/scene/vagao_background.png');
const locoImage = loadSingle('assets/sprites/locomotiva/locomotiva.png');
const railImage = loadSingle('assets/tiles/trilhos.png');
const enemyImage = loadSingle('assets/sprites/espectro/idle_00.png');
const ICONS = {
  coal: loadSingle('assets/sprites/icones/carvao.png'),
  scrap: loadSingle('assets/sprites/icones/sucata.png'),
  shovel: loadSingle('assets/sprites/icones/pa.png'),
  corpse: loadSingle('assets/sprites/icones/corpo_combustivel.png'),
  coin: loadSingle('assets/sprites/icones/moeda.png')
};

// Rampas de cor originais do pixel art (para recoloração por canvas, cores aproximadas em RGB)
const RAMPS = {
  cloth: [[90, 31, 46], [143, 47, 61], [196, 72, 63]],   // casaco (torso/braço/manga)
  leather: [[62, 42, 34], [107, 69, 50]],                 // calças, botas e capuz
  ice: [[42, 106, 143], [95, 168, 201], [169, 220, 239]], // óculos de neve
  skin: [[140, 90, 74], [201, 138, 107], [236, 192, 160]] // pele
};

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function deriveRamp(baseHex, originalRamp) {
  const base = hexToRgb(baseHex);
  const mid = originalRamp[Math.floor(originalRamp.length / 2)];
  return originalRamp.map(step => {
    const factor = (step[0] + step[1] + step[2]) / (mid[0] + mid[1] + mid[2] || 1);
    return [
      clamp(Math.round(base[0] * factor), 0, 255),
      clamp(Math.round(base[1] * factor), 0, 255),
      clamp(Math.round(base[2] * factor), 0, 255)
    ];
  });
}

function colorDist(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

function recolorFrame(img, cfg) {
  const off = document.createElement('canvas');
  off.width = img.width || 32;
  off.height = img.height || 32;
  const ictx = off.getContext('2d');
  if (!img.complete || img.naturalWidth === 0) return off;
  ictx.drawImage(img, 0, 0);
  const data = ictx.getImageData(0, 0, off.width, off.height);
  const px = data.data;

  const clothRamp = deriveRamp(cfg.torso, RAMPS.cloth);
  const leatherRamp = deriveRamp(cfg.legs, RAMPS.leather);
  const iceRamp = deriveRamp(cfg.arms, RAMPS.ice);
  const skinRamp = deriveRamp(cfg.head, RAMPS.skin);

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const cur = [px[i], px[i + 1], px[i + 2]];
    let bestDist = 26, bestRamp = null, bestIdx = -1;
    [[RAMPS.cloth, clothRamp], [RAMPS.leather, leatherRamp], [RAMPS.ice, iceRamp], [RAMPS.skin, skinRamp]].forEach(([orig, derived]) => {
      orig.forEach((step, idx) => {
        const d = colorDist(cur, step);
        if (d < bestDist) { bestDist = d; bestRamp = derived; bestIdx = idx; }
      });
    });
    if (bestRamp) {
      px[i] = bestRamp[bestIdx][0];
      px[i + 1] = bestRamp[bestIdx][1];
      px[i + 2] = bestRamp[bestIdx][2];
    }
  }
  ictx.putImageData(data, 0, 0);
  return off;
}

let tintedCache = {};
function invalidateTint() { tintedCache = {}; }
function getTintedFrame(anim, i) {
  const key = anim + '_' + i;
  if (!tintedCache[key]) tintedCache[key] = recolorFrame(rawSprites[anim][i], avatarConfig);
  return tintedCache[key];
}

// ==================== MOTOR 2D E ESTADO DE JOGO ====================
let canvas, ctx;
let previewCanvas, previewCtx, editorCanvas, editorCtx;
let lastTime = 0;
let bgScrollX = 0;

const DRIVE_X = 0.5;     // posição relativa da alavanca de condução (centro do comboio, "no meio")
const FURNACE_X = 0.14;  // posição relativa da fornalha

const ITEM_SLOTS_BASE = 5; // mochila clássica de 5 slots (carvão / combustível de corpos)

function freshGameState() {
  return {
    running: false, paused: false, mode: 'solo',
    stageIndex: 0,
    phase: 'boarding',      // boarding -> driving -> (safezone) -> boss
    stageTimer: STAGE_SECONDS,
    safezoneUsed: false, shopOpen: false,
    driving: false, cabOpen: false,
    throttle: 70, speedCap: 100, brake: false,
    trainSpeed: 90,
    coalFuel: 75, playerHp: 100, playerMaxHp: 100,
    scrap: 3, coins: 0,
    inventory: [{ type: 'coal', qty: 4 }],
    maxSlots: ITEM_SLOTS_BASE,
    weaponSlots: ['shovel'],   // começa só com a pá; carabina/lança-chamas desbloqueiam-se na loja
    weaponIndex: 0, weaponLevel: 1,
    kills: 0, blizzard: false,
    bossActive: false, boss: null,
    enemies: [], pickups: [], projectiles: [], teammates: []
  };
}
let gameState = freshGameState();

const player = {
  x: 0.5, y: 0, vy: 0, onGround: true,
  depth: 1,          // 0 = junto ao exterior/parapeito, 1 = junto à parede (também "para cima/baixo")
  facing: 1, anim: 'idle', frame: 0, frameTimer: 0, moving: false,
  keys: {}, joyX: 0, joyY: 0, firing: false, fireCooldown: 0
};

// ==================== AUTENTICAÇÃO E PERSISTÊNCIA ====================
function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById('tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('auth-error').textContent = '';
}

function handleAuthSubmit() {
  const user = document.getElementById('auth-username').value.trim();
  const pass = document.getElementById('auth-password').value.trim();
  const err = document.getElementById('auth-error');

  if (user.length < 3 || pass.length < 3) {
    err.textContent = 'O nome e a palavra-passe precisam de pelo menos 3 caracteres!';
    return;
  }

  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (authMode === 'register') {
    if (db[user]) { err.textContent = 'Esse nome de maquinista já existe!'; return; }
    db[user] = { pass, avatar: avatarConfig };
    localStorage.setItem('ae_users', JSON.stringify(db));
  } else {
    if (!db[user] || db[user].pass !== pass) { err.textContent = 'Conta não encontrada ou palavra-passe incorreta!'; return; }
    if (db[user].avatar) avatarConfig = Object.assign({}, avatarConfig, db[user].avatar);
  }
  loginSuccess(user);
}

function quickGuestLogin() { loginSuccess('Maquinista_' + Math.floor(100 + Math.random() * 899)); }

function loginSuccess(username) {
  currentUser = username;
  document.getElementById('display-username').textContent = username;
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
  window.soundFX.init();
  initAvatarPreviews();
  loadWallet();
  updateClassBadge();
}

function logoutUser() {
  currentUser = null;
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

// ==================== CLASSES DO AVATAR ====================
function updateClassBadge() {
  const cls = getClassById(avatarConfig.classId);
  const el = document.getElementById('class-badge');
  if (!el) return;
  el.textContent = `${cls.name} (${cls.rarity.toUpperCase()})`;
  el.style.color = RARITY_COLORS[cls.rarity];
  const desc = document.getElementById('class-desc');
  if (desc) desc.textContent = cls.desc;
  const wc = document.getElementById('wallet-coins'); if (wc) wc.textContent = wallet.coins;
  const ws = document.getElementById('wallet-scrap'); if (ws) ws.textContent = wallet.scrap;
  const btn = document.getElementById('reroll-btn');
  if (btn) {
    if (!wallet.freeRerollUsed) {
      btn.textContent = '🎲 GIRO DE CLASSE (1 grátis)';
      btn.disabled = false;
    } else {
      const hybrid = Math.floor((wallet.coins + wallet.scrap) / 2);
      btn.textContent = `🎲 GIRO DE CLASSE (custa 100 moeda-sucata, tens ${hybrid})`;
      btn.disabled = hybrid < REROLL_COST;
    }
  }
}

// Giros de classe: começas com 1 grátis; depois cada giro custa 100 de "moeda-sucata"
// (a média entre as moedas e a sucata da tua carteira persistente), pago igualmente dos dois.
function rerollAvatarClass() {
  const resultEl = document.getElementById('class-roll-result');
  if (!wallet.freeRerollUsed) {
    wallet.freeRerollUsed = true;
  } else {
    const hybrid = Math.floor((wallet.coins + wallet.scrap) / 2);
    if (hybrid < REROLL_COST) {
      if (resultEl) resultEl.innerHTML = `<span style="color:#f87171">Precisas de 100 de moeda-sucata (média de moedas+sucata). Tens ${hybrid}. Joga mais corridas!</span>`;
      return;
    }
    wallet.coins = Math.max(0, wallet.coins - REROLL_COST);
    wallet.scrap = Math.max(0, wallet.scrap - REROLL_COST);
  }
  saveWallet();
  const cls = rollClass();
  avatarConfig.classId = cls.id;
  updateClassBadge();
  window.soundFX.collect();
  if (resultEl) {
    resultEl.innerHTML = `Resultado: <b style="color:${RARITY_COLORS[cls.rarity]}">${cls.name}</b> — ${cls.rarity.toUpperCase()}<br><span class="hint-text">${cls.desc}</span>`;
  }
}

// ==================== PRÉ-VISUALIZAÇÃO DO AVATAR (sprite 2D recolorido) ====================
function initAvatarPreviews() {
  const menuContainer = document.getElementById('avatar-preview-container');
  if (menuContainer && !previewCanvas) {
    previewCanvas = document.createElement('canvas');
    previewCanvas.width = 160; previewCanvas.height = 200;
    previewCanvas.style.width = '100%';
    previewCanvas.style.imageRendering = 'pixelated';
    previewCtx = previewCanvas.getContext('2d');
    previewCtx.imageSmoothingEnabled = false;
    menuContainer.innerHTML = '';
    menuContainer.appendChild(previewCanvas);
  }
  invalidateTint();
}

function openAvatarModal() {
  document.getElementById('avatar-modal').classList.remove('hidden');
  document.getElementById('av-head').value = avatarConfig.head;
  document.getElementById('av-torso').value = avatarConfig.torso;
  document.getElementById('av-arms').value = avatarConfig.arms;
  document.getElementById('av-legs').value = avatarConfig.legs;
  document.getElementById('av-hat').value = avatarConfig.hat;
  updateClassBadge();
  const resultEl = document.getElementById('class-roll-result');
  if (resultEl) resultEl.innerHTML = '';

  const box = document.getElementById('avatar-editor-preview');
  if (box && !editorCanvas) {
    editorCanvas = document.createElement('canvas');
    editorCanvas.width = 220; editorCanvas.height = 240;
    editorCanvas.style.width = '100%';
    editorCanvas.style.imageRendering = 'pixelated';
    editorCtx = editorCanvas.getContext('2d');
    editorCtx.imageSmoothingEnabled = false;
    box.innerHTML = '';
    box.appendChild(editorCanvas);
  }
  invalidateTint();
}

function updateAvatarColors() {
  avatarConfig.head = document.getElementById('av-head').value;
  avatarConfig.torso = document.getElementById('av-torso').value;
  avatarConfig.arms = document.getElementById('av-arms').value;
  avatarConfig.legs = document.getElementById('av-legs').value;
  avatarConfig.hat = document.getElementById('av-hat').value;
  invalidateTint();
}

function saveAvatarAndClose() {
  const db = JSON.parse(localStorage.getItem('ae_users') || '{}');
  if (currentUser && db[currentUser]) {
    db[currentUser].avatar = avatarConfig;
    localStorage.setItem('ae_users', JSON.stringify(db));
  }
  closeAllModals();
}

function drawAvatarAccessory(targetCtx, cx, cy, scale) {
  targetCtx.save();
  targetCtx.translate(cx, cy);
  if (avatarConfig.hat === 'conductor') {
    targetCtx.fillStyle = '#1e293b';
    targetCtx.fillRect(-6 * scale, -46 * scale, 14 * scale, 4 * scale);
  } else if (avatarConfig.hat === 'visor') {
    targetCtx.fillStyle = '#7dd3fc';
    targetCtx.globalAlpha = 0.55;
    targetCtx.fillRect(-4 * scale, -40 * scale, 12 * scale, 3 * scale);
  }
  targetCtx.restore();
}

function renderAvatarPreview(targetCtx, canvasEl, t) {
  if (!targetCtx) return;
  targetCtx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  const grad = targetCtx.createLinearGradient(0, 0, 0, canvasEl.height);
  grad.addColorStop(0, '#0f2942');
  grad.addColorStop(1, '#1b3a57');
  targetCtx.fillStyle = grad;
  targetCtx.fillRect(0, 0, canvasEl.width, canvasEl.height);

  const frameIdx = Math.floor((t / 400) % ANIM_FRAMES.idle);
  const sprite = getTintedFrame('idle', frameIdx);
  const scale = Math.floor(canvasEl.width / 40);
  const dw = 32 * scale, dh = 32 * scale;
  const dx = (canvasEl.width - dw) / 2;
  const dy = canvasEl.height - dh - 10;
  targetCtx.imageSmoothingEnabled = false;
  targetCtx.drawImage(sprite, dx, dy, dw, dh);
  drawAvatarAccessory(targetCtx, canvasEl.width / 2, dy + dh, scale / 4);
}

// ==================== MENUS E MULTIJOGADOR ====================
function closeAllModals() {
  ['play-modal', 'mp-hub-modal', 'mp-lobby-modal', 'avatar-modal', 'settings-modal', 'howto-modal', 'shop-modal'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}

function openPlayModal() { closeAllModals(); document.getElementById('play-modal').classList.remove('hidden'); }
function openHowToModal() { closeAllModals(); document.getElementById('howto-modal').classList.remove('hidden'); }

let settingsReturnTarget = 'menu';
function openSettingsModal(from) {
  settingsReturnTarget = from;
  closeAllModals();
  document.getElementById('settings-modal').classList.remove('hidden');
  Object.entries(settings.mods).forEach(([key, val]) => {
    const el = document.getElementById('mod-' + key);
    if (el) el.checked = val;
  });
}
function closeSettingsModal() { document.getElementById('settings-modal').classList.add('hidden'); }

function applySettings() {
  settings.sound = document.getElementById('set-sound').checked;
  settings.controls = document.getElementById('set-controls').value;
  settings.gameMode = document.getElementById('set-gamemode').value;
  settings.sensitivity = parseInt(document.getElementById('set-sens').value, 10);
  Object.keys(settings.mods).forEach(key => {
    const el = document.getElementById('mod-' + key);
    if (el) settings.mods[key] = el.checked;
  });
  window.soundFX.setEnabled(settings.sound);
  updateControlVisibility();
}

function updateControlVisibility() {
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const showMobile = settings.controls === 'mobile' || (settings.controls === 'auto' && isTouch);
  const mobEl = document.getElementById('mobile-controls');
  if (gameState.running && showMobile) mobEl.classList.remove('hidden');
  else mobEl.classList.add('hidden');
}

function openMultiplayerHub() {
  closeAllModals();
  document.getElementById('mp-hub-modal').classList.remove('hidden');
  renderRoomList();
}

function switchMpTab(tab) {
  ['create', 'find', 'code'].forEach(t => {
    document.getElementById('mp-tab-' + t).classList.toggle('active', t === tab);
    document.getElementById('mp-panel-' + t).classList.toggle('hidden', t !== tab);
  });
  if (tab === 'find') renderRoomList();
}

function renderRoomList() {
  const container = document.getElementById('room-list-container');
  container.innerHTML = '';
  mockRooms.forEach(room => {
    const div = document.createElement('div');
    div.className = 'room-item';
    div.innerHTML = `
      <div>
        <strong>${room.name}</strong> <span class="badge-tag">#${room.code}</span>
        <div style="font-size:0.78rem;color:#94a3b8">Dificuldade: ${room.diff.toUpperCase()} • PvP: ${room.pvp === 'on' ? 'SIM' : 'NÃO'} • ${room.players.length}/4</div>
      </div>
      <button class="btn-primary" style="padding:8px 14px;font-size:0.85rem" onclick="enterLobby('${room.code}')">Entrar</button>
    `;
    container.appendChild(div);
  });
}

function createMultiplayerRoom() {
  const code = String(Math.floor(100000 + Math.random() * 900000)); // Exatamente 6 dígitos numéricos
  const room = {
    code,
    name: document.getElementById('room-name-input').value.trim() || 'Expresso Polar',
    diff: document.getElementById('room-diff-select').value,
    pvp: document.getElementById('room-pvp-select').value,
    mod: document.getElementById('room-modifier-select').value,
    players: [currentUser]
  };
  mockRooms.unshift(room);
  enterLobby(code);
}

function joinRoomByCode() {
  const code = document.getElementById('join-code-input').value.trim();
  const err = document.getElementById('code-error');
  if (!/^\d{6}$/.test(code)) {
    err.textContent = 'O código tem de ser numérico e ter exatamente 6 dígitos!';
    return;
  }
  let room = mockRooms.find(r => r.code === code);
  if (!room) {
    room = { code, name: 'Comboio #' + code, diff: 'normal', pvp: 'off', mod: 'standard', players: [currentUser] };
    mockRooms.push(room);
  } else if (!room.players.includes(currentUser)) {
    room.players.push(currentUser);
  }
  err.textContent = '';
  enterLobby(code);
}

function enterLobby(code) {
  activeRoom = mockRooms.find(r => r.code === code);
  if (!activeRoom) return;
  closeAllModals();
  document.getElementById('mp-lobby-modal').classList.remove('hidden');
  document.getElementById('lobby-room-title').textContent = activeRoom.name;
  document.getElementById('lobby-room-code').textContent = activeRoom.code;
  document.getElementById('lobby-diff-badge').textContent = activeRoom.diff.toUpperCase();
  document.getElementById('lobby-pvp-status').textContent = 'PvP: ' + (activeRoom.pvp === 'on' ? 'Ativado' : 'Desativado');
  document.getElementById('lobby-mod-status').textContent = 'Modo: ' + activeRoom.mod;
  const grid = document.getElementById('lobby-players-list');
  grid.innerHTML = activeRoom.players.map(p => `<div class="glass-panel" style="padding:10px;text-align:center">${p}</div>`).join('')
    + '<div class="glass-panel" style="padding:10px;text-align:center;color:var(--muted)">⏳ Ligação em tempo real via servidor Render (quando disponível)</div>';
}

function leaveLobby() {
  activeRoom = null;
  closeAllModals();
  document.getElementById('mp-hub-modal').classList.remove('hidden');
}

function startSoloGame() { activeRoom = null; launchGame('solo'); }
function launchMultiplayerMatch() { launchGame('multiplayer'); }

// ==================== INÍCIO E GESTÃO DE PARTIDA ====================
function initCanvas() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function launchGame(mode) {
  closeAllModals();
  document.getElementById('main-menu').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');

  if (!canvas) initCanvas();

  const bonus = getClassBonus();
  gameState = freshGameState();
  gameState.mode = mode;
  gameState.running = true;
  gameState.trainSpeed = settings.gameMode === 'turbo' ? 125 : 90;
  gameState.coalFuel = activeRoom?.mod === 'rich_coal' || settings.mods.infiniteCoal ? 100 : 75;
  gameState.playerMaxHp = 100 + (bonus.maxHp || 0);
  gameState.playerHp = gameState.playerMaxHp;
  gameState.scrap = 3;
  gameState.coins = bonus.startCoins || 0;
  gameState.maxSlots = ITEM_SLOTS_BASE + (bonus.backpack || 0);
  gameState.inventory = [{ type: 'coal', qty: 4 }];
  gameState.blizzard = activeRoom?.mod === 'blizzard' || settings.mods.permaBlizzard;

  player.x = 0.5; player.y = 0; player.vy = 0; player.onGround = true; player.depth = 1;
  player.anim = 'idle'; player.frame = 0; player.frameTimer = 0;
  bgScrollX = 0;

  if (mode === 'multiplayer' && activeRoom) {
    MultiplayerClient.connect(activeRoom.code);
  } else {
    MultiplayerClient.disconnect();
  }

  applyStageEnvironment(0);
  selectWeapon(0);
  updateControlVisibility();
  window.soundFX.trainHorn();
  lastTime = performance.now();
}

function applyStageEnvironment(index) {
  const st = STAGES[index];
  document.getElementById('hud-stage-name').textContent = st.name;
  const trackBadge = document.getElementById('hud-track-status');
  if (st.tracks) {
    trackBadge.textContent = 'COM CARRIS';
    trackBadge.classList.remove('no-tracks');
  } else {
    trackBadge.textContent = index === 9 ? 'TÚNEL DE EUROPA' : 'SEM CARRIS (GELO)';
    trackBadge.classList.add('no-tracks');
  }
  document.getElementById('boss-hud').classList.add('hidden');
  gameState.bossActive = false;
  gameState.boss = null;
  gameState.phase = 'boarding';
  gameState.driving = false;
  gameState.stageTimer = STAGE_SECONDS;
  gameState.safezoneUsed = false;
  gameState.shopOpen = false;
}

// ==================== CONDUÇÃO DO COMBOIO (cabine em primeira pessoa, 3 alavancas) ====================
function tryEngageDriving() {
  if (gameState.bossActive) return;
  if (Math.abs(player.x - DRIVE_X) > 0.07 || player.depth < 0.5) return;
  if (gameState.coalFuel <= 0) {
    flashPrompt('Sem combustível suficiente para arrancar!');
    return;
  }
  openCab();
}

function openCab() {
  gameState.cabOpen = true;
  gameState.driving = true;
  gameState.phase = 'driving';
  document.getElementById('cab-modal').classList.remove('hidden');
  document.getElementById('cab-throttle').value = gameState.throttle;
  document.getElementById('cab-limiter').value = gameState.speedCap;
  document.getElementById('cab-throttle-val').textContent = gameState.throttle + '%';
  document.getElementById('cab-limiter-val').textContent = gameState.speedCap + '%';
  window.soundFX.trainHorn();
}

function exitCab() {
  gameState.cabOpen = false;
  document.getElementById('cab-modal').classList.add('hidden');
  // o comboio continua em marcha sozinho com o acelerador/moderador que deixaste definidos
}

function setThrottle(v) {
  gameState.throttle = parseInt(v, 10);
  document.getElementById('cab-throttle-val').textContent = gameState.throttle + '%';
}
function setLimiter(v) {
  gameState.speedCap = parseInt(v, 10);
  document.getElementById('cab-limiter-val').textContent = gameState.speedCap + '%';
}
function setBrake(active) {
  gameState.brake = active;
  const btn = document.getElementById('cab-brake-btn');
  if (btn) btn.textContent = active ? 'A TRAVAR...' : 'SEGURAR';
}

function currentSpeedFraction() {
  const frac = (gameState.throttle / 100) * (gameState.speedCap / 100);
  return gameState.brake ? frac * 0.1 : frac;
}

function flashPrompt(text) {
  const banner = document.getElementById('event-banner');
  banner.textContent = '⚠ ' + text;
  banner.classList.remove('hidden');
  clearTimeout(flashPrompt._t);
  flashPrompt._t = setTimeout(() => banner.classList.add('hidden'), 2200);
}

// ==================== BOSSES E CRIATURAS ====================
function spawnStageBoss(stage) {
  gameState.bossActive = true;
  gameState.phase = 'boss';
  gameState.driving = false;
  window.soundFX.bossRoar();
  const isFinal = stage.id === 10;
  const mult = activeRoom?.diff === 'brutal' ? 1.6 : (activeRoom?.diff === 'hard' ? 1.3 : 1);
  const maxHp = Math.round((280 + stage.id * 95) * mult);

  gameState.boss = { id: stage.id, hp: maxHp, maxHp, xRel: 0.92, phase: 0, attackTimer: 0, scale: isFinal ? 1.5 : 1.0 };

  document.getElementById('boss-name-label').textContent = '⚠ ' + stage.boss;
  document.getElementById('boss-hud').classList.remove('hidden');
  document.getElementById('boss-hp-fill').style.width = '100%';
}

function spawnEnemy() {
  const speedMul = settings.mods.fastEnemies ? 1.6 : 1;
  gameState.enemies.push({
    xRel: 1.05 + Math.random() * 0.15,
    depth: Math.random() > 0.5 ? 1 : 0,
    hp: (35 + gameState.stageIndex * 8) * speedMul,
    attackCd: 1.5, bob: Math.random() * 10
  });
}

function spawnPickup() {
  const roll = Math.random();
  const type = roll > 0.55 ? 'coal' : (roll > 0.2 ? 'scrap' : 'coin');
  gameState.pickups.push({ xRel: 0.15 + Math.random() * 0.7, depth: Math.random() > 0.5 ? 1 : 0, type, life: 22, bob: Math.random() * 10 });
}

// ==================== MOCHILA (5 SLOTS) ====================
function addToInventory(type, qty) {
  const existing = gameState.inventory.find(it => it.type === type && it.qty < 99);
  if (existing) { existing.qty += qty; return true; }
  if (gameState.inventory.length < gameState.maxSlots) {
    gameState.inventory.push({ type, qty });
    return true;
  }
  flashPrompt('Mochila cheia! Vende itens numa área segura.');
  return false;
}

function consumeFromInventory(type, qty) {
  const slot = gameState.inventory.find(it => it.type === type);
  if (!slot || slot.qty < qty) return false;
  slot.qty -= qty;
  if (slot.qty <= 0) gameState.inventory = gameState.inventory.filter(it => it !== slot);
  return true;
}

function renderInventoryHUD() {
  const row = document.getElementById('backpack-row');
  if (!row) return;
  row.innerHTML = '';
  for (let i = 0; i < gameState.maxSlots; i++) {
    const it = gameState.inventory[i];
    const div = document.createElement('div');
    div.className = 'backpack-slot' + (it ? '' : ' empty');
    if (it) {
      const img = ICONS[it.type];
      div.innerHTML = (img && img.complete) ? `<img src="${img.src}" alt="${it.type}"/><span>${it.qty}</span>` : `<span>${it.type[0].toUpperCase()}</span><span>${it.qty}</span>`;
    }
    row.appendChild(div);
  }
}

// ==================== ARMAS, INTERAÇÃO E MELHORIAS ====================
function selectWeapon(idx) {
  if (idx >= gameState.weaponSlots.length) return;
  gameState.weaponIndex = idx;
  [0, 1, 2].forEach(i => {
    const el = document.getElementById('slot-' + (i + 1));
    if (!el) return;
    el.classList.toggle('active', i === idx);
    el.classList.toggle('locked', i >= gameState.weaponSlots.length);
  });
}

function cycleWeaponMobile() { selectWeapon((gameState.weaponIndex + 1) % gameState.weaponSlots.length); }

function currentWeapon() { return gameState.weaponSlots[gameState.weaponIndex] || 'shovel'; }

function fireWeapon() {
  if (player.fireCooldown > 0) return;
  const bonus = getClassBonus();
  const weapon = currentWeapon();
  const fireRateMul = 1 / (1 + (bonus.fireRate || 0));

  if (weapon === 'shovel') { // ferramenta inicial: ataque corpo-a-corpo curto, sempre disponível
    player.fireCooldown = 0.35 * fireRateMul;
    player.anim = 'shoot'; player.frame = 0; player.frameTimer = 0;
    window.soundFX.shootRifle();
    const dmg = 18 * (1 + (bonus.allDmg || 0)) * (settings.mods.doubleDamage ? 2 : 1);
    meleeHit(dmg);
    return;
  }
  if (weapon === 'wrench') {
    player.fireCooldown = 0.45;
    window.soundFX.repairWrench();
    if (gameState.playerHp < gameState.playerMaxHp && consumeFromInventory('coal', 0)) { /* placeholder */ }
    gameState.playerHp = Math.min(gameState.playerMaxHp, gameState.playerHp + 10);
    return;
  }

  const isFlame = weapon === 'flame';
  player.fireCooldown = (isFlame ? 0.14 : 0.32) * fireRateMul;
  player.anim = 'shoot'; player.frame = 0; player.frameTimer = 0;
  if (isFlame) window.soundFX.shootFlame(); else window.soundFX.shootRifle();

  let dmg = (isFlame ? 14 : 26) * (1 + (gameState.weaponLevel - 1) * 0.35);
  dmg *= (1 + (bonus.allDmg || 0) + (isFlame ? (bonus.flameDmg || 0) : (bonus.rifleDmg || 0)));
  if (settings.mods.doubleDamage) dmg *= 2;

  gameState.projectiles.push({ xRel: player.x, depth: player.depth, dir: player.facing, speed: isFlame ? 1.1 : 2.1, dmg, life: isFlame ? 0.5 : 1.0 });
}

function meleeHit(dmg) {
  const reach = 0.06;
  if (gameState.bossActive && gameState.boss && Math.abs(player.x + player.facing * reach - gameState.boss.xRel) < reach * 1.4) {
    damageBoss(dmg);
  }
  for (let j = gameState.enemies.length - 1; j >= 0; j--) {
    const en = gameState.enemies[j];
    if (Math.abs(player.x + player.facing * reach - en.xRel) < reach * 1.4 && Math.abs(en.depth - player.depth) < 0.3) {
      killOrDamageEnemy(j, dmg);
    }
  }
}

function killOrDamageEnemy(idx, dmg) {
  const en = gameState.enemies[idx];
  en.hp -= dmg;
  if (en.hp <= 0) {
    const bonus = getClassBonus();
    gameState.enemies.splice(idx, 1);
    gameState.kills++;
    const scrapGain = Math.round((1 + Math.random() * 2) * (1 + (bonus.scrapDrop || 0)) * (settings.mods.richDrops ? 1.5 : 1));
    gameState.scrap += scrapGain;
    // corpos de monstros também servem de combustível (ponto 7)
    if (Math.random() < 0.6) {
      gameState.pickups.push({ xRel: en.xRel, depth: en.depth, type: 'corpse', life: 16, bob: 0, isCorpse: true });
    }
  }
}

function triggerInteract() {
  // Alavanca de condução (no meio do comboio)
  if (Math.abs(player.x - DRIVE_X) < 0.07 && player.depth >= 0.5) {
    if (!gameState.driving) tryEngageDriving();
    return;
  }
  // Fornalha: consome carvão ou corpos de monstros da mochila
  if (Math.abs(player.x - FURNACE_X) < 0.07) {
    const coalSlot = gameState.inventory.find(it => it.type === 'coal' && it.qty > 0);
    const corpseSlot = gameState.inventory.find(it => it.type === 'corpse' && it.qty > 0);
    if (coalSlot) {
      consumeFromInventory('coal', 1);
      gameState.coalFuel = Math.min(100, gameState.coalFuel + 32);
      window.soundFX.stokeCoal();
    } else if (corpseSlot) {
      consumeFromInventory('corpse', 1);
      gameState.coalFuel = Math.min(100, gameState.coalFuel + 18);
      window.soundFX.stokeCoal();
    } else {
      flashPrompt('Sem carvão nem combustível orgânico na mochila!');
    }
    return;
  }
  // Loja da área segura
  if (gameState.phase === 'safezone' && Math.abs(player.x - 0.7) < 0.08) {
    openShop();
    return;
  }
  // Apanhar do chão
  for (let i = gameState.pickups.length - 1; i >= 0; i--) {
    const p = gameState.pickups[i];
    if (Math.abs(player.x - p.xRel) < 0.07 && Math.abs(p.depth - player.depth) < 0.3) {
      if (p.type === 'coin') { gameState.coins += 3; window.soundFX.collect(); gameState.pickups.splice(i, 1); return; }
      if (p.type === 'scrap') { gameState.scrap += 2; window.soundFX.collect(); gameState.pickups.splice(i, 1); return; }
      if (addToInventory(p.type, 1)) { window.soundFX.collect(); gameState.pickups.splice(i, 1); }
      return;
    }
  }
}

function upgradeTrainOrWeapon() {
  const bonus = getClassBonus();
  const cost = Math.max(1, 3 - (bonus.repairDiscount || 0));
  if (gameState.scrap < cost) return;
  gameState.scrap -= cost;
  gameState.weaponLevel++;
  window.soundFX.repairWrench();
  flashPrompt('Comboio melhorado com sucata! Nível de arma: ' + gameState.weaponLevel);
}

// ==================== LOJA DA ÁREA SEGURA (moedas, distintas de sucata) ====================
const SHOP_PRICES = { coal: 6, weapon_rifle: 40, weapon_flame: 70, backpack: 35 };

function openShop() {
  gameState.shopOpen = true;
  document.getElementById('shop-modal').classList.remove('hidden');
  renderShop();
}
function closeShop() { gameState.shopOpen = false; document.getElementById('shop-modal').classList.add('hidden'); }

function shopPrice(key) {
  const bonus = getClassBonus();
  return Math.max(1, Math.round(SHOP_PRICES[key] * (1 - (bonus.shopDiscount || 0))));
}

function renderShop() {
  document.getElementById('shop-coins').textContent = gameState.coins;
  const sellList = document.getElementById('shop-sell-list');
  sellList.innerHTML = '';
  gameState.inventory.forEach((it, i) => {
    if (it.type === 'coal' || it.type === 'corpse') {
      const div = document.createElement('div');
      div.className = 'shop-row';
      div.innerHTML = `<span>${it.type === 'coal' ? '🪨 Carvão' : '🧟 Combustível Orgânico'} x${it.qty}</span>
        <button class="btn-small" onclick="sellItem(${i})">Vender 1 por 4 🪙</button>`;
      sellList.appendChild(div);
    }
  });
  document.getElementById('buy-coal-price').textContent = shopPrice('coal');
  document.getElementById('buy-rifle-price').textContent = shopPrice('weapon_rifle');
  document.getElementById('buy-flame-price').textContent = shopPrice('weapon_flame');
  document.getElementById('buy-backpack-price').textContent = shopPrice('backpack');
  document.getElementById('buy-rifle-btn').disabled = gameState.weaponSlots.includes('rifle');
  document.getElementById('buy-flame-btn').disabled = gameState.weaponSlots.includes('flame');
}

function sellItem(idx) {
  const it = gameState.inventory[idx];
  if (!it || it.qty <= 0) return;
  it.qty--;
  if (it.qty <= 0) gameState.inventory.splice(idx, 1);
  gameState.coins += 4;
  window.soundFX.collect();
  renderShop();
}

function buyCoal() {
  const price = shopPrice('coal');
  if (gameState.coins < price) return;
  if (!addToInventory('coal', 2)) return;
  gameState.coins -= price;
  window.soundFX.collect();
  renderShop();
}

function buyWeapon(type) {
  const price = shopPrice(type === 'rifle' ? 'weapon_rifle' : 'weapon_flame');
  if (gameState.coins < price || gameState.weaponSlots.includes(type)) return;
  gameState.coins -= price;
  gameState.weaponSlots.push(type);
  window.soundFX.repairWrench();
  renderShop();
}

function buyBackpack() {
  const price = shopPrice('backpack');
  if (gameState.coins < price) return;
  gameState.coins -= price;
  gameState.maxSlots++;
  window.soundFX.collect();
  renderShop();
}

// ==================== MODS (como no Minecraft) ====================
// Aplicados em tempo real a partir de settings.mods durante o jogo (ver updateGame)

// ==================== CICLO PRINCIPAL (LOOP) ====================
function updateGame(dt) {
  if (!gameState.running || gameState.paused) return;
  const stage = STAGES[gameState.stageIndex];
  const bonus = getClassBonus();

  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.firing) fireWeapon();

  // ---- Combustível e velocidade (cabine: acelerador x moderador x travão) ----
  const speedFrac = gameState.driving ? currentSpeedFraction() : 0;
  const burnRate = (activeRoom?.diff === 'brutal' ? 2.4 : 1.5) * (gameState.blizzard ? 1.3 : 1.0) * (1 - (bonus.fuelEff || 0)) * (0.4 + speedFrac);
  if (!settings.mods.infiniteCoal && gameState.driving) {
    gameState.coalFuel = Math.max(bonus.fuelFloor || 0, gameState.coalFuel - burnRate * dt);
  }
  if (gameState.coalFuel <= 0 && gameState.driving) {
    gameState.driving = false; gameState.cabOpen = false; gameState.phase = 'boarding';
    document.getElementById('cab-modal').classList.add('hidden');
    flashPrompt('Combustível esgotado! Volta à alavanca depois de reabastecer.');
  }

  const currentSpeed = gameState.driving ? gameState.trainSpeed * speedFrac : 0;
  window.soundFX.updateTrainChug(dt, gameState.driving ? speedFrac : 0, stage.tracks);
  bgScrollX -= currentSpeed * dt * (gameState.bossActive ? 0 : 1);
  if (gameState.cabOpen) {
    const readout = document.getElementById('cab-speed-readout');
    if (readout) readout.textContent = Math.round(currentSpeed);
  }

  // ---- Movimento do jogador: 4 direções + salto separado (Espaço) ----
  let moveX = 0, moveY = 0;
  if (player.keys['KeyA'] || player.keys['ArrowLeft']) moveX -= 1;
  if (player.keys['KeyD'] || player.keys['ArrowRight']) moveX += 1;
  if (player.keys['KeyW'] || player.keys['ArrowUp']) moveY -= 1;
  if (player.keys['KeyS'] || player.keys['ArrowDown']) moveY += 1;
  moveX += player.joyX; moveY += player.joyY;
  moveX = clamp(moveX, -1, 1); moveY = clamp(moveY, -1, 1);

  const speedMul = 1 + (bonus.speed || 0);
  player.moving = Math.abs(moveX) > 0.08 || Math.abs(moveY) > 0.08;
  if (Math.abs(moveX) > 0.08) player.facing = moveX > 0 ? 1 : -1;
  player.x = clamp(player.x + moveX * 0.26 * speedMul * dt, 0.04, 0.96);
  player.depth = clamp(player.depth - moveY * 0.9 * dt, 0, 1);

  // Salto (tecla dedicada, independente do movimento)
  const gravity = settings.mods.lowGravity ? 9 : 20;
  player.vy -= gravity * dt;
  player.y += player.vy * dt;
  if (player.y <= 0) { player.y = 0; player.vy = 0; player.onGround = true; }

  // ---- Animação ----
  const prevAnim = player.anim;
  if (player.fireCooldown > 0.28 && player.anim === 'shoot') { /* mantém pose */ }
  else if (!player.onGround) player.anim = 'jump';
  else if (player.moving) player.anim = 'walk';
  else player.anim = 'idle';
  if (player.anim !== prevAnim) { player.frame = 0; player.frameTimer = 0; }
  const animLen = ANIM_FRAMES[player.anim];
  player.frameTimer += dt;
  const frameDur = player.anim === 'walk' ? 0.09 : player.anim === 'shoot' ? 0.07 : 0.18;
  if (player.frameTimer >= frameDur) {
    player.frameTimer = 0;
    player.frame = (player.frame + 1) % animLen;
    if (player.anim === 'shoot' && player.frame === 0) player.anim = 'idle';
  }
  player.frame = clamp(player.frame, 0, animLen - 1);

  if (bonus.regen) gameState.playerHp = Math.min(gameState.playerMaxHp, gameState.playerHp + bonus.regen * dt);

  canvasShake = stage.tracks ? 1 : 4;

  // ---- Prompt de interação ----
  const promptEl = document.getElementById('interaction-prompt');
  if (!gameState.driving && Math.abs(player.x - DRIVE_X) < 0.07 && player.depth >= 0.5) {
    promptEl.textContent = 'Prima [E] para CONDUZIR o comboio (alavanca central)';
    promptEl.classList.remove('hidden');
  } else if (Math.abs(player.x - FURNACE_X) < 0.07) {
    promptEl.textContent = 'Prima [E] para alimentar a fornalha (carvão ou combustível de corpos)';
    promptEl.classList.remove('hidden');
  } else if (gameState.phase === 'safezone' && Math.abs(player.x - 0.7) < 0.08) {
    promptEl.textContent = 'Prima [E] para abrir a LOJA da área segura';
    promptEl.classList.remove('hidden');
  } else if (gameState.pickups.some(p => Math.abs(player.x - p.xRel) < 0.07 && Math.abs(p.depth - player.depth) < 0.3)) {
    promptEl.textContent = 'Prima [E] para Apanhar';
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  // ---- Temporizador do setor: 2 minutos contínuos, sem parar, à velocidade máxima ----
  if (gameState.driving && !gameState.bossActive) {
    gameState.stageTimer = Math.max(0, gameState.stageTimer - dt);
    if (!gameState.safezoneUsed && gameState.stageTimer <= STAGE_SECONDS - SAFEZONE_AT) {
      gameState.safezoneUsed = true;
      gameState.phase = 'safezone';
      flashPrompt('Área segura à vista! Vai ao comerciante (direita) para negociar.');
      setTimeout(() => { if (gameState.phase === 'safezone') gameState.phase = 'driving'; }, SAFEZONE_WINDOW * 1000);
    }
    if (gameState.stageTimer <= 0) {
      gameState.stageTimer = 0;
      spawnStageBoss(stage);
    }
  } else if (gameState.bossActive && gameState.boss) {
    const b = gameState.boss;
    b.phase += dt * 1.6;
    b.xRel = 0.9 + Math.sin(b.phase) * 0.04;
    b.attackTimer += dt;
    if (b.attackTimer >= 2.6) {
      b.attackTimer = 0;
      damagePlayer(9 + gameState.stageIndex * 1.5);
    }
  }

  if (gameState.driving && Math.random() < dt * 0.35 && gameState.enemies.length < 4 && !gameState.bossActive) spawnEnemy();
  if (gameState.driving && Math.random() < dt * 0.28 && gameState.pickups.length < 4) spawnPickup();
  if (!settings.mods.permaBlizzard && activeRoom?.mod !== 'blizzard' && Math.random() < dt * 0.04) {
    gameState.blizzard = !gameState.blizzard;
    document.getElementById('blizzard-vignette').style.opacity = gameState.blizzard ? '1' : '0';
    const banner = document.getElementById('event-banner');
    if (gameState.blizzard) {
      banner.textContent = '⚠ NEVASCA SEVERA A APROXIMAR-SE!';
      banner.classList.remove('hidden');
      setTimeout(() => banner.classList.add('hidden'), 3500);
    }
  }

  // Inimigos avançam para o jogador
  for (let i = gameState.enemies.length - 1; i >= 0; i--) {
    const en = gameState.enemies[i];
    if (en.xRel > 0.78) {
      en.xRel -= 0.12 * dt;
    } else {
      en.attackCd -= dt;
      if (en.attackCd <= 0) {
        en.attackCd = 1.8;
        if (Math.abs(en.depth - player.depth) < 0.3) damagePlayer(5);
      }
    }
  }

  // Companheiros de equipa (multijogador real via WebSocket; sem bots falsos)
  if (gameState.mode === 'multiplayer' && Math.random() < dt * 0.5) MultiplayerClient.sendState();

  // Projéteis
  for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
    const pr = gameState.projectiles[i];
    pr.xRel += pr.dir * pr.speed * dt;
    pr.life -= dt;
    let hit = false;
    if (gameState.bossActive && gameState.boss && Math.abs(pr.xRel - gameState.boss.xRel) < 0.05) {
      damageBoss(pr.dmg); hit = true;
    }
    for (let j = gameState.enemies.length - 1; j >= 0; j--) {
      if (Math.abs(pr.xRel - gameState.enemies[j].xRel) < 0.035 && Math.abs(gameState.enemies[j].depth - pr.depth) < 0.3) {
        killOrDamageEnemy(j, pr.dmg);
        hit = true; break;
      }
    }
    if (hit || pr.life <= 0 || pr.xRel < -0.1 || pr.xRel > 1.1) gameState.projectiles.splice(i, 1);
  }

  updateHUD();
}

function damagePlayer(amount) {
  const bonus = getClassBonus();
  const reduced = amount * (1 - (bonus.dmgReduction || 0));
  gameState.playerHp = Math.max(0, gameState.playerHp - reduced);
  window.soundFX.hurt();
  const flash = document.getElementById('damage-flash');
  flash.style.opacity = '1';
  setTimeout(() => { flash.style.opacity = '0'; }, 180);
  if (gameState.playerHp <= 0) endExpedition(false);
}

function damageBoss(amount) {
  if (!gameState.boss) return;
  gameState.boss.hp = Math.max(0, gameState.boss.hp - amount);
  document.getElementById('boss-hp-fill').style.width = ((gameState.boss.hp / gameState.boss.maxHp) * 100) + '%';
  if (gameState.boss.hp <= 0) {
    gameState.boss = null;
    gameState.bossActive = false;
    gameState.kills++;
    gameState.scrap += 4;
    gameState.coins += 15;
    window.soundFX.trainHorn();
    if (gameState.stageIndex >= STAGES.length - 1) {
      endExpedition(true);
    } else {
      gameState.stageIndex++;
      if (gameState.stageIndex === 9) damagePlayer(15); // colisão no túnel de Europa
      applyStageEnvironment(gameState.stageIndex);
    }
  }
}

function updateHUD() {
  const timerEl = document.getElementById('hud-timer');
  if (timerEl) {
    const t = Math.ceil(gameState.stageTimer);
    timerEl.textContent = gameState.bossActive ? 'BOSS!' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }
  const driveEl = document.getElementById('hud-drive-status');
  if (driveEl) driveEl.textContent = gameState.driving ? '🟢 A CONDUZIR' : '🔴 PARADO (vai à alavanca)';
  document.getElementById('bar-hp').style.width = (gameState.playerHp / gameState.playerMaxHp * 100) + '%';
  document.getElementById('bar-coal').style.width = gameState.coalFuel + '%';
  document.getElementById('inv-scrap').textContent = gameState.scrap;
  document.getElementById('inv-coins').textContent = gameState.coins;
  renderInventoryHUD();
}

function togglePause() {
  if (!gameState.running) return;
  gameState.paused = !gameState.paused;
  document.getElementById('pause-modal').classList.toggle('hidden', !gameState.paused);
}

function endExpedition(victory) {
  gameState.running = false;
  bankRunEarnings();
  MultiplayerClient.disconnect();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('gameover-modal').classList.remove('hidden');
  document.getElementById('end-title').textContent = victory ? '🏆 VITÓRIA EM EUROPA!' : '💀 EXPEDIÇÃO CONGELADA';
  document.getElementById('end-desc').textContent = victory
    ? 'Derrotaste o Leviatã do Núcleo de Europa e conquistaste a rota glacial interplanetária!'
    : 'A tripulação não resistiu ao frio e às criaturas do gelo.';
  document.getElementById('end-stage').textContent = `${gameState.stageIndex + 1} / 10`;
  document.getElementById('end-kills').textContent = gameState.kills;
}

function restartCurrentRun() { launchGame(gameState.mode); }

function quitToMainMenu() {
  gameState.running = false;
  MultiplayerClient.disconnect();
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('gameover-modal').classList.add('hidden');
  document.getElementById('main-menu').classList.remove('hidden');
}

// ==================== RENDERIZAÇÃO 2D ====================
let canvasShake = 1;
let snowFlakes = [];
for (let i = 0; i < 140; i++) {
  snowFlakes.push({ x: Math.random(), y: Math.random(), speed: 0.1 + Math.random() * 0.2, size: 1 + Math.random() * 2 });
}

// ==================== CÂMARA DIAGONAL (meio-caminho entre a parede e o teto) ====================
// A câmara segue sempre o JOGADOR (não o comboio): o jogador fica ancorado horizontalmente no
// centro, e tudo o resto (comboio, plataforma, inimigos, loja) desloca-se à volta dele.
// "depth" 0..1: 0 = junto à parede/teto (longe, ao fundo), 1 = junto à borda da plataforma (perto).
const HORIZON_FRAC = 0.40; // onde a parede encontra o teto/chão, ao fundo
const NEAR_FRAC = 0.82;    // borda da plataforma, perto da câmara
const VANISH_X_FRAC = 0.60; // ponto de fuga: o "canto" entre a parede e o teto
const TRAIN_DEPTH = 0.9;   // profundidade fixa da locomotiva/plataforma/trilhos

function projectY(depth, h) { return lerp(h * HORIZON_FRAC, h * NEAR_FRAC, depth); }
function projectScale(depth) { return lerp(0.6, 1, depth); }
function screenX(relX, w) { return w * 0.5 + (relX - player.x) * w * 0.95; }
function screenXDiag(relX, depth, w) {
  const vanishX = w * VANISH_X_FRAC;
  return lerp(screenX(relX, w), vanishX, (1 - depth) * 0.35);
}
function edgeX(y, side, farY, nearY, w) {
  const vanishX = w * VANISH_X_FRAC, farHalf = w * 0.16;
  const t = clamp((y - farY) / (nearY - farY), 0, 1);
  return lerp(vanishX + side * farHalf, side < 0 ? 0 : w, t);
}

function drawBackground(stage, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, stage.sky);
  grad.addColorStop(1, shadeColor(stage.sky, 25));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (gameState.stageIndex >= 4 && !stage.tunnel) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    const jr = h * 0.22;
    const jx = w * 0.78, jy = h * 0.2;
    const jGrad = ctx.createRadialGradient(jx - jr * 0.3, jy - jr * 0.3, jr * 0.1, jx, jy, jr);
    jGrad.addColorStop(0, '#e8c69a');
    jGrad.addColorStop(0.5, '#c98a4b');
    jGrad.addColorStop(1, '#8a5a2b');
    ctx.fillStyle = jGrad;
    ctx.beginPath(); ctx.arc(jx, jy, jr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (stage.aurora) {
    ctx.save();
    ctx.globalAlpha = 0.25 + Math.sin(performance.now() * 0.0006) * 0.08;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.08);
    for (let x = 0; x <= w; x += 40) {
      ctx.lineTo(x, h * 0.08 + Math.sin(x * 0.01 + performance.now() * 0.0008) * 16);
    }
    ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  const farY = h * HORIZON_FRAC, nearY = h * NEAR_FRAC;
  const vanishX = w * VANISH_X_FRAC, farHalf = w * 0.16;

  // Chão/plataforma em trapézio: visão diagonal (meio-caminho entre a parede e o teto)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, nearY);
  ctx.lineTo(w, nearY);
  ctx.lineTo(vanishX + farHalf, farY);
  ctx.lineTo(vanishX - farHalf, farY);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, farY, w, nearY - farY);

  if (bgImage.complete && bgImage.naturalWidth > 0) {
    const tileW = bgImage.width, tileH = bgImage.height;
    const destH = nearY - farY;
    const destW = destH * (tileW / tileH) * 1.6;
    let startX = (bgScrollX % destW);
    if (startX > 0) startX -= destW;
    ctx.save();
    ctx.globalAlpha = stage.tunnel ? 0.5 : 0.85;
    for (let x = startX; x < w; x += destW) ctx.drawImage(bgImage, x, farY, destW, destH);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, farY, w, destH);
    ctx.restore();
  }

  // Trilhos de metal sobre travessas, só na faixa perto da câmara (enquanto há carris)
  if (stage.tracks && railImage.complete && railImage.naturalWidth > 0) {
    const bandNearY = nearY, bandFarY = lerp(farY, nearY, 0.62);
    const destH = bandNearY - bandFarY;
    let rx = (bgScrollX % destH); if (rx > 0) rx -= destH;
    for (let x = rx; x < w; x += destH) ctx.drawImage(railImage, x, bandFarY, destH, destH);
  }
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  const windMul = gameState.blizzard ? 3.2 : 1;
  snowFlakes.forEach(f => {
    f.y += f.speed * windMul * 0.01;
    f.x += 0.0006 * windMul;
    if (f.y > 1) { f.y = 0; f.x = Math.random(); }
    if (f.x > 1) f.x = 0;
    ctx.globalAlpha = gameState.blizzard ? 0.9 : 0.55;
    ctx.fillRect(f.x * w, f.y * h, f.size, f.size);
  });
  ctx.globalAlpha = 1;
}

function shadeColor(hex, percent) {
  const [r, g, b] = hexToRgb(hex);
  const amt = Math.round(2.55 * percent);
  return `rgb(${clamp(r - amt, 0, 255)},${clamp(g - amt, 0, 255)},${clamp(b - amt, 0, 255)})`;
}

// Plataforma com rodas (vagão plano) que liga a locomotiva ao resto da composição: é onde o
// jogador, a fornalha e a alavanca realmente estão "montados". Desenhada na diagonal do trapézio.
function drawFlatbedPlatform(w, h) {
  const y = projectY(TRAIN_DEPTH, h);
  const scale = projectScale(TRAIN_DEPTH);
  const leftX = screenXDiag(0.0, TRAIN_DEPTH, w);
  const rightX = screenXDiag(1.0, TRAIN_DEPTH, w);
  const deckH = 14 * scale;
  ctx.save();
  ctx.fillStyle = '#263241';
  ctx.beginPath();
  ctx.moveTo(leftX - 20 * scale, y + deckH);
  ctx.lineTo(rightX + 20 * scale, y + deckH);
  ctx.lineTo(rightX + 14 * scale, y);
  ctx.lineTo(leftX - 14 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#334155';
  for (let t = 0; t <= 1; t += 0.14) {
    const wx = lerp(leftX, rightX, t);
    ctx.beginPath();
    ctx.ellipse(wx, y + deckH + 4 * scale, 9 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Desenha a locomotiva (pixel art), montada na plataforma com rodas, virada para a direita
// (sentido da marcha) e sempre presa à mesma profundidade dos trilhos.
function drawLocomotive(w, h) {
  if (!locoImage.complete || locoImage.naturalWidth === 0) return;
  const depth = TRAIN_DEPTH;
  const scale = projectScale(depth) * Math.max(3, Math.floor(window.innerHeight / 170));
  const dw = locoImage.width * scale, dh = locoImage.height * scale;
  const x = screenXDiag(0.5, depth, w);
  const y = projectY(depth, h);
  ctx.save();
  ctx.globalAlpha = 0.97;
  ctx.translate(x, y - dh);
  ctx.scale(-1, 1); // a arte original aponta para a esquerda; o comboio viaja para a direita
  ctx.drawImage(locoImage, -dw / 2, 0, dw, dh);
  ctx.restore();
}

function drawFurnace(w, h) {
  const depth = TRAIN_DEPTH;
  const scale = projectScale(depth);
  const fx = screenXDiag(FURNACE_X, depth, w);
  const y = projectY(depth, h);
  const flicker = 0.6 + Math.sin(performance.now() * 0.012) * 0.15 + Math.random() * 0.08;
  ctx.save();
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(fx - 26 * scale, y - 70 * scale, 52 * scale, 70 * scale);
  ctx.globalAlpha = gameState.coalFuel > 0 ? flicker : 0.15;
  ctx.fillStyle = '#f97316';
  ctx.fillRect(fx - 16 * scale, y - 52 * scale, 32 * scale, 22 * scale);
  ctx.restore();
}

function drawDriveLever(w, h) {
  const depth = TRAIN_DEPTH;
  const scale = projectScale(depth);
  const dx = screenXDiag(DRIVE_X, depth, w);
  const y = projectY(depth, h);
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.fillRect(dx - 10 * scale, y - 46 * scale, 20 * scale, 46 * scale);
  ctx.fillStyle = gameState.driving ? '#22c55e' : '#ef4444';
  ctx.save();
  ctx.translate(dx, y - 46 * scale);
  ctx.rotate(gameState.driving ? -0.5 : 0.4);
  ctx.fillRect(-4 * scale, -34 * scale, 8 * scale, 34 * scale);
  ctx.restore();
  ctx.beginPath(); ctx.arc(dx, y - 80 * scale, 8 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSafezoneMerchant(w, h) {
  if (gameState.phase !== 'safezone') return;
  const depth = TRAIN_DEPTH;
  const scale = projectScale(depth);
  const mx = screenXDiag(0.7, depth, w);
  const y = projectY(depth, h);
  ctx.save();
  ctx.fillStyle = '#22c55e';
  ctx.globalAlpha = 0.25 + Math.sin(performance.now() * 0.006) * 0.1;
  ctx.beginPath(); ctx.arc(mx, y - 40 * scale, 46 * scale, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#065f46';
  ctx.fillRect(mx - 22 * scale, y - 70 * scale, 44 * scale, 60 * scale);
  ctx.fillStyle = '#facc15';
  ctx.font = `${14 * scale}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('LOJA', mx, y - 78 * scale);
  ctx.restore();
}

function drawEntity(en, w, h) {
  const depth = en.depth;
  const scale = projectScale(depth) * 2.2;
  const x = screenXDiag(en.xRel, depth, w);
  const y = projectY(depth, h);
  const bob = Math.sin(performance.now() * 0.006 + en.xRel * 20) * 4 * projectScale(depth);
  if (enemyImage.complete && enemyImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = Math.abs(depth - player.depth) < 0.3 ? 1 : 0.55;
    ctx.drawImage(enemyImage, x - (enemyImage.width * scale) / 2, y - enemyImage.height * scale + bob, enemyImage.width * scale, enemyImage.height * scale);
    ctx.restore();
  } else {
    const size = 64 * projectScale(depth);
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(x, y - size * 0.5 + bob, size * 0.5, size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBoss(boss, w, h) {
  const depth = 0.75;
  const x = screenXDiag(boss.xRel, depth, w);
  const y = projectY(depth, h);
  const s = boss.scale * 90 * projectScale(depth);
  const stageColors = ['#93c5fd', '#38bdf8', '#64748b', '#0f766e', '#34d399', '#991b1b', '#334155', '#0ea5e9', '#bae6fd', '#075985'];
  const color = stageColors[(boss.id - 1) % stageColors.length];
  ctx.save();
  ctx.translate(x, y - s * 0.5 + Math.sin(boss.phase) * 6);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.65);
  ctx.lineTo(s * 0.4, -s * 0.1);
  ctx.lineTo(s * 0.32, s * 0.5);
  ctx.lineTo(-s * 0.32, s * 0.5);
  ctx.lineTo(-s * 0.4, -s * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.3, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.3, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPickup(p, w, h) {
  const depth = p.depth;
  const scale = projectScale(depth);
  const x = screenXDiag(p.xRel, depth, w);
  const y = projectY(depth, h);
  const bob = Math.sin(performance.now() * 0.005 + p.bob) * 5 * scale;
  const icon = ICONS[p.type];
  ctx.save();
  if (icon && icon.complete && icon.naturalWidth > 0) {
    ctx.drawImage(icon, x - 16 * scale, y - 56 * scale + bob, 32 * scale, 32 * scale);
  } else {
    ctx.fillStyle = p.type === 'coal' ? '#f97316' : (p.type === 'coin' ? '#facc15' : '#38bdf8');
    ctx.fillRect(x - 9 * scale, y - 40 * scale + bob, 18 * scale, 18 * scale);
  }
  ctx.restore();
}

function drawPlayer(w, h) {
  const anim = player.anim;
  const frame = getTintedFrame(anim, player.frame);
  const depth = player.depth;
  const scale = projectScale(depth) * Math.max(3, Math.floor(window.innerHeight / 220));
  const dw = 32 * scale, dh = 32 * scale;
  const x = screenXDiag(player.x, depth, w);
  const y = projectY(depth, h) - dh - player.y * projectScale(depth);
  ctx.save();
  ctx.translate(x, y);
  if (player.facing < 0) { ctx.scale(-1, 1); ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  else { ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  ctx.restore();
}

function drawRemotePlayers(w, h) {
  Object.values(MultiplayerClient.remotePlayers).forEach(p => {
    const frame = getTintedFrame('idle', 0);
    const depth = p.depth === undefined ? 1 : p.depth;
    const scale = projectScale(depth) * Math.max(3, Math.floor(window.innerHeight / 240));
    const dw = 32 * scale, dh = 32 * scale;
    const x = screenXDiag(p.x || 0.3, depth, w);
    const y = projectY(depth, h);
    ctx.drawImage(frame, x - dw / 2, y - dh, dw, dh);
  });
}

function render() {
  if (!ctx || !canvas) return;
  const w = canvas.width, h = canvas.height;
  const stage = STAGES[gameState.stageIndex];

  ctx.save();
  if (canvasShake > 1) {
    ctx.translate((Math.random() - 0.5) * canvasShake, (Math.random() - 0.5) * canvasShake);
  }

  drawBackground(stage, w, h);
  drawFlatbedPlatform(w, h);
  drawLocomotive(w, h);
  drawFurnace(w, h);
  drawDriveLever(w, h);
  drawSafezoneMerchant(w, h);
  gameState.pickups.forEach(p => drawPickup(p, w, h));
  drawRemotePlayers(w, h);
  gameState.enemies.forEach(en => drawEntity(en, w, h));
  if (gameState.boss) drawBoss(gameState.boss, w, h);
  drawPlayer(w, h);

  gameState.projectiles.forEach(pr => {
    const scale = projectScale(pr.depth);
    ctx.fillStyle = pr.speed > 1.5 ? '#38bdf8' : '#f97316';
    const x = screenXDiag(pr.xRel, pr.depth, w);
    const y = projectY(pr.depth, h) - 60 * scale;
    ctx.beginPath();
    ctx.arc(x, y, (pr.speed > 1.5 ? 4 : 7) * scale, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function mainLoop(ts) {
  requestAnimationFrame(mainLoop);
  const dt = Math.min((ts - lastTime) / 1000, 0.1) || 0;
  lastTime = ts;
  if (gameState.running) updateGame(dt);
  if (gameState.running) render();

  if (previewCtx) renderAvatarPreview(previewCtx, previewCanvas, ts);
  if (editorCtx) renderAvatarPreview(editorCtx, editorCanvas, ts);
}

// ==================== EVENTOS DE INPUT (PC E MOBILE) ====================
window.addEventListener('keydown', e => {
  player.keys[e.code] = true;
  if (e.code === 'Digit1') selectWeapon(0);
  if (e.code === 'Digit2') selectWeapon(1);
  if (e.code === 'Digit3') selectWeapon(2);
  if (e.code === 'KeyE') triggerInteract();
  if (e.code === 'Space' && player.onGround) { player.vy = 7.5; player.onGround = false; }
  if (e.code === 'Escape' && gameState.running) togglePause();
});
window.addEventListener('keyup', e => { player.keys[e.code] = false; });

window.addEventListener('mousedown', e => {
  if (!gameState.running || gameState.paused) return;
  if (e.button === 0) {
    player.firing = true;
    player.facing = e.clientX > window.innerWidth / 2 ? 1 : -1;
  }
});
window.addEventListener('mouseup', () => { player.firing = false; });

// Controlos Táteis (Joystick e ações) — agora com eixo vertical (cima/baixo)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
if (joyZone) {
  joyZone.addEventListener('touchmove', e => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = joyZone.getBoundingClientRect();
    const dx = clamp((touch.clientX - (rect.left + 55)) / 40, -1, 1);
    const dy = clamp((touch.clientY - (rect.top + 55)) / 40, -1, 1);
    player.joyX = dx; player.joyY = dy;
    joyKnob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
  }, { passive: false });
  joyZone.addEventListener('touchend', () => { player.joyX = 0; player.joyY = 0; joyKnob.style.transform = 'translate(0px, 0px)'; });
}

const lookZone = document.getElementById('look-zone');
if (lookZone) {
  lookZone.addEventListener('touchstart', () => { player.firing = true; }, { passive: true });
  lookZone.addEventListener('touchend', () => { player.firing = false; }, { passive: true });
}

function mobileFire(state) { player.firing = state; }
function mobileJump() { if (player.onGround) { player.vy = 7.5; player.onGround = false; } }

// Arranque
window.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(mainLoop);
});
