import os,sys,time,base64,json
from playwright.sync_api import sync_playwright
town=sys.argv[1]; pre=sys.argv[2]; jobs=json.loads(sys.argv[3])
d=json.load(open(town)); t=open('/home/claude/werk/titel/town.js').read()
for k in ('TOWN','ROADS','CLEAR','LANES','RES'): t=t.replace('__%s__'%k,json.dumps(d[k]))
t=t.replace('__LV__','1')
raw=open('/home/claude/test/stand_02c8a3f.txt').read()
PREP="""()=>{const s=G.S,B=G.BDEF; SIM.isOpen=()=>true; let fg=''; try{Object.defineProperty(SIM,'fogK',{get:()=>0,configurable:true}); fg+='fogK'+SIM.fogK}catch(e){fg+='E'+e} try{ if(window.G36) G36.dunstK=()=>0 }catch(e){fg+='E2'} let add=0; const tpl=s.people.find(p=>p.home!=null)||s.people[0];
 for(const b of s.b){ if(b.betrieb==='leer') b.betrieb='stadt'; b.closed=0; b.ohneWeg=0; const d=B[b.t]; if(d&&d.cap&&tpl&&!s.people.some(p=>p.home===b.id)){ const q={}; for(const k in tpl) if(k[0]!=='_') q[k]=tpl[k]; q.id=900000+add; q.home=b.id; q.st='in'; q.loc=b.id; s.people.push(q); add++; } }
 for(const p of s.people){ p.st='in'; } if(SIM.cars) SIM.cars.length=0; if(SIM.vans) SIM.vans.length=0; return {fg,add,np:s.people.length,cars:(SIM.cars||[]).length,keys:Object.keys(SIM).filter(k=>/bus|car|van|truck|auto|lkw/i.test(k)).join(' ')}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); x=b.new_context(viewport={'width':1280,'height':800},locale='en-US'); g=x.new_page(); err=[]
    # nur im Baecker: Tannen in 8 Groessen und 4 Gruentoenen, rostrote Laubbaeume, leicht versetzte Standorte, offenes Tor am Zaun der Sternwarte
    def tausch(datei,*paare):
        def h(rt):
            t=rt.fetch().text()
            for u,v in paare: assert t.count(u)==1,(datei,t.count(u),u[:60]); t=t.replace(u,v)
            rt.fulfill(body=t,content_type='application/javascript')
        x.route('**/js/'+datei+'*',h)
    tausch('world-art.js',("s = [1, 1.15, 0.9, 1.25][v & 3], H = 36 * s","s = [1, 1.15, 0.9, 1.25, 0.76, 1.32, 1.07, 0.84][v & 7], H = 36 * s"),
        ("BUILD.dead = (v) => {","{ const alt = BUILD.pine, TON = [[1, 1, 1], [1.16, 1.12, 0.86], [0.84, 0.96, 1.12], [0.9, 0.86, 0.84]]; BUILD.pine = v => { const q = [C.needle, C.needle2, C.needle3], t = TON[v >> 3 & 3]; [C.needle, C.needle2, C.needle3] = q.map(c => [c[0] * t[0], c[1] * t[1], c[2] * t[2]]); try { return alt(v); } finally { [C.needle, C.needle2, C.needle3] = q; } }; }\nBUILD.dead = (v) => {"),
        ("const t = pick(v, [[P.laub, P.laub2, P.laubH]","const t = v & 8 ? [P.rost, P.orange, P.senf] : pick(v, [[P.laub, P.laub2, P.laubH]"))
    tausch('render.js',("if (kind === 'pine' || kind === 'rock' || kind === 'bush') return A.model(kind, v & 3);","if (kind === 'pine') return A.model(kind, v & 31); if (kind === 'rock' || kind === 'bush') return A.model(kind, v & 3);"),
        ("? vv | 4 : vv);   /* 48-FEHLER: gepflanzte","? vv | 4 : kind === 'baum' ? vv | v & 8 : vv);   /* 48-FEHLER: gepflanzte"),
        ("mkInst(mo(b.t, b.v || 0, b), b.x, b.y, b, true)","mkInst(mo(b.t, b.v || 0, b), b.x + (b.dx || 0), b.y + (b.dy || 0), b, true)"))
    tausch('art-k2.js',("x += 3.4) m.rod([x, 45.5, 0]","x += 3.4) if (x < 17 || x > 27) m.rod([x, 45.5, 0]"),("m.box(2.5, 45.2, 2.4, 45.5, 45.6, 2.9, mFlat(P.braun), mFlat(P.braun));","for (const [a, b] of [[2.5, 17.2], [27, 45.5]]) m.box(a, 45.2, 2.4, b, 45.6, 2.9, mFlat(P.braun), mFlat(P.braun));"),("gnd(m, 18, 30, 26, 47.5, gravel(622));","gnd(m, 18, 30, 26, 55, gravel(622));"))
    g.on('pageerror',lambda e:err.append(str(e)[:300]))
    g.goto('http://127.0.0.1:8139/spiel/js/slots.js'); g.evaluate("r=>localStorage.setItem('fogwick_v1',r)",raw)
    g.goto('http://127.0.0.1:8139/spiel/index.html'); g.wait_for_function('window.G&&G.S&&window.SIM&&window.FOTO&&window.VIEW&&VIEW.foto',timeout=90000); g.wait_for_timeout(2500)
    print('town',json.dumps(g.evaluate(t),ensure_ascii=False)[:1500],flush=True); g.wait_for_timeout(1000)
    print('people',g.evaluate("()=>{try{DEV.quietly(()=>DEV.addPeople(40))}catch(e){return ''+e} return [G.S.people.length,G.S.b.length]}"),flush=True)
    # Hinteres Seeufer: die Wasserfelder am Bildrand zuschuetten, sonst schneidet der Waldrand den See gerade ab; drei Baeume direkt am Waldrand werden Buesche (ihre Kronen waeren halb verdeckt)
    print('ufer',g.evaluate("()=>{const r=[];for(const [x,y] of [[35,17],[34,18],[33,19],[35,18],[34,19]]){let e='';try{SIM.paint('water_fill',x,y,true)}catch(q){e=''+q} r.push([x,y,SIM.ter(x,y)===SIM.TER.WATER,e])} for(const b of G.S.b) if(b.t==='baum'&&[[38,17],[33,22],[33,23]].some(q=>q[0]===b.x&&q[1]===b.y)){b.t='bush';r.push('bush')} try{G.boot(G.S,false)}catch(e){r.push(''+e)} G.setSpeed(0); return JSON.stringify(r)}"),flush=True); g.wait_for_timeout(1000)
    # Zwergengarten steht auf Strasse B (40/20, 40/21) und trennt sie: wegnehmen, Strasse durchziehen
    print('strasse',g.evaluate("()=>{const r=[],O=SIM.objs,s=G.S; if(window.BESONDER){const bl=BESONDER.blocks; BESONDER.blocks=(x,y)=>x>=40&&x<=41&&y>=20&&y<=21?false:bl.call(BESONDER,x,y)} for(let i=O.length-1;i>=0;i--) if(O[i].bs==='zwerge'){r.push([O[i].x,O[i].y]);s.cut[O[i].n]=1;O.splice(i,1)} const b0=s.b.find(b=>!G.BDEF[b.t].paint); if(b0&&SIM.moveStart(b0)) SIM.moveCancel(); for(const y of [20,21]) try{SIM.paint('road_street',40,y,true)}catch(e){r.push(''+e)} try{SIM.paint('road_w_kies',46,24,true)}catch(e){r.push(''+e)} for(let y=17;y<=23;y++) r.push('40,'+y+':'+SIM.ter(40,y)); for(const x of [45,46,47]) r.push(x+',24:'+SIM.ter(x,24)); r.push(SIM.objs.filter(o=>o.bs==='zwerge').length); return JSON.stringify(r)}"),flush=True); g.wait_for_timeout(1000)
    print('wald',g.evaluate(open('wald.js').read()),flush=True); g.wait_for_timeout(1500)
    for name,o in jobs:
        g.evaluate("z=>{G.setSpeed(0);G.setTime(z)}",o['zeit']); print('prep',g.evaluate(PREP)); g.wait_for_timeout(2500); g.evaluate(PREP)
        t0=time.time()
        r=g.evaluate("""async o=>{const r=await FOTO.machen(o);const u=r.canvas.toDataURL('image/png');return [u,{w:r.w,h:r.h,zoom:r.zoom,hd:r.hd,K:r.K,ms:r.ms,offen:r.offen,zeit:r.zeit}]}""",o)
        open(f'/home/claude/werk/bilder/{pre}_{name}.png','wb').write(base64.b64decode(r[0].split(',')[1])); print(name,r[1],round(time.time()-t0),flush=True)
    if len(sys.argv)>4 and 'tiefe' in sys.argv[4]:   # Tiefenkarte: Baeume hinter Reihe k fehlen
        o=dict(jobs[0][1],zeit=0.5); alle=g.evaluate("()=>{window.ALLE=G.S.b.slice();return 1}")
        for k in (eval(os.environ['TK']) if 'TK' in os.environ else (0,-1,42,44,46,47,48,49,50,51,52,53,54,56,58,60,63)):
            g.evaluate("k=>{G.S.b=ALLE.filter(b=>k<0?b.t!=='sternwarte':!(['pine','baum','bush'].includes(b.t)&&b.x+b.y<k));NACHBOOT();G.setSpeed(0);G.setTime(0.5)}",k); g.evaluate(PREP); g.wait_for_timeout(1200); g.evaluate(PREP)
            r=g.evaluate("async o=>{const r=await FOTO.machen(o);return r.canvas.toDataURL('image/png')}",o); open(f'/home/claude/werk/bilder/{pre}_t{k}.png','wb').write(base64.b64decode(r.split(',')[1])); print('t',k,flush=True)
    if len(sys.argv)>4 and 'masks' in sys.argv[4]:
        O=dict(jobs[0][1],zeit=0.5); g.evaluate("()=>{if(window.ALLE)G.S.b=ALLE.slice();NACHBOOT()}")
        RM="""f=>{const s=G.S; const F=new Function('x','y','return '+f); s.b=s.b.filter(b=>{const d=G.BDEF[b.t]; if(d&&(d.road||/^road/.test(b.t))) return true; return !F(b.x,b.y)}); const O=SIM.objs; for(let i=O.length-1;i>=0;i--) if(F(O[i].x,O[i].y)){s.cut[O[i].n]=1;O.splice(i,1)} NACHBOOT(); G.setSpeed(0); return s.b.length}"""
        def shot(name):
            g.evaluate("z=>{G.setSpeed(0);G.setTime(z)}",0.5); g.evaluate(PREP); g.wait_for_timeout(2500); g.evaluate(PREP)
            r=g.evaluate("""async o=>{const r=await FOTO.machen(o);return r.canvas.toDataURL('image/png')}""",O)
            open(f'/home/claude/werk/bilder/{pre}_{name}.png','wb').write(base64.b64decode(r.split(',')[1])); print(name,flush=True)
        shot('m0'); print(g.evaluate(RM,'y>=29&&x<=39')); shot('m1'); print(g.evaluate(RM,'y>=29&&x>=41')); shot('m2'); print(g.evaluate(RM,'y<=27&&y>=16&&x>=41')); shot('m3')
    print(err[:8]); b.close()
