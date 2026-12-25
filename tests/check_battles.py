"""Fight a fixed set of battles and compare how each ends with tests/battles.json.

  python3 tests/check_battles.py            fail if any battle ends differently
  python3 tests/check_battles.py --update   rewrite the record after an intended change
  python3 tests/check_battles.py --game DIR use another copy of the game folder

Every battle is also replayed from its own recording, which must end the same.
A different ending means a change reached the battle rules or a ship's figures.
"""
import json, os, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
RECORD = ROOT / 'tests' / 'battles.json'
GAME = pathlib.Path(sys.argv[sys.argv.index('--game') + 1]).resolve() if '--game' in sys.argv else ROOT / 'game'
PAIRS = [['texas:1914', 'bayern:1916', 'noon'], ['washington:1942', 'bismarck:1941', 'noon'], ['warspite:1937', 'kongo:1937', 'dusk'],
         ['yamato:1941', 'southdakota:1942', 'night'], ['cavour:1937', 'hood:1941', 'noon'], ['texas:1945', 'scharnhorst:1943', 'night'], ['courbet:1913', 'moltke:1916', 'noon']]
JOBS = [{'sc': s, 'lv': l, 'seed': k} for s in ('jutland', 'denmark', 'surigao', 'guadalcanal', 'riverplate', 'cherbourg') for l in ('simple', 'standard', 'full') for k in (11, 12)] \
     + [{'pair': p, 'lv': l, 'seed': 21} for p in PAIRS for l in ('standard', 'full')] \
     + [{'sc': s, 'lv': l, 'seed': k} for s in ('victorious', 'arkroyal', 'forcez', 'yamato45', 'april1918') for l in ('simple', 'standard', 'full') for k in (11, 12)]
JS = """(j)=>{const B=__bsd;B.SC.manual=true;const tpl=r=>{const [i,s]=r.split(':');return B.TEMPLATES.find(t=>t.id===i).make(s);};
const sc=j.sc?B.scenarioSpec(j.sc,'A'):B.customSpec({A:[tpl(j.pair[0])],B:[tpl(j.pair[1])],bearing:40,range:16000,courseA:90,courseB:100,speedA:18,speedB:18,light:j.pair[2],sea:1,vis:22000,training:{A:'regular',B:'regular'}});
const S=B.makeBattle(sc,Object.assign({},B.LEVELS[j.lv],{rules:B.RULES,sight:true}),j.seed);while(!S.over&&S.tick<20000)B.simStep(S);
const h=B.simHash(S),R=B.replayBattle(JSON.parse(JSON.stringify(B.replayRecord(S))));
return {end:h,replay:B.simHash(R)===h,minutes:+(S.t/60).toFixed(1),sunk:S.ships.filter(u=>u.sunk||u.sinking).map(u=>u.name)};}"""

name = lambda j: (j.get('sc') or ' v '.join(j['pair'])) + f" {j['lv']} seed {j['seed']}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_page(); g.set_default_timeout(900000); errors = []
    g.on('pageerror', lambda e: errors.append(str(e)))
    g.goto((GAME / 'index.html').as_uri()); g.wait_for_function('!!(window.__bsd && window.__bsd.makeBattle)')
    now = {name(j): g.evaluate(JS, j) for j in JOBS}; b.close()

problems = [f'PAGE ERROR {e}' for e in errors] + [f'REPLAY differs: {k}' for k, v in now.items() if not v.pop('replay')]
if '--update' in sys.argv: RECORD.write_text(json.dumps(now, indent=1, ensure_ascii=False) + '\n', encoding='utf8')
else:
    old = json.loads(RECORD.read_text(encoding='utf8'))
    problems += [f'ENDS DIFFERENTLY: {k}' for k in now if old.get(k) != now[k]]
print(len(now), 'battles fought and replayed'); print('\n'.join(problems) or 'OK')
sys.exit(bool(problems))
