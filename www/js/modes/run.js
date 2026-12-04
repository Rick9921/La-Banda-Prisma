/* MUNDO 3 — Pueblo Escarcha: carrera de escape lateral con saltos, deslizadas y un sabueso detrás. */
'use strict';
(function () {
  const GROUND = 176, GRAV = 900;
  function build(s) {
    const r = s.rng, dens = s.D.density * s.mods.density;
    s.obs = []; s.items = []; s.gaps = []; s.secX = [];
    const nsec = s.opts.short ? 1 : 3;
    let x = 400;
    for (let sec = 0; sec <= nsec; sec++) {
      const boss = sec === nsec;
      if (sec > 0) { s.secX.push(x); x += 260; }
      if (boss) s.bossX = x - 200;
      const end = x + (boss ? (s.opts.short ? 2200 : 3200) : (s.opts.short ? 2200 : 2600 + sec * 500));
      while (x < end) {
        const gapMin = Math.max(150, 260 - sec * 30 - s.D.d * 12) / Math.sqrt(dens);
        const kind = r.pick(sec === 0 ? ['snowman', 'snowman', 'sign', 'sled'] : ['snowman', 'sign', 'sled', 'gap', 'sign', 'double']);
        if (kind === 'gap') { const w = r.int(40, 58 + sec * 6); s.gaps.push({ x, w }); for (let k = 0; k < 4; k++) s.items.push({ kind: 'coin', x: x - 20 + k * (w + 40) / 3, y: GROUND - 40 - Math.sin(k / 3 * Math.PI) * 26 }); x += w; }
        else if (kind === 'double') { s.obs.push({ kind: 'snowman', x }); s.obs.push({ kind: 'sign', x: x + 210 }); x += 210; }
        else { s.obs.push({ kind, x }); if (r.chance(0.5)) for (let k = 0; k < 3; k++) s.items.push({ kind: 'coin', x: x - 18 + k * 18, y: kind === 'sign' ? GROUND - 12 : GROUND - 48 }); }
        if (r.chance(0.07)) s.items.push({ kind: 'cocoa', x: x + 70, y: GROUND - 30 });
        if (r.chance(0.08)) s.items.push({ kind: 'gem', x: x + 60, y: GROUND - 70 });
        if (boss && r.chance(0.5)) s.obs.push({ kind: 'ice', x: x + r.range(60, 120), y: -40, falling: false });
        x += r.range(gapMin, gapMin * 1.8);
      }
      if (boss) { const bx = s.bossX + 400; [0.25, 0.55, 0.85].forEach((f) => { const bxx = bx + (end - bx) * f; s.items.push({ kind: 'bell', x: bxx, y: GROUND - 56 }); s.obs = s.obs.filter((o) => o.kind === 'ice' || o.x < bxx - 110 || o.x > bxx + 70); s.gaps = s.gaps.filter((q) => q.x + q.w < bxx - 110 || q.x > bxx + 70); }); }
      x = end;
    }
    s.endX = x + 200;
    s.flags = s.secX.map((v) => v / s.endX);
  }
  const M = {
    id: 'run', song: 'run',
    init(opts) {
      const s = baseState(opts, 4);
      build(s);
      s.x = s.checkpoint > 0 ? s.secX[s.checkpoint - 1] + 40 : 60;
      s.y = GROUND; s.vy = 0; s.jumps = 0; s.slide = 0; s.onGround = true;
      s.cam = s.x - 110; s.speed = 0; s.chase = 70; s.bells = 0; s.bossName = L.WORLDS[2].boss; s.stats.jumps = 0; s.stun = 0;
      return s;
    },
    controls() { const bw = Math.round(W * 0.3); return [{ id: 'down', x: 0, y: H - 38, w: bw, h: 38, label: 'DESLIZAR' }, { id: 'a', x: W - bw, y: H - 38, w: bw, h: 38, label: 'SALTAR' }]; },
    overGap(s, x) { return s.gaps.some((gp) => x > gp.x + 4 && x < gp.x + gp.w - 4); },
    update(s, dt) {
      const base = (170 + Math.min(80, s.x / 120)) * s.D.speed * s.mods.speed;
      if (s.stun > 0) s.stun -= dt;
      s.speed += ((s.stun > 0 ? base * 0.45 : base) - s.speed) * Math.min(1, dt * 3);
      s.x += s.speed * dt;
      const jumpPress = hit('a') || hit('up') || IN.swipes.includes('u');
      if (jumpPress && s.jumps < 2) { s.vy = s.jumps ? -300 : -340; s.jumps++; s.onGround = false; s.slide = 0; AU.sfx('jump'); s.stats.jumps++; }
      if ((hit('down') || IN.swipes.includes('d')) && s.onGround) { s.slide = 0.6; AU.sfx('whoosh'); }
      if (held('down') && s.onGround && s.slide > 0 && s.slide < 0.2) s.slide = 0.2;
      if (s.slide > 0) s.slide -= dt;
      if (!s.onGround && (hit('down') || IN.swipes.includes('d'))) s.vy = 420;
      s.vy += GRAV * dt; s.y += s.vy * dt;
      if (s.y >= GROUND && !this.overGap(s, s.x)) { if (s.y - s.vy * dt <= GROUND + 4) { s.y = GROUND; s.vy = 0; s.jumps = 0; s.onGround = true; } }
      else s.onGround = false;
      if (s.y > H + 20) { AU.sfx('splash'); hurt(s); if (!s.done) { const gp = s.gaps.find((q) => q.x < s.x + 10 && q.x + q.w > s.x - 60); s.x = gp ? gp.x + gp.w + 10 : s.x + 60; s.y = GROUND - 60; s.vy = 0; s.chase = Math.max(30, s.chase - 20); } }
      // colisiones
      const sliding = s.slide > 0 && s.onGround;
      const top = sliding ? s.y - 10 : s.y - 22;
      for (const o of s.obs) {
        if (o.hit) continue;
        if (o.kind === 'ice') {
          if (!o.falling && o.x - s.x < 160) o.falling = true;
          if (o.falling && o.y < GROUND - 10) o.y += 260 * dt;
          if (Math.abs(o.x - s.x) < 10 && o.y > top - 10 && o.y - 10 < s.y) { o.hit = true; this.bump(s); }
          continue;
        }
        const w = o.kind === 'sled' ? 14 : 9;
        if (Math.abs(o.x - s.x) > w + 4) continue;
        if (o.kind === 'sign') { if (!sliding && s.y > GROUND - 32 && top < GROUND - 20) { o.hit = true; this.bump(s); } }
        else { const h = o.kind === 'sled' ? 12 : 22; if (s.y > GROUND - h) { o.hit = true; this.bump(s); } }
      }
      for (const it of s.items) if (!it.got && Math.abs(it.x - s.x) < (it.kind === 'bell' ? 15 : 10) && it.y > top - (it.kind === 'bell' ? 14 : 8) && it.y < s.y + 4) {
        it.got = true;
        if (it.kind === 'coin') addCoin(s, 1, it.x - s.cam, it.y);
        else if (it.kind === 'gem') addGem(s, it.x - s.cam, it.y, '#6fd3ff');
        else if (it.kind === 'cocoa') { heal(s); s.chase = Math.min(100, s.chase + 25); FX.text(it.x - s.cam, it.y - 10, '¡CHOCOLATE!', PAL.orange); }
        else if (it.kind === 'bell') { s.bells++; s.bossHp = 3 - s.bells; AU.sfx('flag'); FX.burst(it.x - s.cam, it.y, '#ffd23f', 20, 100); FX.text(it.x - s.cam, it.y - 12, 'CAMPANA ' + s.bells + '/3', PAL.gold); }
      }
      // perseguidor
      s.chase = Math.min(100, s.chase + dt * 3);
      if (s.chase <= 0) { hurt(s); s.chase = 55; FX.text(60, 120, '¡TE ALCANZÓ!', PAL.red); }
      for (let k = s.secX.length - 1; k >= 0; k--) if (s.x > s.secX[k]) { checkpoint(s, k + 1); break; }
      if (!s.bossOn && s.x > s.bossX) { s.bossOn = true; s.bossMax = 3; s.bossHp = 3; }
      if (s.x >= s.endX - 100) { if (s.bells >= 3 || !s.bossOn) s.done = { win: true }; else { s.done = null; s.x = s.bossX + 300; FX.text(W / 2, 80, '¡FALTAN CAMPANAS!', PAL.red); s.chase = Math.max(s.chase, 60); } }
      s.progress = L.clamp(s.x / s.endX, 0, 1);
      s.cam = s.x - 110;
      s.score += s.speed * dt * 0.05;
    },
    bump(s) { if (hurt(s)) { s.chase = Math.max(0, s.chase - 30); s.stun = 0.5; FX.burst(s.x - s.cam, s.y - 12, '#e8faff', 16, 90); } },
    auto(s) {
      const sliding = s.slide > 0;
      for (const o of s.obs) {
        if (o.hit) continue;
        const dx = o.x - s.x;
        if (dx < -4 || dx > 70) continue;
        if (o.kind === 'sign' && dx < 40) return { hit: { down: !sliding && s.onGround }, held: { down: true } };
        if ((o.kind === 'snowman' || o.kind === 'sled') && dx < 40 && dx > 16 && s.onGround) return { hit: { a: true } };
      }
      for (const it of s.items) { if (it.kind !== 'bell' || it.got) continue; const tt = (it.x - s.x) / Math.max(60, s.speed); if (tt > 0.04 && tt < 0.12 && s.onGround) return { hit: { a: true } }; }
      for (const gp of s.gaps) { const dx = gp.x - s.x; if (dx > 0 && dx < 26 && s.onGround) return { hit: { a: true } }; if (s.x > gp.x && s.x < gp.x + gp.w && s.jumps === 1 && s.vy > 0) return { hit: { a: true } }; }
      return {};
    },
    backdrop(t, cam) {
      cam = cam || t * 60;
      ART.sky(['#141c4a', '#2a3a7a', '#5a6ab0', '#a8b8e8'], 'run', 140);
      rect(0, 140, W, H - 140, '#c8d8f0');
      ART.tile(ART.ridge(480, 90, 61, '#8a9ad0', '#e8f0ff', 1, 0.5), cam * 0.1, 50);
      ART.tile(ART.city(500, 80, 62, '#3a3a6a', '#ffd88a'), cam * 0.3, 92);
      // casas con techo nevado
      const hx = ((-cam * 0.6) % 120 + 120) % 120;
      for (let x = -120 + hx; x < W + 120; x += 120) {
        rect(x, 120, 70, 56, '#6a3a4a'); rect(x - 4, 112, 78, 10, '#e8f0ff'); rect(x, 120, 70, 3, '#c8d8f0');
        rect(x + 10, 132, 12, 12, '#ffd88a'); rect(x + 46, 132, 12, 12, '#ffd88a'); rect(x + 30, 150, 12, 26, '#3a2030');
        rect(x + 75, 130, 3, 46, '#2a2440'); rect(x + 71, 126, 11, 6, '#ffd88a');
      }
      for (let i = 0; i < 40; i++) { const sx = ((i * 97 + t * (20 + i % 5 * 8)) % (W + 10)), sy = ((i * 53 + t * (30 + i % 3 * 10)) % H); rect(W - sx, sy, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#ffffff'); }
    },
    draw(s) {
      const t = s.t, cam = s.cam;
      this.backdrop(t, cam);
      // suelo con huecos
      const segs = [];
      let x0 = cam - 10;
      const gs = s.gaps.filter((gp) => gp.x + gp.w > cam - 10 && gp.x < cam + W + 10).sort((a, b) => a.x - b.x);
      for (const gp of gs) { segs.push([x0, gp.x]); x0 = gp.x + gp.w; }
      segs.push([x0, cam + W + 10]);
      for (const [a, b] of segs) if (b > a) {
        rect(a - cam, GROUND, b - a, H - GROUND, '#5a5a8a'); rect(a - cam, GROUND, b - a, 4, '#ffffff'); rect(a - cam, GROUND + 4, b - a, 2, '#c8d8f0');
        for (let xx = Math.ceil(a / 16) * 16; xx < b; xx += 16) rect(xx - cam, GROUND + 10 + (xx / 16 % 2) * 6, 8, 2, '#4a4a7a');
      }
      for (const gp of gs) { rect(gp.x - cam, GROUND + 20, gp.w, H, '#0a0a20'); }
      if (s.secX) s.secX.forEach((fx, k) => { const xx = fx - cam; if (xx > -20 && xx < W + 20) g.drawImage(ART.flag(Math.floor(t * 6), s.checkpoint > k ? '#6fd3ff' : '#8c8aa6'), xx, GROUND - 22); });
      // obstáculos
      for (const o of s.obs) {
        const x = Math.round(o.x - cam); if (x < -30 || x > W + 30) continue;
        if (o.kind === 'snowman') { const c = o.hit ? '#8c8aa6' : '#b8b8c8'; rect(x - 8, GROUND - 12, 16, 12, c); rect(x - 6, GROUND - 22, 12, 10, c); rect(x - 2, GROUND - 19, 2, 2, '#ff3b5c'); rect(x + 2, GROUND - 19, 2, 2, '#ff3b5c'); rect(x - 7, GROUND - 25, 14, 3, '#4b4866'); rect(x - 4, GROUND - 31, 8, 6, '#4b4866'); }
        else if (o.kind === 'sled') { rect(x - 14, GROUND - 12, 28, 8, '#7a4a2a'); rect(x - 14, GROUND - 4, 30, 2, '#8c8aa6'); rect(x + 14, GROUND - 8, 2, 4, '#8c8aa6'); }
        else if (o.kind === 'sign') { rect(x - 1, GROUND - 60, 2, 34, '#4b4866'); rect(x - 14, GROUND - 32, 28, 12, '#ff3b5c'); rect(x - 12, GROUND - 30, 24, 8, '#fff7ea'); rect(x - 8, GROUND - 27, 16, 2, '#ff3b5c'); rect(x - 16, GROUND - 62, 32, 3, '#4b4866'); }
        else if (o.kind === 'ice' && !o.hit) { const y = Math.round(o.y); if (o.falling) { rect(x - 6, y - 10, 12, 12, '#9ad8ff'); rect(x - 4, y - 8, 4, 4, '#e8faff'); } rect(x - 6, GROUND - 1, 12, 2, 'rgba(20,12,40,0.5)'); }
      }
      for (const it of s.items) if (!it.got) {
        const x = Math.round(it.x - cam); if (x < -10 || x > W + 10) continue;
        if (it.kind === 'coin') g.drawImage(ART.coin(Math.floor(t * 10)), x - 4, it.y - 4);
        else if (it.kind === 'gem') g.drawImage(ART.gem('#6fd3ff', Math.floor(t * 6)), x - 3, it.y - 3);
        else if (it.kind === 'cocoa') { rect(x - 4, it.y - 4, 8, 8, '#fff7ea'); rect(x - 3, it.y - 3, 6, 3, '#7a4a2a'); rect(x + 4, it.y - 2, 2, 4, '#fff7ea'); rect(x - 2, it.y - 8 - (Math.floor(t * 4) % 2), 1, 3, '#e8faff'); }
        else if (it.kind === 'bell') { const b = Math.round(Math.sin(t * 6) * 2); rect(x - 5 + b, it.y - 6, 10, 9, '#ffd23f'); rect(x - 7 + b, it.y + 2, 14, 2, '#e89a1a'); rect(x - 1 + b, it.y + 4, 2, 2, '#7a4a10'); ART.sparkle(x + 8, it.y - 8, Math.floor(t * 8)); }
      }
      // jugador
      const pose = s.slide > 0 && s.onGround ? 'slide' : !s.onGround ? 'jump' : 'run';
      const sp = ART.char(SAVE.sel.char, SAVE.sel.fit[SAVE.sel.char] || 0, pose, Math.floor(t * 14));
      if (!(s.inv > 0 && Math.floor(t * 16) % 2)) g.drawImage(sp, Math.round(s.x - cam - 9), Math.round(s.y - 25));
      if (s.onGround && Math.floor(t * 20) % 3 === 0) FX.list.push({ x: s.x - cam - 6, y: GROUND - 1, vx: -30, vy: -10, life: 0.3, col: '#ffffff', g: 0 });
      // sabueso
      const hx = Math.round(s.x - cam - 40 - s.chase * 0.9), hy = s.bossOn ? 112 + Math.round(Math.abs(Math.sin(t * 8)) * -4) : GROUND - Math.round(Math.abs(Math.sin(t * 10)) * 6);
      this.hound(hx, hy, t);
      if (s.bossOn) text('CAMPANAS ' + s.bells + '/3', W - 8, 36, PAL.gold, 1, 'r');
      rect(6, 34, 52, 5, PAL.ink); rect(7, 35, 50 * s.chase / 100, 3, s.chase < 30 ? PAL.red : PAL.cyan); text('DISTANCIA', 6, 41, PAL.white);
      FX.draw();
    },
    hound(x, y, t) {
      const f = Math.floor(t * 12) % 2;
      rect(x - 14, y - 14, 24, 10, '#4b4866'); rect(x - 13, y - 13, 22, 8, '#8c8aa6');
      rect(x + 6, y - 22, 12, 10, '#8c8aa6'); rect(x + 6, y - 22, 12, 2, '#4b4866'); rect(x + 13, y - 19, 3, 3, '#ff3b5c'); rect(x + 14, y - 14, 6, 2, '#e8e0d0');
      rect(x + 7, y - 26, 3, 4, '#4b4866'); rect(x - 18, y - 16, 5, 2, '#4b4866');
      rect(x - 12 + f * 3, y - 4, 3, 4, '#4b4866'); rect(x + 4 - f * 3, y - 4, 3, 4, '#4b4866');
    },
  };
  MODES.run = M;
})();
