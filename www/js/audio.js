/* Audio chiptune procedural con WebAudio: efectos y música por mundo. */
'use strict';
const AU = (function () {
  let ctx = null, master = null, musGain = null, sfxGain = null, noiseBuf = null;
  let song = null, songTimer = null, nextT = 0, step = 0;
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      musGain = ctx.createGain(); musGain.gain.value = 0.32; musGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (song) startSong(song, true);
    } catch (_) { ctx = null; }
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function tone(type, f0, f1, dur, vol, out, t) {
    if (!ctx) return;
    t = t || ctx.currentTime;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(gn); gn.connect(out || sfxGain); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, hp, out, t) {
    if (!ctx) return;
    t = t || ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(gn); gn.connect(out || sfxGain); s.start(t); s.stop(t + dur + 0.02);
  }
  const SFX = {
    coin: () => { tone('square', 988, 988, 0.06, 0.25); tone('square', 1319, 1319, 0.16, 0.25, null, ctx && ctx.currentTime + 0.06); },
    gem: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone('triangle', f, f, 0.12, 0.3, null, ctx && ctx.currentTime + i * 0.04)); },
    jump: () => tone('square', 300, 700, 0.14, 0.2),
    hit: () => { noise(0.25, 0.5, 300); tone('sawtooth', 220, 60, 0.3, 0.3); },
    heal: () => { [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.15, 0.3, null, ctx && ctx.currentTime + i * 0.07)); },
    boost: () => { tone('sawtooth', 200, 900, 0.35, 0.22); noise(0.3, 0.2, 2000); },
    select: () => tone('square', 660, 880, 0.07, 0.18),
    back: () => tone('square', 500, 300, 0.08, 0.18),
    blip: () => tone('square', 1200, 1200, 0.02, 0.07),
    boss: () => { [196, 185, 175, 165].forEach((f, i) => tone('sawtooth', f, f * 0.98, 0.25, 0.25, null, ctx && ctx.currentTime + i * 0.22)); },
    bosshit: () => { noise(0.35, 0.6, 150); tone('square', 150, 40, 0.4, 0.35); },
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, 0.18, 0.22, null, ctx && ctx.currentTime + i * 0.11)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, 0.3, 0.3, null, ctx && ctx.currentTime + i * 0.2)); },
    flag: () => { [784, 988, 1175].forEach((f, i) => tone('square', f, f, 0.1, 0.2, null, ctx && ctx.currentTime + i * 0.06)); },
    whoosh: () => noise(0.25, 0.25, 1200),
    splash: () => { noise(0.5, 0.45, 400); },
    throw: () => tone('triangle', 400, 1200, 0.2, 0.25),
    perfect: () => tone('square', 1568, 1568, 0.08, 0.15),
    good: () => tone('square', 1175, 1175, 0.06, 0.12),
    miss: () => tone('sawtooth', 160, 90, 0.12, 0.2),
    drift: () => noise(0.06, 0.08, 3000),
    rainbow: () => { [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => tone('triangle', f, f, 0.16, 0.25, null, ctx && ctx.currentTime + i * 0.05)); },
  };
  function sfx(name) { if (!ctx || !SAVE.settings.sfx) return; try { SFX[name] && SFX[name](); } catch (_) {} }

  // ---------- Música ----------
  // Cada canción: bpm, escala, progresión de acordes, patrón; se genera con semilla.
  const SONGS = {
    title: { bpm: 112, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, 5, 3, 4], lead: 'square', seed: 11 },
    map: { bpm: 100, root: 62, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 3], lead: 'triangle', seed: 12 },
    drive: { bpm: 132, root: 64, scale: [0, 2, 4, 7, 9], prog: [0, 5, 3, 4], lead: 'square', seed: 21 },
    swing: { bpm: 120, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], lead: 'triangle', seed: 22 },
    run: { bpm: 150, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], lead: 'square', seed: 23 },
    kart: { bpm: 140, root: 59, scale: [0, 3, 5, 7, 10], prog: [0, 5, 3, 6], lead: 'sawtooth', seed: 24 },
    dodge: { bpm: 144, root: 55, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 6, 4], lead: 'square', seed: 25 },
    surf: { bpm: 118, root: 65, scale: [0, 2, 4, 7, 9], prog: [0, 3, 4, 0], lead: 'triangle', seed: 27 },
    boss: { bpm: 156, root: 52, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 4], lead: 'sawtooth', seed: 31 },
    ending: { bpm: 92, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4], lead: 'triangle', seed: 41 },
  };
  function buildSong(def) {
    const r = L.makeRng(def.seed);
    const steps = 64; // 4 compases de 16 semicorcheas
    const lead = [], bass = [], drum = [];
    let deg = 0;
    for (let s = 0; s < steps; s++) {
      const bar = Math.floor(s / 16);
      const chord = def.prog[bar % def.prog.length];
      bass[s] = s % 4 === 0 ? def.root - 24 + def.scale[chord % def.scale.length] + (s % 8 === 4 ? 12 : 0) : null;
      if (s % 2 === 0 && r.chance(0.72)) {
        deg = L.clamp(deg + r.int(-2, 2), -2, def.scale.length + 2);
        const oct = Math.floor(deg / def.scale.length), idx = ((deg % def.scale.length) + def.scale.length) % def.scale.length;
        lead[s] = def.root + 12 * oct + def.scale[idx] + def.scale[chord % def.scale.length] * 0;
      } else lead[s] = null;
      drum[s] = s % 8 === 0 ? 'k' : s % 8 === 4 ? 's' : s % 2 === 0 ? 'h' : null;
    }
    return { def, lead, bass, drum, steps };
  }
  const built = {};
  function startSong(name, force) {
    if (song === name && !force && songTimer) return;
    song = name;
    if (songTimer) { clearInterval(songTimer); songTimer = null; }
    if (!ctx || !name || !SONGS[name]) return;
    built[name] = built[name] || buildSong(SONGS[name]);
    nextT = ctx.currentTime + 0.05; step = 0;
    songTimer = setInterval(schedule, 50);
  }
  function stopSong() { song = null; if (songTimer) { clearInterval(songTimer); songTimer = null; } }
  function schedule() {
    if (!ctx || !song) return;
    const b = built[song]; const spb = 60 / b.def.bpm / 4;
    while (nextT < ctx.currentTime + 0.15) {
      if (SAVE.settings.music) {
        const s = step % b.steps;
        if (b.lead[s] != null) tone(b.def.lead, mtof(b.lead[s]), null, spb * 1.8, 0.12, musGain, nextT);
        if (b.bass[s] != null) tone('triangle', mtof(b.bass[s]), null, spb * 3.5, 0.3, musGain, nextT);
        if (b.drum[s] === 'k') tone('sine', 150, 40, 0.12, 0.5, musGain, nextT);
        else if (b.drum[s] === 's') noise(0.1, 0.2, 1500, musGain, nextT);
        else if (b.drum[s] === 'h') noise(0.03, 0.06, 6000, musGain, nextT);
      }
      nextT += spb; step++;
    }
  }
  // Nota suelta para el modo ritmo (sincronizada con el reloj del juego)
  function note(midi, type, dur, vol) { if (!ctx || !SAVE.settings.music) return; tone(type || 'square', mtof(midi), null, dur || 0.15, vol || 0.15, musGain); }
  function drum(kind) { if (!ctx || !SAVE.settings.music) return; if (kind === 'k') tone('sine', 150, 40, 0.12, 0.5, musGain); else if (kind === 's') noise(0.1, 0.2, 1500, musGain); else noise(0.03, 0.06, 6000, musGain); }
  return { unlock, sfx, startSong, stopSong, note, drum, get ctx() { return ctx; } };
})();
