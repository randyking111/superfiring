"""Walk the guided ship tour (game/tour.js) in every dated version that has one.

  python3 tests/check_tour.py

Checks the stops and their order of parts by year, the sources, tapping a part, a changed ship, and that the open design stays exactly as it was.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
# parts Texas did not have in a version: no stop may show them
NEVER = {'1914': 'platform clock aa3 aa40 aa20 radar', '1918': 'endguns aa3 aa40 aa20 radar', '1927': 'platform endguns aa40 aa20 radar',
         '1944': 'platform endguns clock aa3', '1944d': 'platform endguns clock aa3', '1945': 'platform endguns clock aa3'}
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
        load = lambda t, s: g.evaluate("([t,s])=>{const B=__bsd,T=B.TEMPLATES.find(x=>x.id===t);B.TOUR.close();B.ST.d=T.make(s);B.ST.base=JSON.parse(JSON.stringify(B.ST.d));B.ST.undo=[];B.renderAll();B.rebuild();B.step(1,.05)}", [t, s])
        settle = lambda: g.evaluate("()=>{const B=__bsd;if(B.CAM.goal){Object.assign(B.CAM,B.CAM.goal);B.CAM.goal=null}[B.DF.sx,B.DF.sy]=B.TOUR.on?B.TOUR.shift():[B.DF.sx,B.DF.sy];B.step(2,.05)}")
        press = lambda s: g.locator(s).tap() if touch else g.locator(s).click()
        state = lambda: g.evaluate("()=>[__bsd.snapshot(),JSON.stringify(__bsd.ST.view),__bsd.ST.undo.length,localStorage.getItem('bsd.current')]")
        for v in (NEVER if W == 1440 else ['1945']):
            load('texas', v); was = state(); cam = g.evaluate("()=>{const {goal,push,...c}=__bsd.CAM;return JSON.stringify(c)}")
            press('#tourBtn'); parts = g.evaluate("()=>__bsd.TOUR.state.stops.map(s=>s.part)"); ok(10 <= len(parts) <= 12, f'{at} {v}: {len(parts)} stops'); ok(len(set(parts)) == len(parts), f'{at} {v}: a part twice')
            for k in NEVER[v].split(): ok(k not in parts, f'{v}: shows {k}')
            for i, k in enumerate(parts):
                settle(); press('[data-t=know]')
                r = g.evaluate("""()=>{const q=s=>document.querySelector(s),b=q('#tour').getBoundingClientRect(),S=__bsd.TOUR.state,s=S.stops[S.i],e=S.pins[S.i].getBoundingClientRect();
                  return {n:q('#tour header span').textContent,links:[...document.querySelectorAll('#tour .hk a')].filter(a=>a.href.startsWith('https://')).length,wiki:[...document.querySelectorAll('#tour .hk a')].map(a=>a.href).join(' ').toLowerCase(),src:s.src.length,in:b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,
                  pin:e.left>=0&&e.top>=0&&e.right<=innerWidth&&e.bottom<=innerHeight&&(e.right<=b.left||e.bottom<=b.top),said:[s.what,s.why,s.change].join(' ').split(/[.!?]"?(?= |$)/).filter(x=>x.trim()).length}}""")
                ok(r['n'] == f'Stop {i+1} of {len(parts)}', f'{at} {v} {k}: {r["n"]}'); ok(r['links'] == r['src'] > 0, f'{v} {k}: a source is missing'); ok('wikipedia' not in r['wiki'], f'{v} {k}: cites Wikipedia'); ok(r['in'], f'{at} {v} {k}: card off the screen'); ok(r['pin'], f'{at} {v} {k}: the part is under the card or off the screen')
                if i < len(parts) - 1: press('[data-t=next]')
            press('[data-t=back]'); ok(g.evaluate("()=>__bsd.TOUR.state.i") == len(parts) - 2, f'{at} {v}: Back')
            # tap Turret 3: no mark near the spot, so the ray has to find it
            spot = g.evaluate("""()=>{const T=__bsd.TOUR,S=T.state,want=S.stops.findIndex(s=>s.part==='turret3'),n=[];for(let x=4;x<innerWidth;x+=12)for(let y=4;y<innerHeight;y+=12)if(document.elementFromPoint(x,y)?.id==='view'&&S.pins.every(e=>{const r=e.getBoundingClientRect();return Math.hypot(r.x+11-x,r.y+11-y)>60})&&T.stopAt(x,y,0)===want)n.push([x,y]);return n[n.length>>1]||null}""") if W == 1440 else None
            if spot: g.mouse.click(*spot); ok(g.evaluate("()=>__bsd.TOUR.state.stops[__bsd.TOUR.state.i].part") == 'turret3', f'{at} {v}: click on Turret 3')
            elif W == 1440: print(at, v, 'no free spot on Turret 3 in this view, click not tried')
            if touch: # tap a mark that shows
                q = g.evaluate("()=>{const S=__bsd.TOUR.state;for(let i=0;i<S.pins.length;i++){if(i===S.i)continue;const r=S.pins[i].getBoundingClientRect(),x=r.x+11,y=r.y+11;if(document.elementFromPoint(x,y)?.id==='view'&&S.pins.every((e,k)=>{if(k===i)return true;const o=e.getBoundingClientRect();return Math.hypot(o.x-r.x,o.y-r.y)>30}))return [x,y,i]}return null}")
                ok(q, f'{at}: no mark to tap')
                if q: g.touchscreen.tap(q[0], q[1]); ok(g.evaluate("()=>__bsd.TOUR.state.i") == q[2], f'{at}: tap on a mark')
            press('[data-t=close]'); settle(); ok(not g.evaluate("()=>__bsd.TOUR.on||document.body.classList.contains('tour')"), f'{at} {v}: Close')
            ok(state() == was, f'{at} {v}: the design, view or undo list changed'); ok(g.evaluate("()=>{const {goal,push,...c}=__bsd.CAM;return JSON.stringify(c)}") == cam, f'{at} {v}: camera not put back')
        # changed ship, then her old self again during the tour
        load('texas', '1945'); g.evaluate("()=>{__bsd.ST.d.aa.a40q=6;__bsd.renderAll()}"); press('#tourBtn'); ok('changed' in g.locator('#tour h2').inner_text(), f'{at}: a changed ship got a tour')
        g.evaluate("()=>{__bsd.ST.d.aa.a40q=10;__bsd.renderAll()}"); ok(g.evaluate("()=>__bsd.TOUR.state.stops.length") == 12, f'{at}: tour not back after the change is undone'); g.keyboard.press('Escape'); ok(not g.evaluate("()=>__bsd.TOUR.on"), f'{at}: Escape')
        g.evaluate("()=>{Object.assign(__bsd.ST.d.look,{camo:'std'});__bsd.ST.d.meta.name='My Texas';__bsd.renderAll()}"); ok(g.evaluate("()=>__bsd.TOUR.versionOf()") == '1945', f'{at}: paint or name took the tour away')
        if not touch: load('texas', '1945'); g.evaluate("()=>__bsd.cwOn(true)"); press('#tourBtn'); ok(not g.evaluate("()=>__bsd.ST.view.cut"), f'{at}: cutaway still on during the tour'); g.evaluate("()=>__bsd.TOUR.close()")
        # before the Cherbourg battle no June 1944 card may give the story away; the ordinary tour still tells it
        load('texas', '1944'); tell = lambda: g.evaluate("()=>{const T=__bsd.TOUR,o=[];for(const s of T.state.stops)o.push([s.what,s.why,s.change,s.know,...s.src].join(' '));return o.join(' ')}"); told = ['Christensen', 'Cherbourg', '25 June', 'flooded', 'wrecked']
        g.evaluate("()=>__bsd.TOUR.open({before:true})"); early = tell(); n = g.evaluate("()=>__bsd.TOUR.state.stops.length"); ok(not [w for w in told if w in early], f'{at}: the tour before the battle gives away {[w for w in told if w in early]}')
        for i in range(n):
            settle(); press('[data-t=know]'); r = g.evaluate("()=>{const S=__bsd.TOUR.state,b=document.querySelector('#tour').getBoundingClientRect();return {l:document.querySelectorAll('#tour .hk a').length,n:S.stops[S.i].src.length,in:b.top>=0&&b.bottom<=innerHeight,t:document.querySelector('#tour').innerText}}")
            ok(r['l'] == r['n'] > 0, f'{at} before, stop {i+1}: a source is missing'); ok(r['in'], f'{at} before, stop {i+1}: card off the screen'); ok(not [w for w in told if w in r['t']], f'{at} before, stop {i+1}: gives the story away')
            if i < n - 1: press('[data-t=next]')
        g.evaluate("()=>{__bsd.ST.d.aa.a40q=6;__bsd.renderAll();__bsd.ST.d.aa.a40q=10;__bsd.renderAll()}"); ok('Christensen' not in tell(), f'{at}: an undo brings the story back too early'); g.evaluate("()=>__bsd.TOUR.close()")
        press('#tourBtn'); late = tell(); ok(all(w in late for w in told), f'{at}: the ordinary tour lost {[w for w in told if w not in late]}'); g.evaluate("()=>__bsd.TOUR.close()")
        load('texas', '1927'); press('#tourBtn'); g.evaluate("()=>{const B=__bsd;B.ST.d=B.TEMPLATES.find(x=>x.id==='texas').make('1941');B.renderAll()}"); ok(not g.locator('#tourBtn').is_visible() and not g.evaluate("()=>__bsd.TOUR.on"), f'{at}: June 1941 has no cards, but the tour shows')
        load('texas', '1927'); ok(g.locator('#tourBtn').is_visible(), f'{at}: the button did not come back after June 1941')
        load('warspite', '1915'); ok(not g.locator('#tourBtn').is_visible(), f'{at}: Tour button on a ship without a tour')
        c.close()
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
