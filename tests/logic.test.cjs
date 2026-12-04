// Tests de la lógica pura del juego (node --test)
const test = require('node:test');
const assert = require('node:assert');
const L = require('../www/js/logic.js');

test('azar con semilla es determinista', () => {
  const a = L.makeRng(123), b = L.makeRng(123);
  for (let i = 0; i < 100; i++) assert.strictEqual(a.next(), b.next());
  const c = L.makeRng('hola'); const v = c.next(); assert.ok(v >= 0 && v < 1);
});

test('hay 7 mundos con historia completa', () => {
  assert.strictEqual(L.WORLDS.length, 7);
  for (const w of L.WORLDS) {
    assert.ok(L.STORY.intro[w.id] && L.STORY.intro[w.id].length > 0, 'intro ' + w.id);
    assert.ok(L.STORY.boss[w.id] && L.STORY.boss[w.id].length > 0, 'jefe ' + w.id);
    assert.ok(L.STORY.outro[w.id] && L.STORY.outro[w.id].length > 0, 'final ' + w.id);
  }
  for (const part of [L.STORY.prologue, L.STORY.ending, L.STORY.postEnding, ...Object.values(L.STORY.intro), ...Object.values(L.STORY.outro), ...Object.values(L.STORY.boss)])
    for (const [who, txt] of part) { assert.ok(L.SPEAKERS[who], 'hablante ' + who); assert.ok(txt.length > 3 && txt.length < 170, 'largo ' + txt); }
});

test('la historia se completa en orden y desbloquea el final', () => {
  const s = L.defaultSave();
  assert.strictEqual(L.nextStoryWorld(s), 'drive');
  assert.ok(!L.isWorldUnlocked(s, 'swing'));
  for (const [i, w] of L.WORLDS.entries()) {
    assert.ok(L.isWorldUnlocked(s, w.id));
    const r = L.applyResult(s, w.id, { win: true, score: 1000, coins: 10, hpLeft: 3, maxHp: 4 }, { story: true });
    assert.ok(r.notes.includes('prisma'));
    if (i === 6) assert.ok(r.notes.includes('ending')); else assert.ok(!r.notes.includes('ending'));
  }
  assert.strictEqual(L.nextStoryWorld(s), null);
  assert.ok(s.story.ended && L.endlessUnlocked(s));
  assert.strictEqual(s.coins, 70);
});

test('perder no avanza la historia pero suma monedas', () => {
  const s = L.defaultSave();
  L.applyResult(s, 'drive', { win: false, score: 50, coins: 7, hpLeft: 0, maxHp: 4 }, { story: true });
  assert.deepStrictEqual(s.story.done, []); assert.strictEqual(s.coins, 7);
});

test('estrellas según corazones', () => {
  assert.strictEqual(L.starsFor({ win: false, hpLeft: 4, maxHp: 4 }), 0);
  assert.strictEqual(L.starsFor({ win: true, hpLeft: 1, maxHp: 4 }), 1);
  assert.strictEqual(L.starsFor({ win: true, hpLeft: 2, maxHp: 4 }), 2);
  assert.strictEqual(L.starsFor({ win: true, hpLeft: 4, maxHp: 4 }), 3);
});

test('récords sólo suben', () => {
  const s = L.defaultSave();
  L.applyResult(s, 'run', { win: true, score: 900, coins: 0, hpLeft: 4, maxHp: 4 }, {});
  const r = L.applyResult(s, 'run', { win: true, score: 500, coins: 0, hpLeft: 4, maxHp: 4 }, {});
  assert.strictEqual(s.best.run, 900); assert.ok(!r.newBest);
});

test('tienda: precios, requisitos y saldo', () => {
  const s = L.defaultSave();
  assert.strictEqual(L.buy(s, 'char_tobi').err, 'FALTAN MONEDAS');
  s.coins = 2000;
  assert.ok(L.buy(s, 'char_tobi').ok); assert.strictEqual(s.coins, 1850);
  assert.strictEqual(L.buy(s, 'char_tobi').err, 'YA ES TUYO');
  assert.strictEqual(L.buy(s, 'fit_lula_1').err, 'PRIMERO EL PERSONAJE');
  assert.strictEqual(L.buy(s, 'char_baron').err, 'TERMINÁ LA HISTORIA');
  s.story.ended = true; assert.ok(L.buy(s, 'char_baron').ok);
  assert.ok(L.buy(s, 'fit_nina_4').ok);
  assert.ok(s.coins >= 0);
  assert.strictEqual(L.buy(s, 'nada').ok, false);
});

test('logros se otorgan una sola vez', () => {
  const s = L.defaultSave(); s.story.started = true;
  const a = L.checkAch(s); assert.ok(a.some((x) => x.id === 'start'));
  assert.strictEqual(L.checkAch(s).length, 0);
  assert.strictEqual(new Set(L.ACH.map((x) => x.id)).size, L.ACH.length);
});

test('Ruta Infinita: etapas deterministas, sin repetir mundo seguido y cada vez más difíciles', () => {
  let prev = null, prevD = 0;
  for (let i = 0; i < 30; i++) {
    const st = L.endlessStage(999, i);
    assert.deepStrictEqual(st, L.endlessStage(999, i));
    assert.ok(L.worldIndex(st.world) >= 0);
    assert.notStrictEqual(st.world, prev); prev = st.world;
    assert.ok(st.difficulty > prevD); prevD = st.difficulty;
  }
  assert.strictEqual(L.endlessScore([10, 20, 30]), 60);
});

test('Desafío del Día: igual para la misma fecha, distinto otros días, racha y premio', () => {
  const a = L.dailyChallenge('2026-12-04'), b = L.dailyChallenge('2026-12-04');
  assert.deepStrictEqual(a, b);
  assert.ok(a.mods.length >= 1 && a.mods.length <= 2);
  const set = new Set(); for (let d = 1; d <= 28; d++) set.add(L.dailyChallenge('2026-11-' + String(d).padStart(2, '0')).world);
  assert.ok(set.size >= 4);
  const s = L.defaultSave();
  L.applyDaily(s, '2026-12-03', 500, true); assert.strictEqual(s.daily.streak, 1); assert.strictEqual(s.coins, 50);
  L.applyDaily(s, '2026-12-04', 300, true); assert.strictEqual(s.daily.streak, 2);
  L.applyDaily(s, '2026-12-04', 900, true); assert.strictEqual(s.daily.streak, 2); assert.strictEqual(s.coins, 100); assert.strictEqual(s.daily.best, 900);
  L.applyDaily(s, '2026-12-06', 100, true); assert.strictEqual(s.daily.streak, 1);
  assert.strictEqual(L.dateKey(new Date(2026, 11, 4)), '2026-12-04');
});

test('ritmo: ventanas de juicio y partitura válida', () => {
  assert.strictEqual(L.judge(0.0), 'perfect'); assert.strictEqual(L.judge(-0.06), 'perfect');
  assert.strictEqual(L.judge(0.1), 'good'); assert.strictEqual(L.judge(0.3), 'miss');
  const ch = L.makeChart(5, 120, 8, 1.2);
  assert.ok(ch.length > 16);
  for (let i = 1; i < ch.length; i++) assert.ok(ch[i].t >= ch[i - 1].t);
  const last = [-9, -9, -9];
  for (const n of ch) { assert.ok(n.lane >= 0 && n.lane <= 2); assert.ok(n.t - last[n.lane] >= 0.25 - 1e-6); last[n.lane] = n.t; }
  assert.deepStrictEqual(ch, L.makeChart(5, 120, 8, 1.2));
});

test('péndulo conserva energía aproximadamente sin amortiguar', () => {
  const p = { theta: 0.8, omega: 0, len: 60 };
  const E = (q) => 0.5 * (q.len * q.omega) ** 2 + 600 * q.len * (1 - Math.cos(q.theta));
  const e0 = E(p); for (let i = 0; i < 600; i++) L.pendulumStep(p, 1 / 600, 600, 0);
  assert.ok(Math.abs(E(p) - e0) / e0 < 0.05);
});

test('migración de partidas viejas o rotas', () => {
  assert.deepStrictEqual(L.migrate(null), L.defaultSave());
  const m = L.migrate({ coins: 55, story: { done: ['drive', 'inventado'] }, owned: ['char_tobi'] });
  assert.strictEqual(m.coins, 55); assert.deepStrictEqual(m.story.done, ['drive']);
  assert.ok(m.owned.includes('char_tobi') && m.owned.includes('char_nina'));
  assert.ok(m.settings.music === true);
});

test('dificultad crece de forma acotada', () => {
  const a = L.diff(0), b = L.diff(10), c = L.diff(100);
  assert.strictEqual(a.speed, 1); assert.ok(b.speed > a.speed); assert.ok(c.speed <= 1.9 + 1e-9); assert.ok(c.density <= 2.6 + 1e-9);
});

test('números con separador de miles', () => { assert.strictEqual(L.fmtNum(1234567), '1.234.567'); assert.strictEqual(L.fmtNum(12), '12'); });
