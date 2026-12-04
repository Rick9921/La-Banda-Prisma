/* Arte pixel generado por código: personajes, objetos, vehículos y fondos. */
'use strict';
const ART = (function () {
  const cache = {};
  const LOOKS = {
    nina: { skin: '#f2b48a', skin2: '#c9845e', hair: '#6a2c1a', hair2: '#3e160c', style: 'pony', shirt: '#ff3b5c', shirt2: '#b31d42', pants: '#2a3a8c', pants2: '#18225a', acc: '#ffd23f', shoe: '#fff7ea' },
    tobi: { skin: '#c98a5a', skin2: '#94603a', hair: '#1c1420', hair2: '#0a060c', style: 'cap', shirt: '#3a6cff', shirt2: '#2242a8', pants: '#5a4a3a', pants2: '#3a2e22', acc: '#ff9a3c', shoe: '#2a2030' },
    lula: { skin: '#f5c8a0', skin2: '#d29a72', hair: '#ff7fb0', hair2: '#c2457a', style: 'long', shirt: '#5fe3ff', shirt2: '#2a9ac2', pants: '#7a3cff', pants2: '#4a1cb0', acc: '#fff7ea', shoe: '#ff3b5c' },
    chispa: { body: '#d8dcf0', body2: '#8c90b0', acc: '#5fe3ff', eye: '#ff3b5c', dog: true },
    baron: { skin: '#e8d2c0', skin2: '#b09a8a', hair: '#9a98a8', hair2: '#5a586a', style: 'hat', shirt: '#6a6880', shirt2: '#45435a', pants: '#3a384c', pants2: '#24223a', acc: '#c0c0d0', shoe: '#1a1828' },
    pueblo: { skin: '#e0a878', skin2: '#b07850', hair: '#3a2a20', hair2: '#20140c', style: 'short', shirt: '#ffd23f', shirt2: '#c89a10', pants: '#3a6c4a', pants2: '#224a30', acc: '#ff7fb0', shoe: '#2a2030' },
  };
  const FITS = [
    null,
    { shirt: '#ff7fb0', shirt2: '#c2457a', pants: '#7a3cff', pants2: '#4a1cb0', acc: '#ffb36b', body: '#ffc2d8', body2: '#c2809a' },
    { shirt: '#3ee08f', shirt2: '#1d8a5a', pants: '#1d4a3a', pants2: '#0f2a20', acc: '#d8ff6b', body: '#a8f0c8', body2: '#4aa078' },
    { shirt: '#ff2bd6', shirt2: '#a0108a', pants: '#14143a', pants2: '#08081e', acc: '#5fe3ff', body: '#5fe3ff', body2: '#2a8ac2' },
    { shirt: '#ffd23f', shirt2: '#c89a10', pants: '#fff7ea', pants2: '#c8c0b0', acc: '#ff9a3c', body: '#ffe88a', body2: '#c8a040' },
  ];
  function look(id, fit) { const b = Object.assign({}, LOOKS[id] || LOOKS.nina); if (fit && FITS[fit]) Object.assign(b, FITS[fit]); return b; }

  // Personaje 16x24 (lado, mirando a la derecha)
  function drawHuman(x, L, pose, f) {
    const p = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    let legA = 0, legB = 0, armA = 0, armB = 0, bob = 0, crouch = 0;
    if (pose === 'run') { const ph = [[-2, 2], [0, 0], [2, -2], [0, 0]][f % 4]; legA = ph[0]; legB = ph[1]; armA = -ph[0]; armB = -ph[1]; bob = f % 2 ? -1 : 0; }
    if (pose === 'jump') { legA = 2; legB = -1; armA = -3; armB = -3; }
    if (pose === 'slide') crouch = 7;
    if (pose === 'surf') crouch = 3;
    if (pose === 'sit') crouch = 4;
    const y0 = bob + crouch;
    // piernas
    if (pose === 'slide') {
      p(4, 20, 9, 3, L.pants); p(4, 22, 9, 1, L.pants2); p(13, 20, 3, 3, L.shoe);
    } else if (pose === 'sit') {
      p(6, 19, 7, 3, L.pants); p(11, 19, 2, 5, L.pants2); p(11, 22, 3, 2, L.shoe);
    } else {
      const ly = 16 + crouch, lh = 7 - crouch;
      p(6 + Math.max(-2, Math.min(2, legB)), ly, 2, lh, L.pants2); p(6 + legB, 22, 3, 2, L.shoe);
      p(8 + Math.max(-2, Math.min(2, legA)), ly, 2, lh, L.pants); p(8 + legA, 22, 3, 2, L.shoe);
    }
    // torso
    const ty = 9 + y0 + (pose === 'slide' ? 3 : 0), tx = pose === 'slide' ? 3 : 5;
    p(tx, ty, 6, pose === 'slide' ? 5 : 8, L.shirt); p(tx, ty, 1, pose === 'slide' ? 5 : 8, L.shirt2);
    p(tx, ty + (pose === 'slide' ? 4 : 7), 6, 1, L.shirt2);
    // brazo de atrás
    const armUp = pose === 'swing' || pose === 'wave' || (pose === 'jump');
    if (armUp) { p(tx + (pose === 'wave' && f % 2 ? 0 : 1), ty - 6, 2, 7, L.skin2); }
    else if (pose === 'surf') p(tx - 3, ty + 1, 4, 2, L.skin2);
    else p(tx + 1 + Math.max(-2, Math.min(2, armB)), ty + 1, 2, 6, L.skin2);
    // cabeza
    const hx = pose === 'slide' ? 7 : 5, hy = 2 + y0 + (pose === 'slide' ? 5 : 0);
    p(hx, hy, 7, 7, L.skin); p(hx, hy + 6, 7, 1, L.skin2);
    p(hx + 5, hy + 3, 1, 2, '#140c28'); // ojo
    p(hx + 6, hy + 5, 1, 1, '#c2457a'); // boca
    // pelo
    if (L.style === 'pony') { p(hx, hy - 1, 7, 3, L.hair); p(hx, hy, 2, 5, L.hair); p(hx - 3, hy + 1, 3, 2, L.hair2); p(hx - 4, hy + 2, 2, 3, L.hair); p(hx + 1, hy + 6, 5, 1, L.acc); p(hx - 1, hy + 7, 3, 3, L.acc); }
    if (L.style === 'cap') { p(hx, hy - 1, 7, 3, L.acc); p(hx + 5, hy + 1, 4, 1, L.acc); p(hx, hy + 1, 2, 3, L.hair); p(hx + 2, hy + 2, 3, 1, '#9ad8ff'); }
    if (L.style === 'long') { p(hx, hy - 1, 7, 3, L.hair); p(hx - 1, hy, 3, 9, L.hair); p(hx - 2, hy + 3, 2, 6, L.hair2); p(hx + 2, hy - 1, 3, 1, L.hair2); p(hx + 2, hy + 2, 2, 3, L.acc); p(hx + 1, hy - 2, 4, 1, L.acc); }
    if (L.style === 'hat') { p(hx - 1, hy - 4, 9, 4, '#24223a'); p(hx - 2, hy - 1, 11, 1, '#24223a'); p(hx - 1, hy - 2, 9, 1, L.acc); p(hx, hy, 2, 4, L.hair); p(hx + 3, hy + 5, 4, 1, L.hair); p(hx + 4, hy + 2, 3, 3, L.acc); p(hx + 5, hy + 3, 1, 1, '#140c28'); }
    if (L.style === 'short') { p(hx, hy - 1, 7, 3, L.hair); p(hx, hy, 2, 4, L.hair); }
    // brazo de adelante
    if (armUp) p(tx + 3 + (pose === 'wave' && f % 2 ? 1 : 0), ty - 6, 2, 7, L.skin);
    else if (pose === 'surf') p(tx + 4, ty + 1, 5, 2, L.skin);
    else if (pose !== 'slide') p(tx + 3 + Math.max(-2, Math.min(2, armA)), ty + 1, 2, 6, L.skin);
    if (L.style === 'pony' && pose !== 'slide') p(tx + 1, ty, 4, 2, L.acc); // bufanda
  }
  function drawDog(x, L, pose, f) {
    const p = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    const ph = pose === 'run' ? [[-1, 1], [0, 0], [1, -1], [0, 0]][f % 4] : [0, 0];
    const by = pose === 'run' && f % 2 ? 13 : 14;
    p(2, by, 10, 5, L.body); p(2, by + 4, 10, 1, L.body2); p(4, by + 1, 5, 2, L.acc);
    p(3 + ph[0], by + 5, 2, 5 - (by - 14), L.body2); p(9 + ph[1], by + 5, 2, 5 - (by - 14), L.body2);
    p(5 + ph[1], by + 5, 2, 5 - (by - 14), L.body); p(11 + ph[0], by + 5, 2, 5 - (by - 14), L.body);
    p(10, by - 6, 6, 6, L.body); p(10, by - 1, 6, 1, L.body2); p(13, by - 4, 2, 2, L.eye); p(15, by - 2, 1, 1, '#140c28');
    p(10, by - 9, 2, 3, L.body2); p(1, by - 3, 1, 3, L.body2); p(0, by - 4, 2, 1, L.acc);
    if (pose === 'jump' || pose === 'swing') p(1, by - 6, 2, 2, L.acc);
  }
  function char(id, fit, pose, f) {
    const key = `c|${id}|${fit}|${pose}|${f}`;
    if (cache[key]) return cache[key];
    const L = look(id, fit);
    const [c, x] = makeCanvas(18, 26);
    x.translate(1, 1);
    if (L.dog) drawDog(x, L, pose, f); else drawHuman(x, L, pose, f);
    return (cache[key] = outline(trim1(c)));
  }
  function trim1(c) { return c; }
  // Retrato de diálogo 24x24 (cabeza en grande)
  function portrait(who) {
    const key = 'p|' + who;
    if (cache[key]) return cache[key];
    const id = { NINA: 'nina', TOBI: 'tobi', LULA: 'lula', CHISPA: 'chispa', BARON: 'baron', PUEBLO: 'pueblo' }[who] || 'nina';
    const fit = id === 'pueblo' ? 0 : (SAVE.sel.fit[id] || 0);
    const s = char(id, fit, 'stand', 0);
    const [c, x] = makeCanvas(32, 32);
    x.fillStyle = id === 'baron' ? '#3a384c' : id === 'chispa' ? '#1c4a6c' : '#2a1c5c'; x.fillRect(0, 0, 32, 32);
    x.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 32; i += 4) x.fillRect(0, i, 32, 2);
    if (id === 'chispa') x.drawImage(s, 4, 6, 14, 14, 2, 2, 28, 28);
    else x.drawImage(s, 2, id === 'baron' ? -1 : 0, 14, 14, 2, 3, 28, 28);
    return (cache[key] = c);
  }
  // Moneda giratoria 9x9 (6 cuadros)
  function coin(f) {
    const key = 'coin' + (f % 6);
    if (cache[key]) return cache[key];
    const widths = [9, 7, 4, 2, 4, 7];
    const w = widths[f % 6];
    const [c, x] = makeCanvas(9, 9);
    const x0 = Math.floor((9 - w) / 2);
    x.fillStyle = '#7a4a10'; x.fillRect(x0, 1, w, 7); x.fillRect(x0 + (w > 2 ? 1 : 0), 0, Math.max(1, w - 2), 9);
    if (w > 2) { x.fillStyle = '#ffd23f'; x.fillRect(x0 + 1, 1, w - 2, 7); x.fillStyle = '#fff3a0'; x.fillRect(x0 + 1, 1, 1, 4); }
    if (w > 5) { x.fillStyle = '#e89a1a'; x.fillRect(x0 + Math.floor(w / 2), 3, 1, 3); }
    return (cache[key] = c);
  }
  function gem(col, f) {
    const key = 'gem' + col + (f % 4);
    if (cache[key]) return cache[key];
    const rows = ['..###..', '.#hll#.', '#hlllm#', '#llllm#', '.#lmm#.', '..#m#..', '...#...'];
    const c2 = mix(col, '#140c28', 0.45), hi = mix(col, '#ffffff', 0.6);
    const map = { '#': c2, l: col, m: mix(col, '#140c28', 0.2), h: hi };
    if (f % 4 === 1) map.l = mix(col, '#ffffff', 0.25);
    return (cache[key] = pixmap(rows, map));
  }
  function heart(full) {
    const key = 'heart' + full;
    if (cache[key]) return cache[key];
    const rows = ['.##.##.', '#hh#rr#', '#hrrrr#', '#rrrrr#', '.#rrr#.', '..#r#..', '...#...'];
    const map = full ? { '#': '#140c28', h: '#ffc2c8', r: '#ff3b5c' } : { '#': '#140c28', h: '#4b4866', r: '#2a2840' };
    return (cache[key] = pixmap(rows, map));
  }
  function flag(f, col) {
    const key = 'flag' + (f % 4) + col;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(14, 22);
    x.fillStyle = '#140c28'; x.fillRect(1, 1, 3, 21); x.fillStyle = '#e8e0d0'; x.fillRect(2, 2, 1, 20);
    x.fillStyle = '#ffd23f'; x.fillRect(1, 0, 3, 2);
    const wave = [0, 1, 0, -1][f % 4];
    for (let i = 0; i < 9; i++) { const dy = Math.round(Math.sin((i + f) * 0.8) * 1); x.fillStyle = '#140c28'; x.fillRect(3 + i, 2 + dy, 1, 8); x.fillStyle = col || '#3ee08f'; x.fillRect(3 + i, 3 + dy, 1, 6); if (i % 3 === 0) { x.fillStyle = '#fff7ea'; x.fillRect(3 + i, 4 + dy, 1, 2); } }
    void wave;
    return (cache[key] = c);
  }
  function sparkle(x0, y0, f, col) {
    const s = [1, 2, 3, 2][f % 4];
    rect(x0 - s, y0, s * 2 + 1, 1, col || '#fff7ea'); rect(x0, y0 - s, 1, s * 2 + 1, col || '#fff7ea');
  }
  // Prisma grande (para escenas y mapa)
  function prisma(col, f) {
    const key = 'prisma' + col + (f % 8);
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(15, 19);
    const pts = [[7, 0], [14, 7], [7, 18], [0, 7]];
    x.fillStyle = '#140c28'; x.beginPath(); x.moveTo(7.5, 0); x.lineTo(15, 7.5); x.lineTo(7.5, 19); x.lineTo(0, 7.5); x.fill();
    x.fillStyle = col; x.beginPath(); x.moveTo(7.5, 1.5); x.lineTo(13.5, 7.5); x.lineTo(7.5, 17); x.lineTo(1.5, 7.5); x.fill();
    x.fillStyle = mix(col, '#ffffff', 0.55); x.beginPath(); x.moveTo(7.5, 1.5); x.lineTo(7.5, 17); x.lineTo(1.5, 7.5); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(4 + (f % 8 < 4 ? 0 : 1), 6, 2, 2);
    void pts;
    return (cache[key] = c);
  }

  // ---------- Vehículos ----------
  // La Cotorra vista de atrás (todo terreno abierto con la banda parada atrás)
  function van(color, tilt, f) {
    const key = `van|${color}|${tilt}|${f % 2}`;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(60, 44);
    const p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    const dk = mix(color, '#140c28', 0.45), lt = mix(color, '#ffffff', 0.35);
    const sh = tilt;
    // personas paradas (cabezas y brazos)
    const heads = [[14, '#6a2c1a', '#f2b48a', '#ff3b5c'], [26, '#1c1420', '#c98a5a', '#3a6cff'], [38, '#ff7fb0', '#f5c8a0', '#5fe3ff']];
    heads.forEach(([hx, hair, skin, shirt], i) => {
      const bob = (f + i) % 2;
      p(hx + sh, 6 + bob, 8, 9, shirt); p(hx + 1 + sh, 0 + bob, 6, 6, hair); p(hx + 1 + sh, 4 + bob, 6, 2, hair);
      if (i === 1) p(hx + sh, -0 + bob, 8, 2, '#ff9a3c');
      if (i !== 1) { p(hx - 2 + sh, 2 + bob - (i === 2 ? 2 : 0), 2, 7, skin); }
      if (i === 2) p(hx + 8 + sh, 0 + bob, 2, 8, skin);
    });
    // barra antivuelco
    p(8 + sh, 10, 3, 12, '#2a2440'); p(49 + sh, 10, 3, 12, '#2a2440'); p(8 + sh, 10, 44, 3, '#3a3460');
    // carrocería
    p(4, 20, 52, 16, dk); p(5, 20, 50, 14, color); p(5, 20, 50, 2, lt);
    p(10, 24, 40, 8, dk); p(12, 25, 36, 6, '#2a2440');
    // rueda de auxilio
    p(24, 23, 12, 10, '#140c28'); p(26, 25, 8, 6, '#3a3460'); p(28, 27, 4, 2, '#8c8aa6');
    // luces
    p(6, 23, 4, 5, '#ff3b5c'); p(50, 23, 4, 5, '#ff3b5c'); p(7, 24, 2, 2, '#ffc2c8'); p(51, 24, 2, 2, '#ffc2c8');
    // paragolpes y ruedas
    p(3, 34, 54, 3, '#2a2440'); p(4, 35, 10, 9, '#140c28'); p(46, 35, 10, 9, '#140c28');
    p(6, 36 + (f % 2), 6, 1, '#3a3460'); p(48, 36 + (f % 2), 6, 1, '#3a3460');
    p(22, 34, 16, 3, '#e8e0d0'); x.fillStyle = '#140c28'; x.fillRect(24, 35, 12, 1);
    return (cache[key] = c);
  }
  function truck(hurt) {
    const key = 'truck' + hurt;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(72, 56);
    const p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    const body = hurt ? '#e8e0d0' : '#6a6880';
    p(2, 2, 68, 40, '#24223a'); p(4, 4, 64, 36, body); p(4, 4, 64, 3, '#8c8aa6');
    for (let i = 8; i < 64; i += 8) p(i, 8, 2, 30, '#4b4866');
    p(20, 14, 32, 12, '#24223a'); p(24, 17, 8, 6, '#ff3b5c'); p(40, 17, 8, 6, '#ff3b5c'); p(26, 18, 3, 3, '#ffd23f'); p(42, 18, 3, 3, '#ffd23f');
    p(22, 28, 28, 4, '#140c28'); for (let i = 24; i < 50; i += 4) p(i, 28, 2, 2, '#e8e0d0');
    p(0, 40, 72, 5, '#24223a'); p(2, 44, 14, 12, '#140c28'); p(56, 44, 14, 12, '#140c28');
    p(6, 41, 6, 3, '#ff3b5c'); p(60, 41, 6, 3, '#ff3b5c');
    return (cache[key] = c);
  }
  // Kart visto desde arriba (apunta a la derecha) 14x10
  function kart(color, driver) {
    const key = 'kart' + color + driver;
    if (cache[key]) return cache[key];
    const rows = [
      '.tt......tt...',
      '.tt......tt...',
      '..bbbbbbbbbb..',
      '.bBBBBhhBBBBn.',
      'bbBBBhHHhBBBnn',
      'bbBBBhHHhBBBnn',
      '.bBBBBhhBBBBn.',
      '..bbbbbbbbbb..',
      '.tt......tt...',
      '.tt......tt...',
    ];
    const lc = { nina: '#6a2c1a', tobi: '#ff9a3c', lula: '#ff7fb0', gris: '#9a98a8', baron: '#24223a', chispa: '#d8dcf0' }[driver] || '#6a2c1a';
    const map = { t: '#140c28', b: mix(color, '#140c28', 0.5), B: color, h: lc, H: mix(lc, '#ffffff', 0.3), n: '#fff7ea' };
    return (cache[key] = outline(pixmap(rows, map)));
  }

  // ---------- Fondos ----------
  // Capa de montañas/acantilados por ruido, en un canvas tileable horizontal
  function ridge(w, h, seed, col, col2, rough, base) {
    const key = `ridge|${w}|${h}|${seed}|${col}`;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(w, h);
    const r = L.makeRng(seed);
    const k = [r.range(0, 6), r.range(0, 6), r.range(0, 6)];
    for (let i = 0; i < w; i++) {
      const t = (i / w) * Math.PI * 2;
      const v = Math.sin(t * 2 + k[0]) * 0.5 + Math.sin(t * 5 + k[1]) * 0.25 * rough + Math.sin(t * 11 + k[2]) * 0.12 * rough;
      const top = Math.round(h * base - v * h * 0.35);
      x.fillStyle = col; x.fillRect(i, top, 1, h - top);
      x.fillStyle = col2; x.fillRect(i, top, 1, 2);
    }
    return (cache[key] = c);
  }
  function tile(img, ox, y, alpha) {
    const w = img.width; let x0 = -(((ox % w) + w) % w);
    if (alpha != null) g.globalAlpha = alpha;
    for (let xx = x0; xx < W; xx += w) g.drawImage(img, Math.round(xx), Math.round(y));
    g.globalAlpha = 1;
  }
  function sky(cols, key, h) {
    const k = 'sky|' + key + '|' + W + '|' + (h || H);
    if (!cache[k]) { const [c, x] = makeCanvas(W, h || H); dither(x, 0, 0, W, h || H, cols); cache[k] = c; }
    g.drawImage(cache[k], 0, 0);
  }
  function sun(cx, cy, r, c1, c2) {
    for (let j = -r; j <= r; j++) {
      const w = Math.round(Math.sqrt(r * r - j * j));
      if (j > 0 && j % 3 === 0) continue; // franjas tipo atardecer retro
      g.fillStyle = mix(c1, c2, (j + r) / (2 * r)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1);
    }
  }
  function cloud(x0, y0, s, col) {
    g.fillStyle = col;
    g.fillRect(x0, y0 + 3 * s, 22 * s, 4 * s); g.fillRect(x0 + 4 * s, y0, 9 * s, 5 * s); g.fillRect(x0 + 11 * s, y0 + 1 * s, 7 * s, 4 * s);
  }
  function seaBand(y, h, t, c1, c2, c3) {
    rect(0, y, W, h, c1);
    for (let j = 0; j < h; j += 2) {
      const off = Math.floor(t * (8 + j)) % 24;
      g.fillStyle = j % 4 ? c2 : c3;
      for (let i = -24 + off + (j * 7) % 24; i < W; i += 24 + (j % 3) * 6) g.fillRect(i, y + j, 6 + j / 3, 1);
    }
  }
  function city(w, h, seed, col, win) {
    const key = `city|${w}|${h}|${seed}|${col}`;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(w, h);
    const r = L.makeRng(seed);
    let i = 0;
    while (i < w) {
      const bw = r.int(10, 26), bh = r.int(Math.floor(h * 0.3), h - 4);
      x.fillStyle = col; x.fillRect(i, h - bh, bw, bh);
      if (r.chance(0.3)) x.fillRect(i + Math.floor(bw / 2) - 1, h - bh - 6, 2, 6);
      x.fillStyle = win;
      for (let yy = h - bh + 3; yy < h - 2; yy += 4) for (let xx = i + 2; xx < i + bw - 2; xx += 3) if (r.chance(0.35)) x.fillRect(xx, yy, 1, 2);
      i += bw + r.int(0, 3);
    }
    return (cache[key] = c);
  }
  function palm(h) {
    const key = 'palm' + h;
    if (cache[key]) return cache[key];
    const [c, x] = makeCanvas(32, h + 10);
    for (let j = 0; j < h; j++) { const ox = Math.round(Math.sin(j / h * 1.6) * 5); x.fillStyle = j % 4 < 2 ? '#7a4a2a' : '#5a3418'; x.fillRect(14 + ox, 10 + j, 3, 1); }
    x.fillStyle = '#1d8a5a';
    const tx = 16 + 5, ty = 10;
    [[-12, 4], [-8, -3], [0, -6], [8, -3], [12, 4], [5, 7], [-5, 7]].forEach(([dx, dy]) => { x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + dx, ty + dy); x.lineTo(tx + dx * 0.8, ty + dy + 3); x.fill(); });
    x.fillStyle = '#3ee08f'; x.fillRect(tx - 3, ty - 2, 6, 3);
    return (cache[key] = outline(c));
  }
  function clearCache(prefix) { for (const k in cache) if (k.startsWith(prefix)) delete cache[k]; }
  return { char, portrait, coin, gem, heart, flag, sparkle, prisma, van, truck, kart, ridge, tile, sky, sun, cloud, seaBand, city, palm, look, LOOKS, FITS, clearCache, cache };
})();

// ---------- Partículas (feedback jugoso) ----------
const FX = {
  list: [],
  burst(x, y, col, n, spd) { for (let i = 0; i < (n || 10); i++) { const a = Math.random() * Math.PI * 2, s = (spd || 60) * (0.4 + Math.random()); this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.5 + Math.random() * 0.4, col: col || '#ffd23f', g: 120 }); } },
  text(x, y, t, col) { this.list.push({ x, y, vx: 0, vy: -30, life: 0.9, txt: t, col: col || '#fff7ea', g: 0 }); },
  update(dt) { for (const p of this.list) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; } this.list = this.list.filter((p) => p.life > 0); },
  draw(ox, oy) { ox = ox || 0; oy = oy || 0; for (const p of this.list) { if (p.txt) text(p.txt, p.x - ox, p.y - oy, p.col, 1, 'c'); else rect(p.x - ox, p.y - oy, p.life > 0.3 ? 2 : 1, p.life > 0.3 ? 2 : 1, p.col); } },
  clear() { this.list = []; },
};
