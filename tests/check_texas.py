"""Play Texas mode (game/texas.js) from the home screen: the chapter list, every card, the tour, the battle, both endings, and the way back.

  python3 tests/check_texas.py

Checks the tags, that every card fits the screen, that the player's own design is never touched, that the chapter picks up where it was left,
that it works when saving fails, and that nothing about Christen Christensen or the missing Omaha mission shows.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'game' / 'index.html').as_uri()
bad = []
def ok(c, m):
    if not c: bad.append(m)

FIT = """()=>{const q=s=>document.querySelector(s),c=q('#txCard').getBoundingClientRect(),t=q('#txTag'),r=t.getBoundingClientRect(),o=q('#txOut').getBoundingClientRect(),b=q('#txBody'),f=[...document.querySelectorAll('#txCard footer button')].map(e=>e.getBoundingClientRect());
  return {in:c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight,over:f.some(e=>e.right>c.right+1||e.bottom>c.bottom+1),tag:t.hidden?'':t.textContent,clash:!t.hidden&&(r.bottom>c.top||r.right>o.left),scroll:b.scrollHeight-b.clientHeight,small:f.some(e=>e.height<44),text:b.innerText,wide:document.documentElement.scrollWidth>innerWidth}}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    def fresh(W, H, touch=False, hash_='#home', init=None, ctx=None):
        c = ctx or b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.set_default_timeout(300000)
        g.on('pageerror', lambda e: bad.append(f'{W}x{H} PAGE ERROR {e}')); g.on('console', lambda m: m.type == 'error' and 'ERR_' not in m.text and bad.append(f'{W}x{H} CONSOLE {m.text[:200]}'))
        if init: g.add_init_script(init)
        g.goto(URL + hash_); g.wait_for_function('window.__bsd'); g.evaluate("()=>{const B=__bsd;B.SC.manual=true;B.setQuality('low');const t=document.querySelector('#turnNo');if(document.body.classList.contains('turn'))t.click();B.homeShow(true)}"); return g
    for W, H, touch in [(1440, 810, False), (1024, 700, False), (844, 390, True), (750, 342, True), (390, 744, True)]:
        at = f'{W}x{H}'; g = fresh(W, H, touch); ev = g.evaluate; press = lambda s: g.locator(s).tap() if touch else g.locator(s).click(); draw = lambda n=1: ev("n=>__bsd.step(n,.05)", n)
        # the player's own design, marked so that any change shows
        ev("()=>{const B=__bsd;B.homeLeave(1);}"); g.wait_for_function("!__bsd.HM.on"); ev("()=>{const B=__bsd;B.ST.d.meta.name='Mine';B.renderAll()}"); mine = ev("()=>localStorage.getItem('bsd.current')"); view = ev("()=>JSON.stringify(__bsd.ST.view)"); ev("()=>__bsd.homeShow()")
        ok(ev("()=>{const r=[...document.querySelectorAll('#home .hr li')].map(e=>e.getBoundingClientRect());return innerWidth<700||r[0].top>=0&&r.at(-1).bottom<=innerHeight}"), f'{at}: home menu runs off the screen')
        press('[data-h=texas]'); ok(ev("()=>document.querySelectorAll('#txDlg li').length") == 5, f'{at}: not five chapters'); ok(ev("()=>[...document.querySelectorAll('#txDlg li')].filter(e=>/Not ready yet/.test(e.innerText)).length") == 4, f'{at}: closed chapters not marked')
        press('#txDlg [data-x=first]'); T = "__bsd.TEXAS"; seen = []
        def walk(stop):
            while True:
                i = ev(f"()=>{T}.state.id"); g.wait_for_function("!document.querySelector('#txVeil').classList.contains('on')"); draw(); r = ev(FIT); seen.append(i); words.append(r['text'])
                want = '' if i == '7' else 'YOUR BATTLE' if i in ('5.4', '6.1') else 'HISTORY'
                ok(r['tag'] == want, f'{at} {i}: tag {r["tag"]!r}'); ok(r['in'] and not r['over'] and not r['wide'], f'{at} {i}: card off the screen'); ok(not r['clash'], f'{at} {i}: tag and card overlap'); ok(not r['small'], f'{at} {i}: a button under 44 px')
                ok(r['scroll'] <= 1 or i == '7' or H < 400, f'{at} {i}: text needs scrolling ({r["scroll"]} px)'); ok(ev("()=>localStorage.getItem('bsd.current')") == mine, f'{at} {i}: the player\'s design was changed')
                if ev("()=>!!document.querySelector('#txCard .q')"): press('#txCard .q'); words.append(ev("()=>document.querySelector('#txMore').innerText")); q = ev(FIT); ok(q['in'], f'{at} {i}: the note runs off the screen')
                if i == stop: return
                if i == '3.1':
                    press('[data-x=tour]'); ok(ev("()=>__bsd.TOUR.on&&__bsd.TOUR.state.before&&__bsd.TOUR.state.stops.length") == 11, f'{at}: the tour did not open'); draw(2); ok(ev("()=>{const t=document.querySelector('#txTag').getBoundingClientRect(),c=document.querySelector('#tour').getBoundingClientRect();return t.right<=c.left||t.bottom<=c.top||t.left>=c.right}"), f'{at}: tag under the tour card')
                    ok(ev("()=>['.bar','.tools','#strip','.guns','.tabs'].every(s=>{const e=document.querySelector(s);return !e||!e.getClientRects().length})"), f'{at}: designer controls show in the tour')
                    press('#tour [data-t=close]'); g.wait_for_function(f"{T}.state.id==='3.2'"); continue
                press('#txCard [data-x=next]')
        words = []; walk('5.4'); ok(seen == ['1.1', '1.2', '2.1', '2.2', '3.1', '3.2', '4.1', '4.2', '4.3', '4.4', '4.5', '4.6', '4.7', '4.8', '5.1', '5.2', '5.3', '5.4'], f'{at}: order {seen}')
        press('[data-x=more]'); ok('minesweepers' in ev("()=>document.querySelector('#txMore').innerText"), f'{at}: what is left out'); press('[data-x=more]')
        press('#txCard [data-x=fight]'); draw(12); ok(ev(f"()=>{T}.state.id==='battle'&&__bsd.BT.S.sc.id==='cherbourg'&&document.querySelector('#txTag').textContent") == 'YOUR BATTLE', f'{at}: battle or its tag')
        ok(ev("()=>{const t=document.querySelector('#txTag').getBoundingClientRect();return ['#hxMe','#hxTar','#hxMap','#hxTime','#hxBar','#hxPad','#hxGun','#hxGo'].filter(s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return false;const r=e.getBoundingClientRect();return r.width&&t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top})}") == [], f'{at}: tag covers a battle control')
        hud = ev("()=>['#hxMe','#hxMap','#hxBar'].filter(s=>{const e=document.querySelector(s);return e&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible'})"); ok(len(hud) == 3, f'{at}: battle controls missing, only {hud}')
        ev("()=>{const h=document.querySelector('[data-hx=hint]');if(h&&h.getClientRects().length)h.click()}"); ok(ev("()=>[...document.querySelectorAll('#bSetup,#bbody [data-hx=leave]')].every(e=>getComputedStyle(e).display==='none')"), f'{at}: a way out of the battle that skips the chapter')
        # fight it out without drawing, then let the chapter notice
        ev("()=>{const S=__bsd.BT.S;while(!S.over)__bsd.simStep(S)}"); g.wait_for_function(f"{T}.state.id==='6.1'"); r = ev(f"()=>{T}.progress.res"); real = ev("()=>{const S=__bsd.BT.S,t=S.ships.find(u=>u.name==='USS Texas');return [t.st.fired,t.st.recv,t.straddles||0,__bsd.goalScore(S).won]}")
        ok([r['texas'], r['hits'], r['straddles'], r['won']] == real, f'{at}: numbers differ from the battle'); ok(ev("()=>__bsd.BT.ui") == 'run', f'{at}: the ordinary report came up')
        seen = []; walk('8.3'); ok(seen == ['6.1', '7', '8.1', '8.2', '8.3'], f'{at}: order after the battle {seen}')
        ok(str(r['texas']) in ' '.join(words) and 'about 30 to 65' in ' '.join(words), f'{at}: table'); ok(not [w for w in ('Christensen', 'helmsman', 'mission', 'Not ready') if w in ' '.join(words)], f'{at}: a card says too much')
        press('#txCard [data-x=end]'); ok(ev("()=>__bsd.HM.on&&!__bsd.TEXAS.on&&!__bsd.BT.active&&document.querySelector('#txDlg').open"), f'{at}: not back at the list'); ok('Finished' in ev("()=>document.querySelector('#txDlg').innerText"), f'{at}: chapter not marked finished')
        press('#txDlg [data-x=shut]'); ev("()=>__bsd.homeLeave(1)"); g.wait_for_function("!__bsd.HM.on"); ok(ev("()=>localStorage.getItem('bsd.current')") == mine and ev("()=>__bsd.ST.d.meta.name") == 'Mine', f'{at}: own design not back'); ok(ev("()=>JSON.stringify(__bsd.ST.view)") == view, f'{at}: view settings not back: {view} now {ev("()=>JSON.stringify(__bsd.ST.view)")}'); ok(ev("()=>!__bsd.SC.scene&&!__bsd.SC.heel&&!__bsd.BT.lift"), f'{at}: scenery left behind'); g.context.close(); print(at, 'done')
    # endings in words, from made-up results
    g = fresh(1280, 720); ev = g.evaluate; E = lambda **k: ' '.join(ev("r=>__bsd.TEXAS.endingText(r)", {'won': False, 'guns': 0, 'lost': [], **k}))
    for t, k in [('That was the job. All four', {'won': True}), ('One of the battery’s four guns will not', {'won': True, 'guns': 1}), ('None of the battery’s guns will fire again', {'won': True, 'guns': 4}), ('free to choose its own targets', {}), ('Arkansas is out of the fight', {'lost': ['Arkansas']}), ('Both battleships are out', {'lost': ['Texas', 'Arkansas']})]: ok(t in E(**k), f'ending: {t}')
    row = lambda s: ev("s=>__bsd.TEXAS.tableHTML({won:true,simple:s,texas:1,arkansas:2,straddles:3,hits:0,duds:0,dd:0,guns:0,lost:[]}).includes('straddled')", s); ok(row(False) and not row(True), 'straddle row on Captain\'s Log')
    # left in the middle, closed, opened again; then left from inside a battle by its own Home button
    ev("()=>{document.querySelector('[data-h=texas]').click();document.querySelector('#txDlg [data-x=first]').click();__bsd.TEXAS.show('4.6')}"); ctx = g.context; g.close(); g = fresh(1280, 720, ctx=ctx); ev = g.evaluate
    ev("()=>document.querySelector('[data-h=texas]').click()"); g.locator('#txDlg [data-x=go]').click(); ok(ev("()=>__bsd.TEXAS.state.id") == '4.6', 'did not pick up at 4.6')
    ev("()=>__bsd.TEXAS.show('5.4')"); g.locator('#txCard [data-x=fight]').click(); ev("()=>__bsd.step(2,.05)"); ev("()=>{document.querySelector('[data-home]').click();document.querySelector('#hBye').click()}"); g.wait_for_timeout(200)
    ok(ev("()=>__bsd.HM.on&&!__bsd.TEXAS.on&&!document.body.classList.contains('txon')&&__bsd.TEXAS.progress.at") == '5.4', 'Home from the battle')
    # lost, tried again
    ev("()=>document.querySelector('[data-h=texas]').click()"); g.locator('#txDlg [data-x=go]').click(); g.locator('#txCard [data-x=fight]').click(); ev("()=>{__bsd.BT.paused=false;document.querySelector('#bEnd').click();__bsd.step(1,.05)}"); g.wait_for_function("__bsd.TEXAS.state.id==='6.1'"); ok(ev("()=>__bsd.TEXAS.progress.res.won") is False, 'left early but won'); g.locator('#txCard [data-x=fight]').click(); ok(ev("()=>__bsd.TEXAS.state.id==='battle'&&!__bsd.BT.S.over"), 'Try again')
    ok(not ev("()=>[...document.querySelectorAll('dialog[open]')].length"), 'a window left open'); g.context.close()
    # saving fails; a broken save
    g = fresh(1280, 720, init="Storage.prototype.setItem=()=>{throw new Error('full')};Storage.prototype.getItem=()=>{throw new Error('blocked')}"); ev = g.evaluate; ev("()=>{document.querySelector('[data-h=texas]').click();document.querySelector('#txDlg [data-x=first]').click()}"); g.locator('#txCard [data-x=next]').click(); ok(ev("()=>__bsd.TEXAS.state.id") == '1.2', 'saving fails: stuck'); g.locator('#txOut').click(); ok(g.locator('#txDlg [data-x=go]').is_visible(), 'saving fails: place forgotten within the visit'); g.context.close()
    g = fresh(1280, 720, init="localStorage.setItem('bsd.texas','{\"at\":\"7\",\"res\":{\"texas\":\"<b>\"},\"level\":\"x\"}')"); ok(g.evaluate("()=>{const p=__bsd.TEXAS.progress;return p.at===''&&p.res===null&&p.level==='standard'}"), 'broken save'); g.context.close()
    # part 9: only with the special address
    g = fresh(1280, 720, hash_='#texas-part-9'); ok(g.evaluate("()=>__bsd.TEXAS.cards().length") == 27, 'part 9 preview'); g.context.close()
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
