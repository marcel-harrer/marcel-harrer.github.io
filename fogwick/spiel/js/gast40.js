// gast40.js – 40-FREUNDE: direkter Besuch aus dem Hauptmenü (?gast=1). Muss vor sim.js und nach slots.js/kreativ.js geladen werden.
// Das Spiel startet gleich mit der Schau-Stadt des Freundes; der eigene Stand wird weder gelesen noch gebaut. Ab hier schreibt nichts mehr in den
// Speicher des Geräts (Stände, Fotos, Einstellungen), bis die Seite wieder verlassen wird. Die Stadt kommt fertig geprüft aus freunde-spiel.js (pruefen).
(() => {
'use strict';
let q = ''; try { q = new URLSearchParams(location.search).get('gast'); } catch (e) { return; } if (q !== '1') return;
const heim = window.GAST_HEIM = x => { try { if (window.parent !== window) { window.parent.postMessage(Object.assign({ fogwick: 'mainmenu', freunde: 1 }, x), '*'); return true; } } catch (e) { /* egal */ } location.href = '../index.html'; return true; };
// Schreibsperre zuerst, auch wenn unten etwas schiefgeht: dieser Aufruf darf nie eine Stadt anlegen oder ändern
const SP = Storage.prototype, frei = st => { try { return st !== window.localStorage; } catch (e) { return true; } }, set = SP.setItem, del = SP.removeItem, clr = SP.clear;
SP.setItem = function (k, v) { if (frei(this)) return set.call(this, k, v); }; SP.removeItem = function (k) { if (frei(this)) return del.call(this, k); }; SP.clear = function () { if (frei(this)) return clr.call(this); };
try { const op = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n) { if (n === 'fogwick_album') throw new Error('Besuch'); return op.apply(this, arguments); }; } catch (e) { /* egal */ }
let x = null; try { const p = window.parent !== window && window.parent.FWFR; x = p && p.paket ? JSON.parse(JSON.stringify(p.paket)) : null; if (p) p.paket = null; } catch (e) { x = null; }
window.GAST40 = { name: x ? String(x.name).slice(0, 16) : '', da: !!x,
  stand(B, neu) {   // aus sim.js, G.start: der Stand zum Starten
    if (!x) { heim(); return neu; } const s = x.s; x = null; s.b = s.b.filter(b => B[b.t]); s.speed = 1; s.story = { i: 0, done: {}, intro: {} }; s.player = null; delete s.nb;
    s.flags = Object.assign({ foerderKiste: 2, legende: 1, rat: 1, licht: 1, baker: 1, mieteOk: 1 }, s.flags, { free: 1 });
    for (const k in neu) if (s[k] == null) s[k] = neu[k]; return s; } };
})();
