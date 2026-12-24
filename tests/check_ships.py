"""Build every dated ship and compare it with tests/ships.json.

  python3 tests/check_ships.py            fail if any ship differs from the record
  python3 tests/check_ships.py --update   rewrite the record after an intended change

A changed ship prints as MODEL (3D shape) or FIGURES (speed, weight, cost...).
Set CHROME to a browser path if Playwright's own is not installed.
"""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
RECORD = ROOT / 'tests' / 'ships.json'
JS = """()=>{const B=__bsd,o={};B.SC.manual=true;
const H=b=>{let bad=0,n=0,h=0;const seen=new Set();const walk=(x,d)=>{if(!x||typeof x!=='object'||seen.has(x)||d>6)return;seen.add(x);
 if(Array.isArray(x)||ArrayBuffer.isView(x)){if(typeof x[0]==='number'){for(let i=0;i<x.length;i++){const v=x[i];if(!Number.isFinite(v))bad++;h=(h*31+Math.round((v||0)*1000))|0;n++;}return;}for(const y of x)walk(y,d+1);return;}
 for(const k in x)if(k!=='proto')walk(x[k],d+1);};walk(b,0);return {n,h,bad};};
const add=(T,s)=>{const d=T.make(s.s),c=B.compute(d);o[T.id+' '+s.s]={model:H(B.buildShip(d)),figures:Object.fromEntries(['standard','speed','range','GM','cost','crew','acc'].map(k=>[k,+c[k].toFixed(3)]))};};
for(const T of B.TEMPLATES)for(const s of T.snaps)add(T,s);
return {ships:o,battle:typeof B.simStep==='function'||!!B.BT};}"""

with sync_playwright() as p:
    exe = os.environ.get('CHROME')
    b = p.chromium.launch(executable_path=exe or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_page(); errors = []
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.goto((ROOT / 'game' / 'index.html').as_uri())
    g.wait_for_function('window.__bsd', timeout=120000)
    g.set_default_timeout(600000)
    r = g.evaluate(JS); b.close()

now, problems = r['ships'], [f'PAGE ERROR {e}' for e in errors]
if not r['battle']: problems.append('battle.js did not load')
problems += [f'BAD NUMBERS {k}' for k, v in now.items() if v['model']['bad']]
if '--update' in sys.argv:
    RECORD.write_text(json.dumps(now, indent=1, sort_keys=True, ensure_ascii=False) + '\n', encoding='utf8')
else:
    old = json.loads(RECORD.read_text(encoding='utf8'))
    problems += [f'MISSING {k}' for k in old if k not in now] + [f'NEW, not in the record {k}' for k in now if k not in old]
    for k in old.keys() & now.keys():
        problems += [f'{part.upper()} changed: {k}' for part in ('model', 'figures') if old[k][part] != now[k][part]]
print(len(now), 'dated ships built'); print('\n'.join(sorted(problems)) or 'OK')
sys.exit(bool(problems))
