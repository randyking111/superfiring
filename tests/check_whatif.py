"""Play the "what if" battle of 25 April 1918 through its own buttons on computer and phone sizes: label, cards, menu, a win, a loss, the report.

  python3 tests/check_whatif.py            the play-through
  python3 tests/check_whatif.py --trial    fight it 200 times a row as well, with and without orders from a player (about seven minutes)
  python3 tests/check_whatif.py --shots DIR  save pictures

Run it after a change to the scenario, its ships, the setup screen, the battle menu or the report. CHROME=path uses another browser.
"""
import multiprocessing as mp, os, pathlib, sys
from playwright.sync_api import sync_playwright
G = (pathlib.Path(__file__).resolve().parent.parent / 'game' / 'index.html').as_uri()
SHOTS = pathlib.Path(sys.argv[sys.argv.index('--shots') + 1]) if '--shots' in sys.argv else None
AFTER = ['What really happened', 'E42', 'interned']

def page(p, W=1440, H=900, touch=False):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch).new_page(); g.set_default_timeout(600000); g.er = []
    g.on('pageerror', lambda e: g.er.append(str(e))); g.goto(G); g.wait_for_function('!!(window.__bsd&&window.__bsd.makeBattle)'); g.wait_for_timeout(1000); return b, g

def play(p, name, W, H, touch):
    b, g = page(p, W, H, touch); ev = g.evaluate; bad = []
    def ok(n, v): print('ok  ' if v else 'FAIL', n); (v or bad.append(name + ': ' + n))
    def shot(n): SHOTS and g.screenshot(path=str(SHOTS / f'{name}-{n}.jpg'), type='jpeg', quality=82)
    seen = lambda q: ev("q=>[...document.querySelectorAll(q)].some(e=>{const r=e.getBoundingClientRect();return r.width>20&&r.height>10&&/never happened/.test(e.textContent)&&(e.checkVisibility?e.checkVisibility():true)})", q)
    fits = lambda: ev("()=>document.documentElement.scrollWidth<=innerWidth")
    report = lambda: ev("()=>document.querySelector('#bbody').innerText")
    ev("()=>{try{__bsd.homeLeave()}catch(e){} localStorage['bsd.hudHint3']='1'; __bsd.setQuality('low'); __bsd.enterBattle()}"); g.wait_for_timeout(500)
    # setup screen
    ev("()=>{const m=document.querySelector('[data-bmode=scenario]');m.click();document.querySelector('[data-bscen=april1918]').click();document.querySelector('[data-bscen=april1918]').scrollIntoView({block:'end'})}"); g.wait_for_timeout(400)
    ok('label on the setup screen', seen('.card.cur .bfic')); ok('only the American side can be played', ev("()=>document.querySelectorAll('[data-bscen=april1918]').length===1")); shot('setup')
    # opening cards
    g.click('#bStart'); g.wait_for_selector('#bStory[open]'); texts = []
    for i in range(9):
        texts.append(g.inner_text('#bStory p')); ok(f'label on card {i + 1}', seen('#bStory .bfic')); ok(f'card {i + 1} fits', ev("()=>{const d=document.querySelector('#bStory');return d.scrollHeight<=d.clientHeight+1&&d.getBoundingClientRect().bottom<=innerHeight}"))
        if i == 2: shot('card'); ok('nothing starts before the last card', ev('()=>!__bsd.BT.S')); g.click('#bStory [data-s=back]'); g.click('#bStory [data-s=next]')
        g.click('#bStory [data-s=next]')
        if not g.query_selector('#bStory[open]'): break
    ok('four cards', len(texts) == 4); ok('the third says where history stops', 'made up' in texts[2]); g.wait_for_timeout(1500)
    ok('the player starts in Texas', ev("()=>__bsd.BT.S.ships[__bsd.BT.sel].name==='USS Texas'")); ok('New York is herself', ev("()=>__bsd.BT.S.ships.some(u=>u.name==='USS New York'&&u.d.meta.template==='newyork')"))
    # menu and goal
    ev("()=>{__bsd.BT.paused=true;__bsd.hxDo('menu')}"); g.wait_for_timeout(700); ok('label in the menu', seen('.bw[data-w=menu] .bfic')); shot('menu'); ev("()=>__bsd.hxDo('menu')"); g.wait_for_timeout(700)
    ok('goal on the panel', 'Moltke' in ev("()=>(document.querySelector('.hxgoal')||{}).innerText||''")); shot('battle')
    # a win: she is slowed below the mark
    ev("()=>{const B=__bsd,S=B.BT.S;for(let i=0;i<400;i++)B.simStep(S);S.ships.find(u=>u.name==='SMS Moltke').dmg.engine=0.2;while(!S.met||S.t<S.met.t+17)B.simStep(S);B.BT.speed=10;B.BT.paused=false}"); g.wait_for_function("()=>__bsd.BT.ui==='aar'"); g.wait_for_timeout(500)
    t = report(); ok('won when she is stopped', 'Goal reached' in t and 'hardly move' in t); ok('label on the report', seen('#bbody .bfic')); ok('three true cards after a win', all(x in t for x in AFTER)); ok('no sideways scroll', fits()); shot('won')
    ok('the call for the result says so too', ev("()=>{const s=__bsd.stopScore(__bsd.BT.S);return s.won&&s.how==='stopped'}"))
    # a loss: a fresh battle, opened by a call, runs out of time
    ev("()=>__bsd.openScenario('april1918',{cards:false,level:'simple',seed:3,then:S=>{window.__then=S.sc.id}})"); g.wait_for_timeout(1200); ok('opens by a call', ev("()=>window.__then==='april1918'&&__bsd.BT.ui==='run'"))
    ev("()=>{const B=__bsd,S=B.BT.S;S.ships.forEach(u=>{u.fcm.hold=true});while(S.t<S.end-5)B.simStep(S);B.BT.speed=10;B.BT.paused=false}"); g.wait_for_function("()=>__bsd.BT.ui==='aar'"); g.wait_for_timeout(500)
    t = report(); ok('lost when the hour is up', 'Goal missed' in t and 'hour is up' in t); ok('three true cards after a loss', all(x in t for x in AFTER)); shot('lost')
    # ended by the player; and another battle shows none of this
    ev("()=>__bsd.openScenario('april1918',{cards:false,seed:4})"); g.wait_for_timeout(1000); ev("()=>document.querySelector('#bEnd').click()"); g.wait_for_function("()=>__bsd.BT.ui==='aar'"); ok('three true cards when the player ends it', all(x in report() for x in AFTER))
    ev("()=>__bsd.openScenario('denmark',{seed:4})"); g.wait_for_timeout(1500); ok('no label on a real battle', ev("()=>!document.querySelector('#bbody .bfic')&&!document.querySelector('.hxgoal')&&!document.querySelector('#bStory[open]')"))
    ok('no page errors ' + str(g.er[:3]), not g.er); b.close(); return bad

# Captains steer both sides. A player who gives orders is imitated: both: New York too fires at Moltke; r: closes to that many meters and stays there; alone: Texas closes by herself
PLANS = {'no orders': {}, 'both fire at Moltke': {'both': 1}, 'both fire, close to 10 km': {'both': 1, 'r': 10000}, 'both fire, close to 7 km': {'both': 1, 'r': 7000}, 'Texas alone, to 10 km': {'alone': 1, 'r': 10000}}
TRIAL = r"""([P,lv,from,to])=>{const B=__bsd,o={n:0,won:0,sunk:0,stopped:0,wreck:0,silent:0,tx:0,ny:0,both:0,min:0,bad:0};B.SC.manual=true;const deg=(a,b)=>(Math.atan2(b.x-a.x,b.y-a.y)*180/Math.PI+360)%360,n180=v=>((v%360)+540)%360-180,al=u=>!u.sunk&&!u.gone&&!u.sinking;
for(let k=from;k<to;k++){const S=B.makeBattle(B.scenarioSpec('april1918','A'),Object.assign({},B.LEVELS[lv],{rules:B.RULES,sight:true}),(1000+k*7919)>>>0),M=S.ships.find(u=>u.name==='SMS Moltke'),own=S.ships.filter(u=>u.side==='A'),tx=own.find(u=>u.name==='USS Texas'),ny=own.find(u=>u.name==='USS New York'),put=(u,q)=>{S.orders.push({tick:S.tick,id:u.id,o:q});B.applyOrder(S,u,q)};
 while(!S.over&&S.tick<20000){if(S.tick===0&&P.both)for(const u of own)put(u,{k:'target',v:M.id});
  if(P.r&&S.tick%40===0){const L=P.alone?tx:own.find(al);if(L&&al(L)&&al(M)){const r=Math.hypot(M.x-L.x,M.y-L.y),b=deg(L,M),sd=n180(M.hdg-b)>=0?1:-1,off=r>P.r+3000?30:r>P.r+600?55:r<P.r-600?115:88,c=Math.round((b+sd*off+360)%360);if(Math.abs(n180(c-L.ordC))>8||L.discretion)put(L,{k:'course',v:c});if(L.ordV<20)put(L,{k:'speed',v:r>P.r-1500?21:14})}}
  B.simStep(S);S.fx=[]}
 const s=B.stopScore(S),lt=s.lost.includes('Texas'),ln=s.lost.includes('New York');o.n++;if(s.won){o.won++;o[s.how]++}o.tx+=lt;o.ny+=ln;o.both+=lt&&ln;o.min+=S.t/60;if(k<from+2&&B.simHash(B.replayBattle(JSON.parse(JSON.stringify(B.replayRecord(S)))))!==B.simHash(S))o.bad++}return o}"""
def trial(jobs):
    with sync_playwright() as p:
        b, g = page(p); r = [g.evaluate(TRIAL, j) for j in jobs]; b.close(); return r + g.er

if __name__ == '__main__':
    bad = []
    with sync_playwright() as p:
        for n, W, H, t in (('computer', 1440, 900, False), ('phone', 844, 390, True)): print('--', n); bad += play(p, n, W, H, t)
    if '--trial' in sys.argv:
        rows = [(n, lv) for lv in ('simple', 'standard', 'full') for n in PLANS]
        with mp.Pool(2) as P: a, b = P.map(trial, [[[PLANS[n], lv, w * 100, w * 100 + 100] for n, lv in rows] for w in (0, 1)])
        if len(a) + len(b) > 2 * len(rows): bad.append('page errors in the trial')
        print(f"{'200 battles a row':38}  won  sunk stopped wreck silent | Texas lost  New York lost  both | minutes")
        for (n, lv), x, y in zip(rows, a, b):
            q = {k: x[k] + y[k] for k in x}; print(f"{lv:9}{n:29} {q['won']:4} {q['sunk']:5} {q['stopped']:7} {q['wreck']:5} {q['silent']:6} | {q['tx']:10} {q['ny']:14} {q['both']:5} | {q['min'] / q['n']:7.0f}")
            if q['bad']: bad.append(f'replay differs: {lv} {n}')
    print('PROBLEMS: ' + ', '.join(bad) if bad else 'OK'); sys.exit(bool(bad))
