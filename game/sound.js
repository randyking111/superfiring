// Battleship Designer sound kit: every sound is made in code (Web Audio), no recordings.
// const K = BSD_SOUND(audioContext); K.gun({mm:356, n:4, dist:9000, pan:-0.3, delay:2});
// dist = meters from the listener, pan = -1 (left) to 1 (right), delay = seconds before it is heard.
// Drawing and listening only: it uses Math.random and must never touch the battle's own random numbers.
window.BSD_SOUND = ctx => {
  const R = ctx.sampleRate, rnd = (a, b) => a + (b - a) * Math.random(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const node = (type, set = {}, to) => { const n = ctx['create' + type](); for (const k in set) n[k] && n[k].setValueAtTime ? n[k].value = set[k] : n[k] = set[k]; if (to) n.connect(to); return n; };
  // ---- noise and echo, made once ----
  const noiseBuf = (sec, brown) => { const b = ctx.createBuffer(1, sec * R, R), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < d.length; i++){ const w = Math.random() * 2 - 1; if (brown){ l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    const f = Math.floor(R * 0.05); for (let i = 0; i < f; i++) d[i] = d[i] * i / f + d[d.length - f + i] * (1 - i / f); // no click where the loop closes
    return b; };
  const WHITE = noiseBuf(5), BROWN = noiseBuf(7, true);
  const echo = (() => { const b = ctx.createBuffer(2, 4 * R, R); for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let l = 0;
    for (let i = 0; i < d.length; i++){ const t = i / R, k = 0.5 * Math.exp(-t * 2) + 0.03; l += k * ((Math.random() * 2 - 1) - l); d[i] = l * Math.exp(-t * 1.5) * Math.min(1, t / 0.04); } } return b; })();
  // ---- output: mix, small-speaker help, compressor, soft limit, volume ----
  const curve = k => { const c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = Math.tanh((i / 1024 - 1) * k) / Math.tanh(k); return c; };
  const vol = node('Gain', {gain:0.8}, ctx.destination), limit = node('WaveShaper', {curve:curve(1.6)}, vol);
  const comp = node('DynamicsCompressor', {threshold:-16, knee:12, ratio:5, attack:0.004, release:0.3}, limit), mix = node('Gain', {gain:0.8}, comp);
  // overtones of the deep notes, for speakers that cannot play the notes themselves
  const small = node('Gain', {gain:0}, comp), hp = node('BiquadFilter', {type:'highpass', frequency:130}, small), bend = node('WaveShaper', {curve:Float32Array.from({length:2049}, (_, i) => { const x = i / 1024 - 1; return Math.tanh(5 * x) * 0.6 + x * x * 0.8 - 0.1; })}, hp);
  mix.connect(node('BiquadFilter', {type:'lowpass', frequency:160}, bend));
  const wet = node('Gain', {gain:0.9}, mix), rev = node('Convolver', {buffer:echo}, wet), bed = node('Gain', {gain:0.3}, mix);
  let bus, busWet; const newBus = () => { bus = node('Gain', {gain:1}, mix); busWet = node('Gain', {gain:1}, rev); }; newBus();
  // ---- voices ----
  let live = [];
  const room = (t, len, weight) => { const now = ctx.currentTime; live = live.filter(v => v.end > now); if (live.filter(v => v.t < t + len && v.end > t).length >= (weight > 0.5 ? 26 : 14)) return false; live.push({t, end:t + len}); return true; };
  // far sounds are quieter and duller, with more roll in them; loudness falls off more gently than in nature so a distant ship is still heard
  const place = (o, t, len) => { const d = Math.max(20, o.dist || 20), g = Math.pow(1 + d / 250, -0.48);
    const out = node('Gain', {gain:g}), air = node('BiquadFilter', {type:'lowpass', frequency:clamp(17000 / (1 + d / 700), 260, 17000), Q:0.3}, out);
    if (ctx.createStereoPanner){ const p = node('StereoPanner', {pan:clamp(o.pan || 0, -1, 1) * 0.8}, bus); out.connect(p); } else out.connect(bus);
    const s = node('Gain', {gain:clamp(0.12 + d / 9000, 0.12, 0.9)}, busWet); out.connect(s);
    return Object.assign(air, {d, near:clamp(1 - d / 2500, 0, 1), far:clamp(d / 8000, 0, 1)}); };
  const env = (to, t, peak, att, hold, dec) => { const g = node('Gain', {gain:0}, to), p = g.gain; p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + att); p.setValueAtTime(Math.max(peak, 0.0002), t + att + hold); p.exponentialRampToValueAtTime(0.0001, t + att + hold + dec); g.end = t + att + hold + dec; return g; };
  const noise = (to, t, buf = WHITE, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, Math.random() * (buf.duration - 0.1)); return s; };
  const burst = (to, t, {peak, att = 0.003, hold = 0, dec, f0, f1, type = 'lowpass', q = 0.6, buf, rate}) => { const g = env(to, t, peak, att, hold, dec), f = node('BiquadFilter', {type, Q:q}, g); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1 || f0, t + att + hold + dec * 0.7); noise(f, t, buf, rate).stop(g.end + 0.05); };
  const tone = (to, t, {peak, att = 0.004, dec, f0, f1, type = 'sine', drop = 0.35}) => { const g = env(to, t, peak, att, 0, dec), o = node('Oscillator', {type}, g); o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec * drop); o.start(t); o.stop(g.end + 0.05); };
  const at = o => ctx.currentTime + 0.02 + (o.delay || 0);
  // steel: tones that do not line up, so it clangs instead of singing
  const steel = (to, t, f, peak, dec) => [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.42].forEach((m, i) => tone(to, t + rnd(0, 0.006), {peak:peak / (1 + i * 0.55), dec:dec / (1 + i * 0.35), f0:f * m * rnd(0.985, 1.015)}));
  // ---- the blast itself, worked out sample by sample ----
  // A sharp pressure wave (rises at once, dies away, dips below zero) with torn noise in six bands, high ones dying first, then a long uneven roll with echoes.
  // No steady or sliding note anywhere: that is what makes a synthetic gun sound like a drum (the first version did).
  // c = caliber / 406 mm; n = barrels, close enough together to be one ragged blow; far 0 to 1.
  // The 10 ms wave of a 16-inch gun is measured at the muzzle (NSWC TR 88-407); everything else is judged. Randy chose this version by ear, 23 Dec 2026.
  // On its own (no outside names), because a worker runs it from its text. R = samples a second.
  function blastData(R, c, n, far){
    const rnd = (a, b) => a + (b - a) * Math.random(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sr = R / 44100;
    const len = Math.ceil((2.5 + 4.5 * Math.pow(c, 0.7) + 1.5 * far) * R), y = new Float32Array(len), body = Math.ceil(Math.min(len, R * (0.5 + 2.2 * Math.pow(c, 0.6) + 0.3)));
    const shots = Array.from({length:n}, (_, i) => i ? Math.floor(rnd(0.004, Math.min(0.06, 0.015 + 0.006 * n)) * R) : 0).sort((a, b) => a - b), g = 1 / Math.pow(n, 0.55), co = f => 1 - Math.exp(-2 * Math.PI * Math.min(f, R * 0.45) / R);
    const T = 0.0103 * c * (1 + 0.8 * far) * R; for (const s of shots){ const a = 3 * g * rnd(0.8, 1.1); for (let i = 0; i < T * 7 && s + i < len; i++) y[s + i] += a * (1 - i / T) * Math.exp(-1.1 * i / T); }
    const fs = Math.pow(c, -0.4), ts = Math.pow(c, 0.55);
    for (const [lo, hi, a, tau] of [[22, 75, 2.2, 0.3], [75, 190, 2.0, 0.22], [190, 480, 1.7, 0.15], [480, 1200, 1.6, 0.11], [1200, 3500, 1.9, 0.055], [3500, 11000, 2.2, 0.026]]){
      const h = co(hi * fs), l = co(lo * fs), dec = Math.exp(-1 / (tau * ts * (1 + 0.5 * far) * R)), k = a * Math.sqrt(9000 / (hi * fs)) * Math.sqrt(sr) * 0.62; let e = 0, p = 0, q = 0, u = 0, v = 0, si = 0;
      for (let i = 0; i < body; i++){ while (si < n && shots[si] === i){ e += g; si++; } e *= dec; p += h * (Math.random() * 2 - 1 - p); q += h * (p - q); u += l * (q - u); v += l * (q - u - v); y[i] += k * e * (q - u - v); } }
    for (let i = 0; i < body; i++) y[i] = Math.tanh(1.5 * y[i]);
    // the roll: low noise swelling and sinking, and a few dull echoes of the blow
    const roll = new Float32Array(len), tau = (0.75 + 0.75 * c) * (1 + 0.5 * far) * R, slow = co(2.2); let a1 = 0, a2 = 0, b1 = 0, w = 0, w2 = 0;
    for (let i = 0; i < len; i++){ const x = Math.random() * 2 - 1, age = i / R, f = co((90 + 620 * Math.exp(-age / 0.7)) * fs); a1 += f * (x - a1); a2 += f * (a1 - a2); b1 += 0.0035 / sr * (a2 - b1); w += slow * (Math.random() * 2 - 1 - w); w2 += slow * (w - w2);
      roll[i] = (a2 - b1) * Math.sqrt(1500 / (90 + 620 * Math.exp(-age / 0.7))) * Math.min(1, age / 0.06) * Math.exp(-i / tau) * (0.55 + clamp(Math.abs(w2) * 75 * Math.sqrt(sr), 0, 1.2)); }
    let m = 0; for (let i = 0; i < Math.min(len, R); i++) m += roll[i] * roll[i]; m = (0.05 + 0.09 * far) * (0.6 + 0.4 * c) / Math.sqrt(m / R + 1e-9);
    for (let i = 0; i < len; i++) y[i] += roll[i] * m;
    for (let j = 0; j < 7; j++){ const d = Math.floor(rnd(0.16, 1.9) * R), amp = 0.2 * Math.exp(-d / R / 1.1), f = co(rnd(200, 520)); let z = 0; for (let i = Math.min(len - 1 - d, Math.floor(R * 0.7)); i > 0; i--) { z += f * (y[i] - z); roll[i] = z; } for (let i = Math.min(len - 1 - d, Math.floor(R * 0.7)); i > 0; i--) y[i + d] += amp * roll[i]; }
    let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(y[i])); const cut = Math.floor(0.6 * R); for (let i = 0; i < len; i++) y[i] *= 0.95 / pk * Math.min(1, (len - i) / cut);
    return y; }
  // Kept blasts: calibers in steps of an eighth (played a little faster or slower to fit), 1, 2, 5 or 9 barrels, near or far, two takes of each.
  // Far ones have no high notes left, so half the samples will do. Anything asked for ahead (prepare) is made in a worker; the nearest one there is stands in until then.
  const made = new Map(), asked = new Set(), stepC = c => clamp(Math.round(c * 8) / 8, 0.25, 2), stepN = n => n > 6 ? 9 : n > 3 ? 5 : n > 1 ? 2 : 1, rateOf = far => far ? 22050 : 44100;
  const store = (key, y, r) => { const b = ctx.createBuffer(1, y.length, r); b.copyToChannel(y, 0); made.set(key, b); return b; };
  let worker = null; const make = (c, n, far) => blastData(rateOf(far), c, n, far ? 0.8 : 0.1);
  const ask = (c, n, far, i) => { const key = [c, n, far, i].join(); if (made.has(key) || asked.has(key)) return;
    if (!worker) try { worker = new Worker(URL.createObjectURL(new Blob([`${blastData}; onmessage = e => { const [key, r, c, n, far] = e.data, y = blastData(r, c, n, far); postMessage([key, r, y], [y.buffer]); }`], {type:'text/javascript'}))); worker.onmessage = e => { if (!made.has(e.data[0])) store(e.data[0], e.data[2], e.data[1]); asked.delete(e.data[0]); }; worker.onerror = () => { worker = 'none'; asked.clear(); }; } catch(e){ worker = 'none'; }
    if (worker !== 'none'){ asked.add(key); worker.postMessage([key, rateOf(far), c, n, far ? 0.8 : 0.1]); } };
  const take = (c0, n0, far) => { const c = stepC(c0), n = stepN(n0), f = far > 0.45 ? 1 : 0, i = Math.random() < 0.5 ? 0 : 1; let b = made.get([c, n, f, i].join()) || made.get([c, n, f, 1 - i].join()), q = c;
    if (!b){ if (made.size) ask(c, n, f, i); let best = 9; for (const [k, v] of made){ const [kc, kn, kf] = k.split(',').map(Number), d = Math.abs(kc - c) + (kn !== n ? 0.3 : 0) + (kf !== f ? 0.6 : 0); if (d < best && Math.abs(kc - c) < 0.6){ best = d; b = v; q = kc; } } }
    if (!b) b = store([c, n, f, i].join(), make(c, n, f), rateOf(f));
    return [b, Math.pow(q / Math.max(c0, 0.2), 0.5)]; };
  const shot = (to, t, c, n, peak) => { const s = ctx.createBufferSource(), g = node('Gain', {gain:peak}, to), [b, r] = take(c, n, to.far); s.buffer = b; s.playbackRate.value = r * rnd(0.95, 1.05); s.connect(g); s.start(t); };
  const blast = (to, t, k, peak) => shot(to, t, Math.pow(k, 0.87), 1, peak); // k = size, 1 for a 16-inch gun
  const water = (to, t, k, peak) => { // k = size of the column of water
    burst(to, t, {peak:peak * 0.8, att:0.006, dec:0.35 + 0.3 * k, f0:500, f1:60}); tone(to, t, {peak:peak * 0.5, dec:0.3 + 0.3 * k, f0:75, f1:32});
    burst(to, t + 0.03, {peak:peak * 0.45, att:0.18 + 0.3 * k, hold:0.2 * k, dec:1 + 1.2 * k, f0:900, f1:3200, type:'bandpass', q:0.5});
    burst(to, t + 1 + 0.9 * k, {peak:peak * 0.35, att:0.35, hold:0.2 * k, dec:1.2 + 1.2 * k, f0:4200, f1:1100, type:'bandpass', q:0.4}); };
  const K = {
    ctx,
    // make the blasts a battle will need, in the background. mms = calibers, soonest needed first
    prepare(mms){ const cs = [...new Set(mms.map(m => stepC(m / 406)))]; for (const i of [0, 1]) for (const c of cs) for (const n of c < 0.5 ? [2] : [5, 9]) for (const f of [0, 1]) ask(c, n, f, i); for (const i of [0, 1]) for (const f of [0, 1]) for (const c of [0.25, 0.75, 1.875]) ask(c, 1, f, i); },
    get waiting(){ return asked.size; },
    // a salvo: mm = caliber, n = barrels
    gun(o){ const k = clamp(Math.pow(o.mm / 406, 1.15), 0.02, 1.25), t = at(o), n = clamp(o.n || 1, 1, 12), len = 2 + 5 * k; if (!room(t, len, k)) return 0; const to = place(o, t, len); shot(to, t, o.mm / 406, Math.round(n), (0.3 + 0.7 * Math.pow(k, 0.6)) * Math.pow(n, 0.12)); return len; },
    // shells passing over or coming down; ends after sec seconds
    incoming(o){ const t = at(o), s = o.sec || 2.2; if (!room(t, s, 0.6)) return 0; const to = place(o, t, s), g = node('Gain', {gain:0}, to); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.75, t + s * 0.93); g.gain.exponentialRampToValueAtTime(0.0001, t + s);
      const wob = node('Gain', {gain:0.7}, g), lfo = node('Oscillator', {frequency:rnd(11, 15)}), dep = node('Gain', {gain:0.3}, wob.gain); lfo.connect(dep); lfo.start(t); lfo.stop(t + s);
      for (const [a, b, q, p] of [[420, 260, 1.2, 1], [1500, 800, 2.5, 0.5]]){ const f = node('BiquadFilter', {type:'bandpass', Q:q}, node('Gain', {gain:p}, wob)); f.connect(node('Gain', {gain:p}, wob)); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + s); noise(f, t).stop(t + s + 0.05); } return s; },
    // kg = shell weight
    splash(o){ const k = clamp(Math.sqrt((o.kg || 600) / 900), 0.2, 1.3), t = at(o), len = 3 + 3 * k; if (!room(t, len, k * 0.5)) return 0; water(place(o, t, len), t, k, 0.35 + 0.4 * k); return len; },
    // pen: true = goes through and bursts inside, false = stopped by the armor
    hit(o){ const k = clamp(Math.sqrt((o.kg || 600) / 900), 0.2, 1.3), t = at(o), len = 4.5; if (!room(t, len, 0.8)) return 0; const to = place(o, t, len);
      if (o.pen){ burst(to, t, {peak:0.5, att:0.001, dec:0.06, f0:3000, f1:900, type:'bandpass'}); steel(to, t, 105 + 60 * (1 - k), 0.35, 0.9); blast(Object.assign(to, {near:0}), t + 0.045, 0.75 * k, 0.8); burst(to, t + 0.5, {peak:0.18, att:0.3, dec:2.2, f0:260, f1:140, type:'bandpass', q:7, buf:BROWN}); }
      else { burst(to, t, {peak:0.7, att:0.001, dec:0.09, f0:6000, f1:1500, type:'bandpass', q:0.4}); steel(to, t, 190 + 130 * (1 - k), 0.6, 2.4); blast(to, t + 0.01, 0.3 * k, 0.5); for (let i = 0; i < 9; i++) steel(to, t + rnd(0.3, 1.8), rnd(900, 2200), 0.05, 0.15); } return len; },
    torpedo(o){ const t = at(o), len = 6; if (!room(t, len, 1)) return 0; const to = place(o, t, len); shot(Object.assign(node("BiquadFilter", {type:"lowpass", frequency:320}, to), {far:to.far}), t, 1.3, 1, 1); burst(to, t, {peak:0.8, att:0.02, dec:1.1, f0:380, f1:60}); steel(to, t + 0.03, 68, 0.3, 1.6); water(to, t + 0.12, 1.3, 0.75); return len; },
    // a magazine: a rush of flame, the burst, a long roll, wreckage falling in the sea
    magazine(o){ const t = at(o), len = 15; if (!room(t, len, 9)) live.push({t, end:t + len}); const to = place(o, t, len);
      burst(to, t, {peak:0.5, att:0.55, dec:0.25, f0:300, f1:1800, type:'bandpass', q:0.5}); const b = t + 0.62; [[0, 1], [0.13, 0.8], [0.42, 0.9], [0.95, 0.55]].forEach(([d, p]) => blast(to, b + d + rnd(0, 0.04), 2.1, p));
      burst(to, b + 0.2, {peak:1, att:0.5, hold:1, dec:9, f0:420, f1:60, buf:BROWN}); burst(to, b + 0.3, {peak:0.25, att:0.6, dec:5, f0:1600, f1:300, type:'bandpass', q:0.4});
      for (let i = 0; i < 22; i++) burst(to, b + rnd(3, 10), {peak:rnd(0.05, 0.22), att:0.008, dec:rnd(0.2, 0.8), f0:rnd(500, 2200), f1:rnd(200, 500), type:'bandpass', q:0.6}); return len; },
    // an electric bell-and-buzzer alarm of no particular navy
    alarm(o = {}){ const t = at(o), n = o.n || 8; if (!room(t, n * 0.3, 9)) return 0; const g = node('Gain', {gain:0.3}, bus), f = node('BiquadFilter', {type:'bandpass', frequency:1050, Q:0.8}, g);
      for (let i = 0; i < n; i++){ const e = env(f, t + i * 0.3, 0.55, 0.008, 0.15, 0.06); for (const [h, ty] of [[415, 'sawtooth'], [622, 'square']]){ const w = node('Oscillator', {type:ty, frequency:h}, e); w.start(t + i * 0.3); w.stop(e.end + 0.02); } } return n * 0.3; },
    // steady background, each 0 to 1; engine: 0 stopped, 1 full speed
    sea(v){ loops(); ease(B.sea, v * 0.5); ease(B.hiss, v * v * 0.13); ease(B.wind, v * v * 0.2); }, rain(v){ loops(); ease(B.rain, v * 0.16); },
    engine(v){ loops(); ease(B.eng, v ? 0.06 + v * 0.16 : 0); B.osc.forEach((o, i) => o.frequency.setTargetAtTime((20 + 26 * v) * [1, 2.02, 3][i], ctx.currentTime, 0.8)); B.whineF.frequency.setTargetAtTime(500 + 900 * v, ctx.currentTime, 0.8); },
    volume(v){ vol.gain.setTargetAtTime(v * v, ctx.currentTime, 0.03); }, smallSpeakers(on){ small.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05); },
    // drop everything that is sounding or still on its way (new battle, back to the designer)
    clear(){ for (const g of [bus, busWet]) { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => g.disconnect(), 600); } live = []; newBus(); },
    // seconds from flash to sound. mode: 'real', 'short' or 'none'; speed = how fast the battle runs
    delayOf(dist, mode = 'real', speed = 1){ const s = dist / 340; return (mode === 'none' ? 0 : mode === 'short' ? 0.6 * Math.sqrt(s) : s) / speed; }
  };
  let B; const ease = (g, v) => g.gain.setTargetAtTime(v, ctx.currentTime, 0.4);
  function loops(){ if (B) return; B = {}; const t = ctx.currentTime, sway = (g, hz, dep) => { const l = node('Oscillator', {frequency:hz}), d = node('Gain', {gain:dep}, g.gain); l.connect(d); l.start(t); };
    const bedOf = (type, f, q, buf, hz, dep) => { const out = node('Gain', {gain:0}, bed), s = node('Gain', {gain:1 - dep}, out); noise(node('BiquadFilter', {type, frequency:f, Q:q}, s), t, buf); if (hz) sway(s, hz, dep); return out; };
    B.sea = bedOf('lowpass', 480, 0.4, BROWN, 0.13, 0.35); B.hiss = bedOf('bandpass', 2600, 0.4, WHITE, 0.17, 0.5); B.wind = bedOf('bandpass', 520, 3, WHITE, 0.07, 0.45); B.rain = bedOf('highpass', 2400, 0.3, WHITE, 0, 0);
    B.eng = node('Gain', {gain:0}, bed); B.osc = [0.5, 0.35, 0.16].map((p, i) => { const o = node('Oscillator', {type:i ? 'triangle' : 'sine', frequency:20 * (i + 1)}, node('Gain', {gain:p}, B.eng)); o.start(t); return o; }); B.whineF = node('BiquadFilter', {type:'bandpass', frequency:600, Q:9}, node('Gain', {gain:0.25}, B.eng)); noise(B.whineF, t); noise(node('BiquadFilter', {type:'lowpass', frequency:140}, node('Gain', {gain:0.8}, B.eng)), t, BROWN); }
  return K;
};
