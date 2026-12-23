// Fogwick – Fördern (Umschlag) + Mut machen im Lebensbuch   // 29-FOERDER
// Konzepte: Lebenswege Konzept.md (3: klein ab Bekannter, Mut machen ab Vertrauter, mittel/groß ab Guter Freund; 11: Deckel),
//           Schicksal Konzept.md 7 (Fördergeld: Stadtkasse → Konto, 1× je Person in 28 Tagen, 3 je Stadt in 28 Tagen,
//           höchstens die Hälfte eines Ziels aus Fördergeld, Reaktion nach Charakter, „erfüllt nichts direkt“).
// Gesten richten sich nach den Herzen JETZT (Wissen bleibt, Gesten nicht). Kein neues Geld: alles kommt aus S.gold.
// Spielstand: p.lwF = { n: [{ d, g, gr, r, art }], sum, rest, mut } · S.stat.lwFoer = [Tage der letzten Umschläge]
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S, LW = () => root.LW;
const en = () => root.LANG === 'en';
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtG = g => { const s = String(Math.round(g)); return s.replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.'); };

const CFG = { gr: { k: 200, m: 500, g: 1000 }, ab: { k: 1, m: 4, g: 4, mut: 2 }, tage: 28, stadt: 3, mutTage: 7, alter: 16,
  herz: { k: 4, m: 6, g: 8, mut: 2 }, laune: { k: 1.5, m: 2, g: 3, mut: 1 }, goenn: 0.3, traumXp: 4 };

// ------------------------------------------------------------------------------------------------ Texte (kurz, warm; {name} höchstens 1× je Zeile)
const DE = {
  fo_h: 'Unterstützen', fo_lock: 'Fördern ab Bekannter', fo_mut: 'Mut machen', fo_mutH: 'Gratis. Ein gutes Wort zur rechten Zeit.', fo_mutLock: 'ab Vertrauter', fo_mutWarte: 'Wieder ab {w}',
  fo_k: 'Kleiner Umschlag', fo_m: 'Mittlerer Umschlag', fo_g: 'Großer Umschlag', fo_ab4: 'ab Guter Freund',
  fo_frage: '{g} G aus der Stadtkasse an {n}?', fo_ja: 'Ja, schicken', fo_nein: 'Abbrechen',
  fo_stadt: 'Umschläge der Stadt: {a} von {b} in 28 Tagen', fo_stadtVoll: 'Diesen Monat sind alle 3 Umschläge verschickt. Wieder ab {w}.',
  fo_person: '{n} bekommt den nächsten Umschlag ab {w}.', fo_kasse: 'Zu wenig in der Stadtkasse.', fo_jung: 'Erst ab 16 Jahren.',
  fo_anteil: 'Gefördert: {a} von höchstens {b} G', fo_anteilH: 'Die andere Hälfte spart {n} selbst.', fo_anteilVoll: 'Mehr Fördergeld geht nicht. Den Rest will {n} selbst schaffen.',
  fo_liste: 'Deine Umschläge', fo_fertig: '{n} hat das Ziel erreicht. Danke fürs Mithelfen.',
  fo_toast: '{n} zählt den Umschlag dreimal. „Danke, {name}!“', fo_mutToast: '„Danke. Das hab ich gebraucht.“',
  // Was daraus wurde
  fo_mit: 'Mit deinem Umschlag: {x}', fo_r_spart: 'liegt auf dem Sparbuch', fo_r_hort: 'gut versteckt im Sparstrumpf', fo_r_goenn: 'ein Teil für etwas Schönes, der Rest gespart',
  fo_r_miete: 'erst Miete und Einkauf bezahlt', fo_r_traum: 'eigene Ausrüstung gekauft',
  fo_z_laden: 'Laden eröffnet', fo_z_haus: 'eigenes Dach über dem Kopf', fo_z_traum: 'den Traum geschafft', fo_z_familie: 'Lebensziel erreicht', fo_z_karriere: 'Lebensziel erreicht', fo_z_ruhe: 'Lebensziel erreicht',
  fo_kap: 'Kapitel „{x}“',
  s_m_lwFoerder: 'Ein Umschlag aus dem Rathaus. Dreimal gezählt.', s_m_lwMut: 'Du hast Mut gemacht',
};
const EN = {
  fo_h: 'Lend a hand', fo_lock: 'Support from Acquaintance', fo_mut: 'Cheer on', fo_mutH: 'Free. A kind word at the right time.', fo_mutLock: 'from Confidant', fo_mutWarte: 'Again from {w}',
  fo_k: 'Small envelope', fo_m: 'Medium envelope', fo_g: 'Large envelope', fo_ab4: 'from Good Friend',
  fo_frage: '{g} G from the town coffers to {n}?', fo_ja: 'Yes, send it', fo_nein: 'Cancel',
  fo_stadt: 'Town envelopes: {a} of {b} in 28 days', fo_stadtVoll: 'All 3 envelopes have gone out this month. Again from {w}.',
  fo_person: '{n} can get the next envelope from {w}.', fo_kasse: 'Not enough in the town coffers.', fo_jung: 'Only from age 16.',
  fo_anteil: 'Supported: {a} of at most {b} G', fo_anteilH: '{n} saves the other half alone.', fo_anteilVoll: 'No more grant money. {n} wants to manage the rest alone.',
  fo_liste: 'Your envelopes', fo_fertig: '{n} reached the goal. Thanks for helping out.',
  fo_toast: '{n} counts the envelope three times. “Thank you, {name}!”', fo_mutToast: '“Thanks. I needed that.”',
  fo_mit: 'With your envelope: {x}', fo_r_spart: 'put in the savings book', fo_r_hort: 'tucked away in a sock', fo_r_goenn: 'a little treat, the rest saved',
  fo_r_miete: 'paid rent and groceries first', fo_r_traum: 'bought gear of their own',
  fo_z_laden: 'opened the shop', fo_z_haus: 'a roof of their own', fo_z_traum: 'made the dream come true', fo_z_familie: 'life goal reached', fo_z_karriere: 'life goal reached', fo_z_ruhe: 'life goal reached',
  fo_kap: 'chapter “{x}”',
  s_m_lwFoerder: 'An envelope from the town hall. Counted it three times.', s_m_lwMut: 'You cheered them on',
};
try { Object.assign(root.I18N.de, { s_m_lwFoerder: DE.s_m_lwFoerder, s_m_lwMut: DE.s_m_lwMut }); Object.assign(root.I18N.en, { s_m_lwFoerder: EN.s_m_lwFoerder, s_m_lwMut: EN.s_m_lwMut }); } catch (e) { /* ohne I18N */ }
const tx = (k, o) => fill((en() ? EN : DE)[k] || DE[k] || k, o);

// ------------------------------------------------------------------------------------------------ Grundlagen
const day = () => (S() ? S().day || 0 : 0);
const pById = id => { try { return SIM().personById(+id); } catch (e) { return null; } };
const lvJetzt = p => Math.min(5, Math.floor((p.fav || 0) / 20));   // Gesten: Herzen jetzt
const datum = d => { if (d < 0) return ''; try { return LW().datum(d); } catch (e) { return ''; } };
function F(p) { const f = p.lwF || (p.lwF = { n: [], sum: 0, rest: 0, mut: -99 }); if (!Array.isArray(f.n)) f.n = []; if (f.mut == null) f.mut = -99; return f; }
function stadtListe() { const s = S(); if (!s) return []; const st = s.stat || (s.stat = {}); if (!Array.isArray(st.lwFoer)) st.lwFoer = []; const d = day(); st.lwFoer = st.lwFoer.filter(x => d - x < CFG.tage); return st.lwFoer; }
const ziel = p => { const L = LW(); return L && L.hat(p); };
const offen = p => ziel(p) && p.lw && !p.lw.done;
function zielG(p) {   // Sparziel in neuen G (wie LW cond 'geld'), auch für Ziele ohne Geld-Kapitel als Maß für die Hälfte
  const L = LW(), c = (L && L.CFG) || { geldH: 120, geldL: 90 }, art = L ? L.artOf(p) : 'haus', sw = p.lw && p.lw.zf ? (p.lw.gs || c.geldH) : art === 'laden' ? c.geldL : c.geldH;
  const W = root.WOHL; return W && W.neu ? W.neu(sw) : sw; }
const maxFoer = p => Math.floor(zielG(p) / 2 / 10) * 10;
function rest(p) { const f = F(p); f.rest = Math.max(0, Math.min(f.rest || 0, Math.max(0, p.geld || 0))); return f.rest; }
// Eigenanteil-Regel (aus LW cond 'geld'): höchstens die Hälfte des Sparziels darf aus Fördergeld stammen
function eigenOk(p, sw) { if (!p || !p.lwF) return true; const W = root.WOHL, ziel0 = W && W.neu ? W.neu(sw) : sw, own = Math.max(0, (p.geld || 0) - rest(p)); return own >= ziel0 / 2; }

function info(p) {   // Zustand für Knöpfe
  const f = F(p), d = day(), lv = lvJetzt(p), last = f.n.length ? f.n[f.n.length - 1].d : -999, st = stadtListe(), s = S();
  const pWieder = last + CFG.tage, sWieder = st.length >= CFG.stadt ? Math.min(...st) + CFG.tage : d, mx = maxFoer(p);
  const o = { lv, f, mx, sum: f.sum || 0, stadtN: st.length, pFrei: d >= pWieder, pWieder, sFrei: st.length < CFG.stadt, sWieder, jung: (p.age || 0) < CFG.alter,
    mutFrei: d - f.mut >= CFG.mutTage, mutWieder: f.mut + CFG.mutTage, gold: s ? s.gold || 0 : 0 };
  o.gr = ['k', 'm', 'g'].map(k => { const g = CFG.gr[k], lock = lv < CFG.ab[k], voll = o.sum + g > mx, arm = o.gold < g;
    return { k, g, lock, voll, arm, ok: !lock && !voll && !arm && o.pFrei && o.sFrei && !o.jung }; });
  return o;
}

// ------------------------------------------------------------------------------------------------ Wirkung
function reaktion(p) {   // Schicksal 7: was die Person mit dem Geld macht (fest je Charakter und Lage)
  const tr = p.traits || [], W = root.WOHL, arm = W && W.wealthOf ? W.wealthOf(p) === 'arm' : (p.geld || 0) < 0;
  if (arm) return 'miete';
  if (p.traum && (p.traum.st || 0) < 4 && !F(p).n.some(x => x.r === 'traum')) return 'traum';
  if (tr.includes('geizig')) return 'hort';
  if (tr.includes('geniesser') || tr.includes('draufgaenger')) return 'goenn';
  return 'spart';
}
function schicken(p, k) {
  const I = info(p), G0 = I.gr.find(x => x.k === k); if (!G0 || !G0.ok || !offen(p)) return false;
  const s = S(), g = G0.g, d = day(), f = I.f, r = reaktion(p), L = LW();
  s.gold -= g; const Ld = s.ledger; if (Ld) { Ld.today.s_l_hilfe = (Ld.today.s_l_hilfe || 0) - g; Ld.month.s_l_hilfe = (Ld.month.s_l_hilfe || 0) - g; }   // Stadtkasse → Konto
  let behalt = g; if (r === 'goenn') behalt = Math.round(g * (1 - CFG.goenn)); if (r === 'miete') behalt = Math.round(g * 0.5);
  p.geld = (p.geld || 0) + behalt; f.rest = rest(p) + (r === 'miete' ? 0 : behalt); f.sum = (f.sum || 0) + g;
  if (r === 'miete') { try { root.PEOPLE.relief(p, 20); } catch (e) { /* egal */ } p.why = (p.why || []).filter(w => w.k !== 'geldnot'); }
  if (r === 'traum' && p.traum) p.traum.xp = (p.traum.xp || 0) + CFG.traumXp;   // einmal eigene Ausrüstung: kleiner Übe-Schub
  f.n.push({ d, g, gr: k, r, art: L ? L.artOf(p) : '' }); if (f.n.length > 12) f.n.splice(0, f.n.length - 12);
  stadtListe().push(d);
  p.mood = Math.max(-10, Math.min(10, (p.mood || 0) + CFG.laune[k])); herz(p, CFG.herz[k]); p.glow = Math.max(p.glow || 0, 2);
  if (p.lw && !p.lw.done) p.lw.st = Math.max(p.lw.st || 0, d);   // Fortschritts-Wort: „kommt voran“
  try { root.PEOPLE.mem(p, 'lwFoerder'); } catch (e) { /* egal */ }
  try { SIM().bubble(p, 'herz', true); } catch (e) { /* egal */ }
  try { SIM().stat('lwFoerder'); } catch (e) { /* egal */ }
  try { root.SND && root.SND.play && root.SND.play('geld'); } catch (e) { /* egal */ }
  try { if (L && L.pruefe) L.pruefe(p); } catch (e) { /* egal */ }   // Geld-Kapitel sofort prüfen (Zufall bleibt)
  toast(tx('fo_toast', { n: p.first }));
  return true;
}
function herz(p, v) { const L = LW(), cap = L && L.deckel ? L.deckel(p) : 100, alt = p.fav || 0; if (alt < cap) p.fav = Math.min(cap, alt + v); p.favMax = Math.max(p.favMax || 0, p.fav || 0); }
function mut(p) {
  const I = info(p); if (I.lv < CFG.ab.mut || !I.mutFrei || !offen(p)) return false; const d = day();
  I.f.mut = d; p.mood = Math.max(-10, Math.min(10, (p.mood || 0) + CFG.laune.mut)); herz(p, CFG.herz.mut);
  if (p.lw) p.lw.st = Math.max(p.lw.st || 0, d);   // stockt → kommt wieder voran
  if (p.lw && p.lw.zw) p.lw.zw = 0;   // späterer Zweifel (A2 Riss): Mut machen beendet ihn
  try { root.PEOPLE.mem(p, 'lwMut'); } catch (e) { /* egal */ }
  try { SIM().bubble(p, 'nett', true); } catch (e) { /* egal */ }
  try { SIM().stat('lwMut'); } catch (e) { /* egal */ }
  toast(tx('fo_mutToast'));
  return true;
}
function toast(s) { try { const t = root.pName ? root.pName(s) : s.split(', {name}').join(''); root.ui && root.ui.toast && root.ui.toast(t); } catch (e) { /* egal */ } }

// ------------------------------------------------------------------------------------------------ Was daraus wurde (aus dem Lebensbuch abgeleitet, nichts doppelt gespeichert)
function folge(p, e) {
  const L = LW(), E = p.lwE || [], art = e.art || (L ? L.artOf(p) : 'haus');
  if (E.some(x => x.k === 'z' && !x.alt && x.d >= e.d)) return tx('fo_mit', { x: tx('fo_z_' + art) });
  const kap = E.find(x => x.k === 'k' && !x.alt && x.d >= e.d && x.d - e.d <= 40);
  if (kap && L) return tx('fo_mit', { x: tx('fo_kap', { x: L.tx('lw_k_' + kap.a + kap.i) }) });
  return tx('fo_mit', { x: tx('fo_r_' + (e.r || 'spart')) });
}

// ------------------------------------------------------------------------------------------------ Pixel-Umschlag (Spielstil: warmes Papier, Messing-Kante, rotes Wachssiegel)
const imgC = {};
function umschlag(gr) {   // 16×12, gezeigt in 2×/3× (ganzzahlig = scharfe Pixel)
  const k = 'u' + gr; if (imgC[k]) return imgC[k]; if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = 16; c.height = 12; const g = c.getContext('2d'), px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const dick = gr === 'g' ? 2 : gr === 'm' ? 1 : 0, y0 = 3, y1 = 10;
  rect(1, y1 + 1, 15, 1, 'rgba(40,20,6,.35)');   // Schatten
  rect(0, y0, 15, y1 - y0 + 1, '#5a3a1a');   // Kante
  rect(1, y0 + 1, 13, y1 - y0 - 1, '#f3e2b8');   // Papier
  rect(1, y0 + 1, 13, 1, '#fff6dc'); rect(1, y1 - 1, 13, 1, '#d8bc84'); rect(13, y0 + 2, 1, y1 - y0 - 3, '#e2c896');   // Licht oben, Boden/rechts dunkler
  for (let i = 0; i < 6; i++) { const yy = y0 + 1 + Math.round(i * 0.75); px(1 + i, yy, '#9a7440'); px(13 - i, yy, '#9a7440'); }   // Lasche (V)
  px(1, y1 - 2, '#c8a46a'); px(2, y1 - 3, '#c8a46a'); px(13, y1 - 2, '#c8a46a'); px(12, y1 - 3, '#c8a46a');   // Bodenfalz
  if (dick) for (let x = 3; x < 12; x++) px(x, y1, '#7a5428');   // gefüllt: Bauch
  if (gr === 'g') { rect(10, y0, 2, y1 - y0 + 1, '#b0701e'); rect(10, y0 + 1, 1, y1 - y0 - 1, '#f0b850'); }   // groß: Messing-Band
  const sy = y0 + 3; rect(6, sy, 4, 4, '#a8202e'); for (const [x, y] of [[6, sy], [9, sy], [6, sy + 3], [9, sy + 3]]) px(x, y, '#c8a46a'); rect(6, sy + 1, 1, 2, '#c03040'); rect(7, sy, 2, 1, '#e2585a'); px(7, sy + 1, '#ffb0a0'); rect(9, sy + 1, 1, 2, '#6a1020'); rect(7, sy + 3, 2, 1, '#6a1020'); px(8, sy + 2, '#7a1222');   // Wachssiegel (rund)
  px(6, sy - 1, '#e2585a'); px(7, sy - 2, '#e2585a'); px(5, sy, '#7a1222'); px(9, sy, '#7a1222'); px(7, sy + 2, '#6a1020'); px(8, sy + 1, '#7a1222'); px(7, sy, '#7a1222'); px(6, sy - 1, '#ffb0a0');
  if (gr !== 'k') { const n = gr === 'g' ? 2 : 1; rect(2, y0 - n - 1, 4, n + 1, '#3e5a2a'); rect(3, y0 - n, 2, n, '#9ad07a'); px(3, y0 - n, '#c8f0a8'); if (gr === 'g') { rect(7, y0 - 2, 3, 2, '#3e5a2a'); px(8, y0 - 1, '#9ad07a'); } }   // Scheine schauen heraus
  return (imgC[k] = c.toDataURL());
}
function funke() {   // „Mut machen“: kleine Sonne mit Strahlen
  if (imgC.mut) return imgC.mut; if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = 13; c.height = 13; const g = c.getContext('2d'), px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const dx = x - 6, dy = y - 6, r = Math.sqrt(dx * dx + dy * dy); if (r <= 3.6) px(x, y, r > 2.7 ? '#7a3c08' : dx + dy < 0 ? '#fff0b0' : '#f0a830'); }
  for (const [x, y] of [[6, 0], [6, 1], [6, 11], [6, 12], [0, 6], [1, 6], [11, 6], [12, 6], [2, 2], [10, 2], [2, 10], [10, 10]]) px(x, y, '#8a4a10');
  px(5, 5, '#fff6d0'); px(5, 7, '#7a4010'); px(7, 7, '#7a4010'); px(6, 8, '#7a4010');
  return (imgC.mut = c.toDataURL());
}

// ------------------------------------------------------------------------------------------------ Akte (ui.js wish-Pane: FOERDER.html / FOERDER.act)
let frage = { id: 0, k: '' };
const CSS = '<style>.fo-h{display:flex;align-items:center;gap:6px}.fo-h img{width:32px;height:24px;image-rendering:pixelated;flex:none}.fo-row{display:flex;flex-wrap:wrap;gap:6px;margin:5px 0}.fo-row button{display:flex;align-items:center;gap:6px;min-height:40px;flex:1 1 140px;min-width:0;text-align:left;font-size:16px;line-height:1.05;padding:2px 8px}.fo-row button img{width:32px;height:24px;image-rendering:pixelated;flex:none}.fo-row button img.fo-s{width:26px;height:26px}.fo-row button span{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere}.fo-row button small{font-size:13px;opacity:.8}.fo-row button[disabled]{opacity:.6}.fo-l{list-style:none;margin:2px 0;padding:0}.fo-l li{display:flex;gap:6px;align-items:center;margin:3px 0;font-size:16px;line-height:1.1}.fo-l li img{width:32px;height:24px;image-rendering:pixelated;flex:none}.fo-l small{opacity:.75;font-size:14px}.fo-i{margin:2px 0;font-size:15px;line-height:1.15}</style>';
function html(id) {
  const p = pById(id); if (!p || !ziel(p)) return ''; const L = LW(), lvK = L.lvlK(p), f = p.lwF, d = day();
  if (lvK < 1 && !(f && f.n.length)) return '';   // Fremde: Buch zu, nichts anbieten
  let h = CSS + '<h3 class="fo-h"><img src="' + umschlag('m') + '" alt="">' + esc(tx('fo_h')) + '</h3>';
  if (offen(p)) {
    const I = info(p);
    if (I.lv < 1) h += '<p class="lw-lock">' + esc(tx('fo_lock')) + '</p>';
    else if (frage.id === p.id && frage.k) { const G0 = I.gr.find(x => x.k === frage.k);
      if (G0 && G0.ok) return h + '<p class="fo-i"><b>' + esc(tx('fo_frage', { g: fmtG(G0.g), n: p.first })) + '</b></p><div class="fo-row"><button class="pri" data-foe="ja"><img src="' + umschlag(G0.k) + '" alt=""><span>' + esc(tx('fo_ja')) + '</span></button><button class="ghost" data-foe="nein"><span>' + esc(tx('fo_nein')) + '</span></button></div>';
      frage = { id: 0, k: '' }; }
    // Mut machen
    const mLock = I.lv < CFG.ab.mut, mOk = !mLock && I.mutFrei;
    h += '<div class="fo-row"><button class="' + (mOk ? 'pri' : 'ghost') + '" data-foe="mut"' + (mOk ? '' : ' disabled') + '><img class="fo-s" src="' + funke() + '" alt=""><span>' + esc(tx('fo_mut')) + '<small>' + esc(mLock ? tx('fo_mutLock') : !I.mutFrei ? tx('fo_mutWarte', { w: datum(I.mutWieder) }) : tx('fo_mutH')) + '</small></span></button></div>';
    if (I.lv >= 1) {
      h += '<div class="fo-row">' + I.gr.map(x => '<button class="' + (x.ok ? 'pri' : 'ghost') + '" data-foe="' + x.k + '"' + (x.ok ? '' : ' disabled') + '><img src="' + umschlag(x.k) + '" alt=""><span>' + esc(tx('fo_' + x.k)) + '<small>' + esc(x.lock ? tx('fo_ab4') : fmtG(x.g) + '\u00a0G') + '</small></span></button>').join('') + '</div>';
      const why = I.jung ? tx('fo_jung') : !I.sFrei ? tx('fo_stadtVoll', { w: datum(I.sWieder) }) : !I.pFrei ? tx('fo_person', { n: p.first, w: datum(I.pWieder) }) : I.gr.every(x => x.lock || x.voll) && I.sum > 0 ? tx('fo_anteilVoll', { n: p.first }) : I.gr.some(x => !x.lock && x.arm && !x.voll) ? tx('fo_kasse') : '';
      if (why) h += '<p class="fo-i mut">' + esc(why) + '</p>';
      h += '<p class="fo-i sm">' + esc(tx('fo_stadt', { a: I.stadtN, b: CFG.stadt })) + '<br>' + esc(tx('fo_anteil', { a: fmtG(I.sum), b: fmtG(I.mx) })) + ' · ' + esc(tx('fo_anteilH', { n: p.first })) + '</p>';
    }
  } else if (f && f.n.length) h += '<p class="fo-i">' + esc(tx('fo_fertig', { n: p.first })) + '</p>';
  if (f && f.n.length) h += '<h3>' + esc(tx('fo_liste')) + '</h3><ul class="fo-l">' + f.n.slice().reverse().map(e => '<li><img src="' + umschlag(e.gr) + '" alt=""><span>' + esc(folge(p, e)) + ' <small>' + esc([datum(e.d), fmtG(e.g) + '\u00a0G'].filter(Boolean).join(' · ')) + '</small></span></li>').join('') + '</ul>';
  void d; return h;
}
function act(id, a) {
  const p = pById(id); if (!p) return false;
  if (a === 'mut') { frage = { id: 0, k: '' }; return mut(p); }
  if (a === 'k' || a === 'm' || a === 'g') { const I = info(p), G0 = I.gr.find(x => x.k === a); if (!G0 || !G0.ok) return false; frage = { id: p.id, k: a }; return true; }
  if (a === 'nein') { frage = { id: 0, k: '' }; return true; }
  if (a === 'ja') { const k = frage.id === p.id ? frage.k : ''; frage = { id: 0, k: '' }; if (!k) return false; const ok = schicken(p, k); if (!ok) toast(tx('fo_kasse')); try { SIM().saveSoon ? SIM().saveSoon() : SIM().save(); } catch (e) { /* egal */ } return ok; }
  return false;
}

root.FOERDER = { CFG, tx, info, html, act, schicken, mut, eigenOk, folge, umschlag, funke, maxFoer, _reaktion: reaktion };
})(typeof window !== 'undefined' ? window : globalThis);
