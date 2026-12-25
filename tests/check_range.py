"""Play the call-for-fire range (gunnery lesson G11) through its own buttons on computer and phone sizes: pass, lose, reload, debrief, replay.
Then let scripted players shoot it, to see how often each way of playing passes.

  python3 tests/check_range.py            the play-through
  python3 tests/check_range.py --players  the scripted players too, 100 tries each (about two minutes)

Run it after a change to the lesson, to Texas of 1944 or to the Cherbourg map. CHROME=path uses another browser.
"""
import os, pathlib, sys
from playwright.sync_api import sync_playwright
G = (pathlib.Path(__file__).resolve().parent.parent / 'game' / 'index.html').as_uri()
def page(p, W=1440, H=900, touch=False):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
    g = b.new_context(viewport={'width':W, 'height':H}, has_touch=touch, is_mobile=touch).new_page(); g.set_default_timeout(600000); g.er = []
    g.on('pageerror', lambda e: g.er.append(str(e))); g.goto(G); g.wait_for_function('!!(window.__bsd&&window.__bsd.makeBattle)'); g.wait_for_timeout(1000); return b, g
JS_PLAY="""(own)=>{const B=__bsd,S=B.BT.S,cf=S.cf,u=S.ships[0],put=o=>{S.orders.push({tick:S.tick,id:0,o});B.cfRead(S)};
 if(own){const o=cf.own[0],f=o.f*Math.PI/180,m=(o.d+170)*.9144,want=[m*Math.sin(f),m*Math.cos(f)];put({k:'cfN',v:10});
  for(let k=0;k<4&&cf.end===null;k++){const L=B.cfLine(S,cf),e=cf.e||[0,0],x=(want[0]-cf.c[0]-e[0])/.9144,y=(want[1]-cf.c[1]-e[1])/.9144;/* on to our own men on purpose, corrected after the first salvo */put({k:'cfAim',a:x*L.s+y*L.c,b:x*L.c-y*L.s});put({k:'cfFire'});for(let i=0;i<110&&cf.end===null;i++)B.simStep(S)}}
 else{let b=null,bs=1e9;for(let a=0;a<6.28;a+=.1)for(let d=3600;d<9500;d+=200){const x=cf.tx+Math.sin(a)*d,y=cf.ty+Math.cos(a)*d;if(S.land.dist(x,y)<2750)continue;const al=cf.own.length?Math.abs(Math.cos(a-cf.own[0].f*Math.PI/180)):0,sc=Math.abs(d-4600)/1000+al*5+Math.hypot(x-u.x,y-u.y)/20000;if(sc<bs){bs=sc;b=[x,y]}}
  put({k:'cfAsk'});put({k:'cfGo',x:b[0],y:b[1]});while(cf.go&&!S.over)B.simStep(S);for(let i=0;i<90;i++)B.simStep(S);
  while(cf.end===null&&!S.over){if(cf.rep&&!cf.rep.used)put({k:'cfRep'});if(cf.rep&&cf.rep.on)put({k:'cfN',v:5});put({k:'cfFire'});for(let i=0;i<70&&cf.end===null;i++)B.simStep(S)}}
 for(let i=0;i<9;i++)B.simStep(S);return [cf.res,cf.used,S.t]}"""
PLAYERS=r"""(async([N,seed0])=>{const B=__bsd,l=B.GUNNERY.find(q=>q.id==='G11'),out={};B.SC.manual=true;
const plans={close_side:{r:4600,side:1,ask:1,cap:.04},close_side_noask:{r:4600,side:1,ask:0,cap:.04},mid_side:{r:6500,side:1,ask:1,cap:.04},close_straight:{r:4600,side:0,ask:1,cap:1},mid_straight:{r:7000,side:0,ask:0,cap:1},stay_put:{r:0,side:0,ask:0,cap:1}};
for(const [name,P] of Object.entries(plans)) for(const i of [0,1,2]){let ok=0,own=0,time=0,sh=0,tot=0,us=[],ts=[],mv=[],same=0;
 for(let k=0;k<N;k++){const seed=(seed0+k*7919)>>>0,shot={seed,rules:B.RULES,orders:[],ticks:0};const S=B.makeBattle(B.gunSpec(l,i,shot),Object.assign(B.gunSet(l),{rules:B.RULES,sight:true}),seed);B.cfRig(S,i);const cf=S.cf,u=S.ships[0];
  const put=o=>{S.orders.push({tick:S.tick,id:0,o});B.cfRead(S)};S.orders.push({tick:0,id:0,o:{k:'hold',v:true}});B.applyOrder(S,u,{k:'hold',v:true});
  if(P.r){let best=null,bs=1e9;const f=cf.own.length?cf.own[0].f*Math.PI/180:0;for(let a=0;a<6.28;a+=.1)for(let d=3600;d<9500;d+=200){const x=cf.tx+Math.sin(a)*d,y=cf.ty+Math.cos(a)*d;if(S.land.dist(x,y)<2750)continue;const al=Math.abs(Math.cos(a-f));const sc=Math.abs(d-P.r)/1000+(P.side&&i?al*5:0)+Math.hypot(x-u.x,y-u.y)/20000;if(sc<bs){bs=sc;best=[x,y]}}put({k:'cfGo',x:Math.round(best[0]),y:Math.round(best[1])});}
  if(P.ask&&i===2)put({k:'cfAsk'});put({k:'cfN',v:P.ten?10:2});let seen=0,arr=!P.r,next=10,n5=0;
  while(!S.over&&cf.end===null&&S.tick<20000){B.simStep(S);S.fx=[];if(!arr&&!cf.go&&u.v<1.5){arr=true;mv.push(S.t);next=S.t+5}
   if(arr&&S.t>=next&&!cf.want&&!cf.eff&&cf.sal.every(q=>q.said)&&!B.cfBlind(S,cf)&&(!P.ask||i<2||cf.asked)){if(cf.rep&&!cf.rep.used)put({k:'cfRep'});if(cf.rep&&cf.rep.on&&!P.ten&&!n5){n5=1;put({k:'cfN',v:5})}
     const rk=B.cfRisk(S);if(rk<=P.cap)put({k:'cfFire'});else {/* shift the aim away */ if(cf.told===0&&cf.own.length&&!S._sh){S._sh=1;put({k:'cfAim',a:300,b:0})} }next=S.t+6}}
  if(cf.res==='done')ok++;else if(cf.res==='own')own++;else {time++;if(cf.res==='shells')sh++}us.push(cf.used);(window.__u=window.__u||{})[name]=(window.__u[name]||[]);window.__u[name][k]=(window.__u[name][k]||0)+(cf.res==='done'?cf.used:99);ts.push(S.t);
  if(k<3){const s={seed,rules:B.RULES,orders:S.orders,ticks:S.tick,i};const q=B.gunStudy(l,i,s);if(q.res===(cf.res||'time')&&q.used===cf.used&&q.close===cf.close)same++;}}
 const med=a=>a.sort((x,y)=>x-y)[a.length>>1]||0;out[name+' '+(i+1)]=`pass ${(ok/N*100).toFixed(0)}%  own ${(own/N*100).toFixed(0)}%  late ${((time-sh)/N*100).toFixed(0)}% empty ${(sh/N*100).toFixed(0)}%  shells ${med(us)}  end ${(med(ts)/60).toFixed(1)} min  arrive ${(med(mv)/60).toFixed(1)}  replay ${same}/${Math.min(3,N)}`;}
for(const n in window.__u)out['all three '+n]='pass '+window.__u[n].filter(v=>v<99).length/N*100+'%  <=36: '+window.__u[n].filter(v=>v<=36).length/N*100+'%  <=30: '+window.__u[n].filter(v=>v<=30).length/N*100+'%';return out})
"""
def play(p,W,H,t):
    b,g=page(p,W,H,t); ev=g.evaluate; bad=[]
    def ok(n,v): print('ok  ' if v else 'FAIL',n); (v or bad.append(n))
    ev("()=>{try{__bsd.homeLeave()}catch(e){}__bsd.lessonStart('G11')}"); g.wait_for_timeout(3000)
    def act(a,w=600):
        r=ev("a=>{const b=document.querySelector(`#lcard [data-lact='${a}']`);if(!b||b.disabled)return false;b.click();return true}",a); g.wait_for_timeout(w); return r
    act('go'); print(ev(JS_PLAY,False)); g.wait_for_timeout(2500); ok('call 1 done',act('next',2500)); act('go')
   
    print(ev(JS_PLAY,True)); g.wait_for_timeout(600); g.wait_for_timeout(2500); ok('lost text',ev("()=>/our own men/.test(document.querySelector('.lmsg').textContent)&&!/Not yet/.test(document.querySelector('.lmsg').textContent)")); ok('again',act('again',2500)); act('go')
    # reload in the middle
    ev("()=>{const B=__bsd,S=B.BT.S;S.orders.push({tick:S.tick,id:0,o:{k:'cfFire'}});B.cfRead(S);for(let i=0;i<60;i++)B.simStep(S)}"); g.wait_for_timeout(300); act('hint',50); ev("()=>window.dispatchEvent(new Event('pagehide'))"); a=ev("()=>{__bsd.BT.paused=true;window.dispatchEvent(new Event('pagehide'));const S=__bsd.BT.S;return [S.tick,S.cf.used,S.cf.told,Math.round(S.cf.pred[0])]}")
    g.reload(); g.wait_for_function('!!(window.__bsd&&window.__bsd.BT&&window.__bsd.BT.S&&window.__bsd.BT.S.cf)'); g.wait_for_timeout(2000); c=ev("()=>{const S=__bsd.BT.S;return [S.tick,S.cf.used,S.cf.told,Math.round(S.cf.pred[0])]}"); print(a,c); ok('reload brings it back',a==c)
    act('carry'); act('restart',2500); act('go'); print(ev(JS_PLAY,False)); g.wait_for_timeout(2500); ok('call 2 done',act('next',2500)); act('go');
    print(ev(JS_PLAY,False)); g.wait_for_timeout(2500)
    while ev("()=>__bsd.LN.run.out&&__bsd.LN.run.out.k==='again'"): act('again',2000); act('go'); print('retry',ev(JS_PLAY,False)); g.wait_for_timeout(2500)
    ok('debrief',act('done',2000)); print(ev("()=>[JSON.parse(localStorage['bsd.academy']||'{}').G11?.st]"))
    ev("()=>document.querySelector('[data-gwatch=now]').click()"); g.wait_for_timeout(3000); ev("()=>{for(let i=0;i<200;i++)__bsd.simStep(__bsd.BT.S)}"); g.wait_for_timeout(800);
    act('unwatch',1500); ev("()=>document.querySelector('[data-lbrief],[data-lleave]')"); ok('replay closed',ev("()=>!document.body.classList.contains('gcall')"))
    ev("()=>document.querySelector('[data-lleave]').click()"); g.wait_for_timeout(1500); ok('left',ev("()=>!__bsd.LN.on"))
    ok('no sideways scroll',ev("()=>document.documentElement.scrollWidth<=innerWidth")); ok('no page errors '+str(g.er[:3]),not g.er); b.close(); return bad

with sync_playwright() as p:
    bad = []
    for n, W, H, t in (('computer', 1440, 900, False), ('phone, sideways', 844, 390, True)): print('--', n); bad += play(p, W, H, t)
    if '--players' in sys.argv:
        b, g = page(p)
        for k, v in g.evaluate(PLAYERS, [100, 33000]).items(): print(f'{k:32}', v)
        b.close()
print('PROBLEMS: ' + ', '.join(bad) if bad else 'OK'); sys.exit(bool(bad))
