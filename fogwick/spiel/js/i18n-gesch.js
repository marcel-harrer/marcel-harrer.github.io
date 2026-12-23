// Fogwick – Texte „Versteckte Geschichten“ (Etappe 1: Bach, Laterne, Angler). DE + EN (Englisch ist Original). // GESCH
// Hinweise H1–H3 und Auflösungs-Sätze unverändert aus „Versteckte Geschichten Konzept.md“ (Fable-Texte, nicht umschreiben).
// Eigene kurze Oberflächen-Texte (Chip, Gewohnheit, Album, Postkarte, Erinnerung) am Ende. {name} = Spielername (pName), {n} = Vorname der Person.
(() => {
const T = {
  de: {
    // 1 · Das Rindenschiffchen
    g_bach_t: 'Das Rindenschiffchen',
    g_bach_h1: 'Ich schau nur dem Wasser nach. Viel zu schauen gibt es ja nicht mehr.',
    g_bach_h2: 'Als Bub hab ich an der Mühle Schiffchen aus Rinde eingesetzt und bin nebenhergerannt. Bis zur Bank am Fluss.',
    g_bach_h3: 'Hier hört der Bach einfach auf, {name}. Bäume, Wiese, und drüben geht er weiter. Ein Bach gehört an einem Stück.',
    g_bach_ende: 'Es ist angekommen. Sechzig Jahre zu spät, aber es ist angekommen.',
    g_bach_ort: 'am Bach', g_bach_and: 'Bark Boat Landing',
    // 3 · Zwanzig vor zehn
    g_laterne_t: 'Zwanzig vor zehn',
    g_laterne_h1: 'Ich warte auf nichts. Ich notiere nur.',
    g_laterne_h2: 'Jeden Abend um zwanzig vor zehn flackert sie. Dreimal. Die anderen Laternen nie.',
    g_laterne_h3: 'Ich glaube, sie hat es schwer, so allein im Nebel. Wenn hier wer sitzen bliebe, {name} … Ich stehe ja nur.',
    g_laterne_ende: 'Ruhig. Wer immer da vorbeikommt, mag es, wenn jemand da ist.',
    g_laterne_ort: 'an der Laterne', g_laterne_and: 'Last Page',
    // 13 · Der Angler ohne Haken
    g_angler_t: 'Der Angler ohne Haken',
    g_angler_h1: 'Beißen tut nichts. Macht nichts.',
    g_angler_h2: 'Vom Ufer fängt man hier nur Schilf. Die Großen stehen draußen, wo es tief wird.',
    g_angler_h3: 'Mein Vater hatte einen Steg, drei Bretter lang. Vom Ende aus hat er nie leer heimgetragen.',
    g_angler_ende: 'Größe 43. Den hänge ich auf. Der Fisch darf wieder rein.',
    g_angler_ort: 'am See', g_angler_and: 'The Boot',
    // Oberfläche
    g_frage: 'Was machst du hier?',
    g_tut_bach: 'schaut dem Wasser nach', g_tut_laterne: 'steht an der Laterne, Notizbuch in der Hand', g_tut_angler: 'angelt am Ufer', g_tut_angler2: 'angelt vom Steg', g_tut_froh: 'strahlt übers ganze Gesicht',
    g_gew: 'Gewohnheit:', g_gew_z: '{z} {o}',
    g_z0: 'frühmorgens', g_z1: 'morgens', g_z2: 'vormittags', g_z3: 'nachmittags', g_z4: 'abends', g_z5: 'spätabends', g_z6: 'nachts',
    g_album: 'Geschichten der Stadt', g_zaehl: '{n} von ?', g_zaehl_alle: '{n} von {m}',
    g_alb_kopf: '{t} · {n}', g_alb_fuss: '{d}',
    g_karte_t: 'Jemand hat dir eine Karte dagelassen', g_karte_gruss: '– {n}',
    g_sagt: '{n}: „{s}“',
    s_m_gesch_bach: 'hat am Bach ein Schiffchen bis zum Fluss treiben sehen – dank {n}',
    s_m_gesch_laterne: 'sitzt abends auf der Bank an der Laterne – dank {n}',
    s_m_gesch_angler: 'angelt jetzt vom Steg aus – dank {n}',
    s_m_gesch_bach_0: 'hat am Bach ein Schiffchen bis zum Fluss treiben sehen', s_m_gesch_laterne_0: 'sitzt abends auf der Bank an der Laterne', s_m_gesch_angler_0: 'angelt jetzt vom Steg aus',
  },
  en: {
    g_bach_t: 'The Bark Boat',
    g_bach_h1: 'Just watching the water go. Not that it goes very far these days.',
    g_bach_h2: 'As a boy I launched bark boats at the mill and ran alongside. All the way to the bench by the river.',
    g_bach_h3: 'The brook just stops here, {name}. Trees, grass, and over there it carries on. A brook should be all one piece.',
    g_bach_ende: 'It made it. Sixty years late, but it made it.',
    g_bach_ort: 'by the brook', g_bach_and: 'Bark Boat Landing',
    g_laterne_t: 'Twenty to Ten',
    g_laterne_h1: 'I’m not waiting for anything. I’m only taking notes.',
    g_laterne_h2: 'Every evening at twenty to ten she flickers. Three times. None of the others ever do.',
    g_laterne_h3: 'I think she has a hard time, alone in the fog. If someone would sit and stay, {name}… I only ever stand.',
    g_laterne_ende: 'Steady. Whoever passes by, they like it when someone’s there.',
    g_laterne_ort: 'by the lantern', g_laterne_and: 'Last Page',
    g_angler_t: 'The Angler Without a Hook',
    g_angler_h1: 'Nothing’s biting. Doesn’t matter.',
    g_angler_h2: 'From the bank all you catch is reeds. The big ones are further out, where it gets deep.',
    g_angler_h3: 'My father had a jetty, three planks long. From the end of it, he never went home empty.',
    g_angler_ende: 'Size nine. That one’s going on the wall. The fish can go back in.',
    g_angler_ort: 'by the lake', g_angler_and: 'The Boot',
    g_frage: 'What brings you here?',
    g_tut_bach: 'watching the water', g_tut_laterne: 'standing by the lantern, notebook in hand', g_tut_angler: 'fishing from the bank', g_tut_angler2: 'fishing from the jetty', g_tut_froh: 'beaming from ear to ear',
    g_gew: 'Habit:', g_gew_z: '{z} {o}',
    g_z0: 'at first light', g_z1: 'in the mornings', g_z2: 'late mornings', g_z3: 'in the afternoons', g_z4: 'in the evenings', g_z5: 'late evenings', g_z6: 'at night',
    g_album: 'Stories of the Town', g_zaehl: '{n} of ?', g_zaehl_alle: '{n} of {m}',
    g_alb_kopf: '{t} · {n}', g_alb_fuss: '{d}',
    g_karte_t: 'Someone left you a card', g_karte_gruss: '– {n}',
    g_sagt: '{n}: “{s}”',
    s_m_gesch_bach: 'watched a bark boat drift all the way to the river – thanks to {n}',
    s_m_gesch_laterne: 'sits on the bench by the lantern in the evenings – thanks to {n}',
    s_m_gesch_angler: 'fishes from the jetty now – thanks to {n}',
    s_m_gesch_bach_0: 'watched a bark boat drift all the way to the river', s_m_gesch_laterne_0: 'sits on the bench by the lantern in the evenings', s_m_gesch_angler_0: 'fishes from the jetty now',
  },
};
window.GESCHTXT = T;
// Erinnerungs-Zeilen laufen über sim.js memText (Schlüssel s_m_<k>) → in I18N eintragen
try { for (const l of ['de', 'en']) for (const k in T[l]) if (k.indexOf('s_m_') === 0) window.I18N[l][k] = T[l][k]; } catch (e) { /* ohne I18N: keine Erinnerungs-Zeile */ }
})();
