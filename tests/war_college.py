"""Fight the war college's stored battles again and compare them with WC_STORED in game/index.html.

  python3 tests/war_college.py            fail if a stored result no longer comes out the same
  python3 tests/war_college.py --update   write the new results into game/index.html (after RULES goes up)

200 battles for each setting of each lesson, in two browsers side by side: about half an hour.
"""
import json, os, pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent.parent / 'game' / 'index.html'
N = 200

def fight(part):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
        g = b.new_page(); g.set_default_timeout(900000); g.goto(PAGE.as_uri()); g.wait_for_function('!!(window.__bsd && window.__bsd.wcFight)')
        g.evaluate('()=>{__bsd.SC.manual=true}'); out = {}
        for i, x, y in g.evaluate('()=>__bsd.WC_LESSONS.flatMap(l=>l.L[1].o().flatMap(([b])=>l.L[0].o().map(([a])=>[l.id,a,b])))'):
            r = [0] * 7
            for s in range(1 + part, N + 1, 2): r = [u + v for u, v in zip(r, g.evaluate('([i,a,b,s])=>__bsd.wcFight(i,a,b,s)', [i, x, y, s]))]
            out.setdefault(i, {})[f'{x}|{y}'] = r; print(part, i, x, y, r, flush=True)
        rules = g.evaluate('()=>__bsd.RULES'); b.close(); return rules, out

with ThreadPoolExecutor(2) as ex: (rules, a), (_, b) = ex.map(fight, (0, 1))
res = {i: {k: [x + y for x, y in zip(a[i][k], b[i][k])] for k in a[i]} for i in a}
line = 'const WC_STORED = {rules:%d, n:%d, res:%s};' % (rules, N, json.dumps(res).replace('"', "'"))
text = PAGE.read_text(encoding='utf8'); old = re.search(r'const WC_STORED = .*;', text).group(0)
if '--update' in sys.argv: PAGE.write_text(text.replace(old, line), encoding='utf8'); print('written')
else: print('OK' if old == line else f'DIFFERENT\n  stored {old}\n  now    {line}'); sys.exit(old != line)
