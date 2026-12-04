/* MUNDO 2 — Garganta Esmeralda: lianas con física de péndulo sobre las cascadas. */
'use strict';
function pixLine(x0, y0, x1, y1, col) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  g.fillStyle = col; let n = 0;
  while (n++ < 2000) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
(function () {
  const GRAV = 600, GRAB = 80, WATER = 196;
  function build(s) {
    const r = s.rng, d = s.D.d;
    s.anchors = []; s.ledges = []; s.items = []; s.drones = []; s.secX = [];
    let x = 0;
    s.ledges.push({ x: -200, w: 290, top: 140, cp: 0 });
    x = 150;
    const nsec = s.opts.short ? 1 : 3;
    for (let sec = 0; sec <= nsec; sec++) {
      const boss = sec === nsec;
      const n = boss ? (s.opts.short ? 7 : 12) : (s.opts.short ? 6 : 8 + sec * 2);
      if (sec > 0) { s.ledges.push({ x: x - 10, w: 70, top: 138, cp: sec }); s.secX.push(x); x += 120; }
      if (boss) s.bossX = x - 120;
      for (let i = 0; i < n; i++) {
        const y = r.range(42, 82);
        const a = { x, y, amp: 0, spd: 0, ph: r.range(0, 6) };
        if (sec >= 1 && r.chance(0.35 + sec * 0.15)) { a.amp = r.range(8, 16 + d * 2); a.spd = r.range(1.2, 2 + d * 0.2); }
        s.anchors.push(a);
        // monedas en arco hacia el próximo aro
        const nx = x + 88 + sec * 6 + Math.min(30, d * 4);
        for (let k = 1; k <= 3; k++) s.items.push({ kind: 'coin', x: x + (nx - x) * k / 4, y: y + 55 - Math.sin(k / 4 * Math.PI) * 30 });
        if (r.chance(0.18)) s.items.push({ kind: 'gem', x: x + (nx - x) / 2, y: y - 6 });
        if ((sec >= 2 || boss) && r.chance(0.3 * s.D.density * s.mods.density)) s.drones.push({ x: x + (nx - x) / 2, y0: y + 40, y: y + 40, amp: 30, spd: 1.5 + d * 0.2, ph: r.range(0, 6), hit: 0 });
        x = nx + r.range(-8, 12);
      }
    }
    s.endX = x + 20;
    s.ledges.push({ x: s.endX - 10, w: 160, top: 132, cp: 99, goal: true });
    s.flags = s.secX.map((v) => v / s.endX);
  }
  const M = {
    id: 'swing', song: 'swing',
    init(opts) {
      const s = baseState(opts, 4);
      build(s);
      const L0 = s.ledges.find((l) => l.cp === s.checkpoint) || s.ledges[0];
      s.p = { x: L0.x + 30 + (L0.cp === 0 ? 180 : 0), y: L0.top, vx: 0, vy: 0, st: 'ledge', a: null, len: 0, th: 0, om: 0, wait: 0.3 };
      s.cam = s.p.x - 120;
      s.claw = s.checkpoint > 3 || (s.opts.short && s.checkpoint >= 1) ? null : null;
      s.bossName = L.WORLDS[1].boss;
      s.stats.jumps = 0;
      return s;
    },
    controls(s) { return [{ id: 'a', x: 0, y: 16, w: W, h: H - 16, label: '', hidden: true }]; },
    anchorPos(a, t) { return { x: a.x, y: a.y + Math.sin(t * a.spd + a.ph) * a.amp }; },
    respawn(s) {
      const Lg = s.ledges.filter((l) => l.cp <= s.checkpoint && !l.goal).pop();
      s.p = { x: Lg.x + 30 + (Lg.cp === 0 ? 180 : 0), y: Lg.top, vx: 0, vy: 0, st: 'ledge', a: null, len: 0, th: 0, om: 0, wait: 0.5 };
      if (s.claw) s.claw.x = Math.min(s.claw.x, s.p.x - 320);
    },
    update(s, dt) {
      const p = s.p, t = s.t;
      const press = held('a') || hit('a');
      if (p.st === 'ledge') {
        p.wait -= dt; p.vx = 0; p.vy = 0;
        if (hit('a') && p.wait <= 0) { p.st = 'air'; p.vx = 150; p.vy = -230; AU.sfx('jump'); s.stats.jumps++; p.grabLock = 0.12; }
      } else if (p.st === 'air') {
        p.vy += GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.grabLock > 0) p.grabLock -= dt;
        if (press && p.grabLock <= 0) {
          let best = null, bd = GRAB;
          for (const a of s.anchors) { const ap = this.anchorPos(a, t); if (ap.x < p.x - 30) continue; const dd = Math.hypot(ap.x - p.x, ap.y - (p.y - 14)); if (dd < bd) { bd = dd; best = a; } }
          if (best) {
            const ap = this.anchorPos(best, t);
            p.st = 'swing'; p.a = best; p.len = L.clamp(bd, 34, 70);
            const dx = p.x - ap.x, dy = (p.y - 14) - ap.y;
            p.th = Math.atan2(dx, dy);
            p.om = (p.vx * Math.cos(p.th) - p.vy * Math.sin(p.th)) / p.len;
            AU.sfx('whoosh');
          }
        }
        // aterrizar en salientes
        for (const l of s.ledges) if (p.vy > 0 && p.x > l.x && p.x < l.x + l.w && p.y >= l.top && p.y - p.vy * dt <= l.top + 2) {
          p.y = l.top; p.st = 'ledge'; p.wait = 0.15; p.vx = 0;
          if (l.cp > s.checkpoint && !l.goal) { checkpoint(s, l.cp); heal(s); }
          if (l.goal) { s.done = { win: true }; FX.burst(p.x - s.cam, p.y - 20, '#3ee08f', 40, 140); }
        }
        if (p.y > WATER) { AU.sfx('splash'); FX.burst(p.x - s.cam, WATER, '#9af0ff', 20, 90); hurt(s); if (!s.done) this.respawn(s); }
      } else if (p.st === 'swing') {
        const ap = this.anchorPos(p.a, t);
        const acc = -(GRAV / p.len) * Math.sin(p.th);
        p.om += acc * dt;
        if (press) p.om += Math.sign(p.om || 1) * 2.6 * dt * (Math.cos(p.th) > 0 ? 1 : 0);
        p.om = L.clamp(p.om, -7, 7);
        p.th += p.om * dt;
        if (p.th > 1.5) { p.th = 1.5; p.om = -Math.abs(p.om) * 0.5; } if (p.th < -1.5) { p.th = -1.5; p.om = Math.abs(p.om) * 0.5; }
        p.x = ap.x + Math.sin(p.th) * p.len; p.y = ap.y + Math.cos(p.th) * p.len + 14;
        if (!press) {
          p.st = 'air';
          p.vx = Math.cos(p.th) * p.om * p.len * 1.12; p.vy = -Math.sin(p.th) * p.om * p.len * 1.12 - 40;
          p.grabLock = 0.18; s.stats.jumps++; AU.sfx('jump');
        }
      }
      // objetos
      for (const it of s.items) if (!it.got && Math.abs(it.x - p.x) < 9 && Math.abs(it.y - (p.y - 12)) < 12) { it.got = true; if (it.kind === 'coin') addCoin(s, 1, it.x - s.cam, it.y); else addGem(s, it.x - s.cam, it.y, '#3ee08f'); }
      for (const dr of s.drones) {
        dr.y = dr.y0 + Math.sin(t * dr.spd + dr.ph) * dr.amp;
        if (Math.abs(dr.x - p.x) < 10 && Math.abs(dr.y - (p.y - 12)) < 12 && s.inv <= 0) { if (hurt(s)) { dr.hit = 1; FX.burst(dr.x - s.cam, dr.y, '#8c8aa6', 12, 80); } }
      }
      for (const l of s.ledges) if (l.cp > s.checkpoint && !l.goal && p.x > l.x + l.w / 2) { checkpoint(s, l.cp); heal(s); }
      // jefe: la Grúa Gris persigue
      if (!s.bossOn && p.x > s.bossX) { s.bossOn = true; s.claw = { x: p.x - 260 }; s.bossMax = s.endX - s.bossX; }
      if (s.claw) {
        const sp = (40 + s.D.d * 8) * s.mods.speed;
        s.claw.x += sp * dt;
        if (s.claw.x < p.x - 300) s.claw.x = p.x - 300;
        s.bossHp = Math.max(0, s.endX - p.x);
        if (s.claw.x > p.x - 14) { hurt(s); s.claw.x = p.x - 220; FX.text(p.x - s.cam, p.y - 30, '¡AY!', PAL.red); }
      }
      s.progress = L.clamp(p.x / s.endX, 0, 1);
      s.cam += ((p.x - W * 0.35) - s.cam) * Math.min(1, dt * 4);
      s.score += Math.max(0, p.vx) * dt * 0.05;
    },
    auto(s) {
      const p = s.p, t = s.t;
      if (p.st === 'ledge') return { hit: { a: p.wait <= 0 } };
      let next = null;
      for (const a of s.anchors) { const ap = this.anchorPos(a, t); if (ap.x > p.x + 10) { next = ap; break; } }
      if (p.st === 'air') {
        if (!next) return { held: {} };
        const dd = Math.hypot(next.x - p.x, next.y - (p.y - 14));
        return { held: { a: dd < GRAB - 4 && p.grabLock <= 0 } };
      }
      // columpio: soltar adelante con buena velocidad
      const ahead = next ? next.x - p.x : 999;
      const goal = s.ledges.find((l) => l.x + 20 > p.x && l.x < p.x + 160);
      const want = goal && (!next || goal.x < next.x) ? 0.55 : ahead > 110 ? 0.75 : 0.6;
      const release = p.om > 3.2 && p.th > want && p.th < want + 0.4;
      return { held: { a: !release } };
    },
    backdrop(t, cam) {
      cam = cam || t * 20;
      ART.sky(['#1c2a6a', '#3a5aa0', '#7ab0d8', '#c8e8f0'], 'swing', 140);
      rect(0, 140, W, H - 140, '#1d4a5a');
      ART.tile(ART.ridge(480, 110, 51, '#2a5a6a', '#4a8a8a', 1.2, 0.5), cam * 0.15, 40);
      ART.tile(ART.ridge(420, 140, 52, '#1d4a4a', '#3ee08f', 1.5, 0.45), cam * 0.3, 60);
      // cascadas
      for (let i = 0; i < 4; i++) {
        const fx = Math.round(((i * 137 - cam * 0.3) % (W + 60) + W + 60) % (W + 60)) - 30;
        const top = 70 + (i * 23) % 30;
        for (let y = top; y < WATER; y++) { const sh = (y + Math.floor(t * 60)) % 6; rect(fx, y, 14, 1, sh < 2 ? '#e8faff' : sh < 4 ? '#9ad8ff' : '#6ab8e8'); }
        for (let k = 0; k < 4; k++) rect(fx - 4 + ((k * 7 + Math.floor(t * 12)) % 22), WATER - 4 - ((k * 5 + Math.floor(t * 9)) % 8), 3, 3, '#e8faff');
      }
      // río
      ART.seaBand(WATER, H - WATER, t * 2, '#1d6a8a', '#3ea0c0', '#e8faff');
    },
    draw(s) {
      const t = s.t, cam = s.cam, p = s.p;
      this.backdrop(t, cam);
      // salientes
      for (const l of s.ledges) {
        const x = Math.round(l.x - cam); if (x > W || x + l.w < 0) continue;
        rect(x, l.top, l.w, H - l.top, '#3a2a4a'); rect(x, l.top, l.w, 4, '#3ee08f'); rect(x, l.top + 4, l.w, 2, '#1d8a5a');
        for (let yy = l.top + 10; yy < H; yy += 9) rect(x + ((yy * 7) % Math.max(1, l.w - 8)), yy, 6, 2, '#4a3a5a');
        if (l.cp > 0 && !l.goal) g.drawImage(ART.flag(Math.floor(t * 6), s.checkpoint >= l.cp ? '#3ee08f' : '#8c8aa6'), x + l.w / 2 - 6, l.top - 22);
        if (l.goal) { g.drawImage(ART.prisma('#3ee08f', Math.floor(t * 8)), x + 70, l.top - 28 + Math.round(Math.sin(t * 3) * 2)); ART.sparkle(x + 77, l.top - 32, Math.floor(t * 8), '#fff7ea'); }
      }
      // aros y lianas
      for (const a of s.anchors) {
        const ap = this.anchorPos(a, t), x = Math.round(ap.x - cam);
        if (x < -20 || x > W + 20) continue;
        pixLine(x, 16, x, ap.y - 5, '#1d8a5a'); rect(x - 2, 16, 5, 3, '#2a5a2a');
        const near = p.st !== 'swing' && Math.hypot(ap.x - p.x, ap.y - (p.y - 14)) < GRAB && ap.x > p.x - 30;
        const c = near ? '#ffd23f' : '#c8a060';
        rect(x - 4, ap.y - 4, 9, 2, c); rect(x - 4, ap.y + 3, 9, 2, c); rect(x - 5, ap.y - 3, 2, 7, c); rect(x + 4, ap.y - 3, 2, 7, c);
        if (near) ART.sparkle(x + 6, ap.y - 6, Math.floor(t * 8));
      }
      for (const it of s.items) if (!it.got) { const x = it.x - cam; if (x < -10 || x > W + 10) continue; const img = it.kind === 'coin' ? ART.coin(Math.floor(t * 10)) : ART.gem('#3ee08f', Math.floor(t * 6)); g.drawImage(img, Math.round(x - 4), Math.round(it.y - 4 + Math.sin(t * 3 + it.x) * 1)); }
      for (const dr of s.drones) { const x = Math.round(dr.x - cam); if (x < -20 || x > W + 20) continue; const fl = Math.floor(t * 10) % 2; rect(x - 6, dr.y - 3, 12, 6, '#4b4866'); rect(x - 5, dr.y - 2, 10, 4, '#8c8aa6'); rect(x + 1, dr.y - 1, 2, 2, '#ff3b5c'); rect(x - 9, dr.y - 5 + fl * 2, 4, 2, '#d8dcf0'); rect(x + 6, dr.y - 5 + fl * 2, 4, 2, '#d8dcf0'); }
      // cuerda y personaje
      const px = Math.round(p.x - cam), py = Math.round(p.y);
      if (p.st === 'swing') { const ap = this.anchorPos(p.a, t); pixLine(ap.x - cam, ap.y, px, py - 18, '#e8d0a0'); }
      const pose = p.st === 'swing' ? 'swing' : p.st === 'air' ? 'jump' : 'stand';
      const sp = ART.char(SAVE.sel.char, SAVE.sel.fit[SAVE.sel.char] || 0, pose, Math.floor(t * 8));
      if (!(s.inv > 0 && Math.floor(t * 16) % 2)) g.drawImage(sp, px - 9, py - 25);
      if (p.st === 'ledge' && Math.floor(t * 3) % 2) text('TOCÁ PARA SALTAR', px, py - 40, PAL.gold, 1, 'c');
      // grúa
      if (s.claw) {
        const cx = Math.round(s.claw.x - cam);
        rect(cx - 2, 16, 4, 70, '#4b4866');
        rect(cx - 14, 84, 28, 10, '#6a6880'); rect(cx - 12, 86, 6, 4, '#ff3b5c'); rect(cx + 6, 86, 6, 4, '#ff3b5c');
        const op = Math.round(Math.sin(t * 6) * 3);
        rect(cx - 16 - op, 94, 5, 22, '#8c8aa6'); rect(cx + 11 + op, 94, 5, 22, '#8c8aa6'); rect(cx - 16 - op, 112, 9, 4, '#8c8aa6'); rect(cx + 7 + op, 112, 9, 4, '#8c8aa6');
        if (cx < 0) text('< ¡LA GRÚA!', 6, 40, PAL.red);
      }
      FX.draw();
    },
  };
  MODES.swing = M;
})();
