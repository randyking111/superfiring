"""Walk "Why did she change?" (game/why.js) for USS Texas.

  python3 tests/check_why.py

Checks the notes and their marks at every date, the sources, that the camera stays still, that a new version needs no code,
that nothing gives away the story of June 1944, and that the open design, view and undo list stay exactly as they were.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOLD = ['christensen', 'cherbourg', '25 june', 'flooded', 'tilt', 'wrecked', 'helmsman']
bad = []
def ok(c, m):
    if not c: bad.append(m)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    for W, H, touch in [(1440, 810, False), (844, 390, True), (390, 744, True)]:
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.set_default_timeout(300000); at = f'{W}x{H}'
        g.on('pageerror', lambda e: bad.append(f'{at} PAGE ERROR {e}'))
        g.goto((ROOT / 'game' / 'index.html').as_uri()); g.wait_for_function('window.__bsd')
        g.evaluate("()=>{__bsd.SC.manual=true;__bsd.setQuality('low');if(document.body.classList.contains('turn'))document.querySelector('#turnNo').click()}")
        load = lambda t, s: g.evaluate("([t,s])=>{const B=__bsd,T=B.TEMPLATES.find(x=>x.id===t);B.ST.d=T.make(s);B.ST.base=JSON.parse(JSON.stringify(B.ST.d));B.ST.undo=[];B.renderAll();B.rebuild();B.step(1,.05)}", [t, s])
        press = lambda s: g.locator(s).tap() if touch else g.locator(s).click()
        state = lambda: g.evaluate("()=>[__bsd.snapshot(),JSON.stringify(__bsd.ST.view),__bsd.ST.undo.length,localStorage.getItem('bsd.current')]")
        cam = lambda: g.evaluate("()=>{const {goal,push,...c}=__bsd.CAM;return JSON.stringify(c)}")
        def settle(i):
            g.wait_for_function("i=>__bsd.WHY.state.shown===i", arg=i); g.evaluate("()=>{const B=__bsd;[B.DF.sx,B.DF.sy]=B.WHY.shift();B.step(2,.05)}"); g.wait_for_timeout(60)
        def look(i, name):
            r = g.evaluate("""()=>{const q=s=>document.querySelector(s),S=__bsd.WHY.state,R=e=>e.getBoundingClientRect(),b=R(q('#why')),y=R(q('#whyBar')),over=(a,z)=>a.left<z.right&&a.right>z.left&&a.top<z.bottom&&a.bottom>z.top,P=[...q('#whyPins').children].map(R),box=q('#why').innerText;
              return {n:S.notes.length,snap:__bsd.ST.d.meta.snap,want:S.stops[S.i].s,in:[b,y].every(k=>k.left>=0&&k.top>=0&&k.right<=innerWidth&&k.bottom<=innerHeight)&&!over(b,y),spots:S.notes.every(n=>n.spot),
                pins:P.every(k=>k.left>=0&&k.top>=0&&k.right<=innerWidth&&!over(k,b)&&!over(k,y)),apart:P.every((k,i)=>P.every((z,j)=>i===j||Math.hypot(k.left-z.left,k.top-z.top)>20)),text:box.toLowerCase(),
                links:S.notes.every((n,k)=>n.auto||n.src.length>0&&n.src.length===q('#why .hk').querySelectorAll('p')[k+(q('#why .lead')?1:0)].querySelectorAll('a').length),hrefs:[...document.querySelectorAll('#why .hk a')].map(a=>a.href).join(' ').toLowerCase()}}""")
            ok(2 <= r['n'] <= 4, f'{at} {name}: {r["n"]} notes'); ok(r['snap'] == r['want'], f'{at} {name}: shows {r["snap"]}'); ok(r['in'], f'{at} {name}: card or slider off the screen or overlapping'); ok(r['spots'], f'{at} {name}: a note without a place')
            ok(r['pins'], f'{at} {name}: a mark is covered or off the screen'); ok(r['apart'], f'{at} {name}: marks cover each other'); ok(r['links'], f'{at} {name}: a source is missing'); ok('wikipedia' not in r['hrefs'], f'{at} {name}: cites Wikipedia')
            ok(not [w for w in TOLD if w in r['text']], f'{at} {name}: gives away {[w for w in TOLD if w in r["text"]]}'); return r
        # every date, from the button
        load('texas', '1927'); was = state(); mine = cam(); ok(g.evaluate("()=>{const r=document.querySelector('.guns').getBoundingClientRect();return [...document.querySelectorAll('.guns .fire')].every(e=>{const k=e.getBoundingClientRect();return !k.width||k.right<=Math.min(innerWidth,r.right)+.5&&e.scrollWidth<=e.clientWidth+1})}"), f'{at}: the row of buttons does not fit'); press('#whyBtn'); settle(2); ok(g.evaluate("()=>__bsd.WHY.state.i") == 2, f'{at}: does not start at the open version')
        if not g.evaluate("()=>__bsd.WHY.state.know"): press('[data-w=know]')
        n = g.evaluate("()=>__bsd.WHY.state.stops.length"); first = None
        for i in range(n):
            press(f'[data-y="{i}"]') if i != 2 or first else None; settle(i); look(i, g.evaluate("()=>__bsd.WHY.state.stops[__bsd.WHY.state.i].s")); k = cam(); first = first or k; ok(k == first, f'{at} stop {i}: the camera moved')
        if not touch:
            ok(g.locator('[data-w=next]').inner_text() == 'Finish', f'{at}: no Finish at the end'); press('[data-w=back]'); settle(n - 2)
            g.locator('#whyAt').focus(); g.keyboard.press('ArrowLeft'); settle(n - 3); g.locator('#whyAt').evaluate("e=>{e.value=0;e.dispatchEvent(new Event('input',{bubbles:true}));e.value=1;e.dispatchEvent(new Event('input',{bubbles:true}))}"); settle(1)
        g.evaluate("()=>document.querySelector('#whyPins [data-n=\"1\"]').click()"); ok(g.locator('#why [data-n="1"]').get_attribute('aria-pressed') == 'true', f'{at}: a mark does not pick its note')
        g.keyboard.press('Control+z'); ok(g.evaluate("()=>__bsd.WHY.on"), f'{at}: undo reached the designer'); press('[data-w=close]'); g.evaluate("()=>__bsd.step(1,.05)")
        ok(state() == was, f'{at}: the design, view or undo list changed'); ok(cam() == mine, f'{at}: camera not put back')
        # asked for by name while another ship is open; hears when it is closed
        load('warspite', '1915'); ok(not g.locator('#whyBtn').is_visible(), f'{at}: button on a ship without notes'); was = state()
        g.evaluate("()=>{window.__done=0;__bsd.WHY.open('texas',{at:'1944',done:()=>window.__done++})}"); settle(3); g.keyboard.press('Escape'); ok(g.evaluate("()=>window.__done") == 1, f'{at}: caller not told'); ok(state() == was, f'{at}: the other ship was not put back')
        # going home meanwhile keeps the player's ship
        g.evaluate("()=>{__bsd.WHY.open('texas');__bsd.homeShow()}"); g.wait_for_timeout(100); ok(g.evaluate("()=>!__bsd.WHY.on&&__bsd.HM.own.d.meta.template") == 'warspite', f'{at}: the home screen lost the open ship')
        g.reload(); g.wait_for_function('window.__bsd'); g.evaluate("()=>{__bsd.SC.manual=true;__bsd.setQuality('low');if(document.body.classList.contains('turn'))document.querySelector('#turnNo').click()}")
        # new versions, no new code: June 1941 (notes are waiting for it) under an id of its own, and one nobody has written about
        g.evaluate("""()=>{const T=__bsd.TEMPLATES.find(x=>x.id==='texas'),m=T.make,mk=(from,f)=>{const d=m(from);f(d);return d},N={
            tx41:()=>mk('1927',d=>{d.year=1941;d.meta.snap='tx41';d.aa.a50=8;Object.assign(d.air,{plane:'os2u'})}),tx35:()=>mk('1927',d=>{d.year=1935;d.meta.snap='tx35';d.aa.a50=8;d.look.camo='us_haze'})};
            T.make=s=>N[s]?N[s]():m(s);T.snaps.push({s:'tx41',label:'Jun 1941 \u00b7 neutrality patrol',src:['txGuns']},{s:'tx35',label:'1935 \u00b7 Pacific',src:['txGuns','phTx35']})}""")
        g.evaluate("()=>__bsd.WHY.open('texas',{at:'tx35'})"); settle(3); press('[data-w=know]'); ok(g.evaluate("()=>__bsd.WHY.state.stops.map(s=>s.s).join()") == '1914,1918,1927,tx35,tx41,1944,1944d,1945', f'{at}: new versions out of order')
        r = look(3, 'a version without notes'); ok('before she had none' in r['text'], f'{at}: changes not worked out'); ok('why:' not in r['text'], f'{at}: a reason nobody wrote')
        press('[data-y="4"]'); settle(4); r = look(4, 'June 1941'); ok('machine guns up high' in r['text'] and 'kingfisher' in r['text'], f'{at}: the notes for 1941 do not show'); g.evaluate("()=>__bsd.WHY.close()")
        # the fade copies a real picture, not a black one
        if not touch:
            g.evaluate("()=>{__bsd.SC.manual=false;__bsd.WHY.open('texas')}"); g.wait_for_timeout(3000); g.evaluate("()=>{const f=document.querySelector('#whyFade');window.__lit=null;new MutationObserver(()=>{if(!f.hidden&&window.__lit===null){const d=f.getContext('2d').getImageData(40,40,1,1).data;window.__lit=d[0]+d[1]+d[2]}}).observe(f,{attributes:true});__bsd.WHY.go(4)}")
            g.wait_for_function('window.__lit!==null'); ok(g.evaluate('window.__lit') > 60, f'{at}: the fade starts from black'); g.wait_for_function("()=>document.querySelector('#whyFade').hidden")
        c.close()
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
