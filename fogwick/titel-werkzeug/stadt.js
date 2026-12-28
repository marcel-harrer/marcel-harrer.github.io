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
 for(const b of s.b){ const d=B[b.t]; if(d&&d.cap&&d.lvs&&__LV__) b.lv=Math.min(d.lvs.length, b.lv+ ((b.x*7+b.y*3)%3)); }
 s.people=s.people||[];
 try{G.boot(s,false)}catch(e){R.boot=''+e}
 if(u) u.toast=ot; if(sp) SND.play=sp; R.nb=s.b.length; R.np=s.people.length; return R }
