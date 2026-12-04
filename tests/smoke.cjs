// Prueba rápida: carga, errores y una captura por modo
const { chromium } = require('playwright-core');
const fs = require('fs');
const OUT = process.env.OUT || '/workspace/la-banda-prisma-shots/smoke';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const vw = +(process.env.VW || 915), vh = +(process.env.VH || 412);
  const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8917/index.html'); if (process.env.NOGOD) await p.evaluate(() => { window.__nogod = true; }); await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/title.png' });
  const modes = (process.env.MODES || 'drive,swing,run,kart,dodge,plaza,surf').split(',');
  for (const m of modes) {
    await p.evaluate((m) => { GAME.god = !window.__nogod; GAME.autoplay = true; GAME.api.startPlay(m, { difficulty: 0, seed: 42 }, { title: 'PRUEBA ' + m }); }, m);
    await p.evaluate(() => GAME.ff(6)); await p.screenshot({ path: `${OUT}/${m}-a.png` });
    let st;
    for (let i = 0; i < 60; i++) {
      st = await p.evaluate(() => { const P = GAME.api.PLAY; if (!P) return { left: true, scene: 1 }; if (GAME.api.DLG.active()) { GAME.api.DLG.lines = null; } return { done: P.s.done, prog: P.s.progress, boss: P.s.bossOn, bhp: P.s.bossHp, hp: P.s.hp, t: P.s.t, cp: P.s.checkpoint }; });
      if (st.done || st.left) break;
      if (i === 8) await p.screenshot({ path: `${OUT}/${m}-b.png` });
      if (st.boss && !st.shotBoss) { await p.screenshot({ path: `${OUT}/${m}-boss.png` }); }
      await p.evaluate(() => GAME.ff(10));
    }
    console.log(m, JSON.stringify(st), 'errors:', JSON.stringify(await p.evaluate(() => GAME.errors.slice(0, 3))));
    await p.evaluate(() => { GAME.errors.length = 0; });
  }
  console.log('pageerrors', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
