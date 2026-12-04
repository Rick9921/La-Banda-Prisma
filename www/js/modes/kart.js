/* MUNDO 4 — Circuito Neón: carrera de karts vista desde arriba, de noche, con derrape y turbo. */
'use strict';
(function () {
  const TW = 1400, TH = 900, ROAD = 30;
  let trackCache = {};
  function makeTrack(seed) {
    if (trackCache[seed]) return trackCache[seed];
    const r = L.makeRng(seed);
    const a = [r.range(60, 140), r.range(40, 110), r.range(0, 6), r.range(0, 6), r.range(20, 60)];
    const pts = [];
    const N = 240;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      const x = TW / 2 + (TW / 2 - 130) * Math.cos(t) + a[0] * Math.cos(3 * t + a[2]) + a[4] * Math.sin(5 * t);
      const y = TH / 2 + (TH / 2 - 120) * Math.sin(t) + a[1] * Math.sin(2 * t + a[3]);
      pts.push({ x, y });
    }
    // lienzo de la pista
    const [c, x] = makeCanvas(TW, TH);
    x.fillStyle = '#0c0a24'; x.fillRect(0, 0, TW, TH);
    const rr = L.makeRng(seed + 1);
    // manzanas de ciudad con ventanas de neón
    for (let by = 0; by < TH; by += 60) for (let bx = 0; bx < TW; bx += 60) {
      x.fillStyle = rr.pick(['#1a1640', '#201a4a', '#16143a']); x.fillRect(bx + 4, by + 4, 52, 52);
      x.fillStyle = rr.pick(['#ff2bd6', '#5fe3ff', '#ffd23f', '#b36bff']);
      for (let k = 0; k < 6; k++) x.fillRect(bx + 8 + rr.int(0, 40), by + 8 + rr.int(0, 40), 3, 2);
    }
    const disc = (cx, cy, rad, col) => { x.fillStyle = col; for (let dy = -rad; dy <= rad; dy++) { const w = Math.round(Math.sqrt(rad * rad - dy * dy)); x.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1); } };
    const stroke = (rad, col, step) => { for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N]; for (let k = 0; k < 1; k += step) disc(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, rad, col); } };
    stroke(ROAD + 5, '#ff2bd6', 0.34);
    stroke(ROAD + 2, '#fff7ea', 0.34);
    stroke(ROAD, '#2a2850', 0.34);
    // línea central punteada
    for (let i = 0; i < N; i += 2) disc(pts[i].x, pts[i].y, 1, '#4a4880');
    // línea de largada
    const p0 = pts[0], p1 = pts[1]; const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
    for (let k = -ROAD; k <= ROAD; k += 4) { x.fillStyle = (k / 4) % 2 ? '#fff7ea' : '#140c28'; x.fillRect(Math.round(p0.x + Math.cos(ang) * k) - 2, Math.round(p0.y + Math.sin(ang) * k) - 2, 4, 4); }
    const mask = x.getImageData(0, 0, TW, TH).data;
    const onRoad = (px, py) => { px = Math.round(px); py = Math.round(py); if (px < 0 || py < 0 || px >= TW || py >= TH) return false; const i = (py * TW + px) * 4; return (mask[i] === 0x2a && mask[i + 1] === 0x28) || (mask[i] === 0x4a && mask[i + 1] === 0x48) || (mask[i] === 0xff && mask[i + 1] === 0xf7) || mask[i] === 0x14; };
    return (trackCache[seed] = { pts, canvas: c, onRoad, N });
  }
  function nearestIdx(T, x, y, hint) {
    let best = hint, bd = 1e9;
    for (let k = -20; k <= 20; k++) { const i = (hint + k + T.N) % T.N; const p = T.pts[i]; const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  const RACERS = [
    { id: 'player', name: 'VOS', col: null, driver: null },
    { id: 'tobi', name: 'TOBI', col: '#3a6cff', driver: 'tobi', skill: 0.9 },
    { id: 'gris2', name: 'GRISÍN', col: '#6a6880', driver: 'gris', skill: 0.88 },
    { id: 'boss', name: 'RUEDA GRIS', col: '#9a98a8', driver: 'baron', skill: 1.0, boss: true },
  ];
  const M = {
    id: 'kart', song: 'kart',
    prepare() {},
    init(opts) {
      const s = baseState(opts, 3);
      s.T = makeTrack(opts.seed ? (opts.seed % 5) + 100 : 100);
      s.laps = opts.short ? 2 : 3;
      const p0 = s.T.pts[0], p1 = s.T.pts[2]; const h = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const nx = -Math.sin(h), ny = Math.cos(h);
      s.cars = RACERS.map((R, k) => {
        const row = Math.floor(k / 2), lane = k % 2 ? 1 : -1;
        const back = 18 + row * 22;
        const idx = (s.T.N - Math.round(back / 6)) % s.T.N;
        const bp = s.T.pts[idx];
        const car = { R, x: bp.x + nx * lane * 12, y: bp.y + ny * lane * 12, h, v: 0, idx, lap: 0, prog: 0, drift: 0, charge: 0, boost: 0, spin: 0, fin: 0, last: idx, cp: 3, mineT: 3, lap0: true }; car.lap = -1; return car;
      });
      s.me = s.cars[0];
      s.items = [];
      const r = s.rng;
      for (let i = 10; i < s.T.N; i += r.int(14, 22)) {
        const p = s.T.pts[i], q = s.T.pts[(i + 1) % s.T.N]; const hh = Math.atan2(q.y - p.y, q.x - p.x);
        const off = r.range(-14, 14);
        if (r.chance(0.3)) s.items.push({ kind: 'pad', x: p.x - Math.sin(hh) * off, y: p.y + Math.cos(hh) * off, h: hh });
        else for (let k = -1; k <= 1; k++) s.items.push({ kind: 'coin', x: p.x - Math.sin(hh) * (off + k * 8), y: p.y + Math.cos(hh) * (off + k * 8) });
      }
      s.mines = [];
      s.countdown = 3.2; s.place = 4; s.bossName = 'RUEDA GRIS'; s.stats.drifts = 0; s.finishOrder = [];
      s.cam = { x: s.me.x, y: s.me.y };
      s.progress = 0; s.bossMax = s.laps; s.bossHp = s.laps;
      return s;
    },
    controls() {
      const bw = Math.round(W * 0.17);
      return [{ id: 'left', x: 0, y: H - 48, w: bw, h: 48, label: '<' }, { id: 'right', x: bw + 4, y: H - 48, w: bw, h: 48, label: '>' }, { id: 'b', x: W - bw * 1.6, y: H - 48, w: bw * 1.6, h: 48, label: 'DERRAPE', col: '#ff9a3c' }];
    },
    carUpdate(s, c, dt, steer, driftHeld) {
      const T = s.T;
      const dd = Math.min(5, s.D.d);
      const top = (c.R.id === 'player' ? 150 : 150 * c.R.skill * (c.R.boss ? 0.94 + dd * 0.025 : 0.95 + dd * 0.02)) * s.mods.speed;
      const on = T.onRoad(c.x, c.y);
      let max = on ? top : top * 0.45;
      if (c.boost > 0) { c.boost -= dt; max *= 1.45; }
      if (c.spin > 0) { c.spin -= dt; c.h += dt * 14; c.v *= 0.96; }
      else {
        c.v += (max > c.v ? 120 : -260) * dt; if (c.v > max && c.boost <= 0) c.v = Math.max(max, c.v - 200 * dt);
        const turn = (driftHeld && Math.abs(steer) > 0 ? 3.4 : 2.4) * steer * Math.min(1, c.v / 80);
        c.h += turn * dt;
        if (driftHeld && Math.abs(steer) > 0 && c.v > 70) { c.drift += dt; c.charge = Math.min(2, c.charge + dt); if (c.R.id === 'player' && Math.random() < 0.3) AU.sfx('drift'); }
        else if (c.drift > 0) { if (c.charge > 0.6) { c.boost = c.charge > 1.4 ? 1.3 : 0.7; if (c.R.id === 'player') { AU.sfx('boost'); s.stats.drifts++; FX.text(W / 2, H / 2 - 30, c.charge > 1.4 ? '¡TURBO NARANJA!' : '¡TURBO!', c.charge > 1.4 ? PAL.orange : PAL.cyan); } } c.drift = 0; c.charge = 0; }
      }
      const slip = c.drift > 0 ? 0.35 * Math.sign(steer) : 0;
      c.x += Math.cos(c.h - slip) * c.v * dt; c.y += Math.sin(c.h - slip) * c.v * dt;
      c.x = L.clamp(c.x, 4, TW - 4); c.y = L.clamp(c.y, 4, TH - 4);
      // progreso por vueltas
      const ni = nearestIdx(T, c.x, c.y, c.idx);
      const d = ni - c.idx;
      if (d < -T.N / 2) { if (c.cp >= 3) { c.lap++; c.cp = 0; if (c.R.id === 'player' && c.lap < s.laps) { toast(c.lap === s.laps - 1 ? '¡ÚLTIMA VUELTA!' : 'VUELTA ' + (c.lap + 1) + '/' + s.laps); AU.sfx('flag'); } } }
      else if (d > T.N / 2) { /* marcha atrás por la meta */ c.lap = Math.max(0, c.lap - (c.cp === 0 ? 1 : 0)); }
      c.idx = ni;
      const q = Math.floor(ni / (T.N / 4)); if (q === c.cp + 1 || (q === c.cp && false)) c.cp = q;
      c.prog = c.lap * T.N + ni;
      if (c.lap >= s.laps && !c.fin) { c.fin = s.t; s.finishOrder.push(c.R.id); }
    },
    update(s, dt) {
      if (s.countdown > 0) { const before = Math.ceil(s.countdown); s.countdown -= dt; if (Math.ceil(s.countdown) !== before) AU.sfx(s.countdown <= 0 ? 'boost' : 'select'); s.cam.x = s.me.x; s.cam.y = s.me.y; return; }
      const steer = (held('left') ? -1 : 0) + (held('right') ? 1 : 0);
      this.carUpdate(s, s.me, dt, steer, held('b'));
      for (const c of s.cars) {
        if (c === s.me) continue;
        if (c.fin) { c.v *= 0.98; c.x += Math.cos(c.h) * c.v * dt; c.y += Math.sin(c.h) * c.v * dt; continue; }
        const look = (c.idx + 7) % s.T.N, tp = s.T.pts[look];
        const want = Math.atan2(tp.y - c.y, tp.x - c.x);
        let da = want - c.h; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        // goma elástica suave: los rivales no se escapan ni se quedan tan atrás
        const gap = s.me.prog - c.prog;
        const rubber = L.clamp(1 + gap * 0.004, 0.9, 1.08);
        const saved = c.R.skill; c.R.skill = saved * rubber;
        this.carUpdate(s, c, dt, L.clamp(da * 2, -1, 1), false);
        c.R.skill = saved;
        if (c.R.boss && s.me.lap >= s.laps - 1) { c.mineT -= dt; if (c.mineT <= 0) { c.mineT = Math.max(1.4, 3 - s.D.d * 0.2); s.mines.push({ x: c.x - Math.cos(c.h) * 14, y: c.y - Math.sin(c.h) * 14, t: 0 }); } }
      }
      // choques entre karts
      for (let i = 0; i < s.cars.length; i++) for (let j = i + 1; j < s.cars.length; j++) {
        const a = s.cars[i], b = s.cars[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < 10 && d > 0) { const push = (10 - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
      }
      // objetos
      for (const it of s.items) {
        if (it.got && it.kind === 'coin') continue;
        if (Math.hypot(it.x - s.me.x, it.y - s.me.y) < 9) {
          if (it.kind === 'coin') { it.got = true; addCoin(s, 1); }
          else if (it.kind === 'pad' && s.me.boost < 0.3) { s.me.boost = 0.8; AU.sfx('boost'); }
        }
      }
      for (const m of s.mines) { m.t += dt; if (!m.gone && m.t > 0.5 && Math.hypot(m.x - s.me.x, m.y - s.me.y) < 9) { m.gone = true; if (s.me.spin <= 0) { s.me.spin = 0.8; hurt(s); FX.burst(W / 2, H / 2, '#8c8aa6', 14, 70); } } }
      s.mines = s.mines.filter((m) => !m.gone && m.t < 20);
      // posición
      const order = s.cars.slice().sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog));
      s.place = order.indexOf(s.me) + 1;
      s.bossHp = L.clamp(s.laps - s.me.lap, 0, s.laps);
      s.bossOn = s.me.lap >= s.laps - 1;
      s.progress = L.clamp(s.me.prog / (s.laps * s.T.N), 0, 1);
      s.score += s.me.v * dt * 0.05;
      if (s.me.fin) {
        const bossFin = s.finishOrder.indexOf('boss'), meFin = s.finishOrder.indexOf('player');
        const win = bossFin < 0 || meFin < bossFin;
        s.score += (5 - s.place) * 800;
        s.done = win ? { win: true, kartFirst: s.place === 1, place: s.place } : { win: false, place: s.place, reason: 'RUEDA GRIS LLEGÓ PRIMERO. ¡USÁ LOS TURBOS!' };
        if (!win && !GAME.god) s.hp = 0; else if (!win) s.done = { win: true, place: s.place };
      }
      s.cam.x += (s.me.x + Math.cos(s.me.h) * 40 - s.cam.x) * Math.min(1, dt * 5);
      s.cam.y += (s.me.y + Math.sin(s.me.h) * 30 - s.cam.y) * Math.min(1, dt * 5);
    },
    auto(s) {
      const c = s.me; const look = (c.idx + 8) % s.T.N, tp = s.T.pts[look];
      const want = Math.atan2(tp.y - c.y, tp.x - c.x);
      let da = want - c.h; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const sharp = Math.abs(da) > 0.35;
      return { held: { left: da < -0.06, right: da > 0.06, b: sharp && c.v > 90 } };
    },
    backdrop(t) {
      const T = makeTrack(100);
      const ox = (t * 30) % (TW - W), oy = 200;
      g.drawImage(T.canvas, Math.round(ox), oy, W, H, 0, 0, W, H);
      rect(0, 0, W, H, 'rgba(20,12,60,0.25)');
    },
    draw(s) {
      const t = s.t, Z = 2, vw = W / Z, vh = H / Z;
      const ox = Math.round(L.clamp(s.cam.x - vw / 2, 0, TW - vw)), oy = Math.round(L.clamp(s.cam.y - vh / 2 - 6, 0, TH - vh));
      g.save(); g.scale(Z, Z);
      g.drawImage(s.T.canvas, ox, oy, vw, vh, 0, 0, vw, vh);
      for (const it of s.items) {
        const x = Math.round(it.x - ox), y = Math.round(it.y - oy); if (x < -10 || y < -10 || x > vw + 10 || y > vh + 10) continue;
        if (it.kind === 'coin' && !it.got) g.drawImage(ART.coin(Math.floor(t * 10)), x - 4, y - 4);
        if (it.kind === 'pad') { const on = Math.floor(t * 8) % 2; g.save(); g.translate(x, y); g.rotate(it.h); for (let k = 0; k < 3; k++) { g.fillStyle = (k + on) % 2 ? '#5fe3ff' : '#3a6cff'; g.fillRect(-8 + k * 5, -6, 3, 12); } g.restore(); }
      }
      for (const m of s.mines) { const x = Math.round(m.x - ox), y = Math.round(m.y - oy); rect(x - 5, y - 3, 10, 6, '#24223a'); rect(x - 3, y - 2, 6, 4, '#4b4866'); if (Math.floor(t * 6) % 2) rect(x - 1, y - 1, 2, 2, '#ff3b5c'); }
      const labels = [];
      for (const c of s.cars) {
        const x = Math.round(c.x - ox), y = Math.round(c.y - oy);
        if (x < -20 || y < -20 || x > vw + 20 || y > vh + 20) continue;
        const col = c.R.id === 'player' ? ART.look(SAVE.sel.char, SAVE.sel.fit[SAVE.sel.char] || 0).shirt : c.R.col;
        const img = ART.kart(col, c.R.driver || SAVE.sel.char);
        if (c === s.me && s.inv > 0 && Math.floor(t * 16) % 2) continue;
        g.save(); g.translate(x, y); g.rotate(c.h); g.drawImage(img, -8, -6); g.restore();
        if (c.drift > 0) { const cc = c.charge > 1.4 ? '#ff9a3c' : c.charge > 0.6 ? '#5fe3ff' : '#fff7ea'; for (let k = 0; k < 2; k++) rect(x - Math.cos(c.h) * 9 + (Math.random() * 6 - 3), y - Math.sin(c.h) * 9 + (Math.random() * 6 - 3), 2, 2, cc); }
        if (c.boost > 0) rect(x - Math.cos(c.h) * 11 - 1, y - Math.sin(c.h) * 11 - 1, 3, 3, Math.floor(t * 20) % 2 ? '#ff9a3c' : '#ffd23f');
        if (c !== s.me) labels.push([c.R.name, x * Z, y * Z - 24, c.R.boss ? PAL.red : PAL.white]);
      }
      g.restore();
      for (const lb of labels) text(lb[0], lb[1], lb[2], lb[3], 1, 'c');
      // tablero
      const lap = Math.max(1, Math.min(s.laps, s.me.lap + 1));
      frame(4, 22, 70, 30, PAL.navy);
      text('VUELTA ' + lap + '/' + s.laps, 10, 27, PAL.white);
      text(s.place + 'º PUESTO', 10, 39, s.place === 1 ? PAL.gold : PAL.white);
      // minimapa
      const mw = 70, mh = 45, mx = W - mw - 4, my = 22;
      rect(mx, my, mw, mh, 'rgba(12,10,36,0.8)');
      for (let i = 0; i < s.T.N; i += 4) { const p = s.T.pts[i]; rect(mx + p.x / TW * mw, my + p.y / TH * mh, 1, 1, '#8c8aa6'); }
      for (const c of s.cars) rect(mx + c.x / TW * mw - 1, my + c.y / TH * mh - 1, 3, 3, c === s.me ? '#ffd23f' : c.R.boss ? '#ff3b5c' : '#5fe3ff');
      if (s.me.charge > 0) { rect(W / 2 - 20, H - 74, 40, 4, PAL.ink); rect(W / 2 - 20, H - 74, 40 * s.me.charge / 2, 4, s.me.charge > 1.4 ? PAL.orange : s.me.charge > 0.6 ? PAL.cyan : PAL.white); }
      if (s.countdown > 0) text(s.countdown > 0.2 ? String(Math.ceil(s.countdown - 0.2)) : '¡YA!', W / 2, H / 2 - 30, PAL.gold, 4, 'c');
      FX.draw();
    },
  };
  MODES.kart = M;
})();
