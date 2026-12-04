// Prueba de punta a punta: historia completa con toques reales, Ruta Infinita, Desafío del Día,
// Tienda, Logros, Récords y Ajustes, con capturas en el tamaño del S23 Ultra (horizontal y vertical).
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8917/index.html';
const OUT = process.env.OUT || '/workspace/la-banda-prisma-shots/e2e';
fs.mkdirSync(OUT, { recursive: true });
const DPR = 3.375; // 1440x3088 físicos
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FALLA') + ' ' + msg); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 915, height: 427 }, deviceScaleFactor: DPR, hasTouch: false });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(700);
  const shot = async (n) => { await p.waitForTimeout(120); await p.screenshot({ path: `${OUT}/${n}.png` }); };
  const tapLogical = async (x, y) => {
    const r = await p.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(); return { l: c.left, t: c.top, w: c.width, h: c.height, W: GAME.api.W }; });
    await p.mouse.click(r.l + x * r.w / r.W, r.t + y * r.h / 216); await p.waitForTimeout(90);
  };
  const tapButton = async (label, must = true) => {
    for (let k = 0; k < 20; k++) {
      const bt = await p.evaluate((label) => GAME.ui.find((u) => u.label.includes(label) && !u.dis), label);
      if (bt) { await tapLogical(bt.x + bt.w / 2, bt.y + bt.h / 2); return true; }
      await p.waitForTimeout(100);
    }
    if (must) ok(false, 'botón no encontrado: ' + label);
    return false;
  };
  const tapDialog = async (max = 40) => { for (let i = 0; i < max; i++) { const a = await p.evaluate(() => GAME.api.DLG.active()); if (!a) return i; await tapLogical(200, 190); await tapLogical(200, 190); } return -1; };
  const sceneName = () => p.evaluate(() => { const s = GAME.scene, A = GAME.api; for (const k of ['SceneMenu', 'SceneMap', 'SceneTitle', 'SceneShop', 'SceneAch', 'SceneRecords', 'SceneSettings', 'SceneEnding']) if (s === A[k]) return k; return A.PLAY && s && s.update && s.draw && A.DLG ? 'otra' : 'otra'; });
  const playUntilDone = async (label, shotAt) => {
    await p.evaluate(() => { GAME.god = true; GAME.autoplay = true; });
    let shotDone = false, bossShot = false;
    for (let i = 0; i < 400; i++) {
      const st = await p.evaluate(() => { const P = GAME.api.PLAY; if (!P || GAME.scene.draw.toString().indexOf('P.mode.draw') < 0) return { out: true }; if (GAME.api.DLG.active()) { return { dlg: true }; } return { done: !!P.s.done, boss: P.s.bossOn, t: P.s.t }; });
      if (st.out) break;
      if (st.dlg) { await tapDialog(10); continue; }
      if (!shotDone && st.t > (shotAt || 8)) { await shot(label); shotDone = true; }
      if (st.boss && !bossShot) { await p.evaluate(() => GAME.ff(2)); await shot(label + '-jefe'); bossShot = true; }
      await p.evaluate(() => GAME.ff(5));
    }
    await p.waitForTimeout(200);
  };

  // ---------- Portada y menú ----------
  await shot('01-portada');
  await tapLogical(200, 120);
  ok(await sceneName() === 'SceneMenu', 'tocar la portada abre el menú');
  await shot('02-menu');
  const locked = await p.evaluate(() => GAME.ui.filter((u) => u.dis).map((u) => u.label));
  ok(locked.includes('RUTA INFINITA') && locked.includes('DESAFÍO DEL DÍA'), 'Ruta Infinita y Desafío bloqueados al empezar');

  // ---------- Historia completa ----------
  await tapButton('NUEVA HISTORIA');
  await shot('03-prologo');
  const nPro = await tapDialog();
  ok(nPro > 0, 'prólogo con diálogos');
  ok(await sceneName() === 'SceneMap', 'después del prólogo aparece el mapa');
  await shot('04-mapa');
  const worlds = ['drive', 'swing', 'run', 'kart', 'dodge', 'plaza', 'surf'];
  for (const [i, w] of worlds.entries()) {
    await tapButton('SIGUIENTE MUNDO');
    await tapDialog(); // intro del mundo
    const playing = await p.evaluate(() => GAME.api.PLAY && GAME.api.PLAY.id);
    ok(playing === w, `mundo ${i + 1} (${w}) arranca`);
    await playUntilDone(`1${i}-${w}`, w === 'kart' ? 12 : 9);
    const res = await p.evaluate(() => GAME.ui.map((u) => u.label));
    ok(res.some((l) => l.includes('SEGUIR')), `mundo ${i + 1} terminado con pantalla de resultado`);
    if (i === 0) await shot('05-resultado');
    await tapButton('SEGUIR');
    await tapDialog();
    const done = await p.evaluate(() => SAVE.story.done.slice());
    ok(done.includes(w), `prisma ${i + 1} guardado`);
    if (i === 2) { await shot('06-mapa-progreso'); }
  }
  await p.waitForTimeout(300);
  ok(await sceneName() === 'SceneEnding', 'después del mundo 7 vienen el final y los créditos');
  await p.evaluate(() => GAME.ff(5)); await shot('07-final');
  await p.waitForTimeout(200);
  await tapLogical(200, 120);
  await tapDialog();
  ok(await sceneName() === 'SceneMenu', 'tras los créditos vuelve al menú');
  const sv = await p.evaluate(() => SAVE);
  ok(sv.story.ended, 'historia marcada como terminada');
  ok(sv.ach.end && sv.ach.w1, 'logros de la historia otorgados');
  await shot('08-menu-desbloqueado');

  // ---------- Ruta Infinita ----------
  await tapButton('RUTA INFINITA');
  await p.waitForTimeout(300); await shot('09-etapa');
  await p.evaluate(() => { GAME.god = true; GAME.autoplay = true; });
  let shotK = 0;
  for (let k = 0; k < 400; k++) {
    const st = await p.evaluate(() => { if (GAME.api.DLG.active()) GAME.api.DLG.lines = null; GAME.ff(3); const P = GAME.api.PLAY; return { i: GAME.api.RUN.i, t: P ? P.s.t : 0, id: P && P.id }; });
    if (st.t > 6 && st.t < 9.5 && shotK <= st.i && shotK < 4) { await shot('2' + shotK + '-infinita-' + st.id); shotK = st.i + 1; }
    if (st.i >= 4) break;
  }
  const run = await p.evaluate(() => ({ i: GAME.api.RUN.i, best: SAVE.endless.bestStage }));
  ok(run.i >= 4 && run.best >= 4, 'Ruta Infinita encadena etapas (' + run.i + ')');
  // perder a propósito para ver el fin de la ruta
  await p.evaluate(() => GAME.ff(2.2));
  await p.evaluate(() => { GAME.god = false; GAME.autoplay = false; const P = GAME.api.PLAY; P.s.hp = 1; P.s.inv = 0; hurt(P.s); });
  await p.waitForTimeout(1800);
  await shot('25-fin-ruta');
  ok(await p.evaluate(() => SAVE.endless.best > 0), 'récord de Ruta Infinita guardado');
  await tapButton('MENÚ');

  // ---------- Desafío del Día ----------
  await tapButton('DESAFÍO DEL DÍA');
  await shot('26-desafio');
  await tapButton('¡JUGAR!');
  await playUntilDone('27-desafio-juego', 6);
  ok(await p.evaluate(() => SAVE.daily.best > 0 && SAVE.daily.streak === 1), 'Desafío del Día registra puntaje y racha');
  await tapButton('SEGUIR');

  // ---------- Tienda ----------
  await p.evaluate(() => { SAVE.coins += 3000; });
  await tapButton('TIENDA');
  await tapLogical(await p.evaluate(() => GAME.api.W / 2 - 1.5 * Math.min(70, (GAME.api.W - 20) / 5) + 2), 50); // Tobi (2º)
  await tapButton('COMPRAR');
  await tapButton('USAR A');
  ok(await p.evaluate(() => SAVE.owned.includes('char_tobi') && SAVE.sel.char === 'tobi'), 'comprar y usar a Tobi');
  await shot('30-tienda');
  await tapButton('VOLVER');
  await tapButton('LOGROS'); await shot('31-logros'); await tapButton('VOLVER');
  await tapButton('RÉCORDS'); await shot('32-records'); await tapButton('VOLVER');
  await tapButton('AJUSTES'); await shot('33-ajustes');
  await tapButton('MÚSICA'); ok(await p.evaluate(() => SAVE.settings.music === false), 'apagar música'); await tapButton('MÚSICA');
  await tapButton('VOLVER');

  // ---------- Pausa y reintento desde bandera ----------
  await tapButton('HISTORIA'); { const n = await p.evaluate(() => [20 + MAPNODES[1][0] * (GAME.api.W - 40), MAPNODES[1][1] * 216]); await tapLogical(n[0], n[1]); }
  await tapButton('¡A JUGAR!');
  await p.evaluate(() => { GAME.autoplay = true; GAME.god = true; GAME.ff(3); });
  await tapLogical(await p.evaluate(() => GAME.api.W - 8), 6);
  ok(await p.evaluate(() => GAME.api.PLAY.paused), 'botón de pausa');
  await shot('34-pausa');
  await tapButton('SALIR');
  ok(await sceneName() === 'SceneMap', 'salir de la pausa vuelve al mapa');

  // ---------- Persistencia ----------
  await p.reload(); await p.waitForTimeout(600);
  ok(await p.evaluate(() => SAVE.story.ended && SAVE.owned.includes('char_tobi')), 'la partida se guarda al recargar');

  // ---------- Vertical ----------
  await p.setViewportSize({ width: 427, height: 915 }); await p.waitForTimeout(400);
  await shot('40-vertical-portada');
  await tapLogical(200, 120); await shot('41-vertical-menu');
  await p.evaluate(() => { GAME.god = true; GAME.autoplay = true; GAME.api.startPlay('surf', { difficulty: 0, seed: 3 }, { title: 'MUNDO 7: BAHÍA DEL OCASO' }); GAME.ff(8); });
  await shot('42-vertical-surf');
  await p.evaluate(() => { GAME.api.startPlay('kart', { difficulty: 0, seed: 3 }, { title: 'MUNDO 4: CIRCUITO NEÓN' }); GAME.ff(10); });
  await shot('43-vertical-kart');

  // ---------- Balance: cada modo se puede terminar (piloto automático) en dificultades de Ruta Infinita ----------
  await p.setViewportSize({ width: 915, height: 427 });
  for (const m of ['drive', 'swing', 'run', 'kart', 'dodge', 'plaza', 'surf']) {
    let res = '';
    for (const d of [1, 2.2, 3.4, 4.6]) for (const seed of [11, 222, 3333]) {
      res += await p.evaluate(([m, d, seed]) => {
        GAME.god = true; GAME.autoplay = true; GAME.api.startPlay(m, { difficulty: d, seed, short: true }, { title: 'X' });
        for (let i = 0; i < 40; i++) { const P = GAME.api.PLAY; if (GAME.api.DLG.active()) GAME.api.DLG.lines = null; if (P.s.done) return P.s.done.win ? 'W' : 'L'; GAME.ff(5); }
        return 'T';
      }, [m, d, seed]);
    }
    ok(/^W+$/.test(res), 'balance ' + m + ' completable en 12 etapas ' + res);
  }
  await p.evaluate(() => { GAME.god = false; GAME.autoplay = false; });

  ok(errs.length === 0, 'sin errores de JavaScript ' + JSON.stringify(errs.slice(0, 5)));
  ok((await p.evaluate(() => GAME.errors.length)) === 0, 'sin errores atrapados en el bucle ' + JSON.stringify(await p.evaluate(() => GAME.errors.slice(0, 3))));
  await b.close();
  console.log(fails ? `\n${fails} FALLAS` : '\nTODO OK');
  process.exit(fails ? 1 : 0);
})();
