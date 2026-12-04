/* MUNDO 1 — Ruta de la Costa Coral: manejo en pseudo-3D (cámara detrás de La Cotorra). */
'use strict';
(function () {
  const SEG = 200, ROADW = 1200, CAMH = 900, CAMD = 0.84, DRAW = 110, LANES = 3;
  const MAXS = SEG * 30;
  function addRoad(s, n, curve, hill) {
    const startY = s.segs.length ? s.segs[s.segs.length - 1].y2 : 0;
    for (let i = 0; i < n; i++) {
      const k = s.segs.length;
      const y1 = s.segs.length ? s.segs[k - 1].y2 : 0;
      const y2 = startY + (hill ? Math.sin((i + 1) / n * Math.PI) * hill : 0);
      s.segs.push({ i: k, z1: k * SEG, z2: (k + 1) * SEG, y1, y2, curve: curve * Math.sin(Math.min(1, i / (n * 0.25)) * Math.PI / 2) * Math.min(1, (n - i) / (n * 0.25)), sp: [] });
    }
  }
  function sprite(s, idx, kind, off, extra) { if (s.segs[idx]) s.segs[idx].sp.push(Object.assign({ kind, off }, extra || {})); }
  const SECTIONS = 3;
  function build(s) {
    const r = s.rng, D = s.D, dens = D.density * s.mods.density;
    const secLen = s.opts.short ? 380 : 700;
    s.secStart = [];
    for (let sec = 0; sec < SECTIONS; sec++) {
      if (s.opts.short && sec > 0) break;
      s.secStart.push(s.segs.length);
      addRoad(s, 30, 0, 0);
      sprite(s, s.segs.length - 20, 'arch', 0);
      while (s.segs.length < s.secStart[sec] + secLen) {
        const n = r.int(40, 90);
        const c = r.pick([0, 0, 2, -2, 3.5, -3.5, 5, -5].map((v) => v * (0.6 + sec * 0.25)));
        const hl = r.chance(0.3) ? r.pick([600, -400, 900]) : 0;
        addRoad(s, n, c, hl);
      }
      // objetos de la sección
      let lastObs = -99;
      for (let k = s.secStart[sec] + 40; k < s.segs.length - 10; k++) {
        if (k % 7 === 0) sprite(s, k, 'palm', r.chance(0.5) ? 1.6 + r.next() : 1.5 + r.next() * 1.5);
        if (k % 13 === 0) sprite(s, k, 'rail', -1.25);
        if (k - lastObs >= Math.max(6, 12 - sec * 2 - s.D.d) && r.chance(0.05 * dens * (1 + sec * 0.35))) { lastObs = k; if (sec >= 1 && r.chance(0.25)) sprite(s, k, 'fence', r.pick([-0.5, 0.5])); else sprite(s, k, 'barrel', r.pick([-0.6, 0, 0.6]) + r.range(-0.1, 0.1)); }
        if (r.chance(0.025)) { const o = r.pick([-0.6, 0, 0.6]); for (let j = 0; j < 6; j++) sprite(s, k + j * 3, 'coin', o); k += 18; }
        if (r.chance(0.006)) sprite(s, k, 'friend', r.chance(0.5) ? -0.95 : 0.95, { who: r.int(0, 5) });
        if (r.chance(0.003)) sprite(s, k, 'gem', r.pick([-0.85, 0.85]));
      }
    }
    s.bossStart = s.segs.length;
    addRoad(s, 40, 0, 0);
    for (let i = 0; i < 6; i++) addRoad(s, 60, (i % 2 ? -3 : 3), 0);
    addRoad(s, 200, 0, 0);
    s.bossLoop = 400;
    for (let k = s.bossStart; k < s.segs.length; k++) { if (k % 9 === 0) sprite(s, k, 'palm', 1.8); if (k % 40 === 0) sprite(s, k, 'turbo', [-0.5, 0, 0.5][(k / 40) % 3]); }
    s.len = s.segs.length * SEG;
    s.flags = s.secStart.slice(1).map((v) => v / s.bossStart);
  }
  const OBJW = { barrel: 0.06, drop: 0.06, fence: 0.15, coin: 0.1, friend: 0.1, gem: 0.1, turbo: 0.1 };
  const PEOPLE = ['nina', 'tobi', 'lula', 'pueblo', 'pueblo', 'chispa'];
  const M = {
    id: 'drive', song: 'drive',
    init(opts) {
      const s = baseState(opts, 4);
      s.segs = []; build(s);
      s.pos = s.secStart[Math.min(s.checkpoint, s.secStart.length - 1)] * SEG;
      if (s.checkpoint >= s.secStart.length) s.pos = s.bossStart * SEG;
      s.x = 0; s.speed = 0; s.skyX = 0; s.boost = 0; s.tilt = 0;
      s.bossName = L.WORLDS[0].boss;
      s.truck = null; s.stats.friends = 0;
      return s;
    },
    controls(s) { const bw = Math.round(W * 0.22); return [{ id: 'left', x: 0, y: H - 56, w: bw, h: 56, label: '<' }, { id: 'right', x: W - bw, y: H - 56, w: bw, h: 56, label: '>' }]; },
    seg(s, z) { return s.segs[Math.floor(z / SEG) % s.segs.length]; },
    update(s, dt) {
      const max = MAXS * s.D.speed * s.mods.speed * (s.boost > 0 ? 1.35 : 1);
      const sp = s.speed / max;
      const pz = s.pos + CAMH * CAMD;
      const pseg = this.seg(s, pz);
      if (s.boost > 0) s.boost -= dt;
      // dirección
      const steer = (held('left') ? -1 : 0) + (held('right') ? 1 : 0);
      s.x += steer * dt * 2.4 * Math.max(0.3, sp);
      s.tilt = steer;
      s.x -= dt * 2.4 * sp * pseg.curve * 0.12;
      s.x = L.clamp(s.x, -2.2, 2.2);
      const off = Math.abs(s.x) > 1.05;
      const target = off ? max * 0.35 : max;
      s.speed += (target > s.speed ? 1 : -1) * Math.min(Math.abs(target - s.speed), (target > s.speed ? max * 0.45 : max * 1.2) * dt);
      if (off && Math.random() < 0.3) GAME.shake = Math.max(GAME.shake, 0.08);
      s.pos += s.speed * dt;
      s.score += s.speed * dt * 0.01;
      s.skyX += pseg.curve * sp * dt * 30;
      // secciones / banderas
      const si = Math.floor(s.pos / SEG);
      for (let k = s.secStart.length - 1; k >= 1; k--) if (si >= s.secStart[k]) { checkpoint(s, k); break; }
      s.progress = Math.min(1, si / s.bossStart);
      // colisiones con objetos del segmento del jugador
      const pi = Math.floor(pz / SEG);
      for (const kk of [pi, pi + 1]) {
        const sg = s.segs[kk % s.segs.length]; if (!sg) continue;
        for (const o of sg.sp) {
          if (o.gone) continue;
          const w = OBJW[o.kind];
          if (!w) continue;
          if (Math.abs(s.x - o.off) < w + 0.09) {
            if (o.kind === 'coin') { o.gone = true; addCoin(s, 1, W / 2, H - 50); }
            else if (o.kind === 'gem') { o.gone = true; addGem(s, W / 2, H - 50, '#ff6f91'); }
            else if (o.kind === 'friend') { o.gone = true; s.stats.friends++; heal(s); FX.text(W / 2, H - 70, '¡SUBITE!', PAL.pink); s.score += 250; }
            else if (o.kind === 'turbo') { o.gone = true; s.boost = 2.2; AU.sfx('boost'); FX.text(W / 2, H - 70, '¡TURBO!', PAL.cyan); }
            else if (s.inv <= 0) { o.gone = true; if (hurt(s)) { s.speed *= 0.4; FX.burst(W / 2, H - 40, '#8c8aa6', 14, 80); } }
          }
        }
      }
      // jefe
      if (si >= s.bossStart && !s.bossOn) {
        s.bossOn = true; s.bossMax = s.bossHp = 3 * Math.max(1, Math.round(s.D.bossHp * s.mods.bossHp));
        s.truck = { gap: 26 * SEG, x: 0, t: 0, drop: 2, flash: 0 };
      }
      if (s.bossOn && s.truck) {
        const T = s.truck; T.t += dt; if (T.flash > 0) T.flash -= dt;
        T.x = Math.sin(T.t * 0.9) * 0.55;
        const tsp = MAXS * 0.86 * s.D.speed * s.mods.speed;
        T.gap += (tsp - s.speed) * dt;
        T.drop -= dt;
        if (T.drop <= 0) {
          T.drop = Math.max(0.7, 1.8 - s.D.d * 0.15) * (T.gap < 8 * SEG ? 0.6 : 1);
          const di = Math.floor((pz + T.gap) / SEG) - 2;
          if (di > pi + 3) sprite(s, di, 'drop', T.x + (Math.random() - 0.5) * 0.3);
        }
        if (T.gap < 1.4 * SEG) {
          if (Math.abs(s.x - T.x) < 0.32 && T.flash <= 0) {
            s.bossHp--; T.flash = 0.8; T.gap = 30 * SEG; AU.sfx('bosshit'); vibrate(120); GAME.shake = 0.5; FX.burst(W / 2, H / 2, '#ff6f91', 24, 120); s.score += 1000;
            if (s.bossHp <= 0) { s.done = { win: true }; s.bossOn = false; FX.burst(W / 2, H / 2, '#ffd23f', 40, 160); }
          } else { T.gap = 1.4 * SEG; s.speed = Math.min(s.speed, tsp); }
        }
        // bucle de la zona del jefe
        if (si > s.bossStart + s.bossLoop + 40) { s.pos -= s.bossLoop * SEG; for (let k = s.bossStart; k < s.segs.length; k++) s.segs[k].sp = s.segs[k].sp.filter((o) => o.kind !== 'drop'); for (let k = s.bossStart; k < s.segs.length; k++) for (const o of s.segs[k].sp) o.gone = false; }
      }
      if (si >= s.segs.length - DRAW - 2 && !s.bossOn && !s.done) s.pos = s.bossStart * SEG;
    },
    auto(s) {
      const pz = s.pos + CAMH * CAMD; const pi = Math.floor(pz / SEG);
      let target = s.bossOn && s.truck ? s.truck.x : 0;
      for (let k = pi; k < pi + 14; k++) { const sg = s.segs[k % s.segs.length]; if (!sg) continue; for (const o of sg.sp) { if (o.gone) continue; if ((o.kind === 'coin' || o.kind === 'turbo') && k > pi + 3 && Math.abs(o.off - target) < 0.7) target = o.off; } }
      for (let k = pi; k < pi + 10; k++) { const sg = s.segs[k % s.segs.length]; if (!sg) continue; for (const o of sg.sp) { if (o.gone) continue; if ((o.kind === 'barrel' || o.kind === 'drop' || o.kind === 'fence') && Math.abs(o.off - target) < OBJW[o.kind] + 0.2) target = o.off > 0 ? o.off - OBJW[o.kind] - 0.25 : o.off + OBJW[o.kind] + 0.25; } }
      const d = target - s.x;
      return { held: { left: d < -0.04, right: d > 0.04 } };
    },
    backdrop(t) {
      ART.sky(['#2a1458', '#6a2a7a', '#c2457a', '#ff7f6b', '#ffb36b'], 'drive', 120);
      rect(0, 108, W, H - 108, '#24183a');
      ART.sun(W * 0.55, 92, 24, '#fff3a0', '#ff5f6b');
      ART.tile(ART.ridge(512, 60, 31, '#6a3a8a', '#9a5aaa', 1, 0.6), t * 4, 60);
      ART.seaBand(100, 20, t, '#3a3aa0', '#6a7ae0', '#ffb3c8');
    },
    draw(s) {
      const t = s.t;
      const Hz = 108;
      // cielo con parallax por curva
      ART.sky(['#2a1458', '#6a2a7a', '#c2457a', '#ff7f6b', '#ffb36b'], 'drive', Hz);
      ART.sun(W / 2 - s.skyX * 0.2 % W, 84, 24, '#fff3a0', '#ff5f6b');
      ART.cloud(Math.round(((-s.skyX * 0.3) % (W + 80) + W + 80) % (W + 80)) - 60, 26, 1, '#ff9ab8');
      ART.cloud(Math.round(((-s.skyX * 0.5 + 220) % (W + 80) + W + 80) % (W + 80)) - 60, 46, 2, '#c2659a');
      ART.tile(ART.ridge(512, 60, 31, '#6a3a8a', '#9a5aaa', 1, 0.6), s.skyX * 0.6, Hz - 52);
      ART.seaBand(Hz - 6, 8, t, '#3a3aa0', '#6a7ae0', '#ffb3c8');
      rect(0, Hz + 2, W, H - Hz, '#3a3aa0');
      // carretera
      const base = this.seg(s, s.pos), bp = (s.pos % SEG) / SEG;
      const camX = s.x * ROADW, camY = CAMH + L.lerp(base.y1, base.y2, bp);
      let x = 0, dx = -(base.curve * bp), maxy = H;
      const proj = [];
      for (let n = 0; n < DRAW; n++) {
        const sg = s.segs[(base.i + n) % s.segs.length];
        const looped = sg.i < base.i ? s.len : 0;
        const z1 = sg.z1 + looped - s.pos, z2 = sg.z2 + looped - s.pos;
        if (z1 <= 0 && z2 <= 1) { x += dx; dx += sg.curve; continue; }
        const sc1 = CAMD / Math.max(1, z1), sc2 = CAMD / Math.max(1, z2);
        const p1 = { x: W / 2 + sc1 * (x - camX) * W / 2, y: H / 2 - sc1 * (sg.y1 - camY) * H / 2, w: sc1 * ROADW * W / 2, sc: sc1 };
        const p2 = { x: W / 2 + sc2 * (x + dx - camX) * W / 2, y: H / 2 - sc2 * (sg.y2 - camY) * H / 2, w: sc2 * ROADW * W / 2, sc: sc2 };
        x += dx; dx += sg.curve;
        proj.push({ sg, p1, p2, clip: maxy });
        if (p2.y >= maxy || p2.y >= p1.y) continue;
        const alt = Math.floor(sg.i / 3) % 2;
        const y0 = Math.max(Math.ceil(p2.y), 16), y1 = Math.min(Math.ceil(p1.y), maxy);
        for (let yy = y0; yy < y1; yy++) {
          const k = (yy - p2.y) / (p1.y - p2.y);
          const cx = L.lerp(p2.x, p1.x, k), w = L.lerp(p2.w, p1.w, k);
          const rw = w * 1.12;
          g.fillStyle = alt ? '#3a3aa0' : '#343494'; g.fillRect(0, yy, Math.max(0, cx - rw * 1.25), 1);
          g.fillStyle = alt ? '#2f9a52' : '#278a48'; g.fillRect(cx + rw, yy, W, 1);
          g.fillStyle = alt ? '#8a6a5a' : '#7a5a4a'; g.fillRect(cx - rw * 1.25, yy, rw * 0.13, 1);
          g.fillStyle = alt ? '#fff7ea' : '#ff3b5c'; g.fillRect(cx - rw, yy, rw * 2, 1);
          g.fillStyle = alt ? '#5a5478' : '#544e70'; g.fillRect(cx - w, yy, w * 2, 1);
          if (alt) { g.fillStyle = '#ffd23f'; const lw = Math.max(1, w * 0.03); for (let l = 1; l < LANES; l++) g.fillRect(cx - w + (2 * w * l) / LANES - lw / 2, yy, lw, 1); }
        }
        maxy = Math.min(maxy, Math.max(y0, 16));
      }
      // brillitos del mar a la izquierda
      for (let i = 0; i < 18; i++) { const sx = (i * 53 + Math.floor(t * 20)) % Math.round(W * 0.4), sy = Hz + 6 + (i * 29) % 90; if ((i + Math.floor(t * 3)) % 3 === 0) rect(sx, sy, 3, 1, '#9ab8ff'); }
      // objetos de atrás hacia adelante
      for (let n = proj.length - 1; n >= 0; n--) {
        const { sg, p1, clip } = proj[n];
        const f = p1.sc * CAMH * 1.5;
        if (f < 0.05) continue;
        for (const o of sg.sp) {
          if (o.gone) continue;
          const sx = p1.x + p1.w * o.off, sy = p1.y;
          this.drawObj(o, sx, sy, f, clip, t);
        }
        if (s.bossOn && s.truck) {
          const tz = s.pos + CAMH * CAMD + s.truck.gap;
          if (Math.floor(tz / SEG) % s.segs.length === sg.i) {
            const img = ART.truck(s.truck.flash > 0 && Math.floor(t * 20) % 2);
            const sc = Math.min(2.2, f * 1.3);
            const tw = img.width * sc, th = img.height * sc;
            g.drawImage(img, Math.round(p1.x + p1.w * s.truck.x - tw / 2), Math.round(p1.y - th), Math.round(tw), Math.round(th));
          }
        }
      }
      // La Cotorra
      const fit = SAVE.sel.fit[SAVE.sel.char] || 0;
      const col = ART.look(SAVE.sel.char, fit).shirt;
      const v = ART.van(col, s.tilt, Math.floor(t * 10 * (s.speed / MAXS + 0.1)));
      const bounce = Math.abs(s.x) > 1.05 ? Math.round(Math.random() * 2) : 0;
      if (!(s.inv > 0 && Math.floor(t * 16) % 2)) g.drawImage(v, Math.round(W / 2 - v.width / 2 + s.tilt * 2), H - v.height - 4 - bounce);
      if (s.boost > 0) for (let i = 0; i < 3; i++) rect(W / 2 - 16 + i * 14 + (Math.random() * 4 | 0), H - 6 + (Math.random() * 3 | 0), 4, 3, i % 2 ? '#5fe3ff' : '#fff7ea');
      FX.draw();
      if (s.bossOn && s.truck && s.truck.gap > 6 * SEG) text('¡ALCANZALA! JUNTÁ TURBOS', W / 2, 36, PAL.gold, 1, 'c');
    },
    drawObj(o, sx, sy, f, clip, t) {
      let img, sc = f;
      if (o.kind === 'palm') img = ART.palm(40);
      else if (o.kind === 'coin') { img = ART.coin(Math.floor(t * 10)); sc = f * 1.4; }
      else if (o.kind === 'gem') { img = ART.gem('#ff6f91', Math.floor(t * 6)); sc = f * 1.6; }
      else if (o.kind === 'barrel' || o.kind === 'drop') { img = barrel(); sc = f * 1.1; }
      else if (o.kind === 'fence') { img = fence(); sc = f * 1.45; }
      else if (o.kind === 'rail') img = rail();
      else if (o.kind === 'turbo') { img = turbo(Math.floor(t * 6)); sc = f * 1.2; }
      else if (o.kind === 'friend') { img = ART.char(PEOPLE[o.who], 0, 'wave', Math.floor(t * 4)); sc = f * 1.3; }
      else if (o.kind === 'arch') { const w = f * 260, h = f * 70; const x0 = sx - w / 2, y0 = sy - h; rect(x0, y0, f * 6, h, '#140c28'); rect(x0 + w - f * 6, y0, f * 6, h, '#140c28'); rect(x0, y0, w, f * 16, '#1d8a5a'); if (f > 0.4) text('CONTROL', sx, y0 + f * 4, PAL.white, Math.max(1, Math.round(f)), 'c'); return; }
      if (!img) return;
      const w = img.width * sc, h = img.height * sc;
      const top = sy - h;
      if (top >= clip) return;
      const visH = Math.min(h, clip - top);
      g.drawImage(img, 0, 0, img.width, img.height * visH / h, Math.round(sx - w / 2), Math.round(top), Math.max(1, Math.round(w)), Math.max(1, Math.round(visH)));
    },
  };
  let _b, _f, _r, _t = {};
  function barrel() { return _b || (_b = outline(pixmap(['.gggggg.', 'gGGGGGGg', 'gddddddg', 'gGGGGGGg', 'gGGhGGGg', 'gddddddg', 'gGGGGGGg', '.gggggg.'], { g: '#45435a', G: '#8c8aa6', d: '#5a5878', h: '#d8dcf0' }, 2))); }
  function fence() { return _f || (_f = outline(pixmap(['wrwrwrwrwrwrwr', 'rwrwrwrwrwrwrw', 'p............p', 'p............p'], { w: '#fff7ea', r: '#ff3b5c', p: '#4b4866' }, 3))); }
  function rail() { return _r || (_r = pixmap(['gggggggggggg', 'p..p..p..p..', 'p..p..p..p..'], { g: '#d8dcf0', p: '#8c8aa6' }, 2)); }
  function turbo(f) { const k = f % 2; return _t[k] || (_t[k] = outline(pixmap(['..cc..', '.cwwc.', 'cwccwc', 'ccwwcc', '.c..c.', '.y..y.'], { c: k ? '#5fe3ff' : '#3a6cff', w: '#fff7ea', y: '#ffd23f' }, 2))); }
  MODES.drive = M;
})();
