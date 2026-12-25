"""Play the six career choices and the Iwo Jima card (game/choices.js) from the chapter list, at computer and phone sizes.

  python3 tests/check_choices.py

Checks that every card fits the screen, that the doors look alike and stand in no fixed order, that the same history follows every door, that no pick is saved,
that the quiet pauses are kept, that the player is warned where the choice starts and where the real story comes back, that nothing is spoiled in the list,
and that the player's own design and view come back.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'game' / 'index.html').as_uri()
bad = []
def ok(c, m):
    if not c: bad.append(m)

FIT = """()=>{const q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),c=r(q('#chCard')),o=r(q('#chOut')),p=q('#chCap'),k=r(p),b=q('#chBody'),f=[...document.querySelectorAll('#chCard button')].filter(e=>getComputedStyle(e).visibility==='visible').map(r);
  return {in:c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight,over:f.some(e=>e.right>c.right+1||e.left<c.left-1),clash:o.bottom>c.top&&o.right>c.left,cap:!p.hidden&&(k.right>o.left&&k.bottom>o.top||k.bottom>c.top&&k.right>c.left),small:f.some(e=>e.height<43.5),scroll:b.scrollHeight-b.clientHeight,wide:document.documentElement.scrollWidth>innerWidth,art:[...document.querySelectorAll('#chArt text,#chArt .sp,#chArt .tg')].filter(e=>e.textContent!=='Atlantic Ocean'&&getComputedStyle(e).opacity!=='0').some(e=>{const t=r(e),hit=z=>z.width&&t.right>z.left+1&&t.left<z.right-1&&t.bottom>z.top+1&&t.top<z.bottom-1;return hit(c)||!p.hidden&&hit(k)||hit(o)||t.width&&(t.right>innerWidth+1||t.left<-1||t.top<-1)}),warn:(q('#chBody strong')||{}).innerText||'',text:b.innerText}}"""
ORDER = ['1910', '1917a', '1917b', '1919', '1942', '1945', '1948']
SEEN = {'1910': '1.1 1.2 ask then 1.3 1.4 1.5 1.6', '1917a': '2.1 2.2 ask then 2.3 2.4 2.5 2.6', '1917b': '3.1 3.2 ask then 3.3 3.4 3.5 3.6', '1919': '4.1 4.2 4.3 ask then 4.4 4.5 4.6 4.7',
        '1942': '5.1 5.2 ask then 5.3 5.4 5.5 5.6 5.7', '1945': 'I.1 I.2 I.3 I.4 I.5 I.6 I.7 I.8 I.9', '1948': '6.1 6.2 6.3 ask then 6.4 6.5 6.6 6.7 6.8 6.9 6.10 6.11'}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    def fresh(W, H, touch=False, hash_='#home', init=None, **o):
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, **o); g = c.new_page(); g.set_default_timeout(300000)
        g.on('pageerror', lambda e: bad.append(f'{W}x{H} PAGE ERROR {e}')); g.on('console', lambda m: m.type == 'error' and 'ERR_' not in m.text and bad.append(f'{W}x{H} CONSOLE {m.text[:200]}'))
        if init: g.add_init_script(init)
        g.goto(URL + hash_); g.wait_for_function('window.__bsd'); g.evaluate("()=>{const B=__bsd;B.SC.manual=true;B.setQuality('low');const t=document.querySelector('#turnNo');if(document.body.classList.contains('turn'))t.click();if(location.hash==='#home')B.homeShow(true)}"); return g
    C = '__bsd.CHOICES'; after = {}
    for W, H, touch in [(1440, 810, False), (1024, 700, False), (844, 390, True), (750, 342, True), (390, 744, True)]:
        at = f'{W}x{H}'; g = fresh(W, H, touch); ev = g.evaluate; press = lambda s: g.locator(s).tap() if touch else g.locator(s).click()
        ev("()=>__bsd.homeLeave(1)"); g.wait_for_function("!__bsd.HM.on"); ev("()=>{const B=__bsd;B.ST.d.meta.name='Mine';B.renderAll()}"); store = "()=>JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage[k]]))"; view = ev("()=>JSON.stringify(__bsd.ST.view)"); ev("()=>__bsd.homeShow()"); press('[data-h=texas]'); saved = ev(store)
        ok(ev("()=>[...document.querySelectorAll('#txDlg [data-ch]')].map(e=>e.dataset.ch)") == ORDER, f'{at}: rows out of order'); L = ev("()=>document.querySelector('#txDlg').innerText"); ok(not [w for w in ('memorial', 'scrap', 'museum', 'saved') if w in L.lower()], f'{at}: the list gives the ending away')
        ok(ev("()=>[...document.querySelectorAll('#txDlg [data-ch]')].every(e=>{const r=e.getBoundingClientRect();return r.height>=43.5&&r.right<=innerWidth})"), f'{at}: a row does not fit')
        for n, s in enumerate(ORDER):
            press(f'#txDlg [data-ch="{s}"]'); ok(ev(f"()=>{C}.on&&{C}.state.set.id") == s, f'{at} {s}: did not open'); seen = []; pick = None
            while True:
                g.wait_for_function(f"!document.querySelector('#chVeil').classList.contains('on')&&{C}.state.steps[{C}.state.i].k!=='wait'"); i = ev(f"()=>{C}.state.steps[{C}.state.i].id"); ev("()=>__bsd.step(1,.05)"); r = ev(FIT); seen.append(i); w = f'{at} {s} {i}'
                ok(r['in'] and not r['over'] and not r['wide'], f'{w}: off the screen'); ok(not r['clash'], f'{w}: Chapters button over the card'); ok(not r['cap'], f'{w}: caption in the way'); ok(not r['art'], f'{w}: part of the drawing is hidden or cut off'); ok(not r['small'], f'{w}: a button under 44 px'); ok(r['scroll'] <= 1, f'{w}: text needs scrolling ({r["scroll"]} px)')
                ok(not [t for t in ('HISTORY', 'YOUR CHOICE', 'Wrong', 'Correct', 'undefined') if t in r['text']], f'{w}: a label or a verdict'); ok(ev(store) == saved, f'{w}: something was saved')
                if i in ('5.3', '6.4'): ok(r['warn'] == 'This is what really happened.', f'{w}: no warning that the real story is back')
                if i == 'ask':
                    ok(r['warn'].startswith('You s'), f'{w}: does not say in whose place the player stands')
                    d = ev("()=>[...document.querySelectorAll('#chDoors button')].map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect(),h=getComputedStyle(e.querySelector('b'));return [c.color,c.backgroundColor,c.borderColor,c.opacity,h.color,h.fontSize,Math.round(r.width),innerWidth<700?0:Math.round(r.height)].join()})")
                    ok(len(d) == (3 if s == '1948' else 2) and len(set(d)) == 1, f'{w}: the doors differ {d}'); ok(not ev("()=>document.activeElement.closest('#chDoors')"), f'{w}: one door is already picked out')
                    if touch or n % 2: press(f'#chDoors [data-door="{n % len(d)}"]')
                    else: g.locator(f'#chDoors [data-door="{n % len(d)}"]').focus(); g.keyboard.press('Enter')
                    continue
                if i == 'then': ok('See what happened' in ev("()=>document.querySelector('#chCard footer').innerText"), f'{w}: no way to the real story'); t0 = time.time(); press('#chCard [data-x=next]'); ok(ev("()=>JSON.stringify(__bsd.CHOICES.state.steps[__bsd.CHOICES.state.i].k!=='wait'||['#chCard','#chOut','#chCap'].every(s=>getComputedStyle(document.querySelector(s)).visibility==='hidden'))") == 'true', f'{w}: the pause is not empty'); continue
                if i in ('5.3', '6.4'): ok(time.time() - t0 >= (7.5 if i == '5.3' else 2.7), f'{w}: the pause was cut short')
                if ev("()=>!!document.querySelector('#chCard .q')"): press('#chCard .q'); q = ev(FIT); ok(q['in'] and not q['clash'], f'{w}: the note runs off the screen')
                if ev("()=>!!document.querySelector('#chCard [data-x=end]')"): press('#chCard [data-x=end]'); break
                if i == '6.11':
                    ok(ev("()=>getComputedStyle(document.querySelector('#chCard footer')).visibility") == 'hidden', f'{w}: the button came at once'); g.wait_for_function("getComputedStyle(document.querySelector('#chCard footer')).visibility==='visible'"); press('#chCard [data-x=tour]')
                    ok(ev("()=>__bsd.TOUR.on&&__bsd.TOUR.state.ver==='1945'"), f'{w}: the tour did not open'); press('#tour [data-t=close]'); break
                press('#chCard [data-x=next]')
            ok(' '.join(seen) == SEEN[s], f'{at} {s}: order {seen}'); g.wait_for_function(f"!{C}.on&&__bsd.HM.on&&document.querySelector('#txDlg').open"); ok(ev("()=>document.activeElement.dataset.ch") == s, f'{at} {s}: not back at its row'); ok(ev(store) == saved, f'{at} {s}: something was saved'); ok(ev(f"()=>{C}.state.pick===null&&!__bsd.SC.scene"), f'{at} {s}: something left behind')
        press('#txDlg [data-x=shut]'); ev("()=>__bsd.homeLeave(1)"); g.wait_for_function("!__bsd.HM.on"); ok(ev("()=>__bsd.ST.d.meta.name") == 'Mine' and ev("()=>JSON.stringify(__bsd.ST.view)") == view, f'{at}: own design or view not back'); g.context.close(); print(at, 'done', flush=True)

    # from the designer, by keyboard, with a callback; leaving early; the order of the doors; places where it must refuse
    g = fresh(1280, 720, hash_=''); ev = g.evaluate; ev("()=>{const B=__bsd;B.ST.d.meta.name='Mine';B.renderAll();B.step(1,.05);B.CAM.yaw=1.234;window.R=[]}"); view = ev("()=>JSON.stringify(__bsd.ST.view)")
    ok(ev(f"()=>{C}.open('1910',{{done:f=>R.push(f)}})") is True, 'designer: did not open'); ok(ev(f"()=>{C}.open('1919')") is False, 'opened twice')
    def key(k, i): g.keyboard.press(k); ok(ev(f"()=>{C}.state.steps[{C}.state.i].id") == i, f'key {k}: not at {i}')
    key('ArrowRight', '1.2'); key('ArrowRight', 'ask'); key('ArrowRight', 'ask'); g.locator('#chDoors [data-door="0"]').click(); key('ArrowLeft', 'ask'); g.locator('#chDoors [data-door="1"]').click(); key('ArrowRight', '1.3'); g.locator('#chOut').click()
    ok(ev("()=>JSON.stringify(R)") == '[false]', 'designer: callback'); ok(ev("()=>__bsd.ST.d.meta.name==='Mine'&&__bsd.CAM.yaw===1.234&&!__bsd.HM.on&&!document.body.classList.contains('chon')") and ev("()=>JSON.stringify(__bsd.ST.view)") == view, 'designer: not as it was')
    first = set()
    for _ in range(16): ev(f"()=>{C}.open('1948')"); first.add(ev(f"()=>{C}.state.doors.map(d=>d.t).join()")); ev(f"()=>{C}.close()")
    ok(len(first) > 2, f'the doors always stand in the same order: {first}')
    ok(ev(f"()=>{{__bsd.TOUR.open();const r=__bsd.TOUR.on&&{C}.open('1910');__bsd.TOUR.close(false);return r}}") is False, 'opened over the tour')
    ev("()=>{__bsd.enterBattle()}"); ok(ev(f"()=>{C}.open('1910')") is False, 'opened over a battle'); g.context.close()
    # calm motion: every picture still comes up; and saving that fails
    g = fresh(1280, 720, reduced_motion='reduce', init="Storage.prototype.setItem=()=>{throw new Error('full')};Storage.prototype.getItem=()=>{throw new Error('blocked')}"); ev = g.evaluate
    for s in ORDER:
        ev(f"()=>{C}.open('{s}')")
        for i in range(ev(f"()=>{C}.state.steps.length")): ev(f"i=>{{const C=__bsd.CHOICES,M=C.state;if(M.steps[i].k==='then')M.pick=M.doors[0];C.show(i);clearTimeout(M.hold)}}", i); g.wait_for_timeout(160); ev("()=>__bsd.step(1,.05)")
        ev(f"()=>{C}.close()")
    g.context.close()
    # without the file, the chapter list is as before
    c = b.new_context(viewport={'width': 1280, 'height': 720}); g = c.new_page(); g.set_default_timeout(300000); g.route('**/choices.js', lambda r: r.abort()); g.goto(URL + '#home'); g.wait_for_function('window.__bsd'); ok(g.evaluate("()=>{__bsd.SC.manual=true;document.querySelector('[data-h=texas]').click();return document.querySelectorAll('#txDlg li').length===5&&!/short scenes/.test(document.querySelector('#txDlg').innerText)}"), 'without choices.js the list is wrong')
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
