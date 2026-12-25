"""Walk the refit chapter of USS Texas (game/refit.js), once with the Navy's choices and once with the other ones.

  python3 tests/check_refit.py

Checks the order of the cards, that the what-if tag shows only on a what-if ship, the ship of June 1941 on the 1940 and 1942 cards, the sources, that every card and button fits the screen, and that the player's own design and view come back unchanged.
Set CHROME to a browser path if Playwright's own is not installed.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
bad = []
def ok(c, m):
    if not c: bad.append(m)
STATE = "()=>[__bsd.snapshot(),localStorage['bsd.current'],JSON.stringify(__bsd.ST.view),__bsd.ST.undo.length]"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    for W, H, touch in [(1440, 810, False), (844, 390, True), (390, 744, True)]:
        c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch); g = c.new_page(); g.set_default_timeout(300000); at = f'{W}x{H}'
        g.on('pageerror', lambda e: bad.append(f'{at} PAGE ERROR {e}'))
        g.goto((ROOT / 'game' / 'index.html').as_uri()); g.wait_for_function('window.__bsd'); ev = g.evaluate
        ev("()=>{const B=__bsd;B.SC.manual=true;B.setQuality('low');if(document.body.classList.contains('turn'))document.querySelector('#turnNo').click();B.ST.d=B.TEMPLATES[0].make('1945');B.ST.d.meta.name='Mine';B.ST.view.cut=false;B.ST.base=JSON.parse(JSON.stringify(B.ST.d));B.renderAll();B.rebuild();B.step(1,.05)}")
        press = lambda s: g.locator(s).tap() if touch else g.locator(s).click()
        ok(ev("()=>{const r=document.querySelector('#rfBtn').getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}"), f'{at}: button off the screen')
        was = ev(STATE)
        for other in (False, True):
            press('#rfBtn'); ids, high = [], False
            while len(ids) < 40:
                i = ev("()=>__bsd.REFIT.state.id"); ids.append(i); w = f'{at} {"other" if other else "navy"} {i}'; ev("()=>__bsd.step(1,.05)")
                r = ev("""()=>{const q=s=>document.querySelector(s),b=q('#rfIn').getBoundingClientRect();return {in:b.top>=0&&b.left>=0&&b.bottom<=innerHeight+.5&&b.right<=innerWidth+.5,wide:[...document.querySelectorAll('#rfIn .btn,#rfIn table,#rfIn .op')].some(e=>{const r=e.getBoundingClientRect();return r.left<b.left-.5||r.right>b.right+.5||(e.matches('.btn')&&e.scrollWidth>e.clientWidth+1)}),
                    tag:q('#rfTag').textContent,ops:[...document.querySelectorAll('#rf .op')].map(e=>e.dataset.o),t:q('#rfBody').innerText,know:!!q('#rf [data-r=know]')}}""")
                ok(r['in'], f'{w}: card off the screen'); ok(not r['wide'], f'{w}: something is wider than the card'); ok('undefined' not in r['t'] and 'NaN' not in r['t'], f'{w}: broken text')
                ok(r['tag'] == ('What if: not history' if high and i not in ('michigan', 'lean') else ''), f'{w}: tag {r["tag"]}')
                if i in ('guns40', 'war'): ok(ev("()=>[__bsd.ST.d.meta.snap,__bsd.ST.d.year].join()") == '1941,1941', f'{w}: not the ship of June 1941')
                if r['know']:
                    press('#rf [data-r=know]'); l = ev("()=>[...document.querySelectorAll('#rf .hk a')].map(a=>a.href)"); ok(l and all(x.startswith('https://') for x in l), f'{w}: sources'); ok(not any('wikipedia' in x or 'tapatalk' in x for x in l), f'{w}: weak source')
                if r['ops']:
                    n = ev("k=>__bsd.REFIT.NAVY[k]", i); o = next(x for x in r['ops'] if (x != n) == other); high = high or o != n; press(f'#rf .op[data-o="{o}"]'); continue
                if g.locator('#rf [data-r=end]').count(): press('#rf [data-r=end]'); break
                press('#rf footer .pri')
            ok(('protest' in ids) == other, f'{at}: protest card'); ok(sum(k in ids for k in ['fuel', 'blister', 'guns', 'engine', 'mast', 'air', 'guns40', 'war']) == 8 and ids[-1] == 'lean' and 'michigan' in ids, f'{at}: cards {ids}')
            ok(not ev("()=>__bsd.REFIT.on||document.body.classList.contains('rfon')"), f'{at}: not closed'); ok(ev(STATE) == was, f'{at}: the design, view or undo list changed')
        # giving in to the protest leaves her as she was; keys do not reach the designer; a half-read chapter is remembered
        ev("()=>{const R=__bsd.REFIT;R.open({first:true});const q=s=>document.querySelector('#rf '+s);q('footer .pri').click();for(const o of ['oil','yes','30']){q(`.op[data-o='${o}']`).click();if(o!=='30')q('footer .pri').click()}q('[data-r=drop]').click()}")
        ok(ev("()=>[__bsd.REFIT.state.p.guns,document.querySelector('#rfTag').textContent].join()") == '15,', f'{at}: giving in to the protest'); g.keyboard.press('Control+z'); g.keyboard.press('Escape')
        ok(ev(STATE) == was, f'{at}: a key reached the designer'); ev("()=>__bsd.REFIT.open()"); ok(ev("()=>__bsd.REFIT.state.id") == 'guns+', f'{at}: place not kept'); ev("()=>__bsd.REFIT.close()")
        if not touch:
            # every mix of choices gives a ship that can be drawn, and the Navy's gives the 1927 one
            ok(ev("()=>{const B=__bsd,R=B.REFIT,a=R.design(R.NAVY),b=B.TEMPLATES[0].make('1927');return JSON.stringify(a)===JSON.stringify(b)}"), 'the Navy’s choices do not give the ship of 1927')
            ok(ev("()=>{const B=__bsd,R=B.REFIT;return JSON.stringify(R.design(R.NAVY,'1941'))===JSON.stringify(B.TEMPLATES[0].make('1941'))}"), 'the Navy’s choices do not give the ship of June 1941')
            ok(ev("()=>{const B=__bsd;for(let i=0;i<64;i++){const p={fuel:i&1?'coal':'oil',mast:i&2?'cage':'tripod',blister:i&4?'no':'yes',guns:i&8?'30':'15',engine:i&16?'turbine':'keep',air:i&32?'crane':'cat'};for(const y of ['1927','1941']){const d=B.REFIT.design(p,y),s=B.compute(d);if(!(s.speed>15&&s.range>3000&&s.GM>0.5))return false;if(i<4||y==='1941'&&i<8)B.buildShip(d)}}return true}"), 'a mix of choices gives a broken ship')
            # from the home screen and back
            ev("()=>__bsd.homeShow()"); ev("()=>{window.__f=null;__bsd.REFIT.open({done:f=>window.__f=f})}"); ok(ev("()=>__bsd.REFIT.on&&!document.body.classList.contains('home')"), 'does not open from the home screen'); ev("()=>__bsd.REFIT.close()")
            ok(ev("()=>window.__f===false&&__bsd.HM.on&&document.body.classList.contains('home')&&__bsd.HM.own.d.meta.name==='Mine'"), 'does not go back to the home screen'); ok(ev("()=>localStorage['bsd.current']") == was[1], 'home: the saved design changed')
            # saving fails
            ev("()=>{Storage.prototype.setItem=()=>{throw new Error('full')};__bsd.REFIT.open({first:true});document.querySelector('#rf footer .pri').click()}"); ok(ev("()=>__bsd.REFIT.state.id") == 'fuel', 'stops when saving fails')
        c.close()
    b.close()
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
