"""Play "Seventy ships" (game/intern.js), the internment of 21 November 1918, from its call to the last card.

  python3 tests/check_intern.py

Checks every card at five screen sizes, both answers to both choices, naming the ships by tapping them, that no battle is run, that the player's own design, view and settings
come back, that it can be left at any point, and that the words are the script's: "interned" in our own voice, and no HISTORY labels.
Prints the time to draw a frame beside the Cherbourg and Surigao battles. Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'game' / 'index.html').as_uri()
FIVE = ['Seydlitz', 'Moltke', 'Hindenburg', 'Derfflinger', 'Von der Tann']
bad = []
def ok(c, m):
    if not c: bad.append(m)

FIT = """()=>{const q=s=>document.querySelector(s),c=q('#inCard').getBoundingClientRect(),o=q('#inOut').getBoundingClientRect(),b=q('#inBody'),f=[...document.querySelectorAll('#inCard footer button')].map(e=>e.getBoundingClientRect());
  return {in:c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight,over:f.some(e=>e.right>c.right+1||e.bottom>c.bottom+1),clash:o.bottom>c.top&&o.right>c.left,small:f.some(e=>e.height<44),scroll:b.scrollHeight-b.clientHeight,text:b.innerText,wide:document.documentElement.scrollWidth>innerWidth}}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    def fresh(W, H, touch=False, hash_='#home', init=None, **kw):
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, **kw); g = c.new_page(); g.set_default_timeout(300000)
        g.on('pageerror', lambda e: bad.append(f'{W}x{H} PAGE ERROR {e}')); g.on('console', lambda m: m.type == 'error' and 'ERR_' not in m.text and bad.append(f'{W}x{H} CONSOLE {m.text[:200]}'))
        if init: g.add_init_script(init)
        g.goto(URL + hash_); g.wait_for_function('window.__bsd'); g.evaluate("()=>{const B=__bsd;B.SC.manual=true;B.setQuality('low');if(document.body.classList.contains('turn'))document.querySelector('#turnNo').click()}"); return g
    I = '__bsd.INTERN'
    # the clock is stepped by hand: a slow machine then sees the same scene as a fast one
    RUN = "s=>{const I=__bsd.INTERN;I.state.hand=true;for(let i=0;i<s*10;i++)I.update(.1);__bsd.step(1,.05);I.update(0)}"
    for k, (W, H, touch) in enumerate([(1440, 810, False), (1024, 700, False), (844, 390, True), (750, 342, True), (390, 744, True)]):
        at = f'{W}x{H}'; g = fresh(W, H, touch); ev = g.evaluate; press = lambda s: g.locator(s).tap() if touch else g.locator(s).click()
        ev("()=>__bsd.homeLeave(1)"); g.wait_for_function("!__bsd.HM.on"); ev("()=>{const B=__bsd;B.ST.d.meta.name='Mine';B.renderAll()}"); was = ev("()=>[localStorage.getItem('bsd.current'),JSON.stringify(__bsd.ST.view)]"); ev("()=>__bsd.homeShow()")
        ok(ev(f"()=>{{window.__done=0;return {I}.open({{done:()=>window.__done++}})}}"), f'{at}: did not open'); ok(not ev(f"()=>{I}.open()"), f'{at}: opened twice'); seen, words = [], []
        doors = [0, 0] if k % 2 else [1, 1]
        while True:
            i = ev(f"()=>{I}.state.id"); seen.append(i); ev(RUN, 3); r = ev(FIT)
            if ev("()=>!!document.querySelector('#inCard [data-x=act]')"): press('#inCard [data-x=act]'); ev(RUN, 8); r = ev(FIT); ok(len(r['text']) > 60, f'{at} {i}: no words after the glasses')
            if i == '7':
                for n in range(5):
                    ev(RUN, 4)
                    if n % 2: press('#inCard [data-x=name]')
                    else:
                        q = ev(f"n=>{{const e=__bsd.BT.ent[{I}.state.u[n].id],V=__bsd.BT.VP,p=[e.ctr[0],12,e.ctr[2]],s=[0,1,3].map(j=>V[j]*p[0]+V[4+j]*p[1]+V[8+j]*p[2]+V[12+j]);return [(s[0]/s[2]*.5+.5)*innerWidth,(.5-s[1]/s[2]*.5)*innerHeight]}}", FIVE[n])
                        ok(0 < q[0] < W and 0 < q[1] < ev("()=>document.querySelector('#inCard').getBoundingClientRect().top"), f'{at}: {FIVE[n]} is hidden behind the card'); g.touchscreen.tap(*q) if touch else g.mouse.click(*q)
                    ok(ev(f"()=>{I}.state.named.join()") == ','.join(FIVE[:n + 1]), f'{at}: naming {FIVE[n]}')
                r = ev(FIT); ok(r['text'].strip() == ' '.join(x + '.' for x in FIVE) + ' You call the names, and somebody writes them down.', f'{at}: names {r["text"]!r}')
            words.append(r['text']); ok(r['in'] and not r['over'] and not r['wide'], f'{at} {i}: card off the screen'); ok(not r['clash'], f'{at} {i}: Leave button over the card'); ok(not r['small'], f'{at} {i}: a button under 44 px'); ok(r['scroll'] <= 1, f'{at} {i}: text needs scrolling ({r["scroll"]} px)')
            ok(ev("()=>localStorage.getItem('bsd.current')") == was[0], f"{at} {i}: the player's design was changed"); ok(ev("()=>__bsd.BT.S.tick") == 0, f'{at} {i}: a battle was run')
            f = ev("()=>{const g=__bsd.R.gl,q=__bsd.R.progs.lit;return g.getUniform(q.p,q.u.uFogD)}"); ok(i == '0' or f and 1e-5 < f < 1e-2, f'{at} {i}: no haze ({f})')
            if ev("()=>!!document.querySelector('#inCard .q')"): press('#inCard .q'); words.append(ev("()=>document.querySelector('#inMore').innerText")); ok(ev(FIT)['in'], f'{at} {i}: the note runs off the screen')
            if i == 'c3': break
            if ev("()=>!!document.querySelector('#inCard .door')"): g.locator('#inCard .door').nth(doors.pop()).tap() if touch else g.locator('#inCard .door').nth(doors.pop()).click(); continue
            g.wait_for_function("()=>document.querySelector('#inCard [data-x=next]').style.visibility!=='hidden'"); press('#inCard [data-x=next]')
        s = 'a' if k % 2 else 'b'; ok(seen == ['0', '1', '2', '3', '4', '5', '6', '7', '8', '8' + s, '9', '10', '11', '12', '13', '14', '15', '15' + s, 'c1', 'c2', 'c3'], f'{at}: order {seen}')
        t = ' '.join(words); ok('HISTORY' not in t and 'YOUR BATTLE' not in t, f'{at}: a label'); ok('interned, not surrendered' in t and 'New York’s own log used both words in one line.' in t, f'{at}: closing words')
        press('#inCard [data-x=end]'); ok(ev(f"()=>window.__done===1&&__bsd.HM.on&&!{I}.on&&!__bsd.BT.active&&!__bsd.BT.S&&!document.body.classList.contains('inon')&&!__bsd.BT.lift"), f'{at}: not back on the home screen')
        ev("()=>__bsd.homeLeave(1)"); g.wait_for_function("!__bsd.HM.on"); ok(ev("()=>__bsd.ST.d.meta.name") == 'Mine' and ev("()=>[localStorage.getItem('bsd.current'),JSON.stringify(__bsd.ST.view)]") == was, f'{at}: own design or view not back')
        ok(not [x for x in ev("()=>Object.keys(localStorage)") if 'intern' in x], f'{at}: something was stored'); g.context.close(); print(at, 'done')
    # left in the middle, from the designer; opened again; refused during a battle; less motion; the special address
    g = fresh(1280, 720, hash_=''); ev = g.evaluate; own = ev("()=>__bsd.snapshot()"); ok(ev(f"()=>{I}.open()"), 'from the designer'); ev(f"()=>{I}.show('10')"); ev(RUN, 6); g.locator('#inOut').click(); ok(ev(f"()=>!{I}.on&&!__bsd.HM.on&&!__bsd.BT.active") and ev("()=>__bsd.snapshot()") == own, 'left half way')
    ok(ev(f"()=>{I}.open()"), 'opened again'); g.keyboard.press('b'); g.keyboard.press('ArrowRight'); ok(ev(f"()=>{I}.state.id") == '1', 'arrow key'); g.keyboard.press('ArrowLeft'); ok(ev(f"()=>{I}.state.id") == '0', 'arrow key back'); ev(f"()=>{I}.leave()")
    ev("()=>{const B=__bsd;B.enterBattle();B.startBattle(B.scenarioSpec('cherbourg','A'),{preset:'standard',...B.LEVELS.standard},1);B.step(2,.05)}"); ok(not ev(f"()=>{I}.open()") and ev("()=>__bsd.BT.S.sc.id") == 'cherbourg', 'opened over a battle')
    # time for a frame, drawn by software here: compare the rows, not the numbers
    TIME = "()=>{const B=__bsd,g=B.R.gl,p=new Uint8Array(4),a=[];for(let i=0;i<14;i++){const t=performance.now();B.step(1,.008);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);if(i>3)a.push(performance.now()-t)}return Math.round(a.sort((x,y)=>x-y)[5])}"
    ev("()=>__bsd.setQuality('medium')"); T = {'Cherbourg': ev(TIME)}; ev("()=>{const B=__bsd;B.startBattle(B.scenarioSpec('surigao','A'),{preset:'standard',...B.LEVELS.standard},1);B.step(30,.05)}"); T['Surigao'] = ev(TIME); ev("()=>__bsd.leaveBattle()"); ev(f"()=>{I}.open()")
    for c in ('2', '7', '8a', '9', '13'): ev(f"()=>{I}.show('{c}')"); ev(RUN, 4); T['card ' + c] = ev(TIME)
    print('ms a frame:', T); ok(max(v for k, v in T.items() if 'card' in k) < 1.5 * max(T['Cherbourg'], T['Surigao']), f'slower than the battles: {T}'); g.context.close()
    g = fresh(1280, 720, reduced_motion='reduce'); ev = g.evaluate; ev(f"()=>{{{I}.open();{I}.show('10')}}"); ev(RUN, 0.2); ok(ev(f"()=>Math.round({I}.state.hdg)") == -90, 'less motion: the turn is not finished at once'); g.context.close()
    g = fresh(1280, 720, hash_='#internment', init="Storage.prototype.setItem=()=>{throw new Error('full')}"); g.wait_for_function(f"{I}.on"); g.locator('#inCard [data-x=next]').click(); ok(g.evaluate(f"()=>{I}.state.id") == '1', 'the address with #internment'); g.context.close()
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
