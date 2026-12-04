/* Núcleo: pantalla, bucle, entrada táctil, fuente pixel, guardado. */
'use strict';
const H = 216;
let W = 384;
const cv = document.getElementById('game');
const g = cv.getContext('2d', { alpha: false });
const PAL = {
  ink: '#140c28', navy: '#101a3c', navy2: '#1c2a5c', white: '#fff7ea', gold: '#ffd23f', gold2: '#e89a1a',
  red: '#ff3b5c', red2: '#a3173a', pink: '#ff7fb0', purple: '#7a3cff', blue: '#3a6cff', cyan: '#5fe3ff',
  green: '#3ee08f', green2: '#1d8a5a', gray: '#8c8aa6', gray2: '#4b4866', orange: '#ff9a3c', brown: '#7a4a2a',
};
const Scr = { scale: 1, ox: 0, oy: 0, portrait: false };
function resize() {
  const iw = window.innerWidth, ih = window.innerHeight;
  const aspect = iw / ih;
  Scr.portrait = aspect < 1.2;
  if (Scr.portrait) W = 384; else W = Math.max(320, Math.min(480, Math.round(H * aspect)));
  cv.width = W; cv.height = H;
  let cw, ch;
  if (Scr.portrait) { cw = iw; ch = iw * H / W; } else { ch = ih; cw = ih * W / H; if (cw > iw) { cw = iw; ch = iw * H / W; } }
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.style.left = ((iw - cw) / 2) + 'px'; cv.style.top = ((ih - ch) / 2) + 'px';
  Scr.scale = cw / W; Scr.ox = (iw - cw) / 2; Scr.oy = (ih - ch) / 2;
  const hint = document.getElementById('rot');
  if (hint) hint.style.display = Scr.portrait ? 'block' : 'none';
  g.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);

// ---------- Fuente pixel 5x7 (mayúsculas + acentos) ----------
const GLYPHS = {
  'A': [".###.","#...#","#...#","#####","#...#","#...#","#...#"],
  'B': ["####.","#...#","#...#","####.","#...#","#...#","####."],
  'C': [".###.","#...#","#....","#....","#....","#...#",".###."],
  'D': ["####.","#...#","#...#","#...#","#...#","#...#","####."],
  'E': ["#####","#....","#....","####.","#....","#....","#####"],
  'F': ["#####","#....","#....","####.","#....","#....","#...."],
  'G': [".###.","#...#","#....","#.###","#...#","#...#",".####"],
  'H': ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
  'I': ["###",".#.",".#.",".#.",".#.",".#.","###"],
  'J': ["..###","...#.","...#.","...#.","#..#.","#..#.",".##.."],
  'K': ["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],
  'L': ["#....","#....","#....","#....","#....","#....","#####"],
  'M': ["#...#","##.##","#.#.#","#.#.#","#...#","#...#","#...#"],
  'N': ["#...#","#...#","##..#","#.#.#","#..##","#...#","#...#"],
  'O': [".###.","#...#","#...#","#...#","#...#","#...#",".###."],
  'P': ["####.","#...#","#...#","####.","#....","#....","#...."],
  'Q': [".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],
  'R': ["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],
  'S': [".####","#....","#....",".###.","....#","....#","####."],
  'T': ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
  'U': ["#...#","#...#","#...#","#...#","#...#","#...#",".###."],
  'V': ["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],
  'W': ["#...#","#...#","#...#","#.#.#","#.#.#","#.#.#",".#.#."],
  'X': ["#...#","#...#",".#.#.","..#..",".#.#.","#...#","#...#"],
  'Y': ["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
  'Z': ["#####","....#","...#.","..#..",".#...","#....","#####"],
  '0': [".###.","#...#","#..##","#.#.#","##..#","#...#",".###."],
  '1': [".#.","##.",".#.",".#.",".#.",".#.","###"],
  '2': [".###.","#...#","....#","...#.","..#..",".#...","#####"],
  '3': ["####.","....#","....#",".###.","....#","....#","####."],
  '4': ["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
  '5': ["#####","#....","####.","....#","....#","#...#",".###."],
  '6': [".###.","#....","#....","####.","#...#","#...#",".###."],
  '7': ["#####","....#","...#.","..#..",".#...",".#...",".#..."],
  '8': [".###.","#...#","#...#",".###.","#...#","#...#",".###."],
  '9': [".###.","#...#","#...#",".####","....#","....#",".###."],
  '.': ["..","..","..","..","..","..","#."],
  ',': [".",".",".",".",".","#","#"],
  '!': ["#","#","#","#","#",".","#"],
  '¡': ["#",".","#","#","#","#","#"],
  '?': [".###.","#...#","....#","...#.","..#..",".....","..#.."],
  '¿': ["..#..",".....","..#..",".#...","#....","#...#",".###."],
  ':': [".",".","#",".",".","#","."],
  ';': [".",".","#",".",".","#","#"],
  '-': ["...","...","...","###","...","...","..."],
  '+': [".....","..#..","..#..","#####","..#..","..#..","....."],
  '/': ["....#","...#.","...#.","..#..",".#...",".#...","#...."],
  '\'': ["#","#",".",".",".",".","."],
  '"': ["#.#","#.#","...","...","...","...","..."],
  '(': ["..#",".#.","#..","#..","#..",".#.","..#"],
  ')': ["#..",".#.","..#","..#","..#",".#.","#.."],
  '%': ["##..#","##..#","...#.","..#..",".#...","#..##","#..##"],
  '*': [".....","#.#.#",".###.","#####",".###.","#.#.#","....."],
  '#': [".#.#.","#####",".#.#.",".#.#.",".#.#.","#####",".#.#."],
  '<': ["...#","..#.",".#..","#...",".#..","..#.","...#"],
  '>': ["#...",".#..","..#.","...#","..#.",".#..","#..."],
  '=': ["....","....","####","....","####","....","...."],
  '_': [".....",".....",".....",".....",".....",".....","#####"],
  '&': [".##..","#..#.","#.#..",".#...","#.#.#","#..#.",".##.#"],
  '@': [".###.","#...#","#.###","#.#.#","#.###","#....",".###."],
  'º': [".#.","#.#",".#.","...","###","...","..."],
  '·': [".",".",".","#",".",".","."],
  '$': [".###.","#.#..","#.#..",".###.","..#.#","..#.#",".###."],
  '^': [".#.","#.#","...","...","...","...","..."],
};
const ACCENT = { 'Á': ['A', 'acute'], 'É': ['E', 'acute'], 'Í': ['I', 'acute'], 'Ó': ['O', 'acute'], 'Ú': ['U', 'acute'], 'Ñ': ['N', 'tilde'], 'Ü': ['U', 'dia'] };
const FONT = {};
(function buildFont() {
  for (const k in GLYPHS) {
    const rows = GLYPHS[k]; const px = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < rows[r].length; c++) if (rows[r][c] === '#') px.push([c, r]);
    FONT[k] = { w: rows[0].length, px };
  }
  FONT[' '] = { w: 3, px: [] };
  for (const k in ACCENT) {
    const [b, a] = ACCENT[k];
    const base = FONT[b];
    const extra = a === 'acute' ? [[3, -2], [2, -1]] : a === 'tilde' ? [[0, -1], [1, -2], [2, -1], [3, -2]] : [[1, -1], [3, -1]];
    FONT[k] = { w: base.w, px: base.px.concat(extra.map(([c, r]) => [Math.min(base.w - 1, c), r])) };
  }
})();
function normTxt(t) { return String(t).toUpperCase().replace(/[ÀÂ]/g, 'A').replace(/[ÈÊ]/g, 'E').replace(/[ÌÎ]/g, 'I').replace(/[ÒÔ]/g, 'O').replace(/[ÙÛ]/g, 'U'); }
function textW(t, s) {
  s = s || 1; t = normTxt(t); let w = 0;
  for (const ch of t) { const f = FONT[ch] || FONT['?']; w += (f.w + 1) * s; }
  return Math.max(0, w - s);
}
function text(t, x, y, col, s, align, shadow) {
  s = s || 1; t = normTxt(t);
  if (align === 'c') x = Math.round(x - textW(t, s) / 2); else if (align === 'r') x = Math.round(x - textW(t, s));
  x = Math.round(x); y = Math.round(y);
  if (shadow !== false) drawTxt(t, x + s, y + s, shadow || PAL.ink, s);
  drawTxt(t, x, y, col || PAL.white, s);
}
function drawTxt(t, x, y, col, s) {
  g.fillStyle = col;
  for (const ch of t) {
    const f = FONT[ch] || FONT['?'];
    for (const [c, r] of f.px) g.fillRect(x + c * s, y + r * s, s, s);
    x += (f.w + 1) * s;
  }
}
function wrap(t, maxW, s) {
  const words = normTxt(t).split(' '); const lines = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (textW(n, s) > maxW && cur) { lines.push(cur); cur = w; } else cur = n; }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- Utilidades de dibujo ----------
function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function frame(x, y, w, h, fill, border) {
  rect(x + 1, y, w - 2, h, border || PAL.white); rect(x, y + 1, w, h - 2, border || PAL.white);
  rect(x + 2, y + 1, w - 4, h - 2, PAL.ink); rect(x + 1, y + 2, w - 2, h - 4, PAL.ink);
  rect(x + 2, y + 2, w - 4, h - 4, fill || PAL.navy);
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
// Pixel-art desde texto: rows (strings), map {char: color}
function pixmap(rows, map, scale) {
  scale = scale || 1;
  const h = rows.length, w = rows[0].length;
  const [c, x] = makeCanvas(w * scale, h * scale);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = rows[j][i]; if (map[k]) { x.fillStyle = map[k]; x.fillRect(i * scale, j * scale, scale, scale); } }
  return c;
}
// Contorno de 1px alrededor de lo opaco
function outline(src, col) {
  const [c, x] = makeCanvas(src.width + 2, src.height + 2);
  const sx = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const id = x.createImageData(c.width, c.height); const d = id.data;
  const rgb = hexRgb(col || PAL.ink);
  const op = (i, j) => i >= 0 && j >= 0 && i < src.width && j < src.height && sx[(j * src.width + i) * 4 + 3] > 0;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const p = (j * c.width + i) * 4;
    if (op(i - 1, j - 1)) { const q = ((j - 1) * src.width + (i - 1)) * 4; d[p] = sx[q]; d[p + 1] = sx[q + 1]; d[p + 2] = sx[q + 2]; d[p + 3] = 255; }
    else if (op(i - 2, j - 1) || op(i, j - 1) || op(i - 1, j - 2) || op(i - 1, j)) { d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = 255; }
  }
  x.putImageData(id, 0, 0);
  return c;
}
function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Degradé con bandas y tramado tipo SNES en un contexto dado
function dither(x, x0, y0, w, h, cols) {
  const n = cols.length - 1;
  for (let j = 0; j < h; j++) {
    const t = (j / h) * n; const i = Math.min(n - 1, Math.floor(t)); const f = t - i;
    for (let k = 0; k < 4; k++) {
      // filas con patrón: dibujamos fila sólida y luego puntos del color siguiente
    }
    x.fillStyle = cols[i]; x.fillRect(x0, y0 + j, w, 1);
    x.fillStyle = cols[i + 1];
    for (let ii = 0; ii < w; ii++) if (BAYER[(j & 3) * 4 + (ii & 3)] / 16 < f) x.fillRect(x0 + ii, y0 + j, 1, 1);
  }
}

// ---------- Entrada ----------
const IN = {
  ptrs: new Map(), // id -> {x,y,sx,sy,t,btn}
  taps: [], swipes: [], keys: {}, keyHit: {},
  btns: [], held: {}, hit: {}, released: {},
  virt: null, // autopiloto: {held:{}, hit:{}, drag:{dx,dy}}
  dragDX: 0, dragDY: 0,
};
function toLogical(cx, cy) { return { x: (cx - Scr.ox) / Scr.scale, y: (cy - Scr.oy) / Scr.scale }; }
function btnAt(x, y) { for (const b of IN.btns) if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) return b.id; return null; }
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); AU.unlock();
  const p = toLogical(e.clientX, e.clientY);
  const b = btnAt(p.x, p.y);
  IN.ptrs.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y, lx: p.x, ly: p.y, t: performance.now(), btn: b });
  if (b) IN.hit[b] = true;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
}, { passive: false });
cv.addEventListener('pointermove', (e) => {
  const q = IN.ptrs.get(e.pointerId); if (!q) return;
  const p = toLogical(e.clientX, e.clientY);
  if (!q.btn) { IN.dragDX += p.x - q.lx; IN.dragDY += p.y - q.ly; }
  q.lx = q.x = p.x; q.ly = q.y = p.y;
  // deslizar el dedo entre botones (por ej. izquierda/derecha)
  const b = btnAt(p.x, p.y);
  if (q.btn && b && b !== q.btn) { IN.released[q.btn] = true; q.btn = b; IN.hit[b] = true; }
});
function endPtr(e) {
  const q = IN.ptrs.get(e.pointerId); if (!q) return;
  IN.ptrs.delete(e.pointerId);
  if (q.btn) { IN.released[q.btn] = true; return; }
  const dx = q.x - q.sx, dy = q.y - q.sy, dt = performance.now() - q.t;
  if (Math.hypot(dx, dy) > 18 && dt < 600) IN.swipes.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
  else if (dt < 500) IN.taps.push({ x: q.sx, y: q.sy });
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
window.addEventListener('keydown', (e) => { if (!IN.keys[e.code]) IN.keyHit[e.code] = true; IN.keys[e.code] = true; AU.unlock(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
window.addEventListener('keyup', (e) => { IN.keys[e.code] = false; });
const KEYMAP = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], a: ['Space', 'KeyZ', 'Enter'], b: ['KeyX', 'ShiftLeft'], l0: ['KeyJ'], l1: ['KeyK'], l2: ['KeyL'], pause: ['Escape', 'KeyP'] };
// Consulta unificada: botón en pantalla, teclado o autopiloto
function held(id) {
  if (IN.virt && IN.virt.held && IN.virt.held[id]) return true;
  for (const q of IN.ptrs.values()) if (q.btn === id) return true;
  return (KEYMAP[id] || []).some((k) => IN.keys[k]);
}
function hit(id) {
  if (IN.virt && IN.virt.hit && IN.virt.hit[id]) return true;
  return !!IN.hit[id] || (KEYMAP[id] || []).some((k) => IN.keyHit[k]);
}
function released(id) { return !!IN.released[id]; }
function tapped() { return IN.taps.length > 0 || (IN.virt && IN.virt.tap) || IN.keyHit['Space'] || IN.keyHit['Enter']; }
function endFrameInput() { IN.taps.length = 0; IN.swipes.length = 0; IN.keyHit = {}; IN.hit = {}; IN.released = {}; IN.dragDX = 0; IN.dragDY = 0; if (IN.virt) { IN.virt.hit = {}; IN.virt.tap = false; } }
function anyPointerFree() { for (const q of IN.ptrs.values()) if (!q.btn) return q; return null; }
function vibrate(ms) { try { if (SAVE.settings.vib && navigator.vibrate) navigator.vibrate(ms); } catch (_) {} }

// ---------- Guardado ----------
let SAVE = L.defaultSave();
const SAVE_KEY = 'labandaprisma.save.v1';
function loadSave() { try { SAVE = L.migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (_) { SAVE = L.defaultSave(); } }
function storeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (_) {} }
