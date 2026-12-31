// post.js – 68-POST: „Nachrichten“, der eine Ort für alles von Freunden: laufende und verpasste Einladungen, Freundschaftsanfragen, angenommene Anfragen.
// Brief-Knopf oben auf dem Titelbild und derselbe Eintrag im Menü des Spiels, beide mit roter Zahl. Das Fenster ist dasselbe und liegt im Spiel über dem Rahmen; die Stadt läuft weiter.
// Quellen: laufende Einladungen aus lobby.js, Anfragen aus freunde.js, der Rest vom Server (online/post.sql). Kennt der Server das Postfach nicht, zeigt es, was dieses Gerät selbst gesehen hat (K_LO).
// Abfrage: beim Start, beim Öffnen und jede Minute; bei verborgenem Fenster gar nicht. Sichtbar wie der Reiter „Online“ nur mit Online-Schalter, nie in der Demo.
(function () {
'use strict';
const F = window.FWO, FR = window.FWFR, NT = window.ONLINETAB, LB = window.LOBBY, M = window.MH && MH.menue, $ = id => document.getElementById(id); if (!F || !FR || !NT || !LB || !M || window.FOGWICK_DEMO) return;
const esc = M.esc, jetzt = () => Date.now(), spielF = $('game'), inh = $('poInhalt'), knopfB = $('bPost'), K_LO = 'fogwick_post', K_GES = 'fogwick_post_ges', TAGE14 = 14 * 864e5;
const TX = {
  de: {
    t: 'Nachrichten', imSpiel: 'Nachrichten von Freunden', leer: 'Noch nichts da. Lädt dich ein Freund ein, steht es hier.', ohne: 'Mit einem Profil können dir Freunde Einladungen schicken.', prB: 'Zum Profil', laedt: 'Einen Moment …',
    einl: 'lädt dich ein: {w}', einlZ: 'noch {z}', welt: 'eine gemeinsame Welt', ja: 'Mitmachen', nein: 'Nein danke', sich: 'Deine Stadt wird vorher gespeichert.', bau: 'wollte mit dir bauen', bauW: 'wollte mit dir bauen: {w}', zur: 'Zurück-einladen',
    anf: 'möchte mit dir befreundet sein', anfJ: 'Annehmen', anfN: 'Ablehnen', freund: 'hat deine Anfrage angenommen', nun: '{n} und du seid jetzt Freunde!', weg: 'Nachricht löschen', alle: 'Alles löschen', neu: '{n} neue Nachrichten',
    v0: 'gerade eben', vm: 'vor {n} Min.', vs: 'vor {n} Std.', v1: 'gestern', vt: 'vor {n} Tagen', netz: 'Gerade keine Verbindung. Versuch es bitte gleich noch einmal.', fehlt: 'Das hat sich gerade geändert.', voll: 'Eine der Freundeslisten ist schon voll.',
  },
  en: {
    t: 'Messages', imSpiel: 'Messages from friends', leer: 'Nothing here yet. When a friend invites you, you\'ll see it here.', ohne: 'With a profile, friends can send you invitations.', prB: 'Go to profile', laedt: 'One moment …',
    einl: 'invites you: {w}', einlZ: '{z} left', welt: 'a shared world', ja: 'Join in', nein: 'No thanks', sich: 'Your town is saved first.', bau: 'wanted to build with you', bauW: 'wanted to build with you: {w}', zur: 'Invite back',
    anf: 'would like to be friends', anfJ: 'Accept', anfN: 'Decline', freund: 'has accepted your request', nun: 'You and {n} are friends now!', weg: 'Delete message', alle: 'Delete all', neu: '{n} new messages',
    v0: 'just now', vm: '{n} min ago', vs: '{n} h ago', v1: 'yesterday', vt: '{n} days ago', netz: 'No connection right now. Please try again in a moment.', fehlt: 'This has just changed.', voll: 'One of the friend lists is already full.',
  },
};
const sprach = () => { try { const l = !spielF.hidden && spielF.contentWindow.document.documentElement.lang; if (l === 'de' || l === 'en') return l; } catch (e) { /* egal */ } return M.lang(); },   // im Spiel gilt dessen Sprache
  T = (k, o) => M.fill((TX[sprach()] || TX.en)[k] || k, o || {}), an = () => F.an() && NT.sichtbar(), imSpiel = () => !spielF.hidden;
const alter = ms => { const m = Math.floor(ms / 6e4), h = Math.floor(m / 60), d = Math.floor(h / 24); return m < 1 ? T('v0') : m < 60 ? T('vm', { n: m }) : h < 24 ? T('vs', { n: h }) : d < 2 ? T('v1') : T('vt', { n: d }); };

const css = document.createElement('style'); css.textContent = `
#pPost{width:min(94vw,520px)}#pPost:not([hidden]){display:flex;flex-direction:column;overflow:hidden}#pPost h2{flex:none;min-height:40px}body.postspiel #shade{z-index:56}body.postspiel #pPost{z-index:57}
#poInhalt{display:flex;flex-direction:column;gap:8px;min-height:0;flex:0 1 auto}#poInhalt>*{flex:none}#poInhalt p{margin:0}
#poInhalt>.poroll{flex:0 1 auto;min-height:80px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:7px;padding:1px 2px 3px 1px}.poroll>*{flex:none}
#pPost .fr1{padding:7px 7px 8px 8px;align-items:center}#pPost .fr1>span{flex:1 1 110px}#pPost .fr1 small{line-height:1.12;color:#e4d2aa}#pPost .fr1 small i{font-style:normal;color:#b8a47c;white-space:nowrap}#pPost .fr1.live{background:linear-gradient(#5a3d16,#3c270f);border:2px solid #f0b04a}
#pPost .fr1.neu>span b::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;background:#e0452c;box-shadow:0 0 0 2px #ffd9c8;margin:0 8px 1px 2px}
#pPost .fr1 .poz{flex:none;margin-left:auto}#pPost .chip i{width:18px;height:18px}.pofuss{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--brass-dk);padding-top:6px}.pofuss .mbtn{align-self:flex-end;min-height:44px;font-size:1em;padding:4px 14px}
.poleer{display:flex;align-items:center;gap:14px;padding:8px 4px}.poleer img{flex:none;width:96px;height:78px;image-rendering:pixelated}.poleer p{flex:1;line-height:1.15}
#bPost{position:relative}#bPost.mitzahl i{transform:translate(-5px,6px)}#bPost.mitzahl::after{content:attr(data-fr);position:absolute;right:-7px;top:-8px;min-width:22px;padding:2px 4px;font-size:.88em;text-align:center;background:#c23a26;border:2px solid #ffd9c8;color:#fff;border-radius:3px;line-height:1;text-shadow:none}
@media (max-width:400px){#pPost .fr1.bau .poz{flex:1 1 100%;order:3}#pPost .fr1.bau .poz{padding-left:56px}#pPost .fr1.bau .chip{order:2}}
@media (max-height:480px) and (min-width:600px){#pPost{width:min(96vw,640px)}.pofuss{flex-direction:row;align-items:center}.pofuss .lbsi{flex:1}.pofuss .mbtn{align-self:center}#pPost .fr1 .frz{flex:none}#pPost .fr1 .frz .mbtn{flex:none}}`; document.head.appendChild(css);

// Leerer Briefkasten mit Vogel
const KASTEN = ['.........ooo............', '........obbbo...........', '.......obkbbbo..........', '......yobbbbbbo.........', '........obwwbbboo.......', '.........owwwbbbbo......', '..........offoooo.......', '....ddddddfdfdddddd.....', '...dllllllllllllllld....', '..dlhhhhhhhhhhhhhllrd...', '..dlhssssssssssshllrd.r.', '..dlhskkkkkkkkkshllrdrr.', '..dlhssssssssssshllrrrr.', '..dlhhhhhhhhhhhhhllrd...', '..dlllllllllllllllrrd...', '..dddddddddddddddddd....', '.........dppd...........', '.........dppd...........', '...g.....dppd......g....', '..gGg.g..dppd..g..gGg...', '.gGGGgGg.dppd.gGggGGGg..', 'gGGGGGGGgGGGGgGGGGGGGGgg'];
const PAL = { o: '#3a2a4a', b: '#6f8fd0', k: '#1c1420', w: '#f2e8d8', y: '#ffb347', f: '#d08a3a', d: '#3a1c12', l: '#c04f38', h: '#e0745a', s: '#7a2a1e', r: '#f1cf7a', p: '#8a5a34', g: '#5a8a48', G: '#3f6a38' }; let kasten = '';
const kastenBild = () => { if (kasten) return kasten; const c = document.createElement('canvas'); c.width = 24; c.height = KASTEN.length; const x = c.getContext('2d'); KASTEN.forEach((r, j) => [...r].forEach((z, i) => { if (PAL[z]) { x.fillStyle = PAL[z]; x.fillRect(i, j, 1, 1); } })); return kasten = c.toDataURL(); };

// ---------- Zustand ----------
let SV = [], SVT = 0, da = null, naechst = 0, laeuft = null, meld = '', gut = false, taetig = false, leerT = 0;   // SV = Post vom Server, geholt um SVT · da = kennt der Server das Postfach?
const wem = () => (F.P() || {}).fc || (F.P() || {}).name || '', lo = () => { const o = F.jl(K_LO, {}); return o && o.wem === wem() && Array.isArray(o.l) ? o.l.filter(x => x && jetzt() - x.t < TAGE14).slice(0, 30) : []; }, loS = l => F.schreib(K_LO, JSON.stringify({ wem: wem(), l: l.slice(0, 30), raus: F.jl(K_LO, {}).raus }));
const ges = () => { const a = F.jl(K_GES, []); return Array.isArray(a) ? a : []; }, gesS = a => F.schreib(K_GES, JSON.stringify(a.slice(-60)));
const FL = () => (window.FREUNDE && FREUNDE.liste) || null, rein = () => (FL() || {}).rein || [], einl = () => F.P() ? LB.stand.einl : [];
const gleich = (a, b) => a.name === b.name && (a.zeichen || '') === (b.zeichen || ''), fidVon = x => x.fid || ((FL() || { freunde: [] }).freunde.find(f => gleich(f, x)) || {}).id || '';
function liste() {   // Server und Gerät zusammen, je Freund und Sorte einmal; Neueste oben
  if (!F.P()) return []; const s = SV.map(x => Object.assign({}, x, { t: SVT - x.vor * 1000 })), l = lo().filter(x => !s.some(y => y.art === x.art && gleich(x, y)));
  return s.concat(l).filter(x => !(x.art === 'bau' && einl().some(e => gleich(e, x)))).sort((a, b) => b.t - a.t);
}
const zahl = () => { if (!an() || !F.P()) return 0; const g = ges(); return einl().filter(e => !g.includes(e.id)).length + rein().filter(x => !g.includes(x.id)).length + liste().filter(x => x.neu).length; };

// ---------- Server ----------
async function frag(gesehen) {
  if (laeuft) { await laeuft; if (!gesehen) return; } if (!an() || !F.P() || (da === false && jetzt() < naechst)) { raus_(); return neu(); }
  let fertig; laeuft = new Promise(ok => { fertig = ok; });
  try {
    const r = await FR.rpc('fw_post', { p_gesehen: !!gesehen });
    if (r.ok) { da = true; SV = r.post || []; SVT = jetzt(); if (window.FREUNDE && (!FL() || FL().rein.length !== r.anfr)) await FREUNDE.laden(); }
    else if (/find the function|not found|does not exist/i.test(r.was || '')) { da = false; SV = []; naechst = jetzt() + 1800000; }   // Server kennt das Postfach noch nicht: ganz selten nachsehen
  } finally { laeuft = null; fertig(); }
  raus_(); neu();
}
function raus_() {   // ohne Postfach am Server: selbst merken, wenn aus einer eigenen Anfrage eine Freundschaft geworden ist
  const L = FL(); if (!L || !F.P()) return; const o = F.jl(K_LO, {}), alt = o.wem === wem() && Array.isArray(o.raus) ? o.raus : [], jetztR = L.raus.map(x => x.id); if (da === false) { const n = L.freunde.filter(f => alt.includes(f.id)); if (n.length) loS(n.map(f => eigen('freund', f)).concat(lo())); }
  if (JSON.stringify(alt) !== JSON.stringify(jetztR)) F.schreib(K_LO, JSON.stringify({ wem: wem(), l: lo(), raus: jetztR }));
}
const eigen = (art, x) => ({ id: 'hier-' + F.zufall(8), art, name: x.name, bild: x.bild, zeichen: x.zeichen, welt: x.welt || null, neu: !M.ist('pPost'), t: jetzt() });
function verpasst(e) { if (da) { setTimeout(() => frag(M.ist('pPost')), 400); return; } loS([eigen('bau', e)].concat(lo().filter(x => !(x.art === 'bau' && gleich(x, e))))); neu(); }
async function bescheid(id, welt) { return FR.rpc('fw_post_tat', { p_was: 'bescheid', p_id: id, p_text: welt || null }); }
setInterval(() => { if (document.hidden || !an()) return; frag(M.ist('pPost')); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(frag, 800); });

// ---------- Fenster ----------
const uhr = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), kn = (a, t, art) => '<button class="mbtn' + (art ? ' ' + art : '') + '" type="button" data-po="' + a + '"><span>' + esc(t) + '</span></button>', wegB = () => '<button class="chip" type="button" data-po="weg" title="' + esc(T('weg')) + '" aria-label="' + esc(T('weg')) + '"><i data-ico="x"></i></button>';
const kopf = x => '<img class="frp" alt="" src="' + FR.portrait(x.bild | 0) + '">', nam = x => '<b>' + esc(x.name) + (x.zeichen ? '<i>#' + esc(x.zeichen) + '</i>' : '') + '</b>', zeile = (x, kl, h) => '<div class="fr1 ' + kl + '" data-id="' + esc(x.id) + '">' + kopf(x) + h + '</div>';
let gesehenNeu = new Set();   // was beim Öffnen neu war, behält seinen Punkt, bis das Fenster zugeht
function mal() {
  if (!M.ist('pPost')) return; const t = T('t'); if ($('hPost').textContent !== t) $('hPost').textContent = t; let h = meld ? '<p class="onmeld' + (gut ? ' gut' : '') + '" role="status">' + esc(meld) + '</p>' : '';
  if (!F.P()) h += '<div class="poleer"><img alt="" src="' + kastenBild() + '"><p>' + esc(T('ohne')) + '</p></div>' + (imSpiel() ? '' : kn('profil', T('prB'), 'pri'));
  else {
    const L = liste(), E = einl(), A = rein(), j = jetzt(), nk = x => gesehenNeu.has(x.id) || x.neu ? ' neu' : '';
    const z = E.map(e => zeile(e, 'live', '<span>' + nam(e) + '<small>' + esc(T('einl', { w: e.welt || T('welt') })) + ' <i>· ' + esc(T('einlZ', { z: uhr(Math.max(0, Math.round((e.bis - j) / 1000))) })) + '</i>' + (imSpiel() ? '<br>' + esc(T('sich')) : '') + '</small></span><div class="frz">' + kn('ja', T('ja'), 'pri') + kn('nein', T('nein')) + '</div>'))
      .concat(A.map(x => zeile(x, 'anf' + nk(x), '<span>' + nam(x) + '<small>' + esc(T('anf')) + '</small></span><div class="frz">' + kn('anfJ', T('anfJ'), 'pri') + kn('anfN', T('anfN')) + '</div>')))
      .concat(L.map(x => zeile(x, x.art + nk(x), '<span>' + nam(x) + '<small>' + esc(x.art === 'bau' ? T(x.welt ? 'bauW' : 'bau', { w: x.welt }) : T('freund')) + ' <i>· ' + esc(alter(j - x.t)) + '</i></small></span>' + (x.art === 'bau' && fidVon(x) ? '<div class="poz">' + kn('zur', T('zur')) + '</div>' : '') + wegB())));
    h += z.length ? '<div class="poroll">' + z.join('') + '</div>' : '<div class="poleer"><img alt="" src="' + kastenBild() + '"><p>' + esc(T(da === null && laeuft ? 'laedt' : 'leer')) + '</p></div>';
    h += '<div class="pofuss">' + LB.schalter() + (L.length > 1 ? kn('alle', T('alle')) : '') + '</div>';
  }
  M.flick(inh, h);
}
function gelesen() {   // alles, was gerade in der Liste steht, verliert die Zahl
  const g = ges(), n = einl().concat(rein()).map(x => x.id).filter(i => !g.includes(i)); for (const x of rein()) if (n.includes(x.id)) gesehenNeu.add(x.id); for (const x of liste()) if (x.neu) gesehenNeu.add(x.id);
  if (n.length) gesS(g.concat(n)); SV.forEach(x => { x.neu = false; }); const l = lo(); if (l.some(x => x.neu)) loS(l.map(x => Object.assign(x, { neu: false })));
}
function neu() { if (M.ist('pPost')) { gelesen(); mal(); } punkte(); }   // etwas hat sich geändert
async function auf() {
  if (!an()) return; const sp = imSpiel(); meld = ''; gesehenNeu = new Set(); document.body.classList.toggle('postspiel', sp); inh.innerHTML = ''; if (sp) { try { W().ui.close(); } catch (e) { /* egal */ } }
  if (laeuft) await laeuft; M.open('pPost'); LB.sprache(); neu(); await frag(true); LB.frag();
}
new MutationObserver(() => { if ($('pPost').hidden) { if (document.body.classList.contains('postspiel')) { document.body.classList.remove('postspiel'); try { W().focus(); } catch (e) { /* egal */ } } LB.sprache(); punkte(); } }).observe($('pPost'), { attributes: true, attributeFilter: ['hidden'] });
function sag(x, g) { meld = x || ''; gut = !!g; if (M.ist('pPost')) mal(); else if (x) LB.wort(x); }
setInterval(() => { if (M.ist('pPost') && !document.hidden && einl().length) mal(); }, 1000);
const TAT = {
  ja: id => LB.annehmen(id), nein: id => LB.ablehnen(id), zur(id) { const x = liste().find(y => y.id === id), f = x && fidVon(x); if (f) return LB.rufe(f); },
  async anf(id, ja) { const x = rein().find(y => y.id === id); if (!x) return; const r = await FR.rpc('fw_freund_antwort', { p_id: id, p_ja: ja }); await FREUNDE.laden(); if (!r.ok) return sag(T(r.err === 'fehlt' ? 'fehlt' : /^fvoll/.test(r.err) ? 'voll' : 'netz')); M.blip(ja ? 'go' : 'back'); sag(ja ? T('nun', { n: x.name }) : '', true); neu(); }, anfJ: id => TAT.anf(id, true), anfN: id => TAT.anf(id, false),
  async weg(id) { if (!/^hier-/.test(id)) { const r = await FR.rpc('fw_post_tat', { p_was: 'weg', p_id: id, p_text: null }); if (!r.ok) return sag(T('netz')); } M.blip('back'); SV = SV.filter(x => x.id !== id); loS(lo().filter(x => x.id !== id)); sag(''); punkte(); },
  async alle() { if (da) { const r = await FR.rpc('fw_post_tat', { p_was: 'leer', p_id: null, p_text: null }); if (!r.ok) return sag(T('netz')); } M.blip('back'); SV = []; loS([]); sag(''); await frag(true); },
  sicht: (id, b) => NT.hak.TAT.lbSicht(b), profil() { M.blip(); ONLINE.profil(); },
};
inh.addEventListener('click', async e => {
  const b = e.target.closest('[data-po]'); if (!b || taetig || M.spaet()) return; const id = (b.closest('[data-id]') || { dataset: {} }).dataset.id; taetig = true; try { await TAT[b.dataset.po](id, b); } catch (x) { console.warn('68-POST', x); sag(T('netz')); } finally { taetig = false; }
});
knopfB.addEventListener('click', () => { if (M.spaet()) return; M.blip(); auf(); });

// ---------- Rote Zahl: Brief-Knopf auf dem Titel, im Spiel am Menü-Knopf und am Eintrag im Menü ----------
const W = () => { try { return spielF.contentWindow; } catch (e) { return null; } };
function punkte() {
  const n = zahl(), t = n > 9 ? '9+' : String(n), l = n ? T('t') + ', ' + T('neu', { n }) : T('t'); knopfB.hidden = !an(); knopfB.classList.toggle('mitzahl', n > 0); knopfB.dataset.fr = t; knopfB.title = T('t'); knopfB.setAttribute('aria-label', l);
  if (!imSpiel()) return; const w = W(); try { const m = w.document.getElementById('bMenu'); if (m) { m.classList.toggle('fpzahl', n > 0); m.dataset.fp = t; } const e = w.document.getElementById('kfpost'); if (e) { const b = e.querySelector('b'); b.textContent = t; b.hidden = !n; } } catch (e) { /* egal */ }
}
let brief = ''; const briefBild = () => brief || (brief = MH.u.bitmap(M.ICO.brief, { c: '#c98a4a', d: '#5a3214', r: '#b8301c' }).toDataURL());
function einhaken() {   // das Spiel ist im Rahmen geladen: Eintrag ins Menü hängen, ohne an den Spieldateien etwas zu ändern
  const w = W(); try { if (!an() || !w || !w.ui || !w.ui.menu || w.ui.menu.fp68 || !/\/spiel\//.test(w.location.pathname)) return punkte(); } catch (e) { return; }
  const st = w.document.createElement('style'); st.textContent = '#bMenu.fpzahl::after{content:attr(data-fp);position:absolute;right:-6px;bottom:calc(100% + 36px);min-width:22px;height:22px;box-sizing:border-box;padding:0 4px;border-radius:11px;font-size:16px;line-height:18px;text-align:center;background:#c23a26;color:#fff;border:2px solid #ffd9c8;z-index:3;pointer-events:none}#kfpw{grid-column:1/-1}#sheet #kfpost{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:44px;margin:0 0 7px;padding:2px 10px;font-size:17px}#kfpost *{pointer-events:none}#kfpost img{width:22px;height:22px;image-rendering:pixelated}#kfpost b{min-width:22px;padding:1px 5px;border-radius:4px;font-weight:400;text-align:center;background:#c23a26;color:#fff;border:2px solid #ffd9c8;line-height:1}#kfpost b[hidden]{display:none}'; w.document.head.appendChild(st);
  const alt = w.ui.menu; w.ui.menu = function () { const r = alt.apply(this, arguments); try { eintrag(w); } catch (e) { console.warn('68-POST', e); } return r; }; w.ui.menu.fp68 = 1; punkte();
}
function eintrag(w) {
  const d = w.document, nb = d.querySelector('#sheet .kmenu'); if (!an() || !nb || d.getElementById('kfpost')) return; const b = d.createElement('button'); b.id = 'kfpost'; b.type = 'button'; b.className = 'ghost'; b.innerHTML = '<img alt="" src="' + briefBild() + '"><span>' + esc(T('imSpiel')) + '</span><b hidden></b>'; { const h = d.createElement('div'); h.id = 'kfpw'; h.appendChild(b); nb.prepend(h); }   // eigene Hülle: grafik.js ordnet nur lose Knöpfe in seine Gruppen · Ganz oben: wer der roten Zahl folgt, muss nicht suchen
  const t0 = performance.now(); b.onclick = () => { if (performance.now() - t0 < 300) return; auf(); }; punkte();
}
spielF.addEventListener('load', () => { einhaken(); setTimeout(einhaken, 3000); });

window.POST = { auf, frag, da: () => da === true, bescheid, verpasst, einl: neu, sag, punkte, sprache() { punkte(); mal(); }, get stand() { return { da, SV, lo: lo(), zahl: zahl() }; } };
punkte(); setTimeout(frag, 2500);
})();
