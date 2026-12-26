// STADTLEBEN-KATALOG: alle Ereignisse als Daten (konzept/Stadtleben-Regie.md, Abschnitt 2). Agent STADTLEBEN.
// Je Zeile: Nr, Größe (T Tupfer / S Szene), Farbe, Bildchen, Abklingzeit, Bedingung (when), Besetzung aus echten Daten (cast)
// und der Ablauf als Befehle (wie regie.js): go · face · bub · talk · prop · set · tween · move · unprop · fx · extras · pace · z · fade · wait · waitgo · rel · call · if · end.
// Etappe S0: 9, 11, 12, 55, 63, 83 · Etappe S1 („Zu Fuß“): 3, 5, 6, 8, 10, 13, 14, 17, 18, 19, 20, 25, 29, 32, 34, 43, 54, 74, 77, 80.
// Orte: 'a' = Abstand vom Türfeld nach außen (zur Kamera), 'b' = seitlich (Bildschirm-rechts) – in Feldern. Darsteller stehen
// hinter oder neben Requisiten, nie davor (die Requisiten liegen auf einer Ebene über dem Spielbild).
(function () {
  'use strict';
  const L = (de, en) => ({ de, en });
  const has = (p, t) => (p.traits || []).includes(t), likes = (p, i) => (p.interests || []).includes(i);
  const kid = p => p.age >= 5 && p.age <= 12, teen = p => p.age >= 13 && p.age <= 19, adult = p => p.age >= 18;
  const relOf = (a, b) => (a && b && a.rel && a.rel[b.id]) || 0;
  // Bindung bauen: Spots relativ zum Türfeld, begehbar gemacht
  // Liegt das Türfeld auf der Straße, spielt die Szene auf dem Gehsteig an der Hauswand (Abstände nach außen gestaucht, die Reihenfolge
  // vorne/hinten bleibt); liegt erst das nächste Feld auf der Straße, bleibt alles im Vorgarten bis zum Gehsteig.
  const street = t => t === 4 || t === 5;
  function mk(H, F, sp, roles, more) {
    const tx = Math.floor(F.at[0] / 16), ty = Math.floor(F.at[1] / 16), dS = street(SIM.ter(tx, ty)), oS = street(SIM.ter(tx + F.o[0], ty + F.o[1]));
    const map = a => dS ? -0.36 + Math.max(-0.4, a) * 0.24 : oS ? Math.min(a, 1.6) * 0.55 : a;
    const B = Object.assign({ at: F.at.slice(), o: F.o, s: F.s, sp: { door: F.at.slice() }, roles: roles || {}, b: F.b }, more || {});
    if (dS) B.at = H.spot(F, -0.3, 0);
    for (const k in sp) B.sp[k] = H.fix(H.spot(F, map(sp[k][0]), sp[k][1]), F); return B;
  }
  const homeF = (H, p) => { const h = H.homeOf(p); return h ? H.front(h) : null; };
  // LEITER: Arbeitsplatz für Leiter-Szenen (Maler, Schornsteinfeger) direkt an einer SICHTBAREN Wand des Hauses – Seite +Y oder +X
  // (zeigt zur Kamera, egal wie das Haus gedreht ist), auf einem freien Feld an der Mauer; nie vor Bäumen oder fremden Häusern.
  // Kein freies Feld → an der Hauskante. Die Leiter wird wie der Maler immer gezeichnet (nie Maler ohne Leiter). Leiter-Höhe = Dachkante aus der Höhenkarte des Spielbilds.
  // Gibt ein F wie H.front zurück (at = Feldmitte vor der Wand, o = nach außen, s = Bildschirm-rechts) + ld (Leiter-Fuß), lh (Höhe), ok (freies Feld).
  function wallF(H, b) {
    let d, dr; try { d = SIM.DB(b); dr = SIM.doorOf(b); } catch (e) { return null; } if (!d) return null;
    const T = H.T, W = SIM.MW, MH = SIM.MH, oc = SIM.occ;
    const blk = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= MH) return true; const v = oc[y * W + x]; return v !== 0 && v !== b.id; };   // Baum, Fels, fremdes Haus
    const doorF = dr[1] === b.y + d.h ? 'y' : dr[0] === b.x + d.w ? 'x' : '';
    const C = []; for (let i = 0; i < d.w; i++) C.push({ x: b.x + i, y: b.y + d.h, f: 'y', k: i, n: d.w }); for (let j = 0; j < d.h; j++) C.push({ x: b.x + d.w, y: b.y + j, f: 'x', k: j, n: d.h });
    const L = [];
    for (const c of C) {
      const ok = H.tileOk(c.x, c.y), dd = Math.abs(c.x - dr[0]) + Math.abs(c.y - dr[1]); let sc = ok ? 0 : -100;
      if (dd === 0) sc -= 5; else if (dd === 1) sc += 2;                 // neben der Tür, nicht davor
      if (c.f === doorF) sc += 2;
      const [fx, fy] = c.f === 'y' ? [0, 1] : [1, 0], [sx, sy] = c.f === 'y' ? [1, 0] : [0, 1];
      if (blk(c.x + fx, c.y + fy)) sc -= 8; if (blk(c.x + 1, c.y + 1)) sc -= 4;   // davor (zur Kamera) nichts Hohes
      if (blk(c.x - sx, c.y - sy)) sc -= 3; if (blk(c.x + sx, c.y + sy)) sc -= 3;   // daneben keine Baumkrone/Nachbarwand
      if (c.n > 2 && (c.k === 0 || c.k === c.n - 1)) sc -= 1; sc -= dd * 0.25 + Math.abs(c.k - (c.n - 1) / 2) * 0.01;
      L.push(Object.assign({ sc, ok, vor: blk(c.x + fx, c.y + fy) }, c));
    }
    if (!L.length) return null; L.sort((a, b2) => b2.sc - a.sc);
    if (!L[0].ok) { const f = doorF || 'y', n = f === 'y' ? d.w : d.h, k = n >> 1; L.unshift({ x: f === 'y' ? b.x + k : b.x + d.w, y: f === 'y' ? b.y + d.h : b.y + k, f, k, n, ok: false }); L.length = 1; }
    // die besten Plätze nacheinander an der echten Mauer prüfen: der erste, vor dem nichts steht, gewinnt (L-förmige Häuser: nicht in die Nische)
    let W2 = null;
    for (const best of L.slice(0, 6)) {
      if (best.ok === false && L.length > 1) break;
      const o = best.f === 'y' ? [0, 1] : [1, 0], s = best.f === 'y' ? [1, 0] : [0, -1], at = [best.x * T + 8, best.y * T + 8];
      const ld = [at[0] - o[0] * 0.34 * T, at[1] - o[1] * 0.34 * T];   // Leiter-Fuß knapp vor der Mauer (wallH rückt ihn an die echte Mauer)
      const w = { b, at, o, s, d, ld, lh: 14, ok: best.ok }; wallH(w);
      try { const u = STADTLEBEN.unit(); w.hid = !!best.vor || !!STADTLEBEN._dbg.hidden(w.ld[0] + o[0] * 7, w.ld[1] + o[1] * 7, 8 * u);   /* 7 px vor der Mauer: das eigene Vordach zählt nicht */ } catch (e) { w.hid = !!best.vor; }   // steht ein fremdes Haus/Baum davor: Szene nicht hier
      if (!W2) W2 = w; if (!w.hid) { W2 = w; break; }
    }
    return W2;   // top: Leiter immer zeichnen wie den Maler selbst (der steht auch immer im Bild)
  }
  // LEITER: Dachkante = Höhe des Hauses 1,5 px hinter der Wand (Höhenkarte von render.js, 2 Weltpixel je Zelle); erst gebacken, wenn der Ort im Bild war
  // LEITER: echte Mauer + Dachkante aus dem fertigen Haus-Bild (Tiefe/Normale je Pixel wie bei der Schmiererei in reparatur.js):
  // Häuser stehen oft mit Vorgarten im Grundstück – die Leiter gehört an die Mauer, nicht an die Grundstücksgrenze.
  function wallGeo(W2) {
    const mo = window.REPARATUR_MODELOF, b = W2.b; if (!mo) return null; let S; try { S = mo(b.t, b.v, b); } catch (e) { return null; } if (!S || !S.dep || !S.nrm || (S.K || 1) !== 1) return null;
    const fx = W2.o[0] ? 1 : 0, ox = b.x * 16, oy = b.y * 16, la = fx ? W2.ld[1] : W2.ld[0], Wd = S.w, Hd = S.h;
    for (const span of [3, 8, 16]) {
      const bins = new Map();
      for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) { const k = y * Wd + x, d0 = S.dep[k]; if (!(d0 > -1e8)) continue; const k3 = k * 3; if (!((fx ? S.nrm[k3] : S.nrm[k3 + 1]) > 0.85)) continue;
        const sx0 = x - S.ax, sy0 = y - S.ay, t0 = (d0 + sy0) / 1.5, Z = d0 - t0, X = ox + (t0 + sx0) / 2, Y = oy + (t0 - sx0) / 2; if (Z < 5) continue;   // Zaun, Hecke, Beet zählen nicht als Mauer
        if (Math.abs((fx ? Y : X) - la) > span) continue; const pl = Math.round(fx ? X : Y), e = bins.get(pl) || { n: 0, z: 0 }; e.n++; e.z = Math.max(e.z, Z); bins.set(pl, e); }
      let mx = 0; for (const e of bins.values()) mx = Math.max(mx, e.n); let best = null; for (const [pl, e] of bins) if (e.n >= mx * 0.5 && (!best || pl > best.pl)) best = { pl, e };   // vorderste kräftige Mauer
      if (best && best.e.n >= 6) { let z = best.e.z; for (const dp of [-1, 1]) { const e = bins.get(best.pl + dp); if (e && e.n >= 3) z = Math.max(z, e.z); }
        // wie weit reicht diese Mauer? (Leiter nie neben das Haus stellen, wenn das Bild schmaler ist als das Grundstück)
        let a0 = 1e9, a1 = -1e9; for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) { const k = y * Wd + x, d0 = S.dep[k]; if (!(d0 > -1e8)) continue; const k3 = k * 3; if (!((fx ? S.nrm[k3] : S.nrm[k3 + 1]) > 0.85)) continue;
          const sx0 = x - S.ax, sy0 = y - S.ay, t0 = (d0 + sy0) / 1.5, X = ox + (t0 + sx0) / 2, Y = oy + (t0 - sx0) / 2; if (d0 - t0 < 5 || Math.abs((fx ? X : Y) - best.pl) > 1.5) continue; const al = fx ? Y : X; if (al < a0) a0 = al; if (al > a1) a1 = al; }
        return { pl: best.pl, z, a0, a1 }; }
    }
    return null;
  }
  function wallH(W2) {
    if (W2.hOk) return W2.lh; const u = window.STADTLEBEN && STADTLEBEN.unit ? STADTLEBEN.unit() : 20 / 12;
    const g = wallGeo(W2); if (g) { const lim = W2.o[0] ? [W2.b.x * 16 + 2, W2.at[0]] : [W2.b.y * 16 + 2, W2.at[1]], p = Math.max(lim[0], Math.min(lim[1], g.pl + 2.2));
      if (W2.o[0]) W2.ld[0] = p; else W2.ld[1] = p;
      if (g.a1 - g.a0 > 6) { const ai = W2.o[0] ? 1 : 0; W2.ld[ai] = Math.max(g.a0 + 3, Math.min(g.a1 - 3, W2.ld[ai])); } W2.lh = Math.max(10, Math.min(44, Math.round(g.z / u))); W2.hOk = 1; W2.geo = 1; return W2.lh; }
    const o = W2.o, ld = W2.ld, b = W2.b, d = W2.d; let hp = 0;   // Ersatz: Höhenkarte von render.js (nicht pixelgenau)
    try { const D = G.view._dbg && G.view._dbg(); if (D && D.HM) { const hw = D.HMW, HM = D.HM, at = (x, y) => { const X = (x * 0.5) | 0, Y = (y * 0.5) | 0; return X >= 0 && Y >= 0 && X < hw ? HM[Y * hw + X] || 0 : 0; };
      for (let k = 2; k <= 20 && !hp; k += 1) { const v = at(ld[0] - o[0] * k, ld[1] - o[1] * k); if (v > 6) { hp = v; for (const k2 of [1, 2]) hp = Math.max(hp, at(ld[0] - o[0] * (k + k2), ld[1] - o[1] * (k + k2))); } }
      if (!hp) { let mx = 0; for (let y = b.y * 16; y < (b.y + d.h) * 16; y += 2) for (let x = b.x * 16; x < (b.x + d.w) * 16; x += 2) mx = Math.max(mx, at(x, y)); if (mx > 6) hp = mx * 0.75; } } } catch (e) { hp = 0; }
    if (hp > 6) { W2.lh = Math.max(11, Math.min(40, Math.round(hp / u))); W2.hOk = 1; } return W2.lh;
  }
  // LEITER: Leiter-Höhe/Steigen/Effekt nach der Dachkante dieses Hauses (Werte stehen erst nach der Besetzung fest)
  const ladZ = B => Math.max(3, (B.lw ? wallH(B.lw) : B.lh || 14) - 13);   // Kopf knapp unter der Dachkante, Leiter-Fuß sichtbar
  const ladH = k => ['call', (B, H, I) => { const pr = I.props.get(k); if (pr) { pr.o.h = B.lw ? wallH(B.lw) : B.lh || 14; pr.o.top = 1; } }];
  const ladUp = (r, d) => ['call', (B, H, I) => { const st = I.stat[r], u = window.STADTLEBEN ? STADTLEBEN.unit() : 20 / 12; if (st) st.zt = { from: st.z, to: ladZ(B) * u, t: 0, d }; }];
  const ladFx = (k, up, dur) => ['call', (B, H, I) => { const q = B.sp.ld; if (q) I.fx.push({ k, w: q.slice(), to: null, age: 0, dur, seed: (Math.random() * 1e6) | 0, dz: ladZ(B) + up, tz: 0 }); }];
  window.SL_WALL = b => { try { const W = wallF(STADTLEBEN._H, b); return W ? { ld: W.ld.map(v => +(v / 16).toFixed(2)), f: W.o[0] ? 'x' : 'y', lh: W.lh, ok: W.ok, hid: W.hid, geo: !!W.geo } : null; } catch (e) { return String(e); } };   // LEITER: nur für Tests
  function mkWall(H, W, sp, roles) { const B = mk(H, W, sp, roles); B.sp.ld = W.ld.slice(); B.lw = W; return B; }
  const yearOf = H => Math.floor(H.day / 48);
  const bname = b => { try { return SIM.nm(b.t); } catch (e) { return ''; } };
  // freie Lücke neben einem Punkt (Bildschirm-waagrecht = Welt (+1,−1) bzw. (−1,+1))
  function beside(H, at, k) { for (const d of [[k, -k], [-k, k], [k, 0], [0, k]]) { const q = [at[0] + d[0], at[1] + d[1]]; if (H.okW(q[0], q[1])) return q; } return [at[0] + k, at[1] - k]; }
  // Häuser in der Nähe eines Punkts (nach Abstand)
  function homesNear(H, at, r, not) { const out = []; for (const b of H.blds(Object.keys(G.BDEF).filter(k => G.BDEF[k].cap && !G.BDEF[k].decor))) { if (not && not.includes(b)) continue; const F = H.front(b); if (!F) continue; const d = Math.hypot(F.at[0] - at[0], F.at[1] - at[1]) / 16; if (d <= r) out.push([d, F]); } return out.sort((a, b) => a[0] - b[0]).map(x => x[1]); }
  const placeF = (H, types, at) => { let best = null, bd = 1e9; for (const b of H.blds(types)) { const F = H.front(b); if (!F) continue; const d = at ? Math.hypot(F.at[0] - at[0], F.at[1] - at[1]) : Math.random() * 1000; if (d < bd) { bd = d; best = F; } } return best; };
  const lakeF = H => { try { const s = SIM.seeSpot(); if (!s) return null; const at = [s.x * 16 + 8, s.y * 16 + 8]; return { b: null, at, o: [0, 1], s: [1, 0] }; } catch (e) { return null; } };

  // 27B-FILM: Kapelle als Ort für Anträge. Steht eine (offene) Kapelle, findet etwa jeder vierte Antrag dort statt (Zufall 1/3, aber nie mehr als 1 von 4 insgesamt).
  // Die Kapelle wird gemietet: die Stadt nimmt eine kleine Gebühr ein (je nach Ausbaustufe). Ohne Kapelle bleibt alles wie bisher. Test: H.sl.fol.kapNext = 1 erzwingt den nächsten.
  const kapGeb = lv => 25 + 15 * Math.min(4, Math.max(1, lv || 1));
  const kapelleF = H => { const b = H.blds(['chapel'])[0]; if (!b) return null; const f = H.sl.fol, n = f.antragN || 0, k = f.antragK || 0; if (!f.kapNext && !(H.rnd() < 1 / 3 && k < Math.ceil((n + 1) / 4))) return null; const F = H.front(b); return F ? { F, lv: b.lv || 1 } : null; };
  function kapelleMiete(B) { try { const g = kapGeb(B.kap), Ld = G.S.ledger; G.S.gold += g; if (Ld) { Ld.today.s_l_kapelle = (Ld.today.s_l_kapelle || 0) + g; Ld.month.s_l_kapelle = (Ld.month.s_l_kapelle || 0) + g; } } catch (e) { /* egal */ } }
  if (window.I18N) { if (I18N.de && I18N.de.s_l_kapelle == null) I18N.de.s_l_kapelle = 'Kapellen-Miete'; if (I18N.en && I18N.en.s_l_kapelle == null) I18N.en.s_l_kapelle = 'Chapel hire'; }
  // Kerzenständer (drei Kerzen, Flammen flackern) – Requisit „kerzen“
  if (window.SLART && SLART.P && !SLART.P.kerzen) SLART.P.kerzen = (R, o) => { const t = o.t || 0; R(-3, -1, 6, 1, '#5a3e10'); R(-1, -8, 2, 7, '#8a6420'); R(-1, -8, 1, 7, '#c89a3a'); R(-4, -9, 8, 1, '#c89a3a'); R(-4, -9, 1, 1, '#f6d880');
    [[-4, 4], [-1, 6], [2, 4]].forEach(([x, h], i) => { R(x, -9 - h, 2, h, '#f4eedc'); R(x, -9 - h, 1, h, '#ffffff'); const f = Math.sin(t * 11 + i * 2.1) * Math.sin(t * 4.3 + i) > -0.3; R(x, -11 - h - (f ? 1 : 0), 2, 2 + (f ? 1 : 0), '#ffb040'); R(x + (f ? 0 : 1), -11 - h, 1, 1, '#fff6c8'); }); };

  const LIST = [
    // ===================== S0 =====================
    { nr: 9, id: 'limo', g: 'S', col: 'gelb', ic: 'limo', cool: 1.5, w: 0.8, ruf: { gemuetlich: 0.6 },
      name: L('Limonadenstand', 'Lemonade stand'), doing: { a: L('verkauft Limonade', 'selling lemonade'), x0: L('kauft ein Glas Limonade', 'buying a glass of lemonade'), x1: L('kauft ein Glas Limonade', 'buying a glass of lemonade') },
      when: H => H.season === 1 && H.hour >= 10 && H.hour < 18 && !H.rain,
      cast(H) { const c = []; for (const p of H.people) { if (!kid(p) || p.age < 7 || !H.free(p)) continue; const F = homeF(H, p); if (F) for (let i = (window.ZL && ZL.drang ? ZL.drang(p) >= 6 : has(p, 'zielstrebig')) /* LW3-4: „zielstrebig“ gibt es nicht – Drang */ || p.stats && p.stats.fleiss >= 7 ? 2 : 1; i > 0; i--) c.push({ at: F.at, p, F }); } const ch = H.choose(c); if (!ch) return null;
        return mk(H, ch.F, { k: [-0.1, 0], table: [0.4, 0], sign: [0.55, -0.7], c1: [0.45, 1.0], c2: [0.5, -1.45] }, { a: ch.p }); },
      steps: [['go', 'a', 'k', { face: 'out' }], ['face', 'a', 'out'], ['prop', 'tb', 'limo', 'table'], ['prop', 'sg', 'limoSign', 'sign'], ['bub', 'a', 'idee'], ['wait', 3],
        ['extras', 'x', 2, ['c1', 'c2'], { r: 10, f: p => p.age >= 6, face: 'a' }], ['face', 'a', 'out'],
        ['talk', 'a', 'x0', 2.5], ['fx', 'coin', 'x0', { to: 'table', dz: 5.5, tz: 5.5, dur: 0.8 }], ['call', (B, H, I) => { B.sold = (B.sold || 0) + 1; H.mood(I.roles.x0, 0.6); }], ['sfx', 'geld', 0.45], ['bub', 'x0', 'lachen'], ['face', 'a', 'out'], ['wait', 2.5],
        ['talk', 'a', 'x1', 2.5], ['fx', 'coin', 'x1', { to: 'table', dz: 5.5, tz: 5.5, dur: 0.8 }], ['call', (B, H, I) => { if (I.roles.x1) { B.sold = (B.sold || 0) + 1; H.mood(I.roles.x1, 0.6); } }], ['bub', 'x1', 'nett'], ['face', 'a', 'out'], ['wait', 2],
        ['rel', 'x0'], ['rel', 'x1'], ['wait', 3], ['bub', 'a', 'geld'], ['wait', 4]],
      line: B => L(B.roles.a.first + ' verkauft Limonade vor dem Haus', B.roles.a.first + ' is selling lemonade outside the house'),
      res: B => L((B.sold || 0) === 1 ? 'Ein Glas verkauft – das Sparschwein klimpert' : (B.sold || 0) + ' Gläser verkauft – das Sparschwein klimpert', (B.sold || 0) === 1 ? 'One glass sold – the piggy bank jingles' : (B.sold || 0) + ' glasses sold – the piggy bank jingles'),
      fin(B, H) { const p = B.roles.a; if (p) { p.geld = (p.geld || 0) + (B.sold || 0) * (window.WOHL ? 20 : 2);   /* WOHL */ H.mood(p, 1.2); } } },

    { nr: 11, id: 'tratsch', g: 'T', ic: 'tupfer', cool: 0.4, w: 0.9, main: 'c', ruf: { gemuetlich: 0.4 },
      name: L('Tratsch am Gartenzaun', 'Gossip at the fence'), doing: { c: L('spitzt die Ohren', 'all ears') },
      cast(H) { const c = []; for (const p of H.people) { if (!(p.talkT > 1.5 && p.talkW && p.st === 'out' && p.id < p.talkW)) continue; const o = H.byId(p.talkW); if (!o || o.st !== 'out') continue; c.push({ at: [(p.x + o.x) / 2, (p.y + o.y) / 2 - 3], p, o }); } const ch = H.choose(c); if (!ch) return null;
        const l = H.near(ch.at, 8, q => q.age >= 14 && q !== ch.p && q !== ch.o, 1)[0]; if (!l) return null;
        return { at: ch.at, o: [0, 1], sp: { l: beside(H, ch.at, 15) }, roles: { a: ch.p, b: ch.o, c: l }, loose: ['a', 'b'] }; },
      steps: [['go', 'c', 'l'], ['face', 'c', 'a'], ['bub', 'c', 'frage'], ['bub', 'a', 'lachen'], ['wait', 3.5], ['bub', 'b', 'nett'], ['wait', 1.5], ['bub', 'c', 'idee'], ['wait', 3]],
      fin(B, H) { H.rel(B.roles.c, B.roles.a, 2); } },

    { nr: 12, id: 'eroeffnung', g: 'S', col: 'gelb', ic: 'band', cool: 0.2, w: 1, ev: ['lease', 'founded'], evOnly: true, ruf: { lebendig: 0.4 },
      name: L('Laden-Eröffnung', 'Shop opening'), doing: { a: L('eröffnet den Laden', 'opening the shop'), '*': L('ist bei der Eröffnung', 'at the opening') },
      evOk: e => !!(e.b && e.p),
      cast(H, seed) { let b = seed && seed.b, p = seed && seed.p; if (!b) { const L0 = H.blds(Object.keys(G.BDEF).filter(k => G.BDEF[k].lease)); b = H.choose(L0.map(x => ({ at: H.front(x).at, b: x }))); b = b && b.b; } if (!b) return null;
        if (!p || !H.free(p, { work: b.id })) { const w = H.workers(b).filter(q => H.free(q, { work: b.id })); p = w[0] || H.near(H.front(b).at, 14, adult, 1)[0]; } if (!p) return null;
        return mk(H, H.front(b), { own: [0.05, 0], pL: [0.45, -0.8], pR: [0.45, 0.8], bal: [0.1, -1.3], q0: [0.5, 1.6], q1: [0.9, 2.2], q2: [1.3, 2.8] }, { a: p }); },
      steps: [['prop', 'pl', 'post', 'pL'], ['prop', 'pr', 'post', 'pR'], ['prop', 'rb', 'ribbon', null, { a: 'pL', b: 'pR' }], ['prop', 'bl', 'balloons', 'bal', { v: 1 }],
        ['go', 'a', 'own', { face: 'out' }], ['extras', 'x', 3, ['q0', 'q1', 'q2'], { r: 12, f: p => p.age >= 8, face: 'own' }],
        ['bub', 'a', 'idee'], ['wait', 2], ['bub', 'x0', 'lachen'], ['wait', 1.5],
        ['set', 'rb', 'cut', 1], ['fx', 'confetti', 'own', { dz: 8.5, dur: 2.4 }], ['sfx', 'ladenglocke', 0.8], ['bub', 'a', 'herz'], ['bub', 'x1', 'lachen'], ['bub', 'x2', 'nett'], ['wait', 2.5],
        ['unprop', 'pl'], ['unprop', 'pr'], ['unprop', 'rb'], ['rel', 'a'],
        ['go', 'x0', 'door'], ['rel', 'x0', { into: 'b' }], ['go', 'x1', 'door'], ['rel', 'x1', { into: 'b' }], ['go', 'x2', 'door'], ['rel', 'x2', { into: 'b' }], ['wait', 4]],
      line: B => L('„' + bname(B.b) + '“ öffnet – ' + B.roles.a.first + ' schneidet das Band durch', '“' + bname(B.b) + '” opens – ' + B.roles.a.first + ' cuts the ribbon'),
      res: () => L('Die ersten Kunden sind drin', 'The first customers are inside'),
      fin(B, H) { H.mood(B.roles.a, 1.5); H.herz(0.3); } },

    { nr: 55, id: 'regen', g: 'T', ic: 'regen', cool: 0.1, w: 1, ev: ['rainStart'], evOnly: true, main: 'u0',
      name: L('Regenschauer', 'Rain shower'), doing: { k: L('springt in Pfützen', 'jumping in puddles') },
      cast(H) { const out = H.people.filter(p => (p.st === 'out' || p.st === 'walk') && !p.queue && p.age >= 8 && (H.force || H.inView(p.x, p.y - 3, 10))).sort(() => Math.random() - 0.5).slice(0, 5); if (!out.length) return null;
        const roles = {}, loose = []; out.forEach((p, i) => { roles['u' + i] = p; loose.push('u' + i); });
        const k = H.people.find(p => kid(p) && H.free(p) && (p.st === 'out' || p.st === 'walk') && (H.force || H.inView(p.x, p.y - 3, 20))) || (H.force ? H.people.find(p => kid(p) && H.free(p)) : null);
        const at = k ? [k.x, k.y - 3] : [out[0].x, out[0].y - 3], sp = {}; if (k) { roles.k = k; const tx0 = Math.floor(k.x / 16), ty0 = Math.floor((k.y - 3) / 16); let pd = null; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) if (H.tileOk(tx0 + dx, ty0 + dy)) { pd = [(tx0 + dx) * 16 + 8, (ty0 + dy) * 16 + 8]; break; } sp.pd = pd || at; }
        return { at, o: [0, 1], sp, roles, loose }; },
      steps: [['prop', 'm0', 'umbrella', '@u0', { v: 0 }], ['prop', 'm1', 'umbrella', '@u1', { v: 1 }], ['prop', 'm2', 'umbrella', '@u2', { v: 2 }], ['prop', 'm3', 'umbrella', '@u3', { v: 3 }], ['prop', 'm4', 'umbrella', '@u4', { v: 4 }],
        ['if', B => !!B.roles.k, 9], ['prop', 'pd', 'puddle', 'pd'], ['go', 'k', 'pd', { run: 1, face: 'out' }], ['fx', 'splash', 'pd', { dur: 0.8 }], ['bub', 'k', 'lachen'], ['wait', 1.2], ['fx', 'splash', 'pd', { dur: 0.8 }], ['wait', 1.2], ['fx', 'splash', 'pd', { dur: 0.8 }], ['rel', 'k'],
        ['wait', 14]] },

    { nr: 63, id: 'musiker', g: 'S', col: 'gelb', ic: 'musik', cool: 1, w: 0.75, ruf: { lebendig: 1 }, bun: L('{n}× Straßenmusik heute', '{n}× street music today'),
      name: L('Straßenmusiker', 'Street musician'), doing: { a: L('spielt Gitarre für die Leute', 'playing guitar for people'), '*': L('hört der Musik zu', 'listening to the music') },
      when: H => H.hour >= 10 && H.hour < 19.5 && !H.rain,
      cast(H) { const c = []; for (const b of H.blds(['square', 'brunnen', 'park', 'rathaus'])) { const F = H.front(b); if (F) c.push({ at: F.at, F }); } const ch = H.choose(c); if (!ch) return null;
        const m = H.near(ch.F.at, 16, p => p.age >= 15 && p.age <= 62 && likes(p, 'musik'), 1)[0] || (H.force ? H.near(ch.F.at, 60, p => p.age >= 15, 1)[0] : null); if (!m) return null;
        return mk(H, ch.F, { m: [1.0, 0], case: [1.4, 0.05], l1: [1.45, -1.25], l2: [1.75, 1.2], l3: [0.65, 1.35] }, { a: m }); },
      steps: [['go', 'a', 'm', { face: 'out' }], ['face', 'a', 'out'], ['prop', 'gt', 'guitar', '@a', { hold: 1 }], ['prop', 'cs', 'case', 'case', { n: 0 }], ['fx', 'notes', '@a', { dz: 10, dur: 60 }],
        ['extras', 'x', 3, ['l1', 'l2', 'l3'], { r: 12, f: p => p.age >= 6, face: 'a' }], ['face', 'a', 'out'],
        ['bub', 'x0', 'musik'], ['wait', 3], ['fx', 'coin', 'x0', { to: 'case', dz: 5.5, dur: 0.9 }], ['set', 'cs', 'n', v => (v || 0) + 1], ['sfx', 'geld', 0.35], ['wait', 3],
        ['bub', 'x1', 'lachen'], ['fx', 'coin', 'x1', { to: 'case', dz: 5.5, dur: 0.9 }], ['set', 'cs', 'n', v => (v || 0) + 2], ['wait', 4],
        ['bub', 'x2', 'herz'], ['fx', 'coin', 'x2', { to: 'case', dz: 5.5, dur: 0.9 }], ['set', 'cs', 'n', v => (v || 0) + 2], ['wait', 4],
        ['call', (B, H, I) => { for (const r of ['x0', 'x1', 'x2']) H.mood(I.roles[r], 1); }], ['rel', 'x0'], ['rel', 'x1'], ['wait', 3], ['rel', 'x2'], ['bub', 'a', 'herz'], ['wait', 2], ['unprop', 'gt'], ['unprop', 'cs']],
      line: B => L(B.roles.a.first + ' spielt Gitarre vor dem ' + bname(B.b), B.roles.a.first + ' plays guitar outside the ' + bname(B.b)),
      res: () => L('Die Zuhörer gehen beschwingt weiter', 'The listeners walk on with a spring in their step'),
      fin(B, H) { const p = B.roles.a; if (p) { p.geld = (p.geld || 0) + (window.WOHL ? 50 : 5); H.mood(p, 1.5);   /* WOHL */ } const f = H.sl.fol; if (!f.musikAsk && p) { f.musikAsk = 1; H.antrag(this, B, this.antrag.platz); } },
      antrag: { platz: { key: 'platz', who: 'a', title: L('{f} fragt: Darf ich samstags auf dem Marktplatz spielen?', '{f} asks: may I play on the market square on Saturdays?'),
        lines: [L('{greet}, ich spiele so gern für die Leute. Darf ich jeden Samstag am Marktplatz spielen? Der Hut geht nur für mich herum.', '{greet}, I love playing for people. May I play on the market square every Saturday? I’ll just pass the hat – it costs the town nothing.')],
        def: 'rand', still: L('Keine Antwort aus dem Rathaus – {f} spielt einfach ab und zu am Rand weiter.', 'No answer from the town hall – {f} simply keeps playing at the edge now and then.'),
        opts: [{ id: 'ja', label: L('Ja, gern!', 'Yes, gladly!'), res: L('{f} spielt jetzt öfter in der Stadt.', '{f} now plays in town more often.'), eff: (B, H) => { H.sl.fol.musik = 2; H.herz(1); H.mood(B.roles.a, 2); } },
          { id: 'nein', label: L('Lieber nicht', 'Better not'), res: L('{f} spielt nur noch selten.', '{f} rarely plays now.'), eff: (B, H) => { H.sl.fol.musik = 0.4; H.mood(B.roles.a, -1); } },
          { id: 'rand', label: L('Nur am Rand, ohne Erlaubnis', 'Only at the edge, no permit'), res: L('{f} spielt ab und zu am Rand, wie bisher.', '{f} plays now and then at the edge, as before.'), eff: (B, H) => { H.sl.fol.musik = 1; } }] } } },

    { nr: 83, id: 'wilma', g: 'T', ic: 'geist', cool: 1, w: 0.35, main: 'w', ruf: { geheimnisvoll: 1.5 },
      name: L('Wilmas Spuren', 'Wilma’s traces'),
      when: H => H.dark > 0.8 && !H.rain,
      cast(H) { const c = []; for (const b of H.blds(['lamp', 'bushalt'])) { const ce = H.center(b); c.push({ at: [ce[0], ce[1] + 4], b }); } const ch = H.choose(c); if (!ch) return null;
        let tg = null; for (let k = 0; k < 14 && !tg; k++) { const q = [ch.at[0] + (Math.random() - 0.5) * 160, ch.at[1] + (Math.random() - 0.5) * 160]; if (H.okW(q[0], q[1]) && Math.hypot(q[0] - ch.at[0], q[1] - ch.at[1]) > 50) tg = q; } if (!tg) return null;
        const pts = [[ch.at[0], ch.at[1] + 10]].concat(H.path([ch.at[0], ch.at[1] + 10], tg).map(q => [q[0], q[1] - 3])), path = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < n; k++) path.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } if (path.length < 4) return null;
        const w = H.people.filter(p => p.st === 'out' && Math.hypot(p.x - ch.at[0], p.y - ch.at[1]) < 120).sort((a, b) => (b.stats ? b.stats.aberglaube : 0) - (a.stats ? a.stats.aberglaube : 0))[0];
        return { at: ch.at, o: [0, 1], sp: { lamp: ch.at, path: path.slice(0, 28) }, roles: w ? { w } : {}, loose: ['w'], wk: w && (has(w, 'angsthase') || (w.stats && w.stats.aberglaube >= 6)) ? 'angst' : 'idee' }; },
      steps: [['prop', 'gl', 'glow', 'lamp', { flick: 1, h: 18, rgb: '255,214,150', k: 0.75 }], ['sfx', 'geist', 0.22], ['fx', 'steps', 'lamp', { dur: 15 }], ['wait', 5], ['bub', 'w', B => B.wk], ['wait', 9], ['unprop', 'gl'], ['wait', 2]],
      fin(B, H) { const w = B.roles.w; if (w) H.mood(w, B.wk === 'angst' ? -0.4 : 0.6); } },

    // ===================== S1 „Zu Fuß“ =====================
    { nr: 3, id: 'post', g: 'T', ic: 'brief', cat: 'routine', cool: 1, w: 0.7,
      name: L('Briefträger-Runde', 'Mail route'), doing: { a: L('trägt die Post aus', 'delivering the mail') },
      when: H => H.hour >= 8 && H.hour < 11.5 && H.cal && H.cal.wd < 6,
      cast(H) { const po = H.blds(['postoffice'])[0]; if (!po && Math.random() < 0.6 && !H.force) return null;
        let cs = po ? H.workers(po).filter(p => H.free(p, { work: po.id })) : []; if (!cs.length) cs = H.people.filter(p => p.age >= 20 && p.age <= 62 && H.free(p)).sort(() => Math.random() - 0.5).slice(0, 4);
        const c = []; for (const p of cs) { const q = [p.x || 0, (p.y || 0) - 3], hs = homesNear(H, q[0] ? q : (homeF(H, p) || { at: [0, 0] }).at, 12); if (hs.length >= 3) c.push({ at: hs[0].at, p, hs }); } const ch = H.choose(c); if (!ch) return null;
        const [F0, F1, F2] = ch.hs, B = mk(H, F0, { d0: [0.45, 0] }, { a: ch.p }); B.sp.d1 = H.fix(H.spot(F1, 0.45, 0), F1); B.sp.d2 = H.fix(H.spot(F2, 0.45, 0), F2); B.sp.dg = H.fix(H.spot(F1, 0.3, 1.0), F1); B.sp.l0 = F0.at; B.sp.l1 = F1.at; B.sp.l2 = F2.at; return B; },
      steps: [['prop', 'bag', 'postbag', '@a', { hold: 1 }], ['go', 'a', 'd0'], ['fx', 'arc', '@a', { to: 'l0', dz: 5.5, tz: 3.5, dur: 0.6, c: 'w' }], ['bub', 'a', 'nett'], ['wait', 1.2],
        ['go', 'a', 'd1'], ['prop', 'dog', 'dog', 'dg'], ['face', 'a', 'dg'], ['wait', 1], ['fx', 'arc', '@a', { to: 'l1', dz: 5.5, tz: 3.5, dur: 0.6, c: 'w' }], ['bub', 'a', 'naja'], ['wait', 1.6], ['unprop', 'dog'],
        ['go', 'a', 'd2'], ['fx', 'arc', '@a', { to: 'l2', dz: 5.5, tz: 3.5, dur: 0.6, c: 'w' }], ['wait', 1.2], ['unprop', 'bag']] },

    { nr: 5, id: 'zeitung', g: 'T', ic: 'tupfer', cat: 'routine', cool: 0.5, w: 1, ev: ['gazette'], evOnly: true,
      name: L('Zeitungsjunge', 'Paperboy'), doing: { a: L('trägt die Gazette aus', 'delivering the Gazette') },
      cast(H) { const ks = H.people.filter(p => p.age >= 10 && p.age <= 15 && H.free(p)); const c = []; for (const p of ks) { const F = homeF(H, p); if (!F) continue; const hs = homesNear(H, F.at, 10, [F.b]); if (hs.length >= 3) c.push({ at: hs[0].at, p, hs }); } const ch = H.choose(c); if (!ch) return null;
        const B = mk(H, ch.hs[0], { t0: [1.3, 0] }, { a: ch.p }); ch.hs.slice(0, 3).forEach((F, i) => { B.sp['t' + i] = H.fix(H.spot(F, 1.3, 0), F); B.sp['d' + i] = H.fix(H.spot(F, 0.35, 0.2), F); }); return B; },
      steps: [['go', 'a', 't0', { run: 1 }], ['face', 'a', 'd0'], ['fx', 'arc', '@a', { to: 'd0', dz: 6, dur: 0.6, c: 'p' }], ['wait', 0.6], ['prop', 'p0', 'paper', 'd0'],
        ['go', 'a', 't1', { run: 1 }], ['face', 'a', 'd1'], ['fx', 'arc', '@a', { to: 'd1', dz: 6, dur: 0.6, c: 'p' }], ['wait', 0.6], ['prop', 'p1', 'paper', 'd1'],
        ['go', 'a', 't2', { run: 1 }], ['face', 'a', 'd2'], ['fx', 'arc', '@a', { to: 'd2', dz: 6, dur: 0.6, c: 'p' }], ['wait', 0.6], ['prop', 'p2', 'paper', 'd2'], ['bub', 'a', 'lachen'], ['wait', 6]] },

    { nr: 6, id: 'rasen', g: 'T', ic: 'tupfer', cool: 1, w: 0.8, ruf: { gemuetlich: 0.5, fleissig: 0.3 },
      name: L('Rasenmäher-Samstag', 'Lawn-mowing Saturday'), doing: { '*': L('mäht den Rasen', 'mowing the lawn'), w: L('schaut kritisch über den Zaun', 'eyeing the neighbor’s lawn') },
      when: H => H.cal && H.cal.wd === 5 && H.hour >= 9 && H.hour < 12.5 && !H.rain && H.season <= 2,
      cast(H) {
        const lawn = F => { const t0 = [Math.floor(F.at[0] / 16), Math.floor(F.at[1] / 16)]; for (const [a, b] of [[1, 1], [1, -1], [0, 1], [2, 1], [1, 2]]) { const x = t0[0] + F.o[0] * a + F.s[0] * b, y = t0[1] + F.o[1] * a + F.s[1] * b; for (const d of [[1, -1], [-1, 1]]) if (H.tileOk(x, y) && H.tileOk(x + d[0], y + d[1]) && SIM.ter(x, y) === 0 && SIM.ter(x + d[0], y + d[1]) === 0) return [[x * 16 + 8, y * 16 + 8], [(x + d[0]) * 16 + 8, (y + d[1]) * 16 + 8]]; } return null; };
        const c = []; for (const p of H.people) { if (!adult(p) || !H.free(p)) continue; const F = homeF(H, p); if (!F) continue; const l = lawn(F); if (l) c.push({ at: F.at, p, F, l }); } const ch = H.choose(c); if (!ch) return null;
        const B = { at: ch.F.at, o: ch.F.o, sp: { a0: ch.l[0], b0: ch.l[1] }, roles: { m0: ch.p }, main: 'm0' }; let n = 1;
        for (const o of c) { if (n >= 3 || o.p === ch.p || o.p.home === ch.p.home || Math.hypot(o.at[0] - ch.at[0], o.at[1] - ch.at[1]) > 160) continue; B.roles['m' + n] = o.p; B.sp['a' + n] = o.l[0]; B.sp['b' + n] = o.l[1]; n++; }
        const w = H.near(ch.F.at, 8, q => adult(q) && q.home !== ch.p.home, 1)[0]; if (w) { B.roles.w = w; B.sp.w = beside(H, ch.l[0], -20); } return B; },
      main: 'm0',
      steps: [['prop', 'mw0', 'mower', '@m0', { fwd: 3.5 }], ['prop', 'mw1', 'mower', '@m1', { fwd: 3.5 }], ['prop', 'mw2', 'mower', '@m2', { fwd: 3.5 }],
        ['pace', 'm0', 'a0', 'b0', 3], ['pace', 'm1', 'a1', 'b1', 3], ['pace', 'm2', 'a2', 'b2', 3], ['fx', 'grass', '@m0', { dur: 20 }], ['fx', 'grass', '@m1', { dur: 20 }], ['fx', 'grass', '@m2', { dur: 20 }],
        ['go', 'w', 'w', { face: 'm0' }], ['face', 'w', 'm0'], ['bub', 'w', 'naja'], ['wait', 6], ['bub', 'm0', 'nett'], ['wait', 8], ['bub', 'w', 'genervt'], ['wait', 6], ['unprop', 'mw0'], ['unprop', 'mw1'], ['unprop', 'mw2']],
      fin(B, H) { for (const r in B.roles) H.mood(B.roles[r], 0.4); } },

    { nr: 8, id: 'waesche', g: 'T', ic: 'tupfer', cool: 0.5, w: 0.7, ev: ['rainStart'],
      name: L('Wäschetag', 'Laundry day'), doing: { a: L('kümmert sich um die Wäsche', 'hanging out the laundry') },
      when: (H, seed) => (seed && seed.type === 'rainStart') || (H.hour >= 8 && H.hour < 16 && !H.rain && H.season <= 2),
      cast(H, seed) { const rain = !!(seed && seed.type === 'rainStart') || H.rain; const c = []; for (const p of H.people) { if (!adult(p) || !H.free(p)) continue; const F = homeF(H, p); if (!F) continue; const ln = H.spot(F, 0.6, 1.45); if (!H.okW(ln[0], ln[1])) continue; c.push({ at: F.at, p, F }); } const ch = H.choose(c); if (!ch) return null;
        return mk(H, ch.F, { ln: [0.6, 1.45], st: [0.22, 1.45], bk: [0.3, 0.7] }, { a: ch.p }, { rain }); },
      steps: [['prop', 'ln', 'line', 'ln', { n: 5, wind: 1 }], ['if', B => B.rain, 15],
        ['set', 'ln', 'wind', 2], ['prop', 'bk', 'basket', 'bk', { full: 0 }], ['go', 'a', 'st', { run: 1, face: 'out' }], ['bub', 'a', 'angst'], ['wait', 0.7], ['set', 'ln', 'n', 4], ['wait', 0.6], ['set', 'ln', 'n', 3], ['set', 'bk', 'full', 1], ['wait', 0.6], ['set', 'ln', 'n', 1], ['wait', 0.6], ['set', 'ln', 'n', 0], ['unprop', 'bk'], ['end'],
        ['set', 'ln', 'n', 4], ['go', 'a', 'st', { face: 'out' }], ['face', 'a', 'out'], ['wait', 2], ['set', 'ln', 'n', 5], ['bub', 'a', 'nett'], ['wait', 8], ['rel', 'a', { home: 1 }], ['wait', 8]],
      fin(B) { void B; } },

    { nr: 10, id: 'feger', g: 'S', col: 'gelb', ic: 'feger', cool: 2, w: 0.6, main: 'f', ruf: { gemuetlich: 0.4 },
      name: L('Der Schornsteinfeger', 'The chimney sweep'), doing: { a: L('holt sich Glück beim Schornsteinfeger', 'touching the sweep for luck') },
      when: H => H.season === 2 && H.hour >= 9 && H.hour < 16 && !H.rain,
      cast(H) { const c = []; for (const p of H.people) { if (!adult(p) || !H.free(p)) continue; const h = H.homeOf(p), F = h ? wallF(H, h) : null; if (!F || !F.ok || F.hid) continue; c.push({ at: F.at, p, F, w: p.stats ? p.stats.aberglaube : 0 }); } /* LEITER */ c.sort((a, b) => b.w - a.w); const ch = H.choose(c.slice(0, Math.max(4, c.length >> 1))); if (!ch) return null;
        const B = mkWall(H, ch.F, { tp: [0.55, 0.7], ex: [2.4, -2.25], st0: [2.6, 1.55] }, { a: ch.p }); /* LEITER */ B.stat = { f: { look: 'feger', at: B.sp.st0, hat: 'tophat' } }; return B; },
      steps: [['prop', 'br', 'broom', '@f', { hold: 1 }], ['go', 'f', 'ld'], ['prop', 'ld', 'ladder', 'ld', { h: 15 }], ladH('ld'), ['face', 'f', 'in'], ladUp('f', 2.4), ['wait', 2.4], ladFx('soot', 15, 7), ['wait', 5], /* LEITER */ ['z', 'f', 0, 2], ['face', 'f', 'out'],
        ['go', 'a', 'tp'], ['face', 'a', 'f'], ['bub', 'a', 'herz'], ['fx', 'sparkle', '@f', { dz: 7, dur: 2.2 }], ['wait', 2.5], ['bub', 'a', 'lachen'], ['unprop', 'ld'], ['rel', 'a', { home: 1 }], ['go', 'f', 'ex'], ['fade', 'f'], ['wait', 1.6]],
      line: B => L('Der Schornsteinfeger ist bei ' + B.roles.a.first + ' auf dem Dach', 'The chimney sweep is on ' + B.roles.a.first + '’s roof'),
      res: B => L(B.roles.a.first + ' hat ihn berührt – das bringt Glück', B.roles.a.first + ' touched him – that brings luck'),
      fin(B, H) { H.mood(B.roles.a, 1.5); } },

    { nr: 13, id: 'date', g: 'S', col: 'gelb', ic: 'blume', cool: 1, w: 0.8, ruf: { gemuetlich: 0.3, lebendig: 0.3 },
      name: L('Erstes Date', 'First date'), doing: { '*': L('hat ein Date', 'on a date') },
      when: H => H.hour >= 14 && H.hour < 21 && !H.rain,
      cast(H) { const c = []; for (const p of H.people) { if (p.age < 16 || p.age > 45 || !p.crush || !H.free(p) || p.single === false) continue; const o = H.byId(p.crush); if (!o || !window.ALTER || !ALTER.ok(p, o) || !H.free(o) || o.home === p.home) continue;   /* ALTER */ if (!(o.crush === p.id || relOf(o, p) >= 25)) continue;
          const at = [p.x || 0, (p.y || 0) - 3], F = placeF(H, ['eisdiele', 'cafe', 'park', 'brunnen'], at) || lakeF(H) || homeF(H, o); if (F) c.push({ at: F.at, p, o, F }); } const ch = H.choose(c); if (!ch) return null;
        return mk(H, ch.F, { A1: [1, -0.45], A2: [1, 0.55] }, { a: ch.p, b: ch.o }); },
      steps: [['prop', 'fl', 'bouquet', '@a', { hold: 1 }], ['go', 'a', 'A1', { nowait: 1 }], ['go', 'b', 'A2', { nowait: 1 }], ['waitgo'], ['face', 'a', 'b'], ['face', 'b', 'a'], ['talk', 'a', 'b', 3], ['bub', 'a', 'verknallt'], ['wait', 1.5],
        ['unprop', 'fl'], ['prop', 'fl2', 'bouquet', '@b', { hold: 1 }], ['bub', 'b', 'herz'], ['fx', 'hearts', 'A2', { dz: 11, dur: 3 }], ['talk', 'a', 'b', 4], ['bub', 'b', 'lachen'], ['wait', 2], ['unprop', 'fl2']],
      line: B => L(B.roles.a.first + ' und ' + B.roles.b.first + ' haben ein Date', B.roles.a.first + ' and ' + B.roles.b.first + ' are on a date'),
      res: B => L('Es hat gefunkt – ' + B.roles.b.first + ' hat die Blumen behalten', 'Sparks flew – ' + B.roles.b.first + ' kept the flowers'),
      fin(B, H) { H.rel(B.roles.a, B.roles.b, 12); H.mood(B.roles.a, 1.5); H.mood(B.roles.b, 1.5); } },

    { nr: 14, id: 'antrag', g: 'S', col: 'gelb', ic: 'ring', cat: 'familie', cool: 2, w: 0.7, antrag: true, ruf: { gemuetlich: 0.4 },
      name: L('Heiratsantrag', 'Marriage proposal'), doing: { a: L('macht einen Heiratsantrag', 'proposing'), b: L('bekommt einen Heiratsantrag', 'being proposed to'), '*': L('klatscht beim Heiratsantrag', 'applauding a proposal') },
      when: H => H.hour >= 11 && H.hour < 20.5 && !H.rain,
      cast(H) { const done = (H.sl.fol.verlobt || []).flatMap(v => [v.a, v.b]), c = [];
        for (const p of H.people) { if (p.age < 20 || p.age > 50 || !H.free(p) || done.includes(p.id) || (window.BALLSAAL33 && BALLSAAL33.belegt(p.id)) /* 33-BALL */) continue; for (const k in p.rel) { if (p.rel[k] < 60) continue; const o = H.byId(+k); if (!o || !window.ALTER || !ALTER.ok(p, o) || (p.fam && p.fam.pa && p.fam.pa !== o.id) || (o.fam && o.fam.pa && o.fam.pa !== p.id) || (window.FAM && FAM.related && p.fam && o.fam && FAM.related(p, o)) || o.age < 20 || o.age > 55 || !H.free(o) || done.includes(o.id) || relOf(o, p) < 55 || o.last === p.last && o.home === p.home && Math.abs(o.age - p.age) > 14) continue; const F = lakeF(H) || placeF(H, ['brunnen', 'park', 'square'], [p.x, p.y]) || homeF(H, p); if (F) c.push({ at: F.at, p, o, F }); } }
        const ch = H.choose(c); if (!ch) return null; const kap = kapelleF(H); if (kap) ch.F = kap.F;   // 27B-FILM: etwa jeder vierte Antrag als Überraschung in der Kapelle
        return mk(H, ch.F, { A1: [1, -0.45], A2: [1, 0.55], c1: [1.6, -1.55], c2: [1.7, 1.65], k1: [0.35, -1.25], k2: [0.35, 1.3] }, { a: ch.p, b: ch.o }, kap ? { kap: kap.lv } : null); },
      steps: [['if', B => !!B.kap, 3], ['prop', 'kz1', 'kerzen', 'k1'], ['prop', 'kz2', 'kerzen', 'k2', { flip: 1 }], ['prop', 'kgl', 'glow', 'door', { flick: 1, h: 7, rgb: '255,196,120', k: 0.6 }],   // 27B-FILM: Kerzen an der Kapellentür (Orgel: AUDIO-Moment kapelle)
        ['go', 'a', 'A1', { nowait: 1 }], ['go', 'b', 'A2', { nowait: 1 }], ['waitgo'], ['face', 'a', 'b'], ['face', 'b', 'a'], ['talk', 'a', 'b', 3], ['prop', 'rg', 'ringbox', '@a', { hold: 1 }], ['bub', 'a', 'herz'], ['wait', 2.5],
        ['bub', 'b', 'verknallt'], ['fx', 'hearts', 'A2', { dz: 9.5, dur: 3.5 }], ['extras', 'x', 2, ['c1', 'c2'], { r: 10, face: 'a' }], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'lachen'], ['fx', 'confetti', 'A1', { dz: 9.5, dur: 2 }], ['wait', 2.5],
        ['unprop', 'rg'], ['talk', 'a', 'b', 3], ['rel', 'x0'], ['rel', 'x1'], ['call', (B, H, I) => { if (B.kap) kapelleMiete(B); H.antrag(I.def, B, I.def.antrag.feier); }], ['wait', 2],
        ['if', B => !!B.kap, 3], ['unprop', 'kz1'], ['unprop', 'kz2'], ['unprop', 'kgl']],
      line: B => B.kap ? L(B.roles.a.first + ' macht ' + B.roles.b.first + ' in der Kapelle einen Heiratsantrag', B.roles.a.first + ' proposes to ' + B.roles.b.first + ' in the chapel') : L(B.roles.a.first + ' macht ' + B.roles.b.first + ' einen Heiratsantrag', B.roles.a.first + ' proposes to ' + B.roles.b.first),
      res: B => B && B.kap ? L('Die Antwort war Ja – bei Kerzenlicht. Die Kapelle war gemietet (' + kapGeb(B.kap) + ' G für die Stadt).', 'The answer was yes – by candlelight. The chapel was hired (' + kapGeb(B.kap) + ' G for the town).') : L('Die Antwort war Ja – Antrag zur Feier im Rathaus', 'The answer was yes – party request at the town hall'),
      fin(B, H) { H.rel(B.roles.a, B.roles.b, 15); H.mood(B.roles.a, 2); H.mood(B.roles.b, 2); const f = H.sl.fol; (f.verlobt || (f.verlobt = [])).push({ a: B.roles.a.id, b: B.roles.b.id, d: H.day }); f.antragN = (f.antragN || 0) + 1; if (B.kap) f.antragK = (f.antragK || 0) + 1; delete f.kapNext; },   // 27B-FILM: Zähler für „etwa 1 von 4“
      antrag: { feier: { key: 'feier', who: 'a', title: L('{f} und {o} fragen: Dürfen wir auf dem Marktplatz feiern?', '{f} and {o} ask: may we celebrate on the market square?'),
        lines: [L('Wir haben uns verlobt! Die Hochzeit soll am Wochenende sein. Dürfen wir danach auf dem Marktplatz feiern, {name}?', 'We got engaged! The wedding is this weekend. May we celebrate on the market square afterward, {name}?')],
        def: 'wirt', still: L('Niemand hat geantwortet – also wird im Wirtshaus gefeiert.', 'Nobody answered – so the party will be at the tavern.'),
        opts: [{ id: 'ja', label: L('Ja, feiert auf dem Platz!', 'Yes, celebrate on the square!'), res: L('{f} und {o} feiern auf dem Marktplatz.', '{f} and {o} will celebrate on the market square.'), eff: (B, H) => { (H.sl.fol.feier || (H.sl.fol.feier = {}))[B.roles.a ? B.roles.a.id : 0] = 'platz'; H.herz(1); H.mood(B.roles.a, 1.5); H.mood(B.roles.b, 1.5); } },
          { id: 'geld', label: L('Ja, mit 150 G Zuschuss', 'Yes, with a 150 G grant'), res: L('Feier auf dem Marktplatz – die Stadt gibt 150 G dazu.', 'Party on the market square – the town adds 150 G.'), eff: (B, H) => { const ok = G.S.gold >= 150; if (ok) G.S.gold -= 150; (H.sl.fol.feier || (H.sl.fol.feier = {}))[B.roles.a ? B.roles.a.id : 0] = ok ? 'zuschuss' : 'platz'; H.herz(ok ? 2 : 1); H.mood(B.roles.a, 2.5); H.mood(B.roles.b, 2.5); } },
          { id: 'wirt', label: L('Lieber im Wirtshaus', 'Better at the tavern'), res: L('Die Feier findet im Wirtshaus statt.', 'The party will be at the tavern.'), eff: (B, H) => { (H.sl.fol.feier || (H.sl.fol.feier = {}))[B.roles.a ? B.roles.a.id : 0] = 'wirt'; } }] } } },

    { nr: 17, id: 'geburtstag', g: 'S', col: 'gelb', ic: 'torte', cat: 'familie', cool: 0.5, w: 1,
      name: L('Kindergeburtstag', 'Kid’s birthday party'), doing: { a: L('feiert Geburtstag', 'celebrating a birthday'), '*': L('ist zum Geburtstag eingeladen', 'invited to a birthday party') },
      when: H => H.hour >= 13 && H.hour < 18.5 && !H.rain,
      cast(H) { const y = yearOf(H), d = H.day % 48, f = H.sl.fol.bday || (H.sl.fol.bday = {}), c = [];
        for (const p of H.people) { if (p.age < 4 || p.age > 12 || !H.free(p) || f[p.id] === y) continue; if (!H.force && ((p.seed >>> 0) % 48) !== d) continue; const F = homeF(H, p); if (F && H.okW(...H.spot(F, 0.85, 1.25))) c.push({ at: F.at, p, F }); }
        const ch = H.choose(c); if (!ch) return null; return mk(H, ch.F, { bal: [0.15, -1.25], k: [0.4, 1.25], pot: [0.85, 1.25], g0: [0.85, 0.35], g1: [0.9, 2.15], g2: [0.45, 2.05], pp: [0.65, 0.8] }, { a: ch.p }); },
      steps: [['prop', 'bl', 'balloons', 'bal', { v: 2 }], ['go', 'a', 'k', { face: 'out' }], ['prop', 'pt', 'pot', 'pot'], ['bub', 'a', 'lachen'],
        ['prop', 'gf0', 'gift', '@x0', { hold: 1, v: 0 }], ['prop', 'gf1', 'gift', '@x1', { hold: 1, v: 1 }], ['prop', 'gf2', 'gift', '@x2', { hold: 1, v: 3 }],
        ['extras', 'x', 3, ['g0', 'g1', 'g2'], { r: 16, f: p => p.age >= 4 && p.age <= 13, face: 'a' }], ['face', 'a', 'out'],
        ['unprop', 'gf0'], ['bub', 'a', 'herz'], ['wait', 1.2], ['unprop', 'gf1'], ['wait', 1], ['unprop', 'gf2'], ['fx', 'confetti', 'k', { dz: 8.5 }], ['bub', 'x1', 'lachen'],
        ['pace', 'x0', 'pp', 'g0', 2], ['wait', 4], ['bub', 'x0', 'idee'], ['fx', 'sparkle', 'pot', { dz: 3, dur: 2 }], ['bub', 'a', 'lachen'], ['bub', 'x2', 'lachen'], ['wait', 3],
        ['call', (B, H, I) => { for (const r of ['x0', 'x1', 'x2']) if (I.roles[r]) { H.rel(B.roles.a, I.roles[r], 8); H.mood(I.roles[r], 1); } }], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['wait', 2], ['unprop', 'pt']],
      line: B => L(B.roles.a.first + ' wird ' + Math.round(B.roles.a.age) + ' – Kindergeburtstag im Garten', B.roles.a.first + ' turns ' + Math.round(B.roles.a.age) + ' – birthday party in the yard'),
      res: () => L('Topf gefunden, alle satt und glücklich', 'Games played, cake gone, everyone happy'),
      fin(B, H) { const f = H.sl.fol.bday || (H.sl.fol.bday = {}); f[B.roles.a.id] = yearOf(H); H.mood(B.roles.a, 2.5); } },

    { nr: 18, id: 'einschulung', g: 'S', col: 'gelb', ic: 'tuete', cat: 'familie', cool: 6, w: 1,
      name: L('Einschulung', 'First day of school'), doing: { '*': L('ist bei der Einschulung', 'at the first day of school') },
      when: H => H.season === 2 && H.cal && H.cal.month === 8 && H.cal.dom <= 2 && H.hour >= 7 && H.hour < 10.5,
      cast(H) { const sc = H.blds(['schule'])[0]; if (!sc) return null; const F = H.front(sc); if (!F) return null;
        const ks = H.people.filter(p => p.age >= 5 && p.age <= 7 && H.free(p, { school: 1 })).sort((a, b) => Math.abs(a.age - 6) - Math.abs(b.age - 6)).slice(0, 3); if (!ks.length) return null;
        const roles = {}; ks.forEach((k, i) => { roles['k' + i] = k; const par = H.people.find(q => q.home === k.home && q.age >= 22 && H.free(q) && !Object.values(roles).includes(q)); if (par) roles['p' + i] = par; });
        if (!H.force && H.pref === 'view' && !H.inView(F.at[0], F.at[1], 12)) return null;
        return mk(H, F, { k0: [0.95, -0.7], k1: [0.95, 0.35], k2: [0.95, 1.4], p0: [0.45, -0.7], p1: [0.45, 0.35], p2: [0.45, 1.4], ph: [2.3, 0.35] }, roles, { main: 'k0' }); },
      main: 'k0',
      steps: [['prop', 'c0', 'cone', '@k0', { hold: 1, v: 0 }], ['prop', 'c1', 'cone', '@k1', { hold: 1, v: 1 }], ['prop', 'c2', 'cone', '@k2', { hold: 1, v: 2 }],
        ['go', 'k0', 'k0', { nowait: 1 }], ['go', 'k1', 'k1', { nowait: 1 }], ['go', 'k2', 'k2', { nowait: 1 }], ['go', 'p1', 'p1', { nowait: 1 }], ['go', 'p2', 'p2', { nowait: 1 }], ['go', 'p0', 'ph', { nowait: 1 }], ['waitgo'],
        ['face', 'k0', 'out'], ['face', 'k1', 'out'], ['face', 'k2', 'out'], ['face', 'p1', 'out'], ['face', 'p2', 'out'], ['face', 'p0', 'k1'], ['wait', 1.2],
        ['fx', 'flash', '@p0', { dz: 9, dur: 0.6 }], ['bub', 'k0', 'lachen'], ['bub', 'k1', 'lachen'], ['wait', 2], ['fx', 'flash', '@p0', { dz: 9, dur: 0.6 }], ['bub', 'p1', 'herz'], ['wait', 2],
        ['go', 'k0', 'door', { nowait: 1 }], ['go', 'k1', 'door', { nowait: 1 }], ['go', 'k2', 'door', { nowait: 1 }], ['waitgo'], ['unprop', 'c0'], ['unprop', 'c1'], ['unprop', 'c2'], ['rel', 'k0'], ['rel', 'k1'], ['rel', 'k2'], ['bub', 'p0', 'herz'], ['wait', 2]],
      line: () => L('Einschulung: die Erstklässler mit Schultüte vor der Schule', 'First day of school: the first-graders with their lunch boxes outside the school'),
      res: () => L('Klassenfoto im Kasten', 'Class photo taken'),
      fin(B, H) { for (const r in B.roles) H.mood(B.roles[r], 1.2); } },

    { nr: 19, id: 'auszug', g: 'S', col: 'blau', ic: 'koffer', cat: 'familie', cool: 0.5, w: 1, ev: ['moved'], evOnly: true,
      name: L('Auszug von daheim', 'Moving out'), doing: { a: L('zieht von daheim aus', 'moving out'), m: L('winkt zum Abschied', 'waving goodbye') },
      evOk: e => !!(e.people && e.people.length === 1 && e.people[0].age >= 17 && e.people[0].age <= 27 && e.from),
      cast(H, seed) { let p, from; if (seed && seed.people) { p = seed.people[0]; from = seed.from; } else { for (const q of H.people) { if (q.age < 17 || q.age > 26 || !H.free(q)) continue; const h = H.homeOf(q); if (h && H.people.some(o => o.home === q.home && o.age >= q.age + 16)) { p = q; from = h; break; } } }
        if (!p || !from || !H.free(p)) return null; const m = H.people.find(o => o.home === from.id && o !== p && o.age >= p.age + 15 && H.free(o)); const F = H.front(from); if (!F) return null;
        return mk(H, F, { y0: [0.35, 0], w: [0.12, 0.85], away: [3.2, -0.6] }, m ? { a: p, m } : { a: p }); },
      steps: [['prop', 'kf', 'suitcase', '@a', { hold: 1, dx: 2 }], ['go', 'a', 'y0'], ['go', 'm', 'w'], ['face', 'm', 'a'], ['face', 'a', 'm'], ['talk', 'a', 'm', 3], ['bub', 'm', 'traurig'], ['wait', 1],
        ['prop', 'hk', 'hanky', '@m', { hold: 1 }], ['go', 'a', 'away'], ['face', 'm', 'away'], ['bub', 'a', 'lachen'], ['wait', 3], ['unprop', 'hk'], ['rel', 'm', { home: 1 }], ['unprop', 'kf']],
      line: B => L(B.roles.a.first + ' zieht von daheim aus', B.roles.a.first + ' is leaving home'),
      res: B => L(B.roles.a.first + ' hat jetzt ein eigenes Zuhause', B.roles.a.first + ' now has a home of their own'),
      fin(B, H) { H.mood(B.roles.a, 1); if (B.roles.m) H.mood(B.roles.m, -0.3); } },

    { nr: 20, id: 'streit', g: 'S', col: 'blau', ic: 'streit', cool: 2, w: 0.5, bad: true, main: 'b',
      name: L('Streit und Versöhnung', 'Quarrel and making up'), doing: { a: L('streitet sich', 'arguing'), b: L('braucht etwas Abstand', 'needing some space') },
      when: H => H.hour >= 8 && H.hour < 21,
      cast(H) { const c = []; for (const p of H.people) { if (!adult(p) || !H.free(p) || (!H.force && (p.stress || 0) < 45)) continue; const o = H.people.find(q => q !== p && q.home === p.home && adult(q) && H.free(q) && (H.force || (q.stress || 0) >= 40)); if (!o || p.id > o.id) continue; const F = homeF(H, p); if (F) c.push({ at: F.at, p, o, F }); }
        const ch = H.choose(c); if (!ch) return null; const pk = placeF(H, ['park', 'brunnen'], ch.F.at), B = mk(H, ch.F, { s1: [0.7, -0.5], s2: [0.7, 0.5], bench: [3, 2] }, { a: ch.p, b: ch.o });
        if (pk && Math.hypot(pk.at[0] - ch.F.at[0], pk.at[1] - ch.F.at[1]) < 260) B.sp.bench = H.fix(H.spot(pk, 0.9, 0.4), pk); return B; },
      steps: [['go', 'a', 's1', { nowait: 1 }], ['go', 'b', 's2', { nowait: 1 }], ['waitgo'], ['face', 'a', 'b'], ['face', 'b', 'a'], ['bub', 'a', 'streit'], ['talk', 'a', 'b', 2.5], ['bub', 'b', 'streit'], ['talk', 'a', 'b', 2.5], ['bub', 'a', 'wut'], ['wait', 1],
        ['prop', 'kf', 'suitcase', '@b', { hold: 1, dx: 2 }], ['rel', 'a', { home: 1 }], ['go', 'b', 'bench'], ['face', 'b', 'out'], ['prop', 'kf2', 'suitcase', 'bench', { dx: 4 }], ['unprop', 'kf'], ['bub', 'b', 'traurig'], ['wait', 6], ['unprop', 'kf2'],
        ['call', (B, H) => { H.sl.pend.push({ nr: 120, at: H.day + G.S.time + 0.9, a: B.roles.a.id, b: B.roles.b.id }); }]],
      line: B => L(B.roles.a.first + ' und ' + B.roles.b.first + ' haben sich gestritten', B.roles.a.first + ' and ' + B.roles.b.first + ' had a quarrel'),
      res: B => L(B.roles.b.first + ' sitzt mit dem Koffer auf der Bank – morgen sieht es anders aus', B.roles.b.first + ' sits on the bench with a suitcase – tomorrow is another day'),
      fin(B, H) { H.rel(B.roles.a, B.roles.b, -4); } },

    { nr: 120, id: 'versoehnung', g: 'S', col: 'gelb', ic: 'blume', cool: 0, w: 1, evOnly: true,
      name: L('Versöhnung', 'Making up'), doing: { '*': L('versöhnt sich', 'making up') },
      cast(H, seed) { if (!seed || !seed.a) return null; const a = H.byId(seed.a), b = H.byId(seed.b); if (!a || !b || !H.free(a) || !H.free(b)) return null; const F = homeF(H, a); if (!F) return null; return mk(H, F, { m1: [0.8, -0.45], m2: [0.8, 0.55] }, { a, b }); },
      steps: [['prop', 'fl', 'bouquet', '@a', { hold: 1 }], ['go', 'a', 'm1', { nowait: 1 }], ['go', 'b', 'm2', { nowait: 1 }], ['waitgo'], ['face', 'a', 'b'], ['face', 'b', 'a'], ['talk', 'a', 'b', 3],
        ['unprop', 'fl'], ['prop', 'fl2', 'bouquet', '@b', { hold: 1 }], ['bub', 'b', 'herz'], ['fx', 'hearts', 'm2', { dz: 9.5, dur: 3 }], ['bub', 'a', 'herz'], ['wait', 3], ['unprop', 'fl2'], ['rel', 'a', { home: 1 }], ['rel', 'b', { home: 1 }]],
      line: B => L(B.roles.a.first + ' bringt ' + B.roles.b.first + ' Blumen', B.roles.a.first + ' brings ' + B.roles.b.first + ' flowers'),
      res: () => L('Wieder versöhnt', 'Friends again'),
      fin(B, H) { H.rel(B.roles.a, B.roles.b, 10); H.relief(B.roles.a, 15); H.relief(B.roles.b, 15); } },

    { nr: 25, id: 'schicht', g: 'T', ic: 'tupfer', cool: 0.3, w: 1, main: 'w0', ruf: { fleissig: 1 },
      name: L('Schichtwechsel', 'Shift change'),
      when: H => { const h = H.hour; return (h >= 6.8 && h < 7.6) || (h >= 14.8 && h < 15.6) || (h >= 16.8 && h < 17.8) || (h >= 22.8 && h < 23.4); },
      cast(H) { const c = []; for (const b of H.blds(Object.keys(G.BDEF).filter(k => !G.BDEF[k].cap && G.BDEF[k].jobs))) { const ws = H.workers(b); if (ws.length < 6) continue; const ce = H.center(b), d = SIM.DB(b); c.push({ at: H.front(b).at, b, ce, d, ws }); } const ch = H.choose(c); if (!ch) return null;
        const out = ch.ws.filter(p => (p.st === 'walk' || p.st === 'out') && Math.hypot(p.x - ch.at[0], p.y - ch.at[1]) < 90).slice(0, 3), roles = {}, loose = []; out.forEach((p, i) => { roles['w' + i] = p; loose.push('w' + i); });
        return { at: ch.at, o: [0, 1], sp: { roof: [ch.ce[0], ch.ce[1], 18 + 9 * Math.max(ch.d.w, ch.d.h)] }, roles, loose, b: ch.b }; },
      steps: [['fx', 'steam', 'roof', { dur: 4.5 }], ['prop', 't0', 'thermos', '@w0', { hold: 1 }], ['prop', 't1', 'thermos', '@w1', { hold: 1 }], ['prop', 't2', 'thermos', '@w2', { hold: 1 }], ['bub', 'w0', 'kaffee'], ['wait', 3], ['bub', 'w1', 'lachen'], ['wait', 12]] },

    { nr: 29, id: 'befoerderung', g: 'S', col: 'gelb', ic: 'urkunde', cool: 2, w: 0.6, ruf: { fleissig: 0.8 },
      name: L('Beförderung', 'Promotion'), doing: { a: L('wird befördert', 'getting promoted'), bo: L('überreicht eine Urkunde', 'handing over a certificate'), '*': L('klatscht für die Beförderung', 'applauding a promotion') },
      when: H => H.hour >= 9 && H.hour < 17 && !H.rain,
      cast(H) { const c = []; for (const b of H.blds(Object.keys(G.BDEF).filter(k => !G.BDEF[k].cap && G.BDEF[k].jobs))) { const ws = H.workers(b).filter(p => H.free(p, { work: b.id })); if (ws.length < 2) continue; let bo = H.people.find(p => p.pacht === b.id && H.free(p, { work: b.id })) || ws.slice().sort((x, y) => y.age - x.age)[0]; const w = ws.filter(p => p !== bo).sort((x, y) => (y.stats ? y.stats.fleiss : 0) - (x.stats ? x.stats.fleiss : 0))[0]; if (!w || !bo) continue; const F = H.front(b); if (F) c.push({ at: F.at, F, bo, w }); }
        const ch = H.choose(c); if (!ch) return null; return mk(H, ch.F, { bs: [0.55, -0.5], wk: [0.55, 0.5], c1: [1.3, -1.45], c2: [1.4, 1.55] }, { a: ch.w, bo: ch.bo }); },
      steps: [['go', 'bo', 'bs', { nowait: 1 }], ['go', 'a', 'wk', { nowait: 1 }], ['waitgo'], ['face', 'bo', 'a'], ['face', 'a', 'bo'], ['prop', 'ce', 'cert', '@bo', { hold: 1 }], ['extras', 'x', 2, ['c1', 'c2'], { r: 10, f: adult, face: 'a' }],
        ['talk', 'bo', 'a', 2.5], ['unprop', 'ce'], ['prop', 'ce2', 'cert', '@a', { hold: 1 }], ['bub', 'a', 'herz'], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'lachen'], ['fx', 'confetti', 'wk', { dz: 9.5, dur: 2 }], ['wait', 3],
        ['rel', 'x0'], ['rel', 'x1'], ['unprop', 'ce2'], ['rel', 'bo'], ['wait', 1]],
      line: B => L(B.roles.a.first + ' wird befördert (' + bname(B.b) + ')', B.roles.a.first + ' gets a promotion (' + bname(B.b) + ')'),
      res: B => L(B.roles.a.first + ' bekommt 40 G Prämie', B.roles.a.first + ' gets a 40 G bonus'),
      fin(B, H) { const p = B.roles.a; if (p) { p.geld = (p.geld || 0) + (window.WOHL ? 400 : 40); H.mood(p, 2);   /* WOHL */ H.rel(p, B.roles.bo, 5); } } },

    { nr: 32, id: 'handwerker', g: 'S', col: 'blau', ic: 'leiter', cool: 0.3, w: 0.6, ev: ['upgraded', 'garden', 'renovated'], main: 'm', ruf: { fleissig: 0.5 },
      name: L('Handwerker am Haus', 'Painters at the house'), doing: { a: L('schaut dem Maler zu', 'watching the painter') },
      evOk: e => !!(e.b && G.BDEF[e.b.t] && G.BDEF[e.b.t].cap),
      when: H => H.hour >= 8 && H.hour < 17 && !H.rain,
      cast(H, seed) { let b = seed && seed.b, p = seed && seed.p; if (!b) { const c = []; for (const q of H.people) { if (!adult(q) || !H.free(q)) continue; const F = homeF(H, q); if (F) c.push({ at: F.at, p: q, b: F.b }); } const ch = H.choose(c); if (!ch) return null; b = ch.b; p = ch.p; }
        if (!p || !H.free(p)) p = H.people.find(q => q.home === b.id && adult(q) && H.free(q)); if (!p) return null; const F = wallF(H, b); if (!F || F.hid) return null; /* LEITER: sichtbare Wand dieses Hauses */
        const B = mkWall(H, F, { bkt: [-0.2, 0.5], wt: [0.85, 1.1], ex: [1.8, 1.4], st0: [2.6, 3.2] }, { a: p }); B.stat = { m: { look: 'maler', at: B.sp.st0 } }; return B; },
      steps: [['go', 'm', 'ld'], ['prop', 'ld', 'ladder', 'ld', { h: 14 }], ladH('ld'), ['prop', 'bk', 'bucket', 'bkt', { v: 1 }], ['prop', 'br', 'brush', '@m', { hold: 1, v: 1 }], ['face', 'm', 'in'], ladUp('m', 2), ['wait', 2], ladFx('drops', 10.5, 11), /* LEITER */
        ['go', 'a', 'wt'], ['face', 'a', 'm'], ['bub', 'a', 'idee'], ['wait', 7], ['bub', 'a', 'nett'], ['z', 'm', 0, 1.8], ['unprop', 'br'], ['unprop', 'ld'], ['unprop', 'bk'], ['face', 'm', 'out'], ['rel', 'a'], ['go', 'm', 'ex'], ['go', 'm', 'st0'], ['fade', 'm'], ['wait', 1.5]],
      line: B => L('Der Maler streicht bei ' + B.roles.a.first + ' die Fassade', 'The painter is doing ' + B.roles.a.first + '’s façade'),
      res: () => L('Frisch gestrichen', 'Freshly painted'),
      fin(B, H) { H.mood(B.roles.a, 1); } },

    { nr: 34, id: 'lehrling', g: 'T', ic: 'tupfer', cool: 2, w: 0.5,
      name: L('Lehrling-Missgeschick', 'Apprentice mishap'), doing: { a: L('hat ein Blech fallen lassen', 'just dropped a tray') },
      when: H => H.hour >= 7 && H.hour < 17,
      cast(H) { const c = []; for (const b of H.blds(['baeckerei', 'cafe', 'imbiss', 'gemischt', 'diner', 'pizzeria'])) { const w = H.workers(b).find(p => p.age >= 15 && p.age <= 24 && H.free(p, { work: b.id })); if (!w) continue; const F = H.front(b); if (F) c.push({ at: F.at, F, w }); } const ch = H.choose(c); if (!ch) return null;
        return mk(H, ch.F, { dp: [0.9, 0.3], t0: [1.15, 0.0], t1: [0.8, 0.85], t2: [1.3, 0.7], f0: [3.5, -2.5], f1: [3.2, 3.0], f2: [4.0, 0.5] }, { a: ch.w }); },
      steps: [['prop', 'tr', 'tray', '@a', { z: 5 }], ['go', 'a', 'dp'], ['face', 'a', 'out'], ['wait', 0.5], ['unprop', 'tr'], ['prop', 'tr2', 'tray', 'dp', { dx: 2 }], ['fx', 'buns', 'dp', { dur: 1.4 }], ['bub', 'a', 'angst'],
        ['prop', 'pg0', 'pigeon', 'f0', { v: 0 }], ['move', 'pg0', 't0', 1.6, { z0: 18, z1: 0 }], ['prop', 'pg1', 'pigeon', 'f1', { v: 1, flip: 1 }], ['move', 'pg1', 't1', 1.9, { z0: 20.5, z1: 0 }], ['prop', 'pg2', 'pigeon', 'f2', { v: 2 }], ['move', 'pg2', 't2', 2.2, { z0: 17, z1: 0 }],
        ['wait', 2.5], ['bub', 'a', 'naja'], ['wait', 3], ['go', 'a', 'door'], ['rel', 'a'], ['unprop', 'tr2'], ['wait', 1.5], ['move', 'pg0', 'f0', 1.5, { z0: 0, z1: 18 }], ['move', 'pg1', 'f1', 1.5, { z0: 0, z1: 18 }], ['move', 'pg2', 'f2', 1.5, { z0: 0, z1: 18 }], ['wait', 1.3], ['unprop', 'pg0'], ['unprop', 'pg1'], ['unprop', 'pg2']] },

    { nr: 43, id: 'sturz', g: 'S', col: 'orange', ic: 'pflaster', cool: 0.2, w: 1, ev: ['accident'], evOnly: true,
      name: L('Sturz mit dem Rad', 'Bike spill'), doing: { a: L('hat sich das Knie aufgeschürft', 'skinned a knee'), h: L('hilft mit einem Pflaster', 'helping with a bandage') },
      evOk: e => !!e.p,
      cast(H, seed) { let p = seed && seed.p; if (!p) p = H.people.find(q => q.age >= 7 && q.age <= 16 && H.free(q) && (q.st === 'out' || q.st === 'walk')) || H.people.find(q => q.age >= 7 && q.age <= 16 && H.free(q)); if (!p || !H.free(p, { hurt: 1 })) return null;
        let at = p.st === 'out' || p.st === 'walk' ? [Math.floor(p.x / 16) * 16 + 8, Math.floor((p.y - 3) / 16) * 16 + 8] : null; let F; if (at && H.okW(at[0], at[1])) F = { at, o: [0, 1], s: [1, 0], b: null }; else F = homeF(H, p); if (!F) return null;
        const ar = H.blds(['arzt']).map(b => H.workers(b)).flat().filter(q => H.free(q, { work: q.job }) && Math.hypot(q.x - F.at[0], q.y - F.at[1]) < 200); const h = ar[0] || H.near(F.at, 10, adult, 1)[0];
        const B = mk(H, F, { st: [0.3, 0] }, h ? { a: p, h } : { a: p }); B.sp.bk = beside(H, B.sp.st, 12); B.sp.hp = beside(H, B.sp.st, -15); return B; },
      steps: [['go', 'a', 'st'], ['prop', 'bk', 'bike', 'bk'], ['face', 'a', 'out'], ['bub', 'a', 'traurig'], ['wait', 2], ['go', 'h', 'hp', { run: 1 }], ['face', 'h', 'a'], ['face', 'a', 'h'], ['bub', 'h', 'nett'], ['talk', 'a', 'h', 2.5], ['pbub', 'a', 'pflaster', 2.6], ['wait', 1], ['bub', 'a', 'lachen'], ['wait', 2], ['rel', 'h'], ['unprop', 'bk'], ['wait', 1]],
      line: B => L(B.roles.a.first + ' ist vom Rad gefallen', B.roles.a.first + ' fell off the bike'),
      res: B => B.roles.h ? L(B.roles.h.first + ' hat ein Pflaster geklebt – alles halb so wild', B.roles.h.first + ' put on a bandage – no harm done') : L('Nur ein Kratzer', 'Just a scratch'),
      fin(B, H) { if (B.roles.h) H.rel(B.roles.a, B.roles.h, 10); } },

    { nr: 54, id: 'laub', g: 'T', ic: 'tupfer', cool: 1, w: 0.8, ruf: { gemuetlich: 0.5 },
      name: L('Laubhaufen', 'Leaf pile'), doing: { a: L('recht das Laub zusammen', 'raking leaves'), '*': L('springt in den Laubhaufen', 'jumping into the leaf pile') },
      when: H => H.season === 2 && H.hour >= 10 && H.hour < 17 && !H.rain,
      cast(H) { const c = []; for (const b of H.blds(['park', 'schule', 'spielplatz', 'rathaus', 'kindergarten', 'chapel'])) { const F = H.front(b); if (F && H.okW(...H.spot(F, 1.1, 0.9))) c.push({ at: F.at, F }); } const ch = H.choose(c); if (!ch) return null;
        const a = H.near(ch.F.at, 14, p => p.age >= 25, 1)[0]; if (!a) return null; return mk(H, ch.F, { pile: [1.1, 0.9], ra: [0.85, 0.15], kA: [1.15, 0.85], kB: [1.05, 1.15] }, { a }); },
      steps: [['prop', 'lv', 'leaves', 'pile', { h: 0.3 }], ['prop', 'rk', 'rake', '@a', { hold: 1 }], ['go', 'a', 'ra'], ['face', 'a', 'pile'], ['tween', 'lv', 'h', 1, 5], ['wait', 5],
        ['extras', 'x', 2, ['kA', 'kB'], { r: 14, run: 1, f: p => p.age >= 5 && p.age <= 12 }], ['fx', 'leaves', 'pile', { dur: 1.6 }], ['set', 'lv', 'h', 0.35], ['bub', 'x0', 'lachen'], ['bub', 'x1', 'lachen'], ['bub', 'a', 'genervt'], ['wait', 2], ['fx', 'leaves', 'pile', { dur: 1.6 }], ['wait', 2],
        ['rel', 'x0'], ['rel', 'x1'], ['tween', 'lv', 'h', 0.9, 4], ['wait', 4], ['unprop', 'rk'], ['rel', 'a'], ['wait', 3]] },

    { nr: 74, id: 'video', g: 'T', ic: 'tupfer', cool: 0.8, w: 1,
      name: L('Videothek-Freitag', 'Video store Friday'), doing: { '*': L('steht an der Videothek an', 'waiting in line at the video store') },
      when: H => H.cal && H.cal.wd === 4 && H.hour >= 18 && H.hour < 22,
      cast(H) { const v = H.blds(['videothek'])[0]; if (!v) return null; const F = H.front(v); if (!F) return null; if (!H.force && H.pref === 'view' && !H.inView(F.at[0], F.at[1], 10)) return null;
        const pool = H.near(F.at, 8, p => p.age >= 12, 2); return mk(H, F, { q0: [0.75, 0.6], q1: [1.15, 1.2], q2: [1.55, 1.8], o1: [1.2, -1.0], o2: [1.5, -0.4] }, pool.length >= 2 ? { a: pool[0], b: pool[1] } : {}, { main: 'x0' }); },
      main: 'x0',
      steps: [['extras', 'x', 3, ['q0', 'q1', 'q2'], { r: 14, f: p => p.age >= 12, face: 'door' }], ['bub', 'x0', 'naja'], ['wait', 2], ['go', 'a', 'o1'], ['face', 'a', 'out'], ['bub', 'a', 'traurig'], ['wait', 1.5],
        ['prop', 'vh', 'vhs', '@b', { hold: 1 }], ['go', 'b', 'o2'], ['bub', 'b', 'lachen'], ['bub', 'x1', 'genervt'], ['wait', 3], ['rel', 'a', { home: 1 }], ['rel', 'b', { home: 1 }], ['rel', 'x0', { into: 'b', sub: 'kauf' }], ['wait', 2], ['rel', 'x1'], ['rel', 'x2'], ['wait', 2]] },

    { nr: 77, id: 'telefon', g: 'T', ic: 'tupfer', cool: 0.6, w: 1,
      name: L('Schlange an der Telefonzelle', 'Line at the phone booth'), doing: { a: L('telefoniert ewig', 'on the phone forever'), '*': L('wartet auf die Telefonzelle', 'waiting for the phone booth') },
      when: H => H.hour >= 17 && H.hour < 22,
      cast(H) { const c = []; for (const b of H.blds(['phonebox'])) { const F = H.front(b); if (F) c.push({ at: F.at, F }); } const ch = H.choose(c); if (!ch) return null; const a = H.near(ch.F.at, 16, p => p.age >= 12 && p.age <= 20, 1)[0]; if (!a) return null;
        return mk(H, ch.F, { ph: [0.25, 0], w0: [0.8, 0.65], w1: [1.25, 1.25], w2: [1.7, 1.85] }, { a }); },
      steps: [['go', 'a', 'ph'], ['face', 'a', 'in'], ['extras', 'x', 3, ['w0', 'w1', 'w2'], { r: 12, f: p => p.age >= 10, face: 'ph' }], ['bub', 'a', 'herz'], ['fx', 'tap', '@x0', { dur: 9 }], ['fx', 'tap', '@x1', { dur: 9 }], ['wait', 2], ['bub', 'x0', 'genervt'], ['wait', 2], ['bub', 'a', 'lachen'], ['bub', 'x1', 'naja'], ['wait', 3], ['bub', 'x2', 'genervt'], ['wait', 2],
        ['rel', 'a'], ['go', 'x0', 'ph'], ['face', 'x0', 'in'], ['wait', 1], ['rel', 'x0'], ['rel', 'x1'], ['rel', 'x2'], ['wait', 1]] },

    { nr: 80, id: 'mixtape', g: 'S', col: 'gelb', ic: 'kassette', cool: 1.5, w: 0.8, ruf: { lebendig: 0.4 },
      name: L('Mixtape-Übergabe', 'Mixtape delivery'), doing: { a: L('steckt heimlich eine Kassette in den Briefkasten', 'secretly dropping off a mixtape') },
      when: H => H.hour >= 9 && H.hour < 21,
      cast(H) { const c = []; for (const p of H.people) { if (p.age < 13 || p.age > 21 || !p.crush || !H.free(p)) continue; const o = H.byId(p.crush); if (!o || !window.ALTER || !ALTER.ok(p, o) || o.home === p.home) continue;   /* ALTER */ const F = homeF(H, o); if (F) c.push({ at: F.at, p, o, F }); } const ch = H.choose(c); if (!ch) return null;
        return mk(H, ch.F, { mb: [0.35, -0.85], st: [0.15, -0.45], run: [3, -2.2] }, { a: ch.p, b: ch.o }, { loose: ['b'] }); },
      steps: [['prop', 'mb', 'mailbox', 'mb', { flag: 0 }], ['prop', 'tp', 'tape', '@a', { hold: 1 }], ['go', 'a', 'st'], ['face', 'a', 'mb'], ['bub', 'a', 'verknallt'], ['wait', 1.2], ['unprop', 'tp'], ['fx', 'arc', '@a', { to: 'mb', dz: 5.5, tz: 5, dur: 0.5, c: 'k' }], ['set', 'mb', 'flag', 1], ['wait', 0.6],
        ['go', 'a', 'run', { run: 1 }], ['bub', 'a', 'herz'], ['wait', 1], ['if', B => !!(B.roles.b && B.roles.b.st !== 'in' && B.roles.b.st !== 'away'), 1], ['bub', 'b', 'frage'], ['wait', 2], ['rel', 'a'], ['wait', 2]],
      line: B => L(B.roles.a.first + ' steckt ' + B.roles.b.first + ' ein Mixtape in den Briefkasten', B.roles.a.first + ' slips a mixtape into ' + B.roles.b.first + '’s mailbox'),
      res: B => L(B.roles.b.first + ' hat die Kassette gefunden', B.roles.b.first + ' found the tape'),
      fin(B, H) { if (B.roles.b) PEOPLE.relAdd(B.roles.b, B.roles.a, 10); H.mood(B.roles.a, 1); } },
  ];

  window.SLKAT = { list: LIST, S0: [9, 11, 12, 55, 63, 83], S1: [3, 5, 6, 8, 10, 13, 14, 17, 18, 19, 20, 25, 29, 32, 34, 43, 54, 74, 77, 80] };
})();
