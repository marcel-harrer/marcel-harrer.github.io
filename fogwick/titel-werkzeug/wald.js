()=>{ // Wald, Waldweg und Sternwarte rund um die Titelstadt (nur im Baecker, nicht im Spiel)
 const s=G.S,B=G.BDEF,T=SIM.TER,r={}; const hs=(x,y,k)=>{let h=(x*374761393+y*668265263+k*1013904223)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
 if(window.VIERTEL) VIERTEL.insts=()=>[]; if(window.ORTSSCHILD) ORTSSCHILD.inst=()=>null;   /* keine Schilder am Bildrand */
 const vn=(x,y,k)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,q=t=>t*t*(3-2*t),a=hs(X,Y,k),b=hs(X+1,Y,k),c=hs(X,Y+1,k),d=hs(X+1,Y+1,k);return a+(b-a)*q(f)+(c-a)*q(g)+(a-b-c+d)*q(f)*q(g)};
 s.gebiete=GEBIET.list().filter(a=>!a.ring).map(a=>a.id);
 const FREI=[[36,15,40,20]];                                                      /* Lichtung der Sternwarte */
 const rand=(x,y)=>54.2+(vn(x/3,y/3,7)-0.5)*3.4, tief=(x,y)=>y<=14?Math.max(0.4+(14-y)*1.2+(vn(x/3,y/3,9)-0.5)*0.7,rand(x,y)-(x+y)):rand(x,y)-(x+y);   /* >0 = im Wald */
 const weg=b=>{const d=B[b.t],w=(d&&d.w)||1,h=(d&&d.h)||1;return tief(b.x+(w-1)/2,b.y+(h-1)/2)>-0.6&&b.x+b.y>24||['sparkasse'].includes(b.t)||(b.t==='baum'&&b.x>=30&&b.x<=34&&b.y>=31&&b.y<=33)||(b.x+w>36&&b.x<=40&&b.y+h>15&&b.y<=19)};
 r.weg=s.b.filter(b=>weg(b)).map(b=>b.t).join(' ').slice(0,300); s.b=s.b.filter(b=>!weg(b));
 const O=SIM.objs; for(let i=O.length-1;i>=0;i--){const o=O[i]; if(o.bs!=='zwerge'&&tief(o.x,o.y)>-1||(o.x>=36&&o.x<=39&&o.y>=16&&o.y<=20)){s.cut[o.n]=1;O.splice(i,1)}}
 try{G.boot(s,false)}catch(e){r.b1=''+e} G.setSpeed(0);
 const strasse=(x,y)=>y===15&&x>=30||x===40, ter=(x,y)=>SIM.ter(x,y); let ab=0;
 for(let y=1;y<34;y++)for(let x=8;x<66;x++) if(tief(x,y)>-0.5&&!strasse(x,y)&&x+y<53){const k=ter(x,y); if(k===T.STREET||k===T.CROSS||k===T.DIRT||k===T.COBBLE) try{SIM.paint('road_remove',x,y,true);ab++}catch(e){}}
 r.ab=ab; for(const [x,y] of [[30,20],[30,19],[30,18],[29,18],[29,17],[29,16],[29,15],[29,14],[28,14],[28,13],[28,12]]) try{SIM.paint('road_dirt',x,y,true)}catch(e){}
 for(const x of [39,38]) try{SIM.paint('road_w_kies',x,19,true)}catch(e){r.k=''+e}
 const st=DEV.putB('sternwarte',37,16); r.st=st?[st.id,st.lv,(B.sternwarte.lvs||[]).length]:null; if(st){st.closed=0;st.v=1;st.betrieb='stadt';st.lv=Math.max(4,(B.sternwarte.lvs||[]).length)}
 const mus=t=>s.b.find(b=>b.t===t), tpl={}; for(const t of ['pine','baum','bush','flowers']) tpl[t]=JSON.stringify(mus(t)||null); let id=7e5,n={};
 const belegt=(x,y)=>s.b.some(b=>{const d=B[b.t]||{};return x>=b.x&&x<b.x+(d.w||1)&&y>=b.y&&y<b.y+(d.h||1)}), F=(x,y)=>FREI.some(f=>x>=f[0]&&x<=f[2]&&y>=f[1]&&y<=f[3]);
 const LUECKE=[[27,25,1.2],[39,12.4,1.6]], laub=new Map(), frei=new Set();
 for(const [k,d] of [-3,1,5,12,26,30,34].entries()){ let best=null; for(let y=4;y<34;y++){const x=y+d,t=tief(x,y); if(t>0.2&&t<3&&ter(x,y)===T.GRASS&&!belegt(x,y)&&(!best||t<best[2])) best=[x,y,t]} if(best){laub.set(best[0]+','+best[1],k); for(const [a,b] of [[1,0],[0,1],[1,1],[2,1],[1,2]]) frei.add((best[0]+a)+','+(best[1]+b))} }
 const neu=(k,x,y,v,dx,dy)=>{const b=JSON.parse(tpl[k]); b.id=++id;b.x=x;b.y=y;b.v=v;b.dx=dx;b.dy=dy;s.b.push(b);n[k]=(n[k]||0)+1};
 for(let y=1;y<36;y++)for(let x=6;x<70;x++){ const t=tief(x,y),K=x+','+y; if(t<0||x+y<34||ter(x,y)!==T.GRASS||belegt(x,y)||F(x,y)) continue;
   const j=q=>Math.round((hs(x,y,q)-0.5)*11)/16, q=hs(x,y,3);
   if(laub.has(K)){neu('baum',x,y,laub.get(K)%2?2:10,0,0);continue} if(frei.has(K)) continue;
   if(LUECKE.some(l=>Math.hypot(x-l[0],y-l[1])<l[2])){ if(q<0.3) neu('bush',x,y,(q*13|0)&3,j(6),j(7)); continue }
   if(t<1.2){ if(q<0.6) neu('pine',x,y,(hs(x,y,5)*8|0)+8*(hs(x,y,8)*4|0),j(6),j(7)); else if(q<0.75) neu('bush',x,y,(hs(x,y,5)*4)|0,j(6),j(7)); }
   else if(q<(t>3?0.97:0.86)) neu('pine',x,y,(hs(x,y,5)*8|0)+8*(hs(x,y,8)*4|0),j(6),j(7)); }
 window.NACHBOOT=()=>{try{G.boot(s,false)}catch(e){r.b2=''+e} G.setSpeed(0); const O=SIM.objs; for(let i=O.length-1;i>=0;i--) if(O[i].bs==='zwerge'||(O[i].bs&&tief(O[i].x,O[i].y)>-0.5)) O.splice(i,1); const b0=s.b.find(b=>!B[b.t].paint); if(b0&&SIM.moveStart(b0)) SIM.moveCancel(); for(const y of [20,21]) try{SIM.paint('road_street',40,y,true)}catch(e){}};
 r.n=n; NACHBOOT(); for(let y=26;y<46;y++)for(let x=22;x<60;x++){const w=(a,b)=>{const k=ter(a,b);return k!==T.GRASS&&k!==T.WATER}; if(w(x,y)&&!belegt(x,y)&&!w(x+1,y)&&!w(x-1,y)&&!w(x,y+1)&&!w(x,y-1)) try{SIM.paint('road_remove',x,y,true);r.einzeln=(r.einzeln||'')+x+','+y+' '}catch(e){}} r.da=[...s.b.map(b=>[b.t,b.x,b.y]),...O.map(o=>['o:'+o.kind+(o.bs||''),o.x,o.y])].filter(q=>q[1]>=42&&q[1]<=47&&q[2]>=29&&q[2]<=34).map(q=>q.join(' ')).join('|'); return JSON.stringify(r) }
