// Geräusche aus dem Synthesizer des Browsers. Keine Audiodateien.
(function (G) {
  const KL = G.KL = G.KL || {};
  let ctx = null, fire = null, on = false;
  const ready = () => { if (!on) return null; try { ctx = ctx || new (G.AudioContext || G.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; } };
  function noise(t, dur, freq, vol) {
    const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    n.buffer = b; n.connect(f).connect(g).connect(ctx.destination); n.start(t);
  }
  function tone(t, freq, dur, vol, type, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  const fx = {
    wurf: t => [0, .09, .17, .28, .42, .6].forEach((d, i) => noise(t + d, .06, 1800 + i * 240, .5)),
    treffer: t => { noise(t, .16, 420, .9); tone(t, 150, .16, .25, 'triangle', 60); },
    daneben: t => noise(t, .18, 3000, .12),
    heilung: t => [523, 659, 784].forEach((f, i) => tone(t + i * .08, f, .35, .09)),
    erfolg: t => [392, 523, 659].forEach((f, i) => tone(t + i * .07, f, .3, .09, 'triangle')),
    fehl: t => [220, 185].forEach((f, i) => tone(t + i * .13, f, .3, .1, 'triangle')),
    muenze: t => { tone(t, 1900, .18, .06); tone(t + .06, 2500, .25, .05); },
    glocke: t => [110, 220, 277, 330, 550].forEach((f, i) => tone(t, f, 3.2 - i * .4, .13 / (i + 1))),
    aufstieg: t => [392, 494, 587, 784].forEach((f, i) => tone(t + i * .1, f, .5, .1, 'triangle'))
  };
  function ambience(play) {
    if (!play || !on) { if (fire) { clearInterval(fire); fire = null; } return; }
    if (fire || !ready()) return;
    fire = setInterval(() => { if (Math.random() < .55) noise(ctx.currentTime, .03 + Math.random() * .05, 900 + Math.random() * 2600, .05 + Math.random() * .1); }, 130);
  }
  KL.sound = { play: n => { if (ready()) fx[n](ctx.currentTime); }, set: v => { on = !!v; if (!on) ambience(false); }, ambience };
})(globalThis);
