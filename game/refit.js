// Texas mode, chapter 2: the refit decisions. Eight choices the Navy really faced, six for 1924 to 1926 and two for 1940 and 1942.
// Facts and sources: claude/research-texas-refit-decisions.md in the project; each source below was opened on 25 Dec 2026.
// Words marked OLD were already written there. All the others were approved by Randy, 25 Dec 2026.
//
// How it stands beside the game
//   Texas is lent to the 3D view (ST.d) while the chapter is open, as the home screen does. The player's own design waits in S.own and is put back on
//   the way out. renderAll saves whatever is in ST.d, so nothing here may call it while she is lent.
//   Figures come from compute() and refitCost(). Prices and rules are only read, never changed.
//   The choices are kept in 'bsd.refit'. If saving fails the chapter still works until the page is closed.
//
// TO OPEN IT FROM ELSEWHERE: REFIT.open({done}) works from the designer and from the home screen. done(finished) runs when it closes.
// WHAT IF: as soon as one choice differs from the Navy's, the tag says so and stays, unless the player goes back and changes that choice.
// There is no tag for history (Randy, 25 Dec 2026): without one, the ship is the real one. Cards marked plain or real show real ships and never have it.
window.__BSD_REFIT = api => {
  const {$, ST, SC, CAM, HM, LN, BT, LS, TEMPLATES, SRC, esc, clone, compute, refitCost, rebuild, cwOn, dNarrow, pLand, dOn, homeShow, fireTurret} = api;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), num = n => Math.round(n).toLocaleString('en-US');

  // ---------- sources: [title, short name on the card, address]. No Wikipedia, no forum ----------
  const Q = {
    refit:['Modernization, 1925 to 1927, battleshiptexas.info', 'Refit history', 'https://battleshiptexas.info/html/History/1925-1927.html'],
    sr664:['Senate Report 664, 1924', 'Senate report, 1924', 'https://www.govinfo.gov/content/pkg/SERIALSET-08221_00_00-164-0664-0000/pdf/SERIALSET-08221_00_00-164-0664-0000.pdf'],
    sr847:['Senate Report 847, May 1926', 'Senate report, 1926', 'https://www.govinfo.gov/content/pkg/SERIALSET-08526_00_00-088-0847-0000/pdf/SERIALSET-08526_00_00-088-0847-0000.pdf'],
    navyClass:['New York class, Naval Historical Center', 'Navy class page', 'https://ibiblio.org/hyperwar/OnlineLibrary/photos/usnshtp/bb/bb34cl.htm'],
    ksu:['The Influence of Naval Arms Limitation on US Naval Innovation, John T. Kuehn, Kansas State University, 2007, pages 158 to 163', 'Kansas State study', 'https://krex.k-state.edu/bitstreams/e177a66a-17b7-4749-ae04-9f332d8817cb/download'],
    denby:['Secretary of the Navy Denby to the Secretary of State, March 1924, Foreign Relations of the United States', 'Navy Secretary, 1924', 'https://history.state.gov/historicaldocuments/frus1924v01/d8'],
    hughes:['Secretary of State Hughes to the House Committee on Naval Affairs, 6 January 1925, Foreign Relations of the United States', 'Secretary of State, 1925', 'https://history.state.gov/historicaldocuments/frus1924v01/d12'],
    coolidge:['President Coolidge, news conference, 9 January 1925, American Presidency Project', 'President Coolidge, 1925', 'https://presidency.ucsb.edu/node/349087'],
    vote:['Gun Elevation: Voted Out by Senate, New Zealand Times, 21 January 1925, National Library of New Zealand', 'newspaper, January 1925', 'https://paperspast.natlib.govt.nz/newspapers/NZTIM19250121.2.62'],
    navweaps:['14-inch/45 gun, NavWeaps', 'NavWeaps', 'https://www.navweaps.com/Weapons/WNUS_14-45_mk10.php'],
    masts:['Great Idea Defeated by Physics, Naval History magazine, U.S. Naval Institute, 2022', 'Naval Institute', 'https://www.usni.org/magazines/naval-history/2022/february/great-idea-defeated-physics'],
    michigan:['Michigan, forward cage mast fallen, photo NH 46283, U.S. Navy', 'Navy photo of the fallen mast', 'https://ibiblio.org/hyperwar/OnlineLibrary/photos/images/h46000/h46283c.htm'],
    back:['On the Back of the Fleet, Naval History magazine, U.S. Naval Institute, 1990', 'Naval Institute', 'https://www.usni.org/magazines/naval-history/1990/april/back-fleet'],
    act:['Naval Expansion Act, 14 June 1940, Naval History and Heritage Command', 'Act of Congress, 1940', 'https://history.navy.mil/browse-by-topic/wars-conflicts-and-operations/world-war-ii/1941/prelude/naval-expansion-act-14-june-1940.html'],
    time:['Battleships Revamped, TIME, 13 January 1941', 'TIME, January 1941', 'https://time.com/archive/6770110/navy-battleships-revamped/'],
    y41:['1939 to 1941, battleshiptexas.info', 'Ship history, 1941', 'https://battleshiptexas.info/html/History/1939-1941.html'],
    navy:['Texas II, ship history, Naval History and Heritage Command', 'Navy ship history', 'https://history.navy.mil/research/histories/ship-histories/danfs/t/texas-ii.html'],
    nvSalvage:['Salvage of USS Nevada, 1941 to 1942, Naval History and Heritage Command', 'Navy page on Nevada', 'https://www.history.navy.mil/our-collections/photography/wars-and-events/world-war-ii/pearl-harbor-raid/post-attack-ship-salvage/salvage-work-on-uss-nevada--december-1941---april-1942.html'],
    nvGuns:['Nevada class, Navypedia', 'Navypedia', 'https://navypedia.org/ships/usa/us_bb_nevada.htm'],
    guns:['Gun configurations by date, battleshiptexas.info', 'gun list by date', 'https://battleshiptexas.info/images/Weapons/ConfigDate.html'],
    normandy:['Normandy, June 1944, battleshiptexas.info', 'Normandy history', 'https://battleshiptexas.info/html/History/1944-06-06.html'],
    cpi:['Consumer prices since 1913, Federal Reserve Bank of Minneapolis', 'Federal Reserve prices', 'https://www.minneapolisfed.org/about-us/monetary-policy/inflation-calculator/consumer-price-index-1913-']
  };

  // ---------- the player's Texas ----------
  // navy: what was really done. The keys of a choice are its own two answers
  const NAVY = {fuel:'oil', blister:'yes', guns:'15', engine:'keep', mast:'tripod', air:'cat', guns40:'no', war:'short'};
  const FIRST = ['fuel', 'blister', 'guns', 'engine', 'mast', 'air'], T = id => TEMPLATES.find(t => t.id === id);
  const raised = p => p.guns === '30' || p.guns40 === 'yes', differs = p => Object.keys(NAVY).some(k => p[k] && p[k] !== NAVY[k]);
  // her design as the player left her, in 1927 or by June 1941 (y). Coal and cage masts together keep the 1918 model; one without the other is drawn partly from general parts
  function design(p, y = '1927'){
    const a = T('texas').make('1918'), d = T('texas').make(y); const coal = p.fuel === 'coal', cage = p.mast === 'cage';
    if (coal){ d.mach.boiler = a.mach.boiler; d.mach.fuel = a.mach.fuel; d.deck.funnels = a.deck.funnels; }
    if (cage){ d.deck.fore = a.deck.fore; d.deck.main = a.deck.main; }
    if (coal && cage) d.deck = clone(a.deck);
    if (p.blister === 'no') d.hull.bulge = 0; if (raised(p)) d.main.elev = 30; if (p.engine === 'turbine') d.mach.engine = 'turb_g'; if (p.air === 'crane') d.air.cat = 'none';
    return d;
  }
  const mixed = p => (p.fuel === 'coal') !== (p.mast === 'cage');
  // figures for one change alone, made to the ship of 1918
  function alone(f){ const a = T('texas').make('1918'), b = clone(a); f(b); const x = compute(a), y = compute(b), r = refitCost(a, b); return {a:x, b:y, cost:r.cost, months:r.months}; }
  const FIG = {};
  const fig = k => FIG[k] || (FIG[k] = alone({fuel:d => { const z = T('texas').make('1927'); d.mach.boiler = z.mach.boiler; d.mach.fuel = z.mach.fuel; }, blister:d => { d.hull.bulge = T('texas').make('1927').hull.bulge; }, engine:d => { d.mach.engine = 'turb_g'; }}[k]));
  const table = (h, rows) => `<table><thead><tr><td></td>${h.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  // ---------- drawings. None is to scale unless it says so ----------
  const svg = (w, h, label, x) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${x}</svg>`;
  const hull = 'M58 40H142V104Q142 132 112 132H88Q58 132 58 104Z', blis = 'M58 62Q34 70 34 94Q34 118 66 126L58 104ZM142 62Q166 70 166 94Q166 118 134 126L142 104Z';
  const DRAW = {
    blister:() => svg(420, 178, 'Two ships cut across. Without a blister, a torpedo opens the hull itself. With one, the outer hull is opened first and the inner hull is still whole.',
      ['Without', 'With a blister'].map((t, i) => `<g transform="translate(${i * 210} 0)"><path d="M0 72H200V150H0Z" class="sea"/>${i ? `<path d="${blis}" class="bl"/>` : ''}<path d="${hull}" class="hu"/>${i ? '<path d="M142 74V116Q146 120 138 124L166 104V84Z" class="wa"/>' : '<path d="M108 74H142V104Q142 128 112 132H108Z" class="wa"/>'}<path d="${i ? 'M166 94l22-9-7 9 7 9z' : 'M142 94l22-9-7 9 7 9z'}" class="hit"/><text x="100" y="22" text-anchor="middle">${t}</text></g>`).join('') + '<text x="210" y="172" text-anchor="middle" class="sm">Water that comes in is light blue. Not to scale</text>'),
    reach:() => svg(420, 226, 'Two circles around the ship, to scale. The inner one is 23,000 yards, at 15 degrees. The outer one is 34,300 yards, at 30 degrees.',
      `<path d="M0 0H420V226H0Z" class="sea"/><circle cx="210" cy="208" r="172" class="c2"/><circle cx="210" cy="208" r="115.300" class="c1"/><path d="M203 214Q203 199 210 192Q217 199 217 214Z" class="sh"/><text x="210" y="128" text-anchor="middle">15°: 23,000 yards</text><text x="210" y="147" text-anchor="middle" class="sm">(21.0 km)</text><text x="210" y="24" text-anchor="middle">30°: 34,300 yards (31.4 km)</text>`),
    year:() => { const m = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], X = k => 76 + k * 28; return svg(420, 128, 'The year 1942. Nevada leaves Pearl Harbor on 22 April and is back with the fleet late in the year. Texas escorts convoys and is off Morocco on 8 November.',
      m.map((t, k) => `<text x="${X(k) + 14}" y="16" text-anchor="middle" class="sm">${t}</text><path d="M${X(k)} 22V112" class="gr"/>`).join('') + `<text x="0" y="48">Nevada</text><text x="0" y="94">Texas</text><path d="M${X(3.7)} 32H${X(11.3)}V56H${X(3.7)}Z" class="yd"/><text x="${X(7.5)}" y="49" text-anchor="middle" class="dk">Passage and shipyard</text><path d="M${X(0.45)} 78H${X(10.2)}V102H${X(0.45)}Z" class="at"/><text x="${X(4.6)}" y="95" text-anchor="middle" class="dk">Escorts, with short yard visits</text><path d="M${X(10.2)} 72H${X(10.55)}V108H${X(10.2)}Z" class="hit"/><text x="${X(12)}" y="124" text-anchor="end" class="sm">Morocco, 8 to 15 November</text>`); },
    lean:() => svg(420, 170, 'The ship seen from the end, level and then leaning two degrees. The leaning ship points her guns two degrees higher.',
      [0, 1].map(i => { const a = i ? 6 : 0; return `<g transform="translate(${i * 210} 0)"><path d="M0 96H200V150H0Z" class="sea"/><g transform="rotate(${a} 100 96)"><path d="${blis}" transform="translate(0 6)" class="bl"/>${i ? '<path d="M142 68Q166 76 166 100Q166 124 134 132L142 110Z" class="wa"/>' : ''}<path d="${hull}" transform="translate(0 6)" class="hu"/><path d="M82 46V28H118V46Z" class="hu"/><path d="M84 36L30 21" class="gun"/></g><text x="100" y="16" text-anchor="middle">${i ? '17°' : '15°'}</text></g>`; }).join('') + '<text x="210" y="166" text-anchor="middle" class="sm">The lean is drawn larger than it was</text>')
  };

  // ---------- pictures: s = version, or 'mine' for the player's own of 1927 and 'mine41' for her own of June 1941. cam: [yaw, pitch, distance, share of length from the bow, height, side]. top: seen from the foretop ----------
  const V = {
    yard:{s:'1918', yard:1, cam:[0.72, 0.16, 225, 0.5, 12, 0]}, funnel:{s:'1918', spd:14, cam:[1.15, 0.12, 118, 0.45, 18, 0]}, side:{s:'1918', spd:0, cam:[0.92, 0.10, 74, 0.6, 3, 14]},
    guns:{s:'1918', spd:0, bear:90, elev:15, cam:[1.05, 0.07, 92, 0.27, 9, 8]}, engine:{s:'1918', cut:1, cam:[1.45, 0.08, 74, 0.68, 2, 0]},
    mast:{s:'1918', spd:18, top:1}, plane:{s:'1918', spd:0, cam:[1.9, 0.24, 84, 0.61, 10, 0]}, mine:{s:'mine', yard:1, cam:[0.85, 0.15, 215, 0.5, 12, 0]},
    y40:{s:'mine41', spd:0, bear:90, elev:15, cam:[1.05, 0.07, 92, 0.27, 9, 8]}, y42:{s:'mine41', spd:12, light:'overcast', cam:[0.8, 0.12, 215, 0.5, 12, 0]}, sea44:{s:'1944', spd:0, light:'overcast', cam:[2.6, 0.07, 240, 0.5, 12, 0]}
  };
  const TWO = (v, more = {}) => [['1918', {...V[v]}], ['1927', {...V[v], s:'1927', ...more}]];

  // ---------- the cards ----------
  // ask: a choice. opts: [answer, name, what speaks for it]. navy, why: shown after the choice. diff: said to a player who chose otherwise
  // views: buttons that change the picture. show: a figure or table. note, src: behind "How do we know?". est: something on the card is our own reading
  const COMMON = 'For 1925 she is shown as of November 1918, the nearest version we have. The plane platform on Turret 2 was gone by 1922, and the flags are those of that month.';
  const ASK = [
    {k:'fuel', part:'1924 to 1926', t:'Coal or oil?', v:'funnel',
      ask:'Texas burns coal. Her 14 boilers are wearing out and will need replacing before long. About 140 of her men have the job of moving coal.',
      opts:[['coal', 'Stay with coal', 'New boilers of the kind her crew knows. No oil tanks to build.'], ['oil', 'Change to oil', 'More miles from a full load, and fewer men. The Navy has oil boilers to spare, from ships it has scrapped.']],
      navy:'The Navy chose oil. Six boilers did the work of 14, and one funnel took the place of two.', why:'The oil boilers were already on hand. Oil also let her sail more than twice as far. The space where coal had been became room for 285 bunks.',
      diff:'Your Texas keeps her coal, her two funnels and the men who feed the fires.', views:() => TWO('funnel'),
      show:() => { const f = fig('fuel'); return table(['Coal', 'Oil'], [['Range at 10 knots, in this game', num(Math.round(f.a.range / 100) * 100) + ' nautical miles', num(Math.round(f.b.range / 100) * 100) + ' nautical miles'], ['Boilers', '14', '6']]); },
      note:'What speaks for coal is our own reading. The range figures are worked out by the game from estimated fuel loads.', src:['refit', 'sr664'], est:1},
    {k:'blister', part:'1924 to 1926', t:'Fit torpedo blisters?', v:'side',
      ask:'Congress has been told that the old battleships need better protection against submarines. A blister is a second, outer hull along each side. A torpedo would meet it first.',
      opts:[['yes', 'Fit blisters', 'The torpedo bursts farther from the ship’s own hull.'], ['no', 'Leave her sides as they are', 'She stays narrower and a little faster.']],
      navy:'The Navy fitted them. They made her almost 11 feet wider, from 95 feet 3 inches to 106 feet 1 inch (29.0 to 32.3 m).', why:'It was one of three jobs chosen for all six of the oldest battleships. The others were oil fuel and stronger decks.',
      diff:'Your Texas keeps her old sides. Nothing stands between a torpedo and her hull.', views:() => TWO('side'), draw:'blister',
      show:() => { const f = fig('blister'); return table(['Without', 'With'], [['Top speed, in this game', f.a.speed.toFixed(1) + ' knots', f.b.speed.toFixed(1) + ' knots']]); },
      note:'The drawing shows the idea, not a real hit. No torpedo ever struck Texas. The speeds are worked out by the game for blisters alone.', src:['sr664', 'sr847', 'navyClass', 'refit'], est:1},
    {k:'guns', part:'1924 to 1926', t:'Raise the guns?', v:'guns',
      ask:'Her guns rise only 15 degrees. At 30 degrees the shells would fly about half as far again. Congress voted $6.5 million for 13 ships, about $500,000 each. But Britain says it would break the naval treaty.',
      opts:[['15', 'Leave them at 15°', 'No quarrel with Britain. The money goes to other work.'], ['30', 'Raise them to 30°', 'She could hit ships that can’t be reached now.']], draw:'reach',
      // OLD: the wording for the player, first part. Its last two sentences are on the 1940 card
      navy:'In 1922 the Navy’s top advisers wanted longer-range guns for 13 old battleships. Britain said it broke the treaty, and the money was dropped. When money came in 1926, it went to newer ships. Texas was one of the oldest, and might soon be retired.',
      why:'', diff:'Your Texas has the longer reach. From here on she is a ship that never was.',
      views:p => p.guns === '30' ? [['15°', {...V.guns}], ['30°', {...V.guns, elev:30}]] : null,
      note:'Both distances are for armor-piercing shells of the 1940s. In 1924 the Navy gave Texas’s reach as 21,000 yards. The $500,000 is $6.5 million shared among 13 ships.', src:['ksu', 'denby', 'hughes', 'navweaps']},
    {k:'engine', part:'1924 to 1926', t:'New engines?', v:'engine',
      ask:'Texas is driven by steam pistons, an old kind of engine. In 1923 the Navy had plans drawn for a turbine in their place.',
      opts:[['keep', 'Keep the pistons', 'Her crew knows them, and they work.'], ['turbine', 'Fit a turbine', 'A newer kind of engine, which spins instead of pumping up and down.']],
      navy:'The Navy kept the pistons. We don’t know why.', why:'We looked for a reason and found none. The plans were simply not carried out.', diff:'Your Texas gets the turbine that was only ever drawn.',
      show:() => { const f = fig('engine'); return table(['Pistons', 'Turbine'], [['Top speed, in this game', f.a.speed.toFixed(1) + ' knots', f.b.speed.toFixed(1) + ' knots'], ['Cost, in this game', '–', '$' + f.cost.toFixed(2) + ' million'], ['Time in the yard, in this game', '–', f.months + ' months']]); },
      note:'What speaks for each side is our own reading. The game’s figures are for this change alone, at the same power, in 1914 dollars.', src:['refit'], est:1},
    {k:'mast', part:'1924 to 1926', t:'Cage masts or tripods?', v:'mast', viewNote:'The view from the top of the foremast',
      ask:'Your gunners need a high post to see where the shells fall. A cage mast is light, and tests showed it could take hits and stay up. A tripod weighs over four times as much, but it shakes less when the guns fire and the engines run hard. Which will you fit?', // OLD
      opts:[['cage', 'Keep the cages', 'About 20 tons each. Light and tough.'], ['tripod', 'Fit tripods', 'About 90 tons each. Steadier, and strong enough for heavy instruments.']],
      navy:'The Navy chose tripods. New instruments for aiming the guns were heavy and delicate, and needed a steady place.', why:'', diff:'Your Texas keeps her cage masts. So did several newer American battleships, until World War II.', // navy: OLD
      views:() => [['Cage', {...V.mast}], ['Tripod', {...V.mast, s:'1927'}]],
      note:'The weights come from a Navy recommendation of 1918. How much the view shakes here is only an illustration: we found no measurements.', src:['masts', 'refit'], est:1},
    {k:'air', part:'1924 to 1926', t:'How should the plane take off?', v:'plane',
      ask:'Men in a plane can see where her shells fall. But a crane has to put the plane on the water first, and for that Texas must stop.',
      opts:[['crane', 'Keep the crane', 'Nothing to build. But she stops to launch, and a rough sea can keep the plane down.'], ['cat', 'Fit a catapult', 'It throws the plane into the air while she steams on. The limit is $1.35 million for six ships, about $225,000 each.']],
      navy:'The Navy fitted a catapult on the roof of Turret 3. It was the only place free.', why:'A powder charge drove it. An older kind, worked by compressed air, did not suit a turret.', diff:'Your Texas still stops to put her plane on the water.',
      views:() => [['Crane: stopped', {...V.plane}], ['Catapult: under way', {...V.plane, s:'1927', spd:14}]],
      note:'Without a catapult, the Senate was told, ships could lose the use of their planes just when they needed them most. The $225,000 is the limit shared among six ships.', src:['sr847', 'refit', 'back']}
  ];
  const LATE = [
    {k:'guns40', part:'1940', t:'Raise the guns now?', v:'y40', when:'She is shown as of June 1941, the nearest version we have. The dark paint came later than June 1940.',
      ask:'June 1940. German troops are in Paris. Congress allows up to $6 million to modernize three old ships: New York, Texas and Arkansas. The guns could be raised at last.',
      again:'June 1940. German troops are in Paris. Congress allows up to $6 million to modernize three old ships: New York, Texas and Arkansas. Your guns already rise to 30 degrees. In the real ship they still stopped at 15.',
      opts:[['yes', 'Raise the guns', 'The reach she was refused 15 years ago.'], ['no', 'Spend the time on other work', 'Radar, and light guns against aircraft.']],
      navy:'Congress paid for the work at last, but her guns were never raised. In January 1941 TIME magazine reported that work on the three ships had begun. In 1984 an expert looked at her guns. They still stopped at 15 degrees.', // first sentence: OLD, joined up
      why:'We have not found out why.', diff:'Your guns now rise to 30 degrees. From here on she is a ship that never was.', // why: OLD
      views:p => p.guns40 === 'yes' ? [['15°', {...V.y40}], ['30°', {...V.y40, elev:30}]] : null,
      real:'In the autumn of 1941 she did get her first lasting radar, and new light guns against aircraft.', draw:'reach',
      note:'Some books say her guns were raised in 1941. The man who inspected her in 1984 says they were not, and a Navy drawing of 1945 agrees with him.', src:['act', 'time', 'navweaps', 'y41']},
    {k:'war', part:'1942', t:'Rebuild her, or fight on?', v:'y42', when:'On the question card she is shown as of June 1941, the nearest version we have. Her first lasting radar and new light guns came that autumn.',
      ask:'Early 1942. The battleship Nevada was put out of action at Pearl Harbor and has been refloated. She will be rebuilt while she is repaired. Texas is undamaged, and is escorting ships in the Atlantic. What should she get?',
      opts:[['rebuild', 'A long rebuild like Nevada’s', 'Sixteen new 5-inch guns that can fire at ships and aircraft. But she is away for most of the year.'], ['short', 'Short visits to the yard', 'Light guns, a few at a time. She stays in the war.']],
      navy:'The Navy chose short visits. In spring 1942 she lost her last eight 5-inch guns in the hull and got her first 20 mm guns. That November she was off Morocco, and fired 273 of her big shells.',
      why:'We have found no paper that gives the reason.', diff:'A year like Nevada’s would very likely have kept your Texas away from Morocco.',
      views:() => [['Texas, 1944', {s:'1944', spd:0, light:'overcast', cam:[0.8, 0.12, 215, 0.5, 12, 0]}], ['Nevada, 1944', {id:'nevada', s:'1944', spd:0, light:'overcast', cam:[0.8, 0.12, 215, 0.5, 12, 0]}]], draw:'year',
      note:'That she would have missed Morocco is our own reckoning from Nevada’s dates. There is no model of a rebuilt Texas, because she never was: Nevada shows what such a rebuild looked like.', src:['nvSalvage', 'nvGuns', 'navy', 'guns'], est:1}
  ];
  const CARDS = [
    {id:'open', t:'The big refit', v:'yard', text:['Texas is ten years old. A treaty has stopped the building of new battleships, so the old ones have to last.', 'You sit with the people who decide what she will become. The choices are ones the Navy really faced. There is no score, and no wrong answer.'], note:COMMON, src:['refit'], next:'Begin'},
    ...ASK.flatMap(a => [{id:a.k, ask:a}, ...(a.k === 'guns' ? [{id:'protest', t:'Britain objects', v:'guns', part:'1924 to 1926', only:p => p.guns === '30', protest:1,
        text:['Britain protests. It says that raising the guns means rebuilding the ship, and the treaty forbids that. The American Secretary of State disagrees, but he warns of a new arms race. President Coolidge is against it.', 'In January 1925 the Senate votes, 45 to 22, not to take up the money. This is where the real plan stopped. Will yours?'],
        note:'Britain also gave its word that it had not raised the turret guns of any of its own battleships.', src:['hughes', 'coolidge', 'vote', 'ksu']}] : []), {id:a.k + '+', done:a},
      ...(a.k === 'mast' ? [{id:'michigan', plain:1, t:'USS Michigan', part:'15 January 1918', // OLD
        text:['On 15 January 1918 the battleship Michigan was in a gale off Cape Hatteras, North Carolina. She rolled hard, then snapped back. Her front cage mast broke at its narrowest point and fell over the side.', 'Six men died and 13 were hurt. The mast had been damaged by a gun explosion in 1916 and not properly repaired.'],
        note:'Because it was already weak, this mast does not prove that every cage mast was unsafe. We found no source that says it is the reason Texas got tripods.', src:['masts', 'michigan']}] : [])]),
    {id:'sum', t:'Out of the yard', v:'mine', part:'1927', sum:1, note:'The game counts in 1914 dollars. The real price is turned into 1914 dollars with consumer prices, which are only a rough guide to the cost of ships.', src:['refit', 'cpi'], next:'On to 1940'},
    ...LATE.flatMap(a => [{id:a.k, ask:a}, {id:a.k + '+', done:a}]),
    {id:'lean', real:1, t:'What two choices led to', v:'sea44', part:'June 1944', draw:'lean', text:['On 15 June 1944 Texas is off Normandy. The Army has moved inland, almost out of her reach. Her guns stop at 15 degrees. So her crew lets water into the blister on one side. She leans two degrees, and her shells go farther.', 'The blister was fitted against torpedoes. It ended up helping guns that nobody had raised.'], mine:1, note:'Two degrees of lean lift the guns on the high side by about two degrees.', src:['normandy'], next:'Finish'}
  ];
  const cards = () => CARDS.filter(c => !c.only || c.only(S.p)), at = id => cards().findIndex(c => c.id === id);

  // ---------- state ----------
  const S = {on:false, p:{}, id:'open', own:null, know:false, view:0, pic:null, key:'', t:0, clk:0, done:null, end:false};
  { const q = LS.get('bsd.refit', null); if (q && typeof q === 'object' && q.p && typeof q.p === 'object'){ for (const a of [...ASK, ...LATE]) if (a.opts.some(o => o[0] === q.p[a.k])) S.p[a.k] = q.p[a.k]; if (typeof q.at === 'string' && at(q.at) >= 0) S.id = q.at; }
    // a card can't come before the choices that lead to it
    const L = cards(), i = at(S.id), gap = L.findIndex((c, k) => k < i && c.ask && !S.p[c.ask.k]); if (gap >= 0) S.id = L[gap].id; }
  const save = () => LS.set('bsd.refit', {at:S.id, p:S.p});

  // ---------- page ----------
  const css = document.createElement('style'); css.textContent = `
#rfBtn[hidden],#rf[hidden]{display:none!important}
body.rfon{overflow:hidden}body.rfon :is(.bar,.tools,.drawer,.guns,.warns,.legend,#strip,.strip,.plan,.tabs,.tabbody,.lcard,#cwBox,#cwCard,#dTip){display:none!important}
body.rfon .sea{position:fixed;inset:0;height:auto;z-index:6}
#rf{position:fixed;inset:0;z-index:8;pointer-events:none;color:#f4f1e8;font-size:16px;line-height:24px}#rf>*{pointer-events:auto}#rf.plain{background:#141a20;pointer-events:auto}
#rfTag{position:absolute;left:24px;top:24px;padding:4px 14px;border-radius:4px;background:#f0e8d2;color:#26241d;font:600 20px/28px var(--cond);pointer-events:none}#rfTag.wi{background:#f0a13a;color:#231500}#rfTag:empty{padding:0}#rf #rfTag:empty+#rfBig{top:24px}
#rfBig{position:absolute;left:24px;top:68px;max-width:calc(100% - 540px);padding:4px 14px;border-radius:4px;background:var(--glass);font:500 16px/24px var(--cond);pointer-events:none}#rfBig[hidden]{display:none}
#rfCard{position:absolute;right:24px;top:24px;bottom:24px;width:460px;display:flex;flex-direction:column;justify-content:flex-end;pointer-events:none}#rfIn{pointer-events:auto;display:flex;flex-direction:column;min-height:0;border-radius:12px;background:rgba(17,20,23,.93)}
#rf.plain #rfCard{left:50%;right:auto;width:min(620px,calc(100% - 48px));transform:translateX(-50%);justify-content:center}
#rf header{display:flex;align-items:center;gap:8px;padding:10px 10px 0 24px;color:#c3bfb1;font:500 16px/20px var(--cond)}#rf header span{flex:1}
#rfBody{background:linear-gradient(#181b1e,#181b1e) bottom/100% 30px no-repeat local,linear-gradient(transparent,rgba(240,232,210,.34)) bottom/100% 26px no-repeat scroll;padding:0 24px 8px;overflow-y:auto;overscroll-behavior:contain}#rf h2{margin:2px 0 8px;font:600 28px/32px var(--cond)}#rf h2:focus{outline:none}#rf p{margin:0 0 10px;font-size:17px;line-height:25px;text-wrap:pretty}
#rf .n{color:#d6d1c2;font-size:15px;line-height:22px}#rf h3{margin:14px 0 4px;font:600 18px/24px var(--cond);color:#f0e8d2}
#rf .btn{min-height:44px;background:rgba(255,255,255,.1);border-color:transparent;color:#f4f1e8}#rf .btn.pri{background:#f0e8d2;color:#26241d;font-weight:600}#rf .btn[aria-pressed=true],#rf .btn[aria-expanded=true]{background:#f0e8d2;color:#26241d}#rf :focus-visible{outline:3px solid #fff;outline-offset:2px}
@media(hover:hover){#rf .btn:hover:not(:disabled){background:rgba(255,255,255,.2)}#rf .btn:is(.pri,[aria-pressed=true],[aria-expanded=true]):hover{background:#fff}}
#rf .op{display:block;width:100%;min-height:64px;margin:0 0 8px;padding:10px 16px;border:1px solid rgba(255,255,255,.28);border-radius:8px;background:rgba(255,255,255,.07);color:inherit;text-align:left}#rf .op b{display:block;font:600 20px/24px var(--cond)}#rf .op span{display:block;margin-top:2px;font-size:15px;line-height:21px;color:#ddd8c9}
@media(hover:hover){#rf .op:hover{background:rgba(255,255,255,.17);border-color:#f0e8d2}}#rf .op[aria-pressed=true]{border-color:#f0e8d2;box-shadow:inset 0 0 0 1px #f0e8d2}
#rf .vw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}#rf table{width:100%;margin:4px 0 12px;border-collapse:collapse;font-variant-numeric:tabular-nums}#rf th,#rf td{color:#f4f1e8;padding:7px 10px 7px 0;border:0;border-bottom:1px solid rgba(255,255,255,.16);text-align:left;vertical-align:top;font-weight:400;font-size:15px;line-height:20px}#rf thead th{font:600 15px/20px var(--cond);color:#c3bfb1}#rf td.x{color:#f7bd73}
#rf svg:not(.ic){display:block;width:100%;height:auto;margin:4px 0 12px;border-radius:8px}#rf svg text{font:500 15px var(--cond);fill:#f4f1e8}#rf svg .sm{font-size:13px;fill:#d6dfe6}#rf svg .dk{font-size:14px;fill:#14181b}
#rf .sea,#rf svg .sea{position:static;fill:#1f4f7c}#rf .hu{fill:#8f9aa0;stroke:#e8ecee;stroke-width:1.500}#rf .bl{fill:#5d6a72;stroke:#e8ecee;stroke-width:1.500}#rf .wa{fill:#8fc7f2}#rf .hit{fill:#f0a13a}#rf .c1{fill:rgba(240,232,210,.16);stroke:#f0e8d2;stroke-width:2}#rf .c2{fill:rgba(240,161,58,.12);stroke:#f0a13a;stroke-width:2;stroke-dasharray:7 5}#rf .sh{fill:#f4f1e8}#rf .gr{stroke:rgba(255,255,255,.2)}#rf .yd{fill:#c9c2ad}#rf .at{fill:#8fc7f2}#rf .gun{stroke:#e8ecee;stroke-width:6;stroke-linecap:round}
#rf .hk{margin:0 0 10px;padding:12px;border-radius:8px;background:rgba(255,255,255,.08)}#rf .hk p{margin:0;font-size:14px;line-height:21px}#rf .hk .sr{margin-top:6px;color:#c9c4b5;line-height:26px}#rf .hk a{color:inherit;white-space:nowrap}body.touch #rf .hk .sr{line-height:34px}body.touch #rf .hk a{padding:7px 0}
#rf footer{display:flex;flex-wrap:wrap;gap:8px;padding:10px 24px 18px}#rf footer i{flex:1}#rf footer .btn{white-space:nowrap}#rf footer .pri{padding:0 24px}
@media(max-width:1023px){#rfTag{left:8px;top:8px;font-size:17px;line-height:24px}#rf #rfTag:empty+#rfBig{top:8px}#rfBig{left:8px;top:46px;max-width:calc(100% - 16px);font-size:14px;line-height:20px}#rfCard{left:8px;right:8px;top:42%;bottom:max(8px,env(safe-area-inset-bottom,0px));width:auto}#rf header{padding-left:16px}#rfBody{padding:0 16px 4px}#rf footer{padding:8px 16px 12px}#rf p{font-size:16px;line-height:23px}#rf h2{font-size:24px;line-height:28px}}
@media(max-width:1023px){#rf header em{display:none}}#rf header em{font-style:normal}body.pland #rf p{font-size:15px;line-height:21px;margin-bottom:8px}body.pland #rf h2{font-size:22px;line-height:26px;margin-bottom:4px}body.pland #rf .op{min-height:52px;padding:6px 12px}body.pland #rf .op b{font-size:18px;line-height:22px}body.pland #rf .op span{font-size:14px;line-height:18px}body.pland #rf footer{padding:6px 16px 8px}body.pland #rf header{padding-top:4px}
@media(max-width:480px){body.dfull .guns #rfBtn:not([hidden]){position:absolute;left:0;bottom:calc(100% + 76px);border-radius:12px;background:var(--glass)}}
body.pland #rfTag{left:max(8px,env(safe-area-inset-left,0px))}body.pland #rfBig{left:max(8px,env(safe-area-inset-left,0px));max-width:calc(100% - min(400px,52vw) - 32px)}body.pland #rf:not(.plain) #rfCard{left:auto;right:max(8px,env(safe-area-inset-right,0px));top:8px;bottom:8px;width:min(400px,52vw)}body.pland #rf.plain #rfCard{top:8px;bottom:8px}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'rfBtn'; btn.className = 'fire'; btn.textContent = 'Refit story'; btn.hidden = true; const guns = document.querySelector('.guns'); guns.insertBefore(btn, guns.firstChild);
  const box = document.createElement('section'); box.id = 'rf'; box.hidden = true; box.setAttribute('aria-label', 'The refit of USS Texas'); box.innerHTML = '<div id="rfTag" role="status"></div><div id="rfBig" hidden></div><div id="rfCard"><div id="rfIn"></div></div>'; document.body.append(box);
  const b_ = (x, t, c = '', a = '') => `<button class="btn ${c}" data-r="${x}" ${a}>${t}</button>`, para = l => l.filter(Boolean).map(x => `<p>${x}</p>`).join('');

  // ---------- the picture ----------
  function picture(v){
    S.pic = v; S.t = 0; const own = v.s === 'mine' || v.s === 'mine41', want = own ? design(S.p, v.s === 'mine' ? '1927' : '1941') : T(v.id || 'texas').make(v.s), key = own ? v.s + JSON.stringify(S.p) : (v.id || '') + v.s;
    if (raised(S.p) && !v.id) want.main.elev = 30; if ((v.elev || 0) > want.main.elev) want.main.elev = v.elev;
    if (ST.view.cut && !v.cut) cwOn(false);
    Object.assign(ST.view, {underway:!v.yard, yard:!!v.yard, light:v.light || 'noon', sea:v.top ? 2 : 1, bearing:v.bear || 0, elev:v.elev || 0});
    if (S.key !== key + want.main.elev){ S.key = key + want.main.elev; ST.d = want; clearTimeout(SC.rebuildTimer); SC.parts = []; SC.lay = SC.pendingFire = null; rebuild(); SC.tMeshes.forEach(m => { m.yaw = v.bear ? -v.bear * Math.PI / 180 : m.t.baseYaw; }); }
    if (v.cut && !ST.view.cut) cwOn(true); ST.stats.speed = v.spd || 0; const L = ST.d.hull.L;
    if (v.top){ const y = v.s === '1918' ? 39 : 38; S.base = {yaw:Math.PI, pitch:0.16, dist:2, tx:(0.5 - (v.s === '1918' ? 0.335 : 0.332)) * L, ty:y, tz:0}; Object.assign(CAM, S.base, {goal:null, push:0}); }
    else { const c = v.cam, goal = {yaw:c[0], pitch:c[1], dist:c[2] * (dNarrow() && !pLand() ? 1.25 : 1), tx:(0.5 - c[3]) * L, ty:c[4], tz:c[5]}; S.base = null; if (still() || S.fresh){ Object.assign(CAM, goal, {goal:null, push:0}); S.fresh = false; } else { CAM.push = 0; CAM.goal = goal; } }
  }
  function tick(ts){
    if (!S.on) return; requestAnimationFrame(tick); const dt = clamp((ts - S.clk) / 1000, 0, 0.1); S.clk = ts; S.t += dt; const v = S.pic; if (!v || !v.top || !S.base) return;
    // the shaking top: a steady tremble from the engines and a jolt from each salvo. An illustration, larger for the cage than for the tripod
    const n = Math.floor((S.t + 4) / 7); if (n !== S.shot && S.t > 1){ S.shot = n; S.jolt = 1; [0, 1].forEach(i => fireTurret(i)); SC.shake = 0; } S.jolt = (S.jolt || 0) * Math.exp(-dt * (v.s === '1918' ? 1.3 : 4));
    if (still() || CAM.held) return; const k = (v.s === '1918' ? 1 : 0.14) * (0.0016 + 0.011 * S.jolt), t = S.t; CAM.yaw += (k * Math.sin(t * 31) + k * 0.6 * Math.sin(t * 47 + 1)) - (S.kx || 0); S.kx = k * Math.sin(t * 31) + k * 0.6 * Math.sin(t * 47 + 1); const y = k * 0.8 * Math.sin(t * 38 + 2); CAM.pitch += y - (S.ky || 0); S.ky = y;
  }

  // ---------- showing a card ----------
  const said = a => a.opts.find(o => o[0] === S.p[a.k]), name = (a, k) => a.opts.find(o => o[0] === k)[1];
  function sumHTML(){
    const p = S.p, d = design(p), z = compute(d), h = compute(design({})), c = refitCost(T('texas').make('1918'), d), hc = refitCost(T('texas').make('1918'), design({})), x = (a, b) => a === b ? `<td>${a}</td>` : `<td class="x">${a}</td>`, r100 = n => num(Math.round(n / 100) * 100);
    const rows = [...ASK.map(a => [a.t, name(a, p[a.k]), name(a, NAVY[a.k])]), ['Top speed, in this game', z.speed.toFixed(1) + ' knots', h.speed.toFixed(1) + ' knots'], ['Range at 10 knots, in this game', r100(z.range) + ' nautical miles', r100(h.range) + ' nautical miles'], ['Cost, in this game', '$' + c.cost.toFixed(2) + ' million', '$' + hc.cost.toFixed(2) + ' million']];
    return `<p>${differs(p) ? 'Here is your Texas beside the real one.' : 'You made every choice the Navy made. This is Texas as she really was.'}</p><table><thead><tr><td></td><th scope="col">Yours</th><th scope="col">The Navy’s</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th>${x(r[1], r[2])}<td>${r[2]}</td></tr>`).join('')}</tbody></table><p>The real refit cost $3,477,000, about $2 million in 1914 dollars. She was in dry dock at Norfolk, Virginia, from July 1925 to November 1926.</p>${mixed(p) ? '<p class="n">No such ship was built, so yours is drawn partly from general parts.</p>' : ''}`; // cost sentence: OLD
  }
  // what the last card says to this player
  function leanMine(){ const p = S.p, up = raised(p), no = p.blister === 'no', away = p.war === 'rebuild';
    if (up && no) return 'Your Texas has no blister to flood, and no need of one. Her guns already rise to 30 degrees.'; if (up) return 'Your Texas would not have needed the trick. Her guns already rise to 30 degrees.';
    if (no) return 'Your Texas has the same short reach, and no blister to flood.'; return away ? 'Your Texas could have done the same, if her rebuild had left the big guns alone, as Nevada’s did.' : 'Your Texas had both, and could have done the same.'; }
  function show(id, focus){
    const L = cards(), i = Math.max(0, at(id)), c = L[i], a = c.ask || c.done; S.id = c.id; S.view = 0; S.know = false; save();
    const v = a ? (a.k === 'guns40' && raised(S.p) ? {...V[a.v], elev:30} : V[a.v]) : c.plain ? null : V[c.v], vs = c.done && a.views && a.views(S.p); S.views = vs;
    if (vs){ const mine = a.k === 'war' ? (S.p.war === 'rebuild' ? 1 : 0) : 1; S.view = Math.min(mine, vs.length - 1); }
    S.pic = null; if (c.plain){ if (ST.view.cut) cwOn(false); } else picture(vs ? vs[S.view][1] : v); draw(focus);
  }
  function draw(focus){
    const L = cards(), i = at(S.id), c = L[i], a = c.ask || c.done, p = S.p, wi = differs(p) && !c.plain && !c.real, tag = $('#rfTag'); box.classList.toggle('plain', !!c.plain);
    const t = wi ? 'What if: not history' : ''; if (tag.textContent !== t) tag.textContent = t; tag.classList.toggle('wi', wi);
    const cap = a && a.viewNote || '', big = $('#rfBig'); big.hidden = !cap; big.textContent = cap;
    let h = '', note = c.note || '', src = c.src || [], est = c.est, foot = '';
    if (c.ask){ const known = a.k === 'guns40' && p.guns === '30'; h = `<p>${known ? a.again : a.ask}</p>`; const fg = a.draw === 'reach' && !known ? DRAW.reach() : '', small = dNarrow() || pLand(); if (!small) h += fg; if (known) foot = b_('known', 'See what happened', 'pri'); else h += a.opts.map(o => `<button class="op" data-o="${o[0]}" aria-pressed="${p[a.k] === o[0]}"><b>${o[1]}</b><span>${o[2]}</span></button>`).join(''); if (small) h += fg; }
    else if (c.done){
      const mine = p[a.k], early = a.k === 'guns40' && p.guns === '30'; note = [a.note, a.when || (FIRST.includes(a.k) ? COMMON : '')].filter(Boolean).join(' '); src = a.src; est = a.est;
      const vw = S.views ? `<div class="vw" role="group" aria-label="Picture">${S.views.map((q, k) => b_('view', q[0], '', `data-k="${k}" aria-pressed="${k === S.view}"`)).join('')}</div>` : '';
      h = `<p class="n">You chose: ${early ? 'guns at 30°, back in 1925' : said(a)[1].replace(/^./, x => x.toLowerCase())}.</p>` + vw + `<h3>What the Navy did</h3>` + para([a.navy, a.why, a.real]) + (a.draw ? DRAW[a.draw]() : '') + (a.show ? a.show() : '') + (mine !== NAVY[a.k] && !early ? `<h3>Your Texas</h3><p>${a.diff}</p>` : early ? '<h3>Your Texas</h3><p>Her guns have been at 30 degrees since her refit.</p>' : ''); }
    else if (c.sum) h = sumHTML();
    else h = para(c.text) + (c.draw ? DRAW[c.draw]() : '') + (c.mine ? `<h3>Your Texas</h3><p>${leanMine()}</p>` : '');
    if (c.ask){ note = ''; src = []; }
    if (src.length) h += b_('know', 'How do we know?', '', `aria-expanded="${S.know}"`) + (S.know ? `<div class="hk" style="margin-top:8px"><p>${est ? '<b>Partly our own reading or estimate.</b> ' : ''}${esc(note)}</p><p class="sr">See: ${src.map(k => `<a href="${esc(Q[k][2])}" target="_blank" rel="noopener" title="${esc(Q[k][0])}">${esc(Q[k][1])}</a>`).join(', ')}</p></div>` : '');
    if (c.protest) foot = b_('drop', 'Leave at 15°') + b_('next', 'Raise anyway', 'pri'); else if (!c.ask) foot = b_(i === L.length - 1 ? 'end' : 'next', c.next || 'Next', 'pri');
    const q = [...ASK, ...LATE].findIndex(x => x === a), head = [q >= 0 ? `Choice ${q + 1} of 8` : '', a ? a.part : c.part].filter(Boolean).map((x, k) => k ? `<em> · ${x}</em>` : x).join('');
    const keep = focus ? 0 : $('#rfBody') ? $('#rfBody').scrollTop : 0;
    $('#rfIn').innerHTML = `<header><span>${head || 'USS Texas'}</span>${i ? b_('first', 'Start again') : ''}${b_('close', 'Close')}</header><div id="rfBody"><h2 tabindex="-1">${a ? a.t : c.t}</h2>${h}</div><footer>${i ? b_('back', 'Back') : ''}<i></i>${foot}</footer>`;
    $('#rfBody').scrollTop = keep; if (focus) $('#rf ' + focus).focus({preventScroll:true});
  }
  const go = n => { const L = cards(), i = at(S.id) + n; if (L[i]) show(L[i].id, 'h2'); };

  // ---------- in and out ----------
  function open(o){
    if (S.on || BT.active || LN.on || !SC.built && !HM.on) return false; const home = HM.on;
    if (home){ if (HM.busy) return false; S.own = HM.own; HM.own = null; HM.on = false; document.body.classList.remove('home'); CAM.fov = S.own.cam.fov; } else { if (ST.view.cut) cwOn(false); const g = CAM.goal || CAM; S.own = {d:ST.d, view:{...ST.view}, cam:{yaw:g.yaw, pitch:g.pitch, dist:g.dist, tx:g.tx, ty:g.ty, tz:g.tz}}; }
    S.home = home; S.done = o && o.done || null; S.end = false; S.on = true; S.key = ''; S.fresh = true; S.clk = performance.now(); clearTimeout(SC.rebuildTimer); Object.assign(ST.view, {armor:false, ghost:false, see:false, cut:false});
    document.body.classList.add('rfon'); box.hidden = false; show(o && o.first ? 'open' : S.id, 'h2'); requestAnimationFrame(tick); return true;
  }
  function close(){
    if (!S.on) return; const o = S.own, f = S.done; if (ST.view.cut) cwOn(false); S.on = false; S.own = S.done = S.pic = null; ST.d = o.d; Object.assign(ST.view, o.view, {quality:ST.view.quality}); SC.parts = []; SC.recoil = []; SC.lay = SC.pendingFire = null; SC.shake = 0;
    document.body.classList.remove('rfon'); box.hidden = true; clearTimeout(SC.rebuildTimer); Object.assign(CAM, o.cam, {goal:null, push:0});
    if (S.home) homeShow(); else { rebuild(); if (!btn.hidden) btn.focus({preventScroll:true}); } if (f) f(S.end);
  }
  btn.addEventListener('click', () => open());
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = cards()[at(S.id)];
    if (b.dataset.o){ const a = c.ask; S.p[a.k] = b.dataset.o; save(); return go(1); } const r = b.dataset.r;
    if (r === 'next') go(1); else if (r === 'back') go(-1); else if (r === 'close') close(); else if (r === 'first'){ S.p = {}; show('open', 'h2'); }
    else if (r === 'known'){ S.p.guns40 = 'no'; go(1); } else if (r === 'drop'){ S.p.guns = '15'; show('guns+', 'h2'); } else if (r === 'end'){ S.end = true; S.id = 'open'; S.p = {}; save(); close(); }
    else if (r === 'view'){ S.view = +b.dataset.k; picture(S.views[S.view][1]); draw(); $(`#rf [data-k="${S.view}"]`).focus({preventScroll:true}); }
    else if (r === 'know'){ S.know = !S.know; draw(); const k = $('#rf [data-r=know]'); k.focus({preventScroll:true}); if (S.know) $('#rf .hk').scrollIntoView({block:'nearest'}); } });
  // no key reaches the designer while the chapter is open: Ctrl+Z there would save the lent ship over the player's own
  window.addEventListener('keydown', e => { if (!S.on || document.querySelector('dialog[open]')) return; const z = (e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase()); if (z) e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ const b = $(`#rf footer [data-r=${e.key === 'ArrowRight' ? 'next' : 'back'}]`); if (b && !cards()[at(S.id)].protest) b.click(); } }, true);
  // the ship can be turned, but a tap on her opens nothing. Wired before the designer's own picking, as the tour is
  const st = $('#stage'); st.addEventListener('pointerup', () => { if (S.on) setTimeout(() => { S.kx = S.ky = 0; CAM.held = false; }, 0); }, true); st.addEventListener('pointerdown', e => { if (S.on && S.base) CAM.held = true; }, true);
  st.addEventListener('click', e => { if (S.on) e.stopPropagation(); }, true);

  return {
    get on(){ return S.on; }, open, close, state:S, cards, design, NAVY, sources:Q, asks:[...ASK, ...LATE],
    sync(){ btn.hidden = !dOn() || !!LN.on || !(ST.d && ST.d.meta && ST.d.meta.template === 'texas'); },
    shift(){ const w = innerWidth; return pLand() ? [(Math.min(400, w * 0.52) + 12) / w, 0] : dNarrow() ? [0, 0.5] : [484 / w, 0]; }
  };
};
