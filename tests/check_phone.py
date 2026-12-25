"""Play the game with fingers on a phone held sideways (750 x 342): two thumbs at once, pinch, plot, fleet, turning the phone, lessons.

  python3 tests/check_phone.py

An emulated phone: it does not test Safari, a real screen or frame rate.
"""
import sys,pathlib
from playwright.sync_api import sync_playwright
G=(pathlib.Path(__file__).resolve().parent.parent/'game'/'index.html').as_uri()
def ctx(b,W,H):
    c=b.new_context(viewport={'width':W,'height':H},screen={'width':min(W,H),'height':max(W,H)},has_touch=True,is_mobile=True)
    g=c.new_page(); g.set_default_timeout(240000); g.er=[]; g.on('pageerror',lambda e:g.er.append(str(e)))
    g.goto(G); g.wait_for_function('!!(window.__bsd&&window.__bsd.makeBattle)'); g.wait_for_timeout(1200); return c,g
def tap(g,sel,w=700):
    r=g.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);if(!e)return null;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",sel)
    if not r: print('  MISSING',sel); return
    g.touchscreen.tap(*r); g.wait_for_timeout(w)
def launch(p): return p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
with sync_playwright() as p:
    b=launch(p); c,g=ctx(b,750,342); cdp=c.new_cdp_session(g); bad=[]
    def ok(n,v):
        print(('ok   ' if v else 'FAIL ')+n)
        if not v: bad.append(n)
    ev=g.evaluate
    ctr=lambda s: ev("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",s)
    def touch(t,pts): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts.items()]}); g.wait_for_timeout(250)
    ORD="()=>(__bsd.BT.S.orders||[]).map(o=>JSON.stringify(o))"
    def new(sc='denmark',lv='standard'):
        ev("([s,l])=>{const B=__bsd;if(!B.BT.active)B.enterBattle();B.startBattle(B.scenarioSpec(s,'A'),Object.assign({},B.LEVELS[l]),11)}",[sc,lv]); g.wait_for_timeout(900); tap(g,'[data-hx=hint]',700) if ev("!!document.querySelector('#hxHint:not([hidden])')") else None
    new(); ok('pointer never held as a mouse',not ev("__bsd.HX.locked"))
    held="()=>[...__bsd.HX.held]"
    L,R,F,U=ctr('#hxPad .l'),ctr('#hxPad .r'),ctr('#hxGun .f'),ctr('#hxPad .u')
    touch('touchStart',{1:L}); ok('rudder held to port',ev(held)==['left'])
    n=len(ev(ORD)); sea=(400,180); touch('touchStart',{1:L,2:sea}); y0=ev("__bsd.CAM.yaw")
    for k in range(1,6): touch('touchMove',{1:L,2:(400+k*20,180)})
    ok('second finger looks around',abs(ev("__bsd.CAM.yaw")-y0)>.2); touch('touchMove',{1:L}); ok('rudder still held after it lifts',ev(held)==['left'])
    touch('touchStart',{1:L,3:F}); touch('touchMove',{1:L}); fires=[o for o in ev(ORD) if '"fire"' in o]; ok('fire while steering, once',len(fires)==1); ok('rudder still held after firing',ev(held)==['left'])
    touch('touchMove',{1:R}); ok('thumb slides to starboard',ev(held)==['right']); touch('touchEnd',{}); ok('let go: rudder free',ev(held)==[])
    v=ev("()=>__bsd.BT.S.ships[__bsd.BT.sel].ordV"); D='#hxPad .d'; tap(g,D,500); tap(g,D,500); q=[o for o in ev(ORD) if '"speed"' in o]; ok(f'two slower taps give two orders ({len(q)})',len(q)==2)
    # one long press gives one step
    touch('touchStart',{1:U}); g.wait_for_timeout(900); touch('touchEnd',{}); q2=[o for o in ev(ORD) if '"speed"' in o]; ok('long press is one step',len(q2)==3)
    # bar toggles once
    tap(g,'#hxBar [data-hx=s4]',500); ok('smoke once',len([o for o in ev(ORD) if '"smoke"' in o])==1)
    # tap an enemy plate
    tap(g,'#hxGun .g',1800); ok('gun view on',ev("document.body.classList.contains('bglass')")); m=ev("__bsd.BT.look.mag"); tap(g,'#hxGun .p',500); ok('power changes',ev("__bsd.BT.look.mag")>m); 
    m=ev("__bsd.BT.look.mag"); touch('touchStart',{1:(340,150),2:(400,150)}); [touch('touchMove',{1:(340-k*8,150),2:(400+k*8,150)}) for k in range(1,6)]; touch('touchEnd',{}); ok('pinch changes power',ev("__bsd.BT.look.mag")!=m); tap(g,'#hxGun .g',900); ok('gun view off',not ev("document.body.classList.contains('bglass')"))
    d=ev("__bsd.CAM.dist"); touch('touchStart',{1:(340,150),2:(400,150)}); [touch('touchMove',{1:(340-k*8,150),2:(400+k*8,150)}) for k in range(1,6)]; touch('touchEnd',{}); ok('pinch zooms the ship',ev("__bsd.CAM.dist")<d)
    tap(g,'#bMini',700); ok('small plot opens the large one',ev("!!__bsd.BT.plotBig")); z=ev("__bsd.BT.plotZoom"); tap(g,'#hxZ button',400); ok('plot zoom button',ev("__bsd.BT.plotZoom")>z); z=ev("__bsd.BT.plotZoom"); touch('touchStart',{1:(340,150),2:(400,150)}); [touch('touchMove',{1:(340-k*8,150),2:(400+k*8,150)}) for k in range(1,6)]; touch('touchEnd',{}); ok('plot pinch',ev("__bsd.BT.plotZoom")>z); tap(g,'#hxX',500); ok('plot closes',not ev("!!__bsd.BT.plotBig"))
    tap(g,'#hxMe',600); ok('own name opens the fleet',ev("document.body.dataset.bwin")=='fleet'); s0=ev("__bsd.BT.sel"); tap(g,'#bbody .fleet:not(.cur)',600); ok('another ship commanded',ev("__bsd.BT.sel")!=s0); tap(g,'#bbody [data-hx=close]')
    # turning the phone in battle
    ev("__bsd.BT.paused=false"); g.set_viewport_size({'width':390,'height':744}); g.wait_for_timeout(700); ok('upright: asked to turn, battle waits',ev("document.body.classList.contains('turn')&&__bsd.BT.paused")); g.set_viewport_size({'width':750,'height':342}); g.wait_for_timeout(700); ok('sideways again: battle goes on',ev("!document.body.classList.contains('turn')&&!__bsd.BT.paused&&document.body.classList.contains('pland')"))
    new('guadalcanal','full'); tap(g,'#hxGun .g',1800); tap(g,'#hxGun .n',800); ok('Mark lays the guns on Full',ev("document.querySelector('#hxMsg').textContent").startswith('Guns on'))
    ev("__bsd.leaveBattle()"); g.wait_for_timeout(800)
    ev("__bsd.lessonStart('D1')"); g.wait_for_timeout(1500); tap(g,'#strip .stat.pick',800); ok('lesson D1 takes a tap on the figures',ev("document.querySelector('#lcard .note').textContent").startswith('1 of')); ev("__bsd.lessonLeave()"); g.wait_for_timeout(600)
    ev("__bsd.lessonStart('D3')"); g.wait_for_timeout(1500); ev("__bsd.lessonLeave()"); g.wait_for_timeout(600)
    ev("__bsd.lessonStart('G1')"); g.wait_for_timeout(1500); tap(g,'[data-lact=go]',1500); r=ev("()=>{const c=document.querySelector('#bplot').getBoundingClientRect();return [c.x,c.y,c.width,c.height]}"); print(r)
    ok('no page errors '+str(g.er),not g.er); b.close()
sys.exit(bool(bad))
