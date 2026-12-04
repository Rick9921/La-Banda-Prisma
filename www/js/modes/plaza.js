/* MUNDO 6 — Plaza del Reloj: ritmo en 3 carriles; el pueblo canta y empuja el Muro de Escudos. */
'use strict';
(function () {
  const HITX = 64, LANE_Y = [120, 140, 160], LANE_COL = ['#ff6f91', '#ffd23f', '#5fe3ff'];
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  const M = {
    id: 'plaza', song: null,
    init(opts) {
      const s = baseState(opts, 4);
      s.verses = opts.short ? [{ bpm: 112 + s.D.d * 4, boss: false }, { bpm: 128 + s.D.d * 4, boss: true }] : [{ bpm: 104, boss: false }, { bpm: 116, boss: false }, { bpm: 128 + s.D.d * 4, boss: true }];
      s.verse = Math.min(s.checkpoint, s.verses.length - 1);
      s.flags = s.verses.slice(1).map((_, i) => (i + 1) / s.verses.length);
      s.combo = 0; s.judgeTxt = ''; s.judgeT = 0; s.stats.perfects = 0; s.stats.maxCombo = 0;
      s.wallX = 0; s.bossName = 'CAPITÁN ENGRANAJE';
      this.startVerse(s);
      return s;
    },
    startVerse(s) {
      const v = s.verses[s.verse];
      s.bpm = v.bpm * s.mods.speed; s.beat = 60 / s.bpm;
      s.vt = -s.beat * 4; // cuenta de entrada
      s.chart = L.makeChart((s.opts.seed || 7) + s.verse * 31, s.bpm, 12, (v.boss ? 1.35 : 0.9 + s.verse * 0.15) * s.D.density * s.mods.density);
      s.chartEnd = 12 * 4 * s.beat; s.chartN = 0;
      s.meter = 40; s.lastBeat = -99;
      s.speedPx = 120 * s.bpm / 108;
      if (v.boss) { s.bossOn = true; s.bossMax = 100; s.bossHp = 100; }
    },
    controls() { const bw = Math.floor(W / 3); return [0, 1, 2].map((i) => ({ id: 'l' + i, x: i * bw, y: H - 40, w: i === 2 ? W - 2 * bw : bw, h: 40, label: ['GRAVE', 'MEDIO', 'AGUDO'][i], col: LANE_COL[i] })); },
    update(s, dt) {
      s.vt += dt;
      if (s.judgeT > 0) s.judgeT -= dt;
      // extender partitura si hace falta
      if (s.vt > s.chartEnd - 8 * s.beat) {
        const more = L.makeChart((s.opts.seed || 7) + s.verse * 31 + (++s.chartN) * 977, s.bpm, 8, (s.verses[s.verse].boss ? 1.35 : 0.9 + s.verse * 0.15) * s.D.density * s.mods.density);
        for (const n of more) s.chart.push({ t: n.t + s.chartEnd, lane: n.lane });
        s.chartEnd += 8 * 4 * s.beat;
      }
      // pulso de batería
      const b = Math.floor(s.vt / s.beat);
      if (b !== s.lastBeat) { s.lastBeat = b; AU.drum(b % 4 === 0 ? 'k' : b % 2 ? 'h' : 's'); if (b < 0) AU.sfx('blip'); }
      // golpes
      for (let lane = 0; lane < 3; lane++) {
        if (!hit('l' + lane) && !(lane === 0 && hit('left')) && !(lane === 1 && hit('down')) && !(lane === 2 && hit('right'))) continue;
        let best = null, bd = 1;
        for (const n of s.chart) { if (n.j || n.lane !== lane) continue; const d = Math.abs(n.t - s.vt); if (d < bd) { bd = d; best = n; } if (n.t > s.vt + 0.5) break; }
        const res = best ? L.judge(best.t - s.vt) : 'miss';
        if (best && res !== 'miss') {
          best.j = res;
          s.combo++; s.stats.maxCombo = Math.max(s.stats.maxCombo, s.combo);
          const gain = (res === 'perfect' ? 2.1 : 1.1) * (s.verses[s.verse].boss ? 0.85 : 1);
          s.meter += gain; s.score += (res === 'perfect' ? 100 : 50) * (1 + Math.floor(s.combo / 10));
          if (res === 'perfect') s.stats.perfects++;
          s.judgeTxt = res === 'perfect' ? '¡PERFECTO!' : '¡BIEN!'; s.judgeT = 0.4;
          AU.note(60 + SCALE[(lane * 2 + s.combo) % SCALE.length] + (lane === 2 ? 12 : 0), 'square', 0.18, 0.16);
          FX.burst(HITX, LANE_Y[lane], LANE_COL[lane], res === 'perfect' ? 10 : 5, 60);
          if (s.combo % 30 === 0 && s.hp < s.maxHp) heal(s);
          if (s.combo % 10 === 0) { addCoin(s, 1, HITX, LANE_Y[lane] - 10); FX.text(W / 2, 98, 'COMBO ' + s.combo, PAL.gold); }
        } else { s.meter -= 1; AU.sfx('miss'); }
      }
      for (const n of s.chart) {
        if (n.t > s.vt) break;
        if (!n.j && s.vt - n.t > L.JUDGE.good) { n.j = 'miss'; s.combo = 0; s.meter -= 5; s.judgeTxt = 'FALLO'; s.judgeT = 0.4; }
      }
      // limpiar viejas
      if (s.chart.length > 200) s.chart = s.chart.filter((n) => n.t > s.vt - 2);
      if (s.meter <= 0) { hurt(s); s.meter = 35; FX.text(W / 2, 80, '¡NOS EMPUJAN!', PAL.red); }
      s.meter = Math.min(100, s.meter);
      if (s.bossOn) s.bossHp = 100 - s.meter;
      if (s.meter >= 100) {
        AU.sfx('win'); GAME.shake = 0.4; s.score += 1500;
        if (s.verse >= s.verses.length - 1) { s.done = { win: true, perfect: false }; return; }
        s.verse++; checkpoint(s, s.verse); s.wallX += 1; this.startVerse(s);
        say(s, [['PUEBLO', s.verses[s.verse].boss ? '¡El muro retrocede! ...¿Y ese engranaje gigante?' : '¡El muro retrocede! ¡Sigamos cantando!']]);
      }
      s.progress = (s.verse + s.meter / 100) / s.verses.length;
    },
    auto(s) {
      const hitL = {};
      for (const n of s.chart) { if (n.t > s.vt + 0.05) break; if (!n.j && Math.abs(n.t - s.vt) < 0.017) hitL['l' + n.lane] = true; }
      return { hit: hitL };
    },
    backdrop(t, wallX) {
      wallX = wallX || 0;
      ART.sky(['#2a1458', '#5a2a8a', '#c2457a', '#ff9a6b'], 'plaza', 110);
      // basílica ficticia con reloj
      const bx = W / 2 + 40;
      rect(bx - 70, 30, 140, 80, '#5a3a6a'); rect(bx - 74, 26, 148, 6, '#7a5a8a');
      rect(bx - 16, 0, 32, 30, '#6a4a7a'); rect(bx - 12, 4, 24, 22, '#fff7ea'); rect(bx - 1, 8, 2, 10, '#140c28');
      const ang = t * 0.5; pixLine(bx, 15, bx + Math.cos(ang) * 8, 15 + Math.sin(ang) * 8, '#140c28');
      for (let i = 0; i < 5; i++) { rect(bx - 60 + i * 26, 50, 12, 24, '#ffd88a'); rect(bx - 60 + i * 26, 46, 12, 4, '#8a6a9a'); }
      rect(bx - 14, 78, 28, 32, '#3a2040'); rect(bx - 60, 104, 120, 6, '#7a5a8a');
      rect(0, 108, W, 4, '#8a6a7a');
      ART.tile(ART.city(480, 60, 71, '#3a2a5a', '#ffd88a'), 0, 50, 0.6);
      void wallX;
    },
    draw(s) {
      const t = s.t;
      this.backdrop(t, s.wallX);
      rect(0, 112, W, H - 112, '#2a1c3a');
      // pueblo vs muro (posición según el medidor)
      const front = Math.round(W * 0.22 + (W * 0.4) * (s.meter / 100));
      const beatPulse = (s.vt / s.beat) % 1 < 0.15;
      for (let i = 0; i < 9; i++) {
        const x = front - 20 - (i % 5) * 18 - Math.floor(i / 5) * 9, y = 84 + Math.floor(i / 5) * 6;
        const id = i === 0 ? 'lula' : i === 1 ? SAVE.sel.char : i === 2 ? 'tobi' : 'pueblo';
        g.drawImage(ART.char(id, id === 'pueblo' ? (i % 5) : SAVE.sel.fit[id] || 0, beatPulse ? 'wave' : 'stand', i), x - 9, y - (beatPulse ? 2 : 0));
      }
      const capt = s.verses[s.verse].boss;
      for (let i = 0; i < 6; i++) {
        const x = front + 6 + (i % 3) * 14, y = 76 + Math.floor(i / 3) * 8;
        rect(x, y, 10, 24, '#4b4866'); rect(x + 2, y - 8, 7, 8, '#8c8aa6'); rect(x + 6, y - 6, 2, 2, beatPulse ? '#ffd23f' : '#ff3b5c');
        rect(x - 4, y + 2, 5, 18, '#d8dcf0'); rect(x - 3, y + 3, 3, 16, '#8c8aa6');
      }
      if (capt) { const x = front + 52, y = 64; rect(x, y, 20, 40, '#6a6880'); rect(x + 3, y - 14, 14, 14, '#8c8aa6'); const r = t * 4; for (let k = 0; k < 6; k++) rect(x + 10 + Math.cos(r + k) * 12 - 1, y - 7 + Math.sin(r + k) * 12 - 1, 3, 3, '#ffd23f'); rect(x + 6, y - 9, 3, 3, '#ff3b5c'); rect(x + 12, y - 9, 3, 3, '#ff3b5c'); }
      // carriles
      for (let i = 0; i < 3; i++) { rect(0, LANE_Y[i] - 8, W, 16, i % 2 ? '#24183a' : '#2a1c44'); rect(0, LANE_Y[i], W, 1, '#3a2a5a'); }
      rect(HITX - 1, 110, 3, 62, beatPulse ? PAL.white : '#8c8aa6');
      for (let i = 0; i < 3; i++) { const on = held('l' + i); rect(HITX - 8, LANE_Y[i] - 8, 16, 16, on ? LANE_COL[i] : 'rgba(255,255,255,0.12)'); rect(HITX - 6, LANE_Y[i] - 6, 12, 12, on ? '#fff7ea' : '#140c28'); }
      for (const n of s.chart) {
        if (n.j && n.j !== 'miss') continue;
        const x = HITX + (n.t - s.vt) * s.speedPx;
        if (x > W + 10) break; if (x < -10) continue;
        g.drawImage(ART.gem(LANE_COL[n.lane], Math.floor(t * 8)), Math.round(x - 3), LANE_Y[n.lane] - 3);
        if (n.j === 'miss') rect(x - 4, LANE_Y[n.lane] - 1, 8, 2, '#140c28');
      }
      // medidor de empuje
      const mw = Math.min(200, W * 0.45), mx = W / 2 - mw / 2;
      rect(mx, 24 + (s.bossOn ? 14 : 0), mw, 6, PAL.ink); rect(mx + 1, 25 + (s.bossOn ? 14 : 0), (mw - 2) * s.meter / 100, 4, s.meter > 70 ? PAL.green : s.meter < 25 ? PAL.red : PAL.gold);
      text('EMPUJE', mx - 4, 24 + (s.bossOn ? 14 : 0), PAL.white, 1, 'r');
      text('ESTROFA ' + (s.verse + 1) + '/' + s.verses.length, W - 6, 24 + (s.bossOn ? 14 : 0), PAL.white, 1, 'r');
      if (s.combo >= 5) text('COMBO ' + s.combo, HITX + 40, 100, PAL.gold, 1, 'c');
      if (s.judgeT > 0) text(s.judgeTxt, HITX + 70, 112, s.judgeTxt === 'FALLO' ? PAL.red : PAL.gold, 1, 'c');
      if (s.vt < 0) text(String(Math.ceil(-s.vt / s.beat)), W / 2, 60, PAL.white, 3, 'c');
      FX.draw();
    },
  };
  MODES.plaza = M;
})();
