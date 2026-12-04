/* Escenas, HUD, diálogos, menús, historia, Ruta Infinita, Desafío del Día y API de pruebas. */
'use strict';
const MODES = {};
const GAME = { ui: [], god: false, autoplay: false, scene: null, t: 0, shake: 0, toast: [], frames: 0, errors: [] };

// ---------- Ayudas comunes para modos ----------
function hurt(s, amount) {
  if (s.inv > 0 || s.done) return false;
  if (!GAME.god) s.hp -= amount || 1;
  s.inv = 1.4; s.hits = (s.hits || 0) + 1;
  AU.sfx('hit'); vibrate(80); GAME.shake = 0.35;
  if (s.hp <= 0) { s.hp = 0; s.done = { win: false }; }
  else chat(s, s.hp === 1 ? CHAT.low[0] : CHAT.hurt[(s.hits || 0) % CHAT.hurt.length]);
  return true;
}
const CHAT = {
  start: { drive: ['LULA', '¿Llegamos ya? ¡Sigamos!'], swing: ['NINA', '¡Agarrate fuerte!'], run: ['CHISPA', '¡Corré, que nos alcanza!'], kart: ['TOBI', '¡Te cubro, Nina!'], dodge: ['TOBI', '¡Ojo con los chorros!'], plaza: ['LULA', '¡Uno, dos, tres... a cantar!'], surf: ['LULA', '¡Qué ola! ¡Vamos juntas!'] },
  flag: [['NINA', '¡Bandera! Vamos bien.'], ['TOBI', 'Si nos caemos, volvemos acá.'], ['CHISPA', '¡Bip! Progreso guardado.']],
  hurt: [['CHISPA', '¡Bip! Eso dolió.'], ['LULA', '¡Uy! ¡Cuidado!'], ['TOBI', '¡Aguantá, ya casi!']],
  low: [['NINA', '¡Un golpe más y nos destiñen!']],
};
function chat(s, line, force) { if (!line || (!force && s.chat && s.chat.t > 0.8)) return; s.chat = { who: line[0], txt: line[1], t: 2.6 }; }
function drawChat(s, y) {
  if (!s.chat || s.chat.t <= 0) return;
  const w = Math.min(230, textW(s.chat.txt) + 40), x = 4;
  g.globalAlpha = Math.min(1, s.chat.t * 3);
  frame(x, y, w, 26, PAL.navy);
  rect(x + 3, y + 3, 20, 20, PAL.white); g.drawImage(ART.portrait(s.chat.who), 0, 0, 32, 32, x + 4, y + 4, 18, 18);
  text((L.SPEAKERS[s.chat.who] || {}).name || s.chat.who, x + 27, y + 4, PAL.gold);
  text(s.chat.txt, x + 27, y + 14, PAL.white);
  g.globalAlpha = 1;
}
function heal(s) { if (s.hp < s.maxHp) { s.hp++; AU.sfx('heal'); return true; } s.score += 100; AU.sfx('coin'); return false; }
function addCoin(s, n, x, y) { const m = (s.mods && s.mods.coins) || 1; s.coins += (n || 1) * m; s.score += 10 * (n || 1) * m; AU.sfx('coin'); if (x != null) FX.burst(x, y, '#ffd23f', 5, 40); }
function addGem(s, x, y, col) { s.gems = (s.gems || 0) + 1; s.score += 100; s.coins += 5; AU.sfx('gem'); if (x != null) { FX.burst(x, y, col || '#5fe3ff', 12, 70); FX.text(x, y - 8, '+100', col); } }
function checkpoint(s, idx) { if (idx > s.checkpoint) { s.checkpoint = idx; AU.sfx('flag'); toast('¡BANDERA DE CONTROL!'); chat(s, CHAT.flag[idx % CHAT.flag.length], true); } }
function say(s, lines) { s.say = (s.say || []).concat(lines); }
function baseState(opts, maxHp) {
  if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.easy) maxHp += 2;
  const mods = Object.assign({ speed: 1, density: 1, coins: 1, bossHp: 1 }, opts.mods || {});
  const mhp = opts.hp != null ? Math.min(opts.hp, maxHp) : (mods.hp || maxHp);
  return { t: 0, hp: opts.carryHp != null ? Math.min(opts.carryHp, maxHp) : mhp, maxHp: mods.hp || maxHp, coins: 0, score: 0, gems: 0, inv: 0, checkpoint: opts.checkpoint || 0,
    done: null, say: [], bossOn: false, bossHp: 0, bossMax: 1, progress: 0, flags: [], opts, mods, D: L.diff(opts.difficulty || 0), rng: L.makeRng(opts.seed || 1234), stats: {} };
}
function toast(t) { GAME.toast.push({ t, life: 1.6 }); }

// ---------- HUD ----------
function drawHUD(s, title) {
  rect(0, 0, W, 15, PAL.navy); rect(0, 15, W, 1, PAL.ink); rect(0, 14, W, 1, PAL.navy2);
  for (let i = 0; i < s.maxHp; i++) g.drawImage(ART.heart(i < s.hp), 4 + i * 9, 4);
  if (s.hp <= 1 && s.maxHp > 1 && Math.floor(GAME.t * 4) % 2) g.drawImage(ART.heart(false), 4, 4);
  text(title, W / 2, 4, PAL.white, 1, 'c');
  const ct = 'X ' + s.coins;
  g.drawImage(ART.coin(Math.floor(GAME.t * 10)), W - 26 - textW(ct), 3);
  text(ct, W - 17 - textW(ct) + 2, 4, PAL.gold);
  // pausa
  rect(W - 13, 3, 3, 9, PAL.white); rect(W - 8, 3, 3, 9, PAL.white);
  // progreso
  if (!s.bossOn && s.progress != null) {
    const bw = Math.min(160, W * 0.4), bx = W / 2 - bw / 2;
    rect(bx, 17, bw, 3, PAL.ink); rect(bx, 17, bw * L.clamp(s.progress, 0, 1), 3, PAL.gold);
    for (const f of s.flags || []) rect(bx + bw * f - 1, 16, 2, 5, PAL.green);
    rect(bx + bw * L.clamp(s.progress, 0, 1) - 1, 16, 3, 5, PAL.white);
  }
  if (s.bossOn) {
    const bw = Math.min(200, W * 0.5), bx = W / 2 - bw / 2;
    text(s.bossName || 'JEFE', W / 2, 18, PAL.red, 1, 'c');
    rect(bx, 27, bw, 5, PAL.ink); rect(bx + 1, 28, (bw - 2) * L.clamp(s.bossHp / s.bossMax, 0, 1), 3, PAL.red);
  }
}
// ---------- Caja de diálogo ----------
const DLG = {
  lines: null, i: 0, chars: 0, onEnd: null,
  open(lines, onEnd) { this.lines = lines; this.i = 0; this.chars = 0; this.onEnd = onEnd || null; },
  active() { return !!this.lines; },
  update(dt) {
    if (!this.lines) return;
    const full = L.SPEAKERS[this.lines[this.i][0]] ? this.lines[this.i][1] : this.lines[this.i][1];
    const before = Math.floor(this.chars);
    this.chars = Math.min(full.length, this.chars + dt * 45);
    if (Math.floor(this.chars) !== before && Math.floor(this.chars) % 3 === 0) AU.sfx('blip');
    if (tapped() || hit('a')) {
      if (this.chars < full.length) this.chars = full.length;
      else { this.i++; this.chars = 0; if (this.i >= this.lines.length) { const cb = this.onEnd; this.lines = null; if (cb) cb(); } }
    }
  },
  draw() {
    if (!this.lines) return;
    const [who, txt] = this.lines[this.i];
    const h = 50, y = H - h - 3, x = 3, w = W - 6;
    frame(x, y, w, h, PAL.navy);
    rect(x + 5, y + 6, 36, 36, PAL.white); g.drawImage(ART.portrait(who), x + 7, y + 8);
    text((L.SPEAKERS[who] || { name: who }).name, x + 48, y + 6, PAL.gold);
    const lines = wrap(txt.slice(0, Math.floor(this.chars)), w - 58, 1);
    lines.slice(0, 3).forEach((ln, i) => text(ln, x + 48, y + 18 + i * 10, PAL.white));
    if (this.chars >= txt.length && Math.floor(GAME.t * 3) % 2) { text('>', x + w - 10, y + h - 11, PAL.gold); }
  },
};

// ---------- UI de botones táctiles para menús ----------
const UI = {
  tapIn(x, y, w, h) { return IN.taps.some((t) => t.x >= x && t.y >= y && t.x < x + w && t.y < y + h); },
  button(label, x, y, w, h, opts) {
    opts = opts || {};
    const dis = opts.disabled;
    const col = dis ? PAL.gray2 : opts.color || PAL.navy2;
    frame(x, y, w, h, col, opts.sel ? PAL.gold : PAL.white);
    if (opts.icon) opts.icon(x, y, w, h);
    text(label, x + w / 2 + (opts.icon ? 6 : 0), y + h / 2 - 3, dis ? PAL.gray : PAL.white, opts.scale || 1, 'c');
    if (opts.sub) text(opts.sub, x + w / 2, y + h - 9, PAL.gold, 1, 'c');
    GAME.ui.push({ label: normTxt(label), x, y, w, h, dis: !!dis });
    const t = this.tapIn(x, y, w, h);
    if (t) AU.sfx(dis ? 'back' : 'select');
    return t && !dis;
  },
};

// ---------- Escenas ----------
function go(scene) { GAME.scene = scene; IN.btns = []; IN.taps.length = 0; IN.virt = null; if (scene.enter) scene.enter(); }

// Fondo animado compartido (atardecer en la costa, saturación según progreso)
function coastBackdrop(t, sat) {
  if (sat != null && sat < 1) g.filter = `saturate(${sat})`;
  ART.sky(['#2a1458', '#6a2a7a', '#c2457a', '#ff7f6b', '#ffb36b'], 'coast', 150);
  ART.sun(W * 0.68, 110, 26, '#fff3a0', '#ff5f6b');
  ART.cloud(Math.round((t * 4) % (W + 80)) - 60, 30, 1, '#ff9ab8');
  ART.cloud(Math.round((t * 2.5 + 200) % (W + 80)) - 60, 55, 2, '#c2659a');
  ART.tile(ART.ridge(512, 70, 7, '#5a2a7a', '#8a4a9a', 1, 0.55), t * 6, 85);
  ART.seaBand(130, 40, t, '#3a3aa0', '#6a7ae0', '#ffb3c8');
  ART.tile(ART.ridge(400, 80, 3, '#2a1c4a', '#4a3a7a', 1.5, 0.45), t * 18, 120);
  rect(0, 170, W, H - 170, '#24183a');
  g.filter = 'none';
}

const SceneTitle = {
  enter() { AU.startSong('title'); this.t = 0; },
  update(dt) { this.t += dt; if (tapped() || IN.taps.length) go(SceneMenu); },
  draw() {
    const t = this.t;
    coastBackdrop(GAME.t, SAVE.story.ended ? 1 : 0.55 + 0.45 * SAVE.story.done.length / 7);
    // ruta y La Cotorra de costado
    rect(0, 168, W, 4, '#4b4866'); for (let i = -((t * 120) % 24); i < W; i += 24) rect(i, 175, 12, 2, '#ffd23f'); rect(0, 172, W, 30, '#3a3460');
    const vx = W * 0.3 + Math.sin(t * 0.7) * 20;
    drawVanSide(vx, 172, t);
    const logoY = 26 + Math.round(Math.sin(t * 2) * 2);
    const cols = ['#ff6f91', '#ff9a3c', '#ffd23f', '#3ee08f', '#6fd3ff', '#4f7bff', '#b36bff'];
    const word = 'LA BANDA PRISMA';
    let x = W / 2 - textW(word, 3) / 2; let ci = 0;
    for (const ch of word) { const c = ch === ' ' ? null : cols[ci++ % 7]; text(ch, x, logoY + (ch === ' ' ? 0 : Math.round(Math.sin(t * 4 + x * 0.05) * 1.5)), c || PAL.white, 3, null, PAL.ink); x += textW(ch, 3) + 3; }
    text('RUTA DEL ARREBOL', W / 2, logoY + 28, PAL.white, 1, 'c');
    if (Math.floor(t * 2) % 2 === 0) text('TOCÁ LA PANTALLA PARA EMPEZAR', W / 2, 76, PAL.gold, 1, 'c');
    text('V1.0', W - 4, H - 10, PAL.gray, 1, 'r');
  },
};
function drawVanSide(x, groundY, t, col) {
  col = col || ART.look(SAVE.sel.char, SAVE.sel.fit[SAVE.sel.char]).shirt || '#ff3b5c';
  const b = Math.round(Math.sin(t * 12) * 0.6);
  const dk = mix(col, '#140c28', 0.45);
  // amigos parados
  [['nina', 8], ['tobi', 20], ['lula', 32]].forEach(([id, ox], i) => { const sp = ART.char(id, SAVE.sel.fit[id] || 0, i === 1 ? 'wave' : 'stand', Math.floor(t * 3)); g.drawImage(sp, Math.round(x + ox - 9), groundY - 40 + b); });
  rect(x - 2, groundY - 22 + b, 56, 12, dk); rect(x - 1, groundY - 22 + b, 54, 10, col); rect(x + 38, groundY - 30 + b, 3, 9, '#2a2440'); rect(x + 4, groundY - 31 + b, 37, 2, '#3a3460');
  rect(x + 44, groundY - 26 + b, 10, 6, '#9ad8ff'); rect(x + 52, groundY - 18 + b, 4, 3, '#fff3a0');
  for (const wx of [x + 4, x + 38]) { rect(wx, groundY - 12, 12, 12, PAL.ink); rect(wx + 3, groundY - 9, 6, 6, '#4b4866'); const a = (t * 20) % 6; rect(wx + 5, groundY - 9 + (a < 3 ? 0 : 3), 2, 3, '#8c8aa6'); }
}

const SceneMenu = {
  enter() { AU.startSong('title'); },
  update() {},
  draw() {
    coastBackdrop(GAME.t, SAVE.story.ended ? 1 : 0.55 + 0.45 * SAVE.story.done.length / 7);
    text('LA BANDA PRISMA', W / 2, 10, PAL.gold, 2, 'c');
    g.drawImage(ART.coin(Math.floor(GAME.t * 10)), W / 2 - 24, 30); text('X ' + SAVE.coins, W / 2 - 12, 31, PAL.gold);
    const bw = Math.min(150, (W - 30) / 2), bh = 24, gx = 8, x1 = W / 2 - bw - gx / 2, x2 = W / 2 + gx / 2;
    const hasStory = SAVE.story.started;
    const items = [
      [hasStory ? (SAVE.story.ended ? 'HISTORIA' : 'CONTINUAR') : 'NUEVA HISTORIA', () => startStory(), false, `${SAVE.story.done.length}/7 PRISMAS`],
      ['RUTA INFINITA', () => startEndless(), !L.endlessUnlocked(SAVE), L.endlessUnlocked(SAVE) ? 'RÉCORD ' + L.fmtNum(SAVE.endless.best) : 'TERMINÁ LA HISTORIA'],
      ['DESAFÍO DEL DÍA', () => startDaily(), !L.endlessUnlocked(SAVE), L.endlessUnlocked(SAVE) ? L.dailyChallenge(L.dateKey()).mods.map((m) => m.name).join(' + ').slice(0, 26) : 'TERMINÁ LA HISTORIA'],
      ['TIENDA', () => go(SceneShop), false, ''],
      ['LOGROS', () => go(SceneAch), false, `${Object.keys(SAVE.ach).length}/${L.ACH.length}`],
      ['RÉCORDS', () => go(SceneRecords), false, ''],
    ];
    items.forEach(([lab, fn, dis, sub], i) => {
      const x = i % 2 ? x2 : x1, y = 44 + Math.floor(i / 2) * (bh + 30);
      if (UI.button(lab, x, y, bw, bh + 22, { disabled: dis, sub, color: i === 0 ? '#5a1c6a' : PAL.navy2 })) fn();
    });
    if (UI.button('AJUSTES', W - 64, H - 22, 60, 18)) go(SceneSettings);
  },
};

// ---------- Mapa del Arrebol (historia) ----------
const MAPNODES = [[0.1, 0.78], [0.24, 0.57], [0.38, 0.77], [0.52, 0.54], [0.65, 0.75], [0.78, 0.53], [0.9, 0.72]];
const SceneMap = {
  sel: null,
  enter() { AU.startSong('map'); this.sel = null; },
  update() {},
  draw() {
    const done = SAVE.story.done.length;
    coastBackdrop(GAME.t, 0.3 + 0.7 * done / 7);
    rect(0, 16, W, H - 16, 'rgba(20,12,40,0.35)');
    text('EL ARREBOL', W / 2, 20, PAL.white, 2, 'c');
    text(done < 7 ? `PRISMAS: ${done}/7` : '¡EL ARREBOL TIENE TODOS SUS COLORES!', W / 2, 38, PAL.gold, 1, 'c');
    if (done < 7) text(done === 0 ? 'EL BARÓN GRIS SE LLEVÓ LOS COLORES. ¡RECUPERALOS!' : 'CADA PRISMA LE DEVUELVE COLOR AL MAPA', W / 2, 50, PAL.white, 1, 'c');
    const pts = MAPNODES.map(([a, b]) => [Math.round(20 + a * (W - 40)), Math.round(b * H)]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      for (let k = 0; k <= 12; k++) { const x = x0 + (x1 - x0) * k / 12, y = y0 + (y1 - y0) * k / 12; rect(x - 1, y - 1, 3, 3, SAVE.story.done.includes(L.WORLDS[i].id) ? PAL.gold : PAL.gray2); }
    }
    L.WORLDS.forEach((w, i) => {
      const [x, y] = pts[i];
      const unlocked = L.isWorldUnlocked(SAVE, w.id), isDone = SAVE.story.done.includes(w.id);
      const isNext = L.nextStoryWorld(SAVE) === w.id;
      const r = isNext ? 13 + Math.round(Math.sin(GAME.t * 5)) : 12;
      rect(x - r, y - r + 2, r * 2, r * 2 - 4, PAL.ink); rect(x - r + 2, y - r, r * 2 - 4, r * 2, PAL.ink);
      rect(x - r + 2, y - r + 2, r * 2 - 4, r * 2 - 4, isDone ? w.color : unlocked ? '#3a3460' : '#24223a');
      if (isDone) g.drawImage(ART.prisma('#fff7ea', Math.floor(GAME.t * 8)), x - 7, y - 9);
      else text(unlocked ? String(w.n) : '?', x, y - 3, unlocked ? PAL.white : PAL.gray2, 1, 'c');
      const st = SAVE.stars[w.id] || 0;
      for (let k = 0; k < 3; k++) text('*', x - 7 + k * 6, y + r + 2, k < st ? PAL.gold : PAL.gray2, 1);
      if (isNext) { text('¡ACÁ!', x, y - r - 20, PAL.gold, 1, 'c'); }
      if (unlocked) text(w.name.split(' ').slice(-1)[0], x, y - r - 10, isDone ? w.color : PAL.white, 1, 'c');
      if (UI.tapIn(x - 18, y - 18, 36, 36)) { AU.sfx(unlocked ? 'select' : 'back'); if (unlocked) this.sel = w.id; else toast('PRIMERO RECUPERÁ EL PRISMA ANTERIOR'); }
    });
    if (this.sel) {
      const w = L.WORLDS[L.worldIndex(this.sel)];
      const bx = W / 2 - 130, by = 70;
      frame(bx, by, 260, 100, PAL.navy, w.color);
      text(w.hud, W / 2, by + 8, w.color, 1, 'c');
      wrap(w.desc, 240, 1).forEach((ln, i) => text(ln, W / 2, by + 22 + i * 10, PAL.white, 1, 'c'));
      text('RÉCORD: ' + L.fmtNum(SAVE.best[w.id] || 0) + '   ESTRELLAS: ' + (SAVE.stars[w.id] || 0) + '/3', W / 2, by + 48, PAL.gold, 1, 'c');
      if (UI.button('¡A JUGAR!', bx + 20, by + 64, 130, 26, { color: '#1d8a5a' })) { const id = this.sel; this.sel = null; playStoryWorld(id); }
      else if (UI.button('VOLVER', bx + 160, by + 64, 80, 26)) this.sel = null;
    } else {
      if (UI.button('MENÚ', 4, H - 22, 50, 18)) go(SceneMenu);
      const nx = L.nextStoryWorld(SAVE);
      if (nx && UI.button('SIGUIENTE MUNDO', W - 118, H - 22, 114, 18, { color: '#1d8a5a' })) playStoryWorld(nx);
      if (!nx && SAVE.story.ended && UI.button('VER FINAL', W - 90, H - 22, 86, 18)) go(SceneEnding);
    }
  },
};

// ---------- Escena de diálogo con fondo ----------
function SceneDialog(lines, next, bgWorld) {
  return {
    enter() { DLG.open(lines, () => next()); },
    update(dt) { DLG.update(dt); },
    draw() {
      if (bgWorld && MODES[bgWorld] && MODES[bgWorld].backdrop) MODES[bgWorld].backdrop(GAME.t);
      else coastBackdrop(GAME.t, 0.4 + 0.6 * SAVE.story.done.length / 7);
      // la banda parada en escena
      const ids = ['nina', 'tobi', 'lula', 'chispa'];
      if (lines.some((l) => l[0] === 'BARON')) ids.push('baron');
      ids.forEach((id, i) => { const who = DLG.lines && DLG.lines[DLG.i] ? DLG.lines[DLG.i][0].toLowerCase() : ''; const talking = who === id; const sp = ART.char(id, SAVE.sel.fit[id] || 0, talking ? 'wave' : 'stand', Math.floor(GAME.t * (talking ? 4 : 1))); g.drawImage(sp, Math.round(W / 2 - ids.length * 14 + i * 28), 128 - (talking ? Math.round(Math.abs(Math.sin(GAME.t * 6)) * 2) : 0)); });
      DLG.draw();
    },
  };
}

// ---------- Jugar un modo ----------
let PLAY = null; // {mode, s, ctx, title}
function startStory() {
  if (!SAVE.story.started) { SAVE.story.started = true; storeSave(); go(SceneDialog(L.STORY.prologue, () => go(SceneMap))); }
  else go(SceneMap);
}
function playStoryWorld(id) {
  const first = !SAVE.story.done.includes(id);
  const w = L.WORLDS[L.worldIndex(id)];
  const begin = () => startPlay(id, { difficulty: 0, seed: L.hashStr('story-' + id) }, { story: true, first, title: w.hud });
  if (first) go(SceneDialog(L.STORY.intro[id], begin, id)); else begin();
}
function startPlay(id, opts, ctx) {
  const mode = MODES[id];
  FX.clear();
  const s = mode.init(opts);
  PLAY = { id, mode, s, ctx, opts, title: ctx.title || L.WORLDS[L.worldIndex(id)].hud, bossSaid: false, endT: 0, paused: false };
  go(ScenePlay);
}
const ScenePlay = {
  enter() { if (MODES[PLAY.id].song === null) AU.stopSong(); else AU.startSong(MODES[PLAY.id].song || PLAY.id); },
  update(dt) {
    const P = PLAY, s = P.s, mode = P.mode;
    const blocking = P.paused || DLG.active() || (s.say && s.say.length) || s.done;
    IN.btns = blocking ? [] : (mode.controls ? mode.controls(s) : []).concat([{ id: 'pause', x: W - 22, y: 0, w: 22, h: 18 }]);
    if (P.paused) return;
    if (hit('pause')) { P.paused = true; AU.sfx('select'); return; }
    if (DLG.active()) { DLG.update(dt); return; }
    if (s.say && s.say.length) { const lines = s.say; s.say = []; DLG.open(lines); return; }
    if (s.bossOn && !P.bossSaid) { P.bossSaid = true; if (mode.song !== null) AU.startSong('boss'); AU.sfx('boss'); if (P.ctx.story && P.ctx.first) { DLG.open(L.STORY.boss[P.id]); return; } toast('¡' + (s.bossName || 'JEFE') + '!'); }
    if (s.done) {
      P.endT += dt;
      if (P.endT > (s.done.win ? 1.4 : 1.0)) finishPlay();
      FX.update(dt);
      return;
    }
    if (GAME.autoplay && mode.auto) IN.virt = Object.assign({ held: {}, hit: {} }, mode.auto(s) || {}); else IN.virt = null;
    if (s.t === 0) chat(s, CHAT.start[P.id], true);
    if (s.chat) s.chat.t -= dt;
    s.t += dt; if (s.inv > 0) s.inv -= dt;
    mode.update(s, dt);
    FX.update(dt);
    if (s.done && s.done.win) { AU.sfx('win'); vibrate(60); } else if (s.done) AU.sfx('lose');
  },
  draw() {
    const P = PLAY, s = P.s;
    const sh = GAME.shake > 0 ? Math.round((Math.random() - 0.5) * 6 * GAME.shake) : 0;
    g.save(); g.translate(sh, 0);
    P.mode.draw(s);
    g.restore();
    if (P.mode.controls && !s.done && !DLG.active() && !P.paused) for (const b of P.mode.controls(s)) drawCtl(b, held(b.id));
    drawHUD(s, P.title);
    if (!s.done) drawChat(s, P.id === 'kart' ? 56 : 50);
    if (s.done) {
      rect(0, H / 2 - 18, W, 30, 'rgba(20,12,40,0.7)');
      text(s.done.win ? '¡LO LOGRASTE!' : '¡UY!', W / 2, H / 2 - 10, s.done.win ? PAL.gold : PAL.red, 2, 'c');
    }
    DLG.draw();
    if (P.paused) {
      rect(0, 0, W, H, 'rgba(20,12,40,0.78)');
      text('PAUSA', W / 2, 40, PAL.white, 3, 'c');
      if (UI.button('SEGUIR', W / 2 - 60, 80, 120, 24, { color: '#1d8a5a' })) P.paused = false;
      else if (UI.button('REINTENTAR', W / 2 - 60, 110, 120, 24)) { P.paused = false; retryPlay(false); }
      else if (UI.button('SALIR', W / 2 - 60, 140, 120, 24)) { P.paused = false; leavePlay(); }
    }
  },
};
function drawCtl(b, on) {
  if (b.hidden) return;
  g.globalAlpha = on ? 0.7 : 0.3;
  rect(b.x + 2, b.y, b.w - 4, b.h, PAL.ink); rect(b.x, b.y + 2, b.w, b.h - 4, PAL.ink);
  rect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, on ? (b.col || PAL.gold) : PAL.navy2);
  g.globalAlpha = 1;
  if (b.glow && Math.floor(GAME.t * 6) % 2) { rect(b.x, b.y - 2, b.w, 2, PAL.gold); }
  text(b.label || '', b.x + b.w / 2, b.y + b.h / 2 - 3, on ? PAL.ink : PAL.white, 1, 'c', false);
}
function leavePlay() {
  const ctx = PLAY.ctx;
  PLAY = null; IN.virt = null;
  if (ctx.endless) endEndless(); else if (ctx.daily) go(SceneMenu); else go(SceneMap);
}
function retryPlay(fromCheckpoint) {
  const P = PLAY;
  const opts = Object.assign({}, P.opts, { checkpoint: fromCheckpoint ? P.s.checkpoint : 0 });
  startPlay(P.id, opts, P.ctx);
}
function finishPlay() {
  const P = PLAY, s = P.s, ctx = P.ctx;
  const result = { win: !!s.done.win, score: Math.round(s.score + (s.done.win ? s.hp * 500 : 0)), coins: s.coins, hpLeft: s.hp, maxHp: s.maxHp, extra: s.done };
  // estadísticas
  const st = SAVE.stats;
  st.gems += s.gems || 0; st.friends += s.stats.friends || 0; st.drifts += s.stats.drifts || 0; st.perfects += s.stats.perfects || 0;
  st.tricks += s.stats.tricks || 0; st.jumps += s.stats.jumps || 0; st.maxCombo = Math.max(st.maxCombo, s.stats.maxCombo || 0);
  if (s.done.win && s.done.kartFirst) st.kartFirst++;
  if (ctx.endless) { storeSave(); return endlessStageDone(result); }
  if (ctx.daily) {
    const r = L.applyResult(SAVE, P.id, result, { daily: true });
    const d = L.applyDaily(SAVE, ctx.key, result.score, result.win);
    afterSave();
    return go(SceneResults({ result, stars: r.stars, newBest: d.newBest, world: P.id, daily: true, ctx }));
  }
  const r = L.applyResult(SAVE, P.id, result, ctx);
  afterSave();
  go(SceneResults({ result, stars: r.stars, newBest: r.newBest, world: P.id, notes: r.notes, ctx }));
}
function afterSave() { for (const a of L.checkAch(SAVE)) toast('LOGRO: ' + a.name); storeSave(); }

function SceneResults(R) {
  return {
    enter() { if (R.result.win) AU.startSong('map'); else AU.stopSong(); this.t = 0; },
    update(dt) { this.t += dt; },
    draw() {
      const w = L.WORLDS[L.worldIndex(R.world)];
      if (MODES[R.world].backdrop) MODES[R.world].backdrop(GAME.t); else coastBackdrop(GAME.t, 1);
      rect(0, 0, W, H, 'rgba(20,12,40,0.6)');
      const win = R.result.win;
      const head = R.daily ? (win ? '¡DESAFÍO SUPERADO!' : 'DESAFÍO FALLIDO') : win ? (R.notes && R.notes.includes('prisma') ? '¡' + w.prisma + ' RECUPERADO!' : '¡MUNDO SUPERADO!') : '¡TE DESTIÑERON!';
      text(head, W / 2, 20, win ? w.color : PAL.red, 2, 'c');
      if (win) {
        const big = ART.prisma(w.color, Math.floor(GAME.t * 8));
        const bob = Math.round(Math.sin(GAME.t * 3) * 3);
        g.drawImage(big, W / 2 - 15, 42 + bob, 30, 38);
        for (let k = 0; k < 6; k++) ART.sparkle(W / 2 + Math.cos(GAME.t * 2 + k) * 30, 60 + Math.sin(GAME.t * 2 + k) * 24, Math.floor(GAME.t * 8 + k), w.color);
        for (let k = 0; k < 3; k++) text('*', W / 2 - 30 + k * 24, 86, k < R.stars && this.t > 0.4 + k * 0.3 ? PAL.gold : PAL.gray2, 3);
      }
      text('PUNTOS: ' + L.fmtNum(R.result.score), W / 2, 116, PAL.white, 1, 'c');
      text('MONEDAS: +' + R.result.coins, W / 2, 128, PAL.gold, 1, 'c');
      if (R.newBest && win) text('¡NUEVO RÉCORD!', W / 2, 140, Math.floor(GAME.t * 4) % 2 ? PAL.gold : PAL.pink, 1, 'c');
      if (!win) text(R.result.extra && R.result.extra.reason ? R.result.extra.reason : 'TOCÁ REINTENTAR: ARRANCÁS DESDE LA ÚLTIMA BANDERA.', W / 2, 140, PAL.white, 1, 'c');
      if (this.t < 0.6) return;
      if (win) {
        if (UI.button('SEGUIR', W / 2 - 60, 160, 120, 26, { color: '#1d8a5a' })) {
          if (R.daily) return go(SceneMenu);
          if (R.notes && R.notes.includes('prisma') && R.ctx.first) {
            const after = () => (R.notes.includes('ending') ? go(SceneDialog(L.STORY.outro.surf, () => go(SceneDialog(L.STORY.ending, () => go(SceneEnding))))) : go(SceneMap));
            if (R.world === 'surf') after(); else go(SceneDialog(L.STORY.outro[R.world], after, R.world));
          } else go(SceneMap);
        }
      } else {
        if (UI.button('REINTENTAR', W / 2 - 130, 160, 120, 26, { color: '#1d8a5a' })) { if (R.daily) startDaily(); else startPlay(R.world, Object.assign({}, PLAY ? PLAY.opts : {}, { checkpoint: PLAY ? PLAY.s.checkpoint : 0 }), R.ctx); }
        else if (UI.button('SALIR', W / 2 + 10, 160, 120, 26)) go(R.daily ? SceneMenu : SceneMap);
      }
    },
  };
}

// ---------- Final y créditos ----------
const CREDITS = ['LA BANDA PRISMA', 'RUTA DEL ARREBOL', '', 'NINA · TOBI · LULA · CHISPA', 'Y EL BARÓN GRIS, AHORA CON GAFAS', '', 'IDEA: RICK', 'DISEÑO, CÓDIGO, ARTE Y MÚSICA:', 'GENERADOS POR CÓDIGO PARA ESTE JUEGO', '', 'GRACIAS POR DEVOLVERLE', 'LOS COLORES AL ARREBOL', '', 'LA RUTA NUNCA TERMINA...'];
const SceneEnding = {
  enter() { AU.startSong('ending'); this.t = 0; },
  update(dt) { this.t += dt; if (this.t > 4 && (tapped())) go(SceneDialog(L.STORY.postEnding, () => go(SceneMenu))); },
  draw() {
    const t = this.t;
    coastBackdrop(GAME.t, 1);
    // la banda en La Cotorra al atardecer con el Barón
    rect(0, 168, W, 4, '#4b4866'); rect(0, 172, W, 44, '#3a3460'); for (let i = -((t * 60) % 24); i < W; i += 24) rect(i, 175, 12, 2, '#ffd23f');
    drawVanSide(W * 0.18, 172, t);
    g.drawImage(ART.char('baron', SAVE.sel.fit.baron || 0, 'wave', Math.floor(t * 3)), Math.round(W * 0.18 + 58), 147);
    g.drawImage(ART.char('chispa', SAVE.sel.fit.chispa || 0, 'run', Math.floor(t * 8)), Math.round(W * 0.18 - 26), 148);
    const y0 = 200 - t * 14;
    CREDITS.forEach((c, i) => { const y = y0 + i * 14; if (y > 16 && y < 160) text(c, W * 0.66, y, i === 0 ? PAL.gold : PAL.white, 1, 'c'); });
    if (t > 4 && Math.floor(t * 2) % 2) text('TOCÁ PARA SEGUIR', W * 0.66, 190, PAL.gold, 1, 'c');
  },
};

// ---------- Ruta Infinita ----------
let RUN = null;
function startEndless() {
  if (!L.endlessUnlocked(SAVE)) return toast('TERMINÁ LA HISTORIA PRIMERO');
  RUN = { seed: (Date.now() & 0x7fffffff) >>> 0, i: 0, scores: [], hp: 3, coins: 0 };
  SAVE.endless.runs++; storeSave();
  go(SceneStageCard);
}
const SceneStageCard = {
  enter() { this.t = 0; this.st = L.endlessStage(RUN.seed, RUN.i); AU.startSong('map'); },
  update(dt) { this.t += dt; if (this.t > 1.8 || (this.t > 0.4 && tapped())) { const st = this.st; startPlay(st.world, { difficulty: st.difficulty, seed: st.seed, short: true, carryHp: RUN.hp }, { endless: true, title: `RUTA INFINITA · ETAPA ${RUN.i + 1}` }); } },
  draw() {
    const w = L.WORLDS[L.worldIndex(this.st.world)];
    if (MODES[w.id].backdrop) MODES[w.id].backdrop(GAME.t);
    rect(0, 0, W, H, 'rgba(20,12,40,0.55)');
    text('ETAPA ' + (RUN.i + 1), W / 2, 50, PAL.gold, 3, 'c');
    text(w.name, W / 2, 85, w.color, 2, 'c');
    text('PUNTOS: ' + L.fmtNum(L.endlessScore(RUN.scores)), W / 2, 115, PAL.white, 1, 'c');
    for (let i = 0; i < RUN.hp; i++) g.drawImage(ART.heart(true), W / 2 - RUN.hp * 5 + i * 10, 130);
    text('DIFICULTAD ' + '>'.repeat(Math.min(12, Math.round(this.st.difficulty))), W / 2, 150, PAL.pink, 1, 'c');
  },
};
function endlessStageDone(result) {
  RUN.coins += result.coins; SAVE.coins += result.coins; SAVE.totalCoins += result.coins;
  if (result.win) {
    RUN.scores.push(result.score); RUN.i++; RUN.hp = Math.max(1, result.hpLeft);
    if (RUN.i % 3 === 0) { RUN.hp = Math.min(5, RUN.hp + 1); toast('¡CORAZÓN EXTRA!'); }
    SAVE.endless.bestStage = Math.max(SAVE.endless.bestStage, RUN.i);
    afterSave();
    go(SceneStageCard);
  } else { RUN.scores.push(Math.round(result.score / 2)); endEndless(); }
}
function endEndless() {
  const total = L.endlessScore(RUN ? RUN.scores : []);
  const nb = total > SAVE.endless.best;
  if (nb) SAVE.endless.best = total;
  afterSave();
  const stage = RUN ? RUN.i : 0, coins = RUN ? RUN.coins : 0;
  go({
    enter() { AU.startSong('map'); this.t = 0; }, update(dt) { this.t += dt; },
    draw() {
      coastBackdrop(GAME.t, 1); rect(0, 0, W, H, 'rgba(20,12,40,0.6)');
      text('FIN DE LA RUTA', W / 2, 30, PAL.gold, 2, 'c');
      text('ETAPAS SUPERADAS: ' + stage, W / 2, 70, PAL.white, 1, 'c');
      text('PUNTOS: ' + L.fmtNum(total), W / 2, 85, PAL.white, 1, 'c');
      text('MONEDAS: +' + coins, W / 2, 100, PAL.gold, 1, 'c');
      if (nb) text('¡NUEVO RÉCORD!', W / 2, 118, PAL.pink, 1, 'c');
      if (this.t > 0.6 && UI.button('OTRA VEZ', W / 2 - 130, 150, 120, 26, { color: '#1d8a5a' })) startEndless();
      else if (this.t > 0.6 && UI.button('MENÚ', W / 2 + 10, 150, 120, 26)) go(SceneMenu);
    },
  });
}

// ---------- Desafío del Día ----------
function startDaily() {
  if (!L.endlessUnlocked(SAVE)) return toast('TERMINÁ LA HISTORIA PRIMERO');
  const key = L.dateKey();
  const ch = L.dailyChallenge(key);
  const mods = {};
  for (const m of ch.mods) { if (m.speed) mods.speed = m.speed; if (m.hp) mods.hp = m.hp; if (m.coins) mods.coins = m.coins; if (m.density) mods.density = m.density; if (m.bossHp) mods.bossHp = m.bossHp; }
  go({
    enter() { this.t = 0; AU.startSong('map'); }, update(dt) { this.t += dt; },
    draw() {
      const w = L.WORLDS[L.worldIndex(ch.world)];
      if (MODES[w.id].backdrop) MODES[w.id].backdrop(GAME.t);
      rect(0, 0, W, H, 'rgba(20,12,40,0.6)');
      text('DESAFÍO DEL DÍA', W / 2, 20, PAL.gold, 2, 'c');
      text(key.split('-').reverse().join('/'), W / 2, 40, PAL.white, 1, 'c');
      text(w.name, W / 2, 60, w.color, 2, 'c');
      ch.mods.forEach((m, i) => text('+ ' + m.name, W / 2, 84 + i * 12, PAL.pink, 1, 'c'));
      text('MEJOR DE HOY: ' + L.fmtNum(SAVE.daily.date === key ? SAVE.daily.best : 0) + '   RACHA: ' + SAVE.daily.streak, W / 2, 116, PAL.white, 1, 'c');
      text('PRIMERA VICTORIA DEL DÍA: +50 MONEDAS', W / 2, 128, PAL.gold, 1, 'c');
      if (this.t > 0.4 && UI.button('¡JUGAR!', W / 2 - 130, 150, 120, 26, { color: '#1d8a5a' })) startPlay(ch.world, { difficulty: ch.difficulty, seed: ch.seed, mods }, { daily: true, key, title: 'DESAFÍO DEL DÍA · ' + w.name });
      else if (this.t > 0.4 && UI.button('MENÚ', W / 2 + 10, 150, 120, 26)) go(SceneMenu);
    },
  });
}

// ---------- Tienda ----------
const SceneShop = {
  enter() { this.c = SAVE.sel.char; this.msg = ''; },
  update() {},
  draw() {
    coastBackdrop(GAME.t, 1); rect(0, 0, W, H, 'rgba(20,12,40,0.65)');
    text('TIENDA', W / 2, 6, PAL.gold, 2, 'c');
    g.drawImage(ART.coin(Math.floor(GAME.t * 10)), W - 60, 8); text('X ' + SAVE.coins, W - 48, 9, PAL.gold);
    const n = L.CHARS.length, cw = Math.min(70, (W - 20) / n);
    L.CHARS.forEach((c, i) => {
      const x = W / 2 - (n * cw) / 2 + i * cw, y = 26;
      const own = SAVE.owned.includes('char_' + c.id);
      frame(x + 2, y, cw - 4, 62, this.c === c.id ? '#3a2a6a' : PAL.navy, this.c === c.id ? PAL.gold : PAL.white);
      const sp = ART.char(c.id, SAVE.sel.fit[c.id] || 0, this.c === c.id ? 'run' : 'stand', Math.floor(GAME.t * 8));
      if (!own) g.filter = 'brightness(0.35)';
      g.drawImage(sp, Math.round(x + cw / 2 - 9), y + 6, 18, 26);
      g.filter = 'none';
      text(c.name.split(' ')[0], x + cw / 2, y + 36, PAL.white, 1, 'c');
      text(own ? (SAVE.sel.char === c.id ? 'EN USO' : 'TUYO') : c.needsEnding && !SAVE.story.ended ? 'FINAL' : '$' + c.price, x + cw / 2, y + 48, own ? PAL.green : PAL.gold, 1, 'c');
      if (UI.tapIn(x, y, cw, 62)) { AU.sfx('select'); this.c = c.id; this.msg = ''; }
    });
    const c = L.CHARS.find((q) => q.id === this.c);
    const ownC = SAVE.owned.includes('char_' + c.id);
    if (!ownC) {
      if (UI.button('COMPRAR ' + c.name + ' ($' + c.price + ')', W / 2 - 90, 94, 180, 22, { color: '#1d8a5a' })) { const r = L.buy(SAVE, 'char_' + c.id); this.msg = r.ok ? '¡' + c.name + ' SE SUMA A LA BANDA!' : r.err; if (r.ok) { AU.sfx('win'); afterSave(); } }
    } else if (SAVE.sel.char !== c.id) {
      if (UI.button('USAR A ' + c.name, W / 2 - 90, 94, 180, 22, { color: '#1d8a5a' })) { SAVE.sel.char = c.id; storeSave(); this.msg = c.name + ' ES TU PERSONAJE'; }
    } else text('PERSONAJE EN USO (CORRE, VUELA Y SURFEA)', W / 2, 100, PAL.green, 1, 'c');
    // trajes
    text('TRAJES', 10, 122, PAL.white);
    const fw = Math.min(80, (W - 20) / 5);
    L.FIT_NAMES.forEach((fn, i) => {
      const id = `fit_${c.id}_${i}`, own = SAVE.owned.includes(id), x = 10 + i * fw, y = 132;
      const on = (SAVE.sel.fit[c.id] || 0) === i;
      frame(x, y, fw - 4, 54, on ? '#3a2a6a' : PAL.navy, on ? PAL.gold : PAL.white);
      g.drawImage(ART.char(c.id, i, 'stand', 0), Math.round(x + fw / 2 - 11), y + 3);
      text(fn.slice(0, 9), x + fw / 2 - 2, y + 31, PAL.white, 1, 'c');
      text(own ? (on ? 'PUESTO' : 'PONER') : '$' + L.FIT_PRICES[i], x + fw / 2 - 2, y + 42, own ? PAL.green : PAL.gold, 1, 'c');
      if (UI.tapIn(x, y, fw - 4, 54)) {
        AU.sfx('select');
        if (own) { SAVE.sel.fit[c.id] = i; ART.clearCache('p|'); storeSave(); }
        else { const r = L.buy(SAVE, id); this.msg = r.ok ? '¡TRAJE NUEVO!' : r.err; if (r.ok) { SAVE.sel.fit[c.id] = i; ART.clearCache('p|'); AU.sfx('win'); afterSave(); } }
      }
    });
    if (this.msg) text(this.msg, W / 2, 120, PAL.pink, 1, 'c');
    if (UI.button('VOLVER', 4, H - 22, 60, 18)) go(SceneMenu);
  },
};

// ---------- Logros y récords (listas con scroll) ----------
const SceneAch = {
  enter() { this.sc = 0; },
  update() { if (anyPointerFree()) this.sc = L.clamp(this.sc - IN.dragDY, 0, Math.max(0, L.ACH.length * 22 - (H - 50))); },
  draw() {
    coastBackdrop(GAME.t, 1); rect(0, 0, W, H, 'rgba(20,12,40,0.75)');
    g.save(); g.beginPath(); g.rect(0, 24, W, H - 50); g.clip();
    L.ACH.forEach((a, i) => {
      const y = 26 + i * 22 - this.sc; const got = !!SAVE.ach[a.id];
      frame(10, y, W - 20, 20, got ? '#2a4a3a' : PAL.navy, got ? PAL.gold : PAL.gray2);
      text(got ? '*' : '-', 18, y + 7, got ? PAL.gold : PAL.gray2);
      text(a.name, 28, y + 7, got ? PAL.gold : PAL.white); text(a.desc, W - 16, y + 7, got ? PAL.white : PAL.gray, 1, 'r');
    });
    g.restore();
    rect(0, 0, W, 24, PAL.navy); text(`LOGROS ${Object.keys(SAVE.ach).length}/${L.ACH.length}`, W / 2, 6, PAL.gold, 2, 'c');
    text('ARRASTRÁ PARA VER MÁS', W - 6, H - 16, PAL.gray, 1, 'r');
    if (UI.button('VOLVER', 4, H - 22, 60, 18)) go(SceneMenu);
  },
};
const SceneRecords = {
  draw() {
    coastBackdrop(GAME.t, 1); rect(0, 0, W, H, 'rgba(20,12,40,0.75)');
    text('RÉCORDS', W / 2, 6, PAL.gold, 2, 'c');
    L.WORLDS.forEach((w, i) => {
      const y = 28 + i * 17;
      text(w.n + '. ' + w.name, 20, y, w.color);
      let st = ''; for (let k = 0; k < 3; k++) st += k < (SAVE.stars[w.id] || 0) ? '*' : '-';
      text(st, W - 120, y, PAL.gold); text(L.fmtNum(SAVE.best[w.id] || 0), W - 20, y, PAL.white, 1, 'r');
    });
    const y = 28 + 7 * 17 + 4;
    text('RUTA INFINITA: ' + L.fmtNum(SAVE.endless.best) + ' (ETAPA ' + SAVE.endless.bestStage + ')', 20, y, PAL.pink);
    text('DESAFÍO DE HOY: ' + L.fmtNum(SAVE.daily.date === L.dateKey() ? SAVE.daily.best : 0) + '  RACHA: ' + SAVE.daily.streak, 20, y + 12, PAL.pink);
    text('MONEDAS TOTALES: ' + L.fmtNum(SAVE.totalCoins), 20, y + 24, PAL.gold);
    if (UI.button('VOLVER', 4, H - 22, 60, 18)) go(SceneMenu);
  },
  update() {},
};
const SceneSettings = {
  enter() { this.confirm = 0; },
  update() {},
  draw() {
    coastBackdrop(GAME.t, 1); rect(0, 0, W, H, 'rgba(20,12,40,0.75)');
    text('AJUSTES', W / 2, 6, PAL.gold, 2, 'c');
    const S = SAVE.settings;
    const row = (lab, key, y) => { if (UI.button(lab + ': ' + (S[key] ? 'SÍ' : 'NO'), W / 2 - 90, y, 180, 22, { color: S[key] ? '#1d8a5a' : PAL.gray2 })) { S[key] = !S[key]; storeSave(); if (key === 'music') { if (S.music) AU.startSong('title', true); } } };
    row('MÚSICA', 'music', 26); row('EFECTOS', 'sfx', 52); row('VIBRACIÓN', 'vib', 78); row('AYUDA (+2 CORAZONES)', 'easy', 104);
    if (UI.button(this.confirm ? '¿SEGURO? TOCÁ OTRA VEZ' : 'BORRAR PROGRESO', W / 2 - 90, 136, 180, 22, { color: this.confirm ? PAL.red2 : PAL.navy2 })) {
      if (this.confirm) { SAVE = L.defaultSave(); storeSave(); ART.clearCache('p|'); this.confirm = 0; toast('PROGRESO BORRADO'); } else this.confirm = 1;
    }
    if (UI.button('CRÉDITOS', W / 2 - 90, 162, 180, 22)) go(SceneEnding);
    if (UI.button('VOLVER', 4, H - 22, 60, 18)) go(SceneMenu);
  },
};

// ---------- Bucle principal ----------
const STEP = 1 / 60;
let acc = 0, last = 0;
function tick(dt) {
  GAME.t += dt; GAME.frames++;
  if (GAME.shake > 0) GAME.shake -= dt;
  if (GAME.toast.length) { GAME.toast[0].life -= dt * (GAME.toast.length > 3 ? 2 : 1); if (GAME.toast[0].life <= 0) GAME.toast.shift(); }
  if (GAME.scene.update) GAME.scene.update(dt);
}
function render() {
  g.imageSmoothingEnabled = false; GAME.ui = [];
  GAME.scene.draw();
  const tt = GAME.toast[0];
  if (tt) { const w = textW(tt.t) + 12, ty = GAME.scene === ScenePlay ? 40 : H - 18; frame(W / 2 - w / 2, ty, w, 14, '#3a2a6a', PAL.gold); text(tt.t, W / 2, ty + 4, PAL.white, 1, 'c'); }
}
function loop(ts) {
  const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
  acc += dt;
  let n = 0;
  try {
    while (acc >= STEP && n < 6) {
      // la escena se dibuja después de actualizar; los toques se procesan dentro de draw() en menús
      tick(STEP); acc -= STEP; n++;
      if (n === 1) { render(); endFrameInput(); }
    }
    if (n === 0) { render(); endFrameInput(); }
  } catch (e) { GAME.errors.push(String(e && e.stack || e)); console.error(e); acc = 0; }
  requestAnimationFrame(loop);
}
// API para pruebas automáticas: avanza la simulación sin dibujar
GAME.ff = function (seconds, drawEvery) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) { tick(STEP); if (drawEvery && i % drawEvery === 0) render(); endFrameInput(); }
  render();
};
GAME.api = { get W() { return W; }, go, startPlay, startStory, playStoryWorld, startEndless, startDaily, SceneMenu, SceneMap, SceneTitle, SceneShop, SceneAch, SceneRecords, SceneSettings, SceneEnding, finishPlay, get PLAY() { return PLAY; }, get RUN() { return RUN; }, DLG };

function boot() {
  loadSave(); resize();
  for (const id in MODES) if (MODES[id].prepare) MODES[id].prepare();
  go(SceneTitle);
  requestAnimationFrame(loop);
  // botón "atrás" de Android
  try {
    const C = window.Capacitor; const App = C && C.isNativePlatform && C.isNativePlatform() ? (C.Plugins && C.Plugins.App) || (C.registerPlugin && C.registerPlugin('App')) : null;
    if (App) App.addListener('backButton', () => {
      if (GAME.scene === ScenePlay && PLAY) { PLAY.paused = !PLAY.paused; }
      else if (GAME.scene === SceneMenu || GAME.scene === SceneTitle) App.exitApp();
      else if (GAME.scene !== SceneEnding) go(SceneMenu);
    });
  } catch (_) {}
  document.addEventListener('visibilitychange', () => { if (document.hidden && GAME.scene === ScenePlay && PLAY) PLAY.paused = true; });
}
window.addEventListener('error', (e) => GAME.errors.push(String(e.message)));
