"""Check Lookout school (game/lookout.js): its outlines and marks against the models, and a round of each level.

  python3 tests/check_lookout.py                 fail if an outline, a line or a mark no longer fits, or a round goes wrong
  python3 tests/check_lookout.py --update        draw the outlines again from the models, after a ship was added or changed
  python3 tests/check_lookout.py --pictures DIR  save pictures of every screen too

A dated ship without a recognition line in lookout.js is listed, not failed: she is simply left out of the game until she has one.
"""
import json, os, pathlib, re, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILE, PAGE = ROOT / 'game' / 'lookout.js', (ROOT / 'game' / 'index.html').as_uri()
PICS = pathlib.Path(sys.argv[sys.argv.index('--pictures') + 1]) if '--pictures' in sys.argv else None
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
# draws one dated ship straight from the side, 6 pixels to the meter, with her own small WebGL program
DRAW = r"""([id,s])=>{const B=__bsd,d=B.TEMPLATES.find(t=>t.id===id).make(s),b=B.buildShip(d),M4=B.M4,L=d.hull.L,W=2040,H=480,S=6;B.SC.manual=true;
if(!window.LKG){const c=document.createElement('canvas');c.width=W;c.height=H;const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,antialias:true}),p=gl.createProgram();
 for(const [t,x] of [[gl.VERTEX_SHADER,'#version 300 es\nin vec3 a;in vec4 m0,m1,m2,m3;uniform mat4 M;out float y;void main(){vec4 p=M*(mat4(m0,m1,m2,m3)*vec4(a,1.));y=p.y;gl_Position=vec4(-p.x*12./2040.,p.y*12./480.-1.,p.z/70.,1.);}'],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in float y;out vec4 o;void main(){if(y<0.)discard;o=vec4(1.);}']]){const q=gl.createShader(t);gl.shaderSource(q,x);gl.compileShader(q);gl.attachShader(p,q);}
 ['a','m0','m1','m2','m3'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);window.LKG={c,gl,p,v:gl.createBuffer(),i:gl.createBuffer()};}
const {c,gl,p,v,i}=LKG,I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];gl.viewport(0,0,W,H);gl.useProgram(p);gl.clearColor(0,0,0,0);gl.clear(16640);
const dr=(P,M,inst)=>{if(!P||!P.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(P),gl.STREAM_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(gl.getUniformLocation(p,'M'),false,M||I);
 if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,i);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(inst),gl.STREAM_DRAW);for(let k=1;k<5;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,4,gl.FLOAT,false,80,(k-1)*16);gl.vertexAttribDivisor(k,1);}gl.drawArraysInstanced(gl.TRIANGLES,0,P.length/3,inst.length/20);for(let k=1;k<5;k++){gl.disableVertexAttribArray(k);gl.vertexAttribDivisor(k,0);}}
 else{for(let k=0;k<4;k++)gl.vertexAttrib4f(k+1,...I.slice(k*4,k*4+4));gl.drawArrays(gl.TRIANGLES,0,P.length/3);}};
for(const g of [b.static,b.detail,b.fine])if(g)dr(g.p);for(const x of b.inst||[])if(x.data.length)dr(x.proto.p,null,x.data);
b.turrets.forEach(t=>{const Q=M4.mul(M4.T(t.x,t.y,t.z||0),M4.Ry(t.baseYaw));dr(t.body.p,Q);dr(t.guns.p,M4.mul(Q,M4.T(...t.trun)));});b.radars.forEach(r=>dr(r.geo.p,M4.T(r.x,r.y,r.z)));
const k=document.createElement('canvas');k.width=W;k.height=H;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0);const m=x.getImageData(0,0,W,H),D=m.data;let l=W,r=0,t=H;for(let n=0;n<W*H;n++){const on=D[n*4+3]>90;D[n*4]=D[n*4+1]=D[n*4+2]=0;D[n*4+3]=on?255:0;if(on){const X=n%W,Y=n/W|0;if(X<l)l=X;if(X>r)r=X;if(Y<t)t=Y;}}
x.putImageData(m,0,0);(window.LKM=window.LKM||{})[id+':'+s]={D:Uint8Array.from({length:W*H/4},(_,n)=>{const X=n%(W/2),Y=n/(W/2)|0;return D[(Y*2*W+X*2)*4+3]?1:0}),L,year:d.year};
const o=document.createElement('canvas');o.width=r-l+1;o.height=H-t;o.getContext('2d').drawImage(k,-l,-t);return {L,x:+((l-W/2)/S+L/2).toFixed(2),top:+((H-t)/S).toFixed(2),url:o.toDataURL('image/webp',1)};}"""
# the ships whose outline above the deck fits hers best, other dates of the same ship left out
NEAR = """()=>{const K=Object.keys(LKM),w=1020,h=240-16,o={};const S=(a,b)=>{let i=0,u=0;const A=LKM[a].D,B=LKM[b].D;for(let n=0;n<w*h;n++){const p=A[n],q=B[n];i+=p&q;u+=p|q;}return i/u-Math.min(.12,Math.abs(LKM[a].year-LKM[b].year)*.004);};
const T={};K.forEach((a,i)=>K.slice(i+1).forEach(b=>{if(a.split(':')[0]!==b.split(':')[0])T[a+b]=T[b+a]=S(a,b);}));K.forEach(a=>o[a]=K.filter(b=>T[a+b]!=null).sort((p,q)=>T[a+q]-T[a+p]).slice(0,16).join(' '));return o;}"""
# how far a stored outline is from the model, as a share of the ship's own pixels
DIFF = """async([k,url])=>{const O=__BSD_OUTLINES[k];if(!O)return 1;const load=u=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src=u;}),g=async u=>{const i=await load(u),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height);};
const a=await g('data:image/webp;base64,'+O[4]),b=await g(url);if(Math.abs(a.width-b.width)>2||Math.abs(a.height-b.height)>2)return 1;let d=0,n=0;const w=Math.min(a.width,b.width),h=Math.min(a.height,b.height);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=a.data[(y*a.width+x)*4+3]>90,q=b.data[(y*b.width+x)*4+3]>90;n+=q;d+=p!==q;}return d/n;}"""
# every ring must hold part of the ship, and every bracket must end above something standing on her
MARK = """()=>{const o=[],R=__bsd.LOOK;for(const k in LKM){const l=R.LINE[k];if(!l)continue;const M=LKM[k],at=(f,h)=>{const X=Math.round(510+(f-.5)*M.L*3),Y=Math.round(240-h*3);return X>=0&&X<1020&&Y>=0&&Y<240?M.D[Y*1020+X]:0;};
l.m.forEach((m,i)=>{let n=0,t=0;if(m[0]==='o'){for(let a=-1;a<=1;a+=.04)for(let c=-1;c<=1;c+=.04)if(a*a+c*c<=1){t++;n+=at(m[1]+a*m[3]/M.L,m[2]+c*m[3]);}if(n/t<.02)o.push(k+' mark '+(i+1)+' rings almost nothing');}
else{for(const f of [m[1],m[2]]){let hit=0;for(let q=0;q<=.035;q+=.004)for(let h=6;h<m[3];h+=.5)hit+=at(f+(f===m[1]?q:-q),h);if(hit<3)o.push(k+' mark '+(i+1)+' ends over nothing at '+f);}}});}return o;}"""

def launch(p): return p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=ARGS)
def page(b, w, h, touch):
    c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
    g = c.new_page(); g.set_default_timeout(240000); g.er = []; g.on('pageerror', lambda e: g.er.append(str(e))); g.on('console', lambda m: g.er.append(m.text) if m.type == 'error' and 'net::' not in m.text else None)
    g.goto(PAGE); g.wait_for_function('!!(window.__bsd&&window.__bsd.LOOK)'); g.wait_for_timeout(1200); return c, g

bad = []
with sync_playwright() as p:
    b = launch(p); c, g = page(b, 1000, 700, False); snaps = g.evaluate('__bsd.TEMPLATES.flatMap(T=>T.snaps.map(s=>[T.id,s.s]))'); drawn = {}
    for q in snaps: drawn[':'.join(q)] = g.evaluate(DRAW, q)
    if '--update' in sys.argv:
        near = g.evaluate(NEAR); rows = ',\n'.join(f"'{k}':[{v['L']},{v['x']},{v['top']},'{near[k]}','{v['url'].split(',')[1]}']" for k, v in drawn.items())
        s = FILE.read_text(encoding='utf8'); i = s.index('window.__BSD_OUTLINES = {\n'); FILE.write_text(s[:i] + 'window.__BSD_OUTLINES = {\n' + rows + '\n};\n', encoding='utf8'); print(len(drawn), 'outlines written')
    else:
        for k, v in drawn.items():
            d = g.evaluate(DIFF, [k, v['url']])
            if d > .02: bad.append(f'OUTLINE no longer fits the model: {k} ({d:.0%} off). Run with --update')
        bad += ['MARK ' + m for m in g.evaluate(MARK)]
        no = g.evaluate("Object.keys(LKM).filter(k=>!__bsd.LOOK.LINE[k])")
        if no: print('no recognition line yet, left out:', ', '.join(no))
        bad += g.evaluate("Object.entries(__bsd.LOOK.LINE).filter(([k,l])=>l.no.some(n=>!n)||l.t.length>110).map(([k])=>'LINE without a number for every mark, or too long: '+k)")
        gone = g.evaluate("[...Object.keys(__bsd.LOOK.LINE),...__bsd.LOOK.SAME.flatMap(s=>s[0].split(' ')),...__bsd.LOOK.ALIKE.flat(),...__bsd.LOOK.WATCH.flatMap(w=>(w.fr+' '+w.fo).split(' '))].filter(k=>!LKM[k])")
        bad += [f'UNKNOWN ship named in lookout.js: {k}' for k in gone]
        # a thousand questions a level: one right answer, four choices, nothing offered beside its double
        bad += g.evaluate("""()=>{const R=__bsd.LOOK,o=new Set(),A=R.ans;for(const w of R.WATCH){R.LK.w=w;for(const lv of [1,2,3]){R.LK.r={lv,seen:new Set(),w};for(let i=0;i<400;i++){if(i%10===0)R.LK.r.seen=new Set();const q=R.makeQ();
          if(q.opts.length!==4)o.add('QUESTION with '+q.opts.length+' choices: level '+lv+' '+q.k);if(q.opts.filter(x=>x.ok).length!==1)o.add('QUESTION without one right answer '+q.k);if(new Set(q.opts.map(x=>x.t)).size!==q.opts.length)o.add('QUESTION with a choice twice '+q.k);
          if(lv<3&&new Set(q.opts.map(x=>A(x.k))).size!==4)o.add('QUESTION with two right answers '+q.k);if(lv===1&&new Set(q.opts.map(x=>R.INFO[x.k].nat)).size!==4)o.add('LEVEL 1 with a navy twice '+q.k);if(R.INFO[q.k].paper)o.add('QUESTION about a ship never built '+q.k);
          const s=q.opts.map(x=>x.k),who=s.flatMap(k=>[...new Set((R.SAME.find(m=>m[0].split(' ').includes(k))||[k])[0].split(' ').map(z=>z.split(':')[0]))]);if(lv<3&&new Set(who).size<who.length)o.add('SHIP named in two choices '+s.join(' '));if(lv<3)s.forEach((a,i)=>s.slice(i+1).forEach(b=>{if(R.alike(a,b))o.add('CHOICES too alike '+a+' '+b);}));}}}R.LK.r=null;return [...o];}""")
        # the ships missed come up more often
        n = g.evaluate("""()=>{const k='bsd.lookout',o=localStorage.getItem(k),R=__bsd.LOOK,P=Object.keys(R.INFO).filter(q=>!R.INFO[q].paper),c=()=>{let n=0;for(let i=0;i<6000;i++)if(R.ans(R.pick(P,new Set()))==='yamato')n++;return n;};localStorage.removeItem(k);const a=c();localStorage.setItem(k,JSON.stringify({miss:{yamato:4}}));const b=c();o?localStorage.setItem(k,o):localStorage.removeItem(k);return [a,b];}"""); print('Yamato in 6,000 picks, before and after being missed:', n)
        if n[1] < 4 * n[0]: bad.append('A MISSED ship does not come up more often')
        bad += ['PAGE ERROR ' + e for e in g.er]; c.close()
        for w, h, touch in ((844, 390, True), (390, 744, True), (1440, 900, False)):
            c, g = page(b, w, h, touch); ev = g.evaluate; tag = f'{w}x{h}'
            def pic(n):
                if PICS: PICS.mkdir(parents=True, exist_ok=True); g.screenshot(path=str(PICS / f'{tag}-{n}.png'))
            def ok(n, v):
                if not v: bad.append(f'{tag}: {n}')
            def tap(s):
                e = g.locator(s).first; e.scroll_into_view_if_needed(); e.tap() if touch else e.click(); g.wait_for_timeout(250)
            if g.locator('#turnNo').is_visible(): tap('#turnNo')
            # a design of the player's own: changed, with something to undo
            ev("()=>{const B=__bsd;B.ST.d.meta.name='My own ship';B.ST.d.hull.B=31.5;B.ST.tab='learn';B.renderAll();B.rebuild();B.LN.view='list';B.DF.open=true;}"); g.wait_for_timeout(700)
            # the game lowers its own drawing quality on a slow machine at any time, so that one setting is not compared
            OWN = "()=>{const B=__bsd,c=B.CAM;return JSON.stringify([B.snapshot(),localStorage.getItem('bsd.current'),localStorage.getItem('bsd.saved'),localStorage.getItem('bsd.academy'),{...B.ST.view,quality:0},B.ST.tab,[c.yaw,c.pitch,c.dist,c.tx,c.ty,c.tz,c.fov].map(x=>x==null?x:+x.toFixed(3)),B.ST.undo,B.ST.redo,B.SC.manual,document.querySelector('#view').style.cssText,B.SC.mesh.count])}"
            ev("__bsd.renderAll()"); g.wait_for_timeout(300); own = ev(OWN); g.locator('[data-lookout]').scroll_into_view_if_needed(); pic('lessons'); tap('[data-lookout]'); ok('opens from the lesson list', ev("__bsd.LOOK.on()")); pic('menu')
            BIG = "()=>[...document.querySelectorAll('#lookout button, #lookout label')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect()).filter(r=>r.width<44||r.height<44).length"
            FIT = "()=>{const e=document.querySelector('#lookout'),l=[...e.querySelectorAll('.lkpage,.lkcol')];return document.documentElement.scrollWidth<=innerWidth&&l.every(x=>x.scrollWidth<=x.clientWidth+1)}"
            ok('menu: small buttons', not ev(BIG)); ok('menu: runs off the side', ev(FIT))
            def play(lv):
                tap(f'[data-lk=level][data-v="{lv}"]')
                if lv == 3: pic('3-start'); tap('[data-lk=begin]')
                want = 0
                for n in range(10):
                    g.wait_for_selector('.lkb.opt'); st = ev("({k:__bsd.LOOK.LK.q.k,r:__bsd.LOOK.LK.q.opts.findIndex(o=>o.ok),foe:__bsd.LOOK.LK.q.foe,veil:__bsd.LOOK.LK.q.veil})"); right = n % 3 != 1
                    ok(f'level {lv}: small buttons', not ev(BIG)); ok(f'level {lv}: runs off the side', ev(FIT)); ok(f'level {lv}: the page is lending out the design', json.loads(own)[0] == ev('__bsd.snapshot()'))
                    vis = ev("()=>[...document.querySelectorAll('#lookout .lkb.opt')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})"); ok(f'level {lv}: a choice is off the screen', vis)
                    g.wait_for_timeout(500); 
                    if n < 6: pic(f'{lv}-{n}-ask' + ('-' + st['veil'] if st['veil'] else ''))
                    if lv == 3: tap(f"[data-lk=side][data-v={'fo' if st['foe'] else 'fr'}]")
                    if n == 4:
                        ev("__bsd.LOOK.LK.q.used=99"); g.wait_for_timeout(400); ok(f'level {lv}: time does not run out', ev("document.querySelector('#lookout h2').textContent") == 'Out of time')
                    else: tap(f"[data-lk=name][data-v=\"{st['r'] if right else (st['r'] + 1) % 4}\"]"); want += right
                    g.wait_for_timeout(200); t = ev("document.querySelector('#lookout h2').textContent"); ok(f'level {lv}: said {t}', n == 4 or t == ('✓ Right' if right else '✕ Not her'))
                    g.wait_for_function("()=>{const c=[...document.querySelectorAll('.lksea>canvas,.lkhalf>canvas')],h=document.querySelectorAll('.lkhalf').length;return c.length===(h||1)}"); g.wait_for_timeout(1500 if n < 6 else 200)
                    if n < 6: pic(f'{lv}-{n}-told')
                    ok(f'level {lv}: no way on', ev("()=>{const r=document.querySelector('[data-lk=next]').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.top>0}")); ok(f'level {lv}: answer runs off the side', ev(FIT)); tap('[data-lk=next]')
                g.wait_for_function("__bsd.LOOK.LK.view==='result'"); ok(f'level {lv}: score', ev("document.querySelector('#lookout h2').textContent") == f'{want} of 10'); ok(f'level {lv}: best not saved', ev("JSON.parse(localStorage.getItem('bsd.lookout')).best")[str(lv)] == want); g.wait_for_timeout(400); pic(f'{lv}-result'); tap('.lkx')
            for lv in (1, 2, 3): play(lv)
            tap('[data-lkset=noLimit]'); tap('[data-lkset=left]'); tap('[data-lk=level][data-v="1"]'); g.wait_for_selector('.lkb.opt'); g.wait_for_timeout(500); ok('no time limit still shows a clock', not g.locator('.lktime').count()); pic('no-limit-left'); g.keyboard.press('Control+z'); g.keyboard.press('1'); g.wait_for_timeout(300); ok('key 1 does not answer', ev("__bsd.LOOK.LK.view") == 'told'); g.wait_for_timeout(1500); g.keyboard.press('Escape'); g.wait_for_timeout(200)
            tap('[data-lk=study]'); seen = 0
            for v in ev("[...document.querySelectorAll('.lknav button')].map(b=>b.dataset.v)"): tap(f'.lknav [data-v={v}]'); g.wait_for_timeout(300); seen += g.locator('.lkship').count(); ok(f'study {v}: runs off the side', ev(FIT)); pic(f'study-{v}')
            ok(f'study page has {seen} entries', seen >= ev("new Set(Object.values(__bsd.LOOK.LINE).map(l=>l.first)).size")); g.keyboard.press('Escape'); g.wait_for_timeout(200); pic('menu-after'); tap('[data-lk=close]'); g.wait_for_timeout(900)
            now = ev(OWN)
            if own != now: bad.append(f'{tag}: something of the player\'s was changed: ' + ', '.join(str(i) for i, (x, y) in enumerate(zip(json.loads(own), json.loads(now))) if x != y))
            pic('back'); bad += [f'{tag}: PAGE ERROR {e}' for e in g.er]; c.close()
    b.close()
print('\n'.join(dict.fromkeys(bad)) or 'OK'); sys.exit(bool(bad))
