/* La Banda Prisma — lógica pura (sin canvas). Se usa en el juego y en los tests de Node. */
(function (root, factory) {
  const L = factory();
  if (typeof module === 'object' && module.exports) module.exports = L;
  else root.L = L;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Azar con semilla (determinista) ----------
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function makeRng(seed) {
    const r = mulberry32(typeof seed === 'string' ? hashStr(seed) : seed);
    return {
      next: r,
      range: (a, b) => a + (b - a) * r(),
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(r() * arr.length)],
      chance: (p) => r() < p,
    };
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- Mundos ----------
  const WORLDS = [
    { id: 'drive', n: 1, name: 'COSTA CORAL', hud: 'MUNDO 1: RUTA DE LA COSTA CORAL', prisma: 'PRISMA CORAL', color: '#ff6f91',
      desc: 'Manejá La Cotorra por la ruta del acantilado y levantá amigos.', boss: 'LA APLANADORA GRIS' },
    { id: 'swing', n: 2, name: 'GARGANTA ESMERALDA', hud: 'MUNDO 2: GARGANTA ESMERALDA', prisma: 'PRISMA ESMERALDA', color: '#3ee08f',
      desc: 'Volá de liana en liana sobre las cascadas.', boss: 'LA GRÚA GRIS' },
    { id: 'run', n: 3, name: 'PUEBLO ESCARCHA', hud: 'MUNDO 3: PUEBLO ESCARCHA', prisma: 'PRISMA CELESTE', color: '#6fd3ff',
      desc: 'Escapá del Sabueso Gris por las calles nevadas.', boss: 'EL SABUESO GRIS' },
    { id: 'kart', n: 4, name: 'CIRCUITO NEÓN', hud: 'MUNDO 4: CIRCUITO NEÓN', prisma: 'PRISMA VIOLETA', color: '#b36bff',
      desc: 'Carrera nocturna: ganale a Rueda Gris con derrapes y turbo.', boss: 'RUEDA GRIS' },
    { id: 'dodge', n: 5, name: 'AVENIDA DEL DERRUMBE', hud: 'MUNDO 5: AVENIDA DEL DERRUMBE', prisma: 'PRISMA NARANJA', color: '#ff9a3c',
      desc: 'Esquivá los chorros del Camión Hidrante y devolvele color.', boss: 'EL CAMIÓN HIDRANTE' },
    { id: 'plaza', n: 6, name: 'PLAZA DEL RELOJ', hud: 'MUNDO 6: PLAZA DEL RELOJ', prisma: 'PRISMA AZUL', color: '#4f7bff',
      desc: 'Cantá al ritmo con el pueblo y empujá el Muro de Escudos.', boss: 'CAPITÁN ENGRANAJE' },
    { id: 'surf', n: 7, name: 'BAHÍA DEL OCASO', hud: 'MUNDO 7: BAHÍA DEL OCASO', prisma: 'PRISMA DORADO', color: '#ffd23f',
      desc: 'Surfeá en dupla y bajá al dirigible del Barón.', boss: 'EL NUBARRÓN' },
  ];
  const worldIndex = (id) => WORLDS.findIndex((w) => w.id === id);

  // ---------- Historia ----------
  // Cada línea: [quién, texto]. Quién: NINA, TOBI, LULA, CHISPA, BARON, PUEBLO
  const STORY = {
    prologue: [
      ['NINA', '¡Che, miren el cielo! El atardecer se está poniendo gris...'],
      ['TOBI', 'No es el cielo, Nina. El Barón Gris se robó los siete Prismas del Arrebol.'],
      ['LULA', 'Sin Prismas no hay colores, ni música, ni olas lindas. ¡Inaceptable!'],
      ['CHISPA', '¡Bip! ¡Guau! Detecto el primer Prisma en la Costa Coral.'],
      ['NINA', 'Entonces arrancamos. ¡Todos a La Cotorra, que nos vamos de ruta!'],
    ],
    intro: {
      drive: [
        ['TOBI', 'La Cotorra está lista. Tocá IZQUIERDA o DERECHA para doblar.'],
        ['LULA', 'Hay gente esperando en la banquina. ¡Cada amigo que subimos suma un corazón!'],
        ['CHISPA', 'Ojo con los barriles grises: destiñen todo lo que tocan.'],
      ],
      swing: [
        ['NINA', 'El puente se cayó. ¡Vamos colgados de las lianas!'],
        ['CHISPA', 'Mantené apretado para agarrarte a un aro. Soltá para volar.'],
        ['TOBI', 'Si caés al río, volvés a la última bandera. ¡Sin miedo!'],
      ],
      run: [
        ['NINA', 'Qué frío... ¿y ese ruido de engranajes?'],
        ['CHISPA', '¡Es el Sabueso Gris! ¡Corré, Nina, corré!'],
        ['LULA', 'Tocá SALTAR para saltar (dos veces en el aire) y DESLIZAR para pasar por abajo.'],
      ],
      kart: [
        ['LULA', '¡Carrera nocturna! El Barón apostó el Prisma Violeta.'],
        ['TOBI', 'Mantené DERRAPE en las curvas y soltalo para el turbo. Chispas naranjas, turbo grande.'],
        ['NINA', 'Hay que llegar antes que Rueda Gris. ¡Tobi, vos cubrime!'],
      ],
      dodge: [
        ['TOBI', 'El Camión Hidrante tira chorros de gris. Si te toca, te destiñe.'],
        ['CHISPA', 'Arrastrá el dedo para moverte. Juntá latas de pintura.'],
        ['NINA', 'Con la barra llena, tocá LANZAR y le devolvemos los colores.'],
      ],
      plaza: [
        ['PUEBLO', '¡Los guardias del Barón no nos dejan entrar a la plaza!'],
        ['LULA', 'Nada frena a un pueblo que canta. Tocá cada carril justo cuando la nota llega a la línea.'],
        ['NINA', 'Cada nota a tiempo empuja el Muro de Escudos. ¡Vamos todos juntos!'],
      ],
      surf: [
        ['LULA', 'Última parada: la Bahía del Ocaso. El Barón está arriba, en su dirigible.'],
        ['NINA', 'Mantené la tabla inclinada como la ola. SALTAR en la cresta y mantenelo para girar.'],
        ['CHISPA', 'Cada truco carga la barra de color. ¡Llena, sale un arcoíris!'],
      ],
    },
    boss: {
      drive: [['TOBI', '¡La Aplanadora Gris! Juntá turbos y chocala por atrás tres veces.']],
      swing: [['CHISPA', '¡La Grúa Gris viene por nosotros! ¡No pares de volar!']],
      run: [['NINA', '¡El Sabueso se subió a los techos! Juntá las 3 campanas y llegá a la torre.']],
      kart: [['LULA', 'Última vuelta. ¡Rueda Gris está tirando manchas de aceite!']],
      dodge: [['TOBI', '¡El camión se enojó! Llená la barra y tirale con todo.']],
      plaza: [['PUEBLO', '¡Llegó el Capitán Engranaje! Esta canción va más rápido...']],
      surf: [['BARON', '¡Ja! ¡Nadie le pinta la cara al Nubarrón!']],
    },
    outro: {
      drive: [
        ['NINA', '¡El Prisma Coral! Miren cómo vuelve el rosa al cielo.'],
        ['TOBI', 'Próxima parada: la Garganta de las Cascadas. Ahí no llega la ruta...'],
        ['LULA', '¿Llegamos ya? ¡Sigamos, sigamos!'],
      ],
      swing: [
        ['CHISPA', '¡Prisma Esmeralda recuperado! El río vuelve a ser verde.'],
        ['TOBI', 'Dicen que en el Pueblo Escarcha el Barón dejó un perro guardián.'],
        ['CHISPA', '¿Un perro? Acá el único perro soy yo. ¡Bip!'],
      ],
      run: [
        ['NINA', '¡Las campanas sonaron y el Sabueso se quedó dormido!'],
        ['LULA', 'Prisma Celeste. Ahora el cielo de noche brilla. ¡Y hay carrera en el Circuito Neón!'],
      ],
      kart: [
        ['TOBI', '¡Ganamos! ¡Chocala, Nina!'],
        ['NINA', '¡Chocala! Prisma Violeta para la banda.'],
        ['CHISPA', 'Rastreo el próximo Prisma en la Avenida del Derrumbe. Huele a manguera...'],
      ],
      dodge: [
        ['TOBI', 'El camión quedó pintado de mil colores. ¡Más lindo que nunca!'],
        ['NINA', 'Prisma Naranja. El pueblo nos espera en la Plaza del Reloj.'],
      ],
      plaza: [
        ['PUEBLO', '¡El muro cayó! ¡Los guardias se pusieron a bailar!'],
        ['LULA', 'Prisma Azul. Falta uno solo: el Dorado, el del atardecer.'],
        ['NINA', 'El Barón huyó a la Bahía del Ocaso. Vamos a terminar esto.'],
      ],
      surf: [
        ['BARON', '¡Basta, basta! Me rindo...'],
      ],
    },
    ending: [
      ['NINA', 'Barón... ¿por qué te llevaste los colores?'],
      ['BARON', 'Porque yo nunca los pude ver. Para mí todo fue siempre gris. Quería que el mundo fuera como yo lo veo.'],
      ['TOBI', 'Uh... nadie lo sabía.'],
      ['LULA', 'Tobi, ¿y si armamos unas gafas con los pedacitos de Prisma que juntamos?'],
      ['TOBI', 'Dame un minuto... ¡Listo! Gafas Prisma, modelo único.'],
      ['BARON', '¿Eso es... el naranja? ¿Y eso rosa es el cielo? Es... hermoso.'],
      ['CHISPA', '¡Bip! Nivel de color del Arrebol: cien por ciento.'],
      ['BARON', 'Perdón, banda. Déjenme ayudar a pintar el mundo de nuevo.'],
      ['NINA', 'Subí a La Cotorra, Barón. La ruta sigue... y nunca termina.'],
    ],
    postEnding: [
      ['CHISPA', '¡Desbloqueaste la RUTA INFINITA y el DESAFÍO DEL DÍA!'],
      ['BARON', 'Y ahora me podés elegir en la Tienda. ¡Cada día pinto una ruta nueva para ustedes!'],
    ],
  };

  const SPEAKERS = {
    NINA: { name: 'NINA' }, TOBI: { name: 'TOBI' }, LULA: { name: 'LULA' },
    CHISPA: { name: 'CHISPA' }, BARON: { name: 'BARÓN GRIS' }, PUEBLO: { name: 'EL PUEBLO' },
  };

  // ---------- Partida guardada ----------
  const SAVE_VERSION = 1;
  function defaultSave() {
    return {
      v: SAVE_VERSION,
      coins: 0, totalCoins: 0,
      story: { started: false, done: [], ended: false },
      stars: {}, best: {},
      endless: { best: 0, bestStage: 0, runs: 0 },
      daily: { date: '', best: 0, played: 0, streak: 0, lastWin: '' },
      owned: ['char_nina', 'fit_nina_0', 'fit_tobi_0', 'fit_lula_0', 'fit_chispa_0', 'fit_baron_0'],
      sel: { char: 'nina', fit: { nina: 0, tobi: 0, lula: 0, chispa: 0, baron: 0 } },
      ach: {},
      stats: { plays: 0, wins: 0, deaths: 0, friends: 0, gems: 0, drifts: 0, perfects: 0, tricks: 0, jumps: 0, bossWins: 0, kartFirst: 0, noHit: 0, maxCombo: 0 },
      settings: { music: true, sfx: true, vib: true, easy: false },
    };
  }
  function migrate(raw) {
    const d = defaultSave();
    if (!raw || typeof raw !== 'object') return d;
    const out = Object.assign(d, raw);
    out.story = Object.assign(defaultSave().story, raw.story || {});
    out.endless = Object.assign(defaultSave().endless, raw.endless || {});
    out.daily = Object.assign(defaultSave().daily, raw.daily || {});
    out.stats = Object.assign(defaultSave().stats, raw.stats || {});
    out.settings = Object.assign(defaultSave().settings, raw.settings || {});
    out.sel = Object.assign(defaultSave().sel, raw.sel || {});
    out.sel.fit = Object.assign(defaultSave().sel.fit, (raw.sel && raw.sel.fit) || {});
    out.owned = Array.from(new Set([...(defaultSave().owned), ...((raw.owned) || [])]));
    if (!Array.isArray(out.story.done)) out.story.done = [];
    out.story.done = out.story.done.filter((id) => worldIndex(id) >= 0);
    out.v = SAVE_VERSION;
    return out;
  }

  // Progreso de historia
  function nextStoryWorld(save) {
    for (const w of WORLDS) if (!save.story.done.includes(w.id)) return w.id;
    return null;
  }
  function isWorldUnlocked(save, id) {
    const i = worldIndex(id);
    if (i <= 0) return true;
    return save.story.done.includes(WORLDS[i - 1].id);
  }
  function endlessUnlocked(save) { return !!save.story.ended; }

  // ---------- Resultado de un nivel ----------
  // result: {win, score, coins, hpLeft, maxHp, extra}
  function starsFor(result) {
    if (!result.win) return 0;
    let s = 1;
    if (result.hpLeft >= Math.ceil(result.maxHp / 2)) s++;
    if (result.hpLeft >= result.maxHp || (result.extra && result.extra.perfect)) s++;
    return Math.min(3, s);
  }
  function applyResult(save, worldId, result, ctx) {
    ctx = ctx || {};
    const notes = [];
    save.stats.plays++;
    save.coins += result.coins | 0;
    save.totalCoins += result.coins | 0;
    if (!result.win) { save.stats.deaths++; return { notes, stars: 0, newBest: false }; }
    save.stats.wins++;
    save.stats.bossWins++;
    if (result.hpLeft >= result.maxHp) save.stats.noHit++;
    const stars = starsFor(result);
    let newBest = false;
    if (!ctx.endless && !ctx.daily) {
      if ((save.stars[worldId] || 0) < stars) save.stars[worldId] = stars;
      if ((save.best[worldId] || 0) < result.score) { save.best[worldId] = result.score; newBest = true; }
      if (ctx.story && !save.story.done.includes(worldId)) { save.story.done.push(worldId); notes.push('prisma'); }
      if (ctx.story && save.story.done.length === WORLDS.length && !save.story.ended) { save.story.ended = true; notes.push('ending'); }
    }
    return { notes, stars, newBest };
  }

  // ---------- Dificultad ----------
  // d: 0 = fácil (historia), sube en la Ruta Infinita. Devuelve multiplicadores suaves.
  function diff(d) {
    d = Math.max(0, d || 0);
    return {
      d,
      speed: 1 + Math.min(0.9, d * 0.12),
      density: 1 + Math.min(1.6, d * 0.2),
      bossHp: 1 + Math.floor(d / 2),
      lenScale: 1,
    };
  }

  // ---------- Ruta Infinita ----------
  // Etapa i: mundo al azar sin repetir el anterior, dificultad creciente, nivel corto.
  function endlessStage(seed, i) {
    const r = makeRng((seed >>> 0) + i * 7919);
    let prev = i > 0 ? endlessStage(seed, i - 1).world : null;
    let w;
    do { w = r.pick(WORLDS).id; } while (w === prev);
    return { world: w, difficulty: 1 + i * 0.45, seed: (seed + i * 104729) >>> 0, short: true };
  }
  function endlessScore(stageScores) { return stageScores.reduce((a, b) => a + b, 0); }

  // ---------- Desafío del Día ----------
  const MODS = [
    { id: 'rapido', name: 'TODO MÁS RÁPIDO', speed: 1.25 },
    { id: 'uncorazon', name: 'UN SOLO CORAZÓN', hp: 1 },
    { id: 'monedas', name: 'MONEDAS DOBLES', coins: 2 },
    { id: 'denso', name: 'DOBLE PELIGRO', density: 1.5 },
    { id: 'gigante', name: 'JEFE GIGANTE', bossHp: 2 },
  ];
  function dateKey(date) {
    const d = date || new Date();
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  }
  function dailyChallenge(key) {
    const r = makeRng('prisma-' + key);
    const world = r.pick(WORLDS).id;
    const mods = [];
    const pool = MODS.slice();
    const n = r.int(1, 2);
    for (let i = 0; i < n; i++) mods.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
    return { key, world, mods, seed: hashStr('dia-' + key), difficulty: 2 + r.int(0, 2) };
  }
  function applyDaily(save, key, score, win) {
    save.daily.played++;
    let newBest = false;
    if (save.daily.date !== key) { save.daily.date = key; save.daily.best = 0; }
    if (score > save.daily.best) { save.daily.best = score; newBest = true; }
    if (win && save.daily.lastWin !== key) {
      const y = new Date(key + 'T12:00:00'); y.setDate(y.getDate() - 1);
      save.daily.streak = save.daily.lastWin === dateKey(y) ? save.daily.streak + 1 : 1;
      save.daily.lastWin = key;
      save.coins += 50; save.totalCoins += 50;
    }
    return { newBest };
  }

  // ---------- Tienda ----------
  const CHARS = [
    { id: 'nina', name: 'NINA', price: 0 },
    { id: 'tobi', name: 'TOBI', price: 150 },
    { id: 'lula', name: 'LULA', price: 150 },
    { id: 'chispa', name: 'CHISPA', price: 300 },
    { id: 'baron', name: 'BARÓN GRIS', price: 500, needsEnding: true },
  ];
  const FIT_NAMES = ['CLÁSICO', 'ATARDECER', 'ESMERALDA', 'NEÓN', 'DORADO'];
  const FIT_PRICES = [0, 80, 120, 200, 400];
  function shopItems() {
    const items = [];
    for (const c of CHARS) items.push({ id: 'char_' + c.id, kind: 'char', char: c.id, name: c.name, price: c.price, needsEnding: !!c.needsEnding });
    for (const c of CHARS) for (let i = 1; i < FIT_NAMES.length; i++)
      items.push({ id: `fit_${c.id}_${i}`, kind: 'fit', char: c.id, fit: i, name: `${c.name}: ${FIT_NAMES[i]}`, price: FIT_PRICES[i] });
    return items;
  }
  function buy(save, id) {
    const it = shopItems().find((x) => x.id === id);
    if (!it) return { ok: false, err: 'NO EXISTE' };
    if (save.owned.includes(id)) return { ok: false, err: 'YA ES TUYO' };
    if (it.needsEnding && !save.story.ended) return { ok: false, err: 'TERMINÁ LA HISTORIA' };
    if (it.kind === 'fit' && !save.owned.includes('char_' + it.char)) return { ok: false, err: 'PRIMERO EL PERSONAJE' };
    if (save.coins < it.price) return { ok: false, err: 'FALTAN MONEDAS' };
    save.coins -= it.price;
    save.owned.push(id);
    return { ok: true };
  }

  // ---------- Logros ----------
  const ACH = [
    { id: 'start', name: 'ARRANCAMOS', desc: 'Empezá la historia.', test: (s) => s.story.started },
    { id: 'w1', name: 'CORAL', desc: 'Recuperá el Prisma Coral.', test: (s) => s.story.done.includes('drive') },
    { id: 'w2', name: 'ESMERALDA', desc: 'Recuperá el Prisma Esmeralda.', test: (s) => s.story.done.includes('swing') },
    { id: 'w3', name: 'CELESTE', desc: 'Recuperá el Prisma Celeste.', test: (s) => s.story.done.includes('run') },
    { id: 'w4', name: 'VIOLETA', desc: 'Recuperá el Prisma Violeta.', test: (s) => s.story.done.includes('kart') },
    { id: 'w5', name: 'NARANJA', desc: 'Recuperá el Prisma Naranja.', test: (s) => s.story.done.includes('dodge') },
    { id: 'w6', name: 'AZUL', desc: 'Recuperá el Prisma Azul.', test: (s) => s.story.done.includes('plaza') },
    { id: 'end', name: 'EL ARREBOL', desc: 'Terminá la historia.', test: (s) => s.story.ended },
    { id: 'stars', name: 'CONSTELACIÓN', desc: 'Conseguí 3 estrellas en los 7 mundos.', test: (s) => WORLDS.every((w) => (s.stars[w.id] || 0) >= 3) },
    { id: 'rich', name: 'BOLSILLO LLENO', desc: 'Juntá 1000 monedas en total.', test: (s) => s.totalCoins >= 1000 },
    { id: 'rich2', name: 'MAGNATE', desc: 'Juntá 5000 monedas en total.', test: (s) => s.totalCoins >= 5000 },
    { id: 'friends', name: 'LA COTORRA LLENA', desc: 'Subí 30 amigos en la ruta.', test: (s) => s.stats.friends >= 30 },
    { id: 'gems', name: 'BRILLITOS', desc: 'Juntá 50 gemas.', test: (s) => s.stats.gems >= 50 },
    { id: 'drift', name: 'REY DEL DERRAPE', desc: 'Hacé 25 turbos de derrape.', test: (s) => s.stats.drifts >= 25 },
    { id: 'kart1', name: 'PRIMER PUESTO', desc: 'Ganá el Circuito Neón en primer lugar.', test: (s) => s.stats.kartFirst >= 1 },
    { id: 'perf', name: 'OÍDO ABSOLUTO', desc: 'Hacé 200 notas perfectas.', test: (s) => s.stats.perfects >= 200 },
    { id: 'combo', name: 'CORO INFINITO', desc: 'Llegá a un combo de 50.', test: (s) => s.stats.maxCombo >= 50 },
    { id: 'tricks', name: 'TABLISTA', desc: 'Hacé 30 trucos de surf.', test: (s) => s.stats.tricks >= 30 },
    { id: 'nohit', name: 'INTOCABLE', desc: 'Ganá un mundo sin perder corazones.', test: (s) => s.stats.noHit >= 1 },
    { id: 'endless5', name: 'RUTERO', desc: 'Llegá a la etapa 5 de la Ruta Infinita.', test: (s) => s.endless.bestStage >= 5 },
    { id: 'endless10', name: 'RUTA SIN FIN', desc: 'Llegá a la etapa 10 de la Ruta Infinita.', test: (s) => s.endless.bestStage >= 10 },
    { id: 'daily', name: 'TODOS LOS DÍAS', desc: 'Ganá 3 Desafíos del Día seguidos.', test: (s) => s.daily.streak >= 3 },
    { id: 'shop', name: 'A LA MODA', desc: 'Comprá un traje nuevo.', test: (s) => s.owned.some((o) => /^fit_.*_[1-9]$/.test(o)) },
    { id: 'baron', name: 'NUEVO AMIGO', desc: 'Sumá al Barón Gris a la banda.', test: (s) => s.owned.includes('char_baron') },
  ];
  function checkAch(save) {
    const fresh = [];
    for (const a of ACH) if (!save.ach[a.id] && a.test(save)) { save.ach[a.id] = 1; fresh.push(a); }
    return fresh;
  }

  // ---------- Ritmo ----------
  const JUDGE = { perfect: 0.07, good: 0.14 };
  function judge(dt) {
    const a = Math.abs(dt);
    if (a <= JUDGE.perfect) return 'perfect';
    if (a <= JUDGE.good) return 'good';
    return 'miss';
  }
  // Partitura determinista: notas en 3 carriles
  function makeChart(seed, bpm, bars, density) {
    const r = makeRng(seed);
    const beat = 60 / bpm;
    const notes = [];
    let lastLane = 1;
    for (let b = 0; b < bars * 4; b++) {
      const t = b * beat;
      if (b % 4 === 0 || r.chance(0.55 * density)) {
        let lane = r.int(0, 2);
        if (lane === lastLane && r.chance(0.5)) lane = (lane + 1) % 3;
        notes.push({ t, lane }); lastLane = lane;
      }
      if (density > 1.1 && r.chance(0.35 * (density - 1))) notes.push({ t: t + beat / 2, lane: r.int(0, 2) });
    }
    notes.sort((a, b) => a.t - b.t);
    // no dos notas en el mismo carril a menos de media negra
    const out = [];
    const lastT = [-9, -9, -9];
    for (const n of notes) if (n.t - lastT[n.lane] >= beat / 2 - 1e-6) { out.push(n); lastT[n.lane] = n.t; }
    return out;
  }

  // ---------- Péndulo (lianas) ----------
  function pendulumStep(p, dt, g, damping) {
    const acc = -(g / p.len) * Math.sin(p.theta) - damping * p.omega;
    p.omega += acc * dt;
    p.theta += p.omega * dt;
    return p;
  }

  // ---------- Formato ----------
  function fmtNum(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  return {
    mulberry32, hashStr, makeRng, clamp, lerp,
    WORLDS, worldIndex, STORY, SPEAKERS,
    defaultSave, migrate, nextStoryWorld, isWorldUnlocked, endlessUnlocked,
    starsFor, applyResult, diff, endlessStage, endlessScore,
    MODS, dateKey, dailyChallenge, applyDaily,
    CHARS, FIT_NAMES, FIT_PRICES, shopItems, buy,
    ACH, checkAch, JUDGE, judge, makeChart, pendulumStep, fmtNum,
  };
});
