// Texas mode: the chapter list on the home screen, and the 1944 chapter (Normandy and Cherbourg).
// The words come from claude/texas-1944-script.md in the project, unchanged. Words added here for buttons, labels and the list are marked NEW.
//
// How it stands beside the game
//   Her design is lent to the 3D view (ST.d) while a card shows her, as the home screen does. The player's own design waits in M.own, and is put
//   back before every battle and on the way out: renderAll saves whatever is in ST.d, so it must never run while Texas is lent.
//   Battles are the ordinary Cherbourg battle. Cards with several ships use the same battle as a stage set: nobody fires, and nothing there counts.
//   How far the player got is kept in 'bsd.texas'. If saving fails the chapter still works until the page is closed.
//
// TO OPEN ANOTHER CHAPTER: give its entry in CHAPTERS an open() function. Ships are asked for by template and version, never by what is on the screen.
//
// SHOW_CHRISTENSEN: part 9 stays off until the Battleship Texas Foundation has answered (claude/texas-1944-script.md, "The letter").
//   To read it before then, open the page with #texas-part-9 at the end of the address.
window.__BSD_TEXAS = api => {
  const SHOW_CHRISTENSEN = false;
  const {$, ST, SC, CAM, HM, LN, BT, BAT, M4, Geo, MK, GFX, R, LS, LIGHTS, TEMPLATES, esc, clone, meshFromGeo, meshFree, rebuild, fireTurret, homeShow} = api, TOUR = api.TOUR;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, rnd = (a, b) => a + (b - a) * Math.random(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const part9 = () => SHOW_CHRISTENSEN || location.hash === '#texas-part-9';

  // ---------- the chapters ----------
  const CHAPTERS = [
    {n:1, t:'Grand Fleet', y:'1914 to 1918'},
    {n:2, t:'The big refit', y:'1925 to 1927'},
    {n:3, t:'Neutrality patrol', y:'1941'},
    {n:4, t:'Normandy and Cherbourg', y:'June 1944', open:() => start()},
    {n:5, t:'The Pacific, then home', y:'1945 to 1948'}
  ];

  // ---------- the cards ----------
  // pic: a scene from SCENES or a chart from CHARTS. more: the note behind "?". big: the part's name, shown small above the text
  const OPENING = 'Opening', BRIEF = 'Briefing', NORM = 'Normandy', HAND = 'Cherbourg', REAL = 'What really happened';
  const CARDS = [
    {id:'1.1', part:OPENING, pic:'sea', text:'June 1944. USS Texas is thirty years old. She was built to fight other battleships. This month her targets are on land.'},
    {id:'1.2', part:OPENING, pic:'seaClose', text:'The ship, the times and the men named here are real. Near the end you will take command, and we will tell you when history stops.'},
    {id:'2.1', part:BRIEF, pic:'passage', text:'On 3 June she leaves Belfast for France. Bad weather turns the fleet back once. Then it goes.'},
    {id:'2.2', part:BRIEF, pic:'elevation', text:'She has ten 14-inch guns. The barrels rise only 15 degrees. That gives them a reach of about 23,000 yards (21 km). Remember that number.'},
    {id:'3.1', part:'The ship', pic:'evening', text:'It is the last evening before France. Look her over. Find the bare roof of Turret 3, and the bulge along her side. Both have a part in what comes next.', kind:'tour'},
    {id:'3.2', part:'The ship', pic:'dusk', text:'That is the ship. By morning she will be off the coast of France.'},
    {id:'4.1', part:NORM, pic:'broadside', text:'6 June, 05:50. Texas opens fire on Pointe du Hoc, about 12,000 yards (11 km) away. Six big guns are thought to be on top of the cliffs.'},
    {id:'4.2', part:NORM, pic:'cliffSmoke', text:'She fires 255 main-gun shells in 34 minutes. Then she must stop shelling the cliff. The landings are about to begin.'},
    {id:'4.3', part:NORM, pic:'cliffBoats', text:'About 225 Army Rangers land there 45 minutes later. They are behind time. Texas has no signal from them. Her captain later wrote that she could have kept firing, had he known.'},
    {id:'4.4', part:NORM, pic:'pits', text:'The Rangers climb the cliff. The gun positions are smashed, and empty. The guns had been moved. Rangers find five in a lane inland and wreck them.'},
    // PLACE FOR THE OMAHA MISSION (claude/fire-support-design.md): a card of kind 'omaha' goes here. Its tag is YOUR BATTLE on the way in and HISTORY on
    // the way out, and card 4.5 then tells what really happened. Until it is built nothing here may show the player that something is missing.
    {id:'4.5', part:NORM, pic:'omaha', text:'12:23. At Omaha Beach, Texas moves in to 3,000 yards (2.7 km) from the water’s edge. Her guns point almost level. She fires at the way off the beach near Vierville, to help open it.'},
    {id:'4.6', part:NORM, pic:'alongside', text:'7 June. About 90 Rangers can still fight. Two landing craft take them food and ammunition, and bring 34 wounded men back to Texas. One of them dies aboard.'},
    {id:'4.7', part:NORM, pic:'list', text:'By 15 June the Army is almost out of her reach. The barrels won’t go higher. So the crew floods the blister on the starboard side. She leans two degrees, and her shells go farther.', more:'The guns fired to port, over the high side. The museum that keeps her says this was careful, planned work, and that the story has grown in the telling.'},
    {id:'4.8', part:NORM, pic:'away', text:'That is her last main-gun fire off Normandy. She has used 690 of the big shells. On 18 June she leaves for England.'},
    {id:'5.1', part:HAND, pic:'port', text:'The Army needs a port. By 25 June it is fighting its way into Cherbourg. Texas and other ships are sent to help from the sea.'},
    {id:'5.2', part:HAND, pic:'reach', text:'Battery Hamburg stands six miles (10 km) east of the city. It has four big guns. They reach about 29,000 yards (26.6 km). Yours reach 23,000.', more:'Sources give the battery’s reach as anything from 25 km to 40,000 yards (36.6 km). We use the figure for the 24 cm gun it had.'},
    {id:'5.3', part:HAND, pic:'arkansas', text:'Until noon the ships could fire only if fired on. At 12:08 the old battleship Arkansas opens fire. The battery does not answer.'},
    {id:'5.4', part:HAND, pic:'command', text:'12:25. You take Captain Baker’s place. Keep the battery busy until 15:00, so it leaves the smaller ships alone. Bring both battleships home. This is now your battle, not history.', kind:'command', yours:true},
    {id:'6.1', part:'Your battle', pic:'after', kind:'ending', yours:true},
    {id:'7', part:'Your battle and the real one', pic:'after', kind:'table', yours:true},
    {id:'8.1', part:REAL, pic:'between', text:'This is the real day. The battery opened fire at 12:29. Texas fought it for more than two hours. One gun was destroyed. The other three kept firing.', more:'Most accounts say Texas destroyed the gun. Some say a destroyer may have.', photo:1},
    {id:'8.2', part:REAL, pic:'tower', text:'At 13:16, just after a turn, a shell hit the top of her conning tower and burst under the bridge. Captain Baker was thrown down, but not hurt. The ship was steered from the conning tower, and her guns kept firing.', more:'Some sources say the shell was 240 mm, some 280 mm. The one that did not explode was 240 mm.'},
    {id:'8.3', part:REAL, pic:'smoke', text:'Another shell came through her side and did not explode. The destroyer O’Brien was hit, and 13 of her men died. At 15:00 the ships withdrew. Within days the Army held the port and the battery.'},
    {id:'9.1', nine:1, pic:'windows', text:'Christen Christensen was at the helm. He was a quartermaster third class from Brooklyn, 21 years old.'},
    {id:'9.2', nine:1, pic:'windows', text:'He steered while the captain called the turns. The shell burst beneath him, and he died of his wounds.'},
    {id:'9.3', nine:1, pic:'windows', text:'The crew took up a collection for his family. No one was allowed to give more than a dollar.'},
    {id:'9.4', nine:1, pic:'windows', text:'Texas served in both world wars. In the second, he was the only one of her crew killed in combat.'}
  ];
  const cards = () => CARDS.filter(c => !c.nine || part9()), cardOf = id => cards().find(c => c.id === id), ONE = ['None', 'One', 'Two', 'Three', 'Four'];
  function endingText(r){
    const guns = r.guns >= 4 ? 'None of the battery’s guns will fire again.' : r.guns ? `${ONE[r.guns]} of the battery’s four guns will not fire again.` : 'All four of the battery’s guns are still there.';
    if (r.won) return ['The firing stops. Texas and Arkansas turn for Portland, in England. For most of the afternoon the battery was silent, or shooting at you. That was the job.', guns];
    const why = r.lost.length > 1 ? 'Both battleships are out of the fight.' : r.lost.length ? `${r.lost[0]} is out of the fight.` : 'For too long, the battery was free to choose its own targets.';
    return [`The firing stops. ${why} The orders were to keep the battery busy and bring both battleships home. You can try again, or see how the day really went.`, guns];
  }
  function tableHTML(r){
    const rows = [['Main-gun shells from Texas', r.texas, '206 or 208'], ['Main-gun shells from Arkansas', r.arkansas, '58'], r.simple ? null : ['Texas straddled: shells on both sides of her', r.straddles, 'about 30 to 65'],
      ['Shells that hit Texas', r.duds ? `${r.hits}, ${r.duds} did not explode` : r.hits, '2, 1 did not explode', 'One history also counts a smaller shell that burst in the water against her side.'], ['Destroyers hit', r.dd, '3'], ['Battery guns destroyed', `${r.guns} of 4`, '1 of 4'], ['Battleships lost', r.lost.length || 'none', 'none']].filter(Boolean);
    return `<table><thead><tr><td></td><th scope="col"><span class="txtag yours">Your battle</span></th><th scope="col"><span class="txtag">History</span>25 June 1944</th></tr></thead><tbody>${rows.map(([l, a, b, q]) => `<tr><th scope="row">${l}${q ? ' <button class="txq" data-x="hits" aria-expanded="false" aria-label="More about the hits">?</button>' : ''}</th><td>${a}</td><td>${b}</td></tr>${q ? `<tr class="txqn" hidden><td colspan="3">${q}</td></tr>` : ''}`).join('')}</tbody></table><p>Sources differ, so some numbers are a range. We don’t count the dead in your battle. The next cards are about real men.</p>`;
  }

  // ---------- state ----------
  const M = {on:false, lift:0, own:null, tex:null, stage:'', id:'', S:null, t:0, clk:0, sc:null, geo:{}, over:0, dio:null, tk:0};
  const LEVELS = ['simple', 'standard', 'full'], num = v => Number.isFinite(v) && v >= 0;
  const P = (() => { const o = {at:'', done:false, level:'standard', res:null}, q = LS.get('bsd.texas', null); if (!q || typeof q !== 'object') return o; const r = q.res;
    if (r && ['texas', 'arkansas', 'straddles', 'hits', 'duds', 'dd', 'guns'].every(k => num(r[k])) && Array.isArray(r.lost)) o.res = {...r, lost:r.lost.map(x => x === 'Arkansas' ? x : 'Texas').slice(0, 2)};
    if (LEVELS.includes(q.level)) o.level = q.level; o.done = q.done === true; if (typeof q.at === 'string' && cardOf(q.at) && (!['6.1', '7'].includes(q.at) || o.res)) o.at = q.at; return o; })();
  const save = () => LS.set('bsd.texas', {at:P.at, done:P.done, level:P.level, res:P.res});

  // ---------- page ----------
  const css = document.createElement('style'); css.textContent = `
#tx{display:none}body.txon #tx{display:block;position:fixed;inset:0;z-index:8;color:#f4f1e8;font-size:16px;line-height:24px}
body.txon{overflow:hidden}body.txon :is(.bar,.tabs,.tabbody,.plan,.strip,.lcard,.bhud,.bboard){display:none!important}
body.txon .sea{position:fixed;inset:0;height:auto;z-index:6}body.txon .sea>:not(#view):not(.fallback):not(#fpsBox):not(#tour):not(#tourPins):not(#dTip){display:none!important}
body.txon.txfight .sea>*{display:revert-layer}body.txon.txfight .sea{position:relative;inset:auto;height:100%;z-index:auto}body.txon.txfight .sea>:is(.tools,.drawer,.guns,.warns,.legend){display:none!important}
body.txon:not(.txfight) :is(.hx,.bcams,.blabels,.balert,.bglassm,.bplotbig,#bbody){display:none!important}
body.txon #bSetup,body.txon #bbody [data-hx=leave]{display:none!important}
body.txon.txfight #tx{pointer-events:none}body.txon.txfight #tx>:not(#txTag){display:none}body.txon.tour #tx{pointer-events:none}body.txon.tour #tx>:not(#txTag){display:none}
.txtag{display:inline-block;padding:2px 10px;border-radius:4px;background:#f0e8d2;color:#26241d;font:600 15px/22px var(--cond);white-space:nowrap}.txtag.yours{background:#f0a13a;color:#231500}
#txTag{position:absolute;left:24px;top:24px;font-size:20px;line-height:28px;padding:4px 14px;transition:background-color .5s var(--ease)}
#txOut{position:absolute;right:24px;top:24px;min-height:44px;background:var(--glass);border-color:transparent;color:#f4f1e8}@media(hover:hover){#txOut:hover{background:#101820}}
#txCard{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);width:min(760px,calc(100% - 48px));max-height:calc(100% - 100px);display:flex;flex-direction:column;border-radius:12px;background:rgba(17,20,23,.9)}
#txBody{padding:18px 24px 6px;overflow-y:auto;overscroll-behavior:contain}#txBody:focus{outline:none}
#txBody small{display:block;margin-bottom:4px;color:#c3bfb1;font:500 15px/20px var(--cond)}#txBody p{margin:0 0 10px;font-size:20px;line-height:30px;text-wrap:pretty}#txBody p.n,#txBody .n p{font-size:16px;line-height:24px;color:#ddd8c9}#txBody .n{padding:10px 14px 2px;margin-bottom:10px;border-radius:8px;background:rgba(255,255,255,.08)}#txBody a{color:inherit}
#txCard footer{display:flex;align-items:center;gap:8px;padding:8px 24px 18px}#txCard footer i{flex:1}#txCard .btn{min-height:44px;background:rgba(255,255,255,.1);border-color:transparent;color:#f4f1e8}@media(hover:hover){#txCard .btn:hover:not(:disabled){background:rgba(255,255,255,.2)}#txCard .btn.pri:hover{background:#fff}}
#txCard .btn.pri{background:#f0e8d2;color:#26241d;padding:0 24px;font-weight:600}#txCard .btn[aria-pressed=true],#txCard .btn[aria-expanded=true]{background:#f0e8d2;color:#26241d}#tx :focus-visible{outline:3px solid #fff;outline-offset:2px}#txCard .q{width:44px;padding:0;font-size:20px}
#txLv{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:0 0 10px}#txLv span{margin-right:6px;color:#c3bfb1}
#txCard table{width:100%;margin:0 0 12px;border-collapse:collapse;font-variant-numeric:tabular-nums}#txCard th,#txCard td{padding:7px 12px 7px 0;border:0;border-bottom:1px solid rgba(255,255,255,.14);text-align:left;font-weight:400;font-size:17px;line-height:24px;color:inherit;vertical-align:middle}#txCard thead th{font-size:15px;color:#c3bfb1}#txCard thead .txtag{margin-right:8px}#txCard tbody td{white-space:nowrap}#txCard .txqn td{white-space:normal;font-size:16px;color:#ddd8c9}
.txq{width:32px;height:32px;margin:-4px 0;border:0;border-radius:50%;background:rgba(255,255,255,.14);font-weight:600}
#txChart{position:absolute;inset:0;background:#123d66}#txChart[hidden]{display:none}#txChart svg{position:absolute;left:0;top:0;width:100%;height:100%}#txChart text{font:500 15px var(--cond);fill:#e6f1fb}
#txRead{position:absolute;left:50%;top:24px;transform:translateX(-50%);padding:6px 18px;border-radius:8px;background:var(--glass);font:500 18px/26px var(--cond);font-variant-numeric:tabular-nums;white-space:nowrap}#txRead b{display:inline-block;min-width:44px;font-size:24px;text-align:right}#txRead[hidden]{display:none}
#txVeil{position:absolute;inset:0;background:#0c1116;opacity:0;pointer-events:none;transition:opacity .35s}#txVeil.on{opacity:1;transition:none}@media(prefers-reduced-motion:reduce){#txVeil,#txTag{transition:none}}
body.txon.txfight #txTag{left:50%;top:12px;transform:translateX(-50%);font-size:16px;line-height:24px;padding:2px 12px}body.txon.txfight.bglass #txTag,body.txon.txfight.bbridge #txTag{top:64px}
#txDlg{width:min(620px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:0;border:0;border-radius:12px;background:#14181b;color:#f4f1e8;overflow-y:auto;font-size:16px;line-height:24px}#txDlg::backdrop{background:rgba(8,16,24,.6)}
#txDlg header{display:flex;align-items:start;gap:16px;padding:24px 16px 12px 28px}#txDlg header div{flex:1}#txDlg h2{margin:0 0 4px;font:600 32px/36px var(--cond)}#txDlg p{margin:0;color:#c9c5b8}#txDlg .btn{min-height:44px;background:rgba(255,255,255,.1);border-color:transparent;color:inherit}#txDlg .btn.pri{background:#f0e8d2;color:#26241d;font-weight:600}
#txDlg ol{margin:0;padding:0 0 12px;list-style:none}#txDlg li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:4px 12px;padding:12px 28px;color:#a7a498}#txDlg li.open{margin:4px 12px;padding:16px;border-radius:8px;background:#28323a;color:#f4f1e8}
#txDlg li>b{font:600 24px/28px var(--cond)}#txDlg li strong{display:block;font:600 20px/24px var(--cond)}#txDlg li span{font-size:15px;line-height:20px}#txDlg li .row{grid-column:2/4;margin:8px 0 0;gap:8px}
@media(max-width:700px){#txTag{left:12px;top:12px;font-size:17px;line-height:24px}#txOut{right:12px;top:8px}#txCard{bottom:12px;width:calc(100% - 24px)}#txBody{padding:14px 16px 4px}#txBody p{font-size:17px;line-height:25px}#txCard footer{padding:6px 16px 14px;flex-wrap:wrap}#txRead{top:64px}#txDlg header{padding-left:20px}#txDlg li{padding-inline:20px}#txCard th,#txCard td{font-size:15px;line-height:20px;padding-right:8px}#txCard tbody td{white-space:normal}#txCard thead .txtag{margin:0 0 2px;display:table}}
body.pland #txTag{left:max(12px,env(safe-area-inset-left,0px));top:8px;font-size:16px;line-height:24px;padding:2px 12px}body.pland #txOut{right:max(12px,env(safe-area-inset-right,0px));top:8px}body.pland #txRead{top:8px;font-size:16px}body.pland #txRead b{font-size:20px}
body.pland #txCard{bottom:8px;width:min(720px,calc(100% - 24px));max-height:calc(100% - 60px)}body.pland #txBody{padding:10px 18px 0}body.pland #txBody small{margin:0;font-size:14px}body.pland #txBody p{font-size:17px;line-height:24px;margin-bottom:6px}body.pland #txBody p.n,body.pland #txBody .n p{font-size:15px;line-height:21px}body.pland #txCard footer{padding:4px 18px 10px}
body.pland #txCard th,body.pland #txCard td{padding-block:4px;font-size:15px;line-height:20px}body.pland.txon.txfight #txTag,body.pland.txon.txfight.bglass #txTag{left:50%;top:60px}
body.pland .hr:has([data-h=texas]) :is(a,button){min-height:50px;padding-block:2px}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'tx'; box.innerHTML = `<div id="txChart" hidden></div><div id="txVeil"></div><span class="txtag" id="txTag"></span><button class="btn" id="txOut">Chapters</button><div id="txRead" role="status" hidden></div>
    <section id="txCard" aria-label="Story"><div id="txBody" tabindex="-1" aria-live="polite"></div><footer></footer></section>`;
  const dlg = document.createElement('dialog'); dlg.id = 'txDlg'; dlg.setAttribute('aria-labelledby', 'txT'); document.body.append(box, dlg);
  const entry = document.createElement('li'); entry.innerHTML = '<button data-h="texas"><b>USS Texas</b><small>The story of one battleship</small></button>'; // NEW
  { const b = document.querySelector('#home .hr [data-h=battle]'); b.closest('li').after(entry); }

  // ---------- the list of chapters. All of its words are NEW ----------
  function list(){
    const go = P.at && P.at !== '1.1', c = go && cardOf(P.at);
    dlg.innerHTML = `<header><div><h2 id="txT">USS Texas</h2><p>Her story in five chapters. Only chapter 4 is open so far. The others are not ready yet.</p></div><button class="btn" data-x="shut">Close</button></header><ol>${CHAPTERS.map(q => !q.open ? `<li><b>${q.n}</b><div><strong>${q.t}</strong><span>${q.y}</span></div><span>Not ready yet</span></li>`
      : `<li class="open"><b>${q.n}</b><div><strong>${q.t}</strong><span>${q.y}. About 5 minutes to read, and a battle to fight.</span></div><span>${P.done ? 'Finished' : ''}</span><div class="row">${go ? `<button class="btn pri" data-x="go" data-n="${q.n}">Go on: ${esc(c.part || 'Closing cards')}</button><button class="btn" data-x="first" data-n="${q.n}">Start again</button>` : `<button class="btn pri" data-x="first" data-n="${q.n}">Start</button>`}</div></li>`).join('')}</ol>`;
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; dlg.querySelector('.pri').focus({preventScroll:true});
  }
  $('#home').addEventListener('click', e => { if (!e.target.closest('[data-h=texas]')) return; e.stopImmediatePropagation(); if (!HM.busy) list(); }, true);
  dlg.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (e.target === dlg || b && b.dataset.x === 'shut') return dlg.close(); if (!b) return; if (b.dataset.x === 'first'){ P.at = ''; save(); } dlg.close(); CHAPTERS[b.dataset.n - 1].open(); });

  // ---------- in and out ----------
  function start(){
    if (M.on || !HM.on || LN.on) return; M.own = HM.own; HM.own = null; HM.on = HM.busy = false; M.on = true; document.body.classList.remove('home'); document.body.classList.add('txon');
    clearTimeout(SC.rebuildTimer); SC.parts = []; GFX.clear(); M.stage = ''; M.S = null; M.clk = performance.now(); if (!LIGHTS.txGray) Object.assign(LIGHTS, SKIES); sound(); show(P.at || '1.1'); requestAnimationFrame(tick);
  }
  // give the player's own design and view back. Runs before anything that might save
  function giveBack(){ if (!M.own) return; ST.d = M.own.d; Object.assign(ST.view, M.own.view, {quality:ST.view.quality}); CAM.fov = M.own.cam.fov; SC.scene = null; SC.heel = 0; SC.lay = SC.pendingFire = null; }
  function tidy(){ M.on = false; M.stage = ''; M.S = null; M.sc = null; Object.values(M.geo).forEach(meshFree); M.geo = {}; document.body.classList.remove('txon', 'txfight'); hush(); }
  function leave(){ if (!M.on) return; if (TOUR.on) TOUR.close(false); giveBack(); tidy(); SC.parts = []; GFX.clear(); homeShow(); list(); } // homeShow ends a battle by itself
  // the battle's own Menu can go to the home screen too
  new MutationObserver(() => { const c = document.body.classList; if (M.on && c.contains('home')) tidy(); else if (M.on && M.id === 'tour' && !TOUR.on) show('3.2'); }).observe(document.body, {attributes:true, attributeFilter:['class']});

  // ---------- sound: wind, sea, engines and guns from the battle's own kit ----------
  const SND = BAT.SND;
  function sound(){ try { if (!SND.K && window.BSD_SOUND){ const A = window.AudioContext || window.webkitAudioContext; if (A) SND.K = window.BSD_SOUND(new A()); } if (SND.K && SND.K.ctx.state !== 'running') SND.K.ctx.resume().catch(() => {}); SND.apply(); } catch(e){ console.error(e); SND.K = null; } }
  const snd = (f, ...a) => { try { if (SND.K && SND.K[f]) SND.K[f](...a); } catch(e){ console.error(e); } }, hush = () => { snd('clear'); snd('quiet'); };

  // ---------- the coast: made up from a few known things, not measured ----------
  // Pointe du Hoc: a point of sheer cliff about 30 m high, cratered, with open round gun pits. Omaha near Vierville: a flat beach, a line of bluffs and one gap.
  // Everything lies to port (z below zero). s = meters inland from the water's edge.
  const wob = (x, k) => Math.sin(x * 0.013 * k + 1.3) * 0.5 + Math.sin(x * 0.031 * k + k) * 0.3 + Math.sin(x * 0.083 * k + 2 * k) * 0.2, hsh = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return x - Math.floor(x); };
  const HOC = 2900, PITS = [[-44, 74], [4, 60], [50, 82], [-14, 120]], CR = Array.from({length:150}, (_, i) => [hsh(i, 1) * 330 - 165, 34 + hsh(i, 2) * 230, 3 + 6 * hsh(i, 3) ** 2]).filter(c => !PITS.some(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 14 + c[2]));
  const hocShore = x => -HOC + 230 * Math.exp(-Math.abs(x) / 95) + 26 * wob(x, 1), ramp = (s, a, b) => { const t = clamp((s - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function hocLand(x, s){ let h = s < 0 ? s * 0.12 : 2.4 * ramp(s, 0, 14) + (25 + 2.5 * wob(x, 0.6)) * ramp(s, 13 + 2 * wob(x, 6), 23 + 3 * wob(x, 5)) + 0.012 * Math.max(0, s - 25), c = s < 14 ? [0.55, 0.50, 0.42] : s < 27 ? [0.47, 0.40, 0.30] : [0.33, 0.38, 0.21], dirt = 0;
    if (s > 27 && Math.abs(x) < 190){ for (const [a, b, r] of CR){ const d = Math.hypot(x - a, s - b) / r; if (d < 1.7){ h += d < 1 ? -r * 0.42 * (1 - d * d) : r * 0.12 * (1 - Math.abs(d - 1.2) / 0.5); dirt = Math.max(dirt, clamp(1.8 - d, 0, 1)); } } for (const [a, b] of PITS){ const d = Math.hypot(x - a, s - b); if (d < 15){ h += (27.6 + 0.012 * b - h) * clamp((15 - d) / 4, 0, 1); dirt = Math.max(dirt, clamp((17 - d) / 6, 0, 1)); } } dirt = Math.max(dirt, 0.45 * clamp(1.4 - Math.hypot(x, s - 100) / 130, 0, 1)); }
    const k = 0.86 + 0.28 * hsh(Math.round(x), Math.round(s)); return [h, c.map((v, i) => (v + ([0.40, 0.34, 0.25][i] - v) * dirt) * k)]; }
  const OMA = 2743, omaShore = x => -OMA + 10 * wob(x, 0.5), gap = x => Math.exp(-((x - 60) ** 2) / 9000);
  function omaLand(x, s){ const g = gap(x), h = s < 0 ? s * 0.02 : 4 * ramp(s, 0, 260) + (38 + 5 * wob(x, 0.4)) * ramp(s, 265 + 25 * wob(x, 1), 400 + 60 * g) * (1 - 0.86 * g) + 0.01 * Math.max(0, s - 400), k = 0.88 + 0.24 * hsh(Math.round(x), Math.round(s)); return [h, (s < 245 ? [0.66, 0.59, 0.46] : s < 285 ? [0.50, 0.46, 0.38] : g > 0.5 && s < 560 ? [0.42, 0.40, 0.28] : [0.30, 0.36, 0.20]).map(v => v * k)]; }
  // a sheet of ground over columns X and rows S, with smooth shading
  function sheet(g, X, S, shore, land){
    const W = X.length, H = S.length, V = [], C = []; for (const x of X){ const z0 = shore(x); for (const s of S){ const [h, c] = land(x, s); V.push([x, h, z0 - s]); C.push(c); } }
    const N = V.map((v, i) => { const a = (i / H) | 0, b = i % H, p = V[Math.min(W - 1, a + 1) * H + b], q = V[Math.max(0, a - 1) * H + b], r = V[a * H + Math.min(H - 1, b + 1)], t = V[a * H + Math.max(0, b - 1)], u = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], w = [r[0] - t[0], r[1] - t[1], r[2] - t[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1, k = n[1] < 0 ? -1 / l : 1 / l; return n.map(e => e * k); });
    for (let a = 0; a < W - 1; a++) for (let b = 0; b < H - 1; b++){ const i = a * H + b, j = i + H; for (const k of [i, j, j + 1, i, j + 1, i + 1]){ g.p.push(...V[k]); g.n.push(...N[k]); g.c.push(...C[k]); g.m.push(MK.PLAIN, 0, 0.95, 1); } }
  }
  const geo = () => { const g = new Geo(null); g.mat = [MK.PLAIN, 0, 0.9, 1]; return g; }, steps = (a, b, d) => Array.from({length:Math.round((b - a) / d) + 1}, (_, i) => a + i * d);
  const COAST = {
    hoc(){ const g = geo(), X = [...steps(-5200, -700, 90), ...steps(-660, -190, 18), ...steps(-180, 180, 3), ...steps(190, 660, 18), ...steps(700, 5200, 90)], S = [-30, -10, 0, 7, 13, 15, 17, 19, 21, 23, 26, ...steps(29, 260, 3), 290, 350, 460, 700, 1200, 2200]; sheet(g, X, S, hocShore, hocLand);
      const con = [0.62, 0.61, 0.57], dark = [0.24, 0.23, 0.21];
      PITS.forEach(([x, s], i) => { const z = hocShore(x) - s, y = 27.6 + 0.012 * s; g.cyl(x, y - 0.1, z, 7.2, 7.2, 0.18, 28, con); g.cyl(x, y + 0.05, z, 1.5, 1.5, 0.25, 16, dark); for (let k = 0; k < 6; k++) g.cyl(x, y + 0.1, z, 0.9 - k * 0.1, 0.9 - k * 0.1, 0.02, 12, con);
        for (let k = 0; k < 24; k++){ const a = k / 24 * 6.283, gone = hsh(k, i + 9); if (gone < 0.3) continue; g.with(M4.mul(M4.T(x + Math.cos(a) * 7.9, y - 0.3, z + Math.sin(a) * 7.9), M4.Ry(-a)), () => g.box(0, 0, 0, 1.3, 0.7 + 1.3 * Math.min(1, gone + 0.2), 2.1, con)); }
        for (let k = 0; k < 16; k++){ const a = hsh(k, i) * 6.283, r = 4 + 9 * hsh(k, i + 3), q = 0.6 + 1.7 * hsh(k, i + 5); g.with(M4.mul(M4.T(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r), M4.mul(M4.Ry(a * 3), M4.Rz(0.9 * hsh(k, 7) - 0.3))), () => g.box(0, 0, 0, q * 1.5, q * 0.45, q, k % 3 ? con : dark)); } });
      return g; },
    boats(){ const g = geo(), gray = [0.36, 0.39, 0.42]; [[-150, 24], [-112, 15], [-76, 30], [-38, 13], [96, 20], [130, 34], [168, 17], [205, 46]].forEach(([x, o], i) => g.with(M4.mul(M4.T(x, 0, hocShore(x) + o + 6), M4.Ry(Math.PI / 2 + 0.3 * hsh(i, 4) - 0.15)), () => craft(g, 12.6, 3, 1.5, gray))); return g; },
    omaha(){ const g = geo(); sheet(g, [...steps(-5200, -1500, 185), ...steps(-1450, 1450, 25), ...steps(1500, 5200, 185)], [-60, 0, 60, 140, 200, 245, 262, ...steps(275, 470, 12), 520, 600, 760, 1100, 1800, 2600], omaShore, omaLand); return g; },
    alongside(){ const g = geo(), gray = [0.34, 0.38, 0.41], hb = 17.4; for (const x of [18, -6]) g.with(M4.T(x, 0, hb + 2.9), () => craft(g, 15.2, 4.3, 1.9, gray)); return g; }
  };
  // an open landing craft with its ramp up. The length and width of the small ones and the big ones are rounded; the shape is simple
  function craft(g, L, B, H, c){ const d = c.map(v => v * 0.55), t = 0.22; g.box(0, -0.6, 0, L, 0.9, B, d); for (const e of [-1, 1]) g.box(0, 0.2, e * (B / 2 - t / 2), L, H, t, c); g.box(-L / 2 + 1.6, 0.2, 0, 3, H * 0.95, B - t, c); g.box(-L / 2 + 2.2, H * 0.9 + 0.2, -B * 0.22, 1.4, 1.1, 1.2, c, {top:d}); g.with(M4.mul(M4.T(L / 2, 0.1, 0), M4.Rz(-0.18)), () => g.box(0, 0, 0, 0.2, H + 0.3, B - 0.1, c)); }
  const coast = k => M.geo[k] || (M.geo[k] = meshFromGeo(COAST[k]()));

  // ---------- the scenes ----------
  // fogD is thinner than the game's own gray sky, or the shore could not be seen; drawn for the picture, not from a weather report
  const SKIES = {txGray:{...LIGHTS.overcast, sun:[0.75, 0.42, 0.3], fogD:0.00016, cloud:0.92, expo:1.05}, txEve:{...LIGHTS.dusk, sun:[-0.75, 0.3, 0.5], col:[1, 0.74, 0.52], sky:[0.36, 0.42, 0.58], ground:[0.34, 0.33, 0.33], fog:[0.70, 0.62, 0.58], fogD:0.0004, expo:1.25}, txDay:{...LIGHTS.noon, fogD:0.00016}};
  const PORT = -90, all = [0, 1, 2, 3, 4];
  function broadside(){ if (M.stage !== 'ship') return; all.forEach((i, k) => setTimeout(() => { if (M.on && M.stage === 'ship' && M.sc && M.sc.fires) fireTurret(i); }, k * 70)); if (still()) SC.shake = 0; snd('gun', {mm:356, n:10, dist:260, pan:0}); }
  const each = (dt, s, f) => { M.tk += dt; if (M.tk >= s){ M.tk = 0; f(); } };
  // cam: yaw 0 from ahead, 1.57 from starboard, 3.14 from astern. turn: slow drift of the camera, radians a second. crew 0 where nobody should be on deck
  const SCENES = {
    sea:{light:'noon', sea:2, spd:14, cam:[0.42, 0.10, 330, 0, 12, 0], turn:0.006}, seaClose:{light:'noon', sea:2, spd:14, cam:[0.5, 0.10, 190, 20, 14, 0], turn:0.006},
    elevation:{light:'noon', sea:1, spd:10, crew:0, bear:90, elev:0, cam:[1.12, 0.10, 62, 44, 9, 6], tick(dt, t){ const e = clamp((t - 0.8) * 3.2, 0, 15); ST.view.elev = still() ? 15 : e; read('Gun elevation', `${Math.round(clamp((SC.tMeshes[1] ? SC.tMeshes[1].pitch : 0) * 180 / Math.PI, 0, 15))}°`); }}, // NEW label
    evening:{light:'txEve', sea:1, spd:12, cam:[0.75, 0.16, 250, 0, 10, 0], turn:0.005}, dusk:{light:'dusk', sea:1, spd:12, cam:[2.45, 0.09, 300, 0, 12, 0], turn:0.004},
    broadside:{light:'txGray', sea:1, spd:3, crew:0, bear:PORT, elev:6, land:['hoc'], fires:1, cam:[1.28, 0.055, 520, 0, 14, 0], fov:0.42, enter(){ setTimeout(() => M.id === '4.1' && broadside(), 900); }, tick:dt => each(dt, 11, broadside)},
    cliffSmoke:{light:'txGray', sea:1, spd:0, crew:0, land:['hoc'], cam:[1.42, 0.05, 620, 0, 16, -HOC + 150], fov:0.5, tick(dt, t){ if (t < 7) each(dt, 0.42, () => { const x = rnd(-120, 120), s = rnd(30, 170), p = [x, hocLand(x, s)[0] + 1, hocShore(x) - s]; GFX.hit(p, true, 578, 700); GFX.list.push(...Array.from({length:3}, () => ({k:2, p:[p[0] + rnd(-9, 9), p[1] + rnd(2, 9), p[2]], v:[rnd(-2, 2), rnd(3, 8), rnd(-2, 2)], drag:0.5, wind:0.12, s:9, s1:rnd(28, 48), life:rnd(16, 30), age:0, sd:Math.random(), ax:[0.33, 0.30, 0.26], b:0.55}))); snd('hit', {kg:578, pen:true, dist:2600, pan:x / 160}); }); }},
    cliffBoats:{light:'txGray', sea:1, spd:0, crew:0, land:['hoc', 'boats'], cam:[1.3, 0.055, 560, 20, 14, -HOC + 170], fov:0.42, enter:() => smokeLeft()},
    pits:{light:'txGray', sea:1, spd:0, crew:0, land:['hoc'], cam:[1.1, 0.42, 104, 4, 27, -HOC + 130], fov:0.75, turn:0.008},
    omaha:{light:'txDay', sea:1, spd:0, crew:0, bear:PORT, elev:1, land:['omaha'], fires:1, cam:[1.8, 0.075, 430, -10, 14, 0], fov:0.5, enter(){ setTimeout(() => M.id === '4.5' && broadside(), 1400); }, tick:dt => each(dt, 14, broadside)},
    alongside:{light:'txEve', sea:0, spd:0, land:['alongside'], cam:[1.05, 0.2, 86, 8, 5, 10], turn:0.004},
    list:{light:'noon', sea:0, spd:0, crew:0, bear:PORT, elev:15, cam:[Math.PI, 0.035, 150, -30, 14, 0], tick(dt, t){ const e = still() ? 2 : clamp((t - 1) / 7, 0, 1) * 2; SC.heel = e * Math.PI / 180; read('List to starboard', `${e.toFixed(1)}°`); if (t > 1 && t < 8) each(dt, 2.2, () => snd('splash', {kg:300, dist:300, pan:0.3})); }}, // NEW label
    away:{light:'overcast', sea:1, spd:14, cam:[2.85, 0.045, 560, 0, 16, 0]},
    tower:{light:'noon', sea:0, spd:8, crew:0, cam:[0.95, 0.13, 46, 29, 18, 0], turn:0.004}, windows:{light:'overcast', sea:0, spd:0, crew:0, quiet:1, cam:[0.42, 0.03, 19, 30, 21.2, 0], fov:0.6},
    // stage sets with several ships
    arkansas:{at:'USS Arkansas', cam:[2.3, 0.10, 260], enter:() => shoot('USS Arkansas', 1500), tick:dt => each(dt, 13, () => shoot('USS Arkansas', 0))},
    command:{at:'USS Texas', cam:[2.75, 0.13, 215]},
    between:{at:'USS Arkansas', to:'USS Texas', cam:[0.10, 0.09, 175], enter:() => setTimeout(() => M.id === '8.1' && burst(), 1500), tick:dt => each(dt, 7, burst)},
    smoke:{at:'USS O\'Brien', cam:[2.5, 0.10, 330], smoke:1}
  };
  // what still hangs over the cliff after the shelling
  function smokeLeft(){ for (let i = 0; i < 26; i++) GFX.list.push({k:2, p:[rnd(-130, 130), rnd(32, 58), -HOC + rnd(-90, 120)], v:[rnd(-1, 1), rnd(0, 1.5), 0], drag:0.3, wind:0.05, s:rnd(14, 24), s1:rnd(34, 55), life:rnd(30, 60), age:rnd(0, 6), sd:Math.random(), ax:[0.36, 0.34, 0.31], b:0.3}); }
  const read = (l, v) => { const e = $('#txRead'), h = `${l} <b>${v}</b>`; e.hidden = false; if (M.rd !== h){ M.rd = h; e.innerHTML = h; } };

  // ---------- setting a stage ----------
  function shipStage(){
    if (M.stage === 'ship') return; if (BT.active){ giveBack(); BAT.leaveBattle(); } document.body.classList.remove('txfight'); clearTimeout(SC.rebuildTimer);
    M.tex ||= TEMPLATES.find(t => t.id === 'texas').make('1944'); ST.d = clone(M.tex); Object.assign(ST.view, {underway:true, yard:false, armor:false, ghost:false, see:false, cut:false}); SC.parts = []; GFX.clear(); rebuild(); M.stage = 'ship';
  }
  function setShip(k){
    const q = SCENES[k]; shipStage(); GFX.clear(); SC.parts = []; SC.recoil = []; SC.heel = 0; SC.lay = SC.pendingFire = null; Object.assign(ST.view, {light:q.light, sea:q.sea, bearing:q.bear || 0, elev:q.elev || 0, crew:q.crew === 0 ? 0 : M.own.view.crew}); ST.stats.speed = q.spd;
    SC.scene = q.land ? q.land.map(coast) : null; SC.tMeshes.forEach(m => { m.yaw = q.bear ? -q.bear * Math.PI / 180 : m.t.baseYaw; m.pitch = (q.elev || 0) * Math.PI / 180; });
    const [yaw, pitch, dist, tx, ty, tz] = q.cam; Object.assign(CAM, {yaw, pitch, dist, tx, ty, tz, goal:null, push:0, fov:q.fov || 0.8}); M.lift = innerHeight < 520 ? 0.3 : 0.26;
    if (q.quiet) hush(); else { snd('sea', 0.22 + 0.19 * q.sea, 0.4); snd('engine', q.spd / 21, q.spd ? 0.7 : 0, true); }
  }
  // the Cherbourg battle, with everyone's guns held
  function stageSet(k){
    const q = SCENES[k], key = q.smoke ? 'smoke' : 'calm';
    if (M.stage !== 'set' || M.dio !== key || !BT.S){ giveBack(); if (!BT.active) BAT.enterBattle(); BAT.startBattle(BAT.scenarioSpec('cherbourg', 'A'), Object.assign({preset:'standard'}, BAT.LEVELS.standard), 11); const S = BT.S; S.fort.fort.open = 1e9; S.ships.forEach(u => { u.fcm.hold = true; });
      for (let i = 0; i < (q.smoke ? 420 : 150); i++){ if (q.smoke) S.ships.forEach(u => { u.hurtT = S.t; }); BAT.simStep(S); } S.fx.length = 0; S.log.length = 0; BT.aarDone = true; M.stage = 'set'; M.dio = key; }
    document.body.classList.remove('txfight'); GFX.clear(); BT.paused = false; BT.speed = 1; BT.labels = false; BT.cam = 'follow'; hold(q.at); aim(q.to ? facing(q.at, q.to) + q.cam[0] : null, q);
  }
  const shipBy = n => BT.S.ships.find(u => u.name === n), hold = n => { const u = shipBy(n); if (u) BT.sel = u.id; };
  // camera angle from which one ship stands behind another, in the battle's own axes
  const facing = (a, b) => { const p = shipBy(a), q = shipBy(b); return Math.atan2(q.y - p.y, -(q.x - p.x)); };
  function aim(yaw, q){ const u = BT.S.ships[BT.sel], h = (u.hdg - 90) * Math.PI / 180; Object.assign(CAM, {yaw:yaw ?? h + q.cam[0], pitch:q.cam[1], dist:q.cam[2], goal:null, push:0, fov:M.own.cam.fov}); BT.camH = null; }
  function shoot(n, wait){ setTimeout(() => { if (!M.on || M.stage !== 'set' || !BT.S || !M.sc || M.sc !== SCENES.arkansas) return; const u = shipBy(n); u.turrets.forEach((t, i) => BT.S.fx.push({k:'fire', id:u.id, t:i})); }, wait); }
  function burst(){ if (!M.on || M.stage !== 'set' || !BT.S) return; const a = shipBy('USS Arkansas'), b = shipBy('USS Texas'), k = rnd(0.4, 0.55); BT.S.fx.push({k:'splash', x:a.x + (b.x - a.x) * k + rnd(-40, 40), y:a.y + (b.y - a.y) * k + rnd(-40, 40), kg:900, main:true}); }
  // the sea after the player's battle: her own ships as they are, or a set if the page was closed in between
  function afterStage(){
    if (M.stage === 'after' && BT.S === M.S && M.S) return; if (!(M.stage === 'fight' && M.S && BT.S === M.S)){ stageSet('command'); return; }
    M.stage = 'after'; document.body.classList.remove('txfight'); if (document.pointerLockElement) document.exitPointerLock(); if (BT.plotBig) BAT.hxDo('map'); BT.look.gl = false; BT.cam = 'follow'; BT.labels = false; BT.paused = false;
    const up = M.S.ships.filter(u => u.side === M.S.player && !u.sunk && !u.gone && !u.sinking), big = up.filter(u => /Texas|Arkansas/.test(u.name)), a = big.find(u => u.name === 'USS Texas') || big[0] || up[0] || M.S.ships[0], b = big.find(u => u !== a); BT.sel = a.id; aim(b ? facing(a.name, b.name) + 0.35 : null, {cam:[2.4, 0.11, 330]});
  }

  // ---------- the battle ----------
  function fight(){
    giveBack(); hush(); $('#txChart').hidden = $('#txRead').hidden = true; if (!BT.active) BAT.enterBattle(); BT.labels = M.own.labels ?? true; M.id = 'battle'; M.sc = null; M.over = 0; M.res = null; M.stage = 'fight'; document.body.classList.add('txfight'); tag(true); P.at = '5.4'; save();
    BAT.startBattle(BAT.scenarioSpec('cherbourg', 'A'), Object.assign({preset:P.level}, BAT.LEVELS[P.level]), (Math.random() * 4294967296) >>> 0); BT.aarDone = true; M.S = BT.S; // the ordinary report stays away: the ending cards take its place
    const tx = shipBy('USS Texas'); if (tx) BT.sel = tx.id; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }

  // ---------- charts ----------
  // Coastline: Natural Earth (public domain), thinned. Her way round is drawn simply; no source for the exact track was read.
  const LAND = 'M782 -30L782 750L313 750L312 748L312 750L298 750L293 742L287 737L285 739L283 737L275 736L277 733L298 729L302 729L303 726L301 720L297 717L290 716L286 722L286 714L281 713L281 711L285 711L286 706L287 706L287 710L288 710L309 710L306 708L300 708L304 704L292 706L296 701L302 697L283 705L278 704L277 706L273 705L272 696L274 692L272 691L276 683L281 682L285 683L283 680L287 680L285 677L295 676L294 674L299 672L302 674L301 676L308 675L307 674L309 671L316 671L317 669L322 667L323 674L327 672L326 674L329 677L329 671L330 673L332 667L346 672L346 667L349 666L346 661L350 656L357 659L366 655L367 653L369 654L368 661L373 654L376 653L377 657L374 664L378 658L381 657L381 659L379 661L386 663L385 667L392 674L393 680L399 684L398 687L401 689L402 686L405 686L408 681L415 676L413 675L420 675L424 670L426 673L423 677L424 678L428 675L430 682L431 678L433 682L433 679L436 679L434 676L440 675L443 681L444 689L447 687L444 681L446 682L442 676L447 670L453 669L452 676L456 678L465 678L469 676L483 676L481 673L478 674L471 665L470 658L468 655L471 646L470 644L471 637L474 637L471 636L469 639L468 637L467 630L470 626L469 626L467 618L471 617L467 616L466 618L461 607L463 607L462 604L461 606L457 603L457 602L455 602L455 595L450 587L453 584L453 578L451 574L447 572L447 568L453 568L455 571L467 574L467 575L473 574L480 569L489 570L491 578L486 582L486 584L494 598L494 604L496 604L497 605L500 600L508 601L516 604L541 606L553 612L567 607L576 598L592 595L597 591L592 594L587 594L575 592L571 589L578 570L603 554L613 553L642 542L656 528L660 518L669 521L668 519L669 518L666 518L661 512L662 505L663 502L666 503L662 500L664 487L666 485L664 482L663 472L665 461L664 453L668 451L673 446L685 440L718 433L759 407L782 399L782 390L779 385L782 383L782 -30zM191 191L189 194L187 193L185 194L189 196L189 200L194 202L193 203L190 201L184 205L187 209L191 211L191 219L195 229L194 239L197 244L189 258L188 265L184 273L184 285L175 299L174 306L168 304L168 302L166 303L172 311L174 308L173 310L177 316L174 322L172 321L173 319L171 321L168 321L168 319L161 322L153 318L147 319L150 314L145 316L146 322L140 327L139 327L141 323L136 311L137 321L138 322L134 326L129 327L131 323L128 323L129 325L127 324L124 327L109 327L101 332L98 330L97 334L102 335L100 337L99 341L92 343L91 346L84 345L83 342L83 346L79 349L80 352L73 354L73 358L59 360L60 356L63 354L61 354L62 351L61 352L56 350L47 352L54 354L53 357L55 357L56 359L54 360L56 360L56 363L53 367L47 371L44 369L45 371L44 372L42 369L39 369L43 371L41 375L41 379L39 375L27 375L31 377L31 382L21 380L16 386L13 384L8 385L5 384L4 387L0 388L-2 391L-4 391L-4 389L-9 393L-11 393L-9 390L-11 390L-8 386L-12 390L-13 385L-15 384L-18 387L-18 373L-16 372L-15 369L-18 368L-18 283L-2 282L9 277L12 278L15 275L28 273L15 271L14 265L16 262L11 265L3 278L-3 279L-6 281L-8 280L-5 276L-14 279L-18 277L-18 260L-10 247L-17 246L-12 239L-6 227L-3 225L2 229L8 228L8 226L4 224L8 223L12 225L10 223L13 222L16 225L15 222L19 218L10 218L15 217L13 215L16 214L11 212L-18 217L-18 108L-11 110L-8 108L-4 110L-3 112L-1 112L-1 118L2 121L4 125L4 119L7 117L9 111L16 111L21 114L32 113L39 120L42 119L36 114L37 112L45 112L39 109L39 108L41 109L42 107L33 106L33 104L45 97L45 92L47 95L61 90L57 88L61 85L63 78L65 79L66 75L56 79L56 76L54 76L46 83L50 79L49 77L48 78L48 76L45 80L43 77L39 79L32 78L31 76L25 74L25 70L35 63L46 64L41 63L41 61L49 64L39 58L44 55L54 57L50 54L51 52L55 52L53 50L51 49L51 51L49 51L46 48L46 45L49 46L51 45L46 40L48 40L53 33L54 37L55 34L54 29L57 24L61 25L65 24L64 28L75 18L76 20L74 23L80 21L80 24L82 23L80 26L82 26L84 24L82 18L86 14L85 20L91 23L92 30L94 25L92 18L91 18L92 23L87 19L87 18L89 14L96 13L98 16L98 20L100 22L103 28L102 31L96 35L101 36L94 45L103 37L107 36L108 33L106 30L107 26L102 18L104 15L103 11L106 12L107 10L110 11L114 9L116 12L120 12L114 6L112 1L123 5L127 11L139 16L139 18L125 26L120 35L132 35L137 26L138 20L143 23L151 22L162 19L166 15L171 17L175 16L182 19L190 18L194 22L193 33L199 35L198 42L203 44L208 53L209 58L215 62L209 56L210 54L212 54L216 61L214 67L207 70L204 73L201 77L203 79L213 72L216 73L223 72L226 74L230 88L232 91L229 104L227 106L223 100L225 94L224 89L219 83L215 82L215 86L220 88L217 89L219 90L220 96L218 102L215 105L223 102L225 107L223 112L218 117L213 115L205 117L203 130L195 136L191 136L190 135L192 134L181 130L190 139L188 142L175 138L174 150L178 153L182 154L181 158L183 160L182 164L182 173L187 179L191 182L192 186L191 191zM450 -30L455 -23L457 -25L459 -22L457 -21L462 -21L466 -19L466 -14L469 -8L470 11L474 20L473 24L475 31L483 43L488 65L494 70L493 71L495 75L492 78L495 79L496 75L498 78L518 84L532 92L539 103L544 115L549 118L552 124L562 129L556 132L553 138L557 150L575 176L575 182L573 184L575 179L570 176L564 177L559 176L550 166L533 169L527 167L522 170L524 171L528 169L534 172L536 171L549 169L555 178L576 192L582 201L588 217L588 225L587 231L576 239L567 251L573 251L582 260L586 260L590 263L596 247L598 244L609 241L626 245L629 244L626 243L645 247L652 251L668 262L671 267L674 277L675 291L667 313L667 320L664 332L657 334L649 346L644 341L638 337L640 340L645 342L645 344L637 343L632 345L645 345L640 352L644 354L646 352L645 356L638 361L632 362L627 356L626 359L621 362L620 365L610 368L613 371L624 366L625 372L623 378L625 378L623 381L614 387L606 386L602 389L594 389L593 393L590 395L599 391L609 392L611 395L606 396L601 399L602 401L610 402L610 399L611 398L614 404L627 405L634 403L654 401L656 402L655 406L651 407L653 422L650 427L639 432L633 433L630 436L626 442L627 448L613 447L605 454L589 458L583 465L550 457L542 460L531 460L521 463L520 462L518 467L510 462L513 459L511 457L509 458L509 456L504 456L501 462L500 462L498 461L501 456L495 456L497 458L497 461L496 462L476 448L485 457L485 460L473 464L470 468L462 466L457 468L452 467L447 471L446 469L442 468L441 466L438 470L441 469L443 472L446 472L447 476L446 480L438 480L434 478L419 475L415 479L417 484L415 487L414 481L401 471L390 467L366 473L363 476L359 478L356 477L353 472L355 479L351 488L352 494L349 494L348 497L349 499L352 500L349 505L347 504L343 509L342 517L333 519L323 508L317 510L313 505L314 503L310 502L308 498L310 494L308 494L306 496L306 500L302 500L308 502L306 503L309 504L308 508L305 504L299 503L290 507L279 508L278 506L273 508L272 516L268 517L262 520L258 526L257 521L255 520L255 524L256 526L251 530L254 531L255 534L252 539L250 539L247 544L244 541L240 532L229 527L225 529L226 532L223 534L215 535L215 526L227 518L232 521L235 516L239 515L249 505L249 500L256 497L259 485L262 484L263 488L268 489L263 485L264 481L271 480L274 473L285 463L286 459L288 439L299 440L301 439L307 432L304 425L307 425L306 421L311 419L334 415L355 419L358 421L380 418L380 421L382 418L380 408L382 408L383 402L387 401L394 392L401 389L409 374L420 364L419 362L417 365L414 366L399 381L390 385L385 386L383 384L371 395L372 397L370 400L364 402L347 399L341 392L336 391L334 384L330 378L321 379L322 384L319 385L317 383L316 384L313 383L307 386L302 384L302 378L306 375L307 378L315 376L316 372L314 374L308 371L301 372L297 367L301 367L298 366L298 361L296 364L293 363L294 365L292 366L280 367L278 368L276 375L267 376L262 380L257 378L255 374L251 372L268 369L266 364L269 360L263 362L264 363L265 367L259 369L249 368L247 371L247 369L243 367L251 363L252 357L250 354L245 352L239 354L241 348L251 344L254 337L261 339L264 338L264 337L268 338L269 335L272 334L276 329L279 330L279 327L281 326L289 326L297 319L301 318L312 307L314 301L317 287L319 288L323 285L317 286L313 280L314 275L321 267L317 268L311 260L313 257L312 251L316 248L315 247L294 251L291 255L290 260L288 261L283 258L273 261L275 257L283 247L288 246L298 237L299 229L300 230L309 218L330 211L328 206L334 208L338 211L345 211L359 205L364 206L376 217L377 212L370 201L378 196L381 198L386 209L389 211L397 209L397 207L400 205L396 206L394 208L386 205L375 184L380 175L388 166L383 166L379 163L378 149L381 147L389 145L391 143L390 142L392 138L388 140L387 136L394 128L391 121L393 119L394 115L385 125L382 124L381 119L379 118L378 124L373 130L373 134L367 129L366 123L368 122L369 114L367 118L367 120L363 121L357 112L356 105L343 89L350 68L355 64L358 52L360 50L363 51L366 50L362 48L365 46L369 45L374 47L380 45L376 45L380 42L351 41L349 42L347 40L346 52L338 52L336 54L331 54L331 51L329 56L330 58L319 63L317 62L316 57L315 59L315 62L313 63L307 57L308 53L303 56L298 53L295 49L294 53L295 57L298 58L299 61L299 70L297 72L289 70L283 63L272 57L271 54L267 53L261 59L267 71L267 77L262 75L261 67L259 66L258 63L249 52L248 41L252 37L256 48L259 48L256 37L258 26L267 17L269 7L273 3L274 -1L280 -5L281 -12L278 -14L279 -16L278 -21L270 -24L270 -25L264 -30L231 -30L228 -24L230 -18L229 -17L227 -8L223 -3L227 3L226 4L221 9L212 10L210 9L209 2L215 -5L214 -18L217 -24L217 -27L220 -30zM623 399L624 402L623 404L615 403L612 399L614 395L623 399zM438 614L442 616L442 623L435 619L433 622L429 622L428 614L438 614zM500 469L501 472L495 475L494 480L488 482L474 473L470 474L474 469L479 467L480 468L485 463L500 469zM282 134L277 131L272 134L275 128L276 118L282 114L287 103L297 98L298 108L301 111L296 118L296 120L284 131L282 134zM254 -11L253 -10L254 -6L248 -3L242 -5L237 -8L237 -15L234 -21L237 -29L247 -30L250 -25L250 -19L253 -17L251 -12L254 -11zM195 -30L193 -26L189 -23L184 -23L183 -20L179 -18L177 -21L177 -23L182 -26L180 -30L171 -30L167 -27L166 -30zM256 692L256 694L253 695L250 694L253 692L256 692zM507 459L509 462L504 461L506 457L508 458L507 459zM285 213L286 215L284 216L278 209L281 208L285 213zM41 39L44 42L39 42L40 38L41 39zM182 9L186 10L185 14L186 12L184 11L180 10L182 9zM408 591L411 589L412 589L410 596L402 597L403 594L408 591zM314 209L317 210L314 215L308 218L303 224L295 227L296 222L293 224L290 222L289 219L285 212L285 201L294 197L300 198L303 200L308 210L314 209z';
  const CHARTS = {
    passage:() => `<svg viewBox="-90 -40 900 1010" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Chart: from Belfast down the Irish Sea, round the end of Cornwall and up the Channel to Normandy"><path d="${LAND}" fill="#22598c" stroke="#dcebf8" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M206 82 232 100 240 190 218 290 178 380 150 470 164 556 250 588 350 556 440 548 500 574 509 594" fill="none" stroke="#f0c27a" stroke-width="5" stroke-dasharray="13 9" stroke-linejoin="round"/><circle cx="201" cy="80" r="8" fill="#f0c27a"/><circle cx="511" cy="598" r="8" fill="#f0c27a"/>
      <g style="font-size:28px">${[[186, 74, 'Belfast', 'end'], [528, 652, 'Normandy', 'start'], [70, 250, 'Ireland', 'middle'], [470, 330, 'England', 'middle'], [330, 716, 'France', 'middle']].map(([x, y, t, a]) => `<text x="${x}" y="${y}" text-anchor="${a}" style="font-size:28px">${t}</text>`).join('')}</g><text x="-60" y="22" style="font-size:20px">Route simplified</text></svg>`,
    port:() => cher([-24000, -15500, 14000, 15500], `<g fill="none" stroke="#f0c27a" stroke-width="520">${[[-3600, -4300, -8300, -4300], [-11690, -12200, -11690, -7600], [-20000, -5200, -15000, -4600]].map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; return `<path d="M${a} ${-b}L${c} ${-d}M${c - u * 1500 - v * 900} ${-(d - v * 1500 + u * 900)}L${c} ${-d}L${c - u * 1500 + v * 900} ${-(d - v * 1500 - u * 900)}"/>`; }).join('')}</g>
      ${dot(-11690, -4280)}${lab(-11690, -2450, 'Cherbourg', 'middle')}${lab(-2900, -4700, 'U.S. Army', 'start')}${ship(1500, 11500)}${lab(2900, 11050, 'Texas and other ships', 'start')}`, 'Chart: Cherbourg on the north coast, with the Army closing in from the east, south and west'),
    reach:() => cher([-32000, -9000, 32000, 28500], `<circle r="26600" fill="rgba(255,150,120,.10)" stroke="#ff9d80" stroke-width="260"/><circle r="21000" fill="rgba(240,194,122,.10)" stroke="#f0c27a" stroke-width="260" stroke-dasharray="900 600"/>${dot(0, 0)}${lab(0, -2900, 'Battery Hamburg', 'middle')}${dot(-11690, -4280)}${lab(-12600, -5300, 'Cherbourg', 'end')}${lab(0, 23100, 'Its guns reach this far', 'middle')}${lab(0, 17600, 'Texas must be inside this line to hit it', 'middle')}${ship(10964, 11200)}`, 'Chart: two circles around Battery Hamburg. Its guns reach 26.6 km. Texas must come within 21 km') // NEW labels
  };
  const dot = (x, y) => `<circle cx="${x}" cy="${-y}" r="430" fill="#fff"/>`, lab = (x, y, t, a) => `<text x="${x}" y="${-y}" text-anchor="${a}" style="font-size:1500px">${t}</text>`, ship = (x, y) => `<path transform="translate(${x} ${-y})" d="M-1100 0C-600-330 500-330 1100 0 500 330-600 330-1100 0z" fill="#fff"/>`;
  function cher([x0, y0, x1, y1], h, t){ const L = BAT.MAPS.cherbourg.line; let d = ''; for (let i = 0; i < L.length; i += 2) d += `${i ? 'L' : 'M'}${L[i]} ${-L[i + 1]}`; return `<svg viewBox="${x0} ${-y1} ${x1 - x0} ${(y1 - y0) * 1.42}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="${t}"><path d="${d}L13319 60000L-28488 60000z" fill="#22598c" stroke="#dcebf8" stroke-width="150" stroke-linejoin="round"/>${h}<text x="${x0 + 600}" y="${-y0 - 300}" style="font-size:1000px">Map: © OpenStreetMap contributors, GSHHG</text></svg>`; }

  // ---------- showing a card ----------
  const tag = yours => { const e = $('#txTag'); e.textContent = yours ? 'Your battle' : 'History'; e.classList.toggle('yours', !!yours); };
  const btn = (x, t, c = '', a = '') => `<button class="btn ${c}" data-x="${x}" ${a}>${t}</button>`;
  function picture(c){
    const k = c.pic, ch = $('#txChart'), q = SCENES[k]; M.t = M.tk = 0; M.rd = ''; $('#txRead').hidden = true; M.sc = null;
    if (CHARTS[k]){ if (M.stage !== 'ship') hush(); else { snd('engine', 0, 0); snd('sea', 0.2, 0.2); } ch.innerHTML = CHARTS[k](); ch.hidden = false; return; } ch.hidden = true; ch.innerHTML = '';
    if (k === 'after') afterStage(); else if (q.at) stageSet(k); else setShip(k); if (q){ M.sc = q; if (q.enter) q.enter(); }
  }
  function show(id){
    const c = cardOf(id); if (!c || !M.on) return; const same = M.id && cardOf(M.id) && cardOf(M.id).pic === c.pic && M.id !== 'tour', veil = $('#txVeil'); M.id = id; P.at = id; save(); tag(c.yours);
    const L = cards(), i = L.indexOf(c), last = i === L.length - 1, body = $('#txBody'), f = $('#txCard footer');
    if (!same){ veil.classList.add('on'); try { picture(c); } catch(e){ console.error(e); } setTimeout(() => veil.classList.remove('on'), 120); }
    let h = c.part ? `<small>${c.part}</small>` : '', q = '';
    if (c.kind === 'ending') h += endingText(P.res).map(t => `<p>${t}</p>`).join(''); else if (c.kind === 'table') h += tableHTML(P.res); else h += `<p>${c.text}</p>`;
    if (c.kind === 'command'){ const sc = BAT.SCENARIOS.find(s => s.id === 'cherbourg'); h += `<div id="txLv" role="group" aria-label="Level"><span>Level</span>${LEVELS.map(v => btn('lv', BAT.LEVELS[v].label, '', `data-v="${v}" aria-pressed="${P.level === v}"`)).join('')}</div><div class="n" id="txMore" hidden><p>${esc(sc.omitted)}</p></div>`; q = btn('more', 'What is left out', '', 'aria-expanded="false" aria-controls="txMore"'); } // NEW: Level, What is left out
    else if (c.more){ h += `<div class="n" id="txMore" hidden><p>${c.more}</p></div>`; q = btn('more', '?', 'q', 'aria-expanded="false" aria-controls="txMore" aria-label="More about this"'); }
    if (c.photo) h += `<p class="n">Drawn after a Navy photo taken from Arkansas. <a href="https://ibiblio.org/hyperwar/OnlineLibrary/photos/images/g240000/g244210c.htm" target="_blank" rel="noopener">See the photo</a></p>`; // NEW
    body.innerHTML = h; body.scrollTop = 0;
    const noBack = i === 0 || c.kind === 'ending' || c.nine, back = noBack ? '' : btn('back', 'Back');
    f.innerHTML = back + q + '<i></i>' + (c.kind === 'tour' ? btn('next', 'Skip') + btn('tour', 'Look her over', 'pri') : c.kind === 'command' ? btn('fight', 'Take command', 'pri') : c.kind === 'ending' && !P.res.won ? btn('fight', 'Try again') + btn('next', 'See how the day really went', 'pri') : last ? btn('end', 'Back to the chapters', 'pri') : btn('next', 'Next', 'pri'));
    // part 9: no button for the first few seconds
    const go = f.querySelector('.pri'); if (c.nine){ go.style.visibility = 'hidden'; setTimeout(() => { if (M.id === id){ go.style.visibility = ''; go.focus({preventScroll:true}); } }, 4000); body.focus({preventScroll:true}); } else go.focus({preventScroll:true});
    if (last){ P.done = true; save(); }
  }
  const step = d => { const L = cards(), i = L.findIndex(c => c.id === M.id) + d; if (L[i]) show(L[i].id); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'txOut') return leave(); const x = b.dataset.x;
    if (x === 'next') step(1); else if (x === 'back') step(-1); else if (x === 'fight') fight(); else if (x === 'end'){ P.at = ''; save(); leave(); }
    else if (x === 'more' || x === 'hits'){ const n = x === 'more' ? $('#txMore') : $('#txCard .txqn'); n.hidden = !n.hidden; b.setAttribute('aria-expanded', !n.hidden); if (!n.hidden) n.scrollIntoView({block:'nearest'}); }
    else if (x === 'lv'){ P.level = b.dataset.v; save(); document.querySelectorAll('#txLv [data-x]').forEach(q => q.setAttribute('aria-pressed', q === b)); }
    else if (x === 'tour'){ M.id = 'tour'; M.sc = null; hush(); TOUR.open({before:true}); if (!TOUR.on) show('3.2'); } });
  // while a card is up, no key reaches the designer or the battle behind it
  window.addEventListener('keydown', e => { if (!M.on || M.stage === 'fight' && document.body.classList.contains('txfight') || M.id === 'tour' || document.querySelector('dialog[open]')) return;
    if (!['Tab', 'Enter', ' '].includes(e.key) || e.key !== 'Tab' && !e.target.closest('#tx')) if (!e.ctrlKey && !e.metaKey && !e.altKey && !/^(F\d+|PageUp|PageDown|ArrowUp|ArrowDown)$/.test(e.key)) e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    const q = s => $(`#txCard [data-x=${s}]`); if (e.key === 'ArrowRight' && q('next') && q('next').style.visibility !== 'hidden') q('next').click(); else if (e.key === 'ArrowLeft' && q('back')) q('back').click(); }, true);

  // ---------- once a frame ----------
  function tick(ts){
    if (!M.on) return; requestAnimationFrame(tick); const dt = clamp((ts - M.clk) / 1000, 0, 0.1); M.clk = ts; const veil = $('#txVeil');
    if (M.id === 'battle'){ if (BT.S === M.S && M.S && M.S.over){ if (!M.res){ M.res = P.res = BAT.dayCount(M.S); P.at = '6.1'; save(); } if ((M.over += dt) > 2.5) show('6.1'); } return; }
    const q = M.sc; if (!q || veil.classList.contains('on')) return; M.t += dt; if (q.turn && !still()) CAM.yaw += q.turn * dt; if (q.tick) q.tick(dt, M.t);
  }
  return {get on(){ return M.on; }, get lift(){ return M.lift; }, state:M, progress:P, cards, show, start, leave, list, endingText, tableHTML, dayCount:BAT.dayCount};
};
