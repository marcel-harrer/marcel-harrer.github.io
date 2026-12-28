()=>{ const R={fail:[],ok:0};
 G.setSpeed(0); G.reset(true); const s=G.S; s.ring=2; s.gebiete=GEBIET.list().filter(a=>!a.ring&&!a.locked).map(a=>a.id); s.stage=1; s.rights=99; s.gold=5e7; s.ansehen=400; s.flags.mieteOk=1; s.flags.reno_rathaus=1; s.festN=1;
 try{GEBIET.reset&&GEBIET.reset()}catch(e){}
 try{DEV.unlockAll&&DEV.unlockAll(true)}catch(e){R.unl=''+e}
 const B=G.BDEF, u=window.ui, ot=u&&u.toast; if(u) u.toast=()=>{}; const sp=window.SND&&SND.play; if(sp) SND.play=()=>{};
 const TOWN=__TOWN__, ROADS=__ROADS__, CLEAR=__CLEAR__;
 /* Bauland roden */
 const need=new Set(); const mark=(x,y,m)=>{for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)need.add((x+a)+','+(y+b))};
 for(const r of ROADS){ for(let x=r[1];x<=r[3];x++)for(let y=r[2];y<=r[4];y++) mark(x,y,0); }
 for(const t of TOWN){ const d=B[t[0]]; if(!d){R.fail.push('?'+t[0]);continue} const w=Math.max(d.w||1,d.h||1); for(let a=0;a<w;a++)for(let b=0;b<w;b++) mark(t[1]+a,t[2]+b,0); }
 for(const c of CLEAR){ for(let x=c[0];x<=c[2];x++)for(let y=c[1];y<=c[3];y++) need.add(x+','+y); }
 { const O=SIM.objs; for(let i=O.length-1;i>=0;i--){const o=O[i]; if(need.has(o.x+','+o.y)){ s.cut[o.n]=1; O.splice(i,1);} } const b0=s.b.find(b=>!B[b.t].paint); if(b0&&SIM.moveStart(b0)) SIM.moveCancel(); }
 for(const r of ROADS){ for(let x=r[1];x<=r[3];x++)for(let y=r[2];y<=r[4];y++){ try{ SIM.paint(r[0],x,y,true) }catch(e){R.fail.push('road '+x+','+y+' '+e)} } }
 const r0=SIM.rot;
 for(const t of TOWN){ const d=B[t[0]]; if(!d) continue; let done=false; const rots=t[3]===undefined?[0,1,2,3]:[t[3],0,1,2,3];
   for(const r of rots){ SIM.setRot(r); let can=false; try{can=d.paint?SIM.canPaint(t[0],t[1],t[2]):SIM.canPlace(t[0],t[1],t[2])}catch(e){}
     if(can){ s.gold+=(d.cost||0)+50; let ok; try{ ok=d.paint?SIM.paint(t[0],t[1],t[2],true):G.place(t[0],t[1],t[2]) }catch(e){R.fail.push(t.join(' ')+' EX '+e); } if(ok||d.paint){ done=true; if(r!==t[3]&&t[3]!==undefined) R.fail.push(t.join(' ')+' rot->'+r); break; } } }
   SIM.setRot(r0); if(done) R.ok++; else { let why=''; try{ why=G.whyNot?String(G.whyNot(t[0],t[1],t[2])):'' }catch(e){} R.fail.push(t.join(' ')+' NO '+why); } }
 /* B nach Norden bis zur Landstraße */
 for(let y=16;y>3;y--){ if(SIM.isRoad(40,y)) break; try{ if(SIM.canPaint('road_street',40,y)) SIM.paint('road_street',40,y,true) }catch(e){} }
 for(const r of __LANES__){ for(let x=r[1];x<=r[3];x++)for(let y=r[2];y<=r[4];y++){ try{ if(!SIM.isRoad(x,y)&&SIM.canPaint(r[0],x,y)){ const O=SIM.objs; for(let i=O.length-1;i>=0;i--) if(O[i].x===x&&O[i].y===y){s.cut[O[i].n]=1;O.splice(i,1)} SIM.paint(r[0],x,y,true) } }catch(e){} } }
 { const b0=s.b.find(b=>!B[b.t].paint); if(b0&&SIM.moveStart(b0)) SIM.moveCancel(); }
 const hs=(x,y,k)=>{let h=(x*374761393+y*668265263+k*1013904223)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296};
 const RES=__RES__, inRes=(x,y)=>RES.some(r=>x>=r[0]&&y>=r[1]&&x<=r[2]&&y<=r[3]);
 const homes=['huette','bungalow','reihenhaus','huette','siedlung','bungalow'], cand=[]; for(let y=14;y<=44;y++)for(let x=22;x<=58;x++){ const e=Math.pow((x-40)/17,2)+Math.pow((y-28)/15,2); if(e<1) cand.push([x,y,e+hs(x,y,1)*0.5]); }
 cand.sort((a,b)=>a[2]-b[2]); R.fillH=0; R.fillD=0;
 const clearAt=(x,y,w,h)=>{const O=SIM.objs; let n=0; for(let i=O.length-1;i>=0;i--){const o=O[i]; if(o.x>=x&&o.x<x+w&&o.y>=y&&o.y<y+h){s.cut[o.n]=1;O.splice(i,1);n++}} if(n){const b0=s.b.find(b=>!B[b.t].paint); if(b0&&SIM.moveStart(b0)) SIM.moveCancel();}};
 for(const c of cand){ const x=c[0],y=c[1]; if(inRes(x,y)||hs(x,y,2)>0.42) continue; const tp=homes[Math.floor(hs(x,y,3)*homes.length)], d=B[tp]; if(!d) continue; clearAt(x,y,3,3);
   for(const r of [Math.floor(hs(x,y,4)*4),0,1,2,3]){ SIM.setRot(r); let can=false; try{can=SIM.canPlace(tp,x,y)}catch(e){} if(can){ s.gold+=(d.cost||0)+50; try{ if(G.place(tp,x,y)){R.fillH++; break;} }catch(e){} } } SIM.setRot(r0); }
 for(let y=10;y<=48;y++)for(let x=16;x<=62;x++){ const e=Math.pow((x-40)/22,2)+Math.pow((y-28)/19,2); if(e>1||inRes(x,y)) continue; const q=hs(x,y,5); if(q>0.3) continue; const tp=q<0.13?'baum':q<0.2?'bush':q<0.25?'flowers':'pine', d=B[tp]; if(!d) continue;
   try{ if(d.paint? SIM.canPaint(tp,x,y):SIM.canPlace(tp,x,y)){ s.gold+=(d.cost||0)+50; if(d.paint) SIM.paint(tp,x,y,true); else G.place(tp,x,y); R.fillD++; } }catch(e){} }
 for(const b of s.b){ const d=B[b.t]; if(d&&d.cap&&d.lvs&&__LV__) b.lv=Math.min(d.lvs.length, b.lv+ ((b.x*7+b.y*3)%3)); }
 s.people=s.people||[];
 try{G.boot(s,false)}catch(e){R.boot=''+e}
 if(u) u.toast=ot; if(sp) SND.play=sp; R.nb=s.b.length; R.np=s.people.length; return R }
