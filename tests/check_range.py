"""Play the fire support practice range through its real buttons, on a computer and on a phone held sideways, and test its rules.

  python3 tests/check_range.py              run it
  python3 tests/check_range.py --shots DIR  also save pictures

Rules tested on fixed seeds: a replay ends the same, no shell falls outside the oval shown before the salvo, and none reaches our own men
while the oval is clear of the line. An emulated phone: it does not test Safari, a real screen or frame rate.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright
G = (pathlib.Path(__file__).resolve().parent.parent / 'game' / 'index.html').as_uri()
SHOTS = pathlib.Path(sys.argv[sys.argv.index('--shots') + 1]) if '--shots' in sys.argv else None
if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True)
bad = []
def ok(n, v):
    print(('ok   ' if v else 'FAIL ') + n)
    if not v: bad.append(n)
RULES = """(lv)=>{const B=__bsd;let out=0,over=0,rep=0,won=0,n=0;for(let k=0;k<30;k++){const S=B.makeBattle(B.CALL.spec(500+k),Object.assign({},B.LEVELS[lv],{rules:B.RULES,sight:true}),900+k),C=S.call,u=S.ships[C.id],T=S.fort,o=q=>{S.orders.push({tick:S.tick,id:u.id,o:q});B.applyOrder(S,u,q)};
o({k:'callTake'});o({k:'callSafe',v:1});o({k:'speed',v:21});let there=false;while(!S.over&&S.tick<9000){const r=Math.hypot(T.x-u.x,T.y-u.y),b=Math.atan2(T.x-u.x,T.y-u.y)*180/Math.PI;
if(!there&&S.tick%20===0){if(r>6000)o({k:'course',v:(b+360)%360});else{there=true;o({k:'course',v:(b+(S.sc.call.n<180?270:90))%360});o({k:'speed',v:5})}}
if(there&&S.tick%10===0&&!C.trig&&!C.effect&&!C.silent&&!C.air&&!C.rep.length){if(C.hand&&C.P)o({k:'callAdj',r:C.want[0]-C.in[0],a:C.want[1]-C.in[1]});o(C.good?{k:'callEffect'}:{k:'callFire',n:2});if(C.ask)o({k:'callNo'})}
const q=B.CALL.oval(S),c=q.c.slice(),M=q.M,had=S.shells.length;B.simStep(S);for(const s of S.shells)if(s.t0===S.t-.5){n++;const x=s.x1-T.x-c[0],y=s.y1-T.y-c[1],d=M[0]*M[2]-M[1]*M[1];if(Math.sqrt((M[2]*x*x-2*M[1]*x*y+M[0]*y*y)/d)>3.05)out++;}}
if(C.own)over++;if(C.done==='won')won++;const h=B.simHash(S);if(B.simHash(B.replayBattle(JSON.parse(JSON.stringify(B.replayRecord(S)))))!==h)rep++;}return {n,out,over,rep,won}}"""
CLEAR = "s=>{const v=e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(e).visibility!=='hidden'?r:null},l=[...document.querySelectorAll(s)].map(e=>[e.id||e.dataset.cg||e.dataset.hx||e.className,v(e)]).filter(q=>q[1]),out=[];for(let i=0;i<l.length;i++){const a=l[i][1];if(a.left<-1||a.top<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)out.push(l[i][0]+' off screen');for(let j=i+1;j<l.length;j++){const b=l[j][1];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)out.push(l[i][0]+' over '+l[j][0])}}return out}"
PARTS = {'pc': '#hxMe,#cgSay,#cgMap,#hxMap,#hxLog,#hxHelm,#cgBar,#hxMicro,#cgAdj', 'phone': '#hxMe,#cgSay,#cgMap,#hxTime,#hxPad,#cgBar button,#cgAdj,#hxGun .g'}
def play(b, kind, w, h, level):
    t = kind == 'phone'; c = b.new_context(viewport={'width': w, 'height': h}, has_touch=t, is_mobile=t); g = c.new_page(); g.set_default_timeout(240000); er = []; g.on('pageerror', lambda e: er.append(str(e)))
    g.goto(G); g.wait_for_function('!!(window.__bsd&&window.__bsd.makeBattle)'); g.wait_for_timeout(900); ev = g.evaluate; tag = f'{kind} {w} {level}: '
    def shot(n):
        if SHOTS: g.wait_for_timeout(500); g.screenshot(path=str(SHOTS / f'{kind}_{w}_{level}_{n}.png'))
    def press(sel):
        r = ev("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,q=document.elementFromPoint(x,y);return [x,y,e.contains(q)||q===e]}", sel)
        if not r: return ok(tag + 'button there: ' + sel, False)
        if not r[2]: ok(tag + 'button not covered: ' + sel, False)
        (g.touchscreen.tap if t else g.mouse.click)(r[0], r[1]); g.wait_for_timeout(500)
    clear = lambda n: (lambda l: ok(tag + f'nothing overlaps, {n} {l or ""}', not l))(ev(CLEAR, PARTS[kind]))
    # quick: run the rules without drawing until something is true
    run = lambda cond, n=4000: ev("([c,n])=>{const B=__bsd,S=B.BT.S,f=new Function('S','C','B','return '+c);let k=0;while(!S.over&&k<n&&!f(S,S.call,B)){B.simStep(S);k++}B.BT.lastUI=0;return f(S,S.call,B)}", [cond, n])
    ev("()=>{__bsd.enterBattle();__bsd.BT.setup.mode='call';__bsd.BT.setup.seed=7;__bsd.renderBattlePanel(true)}"); shot('0_setup'); ev(f"()=>document.querySelector('[data-bpreset={level}]').click()"); ev("()=>document.querySelector('#bStart').click()"); g.wait_for_timeout(1200)
    ok(tag + 'the call waits, time stands still', ev("!!document.querySelector('#cgCard.on')&&__bsd.BT.paused")); shot('1_card'); press('[data-cg=take]'); ok(tag + 'call taken', ev("__bsd.BT.S.call.on&&!__bsd.BT.paused")); ev("()=>{__bsd.BT.paused=true}"); clear('at the start'); shot('2_start')
    press('[data-cg=fire]'); ok(tag + 'asks before firing over our own men', ev("!!__bsd.BT.S.call.ask&&__bsd.BT.S.call.left===30&&!!document.querySelector('#cgAsk.on')")); shot('3_ask'); press('[data-cg=no]'); ok(tag + 'held', ev("!__bsd.BT.S.call.ask&&!__bsd.BT.S.call.trig"))
    ev("()=>{const B=__bsd,S=B.BT.S,u=S.ships[0],T=S.fort;B.command('course',(Math.atan2(T.x-u.x,T.y-u.y)*180/Math.PI+360)%360);B.command('speed',21);B.BT.paused=true}"); run("Math.hypot(S.fort.x-S.ships[0].x,S.fort.y-S.ships[0].y)<6000"); ev("()=>{const B=__bsd,S=B.BT.S,u=S.ships[0],T=S.fort;B.command('course',(Math.atan2(T.x-u.x,T.y-u.y)*180/Math.PI+(S.sc.call.n<180?270:90))%360);B.command('speed',5);B.BT.paused=true}"); run("Math.abs(S.ships[0].turn)<.05"); g.wait_for_timeout(500)
    if ev("__bsd.CALL.oval(__bsd.BT.S).clear<=0"): press('[data-cg=safe]'); ok(tag + 'safe side clears the line', ev("__bsd.CALL.oval(__bsd.BT.S).clear>0"))
    ev("()=>{__bsd.BT.paused=true}"); shot('4_close')
    for k in range(12):
        if ev("__bsd.BT.S.over||__bsd.BT.S.call.good"): break
        press('[data-cg=fire]'); ev("()=>{__bsd.BT.paused=true}"); run("C.salvos>%d&&!C.air&&!C.rep.length" % k, 400); g.wait_for_timeout(500)
        if k == 0: ok(tag + 'spotter answers', ev("__bsd.BT.S.call.say.who==='Shore party'&&!!__bsd.BT.S.call.say.text")); clear('while correcting'); shot('5_correct')
        if level == 'full':
            for i, (neg, pos) in enumerate((('left', 'right'), ('drop', 'add'))):
                for _ in range(20):
                    d = ev("i=>{const C=__bsd.BT.S.call;return C.want[i]-C.in[i]}", i)
                    if not d: break
                    press(f'[data-cg={pos if d > 0 else neg}]')
            ok(tag + f'correction {k + 1} entered', ev("(()=>{const C=__bsd.BT.S.call;return C.want[0]===C.in[0]&&C.want[1]===C.in[1]})()"))
    ok(tag + 'spotter satisfied', ev("__bsd.BT.S.call.good")); press('[data-cg=effect]'); ev("()=>{__bsd.BT.paused=true}"); ok(tag + 'firing for effect', ev("__bsd.BT.S.call.effect")); run("C.air>3", 200); g.wait_for_timeout(500); shot('6_effect')
    press('[data-cg=check]'); ok(tag + 'check fire stops the guns', ev("!__bsd.BT.S.call.effect")); n = ev("__bsd.BT.S.call.left"); run("false", 120); ok(tag + 'no gun fires after it', ev("__bsd.BT.S.call.left") == n)
    if not t: g.keyboard.press('2'); g.wait_for_timeout(300); g.keyboard.press('h'); g.wait_for_timeout(300); ok(tag + 'keys 2 and H', ev("(()=>{const l=__bsd.BT.S.orders.slice(-2).map(o=>o.o.k);return l[0]==='callEffect'&&l[1]==='callCheck'||__bsd.BT.S.over})()"))
    press('#hxTime [data-hx=more]') if t else None; press('[data-hx=map]'); g.wait_for_timeout(500); shot('7_plot'); press('#hxX')
    ev("()=>{const B=__bsd,S=B.BT.S,C=S.call,u=S.ships[0];let k=0;while(!S.over&&k++<4000){if(!C.effect&&!C.trig&&!C.air&&!C.silent&&k%10===0){B.CALL.act(C.good?'effect':'fire');if(C.ask)B.CALL.act('yes')}B.simStep(S)}B.BT.paused=false}"); g.wait_for_timeout(600)
    ev("()=>{const B=__bsd;B.BT.ui='aar';B.renderBattlePanel(true)}"); g.wait_for_timeout(500); shot('8_report'); ok(tag + 'report', ev("document.querySelector('#bbody h2').textContent==='Exercise report'"))
    ev("()=>document.querySelector('#bReplay').click()"); g.wait_for_timeout(1500); ok(tag + 'replay runs, no orders offered', ev("!!__bsd.BT.replay&&!document.querySelector('#cgCard.on')&&!document.querySelector('#cgBar button')"))
    ev("()=>{const B=__bsd;B.leaveBattle();B.enterBattle();B.startBattle(B.scenarioSpec('cherbourg','A'),Object.assign({},B.LEVELS.standard),11)}"); g.wait_for_timeout(1500); ok(tag + 'Cherbourg afterwards has its own screen', ev("!document.body.classList.contains('bcall')&&!document.querySelector('#cgBar')&&!!document.querySelector('#hxBar button')&&!__bsd.BT.S.call"))
    ok(tag + f'no page errors {er or ""}', not er); c.close()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_page(); g.set_default_timeout(600000); g.goto(G); g.wait_for_function('!!(window.__bsd&&window.__bsd.makeBattle)')
    for lv in ('simple', 'standard', 'full'):
        r = g.evaluate(RULES, lv); ok(f"rules {lv}: {r['won']} of 30 won, {r['n']} shells", not (r['out'] or r['over'] or r['rep']) and r['won'] > 15)
    g.close(); play(b, 'pc', 1440, 900, 'standard'); play(b, 'phone', 844, 390, 'standard'); play(b, 'phone', 750, 342, 'full'); play(b, 'pc', 1280, 720, 'full'); b.close()
sys.exit(bool(bad))
