// besonder.js – Besonderheiten: jedes Erweiterungsgebiet hat eine kleine, liebevolle Entdeckung (romantisch, freundlich oder leicht spukig).
// Beim Freischalten des Gebiets: kurzer Dialog (Rosie oder ein Bewohner), kleine Wirkung (Herz/Ansehen/Gold), danach evtl. täglich ein paar G von Ausflüglern.
// Der Hafen am See wächst in 4 Stufen (Steg → Bootssteg → kleiner Hafen → Hafen mit Leuchtfeuer).
// Platzierung: als Natur-Objekte (SIM.objs, eigene Nummern ab 90000) über GEBIET.gen → BESONDER.gen; Bauen/Straßen darauf sperrt sim.js (Haken // BESONDER).
// Speicher: S.flags.besonder = { [id]: { x, y, lv, f (gefunden) }, _d: letzter Zahltag }. Alte Spielstände: schon gekaufte Gebiete bekommen ihre Besonderheit still dazu (+1 Brief).
// API: window.BESONDER = { LIST, gen, blocks(x, y), blocksRect(x, y, w, h, door), at(x, y), tap(id), card(id), found(), vis(), fx, upgrade(id), discover(id) }
(() => {
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const pn = () => { try { const p = window.player && player(); if (p && p.name) return p.name; } catch (e) { /* egal */ } return ''; };   // K3-P1: kein Ersatz-Titel mehr; STORY.tx (pName) lässt die Anrede ohne Namen weg   // POLISH: Spieler = Verwalter/in des Tals
  const S = () => window.SIM && SIM.S;
  // ---------- Die 15 Besonderheiten ----------
  // at = Wunschplatz (links oben), mask = Zeilen: L Land, W Wasser. fx = einmalig beim Entdecken, day = G pro Tag (Ausflügler).
  const B = (id, area, at, w, h, kind, who, mood, name, fx, day, de, en, x) => Object.assign({ id, area, at, w, h, kind, who, mood, name, fx, day, de, en }, x || {});
  const LIST = [
    B('brunnen', 'dorfrand', [37, 10], 1, 1, 'bs_brunnen', 'alma', 'nett', 'Wishing Well', { herz: 3 }, 6,
      ['Ein alter Brunnen am Dorfrand. Wer eine Münze hineinwirft, darf sich etwas wünschen – die Münzen holt die Stadt jeden Tag heraus.', 'Der alte Wunschbrunnen! Als Mädchen habe ich hier jeden Pfennig versenkt.', 'Gewünscht habe ich mir immer dasselbe: dass wieder Leben ins Tal kommt. Sieht aus, als hätte es geklappt, {name}.'],
      ['An old well at the village edge. Toss in a coin and make a wish – the town fishes the coins out every day.', 'The old wishing well! As a girl I dropped every penny I had in there.', 'I always wished for the same thing: that life would come back to the valley. Looks like it worked, {name}.']),
    B('zwerge', 'talrand', [40, 20], 2, 2, 'bs_zwerge', 'rosi', 'idee', 'Gnome Garden', { fame: 3, herz: 2 }, 0,
      ['Ein Garten voller Gartenzwerge, ein Teich, ein Pilz. Niemand weiß, wer ihn pflegt. Zählen sollte man die Zwerge besser nicht.', 'Schau mal, {name}: ein Garten voller Gartenzwerge! Und einer angelt sogar.', 'Seltsam ist nur: Gestern waren es vier. Heute sind es fünf. Ich sage gar nichts dazu.'],
      ['A garden full of gnomes, a pond, a toadstool. Nobody knows who tends it. Better not count the gnomes.', 'Look, {name}: a garden full of gnomes! One of them is even fishing.', 'The only odd thing: yesterday there were four. Today there are five. I’m not saying a word.']),
    B('marterl', 'wald', [47, 11], 1, 1, 'bs_marterl', 'rosi', 'nett', 'Wayside Shrine', { herz: 4 }, 0,
      ['Ein kleiner Bildstock am Waldrand. Jeden Abend brennt hier eine Kerze – niemand weiß, wer sie anzündet.', 'Ein kleiner Bildstock am Waldrand. Jemand zündet hier jeden Abend eine Kerze an.', 'Ich weiß nicht, wer. Aber es ist ein schöner Brauch. Lass ihn uns behalten, {name}.'],
      ['A little wayside shrine at the forest edge. A candle burns here every evening – nobody knows who lights it.', 'A little wayside shrine by the forest. Someone lights a candle here every evening.', 'I don’t know who. But it’s a lovely custom. Let’s keep it, {name}.']),
    B('scheuche', 'wiese', [10, 35], 2, 2, 'bs_scheuche', 'hugo', 'nett', 'Old Barnaby', { fame: 3, gold: 150 }, 0,
      ['Der alte Barnaby bewacht seit vierzig Jahren die Südwiese. Die Kürbisse gehören jedem, der einen braucht. Wer hier Bäume rodet, findet oft Altes.', 'Darf ich vorstellen: der alte Barnaby. Bewacht die Südwiese seit vierzig Jahren.', 'Die Krähen haben keinen Respekt vor ihm. Aber die Kinder lieben ihn. Die Kürbisse verkaufen wir am Hauptplatz, {name} – ein kleines Zubrot.'],
      ['Old Barnaby has guarded the South Meadow for forty years. The pumpkins belong to anyone who needs one. Clearing trees around here often turns up old things.', 'Allow me to introduce: old Barnaby. Guarding the South Meadow for forty years.', 'The crows have no respect for him. But the kids love him. We’ll sell the pumpkins at market, {name} – a little extra.']),
    B('hafen', 'see', [31, 39], 3, 4, 'bs_hafen', 'rosi', 'idee', 'Lakeside Harbor', { fame: 2 }, 0,
      ['Am Seeufer liegt ein alter Steg. Ausgebaut kommen Angler, Ausflügler und Bootsleute – und mit jeder Stufe mehr.', 'Am Seeufer liegt noch der alte Steg. Ein Ruderboot, ein bisschen Farbe – mehr braucht es für den Anfang nicht.', 'Wenn wir den Steg ausbauen, kommen Angler und Ausflügler. Und irgendwann vielleicht ein richtiger kleiner Hafen, {name}! Tipp ihn einfach an.'],
      ['An old jetty lies on the lakeshore. Built up, it draws anglers, day trippers and boat folk – more with every stage.', 'The old jetty is still there on the lakeshore. A rowing boat, a lick of paint – that’s all we need to start.', 'If we build out the jetty, anglers and day trippers will come. And one day maybe a proper little harbor, {name}! Just tap it.'],
      { mask: ['WWW', 'WWW', 'LLL', 'LLL'], lvs: 4, upCost: [0, 1200, 2600, 4800], dayLv: [15, 30, 50, 80], lvName: { de: ['Steg', 'Bootssteg', 'Kleiner Hafen', 'Hafen mit Leuchtfeuer'], en: ['Jetty', 'Boat Dock', 'Little Harbor', 'Beacon Harbor'] } }),
    B('waggon', 'ost', [56, 18], 3, 1, 'bs_waggon', 'vesper', 'angst', 'Night Coach 7', { fame: 4 }, 0,
      ['Ein Personenwagen des alten Abendzugs, ohne Gleise, ohne Bahnhof. Nachts brennt in einem Fenster kaltes Licht. Im Ostfeld liegt bestimmt noch mehr vom alten Bahnbetrieb.', 'Ein Wagen vom alten Abendzug. Keine Gleise, kein Bahnhof – er steht einfach da.', 'In einem Fenster brennt nachts Licht. Ich habe nachgesehen, {name}. Drinnen ist niemand. Nur eine Fahrkarte auf dem Sitz.'],
      ['A coach from the old evening train, no tracks, no station. At night a cold light burns in one window. There must be more of the old railway buried in the East Field.', 'A coach from the old evening train. No tracks, no station – it just stands there.', 'At night a light burns in one window. I checked, {name}. Nobody’s inside. Just a ticket on the seat.']),
    B('muehle', 'bach', [55, 27], 3, 2, 'bs_muehle', 'hugo', 'nett', 'Brook Mill', { herz: 2, fame: 3 }, 4,
      ['Die alte Mühle am Bach. Das Wasserrad dreht sich noch von allein, und für ein paar Münzen mahlt sie Korn für die Bauern.', 'Die alte Mühle am Bach! Das Rad dreht sich noch, ganz von allein.', 'Mein Großvater hat hier sein Korn mahlen lassen. Wenn das Rad klappert, weiß man: Fogwick ist wach, {name}.'],
      ['The old mill on the brook. The water wheel still turns by itself, and for a few coins it grinds the farmers’ grain.', 'The old mill on the brook! The wheel still turns, all by itself.', 'My grandfather had his grain ground here. When the wheel clatters, you know Fogwick is awake, {name}.'],
      { mask: ['LLW', 'LLW'] }),
    B('steine', 'huegel', [56, 3], 2, 2, 'bs_steine', 'vesper', 'idee', 'Whisper Stones', { herz: 2, fame: 4 }, 0,
      ['Sieben Steine im Kreis. Wenn der Nebel kommt, flüstern sie leise, und nachts schimmern alte Zeichen blau.', 'Sieben Steine im Kreis. Wenn der Nebel kommt, flüstern sie. Ehrlich.', 'Man versteht kein Wort. Aber es klingt freundlich, {name}. Wie jemand, der sich freut, dass man zurück ist.'],
      ['Seven stones in a ring. When the fog rolls in they whisper softly, and at night old signs shimmer blue.', 'Seven stones in a ring. When the fog comes, they whisper. Honestly.', 'You can’t make out a word. But it sounds friendly, {name}. Like someone glad you came back.']),
    B('mine', 'fels', [74, 4], 2, 2, 'bs_mine', 'rico', 'idee', 'Knocker’s Mine', { gold: 400, fame: 2 }, 0,
      ['Ein alter Silberstollen mit Lore. Drinnen klopft es manchmal – die Alten sagen, das sind die Klopfgeister, die zeigen, wo noch Silber liegt.', 'Ein alter Stollen! Mit Lore und allem!', 'Drinnen klopft es manchmal. Opa sagt, das sind Klopfgeister. Ich hab die Lore durchsucht, {name} – da lag echt noch Silber drin!'],
      ['An old silver mine with an ore cart. Sometimes there’s knocking inside – the old folks say it’s the knockers, showing where silver is left.', 'An old mine! With a cart and everything!', 'Sometimes it knocks in there. Grandpa says it’s the knockers. I searched the cart, {name} – there really was silver left!']),
    B('liebe', 'fluss', [66, 21], 2, 1, 'bs_liebe', 'ida', 'nett', 'Lovers’ Bench', { herz: 5 }, 8,
      ['Eine Bank am Fluss unter einem Rosenbogen, daneben eine alte Laterne. Verliebte kommen von weit her und hängen ein Schloss ans Geländer.', 'Eine Bank am Fluss, ein Rosenbogen und eine Laterne. Hier hat bestimmt schon so mancher Ja gesagt.', 'Am Geländer hängen Schlösser mit Initialen. Das älteste ist von 1938: „A. + R.“, {name}. Ob Rosie das weiß?'],
      ['A bench by the river under a rose arch, an old lantern beside it. Couples come from far away to hang a lock on the railing.', 'A bench by the river, a rose arch and a lantern. Plenty of people must have said yes here.', 'There are locks with initials on the railing. The oldest is from 1938: “A. + R.”, {name}. I wonder if Rosie knows?']),
    B('picknick', 'obst', [74, 38], 2, 2, 'bs_picknick', 'alma', 'nett', 'Apple Tree Picnic', { herz: 3 }, 8,
      ['Unter dem größten Apfelbaum liegt immer eine Decke. Brauch in den Obstgärten: Wer vorbeikommt, setzt sich und nimmt sich einen Apfel.', 'Unter dem großen Apfelbaum liegt eine Decke, als hätte gerade erst jemand gepicknickt.', 'So ist es Brauch in den Obstgärten: Wer vorbeikommt, darf sich setzen und einen Apfel nehmen. Nimm dir einen, {name}.'],
      ['A blanket always lies under the biggest apple tree. Orchard custom: whoever passes sits down and takes an apple.', 'There’s a blanket under the big apple tree, as if someone just had a picnic.', 'That’s the custom in the orchards: anyone passing may sit down and take an apple. Have one, {name}.']),
    B('baumhaus', 'suedwald', [10, 50], 2, 2, 'bs_baumhaus', 'rico', 'idee', 'Arthur’s Treehouse', { fame: 3, herz: 2 }, 0,
      ['Ein Baumhaus mit Leiter, Schaukel und Fahne. Innen sind Sternbilder in die Wand geritzt – gebaut von einem Jungen namens Arthur. Im Wald am Ostrand liegen vielleicht noch Bretter davon.', 'Ein Baumhaus! Mit Leiter, Schaukel und Fahne!', 'Innen sind Sternbilder in die Wand geritzt. „Gebaut von Arthur“ steht da. Darf das unser Hauptquartier werden, {name}? Bitte?'],
      ['A treehouse with a ladder, swing and flag. Constellations are carved inside – built by a boy called Arthur. More of his planks may lie in the forest to the east.', 'A treehouse! With a ladder, a swing and a flag!', 'There are constellations carved inside. “Built by Arthur”, it says. Can this be our headquarters, {name}? Please?']),
    B('hexe', 'moor', [33, 50], 2, 2, 'bs_hexe', 'vesper', 'angst', 'Old Mag’s Hut', { fame: 5 }, 12,
      ['Die Hütte der alten Kräuterhexe Mag. Nachts leuchtet das Fenster grün, im Kessel blubbert es. Neugierige kommen für Gruselführungen.', 'Die alte Hütte im Moor. Nachts leuchtet das Fenster grün, und aus dem Kessel steigt Dampf.', 'Hier wohnte die alte Mag, die Kräuterhexe. Sie hat niemandem je etwas getan. Ich glaube, sie mag Besuch, {name}.'],
      ['The hut of old Mag, the herb witch. At night the window glows green and the cauldron bubbles. The curious come for spooky tours.', 'The old hut in the moor. At night the window glows green and steam rises from the cauldron.', 'Old Mag the herb witch lived here. She never harmed a soul. I think she likes visitors, {name}.']),
    B('telefon', 'muehle', [52, 47], 1, 1, 'bs_telefon', 'milo', 'angst', 'The Ringing Booth', { herz: 2, fame: 3 }, 0,
      ['Eine Telefonzelle mitten im Nirgendwo, und sie hat noch Strom. Manchmal klingelt sie nachts – am Apparat nur Musik von früher.', 'Eine Telefonzelle mitten im Nirgendwo. Und sie hat noch Strom!', 'Manchmal klingelt sie nachts. Wer abhebt, hört nur Musik von früher. Ich geh da nicht ran, {name}. Du vielleicht?'],
      ['A phone booth in the middle of nowhere, and it still has power. Sometimes it rings at night – on the line, only music from long ago.', 'A phone booth in the middle of nowhere. And it still has power!', 'Sometimes it rings at night. Pick up and you only hear old music. I’m not answering, {name}. Maybe you will?']),
    B('turm', 'fernblick', [75, 51], 2, 2, 'bs_turm', 'rosi', 'idee', 'Far View Tower', { fame: 6 }, 18,
      ['Der alte Aussichtsturm. An klaren Tagen sieht man bis zu den Bergen – Wanderer zahlen gern ein paar Münzen fürs Fernrohr.', 'Der alte Aussichtsturm! An klaren Tagen sieht man von oben bis zu den Bergen.', 'Und, {name}: Von oben sieht man unsere ganze Stadt. Schau nur, wie sie gewachsen ist.'],
      ['The old lookout tower. On clear days you can see the mountains – hikers happily pay a few coins for the telescope.', 'The old lookout tower! On clear days you can see all the way to the mountains.', 'And, {name}: from up there you can see our whole town. Just look how it’s grown.']),
  ];
  const BY = {}; for (const s of LIST) BY[s.id] = s;
  try { Object.assign(I18N.de, { s_l_sight: 'Sehenswürdigkeiten' }); Object.assign(I18N.en, { s_l_sight: 'Local sights' }); } catch (e) { /* egal */ }
  const TX = {
    de: { lv: 'Stufe {a}/{b}', up: 'Ausbauen', close: 'Schließen', miss: 'Es fehlen {g} G', max: 'Voll ausgebaut', day: 'täglich {g} G von Ausflüglern', herz: '+{v} Herz', fame: '+{v} Ansehen', gold: '+{v} G', next: 'Nächste Stufe: {n} – {g} G am Tag', post: 'Neu entdeckt in Fogwick', postL: 'Beim Aufräumen der Gebiete ist uns einiges aufgefallen: {n}. Tipp sie an, wenn du vorbeikommst!', upT: '{n} ausgebaut!', got: 'Entdeckt: {n}', fx: 'Wirkung' },
    en: { lv: 'Stage {a}/{b}', up: 'Build up', close: 'Close', miss: '{g} G missing', max: 'Fully built', day: '{g} G a day from day trippers', herz: '+{v} heart', fame: '+{v} renown', gold: '+{v} G', next: 'Next stage: {n} – {g} G a day', post: 'New finds in Fogwick', postL: 'Tidying up the new land we noticed a few things: {n}. Tap them when you pass by!', upT: '{n} built up!', got: 'Discovered: {n}', fx: 'Effect' },
  };
  const tx = (k, o) => { let s = TX[L()][k]; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');
  function store() { const s = S(); if (!s) return {}; s.flags = s.flags || {}; s.flags.besonder = s.flags.besonder || {}; return s.flags.besonder; }
  const rec = id => { const st = store(); return st[id] || null; };
  const isFound = id => { const r = rec(id); return !!(r && r.f); };
  const dayOf = sp => { const r = rec(sp.id); return sp.dayLv ? sp.dayLv[Math.max(0, Math.min(sp.lvs, (r && r.lv) || 1) - 1)] : sp.day; };
  const kindOf = sp => sp.lvs ? sp.kind + Math.max(1, Math.min(sp.lvs, (rec(sp.id) || {}).lv || 1)) : sp.kind;
  const spName = sp => { const r = rec(sp.id); return sp.lvName ? sp.name + ' · ' + sp.lvName[L()][Math.max(0, ((r && r.lv) || 1) - 1)] : sp.name; };

  // ---------- Platzierung (läuft in SIM.genMap über GEBIET.gen) ----------
  let GRID = null, OBJS = {}, MWc = 80, MHc = 56;
  const k3 = () => window.K3WELT, k3b = (x, y) => !!(k3() && K3WELT.blocks(x, y));   // K3-P2: feste Orte von Kapitel 3 sperren und sind antippbar wie Besonderheiten
  function gen(objs, startTer) {
    const s = S(); if (!s) return; MWc = SIM.MW; MHc = SIM.MH; const MW = MWc, MH = MHc, st = store();
    GRID = new Uint8Array(MW * MH); OBJS = {};
    const T = (() => { const t = s.ter; if (t && t.length === MW * MH) return (x, y) => t.charCodeAt(y * MW + x) - 48;
      if (t && t.length === 80 * 56 && MW > 80) return (x, y) => x < 79 ? t.charCodeAt(y * 80 + x) - 48 : startTer(x, y);   // K3-P2: Stand der Karte 80×56
      if (t && (t.length === 1320 || t.length === 64 * 44)) { const ow = t.length === 1320 ? 44 : 64, oh = ow === 44 ? 30 : 44; return (x, y) => { if (x < ow && y < oh) { const v = t.charCodeAt(y * ow + x) - 48; if (x < 44 && y < 30 || v) return v; } return startTer(x, y); }; }
      return startTer; })();
    const used = new Uint8Array(MW * MH);
    for (const b of s.b || []) { try { const d = SIM.DB(b); if (!d) continue; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const X = b.x + i, Y = b.y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH) used[Y * MW + X] = 1; } if (!d.decor && !d.flat) { const dr = SIM.doorOf(b); if (dr && dr[0] >= 0 && dr[1] >= 0 && dr[0] < MW && dr[1] < MH) used[dr[1] * MW + dr[0]] = 1; } } catch (e) { /* egal */ } }
    const inArea = (sp, x, y) => { const a = window.GEBIET && GEBIET.areaAt(x, y); return !!a && a.id === sp.area; };
    const fits = (sp, x, y) => {
      for (let j = 0; j < sp.h; j++) for (let i = 0; i < sp.w; i++) { const X = x + i, Y = y + j; if (X < 1 || Y < 1 || X >= MW - 1 || Y >= MH - 1 || !inArea(sp, X, Y) || used[Y * MW + X] || GRID[Y * MW + X] || k3b(X, Y)) return false;
        const want = sp.mask ? sp.mask[j][i] : 'L', t = T(X, Y); if (want === 'W' ? t !== 2 : t !== 0) return false; }
      return true; };
    const isNew = !s.b || !s.b.length; const quiet = [];
    LIST.forEach((sp, k) => {
      let r = st[sp.id]; let pos = r && r.x != null ? [r.x, r.y] : null;
      if (!pos) { for (let rad = 0; rad <= 14 && !pos; rad++) for (let dy = -rad; dy <= rad && !pos; dy++) for (let dx = -rad; dx <= rad; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue; const x = sp.at[0] + dx, y = sp.at[1] + dy; if (fits(sp, x, y)) { pos = [x, y]; break; } }
        if (!pos) return; r = st[sp.id] = Object.assign(r || {}, { x: pos[0], y: pos[1], lv: (r && r.lv) || 1 }); }
      const [x, y] = pos;
      for (let j = 0; j < sp.h; j++) for (let i = 0; i < sp.w; i++) GRID[(y + j) * MW + x + i] = k + 1;
      // Natur rundherum (2 Felder Rand) weg – ohne S.cut, damit gefällte Bäume nicht zählen
      for (let q = objs.length - 1; q >= 0; q--) { const o = objs[q]; if (!o.bs && o.x >= x - 2 && o.x <= x + sp.w + 1 && o.y >= y - 2 && o.y <= y + sp.h + 1) objs.splice(q, 1); }
      const main = { kind: kindOf(sp), x, y, v: 0, block: true, n: 90000 + k * 20, bs: sp.id }; objs.push(main); OBJS[sp.id] = main;
      for (let j = 0; j < sp.h; j++) for (let i = 0; i < sp.w; i++) if (i || j) objs.push({ kind: 'bs_x', x: x + i, y: y + j, v: 0, block: true, n: 90000 + k * 20 + j * sp.w + i, bs: sp.id, fill: 1 });
      // alter Spielstand: Gebiet schon gekauft → still dazu
      if (!r.f && !isNew && window.GEBIET && GEBIET.has(sp.area)) { r.f = 1; r.q = 1; quiet.push(sp.name); }
    });
    st._d = s.day;
    if (quiet.length) setTimeout(() => { try { if (G.S !== s) return; G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: tx('post'), lines: [tx('postL', { n: quiet.join(', ') })] }); } catch (e) { /* egal */ } }, 2500);
  }
  const blocks0 = (x, y) => !!GRID && x >= 0 && y >= 0 && x < MWc && y < MHc && GRID[y * MWc + x] > 0;
  const blocks = (x, y) => blocks0(x, y) || k3b(x, y);   // K3-P2
  function blocksRect(x, y, w, h, door) { if (!GRID) return false; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (blocks(x + i, y + j)) return true; return !!(door && blocks(door[0], door[1])); }
  const at = (x, y) => { if (!blocks0(x, y)) return k3b(x, y) ? K3WELT.at(x, y) : null;   /* K3-P2 */ const sp = LIST[GRID[y * MWc + x] - 1]; return sp && isFound(sp.id) ? sp.id : null; };

  // ---------- Entdecken + Wirkung ----------
  const fx = [];   // Glitzer beim Entdecken (render.js)
  function gold(g, key) { const s = S(); if (!g || !s) return; s.gold += g; const Ld = s.ledger; if (Ld) { const k = key || 's_l_sight'; Ld.today[k] = (Ld.today[k] || 0) + g; Ld.month[k] = (Ld.month[k] || 0) + g; } }
  function apply(f) { if (!f) return; try { if (f.herz && G.addHerz) G.addHerz(f.herz); if (f.fame) G.debug.fame(f.fame, 'besonder'); if (f.gold) gold(f.gold); } catch (e) { console.warn('besonder', e); } }
  function discover(id, loud) {
    const sp = BY[id], r = rec(id); if (!sp || !r || r.f) return false; r.f = 1; apply(sp.fx);
    fx.push({ x: (r.x + sp.w / 2) * 16, y: (r.y + sp.h / 2) * 16, t: 0 });
    const busy = () => !!(G.ghost || G.tool || (window.REGIE && REGIE.busy));   // POLISH: nie mitten im Bauen/Verschieben unterbrechen
    if (loud !== false) { const go = () => { if (busy()) return setTimeout(go, 1500); try {
      if (window.STORY && STORY.dialog) { const dd = sp.de, ee = sp.en; STORY.dialog(sp.who, [{ de: dd[1], en: ee[1] }, { de: dd[2], en: ee[2] }], { p: { name: pn() }, mood: sp.mood }); }
      else if (window.ui && ui.toast) ui.toast(tx('got', { n: sp.name }));
    } catch (e) { console.warn('besonder', e); } }; setTimeout(go, 3900); }
    return true;
  }
  function upgrade(id) {
    const sp = BY[id], r = rec(id), s = S(); if (!sp || !sp.lvs || !r || !r.f || !s) return false; const lv = r.lv || 1; if (lv >= sp.lvs) return false; const c = sp.upCost[lv]; if (s.gold < c) return false;
    s.gold -= c; { const Ld = s.ledger; if (Ld) { Ld.today.s_l_bau = (Ld.today.s_l_bau || 0) - c; Ld.month.s_l_bau = (Ld.month.s_l_bau || 0) - c; } }
    r.lv = lv + 1; const o = OBJS[id]; if (o) { o.kind = kindOf(sp); try { window.VIEW && VIEW.changed('o', o); } catch (e) { console.warn(e); } }
    try { G.debug.fame(2 + lv, 'besonder'); window.SND && SND.play('aufwerten'); window.ui && ui.toast && ui.toast(tx('upT', { n: spName(sp) })); window.ui && ui.update && ui.update(); SIM.save && SIM.save(); } catch (e) { /* egal */ }
    fx.push({ x: (r.x + sp.w / 2) * 16, y: (r.y + sp.h / 2) * 16, t: 0 });
    return true;
  }
  let lastS = null;
  function poll() {
    const s = S(); if (!s || !window.G || !G.started || !GRID) return; const st = store();
    if (s !== lastS) { lastS = s; if (st._d == null) st._d = s.day; }
    if (!(window.STORY && STORY.showing)) for (const sp of LIST) { const r = st[sp.id]; if (r && r.x != null && !r.f && window.GEBIET && GEBIET.has(sp.area)) { discover(sp.id); break; } }
    if (s.day !== st._d) { const n = s.day - st._d; st._d = s.day; if (n > 0 && n < 5) { let g = 0; for (const sp of LIST) if (isFound(sp.id)) g += dayOf(sp) || 0; if (sp0Brunnen()) g += Math.floor(Math.random() * 6); gold(g * n); } }
  }
  const sp0Brunnen = () => isFound('brunnen');
  setInterval(poll, 1000);

  // ---------- Karte beim Antippen ----------
  function css() {
    if (document.getElementById('bs-css')) return; const st = document.createElement('style'); st.id = 'bs-css';
    st.textContent = '#bs-card{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 84px);width:min(92vw,400px);max-height:70vh;overflow:auto;z-index:60;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 12px 10px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.08;letter-spacing:.2px;box-sizing:border-box}'
      + '#bs-card h3{margin:0;font-size:24px;font-weight:400;line-height:1.08;color:var(--brass-hi,#7a4a10)}#bs-card .bs-sub{font-size:16px;opacity:.75;margin:1px 0 4px}#bs-card p{margin:4px 0 6px;font-size:18px;line-height:1.1}'
      + '#bs-card .bs-fx{font-size:17px;color:#3c6a2a;margin:2px 0 6px}#bs-card .bs-row{display:flex;gap:8px;justify-content:flex-end;align-items:center;flex-wrap:wrap}#bs-card .bs-pr{margin-right:auto;font-size:18px}'
      + '#bs-card button{min-height:42px;min-width:96px;font-family:inherit}#bs-card button:disabled{opacity:.5}#bs-card .bs-miss{font-size:16px;color:var(--red,#c0392b);margin-top:4px;text-align:right}'
      + '#bs-layer{position:fixed;left:0;top:0;width:0;height:0;z-index:6;pointer-events:none}.bs-s{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;cursor:pointer;display:flex;flex-direction:column;align-items:center;user-select:none}'
      + '.bs-b{background:linear-gradient(#5e7a4a,#48623a);color:#f4f0d0;border:2px solid #2a3a1e;border-radius:3px;padding:1px 6px 2px;font:13px/1.1 Jx,Px,monospace;white-space:nowrap;box-shadow:0 2px 0 rgba(20,30,10,.5);text-shadow:0 1px 0 #2a3a1e}.bs-p{width:3px;height:7px;background:#3a2210}';
    document.head.appendChild(st);
  }
  function place(c) {
    const r = c.getBoundingClientRect(); let top = innerHeight;
    for (const id of ['dock', 'bBuild', 'bMenu', 'bMoney', 'bGoals', 'ktone']) { const e = document.getElementById(id); if (!e) continue; const d = e.getBoundingClientRect(); if (!d.width || !d.height) continue; if (d.right > r.left && d.left < r.right) top = Math.min(top, d.top); }
    const hud = document.getElementById('hud') || document.getElementById('top'), hb = hud ? hud.getBoundingClientRect().bottom : 60;
    let bottom = Math.max(10, innerHeight - top + 8); if (innerHeight - bottom - r.height < hb + 4) { bottom = Math.max(10, innerHeight - r.height - hb - 4); c.style.maxHeight = Math.max(160, innerHeight - hb - 16) + 'px'; }
    c.style.bottom = bottom + 'px';
  }
  function close() { const c = document.getElementById('bs-card'); if (c) c.remove(); }
  function fxText(sp) { const f = sp.fx || {}, out = []; if (f.herz) out.push(tx('herz', { v: f.herz })); if (f.fame) out.push(tx('fame', { v: f.fame })); if (f.gold) out.push(tx('gold', { v: f.gold })); const d = dayOf(sp); if (d) out.push(tx('day', { g: d })); return out.join(' · '); }
  function card(id) {
    const sp = BY[id], r = rec(id); if (!sp || !r || !r.f) return false; if (document.querySelector('.fd-card') || (window.STORY && STORY.showing)) return false;   // nichts überlappen: erst Fundstück/Dialog schließen
    css(); close(); try { window.GEBIET && GEBIET.close(); } catch (e) { /* egal */ }
    const s = S(), lv = r.lv || 1, c = document.createElement('div'); c.id = 'bs-card'; const area = (window.GEBIET && GEBIET.list().find(a => a.id === sp.area) || {}).name || '';
    let h = '<h3>' + spName(sp) + '</h3><div class="bs-sub">' + area + (sp.lvs ? ' · ' + tx('lv', { a: lv, b: sp.lvs }) : '') + '</div><p>' + sp[L()][0] + '</p><div class="bs-fx">' + tx('fx') + ': ' + fxText(sp) + '</div>';
    if (sp.lvs) {
      if (lv < sp.lvs) { const cost = sp.upCost[lv], ok = s.gold >= cost; h += '<div class="bs-fx">' + tx('next', { n: sp.lvName[L()][lv], g: sp.dayLv[lv] }) + '</div><div class="bs-row"><span class="bs-pr">' + fmt(cost) + ' G</span><button class="bs-n">' + tx('close') + '</button><button class="bs-y pri"' + (ok ? '' : ' disabled') + '>' + tx('up') + '</button></div>' + (ok ? '' : '<div class="bs-miss">' + tx('miss', { g: fmt(cost - s.gold) }) + '</div>'); }
      else h += '<div class="bs-row"><span class="bs-pr">' + tx('max') + '</span><button class="bs-n">' + tx('close') + '</button></div>';
    } else h += '<div class="bs-row"><button class="bs-n">' + tx('close') + '</button></div>';
    c.innerHTML = h; document.body.appendChild(c); place(c);
    c.querySelector('.bs-n').onclick = close; const y = c.querySelector('.bs-y'); if (y) y.onclick = () => { if (upgrade(id)) card(id); };
    c.addEventListener('pointerdown', e => e.stopPropagation());
    try { window.SND && SND.play('tick'); } catch (e) { /* egal */ }
    return true;
  }
  const tap = id => /^k3_/.test(id) && k3() ? K3WELT.tap(id) : card(id);   // K3-P2

  // ---------- Namensschilder (englisch) über den Besonderheiten, nur nah gezoomt ----------
  let layer = null; const els = {}; let lastT = 0;
  function tick(t) {
    requestAnimationFrame(tick); if (t - lastT < 120) return; const real = Math.min(0.5, (t - lastT) / 1000); lastT = t;
    for (let i = fx.length - 1; i >= 0; i--) { fx[i].t += real; if (fx[i].t > 6) fx.splice(i, 1); }
    { const cd = document.getElementById('bs-card'); if (cd) place(cd); }   // Knopfleiste/Hinweise können später auftauchen → Karte bleibt darüber
    const s = S(), V = window.G && G.view; if (!s || !V || !V.toScreen || !GRID) return; css();
    if (!layer) { layer = document.createElement('div'); layer.id = 'bs-layer'; document.body.appendChild(layer); }
    const sc = V.SCALE, show = sc >= 2.4 && !G.ghost && !G.tool && !(window.STORY && STORY.showing) && !document.getElementById('bs-card') && !document.querySelector('.fd-card'), st = store();
    for (const sp of LIST) {
      const r = st[sp.id]; let e = els[sp.id]; const on = show && r && r.f && r.x != null;
      if (!on) { if (e) e.style.display = 'none'; continue; }
      if (!e) { e = els[sp.id] = document.createElement('div'); e.className = 'bs-s'; e.innerHTML = '<div class="bs-b"></div><div class="bs-p"></div>'; e.onclick = ev => { ev.stopPropagation(); card(sp.id); }; e.addEventListener('pointerdown', ev => ev.stopPropagation()); layer.appendChild(e); }
      const b = e.firstChild; if (b.textContent !== sp.name) b.textContent = sp.name;
      const [sx, sy] = V.toScreen((r.x + sp.w) * 16 - 3, (r.y + sp.h) * 16 - 3, 0), X = (sx - V.cam.x) * sc, Y = (sy - V.cam.y) * sc + 6;
      const vis = X > -80 && Y > 0 && X < innerWidth + 80 && Y < innerHeight + 40; e.style.display = vis ? '' : 'none'; if (vis) { e.style.left = Math.round(X) + 'px'; e.style.top = Math.round(Y) + 'px'; }
    }
  }
  requestAnimationFrame(tick);
  // sichtbare, gefundene Besonderheiten (für die Nacht-Effekte in render.js)
  function vis() { const st = store(), out = []; for (const sp of LIST) { const r = st[sp.id]; if (r && r.f && r.x != null) out.push({ id: sp.id, x: r.x, y: r.y, w: sp.w, h: sp.h, lv: r.lv || 1 }); } return out; }
  const SFONT = { A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'], T: ['111', '010', '010', '010', '010'], H: ['101', '101', '111', '101', '101'], U: ['101', '101', '101', '101', '111'], S: ['011', '100', '010', '001', '110'], "'": ['1', '1', '0', '0', '0'] };
  // Nacht-Effekte + Glitzer, aufgerufen aus render.js (overlays)
  // BESONDER: kleine Effekte an den Besonderheiten (nachts Irrlichter, Glühwürmchen, Leuchtfeuer …) + Glitzer beim Entdecken
  function draw(ctx, toScreen, cx, cy, VW, VH, night, tk) {
    const B = { fx, vis };
    const px = (X, Y, c, a, big) => { X = Math.round(X); Y = Math.round(Y); if (X < -2 || Y < -2 || X > VW + 2 || Y > VH + 2) return; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(X, Y, 1, 1); if (big) { ctx.globalAlpha = a * 0.35; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillRect(X, Y - 1, 1, 3); } };
    for (const k of B.fx) { const [sx, sy] = toScreen(k.x, k.y, 0), X = sx - cx, Y = sy - cy, R = 6 + k.t * 12, a = Math.max(0, 1 - k.t / 2.4); if (a > 0) for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2; px(X + Math.cos(q) * R, Y + Math.sin(q) * R * 0.5, '#fff3b0', a, false); }
      for (let i = 0; i < 10; i++) { const q = tk * 1.3 + i * 0.63, on = 0.5 + 0.5 * Math.sin(tk * 4 + i * 1.7), f = Math.max(0, 1 - k.t / 6); px(X + Math.cos(q) * (5 + i), Y - 6 - (i % 4) * 4 + Math.sin(q * 1.4) * 3, '#fff6c8', on * f, true); } }
    ctx.globalAlpha = 1;
  // Namensschild „ARTHUR'S“ hängt unter der Plattform: bildschirmgerade Pixelschrift (auf der schrägen Iso-Fläche wären 3×5-Buchstaben nicht lesbar)
  for (const s of vis()) if (s.id === 'baumhaus') { const [sx, sy] = toScreen(s.x * 16 + 11, s.y * 16 + 24.6, 15.4), X = Math.round(sx - cx) - 16, Y = Math.round(sy - cy) + 3; if (X < -40 || Y < -20 || X > VW + 4 || Y > VH + 4) continue;
    ctx.fillStyle = '#9a8456'; ctx.fillRect(X + 4, Y - 3, 1, 3); ctx.fillRect(X + 28, Y - 3, 1, 3);   // Seile zur Plattform
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(X - 1, Y - 1, 35, 9); ctx.fillStyle = '#e8d6a8'; ctx.fillRect(X, Y, 33, 7); ctx.fillStyle = '#5a2a14'; let x = X + 1;
    for (const ch of "ARTHUR'S") { const g = SFONT[ch]; for (let r = 0; r < 5; r++) for (let k = 0; k < g[r].length; k++) if (g[r][k] === '1') ctx.fillRect(x + k, Y + 1 + r, 1, 1); x += g[0].length + 1; }
    if (night > 0.2) { ctx.globalAlpha = Math.min(0.7, night * 0.75); ctx.fillStyle = '#0a1020'; ctx.fillRect(X - 1, Y - 1, 35, 9); ctx.globalAlpha = 1; } }
  if (night < 0.25) return;
    const nk = Math.min(1, (night - 0.25) * 2);
    for (const s of B.vis()) {
      const [sx, sy] = toScreen((s.x + s.w / 2) * 16, (s.y + s.h / 2) * 16, 0), X = sx - cx, Y = sy - cy; if (X < -60 || Y < -90 || X > VW + 60 || Y > VH + 40) continue;
      if (s.id === 'hexe') for (let i = 0; i < 5; i++) { const q = tk * (0.5 + i * 0.07) + i * 1.26; px(X + Math.cos(q) * (10 + i * 1.5), Y - 12 - i * 2 + Math.sin(q * 1.7) * 4, '#9dff8a', nk * (0.5 + 0.4 * Math.sin(tk * 2 + i)), true); }
      else if (s.id === 'steine') { const HH = [11, 8, 13, 7, 10, 12, 8.5, 9.5]; for (let i = 0; i < 8; i += 2) { const an = i / 8 * Math.PI * 2 + 0.25, [rx, ry] = toScreen(s.x * 16 + 16 + Math.cos(an) * 9.4, s.y * 16 + 16 + Math.sin(an) * 9.4, HH[i] * 0.55), pu = 0.5 + 0.5 * Math.sin(tk * 1.6 + i * 1.3); ctx.globalAlpha = nk * pu * 0.28; ctx.fillStyle = '#9fe0ff'; ctx.fillRect(Math.round(rx - cx) - 2, Math.round(ry - cy) - 3, 5, 6); ctx.globalAlpha = nk * pu * 0.5; ctx.fillRect(Math.round(rx - cx) - 1, Math.round(ry - cy) - 2, 3, 4); }
      for (let i = 0; i < 6; i++) { const ph = (tk * 0.25 + i / 6) % 1, q = i * 1.05; px(X + Math.cos(q) * 9, Y + Math.sin(q) * 4.5 - ph * 16, '#a8e4ff', nk * Math.sin(ph * Math.PI) * 0.9, true); } }
      else if (s.id === 'liebe' || s.id === 'picknick') for (let i = 0; i < 5; i++) { const q = tk * 0.6 + i * 1.9; px(X + Math.cos(q) * 12 + Math.sin(q * 2.3) * 3, Y - 6 + Math.sin(q * 1.3) * 5, '#f8ff9a', nk * (0.3 + 0.7 * Math.max(0, Math.sin(tk * 3 + i * 2))), true); }
      else if (s.id === 'telefon') { const ph = (tk % 9); if (ph < 2.2 && (Math.floor(ph * 6) % 2)) { ctx.globalAlpha = nk * 0.9; ctx.fillStyle = '#ffe680'; for (const d of [-1, 1]) { ctx.fillRect(Math.round(X + d * 7), Math.round(Y - 22), 1, 3); ctx.fillRect(Math.round(X + d * 9), Math.round(Y - 23), 1, 5); } ctx.globalAlpha = 1; } }
      else if (s.id === 'waggon') { const on = Math.sin(tk * 0.7) > 0.6 ? 1 : 0; if (on) px(X + 6, Y - 12, '#cfeeff', nk * 0.8, true); }
      else if (s.id === 'hafen' && s.lv >= 4) { const [bx2, by2] = toScreen(s.x * 16 + 35, s.y * 16 + 6, 28), q = tk * 1.6, a = nk * (0.25 + 0.2 * Math.sin(q * 2)); ctx.globalAlpha = a; ctx.strokeStyle = '#ffe8a8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx2 - cx, by2 - cy); ctx.lineTo(bx2 - cx + Math.cos(q) * 34, by2 - cy + Math.sin(q) * 12); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    ctx.globalAlpha = 1;
  }
  window.BESONDER = { draw, LIST, gen, blocks, blocksRect, at, tap, card, close, discover, upgrade, vis, fx, found: () => LIST.filter(sp => isFound(sp.id)).map(sp => sp.id).concat(k3() ? K3WELT.tappbar() : []),   /* K3-P2 */ get obj() { return OBJS; } };
})();
