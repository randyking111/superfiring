// Fire support practice range: step 1 of claude/fire-support-design.md. One target ashore, one safety line, one spotter who can see
// the target when the ship can't. It is practice, not history: the target, our own men and the voice on the radio are invented.
// Loaded beside the page as tour.js is. battle.js calls in here only for a battle whose scenario carries `call`; nothing else changes.
//
// How it works
//   Each salvo misses by the same unknown amount (a map error and a gunnery error) plus a fresh scatter. The spotter sees where the salvo
//   fell and says how to move the next one. The fire control keeps an estimate of the miss and of how sure it is: that is the oval.
//   The oval is a promise: a shell that would fall outside it is moved to its edge. Clear of the orange line means no shell can cross it.
// Game values, not sources: everything in RG.
window.__BSD_RANGE = api => { 'use strict';
const {BT, HX, $, esc, clamp, atRange, gauss, distOf, brgOf, toWorld, n180, logE, order, finish, gunDisp, rng32, landOf, coastOf, fortShip, tplShip, toast, kb, hxPut, fmtClock, startBattle, updateBattlePanel, mine, fighting, arcOK, SIM_DT} = api;
const YD = 0.9144, RAD = Math.PI / 180;
const RG = {shells:30, limit:25 * 60, need:3, near:35, // shells allowed, seconds, shells that must fall within `near` meters of the target
  map:100, solR:0.02, solD:0.004,                     // first error: meters of map error each way, shares of the range in distance and line
  salR:0.01, salD:0.0008,                             // fresh error of a whole salvo, as in the battle at its best aim
  K:3,                                                // the oval's edge, in standard deviations
  say:6, margin:50};                                  // seconds until the spotter speaks; yards between the oval and the line on the safe side
// weight, speed and drag as in the Cherbourg battle
const S14 = {AP:['14-inch AP Mark 16', 680.4, 792, 1.110], HE:['14-inch HC Mark 19', 578, 834, 1.095]};
const yds = m => Math.round(m / YD), fmtN = n => String(n).replace(/\B(?=(\d{3})+$)/g, ','), dir8 = a => ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round((((a % 360) + 360) % 360) / 45) % 8];

// ---------- the exercise as a scenario ----------
function spec(seed){
  const rnd = rng32((seed ^ 0x5a17c3) >>> 0), coast = coastOf('cherbourg'), Q = landOf(coast), m = rnd() < 0.5 ? 1 : -1, x = Math.round(5000 + 1800 * rnd()); let y = 3600; while (Q.exact(x, y) > -650) y -= 20;
  const n = 180 - m * 45, gap = 450 + 25 * Math.round(6 * rnd()), z = Math.round(Q.height(x, y)), r = 10500 + 1500 * rnd(), sb = -35 * m * RAD, d = Object.assign(fortShip('practice'), {z, n, gap, at:[x, y]});
  return {id:'range', name:'Fire support practice', date:'', start:'10:00', light:'noon', sea:0, wind:225, windV:2, limit:RG.limit, coast, player:'A', mainOnly:true, planes:false, vis:{A:25000, B:25000}, events:[],
    call:{n, gap, z, shells:RG.shells},
    sides:{A:{name:'Your ship', nation:'US', ships:[{d:tplShip('texas', '1944', 'USS Texas'), name:'USS Texas', x:Math.round(x + Math.sin(sb) * r), y:Math.round(y + Math.cos(sb) * r), hdg:m > 0 ? 90 : 270, kn:12, div:'TX', shells:S14, apShare:0}]},
      B:{name:'Practice target', nation:'DE', ships:[{d, name:'Practice target', x, y, hdg:0, kn:0, div:'PT'}]}}};
}
function setup(S){
  const c = S.sc.call, T = S.fort, u = S.ships.find(q => q.side === S.player), rnd = rng32((S.seed ^ 0x1f83d9ab) >>> 0), g = () => clamp(Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd()), -2, 2);
  Object.assign(T.fort, {z:c.z, simple:false, post:false, lost:undefined}); T.s.freeboard = c.z; T.turrets.forEach(t => { t.gz = c.z; });
  u.discretion = u.ai = false; u.fcm.tgt = T.id; u.fcm.lock = true; u.fcm.hold = false; u.seen[T.id] = {vis:false, rad:false, onRadar:false, plane:true, known:true, r:distOf(u, T), rain:false, cut:1}; // on the plot from the first moment
  S.call = {id:u.id, on:false, hand:S.set.gunnery === 'full', left:c.shells, nx:Math.sin(c.n * RAD), ny:Math.cos(c.n * RAD), gap:c.gap * YD, e0:[g(), g(), g(), g()],
    P:null, b:[0, 0], est:[0, 0], aim:[0, 0], in:[0, 0], safe:false, good:false, effect:false, trig:null, ask:null, okd:false, sal:{}, rep:[], falls:[], air:0, hits:0, salvos:0, near:1e9, silent:0, extra:0, own:false, done:'', say:{t:0, who:'', text:''}, want:[0, 0], r0:0, r1:0};
}

// ---------- the estimate and the oval ----------
// 2 x 2 spreads are kept as [xx, xy, yy], meters east and north
const add3 = (...l) => l.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], [0, 0, 0]), out3 = (v, s) => [v[0] * v[0] * s * s, v[0] * v[1] * s * s, v[1] * v[1] * s * s];
const inv3 = m => { const d = m[0] * m[2] - m[1] * m[1]; return [m[2] / d, -m[1] / d, m[0] / d]; }, mv = (m, v) => [m[0] * v[0] + m[1] * v[1], m[1] * v[0] + m[2] * v[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const top3 = m => (m[0] + m[2]) / 2 + Math.hypot((m[0] - m[2]) / 2, m[1]); // the larger spread
const shipOf = S => S.ships[S.call.id];
function frame(S){ const u = shipOf(S), h = brgOf(u, S.fort) * RAD; return {r:distOf(u, S.fort), u:[Math.sin(h), Math.cos(h)], v:[Math.cos(h), -Math.sin(h)]}; } // along the line of fire, and to the right of it
const prior = f => add3([RG.map ** 2, 0, RG.map ** 2], out3(f.u, RG.solR * f.r), out3(f.v, RG.solD * f.r));
const salvoVar = f => add3(out3(f.u, RG.salR * f.r), out3(f.v, RG.salD * f.r)), gunVar = (u, f) => { const d = gunDisp(u) * f.r; return add3(out3(f.u, d), out3(f.v, d * 0.3)); };
// where the next salvo will fall: center (from the target) and spread. The edge is RG.K spreads out
function oval(S){
  const C = S.call, f = frame(S), M = add3(C.P || prior(f), salvoVar(f), gunVar(shipOf(S), f)), n = [C.nx, C.ny], sd = Math.sqrt(dot(n, mv(M, n))), off = Math.max(0, RG.K * sd + RG.margin * YD - C.gap), away = C.P ? 0 : Math.ceil(off / YD / 100) * 100;
  const c = C.safe && !C.P ? [-C.nx * away * YD, -C.ny * away * YD] : C.est; return {c, M, f, away, clear:C.gap - dot(c, n) - RG.K * sd}; // clear: meters between the edge and our own men; below 0 it reaches them
}
const good = (S, f) => Math.sqrt(top3(S.call.P)) < Math.max(45, 0.008 * f.r);

// ---------- orders ----------
const talk = (S, who, text, kind) => { S.call.say = {t:S.t, who, text}; logE(S, shipOf(S), `${who}: ${text}`, kind || ''); };
function shift(C, f, right, add){ const a = [0, 1].map(i => (f.u[i] * add + f.v[i] * right) * YD); for (const k of ['aim', 'est', 'b']) C[k] = [C[k][0] + a[0], C[k][1] + a[1]]; }
const canFire = S => { const C = S.call; return C.on && !C.done && !S.over && !C.silent && C.left > 0 && S.t < S.end; };
function apply(S, u, o){
  const C = S.call;
  if (o.k === 'callTake'){ if (C.on) return; C.on = true; talk(S, 'Shore party', 'We can see the target. Fire when ready. Two or four guns first.'); }
  else if (o.k === 'callFire' || o.k === 'callEffect'){
    const eff = o.k === 'callEffect'; if (!canFire(S) || C.effect || eff && !C.good) return;
    if (oval(S).clear <= 0 && !C.okd){ if (!o.ok){ C.ask = {k:o.k, n:o.n}; return; } C.okd = true; logE(S, u, `${u.name} fires although the oval reaches our own men`, 'bad'); }
    C.ask = null; if (eff){ C.effect = true; C.trig = null; talk(S, 'Texas', 'Firing for effect.'); } else C.trig = {n:o.n, until:S.t + 90}; }
  else if (o.k === 'callNo') C.ask = null;
  else if (o.k === 'callCheck'){ const was = C.effect || C.trig; C.effect = false; C.trig = C.ask = null; talk(S, 'Texas', was || C.air ? `Check fire.${C.air ? ' Shells in the air will still land.' : ' The guns are silent.'}` : 'The guns are silent.'); }
  else if (o.k === 'callSafe'){ if (!C.P) C.safe = !!o.v; }
  else if (o.k === 'callAdj'){ if (!C.hand || !C.P || C.silent) return; shift(C, frame(S), o.r || 0, o.a || 0); C.in = [C.in[0] + (o.r || 0), C.in[1] + (o.a || 0)]; }
}

// ---------- guns, shells, spotter ----------
// from aimAndFire, at each step in which at least one turret is loaded and laid
function guns(S, u, T, ready, bearing, r, fd){
  const C = S.call; let l = null; if (!C.on || C.done || C.left <= 0 || S.t >= S.end) return;
  if (C.effect){ if (ready.length < bearing.length && ready.length < 2 || S.t - (u.fcm.lastFire ?? -999) < 20) return; if (C.silent && C.extra){ C.effect = false; return; } l = ready; }
  else if (C.trig){ if (S.t > C.trig.until){ C.trig = null; return; } if (ready.length < Math.min(C.trig.n, bearing.length)) return; l = ready.slice(0, C.trig.n); }
  else return;
  const o = oval(S); if (o.clear <= 0 && !C.okd){ C.ask = {k:C.effect ? 'callEffect' : 'callFire', n:l.length}; C.effect = false; C.trig = null; talk(S, 'Texas', 'Guns held. The oval now reaches our own men.', 'bad'); return; }
  if (C.silent) C.extra = 1; C.trig = null; shoot(S, u, T, l, r, fd, o);
}
function shoot(S, u, T, l, r, fd, o){
  const C = S.call, f = o.f, F = u.fcm;
  if (!C.P){ const e = C.e0; C.P = prior(f); C.b = [0, 1].map(i => RG.map * e[i] + RG.solR * f.r * e[2] * f.u[i] + RG.solD * f.r * e[3] * f.v[i] + o.c[i]); C.est = o.c.slice(); C.aim = o.c.slice(); C.r0 = f.r; }
  const sid = ++S.salvoN, gR = gauss(S) * RG.salR * f.r, gD = gauss(S) * RG.salD * f.r, dp = gunDisp(u) * f.r, I = inv3(o.M); let n = 0;
  for (const t of l){
    for (let g = 0; g < t.n && C.left > 0; g++){
      C.left--; if (t.he > 0) t.he--; else if (t.ap > 0) t.ap--; const eR = gR + gauss(S) * dp, eD = gD + gauss(S) * dp * 0.3; let d = [0, 1].map(i => C.b[i] + f.u[i] * eR + f.v[i] * eD);
      const v = [d[0] - o.c[0], d[1] - o.c[1]], m = Math.sqrt(dot(v, mv(I, v))); if (m > RG.K * 0.98) d = [0, 1].map(i => o.c[i] + v[i] * RG.K * 0.98 / m); // the oval's promise
      const x1 = T.x + d[0], y1 = T.y + d[1], [x0, y0] = toWorld(u, t.xl, t.zl);
      S.shells.push({from:u.id, tgt:T.id, x0, y0, x1, y1, z1:Math.max(0, S.land.height(x1, y1)), t0:S.t, tof:fd.tof, apex:fd.apex, fall:fd.fall, v:fd.v, sh:u.sh, type:'HE', hit:null, sid, main:true, r}); n++; }
    t.load = u.gl.load / u.crewK; t.firing = S.t; S.fx.push({k:'fire', id:u.id, t:t.i}); }
  if (!n) return; F.inAir++; F.salvo = sid; F.lastFire = u.firedT = S.t; u.st.fired += n; C.salvos++; C.air += n; C.r1 = f.r;
  C.sal[sid] = {n, left:n, sum:[0, 0], aim:C.aim.slice(), R:add3(salvoVar(f), gunVar(u, f).map(q => q / n))};
}
function land(S, sh){
  const C = S.call, T = S.fort, u = shipOf(S), d = [sh.x1 - T.x, sh.y1 - T.y], q = C.sal[sh.sid], dry = S.land.dist(sh.x1, sh.y1) < 0, side = C.gap - d[0] * C.nx - d[1] * C.ny, hit = Math.hypot(...d) < RG.near;
  C.air--; if (dry) C.near = Math.min(C.near, side); C.falls.push({x:sh.x1, y:sh.y1, sid:sh.sid, t:S.t}); if (C.falls.length > 80) C.falls.shift();
  S.fx.push(dry ? {k:'land', x:sh.x1, y:sh.y1, z:sh.z1, kg:sh.sh.kg, id:T.id, gun:hit ? 0 : -1} : {k:'splash', x:sh.x1, y:sh.y1, kg:sh.sh.kg, main:true});
  if (dry && side <= 0) C.own = true;
  if (hit){ C.hits++; u.st.hits++; T.st.recv++; if (C.hits >= RG.need && !C.silent && !C.own){ C.silent = S.t; C.trig = C.ask = null; T.turrets[0].ok = 'out'; T.dmg.out = true; talk(S, 'Shore party', 'Check fire! Check fire! The target is destroyed.', 'end'); } }
  if (!q) return; q.sum[0] += d[0]; q.sum[1] += d[1]; if (hit) q.hit = true; if (--q.left) return; u.fcm.inAir = Math.max(0, u.fcm.inAir - 1); delete C.sal[sh.sid]; C.rep.push(Object.assign(q, {at:S.t + RG.say}));
}
const words = (r, a) => [r ? `${r < 0 ? 'Left' : 'Right'} ${Math.abs(r)}` : '', a ? `${a < 0 ? 'Drop' : 'Add'} ${Math.abs(a)}` : ''].filter(Boolean).join('. ');
function report(S, q){
  const C = S.call; if (C.silent || C.own) return; const f = frame(S), m = [0, 1].map(i => q.sum[i] / q.n + C.aim[i] - q.aim[i]); // as if fired with the corrections made since
  { const P = C.P, W = inv3(add3(P, q.R)), e = mv(W, [m[0] - C.est[0], m[1] - C.est[1]]), k = mv(P, e); C.est = [C.est[0] + k[0], C.est[1] + k[1]]; C.P = inv3(add3(inv3(P), inv3(q.R))); }
  const st = C.hand ? 50 : 25, w = [f.v, f.u].map(x => { const y = -dot(C.est, x) / YD, s = Math.abs(y) < 150 ? st : 50; return Math.round(y / s) * s || 0; }), g = good(S, f); C.want = w; C.in = [0, 0]; C.good = g;
  if (!C.hand && (w[0] || w[1])) shift(C, f, w[0], w[1]);
  const c = words(...w), hit = q.hit ? 'Very close. ' : ''; talk(S, 'Shore party', C.effect ? `${hit}${c ? c + '. Keep firing.' : 'Good. Keep firing.'}` : `${hit}${c || 'On target'}. ${g ? 'Fire for effect.' : 'One more salvo.'}`);
}
// each step, after the ships and shells have moved
function tick(S, dt){
  const C = S.call, u = shipOf(S); if (S.over) return;
  if (C.P){ const q = (0.6 * u.v + 25 * Math.abs(u.turn)) * dt, s = Math.sqrt(q); if (q > 0){ C.P = [C.P[0] + q, C.P[1], C.P[2] + q]; C.b = [C.b[0] + gauss(S) * s, C.b[1] + gauss(S) * s]; } // moving, and above all turning, upsets the aim
    if (C.good && !C.silent && Math.sqrt(top3(C.P)) > 1.6 * Math.max(45, 0.008 * distOf(u, S.fort))){ C.good = false; const e = C.effect; C.effect = false; talk(S, 'Texas', `We have moved too far since the last correction.${e ? ' Guns held.' : ''} Fire one salvo for the spotter.`); } }
  while (C.rep.length && C.rep[0].at <= S.t) report(S, C.rep.shift());
  if (C.okd && S.tick % 4 === 0 && oval(S).clear > 0) C.okd = false;
  if (C.silent && C.effect && S.t - C.silent > 25) C.effect = false; // she stops by herself if the player doesn't
  const end = (k, text) => { C.done = k; C.effect = false; C.trig = C.ask = null; S.over = true; finish(S, text); };
  if (C.own) end('own', 'A shell fell among our own men. The exercise is over.');
  else if (C.silent){ if (!C.air && !C.effect) end('won', 'Target destroyed. The call is answered.'); }
  else if (S.t >= S.end){ if (!C.air) end('time', 'Time is up. The call was not answered.'); }
  else if (C.left <= 0 && !C.air) end('shells', 'No shells are left for this call. The target still stands.');
}
const hash = C => [C.left, C.hits, C.salvos, C.on, C.good, C.done, ...C.b, ...C.est];

// ---------- plots ----------
const ORANGE = '#ffab4a';
function drawOval(g, V, S){
  const C = S.call, T = S.fort, o = oval(S), bad = o.clear <= 0, a = 0.5 * Math.atan2(2 * o.M[1], o.M[0] - o.M[2]), hi = top3(o.M), lo = o.M[0] + o.M[2] - hi, X = V.X(T.x + o.c[0]), Y = V.Y(T.y + o.c[1]);
  g.beginPath(); g.ellipse(X, Y, Math.max(2, RG.K * Math.sqrt(hi) * V.sc), Math.max(2, RG.K * Math.sqrt(Math.max(lo, 0)) * V.sc), -a, 0, 7); g.fillStyle = bad ? 'rgba(255,96,96,0.28)' : 'rgba(255,255,255,0.2)'; g.fill(); g.lineWidth = 2; g.strokeStyle = bad ? '#ff8080' : '#fff'; g.stroke(); g.lineWidth = 1; void C; return o;
}
function drawLine(g, V, S, half){
  const C = S.call, T = S.fort, bx = T.x + C.nx * C.gap, by = T.y + C.ny * C.gap, tx = C.ny, ty = -C.nx, p = (s, d) => [V.X(bx + tx * s + C.nx * d), V.Y(by + ty * s + C.ny * d)], q = [p(-half, 0), p(half, 0), p(half, half), p(-half, half)];
  g.beginPath(); q.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.closePath(); g.fillStyle = 'rgba(255,171,74,0.2)'; g.fill(); g.beginPath(); g.moveTo(...q[0]); g.lineTo(...q[1]); g.lineWidth = 2.5; g.strokeStyle = ORANGE; g.stroke(); g.lineWidth = 1; return p;
}
// on the ordinary plots, small and large
function plot(S, g, V, big){ g.save(); const p = drawLine(g, V, S, 2500); drawOval(g, V, S); if (big){ g.fillStyle = ORANGE; g.font = '600 14px Barlow Condensed, sans-serif'; g.fillText('Our own men', ...p(-400, 1500)); } g.restore(); }
// the target plot: a square of ground round the target
function drawTarget(cv){
  const S = BT.S, C = S.call, T = S.fort, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){ cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const o = oval(S), want = Math.max(650, Math.hypot(...o.c) + RG.K * Math.sqrt(top3(o.M)) * 1.08); UI.ext = UI.ext ? UI.ext + (want - UI.ext) * 0.15 : want; const sc = Math.min(w, h) / 2 / UI.ext, V = {sc, X:x => w / 2 + (x - T.x) * sc, Y:y => h / 2 - (y - T.y) * sc}, g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#1d3a52'; g.fillRect(0, 0, w, h); const L = S.land.line; g.beginPath(); for (let i = 0; i < S.land.n; i++) i ? g.lineTo(V.X(L[2 * i]), V.Y(L[2 * i + 1])) : g.moveTo(V.X(L[0]), V.Y(L[1])); g.closePath(); g.fillStyle = '#4d5a45'; g.fill();
  const p = drawLine(g, V, S, 4000), f = o.f; g.setLineDash([4, 5]); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(V.X(T.x - f.u[0] * 4000), V.Y(T.y - f.u[1] * 4000)); g.lineTo(V.X(T.x), V.Y(T.y)); g.stroke(); g.setLineDash([]);
  drawOval(g, V, S); const last = C.falls.length ? C.falls[C.falls.length - 1].sid : 0; for (const q of C.falls){ const a = q.sid === last ? 1 : 0.35; g.fillStyle = `rgba(255,214,120,${a})`; g.beginPath(); g.arc(V.X(q.x), V.Y(q.y), q.sid === last ? 3 : 2, 0, 7); g.fill(); }
  const x = V.X(T.x), y = V.Y(T.y); g.strokeStyle = '#ff6b6b'; g.lineWidth = 2; g.strokeRect(x - 5, y - 5, 10, 10); g.beginPath(); g.arc(x, y, Math.max(8, RG.near * sc), 0, 7); g.lineWidth = 1; g.stroke();
  g.font = '600 13px Barlow Condensed, sans-serif'; g.fillStyle = ORANGE; const q = p(0, 34 / sc); g.textAlign = 'center'; g.fillText('Our own men', clamp(q[0], 40, w - 40), clamp(q[1], 14, h - 6)); g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText('N', 8, 16); g.beginPath(); g.moveTo(22, 5); g.lineTo(26, 16); g.lineTo(22, 13.5); g.lineTo(18, 16); g.fill();
}

// ---------- screen ----------
const UI = {n:2, ext:0, paused:false, S:null};
const ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m6.500 6.500 11 11"/></svg>';
const css = `#cgSay,#cgMap,#cgCard,#cgAsk,#cgAdj{display:none}
body.bcall #hxBar,body.bcall #hxTar,body.bcall #hxGun .f,body.bcall #hxGun .n{display:none!important}
#cgBar{display:flex;gap:4px;padding:4px}#cgBar button{height:64px;min-width:64px;padding:0 12px;background:rgba(255,255,255,.08);font:600 15px/18px var(--cond);position:relative}#cgBar button:disabled{opacity:.45}#cgBar button small{display:block;font:500 13px/16px var(--cond);color:var(--muted)}#cgBar button[aria-pressed=true]{background:#f2f4f2;color:#14181b}#cgBar button[aria-pressed=true] small{color:#3f484e}
#cgBar .cf{min-width:148px;background:#c22f2a;color:#fff;font-size:20px;line-height:24px}#cgBar .cf small{color:#fff}@media(hover:hover){.hx #cgBar .cf:hover:not(:disabled){background:#db3a34}}#cgBar p{margin:0;padding:20px 16px}#cgBar kbd,#cgSafe kbd{position:absolute;left:6px;top:2px}#cgBar .cf kbd{color:#fff}#cgBar button[aria-pressed=true] kbd,#cgSafe[aria-pressed=true] kbd{color:#3f484e}
#cgSay{position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(440px,calc(100% - 520px));padding:8px 16px;font-size:16px;line-height:22px;background:rgba(16,22,28,.88)}#cgSay b{display:block;font:600 13px/16px var(--cond);color:var(--muted)}
body.bcall #cgSay:not(:empty),body.bcall #cgMap{display:block}
#cgMap{right:12px;top:276px;width:232px;padding:4px}#cgPlot{display:block;width:224px;height:200px;border-radius:8px}#cgState{padding:8px;font-size:14px;line-height:20px}#cgState b{display:block;font-weight:600}#cgState .bad{color:var(--warn)}#cgState .tag{display:block;color:var(--muted);font-size:13px;line-height:16px;margin-top:4px}
#cgSafe{display:block;position:relative;width:100%;min-height:44px;padding:4px 20px;margin-top:4px;background:rgba(255,255,255,.08)!important;font:500 14px/18px var(--cond)}#cgSafe[aria-pressed=true]{background:#f2f4f2!important;color:#14181b}
body.bcall #cgAdj.on{display:flex}#cgAdj{left:50%;bottom:92px;transform:translateX(-50%);gap:4px;padding:4px;align-items:center}#cgAdj button{min-width:64px;min-height:44px;background:rgba(255,255,255,.08);font:600 14px/18px var(--cond)}#cgAdj span{padding:0 8px;min-width:112px;text-align:center}
body.bcall #cgAsk.on,body.bcall #cgCard.on{display:block}#cgAsk,#cgCard{left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 24px));padding:16px;background:rgba(16,22,28,.95);font-size:15px;line-height:22px;z-index:7}#cgAsk{border:2px solid var(--warn)}
#cgAsk b,#cgCard b.t{display:block;font:600 20px/24px var(--cond);margin-bottom:4px}#cgCard .tag{color:${ORANGE};font:600 14px/18px var(--cond)}#cgCard table{width:100%;margin:8px 0;border-collapse:collapse}#cgCard td{padding:4px 0;border:0;color:#f2f4f2;vertical-align:top}#cgCard td:first-child{width:96px;color:var(--muted)}#cgCard p{margin:8px 0}
#cgAsk .row,#cgCard .row{display:flex;gap:8px;margin-top:12px}#cgAsk button,#cgCard button{flex:1;min-height:44px;background:rgba(255,255,255,.12);font-weight:600}#cgAsk .no,#cgCard .go{background:#f2f4f2;color:#14181b}@media(hover:hover){.hx #cgAsk .no:hover,.hx #cgCard .go:hover{background:#fff}}
body.bcall.bfull #hxMsg{bottom:152px}body.bcall.bfull[data-bwin]:not([data-bwin=view]) #cgMap{display:none}body.bfull.bmap.bcall #cgAsk.on{display:block!important}
@media(max-height:700px){#cgMap{top:12px;right:252px}}
@media(max-width:1139px){#cgBar{grid-column:1/-1;grid-row:1;justify-self:center}#cgAdj{bottom:172px}body.bcall.bfull #hxMsg{bottom:232px}}
@media(max-width:700px) and (max-aspect-ratio:5/4){#cgSay{left:8px;right:8px;top:200px;width:auto;transform:none}#cgMap{right:8px;top:276px;width:148px}#cgPlot{width:140px;height:124px}#cgBar{grid-row:auto;justify-self:stretch}#cgBar button{flex:1;min-width:0;padding:0 4px;height:56px}#cgBar .cf{min-width:0;flex:1.6}#cgAdj{bottom:200px;width:calc(100% - 16px)}#cgAdj button{min-width:0;flex:1}#cgAdj span{min-width:72px}body.bcall.bfull #hxMsg{bottom:260px}}
body.touch #cgBar kbd,body.touch #cgAdj kbd,body.touch #cgSafe kbd{display:none}
body.pland.bcall #bMini,body.pland.bcall #hxZoom{display:none}body.pland.bcall #hxMap{width:0;height:0;padding:0;background:none}body.pland.bcall #hxTime{right:184px}body.pland.bcall #hxRow #hxMicro{right:calc(var(--sr) + 184px)}
body.pland #cgMap{right:var(--sr);top:8px;width:176px;padding:4px}body.pland #cgPlot{width:168px;height:96px}body.pland #cgState{padding:4px 4px 0;font-size:13px;line-height:16px}body.pland #cgState .tag{margin-top:0}
body.pland #cgSay{left:calc(var(--sl) + clamp(132px,18vw,168px) + 8px);right:calc(var(--sr) + 184px);top:60px;transform:none;width:auto;padding:4px 12px;font-size:15px;line-height:20px}
body.pland #hxRow #cgBar{position:absolute;right:var(--sr);bottom:var(--sb);width:264px;height:160px;background:none;pointer-events:none;display:block;padding:0}body.pland #cgBar button{position:absolute;min-width:0;padding:0;border-radius:50%;background:rgba(16,22,28,.8);font-size:14px;line-height:16px}
body.pland #cgBar .cf{right:0;bottom:0;width:100px;height:100px;background:#c22f2a;font-size:18px;line-height:20px;border:2px solid #fff}body.pland #cgBar .fs{right:108px;bottom:0;width:80px;height:80px;border:2px solid #a3afb6}body.pland #cgBar .fs.rdy{border-color:#7fd48a}body.pland #cgBar .fe{right:108px;bottom:88px;width:68px;height:68px}body.pland #cgBar .fe.rdy{border:2px solid #7fd48a}body.pland #cgBar .gn{right:196px;bottom:0;width:60px;height:60px}body.pland #cgBar button[aria-pressed=true]{background:#f2f4f2}body.pland #cgBar button small{font-size:13px;line-height:14px}
body.pland #cgSafe{position:fixed;left:calc(var(--sl) + 184px);right:calc(var(--sr) + 272px);bottom:var(--sb);width:auto;min-height:48px;margin:0;background:rgba(16,22,28,.8)!important}body.pland #cgSafe[aria-pressed=true]{background:#f2f4f2!important}
body.pland.bcall #cgAdj.on{display:grid;grid-template-columns:1fr 1fr;left:calc(var(--sl) + 184px);right:calc(var(--sr) + 272px);bottom:var(--sb);transform:none}body.pland #cgAdj span{grid-column:1/3;min-width:0;padding:0;font-size:13px}body.pland #cgAdj button{min-width:0}
body.pland.bcall #hxGun{width:1px;height:1px}body.pland.bcall #hxGun .g{right:184px;bottom:84px;width:56px;height:56px}body.pland.bcall #hxGun .p{right:186px;bottom:148px}body.pland.bcall .bglassm span{display:none}body.pland.bcall.bfull #hxMsg{bottom:calc(var(--sb) + 104px);max-width:300px}
body.pland #cgCard,body.pland #cgAsk{padding:12px 16px;font-size:14px;line-height:19px;width:min(560px,calc(100% - 24px));max-height:calc(100% - 12px);overflow-y:auto}body.pland #cgCard td{padding:1px 0}body.pland #cgCard table,body.pland #cgCard p{margin:4px 0}body.pland #cgCard .row{margin-top:8px}`;
{ const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

function build(el){
  UI.S = BT.S; UI.ext = 0; UI.n = 2; el.insertAdjacentHTML('beforeend', '<div class="hxf" id="cgSay" role="status"></div><div class="hxf" id="cgMap"><canvas id="cgPlot" role="img" aria-label="Plot of the target: the oval where the next shells will land, and the orange line our own men stand behind"></canvas><div id="cgState"></div><div id="cgSafeBox"></div></div><div class="hxf" id="cgAdj" role="group" aria-label="Corrections in yards"></div><div class="hxf" id="cgAsk" role="alertdialog" aria-label="The oval reaches our own men"></div><div class="hxf" id="cgCard" role="dialog" aria-label="A call from ashore"></div>');
  $('#hxBar').insertAdjacentHTML('afterend', '<div class="hxf" id="cgBar" role="toolbar" aria-label="Fire orders"></div>');
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const goalHTML = S => `<div class="hxs hxgoal"><span>${S.call.left} shells</span><span>${clock(Math.max(0, S.end - S.t))} left</span></div>`;
// turrets loaded, and when the next will be
function gunNews(S){ const u = shipOf(S), rb = n180(brgOf(u, S.fort) - u.hdg), l = u.turrets.filter(t => t.ok === 'ok' && arcOK(t.arc, t.side, rb, t.cross)), rdy = l.filter(t => t.load <= 0 && Math.abs(n180(rb - t.train)) < 1.5).length, wait = l.filter(t => t.load > 0).map(t => t.load); return {bear:l.length, rdy, wait:wait.length ? Math.ceil(Math.min(...wait)) : 0}; }
function draw(){
  const S = BT.S, C = S.call, live = !!mine() && !BT.replay, card = !C.on && live;
  if (card || C.ask && live){ if (!BT.paused){ BT.paused = true; BT.acc = 0; } UI.paused = true; } // time stands still while a question is open
  if ((card || C.ask) && live && HX.locked) api.freeMouse(true);
  hxPut('cgCard', card ? cardHTML(S) : ''); $('#cgCard').classList.toggle('on', card);
  hxPut('cgAsk', C.ask && live ? `<b>The oval reaches our own men</b>One shell among them ends the exercise. Move closer, or fire along the orange line instead of across it.${C.P ? '' : ' You can also aim the first salvo to the safe side.'}<div class="row"><button data-cg="yes">Fire anyway</button><button class="no" data-cg="no">Hold fire</button></div>` : ''); $('#cgAsk').classList.toggle('on', !!C.ask && live);
  hxPut('cgSay', C.say.text ? `<b>${C.say.who}, ${fmtClock(S.sc.start, C.say.t)}</b>${esc(C.say.text)}` : '');
  const o = oval(S), q = Math.round(yds(o.clear) / 10) * 10; hxPut('cgState', `<b class="${o.clear <= 0 ? 'bad' : ''}">${o.clear <= 0 ? 'Oval reaches our men' : `Oval clear by ${fmtN(Math.max(q, 10))} yards`}</b>Range ${fmtN(Math.round(yds(o.f.r) / 100) * 100)} yd (${(o.f.r / 1000).toFixed(1)} km)<br>Close hits: ${Math.min(C.hits, RG.need)} of ${RG.need}<span class="tag">Practice, not history</span>`);
  hxPut('cgSafeBox', live && C.on && !C.P && (C.safe || o.away) ? `<button id="cgSafe" data-cg="safe" aria-pressed="${C.safe}">${kb('s4')}${o.away ? `First salvo ${fmtN(o.away)} yards to the safe side` : 'Safe side not needed here'}</button>` : '');
  { const a = $('#cgAdj'), on = live && C.hand && !!C.P && !C.silent; a.classList.toggle('on', on); hxPut('cgAdj', on ? `<button data-cg="left">${kb('s5')} Left 50</button><button data-cg="right">${kb('s6')} Right 50</button><span>${words(...C.in) || (words(...C.want) ? 'Enter his correction' : 'No correction')}</span><button data-cg="drop">${kb('s7')} Drop 50</button><button data-cg="add">${kb('s8')} Add 50</button>` : ''); }
  if (!live) hxPut('cgBar', `<p>${BT.replay ? 'Replay: orders are played back from the record.' : 'The exercise is over.'}</p>`);
  else { const g = gunNews(S), ok = canFire(S), need = Math.min(UI.n, g.bear), st = C.trig ? 'Waiting for guns' : !g.bear ? 'Turn: no guns bear' : g.rdy >= need ? 'Ready' : g.wait ? `${g.wait} s` : 'Training';
    hxPut('cgBar', `<button class="gn" data-cg="guns" title="How many guns fire in one salvo">${UI.n === 9 ? 'All' : UI.n * 2}<small>guns</small>${kb('s3')}</button><button class="fs ${ok && g.bear && g.rdy >= need ? 'rdy' : ''}" data-cg="fire" ${ok && !C.effect ? '' : 'disabled'} title="Fire one salvo for the spotter to correct">Fire salvo<small>${st}</small>${kb('s1')}</button><button class="fe ${C.good && ok ? 'rdy' : ''}" data-cg="effect" aria-pressed="${C.effect}" ${C.good && ok ? '' : 'disabled'} title="Every gun that bears, as fast as they load, until you check fire">For effect<small>${C.effect ? 'Firing' : C.good ? 'He is ready' : 'Not yet'}</small>${kb('s2')}</button><button class="cf" data-cg="check">Check fire<small>${C.air ? `${C.air} in the air` : 'Stop the guns'}</small>${kb('cease')}</button>`); }
  drawTarget($('#cgPlot'));
}
function cardHTML(S){ const c = S.sc.call, C = S.call;
  return `<div class="tag">Practice, not history. The voices are invented.</div><b class="t">A call from ashore</b><table><tbody><tr><td>From</td><td>Shore party. They can see the target. You can't.</td></tr><tr><td>Target</td><td>An empty gun position near the coast. Put ${RG.need} shells within ${yds(RG.near)} yards (${RG.near} m).</td></tr><tr><td>Our own men</td><td>${c.gap} yards (${Math.round(C.gap / 10) * 10} m) to the ${dir8(c.n)} of it, behind the orange line</td></tr><tr><td>You have</td><td>${c.shells} shells, until ${fmtClock(S.sc.start, S.end).slice(0, 5)}</td></tr></tbody></table>
  <p>The oval on the plot shows where your next shells will land. Keep it off the orange line. It shrinks as you close in, and as the spotter corrects you. ${C.hand ? 'On Full Simulation you enter his corrections.' : 'His corrections are applied for you.'}</p><div class="row"><button class="go" data-cg="take">Take the call</button></div>`; }
function act(a){
  const S = BT.S, u = mine(), C = S && S.call; if (!C || !u) return; const send = o => order(S, u.id, o, true), go = () => { if (UI.paused){ UI.paused = false; BT.paused = false; } };
  if (a === 'take'){ send({k:'callTake'}); go(); }
  else if (!C.on) return;
  else if (a === 'no'){ send({k:'callNo'}); go(); }
  else if (a === 'yes'){ if (C.ask) send({k:C.ask.k, n:C.ask.n, ok:1}); go(); }
  else if (a === 'check'){ send({k:'callCheck'}); go(); }
  else if (C.ask) return;
  else if (a === 'guns') UI.n = UI.n === 1 ? 2 : UI.n === 2 ? 9 : 1;
  else if (a === 'fire'){ if (C.effect) toast('Already firing for effect.'); else if (canFire(S)){ if (!gunNews(S).bear) toast('No guns bear: turn the ship.'); send({k:'callFire', n:UI.n}); } }
  else if (a === 'effect'){ if (!C.good) toast('Wait until the spotter says "Fire for effect".'); else if (!C.effect && canFire(S)) send({k:'callEffect'}); }
  else if (a === 'safe'){ if (!C.P) send({k:'callSafe', v:C.safe ? 0 : 1}); }
  else if (C.hand && ['left', 'right', 'drop', 'add'].includes(a)) send({k:'callAdj', r:a === 'left' ? -50 : a === 'right' ? 50 : 0, a:a === 'drop' ? -50 : a === 'add' ? 50 : 0});
  BT.lastUI = 0;
}
// keys and buttons of the ordinary battle that mean something else here, or nothing. True: dealt with
const KEYS = {s1:'fire', s2:'effect', s3:'guns', s4:'safe', s5:'left', s6:'right', s7:'drop', s8:'add', cease:'check', s9:'', s10:'', mark:'', next:''};
function key(a){ if (!(a in KEYS)) return a === 'pause' && !!BT.S.call.ask; if (KEYS[a]) act(KEYS[a]); return true; }
// on the bar the press itself counts, so a second thumb works while the first holds the rudder; click serves the keyboard
document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-cg]'); if (!b || b.disabled || e.button || b.closest('#cgAsk,#cgCard')) return; e.preventDefault(); act(b.dataset.cg); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cg]'); if (b && !b.disabled && (e.detail === 0 || b.closest('#cgAsk,#cgCard'))) act(b.dataset.cg); // the two cards answer to the whole click, or a tap would go on to the button underneath
  const n = e.target.closest && e.target.closest('#rgNew'); if (n && BT.S) startBattle(spec((Math.random() * 4294967296) >>> 0), BT.S.set, (Math.random() * 4294967296) >>> 0); });

function targetHTML(S){ const C = S.call; return `<div class="bsel"><h3>Practice target</h3><div class="note">An empty gun position. Practice, not history.</div><table><tbody><tr><td>Shells close enough</td><td class="n">${Math.min(C.hits, RG.need)} of ${RG.need}</td></tr><tr><td>Our own men</td><td class="n">${S.sc.call.gap} yards to the ${dir8(S.sc.call.n)}</td></tr></tbody></table></div>`; }
function reportHTML(S){
  const C = S.call, c = S.sc.call, row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`, km = m => `${fmtN(Math.round(yds(m) / 100) * 100)} yards (${(m / 1000).toFixed(1)} km)`, t = {won:'Target destroyed', own:'A shell fell among our own men', time:'Time is up', shells:'No shells left'}[C.done] || 'Ended early', p = {won:'The call is answered, and no shell crossed the line.', own:'The exercise is over. You can try again.', time:'The call was not answered in time.', shells:'The target still stands.'}[C.done] || '';
  return `<h2>Exercise report</h2><div class="note">Fire support practice. Practice, not history: the target, the men ashore and the voices are invented.</div><div class="card"><div class="t">${t}</div>${p ? `<div class="note">${p}</div>` : ''}</div>
  <table><tbody>${row('Time used', `${clock(S.t)} of ${clock(S.end)}`)}${row('Shells fired', `${c.shells - C.left} of ${c.shells}, in ${C.salvos} salvo${C.salvos === 1 ? '' : 's'}`)}${row('Shells close enough', `${C.hits}, ${RG.need} needed`)}${C.salvos ? row('Range, first salvo', km(C.r0)) + row('Range, last salvo', km(C.r1)) : ''}${C.done !== 'own' && C.near < 1e8 ? row('Closest shell to our own men', `${fmtN(yds(C.near))} yards (${fmtN(Math.round(C.near))} m)`) : ''}</tbody></table>
  <div class="row" style="margin-top:16px"><button class="btn pri" id="rgNew">Another call</button><button class="btn" id="bAgain">Same place again</button><button class="btn" id="bReplay">Watch the replay</button><button class="btn" id="bSetup">New battle</button></div>`;
}
const setupHTML = () => `<div class="card cur"><div class="t">Answer a call for fire</div><div class="note">Practice, not history. USS Texas as of June 1944, on the coast near Cherbourg. The target, the men ashore and the voices are invented.</div>
  <p>Men ashore can see the target. You can't. They tell you where your shells fall and how to correct. Our own men are close by, behind an orange line.</p><p>The oval on the plot shows where the next shells will land. One shell among our own men ends the exercise.</p><div class="note">${RG.shells} shells, ${RG.limit / 60} minutes. The place changes with each call. The ground round the target counts as level: hills do not stop shells yet.</div></div>
  <div class="note">With Captain's Log and Standard the spotter's corrections are applied for you. With Full Simulation you enter them.</div>`;

// ---------- the target in 3D: an empty gun pit with a white screen, and orange posts along the safety line. No people ----------
function model(Geo, M4, d){
  const con = [0.50, 0.485, 0.45], earth = [0.27, 0.22, 0.15], white = [0.82, 0.81, 0.76], dark = [0.2, 0.2, 0.19], org = [0.95, 0.42, 0.06], G = () => new Geo(() => con), g = G(), body = G(), arm = G(), z = d.z, Q = landOf(coastOf('cherbourg'));
  g.box(0, z - 9, 0, 34, 9.3, 34, earth, {tx:0.86, tz:0.86}); g.cyl(0, z, 0, 7, 7, 0.8, 32, con);
  for (let k = 0; k < 22; k++){ const a = k / 22 * 6.283; g.with(M4.mul(M4.T(Math.cos(a) * 13, z - 1.5, Math.sin(a) * 13), M4.Ry(-a)), () => g.box(0, 0, 0, 6, 4, 5, earth, {tx:0.35, tz:0.8})); }
  const e = d.n * RAD, nx = Math.sin(e), ny = Math.cos(e); for (let s = -2000; s <= 2000; s += 100){ const x = nx * d.gap * YD + ny * s, y = ny * d.gap * YD - nx * s, X = d.at[0] + x, Y = d.at[1] + y; if (Q.dist(X, Y) > -20) continue; g.box(y, Q.height(X, Y) - 1, x, 3, 11, 3, org); }
  body.box(0, 0, 0, 0.4, 7, 10, white); arm.box(0.3, 2, 0, 0.3, 1, 6, dark);
  return {static:g, turrets:[{body, guns:arm, x:0, y:z + 0.8, z:0, trun:[0, 1, 0], muzzles:[[1, 0, 0]]}], radars:[], detail:G(), fine:null, inst:[], funnelTops:[], stations:[], bridgeTop:[0, z + 8, 0]};
}
return {RG, spec, setup, apply, guns, land, tick, hash, oval, plot, build, draw, goalHTML, key, act, targetHTML, reportHTML, setupHTML, model, UI};
};
