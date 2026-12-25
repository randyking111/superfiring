// "Seventy ships": the internment of the German fleet, 21 November 1918, seen from USS Texas. Opens with INTERN.open().
// The words come from claude/texas-internment-script.md in the project, unchanged. Words added here for buttons are marked NEW.
//
// How it stands beside the game
//   The picture is the battle's own view from a ship's bridge, moved up to the foremast. Nothing is fought: the battle is over before it starts (S.over), so no
//   step is ever run, and `place` puts every ship where she belongs in each frame. battle.js knows nothing about it.
//   The player's own design is never lent. It is put back before the battle view opens, and the home screen is asked for again at the end.
//   HMS Cardiff, her balloon, the Kaiser class, the hills, the flags and the lamps are simple shapes made here and handed to the battle as finished models.
//   Neither choice is stored.
//
// INTERN.open({done, out}): done is called after the scene is closed. out names the button that leaves it, and the last one. Returns false if it can't open now.
// To look at it alone, open the page with #internment at the end of the address.
window.__BSD_INTERN = api => {
  const {$, ST, CAM, SC, HM, LN, BT, BAT, M4, Geo, MK, GFX, R, LIGHTS, TEMPLATES, meshFromGeo, homeShow} = api;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rad = Math.PI / 180, smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  // ---------- the words ----------
  const FIVE = ['Seydlitz', 'Moltke', 'Hindenburg', 'Derfflinger', 'Von der Tann'], CALLED = 'You call the names, and somebody writes them down.';
  // do: the player must act before the words come. pick: the two answers, as [button, next card]. to: where Next goes, if not to the card below. hold: seconds before Next shows
  const CARDS = [
    {id:'0', title:'Seventy ships', time:'USS Texas, 21 November 1918, North Sea and Firth of Forth', text:'Walter Haines and Mike Dolan are invented. The ships, the day and the signal are real. Some ships shown here stand in for others.'},
    {id:'1', time:'04:00', text:'You are Walter Haines, nineteen, a lookout in USS Texas. The war stopped ten days ago. They have set the torpedo watch anyway.'},
    {id:'2', time:'Dawn', text:'The whole Grand Fleet is out, about 370 ships. The big ones sail in two long lines. You are in the northern one, right behind New York.'}, // NEW: Dawn
    {id:'3', text:'The haze is down. You can see five miles, maybe. Nobody is talking.', hold:4},
    {id:'4', time:'09:16', do:'Raise the glasses', text:'There is a balloon, low down. Under it comes a small gray cruiser, towing it on a wire. That is Cardiff. She is British.'},
    {id:'5', time:'09:18', text:'Battle stations. The big guns stay pointed fore and aft. The crews stand beside them and wait.'},
    {id:'6', time:'09:20', do:'Hold the glasses steady', text:'Something big comes out of the haze behind her. Then another, the same distance back. You have only seen these on cards.'},
    {id:'7', name:1, hint:'Tap each ship as she clears the haze.'},
    {id:'8', text:'This is the fleet you crossed an ocean to fight. Their guns point fore and aft, like yours. Their powder was left at home.', pick:[['Keep the glasses on Seydlitz', '8a'], ['Look along your own deck', '8b']]},
    {id:'8a', to:'9', back:'8', text:'She needs paint. She was at Jutland, and she got home. You look for men on her deck. You are too far off to see a face.'},
    {id:'8b', to:'9', back:'8', text:'Every man you can see is facing the same way. You had thought there would be cheering. There isn’t any.'},
    {id:'9', back:'8', text:'Nine battleships come next. Then cruisers. Then destroyers, until you stop counting. Seventy ships, and not one shot.'},
    {id:'10', time:'09:43', text:'New York turns, and Texas turns after her, right around. Now you are going back beside them, at twelve knots. They say it is all they can do.'},
    {id:'11', time:'Late morning', text:'A signal comes from Admiral Beatty. “The German flag will be hauled down at sunset to-day, Thursday.”'},
    {id:'12', time:'14:18', text:'Texas anchors in the Firth of Forth. The Germans lie farther out, with ships all around them.'},
    {id:'13', time:'15:30', text:'Beatty’s flagship comes in, and everybody cheers him. You do too. That part is easy.'},
    {id:'14', time:'Dusk', text:'Half an hour later the sun goes down. Out in the firth, seventy flags come down with it. You can’t see it from here.'},
    {id:'15', text:'Dolan comes up from the boiler rooms. He has been below all day. “Well?” he says. “What was it like?”', pick:[['“We won.”', '15a'], ['“It was quiet.”', '15b']]},
    {id:'15a', to:'c1', back:'15', text:'“We won,” you say. He grins, and waits for the rest. You can’t think what the rest is.'},
    {id:'15b', to:'c1', back:'15', text:'“It was quiet,” you say. He looks down the firth, but it is dark there now. “I’d have liked to see them,” he says.'},
    {id:'c1', back:'15', text:'The ships were interned, not surrendered: disarmed, and held until a peace treaty settled their fate. Nearly everyone there called it the surrender.',
      more:['Interned or surrendered?', 'The armistice said these ships would be disarmed and interned in neutral ports or, failing that, Allied ports. Only the submarines were to be surrendered. But no neutral port was found, the Allied crews stood ready to fire, and the German flags came down on a British admiral’s order. It looked like a surrender. New York’s own log used both words in one line.']},
    {id:'c2', text:'They were taken to Scapa Flow in Orkney. On 21 June 1919 their own admiral, Ludwig von Reuter, ordered them sunk. He feared the British were about to seize them.'},
    {id:'c3', text:'Of 74 ships, 52 went down, among them all five that Haines named. British guards opened fire that day. Nine Germans were killed and about 16 wounded.', last:1}
  ];
  const cardOf = id => CARDS.find(c => c.id === id);

  // ---------- the ships ----------
  // real: template and dated version. shape: drawn below. L, B: length and beam of a shape, for her wake
  const REAL = {Texas:['texas', '1918'], 'New York':['newyork', '1918'], Seydlitz:['seydlitz', '1918'], Moltke:['moltke', '1918'], Hindenburg:['hindenburg', '1918'], Derfflinger:['derfflinger', '1918'], 'Von der Tann':['vondertann', '1918'],
    'Kronprinz Wilhelm':['konig', '1918'], Bayern:['bayern', '1916'], Markgraf:['konig', '1918'], 'Grosser Kurfürst':['konig', '1918'], 'Queen Elizabeth':TEMPLATES.some(q => q.id === 'queenelizabeth') ? ['queenelizabeth', '1918'] : ['valiant', '1916']}; // König for three sisters. Until Queen Elizabeth is in the game, Valiant for her
  const NINE = ['Friedrich der Grosse', 'König Albert', 'Kaiser', 'Kronprinz Wilhelm', 'Kaiserin', 'Bayern', 'Markgraf', 'Prinzregent Luitpold', 'Grosser Kurfürst'], KAISERS = NINE.filter(n => !REAL[n]); // places 7 to 14 rest on one weak list
  const SHAPES = {Cardiff:[137, 13.3], ...Object.fromEntries(KAISERS.map(n => [n, [172.4, 29]])), Hills:[60, 10], Flags:[10, 4], Lamps:[10, 4]}, FIXED = ['Hills', 'Flags', 'Lamps'];
  const CLEAR = 2.6; // the haze is drawn this much thinner than its distance says, or the ships at three miles could not be told apart on a screen
  const GAP = 550, SIDE = 5500, KN12 = 12 * 0.5144; // three cables between ships; about three miles from Texas to the German line

  const geo = () => { const g = new Geo(null); g.mat = [MK.PLAIN, 0, 0.9, 1]; return g; }, GRAY = [0.33, 0.35, 0.36], DARK = [0.13, 0.14, 0.15];
  const flat = () => { const g = geo(); g.M = M4.Ry(-Math.PI / 2); return g; }; // for things that don't move: x east, z south, whatever way the battle turns them
  // a plain hull: f from the bow, bow toward +x like every ship of the game
  function hull(g, L, B, F, c){
    const N = 26, half = f => B / 2 * Math.min(1, Math.pow(f / 0.3, 0.62), Math.pow((1 - f) / 0.16, 0.5)), at = i => { const f = i / N, w = Math.max(0.05, half(f)), x = L * (0.5 - f), y = F * (1 + 0.28 * Math.max(0, 1 - f / 0.4) ** 1.5); return {x, y, w}; };
    for (let i = 0; i < N; i++){ const a = at(i), b = at(i + 1); for (const s of [1, -1]) g.quad([a.x, -2, a.w * 0.9 * s], [b.x, -2, b.w * 0.9 * s], [b.x, b.y, b.w * s], [a.x, a.y, a.w * s], c, [0, 0, s]); g.quad([a.x, a.y, -a.w], [b.x, b.y, -b.w], [b.x, b.y, b.w], [a.x, a.y, a.w], c.map(v => v * 0.9), [0, 1, 0]); }
    { const a = at(N); g.quad([a.x, -2, -a.w], [a.x, -2, a.w], [a.x, a.y, a.w], [a.x, a.y, -a.w], c, [-1, 0, 0]); }
  }
  const rod = (g, a, b, r, c) => g.tube(a, b, r, r, 6, c, false);
  const MAKE = {
    // a light cruiser of the Ceres group, 1917: two funnels close together, tripod foremast, five guns on the center line. The balloon's size and height are estimates
    Cardiff(){ const g = geo(), y = 5.6, gun = (x, h, d) => { g.box(x, h, 0, 2.6, 2.1, 2.6, GRAY); rod(g, [x, h + 1.4, 0], [x + 6.5 * d, h + 1.9, 0], 0.16, DARK); };
      hull(g, 137, 13.3, y, GRAY); g.box(33, y, 0, 14, 3, 7, GRAY); g.box(33, y + 3, 0, 8, 3, 6, GRAY); g.box(32, y + 6, 0, 5, 2.4, 5, GRAY); g.box(-6, y, 0, 46, 1.8, 6, GRAY);
      for (const x of [12, 1]) g.cyl(x, y, 0, 2, 1.9, 12.5, 16, GRAY); for (const z of [-2, 2]) rod(g, [23, y, z], [27, 27, 0], 0.22, DARK); rod(g, [28, y, 0], [27, 37, 0], 0.28, DARK); g.box(27, 25, 0, 3, 2.4, 3, GRAY); rod(g, [27, 32, -5], [27, 32, 5], 0.12, DARK); rod(g, [-19, y, 0], [-20, 32, 0], 0.24, DARK);
      gun(54, y + 1, 1); gun(45, y + 3.2, 1); gun(-14, y + 1.8, -1); gun(-37, y + 2.6, -1); gun(-49, y, -1);
      const O = [-190, 128, 0]; rod(g, [-60, y, 0], [O[0] + 8, O[1] - 6, 0], 0.22, DARK); const c = [0.42, 0.42, 0.38], R0 = 4.6, P = [[14, 0.02], [13, 0.4], [10, 0.74], [5, 0.96], [0, 1], [-5, 0.92], [-9, 0.7], [-13, 0.32], [-14.5, 0.02]];
      g.with(M4.mul(M4.T(...O), M4.Rz(0.14)), () => { for (let i = 0; i < P.length - 1; i++) g.tube([P[i][0], 0, 0], [P[i + 1][0], 0, 0], P[i][1] * R0, P[i + 1][1] * R0, 18, c, false); for (const a of [Math.PI / 2, -0.5, Math.PI + 0.5]) g.with(M4.T(-12, 0, 0), () => g.with(M4.Rx(a), () => g.box(0, 0, 0, 8, 1.4, 7, c))); }); return g; },
    Kaiser(n){ const g = geo(), y = 7.2, tur = (x, z, h, d) => { g.cyl(x, y, z, 4.6, 4.6, h, 14, GRAY); g.box(x, y + h, z, 9.5, 3, 8, GRAY); for (const e of [-1.2, 1.2]) rod(g, [x + 4 * d, y + h + 1.6, z + e], [x + 14 * d, y + h + 2, z + e], 0.45, DARK); };
      hull(g, 172.4, 29, y, GRAY); tur(56, 0, 2, 1); tur(12, -9, 1, 1); tur(-6, 9, 1, 1); tur(-38, 0, 5.4, -1); tur(-55, 0, 1.6, -1); g.box(33, y, 0, 20, 5, 13, GRAY); g.box(32, y + 5, 0, 11, 5, 9, GRAY); g.box(-14, y, 0, 26, 4, 11, GRAY);
      for (const x of [22, -16]) g.cyl(x, y, 0, 3, 2.8, 17, 18, GRAY); if (n === 'Friedrich der Grosse'){ rod(g, [28, y, 0], [28, 46, 0], 0.75, DARK); g.cyl(28, 33, 0, 2.6, 2.6, 2.8, 14, GRAY); } else { rod(g, [28, y, 0], [28, 48, 0], 0.4, DARK); g.cyl(28, 30, 0, 1.8, 1.8, 2.2, 12, GRAY); } rod(g, [-25, y, 0], [-25, 46, 0], 0.4, DARK); return g; },
    // low hills on both sides of the firth. Made up: only that there is land north and south is known here
    Hills(){ const g = flat(), c = [0.21, 0.23, 0.20], h = (x, s) => Math.max(8, 74 + 46 * Math.sin(x * 0.0011 + s) + 26 * Math.sin(x * 0.0031 + 2 * s) + 9 * Math.sin(x * 0.0093 + s)); for (const s of [1, -1]) for (let x = -9000; x < 9000; x += 150){ const z = s * (4300 + 500 * Math.sin(x * 0.0006 + s)), z1 = s * (4300 + 500 * Math.sin((x + 150) * 0.0006 + s)); g.quad([x, -2, z], [x + 150, -2, z1], [x + 150, h(x + 150, s), z1 + s * 700], [x, h(x, s), z + s * 700], c, [0, 0.6, -s]); } return g; },
    // a hoist on New York's yard: flags of made-up patterns
    Flags(){ const g = flat(), r = [0.62, 0.10, 0.09], b = [0.08, 0.16, 0.42], w = [0.86, 0.85, 0.80], y = [0.82, 0.62, 0.12]; [[r, w, r], [b, y, b], [w, b, w], [y, y, r], [b, w, r]].forEach((q, i) => { const Y = 25.5 - i * 2.7, Z = 7.5; q.forEach((c, k) => { for (const e of [-0.05, 0.05]) g.quad([e, Y, Z + k * 0.95], [e, Y, Z + (k + 1) * 0.95], [e, Y - 2.1, Z + (k + 1) * 0.95 + 0.1], [e, Y - 2.1, Z + k * 0.95 + 0.1], c, [Math.sign(e), 0, 0]); }); }); rod(g, [0, 28, 7.4], [0, 9, 7.4], 0.05, DARK); return g; },
    // riding lights: a few on the nearest ship, more down the firth
    Lamps(){ const g = flat(); g.mat = [MK.EMIT, 0, 0.2, 1]; const c = [1, 0.80, 0.48], q = (x, y, z, r) => g.box(x, y, z, r, r, r, c); q(560, 17, -300, 0.9); q(640, 24, -318, 0.9); q(560, 9, -296, 0.6); q(585, 9, -300, 0.6); for (let i = 0; i < 26; i++){ const f = n => { const v = Math.sin(i * 91.7 + n * 37.3) * 43758.5; return v - Math.floor(v); }; q(1500 + 4200 * f(1), 6 + 18 * f(2), -2600 + 4600 * f(3), 1.3 + 1.5 * f(1)); } return g; }
  };

  // ---------- light ----------
  // The sun's place is worked out for 56° N on that day. The colors are drawn for the picture
  const sun = (az, alt) => [Math.sin(az * rad) * Math.cos(alt * rad), Math.sin(alt * rad), -Math.cos(az * rad) * Math.cos(alt * rad)];
  const L = (sun_, col, sky, fog, k, cloud, expo, o) => ({sun:sun_, col, sun_k:k, sky, ground:[0.36, 0.37, 0.38], fog, deep:[0.06, 0.10, 0.12], fogD:0.0011, cloud, expo, ...o});
  const SKY = {
    dark:L(sun(120, 30), [0.13, 0.14, 0.18], [0.06, 0.075, 0.11], [0.085, 0.10, 0.135], 0.10, 1, 1.9, {night:1, ground:[0.05, 0.05, 0.06], deep:[0.006, 0.012, 0.024]}),
    dawn:L(sun(126, 1), [0.50, 0.23, 0.17], [0.37, 0.35, 0.40], [0.57, 0.44, 0.41], 0.8, 1, 1.0),
    haze:L(sun(143, 8), [0.37, 0.335, 0.285], [0.60, 0.62, 0.64], [0.70, 0.695, 0.675], 0.7, 1, 1.0),
    noon:L(sun(168, 13), [0.60, 0.55, 0.48], [0.60, 0.63, 0.66], [0.70, 0.705, 0.69], 0.85, 0.95, 1.0),
    low:L(sun(228, 5), [0.66, 0.50, 0.36], [0.54, 0.56, 0.61], [0.69, 0.65, 0.60], 0.95, 0.85, 1.04),
    set:L(sun(236, 1), [0.70, 0.34, 0.20], [0.32, 0.33, 0.42], [0.50, 0.38, 0.36], 0.8, 0.6, 1.15),
    dusk:L(sun(236, 0.5), [0.60, 0.42, 0.38], [0.15, 0.17, 0.25], [0.20, 0.20, 0.24], 0.35, 0.7, 1.35, {ground:[0.12, 0.12, 0.13], deep:[0.02, 0.035, 0.05]}),
    gray:L(sun(150, 25), [0.6, 0.62, 0.64], [0.56, 0.59, 0.62], [0.62, 0.64, 0.655], 0.8, 0.95, 1)
  };
  const blend = (a, b, k) => { const o = {...b}; for (const q of ['col', 'sky', 'ground', 'fog', 'deep', 'sun']) o[q] = mixA(a[q], b[q], k); for (const q of ['sun_k', 'cloud', 'expo']) o[q] = a[q] + (b[q] - a[q]) * k; return o; };

  // ---------- the pictures ----------
  // light: a name in SKY, or t => a blend. vis: how far one sees, m, or t => m. at(t): places the ships. look(t): where the eye goes: b = true bearing or r = degrees from the bow, p = up or down,
  // mag = magnification, glass = with the round edge of the glasses. cut: a jump in time, shown by a short dark moment. speed in knots. t = seconds since the card came
  const AHEAD = {New:[GAP * 0.92, 0]}, pass = (t, d) => d - 2 * KN12 * Math.min(t, 100); // the two lines close at 24 knots
  const line = (lead, names = FIVE, first = 0) => { for (let i = 0; i < names.length; i++) put(names[i], lead + (first + i) * GAP, -SIDE, 270, 12); };
  const near = () => put('New York', AHEAD.New[0], 0, 90, 12), to = (n, p, mag, glass) => ({b:bearing(n), p, mag, glass});
  const acted = () => M.acted; // seconds since the player raised the glasses or held them steady, or -1
  const PIC = {
    0:{none:1, light:'dark', at(){}, look:() => ({r:0, p:-0.03})},
    1:{cut:1, light:'dark', vis:7000, at:near, look:t => ({r:4 - 2 * smooth(t, 0, 14), p:-0.06})},
    2:{cut:1, light:t => blend(SKY.dawn, SKY.haze, still() ? 1 : smooth(t, 3, 15)), vis:8200, at:near, look:t => ({r:16 - 10 * smooth(t, 0, 12), p:-0.035})},
    3:{light:'haze', vis:8200, at:near, look:() => ({r:46, p:-0.02})},
    4:{light:'haze', vis:8000, at(t){ near(); put('Cardiff', pass(t, 3900), -SIDE, 270, 12); }, look:() => acted() < 0 ? {r:46, p:-0.02} : to('Cardiff', 0.006, 6.5, true)},
    5:{light:'haze', vis:8000, at(t){ near(); put('Cardiff', pass(t, 3700), -SIDE, 270, 12); }, look:() => ({r:3, p:-0.34})},
    6:{light:'haze', vis:t => acted() < 0 ? 2400 : 2400 + 6200 * (still() ? 1 : smooth(acted(), 0, 7)), at(t){ near(); put('Cardiff', pass(t, 2500), -SIDE, 270, 12); line(pass(t, 3500), FIVE.slice(0, 2)); }, look:() => { const s = acted() < 0 && !still() ? 1 : 0, w = M.sway += (s - M.sway) * 0.06, q = to('Seydlitz', -0.0005, 6.5, true); q.b += (0.010 * Math.sin(M.clock * 1.9) + 0.006 * Math.sin(M.clock * 3.1)) * w - 0.018; q.p += 0.008 * Math.sin(M.clock * 2.5 + 1) * w; return q; }},
    7:{light:'haze', vis:() => 4800 + 4200 * (still() ? 1 : smooth(M.since, 0, 2.6)), at(t){ near(); line(pass(t, 3000)); line(pass(t, 3000), NINE.slice(0, 2), 5); }, look:() => to(FIVE[Math.min(M.aim, 4)], -0.0005, 8, true)},
    8:{light:'haze', vis:9000, at(t){ near(); line(pass(t, 1700)); }, look:() => ({b:bearing('Hindenburg'), p:-0.015, mag:1.8})},
    '8a':{light:'haze', vis:9600, at(t){ near(); line(pass(t, 1500)); }, look:() => to('Seydlitz', 0.0004, 13, true)},
    '8b':{light:'haze', vis:9000, at(t){ near(); line(pass(t, 1500)); }, look:() => ({r:5, p:-0.42})},
    9:{light:'haze', vis:6600, at(t){ near(); line(pass(t, 200)); line(pass(t, 200), NINE, 5); }, look:t => ({b:Math.atan2(4300, -SIDE) + 0.10 * (1 - smooth(t, 0, 10)), p:-0.012, mag:2.1})},
    10:{cut:1, light:'haze', vis:6200, at(t){ const s = still() ? 1 : clamp((t - 1.5) / 15, 0, 1), k = s * s * (3 - 2 * s) * (Math.PI * TURN + AHEAD.New[0]), a = path(k), b = path(k + AHEAD.New[0]), h = (90 - a[2]) * 1; M.hdg = h; M.kn = 12; put('New York', b[0] - a[0], b[1] - a[1], 90 - b[2], 12); line(-1400, NINE.slice(0, 7)); },
      look:t => ({r:-13 * smooth(t, 2, 5) - 75 * smooth(still() ? 99 : t, 11.5, 18), p:-0.03, mag:1 + 0.7 * smooth(still() ? 99 : t, 12, 18), hard:1})},
    11:{cut:1, light:'noon', vis:6400, hdg:270, at(){ put('New York', -AHEAD.New[0], 0, 270, 12); put('Flags', -AHEAD.New[0] - 26, 0, 0, 0); line(-1500, NINE.slice(0, 7)); }, look:() => ({r:0.4, p:-0.012, mag:4.2})},
    12:{cut:1, light:'low', vis:7200, hdg:70, kn:0, at(){ firth(); }, look:() => ({b:92 * rad, p:-0.02, mag:1.5})},
    13:{cut:1, light:'low', vis:7200, hdg:70, kn:0, at(t){ firth(); put('Queen Elizabeth', 520 - 4.6 * Math.min(t, 70), -330, 268, 9); }, look:() => ({b:bearing('Queen Elizabeth'), p:-0.05})},
    14:{cut:1, light:t => blend(SKY.set, SKY.dusk, still() ? 1 : smooth(t, 1, 14)), vis:6800, hdg:70, kn:0, at(t){ firth(); if (t > 5 || still()) put('Lamps', 0, 0, 0, 0); }, look:() => ({b:98 * rad, p:-0.015, mag:1.3})},
    15:{light:'dusk', vis:6000, hdg:70, kn:0, at(){ firth(); put('Lamps', 0, 0, 0, 0); }, look:() => ({r:6, p:-0.30})},
    '15a':{light:'dusk', vis:6000, hdg:70, kn:0, at(){ firth(); put('Lamps', 0, 0, 0, 0); }, look:() => ({r:14, p:-0.10})},
    c1:{cut:1, light:'gray', vis:7000, quiet:1, empty:1, at(){}, look:() => ({b:100 * rad, p:-0.05})}
  }; PIC['15b'] = PIC['15a']; PIC.c2 = PIC.c3 = PIC.c1;
  // the turn, simplified: straight on, half a circle to port, straight back. Drawn in seconds, though it took minutes. Returns east, north, degrees turned
  const TURN = 400, path = s => { const a = clamp(s / TURN, 0, Math.PI); return [TURN * Math.sin(a) + (s < 0 ? s : 0) - Math.max(0, s - Math.PI * TURN), TURN * (1 - Math.cos(a)), a / rad]; };
  // the anchorage: New York close by, the Germans far down the firth, almost lost in the haze
  function firth(){ put('Hills', 1500, 0, 0, 0); put('New York', 610, 300, 74, 0); NINE.slice(0, 5).forEach((n, i) => put(n, 7600 + 260 * (i % 2), -1500 + 620 * i, 80, 0)); }

  // ---------- state ----------
  const M = {on:false, id:'', t:0, clock:0, acted:-1, since:0, aim:0, named:[], sway:0, hdg:90, kn:12, x:0, y:0, S:null, u:{}, b:0, p:0, off:[0, 0], home:false, o:{}, keep:{}, raf:0, last:0, load:[]};
  const unit = n => M.u[n], bearing = n => { const u = unit(n), h = M.hdg * rad; return Math.atan2(u.x - M.x - 28 * Math.sin(h), u.y - M.y - 28 * Math.cos(h)); }; // from the eye, 28 m ahead of her middle
  function put(n, dx, dy, hdg, kn){ const u = unit(n); u.gone = false; u.x = M.x + dx; u.y = M.y + dy; u.hdg = hdg; u.v = kn * 0.5144; }

  // ---------- page ----------
  const css = document.createElement('style'); css.textContent = `
#in{display:none}body.inon #in{display:block;position:fixed;inset:0;z-index:8;color:#f4f1e8;font-size:16px;line-height:24px}
body.inon{overflow:hidden}body.inon :is(.bar,.tabs,.tabbody,.plan,.strip,.lcard,.bhud,.bboard,.hx,#bbody,#bSetup){display:none!important}
body.inon .sea{position:fixed;inset:0;height:auto;z-index:6}body.inon .sea>:not(#view):not(.fallback):not(#fpsBox){display:none!important}
#inPad{position:absolute;inset:0;touch-action:none;cursor:grab}#inPad.name{cursor:pointer}
#inGlass{--r:200px;--y:50%;position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(circle at 50% var(--y),transparent calc(var(--r) - 9px),rgba(3,4,5,.55) calc(var(--r) - 3px),#040506 calc(var(--r) + 3px))}#inGlass.on{opacity:1}
#inVeil{position:absolute;inset:0;background:#0c1116;opacity:0;pointer-events:none;transition:opacity .5s}#inVeil.on{opacity:1;transition:none}
#inName{position:absolute;left:0;top:0;padding:4px 12px;border-radius:8px;background:rgba(16,22,28,.72);font:600 18px/24px var(--cond);white-space:nowrap;pointer-events:none}#inName[hidden]{display:none}
#inOut{position:absolute;right:24px;top:24px;min-height:44px;background:var(--glass);border-color:transparent;color:#f4f1e8}@media(hover:hover){#inOut:hover{background:#101820}}
#inCard{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);width:min(760px,calc(100% - 48px));max-height:calc(100% - 100px);display:flex;flex-direction:column;border-radius:12px;background:rgba(17,20,23,.9)}
#inBody{padding:18px 24px 6px;overflow-y:auto;overscroll-behavior:contain}#in #inBody:focus{outline:none}#inBody h2{margin:0 0 4px;font:600 32px/36px var(--cond)}
#inBody small{display:block;margin-bottom:4px;color:#c3bfb1;font:500 16px/22px var(--cond);font-variant-numeric:tabular-nums}#inBody p{margin:0 0 10px;font-size:20px;line-height:30px;text-wrap:pretty}
#inBody .n{padding:10px 14px 2px;margin-bottom:10px;border-radius:8px;background:rgba(255,255,255,.08)}#inBody .n p{font-size:16px;line-height:24px;color:#ddd8c9}#inBody .n b{display:block}
#inCard footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 24px 18px}#inCard footer i{flex:1}#inCard .btn{min-height:44px;background:rgba(255,255,255,.1);border-color:transparent;color:#f4f1e8}@media(hover:hover){#inCard .btn:hover:not(:disabled){background:rgba(255,255,255,.2)}#inCard .btn.pri:hover,#inCard .btn.door:hover{background:#fff}}
#inCard .btn:is(.pri,.door){background:#f0e8d2;color:#26241d;padding:0 24px;font-weight:600}#inCard .btn[aria-expanded=true]{background:#f0e8d2;color:#26241d}#in :focus-visible{outline:3px solid #fff;outline-offset:2px}#inCard .q{width:44px;padding:0;font-size:20px}
@media(prefers-reduced-motion:reduce){#inVeil,#inGlass{transition:none}}
@media(max-width:700px){#inOut{right:12px;top:8px}#inCard{bottom:12px;width:calc(100% - 24px)}#inBody{padding:14px 16px 4px}#inBody p{font-size:17px;line-height:25px}#inBody h2{font-size:28px;line-height:32px}#inCard footer{padding:6px 16px 14px}#inCard .door{flex:1 1 100%}}
body.pland #inOut{right:max(12px,env(safe-area-inset-right,0px));top:8px}body.pland #inCard{bottom:8px;width:min(720px,calc(100% - 24px));max-height:calc(100% - 60px)}body.pland #inBody{padding:10px 18px 0}body.pland #inBody small{margin:0;font-size:14px;line-height:18px}body.pland #inBody h2{font-size:26px;line-height:28px}body.pland #inBody p{font-size:17px;line-height:24px;margin-bottom:6px}body.pland #inBody .n p{font-size:15px;line-height:21px}body.pland #inCard footer{padding:4px 18px 10px}body.pland #inCard .door{flex:0 1 auto;padding:0 16px}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'in'; box.innerHTML = `<div id="inPad"></div><div id="inGlass"></div><div id="inName" hidden></div><div id="inVeil"></div><button class="btn" id="inOut"></button><section id="inCard" aria-label="Story"><div id="inBody" tabindex="-1" aria-live="polite"></div><footer></footer></section>`; document.body.append(box);
  const btn = (x, t, c = '', a = '') => `<button class="btn ${c}" data-x="${x}" ${a}>${t}</button>`;

  // ---------- sound: the battle's own kit ----------
  const snd = (f, ...a) => { try { const K = BAT.SND.K; if (K && K[f] && K.ctx.state === 'running') K[f](...a); } catch(e){ console.error(e); } };
  const SOUND = {
    5(){ snd('band', {tune:'call', dist:90, pan:0.2, gain:0.8}); for (let i = 0; i < 22; i++) snd('work', {kind:'wood', dist:260 + 200 * Math.random(), pan:Math.random() * 1.6 - 0.8, delay:4.6 + i * 0.16 + Math.random() * 0.1}); }, // a trumpet call of no particular navy: the bugle is invented
    12:() => snd('chains', {sec:7, dist:80, pan:0}), 13(){ snd('hurrahs', {n:3, gap:2.3, dist:60, pan:0, delay:2.5}); snd('cheer', {size:0.9, dist:60, pan:0, delay:9.5}); }, 15:() => snd('work', {kind:'steel', dist:40, pan:-0.3})
  };

  // ---------- in and out ----------
  function spec(){
    const all = [...Object.entries(REAL).map(([n, [t, s]]) => { const d = TEMPLATES.find(q => q.id === t).make(s); if (n === 'Bayern') d.year = 1918; d.meta = {...d.meta, name:n}; return [n, d]; }),
      ...Object.entries(SHAPES).map(([n, [l, b]]) => { const d = BAT.smallShip('uk_m', n); d.meta = {...d.meta, snap:'in ' + n}; d.hull = {...d.hull, L:l, B:b}; return [n, d]; }), ['Pattern', BAT.smallShip('uk_m', 'Pattern')]];
    return {id:'internment', name:'Internment', date:'21 November 1918', start:'09:16', light:'inNow', sea:1, wind:200, windV:3, limit:1e9, events:[], vis:{A:9000, B:9000}, player:'A', sides:{A:{name:'A', ships:all.map(([name, d]) => ({d, name, x:0, y:0, hdg:90, kn:12, div:name}))}, B:{name:'B', ships:[]}}};
  }
  // the battle draws whatever stands in BT.models under a ship's key. A shape borrows the paint of a small ship and brings its own body
  let KEYS = null;
  function shapeModel(n){ const u = unit(n), base = BAT.battleModel(unit('Pattern')); if (KEYS === null) KEYS = new Set(); const before = new Set(Object.keys(BT.models)); BAT.battleModel(u); const k = Object.keys(BT.models).find(q => !before.has(q)); if (!k) return; const old = BT.models[k];
    old.turrets.forEach(t => { api.meshFree(t.b); api.meshFree(t.g); }); old.radars.forEach(r => api.meshFree(r.m)); api.meshFree(old.mesh); api.meshFree(old.flag); const fun = n === 'Cardiff' ? [[12, 18, 0, 2], [1, 18, 0, 2]] : [], g = (MAKE[n] || (() => MAKE.Kaiser(n)))(n), none = () => meshFromGeo(geo());
    Object.assign(old, {mesh:meshFromGeo(g), turrets:[], radars:[], marks:[], flag:null, detail:none(), fine:null, inst:[], look:{...base.look}, b:{...old.b, turrets:[], radars:[], funnelTops:fun, stations:[], static:g, loose:[]}}); }
  const ready = n => { if (M.done.has(n)) return; M.done.add(n); if (REAL[n]) BAT.battleModel(unit(n)); else shapeModel(n); if (n === 'Texas') crew(); };
  // The men on deck, at a few places by the turrets and along the starboard side. All look the way the Germans come
  function crew(){
    const m = BAT.battleModel(unit('Texas')), p = m.b.static.p; m.b.bridgeTop = [27.2, 23.4, 1.6]; m.solid = null; // the eye: front of the platform on the foremast, about 25 m up. Its exact height is an estimate
    const F = []; for (let i = 0; i < p.length; i += 9) if (p[i] > 28 && p[i + 1] > 4 && p[i + 1] < 9.5 && m.b.static.n[i + 1] > 0.8) F.push(p.slice(i, i + 9));
    const deck = (x, z) => { let y = -1; for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of F){ const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * ay + v * by + (1 - u - v) * cy); } return y; };
    const out = [], r = i => { const v = Math.sin(i * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 46; i++){ const x = 34 + 44 * r(i + 1), half = 13.2 * Math.min(1, Math.pow((87 - x) / 48, 0.62)), z = half - 1.3 - 2.6 * r(i + 60) ** 2, y = deck(x, z); if (y > 4 && y < 9.5 && !out.some(s => Math.hypot(s.x - x, s.z - z) < 0.9)) out.push({x, y, z, yaw:-Math.PI / 2 + 0.25 * (r(i + 130) - 0.5), role:'gun'}); }
    M.men = out.length; m.b.stations = [...out, ...m.b.stations];
  }
  function open(o = {}){
    if (M.on || !R.gl || LN.on || HM.busy || BT.S || api.TEXAS.on) return false;
    M.home = HM.on; if (HM.on){ const w = HM.own; HM.own = null; HM.on = HM.busy = false; ST.d = w.d; for (const k in ST.view) if (!(k in w.view)) delete ST.view[k]; Object.assign(ST.view, w.view, {quality:ST.view.quality}); CAM.fov = w.cam.fov; document.body.classList.remove('home'); }
    Object.assign(M, {on:true, id:'', named:[], x:0, y:0, hdg:90, kn:12, off:[0, 0], o, keep:{labels:BT.labels, sway:BT.sway, shadows:ST.view.shadows}, done:new Set(), clock:0}); clearTimeout(SC.rebuildTimer); SC.parts = []; GFX.clear();
    LIGHTS.inNow = SKY.dark; document.body.classList.add('inon'); if (!BT.active) BAT.enterBattle(); BAT.startBattle(spec(), {preset:'standard', ...BAT.LEVELS.standard}, 1);
    const S = M.S = BT.S; S.over = true; S.wx = {p:0, k:1}; S.seaF = 1; BT.aarDone = true; BT.labels = false; BT.sway = false; BT.speed = 1; M.u = {}; S.ships.forEach(u => { M.u[u.name] = u; u.gone = true; u.fcm.hold = true; if (FIXED.includes(u.name)) u.fort = {z:0}; });
    // S.wx: the haze of a battle without changing weather comes out as no number at all (25 Dec 2026, battle.js, `mix` used on single numbers), so nothing is veiled. The way with weather is right.
    BT.sel = unit('Texas').id; unit('Texas').gone = false; BT.cam = 'bridge'; $('#inOut').textContent = o.out || 'Leave'; // NEW: Leave
    M.load = ['New York', 'Cardiff', ...FIVE, ...NINE, 'Hills', 'Flags', 'Lamps', 'Queen Elizabeth']; ready('Texas'); show('0'); M.last = performance.now(); M.raf = requestAnimationFrame(loop); return true;
  }
  function tidy(){ M.on = false; cancelAnimationFrame(M.raf); BT.lift = 0; BT.labels = M.keep.labels; BT.sway = M.keep.sway; M.S = null; M.u = {}; document.body.classList.remove('inon'); }
  function leave(){ if (!M.on) return; const {done} = M.o, home = M.home; tidy(); BAT.leaveBattle(); if (home) homeShow(); if (done) done(); }
  new MutationObserver(() => { if (M.on && BT.S !== M.S) tidy(); }).observe(document.body, {attributes:true, attributeFilter:['class']}); // something else closed the battle view

  // ---------- showing a card ----------
  function show(id){
    const c = cardOf(id); if (!c || !M.on) return; const q = PIC[id], was = M.id && PIC[M.id], cut = q !== was && (!was || q.cut || was.cut && was !== q || was.none), veil = $('#inVeil'); M.id = id; M.t = 0; M.acted = -1; M.off = [0, 0]; M.sway = 1; M.since = 0; M.aim = Math.max(0, FIVE.findIndex(n => !M.named.includes(n))); if (c.name && M.named.length === 5) M.aim = 4;
    if (cut && !still()){ veil.classList.add('on'); if (!q.none) setTimeout(() => veil.classList.remove('on'), 160); } else veil.classList.toggle('on', !!q.none);
    M.hdg = q.hdg || 90; M.kn = q.kn ?? 12; BT.paused = !!(q.quiet || q.none); M.snap = cut; if (cut){ BT.parts.length = 0; GFX.clear(); } words(); if (SOUND[id]) SOUND[id](); if (q.quiet) snd('clear'); update(0);
    const body = $('#inBody'); body.scrollTop = 0; const go = $('#inCard .pri'); if (go && go.style.visibility !== 'hidden') go.focus({preventScroll:true}); else body.focus({preventScroll:true});
  }
  function words(){
    const c = cardOf(M.id), wait = c.do && M.acted < 0, all = M.named.length === 5, back = CARDS[CARDS.indexOf(c) - 1]; let h = '';
    if (c.title) h += `<h2>${c.title}</h2>`; if (c.time) h += `<small>${c.time}</small>`;
    if (c.name) h += M.named.length ? `<p>${FIVE.filter(n => M.named.includes(n)).map(n => n + '.').join(' ')}${all ? ' ' + CALLED : ''}</p>` : `<p>${c.hint}</p>`; else if (!wait) h += `<p>${c.text}</p>`;
    if (c.more) h += `<div class="n" id="inMore" hidden><p><b>${c.more[0]}</b>${c.more[1]}</p></div>`;
    $('#inBody').innerHTML = h;
    $('#inCard footer').innerHTML = (back ? btn('back', 'Back') : '') + (c.more ? btn('more', '?', 'q', 'aria-expanded="false" aria-controls="inMore" aria-label="More about this"') : '') + '<i></i>' + (wait ? btn('act', c.do, 'pri') : c.name && !all ? btn('name', 'Name her', 'pri') : c.pick ? c.pick.map(([t, n]) => btn('pick', t, 'door', `data-n="${n}"`)).join('') : c.last ? btn('end', M.o.out ? 'Back to the chapters' : 'Close', 'pri') : btn('next', 'Next', 'pri')); // NEW: Name her, Close
    if (c.hold){ const b = $('#inCard .pri'), id = M.id; b.style.visibility = 'hidden'; setTimeout(() => { if (M.on && M.id === id && b.isConnected){ b.style.visibility = ''; b.focus({preventScroll:true}); } }, c.hold * 1000); }
    $('#inPad').classList.toggle('name', !!c.name && !all);
  }
  const again = () => { words(); const b = $('#inCard .pri'); if (b) b.focus({preventScroll:true}); };
  function act(){ if (M.acted < 0){ M.acted = 0; again(); } }
  function name(n){ if (M.named.includes(n)) return; M.named.push(n); M.last5 = n; M.shown = 0; again(); M.next = still() ? 0.6 : 1.5; }
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'inOut') return leave(); const x = b.dataset.x, c = cardOf(M.id), i = CARDS.indexOf(c);
    if (x === 'next') show(c.to || CARDS[i + 1].id); else if (x === 'back') show(c.back || CARDS[i - 1].id); else if (x === 'act') act(); else if (x === 'pick') show(b.dataset.n); else if (x === 'end') leave();
    else if (x === 'name'){ if (M.next) skip(); const n = FIVE.find(q => !M.named.includes(q)); if (n){ if (FIVE.indexOf(n) !== M.aim){ M.aim = FIVE.indexOf(n); M.off = [0, 0]; } name(n); } }
    else if (x === 'more'){ const n = $('#inMore'); n.hidden = !n.hidden; b.setAttribute('aria-expanded', !n.hidden); if (!n.hidden) n.scrollIntoView({block:'nearest'}); } });
  // drag to look about, tap to name a ship
  const pad = $('#inPad'); let d0 = null;
  pad.addEventListener('pointerdown', e => { if (d0) return; d0 = {id:e.pointerId, x:e.clientX, y:e.clientY, far:0}; try { pad.setPointerCapture(e.pointerId); } catch(err){} });
  pad.addEventListener('pointermove', e => { if (!d0 || d0.id !== e.pointerId) return; const dx = e.clientX - d0.x, dy = e.clientY - d0.y; d0.far += Math.abs(dx) + Math.abs(dy); d0.x = e.clientX; d0.y = e.clientY; if (d0.far < 8) return; const k = 2 * BT.look.f / Math.max(1, innerHeight); M.off[0] -= dx * k; M.off[1] = clamp(M.off[1] + dy * k, -0.6, 0.4); });
  const up = e => { if (!d0 || d0.id !== e.pointerId) return; const tap = d0.far < 8 && e.type === 'pointerup'; d0 = null; const c = cardOf(M.id); if (!tap || !c) return; if (c.do && M.acted < 0) return act();
    if (!c.name) return; let best = null, bd = 1e9; for (const n of FIVE){ if (M.named.includes(n)) continue; const s = spot(n, 12); if (!s) continue; const w = Math.max(40, s.w * 0.6), d = Math.max(Math.abs(e.clientX - s.x) / w, Math.abs(e.clientY - s.y) / 60); if (d < 1 && d < bd){ bd = d; best = n; } } if (best) name(best); };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  // where a ship stands on the screen, and how wide she is there
  function spot(n, h){ const e = BT.ent && BT.ent[unit(n).id], V = BT.VP; if (!e || !V) return null; const at = d => { const p = [e.ctr[0] + e.fwd[0] * d, h, e.ctr[2] + e.fwd[2] * d], q = [0, 1, 3].map(j => V[j] * p[0] + V[4 + j] * p[1] + V[8 + j] * p[2] + V[12 + j]); return q[2] > 0 ? [(q[0] / q[2] * 0.5 + 0.5) * innerWidth, (0.5 - q[1] / q[2] * 0.5) * innerHeight] : null; }, a = at(0), b = at(e.u.L / 2); return a && b ? {x:a[0], y:a[1], w:Math.abs(b[0] - a[0]) * 2} : null; }
  // no key reaches the designer or the battle behind the card
  window.addEventListener('keydown', e => { if (!M.on || document.querySelector('dialog[open]')) return;
    if (!['Tab', 'Enter', ' '].includes(e.key) || e.key !== 'Tab' && !e.target.closest('#in')) if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^(F\d+|PageUp|PageDown|ArrowUp|ArrowDown)$/.test(e.key)) e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    const q = s => $(`#inCard [data-x=${s}]`); if (e.key === 'ArrowRight' && q('next') && q('next').style.visibility !== 'hidden') q('next').click(); else if (e.key === 'ArrowLeft' && q('back')) q('back').click(); }, true);

  // ---------- once a frame ----------
  function skip(){ M.next = 0; const i = FIVE.findIndex(n => !M.named.includes(n)); if (i >= 0 && i !== M.aim){ M.aim = i; M.since = 0; M.off = [0, 0]; } }
  const lift = () => innerHeight < 520 ? 0.36 : innerWidth < innerHeight ? 0.34 : 0.28;
  function update(dt){
    const q = PIC[M.id], tx = unit('Texas'); M.t += dt; M.clock += dt; M.since += dt; if (M.acted >= 0) M.acted += dt; if (M.next && (M.next -= dt) <= 0) skip();
    for (const n in M.u) M.u[n].gone = true; q.at(M.t); tx.gone = !!q.empty; tx.hdg = M.hdg; tx.v = M.kn * 0.5144; const dx = Math.sin(M.hdg * rad) * tx.v * dt, dy = Math.cos(M.hdg * rad) * tx.v * dt; M.x += dx; M.y += dy; for (const n in M.u) if (n !== 'Texas'){ M.u[n].x += dx; M.u[n].y += dy; } tx.x = M.x; tx.y = M.y; BT.prev = {};
    for (const n in M.u) if (!M.u[n].gone) ready(n);
    LIGHTS.inNow = typeof q.light === 'function' ? q.light(M.t) : SKY[q.light]; M.S.vis.A = CLEAR * (typeof q.vis === 'function' ? q.vis(M.t) : q.vis || 8000); BT.lift = lift();
    const l = q.look(M.t), h = M.hdg * rad, k = M.snap || l.hard || still() ? 1 : 1 - Math.exp(-dt * 3.2), rel = clamp(wrap((l.b ?? h + l.r * rad) - h) + M.off[0], -112 * rad, 112 * rad); M.snap = false;
    // what the player added stays inside the limits too, or he would have to drag all the way back
    M.off[0] = rel - wrap((l.b ?? h + l.r * rad) - h); if (l.glass) M.off[0] = clamp(M.off[0], -0.5, 0.5);
    const b = h + rel, p = clamp(l.p + M.off[1], -0.75, 0.3); if (d0){ M.b = b; M.p = p; } else { M.b = wrap(M.b + wrap(b - M.b) * k); M.p += (p - M.p) * k; }
    const E = BT.look, mag = l.mag || 1; Object.assign(E, {uid:tx.id, lock:null, brg:M.b, cb:M.b, pit:M.p, cp:M.p, gl:mag > 1.01, mag, spot:null, h});
    if (k === 1) E.f = mag > 1.01 ? Math.tan(0.4) / mag * innerHeight / (Math.min(innerWidth, innerHeight) * 0.94) : Math.tan(0.4);
    const G = $('#inGlass'), y = 0.5 - BT.lift / 2; G.classList.toggle('on', !!l.glass); if (l.glass){ G.style.setProperty('--r', Math.round(Math.min(innerWidth * 0.47, innerHeight * y - 10)) + 'px'); G.style.setProperty('--y', (y * 100).toFixed(2) + '%'); }
    const N = $('#inName'), s = cardOf(M.id).name && M.last5 && (M.shown += dt) < 3 ? spot(M.last5, 44) : null; N.hidden = !s; if (s){ if (N.textContent !== M.last5) N.textContent = M.last5; N.style.transform = `translate(${Math.round(s.x)}px,${Math.round(s.y - 8)}px) translate(-50%,-100%)`; }
  }
  function loop(ts){ if (!M.on) return; M.raf = requestAnimationFrame(loop); const dt = clamp((ts - M.last) / 1000, 0, 0.1); M.last = ts; if (BT.S !== M.S) return tidy(); if (!M.hand) update(dt);
    if (M.load.length && ts > (M.wait || 0)){ ready(M.load.shift()); M.wait = performance.now() + 90; } } // one model at a time, while the first cards are read
  const I = {get on(){ return M.on; }, state:M, cards:CARDS, open, leave, show, update};
  if (location.hash === '#internment') setTimeout(() => open(), 0);
  return I;
};
