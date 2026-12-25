// slots.js – 4 Spielstand-Plätze („Städte“). Muss VOR sim.js geladen werden (früh in index.html).
// Platz 1 = bisheriger Spielstand „fogwick_v1“ (bleibt unverändert). Platz 2–4 = „fogwick_v1_s2“ … „fogwick_v1_s4“.
// Aktiver Platz: ?slot=N in der Adresse, sonst localStorage „fogwick_slot“ (Vorgabe 1).
// Für Platz 2–4 werden nur die stadt-eigenen Schlüssel umgeleitet (kleiner Wrapper um Storage.prototype):
//   fogwick_v1 → fogwick_v1_sN · misthollow85_v1 → fogwick_v1_sN_old (gibt es nie: kein Ur-Spielstand-Import in neue Städte)
//   nebeltal_pins → nebeltal_pins_sN · fogwick_v1_backup → fogwick_v1_backup_sN (Entwickler-Sicherung je Stadt)
// Alles andere (Ton, Sprache, Spielername, Entwickler-Freischaltung, Test-Stadt fogwick_test_v1) bleibt global.
// dev.js hängt sich danach davor: fogwick_v1 → fogwick_test_v1 (Test-Stadt) – das lässt dieser Wrapper unberührt.
// Spielmenü: Knopf „Stadt wechseln“ (ui.menu umhüllen, gleiches Muster wie dev.js).
(() => {
  const SP = Storage.prototype, oGet = SP.getItem, oSet = SP.setItem, oDel = SP.removeItem;
  let LS = null; try { LS = window.localStorage; } catch (e) { LS = null; }
  const rGet = k => { try { return LS ? oGet.call(LS, k) : null; } catch (e) { return null; } };
  const rSet = (k, v) => { try { if (LS) oSet.call(LS, k, v); } catch (e) { /* egal */ } };
  let n = 1, fromUrl = false;
  try { const q = new URLSearchParams(location.search).get('slot'); if (q != null && q !== '') { n = +q; fromUrl = true; } else n = +rGet('fogwick_slot') || 1; } catch (e) { n = 1; }
  n = Math.floor(n); if (!(n >= 1 && n <= 4)) n = 1;
  if (fromUrl && rGet('fogwick_slot') !== String(n)) rSet('fogwick_slot', String(n));
  const MAP = n === 1 ? null : { fogwick_v1: 'fogwick_v1_s' + n, misthollow85_v1: 'fogwick_v1_s' + n + '_old', nebeltal_pins: 'nebeltal_pins_s' + n, fogwick_v1_backup: 'fogwick_v1_backup_s' + n };
  if (MAP && LS) {
    const has = Object.prototype.hasOwnProperty, m = (st, k) => (st === LS && has.call(MAP, k)) ? MAP[k] : k;
    SP.getItem = function (k) { return oGet.call(this, m(this, k)); };
    SP.setItem = function (k, v) { return oSet.call(this, m(this, k), v); };
    SP.removeItem = function (k) { return oDel.call(this, m(this, k)); };
  }

  // ---------- Texte ----------
  const TX = { de: { sw: 'Stadt wechseln' }, en: { sw: 'Switch town' } };
  const L = () => ((window.LANG || document.documentElement.lang) === 'en' ? 'en' : 'de');
  window.SLOTS = { slot: n, key: MAP ? MAP.fogwick_v1 : 'fogwick_v1' };

  // ---------- Spielmenü: „Stadt wechseln“ ----------
  function leave() {
    try { window.G && G.save && G.save(true); /* 32-SPEICHER: sofort */ } catch (e) { /* egal */ }
    try { if (window.parent !== window) { window.parent.postMessage({ fogwick: 'mainmenu', cities: 1 }, '*'); return; } } catch (e) { /* egal */ }
    location.href = '../index.html?screen=cities';
  }
  function menuHook() {
    const main = document.getElementById('kmain'); if (!main || document.getElementById('kslot')) return;
    const b = document.createElement('button'); b.id = 'kslot'; b.className = 'ghost'; b.textContent = TX[L()].sw;
    b.onclick = leave; main.insertAdjacentElement('afterend', b);
  }
  function wrap() {
    const u = window.ui; if (!u || typeof u.menu !== 'function') return false; if (u.menu._slot) return true;
    const om = u.menu; u.menu = function () { const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; };
    for (const k in om) { try { u.menu[k] = om[k]; } catch (e) { /* egal */ } } u.menu._slot = 1; return true;
  }
  // ui.js lädt nach dieser Datei: kurz warten, bis ui.menu da ist (auch wenn dev.js schon umhüllt hat – Reihenfolge egal)
  let tries = 0; const iv = setInterval(() => { if (wrap() || ++tries > 80) clearInterval(iv); }, 250);
})();
