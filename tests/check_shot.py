"""Play "The shot" (game/shot.js) from the card in the battle screen to the true ending, through all three choices.

  python3 tests/check_shot.py              the story, by keyboard, by touch and with reduced motion
  python3 tests/check_shot.py --odds 400   also fire that many times and print the share of misses, damage and sinkings

Checks that the player is warned where history stops and where it returns, that no other page carries a label, that
"What points toward war" fits what happened to her, that the real ships are drawn, that the three choices look the same, that every way on reaches the true ending, that the text fits the screen,
that the open design is untouched, and that the shot is fought by the game's rules as they stand.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import collections, os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
END = ['t14', 't15', 't16', 't17', 't18', 'e1', 'e2', 'e3', 'e4']
TOLD = ['open', 'a1', 'a2', 'a3', 'a4', 'a5', 'a5b', 'a5r', 'a6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12', 'u12b', 'u12o', 'u13', 'line', 'decide']
bad = []
def ok(c, m):
    if not c: bad.append(m); print('FAIL', m)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    for W, H, touch, calm in [(1280, 720, False, False), (844, 390, True, False), (750, 342, True, True), (1280, 720, False, True)]:
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, reduced_motion='reduce' if calm else 'no-preference'); g = c.new_page(); g.set_default_timeout(120000); at = f'{W}x{H}{" calm" if calm else ""}'
        g.on('pageerror', lambda e: ok(False, f'{at} PAGE ERROR {e}'))
        g.goto((ROOT / 'game' / 'index.html').as_uri()); g.wait_for_function('window.__bsd'); g.evaluate("()=>{__bsd.SC.manual=true;__bsd.setQuality('low')}")
        was = g.evaluate("()=>[__bsd.snapshot(),localStorage.getItem('bsd.current')]"); page = lambda: g.evaluate("()=>__bsd.SHOT.state.page")
        def look(k):
            r = g.evaluate("""()=>{const q=s=>document.querySelector('#shot '+s),r=q('.panel').getBoundingClientRect(),i=q('.in'),t=q('.top .x').getBoundingClientRect(),f=[...document.querySelectorAll('#shot footer button')].map(e=>e.getBoundingClientRect()),L=(__bsd.SHOT.state.page==='decide'?[i.getBoundingClientRect()]:[]);
              return {title:(q('.panel h2')||{textContent:''}).textContent,warn:document.querySelector('#shot').classList.contains('shotturn'),pic:__bsd.SHOT.state.pic,text:q('.panel').innerText,cut:i.scrollHeight-i.clientHeight,in:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
              foot:f.every(b=>b.height>=44&&b.bottom<=innerHeight&&b.right<=innerWidth),clash:r.top<t.bottom&&r.right>t.left&&r.left<t.right&&!document.body.classList.contains('sside'),links:[...document.querySelectorAll('#shot a')].map(a=>a.href).join(' ')}}""")
            ok(r['in'] and r['foot'], f'{at} {k}: panel or buttons off the screen'); ok(not r['clash'], f'{at} {k}: panel under the Leave button'); ok(r['cut'] <= 1, f'{at} {k}: {r["cut"]} px of text hidden')
            ok('wikipedia' not in r['links'].lower(), f'{k}: cites Wikipedia'); ok(not [w for w in ('score', 'medal', 'tons', 'win ', 'well done') if w in r['text'].lower()], f'{k}: a reward word')
            want = {'line': 'HISTORY STOPS HERE', 't14': 'HISTORY RETURNS HERE'}.get(k)
            ok(r['warn'] == bool(want) and (not want or r['title'] == want), f'{at} {k}: warning {r["title"]!r}')
            ok(want or not [w for w in ('HISTORY', 'WHAT IF') if w in g.evaluate("()=>document.querySelector('#shot').innerText")], f'{at} {k}: a label on the screen')
            if k == 'c2': kind = g.evaluate("()=>__bsd.SHOT.state.run.kind"); ok(('lost' in r['text']) == (kind == 'lost') and ('Greer' in r['text']) == (kind == 'miss'), f'{at} {k}: wrong words after {kind}')
            return r
        def press(k, sel):  # k: the page expected next
            if touch: g.locator(sel).tap()
            else:
                n = 0
                while not g.evaluate("s=>document.activeElement&&document.activeElement.matches(s)", sel) and n < 12: g.keyboard.press('Tab'); n += 1
                ok(n < 12, f'{at}: {sel} not reached with Tab'); g.keyboard.press('Enter')
            if k: g.wait_for_function("k=>__bsd.SHOT.state.page===k", arg=k); return look(k)
        go = lambda k: press(k, f'#shot [data-s="{k}"]')
        # in by the card, the whole told part
        g.evaluate("()=>{if(!__bsd.BT.active)__bsd.enterBattle()}"); g.locator('#shotIn').scroll_into_view_if_needed(); (g.locator('#shotIn').tap if touch else g.locator('#shotIn').click)(); look(TOLD[0]); go('line'); g.evaluate("()=>__bsd.SHOT.show('open')")
        for k in TOLD[1:]:
            if k == 'u13' and not touch: g.keyboard.press('Enter'); g.wait_for_function("()=>__bsd.SHOT.state.page==='u13'"); look(k) # Enter works without a button in focus
            else: go(k)
            if k == 'a5':
                x = g.evaluate("()=>__bsd.SHOT.state.look.brg")
                if touch: g.evaluate("()=>{const e=document.querySelector('#shot'),f=(t,x)=>e.dispatchEvent(new PointerEvent(t,{pointerId:1,clientX:x,clientY:90,bubbles:true}));e.setPointerCapture=()=>{};f('pointerdown',400);f('pointermove',250);f('pointerup',250)}")
                else: [g.keyboard.press('ArrowRight') for _ in range(5)]
                ok(g.evaluate("()=>__bsd.SHOT.state.look.brg") > x + 2, f'{at}: the glasses do not sweep')
        ok(g.evaluate("()=>__bsd.SHOT.state.S.ships.slice(1).map(u=>u.d.meta.template+' '+u.d.meta.snap).join()") == 'texas 1941' + ',bnbenham 1941' * 3, f'{at}: not the real ships')
        # the three choices: nothing sets one apart
        same = g.evaluate("""()=>{const l=[...document.querySelectorAll('#shot footer button')],s=l.map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return [c.color,c.backgroundColor,c.borderColor,c.fontWeight,c.fontSize,Math.round(r.width),Math.round(r.height)].join()});return [l.length,new Set(s).size,l.includes(document.activeElement)]}""")
        ok(same == [3, 1, False], f'{at}: the choices differ or one is picked already {same}')
        def ending():
            for k in END: go(k)
        go('letgo'); ending(); go('line'); go('decide')
        go('ask'); go('letgo'); ending(); go('line'); go('decide')
        # fire by the button, then once for each result. The seeds only pick a result, the rules decide it
        def after(kind):
            look(kind); [go(k) for k in ('c1', 'c2', 'c3', 'c4')]
            if kind == 'lost': go_after = g.locator('#shot [data-s=after]'); press('chapters', '#shot [data-s=after]'); go('again')
            else: press('again', '#shot [data-s=after]')
        press(None, '#shot [data-s=fire]'); g.wait_for_function("()=>['miss','damaged','lost'].includes(__bsd.SHOT.state.page)"); after(page()); go('decide')
        seeds = g.evaluate("()=>{const o={};for(let s=1;s<200&&Object.keys(o).length<3;s++){const k=__bsd.SHOT.shoot(s).step(0).kind;o[k]=o[k]||s}return o}"); ok(len(seeds) == 3, f'{at}: only {seeds} in 200 shots')
        for kind, s in seeds.items():
            g.evaluate("s=>__bsd.SHOT.fire(s)", s); g.wait_for_function("k=>__bsd.SHOT.state.page===k", arg=kind); after(kind)
            if kind == 'lost': ending(); go('line'); go('decide')
            else: go('decide')
        g.keyboard.press('Escape') if not touch else g.locator('#shot .x').tap()
        r = g.evaluate("()=>({on:__bsd.SHOT.state.on,c:document.body.className,S:!!__bsd.BT.S,setup:!!document.querySelector('#shotCard')&&__bsd.BT.ui==='setup',rules:__bsd.RULES,manual:__bsd.SC.manual})")
        ok(not r['on'] and 'shot' not in r['c'].split() and not r['S'] and r['setup'], f'{at}: not back in the battle screen {r}'); g.evaluate("()=>__bsd.leaveBattle()")
        ok(g.evaluate("()=>[__bsd.snapshot(),localStorage.getItem('bsd.current')]") == was, f'{at}: the open design changed')
        if not touch and not calm:
            ok(g.evaluate("()=>{const f=s=>{const r=__bsd.SHOT.shoot(s).step(0);return [r.kind,r.hits,__bsd.simHash(r.S)].join()};return [5,6,7].every(s=>f(s)===f(s))}"), 'the same seed gives another shot')
            ok(g.evaluate("()=>{const r=__bsd.SHOT.shoot(9);return r.S.set.rules===__bsd.RULES&&r.fired===4&&r.S.ships.slice(1).every(u=>!u.st.fired)}"), 'the shot is not fought by the current rules with four torpedoes')
        print(at, 'done', flush=True); c.close()
    if '--odds' in sys.argv:
        n = int(sys.argv[sys.argv.index('--odds') + 1]); g = b.new_page(); g.set_default_timeout(900000); g.goto((ROOT / 'game' / 'index.html').as_uri()); g.wait_for_function('window.__bsd'); g.evaluate('()=>{__bsd.SC.manual=true}')
        for name, t in (('G7e', 'undefined'), ('G7a', '__bsd.TORPS.de_g7a')):
            out = []
            for i in range(0, n, 25): out += g.evaluate(f"([a,b])=>{{const o=[];for(let s=a;s<b;s++){{const r=__bsd.SHOT.shoot(s*7919+1,{t}).step(0);o.push([r.kind,r.hits])}}return o}}", [i, min(n, i + 25)])
            k = collections.Counter(x[0] for x in out); by = collections.defaultdict(collections.Counter); [by[h].update([x]) for x, h in out]
            print(name, n, 'shots:', ', '.join(f'{q} {100 * k[q] / n:.1f}%' for q in ('miss', 'damaged', 'lost')), '| hits:', {h: dict(by[h]) for h in sorted(by)}, flush=True)
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
