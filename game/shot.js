// "The shot": USS Texas and U-203, June 1941. A told and playable story, loaded beside the page as tour.js is.
// Words, sources and design: claude/texas-1941-script.md in the project. Notes on this file: claude/texas-the-shot-build.md.
//
// It never touches battle.js or the open design. The shot is fought in a private battle by the game's own rules (shoot, below): aim, spread,
// duds and flooding all come from battle.js. The pictures are a second, staged battle whose clock never runs, so nothing in it can change.
//
// The player is warned on the page where history stops ('line') and on the one where it returns ('t14'); no label stands on the other pages.
// Every way from history to the decision must go through 'line', and every way back through 't14'.
window.__BSD_SHOT = api => {
  const {$, BAT, BT, SC, SND, GFX, TEMPLATES, SMALL_SHIPS, esc} = api, KN = 0.5144, RAD = Math.PI / 180;
  // Texas as of June 1941 and her real escorts' class, Benham. battle.js has no fighting figures for a Benham, so the shot itself takes the
  // Fletcher's, on a Benham's hull and guns. They never fire here; the pictures draw the real model (draw, used in stage).
  const benham = () => SMALL_SHIPS.find(t => t.id === 'bnbenham').make();
  const SHIPS = {
    texas:{make:() => TEMPLATES.find(t => t.id === 'texas').make('1941')},
    escort:{make:n => { const d = BAT.smallShip('us_fletcher', n), b = benham(); d.year = b.year; Object.assign(d.hull, b.hull); d.main.turrets = b.main.turrets; d.meta.cls = 'Benham class'; return d; }, draw:benham}
  };
  // The electric G7e. No source found gives U-203's own load; U-651, a twin that sailed the same week, had 10 electric and 1 air (G7a).
  // Speed and range are the published setting. Charge and share of duds are the game's own G7a figures: the two had the same warhead.
  const TORP = {label:'53.3 cm G7e', set:[[30, 5000]], kg:BAT.TORPS.de_g7a.kg, ok:BAT.TORPS.de_g7a.ok};
  // Where the shot is fired from: our choice. m, degrees off her bow, knots
  const SHOT = {range:1500, bow:60, kn:12, level:'full', settle:3600};

  // ---------- sources, by the short name a card shows ----------
  const SRC = {
    navy:['Navy history of Texas', 'https://www.history.navy.mil/research/histories/ship-histories/danfs/t/texas-ii.html'],
    trippe:['Navy history of Trippe', 'https://www.history.navy.mil/research/histories/ship-histories/danfs/t/trippe-dd-403-iii.html'],
    bdu:['U-boat command war diary', 'https://www.uboatarchive.net/BDU/BDUKTB30291.htm'],
    raeder:['Record of the meeting with Hitler, 21 June 1941', 'https://kbismarck.com/fuhrer-conference-21-6-41.html'],
    army:['U.S. Army history', 'https://ibiblio.org/hyperwar/USA/USA-WH-Frame/USA-WH-Frame-5.html'],
    patrol:['uboat.net, U-203\u2019s patrol', 'https://uboat.net/boats/patrols/patrol_4133.html'],
    gallup:['Gallup', 'https://news.gallup.com/poll/3427/Most-Important-Events-Century-From-Viewpoint-People.aspx'],
    usni:['Naval Institute, Proceedings', 'https://www.usni.org/magazines/proceedings/1961/october/americas-undeclared-naval-war'],
    greer:['Navy history of Greer', 'https://www.history.navy.mil/research/histories/ship-histories/danfs/g/greer.html'],
    rj:['Warfare History Network', 'https://warfarehistorynetwork.com/article/sinking-the-uss-reuben-james/']
  };

  // ---------- the words. Lines are numbered as in the script; "NEW" marks words the script does not have ----------
  const PAGES = {
    open:{card:true, title:'The shot', pic:'aboard', text:['USS Texas and U-203, 19 to 20 June 1941.', 'Walter Reese and Kurt Lange are invented. Texas, U-203 and the chase are real.'],
      go:[['a1', 'Begin'], ['line', 'Go straight to the decision']]}, // NEW: both buttons
    // ---- aboard Texas ----
    a1:{pic:'aboard', text:['You are Walter Reese, nineteen, a lookout in USS Texas. It is June 1941. America is not at war.'], next:'a2'},
    a2:{pic:'zigzag', text:['The ship doesn\u2019t act like it. She steers one way, then another. Zigzagging makes her hard for a submarine to aim at.'], next:'a3'},
    a3:{pic:'screen', text:['Three destroyers go with her: Mayrant, Trippe and Rhind.'], src:['navy'], next:'a4'},
    a4:{art:'lines', text:['Germany says it may attack ships east of one line. America patrols as far as another. Between them, both claim the same water.'], src:['raeder', 'army'], next:'a5'},
    a5:{pic:'sweep', text:['Nobody tells you when you cross a line. Your job is one slice of horizon. Left to right, then back.'], hint:'Sweep the glasses, left to right', next:'a5b'},
    a5b:{pic:'streak', text:['Far out, a streak of white shows, and goes.'], pick:[['a5r', 'Report it'], ['a5k', 'Keep watching']]},
    a5r:{pic:'sea', text:['You call it in. Somebody looks through better glasses. A wave, he says. He thanks you anyway.'], next:'a6'},
    a5k:{pic:'sea', text:['You hold the glasses there and count to sixty. Gray water. You move on to the next piece of sea.'], next:'a6'},
    a6:{pic:'relief', text:['Your relief comes up and asks if there was anything. \u201cNothing,\u201d you say. As far as you know, it is true.'], next:'u7'},
    // ---- U-203 ----
    u7:{pic:'tower', text:['The same sea, the same hours. You are Kurt Lange, twenty-two, on watch in U-203. This is her first war patrol.'], src:['patrol'], next:'u8'},
    u8:{pic:'masts', text:['Two masts come up over the horizon. Under them is a battleship.'], next:'u9'},
    u9:{art:'book', text:['The captain, Rolf M\u00fctzelburg, knows her. She is American, and about ten miles inside the German zone. His orders let him attack.'], src:['patrol', 'raeder', 'bdu'], next:'u10'},
    u10:{pic:'one', text:['Your boat counts one destroyer. There are three.'], src:['raeder', 'navy'], next:'u11'},
    u11:{pic:'away', text:['To shoot, the boat must get ahead and wait. She tries for hours. The battleship keeps turning, and the weather is bad.'], src:['raeder'], next:'u12'},
    u12:{pic:'scope', text:['Under water the boat is much slower. In the periscope you see gray, then a mast, then gray.'], hint:'Hold her in sight', next:'u12b'},
    u12b:{pic:'scope', text:['The man beside you asks: \u201cShe isn\u2019t in the war. Would we really do it?\u201d'], pick:[['u12o', '\u201cWe have orders.\u201d'], ['u12h', '\u201cI hope she turns away.\u201d']]},
    u12o:{pic:'scope', text:['He nods. Neither of you says anything about the men aboard her.'], next:'u13'},
    u12h:{pic:'tower', text:['You say it quietly. He looks round to see who heard. Then he goes back to his glasses.'], next:'u13'},
    u13:{pic:'far', text:['The chase goes on for about 140 miles. There is never a shot.'], src:['raeder'], next:'line'},
    // ---- the line and the decision ----
    line:{card:true, warn:true, title:'HISTORY STOPS HERE', text:['The real U-203 never got a shot. Texas turned away every time.', 'Now suppose one turn had gone the other way.'], src:['raeder', 'bdu'], next:'decide'},
    decide:{pic:'decide', side:true, title:'The decision', lead:'You take the captain\u2019s place. She turns toward you. For the first time you see all three destroyers.', // NEW: the first sentence
      know:['She is American. America is not at war.', 'She is inside the German zone. Your orders let you attack.', 'You have four torpedo tubes.', '<b>You don\u2019t know</b> that Germany will invade the Soviet Union in two days, or that your own admiral would rather you left her alone.'],
      after:'Lange, quietly: \u201cCaptain?\u201d', pick:[['fire', 'Fire'], ['letgo', 'Let her go'], ['ask', 'Ask for orders']]},
    ask:{card:true, text:['You must drop back and surface to send. By the time an answer comes she is gone.', 'It says no: that same day D\u00f6nitz really did forbid it.'], src:['bdu'], next:'letgo'}, // NEW: "an answer" etc. are the script's stage directions, used as text
    letgo:{pic:'gone', text:['You watch until the masts are gone. Nobody aboard her will ever know.', 'Your orders would have let you fire. By the next evening they would not.'], src:['bdu', 'raeder'], go:[['t14', 'What really happened'], ['fire', 'See what firing might have led to']]}, // NEW: both buttons
    miss:{card:true, text:['The torpedoes run past her. The destroyers turn toward you. In a few hours Washington will know that a German submarine fired on an American battleship.'], next:'c1'},
    damaged:{card:true, text:['She is hit, and she is still afloat. Men are dead who were not at war this morning.'], next:'c1'},
    lost:{card:true, text:['Texas is gone. The men aboard were not at war this morning.'], next:'c1'}, // NEW: without the number, which was not found
    c1:{card:true, title:'What we know', text:['Your orders allowed it. Hitler would have been dismayed. He wanted no trouble with America until his attack on the Soviet Union was well under way. It was less than two days off.'], src:['raeder'], next:'c2'},
    c2:{card:true, title:'What points toward war', text:['No American warship had been attacked and lost in this war. A battleship is far bigger news than a destroyer. She carried many more men.'], own:'This is our own reading.', next:'c3',
      by:{ // NEW: the script's words above fit only a ship lost
        miss:{text:['In the real war, that September, a U-boat fired two torpedoes at the American destroyer Greer. Both missed. A week later Roosevelt said the Navy would no longer wait to be attacked first.', 'Texas is a battleship, and far bigger news than a destroyer.'], src:['usni', 'greer'], own:'The comparison with Texas is our own reading.'},
        damaged:{text:['No American warship had been hit in this war. A battleship is far bigger news than a destroyer, and men aboard her are dead.']}}},
    c3:{card:true, title:'What points away from it', text:['That June, only 21 in 100 Americans said they would vote to go to war.', 'In October a U-boat sank the destroyer Reuben James and killed more than 100 men. Congress loosened the neutrality law. It did not declare war.'], src:['gallup', 'usni', 'rj'], next:'c4'},
    c4:{card:true, title:'What nobody knows', text:['War six months early? A shooting war at sea with no declaration? An apology, and nothing more? Historians can\u2019t tell you, and neither can we.'], next:'after'},
    chapters:{card:true, list:['Normandy', 'Cherbourg', 'Iwo Jima', 'Okinawa', 'The museum'], text:['Other ships would have gone. She would not.'], next:'again'},
    again:{card:true, text:['The choice is still there, if you want to make it differently.'], go:[['t14', 'What really happened'], ['decide', 'Choose again']]}, // NEW: the page
    // ---- what really happened ----
    t14:{pic:'sinkaway', warn:true, title:'HISTORY RETURNS HERE', // NEW: the title and the first paragraph
      text:['This is what really happened. U-203 never got a shot.', 'Then the Americans turn southwest and leave the zone. No torpedo has been fired. In Texas, nobody has noticed a thing.'], src:['raeder', 'navy'], next:'t15'},
    t15:{art:'key', text:['M\u00fctzelburg reports by radio. That same day Admiral D\u00f6nitz, who commands the U-boats, forbids attacks on American warships. He doubts that Hitler wants them.'], src:['bdu'], next:'t16'},
    t16:{art:'table', text:['Next afternoon, 21 June, the head of the navy tells Hitler. Hitler wants no trouble with America yet.'], src:['raeder'], next:'t17'},
    t17:{art:'east', text:['By morning his armies will be invading the Soviet Union.'], src:['raeder'], next:'t18'},
    t18:{art:'key', text:['So the order goes out. For the next weeks, avoid \u201cany incident with the U.S.A.\u201d Attack no warship unless she is surely an enemy battleship, cruiser or carrier.'], src:['bdu', 'raeder'], next:'e1'},
    e1:{pic:'sunset', text:['Texas\u2019s destroyer Trippe was back in Newport, Rhode Island, on 30 June. The Navy\u2019s history says the Americans never knew U-203 was there.'], src:['trippe', 'navy'], next:'e2'},
    e2:{pic:'sunset', text:['U-203 went on. Four days after the chase she sank two merchant ships, Kinross and Sol\u00f8y.'], src:['patrol'], next:'e3'},
    e3:{pic:'sunset', text:['The quiet did not last. In October 1941 a torpedo killed 11 men in the destroyer Kearny. Then Reuben James was sunk, and more than 100 died. America was still not at war.'], src:['usni'], next:'e4'},
    e4:{pic:'sunset', text:['Sources disagree on when the chase began, 19 or 20 June, and on how long it lasted.'], go:[['leave', 'Leave'], ['line', 'Choose again']]} // NEW: both buttons
  };

  // ---------- the shot itself: a private battle by the game's own rules ----------
  const spec = (id, light, sea, own, foe, vis) => ({id, name:'The shot', date:'20 June 1941', start:'12:00', light, sea, wind:270, limit:5 * 3600, vis:{A:vis, B:id === 'shot' ? 1 : vis}, player:'A', sides:{A:{name:'U-203', ships:own}, B:{name:'U.S. Navy', ships:foe}}});
  const boat = () => { const d = BAT.targetShip('raft'); d.year = 1941; return d; }; // a place to look and fire from: it is never drawn
  const NAMES = ['Mayrant', 'Trippe', 'Rhind'], OFF = [[1500, 0], [600, 1500], [600, -1500]], NEAR = [[100, -700], [-500, -1300], [-1200, -1200]]; // m ahead of Texas and to starboard: estimates. NEAR: at the shot, all beyond her, so the periscope has all three in view
  const group = (x, y, hdg, kn, OFF_ = OFF) => { const h = hdg * RAD; return [{d:SHIPS.texas.make(), name:'USS Texas', x, y, hdg, kn, div:'T'}, ...NAMES.map((n, i) => ({d:SHIPS.escort.make('USS ' + n), name:'USS ' + n, x:x + Math.sin(h) * OFF_[i][0] + Math.cos(h) * OFF_[i][1], y:y + Math.cos(h) * OFF_[i][0] - Math.sin(h) * OFF_[i][1], hdg, kn, div:'D' + i}))]; };
  // Returns a run to be finished with run.step(ms) until run.done. kind: 'miss', 'damaged' or 'lost'
  function shoot(seed, torp = TORP){
    const S = BAT.makeBattle(spec('shot', 'overcast', 2, [{d:boat(), name:'U-203', x:0, y:0, hdg:SHOT.kn, kn:0, div:'U'}], group(0, SHOT.range, 180 - SHOT.bow, SHOT.kn, NEAR), 20000), Object.assign({}, BAT.LEVELS[SHOT.level], {rules:BAT.RULES, sight:true, aircraft:'simple'}), seed >>> 0);
    const u = S.ships[0], T = S.ships[1], run = {S, seed, done:false, kind:null, track:[], fx:[], pass:0};
    u.torp = {T:torp, tubes:[0, 0, 0, 0].map(a => ({a, arc:45, load:0})), left:4, salvo:4, x:0, once:true, hold:true, c:0, p:0, s:0, from:0, state:'', t0:-999, tgt:-1};
    BAT.applyOrder(S, u, {k:'torpFire', v:T.id}); run.fired = u.st.torpFired;
    S.warns = []; u.x = u.y = 9e5; // an electric torpedo leaves no track to be seen, and nobody shoots at the place it came from
    let near = 1e9, last = 0; S.fx = [];
    const one = () => {
      BAT.simStep(S); for (const e of S.fx) if (e.torp) run.fx.push(Object.assign({at:S.t}, e)); S.fx = [];
      if (S.t < 400) run.track.push(S.ships.slice(1).map(e => [e.x, e.y, e.hdg]));
      for (const q of S.torps){ const d = Math.hypot(q.x - T.x, q.y - T.y); if (d < near){ near = d; run.pass = S.t; } }
      if (S.torps.length) last = S.t; const down = T.sinking > 0 || T.sunk;
      if (down || !S.torps.length && (!T.st.torpRecv || S.t > last + SHOT.settle)){ run.done = true; run.hits = T.st.torpRecv; run.kind = down ? 'lost' : run.hits ? 'damaged' : 'miss'; }
    };
    run.step = ms => { const t = performance.now(); while (!run.done && (!ms || performance.now() - t < ms)) one(); return run; };
    while (!run.done && S.t < 400) one(); // enough for the picture at once
    return run;
  }

  // ---------- the staged pictures ----------
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const Q = {on:false, page:null, pic:'', S:null, t:0, look:null, run:null, raf:0, last:0, was:null, dark:false, from:'', manual:false};
  const EYE = Math.tan(0.4); // half the field of the plain view, as in battle.js
  function stage(light, sea, vis){
    const S = BAT.makeBattle(spec('stage', light, sea, [{d:boat(), name:'U-203', x:0, y:0, hdg:0, kn:0, div:'U'}, ...group(0, 0, 60, 12)], [], vis), Object.assign({}, BAT.LEVELS.standard, {rules:BAT.RULES, sight:true}), 7);
    S.over = true; const b = S.ships[0]; b.gone = true; b.sinking = 1; // never drawn, and her "bridge" is just above the waves
    Object.assign(BT, {S, ui:'shot', paused:false, replay:null, acc:0, cam:'bridge', prev:{}, knownT:{}, recoil:{}, parts:[], flashes:[], shellCam:null, eyeRel:null, alertOn:false, airOn:false, speed:1, look:{uid:-1, brg:0, pit:0, cb:0, cp:0, lock:null, gl:false, mag:7, f:EYE, h:0, t:0, sw:0, spot:null, off:null, bk:null}}); S.ships.slice(2).forEach(u => { u.d = SHIPS.escort.draw(); }); Q.S = S; Q.key = light + sea + vis; return S;
  }
  const put = (x, y, hdg, kn = 12, off) => { group(x, y, hdg, kn, off).forEach((g, i) => { const u = Q.S.ships[i + 1]; u.x = g.x; u.y = g.y; u.hdg = g.hdg; u.v = kn * KN; u.gone = false; u.dmg.flood = 0; }); };
  const lower = (u, m) => { u.dmg.flood = u.dmg.floodMax * m / 1.6; }; // stands in for the curve of the sea: only the picture reads it
  const turn = (a, b, k) => a + ((b - a + 540) % 360 - 180) * k, ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  // look: from 0 = the boat, 1 = Texas; brg true, degrees; mag over 1 = glasses. mask draws the round field
  const PICS = {
    aboard:{set(){ put(0, 0, 60); return {from:1, brg:85, pit:-3, mag:1}; }, tick(t, dt){ sail(dt); }},
    zigzag:{set(){ put(0, 0, 60); return {from:1, brg:60, pit:-4, mag:1}; }, tick(t, dt){ sail(dt); const h = 60 + 45 * ease(t / 14); for (const u of Q.S.ships.slice(1)) u.hdg = h; Q.look.brg = h; }},
    screen:{set(){ put(0, 0, 60, 12, [[1300, 750], [900, 1300], [350, 1900]]); return {from:1, brg:115, pit:-1.5, mag:1.4}; }, tick(t, dt){ sail(dt); }},
    sweep:{set(){ put(0, 0, 60); return {from:1, brg:112, pit:-0.2, mag:6, mask:'glasses', free:[108, 172]}; }, tick(t, dt){ sail(dt); }},
    streak:{set(){ put(0, 0, 60); return {from:1, brg:Q.look && Q.look.free ? Q.look.brg : 140, pit:-0.2, mag:6, mask:'glasses', white:true}; }, tick(t, dt){ sail(dt); }},
    sea:{set(){ put(0, 0, 60); return {from:1, brg:140, pit:-0.2, mag:6, mask:'glasses'}; }, tick(t, dt){ sail(dt); }},
    relief:{set(){ put(0, 0, 60); return {from:1, brg:120, pit:-3, mag:1}; }, tick(t, dt){ sail(dt); }},
    tower:{sea:3, dawn:true, set(){ put(0, 60000, 40); return {brg:20, pit:0, mag:1, rail:true}; }},
    masts:{sea:3, set(){ put(1200, 9500, 40); one(); lower(tx(), still() ? 12 : 26); return {brg:7, pit:0.2, mag:5, mask:'glasses'}; }, tick(t){ lower(tx(), 26 - 24 * ease(t / 7)); }},
    one:{sea:3, set(){ put(800, 7000, 60); one(); return {brg:7, pit:0.2, mag:5, mask:'glasses'}; }, tick(t, dt){ sail(dt); aim(); }},
    away:{sea:3, set(){ put(500, 6500, 70); one(); return {brg:4, pit:0.2, mag:3, rail:true}; }, tick(t, dt){ sail(dt * 6); const h = turn(70, 15, ease(t / 7)); for (const u of Q.S.ships.slice(1)) u.hdg = h; aim(); }},
    scope:{sea:3, set(){ put(300, 5200, 50); one(); lower(tx(), 5); return {brg:3, pit:0, mag:4, mask:'scope', free:[-12, 22], drift:true}; }, tick(t, dt){ sail(dt); lower(tx(), 7 + 7 * Math.sin(t * 0.7)); if (Q.look.drift && !Q.held) Q.look.brg += dt * 0.35; }},
    far:{sea:3, dawn:true, set(){ put(2500, 12000, 40); one(); lower(tx(), 14); return {brg:12, pit:0.1, mag:4, rail:true}; }},
    decide:{set(){ const b = SHOT.bow; put(0, SHOT.range, 180 - b, SHOT.kn, NEAR); return {brg:2.5, pit:0.1, mag:1.7, mask:'scope'}; }}, // the picture holds
    shot:{set(){ const r = Q.run, p = r.track[Math.min(r.track.length - 1, Math.round((r.fx.length ? r.fx[0].at : r.pass) * 2))][0]; put(p[0], p[1], p[2]); const b = Q.S.ships[0]; b.x = -900; b.y = -1900; play(0); return {brg:Math.atan2(p[0] - b.x, p[1] - b.y) / RAD, pit:0.3, mag:3, mask:'scope'}; }, tick(t){ play(t); }},
    gone:{set(){ put(900, 11000, 20); lower(tx(), 9); for (const u of Q.S.ships.slice(2)) lower(u, 11); return {brg:5, pit:0.1, mag:5, mask:'scope'}; }, tick(t){ lower(tx(), 9 + 32 * ease(t / 14)); }},
    sinkaway:{sea:3, set(){ put(900, 11000, 225); lower(tx(), 9); for (const u of Q.S.ships.slice(2)) lower(u, 14); return {brg:5, pit:0.1, mag:5, mask:'scope'}; }, tick(t){ lower(tx(), 9 + 32 * ease(t / 14)); }},
    sunset:{light:'dusk', sea:1, set(){ put(Math.sin(243 * RAD) * 820, Math.cos(243 * RAD) * 820, 325); for (const u of Q.S.ships.slice(2)) u.gone = true; return {brg:243, pit:-2, mag:1.7}; }}
  };
  const tx = () => Q.S.ships[1], one = () => { Q.S.ships[3].gone = Q.S.ships[4].gone = true; };
  const sail = dt => { for (const u of Q.S.ships.slice(1)){ u.x += Math.sin(u.hdg * RAD) * u.v * dt; u.y += Math.cos(u.hdg * RAD) * u.v * dt; } };
  const aim = () => { const T = tx(), b = Q.S.ships[0]; Q.look.brg = Math.atan2(T.x - b.x, T.y - b.y) / RAD; };
  // the few seconds round the first hit, or round the nearest pass. Times are the battle's own
  function play(t){
    const r = Q.run, first = r.fx.length ? r.fx[0].at : r.pass, last = r.fx.length ? r.fx[r.fx.length - 1].at : r.pass, at = first - 5 + t, i = Math.max(0, Math.min(r.track.length - 2, at * 2)), k = Math.floor(i), f = i - k;
    r.track[k].forEach((p, n) => { const q = r.track[k + 1][n], u = Q.S.ships[n + 1]; u.x = p[0] + (q[0] - p[0]) * f; u.y = p[1] + (q[1] - p[1]) * f; u.hdg = turn(p[2], q[2], f); });
    for (const e of r.fx) if (!e.shown && e.at <= at){ e.shown = true; const o = Object.assign({}, e); delete o.at; delete o.shown; Q.S.fx.push(o); }
    if (at > Math.min(last, first + 12) + 3.5) verdict();
  }

  // ---------- drawings for the pages without ships ----------
  const COAST = 'M244,-9 244,-7 240,-5 229,-5 232,-9 242,-10 244,-9ZM520,114 524,115 516,120 517,118 515,115 520,114ZM514,-86 516,-86 518,-82 525,-82 523,-80 533,-78 519,-73 520,-76 510,-75 514,-79 506,-85 514,-86ZM524,310 528,314 529,318 531,319 530,320 529,318 528,316 521,312 524,310ZM499,122 498,123 498,126 494,130 494,124 496,122 499,122ZM462,142 458,152 454,144 457,140 458,143 460,139 462,139 462,142ZM451,144 452,149 450,150 447,148 447,145 451,144ZM408,302 410,303 408,307 405,304 404,304 406,301 408,300 408,302ZM36,209 25,206 20,202 22,201 29,203 35,207 36,209ZM40,241 41,240 40,243 42,242 44,237 47,239 45,243 39,244 37,241 41,232 44,230 43,237 40,241ZM24,235 33,235 31,240 29,239 29,237 27,238 22,236 21,233 23,229 24,235ZM546,-100 537,-94 527,-92 521,-92 521,-94 507,-95 503,-96 509,-97 497,-98 495,-99 498,-100ZM486,-99 492,-98 491,-94 496,-96 498,-94 497,-93 508,-91 508,-90 513,-87 503,-86 500,-84 499,-81 496,-80 495,-75 492,-75 488,-70 488,-67 486,-66 472,-72 470,-75 488,-78 487,-79 471,-78 469,-80 488,-84 484,-85 486,-87 478,-85 478,-88 476,-86 473,-87 474,-84 471,-83 465,-82 455,-90 461,-90 459,-90 459,-93 454,-91 451,-98 469,-99 469,-97 462,-96 467,-96 470,-93 471,-96 474,-98 484,-90 481,-97 482,-100 486,-99ZM445,291 445,308 442,308 441,310 440,311 438,308 439,302 437,291 439,291 443,287 445,291ZM444,272 445,278 443,286 441,284 440,280 440,274 443,273 444,270 444,272ZM479,318 478,320 462,320 463,318 464,320 467,318 469,320 479,318ZM88,1 92,2 91,5 82,7 79,6 82,5 81,5 75,3 76,1 78,1 76,-1 76,-3 84,-2 88,1ZM372,115 367,120 366,124 378,123 380,125 375,134 371,136 375,137 371,140 368,139 378,141 381,144 383,153 390,159 391,164 386,163 392,167 390,171 397,171 400,175 397,182 392,185 398,186 398,188 392,192 382,191 378,194 373,193 371,194 369,198 366,196 361,200 358,199 366,188 372,188 376,183 371,186 368,184 364,183 362,184 360,181 366,177 367,171 363,172 366,169 370,167 372,167 372,166 374,167 372,165 374,158 372,159 369,154 373,150 367,152 362,152 362,153 360,150 363,145 362,141 364,141 362,138 360,141 361,138 357,147 360,132 358,135 355,133 357,131 357,123 358,121 360,121 359,119 361,117 361,114 371,114 372,115ZM349,149 355,148 357,152 356,154 359,155 357,155 358,157 354,160 355,171 354,178 350,178 344,182 342,181 342,183 339,184 334,185 335,183 332,184 335,181 331,182 333,179 330,179 334,177 333,176 335,175 340,173 333,174 339,168 332,166 335,162 333,161 332,157 341,158 343,154 340,153 343,149 346,147 346,150 348,146 350,148 349,149ZM631,320 546,320 541,317 542,314 543,317 546,315 544,313 545,311 543,307 544,304 540,305 540,300 543,296 549,297 550,295 550,296 556,296 556,294 561,293 557,291 557,288 569,289 575,283 581,280 591,279 592,283 597,283 599,287 601,286 610,291 616,289 621,290 628,286 630,281 628,273 612,257 600,248 601,246 603,247 606,246 608,240 611,239 607,234 611,233 611,232 615,230 614,227 596,234 591,239 592,236 590,238 591,243 593,247 600,246 599,249 593,249 585,256 582,254 582,249 576,246 583,241 583,239 576,239 573,237 574,236 571,234 576,235 577,234 574,234 572,228 573,233 571,232 567,234 563,241 560,243 560,252 557,252 556,250 554,265 551,266 548,275 552,284 557,288 556,290 548,290 540,299 544,294 540,294 538,292 534,290 526,293 530,299 526,297 527,300 524,297 526,300 524,300 522,294 520,295 520,300 524,308 523,309 521,307 522,310 519,311 528,317 528,320 512,320 515,317 521,320 523,319 519,316 511,316 509,311 511,310 509,310 506,307 501,296 502,282 497,276 488,270 492,271 487,266 482,265 477,258 479,257 473,247 472,247 470,252 468,245 469,244 466,242 460,246 462,250 460,253 461,258 468,264 473,278 477,281 483,281 481,285 493,293 496,298 495,302 493,297 487,295 485,303 488,306 489,310 485,312 482,320 480,320 483,311 480,300 476,298 475,293 472,294 473,293 471,292 469,288 465,287 457,277 454,276 450,270 448,261 440,256 436,261 425,269 413,264 409,268 407,272 409,281 402,287 396,289 394,292 395,293 388,305 391,312 386,320 339,320 339,316 340,316 337,316 337,313 340,309 338,313 336,312 340,290 339,282 340,277 337,268 346,262 350,264 356,264 364,266 369,265 379,267 382,264 384,245 387,250 383,243 383,237 380,235 378,231 378,227 380,228 376,227 376,225 374,224 365,222 363,220 365,218 364,217 366,217 363,216 363,215 371,212 375,215 382,213 379,203 383,203 383,206 389,207 392,206 391,205 391,203 398,199 400,191 410,186 414,186 410,185 415,185 413,184 413,181 417,171 422,167 429,166 431,167 431,163 434,163 436,163 437,166 438,164 439,166 439,161 443,161 446,164 440,157 441,155 440,147 437,144 437,134 440,135 441,133 443,133 442,130 440,133 437,132 439,129 444,128 447,124 451,123 449,134 452,135 453,136 450,137 448,141 447,142 444,150 448,153 447,155 453,156 452,160 455,161 462,155 469,158 470,162 474,164 474,162 470,161 469,159 473,161 483,157 489,153 496,152 498,156 502,156 505,151 509,149 511,144 508,150 512,151 511,134 515,124 519,123 526,130 530,127 531,116 526,116 525,108 536,104 550,106 551,102 553,103 557,100 563,100 554,96 554,93 542,96 542,94 538,97 522,102 523,100 521,98 519,100 520,96 513,94 514,84 511,74 514,70 514,68 518,67 519,64 525,60 531,52 535,51 536,50 535,45 532,43 531,41 523,43 519,41 518,44 513,47 514,49 511,52 513,55 509,61 497,68 495,70 496,71 493,71 493,74 490,75 491,78 490,83 489,83 488,84 489,93 493,94 499,102 493,106 496,106 495,109 487,113 483,114 487,115 486,116 484,133 481,139 475,138 473,140 471,146 464,146 464,143 462,137 463,137 464,134 455,116 454,110 455,109 452,108 451,102 448,110 445,109 445,110 437,119 430,120 423,115 422,110 425,111 427,110 424,109 427,105 420,108 420,104 426,102 423,101 425,98 427,96 427,98 430,95 425,97 420,104 420,99 423,99 419,96 422,93 419,94 419,90 429,89 430,90 434,88 433,86 431,88 428,87 427,89 419,88 419,86 421,85 418,81 429,81 420,81 420,78 424,76 428,76 425,76 426,74 433,75 436,73 429,73 433,69 439,72 437,68 440,67 438,65 439,64 442,64 443,65 446,64 448,66 452,65 452,64 455,62 454,61 456,60 454,60 448,65 445,62 451,56 456,53 455,52 456,50 460,48 462,49 464,47 461,48 460,46 463,41 465,40 463,39 471,37 465,38 466,34 470,32 468,31 472,28 478,28 473,27 476,24 479,27 480,25 477,24 478,22 475,23 476,20 480,21 478,19 482,18 484,21 483,17 491,16 485,15 485,14 494,8 495,5 499,7 497,5 500,3 503,2 503,6 507,1 505,7 509,5 508,1 513,-0 516,2 513,-2 520,-4 524,0 524,-2 532,-10 538,-8 535,-6 534,-1 542,-9 543,-9 543,-4 545,-5 548,-8 546,-9 548,-11 553,-10 550,-7 552,-7 552,-2 555,-9 567,-4 564,-1 555,-1 560,0 560,3 563,1 570,3 574,2 573,0 579,3 579,4 575,3 576,5 582,6 580,9 583,7 596,8 625,23 627,28 626,32 620,37 612,39 588,34 580,32 579,29 573,28 583,36 581,37 589,40 587,46 590,54 599,60 605,62 608,60 608,57 603,56 600,52 602,48 617,54 622,52 618,44 631,36ZM301,38 306,36 303,39 306,40 305,42 307,42 307,44 312,45 311,46 312,50 308,53 306,56 288,63 285,65 274,64 273,62 269,61 260,62 260,59 264,59 267,56 264,57 266,54 263,55 261,52 253,53 252,51 264,50 265,48 262,48 265,46 264,45 250,45 253,45 252,42 256,42 253,42 255,41 254,40 256,40 256,38 261,41 258,38 261,37 257,37 259,36 267,40 267,43 266,43 269,47 271,44 273,44 274,39 278,42 279,39 282,38 286,43 285,38 289,40 292,38 295,38 295,36 297,35 301,38ZM522,112 519,113 517,111 520,109 522,112ZM455,-86 460,-82 454,-84 451,-89 455,-86ZM542,307 542,310 540,310 541,308 539,309 539,307 542,307ZM357,137 354,137 354,134 357,135 357,137ZM383,95 384,96 383,101 382,98 380,97 383,95ZM354,116 350,122 350,120 350,118 351,118 354,115 354,116ZM355,125 355,127 358,128 356,130 354,128 351,126 354,123 355,125ZM485,137 484,134 488,127 485,137ZM469,156 467,158 466,154 467,153 469,156ZM455,151 457,152 456,153 453,152 453,151 455,151ZM97,4 96,3 97,1 99,2 97,4ZM74,-28 72,-26 69,-27 68,-27 69,-28 74,-28ZM0,-3 5,2 0,2 0,5 8,7 0,8 1,10 0,15 7,15 6,17 8,20 8,18 10,17 9,22 12,19 12,21 14,20 15,23 15,21 18,20 17,22 19,22 24,24 23,27 19,26 28,28 25,32 34,30 38,34 34,34 37,36 35,37 31,36 34,40 31,40 32,42 31,44 26,41 25,43 27,44 27,48 25,51 21,48 21,46 20,49 15,42 20,37 14,40 12,40 13,38 11,39 6,34 4,34 4,37 1,35 5,40 3,41 0,40 0,44 2,44 5,46 4,47 7,52 8,50 10,53 12,51 16,54 14,55 17,56 14,57 16,60 19,60 21,63 19,68 16,62 19,71 16,70 17,74 10,69 9,70 8,67 7,69 1,63 2,66 0,65 0,69 12,78 10,81 0,78ZM0,320 0,115 0,118 1,116 2,120 9,112 11,116 11,112 15,109 13,108 14,105 17,106 15,102 17,102 18,97 20,97 19,100 21,99 22,103 23,102 24,105 23,106 26,108 23,109 27,109 27,111 29,113 26,117 31,115 27,120 32,118 35,121 35,124 32,125 35,126 35,128 38,130 38,133 32,132 36,135 35,136 38,136 36,138 38,138 38,140 44,142 45,145 42,149 47,147 49,148 47,152 50,148 53,152 58,151 61,154 54,160 44,163 45,165 44,167 54,160 58,159 56,159 56,158 61,158 62,162 61,164 66,162 70,168 70,174 67,175 70,175 69,176 71,179 63,185 54,187 45,197 36,199 30,197 9,198 6,200 4,207 0,207 0,213 10,208 20,209 22,211 20,212 22,213 21,216 16,220 12,218 7,220 12,221 14,223 17,222 19,223 15,229 18,229 20,238 23,238 23,240 25,241 30,244 35,241 38,244 38,246 40,247 25,253 25,255 23,254 21,255 21,257 14,265 11,262 12,254 11,255 20,247 22,250 22,248 27,246 18,246 21,242 19,241 18,244 12,248 11,246 9,249 5,248 6,252 0,255 0,320ZM18,86 15,84 16,83 19,84 18,86ZM72,185 69,187 70,190 64,204 68,199 68,201 72,200 68,204 70,203 68,205 72,205 73,206 73,205 73,209 77,205 78,207 81,206 82,207 83,209 79,212 82,213 80,216 86,213 81,220 82,220 81,222 83,223 87,219 85,223 85,225 88,223 87,230 85,233 83,234 83,229 80,232 81,226 79,221 77,226 78,225 75,226 73,231 70,231 69,230 76,223 72,223 71,225 68,225 70,222 64,224 55,223 51,224 50,223 50,220 55,215 51,214 53,213 53,214 55,209 57,210 56,206 59,205 58,203 63,190 69,184 72,185ZM524,-8 521,-5 517,-6 516,-7 524,-8ZM490,4 493,5 493,8 487,9 488,6 490,6 490,4ZM500,-1 502,0 498,4 494,4 495,3 497,2 500,-2 500,-1ZM480,14 483,12 485,12 485,14 482,16 476,17 472,17 478,14 479,10 481,7 483,7 480,14ZM477,11 477,14 473,14 473,12 477,11ZM289,-98 283,-97 281,-98 281,-99 290,-100 289,-98ZM283,-60 281,-64 281,-67 283,-66 283,-60ZM287,-54 290,-50 283,-50 282,-53 287,-54ZM274,-100 275,-98 279,-97 279,-93 281,-92 269,-87 270,-86 265,-77 270,-79 278,-77 278,-76 271,-76 273,-74 279,-72 284,-73 285,-69 283,-68 273,-69 260,-67 265,-66 267,-63 276,-61 279,-55 278,-52 273,-53 266,-50 263,-51 266,-50 270,-51 270,-46 273,-50 275,-50 279,-43 269,-41 264,-42 265,-45 264,-46 262,-41 273,-38 272,-35 262,-33 251,-38 248,-36 244,-39 248,-35 241,-33 234,-34 238,-32 232,-31 252,-34 264,-29 262,-21 252,-25 249,-30 237,-27 248,-29 249,-26 246,-23 249,-24 264,-17 261,-14 261,-12 262,-14 265,-15 267,-5 262,-5 261,-9 260,-4 256,-5 253,-6 249,-12 242,-16 235,-16 242,-15 242,-12 237,-10 227,-10 229,-9 229,-7 223,-4 237,-5 232,-1 233,0 235,-2 244,-4 262,-0 253,3 254,4 251,4 251,6 246,7 238,13 214,17 214,19 212,19 205,16 206,20 200,24 191,36 188,38 184,36 186,39 173,44 172,43 176,37 171,36 173,37 171,41 169,40 171,43 160,44 163,47 159,50 154,50 160,55 156,58 152,57 157,59 157,63 153,69 148,68 151,70 150,73 144,73 148,74 148,81 146,83 147,84 143,95 138,94 142,96 143,99 142,101 138,100 140,101 135,101 136,97 134,100 130,98 133,93 130,96 126,94 127,88 121,92 114,93 114,91 116,90 112,90 107,84 107,81 110,79 105,80 106,78 101,75 104,70 101,72 95,64 94,60 102,58 93,58 99,53 103,56 103,53 100,52 98,48 99,52 96,54 96,52 92,58 89,47 97,42 89,45 85,44 85,40 84,40 96,31 86,38 83,38 84,34 90,31 82,30 81,26 89,22 100,25 97,23 98,22 90,22 82,25 85,18 94,19 97,16 91,18 84,17 86,14 97,14 99,12 96,13 97,9 102,8 97,8 101,-0 90,-1 80,-4 77,-7 79,-8 87,-8 99,-4 96,-6 96,-9 93,-10 97,-10 86,-12 87,-15 93,-17 84,-16 85,-18 82,-22 82,-24 81,-23 83,-19 80,-17 81,-15 76,-14 71,-16 73,-21 75,-24 71,-22 73,-24 71,-25 75,-26 76,-29 71,-30 73,-33 68,-36 70,-38 68,-41 62,-41 67,-45 54,-54 56,-55 54,-57 27,-64 15,-61 6,-62 8,-60 0,-61 0,-74 9,-73 10,-75 7,-77 0,-75 0,-91 12,-92 18,-100Z', PX = lon => (lon + 68) * 5.7358, PY = lat => (70 - lat) * 10; // Natural Earth 1:50m, public domain; flat map true at 55 degrees north
  const map = (box, more) => `<svg viewBox="${box}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of the North Atlantic and Europe"><rect x="-400" y="-400" width="1500" height="1200" fill="#16252d"/><path d="${COAST}" fill="#4c5a55" stroke="#81908a" stroke-width=".6"/>${more}</svg>`;
  const word = (lon, lat, s, k = '') => `<text x="${PX(lon)}" y="${PY(lat)}" ${k}>${s}</text>`;
  const LAND = word(-45, 63.2, 'Greenland') + word(-19, 64.3, 'Iceland') + word(-2, 53, 'Britain');
  const ART = {
    lines:() => map('55 40 300 180', `<rect x="${PX(-38)}" y="-400" width="${PX(-26) - PX(-38)}" height="1200" fill="#d9b25c" opacity=".3"/><path d="M${PX(-38)} -400V800" stroke="#e58b73" stroke-width="1.4"/><path d="M${PX(-26)} -400V800" stroke="#9cc7e6" stroke-width="1.4" stroke-dasharray="5 3"/>${LAND}
      ${word(-39, 57.9, '38\u00b0 West', 'text-anchor="end" fill="#f0a793"')}${word(-39, 56.8, 'German zone, east of here', 'text-anchor="end" fill="#f0a793"')}${word(-25, 57.9, '26\u00b0 West', 'text-anchor="start" fill="#b7d8ef"')}${word(-25, 56.8, 'American patrols, as far as here', 'text-anchor="start" fill="#b7d8ef"')}`),
    east:() => `<div class="pan">${map('375 80 250 165', word(11, 51.6, 'Germany') + word(33, 54.5, 'Soviet Union'))}</div>`,
    book:() => { const ship = (y, m) => `<g transform="translate(0 ${y})"><path d="M20 30h150l-9 11H31z"/>${m}</g>`; return `<svg viewBox="0 8 420 290" preserveAspectRatio="xMidYMin meet" role="img" aria-label="A recognition book, open at a page of silhouettes"><rect x="-600" width="1700" height="400" fill="#1b2023"/><path d="M14 22h192v208H14z" fill="#d8cfb4"/><path d="M214 22h192v208H214z" fill="#e2dac1"/><path d="M206 22h8v208h-8z" fill="#8f8568"/>
      <g fill="#2c3032">${ship(44, '<path d="M50 24h22v6H50zM118 24h22v6h-22zM84 12h12v18H84zM102 16h9v14h-9zM88 0h2v14h-2z"/>')}${ship(110, '<path d="M44 24h18v6H44zM66 20h16v10H66zM126 24h20v6h-20zM92 14h10v16H92zM106 16h8v14h-8zM96 0h2v16h-2zM118 6h2v24h-2z"/>')}${ship(168, '<path d="M46 24h20v6H46zM132 24h20v6h-20zM80 10h14v20H80zM100 14h8v16h-8zM112 14h8v16h-8z"/>')}
      <g transform="translate(200 60) scale(1.02)"><path d="M18 62h160l-7 14H28z"/><path d="M38 54h20v8H38zM54 47h20v8H54zM104 53h18v9h-18zM126 47h20v8h-20zM146 54h20v8h-20zM26 57h14v2H26zM40 50h16v2H40zM144 50h16v2h-16zM164 57h14v2h-14z"/><path d="M76 40h16v22H76zM94 36h9v26h-9z"/><path d="M82 8h8v8h-8zM85 14l-7 28h2l6-26 6 26h2l-7-28zM115 14h6v6h-6zM117 18l-5 36h2l4-32 4 32h2l-5-36z"/></g></g>
      <g stroke="#8f8568" stroke-width="2"><path d="M232 172h150M232 184h132M232 196h142M232 208h96"/></g></svg>`; },
    key:() => `<svg viewBox="0 62 420 236" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A radio key and a sheet of paper"><rect width="420" height="400" fill="#231d18"/><path d="M0 168h420v232H0z" fill="#3a2c20"/><path d="M226 92l142 12-10 118-150-16z" fill="#ddd5be"/><g stroke="#8b846f" stroke-width="3"><path d="M242 116l108 9M240 131l104 9M238 146l108 10M236 161l78 7"/></g>
      <path d="M46 176h132l10 20H38z" fill="#15110e"/><path d="M58 164h96v12H58z" fill="#2d2824"/><path d="M96 142h14v24H96zM138 148h10v18h-10z" fill="#a88a4a"/><g class="arm"><path d="M52 143h106v6H52z" fill="#c4a45c"/><path d="M50 124h22v6H50z" fill="#0c0a09"/><path d="M57 130h8v15h-8z" fill="#0c0a09"/></g></svg>`,
    table:() => { let c = ''; for (const x of [70, 150, 230, 310]) c += `<path d="M${x} 92h38v44h-38z" fill="#3a2a20"/><path d="M${x + 5} 97h28v24h-28z" fill="#5b4130"/>`; for (const x of [40, 134, 246, 340]) c += `<path d="M${x} 188h46v62h-46z" fill="#2c201a"/><path d="M${x + 6} 194h34v34h-34z" fill="#4b3527"/>`;
      return `<svg viewBox="0 0 420 290" preserveAspectRatio="xMidYMin meet" role="img" aria-label="A long table, empty chairs and a map of the Atlantic"><rect x="-600" width="1700" height="400" fill="#25282a"/><svg x="110" y="10" width="200" height="74" viewBox="40 20 540 200" preserveAspectRatio="xMidYMid slice"><rect width="700" height="400" fill="#b9b08f"/><path d="${COAST}" fill="#857b5c"/></svg><rect x="110" y="10" width="200" height="74" fill="none" stroke="#6b5a3b" stroke-width="3"/>${c.slice(0, c.indexOf('<path d="M40 188'))}<path d="M56 128h308l44 64H12z" fill="#6d4a30"/><path d="M12 192h396v10H12z" fill="#4a3120"/>${c.slice(c.indexOf('<path d="M40 188'))}</svg>`; }
  };

  // ---------- sound: wind, diesels, a radio key and a clock, made here. The battle's own sound setting turns them off ----------
  const A = {c:null, w:null, d:null, k:0};
  function hear(p){
    if (!SND.opt.on){ if (A.c) A.c.suspend(); return; }
    try {
      if (!A.c){ const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.c = new C(), b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; for (let i = 0; i < 4000; i++){ const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); }
        const src = f => { const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = b; s.loop = true; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = 0; s.connect(q); q.connect(g); s.start(); return g; };
        A.w = src(700); A.w.connect(c.destination); A.d = src(120); const m = c.createGain(), o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = 7.5; a.gain.value = 0.45; m.gain.value = 0.55; o.connect(a); a.connect(m.gain); A.d.connect(m); m.connect(c.destination); o.start(); }
      A.c.resume().catch(() => {}); const v = Math.min(100, Math.max(0, SND.opt.vol)) / 100, to = (g, x) => g.gain.setTargetAtTime(x * v, A.c.currentTime, 0.5);
      to(A.w, p.pic && !['sunset'].includes(p.pic) ? 1.3 : 0); to(A.d, ['tower', 'masts', 'one', 'away', 'far'].includes(p.pic) ? 2.6 : 0); clearInterval(A.k);
      const tick = (f, len, gain) => { if (!Q.on || !SND.opt.on) return; const o = A.c.createOscillator(), g = A.c.createGain(), t = A.c.currentTime; o.frequency.value = f; o.type = 'square'; g.gain.setValueAtTime(gain * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(A.c.destination); o.start(t); o.stop(t + len + 0.02); };
      if (p.art === 'key'){ const s = '101110100010111010001010'; let i = 0; A.k = setInterval(() => { if (s[i % s.length] === '1') tick(1900, 0.03, 0.05); if (++i > 48) clearInterval(A.k); }, 110); }
      if (p.art === 'east') A.k = setInterval(() => tick(2600, 0.02, 0.05), 1000);
    } catch(e){ A.c = null; }
  }
  const hush = () => { clearInterval(A.k); if (A.c) A.c.suspend(); };

  // ---------- the screen ----------
  const css = document.createElement('style'); css.textContent = `
body.shot{overflow:hidden;--sw:min(440px,48vw)}body.shot .app,body.shot .app *{visibility:hidden!important}
body.shot #view{visibility:visible!important;position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;z-index:20}
body.shot.sside #view{width:calc(100vw - var(--sw))}body.shot.snone #view{visibility:hidden!important}
#shot{position:fixed;inset:0;z-index:21;color:#eef2f2;font-size:17px;line-height:25px;touch-action:none;user-select:none;-webkit-user-select:none}#shot[hidden]{display:none}
#shot button{font:inherit;color:inherit}#shot .art{position:absolute;inset:0;background:#0b0f12;overflow:hidden}#shot .art[hidden]{display:none}#shot .art svg{width:100%;height:100%;display:block}#shot .art>svg{overflow:visible}#shot .art text{font:500 7px var(--cond);fill:#e6ebe6;text-anchor:middle}#shot .art text[text-anchor=end]{text-anchor:end}#shot .art text[text-anchor=start]{text-anchor:start}#shot .art text[fill="#f0a793"]{fill:#f0a793}#shot .art text[fill="#b7d8ef"]{fill:#b7d8ef}
#shot .mask{position:absolute;inset:0;overflow:hidden;pointer-events:none}#shot .mask[hidden]{display:none}body.sside #shot .mask{right:var(--sw)}#shot .mask i{position:absolute;left:50%;top:50%;width:min(94vh,94%);height:auto;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 200vmax #050708,inset 0 0 60px rgba(0,0,0,.55)}
#shot .mask.scope i::before,#shot .mask.scope i::after{content:"";position:absolute;background:rgba(5,8,9,.6)}#shot .mask.scope i::before{left:0;right:0;top:50%;height:1px}#shot .mask.scope i::after{top:0;bottom:0;left:50%;width:1px}
#shot .rail{position:absolute;left:0;right:0;bottom:0;height:24%;pointer-events:none}#shot .rail[hidden]{display:none}#shot .rail svg{width:100%;height:100%}
#shot .white{position:absolute;left:58%;top:50.6%;width:46px;height:3px;border-radius:50%;background:#f3f6f6;filter:blur(1px);opacity:.85;pointer-events:none;animation:shotw 3.6s ease-out forwards}#shot .white[hidden]{display:none}@keyframes shotw{0%{opacity:0;transform:scaleX(.2)}20%{opacity:.9;transform:none}70%{opacity:.7}100%{opacity:0}}
#shot .dark{position:absolute;inset:0;background:#07090a;opacity:0;pointer-events:none;transition:opacity .9s}#shot.sdark .dark{opacity:1}#shot.sdawn .dark{animation:shotd 3s ease-out both}@keyframes shotd{from{opacity:1}to{opacity:0}}
#shot .top{position:absolute;left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));top:14px;display:flex;align-items:flex-start;gap:12px;pointer-events:none;z-index:2}
#shot .x{margin-left:auto;pointer-events:auto;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid rgba(238,242,242,.4);background:rgba(10,14,17,.88)}
#shot .panel{position:absolute;left:50%;bottom:max(20px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(760px,calc(100% - 32px));max-height:62%;display:flex;flex-direction:column;border-radius:12px;background:rgba(12,17,20,.93);border:1px solid rgba(238,242,242,.16);touch-action:pan-y}
#shot .panel .in{padding:18px 22px 4px;overflow-y:auto;overscroll-behavior:contain}#shot .panel .in:focus{outline:none}#shot .panel p{margin:0 0 12px}#shot .panel h2{margin:0 0 10px;font:600 28px/32px var(--cond)}#shot.shotturn .panel{border:2px solid #f0c869}#shot.shotturn .panel h2{color:#f0c869}#shot .panel .hint{color:#c3ccce}#shot .panel ul{margin:0 0 12px;padding-left:20px}#shot .panel li{margin-bottom:6px}
#shot .panel .sr{font-size:13px;line-height:20px;color:#b4bec1}#shot .panel .sr a{color:inherit;padding:4px 0}#shot .panel footer{display:flex;gap:10px;padding:8px 22px 18px}#shot .panel footer{flex-wrap:wrap}#shot .panel footer p{flex:1 0 100%;margin:0 0 2px}#shot .panel footer button{flex:1 1 0;min-height:48px;padding:6px 12px;border-radius:8px;border:1px solid rgba(238,242,242,.45);background:#222c32;line-height:20px}@media(hover:hover){#shot .panel footer button:hover,#shot .x:hover{background:#33414a}}
#shot :focus-visible{outline:3px solid #f0c869;outline-offset:2px}
#shot .panel[hidden]{display:none}#shot.card .panel{top:50%;bottom:auto;transform:translate(-50%,-50%);max-height:calc(100% - 132px);width:min(640px,calc(100% - 32px))}#shot.card.open .panel{background:rgba(12,17,20,.9)}
body.sside #shot .panel{left:auto;right:0;top:0;bottom:0;transform:none;width:var(--sw);max-height:none;border-radius:0;border-width:0 0 0 1px;background:#10171b;padding-top:62px;padding-right:env(safe-area-inset-right,0px)}body.sside #shot .panel .in{flex:1}
#shot ol.ch{list-style:none;margin:0 0 16px;padding:0;font:600 24px/36px var(--cond)}#shot ol.ch li{position:relative;width:max-content;margin:0;transition:opacity .6s}#shot ol.ch li::after{content:"";position:absolute;left:-4px;right:-4px;top:52%;height:3px;background:#e58b73;transform:scaleX(0);transform-origin:left;transition:transform .7s}#shot ol.ch li.off{opacity:.55}#shot ol.ch li.off::after{transform:none}
#shot .pan{position:absolute;inset:0}#shot .pan svg{overflow:visible;animation:shotp 6s ease-in-out both}@keyframes shotp{from{transform:translateX(72%)}to{transform:none}}#shot .arm{animation:shotk .33s 14 alternate}@keyframes shotk{to{transform:rotate(-1.6deg);transform-origin:104px 146px}}
@media(max-height:480px){#shot{font-size:15px;line-height:21px}#shot .top{top:8px}#shot .panel .in{padding:12px 16px 2px}#shot .panel p,#shot .panel ul{margin-bottom:8px}#shot .panel li{margin-bottom:3px}#shot .panel h2{font-size:22px;line-height:25px;margin-bottom:6px}#shot .panel footer{padding:6px 16px 10px;gap:8px}#shot .panel footer button{min-height:44px;padding:4px 6px}#shot.card .panel{top:54%;max-height:calc(100% - 72px)}#shot ol.ch{font-size:19px;line-height:27px;columns:2;margin-bottom:8px}body.sside #shot .panel{padding-top:0}body.sside #shot .panel h2{padding-right:96px;min-height:36px}#shot .panel{max-height:56%;bottom:8px}}
@media(max-height:400px){body.shot{--sw:54vw}#shot{font-size:14px;line-height:19px}body.sside #shot .panel .in{padding:6px 16px 0}body.sside #shot .panel h2{min-height:0;margin-bottom:2px;font-size:20px;line-height:22px}body.sside #shot .panel p,body.sside #shot .panel ul{margin-bottom:4px}body.sside #shot .panel li{margin-bottom:0}body.sside #shot .panel footer{padding-top:2px}body.sside #shot .panel .in>h2+p{padding-right:84px}}
@media(max-width:700px) and (orientation:portrait){body.shot.sside #view{width:100vw;height:44dvh}body.sside #shot .mask{right:0;bottom:56%}body.sside #shot .mask i{width:min(42vh,94%)}body.sside #shot .panel{top:44dvh;width:100%;padding-top:0}#shot .panel footer{flex-wrap:wrap}#shot .panel footer button{flex:1 1 30%}}
@media(prefers-reduced-motion:reduce){#shot *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(css);
  const box = document.createElement('section'); box.id = 'shot'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'The shot');
  box.innerHTML = `<div class="art" hidden></div><div class="mask" hidden><i></i></div><div class="white" hidden></div><div class="rail" hidden><svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 24Q200 -4 400 24V60H0z" fill="#191e20"/><path d="M0 24Q200 -4 400 24" fill="none" stroke="#454d50" stroke-width="2.5"/><path d="M0 9Q200 -19 400 9" fill="none" stroke="#2b3234" stroke-width="1.6"/></svg></div><div class="dark"></div>
    <div class="top"><button class="x" data-s="leave">Leave</button></div><div class="panel"><div class="in" tabindex="-1"></div><footer></footer></div>`;
  document.body.appendChild(box); const q = s => box.querySelector(s), body = document.body.classList;

  function sources(p){ const l = (p.src || []).map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join(' \u00b7 '); return (l ? `<p class="sr">Sources: ${l}</p>` : '') + (p.own ? `<p class="sr">${p.own}</p>` : ''); }
  function show(id){
    if (id === 'leave') return close(); if (id === 'fire') return fire(); if (id === 'after') id = Q.run && Q.run.kind === 'lost' ? 'chapters' : 'again';
    let p = PAGES[id]; if (!p) return; if (p.by && Q.run) p = Object.assign({}, p, p.by[Q.run.kind]); clearTimeout(Q.wait); Q.page = id; Q.ended = false; q('.panel').hidden = false;
    box.className = (p.card ? 'card' : '') + (id === 'open' ? ' open' : '') + (p.warn ? ' shotturn' : ''); body.toggle('sside', !!p.side); body.toggle('snone', !p.pic);
    q('.art').hidden = !!p.pic; q('.art').innerHTML = p.art ? ART[p.art]() : '';
    q('.in').innerHTML = (p.title ? `<h2>${p.title}</h2>` : '') + (p.lead ? `<p>${p.lead}</p>` : '') + (p.list ? `<ol class="ch">${p.list.map(x => `<li>${x}</li>`).join('')}</ol>` : '') + (p.know ? `<p style="margin-bottom:4px"><b>What you know</b></p><ul>${p.know.map(x => `<li>${x}</li>`).join('')}</ul>` : '') + (p.text || []).map(x => `<p>${x}</p>`).join('') + (p.hint ? `<p class="hint">${p.hint}${Q.touch ? '' : ' (arrow keys, or drag)'}</p>` : '') + sources(p);
    q('footer').innerHTML = (p.after ? `<p>${p.after}</p>` : '') + (p.pick || p.go || [[p.next, 'Next']]).map(([k, l], i) => `<button data-s="${k}"${!p.pick && !i ? ' data-next' : ''}>${l}</button>`).join('');
    if (p.pic) picture(p.pic); else { q('.mask').hidden = q('.rail').hidden = q('.white').hidden = true; Q.pic = ''; }
    if (p.list) cross(); hear(p); q('.in').scrollTop = 0; q('.in').focus({preventScroll:true});
  }
  // her later chapters are crossed out one at a time, then come back
  function cross(){
    const l = [...box.querySelectorAll('.ch li')]; if (still()){ l.forEach(x => x.classList.add('off')); return; } let i = 0;
    const go = () => { if (Q.page !== 'chapters') return; if (i < l.length){ l[i++].classList.add('off'); Q.wait = setTimeout(go, i === l.length ? 5000 : 1100); } else l.forEach(x => x.classList.remove('off')); }; Q.wait = setTimeout(go, 900);
  }
  function picture(k){
    const P = PICS[k], light = P.light || 'overcast', sea = P.sea ?? 2, vis = light === 'dusk' ? 30000 : 17000; if (!Q.S || Q.key !== light + sea + vis) stage(light, sea, vis);
    if (Q.pic === k && k === 'sunset') return; const b = Q.S.ships[0]; b.x = b.y = 0; Q.pic = k; Q.t = 0; Q.held = false; BT.parts = []; BT.flashes = []; Q.S.fx = []; GFX.clear(); Q.look = Object.assign({from:0, pit:0, mag:1}, P.set()); BT.sel = Q.look.from;
    const L = Q.look; q('.mask').hidden = !L.mask; q('.mask').className = 'mask ' + (L.mask || ''); q('.rail').hidden = !L.rail; const w = q('.white'); w.hidden = true; if (L.white){ void w.offsetWidth; w.hidden = false; }
    if (P.dawn){ box.classList.remove('sdawn'); void box.offsetWidth; box.classList.add('sdawn'); } // black, then gray
    point(); if (still()) freeze();
  }
  // the camera of battle.js reads BT.look; the picture must not ease in from the last one
  function point(){
    const L = Q.look, c = $('#view'), w = c.clientWidth, h = c.clientHeight, mask = L.mask ? h / (Math.min(w, h) * 0.94) : 1, b = L.brg * RAD, u = Q.S.ships[BT.sel];
    Object.assign(BT.look, {uid:u.id, lock:null, gl:L.mag > 1, mag:L.mag, brg:b, cb:b, pit:L.pit * RAD, cp:L.pit * RAD, h:u.hdg * RAD, f:EYE / L.mag * h / (Math.min(w, h) * 0.94)});
    if (L.mag <= 1) BT.look.f = EYE; if (!BT.look.off) BT.look.off = [0, 0, 0]; return mask;
  }
  // reduced motion: the page's own drawing stops, and each picture is drawn once
  function freeze(){ SC.manual = true; clearTimeout(Q.still); let n = 0; const go = () => { if (!Q.on || !Q.S) return; point(); BAT.renderBattle(performance.now()); if (++n < 8) Q.still = setTimeout(go, 60); }; go(); }
  function advance(dt){
    if (!Q.on || !Q.S || !Q.pic) return; Q.t += dt; const P = PICS[Q.pic]; if (P.tick && !still()) P.tick(Q.t, dt);
    const L = Q.look; if (L.free) L.brg = Math.min(L.free[1], Math.max(L.free[0], L.brg)); point(); if (Q.run && !Q.run.done && Q.page === 'firing') Q.run.step(6);
  }
  function loop(ts){ if (!Q.on) return; Q.raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (ts - Q.last) / 1000 || 0); Q.last = ts; if (!Q.manual) advance(dt); }

  // ---------- firing ----------
  function fire(seed){
    Q.run = shoot(seed ?? (Math.random() * 4294967296) >>> 0); Q.page = 'firing'; Q.ended = false;
    if (still()) return verdict(true);
    box.className = ''; body.remove('sside', 'snone'); q('.in').innerHTML = ''; q('footer').innerHTML = ''; q('.panel').hidden = true; q('.art').hidden = true;
    box.setAttribute('tabindex', '-1'); box.focus({preventScroll:true}); picture('shot'); hear({pic:'shot'});
  }
  function verdict(now){ if (Q.ended || !Q.run) return; Q.ended = true; box.classList.add('sdark'); Q.wait = setTimeout(() => { if (Q.on && Q.page === 'firing') show(Q.run.step(0).kind); q('.panel').hidden = false; }, now ? 0 : 1400); q('.panel').hidden = !now; }

  // ---------- in and out ----------
  function open(id = 'open'){
    if (Q.on || !BAT) return; if (!BT.active) BAT.enterBattle(); Q.on = true; Q.was = {manual:SC.manual, focus:document.activeElement}; Q.touch = body.contains('touch'); Q.run = Q.S = null; Q.key = ''; Q.pic = '';
    body.add('shot'); box.hidden = false; q('.panel').hidden = false; stage('overcast', 2, 17000); SND.start(Q.S); show(id); Q.last = performance.now(); cancelAnimationFrame(Q.raf); Q.raf = requestAnimationFrame(loop);
  }
  function close(){
    if (!Q.on) return; Q.on = false; clearTimeout(Q.wait); clearTimeout(Q.still); cancelAnimationFrame(Q.raf); hush(); body.remove('shot', 'sside', 'snone'); box.hidden = true; box.className = ''; SC.manual = Q.was.manual; Q.S = Q.run = null;
    BAT.leaveBattle(); BAT.enterBattle(); const b = $('#shotIn'); if (b) b.focus();
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) show(b.dataset.s); });
  // the page's own shortcuts must not reach the game behind
  addEventListener('keydown', e => {
    if (!Q.on || document.querySelector('dialog[open]')) return; e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = document.activeElement, btn = a && box.contains(a) && a.matches('button,a'), L = Q.look, side = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (e.key === 'Escape'){ e.preventDefault(); return close(); }
    if (side && L && L.free && Q.pic){ e.preventDefault(); Q.held = true; L.brg += side * 12 / L.mag; if (still()) freeze(); return; }
    if (side && btn && a.parentNode.tagName === 'FOOTER'){ e.preventDefault(); const l = [...a.parentNode.querySelectorAll('button')]; l[(l.indexOf(a) + side + l.length) % l.length].focus(); return; }
    if ((e.key === 'Enter' || e.key === ' ' && !btn) && !btn){ const n = q('[data-next]'); if (n && !q('.panel').hidden){ e.preventDefault(); if (!e.repeat) n.click(); } }
    if (e.key === 'Tab'){ const l = [...box.querySelectorAll('button,a')].filter(x => x.getClientRects().length), i = l.indexOf(a); if (!l.length) return; if (e.shiftKey ? i <= 0 : i === l.length - 1){ e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } }
  }, true);
  let drag = null; box.addEventListener('pointerdown', e => { if (e.target.closest('.panel,button') || !Q.look || !Q.look.free) return; drag = e.clientX; Q.held = true; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (drag === null || !Q.look || !Q.look.free) return; Q.look.brg -= (e.clientX - drag) * 46 / Q.look.mag / $('#view').clientHeight; drag = e.clientX; if (still()) freeze(); });
  for (const k of ['pointerup', 'pointercancel']) box.addEventListener(k, () => { drag = null; Q.held = false; });
  addEventListener('keyup', () => { Q.held = false; }); addEventListener('resize', () => { if (Q.on && Q.S && Q.pic && still()) freeze(); });
  // the way in: a card above the historical scenarios. Texas mode can call SHOT.open() instead
  const host = $('#bbody'), IN = `<div class="card" id="shotCard"><div class="t">The shot: Texas and U-203</div><div class="note">19 to 20 June 1941 \u00b7 a story with a decision, not a battle</div><p>A German submarine follows an American battleship for hours. America is not at war. What if the captain had been given a shot?</p><button class="btn" id="shotIn">Open the story</button></div>`; // NEW: this card
  const enter = () => { const c = host.querySelector('.card'); if (BT.ui === 'setup' && c && !$('#shotCard') && host.querySelector('[data-bmode=scenario][aria-pressed=true]')) c.insertAdjacentHTML('beforebegin', IN); };
  if (host){ new MutationObserver(enter).observe(host, {childList:true}); host.addEventListener('click', e => { if (e.target.closest('#shotIn')) open(); }); }
  return {open, close, show, shoot, fire, advance, state:Q, PAGES, SHIPS, TORP, SHOT};
};
