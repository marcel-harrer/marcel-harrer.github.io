// eigenes-leben-art.js – Requisiten der neuen Runden (29-LEBEN): Taschenlampe, Band (E-Gitarre + Verstärker, Schlagzeug, Keyboard),
// Kassette, Brettspiel-Klapptisch. Pixel für Pixel wie aktivitaet-art.js (dieselben Helfer über AKTART.ext, gleiches Licht/Nacht/Verdeckung).
(() => {
'use strict';
const A = window.AKTART; if (!A || !A.ext) return;
// Taschenlampe: Lampe in der Hand, warmer Lichtkegel am Boden vor der Figur (leuchtet nachts selbst)
A.ext('lampe', [17, 2, 17, 12], 2, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), hand = [sd[0] * 2.2 + f[0] * 1.5, sd[1] * 2.2 + f[1] * 1.5 - 8], tip = [hand[0] + f[0] * 2.5, hand[1] + f[1] * 2.5 + 0.6];
  const wob = ph ? 0.8 : -0.8, cx = f[0] * 10 + sd[0] * wob, cy = f[1] * 10 + sd[1] * wob;
  H.ground(s, cx, cy, d, 7, 4.2, (u, v, q) => H.lin(q < 0.25 ? '#fff6c8' : q < 0.6 ? '#ffe9a0' : '#f4d27a'), { al: 0.5, e: H.lin('#7a6a30') });
  H.ground(s, cx, cy, d, 3, 2, () => H.lin('#fffbe6'), { al: 0.55, e: H.lin('#b0a050') });
  if (!fr) H.line(s, tip[0], tip[1], cx, cy, '#fff2b8', { al: 0.22, e: H.lin('#504820'), u: 1 });
  H.blit(s, base, 0, 0);
  H.line(s, hand[0], hand[1], tip[0], tip[1], t => t > 0.7 ? '#d8dce2' : '#2a2a30', { sp: 0.6, u: fr ? 0 : 1 });
  H.px(s, tip[0], tip[1], '#fffbe0', { e: H.lin('#ffe9a0') });
  if (fr) H.line(s, tip[0], tip[1], cx, cy, '#fff2b8', { al: 0.22, e: H.lin('#504820'), u: 1 });
});
const note = (s, H, x, y, c) => { H.px(s, x, y, c, { sp: 0.3 }); H.px(s, x + 1, y, c); H.line(s, x + 1, y, x + 1, y - 3, c); H.px(s, x + 2, y - 3, c); };
// E-Gitarre + kleiner Verstärker am Boden, Noten steigen auf
A.ext('egit', [12, 8, 12, 4], 2, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), n = o.n | 0, body = H.pickC(['#d02a2a', '#f4f0e8', '#202024', '#2a7ad8'], n, 21), amp = [-sd[0] * 7 + f[0] * 2, -sd[1] * 7 + f[1] * 2];
  const drawAmp = () => { for (let y = 0; y < 5; y++) for (let x = -2; x <= 2; x++) H.px(s, amp[0] + x, amp[1] - y, y === 4 ? '#3a3a40' : (x + y) & 1 ? '#26262a' : '#1c1c20', { n: H.N_FR, sp: 0.2 }); H.px(s, amp[0], amp[1] - 2, '#8a8a90', { sp: 0.5 }); H.px(s, amp[0] + 1, amp[1] - 4, '#e8c030', { e: H.lin('#604000') }); };
  if (!fr) drawAmp(); H.blit(s, base, 0, 0); if (fr) drawAmp();
  const b = [-sd[0] * 1.2 + f[0] * 1.6, -sd[1] * 1.2 + f[1] * 1.6 - 7], o2 = { u: fr ? 0 : 1, sp: 0.45 };
  H.line(s, b[0], b[1] - 1, b[0] + sd[0] * 6.5, b[1] + sd[1] * 6.5 - 4.5, '#2a1a10', o2); H.px(s, b[0] + sd[0] * 7, b[1] + sd[1] * 7 - 5, '#d8dce2', o2);
  H.ell(s, b[0], b[1], 2, 1, body, o2); H.px(s, b[0] - sd[0], b[1] + 1, body, o2); H.px(s, b[0], b[1], '#d8dce2', o2);
  note(s, H, amp[0] + (ph ? 1 : -1), amp[1] - 8 - ph * 2, '#f4f0e8');
});
// Schlagzeug vor der Figur (Bassdrum mit Fell, Snare, Becken)
A.ext('trommel', [12, 6, 12, 7], 2, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), c = [f[0] * 5, f[1] * 5], shell = H.pickC(['#b02a3a', '#2a4aa8', '#e8e0d0'], o.n | 0, 22), o2 = { u: fr ? 0 : 1, sp: 0.5 };
  const kit = () => {
    H.ell(s, c[0], c[1] - 3, 3, 3, (x, y) => x * x + y * y > 6 ? shell : '#f2ecdc', o2);
    H.ell(s, c[0] + sd[0] * 4.5, c[1] + sd[1] * 4.5 - 6, 2, 1, (x, y) => y < 0 ? '#e8e4d8' : '#a8acb4', o2); H.line(s, c[0] + sd[0] * 4.5, c[1] + sd[1] * 4.5 - 5, c[0] + sd[0] * 4.5, c[1] + sd[1] * 4.5, '#8a8e96', o2);
    const cy = [c[0] - sd[0] * 4, c[1] - sd[1] * 4]; H.line(s, cy[0], cy[1], cy[0], cy[1] - 9, '#8a8e96', o2); H.line(s, cy[0] - 2.5, cy[1] - 9 - (ph ? 0.5 : 0), cy[0] + 2.5, cy[1] - 9 + (ph ? 0.5 : 0), '#e8c84a', Object.assign({ sp: 0.9 }, o2)); };
  if (!fr) kit(); H.blit(s, base, 0, 0); if (fr) kit();
  H.line(s, sd[0] * 2 + f[0] * 2, sd[1] * 2 - 9 - ph, c[0] + sd[0] * 3, c[1] + sd[1] * 3 - 7, '#e8d8b0', { u: fr ? 0 : 1 });
});
// Keyboard auf Ständer
A.ext('keyboard', [11, 2, 11, 6], 1, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), c = [f[0] * 5, f[1] * 5], o2 = { u: fr ? 0 : 1, sp: 0.4 };
  const kb = () => { for (const q of [-3, 3]) H.line(s, c[0] + sd[0] * q, c[1] + sd[1] * q, c[0] + sd[0] * q * 0.6, c[1] + sd[1] * q * 0.6 - 6, '#3a3a40', o2);
    for (let t = -5; t <= 5; t += 0.5) { const x = c[0] + sd[0] * t, y = c[1] + sd[1] * t - 7; H.px(s, x, y - 1, '#2a2a30', o2); H.px(s, x, y, ((t * 2) | 0) % 3 === 1 ? '#1a1a1e' : '#f4f2ea', Object.assign({ n: H.N_UP }, o2)); }
    H.px(s, c[0] + sd[0] * 4, c[1] + sd[1] * 4 - 8.5, '#ff4a4a', { e: H.lin('#802020') }); };
  if (!fr) kb(); H.blit(s, base, 0, 0); if (fr) kb();
});
// Kassette in der Hand (Etikett in Farbe, zwei Spulenlöcher)
A.ext('kassette', [4, 0, 4, 0], 1, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), lab = H.pickC(['#ff6a9a', '#3ad8c8', '#ffd23a', '#9a6ae8', '#f4f0e8'], o.n | 0, 23), c = [f[0] * 3 + sd[0] * 1.5, f[1] * 3 + sd[1] * 1.5 - 9], o2 = { u: fr ? 0 : 1, sp: 0.5 };
  H.blit(s, base, 0, 0);
  for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) H.px(s, c[0] + x, c[1] + y, y === -1 ? lab : x === -1 || x === 1 ? '#f4f0e8' : '#2a2a30', o2);
});
// Brettspiel-Klapptisch vor dem Haus (Spielbrett mit vier farbigen Ecken, Figuren, Würfel)
A.ext('brett', [12, 0, 12, 8], 1, (s, base, d, ph, o, H) => {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), c = [f[0] * 5, f[1] * 5], o2 = { u: fr ? 0 : 1, sp: 0.3 }, CC = ['#e03a3a', '#2a6ad8', '#3aa860', '#f0c830'];
  const tisch = () => {
    for (const [a, b] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) { const x = c[0] + f[0] * a * 0.7 + sd[0] * b, y = c[1] + f[1] * a * 0.7 + sd[1] * b; H.line(s, x, y, x, y - 5, '#6a6a72', o2); }
    H.ground(s, c[0], c[1] - 5.5, d, 4.2, 4.2, (u, v) => { const au = Math.abs(u), av = Math.abs(v); if (au > 3.6 || av > 3.6) return H.lin('#8a5a32');
      if (au > 1.4 && av > 1.4) return H.lin(CC[(u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)]); if (au < 0.6 && av < 0.6) return H.lin('#f4e8c0'); return H.lin(((u + v + 8) | 0) & 1 ? '#f8f2dc' : '#e8dcb8'); }, { sp: 0.15, u: 0, n: H.N_UP });
    for (let k = 0; k < 4; k++) { const u = (k & 1 ? 1 : -1) * 2.4, v = (k & 2 ? 1 : -1) * 2.4; H.px(s, c[0] + f[0] * u + sd[0] * v, c[1] + f[1] * u + sd[1] * v - 7, CC[k], { sp: 0.6 }); }
    H.px(s, c[0] + sd[0] * 0.6, c[1] + sd[1] * 0.6 - 6.5, '#ffffff', { sp: 0.5 }); };
  if (!fr) tisch(); H.blit(s, base, 0, 0); if (fr) tisch();
});
// 33-KRAFT: auf der Lantern Fair gewonnene Plüschtiere (Eule, Hase, Bär), sonntags im Arm der Kinder (js/kraft33.js)
const TIER = { k33eule: ['#5a78b8', '#e8eef8', '#34487a'], k33hase: ['#f0c8d4', '#fff4f0', '#d888a0'], k33baer: ['#b87838', '#f0d098', '#6e4218'] };
function malTier(prop) { return (s, base, d, ph, o, H) => { const [c, hell, dk] = TIER[prop], fr = H.front(d), f = H.FW[d], sd = H.SD[d], hgt = (base.ay - H.topOf(base)) / H.KF, sx = sd[0] >= 0 ? 1 : -1, KF = H.KF, K = KF < 1 ? 1 / KF : 1;   // K: ein Punkt des Tiers = genau ein Bildpunkt der kleinen Figur (nichts fällt zusammen)
  if (fr) H.blit(s, base, 0, 0);
  const ra = v => Math.round(v * KF) / KF, x = ra(fr ? sx * 4.4 : f[0] * 1.2 + sx * 3.8), y = ra(-hgt * (fr ? 0.2 : 0.26)), p = (a, b, q) => H.px(s, x + a * K, y + b * K, q, { n: H.N_FR, sp: 0.12 });   // von vorn: seitlich im Arm auf der dem Blick abgewandten Seite – das Gesicht bleibt frei
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) p(i, j, i === 0 && j < 1 ? hell : c);   // Bauch
  p(-2, -1, c); p(2, -1, c); p(-1, 2, dk); p(1, 2, dk);
  for (let j = -4; j <= -2; j++) for (let i = -(j === -3 ? 2 : 1); i <= (j === -3 ? 2 : 1); i++) p(i, j, c);   // Kopf
  p(-1, -3, '#1a1410'); p(1, -3, '#1a1410');
  if (prop === 'k33eule') { p(-1, -4, '#ffd84a'); p(1, -4, '#ffd84a'); p(0, -3, hell); p(0, -2, '#f08a20'); p(-2, -5, dk); p(2, -5, dk); p(-2, 0, dk); p(2, 0, dk); }
  else if (prop === 'k33hase') { for (const e of [-1, 1]) { p(e, -5, c); p(e, -6, dk); p(e, -7, c); } p(0, -2, dk); }
  else { p(-2, -4, dk); p(2, -4, dk); p(-2, -5, c); p(2, -5, c); p(0, -2, '#3a2010'); p(-1, -2, hell); p(1, -2, hell); }
  if (!fr) H.blit(s, base, 0, 0); }; }
for (const k in TIER) A.ext(k, [6, 3, 6, 3], 1, malTier(k));
/* 75-LEBEN: Sitzen und Liegen auf den Plätzen (js/platz-leben.js); Füße der Figur = Sitzfläche. pball = nur der Ball, ohne Figur */
function sitzen(s, base, d, H, lang) {
  const f = H.FW[d], sd = H.SD[d], fr = H.front(d), hgt = base.ay - H.topOf(base), legC = H.sampleC(base, 0, -4), shoe = H.sampleC(base, 1, -1), o = { u: fr ? 0 : 1 };
  const beine = () => { for (const q of [-1, 1]) for (const e of [0, 0.5]) { const a = [sd[0] * q * 1.2, sd[1] * q * 1.2 - 0.5 + e], k = [a[0] + f[0] * (lang ? 5 : 2.6), a[1] + f[1] * (lang ? 5 : 2.6)]; H.line(s, a[0], a[1], k[0], k[1], legC, o); if (!lang) H.line(s, k[0], k[1], k[0], k[1] + 2.4, legC, o); H.px(s, k[0], k[1] + (lang ? -0.4 : 2.9), shoe, o); } };
  if (!fr) beine(); H.blitTop(s, base, Math.round(hgt * 0.74), lang ? Math.round(-f[1] * 1.5) : 0, null, lang ? -f[0] * 1.5 : 0); if (fr) beine(); }
A.ext('sitz', [4, 0, 4, 5], 1, (s, base, d, ph, o, H) => sitzen(s, base, d, H, 0));
A.ext('liege', [7, 2, 7, 5], 1, (s, base, d, ph, o, H) => sitzen(s, base, d, H, 1));
A.ext('pball', [0, 0, 0, 1], 2, (s, base, d, ph, o, H) => H.ell(s, 0, -1.5, 2, 2, (x, y) => (ph ? (x === 0 && y === 0) || (Math.abs(x) === 2 && y === 0) : Math.abs(x) === 1 && Math.abs(y) === 1) ? '#26262a' : '#f4f4f0', { sp: 0.3 }));
})();
