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

// Distância, não tempo: cada fase tem 2,33 km. O combustível gasta-se por km percorrido (não por
// segundo): um depósito base cheio (100%) dá só para uns 4,5 km ao acelerador base, por isso o
// carvão (e o combustível de corpos) é mesmo preciso para completar uma fase inteira sem ficar
// a pé a meio do gelo. O Depósito de Combustível nas Melhorias do Comboio aumenta a capacidade.
const STAGE_KM = 2.33;
const SAFEZONE_KM = STAGE_KM / 2;  // área segura/loja a meio da fase
const FUEL_PER_KM = 100 / 4.5;     // % de combustível (do depósito base) gasto por km, ao acelerador base
const BASE_SPEED_KMH = 55;         // velocidade de cruzeiro ao acelerador a 100%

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

const DRIVE_X = 0.5;       // posição relativa da alavanca de condução (centro do comboio, "no meio")
const FURNACE_X = 0.14;    // posição relativa da fornalha
const BASE_WAGON_END_X = 0.56; // fim de base da plataforma/vagão (a melhoria "Plataforma" alarga-a)
const LOCO_FRONT_X = 0.80; // frente/para-choques da locomotiva: zona sólida (colisão)
const SHOP_X = 0.90;       // casa do mercador, no terreno aberto à frente do comboio
const EXIT_X = 0.02;       // ponta de trás do vagão: ultrapassá-la a andar salta-te do comboio sozinho
const REBOARD_SEPARATION_KM = 1.0; // se te afastares a pé mais do que isto, és teletransportado de volta

// Fim real da plataforma, já com a melhoria "Plataforma Reforçada" aplicada (ver melhorias do comboio)
function wagonEndX() { return Math.min(LOCO_FRONT_X - 0.1, BASE_WAGON_END_X + (gameState.upgrades?.platform || 0) * 0.02); }
function locoCenterX() { return (wagonEndX() + LOCO_FRONT_X) / 2; }

const ITEM_SLOTS_BASE = 5; // mochila clássica de 5 slots (carvão / combustível de corpos)

function freshGameState() {
  return {
    running: false, paused: false, mode: 'solo',
    stageIndex: 0,
    phase: 'boarding',      // boarding -> driving -> (safezone) -> boss
    stageDistanceKm: 0, totalDistanceKm: 0,
    safezoneUsed: false, shopOpen: false,
    driving: false, cabOpen: false,
    throttle: 70, speedCap: 100, brake: false, speedMultiplier: 1,
    coalFuel: 75, maxFuel: 100, playerHp: 100, playerMaxHp: 100,
    scrap: 3, coins: 0,
    inventory: [{ type: 'coal', qty: 4 }],
    maxSlots: ITEM_SLOTS_BASE,
    weaponSlots: ['shovel'],   // começa só com a pá; carabina/lança-chamas desbloqueiam-se na loja
    weaponIndex: 0, weaponLevel: 1,
    upgrades: { turret: 0, speed: 0, fuel: 0, platform: 0 }, turretCd: 0,
    kills: 0, blizzard: false,
    bossActive: false, boss: null,
    onTrain: true, offTrainKm: 0, inHouse: false,
    enemies: [], pickups: [], projectiles: [], teammates: [], houses: [], houseItems: []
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
  ['play-modal', 'mp-hub-modal', 'mp-lobby-modal', 'avatar-modal', 'settings-modal', 'howto-modal', 'shop-modal', 'upgrades-modal'].forEach(id => {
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

  // Clicar numa casa (fora do comboio) entra nela diretamente, sem precisar de andar até lá
  canvas.addEventListener('click', e => {
    if (!gameState.running || gameState.paused || gameState.onTrain || gameState.houses.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width, scaleY = canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX, cy = (e.clientY - rect.top) * scaleY;
    const w = canvas.width, h = canvas.height;
    for (let i = gameState.houses.length - 1; i >= 0; i--) {
      const hse = gameState.houses[i];
      const x = screenX(hse.xRel, w);
      const y = h * GROUND_FRAC - depthYOffset(hse.depth, h);
      if (Math.abs(cx - x) < 40 && cy > y - 90 && cy < y + 10) { lootHouse(i); return; }
    }
  });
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
  gameState.speedMultiplier = settings.gameMode === 'turbo' ? 1.35 : 1;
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
  gameState.stageDistanceKm = 0;
  gameState.safezoneUsed = false;
  gameState.shopOpen = false;
  gameState.onTrain = true;
  gameState.offTrainKm = 0;
  gameState.houses = [];
}

// ==================== CONDUÇÃO DO COMBOIO (cabine em primeira pessoa, 3 alavancas) ====================
function tryEngageDriving() {
  if (gameState.bossActive || !gameState.onTrain) return;
  if (Math.abs(player.x - DRIVE_X) > 0.07 || player.depth < 0.5) return;
  if (gameState.coalFuel <= 0) {
    flashPrompt('Sem combustível suficiente para arrancar!');
    return;
  }
  openCab();
}

// Para o motor por completo (deixa de gastar combustível e de avançar), ao contrário do travão
// da cabine, que só reduz a velocidade enquanto seguras o botão.
function stopTrain() {
  gameState.driving = false;
  gameState.cabOpen = false;
  gameState.phase = gameState.phase === 'safezone' ? 'safezone' : 'boarding';
  document.getElementById('cab-modal').classList.add('hidden');
  flashPrompt('Motor desligado. O comboio parou.');
}

// ==================== SAIR/ENTRAR NO COMBOIO ====================
// Dá para sair de duas formas: basta ANDAR para lá da ponta de trás do vagão (acontece sozinho,
// sem precisar de carregar em nada) ou premir [F] a qualquer momento. O comboio continua em
// marcha sozinho; se te afastares a pé mais de REBOARD_SEPARATION_KM, és teletransportado de
// volta automaticamente. Quando estás dentro de uma casa, [F] sai primeiro da casa.
function toggleTrainExit() {
  if (gameState.inHouse) { leaveHouse(); return; }
  if (gameState.bossActive) return;
  if (gameState.onTrain) {
    exitTrain();
  } else {
    gameState.onTrain = true;
    gameState.offTrainKm = 0;
    player.x = 0.3; player.depth = 1;
    flashPrompt('De volta a bordo do comboio.');
  }
}

function exitTrain(arriveX) {
  gameState.onTrain = false;
  gameState.offTrainKm = 0;
  player.x = arriveX !== undefined ? arriveX : 0.5;
  player.depth = 1;
  flashPrompt(gameState.driving ? 'Saltaste do comboio em marcha! Vês a locomotiva a afastar-se — não a percas de vista.' : 'Desceste do comboio.');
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

function runOverEnemy(idx) {
  const en = gameState.enemies[idx];
  if (!en) return;
  gameState.enemies.splice(idx, 1);
  gameState.kills++;
  window.soundFX.hurt();
  gameState.pickups.push({ xRel: clamp(LOCO_FRONT_X + 0.03, 0, 1), depth: en.depth, type: 'corpse', life: 16, bob: 0, isCorpse: true });
  flashPrompt('Atropelado pelo comboio! 💥');
}

function spawnPickup() {
  const roll = Math.random();
  const type = roll > 0.55 ? 'coal' : (roll > 0.2 ? 'scrap' : 'coin');
  // metade na plataforma do vagão, metade no terreno aberto à frente (nunca dentro da locomotiva)
  const xRel = Math.random() > 0.5 ? (0.08 + Math.random() * (wagonEndX() - 0.14)) : (LOCO_FRONT_X + 0.02 + Math.random() * 0.1);
  gameState.pickups.push({ xRel, depth: Math.random() > 0.5 ? 1 : 0, type, life: 22, bob: Math.random() * 10 });
}

// ==================== CASAS PARA EXPLORAR (fora do comboio) ====================
function spawnHouse() {
  gameState.houses.push({ xRel: 0.12 + Math.random() * 0.76, depth: Math.random() > 0.5 ? 1 : 0, bob: Math.random() * 10 });
}

// Entrar na casa muda a cena para o interior dela: lá dentro há mobília (candeeiros, TVs,
// cadeiras...) espalhada que se apanha uma a uma com [E] e se leva para a mochila, para depois
// vender na loja (a casa do mercador, no terreno aberto à frente do comboio).
const HOUSE_LOOT_TYPES = ['lamp', 'tv', 'furniture'];
function enterHouse(idx) {
  const h = gameState.houses[idx];
  if (!h) return;
  gameState.houses.splice(idx, 1);
  gameState.inHouse = true;
  gameState.houseItems = [];
  const count = 2 + Math.floor(Math.random() * 3); // 2 a 4 objetos por casa
  for (let i = 0; i < count; i++) {
    const type = HOUSE_LOOT_TYPES[Math.floor(Math.random() * HOUSE_LOOT_TYPES.length)];
    gameState.houseItems.push({ xRel: 0.15 + Math.random() * 0.7, depth: Math.random() > 0.5 ? 1 : 0, type, bob: Math.random() * 10 });
  }
  player.x = 0.5; player.depth = 1;
  flashPrompt('Entraste numa casa abandonada! Apanha a mobília com [E] para vender na loja.');
}

function leaveHouse() {
  gameState.inHouse = false;
  gameState.houseItems = [];
  player.x = 0.5; player.depth = 1;
  flashPrompt('Saíste da casa.');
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
  if (gameState.inHouse) {
    // Apanhar mobília dentro da casa
    for (let i = gameState.houseItems.length - 1; i >= 0; i--) {
      const it = gameState.houseItems[i];
      if (Math.abs(player.x - it.xRel) < 0.08 && Math.abs(it.depth - player.depth) < 0.3) {
        if (addToInventory(it.type, 1)) { window.soundFX.collect(); gameState.houseItems.splice(i, 1); }
        return;
      }
    }
    if (Math.abs(player.x - 0.04) < 0.08) { leaveHouse(); return; }
    return;
  }
  if (gameState.onTrain) {
    // Alavanca de condução (no meio do comboio): liga OU desliga o motor
    if (Math.abs(player.x - DRIVE_X) < 0.07 && player.depth >= 0.5) {
      if (gameState.driving) stopTrain(); else tryEngageDriving();
      return;
    }
    // Fornalha: consome carvão ou corpos de monstros da mochila
    if (Math.abs(player.x - FURNACE_X) < 0.07) {
      const coalSlot = gameState.inventory.find(it => it.type === 'coal' && it.qty > 0);
      const corpseSlot = gameState.inventory.find(it => it.type === 'corpse' && it.qty > 0);
      if (coalSlot) {
        consumeFromInventory('coal', 1);
        gameState.coalFuel = Math.min(gameState.maxFuel, gameState.coalFuel + 32);
        window.soundFX.stokeCoal();
      } else if (corpseSlot) {
        consumeFromInventory('corpse', 1);
        gameState.coalFuel = Math.min(gameState.maxFuel, gameState.coalFuel + 18);
        window.soundFX.stokeCoal();
      } else {
        flashPrompt('Sem carvão nem combustível orgânico na mochila!');
      }
      return;
    }
    // Loja da área segura (casa do mercador, no terreno aberto à frente do comboio)
    if (gameState.phase === 'safezone' && Math.abs(player.x - SHOP_X) < 0.08) {
      openShop();
      return;
    }
  } else {
    // Voltar a entrar no comboio (a qualquer posição, enquanto fora dele)
    if (Math.abs(player.x - 0.5) < 0.1) { toggleTrainExit(); return; }
    // Casas para explorar: entrar na cena da casa e saquear mobília lá dentro
    for (let i = gameState.houses.length - 1; i >= 0; i--) {
      const h = gameState.houses[i];
      if (Math.abs(player.x - h.xRel) < 0.08 && Math.abs(h.depth - player.depth) < 0.3) { enterHouse(i); return; }
    }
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

// ==================== MELHORIAS DO COMBOIO (pagas com sucata, 4 vias distintas) ====================
const UPGRADE_INFO = {
  turret: { name: 'Torreta Automática', desc: 'Dispara sozinha contra o inimigo mais próximo da locomotiva.', max: 3, costs: [5, 8, 12] },
  speed: { name: 'Velocidade do Comboio', desc: '+8% à velocidade de cruzeiro por nível.', max: 3, costs: [4, 7, 10] },
  fuel: { name: 'Depósito de Combustível', desc: '+25 à capacidade máxima de combustível por nível.', max: 3, costs: [4, 7, 10] },
  platform: { name: 'Plataforma Reforçada', desc: 'Vagão maior (+espaço) e +1 slot na mochila por nível.', max: 3, costs: [3, 6, 9] }
};

function upgradeCost(key) {
  const info = UPGRADE_INFO[key];
  const lvl = gameState.upgrades[key] || 0;
  const bonus = getClassBonus();
  if (lvl >= info.max) return null;
  return Math.max(1, info.costs[lvl] - (bonus.repairDiscount || 0));
}

function buyUpgrade(key) {
  const cost = upgradeCost(key);
  if (cost === null || gameState.scrap < cost) return;
  gameState.scrap -= cost;
  gameState.upgrades[key] = (gameState.upgrades[key] || 0) + 1;
  if (key === 'fuel') gameState.maxFuel += 25;
  if (key === 'platform') gameState.maxSlots++;
  window.soundFX.repairWrench();
  flashPrompt(UPGRADE_INFO[key].name + ' melhorada! Nível ' + gameState.upgrades[key]);
  renderUpgrades();
}

function openUpgradesModal() {
  document.getElementById('upgrades-modal').classList.remove('hidden');
  renderUpgrades();
}
function closeUpgradesModal() { document.getElementById('upgrades-modal').classList.add('hidden'); }

function renderUpgrades() {
  const el = document.getElementById('upgrades-scrap');
  if (el) el.textContent = gameState.scrap;
  Object.keys(UPGRADE_INFO).forEach(key => {
    const lvl = gameState.upgrades[key] || 0;
    const info = UPGRADE_INFO[key];
    const lvlEl = document.getElementById('up-' + key + '-lvl');
    if (lvlEl) lvlEl.textContent = lvl + ' / ' + info.max;
    const btn = document.getElementById('up-' + key + '-btn');
    if (btn) {
      const cost = upgradeCost(key);
      if (cost === null) { btn.textContent = 'NÍVEL MÁXIMO'; btn.disabled = true; }
      else { btn.textContent = 'Melhorar (' + cost + ' 🔩)'; btn.disabled = gameState.scrap < cost; }
    }
  });
}

// ==================== LOJA DA ÁREA SEGURA (moedas, distintas de sucata) ====================
const SHOP_PRICES = { coal: 6, weapon_rifle: 40, weapon_flame: 70, backpack: 35 };
// Itens vendáveis na loja: carvão/corpos (combustível) + mobília saqueada das casas
const SELL_INFO = {
  coal: { icon: '🪨', name: 'Carvão', price: 4 },
  corpse: { icon: '🧟', name: 'Combustível Orgânico', price: 4 },
  lamp: { icon: '💡', name: 'Candeeiro Antigo', price: 8 },
  tv: { icon: '📺', name: 'Televisor Velho', price: 14 },
  furniture: { icon: '🪑', name: 'Mobília Vária', price: 11 }
};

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
    const info = SELL_INFO[it.type];
    if (info) {
      const div = document.createElement('div');
      div.className = 'shop-row';
      div.innerHTML = `<span>${info.icon} ${info.name} x${it.qty}</span>
        <button class="btn-small" onclick="sellItem(${i})">Vender 1 por ${info.price} 🪙</button>`;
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
  const info = SELL_INFO[it.type];
  it.qty--;
  if (it.qty <= 0) gameState.inventory.splice(idx, 1);
  gameState.coins += info ? info.price : 4;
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

  // ---- Combustível e velocidade por DISTÂNCIA (não por tempo): acelerador x moderador x travão ----
  const speedFrac = gameState.driving && !gameState.bossActive ? currentSpeedFraction() : 0;
  const speedUpgradeMul = 1 + (gameState.upgrades?.speed || 0) * 0.08;
  const currentSpeedKmh = BASE_SPEED_KMH * (gameState.speedMultiplier || 1) * speedUpgradeMul * speedFrac;
  const dKm = (currentSpeedKmh * dt) / 3600;

  if (dKm > 0) {
    const burnMul = (activeRoom?.diff === 'brutal' ? 1.6 : 1.0) * (gameState.blizzard ? 1.25 : 1.0) * (1 - (bonus.fuelEff || 0));
    if (!settings.mods.infiniteCoal) {
      gameState.coalFuel = Math.max(bonus.fuelFloor || 0, gameState.coalFuel - dKm * FUEL_PER_KM * burnMul);
    }
    gameState.stageDistanceKm += dKm;
    gameState.totalDistanceKm += dKm;
  }
  if (gameState.coalFuel <= 0 && gameState.driving) {
    gameState.driving = false; gameState.cabOpen = false; gameState.phase = 'boarding';
    document.getElementById('cab-modal').classList.add('hidden');
    flashPrompt('Combustível esgotado! Volta à alavanca depois de reabastecer.');
  }

  window.soundFX.updateTrainChug(dt, gameState.driving ? speedFrac : 0, stage.tracks);
  bgScrollX -= currentSpeedKmh * dt * 0.6;
  if (gameState.cabOpen) {
    const readout = document.getElementById('cab-speed-readout');
    if (readout) readout.textContent = Math.round(currentSpeedKmh);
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
  let nextX = player.x + moveX * 0.26 * speedMul * dt;
  if (gameState.onTrain && !gameState.inHouse) {
    // Colisão sólida com o corpo da locomotiva: não se pode atravessar, só contornar
    if (nextX > wagonEndX() && nextX < LOCO_FRONT_X) {
      nextX = player.x <= wagonEndX() ? wagonEndX() : LOCO_FRONT_X;
    }
    // Andar para lá da ponta de trás do vagão: já não estás na plataforma, logo já saíste do
    // comboio sozinho, sem precisar de carregar em nada — e vê-lo a afastar-se, em marcha.
    if (nextX < EXIT_X && !gameState.bossActive) {
      exitTrain();
    } else {
      player.x = clamp(nextX, EXIT_X, 0.96);
    }
  } else {
    player.x = clamp(nextX, 0.04, 0.96);
  }
  player.depth = clamp(player.depth - moveY * 0.9 * dt, 0, 1);

  // ---- Fora do comboio: a separação cresce enquanto ele segue em marcha sem ti ----
  if (!gameState.onTrain && gameState.driving && currentSpeedKmh > 0) {
    gameState.offTrainKm += currentSpeedKmh * dt / 3600;
    if (gameState.offTrainKm >= REBOARD_SEPARATION_KM) {
      gameState.onTrain = true;
      gameState.offTrainKm = 0;
      player.x = 0.3; player.depth = 1;
      flashPrompt('Ficaste muito para trás! Foste teletransportado de volta ao comboio.');
    }
  }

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
  if (gameState.inHouse) {
    const nearItem = gameState.houseItems.some(it => Math.abs(player.x - it.xRel) < 0.08 && Math.abs(it.depth - player.depth) < 0.3);
    if (nearItem) {
      promptEl.textContent = 'Prima [E] para Apanhar';
      promptEl.classList.remove('hidden');
    } else {
      promptEl.textContent = 'Prima [F] para SAIR da casa';
      promptEl.classList.remove('hidden');
    }
  } else if (gameState.onTrain && Math.abs(player.x - EXIT_X) < 0.1) {
    promptEl.textContent = 'Continua a andar para trás (ou prima [F]) para SALTARES do comboio';
    promptEl.classList.remove('hidden');
  } else if (gameState.onTrain && Math.abs(player.x - DRIVE_X) < 0.07 && player.depth >= 0.5) {
    promptEl.textContent = gameState.driving ? 'Prima [E] para DESLIGAR o motor (parar o comboio)' : 'Prima [E] para CONDUZIR o comboio (alavanca central)';
    promptEl.classList.remove('hidden');
  } else if (gameState.onTrain && Math.abs(player.x - FURNACE_X) < 0.07) {
    promptEl.textContent = 'Prima [E] para alimentar a fornalha (carvão ou combustível de corpos)';
    promptEl.classList.remove('hidden');
  } else if (gameState.onTrain && gameState.phase === 'safezone' && Math.abs(player.x - SHOP_X) < 0.08) {
    promptEl.textContent = 'Prima [E] para entrar na casa do mercador';
    promptEl.classList.remove('hidden');
  } else if (!gameState.onTrain && Math.abs(player.x - 0.5) < 0.1) {
    promptEl.textContent = 'Prima [F] ou [E] para SUBIR de volta ao comboio';
    promptEl.classList.remove('hidden');
  } else if (!gameState.onTrain && gameState.houses.some(h => Math.abs(player.x - h.xRel) < 0.08 && Math.abs(h.depth - player.depth) < 0.3)) {
    promptEl.textContent = 'Prima [E] ou clica na casa para ENTRAR e saquear';
    promptEl.classList.remove('hidden');
  } else if (gameState.pickups.some(p => Math.abs(player.x - p.xRel) < 0.07 && Math.abs(p.depth - player.depth) < 0.3)) {
    promptEl.textContent = 'Prima [E] para Apanhar';
    promptEl.classList.remove('hidden');
  } else {
    promptEl.classList.add('hidden');
  }

  // ---- Progresso do setor por DISTÂNCIA: 2,33 km por fase, sem tempo nenhum envolvido ----
  if (gameState.driving && !gameState.bossActive) {
    if (!gameState.safezoneUsed && gameState.stageDistanceKm >= SAFEZONE_KM) {
      gameState.safezoneUsed = true;
      gameState.phase = 'safezone';
      flashPrompt('Área segura à vista! Vai ao comerciante (direita) para negociar.');
    }
    if (gameState.phase === 'safezone' && gameState.stageDistanceKm >= SAFEZONE_KM + 0.3) {
      gameState.phase = 'driving'; // passou a área segura, continua a marcha
    }
    if (gameState.stageDistanceKm >= STAGE_KM) {
      gameState.stageDistanceKm = STAGE_KM;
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

  if (gameState.onTrain && gameState.driving && Math.random() < dt * 0.35 && gameState.enemies.length < 4 && !gameState.bossActive) spawnEnemy();
  if (gameState.onTrain && gameState.driving && Math.random() < dt * 0.28 && gameState.pickups.length < 4) spawnPickup();
  if (!gameState.onTrain && !gameState.inHouse && Math.random() < dt * 0.15 && gameState.houses.length < 3) spawnHouse();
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

  // Inimigos avançam para o jogador; se chegarem à frente do comboio em marcha, são atropelados
  const ATTACK_X = LOCO_FRONT_X + 0.03;
  if (gameState.onTrain) {
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
      const en = gameState.enemies[i];
      if (gameState.driving && currentSpeedKmh > 0.5 && en.xRel <= ATTACK_X) {
        runOverEnemy(i);
        continue;
      }
      if (en.xRel > ATTACK_X) {
        en.xRel -= 0.12 * dt;
      } else {
        en.attackCd -= dt;
        if (en.attackCd <= 0) {
          en.attackCd = 1.8;
          if (Math.abs(en.depth - player.depth) < 0.3) damagePlayer(5);
        }
      }
    }

    // Torreta automática (melhoria do comboio): dispara sozinha contra o inimigo mais próximo
    const turretLvl = gameState.upgrades?.turret || 0;
    if (turretLvl > 0 && gameState.enemies.length > 0) {
      gameState.turretCd -= dt;
      if (gameState.turretCd <= 0) {
        gameState.turretCd = 2.2 - turretLvl * 0.5;
        let nearest = 0;
        for (let i = 1; i < gameState.enemies.length; i++) {
          if (gameState.enemies[i].xRel < gameState.enemies[nearest].xRel) nearest = i;
        }
        killOrDamageEnemy(nearest, 14 + turretLvl * 10);
        window.soundFX.shootRifle();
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
  const distEl = document.getElementById('hud-distance');
  if (distEl) {
    distEl.textContent = gameState.bossActive ? 'BOSS!' : `${gameState.stageDistanceKm.toFixed(2)} / ${STAGE_KM} km`;
  }
  const driveEl = document.getElementById('hud-drive-status');
  if (driveEl) driveEl.textContent = gameState.onTrain ? (gameState.driving ? '🟢 A CONDUZIR' : '🔴 PARADO (vai à alavanca)') : '';
  const offEl = document.getElementById('hud-offtrain');
  if (offEl) {
    offEl.classList.toggle('hidden', gameState.onTrain);
    if (!gameState.onTrain) offEl.textContent = `🚶 FORA DO COMBOIO • ${gameState.offTrainKm.toFixed(2)} / ${REBOARD_SEPARATION_KM.toFixed(2)} km`;
  }
  document.getElementById('bar-hp').style.width = (gameState.playerHp / gameState.playerMaxHp * 100) + '%';
  document.getElementById('bar-coal').style.width = clamp(gameState.coalFuel / gameState.maxFuel * 100, 0, 100) + '%';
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

// ==================== CÂMARA PLANA, LATERAL (parede em cima, chão em baixo) ====================
// Vista simples, sem perspetiva/diagonal: a câmara segue o JOGADOR, que fica ancorado
// horizontalmente no centro do ecrã; tudo o resto (comboio, plataforma, inimigos, loja)
// desloca-se à volta dele. "depth" 0..1: 0 = mais afastado da câmara (contra a parede), 1 = na
// borda da plataforma (mais perto). A diferença de profundidade só eleva ligeiramente no ecrã,
// sem inclinar nem encolher nada.
const WALL_FLOOR_SPLIT = 0.20; // onde a parede acaba e o chão começa (chão maior, parede menor)
const GROUND_FRAC = 0.85;      // linha do chão onde o jogador/comboio/trilhos assentam (mais em baixo)
const TRAIN_DEPTH = 1;         // a locomotiva/plataforma estão na borda da plataforma, perto da câmara

function screenX(relX, w) { return w * 0.5 + (relX - player.x) * w * 0.95; }
function depthYOffset(depth, h) { return (1 - depth) * h * 0.05; }
// Deslocamento horizontal do "mundo" (texturas de fundo/trilhos): combina o avanço do comboio
// com o próprio movimento lateral do jogador, para que só ele fique mesmo fixo no ecrã — tudo
// o resto (cenário, comboio, trilhos) se desloca, nunca parece pregado ao sítio.
function worldPanPx(w) { return (gameState.onTrain ? bgScrollX : bgScrollX * 0.15) - player.x * w * 0.95; }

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

  const splitY = h * WALL_FLOOR_SPLIT;
  const floorH = h - splitY;
  const panPx = worldPanPx(w);

  // Parede (acima) e chão (abaixo), ambos planos e horizontais; o cenário desliza por baixo do
  // jogador tanto quando o comboio anda como quando o próprio jogador se desloca — só ele é que
  // fica mesmo parado no ecrã.
  if (bgImage.complete && bgImage.naturalWidth > 0) {
    const tileW = bgImage.width, tileH = bgImage.height;
    const destW = floorH * (tileW / tileH);
    let startX = (panPx % destW);
    if (startX > 0) startX -= destW;
    ctx.save();
    ctx.globalAlpha = stage.tunnel ? 0.55 : 0.9;
    for (let x = startX; x < w; x += destW) ctx.drawImage(bgImage, x, splitY, destW, floorH);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, splitY, w, floorH);
    ctx.restore();
  } else {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, splitY, w, floorH);
  }

  // Trilhos de metal sobre travessas, mesmo por baixo dos pés do jogador/comboio (só existem
  // enquanto estamos a bordo do comboio, sobre carris; fora dele é só terreno aberto)
  if (gameState.onTrain && stage.tracks && railImage.complete && railImage.naturalWidth > 0) {
    const rw = h * 0.09;
    const railY = h * GROUND_FRAC;
    let rx = (panPx % rw); if (rx > 0) rx -= rw;
    for (let x = rx; x < w; x += rw) ctx.drawImage(railImage, x, railY, rw, rw);
  }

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

// Plataforma com rodas (vagão plano) que liga a locomotiva ao resto da composição: um
// paralelogramo inclinado (como uma prancha torta), com uma roda em cada um dos 4 cantos.
// É onde o jogador, a fornalha e a alavanca realmente estão "montados". A prancha só existe na
// PARTE DE TRÁS da locomotiva (o vagão); à frente dela é só terreno aberto normal.
function drawFlatbedPlatform(w, h) {
  const groundY = h * GROUND_FRAC;
  const leftX = screenX(0.0, w);
  const rightX = screenX(wagonEndX(), w);
  const skew = 22;   // inclinação do paralelogramo (topo deslocado para a direita)
  const deckH = 22;  // altura da prancha

  // 4 cantos do paralelogramo: baixo-esquerda, baixo-direita, cima-direita, cima-esquerda
  const corners = {
    bl: [leftX, groundY],
    br: [rightX, groundY],
    tr: [rightX + skew, groundY - deckH],
    tl: [leftX + skew, groundY - deckH]
  };

  ctx.save();
  ctx.fillStyle = '#263241';
  ctx.beginPath();
  ctx.moveTo(...corners.bl);
  ctx.lineTo(...corners.br);
  ctx.lineTo(...corners.tr);
  ctx.lineTo(...corners.tl);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Uma roda em cada canto da prancha
  ctx.fillStyle = '#1e293b';
  Object.values(corners).forEach(([wx, wy]) => {
    ctx.beginPath();
    ctx.ellipse(wx, wy + 7, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(wx, wy + 7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
  });
  ctx.restore();
}

// Desenha a locomotiva (pixel art), montada na plataforma, virada para a direita (sentido da
// marcha), sempre presa à mesma linha dos trilhos.
function drawLocomotive(w, h) {
  if (!locoImage.complete || locoImage.naturalWidth === 0) return;
  const scale = Math.max(3, Math.floor(window.innerHeight / 170));
  const dw = locoImage.width * scale, dh = locoImage.height * scale;
  const x = screenX(locoCenterX(), w);
  const y = h * GROUND_FRAC;
  ctx.save();
  ctx.globalAlpha = 0.97;
  ctx.translate(x, y - dh);
  ctx.scale(-1, 1); // a arte original aponta para a esquerda; o comboio viaja para a direita
  ctx.drawImage(locoImage, -dw / 2, 0, dw, dh);
  ctx.restore();
}

function drawFurnace(w, h) {
  const fx = screenX(FURNACE_X, w);
  const y = h * GROUND_FRAC;
  const flicker = 0.6 + Math.sin(performance.now() * 0.012) * 0.15 + Math.random() * 0.08;
  ctx.save();
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(fx - 26, y - 70, 52, 70);
  ctx.globalAlpha = gameState.coalFuel > 0 ? flicker : 0.15;
  ctx.fillStyle = '#f97316';
  ctx.fillRect(fx - 16, y - 52, 32, 22);
  ctx.restore();
}

function drawDriveLever(w, h) {
  const dx = screenX(DRIVE_X, w);
  const y = h * GROUND_FRAC;
  ctx.save();
  ctx.fillStyle = '#334155';
  ctx.fillRect(dx - 10, y - 46, 20, 46);
  ctx.fillStyle = gameState.driving ? '#22c55e' : '#ef4444';
  ctx.save();
  ctx.translate(dx, y - 46);
  ctx.rotate(gameState.driving ? -0.5 : 0.4);
  ctx.fillRect(-4, -34, 8, 34);
  ctx.restore();
  ctx.beginPath(); ctx.arc(dx, y - 80, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Casinha de pixel art genérica (telhado + paredes + porta + janela), usada tanto pela casa do
// mercador como pelas casas para explorar/saquear. Puramente decorativa: não bloqueia o jogador,
// que pode andar à frente ou atrás dela sem colisão nenhuma.
function drawHouseShape(x, y, scale, wallColor, roofColor, label) {
  const w2 = 36 * scale, h2 = 46 * scale;
  ctx.save();
  // paredes
  ctx.fillStyle = wallColor;
  ctx.fillRect(x - w2 / 2, y - h2, w2, h2);
  // telhado (triângulo)
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(x - w2 / 2 - 6 * scale, y - h2);
  ctx.lineTo(x + w2 / 2 + 6 * scale, y - h2);
  ctx.lineTo(x, y - h2 - 24 * scale);
  ctx.closePath();
  ctx.fill();
  // porta
  ctx.fillStyle = '#2b1a12';
  ctx.fillRect(x - 7 * scale, y - 20 * scale, 14 * scale, 20 * scale);
  // janela
  ctx.fillStyle = '#fde68a';
  ctx.globalAlpha = 0.6 + Math.sin(performance.now() * 0.004 + x) * 0.2;
  ctx.fillRect(x - w2 / 2 + 6 * scale, y - h2 + 10 * scale, 9 * scale, 9 * scale);
  ctx.globalAlpha = 1;
  if (label) {
    ctx.fillStyle = '#facc15';
    ctx.font = `bold ${13 * scale}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - h2 - 28 * scale);
  }
  ctx.restore();
}

function drawSafezoneMerchant(w, h) {
  if (gameState.phase !== 'safezone') return;
  const mx = screenX(SHOP_X, w);
  const y = h * GROUND_FRAC;
  drawHouseShape(mx, y, 1.3, '#065f46', '#15803d', 'LOJA');
}

function drawHouse(hse, w, h) {
  const x = screenX(hse.xRel, w);
  const y = h * GROUND_FRAC - depthYOffset(hse.depth, h);
  drawHouseShape(x, y, 1, '#78350f', '#991b1b', null);
}

// Enquanto estás fora do comboio, continuas a vê-lo: se estiver em marcha, afasta-se aos poucos
// (encolhe e sobe em direção à parede) à medida que a separação cresce; se estiver parado, fica
// ali perto, bem visível. Nunca desaparece de repente — não é só "apagar" o comboio.
function drawDepartingTrain(w, h) {
  if (!locoImage.complete || locoImage.naturalWidth === 0) return;
  const t = gameState.driving ? clamp(gameState.offTrainKm / REBOARD_SEPARATION_KM, 0, 1) : 0;
  const baseScale = Math.max(2, Math.floor(window.innerHeight / 220));
  const scale = lerp(baseScale, baseScale * 0.35, t);
  const dw = locoImage.width * scale, dh = locoImage.height * scale;
  const groundY = h * GROUND_FRAC;
  const wallY = h * WALL_FLOOR_SPLIT + 30;
  const y = lerp(groundY, wallY, t);
  const x = lerp(w * 0.72, w * 0.5, t * 0.4);
  ctx.save();
  ctx.globalAlpha = lerp(1, 0.4, t);
  ctx.translate(x, y - dh);
  ctx.scale(-1, 1);
  ctx.drawImage(locoImage, -dw / 2, 0, dw, dh);
  ctx.restore();
}

// ==================== INTERIOR DA CASA (cena separada, mobília para saquear) ====================
function drawHouseInterior(w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#3b2a1f');
  grad.addColorStop(1, '#5c4330');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const splitY = h * WALL_FLOOR_SPLIT;
  ctx.fillStyle = '#2b1d14';
  ctx.fillRect(0, 0, w, splitY);
  ctx.fillStyle = '#6b4a30';
  ctx.fillRect(0, splitY, w, h - splitY);
  // ripado de madeira no chão
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, splitY); ctx.lineTo(x, h); ctx.stroke();
  }
}

const FURNITURE_LOOK = {
  lamp: { icon: '💡', color: '#fde68a' },
  tv: { icon: '📺', color: '#1e293b' },
  furniture: { icon: '🪑', color: '#92400e' }
};
function drawFurnitureItem(it, w, h) {
  const x = screenX(it.xRel, w);
  const y = h * GROUND_FRAC - depthYOffset(it.depth, h);
  const bob = Math.sin(performance.now() * 0.005 + it.bob) * 5;
  const look = FURNITURE_LOOK[it.type] || FURNITURE_LOOK.furniture;
  ctx.save();
  ctx.fillStyle = look.color;
  ctx.fillRect(x - 14, y - 46 + bob, 28, 34);
  ctx.font = '22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(look.icon, x, y - 20 + bob);
  ctx.restore();
}

function drawEntity(en, w, h) {
  const x = screenX(en.xRel, w);
  const y = h * GROUND_FRAC - depthYOffset(en.depth, h);
  const bob = Math.sin(performance.now() * 0.006 + en.xRel * 20) * 4;
  const scale = 2.2;
  if (enemyImage.complete && enemyImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = Math.abs(en.depth - player.depth) < 0.3 ? 1 : 0.55;
    ctx.drawImage(enemyImage, x - (enemyImage.width * scale) / 2, y - enemyImage.height * scale + bob, enemyImage.width * scale, enemyImage.height * scale);
    ctx.restore();
  } else {
    const size = 64;
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(x, y - size * 0.5 + bob, size * 0.5, size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBoss(boss, w, h) {
  const x = screenX(boss.xRel, w);
  const y = h * GROUND_FRAC;
  const s = boss.scale * 90;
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
  const x = screenX(p.xRel, w);
  const y = h * GROUND_FRAC - depthYOffset(p.depth, h);
  const bob = Math.sin(performance.now() * 0.005 + p.bob) * 5;
  const icon = ICONS[p.type];
  ctx.save();
  if (icon && icon.complete && icon.naturalWidth > 0) {
    ctx.drawImage(icon, x - 16, y - 56 + bob, 32, 32);
  } else {
    ctx.fillStyle = p.type === 'coal' ? '#f97316' : (p.type === 'coin' ? '#facc15' : '#38bdf8');
    ctx.fillRect(x - 9, y - 40 + bob, 18, 18);
  }
  ctx.restore();
}

function drawPlayer(w, h) {
  const anim = player.anim;
  const frame = getTintedFrame(anim, player.frame);
  const scale = Math.max(3, Math.floor(window.innerHeight / 220));
  const dw = 32 * scale, dh = 32 * scale;
  const x = screenX(player.x, w);
  const y = h * GROUND_FRAC - depthYOffset(player.depth, h) - dh - player.y;
  ctx.save();
  ctx.translate(x, y);
  if (player.facing < 0) { ctx.scale(-1, 1); ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  else { ctx.drawImage(frame, -dw / 2, 0, dw, dh); }
  ctx.restore();
}

function drawRemotePlayers(w, h) {
  Object.values(MultiplayerClient.remotePlayers).forEach(p => {
    const frame = getTintedFrame('idle', 0);
    const scale = Math.max(3, Math.floor(window.innerHeight / 240));
    const dw = 32 * scale, dh = 32 * scale;
    const depth = p.depth === undefined ? 1 : p.depth;
    const x = screenX(p.x || 0.3, w);
    const y = h * GROUND_FRAC - depthYOffset(depth, h);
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

  if (gameState.inHouse) {
    drawHouseInterior(w, h);
    gameState.houseItems.forEach(it => drawFurnitureItem(it, w, h));
  } else {
    drawBackground(stage, w, h);
    if (gameState.onTrain) {
      drawFlatbedPlatform(w, h);
      drawLocomotive(w, h);
      drawFurnace(w, h);
      drawDriveLever(w, h);
      drawSafezoneMerchant(w, h);
      gameState.pickups.forEach(p => drawPickup(p, w, h));
      drawRemotePlayers(w, h);
      gameState.enemies.forEach(en => drawEntity(en, w, h));
      if (gameState.boss) drawBoss(gameState.boss, w, h);
    } else {
      drawDepartingTrain(w, h);
      gameState.houses.forEach(hse => drawHouse(hse, w, h));
    }
  }
  drawPlayer(w, h);

  gameState.projectiles.forEach(pr => {
    ctx.fillStyle = pr.speed > 1.5 ? '#38bdf8' : '#f97316';
    const x = screenX(pr.xRel, w);
    const y = h * GROUND_FRAC - depthYOffset(pr.depth, h) - 60;
    ctx.beginPath();
    ctx.arc(x, y, pr.speed > 1.5 ? 4 : 7, 0, Math.PI * 2);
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
  if (e.code === 'KeyF' && gameState.running) toggleTrainExit();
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
