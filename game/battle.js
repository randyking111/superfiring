// Battleship Designer: battle simulator (Phase 4).
// Loaded by index.html, which hands over the designer's internals (data tables, design math, model builder, renderer).
// Simulation, scenarios, battle view and battle interface; see the project notes for the model and its limits.
window.__BSD_BATTLE = function(E){ 'use strict';
const {$, AA, BOILERS, CAM, CREW_STRIDE, ENGINES, FC_LEVELS, GFX, GLSL_SEA, seaUni, GLSL_COMMON, GLSL_SHADOW, I4, LIGHTS, LS, LT, LTt, M4, MAIN_GUNS, MODEL_FLAGS, PLANES, R, RADARS, SC, SECONDARIES, SFC, ST, TEMPLATES, available, buildShip, byV, camPreset, checks, clamp, clone, compute, crewLook, crewPersonGeo, deckAt, ensureTargets, esc, fmt, fsq, get, halfWAt, hash, instMesh, lin, lookUniforms, merge, meshFree, mapClosed, meshFromGeo, mix, norm, solidMap, pointBuf, postProcess, redo, renderAll, scheduleRebuild, sel, set, shade, tN, tZ, tur, turretR, undo, xOf, styleOf, bowOver, foamLine, withStyle, wearOf, uploadPattern, markOf, sideMarks, hex, flagWind, SMALL_SHIPS} = E;
const deckOf = (u, f, h) => withStyle(u.hs || (u.hs = styleOf(u.d)), () => deckAt(f, h));
// ---------- Battle: shells, ballistics, penetration (Phase 4) ----------
// Shell weight (kg) and muzzle velocity (m/s, new gun) for the AP round of each main gun. Checked 23 Dec 2026 against
// NavWeaps and Wikipedia gun pages; sources, conflicts and the figures still unconfirmed: claude/battle-data-check.md.
// Keys without a MAIN_GUNS entry are other shells for the same gun, chosen by a design's main.shell.
const SHELLS = {
  us12_45:[394.6, 823], us12_50:[394.6, 869], us14_45:[635, 792], us14_50:[635, 823], us16_45:[957, 792], us16_45b:[1225, 701], us16_50:[1225, 762], lx16_50:[957, 853], // lx16_50: Mark 2, 2,110-lb shell at 2,800 ft/s (NavWeaps)
  tl18_50:[1315, 823], // ESTIMATE for the 18"/50 that existed only on paper (Tillman design IV-2): shell and speed of the real 18"/48 Mark 1 (NavWeaps)
  us14_45m:[680, 792], us16_45m5:[1016, 768], // modernized 14"/45 (1930s) and 16"/45 Mk 5 with heavier shells
  uk12_45:[386, 831], uk12_50:[389.8, 869], uk135:[567, 787], uk135h:[635, 759], uk15_42:[871, 747], uk16_45:[929, 788], uk18_45:[1323, 808], uk14_45:[721, 757],
  jp12_45:[386, 810], jp12_50:[386, 869], jp14_45:[673.5, 775], jp16_45:[1020, 780], jp18_45:[1460, 780],
  fr12_45:[432, 783], fr134:[555, 794], fr13_50:[560, 870], fr15_45:[884, 830],
  de11_45:[302, 855], de11_50:[302, 880], de12_50:[405.5, 855], de15_45:[750, 800], de11_54:[330, 890], pz11_52:[300, 910, 1.17], de15_52:[800, 820], de16_52:[1030, 810],
  ru12_52:[470.9, 762], ru12_52m:[470.9, 762], // 305 mm/52 Pattern 1907, shell of 1911 (NavWeaps); m: the same shell, served faster after the 1931-34 rebuild
  it12_46:[417.7, 840], it126:[525, 830], it15_50:[885, 850],
  ag6_47:[59, 762] // 6"/47 dual-purpose, Mississippi AG-128: 130-lb armor-piercing shell at 2,500 ft/s (NavWeaps)
};
// Loading (rules 4). Per gun: [load, lo, hi, rate]: seconds from firing to loaded with the barrel at a loading angle; lowest and highest
// angle (degrees) it can be loaded at; elevating speed (degrees a second). Time spent lowering and raising the barrel comes on top.
// load = the published cycle, or 60 / the middle of the published rounds a minute, less the barrel movement for fire at 10 degrees.
// Sources and which figures are estimates: claude/rate-of-fire.md. ANY = loads at every angle.
const ANY = [-10, 90];
const LOADING = {
  us14_45:[38.6, 0, 0, 4], us14_45m:[31.9, 0, 0, 4], us14_50:[21, 0, 0, 3], us16_45:[37.8, 1, 1, 8], us16_50:[29.2, 5, 5, 12],
  lx16_50:[28.8, 5, 5, 8], // 2 rounds a minute, loading at 5 degrees (NavWeaps); elevating speed not found: that of the 16"/45 Mark 1
  uk12_45:[40, ...ANY, 3], uk135:[34.3, ...ANY, 3], uk15_42:[36, ...ANY, 5], uk16_45:[38.6, 3, 3, 10], uk14_45:[28.8, 5, 5, 8],
  jp14_45:[30, -5, 20, 5], jp16_45:[30, -5, 20, 5], jp18_45:[30, 3, 3, 8],
  fr13_50:[34.3, -5, 15, 6], fr15_45:[36.4, ...ANY, 5.5],
  de12_50:[21.5, 5, 5, 4], de15_45:[17.5, 2.5, 2.5, 5], de11_54:[15.1, 2, 2, 8], pz11_52:[21.5, 2, 2, 8], de15_52:[25.5, 2.5, 2.5, 6],
  it12_46:[30, ...ANY, 5], it15_50:[43.5, 15, 15, 6],
  ru12_52:[33.3, -5, 15, 3.5], ru12_52m:[20, -3, 15, 3.5], // 1.8 rounds a minute as built (NavWeaps); 3 after the rebuild, 2 above 15 degrees (alternathistory.ru)
  de16_52:[25.5, 2.5, 2.5, 6], // H-39: cycle published (about 2 rounds a minute); loading angle and elevating speed taken from the 38 cm, an estimate
  ag6_47:[5, -5, 78, 10], // Mississippi AG-128: 12 rounds a minute, loads at any angle (NavWeaps); elevating speed is an ESTIMATE
  // ESTIMATES, from the nearest gun of the same navy or general reference
  uk18_45:[38.6, 3, 3, 10], // never built: 1.5 rounds a minute, the lower figure expected in 1921
  tl18_50:[34.7, 1, 1, 8], // 1.5 to 1.75 rounds a minute, as the real 18"/48 Mark 1 (NavWeaps); angles and elevating speed as us16_45
  us12_45:[25, 0, 0, 4], us12_50:[25, 0, 0, 4], us16_45b:[29.2, 5, 5, 12], uk12_50:[40, ...ANY, 3], jp12_45:[40, ...ANY, 3], jp12_50:[40, ...ANY, 3],
  fr12_45:[40, ...ANY, 4], fr134:[34.3, ...ANY, 4], de11_45:[17.5, 5, 5, 4], de11_50:[17.5, 5, 5, 4], it126:[28, 5, 5, 5]
};
const SALVO_GAP = 20; // shortest time (s) between a battleship's salvos under rules 4: time to correct and lay. Game value.
// The first 14-inch twins (New York class) loaded by hand; the triples of the next classes had power rammers
function loadingOf(d, small, s){
  const M = d.main, k = M.gun === 'us14_45' && d.main.turrets.some(t => tN(t, d) >= 3) ? 'us14_45m' : LOADING[M.shell] ? M.shell : M.gun;
  const [load, lo, hi, rate] = !small && LOADING[k] || [60 / s.rof, ...ANY, 5];
  return {load, lo, hi, rate};
}
// Seconds between two rounds from one gun laid at `elev`, for a crew working at speed k
const cycleTime = (g, elev, k) => g.load / k + 2 * Math.abs(elev - clamp(elev, g.lo, g.hi)) / g.rate;
// Drag of a pointed naval shell against Mach number (G7-like shape). Early long-range shells (blunt 2–4 crh heads,
// before about 1920) get a higher form factor; modern long-head shells about 1.
const CD_M = [[0, 0.120], [0.7, 0.120], [0.9, 0.140], [1.0, 0.380], [1.2, 0.400], [1.5, 0.360], [2.0, 0.300], [2.5, 0.262], [3.0, 0.240], [4.0, 0.225]];
const cdAt = M => { for (let i = 1; i < CD_M.length; i++) if (M <= CD_M[i][0]){ const [a, ca] = CD_M[i - 1], [b, cb] = CD_M[i]; return ca + (cb - ca) * (M - a) / (b - a); } return CD_M[CD_M.length - 1][1]; };
const formFactor = year => year < 1917 ? 1.55 : year < 1925 ? 1.25 : 1.0;
function gunShell(gunV, shell){
  const G = byV(MAIN_GUNS, gunV), s = SHELLS[shell] || SHELLS[gunV];
  return {cal:G.cal, mm:G.cal * 25.4, kg:s ? s[0] : 635 * Math.pow(G.cal / 14, 3), mv:s ? s[1] : 790, i:s && s[2] || formFactor(G.year), year:G.year, label:G.label}; // s[2]: drag factor of a shell whose published range table the usual one misses
}
function secShell(S){ const mm = (S.cal || 5) * 25.4; return {cal:S.cal || 5, mm, kg:1.27e-5 * mm * mm * mm, mv:S.kind === 'casemate' ? 850 : 800, i:formFactor(S.year) * 1.05, year:S.year, label:S.label}; }
// Point-mass trajectory with drag and an exponential atmosphere. Returns [range, time of flight, angle of fall (deg), striking velocity, apex].
function flyShell(sh, elevDeg){
  const d = sh.mm / 1000, k0 = 1.225 * Math.PI * d * d / 4 / (2 * sh.kg) * sh.i;
  let x = 0, y = 0, vx = sh.mv * Math.cos(elevDeg * Math.PI / 180), vy = sh.mv * Math.sin(elevDeg * Math.PI / 180), t = 0, apex = 0;
  const dt = 0.05;
  const acc = (vx, vy, y) => { const v = Math.hypot(vx, vy), k = k0 * Math.exp(-Math.max(y, 0) / 8500) * cdAt(v / 340) * v; return [-k * vx, -9.81 - k * vy]; };
  for (let n = 0; n < 4000; n++){
    const [ax, ay] = acc(vx, vy, y);
    const mx = vx + ax * dt / 2, my = vy + ay * dt / 2, [bx, by] = acc(mx, my, y + vy * dt / 2);
    const nx = x + mx * dt, ny = y + my * dt;
    if (ny < 0 && n > 0){ const f = y / (y - ny); x += mx * dt * f; t += dt * f; break; }
    x = nx; y = ny; vx += bx * dt; vy += by * dt; t += dt; apex = Math.max(apex, y);
  }
  return [x, t, Math.atan2(-vy, vx) * 180 / Math.PI, Math.hypot(vx, vy), apex];
}
// Range table for a shell up to a maximum elevation: rows [elev, range, tof, fall, vStrike, apex], range increasing.
const BTAB = {};
function rangeTable(sh, maxElev){
  const key = sh.label + '|' + sh.kg + '|' + sh.mv + '|' + maxElev;
  if (BTAB[key]) return BTAB[key];
  const rows = [];
  for (let e = 0.25; e <= maxElev + 1e-6; e += 0.25){ const r = flyShell(sh, e); if (rows.length && r[0] <= rows[rows.length - 1][1]) break; rows.push([e, ...r]); }
  return (BTAB[key] = {rows, max:rows.length ? rows[rows.length - 1][1] : 0, sh});
}
// Interpolated firing data at a range; null beyond maximum range
function atRange(tab, r){
  const R = tab.rows; if (!R.length || r > tab.max) return null;
  if (r <= R[0][1]){ const f = r / R[0][1]; return {elev:R[0][0] * f, tof:R[0][2] * f, fall:R[0][3] * f, v:tab.sh.mv + (R[0][4] - tab.sh.mv) * f, apex:R[0][5] * f}; }
  let lo = 0, hi = R.length - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (R[m][1] < r) lo = m; else hi = m; }
  const a = R[lo], b = R[hi], f = (r - a[1]) / (b[1] - a[1]), L = i => a[i] + (b[i] - a[i]) * f;
  return {elev:L(0), tof:L(2), fall:L(3), v:L(4), apex:L(5)};
}
// Face-hardened armor penetration at normal impact (mm), De Marre-type relation. PEN_K is fitted to published penetration
// tables (NavWeaps) for six guns from 1912 to 1944 at 0 to 32 km, using this file's own striking velocities: average error
// about 11%. The first version (0.168) was about 30% too low. Fit and sources: claude/battle-penetration-fix.md.
const PEN_K = 0.2386;
const penNormal = (sh, v) => PEN_K * Math.pow(sh.kg, 0.65) * Math.pow(Math.max(v, 1), 1.2) / Math.pow(sh.mm, 0.75);
// Effective thickness of a vertical plate (belt, turret face) and a horizontal deck for a shell falling at `fall` degrees,
// striking `aspect` degrees off the plate normal horizontally; belt inclination `incl` (top outward) adds obliquity.
function beltObliq(fall, aspect, incl){ const a = fall * Math.PI / 180, b = aspect * Math.PI / 180, c = (incl || 0) * Math.PI / 180;
  const n = [Math.cos(c), Math.sin(c), 0], v = [Math.cos(a) * Math.cos(b), -Math.sin(a), Math.cos(a) * Math.sin(b)];
  return Math.acos(clamp(Math.abs(n[0] * v[0] + n[1] * v[1]) , 0, 1)) * 180 / Math.PI; }
const effVert = (t, ob) => t / Math.pow(Math.max(Math.cos(ob * Math.PI / 180), 0.05), 1.3);
const effDeck = (t, fall) => t / Math.pow(Math.max(Math.sin(fall * Math.PI / 180), 0.03), 1.04);
// Deck figures fitted to the same tables (13 to 215 mm of deck at falls of 2 to 34 degrees)
const DECK_K = 0.81;
// Immune zone of design d against a gun (shell sh fired at up to maxElev): ranges where neither belt nor deck is pierced,
// for a target on the beam (aspect 0). Also returns the belt and deck limits.
function immuneZone(d, sh, maxElev){
  const tab = rangeTable(sh, maxElev || 45), A = d.armor;
  let beltFrom = null, deckFrom = null;
  for (let r = 1000; r <= tab.max; r += 250){
    const f = atRange(tab, r); if (!f) break;
    const P = penNormal(sh, f.v);
    if (beltFrom === null && P < effVert(A.belt, beltObliq(f.fall, 0, A.angle))) beltFrom = r;
    if (deckFrom === null && P * DECK_K > effDeck(A.deck, f.fall) && f.fall > 12) deckFrom = r;
  }
  const from = beltFrom, to = deckFrom === null ? tab.max : deckFrom;
  return {from, to, ok:from !== null && to > from, max:tab.max};
}
const IZ_REFS = [{label:'14" (US 14"/45)', gun:'us14_45', elev:30}, {label:'15" (UK 15"/42)', gun:'uk15_42', elev:30},
  {label:'16" (US 16"/45 Mk 6)', gun:'us16_45b', elev:45}, {label:'18.1" (Japanese Type 94)', gun:'jp18_45', elev:45}];

// ---------- Battle simulator engine (Phase 4) ----------
// Pure and deterministic: a fixed 0.5 s step, one seeded random generator, no DOM or rendering. A battle is fully
// described by its scenario, settings, seed and the list of orders given (with the step they were given at), so
// replays re-run exactly. Each system reads its complexity from one settings object.
const SIM_DT = 0.5, KN = 0.5144;
// Version of the battle rules. New battles use the newest and record it (set.rules); a replay without one comes from before it was
// counted and is played by the rules it was fought under, so it still ends the same way.
//   1: before 23 Dec 2026 (test page 1798040945-fd92)
//   2: fall of shot is judged after every shell of the step has landed (side A was favored before); Cease fire also stops the
//      secondary guns; the night sighting fixes; six more radars (RADAR_NEW)
//   3: in Standard each salvo shares one aiming error, so straddles mean something; counter-flooding works; captains of both sides
//      launch spotters, take over from a lost leader and turn alike (claude/battle-merge.md)
//   4: each gun has its own loading time, loading angle and elevating speed; guns must reach their elevation before they fire; the least
//      time between salvos is 20 s instead of 30 or 40 (claude/rate-of-fire.md)
//   5: in Standard a target seen at an angle is as big as her own outline, not the box around it (claude/standard-hits-fix.md)
//   6: a jammed turret stops turning until it is cleared, then has to train round again (claude/damage-visuals-plan.md)
//   7: secondary guns too are tested against the ship's outline, in Standard and Full; magazines in Standard explode more often (MAG_STD7), as ships now take fewer hits
//   8: wind acts on gunnery: own smoke blown toward the target spoils the aim (Standard and Full), shells drift (Full) (claude/wind-and-flags.md)
//   9: a plane on deck is lost by how near a hit lands, deck hits included, and one at a time; her fuel can start a fire where she stands,
//      and a fire that reaches her burns her (claude/deck-items.md)
//  12: a jammed rudder is repaired after a while, a few never are; captains keep within sight in custom battles, and custom battles can have weather that changes (sc.change, claude/weather-design.md)
//  13: battleships fire the torpedo tubes their designs carry (claude/torpedo-tubes.md)
//  15: torpedoes let in far more water, can cut power and shafts, and can capsize a ship (claude/torpedo-damage.md)
//  16: battles off a coast: land, a depth line, shore batteries, 1944 shells and a mission (claude/shore-bombardment-and-mines.md). Without a coast nothing changes
//  18: aircraft attack ships with torpedoes and bombs, and ships shoot back and dodge (claude/air-attack.md). 17 is kept for mines. Without a raid nothing changes
//  19: the rebuilt Fusō and Yamashiro stand more torpedoes (claude/yamashiro-torpedo-toughness.md). 17 is kept for mines
const RULES = 20, R_AIR2 = 20, R_FUSO = 19, R_AIR = 18, R_COAST = 16, R_TORP = 15, R_PLANES4 = 14, R_TUBES = 13, R_WIND = 8, R_PLANES = 9, R_PLANES2 = 10, R_PLANES3 = 11, R_WX = 12; // 10: Texas 1944d and 1945 carry both Kingfishers on Turret 3; 11: South Dakota's planes moved with her detail pass; 14: planes of Nagato, Pennsylvania 1931, Nevada, Colorado and North Carolina where their models show them
const recordSet = rec => Object.assign({rules:1}, rec.set);
const LEVELS = {
  simple:  {label:"Captain's Log", gunnery:'simple', damage:'simple', aircraft:'simple', supply:'off', crew:'off', foreign:'off', screens:'on', torpedoes:'on', raids:'on', weather:'simple'},
  standard:{label:'Standard', gunnery:'standard', damage:'standard', aircraft:'standard', supply:'simple', crew:'training', foreign:'off', screens:'on', torpedoes:'on', raids:'on', weather:'standard'},
  full:    {label:'Full Simulation', gunnery:'full', damage:'full', aircraft:'standard', supply:'full', crew:'training', foreign:'on', screens:'on', torpedoes:'on', raids:'on', weather:'full'}
};
const SYS = [
  ['gunnery', 'Gunnery', [['simple', 'Simple: one hit chance from range and fire control'], ['standard', 'Standard: spotting, bracketing, time to a solution'], ['full', 'Full: ballistics, dispersion, shell types, penetration by angle']]],
  ['damage', 'Damage', [['simple', 'Simple: hit points per section'], ['standard', 'Standard: turrets, engines, rudder, fires, flooding, a small magazine risk'], ['full', 'Full: compartments, list, counter-flooding, magazines']]],
  ['aircraft', 'Aircraft', [['simple', 'Simple: fixed spotting bonus'], ['standard', 'Standard: launch, spotting, shoot-downs']]],
  ['supply', 'Fuel & ammunition', [['off', 'Off'], ['simple', 'Ammunition count only'], ['full', 'Fuel burn, AP/HE load-out, tank damage']]],
  ['crew', 'Crew', [['off', 'Off'], ['training', 'Training levels']]],
  ['foreign', 'Foreign equipment effects', [['off', 'Off'], ['on', 'Slower repair of foreign guns and radar']]],
  ['screens', 'Cruisers and destroyers', [['on', 'On: included in the scenarios that have them'], ['off', 'Off: battleships and battlecruisers only']]],
  ['torpedoes', 'Torpedoes', [['on', 'On: tracks, warnings, turning away, duds, flooding'], ['off', 'Off']]],
  ['raids', 'Air attack', [['on', 'On: torpedo planes, bombers, anti-aircraft fire, dodging'], ['off', 'Off, except in battles against aircraft alone']]],
  ['weather', 'Sea, wind and rain', [['simple', 'Simple: rough seas slow ships and spoil their aim'], ['standard', 'Standard: also wet forward turrets, washed-out casemates and your own smoke across your aim'], ['full', 'Full: also faster flooding, and wind that pushes shells until fire control learns to correct'], ['off', 'Off: the sea has no effect, there are no squalls and the weather does not change']]]
];
// ---- sea and wind ----
// Indexed by sea state (calm, slight, moderate, rough, very rough): wind in m/s, open-sea wave height in m, and the share of
// hull casemate guns that can be worked on the weather side and the lee side. Values and sources: claude/weather-design.md.
const WIND_MS = [2, 5, 9, 13, 18], WAVE_M = [0.1, 0.9, 1.9, 3.2, 5], CASE_WX = [1, 1, 1, 0.5, 0.15], CASE_LEE = [1, 1, 1, 0.85, 0.5];
const SEA_NAME = ['Calm', 'Slight', 'Moderate', 'Rough', 'Very rough'], FC_STAB = [1, 1, 0.6, 0.35];
const seaIdx = S => clamp(Math.round(S.seaF ?? +(S.sc.sea ?? 1)), 0, 4);
// The sea as a number that may lie between two states while the weather changes (S.seaF), and a table read at such a number
const seaNow = S => S.seaF ?? seaIdx(S), between = (T, x) => { const i = Math.min(Math.floor(x), T.length - 1); return i === x || i + 1 >= T.length ? T[i] : T[i] + (T[i + 1] - T[i]) * (x - i); };
const seaSev = i => Math.pow(Math.max(0, (between(WAVE_M, i) - 1) / 4), 1.2); // 0 for calm and slight, 1 for very rough
const compass = a => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round((((a % 360) + 360) % 360) / 22.5) % 16];
// S.wind is the direction the wind blows from (degrees true), S.windV its speed at the surface (m/s). Without a set speed it follows the sea state.
const windStr = (w, v) => `${compass(w)} ${Math.round(v / KN)} kn`;
const windVel = S => { const a = (S.wind + 180) * Math.PI / 180; return [Math.sin(a) * S.windV, Math.cos(a) * S.windV]; };
const windOn = S => S.set.rules >= R_WIND && (S.set.weather === 'standard' || S.set.weather === 'full');
// How much of a ship's own funnel and gun smoke lies between her and her target, 0 to 1. Smoke leaves on the apparent wind (true wind less
// her own motion); with almost none it hangs about her. Directors aloft, aircraft and ranging radar see past part of it.
function ownSmoke(S, u, T){
  if (!windOn(S) || !T) return 0;
  const [wx, wy] = windVel(S), h = u.hdg * Math.PI / 180, ax = wx - u.v * Math.sin(h), ay = wy - u.v * Math.cos(h), fuel = byV(BOILERS, u.d.mach.boiler).fuel;
  const dens = (fuel === 'coal' ? 0.7 : fuel === 'mixed' ? 0.5 : 0.25) * (0.35 + 0.65 * clamp(u.v / u.vmax0, 0, 1)) + (S.t - (u.fcm.lastFire || -999) < 45 ? 0.3 : 0) + (u.smoke ? 0.6 : 0);
  const off = Math.abs(n180(Math.atan2(ax, ay) * 180 / Math.PI - brgOf(u, T))), k = clamp(Math.hypot(ax, ay) / 4, 0, 1);
  const see = (u.radarRanging && u.radarOK && !(u.dmg.power > 0) ? 0.3 : 1) * (u.planes.state === 'spot' ? 0.6 : 1) * (u.fcIdx >= 2 ? 0.85 : 1);
  return clamp(dens * (k * clamp((60 - off) / 45, 0, 1) + (1 - k) * 0.3), 0, 1) * see;
}
// Meters the wind carries a shell [along, across] the line of fire, less what fire control already allows for (F.windC, 0 to 1).
// Drift = wind x (time of flight - the time the same range would take without air). Along a shell's path the wind averages about 1.5 times
// the surface wind (US Naval Institute Proceedings, May 1931).
const WIND_ALOFT = 1.5;
function windDrift(S, u, T, r, fd, hr){
  if (!windOn(S) || S.set.weather !== 'full') return null;
  const F = u.fcm; if (F.windT !== T.id){ F.windT = T.id; F.windC = Math.max([0, 0.35, 0.6, 0.8][u.fcIdx] || 0, (F.windC || 0) * 0.7); }
  const [wx, wy] = windVel(S), k = WIND_ALOFT * Math.max(0, fd.tof - r / (u.sh.mv * Math.cos(fd.elev * Math.PI / 180))) * (1 - F.windC);
  return [k * (wx * Math.sin(hr) + wy * Math.cos(hr)), k * (wx * Math.cos(hr) - wy * Math.sin(hr))];
}
// How far (m) ships can see: at night a quarter of the clear-weather figure, 1 to 8 km; at dusk 70% of it
const lightVis = (v, light) => light === 'night' ? clamp(v * 0.25, 1000, 8000) : light === 'dusk' ? v * 0.7 : v;
// What the sea does to one ship on her present heading; null when it does nothing.
//   loss: share of top speed lost; err: extra aiming error as a share of the range; wet: 0 to 1, how badly the forward turret is
//   drowned; wx, lee: share of casemate guns that work on each side; rel: wind relative to the bow (0 ahead, + to starboard)
function seaEffect(S, u){
  if (S.set.weather === 'off') return null;
  const i = seaNow(S), sev = seaSev(i); if (!sev) return null;
  const rel = n180(S.wind - u.hdg), c = Math.cos(rel * Math.PI / 180), size = Math.cbrt(u.s.normal / 30000), more = S.set.weather !== 'simple';
  return {sev, rel, loss:Math.min(0.6, 0.2 * sev * Math.pow(size, -1.4) * (c > 0 ? 0.7 + 0.3 * c : 0.7 + 0.35 * c)),
    err:0.05 * sev * Math.pow(size, -0.7) * (1 - (c > 0 ? 0.4 : 0.3) * c * c) * (FC_STAB[u.fcIdx] ?? 1),
    wet:more ? clamp(between(WAVE_M, i) * Math.max(0, c) * (0.5 + u.v / KN / 30) / Math.max(1, u.s.freeboard) - 0.3, 0, 1) : 0, wx:more ? between(CASE_WX, i) : 1, lee:more ? between(CASE_LEE, i) : 1};
}
// Share of the casemates that work on one side (sd 1 starboard, -1 port): bow or stern to the sea, both sides count alike
const casemates = (W, sd) => Math.abs(W.rel) < 30 ? W.wx : Math.abs(W.rel) > 150 ? W.lee : (W.rel > 0 ? 1 : -1) === sd ? W.wx : W.lee;
const TRAINING = [{v:'green', label:'Green', k:0.8}, {v:'regular', label:'Regular', k:1}, {v:'veteran', label:'Veteran', k:1.15}, {v:'elite', label:'Elite', k:1.3}];
// Cordite handling and flash protection: chance factor that a penetrating hit near a magazine sets it off (full damage).
// British ships before the post-Jutland changes were the most vulnerable; Germany had learned at Dogger Bank (1915).
const flashRisk = d => d.nation === 'UK' ? (d.year <= 1916 ? 3.0 : 1.0) : d.nation === 'DE' ? (d.year >= 1915 ? 0.5 : 0.8) : d.year >= 1930 ? 0.7 : 1.0;
// Surface detection range of each radar against a battleship (m) and whether it can range and spot fall of shot
const RADAR_SURF = {ag_sps6:[15000, false], ag_sx:[20000, false], ag_mk25:[22000, true], // Mississippi AG-128, 1955: ESTIMATES. SPS-6 as SPS-12, SX between SP and SG, her Mk 25 as Type 284
  sf:[16000, false], sa2:[15000, false], // Richelieu, 1943: ranges are estimates, SA-2 as SC
  jb_dem:[12000, false], jb_v20:[15000, false], jb_v11:[24000, true], jb_v30:[20000, false], jb_c10:[30000, true], // Jean Bart: ESTIMATES. DEM as Type 79, DRBV 20 as SPS-12, DRBV 11 as SPS-10, DRBC 10A as Mk 13
  sk2:[15000, false], sp:[15000, false], mk13:[30000, true], mk27:[20000, true], sps10:[24000, true], sps12:[15000, false], sps49:[15000, false], sg:[24000, true], mk3:[20000, true], mk8:[30000, true], uk273:[20000, true], uk284:[22000, true], de23:[22000, true], de26:[25000, true],
  jp22:[20000, false], xaf:[15000, false], cxam:[15000, false], sk:[15000, false], uk79:[12000, false], uk281:[14000, false], jp21:[12000, false], jp13:[9000, false], it_gufo:[12000, false],
  // ESTIMATES, copied from the nearest set above: Type 274 from Mk 8, Type 277 from SG, the Type 279 family and Type 960 from Type 79, FuMO 27 from FuMO 23
  uk960:[12000, false], uk274:[30000, true], uk277:[24000, true], uk279:[12000, false], uk279b:[12000, false], uk279m:[12000, false], de27:[22000, true],
  pz_fmg:[16000, true]}; // Graf Spee's FuMG 38: ESTIMATE, below FuMO 23
const RADAR_NEW = ['uk274', 'uk277', 'uk279', 'uk279b', 'uk279m', 'de27']; // did nothing under rules 1

// How far (m) each set can direct main guns at a target nobody on board can see. Game values: Mk 8 and Mk 3 fitted to when each
// battleship opened fire at Surigao (NavWeaps tech-079); the rest are estimates. Sets not listed cannot direct blind fire.
const RADAR_BLIND = {ag_mk25:18000, jb_c10:30000, jb_v11:12000, mk13:30000, mk27:18000, sps10:12000, mk8:30000, mk3:18000, sg:12000, uk273:12000, uk284:18000, de23:15000, de26:20000, uk274:30000, uk277:12000, de27:15000};

function rng32(seed){ let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const n180 = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return a; };
const n360 = a => ((a % 360) + 360) % 360;
const brgOf = (a, b) => n360(Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI);
const distOf = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const erf = x => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
const toLocal = (u, x, y) => { const h = u.hdg * Math.PI / 180, dx = x - u.x, dy = y - u.y; return [dx * Math.sin(h) + dy * Math.cos(h), dx * Math.cos(h) - dy * Math.sin(h)]; };
const toWorld = (u, xl, zl) => { const h = u.hdg * Math.PI / 180; return [u.x + xl * Math.sin(h) + zl * Math.cos(h), u.y + xl * Math.cos(h) - zl * Math.sin(h)]; };
const turretArc = t => t.arc && Math.abs(t.f - t.arc[1]) < 0.012 ? t.arc[0] : t.lim && Math.abs(t.f - t.lim[2]) < 0.012 ? t.lim : t.side ? 'wing' : t.f < 0.36 ? 'fwd' : t.f > 0.64 ? 'aft' : (t.dir === 1 ? 'midf' : 'mida'); // t.arc: only Richelieu's second turret, which stands at f .42 but fires dead ahead
const arcOK = (arc, side, rb, cross) => { const a = Math.abs(rb), sg = rb >= 0 ? 1 : -1; if (Array.isArray(arc)) return a >= arc[0] && a <= arc[1]; // Nelson: measured limits
  if (arc === 'wing') return sg === side ? a >= 15 && a <= 165 : cross && a >= 70 && a <= 110;
  if (arc === 'fwd') return a <= 150; if (arc === 'aft') return a >= 30; return a >= 30 && a <= 150; };
const restTrain = t => t.side ? t.side * 90 : t.dir === 1 ? 0 : 180;
const isForeign = (item, d) => item && item.nation && item.nation !== d.nation;
const fmtClock = (start, t) => { const [h, m] = (start || '12:00').split(':').map(Number), s = Math.floor(h * 3600 + m * 60 + t); return `${String(Math.floor(s / 3600) % 24).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ---- cruisers and destroyers ----
// Small ships do not go through the battleship design math: each class carries its own figures. A small-ship design has the
// same shape as a battleship design (so detection, gunnery and damage work on it) plus d.small, the key into SMALL.
// Class order, used for targets and for deciding when a battle ends: 0 battleship or battlecruiser, 1 heavy cruiser,
// 2 light cruiser, 3 destroyer. Sources and unchecked figures: claude/screens-research.md.
//   std, norm: tons (metric); kn: speed; hp: structure on the battle's damage scale; gap: shortest time between salvos (s)
// torp: type in TORPS, tubes and torpedoes carried, how many fired in one attack; beam:true = half the tubes each side
// Ajax and Achilles were sisters: only their 4-inch guns differ here
const LEANDER = (label, sec, aa) => ({cls:2, label, std:7270, norm:8300, kn:32.5, GM:1.2, hp:4, rof:6, gap:10, aa, fa:0.15, fb:0.83,
    gun:{cal:6, kg:45.4, mv:890, year:1930, drag:1.2, nation:'UK', label:'6-inch Mk XXIII'}, sec:Object.assign({v:'sm_uk4c', nation:'UK', cal:4, count:4}, sec),
    d:{year:1939, buildYear:1935, nation:'UK', hull:{L:169.1, B:17.1, T:5.7, F:4.3, cb:0.52, build:'light', bulge:0, sheer:1.5}, mach:{boiler:'oil', engine:'turb_g', shp:72000, shafts:4, fuel:1730},
      main:{gun:'sm_uk6', n:2, elev:60, rounds:200, turrets:[tur(0.175,0,1), tur(0.24,1,1), tur(0.735,1,-1), tur(0.80,0,-1)]}, armor:{scheme:'inc', belt:76, beltH:3, upper:0, deck:32, turret:25, barbette:25, ct:25},
      fc:{level:'fc2', rf:12}, radar:[], deck:{fore:'pole', main:'pole', bridge:'b1927', funnels:1, gap:12, bridgeF:0.335, foreF:0.39, funnelF:0.455, mainF:0.655, boats:6, lights:4}, look:{camo:'uk_507c', deck:'teak'}},
    torp:{type:'uk_mk9', n:8, salvo:4, beam:true}, look:{bow:4.5, fcl:[0.56,2.4], teak:1, twin:[6.6,5.2,2.3,7.6,1.07], tiers:[[0.33,20,9,2.6],[0.325,11,8.5,8.2],[0.53,38,8,2.4],[0.655,10,7,7]], funnels:[[0.455,3.9,14,1.5]], masts:[[0.39,38],[0.655,30]], singles:[[0.50,6.0],[0.535,6.0]], cat:[0.565,8], tubes:[[0.60,4,6.4]]}});
const SMALL = {
  prinz_eugen:{model:'prinz', cls:1, label:'Prinz Eugen (heavy cruiser)', std:16257, norm:16970, kn:32, GM:1.9, hp:8, rof:4, gap:16, aa:40, fa:0.13, fb:0.87,
    gun:{cal:8, kg:122, mv:925, year:1937, nation:'DE', label:'20.3 cm SK C/34'}, sec:{v:'sm_de105', nation:'DE', label:'10.5 cm SK C/33 twin', year:1935, cal:4.1, kind:'twin', aa:4, count:6},
    d:{year:1941, buildYear:1940, nation:'DE', hull:{L:212.5, B:21.7, T:7.2, F:6.6, cb:0.55, build:'light', bulge:0, sheer:2.6}, mach:{boiler:'oil_hp', engine:'turb_hp', shp:132000, shafts:3, fuel:3000},
      main:{gun:'sm_de203', n:2, elev:37, rounds:140, turrets:[tur(0.175,0,1), tur(0.245,1,1), tur(0.735,1,-1), tur(0.805,0,-1)]}, armor:{scheme:'inc', belt:83, beltH:3.8, upper:0, deck:32, turret:159, barbette:80, ct:150},
      fc:{level:'fc3', rf:23}, radar:['de23'], deck:{fore:'tower', main:'pole', bridge:'b1940', funnels:1, gap:12, bridgeF:0.31, foreF:0.34, funnelF:0.47, mainF:0.62, boats:4, lights:4}, look:{camo:'de_km', deck:'teak'}},
    torp:{type:'de_g7a', n:12, salvo:6, beam:true}, look:{bow:9, tiers:[[0.36,40,14,3.2],[0.335,20,12,6.2],[0.325,12,9,10.5],[0.62,34,12,3.2],[0.60,14,9,6]], tower:[0.33,4.2,22], funnels:[[0.47,4.4,15,1.5]], masts:[[0.40,30],[0.60,24]], mounts:[[0.40,8.6],[0.47,9],[0.58,8.6]], tubes:[[0.43,3,9.0],[0.55,3,9.0]]}},
  // River Plate, 13 December 1939. Sources, conflicts and estimates: claude/research-graf-spee.md. GM, hp, armor as one figure and the shapes of the British ships are estimates.
  graf_spee:{model:'gspee', cls:1, label:'Admiral Graf Spee (armored ship)', std:12540, norm:14890, kn:28, GM:1.5, hp:7.1, rof:2.5, gap:20, aa:20, fa:0.2, fb:0.77,
    gun:{cal:11.14, kg:300, mv:910, year:1930, drag:1.145, nation:'DE', label:'28 cm SK C/28'}, sec:{v:'sm_de15', nation:'DE', label:'15 cm SK C/28 single', year:1934, cal:5.87, kind:'single', aa:0, count:8},
    d:{year:1939, buildYear:1936, nation:'DE', hull:{L:186, B:21.65, T:6.4, F:5.65, cb:0.55, build:'light', bulge:0, sheer:1.7}, mach:{boiler:'hn_none', engine:'hn_diesel', shp:54000, shafts:2, fuel:2500},
      main:{gun:'sm_de28', n:3, elev:40, rounds:100, turrets:[tur(0.233,0,1), tur(0.739,0,-1)]}, armor:{scheme:'inc', belt:100, beltH:3.8, upper:0, deck:40, turret:140, barbette:125, ct:150},
      fc:{level:'fc3', rf:34}, radar:[], deck:{fore:'tower', main:'pole', bridge:'b1940', funnels:1, gap:12, bridgeF:0.36, foreF:0.41, funnelF:0.478, mainF:0.4985, boats:6, lights:5}, look:{camo:'de_km', deck:'teak'}},
    torp:{type:'de_g7a', n:8, salvo:4, beam:true}, look:{bow:2, tiers:[[0.31,28,9,3.6],[0.36,8,9,8]], tower:[0.385,5,22], funnels:[[0.478,3,15,1.5]], masts:[[0.4985,28]], mounts:[], tubes:[[0.88,4,3.9]]}},
  exeter:{model:'ykexeter', cls:1, label:'HMS Exeter (heavy cruiser)', std:8524, norm:9500, kn:32, GM:1.2, hp:4.6, rof:3.5, gap:17, aa:5, fa:0.17, fb:0.83,
    gun:{cal:8, kg:116.1, mv:855, year:1927, drag:1.2, nation:'UK', label:'8-inch Mk VIII'}, sec:{v:'sm_uk4v', nation:'UK', label:'4-inch Mk V single', year:1914, cal:4, kind:'single', aa:2, count:4},
    d:{year:1939, buildYear:1931, nation:'UK', hull:{L:175.3, B:17.7, T:5.8, F:4.7, cb:0.52, build:'light', bulge:0, sheer:1.4}, mach:{boiler:'oil', engine:'turb_g', shp:80000, shafts:4, fuel:1900},
      main:{gun:'sm_uk8', n:2, elev:50, rounds:172, turrets:[tur(0.195,0,1), tur(0.275,1,1), tur(0.796,0,-1)]}, armor:{scheme:'inc', belt:76, beltH:3, upper:0, deck:38, turret:25, barbette:25, ct:25},
      fc:{level:'fc2', rf:12}, radar:[], deck:{fore:'pole', main:'pole', bridge:'b1927', funnels:2, gap:13, bridgeF:0.36, foreF:0.413, funnelF:0.52, mainF:0.716, boats:6, lights:4}, look:{camo:'uk_507c', deck:'teak'}},
    torp:{type:'uk_mk9', n:6, salvo:3, beam:true}, look:{bow:4, fcl:[0.60,1.6], teak:1, twin:[8.4,6.0,2.5,10.2,1.07], tiers:[[0.36,22,9.5,2.6],[0.365,12,9,8.6],[0.57,46,8,2.4],[0.745,8,7,8]], funnels:[[0.487,3.2,13.4,1.5],[0.559,2.2,13.4,1.5]], masts:[[0.413,39],[0.716,38]], singles:[[0.505,6.2],[0.545,6.2]], cat:[0.62,9], tubes:[[0.585,3,6.6]]}},
  ajax:Object.assign(LEANDER('HMS Ajax (light cruiser)', {label:'4-inch Mk XVI twin', year:1936, kind:'twin', aa:4}, 10), {model:'lr6ajax'}),
  achilles:Object.assign(LEANDER('HMS Achilles (light cruiser)', {label:'4-inch Mk V single', year:1914, kind:'single', aa:2}, 5), {model:'lr6achilles'}),
  uk_m:{model:'ddm', cls:3, label:'Admiralty M class (destroyer, 1916)', std:914, norm:1000, kn:34, GM:0.75, hp:0.5, rof:10, gap:10, aa:0, fa:0.3, fb:0.7,
    gun:{cal:4, kg:14.1, mv:722, year:1912, nation:'UK', label:'4-inch QF Mk IV'},
    d:{year:1916, buildYear:1915, nation:'UK', hull:{L:83.3, B:8.1, T:2.6, F:2.4, cb:0.5, build:'light', bulge:0, sheer:0.8}, mach:{boiler:'oil', engine:'turb_dd', shp:25000, shafts:3, fuel:260},
      main:{gun:'sm_uk4', n:1, elev:20, rounds:120, turrets:[tur(0.10,0,1), tur(0.50,0,-1), tur(0.90,0,-1)]}, armor:{scheme:'inc', belt:0, beltH:1, upper:0, deck:0, turret:3, barbette:0, ct:0},
      fc:{level:'fc1', rf:3}, radar:[], deck:{fore:'pole', main:'pole', bridge:'b1914', funnels:3, gap:9, bridgeF:0.22, foreF:0.25, funnelF:0.40, mainF:0.62, boats:2, lights:1}, look:{camo:'uk_ww1', deck:'steel'}},
    torp:{type:'uk_mk2', n:4, salvo:2}, look:{bow:1.5, fcl:[0.26,2.1], tiers:[[0.215,6,5.4,2.3],[0.21,4,4.4,4.4]], funnels:[[0.32,0.95,6.8,1],[0.41,0.95,6.4,1],[0.475,0.95,6.2,1]], masts:[[0.27,16]], tubes:[[0.62,2,0],[0.74,2,0]]}},
  de_v25:{model:'ddv25', cls:3, label:'V25 type (torpedo boat, 1916)', std:812, norm:975, kn:33.5, GM:0.7, hp:0.5, rof:12, gap:10, aa:0, fa:0.3, fb:0.7,
    gun:{cal:3.465, kg:10, mv:650, year:1912, nation:'DE', label:'8.8 cm SK L/45'},
    d:{year:1916, buildYear:1914, nation:'DE', hull:{L:78.5, B:8.33, T:3.4, F:2.3, cb:0.5, build:'light', bulge:0, sheer:0.8}, mach:{boiler:'oil', engine:'turb_dd', shp:23200, shafts:2, fuel:220},
      main:{gun:'sm_de88', n:1, elev:25, rounds:100, turrets:[tur(0.11,0,1), tur(0.60,0,-1), tur(0.91,0,-1)]}, armor:{scheme:'inc', belt:0, beltH:1, upper:0, deck:0, turret:3, barbette:0, ct:0},
      fc:{level:'fc1', rf:3}, radar:[], deck:{fore:'pole', main:'pole', bridge:'b1914', funnels:2, gap:14, bridgeF:0.24, foreF:0.27, funnelF:0.42, mainF:0.62, boats:2, lights:1}, look:{camo:'de_imp', deck:'steel'}},
    torp:{type:'de_g7', n:6, salvo:3}, look:{bow:1.2, fcl:[0.20,2.0], tiers:[[0.235,5.5,4.8,2.2],[0.235,3.6,3.8,4.0]], funnels:[[0.34,1.15,6.6,1],[0.50,1.15,6.4,1]], masts:[[0.28,17],[0.78,13]], tubes:[[0.68,2,0],[0.80,2,0]]}},
  us_fletcher:{model:'ddfletcher', cls:3, label:'Fletcher class (destroyer, 1944)', std:2083, norm:2540, kn:35, GM:1.0, hp:0.8, rof:15, gap:8, aa:30, fa:0.3, fb:0.7,
    gun:{cal:5, kg:25, mv:792, year:1934, nation:'US', label:'5-inch/38'},
    d:{year:1944, buildYear:1943, nation:'US', hull:{L:114.8, B:12.0, T:4.0, F:3.0, cb:0.5, build:'light', bulge:0, sheer:3.0}, mach:{boiler:'oil_hp', engine:'turb_hp', shp:60000, shafts:2, fuel:490},
      main:{gun:'sm_us538', n:1, elev:45, rounds:100, turrets:[tur(0.125,0,1), tur(0.185,1,1), tur(0.655,1,-1), tur(0.775,1,-1), tur(0.85,0,-1)]}, armor:{scheme:'inc', belt:13, beltH:2, upper:0, deck:13, turret:6, barbette:0, ct:0},
      fc:{level:'fc3', rf:5}, radar:['sg', 'mk4'], deck:{fore:'pole', main:'pole', bridge:'b1940', funnels:2, gap:14, bridgeF:0.25, foreF:0.29, funnelF:0.40, mainF:0.62, boats:2, lights:2}, look:{camo:'ms22', deck:'blue'}},
    torp:{type:'us_mk15', n:10, salvo:5}, look:{bow:4, tiers:[[0.255,11,7,3.0],[0.25,8,6,6.2],[0.245,5,5,8.6],[0.62,22,5,2.9],[0.72,18,5,2.9]], funnels:[[0.37,1.5,9.5,1.4],[0.49,1.5,9,1.4]], masts:[[0.31,24]], tubes:[[0.43,5,0],[0.555,5,0]]}},
  // Cherbourg, 25 June 1944. Sources and estimates: claude/sumner-gleaves-close-review.md. norm for Gleaves, GM, hp, rof and aa are game values, scaled from the Fletcher's
  us_sumner:{model:'susumner', cls:3, label:'Allen M. Sumner class (destroyer, 1944)', std:2235, norm:2926, kn:34, GM:1.1, hp:0.9, rof:15, gap:8, aa:38, fa:0.3, fb:0.7,
    gun:{cal:5, kg:25, mv:792, year:1934, nation:'US', label:'5-inch/38'},
    d:{year:1944, buildYear:1943, nation:'US', hull:{L:114.76, B:12.45, T:4.32, F:2.8, cb:0.5, build:'light', bulge:0, sheer:3.0}, mach:{boiler:'oil_hp', engine:'turb_hp', shp:60000, shafts:2, fuel:504},
      main:{gun:'sm_us538', n:2, elev:45, rounds:100, turrets:[tur(0.1621,0,1), tur(0.2457,1,1), tur(0.8522,0,-1)]}, armor:{scheme:'inc', belt:13, beltH:2, upper:0, deck:13, turret:6, barbette:0, ct:0},
      fc:{level:'fc3', rf:5}, radar:['sg', 'mk4'], deck:{fore:'pole', main:'pole', bridge:'b1940', funnels:2, gap:13.5, bridgeF:0.33, foreF:0.4005, funnelF:0.443, mainF:0.65, boats:1, lights:2}, look:{camo:'ms22', deck:'blue'}},
    torp:{type:'us_mk15', n:10, salvo:5}, look:{bow:4, tiers:[[0.31,20,8,2.6],[0.348,12.4,5.1,6.6],[0.67,29,6.6,2.4]], funnels:[[0.443,1.8,10,1.4],[0.5605,1.8,9.5,1.4]], masts:[[0.4,25]], tubes:[[0.4865,5,0],[0.7665,5,0]]}},
  us_gleaves:{model:'glgleaves', cls:3, label:'Gleaves class (destroyer, 1944)', std:1656, norm:2235, kn:35, GM:0.9, hp:0.7, rof:15, gap:8, aa:19, fa:0.3, fb:0.7,
    gun:{cal:5, kg:25, mv:792, year:1934, nation:'US', label:'5-inch/38'},
    d:{year:1944, buildYear:1941, nation:'US', hull:{L:106.17, B:11.0, T:3.95, F:2.96, cb:0.5, build:'light', bulge:0, sheer:3.3}, mach:{boiler:'oil_hp', engine:'turb_hp', shp:50000, shafts:2, fuel:453},
      main:{gun:'sm_us538', n:1, elev:45, rounds:100, turrets:[tur(0.1649,0,1), tur(0.2297,1,1), tur(0.7914,1,-1), tur(0.8668,0,-1)]}, armor:{scheme:'inc', belt:13, beltH:2, upper:0, deck:13, turret:6, barbette:0, ct:0},
      fc:{level:'fc3', rf:5}, radar:['sg', 'mk4'], deck:{fore:'pole', main:'pole', bridge:'b1940', funnels:2, gap:14.2, bridgeF:0.31, foreF:0.385, funnelF:0.4176, mainF:0.686, boats:2, lights:1}, look:{camo:'ms22', deck:'blue'}},
    torp:{type:'us_mk15', n:5, salvo:5}, look:{bow:4, tiers:[[0.28,14.5,6,2.2],[0.32,8,4.9,5],[0.73,21,5,2.2]], funnels:[[0.4176,1.17,11,1.4],[0.5513,1.17,10,1.4]], masts:[[0.385,24]], tubes:[[0.488,5,0]]}},
  // Yamato's escort of April 1945. Sizes, power, speed and armor: navypedia.org (jap_cr_agano, jap_dd_kagero, jap_dd_akitsuki); norm, GM, hp, rof and aa are game values, and places along the hull are estimates
  jp_agano:{model:'yhyahagi', cls:2, label:'Agano class (light cruiser, 1945)', std:6652, norm:7590, kn:35, GM:1.1, hp:3.6, rof:6, gap:10, aa:16, fa:0.15, fb:0.83,
    gun:{cal:6, kg:45.4, mv:850, year:1912, nation:'JP', label:'15.2 cm/50 Type 41'}, sec:{v:'sm_jp80', nation:'JP', label:'8 cm/60 Type 98 twin', year:1938, cal:3, kind:'twin', aa:3, count:2},
    d:{year:1945, buildYear:1943, nation:'JP', hull:{L:174.5, B:15.2, T:5.6, F:4.6, cb:0.5, build:'light', bulge:0, sheer:2.6}, mach:{boiler:'oil', engine:'turb_g', shp:100000, shafts:4, fuel:1405},
      main:{gun:'sm_jp15', n:2, elev:55, rounds:150, turrets:[tur(0.1945,0,1), tur(0.2469,1,1), tur(0.825,0,-1)]}, armor:{scheme:'inc', belt:60, beltH:3.6, upper:0, deck:20, turret:19, barbette:25, ct:0},
      fc:{level:'fc2', rf:6}, radar:['jp21', 'jp22', 'jp13'], deck:{fore:'pole', main:'pole', bridge:'b1927', funnels:1, gap:12, bridgeF:0.375, foreF:0.4275, funnelF:0.491, mainF:0.7785, boats:4, lights:3}, look:{camo:'jp_kure', deck:'steel'}},
    torp:{type:'jp_93', n:8, salvo:4}, look:{col:[0.37,0.39,0.4], bow:6, twin:[6.8,5.4,2.4,7,0.95], tiers:[[0.375,15,8,3.2],[0.375,10,7,8.4],[0.375,6,5.5,13.4],[0.48,24,7,2.6],[0.74,16,6,2.6]], funnels:[[0.491,3.1,12.5,1.5]], masts:[[0.4275,30],[0.7785,26]], mounts:[[0.461,6.2]], tubes:[[0.561,4,0],[0.666,4,0]]}},
  jp_kagero:{model:'krkagero', cls:3, label:'Kagerō class (destroyer, 1945)', std:2033, norm:2490, kn:35, GM:0.95, hp:0.8, rof:7, gap:9, aa:9, fa:0.3, fb:0.7,
    gun:{cal:5, kg:23, mv:910, year:1928, nation:'JP', label:'12.7 cm/50 3rd Year'},
    d:{year:1945, buildYear:1940, nation:'JP', hull:{L:118.5, B:10.8, T:3.76, F:3.1, cb:0.5, build:'light', bulge:0, sheer:1.6}, mach:{boiler:'oil', engine:'turb_dd', shp:52000, shafts:2, fuel:500},
      main:{gun:'sm_jp127', n:2, elev:55, rounds:180, turrets:[tur(0.15,0,1), tur(0.803,0,-1)]}, armor:{scheme:'inc', belt:0, beltH:1, upper:0, deck:0, turret:3, barbette:0, ct:0},
      fc:{level:'fc2', rf:3}, radar:['jp22', 'jp13'], deck:{fore:'pole', main:'pole', bridge:'b1927', funnels:2, gap:14, bridgeF:0.27, foreF:0.3225, funnelF:0.448, mainF:0.679, boats:2, lights:1}, look:{camo:'jp_kure', deck:'steel'}},
    torp:{type:'jp_93', n:8, salvo:4}, look:{col:[0.37,0.39,0.4], bow:4, fcl:[0.29,2.3], twin:[5,3.9,2.5,5.6,0.45], tiers:[[0.27,8,6.4,3.4],[0.27,6,5.4,7.2],[0.70,14,4.6,2.6]], funnels:[[0.381,1.7,8.2,1.4],[0.5135,1.3,8,1.4]], masts:[[0.3225,20],[0.679,15]], tubes:[[0.458,4,0],[0.60,4,0]]}},
  jp_akizuki:{model:'azakizuki', cls:3, label:'Akizuki class (antiaircraft destroyer, 1945)', std:2701, norm:3470, kn:33, GM:1.05, hp:1, rof:15, gap:8, aa:20, fa:0.3, fb:0.7,
    gun:{cal:3.94, kg:13, mv:1000, year:1938, nation:'JP', label:'10 cm/65 Type 98'},
    d:{year:1945, buildYear:1943, nation:'JP', hull:{L:134.2, B:11.6, T:4.15, F:3.2, cb:0.52, build:'light', bulge:0, sheer:1.7}, mach:{boiler:'oil', engine:'turb_dd', shp:52000, shafts:2, fuel:1097},
      main:{gun:'sm_jp100', n:2, elev:90, rounds:300, turrets:[tur(0.176,0,1), tur(0.232,1,1), tur(0.734,1,-1), tur(0.80,0,-1)]}, armor:{scheme:'inc', belt:0, beltH:1, upper:0, deck:0, turret:3, barbette:0, ct:0},
      fc:{level:'fc2', rf:4.5}, radar:['jp22', 'jp13'], deck:{fore:'pole', main:'pole', bridge:'b1940', funnels:1, gap:12, bridgeF:0.33, foreF:0.3785, funnelF:0.445, mainF:0.6515, boats:2, lights:1}, look:{camo:'jp_kure', deck:'steel'}},
    torp:{type:'jp_93', n:4, salvo:4}, look:{col:[0.37,0.39,0.4], bow:4, fcl:[0.36,2.3], twin:[5.2,3.7,2.5,6,0.4], tiers:[[0.33,9,6.8,3.4],[0.33,6.5,5.6,7.6],[0.445,18,5,2.4],[0.70,14,5,2.6]], funnels:[[0.445,2.3,8.6,1.6]], masts:[[0.3785,22],[0.6515,16]], tubes:[[0.5725,4,0]]}},
  // Hatsushimo. Size, power, speed: navypedia.org (jap_dd_hatsuharu); guns and radar: combinedfleet.com (hatsus_t); norm, GM, hp, rof and aa are game values, scaled from the Kagerō class
  jp_hatsuharu:{model:'hthatsushimo', cls:3, label:'Hatsuharu class (destroyer, 1945)', std:1715, norm:2060, kn:33.3, GM:0.9, hp:0.7, rof:7, gap:9, aa:8, fa:0.3, fb:0.7,
    gun:{cal:5, kg:23, mv:910, year:1928, nation:'JP', label:'12.7 cm/50 3rd Year'},
    d:{year:1945, buildYear:1934, nation:'JP', hull:{L:109.5, B:10, T:3.35, F:2.9, cb:0.5, build:'light', bulge:0, sheer:1.6}, mach:{boiler:'oil', engine:'turb_dd', shp:42000, shafts:2, fuel:500},
      main:{gun:'sm_jp127', n:2, elev:55, rounds:180, turrets:[tur(0.138,0,1), tur(0.83,0,-1)]}, armor:{scheme:'inc', belt:0, beltH:1, upper:0, deck:0, turret:3, barbette:0, ct:0},
      fc:{level:'fc2', rf:3}, radar:['jp22', 'jp13'], deck:{fore:'pole', main:'pole', bridge:'b1927', funnels:2, gap:15.5, bridgeF:0.26, foreF:0.33, funnelF:0.458, mainF:0.7145, boats:2, lights:1}, look:{camo:'jp_kure', deck:'steel'}},
    torp:{type:'jp_93', n:6, salvo:3}, look:{col:[0.37,0.39,0.4], bow:4, fcl:[0.3445,2.1], twin:[5,3.9,2.5,5.6,0.45], tiers:[[0.27,7.3,5.4,3.4],[0.265,7,6,7.2],[0.69,8,4.6,2.3]], funnels:[[0.386,1.9,8.2,1.3],[0.529,1.4,8,1]], masts:[[0.33,20],[0.7145,13]], tubes:[[0.4655,3,0],[0.6125,3,0]]}}
};
SMALL.jp_suzutsuki = Object.assign({}, SMALL.jp_akizuki, {model:'azsuzutsuki', label:'Suzutsuki, Akizuki class with a square bridge (1945)'}); // fights exactly as her sisters
// Torpedoes: settings as [knots, range in m], fastest first; kg of explosive; ok = share that run and explode properly.
// Settings are from published tables (claude/screens-research.md); ok values are game values, not measured rates.
const TORPS = {
  uk_mk2:{label:'21-inch Mk II', set:[[44.5, 3840], [28.5, 9830]], kg:208, ok:0.9},
  de_g7:{label:'50 cm G7', set:[[35, 4983], [28.25, 10012]], kg:200, ok:0.9},
  de_g7a:{label:'53.3 cm G7a', set:[[40, 7500], [30, 12000]], kg:290, ok:0.8},
  uk_mk9:{label:'21-inch Mk IX', set:[[36, 9601], [30, 12344]], kg:340, ok:0.85}, // cruisers of 1939 (River Plate); ok is a game value
  us_mk15:{label:'21-inch Mk 15', set:[[45, 5486], [33.5, 9144], [26.5, 13716]], kg:375, ok:0.65},
  // carried by battleships (rules 13); est: settings not found in a source
  us_mk3:{label:'21-inch Mk 3', set:[[26, 3658]], kg:99, ok:0.85},
  us_mk9:{label:'21-inch Mk 9', set:[[27, 8230]], kg:95, ok:0.85},
  uk_mk7:{label:'18-inch Mk VII', set:[[41, 2743], [35, 4572], [29, 6401]], kg:145, ok:0.9},
  uk_mk4:{label:'21-inch Mk IV', set:[[35, 7315], [29, 9144], [25, 12344]], kg:234, ok:0.85},
  uk_245:{label:'24.5-inch Mk I', set:[[35, 13716], [30, 18288]], kg:337, ok:0.85},
  de_c06:{label:'45 cm C/06 D', set:[[34.5, 1500], [27, 5000]], kg:123, ok:0.9},
  de_h8:{label:'60 cm H8', set:[[36, 6000], [30, 14000]], kg:210, ok:0.9},
  jp_93:{label:'61 cm Type 93', set:[[48, 20000], [40, 32000], [36, 40000]], kg:490, ok:0.75}, // ok is a game value
  jp_43:{label:'53 cm Type 43', set:[[27, 8000]], kg:130, ok:0.85},
  it_450:{label:'45 cm (estimated)', set:[[38, 2000], [27, 6000]], kg:110, ok:0.85, est:true},
  fr_450:{label:'45 cm Mle 1909 (estimated)', set:[[34, 2000], [28, 5000]], kg:110, ok:0.85, est:true}
};
// Battleship tubes. t: type in TORPS; carry: torpedoes aboard; at: bearing of each tube from the bow (0 bow, 180 stern, minus to port).
// Submerged and fixed deck tubes could not be trained: the gyro turned the torpedo after launch, so a tube covers TUBE_ARC either side
// of its own bearing. deck: tubes on a turning mount, which cover deck degrees. Sources, estimates and doubts: claude/torpedo-tubes.md.
const TUBE_ARC = 45, TUBE_LOAD = 80; // degrees; seconds to load a tube again (Hood took 60 to 82 s in 1923)
const both = (...a) => a.flatMap(x => [x, -x]);
const LION_T = {t:'uk_mk2', carry:14, at:both(90)}, SEYD_T = {t:'de_g7', carry:11, at:[0, 180, ...both(70)]};
const PZ_T = {t:'de_g7a', carry:8, at:both(90, 90, 90, 90), deck:60, salvo:4, x:-0.382, once:true};
const TUBES = {
  texas1914:{t:'us_mk3', carry:12, at:both(90, 90)}, texas1918:{t:'us_mk9', carry:12, at:both(90, 90)},
  newyork1918:{t:'us_mk9', carry:12, at:both(90, 90)}, // four submerged beam tubes (Navy ship history); torpedo type and number aboard as Texas
  warspite1915:{t:'uk_mk2', carry:20, at:both(80, 100)}, barham1916:{t:'uk_mk2', carry:20, at:both(80, 100)}, valiant1916:{t:'uk_mk2', carry:20, at:both(80, 100)}, malaya1916:{t:'uk_mk2', carry:20, at:both(80, 100)},
  hood1920:{t:'uk_mk4', carry:28, at:both(90, 90, 90)}, hood1941:{t:'uk_mk4', carry:8, at:both(90, 90)},
  scharnhorst1943:{t:'de_g7a', carry:14, at:both(90, 90, 90), deck:60},
  // Deutschland class: two quadruple mounts on the quarterdeck, one a side (builder's plans of Graf Spee); 53.3 cm from 1934 at the latest. x: where they stand, in lengths forward of amidships; salvo: one mount;
  // once: no spares, so a tube that has fired stays empty and never draws on the other side's torpedoes.
  // ESTIMATES: no spare torpedoes found in a source, so 8 aboard; arc 30 to 150 degrees a side, as for Scharnhorst's mounts
  gspee1939:PZ_T, scheer1936:PZ_T, scheer1941:PZ_T, deutschland1934:PZ_T, deutschland1942:PZ_T,
  h391944:{t:'de_g7a', carry:20, at:both(10, 10, 10)}, // six bow tubes 10 degrees off the bow; 20 torpedoes aboard is a guess
  nelson1927:{t:'uk_245', carry:12, at:both(10)}, // tubes 10 degrees off the bow; number aboard is an estimate
  g31927:{t:'uk_245', carry:12, at:both(90)}, n31928:{t:'uk_245', carry:12, at:both(90)}, // never built: one broadside tube each side in the designs; number aboard as Nelson's
  kongo1913:{t:'jp_43', carry:20, at:both(90, 90, 90, 90)},
  cavour1915:{t:'it_450', carry:9, at:[...both(90), 180]},
  bayern1916:{t:'de_h8', carry:20, at:[0, ...both(70, 70)]},
  courbet1913:{t:'fr_450', carry:12, at:both(90, 90)}, courbet1931:{t:'fr_450', carry:12, at:both(90, 90)},
  lion1916:LION_T, princessroyal1916:LION_T, queenmary1916:LION_T,
  derfflinger1916:{t:'de_g7', carry:12, at:[0, 180, ...both(70)]}, lutzow1916:{t:'de_h8', carry:12, at:[0, 180, ...both(70)]},
  // stand-ins, by name
  'HMS Queen Mary':LION_T, 'HMS Tiger':{t:'uk_mk2', carry:20, at:both(80, 100)}, 'HMS New Zealand':{t:'uk_mk7', carry:12, at:both(80)}, 'HMS Indefatigable':{t:'uk_mk7', carry:12, at:both(80)},
  'SMS Seydlitz':SEYD_T, 'SMS Moltke':SEYD_T, 'SMS Von der Tann':{t:'de_c06', carry:11, at:[0, 180, ...both(70)]}
};
// The torpedo a navy would give a new design in a given year
const navyTorp = (n, y) => n === 'US' ? (y < 1916 ? 'us_mk3' : y < 1935 ? 'us_mk9' : 'us_mk15') : n === 'UK' ? (y < 1917 ? 'uk_mk2' : 'uk_mk4') : n === 'DE' ? (y < 1915 ? 'de_g7' : y < 1934 ? 'de_h8' : 'de_g7a') : n === 'JP' ? 'jp_43' : n === 'IT' ? 'it_450' : 'fr_450';
function tubePlan(d){
  const n = Math.round(d.torp || 0); if (n < 1) return null;
  const m = d.meta || {}, P = TUBES[(m.template || '') + (m.snap || '')] || TUBES[m.name];
  const p = P && P.at.length === n ? P : {t:navyTorp(d.nation, d.year), carry:Math.min(20, n * 4), at:[...Array(n - n % 2).keys()].map(i => i % 2 ? -90 : 90).concat(n % 2 ? [d.nation === 'DE' ? 0 : 180] : [])};
  return {type:p.t, T:TORPS[p.t], c:0, p:0, s:0, tubes:p.at.map(a => ({a, arc:p.deck || TUBE_ARC, load:0})), left:p.carry, deck:!!p.deck, x:p.x || 0, once:!!p.once, salvo:p.salvo || (p.deck ? 3 : 4), from:0, state:'', t0:-999, tgt:-1, hold:false};
}
const tubesOn = (u, rel) => u.torp.tubes.filter(t => t.load <= 0 && Math.abs(n180(rel - t.a)) <= t.arc);
const NO_PLANES = {plane:'none', count:0, cat:'none', catTurret:2};
// look: version of the measured model to draw her from (paint of her own); no figures depend on it
function smallShip(key, name, look){
  const m = SMALL[key], d = clone(m.d);
  return Object.assign(d, {small:key, sec:{type:'none', count:0}, aa:{}, torp:0, air:clone(NO_PLANES), meta:{name:name || m.label.replace(/ \(.*/, ''), cls:m.label, provisional:true, template:null, snap:null}}, look ? {version:look} : null);
}
// The figures compute() gives for a battleship, for a small ship
function smallStats(d){
  const m = SMALL[d.small];
  return {standard:m.std, normal:m.norm, speed:m.kn, GM:m.GM, rof:m.rof, aaRating:m.aa, freeboard:d.hull.F, Tn:d.hull.T, fa:m.fa, fb:m.fb, beltTop:d.armor.beltH * 0.58,
    powerAt:v => d.mach.shp * (0.03 + 0.97 * Math.pow(v / m.kn, 3))};
}
const smallShell = g => ({cal:g.cal, mm:g.cal * 25.4, kg:g.kg, mv:g.mv, i:g.drag || formFactor(g.year), year:g.year, label:g.label}); // drag: set where the usual figure misses the published range (River Plate ships)
const clsOf = u => u.small ? u.small.cls : 0;

// ---- gunnery practice targets ----
// d.target makes a design a target: it never fires, cannot sink and is whole again after every step (mend). 'raft' is a screen towed by a
// tug and scored as a ship of the design's size, as the US Navy scored against a "constructive target"; its hits fall in the sea.
// 'hulk' is a real ship without a crew, so hits show what they do. Nothing here touches a battle without targets, so RULES is unchanged.
const TOW_KN = 12; // fastest tow
function targetShip(kind){
  const d = TEMPLATES.find(t => t.id === (kind === 'hulk' ? 'kongo' : 'texas')).make(kind === 'hulk' ? '1913' : '1914');
  d.target = kind === 'hulk' ? 'hulk' : 'raft'; d.meta = Object.assign({}, d.meta, kind === 'hulk' ? {name:'Target hulk', cls:'Old battlecruiser without a crew, armored like Kongō in 1913'} : {name:'Target raft', cls:'Towed screen, scored as a ship the size of USS Texas'});
  return d;
}
function mend(u){ u.dmg = JSON.parse(u.fresh); u.sinking = 0; u.exploded = false; u.radarOK = true; u.leak = 0; u.slick = 0; u.sec.ok = 1; for (const t of u.turrets){ t.ok = 'ok'; t.jamT = 0; } }
// A practice shoot for the gunnery lessons. o: ship (design), target 'raft' or 'hulk', range (m), bearing, course and kn of the ship,
// raftCourse, raftKn, minutes, zig (seconds between the raft's changes of course) and zigSeed, vis (m), light, training, name.
// The wind blows from the target's side, 30 degrees toward the ship's bow, so her own smoke blows clear of her aim. Main guns only.
function practiceSpec(o){
  const b = o.bearing ?? 90, c = o.course ?? 0, rc = o.raftCourse ?? c, T = targetShip(o.target), mins = o.minutes || 10, [x, y] = [Math.sin(b * Math.PI / 180) * o.range, Math.cos(b * Math.PI / 180) * o.range], events = [];
  if (o.zig){ const rnd = rng32((o.zigSeed || 1) >>> 0); for (let t = o.zig; t < mins * 60; t += o.zig) events.push({t, ship:T.meta.name, fx:'course', v:n360(rc + (rnd() < 0.5 ? -1 : 1) * (20 + 40 * rnd()))}); }
  return {id:'practice', name:o.name || 'Gunnery practice', date:'', start:o.light === 'night' ? '23:00' : '10:00', light:o.light || 'noon', sea:1, wind:o.wind ?? n360(b + (n180(b - c) > 0 ? -30 : 30)), windV:o.windV ?? 5, mainOnly:true, limit:mins * 60, events,
    vis:{A:o.vis || 20000, B:o.vis || 20000}, player:'A', sides:{A:{name:'Firing ship', ships:[{d:o.ship, name:o.ship.meta.name, x:0, y:0, hdg:c, kn:o.kn ?? 12, div:'A1', training:o.training || 'regular'}]}, B:{name:'Target', ships:[{d:T, name:T.meta.name, x, y, hdg:rc, kn:o.raftKn ?? 8, div:'B1'}]}}};
}

// ---- building a battle ----
function makeUnit(S, spec, side, idx){
  const d = spec.d, small = d.small ? SMALL[d.small] : null, s = small ? smallStats(d) : compute(d), h = d.hull, A = d.armor, G = small ? small.gun : byV(MAIN_GUNS, d.main.gun);
  const sh = small ? smallShell(small.gun) : gunShell(d.main.gun, d.main.shell), tab = rangeTable(sh, d.main.elev);
  const SEC = small && small.sec || byV(SECONDARIES, d.sec.type), secMount = {twin:2, triple:3, quadt:4}[SEC.kind] || 1, secGuns = SEC.v === 'none' ? 0 : (SEC.count || d.sec.count) * secMount;
  const secSh = SEC.v === 'none' ? null : secShell(SEC), secTab = secSh ? rangeTable(secSh, SEC.kind === 'casemate' ? 20 : SEC.aa > 0 ? 45 : 30) : null, rounds = spec.rounds ?? d.main.rounds;
  const FC = byV(FC_LEVELS, d.fc.level), fcIdx = FC_LEVELS.indexOf(FC);
  let rAcc = 0, radarRange = 0, radarRanging = false, radarBlind = 0;
  d.radar.forEach(r => { const R = byV(RADARS, r); rAcc = Math.max(rAcc, R.acc); if (S.set.rules < 2 && RADAR_NEW.includes(r)) return; radarBlind = Math.max(radarBlind, RADAR_BLIND[r] || 0); const q = RADAR_SURF[r]; if (q){ radarRange = Math.max(radarRange, q[0]); if (q[1]) radarRanging = true; } });
  const P = byV(PLANES, d.air.plane), planes = (P.v !== 'none' && d.air.cat !== 'none') ? d.air.count : 0;
  const crewK = S.set.crew === 'off' ? 1 : (byV(TRAINING, spec.training || (S.sc.training || {})[side] || 'regular').k), apShare = spec.apShare ?? S.sc.apShare ?? 0.67;
  const turrets = d.main.turrets.map((t, i) => { const n = tN(t, d); return {i, f:t.f, sf:t.sf, dir:t.dir, side:t.side || 0, arc:turretArc(t), n, xl:xOf(t.f, h.L), zl:tZ(t, d), ok:'ok', jamT:0,
    train:restTrain(t), elev:0, load:0, ap:Math.round(rounds * n * (S.set.supply === 'full' ? apShare : 1)), he:S.set.supply === 'full' ? Math.round(rounds * n * (1 - apShare)) : 0,
    cross:!!t.side && d.main.turrets.some(o => o !== t && o.side === -t.side && Math.abs(o.f - t.f) > 0.04) && !d.main.turrets.some(o => o.side === -t.side && Math.abs(o.f - t.f) <= 0.04)}; }); // a turret abreast on the other side blocks the way across (Nassau)
  const nat = d.nation, fd = spec.start || {};
  const u = {id:S.ships.length, small, station:spec.station || null, torp:small && small.torp && S.set.torpedoes !== 'off' ? {type:small.torp.type, T:TORPS[small.torp.type], p:small.torp.beam ? small.torp.n / 2 : 0, s:small.torp.beam ? small.torp.n / 2 : 0, c:small.torp.beam ? 0 : small.torp.n, salvo:small.torp.salvo, from:spec.torpAt || 0, state:'', t0:0, tgt:-1} : !small && S.set.rules >= R_TUBES && S.set.torpedoes !== 'off' && !d.target ? tubePlan(d) : null, evade:null, key:spec.key || null, side, idx, name:spec.name || d.meta.name, cls:d.meta.cls, d, s, L:h.L, B:h.B + h.bulge, G, sh, tab, secSh, secTab, secGuns, SEC, fcIdx, FC,
    acc:clamp(FC.acc + d.fc.rf * 0.4 + rAcc, 0, 100), rAcc, radarRange, radarRanging, radarBlind, radarOK:true, provisional:!!spec.provisional, press:(spec.start || {}).press || 0,
    x:spec.x, y:spec.y, hdg:n360(spec.hdg), v:(spec.kn || 0) * KN, ordC:n360(spec.hdg), ordV:spec.kn || 0, rud:0, turn:0, prevHdg:spec.hdg, prevV:(spec.kn || 0) * KN, accel:0,
    div:spec.div || side + '1', leader:null, follow:false, spacing:spec.spacing || 650, trail:[], ai:side !== S.player || !!spec.ai, discretion:side !== S.player || !!spec.ai,
    vmax0:s.speed * KN * (fd.speedCap ? Math.min(1, fd.speedCap / s.speed) : 1), turrets,
    sec:{ok:1, load:0, tgt:-1, q:0.05, salvo:0, ammo:secGuns * 150}, fcm:{tgt:-1, q:0, salvo:0, wait:0, lock:false, lastLand:-1, inAir:0, hold:false},
    shell:'AP', smoke:false, lights:false, crewK, firedT:-999, seen:{}, lastSeen:{},
    dmg:{hp0:0, hp:[0, 0, 0], flood:fd.flood || 0, floodMax:0, holes:[], fires:[], list:0, trim:0, engine:1, funnel:1, rudder:'ok', rudJam:0, cmdT:0, fc:0, power:0, comps:null, out:false, cf:0, cfP:0, cfS:0},
    sinking:0, sunk:false, exploded:false, gone:false, brokeOff:false, aiT:idx * 2.5, aiLastTurn:-999,
    planes:{n:planes, P, state:planes ? 'deck' : 'none', t:0, x:0, y:0, catTurret:d.air.cat === 'turret' ? d.air.catTurret : -1},
    fuel:d.mach.fuel * (fd.fuel ?? 0.7), slick:0,
    st:{fired:0, hits:0, pen:0, recv:0, recvPen:0, secFired:0, secHits:0, torpFired:0, torpHits:0, torpRecv:0},
    gl:loadingOf(d, small, s), foreignGun:isForeign(G, d), foreignRadar:d.radar.some(r => isForeign(byV(RADARS, r), d))};
  if (spec.aaK) u.aaK = spec.aaK; // scenario: guns or directors out of order
  if (planes && S.set.rules >= R_PLANES) u.planes.list = planeList(d, turrets, planes, S.set.rules);
  const D = u.dmg, norm = s.normal / LT;
  D.hp0 = small ? small.hp : 0.0008 * norm * (A.scheme === 'aon' ? 1.1 : 1); D.hp = [D.hp0 * 0.3, D.hp0 * 0.4, D.hp0 * 0.3];
  D.floodMax = norm * (0.24 + (A.scheme === 'aon' ? 0.05 : 0) + Math.min(0.08, h.bulge * 0.025) + (d.year >= 1930 ? 0.03 : 0));
  if (S.set.damage === 'full'){ D.comps = []; for (let i = 0; i < 10; i++) D.comps.push({p:0, s:0, cap:D.floodMax * 0.11}); }
  if (d.target){ u.target = d.target; u.ai = u.discretion = false; u.fcm.hold = true; u.ordV = Math.min(u.ordV, TOW_KN); u.v = Math.min(u.v, TOW_KN * KN); u.planes = {n:0, P, state:'none', t:0, x:0, y:0, catTurret:-1}; u.fresh = JSON.stringify(D); }
  if (fd.flood && D.comps){ D.comps[7].p += fd.flood * 0.5; D.comps[7].s += fd.flood * 0.5; }
  if (S.set.rules >= R_COAST){ if (spec.pace) u.pace = spec.pace; if (d.fort) makeFort(S, u, spec);
    if (spec.shells){ u.two = {}; for (const k of ['AP', 'HE']){ const [label, kg, mv, i] = spec.shells[k], q = Object.assign({}, sh, {label, kg, mv, i}); u.two[k] = {sh:q, tab:rangeTable(q, d.main.elev)}; } u.shell = spec.shell || 'HE'; useShell(u); } }
  return u;
}
function makeBattle(sc, set, seed){
  const scSrc = JSON.parse(JSON.stringify(sc));
  const S = {scSrc, t:0, tick:0, seed:seed >>> 0, rnd:rng32(seed), set:Object.assign({}, LEVELS.standard, set), sc, player:sc.player || 'A', ships:[], shells:[], smoke:[], torps:[], attacks:[], warns:[], torpN:0, alert:null,
    fx:[], log:[], hits:[], orders:[], over:false, result:null, salvoN:0, wind:sc.wind ?? 225, windV:sc.windV ?? WIND_MS[clamp(Math.round(+(sc.sea ?? 1)), 0, 4)], end:sc.limit || 3 * 3600};
  if (!set || !set.weather) S.set.weather = 'off'; // replays from before the weather rules
  S.set.rules = (set && set.rules) || RULES;
  const sight = S.set.sight = S.set.rules >= 2 || !!S.set.sight; // the night sighting fixes; replays from the old night sighting page ask for them by name
  ['A', 'B'].forEach(side => (sc.sides[side].ships || []).filter(sp => !(sp.screen && S.set.screens === 'off')).forEach((sp, i) => S.ships.push(makeUnit(S, sp, side, i))));
  S.coast = S.set.rules >= R_COAST && sc.coast || null; S.land = S.coast && landOf(S.coast); S.fort = S.land && S.ships.find(u => u.fort) || null; if (S.fort && S.set.damage === 'simple') S.fort.fort.simple = true;
  S.smokeCap = 80 + 60 * S.ships.filter(u => u.small).length; // one ship making smoke keeps about 60 puffs in the air
  makeRaids(S, sc);
  // divisions: the first ship of each division leads, the rest follow in line ahead
  const divs = {};
  S.ships.forEach(u => { (divs[u.div] = divs[u.div] || []).push(u); });
  Object.values(divs).forEach(list => list.forEach((u, k) => { if (k){ u.leader = list[k - 1].id; u.follow = true; u.rank = k; } else u.rank = 0; }));
  // the player's division leaders are handled by their captains until the player gives them a course or speed
  S.ships.forEach(u => { if (u.side === S.player && u.rank === 0 && !u.target && (S.ships.some(e => e.side !== u.side && !e.target) || S.flights)) u.discretion = true; /* against a practice target she holds her course */ });
  S.ships.forEach(u => { u.vmax = u.vmax0; for (let k = 0; k < 40; k++){ const b = toWorld(u, -k * 60, 0); u.trail.unshift({x:b[0], y:b[1], h:u.hdg}); } });
  S.vis = {A:(sc.vis && sc.vis.A) || 20000, B:(sc.vis && sc.vis.B) || 20000};
  S.night = sc.light === 'night'; makeWeather(S);
  makeSqualls(S);
  S.ships.forEach(u => { if ((u.ai || S.set.rules >= 3) && u.planes.state === 'deck' && !S.night && (sc.sea ?? 1) <= 2 && S.set.aircraft === 'standard' && sc.planes !== false) u.planes.auto = true; });
  // custom battles: both sides start with a report of where the enemy is, since they may begin out of sight of each other
  // she starts beyond everyone's sight: captains close until they see her (rules 2; the old night sighting page wrote sc.contact)
  S.seek = sight && (!!sc.contact || !!sc.report && S.ships.every(a => S.ships.every(b => a.side === b.side || distOf(a, b) > S.vis[a.side])));
  if (sc.contact && !sc.report) for (const a of S.ships) for (const b of S.ships) if (a.side !== b.side) a.lastSeen[b.id] = {x:b.x, y:b.y, t:0};
  if (sc.report) for (const a of S.ships) for (const b of S.ships) if (a.side !== b.side) a.lastSeen[b.id] = {x:b.x, y:b.y, t:0, rep:true};
  if (sc.airOnly) logE(S, null, `${sc.name}: ${many(S.raids.reduce((a, q) => a + q.sent, 0), 'plane')} against ${many(S.ships.length, 'ship')}. ${LEVELS[set.preset] ? LEVELS[set.preset].label : 'Custom'} rules.`);
  else logE(S, null, `${sc.name}: ${S.ships.filter(u => u.side === 'A').length} ships against ${S.fort ? `${S.fort.turrets.length} guns ashore` : S.ships.filter(u => u.side === 'B').length}. ${LEVELS[set.preset] ? LEVELS[set.preset].label : 'Custom'} rules.`);
  if (sc.report){ const a = S.ships.find(u => u.side === S.player), b = a && nearestEnemy(S, a, true); if (b && distOf(a, b) > visRange(S, a, b)) logE(S, a, `Enemy reported bearing ${String(Math.round(brgOf(a, b)) % 360).padStart(3, '0')}°, ${(distOf(a, b) / 1000).toFixed(0)} km, not yet in sight`); }
  return S;
}
function logE(S, u, text, kind){ S.log.push({t:S.t, side:u ? u.side : null, text, kind:kind || ''}); if (S.log.length > 400) S.log.shift(); }
const alive = u => !u.sunk && !u.gone;
const fighting = u => alive(u) && !u.sinking && !u.dmg.out;

// ---- orders (UI and AI share these; UI orders are logged for replay) ----
function order(S, id, o, fromUI){
  const u = S.ships[id]; if (!u || !alive(u)) return;
  if (fromUI) S.orders.push({tick:S.tick, id, o:JSON.parse(JSON.stringify(o))});
  applyOrder(S, u, o);
}
function applyOrder(S, u, o){
  const div = S.ships.filter(x => x.div === u.div && alive(x));
  if (S.flights && (o.k === 'course' || o.k === 'turnTogether' || o.k === 'turnAway')) (o.k === 'turnTogether' || o.div ? div : [u]).forEach(x => { x.airOrd = ''; x.airDodge = null; }); // a helm order ends the dodging
  switch (o.k){
    case 'airEvade': div.forEach(x => { x.airOrd = o.v; if (o.v === 'hold') x.airDodge = null; }); logE(S, u, `${u.name}${div.length > 1 ? ' and division' : ''}: ${{toward:'turn toward the planes', away:'turn away from the planes', circle:'full rudder, keep circling', hold:'hold course under air attack', captain:'the captain dodges as he sees fit'}[o.v]}`); break;
    case 'course': u.evade = null; if (u.torp) u.torp.state = ''; u.discretion = false; u.ordC = n360(o.v); if (u.follow && !o.keep){ u.follow = false; logE(S, u, `${u.name} leaves the line`); } break;
    case 'speed': u.discretion = false; u.ordV = clamp(o.v, 0, u.target ? TOW_KN : 40); if (u.follow){ u.follow = false; } break;
    case 'turnTogether': div.forEach(x => { x.evade = null; x.follow = false; x.discretion = false; x.ordC = n360(x.hdg + o.v); }); logE(S, u, `${u.name}'s division turns together ${o.v > 0 ? 'to starboard' : 'to port'} ${Math.abs(o.v)}°`); break;
    case 'rejoin': if (u.leader !== null){ u.follow = true; logE(S, u, `${u.name} rejoins the line`); } else div.forEach(x => { if (x.leader !== null) x.follow = true; }); break;
    case 'target': u.fcm.lock = o.v >= 0; if (u.fcm.tgt !== o.v){ u.fcm.tgt = o.v; u.fcm.q = initQ(u); u.fcm.salvo = 0; } break;
    case 'secTarget': u.sec.tgt = o.v; u.sec.lock = o.v >= 0; break;
    case 'shell': u.shell = o.v; useShell(u); break;
    case 'aim': u.fcm.aimSet = o.v; u.fcm.q *= 0.9; break; // which gun house of a battery; -1: her captain chooses
    case 'smoke': u.smoke = !!o.v; if (o.n) S.smokeCap = Math.max(S.smokeCap, 20 + 60 * Math.min(o.n, 10)); logE(S, u, `${u.name} ${o.v ? 'makes smoke' : 'stops making smoke'}`); break;
    case 'lights': u.lights = !!o.v; break;
    case 'manual': u.fcm.man = !!o.v; u.fcm.trig = 0; break; // the player fires her main guns himself
    case 'fire': u.fcm.trig = S.t + 1.5; break; // every loaded turret that is laid on the target, at once
    case 'hold': u.fcm.hold = !!o.v || !!u.target; break;
    case 'turnAway': { const e = nearestEnemy(S, u, true); const rb = e ? n180(brgOf(u, e) - u.hdg) : 90;
      const turn = rb >= 0 ? -90 : 90; (o.div ? div : [u]).forEach(x => { x.follow = false; x.discretion = false; x.ordC = n360(x.hdg + turn); });
      logE(S, u, `${u.name}${o.div ? ' and division' : ''} turn away`); break; }
    case 'torpAttack': { if (S.fort && S.fort.side !== u.side) break; const L = div.find(x => !x.follow && x.torp) || u; if (L.torp){ L.discretion = true; L.torp.from = 0; L.torp.tgt = o.v ?? -1; L.torp.state = 'run'; L.torp.t0 = S.t; logE(S, L, `${L.name}${div.length > 1 ? ' and division' : ''} turn in to attack with torpedoes`); } break; }
    case 'torpEvade': { // the player's answer to a warning: turn stern to the tracks, or hold the present course
      const tk = S.torps.filter(q => q.atk === o.atk); if (!tk.length) break; const near = tk.reduce((b, q) => Math.hypot(q.x - u.x, q.y - u.y) < Math.hypot(b.x - u.x, b.y - u.y) ? q : b), th = near.h * 180 / Math.PI;
      div.forEach(x => { const d = n180(th - x.hdg); x.evade = {c:n360(o.v === 'away' ? x.hdg + clamp(d, -110, 110) : x.hdg), until:S.t + 480, atk:o.atk, v:o.v === 'away' ? 40 : x.ordV, back:x.evade ? x.evade.back : x.ordC}; });
      logE(S, u, `${u.name}${div.length > 1 ? ' and division' : ''} ${o.v === 'away' ? 'turn away from the torpedoes' : 'hold course'}`); break; }
    case 'torpFire': { const T = S.ships[o.v] || mainEnemy(S, u); if (!u.torp || !T || T.fort) break; if (u.torp.tubes && Math.abs(u.dmg.list) > TUBE_LIST){ logE(S, u, `${u.name}: she lists too far to fire torpedoes`); break; } if (!fireTorps(S, u, T, 1)) logE(S, u, `${u.name}: torpedoes cannot reach ${T.name} from here, or the tubes do not bear`); break; }
    case 'torpHold': if (u.torp) u.torp.hold = !!o.v; break;
    case 'launch': launchPlane(S, u); break;
    case 'discretion': if (u.target) break; u.discretion = !!o.v; u.ai = !!o.v || u.side !== S.player; break;
    case 'dc': u.dcPri = o.v; break;
    case 'counterflood': u.cfAuto = !!o.v; break;
    case 'end': S.over = true; finish(S, 'Battle ended by the player'); break;
  }
}
const initQ = u => 0.06 + 0.08 * Math.min(1, u.d.fc.rf / 26) + u.rAcc * 0.004;

// ---- changing weather (rules 12, custom battles that ask for it) ----
// The whole plan is made at the start from the battle's seed, with its own random generator, so it never changes a gunnery roll and a
// replay gets the same weather. weatherAt reads it at any time; everything in it moves smoothly. S.wx is null in every other battle.
//   vis: [time, share of the visibility set] between which it drifts; veer: degrees an hour, + clockwise; v0, v1: wind in m/s; s0, s1: sea state;
//   windT: seconds until wind has changed, the sea follows SEA_LAG behind; night0, nightT: when a dusk battle starts to darken and how long it takes
const SEA_LAG = 900, P_SUNSET = 0.27, P_NIGHT = 0.6; // shares of the way from dusk to full night: the sun is down; night rules begin
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// where the low sun stands (degrees true), as drawn: sunset in the west-southwest, sunrise in the northeast
const SUN_AT = {dusk:243, morning:55};
function makeWeather(S){
  const sc = S.sc; S.wx = null; S.dark = S.night ? 1 : 0;
  S.hunt = S.set.rules >= R_WX && sc.id === 'custom'; // captains keep the enemy in sight and search where a lost one ought to be; not in scenarios or gunnery practice
  if (S.set.rules < R_WX || S.set.weather === 'off' || !sc.change || !sc.day) return;
  const rnd = rng32(S.seed ^ 0x2545f491), s0 = clamp(+(sc.sea ?? 1), 0, 4), far = rnd() < 0.6 ? 0.45 + 0.3 * rnd() : 1.25 + 0.35 * rnd(), vis = [[0, 1]];
  for (let t = 240 + 600 * rnd(), k = 1; ; t += 1200 + 2400 * rnd(), k = k === 1 ? far : 1){ vis.push([t, k]); if (t > S.end) break; }
  const veer = (10 + 30 * rnd()) * (rnd() < 0.5 ? -1 : 1), up = s0 === 0 || s0 < 4 && rnd() < 0.5 ? 1 : -1, s1 = clamp(s0 + up * (0.4 + 0.6 * rnd()), 0, 4);
  S.wx = {day:sc.day, vis, veer, w0:S.wind, s0, s1, v0:S.windV, v1:Math.max(1, S.windV + between(WIND_MS, s1) - between(WIND_MS, s0)), windT:2400 + 1800 * rnd(), night0:sc.light === 'dusk' ? 120 + 300 * rnd() : Infinity, nightT:3000 + 900 * rnd(), p:0, k:1, said:{vis:S.vis[S.player], wind:S.wind, v:S.windV, sea:Math.round(s0)}};
  S.seaF = s0;
}
function weatherAt(S, t){
  const W = S.wx, p = clamp((t - W.night0) / W.nightT, 0, 1), dark = ease(p); let k = W.vis[W.vis.length - 1][1];
  for (let i = 1; i < W.vis.length; i++) if (t < W.vis[i][0]){ const [ta, a] = W.vis[i - 1], [tb, b] = W.vis[i]; k = a + (b - a) * ease((t - ta) / (tb - ta)); break; }
  // from dusk to night in equal shares, not equal steps, so the last kilometers do not vanish all at once
  const day = clamp(W.day * k, Math.min(W.day, 2000), Math.max(W.day, 40000)), d = lightVis(day, S.sc.light), n = lightVis(day, 'night');
  return {p, k, dark:S.sc.light === 'night' ? 1 : dark, vis:p > 0 ? n * Math.pow(d / n, 1 - dark) : d, wind:n360(W.w0 + W.veer * t / 3600), v:W.v0 + (W.v1 - W.v0) * ease(t / W.windT), sea:W.s0 + (W.s1 - W.s0) * ease((t - SEA_LAG) / W.windT)};
}
function weatherTick(S){
  const W = S.wx; if (!W) return; const q = weatherAt(S, S.t), was = W.p, o = W.said;
  W.p = q.p; W.k = q.k; S.dark = q.dark; S.vis.A = S.vis.B = q.vis; S.wind = q.wind; S.windV = q.v; S.seaF = q.sea;
  if (was < P_SUNSET && q.p >= P_SUNSET) logE(S, null, 'The sun has set. Ships to the west stand out against the afterglow; ships to the east fade into the dark');
  if (was < P_NIGHT && q.p >= P_NIGHT){ S.night = true; logE(S, null, `Night has fallen. Ships see about ${(q.vis / 1000).toFixed(1)} km, and it is still getting darker`); o.vis = q.vis;
    for (const u of S.ships){ const P = u.planes; if (!alive(u)) continue; P.auto = false; // no night spotting
      if (P.state === 'prep'){ P.state = 'deck'; P.cur = null; logE(S, u, `${u.name}: launch called off, too dark`); }
      else if (P.state === 'air' || P.state === 'spot'){ P.state = 'lost'; P.home = true; logE(S, u, `${u.name}'s spotter leaves: too dark to see the fall of shot`); } } }
  if (S.tick % 20) return; // the rest of the log, every 10 seconds
  if (q.vis < o.vis * 0.78 || q.vis > o.vis * 1.28){ logE(S, null, `${q.vis > o.vis ? 'The air clears' : q.p > 0 && q.p < 1 ? 'The light is failing' : 'Haze closes in'}: ships see about ${(q.vis / 1000).toFixed(q.vis < 10000 ? 1 : 0)} km`); o.vis = q.vis; }
  const dw = n180(q.wind - o.wind); if (Math.abs(dw) >= 20 || Math.abs(q.v - o.v) >= 2.5){ logE(S, null, `The wind ${Math.abs(dw) >= 20 ? dw > 0 ? 'veers' : 'backs' : q.v > o.v ? 'freshens' : 'drops'}: now ${windStr(q.wind, q.v)}`); o.wind = q.wind; o.v = q.v; }
  const i = seaIdx(S); if (i !== o.sea && Math.abs(q.sea - o.sea) > 0.55){ logE(S, null, `The sea ${i > o.sea ? 'gets up' : 'goes down'}: ${SEA_NAME[i].toLowerCase()}`); o.sea = i; }
}
// Light by direction: how much farther (above 1) or less far a ship is seen from a because of the sky behind her. While the sun is still
// up its glare hides her a little; after sunset the afterglow outlines her, and the same light shows nothing of a ship on the dark side.
const glowAmt = S => { const p = S.wx.p; return S.sc.light === 'morning' ? -0.08 : S.sc.light === 'dusk' ? p < 0.35 ? -0.08 + 0.33 * ease(p / 0.35) : 0.25 * (1 - ease((p - 0.35) / 0.5)) : 0; };
function skyBehind(S, a, b){ if (!S.wx) return 1; const g = glowAmt(S); return g ? 1 + g * Math.cos((brgOf(a, b) - SUN_AT[S.sc.light]) * Math.PI / 180) : 1; }

// ---- rain squalls ----
// Round areas of rain that drift with the wind over a disc of RAIN_R around the action. They have their own random generator, so
// they never change a gunnery roll. x, y: center; r0: full radius; r: radius now (squalls grow and die away near the disc's edge).
// S.squalls is null when there are none, and every rule below is then skipped.
const RAIN_R = 18000, RAIN_N = [0, 4, 8], RAIN_BLOCK = 1000, RAIN_SEE = 1500, RAIN_NAME = ['None', 'Scattered', 'Heavy'];
const rainSize = (S, p) => { p.r = p.r0 * clamp((RAIN_R - Math.hypot(p.x - S.rainC[0], p.y - S.rainC[1])) / 3000, 0, 1); };
const rainRadius = rnd => 750 + 1750 * rnd();
function makeSqualls(S){
  const n = S.set.weather === 'off' ? 0 : RAIN_N[clamp(Math.round(+S.sc.rain || 0), 0, 2)]; S.squalls = null; if (!n || !S.ships.length) return;
  const rnd = S.rainRnd = rng32(S.seed ^ 0x5bd1e995), m = S.ships.length;
  S.rainC = [S.ships.reduce((a, u) => a + u.x, 0) / m, S.ships.reduce((a, u) => a + u.y, 0) / m]; S.squalls = [];
  for (let i = 0; i < n; i++){ let p; for (let k = 0; k < 20; k++){ const a = rnd() * 2 * Math.PI, d = RAIN_R * 0.95 * Math.sqrt(rnd()); p = {x:S.rainC[0] + Math.sin(a) * d, y:S.rainC[1] + Math.cos(a) * d, r0:rainRadius(rnd), r:0};
      if (S.ships.every(u => Math.hypot(u.x - p.x, u.y - p.y) > p.r0 + 1200)) break; } // nobody starts in the rain
    rainSize(S, p); S.squalls.push(p); }
}
// meters of rain on the straight line between two points
function rainPath(S, a, b){
  if (!S.squalls) return 0; const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; let sum = 0;
  for (const p of S.squalls){ const px = p.x - a.x, py = p.y - a.y, t = px * ux + py * uy, h2 = p.r * p.r - (px * px + py * py - t * t); if (h2 <= 0) continue; const h = Math.sqrt(h2), s0 = Math.max(0, t - h), s1 = Math.min(L, t + h); if (s1 > s0) sum += s1 - s0; }
  return sum;
}
const inRain = (S, o) => !!S.squalls && S.squalls.some(p => Math.hypot(p.x - o.x, p.y - o.y) < p.r);
const rainHides = (S, a, b) => !!S.squalls && Math.hypot(b.x - a.x, b.y - a.y) > RAIN_SEE && rainPath(S, a, b) > RAIN_BLOCK;
// rain on the way weakens the radar echo: up to a fifth of the range lost
const rainEcho = (S, a, b) => S.squalls ? 1 - 0.2 * Math.min(1, rainPath(S, a, b) / 4000) : 1;
// where a ship thinks an enemy she has lost sight of now is: the last position, course and speed carried on
function reckon(S, u, e){ const l = u.lastSeen[e.id]; if (!l) return e; const h = (l.h ?? e.hdg) * Math.PI / 180, d = (l.v ?? 0) * (S.t - l.t); return {x:l.x + Math.sin(h) * d, y:l.y + Math.cos(h) * d}; }
function rainTick(S, dt){
  if (!S.squalls) return; const a = (S.wind + 180) * Math.PI / 180, v = S.windV, wx = Math.sin(a), wy = Math.cos(a), live = S.ships.filter(alive);
  if (live.length){ const gx = live.reduce((q, u) => q + u.x, 0) / live.length - S.rainC[0], gy = live.reduce((q, u) => q + u.y, 0) / live.length - S.rainC[1], g = Math.hypot(gx, gy), k = g > 25 * dt ? 25 * dt / g : 1; S.rainC[0] += gx * k; S.rainC[1] += gy * k; }
  for (const p of S.squalls){ p.x += wx * v * dt; p.y += wy * v * dt; const ox = p.x - S.rainC[0], oy = p.y - S.rainC[1];
    if (Math.hypot(ox, oy) > RAIN_R + 200){ const b = a + Math.PI + (S.rainRnd() - 0.5) * 2.2; p.x = S.rainC[0] + Math.sin(b) * RAIN_R; p.y = S.rainC[1] + Math.cos(b) * RAIN_R; p.r0 = rainRadius(S.rainRnd); } // blown out: a new one comes in from upwind
    rainSize(S, p); }
  if (S.tick % 8) return; // the log, every 4 seconds
  const own = live.filter(u => u.side === S.player);
  for (const u of own){ const w = inRain(S, u); if (w !== !!u.rain && S.t - (u.rainT ?? -999) > 60){ u.rain = w; u.rainT = S.t; logE(S, u, `${u.name} ${w ? 'enters a rain squall' : 'comes out of the rain'}`); } }
  for (const e of live){ if (e.side === S.player || e.sinking) continue; const k = own.some(u => u.seen[e.id]); if (e.wasSeen && !k && S.t - (e.rainT ?? -999) > 120 && own.some(u => rainHides(S, u, e))){ e.rainT = S.t; logE(S, null, `${e.name} is lost to sight in the rain`); } e.wasSeen = k; }
}

// ---- detection ----
function visRange(S, a, b){
  let v = S.vis[a.side] * Math.pow(b.L / 190, 0.25);
  const coal = byV(BOILERS, b.d.mach.boiler).fuel; if (coal === 'coal') v *= 1.15; else if (coal === 'mixed') v *= 1.07;
  if (b.slick > 0) v *= 1.1;
  if (S.wx) v *= skyBehind(S, a, b);
  if (S.dark > 0){ const k = S.dark, up = x => k === 1 ? Math.max(v, x) : x > v ? v + (x - v) * k : v; if (S.t - b.firedT < 40) v = up(14000); if (b.dmg.fires.some(f => f.sev > 0.3)) v = up(11000); if (b.lights) v = up(16000); }
  return v;
}
function smokeBlocks(S, a, b){
  for (const p of S.smoke){ const r = p.r; const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy; let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (L2 || 1); t = clamp(t, 0, 1);
    const cx = a.x + dx * t - p.x, cy = a.y + dy * t - p.y; if (cx * cx + cy * cy < r * r && t > 0.02 && t < 0.98) return true; }
  return false;
}
function updateDetection(S){
  const enemiesOf = side => S.ships.filter(u => u.side !== side && alive(u));
  for (const a of S.ships){ if (!alive(a)) continue; a.seen = {};
    for (const b of enemiesOf(a.side)){
      if (a.fort || b.fort){ const k = shoreSeen(S, a, b); if (k){ a.seen[b.id] = k; a.lastSeen[b.id] = {x:b.x, y:b.y, t:S.t, h:b.hdg, v:b.v}; } continue; }
      const r = distOf(a, b), rain = rainHides(S, a, b), cut = rainEcho(S, a, b); if (S.land && landHides(S, a, b)) continue; let vis = r < visRange(S, a, b) && !rain && !smokeBlocks(S, a, b), rad = false, onRadar = false, plane = false;
      if (S.night && !vis && !rain){ for (const c of S.ships) if (c.side === a.side && c.lights && alive(c) && distOf(c, b) < 7500 && !(S.set.sight && (smokeBlocks(S, a, b) || smokeBlocks(S, c, b)))){ vis = r < 9000; break; } } // smoke stops the beam, and the view along it
      if ((!vis || S.set.sight) && a.radarRange && a.radarOK && !a.dmg.power && r < a.radarRange * cut * Math.pow(b.L / 190, 0.25) * (clsOf(b) === 3 && !a.radarRanging && S.set.torpedoes !== 'off' ? 0.35 : 1)){ onRadar = true; rad = !vis; } // a search set without a fire-control radar picks up a destroyer late
      if (!vis && !rad && a.planes.state === 'spot' && Math.hypot(b.x - a.planes.x, b.y - a.planes.y) < S.vis[a.side] * 1.3 && !inRain(S, b)) plane = true;
      if (vis || rad || plane){ a.seen[b.id] = {vis, rad, onRadar, plane, r, rain, cut}; a.lastSeen[b.id] = {x:b.x, y:b.y, t:S.t, h:b.hdg, v:b.v}; }
    }
  }
}
const knows = (a, b) => !!a.seen[b.id];
function nearestEnemy(S, u, any){ let best = null, bd = 1e12; for (const e of S.ships){ if (e.side === u.side || !fighting(e)) continue; if (!any && !knows(u, e)) continue; const r = distOf(u, e); if (r < bd){ bd = r; best = e; } } return best; }

// The enemy that decides a ship's course: the nearest of the biggest class in sight, or seen in the last 15 minutes, so a
// battleship does not set her range by a destroyer. Without small ships this is simply the nearest enemy.
function mainEnemy(S, u){
  for (let c = 0; c < 4; c++){
    let best = null, bd = 1e12;
    for (const e of S.ships){ if (e.side === u.side || clsOf(e) !== c || !fighting(e) || !knows(u, e)) continue; const r = distOf(u, e); if (r < bd){ bd = r; best = e; } }
    if (best) return best;
    for (const k in u.lastSeen){ const ls = u.lastSeen[k], E = S.ships[k]; if (!E || clsOf(E) !== c || !alive(E) || S.t - ls.t > (ls.rep ? 1800 : 900)) continue; const r = Math.hypot(ls.x - u.x, ls.y - u.y); if (r < bd){ bd = r; best = E; } }
    if (best) return best;
  }
  return null;
}
// Main-battery targets worth firing at: battleships and cruisers take the biggest class within reach; destroyers and light
// cruisers take enemies of their own size first. With no small ships present the list comes back unchanged.
function targetPool(u, list){
  if (!list.length) return list;
  const own = clsOf(u), cl = list.map(clsOf), want = own >= 2 && cl.some(c => c >= 2) ? Math.max(...cl) : Math.min(...cl);
  return list.filter(e => clsOf(e) === want);
}
// A small ship keeping station on a big one: steer to make good the guide's own movement plus a correction toward the station
function keepStation(S, u){
  const st = u.station; if (!st || u.brokeOff) return false;
  const g = S.ships.find(x => x.side === u.side && clsOf(x) === 0 && fighting(x) && !x.brokeOff && (!st.on || x.name === st.on)); if (!g) return false;
  const [px, py] = st.at ? [g.x + st.at[0], g.y + st.at[1]] : toWorld(g, st.fwd || 0, st.stbd || 0), h = g.hdg * Math.PI / 180;
  let ex = (px - u.x) / 90, ey = (py - u.y) / 90; const em = Math.hypot(ex, ey), k = em > 9 ? 9 / em : 1; ex *= k; ey *= k;
  const vx = g.v * Math.sin(h) + ex, vy = g.v * Math.cos(h) + ey;
  u.ordC = n360(Math.atan2(vx, vy) * 180 / Math.PI); u.ordV = clamp(Math.hypot(vx, vy) / KN, 5, u.vmax / KN); u.aiT = 4;
  return true;
}

// ---- movement ----
function steer(S, u){
  if (u.dmg.cmdT > 0) return; // bridge hit: the helm is not being worked
  if (u.evade){ if (S.t < u.evade.until && S.torps.some(q => q.atk === u.evade.atk)){ u.ordC = u.evade.c; u.ordV = Math.max(u.ordV, u.evade.v); return; } if (!u.discretion && !u.follow && u.evade.back !== undefined) u.ordC = u.evade.back; u.evade = null; u.aiT = 0; }
  if (S.flights && airSteer(S, u)) return;
  if (u.follow && u.leader !== null){
    let L = S.ships[u.leader]; while (L && !alive(L) && L.leader !== null) L = S.ships[L.leader];
    if (!L || !alive(L) || L.sinking){ u.follow = false; if (S.set.rules >= 3 && L && L.discretion) u.discretion = true; return; } // the captains take over, as they do on the other side
    // a point on the leader's track, `spacing` per place in line astern of the leader
    let need = u.spacing * Math.max(1, u.rank - (L.rank || 0)), px = L.x, py = L.y, ph = L.hdg;
    for (let k = L.trail.length - 1; k >= 0 && need > 0; k--){ const p = L.trail[k], seg = Math.hypot(px - p.x, py - p.y); if (seg >= need){ const f = need / seg; px += (p.x - px) * f; py += (p.y - py) * f; ph = p.h; need = 0; break; } need -= seg; px = p.x; py = p.y; ph = p.h; }
    const dx = px - u.x, dy = py - u.y, dd = Math.hypot(dx, dy), along = dx * Math.sin(u.hdg * Math.PI / 180) + dy * Math.cos(u.hdg * Math.PI / 180);
    const off = n180(Math.atan2(dx, dy) * 180 / Math.PI - ph), back = S.set.rules >= 3 && Math.abs(off) > 179; // ahead of her place: slow down only, do not swing to port
    u.ordC = dd > 250 ? n360(Math.atan2(dx, dy) * 180 / Math.PI) : n360(ph + (back ? 0 : off) * clamp(dd / 250, 0, 1) * 0.5);
    u.ordV = clamp(L.v / KN + along / 120, 0, 40);
  }
}
function move(S, u, dt){
  const D = u.dmg, h = u.d.hull;
  // available speed: engines, funnel draught, flooding, fuel
  let vmax = u.vmax0 * D.engine * D.funnel * (1 - 0.55 * clamp(D.flood / D.floodMax, 0, 1)) * (1 - Math.min(0.25, Math.abs(D.trim) * 0.04));
  u.wx = seaEffect(S, u); if (u.wx) vmax *= 1 - u.wx.loss;
  if (u.fuel <= 0 && S.set.supply === 'full') vmax = 0;
  if (D.out) vmax = Math.min(vmax, 4 * KN);
  if (u.sinking) vmax = 0;
  u.vmax = vmax;
  const tv = Math.min(u.ordV * KN, vmax);
  const accK = 0.045 * Math.sqrt(u.d.mach.shp / 50000) / Math.sqrt(u.s.normal / 30000);
  u.v += clamp(tv - u.v, -0.07 * dt, accK * dt * (1 - Math.pow(clamp(u.v / Math.max(vmax, 0.1), 0, 1), 3) * 0.7));
  if (u.v < 0) u.v = 0;
  // rudder and turn: tactical diameter roughly 3.4 to 5 ship lengths
  let want = clamp(n180(u.ordC - u.hdg) * 1.6, -35, 35);
  if (D.rudder === 'jam') want = D.rudJam;
  if (D.cmdT > 0) want = D.cmdRud || 0;
  u.rud += clamp(want - u.rud, -3 * dt, 3 * dt);
  const TD = u.L * (3.4 + clamp((h.L / (h.B + h.bulge) - 6) * 0.35, 0, 1.6)), Rmin = TD / 2;
  u.turn = (u.v / Rmin) * (u.rud / 35) * 180 / Math.PI;
  u.v -= Math.abs(u.turn) * 0.0025 * u.v * dt; // speed lost in the turn
  u.hdg = n360(u.hdg + u.turn * dt);
  const hr = u.hdg * Math.PI / 180;
  u.x += u.v * Math.sin(hr) * dt; u.y += u.v * Math.cos(hr) * dt;
  u.accel = (u.v - u.prevV) / dt; u.prevV = u.v;
  const last = u.trail[u.trail.length - 1]; if (!last || Math.hypot(u.x - last.x, u.y - last.y) > 60){ u.trail.push({x:u.x, y:u.y, h:u.hdg}); if (u.trail.length > 160) u.trail.shift(); }
  // fuel burn (full supply): the design's power curve gives tons per hour at this speed
  if (S.set.supply === 'full'){ const kn = u.v / KN, boil = byV(BOILERS, u.d.mach.boiler), eng = byV(ENGINES, u.d.mach.engine);
    u.fuel -= u.s.powerAt(Math.max(kn, 4)) * SFC * boil.sfc * eng.sfc * dt / 3600 + (u.leak || 0) * dt / 60; if (u.leakT > 0){ u.leakT -= dt; if (u.leakT <= 0) u.leak = 0; } }
  if (u.slick > 0) u.slick -= dt;
}

// ---- aircraft ----
// Where the planes stand, in meters forward of amidships and to starboard (rules 9). Dated ships: read off their models on 23 Dec 2026 and
// kept here as part of the rules, so a later change to a model does not change old battles. A number alone is a turret's roof.
// Planes beyond the list are stowed in a hangar or below.
const PLANE_AT = {'newjersey 1943':['quarter', [[-111, 10.1], [-111, -10.1], [-93, 3.5]]], 'newjersey 1944':['quarter', [[-111, 10.1], [-111, -10.1], [-93, 3.5]]], 'newjersey 1945':['quarter', [[-111, 10.1], [-111, -10.1], [-125.2, 0.6]]], 'montana 1941d':['quarter', [[-122.7, 9.6], [-122.7, -9.6], [-110.2, 0]]], 'montana 1945':['quarter', [[-122.7, 9.6], [-122.7, -9.6], [-119.7, 0]]], 
  'texas 1927':['turret', [2]], 'texas 1944d':['turret', [2]], 'texas 1945':['turret', [2]], 'warspite 1937':['amid', [[-21.5, -1.9]]],
  'bismarck 1941b':['amid', [[-9.9, 0.4]]], 'bismarck 1941':['amid', []], 'h39 1944':['quarter', [[-104.1, -8.5]]], 'kgv 1940':['amid', [[-12, 2.4]]], 'pow 1941':['amid', [[-12, 2.4]]],
  'scharnhorst 1939':['amid', [2, [-31, 0]]], 'scharnhorst 1943':['amid', []],
  'kongo 1937':['amid', [[-50, 0], [-36.3, 5.7], [-36.3, -5.7]]], 'kongo 1944':['amid', [[-50, 0], [-36.3, 5.7], [-36.3, -5.7]]],
  'massachusetts 1942':['quarter', [[-81, 10.2], [-92.8, -7.4]]],
  'southdakota 1942':['quarter', [[-90.4, -8.8], [-80, 11.6], [-92.7, 1.7]]], 'washington 1942':['quarter', [[-95.9, -8.6], [-85.3, 11], [-96.9, 1.2]]],
  'tennessee 1944':['quarter', [[-73.4, 0], [-84.2, 0]]], 'california 1944':['quarter', [[-73.4, 0], [-84.2, 0]]], 'westvirginia 1944':['quarter', [[-73.4, 0], [-84.2, 0]]], 'maryland 1944':['quarter', [[-73.4, 0], [-84.2, 0]]],
  'mississippi 1944':['quarter', [[-73.8, 0], [-84.6, 0]]], 'pennsylvania 1944':['quarter', [[-71.2, 0], [-82.4, 0]]], 'yamashiro 1944':['quarter', [[-86.0, -6.1], [-72.9, 6.1]]],
  'littorio 1940':['quarter', [[-102.6, 0], [-87.7, 5.3], [-87.7, -5.3]]], 'littorio 1943':['quarter', [[-102.6, 0], [-87.7, 5.3], [-87.7, -5.3]]],
  'yamato 1941':['quarter', [[-94.5, 9.6], [-94.5, -9.6], [-113.4, -10.5]]], 'yamato 1945':['quarter', [[-92.4, 6.9]]],
  'dunkerque 1940':['quarter', [[-94.8, 0]]], 'dunkerque 1937':['quarter', []]
};
// From rules 10. {t, x}: on that turret's roof, x meters forward of its center with the turret trained fore and aft
const PLANE_AT10 = {'texas 1944d':['turret', [{t:2, x:-3.4}, {t:2, x:7.1}]], 'texas 1945':['turret', [{t:2, x:-3.4}, {t:2, x:7.1}]]};
// From rules 11: read off her model after the detail pass of 23 Dec 2026, two planes on the port catapult and one on the starboard one
const PLANE_AT11 = {'southdakota 1942':['quarter', [[-90.4, -8.8], [-78.1, -12.1], [-91.2, 8.5]]]};
// From rules 14: read off the models when the ships were built, 24 Dec 2026
const PLANE_AT14 = {'texas 1941':['turret', [{t:2, x:-5.7}, {t:2, x:4.1}]], 'newyork 1939':['turret', [{t:2, x:4.3}, {t:2, x:-6.2}]], 'newyork 1945':['turret', [{t:2, x:-3.4}, {t:2, x:7.1}]], 'newyork 1946':['turret', [{t:2, x:0}, [-13.8, -9], [-13.8, 9]]], 'gspee 1939':['amid', [[-12.0, 0]]], 'scheer 1936':['amid', [[-11.1, 0]]], 'scheer 1941':['amid', [[-12.0, 0]]], 'deutschland 1942':['amid', [[15.6, 0]]],
  'nagato 1936':['amid', [[-47.0, -6.0]]], 'nagato 1944':['amid', [[-47.0, -6.0]]], 'pennsylvania 1931':['quarter', [[-78.8, 0], {t:2, x:3.8}]],
  'nevada 1941':['quarter', [[-66.9, 0], {t:2, x:-2.2}, {t:2, x:7.4}]], 'nevada 1944':['quarter', [[-66.9, 0], [-77.8, 0]]], 'colorado 1944':['quarter', [[-74.9, -5.8]]],
  'northcarolina 1941':['quarter', [[-95.9, -8.6], [-85.3, 11], [-96.9, 1.2]]], 'northcarolina 1945':['quarter', [[-95.9, -8.6], [-85.3, 11], [-96.9, 1.2]]]};
function planeList(d, turrets, n, rules = RULES){
  const L = d.hull.L, D = d.deck, cat = d.air.cat, key = (d.meta.template || '') + ' ' + (d.meta.snap || ''), own = rules >= R_PLANES4 && PLANE_AT14[key] || rules >= R_PLANES3 && PLANE_AT11[key] || rules >= R_PLANES2 && PLANE_AT10[key] || PLANE_AT[key], mid = xOf(((D.funnelF ?? 0.45) + (D.mainF ?? 0.62)) / 2, L);
  const at = own && own[0] === cat ? own[1] : cat === 'quarter' ? [[xOf(0.93, L), 0], [mid, 4], [mid, -4]] : cat === 'turret' ? [d.air.catTurret, [mid, 4], [mid, -4]] : [[mid, 0], [mid - 8, 4], [mid - 8, -4]];
  return Array.from({length:n}, (_, i) => { const p = at[i], o = p && p.t !== undefined, t = o ? turrets[p.t] : typeof p === 'number' ? turrets[p] : null; return t ? {x:t.xl + (o ? p.x : 0), z:t.zl, tu:t.i, st:'ok'} : Array.isArray(p) ? {x:p[0], z:p[1], tu:-1, st:'ok'} : {x:cat === 'quarter' ? xOf(0.9, L) : mid, z:0, tu:-1, in:cat === 'quarter' ? 2 : 1, st:'ok'}; });
}
// One plane aboard is lost
function losePlane(S, u, q, burn, d, kg){
  const P = u.planes; q.st = 'lost'; q.t = S.t; q.burn = burn; q.d = d; q.kg = kg; P.n--; const cur = P.state === 'prep' && P.cur === q;
  if (P.state === 'deck' || cur){ P.state = P.n > 0 ? 'deck' : 'lost'; if (cur && P.byCapt) P.auto = P.n > 0; }
}
// How far splinters and blast reach a plane on deck, and the chance that they wreck her. Starting values, not sourced: a 15-inch HE shell
// bursting in the open reaches 20 m, AP 14 m; one that goes through without bursting, or bursts under the deck, does much less.
function hitPlanes(S, T, sh, H, pen, over, res){
  const P = T.planes; if (!P.list || P.n <= 0) return; const HE = sh.type === 'HE', loc = H.loc; if (loc === 'under' || loc === 'belt' || loc === 'ends' || loc === 'barbette') return;
  const inside = pen && !over && !HE && (loc === 'deck' || loc === 'deckEnds' || loc === 'side' || loc === 'upper' || loc === 'turret' || loc === 'turretRoof'), reach = (HE ? 20 : 14) * Math.pow(sh.sh.mm / 381, 0.8) * (over ? 0.2 : pen ? 1 : HE ? 0.8 : 0.4) * (inside ? 0.5 : 1);
  for (const q of P.list){ if (q.st !== 'ok') continue; if (q.in && !(pen && !over && (loc === 'side' || (q.in === 2 ? loc === 'deckEnds' : loc === 'super' || loc === 'upper')))) continue; // in a hangar amidships, or below the quarterdeck
    const d = Math.max(0, Math.hypot(H.xl - q.x, H.zl - q.z) - 4), k = q.in ? 0.5 : 1; if (d >= reach * k) continue;
    if (S.rnd() >= (q.in ? 0.4 : 0.9) * (1 - d / (reach * k))) continue;
    const ready = P.state === 'prep' && P.cur === q, burn = S.rnd() < (ready ? 0.8 : 0.35); losePlane(S, T, q, burn, d, sh.sh.kg);
    res.push(burn ? 'aircraft burning' : 'aircraft wrecked');
    if (burn){ T.dmg.fires.push({xl:q.x, zl:q.z, h:Math.max(H.h, 1), sev:0.3 + S.rnd() * 0.3}); S.fx.push({k:'fireStart', id:T.id}); } }
}
function launchPlane(S, u){
  const P = u.planes; if (P.state !== 'deck' || P.n <= 0) return;
  if (S.night){ logE(S, u, `${u.name}: no night launches`); return; }
  if (inRain(S, u)){ logE(S, u, `${u.name}: no launching in a rain squall`); return; }
  if ((S.wx ? seaIdx(S) : S.sc.sea ?? 1) > 2){ logE(S, u, `${u.name}: sea too rough to launch`); return; }
  P.state = 'prep'; P.t = 90; if (P.list) P.cur = P.list.find(q => q.st === 'ok' && !q.in) || P.list.find(q => q.st === 'ok'); logE(S, u, `${u.name} readies a spotter for launch`);
}
function updatePlanes(S, u, dt){
  const P = u.planes; if (P.state === 'none' || P.state === 'lost') return;
  if (S.set.aircraft !== 'standard') return;
  // captains launch on their own on both sides; the player's only while they have discretion
  if (P.auto && P.state === 'deck' && u.fcm.tgt >= 0 && (u.ai || leaderOf(S, u).discretion)){ P.auto = false; P.byCapt = true; launchPlane(S, u); }
  if (P.state === 'prep'){ if (Math.abs(u.turn) < 0.35) P.t -= dt; if (P.t <= 0){ P.state = 'air'; P.n--; P.launched = S.t; if (P.list && P.cur) P.cur.st = 'air'; P.x = u.x; P.y = u.y; P.t = 0; logE(S, u, `${u.name} launches a ${P.P.label}`); } }
  if (P.state === 'air' || P.state === 'spot'){
    const T = S.ships[u.fcm.tgt]; let gx = u.x, gy = u.y;
    if (T && alive(T)){ const b = brgOf(T, u) * Math.PI / 180; gx = T.x + Math.sin(b) * 7000; gy = T.y + Math.cos(b) * 7000; }
    const dx = gx - P.x, dy = gy - P.y, dd = Math.hypot(dx, dy), sp = 50 * dt;
    if (dd > sp){ P.x += dx / dd * sp; P.y += dy / dd * sp; } P.state = dd < 2500 && T ? 'spot' : 'air';
    P.t += dt;
    // enemy AA within reach of the plane
    for (const e of S.ships){ if (e.side === u.side || !fighting(e)) continue; const r = Math.hypot(e.x - P.x, e.y - P.y); if (r > 9000) continue;
      const pk = e.s.aaRating * 0.00006 * dt * (1 - r / 9000) * (1 - e.dmg.fires.length * 0.05);
      if (S.rnd() < pk){ P.state = 'lost'; logE(S, u, `${u.name}'s spotter shot down by ${e.name}`, 'bad'); return; } }
    if (P.t > 3 * 3600){ P.state = 'lost'; logE(S, u, `${u.name}'s spotter runs out of fuel`); }
  }
}

// ---- gunnery ----
// a destroyer at speed weaves between salvos and is harder to hit than her size alone suggests
const weaving = T => clsOf(T) === 3 && T.v > 7 ? 0.6 : 1;
// At night the main guns need a target the ship can see for herself, or a radar good enough to lay them by
// The same holds by day for a target behind rain, except that a spotter plane that sees her can also direct the fire
const nightAim = (S, u, T, r) => { const k = u.seen[T.id]; return !S.night && !(k && k.rain) || !!(k && k.vis) || !S.night && !!(k && k.plane) || u.radarOK && r < u.radarBlind * (k && k.cut || 1); };
const spotting = (S, u, T) => u.planes.state === 'spot' && u.fcm.tgt === T.id && !inRain(S, T);
function gunDisp(u){ const y = u.G.year; return y < 1918 ? 0.01 : y < 1935 ? 0.008 : 0.0065; }
function fcRate(S, u, T, r){
  const kL = [0.12, 0.2, 0.26, 0.32][u.fcIdx] || 0.2, rf = Math.pow(Math.max(u.d.fc.rf, 9) / 20, 0.35);
  const sn = u.seen[T.id]; let vf = sn && sn.vis ? clamp(1.35 - r / visRange(S, u, T), 0.35, 1) : 0.35;
  if (sn && (sn.rad || S.set.sight && sn.onRadar) && u.radarRanging) vf = Math.max(vf, 0.85 + u.rAcc / 60);
  let pl = 1;
  if (S.set.aircraft === 'standard' && spotting(S, u, T)){ pl = 1 + u.planes.P.spot * 0.15; vf = Math.max(vf, 0.8); }
  if (S.set.aircraft === 'simple' && u.planes.n > 0) pl = 1 + u.planes.P.spot * 0.08;
  const k = kL * rf * vf * pl * u.crewK * (1 - u.dmg.fc * 0.6) * (1 + u.rAcc / 25) * (u.haze ? 1 - 0.6 * u.haze : 1); // haze: her own smoke across the line of sight
  return u.wx ? k * (1 - 0.35 * Math.min(1, u.wx.err / 0.05)) : k; // rolling and spray spoil spotting
}
const qCap = (S, u) => u.fort ? fortCap(S, u) : clamp(0.2 + 0.55 * u.acc / 100 - u.dmg.fc * 0.4 - (S.t - (u.underFire || -999) < 30 ? 0.08 : 0) - (u.haze ? 0.3 * u.haze : 0), 0.12, 0.85);
function canObserve(S, u, T){ const sn = u.seen[T.id]; if (!sn) return false; if (sn.vis) return true; if (sn.rad && u.radarRanging) return true; if (sn.plane || spotting(S, u, T)) return true; return false; }

function aimAndFire(S, u, dt){
  if (u.target) return;
  const F = u.fcm, T = F.tgt >= 0 ? S.ships[F.tgt] : null;
  if (S.set.rules >= R_WIND) u.haze = T && alive(T) ? ownSmoke(S, u, T) : 0;
  // continuous solution changes
  if (T && alive(T) && knows(u, T) && S.set.gunnery !== 'simple'){
    const stab = u.fcIdx >= 3 ? 0.35 : u.fcIdx >= 2 ? 0.6 : 1, pred = u.fcIdx >= 1 ? 0.7 : 1;
    F.q *= Math.exp(-dt * (0.22 * Math.max(0, Math.abs(u.turn) - 0.1) * stab + 0.15 * Math.max(0, Math.abs(T.turn) - 0.1) * pred + 0.35 * Math.abs(T.accel) + 0.12 * Math.abs(u.accel)));
    if (canObserve(S, u, T)) F.q += Math.max(0, qCap(S, u) * 0.6 - F.q) * 0.0012 * Math.pow(Math.max(u.d.fc.rf, 9) / 20, 0.35) * u.crewK * dt;
  } else if (T) F.q *= Math.exp(-dt * 0.01);
  // turrets train toward the target (or rest)
  const tr = (u.G.cal >= 15 ? 2.2 : 3) * dt;
  const rb = T && alive(T) ? n180(brgOf(u, T) - u.hdg) : null, r = T ? distOf(u, T) : 0;
  const fire = T && alive(T) && fighting(u) && !F.hold && !(S.night && stalking(S, u)) && knows(u, T) && !u.dmg.power && nightAim(S, u, T, r);
  if (u.two && S.set.supply === 'full' && !u.turrets.some(t => (u.shell === 'AP' ? t.ap : t.he) > 0) && u.turrets.some(t => t.ap + t.he > 0)){ u.shell = u.shell === 'AP' ? 'HE' : 'AP'; useShell(u); logE(S, u, `${u.name} has no ${u.shell === 'AP' ? 'high-explosive' : 'armor-piercing'} shells left and goes over to ${u.shell === 'AP' ? 'armor-piercing' : 'high-explosive'}`); }
  const fd = fire ? atRange(u.tab, T.fort ? upRange(u.tab, r, T.fort.z) : r) : null;
  const R4 = S.set.rules >= 4, gl = u.gl;
  for (const t of u.turrets){
    if (t.jamT > 0){ t.jamT -= dt * dcRate(S, u, 'turret') * (S.set.foreign === 'on' && u.foreignGun ? 0.6 : 1); if (t.jamT <= 0 && t.ok === 'jam'){ t.ok = 'ok'; logE(S, u, `${u.name}: turret ${t.i + 1} back in action`); } }
    if (t.load > 0 && (!R4 || t.elev > gl.lo - 0.3 && t.elev < gl.hi + 0.3)) t.load -= dt; // rules 4: loading waits for the barrel to come down
    const want = rb !== null && arcOK(t.arc, t.side, rb, t.cross) ? rb : restTrain(t);
    const held = t.ok === 'out' || t.ok === 'jam' && S.set.rules >= 6; if (t.ok === 'out' && t.outT === undefined) t.outT = S.t;
    if (!(t.ok === 'out' || held) && !u.dmg.power) t.train = n180(t.train + clamp(n180(want - t.train), -tr, tr));
    const we = fd ? fd.elev : 0; if (!R4){ if (!held) t.elev += clamp(we - t.elev, -5 * dt, 5 * dt); }
    else if (!u.dmg.power && t.ok === 'ok') t.elev += clamp((t.load > 0 ? clamp(we, gl.lo, gl.hi) : we) - t.elev, -gl.rate * dt, gl.rate * dt);
  }
  if (!fire || !fd){ return; }
  const ready = u.turrets.filter(t => t.ok === 'ok' && arcOK(t.arc, t.side, rb, t.cross) && Math.abs(n180(rb - t.train)) < 1.5 && t.load <= 0 && (!R4 || Math.abs(t.elev - fd.elev) < 0.25) && (S.set.supply === 'off' || t.ap + t.he > 0));
  const bearing = u.turrets.filter(t => t.ok === 'ok' && arcOK(t.arc, t.side, rb, t.cross) && (S.set.supply === 'off' || t.ap + t.he > 0));
  if (!ready.length) return;
  if (F.man){ if (!(F.trig > S.t) || u.small && S.t - (F.lastFire || -999) < u.small.gap) return; F.trig = 0; F.wait = 0; return fireSalvo2(S, u, T, ready, r, fd, false); }
  // ranging salvos wait to see the fall of the previous one; once on target, fire as fast as the guns load
  F.wait = (F.wait || 0) + dt;
  // doctrine: fire, watch the fall of shot, correct; go to rapid fire only while straddling
  const ranging = S.set.gunnery !== 'simple' ? (!F.onTarget && F.inAir > 0) : (S.t - (F.lastFire || -999) < (R4 ? SALVO_GAP : Math.max(20, 60 / u.s.rof)));
  if (ranging) return;
  if (S.set.gunnery !== 'simple' && S.t - (F.lastFire || -999) < (u.small ? u.small.gap : R4 ? SALVO_GAP : u.d.year < 1925 ? 40 : 30)) return;
  const pace = u.pace || (S.sc.pace || {})[u.side] || 0; if (pace && (u.pace || !u.small) && S.t - (F.lastFire || -999) < pace) return; // scenario: slow, deliberate fire in half salvos
  if (ready.length < bearing.length && F.wait < 4) return;
  F.wait = 0;
  fireSalvo2(S, u, T, ready, r, fd, S.set.gunnery !== 'simple' && !F.onTarget || pace > 0 && !u.small);
}
function dcRate(S, u, what){ const pri = u.dcPri || 'balanced'; return u.crewK * (pri === 'balanced' ? 1 : pri === what ? 1.6 : 0.7); }
// Whether a shell falling eR beyond (or short of) a ship's center and eD to the right of it, as seen along the line of fire, meets her.
// beta: her heading less the bearing of fire (radians); reach: stretch of water behind her that her height covers at this angle of fall.
function meetsShip(T, beta, eR, eD, reach){
  const c = Math.cos(beta), s = Math.sin(beta), x = eR * c + eD * s, z = eD * c - eR * s; let a = -reach / 2, b = reach / 2;
  for (const [p, d, h] of [[x, c, T.L / 2], [z, -s, T.B / 2]]){ if (Math.abs(d) < 1e-9){ if (Math.abs(p) >= h) return false; continue; }
    const u = (-h - p) / d, v = (h - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a >= b) return false; }
  return true;
}
function fireSalvo2(S, u, T, ready, r, fd, half){
  if (T.fort) return fireShore(S, u, T, ready, r, fd, half);
  const F = u.fcm, sid = ++S.salvoN, set = S.set, rof = u.s.rof * u.crewK * (1 - u.dmg.fires.length * 0.02);
  const hr = brgOf(u, T) * Math.PI / 180, tgtH = T.hdg * Math.PI / 180;
  const beta = (T.hdg - brgOf(u, T)) * Math.PI / 180; // target heading relative to the line of fire
  const H = T.s.freeboard + 4, along = T.L * Math.abs(Math.cos(beta)) + T.B * Math.abs(Math.sin(beta)), across = T.L * Math.abs(Math.sin(beta)) + T.B * Math.abs(Math.cos(beta));
  const fallT = Math.max(Math.tan(fd.fall * Math.PI / 180), 0.03);
  const disp = gunDisp(u), q = F.q, sea = u.wx ? u.wx.err : 0;
  // error of the whole salvo as a share of the range, in range and in line: the solution, plus the ship's rolling
  const mR0 = 0.01 + 0.06 * Math.pow(1 - q, 1.5), mD0 = 0.0008 + 0.006 * Math.pow(1 - q, 1.5), mR = sea ? Math.hypot(mR0, sea) : mR0, mD = sea ? Math.hypot(mD0, sea * 0.1) : mD0;
  const dw = windDrift(S, u, T, r, fd, hr), sR0 = r * Math.hypot(mR, disp), sD0 = r * Math.hypot(mD, disp * 0.3), sR = dw ? Math.hypot(sR0, dw[0]) : sR0, sD = dw ? Math.hypot(sD0, dw[1]) : sD0;
  const weave = weaving(T), pAnalytic = weave * erf((along + H / fallT) / 2 / (sR * Math.SQRT2)) * erf(across / 2 / (sD * Math.SQRT2));
  const pSimple = weave * clamp(0.012 + 0.2 * (u.acc / 100) * Math.pow(Math.max(0, 1 - r / u.tab.max), 1.3) * u.crewK * Math.pow(T.L / 190, 0.5) * (clsOf(T) === 3 ? 0.5 : 1) * (S.dark > 0 && !(u.radarOK && r < u.radarBlind) ? 1 - 0.5 * S.dark : 1), 0.0025, 0.4) / (1 + sea / 0.033);
  // where the fire-control predicts the target will be at impact
  const px = T.x + T.v * Math.sin(tgtH) * fd.tof, py = T.y + T.v * Math.cos(tgtH) * fd.tof;
  let gR = gauss(S) * r * mR, gD = gauss(S) * r * mD; if (dw){ gR += dw[0]; gD += dw[1]; } // the whole salvo is blown the same way
  let n = 0;
  for (const t of ready){
    let type = u.shell;
    if (set.supply === 'full'){ if (type === 'AP' && t.ap <= 0) type = 'HE'; if (type === 'HE' && t.he <= 0) type = 'AP'; }
    const ng = half ? Math.ceil(t.n / 2) : t.n;
    for (let g = 0; g < ng; g++){
      if (set.supply !== 'off'){ if (set.supply === 'full'){ if (type === 'AP') t.ap--; else t.he--; } else t.ap--; if (t.ap + t.he < 0){ t.ap = 0; break; } }
      let ix, iy, hit = null;
      if (set.gunnery === 'full' || set.gunnery === 'standard' && set.rules >= 3){
        // one aiming error for the whole salvo plus each gun's own scatter, so a badly ranged salvo falls all over or all short
        let eR = gR + gauss(S) * r * disp, eD = gD + gauss(S) * r * disp * 0.3;
        if (set.gunnery === 'standard'){
          // standard: a shell inside the target's danger space hits; over many salvos this gives the same chance as pAnalytic
          const zone = (along + H / fallT) / 2;
          if (set.rules >= 5 ? meetsShip(T, beta, eR, eD, H / fallT) : Math.abs(eR) < zone && Math.abs(eD) < across / 2){ if (weave === 1 || S.rnd() < weave) hit = {pre:true}; else eR = (eR < 0 ? -1 : 1) * zone * 1.2; }
          if (hit) eR = eD = 0;
        }
        ix = px + Math.sin(hr) * eR + Math.cos(hr) * eD; iy = py + Math.cos(hr) * eR - Math.sin(hr) * eD;
      } else {
        const p = set.gunnery === 'simple' ? pSimple : pAnalytic;
        if (S.rnd() < p) hit = {pre:true};
        const eR = (S.rnd() - 0.5) * 2 * Math.max(sR, 60) * 1.4, eD = (S.rnd() - 0.5) * 2 * Math.max(sD, 25);
        ix = px + Math.sin(hr) * (hit ? 0 : eR + Math.sign(eR || 1) * (along + H / fallT) * 0.6) + Math.cos(hr) * (hit ? 0 : eD);
        iy = py + Math.cos(hr) * (hit ? 0 : eR + Math.sign(eR || 1) * (along + H / fallT) * 0.6) - Math.sin(hr) * (hit ? 0 : eD);
      }
      const [fx, fy] = toWorld(u, t.xl, t.zl);
      S.shells.push({from:u.id, tgt:T.id, x0:fx, y0:fy, x1:ix, y1:iy, t0:S.t, tof:fd.tof, apex:fd.apex, fall:fd.fall, v:fd.v, sh:u.sh, type, hit, sid, main:true, r});
      n++;
    }
    t.load = (set.rules >= 4 ? u.gl.load / u.crewK / (1 - u.dmg.fires.length * 0.02) : 60 / rof) * (half ? 0.6 : 1) * (u.wx && t.arc === 'fwd' && !t.sf ? 1 + u.wx.wet : 1); t.firing = S.t; // the lowest forward turret takes the sea
    S.fx.push({k:'fire', id:u.id, t:t.i});
    if (u.planes.list){ const P = u.planes, q = P.list.find(q => q.tu === t.i && q.st === 'ok') || (P.state === 'prep' && P.catTurret === t.i ? P.cur : null); if (q){ losePlane(S, u, q, false, 9, 0); const more = S.set.rules >= R_PLANES2 ? P.list.filter(q => q.tu === t.i && q.st === 'ok') : []; more.forEach(q => losePlane(S, u, q, false, 9, 0)); P.auto = false; logE(S, u, `${u.name}: turret ${t.i + 1}'s blast wrecks the floatplane${more.length ? 's' : ''} on its roof`, 'bad'); } }
    else if (u.planes.catTurret === t.i && (u.planes.state === 'deck' || u.planes.state === 'prep')){ u.planes.state = 'lost'; u.planes.n = 0; u.planes.wreckT = S.t; logE(S, u, `${u.name}: turret ${t.i + 1}'s blast wrecks the floatplane on its roof`, 'bad'); }
  }
  if (!n) return;
  F.inAir++; F.salvo = sid; F.lastFire = S.t; u.firedT = S.t; u.st.fired += n;
  S.salvos = S.salvos || {}; S.salvos[sid] = {from:u.id, tgt:T.id, n, landed:0, hits:0, over:0, short:0, main:true};
}
function gauss(S){ let a = S.rnd(); if (a < 1e-9) a = 1e-9; return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * S.rnd()); }
function secondaries(S, u, dt){
  if (!u.secGuns || !fighting(u) || u.dmg.power || u.target || S.sc.mainOnly) return; // mainOnly: a shoot with the main guns alone
  const C = u.sec; if (C.load > 0){ C.load -= dt; return; }
  if (u.fcm.hold && S.set.rules >= 2) return; // Cease fire is for all her guns
  if (S.set.supply !== 'off' && C.ammo <= 0) return;
  let T = C.tgt >= 0 && C.lock ? S.ships[C.tgt] : null;
  if (!T || !alive(T) || !knows(u, T) || T.fort){ T = null; let bd = 1e12, light = false; // light cruisers and destroyers in range come first
    for (const e of S.ships){ if (e.side === u.side || !alive(e) || !knows(u, e) || e.fort) continue; const r = distOf(u, e), li = clsOf(e) >= 2; if (r < u.secTab.max && (li && !light || li === light && r < bd)){ bd = r; T = e; light = li; } } }
  if (!T) return; const r = distOf(u, T); if (r > u.secTab.max * 0.92) return;
  { const k = u.seen[T.id]; if (k && k.rain && !(u.radarOK && u.radarRanging)) return; } // hidden by rain, and no radar to range on her
  const fd = atRange(u.secTab, r); if (!fd) return;
  const dry = u.wx && u.SEC.kind === 'casemate' ? casemates(u.wx, n180(brgOf(u, T) - u.hdg) >= 0 ? 1 : -1) : 1, sea = u.wx ? u.wx.err : 0;
  const guns = Math.max(dry < 1 ? 0 : 1, Math.round(u.secGuns * 0.5 * C.ok * (1 - Math.min(0.6, u.dmg.fires.length * 0.08)) * dry));
  const rof = (u.SEC.cal >= 6 ? 5 : u.SEC.cal >= 5 ? 10 : 12) * u.crewK;
  if (!guns){ C.load = 10; return; } // every casemate on that side is washed out
  const q = Math.min(0.35, 0.12 + u.fcIdx * 0.05) * (u.fcm.tgt === T.id ? 1.4 : 1);
  const beta = (T.hdg - brgOf(u, T)) * Math.PI / 180, H = T.s.freeboard + 4, along = T.L * Math.abs(Math.cos(beta)) + T.B * Math.abs(Math.sin(beta)), across = T.L * Math.abs(Math.sin(beta)) + T.B * Math.abs(Math.cos(beta));
  const mR0 = 0.01 + 0.06 * Math.pow(1 - q, 1.5), mD0 = 0.001 + 0.006 * Math.pow(1 - q, 1.5);
  const sR = r * Math.hypot(sea ? Math.hypot(mR0, sea) : mR0, 0.007), sD = r * Math.hypot(sea ? Math.hypot(mD0, sea * 0.1) : mD0, 0.002);
  const p = weaving(T) * (S.set.gunnery === 'simple' ? clamp(0.02 * Math.pow(Math.max(0, 1 - r / u.secTab.max), 1.2) * u.crewK, 0.002, 0.2) / (1 + sea / 0.033) : erf((along + H / Math.max(Math.tan(fd.fall * Math.PI / 180), 0.03)) / 2 / (sR * Math.SQRT2)) * erf(across / 2 / (sD * Math.SQRT2)));
  const hr = brgOf(u, T) * Math.PI / 180, sid = ++S.salvoN;
  for (let g = 0; g < guns; g++){
    let hit, eR, eD;
    if (S.set.rules >= 7 && S.set.gunnery !== 'simple'){ eR = gauss(S) * sR; eD = gauss(S) * sD; hit = meetsShip(T, beta, eR, eD, H / Math.max(Math.tan(fd.fall * Math.PI / 180), 0.03)) && S.rnd() < weaving(T) ? {pre:true} : null; if (hit) eR = eD = 0; }
    else { hit = S.rnd() < p ? {pre:true} : null; eR = hit ? 0 : (S.rnd() - 0.5) * sR * 3; eD = hit ? 0 : (S.rnd() - 0.5) * sD * 3; }
    const px = T.x + T.v * Math.sin(T.hdg * Math.PI / 180) * fd.tof, py = T.y + T.v * Math.cos(T.hdg * Math.PI / 180) * fd.tof;
    const sd = n180(brgOf(u, T) - u.hdg) >= 0 ? 1 : -1, [fx, fy] = toWorld(u, (S.rnd() - 0.5) * u.L * 0.4, sd * u.B * 0.45);
    S.shells.push({from:u.id, tgt:T.id, x0:fx, y0:fy, x1:px + Math.sin(hr) * eR + Math.cos(hr) * eD, y1:py + Math.cos(hr) * eR - Math.sin(hr) * eD, t0:S.t, tof:fd.tof, apex:fd.apex, fall:fd.fall, v:fd.v, sh:u.secSh, type:'HE', hit, sid, main:false, r});
  }
  if (S.set.supply !== 'off') C.ammo -= guns;
  C.load = 60 / rof; u.st.secFired += guns; u.firedT = S.t;
  S.fx.push({k:'secFire', id:u.id, side:n180(brgOf(u, T) - u.hdg) >= 0 ? 1 : -1});
}

// ---- torpedoes ----
const tubesLeft = u => u.torp ? u.torp.tubes ? u.torp.left : u.torp.c + u.torp.p + u.torp.s : 0;
const leaderOf = (S, u) => { let L = u; while (L.follow && L.leader !== null) L = S.ships[L.leader]; return L; };
// a destroyer attacking at night keeps her guns silent, going in and coming out, so that the flashes don't give her away
const stalking = (S, u) => { if (!u.torp || clsOf(u) !== 3) return false; const L = leaderOf(S, u); return !!L.torp && (!!L.torp.state || L.torp.from < 1e9 && L.discretion && S.t < 60 + L.torp.from) && (L.torp.state === 'away' || tubesLeft(u) > 0); };
// Course and running distance for a torpedo at v (m/s) to meet a target holding course h (deg) at speed w (m/s)
function meet(x, y, T, h, w, v){
  const a = h * Math.PI / 180, vx = w * Math.sin(a), vy = w * Math.cos(a), dx = T.x - x, dy = T.y - y, A = vx * vx + vy * vy - v * v, B = 2 * (dx * vx + dy * vy), C = dx * dx + dy * dy, D = B * B - 4 * A * C;
  if (D < 0 || Math.abs(A) < 1e-6) return null;
  const q = [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].filter(t => t > 0); if (!q.length) return null;
  const t = Math.min(...q); return {t, run:v * t, brg:n360(Math.atan2(dx + vx * t, dy + vy * t) * 180 / Math.PI)};
}
// The fastest setting that reaches the target with `share` of its range or less, and whether the tubes bear
function torpSolution(u, T, share){
  for (const [kn, rng] of u.torp.T.set){ const m = meet(u.x, u.y, T, T.hdg, T.v, kn * KN); if (m && m.run <= rng * share){ const rel = n180(m.brg - u.hdg), side = rel >= 0 ? 's' : 'p'; if (u.torp.tubes) return Object.assign(m, {kn, rng, rel, side, bears:u.torp.tubes.some(t => t.load < 1e8 && Math.abs(n180(rel - t.a)) <= t.arc), n:Math.min(u.torp.left, tubesOn(u, rel).length)}); return Object.assign(m, {kn, rng, rel, side, bears:Math.abs(rel) > 35 && Math.abs(rel) < 145, n:u.torp.c || u.torp[side]}); } }
  return null;
}
// Error in the estimate of the target's course (deg) and speed (kn): plotting by radar, by eye at night, by eye in daylight
const torpErr = (S, u) => u.radarRanging && u.radarOK ? [3, 1] : S.night ? [14, 6] : u.d.year < 1920 ? [8, 2.5] : [6, 2];
function fireTorps(S, u, T, share){
  const q = torpSolution(u, T, share); if (!q || !q.bears || !q.n || !fighting(u)) return false;
  const W = u.torp, n = Math.min(W.salvo, q.n), [ec, ev] = torpErr(S, u);
  const m = meet(u.x, u.y, T, T.hdg + gauss(S) * ec, Math.max(0, T.v + gauss(S) * ev * KN), q.kn * KN) || q;
  // no captain fires across a friend: on her present course, on the course she is ordered to, and on her leader's, each friend must stay clear of the whole spread
  { const hd = m.brg * Math.PI / 180, tv = q.kn * KN, sx = tv * Math.sin(hd), sy = tv * Math.cos(hd);
    for (const e of S.ships){ if (e === u || e.side !== u.side || !alive(e)) continue; const L = leaderOf(S, e), rx = u.x - e.x, ry = u.y - e.y;
      for (const c of [e.hdg, e.ordC, L.hdg, L.ordC]){ const a = c * Math.PI / 180, vx = sx - e.v * Math.sin(a), vy = sy - e.v * Math.cos(a), t = clamp(-(rx * vx + ry * vy) / (vx * vx + vy * vy || 1), 0, q.rng / tv);
        if (t > 0 && Math.hypot(rx + vx * t, ry + vy * t) < Math.min(1500, 250 + tv * t * 0.08)) return false; } } }
  // ships of one division attacking within two minutes count as one attack for the enemy's lookouts
  let A = W.tubes ? null : S.attacks.find(a => a.div === u.div && a.side === u.side && S.t - a.t < 120);
  if (!A){ A = {id:S.attacks.length, div:u.div, side:u.side, t:S.t, seen:false}; S.attacks.push(A); }
  for (let i = 0; i < n; i++){ const c = m.brg + (i - (n - 1) / 2) * 1.2 + gauss(S) * 0.7, h = c * Math.PI / 180, end = W.tubes && Math.abs(Math.cos(tubesOn(u, q.rel)[i].a * Math.PI / 180)) > 0.99 ? (Math.abs(q.rel) < 90 ? 1 : -1) : 0, [x, y] = toWorld(u, end ? end * u.L * 0.52 : (W.x || 0) * u.L, end ? 0 : (q.side === 's' ? 1 : -1) * u.B * 0.6);
    S.torps.push({id:S.torpN++, atk:A.id, from:u.id, side:u.side, x, y, x0:x, y0:y, h, v:q.kn * KN, run:0, max:q.rng, W:W.T}); }
  if (W.tubes){ W.left -= n; tubesOn(u, q.rel).slice(0, n).forEach(t => { t.load = W.once ? 1e9 : TUBE_LOAD; }); W.t0 = S.t; } else if (W.c) W.c -= n; else W[q.side] -= n;
  u.st.torpFired += n;
  if (u.side === S.player) logE(S, u, `${u.name} fires ${n === 1 ? 'a torpedo' : n + ' torpedoes'} at ${T.name}, ${(distOf(u, T) / 1000).toFixed(1)} km`);
  // a battleship's tubes give nothing away when they fire: lookouts see only the tracks, and only when they are close
  if (W.tubes){ const seenDiv = {};
    for (const e of S.ships){ if (e.side === u.side || !fighting(e) || seenDiv[e.div] || distOf(u, e) > 16000) continue; seenDiv[e.div] = 1;
      const p = S.rnd() < (S.night ? 0.2 : 0.7), near = 1500 + S.rnd() * 1500, me = meet(u.x, u.y, e, e.hdg, e.v, q.kn * KN); if (p && me && me.run < q.rng) S.warns.push({t:S.t + Math.max(10, (me.run - near) / (q.kn * KN)), atk:A.id, div:e.div, side:e.side}); }
    return true; }
  // the enemy's lookouts: each threatened division may see the attack, after a delay
  const lit = S.night && S.ships.some(e => e.side !== u.side && alive(e) && e.seen[u.id] && e.seen[u.id].vis);
  if (!A.rolled){ A.rolled = true; const p = !S.night ? 0.85 : lit ? 0.6 : S.t - (u.underFire || -999) < 60 ? 0.4 : 0.25, seenDiv = {};
    for (const e of S.ships){ if (e.side === u.side || !fighting(e) || seenDiv[e.div] || distOf(u, e) > 16000) continue; seenDiv[e.div] = 1;
      if (S.rnd() < p) S.warns.push({t:S.t + (lit ? 30 + S.rnd() * 90 : (S.night ? 60 : 30) + S.rnd() * 240), atk:A.id, div:e.div, side:e.side}); } }
  return true;
}
// nearest distance (m) at which any torpedo of an attack will pass a ship that holds course h
function torpMiss(S, atk, e, h){
  let best = 1e9; const a = h * Math.PI / 180, ex = e.v * Math.sin(a), ey = e.v * Math.cos(a);
  for (const q of S.torps){ if (q.atk !== atk) continue; const rx = q.x - e.x, ry = q.y - e.y, vx = q.v * Math.sin(q.h) - ex, vy = q.v * Math.cos(q.h) - ey, t = clamp(-(rx * vx + ry * vy) / (vx * vx + vy * vy || 1), 0, (q.max - q.run) / q.v); best = Math.min(best, Math.hypot(rx + vx * t, ry + vy * t)); }
  return best;
}
function torpWarn(S, w){
  const list = S.ships.filter(e => e.div === w.div && e.side === w.side && fighting(e)), tk = S.torps.filter(q => q.atk === w.atk); if (!list.length || !tk.length) return;
  const L = list[0], A = S.attacks[w.atk], near = tk.reduce((b, q) => Math.hypot(q.x - L.x, q.y - L.y) < Math.hypot(b.x - L.x, b.y - L.y) ? q : b), brg = Math.round(brgOf(L, near)) % 360;
  const threat = Math.min(...list.map(e => torpMiss(S, w.atk, e, e.hdg))) < 500;
  A.seen = true;
  if (!threat) return; // the tracks are seen to be passing clear
  const auto = L.discretion || L.side !== S.player, turn = 45 + 45 * S.rnd(), th = near.h * 180 / Math.PI, sg = n180(th - L.hdg) >= 0 ? 1 : -1, lim = Math.abs(n180(th - L.hdg));
  logE(S, L, `Torpedoes reported from ${L.name}, bearing ${String(brg).padStart(3, '0')}°${auto ? `: ${list.length > 1 ? 'the division turns' : 'she turns'} away` : ''}`, 'bad');
  if (auto) for (const e of list) e.evade = {c:n360(e.hdg + sg * Math.min(turn, lim)), until:S.t + 480, atk:w.atk, v:e.ordV, back:e.ordC};
  if (L.side === S.player) S.alert = {n:(S.alert ? S.alert.n : 0) + 1, t:S.t, brg, km:Math.hypot(near.x - L.x, near.y - L.y) / 1000, name:L.name, id:L.id, atk:w.atk, auto, many:list.length > 1};
}
const TORP_PROT = u => clsOf(u) ? 1.3 : (u.d.buildYear || u.d.year) >= 1936 ? 0.75 : u.d.hull.bulge > 0 || u.d.year >= 1910 ? 1 : 1.3;
function torpHit(S, T, q, xl, zl){
  const u = q.air !== undefined ? S.raids[q.air] : S.ships[q.from], D = T.dmg, own = u.side === T.side;
  S.fx.push({k:'splash', x:q.x, y:q.y, kg:q.W.kg * 4, main:true, torp:true});
  if (S.rnd() > q.W.ok || q.air !== undefined && q.run < 250){ logE(S, T, `A torpedo strikes ${T.name} but does not explode`); return; }
  S.fx.push({k:'hit', id:T.id, xl, zl, h:1, pen:true, kg:1500, main:true, torp:true});
  u.st.torpHits++; T.st.torpRecv++; T.underFire = S.t;
  if (S.set.rules >= R_TORP){ torpWound(S, T, u, own, q, xl, zl); return; }
  const f = 0.5 - xl / T.L, res = [], c = clsOf(T), k = Math.pow(q.W.kg / 375, 0.7);
  if (c >= 2 && S.rnd() < (c === 3 ? 0.7 : 0.35)) startSinking(S, T, 'torpedoed', 60 + S.rnd() * 180);
  else {
    if (c >= 2){ D.engine = Math.min(D.engine, c === 3 ? 0.05 : 0.35); res.push('crippled'); }
    const w = 1800 * k * TORP_PROT(T) * (0.6 + 0.9 * S.rnd());
    if (S.set.damage === 'simple'){ const sec = f < 0.33 ? 0 : f > 0.67 ? 2 : 1; D.hp[sec] -= D.hp0 * w / (D.floodMax * 1.1); if (D.hp[0] + D.hp[1] + D.hp[2] <= 0 || D.hp[1] <= -D.hp0 * 0.05) startSinking(S, T, 'torpedoed', 240); }
    else {
      const ci = clamp(Math.floor((0.5 + xl / T.L) * 10), 0, 9), sd = zl >= 0 ? 's' : 'p';
      if (D.comps) for (const [o, sh] of [[0, 0.5], [-1, 0.25], [1, 0.25]]){ const m = D.comps[clamp(ci + o, 0, 9)]; m[sd] = Math.min(m.cap, m[sd] + w * 0.6 * sh); } else D.flood += w * 0.6;
      D.holes.push({rate:w * 0.4 / 15, comp:ci, sd}); res.push('heavy flooding');
      const sec = f < 0.33 ? 0 : f > 0.67 ? 2 : 1; D.hp[sec] -= D.hp0 * 0.05 * k;
      if (S.rnd() < 0.3){ D.engine = Math.max(0.15, D.engine - 0.1 - 0.25 * S.rnd()); res.push('machinery damaged'); }
      if (f > 0.85 && D.rudder === 'ok' && S.rnd() < 0.25){ D.rudder = 'jam'; D.rudJam = (S.rnd() - 0.5) * 40; jamRudder(S, T, 'torp'); res.push('rudder jammed'); }
    }
  }
  logE(S, own ? T : u, `${own ? 'Friendly torpedo' : 'Torpedo'} hits ${T.name}${T.sinking ? '' : ` (${res.join(', ')})`}`, 'boom');
}
// ---- what a torpedo does (R_TORP) ----
// Fitted to the capital ships torpedoed in both wars: one hit cripples about one in three and almost never sinks; two or three sink an older
// ship; Prince of Wales went down after four, Yamato after about ten. All numbers here are game values. Sources: claude/torpedo-damage.md
const TW = {
  water:3300,                                  // tons let in by a 375 kg charge on a battleship of 1910 to 1935, on average
  small:0.95,                                  // cruisers and destroyers: times the old amount
  fuso:{water:0.6, hold:0.5},                 // rules 19, the rebuilt Fusō and Yamashiro: times the water, and chance that the side holds. Fitted to the wrecks: at least six hits on Fusō, five on Yamashiro
  hold:{new:0.5, bulge:0.3, kgv:0.15, held:0.35}, // chance that the side protection holds amidships (hers failed on Prince of Wales), and the share of the water that still comes in
  now:0.45, across:0.2,                        // share that comes in at once, and share that spreads to the far side
  belt:0.35,                                   // chance that a light torpedo (under 200 kg) runs shallow and spends itself on a modern belt
  open:0.75,                                   // share of the water that lies open to the sea, where pumps can't reach it
  leak:[0.5, 0.03],                            // above this share of what she can take, bulkheads give way: share of floodMax a minute at the limit
  power:[0.2, 0.12, 240, 900], shaft:0.35, engine:0.45,
  gm:[2.6, 0.6], heel:22, lop:0.85            // stability used once torpedoed: at most this (m), less this share when full; angle she rolls over at; loss of reserve when the water lies on one side
};
// Their bulges are counted in the beam (hull.bulge is 0), so without this the rule takes them for unprotected ships of 1915
const fusoRebuilt = (S, T) => S.set.rules >= R_FUSO && /^(fuso|yamashiro)$/.test((T.d.meta || {}).template) && T.d.year >= 1935;
function torpWound(S, T, u, own, q, xl, zl){
  const D = T.dmg, f = 0.5 - xl / T.L, c = clsOf(T), sd = zl >= 0 ? 's' : 'p', res = [], yr = T.d.buildYear || T.d.year, mod = yr >= 1936, k = Math.pow(q.W.kg / 375, 0.7), r = [S.rnd(), S.rnd(), S.rnd(), S.rnd(), S.rnd(), S.rnd(), S.rnd(), S.rnd()];
  const kgv = /^(kgv|pow)$/.test((T.d.meta || {}).template), fus = fusoRebuilt(S, T), n = D.torpN = (D.torpN || 0) + 1, sec = f < 0.33 ? 0 : f > 0.67 ? 2 : 1, mid = f > 0.24 && f < 0.76, norm = T.s.normal / LT;
  if (c >= 2 && r[0] < (c === 3 ? 0.7 : 0.35)){ startSinking(S, T, 'torpedoed', 60 + r[1] * 180); logE(S, own ? T : u, `${own ? 'Friendly torpedo' : 'Torpedo'} hits ${T.name}`, 'boom'); return; }
  if (c >= 2){ D.engine = Math.min(D.engine, c === 3 ? 0.05 : 0.35); res.push('crippled'); }
  // a bigger ship has bigger compartments, but less than in proportion
  let w = c ? 1800 * k * TORP_PROT(T) * TW.small * (0.6 + 0.9 * r[1]) : TW.water * k * Math.pow(norm / 30000, 0.15) * (kgv ? 0.95 : mod ? 0.8 : fus ? TW.fuso.water : T.d.hull.bulge > 0 ? 0.9 : 1) * (0.55 + 0.9 * r[1]);
  const belt = !c && mod && q.W.kg < 200 && mid && r[2] < TW.belt, held = !belt && !c && mid && r[2] < (mod ? (kgv ? TW.hold.kgv : TW.hold.new) : fus ? TW.fuso.hold : T.d.hull.bulge > 0 ? TW.hold.bulge : 0) * Math.min(1, 280 / q.W.kg);
  if (belt){ w *= 0.04; res.push('spent on her belt'); } else if (held){ w *= TW.hold.held; res.push('her side protection holds'); } else res.push('heavy flooding');
  const hard = !belt && !held;
  // the old reserve of buoyancy stays; what changes is how much comes in and how little goes out again
  if (S.set.damage === 'simple'){ D.hp[sec] -= D.hp0 * w * (mod ? 1.5 : 1.15) / D.floodMax; if (n > 1 && D.hp[0] + D.hp[1] + D.hp[2] <= 0 || n > 1 && D.hp[1] <= -D.hp0 * 0.25) startSinking(S, T, 'torpedoed', 240 + r[3] * 600); }
  else {
    const ci = clamp(Math.floor((0.5 + xl / T.L) * 10), 0, 9), key = sd === 's' ? 'ts' : 'tp';
    D.tw = D.tw || {p:0, s:0}; D.tw[sd] += w * TW.now * TW.open;
    if (D.comps) for (const [o, sh] of [[0, 0.5], [-1, 0.25], [1, 0.25]]){ const m = D.comps[clamp(ci + o, 0, 9)], a = w * TW.now * sh, far = hard ? TW.across : 0, os = sd === 's' ? 'p' : 's', ok = os === 's' ? 'ts' : 'tp'; for (const [x, y, z] of [[sd, key, 1 - far], [os, ok, far]]){ m[x] = Math.min(m.cap, m[x] + a * z); m[y] = Math.min(m.cap, (m[y] || 0) + a * z * TW.open); } } else D.flood += w * TW.now;
    D.holes.push({rate:w * (1 - TW.now) / 15, comp:ci, sd, torp:true}); D.hp[sec] -= D.hp0 * 0.05 * k;
    if (hard && r[3] < (f > 0.72 ? TW.shaft : TW.engine)){ const shaft = f > 0.72; D.engine = Math.max(0.15, D.engine - (shaft ? 0.25 : 0.12) - 0.2 * r[4]); res.push(shaft ? 'a shaft wrecked' : 'engine rooms flooding'); if (shaft && D.comps) for (const i of [2, 3]){ const m = D.comps[i]; m[sd] = Math.min(m.cap, m[sd] + w * 0.1); } }
    if (hard && r[5] < TW.power[0] + TW.power[1] * (n - 1)){ D.power = Math.max(D.power, TW.power[2] + (TW.power[3] - TW.power[2]) * r[6]); res.push('power lost'); }
    if (f > 0.85 && D.rudder === 'ok' && r[7] < (q.air !== undefined ? AIR_RUDDER : 0.25)){ D.rudder = 'jam'; D.rudJam = (S.rnd() - 0.5) * 40; jamRudder(S, T, q.air !== undefined ? 'air' : 'torp'); res.push('rudder jammed'); }
  }
  logE(S, own ? T : u, `${own ? 'Friendly torpedo' : 'Torpedo'} hits ${T.name}${T.sinking ? '' : ` (${res.join(', ')})`}`, 'boom');
}
// Water open to the sea can't be pumped out, and above a certain amount the bulkheads round it give way one after another.
function torpFlood(S, u, dt, dcW){
  const D = u.dmg, q = D.flood / D.floodMax, a = clamp((q - TW.leak[0]) / (1 - TW.leak[0]), 0, 1), add = a > 0 ? D.floodMax * TW.leak[1] * (0.15 + a) * (1.6 - 0.6 * Math.min(1.5, dcW)) * dt / 60 : 0;
  if (D.comps){
    for (const c of D.comps){ if (c.ts) c.s = Math.max(c.s, c.ts); if (c.tp) c.p = Math.max(c.p, c.tp); }
    if (add) for (const c of D.comps) for (const [sd, key] of [['s', 'ts'], ['p', 'tp']]) if (c[key]){ const t = D.tw.s + D.tw.p, b = Math.min(c.cap - c[key], add * D.tw[sd] / t / D.comps.filter(x => x[key]).length); if (b > 0){ c[key] += b; c[sd] = Math.max(c[sd], c[key]); } }
  } else {
    const t = D.tw.s + D.tw.p; if (add){ D.tw.s += add * D.tw.s / t; D.tw.p += add * D.tw.p / t; }
    D.flood = Math.max(D.flood + add, Math.min(D.floodMax, D.tw.s + D.tw.p));
    // Standard has no compartments: water lying on one side leaves her less to spare, and she rolls over instead of settling
    const lop = Math.abs(D.tw.s - D.tw.p) / Math.max(t, 1) * clamp(t / D.floodMax, 0, 1), lim = 1 - TW.lop * lop;
    if (D.flood >= D.floodMax * lim){ const cap = lop > 0.25; if (cap) logE(S, u, `${u.name} capsizes`, 'bad'); startSinking(S, u, cap ? 'capsized' : 'flooding', cap ? 120 : 240 + S.rnd() * 240); return true; }
  }
  return false;
}
function torpTick(S, dt){
  for (const w of S.warns) if (!w.done && S.t >= w.t){ w.done = true; torpWarn(S, w); }
  if (!S.torps.length) return;
  const keep = [];
  for (const q of S.torps){
    const px = q.x, py = q.y, sn = Math.sin(q.h), cs = Math.cos(q.h); q.x += q.v * sn * dt; q.y += q.v * cs * dt; q.run += q.v * dt;
    let gone = q.run >= q.max;
    // the whole path covered in the step is tested, since a fast torpedo can otherwise jump a destroyer's narrow hull
    for (const e of S.ships){ if (gone) break; if (!alive(e) || e.id === q.from && q.run < 2500 || Math.abs(e.x - q.x) > 200 || Math.abs(e.y - q.y) > 200) continue;
      const h = e.hdg * Math.PI / 180, b = {x:e.x - e.v * Math.sin(h) * dt, y:e.y - e.v * Math.cos(h) * dt, hdg:e.hdg}, p0 = toLocal(b, px, py), p1 = toLocal(e, q.x, q.y);
      for (let k = 1; k <= 8; k++){ const g = k / 8, xl = p0[0] + (p1[0] - p0[0]) * g, zl = p0[1] + (p1[1] - p0[1]) * g; if (Math.abs(xl) < e.L / 2 && Math.abs(zl) < halfWAt(clamp(0.5 - xl / e.L, 0, 1), e.d.hull) + e.d.hull.bulge / 2){ torpHit(S, e, q, xl, zl); gone = true; break; } } }
    if (!gone) keep.push(q);
  }
  S.torps = keep;
}
// Captains with torpedoes. Destroyers run in ahead of the target's beam, turn to bring the tubes to bear, fire, and leave
// behind smoke; cruisers fire when a good chance offers. Followers fire as each comes round behind her leader.
// which way to swing when leaving without having fired: away from the side the enemy is on
const jinkOf = (S, u) => { if (S.set.rules < 3) return 1; const T = S.ships[u.torp.tgt] || mainEnemy(S, u); return T && n180(brgOf(u, T) - u.hdg) >= 0 ? -1 : 1; };
const TUBE_WAIT = 240, TUBE_SHARE = 0.75, TUBE_LIST = 8; // seconds between a captain's shots; share of the torpedo's range he will use; list (degrees) that stops the tubes
function tubeAI(S, u){
  const W = u.torp; for (const t of W.tubes) if (t.load > 0) t.load -= 4 * SIM_DT;
  if (W.hold || !W.left || !fighting(u) || S.t - W.t0 < TUBE_WAIT || Math.abs(u.dmg.list) > TUBE_LIST) return;
  // her gun target first, then the nearest big ship she knows of
  const c = S.ships[u.fcm.tgt], pick = [c, ...S.ships.filter(e => e !== c).sort((a, b) => distOf(u, a) - distOf(u, b))].filter(e => e && e.side !== u.side && clsOf(e) <= 1 && !e.target && fighting(e) && knows(u, e));
  for (const T of pick){ const q = torpSolution(u, T, TUBE_SHARE); if (q && q.bears && q.n && fireTorps(S, u, T, TUBE_SHARE)) return; }
}
function torpAI(S, u){
  if (u.torp.tubes) return tubeAI(S, u);
  // a crippled destroyer drops out: the next astern passes her and, if she was leading, takes over the attack
  if (u.small && u.follow && u.leader !== null && fighting(u)){ const L = S.ships[u.leader]; if (L.small && alive(L) && L.dmg.engine < 0.6){
    if (L.follow && L.leader !== null) u.leader = L.leader;
    else { u.follow = false; u.rank = 0; u.discretion = L.discretion; u.aiT = 0; if (L.torp){ Object.assign(u.torp, {state:L.torp.state, t0:L.torp.t0, t1:L.torp.t1, sgn:L.torp.sgn, jink:L.torp.jink, tgt:L.torp.tgt, from:L.torp.from}); L.torp.state = 'away'; L.torp.t0 = S.t; L.torp.jink = jinkOf(S, L); L.smoke = true; } logE(S, u, `${L.name} drops out of line; ${u.name} takes the lead`); } } }
  const W = u.torp; if (!W || !fighting(u) || u.follow || u.evade || !u.discretion && u.side === S.player) return;
  const div = S.ships.filter(x => x === u || x.div === u.div && x.follow && fighting(x) && leaderOf(S, x) === u), left = div.reduce((a, x) => a + tubesLeft(x), 0);
  if (clsOf(u) !== 3){ const T = mainEnemy(S, u); if (T && clsOf(T) <= 1 && knows(u, T) && tubesLeft(u) && S.t - W.t0 > 180){ const q = torpSolution(u, T, 0.72); if (q && q.bears && q.n && fireTorps(S, u, T, 0.72)) W.t0 = S.t; } return; }
  let T = S.ships[W.tgt]; if (!T || !fighting(T) || !knows(u, T) && S.t - ((u.lastSeen[T.id] || {}).t ?? -999) > 240) T = mainEnemy(S, u);
  if (W.state === 'away'){ if (S.t - W.t0 > (S.night && T && distOf(u, T) < 13000 ? 900 : 300)){ W.state = ''; div.forEach(x => { x.smoke = false; }); u.aiT = 0; W.from = S.night ? 1e9 : S.t + 60; /* at night, one pass unless the player orders another */ } else if (T){ u.ordC = n360(brgOf(T, u) + W.jink * 20); u.ordV = 40; } return; }
  if (!T || clsOf(T) > 1 || !left){ if (W.state){ W.state = ''; u.aiT = 0; } return; }
  const r = distOf(u, T);
  if (!W.state){ if (S.t < W.from || r > (S.night ? 14000 : 18000)) return; W.state = 'run'; W.t0 = S.t; W.tgt = T.id; }
  const bow = n180(brgOf(T, u) - T.hdg), sg = bow >= 0 ? 1 : -1, ab = Math.abs(bow), late = S.t - W.t0;
  if (W.state === 'run'){
    // launch point: 55 degrees off the bow, closing all the time; run at full speed relative to the target's own movement
    const share = S.t - (u.underFire || -999) < 60 ? 0.95 : late > 360 ? 0.85 : 0.72, q = torpSolution(u, T, share), good = q && (ab < 95 || late > 480 || S.t - (u.underFire || -999) < 60) && r < (S.night ? 8000 : u.d.year > 1920 ? 9000 : 7000);
    if (good || u.dmg.engine < 0.5 && r < 10000 && torpSolution(u, T, 0.95)){ W.state = 'fire'; W.t1 = S.t; W.sgn = n180(brgOf(u, T) - u.hdg) >= 0 ? -1 : 1; W.jink = W.sgn; }
    else if (late > 900){ W.state = 'away'; W.t0 = S.t; W.jink = jinkOf(S, u); return; }
    else { const a = (T.hdg + sg * 55) * Math.PI / 180, R = 4500, h = T.hdg * Math.PI / 180, ex = T.x + Math.sin(a) * R - u.x, ey = T.y + Math.cos(a) * R - u.y, el = Math.hypot(ex, ey) || 1, vm = Math.max(u.vmax, 5), vx = T.v * Math.sin(h) * 0.8 + ex / el * vm, vy = T.v * Math.cos(h) * 0.8 + ey / el * vm;
      u.ordC = n360(Math.atan2(vx, vy) * 180 / Math.PI); u.ordV = 40; return; }
  }
  if (W.state === 'fire'){
    const m = torpSolution(u, T, 0.95) || {brg:brgOf(u, T)}; u.ordC = n360(m.brg + W.sgn * 75); u.ordV = 40;
    // aim along the enemy line: each ship takes the next ship of the target's division
    const row = S.ships.filter(e => e.side === T.side && e.div === T.div && fighting(e) && clsOf(e) <= 1), i0 = Math.max(0, row.indexOf(T));
    div.forEach((x, i) => { if (!x.torp || x.torp.shot === W.t1 || Math.abs(n180(x.hdg - u.ordC)) > 35) return; const aim = row.length ? row[(i0 + i) % row.length] : T, tq = torpSolution(x, aim, 0.95); if (tq && tq.bears && tq.n && Math.abs(tq.rel) > 50 && fireTorps(S, x, aim, 0.95)) x.torp.shot = W.t1; else if (S.t - W.t1 > 75 && fireTorps(S, x, T, 0.95)) x.torp.shot = W.t1; });
    if (div.every(x => !tubesLeft(x) || x.torp.shot === W.t1) || S.t - W.t1 > 180){ W.state = 'away'; W.t0 = S.t; div.forEach(x => { x.smoke = true; }); }
  }
}

// ---- impacts ----
// Ship profile used to find where a shell strikes (full gunnery) and the armor at that spot
function profileAt(u, xl, zl){
  const h = u.d.hull, L = h.L, f = 0.5 - xl / L, dk = deckOf(u, clamp(f, 0, 1), h) - (u.s.Tn - h.T) - u.sinking * 6;
  if (Math.abs(xl) > L / 2 || Math.abs(zl) > halfWAt(clamp(f, 0, 1), h) + h.bulge / 2) return null;
  const R = turretR(u.G.cal, u.d.main.n);
  for (const t of u.turrets){ const dd = Math.hypot(xl - t.xl, zl - t.zl); if (dd < R){ const base = dk + t.sf * 2.8; return {top:base + 3.2, kind:'turret', t, base, dk}; } }
  const D = u.d.deck;
  if (f > D.bridgeF - 0.03 && f < D.mainF + 0.03 && Math.abs(zl) < u.B * 0.32) return {top:dk + (f < D.foreF + 0.04 ? 14 : 8), kind:'super', dk};
  return {top:dk, kind:'hull', dk};
}
function resolveGeometric(S, sh, T){
  // trace the falling shell back up from its water impact; find the first part of the ship it meets
  const dirx = sh.x1 - sh.x0, diry = sh.y1 - sh.y0, dl = Math.hypot(dirx, diry) || 1, ux = dirx / dl, uy = diry / dl, ft = Math.max(Math.tan(sh.fall * Math.PI / 180), 0.03);
  let prev = null;
  for (let hgt = 24; hgt >= -3; hgt -= 0.5){
    const back = hgt / ft, wx = sh.x1 - ux * back, wy = sh.y1 - uy * back, [xl, zl] = toLocal(T, wx, wy), p = profileAt(T, xl, zl);
    if (hgt < 0){ // short: the shell dives; close to the side it can strike below the belt
      const [xl0, zl0] = toLocal(T, sh.x1, sh.y1), p0 = profileAt(T, xl0, zl0 * 0.7);
      if (!p && p0 && sh.fall > 6 && sh.fall < 25 && S.rnd() < 0.35) return {top:false, xl:xl0, zl:zl0, h:-2.5, kind:'under'};
      return null; }
    // a deck is struck from above once the shell is inside the hull's outline; a turret or deckhouse only if the shell was
    // already over that same turret or deckhouse, otherwise it has met the side
    if (p && hgt <= p.top) return {top:!!prev && (p.kind === 'hull' || prev.kind === p.kind && prev.t === p.t), xl, zl, h:hgt, kind:p.kind, t:p.t, p};
    prev = p;
  }
  return null;
}
function locate(S, sh, T, geo){
  const u = T, A = u.d.armor, s = u.s, h = u.d.hull, L = h.L;
  let xl, zl, hgt, top, kind, tt = null;
  if (geo){ ({xl, zl, h:hgt, top, kind} = geo); tt = geo.t || null; }
  else {
    // standard: pick the part struck by exposed area as seen along the shell's path
    const beta = (T.hdg - brgOf({x:sh.x0, y:sh.y0}, T)) * Math.PI / 180, fall = sh.fall * Math.PI / 180;
    const side = (L * Math.abs(Math.sin(beta)) + T.B * Math.abs(Math.cos(beta))) * (s.freeboard + 3) * Math.cos(fall), deck = L * T.B * 0.85 * Math.sin(fall);
    top = S.rnd() < deck / (deck + side);
    xl = (S.rnd() - 0.5) * L * 0.92; zl = (S.rnd() - 0.5) * T.B * 0.8;
    const p = profileAt(u, xl, zl * (top ? 1 : 0.2)) || {top:2, kind:'hull', dk:2};
    kind = p.kind; tt = p.t || null;
    hgt = top ? p.top : S.rnd() * (p.top + 0.5) - 0.5;
    if (kind === 'turret' && !top && hgt < p.base) kind = 'hull';
    if (!top && sh.main && sh.fall > 8 && sh.fall < 22 && S.rnd() < 0.04 && S.set.damage !== 'simple') { kind = 'under'; hgt = -2.5; }
    zl = (n180(brgOf(T, {x:sh.x0, y:sh.y0}) - T.hdg) >= 0 ? 1 : -1) * (top ? Math.abs(zl) : T.B / 2);
  }
  const f = 0.5 - xl / L, inCit = f >= s.fa && f <= s.fb, beltTop = Math.max(0.3, s.beltTop), dk = deckOf(u, clamp(f, 0, 1), h) - (s.Tn - h.T);
  let loc, armor, vert = !top;
  if (kind === 'under'){ loc = 'under'; armor = inCit ? A.belt * 0.5 : 20; }
  else if (kind === 'turret'){ if (top){ loc = 'turretRoof'; armor = A.turret * 0.4; } else if (tt && hgt < (tt.sf ? dk + 2.8 : dk) + 0.3){ loc = 'barbette'; armor = A.barbette; } else { loc = 'turret'; armor = A.turret * (S.rnd() < 0.5 ? 1 : 0.6); } }
  else if (kind === 'super'){ if (!top && S.rnd() < 0.04){ loc = 'ct'; armor = A.ct; } else { loc = 'super'; armor = 15; } }
  else if (top){ loc = inCit ? 'deck' : 'deckEnds'; armor = inCit ? A.deck : (A.scheme === 'inc' ? A.deck * 0.6 : 25); }
  else if (hgt <= beltTop){ loc = inCit ? 'belt' : 'ends'; armor = inCit ? A.belt : (A.scheme === 'inc' ? A.belt * 0.45 : 25); }
  else if (inCit && A.upper > 0 && hgt <= beltTop + 2.4){ loc = 'upper'; armor = A.upper; }
  else { loc = 'side'; armor = 25; }
  if (!tt && (loc === 'turret' || loc === 'barbette' || loc === 'turretRoof')){ let best = null, bd = 1e9; for (const t of u.turrets){ const d0 = Math.abs(t.xl - xl); if (d0 < bd){ bd = d0; best = t; } } tt = best; }
  return {loc, armor, vert, xl, zl, h:hgt, f, inCit, t:tt};
}
const LOC_NAME = {belt:'main belt', ends:'unarmored end', upper:'upper belt', side:'upper hull', deck:'armored deck', deckEnds:'deck at the ends', turret:'turret', turretRoof:'turret roof', barbette:'barbette', super:'superstructure', ct:'conning tower', under:'below the belt'};
function impact(S, sh, done){
  const T = S.ships[sh.tgt], u = S.ships[sh.from], sv = S.salvos && S.salvos[sh.sid];
  if (T && T.fort) return shoreImpact(S, sh, T, u, sv, done);
  let hit = null;
  if (T && alive(T) && !T.gone){
    if ((S.set.gunnery === 'full' || u.fort && S.set.gunnery === 'standard') && sh.main) { const g = resolveGeometric(S, sh, T); if (g) hit = locate(S, sh, T, g); }
    else if (sh.hit) hit = locate(S, sh, T, null);
  }
  if (sv){ sv.landed++; if (hit) sv.hits++; else if (T){ const dx = T.x - sh.x0, dy = T.y - sh.y0, dd = Math.hypot(dx, dy) || 1, pr = ((sh.x1 - sh.x0) * dx + (sh.y1 - sh.y0) * dy) / dd; if (pr > dd) sv.over++; else sv.short++; } }
  if (T && sh.main && Math.hypot(sh.x1 - T.x, sh.y1 - T.y) < 600) T.underFire = S.t;
  if (!hit){ S.fx.push({k:'splash', x:sh.x1, y:sh.y1, kg:sh.sh.kg, main:sh.main}); }
  else { if (u.fort) T.hurtT = S.t; if (sh.dud) dudHit(S, T, u, sh, hit); else applyHit(S, T, u, sh, hit); }
  if (sv && sv.landed >= sv.n){ delete S.salvos[sh.sid]; if (done) done.push(sv); else spotSalvo(S, sv); }
}
const STD_LEARN = 1.5; // standard: faster correction, chosen so that hits per shell stay near their level before salvos shared an aiming error
function spotSalvo(S, sv){
  const u = S.ships[sv.from], T = S.ships[sv.tgt]; if (!u || !alive(u) || !sv.main) return;
  const F = u.fcm; F.inAir = Math.max(0, F.inAir - 1); F.lastLand = S.t;
  if (S.set.gunnery === 'simple' || !T || F.tgt !== T.id || !alive(T)) return;
  if (!canObserve(S, u, T)) return;
  const k = fcRate(S, u, T, distOf(u, T)) * (S.set.gunnery === 'standard' && S.set.rules >= 3 ? STD_LEARN : 1), straddle = sv.hits > 0 || (sv.over > 0 && sv.short > 0);
  if (straddle && u.fort){ T.straddleT = S.t; T.straddles = (T.straddles || 0) + 1; }
  F.lastStraddle = straddle; if (F.windC !== undefined) F.windC += (1 - F.windC) * 0.3; // each fall of shot seen takes out part of the wind error
  // standard: one poor salvo after a straddle does not send the guns back to slow ranging
  F.miss = straddle ? 0 : (F.miss ?? 99) + 1; F.onTarget = straddle || S.set.gunnery === 'standard' && S.set.rules >= 3 && F.miss < 2;
  const cap = qCap(S, u);
  F.q = Math.min(cap, F.q + Math.max(0, cap - F.q) * k * (straddle ? 1.5 : 1) * (S.t - (u.underFire || -999) < 30 ? 0.7 : 1));
  if (straddle && !F.straddled){ F.straddled = true; logE(S, u, `${u.name} straddles ${T.name}`); }
}
const MAG_HIT = 0.25; // chance that a 15-inch shell bursting in the magazine length sets off a magazine (chosen against Jutland, see claude/battle-penetration-fix.md)
const MAG_STD = 0.2, MAG_STD7 = 0.5; // share of that chance in Standard: up to rules 6, set when ships took more hits than in Full, and from rules 7
// A record of each hit for the picture only: where, how large, how it ended, which way the shell came (along and across the ship)
function noteMark(S, T, sh, H, r, fn){
  const M = T.marks || (T.marks = []); if (M.length >= (sh.main ? 320 : 200)) return;
  const dx = sh.x1 - sh.x0, dy = sh.y1 - sh.y0, l = Math.hypot(dx, dy) || 1, h = T.hdg * Math.PI / 180;
  M.push({t:S.t, x:H.xl, h:H.h, z:H.zl, kg:sh.sh.kg, mm:sh.sh.mm, he:sh.type === 'HE' ? 1 : 0, r, a:(dx * Math.sin(h) + dy * Math.cos(h)) / l, s:(dx * Math.cos(h) - dy * Math.sin(h)) / l, f:sh.fall, loc:H.loc, tu:H.t ? H.t.i : -1, tr:H.t ? H.t.train : 0, fn:fn ? 1 : 0});
}
function applyHit(S, T, u, sh, H){
  if (T.target === 'raft'){ // scored where the shell falls: a splash inside the ship-sized area round the raft
    T.st.recv++; if (sh.main){ u.st.hits++; logE(S, u, `${u.name}: hit on the target, ${u.st.hits} so far`, 'hit'); S.hits.push({t:S.t, from:u.id, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:true, type:sh.type, loc:'scoring area', pen:false, over:false, ricochet:false, armor:0, eff:0, P:0, range:Math.round(sh.r), res:[]}); } else u.st.secHits++;
    const [x, y] = toWorld(T, H.xl, H.zl); S.fx.push({k:'splash', x, y, kg:sh.sh.kg, main:sh.main}); return; }
  const set = S.set, D = T.dmg, A = T.d.armor, kg = sh.sh.kg, HE = sh.type === 'HE';
  // penetration
  let P = sh.bomb ? sh.bomb.pen : penNormal(sh.sh, sh.v) * (HE ? 0.22 : 1), eff = H.armor, ob = 0;
  if (set.gunnery === 'full'){
    if (!H.vert) eff = effDeck(H.armor, sh.fall) / DECK_K;
    else { const sideN = H.zl >= 0 ? T.hdg + 90 : T.hdg - 90, asp = n180(brgOf(T, {x:sh.x0, y:sh.y0}) - sideN); ob = beltObliq(sh.fall, H.loc === 'turret' || H.loc === 'barbette' ? Math.abs(asp) * 0.5 : Math.abs(asp), H.loc === 'belt' ? A.angle : 0); eff = effVert(H.armor, ob); }
  } else if (!H.vert) eff = effDeck(H.armor, Math.max(sh.fall, 1)) / DECK_K;
  let pen = set.damage === 'simple' ? true : P * (0.9 + 0.2 * S.rnd()) > eff;
  let ricochet = set.gunnery === 'full' && !HE && ((H.vert && ob > 62) || (!H.vert && sh.fall < 9 && H.loc !== 'super'));
  if (ricochet && pen && S.rnd() < 0.7) pen = false; else ricochet = false;
  const over = pen && !HE && eff < P * 0.08 && (['super', 'side', 'ends', 'deckEnds'].includes(H.loc) || T.small && H.armor < 20) && S.rnd() < 0.55;
  const sevK = Math.pow(kg / 871, 0.9) * (pen ? (over ? 0.3 : 1) : 0.2) * (HE ? (pen ? 0.85 : 0.5) : 1) * (sh.bomb ? 1.6 : 1); // a bomb carries far more explosive than a shell of her weight
  const locK = {super:0.6, ends:0.8, side:0.6, deckEnds:0.8, belt:1.2, deck:1.2, upper:1, turret:0.8, turretRoof:0.8, barbette:1, ct:0.6, under:1.3}[H.loc] || 1;
  const dmg = sevK * locK;
  const sec = H.f < 0.33 ? 0 : H.f > 0.67 ? 2 : 1;
  D.hp[sec] -= dmg;
  T.st.recv++; if (pen && !over) T.st.recvPen++;
  if (sh.main){ u.st.hits++; if (pen && !over) u.st.pen++; } else u.st.secHits++;
  const res = [];
  const L = T.L, R = turretR(T.G.cal, T.d.main.n);
  const nearTurret = T.turrets.reduce((b, t) => Math.min(b, Math.abs(t.xl - H.xl)), 1e9);
  const magZone = H.inCit && nearTurret < R * 1.7, machZone = H.inCit && !magZone;
  const interior = pen && !over && (H.loc === 'belt' || H.loc === 'deck' || H.loc === 'under' || H.loc === 'barbette');
  if (set.damage !== 'simple'){
    // flooding
    const cal = sh.sh.cal, waterline = H.loc === 'under' || H.loc === 'belt' || H.loc === 'ends' || (H.loc === 'side' && H.h < 2.5);
    if (waterline && (pen || S.rnd() < 0.15)){
      const rate = (pen ? 1 : 0.15) * cal * cal * 0.35 * (H.loc === 'under' ? 3 : H.loc === 'ends' ? 1.4 : 1);
      D.holes.push({rate, comp:clamp(Math.floor((0.5 + H.xl / L) * 10), 0, 9), sd:H.zl >= 0 ? 's' : 'p'}); res.push(pen ? 'flooding' : 'leaks');
    }
    // fires
    const fireP = (HE ? 0.4 : 0.16) * (pen ? 1 : 0.35) * (['super', 'side', 'ends', 'deckEnds', 'upper', 'turretRoof'].includes(H.loc) ? 1 : 0.5) * (T.d.year < 1925 ? 1.15 : 1);
    if (S.rnd() < fireP){ D.fires.push({xl:H.xl, zl:H.zl * 0.6, h:Math.max(H.h, 1), sev:0.2 + S.rnd() * 0.3}); res.push('fire'); S.fx.push({k:'fireStart', id:T.id}); }
    // turrets
    if (H.t && (H.loc === 'turret' || H.loc === 'turretRoof' || H.loc === 'barbette')){
      const t = H.t;
      if (pen && !over){ if (t.ok !== 'out'){ t.ok = 'out'; res.push(`turret ${t.i + 1} knocked out`); } }
      else if (t.ok === 'ok' && S.rnd() < 0.3){ t.ok = 'jam'; t.jamT = 120 + S.rnd() * 300; res.push(`turret ${t.i + 1} jammed`); }
    }
    if (interior && magZone && set.damage === 'standard'){ const t = T.turrets.reduce((b, t) => Math.abs(t.xl - H.xl) < Math.abs(b.xl - H.xl) ? t : b); if (t.ok !== 'out' && S.rnd() < 0.35){ t.ok = 'out'; res.push(`fire in turret ${t.i + 1}'s handling rooms`); } }
    if (interior && machZone){ const k = 0.06 + 0.12 * S.rnd() * Math.pow(kg / 871, 0.5); D.engine = Math.max(0.15, D.engine - k); res.push('machinery damaged'); }
    if (H.loc === 'super' || H.loc === 'upper' || H.loc === 'side'){
      const k = Math.pow(kg / 871, 0.6) * (HE ? 1.4 : 0.8);
      T.sec.ok = Math.max(0, T.sec.ok - 0.06 * k);
      if (S.rnd() < 0.07 * k){ D.fc = Math.min(1, D.fc + 0.35); res.push('fire control damaged'); }
      if (T.radarRange && T.radarOK && S.rnd() < 0.08 * k){ T.radarOK = false; T.radarFixT = 300 + S.rnd() * 900; res.push('radar knocked out'); }
      if (H.loc === 'super' && S.rnd() < 0.08){ D.funnel = Math.max(0.75, D.funnel - 0.08); res.push('funnel holed'); }
      if (!T.planes.list && (T.planes.state === 'deck' || T.planes.state === 'prep')){ if (S.rnd() < 0.08){ T.planes.state = 'lost'; T.planes.n = 0; T.planes.wreckT = S.t; res.push('aircraft destroyed'); } }
      if (H.loc === 'super' && S.rnd() < 0.04 * k){ D.cmdT = 60 + S.rnd() * 120; D.cmdRud = (S.rnd() - 0.5) * 50; res.push('bridge hit, steering lost for a while'); }
    }
    hitPlanes(S, T, sh, H, pen, over, res);
    if (H.loc === 'ct' && pen){ D.cmdT = 120 + S.rnd() * 240; D.cmdRud = (S.rnd() - 0.5) * 60; res.push('conning tower pierced'); }
    if ((H.loc === 'ends' || H.loc === 'deckEnds' || H.loc === 'under') && H.f > 0.85 && (pen || HE) && S.rnd() < 0.12 && D.rudder === 'ok'){ D.rudder = 'jam'; D.rudJam = (S.rnd() - 0.5) * 30; jamRudder(S, T, 'shell'); res.push('rudder jammed'); }
    // fuel tanks (full supply)
    if (S.set.supply === 'full' && pen && (H.loc === 'ends' || H.loc === 'under' || H.loc === 'belt') && S.rnd() < 0.3){ T.leak = (T.leak || 0) + 4 + S.rnd() * 10; T.leakT = 600; T.slick = 1800; res.push('fuel tank ruptured, leaving a slick'); }
    // magazines (standard: at a reduced chance; full: the whole chance, plus fires near magazines)
    // through the upper belt, a thin protective deck is all that lies between the shell and the magazines
    const viaUpper = H.loc === 'upper' && magZone && A.deck < 100;
    if (pen && !over && (magZone && (H.loc === 'belt' || H.loc === 'deck' || H.loc === 'under') || viaUpper || H.loc === 'barbette' || H.loc === 'turret' || H.loc === 'turretRoof')){
      // a shell bursting inside the armor beside a magazine is far more dangerous than flash passing down from a turret hit
      const inside = H.loc === 'belt' || H.loc === 'deck' || H.loc === 'under' || viaUpper;
      const pBoom = (inside ? MAG_HIT : 0.1) * (set.damage === 'full' ? 1 : set.rules >= 7 ? MAG_STD7 : MAG_STD) * flashRisk(T.d) * (HE ? 0.5 : 1) * (H.loc === 'turret' ? 0.7 : viaUpper ? (100 - A.deck) / 60 : 1) * Math.pow(kg / 871, 0.5);
      if (!T.target && S.rnd() < pBoom){ explode(S, T, u, H.xl); res.push('MAGAZINE EXPLOSION'); }
    }
  } else if (dmg > 0 && sec === 1 && S.rnd() < 0.15) D.engine = Math.max(0.3, D.engine - 0.1);
  // a destroyer's boilers and engines have no protection at all
  if (clsOf(T) === 3 && pen && sh.sh.mm >= 87){ const x = S.rnd(); if (x < 0.05){ D.engine = 0.02; res.push('stopped'); } else if (x < 0.17){ D.engine *= 0.5; res.push('speed halved'); } }
  const range = sh.r;
  const entry = {t:S.t, from:u.id ?? -1, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:sh.main, type:sh.type, loc:LOC_NAME[H.loc] || H.loc, pen:pen && !over, over, ricochet, armor:Math.round(H.armor), eff:Math.round(eff), P:Math.round(P), range:Math.round(range), res};
  if (sh.main || pen) S.hits.push(entry);
  if (sh.main){ const txt = `${u.name} hits ${T.name}: ${entry.loc}, ${ricochet ? 'ricochets' : over ? 'passes through' : pen ? 'penetrates' : 'does not penetrate'}${res.length ? ' (' + res.join(', ') + ')' : ''}`; logE(S, u, txt, res.includes('MAGAZINE EXPLOSION') ? 'boom' : pen ? 'hit' : ''); }
  noteMark(S, T, sh, H, pen ? over ? 1 : 2 : 0, res.includes('funnel holed'));
  S.fx.push({k:'hit', id:T.id, xl:H.xl, zl:H.zl, h:H.h, pen:pen && !over, kg, main:sh.main});
  if (set.damage === 'simple'){ const tot = D.hp[0] + D.hp[1] + D.hp[2]; if (tot <= 0 || D.hp[1] <= -D.hp0 * 0.05){ startSinking(S, T, 'sunk by gunfire', 180); }
    T.turrets.forEach(t => { const s2 = t.f < 0.33 ? 0 : t.f > 0.67 ? 2 : 1; if (D.hp[s2] <= 0 && t.ok !== 'out') t.ok = 'out'; }); }
  else if (!T.target && !D.out && D.hp[0] + D.hp[1] + D.hp[2] <= 0){ D.out = true; logE(S, T, `${T.name} is a wreck, out of action`, 'bad'); }
  return entry;
}
function explode(S, T, by, xl){ if (T.target) return;
  if (T.exploded) return; T.exploded = true;
  { const near = T.turrets.reduce((b, t) => Math.abs(t.xl - xl) < Math.abs(b.xl - xl) ? t : b, T.turrets[0]); T.breakT = near ? near.i : -1; T.breakX = clamp((near ? near.xl : xl) * 0.94, -T.L * 0.36, T.L * 0.36); } // the magazine that went up; she breaks there
  logE(S, T, `${T.name} blows up!`, 'boom'); S.fx.push({k:'explode', id:T.id, xl:T.breakX});
  startSinking(S, T, 'magazine explosion', 70);
}
function startSinking(S, T, why, secs){ if (T.target) return;
  if (T.sinking || T.sunk) return;
  T.sinkStart = S.t; T.sinkDur = secs; T.sinking = 0.001; T.sinkWhy = why;
  if (!T.exploded) logE(S, T, `${T.name} is sinking (${why})`, 'bad');
}
// ---- damage control, flooding, fires ----
const CF_RATE = 0.004, CF_MAX = 0.15; // counter-flooding: share of displacement let in per minute (about 120 tons for a 30,000-ton ship), and the most per side as a share of floodMax. Game values.
// rules 12: a jammed rudder is freed or worked from aft after 4 to 12 minutes, 10 to 30 after a torpedo, sooner with the parties on machinery.
// A few are beyond repair, as Bismarck's was. That is settled when it jams, but the crew only finds out after about 10 minutes. Game values.
const RUDDER_GONE = {torp:0.15, shell:0.03, air:0.5};
function jamRudder(S, u, by){
  const D = u.dmg; if (S.set.rules < R_WX || u.target) return;
  D.rudT = by !== 'shell' ? 600 + S.rnd() * 1200 : 240 + S.rnd() * 480; D.rudGone = S.rnd() < RUDDER_GONE[by]; if (D.rudGone) D.rudT = 540 + S.rnd() * 120;
}
function rudderTick(S, u, dt){
  const D = u.dmg; if (!(D.rudT > 0)) return;
  D.rudT -= dt * (D.rudGone ? 1 : dcRate(S, u, 'machinery')); if (D.rudT > 0) return;
  if (D.rudGone) logE(S, u, `${u.name}: the rudder can't be repaired. She can no longer steer`, 'bad');
  else { D.rudder = 'ok'; logE(S, u, `${u.name}: rudder freed, she answers the helm again`); }
}
function damageTick(S, u, dt){
  const D = u.dmg, set = S.set;
  if (u.sinking){ u.sinking = Math.min(1, (S.t - u.sinkStart) / u.sinkDur); if (u.sinking >= 1 && !u.sunk){ u.sunk = true; logE(S, u, `${u.name} has sunk`, 'bad'); } return; }
  if (D.cmdT > 0){ D.cmdT -= dt; if (D.cmdT <= 0) logE(S, u, `${u.name}: steering control restored`); }
  if (!u.radarOK){ u.radarFixT -= dt * u.crewK * (set.foreign === 'on' && u.foreignRadar ? 0.6 : 1); if (u.radarFixT <= 0){ u.radarOK = true; logE(S, u, `${u.name}: radar back in operation`); } }
  if (D.power > 0){ D.power -= dt; if (D.power <= 0) logE(S, u, `${u.name}: power restored`); }
  rudderTick(S, u, dt);
  if (set.damage === 'simple') return;
  const dcF = dcRate(S, u, 'fires'), dcW = dcRate(S, u, 'flooding'), dcM = dcRate(S, u, 'machinery');
  // fires grow unless fought; big fires spread and hurt the upper works
  for (const f of D.fires){ f.sev += dt * (0.003 - 0.0075 * dcF * clamp(1 - D.fires.length * 0.07, 0.45, 1)); if (f.sev > 0.85 && S.rnd() < dt * 0.001) D.fires.push({xl:f.xl + (S.rnd() - 0.5) * 30, zl:f.zl, h:f.h, sev:0.2}); u.sec.ok = Math.max(0, u.sec.ok - f.sev * 0.0004 * dt); }
  if (u.planes.list && u.planes.n > 0) for (const f of D.fires.slice()) if (f.sev > 0.3) for (const q of u.planes.list) if (q.st === 'ok' && !q.in && Math.hypot(q.x - f.xl, q.z - f.zl) < 8 && S.rnd() < dt * 0.02){ losePlane(S, u, q, true, 9, 0); f.sev = Math.min(1, f.sev + 0.15); logE(S, u, `${u.name}: the fire reaches a floatplane, and her fuel goes up`, 'bad'); }
  const lit0 = D.fires; for (const f of lit0) f.b = (f.b || 0) + Math.max(0, f.sev) * dt; // how much has burnt, for the picture
  D.fires = D.fires.filter(f => f.sev > 0).slice(0, 12);
  for (const f of lit0) if (!D.fires.includes(f) && (u.burnt || (u.burnt = [])).length < 60) u.burnt.push({xl:f.xl, zl:f.zl, h:f.h, b:f.b, end:S.t});
  if (set.damage === 'full'){ for (const f of D.fires){ const nt = u.turrets.some(t => Math.abs(t.xl - f.xl) < 20); if (nt && f.sev > 0.6 && S.rnd() < dt * 0.0004 * flashRisk(u.d)){ explode(S, u, null, f.xl); return; } } }
  // flooding through holes, less what the pumps clear; holes are slowly shored up
  const slop = u.wx && set.weather === 'full' ? 1 + 0.5 * u.wx.sev : 1; // a rough sea drives more water in
  let inflow = 0; for (const hl of D.holes){ inflow += hl.rate * slop; hl.rate *= Math.exp(-dt * 0.0011 * dcW); }
  D.holes = D.holes.filter(hl => hl.rate > 0.5);
  const pump = u.s.normal / LT * 0.0012 * dcW;
  if (D.comps){
    for (const hl of D.holes){ const c = D.comps[hl.comp]; c[hl.sd] = Math.min(c.cap, c[hl.sd] + hl.rate * slop * dt / 60); }
    let tot = D.cfP + D.cfS, mom = D.cfS - D.cfP, fore = 0, aft = 0; // counter-flooding water lies amidships in its own tanks, out of the pumps' reach until it is no longer wanted
    D.comps.forEach((c, i) => { const pk = pump * dt / 60 / 10; c.p = Math.max(0, c.p - pk); c.s = Math.max(0, c.s - pk); tot += c.p + c.s; mom += c.s - c.p; if (i >= 6) fore += c.p + c.s; if (i <= 3) aft += c.p + c.s; });
    D.flood = tot;
    const disp = u.s.normal / LT, GM = D.tw ? Math.max(0.35, Math.min(u.s.GM, TW.gm[0]) * (1 - TW.gm[1] * clamp(tot / D.floodMax, 0, 1))) : Math.max(0.4, u.s.GM - tot / disp * 1.5);
    D.list = Math.atan(mom * (u.B * 0.3) / (disp * GM)) * 180 / Math.PI;
    D.trim = (fore - aft) / disp * 60;
    // counter-flooding by damage control (automatic unless the player turns it off)
    // starts above 3 degrees, stops below 1. It first empties tanks on the low side that an earlier list had filled, then lets water
    // into the high side, up to CF_MAX of what the ship can take on each side, and never when she is already close to foundering.
    if (set.rules >= 3){ const lst = Math.abs(D.list), hi = D.list > 0 ? 'cfP' : 'cfS', lo = D.list > 0 ? 'cfS' : 'cfP', q = disp * CF_RATE * dt / 60 * dcW;
      D.cfOn = u.cfAuto !== false && lst > (D.cfOn ? 1 : 3);
      if (lst > 1 && D[lo] > 0) D[lo] = Math.max(0, D[lo] - q);
      else if (D.cfOn && tot < D.floodMax * 0.7) D[hi] = Math.min(D.floodMax * CF_MAX, D[hi] + q); }
    else if (u.cfAuto !== false && Math.abs(D.list) > 3){ const sd = D.list > 0 ? 'p' : 's'; const c = D.comps.reduce((b, c) => c[sd] < b[sd] ? c : b); c[sd] = Math.min(c.cap, c[sd] + 25 * dt / 60 * dcW); D.cf += 25 * dt / 60; }
    if (Math.abs(D.list) > (D.tw ? TW.heel : 20 + u.s.GM * 2.5)){ logE(S, u, `${u.name} capsizes`, 'bad'); startSinking(S, u, 'capsized', 120); return; }
  } else {
    D.flood = Math.max(0, D.flood + (inflow - pump) * dt / 60);
  }
  if (D.tw && torpFlood(S, u, dt, dcW)) return;
  if (D.flood >= D.floodMax){ startSinking(S, u, 'flooding', 240 + S.rnd() * 240); return; }
  if (D.engine < 1 && D.engine > (u.small ? 0.05 : 0.15)) D.engine = Math.min(1, D.engine + dt * 0.00004 * dcM);
  if (D.fc > 0) D.fc = Math.max(0, D.fc - dt * 0.0002 * u.crewK);
  if (D.out && D.flood > D.floodMax * 0.5 && S.rnd() < dt * 0.002) startSinking(S, u, 'abandoned', 600);
}

// ---- air attack (rules 18, claude/air-attack.md) ----
// Planes attack ships; nobody steers them. A battle's raids (sc.raids) are flights that come in, take up a place off the target's bow or beam,
// run in low, drop real torpedoes and go home. Without raids nothing here runs and no random number is drawn. S.flights is null then.
// kn: cruising, running in; turn: degrees a second; run0: where the run-in starts (m); drop: usual dropping range (m); alt: cruising and dropping height (m)
// Torpedo figures: Mk XII from navweaps.com WTBR_WWII, Type 91 and Mk 13 as in claude/air-attack-design.md. Speeds of the planes in a run and all handling are game values
const AIRCRAFT = {
  swordfish:{label:'Swordfish', full:'Fairey Swordfish', nation:'UK', kn:[90, 80], turn:7, run0:6300, drop:900, alt:[1500, 18], span:13.9, W:{label:'18-inch Mk XII', kn:40, max:1370, kg:176, ok:0.9}},
  kate:{label:'B5N', full:'Nakajima B5N', nation:'JP', kn:[140, 150], turn:4.5, run0:8000, drop:950, alt:[2000, 60], span:15.5, W:{label:'45 cm Type 91', kn:42, max:2000, kg:240, ok:0.9}},
  avenger:{label:'Avenger', full:'Grumman Avenger, 1944', nation:'US', kn:[145, 180], turn:4.5, run0:9000, drop:1200, alt:[2500, 150], span:16.5, W:{label:'22.4-inch Mk 13', kn:33.5, max:3660, kg:270, ok:0.85}},
  nell:{label:'G3M', full:'Mitsubishi G3M, torpedoes', nation:'JP', kn:[145, 150], turn:3.5, run0:8000, drop:1000, alt:[2000, 40], frail:1.7, span:25, W:{label:'45 cm Type 91', kn:42, max:2000, kg:205, ok:0.9}},
  betty:{label:'G4M', full:'Mitsubishi G4M, torpedoes', nation:'JP', kn:[160, 165], turn:3.5, run0:8000, drop:850, alt:[2000, 35], frail:1.7, span:25, W:{label:'45 cm Type 91', kn:42, max:2000, kg:205, ok:0.9}},
  // frail: these big bombers had no protected fuel tanks and burned easily; times the losses. Game value
  // bombers: alt is cruising and release height, gap the distance between planes in formation, err the usual miss (m) along and across at regular skill
  val:{kind:'dive', label:'D3A', full:'Aichi D3A, dive bombing', nation:'JP', kn:[130, 150], turn:5, run0:2400, alt:[3500, 450], gap:60, err:[47, 47], span:14.4, load:'jp250'},
  sbd:{kind:'dive', label:'Dauntless', full:'Douglas Dauntless, dive bombing', nation:'US', kn:[125, 145], turn:5, run0:2400, alt:[3700, 500], gap:60, err:[47, 47], span:12.7, load:'us1000'},
  nellb:{kind:'level', label:'G3M', full:'Mitsubishi G3M, level bombing', nation:'JP', kn:[145, 145], turn:3, run0:5600, alt:[3050, 3050], gap:36, err:[85, 75], frail:1.7, span:25, load:'jp500'},
  helldiver:{kind:'dive', label:'Helldiver', full:'Curtiss Helldiver, 1945', nation:'US', kn:[140, 165], turn:5, run0:2400, alt:[3700, 450], gap:60, err:[47, 47], span:15.2, load:'us1000'},
  // fighters that strafe: they come first and fast, and rake the open gun mounts so that the others get through
  hellcat:{kind:'strafe', label:'Hellcat', full:'Grumman Hellcat, strafing', nation:'US', kn:[170, 260], turn:7, run0:5000, alt:[2500, 60], gap:50, span:13.1},
  corsair:{kind:'strafe', label:'Corsair', full:'Vought Corsair, strafing', nation:'US', kn:[175, 270], turn:7, run0:5000, alt:[2500, 60], gap:50, span:12.5},
  // fighters with a bomb each, in a shallow dive. Aiming error: a game value
  hellcatb:{kind:'dive', label:'Hellcat', full:'Grumman Hellcat with a bomb', nation:'US', kn:[170, 200], turn:7, run0:2400, alt:[3000, 400], gap:50, err:[50, 50], span:13.1, load:'us500'},
  corsairb:{kind:'dive', label:'Corsair', full:'Vought Corsair with a bomb', nation:'US', kn:[175, 210], turn:7, run0:2400, alt:[3000, 400], gap:50, err:[50, 50], span:12.5, load:'us500'}
};
// Rules 20: a bomb is big for a small ship. Chance that a 1,000 lb hit sinks a destroyer, that it cripples her (or a cruiser), and that one bursting close alongside does. Game values, after
// Yamato's escort: near misses took Isokaze's engines and one of Hamakaze's shafts, two hits Kasumi's steering, one 500 lb bomb Suzutsuki's bow (NHHC H-Gram 044-3, combinedfleet.com)
const BOMB_SMALL = {sink:[0, 0, 0.04, 0.3], hit:[0, 0, 0.35, 0.75], near:[0, 0, 0.1, 0.5]};
function bombWound(S, q, T, W, near){
  const c = clsOf(T); if (S.set.rules < R_AIR2 || c < 2 || !alive(T) || T.sinking) return; const D = T.dmg, k = Math.sqrt(W.kg / 454), r = [S.rnd(), S.rnd(), S.rnd()];
  if (!near && r[0] < BOMB_SMALL.sink[c] * k){ startSinking(S, T, 'bombed', 120 + r[1] * 600); return; }
  if (r[1] >= (near ? BOMB_SMALL.near[c] * near : BOMB_SMALL.hit[c]) * k) return;
  if (r[2] < 0.3 && D.rudder === 'ok'){ D.rudder = 'jam'; D.rudJam = (r[0] - 0.5) * 40; jamRudder(S, T, 'air'); logE(S, T, `${T.name}'s steering is wrecked`, T.side === S.player ? 'bad' : ''); }
  else { D.engine = c === 3 ? Math.min(D.engine, 0.1 + 0.25 * r[0]) : D.engine * (0.4 + 0.4 * r[0]); logE(S, T, `${T.name} is slowed: her engine rooms are ${near ? 'flooding' : 'hit'}`, T.side === S.player ? 'bad' : ''); }
}
// Strafing: each plane that gets there keeps this share of the gunners down, by size of ship (battleship to destroyer). It wears off in STRAFE_T seconds or so; a little is lost for good. Game values
const STRAFE = [0.05, 0.08, 0.1, 0.14], STRAFE_T = 180, strafed = (S, u) => u.strafe ? u.strafe.k * Math.exp((u.strafe.t - S.t) / STRAFE_T) : 0;
// Bombs. pen: deck steel (mm) one goes through at the game's usual measure. Weights are the real ones; pen, and mm for the size of the hole, are game values
const BOMBS = {jp250:{label:'250 kg bomb', kg:250, mm:300, pen:50, type:'HE'}, jp500:{label:'500 kg armor-piercing bomb', kg:500, mm:360, pen:95, type:'AP'}, us1000:{label:'1,000 lb bomb', kg:454, mm:460, pen:60, type:'HE'}, us500:{label:'500 lb bomb', kg:227, mm:360, pen:45, type:'HE'}, us1000ap:{label:'1,000 lb armor-piercing bomb', kg:454, mm:330, pen:125, type:'AP'}};
const DIVE_V = 110, CLOUD_MIN = {dive:900, level:700}; // m/s downward; lowest cloud base (m) under which each kind can still attack
const AIR_RUDDER = 0.6; // chance that a hit right aft jams the rudder: these torpedoes run shallow. Game value
const AIR_AWAY = 125; // a captain left to himself turns away unless that means turning more than this (degrees). Most captains preferred away; it bares the rudders
const AIR_SKILL = {green:1.3, regular:1, veteran:0.85, elite:0.75}; // times the dropping range and the aiming error
// Sets that see aircraft. They warn of a raid beyond the lookouts' sight and through cloud; the reach is a game value
const RADAR_AIR = ['cxam', 'sk', 'sk2', 'sp', 'sps12', 'sa2', 'uk79', 'uk279', 'uk279b', 'uk279m', 'uk281', 'uk960', 'jp21', 'jp13', 'it_gufo', 'jb_dem', 'jb_v20'], RADAR_AIR_R = 60000;
// Anti-aircraft guns fire in three belts by size. AA_PLANE: rating that brings down one plane in one pass; a belt spends its share over `t` seconds
// within its reach `r`, and all planes in reach share it, so many at once get through. Fitted in claude/air-attack-design.md
const AA_PLANE = 274, AA_BELT = [{r:9000, t:240, name:'heavy guns'}, {r:3000, t:90, name:'medium guns'}, {r:1200, t:32, name:'light guns'}], AA_HURT = 6;
const airOn = S => !!S.flights;
const liveIn = f => f.planes.filter(p => !p.down), armedIn = f => f.planes.filter(p => !p.down && p.arm), flying = f => f.state !== 'wait' && f.state !== 'gone';
const many = (n, w) => `${n} ${w}${n === 1 || /fish$/.test(w) ? '' : /s$/.test(w) ? 'es' : 's'}`;
function aaBelts(u){
  if (u.belts) return u.belts; const b = [0, 0, 0], d = u.d;
  if (u.small) b[0] = 0.55, b[1] = 0.3, b[2] = 0.15;
  else { for (const k in d.aa || {}){ const q = byV(AA, k), n = d.aa[k]; if (!q || !n || !q.aa) continue; const m = /^([\d.]+) ?("|mm|cm)?/.exec(q.label), mm = m ? m[1] * (m[2] === '"' ? 25.4 : m[2] === 'cm' ? 10 : 1) : 0; b[/^heavy/.test(q.kind) || mm >= 65 ? 0 : /pdr|UP/.test(q.label) || mm >= 28 ? 1 : 2] += q.aa * n; }
    b[0] += (u.SEC.aa || 0) * (d.sec.count || 0); }
  const t = b[0] + b[1] + b[2]; return (u.belts = t ? b.map(x => x / t * u.s.aaRating) : b);
}
// What is left of her anti-aircraft fire just now, 0 to 1 and a little more for a trained crew
function aaPower(S, u){
  if (!fighting(u) || u.target) return 0; const D = u.dmg; let k = (u.aaK || 1) * u.sec.ok * u.crewK * (1 - Math.min(0.5, D.fires.length * 0.05));
  if (Math.abs(D.list) > 10) k *= 0.6; if (D.power > 0 && S.set.damage === 'full') k *= 0.5; if (Math.abs(u.turn) > 0.35) k *= 0.8;
  if (S.night) k *= u.radarRanging && u.radarOK ? 0.75 : 0.4; if (u.d.nation === 'JP') k *= 0.5; /* poor directors: a game value */ if (u.strafe) k *= 1 - Math.min(0.7, strafed(S, u));
  if (u.wx) k *= 1 - 0.35 * Math.min(1, u.wx.err / 0.05); return k;
}
function makeRaids(S, sc){
  S.flights = null; if (S.set.rules < R_AIR || !(sc.raids || []).length || S.set.raids === 'off' && !sc.airOnly) return;
  S.flights = []; S.bombs = []; S.raids = sc.raids.map((r, i) => { const T = AIRCRAFT[r.type], q = {i, side:r.side, name:r.name || `${T.full} raid`, type:r.type, T, target:r.target || null, st:{torpFired:0, torpHits:0, bombs:0, bombHits:0, hits:0, pen:0, secHits:0}, bomb:T.kind ? BOMBS[r.load || T.load] : null, sent:0, down:0, hurt:0, back:0, said:false};
    for (const f of r.flights){ q.sent += f.n; S.flights.push({id:S.flights.length, rd:i, side:r.side, T, n:f.n, t:f.t, brg:f.brg, r:f.r || 20000, sd:f.sd, ang:f.ang ?? 70, target:f.target || null, k:AIR_SKILL[f.skill || r.skill] || 1, state:'wait', x:0, y:0, z:T.alt[0], h:0, v:0, tgt:-1, seen:false, age:0, pres:0, atk:-1,
      planes:Array.from({length:f.n}, (_, j) => ({j, ox:(j - (f.n - 1) / 2) * (T.gap || 140), oy:T.kind === 'level' ? 0 : -Math.abs(j - (f.n - 1) / 2) * (T.gap ? 20 : 45), arm:true, down:false, hurt:0, dr:0})) }); }
    return q; });
}
const planeZ = (f, p) => p.z ?? f.z, slant = (u, f) => Math.hypot(u.x - f.x, u.y - f.y, f.z);
const planeAt = (f, p) => { if (p.x !== undefined) return [p.x, p.y]; const h = f.h * Math.PI / 180; return [f.x + p.ox * Math.cos(h) + p.oy * Math.sin(h), f.y - p.ox * Math.sin(h) + p.oy * Math.cos(h)]; };
// Two flights to a ship, starting with the biggest; a raid sent against one ship goes for her while she floats
function airTarget(S, f){
  const cur = S.ships[f.tgt]; if (cur && fighting(cur)) return cur;
  const l = S.ships.filter(e => e.side !== f.side && alive(e) && !e.sinking && !e.target && !e.fort); if (!l.length) return null;
  const own = l.find(e => e.name === (f.target || S.raids[f.rd].target)); if (own){ f.tgt = own.id; return own; }
  const c = Math.min(...l.map(clsOf)), big = l.filter(e => clsOf(e) === c), k = S.flights.filter(o => o.rd === f.rd).indexOf(f), T = big[(k >> 1) % big.length]; f.tgt = T.id; return T;
}
const sideWord = (T, f) => { const a = n180(brgOf(T, f) - T.hdg), b = Math.abs(a), s = a >= 0 ? 'starboard' : 'port'; return b < 25 ? 'ahead' : b < 65 ? `the ${s} bow` : b < 115 ? s : b < 155 ? `the ${s} quarter` : 'astern'; };
// Lookouts see planes below the cloud; an air-search radar sees them at any height
function airSeen(S, f){
  for (const u of S.ships){ if (u.side === f.side || !alive(u) || u.sinking) continue; const r = distOf(u, f);
    if (u.airSet === undefined) u.airSet = u.d.radar.some(x => RADAR_AIR.includes(x)); if (u.airSet && u.radarOK && !u.dmg.power && r < RADAR_AIR_R) return {u, radar:true, r};
    if ((!S.sc.cloud || f.z < S.sc.cloud) && r < Math.min(20000, S.vis[u.side] * 0.8) && !rainHides(S, u, f)) return {u, radar:false, r}; }
  return null;
}
function airReport(S, f, by){
  const q = S.raids[f.rd], b = Math.round(brgOf(by.u, f)) % 360, tx = String(b).padStart(3, '0'); f.seen = true; f.seenT = S.t;
  const T = airTarget(S, f), last = S.airAlert, near = f.state !== 'run' && q.saidT !== undefined && S.t - q.saidT < 60; if (!near) q.saidT = S.t; if (!near) logE(S, by.u, `${by.radar ? 'Radar on' : 'Lookouts in'} ${by.u.name} report${by.radar ? 's' : ''} aircraft bearing ${tx}°, ${(by.r / 1000).toFixed(0)} km: ${many(liveIn(f).length, f.T.label)}${f.state === 'run' && T ? `, running in on ${T.name} from ${sideWord(T, f)}` : ''}`, by.u.side === S.player ? 'bad' : ''); q.said = true;
  if (by.u.side !== S.player) return; const L = T ? leaderOf(S, T) : by.u, first = !last || S.t - last.t > 300;
  S.airAlert = {n:(last ? last.n : 0) + (first ? 1 : 0), t:first ? S.t : last.t, brg:b, km:by.r / 1000, id:L.id, name:L.name, f:f.id, auto:airAuto(S, L)};
}
// Does her captain dodge by himself? On the player's side only until the player takes the helm
const airAuto = (S, u) => u.side !== S.player || !!leaderOf(S, u).discretion;
function flightGone(S, f){ f.state = 'gone'; const q = S.raids[f.rd]; q.back += liveIn(f).length; if (!S.flights.some(o => o.rd === f.rd && o.state !== 'gone')){ const u = S.ships.find(x => x.side !== f.side && alive(x)); if (q.said) logE(S, u, `The last ${q.T.label} ${q.back ? 'turn for home' : 'is down'}. ${many(q.sent, 'plane')} came, ${q.down} shot down${q.T.kind === 'strafe' ? '' : ', ' + (q.bomb ? many(q.st.bombs, 'bomb') : many(q.st.torpFired, 'torpedo').replace('torpedos', 'torpedoes')) + ' dropped, ' + many(q.st.torpHits + q.st.bombHits, 'hit')}`, 'end'); } }
function dropTorp(S, f, p, T){
  const q = S.raids[f.rd], W = f.T.W, [x, y] = planeAt(f, p), sea = S.set.weather === 'off' ? 0 : seaIdx(S); p.arm = false; q.st.torpFired++; f.drops = (f.drops || 0) + 1; f.dropR = (f.dropR || 0) + distOf({x, y}, T);
  if (f.atk < 0){ f.atk = S.attacks.length; S.attacks.push({id:f.atk, div:'air', side:f.side, t:S.t, seen:false, seenT:S.t + 4 + 8 * S.rnd(), air:true}); }
  S.fx.push({k:'splash', x, y, kg:120, main:false});
  // the pilot aims for where she will be if she holds on; he misjudges her course and speed, and more so under fire or through smoke
  const e = f.k * (1 + 0.8 * Math.min(1, f.pres) + (p.hurt ? 0.3 : 0)) * (S.night ? 1.6 : 1) * (S.smoke.length && smokeBlocks(S, f, T) ? 2 : 1), a = [gauss(S), gauss(S), gauss(S), S.rnd()];
  if (a[3] < 0.06 + 0.035 * sea) return; // breaks up or runs wild; more often in a heavy sea
  const m = meet(x, y, T, T.hdg + a[0] * 9 * e, Math.max(0, T.v + a[1] * 3 * e * KN), W.kn * KN), c = (m ? m.brg : brgOf({x, y}, T)) + a[2] * 2.5 * e;
  S.torps.push({id:S.torpN++, atk:f.atk, from:-1, air:f.rd, side:f.side, x, y, x0:x, y0:y, h:c * Math.PI / 180, v:W.kn * KN, run:0, max:W.max, W});
}
function flightTick(S, f, dt){
  if (f.state === 'wait'){ if (S.t < f.t) return; const T = airTarget(S, f); if (!T){ f.state = 'gone'; return; } const b = f.brg * Math.PI / 180; f.x = T.x + Math.sin(b) * f.r; f.y = T.y + Math.cos(b) * f.r; f.h = n360(f.brg + 180); f.v = f.T.kn[0] * KN; f.state = 'in'; f.p = {x:f.x, y:f.y, z:f.z, h:f.h}; }
  if (f.state === 'gone') return; f.p = {x:f.x, y:f.y, z:f.z, h:f.h}; f.age += dt; if (!liveIn(f).length) return flightGone(S, f);
  const T = f.state === 'out' ? S.ships[f.tgt] : airTarget(S, f), A = f.T; let want = f.h, v = A.kn[0], z = f.low ? Math.min(A.alt[0], 150) : A.alt[0], run0 = f.low ? A.run0 * 0.55 : A.run0; if (A.kind && S.sc.cloud) z = Math.min(z, S.sc.cloud - 60); if (!T){ f.state = 'out'; return; }
  const d = distOf(f, T), away = brgOf(T, f);
  if (f.state === 'in'){
    // make for a place off the target's bow or beam, going round her at a distance if she is in the way
    const a = (T.hdg + f.sd * f.ang) * Math.PI / 180, P = {x:T.x + Math.sin(a) * run0, y:T.y + Math.cos(a) * run0}, off = n180(brgOf(T, P) - away), to = brgOf(f, P), dp = distOf(f, P), pass = Math.abs(n180(to - brgOf(f, T)));
    want = pass < 90 && d * Math.sin(pass * Math.PI / 180) < run0 * 0.8 && dp > 0.7 * d ? n360(brgOf(f, T) + (off >= 0 ? -1 : 1) * (d > run0 ? Math.asin(run0 * 0.95 / d) * 180 / Math.PI : 95)) : to;
    if ((dp < 900 || Math.abs(off) < 14 && d < run0 * 1.08 || f.age > 900 && d < run0 * 1.4) && !rainHides(S, f, T)){ if (A.kind && S.sc.cloud && S.sc.cloud < CLOUD_MIN[A.kind]){ f.state = 'out'; f.hid = true; f.age = 0; return; } // the cloud hides her: they go home
      f.state = 'run'; f.age = 0; if (A.kind) startRun(S, f); for (const p of f.planes) p.dr = A.drop * f.k * clamp(1 + 0.22 * gauss(S), 0.6, 1.6);
      if (f.seen) logE(S, T, `${many(liveIn(f).length, A.label)} ${A.kind === 'dive' ? 'tip over to dive on' : A.kind === 'strafe' ? 'come down to strafe' : A.kind ? 'start their bombing run on' : liveIn(f).length === 1 ? 'runs in on' : 'run in on'} ${T.name} from ${sideWord(T, f)}`, T.side === S.player ? 'bad' : ''); }
    else if (f.age > 1500) f.state = 'out';
  } else if (f.state === 'run' && A.kind === 'dive'){ if (diveTick(S, f, T, dt)) return; f.state = 'out'; f.age = 0; saidBombs(S, f, T);
  } else if (f.state === 'run' && A.kind === 'strafe'){
    want = d > 300 ? brgOf(f, T) : f.h; v = A.kn[1]; z = Math.max(A.alt[1], Math.min(f.z, d * 0.33));
    if (d < 700 && !f.shot){ f.shot = true; const n = armedIn(f).length, c = clsOf(T), k = STRAFE[c] * n * (f.k > 1 ? 0.7 : 1); T.strafe = {k:Math.min(0.7, strafed(S, T) + k), t:S.t}; T.sec.ok = Math.max(0, T.sec.ok - k * 0.08); T.underFire = S.t; S.raids[f.rd].st.strafed = (S.raids[f.rd].st.strafed || 0) + n; for (const p of f.planes) p.arm = false; }
    if (f.shot && d > 400 && Math.abs(n180(brgOf(f, T) - f.h)) > 90 || f.age > 150){ for (const p of f.planes) p.arm = false; f.state = 'out'; f.age = 0; }
  } else if (f.state === 'run' && A.kind){
    // straight and level to the point from which the bombs will fall where she is going
    const tof = Math.sqrt(2 * f.z / 9.81), hr = T.hdg * Math.PI / 180, Q = {x:T.x + T.v * Math.sin(hr) * tof, y:T.y + T.v * Math.cos(hr) * tof}, R = f.v * tof, dq = distOf(f, Q); want = dq > R + 400 ? brgOf(f, Q) : f.h; v = A.kn[1];
    if (dq <= R + f.v * dt || f.age > 200){ if (f.age <= 200 && Math.abs(n180(brgOf(f, Q) - f.h)) < 12) dropStick(S, f, T, tof, R); for (const p of armedIn(f)) p.arm = false; f.state = 'out'; f.age = 0; saidBombs(S, f, T); }
  } else if (f.state === 'run'){
    const m = meet(f.x, f.y, T, T.hdg, T.v, A.W.kn * KN); want = m ? m.brg : brgOf(f, T); v = A.kn[1]; z = A.alt[1];
    const early = S.set.gunnery === 'full' ? 1 + 0.5 * Math.min(1, f.pres) : 1; // Full: heavy fire makes them let go sooner
    // she has turned her stern to them: rather than chase, a trained leader hauls off once and works round to her bow again
    if (d > 1500 && d < 4500 && f.k <= 1 && !f.again && Math.abs(n180(away - T.hdg)) > 145 && f.ang < 120){ f.again = true; f.state = 'in'; f.age = 0; f.ang = 45; f.low = true; if (f.seen) logE(S, T, `${many(liveIn(f).length, A.label)} haul${liveIn(f).length === 1 ? 's' : ''} off to try again from ahead of ${T.name}`); return; }
    for (const p of armedIn(f)){ const [x, y] = planeAt(f, p), r = distOf({x, y}, T);
      if (!p.nerve && r < 2800){ p.nerve = true; if (S.rnd() < 0.05 + 0.3 * Math.min(1, f.pres)){ p.arm = false; p.quit = true; continue; } }
      if (r < p.dr * early && Math.abs(n180(want - f.h)) < 15) dropTorp(S, f, p, T); }
    if (!armedIn(f).length || f.age > 400 || d < 350){ for (const p of armedIn(f)) p.arm = false; f.state = 'out'; f.age = 0;
      if (f.seen && f.drops) logE(S, T, `${many(f.drops, 'torpedo').replace('torpedos', 'torpedoes')} dropped ${Math.round(f.dropR / f.drops / 50) * 50} m from ${T.name}`, T.side === S.player ? 'bad' : ''); }
  } else { // away, low and weaving, then up into the cloud
    want = n360(away + 25 * Math.sin(f.age * 0.25 + f.id)); v = A.kn[1] * 1.05; z = A.kind === 'level' || f.hid ? A.alt[0] : d > 5000 ? A.alt[0] : A.kind ? 60 : A.alt[1] * 0.8; if (A.kind) rejoin(f, dt); if (d > 13000 || S.sc.cloud && f.z > S.sc.cloud && d > 6500) return flightGone(S, f); }
  const turn = clamp(n180(want - f.h), -A.turn * dt, A.turn * dt); f.bank = turn / (A.turn * dt); f.h = n360(f.h + turn); f.v += clamp(v * KN - f.v, -2 * dt, 2 * dt);
  f.z += clamp(z - f.z, -(f.state === 'run' ? Math.max(12, (A.alt[0] - A.alt[1]) / 35) : 12) * dt, 7 * dt); f.x += f.v * Math.sin(f.h * Math.PI / 180) * dt; f.y += f.v * Math.cos(f.h * Math.PI / 180) * dt;
  if (!f.seen && S.tick % 4 === 0){ const by = airSeen(S, f); if (by) airReport(S, f, by); }
}
// ---- bombs (step 2) ----
function startRun(S, f){ for (const p of f.planes) if (!p.down && S.rnd() < 0.03 + 0.2 * Math.min(1, f.pres)){ p.arm = false; p.quit = true; } if (f.T.kind === 'dive') for (const p of f.planes){ const [x, y] = planeAt(f, p); p.x = x; p.y = y; p.z = f.z; p.h = f.h; } f.vz = S.set.rules >= R_AIR2 ? clamp((f.z - f.T.alt[1]) / (f.T.run0 / 68), 8, DIVE_V) : clamp((f.z - f.T.alt[1]) / (f.T.run0 / 85), 20, DIVE_V); /* rules 20: from low cloud they glide in more slowly, so that they reach her */ }
// One after another they dive steeply, each following her until he lets go; then he pulls out low over the sea. True while any is still diving
function diveTick(S, f, T, dt){
  const A = f.T, hr = T.hdg * Math.PI / 180, vx = T.v * Math.sin(hr), vy = T.v * Math.cos(hr), tf = A.alt[1] / 150; f.p = {x:f.x, y:f.y, z:f.z, h:f.h}; let busy = false, n = 0, sx = 0, sy = 0, sz = 0;
  f.planes.forEach((p, j) => { if (p.down) return; p.p = {x:p.x, y:p.y, z:p.z, h:p.h}; const wait = f.age < j * 3;
    if (wait || p.off){ const a = p.h * Math.PI / 180, v = p.off ? 92 : 45; p.x += Math.sin(a) * v * dt; p.y += Math.cos(a) * v * dt; if (p.off) p.z += clamp(60 - p.z, -45 * dt, 8 * dt); else busy = true; }
    else { busy = true; const tr = Math.max(dt, (p.z - A.alt[1]) / f.vz), gx = T.x + vx * (tr + tf) - p.x, gy = T.y + vy * (tr + tf) - p.y, g = Math.hypot(gx, gy) || 1, v = Math.min(95, Math.max(0, g - 45 * tf) / tr); p.h = g > 30 ? n360(Math.atan2(gx, gy) * 180 / Math.PI) : p.h; p.x += gx / g * v * dt; p.y += gy / g * v * dt; p.z -= f.vz * dt;
      if (p.z <= A.alt[1]){ p.off = true; if (p.arm){ p.arm = false; const e = f.k * (1.6 - 0.6 * f.vz / DIVE_V) * (1 + 0.6 * Math.min(1, f.pres) + (p.hurt ? 0.3 : 0)) * (S.smoke.length && smokeBlocks(S, f, T) ? 1.5 : 1), slip = 16 * Math.abs(T.turn) * (S.set.rules >= R_AIR2 && clsOf(T) >= 2 ? 0.4 : 1), far = Math.min(1, 80 * tf / g); dropBomb(S, f, p.x, p.y, p.z, p.x + gx * far + gauss(S) * Math.hypot(A.err[0] * e, slip), p.y + gy * far + gauss(S) * Math.hypot(A.err[1] * e, slip), tf); } } }
    n++; sx += p.x; sy += p.y; sz += p.z; });
  if (!n) return false; f.x = sx / n; f.y = sy / n; f.z = sz / n; const l = liveIn(f)[0]; f.h = l.h; return busy && f.age < 120;
}
// the planes that dived singly close up again on the way home
function rejoin(f, dt){ for (const p of f.planes){ if (p.x === undefined || p.down) continue; const {x, y, z, h} = p; p.p = {x, y, z, h}; p.x = p.y = undefined; const [sx, sy] = planeAt(f, p), d = Math.hypot(sx - x, sy - y), v = f.v * 1.5 * dt; if (d < v * 1.5){ p.z = undefined; continue; } p.x = x + (sx - x) / d * v; p.y = y + (sy - y) / d * v; p.z = z + clamp(f.z - z, -20 * dt, 9 * dt); p.h = n360(h + clamp(n180(f.h - h), -20 * dt, 20 * dt)); } }
function dropStick(S, f, T, tof, R){
  const A = f.T, e = f.k * (1 + 0.6 * Math.min(1, f.pres)) * (S.smoke.length && smokeBlocks(S, f, T) ? 1.5 : 1), h = f.h * Math.PI / 180, a = gauss(S) * A.err[0] * e, b = gauss(S) * A.err[1] * e;
  for (const p of armedIn(f)){ p.arm = false; const [x, y] = planeAt(f, p), r = R + a + gauss(S) * 25, c = b + gauss(S) * 15; dropBomb(S, f, x, y, f.z, x + Math.sin(h) * r + Math.cos(h) * c, y + Math.cos(h) * r - Math.sin(h) * c, tof); }
}
function dropBomb(S, f, x0, y0, z0, x, y, tof){ const q = S.raids[f.rd]; q.st.bombs++; f.drops = (f.drops || 0) + 1; S.bombs.push({rd:f.rd, x0, y0, z0, x, y, t0:S.t, t1:S.t + tof, dive:f.T.kind === 'dive'}); }
function saidBombs(S, f, T){ if (f.seen && f.drops) logE(S, T, `${many(f.drops, 'bomb')} dropped at ${T.name}`, T.side === S.player ? 'bad' : ''); }
function bombTick(S){
  if (!S.bombs.length) return; const l = S.bombs; S.bombs = []; for (const b of l) if (S.t < b.t1) S.bombs.push(b); else bombLand(S, b);
}
function bombLand(S, b){
  const q = S.raids[b.rd], W = q.bomb; let near = null, nd = 25;
  for (const T of S.ships){ if (!alive(T) || T.gone) continue; const [xl, zl] = toLocal(T, b.x, b.y); if (Math.abs(xl) > T.L / 2 + 25 || Math.abs(zl) > T.B / 2 + 25) continue; const p = profileAt(T, xl, zl);
    if (p){ const sh = {sh:{label:W.label, kg:W.kg, mm:W.mm, cal:W.mm / 25.4}, bomb:W, main:false, type:W.type, v:b.dive ? 150 : 220, fall:b.dive ? 70 : 78, x0:b.x0, y0:b.y0, x1:b.x, y1:b.y, r:Math.hypot(b.x - b.x0, b.y - b.y0, b.z0)};
      const H = locate(S, sh, T, {top:true, xl, zl, h:p.top, kind:p.kind, t:p.t}); q.st.bombHits++; T.st.bombs = (T.st.bombs || 0) + 1; T.underFire = S.t; const e = applyHit(S, T, q, sh, H); T.sec.ok = Math.max(0, T.sec.ok - 0.07 * W.kg / 454);
      for (let i = S.fx.length - 1; i >= 0; i--) if (S.fx[i].k === 'hit'){ S.fx[i].main = true; break; }
      logE(S, q, `A ${W.label} hits ${T.name}${e ? `: ${e.loc}, ${e.pen ? 'goes through' : 'bursts on the outside'}${e.res.length ? ' (' + e.res.join(', ') + ')' : ''}` : ''}`, 'boom'); bombWound(S, q, T, W, 0); return; }
    const d = Math.max(Math.abs(xl) - T.L / 2, Math.abs(zl) - T.B / 2); if (d < nd){ nd = Math.max(0, d); near = [T, xl, zl]; } }
  S.fx.push({k:'splash', x:b.x, y:b.y, kg:W.kg * 3, main:true}); if (!near) return; const [T, xl, zl] = near, k = (1 - nd / 25) * W.kg / 454; T.underFire = S.t; // close alongside: splinters among the gun crews, and strained plates
  T.sec.ok = Math.max(0, T.sec.ok - 0.03 * k); if (S.set.damage !== 'simple') T.dmg.holes.push({rate:(clsOf(T) >= 2 ? 40 : 14) * k, comp:clamp(Math.floor((0.5 + xl / T.L) * 10), 0, 9), sd:zl >= 0 ? 's' : 'p'}); bombWound(S, q, T, W, 1 - nd / 25);
}
function airGuns(S, dt){
  for (const f of S.flights) f.pres = 0;
  for (const u of S.ships){ u.aaNow = null; if (!alive(u)) continue; const near = S.flights.filter(f => flying(f) && f.side !== u.side && f.seen && (!S.sc.cloud || f.z < S.sc.cloud) && slant(u, f) < AA_BELT[0].r && !rainHides(S, u, f)); if (!near.length) continue;
    const k = aaPower(S, u), B = aaBelts(u); if (k <= 0) continue; u.aaNow = [];
    for (let i = 0; i < 3; i++){ const g = AA_BELT[i], l = near.filter(f => slant(u, f) < g.r); if (!l.length || !(B[i] > 0)) continue; const e = B[i] * k / AA_PLANE; u.aaNow.push([i, l.map(f => f.id), e]); for (const f of l) f.pres += e;
      const x = S.rnd() * g.t / dt / e / (l[0].T.frail || 1); if (x > 1 + AA_HURT) continue; const pool = l.flatMap(f => liveIn(f).map(p => [f, p])), [f, p] = pool[Math.min(pool.length - 1, Math.floor(S.rnd() * pool.length))] || []; if (!p) continue;
      const q = S.raids[f.rd]; if (x > 1){ if (!p.hurt) q.hurt++; p.hurt++; continue; }
      p.down = true; p.arm = false; if (p.hurt) q.hurt--; q.down++; u.st.planes = (u.st.planes || 0) + 1; const [px, py] = planeAt(f, p); S.fx.push({k:'planeDown', x:px, y:py, z:planeZ(f, p), h:f.h, v:f.v, T:f.T}); logE(S, u, `${u.name} shoots down ${/^[AEIOU]/.test(f.T.label) ? 'an' : 'a'} ${f.T.label}`, 'hit'); } }
}
function airTick(S, dt){
  for (const f of S.flights) flightTick(S, f, dt); airGuns(S, dt); bombTick(S);
  for (const f of S.flights) if (f.atk >= 0){ const A = S.attacks[f.atk]; if (!A.seen && S.t > A.seenT) A.seen = true; }
}
// Which way to turn: along the tracks. 'toward' heads for the planes, 'away' shows them the stern, 'captain' takes the shorter turn. Torpedoes in the water come first
function airSteer(S, u){
  const mode = u.airOrd || (airAuto(S, u) ? 'captain' : ''); if (!mode || mode === 'hold' || u.sinking || u.dmg.out || u.target){ u.airDodge = null; return false; }
  let th = null, best = 1e9, key = -1, bombs = false;
  for (const q of S.torps){ if (q.air === undefined || q.side === u.side || !S.attacks[q.atk].seen) continue; const r = Math.hypot(q.x - u.x, q.y - u.y); if (r > 2500 || (u.x - q.x) * Math.sin(q.h) + (u.y - q.y) * Math.cos(q.h) < -u.L * 0.6) continue; if (r * 0.4 < best){ best = r * 0.4; th = q.h * 180 / Math.PI; key = 1000 + q.atk; } }
  for (const f of S.flights){ if (f.state !== 'run' || f.side === u.side || !f.seen || !armedIn(f).length || f.T.kind === 'strafe') continue; const r = distOf(f, u); if (f.tgt !== u.id && r > 2000 || r > (f.T.kind ? 4500 : mode === 'captain' ? f.T.kn[1] * 18.75 : 5000)) continue; if (r < best){ best = r; th = brgOf(f, u); key = f.id; bombs = !!f.T.kind; } }
  if (th === null && S.bombs.some(b => Math.hypot(b.x - u.x, b.y - u.y) < 500 && S.raids[b.rd].side !== u.side)){ th = u.hdg; key = 1e6; bombs = true; }
  if (th === null){ if (u.airDodge){ if (S.t - u.airDodge.t < 6) return true; u.ordC = u.airDodge.c0; u.ordV = u.airDodge.v0; u.airDodge = null; u.aiT = 0; } return false; }
  const D = u.airDodge || (u.airDodge = {c0:u.ordC, v0:u.ordV, key:-1, s:0}); D.t = S.t; const off = n180(th - u.hdg);
  if (D.key !== key || D.mode !== mode){ D.key = key; D.mode = mode; D.s = mode === 'toward' ? -1 : mode === 'away' ? 1 : Math.abs(off) <= AIR_AWAY ? 1 : -1; D.c = off >= 0 ? 1 : -1; }
  u.ordC = mode === 'circle' || bombs && mode === 'captain' ? n360(u.hdg + D.c * 100) : n360(D.s > 0 ? th : th + 180); u.ordV = Math.max(u.ordV, Math.ceil(u.vmax0 / KN)); return true;
}
// The attack is over when the last plane has gone and no torpedo is running
const airDone = S => S.flights.every(f => f.state === 'gone') && !S.bombs.length && !S.torps.some(q => q.air !== undefined);
const airSoon = S => S.flights.some(f => f.state === 'in' || f.state === 'run' || f.state === 'wait' && f.t - S.t < 600) || S.torps.some(q => q.air !== undefined);
function airEnd(S){ // battles against aircraft alone
  const l = S.ships.filter(alive), up = l.filter(u => !u.sinking), done = airDone(S); if (done && S.airOver === undefined) S.airOver = S.t; if (S.sc.goal && S.sc.goal.last) return lastStand(S, l, done);
  if (l.length && !(done && S.t - S.airOver > 180 && !(S.sc.goal && up.some(u => u.dmg.rudder === 'jam' && u.dmg.rudT > 0))) && S.t < S.end) return; // a jammed rudder: the battle waits to see whether it can be freed
  const hits = S.raids.reduce((a, q) => a + q.st.torpHits, 0), G = S.sc.goal, u = G && S.ships.find(x => x.name === G.ship), kn = u ? u.vmax / KN : 0, bh = S.raids.reduce((a, q) => a + q.st.bombHits, 0), h = many(hits, 'torpedo hit') + (S.raids.some(q => q.bomb) ? ` and ${many(bh, 'bomb hit')}` : ''); S.over = true;
  finish(S, !up.length ? (S.ships.length > 1 ? 'Every ship is lost to air attack' : `${S.ships[0].name} is sunk by air attack`) : !u ? `The attack is over: ${h}, ${up.length} of ${S.ships.length} ships afloat` : u.sunk || u.sinking ? `${G.ship} is sunk by air attack` : u.dmg.rudder === 'jam' ? `${h}. ${G.jam}` : kn < G.kn ? `${h}. ${G.slow.replace('#', Math.round(kn))}` : `${h}. ${G.free}`);
}
// A last stand: nobody expects her to live. It is scored by how long she stays afloat and how many planes are shot down
const spanText = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? many(h, 'hour') + (m % 60 ? ' ' + many(m % 60, 'minute') : '') : many(m, 'minute'); };
// An escort that can hardly move, or can't steer, will not get home: her own side takes off the crew and sinks her, as with Isokaze and Kasumi
const getsHome = u => !u.sinking && u.vmax > 8 * KN && u.dmg.rudder === 'ok';
function lastStand(S, l, done){
  const G = S.sc.goal, u = S.ships.find(x => x.name === G.ship), gone = !alive(u); if (!gone && !(done && S.t - S.airOver > (u.dmg.holes.length && u.dmg.flood > u.dmg.floodMax * 0.4 ? 1800 : 180) && !u.sinking) && S.t < S.end) return;
  const n = S.raids.reduce((a, q) => a + q.down, 0), rest = l.filter(x => x !== u && getsHome(x)).length, all = S.ships.length - 1; S.over = true;
  finish(S, `${gone || u.sinking ? `${G.ship} stayed afloat for ${spanText(S.t)}` : `${G.ship} is still afloat after ${spanText(S.t)}, when the last planes turn for home`}. ${many(n, 'plane')} shot down, ${rest} of ${all} escorts fit to steam home. In the real battle: ${spanText(G.last.min * 60)}, ${many(G.last.planes, 'plane')}, ${G.last.rest} of ${G.last.of} escorts`);
}
// Custom battles: split a raid into flights of three to five. From six planes on, a trained leader attacks from both bows at once
function raidSpec(o){
  const T = AIRCRAFT[o.type], n = clamp(Math.round(o.n), 1, 60), m = Math.max(1, Math.round(n / (T.kind === 'level' ? 9 : T.kind ? 6 : 4))), both = n >= 6 && o.skill !== 'green', left = Array.from({length:m}, (_, i) => Math.floor(n / m) + (i < n % m ? 1 : 0));
  return {side:o.side, type:o.type, skill:o.skill, name:`${n} ${T.full}`, flights:left.map((q, i) => ({n:q, t:o.t + Math.floor(i / 4) * 150 + (i % 4) * 8, brg:n360(o.brg + (i % 4 - 1.5) * 9), r:o.r || 22000, sd:both ? (i % 2 ? -1 : 1) : 1, ang:T.kind === 'level' ? 8 : [55, 55, 80, 80][i % 4]}))};
}

// ---- AI captains ----
function prefRange(S, u, e){
  // the range band where this ship's shells pierce the enemy and the enemy's do not pierce this ship
  let best = 15000, bs = -1e9;
  for (let r = 6000; r <= Math.min(u.tab.max, 28000); r += 1000){
    const a = atRange(u.tab, r), b = atRange(e.tab, r); if (!a) continue;
    const mine = penNormal(u.sh, a.v) > effVert(e.d.armor.belt, a.fall) || penNormal(u.sh, a.v) * DECK_K > effDeck(e.d.armor.deck, a.fall);
    const theirs = b && (penNormal(e.sh, b.v) > effVert(u.d.armor.belt, b.fall) || penNormal(e.sh, b.v) * DECK_K > effDeck(u.d.armor.deck, b.fall));
    const doctrine = clamp(u.tab.max * 0.7, 10000, 18000);
    const sc = (mine ? 1 : 0) - (theirs ? 0.9 : 0) - Math.abs(r - doctrine) / 20000 + (b ? 0 : 0.5);
    if (sc > bs){ bs = sc; best = r; }
  }
  return best;
}
// at night there is no point in standing off beyond the range at which the guns can be aimed
const nightPref = (S, u) => (S.night || S.seek || S.hunt) && clsOf(u) < 2 ? Math.min(u.pref, Math.max(u.radarOK ? u.radarBlind * 0.7 : 0, S.vis[u.side] * 0.9)) : u.pref;
function shipState(u){ if (u.fort) return fortState(u); const D = u.dmg, fire = u.turrets.filter(t => t.ok !== 'out').length / Math.max(1, u.turrets.length);
  return Math.max(D.flood / D.floodMax, 0.9 * (1 - Math.max(0, D.hp[0] + D.hp[1] + D.hp[2]) / D.hp0), 1 - fire, D.out ? 1 : 0); }
function aiTick(S, u, dt){
  if (!fighting(u) || u.target || u.fort) return;
  u.aiT -= dt; if (u.aiT > 0) return; u.aiT = 10;
  // targets: fire distribution, ship n engages enemy n of the ships it can see
  if (!u.fcm.lock || !(S.ships[u.fcm.tgt] && alive(S.ships[u.fcm.tgt]))){
    const vis = S.ships.filter(e => e.side !== u.side && alive(e) && !e.sinking && knows(u, e));
    const cur = S.ships[u.fcm.tgt];
    const near = vis.filter(e => distOf(u, e) < u.tab.max), aim = near.filter(e => nightAim(S, u, e, distOf(u, e))), reach = aim.length ? aim : near, pool = targetPool(u, reach.length ? reach : vis);
    if (vis.length && !(cur && alive(cur) && !cur.sinking && knows(u, cur) && (!aim.length || aim.includes(cur)) && u.fcm.q > 0.2 && (!pool.length || clsOf(cur) === clsOf(pool[0])))){
      const mine = S.ships.filter(x => x.side === u.side && fighting(x) && clsOf(x) === clsOf(u)), k = mine.indexOf(u);
      const pick = pool[Math.min(Math.max(k, 0), pool.length - 1)];
      if (pick && pick.id !== u.fcm.tgt){ u.fcm.tgt = pick.id; u.fcm.q = initQ(u); u.fcm.straddled = false; }
    }
  }
  if (!u.discretion || u.follow) return;
  if (S.fort && S.fort.side !== u.side) return shoreCaptain(S, u);
  if (u.evade || u.airDodge || u.torp && u.torp.state) return;
  if (u.station && keepStation(S, u)) return;
  const e = mainEnemy(S, u);
  if (!e) return;
  const ep = (S.squalls || S.hunt) && !knows(u, e) ? reckon(S, u, e) : e, r = distOf(u, ep), brg = brgOf(u, ep), dmg = shipState(u); // an enemy lost in the rain is steered for where she ought to be
  if (S.t < u.press && dmg < 0.55) return; // scenario: the admiral holds on until this time whatever the odds
  if (!u.pref || S.t - (u.prefT || -999) > 300){ u.pref = clsOf(u) >= 2 ? u.tab.max * 0.5 : prefRange(S, u, e); u.prefT = S.t; }
  let want, sp = u.vmax / KN;
  // a cruiser or destroyer left alone against battleships runs for it
  const alone = u.small && clsOf(e) === 0 && !S.ships.some(x => x.side === u.side && clsOf(x) === 0 && fighting(x) && !x.brokeOff);
  if (dmg > 0.55 || (u.brokeOff && dmg > 0.35) || alone){
    want = n360(brg + 180); if (!u.brokeOff){ u.brokeOff = true; logE(S, u, `${u.name} ${dmg > 0.55 ? 'turns away, badly damaged' : 'breaks off, with no battleship left in support'}`, 'bad'); }
    if (!u.smoke && u.d.year >= 1916){ u.smoke = true; }
  } else {
    const tol = clsOf(u) >= 2 ? 800 : 2500, pref = nightPref(S, u) + dmg * (tol * 2), opts = r > pref + tol || (S.seek || S.hunt) && !knows(u, e) ? [brg - 35, brg + 35] : r < pref - tol ? [brg - 145, brg + 145] : [brg - 90, brg + 90];
    want = n360(opts.reduce((b, o) => Math.abs(n180(o - u.hdg)) < Math.abs(n180(b - u.hdg)) ? o : b));
    if (Math.abs(r - pref) <= tol) sp *= 0.92;
  }
  const dlt = Math.abs(n180(want - u.ordC));
  if (dlt > 12 && (S.t - u.aiLastTurn > 60 || dmg > 0.55)){ u.ordC = want; u.aiLastTurn = S.t; }
  u.ordV = sp;
  // night: searchlights when close and blind
  if (S.night && !u.radarRanging && u.rank === 0) u.lights = r < 7000;
}

// ---- smoke screens ----
// seconds a puff of smoke lasts: a strong wind tears a screen apart sooner
const smokeLife = S => S.set.weather === 'off' ? 900 : 900 / (1 + Math.max(0, S.windV - 5) / 13);
function smokeTick(S, dt){
  const wr = S.wind * Math.PI / 180, wv = S.set.weather === 'off' ? 5 : S.windV, life = smokeLife(S);
  for (const p of S.smoke){ p.age += dt; p.r = Math.min(700, 120 + p.age * 1.1); p.x += Math.sin(wr + Math.PI) * wv * dt; p.y += Math.cos(wr + Math.PI) * wv * dt; }
  S.smoke = S.smoke.filter(p => p.age < life);
  for (const u of S.ships){ if (!u.smoke || !alive(u) || u.sinking) continue; u.smokeT = (u.smokeT || 0) - dt; if (u.smokeT <= 0){ u.smokeT = 15; const [x, y] = toWorld(u, -u.L * 0.6, 0); S.smoke.push({x, y, r:120, age:0, by:u.id}); if (S.smoke.length > S.smokeCap) S.smoke.shift(); } }
}

// ---- events from the scenario (power failures, damage at the start) ----
function eventTick(S){
  for (const ev of S.sc.events || []){ if (ev.done || S.t < ev.t) continue; ev.done = true; const u = S.ships.find(x => x.key === ev.ship || x.name === ev.ship); if (!u) continue;
    if (ev.fx === 'power'){ u.dmg.power = ev.dur || 180; logE(S, u, `${u.name}: electrical failure, radar and turrets without power`, 'bad'); }
    if (ev.fx === 'course') applyOrder(S, u, {k:'course', v:ev.v});
    if (ev.fx === 'log') logE(S, u, ev.text); }
}

// ---- coasts and shore batteries (rules 16) ----
// A map is a place, not a scenario: an outline, heights, and a line offshore that ships may not cross. It travels inside the battle's record
// (sc.coast), so a replay keeps the coast it was fought on. Meters east and north of a map's own origin; the line runs with the land on its
// right hand, and the map closes it far inland. Sources, accuracy and doubts: claude/research-cherbourg.md and claude/shore-bombardment-and-mines.md.
// Cherbourg: origin 49.6775 N, 1.4541 W, the middle of Battery Hamburg's guns. From Cherbourg's eastern breakwater to beyond Cosqueville the
// outline was read off OpenTopoMap (30 to 50 m); east and west of it stands the coarser GSHHG coastline, thinned to 70 m. Heights: contours
// round the battery (10 m either way), rough figures elsewhere.
const MAPS = {
  cherbourg:{name:'Cherbourg', credit:'© OpenStreetMap contributors', wall:3000,
    line:[-28488,-19653,-28735,-18816,-28945,-18492,-29360,-18306,-29849,-18399,-30383,-18127,-31197,-17058,-31323,-16591,-31321,-16036,-30898,-15297,-30902,-15105,-30688,-14784,-29725,-13956,-29242,-13861,-28915,-12791,-28281,-12282,-28009,-11586,-28073,-11120,-27953,-10755,-28131,-8720,-28127,-7233,-28732,-4542,-29300,-3015,-29547,-2923,-30385,-2092,-30632,-1995,-31167,-2085,-32131,-1252,-32550,-1257,-32677,-1162,-32735,-1254,-33276,-1344,-33332,-1252,-33575,-1249,-34115,-880,-34301,-884,-34415,-602,-34596,-695,-34714,-602,-35077,-605,-35079,-791,-35263,-788,-35350,-652,-35229,-559,-35257,-324,-35619,-324,-35713,-189,-35711,1,-35348,461,-34871,1483,-34927,1946,-35352,2404,-35470,3052,-35707,3432,-35651,3801,-35468,4076,-35648,4446,-35470,4820,-35472,5187,-35257,5515,-35079,5601,-34297,5515,-34239,5608,-33633,5608,-33094,5141,-32675,5141,-32368,4773,-32190,4773,-32071,4585,-31856,4539,-31921,3986,-31772,3757,-31588,3754,-31289,3291,-30385,3380,-29725,4125,-29360,4310,-29244,4492,-28881,4496,-28763,4771,-28640,4777,-28438,4545,-28432,4354,-28612,4171,-28405,4029,-28161,4121,-27860,3940,-27590,3241,-26988,2317,-26715,1526,-25634,1433,-25572,1344,-24848,1344,-24674,1156,-24369,1158,-23888,973,-23587,695,-22929,603,-22385,318,-21064,321,-21002,231,-20521,231,-20459,133,-19984,139,-19923,235,-19618,229,-19500,417,-19195,417,-18716,231,-18477,-324,-17810,-699,-17455,-699,-17034,-324,-16908,-327,-16458,-741,-16578,-1113,-16312,-1532,-15830,-1990,-14322,-2181,-14148,-1995,-13841,-1906,-12939,-1904,-12760,-1810,-12732,-2409,-12825,-2552,-13003,-2549,-13123,-2179,-13244,-2185,-13272,-2318,-13059,-2827,-12700,-2734,-12610,-2963,-12791,-3151,-12518,-3200,-12335,-3572,-12159,-3665,-11974,-3661,-11916,-3294,-11742,-3290,-11681,-3572,-11553,-3569,-11499,-3015,-11379,-3019,-11258,-3384,-10898,-3479,-10446,-3062,-10356,-2642,-9931,-2740,-9937,-3012,-9390,-2642,-8668,-2364, // to here GSHHG
      -8374,-2258,-8064,-2302,-7667,-2480,-7335,-2558,-7031,-2480,-6605,-2514,-6273,-2458,-5876,-2414,-5414,-2247,-5277,-2136,-5111,-2213,-4880,-2247,-4483,-1958,-4086,-1880,-3790,-1746,-3545,-1468,-3212,-1190,-2981,-1034,-2844,-923,-2895,-712,-2613,-856,-2433,-1001,-2260,-923,-2303,-690,-2332,-456,-2252,-200,-2238,0,-2115,200,-1985,300,-1783,300,-1588,478,-1465,634,-1487,801,-1422,1001,-1321,1190,-1451,1290,-1682,1435,-1552,1691,-1487,1891,-1465,2124,-1386,2225,-1119,2202,-989,2058,-823,1947,-657,1958,-491,1724,-260,1691,-159,1602,36,1557,404,1635,736,1891,722,2158,1133,2358,1299,2558,1328,2703,1494,2614,1725,2714,2122,2847,2426,2959,2613,2770,2974,2703,3573,2847,3905,3037,4303,3237,4894,3181,5559,3237,5956,3304,6750,3170,7219,2903,7681,2714,8345,2703,8742,2814,9248,2447, // OpenStreetMap
      9500,2546,9801,2363,10338,2268,10884,1900,11361,1903,11421,1805,11905,1807,12202,1990,12626,1897,12685,1993,13170,2082,13589,2367,13675,2224,13555,1946,13495,1020,13348,967,13230,1066,13138,927,13140,464,13471,235,13827,-791,14190,-699,14431,-1344,15484,-2499,15542,-2781,15272,-2923,15241,-3155,15360,-3241,15729,-4267,15843,-5101,16208,-5753,16268,-7233,16118,-7740,15813,-7465,15217,-7462,14792,-7187,14373,-7184,14162,-7508,13918,-8438,13561,-9090,13621,-9733,13982,-10103,13890,-10239,13533,-10341,13196,-10848,12989,-11636,12865,-11729,12534,-11219,12927,-10705,13048,-10709,13228,-10338,12929,-10061,11846,-9964,11180,-10520,10912,-10941,10673,-11685,10669,-12423,10370,-14181,10669,-15198,11395,-16505,11451,-16780,11814,-17247,11756,-17611,11902,-17565,12059,-17706,13319,-19657], // from here GSHHG
    hills:[[110,195,65],[99,5,69],[-72,-87,72],[-133,1,70],[-209,834,50],[-1386,2100,15],[60,1250,6],[150,850,20],[620,60,28],[-1725,-1500,105],[-1150,-2700,130],[-4396,-2503,100],[0,-4000,120],[3500,-1500,70],[6000,500,45],[10000,-1000,35],[14000,-2000,12],[13000,-6500,30],[-11471,-5172,112],[-9000,-3500,20],[-20000,-3500,120],[-28000,-500,150],[-33000,3000,80],[-20000,-14000,100],[0,-14000,80]],
    moles:[[-10431,-612,-9363,-834,-8923,-1057,-8490,-1413,-8410,-1880,-8374,-2258]]}
};
const coastOf = id => { const m = MAPS[id]; return {id, name:m.name, credit:m.credit, wall:m.wall, line:m.line.slice(), hills:clone(m.hills), moles:clone(m.moles || [])}; };
// What the battle asks of a coast: dist(x, y), meters to the shore, negative on land; height(x, y) of the ground, 0 at sea. Distances are read
// from a grid of 200 m squares, worked out once for each map.
const LANDS = new Map(), LCELL = 200;
function landOf(c){
  const key = c.line.join() + c.hills.join(); if (LANDS.has(key)) return LANDS.get(key);
  const L = c.line, n = L.length / 2; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++){ x0 = Math.min(x0, L[2 * i]); x1 = Math.max(x1, L[2 * i]); y0 = Math.min(y0, L[2 * i + 1]); y1 = Math.max(y1, L[2 * i + 1]); }
  const pad = 6000, X0 = x0 - pad, Y0 = y0, W = Math.ceil((x1 - x0 + 2 * pad) / LCELL) + 1, H = Math.ceil((y1 - y0 + pad) / LCELL) + 1, G = new Float32Array(W * H);
  const exact = (x, y) => { let d2 = 1e18, inn = false; // the open ends meet along the southern edge
    for (let i = 0, j = n - 1; i < n; j = i++){ const ax = L[2 * j], ay = L[2 * j + 1], bx = L[2 * i], by = L[2 * i + 1]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn; if (!i) continue;
      const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = ax + dx * t - x, ey = ay + dy * t - y, q = ex * ex + ey * ey; if (q < d2) d2 = q; }
    return inn ? -Math.sqrt(d2) : Math.sqrt(d2); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) G[j * W + i] = exact(X0 + i * LCELL, Y0 + j * LCELL);
  const dist = (x, y) => { const u = (x - X0) / LCELL, v = Math.max(0, (y - Y0) / LCELL); if (u < 0 || u >= W - 1 || v >= H - 1) return pad; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i; return (G[k] * (1 - a) + G[k + 1] * a) * (1 - b) + (G[k + W] * (1 - a) + G[k + W + 1] * a) * b; };
  const height = (x, y, d = dist(x, y)) => { if (d >= 0) return 0; let s = 0, w = 0; for (const [hx, hy, h] of c.hills){ const q = (hx - x) * (hx - x) + (hy - y) * (hy - y); if (q < 4) return h; const k = 1 / (q * Math.sqrt(q)); s += h * k; w += k; } const g = s / w * ease(-d / 450); return g + Math.max(0, 2 - g) * Math.min(1, -d / 30); };
  const land = {dist, height, exact, x0, x1, y0, y1, line:L, n}; LANDS.set(key, land); return land;
}
// Land between two ships hides them from each other, and from radar. Eyes and masts stand about 30 m up
function landHides(S, a, b){
  const Q = S.land; if (!Q) return false; const dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy); if (Math.max(a.y, b.y) < Q.y0 || Math.min(a.y, b.y) > Q.y1 || Math.max(a.x, b.x) < Q.x0 || Math.min(a.x, b.x) > Q.x1) return false;
  const ha = a.fort ? a.fort.z + 5 : 30, hb = b.fort ? b.fort.z + 5 : 30; for (let d = 200; d < r - 100; d += 200){ if (a.fort && d < 500 || b.fort && r - d < 500) continue; const k = d / r, h = Q.height(a.x + dx * k, a.y + dy * k); if (h > ha + (hb - ha) * k) return true; }
  return false;
}
// The depth line: a captain turns along it in time, whoever gave the course, and a ship that cannot turn stops short of it. No grounding damage.
function wallGuard(S, u){
  const Q = S.land, W = S.coast.wall, d = Q.dist(u.x, u.y); if (d > W + 2500 || u.sinking) return;
  const look = 250 + u.L * 2.6 + u.v * 38, free = c => { const a = c * Math.PI / 180; return [0.4, 0.75, 1].every(k => Q.dist(u.x + Math.sin(a) * look * k, u.y + Math.cos(a) * look * k) > Math.min(W, d + 20)); };
  if (d < W){ const a = u.hdg * Math.PI / 180, on = Q.dist(u.x + Math.sin(a) * 150, u.y + Math.cos(a) * 150) < d; if (on){ u.v = Math.max(0, u.v - 0.5 * SIM_DT); if (u.v < 1 && !(S.t - (u.wallT2 ?? -999) < 600)){ u.wallT2 = S.t; logE(S, u, `${u.name} stops short of the shoals`, 'bad'); } if (u.v < 1.5) u.v = Math.max(u.v, 1); } }
  if (free(u.ordC)) return;
  for (let k = 10; k <= 180; k += 10) for (const s of n180(u.ordC - u.hdg) >= 0 ? [1, -1] : [-1, 1]){ const c = n360(u.ordC + s * k); if (!free(c)) continue;
    u.ordC = c; if (S.t - (u.wallT ?? -999) > 180){ logE(S, u, `${u.name}: shoal water ahead, the captain turns to ${String(Math.round(c) % 360).padStart(3, '0')}°`, u.side === S.player ? 'bad' : ''); } u.wallT = S.t; return; }
}
// ---- the battery ----
// One entry in S.ships with d.fort set: it never moves, floats or sinks. Its turrets are the four gun houses, each with its own place, arc,
// loading time, ammunition and state: ok, jam (silent for a while) or out. FORTS holds what is known of a battery; every "game value" is tuned,
// not sourced. x, y: meters east and north of the battery's place; z: height of the ground; mid, half: arc in degrees true.
const FORTS = {
  hamburg:{name:'Battery Hamburg', cls:'Four 24 cm guns', L:360, B:330, z:70,
    gun:{label:'24 cm SK L/40', cal:9.37, mm:238, kg:148.5, mv:810, i:1.06, year:1940, elev:46}, // 26.6 km at 46 degrees; i fitted to that range
    load:22, rounds:180, gap:25, dud:0.3, cap:0.48, disp:[0.022, 0.014], // loading from 3 rounds a minute less laying; ammunition, duds and accuracy are game values
    guns:[{x:110, y:195, z:65, mid:291, half:111}, {x:99, y:5, z:69, mid:349, half:40}, {x:-72, y:-87, z:72, mid:2, half:40}, {x:-133, y:1, z:70, mid:342, half:40}],
    arc:{mid:357.5, half:37.5}, // Standard: one arc for all, 320 to 035
    post:{x:-209, y:834}}
};
const PIT_R = 6.55, HOUSE = 10, WALL_H = 4; // m: radius of the open platform (43 ft across), half the emplacement's side, height of the walls above ground (not found: an estimate)
function fortShip(key){
  const F = FORTS[key], d = TEMPLATES.find(t => t.id === 'texas').make('1914'); // the battle's shared code expects a whole design; none of the ship's own figures are used
  return Object.assign(d, {fort:key, nation:'DE', year:1940, torp:0, meta:{name:F.name, cls:F.cls, template:null, snap:null}});
}
function makeFort(S, u, spec){
  const P = FORTS[u.d.fort], g = P.gun, full = S.set.gunnery === 'full';
  u.G = Object.assign({}, u.G, {cal:g.cal, label:g.label, year:g.year, nation:'DE'}); u.sh = {cal:g.cal, mm:g.mm, kg:g.kg, mv:g.mv, i:g.i, year:g.year, label:g.label}; u.tab = rangeTable(u.sh, g.elev);
  u.s = Object.assign({}, u.s, {freeboard:P.z, aaRating:0}); u.L = P.L; u.B = P.B; u.hdg = u.ordC = 0; u.v = u.ordV = u.vmax0 = 0; u.secGuns = 0; u.torp = null; u.radarRange = 0; u.radarRanging = false; u.planes = {n:0, P:u.planes.P, state:'none', t:0, x:0, y:0, catTurret:-1};
  u.ai = u.discretion = false; u.foreignGun = u.foreignRadar = false; u.gl = {load:P.load, lo:-10, hi:90, rate:5};
  u.turrets = P.guns.map((q, i) => ({i, f:0.5, sf:0, dir:1, side:0, arc:'fort', n:1, xl:q.y, zl:q.x, gz:q.z, mid:full ? q.mid : P.arc.mid, half:full ? q.half : P.arc.half, face:q.mid === 291 ? 2 : q.mid, ok:'ok', jamT:0, slowT:0, train:n180(full ? q.mid : 0), elev:0, load:0, ap:P.rounds, he:0, cross:false, hits:0}));
  u.fort = {key:u.d.fort, z:P.z, open:spec.open || 0, cond:1, post:full, postHit:false, near:0, pit:0, wall:0, said:0};
  if (full) u.fort.lost = spotterPlan(S);
}
// The spotters ashore and in the air, on Full: times when contact is lost, settled at the start from the battle's seed
function spotterPlan(S){ const rnd = rng32(S.seed ^ 0x3c6ef372), out = []; for (let t = 600 + 900 * rnd(); t < S.end; ){ const d = 180 + 300 * rnd(); out.push([t, t + d]); t += d + 900 + 1200 * rnd(); } return out; }
const spotterUp = (S, f) => !f.fort.lost || !f.fort.lost.some(([a, b]) => S.t >= a && S.t < b);
const bearsOn = (t, brg) => Math.abs(n180(brg - t.mid)) <= t.half;
// Guns left on Captain's Log, where the battery has one bar
const gunsUp = f => f.turrets.filter(t => t.ok !== 'out').length;
const fortState = f => f.fort.simple ? 1 - f.fort.cond : f.turrets.reduce((s, t) => s + (t.ok === 'out' ? 1 : t.ok === 'jam' ? 0.5 : t.slowT > 0 ? 0.15 : 0), 0) / f.turrets.length;
// Range as the guns feel it: a target above the sea is met earlier on the shell's way down, so she must be laid for a little more
const upRange = (tab, r, z) => { const f = atRange(tab, r); return f ? r + z / Math.max(Math.tan(f.fall * Math.PI / 180), 0.05) : r; };
// What a ship and a battery know of each other. The battery's place is on every chart, so ships may always fire at it; they see where their
// shells fall only by its flashes, or through spotters ashore and in the air.
function shoreSeen(S, a, b){
  const r = distOf(a, b);
  if (b.fort) return {vis:r < S.vis[a.side] && S.t - b.firedT < 45 && !smokeBlocks(S, a, b), rad:false, onRadar:false, plane:spotterUp(S, b), known:true, r, rain:false, cut:1};
  return r < visRange(S, a, b) && !smokeBlocks(S, a, b) && !landHides(S, a, b) ? {vis:true, rad:false, onRadar:false, plane:false, r, rain:false, cut:1} : null;
}
// The gun house a ship fires at: the player's choice, or her captain's, who leaves one that has been silenced for one that still fires
function aimAt(S, u, T){
  const F = u.fcm, K = T.fort; if (F.aimSet !== undefined && F.aimSet >= 0){ if (F.aimSet === 4) return {i:4, x:T.x + FORTS[K.key].post.x, y:T.y + FORTS[K.key].post.y, z:50}; const t = T.turrets[F.aimSet]; if (t && t.ok !== 'out') return {i:t.i, x:T.x + t.zl, y:T.y + t.xl, z:t.gz}; }
  let t = T.turrets[F.aim ?? -1]; if (!t || t.ok === 'out' || t.ok === 'jam' && t.jamT > 120 && T.turrets.some(q => q.ok === 'ok')){
    const l = T.turrets.filter(q => q.ok === 'ok'), p = l.length ? l : T.turrets.filter(q => q.ok !== 'out'); if (!p.length) return null; const was = F.aim; t = p[u.idx % p.length]; F.aim = t.i; if (was !== undefined) F.q *= 0.9; }
  return {i:t.i, x:T.x + t.zl, y:T.y + t.xl, z:t.gz};
}
// The shell a ship with two kinds aboard fires now, and its own range table
function useShell(u){ const q = u.two && u.two[u.shell]; if (q){ u.sh = q.sh; u.tab = q.tab; } }
function fireShore(S, u, T, ready, r, fd, half){
  const F = u.fcm, set = S.set, A = aimAt(S, u, T); if (!A) return; const sid = ++S.salvoN, hr = brgOf(u, A) * Math.PI / 180, disp = gunDisp(u), sea = u.wx ? u.wx.err : 0;
  const mR0 = 0.01 + 0.06 * Math.pow(1 - F.q, 1.5), mD0 = 0.0008 + 0.006 * Math.pow(1 - F.q, 1.5), dw = windDrift(S, u, T, r, fd, hr); let gR = gauss(S) * r * (sea ? Math.hypot(mR0, sea) : mR0), gD = gauss(S) * r * (sea ? Math.hypot(mD0, sea * 0.1) : mD0); if (dw){ gR += dw[0]; gD += dw[1]; }
  let n = 0;
  for (const t of ready){
    const two = set.supply === 'full', ng = half ? Math.ceil(t.n / 2) : t.n; let type = u.shell; if (two && (type === 'AP' ? t.ap : t.he) <= 0){ if (u.two) continue; type = type === 'AP' ? 'HE' : 'AP'; }
    for (let g = 0; g < ng; g++){
      if (set.supply !== 'off'){ const k = two && type === 'HE' ? 'he' : 'ap'; if (t[k] <= 0) break; t[k]--; }
      const eR = gR + gauss(S) * r * disp, eD = gD + gauss(S) * r * disp * 0.3, [fx, fy] = toWorld(u, t.xl, t.zl);
      S.shells.push({from:u.id, tgt:T.id, x0:fx, y0:fy, x1:A.x + Math.sin(hr) * eR + Math.cos(hr) * eD, y1:A.y + Math.cos(hr) * eR - Math.sin(hr) * eD, z1:A.z, ax:A.x, ay:A.y, aim:A.i, t0:S.t, tof:fd.tof, apex:fd.apex, fall:fd.fall, v:fd.v, sh:u.sh, type, hit:null, sid, main:true, r}); n++;
    }
    t.load = u.gl.load / u.crewK / (1 - u.dmg.fires.length * 0.02) * (half ? 0.6 : 1) * (u.wx && t.arc === 'fwd' && !t.sf ? 1 + u.wx.wet : 1); t.firing = S.t; S.fx.push({k:'fire', id:u.id, t:t.i});
  }
  if (!n) return; F.inAir++; F.salvo = sid; F.lastFire = S.t; u.firedT = S.t; u.st.fired += n; S.salvos = S.salvos || {}; S.salvos[sid] = {from:u.id, tgt:T.id, n, landed:0, hits:0, over:0, short:0, main:true};
}
// A shell comes down round the battery. It is followed to the ground, and tested against each gun house on its way
function shoreImpact(S, sh, T, u, sv, done){
  const K = T.fort, dx = sh.x1 - sh.x0, dy = sh.y1 - sh.y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, ft = Math.max(Math.tan(sh.fall * Math.PI / 180), 0.03), at = s => [sh.x1 + ux * s, sh.y1 + uy * s, sh.z1 - s * ft], k = Math.cbrt(sh.sh.kg / 590), big = sh.sh.kg > 100, res = []; let house = null, pit = false;
  for (const t of T.turrets){ const hx = T.x + t.zl, hy = T.y + t.xl, s1 = (sh.z1 - t.gz) / ft, s0 = s1 - WALL_H / ft, m = t.face * Math.PI / 180; // from the height of the walls down to the ground
    const loc = s => { const [x, y] = at(s), ex = x - hx, ey = y - hy; return [ex * Math.sin(m) + ey * Math.cos(m), ex * Math.cos(m) - ey * Math.sin(m)]; }, [a0, b0] = loc(s0), [a1, b1] = loc(s1); let lo = 0, hi = 1;
    for (const [p, q] of [[a0, a1], [b0, b1]]){ const d = q - p; if (Math.abs(d) < 1e-9){ if (Math.abs(p) > HOUSE) lo = 2; continue; } const e = (-HOUSE - p) / d, f = (HOUSE - p) / d; lo = Math.max(lo, Math.min(e, f)); hi = Math.min(hi, Math.max(e, f)); }
    if (lo > hi) continue; house = t; const off = Math.abs(n180(brgOf({x:hx, y:hy}, {x:sh.x0, y:sh.y0}) - t.face)); // no wall stands across the gun's own arc; from the side the walls catch most shells
    pit = Math.hypot(a1, b1) < PIT_R && S.rnd() > clamp((off - 15) / 45, 0, 1); break; }
  // the ground, where nothing was in the way
  let s = (sh.z1 - S.land.height(...at(0).slice(0, 2))) / ft; for (let i = 0; i < 6; i++){ const [x, y] = at(s); s += ((sh.z1 - s * ft) - S.land.height(x, y)) / ft * 0.7; } let [gx, gy] = at(house ? 0 : s); if (house){ gx = T.x + house.zl; gy = T.y + house.xl; }
  if (sv){ sv.landed++; if (house) sv.hits++; else if (dx * (sh.x1 - sh.ax) + dy * (sh.y1 - sh.ay) > 0) sv.over++; else sv.short++; }
  if (K.simple) shoreSimple(S, sh, T, u, k);
  else if (house){ const t = house, name = `gun ${t.i + 1}`; u.st.hits++; T.st.recv++; t.hits++;
    if (t.ok === 'out') res.push('already wrecked');
    else if (pit && (big || S.rnd() < 0.08)){ K.pit++; t.ok = 'out'; t.outT = S.t; t.by = u.id; u.st.pen++; res.push(`${name} destroyed`); }
    else { K.wall++; const HE = sh.type === 'HE'; if (big && S.rnd() < (HE ? 0.05 : 0.12)){ t.ok = 'out'; t.outT = S.t; t.by = u.id; u.st.pen++; res.push(`${name} wrecked for good`); } else { t.ok = 'jam'; t.jamT = Math.max(t.jamT, (300 + 900 * S.rnd()) * (big ? HE ? 1.2 : 0.85 : pit ? 0.2 : 0.05)); res.push(`${name} silenced`); } }
    S.hits.push({t:S.t, from:u.id, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:true, type:sh.type, loc:pit ? 'open gun pit' : 'concrete', pen:pit, over:false, ricochet:false, armor:0, eff:0, P:0, range:Math.round(sh.r), shore:true, res}); logE(S, u, `${u.name} hits Gun ${t.i + 1} of ${T.name}: ${pit ? 'into the open pit' : 'on the concrete'} (${res.join(', ')})`, 'hit'); }
  else { for (const t of T.turrets){ if (t.ok === 'out' || Math.hypot(T.x + t.zl - gx, T.y + t.xl - gy) > 60 * k) continue; K.near++; t.slowT = Math.max(t.slowT, 60 + 120 * S.rnd()); if (big && t.ok === 'ok' && Math.hypot(T.x + t.zl - gx, T.y + t.xl - gy) < 25 * k){ t.ok = 'jam'; t.jamT = 60 + 60 * S.rnd(); } }
    if (K.post && !K.postHit && big && Math.hypot(T.x + FORTS[K.key].post.x - gx, T.y + FORTS[K.key].post.y - gy) < 9){ K.postHit = true; u.st.hits++; T.st.recv++; if (sv) sv.hits++; S.hits.push({t:S.t, from:u.id, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:true, type:sh.type, loc:'fire control post', pen:true, over:false, ricochet:false, armor:0, eff:0, P:0, range:Math.round(sh.r), shore:true, res:['the guns aim worse from now on']}); logE(S, u, `${u.name} hits the battery's fire control post. All its guns aim worse from now on`, 'hit'); } }
  const dry = house || S.land.dist(gx, gy) < 0; S.fx.push(dry ? {k:'land', x:gx, y:gy, z:house ? house.gz : S.land.height(gx, gy), kg:sh.sh.kg, id:T.id, gun:house ? house.i : -1, pit} : {k:'splash', x:gx, y:gy, kg:sh.sh.kg, main:sh.main});
  if (!T.dmg.out && !gunsUp(T)){ T.dmg.out = true; logE(S, T, `${T.name} is silenced for good: no gun is left`, 'end'); }
  if (sv && sv.landed >= sv.n){ delete S.salvos[sh.sid]; if (done) done.push(sv); else spotSalvo(S, sv); }
}
// Captain's Log: one bar for the whole battery. A quarter of the bar is a gun
function shoreSimple(S, sh, T, u, k){
  const K = T.fort, p = clamp(0.016 * (u.acc / 80) * k * k * Math.pow(Math.max(0.1, 1 - sh.r / 30000), 1.2) * 2, 0, 0.1); if (S.rnd() >= p) return;
  u.st.hits++; T.st.recv++; K.cond = Math.max(0, K.cond - (0.04 + 0.08 * S.rnd()) * k); logE(S, u, `${u.name} hits ${T.name}: ${Math.round(K.cond * 100)}% left`, 'hit');
  S.hits.push({t:S.t, from:u.id, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:true, type:sh.type, loc:'battery', pen:true, over:false, ricochet:false, armor:0, eff:0, P:0, range:Math.round(sh.r), shore:true, res:[`${Math.round(K.cond * 100)}% left`]});
  const n = Math.ceil(K.cond * 4 - 1e-9); for (const t of T.turrets.slice().reverse()) if (gunsUp(T) > n && t.ok !== 'out'){ t.ok = 'out'; t.outT = S.t; t.by = u.id; logE(S, u, `Gun ${t.i + 1} of ${T.name} falls silent`, 'hit'); }
}
// The battery's own work: repairs, a target, laying, firing in salvos and correcting by the fall of shot
function fortTick(S, u, dt){
  const F = u.fcm, K = u.fort, P = FORTS[K.key]; if (u.dmg.out) return;
  for (const t of u.turrets){ if (t.slowT > 0) t.slowT -= dt; if (t.jamT > 0){ t.jamT -= dt; if (t.jamT <= 0 && t.ok === 'jam'){ t.ok = 'ok'; t.load = Math.max(t.load, 15); logE(S, u, `Gun ${t.i + 1} of ${u.name} is firing again`); } } if (t.load > 0) t.load -= dt * (t.slowT > 0 ? 0.35 : 1); }
  const can = e => u.turrets.some(t => t.ok !== 'out' && bearsOn(t, brgOf(u, e)));
  if ((u.aiT -= dt) <= 0){ u.aiT = 10; let best = null, bs = 0; // the big ships that fire at it draw its fire; let them fall silent or hide, and it turns on the others
    for (const e of S.ships){ if (e.side === u.side || !fighting(e) || !knows(u, e) || !can(e)) continue; const r = distOf(u, e); if (r > FORT_REACH) continue; const sc = (clsOf(e) === 0 ? S.t - (e.firedT ?? -999) < 420 ? 3 : 1.1 : 1.3) * (1.6 - r / 20000) * (e.id === F.tgt ? 1.4 : 1) * (e.idx === 0 ? 1.12 : 1); if (sc > bs){ bs = sc; best = e; } }
    if ((best ? best.id : -1) !== F.tgt){ F.tgt = best ? best.id : -1; F.q = 0.05; F.straddled = false; F.onTarget = false; F.miss = 99; if (best && S.t >= K.open && K.said !== best.id){ K.said = best.id; logE(S, u, `${u.name} shifts its fire to ${best.name}`); } } }
  const T = F.tgt >= 0 ? S.ships[F.tgt] : null, on = T && alive(T) && knows(u, T), b = T ? brgOf(u, T) : 0, r = T ? distOf(u, T) : 0, fd = on ? atRange(u.tab, r) : null;
  if (on){ F.q *= Math.exp(-dt * (0.15 * Math.max(0, Math.abs(T.turn) - 0.1) * 0.7 + 0.35 * Math.abs(T.accel))); }
  for (const t of u.turrets){ if (t.ok === 'out') continue; const w = T && bearsOn(t, b) ? n180(b) : n180(t.mid); let d = n180(w - t.train); t.train = n180(t.train + clamp(d, -2 * dt, 2 * dt)); t.elev += clamp((fd ? fd.elev : 5) - t.elev, -3 * dt, 3 * dt); }
  if (!on || !fd || S.t < K.open) return;
  const armed = u.turrets.filter(t => t.ok === 'ok' && bearsOn(t, b) && (S.set.supply === 'off' || t.ap > 0)), ready = armed.filter(t => t.load <= 0 && Math.abs(n180(n180(b) - t.train)) < 1.5); if (!ready.length) return;
  if (S.t - (F.lastFire ?? -999) < P.gap || S.set.gunnery !== 'simple' && !F.onTarget && F.inAir > 0) return;
  if (ready.length < armed.filter(t => !(t.slowT > 0)).length && (F.wait = (F.wait || 0) + dt) < 6) return; F.wait = 0;
  const h = T.hdg * Math.PI / 180, px = T.x + T.v * Math.sin(h) * fd.tof, py = T.y + T.v * Math.cos(h) * fd.tof, hr = brgOf(u, {x:px, y:py}) * Math.PI / 180, sid = ++S.salvoN, simple = S.set.gunnery === 'simple', q = 1 - F.q;
  const gR = gauss(S) * r * (0.01 + 0.06 * Math.pow(q, 1.5)), gD = gauss(S) * r * (0.0015 + 0.006 * Math.pow(q, 1.5)), p = 0.02 * Math.pow(Math.max(0, 1 - r / 26600), 1.1) * Math.pow(T.L / 190, 0.5) * (clsOf(T) === 3 ? 0.6 : 1) * 0.55; let n = 0;
  for (const t of ready){ if (S.set.supply !== 'off') t.ap--; const eR = gR + gauss(S) * r * P.disp[0], eD = gD + gauss(S) * r * P.disp[1], hit = simple && S.rnd() < p ? {pre:true} : null, m = hit ? 0 : simple ? Math.sign(eR || 1) * 120 : 0;
    S.shells.push({from:u.id, tgt:T.id, x0:u.x + t.zl, y0:u.y + t.xl, z0:t.gz, x1:px + (hit ? 0 : Math.sin(hr) * (eR + m) + Math.cos(hr) * eD), y1:py + (hit ? 0 : Math.cos(hr) * (eR + m) - Math.sin(hr) * eD), t0:S.t, tof:fd.tof, apex:fd.apex, fall:fd.fall, v:fd.v, sh:u.sh, type:'AP', hit, dud:!simple && S.rnd() < P.dud, sid, main:true, r}); n++; t.load = P.load + 4; t.firing = S.t; S.fx.push({k:'fire', id:u.id, t:t.i}); }
  F.inAir++; F.salvo = sid; F.lastFire = S.t; if (u.st.fired === 0) logE(S, u, `${u.name} opens fire on ${T.name}`, 'bad'); u.firedT = S.t; u.st.fired += n; T.shotAt = (T.shotAt || 0) + n; S.salvos = S.salvos || {}; S.salvos[sid] = {from:u.id, tgt:T.id, n, landed:0, hits:0, over:0, short:0, main:true};
}
const fortCap = (S, u) => { const T = S.ships[u.fcm.tgt], r = T ? distOf(u, T) : 0; return FORTS[u.fort.key].cap * (u.fort.postHit ? 0.5 : 1) * clamp(1.15 - Math.max(0, r - 14000) / 14000, 0.4, 1); }; // good to about 14 km, worse beyond
// A shell that does not go off still makes a hole
function dudHit(S, T, u, sh, H){
  u.st.hits++; T.st.recv++; T.duds = (T.duds || 0) + 1; const D = T.dmg, low = H.loc === 'under' || H.loc === 'belt' || H.loc === 'ends', in_ = penNormal(sh.sh, sh.v) > H.armor, res = ['did not explode']; D.hp[H.f < 0.33 ? 0 : H.f > 0.67 ? 2 : 1] -= 0.02;
  if (low && in_){ D.holes.push({rate:sh.sh.cal * sh.sh.cal * 0.12, comp:clamp(Math.floor((0.5 + H.xl / T.L) * 10), 0, 9), sd:H.zl >= 0 ? 's' : 'p'}); res.push('leaks'); }
  S.hits.push({t:S.t, from:u.id, to:T.id, gun:sh.sh.label, cal:sh.sh.cal, main:true, type:sh.type, loc:LOC_NAME[H.loc] || H.loc, pen:false, over:false, ricochet:false, armor:Math.round(H.armor), eff:Math.round(H.armor), P:Math.round(penNormal(sh.sh, sh.v)), range:Math.round(sh.r), dud:true, res});
  logE(S, u, `${u.name} hits ${T.name}: ${LOC_NAME[H.loc] || H.loc}. The shell does not explode`); noteMark(S, T, sh, H, 0, false); S.fx.push({k:'splash', x:sh.x1, y:sh.y1, kg:sh.sh.kg * 0.3, main:true});
}
// ---- captains off a hostile coast ----
// Battleships keep a range from which they hit and are hard to hit, working back and forth where the battery can just follow them, so that
// it goes on firing at them. They weave when it has their range. Hurt, they open the distance behind smoke. Destroyers keep between them and
// the shore, upwind, and lay the smoke.
function shoreCaptain(S, u){
  const T = S.fort, r = distOf(u, T), b = brgOf(T, u), dmg = shipState(u), hot = S.t - (u.straddleT ?? -999) < 150, hurt = S.t - (u.hurtT ?? -999) < 600;
  if (u.small){
    if (dmg > 0.5 && !u.brokeOff){ u.brokeOff = true; u.smoke = true; logE(S, u, `${u.name} turns away, badly damaged`, 'bad'); } if (u.brokeOff){ u.ordC = n360(b); u.ordV = r > 26000 ? 5 : u.vmax / KN; return; }
    const need = S.ships.some(x => x.side === u.side && clsOf(x) === 0 && fighting(x) && (S.t - (x.hurtT ?? -999) < 420 || shipState(x) > 0.3)) || dmg > 0.15 && hot; if (need !== u.smoke){ u.smoke = need; logE(S, u, `${u.name} ${need ? 'makes smoke' : 'stops making smoke'}`); }
    keepStation(S, u); return; }
  if (dmg > 0.6 || u.brokeOff && dmg > 0.35){ if (!u.brokeOff){ u.brokeOff = true; logE(S, u, `${u.name} turns away, badly damaged`, 'bad'); } u.smoke = true; u.ordC = n360(b); u.ordV = u.vmax / KN; return; }
  u.brokeOff = false; const pref = Math.min(u.tab.max - 1500, 15000 + (u.idx % 2) * 1200 + dmg * 6000 + (hurt ? 2200 : 0)), off = n180(b); u.leg ??= -1; if (off < 4) u.leg = 1; else if (off > 32) u.leg = -1;
  const err = clamp((r - pref) / 2500, -1, 1), base = u.leg < 0 ? b - 90 - 40 * err : b + 90 + 40 * err, weave = hot ? 30 * Math.sign(Math.sin(S.t / 60 + u.id)) : 0;
  u.ordC = n360(base + weave); u.ordV = Math.min(u.vmax / KN, S.t < T.fort.open ? 5 : hot || hurt ? 15 : 10); if (u.smoke && !hurt) u.smoke = false;
}
// ---- the mission ----
// Keep the battery busy, bring the big ships home. S.goal counts, from the time the battery may open fire, the share of the guns that are silent
// or firing at a battleship; the rest are free to fire at the destroyers. Sending the destroyers away is no way round it: a battleship under fire
// counts only while at least half of those fit to fight are within the battery's reach.
const FORT_REACH = 21000; // m, the farthest the battery fires at a ship
const screenNear = S => { const l = S.ships.filter(u => u.side !== S.fort.side && clsOf(u) > 0 && fighting(u) && !u.brokeOff); return !l.length || l.filter(u => distOf(u, S.fort) <= FORT_REACH).length * 2 >= l.length; };
function goalTick(S, dt){
  const T = S.fort, G = S.goal || (S.goal = {t:0, busy:0, quiet:0}); if (S.t < T.fort.open) return; const t = S.ships[T.fcm.tgt], big = t && clsOf(t) === 0 && S.t - T.firedT < 180 && screenNear(S) ? 1 : 0; let q = 0, m = 0;
  if (G.t > 0 && !screenNear(S) && !(S.t - (G.farT ?? -9999) < 1200)){ G.farT = S.t; logE(S, S.ships.find(u => u.side !== T.side), 'Most destroyers are out of the battery\'s reach. Until they come back, only silent guns count as busy', 'bad'); }
  for (const g of T.turrets){ if (g.ok !== 'ok' || S.set.supply !== 'off' && g.ap <= 0) m++; else q += big; } G.t += dt; G.busy += dt * (q + m) / T.turrets.length; G.quiet += dt * m / T.turrets.length;
}
const GOAL = {busy:0.9, full:0.95}; // share of the time that wins, and that earns every point: game values. With no orders from the player, captains reach 90% in about one battle of three
function goalScore(S){
  const G = S.goal || {t:0, busy:0}, T = S.fort, own = S.ships.filter(u => u.side !== T.side), big = own.filter(u => clsOf(u) === 0), dd = own.filter(u => clsOf(u) > 0), up = big.every(fighting), span = Math.max(1, S.end - T.fort.open), share = G.busy / span; // time after leaving early counts as free
  const out = T.turrets.filter(t => t.ok === 'out').length, hits = dd.reduce((a, u) => a + Math.min(3, u.st.recv), 0), lost = dd.filter(u => !fighting(u)).length;
  const parts = [['Battery kept busy', Math.round(70 * clamp(share / GOAL.full, 0, 1))], ['Guns destroyed', out * 10], ['Hits on destroyers', -4 * hits], ['Destroyers lost', -10 * lost], ['Battleships lost', -40 * big.filter(u => !fighting(u)).length]];
  return {share, out, up, won:up && share >= GOAL.busy, parts, score:clamp(parts.reduce((a, p) => a + p[1], 0), 0, 100)};
}
// What the 1944 chapter (texas.js) sets beside the real day. Only counts what happened: nothing here changes S
function dayCount(S){
  const g = goalScore(S), T = S.fort, own = S.ships.filter(u => u.side !== T.side), tx = own.find(u => u.name === 'USS Texas'), ar = own.find(u => u.name === 'USS Arkansas');
  return {won:g.won, simple:!!T.fort.simple, texas:tx.st.fired, arkansas:ar.st.fired, straddles:tx.straddles || 0, hits:tx.st.recv, duds:tx.duds || 0, dd:own.filter(u => clsOf(u) > 0 && u.st.recv > 0).length, guns:g.out, lost:[tx, ar].filter(u => !fighting(u)).map(u => shortName(u.name))};
}
function shoreEnd(S){
  const T = S.fort, big = S.ships.filter(u => u.side !== T.side && clsOf(u) === 0), left = big.filter(fighting); let why = '';
  if (!left.length) why = 'No battleship is left in action'; else if (T.dmg.out) why = `${T.name} is out of action`; else if (S.t >= S.end) why = 'Cease fire: the group leaves for Portland'; else if (S.t > 600 && left.every(u => distOf(u, T) > 25000)) why = 'The group has left the battery'; if (!why) return;
  if (T.dmg.out && S.goal){ const rest = Math.max(0, S.end - S.t); S.goal.t += rest; S.goal.busy += rest; } // a battery out for good stays busy to the end
  S.over = true; const g = goalScore(S); finish(S, `${why}. ${g.won ? 'Mission carried out' : !g.up ? 'Mission failed: a battleship was lost' : 'Mission failed: the battery was left free too long'}, ${g.score} of 100 points`);
}

// ---- a scenario won by stopping one ship (goal.stop, claude/texas-what-if-1918-build.md) ----
// Reached when she is sunk, a wreck, without a main turret in working order, or can no longer make goal.kn knots. The battle runs on for STOP_WAIT
// seconds so that the player sees what happened. Nothing after that moment takes the win away. No other battle has such a goal, so RULES is unchanged.
const STOP_WAIT = 20, stopShip = S => S.sc.goal && S.sc.goal.stop ? S.ships.find(u => u.name === S.sc.goal.stop) : null;
const STOP_SAY = {sunk:n => `${n} is sunk`, wreck:n => `${n} is a wreck, and her guns are silent`, silent:n => `${n} has no main turret left in action`, stopped:n => `${n} can hardly move`};
function stopCheck(S, T){
  if (S.met) return; const how = !alive(T) || T.sinking ? 'sunk' : T.dmg.out ? 'wreck' : !T.turrets.some(t => t.ok === 'ok') ? 'silent' : T.vmax < S.sc.goal.kn * KN ? 'stopped' : ''; if (!how) return;
  S.met = {how, t:S.t}; logE(S, null, `${STOP_SAY[how](shortName(T.name))}. You have done what you came for`, 'end');
}
function stopText(S, T){
  const n = shortName(T.name), own = S.ships.filter(u => u.side !== T.side); if (S.met) return `Goal reached: ${STOP_SAY[S.met.how](n)}`;
  return `Goal missed: ${!own.some(fighting) ? `your ships are out of the fight, and ${n} gets away` : S.t >= S.end ? `the hour is up, and ${n} is still under way` : `the action is broken off, and ${n} gets away`}`;
}

// ---- end of battle ----
function checkEnd(S){
  if (S.over) return; if (S.sc.airOnly && S.flights) return airEnd(S);
  if (S.fort) return shoreEnd(S);
  const prize = stopShip(S); if (prize){ stopCheck(S, prize); if (S.met && S.t - S.met.t >= STOP_WAIT){ S.over = true; return finish(S, stopText(S, prize)); } }
  // battleships and heavy cruisers decide the battle; a side that never had any is judged on the ships it brought. allCount in a scenario: every ship counts (River Plate)
  const heavy = side => S.ships.some(u => u.side === side && clsOf(u) <= 1), only = side => S.ships.every(u => u.side !== side || u.target), counts = u => (!u.target || only(u.side)) && (clsOf(u) <= 1 || S.sc.allCount || !heavy(u.side));
  const clear = u => { const en = S.ships.filter(x => x.side !== u.side && fighting(x) && counts(x)); if (!en.length) return false; const near = Math.min(...en.map(x => distOf(u, x))), reach = Math.max(...en.map(x => x.tab.max)); 
    if (u.small){ const L = S.ships.find(x => x.div === u.div && x.rank === 0); return (u.brokeOff || u.follow && L && L.brokeOff) && near > Math.min(reach + 3000, 24000); } // too small a target to be worth firing at beyond this
    return u.brokeOff && near > reach + 3000; };
  const sideOK = side => S.ships.filter(u => u.side === side && counts(u) && fighting(u) && !clear(u));
  const a = sideOK('A'), b = sideOK('B');
  if (S.flights && S.t < S.end && (a.length || b.length) && airSoon(S)) return; // planes on their way still decide something
  if (!a.length || !b.length || S.t >= S.end){
    S.over = true; if (prize) return finish(S, stopText(S, prize));
    const name = s => S.sc.sides[s].name, lost = s => S.ships.some(u => u.side === s && (u.sunk || u.sinking || u.dmg.out)), kind = s => !S.sc.allCount && heavy(s) && S.ships.some(u => u.side === s && clsOf(u) >= 2) ? 'heavy ship' : 'ship';
    finish(S, !a.length && !b.length ? (lost('A') || lost('B') ? 'Both sides are out of action' : 'The action is broken off') : !b.length ? `${name('A')} wins: no ${name('B')} ${kind('B')} is left fighting` : !a.length ? `${name('B')} wins: no ${name('A')} ${kind('A')} is left fighting` : 'Time limit reached');
  }
}
function finish(S, text){
  if (S.result) return;
  const tons = side => S.ships.filter(u => u.side === side && (u.sunk || u.sinking)).reduce((s, u) => s + u.s.standard / LT, 0);
  S.result = {text, t:S.t, lostA:tons('A'), lostB:tons('B')};
  logE(S, null, text, 'end');
}

// ---- one fixed step ----
function simStep(S){
  if (S.over) return;
  const dt = SIM_DT;
  eventTick(S); weatherTick(S); rainTick(S, dt);
  if (S.tick % 2 === 0) updateDetection(S);
  for (const u of S.ships){ if (!alive(u) || u.fort) continue; aiTick(S, u, dt); steer(S, u); if (S.land) wallGuard(S, u); move(S, u, dt); updatePlanes(S, u, dt); }
  for (const u of S.ships){ if (!alive(u)) continue; if (u.fort){ fortTick(S, u, dt); continue; } aimAndFire(S, u, dt); secondaries(S, u, dt); damageTick(S, u, dt); }
  // shells landing this step
  const land = [], keep = [];
  for (const sh of S.shells) (S.t + dt >= sh.t0 + sh.tof ? land : keep).push(sh);
  S.shells = keep;
  // Both sides' shells land before anyone corrects her aim. Judging each salvo as it landed let the ship listed first correct before
  // the enemy's shells, falling in the same step, had put her under fire; the enemy always corrected under fire.
  const done = S.set.rules >= 2 ? [] : null;
  for (const sh of land) impact(S, sh, done);
  if (done) for (const sv of done) spotSalvo(S, sv);
  if (S.set.torpedoes !== 'off'){ if (S.tick % 4 === 0 && !S.fort) for (const u of S.ships) if (u.torp) torpAI(S, u); torpTick(S, dt); } else if (S.flights) torpTick(S, dt);
  if (S.flights) airTick(S, dt);
  smokeTick(S, dt); if (S.fort) goalTick(S, dt);
  for (const u of S.ships) if (u.target) mend(u);
  S.t += dt; S.tick++;
  for (const u of S.ships) if (u.sunk && !u.gone && S.t - u.sinkStart > u.sinkDur + 20) u.gone = true;
  if (S.tick % 20 === 0) checkEnd(S);
}
// Re-run a battle from its replay record up to `ticks` steps (or to the end)
function replayBattle(rec, ticks){
  const S = makeBattle(JSON.parse(JSON.stringify(rec.sc)), recordSet(rec), rec.seed);
  const ords = rec.orders.slice(); let k = 0;
  const lim = ticks ?? rec.ticks ?? 1e9;
  while (!S.over && S.tick < lim){ while (k < ords.length && ords[k].tick <= S.tick){ const o = ords[k++]; const u = S.ships[o.id]; if (u && alive(u)){ S.orders.push(o); applyOrder(S, u, o.o); } } simStep(S); }
  return S;
}
const replayRecord = S => ({v:1, sc:S.scSrc || S.sc, set:S.set, seed:S.seed, orders:S.orders, ticks:S.tick});
// Order-independent fingerprint of the state, for determinism checks
function simHash(S){ let h = 2166136261; const add = x => { const s = typeof x === 'number' ? x.toFixed(4) : String(x); for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } };
  add(S.t); S.ships.forEach(u => { add(u.x); add(u.y); add(u.hdg); add(u.v); add(u.dmg.flood); add(u.dmg.hp.join()); add(u.st.fired); add(u.st.hits); add(u.sinking); }); if (S.torpN){ add(S.torpN); S.torps.forEach(q => { add(q.x); add(q.y); }); } if (S.squalls) S.squalls.forEach(p => { add(p.x); add(p.y); add(p.r); }); if (S.wx){ add(S.vis.A); add(S.wind); add(S.windV); add(S.seaF); add(S.dark); } if (S.fort){ S.fort.turrets.forEach(t => { add(t.ok); add(t.jamT); add(t.ap); }); add(S.fort.fort.cond); add(S.goal ? S.goal.busy : 0); } add(S.hits.length); if (S.flights) S.flights.forEach(f => { add(f.x); add(f.y); add(f.z); add(liveIn(f).length); add(armedIn(f).length); add(S.raids[f.rd].st.bombHits); }); return (h >>> 0).toString(16); }

// ---------- Battle: scenario ships and historical scenarios ----------
// Provisional stand-ins: ships the historical scenarios need that are not yet sourced templates. Their figures are
// approximate general-knowledge values and are tagged as provisional everywhere; Phase 3 batches replace them.
function provShip(baseId, snap, patch, meta){
  const d = merge(TEMPLATES.find(t => t.id === baseId).make(snap), clone(patch));
  ['aa', 'radar'].forEach(k => { if (patch[k]) d[k] = clone(patch[k]); });
  if (patch.main && patch.main.turrets) d.main.turrets = clone(patch.main.turrets);
  d.meta = Object.assign({template:null, snap:null, provisional:true, label:meta.name + ' (provisional)'}, meta);
  return d;
}
const NO_AIR = {plane:'none', count:0, cat:'none', catTurret:2};
const PROV = {
};
// Repulse as she was late in 1941, built from Hood's plan with her own main figures (Wikipedia, HMS Repulse (1916)). Bulged beam, turret places, fine hull figures
// and the pom-pom and light gun numbers are estimates. Her triple 4-inch mounts are left out
// Yamato, 7 April 1945: 119 torpedo planes and 60 dive bombers reached the force in all. Three waves; most of the torpedo planes that went for Yamato came from port
const AA45 = 2.2; // times the anti-aircraft fire of the Japanese ships, so that about ten planes are lost, as in the real battle
const RAIDS45 = (F, Y, C) => [
  {side:'B', type:'corsair', skill:'regular', name:'Bunker Hill, fighters', flights:[F(1, 5, Y, -1, 60, 170), F(1.2, 5, C, 1, 60, 150), F(3, 4, 'Hamakaze', 1, 80, 120)]},
  {side:'B', type:'helldiver', load:'us1000ap', skill:'veteran', name:'Bennington and Hornet, bombs', flights:[F(1.5, 6, Y, -1, 150, 160), F(2.5, 5, Y, -1, 120, 150), F(4, 5, C, 1, 120, 140, 'elite'), F(5, 5, 'Suzutsuki', -1, 90, 120, 'elite')]},
  {side:'B', type:'hellcatb', skill:'regular', name:'Hornet and Bennington, fighter-bombers', flights:[F(2, 5, 'Hamakaze', 1, 120, 110, 'elite'), F(6, 5, 'Isokaze', 1, 100, 200, 'elite'), F(7, 4, 'Suzutsuki', -1, 110, 80, 'elite'), F(11, 5, C, -1, 110, 150, 'elite')]},
  {side:'B', type:'avenger', skill:'regular', name:'Hornet, Bennington and San Jacinto, torpedoes', flights:[F(4, 4, Y, -1, 60, 130, 'green'), F(4.3, 4, Y, -1, 85, 125, 'green'), F(6, 5, C, 1, 70, 200, 'veteran'), F(6.4, 5, C, -1, 70, 120, 'veteran'), F(5, 5, 'Hamakaze', 1, 80, 230, 'elite'), F(5.2, 4, 'Hamakaze', -1, 80, 130, 'elite')]},
  {side:'B', type:'avenger', skill:'regular', name:'Bunker Hill and Belleau Wood, torpedoes', flights:[F(8, 5, Y, -1, 70, 110, 'green'), F(9, 5, C, 1, 90, 210, 'veteran'), F(13, 4, 'Isokaze', 1, 80, 230, 'veteran'), F(14, 4, 'Suzutsuki', -1, 80, 90)]},
  {side:'B', type:'hellcat', skill:'regular', name:'Essex and Bataan, fighters', flights:[F(25, 5, Y, -1, 70, 160), F(25.3, 4, 'Fuyuzuki', -1, 80, 140)]},
  {side:'B', type:'helldiver', skill:'veteran', name:'Essex, bombs', flights:[F(26, 6, Y, -1, 100, 150), F(27, 6, Y, 1, 140, 180)]},
  {side:'B', type:'corsairb', skill:'regular', name:'Essex, fighter-bombers', flights:[F(29, 5, 'Kasumi', -1, 110, 90, 'elite'), F(34, 5, 'Isokaze', 1, 100, 210, 'elite'), F(36, 4, C, 1, 120, 170, 'elite')]},
  {side:'B', type:'avenger', skill:'regular', name:'Essex and Bataan, torpedoes', flights:[F(30, 5, C, 1, 80, 210, 'veteran'), F(31, 5, 'Kasumi', -1, 80, 100, 'elite'), F(32, 4, C, -1, 80, 120, 'veteran'), F(46, 5, Y, -1, 65, 130), F(46.3, 5, Y, -1, 90, 120, 'veteran')]},
  {side:'B', type:'corsair', skill:'regular', name:'Yorktown and Intrepid, fighters', flights:[F(55, 5, Y, -1, 70, 140), F(55.3, 4, Y, 1, 80, 200), F(57, 4, 'Kasumi', -1, 80, 120)]},
  {side:'B', type:'helldiver', skill:'veteran', name:'Intrepid and Yorktown, bombs', flights:[F(56, 6, Y, -1, 110, 150), F(66, 6, C, 1, 100, 190, 'elite'), F(68, 6, 'Kasumi', -1, 90, 110, 'elite'), F(84, 7, Y, 1, 120, 170)]},
  {side:'B', type:'hellcatb', skill:'regular', name:'Yorktown and Langley, fighter-bombers', flights:[F(62, 6, 'Kasumi', -1, 100, 100, 'elite'), F(79, 6, 'Isokaze', 1, 110, 200, 'elite')]},
  {side:'B', type:'avenger', skill:'regular', name:'Intrepid and Langley, torpedoes', flights:[F(57, 5, Y, -1, 60, 130, 'elite'), F(57.3, 5, Y, -1, 85, 120, 'elite'), F(65, 4, Y, -1, 75, 110, 'veteran'), F(70, 5, C, 1, 80, 200, 'veteran')]},
  {side:'B', type:'avenger', skill:'elite', name:'Yorktown, torpedoes', flights:[F(90, 4, Y, 1, 80, 230), F(98, 5, Y, -1, 80, 120), F(98.3, 4, Y, 1, 95, 220)]}];
const repulse41 = () => provShip('hood', '1941', {year:1941, buildYear:1916, hull:{L:242, B:27.5, T:9, F:6.2, cb:0.55, bulge:2.4}, mach:{shp:112000}, main:{turrets:[tur(0.2, 0, 1), tur(0.27, 1, 1), tur(0.8, 0, -1)]}, sec:{type:'none', count:0}, torp:0,
  aa:{uk_a4:6, uk_pp8:3, uk_20:6}, armor:{belt:229, upper:152, deck:89, turret:229, barbette:178, ct:254}, radar:['uk284']}, {name:'HMS Repulse', cls:'Renown class'});
const named = (d, name, extra) => { d.meta = Object.assign({}, d.meta, {name}, extra || {}); return d; };
const tplShip = (id, snap, name) => { const d = TEMPLATES.find(t => t.id === id).make(snap); return named(d, name || d.meta.name); };
// A line of ships in line ahead from a lead position, followers astern along the reverse course
function line(ships, x, y, hdg, kn, div, gap, extra){
  const h = hdg * Math.PI / 180;
  return ships.map((d, i) => Object.assign({d, name:d.meta.name, key:d.meta.key || null, x:x - Math.sin(h) * gap * i, y:y - Math.cos(h) * gap * i, hdg, kn, div, spacing:gap, provisional:!!d.meta.provisional}, extra ? extra(d, i) : {}));
}
const polar = (brg, r) => [Math.sin(brg * Math.PI / 180) * r, Math.cos(brg * Math.PI / 180) * r];
// The ships of the "what if" battle, each set in this one place. When a 1918 version of Nassau is built, change her date here and her line in
// "omitted" below, then run tests/check_battles.py --update and tests/check_whatif.py --trial.
const TAIL18 = {newyork:'1918', texas:'1918', nassau:'1916', moltke:'1918', seydlitz:'1918', vondertann:'1918'}, tail18 = (id, name) => tplShip(id, TAIL18[id], name);
// fiction: the label for a battle that never happened, shown on the setup screen, on every card, in the menu and in the report. open, after: the cards
// before and after it. you: the ship the player starts with.
const SCENARIOS = [
  {id:'jutland', name:'Jutland: the run to the south', date:'31 May 1916', start:'15:48', light:'noon', sea:1, wind:135, windV:5.1, limit:75 * 60, // direction from Beatty's despatch; strength is an estimate
  
   blurb:'Beatty\'s battlecruisers and the four fast Queen Elizabeths of the 5th Battle Squadron against Hipper\'s five battlecruisers. The Germans have the better light; British cordite handling makes turret hits dangerous.',
   omitted:'Light cruisers and destroyers (and their torpedo attacks) are not modeled yet. The 5th Battle Squadron starts about 13 km astern, as it did after missing Beatty\'s turn.',
   vis:{A:17000, B:19000}, sides:{A:{name:'Royal Navy', nation:'UK'}, B:{name:'High Seas Fleet', nation:'DE'}},
   build(){ const [lx, ly] = polar(262, 16800), [bx, by] = [lx - 5000, ly + 12000];
     return {A:[...line([tplShip('lion', '1916'), tplShip('princessroyal', '1916'), tplShip('queenmary', '1916'), tplShip('tiger', '1916'), tplShip('newzealand', '1916'), tplShip('indefatigable', '1916')], lx, ly, 150, 25, '1BCF', 600, () => ({training:'green'})),
                 ...line([tplShip('barham', '1916'), tplShip('valiant', '1916'), tplShip('warspite', '1915'), tplShip('malaya', '1916')], bx, by, 120, 24, '5BS', 600, () => ({training:'veteran'}))],
             B:line([tplShip('lutzow', '1916'), tplShip('derfflinger', '1916'), tplShip('seydlitz', '1916'), tplShip('moltke', '1916'), tplShip('vondertann', '1916')], 0, 0, 145, 18, 'ISG', 700, () => ({training:'veteran'}))}; }},
  // FICTION. Only Moltke's breakdown, the broken cable, the water in her and the sailing of Texas are real: claude/research-texas-april-1918.md
  {id:'april1918', name:'What if? The tail of the line', date:'25 April 1918', start:'05:30', light:'morning', sea:1, wind:225, windV:5, limit:60 * 60, play:['A'], you:'USS Texas', fiction:'This battle never happened.',
   goal:{stop:'SMS Moltke', kn:5}, // 5 knots is a game value: on 24 April she could make about 4, and had to be towed
   blurb:'The German battlecruiser Moltke really broke down at sea that week, and the American battleships really went out to look for her fleet. They never met. Here they do. You command Texas, second in line behind New York. Stop Moltke within the hour: sink her, slow her to less than 5 knots, or silence her big guns.',
   omitted:'Made up: the meeting, the places, the courses and the weather. No record of the wind, sea or visibility at Texas that morning was found. The ships are drawn as in November 1918, but Nassau as in 1916. In April Texas had no pilot house, open mast tops and no aircraft platform. Nassau was probably at sea that day. Moltke starts with 2,000 tons of water in her and makes 11 knots at most. Florida and Delaware are still coming up astern. Oldenburg, Derfflinger, Hindenburg and all cruisers and destroyers are left out.',
   open:['On 24 April 1918 the German fleet was at sea, and the Grand Fleet went out to find it. Texas sailed at three in the afternoon, in fog. This part is true.',
     'The German battlecruiser Moltke had broken down and was being towed home. That night the cable broke, and it took an hour to fix. This part is true too.',
     '<strong>From here on, the story is made up.</strong> Say it took five hours. At sunrise New York and Texas might have found her.',
     'You command Texas. New York leads, and she takes your orders too. Moltke has 2,000 tons of water in her. Stop her within an hour: sink her, slow her to less than 5 knots, or silence her big guns. After that the main fleets arrive.'],
   after:['<strong>What really happened:</strong> nothing. Texas reached her place at five in the morning and waited. The Germans had gone by. Her admiral thought they had missed them by about four hours.',
     'That evening a British submarine, E42, hit Moltke with a torpedo. She still got home.',
     'It was the German fleet\'s last big trip into the North Sea. Seven months later Texas saw Moltke at last, on her way to be interned.'],
   vis:{A:20000, B:20000}, sides:{A:{name:'U.S. Navy', nation:'US'}, B:{name:'High Seas Fleet', nation:'DE'}},
   build(){ const [bx, by] = polar(60, 17000), [cx, cy] = polar(170, 5000);
     return {A:line([tail18('newyork', 'USS New York'), tail18('texas', 'USS Texas')], 0, 0, 120, 20, '6BS', 600, () => ({training:'regular'})),
             B:[...line([tail18('nassau'), tail18('moltke')], bx, by, 170, 10, 'TOW', 700, (d, i) => i ? {training:'veteran', start:{flood:2000, speedCap:11}} : {training:'veteran'}),
                 ...line([tail18('seydlitz'), tail18('vondertann')], bx + cx, by + cy, 350, 22, 'ISG', 700, () => ({training:'veteran'}))]}; }},
  {id:'denmark', name:'Denmark Strait', date:'24 May 1941', start:'05:52', light:'morning', sea:2, wind:0, windV:8.2, limit:60 * 60, // Prince of Wales: north, force 4 to 5, at midnight
  
   blurb:'Hood and the new Prince of Wales close the Bismarck at a fine angle, so their after turrets cannot bear at first. Hood\'s thin deck is exposed to plunging fire at long range, and her worn engines give her 28.8 knots at best, slower than Bismarck.',
   omitted:'Prinz Eugen leads Bismarck, as she did; she never came within torpedo range. Norfolk and Suffolk were about 15 miles off and the British destroyers had been detached, so they are left out. Prince of Wales follows Hood in line ahead rather than on her quarter.',
   vis:{A:30000, B:30000}, sides:{A:{name:'Royal Navy', nation:'UK'}, B:{name:'Kriegsmarine', nation:'DE'}},
   build(){ const [hx, hy] = polar(145, 23600);
     return {A:line([tplShip('hood', '1941'), tplShip('pow', '1941')], hx, hy, 300, 28, 'H', 800, (d, i) => i ? {training:'green'} : {training:'regular', start:{speedCap:28.8}}), B:[...line([tplShip('bismarck', '1941')], 0, 0, 220, 28, 'B', 800), ...line([smallShip('prinz_eugen')], ...polar(220, 1500), 220, 28, 'PE', 800, () => ({screen:true, station:{on:'Bismarck', fwd:1500, stbd:0}}))]}; }},
  {id:'riverplate', name:'River Plate', date:'13 December 1939', start:'06:18', light:'morning', sea:1, wind:130, windV:9.3, limit:90 * 60, allCount:true, // a fresh breeze from the south-east; force 5 is an estimate
  
   blurb:'Commodore Harwood\'s three cruisers find the Admiral Graf Spee at sunrise and split up to attack from two sides. Her 28 cm guns outrange and outweigh theirs, but she has only two turrets for three targets.',
   omitted:'Start: 06:18, as Graf Spee opened fire. The opening range (18.1 km to Ajax) and the courses are from accounts of the battle; bearings, Exeter\'s place and Graf Spee\'s course are read off the 1940 British track chart. Ship spacing, Exeter\'s speed, the 35 km visibility and the wind\'s strength are estimates. Graf Spee has no aircraft: hers was broken. Her early radar is not counted. The British aircraft and Harwood\'s withdrawal at 07:40 are left out. Every ship counts toward the result.',
   vis:{A:35000, B:35000}, sides:{A:{name:'Royal Navy', nation:'UK'}, B:{name:'Kriegsmarine', nation:'DE'}},
   build(){ const [ax, ay] = polar(136, 18100);
     return {A:[...line([smallShip('ajax', 'HMS Ajax'), smallShip('achilles', 'HMS Achilles')], ax, ay, 60, 14, '1D', 700), ...line([smallShip('exeter', 'HMS Exeter')], ax - 1700, ay + 200, 280, 18, 'EX', 700)],
             B:line([smallShip('graf_spee')], 0, 0, 115, 24, 'GS', 700)}; }},
  {id:'victorious', name:'Bismarck: the first air attack', date:'24 May 1941', start:'23:54', light:'dusk', sea:3, wind:315, windV:12, limit:40 * 60, cloud:460, play:['B'], // cloud and light from kbismarck.com article2; wind and sea strength are estimates
   air:'8 Swordfish', goal:{ship:'Bismarck', kn:24, jam:'The rudder is jammed: Bismarck can no longer steer, and the Home Fleet will find her in the morning.', slow:'Bismarck can make only # knots, too slow to shake off the Home Fleet.', free:'Bismarck keeps her speed and steams on toward France.'},
   blurb:'You command Bismarck. Eight Swordfish from the new carrier Victorious come in at sunset, led by Eugene Esmonde. Most of the crews had never made a torpedo attack. In the real attack one torpedo hit the armor belt and did little harm.',
   omitted:'A ninth plane lost touch in the cloud and is left out, as are the Fulmar fighters that watched. Bismarck\'s course is an estimate. Damage from Denmark Strait counts only as a lower top speed, 28 knots.',
   vis:{A:18000, B:18000}, sides:{A:{name:'Fleet Air Arm', nation:'UK'}, B:{name:'Kriegsmarine', nation:'DE'}},
   build(){ return {A:[], B:line([tplShip('bismarck', '1941')], 0, 0, 180, 27, 'B', 800, () => ({start:{speedCap:28}})), raids:[{side:'A', type:'swordfish', target:'Bismarck', skill:'green', name:'825 Squadron, HMS Victorious', flights:[{t:0, n:3, brg:75, r:9500, sd:-1, ang:80}, {t:70, n:1, brg:80, r:9500, sd:1, ang:50}, {t:110, n:1, brg:70, r:9500, sd:1, ang:130}, {t:190, n:1, brg:75, r:9500, sd:-1, ang:45}, {t:210, n:2, brg:80, r:9500, sd:-1, ang:125}]}]}; }},
  {id:'arkroyal', name:'Bismarck: the hit on the rudder', date:'26 May 1941', start:'20:47', light:'overcast', sea:4, wind:315, windV:17.5, limit:60 * 60, cloud:213, play:['B'], // cloud base 700 ft, times and sides: Ark Royal's report, London Gazette 38098, page 4863
   air:'15 Swordfish', goal:{ship:'Bismarck', kn:17, jam:'The rudder is jammed: Bismarck can no longer steer for France, and the Home Fleet closes in.', slow:'Bismarck can make only # knots, and the Home Fleet will catch her.', free:'Bismarck can still steer and still has her speed. By morning she is under the cover of the Luftwaffe.'},
   blurb:'You command Bismarck, a day short of safety. Fifteen Swordfish from Ark Royal drop out of low cloud in ones, twos and fours, from both sides. In the real attack two or three torpedoes hit; one jammed the rudders. Can you save them?',
   omitted:'The attack took 38 minutes; here the groups follow each other faster. The cruiser Sheffield, which showed the planes the way, is left out. Wind direction and Bismarck\'s course are estimates.',
   vis:{A:14000, B:14000}, sides:{A:{name:'Fleet Air Arm', nation:'UK'}, B:{name:'Kriegsmarine', nation:'DE'}},
   build(){ const F = (t, n, sd, ang, brg) => ({t, n, sd, ang, brg, r:9000}); return {A:[], B:line([tplShip('bismarck', '1941')], 0, 0, 120, 21, 'B', 800, () => ({start:{speedCap:28}})), raids:[{side:'A', type:'swordfish', target:'Bismarck', skill:'regular', name:'810, 818 and 820 Squadrons, HMS Ark Royal', flights:[F(0, 3, -1, 90, 0), F(20, 1, -1, 85, 5), F(170, 2, 1, 90, 245), F(240, 1, -1, 45, 20), F(420, 4, -1, 80, 10), F(620, 2, 1, 50, 215), F(740, 2, 1, 90, 240)]}]}; }},
  {id:'forcez', name:'Prince of Wales and Repulse', date:'10 December 1941', start:'11:14', light:'noon', sea:1, wind:45, windV:4, limit:130 * 60, play:['A'], // times, courses, heights and groups: report in the London Gazette 38214, page 1239; wind, sea and visibility are estimates
   air:'59 bombers', blurb:'You command Force Z off Malaya, without a single fighter overhead. Bombers from Indochina come in waves: level bombers from 10,000 feet, then torpedo planes from both sides at once. Both ships were sunk in a little over two hours, the first capital ships lost at sea to aircraft alone.',
   omitted:'The waves come at their real times, so use the fast clock between them. Repulse is a stand-in with approximate figures. Prince of Wales is her May 1941 version; her anti-aircraft fire is cut by a quarter for the broken radars and bad pom-pom ammunition of that day. The three destroyers are left out, and so is one bombing attack at 11:58.',
   vis:{A:28000, B:28000}, sides:{A:{name:'Royal Navy', nation:'UK'}, B:{name:'Imperial Japanese Navy', nation:'JP'}},
   build(){ const W = 'HMS Prince of Wales', E = 'HMS Repulse', F = (min, n, target, sd, ang, brg, skill) => ({t:min * 60, n, target, sd, ang, brg, r:16000, skill}); // skill: set by group so that each ship is hit about as often as she was
     return {B:[], A:line([named(tplShip('pow', '1941'), W), named(repulse41(), E)], 0, 0, 95, 20, 'Z', 900, (d, i) => i ? {} : {aaK:0.75}), raids:[
       {side:'B', type:'nellb', load:'jp250', skill:'regular', name:'Mihoro Air Group, bombs', flights:[F(0, 8, E, 1, 5, 60)]},
       {side:'B', type:'nell', skill:'green', name:'Genzan Air Group, torpedoes', flights:[F(24, 5, W, -1, 70, 20, 'veteran'), F(24.3, 4, W, -1, 85, 10, 'regular'), F(35, 4, E, 1, 65, 150, 'green'), F(35.3, 4, E, -1, 65, 30, 'green')]},
       {side:'B', type:'betty', skill:'regular', name:'Kanoya Air Group, torpedoes', flights:[F(62, 3, W, 1, 70, 160, 'elite'), F(62.2, 3, W, 1, 85, 170, 'veteran'), F(64, 5, E, 1, 60, 150, 'green'), F(64.2, 5, E, -1, 60, 30, 'regular'), F(66, 5, E, -1, 80, 20, 'green'), F(66.2, 5, E, 1, 80, 170, 'green')]},
       {side:'B', type:'nellb', load:'jp500', skill:'regular', name:'Mihoro Air Group, second bombing', flights:[F(87, 8, W, -1, 10, 60)]}]}; }},
  {id:'yamato45', name:'Yamato\'s last voyage', date:'7 April 1945', start:'12:32', light:'overcast', sea:2, wind:270, windV:4, limit:150 * 60, cloud:914, play:['A'], // cloud, planes by group and losses: Task Force 58's report of 18 June 1945; wind and ring: interrogation of Cdr Miyamoto, USSBS No. 133; hits and times: NHHC H-Gram 044-3; sea and visibility are estimates
   air:'240 planes', goal:{ship:'Yamato', last:{min:111, planes:10, rest:4, of:8}},
   blurb:'You command Yamato, the light cruiser Yahagi and seven destroyers on the way to Okinawa, on a voyage few expected to survive. There are no fighters overhead, and the planes of ten carriers are coming. You cannot win. How long can you keep her afloat? In the real battle 1 hour 51 minutes; more than 4,000 of the men in these ships died, and 12 American airmen.',
   omitted:'The waves come at about their real times, so use the fast clock between them. Which group went for which ship is partly an estimate. Of 386 planes sent, 240 are here: Hancock\'s never found the force, and about half of the fighters are left out. Some fighters strafe and some carry bombs; their rockets are not counted. An escort that can hardly move, or can\'t steer, counts as lost, as Isokaze and Kasumi were scuttled by their own side. The destroyer Asashimo had fallen behind with engine trouble and was lost alone. Kasumi was of an older class and uses the Kagerō figures. Yamato\'s main guns fired incendiary shells at the planes, with little effect; here they stay silent. The ships\' anti-aircraft fire is set so that about ten planes are lost, as in the real battle.',
   vis:{A:20000, B:20000}, sides:{A:{name:'Imperial Japanese Navy', nation:'JP'}, B:{name:'U.S. Navy', nation:'US'}},
   build(){ const Y = 'Yamato', C = 'Yahagi', F = (min, n, target, sd, ang, brg, skill) => ({t:min * 60, n, target, sd, ang, brg, r:18000, skill}), ring = (key, name, brg, cls) => { const d = smallShip(key, name); if (cls) d.meta.cls = `Kagerō, for ${cls} class`; const [e, n] = polar(brg, 1500), h = 205 * Math.PI / 180, fwd = Math.cos(brg * Math.PI / 180) * 1500, stbd = Math.sin(brg * Math.PI / 180) * 1500; return line([d], fwd * Math.sin(h) + stbd * Math.cos(h), fwd * Math.cos(h) - stbd * Math.sin(h), 205, 24, 'E' + brg, 400, () => ({screen:true, aaK:AA45, station:{on:Y, fwd, stbd}})); };
     return {B:[], A:[...line([tplShip('yamato', '1945')], 0, 0, 205, 24, 'Y', 800, () => ({aaK:AA45})), ...ring('jp_agano', C, 0), ...ring('jp_kagero', 'Isokaze', 45), ...ring('jp_kagero', 'Hamakaze', 90), ...ring('jp_kagero', 'Yukikaze', 135), ...ring('jp_akizuki', 'Fuyuzuki', 180), ...ring('jp_suzutsuki', 'Suzutsuki', 225), ...ring('jp_kagero', 'Kasumi', 270, 'Asashio'), ...ring('jp_hatsuharu', 'Hatsushimo', 315)], raids:RAIDS45(F, Y, C)}; }},
  {id:'surigao', name:'Surigao Strait', date:'25 October 1944', start:'03:52', light:'night', sea:0, wind:120, windV:3.1, limit:45 * 60, apShare:0.25, // West Virginia's action report
  
   blurb:'Six old American battleships, five of them Pearl Harbor veterans, cross the T of Yamashiro at night. Three have the new Mk 8 fire-control radar; Yamashiro is already damaged by torpedoes.',
   omitted:'Destroyer Squadron 56 attacks in three sections as the battle line opens fire; its start positions are estimates. Fusō (already sunk), Mogami, Shigure, the Allied cruisers and the other destroyers are not modeled. The US ships were loaded mostly with bombardment shells, so armor-piercing rounds are limited and the battle line fires slowly, in half salvos.',
   vis:{A:5500, B:7000}, pace:{A:50}, sides:{A:{name:'U.S. Navy', nation:'US'}, B:{name:'Imperial Japanese Navy', nation:'JP'}},
   build(){ return {A:line([tplShip('westvirginia', '1944'), tplShip('maryland', '1944'), tplShip('mississippi', '1944'), tplShip('tennessee', '1944'), tplShip('california', '1944'), tplShip('pennsylvania', '1944')], 2500, 21000, 90, 15, 'BL', 914).concat(
                      [[['USS Bryant', 'USS Halford', 'USS Robinson'], 4200, 9000, 190, 0], [['USS Heywood L. Edwards', 'USS Leutze', 'USS Bennion'], -4200, 9000, 170, 30], [['USS Newcomb', 'USS Richard P. Leary', 'USS Albert W. Grant'], 1200, 13500, 180, 180]]
                        .flatMap(([names, x, y, h, at], i) => line(names.map(n => smallShip('us_fletcher', n)), x, y, h, 25, 'D56-' + (i + 1), 350, () => ({screen:true, torpAt:at, station:{fwd:i === 1 ? -3500 : 3500, stbd:4500}})))),
                    B:line([tplShip('yamashiro', '1944')], 0, 0, 0, 12, 'Y', 800, () => ({apShare:0.67, start:{flood:1800, speedCap:16, press:420}}))}; }},
  {id:'guadalcanal', name:'Guadalcanal: the night battleship action', date:'14–15 November 1942', start:'00:00', light:'night', sea:0, wind:170, windV:3.6, limit:40 * 60, // ONI combat narrative
  
   blurb:'Washington and South Dakota against Kirishima off Savo Island. South Dakota is lit up and under fire; Washington, unseen, closes to 8,400 yards and fires by radar from the darkness.',
   omitted:'The Japanese cruisers Atago and Takao and all destroyers are not modeled. South Dakota\'s electrical failure came about 27 minutes earlier, so it is not part of this phase.',
   vis:{A:5500, B:5500}, sides:{A:{name:'U.S. Navy', nation:'US'}, B:{name:'Imperial Japanese Navy', nation:'JP'}},
   build(){ const sd = tplShip('southdakota', '1942'); const [sx, sy] = polar(235, 4600), [wx, wy] = polar(188, 7680);
     const kir = tplShip('kirishima', '1942');
     return {A:[...line([tplShip('washington', '1942')], wx, wy, 290, 26, 'W', 800), ...line([sd], sx, sy, 292, 26, 'SD', 800)], B:line([kir], 0, 0, 130, 18, 'K', 800, () => ({apShare:0.23}))}; }},
  {id:'cherbourg', name:'Cherbourg: Texas and Arkansas against Battery Hamburg', date:'25 June 1944', start:'12:25', light:'noon', sea:0, wind:135, windV:4.1, limit:155 * 60, apShare:0.25, coast:'cherbourg', play:['A'], // wind: Quincy's log; share of armor-piercing shells: not found, an estimate

   blurb:'Keep the four 24 cm guns of Battery Hamburg busy until 15:00, so that they leave the smaller ships alone, and bring both old battleships home. Close and steady, you shoot better, and so do they. Turning, smoke and distance keep you alive. The destroyers must stay within the battery\'s reach. Destroying a gun is a bonus.',
   omitted:'The five minesweepers and the mines are not in this battle yet, nor are the smaller batteries near by. No track chart was found, so the starting places are worked out from ranges and bearings. Who put the first gun out of action is disputed: most accounts say Texas, some a destroyer.',
   vis:{A:25000, B:25000}, sides:{A:{name:'Bombardment Group 2', nation:'US'}, B:{name:'Battery Hamburg', nation:'DE'}},
   build(){ const PAINT = {'USS O\'Brien':'1944obrien', 'USS Laffey':'1944laffey', 'USS Plunkett':'1944plunkett'}, ship = (name, cls) => smallShip(cls === 'Gleaves' ? 'us_gleaves' : 'us_sumner', name, PAINT[name]);
     const S14 = {AP:['14-inch AP Mark 16', 680.4, 792, 1.110], HE:['14-inch HC Mark 19', 578, 834, 1.095]}, S12 = {AP:['12-inch AP Mark 15', 394.6, 884, 1.240], HE:['12-inch HC Mark 16', 335.7, 914, 1.140]}; // weight, speed and drag fitted to the Navy's range tables
     const [ax, ay] = [10064, 13520], dd = (name, at, on, div, cls = 'Sumner') => line([ship(name, cls)], ax + at[0] + (on === 'USS Texas' ? 900 : 0), ay + at[1] + (on === 'USS Texas' ? 700 : 0), 270, 5, div, 400, () => ({pace:100, rounds:40, station:{on, at}}));
     return {A:[...line([tplShip('texas', '1944', 'USS Texas')], ax + 900, ay + 700, 270, 5, 'TX', 800, () => ({shells:S14, rounds:30, pace:175})), ...line([tplShip('arkansas', '1944', 'USS Arkansas')], ax, ay, 270, 5, 'AR', 800, () => ({shells:S12, rounds:15, pace:880})),
                 ...dd('USS Barton', [-1900, -1300], 'USS Arkansas', 'D1'), ...dd('USS O\'Brien', [-300, -1900], 'USS Texas', 'D2'), ...dd('USS Laffey', [-2600, -300], 'USS Arkansas', 'D3'), ...dd('USS Hobson', [1300, -1500], 'USS Texas', 'D4', 'Gleaves'), ...dd('USS Plunkett', [1500, -500], 'USS Texas', 'D5', 'Gleaves')],
             B:line([fortShip('hamburg')], 0, 0, 0, 0, 'BH', 0, () => ({open:240}))}; }}
];
function scenarioSpec(id, playerSide){
  const S0 = SCENARIOS.find(s => s.id === id), b = S0.build();
  return {id, name:S0.name, date:S0.date, start:S0.start, light:S0.light, sea:S0.sea, wind:S0.wind, windV:S0.windV, limit:S0.limit, vis:clone(S0.vis), pace:S0.pace ? clone(S0.pace) : undefined, apShare:S0.apShare, allCount:S0.allCount, coast:S0.coast ? coastOf(S0.coast) : undefined, events:clone(S0.events || []), cloud:S0.cloud, raids:b.raids, airOnly:b.raids && !(b.A.length && b.B.length) || undefined, goal:S0.goal,
    player:S0.play && !S0.play.includes(playerSide) ? S0.play[0] : playerSide || 'A', sides:{A:Object.assign({}, S0.sides.A, {ships:b.A}), B:Object.assign({}, S0.sides.B, {ships:b.B})}};
}
// Custom battle: two lines at a set range and bearing
function customSpec(o){
  const [ex, ey] = polar(o.bearing, o.range), gap = 700;
  // cruisers and destroyers sharing a side with bigger ships form their own division, 3.5 km ahead of the line
  const mk = (list, x, y, hdg, kn, side) => { const split = list.some(d => !d.small) && list.some(d => d.small), n = [0, 0], hr = hdg * Math.PI / 180;
    return list.map(d => { const sm = split && d.small ? 1 : 0, i = n[sm]++, gp = sm ? 400 : gap, a = sm * 3500 - gp * i;
      const same = d.small ? list.filter(o => o.small === d.small) : [];
      return Object.assign({d, name:d.meta.name + (same.length > 1 ? ' ' + (same.indexOf(d) + 1) : ''), x:x + Math.sin(hr) * a, y:y + Math.cos(hr) * a, hdg, kn, div:side + (sm + 1), spacing:gp, provisional:!!d.meta.provisional, training:o.training[side]}, sm ? {station:{fwd:3500, stbd:0}} : {}); }); };
  const only = !!(o.air && o.air.airOnly && o.air.side === 'B'), foes = only ? [] : o.B;
  return {id:'custom', name:only ? 'Air attack' : 'Custom battle', date:'', start:o.light === 'night' ? '23:00' : o.light === 'dusk' ? '19:30' : o.light === 'morning' ? '06:30' : '13:00', light:o.light, sea:o.sea, wind:o.wind ?? 225, windV:o.windV, rain:o.rain || 0, change:o.change ? 1 : undefined, day:o.change ? o.vis : undefined, report:true, mainOnly:o.mainOnly || undefined, cloud:o.cloud || undefined, raids:o.air ? [raidSpec(o.air)] : undefined, airOnly:only || undefined,
    limit:o.limit || 2 * 3600, vis:{A:lightVis(o.vis, o.light), B:lightVis(o.vis, o.light)}, player:'A', sides:{A:{name:o.nameA || 'Your fleet', ships:mk(o.A, 0, 0, o.courseA, o.speedA, 'A')}, B:{name:o.nameB || (only ? 'Enemy aircraft' : o.B.every(d => d.target) ? 'Target' : 'Enemy fleet'), ships:mk(foes, ex, ey, o.courseB, o.speedB, 'B')}}};
}

// ---------- Battle: 3D view ----------
// Every ship is drawn from the same procedural model as the designer. The scene uses a floating origin at the camera's
// focus (a ship, a shell or the action's center), so positions stay precise far from the start point.
const BT = {active:false, S:null, ui:'setup', speed:2, paused:true, acc:0, sel:-1, cam:'follow', camT:0, models:{}, parts:[], flashes:[], recoil:{}, rec:null, replay:null,
  setup:null, lastUI:0, F:[0, 0], prev:{}, shellCam:null, labels:true, plotZoom:1, plotBig:false, queue:[], cin:{t:0, i:0}, tracers:true, damage:true, dv:{}, shake:0, hitFlash:[], look:null, sway:false, knownT:{}, glassKey:''};
const shipKey = d => { const c = clone(d); c.meta = {t:d.meta.template, s:d.meta.snap}; return JSON.stringify(c); };
// One simple model per small class, drawn from its SMALL entry: hull, bridge, funnels, masts, guns, tubes
let GeoClass = null;
function smallModel(d){
  if (!GeoClass) GeoClass = buildShip(TEMPLATES[0].make(TEMPLATES[0].snaps[0].s), {}).static.constructor;
  const h = d.hull, L = h.L, m = SMALL[d.small], K = m.look, dark = [0.12, 0.13, 0.14], deckC = d.small === 'prinz_eugen' || K.teak ? [0.55, 0.45, 0.32] : [0.25, 0.27, 0.28], red = [0.37, 0.16, 0.14];
  const paint = (tag, p) => tag === 'hull' && p[1] < -0.3 ? red : K.col || [0.6, 0.63, 0.64], G = () => new GeoClass(paint), g = G(), N = 48;
  const fcl = K.fcl || [0, 0], dkY = f => deckAt(clamp(f, 0, 1), h) + (f < fcl[0] ? fcl[1] : 0), half = f => Math.max(0.04, halfWAt(clamp(f, 0, 1), h));
  // hull sections from bow (f = 0) to stern: keel, bilge, waterline, deck edge; the bow rakes forward above water
  const sect = (f, top) => { const w = half(f), fine = clamp(Math.min(f / 0.3, (1 - f) / 0.18), 0, 1), rake = Math.pow(clamp(1 - f / 0.12, 0, 1), 1.5), T = h.T * (f > 0.93 ? 1 - (f - 0.93) * 8 : 1);
    const x = y => xOf(f, L) + (y > 0 ? 0 : -K.bow * 0.9 * rake * (0.35 + 0.65 * -y / h.T)) - (y > 0 ? K.bow * 0.35 * rake * (1 - y / top) : K.bow * 0.35 * rake);
    return [[x(-T), -T, 0], [x(-T), -T, w * 0.62 * fine], [x(-T * 0.7), -T * 0.7, w * (0.35 + 0.6 * fine)], [x(0), 0, w * (0.55 + 0.43 * fine)], [x(top * 0.5), top * 0.5, w * (0.72 + 0.27 * fine)], [x(top), top, w]]; };
  const fs = []; for (let i = 0; i <= N; i++) fs.push(i / N);
  if (fcl[0]) fs.push(fcl[0] - 1e-4, fcl[0]); fs.sort((a, b) => a - b);
  for (let i = 0; i < fs.length - 1; i++){ const a = sect(fs[i], dkY(fs[i])), b = sect(fs[i + 1], dkY(fs[i + 1])), Z = (p, sd) => [p[0], p[1], p[2] * sd];
    for (const sd of [1, -1]) for (let j = 0; j < 5; j++) g.quad(Z(a[j], sd), Z(b[j], sd), Z(b[j + 1], sd), Z(a[j + 1], sd), 'hull', j < 2 ? [0, -1, sd * 0.4] : [0, 0, sd]);
    const e = a[5], f = b[5]; g.withMat([3, 0, 0.8, 1], () => g.quad([e[0], e[1], -e[2]], [f[0], f[1], -f[2]], f, e, deckC, [0, 1, 0])); }
  { const e = sect(1, dkY(1)); for (let j = 0; j < 5; j++) g.quad([e[j][0], e[j][1], -e[j][2]], e[j], e[j + 1], [e[j + 1][0], e[j + 1][1], -e[j + 1][2]], 'hull', [-1, 0, 0]); }
  const top = f => dkY(f), funnelTops = [];
  // deckhouses and bridge: [f, length, width, top above deck]; each block stands on the deck
  for (const [f, lx, lz, y] of K.tiers){ g.box(xOf(f, L), top(f) - 0.3, 0, lx, y + 0.3, Math.min(lz, half(f) * 1.7), 'super', {tx:0.94, tz:0.94});
    if (y > 4) g.box(xOf(f, L) + lx * 0.47, top(f) + y - 1.5, 0, 0.5, 0.8, Math.min(lz, half(f) * 1.7) * 0.86, dark); }
  if (K.tower){ const [f, w, y] = K.tower; g.box(xOf(f, L), top(f), 0, w * 1.4, y, w, 'super', {tx:0.75, tz:0.75}); g.box(xOf(f, L), top(f) + y, 0, 3.2, 2.4, 3.4, 'super'); g.tube([xOf(f, L), top(f) + y + 1.6, -3.6], [xOf(f, L), top(f) + y + 1.6, 3.6], 0.55, 0.55, 8, 'super'); }
  for (const [f, rr, y, ez] of K.funnels){ const x = xOf(f, L), y0 = top(f); g.cyl(x, y0, 0, rr * 1.05, rr, y, 18, 'funnel', {ez:ez > 1 ? 0.62 : 1, topCol:dark}); if (ez > 1) g.cyl(x, y0 + y, 0, rr * 1.08, rr * 0.9, 1.3, 18, dark, {ez:0.62}); funnelTops.push([x, y0 + y + 0.8, 0, rr]); }
  for (const [f, y] of K.masts){ const x = xOf(f, L), y0 = top(f); g.tube([x, y0, 0], [x - y * 0.03, y0 + y, 0], 0.28 * L / 150 + 0.06, 0.08, 6, 'mast'); g.tube([x - y * 0.02, y0 + y * 0.72, -y * 0.12], [x - y * 0.02, y0 + y * 0.72, y * 0.12], 0.07, 0.07, 5, 'mast'); }
  for (const [f, z] of K.mounts || []) for (const sd of [1, -1]) g.with(M4.T(xOf(f, L), top(f) + 0.2, sd * Math.min(z, half(f) - 1.6)), () => { g.cyl(0, 0, 0, 1.5, 1.4, 0.9, 12, 'super'); g.box(0, 0.9, 0, 2.6, 1.6, 2.6, 'turret', {tx:0.8}); for (const o of [-0.5, 0.5]) g.tube([1, 1.8, o], [5.2, 3.6, o], 0.13, 0.1, 6, 'metalgun'); });
  for (const [f, z] of K.singles || []) for (const sd of [1, -1]) g.with(M4.T(xOf(f, L), top(f), sd * Math.min(z, half(f) - 1.2)), () => { g.cyl(0, 0, 0, 0.7, 0.6, 1.1, 10, 'super'); g.box(0.4, 0.9, 0, 0.12, 1.3, 1.7, 'turret'); g.tube([-0.5, 1.5, 0], [3.9, 2.6, 0], 0.11, 0.08, 6, 'metalgun'); });
  if (K.cat){ const [f, y] = K.cat, x = xOf(f, L), y0 = top(f) + y - 5.4; g.cyl(x, top(f), 0, 1.3, 1.2, y0 - top(f), 14, 'super'); g.box(x, y0, 0, 15, 0.7, 1.3, 'super'); g.box(x, y0 + 1.3, 0, 8.5, 1.1, 1.0, 'super', {tx:0.8, tz:0.7}); for (const q of [0.4, 2.4]) g.box(x + 1.2, y0 + q + 1.1, 0, 1.8, 0.14, 11, 'super'); } // catapult with a biplane on it
  for (const [f, n, z] of K.tubes) for (const sd of z ? [1, -1] : [1]){ const y = top(f) + 0.9, z0 = z ? sd * Math.min(z, half(f) - 1.8) : 0; g.cyl(xOf(f, L), top(f), z0, 0.9, 0.9, 0.6, 10, 'super');
    for (let k = 0; k < n; k++) g.tube([xOf(f, L) - 3.4, y, z0 + (k - (n - 1) / 2) * 0.72], [xOf(f, L) + 3.4, y, z0 + (k - (n - 1) / 2) * 0.72], 0.32, 0.32, 8, 'metalgun'); }
  // guns: turrets on the cruiser, shielded single mounts on the destroyers
  const TW = K.twin, cal = m.gun.cal, bar = TW ? TW[3] / 0.88 : cal * 0.0254 * (cal > 6 ? 60 : 42), turrets = d.main.turrets.map(t => { const body = G(), guns = G(), n = tN(t, d), y = top(t.f) + t.sf * 3.1, mz = [];
    if (TW){ g.cyl(xOf(t.f, L), top(t.f) - 0.2, 0, TW[1] * 0.47, TW[1] * 0.47, t.sf * 3.1 + 0.7, 18, 'barbette'); body.box(-0.8, 0.5, 0, TW[0], TW[2], TW[1], 'turret', {tx:0.84, tz:0.84}); for (const o of [-TW[4], TW[4]]){ guns.tube([0, 0, o], [TW[3], 0, o], cal * 0.03, cal * 0.02, 8, 'metalgun'); mz.push([TW[3], 0, o]); } }
    else if (cal > 6){ g.cyl(xOf(t.f, L), top(t.f) - 0.2, 0, 3.1, 3.1, t.sf * 3.1 + 0.7, 18, 'barbette'); body.box(-0.8, 0.5, 0, 9.0, 2.5, 6.0, 'turret', {tx:0.82, tz:0.8}); for (const o of [-1.1, 1.1]){ guns.tube([0, 0, o], [bar * 0.88, 0, o], 0.26, 0.17, 8, 'metalgun'); mz.push([bar * 0.88, 0, o]); } }
    else { body.cyl(0, 0, 0, 0.7, 0.6, 1.0, 10, 'super'); body.box(0.7, 0.7, 0, 0.12, 1.5, 1.9, 'turret'); guns.tube([-0.6, 0, 0], [bar, 0, 0], 0.13, 0.09, 8, 'metalgun'); mz.push([bar, 0, 0]); }
    void n; return {body, guns, x:xOf(t.f, L), y, z:0, trun:TW ? [TW[0] * 0.28, 0.5 + TW[2] * 0.5, 0] : cal > 6 ? [2.6, 1.8, 0] : [0.3, 1.3, 0], muzzles:mz}; });
  const br = K.tiers.reduce((a, b) => b[0] < 0.45 && b[3] > a[3] ? b : a);
  return {static:g, turrets, radars:[], detail:G(), fine:null, inst:[], funnelTops, stations:[], bridgeTop:[xOf(br[0], L), top(br[0]) + br[3], 0]};
}
// The practice raft: a screen of light battens 140 by 40 feet (43 x 12 m, the US "battle raft") on timber floats, and the tug that tows it.
// The tow is drawn much shorter than a real one, so that both are in the picture. The tug's shape is an estimate.
const TUG_X = 230;
function raftModel(){
  if (!GeoClass) GeoClass = buildShip(TEMPLATES[0].make(TEMPLATES[0].snaps[0].s), {}).static.constructor;
  const G = () => new GeoClass(() => [0.6, 0.6, 0.58]), g = G(), wood = [0.50, 0.38, 0.24], batten = [0.80, 0.74, 0.62], wet = [0.25, 0.19, 0.13], gray = [0.42, 0.45, 0.47], black = [0.09, 0.09, 0.10], buff = [0.66, 0.55, 0.36], deck = [0.48, 0.40, 0.29], rope = [0.30, 0.25, 0.18];
  const W = 42.7, H = 12.2, y0 = 1.1;
  for (const z of [-4, -1.4, 1.4, 4]) g.box(0, -0.9, z, W + 3, 1.6, 1.0, wet);
  for (let i = 0; i <= 14; i++) g.box(-W / 2 + W * i / 14, 0.7, 0, 0.45, 0.4, 9.4, wood);
  for (let i = 0; i <= 8; i++){ const x = -W / 2 + W * i / 8; g.box(x, y0, 0, 0.3, H, 0.3, wood); for (const sd of [1, -1]) g.tube([x, y0, sd * 4.1], [x, y0 + H * 0.62, 0], 0.12, 0.12, 6, wood); }
  for (let i = 0; i <= 12; i++) g.box(0, y0 + 0.2 + (H - 0.5) * i / 12, 0.22, W, 0.32, 0.1, batten);
  for (let i = 0; i <= 42; i++) g.box(-W / 2 + W * i / 42, y0 + 0.2, -0.22, 0.32, H - 0.3, 0.1, batten);
  // towline, dipping under water between raft and tug
  { const a = [W / 2 + 1.5, 1], b = [TUG_X - 17, 2.6], N = 24, P = k => { const u = k / N; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 14 * u * (1 - u), 0]; }; for (let k = 0; k < N; k++) g.tube(P(k), P(k + 1), 0.09, 0.09, 5, rope, false); for (const sd of [1, -1]) g.tube([W / 2 - 1, 1, sd * 4], [W / 2 + 1.5, 1, 0], 0.09, 0.09, 5, rope, false); }
  // tug, 40 m
  { const L = 40, X = f => TUG_X + L * (0.5 - f), half = f => 4.4 * Math.min(1, Math.pow(Math.max(f, 0) / 0.32, 0.6)) * (f > 0.8 ? 1 - Math.pow((f - 0.8) / 0.2, 2) * 0.45 : 1) + 0.05, top = f => 2.0 + 2.0 * Math.pow(clamp(1 - f / 0.55, 0, 1), 1.6) + 0.3 * clamp((f - 0.8) / 0.2, 0, 1), N = 22;
    const S = f => [[X(f) - (f < 0.1 ? 1.2 * (1 - f / 0.1) : 0), -2.6, half(f) * 0.45], [X(f), 0, half(f) * 0.93], [X(f), top(f), half(f)], [X(f), top(f) + 0.8, half(f)]];
    for (let i = 0; i < N; i++){ const a = S(i / N), b = S((i + 1) / N), Z = (p, sd) => [p[0], p[1], p[2] * sd]; for (const sd of [1, -1]) for (let j = 0; j < 3; j++){ g.quad(Z(a[j], sd), Z(b[j], sd), Z(b[j + 1], sd), Z(a[j + 1], sd), j < 2 ? black : gray, [0, 0, sd]); if (j === 2) g.quad(Z(a[3], sd), Z(b[3], sd), Z(b[2], sd), Z(a[2], sd), gray, [0, 0, -sd]); }
      g.quad([a[2][0], a[2][1], -a[2][2]], [b[2][0], b[2][1], -b[2][2]], b[2], a[2], deck, [0, 1, 0]); }
    { const e = S(1); for (let j = 0; j < 3; j++) g.quad([e[j][0], e[j][1], -e[j][2]], e[j], e[j + 1], [e[j + 1][0], e[j + 1][1], -e[j + 1][2]], black, [-1, 0, 0]); }
    g.box(X(0.47), 2, 0, 15, 2.7, 4.8, gray); g.box(X(0.32), 4.7, 0, 4.2, 2.6, 4.0, gray); g.box(X(0.32) + 2.12, 5.9, 0, 0.08, 0.8, 3.4, black); for (const sd of [1, -1]) g.box(X(0.32), 5.9, sd * 2.02, 3.0, 0.8, 0.08, black); g.box(X(0.32), 7.3, 0, 4.8, 0.15, 4.6, black);
    g.cyl(X(0.52), 4.7, 0, 1.15, 1.05, 6.2, 18, buff, {topCol:black}); g.cyl(X(0.52), 10.1, 0, 1.12, 1.1, 0.9, 18, black);
    g.tube([X(0.4), 4.7, 0], [X(0.4) - 0.5, 17, 0], 0.16, 0.08, 6, buff); g.tube([X(0.4) - 0.3, 14, -1.6], [X(0.4) - 0.3, 14, 1.6], 0.06, 0.06, 5, buff);
    g.cyl(X(0.79), 2.1, 0, 0.35, 0.3, 1.1, 10, black); g.box(X(0.6), 4.7, 2.0, 5, 0.9, 1.5, batten, {tx:0.7}); }
  return {static:g, turrets:[], radars:[], detail:G(), fine:null, inst:[], funnelTops:[[TUG_X + 40 * (0.5 - 0.52), 11.2, 0, 1.1]], stations:[], bridgeTop:[0, y0 + H, 0]};
}
// ---- land ----
// The coast of the battle's map as two meshes, finer round the battery, in the map's own meters (x east, y up, z south). Colors, fields and woods are
// made up; only the outline and the heights come from the map. Hedged fields stand for the Cotentin's bocage.
function landMesh(S){
  const Q = S.land, gl = R.gl; if (Q.mesh) return Q.mesh; const f = S.fort, fx = f ? f.x : 0, fy = f ? f.y : 0, fine = f ? [fx - 3600, fy - 2600, fx + 3600, fy + 3400] : null, P = [], I = [];
  const patch = (x0, y0, x1, y1, st, skip, near) => { const nx = Math.ceil((x1 - x0) / st), ny = Math.ceil((y1 - y0) / st), D = new Float32Array((nx + 1) * (ny + 1)), H = new Float32Array((nx + 1) * (ny + 1)), id = new Int32Array((nx + 1) * (ny + 1)).fill(-1), at = (i, j) => j * (nx + 1) + i;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++){ const x = x0 + i * st, y = y0 + j * st, d = near ? Q.exact(x, y) : Q.dist(x, y), k = at(i, j); D[k] = d; H[k] = d < 0 ? Q.height(x, y, d) : -Math.min(40, 1 + d * 0.25); }
    const vert = (i, j) => { const k = at(i, j); if (id[k] >= 0) return id[k]; const hx = (H[at(Math.min(nx, i + 1), j)] - H[at(Math.max(0, i - 1), j)]) / (2 * st), hy = (H[at(i, Math.min(ny, j + 1))] - H[at(i, Math.max(0, j - 1))]) / (2 * st), n = Math.hypot(hx, 1, hy); id[k] = P.length / 7; P.push(x0 + i * st, H[k], -(y0 + j * st), -hx / n, 1 / n, hy / n, D[k]); return id[k]; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ if (Math.min(D[at(i, j)], D[at(i + 1, j)], D[at(i, j + 1)], D[at(i + 1, j + 1)]) > 0) continue; const cx = x0 + (i + 0.5) * st, cy = y0 + (j + 0.5) * st; if (skip && cx > skip[0] && cx < skip[2] && cy > skip[1] && cy < skip[3]) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); I.push(a, b, c, a, c, d); } };
  patch(Q.x0 - 200, Q.y0, Q.x1 + 200, Q.y1 + 200, 200, fine, false); if (fine) patch(...fine, 40, null, true);
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); return (Q.mesh = {vao, count:I.length, tris:I.length / 3});
}
function landProg(){
  if (R.progs.land) return R.progs.land;
  return (R.progs.land = R.mk(`#version 300 es
    in vec3 aPos, aN; in float aD; uniform mat4 uVP; uniform vec3 uOrg; out vec3 vW, vN; out vec2 vP; out float vD;
    void main(){ vW = aPos + uOrg; vN = aN; vP = aPos.xz; vD = aD; gl_Position = uVP * vec4(vW, 1.0); }`, `#version 300 es
    precision highp float; in vec3 vW, vN; in vec2 vP; in float vD; out vec4 o;
    ${GLSL_COMMON}
    void main(){
      vec3 n = normalize(vN); float d = -vD, px = length(uCam - vW) * 0.0009, slope = 1.0 - n.y;
      vec2 r = mat2(0.88, 0.47, -0.47, 0.88) * (vP + 34.0 * vec2(vnoise(vP / 300.0), vnoise(vP / 300.0 + 9.0))), q = r / vec2(125.0, 84.0), c = floor(q), f = abs(fract(q) - 0.5); float h = hash12(c), big = fbm(vP / 1100.0), small = fbm(vP / 45.0);
      vec3 field = h < 0.5 ? vec3(0.105, 0.140, 0.055) : h < 0.78 ? vec3(0.135, 0.160, 0.070) : h < 0.92 ? vec3(0.205, 0.190, 0.105) : vec3(0.150, 0.122, 0.085);
      field = mix(vec3(0.125, 0.150, 0.068), field, clamp(1.4 - px / 60.0, 0.0, 1.0)); field *= 0.85 + 0.3 * small;
      float hedge = max(smoothstep(0.5 - 8.0 / 125.0 - px / 125.0, 0.5 - 2.0 / 125.0, f.x), smoothstep(0.5 - 8.0 / 84.0 - px / 84.0, 0.5 - 2.0 / 84.0, f.y)) * clamp(1.3 - px / 28.0, 0.25, 1.0);
      vec3 wood = vec3(0.040, 0.062, 0.028) * (0.6 + 0.9 * small), col = mix(field, wood, max(hedge * 0.85, smoothstep(0.50, 0.58, big + slope * 1.6)));
      vec3 rock = vec3(0.235, 0.205, 0.165) * (0.6 + 0.8 * small); col = mix(col, rock, smoothstep(0.10, 0.26, slope) * 0.75 * smoothstep(420.0, 120.0, d));
      col = mix(mix(vec3(0.42, 0.37, 0.27), rock, smoothstep(0.35, 0.6, big)), col, smoothstep(25.0, 85.0, d + 30.0 * small));
      float sh = 0.80 + 0.35 * smoothstep(0.35, 0.65, fbm(vP / 2600.0 + uTime * 0.0012)); // cloud shadows
      vec3 l = uSunCol * max(dot(n, uSun), 0.0) * 1.35 * sh * (1.0 - 0.8 * uNight) + mix(uGround, uSky, 0.5 + 0.5 * n.y) * 0.75;
      o = outCol(fogApply(col * l, vW), 1.0); }`, ['aPos', 'aN', 'aD']));
}
function drawLand(S, common){ const gl = R.gl, m = landMesh(S), p = landProg(); common(p); gl.uniform3f(p.u.uOrg, -BT.F[0], 0, BT.F[1]); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); }
const groundAt = p => BT.S.land ? BT.S.land.height(p[0], -p[2]) : 0; // p: absolute render coordinates
// The battery: four open platforms with side walls half built and no roofs, as in June 1944. Turm 1 has lost its left wall, Turm 2 carries the
// first steel for its roof, Turm 4 has no ammunition rooms behind. Places, platform and shield sizes are sourced; walls and mountings are estimates.
function fortModel(d){
  if (!GeoClass) GeoClass = buildShip(TEMPLATES[0].make(TEMPLATES[0].snaps[0].s), {}).static.constructor;
  const P = FORTS[d.fort], G = () => new GeoClass(() => [0.5, 0.5, 0.48]), g = G(), con = [0.50, 0.485, 0.45], old = [0.40, 0.385, 0.35], dark = [0.13, 0.13, 0.13], steel = [0.25, 0.26, 0.25], gun = [0.20, 0.215, 0.20], earth = [0.27, 0.22, 0.15], net = [0.20, 0.24, 0.13];
  const turrets = P.guns.map((q, i) => { const face = (q.mid === 291 ? 2 : q.mid) * Math.PI / 180, y = q.z + 1;
    g.with(M4.mul(M4.T(q.y, 0, q.x), M4.Ry(-face)), () => {
      g.box(-1, q.z - 9, 0, 30, 9.4, 28, earth, {tx:0.86, tz:0.86}); g.cyl(0, q.z, 0, 6.55, 6.55, 0.9, 32, con, {topCol:old});
      for (const sd of [1, -1]){ if (i === 0 && sd < 0){ g.box(-6, q.z, -9.5, 6, 2.2, 3, old, {tx:0.7, tz:0.6}); g.box(1, q.z, -10.5, 5, 1.1, 4, old, {tx:0.6, tz:0.5}); continue; } g.box(-0.5, q.z, sd * 9.2, 19, WALL_H + 1, 2.6, con); g.box(7.5, q.z, sd * 10.6, 5, WALL_H + 0.2, 2.2, con); }
      if (i !== 3){ g.box(-11.5, q.z, 0, 5, WALL_H + 1, 20, con); for (const z of [-5, 5]) g.box(-8.95, q.z + 0.9, z, 0.15, 2.3, 2, dark); }
      if (i === 1) for (let k = -3; k <= 3; k++) g.box(-1 + k * 2.6, q.z + WALL_H + 1, 0, 0.35, 0.45, 20.6, steel);
      if (i === 2) g.box(-9, q.z + WALL_H + 0.9, 0, 7, 0.3, 18, net);
      for (let k = 0; k < 26; k++){ const a = k / 26 * 6.283, r = 19.5 + 2.5 * hash(k + i * 20); if (Math.abs(a - Math.PI) > 2.7) continue; g.with(M4.mul(M4.T(Math.cos(a) * r - 1, q.z - 2, Math.sin(a) * r), M4.Ry(-a)), () => g.box(0, 0, 0, 6.5, 2.9 + 0.8 * hash(k + i), 8, k % 4 ? earth : net, {tx:0.35, tz:0.7})); } });
    const body = G(), guns = G(); body.cyl(0, 0, 0, 2.6, 2.3, 0.9, 20, steel); body.box(-0.6, 0.8, 0, 4.4, 1.6, 2.6, gun); body.quad([1.7, 0.5, -3.35], [1.7, 0.5, 3.35], [0.9, 4.2, 3.35], [0.9, 4.2, -3.35], gun, [1, 0.2, 0]); body.quad([1.7, 0.5, -3.35], [1.7, 0.5, 3.35], [0.9, 4.2, 3.35], [0.9, 4.2, -3.35], gun, [-1, -0.2, 0]);
    for (const sd of [1, -1]) body.quad([1.7, 0.5, sd * 3.35], [0.9, 4.2, sd * 3.35], [-2.2, 4.2, sd * 3.2], [-1.6, 0.5, sd * 3.35], gun, [0, 0, sd]); body.quad([0.9, 4.2, -3.35], [0.9, 4.2, 3.35], [-2.2, 4.3, 3.2], [-2.2, 4.3, -3.2], gun, [0, 1, 0]);
    guns.tube([-2.2, 0, 0], [1.6, 0, 0], 0.48, 0.46, 14, gun); guns.tube([1.6, 0, 0], [7.4, 0, 0], 0.36, 0.20, 14, gun);
    return {body, guns, x:q.y, y, z:q.x, trun:[0, 2.4, 0], muzzles:[[7.4, 0, 0]]}; });
  { const q = P.post; g.with(M4.T(q.y, 0, q.x), () => { g.box(0, 42, 0, 15, 10, 14, con); g.box(3, 52, 0, 8, 2.6, 11, con); g.box(7.05, 52.9, 0, 0.12, 0.8, 9, dark); g.box(1, 54.6, 0, 10, 0.7, 12.5, old); }); }
  return {static:g, turrets, radars:[], detail:G(), fine:null, inst:[], funnelTops:[], stations:[], bridgeTop:[0, P.z + 8, 0]};
}
// Earth thrown up where a shell strikes the ground, and the dust that hangs there
function earthBurst(e){
  const p = [e.x, e.z + 0.5, -e.y], dist = Math.hypot(p[0] - BT.camAbs[0], p[2] - BT.camAbs[2]), c = Math.cbrt(e.kg / 590), rnd = (a, b) => a + (b - a) * Math.random();
  if (!R.look2){ for (let k = 0; k < 16 * R.q.particles; k++) BT.parts.push({k:5, p:p.map(v => v + rnd(-5, 5) * c), v:[rnd(-6, 6), rnd(6, 26) * c, rnd(-6, 6)], age:0, life:rnd(8, 18), drag:0.5, wind:0.25}); BT.flashes.push({p, age:0, life:0.5, s:2}); return; }
  if (e.gun >= 0) GFX.hit([p[0], p[1] + 2, p[2]], true, e.kg, dist); else GFX.list.push({k:1, p:p.slice(), s:4 * c, s1:12 * c, v:[0, 6, 0], life:0.5, b:0.5, age:0, sd:Math.random()});
  const n = Math.round((dist < 7000 ? 16 : 9) * Math.max(0.5, c)); for (let i = 0; i < n; i++){ const up = i < n * 0.6, g = rnd(0.8, 1.1); GFX.list.push({k:2, p:[p[0] + rnd(-4, 4) * c, p[1] + rnd(0, 5), p[2] + rnd(-4, 4) * c], v:up ? [rnd(-5, 5), rnd(14, 46) * c, rnd(-5, 5)] : [rnd(-16, 16), rnd(1, 6), rnd(-16, 16)], drag:0.75, wind:0.22, s:5 * c, s1:rnd(18, 34) * c, life:rnd(14, 34), ax:[0.25 * g, 0.215 * g, 0.175 * g], b:0.62, age:0, sd:Math.random(), glow:0}); }
}
// ---- the battery and the mission on the panel ----
const gunWord = t => t.ok === 'out' ? 'destroyed' : t.ok === 'jam' ? 'silent' : t.slowT > 0 ? 'slowed by dust' : 'firing';
const clearOf = S => S.coast ? 60000 : S.vis[S.player] || 20000; // m, for the haze in the picture only: the day was bright, and the coast stood out
function fortHTML(S, u){
  const K = u.fort, T = S.ships[u.fcm.tgt], left = Math.max(0, S.end - S.t); let h = `<div class="bsel"><h3>${esc(u.name)}</h3><div class="note">${esc(u.cls)} · as seen from our ships and spotters</div><table><tbody>`;
  if (K.simple) h += `<tr><td>Condition</td><td class="n">${Math.round(K.cond * 100)}%, ${gunsUp(u)} of 4 guns left</td></tr>`; else h += u.turrets.map(t => `<tr><td>Gun ${t.i + 1}</td><td class="n">${gunWord(t)}</td></tr>`).join('');
  if (K.post) h += `<tr><td>Fire control post</td><td class="n">${K.postHit ? 'hit, the guns aim worse' : 'working'}</td></tr>`;
  return h + `<tr><td>Fires at</td><td class="n">${T && S.t >= K.open && !u.dmg.out ? esc(shortName(T.name)) : 'nobody yet'}</td></tr><tr><td>Time to cease fire</td><td class="n">${hm(left)}</td></tr></tbody></table></div>`;
}
const hm = s => { const m = Math.ceil(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
const busyNow = S => S.goal && S.goal.t > 0 ? S.goal.busy / S.goal.t : 1;
const goalHTML = S => { const G = S.goal, v = busyNow(S); return `<div class="hxs hxgoal" title="The guns are silent or fire at a battleship. ${Math.round(GOAL.busy * 100)}% by cease fire wins"><span>${G && G.t > 0 ? `Busy ${Math.round(v * 100)}%<span class="hxwide">, goal ${Math.round(GOAL.busy * 100)}%</span>` : 'Not firing yet'}</span><span>${(m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} left`)(Math.ceil(Math.max(0, S.end - S.t) / 60))}</span></div>`; };
function missionHTML(S){
  const g = goalScore(S), T = S.fort, name = i => shortName(S.ships[i].name), tx = S.ships.find(u => u.name === 'USS Texas'), ar = S.ships.find(u => u.name === 'USS Arkansas'), day = S.sc.id === 'cherbourg' && tx && ar;
  let h = `<div class="card"><div class="t">How it was scored</div><table style="margin-top:8px"><tbody>${g.parts.filter((p, i) => i < 2 || p[1]).map(([l, v], i) => `<tr><td>${l}${i ? '' : `, ${Math.round(g.share * 100)}% of the time (${Math.round(GOAL.busy * 100)}% wins)`}</td><td class="n">${v > 0 ? '+' : ''}${String(v).replace('-', '−')}</td></tr>`).join('')}</tbody></table></div>`;
  h += `<h3>${esc(T.name)}</h3><table><tbody>${T.fort.simple ? `<tr><td>Condition</td><td class="n">${Math.round(T.fort.cond * 100)}%, ${gunsUp(T)} of 4 guns left</td></tr>` : T.turrets.map(t => `<tr><td>Gun ${t.i + 1}</td><td class="n">${t.ok === 'out' ? `destroyed ${fmtClock(S.sc.start, t.outT).slice(0, 5)}${t.by === undefined ? '' : ' by ' + esc(name(t.by))}` : `in action at the end${t.hits ? `, hit ${['', 'once', 'twice'][t.hits] || t.hits + ' times'}` : ''}`}</td></tr>`).join('') + `<tr><td>Shells within 60 m of a gun</td><td class="n">${T.fort.near}</td></tr>`}</tbody></table>`;
  if (day){ const n = (a, b) => `<td class="n">${a}</td><td class="n">${b}</td>`; h += `<h3>Beside the real day</h3><table><thead><tr><th></th><th class="n">Here</th><th class="n">25 June 1944</th></tr></thead><tbody><tr><td>Texas, main-gun shells</td>${n(tx.st.fired, '206 or 208')}</tr><tr><td>Arkansas, main-gun shells</td>${n(ar.st.fired, '58')}</tr>${T.fort.simple ? '' : `<tr><td>Texas straddled</td>${n(tx.straddles || 0, 'about 30 to 65')}</tr>`}<tr><td>Hits on Texas${tx.duds ? ` (${tx.duds} did not explode)` : ''}</td>${n(tx.st.recv, 'at least 2, one a dud')}</tr><tr><td>Guns destroyed</td>${n(g.out, '1, at 13:35')}</tr></tbody></table>`; }
  return h + `<div class="note">Map: ${esc(S.coast.credit)}; far coast from GSHHG. What the battery's guns, crews and concrete could stand is estimated.</div>`;
}
// ---- stopping one ship, and battles that never happened: panel, report and cards ----
const storyOf = S => S && SCENARIOS.find(q => q.id === S.sc.id && q.fiction) || null;
const ficTag = q => q && q.fiction ? `<div class="bfic"><b>What if?</b> ${esc(q.fiction)}</div>` : '';
const turretsUp = T => alive(T) && !T.sinking && !T.dmg.out ? T.turrets.filter(t => t.ok === 'ok').length : 0;
function stopHTML(S){ const T = stopShip(S), n = shortName(T.name), s = Math.ceil(Math.max(0, S.end - S.t)), know = S.set.gunnery !== 'full' && knowsAny(S, T);
  return `<div class="hxs hxgoal" title="Sink her, slow her to less than ${S.sc.goal.kn} knots, or silence her main turrets. Shown: her best speed now, and her turrets in action"><span>${S.met ? 'Goal reached' : `Stop ${esc(n)}${know ? `<span class="hxwide">: ${(T.vmax / KN).toFixed(0)} kn, ${turretsUp(T)}/${T.turrets.length}</span>` : ''}`}</span><span>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left</span></div>`; }
function stopReport(S){
  const T = stopShip(S), up = alive(T) && !T.sinking, row = (a, b) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`;
  return `<h3>The goal: stop ${esc(shortName(T.name))}</h3><table><tbody>${row('Goal', S.met ? `reached at ${fmtClock(S.sc.start, S.met.t).slice(0, 5)}` : 'not reached')}${row('Afloat', up ? 'yes' : 'no')}${up ? row(`Best speed (under ${S.sc.goal.kn} knots counts as stopped)`, `${(T.vmax / KN).toFixed(1)} kn`) + row('Main turrets in action', `${turretsUp(T)} of ${T.turrets.length}`) : ''}</tbody></table>`;
}
const afterHTML = q => `<div class="bafter">${q.after.map(t => `<div class="card"><p>${t}</p></div>`).join('')}</div>`;
// The cards before a battle, one at a time. go: called from the last one; closing them starts nothing
function storyCards(q, go){
  let el = $('#bStory'), i = 0; if (!el){ el = document.createElement('dialog'); el.id = 'bStory'; el.setAttribute('aria-labelledby', 'bStoryT'); document.body.append(el); }
  const draw = () => { const last = i === q.open.length - 1; el.innerHTML = `<header><h2 id="bStoryT">${esc(q.name)}</h2><button class="btn icon" data-s="shut" aria-label="Close">${BI.x}</button></header>${ficTag(q)}<p aria-live="polite">${q.open[i]}</p><footer><span>${i + 1} of ${q.open.length}</span>${i ? '<button class="btn" data-s="back">Back</button>' : ''}<button class="btn pri" data-s="next">${last ? 'Start battle' : 'Next'}</button></footer>`; el.querySelector('.pri').focus({preventScroll:true}); };
  el.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === 'back'){ i--; draw(); } else if (b.dataset.s === 'next' && i < q.open.length - 1){ i++; draw(); } else { el.close(); if (b.dataset.s === 'next') go(); } };
  draw(); if (!el.open) el.showModal(); el.querySelector('.pri').focus({preventScroll:true});
}
// Open a scenario from anywhere, such as a chapter of Texas mode. o.level: simple, standard or full; o.set: rules in place of a level; o.cards: false leaves out
// the opening cards; o.then: called with the battle once it runs. SCENARIOS holds the words, stopScore(S) how it went.
function openScenario(id, o = {}){
  const q = SCENARIOS.find(x => x.id === id), lv = LEVELS[o.level] ? o.level : 'standard'; if (!q) return false;
  const go = () => { if (!BT.active) enterBattle(); startBattle(scenarioSpec(id, o.side || 'A'), o.set || Object.assign({preset:lv}, LEVELS[lv]), o.seed === undefined ? (Math.random() * 4294967296) >>> 0 : o.seed >>> 0); if (o.then) o.then(BT.S); };
  if (q.open && o.cards !== false) storyCards(q, go); else go(); return true;
}
const stopScore = S => { const T = stopShip(S); return T && {won:!!S.met, how:S.met ? S.met.how : '', at:S.met ? S.met.t : null, lost:S.ships.filter(u => u.side !== T.side && !fighting(u)).map(u => shortName(u.name)), kn:alive(T) ? T.vmax / KN : 0, turrets:turretsUp(T)}; };
// the coast, the depth line and the battery's arcs on the plot
function plotLand(S, g, V, big){
  const {X, Y, sc, w, h} = V, Q = S.land, L = Q.line; g.beginPath(); for (let i = 0; i < Q.n; i++) i ? g.lineTo(X(L[2 * i]), Y(L[2 * i + 1])) : g.moveTo(X(L[0]), Y(L[1])); g.closePath(); g.fillStyle = '#4d5a45'; g.fill(); g.strokeStyle = 'rgba(226,220,190,0.7)'; g.lineWidth = 1; g.stroke();
  for (const m of S.coast.moles || []){ g.beginPath(); for (let i = 0; i < m.length; i += 2) i ? g.lineTo(X(m[i]), Y(m[i + 1])) : g.moveTo(X(m[0]), Y(m[1])); g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
  if (!Q.wall || Q.wallAt !== S.coast.wall){ Q.wallAt = S.coast.wall; const seg = Q.wall = [], st = 400, W = S.coast.wall; for (let y = Q.y0; y < Q.y1 + W + st; y += st) for (let x = Q.x0 - W - st; x < Q.x1 + W + st; x += st){ const c = [[x, y], [x + st, y], [x + st, y + st], [x, y + st]], d = c.map(p => Q.dist(...p) - W), p = []; for (let i = 0; i < 4; i++){ const j = (i + 1) % 4; if (d[i] > 0 !== d[j] > 0){ const k = d[i] / (d[i] - d[j]); p.push([c[i][0] + (c[j][0] - c[i][0]) * k, c[i][1] + (c[j][1] - c[i][1]) * k]); } } if (p.length >= 2) seg.push(p[0], p[1]); } }
  g.strokeStyle = 'rgba(160,205,235,0.5)'; g.setLineDash([3, 4]); g.beginPath(); for (let i = 0; i < Q.wall.length; i += 2){ const a = Q.wall[i], b = Q.wall[i + 1]; g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); } g.stroke(); g.setLineDash([]);
  const f = S.fort; if (f && !f.dmg.out){ const far = FORT_REACH * sc, a = t => (t - 90) * Math.PI / 180, seen = new Set(); for (const t of f.turrets){ const key = t.mid + '|' + t.half; if (t.ok === 'out' || seen.has(key)) continue; seen.add(key); const x = X(f.x + t.zl), y = Y(f.y + t.xl); g.beginPath(); g.moveTo(x, y); g.arc(x, y, far, a(t.mid - t.half), a(t.mid + t.half)); g.closePath(); g.fillStyle = 'rgba(255,107,107,0.05)'; g.fill(); g.strokeStyle = 'rgba(255,130,120,0.35)'; g.stroke(); } }
  if (big){ g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '400 13px Barlow, sans-serif'; g.textAlign = 'center'; g.fillText(`Coast: ${S.coast.credit}`, w / 2, h - 12); g.textAlign = 'left'; }
}
function plotFort(S, g, V, u, big, picked){
  const {X, Y, sc} = V, x = X(u.x), y = Y(u.y), z = sc * 60 > 5; g.save(); const col = t => t.ok === 'out' ? '#8a8f92' : t.ok === 'jam' ? '#f0b54a' : '#ff6b6b', box = (px, py, r, c) => { g.fillStyle = c; g.fillRect(px - r, py - r, 2 * r, 2 * r); };
  if (z) for (const t of u.turrets) box(X(u.x + t.zl), Y(u.y + t.xl), Math.max(3, 12 * sc), col(t)); else u.turrets.forEach((t, i) => box(x + (i % 2 ? 4 : -4), y + (i > 1 ? 4 : -4), 3, col(t)));
  if (picked === u){ g.strokeStyle = '#ff8080'; g.lineWidth = 2; const r = z ? 200 * sc + 8 : 12; g.strokeRect(x - r, y - r, 2 * r, 2 * r); g.lineWidth = 1; }
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `600 ${big ? 14 : 13}px Barlow Condensed, sans-serif`; g.fillText(shortName(u.name), x + 14, y + 16); g.restore();
}

// each ship keeps her own camouflage texture; the designer's is put back afterwards
function ownPattern(d){ const t = R.patTex, k = R.patKey; R.patTex = null; R.patKey = null; uploadPattern(d); const own = R.patTex; R.patTex = t; R.patKey = k; return own; }
function battleModel(u){
  const key = shipKey(u.d); let m = BT.models[key];
  // a small ship with a measured model is drawn from it (SMALL_SHIPS in the page); the battle itself goes on using her SMALL figures
  if (!m){ const own = u.d.small && SMALL[u.d.small].model && (SMALL_SHIPS || []).find(t => t.id === SMALL[u.d.small].model), D = own ? own.make(u.d.version) : u.d, raft = u.d.target === 'raft', fort = u.d.fort, plain = raft || fort || u.d.small && !own;
    MODEL_FLAGS.action = true; const b = raft ? raftModel() : fort ? fortModel(D) : plain ? withStyle(styleOf(D), () => smallModel(D)) : buildShip(D, {}); MODEL_FLAGS.action = false;
    const look = plain ? withStyle(styleOf(D), () => lookUniforms(D, b)) : lookUniforms(D, b), n = D.main.turrets.length;
    m = BT.models[key] = {key, b, flag:b.flagU && !u.target ? meshFromGeo(b.flagU) : null, pat:ownPattern(D), wear:wearOf(D), marks:b.turrets.map((_, i) => i < n && !u.d.small ? [markOf(D, i), sideMarks(D, i)] : null), mesh:meshFromGeo(b.static), turrets:b.turrets.map(t => ({b:meshFromGeo(t.body), g:meshFromGeo(t.guns), t})), radars:b.radars.map(r => ({m:meshFromGeo(r.geo), r})),
      detail:null, fine:null, inst:null, look}; }
  return m;
}
function modelDetail(m){ if (m.detail) return; m.detail = meshFromGeo(m.b.detail); m.fine = m.b.fine ? meshFromGeo(m.b.fine) : null; m.inst = (m.b.inst || []).filter(x => x.data.length).map(x => ({m:instMesh(x.proto, new Float32Array(x.data)), lod:x.lod})); }
function freeModels(){ freeDamage(); for (const m of Object.values(BT.models)){ m.turrets.forEach(t => { if (t.split && t.split.length > 1) t.split.forEach(meshFree); }); meshFree(m.mesh); meshFree(m.flag); if (m.pat) R.gl.deleteTexture(m.pat); m.turrets.forEach(t => { meshFree(t.b); meshFree(t.g); }); m.radars.forEach(r => meshFree(r.m));
  if (m.detail){ meshFree(m.detail); meshFree(m.fine); m.inst.forEach(x => meshFree(x.m)); } } BT.models = {}; }
const hasModel = u => !!BT.models[shipKey(u.d)];
// render-frame position of a ship (interpolated between simulation steps): X east, Z south, relative to the focus
function shipPose(u, a){
  const p = BT.prev[u.id] || {x:u.x, y:u.y, h:u.hdg};
  const x = p.x + (u.x - p.x) * a, y = p.y + (u.y - p.y) * a, h = p.h + n180(u.hdg - p.h) * a;
  return {x, y, h};
}
const SEA_AMP = [0.05, 0.3, 0.8, 1.5, 2.4], seaAmp0 = () => SEA_AMP[clamp(BT.S.sc.sea ?? 1, 0, 4)], seaAmp = () => BT.S.wx ? between(SEA_AMP, seaNow(BT.S)) : seaAmp0();
// The light of the moment. Without changing weather it is the page's preset. With it, haze grays the day, and dusk goes over into night:
// the sun sinks and its light dies away, the direction of light swings round while there is none, then the moon comes up.
const mixLight = (a, b, k) => { const o = {}; for (const q of ['col', 'sky', 'ground', 'fog', 'deep']) o[q] = mix(a[q], b[q], k); for (const q of ['sun_k', 'fogD', 'cloud', 'expo']) o[q] = a[q] + (b[q] - a[q]) * k; o.sun = a.sun; o.night = 0; return o; };
function lightNow(S){
  const L0 = LIGHTS[S.sc.light] || LIGHTS.noon, W = S.wx; if (!W || L0.night) return L0; if (W.p >= 1) return LIGHTS.night;
  const L = L0 === LIGHTS.overcast ? mixLight(L0, LIGHTS.noon, clamp((W.k - 1) / 0.6, 0, 1) * 0.6) : mixLight(L0, LIGHTS.overcast, clamp((1 - W.k) / 0.55, 0, 1) * 0.8); if (!(W.p > 0)) return L;
  const N = LIGHTS.night, p = W.p, o = mixLight(L, N, ease(p)), up = p >= P_NIGHT, sun = norm(L0.sun), moon = norm(N.sun);
  const k = up ? ease((p - 0.72) / 0.28) : 1 - ease((p - 0.06) / 0.26), low = [sun[0], sun[1] + (-0.05 - sun[1]) * clamp(p / 0.36, 0, 1), sun[2]];
  // colors are display values, so a share k of the light is k^(1/2.2) of the color
  o.col = (up ? N : L).col.map(v => v * Math.pow(k, 1 / 2.2)); o.sun_k = (up ? N : L).sun_k; o.sun = norm(mix(low, moon, ease((p - 0.53) / 0.18))); o.night = ease(p); o.moon = up; return o;
}
// The page's sky and sea change clouds, stars and sun at half-night in one step. These copies do it gradually; at full day and full night they give the same picture.
const softNight = f => f.replace(/\(uNight > 0\.5 \? ([\d.]+) : ([\d.]+)\)/g, 'mix($2, $1, uNight)').replace('if (uNight > 0.5){ vec2 sg', 'if (uNight > 0.0){ vec2 sg').replace('c += vec3(st * 1.5)', 'c += vec3(st * 1.5 * smoothstep(0.6, 1.0, uNight))');
function softSky(){
  if (R.skyTried) return R.progs.skyB || R.progs.sky; R.skyTried = true;
  try { const gl = R.gl, src = gl.getAttachedShaders(R.progs.sky.p).map(o => [gl.getShaderParameter(o, gl.SHADER_TYPE), gl.getShaderSource(o).replace(/#define (LOOK2|LITE)\n/g, '')]), of = t => src.find(q => q[0] === t)[1]; R.progs.skyB = R.mk(of(gl.VERTEX_SHADER), softNight(of(gl.FRAGMENT_SHADER)), ['aP']); } catch(e){ console.error('evening sky:', e); }
  return R.progs.skyB || R.progs.sky;
}
// Where the camera's focus lies in the wave pattern. The waves run with the wind, so when it veers the pattern would sweep past ever faster the
// farther the battle has moved from its start; turning the place with the wind keeps the waves at the focus still.
function seaPlace(S, wx, wz){
  if (!S.wx) return [BT.F[0], -BT.F[1]]; const a = Math.atan2(wz, wx); let q = BT.seaAt;
  if (!q || q.S !== S) q = BT.seaAt = {S, a, f:BT.F.slice(), x:0, z:0};
  const x = q.x + BT.F[0] - q.f[0], z = q.z - (BT.F[1] - q.f[1]), d = a - q.a, c = Math.cos(d), n = Math.sin(d); q.x = x * c - z * n; q.z = x * n + z * c; q.a = a; q.f = BT.F.slice(); return [q.x, q.z];
}
function shipMatrix(u, pose, t){
  if (u.fort) return M4.mul(M4.T(pose.x - BT.F[0], 0, -(pose.y - BT.F[1])), M4.Ry(Math.PI / 2));
  const amp = seaAmp(), sink = u.sinking || 0, D = u.dmg, hh = u.d.hull;
  const X = pose.x - BT.F[0], Z = -(pose.y - BT.F[1]);
  const y = 0.12 * amp * Math.sin(t * 0.5 + u.id) - Math.min(u.v, 14) * 0.012 - sink * sink * (hh.T + hh.F + 22) * (u.exploded ? 1.4 : 1) - (D.flood / Math.max(D.floodMax, 1)) * 1.6;
  const lst = (D.list || 0) + sink * (u.exploded ? 18 : 12) * ((D.list || 0) >= 0 ? 1 : -1);
  const roll = lst * Math.PI / 180 + 0.014 * amp * Math.sin(t * 0.6 + u.id * 1.7);
  const pitch = -(D.trim || 0) * Math.PI / 180 * 0.5 + 0.004 * amp * Math.sin(t * 0.43 + 1 + u.id) + u.v * 0.0004 - sink * (u.exploded ? 0.5 : 0.18);
  return M4.mul(M4.T(X, y, Z), M4.mul(M4.Ry(Math.PI / 2 - pose.h * Math.PI / 180), M4.mul(M4.Rx(roll), M4.Rz(pitch))));
}
function turretMats(u, m, M, a){
  const rc = BT.recoil[u.id] || [];
  return m.turrets.map((mt, i) => { const tu = u.turrets[i] || {train:0, elev:0}, pv = (BT.prev[u.id] && BT.prev[u.id].tr) ? BT.prev[u.id].tr[i] : null;
    const train = pv ? pv[0] + n180(tu.train - pv[0]) * a : tu.train, elev = pv ? pv[1] + (tu.elev - pv[1]) * a : tu.elev;
    const B = M4.mul(M4.T(mt.t.x, mt.t.y, mt.t.z || 0), M4.Ry(-train * Math.PI / 180));
    const G = M4.mul(B, M4.mul(M4.T(...mt.t.trun), M4.mul(M4.Rz(elev * Math.PI / 180), M4.T(-(rc[i] || 0), 0, 0))));
    return [B, G, M4.mul(M, B), M4.mul(M, G)]; });
}
// absolute render coordinates (X east, Z south) of a point in a ship's frame
const absPt = (M, p) => { const q = M4.pt(M, p); return [q[0] + BT.F[0], q[1], q[2] - BT.F[1]]; };
const relPt = p => [p[0] - BT.F[0], p[1], p[2] + BT.F[1]];
function windR(){ const S = BT.S, wr = (S.wind + 180) * Math.PI / 180, sp = S.windV; return [Math.sin(wr) * sp, 0, -Math.cos(wr) * sp]; }

// ---------- Battle damage you can see ----------
// Everything here is drawn from what the simulation records (u.marks, u.burnt, turret states, u.breakX) and never feeds back into it.
// Damaged ships use their own copies of the ship shaders, made here from the page's sources; undamaged ships and the designer keep the originals.
// ---- boats and floatplanes ----
// The page says which triangles of a model are a boat, a plane or a boat's cover (b.loose). Each gets a number, carried by its vertices
// (aItem), and a state on each ship: 0 sound, 1 gone, 2 wrecked, 3 burnt out. The states travel in the last row of the damage texture.
// Planes follow the battle (u.planes); boats are for the picture only and are worked out from her marks and fires.
const DITEM = 100;
function itemsOf(m){
  if (m.items) return m.items; const out = m.items = [];
  for (const q of (m.b.loose || [])){ if (q.b <= q.a || out.length >= DITEM) continue; const tu = m.b.turrets.findIndex(t => t.body === q.g), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let v = q.a; v < q.b; v++) for (let k = 0; k < 3; k++){ const x = q.g.p[v * 3 + k]; if (x < lo[k]) lo[k] = x; if (x > hi[k]) hi[k] = x; }
    const at = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], T0 = tu >= 0 ? restMats(m.turrets[tu])[0] : null, c = T0 ? M4.pt(T0, at) : at, h = lo.map((v, k) => (hi[k] - v) / 2);
    out.push({k:q.k, g:q.g, a:q.a, b:q.b, tu, at, c, h, seed:hash(out.length * 7.3 + 1.7) * 30, on:-1}); }
  // a cover goes with the boat under it
  out.forEach(q => { if (q.k !== 'cover') return; let bd = 4; out.forEach((o, i) => { const d = Math.hypot(o.c[0] - q.c[0], o.c[2] - q.c[2]); if (o.k === 'boat' && d < bd){ bd = d; q.on = i; } }); });
  return out;
}
function itemParts(m){ if (m.itemsOn) return; m.itemsOn = true; const gl = R.gl, L = itemsOf(m);
  const put = (vao, g) => { if (!vao || !L.some(q => q.g === g)) return; const d = new Float32Array(g.p.length / 3); L.forEach((q, i) => { if (q.g === g) d.fill(i + 1, q.a, q.b); }); const b = gl.createBuffer(); gl.bindVertexArray(vao.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 1, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); vao.bufs.push(b); };
  put(m.mesh, m.b.static); m.turrets.forEach((t, i) => put(t.b, m.b.turrets[i].body)); }
// How far a burst reaches a boat: distance from a point to the box round the item, in meters
const itemDist = (q, p) => Math.hypot(Math.max(0, Math.abs(p[0] - q.c[0]) - q.h[0]), Math.max(0, Math.abs(p[1] - q.c[1] - q.h[1]) - q.h[1]), Math.max(0, Math.abs(p[2] - q.c[2]) - q.h[2]));
const itemWorse = (v, i, s) => { const o = v.it[i] || 0; if (o === 1 || o === s) return false; v.it[i] = s === 1 ? 1 : Math.max(o, s); return true; };
// A shell bursting at p. Returns true if it blew away something it struck, so that the mark can go to what stands behind.
function blastItems(u, m, v, k, p, idx){
  const c = Math.pow(k.mm / 381, 0.8), reach = (k.r === 2 ? k.he ? 8 : 5.5 : k.r === 1 ? 0.8 : k.he ? 5 : 1.6) * c; let struck = false;
  itemsOf(m).forEach((q, i) => { if (q.tu >= 0 || q.k === 'cover' || q.k === 'plane' && planeState(u, m, i) !== null) return; const d = itemDist(q, p); if (d > reach) return;
    const gone = k.r !== 1 && d < reach * 0.25 && k.kg > 90; if (itemWorse(v, i, gone ? 1 : k.he && hash(idx * 3 + i + u.id) < 0.55 ? 3 : 2)){ v.dirty = true; if (gone && d < 0.4) struck = true; } });
  return struck;
}
// The state of plane item i as the battle has it; null if the battle knows nothing of her (Prinz Eugen's figures carry no aircraft).
// 4: launched, so she is off the deck even with the damage switched off
function planeState(u, m, i){
  const P = u.planes; if (P.state === 'none') return null; let j = 0; const L = itemsOf(m); for (let q = 0; q < i; q++) if (L[q].k === 'plane') j++;
  if (P.list){ const o = P.list.filter(q => !q.in)[j]; if (!o) return 0; return o.st === 'air' ? 4 : o.st !== 'lost' ? 0 : o.burn ? 3 : o.d < 2.5 && o.kg > 300 ? 1 : 2; }
  return P.launched && j === 0 ? 4 : P.wreckT !== undefined ? 2 : 0; // battles by rules 1 to 8: one goes up, or all are lost together
}
const planeUp = u => u.planes.list ? u.planes.list.some(q => q.st === 'air') : !!u.planes.launched;
function itemStates(u, m, v){
  const L = itemsOf(m); if (!L.length) return; itemParts(m); const S = BT.S;
  // boats in a fire burn out, once the burnt patch has reached them
  if (S.t - (v.itT ?? -9) >= 2 && (u.dmg.fires.length || (u.burnt || []).length !== v.itN)){ v.itT = S.t; v.itN = (u.burnt || []).length;
    for (const f of [...u.dmg.fires, ...(u.burnt || [])]){ const r = burnR(f); if (r < 3.2) continue; const p = [f.xl, fireTop(u, f) + 1, f.zl]; L.forEach((q, i) => { if (q.tu < 0 && q.k !== 'cover' && !(q.k === 'plane' && planeState(u, m, i) !== null) && itemDist(q, p) < r * 0.45) itemWorse(v, i, 3); }); } }
  const now = L.map((q, i) => { const s = q.k === 'plane' ? planeState(u, m, i) ?? v.it[i] ?? 0 : q.on >= 0 ? (v.it[q.on] ? 1 : 0) : v.it[i] || 0; return s === 4 ? 1 : BT.damage ? s : 0; }), key = now.join('');
  if (key !== v.itK){ v.itK = key; v.itS = now; v.dirty = true; }
  v.itSkip = L.filter((q, i) => q.g === m.b.static && now[i] === 1).map(q => [q.a * 3, q.b * 3]);
}
function itemTexels(A, W, m, v){ const L = itemsOf(m); L.forEach((q, i) => { const s = v.itS && v.itS[i] || 0; A.set([q.at[0], q.at[1], q.at[2], s], (6 * W + i * 2) * 4); A.set([q.h[1] * 2, q.seed, q.k === 'plane' ? 1 : 0, Math.max(q.h[0], q.h[2])], (6 * W + i * 2 + 1) * 4); }); }
const DBIN = 24, DSLOT = 10, DMAX = 60, NBEND = 6;
function damageShaders(){
  if (R.dmgTried) return !!R.progs.litD; R.dmgTried = true; const src = R.src; if (!src) return false;
  const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('damage shader: ' + a.slice(0, 60)); return s.replace(a, () => b); };
  const BEND = `uniform mat4 uShipM; uniform int uNB; uniform vec4 uBa[${NBEND}], uBb[${NBEND}], uBc[${NBEND}]; in float aPart;
    // fallen masts and leaning funnels: whole parts turn about a hinge. aPart says which parts a vertex belongs to, one bit each;
    // 1000 and up (long wires, flags) goes by place instead, so a wire keeps one end on the fallen mast.
    vec3 bendP(vec3 s, inout vec3 n){ vec3 s0 = s; for (int i = 0; i < ${NBEND}; i++){ if (i >= uNB) break; vec4 a = uBa[i], b = uBb[i], c = uBc[i];
        if (aPart > 999.0 ? abs(s0.x - a.x) > a.z + (aPart > 1999.0 ? 9.0 : 0.0) || abs(s0.z) > a.w || s0.y < a.y || s0.y > c.x : mod(floor(aPart / c.z + 0.001), 2.0) < 0.5) continue;
        vec3 k = vec3(b.x, 0.0, b.y), o = vec3(a.x, c.y, 0.0), v = s - o; s = o + v * b.z + cross(k, v) * b.w + k * dot(k, v) * (1.0 - b.z); n = n * b.z + cross(k, n) * b.w + k * dot(k, n) * (1.0 - b.z); }
      return s; }
`;
  // boats and planes: gone (shrunk to a point), wrecked or burnt out (sunk down, bent and full of holes)
  const ITEM = `in float aItem; uniform highp sampler2D uDmg; flat out vec4 vIt; out vec3 vIL;
    float ih(vec3 q){ return fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); }
    float inz(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ih(i), ih(i + vec3(1,0,0)), f.x), mix(ih(i + vec3(0,1,0)), ih(i + vec3(1,1,0)), f.x), f.y), mix(mix(ih(i + vec3(0,0,1)), ih(i + vec3(1,0,1)), f.x), mix(ih(i + vec3(0,1,1)), ih(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void itemP(inout vec3 p){ vIt = vec4(0.0); vIL = vec3(0.0); if (aItem < 0.5) return; int j = int(aItem + 0.5) - 1; vec4 a = texelFetch(uDmg, ivec2(2 * j, 6), 0), b = texelFetch(uDmg, ivec2(2 * j + 1, 6), 0); if (a.w < 0.5) return;
      if (a.w < 1.5){ p = a.xyz; return; } vec3 q = p - a.xyz; vIt = vec4(a.w, b.z, b.y, b.x); vIL = q; float r = length(q.xz) / b.w, burnt = step(2.5, a.w), e = fract(b.y * 1.37) - 0.5;
      float k = b.z > 0.5 ? mix(0.62, 0.46, burnt) : mix(0.8, 0.45, burnt); k *= 0.75 + 0.5 * inz(vec3(q.xz * 0.45 + b.y, 1.0));
      q.y = q.y * k + (b.z > 0.5 ? (q.x + q.z) * e * 0.22 - (0.7 + 0.8 * burnt) * r * r * step(0.6, q.y) : q.z * e * 0.3); q.y = max(q.y, 0.03);
      q += (vec3(inz(q * 1.1 + b.y), inz(q * 1.1 + b.y + 9.0), inz(q * 1.1 + b.y + 21.0)) - 0.5) * vec3(0.7, 0.35, 0.7); p = a.xyz + q; }
`;
  // how much of a wreck is left at a point: below 0 is a hole
  const ITEMF = `flat in vec4 vIt; in vec3 vIL;
    float itemK(){ if (vIt.x < 1.5) return 1.0; float n = fbm(vec2(vIL.x * 0.9 + vIL.y * 0.8, vIL.z * 0.9 - vIL.y * 0.5) + vIt.z), up = clamp(vIL.y / max(vIt.w, 0.1), 0.0, 1.0); return n - (vIt.x > 2.5 ? 0.32 + 0.14 * up : 0.27 + 0.16 * up); }
`;
  const CUTF = `uniform vec4 uCut;
    float cutK(vec3 s){ return (s.x - uCut.y - (vnoise(vec2(s.y * 0.55 + uCut.z, s.z * 0.4)) - 0.5) * 7.0 - (vnoise(vec2(s.y * 2.1, s.z * 1.9 + uCut.z)) - 0.5) * 1.8) * uCut.x; }
`;
  const SURF = `uniform highp sampler2D uDmg; uniform vec4 uDm; ${CUTF}
    // Marks come from a small texture: one block of ${DSLOT} per ${DBIN}th of her length, and one block per turret. Three texels each:
    // position and hole radius; direction the plate faces and soot radius; kind, strength, seed, still burning.
    void damageAt(vec3 s, vec3 sn, inout vec3 c, inout float rough, inout float metal, inout float ao, inout vec3 N, inout vec3 emit){
      if (uDm.w < 0.5) return; float px = length(fwidth(s));
      int base = uDm.x < 0.5 ? clamp(int(floor((s.x / uDm.z + 0.5) * ${DBIN}.0)), 0, ${DBIN - 1}) * ${DSLOT} : int(uDm.y + 0.5) * ${DSLOT}, row = uDm.x < 0.5 ? 0 : 3;
      for (int pass = 0; pass < 2; pass++) for (int i = 0; i < ${DSLOT}; i++){
        vec4 a = texelFetch(uDmg, ivec2(base + i, row), 0); if (a.w < 0.0) break;
        vec4 b = texelFetch(uDmg, ivec2(base + i, row + 1), 0), e = texelFetch(uDmg, ivec2(base + i, row + 2), 0); vec3 d = s - a.xyz; float R = b.w; if (dot(d, d) > R * R * 3.2) continue;
        if (e.x > 2.5){ if (pass == 1) continue; vec3 q = d; q.y *= q.y > 0.0 ? 0.62 : 1.0; vec2 f2 = abs(sn.y) > 0.6 ? s.xz : vec2(s.x + s.z * 0.7, s.y); float n = fbm(f2 * 0.55 + e.z), k = (1.0 - smoothstep(0.5, 1.05, length(q) / R + (n - 0.5) * 0.9)) * e.y;
          float ash = vnoise(f2 * 2.7); vec3 burnt = mix(vec3(0.010, 0.009, 0.008), vec3(0.075, 0.045, 0.030), smoothstep(0.55, 0.9, ash) * 0.8); c = mix(c, burnt, k * 0.94); rough = mix(rough, 0.97, k); metal *= 1.0 - k; ao *= 1.0 - 0.7 * k;
          emit += vec3(1.0, 0.24, 0.04) * e.w * smoothstep(0.6, 0.95, vnoise(f2 * 2.3 + vec2(0.0, uTime * 0.3)) * 0.65 + vnoise(f2 * 7.0) * 0.35) * k * (0.22 + 1.3 * uNight); continue; }
        vec3 n = b.xyz; float dn = dot(d, n), face = dot(sn, n); if (face < -0.1) continue; vec3 t = d - n * dn, ux = normalize(abs(n.y) > 0.8 ? cross(n, vec3(0.0, 0.0, 1.0)) : cross(vec3(0.0, 1.0, 0.0), n)), uy = cross(n, ux);
        vec2 q = vec2(dot(t, ux), dot(t, uy)); float r = length(q);
        if (pass == 0){ vec2 q2 = q; if (abs(n.y) < 0.8 && q2.y > 0.0) q2.y *= 0.68; float l = length(vec3(q2, dn)) / R, m = fbm(q * (2.6 / R) + e.z), ray = vnoise(q / max(r, 1e-3) * 3.6 + e.z * 1.7);
          float k = 1.0 - smoothstep(0.12, 1.0, l * (0.72 + 0.62 * ray) + (m - 0.5) * 0.7); k = k * e.y * smoothstep(-0.1, 0.45, face); c = mix(c, vec3(0.013, 0.012, 0.011), k); rough = mix(rough, 0.95, k); ao *= 1.0 - 0.6 * k; continue; }
        float H = a.w; if (H <= 0.0 || abs(dn) > max(0.7, H) || face < 0.3) continue;
        vec2 dir = q / max(r, 1e-3); float rag = e.x > 1.5 ? 0.62 + 0.75 * vnoise(dir * 2.6 + e.z) : e.x > 0.5 ? 0.88 + 0.2 * vnoise(dir * 1.8 + e.z) : 0.6 + 0.7 * vnoise(dir * 3.4 + e.z), rr = r / (H * rag), w = clamp(px / H, 0.02, 0.6);
        // paint burnt off round the wound, down to primer and rust
        float bare = (1.0 - smoothstep(1.3, 2.7, rr + (vnoise(q * 3.0 / H + e.z) - 0.5) * 1.5)) * 0.75; c = mix(c, vec3(0.085, 0.040, 0.022), bare); rough = mix(rough, 0.9, bare);
        if (e.x < 0.5){ float k = 1.0 - smoothstep(1.0 - w, 1.0 + w, rr), g = vnoise(vec2(atan(q.y, q.x) * 4.0, rr * 2.0) + e.z); c = mix(c, mix(vec3(0.05), vec3(0.30, 0.29, 0.28), g * rr), k * 0.9); metal = mix(metal, 0.6, k); rough = mix(rough, 0.45, k); N = normalize(N - (ux * dir.x + uy * dir.y) * k * 0.0); }
        else { float lip = (1.0 - smoothstep(1.22 - w, 1.22 + w, rr)), in1 = 1.0 - smoothstep(1.0 - w, 1.0 + w, rr); c = mix(c, vec3(0.20, 0.18, 0.165) * (0.4 + vnoise(dir * 5.0 + e.z)), lip * 0.85); metal = mix(metal, 0.5, lip); rough = mix(rough, 0.55, lip);
          c = mix(c, vec3(0.004), in1); rough = mix(rough, 1.0, in1); metal *= 1.0 - in1; ao *= 1.0 - in1 * 0.97; }
      } }
`;
  try {
    let vs = rep(src.LIT_VS, 'uniform mat4 uVP, uM, uObj;', 'uniform mat4 uVP, uM, uObj; ' + BEND + ITEM);
    vs = rep(vs, 'vec4 w = uM * p; vW = w.xyz; vN = mat3(uM) * n; vS = (uObj * p).xyz;', 'itemP(p.xyz); vS = (uObj * p).xyz; vec4 w = uM * p; vN = mat3(uM) * n; if (uNB > 0){ vec3 bn = mat3(uObj) * n; w = uShipM * vec4(bendP(vS, bn), 1.0); vN = mat3(uShipM) * bn; } vW = w.xyz;');
    let fs = rep(src.LIT_FS, 'void main(){', SURF + ITEMF + 'void main(){\n      float itK = itemK(); if (itK < 0.0) discard; float cutD = 99.0; if (uCut.w > 0.5){ cutD = cutK(vS); if (cutD < 0.0) discard; }');
    fs = rep(fs, 'float ao = vMat.w * aoM;', `float ao = vMat.w * aoM; damageAt(vS, SN, alb, rough, metal, ao, N, emit);
      if (vIt.x > 1.5){ float torn = 1.0 - smoothstep(0.0, 0.05, itK), g = vnoise(vIL.xz * 2.3 + vIt.z); if (vIt.x > 2.5){ alb = mix(vec3(0.014, 0.012, 0.011), vec3(0.075, 0.066, 0.058), smoothstep(0.62, 0.9, g)); rough = 0.95; metal = 0.0; }
        else { alb = mix(alb, vec3(0.02, 0.018, 0.016), 0.25 + 0.6 * smoothstep(0.35, 0.8, g)); alb = mix(alb, vIt.y > 0.5 ? vec3(0.36, 0.37, 0.38) : vec3(0.30, 0.20, 0.11), torn * 0.8); rough = 0.85; } ao *= 0.75; }
      if (uCut.w > 0.5){ float k = 1.0 - smoothstep(3.0, 19.0, cutD + (fbm(vec2(vS.x * 0.3 + vS.y * 0.5, vS.z * 0.5) + uCut.z) - 0.47) * 13.0); alb = mix(alb, vec3(0.012, 0.010, 0.009), k * 0.93); rough = mix(rough, 0.96, k); metal *= 1.0 - k; ao *= 1.0 - 0.8 * k; if (dot(N, uCam - vW) < 0.0){ N = -N; alb = vec3(0.014, 0.011, 0.009); rough = 1.0; metal = 0.0; ao *= 0.5; } }`);
    const fl = rep(rep(src.FLAG_VS, 'void main(){', BEND + 'void main(){ vec3 bn = vec3(0.0), a0 = bendP(aNor, bn);').replace(/flagAt\(aNor,/g, 'flagAt(a0,'), 'vS = p + n', 'vS = p + n');
    const dv = rep(rep(src.DEPTH_VS, 'uniform mat4 uLVP, uM; void main(){', 'uniform mat4 uLVP, uM; out vec3 vS; ' + BEND + ITEM + 'void main(){'), 'gl_Position = uLVP * uM * p;', 'itemP(p.xyz); vS = p.xyz; vec3 bn = vec3(0.0); if (uNB > 0) p = vec4(bendP(p.xyz, bn), 1.0); gl_Position = uLVP * uM * p;');
    const A = ['aPos', 'aNor', 'aCol', 'aMat'], X = [null, null, null, null, null, 'aPart', 'aItem'], P = {litD:R.mk(vs, fs, [...A, ...X]), litID:R.mk(vs, fs, [...A, 'iM0', 'iM1', 'iM2', 'iM3', 'iCol', 'aPart', 'aItem'], '#define INST'), litRD:R.mk(vs, fs, [...A, ...X], '#define CLIP'), flagD:R.mk(fl, src.LIT_FS, [...A, ...X]),
      depthD:R.mk(dv, `#version 300 es\n    precision highp float; in vec3 vS; ${GLSL_COMMON} ${CUTF} ${ITEMF} void main(){ if (itemK() < 0.0) discard; if (uCut.w > 0.5 && cutK(vS) < 0.0) discard; }`, ['aPos', null, null, null, ...X])};
    Object.assign(R.progs, P);
  } catch(err){ console.error(err); return false; }
  return true;
}
// First triangle met by a ray (o, unit direction d) in a list of positions; the normal faces the ray
function castRay(p, o, d, skip){
  let best = 1e9, at = -1; const [ox, oy, oz] = o, [dx, dy, dz] = d;
  for (let i = 0; i < p.length; i += 9){
    if (skip) for (const q of skip) if (i >= q[0] && i < q[1]) i = q[1]; if (i >= p.length) break;
    const ax = p[i] - ox, ay = p[i + 1] - oy, az = p[i + 2] - oz, ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-10) continue;
    const a = -(ax * px + ay * py + az * pz) / det; if (a < 0 || a > 1) continue;
    const qx = -(ay * uz - az * uy), qy = -(az * ux - ax * uz), qz = -(ax * uy - ay * ux), b = (dx * qx + dy * qy + dz * qz) / det; if (b < 0 || a + b > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det; if (t > 1e-4 && t < best){ best = t; at = i; } }
  if (at < 0) return null;
  const i = at, u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]];
  let n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (n[0] * dx + n[1] * dy + n[2] * dz > 0) n = n.map(x => -x);
  return {p:[ox + dx * best, oy + dy * best, oz + dz * best], n};
}
// A turret at rest, in ship space: marks on turrets are kept in this frame, so they turn with the turret
function restMats(mt){ return mt.T0 || (mt.T0 = (() => { const B = M4.mul(M4.T(mt.t.x, mt.t.y, mt.t.z || 0), M4.Ry(mt.t.baseYaw || 0)); return [B, M4.mul(B, M4.T(...mt.t.trun))]; })()); }
// Masts and funnels of a model, found from its finished shape: where a topmast stands clear of the heavier work below it, and how far down
// an open mast (tripod, cage, pole) runs. Towers are too solid to lean.
function sticksOf(u, m){
  if (m.sticks) return m.sticks;
  const L = u.L, geo = [m.b.static.p, m.b.detail.p], dk = x => deckOf(u, clamp(0.5 - x / L, 0, 1), u.d.hull), fun = m.b.funnelTops.map(f => { const x = f[0], r = f[3] || 2; return {x, top:f[1], r, base:Math.max(dk(x) + 1.5, f[1] - Math.max(6, (f[1] - dk(x)) * 0.62))}; });
  const N = Math.ceil(L) + 2, topY = new Float32Array(N).fill(-99), bin = x => clamp(Math.round(x + L / 2), 0, N - 1);
  for (const p of geo) for (let i = 0; i < p.length; i += 3){ const b = bin(p[i]); if (p[i + 1] > topY[b] && !fun.some(f => Math.abs(f.x - p[i]) < f.r + 1.2 && p[i + 1] < f.top + 2)) topY[b] = p[i + 1]; }
  const fTop = Math.max(0, ...fun.map(f => f.top)), masts = [];
  for (let k = 0; k < 2; k++){ let b = -1; for (let i = 0; i < N; i++){ const x = i - L / 2; if (masts.some(q => Math.abs(q.x - x) < L * 0.12)) continue; if (b < 0 || topY[i] > topY[b]) b = i; }
    if (b < 0) break; let x = b - L / 2; const top = topY[b]; if (top < dk(x) + (u.small ? 8 : 14) || top < fTop - 4) break;
    // the mast's own center near its top
    { let s = 0, n = 0; for (const p of geo) for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - x) < 2 && p[i + 1] > top - 3){ s += p[i]; n++; } if (n) x = s / n; }
    const near = []; for (const p of geo) for (let i = 0; i < p.length; i += 9) if (Math.abs((p[i] + p[i + 3] + p[i + 6]) / 3 - x) < 7 && Math.max(p[i + 1], p[i + 4], p[i + 7]) > dk(x) + 2) near.push([p, i]);
    const slice = y => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, per = 0; for (const [p, i] of near){ const q = []; for (const [a, c] of [[0, 3], [3, 6], [6, 0]]){ const ya = p[i + a + 1] - y, yc = p[i + c + 1] - y; if (ya * yc < 0){ const f = ya / (ya - yc); q.push([p[i + a] + (p[i + c] - p[i + a]) * f, p[i + a + 2] + (p[i + c + 2] - p[i + a + 2]) * f]); } }
        if (q.length === 2){ per += Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); for (const c of q){ x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); z0 = Math.min(z0, c[1]); z1 = Math.max(z1, c[1]); } } } return {w:x1 - x0, z:z1 - z0, per, c:(x0 + x1) / 2}; };
    let hy = null, y = top - 0.4; const low = dk(x) + 2.2;
    for (let bulk = 0; y > low; y -= 0.5){ const q = slice(y); bulk = q.w > 1.7 && q.per > 4 || q.per > 9 ? bulk + 1 : 0; if (bulk >= 2){ hy = y + 1.2; break; } }
    if (hy === null) hy = low + 1; if (top - hy < 3.5) hy = null; else hy = Math.max(hy, top - 22);
    // open mast below: how far down does it stay open?
    let py = null, wx = 3; for (let v = (hy ?? top) - 3.5, miss = 0; v > low; v -= 0.6){ const q = slice(v); if (q.per > 15 || q.w > 11){ if (++miss > 4) break; } else { miss = 0; py = v; wx = Math.max(wx, q.w / 2 + 1); } }
    if (py !== null && (hy ?? top) - py < 7) py = null;
    // the topmast's own center line, and its foot: a pole that starts behind the top below it swings from there
    let tx = x, foot = hy; if (hy !== null){ const q = slice(hy + 0.7), q2 = slice((hy + top) / 2); if (q.per > 0 && q.w < 3) tx = q.c; else if (q2.per > 0) tx = q2.c;
      for (const [p, i] of near){ const lo = Math.min(p[i + 1], p[i + 4], p[i + 7]), hi = Math.max(p[i + 1], p[i + 4], p[i + 7]); if (lo < hy && hi > hy + 0.7 && lo > hy - 15) foot = Math.min(foot, lo); }
      // a lower mast in one piece from the deck up: the topmast parts from it where it ends
      let end = 0; for (const [p, i] of near){ const lo = Math.min(p[i + 1], p[i + 4], p[i + 7]), hi = Math.max(p[i + 1], p[i + 4], p[i + 7]); if (lo <= hy - 15 && hi > hy + 0.7) end = Math.max(end, hi); } if (end && top - end > 3.5) hy = foot = end - 0.1; }
    masts.push({x, tx, foot, top, hy, py, wx:Math.min(wx, 7)}); }
  return (m.sticks = {fun, masts});
}
const dmgHoleK = {belt:1, barbette:1, turret:1, turretRoof:1, ct:1};
// Which parts go with which mast or funnel. Triangles that share corners are one part: a pole, a platform, a house. A part goes over whole
// or stays whole; only the legs of an open mast and the shell of a funnel bend, being held at the foot.
function partBits(u, m, lo, hi){
  const st = sticksOf(u, m), c = [0, 1, 2].map(i => (lo[i] + hi[i]) / 2), wx = hi[0] - lo[0], wz = hi[2] - lo[2]; let whole = 0; const above = [];
  st.masts.forEach((q, i) => { if (wx > 14) return;
    if (q.hy !== null && Math.abs(c[0] - q.tx) < 4 && Math.abs(c[2]) < 14 && (c[1] > q.hy && lo[1] > q.hy - 2.5 || wz > 4 && wx < 1.5 && hi[1] - lo[1] < 1.5 && c[1] > q.hy - 1.6 || lo[1] >= q.foot - 0.05 && lo[1] < q.hy && hi[1] > q.hy + 0.7 && wx < 2.6 && wz < 2.6)) whole |= 1 << i * 2;
    else if (q.hy !== null && Math.abs(c[0] - q.tx) < 4 && wx < 9 && lo[1] < q.hy && hi[1] > q.hy + 2.5) above.push([1 << i * 2, q.hy]);
    if (q.py !== null && Math.abs(c[0] - q.x) < q.wx + 1 && Math.abs(c[2]) < 14){ if (lo[1] > q.py - 0.5 || whole & 1 << i * 2) whole |= 2 << i * 2; else if (hi[1] > q.py + 5) above.push([2 << i * 2, q.py]); } });
  if (!whole && !above.length) st.fun.forEach((f, i) => { if (i > 4 || Math.abs(c[0] - f.x) > f.r + 0.9 || Math.abs(c[2]) > f.r + 1 || hi[1] > f.top + 3 || wx > f.r * 3 + 1) return; if (lo[1] > f.base) whole |= 16 << i; else if (hi[1] > f.base + 1) above.push([16 << i, f.base]); });
  return [whole, above];
}
function attachParts(vao, data, per){ const gl = R.gl, b = gl.createBuffer(); gl.bindVertexArray(vao.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(9); gl.vertexAttribPointer(9, 1, gl.FLOAT, false, 0, 0); if (per) gl.vertexAttribDivisor(9, 1); gl.bindVertexArray(null); vao.bufs.push(b); vao.parts = true; }
function geoParts(u, m, g){
  const p = g.p, N = p.length / 3, out = new Float32Array(N), st = sticksOf(u, m), y0 = Math.min(99, ...st.masts.map(q => Math.min(q.foot ?? 99, q.py ?? 99)), ...st.fun.map(f => f.base)) - 12, par = new Int32Array(N / 3), at = new Map();
  const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let t = 0; t < par.length; t++) par[t] = t;
  for (let v = 0; v < N; v++){ const t = v / 3 | 0, o = t * 9; if (Math.max(p[o + 1], p[o + 4], p[o + 7]) < y0) continue; const k = (Math.round(p[v * 3] * 100) + 20000) * 1e8 + (Math.round(p[v * 3 + 1] * 100) + 3000) * 1e4 + Math.round(p[v * 3 + 2] * 100) + 5000, w = at.get(k); if (w === undefined) at.set(k, t); else { const a = find(t), b = find(w); if (a !== b) par[a] = b; } }
  const box = new Map(); for (let v = 0; v < N; v++){ const f = find(v / 3 | 0); let b = box.get(f); if (!b) box.set(f, b = {lo:[1e9, 1e9, 1e9], hi:[-1e9, -1e9, -1e9]}); for (let k = 0; k < 3; k++){ const x = p[v * 3 + k]; if (x < b.lo[k]) b.lo[k] = x; if (x > b.hi[k]) b.hi[k] = x; } }
  for (const b of box.values()) b.r = partBits(u, m, b.lo, b.hi);
  for (let v = 0; v < N; v++){ const [w, a] = box.get(find(v / 3 | 0)).r; let bits = w; for (const [q, y] of a) if (p[v * 3 + 1] > y) bits |= q; out[v] = bits; }
  return out;
}
function instParts(u, m, x){ const n = x.data.length / 20, out = new Float32Array(n), P = x.proto.p; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++){ const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  for (let i = 0; i < n; i++){ const M = Array.prototype.slice.call(x.data, i * 20, i * 20 + 16), A = [1e9, 1e9, 1e9], B = [-1e9, -1e9, -1e9]; for (let c = 0; c < 8; c++){ const q = M4.pt(M, [c & 1 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 4 ? hi[2] : lo[2]]); for (let k = 0; k < 3; k++){ A[k] = Math.min(A[k], q[k]); B[k] = Math.max(B[k], q[k]); } }
    const dx = B[0] - A[0], long = Math.hypot(dx, B[1] - A[1], B[2] - A[2]) > 5 && !(dx < 2 && (B[2] - A[2] < 2 || Math.abs(A[2] + B[2]) < 1)); // poles and yards are parts, wires are not
     if (long){ out[i] = 1000; continue; } const [w, a] = partBits(u, m, A, B); let bits = w; for (const [q, y] of a) if ((A[1] + B[1]) / 2 > y) bits |= q; out[i] = bits; }
  return out; }
function modelParts(u, m){ if (!m.mesh.parts) attachParts(m.mesh, geoParts(u, m, m.b.static));
  if (m.detail && !m.detail.parts){ attachParts(m.detail, geoParts(u, m, m.b.detail)); if (m.fine) attachParts(m.fine, geoParts(u, m, m.b.fine)); (m.b.inst || []).filter(x => x.data.length).forEach((x, i) => attachParts(m.inst[i].m, instParts(u, m, x), true)); } }
// radars and flags have no parts of their own: the first go with whatever stands where they do, flags go by place
const radarPart = (u, m, r) => { if (r.part === undefined){ const p = [r.r.x, r.r.y, r.r.z]; r.part = partBits(u, m, p.map(v => v - 0.4), p.map(v => v + 0.4))[0]; } return r.part; };
// What one ship shows. Built up from her marks in order, so a replay shows the same damage.
function damageOf(u, m){
  const v = (BT.dv = BT.dv || {})[u.id] || (BT.dv[u.id] = {it:[], n:0, hull:[], tur:{}, bends:[], fholes:[], fsc:{}, msc:{}, dirty:false, tex:null, burnT:-9, seen:0});
  const src = u.marks || []; let work = 0;
  while (v.n < src.length && work++ < 10){ addMark(u, m, v, src[v.n], v.n); v.n++; }
  const S = BT.S; if ((u.dmg.fires.length || (u.burnt || []).length !== v.seen) && Math.abs(S.t - v.burnT) >= 2){ v.burnT = S.t; v.seen = (u.burnt || []).length; v.dirty = true; }
  itemStates(u, m, v); return v;
}
function addMark(u, m, v, k, idx){
  const c = k.mm / 381, seed = hash(idx * 7 + u.id * 131 + 3) * 40, D = norm([k.a, -Math.tan(k.f * Math.PI / 180), k.s]), st = m.b.static.p, L = u.L, gone = v.itSkip && v.itSkip.length ? v.itSkip : null; let hit = null, T = -1;
  const roof = k.loc === 'turretRoof', back = (q, l) => [q[0] - D[0] * l, q[1] - D[1] * l, q[2] - D[2] * l];
  if ((k.loc === 'turret' || roof) && m.turrets[k.tu]){
    const mt = m.turrets[k.tu], B = M4.mul(M4.T(mt.t.x, mt.t.y, mt.t.z || 0), M4.Ry(-k.tr * Math.PI / 180)), I = M4.inv(B), R0 = turretR(u.G.cal, u.d.main.n) * 0.8, p = mt.t.body.p;
    let dx = k.x - mt.t.x, dz = k.z - (mt.t.z || 0); const l = Math.hypot(dx, dz); if (l > R0){ dx *= R0 / l; dz *= R0 / l; }
    const aim = [mt.t.x + dx, mt.t.y + (roof ? 2 : 0.8 + 1.4 * hash(idx + 5)), (mt.t.z || 0) + dz], tryRay = (o, d) => castRay(p, M4.pt(I, o), norm(M4.dir(I, d)));
    hit = roof ? tryRay([aim[0], aim[1] + 40, aim[2]], [0, -1, 0]) : tryRay(back(aim, 50), D) || tryRay(back([mt.t.x, aim[1], mt.t.z || 0], 50), D);
    if (hit){ const Z = restMats(mt)[0]; hit = {p:M4.pt(Z, hit.p), n:norm(M4.dir(Z, hit.n))}; T = k.tu; }
  } else if (k.fn && sticksOf(u, m).fun.length){
    const F = sticksOf(u, m).fun, f = F.reduce((a, b) => Math.abs(b.x - k.x) < Math.abs(a.x - k.x) ? b : a), sd = k.s > 0 ? -1 : 1, y = f.base + (f.top - f.base) * (0.3 + 0.45 * hash(idx + 11)), x = f.x + (hash(idx + 2) - 0.5) * f.r;
    hit = castRay(st, [x, y, sd * 60], [0, 0, -sd], gone); v.fholes.push([x, y, sd * f.r * 0.7, f]);
  } else if (k.loc !== 'under'){
    const down = () => castRay(st, [k.x, 70, k.z], [0, -1, 0], gone), dkY = deckOf(u, clamp(0.5 - k.x / L, 0, 1), u.d.hull);
    if (k.loc === 'deck' || k.loc === 'deckEnds') hit = down();
    else { const h = k.loc === 'super' ? k.h : clamp(k.h, 0.5, Math.max(0.6, dkY - 0.35)), sd = (Math.abs(k.s) > 0.15 ? -k.s : k.z) >= 0 ? 1 : -1, z = k.loc === 'super' ? k.z : k.z;
      hit = castRay(st, back([k.x, h, z], 60), D, gone); if (!hit || k.loc !== 'super' && Math.abs(hit.p[1] - h) > 4) hit = castRay(st, [k.x, h, sd * 60], [0, 0, -sd], gone) || (k.loc === 'super' ? down() : null); }
  }
  // boats: a mark on one that was blown away goes to what stands behind her
  if (hit && T < 0 && !k.again && blastItems(u, m, v, k, hit.p, idx) && !k.fn){ itemStates(u, m, v); addMark(u, m, v, {...k, again:1}, idx); hit = null; }
  // masts and funnels take the wear of hits near them
  if (!k.again && (k.loc === 'super' || k.loc === 'ct' || k.fn)){ const S0 = sticksOf(u, m), w = Math.pow(k.kg / 871, 0.6) * (k.he ? 1.3 : 1) * (k.r === 2 ? 1 : k.r ? 0.35 : 0.4) * (u.small ? 2.5 : 1);
    S0.masts.forEach((q, i) => { if (Math.abs(q.x - k.x) > 13) return; const e = v.msc[i] = v.msc[i] || {s:0, d:0, top:0, low:0}, r = j => hash(u.id * 17 + i * 5 + j); e.s += w; e.d += k.s;
      const sd = Math.abs(e.d) > 0.1 ? Math.sign(e.d) : r(9) < 0.5 ? 1 : -1;
      if (!e.top && q.hy !== null && e.s > 1.5 + 1.8 * r(1)){ e.top = 1; v.bends.unshift({a:[q.tx, q.hy, 3.2, 16], py:q.foot, bit:1 << i * 2, ax:norm([sd, 0, (r(2) - 0.5) * 0.7]), ang:Math.min(118 + 34 * r(3), 86 + 57.3 * Math.atan(Math.max(0, q.foot - deckOf(u, clamp(0.5 - q.tx / u.L, 0, 1), u.d.hull) - 1.5) / (u.B * 0.5 + 0.5))) * Math.PI / 180, t:k.t, top:999, dur:2.6}); }
      if (!e.low && q.py !== null && e.s > 4.5 + 4 * r(4)){ e.low = 1; v.bends.push({a:[q.x, q.py, q.wx, 16], bit:2 << i * 2, ax:norm([sd, 0, (r(5) - 0.2) * 1.2]), ang:(11 + 15 * r(6)) * Math.PI / 180, t:k.t, top:999, dur:3.5}); } });
    S0.fun.forEach((f, i) => { if (Math.abs(f.x - k.x) > f.r + 7 && !k.fn) return; const e = v.fsc[i] = v.fsc[i] || {s:0, d:0, on:0}, r = j => hash(u.id * 23 + i * 7 + j + 40); e.s += w * (k.fn ? 1.6 : 1); e.d += k.s;
      if (!e.on && e.s > 4 + 3.5 * r(1)){ e.on = 1; v.bends.push({a:[f.x, f.base, f.r + 1.1, f.r + 1.4], bit:16 << i, ax:norm([(Math.sign(e.d) || 1), 0, (r(2) - 0.5) * 1.4]), ang:(6 + 9 * r(3)) * Math.PI / 180, t:k.t, top:f.top + 3, dur:4}); } });
    if (v.bends.length > NBEND) v.bends.length = NBEND; }
  if (!hit) return;
  // sizes in meters for a 15-inch shell: holes near true size, soot larger than life (starting values)
  const thick = dmgHoleK[k.loc]; let kind, H, R, q;
  if (k.r === 0){ kind = 0; H = k.he ? 0.8 * c : 0.6 * c; R = (k.he ? 5 : 3) * Math.pow(c, 0.8); q = k.he ? 0.9 : 0.62; }
  else if (k.r === 1){ kind = 1; H = 0.42 * c; R = 1.5 * c; q = 0.55; }
  else if (k.he){ kind = 2; H = 1.7 * c; R = 6.5 * Math.pow(c, 0.8); q = 0.96; }
  else { kind = 2; H = (thick ? 0.55 : 1.05) * c; R = (thick ? 3.8 : 5) * Math.pow(c, 0.8); q = 0.9; }
  const list = T >= 0 ? (v.tur[T] = v.tur[T] || []) : v.hull, near = list.find(o => Math.hypot(o.p[0] - hit.p[0], o.p[1] - hit.p[1], o.p[2] - hit.p[2]) < (o.H + H) * 0.8 && o.n[0] * hit.n[0] + o.n[1] * hit.n[1] + o.n[2] * hit.n[2] > 0.5);
  if (near){ near.H = Math.min(Math.hypot(near.H, H), 3.2); near.R = Math.min(Math.hypot(near.R, R * 0.6), 9); near.kind = Math.max(near.kind, kind); near.q = Math.max(near.q, q); }
  else { list.push({p:hit.p, n:hit.n, H, R, kind, q, seed}); const cap = T >= 0 ? DSLOT : DMAX; if (list.length > cap) list.splice(list.reduce((b, o, i) => o.R + o.H < list[b].R + list[b].H ? i : b, 0), 1); }
  v.dirty = true;
}
const burnR = f => Math.min(10, 2.2 + Math.sqrt(f.b || 0) * 0.55);
const fireTop = (u, f) => Math.max(f.h, deckOf(u, clamp(0.5 - f.xl / u.L, 0, 1), u.d.hull) + 0.2);
function damageTexture(u, v, m){
  const gl = R.gl, W = Math.max(DBIN, 12) * DSLOT, H = 7; if (!v.data) v.data = new Float32Array(W * H * 4); const A = v.data; A.fill(0); for (const r of [0, 3]) for (let i = 0; i < W; i++) A[(r * W + i) * 4 + 3] = -1;
  const put = (x, r, o) => { A.set([o.p[0], o.p[1], o.p[2], o.H], (r * W + x) * 4); A.set([o.n[0], o.n[1], o.n[2], o.R], ((r + 1) * W + x) * 4); A.set([o.kind, o.q, o.seed, o.burn || 0], ((r + 2) * W + x) * 4); };
  const burn = (f, on) => ({p:[f.xl, fireTop(u, f), f.zl], n:[0, 1, 0], H:0, R:burnR(f), kind:3, q:Math.min(1, 0.35 + (f.b || 0) / 50), seed:(Math.abs(f.xl) * 3.7) % 40, burn:on ? clamp(f.sev * 1.6, 0, 1) : 0});
  const chars = [...u.dmg.fires.map(f => burn(f, true)), ...(u.burnt || []).map(f => burn(f, false))].filter(o => o.R > 2.6), bins = Array.from({length:DBIN}, () => []);
  for (const o of [...chars, ...v.hull]){ const e = o.R * 1.75, a = clamp(Math.floor(((o.p[0] - e) / u.L + 0.5) * DBIN), 0, DBIN - 1), b = clamp(Math.floor(((o.p[0] + e) / u.L + 0.5) * DBIN), 0, DBIN - 1); for (let i = a; i <= b; i++) bins[i].push(o); }
  // a crowded stretch keeps its largest marks, but at most four burnt patches
  bins.forEach((l, i) => { const big = (a, b) => b.R + b.H * 3 - a.R - a.H * 3, ch = l.filter(o => o.kind === 3).sort(big).slice(0, 4); [...ch, ...l.filter(o => o.kind !== 3).sort(big)].slice(0, DSLOT).forEach((o, j) => put(i * DSLOT + j, 0, o)); });
  for (const T in v.tur) if (T < DBIN) v.tur[T].slice(0, DSLOT).forEach((o, j) => put(T * DSLOT + j, 3, o));
  itemTexels(A, W, m, v);
  gl.activeTexture(gl.TEXTURE6); if (!v.tex){ v.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.tex); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); }
  gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, A); gl.activeTexture(gl.TEXTURE0); v.dirty = false; v.ready = true;
}
function freeDamage(){ const gl = R.gl; for (const v of Object.values(BT.dv || {})){ if (v.tex) gl.deleteTexture(v.tex); (v.caps || []).forEach(meshFree); } BT.dv = {}; }
// ---- broken in two ----
// The inside of the hull at the break: a dark bulkhead and torn decks, taken from the hull's own cross-section
function breakCaps(u, m, xb){
  const st = m.b.static, p = st.p; return [1, -1].map(sd => { const x = xb + sd * 5.5, seg = [];
    for (let i = 0; i < p.length; i += 9){ if (st.m[(i / 3) * 4] !== 1) continue; const q = []; for (const [a, c] of [[0, 3], [3, 6], [6, 0]]){ const da = p[i + a] - x, dc = p[i + c] - x; if (da * dc < 0){ const f = da / (da - dc); q.push([p[i + a + 1] + (p[i + c + 1] - p[i + a + 1]) * f, p[i + a + 2] + (p[i + c + 2] - p[i + a + 2]) * f]); } } if (q.length === 2) seg.push(q); }
    const G = {p:[], n:[], c:[], m:[]}, quad = (P, n, c) => { for (const i of [0, 1, 2, 0, 2, 3]){ G.p.push(...P[i]); G.n.push(...n); G.c.push(c, c * 0.88, c * 0.8); G.m.push(0, 0, 0.95, 0.8); } };
    for (const [a, b] of seg) quad([[x, a[0], a[1]], [x, b[0], b[1]], [x, b[0], 0], [x, a[0], 0]], [-sd, 0, 0], 0.13);
    const ys = seg.flat().map(q => q[0]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = y1 - 2.4; y > y0 + 1; y -= 2.5){ let w = 0; for (const [a, b] of seg) if ((a[0] - y) * (b[0] - y) <= 0 && a[0] !== b[0]) w = Math.max(w, Math.abs(a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]))); if (w > 1) quad([[x, y, -w], [x, y, w], [x - sd * 11, y, w], [x - sd * 11, y, -w]], [0, 1, 0], 0.2); }
    return meshFromGeo(G); });
}
// Each half floods from its broken end, stands up and goes down, one sooner than the other
function halfMats(u, pose, t){
  const s = clamp(u.sinking || 0, 0, 1), L = u.L, xb = u.breakX, amp = seaAmp(), X = pose.x - BT.F[0], Z = -(pose.y - BT.F[1]), r = j => hash(u.id * 29 + j), H = M4.Ry(Math.PI / 2 - pose.h * Math.PI / 180);
  return [1, -1].map(sd => { const Lh = L / 2 - sd * xb, big = Lh > L / 2, tilt = (big ? 24 + 22 * r(sd + 3) : 48 + 26 * r(sd + 5)) * Math.PI / 180, e = clamp(s * (big ? 1.15 : 1.5), 0, 1), th = tilt * e * e * (3 - 2 * e) + 0.05 * Math.min(1, s * 25);
    const goes = Lh * Math.sin(tilt) + 24, y = 0.1 * amp * Math.sin(t * 0.5 + sd) - goes * Math.pow(s, big ? 2.3 : 1.7) - 1.5 * Math.min(1, s * 12), roll = (r(sd + 7) - 0.5) * 0.9 * s * sd, dx = sd * (1 + 15 * s);
    return {sd, M:M4.mul(M4.T(X, y, Z), M4.mul(H, M4.mul(M4.T(xb + dx, 0, 0), M4.mul(M4.Rx(roll), M4.mul(M4.Rz(sd * th), M4.T(-xb, 0, 0))))))}; });
}
const matAt = (e, x) => e.halves ? e.halves[x >= e.u.breakX ? 0 : 1].M : e.M;
const turretGone = (e, mt) => !!e.halves && Math.abs(mt.t.x - e.u.breakX) < turretR(e.u.G.cal, e.u.d.main.n) * 1.5;
// a point of the sound ship where it is now, after masts have fallen
function bendPt(v, p){ if (!v) return p; let q = p; for (const b of v.bends){ if (!b.now || Math.abs(p[0] - b.a[0]) > b.a[2] || Math.abs(p[2]) > b.a[3] || p[1] < b.a[1] || p[1] > b.top) continue;
    const o = [b.a[0], b.py ?? b.a[1], 0], w = q.map((x, i) => x - o[i]), c = Math.cos(b.now), s = Math.sin(b.now), k = b.ax, d = k[0] * w[0] + k[2] * w[2], cr = [-k[2] * w[1], k[2] * w[0] - k[0] * w[2], k[0] * w[1]]; q = w.map((x, i) => o[i] + x * c + cr[i] * s + k[i] * d * (1 - c)); } return q; }
// everything a frame needs to know about one ship's damage; null draws her sound
function damageFrame(e, a, fov, H){
  const u = e.u; e.dv = null; e.halves = null; const broke = u.exploded && u.breakX !== undefined && u.sinking > 0; if (!(BT.damage && ((u.marks || []).length || u.dmg.fires.length || (u.burnt || []).length || u.planes.wreckT !== undefined || u.planes.list && u.planes.list.some(q => q.st === 'lost'))) && !broke && !planeUp(u)) return; if (!damageShaders()) return;
  // a measured model may carry its turrets a few meters from the battle's figures: break her at the turret that is seen
  if (broke && !u.breakFit){ u.breakFit = true; const mt = e.m.turrets[u.breakT]; if (mt) u.breakX = clamp(mt.t.x * 0.94, -u.L * 0.36, u.L * 0.36); }
  if (broke) e.halves = halfMats(u, e.pose, SC.t);
  const size = u.L * H / (Math.max(e.dist, 1) * 2 * Math.tan(fov / 2)); if (!broke && size < (R.qName === 'low' ? 170 : 45)) return;
  const v = damageOf(u, e.m); if (v.dirty || !v.ready) damageTexture(u, v, e.m); e.dv = v; const tn = BT.S.t + (a - 1) * SIM_DT;
  for (const b of v.bends){ const k = clamp((tn - b.t) / b.dur, 0, 1); b.now = BT.damage ? b.ang * k * k * (1 + 0.12 * Math.sin(k * 9) * (1 - k)) : 0; }
  if (v.bends.length) modelParts(u, e.m);
  if (broke && !v.caps) v.caps = breakCaps(u, e.m, u.breakX);
}
function setBends(p, v){ const gl = R.gl, l = v ? v.bends.filter(b => b.now) : []; gl.uniform1i(p.u.uNB, l.length); if (!l.length) return; const f = fn => new Float32Array(NBEND * 4).map((_, i) => i < l.length * 4 ? fn(l[i >> 2])[i & 3] : 0);
  gl.uniform4fv(p.u.uBa, f(b => b.a)); gl.uniform4fv(p.u.uBb, f(b => [b.ax[0], b.ax[2], Math.cos(b.now), Math.sin(b.now)])); gl.uniform4fv(p.u.uBc, f(b => [b.top, b.py ?? b.a[1], b.bit, 0])); }
function setCut(p, u, h){ R.gl.uniform4f(p.u.uCut, h ? h.sd : 0, h ? u.breakX : 0, u.id * 3.7 + 1.3, h ? 1 : 0); }
// marks: group 0 is the hull, 1 a turret
function setDamage(p, e, group, slot){ const gl = R.gl; gl.uniform4f(p.u.uDm, group, slot, e.u.L, BT.damage && e.dv.ready ? 1 : 0); }
function bindDamage(p, e){ const gl = R.gl; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, e.dv.tex); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(p.u.uDmg, 6); }
// Barrels of a knocked-out turret stand each at their own angle: some droop, some stay where they were
function gunsOf(mt){ if (mt.split) return mt.split; const g = mt.t.guns, z = mt.t.muzzles.map(q => q[2]); if (z.length < 2) return (mt.split = [mt.g]);
  const out = z.map(() => ({p:[], n:[], c:[], m:[]})); for (let i = 0; i < g.p.length; i += 9){ const c = (g.p[i + 2] + g.p[i + 5] + g.p[i + 8]) / 3, k = z.reduce((b, v, j) => Math.abs(v - c) < Math.abs(z[b] - c) ? j : b, 0), o = out[k]; for (let j = 0; j < 9; j++){ o.p.push(g.p[i + j]); o.n.push(g.n[i + j]); o.c.push(g.c[i + j]); } for (let j = 0; j < 12; j++) o.m.push(g.m[i / 3 * 4 + j]); }
  return (mt.split = out.map(o => o.p.length ? meshFromGeo(o) : null)); }
function gunMats(e, i, base){ const u = e.u, mt = e.m.turrets[i], tu = u.turrets[i]; if (!BT.damage || !tu || tu.ok !== 'out') return [[mt.g, e.halves ? M4.mul(base, e.TM[i][1]) : e.TM[i][3]]];
  const k = clamp((BT.S.t - (tu.outT ?? -99)) / 2, 0, 1), B = M4.mul(base, M4.mul(e.TM[i][0], M4.T(...mt.t.trun)));
  return gunsOf(mt).map((g, j) => { const r = hash(u.id * 37 + i * 11 + j * 3), to = r < 0.6 ? -1.5 - 3 * hash(u.id + i * 5 + j * 13) : tu.elev + (r - 0.8) * 5; return [g, M4.mul(B, M4.Rz((tu.elev + (to - tu.elev) * k * k) * Math.PI / 180))]; }).filter(q => q[0]); }

// ---- sound: sound.js beside the page makes the noises, this decides what is heard, when and from where ----
// Each sound sets out from its ship and is heard when it has crossed the distance to the camera at 340 m/s, on the battle's own clock:
// pausing holds it and faster speeds bring it sooner. It only listens; nothing here may change S or use S.rnd.
const SND = {K:null, q:[], clk:0, alert:0, guns:[], heard:0, came:new Set(),
  opt:Object.assign({on:true, vol:70, small:false}, LS.get('bsd.sound', null) || {}),
  apply(){ const K = this.K; if (!K) return; K.volume(this.opt.on ? clamp(this.opt.vol, 0, 100) / 100 : 0); K.smallSpeakers(!!this.opt.small); },
  save(){ LS.set('bsd.sound', this.opt); this.apply(); document.querySelectorAll('#bMute').forEach(b => { b.setAttribute('aria-pressed', !!this.opt.on); b.textContent = this.opt.on ? 'Sound on' : 'Sound off'; }); },
  // called from the click that starts a battle, since browsers allow sound only after one
  start(S){ this.stop(); this.clk = 0; this.alert = 0; this.airN = 0; this.came.clear();
    try { if (!this.K && window.BSD_SOUND){ const A = window.AudioContext || window.webkitAudioContext; if (A) this.K = window.BSD_SOUND(new A()); }
      if (!this.K) return; if (this.K.ctx.state !== 'running') this.K.ctx.resume().catch(() => {}); this.apply();
      this.K.prepare(S.ships.slice().sort((a, b) => (b.side === S.player) - (a.side === S.player)).flatMap(u => [u.G.cal * 25.4, u.secGuns ? u.SEC.cal * 25.4 : 0]).filter(x => x > 0)); } catch(e){ console.error(e); this.K = null; } },
  stop(){ this.q.length = 0; this.guns.length = 0; if (this.K){ this.K.clear(); this.K.quiet && this.K.quiet(); } },
  // sea, wind, rain and the engines of the nearest ship, as heard from the camera. They stop while the battle is paused.
  background(S){ const K = this.K, c = BT.camAbs; if (!K.quiet || !c) return; if (BT.paused || BT.ui !== 'run'){ K.quiet(); return; }
    const low = 1 / (1 + Math.max(0, c[1] - 15) / 220); K.sea((0.22 + 0.19 * clamp(seaNow(S), 0, 4)) * low, clamp((S.windV || 0) / 17, 0, 1) * (0.5 + 0.5 * low));
    let wet = 0; if (S.squalls) for (const p of S.squalls) wet = Math.max(wet, clamp((p.r - Math.hypot(p.x - c[0], p.y + c[2])) / 500, 0, 1)); K.rain(wet);
    let u = null, best = 600; for (const w of S.ships){ if (!alive(w) || w.sinking || w.fort) continue; const d = Math.hypot(Math.max(0, Math.hypot(w.x - c[0], -w.y - c[2]) - w.L * 0.35), c[1]); if (d < best){ best = d; u = w; } }
    if (K.planes && S.flights){ let v = 0; for (const f of S.flights) if (flying(f)) v = Math.max(v, Math.pow(1 - Math.min(1, Math.hypot(f.x - c[0], -f.y - c[2], f.z - c[1]) / 2500), 2) * Math.min(1.2, 0.6 + liveIn(f).length * 0.12)); K.planes(v); }
    if (u) K.engine(clamp(u.v / u.vmax0, 0, 1), Math.pow(1 - best / 600, 1.5), !!(u.d && u.d.mach && u.d.mach.engine === 'vte')); else K.engine(0, 0); },
  // Heavy shells about to fall near the camera are heard coming, one sound for a salvo, timed to end as the splash is heard.
  incoming(S){ const c = BT.camAbs; if (!c || BT.paused || BT.ui !== 'run' || BT.speed >= 10 || c[1] > 500) return; const now = S.t + BT.acc;
    for (const e of S.shells){ if (!e.main || this.came.has(e.sid)) continue; const left = (e.t0 + e.tof - now) / BT.speed; if (left > 2.6 || left < 0.25) continue; const dx = e.x1 - c[0], dz = -e.y1 - c[2], flat = Math.hypot(dx, dz); if (flat > 700) continue;
      this.came.add(e.sid); const r = BT.camRight || [1, 0, 0]; if (this.K.incoming({sec:left + flat / 340 / BT.speed, dist:Math.hypot(flat, c[1]), pan:flat > 1 ? (dx * r[0] + dz * r[2]) / flat * Math.min(1, flat / 60) : 0})) this.heard++; } },
  // what happened since the last frame. A ship's turrets firing together are one salvo; shells falling close together one splash.
  take(S){ if (!this.K || !S.fx.length) return; const fire = {}, spl = [], add = (kind, x, y, o, max) => { if (this.q.length < 400) this.q.push({kind, x, y, o, max, t:this.clk}); };
    for (const e of S.fx){ const u = S.ships[e.id];
      if (e.k === 'splash'){ if (e.torp) continue; const p = spl.find(p => Math.hypot(p.x - e.x, p.y - e.y) < 400); if (p) p.kg = Math.max(p.kg, e.kg), p.n++; else spl.push({x:e.x, y:e.y, kg:e.kg, n:1}); continue; }
      if (!u) continue;
      if (e.k === 'fire') fire[u.id] = (fire[u.id] || 0) + (u.turrets[e.t] ? u.turrets[e.t].n : 2);
      else if (e.k === 'secFire') add('sec', u.x, u.y, {mm:u.SEC.cal * 25.4, n:3}, 9000);
      else if (e.k === 'hit') e.torp ? add('torpedo', u.x, u.y, {}, 25000) : add(e.main ? 'hit' : 'secHit', u.x, u.y, {kg:e.kg || 400, pen:!!e.pen}, e.main ? 12000 : 4000);
      else if (e.k === 'land') add('hit', e.x, e.y, {kg:e.kg, pen:true}, 14000);
      else if (e.k === 'explode') add('magazine', u.x, u.y, {}, 60000); }
    for (const id in fire){ const u = S.ships[id]; add('gun', u.x, u.y, {mm:u.G.cal * 25.4, n:fire[id]}, 45000); }
    for (const p of spl) add('splash', p.x, p.y, {kg:p.kg * Math.min(2, Math.sqrt(p.n))}, 3500); },
  // let through what has reached the camera. A camera that jumps closer to a ship has missed what already went by.
  step(S, dt){ if (!this.K) return; const run = BT.paused ? 0 : dt * BT.speed; this.clk += run; const K = this.K, now = K.ctx.currentTime, fast = BT.speed >= 10;
    if (S.alert && S.alert.n !== this.alert){ this.alert = S.alert.n; if (BT.ui === 'run') K.alarm(); }
    if (S.airAlert && S.airAlert.n !== this.airN){ this.airN = S.airAlert.n; if (BT.ui === 'run') K.alarm(); }
    if (K.ctx.state !== 'running'){ this.q.length = 0; return; } // blocked or asleep: do not save it all up
    this.background(S); this.incoming(S);
    this.guns = this.guns.filter(t => t > now); const c = BT.camAbs, r = BT.camRight || [1, 0, 0];
    this.q = this.q.filter(e => { const dx = e.x - c[0], dz = -e.y - c[2], flat = Math.hypot(dx, dz), d = Math.hypot(flat, c[1]), late = this.clk - e.t - d / 340; if (late < 0) return this.clk - e.t < 400; if (late > run + 1.5 || d > e.max) return false;
      const gun = e.kind === 'gun' || e.kind === 'sec'; if (fast && (e.kind === 'sec' || e.kind === 'secHit' || e.kind === 'splash')) return false;
      if (gun && this.guns.length >= (BT.speed >= 30 ? 2 : fast ? 5 : 16) && (fast || d > 1500)) return false; // a crowded battle keeps the near guns
      const o = Object.assign({dist:d, pan:flat > 1 ? (dx * r[0] + dz * r[2]) / flat * Math.min(1, flat / 60) : 0, delay:Math.random() * 0.05}, e.o), len = K[{sec:'gun', secHit:'hit'}[e.kind] || e.kind](o); if (len){ this.heard++; if (gun) this.guns.push(now + len * 0.5); } return false; }); }
};
const soundHTML = () => window.BSD_SOUND ? `<div class="bsnd"><button class="btn sm" id="bMute" aria-pressed="${!!SND.opt.on}" title="Key: M">${SND.opt.on ? 'Sound on' : 'Sound off'}</button><input type="range" id="bVol" min="0" max="100" value="${+SND.opt.vol}" aria-label="Volume"></div>` : '';
const smallHTML = () => window.BSD_SOUND ? `<label class="chk"><input type="checkbox" id="bSmall" ${SND.opt.small ? 'checked' : ''}> Phone or laptop speakers: add higher notes so big guns still sound big</label>` : '';

// ---- effects from the simulation ----
function battleFx(t){
  SND.take(BT.S);
  const S = BT.S, P = BT.parts, q = R.q, near = (x, y, r) => Math.hypot(x - BT.camAbs[0], -y - BT.camAbs[2]) < r;
  for (const e of S.fx){
    if (e.k === 'splash'){ (BT.plotSplash = BT.plotSplash || []).push({x:e.x, y:e.y, t:S.t}); if (BT.plotSplash.length > 400) BT.plotSplash.shift(); if (!near(e.x, e.y, 26000)) continue;
      if (R.look2){ GFX.splash([e.x, 0, -e.y], e.kg, Math.hypot(e.x - BT.camAbs[0], -e.y - BT.camAbs[2])); continue; }
      const h = 10 + 0.07 * e.kg, n = Math.round(clamp(6 + e.kg / 50, 5, 24) * q.particles), sp = 2 + e.kg / 220;
      for (let k = 0; k < n; k++){ const a = Math.random() * 6.283, r = Math.random() * sp, up = Math.sqrt(2 * 9.8 * h) * (0.3 + 0.7 * Math.pow(Math.random(), 0.5));
        P.push({k:4, p:[e.x + Math.cos(a) * r, 0.5, -e.y + Math.sin(a) * r], v:[Math.cos(a) * 1.2, up, Math.sin(a) * 1.2], age:0, life:3.5 + Math.random() * 2.5 + e.kg / 400, drag:0.35, g:9.8}); }
      continue; }
    if (e.k === 'planeDown'){ (BT.falls = BT.falls || []).push({n:BT.fallN = (BT.fallN || 0) + 1, x:e.x, y:e.y, z:Math.max(e.z, 8), h:e.h, v:e.v, vz:2, a:0, r:0, spin:Math.random() < 0.5 ? 1.6 : -1.6, T:e.T}); continue; }
    const u = S.ships[e.id]; if (!u) continue;
    if (e.k === 'land'){ (BT.plotSplash = BT.plotSplash || []).push({x:e.x, y:e.y, t:S.t, land:1}); if (near(e.x, e.y, 30000)) earthBurst(e); continue; }
    const ent = BT.ent && BT.ent[u.id]; if (!ent) continue;
    if (e.k === 'fire'){ const tm = ent.TM[e.t], mt = ent.m.turrets[e.t]; if (!tm || !mt) continue;
      (BT.recoil[u.id] = BT.recoil[u.id] || [])[e.t] = 1.6;
      mt.t.muzzles.forEach(mz => { const p = absPt(tm[3], mz), dir = M4.dir(tm[3], [1, 0, 0]);
        if (R.look2){ GFX.fire(p, dir, u.G.cal * 25.4, Math.hypot(p[0] - BT.camAbs[0], p[2] - BT.camAbs[2]), mz === mt.t.muzzles[mt.t.muzzles.length >> 1], u.d.nation); return; }
        BT.flashes.push({p, age:0, life:0.4, s:1});
        if (near(p[0], -p[2], 14000)) for (let k = 0; k < 10 * q.particles; k++) P.push({k:3, p:p.slice(), v:[dir[0] * (40 + Math.random() * 45) + (Math.random() - 0.5) * 6, dir[1] * 45 + Math.random() * 4, dir[2] * (40 + Math.random() * 45) + (Math.random() - 0.5) * 6], age:0, life:4 + Math.random() * 4, drag:1.6, wind:0.3}); });
      if (u.id === BT.focusId && CAM.dist < 800) BT.shake = 0.4; }
    else if (e.k === 'secFire'){ for (let k = 0; k < 3; k++){ const p = absPt(ent.M, [(Math.random() - 0.5) * u.L * 0.4, u.s.freeboard + 1, e.side * u.B * 0.5]); if (R.look2) GFX.fire(p, norm(M4.dir(ent.M, [0, 0.12, e.side])), 140, Math.hypot(p[0] - BT.camAbs[0], p[2] - BT.camAbs[2]), k === 1, u.d.nation); else BT.flashes.push({p, age:Math.random() * 0.2, life:0.25, s:0.35}); } }
    else if (e.k === 'hit'){ const p = absPt(matAt(ent, e.xl), [e.xl, Math.max(e.h, 0.5), e.zl]);
      if (R.look2){ GFX.hit(p, e.pen, e.kg || 400, Math.hypot(p[0] - BT.camAbs[0], p[2] - BT.camAbs[2])); continue; }
      BT.flashes.push({p, age:0, life:e.pen ? 0.8 : 0.45, s:e.pen ? 2.2 : 1.2});
      for (let k = 0; k < (e.pen ? 18 : 8) * q.particles; k++) P.push({k:5, p:[p[0] + (Math.random() - 0.5) * 6, p[1] + Math.random() * 3, p[2] + (Math.random() - 0.5) * 6], v:[(Math.random() - 0.5) * 8, 6 + Math.random() * 8, (Math.random() - 0.5) * 8], age:0, life:6 + Math.random() * 6, drag:0.4, wind:0.25});
      if (!e.pen && e.main) for (let k = 0; k < 6; k++) P.push({k:4, p:[p[0], p[1], p[2]], v:[(Math.random() - 0.5) * 10, 8 + Math.random() * 10, (Math.random() - 0.5) * 10], age:0, life:2, drag:0.5, g:9.8}); }
    else if (e.k === 'explode'){ const p = absPt(ent.M, [e.xl || 0, u.s.freeboard + 4, 0]);
      if (u.id === BT.focusId) BT.shake = 1.2; if (R.look2){ GFX.explode(p, u.L); continue; }
      BT.flashes.push({p, age:0, life:2.5, s:9}); BT.flashes.push({p:[p[0] + u.L * 0.25, p[1], p[2]], age:0, life:2, s:6});
      for (let k = 0; k < 90 * q.particles; k++){ const a = Math.random() * 6.283, r = Math.random() * u.L * 0.3;
        P.push({k:6, p:[p[0] + Math.cos(a) * r, p[1] + Math.random() * 20, p[2] + Math.sin(a) * r], v:[Math.cos(a) * 6, 25 + Math.random() * 70, Math.sin(a) * 6], age:0, life:25 + Math.random() * 30, drag:0.25, wind:0.12}); }
      if (u.id === BT.focusId) BT.shake = 1.2; }
  }
  S.fx.length = 0;
}
function battleParticles(dt, ents){
  const S = BT.S, P = BT.parts, q = R.q, wind = windR();
  const emit = (key, rate, fn) => { BT[key] = (BT[key] || 0) + rate * dt * q.particles; while (BT[key] > 1){ BT[key] -= 1; fn(); } };
  for (const ent of ents){ const u = ent.u; if (!ent.near) continue;
    const boil = byV(BOILERS, u.d.mach.boiler), coal = boil.fuel === 'coal';
    const app = [wind[0] - u.v * ent.fwd[0], 0, wind[2] - u.v * ent.fwd[2]];
    if (u.target !== 'hulk' && (!u.sinking || u.sinking < 0.4)) for (const tp of ent.m.b.funnelTops){ emit('fs' + u.id + tp[0], (coal ? 8 : boil.fuel === 'mixed' ? 6 : 4) * (u.smoke ? 3 : 1) * (0.5 + u.v / 12) / ent.m.b.funnelTops.length * 2, () => {
      const p = absPt(matAt(ent, tp[0]), bendPt(ent.dv, [tp[0] + (Math.random() - 0.5) * tp[3], tp[1], (Math.random() - 0.5) * tp[3] * 0.5]));
      P.push({k:u.smoke ? 5 : 0, p, v:[app[0] * 0.5 + (Math.random() - 0.5), 3 + Math.random() * 1.5, app[2] * 0.5 + (Math.random() - 0.5)], age:0, life:(u.smoke ? 30 : 12) + Math.random() * 8, drag:0.15, wind:0.35, coal}); }); }
    for (const f of u.dmg.fires){ emit('fi' + u.id + f.xl.toFixed(1), (2 + f.sev * 10), () => {
      const p = absPt(matAt(ent, f.xl), [f.xl + (Math.random() - 0.5) * 6, fireTop(u, f) + 0.8, f.zl + (Math.random() - 0.5) * 4]); if (p[1] < 0.3) return;
      P.push({k:5, p, v:[app[0] * 0.3, 3 + Math.random() * 4, app[2] * 0.3], age:0, life:10 + Math.random() * 8, drag:0.2, wind:0.4});
      if (R.look2) GFX.flame([p[0], p[1] + Math.random() * 1.5, p[2]], f.sev); else if (Math.random() < 0.6) BT.flashes.push({p:[p[0], p[1] + Math.random() * 2, p[2]], age:0, life:0.35 + Math.random() * 0.3, s:0.35 + f.sev * 0.5, fire:true}); }); }
    if (ent.halves && u.sinking < 0.75) for (const h of ent.halves) emit('br' + u.id + h.sd, 7 * (1 - u.sinking), () => { const p = absPt(h.M, [u.breakX + h.sd * (2 + Math.random() * 7), u.s.freeboard + 1, (Math.random() - 0.5) * u.B * 0.7]); p[1] = Math.max(p[1], 1); P.push({k:5, p, v:[app[0] * 0.3, 7 + Math.random() * 7, app[2] * 0.3], age:0, life:12 + Math.random() * 10, drag:0.2, wind:0.35}); if (R.look2) GFX.flame([p[0], p[1] + 1, p[2]], 1); else if (Math.random() < 0.5) BT.flashes.push({p:[p[0], p[1] + 1, p[2]], age:0, life:0.5, s:0.7, fire:true}); });
    if (BT.damage){ const drift = [app[0] * 0.3, 1.6 + Math.random(), app[2] * 0.3];
      // fires that are out go on smouldering, dead turrets smoke, holed funnels leak
      for (const f of u.burnt || []){ const age = S.t - f.end; if (age > 260) continue; emit('bu' + u.id + f.xl.toFixed(1), 2.2 * (1 - age / 260), () => { const p = absPt(matAt(ent, f.xl), [f.xl + (Math.random() - 0.5) * 5, fireTop(u, f) + 0.4, f.zl + (Math.random() - 0.5) * 3]); if (p[1] > 0.3) P.push({k:0, p, v:drift.slice(), age:0, life:8 + Math.random() * 6, drag:0.2, wind:0.4}); }); }
      u.turrets.forEach((tu, i) => { if (tu.outT === undefined || !ent.m.turrets[i] || turretGone(ent, ent.m.turrets[i])) return; const age = S.t - tu.outT; if (age > 420) return; emit('to' + u.id + '_' + i, 3 * (1 - age / 420), () => { const g = ent.m.turrets[i].t, p = absPt(matAt(ent, g.x), [g.x + (Math.random() - 0.5) * 3, g.y + 2.8, (g.z || 0) + (Math.random() - 0.5) * 3]); if (p[1] > 0.3) P.push({k:age < 130 ? 5 : 0, p, v:drift.slice(), age:0, life:7 + Math.random() * 5, drag:0.2, wind:0.4}); }); });
      if (ent.dv && !u.sinking) ent.dv.fholes.slice(0, 3).forEach((q, i) => emit('fh' + u.id + '_' + i, (coal ? 4 : 2.6) * (0.4 + u.v / 14), () => { const p = absPt(ent.M, bendPt(ent.dv, q)); P.push({k:0, p, v:[app[0] * 0.4, 1.2 + Math.random(), app[2] * 0.4], age:0, life:8 + Math.random() * 5, drag:0.15, wind:0.35, coal}); })); }
    if (u.v > 1 && ent.dist < 3000 && u.target !== 'raft') emit('sp' + u.id, (u.v * 1.2 + seaAmp() * 8) * 0.5, () => {
      const sd = Math.random() < 0.5 ? 1 : -1, f = 0.02 + Math.random() * 0.1, x = xOf(f, u.d.hull.L), z = halfWAt(f, u.d.hull) * 0.9 * sd;
      const p = absPt(ent.M, [x, 0.4 + Math.random() * 0.6, z]);
      P.push({k:2, p, v:[ent.fwd[0] * u.v * 0.1 + (Math.random() - 0.5), 2 + Math.random() * 3 + u.v * 0.12, ent.fwd[2] * u.v * 0.1 + (Math.random() - 0.5)], age:0, life:0.9 + Math.random() * 0.8, drag:0.6, g:9.8}); });
  }
  BT.parts = P.filter(s => (s.age += dt) < s.life);
  if (BT.parts.length > 5000) BT.parts.splice(0, BT.parts.length - 5000);
  for (const s of BT.parts){ const k = Math.exp(-dt * s.drag);
    s.v[0] = s.v[0] * k + (s.wind ? (wind[0] - s.v[0]) * s.wind * dt : 0); s.v[2] = s.v[2] * k + (s.wind ? (wind[2] - s.v[2]) * s.wind * dt : 0);
    s.v[1] = s.v[1] * (s.k === 3 ? k : 0.995) - (s.g || 0) * dt + (s.k === 3 ? 0.8 * dt : 0);
    s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt; if (s.g && s.p[1] < 0){ s.p[1] = 0; s.v[1] = 0; s.age = Math.max(s.age, s.life - 0.5); } }
}
// smoke screens from the simulation, as slow drifting puffs
function smokeScreenParts(){ const out = []; for (const p of BT.S.smoke){ const n = 6; for (let k = 0; k < n; k++){ const a = k / n * 6.283 + p.age * 0.002; out.push([p.x + Math.cos(a) * p.r * 0.55 - BT.F[0], 8 + (k % 3) * 9, -(p.y + Math.sin(a) * p.r * 0.55) + BT.F[1], clamp(p.age / smokeLife(BT.S), 0.05, 0.95), 6]); } } return out; }

// bubble tracks: a line of foam that widens and fades astern of each torpedo
function torpWakes(a){ const S = BT.S, out = [], kd = S.night ? 4 : 2; for (const q of S.torps){ if (!torpKnown(S, q) || Math.hypot(q.x - BT.camAbs[0], q.y + BT.camAbs[2]) > 6000) continue; const sn = Math.sin(q.h), cs = Math.cos(q.h), f = q.v * SIM_DT * (a - 1), len = Math.min(q.run, 480);
  for (let d = 0; d < len; d += 1.3 + d * 0.012) out.push([q.x + sn * (f - d) - BT.F[0], 0.5, -(q.y + cs * (f - d)) + BT.F[1], 0.12 + 0.8 * d / 480, kd]); } return out; }

// ---------- Battle: aircraft you can see ----------
// Simple shapes, one per type, in meters with the nose toward +x. Drawing only: nothing here feeds back into the battle
function planeModel(type){
  if (!GeoClass) GeoClass = buildShip(TEMPLATES[0].make(TEMPLATES[0].snaps[0].s), {}).static.constructor;
  const g = new GeoClass(() => [0.5, 0.5, 0.5]), torp = new GeoClass(() => [0.4, 0.4, 0.4]), dark = [0.07, 0.07, 0.08], metal = [0.34, 0.35, 0.36], glass = [0.2, 0.26, 0.3];
  // fuselage from rings [x, y, half width, half height]; upper sides in one color, undersides in another
  const loft = (G, rings, up, low, n = 10) => { const pt = (r, k) => { const a = k / n * 2 * Math.PI; return [r[0], r[1] + r[3] * Math.sin(a), r[2] * Math.cos(a)]; }; for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++){ const a = (k + 0.5) / n * 2 * Math.PI; G.quad(pt(rings[i], k), pt(rings[i + 1], k), pt(rings[i + 1], k + 1), pt(rings[i], k + 1), Math.sin(a) > -0.2 ? up : low, [0, Math.sin(a), Math.cos(a)]); } const e = rings[0], f = rings[rings.length - 1]; for (let k = 0; k < n; k++){ G.tri([e[0], e[1], 0], pt(e, k), pt(e, k + 1), up, [1, 0, 0]); G.tri([f[0], f[1], 0], pt(f, k), pt(f, k + 1), up, [-1, 0, 0]); } };
  // a wing half on each side: root and tip as [leading edge x, trailing edge x, z, y]
  const wing = (r, t, th, up, low) => { for (const s of [1, -1]){ const a = [r[0], r[3], r[2] * s], b = [t[0], t[3], t[2] * s], c = [t[1], t[3], t[2] * s], d = [r[1], r[3], r[2] * s], u = p => [p[0], p[1] + th, p[2]]; g.quad(u(a), u(b), u(c), u(d), up, [0, 1, 0]); g.quad(a, b, c, d, low, [0, -1, 0]); g.quad(a, b, u(b), u(a), up, [1, 0, 0]); g.quad(d, c, u(c), u(d), up, [-1, 0, 0]); g.quad(b, c, u(c), u(b), up, [0, 0, s]); } };
  const fin = (x0, x1, x2, x3, y0, y1, col) => { for (const s of [0.07, -0.07]) g.quad([x0, y0, s], [x1, y1, s], [x2, y1, s], [x3, y0, s], col, [0, 0, s]); g.quad([x0, y0, 0.07], [x1, y1, 0.07], [x1, y1, -0.07], [x0, y0, -0.07], col, [1, 0, 0]); };
  const disc = (x, y, z, r, col, d) => g.cyl(x, y, z, r, r, 0.03 * d, 14, col), prop = (x, y, r) => { for (const a of [0.4, 2.5, 4.6]) g.tube([x, y, 0], [x, y + Math.sin(a) * r, Math.cos(a) * r], 0.11, 0.07, 4, dark); };
  if (type === 'swordfish'){
    const up = [0.36, 0.39, 0.38], low = [0.63, 0.69, 0.66];
    loft(g, [[4.1, 0, 0.5, 0.5], [3.9, 0, 0.72, 0.72], [2.9, 0, 0.72, 0.75], [1.2, 0.05, 0.6, 0.85], [-1.6, 0.1, 0.55, 0.75], [-6, 0.3, 0.14, 0.28]], up, low);
    g.tube([4.15, 0, 0], [3.2, 0, 0], 0.78, 0.8, 14, metal); prop(4.4, 0, 1.75);
    wing([2.1, 0.2, 0, 1.75], [1.75, -0.1, 6.94, 1.95], 0.16, up, low); wing([1.7, -0.2, 0.5, -0.65], [1.4, -0.45, 6.65, -0.4], 0.16, up, low);
    for (const s of [1, -1]) for (const z of [2.2, 5.3]) for (const x of [1.35, 0.1]) g.tube([x, -0.5, z * s], [x + 0.2, 1.85, z * s], 0.05, 0.05, 4, metal);
    for (const s of [1, -1]){ g.tube([1.4, 0.7, 0.4 * s], [1.5, 1.8, 0.7 * s], 0.05, 0.05, 4, metal); g.tube([1.3, -0.6, 0.5 * s], [1.7, -1.85, 1.35 * s], 0.09, 0.09, 5, metal); g.tube([1.7, -1.85, 1.25 * s], [1.7, -1.85, 1.5 * s], 0.42, 0.42, 12, dark); disc(0.7, 2.13, 5.2 * s, 0.75, [0.12, 0.16, 0.38], 1); disc(0.7, 2.16, 5.2 * s, 0.32, [0.55, 0.12, 0.12], 1); }
    wing([-4.7, -5.9, 0, 0.45], [-5.0, -6.1, 2.2, 0.45], 0.1, up, low); fin(-4.6, -5.3, -6.5, -6.4, 0.4, 2.0, up);
    g.box(0.6, 0.72, 0, 0.9, 0.35, 0.7, glass); for (const x of [-0.5, -1.7]) g.box(x, 0.75, 0, 0.35, 0.45, 0.35, [0.3, 0.22, 0.15]); // pilot, observer and gunner sit in the open
  } else if (AIRCRAFT[type].span > 20){ // twin-engined G3M and G4M
    const fat = type === 'betty', up = [0.2, 0.28, 0.17], mud = [0.36, 0.27, 0.18], low = [0.62, 0.64, 0.6], r = fat ? 1.2 : 0.95, L = fat ? 20 : 16.45;
    loft(g, [[L * 0.44, 0, 0.3, 0.3], [L * 0.41, 0, r * 0.75, r * 0.75], [L * 0.32, 0, r, r * 1.05], [-L * 0.12, 0.05, r * 0.95, r], [-L * 0.56, 0.45, 0.25, 0.35]], up, low, 12); g.box(L * 0.3, r * 0.9, 0, 2.2, 0.55, 1.2, glass, {tx:0.7});
    wing([2.6, -1.9, 0, 0], [1.0, -0.7, 12.5, 0.75], 0.35, up, low);
    const nac = s => g.with(M4.T(0, 0.25, 3.4 * s), () => { loft(g, [[4.3, 0, 0.6, 0.6], [4.0, 0, 0.75, 0.75], [1.5, 0, 0.7, 0.75], [-1.8, 0, 0.2, 0.3]], up, low); prop(4.5, 0, 1.7); }); nac(1); nac(-1);
    wing([-L * 0.46, -L * 0.57, 0, 0.6], [-L * 0.48, -L * 0.56, 4, 0.65], 0.16, up, low); if (fat) fin(-L * 0.42, -L * 0.53, -L * 0.6, -L * 0.585, 0.6, 3.6, up); else for (const s of [1, -1]) g.with(M4.T(0, 0, 3.9 * s), () => fin(-L * 0.46, -L * 0.5, -L * 0.57, -L * 0.57, 0.1, 2.1, up));
    for (const s of [1, -1]){ disc(0.3, 0.98, 9 * s, 1.1, [0.62, 0.07, 0.08], 1); } g.box(-1, r * 1.02, 0, 3, 0.12, r, mud);
  } else {
    const K = type === 'kate' || type === 'val', k = K ? 1 : /hellcat|corsair/.test(type) ? 0.95 : 1.13, late = /helldiver|hellcat|corsair/.test(type), gull = type === 'corsair', up = K ? [0.16, 0.25, 0.15] : late ? [0.1, 0.15, 0.25] : [0.13, 0.2, 0.3], low = K ? [0.62, 0.64, 0.6] : late ? up : [0.78, 0.8, 0.8], X = v => v * k, sp = AIRCRAFT[type].span / 2;
    loft(g, [[X(4.5), 0, 0.55, 0.55], [X(4.2), 0, K ? 0.68 : 0.85, K ? 0.68 : 0.95], [X(2), 0, K ? 0.68 : 0.85, K ? 0.75 : 1.15], [X(-1.5), 0.05, 0.6, K ? 0.65 : 1.0], [X(-5.6), 0.25, 0.12, 0.25]], up, low); prop(X(4.75), 0, K ? 1.6 : 1.95);
    if (gull){ wing([X(2.3), X(-0.5), 0, -0.3], [X(2.2), X(-0.5), 2.2, -1.1], 0.22, up, low); wing([X(2.2), X(-0.5), 2.2, -1.1], [X(1.5), X(0), sp, 0.25], 0.2, up, low); } else wing([X(2.3), X(-0.6), 0, -0.45], [X(1.4), X(0), sp, 0.15], 0.2, up, low); wing([X(-4.3), X(-5.5), 0, 0.3], [X(-4.6), X(-5.4), K ? 2.4 : 3.1, 0.35], 0.12, up, low); fin(X(-4), X(-5), X(-5.8), X(-5.7), 0.3, K ? 1.9 : 2.7, up);
    if (type === 'val') for (const s of [1, -1]) g.with(M4.T(0, 0, 1.75 * s), () => { g.box(X(1.3), -1.5, 0, 1.3, 1.2, 0.35, up, {tx:0.8}); g.tube([X(1.3), -1.6, -0.12], [X(1.3), -1.6, 0.12], 0.4, 0.4, 10, dark); });
    loft(g, [[X(2.1), K ? 0.6 : 0.9, 0.1, 0.05], [X(1.4), K ? 0.75 : 1.05, 0.4, 0.55], [X(-1.8), K ? 0.7 : 1.0, 0.36, 0.5], [X(-2.4), 0.6, 0.1, 0.05]], glass, glass, 8);
    for (const s of [1, -1]){ disc(X(0.9), 0.32, sp * 0.68 * s, 0.85, K ? [0.62, 0.07, 0.08] : [0.1, 0.15, 0.32], 1); if (!K) disc(X(0.9), 0.35, sp * 0.68 * s, 0.45, [0.85, 0.86, 0.86], 1); }
  }
  if (AIRCRAFT[type].kind === 'strafe') loft(torp, [[0.1, 0, 0.01, 0.01], [0, 0, 0.01, 0.01]], dark, dark, 3);
  else if (AIRCRAFT[type].kind) loft(torp, [[1.2, -1.15, 0.06, 0.06], [0.8, -1.15, 0.19, 0.19], [-0.2, -1.15, 0.19, 0.19], [-1, -1.15, 0.05, 0.05]], [0.24, 0.25, 0.24], [0.2, 0.2, 0.2], 8);
  else loft(torp, [[3, -1.25, 0.08, 0.08], [2.7, -1.25, 0.2, 0.2], [2.2, -1.25, 0.23, 0.23], [-1.6, -1.25, 0.23, 0.23], [-2.5, -1.25, 0.05, 0.05]], [0.3, 0.31, 0.32], [0.25, 0.25, 0.26], 8);
  return {body:meshFromGeo(g), torp:meshFromGeo(torp)};
}
const airMesh = T => { const k = Object.keys(AIRCRAFT).find(q => AIRCRAFT[q] === T); R.airM = R.airM || {}; return R.airM[k] || (R.airM[k] = planeModel(k)); };
const airKnown = (S, f) => flying(f) && (f.side === S.player || f.seen) && !(S.sc.cloud && f.z > S.sc.cloud);
const airNear = (S, u) => { let b = null, bd = 1e9; for (const f of S.flights || []){ if (!airKnown(S, f) || f.side === S.player) continue; const d = distOf(u, f); if (d < bd){ bd = d; b = f; } } return b; };
function airPose(f, a){ const p = f.p || f; return {x:p.x + (f.x - p.x) * a, y:p.y + (f.y - p.y) * a, z:p.z + (f.z - p.z) * a, h:p.h + n180(f.h - p.h) * a}; }
function drawAircraft(draw, a, t, eye){
  const S = BT.S, one = (T, x, y, z, h, bank, pitch, tp) => { const X = x - BT.F[0], Z = -(y - BT.F[1]); if (Math.hypot(X - eye[0], Z - eye[2]) > 16000) return; const m = airMesh(T), M = M4.mul(M4.T(X, z, Z), M4.mul(M4.Ry(Math.PI / 2 - h * Math.PI / 180), M4.mul(M4.Rx(bank), M4.Rz(pitch)))); draw(m.body, M, M4.I()); if (tp) draw(m.torp, M, M4.I()); };
  for (const f of S.flights){ if (!airKnown(S, f)) continue; const q = airPose(f, a), climb = clamp((f.z - (f.p || f).z) / Math.max(f.v * SIM_DT, 1), -0.5, 0.3);
    for (const p of f.planes){ if (p.down) continue; const own = p.x !== undefined && p.p, w0 = own ? p.p : null, [x, y] = own ? [w0.x + (p.x - w0.x) * a, w0.y + (p.y - w0.y) * a] : planeAt({x:q.x, y:q.y, h:q.h}, p), w = t * 0.6 + p.j * 2.1 + f.id; if (own){ const z = w0.z + (p.z - w0.z) * a; one(f.T, x, y, Math.max(8, z), p.h, 0, f.state === 'run' && !p.off && p.z < w0.z - 5 ? -1.15 : p.off && p.z < w0.z - 3 ? -0.3 : 0, p.arm); continue; }
      one(f.T, x, y, Math.max(6, q.z + Math.sin(w) * 2.5), q.h + Math.sin(w * 0.7) * 2, (f.bank || 0) * 0.7 + Math.sin(w * 1.3) * 0.05, climb, p.arm); } }
  for (const b of S.bombs){ const k = clamp((S.t - SIM_DT + a * SIM_DT - b.t0) / (b.t1 - b.t0), 0, 1), X = b.x0 + (b.x - b.x0) * k - BT.F[0], Z = -(b.y0 + (b.y - b.y0) * k - BT.F[1]), z = b.z0 * (1 - (b.dive ? k : k * k)); draw(airMesh(S.raids[b.rd].T).torp, M4.mul(M4.T(X, z, Z), M4.mul(M4.Ry(Math.PI / 2 - Math.atan2(b.x - b.x0, b.y - b.y0)), M4.Rz(b.dive ? -1.2 : -1.4 * k))), M4.I()); }
  for (const f of BT.falls || []) one(f.T, f.x, f.y, f.z, f.h, f.r, -Math.min(1.1, f.a * 0.5), false);
}
// shell bursts, tracers, and planes going down
function airEffects(dt, ents){
  const S = BT.S, P = BT.parts, q = R.q; if (BT.paused || !S.flights) return; const k = dt * Math.min(BT.speed, 5), run = dt * BT.speed;
  const emit = (key, rate, fn) => { BT[key] = Math.min(8, (BT[key] || 0) + rate * k); while (BT[key] > 1){ BT[key] -= 1; fn(); } }, near = (x, y, r) => Math.hypot(x - BT.camAbs[0], -y - BT.camAbs[2]) < r;
  if (!S.over) for (const e of ents){ const u = e.u; if (!u.aaNow || !near(u.x, u.y, 14000)) continue;
    for (const [i, ids, w] of u.aaNow){ const f = S.flights[ids[Math.floor(Math.random() * ids.length)]]; if (!f || !flying(f)) continue; const l = liveIn(f), p = l[Math.floor(Math.random() * l.length)]; if (!p) continue; const [x, y] = planeAt(f, p), pz = planeZ(f, p), r = Math.max(60, slant(u, f)), brg = brgOf(u, f) * Math.PI / 180;
      if (i === 0){ emit('fk' + u.id, 1 + Math.min(5, w * 9), () => { const s = 40 + r * 0.03, b = [x + (Math.random() - 0.5) * 2 * s, Math.max(8, pz + (Math.random() - 0.4) * s), -(y + (Math.random() - 0.5) * 2 * s)]; P.push({k:5, p:b, v:[0, 0, 0], age:0, life:3 + Math.random() * 3, drag:0.5, wind:0.6}); BT.flashes.push({p:b, age:0, life:0.16, s:0.35}); });
        emit('fs_' + u.id, 1.6, () => { if (SND.K && SND.q.length < 300) SND.q.push({kind:'sec', x:u.x, y:u.y, o:{mm:105, n:2}, max:7000, t:SND.clk}); BT.flashes.push({p:absPt(e.M, [(Math.random() - 0.5) * u.L * 0.35, u.s.freeboard + 6, Math.sign(Math.sin(brg - u.hdg * Math.PI / 180)) * u.B * 0.35]), age:0, life:0.12, s:0.35}); }); }
      else emit('tr' + i + '_' + u.id, (i === 1 ? 7 : 12) * Math.min(1.8, 0.6 + w * 4), () => { const o = absPt(e.M, [(Math.random() - 0.5) * u.L * 0.5, u.s.freeboard + 7 + Math.random() * 5, Math.sign(Math.sin(brg - u.hdg * Math.PI / 180)) * u.B * 0.35]), s = r * 0.02, to = [x + (Math.random() - 0.5) * s * 3, Math.max(2, pz + (Math.random() - 0.5) * s), -(y + (Math.random() - 0.5) * s * 3)], d = to.map((v, j) => v - o[j]), n = Math.hypot(...d) || 1; if ((BT.aaTr = BT.aaTr || []).length < 260) BT.aaTr.push({p:o, v:d.map(v => v / n * 750), age:0, life:Math.min(2.6, n / 750 * 1.15)});
        if (Math.random() < 0.06 && SND.K && SND.q.length < 300) SND.q.push({kind:'sec', x:u.x, y:u.y, o:{mm:i === 1 ? 45 : 28, n:6}, max:3500, t:SND.clk}); }); } }
  for (const f of S.flights){ if (f.T.kind !== 'strafe' || f.state !== 'run' || f.shot) continue; const T = S.ships[f.tgt], d = distOf(f, T); if (d > 1500 || !near(f.x, f.y, 9000)) continue;
    emit('sf' + f.id, 14, () => { const l = liveIn(f), p = l[Math.floor(Math.random() * l.length)]; if (!p) return; const [x, y] = planeAt(f, p), o = [x, planeZ(f, p), -y], a = toWorld(T, (Math.random() - 0.5) * T.L * 0.8, (Math.random() - 0.5) * T.B * 2.2), to = [a[0], Math.random() * 14, -a[1]], w = to.map((v, j) => v - o[j]), n = Math.hypot(...w) || 1; if ((BT.aaTr = BT.aaTr || []).length < 260) BT.aaTr.push({p:o, v:w.map(v => v / n * 850), age:0, life:n / 850});
      if (Math.random() < 0.6) P.push({k:4, p:[to[0], 0.5, to[2]], v:[0, 5 + Math.random() * 5, 0], age:0, life:1.2, drag:0.35, g:9.8}); if (Math.random() < 0.15 && SND.K && SND.q.length < 300) SND.q.push({kind:'sec', x:f.x, y:f.y, o:{mm:20, n:6}, max:3000, t:SND.clk}); }); }
  BT.aaTr = (BT.aaTr || []).filter(b => (b.age += run) < b.life);
  BT.falls = (BT.falls || []).filter(f => { f.a += run; f.vz -= 6 * run; f.r += f.spin * run; f.x += Math.sin(f.h * Math.PI / 180) * f.v * run; f.y += Math.cos(f.h * Math.PI / 180) * f.v * run; f.z += f.vz * run; const b = [f.x, Math.max(f.z, 1), -f.y];
    if (f.z > 0){ emit('fa' + f.n, 26, () => { P.push({k:5, p:b.map(v => v + (Math.random() - 0.5) * 2), v:[0, 1.5, 0], age:0, life:4 + Math.random() * 4, drag:0.4, wind:0.4}); if (Math.random() < 0.7) BT.flashes.push({p:b, age:0, life:0.25, s:0.35, fire:true}); }); return true; }
    if (R.look2) GFX.splash([f.x, 0, -f.y], 260, Math.hypot(f.x - BT.camAbs[0], -f.y - BT.camAbs[2])); else for (let j = 0; j < 14 * q.particles; j++) P.push({k:4, p:[f.x, 0.5, -f.y], v:[(Math.random() - 0.5) * 5, 8 + Math.random() * 14, (Math.random() - 0.5) * 5], age:0, life:3, drag:0.35, g:9.8});
    (BT.plotSplash = BT.plotSplash || []).push({x:f.x, y:f.y, t:S.t}); return false; });
}
function drawTracers(add, H, zk){
  const l = BT.aaTr; if (!l || !l.length) return; const gl = R.gl, pts = []; for (const b of l) for (let k = 0; k < 4; k++){ const s = Math.max(0, b.age - k * 0.006), r = relPt(b.p.map((v, j) => v + b.v[j] * s)); pts.push([r[0], r[1] - 4.9 * s * s, r[2], 0.12 * k, 1]); }
  const n = pointBuf(pts); gl.uniform1f(add.u.uScale, H * 0.9 / zk); gl.uniform1f(add.u.uOutScale, R.outScale * 0.7); gl.uniform3fv(add.u.uTint, [1, 0.8, 0.45]); gl.bindVertexArray(SC.partVao); gl.drawArrays(gl.POINTS, 0, n);
}
// on the plot: an arrow for each flight, with the number of planes and their height
function plotAircraft(g, X, Y, big){
  const S = BT.S; for (const f of S.flights){ if (!airKnown(S, f)) continue; const h = f.h * Math.PI / 180, fx = Math.sin(h), fy = -Math.cos(h), x = X(f.x), y = Y(f.y), k = big ? 9 : 7, own = f.side === S.player; g.strokeStyle = g.fillStyle = own ? '#cfe8ff' : armedIn(f).length ? '#ffb35c' : 'rgba(255,179,92,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - fx * k * 1.4, y - fy * k * 1.4); g.lineTo(x + fx * k, y + fy * k); g.moveTo(x + fx * k * 0.2 - fy * k * 0.7, y + fy * k * 0.2 + fx * k * 0.7); g.lineTo(x + fx * k, y + fy * k); g.lineTo(x + fx * k * 0.2 + fy * k * 0.7, y + fy * k * 0.2 - fx * k * 0.7); g.stroke(); g.lineWidth = 1;
    g.font = `600 ${big ? 14 : 13}px Barlow Condensed, sans-serif`; g.fillText(big ? `${many(liveIn(f).length, f.T.label)}, ${Math.round(f.z / 10) * 10} m` : `${liveIn(f).length}`, x + k + 3, y - 4); }
}
// ---- words for the panels ----
const AIR_ORDERS = [['toward', 'Turn toward', 'Bow to the planes: more hits than turning away, but they strike forward, clear of the rudder'], ['away', 'Turn away', 'Stern to the planes: fewest hits, but the rudder and propellers are what they hit'], ['circle', 'Circle', 'Full rudder and keep turning'], ['hold', 'Hold course', 'Steady guns, and an easy target'], ['captain', 'Captain decides', 'He takes the shorter turn, usually away']];
const airMode = (S, u) => { const L = leaderOf(S, u); return L.airOrd || (airAuto(S, L) ? 'captain' : ''); };
const airActive = S => !!S.flights && S.flights.some(f => f.side !== S.player && airKnown(S, f) && f.state !== 'out');
function airOrdersHTML(S, u){
  if (!S.flights || !S.flights.some(f => f.side !== S.player && f.state !== 'gone')) return ''; const m = airMode(S, u), f = airNear(S, u);
  return `<div class="f"><label>Under air attack <output>${f ? `${esc(many(liveIn(f).length, f.T.label))}, ${(distOf(u, f) / 1000).toFixed(1)} km` : 'none in sight'}</output></label><div class="row">${AIR_ORDERS.map(([v, l, t]) => `<button class="btn sm" data-bo="airEvade" data-v="${v}" title="${t}" aria-pressed="${m === v}">${l}</button>`).join('')}</div><div class="note">${m ? 'She goes back to her old course when the planes and torpedoes are gone. A helm order ends the dodging.' : 'You have the helm: she dodges only as you steer, or as you choose here.'}</div></div>`;
}
function airRowsHTML(S, u){
  if (!S.flights) return ''; const on = (u.aaNow || []).map(q => AA_BELT[q[0]].name), n = u.st.planes || 0; let h = ''; if (S.flights.some(f => f.side !== u.side)) h += `<tr><td>Anti-aircraft</td><td class="n" style="white-space:normal">${on.length ? on.join(', ') + ' firing' : 'no planes in reach'}${n ? ` · ${n} shot down` : ''}</td></tr>`; return h;
}
function airBoxHTML(S, u){
  if (!S.flights || !u) return ''; const l = S.flights.filter(f => f.side !== S.player && airKnown(S, f)), f = airNear(S, u), left = S.flights.some(q => q.side !== S.player && q.state !== 'gone'); if (!f) return left && S.sc.airOnly ? `<div class="hxn"><b>Aircraft</b><span></span></div><div class="hxs"><span>None in sight</span><span></span></div>` : '';
  return `<div class="hxn"><b>${esc(many(l.reduce((a, q) => a + liveIn(q).length, 0), l.every(q => q.T === f.T) ? f.T.label : 'plane'))}</b><span>${(distOf(u, f) / 1000).toFixed(1)} km</span></div><div class="hxs"><span>${f.state === 'run' ? (f.T.kind === 'strafe' ? 'Strafing from ' : f.T.kind === 'dive' ? 'Diving from ' : f.T.kind ? 'Bombing run from ' : 'Running in from ') + sideWord(u, f) : f.state === 'out' ? 'Leaving' : 'Circling for position'}</span><span>${(u.aaNow || []).length ? 'Under fire' : 'Out of reach'}</span></div>`;
}
const AIR_HINT = f => f.T.kind === 'strafe' ? 'Fighters strafe the open gun mounts so that the bombers and torpedo planes behind them get through.' : f.T.kind ? (f.T.kind === 'dive' ? 'Dive bombers' : 'Level bombers') + ': turning hard spoils their aim, and your gunners’ too.' : 'Toward: hits strike forward. Away: fewer hits, but aft, by the rudder.';
const airReportHTML = S => !S.flights ? '' : `<h3>Air attack</h3><table><thead><tr><th>Raid</th><th class="n">Planes</th><th class="n">Shot down</th><th class="n">Dropped</th><th class="n">Hits</th></tr></thead><tbody>${S.raids.map(q => `<tr><td>${esc(q.name)}</td><td class="n">${q.sent}</td><td class="n" style="white-space:normal">${q.down}${q.hurt ? ` (${q.hurt} damaged)` : ''}</td><td class="n" style="white-space:normal">${q.T.kind === 'strafe' ? `${q.st.strafed || 0} strafed` : q.bomb ? many(q.st.bombs, 'bomb') : q.st.torpFired}</td><td class="n">${q.T.kind === 'strafe' ? '' : q.st.torpHits + q.st.bombHits}</td></tr>`).join('')}</tbody></table>`;
// the warning: which way to turn. It goes when the attack is over or an order is given
function airAlertBox(el){
  const S = BT.S, A = S && S.airAlert; if (!A || !BT.airOn || BT.ui !== 'run' || S.over || !airActive(S)){ if (el.dataset.air){ el.hidden = true; el.dataset.n = el.dataset.air = ''; } if (!A || !airActive(S)) BT.airOn = false; return; }
  const u = S.ships[A.id], f = airNear(S, u); if (!f) return; const auto = airAuto(S, u), key = 'a' + A.n + (BT.paused ? 'p' : 'r') + (auto ? 1 : 0) + liveIn(f).length + f.id; if (el.dataset.n === key) return; el.dataset.n = key; el.dataset.air = '1'; el.hidden = false;
  const low = innerHeight < 500; // a phone on its side: one row of choices, no key names, no note
  el.innerHTML = `<b>Aircraft, bearing ${String(Math.round(brgOf(u, f)) % 360).padStart(3, '0')}°</b>${esc(many(liveIn(f).length, f.T.label))}, ${(distOf(u, f) / 1000).toFixed(1)} km from ${esc(shortName(u.name))}. ${BT.replay ? '' : auto ? 'The captain will dodge as he sees fit. Carry on, or tell him how.' : 'You have the helm.'}`
    + (BT.replay ? '' : `<div class="row" style="flex-wrap:wrap">${AIR_ORDERS.slice(0, 4).map(([v, l, t]) => `<button class="btn sm" data-bal="${v}" title="${t}" style="flex:1 1 ${low ? 20 : 40}%${low ? ';padding:0 6px' : ''}">${l}${v === 'away' && !low && FULL() ? ` (${keyLabel(HX.keys.s5)})` : ''}</button>`).join('')}<button class="btn sm pri" data-bal="ok" style="flex:1 1 100%">Carry on${!low && FULL() ? ` (${keyLabel(HX.keys.pause)})` : ''}</button></div>${low ? '' : `<div class="note">${AIR_HINT(f)}</div>`}`);
}

// ---- looking around from the bridge ----
// The view opens unmagnified. Binoculars magnify 7 to 20 times: about 7 for a handheld pair, 20 for a big one on a stand.
// BT.look: brg and pit where the eye wants to look (true bearing and height, radians), cb and cp where it looks now, lock -1 the gun
// target, a ship's id, or null when the player looks for himself; gl glasses up; mag power; f half-height of the view (tangent).
const EYE_T = Math.tan(0.4), GLASS = 0.94; // GLASS: diameter of the round field as a share of the smaller side of the view
const newLook = () => ({uid:-1, brg:0, pit:-0.02, cb:0, cp:-0.02, lock:-1, gl:false, mag:7, f:EYE_T, h:0, t:0, sw:0, spot:null, off:null, bk:null});
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const viewSize = () => { const c = R.gl.canvas; return [Math.max(1, c.clientWidth), Math.max(1, c.clientHeight)]; };
const lookDir = (b, p) => [Math.sin(b) * Math.cos(p), Math.sin(p), -Math.cos(b) * Math.cos(p)];
// the ship the view is held on: the gun target, or one the player clicked
function lookShip(sel){ const S = BT.S, L = BT.look, e = L.lock === null ? null : S.ships[L.lock === -1 ? sel.fcm.tgt : L.lock]; return e && alive(e) && knowsAny(S, e) ? e : null; }
// a place on the bridge with a clear view along rel (radians from the bow): the compass platform, or a step out toward the wings
function bridgeSpot(m, bt, rel, B){
  const L = BT.look, fits = o => { let run = 0; const p0 = [bt[0] + 1 + o[0], bt[1] + 2.2 + o[1], bt[2] + o[2]]; if (mapClosed(m.solid, ...p0)) return 0;
    for (const d of [0, -0.14, 0.14]){ let r = 0; const c = Math.cos(rel + d), n = Math.sin(rel + d); while (r < 90 && !mapClosed(m.solid, p0[0] + c * r, p0[1], p0[2] + n * r)) r += 1; run += r; } return run / 270; };
  if (L.spot && fits(L.spot) >= 1) return L.spot;
  let best = [0, 0, 0], bs = -1e9; const w = Math.min(14, B / 2);
  for (let dy = 0; dy <= 3; dy += 1) for (let dx = -4; dx <= 6; dx += 2) for (let dz = -w; dz <= w; dz += 1){ const o = [dx, dy, dz], sc = fits(o) * 60 - Math.hypot(dx, dy * 2, dz); if (sc > bs){ bs = sc; best = o; } }
  return best;
}
function bridgeEye(sel, pose, M, poseOf, t){
  const L = BT.look, S = BT.S, m = BT.models[shipKey(sel.d)], bt = m && m.b.bridgeTop ? m.b.bridgeTop : [sel.L * 0.2, 20, 0], h = pose.h * Math.PI / 180;
  const dt = clamp(t - L.t, 0, 0.1), fresh = L.uid !== sel.id; L.t = t;
  if (fresh) Object.assign(L, {uid:sel.id, lock:-1, brg:h, pit:-0.02, h, spot:null, off:null, bk:null});
  if (!L.gl) L.brg += wrapA(h - L.h); L.h = h; // the bare view turns with the ship, the glasses stay on their bearing
  if (m && solidMap && m.solid === undefined) m.solid = solidMap(m.b.static.p, -1);
  const rel = wrapA((fresh ? L.brg : L.cb) - h), bk = Math.round(rel / 0.07);
  if (m && m.solid && L.bk !== bk){ L.bk = bk; L.spot = bridgeSpot(m, bt, rel, sel.B); }
  const sp = L.spot || [0, 0, 0]; if (!L.off) L.off = sp.slice();
  const gap = Math.hypot(...sp.map((v, i) => v - L.off[i])); // walk there if the way is open, otherwise step straight over
  if (gap > 0.01){ let open = true; for (let k = 0; k <= gap && m && m.solid; k += 0.5){ const q = L.off.map((v, i) => v + (sp[i] - v) * k / gap); if (mapClosed(m.solid, bt[0] + 1 + q[0], bt[1] + 2.2 + q[1], bt[2] + q[2])){ open = false; break; } }
    const k = open ? 1 - Math.exp(-dt * 5) : 1; L.off = L.off.map((v, i) => v + (sp[i] - v) * k); }
  const eye = M4.pt(M, [bt[0] + 1 + L.off[0], bt[1] + 2.2 + L.off[1], bt[2] + L.off[2]]); eye[1] = Math.max(eye[1], seaAmp() * 1.2 + 2);
  const T = lookShip(sel); if (T && T !== sel){ const p = poseOf(T), x = p.x - BT.F[0] - eye[0], z = -(p.y - BT.F[1]) - eye[2]; L.brg = Math.atan2(x, -z); L.pit = clamp(Math.atan2((T.fort ? T.fort.z : 10) - eye[1], Math.hypot(x, z)), -1, 0.5); }
  const k = fresh ? 1 : 1 - Math.exp(-dt * (L.drag ? 60 : 9)); L.cb = wrapA(L.cb + wrapA(L.brg - L.cb) * k); L.cp += (L.pit - L.cp) * k;
  // the round field shows the true magnified field, however wide or tall the window is
  const [w, hh] = viewSize(), want = L.gl ? EYE_T / L.mag * hh / (Math.min(w, hh) * GLASS) : EYE_T; L.f = fresh ? want : L.f * Math.pow(want / L.f, 1 - Math.exp(-dt * 11));
  if (!BT.paused) L.sw += dt;
  const sway = L.gl && BT.sway ? between([0, 0, 0.0007, 0.0017, 0.0032], clamp(S.wx ? seaNow(S) : S.sc.sea ?? 1, 0, 4)) : 0, q = L.sw;
  const d = lookDir(L.cb + sway * (Math.sin(q * 0.83) + 0.5 * Math.sin(q * 1.9 + 1)) * 0.7, L.cp + sway * (Math.sin(q * 1.13 + 2) + 0.4 * Math.sin(q * 2.3)) * 0.7);
  const far = L.f < EYE_T * 0.6 ? 4000 : 100;
  return {eye, at:eye.map((v, i) => v + d[i] * far), fov:2 * Math.atan(L.f), near:far > 100 ? 20 : 1};
}
// Which ship is in the middle of the glasses, for the readout and for clicking. dir: unit vector; tol: half-angle to search
function shipAlong(dir, tol){
  const S = BT.S; let best = null, bs = 1e9; for (const id in BT.ent){ const e = BT.ent[id], u = e.u; if (u.id === BT.sel || !alive(u) || !knowsAny(S, u)) continue;
    const v = [e.ctr[0] - BT.eyeRel[0], (u.fort ? u.fort.z : 10) - BT.eyeRel[1], e.ctr[2] - BT.eyeRel[2]], n = Math.hypot(...v), a = Math.acos(clamp((v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2]) / n, -1, 1)), s = a - u.L * 0.4 / n; if (s < tol && s < bs){ bs = s; best = u; } }
  return best;
}
const setCam = m => { const b = $(`[data-bcam="${m}"]`); if (b) b.click(); };
function raiseGlass(on){ const L = BT.look; if (BT.cam !== 'bridge') setCam('bridge'); L.gl = on; }
function lookTarget(){ const L = BT.look, u = BT.S.ships[BT.sel]; if (BT.cam !== 'bridge') setCam('bridge'); L.lock = -1; if (u && !lookShip(u)){ L.brg = L.h; L.pit = -0.02; } }
const setPower = v => { BT.look.mag = clamp(v, 7, 20); };
// round mask, readout and buttons
function glassHUD(){
  const L = BT.look, S = BT.S, on = BT.cam === 'bridge' && !!S, up = on && L.gl, key = [on, up, Math.round(L.mag), L.lock, BT.sway].join();
  if (key !== BT.glassKey){ BT.glassKey = key; document.body.classList.toggle('bbridge', on); document.body.classList.toggle('bglass', up);
    const P = (a, v) => $(`[data-bgl="${a}"]`).setAttribute('aria-pressed', v); P('up', up); P('tgt', L.lock === -1); P('sway', !!BT.sway); $('[data-bgl="pow"]').textContent = Math.round(L.mag) + '×'; }
  if (!up || !BT.eyeRel) return;
  const [w, h] = viewSize(), r = Math.min(w, h) * GLASS / 2, el = $('#bglass'), rk = Math.round(r); if (el.dataset.r !== '' + rk){ el.dataset.r = rk; el.style.setProperty('--r', rk + 'px'); }
  const e = shipAlong(lookDir(L.cb, L.cp), Math.atan(EYE_T / L.mag) * 0.35), u = S.ships[BT.sel], b = Math.round(n360(L.cb * 180 / Math.PI)) % 360, tx = `Bearing ${String(b).padStart(3, '0')}°` + (e && u ? ` · ${shortName(e.name)} · ${(distOf(u, e) / 1000).toFixed(1)} km` : '') + (FULL() && u && u.side === S.player && foeOK(S.ships[u.fcm.tgt]) ? (g => g.ready ? ` · ${g.ready} of ${g.l.length} turrets ready` : g.train ? ' · training' : g.load ? ` · loading ${g.wait} s` : ' · no turret bears')(gunState(u, S.ships[u.fcm.tgt])) : '');
  const o = $('#bglassT'); if (o.textContent !== tx) o.textContent = tx;
}
// In the bridge view the mouse and fingers turn the head; the page's own orbit controls never see these events
function wireLook(){
  const st = $('#stage'), cv = $('#view'), pt = new Map(); let pinch = 0, moved = 0, t0 = 0;
  const mine = e => e.target === cv && BT.active && BT.S && BT.cam === 'bridge';
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  st.addEventListener('pointerdown', e => { if (!mine(e)) return; stop(e); const f = document.activeElement; if (f && f !== document.body) f.blur(); try { cv.setPointerCapture(e.pointerId); } catch(err){} if (!pt.size){ moved = 0; t0 = e.timeStamp; } else moved = 99; pt.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; cv.style.cursor = 'grabbing'; }, true);
  st.addEventListener('pointermove', e => { const p = pt.get(e.pointerId); if (!p) return; stop(e); const dx = e.clientX - p[0], dy = e.clientY - p[1], L = BT.look; p[0] = e.clientX; p[1] = e.clientY;
    if (pt.size === 2){ const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d && L.gl) setPower(L.mag * d / pinch); pinch = d; return; }
    moved += Math.abs(dx) + Math.abs(dy); if (moved < slop(e)) return;
    if (L.lock !== null){ L.lock = null; L.brg = L.cb; L.pit = L.cp; } L.drag = true; const k = 2 * L.f / viewSize()[1]; L.brg = wrapA(L.brg - dx * k); L.pit = clamp(L.pit + dy * k, -1, 0.5); }, true);
  const up = e => { if (!pt.delete(e.pointerId)) return; stop(e); if (pt.size) return; BT.look.drag = false; cv.style.cursor = 'grab';
    // a click on a ship holds the view on her
    if (e.type === 'pointerup' && moved < slop(e) && e.timeStamp - t0 < 500 && BT.S && BT.eyeRel){ const L = BT.look, r = cv.getBoundingClientRect(), k = L.f / (r.height / 2), x = (e.clientX - r.left - r.width / 2) * k, y = -(e.clientY - r.top - r.height / 2) * k;
      const f = lookDir(L.cb, L.cp), s = [Math.cos(L.cb), 0, Math.sin(L.cb)], v = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]], d = norm(f.map((q, i) => q + s[i] * x + v[i] * y)), g = shipAlong(d, 22 * k); if (g){ L.lock = g.id; if (FULL() && foeOK(g) && !HARD(BT.S)){ BT.tar = g.id; if (e.button === 2) attack(g); } } } };
  st.addEventListener('pointerup', up, true); st.addEventListener('pointercancel', up, true);
  st.addEventListener('wheel', e => { if (!mine(e)) return; stop(e); if (BT.look.gl) setPower(BT.look.mag * Math.pow(1.0012, -e.deltaY * (e.deltaMode === 1 ? 24 : 1))); }, {passive:false, capture:true});
  $('#bcams').addEventListener('click', e => { const b = e.target.closest('[data-bgl]'); if (!b || !BT.S) return; const a = b.dataset.bgl, L = BT.look;
    if (a === 'up') raiseGlass(!L.gl); else if (a === 'tgt') lookTarget(); else if (a === 'sway'){ BT.sway = !BT.sway; LS.set('bsd.glassSway', BT.sway); }
    else if (a === 'pow'){ setPower([10, 15, 20].find(v => v > L.mag + 0.4) || 7); L.gl = true; } });
  document.addEventListener('keydown', e => { if (FULL() || !BT.active || !BT.S || BT.ui !== 'run' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase(); if (k === 'b') raiseGlass(BT.cam !== 'bridge' || !BT.look.gl); else if (k === 't') lookTarget(); });
}
// From the bridge, enemies nobody on our side has found are not drawn. A ship just lost to sight stays ten seconds, so she doesn't blink.
function bridgeSees(u){ const S = BT.S, K = BT.knownT; if (u.side === S.player) return true; if (!alive(u)) return K[u.id] !== undefined; if (knowsAny(S, u)) K[u.id] = S.t; return S.t - (K[u.id] ?? -99) < 10; }

// ---- camera ----
function battleCamera(a, t){
  const S = BT.S, sel = S.ships[BT.sel] || S.ships.find(alive), mode = BT.cam;
  let focus = sel, fpos = null, eye = null, at = null, fov = 0.8;
  const poseOf = u => shipPose(u, a);
  if (sel && FULL()){ const h = poseOf(sel).h * Math.PI / 180; if (mode === 'follow' && !HX.locked && BT.camH && BT.camH[1] === mode) CAM.yaw += wrapA(h - BT.camH[0]); BT.camH = [h, mode]; }
  if (mode === 'target' && sel && S.ships[sel.fcm.tgt]) focus = S.ships[sel.fcm.tgt];
  if (mode === 'shell'){
    let best = null; for (const sh of S.shells) if (sh.from === (sel ? sel.id : -1) && sh.main && (!best || sh.t0 > best.t0)) best = sh;
    if (best) BT.shellCam = {sh:best, hold:0};
    const sc = BT.shellCam;
    if (sc){ const tr = S.t - SIM_DT + a * SIM_DT, s = clamp((tr - sc.sh.t0) / sc.sh.tof, 0, 1), u2 = Math.pow(s, 0.9);
      fpos = [sc.sh.x0 + (sc.sh.x1 - sc.sh.x0) * s, sc.sh.y0 + (sc.sh.y1 - sc.sh.y0) * s, sc.sh.apex * 4 * u2 * (1 - u2) + (sc.sh.z0 || 0) * (1 - s) + (sc.sh.z1 || 0) * s]; }
  }
  if (mode === 'target' && S.flights && !(sel && S.ships[sel.fcm.tgt])){ const f = airNear(S, sel || S.ships[0]); if (f){ const p = airPose(f, a); fpos = [p.x, p.y, Math.max(p.z, 8)]; } }
  if (mode === 'cinematic'){
    BT.cin.t -= 1 / 60; if (BT.cin.t <= 0){ BT.cin.t = 8; BT.cin.i++; const fl = S.ships.filter(x => alive(x) && (x.side === S.player || knowsAny(S, x)));
      BT.cin.u = fl.length ? fl[BT.cin.i % fl.length].id : -1; CAM.yaw = Math.random() * 6.28; CAM.pitch = 0.05 + Math.random() * 0.25; CAM.dist = 260 + Math.random() * 700; }
    if (S.ships[BT.cin.u]) focus = S.ships[BT.cin.u]; CAM.yaw += 0.0015;
  }
  if (!fpos && focus){ const p = poseOf(focus); fpos = [p.x, p.y, focus.fort ? focus.fort.z + 5 : focus.eyeZ || 0]; BT.focusId = focus.id; } else if (!fpos) fpos = [0, 0, 0];
  BT.F = [fpos[0], fpos[1]];
  if (mode === 'bridge' && sel){
    const p = poseOf(sel); return bridgeEye(sel, p, shipMatrix(sel, p, t), poseOf, t);
  } else {
    const ty = fpos[2] || 10;
    eye = [CAM.dist * Math.cos(CAM.pitch) * Math.cos(CAM.yaw), ty + CAM.dist * Math.sin(CAM.pitch), CAM.dist * Math.cos(CAM.pitch) * Math.sin(CAM.yaw)];
    at = [0, ty, 0];
    if (mode === 'shell' && BT.shellCam){ const sh = BT.shellCam.sh, dx = sh.x1 - sh.x0, dy = sh.y1 - sh.y0, dl = Math.hypot(dx, dy) || 1;
      eye = [-dx / dl * 60 + 0, ty + 14, dy / dl * 60]; at = [dx / dl * 400, ty * 0.5, -dy / dl * 400]; }
    eye[1] = Math.max(eye[1], seaAmp() * 1.2 + 1.2); if (S.land) eye[1] = Math.max(eye[1], groundAt([eye[0] + BT.F[0], 0, eye[2] - BT.F[1]]) + 4);
    // the camera stays outside the ship it follows
    const m = solidMap && focus && !focus.fort && mode !== 'shell' && CAM.dist < focus.L ? BT.models[shipKey(focus.d)] : null;
    if (m){ if (m.solid === undefined) m.solid = solidMap(m.b.static.p, -1); const inv = M4.inv(shipMatrix(focus, poseOf(focus), t)), n = Math.hypot(eye[0], eye[1] - ty, eye[2]) || 1, d = [eye[0] / n, (eye[1] - ty) / n, eye[2] / n];
      for (let k = 0; k < 400; k++){ const p = M4.pt(inv, eye); if (!mapClosed(m.solid, p[0], p[1], p[2])) break; for (let j = 0; j < 3; j++) eye[j] += d[j] * 0.5; } }
  }
  return {eye, at, fov};
}
const knowsAny = (S, e) => e.side === S.player || S.ships.some(a => a.side === S.player && alive(a) && a.seen[e.id]);

// ---- frame ----
function battleAdvance(dtReal){
  const S = BT.S; if (!S) return 1;
  if (BT.paused || S.over){ return BT.paused ? 1 : 1; }
  BT.acc += dtReal * BT.speed;
  let n = 0;
  while (BT.acc >= SIM_DT && n < 80){
    for (const u of S.ships) BT.prev[u.id] = {x:u.x, y:u.y, h:u.hdg, tr:u.turrets.map(t => [t.train, t.elev])};
    if (BT.replay){ const R0 = BT.replay; while (R0.k < R0.orders.length && R0.orders[R0.k].tick <= S.tick){ const o = R0.orders[R0.k++]; const u = S.ships[o.id]; if (u && alive(u)){ S.orders.push(o); applyOrder(S, u, o.o); } } }
    simStep(S); BT.acc -= SIM_DT; n++;
    if (S.alert && S.alert.n !== BT.alertN){ BT.alertN = S.alert.n; BT.alertOn = true; BT.lastUI = 0; if (BT.torpPause && !BT.replay){ BT.paused = true; BT.acc = 0; updateBattlePanel(true); break; } }
    if (S.airAlert && S.airAlert.n !== BT.airN){ BT.airN = S.airAlert.n; BT.airOn = true; BT.lastUI = 0; if (BT.torpPause && !BT.replay){ BT.paused = true; BT.acc = 0; updateBattlePanel(true); break; } }
    if (S.over){ BT.acc = 0; onBattleOver(); break; }
  }
  if (n >= 80) BT.acc = 0;
  return clamp(BT.acc / SIM_DT, 0, 1);
}
function renderBattle(ts){
  const gl = R.gl; if (!gl || !BT.S) return;
  const dt = clamp((ts - (BT.lastT || ts - 16)) / 1000 || 0.016, 0, 0.05); BT.lastT = ts; SC.t += dt;
  const S = BT.S, a = battleAdvance(dt), t = SC.t;
  const q = R.q, cv = gl.canvas, dpr = Math.min(q.dpr, window.devicePixelRatio || 1), W = Math.max(1, Math.round(cv.clientWidth * dpr)), H = Math.max(1, Math.round(cv.clientHeight * dpr));
  if (cv.width !== W || cv.height !== H){ cv.width = W; cv.height = H; }
  ensureTargets(W, H);
  // models: the focus ship first, then one more per frame
  const fu = S.ships[BT.sel]; if (fu && !hasModel(fu)) battleModel(fu);
  const miss = S.ships.find(u => alive(u) && !hasModel(u)); if (miss) battleModel(miss);
  const cam = battleCamera(a, t);
  let eye = cam.eye.slice(); if (BT.shake > 0){ BT.shake = Math.max(0, BT.shake - dt); const k = BT.shake * 0.6; eye[0] += (Math.random() - 0.5) * k; eye[1] += (Math.random() - 0.5) * k; }
  BT.camAbs = [eye[0] + BT.F[0], eye[1], eye[2] - BT.F[1]]; { const x = cam.at[0] - cam.eye[0], z = cam.at[2] - cam.eye[2], n = Math.hypot(x, z) || 1; BT.camRight = [-z / n, 0, x / n]; }
  const camD = Math.hypot(...eye.map((v, i) => v - cam.at[i]));
  const P = M4.persp(cam.fov, W / H, cam.near || Math.max(0.3, Math.min(camD * 0.01, 8)), 70000); P[9] -= BT.lift || 0; const V = M4.look(eye, cam.at, [0, 1, 0]), VP = M4.mul(P, V);
  BT.VP = VP; BT.W = W; BT.H = H; BT.eyeRel = cam.eye;
  // magnified: 1 for the normal view, less through the glasses. Ships in the field count as that much nearer (vd) for detail, wakes and flags
  const zk = Math.min(1, Math.tan(cam.fov / 2) / EYE_T), vdir = norm(cam.at.map((v, i) => v - cam.eye[i])), halfW = Math.atan(Math.tan(cam.fov / 2) * W / H), fromBridge = BT.cam === 'bridge';
  const Lt = lightNow(S), sun = norm(Lt.sun), nightK = Lt.night || 0, night = Lt.moon ?? !!Lt.night ? 1 : 0; // nightK: how dark, 0 to 1; night: moonlight, searchlights
  const U = {sun, sunCol:lin(Lt.col), sky:lin(Lt.sky), ground:lin(Lt.ground), fog:lin(Lt.fog), deep:lin(Lt.deep)};
  // inside a squall the haze closes in on the camera
  let wetK = 0; if (S.squalls) for (const p of S.squalls) wetK = Math.max(wetK, clamp((p.r - Math.hypot(p.x - BT.camAbs[0], p.y + BT.camAbs[2])) / 500, 0, 1));
  const fogAt = 2.8 / Math.max(2000, clearOf(S)), fogD = S.wx ? fogAt + (2.8 / RAIN_SEE - fogAt) * wetK : mix(fogAt, 2.8 / RAIN_SEE, wetK), camXY = {x:BT.camAbs[0], y:-BT.camAbs[2]};
  const veiled = p => S.squalls ? rainPath(S, camXY, {x:p[0], y:-p[2]}) > RAIN_BLOCK : false; // p: absolute render coordinates
  // entities
  const ents = [];
  for (const u of S.ships){ if (u.gone || fromBridge && !bridgeSees(u)) continue; const m = BT.models[shipKey(u.d)]; if (!m) continue;
    const pose = shipPose(u, a), M = shipMatrix(u, pose, t), h = pose.h * Math.PI / 180;
    const ctr = [pose.x - BT.F[0], 0, -(pose.y - BT.F[1])], dist = Math.hypot(ctr[0] - eye[0], ctr[2] - eye[2], eye[1]);
    const ent = {u, m, M, pose, dist, fwd:[Math.sin(h), 0, -Math.cos(h)], ctr, near:dist < (fromBridge || u.fort ? 26000 : 12000)};
    ent.vd = zk < 0.9 && Math.abs(Math.atan2(vdir[0] * ctr[2] - vdir[2] * ctr[0] - vdir[0] * eye[2] + vdir[2] * eye[0], vdir[0] * (ctr[0] - eye[0]) + vdir[2] * (ctr[2] - eye[2]))) < halfW + u.L / Math.max(dist, 1) ? dist * zk : dist;
    ent.TM = turretMats(u, m, M, a);
    ent.detail = ent.vd < u.L * 2.4 * q.detail; ent.fine = ent.vd < u.L * 0.9 * q.fine;
    if (ent.detail) modelDetail(m);
    damageFrame(ent, a, cam.fov, H);
    ents.push(ent); }
  BT.ent = {}; ents.forEach(e => BT.ent[e.u.id] = e);
  battleFx(t); SND.step(S, dt); GFX.step(BT.paused ? 0 : dt, windR()); GFX.setLights(eye, relPt); GFX.setBeams(night && R.look2 ? battleBeams(ents, a, t) : [], night && R.look2 ? GFX.puffs(BT.parts, relPt, smokeScreenParts()) : []);
  for (const k in BT.recoil) BT.recoil[k] = BT.recoil[k].map(r => Math.max(0, (r || 0) - dt * 1.3));
  // ---- shadows (ships near the focus) ----
  const LR = (fu ? fu.L : 200) * 0.62 + 40, upv = Math.abs(sun[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const LVP = M4.mul(M4.ortho(-LR, LR, -LR, LR, 1, 1500), M4.look([sun[0] * 700, 14 + sun[1] * 700, sun[2] * 700], [0, 14, 0], upv));
  const shadowsOn = R.shadowOK && ST.view.shadows && !night;
  // draws ships into the depth map that is bound, seen through Q; det adds small fittings and rods
  const castShips = (Q, list, det) => { const dp = R.progs.depth; gl.useProgram(dp.p); gl.uniformMatrix4fv(dp.u.uLVP, false, Q);
    const dd = (m, M) => { gl.uniformMatrix4fv(dp.u.uM, false, M); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
    for (const e of list){ const DP = e.dv ? R.progs.depthD : null; if (DP){ gl.useProgram(DP.p); gl.uniformMatrix4fv(DP.u.uLVP, false, Q); bindDamage(DP, e); }
      const d2 = DP ? (m, M) => { gl.uniformMatrix4fv(DP.u.uM, false, M); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); } : dd;
      for (const h of e.halves || [null]){ const HM = h ? h.M : e.M; if (DP){ setBends(DP, e.dv); setCut(DP, e.u, h); } d2(e.m.mesh, HM); if (e.detail) d2(e.m.detail, HM); if (det && e.fine && e.m.fine) d2(e.m.fine, HM); if (DP){ setBends(DP, null); setCut(DP, e.u, null); }
        e.m.turrets.forEach((mt, i) => { if (h && (turretGone(e, mt) || (mt.t.x >= e.u.breakX) !== (h.sd > 0))) return; d2(mt.b, h ? M4.mul(HM, e.TM[i][0]) : e.TM[i][2]); gunMats(e, i, HM).forEach(q => d2(q[0], q[1])); }); }
      if (det && e.detail && e.m.inst && !e.halves && !(e.dv && e.dv.bends.length)){ const di = R.progs.depthI; gl.useProgram(di.p); gl.uniformMatrix4fv(di.u.uLVP, false, Q); gl.uniformMatrix4fv(di.u.uM, false, e.M);
        e.m.inst.forEach(x => { if (x.lod === 'fine' && !e.fine || x.lod === 'noshadow') return; gl.bindVertexArray(x.m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, x.m.count, x.m.n); }); }
      gl.useProgram(dp.p); } };
  const mapOn = (fb, SS) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SS, SS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3.0); };
  if (shadowsOn){ mapOn(R.shadowFB, R.shadowSize); castShips(LVP, ents.filter(e => Math.hypot(e.ctr[0], e.ctr[2]) <= LR + e.u.L), false); gl.disable(gl.POLYGON_OFFSET_FILL); }
  // sharp shadows round the camera, as in the designer
  let LVPN = null; const byCam = ents.reduce((b, e) => !b || e.dist < b.dist ? e : b, null);
  const inGlass = zk < 0.5 ? ents.reduce((b, e) => e.vd < e.dist && e.dist > e.u.L && e.vd < e.u.L * 5 && (!b || e.vd < b.vd) ? e : b, null) : null;
  if (shadowsOn && R.look2 && R.nearTex && inGlass){ const NR = inGlass.u.L * 0.56, c = [inGlass.ctr[0], 12, inGlass.ctr[2]];
    LVPN = M4.mul(M4.ortho(-NR, NR, -NR, NR, 1, 1500), M4.look(c.map((v, i) => v + sun[i] * 700), c, upv)); for (const k of [12, 13]) LVPN[k] = Math.round(LVPN[k] * q.near / 2) * 2 / q.near;
    mapOn(R.nearFB, q.near); castShips(LVPN, [inGlass], true); gl.disable(gl.POLYGON_OFFSET_FILL); }
  else if (shadowsOn && R.look2 && R.nearTex && byCam && byCam.dist < byCam.u.L * 1.3 && camD < byCam.u.L * 1.3){
    const NR = clamp(camD * 0.75, 14, 110), f = norm(cam.at.map((v, i) => v - eye[i])), g = Math.min(camD, NR * 0.8), c = [eye[0] + f[0] * g, Math.max(0, eye[1] + f[1] * g), eye[2] + f[2] * g], NS = q.near;
    LVPN = M4.mul(M4.ortho(-NR, NR, -NR, NR, 1, 1500), M4.look(c.map((v, i) => v + sun[i] * 700), c, upv)); for (const k of [12, 13]) LVPN[k] = Math.round(LVPN[k] * NS / 2) * 2 / NS;
    mapOn(R.nearFB, NS); castShips(LVPN, ents.filter(e => Math.hypot(e.ctr[0] - c[0], e.ctr[2] - c[2]) < NR + e.u.L), true);
    const cf = BT.ent[BT.focusId]; if (cf && BT.crewN && SC.crewMesh && cf.dist < NR * 3 && !cf.u.sinking){ const cd = R.progs.crewD; gl.useProgram(cd.p); gl.uniformMatrix4fv(cd.u.uVP, false, LVPN); gl.uniformMatrix4fv(cd.u.uM, false, cf.M); gl.uniform1f(cd.u.uT, t); gl.bindVertexArray(SC.crewMesh.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, SC.crewMesh.count, BT.crewN); }
    gl.disable(gl.POLYGON_OFFSET_FILL); }
  // searchlights: what each lamp sees, so ships throw shadows down the beams
  if (night && R.look2 && !q.lite && R.shadowOK && ST.view.shadows && GFX.beams.length){ const SS = R.shadowSize, TS = Math.min(1024, Math.floor(SS / 3)); let V6 = null;
    GFX.beams.slice(0, 6).forEach((b, i) => { const seen = ents.filter(e => { if (e === b.o || e.u.sunk) return false; const d = [e.ctr[0] - b.p[0], e.ctr[2] - b.p[2]], a = d[0] * b.d[0] + d[1] * b.d[2]; return a > 0 && Math.abs(d[0] * b.d[2] - d[1] * b.d[0]) < e.u.L * 0.6 + a * 0.02; });
      if (!V6){ V6 = new Float32Array(96); mapOn(R.shadowFB, SS); }
      const Q = M4.mul(M4.persp(0.0402, 1, 60, b.len + 6000), M4.look(b.p, b.p.map((v, k) => v + b.d[k]), [0, 1, 0])), cx = i % 3, cy = i / 3 | 0, k = TS / 2 / SS;
      gl.viewport(cx * TS, cy * TS, TS, TS); castShips(Q, seen, false); V6.set(M4.mul([k,0,0,0, 0,k,0,0, 0,0,0.5,0, (2 * cx + 1) * k, (2 * cy + 1) * k, 0.5, 1], Q), i * 16); });
    gl.disable(gl.POLYGON_OFFSET_FILL); GFX.bmV = V6; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, R.shadowTex); gl.activeTexture(gl.TEXTURE0); }
  // ---- scene ----
  const Fb = R.fb, seaRef = R.look2 && !!Fb.rfF, THIN = R.look2 ? 1.1 * Math.tan(cam.fov / 2) / H : 0; let vpC = VP, eyeC = eye;
  const toScene = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, Fb.ms || Fb.resolve); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  if (!seaRef) toScene();
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
  const common = p => { gl.useProgram(p.p); const u = p.u;
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vpC); gl.uniform3fv(u.uSun, sun); gl.uniform3fv(u.uSunCol, U.sunCol); gl.uniform3fv(u.uSky, U.sky); gl.uniform3fv(u.uGround, U.ground);
    gl.uniform3fv(u.uFog, U.fog); gl.uniform3fv(u.uCam, eyeC); gl.uniform1f(u.uFogD, fogD); gl.uniform1f(u.uNight, nightK); gl.uniform1f(u.uOutScale, R.outScale); gl.uniform1f(u.uTime, t);
    if (u.uDirectK) gl.uniform1f(u.uDirectK, Lt.sun_k); GFX.uni(u); };
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowsOn ? R.shadowTex : null);
  const setSh = p => { if (!p.u.uShadow) return; gl.uniform1i(p.u.uShadow, 0); gl.uniformMatrix4fv(p.u.uLVP, false, LVP); gl.uniform1f(p.u.uShadowOn, shadowsOn ? 1 : 0); gl.uniform1f(p.u.uTexel, 1 / R.shadowSize); gl.uniform1f(p.u.uShadowR, q.taps > 8 ? 2.2 * R.shadowSize / 2048 : 1.3); gl.uniform1i(p.u.uTaps, q.taps); if (p.u.uShadowN){ gl.uniform1i(p.u.uShadowN, LVPN ? 5 : 0); gl.uniform1f(p.u.uNearOn, LVPN ? 1 : 0); if (LVPN){ gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, R.nearTex); gl.activeTexture(gl.TEXTURE0); gl.uniformMatrix4fv(p.u.uLVPN, false, LVPN); gl.uniform1f(p.u.uTexelN, 1 / q.near); } } };
  const setSurf = (p, m) => { const u = p.u, lk = m.look;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, m.pat); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uPat, 7); gl.uniform4fv(u.uFunE, lk.funE);
    gl.uniform3fv(u.uCamo, lk.camo); gl.uniform4fv(u.uCamoP, lk.camoP); gl.uniform3fv(u.uHoriz, lk.horiz); gl.uniform3fv(u.uBottom, lk.bottom); gl.uniform3fv(u.uBoot, lk.boot);
    gl.uniform4fv(u.uHull, lk.hull); gl.uniform4fv(u.uDeck, lk.deck); gl.uniform3fv(u.uDeckCol, lk.deckCol); gl.uniform4fv(u.uFun, lk.fun); gl.uniform1f(u.uNFun, lk.nFun);
    gl.uniform1f(u.uCoal, lk.coal); gl.uniform1f(u.uWar, S.wx ? 1 : lk.war); /* ships darken their ports before night falls */ gl.uniform1f(u.uWeather, m.wear); gl.uniform1f(u.uDetail, R.qName === 'low' ? 0 : 1); gl.uniform1f(u.uCamoOn, 1); };
  // mirror images of the ships near enough to show one
  if (seaRef){
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, Fb.rfF); gl.viewport(0, 0, Fb.rW, Fb.rH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    vpC = M4.mul(VP, [1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,0,0,1]); eyeC = [eye[0], -eye[1], eye[2]];
    const p = R.progs.litR, Id = M4.I(); common(p); setSh(p); gl.uniform1f(p.u.uAlpha, 1); gl.uniform1f(p.u.uUseTint, 0); gl.uniform4f(p.u.uMark2, 0, 0, 1, 0); gl.uniform4f(p.u.uSide, 0, 0, 0, 0);
    const dr = (m, Mw, Mo) => { gl.uniformMatrix4fv(p.u.uM, false, Mw); gl.uniformMatrix4fv(p.u.uObj, false, Mo); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
    for (const e of ents){ if (e.vd > 5000 || e.u.fort || e.dv && R.progs.litRD) continue; setSurf(p, e.m); dr(e.m.mesh, e.M, Id); e.m.turrets.forEach((mt, i) => { const T0 = restMats(mt); dr(mt.b, e.TM[i][2], T0[0]); dr(mt.g, e.TM[i][3], T0[1]); }); }
    const D = R.progs.litRD, hurtR = D ? ents.filter(e => e.dv && e.vd < 5000) : []; if (hurtR.length){ common(D); setSh(D); gl.uniform1f(D.u.uAlpha, 1); gl.uniform1f(D.u.uUseTint, 0); gl.uniform4f(D.u.uMark2, 0, 0, 1, 0); gl.uniform4f(D.u.uSide, 0, 0, 0, 0);
      const dq = (m, Mw, Mo) => { gl.uniformMatrix4fv(D.u.uM, false, Mw); gl.uniformMatrix4fv(D.u.uObj, false, Mo); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
      for (const e of hurtR){ setSurf(D, e.m); bindDamage(D, e); for (const h of e.halves || [null]){ const HM = h ? h.M : e.M; gl.uniformMatrix4fv(D.u.uShipM, false, HM); setBends(D, e.dv); setCut(D, e.u, h); setDamage(D, e, 0, 0); dq(e.m.mesh, HM, Id); setBends(D, null); setCut(D, e.u, null);
        e.m.turrets.forEach((mt, i) => { if (h && (turretGone(e, mt) || (mt.t.x >= e.u.breakX) !== (h.sd > 0))) return; const T0 = restMats(mt); setDamage(D, e, 1, i); dq(mt.b, h ? M4.mul(HM, e.TM[i][0]) : e.TM[i][2], T0[0]); gunMats(e, i, HM).forEach(g => dq(g[0], g[1], T0[1])); }); } } }
    GFX.mirrorSmoke(R.progs.smokeB, common, BT.parts.filter(s => !S.squalls || !veiled(s.p)).map(s => { const r = relPt(s.p); return [r[0], r[1], r[2], s.age / s.life, s.k + (s.sd ??= 0.04 + Math.random() * 0.85)]; }).concat(smokeScreenParts()), Fb.rH, [0.2, 0.2, 0.21], 0.45);
    GFX.mirror(common, eyeC, relPt, 2 * Math.tan(cam.fov / 2) / H, S.squalls ? veiled : null);
    vpC = VP; eyeC = eye; toScene();
  }
  { const p = S.wx ? softSky() : R.progs.sky; common(p); gl.uniformMatrix4fv(p.u.uIVP, false, M4.inv(VP)); gl.uniform1f(p.u.uCloud, S.squalls ? Math.max(Lt.cloud, 0.62) : Lt.cloud); gl.depthMask(false); fsq(); gl.depthMask(true); }
  if (S.land) drawLand(S, common);
  const lit = R.progs.lit, li = R.progs.litI, I4 = M4.I();
  common(lit); setSh(lit); gl.uniform1f(lit.u.uAlpha, 1); gl.uniform1f(lit.u.uUseTint, 0); gl.uniform3fv(lit.u.uTint, [1, 1, 1]);
  const hurt = ents.some(e => e.dv), litD = hurt && R.progs.litD; let cur = lit;
  if (litD){ common(litD); setSh(litD); gl.uniform1f(litD.u.uAlpha, 1); gl.uniform1f(litD.u.uUseTint, 0); gl.uniform3fv(litD.u.uTint, [1, 1, 1]); gl.useProgram(lit.p); }
  const draw = (m, Mw, Mo) => { gl.uniformMatrix4fv(cur.u.uM, false, Mw); gl.uniformMatrix4fv(cur.u.uObj, false, Mo); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.count); };
  // turret tops, bearing scales and awards, as in the designer
  const setMark = (mk, t) => { const k = mk && t.mk && mk[0], sm = mk && t.mk ? mk[1] : [0, 0, 0], u = cur.u; gl.uniform4f(u.uMark2, k ? k[0] : 0, k ? t.mk[0] : 0, k ? t.mk[1] : 1, k ? t.mk[2] : 0); gl.uniform4f(u.uSide, sm[0], sm[1], sm[2], 0);
    if (!mk || !t.mk) return; gl.uniform4f(u.uSideG, t.mk[3], t.mk[4], t.mk[5], t.mk[6]); gl.uniform4f(u.uMark, t.x, t.z || 0, Math.cos(t.baseYaw), Math.sin(t.baseYaw));
    if (k) gl.uniform3fv(u.uMarkC, [0, 1, 2].flatMap(j => lin(hex(k[1][Math.min(j, k[1].length - 1)])))); };
  for (const e of ents){ if (e.dist > 60000) continue; const v = e.dv; cur = v ? litD : lit; gl.useProgram(cur.p); setSurf(cur, e.m); setMark(null); if (v) bindDamage(cur, e);
    for (const h of e.halves || [null]){ const HM = h ? h.M : e.M;
      if (v){ gl.uniformMatrix4fv(cur.u.uShipM, false, HM); setBends(cur, v); setCut(cur, e.u, h); setDamage(cur, e, 0, 0); }
      draw(e.m.mesh, HM, I4); if (e.detail) draw(e.m.detail, HM, I4); if (e.fine && e.m.fine) draw(e.m.fine, HM, I4);
      if (h && v.caps) draw(v.caps[h.sd > 0 ? 0 : 1], HM, I4);
      if (v){ setBends(cur, null); setCut(cur, e.u, null); }
      e.m.turrets.forEach((mt, i) => { if (h && (turretGone(e, mt) || (mt.t.x >= e.u.breakX) !== (h.sd > 0))) return; const T0 = restMats(mt); if (v) setDamage(cur, e, 1, i); setMark(e.m.marks[i], mt.t); draw(mt.b, h ? M4.mul(HM, e.TM[i][0]) : e.TM[i][2], T0[0]); setMark(null); if (v) gl.uniform4f(cur.u.uDm, 1, i, 1, 0); gunMats(e, i, HM).forEach(q => draw(q[0], q[1], T0[1])); });
      if (e.vd < 6000){ if (v) setBends(cur, v); e.m.radars.forEach(r => { if (h && (r.r.x >= e.u.breakX) !== (h.sd > 0)) return; const RL = M4.mul(M4.T(r.r.x, r.r.y, r.r.z), M4.Ry(t * r.r.spin * (e.u.radarOK && !e.u.sinking ? 1 : 0))); if (v) gl.vertexAttrib1f(9, v.bends.length ? radarPart(e.u, e.m, r) : 0); draw(r.m, M4.mul(HM, RL), RL); }); } } }
  if (S.flights && ents.length){ cur = lit; gl.useProgram(lit.p); setSurf(lit, ents[0].m); setMark(null); drawAircraft(draw, a, t, eye); }
  // flags stream in the wind each ship feels, on her own axes
  const flg = ents.filter(e => e.m.flag && !e.u.sunk && e.vd < 8000);
  if (flg.length) for (const f of hurt ? [R.progs.flag, R.progs.flagD] : [R.progs.flag]){ const w = windR(), D = f === R.progs.flagD; common(f); setSh(f); gl.uniform1f(f.u.uAlpha, 1); gl.uniform1f(f.u.uUseTint, 0);
    for (const e of flg){ if (!!e.dv !== D || e.halves) continue; if (D){ setBends(f, e.dv); gl.vertexAttrib1f(9, 2000); } const ax = w[0] - e.u.v * e.fwd[0], az = w[2] - e.u.v * e.fwd[2]; setSurf(f, e.m); gl.uniform4fv(f.u.uFW, flagWind(ax * e.fwd[0] + az * e.fwd[2], -ax * e.fwd[2] + az * e.fwd[0], t)); gl.uniformMatrix4fv(f.u.uM, false, e.M); gl.bindVertexArray(e.m.flag.vao); gl.drawArrays(gl.TRIANGLES, 0, e.m.flag.count); } }
  const det = ents.filter(e => e.detail && e.m.inst && e.m.inst.length);
  if (det.length) for (const p of hurt ? [li, R.progs.litID] : [li]){ common(p); setSh(p); gl.uniform1f(p.u.uAlpha, 1); gl.uniform1f(p.u.uUseTint, 0); gl.uniformMatrix4fv(p.u.uObj, false, I4);
    for (const e of det){ if (!!e.dv !== (p !== li)) continue; setSurf(p, e.m); if (e.dv){ bindDamage(p, e); setDamage(p, e, 0, 0); setBends(p, e.dv); }
      for (const h of e.halves || [null]){ const HM = h ? h.M : e.M; if (e.dv){ gl.uniformMatrix4fv(p.u.uShipM, false, HM); setCut(p, e.u, h); } gl.uniformMatrix4fv(p.u.uM, false, HM); e.m.inst.forEach(x => { if (x.lod === 'fine' && !e.fine) return; gl.uniform1f(p.u.uThin, x.m.rod ? THIN : 0); if (x.m.rod && THIN && Fb.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(x.m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, x.m.count, x.m.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }); } } }
  // crew at action stations on the focus ship
  const fe = BT.ent[BT.focusId];
  if (fe && !fe.u.target && fe.dist < fe.u.L * 2.2 * q.detail && !fe.u.sinking){ const n = battleCrew(fe); BT.crewN = n; if (n){ const cp = R.progs.crew; common(cp); setSh(cp); gl.uniformMatrix4fv(cp.u.uM, false, fe.M); gl.uniform1f(cp.u.uT, t); gl.bindVertexArray(SC.crewMesh.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, SC.crewMesh.count, n); } }
  // water
  { if (!R.waterB || R.waterBq !== R.qName){ if (R.waterB){ R.waterB.bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(R.waterB.vao); } R.waterB = waterMesh(Math.round(q.water * 1.5), 120000, 3.0); R.waterBq = R.qName; }
    const w = R.progs.waterB; common(w); setSh(w); seaUni(w, seaRef, S.squalls ? Math.max(Lt.cloud, 0.62) : Lt.cloud, W, H); gl.uniform1f(w.u.uT, t); gl.uniform1f(w.u.uAmp, seaAmp()); gl.uniform1f(w.u.uOff, 0);
    const wv = windR(), wl = Math.hypot(wv[0], wv[2]) || 1; gl.uniform2f(w.u.uWind, wv[0] / wl, wv[2] / wl); gl.uniform2f(w.u.uOff2, ...seaPlace(S, wv[0], wv[2])); gl.uniform1f(w.u.uLam, seaAmp0());
    gl.uniform3fv(w.u.uDeep, U.deep); gl.uniform1f(w.u.uSpeed, 0); gl.uniform4f(w.u.uShip, 0, 0, 0, 0); gl.uniform1f(w.u.uFoamK, 0.6 + (S.wx ? seaNow(S) : S.sc.sea ?? 1) * 0.35);
    const wk = ents.filter(e => e.vd < 5000 && !e.u.sunk && !e.halves && !e.u.fort).sort((x, y) => x.vd - y.vd).flatMap(e => e.u.target === 'raft' ? [[e, 0, 45, 9], [e, TUG_X, 40, 9]] : [[e, 0, e.u.L, e.u.B]]).slice(0, 8), A1 = new Float32Array(32), A2 = new Float32Array(32), A3 = new Float32Array(128), A4 = new Float32Array(8);
    wk.forEach(([e, dx, wl, wb], i) => { A1.set([e.ctr[0] + e.fwd[0] * dx, e.ctr[2] + e.fwd[2] * dx, e.fwd[0], e.fwd[2]], i * 4); A2.set([wl, wb, e.u.sinking ? 0 : e.u.v, e.u.target ? 0 : ((e.u.hs || (e.u.hs = styleOf(e.u.d))).bowW ? 1 : 0) + (bowOver ? bowOver(e.u.d.hull, e.u.hs) : 0)], i * 4); }); // whole number: fine bow; the rest: how far the stem stands back, as a share of the length
    if (foamLine && w.u.uWl){ wk.forEach(([e], i) => { if (e.u.target) return; A3.set(e.u.foam || (e.u.foam = foamLine(e.u.d.hull, e.u.hs)), i * 16); A4[i] = 1; }); gl.uniform4fv(w.u.uWl, A3); gl.uniform1fv(w.u.uWn, A4); }
    gl.uniform4fv(w.u.uWk, A1); gl.uniform4fv(w.u.uWs, A2); gl.uniform1i(w.u.uNW, Math.max(1, wk.length));
    if (!wk.length) gl.uniform4fv(w.u.uWs, new Float32Array(32));
    gl.uniform1f(w.u.uAlpha, 1);
    gl.bindVertexArray(R.waterB.vao); gl.drawElements(gl.TRIANGLES, R.waterB.count, gl.UNSIGNED_INT, 0); }
  // particles, flashes, shells
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (S.squalls && R.progs.rain) drawRain(S, common, eye);
  airEffects(dt, ents); battleParticles(dt, ents);
  if (!SC.partVao){ SC.partVao = gl.createVertexArray(); gl.bindVertexArray(SC.partVao); SC.partBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, SC.partBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.bindVertexArray(null); }
  const smk = (S.squalls ? BT.parts.filter(s => !veiled(s.p)) : BT.parts).map(s => { const r = relPt(s.p); return [r[0], r[1], r[2], s.age / s.life, s.k + (R.look2 ? (s.sd ??= 0.04 + Math.random() * 0.85) : 0)]; }).concat(smokeScreenParts(), torpWakes(a));
  if (smk.length){ const n = pointBuf(smk); const p = R.progs.smokeB; common(p); gl.uniform1f(p.u.uScale, H * 1.1 / zk);
    gl.uniform3fv(p.u.uSmoke, [0.2, 0.2, 0.21]); gl.uniform1f(p.u.uDens, 0.45); gl.bindVertexArray(SC.partVao); gl.drawArrays(gl.POINTS, 0, n); }
  GFX.draw(common, eye, relPt, 2 * Math.tan(cam.fov / 2) / H, S.squalls ? veiled : null);
  const add = R.progs.add;
  gl.useProgram(add.p); gl.uniformMatrix4fv(add.u.uVP, false, VP); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  BT.flashes = BT.flashes.filter(f => (f.age += dt) < f.life);
  const fg = {}; for (const f of BT.flashes){ if (veiled(f.p)) continue; const sc = [0.35, 0.7, 1, 2, 4, 6, 9].reduce((b, v) => Math.abs(v - f.s) < Math.abs(b - f.s) ? v : b); const k = (f.fire ? 'f' : 'x') + sc; (fg[k] = fg[k] || {sc, fire:!!f.fire, list:[]}).list.push(f); }
  for (const g of Object.values(fg)){ const n = pointBuf(g.list.map(f => { const r = relPt(f.p); return [r[0], r[1], r[2], f.age / f.life, 0]; }));
    gl.uniform1f(add.u.uScale, H * (g.fire ? 0.6 : 2.0) * g.sc / zk); gl.uniform1f(add.u.uOutScale, R.outScale * (g.fire ? 0.08 : 0.8) * (1 + 0.5 * nightK)); gl.bindVertexArray(SC.partVao); gl.drawArrays(gl.POINTS, 0, n); }
  if (BT.tracers && S.shells.length){
    const tr = S.t - SIM_DT + a * SIM_DT, pts = [];
    for (const sh of S.shells){ const s = clamp((tr - sh.t0) / sh.tof, 0, 1); if (s <= 0) continue;
      for (let k = 0; k < (sh.main ? 4 : 1); k++){ const s2 = clamp(s - k * 0.004, 0, 1), u2 = Math.pow(s2, 0.9), x = sh.x0 + (sh.x1 - sh.x0) * s2, y = sh.y0 + (sh.y1 - sh.y0) * s2;
        if (S.squalls && veiled([x, 0, -y])) continue;
        pts.push([x - BT.F[0], sh.apex * 4 * u2 * (1 - u2) + 3 + (sh.z0 || 0) * (1 - s2) + (sh.z1 || 0) * s2, -(y - BT.F[1]), 0, 1]); } }
    if (pts.length){ const n = pointBuf(pts.slice(0, 4000)); gl.uniform1f(add.u.uScale, H * 2.2 / zk); gl.uniform1f(add.u.uOutScale, R.outScale * 0.6); gl.uniform3fv(add.u.uTint, [1, 0.75, 0.4]); gl.bindVertexArray(SC.partVao); gl.drawArrays(gl.POINTS, 0, n); }
  }
  if (BT.aaTr && BT.aaTr.length) drawTracers(add, H, zk);
  // navigation lights are dark in action; searchlights at night
  if (night && !R.look2){ const lights = []; for (const e of ents){ if (!e.u.lights || e.u.sinking) continue; const T = S.ships[e.u.fcm.tgt]; if (!T) continue; const tp = shipPose(T, a);
      const p0 = M4.pt(e.M, [e.u.L * 0.15, e.u.s.freeboard + 14, 0]), p1 = [tp.x - BT.F[0], 6, -(tp.y - BT.F[1])];
      for (let k = 0; k <= 30; k++){ const f = k / 30; lights.push([p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f, 0, 1]); } }
    if (lights.length){ const n = pointBuf(lights); gl.uniform1f(add.u.uScale, H * 40); gl.uniform1f(add.u.uOutScale, R.outScale * 0.06); gl.uniform3fv(add.u.uTint, [0.9, 0.92, 0.85]); gl.bindVertexArray(SC.partVao); gl.drawArrays(gl.POINTS, 0, n); } }
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  postProcess(P, {W, H, ao:true, expo:Lt.expo});
  battleLabels(ents, VP, W, H, dpr);
  glassHUD(); battleHUD(ts);
}
// Two searchlights from each ship that has hers on, held on the target and wandering a little along her
function battleBeams(ents, a, t){
  const S = BT.S, out = []; for (const e of ents){ if (!e.u.lights || e.u.sinking) continue; const T = S.ships[e.u.fcm.tgt]; if (!T || T.gone) continue; const tp = shipPose(T, a), h = tp.h * Math.PI / 180, x = tp.x - BT.F[0], z = -(tp.y - BT.F[1]);
    const L = (e.m.b.lights || []).map(l => ({p:M4.pt(e.M, l.p), f:M4.dir(e.M, [Math.cos(l.a), 0, Math.sin(l.a)])})), use = L.map(l => { const n = Math.hypot(x - l.p[0], z - l.p[2]); return {p:l.p, k:(l.f[0] * (x - l.p[0]) + l.f[2] * (z - l.p[2])) / n}; }).sort((p, q) => q.k - p.k).slice(0, 2);
    if (!use.length) use.push({p:M4.pt(e.M, [e.u.L * 0.15, e.u.s.freeboard + 14, 0])});
    use.forEach((l, i) => { const s = T.L * (0.18 * (i ? 1 : -1) + 0.07 * Math.sin(t * 0.3 + i * 2 + e.u.id)), q = [x + Math.sin(h) * s, 9, z - Math.cos(h) * s], d = q.map((v, j) => v - l.p[j]), n = Math.hypot(...d); out.push({p:l.p, d:d.map(v => v / n), len:Math.min(n * 1.45, n + 1200), i:1.5, o:e}); }); }
  return out.slice(0, 6); }
// Squalls as gray curtains: a cylinder whose opacity follows the length of the view ray inside it. From outside the near wall is
// drawn, so it hides ships in and behind the rain but not those in front; from inside, the far wall.
function drawRain(S, common, eye){
  const gl = R.gl, p = R.progs.rain, N = 40;
  if (!R.rainMesh){ const v = []; for (let i = 0; i < N; i++){ const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; v.push(A[0], 0, A[1], A[0], 1, A[1], B[0], 1, B[1], A[0], 0, A[1], B[0], 1, B[1], B[0], 0, B[1]); }
    const vao = gl.createVertexArray(), bf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); R.rainMesh = {vao, n:N * 6}; }
  common(p); gl.bindVertexArray(R.rainMesh.vao); gl.enable(gl.CULL_FACE);
  S.squalls.map(q => ({q, x:q.x - BT.F[0], z:-(q.y - BT.F[1])})).map(o => Object.assign(o, {d:Math.hypot(o.x - eye[0], o.z - eye[2])})).filter(o => o.q.r > 60 && o.d < 60000).sort((a, b) => b.d - a.d).forEach(o => {
    gl.cullFace(o.d > o.q.r * 1.01 ? gl.BACK : gl.FRONT); gl.uniform4f(p.u.uSq, o.x, o.z, o.q.r, 700 + o.q.r * 0.35); gl.uniform1f(p.u.uSeed, o.q.r0); gl.drawArrays(gl.TRIANGLES, 0, R.rainMesh.n); });
  gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
}
// crew at stations (no walkers in action)
function battleCrew(fe){
  const gl = R.gl, u = fe.u, b = fe.m.b;
  if (!SC.crewMesh){ const pg = crewPersonGeo(); const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[pg.P, 3], [pg.N, 3], [pg.A, 1]].forEach(([arr, sz], i) => { const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sz, gl.FLOAT, false, 0, 0); });
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, 400 * CREW_STRIDE * 4, gl.DYNAMIC_DRAW);
    const st = CREW_STRIDE * 4; [[3, 3, 0], [4, 3, 12], [5, 3, 24], [6, 3, 36], [7, 3, 48], [8, 4, 60]].forEach(([loc, sz, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, st, off); gl.vertexAttribDivisor(loc, 1); });
    gl.bindVertexArray(null); SC.crewMesh = {vao, count:pg.P.length / 3}; SC.crewBuf = ib; SC.crewData = new Float32Array(400 * CREW_STRIDE); }
  if (BT.crewFor !== fe.m.key){ BT.crewFor = fe.m.key; BT.crewU = crewLook(u.d); }
  const D = SC.crewData, Uc = BT.crewU, down = fe.dv ? fe.dv.bends.filter(q => q.now) : [], st = b.stations.filter(s => !down.some(q => Math.abs(s.x - q.a[0]) < q.a[2] && s.y > q.a[1] && s.y < q.top)).slice(0, Math.min(R.q.crew, 400));
  st.forEach((s, i) => { const o = i * CREW_STRIDE, k = Uc[s.role || 'gun'] || Uc.rating, sh = shade(k.shirt, 0.94 + hash(i) * 0.1);
    D[o] = s.x; D[o + 1] = s.y; D[o + 2] = s.z; D[o + 3] = s.yaw; D[o + 4] = i * 0.7; D[o + 5] = 0; D.set(sh, o + 6); D.set(k.pants, o + 9); D.set(k.hat, o + 12);
    D[o + 15] = k.helmet ? 1 : 0; D[o + 16] = k.hood ? 2 : k.vest ? 1 : 0; D[o + 17] = s.role === 'officer' ? 1 : 0; D[o + 18] = s.pose ?? 1; });
  gl.bindBuffer(gl.ARRAY_BUFFER, SC.crewBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, st.length * CREW_STRIDE));
  return st.length;
}
// ship names over the 3D view (enemies only once someone on our side has seen them)
function battleLabels(ents, VP, W, H, dpr){
  const box = $('#blabels'); if (!box) return;
  BT.pick = {ents, VP, w:W / dpr, h:H / dpr}; BT.plates = [];
  if (!BT.labels){ box.innerHTML = ''; return; }
  const hit = FULL() ? HX.rects : [];
  const S = BT.S, sel = S.ships[BT.sel], T = FULL() ? curTarget() : null, out = [], fromGlass = BT.cam === 'bridge' && BT.look.gl;
  for (const e of ents){ if (e.u.sunk || e.dist > 40000) continue; if (!knowsAny(S, e.u)) continue;
    const c = M4.pt(VP, [0, 0, 0]); void c;
    const p = [e.ctr[0], e.u.s.freeboard + 30, e.ctr[2], 1], v = [0, 0, 0, 0];
    for (let r = 0; r < 4; r++) v[r] = VP[r] * p[0] + VP[4 + r] * p[1] + VP[8 + r] * p[2] + VP[12 + r];
    if (v[3] <= 0) continue; const x = (v[0] / v[3] * 0.5 + 0.5) * W / dpr, y = (1 - (v[1] / v[3] * 0.5 + 0.5)) * H / dpr;
    if (x < -50 || y < -20 || x > W / dpr + 50 || y > H / dpr + 20) continue;
    if (fromGlass && Math.hypot(x - W / dpr / 2, y - H / dpr / 2) > Math.min(W, H) / dpr * GLASS * 0.46) continue;
    const r = sel && e.u !== sel ? ' · ' + (distOf(sel, e.u) / 1000).toFixed(1) + ' km' : '';
    const tag = (x, y) => tag.h(x, y); tag.id = e.u.id;
    out.push([e.u.id === BT.sel ? -1 : e.dist, x, y, shortName(e.u.name).length + r.length + (e.u.sinking ? 10 : 0), Object.assign(tag, {h:(x, y) => `<div class="blab ${e.u.side === S.player ? 'own' : 'foe'}${e.u.id === BT.sel ? ' sel' : ''}${FULL() && T && T === e.u ? ' tar' : ''}" style="transform:translate(${Math.round(x)}px,${Math.round(y)}px)">${esc(shortName(e.u.name))}${r}${e.u.sinking ? ' · sinking' : ''}</div>`})]); }
  for (const f of S.flights || []){ if (!airKnown(S, f)) continue; const q = airPose(f, 1), p = [q.x - BT.F[0], q.z + 14, -(q.y - BT.F[1])], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (w <= 0) continue;
    const x = ((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * 0.5 + 0.5) * W / dpr, y = (1 - ((VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w * 0.5 + 0.5)) * H / dpr; if (x < -50 || y < -20 || x > W / dpr + 50 || y > H / dpr + 20 || fromGlass && Math.hypot(x - W / dpr / 2, y - H / dpr / 2) > Math.min(W, H) / dpr * GLASS * 0.46) continue;
    const l = `${many(liveIn(f).length, f.T.label)}${sel ? ' · ' + (distOf(sel, f) / 1000).toFixed(1) + ' km' : ''}`, tag = (x, y) => `<div class="blab ${f.side === S.player ? 'own' : 'foe'}" style="transform:translate(${Math.round(x)}px,${Math.round(y)}px)">${esc(l)}</div>`; tag.id = -1; out.push([distOf(sel || f, f), x, y, l.length, tag]); }
  const put = []; let html = '';
  for (const [, x, y0, n, f] of out.sort((a, b) => a[0] - b[0])){ const w = n * 3.6 + 16; for (let k = 0, y = y0; k < 4; k++, y -= 24) if (!put.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < 22) && !hit.some(r => x + w > r[0] && x - w < r[2] && y > r[1] && y - 20 < r[3])){ put.push([x, y, w]); BT.plates.push([f.id, x, y, w]); html += f(x, y); break; } }
  box.innerHTML = html;
}
const shortName = n => n.replace(/^(HMS|SMS|USS|HIJMS) /, '').replace(/ \(BB-\d+\)/, '');

// ---- one-time setup: styles, overlays, battle-only shaders, extra data ----
function initBattle(){
  const st = document.createElement('style'); st.textContent = `/* BATTLE LOOK: the ship's plotting room, in the drawing office's own style (index.html, top). The plot is the one rich element.
   COLOR: your ships in ink, the enemy in red. Bars stay gray until a ship is hurt. Blue only for the main action of a screen.
   TYPE 13/14/16/20/24, SPACING 4px grid, RADIUS 4 small, 8 controls, 12 panels, as in the designer. */
body.battle #cams,body.battle .tools,body.battle:not(.bsetup) #dname,body.battle:not(.bsetup) #tag,body.battle #undo,body.battle #redo,body.battle #warns,body.battle #strip,body.battle #legend,body.battle #tabs,body.battle #tabbody,body.lessonon #battleBtn,#bbody,body.battle .plan,body.battle .guns,body.battle #drawer,body.battle #lcard{display:none!important}
@media(min-width:1024px){body.battle .app{grid-template-columns:minmax(0,1fr) 480px}#bbody{grid-column:2;grid-row:1/3}}
body.battle #bbody{display:block!important}
/* title bar: the ship you command */
.bname{display:none}.bname b{display:block;font:20px/28px var(--sten);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.battle:not(.bsetup) .bname{display:block}body.battle:not(.bsetup) .bar .sub:not(.bsub){display:none}
/* over the sea */
.bcams,.bhud,.blabels,.bplotbig,.bboard{display:none}
body.battle .bcams{display:flex}body.battle .bhud{display:grid}body.battle .blabels{display:block}
.bcams{position:absolute;top:12px;left:12px;right:12px;flex-wrap:wrap;justify-content:space-between;gap:8px;z-index:1;pointer-events:none}.bcams .bgrp{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:12px;background:var(--glass);pointer-events:auto}
.bglassm,#bgrpG{display:none}body.battle.bbridge #bgrpG{display:flex}body.battle.bglass:not(.bsetup) .bglassm{display:block}
.bglassm{--r:200px;position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent calc(var(--r) - 9px),rgba(3,4,5,.55) calc(var(--r) - 3px),#040506 calc(var(--r) + 3px))}
.bglassm span{position:absolute;left:50%;bottom:calc(50% - var(--r)*.86);transform:translateX(-50%);white-space:nowrap;padding:4px 12px;border-radius:8px;background:rgba(16,22,28,.62);color:#fff;font:600 clamp(13px,calc(var(--r) * .065),14px)/20px var(--cond);font-variant-numeric:tabular-nums}
[data-bgl="pow"]{min-width:48px;justify-content:center;font-variant-numeric:tabular-nums}
.blabels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.blab{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;font:600 13px/20px var(--cond);color:#f2f4f2;background:rgba(16,22,28,.62);padding:0 8px;border-radius:4px;white-space:nowrap;translate:-50% -100%}
.blab.foe::before{content:"";width:8px;height:8px;border-radius:2px;background:#ff6b6b}.blab.sel{background:rgba(242,244,242,.94);color:#14181b}.blab.tar{background:#8f1f1b;box-shadow:0 0 0 2px #ff8080}
.bplotbig{position:absolute;left:12px;right:12px;top:64px;bottom:12px;width:calc(100% - 24px);height:calc(100% - 76px);border-radius:12px;cursor:crosshair}
.balert{position:absolute;z-index:6;left:50%;transform:translateX(-50%);top:104px;width:min(440px,calc(100% - 24px));background:var(--sheet);color:var(--ink);border:1px solid var(--warn);border-radius:12px;padding:12px 16px;box-shadow:0 8px 24px rgba(0,0,0,.24)}
.balert b{display:flex;align-items:center;gap:8px;font:600 20px/24px var(--cond);margin-bottom:4px}.balert b::before{content:"";width:8px;height:8px;border-radius:2px;background:var(--warn)}.balert .row{margin-top:12px}.balert .btn{min-height:44px;flex:1 1 0}
.balert[hidden],body:not(.battle) .balert,body.bsetup .balert{display:none}
/* under the sea: her figures, then both fleets */
body.battle .bhud{grid-template-columns:repeat(5,minmax(0,1fr))}body.battle .bhud .stat{grid-column:auto;min-width:0;padding:0 8px}.bhud .stat b,.bhud .stat span,.bhud .stat i{overflow:hidden;text-overflow:ellipsis}.bhud .stat b{color:var(--ink)}
@media(min-width:1024px){body.battle .bboard{display:block;padding:12px 16px;border-top:1px solid var(--line);max-height:232px;overflow-y:auto}}
body.bsetup .bcams,body.bsetup .bhud,body.bsetup .blabels,body.bsetup .bplotbig,body.bsetup .bboard,body.gspot .bboard{display:none!important}
.fleets{display:grid;grid-template-columns:1fr 1fr;gap:16px 24px;align-items:start}
.fleets h4{display:flex;align-items:baseline;gap:8px;margin:0 0 4px;font:600 16px/20px var(--cond)}.fleets h4::before{content:"";width:8px;height:8px;border-radius:2px;background:var(--ink)}.fleets .foes h4::before{background:var(--warn)}.fleets h4 small{margin-left:auto;font:400 13px/16px Barlow,sans-serif;color:var(--muted);white-space:nowrap}
.fleetlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:4px;margin:0 -8px}
.fleet{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;align-items:center;min-height:32px;padding:4px 8px;border:1px solid transparent;border-radius:8px;background:none;text-align:left}
.fleet span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fleet:hover{background:var(--sheet2)}.fleet.cur{background:var(--sheet2);border-color:var(--ink)}
.fleet small{font-size:13px;line-height:16px;color:var(--muted)}.fleet .dbar{grid-column:1/-1}.fleet.lost{color:var(--muted)}.fleet.lost .dbar{visibility:hidden}
.dbar,.mbar{display:inline-block;height:4px;background:var(--line);border-radius:2px;overflow:hidden;vertical-align:middle}.dbar{display:block}.mbar{width:88px;height:8px;border-radius:4px}
.dbar i,.mbar i{display:block;height:100%;background:var(--edge)}.dbar.hurt i,.mbar.hurt i{background:var(--amber)}.dbar.bad i,.mbar.bad i{background:var(--warn)}.mbar.n i{background:var(--ink2)}
/* the panel: clock, plot, orders, then what you read less often */
.btop{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0}.bspeed{flex:0 0 auto}#bbody .seg.bspeed button{flex:1 1 40px;min-width:40px;padding:0 4px;display:grid;place-items:center}
#bTitle{margin:4px 0 12px}
.plotwrap{position:relative}#bplot{width:100%;height:288px;display:block;border-radius:12px;cursor:crosshair}
.plotbtn{position:absolute;right:8px;top:8px;display:flex;gap:4px}.plotbtn .chip{background:var(--glass);padding:0 12px}
#bbody h2{font:600 24px/28px var(--cond);margin:0 0 8px}#bbody h3{margin-top:24px}#bOrders h3{margin-top:16px}
#bbody .seg{flex-wrap:wrap}#bbody .btn{white-space:normal}#bbody sup{line-height:0}
#bbody label select{flex:1}#bbody label:has(select){white-space:nowrap;align-items:center}
#bbody .f{margin:12px 0 0}#bbody .f+.row,#bbody .tgrid+.row,#bOrders>.row{margin-top:12px}#bbody .f .row{margin:0}
#bOrders .chk{margin-top:8px}#bOrders .tgrid .f{margin-bottom:0}#bOrders .tgrid .f:only-child{grid-column:1/-1}
.bcrs .btn{padding:0 8px;gap:4px;flex:1 1 0}#bCrs{flex:0 0 72px;width:72px;min-height:32px;padding:0 8px;text-align:center;font-variant-numeric:tabular-nums}
#bbody input[type=range]{display:block;width:100%;height:24px;margin:0;appearance:none;-webkit-appearance:none;background:none}
#bbody .f select[data-bsys],#bbody td select{width:100%;height:36px;padding:0 8px}
#bMsg:empty{display:none}
.bsel>.note{margin:0 0 4px}.bsel td.n{white-space:normal}.bsel td{padding:4px 0;font-size:14px}.bsel td+td{padding-left:12px}
.tchip{display:inline-grid;place-items:center;width:24px;height:24px;margin-left:4px;border:1px solid var(--edge);border-radius:4px;font:600 13px/1 var(--cond)}.tchip.jam{border-color:var(--amber);background:var(--amber);color:var(--sheet)}.tchip.out{border-color:var(--warn);background:var(--warn);color:var(--sheet)}
.blog{max-height:260px;overflow-y:auto}.blog .ll{position:relative;padding:4px 0 4px 16px;border-bottom:1px solid var(--line);font-size:13px;line-height:20px}.blog .ll b{font-weight:500;font-variant-numeric:tabular-nums;color:var(--muted);margin-right:4px}
.blog .ll.own::before,.blog .ll.foe::before{content:"";position:absolute;left:0;top:10px;width:8px;height:8px;border-radius:2px;background:var(--ink)}.blog .ll.foe::before{background:var(--warn)}.blog .ll.boom,.blog .ll.bad{color:var(--warn);font-weight:500}.blog .ll.end{font-weight:600}
.bsnd{display:flex;gap:12px;align-items:center;margin:0 0 8px}.bsnd .btn{flex:0 0 auto;min-width:92px}.bsnd input{flex:1 1 0;min-width:0}
/* setup and report */
#bbody .card{border:1px solid var(--line);border-radius:12px;padding:16px;margin:12px 0}#bbody .card.cur{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink) inset}
#bbody .card p{margin:8px 0}.bside{display:flex;align-items:center;gap:12px;margin-top:12px}.bside .seg{flex:1}
#bbody .snap select{flex:1;height:40px;padding:0 12px}
.bgo{position:sticky;bottom:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:24px -20px 0;padding:12px 20px;border-top:1px solid var(--line);background:var(--sheet)}.bgo span{color:var(--ink2)}.bgo .btn{flex:none}
body.bsetup #bbody{padding-bottom:0}
.hitlog{max-height:340px;overflow-y:auto}.hitlog td{font-size:13px;line-height:18px;vertical-align:top}.hitlog tr.pen td:last-child{color:var(--warn)}.hitlog small{font-size:13px;color:var(--muted)}
@media(max-width:1023px){.keyhint{display:none!important}.plotbtn .chip{min-height:44px;min-width:44px;justify-content:center}.fleet{min-height:44px}.bplotbig{top:108px;height:calc(100% - 120px)}#bplot{height:min(88vw,440px)}.bgo{margin-inline:-16px;padding-inline:16px}#bFleetIn{margin-top:24px}#bCrs{height:40px;font-size:16px}}
@media(max-width:700px){body.battle .bhud{grid-template-columns:repeat(3,minmax(0,1fr))}.bcams .chip{padding-inline:8px;font-size:13px}.bcams .bgrp{gap:0}.hitlog th,.hitlog td{padding-inline:4px}.fleets{grid-template-columns:1fr}.btop{flex-wrap:wrap}#bbody .seg.bspeed{flex:1 1 100%}.btop .big{order:0}.bside{align-items:stretch;flex-direction:column;gap:4px}.bcrs .btn{padding:0 4px;gap:0}#bCrs{flex-basis:56px;width:56px;padding:0 4px}}
/* HUD: full screen. The sea fills the window; frames, action bar and windows float over it. Lessons keep the layout above. */
.hx,.bwh,.bwx{display:none}
body.bfull{overflow:hidden}body.bfull .bar,body.bfull .bhud,body.bfull .bboard{display:none!important}
body.bfull .app{display:block;height:100vh;height:100dvh}body.bfull .stage{height:100%}body.bfull .sea{height:100%;min-height:0;flex:1}
body.bfull .hx{display:block;position:absolute;inset:0;z-index:2;pointer-events:none;font:13px/16px Barlow,sans-serif;color:#f2f4f2;--ink:#f2f4f2;--muted:#bcc6cc;--line:#46525a;--edge:#a3afb6;--sheet:#14181b;--sheet2:rgba(255,255,255,.12);--amber:#f0b54a;--warn:#ff8080;--g:rgba(16,22,28,.8)}
body.bhide .hx>*:not(#hxMsg),body.bhide .bcams,body.bhide .blabels{display:none!important}
.hx button{pointer-events:auto;color:inherit;border:0;background:none;border-radius:8px}@media(hover:hover){.hx button:hover:not(:disabled){background:rgba(255,255,255,.14)}}.hx :focus-visible{outline-color:#fff}
.hx kbd{font:600 13px/16px var(--cond);color:var(--muted)}
.hxf{position:absolute;pointer-events:auto;border-radius:12px;background:var(--g)}
#hxUnits{position:absolute;left:12px;top:12px;display:flex;gap:8px}#hxUnits .hxf{position:static;width:232px;padding:8px 12px}#hxUnits .hxf:empty{display:none}
.hxn{display:flex;align-items:center;gap:8px;font:600 16px/20px var(--cond)}.hxn b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.hxn span{font-variant-numeric:tabular-nums;white-space:nowrap}
.hxs{display:flex;justify-content:space-between;gap:8px;color:var(--muted);white-space:nowrap;margin-top:4px}.hxs>:first-child{overflow:hidden;text-overflow:ellipsis}.hxs>:last-child{flex:none}
.hx .dbar{height:8px;border-radius:4px;margin-top:4px}.hx .dbar.aim{height:4px}.hx .dbar.aim i{background:#f2f4f2}
.hxg{display:flex;gap:4px;margin-top:4px}.hxg i{flex:1;height:8px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden}.hxg b{display:block;height:100%;background:#a3afb6}.hxg .ready b{background:#7fd48a}.hxg .train b{background:#f0b54a}.hxg .no{opacity:.4}.hxg .out b{background:#ff8080}
.bsoft,.bsoft *{cursor:none!important}.hxh .to{white-space:nowrap}body.bfull.bglass .bglassm::before,body.bfull.bglass .bglassm::after{content:'';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}body.bfull.bglass .bglassm::before{width:56px;height:1px;background:linear-gradient(90deg,#fff 36%,transparent 36% 64%,#fff 64%)}body.bfull.bglass .bglassm::after{width:1px;height:56px;background:linear-gradient(#fff 36%,transparent 36% 64%,#fff 64%)}
#hxTar .hxn::before{content:"";width:8px;height:8px;border-radius:2px;background:var(--warn);flex:none}
#hxFleet{left:12px;top:116px;width:232px;max-height:calc(100% - 340px);overflow-y:auto;padding:8px}#hxFleet:empty{display:none}
#hxFleet h4{display:flex;justify-content:space-between;margin:0 4px 4px;font:600 13px/16px var(--cond);color:var(--muted)}
#hxFleet .fleet{width:100%;min-height:32px;padding:4px}.hx .fleet .dbar{height:4px;margin:0}#hxFleet .fleet.cur{background:rgba(255,255,255,.12);border:1px solid #f2f4f2}#hxFleet .fleet:not(.cur){border:1px solid transparent}
.hxseg{display:flex;gap:4px;margin-top:8px}.hxseg button{flex:1;min-height:32px;padding:0 4px;font:500 13px/16px var(--cond);background:rgba(255,255,255,.06)}.hx .hxseg button[aria-pressed=true]{background:#f2f4f2;color:#14181b}
#hxMap{right:12px;top:12px;width:232px;padding:4px}#bMini{display:block;width:224px;height:208px;border-radius:8px;cursor:crosshair}
#hxZoom{position:absolute;left:8px;top:80px;display:flex;flex-direction:column;gap:4px}#hxZoom button{width:32px;height:32px;background:var(--g);font:600 16px/1 var(--cond)}
#hxTime{display:flex;align-items:center;gap:4px;height:40px;padding-left:8px}#hxTime b{flex:1;font:500 16px/20px var(--cond);font-variant-numeric:tabular-nums}#hxTime button{width:32px;height:32px;display:grid;place-items:center;font:600 16px/1 var(--cond)}#hxTime span{min-width:28px;text-align:center;font:600 14px/20px var(--cond)}
#hxLog{left:12px;bottom:92px;width:320px;height:112px;overflow:hidden;padding:4px 12px;background:rgba(16,22,28,.55);display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer}#hxLog p{margin:0;padding:2px 0;color:#e2e7ea}#hxLog p.bad,#hxLog p.boom{color:#ffb0b0}#hxLog small{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums}
#hxMsg{position:absolute;left:50%;bottom:104px;transform:translateX(-50%);max-width:min(440px,calc(100% - 24px));padding:8px 16px;border-radius:8px;background:rgba(16,22,28,.88);font-size:14px;line-height:20px;text-align:center;transition:opacity .2s;opacity:0}#hxMsg.on{opacity:1}
#hxRow{position:absolute;left:12px;right:12px;bottom:12px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:end}#hxRow .hxf{position:static}
#hxHelm{display:flex;gap:4px;padding:4px;width:max-content}.hxh{display:grid;grid-template-columns:32px 64px 32px;align-items:center;text-align:center}.hxh button{height:64px;display:grid;place-content:center;justify-items:center;gap:4px;touch-action:none;user-select:none;-webkit-user-select:none}.hxh div{font-variant-numeric:tabular-nums;color:var(--muted)}.hxh b{display:block;font:500 20px/24px var(--cond);color:#f2f4f2}.hxh .to{color:#f0b54a}
#hxBar{display:flex;gap:4px;padding:4px}#hxBar button{position:relative;width:60px;height:64px;padding:16px 0 4px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;background:rgba(255,255,255,.06);font:500 13px/16px var(--cond);white-space:nowrap}#hxBar button .ic{width:24px;height:24px}#hxBar kbd{position:absolute;left:6px;top:2px}@media(hover:hover){#hxBar button:hover:not(:disabled){background:rgba(255,255,255,.18)}}#hxBar button[aria-pressed=true]{background:#f2f4f2;color:#14181b}#hxBar button[aria-pressed=true] kbd{color:#3f484e}#hxBar button[aria-pressed=mixed]{box-shadow:0 0 0 1px #f2f4f2 inset}#hxBar p{margin:0;padding:20px 16px}
#hxMicro{display:flex;gap:4px;padding:4px;justify-self:end}#hxMicro button{min-width:44px;height:44px;padding:0 8px;font:500 14px/16px var(--cond)}#hxMicro kbd{display:block}#hxMicro button[aria-pressed=true]{background:#f2f4f2;color:#14181b}#hxMicro button[aria-pressed=true] kbd{color:#3f484e}#hxMicro .nar{display:none}
#hxHint{left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100% - 24px));padding:16px;background:rgba(16,22,28,.92)}#hxHint[hidden]{display:none}#hxHint b{font:600 20px/24px var(--cond)}#hxHint table{width:100%;margin:8px 0 12px;border-collapse:collapse}#hxHint td{padding:4px 0;border:0;font-size:14px;line-height:20px;color:#f2f4f2}#hxHint td:first-child{width:128px;font:600 14px/20px var(--cond);color:var(--muted)}#hxHint button{min-height:40px;padding:0 16px;background:#f2f4f2;color:#14181b;font-weight:500}@media(hover:hover){#hxHint button:hover{background:#fff}}
#hxX{position:absolute;display:none;right:24px;top:24px;height:40px;padding:0 16px;font-weight:500}body.bfull.bmap #hxX{display:block;background:var(--g)}
/* map, camera choices, windows */
body.bfull.bshore #hxFleet{top:140px}
#bStory{width:min(620px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:20px 24px;border:1px solid var(--line);border-radius:12px;background:var(--sheet);color:var(--ink);overflow-y:auto}#bStory::backdrop{background:rgba(8,16,24,.55)}#bStory header,#bStory footer{display:flex;align-items:center;gap:8px}#bStory h2{flex:1;margin:0;font:600 24px/28px var(--cond)}#bStory p{min-height:140px;margin:16px 0;font-size:20px;line-height:30px;text-wrap:pretty}#bStory footer span{flex:1;color:var(--ink2)}#bStory .btn{min-height:44px;min-width:44px}
.bfic{margin:8px 0;padding:8px 12px;border-radius:8px;background:color-mix(in srgb,var(--amber) 16%,transparent);color:var(--ink);font-size:15px;line-height:20px}.bfic b{color:var(--amber)}.bafter .card p{margin:0;font-size:16px;line-height:24px}
@media(max-height:480px){#bStory{padding:12px 20px}#bStory p{min-height:96px;margin:10px 0;font-size:18px;line-height:26px}#bStory .bfic{margin:4px 0;padding:4px 12px}}
body.pland #hxUnits .hxs.hxgoal>:first-child{display:block}body.pland .hxgoal .hxwide{display:none}
body.bfull .bplotbig{z-index:2;top:12px;bottom:92px;height:calc(100% - 104px)}body.bfull.bmap .hx>*:not(#hxRow):not(#hxMsg):not(#hxX):not(#hxUnits){display:none}body.bfull.bmap .blabels{display:none}
body.bfull .bcams{display:contents}body.bfull .bcams .bgrp{position:absolute;right:12px;bottom:92px;z-index:3;display:none}body.bfull .bcams .bgrp:first-child{bottom:140px}body.bfull[data-bwin=view] .bcams .bgrp:not(#bgrpG){display:flex}body.bfull [data-bcam=plot]{display:none}
body.bfull.bbridge .bcams #bgrpG{display:flex;left:50%;right:auto;bottom:auto;top:12px;transform:translateX(-50%)}
body.bfull .balert{top:128px}body.bfull .bglassm span{bottom:96px}@media(min-width:1140px){body.bglass #hxMsg{bottom:136px}}
body.battle.bfull #bbody{position:fixed;z-index:5;right:12px;top:276px;bottom:92px;width:400px;height:auto;padding:0 16px 16px;border-radius:12px;border:1px solid var(--line);overflow-y:auto}body.battle.bfull:not([data-bwin]) #bbody,body.battle.bfull[data-bwin=view] #bbody{display:none!important}
@media(min-width:1024px) and (max-height:820px){body.battle.bfull #bbody{top:12px}body.bfull[data-bwin]:not([data-bwin=view]) #hxMap{right:424px}}
body.bfull .bw{display:none}body.bfull[data-bwin=orders] .bw[data-w=orders],body.bfull[data-bwin=ship] .bw[data-w=ship],body.bfull[data-bwin=log] .bw[data-w=log],body.bfull[data-bwin=fleet] .bw[data-w=fleet],body.bfull[data-bwin=menu] .bw[data-w=menu],body.bfull[data-bwin=keys] .bw[data-w=keys]{display:block}
body.bfull .bwh{display:flex;position:sticky;top:0;z-index:2;align-items:center;justify-content:space-between;height:52px;margin:0 -16px;padding:0 8px 0 16px;background:var(--sheet);border-bottom:1px solid var(--line);font:600 20px/24px var(--cond)}
body.bfull #bbody .bw>h3:first-child,body.bfull #bbody .bsel>h3,body.bfull #bbody #bOrders>h3:first-child{display:none}body.bfull #bbody .blog{max-height:none}body.bfull #bbody .fleets{grid-template-columns:1fr;margin-top:12px}body.bfull .bw>div:first-child{margin-top:12px}
body.bfull .bwx{display:grid;gap:8px;margin:12px 0}.keys{display:grid;gap:4px;margin-top:12px}.keys div{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:36px}.keys .btn{min-width:88px}.keys .btn[aria-pressed=true]{border-color:var(--accent);color:var(--accent)}
@media(max-width:1239px){body.bfull.bbridge .bcams #bgrpG{left:452px;transform:none}#hxUnits .hxf,#hxFleet{width:208px}#hxBar button{width:56px}.hxh{grid-template-columns:28px 60px 28px}#hxMicro button{padding:0 6px;min-width:40px}}
@media(max-width:1139px){#hxRow{grid-template-columns:auto auto;justify-content:space-between}#hxBar{grid-column:1/-1;grid-row:1;justify-self:center}#hxLog{bottom:172px;width:280px}#hxMsg{bottom:180px}#hxFleet{max-height:calc(100% - 420px)}body.bfull .bplotbig{bottom:172px;height:calc(100% - 184px)}body.bfull .bcams .bgrp{bottom:172px}body.bfull .bcams .bgrp:first-child{bottom:220px}body.battle.bfull #bbody{bottom:172px}}
@media(max-width:1023px){body.bfull.bbridge .bcams #bgrpG{left:12px;top:104px}body.bfull .bglassm span{bottom:180px}body.battle.bfull #bbody{top:12px;width:min(400px,calc(100% - 24px))}#hxFleet,#hxLog{display:none}#hxMicro .nar{display:inline-block}#hxMicro button{min-width:44px}.hxh{grid-template-columns:44px 60px 44px}}
@media(max-width:700px) and (max-aspect-ratio:5/4){#hxUnits{flex-direction:column;left:8px;top:8px}#hxUnits .hxf{width:calc(100vw - 172px);padding:8px}#hxMap{right:8px;top:8px;width:148px}#bMini{width:140px;height:124px}#hxZoom{display:none}#hxTime{padding-left:4px;gap:0;flex-wrap:wrap;height:auto}#hxTime b{flex:1 0 100%}#hxTime button{width:34px;height:40px}#hxTime span{min-width:24px}
#hxRow{left:8px;right:8px;grid-template-columns:minmax(0,1fr)}#hxBar{grid-row:auto;justify-self:stretch;display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}#hxBar button{width:auto;height:52px;padding-top:4px}#hxBar kbd,#hxMicro kbd,.hxh kbd{display:none}#hxHelm{width:auto}.hxh{flex:1;grid-template-columns:44px minmax(0,1fr) 44px}.hxh button{height:48px}.hxh b{font-size:16px;line-height:20px}#hxMicro{justify-self:stretch}#hxMicro button{flex:1;padding:0}
#hxMsg{bottom:252px}body.bfull .bplotbig{left:8px;top:8px;width:calc(100% - 16px);bottom:244px;height:calc(100% - 252px)}body.battle.bfull #bbody{left:8px;right:8px;width:auto;top:8px;bottom:244px}body.bfull .bcams .bgrp{bottom:244px;right:8px}body.bfull .bcams .bgrp:first-child{bottom:292px}body.bfull.bbridge .bcams #bgrpG{left:8px;top:232px;width:max-content}body.bfull .bglassm span{bottom:256px}body.bfull .balert{top:232px}}
@media(prefers-reduced-motion:reduce){#hxMsg{transition:none}}
/* fingers: no key names; a phone held sideways (body.pland, set in index.html) gets a pad under the left thumb and the guns under the right */
body.touch.bfull .hx kbd,body.touch #hxRow kbd,body.touch [data-hx=keys],#hxPad,#hxGun,#hxTime .mo,.hxz{display:none}body.touch .hx :is(.hxf,button){touch-action:none;-webkit-user-select:none;user-select:none}body.touch #hxBar button{padding-top:8px}body.touch .bplotbig{touch-action:none}
body.touch.bfull.bmap .hx #hxZ{display:flex!important;gap:8px;position:absolute;top:16px}body.touch.bfull.bmap #hxZ{right:136px}.hxz button{width:48px;height:44px;background:var(--g)!important;font:600 20px/1 var(--cond)}body.touch.bmap #hxX{height:44px;top:16px}
body.pland.bfull #hxUnits{left:var(--sl);top:8px;gap:4px;flex-direction:row}body.pland.bfull #hxUnits .hxf{width:clamp(132px,18vw,168px);padding:4px 8px}body.pland #hxUnits .hxn{font-size:15px;line-height:20px;gap:4px}body.pland #hxUnits .hxs{margin-top:2px}body.pland #hxUnits .hxs>:first-child{display:none}
body.pland #hxFleet,body.pland #hxLog,body.pland #hxHelm,body.pland #hxZoom,body.pland.bfull.bbridge .bcams #bgrpG{display:none}
body.pland #hxMap{right:var(--sr);top:8px;width:132px;padding:4px}body.pland #bMini{width:124px;height:92px}
body.pland #hxTime{position:absolute;right:140px;top:0;height:44px;padding:0;gap:0;flex-wrap:nowrap;border-radius:12px;background:var(--g)}body.pland #hxTime b{display:none}body.pland #hxTime button{width:44px;height:44px}body.pland #hxTime .mo{display:grid}@media(min-width:800px){body.pland #hxTime b{display:block;padding:0 4px 0 12px}}
body.pland #hxRow{display:contents}body.pland #hxRow #hxBar{position:absolute;left:0;right:0;bottom:var(--sb);margin:auto;width:max-content;max-width:calc(100% - 376px);display:flex;flex-wrap:wrap-reverse;justify-content:center}body.pland #hxBar button{width:52px;height:52px;padding:6px 0 4px;font-size:13px}
body.pland #hxRow #hxMicro{display:none;position:absolute;right:calc(var(--sr) + 140px);top:60px;z-index:4;grid-template-columns:repeat(3,88px);background:rgba(16,22,28,.94)}body.pland.hxmore #hxRow #hxMicro{display:grid}body.pland #hxMicro button{width:88px;height:52px;font-size:16px}body.pland #hxMicro .nar{display:inline-block}
body.pland #hxPad{display:grid;position:absolute;left:var(--sl);bottom:var(--sb);grid-template:auto repeat(3,54px)/repeat(3,58px)}body.pland #hxPad button{pointer-events:auto;display:grid;place-items:center;background:var(--g);border-radius:12px}#hxPad .ic{width:28px;height:28px}#hxPad .on,#hxGun .on{background:#f2f4f2!important;color:#14181b}
#hxNow{grid-area:1/1/2/4;justify-self:start;margin-bottom:4px;padding:4px 12px;border-radius:8px;background:var(--g);font:600 15px/20px var(--cond);font-variant-numeric:tabular-nums;white-space:nowrap}#hxNow span{color:#f0b54a}#hxNow:empty{display:none}#hxPad .u{grid-area:2/2}#hxPad .l{grid-area:3/1}#hxPad .r{grid-area:3/3}#hxPad .d{grid-area:4/2}#hxPad .m{grid-area:3/2;background:var(--g)}#hxPad .off,#hxGun .off{opacity:.4}
#hxPad .u{border-radius:12px 12px 0 0!important}#hxPad .d{border-radius:0 0 12px 12px!important}#hxPad .l{border-radius:12px 0 0 12px!important}#hxPad .r{border-radius:0 12px 12px 0!important}
body.pland #hxGun{display:block;position:absolute;right:var(--sr);bottom:var(--sb);width:168px;height:164px}#hxGun button{position:absolute;display:grid;place-content:center;justify-items:center;border-radius:50%;background:var(--g);font:600 13px/14px var(--cond)}#hxGun .ic{width:24px;height:24px}
#hxGun .f{margin:0;right:0;bottom:0;width:92px;height:92px;font-size:18px;line-height:20px;border:2px solid #a3afb6}#hxGun .f small{font:600 13px/16px var(--cond)}#hxGun .f.rdy{border-color:#7fd48a}#hxGun .f.wait{border-color:#f0b54a}#hxGun .g{right:104px;bottom:0;width:64px;height:64px}#hxGun .n{right:14px;bottom:100px;width:64px;height:64px}#hxGun .p{right:88px;bottom:76px;width:52px;height:52px;font-size:16px}body:not(.bglass) #hxGun .p{display:none}
body.pland.bfull #hxMsg{bottom:calc(var(--sb) + 68px);max-width:calc(100% - 376px);width:max-content}body.pland.bfull .bglassm span{bottom:calc(var(--sb) + 68px)}body.pland.bglass #hxMsg{bottom:calc(var(--sb) + 104px)}
body.pland.bfull .bplotbig{inset:0;width:100%;height:100%}body.pland.bmap #hxRow,body.pland.bmap #hxUnits{display:none}body.pland.bmap #hxX{right:var(--sr);top:8px;padding:0 12px}body.pland.bfull.bmap .hx #hxZ{top:8px;right:calc(var(--sr) + 100px)}
body.pland.battle.bfull #bbody{left:auto;right:var(--sr);top:8px;bottom:var(--sb);width:min(420px,58vw);overscroll-behavior:contain}body.pland.bfull .balert{top:8px}
body.pland.bfull .bcams .bgrp{right:var(--sr);bottom:calc(var(--sb) + 56px)!important}body.pland.bfull .bcams .bgrp:first-child{bottom:calc(var(--sb) + 112px)!important}body.pland[data-bwin=view] #hxGun{display:none}
body.pland #hxHint{max-height:calc(100% - 16px);overflow-y:auto;padding:12px 16px;width:min(480px,calc(100% - 24px))}body.pland #hxHint table{margin:4px 0 8px}body.pland #hxHint td{padding:2px 0}body.touch #hxHint button{min-height:44px}
`; document.head.appendChild(st);
  const btn = document.createElement('button'); btn.className = 'btn pri'; btn.id = 'battleBtn'; btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Battle';
  const undo = $('#undo'); undo.parentNode.insertBefore(btn, undo);
  $('#dname').insertAdjacentHTML('beforebegin', '<div class="bname" id="bname"><b></b><div class="sub bsub"></div></div>');
  $('#warns').insertAdjacentHTML('afterend', `    <div class="bglassm" id="bglass" aria-hidden="true"><span id="bglassT"></span></div>
    <div class="blabels" id="blabels" aria-hidden="true"></div>
    <canvas id="bplotBig" class="bplotbig" aria-label="Large tactical plot"></canvas>
    <div class="bcams" id="bcams"><div class="bgrp" role="group" aria-label="Battle camera">
      <button class="chip" data-bcam="follow" aria-pressed="true">Follow</button>
      <button class="chip" data-bcam="target">Target</button>
      <button class="chip" data-bcam="bridge" title="Drag to look around. B raises the binoculars">Bridge view</button>
      <button class="chip" data-bcam="shell">Shell cam</button>
      <button class="chip" data-bcam="cinematic">Cinematic</button>
      </div><div class="bgrp" id="bgrpG" role="group" aria-label="Look from the bridge">
      <button class="chip tog" data-bgl="up" aria-pressed="false" title="Raise or lower the binoculars (B)">Binoculars</button>
      <button class="chip" data-bgl="pow" title="Change power. Scroll or pinch also works" aria-label="Binocular power">7×</button>
      <button class="chip tog" data-bgl="tgt" aria-pressed="true" title="Look at the ship's gun target (T). Click any ship to look at her instead">On target</button>
      <button class="chip tog" data-bgl="sway" aria-pressed="true" title="The binoculars move a little in moderate to very rough seas">Sway</button>
      </div><div class="bgrp" role="group" aria-label="Show">
      <button class="chip tog" data-bcam="plot" aria-pressed="false">Large plot</button>
      <button class="chip tog" data-bcam="labels" aria-pressed="true">Names</button>
      <button class="chip tog" data-bcam="tracers" aria-pressed="true">Tracers</button>
      <button class="chip tog" data-bcam="damage" aria-pressed="true" title="Show holes, burns and fallen masts">Damage</button></div>
    </div>
    <div class="hx" id="bhx"></div>
    <div class="balert" id="bAlert" role="alert" hidden></div>
`);
  $('#strip').insertAdjacentHTML('afterend', '<div class="strip bhud" id="bhud"></div><div class="bboard" id="bBoard"></div>');
  $('#tabbody').insertAdjacentHTML('afterend', '<section class="tabbody" id="bbody" aria-label="Battle"></section>');
  if (!SECONDARIES.some(x => x.v === 'uk_c4')) SECONDARIES.splice(SECONDARIES.findIndex(x => x.v === 'uk_c650') + 1, 0, {v:'uk_c4', nation:'UK', label:'4"/50 BL Mk VII (battlecruiser secondary)', year:1909, w:6, crew:7, aa:0, kind:'casemate', cal:4});
  if (R.gl && R.mk){
  R.progs.waterB = R.mk(`#version 300 es
    in vec2 aXZ; uniform mat4 uVP; uniform float uT, uAmp, uOff, uLam; uniform vec2 uWind, uOff2; out vec3 vW, vN; out float vFoam; out vec2 vQ;
    // layered Gerstner waves; the swell runs with the wind, shorter chop crosses it
    const int NW = 6;
    vec3 gerst(vec2 p, out vec3 nrm, out float crest){
      vec3 o = vec3(p.x, 0.0, p.y); vec3 tx = vec3(1.0, 0.0, 0.0), tz = vec3(0.0, 0.0, 1.0); crest = 0.0;
      float wa = atan(uWind.y, uWind.x);
      for (int i = 0; i < NW; i++){
        float fi = float(i);
        float ang = wa + (fi - 2.5) * 0.42 + sin(fi * 7.3) * 0.25;
        vec2 d = vec2(cos(ang), sin(ang));
        float lam = 120.0 / pow(1.75, fi) * (0.6 + 0.4 * clamp(uLam, 0.2, 2.4) / 1.2);
        float k = 6.2832 / lam, c = sqrt(9.81 / k), A = uAmp * 0.55 * pow(0.62, fi) * (fi < 1.0 ? 1.0 : 0.9);
        float Q = clamp(0.55 / (k * A * float(NW) + 1e-3), 0.0, 1.0) * min(1.0, uAmp * 1.5);
        float f = k * (dot(d, p) - c * uT * 0.9) + fi * 1.7;
        float cf = cos(f), sf = sin(f);
        o.x += Q * A * d.x * cf; o.z += Q * A * d.y * cf; o.y += A * sf;
        float WA = k * A;
        tx += vec3(-Q * d.x * d.x * WA * sf, d.x * WA * cf, -Q * d.x * d.y * WA * sf);
        tz += vec3(-Q * d.x * d.y * WA * sf, d.y * WA * cf, -Q * d.y * d.y * WA * sf);
        crest += max(sf, 0.0) * WA * Q;
      }
      nrm = normalize(cross(tz, tx)); return o; }
    void main(){ vec2 p = aXZ + vec2(uOff, 0.0) + uOff2; vQ = p; vec3 n; float cr; vec3 g = gerst(p, n, cr);
      vW = vec3(g.x - uOff - uOff2.x, g.y, g.z - uOff2.y); vN = n; vFoam = cr; gl_Position = uVP * vec4(vW, 1.0); }`,
    `#version 300 es
    precision highp float; in vec3 vW, vN; in float vFoam; uniform vec3 uDeep; uniform float uAlpha, uOff, uAmp, uSpeed, uFoamK, uT, uLam; uniform vec4 uShip; uniform vec2 uOff2, uWind; in vec2 vQ;
    uniform vec4 uWk[8]; uniform vec4 uWs[8], uWl[32]; uniform float uWn[8]; uniform int uNW; out vec4 o; // uWl: waterline of each ship, uWn: 1 if she has one
    ${GLSL_COMMON} ${GLSL_SHADOW} ${softNight(GLSL_SEA).replace('clamp(amp, 0.2, 2.4) / 1.2', 'clamp(uLam, 0.2, 2.4) / 1.2')}
    float wl(float u, float B){ if (u > 0.72){ float k = (u - 0.72) / 0.28; return B / 2.0 * (1.0 - pow(k, 1.7)); }
      if (u < 0.18){ float k = u / 0.18; return B / 2.0 * (0.40 + 0.60 * sin(k * 1.5708)); } return B / 2.0; }
    // bow wave and wake of one ship; x along the ship (bow +), z = distance from the centerline
    float wakeFoam(float x, float z, float L, float B, float sp, vec2 q){
      float foam = 0.0;
      if (sp > 0.1){
        float aft = -L * 0.5 - x;
        if (aft > -L * 0.25){
          float wedge = aft * 0.354, edge = exp(-pow((z - wedge) / (2.0 + aft * 0.04), 2.0)) * exp(-aft / (60.0 + sp * 30.0));
          float turb = exp(-pow(z / (B * 0.45 + aft * 0.06), 2.0)) * exp(-aft / (60.0 + sp * 30.0)) * smoothstep(-4.0, 30.0, aft);
          foam += (edge * 0.7 * smoothstep(0.35, 0.8, fbm(q * 0.8)) + turb * smoothstep(0.25, 0.9, 0.3 + 0.6 * fbm(q * 0.5 + uTime * 0.4)) * 0.75) * clamp(sp / 8.0, 0.0, 1.2);
        }
        float u = 0.5 + x / L; if (u > 0.0 && u < 1.02){
          float hw = wl(clamp(u, 0.0, 1.0), B), bw = exp(-pow((z - hw) / (1.2 + sp * 0.12), 2.0)) * smoothstep(0.3, 1.0, u);
          foam += bw * clamp(sp / 6.0, 0.0, 1.5) * (0.5 + 0.7 * fbm(q * 1.4 + uTime));
          float side = exp(-pow((z - hw - (1.0 - u) * 8.0) / 3.0, 2.0)) * smoothstep(0.55, 0.95, u) * exp(-(1.0 - u) * 4.0);
          foam += side * clamp(sp / 9.0, 0.0, 1.0) * fbm(q * 0.9);
        }
      } else {
        float u = 0.5 + x / L; if (u > -0.02 && u < 1.02){ float hw = wl(clamp(u, 0.0, 1.0), B); foam += exp(-pow((z - hw) / 0.8, 2.0)) * 0.25 * fbm(q * 2.0 + uTime * 0.3) * min(1.0, uAmp * 2.0); }
      }
      return foam; }
    void main(){
      vec2 q = vW.xz + vec2(uOff, 0.0) + uOff2;
      #ifdef LOOK2
      float fw = 0.0; vec2 sw = vec2(0.0), s1;
      for (int i = 0; i < 8; i++){ if (i >= uNW || uWs[i].x < 1.0) break; vec2 d = vW.xz - uWk[i].xy, ax = uWk[i].zw, az = vec2(-ax.y, ax.x); float lx = dot(d, ax), lz = dot(d, az);
        if (lx > uWs[i].x * 0.6 + 30.0 || lx < -uWs[i].x * 0.5 - 1400.0 || abs(lz) > 450.0) continue; ${GLSL_SEA.includes('bowOv') ? 'fineBow = floor(uWs[i].w); bowOv = fract(uWs[i].w); wlOn = uWn[i]; for (int j = 0; j < 4; j++) wlT[j] = uWl[i * 4 + j]; ' : GLSL_SEA.includes('fineBow') ? 'fineBow = uWs[i].w; ' : ''}fw += shipWake(lx, lz, uWs[i].x, uWs[i].y, uWs[i].z, q, s1); sw += ax * s1.x + az * s1.y; }
      o = outCol(fogApply(seaColor(vW, vQ, uT, uAmp, uWind, uFoamK, uDeep, shadowAt(vW, vec3(0.0)), fw, sw), vW), uAlpha); return;
      #endif
      vec3 n = normalize(vN);
      // small ripples
      float e = 0.35; vec2 rq = q * 0.9 + vec2(uTime * 0.6, uTime * 0.3);
      float r0 = fbm(rq), rx = fbm(rq + vec2(e, 0.0)), rz = fbm(rq + vec2(0.0, e));
      float dist = length(uCam - vW), rf = clamp(1.0 - dist / 700.0, 0.0, 1.0);
      n = normalize(n + vec3(r0 - rx, 0.0, r0 - rz) * 0.35 * rf);
      vec3 v = normalize(uCam - vW); float sh = shadowAt(vW, vec3(0.0));
      float NV = max(dot(n, v), 0.0), fr = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
      vec3 refl = skyBase(reflect(-v, n)) * 0.8;
      vec3 body = uDeep * (0.35 + 0.65 * sh) * (0.6 + 0.4 * max(uSun.y, 0.0));
      body += uDeep * vec3(0.4, 1.6, 1.3) * clamp(vW.y / max(uAmp, 0.2), 0.0, 1.0) * 0.5 * max(dot(-v, uSun) * 0.5 + 0.5, 0.0);
      vec3 c = mix(body, refl, fr);
      vec3 h = normalize(uSun + v); c += uSunCol * pow(max(dot(n, h), 0.0), 900.0) * 7.0 * sh * (1.0 - uNight * 0.8);
      // foam: wave crests, bow wave and wake
      float foam = smoothstep(0.55, 1.1, vFoam * uFoamK + fbm(q * 0.25) * 0.5) * fbm(q * 1.3 + uTime * 0.2);
      if (uNW == 0) foam += wakeFoam(vW.x, abs(vW.z), uShip.x, uShip.y, uSpeed, q);
      else for (int i = 0; i < 8; i++){ if (i >= uNW) break;
        vec2 d = vW.xz - uWk[i].xy; float lx = dot(d, uWk[i].zw), lz = dot(d, vec2(-uWk[i].w, uWk[i].z));
        if (lx > uWs[i].x * 0.6 + 30.0 || lx < -uWs[i].x * 0.5 - 1400.0 || abs(lz) > 450.0) continue;
        foam += wakeFoam(lx, abs(lz), uWs[i].x, uWs[i].y, uWs[i].z, q); }
      foam = clamp(foam, 0.0, 1.0);
      c = mix(c, vec3(0.85, 0.88, 0.9) * (mix(uGround, uSky, 0.7) * 0.8 + uSunCol * max(uSun.y, 0.0) * 1.6 * sh), foam);
      o = outCol(fogApply(c, vW), uAlpha); }`, ['aXZ']);
  R.progs.rain = R.mk(`#version 300 es
    in vec3 aPos; uniform mat4 uVP; uniform vec4 uSq; out vec3 vW; out float vY;
    void main(){ vY = aPos.y; vW = vec3(uSq.x + aPos.x * uSq.z, aPos.y * uSq.w - 3.0, uSq.y + aPos.z * uSq.z); gl_Position = uVP * vec4(vW, 1.0); }`,
    `#version 300 es
    precision highp float; in vec3 vW; in float vY; uniform vec4 uSq; uniform float uSeed; out vec4 o; ${GLSL_COMMON}
    void main(){ vec2 d = normalize(vW.xz - uCam.xz), m = uCam.xz - uSq.xy; float b = dot(m, d), h = b * b - dot(m, m) + uSq.z * uSq.z; if (h <= 0.0) discard;
      h = sqrt(h); float len = max(0.0, -b + h) - max(0.0, -b - h);
      // seen from outside: thin toward the sides (sd, -1 to 1 across the squall) with a ragged rim, slanting with height
      bool inside = dot(m, m) < uSq.z * uSq.z; float sd = (m.x * d.y - m.y * d.x) / uSq.z, wob = vnoise(vec2(vY * 2.2 + uSeed, sd * 2.0 + uSeed)) - 0.5;
      float body = inside ? 1.0 : 1.0 - smoothstep(0.45, 0.97, abs(sd + wob * 0.3 + (vY - 0.2) * 0.12));
      float shaft = 0.7 + 0.6 * fbm(vec2(sd * 5.0 + vY * 0.7 + uSeed, vY * 0.8 + uTime * 0.03));
      float dens = (1.0 - exp(-len / 380.0 * shaft)) * body, rag = fbm(vec2(sd * 3.0 + uSeed * 1.7, vY * 2.0)), top = 1.0 - smoothstep(0.25, 0.95, vY + (rag - 0.5) * 0.7);
      vec3 c = uFog * mix(0.62, 0.4, smoothstep(0.05, 0.6, vY)); o = outCol(fogApply(c, vW), dens * top); }`, ['aPos']);
  R.progs.smokeB = R.mk(`#version 300 es
    in vec3 aPos; in float aLife; in float aKind; uniform mat4 uVP; uniform float uScale; out vec3 vP3; out float vL, vK, vSeed;
    void main(){ vP3 = aPos; vL = aLife; float ks = fract(aKind); vK = floor(aKind + 0.01); vSeed = ks > 0.02 ? (ks - 0.04) * 1.12 : fract(aPos.x * 0.37 + aPos.z * 0.11); vec4 c = uVP * vec4(aPos, 1.0); gl_Position = c;
      float sz = vK < 0.5 ? (2.5 + aLife * 11.0) : vK < 1.5 ? (1.0 + aLife * 6.0) : vK < 2.5 ? (0.5 + aLife * 2.5) : vK < 3.5 ? (3.0 + aLife * 14.0)
        : vK < 4.5 ? (2.5 + aLife * 6.0) : vK < 5.5 ? (5.0 + aLife * 26.0) : (16.0 + aLife * 70.0);
      #ifdef LOOK2
      sz *= vK < 0.5 ? 1.4 : vK > 1.5 && vK < 2.5 ? 2.2 : 1.1;
      #endif
      gl_PointSize = clamp(uScale * sz / c.w, aKind > 3.5 ? 1.5 : 1.0, 512.0); }`,
    `#version 300 es
    precision highp float; in vec3 vP3; in float vL, vK, vSeed; uniform vec3 uSmoke; uniform float uDens; out vec4 o; ${GLSL_COMMON}
    void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard;
      float n = vnoise(gl_PointCoord * 4.0 + vSeed * 31.0 + vL * 2.0);
      float a = (1.0 - r * 4.0) * (0.45 + 0.6 * n) * (1.0 - vL) * smoothstep(0.0, 0.1, vL);
      #ifdef LOOK2 // ragged billows; spray breaks up into droplets
      { float an = vSeed * 6.283 + vL * 0.8, R1 = sqrt(r) * 2.0; vec2 p = mat2(cos(an), sin(an), -sin(an), cos(an)) * d * 2.0; bool wet = vK > 1.5 && vK < 2.5;
        n = fbm(p * (wet ? 7.0 : 1.7) + vSeed * 57.0 + vL * 0.7); float bd = 1.0 - smoothstep(0.35, 0.98, R1 + (n - 0.47) * 1.3);
        a = wet ? bd * mix(0.35, 1.0, smoothstep(0.35, 0.75, n)) * (1.0 - vL) * 0.55 : bd * (1.0 - vL) * (1.0 - vL * 0.4) * smoothstep(0.0, 0.05, vL) * (vK < 0.5 ? 0.5 : 0.9); d.y = (d.y + (0.47 - n) * 0.55);  a *= 1.0 - smoothstep(0.9, 1.0, R1); }
      #endif
      vec3 base = vK < 0.5 ? uSmoke : vK < 1.5 ? vec3(0.92) : vK < 2.5 ? vec3(0.9, 0.93, 0.95) : vK < 3.5 ? vec3(0.55, 0.5, 0.42) : vK < 4.5 ? vec3(0.93, 0.95, 0.97) : vK < 5.5 ? vec3(0.07) : vec3(0.24, 0.21, 0.19);
      float dens = vK < 0.5 ? uDens : vK < 1.5 ? 0.35 : vK < 2.5 ? 0.6 : vK < 3.5 ? 0.6 : vK < 4.5 ? 0.8 : vK < 5.5 ? 0.75 : 0.7;
      vec3 lin = pow(base, vec3(2.2));
      vec3 lit = lin * (mix(uGround, uSky, 0.7) + uSunCol * (0.6 + 0.6 * (1.0 - d.y * 2.0)) * max(uSun.y, 0.15) * 1.4);
      if (vK > 3.5 && vK < 4.5) lit *= mix(1.0, 0.3, uNight);
      #ifdef LOOK2
      lit += lin * (beamOn(vP3, vec3(0.0, 1.0, 0.0)) * 5.0 + flashOn(vP3, vec3(0.0, 1.0, 0.0)) * 0.35 * (0.25 + 1.5 * n));
      lit = mix(lit, vec3(dot(lit, vec3(0.333))), 0.65) * (1.0 - 0.6 * uNight);
      #endif
      o = vec4(lit * uOutScale, a * dens); }`, ['aPos','aLife','aKind']);
  }
}
// Ocean grid, dense near the middle; the battle uses a much larger one
function waterMesh(N, S, ex){
  const gl = R.gl, pts = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++){ const t = k => { const x = k / N * 2 - 1; return Math.sign(x) * Math.pow(Math.abs(x), ex) * S / 2; }; pts.push(t(i), t(j)); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++){ const a = i * (N + 1) + j; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const wv = gl.createVertexArray(); gl.bindVertexArray(wv);
  const wb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {vao:wv, count:idx.length, bufs:[wb, ib]};
}
// ---------- Battle: interface ----------
const bIcon = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const BI = {pause:bIcon('<path d="M9 5v14M15 5v14"/>'), port:bIcon('<path d="m15 18-6-6 6-6"/>'), stbd:bIcon('<path d="m9 18 6-6-6-6"/>'), x:bIcon('<path d="M18 6 6 18M6 6l12 12"/>')};
// gray while whole, amber when hurt, red when nearly done
const wear3 = v => v < 0.35 ? 'bad' : v < 0.75 ? 'hurt' : '';
// ships that fight on approximate figures, said so that nobody takes it for the drawing
const approxText = l => { const own = l.filter(x => x.d.small && SMALL[x.d.small] && SMALL[x.d.small].model), n = l.length - own.length, dd = l.every(x => own.includes(x) || clsSmall(x) === 3);
  return own.map(x => ` ${x.name} is drawn from her own measured model but fights on approximate figures.`).join('') + (n ? ` ${n === 1 ? 'One' : n} ${dd ? 'destroyer' : 'ship'}${n === 1 ? ' is a simple shape' : 's are simple shapes'} with approximate figures.` : ''); };
const clsSmall = x => x.d.small && SMALL[x.d.small] ? SMALL[x.d.small].cls : 0;
const AIR0 = {air:0, airType:'swordfish', airN:9, airT:3, airBrg:45, airSkill:'regular', cloud:0, airOnly:false};
const BSETUP = () => { if (!BT.setup){ BT.setup = freshRefs(LS.get('bsd.battleSetup', null)) || newSetup(); BT.setup.custom.wind ??= 225; BT.setup.custom.rain ??= 0; BT.setup.custom.change ??= 0; BT.setup.custom.windKn ??= -1; BT.setup.sys.weather ??= 'standard'; BT.setup.sys.raids ??= 'on'; const c = BT.setup.custom; for (const k in AIR0) c[k] ??= AIR0[k]; } return BT.setup; }; // setups saved before the weather rules lack these
const newSetup = () => ({mode:'scenario', scen:'jutland', side:'A', preset:'standard', sys:Object.assign({}, LEVELS.standard), seed:0,
  custom:{A:['cur'], B:['tpl:bayern:1916'], range:16, bearing:0, courseA:90, courseB:90, speedA:18, speedB:18, sea:1, wind:225, windKn:-1, rain:0, change:0, vis:22, light:'noon', trainA:'regular', trainB:'regular'}});
const windText = v => `${compass(v)} · ${v}°`;
const visText = c => c.light === 'night' || c.light === 'dusk' ? `${c.vis} km by day, ${(lightVis(c.vis * 1000, c.light) / 1000).toFixed(1)} km ${c.light === 'night' ? 'at night' : 'at dusk'}` : c.vis + ' km';
const sightNote = c => c.range * 1000 > lightVis(c.vis * 1000, c.light) ? 'The enemy starts beyond this distance. Both sides begin with a report of where the other is.' : '';
const freshRefs = st => { if (st && st.custom) for (const k of ['A', 'B']) if (Array.isArray(st.custom[k])) st.custom[k] = st.custom[k].map(r => PROV_DONE[r] || r); return st; };
function shipOptions(){
  const g = [];
  g.push(['Current design', [['cur', `${ST.d.meta.name} · ${ST.d.year} (the design open now)`]]]);
  if (ST.timeline.length) g.push(['This design\'s timeline', ST.timeline.map((t, i) => ['tl:' + i, `${t.d.meta.name} · ${t.label}`])]);
  g.push(['Historical templates', TEMPLATES.flatMap(T => T.snaps.map(s => ['tpl:' + T.id + ':' + s.s, `${T.name} · ${s.label}`]))]);
  const saved = LS.get('bsd.saved', []); if (saved.length) g.push(['Saved designs', saved.map((sv, i) => ['saved:' + i, `${sv.name} · ${sv.year}`])]);
  if (Object.keys(PROV).length) g.push(['Scenario ships (provisional, not yet sourced)', Object.keys(PROV).map(k => ['prov:' + k, PROV[k]().meta.name + ' · ' + PROV[k]().year])]);
  g.push(['Gunnery practice (never fires, cannot sink)', [['target:raft', 'Target raft towed by a tug, scored as USS Texas'], ['target:hulk', 'Target hulk, armored like Kongō in 1913']]]);
  g.push(['Cruisers and destroyers (approximate figures)', Object.keys(SMALL).map(k => ['small:' + k, SMALL[k].label])]);
  return g;
}
// stand-ins since replaced by finished ships; old battle set-ups may still name them
const PROV_DONE = {'prov:hood':'tpl:hood:1941', 'prov:pow':'tpl:pow:1941', 'prov:bismarck':'tpl:bismarck:1941', 'prov:washington':'tpl:washington:1942', 'prov:southDakota':'tpl:southdakota:1942', 'prov:lion':'tpl:lion:1916', 'prov:derfflinger':'tpl:derfflinger:1916', 'prov:queenMary':'tpl:queenmary:1916', 'prov:tiger':'tpl:tiger:1916', 'prov:indefatigable':'tpl:indefatigable:1916', 'prov:seydlitz':'tpl:seydlitz:1916', 'prov:moltke':'tpl:moltke:1916', 'prov:vonDerTann':'tpl:vondertann:1916', 'prov:westVirginia':'tpl:westvirginia:1944', 'prov:maryland':'tpl:maryland:1944', 'prov:mississippi':'tpl:mississippi:1944', 'prov:tennessee':'tpl:tennessee:1944', 'prov:pennsylvania':'tpl:pennsylvania:1944', 'prov:yamashiro':'tpl:yamashiro:1944'};
function resolveShip(ref){
  ref = PROV_DONE[ref] || ref;
  const [k, a, b] = ref.split(':');
  if (k === 'cur') return clone(ST.d);
  if (k === 'tl' && ST.timeline[+a]) return clone(ST.timeline[+a].d);
  if (k === 'tpl'){ const T = TEMPLATES.find(t => t.id === a); if (T) return T.make(b); }
  if (k === 'saved'){ const sv = LS.get('bsd.saved', [])[+a]; if (sv) return clone(sv.state.d); }
  if (k === 'prov' && PROV[a]) return PROV[a]();
  if (k === 'small' && SMALL[a]) return smallShip(a);
  if (k === 'target') return targetShip(a);
  return TEMPLATES[0].make('1914');
}
const refLabel = ref => { for (const [, list] of shipOptions()) for (const [v, l] of list) if (v === ref) return l; return ref; };
const optHTML = cur => shipOptions().map(([g, list]) => `<optgroup label="${esc(g)}">${list.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</optgroup>`).join('');

// ---- entering and leaving battle mode ----
function enterBattle(){
  BT.active = true; BT.ui = 'setup'; document.body.classList.add('battle');
  $('#battleBtn').textContent = 'Back to designer'; $('#battleBtn').classList.remove('pri'); $('#battleBtn').setAttribute('aria-pressed', 'true');
  $('#drawer').classList.remove('open'); $('#tView').setAttribute('aria-pressed', 'false'); renderBattlePanel(true);
}
// back to the designer's own view of the open ship
function endView(){ freeMouse(); HX.held.clear(); document.body.classList.remove('bbridge', 'bglass', 'bfull', 'bmap', 'bhide', 'hxmore'); delete document.body.dataset.bwin; BT.win = ''; $('#bhx').innerHTML = ''; BT.glassKey = ''; SND.stop(); const had = !!BT.S; BT.S = null; BT.replay = null; BT.ui = 'setup'; BT.alertOn = false; $('#bAlert').hidden = true;
  BT.plotBig = false; $('#bplotBig').style.display = 'none'; $('[data-bcam="plot"]').setAttribute('aria-pressed', 'false'); CAM.maxDist = 1100; CAM.push = 0;
  if (had){ CAM.dist = Math.min(CAM.dist, 1100); camPreset('overview'); Object.assign(CAM, CAM.goal, {goal:null}); } }
function leaveBattle(){
  endView(); BT.active = false; freeModels(); BT.parts = []; BT.flashes = []; GFX.clear();
  document.body.classList.remove('battle', 'bsetup'); $('#battleBtn').textContent = 'Battle'; $('#battleBtn').classList.add('pri'); $('#battleBtn').setAttribute('aria-pressed', 'false');
  $('#blabels').innerHTML = ''; $('#bhud').innerHTML = ''; $('#bBoard').innerHTML = ''; $('#bAlert').hidden = true; BT.alertOn = false;
  renderAll();
}
function setsFromSetup(st){ return Object.assign({preset:st.preset}, st.preset === 'custom' ? st.sys : LEVELS[st.preset]); }
function startBattle(sc, set, seed, rec){
  GFX.clear();
  freeModels(); Object.assign(BT, {look:newLook(), knownT:{}, eyeRel:null, parts:[], flashes:[], prev:{}, recoil:{}, acc:0, shellCam:null, plotSplash:[], plotC:null, scope:'ship', plotZoom:1, lastOrdersKey:'', aarDone:false, alertN:0, alertOn:false, airN:0, airOn:false, falls:[], aaTr:[], torpPause:LS.get('bsd.torpPause', true) !== false});
  BT.S = makeBattle(sc, rec ? recordSet(rec) : Object.assign({}, set, {rules:RULES, sight:true}), seed);
  BT.replay = rec ? {orders:rec.orders, k:0} : null;
  BT.paused = false; BT.speed = 2; BT.ui = 'run'; SND.start(BT.S);
  const you = (SCENARIOS.find(q => q.id === sc.id) || {}).you, mates = BT.S.ships.filter(u => u.side === BT.S.player), own = mates.find(u => u.name === you) || mates[0];
  BT.sel = own ? own.id : 0; BT.cam = 'follow';
  Object.assign(CAM, {yaw:2.2, pitch:0.18, dist:own ? own.L * 1.6 : 350, goal:null, push:0, maxDist:40000});
  BT.tar = null; BT.miniE = 0; BT.camH = null; HX.manId = -1; HX.shotT = 0; HX.view = null; renderBattlePanel(true); if (FULL() && own) behind(own);
}
function startFromSetup(){
  const st = BSETUP(); LS.set('bsd.battleSetup', st);
  const seed = st.seed ? st.seed >>> 0 : (Math.random() * 4294967296) >>> 0;
  let sc;
  if (st.mode === 'scenario') sc = scenarioSpec(st.scen, st.side);
  else { const c = st.custom; sc = customSpec({A:c.A.map(resolveShip), B:c.B.map(resolveShip), range:c.range * 1000, bearing:c.bearing, courseA:c.courseA, courseB:c.courseB, speedA:c.speedA, speedB:c.speedB, sea:c.sea, wind:c.wind, windV:c.windKn < 0 ? undefined : c.windKn * KN, rain:c.rain, change:c.change, vis:c.vis * 1000, light:c.light, mainOnly:!!c.mainOnly, cloud:+c.cloud || 0, air:+c.air ? {side:+c.air === 1 ? 'B' : 'A', type:c.airType, n:c.airN, t:c.airT * 60, brg:c.airBrg, skill:c.airSkill, airOnly:!!c.airOnly} : null, training:{A:c.trainA, B:c.trainB}}); }
  const q = st.mode === 'scenario' && SCENARIOS.find(x => x.id === st.scen); if (q && q.open) return storyCards(q, () => startBattle(sc, setsFromSetup(st), seed));
  startBattle(sc, setsFromSetup(st), seed);
}

// ---- panel ----
function titleBar(){
  const S = BT.S, u = S.ships[BT.sel], when = `${S.sc.name}${S.sc.date ? ' · ' + S.sc.date : ''}`, a = BT.ui === 'aar' || !u ? [S.sc.name, S.sc.date || ''] : [u.name, `${u.target ? '' : u.cls + ' · '}${when}`];
  const [b, t] = $('#bname').children; if (b.textContent !== a[0]) b.textContent = a[0]; if (t.textContent !== a[1]) t.textContent = a[1];
}
// the fleets stand under the sea on a wide screen, and in the panel under the orders on a narrow one
function fleetBoard(){
  const wide = matchMedia('(min-width:1024px)').matches && !FULL(), on = wide ? $('#bBoard') : $('#bFleetIn'), off = wide ? $('#bFleetIn') : $('#bBoard'), h = fleetHTML();
  if (off && off.innerHTML){ off.innerHTML = ''; off.dataset.h = ''; } if (!on || BT.fleetKey === h && on.innerHTML) return;
  const f = on.contains(document.activeElement) ? document.activeElement.dataset.bsel : null; BT.fleetKey = h; on.innerHTML = h; if (f) { const b = on.querySelector(`[data-bsel="${f}"]`); if (b) b.focus({preventScroll:true}); }
}
function renderBattlePanel(full){
  const tb = $('#bbody');
  document.body.classList.toggle('bsetup', BT.ui === 'setup'); document.body.classList.toggle('bshore', !!(BT.S && BT.S.fort));
  { const c = document.body.classList, on = BT.ui === 'run' && !c.contains('gunl') && !c.contains('lessonon'), was = c.contains('bfull'); c.toggle('bfull', on); if (on && (full || !was)){ hxWin(''); c.remove('bhide'); hxBuild(); } if (!on){ c.remove('bmap', 'bhide'); delete document.body.dataset.bwin; BT.win = ''; $('#bhx').innerHTML = ''; } }
  if (BT.ui === 'setup'){ $('#blabels').innerHTML = ''; }
  if (full) tb.scrollTop = 0;
  if (BT.ui === 'setup'){ tb.innerHTML = setupHTML(); return; }
  if (BT.ui === 'aar'){ titleBar(); tb.innerHTML = aarHTML(); return; }
  if (full || !$('#bplot')){
    tb.innerHTML = `<div class="bwh"><span id="bwT"></span><button class="btn icon" data-hx="close" aria-label="Close">${BI.x}</button></div><div class="bw" data-w="top"><div class="btop"><b id="bClock" class="big"></b>
      <div class="seg bspeed" role="group" aria-label="Time compression">${[[0, BI.pause], [1, '1×'], [2, '2×'], [5, '5×'], [10, '10×'], [30, '30×']].map(([v, l]) => `<button data-bspeed="${v}" aria-label="${v ? v + ' times speed' : 'Pause'}">${l}</button>`).join('')}</div></div><div class="note" id="bTitle"></div>
      <div class="plotwrap"><canvas id="bplot" aria-label="Tactical plot. Click a ship of yours to select it, an enemy to make it the target."></canvas>
      <div class="plotbtn"><button class="chip" data-pz="1.4" aria-label="Zoom in">+</button><button class="chip" data-pz="0.7" aria-label="Zoom out">−</button><button class="chip" data-pz="0" aria-label="Fit all">Fit</button></div></div></div>
      <div class="bw" data-w="orders"><div id="bOrders"></div><div id="bMsg" class="note" role="status"></div></div><div class="bw" data-w="fleet"><div id="bFleetIn"></div></div><div class="bw" data-w="ship"><div id="bSel"></div></div>
      <div class="bw" data-w="log"><h3>Log</h3><div id="bLog" class="blog" aria-live="polite"></div></div><div class="bw" data-w="keys"><div id="bKeys"></div></div>
      <div class="bw" data-w="menu">${ficTag(storyOf(BT.S))}<div class="note bwx" id="bMenuT"></div><div class="bwx"><button class="btn" data-hx="pause">Pause or go on</button><button class="btn" data-hx="keys">Keys</button>${document.fullscreenEnabled ? '<button class="btn" data-hx="screen">Full screen on or off</button>' : ''}</div>
      ${window.BSD_SOUND ? '<h3>Sound and alerts</h3>' : ''}${soundHTML()}${smallHTML()}
      ${(BT.S.set.torpedoes !== 'off' && BT.S.ships.some(u => u.torp) || BT.S.flights) && !BT.replay ? torpPauseHTML() : ''}
      <div class="row" style="margin-top:16px"><button class="btn sm" id="bEnd">End battle</button><button class="btn sm" id="bSetup">New battle</button><button class="btn sm bwx" style="margin:0" data-hx="leave">Back to designer</button></div></div>`;
    BT.lastOrdersKey = '';
  }
  updateBattlePanel(true);
}
const torpPauseHTML = () => `<label class="chk"><input type="checkbox" id="bTP" ${LS.get('bsd.torpPause', true) !== false ? 'checked' : ''}> Pause when torpedoes or aircraft are reported</label>`;
const airAlone = c => +c.air === 1 && !!c.airOnly;
function airSetupHTML(c, sl){
  const pick = (k, l, o, str) => `<div class="f"><label for="bc_${k}">${l}</label><select id="bc_${k}" data-bc="${k}" ${str ? 'data-t="str"' : ''}>${o.map(([v, t]) => `<option value="${v}" ${String(c[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
  let h = '<h3>Air attack</h3>' + pick('air', 'Planes attack', [[0, 'Nobody'], [1, 'Your ships'], [2, 'The enemy']]); if (!+c.air) return h;
  h += pick('airType', 'Planes', Object.keys(AIRCRAFT).map(k => [k, AIRCRAFT[k].full]), true) + sl('airN', 'Number of planes', 1, 60, 1, v => v) + sl('airT', 'They arrive after', 0, 60, 1, v => v + ' min') + sl('airBrg', 'They come from', 0, 345, 15, windText) + pick('airSkill', 'Crews', TRAINING.map(t => [t.v, t.label]), true)
    + pick('cloud', 'Cloud base', [[0, 'Clear sky'], [1200, '1,200 m'], [500, '500 m'], [200, '200 m']]) + '<div class="note">Planes above the cloud are seen only by radar. Dive bombers need a cloud base of 900 m or more, level bombers 700 m. From six planes on, trained crews attack from both bows at once.</div>';
  return h + (+c.air === 1 ? `<label class="chk"><input type="checkbox" id="bAirOnly" ${c.airOnly ? 'checked' : ''}> Aircraft only: no enemy ships</label>` : '');
}
function setupHTML(){
  const st = BSETUP(), c = st.custom;
  let h = `<h2>Battle</h2><div class="note">Fight any design, any point in a refit timeline or a historical scenario. Battles run on a fixed time step from a seed, so they can be replayed exactly.</div>`;
  h += `<div class="seg" role="group" style="margin-top:12px"><button data-bmode="scenario" aria-pressed="${st.mode === 'scenario'}">Historical scenario</button><button data-bmode="custom" aria-pressed="${st.mode === 'custom'}">Custom battle</button></div>`;
  if (st.mode === 'scenario'){
    h += SCENARIOS.map(S0 => { const sp = scenarioSpec(S0.id, 'A'), cnt = s => sp.sides[s].ships.length, prov = [...sp.sides.A.ships, ...sp.sides.B.ships].filter(x => x.provisional);
      return `<div class="card ${st.scen === S0.id ? 'cur' : ''}"><div class="t">${esc(S0.name)}</div>${ficTag(S0)}<div class="note">${esc(S0.date)} · ${S0.start} · ${S0.light === 'night' ? 'night' : 'daylight'} · ${SEA_NAME[S0.sea].toLowerCase()} sea · wind ${windStr(S0.wind, S0.windV)} · ${S0.air ? `${S0.air} against ${esc([...sp.sides.A.ships, ...sp.sides.B.ships].map(x => x.name).join(', '))}` : S0.coast ? `${cnt('A')} ships against ${esc(S0.sides.B.name)}` : `${cnt('A')} ${esc(S0.sides.A.name)} against ${cnt('B')} ${esc(S0.sides.B.name)}`}</div>
      <p>${esc(S0.blurb)}</p><div class="note">${esc(S0.omitted)}${S0.coast ? ` Coast: ${esc(MAPS[S0.coast].credit)}; far coast from GSHHG.` : approxText(prov)}</div>
      <div class="bside"><span>Command</span><div class="seg" role="group" aria-label="Side to command">${(S0.play || ['A', 'B']).map(k => `<button data-bscen="${S0.id}" data-bside="${k}" aria-pressed="${st.scen === S0.id && st.side === k}">${esc(S0.sides[k].name)}</button>`).join('')}</div></div></div>`; }).join('');
  } else {
    const list = side => c[side].map((r, i) => `<div class="snap"><select data-bref="${side}:${i}" aria-label="Ship ${i + 1}">${optHTML(r)}</select><button class="btn icon" data-brm="${side}:${i}" aria-label="Remove ship ${i + 1}" ${c[side].length < 2 ? 'disabled' : ''}>${BI.x}</button></div>`).join('')
      + `<button class="btn sm" data-badd="${side}" ${c[side].length >= 8 ? 'disabled' : ''}>Add ship</button>`;
    const sl = (k, label, min, max, step, fmtv) => `<div class="f"><label for="bc_${k}">${label}<output>${fmtv(c[k])}</output></label><input type="range" id="bc_${k}" data-bc="${k}" min="${min}" max="${max}" step="${step}" value="${c[k]}"></div>`;
    const trSel = side => `<select data-bc="train${side}" data-t="str">${TRAINING.map(t => `<option value="${t.v}" ${c['train' + side] === t.v ? 'selected' : ''}>${t.label}</option>`).join('')}</select>`;
    h += `<div class="row" style="margin-top:12px"><button class="btn sm" id="bPractice">Set up gunnery practice</button><span class="note">Your open design against a towed raft at 10 km, main guns only, with the wind carrying her smoke clear.</span></div>`;
    h += `<h3>Your ships</h3>${list('A')}<div class="f"><label>Crew training ${trSel('A')}</label></div>`;
    h += airSetupHTML(c, sl);
    if (!airAlone(c)) h += `<h3>Enemy ships</h3>${list('B')}<div class="f"><label>Crew training ${trSel('B')}</label></div>`;
    h += `<h3>Starting position</h3>` + sl('range', 'Range', 4, 30, 0.5, v => v + ' km') + sl('bearing', 'Enemy bearing', 0, 355, 5, v => v + '° true')
      + sl('courseA', 'Your course', 0, 355, 5, v => v + '°') + sl('speedA', 'Your speed', 0, 32, 1, v => v + ' kn') + sl('courseB', 'Enemy course', 0, 355, 5, v => v + '°') + sl('speedB', 'Enemy speed', 0, 32, 1, v => v + ' kn');
    h += `<h3>Conditions</h3>` + sl('vis', 'Visibility', 3, 35, 1, () => visText(c)) + `<div class="note" id="bcSight" aria-live="polite">${sightNote(c)}</div>`
      + `<div class="f"><label for="bc_light">Time of day</label><select id="bc_light" data-bc="light" data-t="str">${[['morning', 'Morning'], ['noon', 'Day'], ['overcast', 'Overcast'], ['dusk', 'Dusk'], ['night', 'Night']].map(([v, l]) => `<option value="${v}" ${c.light === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`
      + `<div class="f"><label for="bc_sea">Sea state</label><select id="bc_sea" data-bc="sea">${SEA_NAME.map((l, i) => `<option value="${i}" ${+c.sea === i ? 'selected' : ''}>${l} · wind ${Math.round(WIND_MS[i] / KN)} kn</option>`).join('')}</select></div>`
      + sl('wind', 'Wind from', 0, 345, 15, windText)
      + `<div class="f"><label for="bc_windKn">Wind strength</label><select id="bc_windKn" data-bc="windKn">${[[-1, 'Match the sea state'], [2, 'Calm, 2 kn'], [6, 'Light, 6 kn'], [12, 'Moderate, 12 kn'], [20, 'Fresh, 20 kn'], [30, 'Near gale, 30 kn'], [40, 'Gale, 40 kn']].map(([v, l]) => `<option value="${v}" ${+c.windKn === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`
      + `<div class="f"><label for="bc_rain">Rain squalls</label><select id="bc_rain" data-bc="rain">${RAIN_NAME.map((l, i) => `<option value="${i}" ${+c.rain === i ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="note">Squalls drift with the wind and hide ships. Radar sees through them at slightly shorter range.</div></div>`
      + `<div class="f"><label for="bc_change">Weather during the battle</label><select id="bc_change" data-bc="change">${['Stays the same', 'Changes'].map((l, i) => `<option value="${i}" ${+c.change === i ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="note">With Changes, visibility, wind and sea shift slowly from the settings above, and a battle that starts at dusk is dark in about an hour. The log reports each change.</div></div>`
      + `<label class="chk"><input type="checkbox" id="bMain" ${c.mainOnly ? 'checked' : ''}> Main guns only: secondary guns on both sides stay silent</label>`;
  }
  h += `<h3>Rules</h3><div class="seg" role="group">${['simple', 'standard', 'full', 'custom'].map(p => `<button data-bpreset="${p}" aria-pressed="${st.preset === p}">${p === 'custom' ? 'Custom' : LEVELS[p].label}</button>`).join('')}</div>`;
  const sys = st.preset === 'custom' ? st.sys : LEVELS[st.preset];
  h += `<table style="margin-top:8px"><tbody>${SYS.map(([k, label, opts]) => `<tr><td>${label}</td><td>${st.preset === 'custom' ? `<select data-bsys="${k}" aria-label="${label}">${opts.map(([v, l]) => `<option value="${v}" ${sys[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : esc((opts.find(o => o[0] === sys[k]) || ['', sys[k]])[1])}</td></tr>`).join('')}</tbody></table>`;
  if (sys.torpedoes !== 'off') h += torpPauseHTML();
  h += `<div class="f"><label for="bQual">Graphics</label><select id="bQual">${[['low', 'Low'], ['phone', 'Phone'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']].map(([v, l]) => `<option value="${v}" ${ST.view.quality === v ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="note">Use Low if a large battle runs slowly.</div></div>`;
  h += `<div class="f"><label for="bSeed">Seed <span class="note" style="margin:0">0 = random each time</span></label><input type="number" id="bSeed" value="${st.seed || 0}" min="0"></div>`;
  h += `<h3>Replays</h3><div class="note">Paste a replay to watch it again.</div><textarea id="bRepIn" rows="3" spellcheck="false"></textarea><div class="row" style="margin-top:8px"><button class="btn sm" id="bRepLoad">Watch pasted replay</button><span class="note" id="bRepMsg"></span></div>`;
  const S1 = SCENARIOS.find(x => x.id === st.scen) || SCENARIOS[0], ships = n => n === 1 ? '1 ship' : n + ' ships';
  h += `<div class="bgo"><span>${st.mode === 'scenario' ? `${esc(S1.name)}, ${esc(S1.sides[st.side].name)}` : airAlone(c) ? `Air attack, ${many(c.airN, 'plane')} against ${ships(c.A.length)}` : `Custom battle, ${ships(c.A.length)} against ${c.B.length}`}</span><button class="btn pri" id="bStart">Start battle</button></div>`;
  return h;
}
function fleetHTML(){
  const S = BT.S, own = S.ships.filter(u => u.side === S.player), foes = S.ships.filter(u => u.side !== S.player && (knowsAny(S, u) || u.sunk || u.sinking));
  const row = u => { const st = u.sunk ? 'sunk' : u.sinking ? 'sinking' : u.dmg.out ? u.fort ? 'silenced' : 'wreck' : u.brokeOff ? 'breaking off' : u.dmg.fires.length ? 'on fire' : '', v = clamp(1 - shipState(u), 0, 1);
    return `<button class="fleet ${u.sunk || u.sinking ? 'lost' : ''} ${u.id === BT.sel ? 'cur' : ''}" data-bsel="${u.id}" aria-pressed="${u.id === BT.sel}"><span>${esc(shortName(u.name))}</span><small>${st}</small><span class="dbar ${wear3(v)}" title="${Math.round(v * 100)}% sound"><i style="width:${Math.round(v * 100)}%"></i></span></button>`; };
  const nm = k => esc(S.sc.sides[k].name), foe = S.player === 'A' ? 'B' : 'A';
  return `<div class="fleets" id="bFleet"><div><h4>${nm(S.player)}${own.length > 1 ? '<small class="keyhint">[ and ] change ship</small>' : ''}</h4><div class="fleetlist">${own.map(row).join('')}</div></div><div class="foes"><h4>${nm(foe)}<small>as seen</small></h4>${foes.length ? `<div class="fleetlist">${foes.map(row).join('')}</div>` : S.sc.airOnly ? `<div class="note">${S.raids.map(q => `${esc(many(q.sent, q.T.label))}, ${q.down} shot down`).join('<br>')}</div>` : '<div class="note">Not in sight yet.</div>'}</div></div>`;
}
// what the sea is costing a ship, in words
function seaText(u){
  const W = u.wx, a = Math.abs(W.rel), q = u.fcm.q, base = Math.hypot(0.01 + 0.06 * Math.pow(1 - q, 1.5), gunDisp(u)), out = [a < 30 ? 'heading into it' : a < 70 ? 'on the bow' : a <= 110 ? 'on the beam' : a <= 150 ? 'on the quarter' : 'running before it'];
  out.push(`top speed down ${(u.vmax0 * W.loss / KN).toFixed(1)} kn`, `shots spread ${Math.round((Math.hypot(base, W.err) / base - 1) * 100)}% wider`);
  if (W.wet > 0.05 && u.turrets.some(t => t.arc === 'fwd' && !t.sf && t.ok !== 'out')) out.push(`forward turret wet, loading takes ${Math.round(W.wet * 100)}% longer`);
  if (u.secGuns && u.SEC.kind === 'casemate' && W.wx < 1){ const p = Math.round(casemates(W, -1) * 100), s = Math.round(casemates(W, 1) * 100); out.push(p === s ? `${p}% of casemates usable` : `casemates usable: ${p}% to port, ${s}% to starboard`); }
  return out.join(', ');
}
function selHTML(){
  const S = BT.S, u = S.ships[BT.sel]; if (!u) return '';
  if (u.fort) return fortHTML(S, u);
  if (u.target) return `<div class="bsel"><h3>${esc(u.name)}</h3><div class="note">${esc(u.d.meta.cls)}</div><table><tbody><tr><td>Course / speed</td><td class="n">${Math.round(u.hdg)}° · ${(u.v / KN).toFixed(1)} kn</td></tr><tr><td>Hits</td><td class="n">${u.st.recv}</td></tr></tbody></table></div>`;
  const D = u.dmg, own = u.side === S.player, T = S.ships[u.fcm.tgt];
  const bar = (v, cls) => `<span class="mbar ${cls || wear3(v)}"><i style="width:${Math.round(clamp(v, 0, 1) * 100)}%"></i></span>`;
  let h = `<div class="bsel"><h3>Condition: ${esc(shortName(u.name))}</h3><div class="note">${esc(u.cls)} · ${u.d.year}${u.provisional ? ' · approximate figures' : ''}${own ? '' : ' · as seen from our ships'}</div>`;
  if (!own && !knowsAny(S, u) && !u.sunk){ return h + `<div class="note">Not in sight.</div></div>`; }
  h += `<table><tbody>`;
  h += `<tr><td>Course / speed</td><td class="n" style="white-space:normal">${Math.round(u.hdg)}° · ${(u.v / KN).toFixed(1)} kn${own ? ` (ordered ${Math.round(u.ordC)}° · ${Math.round(u.ordV)} kn, max ${(u.vmax / KN).toFixed(1)})` : ''}</td></tr>`;
  if (own && T && alive(T) && knows(u, T) && Math.abs(skyBehind(S, u, T) - 1) > 0.05){ const g = skyBehind(S, u, T) - 1; h += `<tr><td>Light</td><td class="n" style="white-space:normal">${esc(shortName(T.name))} is ${glowAmt(S) < 0 ? g < 0 ? 'in the glare of the sun' : 'lit by the sun' : g > 0 ? 'outlined against the afterglow' : 'against the dark side of the sky'}, seen ${Math.round(Math.abs(g) * 100)}% ${g > 0 ? 'farther' : 'less far'}</td></tr>`; }
  if (own && inRain(S, u)) h += `<tr><td>Rain</td><td class="n" style="white-space:normal">inside a squall, sees about ${(RAIN_SEE / 1000).toFixed(1)} km</td></tr>`;
  if (own && u.haze > 0.08) h += `<tr><td>Own smoke</td><td class="n" style="white-space:normal">${u.haze > 0.45 ? 'thick' : u.haze > 0.2 ? 'drifting' : 'thin'} toward the target, spoiling the aim</td></tr>`;
  if (own && windOn(S) && S.set.weather === 'full' && u.fcm.windC !== undefined && u.fcm.tgt >= 0) h += `<tr><td>Wind allowed for</td><td class="n">${bar(u.fcm.windC, 'n')} ${Math.round(u.fcm.windC * 100)}%</td></tr>`;
  if (own && u.wx) h += `<tr><td>Sea</td><td class="n" style="white-space:normal">${seaText(u)}</td></tr>`;
  if (own){
    h += `<tr><td>Main battery</td><td class="n">${T && alive(T) ? esc(shortName(T.name)) + ' · ' + (distOf(u, T) / 1000).toFixed(1) + ' km' + (distOf(u, T) > u.tab.max ? ' · out of range' : '') : 'no target'}</td></tr>`;
    { const nt = S.ships[u.fcm.tgt], k = nt && u.seen[nt.id]; if (nt && alive(nt) && rainHides(S, u, nt) && (!k || !nightAim(S, u, nt, distOf(u, nt)))) h += `<tr><td>Main guns</td><td class="n" style="white-space:normal">Silent: ${esc(shortName(nt.name))} is hidden by rain</td></tr>`; else if (S.night && nt && alive(nt) && !nightAim(S, u, nt, distOf(u, nt))) h += `<tr><td>Main guns</td><td class="n" style="white-space:normal">Silent: ${esc(shortName(nt.name))} is out of sight${u.radarBlind ? ` and beyond radar aim (${(u.radarBlind / 1000).toFixed(0)} km)` : ', and no radar can aim the guns'}</td></tr>`; }
    if (S.set.rules >= 4 && T && alive(T)){ const f = atRange(u.tab, T.fort ? upRange(u.tab, distOf(u, T), T.fort.z) : distOf(u, T)); if (f) h += `<tr><td>Reload</td><td class="n" style="white-space:normal">about ${Math.round(cycleTime(u.gl, f.elev, u.crewK))} s, guns at ${f.elev.toFixed(1)}°</td></tr>`; }
    if (S.set.gunnery !== 'simple') h += `<tr><td>Fire-control solution</td><td class="n">${bar(u.fcm.q / 0.85, 'n')} ${Math.round(u.fcm.q * 100)}%${u.fcm.lastStraddle ? ' · straddling' : ''}</td></tr>`;
    if (u.fcm.inAir) h += `<tr><td>Shells in flight</td><td class="n">${u.fcm.inAir} salvo${u.fcm.inAir > 1 ? 's' : ''}</td></tr>`;
  }
  if (own) h += airRowsHTML(S, u);
  h += `<tr><td>Turrets</td><td class="n">${u.turrets.map(t => `<span class="tchip ${t.ok}" title="Turret ${t.i + 1}: ${t.ok === 'ok' ? 'in action' : t.ok === 'jam' ? 'jammed' : 'knocked out'}">${t.i + 1}</span>`).join('')}</td></tr>`;
  h += `<tr><td>Flotation</td><td class="n">${bar(1 - D.flood / D.floodMax, D.flood / D.floodMax > 0.5 ? 'bad' : '')} ${fmt(D.flood)} t water</td></tr>`;
  if (S.set.damage !== 'simple') h += `<tr><td>Structure</td><td class="n">${bar((D.hp[0] + D.hp[1] + D.hp[2]) / D.hp0)}</td></tr>`;
  else h += `<tr><td>Fore / mid / aft</td><td class="n">${D.hp.map((v, i) => bar(v / (D.hp0 * [0.3, 0.4, 0.3][i]))).join(' ')}</td></tr>`;
  const notes = [];
  if (D.fires.length) notes.push(`${D.fires.length} fire${D.fires.length > 1 ? 's' : ''}`);
  if (Math.abs(D.list) > 0.5) notes.push(`list ${Math.abs(D.list).toFixed(1)}° to ${D.list > 0 ? 'starboard' : 'port'}`);
  if (D.cfP + D.cfS > 1) notes.push(`${fmt(D.cfP + D.cfS)} t let in to correct a list`);
  if (D.engine < 0.98) notes.push(`machinery ${Math.round(D.engine * 100)}%`);
  if (D.rudder === 'jam') notes.push('rudder jammed' + (!own ? '' : D.rudT > 0 ? ', being repaired' : D.rudGone ? `, can't be repaired` : ''));
  if (D.cmdT > 0) notes.push('steering lost');
  if (!u.radarOK) notes.push('radar out');
  if (D.power > 0) notes.push('power failure');
  if (D.fc > 0.05) notes.push(`fire control damaged`);
  if (notes.length) h += `<tr><td>Damage</td><td class="n" style="white-space:normal">${notes.join(', ')}</td></tr>`;
  if (own){
    if (S.set.supply !== 'off') h += `<tr><td>Main ammunition</td><td class="n">${S.set.supply === 'full' ? `${u.turrets.reduce((a, t) => a + t.ap, 0)} AP · ${u.turrets.reduce((a, t) => a + t.he, 0)} HE` : u.turrets.reduce((a, t) => a + t.ap, 0) + ' rounds'}</td></tr>`;
    if (u.two) h += `<tr><td>Shell</td><td class="n">${esc(u.sh.label)}, reaches ${(u.tab.max / 1000).toFixed(1)} km</td></tr>`;
    if (S.set.supply === 'full') h += `<tr><td>Fuel</td><td class="n">${fmt(Math.max(0, u.fuel) / LT)} tons${u.slick > 0 ? ' · leaving a slick' : ''}</td></tr>`;
    if (u.torp) h += `<tr><td>Torpedoes</td><td class="n" style="white-space:normal">${u.torp.tubes ? `${u.torp.left} left, ${u.torp.tubes.filter(t => t.load <= 0).length} of ${u.torp.tubes.length} tubes ready` : tubesLeft(u) + ' in the tubes'} · ${esc(u.torp.T.label)}, ${(u.torp.T.set[u.torp.T.set.length - 1][1] / 1000).toFixed(1)} km${u.torp.state === 'run' ? ' · running in' : ''}</td></tr>`;
    if (u.planes.state !== 'none') { const wr = (u.planes.list || []).filter(q => q.st === 'lost').length; h += `<tr><td>Spotter</td><td class="n">${{deck:`${u.planes.n} on board`, prep:'readying for launch', air:'flying to station', spot:'spotting', lost:u.planes.home ? 'left at nightfall' : 'lost'}[u.planes.state]}${wr && u.planes.n + wr > 1 ? ` · ${wr} wrecked aboard` : ''}</td></tr>`; }
  }
  return h + `</tbody></table></div>`;
}
// ---- who an order goes to: the selected ship, her division or the whole fleet ----
// A group order is recorded as ordinary orders to each ship, so replays need nothing new.
const ownLive = S => S.ships.filter(x => x.side === S.player && alive(x) && !x.sinking);
const divsOf = list => [...new Set(list.map(x => x.div))].map(d => list.filter(x => x.div === d));
// the scopes that mean something for this ship, and the one in force
const scopesFor = (S, u) => { const all = ownLive(S), out = ['ship']; if (all.filter(x => x.div === u.div).length > 1) out.push('div'); if (divsOf(all).length > 1) out.push('fleet'); return out; };
const scopeOf = (S, u) => scopesFor(S, u).includes(BT.scope) ? BT.scope : 'ship';
const scopeShips = (S, u) => { const k = scopeOf(S, u); return k === 'ship' ? [u] : ownLive(S).filter(x => k === 'fleet' || x.div === u.div); };
// the ship whose track she follows, or herself
const guideOf = (S, u) => { let L = u; while (L.follow && L.leader !== null){ L = S.ships[L.leader]; while (!alive(L) && L.leader !== null) L = S.ships[L.leader]; if (!alive(L) || L.sinking) return u; } return L; };
// cruisers and destroyers keeping station on a battleship go with her by themselves; a fleet course would take them off it
const screening = (S, x) => { const g = guideOf(S, x); return !!g.station && g.discretion && !g.brokeOff && S.ships.some(b => b.side === g.side && clsOf(b) === 0 && fighting(b) && !b.brokeOff && (!g.station.on || b.name === g.station.on)); };
const movers = (S, u) => { const l = scopeShips(S, u); return scopeOf(S, u) === 'fleet' ? l.filter(x => !screening(S, x)) : l; };
// the ships that take a course or speed: the head of each line and any ship out of line. The rest follow.
const guides = (S, u) => scopeOf(S, u) === 'ship' ? [u] : movers(S, u).filter(x => guideOf(S, x) === x);
const canRejoin = (S, x) => { if (x.leader === null || x.follow) return false; let L = S.ships[x.leader]; while (!alive(L) && L.leader !== null) L = S.ships[L.leader]; return alive(L) && !L.sinking; };
const say = t => { const el = $('#bMsg'); if (el) el.textContent = t; if (t) toast(t, 6000); };
// Orders from the panel, the plot and the keys all pass through here
function command(k, v){
  const S = BT.S, u = S && S.ships[BT.sel]; if (!u || BT.replay || S.over || u.side !== S.player || !alive(u) || u.sinking) return true;
  const kind = scopeOf(S, u), list = scopeShips(S, u), send = (l, f) => l.forEach(x => order(S, x.id, f(x), true)); say('');
  if (k === 'rudder') send(guides(S, u), x => ({k:'course', v:Math.round(n360(x.hdg + (v ? v * 100 : clamp(x.turn * Math.abs(x.rud) / 6, -15, 15)))) % 360})); // hard over while held; let go and she steadies where the easing rudder leaves her
  else if (k === 'turn') send(guides(S, u), x => ({k:'course', v:n360(x.ordC + v)}));
  else if (k === 'course' || k === 'speed' ) send(guides(S, u), () => ({k, v}));
  else if (k === 'turnTogether') divsOf(movers(S, u)).forEach(d => order(S, d[0].id, {k, v}, true));
  else if (k === 'airEvade') send(guides(S, u).length ? guides(S, u) : [u], () => ({k, v}));
  else if (k === 'turnAway' && airActive(S) && !S.ships.some(foeOK)) send(guides(S, u).length ? guides(S, u) : [u], () => ({k:'airEvade', v:'away'}));
  else if (k === 'turnAway'){ if (kind === 'ship') order(S, u.id, {k}, true); else divsOf(movers(S, u)).forEach(d => order(S, d[0].id, {k, div:true}, true)); }
  else if (k === 'rejoin') send(list.filter(x => canRejoin(S, x)), () => ({k}));
  else if (k === 'discretion') send(kind === 'ship' ? [u] : list.filter(x => guideOf(S, x) === x), () => ({k, v}));
  else if (k === 'smoke'){ const l = list.filter(x => x.smoke !== v); send(l, () => kind === 'ship' || !v ? {k, v} : {k, v, n:list.length}); }
  else if (k === 'launch') send(list.filter(x => x.planes.state === 'deck' && x.planes.n > 0), () => ({k}));
  else if (k === 'torpAttack' && kind === 'fleet') divsOf(list.filter(x => clsOf(x) === 3 && tubesLeft(x))).forEach(d => { const T = mainEnemy(S, d[0]) || S.ships[v]; if (T) order(S, d[0].id, {k, v:T.id}, true); });
  else if (k === 'torpAttack' || k === 'torpFire') order(S, u.id, {k, v}, true);
  else if (k === 'torpHold') send(list.filter(x => x.torp && x.torp.tubes), () => ({k, v}));
  else if (k === 'target' || k === 'secTarget'){
    const main = k === 'target', armed = main ? list : list.filter(x => x.secGuns), T = S.ships[v];
    if (kind === 'ship' || !T){ send(armed, () => ({k, v})); return true; }
    // ships that cannot fire at her now keep their own targets, instead of falling silent
    const able = armed.filter(x => { const r = distOf(x, T); return knows(x, T) && (main ? r < x.tab.max && nightAim(S, x, T, r) : r < x.secTab.max * 0.92); }), n = shortName(T.name), what = main ? 'main guns' : 'secondary guns';
    send(able, () => ({k, v}));
    const t = !able.length ? `No ship can aim her ${what} at ${n} yet. Targets are unchanged.` : able.length < armed.length ? `${able.length} of ${armed.length} ships aim ${main ? 'main' : 'secondary'} guns at ${n}. The others cannot reach or see her and keep their own targets.` : `All ${armed.length} ships aim ${main ? 'main' : 'secondary'} guns at ${n}.`;
    say(t); return able.length === armed.length;
  }
  else send(list, () => ({k, v})); // shell, hold, lights, damage control, counter-flooding
  return true;
}
// the next or previous of your ships still afloat, in the order of the list
function stepShip(d){
  const S = BT.S, l = S ? ownLive(S) : []; if (!l.length) return; const i = l.findIndex(x => x.id === BT.sel);
  if (i >= 0) BT.sel = l[(i + d + l.length) % l.length].id; else { const after = l.filter(x => x.id > BT.sel), before = l.filter(x => x.id < BT.sel); BT.sel = (d > 0 ? after[0] || l[0] : before[before.length - 1] || l[l.length - 1]).id; }
  say(''); updateBattlePanel(true);
}
function ordersHTML(){
  const S = BT.S, u = S.ships[BT.sel]; if (!u || u.side !== S.player || !alive(u) || u.sinking) return '';
  if (BT.replay) return `<div class="note">Replay: orders are played back from the record.</div>`;
  const foes = S.ships.filter(e => e.side !== u.side && alive(e) && !e.sinking && (knows(u, e) || knowsAny(S, e)));
  const kind = scopeOf(S, u), sc = scopesFor(S, u), grp = kind !== 'ship', list = scopeShips(S, u), gs = guides(S, u), n = list.length;
  const g = grp ? (gs.includes(guideOf(S, u)) ? guideOf(S, u) : gs[0] || u) : u; // whose course and speed are shown
  const every = (l, f) => l.length > 0 && l.every(f), some = (l, f) => l.some(f), same = (l, f) => l.every(x => f(x) === f(l[0])) ? f(l[0]) : null;
  const press = f => every(list, f) ? 'true' : some(list, f) ? 'mixed' : 'false', cnt = f => { const c = list.filter(f).length; return grp && c && c < n ? ` (${c} of ${n} now)` : ''; };
  let h = `<h3>Orders: ${kind === 'ship' ? esc(shortName(u.name)) : kind === 'div' ? `${esc(shortName(u.name))}'s division, ${n} ships` : `whole fleet, ${n} ships`}</h3>`;
  if (sc.length > 1) h += `<div class="seg" role="group" aria-label="Orders go to">${sc.map(k => `<button data-bscope="${k}" aria-pressed="${k === kind}">${{ship:'This ship', div:'Division', fleet:'Fleet'}[k]}</button>`).join('')}</div>`;
  const behind = !grp && ownLive(S).some(x => x !== u && guideOf(S, x) === u), courses = same(gs, x => Math.round(x.ordC)) !== null, speeds = same(gs, x => Math.round(x.ordV)) !== null;
  if (behind) h += `<div class="note">The ships behind follow her course and speed.</div>`;
  if (kind === 'fleet' && list.some(x => screening(S, x))) h += `<div class="note">Cruisers and destroyers on station keep it by themselves, so course and speed orders leave them out.</div>`;
  if (gs.length){
    h += `<div class="f"><label>Course <output>${courses ? Math.round(g.ordC) + '°' : 'differs between ships'}${!grp && u.follow ? ' · following the leader' : ''}</output></label><div class="row bcrs"><button class="btn sm" data-bo="crs" data-v="-45" aria-label="45° to port">${BI.port}45°</button><button class="btn sm" data-bo="crs" data-v="-10" aria-label="10° to port">${BI.port}10°</button><input type="number" id="bCrs" min="0" max="359" value="${Math.round(g.ordC)}" aria-label="Course in degrees"><button class="btn sm" data-bo="crsSet">Set</button><button class="btn sm" data-bo="crs" data-v="10" aria-label="10° to starboard">10°${BI.stbd}</button><button class="btn sm" data-bo="crs" data-v="45" aria-label="45° to starboard">45°${BI.stbd}</button></div></div>`;
    const mv = movers(S, u), slow = mv.reduce((a, x) => x.vmax < a.vmax ? x : a, mv[0] || u);
    h += `<div class="f"><label for="bSpd">Speed <output id="bSpdO">${speeds ? Math.round(g.ordV) + ' kn' : 'differs between ships'}</output></label><input type="range" id="bSpd" min="0" max="${Math.ceil(Math.max(...gs.map(x => x.vmax0)) / KN)}" step="1" value="${Math.round(g.ordV)}">${grp ? `<div class="note">Slowest: ${esc(shortName(slow.name))}, ${(slow.vmax / KN).toFixed(1)} kn at most.</div>` : ''}</div>`;
    const out = list.filter(x => canRejoin(S, x)).length;
    h += `<div class="row">${grp ? `<button class="btn sm" data-bo="tt" data-v="-45">Turn together 45° to port</button><button class="btn sm" data-bo="tt" data-v="45">to starboard</button>` : ''}<button class="btn sm" data-bo="away">Turn away</button>${out ? `<button class="btn sm" data-bo="rejoin">${grp ? 'Form line again' : 'Rejoin the line'}</button>` : ''}</div>`;
  }
  h += airOrdersHTML(S, u);
  // a target list for one ship or many: "Different targets" shows when they disagree
  const pick = (id, label, auto, l, cur, dist) => { const v = same(l, cur); return `<div class="f"><label for="${id}">${label}</label><select id="${id}">${v === null ? '<option value="" selected disabled>Different targets</option>' : ''}<option value="-1" ${v === -1 ? 'selected' : ''}>${auto}</option>${foes.map(e => `<option value="${e.id}" ${v === e.id ? 'selected' : ''}>${esc(shortName(e.name))}${dist ? ` · ${(distOf(u, e) / 1000).toFixed(1)} km${grp ? ` from ${esc(shortName(u.name))}` : knows(u, e) ? '' : ' (not in sight from here)'}` : ''}</option>`).join('')}</select></div>`; };
  h += '<div class="tgrid">' + pick('bTgt', 'Main battery target', grp ? "Each captain's choice" : "Captain's choice", list, x => x.fcm.lock && foes.some(e => e.id === x.fcm.tgt) ? x.fcm.tgt : -1, true);
  { const T = S.ships[u.fcm.tgt]; if (T && T.fort && !T.fort.simple){ const v = same(list, x => x.fcm.aimSet ?? -1); h += `<div class="f"><label for="bAim">Aim at</label><select id="bAim">${v === null ? '<option value="" selected disabled>Differs between ships</option>' : ''}<option value="-1" ${v === -1 ? 'selected' : ''}>${grp ? "Each captain's choice" : "Captain's choice"}</option>${T.turrets.map(t => `<option value="${t.i}" ${v === t.i ? 'selected' : ''} ${t.ok === 'out' ? 'disabled' : ''}>Gun ${t.i + 1}, ${gunWord(t)}</option>`).join('')}${T.fort.post ? `<option value="4" ${v === 4 ? 'selected' : ''}>Fire control post</option>` : ''}</select></div>`; } }
  const sg = list.filter(x => x.secGuns && !S.fort); if (sg.length) h += pick('bSec', 'Secondary battery target', 'Nearest in range', sg, x => x.sec.lock && foes.some(e => e.id === x.sec.tgt) ? x.sec.tgt : -1, false);
  h += '</div>';
  h += `<div class="row">`;
  if (S.set.supply === 'full' || list.some(x => x.two)) h += `<div class="seg" role="group" aria-label="Shell type">${['AP', 'HE'].map(v => `<button data-bo="shell" data-v="${v}" aria-pressed="${press(x => x.shell === v)}">${v} shell</button>`).join('')}</div>`;
  const tog = (o, f, on, off) => `<button class="btn sm" data-bo="${o}" data-v="${every(list, f) ? 0 : 1}" aria-pressed="${press(f)}">${every(list, f) ? off : on}${cnt(f)}</button>`;
  h += tog('hold', x => x.fcm.hold, 'Cease fire', 'Open fire'); if (grp && some(list, x => x.fcm.hold) && !every(list, x => x.fcm.hold)) h += `<button class="btn sm" data-bo="hold" data-v="0">All open fire</button>`;
  h += tog('smoke', x => x.smoke, 'Make smoke', 'Stop smoke'); if (grp && some(list, x => x.smoke) && !every(list, x => x.smoke)) h += `<button class="btn sm" data-bo="smoke" data-v="0">All stop smoke</button>`;
  if (S.night) h += tog('lights', x => x.lights, 'Searchlights on', 'Searchlights off');
  const pl = list.filter(x => x.planes.state === 'deck' && x.planes.n > 0).length;
  if (S.set.aircraft === 'standard' && pl) h += `<button class="btn sm" data-bo="launch">${grp ? `Launch spotters (${pl})` : 'Launch spotter'}</button>`;
  h += `</div>`;
  if (kind === 'fleet'){ const dd = divsOf(list.filter(x => clsOf(x) === 3 && tubesLeft(x))), T = dd.length && dd.map(d => mainEnemy(S, d[0])).find(Boolean); if (T) h += `<div class="f"><label>Torpedoes</label><div class="row"><button class="btn sm" data-bo="torpAttack" data-v="${T.id}">All destroyers run in and attack</button></div></div>`; }
  else if (!S.fort && u.torp && tubesLeft(u)){ const T = S.ships[u.fcm.tgt] && fighting(S.ships[u.fcm.tgt]) ? S.ships[u.fcm.tgt] : mainEnemy(S, u), q = T && torpSolution(u, T, 1);
    h += `<div class="f"><label>Torpedoes <output>${T ? esc(shortName(T.name)) + (q ? q.bears && q.n ? ` in reach, ${Math.round(q.t / 60)} min run` : u.torp.tubes && q.bears ? ' in reach, tubes loading' : ' in reach, tubes not bearing' : ' out of reach') : 'no target'}</output></label><div class="row">${clsOf(u) === 3 && T ? `<button class="btn sm" data-bo="torpAttack" data-v="${T.id}">Run in and attack${sc.includes('div') ? ' (division)' : ''}</button>` : ''}${!grp && q && q.bears && q.n ? `<button class="btn sm" data-bo="torpFire" data-v="${T.id}">Fire ${Math.min(u.torp.salvo, q.n)} now</button>` : ''}</div></div>`; }
  { const l = list.filter(x => x.torp && x.torp.tubes && x.torp.left); if (l.length){ const off = l.every(x => x.torp.hold); h += `<div class="row"><button class="btn sm" data-bo="torpHold" data-v="${off ? 0 : 1}" aria-pressed="${off}">${off ? 'Let captains fire torpedoes' : 'Hold torpedoes'}</button></div>`; } }
  const box = (id, l, f, text) => `<label class="chk"><input type="checkbox" id="${id}" ${every(l, f) ? 'checked' : ''} ${!every(l, f) && some(l, f) ? 'data-mix="1"' : ''}> ${text}</label>`;
  if (S.set.damage === 'full'){ const dc = same(list, x => x.dcPri || 'balanced');
    h += `<div class="f"><label for="bDC">Damage-control parties</label><select id="bDC">${dc === null ? '<option value="" selected disabled>Differs between ships</option>' : ''}${[['balanced', 'Balanced'], ['fires', 'Fight fires first'], ['flooding', 'Flooding first'], ['turret', 'Turrets first'], ['machinery', 'Machinery first']].map(([v, l]) => `<option value="${v}" ${dc === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` + box('bCF', list, x => x.cfAuto !== false, 'Counter-flood automatically to correct a list'); }
  h += box('bDisc', grp ? list.filter(x => guideOf(S, x) === x) : [u], x => x.discretion, grp ? "Captains' discretion: the AI maneuvers these ships until you order a course or speed" : "Captain's discretion: the AI maneuvers this ship until you order a course or speed");
  return h;
}
function logHTML(){ const S = BT.S; return S.log.slice(-40).reverse().map(l => `<div class="ll ${l.kind} ${l.side === S.player ? 'own' : l.side ? 'foe' : ''}"><b>${fmtClock(S.sc.start, l.t).slice(0, 5)}</b> ${esc(l.text)}</div>`).join(''); }
function updateBattlePanel(force){
  const S = BT.S; if (!S || BT.ui !== 'run') return;
  $('#bClock').textContent = fmtClock(S.sc.start, S.t);
  titleBar(); $('#bTitle').textContent = `${S.set.preset === 'custom' ? 'Custom rules' : LEVELS[S.set.preset] ? LEVELS[S.set.preset].label : ''}${BT.replay ? ' · replay' + (S.set.rules < RULES ? ' by its original rules' : '') : ''} · ${SEA_NAME[seaIdx(S)].toLowerCase()} sea, wind ${windStr(S.wind, S.windV)}, visibility ${(S.vis[S.player] / 1000).toFixed(S.vis[S.player] < 10000 ? 1 : 0)} km${S.squalls ? ', rain squalls' : ''}${S.wx ? ', changing weather' : ''}`;
  document.querySelectorAll('[data-bspeed]').forEach(b => b.setAttribute('aria-pressed', BT.paused ? b.dataset.bspeed === '0' : +b.dataset.bspeed === BT.speed));
  { const m = $('#bMenuT'), t = `${S.sc.name}${S.sc.date ? ' · ' + S.sc.date : ''}. ${$('#bTitle').textContent}`; if (m && m.textContent !== t) m.textContent = t; }
  fleetBoard(); $('#bSel').innerHTML = selHTML(); $('#bLog').innerHTML = logHTML();
  const u = S.ships[BT.sel], key = [BT.sel, u && u.follow, u && u.fcm.lock, u && u.fcm.tgt, u && u.shell, u && u.smoke, u && u.lights, u && u.fcm.hold, u && u.planes.state, u && u.discretion, u && u.sinking > 0, u && u.airOrd, u && u.airDodge && u.airDodge.s, BT.scope, ownLive(S).length, Math.round(S.t / 4), BT.replay ? 1 : 0].join('|');
  const ae = document.activeElement, inOrders = ae && $('#bOrders').contains(ae) && (ae.tagName === 'SELECT' || ae.tagName === 'INPUT');
  if ((force || key !== BT.lastOrdersKey) && !inOrders){ BT.lastOrdersKey = key; $('#bOrders').innerHTML = ordersHTML(); document.querySelectorAll('#bOrders [data-mix]').forEach(x => { x.indeterminate = true; }); }
}
// torpedo warning: shown until answered, or until the tracks are gone
function alertBox(){
  const S = BT.S, el = $('#bAlert'); if (!el) return; const A = S && S.alert;
  if (!A || !BT.alertOn || BT.ui !== 'run' || S.over || !S.torps.some(q => q.atk === A.atk)){ BT.alertOn = false; if (S && S.flights) return airAlertBox(el); el.hidden = true; el.dataset.n = ''; return; }
  el.dataset.air = '';
  const key = A.n + (BT.paused ? 'p' : 'r'); if (el.dataset.n === key) return; el.dataset.n = key; el.hidden = false;
  const who = A.many ? `${esc(shortName(A.name))}'s division` : esc(shortName(A.name));
  el.innerHTML = `<b>Torpedoes, bearing ${String(A.brg).padStart(3, '0')}°</b>${A.km.toFixed(1)} km from ${esc(shortName(A.name))}. ${BT.replay ? '' : A.auto ? `The captain is turning ${who} away. Carry on to leave it to him, or give the order yourself.` : `You have the helm of ${who}.`}`
    + (BT.replay ? '' : `<div class="row"><button class="btn sm${A.auto ? '' : ' pri'}" data-bal="away">Turn away${FULL() && !TCH() ? ` (${keyLabel(HX.keys.s5)})` : ''}</button><button class="btn sm" data-bal="hold">Hold course</button><button class="btn sm${A.auto ? ' pri' : ''}" data-bal="ok">Carry on${FULL() && !TCH() ? ` (${keyLabel(HX.keys.pause)})` : ''}</button></div>`);
}
function battleHUD(ts){
  const S = BT.S; if (!S) return;
  alertBox(); const full = FULL(); if (full) helmTick(ts);
  if (ts - (BT.lastUI || 0) > 250){ BT.lastUI = ts; updateBattlePanel(false); if (full) hxDraw(); else {
    const u = S.ships[BT.sel], T = u && S.ships[u.fcm.tgt];
    const seen = u && !u.sunk && !u.gone && (u.side === S.player || knowsAny(S, u)), cell = (l, v, x) => `<div class="stat"><span>${l}</span><b>${v}</b><i>${x || ''}</i></div>`, aim = u && seen && u.side === S.player && T && alive(T);
    $('#bhud').innerHTML = cell('Course', seen ? Math.round(u.hdg) % 360 + '°' : '–', seen && u.side === S.player && Math.abs(n180(u.ordC - u.hdg)) > 2 ? `ordered ${Math.round(u.ordC) % 360}°` : '')
      + cell('Speed', seen ? (u.v / KN).toFixed(1) + ' kn' : '–', u && u.sunk ? 'sunk' : seen && u.side === S.player && Math.abs(u.ordV - u.v / KN) > 1 ? `ordered ${Math.round(u.ordV)} kn` : '')
      + cell(aim ? 'Range to ' + esc(shortName(T.name)) : 'Range', aim ? (distOf(u, T) / 1000).toFixed(1) + ' km' : '–', aim ? '' : 'no target')
      + cell('Aim', aim && S.set.gunnery !== 'simple' ? Math.round(u.fcm.q * 100) + '%' : '–', aim && u.fcm.lastStraddle ? 'straddling' : '')
      + cell('Ships fighting', `${S.ships.filter(x => x.side === S.player && fighting(x)).length} / ${S.ships.filter(x => x.side !== S.player && fighting(x) && knowsAny(S, x)).length}`, 'ours / seen'); } }
  drawPlot(full ? $('#bMini') : $('#bplot'), false);
  if (BT.plotBig) drawPlot($('#bplotBig'), true);
}
// the report comes up after a pause, unless the player has left this battle or started another by then
function onBattleOver(){ if (BT.aarDone) return; BT.aarDone = true; const S = BT.S; setTimeout(() => { if (!BT.active || BT.S !== S) return; BT.ui = 'aar'; renderBattlePanel(true); }, 2500); }
function aarHTML(){
  const S = BT.S, r = S.result || {text:'', t:S.t};
  const nm = s => S.sc.sides[s].name, pct = (a, b) => b ? (a / b * 100).toFixed(1) + '%' : '–';
  let h = `<h2>After-action report</h2><div class="note">${esc(S.sc.name)}${S.sc.date ? ' · ' + esc(S.sc.date) : ''} · ${fmtClock(S.sc.start, 0).slice(0, 5)} to ${fmtClock(S.sc.start, S.t).slice(0, 5)}</div>
    <div class="card"><div class="t">${esc(r.text)}</div>${S.fort ? '' : `<div class="note">Tonnage sunk: ${esc(nm('A'))} lost ${fmt(r.lostA || 0)} tons, ${esc(nm('B'))} lost ${fmt(r.lostB || 0)} tons (standard displacement).</div>`}</div>`;
  if (S.fort) h += missionHTML(S);
  const tale = storyOf(S); if (tale) h = h.replace('</h2>', '</h2>' + ficTag(tale)) + afterHTML(tale); if (stopShip(S)) h += stopReport(S);
  h += airReportHTML(S);
  for (const side of ['A', 'B']){ if (!S.ships.some(u => u.side === side)) continue;
    h += `<h3>${esc(nm(side))}</h3><table><thead><tr><th>Ship</th><th>Fate</th><th class="n">Hit / fired</th><th class="n">Hits taken</th></tr></thead><tbody>`;
    S.ships.filter(u => u.side === side).forEach(u => { const fate = u.target ? 'practice target' : u.fort ? `${gunsUp(u)} of ${u.turrets.length} guns left` : u.exploded ? 'blew up' : u.sunk || u.sinking ? 'sunk (' + (u.sinkWhy || '') + ')' : u.dmg.out ? 'wrecked' : u.brokeOff ? 'broke off, ' + Math.round(shipState(u) * 100) + '% damaged' : Math.round(shipState(u) * 100) + '% damaged';
      h += `<tr><td>${esc(shortName(u.name))}</td><td>${esc(fate)}</td><td class="n">${u.st.hits} / ${u.st.fired} (${pct(u.st.hits, u.st.fired)})</td><td class="n">${u.st.recv} (${u.st.recvPen} pen.)</td></tr>`; });
    h += `</tbody></table>`;
    const tf = S.ships.filter(u => u.side === side).reduce((a, u) => [a[0] + u.st.torpFired, a[1] + u.st.torpHits], [0, 0]); if (tf[0]) h += `<div class="note">Torpedoes: ${tf[0]} fired, ${tf[1]} hit and exploded.</div>`;
  }
  { const p = S.ships.filter(u => u.provisional && !u.target).map(u => shortName(u.name)); if (p.length) h += `<div class="note">Approximate figures: ${esc(p.join(', '))}.</div>`; }
  h += `<h3>Main-battery hit log</h3><div class="hitlog"><table><thead><tr><th>Time</th><th>Hit</th><th>Where</th><th class="n">Range</th><th class="n">Pen / armor</th></tr></thead><tbody>${S.hits.filter(x => x.main).slice(-300).map(x => `<tr class="${x.pen ? 'pen' : ''}"><td>${fmtClock(S.sc.start, x.t).slice(0, 5)}</td><td>${esc(shortName(S.ships[x.from].name))} → ${esc(shortName(S.ships[x.to].name))}<br><small>${esc(x.gun)} ${x.type}</small></td><td>${esc(x.loc)}<br><small>${S.ships[x.to].target === 'raft' ? 'counted as a hit' : x.shore ? x.pen ? 'inside' : 'outside' : x.dud ? 'stopped' : x.ricochet ? 'ricochet' : x.over ? 'passed through' : x.pen ? 'penetrated' : 'stopped'}${x.res.length ? ': ' + esc(x.res.join(', ')) : ''}</small></td><td class="n">${(x.range / 1000).toFixed(1)} km</td><td class="n">${S.ships[x.to].target === 'raft' || x.shore ? '–' : `${x.P} / ${x.eff} mm`}</td></tr>`).join('') || '<tr><td colspan="5">No hits.</td></tr>'}</tbody></table></div>`;
  h += `<div class="note">Penetration is the shell's estimated capability against the effective armor thickness at that angle. All figures are model estimates.</div>`;
  h += `<div class="row" style="margin-top:12px"><button class="btn pri" id="bReplay">Watch the replay</button><button class="btn" id="bAgain">Fight it again (new seed)</button><button class="btn" id="bSetup">New battle</button></div>
    <h3>Share the replay</h3><div class="note">Scenario, designs, rules, seed and every order: about the size of a saved design.</div><textarea id="bRepOut" rows="3" spellcheck="false" readonly>${esc(JSON.stringify(replayRecord(S)))}</textarea><div class="row" style="margin-top:8px"><button class="btn sm" id="bRepCopy">Copy</button><span class="note" id="bRepMsg"></span></div>`;
  return h;
}

// ---- HUD: full screen, with World of Warships style controls (Randy, 24 Dec 2026). Drawing and controls only ----
// Unit frames top left, fleet under them, plot top right, log lower left, helm, action bar and window buttons along the bottom.
// Lessons keep the panel layout and its keys, because their steps point at it.
const FULL = () => document.body.classList.contains('bfull');
// The mouse looks around while the pointer is locked; a tap of Ctrl, or Esc, frees it. Left click fires, right click lays the guns on the enemy looked at.
// Captain's Log and Standard: Tab steps through the enemies too. Full gunnery: she must be in the middle of the binoculars, or marked on the plot.
// Fire control always works out the lead. Where the browser won't lock the pointer it is hidden and followed instead (softLock). With a free pointer or on a touch screen, dragging looks around and clicking a ship picks her.
const HARD = S => S.set.gunnery === 'full';
const SPEEDS = [1, 2, 5, 10, 30];
const KEYS0 = {fwd:'w', back:'s', left:'a', right:'d', p45:'q', s45:'e', full:'r', gun:'Shift', free:'Control', mark:'x', next:'Tab', s1:'1', s2:'2', cease:'h', s3:'3', s4:'4', s5:'5', s6:'6', s7:'7', s8:'8', s9:'9', s10:'0', prevShip:'[', nextShip:']', orders:'o', ship:'c', log:'l', map:'m', view:'p', names:'v', glass:'b', gaze:'g', pause:' ', slower:'-', faster:'=', mute:'n', screen:'f'};
const KEY_NAME = {fwd:'Engines, one step up', back:'Engines, one step down', left:'Rudder to port (hold)', right:'Rudder to starboard (hold)', p45:'45° to port', s45:'45° to starboard', full:'Full ahead', gun:'Gun view (tap)', free:'Free or lock the mouse (tap)', mark:'Guns on the enemy you look at', next:'Next enemy (Shift: the one before)', s1:'Fire', s2:'Fire as they load, on or off', cease:'Cease or open fire', s3:'Change shell', s4:'Smoke', s5:'Turn away', s6:'Rejoin the line', s7:'Captain takes over', s8:'Torpedoes', s9:'Launch spotter', s10:'Searchlights', prevShip:'Your previous ship', nextShip:'Your next ship', orders:'Orders', ship:'Condition of the ship', log:'Log', map:'Large plot', view:'Camera and display', names:'Names over ships', glass:'Binoculars', gaze:'Look at the gun target from the bridge', pause:'Pause', slower:'Slower', faster:'Faster', mute:'Sound on or off', screen:'Full screen'};
const ARROWS = {ArrowUp:'fwd', ArrowDown:'back', ArrowLeft:'left', ArrowRight:'right'};
const TCH = () => document.body.classList.contains('touch'), PLAND = () => document.body.classList.contains('pland'), slop = e => e.pointerType === 'touch' ? 12 : 6; // a finger wanders more than a mouse
const HX = {touch:matchMedia('(pointer:coarse)').matches, all:false, tb:null, keys:Object.assign({}, KEYS0), held:new Set(), t:0, down:false, locked:false, want:false, noLock:false, man:true, manId:-1, sens:1, tapK:null, nud:0, nudT:0, shotT:0, view:null, msgT:0, bind:null, rects:[], wheel:0, html:new Map()};
const keyOf = e => /^Digit\d$/.test(e.code) ? e.code[5] : e.key.length === 1 ? e.key.toLowerCase() : e.key;
const keyLabel = k => k === ' ' ? 'Space' : k === 'Control' ? 'Ctrl' : !k ? 'None' : k === '-' ? '−' : k.length === 1 ? k.toUpperCase() : k;
const kb = a => HX.keys[a] ? `<kbd>${esc(keyLabel(HX.keys[a]))}</kbd>` : '';
const hxIc = {glass:bIcon('<circle cx="7" cy="15" r="4"/><circle cx="17" cy="15" r="4"/><path d="M11 15h2M4 12.5 6 5h3l1 7M20 12.5 18 5h-3l-1 7"/>'), next:bIcon('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="m10 8 4 4-4 4"/>'), more:bIcon('<path d="M4 7h16M4 12h16M4 17h16"/>'), dots:bIcon('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>'), auto:bIcon('<path d="M19 12a7 7 0 0 1-12.500 4.300M5 12a7 7 0 0 1 12.500-4.300M18 3v5h-5M6 21v-5h5"/>'), atk:bIcon('<circle cx="12" cy="12" r="6"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>'), cease:bIcon('<circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/>'), shell:bIcon('<path d="M8 20V10c0-3 2-6 4-7 2 1 4 4 4 7v10zM8 16h8"/>'), smoke:bIcon('<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 9a4.5 4.5 0 0 1 0 9z"/>'), away:bIcon('<path d="M18 20v-8a6 6 0 0 0-12 0v5M3 14l3 3 3-3"/>'), line:bIcon('<path d="m8 9 4-5 4 5M8 15l4-5 4 5M8 21l4-5 4 5"/>'), cap:bIcon('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 3v7.500M12 13.500V21M3 12h7.500M13.500 12H21M6 6l5 5M13 13l5 5M18 6l-5 5M11 13l-5 5"/>'), torp:bIcon('<path d="M3 12c0-2 2-3 4-3h11v6H7c-2 0-4-1-4-3zM18 9l3-2v10l-3-2M14 9v6"/>'), plane:bIcon('<path d="M12 3v15M3 10h18M8 18h8"/>'), lamp:bIcon('<path d="M4 9h5v6H4zM9 9l11-5v16L9 15M6 15v5"/>'), up:bIcon('<path d="m6 15 6-6 6 6"/>'), dn:bIcon('<path d="m6 9 6 6 6-6"/>'), play:bIcon('<path d="M8 5v14l11-7z"/>')};
function hxPut(id, h){ const el = $('#' + id); if (!el || HX.down || HX.html.get(id) === h) return; HX.html.set(id, h); const f = el.contains(document.activeElement) ? document.activeElement.dataset : null, k = f && Object.keys(f)[0]; el.innerHTML = h; if (k){ const b = el.querySelector(`[data-${k}="${f[k]}"]`); if (b) b.focus({preventScroll:true}); } }
function toast(t, ms){ const el = $('#hxMsg'); if (!el || !FULL()) return; if (t) el.textContent = t; el.classList.toggle('on', !!t); clearTimeout(HX.msgT); if (t) HX.msgT = setTimeout(() => el.classList.remove('on'), ms || 3500); }
// what this ship may be told: nothing in a replay, after the end, or once she is lost
const mine = () => { const S = BT.S, u = S && S.ships[BT.sel]; return u && !BT.replay && !S.over && u.side === S.player && alive(u) && !u.sinking ? u : null; };
const foeOK = e => { const S = BT.S; return !!e && e.side !== S.player && alive(e) && knowsAny(S, e); };
// the enemy in the target frame: the one picked, or else the one the guns are laid on
function curTarget(){ const S = BT.S, u = S.ships[BT.sel]; if (foeOK(S.ships[BT.tar])) return S.ships[BT.tar]; const g = u && u.side === S.player && S.ships[u.fcm.tgt]; return foeOK(g) ? g : null; }
// Tab: the nearest enemy in front of the camera, then the next nearest
function nextEnemy(d){
  const S = BT.S, u = S.ships[BT.sel]; if (!u) return; if (HARD(S)) return toast(`Full Simulation: find her in the gun view and press ${TCH() ? 'Mark' : keyLabel(HX.keys.mark)}, or mark her on the plot.`);
  const all = S.ships.filter(e => foeOK(e) && !e.sinking), look = BT.cam === 'bridge' ? BT.look.cb : camBearing(), front = all.filter(e => Math.abs(wrapA(Math.atan2(e.x - u.x, e.y - u.y) - look)) < 0.9);
  const l = (front.length ? front : all).sort((a, b) => knows(u, b) - knows(u, a) || distOf(u, a) - distOf(u, b)); // ships she sees herself come first
  if (!l.length) return toast('No enemy in sight.');
  const cur = curTarget(), i = l.indexOf(cur); BT.tar = l[i < 0 ? 0 : (i + d + l.length) % l.length].id; BT.lastUI = 0;
}
function attack(e){
  const S = BT.S, u = mine(); if (!u) return;
  if (!e && HARD(S) && BT.cam === 'bridge'){ if (!BT.look.gl) return toast('Raise the binoculars to mark a target.'); e = BT.eyeRel && shipAlong(lookDir(BT.look.cb, BT.look.cp), Math.atan(EYE_T / BT.look.mag) * 0.2); if (!foeOK(e)) return toast('No enemy in the middle of the glasses.'); }
  else if (!e){ e = curTarget(); if (HARD(S) && (!e || u.fcm.tgt !== e.id)) return toast('Full Simulation: put her in the middle of the binoculars, or mark her on the plot.'); }
  if (!e) return toast(HARD(S) ? 'Find an enemy in the binoculars first.' : TCH() ? 'No target. Next picks the nearest enemy.' : 'No target. Tab picks the nearest enemy.');
  BT.tar = e.id; const l = scopeShips(S, u), one = l.length === 1, n = shortName(e.name), same = l.every(x => x.fcm.tgt === e.id && x.fcm.lock), held = l.some(x => x.fcm.hold);
  if (!same) command('target', e.id); if (held) command('hold', false);
  if (one){ const r = distOf(u, e); if (!same) logE(S, u, `${u.name} engages ${e.name}`); toast(!knows(u, e) ? `${n} is out of sight from here.` : r > u.tab.max ? `${n} is out of range: ${(r / 1000).toFixed(1)} km, guns reach ${(u.tab.max / 1000).toFixed(1)}.` : HX.man ? `Guns on ${n}. ${TCH() ? 'Press Fire when ready' : (HX.locked ? 'Click' : keyLabel(HX.keys.s1)) + ' to fire'}.` : same && !held ? `Already firing at ${n}.` : `Guns on ${n}.`); }
  updateBattlePanel(true);
}
// each main turret against target T, for the marks under the ship's name: out, no (cannot bear), load, train or ready
function gunState(u, T){
  const rb = T ? n180(brgOf(u, T) - u.hdg) : null, r = T ? distOf(u, T) : 0, fd = T && r <= u.tab.max ? atRange(u.tab, T.fort ? upRange(u.tab, r, T.fort.z) : r) : null, full = u.gl.load / (u.crewK || 1);
  const l = u.turrets.map(t => t.ok !== 'ok' ? {k:'out', v:1} : T && !arcOK(t.arc, t.side, rb, t.cross) ? {k:'no', v:clamp(1 - t.load / full, 0, 1)} : t.load > 0 ? {k:'load', v:clamp(1 - t.load / full, 0, 1), t:t.load} : T && (Math.abs(n180(rb - t.train)) >= 1.5 || fd && Math.abs(t.elev - fd.elev) >= 0.25) ? {k:'train', v:1} : {k:'ready', v:1});
  const n = k => l.filter(q => q.k === k).length, ld = l.filter(q => q.k === 'load'); return {l, ready:n('ready'), train:n('train'), load:ld.length, wait:ld.length ? Math.ceil(Math.min(...ld.map(q => q.t))) : 0};
}
// left click or 1: every loaded turret that bears fires at the target. Fire control has worked out the lead
function fireGuns(){
  const S = BT.S, u = mine(); if (!u) return; if (!HX.man) return attack(); if (S.t - HX.shotT < 0.4 && S.t >= HX.shotT) return;
  let T = curTarget(); if (!T){ if (HARD(S)) attack(); else markAhead(); T = S.ships[BT.tar]; if (!foeOK(T)) return; }
  const laid = u.fcm.tgt === T.id && u.fcm.lock, n = shortName(T.name), r = distOf(u, T), g = gunState(u, T); if (!laid) command('target', T.id); if (u.fcm.hold) command('hold', false); BT.tar = T.id;
  if (!knows(u, T)) toast(`${n} is out of sight from here.`); else if (r > u.tab.max) toast(`${n} is out of range: ${(r / 1000).toFixed(1)} km, guns reach ${(u.tab.max / 1000).toFixed(1)}.`);
  else { HX.shotT = S.t; order(S, u.id, {k:'fire'}, true); toast(g.ready ? '' : g.train ? `Guns are training on ${n}.` : g.load ? `Loading: ${g.wait} s.` : 'No turret bears: turn the ship.'); }
  BT.lastUI = 0;
}
// right click or X: guns on the enemy in the middle of the view
function markAhead(){
  const S = BT.S, u = mine(); if (!u) return; if (HARD(S)) return attack(); let e = null;
  if (BT.cam === 'bridge' && BT.eyeRel) e = shipAlong(lookDir(BT.look.cb, BT.look.cp), Math.atan(BT.look.f) * 0.5);
  if (!foeOK(e)){ const b = BT.cam === 'bridge' ? BT.look.cb : camBearing(), off = x => Math.abs(wrapA(Math.atan2(x.x - u.x, x.y - u.y) - b)), l = S.ships.filter(x => foeOK(x) && !x.sinking && off(x) < 0.35).sort((a, c) => off(a) - off(c)); e = l[0]; }
  if (!e) return toast('No enemy where you are looking.'); attack(e);
}
// Shift: the binoculars, straight on the gun target; again: back to the view behind the ship, looking the same way
function gunView(){
  const S = BT.S, L = BT.look, u = S.ships[BT.sel]; if (!u) return;
  if (BT.cam === 'bridge' && L.gl){ const b = L.cb, v = HX.view; setCam('follow'); L.gl = false; CAM.goal = null; CAM.yaw = b + Math.PI / 2; if (v){ CAM.dist = v[0]; CAM.pitch = v[1]; } return; }
  const on = BT.cam === 'bridge', b = on ? L.cb : camBearing(), T = curTarget(), t = T && (!HARD(S) || u.fcm.tgt === T.id) ? T : null; if (BT.plotBig) setCam('plot'); if (!on){ if (BT.cam === 'follow') HX.view = [CAM.dist, CAM.pitch]; setCam('bridge'); }
  const c = t ? Math.atan2(t.x - u.x, t.y - u.y) : b; Object.assign(L, {uid:u.id, h:u.hdg * Math.PI / 180, brg:c, cb:c, pit:-0.005, cp:-0.005, lock:!t ? null : u.fcm.tgt === t.id ? -1 : t.id, gl:true, spot:null, off:null, bk:null});
}
// ---- the mouse as the player's head ----
const canvas3 = () => $('#view');
// never for a finger: held as a mouse, every tap went to the guns
function lockMouse(){
  if (HX.touch || HX.locked || !FULL() || BT.ui !== 'run' || BT.replay) return; const c = canvas3(); HX.want = true; if (HX.noLock || !c.requestPointerLock) return softLock(true);
  try { const q = c.requestPointerLock(); if (q && q.catch){ HX.prom = true; q.catch(err => lockFail(err && err.message)); } } catch(err){ lockFail(err && err.message); }
}
// Refused (some frames never allow it, and browsers pause a moment after Esc): hide the pointer, follow its movement, and go on turning at the window's edge
function lockFail(m){ if (HX.locked) return; if (!/exit/i.test(m || '')) HX.noLock = true; if (HX.want && FULL() && BT.ui === 'run' && !BT.win && !BT.plotBig) softLock(true); }
function softLock(on){ HX.soft = HX.locked = on; HX.edge = null; document.body.classList.toggle('bsoft', on); BT.lastUI = 0; }
function edgeAt(e){ const w = innerWidth, h = innerHeight, x = e.clientX < 28 ? -1 : e.clientX > w - 28 ? 1 : 0, y = e.clientY < 12 ? -1 : e.clientY > h - 12 ? 1 : 0; HX.edge = x || y ? [x, y, performance.now()] : null; }
function edgeTurn(dt){ const q = HX.edge; if (!HX.soft || !q || HX.out && performance.now() - q[2] > 2000) return; HX.nud = 99; HX.nudT = performance.now(); const k = BT.cam === 'bridge' && BT.look.gl ? 500 : 420; lookBy(q[0] * k * dt, q[1] * k * 0.5 * dt); }
const freeSay = () => toast(`The mouse is free. Click the sea or tap ${keyLabel(HX.keys.free)} to look around again.`);
function freeMouse(keep){ if (!keep) HX.want = false; if (HX.soft){ softLock(false); if (!keep && FULL() && BT.S && !BT.S.over) freeSay(); } else if (HX.locked) document.exitPointerLock(); }
function lookBy(dx, dy){
  const k = HX.sens; dx = clamp(dx, -200, 200); dy = clamp(dy, -200, 200);
  if (BT.cam !== 'bridge'){ CAM.goal = null; CAM.yaw += dx * 0.0022 * k; CAM.pitch = clamp(CAM.pitch + dy * 0.0018 * k, CAM.minPitch ?? 0, 1.45); return; }
  const L = BT.look; if (L.lock !== null){ const n = performance.now(); if (n - HX.nudT > 400) HX.nud = 0; HX.nudT = n; HX.nud += Math.abs(dx) + Math.abs(dy); if (HX.nud < 24) return; L.lock = null; L.brg = L.cb; L.pit = L.cp; } // a small nudge doesn't lose the target
  const q = 2 * L.f / viewSize()[1] * 1.2 * k; L.brg = wrapA(L.brg + dx * q); L.pit = clamp(L.pit - dy * q, -1, 0.5);
}
function torpKey(){
  const S = BT.S, u = mine(); if (!u) return; if (S.fort) return toast('There is nothing here for torpedoes.'); const kind = scopeOf(S, u);
  if (kind === 'fleet'){ const T = curTarget() || mainEnemy(S, u); if (T) command('torpAttack', T.id); return toast('Destroyers run in to attack.'); }
  if (!u.torp || !tubesLeft(u)) return toast('No torpedoes left.'); const T = curTarget() || mainEnemy(S, u); if (!T) return toast('No target for torpedoes.');
  const q = torpSolution(u, T, 1), n = shortName(T.name);
  if (q && q.bears && q.n){ command('torpFire', T.id); toast(`Torpedoes away at ${n}.`); } else if (clsOf(u) === 3){ command('torpAttack', T.id); toast(`Running in on ${n}.`); } else toast(!q ? `${n} is out of torpedo reach.` : q.bears ? 'The tubes are loading.' : 'The tubes do not bear: turn the ship.');
}
// the action bar. The number stays with the order even when a ship lacks one of them
function slots(){
  const S = BT.S, u = mine(); if (!u) return []; const l = scopeShips(S, u), T = curTarget(), st = f => l.every(f) ? 'true' : l.some(f) ? 'mixed' : 'false', shell = l.every(x => x.shell === 'HE') ? 'HE' : l.every(x => x.shell === 'AP') ? 'AP' : 'Mixed';
  return [
    TCH() && {k:'gun', ic:'glass', t:'Gun view', on:'' + (BT.cam === 'bridge' && BT.look.gl), tip:'Binoculars on the target, and back'},
    TCH() && (HARD(S) ? {k:'mark', ic:'next', t:'Mark', tip:'Guns on the enemy in the middle of the gun view'} : {k:'next', ic:'next', t:'Next', tip:'Pick the next enemy'}),
    HX.man ? {k:'s1', ic:'atk', t:'Fire', tip:'Fire every loaded turret that bears. Left click does the same'} : {k:'s1', ic:'atk', t:'Attack', on:T && l.every(x => x.fcm.tgt === T.id && x.fcm.lock && !x.fcm.hold) ? 'true' : 'false', tip:'Lay the main guns on the target and open fire'},
    {k:'s2', ic:'auto', t:'Auto fire', on:'' + !HX.man, tip:'The guns fire as they load, instead of when you fire them'},
    (S.set.supply === 'full' || l.some(x => x.two)) && {k:'s3', ic:'shell', t:shell + ' shell', tip:'Change between armor-piercing and high-explosive shell'},
    {k:'s4', ic:'smoke', t:'Smoke', on:st(x => x.smoke), tip:'Make smoke, or stop'},
    {k:'s5', ic:'away', t:'Turn away', tip:'Turn 90° away from the nearest enemy'},
    l.some(x => x.leader !== null) && {k:'s6', ic:'line', t:'Rejoin', off:!l.some(x => canRejoin(S, x)), tip:'Rejoin the line. The leader is followed until you steer'},
    {k:'s7', ic:'cap', t:'Captain', on:st(x => x.discretion), tip:'The captain maneuvers until you order a course or speed'},
    !S.fort && l.some(x => x.torp) && {k:'s8', ic:'torp', t:'Torpedoes', off:!l.some(x => tubesLeft(x)), tip:'Fire torpedoes at the target. Destroyers run in first'},
    S.set.aircraft === 'standard' && l.some(x => x.planes.state !== 'none') && {k:'s9', ic:'plane', t:'Spotter', off:!l.some(x => x.planes.state === 'deck' && x.planes.n > 0), tip:'Launch a spotting plane'},
    S.night && {k:'s10', ic:'lamp', t:'Lights', on:st(x => x.lights), tip:'Searchlights'}].filter(Boolean);
}
function hxDo(a, e){
  const S = BT.S, u = mine(), l = u ? scopeShips(S, u) : [], flip = (k, f) => { if (u) command(k, !l.every(f)); };
  if (a === 's5' || a === 'pause'){ const b = !$('#bAlert').hidden && !BT.replay && $(`#bAlert [data-bal="${a === 's5' ? 'away' : 'ok'}"]`); if (b){ b.click(); BT.lastUI = 0; return; } }
  if (a === 'fwd' || a === 'back') engine(a === 'fwd' ? 1 : -1);
  else if (a === 'gun') gunView();
  else if (a === 'free'){ if (HX.locked) freeMouse(); else { hxWin(''); if (BT.plotBig) setCam('plot'); lockMouse(); } }
  else if (a === 'mark') markAhead();
  else if (a === 'more') document.body.classList.toggle('hxmore');
  else if (a === 'all') HX.all = !HX.all;
  else if (a === 'pow') setPower([10, 15, 20].find(v => v > BT.look.mag + 0.4) || 7);
  else if (a === 'next') nextEnemy(e && e.shiftKey ? -1 : 1);
  else if (a === 's1') fireGuns();
  else if (a === 's2'){ HX.man = !HX.man; LS.set('bsd.clickFire', HX.man); toast(HX.man ? 'You fire the main guns.' : 'The main guns fire as they load.'); }
  else if (a === 'cease') flip('hold', x => x.fcm.hold);
  else if (a === 's3'){ if (u && (S.set.supply === 'full' || l.some(x => x.two))) command('shell', l.every(x => x.shell === 'AP') ? 'HE' : 'AP'); }
  else if (a === 's4') flip('smoke', x => x.smoke);
  else if (a === 's5'){ if (u) command('turnAway'); }
  else if (a === 's6'){ if (u && l.some(x => canRejoin(S, x))) command('rejoin'); }
  else if (a === 's7') flip('discretion', x => x.discretion);
  else if (a === 's8') torpKey();
  else if (a === 's9'){ if (u && S.set.aircraft === 'standard' && l.some(x => x.planes.state === 'deck' && x.planes.n > 0)) command('launch'); }
  else if (a === 's10'){ if (S.night) flip('lights', x => x.lights); }
  else if (a === 'p45' || a === 's45'){ if (u) command('turn', a === 'p45' ? -45 : 45); }
  else if (a === 'full'){ if (u) command('speed', Math.ceil(Math.max(...guides(S, u).map(x => x.vmax0), u.vmax0) / KN)); }
  else if (a === 'prevShip' || a === 'nextShip') stepShip(a === 'nextShip' ? 1 : -1);
  else if (['orders', 'ship', 'log', 'fleet', 'view', 'menu', 'keys'].includes(a)) hxWin(a);
  else if (a === 'map') setCam('plot');
  else if (a === 'names') setCam('labels');
  else if (a === 'glass') raiseGlass(BT.cam !== 'bridge' || !BT.look.gl);
  else if (a === 'gaze') lookTarget();
  else if (a === 'pause') BT.paused = !BT.paused;
  else if (a === 'slower' || a === 'faster'){ const i = SPEEDS.indexOf(BT.speed); BT.speed = SPEEDS[clamp(i + (a === 'faster' ? 1 : -1), 0, SPEEDS.length - 1)]; }
  else if (a === 'mute'){ SND.opt.on = !SND.opt.on; SND.save(); toast(SND.opt.on ? 'Sound on' : 'Sound off'); }
  else if (a === 'screen'){ if (document.fullscreenElement) document.exitFullscreen(); else { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p) p.catch(() => toast('Full screen is not allowed here.')); else toast('Full screen is not available here.'); } }
  else if (a === 'leave') return leaveBattle(); else if (a === 'close') hxWin('');
  else if (a === 'keys0'){ HX.keys = Object.assign({}, KEYS0); LS.set('bsd.keys2', HX.keys); HX.bind = null; HX.html.clear(); keysHTML(); }
  else if (a === 'hint'){ $('#hxHint').hidden = true; LS.set('bsd.hudHint3', 1); BT.paused = false; if (e && e.type === 'click') lockMouse(); }
  if (HX.locked && (BT.win || BT.plotBig)) freeMouse(true); else if (HX.want && !HX.locked && !BT.win && !BT.plotBig && ['orders', 'ship', 'log', 'fleet', 'view', 'menu', 'keys', 'map', 'close'].includes(a)) lockMouse();
  if (a !== 'more') document.body.classList.remove('hxmore'); BT.lastUI = 0; updateBattlePanel(true);
}
const WIN_T = {orders:'Orders', ship:'Condition', log:'Log', fleet:'Fleet', menu:'Menu', keys:'Keys'};
// one window at a time; the same button or Esc closes it
function hxWin(w){ BT.win = w && BT.win !== w ? w : ''; HX.bind = null; const b = document.body; if (BT.win) b.dataset.bwin = BT.win; else delete b.dataset.bwin; if (BT.win === 'keys') keysHTML(); hxTitle(); $('#bbody').scrollTop = 0; }
function hxTitle(){ const S = BT.S, u = S && S.ships[BT.sel], el = $('#bwT'); if (!el || !u) return; const n = shortName(u.name), t = BT.win === 'orders' ? 'Orders: ' + ({ship:n, div:n + "'s division", fleet:'whole fleet'}[scopeOf(S, u)]) : BT.win === 'ship' ? n : WIN_T[BT.win] || ''; if (el.textContent !== t) el.textContent = t; }
function keysHTML(){ const el = $('#bKeys'); if (el) el.innerHTML = `<div class="note" style="margin-top:12px;display:block">Click a key, then press the new one. Arrow keys always steer. The mouse looks around; left click fires, right click lays the guns on the enemy you look at.</div><div class="f" style="margin-top:12px"><label for="hxSens">Mouse speed <output>${Math.round(HX.sens * 100)}%</output></label><input type="range" id="hxSens" min="0.3" max="3" step="0.1" value="${HX.sens}"></div><div class="keys">${Object.keys(KEYS0).map(a => `<div><span>${KEY_NAME[a]}</span><button class="btn sm" data-hbind="${a}" aria-pressed="${HX.bind === a}">${HX.bind === a ? 'Press a key' : esc(keyLabel(HX.keys[a]))}</button></div>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn sm" data-hx="keys0">Back to the usual keys</button></div>`; }

// ---- helm: hold for rudder, engine orders by steps. The ship answers as slowly as ever ----
const camBearing = () => CAM.yaw - Math.PI / 2; // true bearing the camera looks along, radians
const behind = u => { CAM.yaw = u.hdg * Math.PI / 180 + Math.PI / 2; CAM.pitch = 0.2; };
function hold(a, on){ if (on){ if (HX.held.has(a) || !mine()) return; HX.held.clear(); HX.held.add(a); command('rudder', a === 'left' ? -1 : 1); } else if (HX.held.delete(a) && mine()) command('rudder', 0); BT.lastUI = 0; }
const helmBase = u => { const S = BT.S, gs = guides(S, u), g = gs.includes(guideOf(S, u)) || !gs.length ? u : gs[0]; return g; };
const ENG = ['Stop', '¼', '½', '¾', 'Full'];
const engMax = u => Math.ceil(helmBase(u).vmax0 / KN), engAt = (u, v) => v / engMax(u) * 4;
function engine(d){ const u = mine(); if (!u) return; const q = engAt(u, helmBase(u).ordV), n = clamp(d > 0 ? Math.floor(q + 0.15) + 1 : Math.ceil(q - 0.15) - 1, 0, 4); command('speed', Math.round(engMax(u) * n / 4)); toast(n ? `${['', 'One quarter', 'Half', 'Three quarters', 'Full'][n]} ahead` : 'Stop engines'); }
function helmTick(ts){
  edgeTurn(clamp((ts - HX.t) / 1000, 0, 0.1)); HX.t = ts; const S = BT.S, u = mine(), id = u && HX.man && !u.target ? u.id : -1;
  // the ship you command waits for your click; one you leave goes back to firing as she loads
  if (!BT.replay && !S.over && id !== HX.manId){ const o = S.ships[HX.manId]; if (o && alive(o)) order(S, o.id, {k:'manual', v:0}, true); if (id >= 0) order(S, id, {k:'manual', v:1}, true); HX.manId = id; }
  if (HX.locked && (S.over || BT.replay || BT.win || BT.plotBig)) freeMouse(true);
  if (!HX.held.size) return; if (!u){ HX.held.clear(); return; } const sg = HX.held.has('left') ? -1 : 1; if (guides(S, u).some(x => sg * n180(x.ordC - x.hdg) < 45)) command('rudder', sg); // keep the rudder over
}

// ---- which ship is under the pointer: her name plate first, then her hull ----
function pickShip(cx, cy){
  const S = BT.S, P = BT.pick, r = R.gl.canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top; if (!P) return null;
  if (BT.labels) for (const [id, px, py, w] of BT.plates || []) if (Math.abs(px - x) < w + 4 && y > py - 26 && y < py + 6) return S.ships[id];
  const V = P.VP, scr = p => { const w = V[3] * p[0] + V[7] * p[1] + V[11] * p[2] + V[15]; return w <= 0 ? null : [((V[0] * p[0] + V[4] * p[1] + V[8] * p[2] + V[12]) / w * 0.5 + 0.5) * P.w, (1 - ((V[1] * p[0] + V[5] * p[1] + V[9] * p[2] + V[13]) / w * 0.5 + 0.5)) * P.h]; };
  let best = null, bd = HX.touch ? 28 : 16; for (const e of P.ents){ const u = e.u; if (!alive(u) || !knowsAny(S, u)) continue; const h = u.hdg * Math.PI / 180, k = u.L / 2, y0 = u.fort ? u.fort.z : 10, q = s => scr([e.ctr[0] + Math.sin(h) * k * s, y0, e.ctr[2] - Math.cos(h) * k * s]), a = q(1), b = q(-1), c = q(0), top = scr([e.ctr[0], y0 + 20, e.ctr[2]]); if (!a || !b || !c || !top) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) - Math.abs(top[1] - c[1]) * 0.7; if (d < bd){ bd = d; best = u; } }
  return best;
}
// left click picks, right click attacks; a click on your own ship takes command of her
function clickSea(cx, cy, right){
  const S = BT.S, e = pickShip(cx, cy); if (!e) return; if (e.side === S.player){ if (!right && e.id !== BT.sel){ BT.sel = e.id; updateBattlePanel(true); } return; }
  if (HARD(S)) return toast('Full Simulation: put her in the middle of the binoculars, or mark her on the plot.'); const again = BT.tar === e.id; BT.tar = e.id; BT.lastUI = 0; if (right) attack(e); else if (again) fireGuns();
}

// ---- drawing the HUD ----
function hxBuild(){
  HX.html.clear(); HX.held.clear(); const el = $('#bhx');
  el.innerHTML = `<div id="hxUnits"><div class="hxf" id="hxMe"></div><div class="hxf" id="hxTar"></div></div><div class="hxf" id="hxFleet"></div>
    <div class="hxf" id="hxMap"><canvas id="bMini" aria-label="Tactical plot. Click a ship to pick her, right click an enemy to attack"></canvas><div id="hxZoom"><button data-pz="1.4" aria-label="Zoom the plot in">+</button><button data-pz="0.7" aria-label="Zoom the plot out">−</button></div><div id="hxTime"></div></div>
    <div class="hxf" id="hxLog" title="Open the log"></div><button id="hxX" data-hx="map">Close plot</button>
    <div id="hxRow"><div class="hxf" id="hxHelm"></div><div class="hxf" id="hxBar" role="toolbar" aria-label="Orders"></div><div class="hxf" id="hxMicro"></div></div>
    <div id="hxPad"><div id="hxNow"></div><button class="u" data-hx="fwd" aria-label="Engines, one step up">${hxIc.up}</button><button class="l" data-hold="left" aria-label="Rudder to port: hold">${BI.port}</button><i class="m"></i><button class="r" data-hold="right" aria-label="Rudder to starboard: hold">${BI.stbd}</button><button class="d" data-hx="back" aria-label="Engines, one step down">${hxIc.dn}</button></div>
    <div id="hxGun"><button class="f" data-hx="s1"><span>Fire</span><small></small></button><button class="g" data-hx="gun">${hxIc.glass}Guns</button>${HARD(BT.S) ? `<button class="n" data-hx="mark">${hxIc.next}Mark</button>` : `<button class="n" data-hx="next">${hxIc.next}Next</button>`}<button class="p" data-hx="pow" aria-label="Binocular power"></button></div>
    <div class="hxz" id="hxZ"><button data-pz="1.4" aria-label="Zoom the plot in">+</button><button data-pz="0.7" aria-label="Zoom the plot out">−</button></div>
    <div id="hxMsg" role="status"></div><div class="hxf" id="hxHint" hidden></div>`;
  if (!LS.get('bsd.hudHint3', 0) && !BT.replay){ const h = $('#hxHint'), H = HARD(BT.S), k = a => keyLabel(HX.keys[a]); h.hidden = false; BT.paused = true;
    const row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`, pad = PLAND();
    h.innerHTML = TCH() ? `<b>At the helm</b><table><tbody>${row('‹ ›', 'Hold for rudder. Let go and she steadies')}${row(pad ? 'Up, down' : 'Speed arrows', 'Engines, a step at a time')}${row('Drag', 'Look around. Pinch to zoom')}${H ? row('Mark', 'Guns on the enemy in the middle of the gun view') : row('Tap an enemy', `Pick her, or press Next`)}${row(pad ? 'Guns' : 'Gun view', 'Binoculars on the target, and back')}${row('Fire', 'Every loaded turret that bears. Fire control works out the lead')}${ownLive(BT.S).length > 1 ? row(pad ? 'Your ship’s name' : 'Fleet', 'Command another of your ships') : ''}</tbody></table><button data-hx="hint">Take the helm</button>` : `<b>At the helm</b><table><tbody><tr><td>${k('fwd')} ${k('back')}</td><td>Engines, a step at a time</td></tr><tr><td>${k('left')} ${k('right')}</td><td>Hold for rudder. Let go and she steadies</td></tr><tr><td>Mouse</td><td>Look around. Tap ${k('free')} to free the pointer</td></tr><tr><td>${k('gun')}</td><td>Gun view, and back</td></tr>${H ? '' : `<tr><td>${k('next')}</td><td>Pick an enemy</td></tr>`}<tr><td>${k('mark')} or right click</td><td>Guns on the enemy you look at${H ? ', in the middle of the gun view' : ''}</td></tr><tr><td>Left click</td><td>Fire. Fire control works out the lead</td></tr>${ownLive(BT.S).length > 1 ? `<tr><td>${k('prevShip')} ${k('nextShip')}</td><td>Command another of your ships</td></tr>` : ''}</tbody></table><button data-hx="hint">Take the helm</button>`; }
}
// the thumb controls keep their elements, so a press is never cut off by a redraw
function padDraw(u, own){
  const S = BT.S, m = mine(), g = m ? helmBase(m) : u, q = m ? engAt(u, g.ordV) : 0, st = m && Math.abs(q - Math.round(q)) < 0.15 ? ENG[clamp(Math.round(q), 0, 4)] : '', oc = Math.round(n360(g.ordC)) % 360, put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; }, cls = (el, c, on) => el && el.classList.toggle(c, !!on);
  hxPut('hxNow', own || knowsAny(S, u) ? `${Math.round(u.hdg) % 360}°${m && !HX.held.size && Math.abs(n180(oc - u.hdg)) > 2 ? ` <span>to ${oc}°</span>` : ''} · ${(u.v / KN).toFixed(1)} kn${st ? ` <span>${st}</span>` : ''}` : '');
  const pad = $('#hxPad'), gun = $('#hxGun'); for (const b of pad.querySelectorAll('button')){ cls(b, 'off', !m); cls(b, 'on', b.dataset.hold && HX.held.has(b.dataset.hold)); }
  const f = gun.querySelector('.f'), s = m && !u.target ? gunState(u, curTarget()) : null; for (const b of gun.querySelectorAll('.f,.n')) cls(b, 'off', !m);
  cls(f, 'rdy', s && s.ready && curTarget()); cls(f, 'wait', s && !s.ready && (s.train || s.load)); put(f.querySelector('small'), !s ? '' : !curTarget() ? 'No target' : !HX.man ? 'Auto' : s.ready ? `${s.ready} ready` : s.train ? 'Training' : s.load ? `${s.wait} s` : 'No arc');
  cls(gun.querySelector('.g'), 'on', BT.cam === 'bridge' && BT.look.gl); put(gun.querySelector('.p'), Math.round(BT.look.mag) + '×');
}
function hxDraw(){
  const S = BT.S, u = S.ships[BT.sel]; if (!u) return; const own = u.side === S.player, seen = own || knowsAny(S, u), bar = (v, c) => `<span class="dbar ${c ?? wear3(v)}"><i style="width:${Math.round(clamp(v, 0, 1) * 100)}%"></i></span>`;
  const state = x => x.sunk ? 'Sunk' : x.sinking ? 'Sinking' : x.dmg.out ? x.fort ? 'Silenced' : 'Wrecked' : x.dmg.fires.length ? 'On fire' : x.brokeOff ? 'Breaking off' : '';
  { const v = 1 - shipState(u), ok = u.turrets.filter(t => t.ok === 'ok'), gs = gunState(u, own ? curTarget() : null), wait = gs.wait;
    hxPut('hxMe', `<div class="hxn"><b>${esc(shortName(u.name))}</b><span>${seen ? Math.round(clamp(v, 0, 1) * 100) + '%' : ''}</span></div>${bar(v)}<div class="hxs"><span>${state(u) || esc(u.cls || '')}</span><span>${!own || u.target ? '' : !ok.length ? 'Guns out' : u.fcm.hold ? 'Holding fire' : gs.train && !gs.ready ? 'Guns training' : !gs.ready && !gs.load ? 'No turret bears' : gs.ready ? `${gs.ready} of ${u.turrets.length} ready` : `Loading ${Math.ceil(wait)} s`}</span></div>${own && !u.target ? `<div class="hxg" aria-hidden="true">${gs.l.map(q => `<i class="${q.k}"><b style="width:${Math.round(q.v * 20) * 5}%"></b></i>`).join('')}</div>` : ''}${S.fort ? goalHTML(S) : stopShip(S) ? stopHTML(S) : ''}`); }
  const T = curTarget(); if (!T) hxPut('hxTar', airBoxHTML(S, u)); else { const H = HARD(S), v = 1 - shipState(T), on = own && u.fcm.tgt === T.id, q = on && S.set.gunnery !== 'simple' ? u.fcm.q : null, r = distOf(u, T);
    hxPut('hxTar', `<div class="hxn"><b>${esc(shortName(T.name))}</b><span>${(r / 1000).toFixed(1)} km</span></div>${H ? '' : bar(v)}<div class="hxs"><span>${state(T) || esc(T.cls || '')}</span><span>${!own ? '' : !on ? r > u.tab.max ? 'Out of range' : 'Not under fire' : u.fcm.hold ? 'Holding fire' : r > u.tab.max ? 'Out of range' : q === null ? 'Guns on her' : u.fcm.lastStraddle ? 'Straddling' : `Aim ${Math.round(q * 100)}%`}</span></div>${q === null ? '' : bar(q / 0.85, 'aim')}${T.fort && !H && !T.fort.simple ? `<div class="hxg" title="${T.turrets.map(t => `Gun ${t.i + 1}: ${gunWord(t)}`).join('. ')}">${T.turrets.map(t => `<i class="${t.ok === 'out' ? 'out' : t.ok === 'jam' ? 'train' : 'load'}"><b style="width:100%"></b></i>`).join('')}</div>` : ''}`); }
  { const l = S.ships.filter(x => x.side === S.player), sc = own && !BT.replay ? scopesFor(S, u) : [], k = own ? scopeOf(S, u) : 'ship';
    hxPut('hxFleet', l.length < 2 ? '' : `<h4><span>${esc(S.sc.sides[S.player].name)}</span><span>${keyLabel(HX.keys.prevShip)} ${keyLabel(HX.keys.nextShip)}</span></h4>${l.map(x => { const v = 1 - shipState(x), st = state(x); return `<button class="fleet ${x.sunk || x.sinking ? 'lost' : ''} ${x.id === BT.sel ? 'cur' : ''}" data-bsel="${x.id}" aria-pressed="${x.id === BT.sel}"><span>${esc(shortName(x.name))}</span><small>${st}</small>${bar(v)}</button>`; }).join('')}${sc.length > 1 ? `<div class="hxseg" role="group" aria-label="Orders go to">${sc.map(q => `<button data-bscope="${q}" aria-pressed="${q === k}">${{ship:'This ship', div:'Division', fleet:'Fleet'}[q]}</button>`).join('')}</div>` : ''}`); }
  hxPut('hxTime', `<b>${fmtClock(S.sc.start, S.t)}</b><button data-hx="slower" aria-label="Slower" title="Slower (${keyLabel(HX.keys.slower)})">−</button><span>${BT.speed}×</span><button data-hx="faster" aria-label="Faster" title="Faster (${keyLabel(HX.keys.faster)})">+</button><button data-hx="pause" aria-label="${BT.paused ? 'Go on' : 'Pause'}" title="${BT.paused ? 'Go on' : 'Pause'} (${keyLabel(HX.keys.pause)})">${BT.paused ? hxIc.play : BI.pause}</button><button class="mo" data-hx="more" aria-label="Orders, ship, plot, view and menu">${hxIc.more}</button>`);
  hxPut('hxLog', S.log.slice(-6).map(l => `<p class="${l.kind}"><small>${fmtClock(S.sc.start, l.t).slice(0, 5)}</small> ${esc(l.text)}</p>`).join(''));
  { const m = mine(), g = m ? helmBase(m) : u, oc = Math.round(n360(g.ordC)) % 360, hd = Math.round(u.hdg) % 360, kn = u.v / KN, rd = Math.round(u.rud), tc = m && !HX.held.size && Math.abs(n180(oc - u.hdg)) > 2, q = m ? engAt(u, g.ordV) : 0, st = Math.abs(q - Math.round(q)) < 0.15 ? ENG[clamp(Math.round(q), 0, 4)] : '', d = m ? '' : 'disabled', B = (a, i, l) => `<button data-h${a === 'left' || a === 'right' ? 'old' : 'x'}="${a}" ${d} aria-label="${l}" title="${l}">${i}${kb(a)}</button>`;
    hxPut('hxHelm', seen ? `<div class="hxh">${B('left', BI.port, 'Rudder to port: hold')}<div>Course<b>${hd}°</b><span class="to">${tc ? `to ${oc}°` : m && Math.abs(rd) > 1 ? `${rd < 0 ? 'port' : 'stbd'} ${Math.abs(rd)}°` : '&nbsp;'}</span></div>${B('right', BI.stbd, 'Rudder to starboard: hold')}</div><div class="hxh">${B('back', hxIc.dn, 'Engines, one step down')}<div>Speed<b>${kn.toFixed(1)}</b><span class="to">${m ? `${st && st !== 'Stop' ? st + ' · ' + Math.round(g.ordV) : st || Math.round(g.ordV) + ' kn'}` : '<span style="color:var(--muted)">kn</span>'}</span></div>${B('fwd', hxIc.up, 'Engines, one step up')}</div>` : ''); }
  if (PLAND()) padDraw(u, own);
  { let l = slots(); if (PLAND()){ l = l.filter(q => !['s1', 'gun', 'mark', 'next'].includes(q.k)); const n = Math.max(2, Math.floor((innerWidth - 384) / 56)); if (l.length > n){ const rest = l.slice(n - 1); l = [...(HX.all ? l : l.slice(0, n - 1)), {k:'all', ic:'dots', t:HX.all ? 'Fewer' : 'More', on:!HX.all && rest.some(q => q.on === 'true') ? 'mixed' : '', tip:'The other orders'}]; } }
    hxPut('hxBar', l.length ? l.map(q => `<button data-hx="${q.k}" ${q.on ? `aria-pressed="${q.on}"` : ''} ${q.off ? 'disabled' : ''} title="${q.tip}">${kb(q.k)}${hxIc[q.ic]}${q.t}</button>`).join('') : `<p>${BT.replay ? 'Replay: orders are played back from the record.' : S.over ? 'The battle is over.' : u.side === S.player ? 'She is lost. Pick another ship.' : 'An enemy ship.'}</p>`); }
  hxPut('hxMicro', [['fleet', 'Fleet', 'nar'], ['orders', 'Orders'], ['ship', 'Ship'], ['map', 'Plot'], ['view', 'View'], ['menu', 'Menu']].filter(q => q[0] !== 'fleet' || S.ships.filter(x => x.side === S.player).length > 1).map(([a, t, c]) => `<button class="${c || ''}" data-hx="${a}" aria-pressed="${a === 'map' ? !!BT.plotBig : BT.win === a}">${t}${a === 'menu' ? '<kbd>Esc</kbd>' : kb(a)}</button>`).join(''));
  document.body.classList.toggle('bmap', !!BT.plotBig); hxTitle();
  const c = R.gl.canvas.getBoundingClientRect(); HX.rects = ['hxMe', 'hxTar', 'hxFleet', 'hxMap', 'hxLog', 'hxHelm', 'hxBar', 'hxMicro', 'hxPad', 'hxGun'].map(i => $('#' + i).getBoundingClientRect()).filter(r => r.width > 1).map(r => [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top]);
}
function wireHUD(){
  const sv = LS.get('bsd.keys2', null); if (sv) for (const k in KEYS0) if (typeof sv[k] === 'string') HX.keys[k] = sv[k];
  HX.man = LS.get('bsd.clickFire', true) !== false; HX.sens = clamp(+LS.get('bsd.mouse', 1) || 1, 0.3, 3);
  const hx = $('#bhx'), st = $('#stage'), cv = $('#view'), tb = $('#bbody');
  const act = e => { const b = e.target.closest('button,#hxLog,#bMini,#hxMe,#hxTar'); if (!b || !BT.S) return;
    if (b.id === 'hxMe' || b.id === 'hxTar'){ if (TCH()) hxDo(b.id === 'hxTar' ? HARD(BT.S) ? 'gun' : 'next' : BT.S.ships.filter(x => x.side === BT.S.player).length > 1 ? 'fleet' : 'ship'); return; }
    if (e.detail > 0 && HX.tb && b.dataset.hx === HX.tb){ HX.tb = null; return; } if (b.id === 'bMini' && PLAND()) return hxDo('map');
    if (b.id === 'bMini') return plotClick(b, e); if (b.id === 'hxLog') return hxDo('log');
    if (b.dataset.hx) hxDo(b.dataset.hx, e); else if (b.dataset.bsel !== undefined){ BT.sel = +b.dataset.bsel; updateBattlePanel(true); BT.lastUI = 0; } else if (b.dataset.bscope){ BT.scope = b.dataset.bscope; updateBattlePanel(true); BT.lastUI = 0; } else if (b.dataset.pz) BT.plotZoom = clamp(BT.plotZoom * b.dataset.pz, 0.3, 12);
    if (e.detail > 0) b.blur(); };
  hx.addEventListener('pointerdown', e => { HX.down = true; HX.tb = null; const b = e.target.closest('[data-hold]'); if (b && !b.disabled && e.button === 0){ e.preventDefault(); HX.btn = b.dataset.hold; HX.btnId = e.pointerId; HX.pad = b.closest('#hxPad'); hold(HX.btn, true); HX.down = false; return; }
    // a browser makes no click of a second finger, so these answer to the press. The click that may follow is dropped in act
    const q = e.pointerType === 'touch' && e.target.closest('#hxPad button,#hxGun button,#hxBar button,#hxHelm button'); if (q && !q.disabled && BT.S){ HX.down = false; HX.tb = q.dataset.hx; hxDo(q.dataset.hx); } });
  // the thumb may slide from one side of the pad to the other
  window.addEventListener('pointermove', e => { if (!HX.btn || !HX.pad || e.pointerId !== HX.btnId) return; const r = HX.pad.querySelector('.m').getBoundingClientRect(), a = e.clientX < r.left ? 'left' : e.clientX > r.right ? 'right' : HX.btn; if (a !== HX.btn){ HX.btn = a; hold(a, true); } }, true);
  const up = e => { if (HX.btn && e.pointerId === HX.btnId){ hold(HX.btn, false); HX.btn = null; } if (HX.down) setTimeout(() => { HX.down = false; }); }; window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
  hx.addEventListener('click', act); hx.addEventListener('contextmenu', e => e.preventDefault());
  hx.addEventListener('keydown', e => { const b = e.target.closest('[data-hold]'); if (b && e.key === 'Enter' && !e.repeat){ if (mine()) command('turn', b.dataset.hold === 'left' ? -10 : 10); BT.lastUI = 0; } });
  tb.addEventListener('click', e => { if (!FULL()) return; const b = e.target.closest('button'); if (!b) return; if (b.dataset.hx) hxDo(b.dataset.hx, e); else if (b.dataset.hbind){ HX.bind = HX.bind === b.dataset.hbind ? null : b.dataset.hbind; keysHTML(); } if (e.detail > 0) b.blur(); });
  for (const id of ['bplotBig', 'bMini']) document.addEventListener('contextmenu', e => { if (e.target.id !== id || !FULL()) return; e.preventDefault(); plotClick(e.target, e, true); });
  hx.addEventListener('wheel', e => { if (e.target.id !== 'bMini') return; e.preventDefault(); BT.plotZoom = clamp(BT.plotZoom * Math.pow(1.0015, -e.deltaY), 0.3, 12); }, {passive:false});
  tb.addEventListener('input', e => { if (e.target.id !== 'hxSens') return; HX.sens = +e.target.value; LS.set('bsd.mouse', HX.sens); e.target.parentNode.querySelector('output').textContent = Math.round(HX.sens * 100) + '%'; });
  // pointer locked: the mouse turns the head and its buttons work the guns. Nothing else on the page sees these events
  document.addEventListener('pointerlockchange', () => { if (HX.soft) return; const was = HX.locked; HX.locked = document.pointerLockElement === cv; if (!HX.locked && was){ if (BT.S && BT.ui === 'run' && !BT.win && !BT.plotBig){ HX.want = false; if (!BT.S.over) freeSay(); } } BT.lastUI = 0; });
  document.addEventListener('pointerlockerror', () => { if (!HX.prom) lockFail(''); });
  // before the locked mouse gets it: a finger lets the mouse go
  document.addEventListener('pointerdown', e => { HX.touch = e.pointerType === 'touch'; if (HX.touch && HX.locked){ HX.want = false; if (HX.soft) softLock(false); else { HX.locked = false; document.exitPointerLock(); } } }, true);
  const held = (t, f) => document.addEventListener(t, e => { if (!HX.locked || !e.isTrusted) return; e.stopImmediatePropagation(); if (t !== 'pointermove') e.preventDefault(); if (f && BT.S) f(e); }, true);
  held('pointermove', e => { lookBy(e.movementX || 0, e.movementY || 0); if (HX.soft){ HX.out = false; edgeAt(e); } }); document.documentElement.addEventListener('pointerleave', () => { HX.out = true; }); held('pointerdown', e => { if (e.button === 0) fireGuns(); else if (e.button === 2) markAhead(); }); held('pointerup'); held('click'); held('contextmenu');
  // with several buttons down the browser sends only moves for the later ones
  document.addEventListener('mousedown', e => { if (!HX.locked) return; e.stopImmediatePropagation(); e.preventDefault(); if (BT.S && e.buttons & (e.buttons - 1)){ if (e.button === 0) fireGuns(); else if (e.button === 2) markAhead(); } }, true);
  // pointer free: a click on the sea locks it again
  let c0 = null; document.addEventListener('pointerdown', e => { HX.tapK = null; c0 = !HX.locked && e.target === cv && FULL() && e.pointerType === 'mouse' && e.button === 0 && !e.ctrlKey ? [e.clientX, e.clientY, e.timeStamp] : null; }, true);
  document.addEventListener('pointerup', e => { const c = c0; c0 = null; if (!c || !BT.S || !FULL() || BT.S.over || Math.hypot(e.clientX - c[0], e.clientY - c[1]) > 5 || e.timeStamp - c[2] > 500) return; const q = BT.cam === 'bridge' ? null : pickShip(e.clientX, e.clientY); if (!q || q.side !== BT.S.player || q.id === BT.sel){ if (BT.win) hxWin(''); lockMouse(); } }, true);
  // the sea with a free pointer: click to pick, right click to lay the guns, drag with either button to look
  let p = null; const on = e => e.target === cv && FULL() && BT.S && BT.cam !== 'bridge';
  st.addEventListener('pointerdown', e => { if (!on(e)) return; if (p){ p = null; return; } const f = document.activeElement; if (f && f !== document.body) f.blur(); if (BT.win === 'view' && TCH()) hxDo('close'); document.body.classList.remove('hxmore'); p = {id:e.pointerId, b:e.ctrlKey ? 2 : e.button, x:e.clientX, y:e.clientY, m:0, t:e.timeStamp}; if (p.b === 2){ e.stopPropagation(); e.preventDefault(); CAM.goal = null; try { cv.setPointerCapture(e.pointerId); } catch(err){} } }, true);
  st.addEventListener('pointermove', e => { if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.m += Math.abs(dx) + Math.abs(dy); if (p.b !== 2) return;
    e.stopPropagation(); if (p.m < 6) return; CAM.yaw += dx * 0.006; CAM.pitch = clamp(CAM.pitch + dy * 0.005, CAM.minPitch ?? 0, 1.45); }, true);
  const end = e => { if (!p || p.id !== e.pointerId) return; const q = p; p = null; if (q.b === 2) e.stopPropagation();
    if (e.type === 'pointerup' && q.m < slop(e) && e.timeStamp - q.t < 500 && BT.S) clickSea(e.clientX, e.clientY, q.b === 2); };
  st.addEventListener('pointerup', end, true); st.addEventListener('pointercancel', end, true);
  // scroll all the way in: the bridge. Scroll out there without the binoculars: back behind the ship
  st.addEventListener('wheel', e => { if (e.target !== cv || !FULL() || !BT.S) return; const u = BT.S.ships[BT.sel], ready = e.timeStamp - HX.wheel > 700; if (!u) return;
    if (BT.cam === 'follow' && e.deltaY < 0 && CAM.dist < 16 && ready){ HX.wheel = e.timeStamp; e.stopPropagation(); e.preventDefault(); setCam('bridge'); }
    else if (BT.cam === 'bridge' && !BT.look.gl && e.deltaY > 0 && ready){ HX.wheel = e.timeStamp; e.preventDefault(); setCam('follow'); CAM.dist = u.L * 0.6; } }, {passive:false, capture:true});
  // keys
  document.addEventListener('keydown', e => { if (!BT.active || !BT.S || BT.ui !== 'run' || !FULL()) return; const f = document.activeElement, k = keyOf(e), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (HX.bind){ eat(); if (['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return; if (k !== 'Escape' && !ARROWS[k]){ const old = Object.keys(HX.keys).find(a => HX.keys[a] === k); if (old) HX.keys[old] = HX.keys[HX.bind]; HX.keys[HX.bind] = k; LS.set('bsd.keys2', HX.keys); HX.html.clear(); } HX.bind = null; return keysHTML(); }
    if (k === 'Shift' || k === 'Control'){ if (!e.repeat) HX.tapK = k; return; } HX.tapK = null;
    if (e.altKey && e.code === 'KeyZ'){ eat(); const h = document.body.classList.toggle('bhide'); return toast(h ? 'Everything is hidden. Alt+Z or Esc brings it back.' : ''); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'Escape'){ eat(); if (HX.soft) return freeMouse(); if (['INPUT', 'TEXTAREA', 'SELECT'].includes(f.tagName)) f.blur(); if (document.body.classList.contains('bhide')) document.body.classList.remove('bhide'); else if (!$('#hxHint').hidden) hxDo('hint'); else if (BT.plotBig) hxDo('map'); else if (BT.win) hxDo(BT.win); else if (BT.look.gl && BT.cam === 'bridge') hxDo('glass'); else if (foeOK(BT.S.ships[BT.tar])) BT.tar = null; else { hxDo('menu'); $('#bbody .bwh button').focus({preventScroll:true}); } BT.lastUI = 0; return; }
    if (f.tagName === 'TEXTAREA' || f.tagName === 'SELECT' || f.tagName === 'INPUT' && f.type !== 'checkbox' && (f.type !== 'range' || ARROWS[k])) return;
    if ((k === 'Tab' || k === ' ') && f !== document.body && f !== cv && (tb.contains(f) || hx.contains(f) || $('#bcams').contains(f) || $('#bAlert').contains(f))) return;
    const a = ARROWS[k] || Object.keys(HX.keys).find(q => HX.keys[q] === k); if (!a) return; eat();
    if (a === 'left' || a === 'right') return hold(a, true); if (!e.repeat || a === 'next') hxDo(a, e); }, true);
  document.addEventListener('keyup', e => { const tk = keyOf(e); if (tk === 'Shift' || tk === 'Control'){ const a = HX.tapK === tk && Object.keys(HX.keys).find(q => HX.keys[q] === tk); HX.tapK = null; if (a && BT.active && BT.S && BT.ui === 'run' && FULL() && !HX.bind && $('#hxHint').hidden && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) hxDo(a, e); return; } const k = keyOf(e), a = ARROWS[k] || Object.keys(HX.keys).find(q => HX.keys[q] === k); if (a) hold(a, false); }, true);
  window.addEventListener('blur', () => { HX.tapK = null; for (const a of [...HX.held]) hold(a, false); });
}

// ---- tactical plot ----
const torpKnown = (S, q) => q.side === S.player || S.attacks[q.atk].seen;
function plotView(cv, big){
  // the small plot keeps the ship you command in the middle, with her target in reach of the edge
  if (cv.id === 'bMini'){ const S = BT.S, u = S.ships[BT.sel], T = curTarget(), w = cv.clientWidth, h = cv.clientHeight, ext = Math.max(9000, T ? distOf(u, T) * 1.2 : 0, ...S.ships.filter(foeOK).map(e => Math.min(distOf(u, e) * 1.15, 26000)));
    BT.miniE = BT.miniE ? BT.miniE + (ext - BT.miniE) * 0.08 : ext; const sc = Math.min(w, h) / 2 / (BT.miniE / BT.plotZoom); return {cx:u.x, cy:u.y, sc, w, h, X:x => w / 2 + (x - u.x) * sc, Y:y => h / 2 - (y - u.y) * sc}; }
  const S = BT.S, pts = S.ships.filter(u => !u.gone && (u.side === S.player || knowsAny(S, u))).map(u => [u.x, u.y]);
  let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); if (pts.length){ cx /= pts.length; cy /= pts.length; }
  let ext = 8000; pts.forEach(p => { ext = Math.max(ext, Math.abs(p[0] - cx) * 1.25, Math.abs(p[1] - cy) * 1.25); });
  const c = BT.plotC || (BT.plotC = [cx, cy, ext]); c[0] += (cx - c[0]) * 0.12; c[1] += (cy - c[1]) * 0.12; c[2] += (ext - c[2]) * (ext > c[2] ? 0.25 : 0.04);
  const w = cv.clientWidth, h = cv.clientHeight, sc = Math.min(w, h) / 2 / (c[2] / BT.plotZoom);
  return {cx:c[0], cy:c[1], sc, w, h, X:x => w / 2 + (x - c[0]) * sc, Y:y => h / 2 - (y - c[1]) * sc};
}
function drawPlot(cv, big){
  if (!cv || !BT.S) return; const S = BT.S, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){ cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const V = plotView(cv, big), {X, Y, sc} = V, night = S.night;
  g.fillStyle = S.wx && S.dark > 0 && S.dark < 1 ? `rgb(${mix([29, 58, 82], [11, 20, 32], S.dark).map(Math.round)})` : night ? '#0b1420' : '#1d3a52'; g.fillRect(0, 0, w, h);
  // grid every 5 km (2 km when zoomed in)
  const step = sc * 5000 < 40 ? 10000 : sc * 2000 > 70 ? 2000 : 5000;
  g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; g.beginPath();
  for (let x = Math.floor((V.cx - w / 2 / sc) / step) * step; X(x) < w; x += step){ g.moveTo(X(x), 0); g.lineTo(X(x), h); }
  for (let y = Math.floor((V.cy - h / 2 / sc) / step) * step; Y(y) > 0; y += step){ g.moveTo(0, Y(y)); g.lineTo(w, Y(y)); }
  g.stroke();
  const tiny = !big && FULL() && w < 160; // a phone's plot has no room for the words
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '600 13px Barlow Condensed, sans-serif'; if (!tiny) g.fillText(`grid ${step / 1000} km`, 12, h - 12); g.fillText('N', 12, 22); g.beginPath(); g.moveTo(28, 10); g.lineTo(32, 21); g.lineTo(28, 18.5); g.lineTo(24, 21); g.fill();
  if (S.land) plotLand(S, g, V, big);
  // rain squalls near enough for one of our ships to see, by eye or on radar
  if (S.squalls){ const eyes = S.ships.filter(u => u.side === S.player && alive(u));
    for (const p of S.squalls){ if (p.r < 100 || !eyes.some(u => Math.hypot(p.x - u.x, p.y - u.y) - p.r < Math.max(S.vis[S.player], u.radarOK ? u.radarRange : 0))) continue;
      const x = X(p.x), y = Y(p.y), r = p.r * sc; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(190,205,220,0.22)'; g.fill(); g.clip(); g.strokeStyle = 'rgba(210,225,240,0.35)'; g.beginPath(); for (let k = -r * 2; k < r * 2; k += 7){ g.moveTo(x + k + r * 0.5, y - r); g.lineTo(x + k - r * 0.5, y + r); } g.stroke(); g.restore(); } }
  // the wind: an arrow pointing the way it blows
  { const a = (S.wind + 180) * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), cx = w - 24, cy = big ? FULL() ? 84 : 40 : FULL() ? 24 : window.innerWidth < 1024 ? 70 : 58, k = 11; g.strokeStyle = g.fillStyle = 'rgba(242,244,242,0.7)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - dx * k, cy - dy * k); g.lineTo(cx + dx * k, cy + dy * k); g.lineTo(cx + dx * 4 - dy * 5, cy + dy * 4 + dx * 5); g.moveTo(cx + dx * k, cy + dy * k); g.lineTo(cx + dx * 4 + dy * 5, cy + dy * 4 - dx * 5); g.stroke(); g.lineWidth = 1;
    g.textAlign = 'right'; if (!tiny) g.fillText(`wind ${Math.round(S.windV / KN)} kn`, w - 8, cy + 26); g.textAlign = 'left'; }
  // smoke screens
  for (const p of S.smoke){ g.fillStyle = `rgba(160,165,170,${0.25 * (1 - p.age / smokeLife(S))})`; g.beginPath(); g.arc(X(p.x), Y(p.y), p.r * sc, 0, 7); g.fill(); }
  const sel = S.ships[BT.sel], picked = FULL() ? curTarget() : null;
  // range rings of the selected ship
  if (sel && alive(sel) && sel.side === S.player){ g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,214,120,0.45)'; g.beginPath(); g.arc(X(sel.x), Y(sel.y), sel.tab.max * sc, 0, 7); g.stroke();
    g.setLineDash([1, 4]); g.strokeStyle = 'rgba(200,230,255,0.35)'; g.beginPath(); g.arc(X(sel.x), Y(sel.y), S.vis[sel.side] * sc, 0, 7); g.stroke(); g.setLineDash([]); }
  // splashes
  BT.plotSplash = (BT.plotSplash || []).filter(s => S.t - s.t < 8);
  for (const s of BT.plotSplash){ g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - (S.t - s.t) / 8)})`; g.beginPath(); g.arc(X(s.x), Y(s.y), 2 + (S.t - s.t) * 0.6, 0, 7); g.stroke(); }
  // shells in the air
  g.fillStyle = '#ffcf7a';
  for (const sh of S.shells){ const f = clamp((S.t - sh.t0) / sh.tof, 0, 1); if (!sh.main) continue; const fromOwn = S.ships[sh.from].side === S.player; if (!fromOwn && !knowsAny(S, S.ships[sh.from])) continue;
    g.fillRect(X(sh.x0 + (sh.x1 - sh.x0) * f) - 1, Y(sh.y0 + (sh.y1 - sh.y0) * f) - 1, 2, 2); }
  // torpedo tracks: ours always, the enemy's once a lookout has reported them
  for (const q of S.torps){ if (!torpKnown(S, q)) continue; const b = Math.min(q.run, 900), x = X(q.x), y = Y(q.y); g.strokeStyle = q.side === S.player ? '#9fe8d8' : '#ff9d5c'; g.lineWidth = big ? 2 : 1.5; g.beginPath(); g.moveTo(X(q.x - Math.sin(q.h) * b), Y(q.y - Math.cos(q.h) * b)); g.lineTo(x, y); g.stroke(); g.lineWidth = 1; g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, big ? 2.5 : 2, 0, 7); g.fill(); }
  if (S.flights) plotAircraft(g, X, Y, big);
  const named = [], nameAt = (always, t, x, y) => { const w = g.measureText(t).width; if (!always && named.some(q => x < q[0] + q[2] && q[0] < x + w && Math.abs(q[1] - y) < 13)) return; named.push([x, y, w]); g.fillText(t, x, y); };
  // ships
  for (const u of S.ships){ if (u.gone) continue; if (u.fort){ plotFort(S, g, V, u, big, picked); continue; } const own = u.side === S.player, known = own || knowsAny(S, u);
    let x = u.x, y = u.y, ghost = false;
    if (!known){ let ls = null; for (const a of S.ships) if (a.side === S.player && a.lastSeen[u.id] && (!ls || a.lastSeen[u.id].t > ls.t)) ls = a.lastSeen[u.id]; if (!ls) continue; x = ls.x; y = ls.y; ghost = true; }
    if (!ghost && u.trail.length > 1){ g.strokeStyle = own ? 'rgba(242,244,242,0.35)' : 'rgba(255,130,120,0.35)'; g.beginPath(); const tr = u.trail.slice(-60); tr.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.lineTo(X(u.x), Y(u.y)); g.stroke(); }
    if (own && !ghost && fighting(u)){ const T = S.ships[u.fcm.tgt]; if (T && alive(T) && knows(u, T)){ g.strokeStyle = 'rgba(255,214,120,0.35)'; g.beginPath(); g.moveTo(X(u.x), Y(u.y)); g.lineTo(X(T.x), Y(T.y)); g.stroke(); } }
    const L = Math.max(9, u.L * sc), hr = u.hdg * Math.PI / 180, fx = Math.sin(hr), fy = -Math.cos(hr), px = -fy, py = fx, cxp = X(x), cyp = Y(y), bw = Math.max(3, L * 0.16);
    g.save(); g.globalAlpha = ghost ? 0.45 : 1;
    g.fillStyle = u.sunk || u.sinking ? '#777' : own ? '#f2f4f2' : '#ff6b6b';
    g.beginPath(); g.moveTo(cxp + fx * L / 2, cyp + fy * L / 2); g.lineTo(cxp - fx * L / 2 + px * bw, cyp - fy * L / 2 + py * bw); g.lineTo(cxp - fx * L / 2 - px * bw, cyp - fy * L / 2 - py * bw); g.closePath(); g.fill();
    if (u.id === BT.sel){ g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(cxp, cyp, L * 0.6 + 4, 0, 7); g.stroke(); g.lineWidth = 1; }
    if (picked === u && !ghost){ g.strokeStyle = '#ff8080'; g.lineWidth = 2; g.strokeRect(cxp - L * 0.6 - 3, cyp - L * 0.6 - 3, L * 1.2 + 6, L * 1.2 + 6); g.lineWidth = 1; }
    if (u.dmg.fires.length && !ghost){ g.fillStyle = '#ffa040'; g.beginPath(); g.arc(cxp, cyp, 2.5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = `600 ${big ? 14 : 13}px Barlow Condensed, sans-serif`;
    if (big || u.id === BT.sel || !own || u.rank === 0 || u.sinking || u.sunk || !u.follow) nameAt(u.id === BT.sel, shortName(u.name) + (ghost ? ' ?' : u.sunk ? ' (sunk)' : u.sinking ? ' (sinking)' : ''), cxp + L * 0.4 + 5, cyp - 4 + (big && own ? (u.rank % 2) * 12 : 0));
    g.restore();
    if (own && (u.planes.state === 'air' || u.planes.state === 'spot')){ g.strokeStyle = '#cfe8ff'; g.beginPath(); const pxp = X(u.planes.x), pyp = Y(u.planes.y); g.moveTo(pxp - 4, pyp); g.lineTo(pxp + 4, pyp); g.moveTo(pxp, pyp - 3); g.lineTo(pxp, pyp + 3); g.stroke(); }
  }
  g.fillStyle = 'rgba(255,255,255,0.7)';
  // scale bar
  if (tiny) return; const bar = step * sc; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(w - 12 - bar, h - 12); g.lineTo(w - 12, h - 12); g.stroke(); g.fillText(`${step / 1000} km`, w - 12 - bar, h - 16);
}
function plotClick(cv, e, right){
  const S = BT.S; if (!S) return; const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, V = plotView(cv);
  let best = null, bd = HX.touch ? 28 : 16;
  for (const u of S.ships){ if (u.gone || !(u.side === S.player || knowsAny(S, u))) continue; const d = Math.hypot(V.X(u.x) - mx, V.Y(u.y) - my); if (d < bd){ bd = d; best = u; } }
  if (!best) return;
  const sel = S.ships[BT.sel];
  if (FULL() && best.side !== S.player){ if (right || HARD(S)) attack(best); else { BT.tar = best.id; BT.lastUI = 0; } return; } if (right) return;
  if (best.side !== S.player && sel && sel.side === S.player && alive(sel) && !BT.replay){ command('target', best.id); if (scopeOf(S, sel) === 'ship') logE(S, sel, `${sel.name} engages ${best.name}`); }
  else BT.sel = best.id;
  updateBattlePanel(true);
}

// ---- events ----
function wireBattle(){
  initBattle();
  if (!window.BSD_SOUND){ const x = document.createElement('script'); x.src = 'sound.js'; document.head.append(x); } // without it battles are silent
  $('#battleBtn').addEventListener('click', () => BT.active ? leaveBattle() : enterBattle());
  const tb = $('#bbody');
  $('#bBoard').addEventListener('click', e => { const b = e.target.closest('[data-bsel]'); if (!b || !BT.active || !BT.S) return; BT.sel = +b.dataset.bsel; say(''); updateBattlePanel(true); });
  tb.addEventListener('click', e => {
    if (!BT.active) return;
    const b = e.target.closest('button'); const st = BSETUP(), S = BT.S;
    if (e.target.id === 'bplot'){ plotClick(e.target, e); return; }
    if (!b) return;
    if (b.id === 'bMute'){ SND.opt.on = !SND.opt.on; SND.save(); return; }
    if (b.dataset.bmode){ st.mode = b.dataset.bmode; renderBattlePanel(); }
    else if (b.dataset.bscen){ st.scen = b.dataset.bscen; st.side = b.dataset.bside; renderBattlePanel(); }
    else if (b.dataset.bpreset){ st.preset = b.dataset.bpreset; if (st.preset !== 'custom') st.sys = Object.assign({}, LEVELS[st.preset]); renderBattlePanel(); }
    else if (b.dataset.badd){ const s = b.dataset.badd; st.custom[s].push(st.custom[s][st.custom[s].length - 1]); renderBattlePanel(); }
    else if (b.dataset.brm){ const [s, i] = b.dataset.brm.split(':'); st.custom[s].splice(+i, 1); renderBattlePanel(); }
    else if (b.id === 'bPractice'){ Object.assign(st.custom, {A:['cur'], B:['target:raft'], range:10, bearing:90, courseA:0, courseB:0, speedA:12, speedB:8, sea:1, wind:60, windKn:-1, rain:0, change:0, vis:20, light:'noon', mainOnly:true, air:0}); renderBattlePanel(); $('#bPractice').focus({preventScroll:true}); }
    else if (b.id === 'bStart'){ st.seed = Number($('#bSeed').value) || 0; startFromSetup(); }
    else if (b.id === 'bRepLoad'){ try { const rec = JSON.parse($('#bRepIn').value); if (!rec.sc || !rec.orders) throw new Error('not a replay'); startBattle(rec.sc, rec.set, rec.seed, rec); } catch(err){ $('#bRepMsg').textContent = 'Could not load: ' + err.message; } }
    else if (b.dataset.bspeed !== undefined){ const v = +b.dataset.bspeed; if (!v) BT.paused = true; else { BT.paused = false; BT.speed = v; } updateBattlePanel(true); }
    else if (b.dataset.pz !== undefined){ const z = +b.dataset.pz; BT.plotZoom = z ? clamp(BT.plotZoom * z, 0.3, 12) : 1; }
    else if (b.dataset.bsel !== undefined){ BT.sel = +b.dataset.bsel; say(''); updateBattlePanel(true); }
    else if (b.dataset.bscope){ BT.scope = b.dataset.bscope; say(''); updateBattlePanel(true); }
    else if (b.id === 'bEnd'){ if (S && !S.over){ order(S, (S.ships.find(alive) || {id:BT.sel}).id, {k:'end'}, true); onBattleOver(); } }
    else if (b.id === 'bSetup'){ endView(); freeModels(); $('#blabels').innerHTML = ''; renderBattlePanel(true); }
    else if (b.id === 'bReplay'){ const rec = replayRecord(S); startBattle(rec.sc, rec.set, rec.seed, rec); }
    else if (b.id === 'bAgain'){ const rec = replayRecord(S); startBattle(rec.sc, rec.set, (Math.random() * 4294967296) >>> 0); }
    else if (b.id === 'bRepCopy'){ const ta = $('#bRepOut'); navigator.clipboard.writeText(ta.value).then(() => $('#bRepMsg').textContent = 'Copied', () => { ta.select(); $('#bRepMsg').textContent = 'Selected: press Ctrl+C to copy'; }); }
    else if (b.dataset.bo && S){ const u = S.ships[BT.sel]; if (!u) return; const o = b.dataset.bo, v = b.dataset.v;
      if (o === 'crs') command('turn', Number(v));
      else if (o === 'crsSet') command('course', n360(Number($('#bCrs').value) || 0));
      else if (o === 'tt') command('turnTogether', Number(v));
      else if (o === 'away') command('turnAway');
      else if (o === 'shell') command('shell', v);
      else if (o === 'hold' || o === 'smoke' || o === 'lights') command(o, v === '1');
      else if (o === 'torpAttack' || o === 'torpFire' || o === 'torpHold') command(o, Number(v));
      else if (o === 'airEvade') command(o, v);
      else command(o); // rejoin, launch
      updateBattlePanel(true); }
  });
  tb.addEventListener('input', e => { if (!BT.active) return; const el = e.target, st = BSETUP();
    if (el.dataset.bc && el.type === 'range'){ st.custom[el.dataset.bc] = Number(el.value); const o = el.parentElement.querySelector('output'); if (o) o.textContent = el.value + ({range:' km', bearing:'° true', courseA:'°', courseB:'°', speedA:' kn', speedB:' kn'}[el.dataset.bc] || ''); if (o && (el.dataset.bc === 'wind' || el.dataset.bc === 'airBrg')) o.textContent = windText(+el.value); if (el.dataset.bc === 'airN' && airAlone(st.custom)){ const b = $('.bgo span'); b.textContent = b.textContent.replace(/\d+ planes?/, el.value + (el.value === '1' ? ' plane' : ' planes')); } if (o && el.dataset.bc === 'airT') o.textContent = el.value + ' min'; if (o && el.dataset.bc === 'vis') o.textContent = visText(st.custom); const sn = $('#bcSight'); if (sn) sn.textContent = sightNote(st.custom); }
    if (el.id === 'bSpd'){ $('#bSpdO').textContent = el.value + ' kn'; } });
  tb.addEventListener('input', e => { if (e.target.id === 'bVol'){ SND.opt.vol = +e.target.value; SND.opt.on = true; SND.save(); } });
  tb.addEventListener('pointerup', e => { if (e.target.id === 'bVol') setTimeout(() => e.target.blur()); }); // so the keys work again
  tb.addEventListener('change', e => { if (!BT.active) return; if (e.target.id === 'bVol') return; if (e.target.id === 'bSmall'){ SND.opt.small = e.target.checked; SND.save(); return; } if (e.target.id === 'bTP'){ BT.torpPause = e.target.checked; LS.set('bsd.torpPause', BT.torpPause); return; } const el = e.target, st = BSETUP(), S = BT.S, u = S && S.ships[BT.sel];
    if (el.id === 'bCrs') return; // "Set" reads this box; redrawing the panel here would lose the click
    if (el.id === 'bMain') st.custom.mainOnly = el.checked;
    if (el.id === 'bAirOnly') st.custom.airOnly = el.checked; if (el.id === 'bAirOnly' || el.dataset.bc === 'air'){ if (el.dataset.bc) st.custom.air = Number(el.value); renderBattlePanel(); $('#' + el.id).focus({preventScroll:true}); return; }
    if (el.id === 'bQual'){ const q = $('#vQual'); q.value = el.value; q.dispatchEvent(new Event('change')); }
    if (el.dataset.bref){ const [s, i] = el.dataset.bref.split(':'); st.custom[s][+i] = el.value; }
    if (el.dataset.bc && el.type !== 'range') st.custom[el.dataset.bc] = el.dataset.t === 'str' ? el.value : Number(el.value);
    if (el.dataset.bc === 'light'){ const v = $('#bc_vis'), o = v && v.parentElement.querySelector('output'); if (o) o.textContent = visText(st.custom); $('#bcSight').textContent = sightNote(st.custom); }
    if (el.dataset.bsys){ st.sys[el.dataset.bsys] = el.value; }
    if (!u || BT.replay) return;
    if (el.id === 'bSpd') command('speed', Number(el.value));
    if (el.id === 'bAim') command('aim', Number(el.value));
    if (el.id === 'bTgt' && !command('target', Number(el.value))) el.blur(); // show what they really aim at
    if (el.id === 'bSec' && !command('secTarget', Number(el.value))) el.blur(); // show what they really aim at
    if (el.id === 'bDC') command('dc', el.value);
    if (el.id === 'bCF') command('counterflood', el.checked);
    if (el.id === 'bDisc') command('discretion', el.checked);
    BT.lastOrdersKey = ''; updateBattlePanel(true); });
  $('#bAlert').addEventListener('click', e => { const b = e.target.closest('[data-bal]'), S = BT.S; if (!b || !S) return;
    if ($('#bAlert').dataset.air){ if (b.dataset.bal !== 'ok') order(S, S.airAlert.id, {k:'airEvade', v:b.dataset.bal}, true); BT.airOn = false; BT.paused = false; alertBox(); updateBattlePanel(true); return; }
    if (!S.alert) return; const A = S.alert, v = b.dataset.bal;
    if (v !== 'ok') order(S, A.id, {k:'torpEvade', v, atk:A.atk}, true);
    BT.alertOn = false; BT.paused = false; alertBox(); updateBattlePanel(true); });
  BT.sway = LS.get('bsd.glassSway', !matchMedia('(prefers-reduced-motion: reduce)').matches) !== false; wireLook();
  $('#bcams').addEventListener('click', e => { const b = e.target.closest('[data-bcam]'); if (!b) return; const m = b.dataset.bcam;
    if (m === 'plot'){ BT.plotBig = !BT.plotBig; $('#bplotBig').style.display = BT.plotBig ? 'block' : 'none'; }
    else if (m === 'labels'){ BT.labels = !BT.labels; }
    else if (m === 'tracers'){ BT.tracers = !BT.tracers; }
    else if (m === 'damage'){ BT.damage = !BT.damage; }
    else { BT.cam = m; if (m === 'follow' || m === 'target'){ const S = BT.S, u = S && (m === 'target' ? S.ships[(S.ships[BT.sel] || {fcm:{}}).fcm.tgt] : S.ships[BT.sel]); CAM.dist = u ? u.L * 1.6 : 350; CAM.pitch = 0.18; if (m === 'follow' && u && FULL()) behind(u); } if (m === 'shell') CAM.dist = 80; if (m === 'cinematic') BT.cin.t = 0; }
    document.querySelectorAll('[data-bcam]').forEach(x => x.setAttribute('aria-pressed', x.dataset.bcam === 'plot' ? BT.plotBig : x.dataset.bcam === 'labels' ? BT.labels : x.dataset.bcam === 'tracers' ? BT.tracers : x.dataset.bcam === 'damage' ? BT.damage : x.dataset.bcam === BT.cam)); });
  { const el = $('#bplotBig'), pt = new Map(); let last = 0, two = false; el.addEventListener('click', e => { if (!two) plotClick(el, e); });
    el.addEventListener('pointerdown', e => { if (!pt.size) two = false; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size > 1) two = true; last = 0; });
    el.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size !== 2) return; const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last && d) BT.plotZoom = clamp(BT.plotZoom * d / last, 0.3, 12); last = d; });
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { pt.delete(e.pointerId); last = 0; }); }
  wireHUD();
  document.addEventListener('keydown', e => { if (FULL() || !BT.active || !BT.S || BT.ui !== 'run' || (e.key !== '[' && e.key !== ']') || e.ctrlKey || e.metaKey) return;
    const f = document.activeElement; if (f.tagName === 'TEXTAREA') return; if (['INPUT', 'SELECT'].includes(f.tagName)) f.blur(); e.preventDefault(); stepShip(e.key === ']' ? 1 : -1); });
  document.addEventListener('keydown', e => { if (FULL() || !BT.active || !BT.S || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey){ SND.opt.on = !SND.opt.on; SND.save(); }
    if (e.key === ' '){ e.preventDefault(); BT.paused = !BT.paused; updateBattlePanel(true); }
    const sp = {'1':1, '2':2, '3':5, '4':10, '5':30}[e.key]; if (sp){ BT.speed = sp; BT.paused = false; updateBattlePanel(true); } });
}

return {AIRCRAFT, BOMBS, aaBelts, raidSpec, airSteer, MAPS, FORTS, landOf, goalScore, dayCount, stopScore, openScenario, fortShip, TW, TUBES, HX, hxDo, pickShip, curTarget, attack, fireGuns, markAhead, gunView, gunState, lookBy, tubePlan, weatherAt, lightNow, skyBehind, seaNow, itemsOf, planeList, RULES, SND, sticksOf, battleModel, damageOf, geoParts, instParts, LOADING, loadingOf, cycleTime, atRange, BT, renderBattle, wireBattle, IZ_REFS, immuneZone, gunShell, rangeTable, targetShip, practiceSpec, LEVELS, SCENARIOS, PROV, makeBattle, simStep, replayBattle, replayRecord, simHash, TORPS, SMALL, smallShip, scenarioSpec, customSpec, startBattle, enterBattle, leaveBattle, renderBattlePanel, applyOrder, command, stepShip};
};
