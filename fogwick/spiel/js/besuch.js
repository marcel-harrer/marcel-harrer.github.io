// besuch.js – Nachbarstädte, Stufe 1 (ohne Server): Stadt teilen, fremde Stadt ansehen, Freundesliste, Postkarten mit Geschenk.
// Arbeitet nur über vorhandene Schnittstellen (G, SIM, STORY, ui, GEBIET, BESONDER, FUND, LERN, REGIE). Keine fremde Datei wird geändert:
// der Knopf „Nachbarn“ im Spielmenü entsteht, indem ui.menu() umhüllt wird (gleiches Muster wie dev.js / GRAFIK.menuHook).
// Besuch: läuft in derselben Seite. Vorher wird der eigene Spielstand gesichert, danach blockiert diese Datei JEDEN Schreibzugriff auf
// localStorage (außer den eigenen Nachbarn-Schlüsseln) – der eigene Spielstand bleibt unberührt. „Heimkehren“ lädt die Seite neu.
// Speicher: fogwick_freunde (Liste), fogwick_stadt_id (eigene Stadt-Kennung), fogwick_bk_used (eingelöste Karten),
//           fogwick_bk_tag (Tageszähler), fogwick_bk_out (verschickte Karten; Geld wird beim Heimkehren abgebucht).
(() => {
  'use strict';
  const K_FR = 'fogwick_freunde', K_SID = 'fogwick_stadt_id', K_USED = 'fogwick_bk_used', K_DAY = 'fogwick_bk_tag', K_OUT = 'fogwick_bk_out';
  const MINE = [K_FR, K_SID, K_USED, K_DAY, K_OUT];
  const LINK = 'https://marcel-harrer.github.io/fogwick/';
  const SECRET = 'fogwick-1985-nebeltal-postkarte';   // nur gegen versehentliches/einfaches Verändern – echte Sicherheit erst mit Server (Stufe 2)
  const LIM = { cardsIn: 3, goldIn: 1000, cardsOut: 3, maxGift: 500, ageDays: 30 };
  const GIFTS = [{ id: 'gruss', g: 0 }, { id: 'g100', g: 100, gold: 100 }, { id: 'g250', g: 250, gold: 250 }, { id: 'g500', g: 500, gold: 500 }, { id: 'blumen', g: 60 }];
  const GREET = 6;

  // ---------- Texte ----------
  const TX = {
    de: {
      btn: 'Nachbarn', title: 'Nachbarn', nbBtn: 'Nachbarorte',   /* NACHBAR */ hello: 'Hallo {name}! Teile deine Stadt mit Freunden, besuche ihre Städte und schickt euch Postkarten.',
      share: 'Meine Stadt teilen', visit: 'Stadt besuchen', redeem: 'Postkarte einlösen', friends: 'Deine Nachbarn', none: 'Noch keine Nachbarn. Besuche eine Stadt – dann steht sie hier.',
      go: 'Besuchen', del: 'Entfernen', delAsk: 'Sicher?', noCode: 'kein Code – bitte neuen Link schicken lassen', seen: 'zuletzt {d}', close: 'Schließen', back: 'Zurück',
      shareT: 'Meine Stadt teilen', shareW: 'Dein Stadt-Code enthält die Karte, Gebäude, Viertel, deinen Spielernamen und die Namen und das Aussehen deiner Bewohner – keine Geschichte, kein Postfach.',
      copy: 'Link kopieren', copyC: 'Nur Code kopieren', send: 'Teilen …', copied: 'Kopiert!', copyFail: 'Kopieren ging nicht – bitte den Text oben markieren und kopieren.', len: '{n} Zeichen',
      visitT: 'Stadt besuchen', visitP: 'Link oder Stadt-Code hier einfügen', paste: 'Einfügen', open: 'Besuchen', bad: 'Dieser Code passt nicht (unvollständig oder beschädigt).', old: 'Dein Browser kann diesen Code nicht öffnen.', self: 'Das ist deine eigene Stadt.',
      redeemT: 'Postkarte einlösen', redeemP: 'Karten-Code hier einfügen', redeemGo: 'Einlösen',
      r_bad: 'Diese Karte ist ungültig oder wurde verändert.', r_other: 'Diese Karte ist für eine andere Stadt.', r_used: 'Diese Karte wurde schon eingelöst.', r_old: 'Diese Karte ist zu alt (über 30 Tage).',
      r_lim: 'Für heute ist dein Briefkasten voll (höchstens {n} Karten am Tag). Morgen wieder!', r_limG: 'Heute kamen schon genug Geldgeschenke an. Die Karte kannst du morgen einlösen.', r_visit: 'Postkarten löst du zu Hause ein.',
      r_ok: 'Postkarte von {n} eingelöst – sie liegt im Postfach.',
      ban: 'Du besuchst {t} von {n}', home: 'Heimkehren', card: 'Postkarte', loading: 'Die Kutsche fährt nach {t} …',
      cardT: 'Postkarte an {n}', cardG: 'Gruß', cardX: 'Geschenk', cardGo: 'Karte schreiben', cardKasse: 'Deine Kasse: {g} G', cardLim: 'Heute schon {n} Karten geschrieben – mehr geht morgen.', cardOne: 'An {n} hast du heute schon geschrieben.',
      cardDone: 'Karte fertig! Schick {n} diesen Code. Das Geschenk wird beim Heimkehren aus deiner Kasse bezahlt.', cardNoSid: 'Diese Stadt ist zu alt für Postkarten – bitte um einen neuen Link.',
      g_gruss: 'Nur ein Gruß', g_g100: '100 G', g_g250: '250 G', g_g500: '500 G', g_blumen: 'Blumenpaket (60 G)',
      gr0: 'Liebe Grüße aus {t}!', gr1: 'Deine Stadt ist wunderschön geworden.', gr2: 'Bei euch im Nebel fühlt man sich gleich wohl.', gr3: 'Danke für den Besuch – komm bald wieder!', gr4: 'Ein kleines Geschenk für deine Stadtkasse.', gr5: 'Pass gut auf deine Leute auf!',
      p_title: 'Postkarte aus {t}', p_from: 'Von {n} aus {t}:', p_gold: 'Beigelegt: {g} G für die Stadtkasse.', p_blumen: 'Beigelegt: ein Blumenpaket. Die Leute freuen sich (+4 Ansehen).',
      out: 'Postkarte an {n} bezahlt: −{g} G', outB: 'Postkarte an {n} verschickt', tagAge: '{a} Jahre', mayor: 'Verwalter',
      sent: 'Verschickte Postkarten', resend: 'Zeigen', vis: 'Besuch', err: 'Die Stadt konnte nicht geöffnet werden.',
      /* KLEIN */ cardLink: 'Karte fertig! Schick {n} diesen Link: Antippen öffnet Fogwick und legt die Karte ins Postfach. Das Geschenk wird beim Heimkehren aus deiner Kasse bezahlt.', cardNote: 'Link für {n}: Antippen öffnet Fogwick und löst die Karte ein. Der Code allein geht auch (Nachbarn → Postkarte einlösen).', cardShare: 'Postkarte aus {t} von {n}', cardAgain: 'Karte nochmal zeigen', sentPaid: 'bezahlt', sentOpen: 'wird beim Heimkehren bezahlt', sentNone: 'Noch keine Postkarte verschickt. Besuche eine Stadt und tippe dort auf „Postkarte“.', sentMore: 'Alle {n} zeigen',
      pt: 'Partnerstädte', pBtn: 'Partnerstädte', pHello: 'Verbundene Städte schicken sich Ausflügler: deine Leute fahren mit dem Bus dorthin, wo es etwas gibt, das bei dir fehlt – und Gäste von dort kaufen bei dir ein. Beide Städte gewinnen ein wenig, niemand verliert etwas.',
      pNone: 'Noch keine Partnerstadt. Besuche eine Stadt und verbinde sie hier.', pCan: 'Verbinden', pMax: 'Höchstens {n} Partnerstädte.', pCut: 'Trennen', pCon: 'Verbinden', pFree: 'Besuchte Städte',
      pOffer: 'Bietet dir: {l}', pOfferNone: 'Bietet nichts, was dir fehlt – Gäste kommen trotzdem.', pGets: 'Ihre Gäste besuchen: {l}', pDay: 'etwa +{g} G am Tag', pOld: 'Code ist {d} Tage alt – Wirkung halbiert. Bitte um einen neuen Link.',
      pDone: '{t} von {n} ist jetzt deine Partnerstadt!', pTrip: '{k} Leute fahren mit dem Bus nach {t} ({n}): {l}', pBack: 'Die Ausflügler sind zurück aus {t} – gut gelaunt.', pInc: 'Gäste aus den Partnerstädten: +{g} G', pLedger: 'Partnerstädte', pSum: 'Zusammen etwa +{g} G am Tag',
    },
    en: {
      btn: 'Neighbors', title: 'Neighbors', nbBtn: 'Neighbor towns',   /* NACHBAR */ hello: 'Hello {name}! Share your town with friends, visit theirs and send each other postcards.',
      share: 'Share my town', visit: 'Visit a town', redeem: 'Redeem postcard', friends: 'Your neighbors', none: 'No neighbors yet. Visit a town – then it shows up here.',
      go: 'Visit', del: 'Remove', delAsk: 'Sure?', noCode: 'no code – ask for a new link', seen: 'last {d}', close: 'Close', back: 'Back',
      shareT: 'Share my town', shareW: 'Your town code contains the map, buildings, districts, your player name and your residents\u2019 names and looks – no story, no mailbox.',
      copy: 'Copy link', copyC: 'Copy code only', send: 'Share …', copied: 'Copied!', copyFail: 'Copying didn\u2019t work – please select the text above and copy it.', len: '{n} characters',
      visitT: 'Visit a town', visitP: 'Paste a link or town code here', paste: 'Paste', open: 'Visit', bad: 'This code doesn\u2019t fit (incomplete or damaged).', old: 'Your browser can\u2019t open this code.', self: 'That\u2019s your own town.',
      redeemT: 'Redeem postcard', redeemP: 'Paste the card code here', redeemGo: 'Redeem',
      r_bad: 'This card is invalid or was altered.', r_other: 'This card is meant for another town.', r_used: 'This card has already been redeemed.', r_old: 'This card is too old (over 30 days).',
      r_lim: 'Your mailbox is full for today (at most {n} cards a day). Try again tomorrow!', r_limG: 'Enough money gifts arrived today already. Redeem this card tomorrow.', r_visit: 'Redeem postcards at home.',
      r_ok: 'Postcard from {n} redeemed – it\u2019s in your mailbox.',
      ban: 'You\u2019re visiting {t}, {n}\u2019s town', home: 'Go home', card: 'Postcard', loading: 'The coach is heading to {t} …',
      cardT: 'Postcard to {n}', cardG: 'Greeting', cardX: 'Gift', cardGo: 'Write card', cardKasse: 'Your treasury: {g} G', cardLim: 'You\u2019ve written {n} cards today – more tomorrow.', cardOne: 'You\u2019ve already written to {n} today.',
      cardDone: 'Card ready! Send {n} this code. The gift is paid from your treasury when you get home.', cardNoSid: 'This town is too old for postcards – ask for a new link.',
      g_gruss: 'Just a greeting', g_g100: '100 G', g_g250: '250 G', g_g500: '500 G', g_blumen: 'Flower parcel (60 G)',
      gr0: 'Warm greetings from {t}!', gr1: 'Your town has grown so lovely.', gr2: 'Your foggy little town feels like home.', gr3: 'Thanks for having me – see you soon!', gr4: 'A little gift for your town treasury.', gr5: 'Take good care of your people!',
      p_title: 'Postcard from {t}', p_from: 'From {n} in {t}:', p_gold: 'Enclosed: {g} G for the town treasury.', p_blumen: 'Enclosed: a flower parcel. Everyone is delighted (+4 renown).',
      out: 'Postcard to {n} paid: −{g} G', outB: 'Postcard to {n} sent', tagAge: '{a} years', mayor: 'Steward',
      sent: 'Sent postcards', resend: 'Show', vis: 'Visit', err: 'The town couldn\u2019t be opened.',
      /* KLEIN */ cardLink: 'Card ready! Send {n} this link: a tap opens Fogwick and drops the card in the mailbox. The gift is paid from your treasury when you get home.', cardNote: 'Link for {n}: a tap opens Fogwick and redeems the card. The code alone works too (Neighbors → Redeem postcard).', cardShare: 'Postcard from {t}, sent by {n}', cardAgain: 'Show card again', sentPaid: 'paid', sentOpen: 'paid when you get home', sentNone: 'No postcard sent yet. Visit a town and tap “Postcard” there.', sentMore: 'Show all {n}',
      pt: 'Partner towns', pBtn: 'Partner towns', pHello: 'Linked towns send each other day-trippers: your people take the bus to whatever your town is missing – and guests from there shop with you. Both towns gain a little, nobody loses anything.',
      pNone: 'No partner town yet. Visit a town and link it here.', pCan: 'Link', pMax: 'At most {n} partner towns.', pCut: 'Unlink', pCon: 'Link', pFree: 'Visited towns',
      pOffer: 'Offers you: {l}', pOfferNone: 'Offers nothing you lack – guests still come.', pGets: 'Their guests visit: {l}', pDay: 'about +{g} G a day', pOld: 'Code is {d} days old – effect halved. Ask for a new link.',
      pDone: '{t} ({n}) is now your partner town!', pTrip: '{k} people take the bus to {t} ({n}): {l}', pBack: 'The day-trippers are back from {t} – in high spirits.', pInc: 'Guests from partner towns: +{g} G', pLedger: 'Partner towns', pSum: 'Together about +{g} G a day',
    },
  };
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const tx = (k, o) => { let s = TX[L()][k] || TX.de[k] || k; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');
  const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const dstr = ts => { try { return new Date(ts).toLocaleDateString(L() === 'en' ? 'en-GB' : 'de-AT'); } catch (e) { return ''; } };
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

  // ---------- Speicher (eigene Schlüssel) + Schreibsperre während des Besuchs ----------
  let VISIT = window.GAST40 ? { n: GAST40.name, t: 'Fogwick', sid: '', code: '', fr40: true, heim: window.GAST_HEIM, me: { gold: 0, name: '', sid: '' } } : null;   /* 40-FREUNDE: gleich als Gast gestartet */   //   // { n, t, sid, code } während eines Besuchs
  const SP = Storage.prototype, bGet = SP.getItem, bSet = SP.setItem, bDel = SP.removeItem, bClr = SP.clear;
  const blocked = (st, k) => VISIT && st === localStorage && !MINE.includes(k);
  SP.setItem = function (k, v) { if (blocked(this, k)) return; return bSet.call(this, k, v); };
  SP.removeItem = function (k) { if (blocked(this, k)) return; return bDel.call(this, k); };
  SP.clear = function () { if (VISIT && this === localStorage) return; return bClr.call(this); };
  const lsGet = (k, d) => { try { const v = JSON.parse(bGet.call(localStorage, k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { bSet.call(localStorage, k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const rnd36 = n => { let s = ''; const a = new Uint8Array(n); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < n; i++) a[i] = Math.random() * 256; } for (const x of a) s += (x % 36).toString(36); return s; };
  function mySid() { let s = lsGet(K_SID, null); if (typeof s !== 'string' || !/^[a-z0-9]{10}$/.test(s)) { s = rnd36(10); lsSet(K_SID, s); } return s; }

  // ---------- Prüfsummen ----------
  function cyrb53(str, seed) { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); }
  const crc = s => cyrb53(s, 7).toString(36);
  const sig = s => cyrb53(SECRET + '|' + s, 1985).toString(36) + cyrb53(s + '|' + SECRET, 31).toString(36);

  // ---------- Kodieren: JSON → deflate-raw → base64url (Fallback ohne Kompression) ----------
  const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  async function pipe(bytes, Kind, mode) { const st = new Blob([bytes]).stream().pipeThrough(new Kind(mode)); return new Uint8Array(await new Response(st).arrayBuffer()); }
  async function pack(prefix, obj) {
    const json = JSON.stringify(obj), raw = new TextEncoder().encode(json); let mode = 'j', data = raw;
    if (window.CompressionStream) { try { data = await pipe(raw, CompressionStream, 'deflate-raw'); mode = 'z'; } catch (e) { data = raw; mode = 'j'; } }
    const body = b64u(data); return prefix + mode + '.' + (prefix === 'K1' ? sig(json) : crc(json)) + '.' + body;
  }
  async function unpack(prefix, code) {   // → { obj, json } oder { err }
    code = String(code || '').trim();
    const m = code.match(new RegExp('(?:^|[?&#=\\s])?(' + prefix + '[zj]\\.[0-9a-z]+\\.[A-Za-z0-9_-]+)'));
    if (!m) return { err: 'bad' }; const [, all] = m, mode = all[2], parts = all.split('.'), chk = parts[1], body = parts[2];
    if (body.length > 400000) return { err: 'bad' };
    let bytes; try { bytes = unb64u(body); } catch (e) { return { err: 'bad' }; }
    if (mode === 'z') { if (!window.DecompressionStream) return { err: 'old' }; try { bytes = await pipe(bytes, DecompressionStream, 'deflate-raw'); } catch (e) { return { err: 'bad' }; } }
    if (bytes.length > 3000000) return { err: 'bad' };
    let json; try { json = new TextDecoder().decode(bytes); } catch (e) { return { err: 'bad' }; }
    if ((prefix === 'K1' ? sig(json) : crc(json)) !== chk) return { err: 'bad' };
    try { const obj = JSON.parse(json); return obj && typeof obj === 'object' ? { obj, json } : { err: 'bad' }; } catch (e) { return { err: 'bad' }; }
  }

  // ---------- Stadt-Code: Auszug aus dem Spielstand (keine Story-Flags, kein Postfach) ----------
  const round = v => { if (typeof v === 'number') return Number.isInteger(v) ? v : Math.round(v * 100) / 100; if (Array.isArray(v)) return v.map(round); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = round(v[k]); return o; } return v; };
  function townOf() { return 'Fogwick'; }
  // nur Karten-/Anzeige-Merker und erledigte Einmal-Auslöser (sonst kämen im Besuch Nachzahlungen/Hinweise) – keine Story-Fortschritte
  const KEEP = ['viertel', 'besonder', 'mieteOk', 'foerderKiste', 'legende', 'rat', 'licht', 'baker', 'lageTip', 'herz0'];
  const keepFlags = F => { const o = { foerderKiste: 2, legende: 1, rat: 1, licht: 1, baker: 1, mieteOk: 1 }; for (const k of KEEP) if (F && F[k] != null && (typeof F[k] !== 'object' || k === 'viertel' || k === 'besonder')) o[k] = F[k]; return o; };
  function myName() { try { const p = window.player && player(); if (p && p.name) return clip(p.name, 16); } catch (e) { /* egal */ } return tx('mayor'); }
  function extract() {
    const S = window.G && G.S; if (!S) return null;
    const cp = p => { const o = {}; for (const k in p) { if (k[0] === '_' || k === 'mod' || k === 'path' || k === 'mem' || k === 'knows' || k === 'visits' || k === 'why') continue; o[k] = p[k]; } o.mem = []; o.knows = {}; o.visits = {}; o.why = []; o.path = null; return round(o); };
    let cam = null; try { cam = window.VIEW && VIEW.camSave ? VIEW.camSave() : S.cam; } catch (e) { cam = S.cam; }
    const F = S.flags || {}, s = {};
    for (const k in S) { const v = S[k]; if (typeof v === 'function') continue; s[k] = v; }
    Object.assign(s, {
      people: S.people.map(cp), queue: [], post: [], letters: [], wishes: [], rumors: [], goals: [], mainsLeft: [], story: { i: 0, done: {}, intro: {} }, player: null, cam: round(cam), speed: 1, partner: undefined, partnerTrip: undefined, nb: undefined,   /* NACHBAR */
      flags: Object.assign({ free: 1 }, keepFlags(F)),
    });
    if (s.ledger && typeof s.ledger === 'object') s.ledger = Object.assign({}, s.ledger, { hist: [] });
    return { v: 1, n: myName(), t: townOf(), sid: mySid(), d: Date.now(), s };
  }
  async function shareCode() { try { if (window.SIM && SIM.save) { /* Gelände (S.ter) aktuell halten */ } } catch (e) { /* egal */ } const o = extract(); return o ? pack('F1', o) : null; }
  const linkOf = code => LINK + '?besuch=' + code;
  const cardLinkOf = code => LINK + '?karte=' + code;   // KLEIN: Postkarte als Link – Antippen öffnet das Spiel und löst die Karte ein (zu Hause)

  // eingehende Stadt prüfen (fremde Daten!)
  function cleanTown(o) {
    if (!o || o.v !== 1 || !o.s || typeof o.s !== 'object') return null; const s = o.s, B = G.BDEF || {}; delete s.nb;   /* NACHBAR */
    if (!Array.isArray(s.people) || !Array.isArray(s.b) || s.people.length > 800 || s.b.length > 2500 || typeof s.ter !== 'string') return null;
    s.b = s.b.filter(b => b && typeof b === 'object' && B[b.t] && Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.id));
    for (const b of s.b) { if (!Array.isArray(b.inside)) b.inside = []; }
    s.people = s.people.filter(p => p && typeof p === 'object' && Number.isFinite(p.id) && typeof p.first === 'string' && p.look && typeof p.look === 'object');
    for (const p of s.people) { p.first = clip(p.first, 24); p.last = clip(p.last, 24); if (!Array.isArray(p.traits)) p.traits = []; if (!Array.isArray(p.interests)) p.interests = []; if (!p.needs || typeof p.needs !== 'object') p.needs = {}; if (!p.stats || typeof p.stats !== 'object') p.stats = {}; if (!p.rel || typeof p.rel !== 'object') p.rel = {}; p.mem = []; p.why = []; p.knows = {}; p.visits = {}; p.path = null; }
    for (const k of ['queue', 'post', 'letters', 'wishes', 'rumors', 'goals', 'mainsLeft']) s[k] = [];
    s.flags = Object.assign(keepFlags(s.flags && typeof s.flags === 'object' ? s.flags : {}), { free: 1 });
    s.story = { i: 0, done: {}, intro: {} }; s.player = null; s.speed = 1; delete s.partner; delete s.partnerTrip;
    return { n: clip(o.n, 16) || tx('mayor'), t: clip(o.t, 24) || 'Fogwick', sid: typeof o.sid === 'string' && /^[a-z0-9]{10}$/.test(o.sid) ? o.sid : '', s };
  }

  // ---------- Freunde ----------
  const friends = () => { const f = lsGet(K_FR, []); return Array.isArray(f) ? f.filter(x => x && typeof x === 'object') : []; };
  function addFriend(o) {
    const f = friends(); let x = f.find(y => (o.sid && y.sid === o.sid) || (!o.sid && !y.sid && y.n === o.n));
    if (!x) { x = { sid: o.sid || '', n: o.n, t: o.t }; f.unshift(x); }
    x.n = clip(o.n, 16); x.t = clip(o.t, 24); x.d = Date.now(); if (o.code) x.code = o.code;
    f.sort((a, b) => (b.d || 0) - (a.d || 0)); lsSet(K_FR, f.slice(0, 40));
  }
  function delFriend(i) { const f = friends(); f.splice(i, 1); lsSet(K_FR, f); }

  // ---------- Aussehen (Holz & Papier wie die anderen Karten) ----------
  function css() {
    if (document.getElementById('nx-css')) return; const st = document.createElement('style'); st.id = 'nx-css';
    st.textContent = '.nx-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(94vw,470px);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column;z-index:76;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,4,.45);padding:10px 12px;color:var(--ink,#3a2410);box-sizing:border-box;font-family:inherit}'
      + '.nx-card.top{top:calc(env(safe-area-inset-top) + 8px);transform:translateX(-50%)}'
      + '.nx-card h3{margin:0 0 6px;padding-right:44px;font-size:22px;font-weight:400;line-height:1.1;color:var(--brass-hi,#7a4a10);flex:none}'
      + '.nx-card .nx-x{position:absolute;right:8px;top:8px;width:40px;min-height:36px;padding:0;font-size:20px;line-height:1}'
      + '.nx-card .nx-l{overflow-y:auto;overflow-x:hidden;flex:1 1 auto;min-height:0;padding-right:2px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
      + '.nx-card h4{margin:8px 0 4px;font-size:15px;font-weight:400;color:var(--wood,#8a5228);border-bottom:2px dashed rgba(138,82,40,.35);padding-bottom:2px}'
      + '.nx-card p{margin:2px 0 6px;font-size:14px;line-height:1.25}.nx-card .nx-s{font-size:12px;opacity:.8}'
      + '.nx-card button{min-height:42px;font-family:inherit;font-size:15px;line-height:1.1;padding:4px 8px;white-space:normal;overflow-wrap:anywhere}'
      + '.nx-card .nx-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;flex:none}'
      + '.nx-card .nx-c{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.nx-card .nx-c button.on{outline:3px solid var(--wood,#8a5228);outline-offset:-3px;background:#7a5a1c;color:#fff6dc}'
      + '.nx-card .nx-r{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:6px;margin-top:8px;flex:none}.nx-card .nx-r button{min-width:96px}'
      + '.nx-card textarea{display:block;width:100%;box-sizing:border-box;height:76px;resize:none;font:13px/1.25 ui-monospace,monospace;padding:6px 8px;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#fffaf0;color:#3a2410;word-break:break-all;user-select:text;-webkit-user-select:text}'
      + '.nx-card .nx-msg{min-height:18px;font-size:14px;color:var(--red,#b0301c);margin-top:4px}.nx-card .nx-ok{color:#2f6a2a}'
      + '.nx-fr{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(138,82,40,.25)}.nx-fr div{flex:1 1 auto;min-width:0}.nx-fr b{display:block;font-weight:400;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nx-fr small{display:block;font-size:12px;opacity:.8}'
      + '.nx-fr button{flex:none;min-width:84px}.nx-fr button.ghost{min-width:64px}.nx-card .nx-l>h4:first-child{margin-top:10px}.nx-card .nx-all{display:block;width:100%;margin:6px 0 0}'   /* KLEIN */
      + '#nx-ban{position:fixed;z-index:70;left:calc(env(safe-area-inset-left) + 108px);right:calc(env(safe-area-inset-right) + 8px);bottom:calc(env(safe-area-inset-bottom) + 8px);max-width:520px;margin-left:auto;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:3px solid var(--wood,#8a5228);border-radius:12px;box-shadow:0 0 0 2px var(--woodD,#5a3010),0 4px 0 2px rgba(45,22,6,.4);padding:6px 8px;color:var(--ink,#3a2410);display:flex;flex-direction:column;gap:5px;box-sizing:border-box}'
      + '#nx-ban b{font-weight:400;font-size:15px;line-height:1.15;text-align:center;overflow-wrap:anywhere}#nx-ban div{display:flex;gap:6px}#nx-ban button{flex:1 1 0;min-height:42px;font-family:inherit;font-size:15px;padding:2px 6px}'
      + '#nx-tag{position:fixed;z-index:72;pointer-events:none;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:3px solid var(--wood,#8a5228);border-radius:9px;padding:4px 10px;color:var(--ink,#3a2410);font-size:15px;line-height:1.15;max-width:70vw;text-align:center;box-shadow:0 3px 0 rgba(45,22,6,.4);transition:opacity .3s}#nx-tag small{display:block;font-size:12px;opacity:.8}'
      + '#nx-veil{position:fixed;inset:0;z-index:80;background:#0b1414;display:flex;align-items:center;justify-content:center;color:#ffe9b0;font-size:20px;text-align:center;padding:20px}'
      + 'body.nx-visit #dock,body.nx-visit #goal,body.nx-visit #heroes,body.nx-visit #bounty,body.nx-visit #place,body.nx-visit #klern,body.nx-visit #sheet{display:none!important}'
      + '@media (max-height:500px){.nx-card{width:min(96vw,640px)}.nx-card .nx-g{grid-template-columns:repeat(4,minmax(0,1fr))}.nx-card .nx-c{grid-template-columns:repeat(3,minmax(0,1fr))}.nx-card h3{font-size:19px;margin-bottom:3px}.nx-card textarea{height:54px}#nx-ban{flex-direction:row;align-items:center;max-width:600px}#nx-ban b{flex:1 1 auto;text-align:left}#nx-ban div{flex:none}#nx-ban button{min-width:96px}}'
      + '.nx-fr .nx-of{white-space:normal}.nx-sum{font-size:14px;margin:6px 0 0;color:#2f6a2a}';
    document.head.appendChild(st);
  }
  function close() { const c = document.getElementById('nx-card'); if (c) c.remove(); }
  function fitKb(c) {   // Tastatur auf dem Handy: Karte oben im sichtbaren Bereich halten
    const vv = window.visualViewport; if (!vv) return; const f = () => { if (!c.isConnected) { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); return; } if (c.classList.contains('top')) { c.style.top = Math.round(vv.offsetTop + 8) + 'px'; c.style.maxHeight = Math.round(vv.height - 16) + 'px'; } };
    vv.addEventListener('resize', f); vv.addEventListener('scroll', f); f();
  }
  function card(html, top) {
    css(); close(); try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ }
    const c = document.createElement('div'); c.id = 'nx-card'; c.className = 'nx-card' + (top ? ' top' : ''); c.innerHTML = html + '<button class="ghost nx-x" id="nx-x" aria-label="' + esc(tx('close')) + '">×</button>'; document.body.appendChild(c);
    for (const ev of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'keyup']) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    c.querySelector('#nx-x').onclick = () => (VISIT ? close() : home());
    if (top) fitKb(c); return c;
  }
  const $ = (c, s) => c.querySelector(s);
  async function copy(text, msgEl) {
    let ok = false; try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) { ok = false; }
    if (!ok) { try { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) { ok = false; } }
    if (msgEl) { msgEl.textContent = ok ? tx('copied') : tx('copyFail'); msgEl.classList.toggle('nx-ok', ok); } return ok;
  }
  const backMenu = () => { close(); try { window.ui && ui.menu && ui.menu(); } catch (e) { /* egal */ } };

  // ---------- Fenster „Nachbarn“ ----------
  function home() {
    if (VISIT) return; const f = friends(), outAll = (lsGet(K_OUT, []) || []).filter(x => x && x.code).reverse(), out = home.all ? outAll : outAll.slice(0, 3);   // KLEIN
    const rows = f.length ? f.map((x, i) => '<div class="nx-fr"><div><b>' + esc(x.n) + ' · ' + esc(x.t) + '</b><small>' + esc(x.code ? tx('seen', { d: dstr(x.d) }) : tx('noCode')) + '</small></div>'
      + (x.code ? '<button class="pri" data-go="' + i + '">' + esc(tx('go')) + '</button>' : '') + '<button class="ghost" data-del="' + i + '">' + esc(tx('del')) + '</button></div>').join('') : '<p class="nx-s">' + esc(tx('none')) + '</p>';
    // KLEIN: „Verschickte Postkarten“ steht oben in der Liste (vor den Nachbarn), jede Karte mit „Link kopieren“ und „Zeigen“
    const sent = '<h4>' + esc(tx('sent')) + '</h4>' + (out.length ? out.map((x, i) => '<div class="nx-fr nx-sc"><div><b>' + esc(x.to) + '</b><small>' + esc(dstr(x.d)) + ' · ' + esc(tx('g_' + x.gift)) + (x.g ? ' · ' + esc(tx(x.paid ? 'sentPaid' : 'sentOpen')) : '') + '</small></div><button class="pri" data-cpk="' + i + '">' + esc(tx('copy')) + '</button><button class="ghost" data-re="' + i + '">' + esc(tx('resend')) + '</button></div>').join('')
      + (outAll.length > out.length ? '<button class="ghost nx-all" id="nx-all">' + esc(tx('sentMore', { n: outAll.length })) + '</button>' : '') : '<p class="nx-s">' + esc(tx('sentNone')) + '</p>');
    const c = card('<h3>' + esc(tx('title')) + '</h3><p>' + esc((h => window.pName ? window.pName(h) : h.split(' {name}').join(''))(tx('hello', { name: ((window.player && player()) || {}).name ? myName() : '{name}' })))   /* K3-P1: ohne Namen keine Ersatz-Anrede */ + '' + '</p><div class="nx-g"><button class="pri" id="nx-sh">' + esc(tx('share')) + '</button><button id="nx-vi">' + esc(tx('visit')) + '</button><button id="nx-re">' + esc(tx('redeem')) + '</button><button id="nx-pt">' + esc(tx('pBtn')) + '</button>' + (window.FWFR && FWFR.knopf ? FWFR.knopf() : '')   /* 40-FREUNDE */ + (window.NACHBAR && NACHBAR.unlocked(G.S) ? '<button id="nx-nb" style="grid-column:1/-1">' + esc(tx('nbBtn')) + '</button>' : '') + '</div>'   /* NACHBAR */
      + '<div class="nx-l">' + sent + '<h4>' + esc(tx('friends')) + '</h4>' + rows + '</div><div class="nx-r"><button class="ghost" id="nx-bk">' + esc(tx('back')) + '</button></div>');   // KLEIN
    $(c, '#nx-sh').onclick = shareDlg; $(c, '#nx-vi').onclick = () => visitDlg(); $(c, '#nx-re').onclick = () => redeemDlg(); $(c, '#nx-pt').onclick = partnerDlg; { const nb = c.querySelector('#nx-nb'); if (nb) nb.onclick = () => { close(); window.NACHBAR && NACHBAR.open(); }; }   /* NACHBAR */ { const fr = c.querySelector('#nx-fre'); if (fr) fr.onclick = () => FWFR.dlg(); }   /* 40-FREUNDE */
    $(c, '#nx-bk').onclick = backMenu; c.querySelector('#nx-x').onclick = close;
    c.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { const x = friends()[+b.dataset.go]; if (x && x.code) startVisit(x.code); }; });
    c.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => { if (!b.dataset.ask) { b.dataset.ask = 1; b.textContent = tx('delAsk'); return; } delFriend(+b.dataset.del); home(); }; });
    c.querySelectorAll('[data-re]').forEach(b => { b.onclick = () => { const x = out[+b.dataset.re]; if (x) showCode(tx('cardT', { n: x.to }), tx('cardNote', { n: x.to }), x.code, false, true); }; });   // KLEIN
    c.querySelectorAll('[data-cpk]').forEach(b => { b.onclick = async () => { const x = out[+b.dataset.cpk]; if (!x) return; const ok = await copy(cardLinkOf(x.code), null), t0 = tx('copy'); b.textContent = ok ? tx('copied') : '!'; if (!ok) showCode(tx('cardT', { n: x.to }), tx('copyFail'), x.code, false, true); else setTimeout(() => { if (b.isConnected) b.textContent = t0; }, 1600); }; });   // KLEIN
    { const al = c.querySelector('#nx-all'); if (al) al.onclick = () => { home.all = 1; home(); }; }   // KLEIN
  }
  function showCode(title, note, code, isTown, isCard) {   // KLEIN: isCard = Postkarte als Link (?karte=CODE), „Nur Code kopieren“ bleibt
    const text = isTown ? linkOf(code) : isCard ? cardLinkOf(code) : code; const asLink = isTown || isCard;
    const c = card('<h3>' + esc(title) + '</h3>' + (note ? '<p class="nx-s">' + esc(note) + '</p>' : '') + '<textarea id="nx-ta" readonly>' + esc(text) + '</textarea><p class="nx-s">' + esc(tx('len', { n: fmt(text.length) })) + '</p><div class="nx-msg" id="nx-msg"></div>'
      + '<div class="nx-r">' + (navigator.share ? '<button id="nx-sd">' + esc(tx('send')) + '</button>' : '') + (asLink ? '<button id="nx-cc">' + esc(tx('copyC')) + '</button>' : '') + '<button class="pri" id="nx-cp">' + esc(asLink ? tx('copy') : tx('copyC')) + '</button><button class="ghost" id="nx-bk">' + esc(tx('back')) + '</button></div>');
    const msg = $(c, '#nx-msg'); $(c, '#nx-cp').onclick = () => copy(text, msg); if (asLink) $(c, '#nx-cc').onclick = () => copy(code, msg);
    if (navigator.share) $(c, '#nx-sd').onclick = () => { navigator.share(isTown ? { title: 'Fogwick', text: tx('ban', { t: townOf(), n: myName() }), url: text } : isCard ? { title: 'Fogwick', text: tx('cardShare', { t: townOf(), n: VISIT ? VISIT.me.name : myName() }), url: text } : { title: 'Fogwick', text: code }).catch(() => { /* abgebrochen */ }); };
    $(c, '#nx-ta').onfocus = e => { try { e.target.select(); } catch (er) { /* egal */ } };
    $(c, '#nx-bk').onclick = () => (VISIT ? close() : home()); return c;
  }
  async function shareDlg() { try { window.G && G.save && G.save(); } catch (e) { /* egal */ } const code = await shareCode(); if (!code) return; showCode(tx('shareT'), tx('shareW'), code, true); }
  function pasteDlg(title, ph, goLabel, run) {
    const c = card('<h3>' + esc(title) + '</h3><textarea id="nx-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(ph) + '"></textarea><div class="nx-msg" id="nx-msg"></div>'
      + '<div class="nx-r">' + (navigator.clipboard && navigator.clipboard.readText ? '<button id="nx-pa">' + esc(tx('paste')) + '</button>' : '') + '<button class="ghost" id="nx-bk">' + esc(tx('back')) + '</button><button class="pri" id="nx-ok">' + esc(goLabel) + '</button></div>', true);
    const inp = $(c, '#nx-in'), msg = $(c, '#nx-msg');
    if ($(c, '#nx-pa')) $(c, '#nx-pa').onclick = async () => { try { inp.value = await navigator.clipboard.readText(); } catch (e) { /* nicht erlaubt */ } };
    $(c, '#nx-ok').onclick = async () => { msg.classList.remove('nx-ok'); const r = await run(inp.value.trim()); if (r) { msg.textContent = r.msg; msg.classList.toggle('nx-ok', !!r.ok); } };
    $(c, '#nx-bk').onclick = () => (VISIT ? close() : home()); return c;
  }
  function visitDlg(pre) { const c = pasteDlg(tx('visitT'), tx('visitP'), tx('open'), async v => startVisit(v, true)); if (pre) $(c, '#nx-in').value = pre; }

  // ---------- Besuch ----------
  const ORIG = {};
  function hideTag() { const t = document.getElementById('nx-tag'); if (t) t.remove(); }
  let lx = innerWidth / 2, ly = innerHeight / 2, tagT = 0;
  function tag(main, sub) {
    css(); hideTag(); const t = document.createElement('div'); t.id = 'nx-tag'; t.innerHTML = esc(main) + (sub ? '<small>' + esc(sub) + '</small>' : ''); document.body.appendChild(t);
    const r = t.getBoundingClientRect(), x = Math.max(6, Math.min(innerWidth - r.width - 6, lx - r.width / 2)), y = Math.max(54, Math.min(innerHeight - r.height - 100, ly - r.height - 26));
    t.style.left = Math.round(x) + 'px'; t.style.top = Math.round(y) + 'px'; clearTimeout(tagT); tagT = setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 350); }, 2600);
  }
  function tagB(b) {
    if (!b) return true; let n = ''; try { n = G.name(b.t); } catch (e) { n = b.t; }
    let sub = ''; try { if (window.VIERTEL && VIERTEL.of) { const v = VIERTEL.of(b.id); if (v && (v.n || v.name)) sub = v.n || v.name; } } catch (e) { /* egal */ }
    if (b.lv > 1) sub = (sub ? sub + ' · ' : '') + (L() === 'en' ? 'Level ' : 'Stufe ') + b.lv; tag(n, sub); return true;
  }
  function tagP(p) { const q = p && (p.first ? p : (SIM.personById && SIM.personById(p.id))); if (!q) return true; tag((q.first || '') + ' ' + (q.last || ''), Number.isFinite(q.age) ? tx('tagAge', { a: Math.floor(q.age) }) : ''); return true; }
  function patch(obj, k, fn) { if (!obj || typeof obj[k] !== 'function') return; (ORIG[k + (obj === window.ui ? '@ui' : '')] = obj[k]); obj[k] = fn; }
  function lockUi() {
    document.body.classList.add('nx-visit');
    const ST = window.STORY, U = window.ui, nop = () => true;
    if (ST) { patch(ST, 'tapBuilding', tagB); patch(ST, 'openFile', tagP); patch(ST, 'tapWilma', nop); patch(ST, 'tapApplicant', nop); patch(ST, 'readPost', nop); }
    if (U) { patch(U, 'dialog', () => Promise.resolve(null)); patch(U, 'binfo', tagB);   // Dialoge der fremden Stadt schließen sich sofort (ohne Auswahl) – die Zeit läuft weiter
 patch(U, 'file', tagP); for (const k of ['arrivals', 'expand', 'build', 'goals', 'post', 'money', 'finance', 'taxes', 'policy', 'queue', 'nameCard', 'info']) patch(U, k, nop); }
    if (window.GEBIET) patch(GEBIET, 'offer', nop);
    if (window.BESONDER) patch(BESONDER, 'tap', id => { const x = (BESONDER.LIST || []).find(y => y.id === id); if (x) tag(x.name || id, ''); return true; });
    if (window.FUND) patch(FUND, 'tapAt', () => false);
    try { if (window.LERN) LERN.off = true; } catch (e) { /* egal */ }
    try { if (window.REGIE) REGIE.enabled = false; } catch (e) { /* egal */ }
    const cv = document.getElementById('game'); if (cv) cv.addEventListener('pointerdown', e => { lx = e.clientX; ly = e.clientY; }, true);
  }
  function veil(on, text) { css(); let v = document.getElementById('nx-veil'); if (!on) { if (v) v.remove(); return; } if (!v) { v = document.createElement('div'); v.id = 'nx-veil'; document.body.appendChild(v); } v.textContent = text; }
  function banner() {
    css(); let b = document.getElementById('nx-ban'); if (b) b.remove(); b = document.createElement('div'); b.id = 'nx-ban';
    b.innerHTML = '<b>' + esc(tx('ban', { t: VISIT.t, n: VISIT.n })) + '</b><div>' + (VISIT.fr40 ? '' : '<button id="nx-pk">' + esc(tx('card')) + '</button>') /* 40-FREUNDE: Postkarten an Freunde kommen mit dem Server */ + '<button class="pri" id="nx-hm">' + esc(tx('home')) + '</button></div>';
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) b.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    document.body.appendChild(b); $(b, '#nx-hm').onclick = goHome; if (!VISIT.fr40) $(b, '#nx-pk').onclick = cardDlg;
  }
  // Besuch beginnen: code = Link oder Stadt-Code. fromDlg → Fehler im Fenster zeigen
  let starting = false;
  async function startVisit(code, fromDlg) {
    if (VISIT || starting) return null; starting = true;
    try {
      const FR40 = code && code.frei40 ? code : null, r = FR40 ? { obj: FR40.obj } : await unpack('F1', code);   /* 40-FREUNDE: Schau-Stadt vom Server, in freunde-spiel.js schon geprüft */ if (r.err) return { msg: tx(r.err === 'old' ? 'old' : 'bad') };
      const T = cleanTown(r.obj); if (!T) return { msg: tx('bad') }; if (FR40) T.s.flags = Object.assign({}, FR40.flags, T.s.flags);   /* 40-FREUNDE: erledigte Umbauten */
      if (T.sid && T.sid === mySid()) return { msg: tx('self') };
      const m = String(code).match(/F1[zj]\.[0-9a-z]+\.[A-Za-z0-9_-]+/), pure = FR40 ? '' : m ? m[0] : code;
      // eigener Spielstand: vorher sichern, Kasse/Name merken – ab hier wird nichts mehr geschrieben
      try { G.save(true); /* 32-SPEICHER: sofort */ } catch (e) { /* egal */ }
      const me = { gold: Math.max(0, Math.floor((G.S && G.S.gold) || 0)), name: myName(), sid: mySid() };
      if (!FR40) addFriend({ sid: T.sid, n: T.n, t: T.t, code: pure }); try { if (!FR40) refreshPartner(T, r.obj.d); } catch (e) { /* egal */ }
      VISIT = { n: T.n, t: T.t, sid: T.sid, code: pure, me, s: T.s, fr40: !!FR40 };
      close(); veil(true, tx('loading', { t: T.t }));
      lockUi();
      try { G.dialogOpen = false; } catch (e) { /* egal */ }
      try { G.boot(T.s, false); } catch (e) { console.warn('besuch', e); veil(true, tx('err')); setTimeout(goHome, 1500); return { msg: tx('err') }; }
      try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ }
      setTimeout(() => veil(false), 350); banner(); return null;
    } finally { starting = false; }
  }
  function goHome() {
    if (VISIT && VISIT.heim && VISIT.heim()) return;   /* 40-FREUNDE: zurück ins Hauptmenü */
    try { sessionStorage.setItem('fogwick_besuch_seen', VISIT ? VISIT.code.slice(-24) : '1'); } catch (e) { /* egal */ }
    const strip = w => { try { const u = new URL(w.location.href); u.searchParams.delete('besuch'); if (/besuch=/.test(u.hash)) u.hash = ''; w.history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* egal */ } };
    try { if (window.parent && window.parent !== window) strip(window.parent); } catch (e) { /* fremde Seite */ }
    strip(window); veil(true, '…'); location.reload();
  }

  // ---------- Postkarte schreiben (während des Besuchs) ----------
  const dayRec = () => { const d = lsGet(K_DAY, null), t = today(); return d && d.t === t ? d : { t, inN: 0, inG: 0, outN: 0, outTo: [] }; };
  const pendingOut = () => (lsGet(K_OUT, []) || []).filter(x => x && !x.paid).reduce((s, x) => s + (x.g || 0), 0);
  function cardDlg() {
    if (!VISIT) return; if (!VISIT.sid) { toast(tx('cardNoSid')); return; }
    const D = dayRec(), kasse = Math.max(0, VISIT.me.gold - pendingOut());
    let gi = 0, gr = 0;
    const lim = D.outN >= LIM.cardsOut ? tx('cardLim', { n: D.outN }) : (D.outTo || []).includes(VISIT.sid) ? tx('cardOne', { n: VISIT.n }) : '';
    const c = card('<h3>' + esc(tx('cardT', { n: VISIT.n })) + '</h3><div class="nx-l"><h4>' + esc(tx('cardG')) + '</h4><div class="nx-c" id="nx-gr">'
      + Array.from({ length: GREET }, (_, i) => '<button data-gr="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + esc(tx('gr' + i, { t: VISIT.t })) + '</button>').join('') + '</div>'
      + '<h4>' + esc(tx('cardX')) + ' <span class="nx-s">' + esc(tx('cardKasse', { g: fmt(kasse) })) + '</span></h4><div class="nx-c" id="nx-gi">'
      + GIFTS.map((g, i) => '<button data-gi="' + i + '"' + (i === 0 ? ' class="on"' : '') + (g.g > kasse ? ' disabled' : '') + '>' + esc(tx('g_' + g.id)) + '</button>').join('') + '</div></div>'
      + '<div class="nx-msg" id="nx-msg">' + esc(lim) + '</div><div class="nx-r"><button class="ghost" id="nx-bk">' + esc(tx('back')) + '</button><button class="pri" id="nx-ok"' + (lim ? ' disabled' : '') + '>' + esc(tx('cardGo')) + '</button></div>');
    const sel = (box, attr, set) => box.querySelectorAll('[' + attr + ']').forEach(b => { b.onclick = () => { box.querySelectorAll('[' + attr + ']').forEach(x => x.classList.remove('on')); b.classList.add('on'); set(+b.getAttribute(attr)); }; });
    sel($(c, '#nx-gr'), 'data-gr', v => { gr = v; }); sel($(c, '#nx-gi'), 'data-gi', v => { gi = v; });
    $(c, '#nx-bk').onclick = close;
    { const last = lim ? (lsGet(K_OUT, []) || []).filter(x => x && x.code && (x.sid === VISIT.sid || (!x.sid && x.to === VISIT.n))).pop() : null;   // KLEIN: schon geschrieben → die Karte (Link) nochmal zeigen
      if (last) { const ok = $(c, '#nx-ok'); ok.disabled = false; ok.textContent = tx('cardAgain'); ok.onclick = () => showCode(tx('cardT', { n: VISIT.n }), tx('cardNote', { n: VISIT.n }), last.code, false, true); return; } }
    $(c, '#nx-ok').onclick = async () => {
      const D2 = dayRec(), G0 = GIFTS[gi]; if (D2.outN >= LIM.cardsOut || (D2.outTo || []).includes(VISIT.sid)) return; if (G0.g > Math.max(0, VISIT.me.gold - pendingOut())) return;
      const o = { v: 1, id: rnd36(12), from: { n: VISIT.me.name, t: townOf(), sid: VISIT.me.sid }, to: VISIT.sid, gr, gift: G0.id, d: Date.now() };
      const code = await pack('K1', o);
      D2.outN++; D2.outTo = (D2.outTo || []).concat(VISIT.sid); lsSet(K_DAY, D2);
      const out = lsGet(K_OUT, []) || []; out.push({ id: o.id, to: VISIT.n, sid: VISIT.sid /* KLEIN */, gift: G0.id, g: G0.g, d: o.d, code, paid: 0 }); lsSet(K_OUT, out.slice(-30));
      showCode(tx('cardT', { n: VISIT.n }), tx('cardLink', { n: VISIT.n }), code, false, true);   // KLEIN
    };
  }

  // ---------- Postkarte einlösen (zu Hause) ----------
  function redeemDlg(pre) { const c = pasteDlg(tx('redeemT'), tx('redeemP'), tx('redeemGo'), async v => redeem(v)); if (pre) $(c, '#nx-in').value = pre; }
  async function redeem(code, quiet) {   // KLEIN: quiet = über den Link ?karte= (kein Nachbarn-Fenster danach, nur Meldung + Brief im Postfach)
    if (VISIT) return { msg: tx('r_visit') };
    const r = await unpack('K1', code); if (r.err) return { msg: tx(r.err === 'old' ? 'old' : 'r_bad') };
    const o = r.obj, G0 = GIFTS.find(g => g.id === o.gift);
    if (o.v !== 1 || typeof o.id !== 'string' || !/^[a-z0-9]{12}$/.test(o.id) || !o.from || typeof o.from !== 'object' || !G0 || !Number.isInteger(o.gr) || o.gr < 0 || o.gr >= GREET || !Number.isFinite(o.d)) return { msg: tx('r_bad') };
    if (o.to !== mySid()) return { msg: tx('r_other') };
    const used = lsGet(K_USED, []) || []; if (used.includes(o.id)) return { msg: tx('r_used') };
    if (o.d < Date.now() - LIM.ageDays * 864e5 || o.d > Date.now() + 864e5) return { msg: tx('r_old') };
    const D = dayRec(), gold = Math.min(LIM.maxGift, G0.gold || 0);
    if (D.inN >= LIM.cardsIn) return { msg: tx('r_lim', { n: LIM.cardsIn }) };
    if (gold && D.inG + gold > LIM.goldIn) return { msg: tx('r_limG') };
    const S = G.S; if (!S) return { msg: tx('r_bad') };
    const n = clip(o.from.n, 16) || tx('mayor'), t = clip(o.from.t, 24) || 'Fogwick';
    // erst als eingelöst merken, dann gutschreiben (doppeltes Tippen zählt nur einmal)
    used.push(o.id); lsSet(K_USED, used.slice(-500)); D.inN++; D.inG += gold; lsSet(K_DAY, D);
    const lines = [tx('p_from', { n, t }) + ' „' + tx('gr' + o.gr, { t }) + '“'];
    if (gold) { S.gold += gold; lines.push(tx('p_gold', { g: fmt(gold) })); }
    if (G0.id === 'blumen') { try { G.debug.fame(4, 'nachbar'); } catch (e) { S.ansehen = (S.ansehen || 0) + 4; } for (const p of S.people || []) if (Number.isFinite(p.mood)) p.mood = Math.min(10, p.mood + 0.5); lines.push(tx('p_blumen')); }
    try { G.post.add({ kind: 'info', who: n, title: tx('p_title', { t }), lines }); } catch (e) { /* egal */ }
    if (typeof o.from.sid === 'string' && /^[a-z0-9]{10}$/.test(o.from.sid)) addFriend({ sid: o.from.sid, n, t });
    try { window.SND && SND.play && SND.play(gold ? 'geld' : 'brief'); } catch (e) { /* egal */ }
    try { G.save(); window.ui && ui.update && ui.update(); } catch (e) { /* egal */ }
    toast(tx('r_ok', { n })); if (!quiet) setTimeout(home, 50); return { ok: 1, msg: tx('r_ok', { n }) };
  }

  // ---------- Zu Hause: verschickte Geschenke abbuchen ----------
  function payOut() {
    if (VISIT || !window.G || !G.S) return; const out = lsGet(K_OUT, []) || []; let ch = false;
    for (const x of out) { if (!x || x.paid) continue; const g = Math.max(0, Math.min(LIM.maxGift, x.g | 0)); if (g) G.S.gold = Math.max(0, G.S.gold - g); x.paid = 1; ch = true; setTimeout(() => toast(g ? tx('out', { n: x.to, g: fmt(g) }) : tx('outB', { n: x.to })), 1800); }
    if (ch) { lsSet(K_OUT, out); try { G.save(); window.ui && ui.update && ui.update(); } catch (e) { /* egal */ } }
  }

  // ---------- Partnerstädte (ohne Server: aus dem gespeicherten Stadt-Code) ----------
  // Spielstand: S.partner = [{ sid, n, t, d (Datum des Codes), pop, has: [Gebäudetypen] }], S.partnerTrip = { day, k, t } (heutiger Ausflug)
  const P_MAX = 5, P_STALE = 14, P_FACT = [1, 1, 0.6, 0.4, 0.3], P_CAP = 140;
  const BD = () => (window.G && G.BDEF) || {};
  const pList = () => { const S = window.G && G.S; if (!S || VISIT) return []; if (!Array.isArray(S.partner)) S.partner = []; return S.partner; };
  const venue = k => { const d = BD()[k]; return d && d.tags && d.tags.length && !d.cap && !d.decor && !d.paint && !d.flat; };
  const typesOf = bs => [...new Set((bs || []).filter(b => b && !b.closed && b.betrieb !== 'leer' && venue(b.t)).map(b => b.t))];
  const ownTypes = () => typesOf(G.S.b);
  function summary(T, d) { return { sid: T.sid, n: T.n, t: T.t, d: Number.isFinite(d) ? d : Date.now(), pop: T.s.people.length, has: typesOf(T.s.b).slice(0, 60) }; }
  function refreshPartner(T, d) { const L0 = pList(), i = L0.findIndex(x => x.sid && x.sid === T.sid); if (i >= 0) { L0[i] = Object.assign(summary(T, d), { since: L0[i].since }); try { window.NACHBAR && NACHBAR.link(G.S, null, summary(T, d)); } catch (e) { /* NACHBAR */ } } }
  const ageDays = x => Math.max(0, Math.floor((Date.now() - (x.d || 0)) / 864e5));
  const nm = k => { try { return G.name(k); } catch (e) { return k; } };
  function pCalc() {   // Ertrag je Partner (immer ≥ 0): Größe der kleineren Stadt + Angebote beider Seiten, gedeckelt, ab Partner 3 abnehmend, alter Code halbiert
    const own = ownTypes(), pop = G.S.people.length;
    const rows = pList().map(x => { const offer = (x.has || []).filter(k => BD()[k] && !own.includes(k)), gets = own.filter(k => !(x.has || []).includes(k)), small = Math.min(pop, x.pop || 0);
      const raw = Math.min(P_CAP, 1.2 * small + 8 * Math.min(6, gets.length) + 4 * Math.min(6, offer.length)); return { x, offer, gets, raw, stale: ageDays(x) > P_STALE }; });
    rows.slice().sort((a, b) => b.raw - a.raw).forEach((r, i) => { r.g = Math.max(0, Math.round(r.raw * (P_FACT[i] || 0.3) * (r.stale ? 0.5 : 1))); });
    return rows;
  }
  function partnerDlg() {
    if (VISIT) return; const rows = pCalc(), fr = friends().filter(f => f.code && f.sid && !pList().some(x => x.sid === f.sid)), full = pList().length >= P_MAX;
    const list = rows.length ? rows.map((r, i) => '<div class="nx-fr"><div><b>' + esc(r.x.n) + ' · ' + esc(r.x.t) + '</b><small class="nx-of">' + esc(r.offer.length ? tx('pOffer', { l: r.offer.slice(0, 4).map(nm).join(', ') }) : tx('pOfferNone')) + '</small>'
      + (r.gets.length ? '<small class="nx-of">' + esc(tx('pGets', { l: r.gets.slice(0, 4).map(nm).join(', ') })) + '</small>' : '') + '<small>' + esc(tx('pDay', { g: fmt(r.g) })) + '</small>' + (r.stale ? '<small style="color:#b0301c">' + esc(tx('pOld', { d: ageDays(r.x) })) + '</small>' : '') + '</div><button class="ghost" data-cut="' + i + '">' + esc(tx('pCut')) + '</button></div>').join('')
      : '<p class="nx-s">' + esc(tx('pNone')) + '</p>';
    const sum = rows.reduce((a, r) => a + r.g, 0);
    const free = fr.length ? '<h4>' + esc(tx('pFree')) + '</h4>' + fr.map((f, i) => '<div class="nx-fr"><div><b>' + esc(f.n) + ' · ' + esc(f.t) + '</b><small>' + esc(tx('seen', { d: dstr(f.d) })) + '</small></div><button class="pri" data-con="' + i + '"' + (full ? ' disabled' : '') + '>' + esc(tx('pCon')) + '</button></div>').join('') + (full ? '<p class="nx-s">' + esc(tx('pMax', { n: P_MAX })) + '</p>' : '') : '';
    const c = card('<h3>' + esc(tx('pt')) + '</h3><p class="nx-s">' + esc(tx('pHello')) + '</p><div class="nx-l">' + list + (rows.length ? '<p class="nx-sum">' + esc(tx('pSum', { g: fmt(sum) })) + '</p>' : '') + free + '</div><div class="nx-msg" id="nx-msg"></div><div class="nx-r"><button class="ghost" id="nx-bk">' + esc(tx('back')) + '</button></div>');
    $(c, '#nx-bk').onclick = home; c.querySelector('#nx-x').onclick = close;
    c.querySelectorAll('[data-cut]').forEach(b => { b.onclick = () => { if (!b.dataset.ask) { b.dataset.ask = 1; b.textContent = tx('delAsk'); return; } const r = rows[+b.dataset.cut]; G.S.partner = pList().filter(x => x !== r.x); try { window.NACHBAR && r.x.sid && NACHBAR.unlink(G.S, r.x.sid); } catch (e) { /* NACHBAR */ } try { G.save(); } catch (e) { /* egal */ } partnerDlg(); }; });
    c.querySelectorAll('[data-con]').forEach(b => { b.onclick = async () => { const f = fr[+b.dataset.con]; if (!f || pList().length >= P_MAX) return; b.disabled = true;
      const r = await unpack('F1', f.code), T = r.err ? null : cleanTown(r.obj); if (!T || !T.sid) { $(c, '#nx-msg').textContent = tx('bad'); b.disabled = false; return; }
      pList().push(Object.assign(summary(T, r.obj.d), { since: Date.now() })); try { window.NACHBAR && NACHBAR.link(G.S, null, summary(T, r.obj.d)); } catch (e) { /* NACHBAR */ } try { G.save(); } catch (e) { /* egal */ } toast(tx('pDone', { t: T.t, n: T.n })); partnerDlg(); }; });
  }
  // Tagesertrag (beim Tageswechsel) – nur zu Hause
  function pDay() {
    if (VISIT || !G.S || !pList().length) return; let g = pCalc().reduce((a, r) => a + r.g, 0); if (!g) return; if (window.NACHBAR) { g = NACHBAR.spend(G.S, g); if (!g) return; }   /* NACHBAR: gemeinsamer Deckel */
    const S = G.S; S.gold += g; try { const Ld = S.ledger; for (const k of ['today', 'month']) if (Ld && Ld[k]) Ld[k].s_l_partner = (Ld[k].s_l_partner || 0) + g; } catch (e) { /* egal */ }
    setTimeout(() => { try { window.ui && ui.toast && ui.toast(tx('pInc', { g: fmt(g) }), true); } catch (e) { /* egal */ } }, 2500);
  }
  // Ausflügler: morgens fahren Leute mit Interesse am fehlenden Angebot mit dem Bus los (PEOPLE.go → Bushaltestelle, „bus“ = weg), später kommen sie von selbst zurück
  function pTrips() {
    if (VISIT || !window.G || !G.S || !window.PEOPLE || !window.SIM || !SIM.busStop) return; const S = G.S, L0 = pList(); if (!L0.length) return;
    const h = S.time * 24, T0 = S.partnerTrip || {};
    if (T0.day === S.day) { if (T0.k && !T0.back && h >= 17) { T0.back = 1; toast(tx('pBack', { t: T0.t })); } return; }
    if (h < 8.5 || h > 10.5) return; const bs = SIM.busStop(); S.partnerTrip = { day: S.day, k: 0 }; if (!bs) return;
    const used = new Set(); let total = 0, msg = null;
    for (const r of pCalc()) {
      if (!r.offer.length || total >= 8) continue; const tags = new Set(); for (const k of r.offer) for (const tg of BD()[k].tags) tags.add(tg);
      const cand = S.people.filter(p => !used.has(p.id) && p.age >= 6 && p.st !== 'away' && p.act && !['arbeit', 'schule', 'schlaf', 'bus', 'fest'].includes(p.act.type) && !p.verletzt && (p.interests || []).some(tg => tags.has(tg)) && !(S.flags && S.flags.rosiWait && p.first === 'Rosie'));
      const k = Math.min(3, Math.max(1, Math.round(r.g / 40)), cand.length); if (!k) continue; const stale = r.stale ? 0.5 : 1;
      for (const p of cand.slice(0, k)) { try { PEOPLE.go(p, bs, { type: 'bus', dur: 36, aussen: 1 }); used.add(p.id); total++; const hit = (p.interests || []).filter(tg => tags.has(tg)).length; p.mood = Math.min(10, (p.mood || 0) + (0.4 + 0.2 * Math.min(4, hit)) * stale); } catch (e) { /* egal */ } }
      if (!msg) msg = { k, t: r.x.t, n: r.x.n, l: r.offer.slice(0, 2).map(nm).join(', ') };
    }
    if (total && msg) { S.partnerTrip = { day: S.day, k: total, t: msg.t }; toast(tx('pTrip', { k: total, t: msg.t, n: msg.n, l: msg.l })); }
  }
  function pInit() {
    if (!window.G || !G.started || !G.S) return setTimeout(pInit, 300); if (VISIT) return;
    if (!Array.isArray(G.S.partner)) G.S.partner = [];   // Spielstand-Feld still anlegen (alte Stände)
    try { if (window.I18N) { I18N.de.s_l_partner = TX.de.pLedger; I18N.en.s_l_partner = TX.en.pLedger; } } catch (e) { /* egal */ }
    try { G.on('event', e => { if (e && e.type === 'day') pDay(); }); } catch (e) { /* egal */ }
    setInterval(() => { try { pTrips(); } catch (e) { /* egal */ } }, 1500);
  }

  // ---------- Haken im Spielmenü ----------
  function menuHook() {
    if (VISIT) return; const snd = document.getElementById('snd'); if (!snd || document.getElementById('kbes')) return;
    const b = document.createElement('button'); b.id = 'kbes'; b.className = 'ghost'; b.textContent = tx('btn'); b.onclick = home;
    const row = snd.parentElement; if (row) row.insertBefore(b, row.firstChild); else snd.insertAdjacentElement('beforebegin', b);
  }
  function wrap() {
    const u = window.ui; if (!u || typeof u.menu !== 'function') return false; if (u.menu._bes) return true;
    const om = u.menu; u.menu = function () { if (VISIT) return; close(); const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; }; u.menu._bes = 1; return true;
  }
  if (!wrap()) { let n = 0; const iv = setInterval(() => { if (wrap() || ++n > 40) clearInterval(iv); }, 250); }

  // ---------- Start: Link ?besuch=CODE (auch wenn das Spiel im Menü-Rahmen läuft) ----------
  function linkCode() {
    const find = w => { try { const q = new URLSearchParams(w.location.search), h = new URLSearchParams(String(w.location.hash || '').replace(/^#/, '')); return q.get('besuch') || h.get('besuch') || ''; } catch (e) { return ''; } };
    let c = find(window); if (!c) { try { if (window.parent && window.parent !== window) c = find(window.parent); } catch (e) { c = ''; } }
    if (!c) return ''; let seen = ''; try { seen = sessionStorage.getItem('fogwick_besuch_seen') || ''; } catch (e) { /* egal */ }
    return seen && c.slice(-24) === seen ? '' : c;
  }
  // KLEIN: Link ?karte=CODE – Spiel öffnet sich, die Postkarte wird zu Hause eingelöst (einmal; der Link-Teil wird danach aus der Adresse genommen)
  function linkCard() {
    const find = w => { try { const q = new URLSearchParams(w.location.search), h = new URLSearchParams(String(w.location.hash || '').replace(/^#/, '')); return q.get('karte') || h.get('karte') || ''; } catch (e) { return ''; } };
    let c = find(window); if (!c) { try { if (window.parent && window.parent !== window) c = find(window.parent); } catch (e) { c = ''; } }
    if (!c || !/^K1[zj]\./.test(c)) return ''; let seen = ''; try { seen = sessionStorage.getItem('fogwick_karte_seen') || ''; } catch (e) { /* egal */ }
    return seen && c.slice(-24) === seen ? '' : c;
  }
  function stripCard() { const strip = w => { try { const u = new URL(w.location.href); if (!u.searchParams.has('karte') && !/karte=/.test(u.hash)) return; u.searchParams.delete('karte'); if (/karte=/.test(u.hash)) u.hash = ''; w.history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { /* egal */ } };
    strip(window); try { if (window.parent && window.parent !== window) strip(window.parent); } catch (e) { /* egal */ } }
  function cardInit() {
    const k = linkCard(); if (!k) return; let n = 0;
    const go = () => { if (!(window.G && G.started && G.S) || VISIT) { if (++n < 3000) setTimeout(go, 300); return; }   // erst wenn das Spiel läuft (auch nach „Weiterspielen“ im Menü) und man zu Hause ist
      try { sessionStorage.setItem('fogwick_karte_seen', k.slice(-24)); } catch (e) { /* egal */ } stripCard();
      redeem(k, true).then(r => { if (r && r.msg && !r.ok) toast(r.msg); }).catch(() => { /* egal */ }); };
    setTimeout(go, 1500);
  }
  function init() {
    cardInit();   // KLEIN
    const c = linkCode();
    if (c) { const go = () => { if (!(window.G && G.started && G.S)) return setTimeout(go, 200); startVisit(c).then(r => { if (r && r.msg) { toast(r.msg); try { sessionStorage.setItem('fogwick_besuch_seen', c.slice(-24)); } catch (e) { /* egal */ } payOut(); } }); }; go(); return; }
    const pay = () => { if (window.G && G.started && G.S) { payOut(); pInit(); } else setTimeout(pay, 300); }; pay();
  }
  if (!window.GAST40) init();

  window.BESUCH = { pruef58: cleanTown, auszug58: extract, /* 58-ZUSAMMEN */ karte: card, gast() { lockUi(); try { G.dialogOpen = false; ui.close(); } catch (e) { /* egal */ } banner(); }, /* 40-FREUNDE */ partners: partnerDlg, pCalc, pDay, pTrips, open: home, share: shareDlg, visit: startVisit, visitDlg, redeem, redeemDlg, goHome, shareCode, friends, cardLink: cardLinkOf, /* KLEIN */ get visiting() { return VISIT ? { n: VISIT.n, t: VISIT.t, sid: VISIT.sid } : null; }, get sid() { return mySid(); }, LIM, menuHook };
})();
