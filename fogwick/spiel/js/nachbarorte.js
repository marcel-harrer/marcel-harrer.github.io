// nachbarorte.js – NACHBAR: drei erfundene Nachbarorte rund ums Nebeltal als Offline-Partner (Grundkonzept 37, Review Konzept-Verbindungen 7.1–7.3).
// · Riverbend, Marrow Junction, Thistledown wachsen langsam mit der eigenen Stadt mit, schicken Postkarten, Geschenke und Gäste.
// · Austausch läuft über die „Nebelpost“: alles, was ankommt, wird NACHTS zugestellt (Wilma trägt eine Laterne zum Rathaus).
// · Geschenke: Talbaum-Setzling (jeder Ort hat eine eigene Baumart), Blume. Laternen-Kette je Jahreszeit (gemeinsamer Zähler, nie Strafe).
// · Brieffreunde: je Ort schreibt ein eigener Bewohner mit einem Bewohner von dort (Akte + kleine Laune).
// · Ertrag gedeckelt: ALLE Nachbar-/Online-Erträge zusammen höchstens ~10 % des gestrigen Einkommens (Budget, das auch besuch.js nutzt).
// · Echter Freund ersetzt einen Ort: link(S, ortId, {sid,n,t,pop,has}) – dann zahlt besuch.js (bzw. später der Server) die Gäste,
//   NACHBAR schickt nur noch Post über den „Transport“ (offline: nichts, Stufe 2: Supabase-Adapter, siehe setTransport).
// Spielstand: G.S.nb (fehlt bei alten Ständen → migrate() legt es still an). Keine fremde Datei wird hier geändert (Haken: EINBAU.md, // NACHBAR).
(function (root) {
  'use strict';
  const V = 1;
  const CFG = {
    // Freischaltung: erst nach Kapitel 1 (story.js chapterEnd setzt S.flags.kapEnd) – nicht mitten im Einstieg
    capPct: 0.10,          // Online/Nachbar-Ertrag höchstens 10 % des gestrigen Einkommens (Miete + Betriebe)
    capMin: 15,            // ganz am Anfang (wenig Einkommen) trotzdem ein kleines Plus möglich
    townCap: 60,           // höchstens so viel G Gäste-Ertrag je Ort und Tag (vor dem Gesamt-Deckel)
    giftCost: { setzling: 40, blume: 20 },
    giftsPerDay: 3,        // eigene Geschenke pro Tag gesamt, je Ort höchstens 1
    cardEvery: 6,          // im Schnitt alle ~6 Tage eine Karte je Ort (PRUEFUNG: 3 war zu oft)
    penEvery: 10,          // Brieffreund-Brief höchstens alle 10 Tage
    postMax: 3,            // höchstens 3 Nebelpost-Briefe gleichzeitig im Postfach – Story-Briefe werden nie verdrängt
    bildEvery: 3,          // Ton + Hinweis höchstens jede 3. Nacht (Post kommt trotzdem jede Nacht still als EIN Sammel-Brief)
    lampMax: 6, festLanterns: 15,   // Laternen-Kette ohne fremde Haken: eigene Laternen/Lichter (max. 6 am Tag) + 15 je Fest
    lanternGoal: 120,      // Laternen-Kette: gemeinsames Ziel je Jahreszeit
    inboxMax: 30, treesMax: 24, nightFrom: 22, nightTo: 5,
  };

  // ---------- Die drei Orte (Eigennamen englisch) ----------
  // beats[i] = Karte, wenn der Ort Stufe i erreicht (Stufe aus Einwohnern, LV). Texte kurz; Feinschliff durch Fable möglich (nur TX/ORTE ändern).
  const LV = [0, 90, 220, 520, 1200, 3000];
  const ORTE = [
    { id: 'riverbend', name: 'Riverbend', mayor: 'Hattie Fenwick', pop0: 70, grow: 1.0, ratio: 0.9, tree: 'birke', spec: 'apfel', likes: ['natur', 'essen', 'angeln'],
      char: { de: 'Mühlenstädtchen am Fluss, Apfelgärten, stolz auf seine rote Brücke.', en: 'Mill town on the river, apple orchards, proud of its red bridge.' },
      first: ['Hattie', 'Ned', 'Polly', 'Cal', 'June', 'Walt'], last: ['Fenwick', 'Mills', 'Orchard', 'Pike'],
      beats: [   // Karten schreibt die Bürgermeisterin selbst (Ich-Form, weil die Karte mit „Von Hattie Fenwick, Riverbend:“ beginnt)
        { de: 'Hier ist Riverbend, ein Stück flussabwärts. Man hört, um Fogwick kümmert sich wieder jemand. Das freut uns hier unten. Willkommen, Nachbar!', en: 'Riverbend here, a little way downriver. Word is someone\u2019s looking after Fogwick again. That\u2019s good news down here. Welcome, neighbor!' },
        { de: 'Ich habe die rote Brücke streichen lassen. Mein Mann sagt, sie sieht jetzt aus wie ein Apfel. Ich nehme das als Lob.', en: 'I\u2019ve had the red bridge painted. My husband says it looks like an apple now. I\u2019m taking that as praise.' },
        { de: 'Unser erstes Apfelfest seit Jahren! Wenn der Wind dreht, riecht ihr den Kuchen bis hinauf ins Tal.', en: 'Our first apple festival in years! If the wind turns, you\u2019ll smell the pies all the way up the valley.' },
        { de: 'Die alte Mühle dreht sich wieder. Das Mehl reicht jetzt fürs ganze Tal, und ich bin weiß bis zu den Ellbogen.', en: 'The old mill is turning again. There\u2019s flour enough for the whole valley now, and I\u2019m white to the elbows.' },
        { de: 'Wir haben jetzt eine Fähre! Sonntags fährt sie bis an den Nebel heran und dreht dann höflich um.', en: 'We have a ferry now! On Sundays she goes up as far as the fog, then turns round very politely.' },
        { de: 'Riverbend gilt jetzt als richtige Stadt. Ihr seid vorangegangen, wir sind nur hinterher. Danke dafür.', en: 'Riverbend counts as a proper town now. You went first, we only followed. Thank you for that.' },
      ],
      gr: [      // kleine Grüße zwischendurch (nur erfundener Ort; echte Freunde nutzen TX.gr)
        { de: 'Der Fluss steht hoch, die Äpfel hängen tief. Eine gute Woche.', en: 'The river is high and the apples hang low. A good week.' },
        { de: 'Überall Fallobst auf dem Weg. Wir haben an euch gedacht und es dann selbst gegessen.', en: 'Windfalls all over the lane. We thought of you, then ate them ourselves.' },
        { de: 'Heute früh drei Reiher unter der roten Brücke gezählt. Ich dachte, das solltet ihr wissen.', en: 'Counted three herons under the red bridge this morning. Thought you ought to know.' },
        { de: 'Unsere Leute bringen aus Fogwick nur Gutes mit. Und einmal einen Hut, der ihnen nicht gehörte.', en: 'Our people bring nothing but good stories home from Fogwick. And once, a hat that wasn\u2019t theirs.' },
        { de: 'Euer Nebel kam heute bis zur Mühle herunter. Er hat überhaupt nicht gestört.', en: 'Your fog came down as far as the mill today. It was no trouble at all.' },
      ] },
    { id: 'marrow', name: 'Marrow Junction', mayor: 'Gus Bramley', pop0: 110, grow: 0.8, ratio: 1.1, tree: 'weissdorn', spec: 'werkstatt', likes: ['autos', 'basteln'],
      char: { de: 'Alter Bahnknoten hinter dem Pass, voller Werkstätten. Laut, rußig, herzlich.', en: 'Old railway junction beyond the pass, full of workshops. Loud, sooty, warm-hearted.' },
      first: ['Gus', 'Dot', 'Lenny', 'Fay', 'Otis', 'Rae'], last: ['Bramley', 'Coalby', 'Switch', 'Hale'],
      beats: [
        { de: 'Marrow Junction grüßt von hinter dem Pass! Bei uns halten nur noch zwei Züge am Tag, und keiner fährt zu euch. Der Bus aber schon.', en: 'Marrow Junction says hello from beyond the pass! Only two trains a day stop here now, and neither goes your way. The bus does, mind.' },
        { de: 'Die Bahnhofsuhr läuft wieder. Hat mich drei Nächte gekostet und einen Daumennagel.', en: 'The station clock is running again. Took me three nights and one thumbnail.' },
        { de: 'Neues Diner an Gleis 2. Der Kuchen ist fast so gut wie bei euch. Fast.', en: 'New diner on platform 2. The pie is nearly as good as yours. Nearly.' },
        { de: 'Unser Modellbahn-Verein hat ein kleines Fogwick gebaut. Mit Nebel. Der ist aus Watte.', en: 'Our model railway club has built a little Fogwick. Fog and all. It\u2019s cotton wool.' },
        { de: 'Bei uns hält wieder ein Nachtzug. Die halbe Stadt bleibt dafür wach. Zugeben tut es keiner.', en: 'A night train stops here again. Half the town stays up for it. Nobody admits it.' },
        { de: 'Die Werkstätten haben mehr Aufträge als Hände. Hätte nie gedacht, dass ich mich mal darüber beschwere.', en: 'The workshops have more orders than hands. Never thought I\u2019d be the one complaining about that.' },
      ],
      gr: [
        { de: 'Heute beide Züge pünktlich. Ich schreibe es auf, das passiert nicht noch mal.', en: 'Both trains on time today. I\u2019m writing it down, it won\u2019t happen twice.' },
        { de: 'Im Bus aus eurer Richtung lag ein Schirm. Er ist im Fundbüro gut aufgehoben. Das ist dort alles.', en: 'Somebody left an umbrella on the bus from your way. It\u2019s safe in our lost-property office. Everything is.' },
        { de: 'Die Werkstätten lassen grüßen. Sie tun es laut.', en: 'The workshops send their regards. They\u2019re loud about it.' },
        { de: 'Heute einen Toaster, zwei Fahrräder und einen Streit repariert. Guter Tag.', en: 'Fixed a toaster, two bicycles and one argument today. Good day.' },
        { de: 'Wieder Ruß auf der Wäsche. Das heißt, die Geschäfte laufen.', en: 'Soot on the washing again. Means business is good.' },
      ] },
    { id: 'thistle', name: 'Thistledown', mayor: 'Agnes Wren', pop0: 45, grow: 1.2, ratio: 0.7, tree: 'eberesche', spec: 'wolle', likes: ['ruhe', 'musik', 'tiere'],
      char: { de: 'Hügeldorf mit Schafen, Strickstube und einem winzigen Radiosender.', en: 'Hill village with sheep, a knitting parlour and a tiny radio station.' },
      first: ['Agnes', 'Amos', 'Ivy', 'Bert', 'Lou', 'Tess'], last: ['Wren', 'Woolley', 'Heath', 'Downs'],   // nicht „Pell“ (Kanon: Thornes Vermesser) und nicht „Milo“ (Kanon: Video Corner)
      beats: [
        { de: 'Hallo aus Thistledown, oben auf dem Hügel. Wir sind wenige, aber wir winken gern.', en: 'Hello from Thistledown, up on the hill. We\u2019re few, but we do like to wave.' },
        { de: 'Die Strickstube hat euch einen Schal gestrickt. Er ist sehr lang. Bei der Kirche haben wir uns verzählt.', en: 'The knitting parlour has made you a scarf. It is very long. We lost count somewhere near the church.' },
        { de: 'Radio Thistledown sendet jetzt jeden Abend eine ganze Stunde. Der Wunschtitel heute geht an Fogwick.', en: 'Radio Thistledown is on the air for a whole hour every evening now. Tonight\u2019s request goes out to Fogwick.' },
        { de: 'Neue Familien ziehen auf den Hügel. Die Schafe haben sich noch keine Meinung gebildet.', en: 'New families are moving up the hill. The sheep have not yet made up their minds.' },
        { de: 'Beim Schurfest war es so voll, dass wir Stühle aus Riverbend leihen mussten. Sie wollen sie zurück.', en: 'The shearing fair was so full we had to borrow chairs from Riverbend. They want them back.' },
        { de: 'Thistledown ist amtlich kein Dorf mehr. Ich habe geweint. Nur ein bisschen, und nur zweimal.', en: 'Thistledown is officially not a village any more. I cried. Only a little, and only twice.' },
      ],
      gr: [
        { de: 'Die Schafe haben heute früh alle in eure Richtung geschaut. Wir wissen auch nicht, warum.', en: 'The sheep were all looking your way this morning. We don\u2019t know why either.' },
        { de: 'Radio Thistledown hat dieselbe Platte zweimal gespielt. Es hat niemanden gestört.', en: 'Radio Thistledown played the same record twice. Nobody minded.' },
        { de: 'Sagt Rosie, die Strickstube hätte gern ihr Muster für den Ortsschild-Wärmer.', en: 'Tell Rosie the knitting parlour would love her pattern for the sign warmer.' },
        { de: 'Ruhiger Tag auf dem Hügel. Fast hätten wir euch da unten gehört.', en: 'Quiet day on the hill. We could very nearly hear you down there.' },
        { de: 'Wir haben die Lämmer gezählt. Dann sind sie weitergelaufen. Morgen zählen wir noch mal.', en: 'We counted the lambs. Then they moved. We\u2019ll count again tomorrow.' },
      ] },
  ];
  const TREES = {   // Talbaum-Arten: eigene Art von Fogwick + je Ort eine
    nebelkiefer: { de: 'Nebelkiefer', en: 'Mist Pine' },
    birke: { de: 'Silberbirke', en: 'Silver Birch' },
    weissdorn: { de: 'Weißdorn', en: 'Hawthorn' },
    eberesche: { de: 'Eberesche', en: 'Rowan' },
  };
  const OWN_TREE = 'nebelkiefer';
  const byId = id => ORTE.find(o => o.id === id);

  // ---------- Texte ----------
  const TX = {
    de: {
      title: 'Nachbarorte', hello: 'Drei Orte rund ums Nebeltal sind eure Nachbarn. Was ihr einander schickt, bringt die Nebelpost in der Nacht.',
      pop: '{n} Einwohner', friend: 'Freundschaft {n} von 5', realNote: 'Jetzt die Stadt von {n} (echter Freund)',
      sendTree: 'Setzling schicken ({g} G)', sendFlower: 'Blume schicken ({g} G)', back: 'Zurück', close: 'Schließen',
      e_lock: 'Die Nachbarn melden sich bald.', e_gold: 'Nicht genug Geld in der Kasse.', e_day: 'Heute hast du schon {n} Geschenke geschickt.', e_town: 'Dorthin hast du heute schon etwas geschickt.', e_real: 'An echte Freunde schickst du Postkarten im Fenster „Nachbarn“.',
      sent: 'Unterwegs nach {t}. Die Antwort kommt mit der Nebelpost.',
      lantern: 'Laternen-Kette ({s})', lanternTxt: 'Fogwick {a} · Nachbarn {b} · Ziel {g}', lanternDone: 'Geschafft! Die Laternen-Girlande liegt jetzt im Baumenü bereit.',
      seasons: ['Frühling', 'Sommer', 'Herbst', 'Winter'],
      pens: 'Brieffreunde', penRow: '{a} schreibt mit {b} aus {t}', noPen: 'Noch keine Brieffreunde.',
      gifts: 'Geschenke', treesN: '{n} Setzlinge warten aufs Pflanzen (Baumenü → Deko)', flowersN: '{n} Blumen wurden dir schon hingelegt',
      post_t: 'Nebelpost aus {t}', card_from: 'Von {m}, {t}:', tree_in: 'Beigelegt: ein Setzling ({b}). Schild: „Gift from {t}“.', flower_in: 'Jemand aus {t} hat eine Blume an {p} gelegt.',
      thanks: 'Danke für dein Geschenk, {name}! Es hat bei uns einen Ehrenplatz bekommen.', gift_in: 'Für dich, {name}: ein Bäumchen von uns. Es mag es, wenn man mit ihm redet.',
      pen_in: ['{a} hat einen Brief von {b} aus {t} bekommen und strahlt.', '{b} aus {t} hat {a} geschrieben. Vier Seiten, eng beschrieben.', '{a} liest den Brief von {b} aus {t} schon zum dritten Mal.', 'Post für {a}: {b} aus {t} hat eine gepresste Blume beigelegt.'],
      lantern_in: '{t} hat heute {n} Laternen für die Kette angezündet.', nebel: 'Etwas Helles schwebt durch den Nebel zum Rathaus. Die Nebelpost ist da.',
      gr: ['Herzliche Grüße von unserer Seite des Nebels! Bei uns ist alles ruhig.', 'Wir haben heute an euch gedacht. Kommt doch mal mit dem Bus vorbei!', 'Unsere Leute erzählen nur Gutes von euch.', 'Der Nebel hing heute bis zu uns herüber. War das ein Gruß von euch?'],
      post_n: 'Nebelpost ({n} Briefe)', postWho: 'Nebelpost',
      inc: 'Gäste aus den Nachbarorten: +{g} G', ledger: 'Nachbarorte', spotDef: 'das Ortsschild',
    },
    en: {
      title: 'Neighbor towns', hello: 'Three towns around the valley are your neighbors. Whatever you send each other, the Fog Post delivers by night.',
      pop: '{n} residents', friend: 'Friendship {n} of 5', realNote: 'Now {n}\u2019s town (a real friend)',
      sendTree: 'Send a sapling ({g} G)', sendFlower: 'Send a flower ({g} G)', back: 'Back', close: 'Close',
      e_lock: 'The neighbors will be in touch soon.', e_gold: 'Not enough money in the treasury.', e_day: 'You\u2019ve already sent {n} gifts today.', e_town: 'You\u2019ve already sent something there today.', e_real: 'Send real friends postcards in the \u201cNeighbors\u201d window.',
      sent: 'On its way to {t}. The reply comes with the Fog Post.',
      lantern: 'Lantern chain ({s})', lanternTxt: 'Fogwick {a} · neighbors {b} · goal {g}', lanternDone: 'Done! The lantern garland is waiting in your build menu.',
      seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
      pens: 'Pen pals', penRow: '{a} writes to {b} in {t}', noPen: 'No pen pals yet.',
      gifts: 'Gifts', treesN: '{n} saplings waiting to be planted (Build menu → Decor)', flowersN: '{n} flowers have been left for you so far',
      post_t: 'Fog Post from {t}', card_from: 'From {m}, {t}:', tree_in: 'Enclosed: a sapling ({b}). Sign: \u201cGift from {t}\u201d.', flower_in: 'Someone from {t} left a flower by {p}.',
      thanks: 'Thank you for the gift, {name}! We\u2019ve given it pride of place.', gift_in: 'For you, {name}: a little tree from our parts. It likes being talked to.',
      pen_in: ['{a} got a letter from {b} in {t} and is beaming.', '{b} from {t} has written to {a}. Four pages, small handwriting.', '{a} is reading the letter from {b} in {t} for the third time.', 'Post for {a}: {b} in {t} enclosed a pressed flower.'],
      lantern_in: '{t} lit {n} lanterns for the chain today.', nebel: 'Something bright drifts through the fog to the town hall. The Fog Post is here.',
      gr: ['Warm greetings from our side of the fog! All quiet here.', 'We thought of you today. Do take the bus over some time!', 'Our folks have only good things to say about your town.', 'The fog reached all the way to us today. Was that a hello from you?'],
      post_n: 'Fog Post ({n} letters)', postWho: 'Fog Post',
      inc: 'Guests from neighbor towns: +{g} G', ledger: 'Neighbor towns', spotDef: 'the town sign',
    },
  };
  const lang = () => (root.LANG === 'en' ? 'en' : 'de');
  const zweiN = f => { const o = root.LANG; try { root.LANG = 'de'; const de = f(); root.LANG = 'en'; return { de, en: f() }; } finally { root.LANG = o; } };   /* LW3-9: Text in beiden Sprachen */
  const tx = (k, o) => { let s = TX[lang()][k]; if (s == null) s = TX.de[k]; if (s == null) s = k; if (typeof s !== 'string') return s; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const loc = o => (o && typeof o === 'object' ? (o[lang()] || o.de) : String(o == null ? '' : o));
  const fill = (s, o) => { s = String(s == null ? '' : s); for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const quo = s => (lang() === 'en' ? ' \u201c' + s + '\u201d' : ' „' + s + '“');   // EN mit englischen Anführungszeichen
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (Number.isFinite(v) ? v : d);
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

  // ---------- Zufall (deterministisch je Spielstand + Tag → testbar, kein Umspringen beim Neuladen) ----------
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const R = (S, salt) => rng(hash((S.nb.seed | 0) + '|' + (S.day | 0) + '|' + salt));

  // ---------- Speicherformat + Migration ----------
  // S.nb = { v, seed, towns:[{id,pop,lv,rel,kind:'fake'|'real',real,card,since}], inbox:[{id,from,k,due,d}], trees:[{sp,from,d}],
  //          flowers:{n,last}, pen:[{pid,town,b,n,last}], lantern:{s,mine,theirs,goal,done}, sent:{day,to:[]}, bud:{day,used}, stat:{cards,gifts,letters} }
  function fresh(S) {
    return { v: V, seed: (hash(String(Date.now()) + Math.random()) % 1e9) | 0,
      towns: ORTE.map(o => ({ id: o.id, pop: o.pop0, lv: 0, rel: 10, kind: 'fake', real: null, card: -99, since: num(S && S.day, 0) })),
      inbox: [], trees: [], flowers: { n: 0, last: -1 }, pen: [], lantern: { s: -1, mine: 0, theirs: 0, goal: CFG.lanternGoal, done: 0, fest: -1, fu: -1 },
      sent: { day: -1, to: [] }, bud: { day: -1, used: 0 }, stat: { cards: 0, gifts: 0, letters: 0 }, hello: 0 };
  }
  function cleanReal(r) {
    if (!r || typeof r !== 'object' || typeof r.sid !== 'string' || !/^[a-z0-9-]{6,40}$/i.test(r.sid)) return null;   // Stufe 1: 10 Zeichen, Stufe 2: UUID mit Bindestrichen
    return { sid: r.sid.toLowerCase(), n: clip(r.n, 16), t: clip(r.t, 24), pop: clamp(num(r.pop, 0) | 0, 0, 100000), has: Array.isArray(r.has) ? r.has.filter(x => typeof x === 'string').slice(0, 60) : [], d: num(r.d, 0) };
  }
  function migrate(S) {
    if (!S || typeof S !== 'object') return null;
    let nb = S.nb; if (!nb || typeof nb !== 'object' || Array.isArray(nb)) nb = S.nb = fresh(S);
    const f = fresh(S);
    if (!Number.isFinite(nb.seed)) nb.seed = f.seed;
    // Orte: genau die drei bekannten, in fester Reihenfolge; Unbekanntes fällt weg, Fehlendes kommt dazu
    const old = Array.isArray(nb.towns) ? nb.towns : [];
    nb.towns = ORTE.map(o => { const t = old.find(x => x && x.id === o.id) || {}; const real = t.kind === 'real' ? cleanReal(t.real) : null;
      return { id: o.id, pop: clamp(num(t.pop, o.pop0) | 0, 10, 100000), lv: clamp(num(t.lv, 0) | 0, 0, LV.length - 1), rel: clamp(num(t.rel, 10), 0, 100), kind: real ? 'real' : 'fake', real, card: num(t.card, -99), since: num(t.since, num(S.day, 0)) }; });
    nb.inbox = (Array.isArray(nb.inbox) ? nb.inbox : []).filter(x => x && typeof x === 'object' && byId(x.from) && ['karte', 'setzling', 'blume', 'brief', 'laterne', 'dank'].includes(x.k) && Number.isFinite(x.due)).slice(-CFG.inboxMax);
    nb.trees = (Array.isArray(nb.trees) ? nb.trees : []).filter(x => x && TREES[x.sp]).map(x => ({ sp: x.sp, from: byId(x.from) ? x.from : 'riverbend', t: clip(x.t, 24), d: num(x.d, 0) })).slice(-CFG.treesMax);
    nb.flowers = nb.flowers && typeof nb.flowers === 'object' ? { n: clamp(num(nb.flowers.n, 0) | 0, 0, 1e6), last: num(nb.flowers.last, -1) } : f.flowers;
    const ids = new Set((S.people || []).map(p => p && p.id));
    nb.pen = (Array.isArray(nb.pen) ? nb.pen : []).filter(x => x && byId(x.town) && ids.has(x.pid)).map(x => ({ pid: x.pid, town: x.town, b: clip(x.b, 32), n: num(x.n, 0) | 0, last: num(x.last, 0) }));
    const L = nb.lantern && typeof nb.lantern === 'object' ? nb.lantern : f.lantern;
    nb.lantern = { s: num(L.s, -1), mine: clamp(num(L.mine, 0), 0, 1e6), theirs: clamp(num(L.theirs, 0), 0, 1e6), goal: CFG.lanternGoal, done: L.done ? 1 : 0, fest: num(L.fest, -1), fu: num(L.fu, -1) };
    nb.sent = nb.sent && Array.isArray(nb.sent.to) ? { day: num(nb.sent.day, -1), to: nb.sent.to.filter(byId) } : f.sent;
    nb.bud = nb.bud && typeof nb.bud === 'object' ? { day: num(nb.bud.day, -1), used: Math.max(0, num(nb.bud.used, 0)) } : f.bud;
    nb.stat = nb.stat && typeof nb.stat === 'object' ? { cards: num(nb.stat.cards, 0), gifts: num(nb.stat.gifts, 0), letters: num(nb.stat.letters, 0) } : f.stat;
    nb.hello = nb.hello ? 1 : 0; nb.lastQ = num(nb.lastQ, -99);
    nb.v = V;
    return nb;
  }

  // ---------- Helfer ----------
  const myPop = S => (Array.isArray(S.people) ? S.people.length : 0);
  const lvOf = pop => { let l = 0; for (let i = 0; i < LV.length; i++) if (pop >= LV[i]) l = i; return l; };
  const seasonOf = S => { try { const c = root.G && root.G.calendar && root.G.calendar(); if (c && Number.isFinite(c.season)) return c.season; } catch (e) { /* egal */ } return Math.floor(num(S.day, 0) / 12) % 4; };
  const seasonKey = S => Math.floor(num(S.day, 0) / 48) * 4 + seasonOf(S);   // eindeutig je Jahr+Jahreszeit (48 Tage = 1 Spieljahr)
  const unlocked = S => !!(S && S.flags && S.flags.kapEnd);   // story.js chapterEnd(): F.kapEnd = 1 (Kapitel 1 geschafft)
  const tName = t => (t.kind === 'real' && t.real ? t.real.t : byId(t.id).name);
  const nightNow = S => { const h = num(S.time, 0) * 24; return h >= CFG.nightFrom || h < CFG.nightTo; };
  let seq = 0;
  const qid = () => (Date.now() % 1e9).toString(36) + (seq++ % 1000).toString(36);
  function queue(S, from, k, d, delay) {   // in die Nebelpost legen: kommt in der nächsten Nacht (frühestens nach „delay“ Tagen)
    const nb = S.nb, due = Math.floor(num(S.day, 0) + (delay || 0)) + CFG.nightFrom / 24;
    nb.inbox.push({ id: qid(), from, k, due, d: d || {} }); while (nb.inbox.length > CFG.inboxMax) nb.inbox.shift();
  }

  // ---------- Ertrags-Deckel (gemeinsam für Nachbarorte + Partnerstädte aus besuch.js + später Server-Gutschriften) ----------
  function cap(S) { const bk = S.lastBk || {}; const inc = Math.max(0, num(bk.rent, 0) + num(bk.biz, 0)); return Math.max(CFG.capMin, Math.round(inc * CFG.capPct)); }
  function budget(S) { migrate(S); const b = S.nb.bud; if (b.day !== (S.day | 0)) { b.day = S.day | 0; b.used = 0; } return Math.max(0, cap(S) - b.used); }
  function spend(S, g) { const left = budget(S), x = Math.max(0, Math.min(left, Math.round(num(g, 0)))); S.nb.bud.used += x; return x; }
  function book(S, g, key) {
    if (!g) return; S.gold = num(S.gold, 0) + g;
    try { const Ld = S.ledger; for (const k of ['today', 'month']) if (Ld && Ld[k]) Ld[k][key] = (Ld[k][key] || 0) + g; } catch (e) { /* egal */ }
  }
  function guestRaw(S) {   // roher Gäste-Ertrag je erfundenem Ort (echte Freunde zahlt besuch.js)
    const me = myPop(S);
    return S.nb.towns.filter(t => t.kind === 'fake').map(t => ({ id: t.id, g: Math.min(CFG.townCap, Math.round(0.12 * Math.min(me, t.pop) + 0.15 * t.rel)) }));
  }

  // ---------- Tageswechsel ----------
  function day(S) {
    const nb = migrate(S); if (!nb) return { events: [], gold: 0 }; const ev = [];
    if (!unlocked(S)) return { events: ev, gold: 0 };
    const me = myPop(S);
    if (!nb.hello) { nb.hello = 1; for (const t of nb.towns) if (t.kind === 'fake') { queue(S, t.id, 'karte', { beat: 0 }, 0); t.card = S.day; } }
    // 1) Wachsen: Ziel = eigene Größe × Verhältnis des Ortes, langsam (höchstens ~4 % am Tag), nie schrumpfen
    for (const t of nb.towns) {
      if (t.kind !== 'fake') continue; const o = byId(t.id), r = R(S, 'g' + t.id)();
      const target = Math.max(o.pop0, me * o.ratio), step = Math.max(0, Math.min(Math.ceil(t.pop * 0.04 * o.grow), Math.round((target - t.pop) * 0.12 * (0.7 + 0.6 * r))));
      t.pop += step; const lv = lvOf(t.pop);
      if (lv > t.lv && S.day - t.card >= 2) { t.lv++; queue(S, t.id, 'karte', { beat: t.lv }, 0); t.card = S.day; ev.push({ k: 'wachsen', town: t.id, lv: t.lv }); }   // PRUEFUNG: immer nur eine Stufe, nie am Tag einer anderen Karte (sonst kam Marrow in der ersten Nacht doppelt)
    }
    // 2) Gelegentliche Post je Ort (Gruß, Setzling, Blume)
    // höchstens EIN neuer Brief je Tag aus allen Orten zusammen und danach 1 Tag Pause (Stufen-Karten zählen mit)
    let wrote = ev.some(e => e.k === 'wachsen') || !!nb.inbox.length || num(S.day, 0) - num(nb.lastQ, -99) < 2; const w0 = wrote;
    const order = nb.towns.slice().sort((x, y) => R(S, 'o' + x.id)() - R(S, 'o' + y.id)());
    for (const t of order) {
      if (wrote || t.kind !== 'fake' || S.day - t.card < 2) continue; const r = R(S, 'p' + t.id);
      if (r() < 1 / CFG.cardEvery) { wrote = true; const x = r(); const k = x < 0.15 && t.rel >= 20 ? 'setzling' : x < 0.5 ? 'blume' : 'karte'; queue(S, t.id, k, k === 'karte' ? { greet: (r() * 5) | 0 } : {}, 0); t.card = S.day; }
    }
    // 3) Brieffreunde anlegen/schreiben
    penpals(S); for (const p of nb.pen) { if (!wrote && S.day - p.last >= CFG.penEvery && R(S, 'b' + p.pid)() < 0.5) { queue(S, p.town, 'brief', { pid: p.pid }, 0); p.last = S.day; wrote = true; } }
    if ((wrote && !w0) || ev.some(e => e.k === 'wachsen')) nb.lastQ = S.day | 0;
    // 4) Laternen-Kette: neue Jahreszeit → neues Ziel; Nachbarn zünden täglich ein paar an
    const sk = seasonKey(S), L = nb.lantern; if (L.s !== sk) { L.s = sk; L.mine = 0; L.theirs = 0; L.done = 0; }
    if (!L.done) { const n = nb.towns.filter(t => t.kind === 'fake').reduce((a, t) => a + 1 + Math.floor(R(S, 'l' + t.id)() * 2), 0); L.theirs += n; if (n) ev.push({ k: 'laterne', n });
      L.mine += ownLanterns(S); lanternCheck(S, ev); }
    // 5) Gäste-Ertrag (gedeckelt)
    const raw = guestRaw(S).reduce((a, x) => a + x.g, 0), g = spend(S, raw); book(S, g, 's_l_nachbar'); if (g) ev.push({ k: 'gaeste', g });
    return { events: ev, gold: g };
  }
  // eigene Laternen ohne fremde Haken: Straßenlaternen/Lichter (Gebäude lamp, licht) + ein Fest seit gestern (tick() merkt S.fest)
  const LAMP = ['lamp', 'licht'];
  function ownLanterns(S) {
    const L = S.nb.lantern; let n = Math.min(CFG.lampMax, (S.b || []).filter(b => b && LAMP.includes(b.t) && !b.closed).length);
    if (L.fest >= num(S.day, 0) - 1 && L.fu !== L.fest) { L.fu = L.fest; n += CFG.festLanterns; }
    return n;
  }
  function festSeen(S) { const nb = migrate(S); if (nb && S.fest) nb.lantern.fest = num(S.day, 0) | 0; }
  function lanternCheck(S, ev) {
    const L = S.nb.lantern; if (L.done || L.mine + L.theirs < L.goal) return false;
    L.done = 1; S.flags = S.flags || {}; S.flags['nb_laterne_' + L.s] = 1; S.flags.nb_laterne = (S.flags.nb_laterne || 0) + 1;   // Belohnung: Deko freigeschaltet (Baumenü fragt S.flags.nb_laterne)
    if (ev) ev.push({ k: 'laterneFertig', s: L.s }); return true;
  }
  // eigene Laternen (Haken: Fest/Laternen-Deko/Abendspaziergang rufen NACHBAR.lantern(S, n))
  function lantern(S, n) { const nb = migrate(S); if (!nb || !unlocked(S)) return 0; const L = nb.lantern; if (L.s !== seasonKey(S)) { L.s = seasonKey(S); L.mine = 0; L.theirs = 0; L.done = 0; } if (L.done) return 0; const x = clamp(num(n, 0) | 0, 0, 20); L.mine += x; const ev = []; lanternCheck(S, ev); return ev.length ? 2 : x ? 1 : 0; }

  // ---------- Brieffreunde: je Ort höchstens 1, Erwachsene mit passendem Interesse ----------
  function penpals(S) {
    const nb = S.nb, people = Array.isArray(S.people) ? S.people : [], taken = new Set(nb.pen.map(p => p.pid));
    nb.pen = nb.pen.filter(p => people.some(q => q && q.id === p.pid && q.st !== 'tot'));
    for (const t of nb.towns) {
      if (t.kind !== 'fake' || nb.pen.some(p => p.town === t.id) || S.day - t.since < 3) continue; const o = byId(t.id), r = R(S, 'pp' + t.id);
      const cand = people.filter(p => p && !taken.has(p.id) && num(p.age, 30) >= 12 && p.st !== 'away' && p.st !== 'tot' && !p.main);
      if (!cand.length) continue; const score = p => (p.interests || []).filter(i => o.likes.includes(i)).length; cand.sort((a, b) => score(b) - score(a) || a.id - b.id);
      const p = cand[Math.floor(r() * Math.min(3, cand.length))], b = o.first[Math.floor(r() * o.first.length)] + ' ' + o.last[Math.floor(r() * o.last.length)];
      nb.pen.push({ pid: p.id, town: t.id, b, n: 0, last: S.day }); taken.add(p.id);
    }
  }

  // ---------- Eigene Geschenke schicken ----------
  function sendGift(S, townId, kind) {
    const nb = migrate(S); if (!nb) return { err: 'e_lock' }; if (!unlocked(S)) return { err: 'e_lock' };
    const t = nb.towns.find(x => x.id === townId), cost = CFG.giftCost[kind]; if (!t || cost == null) return { err: 'e_lock' };
    if (t.kind === 'real') { const r = transport.send && transport.name !== 'offline' ? transport.send({ to: t.real.sid, k: kind }) : null; return r ? { ok: 1, pending: r } : { err: 'e_real' }; }
    if (nb.sent.day !== (S.day | 0)) nb.sent = { day: S.day | 0, to: [] };
    if (nb.sent.to.length >= CFG.giftsPerDay) return { err: 'e_day' }; if (nb.sent.to.includes(townId)) return { err: 'e_town' };
    if (num(S.gold, 0) < cost) return { err: 'e_gold' };
    S.gold -= cost; try { const Ld = S.ledger; for (const k of ['today', 'month']) if (Ld && Ld[k]) Ld[k].s_l_nachbar = (Ld[k].s_l_nachbar || 0) - cost; } catch (e) { /* egal */ }
    nb.sent.to.push(townId); nb.stat.gifts++; t.rel = clamp(t.rel + (kind === 'setzling' ? 8 : 5), 0, 100);
    if (kind === 'setzling') queue(S, townId, 'setzling', { dank: 1 }, 1);   // Setzling gegen Setzling: ihr Dank bringt ihre Baumart mit (Sammelreiz ohne Druck)
    else queue(S, townId, 'dank', { k: kind }, 1);                            // Dank kommt in der nächsten Nacht
    return { ok: 1 };
  }

  // ---------- Nebelpost: nachts zustellen ----------
  // Gibt zugestellte Einträge zurück ({from,k,title,lines}); Wirkung ist schon gebucht. Glue legt sie ins Postfach + NEWS-Stapel.
  function deliver(S, force) {
    const nb = migrate(S); if (!nb || (!force && !nightNow(S))) return [];
    const now = num(S.day, 0) + num(S.time, 0), out = [], keep = [];
    for (const x of nb.inbox) { if (x.due <= now || force) out.push(x); else keep.push(x); }
    nb.inbox = keep; const res = [];
    for (const x of out) { const r = apply(S, x); if (r) res.push(r); }
    return res;
  }
  function apply(S, x) {
    const nb = S.nb, t = nb.towns.find(y => y.id === x.from), o = byId(x.from); if (!t || !o) return null;
    const tn = tName(t), name = playerName(), lines = [], real = t.kind === 'real' && t.real, who = real ? t.real.n : o.mayor; let ic = 'brief';
    const sp = real ? Object.keys(TREES).filter(k => k !== OWN_TREE)[hash(t.real.sid) % 3] : o.tree;   // echte Freunde: Baumart fest aus ihrer Stadt-Kennung
    const grPool = !real && Array.isArray(o.gr) && o.gr.length ? o.gr.map(loc) : tx('gr');   // erfundener Ort: eigene Grüße; echter Freund: allgemeine
    if (x.k === 'karte') { const txt = x.d && Number.isFinite(x.d.beat) ? loc(o.beats[clamp(x.d.beat, 0, o.beats.length - 1)]) : grPool[Math.abs((x.d && x.d.greet) | 0) % grPool.length]; lines.push(tx('card_from', { m: who, t: tn }) + quo(txt)); nb.stat.cards++; t.rel = clamp(t.rel + 1, 0, 100); }
    else if (x.k === 'setzling') { nb.trees.push({ sp, from: o.id, t: tn, d: S.day | 0 }); while (nb.trees.length > CFG.treesMax) nb.trees.shift(); lines.push(tx('card_from', { m: who, t: tn }) + quo(pN(tx(x.d && x.d.dank ? 'thanks' : 'gift_in', { name })))); lines.push(tx('tree_in', { b: loc(TREES[sp]), t: tn })); ic = 'blume'; }
    else if (x.k === 'blume') { nb.flowers.n++; nb.flowers.last = S.day | 0; lines.push(tx('flower_in', { t: tn, p: spotName(S) })); ic = 'blume'; for (const p of S.people || []) if (p && Number.isFinite(p.mood)) p.mood = Math.min(10, p.mood + 0.1); }
    else if (x.k === 'dank') { lines.push(tx('card_from', { m: who, t: tn }) + quo(pN(tx('thanks', { name })))); }
    else if (x.k === 'brief') { const pp = nb.pen.find(y => y.pid === (x.d && x.d.pid)), p = pp && (S.people || []).find(q => q && q.id === pp.pid); if (!p) return null;
      pp.n++; nb.stat.letters++; if (Number.isFinite(p.mood)) p.mood = Math.min(10, p.mood + 0.3); memo(S, p, pp, tn); { const pv = tx('pen_in'); lines.push(fill(Array.isArray(pv) ? pv[(pp.n - 1) % pv.length] : pv, { a: p.first, b: pp.b, t: tn })); } ic = 'brief'; }
    else return null;
    return { from: o.id, k: x.k, ic, who, title: tx('post_t', { t: tn }), tl: zweiN(() => tx('post_t', { t: tn })), lines };   /* LW3-9: tl = Stapel-Zeile zweisprachig */
  }
  const MEMTX = { de: { s_m_brieffreund: 'Brief vom Brieffreund aus {th} bekommen', s_th_nb_real: 'einer Partnerstadt' }, en: { s_m_brieffreund: 'got a letter from a pen pal in {th}', s_th_nb_real: 'a partner town' } };
  for (const o of ORTE) { MEMTX.de['s_th_nb_' + o.id] = o.name; MEMTX.en['s_th_nb_' + o.id] = o.name; }
  function memo(S, p, pp, tn) {   // Akte: Brieffreund-Eintrag (people.js-Format {d,h,k,...}); doppelt am selben Tag wird übersprungen
    if (!Array.isArray(p.mem)) return; const d = num(S.day, 0) | 0;
    // sim.js memText: Schlüssel s_m_brieffreund, {th} = t('s_th_' + m.th) → Ortsname (I18N-Zeilen setzt init()); m.w bleibt leer (wäre eine Personen-Nr.)
    if (p.mem.some(m => m && m.k === 'brieffreund' && m.d === d)) return; p.mem.push({ d, h: 8, k: 'brieffreund', th: pp.town === 'real' ? 'nb_real' : 'nb_' + pp.town, pal: pp.b }); if (p.mem.length > 14) p.mem.shift();
  }
  function playerName() { try { const p = root.player && root.player(); if (p && p.name) return clip(p.name, 16); } catch (e) { /* egal */ } return '{name}'; }   // K3-P1: kein Ersatzwort; pN() lässt die Anrede ohne Namen weg (wie i18n.js)
  const pN = s => (root.pName ? root.pName(s) : String(s).split(', {name}').join('').split('{name}').join(''));   // Kanon: nie ein Titel als Anrede; Ersatz ohne Namen „Liebes“ / “dear”
  function spotName(S) {   // „schönster Ort“: größter Park/Teich/Platz, sonst Brunnen
    try { for (const k of ['pond', 'park', 'square', 'brunnen']) { const b = (S.b || []).find(x => x && x.t === k && !x.closed); if (b) { const n = root.G && root.G.name ? root.G.name(b.t) : ''; if (n && n !== 's_b_' + k) return n; } } } catch (e) { /* egal */ }   // sim.js: G.name = t('s_b_' + typ)
    return tx('spotDef');
  }

  const GREET_N = TX.de.gr.length;   // Server-Gruß 0..GREET_N-1 (supabase-schema.sql: postcards.greet)
  // Ein Sammel-Brief je Nacht (statt einem Brief je Sendung)
  function bundle(res) {
    if (!res || !res.length) return null; if (res.length === 1) return Object.assign({}, res[0]);
    const lines = []; for (const r of res) for (const l of r.lines) lines.push(l);
    return { from: res[0].from, k: 'sammel', ic: res.some(r => r.k === 'brief') ? 'brief' : res[0].ic, who: tx('postWho'), title: tx('post_n', { n: res.length }), tl: zweiN(() => tx('post_n', { n: res.length })), lines, n: res.length };   /* LW3-9 */
  }
  // Postfach-Schutz: höchstens CFG.postMax Nebelpost-Briefe; ältere Nebelpost geht zuerst. Ist das Postfach (40) trotzdem voll,
  // kommt der Brief nur in den Glocken-Stapel – sim.js postAdd würde sonst den ältesten (evtl. ungelesenen Story-)Brief löschen.
  function postSlot(S) {
    const P = Array.isArray(S.post) ? S.post : (S.post = []), nbPosts = () => P.filter(x => x && x.nb);
    while (nbPosts().length >= CFG.postMax) { const o = nbPosts().sort((a, b) => (b.read | 0) - (a.read | 0) || (a.id | 0) - (b.id | 0))[0]; P.splice(P.indexOf(o), 1); }
    if (P.length >= 40) { const o = nbPosts()[0]; if (o) P.splice(P.indexOf(o), 1); }
    return P.length < 40;
  }

  // ---------- Echter Freund ersetzt einen erfundenen Ort ----------
  // real = Zusammenfassung wie besuch.js summary(): { sid, n, t, pop, has, d }. Gibt die belegte Orts-Id zurück.
  function link(S, townId, real) {
    const nb = migrate(S); const r = cleanReal(real); if (!nb || !r) return null;
    const ex = nb.towns.find(t => t.kind === 'real' && t.real && t.real.sid === r.sid); if (ex) { ex.real = r; return ex.id; }
    const t = (townId && nb.towns.find(x => x.id === townId && x.kind === 'fake')) || nb.towns.filter(x => x.kind === 'fake').sort((a, b) => a.rel - b.rel)[0];
    if (!t) return null; t.kind = 'real'; t.real = r; nb.pen = nb.pen.filter(p => p.town !== t.id); nb.inbox = nb.inbox.filter(x => x.from !== t.id); return t.id;
  }
  function unlink(S, sidOrTown) {
    const nb = migrate(S); if (!nb) return false; const t = nb.towns.find(x => x.id === sidOrTown || (x.real && x.real.sid === sidOrTown)); if (!t || t.kind !== 'real') return false;
    t.kind = 'fake'; t.real = null; return true;   // der erfundene Ort ist mit seinem alten Stand wieder da
  }
  // Transport-Schnittstelle (Stufe 2): { name, send({to,k}) → Promise|id, poll() → Promise<[{from_sid,k,d}]> }. Offline: nichts verlassen das Gerät.
  let transport = { name: 'offline', send: null, poll: null };
  function setTransport(t) { transport = t && typeof t === 'object' ? t : { name: 'offline', send: null, poll: null }; }
  // Server-Post (Stufe 2) einreihen: der Server hat Limits/Geld schon geprüft; hier nur Form prüfen und als Nebelpost zustellen.
  function receive(S, items) {
    const nb = migrate(S); if (!nb || !Array.isArray(items)) return 0; let n = 0;
    for (const it of items.slice(0, 10)) {
      const sid = it && typeof it.from_sid === 'string' ? it.from_sid.toLowerCase() : '', t = sid && nb.towns.find(x => x.kind === 'real' && x.real && x.real.sid === sid); if (!t) continue;
      if (it.k === 'laterne') { const L = nb.lantern; if (!L.done) { L.theirs += 1; lanternCheck(S, null); } n++; continue; }   // Laterne für die Kette: zählt sofort, kein Brief
      if (!['karte', 'setzling', 'blume'].includes(it.k)) continue; queue(S, t.id, it.k, { greet: clamp(num(it.greet, 0) | 0, 0, GREET_N - 1) }, 0); n++; }
    return n;
  }

  // ---------- Ansicht (Liste scrollt; nutzt Holz-&-Papier-Klassen aus besuch.js „nx-card“) ----------
  function viewModel(S) {
    const nb = migrate(S), L = nb.lantern;
    return {
      locked: !unlocked(S),
      towns: nb.towns.map(t => { const o = byId(t.id); return { id: t.id, real: t.kind === 'real', name: tName(t), mayor: t.kind === 'real' ? t.real.n : o.mayor, pop: t.kind === 'real' ? t.real.pop : t.pop, hearts: Math.min(5, Math.floor(t.rel / 20)), char: loc(o.char), tree: loc(TREES[o.tree]) }; }),
      lantern: { a: Math.round(L.mine), b: Math.round(L.theirs), goal: L.goal, done: !!L.done, season: tx('seasons')[seasonOf(S)] },
      pen: nb.pen.map(p => { const q = (S.people || []).find(x => x && x.id === p.pid), t = nb.towns.find(x => x.id === p.town); return q && t ? { a: q.first, b: p.b, t: tName(t) } : null; }).filter(Boolean),
      trees: nb.trees.length, flowers: nb.flowers.n,
    };
  }
  function html(S) {
    const m = viewModel(S), c = CFG.giftCost; let h = '<h3>' + esc(tx('title')) + '</h3><p>' + esc(tx('hello', { name: playerName() })) + '</p><div class="nx-l">';
    for (const t of m.towns) {
      h += '<div class="nx-fr nb-t"><div><b>' + esc(t.name) + ' · ' + esc(t.mayor) + '</b><small class="nx-of">' + esc(t.real ? tx('realNote', { n: t.mayor }) : t.char) + '</small><small>' + esc(tx('pop', { n: t.pop })) + ' · ' + esc(tx('friend', { n: t.hearts })) + '</small></div></div>';
      if (!t.real && !m.locked) h += '<div class="nx-c nb-g"><button data-nb="' + t.id + '|setzling">' + esc(tx('sendTree', { g: c.setzling })) + '</button><button data-nb="' + t.id + '|blume">' + esc(tx('sendFlower', { g: c.blume })) + '</button></div>';
    }
    if (m.locked) h += '<p class="nx-s">' + esc(tx('e_lock')) + '</p>';
    const pct = Math.min(100, Math.round(100 * (m.lantern.a + m.lantern.b) / m.lantern.goal));
    h += '<h4>' + esc(tx('lantern', { s: m.lantern.season })) + '</h4><div class="nb-bar" style="height:12px;border:2px solid var(--wood,#8a5228);border-radius:7px;background:#fffaf0;overflow:hidden"><div style="height:100%;width:' + pct + '%;background:#e0a030"></div></div><p class="nx-s">' + esc(m.lantern.done ? tx('lanternDone') : tx('lanternTxt', { a: m.lantern.a, b: m.lantern.b, g: m.lantern.goal })) + '</p>';
    h += '<h4>' + esc(tx('pens')) + '</h4>' + (m.pen.length ? m.pen.map(p => '<p class="nx-s">' + esc(tx('penRow', p)) + '</p>').join('') : '<p class="nx-s">' + esc(tx('noPen')) + '</p>');
    h += '<h4>' + esc(tx('gifts')) + '</h4><p class="nx-s">' + esc(tx('treesN', { n: m.trees })) + '</p><p class="nx-s">' + esc(tx('flowersN', { n: m.flowers })) + '</p>';
    return h + '</div><div class="nx-msg" id="nb-msg"></div><div class="nx-r"><button class="ghost" id="nb-bk">' + esc(tx('back')) + '</button></div>';
  }
  function open() {
    const G = root.G, d = root.document; if (!G || !G.S || !d) return; if (root.BESUCH && root.BESUCH.visiting) return;
    const old = d.getElementById('nx-card'); if (old) old.remove();
    const c = d.createElement('div'); c.id = 'nx-card'; c.className = 'nx-card'; c.innerHTML = html(G.S) + '<button class="ghost nx-x" id="nb-x" aria-label="' + esc(tx('close')) + '">×</button>'; d.body.appendChild(c);
    for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'keyup']) c.addEventListener(e, ev => ev.stopPropagation(), { passive: true });
    c.querySelector('#nb-x').onclick = () => c.remove();
    c.querySelector('#nb-bk').onclick = () => { c.remove(); try { root.BESUCH && root.BESUCH.open ? root.BESUCH.open() : root.ui && root.ui.menu && root.ui.menu(); } catch (e) { /* egal */ } };
    c.querySelectorAll('[data-nb]').forEach(b => { b.onclick = () => { const [id, k] = b.dataset.nb.split('|'), r = sendGift(G.S, id, k), t = G.S.nb.towns.find(x => x.id === id);
      const msg = r.ok ? tx('sent', { t: tName(t) }) : tx(r.err, { n: CFG.giftsPerDay }); try { G.save(); root.ui && root.ui.update && root.ui.update(); } catch (e) { /* egal */ }
      if (r.ok) { try { root.SND && root.SND.play && root.SND.play('brief'); } catch (e) { /* egal */ } open(); const m2 = d.getElementById('nb-msg'); if (m2) { m2.textContent = msg; m2.classList.add('nx-ok'); } } else { const m2 = c.querySelector('#nb-msg'); m2.textContent = msg; } }; });
  }

  // ---------- Glue im Browser ----------
  let nightShown = -1;
  function post(r) {
    const G = root.G; try { if (postSlot(G.S)) G.post.add({ kind: 'info', nb: 1, who: r.who, title: r.title, lines: r.lines }); } catch (e) { /* egal */ }
    try { root.NEWS && root.NEWS.add({ k: 'nebelpost', cat: 'meldung', ic: r.ic, col: 'blau', t: r.tl || r.title /* LW3-9 */, bun: { de: '{n}× Nebelpost', en: '{n}× Fog Post' } }); } catch (e) { /* egal */ }
  }
  // Nebelpost-Hinweis: KEINE echte Wilma (G.wilmaAt würde ihre Wege stören). Nur Ton + Toast, höchstens jede 3. Nacht, nie wenn der Spieler beschäftigt ist.
  // busy = dieselbe Prüfung wie neuigkeiten.js/stadtleben.js (dort je lokal definiert). Eigenes Laternen-Bild später: NACHBAR.onBild = fn.
  const busy = () => { try { const d = root.document; return !!(root.ui && root.ui.open) || !!(root.G.ghost || root.G.tool) || !!(root.STORY && root.STORY.showing) || !!(root.REGIE && root.REGIE.busy) || !!d.getElementById('sfb-panel') || !!d.getElementById('nx-card') || !!(root.LERN && root.LERN.current) || d.body.classList.contains('mo-foto'); } catch (e) { return true; } };
  let lastBild = -99;
  function hint(S) {
    const dd = S.day | 0; if (dd - lastBild < CFG.bildEvery || busy()) return;
    lastBild = dd; try { root.SND && root.SND.play && root.SND.play('brief'); } catch (e) { /* egal */ }
    try { if (typeof API.onBild === 'function') API.onBild(); } catch (e) { /* egal */ }
    toastS(tx('nebel'));
  }
  function tick() {
    const G = root.G; if (!G || !G.S || (root.BESUCH && root.BESUCH.visiting)) return;
    const S = G.S; if (S.fest) festSeen(S);
    if (!nightNow(S) || !S.nb || !S.nb.inbox.length) return;
    const b = bundle(deliver(S)); if (!b) return;
    post(b); hint(S);
    try { G.save(); } catch (e) { /* egal */ }
  }
  // NA26: Talbaum gepflanzt → ältesten wartenden Setzling nehmen (Art = Bild, Schild „Gift from …“); jeden Tag wachsen (1 Stufe je Woche), Girlande = Zahl geschaffter Laternen-Ketten
  const SPIDX = { nebelkiefer: 0, birke: 1, weissdorn: 2, eberesche: 3 };
  function pflanzen(S, b) { const nb = migrate(S); const t = nb && nb.trees.shift(); if (t) { b.v = SPIDX[t.sp] | 0; b.nbSp = t.sp; b.schild = t.sp === OWN_TREE ? 'Fogwick' : 'Gift from ' + t.t; } else b.v = 0; b.lv = 1;
    try { root.VIEW && root.VIEW.changed('b', b); } catch (e) { /* egal */ } try { root.G.save(); } catch (e) { /* egal */ } }
  function wachsen(S) { for (const b of S.b || []) { if (!b) continue; let lv = 0; if (b.t === 'talbaum') lv = Math.min(4, 1 + Math.floor(Math.max(0, (S.day | 0) - (b.built | 0)) / 7)); else if (b.t === 'girlande') lv = clamp((S.flags && S.flags.nb_laterne) | 0, 1, 4); else continue;
      if (lv !== (b.lv | 0)) { b.lv = lv; try { root.VIEW && root.VIEW.changed('b', b); } catch (e) { /* egal */ } } } }
  const toastS = s => { try { root.ui && root.ui.toast && root.ui.toast(s); } catch (e) { /* egal */ } };
  function init() {
    const G = root.G; if (!G || !G.started || !G.S) return setTimeout(init, 300); if (root.BESUCH && root.BESUCH.visiting) return;
    migrate(G.S);
    try { if (root.I18N) { root.I18N.de.s_l_nachbar = TX.de.ledger; root.I18N.en.s_l_nachbar = TX.en.ledger; Object.assign(root.I18N.de, MEMTX.de); Object.assign(root.I18N.en, MEMTX.en); } } catch (e) { /* egal */ }
    try { G.on('event', e => { if (e && e.type === 'built' && e.b && e.b.t === 'talbaum') pflanzen(G.S, e.b); if (e && (e.type === 'day' || (e.type === 'built' && e.b && e.b.t === 'girlande'))) wachsen(G.S); }); } catch (e) { /* NA26 */ }
    try { G.on('event', e => { if (e && e.type === 'day') { if (root.BESUCH && root.BESUCH.visiting) return; day(G.S); } }); } catch (e) { /* egal */ }   // Ertrag steht in der Bilanz – kein eigener Toast
    setInterval(() => { try { tick(); } catch (e) { /* egal */ } }, 2000);
  }

  const API = { V, CFG, ORTE, TREES, OWN_TREE, LV, TX, migrate, fresh, day, deliver, sendGift, lantern, penpals, link, unlink, receive, setTransport, get transport() { return transport.name; },
    cap, budget, spend, guestRaw, unlocked, seasonKey, viewModel, html, open, init, _apply: apply, bundle, postSlot, festSeen, ownLanterns, GREET_N, MEMTX, onBild: null };
  root.NACHBAR = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else if (root.document) init();
})(typeof window !== 'undefined' ? window : globalThis);
