/* MUNDO 5 — Avenida del Derrumbe: esquivar chorros (vista cenital) y devolver color al camión. */
'use strict';
(function () {
  const PHASE_T = [22, 26];
  const M = {
    id: 'dodge', song: 'dodge',
    init(opts) {
      const s = baseState(opts, 4);
      s.px = W / 2; s.py = H - 50; s.b = []; s.cans = []; s.coinsL = []; s.rocks = []; s.balloons = [];
      s.meter = 0; s.phase = Math.min(2, s.checkpoint); s.pt = 0; s.fireT = 1.5; s.patIdx = 0; s.hose = null;
      s.truck = { x: W / 2, y: 58, vx: 40, stun: 0, flash: 0 };
      s.scroll = 0; s.bossName = L.WORLDS[4].boss; s.canT = 3; s.coinT = 1;
      if (opts.short) s.phase = Math.max(s.phase, 1);
      s.flags = [1 / 3, 2 / 3];
      return s;
    },
    controls(s) { const full = s.meter >= 100; return [{ id: 'b', x: W - 74, y: H - 50, w: 70, h: 44, label: full ? '¡LANZAR!' : 'LANZAR', col: '#ff9a3c', glow: full }]; },
    fire(s, kind) {
      const T = s.truck, sp = (70 + s.D.d * 10) * s.mods.speed, dens = s.D.density * s.mods.density;
      const ang0 = Math.atan2(s.py - T.y, s.px - T.x);
      if (kind === 'aim') { const n = Math.round(3 * dens); for (let i = 0; i < n; i++) s.b.push({ x: T.x, y: T.y + 10, vx: Math.cos(ang0) * sp * (1 + i * 0.15), vy: Math.sin(ang0) * sp * (1 + i * 0.15), r: 4 }); }
      if (kind === 'spread') { const n = Math.round(7 * Math.sqrt(dens)) + s.phase * 2; for (let i = 0; i < n; i++) { const a = ang0 + (i - (n - 1) / 2) * 0.22; s.b.push({ x: T.x, y: T.y + 10, vx: Math.cos(a) * sp * 0.9, vy: Math.sin(a) * sp * 0.9, r: 3 }); } }
      if (kind === 'hose') s.hose = { t: 0, dur: 2.4, a: Math.PI * 0.15, dir: s.rng.chance(0.5) ? 1 : -1, emit: 0 };
      if (kind === 'rain') { const n = Math.round(4 * dens) + s.phase; for (let i = 0; i < n; i++) s.rocks.push({ x: s.rng.range(30, W - 30), y: s.rng.range(60, H - 30), t: -0.4 * i, warn: 1.1 }); s.rocks.push({ x: s.px, y: s.py, t: -0.2, warn: 1.1 }); }
      if (kind === 'wall') { const gap = s.rng.range(40, W - 40); for (let x = 10; x < W; x += 14) if (Math.abs(x - gap) > 26) s.b.push({ x, y: 24, vx: 0, vy: sp * 0.6, r: 4 }); }
    },
    update(s, dt) {
      const T = s.truck;
      s.pt += dt; s.scroll += dt * 30;
      // movimiento del jugador: arrastre relativo o flechas
      const kx = (held('left') ? -1 : 0) + (held('right') ? 1 : 0), ky = (held('up') ? -1 : 0) + (held('down') ? 1 : 0);
      let mx = IN.dragDX * 1.5 + kx * 150 * dt, my = IN.dragDY * 1.5 + ky * 150 * dt;
      if (IN.virt && IN.virt.drag) { mx += IN.virt.drag.dx; my += IN.virt.drag.dy; }
      s.px = L.clamp(s.px + mx, 12, W - 12); s.py = L.clamp(s.py + my, 70, H - 12);
      // camión
      if (T.stun > 0) T.stun -= dt; if (T.flash > 0) T.flash -= dt;
      if (T.stun <= 0) { T.x += T.vx * dt * (1 + s.phase * 0.3); if (T.x < 40 || T.x > W - 40) { T.vx *= -1; T.x = L.clamp(T.x, 40, W - 40); } }
      // fases
      if (s.phase < 2 && s.pt > PHASE_T[s.phase] * (s.opts.short ? 0.6 : 1)) { s.phase++; s.pt = 0; checkpoint(s, s.phase); s.b = []; if (s.phase === 2) { s.bossOn = true; s.bossMax = s.bossHp = 3 + Math.max(1, Math.round(s.D.bossHp * s.mods.bossHp)); } }
      if (s.phase === 2 && !s.bossOn) { s.bossOn = true; s.bossMax = s.bossHp = 3 + Math.max(1, Math.round(s.D.bossHp * s.mods.bossHp)); }
      s.progress = s.phase < 2 ? (s.phase + Math.min(1, s.pt / PHASE_T[s.phase])) / 3 : 1;
      const pats = [['aim', 'spread', 'aim', 'wall'], ['aim', 'hose', 'spread', 'rain', 'wall'], ['spread', 'hose', 'rain', 'aim', 'wall', 'spread']][s.phase];
      if (T.stun <= 0) { s.fireT -= dt; if (s.fireT <= 0) { this.fire(s, pats[s.patIdx++ % pats.length]); s.fireT = Math.max(0.7, (s.phase === 2 ? 1.7 : 2.2) - s.D.d * 0.1); } }
      if (s.hose) { const h = s.hose; h.t += dt; h.a += h.dir * dt * 0.9; h.emit -= dt; if (h.emit <= 0) { h.emit = 0.1; const a = Math.PI / 2 + Math.sin(h.t * 1.6) * 1.0 * h.dir; const sp = 120 * s.mods.speed; s.b.push({ x: T.x, y: T.y + 12, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3, hose: true }); } if (h.t > h.dur) s.hose = null; }
      for (const b of s.b) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - s.px, b.y - s.py) < b.r + 3) { b.dead = true; hurt(s); FX.burst(s.px, s.py, '#8c8aa6', 10, 60); } }
      s.b = s.b.filter((b) => !b.dead && b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10);
      for (const r of s.rocks) { r.t += dt; if (r.t > r.warn && !r.hit) { r.hit = true; GAME.shake = Math.max(GAME.shake, 0.15); FX.burst(r.x, r.y, '#a89a8a', 8, 60); if (Math.hypot(r.x - s.px, r.y - s.py) < 11) hurt(s); } }
      s.rocks = s.rocks.filter((r) => r.t < r.warn + 0.6);
      // latas y monedas
      s.canT -= dt; if (s.canT <= 0) { s.canT = s.phase === 2 ? s.rng.range(1.5, 2.3) : s.rng.range(2.2, 3.4); s.cans.push({ x: s.rng.range(30, W - 30), y: 20, heart: s.rng.chance(0.12) && s.hp < s.maxHp }); }
      s.coinT -= dt; if (s.coinT <= 0) { s.coinT = s.rng.range(0.6, 1.2); s.coinsL.push({ x: s.rng.range(20, W - 20), y: 20 }); }
      for (const c of s.cans) { c.y += 40 * dt; if (Math.hypot(c.x - s.px, c.y - s.py) < 12) { c.got = true; if (c.heart) { heal(s); FX.text(c.x, c.y - 10, '+CORAZÓN', PAL.red); } else { s.meter = Math.min(100, s.meter + 50); AU.sfx('gem'); FX.text(c.x, c.y - 10, '+PINTURA', PAL.orange); } } }
      for (const c of s.coinsL) { c.y += 50 * dt; if (Math.hypot(c.x - s.px, c.y - s.py) < 10) { c.got = true; addCoin(s, 1, c.x, c.y); } }
      s.cans = s.cans.filter((c) => !c.got && c.y < H + 10); s.coinsL = s.coinsL.filter((c) => !c.got && c.y < H + 10);
      // lanzar globo de color
      if (hit('b') && s.meter >= 100) { s.meter = 0; s.balloons.push({ x: s.px, y: s.py, t: 0 }); AU.sfx('throw'); }
      for (const b of s.balloons) {
        b.t += dt; const dx = T.x - b.x, dy = T.y - b.y, d = Math.hypot(dx, dy);
        b.x += dx / d * 260 * dt; b.y += dy / d * 260 * dt;
        if (d < 14) {
          b.dead = true; T.flash = 1; T.stun = 2.2; s.b = s.b.filter(() => false); s.hose = null; AU.sfx('rainbow'); FX.burst(T.x, T.y, '#ff9a3c', 30, 120); FX.burst(T.x, T.y, '#3ee08f', 20, 100); GAME.shake = 0.3; s.score += 800;
          if (s.bossOn) { s.bossHp--; if (s.bossHp <= 0) { s.done = { win: true }; FX.burst(T.x, T.y, '#ffd23f', 50, 160); } }
        }
      }
      s.balloons = s.balloons.filter((b) => !b.dead);
      s.score += dt * 10;
    },
    auto(s) {
      let fx = (W / 2 - s.px) * 0.02, fy = (H - 45 - s.py) * 0.03;
      for (const b of s.b) { const bx = b.x + b.vx * 0.12, by = b.y + b.vy * 0.12; const dx = s.px - bx, dy = s.py - by, d = Math.hypot(dx, dy) || 1; if (d < 50) { const k = (50 - d) / 50; fx += dx / d * k * 9; fy += dy / d * k * 9; } }
      for (const r of s.rocks) if (!r.hit) { const dx = s.px - r.x, dy = s.py - r.y, d = Math.hypot(dx, dy) || 1; if (d < 20) { fx += dx / d * 4; fy += dy / d * 4; } }
      const can = s.cans[0]; if (can && can.y > 60) { fx += (can.x - s.px) * 0.04; fy += (can.y - s.py) * 0.04; }
      const m = Math.hypot(fx, fy); const sp = 3.2; if (m > sp) { fx = fx / m * sp; fy = fy / m * sp; }
      return { drag: { dx: fx, dy: fy }, hit: { b: s.meter >= 100 } };
    },
    backdrop(t, scroll) {
      scroll = scroll || t * 30;
      rect(0, 0, W, H, '#4a4462');
      // vereda, calle y escombros (vista desde arriba)
      rect(0, 0, 18, H, '#7a6a8a'); rect(W - 18, 0, 18, H, '#7a6a8a');
      for (let y = -(scroll % 24) - 24; y < H; y += 24) { rect(W / 2 - 1, y, 2, 12, '#ffd23f'); rect(0, y, 18, 1, '#5a4a6a'); rect(W - 18, y, 18, 1, '#5a4a6a'); }
      for (let i = 0; i < 26; i++) { const x = 24 + ((i * 97) % (W - 48)), y = ((i * 61 + scroll) % (H + 20)) - 10; rect(x, y, 3 + i % 4, 2 + i % 3, i % 2 ? '#6a6480' : '#3a3450'); }
      for (let i = 0; i < 6; i++) { const y = ((i * 71 + scroll) % (H + 40)) - 20; rect(i % 2 ? W - 16 : 2, y, 14, 14, '#2a8a5a'); rect(i % 2 ? W - 14 : 4, y + 2, 10, 10, '#3ee08f'); }
      // charcos de color que dejan las latas
      g.globalAlpha = 0.25; for (let i = 0; i < 5; i++) { const y = ((i * 89 + scroll) % (H + 40)) - 20; rect(40 + (i * 131) % (W - 80), y, 18, 6, ['#ff6f91', '#3ee08f', '#6fd3ff', '#ffd23f', '#b36bff'][i]); } g.globalAlpha = 1;
    },
    draw(s) {
      const t = s.t, T = s.truck;
      this.backdrop(t, s.scroll);
      for (const r of s.rocks) { if (!r.hit) { const k = Math.min(1, Math.max(0, r.t) / r.warn); rect(r.x - 8 * k, r.y - 4 * k, 16 * k, 8 * k, 'rgba(20,12,40,0.5)'); if (r.t > r.warn - 0.3) { rect(r.x - 5, r.y - 6 - (r.warn - r.t) * 200, 10, 8, '#a89a8a'); } } else rect(r.x - 6, r.y - 3, 12, 6, '#a89a8a'); }
      for (const c of s.cans) { if (c.heart) { g.drawImage(ART.heart(true), Math.round(c.x - 3), Math.round(c.y - 3)); continue; } rect(c.x - 4, c.y - 5, 8, 10, '#e8e0d0'); rect(c.x - 4, c.y - 2, 8, 4, ['#ff6f91', '#3ee08f', '#ffd23f'][Math.floor(c.x) % 3]); rect(c.x - 4, c.y - 6, 8, 1, '#8c8aa6'); }
      for (const c of s.coinsL) g.drawImage(ART.coin(Math.floor(t * 10)), Math.round(c.x - 4), Math.round(c.y - 4));
      // camión desde arriba
      const tx = Math.round(T.x), ty = Math.round(T.y);
      const body = T.flash > 0 && Math.floor(t * 12) % 2 ? '#ff9a3c' : '#6a6880';
      rect(tx - 22, ty - 26, 44, 44, '#24223a'); rect(tx - 20, ty - 24, 40, 30, body); rect(tx - 18, ty + 6, 36, 10, '#8c8aa6');
      rect(tx - 14, ty + 8, 28, 4, '#24223a');
      rect(tx - 4, ty + 14, 8, 8, '#4b4866'); rect(tx - 2, ty + 20, 4, 4, '#140c28');
      for (let k = -1; k <= 1; k += 2) { rect(tx + k * 24 - 3, ty - 20, 6, 10, '#140c28'); rect(tx + k * 24 - 3, ty + 4, 6, 10, '#140c28'); }
      if (s.bossOn) { const hp = s.bossHp / s.bossMax; for (let i = 0; i < 6; i++) if (i / 6 > hp) rect(tx - 18 + i * 6, ty - 20 + (i % 2) * 8, 5, 5, ['#ff6f91', '#3ee08f', '#6fd3ff', '#ffd23f', '#b36bff', '#ff9a3c'][i]); }
      if (T.stun > 0) text('¡MAREADO!', tx, ty - 34, PAL.gold, 1, 'c');
      for (const b of s.b) { rect(b.x - b.r, b.y - b.r + 1, b.r * 2, b.r * 2 - 2, '#5a5878'); rect(b.x - b.r + 1, b.y - b.r, b.r * 2 - 2, b.r * 2, '#8c8aa6'); rect(b.x - 1, b.y - 1, 1, 1, '#d8dcf0'); }
      for (const b of s.balloons) { const c = ['#ff6f91', '#3ee08f', '#6fd3ff', '#ffd23f'][Math.floor(t * 12) % 4]; rect(b.x - 4, b.y - 5, 8, 10, c); rect(b.x - 1, b.y + 5, 2, 3, '#fff7ea'); }
      // jugador (vista desde arriba: usamos el sprite de frente)
      const sp = ART.char(SAVE.sel.char, SAVE.sel.fit[SAVE.sel.char] || 0, 'run', Math.floor(t * 10));
      if (!(s.inv > 0 && Math.floor(t * 16) % 2)) g.drawImage(sp, Math.round(s.px - 9), Math.round(s.py - 20));
      rect(s.px - 1, s.py - 1, 3, 3, '#fff7ea');
      // barra de pintura
      rect(6, 34, 62, 7, PAL.ink); const c = s.meter >= 100 ? (Math.floor(t * 8) % 2 ? PAL.orange : PAL.gold) : PAL.orange; rect(7, 35, 60 * s.meter / 100, 5, c); text('PINTURA', 6, 43, PAL.white);
      if (s.t < 4) text('ARRASTRÁ EL DEDO PARA MOVERTE', W / 2, 96, PAL.gold, 1, 'c');
      FX.draw();
    },
  };
  MODES.dodge = M;
})();
