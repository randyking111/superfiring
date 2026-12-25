// "Why did she change?": one still camera, a slider through a ship's dated versions, and two to four notes on what changed at each and why.
// Research behind the texts: claude/research-texas-refit-decisions.md and claude/tour-texas.md in the project.
// It borrows the 3D view, as the home screen does: the open design is put aside, never written to, never saved, and put back on closing.
//
// OPEN IT FROM ANYWHERE: WHY.open('texas'), or WHY.open('texas', {at:'1944', done:() => …}) to start at one version and hear when it is closed.
//
// The slider takes its stops from the ship's own versions in index.html, in date order. A NEW VERSION NEEDS NO CODE HERE: until someone writes notes for it,
// its notes are worked out from her equipment list (what changed, no reasons). To write them, add an entry to `notes` under the version's id.
//   sources, short   links and short names that game/tour.js and SRC in index.html lack
//   notes            {version:{lead, also, n:[{part or at, title, what, why, src, est, when}]}}
//     part   where the mark goes: a place from the tour (places in game/tour.js). at:[f, y, z] instead gives the spot itself: share of the length from the bow, meters up, meters to starboard
//     what   what changed. why: the reason, ONLY if a source supports it; without one leave it out
//     when   optional test of the design. A note that does not fit the model as built is not shown
// Say nothing here about the battle of 25 June 1944 or the flooded blister: the 1944 chapter tells that story (tests/check_why.py looks for it).
window.__BSD_WHYS = {
  texas:{
    sources:{
      dazzle:{t:'A Short History of US Naval Camouflage in WWII, from the Navy\u2019s SHIPS-2 manual', s:'usndazzle.com', u:'https://usndazzle.com/Camo.php'},
      tx50:{t:'50 caliber machine guns', s:'battleshiptexas.info', u:'https://battleshiptexas.info/images/Weapons/Type/50cal/50cal.html'},
      txProfile26:{t:'Exterior by date, 1926 to 1941', s:'battleshiptexas.info', u:'https://battleshiptexas.info/images/Photos/ExteriorProfile/1926-1941.html'}
    },
    short:{dazzle:'camouflage history', tx50:'machine gun history', txProfile26:'changes by date, 1926\u201341', txPaint:'paint by date'},
    notes:{
      '1914':{n:[
        {part:'foremast', title:'Two cage masts', what:'Tall masts woven from thin steel tubes.', why:'From the top men could see where the shells fell. The open weave was light and could take hits.', src:['phTx13', 'phTx14', 'cageMast']},
        {part:'funnel', title:'Two funnels', what:'They carry off the smoke of 14 boilers.', why:'The boilers burned coal, with oil added for high speed.', src:['txRefit', 'txSpec']},
        {part:'five', title:'21 smaller guns', what:'These are 5-inch guns. Most fire through openings in the hull.', why:'They were there to stop destroyers and torpedo boats.', src:['txGuns', 'navyClass', 'rodman']},
        {part:'cranes', title:'Nothing against aircraft', what:'Two cranes lift her boats. She has no anti-aircraft guns yet. Watch this spot.', src:['txGuns', 'txProfile14']}]},
      '1918':{also:'In autumn 1918 the bridge got a closed pilot house, and the tops of the masts were closed in.', n:[
        {part:'cranes', title:'First anti-aircraft guns', what:'In July 1916 each boat crane got a 3-inch gun on top.', why:'They were for shooting at aircraft.', src:['phTx18n', 'phTx19c', 'txGuns']},
        {part:'platform', title:'A runway on Turret 2', what:'This wooden platform was new in autumn 1918.', why:'It let a small plane take off from the ship. The first one did in March 1919.', src:['phTx18', 'txAir', 'navy'], est:'How it rests on the guns is an estimate.'},
        {part:'clock', title:'A range clock', what:'The dial shows distance, not time.', why:'It told the ships ahead and behind how far away the enemy was.', src:['phTx18', 'rangeClock']},
        {part:'five', title:'Five small guns gone', what:'By early 1918 she had 16 of her 21. This opening is empty.', src:['phTx18n', 'txGuns']}]},
      '1927':{lead:'A treaty of 1922 stopped new battleships for ten years, so Congress paid to modernize old ones. She was in the yard from July 1925 to November 1926.', leadSrc:['txRefit'],
        also:'Six 5-inch guns moved up from the hull into a new deckhouse, with eight 3-inch guns on its roof.', n:[
        {part:'foremast', title:'Three-legged masts', what:'Tripods took the place of both cage masts.', why:'They shook less and could carry heavier instruments for aiming the guns.', src:['phTx27', 'navyClass', 'cageMast']},
        {part:'funnel', title:'One funnel', what:'Six oil-burning boilers replaced the old 14.', why:'Oil more than doubled how far she could sail, and 140 men no longer had to move coal.', src:['txRefit', 'txSpec']},
        {part:'side', title:'A second skin', what:'An outer hull, called a blister, runs along each side. It made her almost 11 feet wider.', why:'Torpedoes had become more dangerous, and this gave extra protection.', src:['phTx27', 'txRefit', 'navyClass']},
        {part:'turret3', title:'A catapult', what:'A powder charge throws a floatplane off Turret 3.', why:'From a plane men could see where the shells fell. In a test in 1919 they judged it far better than men on the ship.', src:['txAir', 'txRefit', 'backFleet'], est:'The type of plane is an estimate.'}]},
      // written ahead of the June 1941 version (branch ship/texas-1941): shown once a version with this id or this year is in the game
      '1941':{also:'Her guns had hardly changed in 14 years. The first radar came in October 1941.', alsoSrc:['txGuns', 'txRadar'], n:[
        {part:'foremast', up:10, title:'Machine guns up high', what:'In 1935 a platform with four .50-caliber machine guns was put on top of each mast.', src:['tx50', 'txGuns'], when:d => (d.aa.a50 || 0) > 0},
        {part:'turret3', title:'A new floatplane', what:'The Kingfisher replaced an older plane in April 1941.', src:['txProfile26'], when:d => d.air.plane === 'os2u'},
        {part:'five', title:'Still 16 small guns', what:'Six are in the deckhouse, eight in the hull and two higher up, as in 1927.', src:['txGuns'], when:d => d.sec.count === 16}]},
      '1944':{also:'The catapult was taken off Turret 3 in May 1944, to get ready for the invasion of Normandy.', alsoSrc:['txAir'], n:[
        {part:'aa40', title:'40 mm guns', what:'Ten mounts with four guns each came in June 1943.', why:'They were there to shoot at aircraft, in place of older 1.1-inch guns.', src:['txGuns', 'txProfile'], est:'How far in from the side they stand is an estimate.'},
        {part:'aa20', title:'20 mm guns', what:'She has 42. The first 14 came in spring 1942.', why:'They were for aircraft that got close.', src:['txGuns', 'txProfile', 'oerlikon'], est:'Many of their places on the main deck are estimates.'},
        {part:'radar', title:'Radar', what:'The big frame and the small antenna below it came in summer 1943.', why:'The big one could find a bomber about 100 miles away. The small one looked for ships.', src:['txRadar', 'radarBook']},
        {part:'five', title:'Only six 5-inch guns', what:'The last eight in the hull came out in spring 1942.', src:['txGuns', 'txRefit']}]},
      '1944d':{also:'She has two more 20 mm guns, 44 in all.', alsoSrc:['txGuns'], n:[
        {at:[0.2, 3.6, 11.5], title:'A dazzle pattern', what:'She was painted this way at New York in September and October 1944.', why:'Broken shapes made it harder to tell what kind of ship she was and which way she was heading.', src:['txPaint', 'phTx44', 'dazzle']},
        {part:'turret3', title:'The catapult is back', what:'It came back that summer, and carries two Kingfisher floatplanes.', why:'From a plane men could judge better where the shells fell.', src:['phTx44d', 'txAir', 'backFleet']},
        {part:'guns', title:'New gun barrels', what:'The barrels of her main guns were replaced at New York.', src:['navy']},
        {part:'radar', title:'Radar moved', what:'The small antenna now stands above the big one.', src:['txRadar', 'phTx45']}]},
      '1945':{n:[
        {at:[0.2, 3.6, 11.5], title:'Dark blue all over', what:'She was repainted at Pearl Harbor around New Year 1945. The dazzle pattern had lasted about three months.', why:'The Navy rated this blue the hardest to see from the air, by day or by night.', src:['txPaint', 'phTx45', 'dazzle'], est:'How faded the paint was is an estimate.'},
        {part:'guns', title:'What never changed', what:'Ten 14-inch guns in five turrets, in the same places as in 1914.', src:['txGuns', 'txOP', 'txSpec']}]}
    }
  }
};

window.__BSD_WHY = api => {
  const {$, ST, SC, CAM, DF, HM, LN, BT, M4, SRC, AA, RADARS, PLANES, CAMO, TEMPLATES, clone, esc, dNarrow, pLand, dOn, rebuild} = api, WHYS = window.__BSD_WHYS, tours = window.__BSD_TOURS || {};
  const S = {on:false, id:null, i:0, shown:-1, stops:[], notes:[], pick:-1, know:false, own:null, view:null, cam:null, done:null, timer:0, from:null};
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, tpl = id => TEMPLATES.find(t => t.id === id), srcOf = k => (WHYS[S.id].sources || {})[k] || ((tours[S.id] || {}).sources || {})[k] || SRC[k], shortOf = k => (WHYS[S.id].short || {})[k] || ((tours[S.id] || {}).short || {})[k] || srcOf(k).t;

  // ----- the stops: her versions in the order the game lists them, sorted by year -----
  const listOf = id => { const T = tpl(id); return T.snaps.map((s, k) => ({s:s.s, label:s.label, src:s.src || [], d:T.make(s.s), k})).sort((a, b) => a.d.year - b.d.year || a.k - b.k); };
  // where a part is at a stop. The tour gives places by version; a version it does not know uses the nearest earlier one that it does
  function spotOf(n, i){ if (n.at) return n.at; const P = ((tours[S.id] || {}).places || {})[n.part]; if (!P) return null;
    for (let k = i; k >= 0; k--){ const q = P.find(p => p.v.includes(S.stops[k].s)); if (q) return [q.at[0], q.at[1] + (n.up || 0), q.at[2]]; }
    for (let k = i + 1; k < S.stops.length; k++){ const q = P.find(p => p.v.includes(S.stops[k].s)); if (q) return q.at; } return null; }
  const nameOf = (T, v) => (T.find(x => x.v === v) || {label:v}).label;
  // a version nobody has written notes for: what changed since the last stop, from the two equipment lists. No reasons
  function workedOut(i){
    const d = S.stops[i].d, p = i ? S.stops[i - 1].d : null, out = [], add = (part, title, what) => out.push({part, title, what, src:S.stops[i].src.slice(0, 3), auto:true}); if (!p) return out;
    if ((d.sec.count || 0) !== (p.sec.count || 0)) add('five', 'Smaller guns', `She has ${d.sec.count || 0}. Before she had ${p.sec.count || 0}.`);
    for (const k of new Set([...Object.keys(d.aa), ...Object.keys(p.aa)])){ const a = d.aa[k] || 0, b = p.aa[k] || 0; if (a !== b) add(k === 'a40q' || k === 'a11' ? 'aa40' : k === 'a20' ? 'aa20' : k === 'a50' ? 'foremast' : 'aa3', `Anti-aircraft guns: ${nameOf(AA, k)}`, a ? `She has ${a}. Before she had ${b || 'none'}.` : `All ${b} are gone.`); }
    const nr = d.radar.filter(r => !p.radar.includes(r)), or = p.radar.filter(r => !d.radar.includes(r)); if (nr.length || or.length) add('radar', 'Radar', [nr.length ? `New: ${nr.map(r => nameOf(RADARS, r)).join(', ')}.` : '', or.length ? `Gone: ${or.map(r => nameOf(RADARS, r)).join(', ')}.` : ''].filter(Boolean).join(' '));
    if (d.air.cat !== p.air.cat || d.air.plane !== p.air.plane) add('turret3', 'Aircraft', d.air.count ? `She carries ${d.air.count}: ${nameOf(PLANES, d.air.plane)}.` : 'She carries no planes.');
    if (d.deck.fore !== p.deck.fore || d.deck.main !== p.deck.main) add('foremast', 'Masts', 'Her masts are of a new type.');
    if (d.deck.funnels !== p.deck.funnels) add('funnel', 'Funnels', `She has ${d.deck.funnels}. Before she had ${p.deck.funnels}.`);
    if (Math.abs((d.hull.bulge || 0) - (p.hull.bulge || 0)) > 0.05) add('side', 'Hull', 'The outer hull on each side has changed.');
    if (d.look.camo !== p.look.camo) add('side', 'Paint', `Now ${nameOf(CAMO, d.look.camo)}.`);
    return out;
  }
  function entryOf(i){ const N = WHYS[S.id].notes, q = S.stops[i], y = String(q.d.year), known = new Set(S.stops.map(x => x.s)); return N[q.s] || (!known.has(y) && N[y]) || null; } // by id, else by year
  function notesOf(i){ const e = entryOf(i); let n = ((e || {}).n || []).filter(x => !x.when || x.when(S.stops[i].d)); if (n.length < 2) n = [...n, ...workedOut(i).filter(x => !n.some(y => y.part === x.part))]; return n.slice(0, 4).map(x => ({...x, spot:spotOf(x, i)})); }

  // ----- the screen -----
  const css = document.createElement('style'); css.textContent = `
#whyBtn[hidden],#why[hidden],#whyBar[hidden],#whyPins[hidden],#whyFade[hidden]{display:none!important}
#whyBtn .sh{display:none}
#why{--wR:12px;position:absolute;z-index:6;right:12px;top:12px;bottom:12px;width:380px;display:flex;flex-direction:column;border-radius:12px;border:1px solid var(--line);background:var(--sheet);color:var(--ink)}
#why header{display:flex;align-items:flex-start;gap:8px;padding:12px 8px 0 16px}#why header div{flex:1;min-width:0}#why h2{margin:0;font:600 24px/28px var(--cond)}#why h2:focus{outline:none}#why .sub{margin:0;font-size:14px;line-height:20px;color:var(--muted)}
#why .tb{flex:1;padding:8px 16px 12px;overflow-y:auto;overscroll-behavior:contain}#why p{margin:0 0 4px;font-size:16px;line-height:23px}#why .lead{margin-bottom:8px}#why .also{margin:8px 0}
#why ol{list-style:none;margin:0 0 8px;padding:0}#why li{border-top:1px solid var(--line)}#why li:first-child{border-top:0}#why li>button{display:grid;grid-template-columns:28px 1fr;gap:0 8px;width:100%;min-height:44px;margin:0;padding:10px 4px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
#why li>button>i{grid-row:1/9;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--edge);font:600 14px/1 var(--cond);font-style:normal}#why li>button>b{font-size:17px;line-height:24px}#why li>button>span{font-size:16px;line-height:23px}#why li>button em{font-style:normal;font-weight:600}
#why li>button[aria-pressed=true]{background:var(--sheet2)}#why li>button[aria-pressed=true]>i{background:var(--ink);color:var(--sheet);border-color:var(--ink)}@media(hover:hover){#why li>button:hover{background:var(--sheet2)}}
#why .btn{min-height:44px}#why .btn.icon{width:44px}
#why .hk{margin-top:8px;padding:12px;border-radius:8px;background:var(--sheet2)}#why .hk p{font-size:14px;line-height:22px}#why .hk a{color:inherit;text-decoration-color:var(--edge);white-space:nowrap}body.touch #why .hk a{padding:7px 0}body.touch #why .hk p{line-height:32px}
#why footer{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line)}#why footer .btn{flex:1}
#whyBar{position:absolute;z-index:6;left:12px;right:404px;bottom:12px;padding:8px 16px 6px;border-radius:12px;border:1px solid var(--line);background:var(--sheet);color:var(--ink)}
#whyBar input{display:block;width:calc(100% - 100%/var(--n) + 28px);margin:0 auto;height:36px;cursor:pointer;accent-color:var(--ink);touch-action:none}#whyBar .yr{display:grid;grid-template-columns:repeat(var(--n),1fr)}
#whyBar .yr button{min-height:44px;padding:0;border:0;border-radius:8px;background:none;color:var(--muted);font:500 13px/16px var(--cond);cursor:pointer}#whyBar .yr b{display:block;font:600 17px/20px var(--cond)}#whyBar .yr button[aria-current=true]{color:var(--ink);background:var(--sheet2)}
#whyPins{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}#whyPins button{position:absolute;left:-13px;top:-13px;width:26px;height:26px;padding:0;border-radius:50%;pointer-events:auto;cursor:pointer;background:#10161c;border:1px solid rgba(255,255,255,.8);color:#fff;font:600 14px/1 var(--cond)}#whyPins button::after{content:"";position:absolute;left:12px;top:12px;width:2px;height:var(--l);background:#f2f4f2;box-shadow:0 0 0 1px rgba(20,24,27,.55);transform-origin:1px 0;transform:rotate(var(--a));z-index:-1;clip-path:inset(13px -2px -2px -2px)}#whyPins button::before{content:"";position:absolute;inset:-7px;border-radius:50%}#whyPins button.on{background:#f2f4f2;color:#14181b;border-color:#14181b;outline:2px solid #f2f4f2;outline-offset:2px;z-index:1}
#whyFade{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:1}#whyFade.go{opacity:0;transition:opacity .45s ease}
body.why :is(.bar,.tools,.drawer,.guns,.warns,.legend,#strip,.plan,.tabs,.tabbody,#dTip,#cwBox){display:none!important}
@media(max-width:1200px){#whyBtn .lg{display:none}#whyBtn .sh{display:inline}}
@media(max-width:480px){body.dfull .guns:has(#whyBtn:not([hidden])) .fire{padding:0 3px;font-size:12px;min-width:0}}
@media(max-width:1023px){#why{left:8px;right:8px;top:auto;bottom:max(8px,env(safe-area-inset-bottom,0px));width:auto;height:44%}#why h2{font-size:21px;line-height:26px}#why footer{display:none}#whyBar{left:8px;right:8px;bottom:calc(44% + 16px);padding:4px 8px}#why li>button>span,#why p{font-size:15px;line-height:21px}}
body.pland #why{left:auto;right:max(8px,env(safe-area-inset-right,0px));top:8px;bottom:8px;width:min(340px,42vw);height:auto}body.pland #why header{padding-top:6px}body.pland #whyBar{left:max(8px,env(safe-area-inset-left,0px));right:calc(max(8px,env(safe-area-inset-right,0px)) + min(340px,42vw) + 8px);bottom:8px}body.pland #whyBar .yr b{font-size:15px;line-height:18px}body.pland #whyBar .yr button{font-size:12px;line-height:14px}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'whyBtn'; btn.className = 'fire'; btn.title = 'Why did she change?'; btn.setAttribute('aria-label', 'Why did she change?'); btn.innerHTML = '<span class="lg">Why did she change?</span><span class="sh">Changes</span>'; btn.hidden = true;
  const guns = document.querySelector('.guns'), tb = $('#tourBtn'); guns.insertBefore(btn, tb ? tb.nextSibling : guns.firstChild);
  const fade = document.createElement('canvas'); fade.id = 'whyFade'; fade.hidden = true; fade.setAttribute('aria-hidden', 'true');
  const pins = document.createElement('div'); pins.id = 'whyPins'; pins.hidden = true;
  const box = document.createElement('section'); box.id = 'why'; box.hidden = true; box.setAttribute('aria-label', 'Why did she change?');
  const bar = document.createElement('div'); bar.id = 'whyBar'; bar.hidden = true; $('#stage').append(fade, pins, bar, box);

  const links = keys => keys.filter(srcOf).map(k => { const x = srcOf(k); return `<a href="${esc(x.u)}" target="_blank" rel="noopener" title="${esc(x.t + ', ' + x.s)}">${esc(shortOf(k))}</a>`; }).join(', ');
  const short = l => l.split(' \u00b7 ')[0], two = l => { const m = /^(.*\S)\s+(\d{4}\S*)$/.exec(short(l)); return m ? [m[1], m[2]] : ['', short(l)]; };
  function card(focus){
    const i = S.i, q = S.stops[i], e = (entryOf(i) || {}), N = S.notes, note = ((tours[S.id] || {}).notes || {})[q.s], last = i === S.stops.length - 1, top = focus && focus !== 'h2' ? box.querySelector('.tb')?.scrollTop || 0 : 0;
    box.innerHTML = `<header><div><h2 tabindex="-1">${esc(q.label.replace(' \u00b7 ', ': '))}</h2><p class="sub">${i ? 'What changed since ' + esc(short(S.stops[i - 1].label)) : 'How she began'}</p></div><button class="btn icon" data-w="close" title="Close" aria-label="Close"><svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="tb">${e.lead ? `<p class="lead">${esc(e.lead)}</p>` : ''}<ol>${N.map((n, k) => `<li><button data-n="${k}" aria-pressed="${k === S.pick}"><i>${k + 1}</i><b>${esc(n.title)}</b><span>${esc(n.what)}</span>${n.why ? `<span><em>Why:</em> ${esc(n.why)}</span>` : ''}</button></li>`).join('')}</ol>${N.length ? '' : '<p>Nothing in her equipment list changed.</p>'}${e.also ? `<p class="also">${i ? 'Also: ' : ''}${esc(e.also)}</p>` : ''}
      <button class="btn" data-w="know" aria-expanded="${S.know}">How do we know?</button>${S.know ? `<div class="hk">${e.leadSrc ? `<p>The refit: ${links(e.leadSrc)}</p>` : ''}${N.map((n, k) => `<p>${k + 1}. ${n.auto ? 'From her equipment list for this date. ' : ''}${n.est ? esc(n.est) + ' ' : ''}${links(n.src)}</p>`).join('')}${e.alsoSrc ? `<p>Also: ${links(e.alsoSrc)}</p>` : ''}${note ? `<p>${esc(note)}</p>` : ''}<p>Where a note gives no reason, our sources don\u2019t give one.</p></div>` : ''}</div>
      <footer><button class="btn" data-w="back"${i ? '' : ' disabled'}>Earlier</button><button class="btn pri" data-w="next">${last ? 'Finish' : 'Later'}</button></footer>`;
    if (top) box.querySelector('.tb').scrollTop = top;
    if (focus) box.querySelector(focus)?.focus({preventScroll:true});
  }
  const mark = () => { [...pins.children].forEach((e, k) => { e.classList.toggle('on', k === S.pick); }); box.querySelectorAll('[data-n]').forEach((b, k) => b.setAttribute('aria-pressed', k === S.pick)); };
  function years(){ const n = S.stops.length; bar.style.setProperty('--n', n);
    bar.innerHTML = `<input type="range" id="whyAt" min="0" max="${n - 1}" step="1" value="${S.i}" aria-label="Date"><div class="yr">${S.stops.map((q, k) => { const [a, b] = two(q.label); return `<button data-y="${k}" aria-label="${esc(short(q.label))}">${a ? esc(a) : ''}<b>${esc(b)}</b></button>`; }).join('')}</div>`; }

  // ----- the ship at a stop. The camera is never touched here -----
  function put(){ const q = S.stops[S.i]; ST.d = clone(q.d); ST.base = clone(q.d); rebuild(); S.shown = S.i; }
  function ship(){ // the old picture stays on top and fades, so the ship seems to change where she lies
    S.timer = 0; if (!S.on || S.shown === S.i) return; const cv = $('#view');
    if (!still() && !SC.manual){ try { fade.width = cv.width; fade.height = cv.height; fade.getContext('2d').drawImage(cv, 0, 0); fade.classList.remove('go'); fade.hidden = false; } catch(err){ fade.hidden = true; } }
    put(); if (!fade.hidden) requestAnimationFrame(() => requestAnimationFrame(() => fade.classList.add('go')));
  }
  fade.addEventListener('transitionend', () => { fade.hidden = true; });
  // the picture can only be copied in the frame that drew it, so the change waits for one; dragging past several dates builds only where the thumb rests
  const soon = ms => { clearTimeout(S.timer); S.timer = setTimeout(() => SC.manual ? ship() : requestAnimationFrame(ship), ms); };
  function go(i, focus, wait){
    S.i = Math.max(0, Math.min(S.stops.length - 1, i)); S.notes = notesOf(S.i); S.pick = -1; const at = $('#whyAt'), q = S.stops[S.i]; at.value = S.i; at.setAttribute('aria-valuetext', short(q.label));
    bar.querySelectorAll('[data-y]').forEach((b, k) => b.setAttribute('aria-current', k === S.i)); pins.innerHTML = S.notes.map((n, k) => `<button data-n="${k}" tabindex="-1" aria-label="${esc(n.title)}">${k + 1}</button>`).join(''); card(focus); if (wait !== undefined) soon(wait); }

  // the whole ship from the starboard bow, as wide as the free part of the screen allows. k is the zoom dfShift in index.html gives for this shift
  function frameUp(){ const w = innerWidth, h = innerHeight, free = 1 - shift()[0], k = Math.max(pLand() ? 0.45 : 0.68, Math.min(1, free / 0.8)) * (dNarrow() ? Math.max(0.45, Math.min(1, w / h * 1.05)) : 1), p0 = k / Math.tan((CAM.fov || 0.8) / 2) * h / w;
    return {yaw:1.18, pitch:0.15, dist:Math.max(150, Math.min(700, 84 * p0 / (0.9 * free) + 34)), tx:-1, ty:pLand() ? 13 : 14, tz:0}; }
  function shift(){ const w = innerWidth; return pLand() ? [(Math.min(340, w * 0.42) + 12) / w, 0.2] : dNarrow() ? [0, 0.5] : [396 / w, 0.1]; }
  function open(id, o = {}){
    id = id || 'texas'; if (S.on || !WHYS[id] || !tpl(id) || BT.active || LN.on || HM.on || !SC.built) return false; if (api.tour().on) api.tour().close();
    S.id = id; S.stops = listOf(id); S.done = o.done || null; S.from = document.activeElement; const m = ST.d.meta, own = m.template === id ? S.stops.findIndex(q => q.s === m.snap) : -1, at = S.stops.findIndex(q => q.s === o.at), c = CAM.goal || CAM;
    clearTimeout(SC.rebuildTimer); S.own = {d:ST.d, base:ST.base}; S.view = {cut:ST.view.cut, armor:ST.view.armor, ghost:ST.view.ghost, see:ST.view.see, underway:ST.view.underway, yard:ST.view.yard, bearing:ST.view.bearing, elev:ST.view.elev, light:ST.view.light};
    S.cam = {yaw:c.yaw, pitch:c.pitch, dist:c.dist, tx:c.tx, ty:c.ty, tz:c.tz}; SC.lay = SC.pendingFire = null; Object.assign(ST.view, {cut:false, armor:false, ghost:false, see:false, underway:false, yard:false, bearing:0, elev:0, light:'noon'});
    S.on = true; S.know = false; S.shown = -1; document.body.classList.add('why'); box.hidden = bar.hidden = pins.hidden = false; S.i = at >= 0 ? at : Math.max(0, own); years(); go(S.i, 'h2'); Object.assign(CAM, frameUp(), {goal:null}); put(); requestAnimationFrame(place); return true;
  }
  function close(){
    if (!S.on) return; S.on = false; clearTimeout(S.timer); document.body.classList.remove('why'); box.hidden = bar.hidden = pins.hidden = fade.hidden = true;
    if (HM.on && HM.own){ HM.own.d = S.own.d; Object.assign(HM.own.view, S.view); ST.base = S.own.base; } // the home screen came up meanwhile and put our ship aside as if it were the player's
    else { ST.d = S.own.d; ST.base = S.own.base; Object.assign(ST.view, S.view); Object.assign(CAM, S.cam, {goal:null}); rebuild(); }
    S.own = null; if (S.from && S.from.isConnected && S.from.offsetWidth) S.from.focus({preventScroll:true}); const f = S.done; S.done = null; if (f) f();
  }
  const pick = (k, show) => { S.pick = S.pick === k ? -1 : k; mark(); if (show && S.pick >= 0) box.querySelector(`[data-n="${k}"]`).scrollIntoView({block:'nearest'}); };
  btn.addEventListener('click', () => open(ST.d.meta.template));
  bar.addEventListener('input', e => { if (e.target.id === 'whyAt' && +e.target.value !== S.i) go(+e.target.value, null, 140); });
  bar.addEventListener('click', e => { const b = e.target.closest('[data-y]'); if (b && +b.dataset.y !== S.i) go(+b.dataset.y, null, 0); });
  pins.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) pick(+b.dataset.n, true); });
  box.addEventListener('click', e => { const n = e.target.closest('[data-n]'); if (n) return pick(+n.dataset.n); const b = e.target.closest('[data-w]'); if (!b) return; const t = b.dataset.w;
    if (t === 'close' || (t === 'next' && S.i === S.stops.length - 1)) close(); else if (t === 'next') go(S.i + 1, '[data-w=next]', 0); else if (t === 'back') go(S.i - 1, S.i > 1 ? '[data-w=back]' : '[data-w=next]', 0);
    else { S.know = !S.know; card('[data-w=know]'); if (S.know) box.querySelector('.hk').scrollIntoView({block:'nearest'}); } });
  // no key may reach the designer behind: an undo there would act on the borrowed ship
  document.addEventListener('keydown', e => { if (!S.on) return; if (e.key === 'Escape'){ close(); e.preventDefault(); } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.id !== 'whyAt'){ const k = S.i + (e.key === 'ArrowRight' ? 1 : -1); if (k >= 0 && k < S.stops.length) go(k, null, 0); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') e.preventDefault(); e.stopImmediatePropagation(); }, true);
  // nor may a tap on the ship, which opens the designer's sheets. Dragging and zooming still work
  $('#stage').addEventListener('pointerup', () => { if (S.on) DF.down = null; }, true);
  addEventListener('resize', () => { if (S.on) Object.assign(CAM, {dist:frameUp().dist, goal:null}); });
  new MutationObserver(() => { const c = document.body.classList; if (S.on && ['home', 'battle', 'lessonon', 'gunl'].some(k => c.contains(k))) close(); }).observe(document.body, {attributes:true, attributeFilter:['class']});

  function screenOf(at){ if (!SC.lastVP || !at) return null; const p = [(0.5 - at[0]) * ST.d.hull.L, at[1], SC.lastEye && SC.lastEye[2] < 0 ? -at[2] : at[2]], w = M4.pt(SC.lastM, p), m = SC.lastVP, c = [0, 1, 3].map(j => m[j] * w[0] + m[4 + j] * w[1] + m[8 + j] * w[2] + m[12 + j]); if (c[2] <= 0.1) return null; const r = $('#view'); return [(c[0] / c[2] + 1) / 2 * r.clientWidth, (1 - c[1] / c[2]) / 2 * r.clientHeight]; }
  // each mark stands above a line down to its part; marks that would cover each other move sideways
  function place(){ if (!S.on) return; const up = 34, gap = 30, Q = S.notes.map((n, k) => ({k, p:screenOf(n.spot)})).filter(q => q.p).map(q => ({...q, x:q.p[0], y:q.p[1] - up})).sort((a, b) => a.x - b.x);
    for (let r = 0; r < 12; r++) for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++){ const a = Q[i], b = Q[j], dy = Math.abs(a.y - b.y); if (dy >= gap) continue; const need = Math.sqrt(gap * gap - dy * dy) - (b.x - a.x); if (need > 0){ a.x -= need / 2; b.x += need / 2; } }
    S.notes.forEach((n, k) => { const e = pins.children[k], q = Q.find(z => z.k === k); if (!e) return; e.style.visibility = q ? 'visible' : 'hidden'; if (!q) return; const dx = q.p[0] - q.x, dy = q.p[1] - q.y; e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; e.style.setProperty('--l', Math.hypot(dx, dy).toFixed(1) + 'px'); e.style.setProperty('--a', Math.atan2(-dx, dy).toFixed(3) + 'rad'); });
    requestAnimationFrame(place); }

  return {get on(){ return S.on; }, open, close, shift, state:S, notesOf, go:(i) => go(i, null, 0),
    // called whenever the designer redraws
    sync(){ btn.hidden = S.on || !dOn() || !!LN.on || !(ST.d && ST.d.meta && WHYS[ST.d.meta.template]); }};
};
