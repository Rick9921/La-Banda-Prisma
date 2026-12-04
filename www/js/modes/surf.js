/* MUNDO 7 — Bahía del Ocaso: surf en dupla con equilibrio, trucos y el dirigible del Barón. */
'use strict';
(function () {
  const SEA = 150;
  function waveY(x, t, amp) { return SEA - (Math.sin(x * 0.012 - t * 1.2) * 18 + Math.sin(x * 0.031 + t * 0.7) * 7) * amp; }
  const M = {
    id: 'surf', song: 'surf',
    init(opts) {
      const s = baseState(opts, 4);
      s.x = 0; s.speed = 120; s.y = SEA; s.vy = 0; s.air = false; s.rot = 0; s.lean = 0; s.bal = 0;
      s.amp = 1; s.meter = 0; s.obs = []; s.items = []; s.secLen = opts.short ? 1800 : 3000;
      s.sec = opts.short ? Math.max(1, s.checkpoint) : s.checkpoint; s.x = s.sec * s.secLen;
      s.flags = [1 / 3, 2 / 3];
      s.nextObs = s.x + 300; s.ship = null; s.rain = []; s.bossName = L.WORLDS[6].boss; s.stats.tricks = 0; s.lulaCall = 6; s.call = 0;
      s.spinCount = 0;
      return s;
    },
    controls() { const bw = Math.round(W * 0.17); return [{ id: 'left', x: 0, y: H - 40, w: bw, h: 40, label: '<' }, { id: 'right', x: bw + 4, y: H - 40, w: bw, h: 40, label: '>' }, { id: 'a', x: W - bw * 1.6, y: H - 40, w: bw * 1.6, h: 40, label: 'SALTAR', col: '#5fe3ff' }]; },
    slope(s, x) { return Math.atan2(waveY(x + 4, s.t, s.amp) - waveY(x - 4, s.t, s.amp), 8); },
    update(s, dt) {
      const r = s.rng;
      s.amp = 1 + s.sec * 0.25 + (s.bossOn ? 0.3 : 0);
      s.speed = (120 + s.sec * 20 + s.D.d * 10) * s.mods.speed;
      s.x += s.speed * dt;
      const wy = waveY(s.x, s.t, s.amp), sl = this.slope(s, s.x);
      const steer = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
      if (!s.air) {
        s.lean += steer * dt * 2.2;
        s.lean += (sl - s.lean) * dt * 1.1; // la ola empuja un poco
        const err = s.lean - sl;
        s.bal += (Math.abs(err) > 0.28 ? Math.abs(err) * dt * 2.4 : -dt * 0.8);
        s.bal = L.clamp(s.bal, 0, 1.2);
        if (s.bal >= 1) { this.wipe(s); }
        s.y = wy;
        if (hit('a')) { s.air = true; s.vy = -260 - Math.max(0, -sl) * 140; s.rot = s.lean; s.spin = 0; AU.sfx('jump'); }
      } else {
        s.vy += 520 * dt; s.y += s.vy * dt;
        if (held('a')) { s.rot += dt * 11; s.spin += dt * 11; }
        else s.rot += Math.atan2(Math.sin(sl - s.rot), Math.cos(sl - s.rot)) * dt * 4;
        if (s.y >= wy && s.vy > 0) {
          s.air = false; s.y = wy;
          const spins = Math.floor((s.spin + 0.6) / (Math.PI * 2));
          const landErr = Math.abs(Math.atan2(Math.sin(s.rot - sl), Math.cos(s.rot - sl)));
          if (landErr > 0.9) this.wipe(s);
          else {
            s.lean = sl;
            if (spins > 0) {
              const combo = s.call > 0 ? 2 : 1;
              s.stats.tricks += spins; s.meter += 34 * spins * combo; s.score += 300 * spins * combo;
              AU.sfx('gem'); FX.text(W * 0.35, s.y - 40, (spins > 1 ? 'GIRO X' + spins : '¡GIRO!') + (combo > 1 ? ' ¡DUPLA!' : ''), combo > 1 ? PAL.pink : PAL.gold);
              if (combo > 1) s.call = 0;
            } else FX.text(W * 0.35, s.y - 30, 'BIEN', PAL.white);
          }
        }
      }
      // Lula pide trucos en dupla
      s.lulaCall -= dt; if (s.lulaCall <= 0) { s.lulaCall = r.range(7, 11); s.call = 2.5; FX.text(W * 0.2, 70, '¡AHORA, JUNTOS!', PAL.pink); }
      if (s.call > 0) s.call -= dt;
      // obstáculos y objetos
      if (s.x > s.nextObs) {
        const ox = s.x + W;
        const k = r.next();
        if (k < 0.45 * s.D.density * s.mods.density) s.obs.push({ kind: r.chance(0.5) ? 'buoy' : 'rock', x: ox });
        else if (k < 0.8) for (let i = 0; i < 4; i++) s.items.push({ kind: 'coin', x: ox + i * 16, h: 30 + Math.sin(i / 3 * Math.PI) * 26 });
        else s.items.push({ kind: 'gem', x: ox, h: 70 });
        s.nextObs = s.x + r.range(160, 260) / Math.sqrt(s.D.density);
      }
      const px = s.x;
      for (const o of s.obs) if (!o.hit && Math.abs(o.x - px) < 9 && s.y > waveY(o.x, s.t, s.amp) - 12) { o.hit = true; if (hurt(s)) FX.burst(W * 0.35, s.y - 10, '#e8faff', 14, 80); }
      for (const it of s.items) if (!it.got && Math.abs(it.x - px) < 10 && Math.abs((waveY(it.x, s.t, s.amp) - it.h) - (s.y - 12)) < 14) { it.got = true; if (it.kind === 'coin') addCoin(s, 1, W * 0.35, s.y - 12); else addGem(s, W * 0.35, s.y - 12, '#ffd23f'); }
      s.obs = s.obs.filter((o) => o.x > s.x - 100); s.items = s.items.filter((o) => o.x > s.x - 100);
      // secciones
      const sec = Math.floor(s.x / s.secLen);
      if (sec > s.sec && sec <= 2) { s.sec = sec; checkpoint(s, sec); }
      if (s.sec >= 2 && !s.bossOn && s.x > s.secLen * 2 + 200) { s.bossOn = true; s.bossMax = s.bossHp = 3 * Math.max(1, Math.round(s.D.bossHp * s.mods.bossHp)); s.ship = { x: W * 0.7, y: 40, t: 0, drop: 2, flash: 0 }; }
      if (s.ship) {
        const sh = s.ship; sh.t += dt; if (sh.flash > 0) sh.flash -= dt;
        sh.x = W * 0.62 + Math.sin(sh.t * 0.7) * W * 0.25;
        sh.drop -= dt;
        if (sh.drop <= 0) { sh.drop = Math.max(0.9, 2.2 - s.D.d * 0.15); s.rain.push({ x: s.x - W * 0.35 + sh.x, y: sh.y + 14, vy: 40 }); }
        for (const a of s.rain) { a.vy += 200 * dt; a.y += a.vy * dt; if (!a.hit && Math.abs(a.x - px) < 10 && Math.abs(a.y - (s.y - 12)) < 12) { a.hit = true; hurt(s); } if (a.y > waveY(a.x, s.t, s.amp)) a.hit = true; }
        s.rain = s.rain.filter((a) => !a.hit);
      }
      if (s.meter >= 100) {
        s.meter = 0;
        if (s.ship) { s.ship.flash = 1; s.bossHp--; AU.sfx('rainbow'); GAME.shake = 0.4; FX.burst(s.ship.x, s.ship.y, '#ffd23f', 30, 120); s.score += 1500; s.rainbow = 0.8; if (s.bossHp <= 0) s.done = { win: true }; }
        else { AU.sfx('rainbow'); s.score += 500; s.rainbow = 0.6; heal(s); }
      }
      if (s.rainbow > 0) s.rainbow -= dt;
      s.progress = L.clamp(s.x / (s.secLen * 3), 0, 1);
      s.score += s.speed * dt * 0.02;
    },
    wipe(s) { AU.sfx('splash'); FX.burst(W * 0.35, s.y, '#e8faff', 20, 100); hurt(s); s.bal = 0; s.air = false; s.lean = this.slope(s, s.x); s.rot = s.lean; },
    auto(s) {
      const sl = this.slope(s, s.x);
      if (!s.air) {
        const obs = s.obs.find((o) => !o.hit && o.x - s.x > 0 && o.x - s.x < 60);
        const wantJump = obs || (s.bal < 0.3 && Math.random() < 0.03);
        return { held: { left: s.lean > sl + 0.05, right: s.lean < sl - 0.05 }, hit: { a: !!wantJump } };
      }
      // en el aire: girar mientras haya tiempo y caer alineado
      const tLand = (-s.vy + Math.sqrt(Math.max(0, s.vy * s.vy + 2 * 520 * Math.max(0, waveY(s.x, s.t, s.amp) - s.y)))) / 520;
      const need = Math.PI * 2 - (s.spin % (Math.PI * 2));
      return { held: { a: tLand > need / 11 + 0.1 } };
    },
    backdrop(t) {
      ART.sky(['#3a1458', '#8a2a7a', '#ff5f8a', '#ff9a5a', '#ffd27a'], 'surf', SEA - 20);
      ART.sun(W * 0.5, SEA - 28, 30, '#fff3a0', '#ff6f5a');
      ART.cloud(Math.round(((t * 6) % (W + 80))) - 60, 30, 2, '#ffb3c8');
      ART.tile(ART.ridge(500, 50, 81, '#4a1c5a', '#7a3a8a', 1, 0.6), t * 5, SEA - 55);
      ART.tile(ART.city(500, 30, 82, '#3a1c4a', '#ffd88a'), t * 8, SEA - 46);
      ART.seaBand(SEA - 20, H - SEA + 20, t, '#3a3aa0', '#6a7ae0', '#ffb3c8');
    },
    draw(s) {
      const t = s.t;
      this.backdrop(t);
      // ola principal en primer plano
      const ox = s.x - W * 0.35;
      for (let x = 0; x < W; x++) {
        const y = Math.round(waveY(ox + x, t, s.amp));
        rect(x, y, 1, H - y, '#2a6ac0'); rect(x, y + 6, 1, H - y, '#1d4a9a');
        rect(x, y, 1, 2, '#e8faff');
        if ((x + Math.floor(t * 30)) % 9 === 0) rect(x, y + 3, 1, 1, '#9ad8ff');
      }
      if (s.rainbow > 0 && s.ship) { const cols = ['#ff6f91', '#ff9a3c', '#ffd23f', '#3ee08f', '#6fd3ff', '#b36bff']; cols.forEach((c, i) => pixLine(W * 0.35, s.y - 20 + i, s.ship.x, s.ship.y + i, c)); }
      for (const o of s.obs) { const x = Math.round(o.x - ox), y = Math.round(waveY(o.x, t, s.amp)); if (o.hit) continue; if (o.kind === 'buoy') { rect(x - 5, y - 12, 10, 12, '#8c8aa6'); rect(x - 5, y - 8, 10, 3, '#4b4866'); rect(x - 1, y - 18, 2, 6, '#4b4866'); } else { rect(x - 8, y - 8, 16, 10, '#4a3a5a'); rect(x - 5, y - 12, 10, 4, '#5a4a6a'); } }
      for (const it of s.items) { const x = Math.round(it.x - ox), y = Math.round(waveY(it.x, t, s.amp) - it.h); const img = it.kind === 'coin' ? ART.coin(Math.floor(t * 10)) : ART.gem('#ffd23f', Math.floor(t * 6)); g.drawImage(img, x - 4, y - 4); }
      // Lula surfeando al lado
      const lx = W * 0.56, ly = waveY(ox + lx, t, s.amp);
      this.surfer('lula', lx, ly, this.slope(s, ox + lx), t, s.call > 0);
      // jugador
      if (!(s.inv > 0 && Math.floor(t * 16) % 2)) this.surfer(SAVE.sel.char, W * 0.35, s.y, s.air ? s.rot : s.lean, t, false);
      // dirigible
      if (s.ship) {
        const sh = s.ship, x = Math.round(sh.x), y = Math.round(sh.y + Math.sin(sh.t * 2) * 3);
        const c = sh.flash > 0 && Math.floor(t * 12) % 2 ? '#ffd23f' : '#6a6880';
        rect(x - 30, y - 10, 60, 20, '#24223a'); rect(x - 28, y - 8, 56, 16, c); rect(x - 32, y - 4, 4, 8, '#24223a'); rect(x + 28, y - 6, 8, 12, '#4b4866');
        rect(x - 10, y + 10, 20, 8, '#4b4866'); rect(x - 6, y + 12, 4, 3, '#ffd88a'); rect(x + 2, y + 12, 4, 3, '#ffd88a');
        g.drawImage(ART.char('baron', 0, 'stand', 0), x - 9, y - 6, 18, 26);
        for (const a of s.rain) { rect(a.x - ox - 3, a.y - 3, 6, 6, '#4b4866'); rect(a.x - ox - 1, a.y - 6, 2, 3, '#8c8aa6'); }
      }
      // equilibrio y barra de color
      rect(6, 34, 60, 6, PAL.ink); rect(7, 35, 58 * Math.min(1, s.meter / 100), 4, ['#ff6f91', '#ffd23f', '#3ee08f', '#6fd3ff'][Math.floor(t * 8) % 4]); text('COLOR', 6, 42, PAL.white);
      const bx = W * 0.35 - 20, by = s.y - 44;
      if (!s.air && s.bal > 0.2) { rect(bx, by, 40, 4, PAL.ink); rect(bx + 1, by + 1, 38 * Math.min(1, s.bal), 2, s.bal > 0.7 ? PAL.red : PAL.gold); text('¡EQUILIBRIO!', W * 0.35, by - 9, s.bal > 0.7 ? PAL.red : PAL.gold, 1, 'c'); }
      if (s.t < 5) text('INCLINÁ LA TABLA COMO LA OLA', W / 2, 60, PAL.gold, 1, 'c');
      FX.draw();
    },
    surfer(id, x, y, ang, t, cheer) {
      g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang);
      rect(-12, -2, 24, 3, '#140c28'); rect(-11, -2, 22, 2, id === 'lula' ? '#ff7fb0' : '#ffd23f'); rect(-4, -2, 8, 1, '#fff7ea');
      g.drawImage(ART.char(id, SAVE.sel.fit[id] || 0, cheer ? 'wave' : 'surf', Math.floor(t * 4)), -9, -26);
      g.restore();
    },
  };
  MODES.surf = M;
})();
