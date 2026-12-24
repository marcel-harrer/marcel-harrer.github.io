// Fogwick – Großbauten-Kräfte, Etappe K1 (Konzept „Großbauten Kräfte.md“, Rang 0–2). Hängt sich an js/gross32.js / gross32b.js (GROSS32 / GROSS32B) – dort nur Haken (32-KRAFT).
// 0. Stadt-Deckel: alle Kunden-Faktoren aus Großbauten (Werbeblock des Senders × Markttag der Viehhalle …) zusammen höchstens ×1,25 je Betrieb. Großbauten selbst (Buden, Zirkus, Sonderschichten) zählen nicht.
// 1. Getreidespeicher: Speicher-Regel (Sparen / Ausgewogen = bisheriges Verhalten, Standard / Verkaufen) + Vorrats-Kammern je Stufe:
//    Stufe 1 Korn (gross32.js) · 2 Futter & Saat (Landhandel) · 3 Gemüse (Gärtnerei) · 4 Obst (Obstgarten). Eine Kammer lagert, was der Erzeuger übrig hat,
//    (Rest beim Erzeuger + Ernte-Anteil im Sommer/Herbst, im Winter nichts) und beliefert Betriebe, die bei Landhandel/Gärtnerei/Obstgarten keinen Platz bekommen
//    (wenige Plätze je Tag, im Winter einer mehr; Speicher-Ware +8 % statt +15 % frisch). Der Erzeuger verliert nichts, raus ≤ rein.
// 2. Theater: Sparte je Premiere wählen (Automatisch = wie bisher / Komödie / Drama / Grusel). Echte Bewohner spielen mit (Hauptrolle + 2 Mitspieler):
//    Laune, Strahlen, Mitspieler mögen sich mehr; Album-Seite der Premiere. Gruselstück: auf Reihe 13, Platz 13 liegt manchmal etwas (Fundstück-Reihe, 5 Teile, Nachsehen-Knopf auf der Karte).
// Regeln: ohne Wahl läuft alles wie bisher, kein direktes Geld, Rechnen nur beim Tageswechsel. Speicher: S.kraft32 = { v, regel, kam, kh, th } – alte Stände bekommen es still.
// Haken: gross32.js rp()/titel()/premiere() · GROSS32B.kundF / nachEco (umhüllt) · VERK.pick (umhüllt) · G.buildingInfo / ui.statPh (umhüllt).
(() => {
'use strict';
const GR = window.GROSS32, GB = window.GROSS32B; if (!GR || !GB) { console.warn('kraft32: GROSS32 fehlt'); return; }
const tt = (k, o) => { try { return window.t(k, o); } catch (e) { return k; } };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = () => (window.G && G.S) || null;
const DB = b => { try { return SIM.DB(b); } catch (e) { return {}; } };
const lvOf = b => clamp((b && b.lv) || 1, 1, 4);
const one = tp => { const s = S(); return s ? s.b.find(b => b.t === tp) : null; };
const act = b => !!b && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const saison = () => { try { return SIM.season(); } catch (e) { return 0; } };
const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
const fame = (n, k) => { try { G.debug.fame(n, k); } catch (e) { /* egal */ } };
const pname = p => { try { return PEOPLE.name(p); } catch (e) { return (p && p.first) || ''; } };
function K() { const s = S(); if (!s) return null; let k = s.kraft32; if (!k || typeof k !== 'object') k = s.kraft32 = {};
  if (!k.v) k.v = 1; if (!REGEL[k.regel]) k.regel = 'aus'; if (!k.kam) k.kam = { futter: 0, gemuese: 0, obst: 0 }; if (!k.kh) k.kh = { d: -1, ein: {}, aus: {}, n: {} };
  if (!k.th) k.th = { wahl: '', last: '', pd: -99, titel: '', sp: '', gew: 0, cast: [], r13: '', gz: 0, nr: {} }; return k; }

// ---------- 0. Stadt-Deckel ----------
const DECKEL = 1.25;   // [S]
{ const o = GB.kundF; GB.kundF = function (b) { const f = o.apply(this, arguments); if (!b || f <= DECKEL || GR.IDS.includes(b.t)) return f; return DECKEL; }; GB.kundF.roh = o; }

// ---------- 1. Getreidespeicher: Regel ----------
// Werte von „aus“ = genau die bisherigen Zahlen in gross32.js (rp(k, Standard) gibt dann den Standard zurück).
const REGEL = { spar: { ein: 0.8, einF: 1.3, dauer: 1.01, expAb: 0.97, expAnt: 0.02, feldEin: 0.7, kam: 0.7, kamAb: 1.01 },
  aus: { kam: 0.5, kamAb: 0.25 },
  verk: { ein: 0.45, einF: 1, dauer: 0.3, expAb: 0.45, expAnt: 0.06, feldEin: 0.35, kam: 0.3, kamAb: 0 } };
const REGELN = ['spar', 'aus', 'verk'];
function rp(k) { const x = K(); if (!x) return null; const r = REGEL[x.regel] || REGEL.aus, v = r[k]; return v == null ? null : v; }

// ---------- 1. Vorrats-Kammern ----------
const KAM = [['futter', 'landhandel', 2], ['gemuese', 'gaertnerei', 3], ['obst', 'orchard', 4]];   // Ware, Erzeuger, ab Speicher-Stufe
const KCAP = [0, 60, 90, 120], KEIN = 20, F_KAM = 1.08, ERNTE = [0.1, 0.25, 0.25, 0];   // [S] Ernte-Anteil je Jahreszeit (Frühling, Sommer, Herbst, Winter)   // [S] Fassung je Kammer (nach Stufe), Einlagern je Tag, Faktor für Speicher-Ware
const kamOffen = (g, lv) => { const e = KAM.find(x => x[0] === g); return !!e && lv >= e[2]; };
const plaetzeK = lv => 2 + (lv >= 4 ? 1 : 0) + (saison() === 3 ? 1 : 0);   // je Kammer und Tag; im Winter gibt der Speicher mehr aus
// Ausgeben erst ab diesem Vorrat: Winter immer; sonst Ausgewogen ab einem Viertel, Sparen gar nicht (Vorrat für den Winter), Verkaufen sofort
const kamAb = lv => saison() === 3 ? 0 : KCAP[lv - 1] * (rp('kamAb') == null ? 0.25 : rp('kamAb'));
function khTag() { const k = K(), s = S(); if (k.kh.d !== s.day) k.kh = { d: s.day, ein: {}, aus: {}, n: {} }; return k.kh; }
// VERK.pick: fehlt einem Betrieb die Ware (kein Platz beim Erzeuger, zu weit, kein Erzeuger), springt die Kammer ein – solange Vorrat und Plätze reichen.
function pickHaken() { const V = window.VERK; if (!V || typeof V.pick !== 'function' || V.pick.k32) return !!V;
  const o = V.pick, w = function (g, c) { const r = o.apply(this, arguments); try { if (r && !r.got && c) { const sb = GR.speicherB(); if (sb && act(sb)) { const lv = lvOf(sb);
      if (kamOffen(g, lv)) { const k = K(), h = khTag(), need = Math.max(3, Math.round((DB(c).exp || 8) * 0.5));
        if ((k.kam[g] || 0) >= need && (k.kam[g] || 0) >= kamAb(lv) && (h.n[g] || 0) < plaetzeK(lv)) { k.kam[g] -= need; h.aus[g] = (h.aus[g] || 0) + need; h.n[g] = (h.n[g] || 0) + 1; (h.wer || (h.wer = {}))[g] = (h.wer[g] || []).concat(c.t); r.got = sb; r.via = null; r.f = F_KAM; r.need = need; r.kam = 1; } } } } } catch (e) { console.warn('kraft32 pick', e); } return r; };
  w.k32 = 1; V.pick = w; return true; }
// Einlagern (nach ketteDay, Haken GROSS32B.nachEco): Rest beim Erzeuger (Lager − verkauft) zum Teil in die Kammer
function einlagern() { const sb = GR.speicherB(); if (!sb || !act(sb)) return; const s = S(), k = K(), h = khTag(), lv = lvOf(sb), cap = KCAP[lv - 1], q = rp('kam') || 0.5;
  for (const [g, von] of KAM) { if (!kamOffen(g, lv)) continue; let rest = 0; for (const p of s.b) if (p.t === von && act(p)) rest += Math.max(0, (p.lager || 0) - (p.verkauft || 0));
    let lager = 0; for (const p of s.b) if (p.t === von && act(p)) lager += p.lager || 0;
    const x = Math.floor(Math.min(rest * q + lager * ERNTE[saison()] * q / 0.5, cap - (k.kam[g] || 0), KEIN - (h.ein[g] || 0))); if (x > 0) { k.kam[g] = (k.kam[g] || 0) + x; h.ein[g] = (h.ein[g] || 0) + x; } }
  for (const [g] of KAM) if (!kamOffen(g, lv)) k.kam[g] = Math.min(k.kam[g] || 0, cap); }
{ const o = GB.nachEco; GB.nachEco = function () { const r = o.apply(this, arguments); try { pickHaken(); fundReg(); einlagern(); } catch (e) { console.warn('kraft32 kammer', e); } return r; }; }

// ---------- 2. Theater: Sparte, Besetzung, Album, Reihe 13 ----------
const SPARTEN = ['auto', 'komoedie', 'drama', 'grusel'];
const POOL = { komoedie: ['Harvest Moon Follies', 'The Mayor\u2019s Lost Hat', 'Love at the Lantern Fair', 'Too Many Pies', 'The Night the Cows Came Home'],
  drama: ['Our Little Valley', 'Thunder Over Hollow Works', 'The Fog Over Miller\u2019s Pond', 'Last Train from Fogwick', 'Letters Never Sent'],
  grusel: ['A Ghost in Row Thirteen', 'The Brass Band Mystery', 'The Last Lamplighter', 'Whispers in the Mill', 'Knock Twice After Midnight'] };
const spOf = titel => Object.keys(POOL).find(k => POOL[k].includes(titel)) || 'drama';
const theaterB = () => one('theater');
// Titel: nur nach einer gewählten Premiere (14 Tage lang), sonst null → gross32.js nimmt den bisherigen Spielplan
function titel() { const s = S(), k = s && s.kraft32; if (!k || !k.th || !k.th.gew || !k.th.titel) return null; return s.day - k.th.pd < 14 ? k.th.titel : null; }
const KREATIV = ['musiker', 'taenzer', 'maler', 'autor'];
function besetzen(day, alt) { const s = S(); const L = s.people.filter(p => (p.role === 'erwachsen' || p.role === 'rentner' || (p.age | 0) >= 16) && p.st !== 'away' && !p.weg && !p.tot);
  if (L.length < 3) return [];
  const sc = p => (p.traum && KREATIV.includes(p.traum.id) ? 8 : 0) + ((p.interests || []).filter(i => i === 'kunst' || i === 'musik' || i === 'film').length * 3) + ((p.id * 37 + day * 13) % 11) - (alt.includes(p.id) ? 30 : 0);
  return L.slice().sort((a, b) => sc(b) - sc(a) || a.id - b.id).slice(0, 3); }
function premiere(b) { const s = S(), k = K(), th = k.th, lv = lvOf(b); let sp = th.wahl, gew = 1;
  if (!sp || !POOL[sp]) { gew = 0; sp = spOf(GR.STUECKE[Math.floor(s.day / 14) % GR.STUECKE.length]); }
  const halb = gew && th.last === sp, f = gew ? (halb ? 0.5 : 1) : 0;   // gleiche Sparte zweimal hintereinander = halbe Wirkung (nie negativ)
  if (gew) { th.nr[sp] = ((th.nr[sp] || 0) + 1); th.titel = POOL[sp][(th.nr[sp] - 1) % POOL[sp].length]; th.last = sp; } else th.titel = '';
  th.gew = gew; th.sp = sp; th.pd = s.day; th.wahl = '';
  const ttl = gew ? th.titel : GR.stueck();
  // Besetzung: Hauptrolle strahlt 3 Tage, zwei Mitspieler mögen sich danach mehr
  const C = besetzen(s.day, th.alt || th.cast || []); th.cast = C.map(p => p.id); th.alt = th.cast.concat(th.alt || []).slice(0, 9);   // die letzten drei Besetzungen pausieren
  if (C.length) { const [a, m1, m2] = C; a.mood = clamp((a.mood || 0) + 2, -10, 10); a.glow = 3; for (const p of [m1, m2]) p.mood = clamp((p.mood || 0) + 1, -10, 10);
    try { PEOPLE.relAdd(m1, m2, 12); PEOPLE.relAdd(m2, m1, 12); PEOPLE.relAdd(a, m1, 6); PEOPLE.relAdd(m1, a, 6); PEOPLE.relAdd(a, m2, 6); PEOPLE.relAdd(m2, a, 6); } catch (e) { /* egal */ } }
  // Sparten-Wirkung nur bei eigener Wahl (Automatisch = wie bisher): Komödie = Laune der Stadt, Drama = Ansehen, Grusel = Geheimnis (Reihe 13)
  if (f && sp === 'komoedie') for (const p of s.people) p.mood = clamp((p.mood || 0) + 0.6 * f, -10, 10);
  if (f && sp === 'drama') fame((1.5 + 0.25 * lv) * f, 'kultur');
  if (f && sp === 'grusel') { fame(1 * f, 'spuk'); th.gz = (th.gz || 0) + 1; const n13 = naechster13(); if (n13 && !th.r13 && (th.gz === 1 || ((s.day * 7 + 3) % 4) < (halb ? 1 : 2))) th.r13 = n13; }
  const nm = C.length ? pname(C[0]) : '', sT = tt('s_k32_sp_' + sp);
  toast(nm ? tt('s_k32_premT', { s: ttl, a: sT, n: nm }) : tt('s_k32_premT0', { s: ttl, a: sT }));
  // Album: erste Premiere und jede gewählte (nicht jede zweite Woche, sonst füllt sich das Album mit Theater)
  if (window.ALBUM && ALBUM.wunsch && (gew || !k.alb)) { k.alb = 1; const d = DB(b), x = (b.x + (d.w || 6) / 2) * 16, y = (b.y + (d.h || 4) / 2) * 16;
    const namen = C.map(pname).filter(Boolean); try { ALBUM.wunsch('k32_prem_' + s.day, x, y, namen.length ? tt('s_k32_alb', { s: ttl, n: namen[0], m: namen.slice(1).join(tt('s_k32_und')) }) : tt('s_k32_alb0', { s: ttl })); } catch (e) { /* egal */ } }
  return true; }
// Reihe 13, Platz 13: eigene Fundstück-Reihe (fund.js), ohne Geld, nur über den Knopf auf der Theaterkarte – nie ein Fenster ungefragt
const R13 = ['r13_karte', 'r13_programm', 'r13_handschuh', 'r13_rose', 'r13_opernglas'];
const R13T = {
  r13_karte: [['Eintrittskarte Reihe 13', 'Auf dem Sitz liegt eine Karte, gelocht und vergilbt: „Gaslight Playhouse · Reihe 13 · Platz 13 · 1938“. Damals gab es das Theater noch gar nicht. Der Sitz ist warm.'], ['Ticket for Row 13', 'On the seat lies a ticket, punched and yellowed: “Gaslight Playhouse · Row 13 · Seat 13 · 1938”. The theater didn’t even exist back then. The seat is warm.']],
  r13_programm: [['Programmheft mit Eselsohr', 'Das Programmheft von heute Abend. Neben jeder Pointe ein winziges Häkchen, mit Bleistift, sehr ordentlich. Wer immer hier sitzt, hat jeden Witz verstanden – auch die schlechten.'], ['Dog-eared programme', 'Tonight’s programme. Next to every punchline a tiny tick, in pencil, very neat. Whoever sits here got every joke – even the bad ones.']],
  r13_handschuh: [['Spitzenhandschuh', 'Ein einzelner Spitzenhandschuh, klein und kühl wie Morgentau. Die Platzanweiserin schwört, dass hier niemand saß. Sie sagt es nur im Flüsterton.'], ['Lace glove', 'A single lace glove, small and cool as morning dew. The usher swears nobody sat here. She only says it in a whisper.']],
  r13_rose: [['Gepresste Rose', 'Eine Rose, flach wie aus einem Buch. Im Foyer erzählt man sich: Wer Platz 13 freihält, bekommt Applaus von der anderen Seite. Heute klang er ein bisschen nach Nebel.'], ['Pressed rose', 'A rose, flat as if kept in a book. In the foyer they say: keep seat 13 free and you get applause from the other side. Tonight it sounded a little like fog.']],
  r13_opernglas: [['Kleines Opernglas', 'Ein Opernglas aus Messing, innen beschlagen. Schaut man hindurch, liegt die Bühne kurz im Nebel. Dann klart es auf, und ganz vorne winkt jemand.'], ['Little opera glasses', 'Brass opera glasses, misted on the inside. Look through them and the stage sits in fog for a moment. Then it clears, and someone at the very front waves.']] };
const ICO = {"r13_karte": ["................", "................", "................", ".SSSSSSSSSSSSSS.", ".SssssssssssssS.", ".SssSsRRssRRRsS.", ".SsssssRssssRsS.", ".SssSssRsssRRsS.", ".SsssssRssssRsS.", ".SssSsRRRsRRRsS.", ".SssssssssssssS.", ".SssSsNNNNNNssS.", ".SSSSSSSSSSSSSS.", "................", "................", "................"], "r13_programm": ["................", "...RRRRRRRRRS...", "...RrrrrrrrRsS..", "...RryyyyyrRssS.", "...RrrrrrrrRRRR.", "...RryYYYyrrrrR.", "...RrrrrrrrrrrR.", "...RrrwwwwrrrrR.", "...RrwyyyywrrrR.", "...RrwyRRywrrrR.", "...RrwyyyywrrrR.", "...RrrwwwwrrrrR.", "...RrrrrrrrrrrR.", "...RryyyyyyyyrR.", "...RRRRRRRRRRRR.", "................"], "r13_handschuh": ["................", "......w.w.......", ".....wawawaw....", ".....wawawaw....", ".....wawawaw....", "..w..wawawaw....", "..wa.wwwwwww....", "..waawwwwwwwa...", "...wawwawawwa...", "....wwwawawwa...", ".....wwwwwwa....", ".....awawawa....", ".....wawawaw....", ".....aaaaaaa....", "................", "................"], "r13_rose": ["................", ".....rrRr.......", "....rRrrRr......", "...rRrppRrr.....", "...rrRpRrRr.....", "....rRrrRr......", ".....rRRr..G....", "......G...GgG...", "......G..GgG....", ".....GG.GG......", "....GgGG........", ".....GG.........", "......G.........", "......G.........", ".....SSS........", "................"], "r13_opernglas": ["................", "................", "...YYYY..YYYY...", "..YyyyyYYyyyyY..", ".YyccccYYccccyY.", ".YcCClcYYcCClcY.", ".YcCCcCYYcCCcCY.", ".YcCCCcYYcCCCcY.", ".YycccyYYycccyY.", "..YYYYY..YYYYY..", ".......YY.......", ".......Yy.......", "........Yy......", ".........Yy.....", "..........YY....", "................"]};
// Teile werden erst beim Finden in die Fund-Liste eingetragen (fund.js zählt sonst offene Teile mit und der Geheimnis-Ruf sänke bei alten Ständen)
let fundOk = 0;
const fundItem = (id, i) => ({ id, gebiet: '*', how: 'theater13', n: i + 1, ico: id, kette: 'k32_reihe13', reward: i === R13.length - 1 ? { fame: 2, herz: 1 } : { fame: 2 }, de: R13T[id][0], en: R13T[id][1], ab: 3, k3: 1, nach: i ? R13[i - 1] : undefined });
function fundReg() { const F = window.FUND; if (!F || !F.add) return false;
  if (!fundOk) { fundOk = 1; F.add([], { k32_reihe13: { de: 'Reihe 13, Platz 13', en: 'Row 13, Seat 13', ids: R13.slice(), bonus: { herz: 3 }, k3: 1, who: 'wilma',
    say: ['Ich habe nie geklatscht. Aber ich war jedes Mal da. Danke, dass du mir den Platz freigehalten hast, {name}.', 'I never clapped. But I was there every time. Thank you for keeping my seat free, {name}.'] } }, ICO); }
  const s = S(), FF = (s && s.flags && s.flags.fund) || {}; F.add(R13.map(fundItem).filter(f => FF[f.id])); return true; }
const naechster13 = () => { const s = S(), F = (s && s.flags && s.flags.fund) || {}; return window.FUND ? R13.find(id => !F[id]) || '' : ''; };
function nachsehen() { const k = K(), th = k.th, b = theaterB(); if (!th.r13 || !b || !window.FUND || !fundReg()) return false; const id = th.r13, d = DB(b), i = R13.indexOf(id); th.r13 = ''; if (i < 0) return false;
  FUND.add([fundItem(id, i)]); setTimeout(() => { try { ui.close(); } catch (e) { /* egal */ } }, 40);   // Karte zu (nach dem Neuzeichnen der Karte), damit die Fund-Karte gleich kommt – der Spieler hat selbst getippt
  return FUND.reveal(id, (b.x + (d.w || 6) / 2) * 16, (b.y + (d.h || 4) / 2) * 16); }

// ---------- Gebäudekarten ----------
function karte(b, o) { o.lines = o.lines || []; const k = K(); if (!k) return;
  if (b.t === 'kornspeicher') { const lv = lvOf(b), h = k.kh, L = [];
    for (const [g, , ab] of KAM) if (lv >= ab && (h.ein[g] || h.aus[g])) { const W = ((h.wer || {})[g] || []).map(x => { try { return SIM.nm(x); } catch (e) { return x; } });
      L.push(tt('s_k32_kamH', { g: tt('s_gut_' + g), e: h.ein[g] || 0, a: h.aus[g] || 0 }) + (W.length ? ' ' + tt('s_k32_kamW', { w: [...new Set(W)].join(', ') }) : '')); }
    L.push(tt(lv < 4 ? 's_k32_kamInfo' : 's_k32_kamInfo4'));
    const i = o.lines.indexOf(tt('s_g32_hilft')); o.lines.splice(i >= 0 ? i + 1 : o.lines.length, 0, ...L);
    o.sort = { cur: k.regel, label: tt('s_k32_regel'), opts: REGELN.map(r => ({ id: r, label: tt('s_k32_r_' + r) })), hint: tt('s_k32_rH_' + k.regel), set: r => { if (REGEL[r]) K().regel = r; } }; }
  if (b.t === 'theater') { const th = k.th, n = GR.bisPremiere(), C = (th.cast || []).map(id => S().people.find(p => p.id === id)).filter(Boolean), L = [];
    if (th.sp && S().day - th.pd < 14) L.push(tt('s_k32_jetzt', { a: tt('s_k32_sp_' + th.sp) }));
    if (C.length && S().day - th.pd < 14) L.push(tt('s_k32_cast', { n: pname(C[0]), m: C.slice(1).map(pname).join(tt('s_k32_und')) }));
    if (th.r13) L.push(tt('s_k32_r13'));
    o.lines.splice(Math.min(2, o.lines.length), 0, ...L);
    if (th.r13) { o.actions = o.actions || []; o.actions.unshift({ id: 'k32r13', label: tt('s_k32_r13B'), sub: tt('s_k32_r13S'), fn: () => nachsehen() }); }
    const cur = th.wahl || 'auto';
    o.sort = { cur, label: tt('s_k32_sparte'), opts: SPARTEN.map(x => ({ id: x, label: tt('s_k32_sp_' + x) })),
      hint: tt(cur === 'auto' ? 's_k32_spH_auto' : 's_k32_spH', { a: tt('s_k32_sp_' + cur), w: tt('s_k32_w_' + cur), n: n || 14 }) + (cur !== 'auto' && th.last === cur ? ' ' + tt('s_k32_halb') : ''),
      set: x => { const t = K().th; t.wahl = x === 'auto' ? '' : (POOL[x] ? x : ''); } }; }
  if (b.t === 'tvsender') o.lines.push(tt('s_k32_deckel')); }
// Füllstand je Kammer: kleine Balken unter dem Korn-Balken (gross32.js)
function kammerHtml(b) { if (!b || b.t !== 'kornspeicher') return ''; const k = K(); if (!k) return ''; const lv = lvOf(b), cap = KCAP[lv - 1]; let h = '<div class="k32kam">';
  for (const [g, , ab] of KAM) { const offen = lv >= ab, v = offen ? (k.kam[g] || 0) : 0, p = offen && cap ? clamp(v / cap, 0, 1) * 100 : 0;
    h += '<div class="k32r' + (offen ? '' : ' zu') + '"><span>' + (x => x.charAt(0).toUpperCase() + x.slice(1))(tt('s_gut_' + g)) + '</span><div class="k32b"><i style="width:' + p.toFixed(1) + '%"></i><b>' + (offen ? fmt(v) + '/' + fmt(cap) : tt('s_k32_ab', { n: ab })) + '</b></div></div>'; }
  return h + '</div>'; }
function anschluss() {
  if (!window.G || !G.buildingInfo || !window.ui || !ui.statPh) return false;
  if (!G.buildingInfo._k32) { const alt = G.buildingInfo; G.buildingInfo = function (b) { const o = alt.apply(this, arguments); try { if (o && b && (b.t === 'kornspeicher' || b.t === 'theater' || b.t === 'tvsender')) karte(b, o); } catch (e) { console.warn('kraft32 karte', e); } return o; }; G.buildingInfo._k32 = 1; }
  if (!ui.statPh._k32) { const o = ui.statPh; ui.statPh = function (b, col) { const h = o.apply(this, arguments); let x = ''; try { if (!col) x = kammerHtml(b); } catch (e) { /* egal */ } if (!x) return h; const i = h.indexOf('</div>'); return h.indexOf('g32bar') >= 0 && i >= 0 ? h.slice(0, i + 6) + x + h.slice(i + 6) : x + h; }; ui.statPh._k32 = 1; }
  if (!document.getElementById('k32css')) { const s = document.createElement('style'); s.id = 'k32css';
    s.textContent = '.k32kam{margin:2px 0 6px}.k32r{display:flex;align-items:center;gap:6px;margin:3px 0;font-size:12px}.k32r>span{flex:0 0 38%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.k32r.zu{opacity:.55}' +
      '.k32b{position:relative;flex:1 1 auto;min-width:0;height:15px;border:2px solid #3a2a1a;background:#2a2418;box-shadow:inset 0 2px 0 rgba(0,0,0,.35)}.k32b i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#9fd67a,#5f9a3c)}' +
      '.k32b b{position:absolute;right:5px;top:0;line-height:11px;font-size:11px;color:#fff3d6;text-shadow:1px 1px 0 #000;white-space:nowrap}' +
      '#sheet .krent:has([data-so="spar"]){grid-template-columns:repeat(3,minmax(0,1fr))}#sheet .krent:has([data-so="grusel"]){grid-template-columns:repeat(4,minmax(0,1fr))}' +
      '#sheet .krent:has([data-so="spar"])>span,#sheet .krent:has([data-so="grusel"])>span{grid-column:1/-1;padding:0}#sheet .krent:has([data-so="grusel"]) button,#sheet .krent:has([data-so="spar"]) button{font-size:14px;padding:2px 3px;overflow-wrap:anywhere}';
    document.head.appendChild(s); }
  pickHaken(); fundReg(); K(); return true; }
{ let n = 0; (function an() { let ok = false; try { ok = anschluss(); } catch (e) { /* egal */ } if (!ok && ++n < 160) setTimeout(an, 250); })(); }

// ---------- Texte DE/EN ----------
const DE = { s_k32_regel: 'Speicher-Regel', s_k32_r_spar: 'Sparen', s_k32_r_aus: 'Ausgewogen', s_k32_r_verk: 'Verkaufen',
  s_k32_rH_spar: 'Lagert mehr ein und gibt nur in der Not aus. Für harte Winter.', s_k32_rH_aus: 'Lagert Überschuss ein und hilft bei Mangel – wie bisher.', s_k32_rH_verk: 'Mehr geht mit der Bahn nach auswärts (etwas mehr Ertrag), dafür bleibt weniger Reserve.',
  s_k32_kamH: 'Kammer {g}: gestern +{e} eingelagert · −{a} ausgegeben', s_k32_kamInfo: 'Jede Ausbaustufe öffnet eine Kammer. Sie lagert im Sommer und Herbst Ware von Landhandel, Gärtnerei und Obstgarten und beliefert Betriebe, die dort keinen Platz bekommen – im Winter mehr.', s_k32_kamInfo4: 'Alle Kammern offen. Sie lagern im Sommer und Herbst und beliefern Betriebe, die bei Landhandel, Gärtnerei und Obstgarten keinen Platz bekommen – im Winter mehr.', s_k32_kamW: '(an {w})',
  s_k32_ab: 'ab Stufe {n}', s_k32_deckel: 'Stadt-Deckel: Werbeblock und Markttag zusammen höchstens +25\u00a0% Kunden je Betrieb.',
  s_k32_sparte: 'Nächste Premiere', s_k32_sp_auto: 'Spielplan', s_k32_sp_komoedie: 'Komödie', s_k32_sp_drama: 'Drama', s_k32_sp_grusel: 'Grusel',
  s_k32_w_komoedie: 'die ganze Stadt hat bessere Laune', s_k32_w_drama: 'mehr Ansehen im Tal', s_k32_w_grusel: 'auf Reihe 13 liegt manchmal etwas', s_k32_w_auto: '',
  s_k32_spH_auto: 'Das Haus spielt nach Spielplan, wie bisher. Bewohner aus der Stadt spielen mit.', s_k32_spH: '{a} in {n} Tagen: {w}. Bewohner aus der Stadt spielen mit.', s_k32_halb: 'Wie beim letzten Mal – das Publikum will Abwechslung (halbe Wirkung).',
  s_k32_cast: 'Auf der Bühne: {n} in der Hauptrolle, dazu {m}', s_k32_und: ' und ', s_k32_jetzt: 'Es läuft: {a}',
  s_k32_premT: 'Premiere im Gaslight Playhouse: „{s}“ ({a}) – {n} in der Hauptrolle. Die halbe Stadt ist da.', s_k32_premT0: 'Premiere im Gaslight Playhouse: „{s}“ ({a}) – die halbe Stadt ist da.',
  s_k32_alb: 'Premiere: „{s}“ – mit {n}, {m}', s_k32_alb0: 'Premiere: „{s}“',
  s_k32_r13: 'Reihe 13, Platz 13 wird nie verkauft. Nach der Vorstellung liegt dort etwas.', s_k32_r13B: 'Reihe 13 nachsehen', s_k32_r13S: 'Platz 13, ganz am Rand' };
const EN = { s_k32_regel: 'Storage rule', s_k32_r_spar: 'Save', s_k32_r_aus: 'Balanced', s_k32_r_verk: 'Sell',
  s_k32_rH_spar: 'Stores more and only hands out in an emergency. For hard winters.', s_k32_rH_aus: 'Stores the surplus and helps out when supplies run short – as before.', s_k32_rH_verk: 'More leaves by rail (a little more income), but less stays in reserve.',
  s_k32_kamH: '{g} bin: yesterday +{e} stored · −{a} handed out', s_k32_kamInfo: 'Every upgrade opens a bin. In summer and autumn it stores goods from the feed store, market garden and orchard and supplies businesses that get no spot there – more in winter.', s_k32_kamInfo4: 'All bins open. They store in summer and autumn and supply businesses that get no spot at the feed store, market garden or orchard – more in winter.', s_k32_kamW: '(to {w})',
  s_k32_ab: 'from level {n}', s_k32_deckel: 'Town cap: ad break and market day together give at most +25\u00a0% customers per business.',
  s_k32_sparte: 'Next premiere', s_k32_sp_auto: 'As planned', s_k32_sp_komoedie: 'Comedy', s_k32_sp_drama: 'Drama', s_k32_sp_grusel: 'Spooky',
  s_k32_w_komoedie: 'the whole town cheers up', s_k32_w_drama: 'more renown across the valley', s_k32_w_grusel: 'sometimes something turns up in row 13', s_k32_w_auto: '',
  s_k32_spH_auto: 'The house follows its schedule, as before. Townsfolk take the roles.', s_k32_spH: '{a} in {n} days: {w}. Townsfolk take the roles.', s_k32_halb: 'Same as last time – the audience wants variety (half the effect).',
  s_k32_cast: 'On stage: {n} in the lead, with {m}', s_k32_und: ' and ', s_k32_jetzt: 'Now showing: {a}',
  s_k32_premT: 'Premiere at the Gaslight Playhouse: “{s}” ({a}) – {n} in the lead. Half the town is there.', s_k32_premT0: 'Premiere at the Gaslight Playhouse: “{s}” ({a}) – half the town is there.',
  s_k32_alb: 'Premiere: “{s}” – starring {n}, {m}', s_k32_alb0: 'Premiere: “{s}”',
  s_k32_r13: 'Row 13, seat 13 is never sold. After the show, something is lying there.', s_k32_r13B: 'Check row 13', s_k32_r13S: 'Seat 13, right at the end' };
if (window.I18N) { for (const k in DE) if (I18N.de[k] == null) I18N.de[k] = DE[k]; for (const k in EN) if (I18N.en[k] == null) I18N.en[k] = EN[k]; }

window.KRAFT32 = { rp, titel, premiere, nachsehen, K, REGEL, KAM, KCAP, DECKEL, POOL, R13, besetzen, einlagern, kammerHtml, plaetzeK, fundReg, ICO };
})();
