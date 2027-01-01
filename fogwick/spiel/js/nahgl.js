// Fogwick 1985 – feine Ebene auf der Grafikkarte (js/nahgl.js) · 34-GL
// Automatik (Standard): am Handy zuerst die Grafikkarte, am PC zuerst 2D; ist der Weg zu langsam, vergleicht der Regler in nahdetail.js kurz mit dem anderen und behält den schnelleren (NAHGL.auto).
// Festlegen: ?gl=1 / ?gl=0 in der Adresse oder NAHGL.an(true/false); NAHGL.an(null) = wieder Automatik. Nachgebildete Grafikkarten (Software) nimmt die Automatik nicht (Prüfskripte: ?gl=auto).
// Was hier passiert: Die teure Rechnung der feinen Welt (nahWorld: je feinem Bildpunkt Licht, Abgleich mit dem normalen Bild,
// Nebel, Randabdunklung, Tonwert, Dither, Leuchten) macht ein Fragment-Shader. Der Prozessor lädt nur noch Daten hoch:
//  · Kacheln (Grundfarbe, Neigung, Leuchten; je CD×CD) als Textur-Stapel – nur wenn sich eine Kachel ändert (c.v).
//  · Welt-Puffer aus render.js (Licht, Himmel, Sonne, Grundfarbe, Schnee, Zwischenspeicher) als Bildausschnitt direkt aus den
//    vorhandenen Feldern (UNPACK_ROW_LENGTH, keine JS-Schleife) – nur bei Kamera-/Licht-/Kachel-Änderung.
//  · Je Bild: das normale Bild vor Nebel (fR/fG/fB), Nebel-Gitter, Leuchten, Masken.
// Durchgang A (normale Auflösung, Kommazahl-Textur): Licht und Abgleichwerte je normalem Bildpunkt.
// Durchgang B (feine Auflösung): je feinem Bildpunkt Kachel × Licht, dann Nebel/Tonwert/Dither wie in render.js.
// Figuren, Autos, Gärten zeichnet weiter der Prozessor (nahdetail.js) in seine durchsichtige Leinwand darüber; die kleinen
// Bodenschatten der Figuren zeichnet die Grafikkarte (Multiplizieren).
// Rückfall auf 2D, still und sofort: kein WebGL2, keine Kommazahl-Zielbilder, Shader-Fehler, Kontext verloren (iPhone!),
// zu viele Kacheln für den Speicher-Deckel, jeder Fehler beim Zeichnen.
(() => {
'use strict';
const game = document.getElementById('game'); if (!game) return;
const coarse = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
let FEST = /[?&]gl=1\b/.test(location.search) ? true : /[?&]gl=0\b/.test(location.search) ? false : null, AUTO = coarse(), WANT = FEST === null ? AUTO : FEST; const SOFT = /[?&]gl=auto\b/.test(location.search);
let DEAD = '', LOST = false, fails = 0, lostN = 0, wiederT = -1e9, ZUV = null;
let cv = null, gl = null, R = null;   /* R = alles, was am Kontext hängt (Programme, Texturen) */
let drew = false, shown = false, frameN = 0;
const ST = { frames: 0, ms: 0, up: 0, tC: 0, tV: 0, tB: 0, upS: 0, upW: 0, passA: 0, chunksUp: 0, layers: 0, bytes: 0, fallback: '', lost: 0, neu: 0, leinw: 0 };
const WSD4 = 1 / 16383.75;

// ---------- Shader ----------
const VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const NEU = !!(window.WART && WART.RUHE && WART.RUHE.an);   /* 57-STIL: der Stil wird beim Übersetzen des Shaders entschieden, nicht je Bildpunkt */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D; precision highp sampler2DArray;
`;
// Durchgang A: je normalem Bildpunkt (Ausschnitt der Welt-Puffer)
/* 74-REST (wie nahdetail.js): Schnee ebnet den Boden; Sonnenkante auf Körpern als 9 Bits (+4) in o1.a; im Auslauf des Randnebels Licht × (1 − Deckung) + Nebelton × Deckung */
const RANDA = `  if (sq > 0.5 && kind > 0.002 && kind < 0.006) o1.a = uSunV.z;
  if (rq > 0.0 && rq < 0.999) { o0 = vec4(uRT * rq, A0 * (1.0 - rq)); o1 = vec4(L * (1.0 - rq), kind > 0.006 && kind < 0.01 ? shv * step(shv, 1.5) * (1.0 - rq) : o1.a * (1.0 - rq)); o3.x *= 1.0 - rq; }
  else if (kind > 0.006 && kind < 0.01 && nlb > 0.04 && shv < 1.5) { float a = step(0.033, sdn); ivec2 mx = textureSize(tSUNB, 0) - 1;
    if (step(0.033, texelFetch(tSUNB, max(p - ivec2(1, 0), ivec2(0)), 0).r) != a || step(0.033, texelFetch(tSUNB, min(p + ivec2(1, 0), mx), 0).r) != a || step(0.033, texelFetch(tSUNB, max(p - ivec2(0, 1), ivec2(0)), 0).r) != a || step(0.033, texelFetch(tSUNB, min(p + ivec2(0, 1), mx), 0).r) != a) {
      float d = texelFetch(tDEP, p, 0).r; int b = 0; for (int q = 0; q < 9; q++) { ivec2 m = clamp(p + ivec2(q % 3 - 1, q / 3 - 1), ivec2(0), mx); float km = texelFetch(tKIND, m, 0).r, s = a; vec3 e = abs(texelFetch(tNRM, m, 0).rgb - n);
        if (km > 0.006 && km < 0.01 && abs(texelFetch(tDEP, m, 0).r - d) < 3.2 && e.x + e.y + e.z <= 0.317) s = step(0.033, texelFetch(tSUNB, m, 0).r); if (s > 0.5) b |= 1 << q; }
      if (b != 0 && b != 511) o1.a = 4.0 + float(b); } }
`;
const FSA = HEAD + `
uniform sampler2D tKIND, tSKY, tSUNB, tALB, tEMI, tNRM, tSNW, tRO${NEU ? ', tSF, tDEP; uniform float uSY' : ''};
uniform float uRO;   /* 36-GRAFIK: 1 = Maske des Kartenrands (G36.ro) gilt */
uniform vec3 uRT;    /* 74-REST: Ton des Randnebels */
uniform usampler2D tLD, tWR, tWG, tWB, tWV;
uniform vec3 uAmb, uSun, uSNA, uSunV;
uniform vec4 uQ;   /* il, ie, sl, okv */
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; layout(location = 3) out vec4 o3;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float kind = texelFetch(tKIND, p, 0).r, sky = texelFetch(tSKY, p, 0).r, sdn = texelFetch(tSUNB, p, 0).r;
  vec3 L = vec3(texelFetch(tLD, p, 0).rgb) * uQ.x;
  vec3 l = uAmb * sky + uSun * sdn + L;
  vec3 a = texelFetch(tALB, p, 0).rgb, c = a * a; float lc = min(1.0, dot(c, vec3(0.3, 0.55, 0.15)));
  float sq = 0.0, v = 0.0; int th = int(texelFetch(tSNW, p, 0).r * 255.0 + 0.5), sl = int(uQ.z + 0.5);
  if (sl > 0 && th > 0 && th < sl) { sq = min(1.0, float(sl - th) * 0.035); v = th > 211 ? 0.42 : ${NEU ? '0.965' : '0.93 + float(th & 7) * 0.011'}; if (th > 211) sq *= 0.5; vec3 s = uSNA * v; s.b *= 1.03; c += (s - c) * sq; }
  vec3 b0 = c * l + texelFetch(tEMI, p, 0).rgb * (255.0 * uQ.y);
  vec3 S = b0;
  if (float(texelFetch(tWV, p, 0).r) >= uQ.w) { vec3 w = vec3(float(texelFetch(tWR, p, 0).r), float(texelFetch(tWG, p, 0).r), float(texelFetch(tWB, p, 0).r)) * ${WSD4}; S = w * w; }
  float rq = uRO > 0.5 ? min(1.0, texelFetch(tRO, p, 0).r * (255.0 / 254.0)) : 0.0;
  vec3 n = texelFetch(tNRM, p, 0).rgb;
  float nlb = dot(n, uSunV), shv = nlb > 0.04 ? min(1.0, sdn / nlb) : 0.6, A0 = sky / (0.55 + 0.45 * n.z);
  ${NEU ? 'if (kind > 0.006 && kind < 0.01) { float d = texelFetch(tDEP, p, 0).r; if (n.z > 0.898 && d - (d + float(p.y) + uSY) / 1.5 < 1.3) shv = 2.0; } vec2 sf = floor(texelFetch(tSF, p, 0).rg * 255.0 + 0.5); /* 57-SCHATTEN: 16 Schatten-Bits in o2.a und o3.y; 2.0 = ebener Vorplatz */ o0 = vec4(vec3(S.r < b0.r ? S.r / b0.r - 1.0 : S.r - b0.r, S.g < b0.g ? S.g / b0.g - 1.0 : S.g - b0.g, S.b < b0.b ? S.b / b0.b - 1.0 : S.b - b0.b), A0); o1 = vec4(L, (kind > 0.002 && kind < 0.006) || kind > 0.01 ? max(nlb, 0.0) : shv);' : 'o0 = vec4(S - b0, A0); o1 = vec4(L, shv);'} /* 57-RUHE: Boden trägt hier seine volle Sonne (für die Schattenkante in Durchgang B) */ o2 = vec4(S, kind > 0.0 || rq > 0.999 ? ${NEU ? '1.0 + sf.r' : '1.0'} : 0.0); o3 = vec4(sky, ${NEU ? 'sf.g' : 'sdn'}, sq, rq > 0.999 ? -1.0 : (v > 0.0 && v < 0.5 ? 1.0 : 0.0) + (th == 0 ? 2.0 : 0.0) + lc * 0.9);   /* 74-REST: w = Schnee-Art (1 Matsch, 2 Umriss/Fenster ohne Schnee) + Helligkeit; -1 = ganz im Randnebel */
${NEU ? RANDA : ''}}`;
// Durchgang B: je feinem Bildpunkt. Licht-Zeilen je Stil (57-STIL): LICHTB = Gezeichnet, LICHTK = Klassisch
const LICHTB = `  { ivec2 fq = ivec2(X2 - x * K, Y2 - y * K); if (K == 2) fq = fq * 2 + 1; int fb = fq.y * 4 + fq.x, sf = int(a2.a - 0.5) | (int(texelFetch(tA3, p, 0).y + 0.5) << 8); float hell = ((sf >> fb) & 1) == 1 ? 0.0 : 1.0, so = a1.a; if (so > 3.5) { int b = int(so - 3.5); if (dnr) so = float((b >> 4) & 1); else { float v = 0.0; for (int q = 0; q < 9; q++) if (((b >> q) & 1) == 1) v += kern(q, kp); so = v > 0.5 ? 1.0 : 0.0; } } else if (so > 1.5) so = hell;   /* 57-SCHATTEN: gezeichneter Bodenschatten je feinem Punkt (js/schatten57.js), wie bit57 in nahdetail.js */
  if (fl < 255) { vec2 sv = texelFetch(tCS, ci, 0).rg; c = f * (uAmb * (sv.g * a0.a) + uSun * (sv.r * so) + a1.rgb) * (1.0 + min(a0.rgb, 0.0)) + max(a0.rgb, 0.0); }
  else c = f * (uAmb * a3.x + uSun * (hell * (a1.a > 1.5 ? 0.7 : a1.a)) + a1.rgb) * (1.0 + min(a0.rgb, 0.0)) + max(a0.rgb, 0.0); }
`, LICHTK = `  if (fl < 255) { vec2 sv = texelFetch(tCS, ci, 0).rg; c = f * (uAmb * (sv.g * a0.a) + uSun * (sv.r * a1.a) + a1.rgb) + a0.rgb; }
  else c = f * (uAmb * a3.x + uSun * a3.y + a1.rgb) + a0.rgb;
`;
const FSB = HEAD + `
uniform sampler2D tA0, tA1, tA2, tA3, tFR, tFG, tFB, tNOF, tMASK, tFOG, tBLO, tMAP;
/* 36-GRAFIK Bodennebel 2: tSW = Nebel-Puffer aus grafik36.js (Lage 0: e je Nebel-Lage + Höhe, 1: Gefälle + Rand-Anteil, 2: Lampenlicht). e wird zwischen den normalen
   Punkten interpoliert und erst je feinem Punkt geschnitten – dieselbe Rechnung wie swMix in grafik36.js. tNOF trägt zusätzlich die Höhen-Stufe der Figuren (untere Bits). */
uniform highp sampler2DArray tSW;
uniform int uSW;
uniform int uGZ; uniform vec3 uGP[16];   /* 36-GRAFIK Glanz: Lichtbahnen auf nassem Boden – Stärke (4 Bit) und Farb-Nummer (4 Bit) liegen im freien Alpha-Kanal von tSW Schicht 2; uGP = Farben */
float gzSt(float v) { return v < 2.5 ? 0.0 : v < 5.5 ? 0.2 : v < 9.5 ? 0.45 : v < 13.0 ? 0.75 : 1.05; }
uniform vec3 uSC[9]; uniform vec3 uSA, uSZK, uSTP; uniform vec4 uSP;   /* uSA = Deckung je Ton, uSP = Saum-Deckung, Deckel, kd, Saum-Breite; uSQ = Ton-Grenzen */
uniform vec2 uSQ;
uniform float uSL;   /* 74-REST: Schneehöhe (0 = keiner) */
float kern(int q, vec2 u) { float a = q % 3 == 0 ? 0.5 * (0.5 - u.x) * (0.5 - u.x) : q % 3 == 1 ? 0.75 - u.x * u.x : 0.5 * (0.5 + u.x) * (0.5 + u.x), b = q < 3 ? 0.5 * (0.5 - u.y) * (0.5 - u.y) : q < 6 ? 0.75 - u.y * u.y : 0.5 * (0.5 + u.y) * (0.5 + u.y); return a * b; }   /* wie kern() in nahdetail.js */
vec4 swMix(vec3 e, vec3 g, float z, vec3 la, float w) {
  e -= z * uSZK; vec3 a = vec3(0.0); ivec3 q = ivec3(0);
  for (int L = 0; L < 3; L++) if (e[L] > 0.0) { q[L] = 1; a[L] = e[L] <= uSP.w ? uSA.x : e[L] <= uSP.w * 2.0 ? uSA.y : e[L] <= uSP.w * 3.5 ? uSA.z : uSP.x; }   /* 45-NEBEL: ein Ton je Lage, vier Stufen zum Rand (wie swMix in grafik36.js) */
  if (a.x + a.y + a.z == 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  float A = 1.0 - (1.0 - a.x) * (1.0 - a.y) * (1.0 - a.z); if (A > uSP.y) a *= uSP.y / A;
  float KD = uSP.z + (1.0 - uSP.z) * w, v = 1.0 - w, E = 1.0; vec3 c = vec3(0.0), t = uSTP * w + la * v;
  for (int L = 0; L < 3; L++) if (a[L] > 0.0) { float k = 1.0 - a[L] * KD; c = c * k + (uSC[L * 3 + q[L]] * v + t) * a[L]; E *= k; }
  return vec4(c, E); }
uniform sampler2DArray tCR, tCS, tCE;
uniform ivec4 uView;   /* VW, VH, OW, OH */
uniform ivec4 uCam;    /* cx, cy, offx, offy */
uniform ivec4 uVT;     /* vtA, vtB, K, CS-Bits */
uniform ivec2 uFog;    /* fw, fh */
uniform vec3 uAmb, uSun, uSNA;
uniform vec4 uP;       /* ie, vk, ex, bnight */
uniform float uBgain; uniform int uBoff;   /* Versatz des Leucht-Rasters wie in render.js: 0 = mittig (36-GRAFIK licht), sonst 2 */
uniform float uBay[16];
out vec4 o;
vec3 tm(vec3 v) { vec3 x = clamp(floor(v * 1024.0), 0.0, 8191.0) * (1.0 / 1024.0); return min(vec3(254.2), 255.0 * pow(max(vec3(0.0), 1.0 - exp(-x)), vec3(1.0 / 2.2))) + 0.8; }
void main() {
  ivec2 fc = ivec2(gl_FragCoord.xy); int X2 = fc.x, Y2 = uView.w - 1 - fc.y, K = uVT.z;
  int x = X2 / K, y = Y2 / K; ivec2 p = ivec2(x, y);
  vec4 a2 = texelFetch(tA2, p, 0); if (a2.a < 0.5) { o = vec4(0.0); return; }
  int wx = x + uCam.x, wy = y + uCam.y;
  vec4 mp = texelFetch(tMAP, ivec2((wx >> 6) - uVT.x, (wy >> 6) - uVT.y), 0);
  float ca = mp.b; if (ca <= 0.0) { o = vec4(0.0); return; }
  ivec3 ci = ivec3((wx & 63) * K + (X2 - x * K), (wy & 63) * K + (Y2 - y * K), int(mp.r * 255.0 + 0.5) + int(mp.g * 255.0 + 0.5) * 256);
  vec4 pv = texelFetch(tCR, ci, 0); int fl = int(pv.a * 255.0 + 0.5); vec3 f = pv.rgb * pv.rgb, c = vec3(0.0); ivec2 mxp = uView.xy - 1, fs = ivec2(X2 - x * K, Y2 - y * K), nh = ivec2(fs.x * 2 < K ? -1 : 1, fs.y * 2 < K ? -1 : 1); vec2 kp = (vec2(fs) + 0.5) / float(K) - 0.5; bool dnr = false; float w3 = texelFetch(tA3, p, 0).a; int fest = 0;
  if (w3 < -0.5) {   /* 74-REST: ganz im Randnebel – das normale Bild, weich zwischen den Punkten */
    fest = 1; vec2 k = abs(kp); ivec2 pa = clamp(p + ivec2(nh.x, 0), ivec2(0), mxp), pb = clamp(p + ivec2(0, nh.y), ivec2(0), mxp), pc = clamp(p + nh, ivec2(0), mxp); float e0 = (1.0 - k.x) * (1.0 - k.y), e1 = k.x * (1.0 - k.y), e2 = (1.0 - k.x) * k.y, e3 = k.x * k.y;
    c = vec3(texelFetch(tFR, p, 0).r, texelFetch(tFG, p, 0).r, texelFetch(tFB, p, 0).r) * e0 + vec3(texelFetch(tFR, pa, 0).r, texelFetch(tFG, pa, 0).r, texelFetch(tFB, pa, 0).r) * e1 + vec3(texelFetch(tFR, pb, 0).r, texelFetch(tFG, pb, 0).r, texelFetch(tFB, pb, 0).r) * e2 + vec3(texelFetch(tFR, pc, 0).r, texelFetch(tFG, pc, 0).r, texelFetch(tFB, pc, 0).r) * e3; }
  else if (fl == 0) {   /* 74-REST: fein ist hier Wasser, der normale Punkt aber Baum, Steg oder Ufer: Farbe des nächsten Wasserpunkts */
    if (((int(texelFetch(tNOF, p, 0).r * 255.0 + 0.5) >> 3) & 3) == 3) { o = vec4(0.0); return; }
    for (int q = 0; q < 5; q++) { ivec2 pd = p + (q == 0 ? ivec2(nh.x, 0) : q == 1 ? ivec2(0, nh.y) : q == 2 ? nh : q == 3 ? ivec2(-nh.x, 0) : ivec2(0, -nh.y)); if (pd.x < 0 || pd.y < 0 || pd.x > mxp.x || pd.y > mxp.y) continue; if (((int(texelFetch(tNOF, pd, 0).r * 255.0 + 0.5) >> 3) & 3) == 3 && texelFetch(tMASK, pd, 0).r == 0.0) { fest = 1; c = vec3(texelFetch(tFR, pd, 0).r, texelFetch(tFG, pd, 0).r, texelFetch(tFB, pd, 0).r); break; } }
    if (fest == 0) { o = vec4(0.0); return; } }
  if (fest == 0) {
  vec4 a0 = texelFetch(tA0, p, 0), a1 = texelFetch(tA1, p, 0), a3 = texelFetch(tA3, p, 0);
  /* 46-HD: feiner Punkt und normaler Punkt gehören an Umrissen zu verschiedenen Dingen (feiner Boden im Punkt einer Baumkrone oder umgekehrt). Dann Licht, Schatten und
     Rest vom nächsten Nachbarn der passenden Art nehmen – sonst steht um jedes feine Ding eine Treppe aus groben Kästchen im falschen Licht. */
  { int kd0 = (int(texelFetch(tNOF, p, 0).r * 255.0 + 0.5) >> 3) & 3, want = fl < 255 ? 2 : 1;
    if (kd0 != 0 && kd0 != want) { ivec2 dq = ivec2((X2 - x * K) * 2 < K ? -1 : 1, (Y2 - y * K) * 2 < K ? -1 : 1), mx0 = ivec2(uView.x - 1, uView.y - 1);
      for (int q = 0; q < 5; q++) { ivec2 pd = clamp(p + (q == 0 ? ivec2(dq.x, 0) : q == 1 ? ivec2(0, dq.y) : q == 2 ? dq : q == 3 ? ivec2(-dq.x, 0) : ivec2(0, -dq.y)), ivec2(0), mx0);
        if (((int(texelFetch(tNOF, pd, 0).r * 255.0 + 0.5) >> 3) & 3) == want) { a0 = texelFetch(tA0, pd, 0); a1 = texelFetch(tA1, pd, 0); a3 = texelFetch(tA3, pd, 0); dnr = true; break; } } } }
  if (uSL > 0.5) {   /* 74-REST: Schnee je feinem Punkt (wie schneeFein in nahdetail.js) */
    int want = fl < 255 ? 2 : 1; float S = 0.0, C = 0.0, V = 0.0, mx = 0.0, s0 = -1.0; bool eins = true;
    for (int q = 0; q < 9; q++) { ivec2 m = clamp(p + ivec2(q % 3 - 1, q / 3 - 1), ivec2(0), mxp); if (((int(texelFetch(tNOF, m, 0).r * 255.0 + 0.5) >> 3) & 3) != want) { eins = false; continue; }
      vec2 z = texelFetch(tA3, m, 0).zw; if (z.y < 0.0) z = vec2(0.0); float w = kern(q, kp), ar = floor(z.y * 0.999), cw = ar > 1.5 && want == 2 ? 0.3 : 1.0; C += w * cw; S += w * z.x; V += w * z.x * (mod(ar, 2.0) > 0.5 ? 0.42 : 0.965); mx = max(mx, z.x); if (s0 < -0.5) s0 = z.x; if (cw < 1.0 || z.x != s0) eins = false; }
    if (S > 0.0) { V /= S; S /= C; vec2 sv = texelFetch(tCS, ci, 0).rg; float lc = fract(w3 * 0.999) * 1.112, t = dot(f, vec3(0.3, 0.55, 0.15)) / (lc + 0.004), r = S / mx;
      if (want == 2) { float up = clamp((sv.g - 0.55) * 22.0 - 3.4, 0.0, 1.0);
        if (fl < 254 || (f.g > f.r * 1.6 && f.g > f.b * 2.6)) { S = mx * clamp((r * 0.9 + (t - 1.0) * 1.1 - 0.62) * 3.5 + 0.5, 0.0, 1.0) * min(1.0, up + 0.25); V *= 0.82 + 0.18 * clamp((t - 0.7) * 1.3, 0.0, 1.0); }
        else { S = (eins ? S : mx * clamp((r - 0.5) * 2.2 + 0.5, 0.0, 1.0)) * up; V *= 0.925 + 0.075 * clamp(t, 0.0, 1.0); } }
      else if (!eins) S = mx * clamp((r - 0.5) * 1.5 + 0.5, 0.0, 1.0);
      vec3 s = uSNA * V; s.b *= 1.03; f += (s - f) * S; } }
${NEU ? LICHTB : LICHTK}  if (mp.a > 0.5) c += texelFetch(tCE, ci, 0).rgb * (255.0 * uP.x);
  }
  float mk = texelFetch(tMASK, p, 0).r; if (mk > 0.006) c = vec3(texelFetch(tFR, p, 0).r, texelFetch(tFG, p, 0).r, texelFetch(tFB, p, 0).r);   /* 34-HD: gemaltes Schild deckt */
  else if (mk == 0.0 && fest == 0) {   /* was sich im normalen Bild bewegt: heller dazuzählen, dunkler abdunkeln */
    vec3 B = vec3(texelFetch(tFR, p, 0).r, texelFetch(tFG, p, 0).r, texelFetch(tFB, p, 0).r), S = a2.rgb;
    vec3 d = max(B - S, 0.0), m = mix(vec3(1.0), B / max(S, vec3(1e-6)), vec3(lessThan(B, S)) * vec3(greaterThan(S, vec3(1e-6))));
    c = c * m + d;
  }
  int qx = x + uCam.z, qy = y + uCam.w; ivec2 j = ivec2(qx >> 2, qy >> 2); float tx = float(qx & 3) * 0.25, ty = float(qy & 3) * 0.25;
  vec4 fg = mix(mix(texelFetch(tFOG, j, 0), texelFetch(tFOG, j + ivec2(0, 1), 0), ty), mix(texelFetch(tFOG, j + ivec2(1, 0), 0), texelFetch(tFOG, j + ivec2(1, 1), 0), ty), tx);
  int nofz = int(texelFetch(tNOF, p, 0).r * 255.0 + 0.5), zc = uSW == 1 ? nofz & 7 : 0; bool nofB = nofz >= 128;
  float fd = fg.r; if (fd <= 0.003 || nofB) fd = 0.0;
  vec4 m = vec4(0.0, 0.0, 0.0, 1.0); float sf = 0.0;
  bool figM = mk > 0.002 && mk < 0.006; if (figM) zc = 0;   /* 45-NEBEL: hinter fein gezeichneten Figuren liegt Boden – voller Nebel bis an die Figur heran (kein freier Rand) */
  if (uSW == 1 && zc < 4 && (zc > 0 || !nofB || figM)) { vec4 ce = texelFetch(tSW, ivec3(p, 0), 0);
    if (ce.r + ce.g + ce.b > 0.0) {
      vec2 uv = floor((vec2(float(X2), float(Y2)) + 0.5) / float(K) * 2.0) * 0.5 + 0.25 - 0.5, fl2 = floor(uv), fr = uv - fl2; ivec2 mx = ivec2(uView.x - 1, uView.y - 1), i0 = clamp(ivec2(fl2), ivec2(0), mx), i1 = clamp(ivec2(fl2) + 1, ivec2(0), mx);
      float w00 = (1.0 - fr.x) * (1.0 - fr.y), w10 = fr.x * (1.0 - fr.y), w01 = (1.0 - fr.x) * fr.y, w11 = fr.x * fr.y;
      vec3 ee = (texelFetch(tSW, ivec3(i0, 0), 0).rgb * w00 + texelFetch(tSW, ivec3(i1.x, i0.y, 0), 0).rgb * w10 + texelFetch(tSW, ivec3(i0.x, i1.y, 0), 0).rgb * w01 + texelFetch(tSW, ivec3(i1, 0), 0).rgb * w11) * 255.0 - 128.0;
      vec3 gg = (texelFetch(tSW, ivec3(i0, 1), 0).rgb * w00 + texelFetch(tSW, ivec3(i1.x, i0.y, 1), 0).rgb * w10 + texelFetch(tSW, ivec3(i0.x, i1.y, 1), 0).rgb * w01 + texelFetch(tSW, ivec3(i1, 1), 0).rgb * w11) * 255.0 - 128.0;
      m = swMix(ee, gg, ce.a * 255.0 * 0.0625, floor(texelFetch(tSW, ivec3(p, 2), 0).rgb * 255.0 + 0.5) * 0.01, texelFetch(tSW, ivec3(p, 1), 0).a);
      sf = zc == 2 ? 0.4 : zc == 3 ? 0.12 : 1.0; } }
  if (uGZ == 1 && !nofB) {   /* wie G36.bahnFein: zwischen den Nachbarn interpoliert, auf halbe Punkte gerastert, dann in Stufen geschnitten; unter Bodennebel schwächer */
    int sx2 = X2 - x * K, sy2 = Y2 - y * K; ivec2 dq = ivec2(sx2 * 2 < K ? -1 : 1, sy2 * 2 < K ? -1 : 1), mx2 = ivec2(uView.x - 1, uView.y - 1);
    int a = int(texelFetch(tSW, ivec3(p, 2), 0).a * 255.0 + 0.5), b = int(texelFetch(tSW, ivec3(clamp(p + ivec2(dq.x, 0), ivec2(0), mx2), 2), 0).a * 255.0 + 0.5), cc = int(texelFetch(tSW, ivec3(clamp(p + ivec2(0, dq.y), ivec2(0), mx2), 2), 0).a * 255.0 + 0.5), d = int(texelFetch(tSW, ivec3(clamp(p + dq, ivec2(0), mx2), 2), 0).a * 255.0 + 0.5);
    if ((a | b | cc | d) != 0) { float v = (float(a & 15) * 0.75 + float(b & 15) * 0.25) * 0.75 + (float(cc & 15) * 0.75 + float(d & 15) * 0.25) * 0.25, st = gzSt(v);
      if (st > 0.0) { int mm = a; if ((b & 15) > (mm & 15)) mm = b; if ((cc & 15) > (mm & 15)) mm = cc; if ((d & 15) > (mm & 15)) mm = d;
        float fa = (1.0 - m.a) * sf * 510.0; c += uGP[mm >> 4] * (st * (fa > 250.0 ? 0.0 : 1.0 - fa * 0.004)); } } }
  if (sf > 0.0) c = c * (1.0 - (1.0 - m.a) * sf) + m.rgb * sf;
  if (fd > 0.0) c += (fg.gba - c) * fd;
  float vx = float(x) / float(uView.x) - 0.5, vy = float(y) / float(uView.y) - 0.5, vig = (1.0 - vy * vy * uP.y) * uP.z - vx * vx * uP.y * uP.z;
  c *= vig; c.b *= uP.w;
  vec3 bl = vec3(0.0);
  if (uBgain > 0.0) {
    float u = float(qx + uBoff) * 0.25 - 0.5, v = float(qy + uBoff) * 0.25 - 0.5;
    float bx0 = clamp(floor(u), 0.0, float(uFog.x - 1)), bx1 = min(float(uFog.x - 1), bx0 + 1.0), bfx = clamp(u - bx0, 0.0, 1.0);
    float by0 = clamp(floor(v), 0.0, float(uFog.y - 1)), by1 = min(float(uFog.y - 1), by0 + 1.0), bfy = clamp(v - by0, 0.0, 1.0);
    bl = (texelFetch(tBLO, ivec2(bx0, by0), 0).rgb * ((1.0 - bfx) * (1.0 - bfy)) + texelFetch(tBLO, ivec2(bx1, by0), 0).rgb * (bfx * (1.0 - bfy))
        + texelFetch(tBLO, ivec2(bx0, by1), 0).rgb * ((1.0 - bfx) * bfy) + texelFetch(tBLO, ivec2(bx1, by1), 0).rgb * (bfx * bfy)) * (255.0 * uBgain);
  }
  float dth = uBay[((Y2 & 3) << 2) | (X2 & 3)];
  vec3 q = min(floor(tm(c) + dth + bl), 255.0) * (1.0 / 255.0);
  o = vec4(q * ca, ca);
}`;
// kleine Bodenschatten der feinen Figuren (wie drawFig in nahdetail.js): Ellipse, dunkelt das Bild darunter ab
const VSS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aE;   /* fx, fy, rw, rh */
layout(location = 1) in float aD;
uniform vec2 uO;                   /* OW, OH */
out vec4 vE; flat out float vD;
void main() { vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0; vec2 px = aE.xy + c * (aE.zw + 2.0) + 0.5;
  vE = aE; vD = aD; gl_Position = vec4(px.x / uO.x * 2.0 - 1.0, 1.0 - px.y / uO.y * 2.0, 0.0, 1.0); }`;
const FSS = HEAD + `
uniform sampler2D tKIND, tDEP; uniform ivec2 uOK;   /* OH, K */
in vec4 vE; flat in float vD; out vec4 o;
void main() { ivec2 fc = ivec2(gl_FragCoord.xy); int X2 = fc.x, Y2 = uOK.x - 1 - fc.y;
  vec2 e = (vec2(float(X2), float(Y2)) - vE.xy) / vE.zw; float q = dot(e, e); if (q > 1.0) discard;
  ivec2 p = ivec2(X2 / uOK.y, Y2 / uOK.y);
  if (int(texelFetch(tKIND, p, 0).r * 255.0 + 0.5) == 2 && texelFetch(tDEP, p, 0).r > vD + 3.0) discard;
  float k = 0.6 + 0.3 * q; o = vec4(k, k, k, 1.0); }`;

function prog(vs, fs, names) {
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programm: ' + gl.getProgramInfoLog(p));
  gl.deleteShader(a); gl.deleteShader(b); gl.useProgram(p);
  const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i), nm = u.name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(p, u.name); }
  names.forEach((nm, i) => { if (U[nm]) gl.uniform1i(U[nm], i); });   /* Textur-Plätze fest nach Liste */
  return { p, U, names };
}
// ---------- Texturen ----------
function tex2(ifmt, fmt, type, w, h) { ST.neu++; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { t, fmt, type, w, h }; }
function tex3(ifmt, w, n) { ST.neu++; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, ifmt, w, w, n);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t; }
function del(o) { if (!o) return; for (const k in o) { const t = o[k]; if (t) gl.deleteTexture(t.t || t); } }
// Ausschnitt (cx, cy, w×h) aus einem Welt-Feld der Breite W hochladen – ohne JS-Schleife
// Texturen sind auf Vorrat größer (64er-Raster, wachsen nur) – gebraucht wird die Ecke w×h. So legt Fingerzoom nicht in jedem Bild alles neu an.
const vorrat = (alt, w, r) => (w <= alt ? alt : Math.ceil(w / r) * r);
function upWin(T, arr, W, cx, cy) { gl.bindTexture(gl.TEXTURE_2D, T.t); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, cx); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, cy); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, R.vw, R.vh, T.fmt, T.type, arr); }
function upAll(T, arr, w, h) { gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, T.fmt, T.type, arr); }
const flat0 = () => { gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); };
function bind(P, tex) { gl.useProgram(P.p); P.names.forEach((nm, i) => { const t = tex[nm]; if (!t) return; gl.activeTexture(gl.TEXTURE0 + i); if (t.t) gl.bindTexture(gl.TEXTURE_2D, t.t); else gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); }); gl.activeTexture(gl.TEXTURE0 + 15); }

// ---------- Start / Ende ----------
const NA = ['tKIND', 'tSKY', 'tSUNB', 'tALB', 'tEMI', 'tNRM', 'tSNW', 'tLD', 'tWR', 'tWG', 'tWB', 'tWV', 'tRO'].concat(NEU ? ['tSF', 'tDEP'] : []);
const NB = ['tA0', 'tA1', 'tA2', 'tA3', 'tFR', 'tFG', 'tFB', 'tNOF', 'tMASK', 'tFOG', 'tBLO', 'tMAP', 'tCR', 'tCS', 'tCE', 'tSW'];
const NS = ['tKIND', 'tDEP'];
// Speicher der Grafikkarte wirklich freigeben (Texturen und Leinwand); wird sie wieder gebraucht, legt init() alles neu an
function leeren() { hideCv(); const g0 = gl, r = R; if (g0) { try { if (r && !g0.isContextLost()) { for (const o of [r.W, r.A, r.V, r.F, r.C, r.M]) del(o); g0.deleteBuffer(r.sbuf); g0.deleteFramebuffer(r.fbo); } const e = g0.getExtension('WEBGL_lose_context'); const c = cv; cv = null; gl = null; R = null; LOST = false; if (c) { if (c.parentNode) c.remove(); if (e && !g0.isContextLost()) e.loseContext(); c.width = c.height = 1; } } catch (e) { cv = null; gl = null; R = null; } } drew = false; Q0 = null; FVN = new Uint32Array(0); u8c = u8b = null; }
function kill(why, leise) { DEAD = why || 'aus'; ST.fallback = DEAD; leeren(); if (why && !leise) console.warn('NAHGL aus, zurück auf 2D:', why); }
function build() {   /* alles am Kontext neu anlegen (Start und nach „Kontext wieder da“) */
  R = null;
  if (gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < 16 || gl.getParameter(gl.MAX_DRAW_BUFFERS) < 4) throw new Error('zu wenige Textur-Plätze/Zielbilder');
  const f32 = !!gl.getExtension('EXT_color_buffer_float'), f16 = f32 || !!gl.getExtension('EXT_color_buffer_half_float'); if (!f16) throw new Error('keine Kommazahl-Zielbilder');
  const r = { f32, PA: prog(VS, FSA, NA), PB: prog(VS, FSB, NB), PS: prog(VSS, FSS, NS), W: null, A: null, V: null, F: null, C: null, M: null, fbo: gl.createFramebuffer(), vao: gl.createVertexArray(), vaoS: gl.createVertexArray(), sbuf: gl.createBuffer(), scap: 0,
    vw: 0, vh: 0, tw: 0, th: 0, fw: 0, fh: 0, mw: 0, mh: 0, gt: -1e9, cd: 0, nl: 0, L: [], keyS: '', keyW: '', keyU: '', ageA: 0, maxL: gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS), maxT: gl.getParameter(gl.MAX_TEXTURE_SIZE), chk: 3 };
  gl.bindVertexArray(r.vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, r.sbuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); r.gpu = String((dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '?');
  R = r;
}
function init() {
  if (gl) return true;
  cv = document.createElement('canvas'); cv.id = 'nahgl'; cv.style.cssText = 'position:fixed;left:0;top:0;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;display:none';
  const c = cv; c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (cv !== c) return; LOST = true; R = null; ST.lost++; hideCv(); if (performance.now() - wiederT > 60000) lostN = 0; if (++lostN >= 4) kill('Kontext zu oft verloren'); }, false);   /* iPhone: Kontext weg → still 2D, bis er wieder da ist; nach 60 s stabilem Betrieb zählt es wieder von vorn */
  c.addEventListener('webglcontextrestored', () => { if (cv !== c || DEAD) return; try { build(); LOST = false; fails = 0; wiederT = performance.now(); } catch (e) { kill(String(e && e.message || e)); } }, false);
  try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) { kill('kein WebGL2'); return false; }
  try { build(); } catch (e) { kill(String(e && e.message || e)); return false; }
  if (FEST === null && !SOFT && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(R.gpu)) { kill('nur nachgebildete Grafikkarte', true); return false; }
  return true;
}
function hideCv() { if (cv && shown) { cv.style.display = 'none'; shown = false; } }

// ---------- Speicher-Deckel ----------
// Kachel = CD×CD × (4 + 2 + 4) Byte. Handy: höchstens 16 MB Kacheln (K=2: 96 Stück), PC: 64 MB (K=2: 390 Stück).
// Dazu Bildausschnitte (31 Byte je normalem Bildpunkt), 4 Zwischenbilder (je 16 Byte) und das Bild selbst: am Handy zusammen < 30 MB.
const capBytes = () => (coarse() ? 16 : 64) * 1048576;
function layersFor(need, CD) { const per = CD * CD * 10, max = Math.min(R.maxL, 1024, Math.floor(capBytes() / per)); if (need > max) return 0; return Math.min(max, Math.max(need + 8, Math.ceil(need * 1.25), CD <= 128 ? 64 : 0));   /* gleich Platz für den ganz weiten Zoom – Neuanlegen heißt alle Kacheln neu hochladen */ }
function sizeNow() { if (!R) return 0; let b = R.nl * R.cd * R.cd * 10 + R.tw * R.th * (32 + 4 * (R.f32 ? 16 : 8) + 14 + 12 /* tSW: 3 Schichten */) + R.fw * R.fh * 20 + R.mw * R.mh * 4; if (cv) b += cv.width * cv.height * 8; return b; }

// ---------- ein Bild ----------
let Q0 = null, FVN = new Uint32Array(0), fvS = 1, SH = new Float32Array(0), MAPB = new Uint8Array(0), u8c = null, u8b = null;
function draw(Q) {
  const P = Q.P, K = Q.K, CD = Q.CD, VW = P.VW, VH = P.VH, W = P.W, H = P.H, cx = Q.cx, cy = Q.cy, VT = Q.VT, vtW = Q.vtW, vtH = Q.vtH, F = P.F, WS = P.WS, fogD = P.fogD, fw = P.fw, fh = P.fh;
  if (!F || !WS || !WS.r || !fogD) return false;
  if (cx < 0 || cy < 0 || cx + VW > W || cy + VH > H) return miss('Rand');
  const OW = VW * K, OH = VH * K; if (OW > R.maxT || OH > R.maxT || CD > R.maxT) { ZUV = { n: 0, a: VW * VH }; return miss('Bild zu groß'); }
  const t0 = performance.now();
  // 1) Kachel-Stapel: genug Platz? (sonst 2D für dieses Bild)
  const need = vtW * vtH;
  if (CD !== R.cd || need > R.nl) { const n = layersFor(need, CD); if (!n) { ZUV = { n: need, a: VW * VH }; return miss('zu viele Kacheln (' + need + ')'); } del(R.C);
    R.C = { tCR: tex3(gl.RGBA8, CD, n), tCS: tex3(gl.RG8, CD, n), tCE: tex3(gl.RGBA8, CD, n) }; R.cd = CD; R.nl = n; R.L = new Array(n).fill(null); ST.layers = n; }
  // 2) Bildausschnitt-Texturen bei neuer Größe
  if (VW !== R.vw || VH !== R.vh) { R.vw = VW; R.vh = VH; R.gt = t0; }
  if (VW > R.tw || VH > R.th) { del(R.W); del(R.A); del(R.V); const dreh = R.tw > VW * 1.5 || R.th > VH * 1.5;   /* gedreht: nicht in beide Richtungen aufblasen */
    const TW = R.tw = Math.min(R.maxT, vorrat(dreh ? 0 : R.tw, VW, 64)), TH = R.th = Math.min(R.maxT, vorrat(dreh ? 0 : R.th, VH, 64));
    const u8 = gl.UNSIGNED_BYTE, u16 = gl.UNSIGNED_SHORT, r8 = () => tex2(gl.R8, gl.RED, u8, TW, TH), r16 = () => tex2(gl.R16UI, gl.RED_INTEGER, u16, TW, TH), rgb = () => tex2(gl.RGB8, gl.RGB, u8, TW, TH), rf = () => tex2(gl.R32F, gl.RED, gl.FLOAT, TW, TH);
    R.W = { tKIND: r8(), tSKY: r8(), tSUNB: r8(), tALB: rgb(), tEMI: rgb(), tNRM: tex2(gl.RGB8_SNORM, gl.RGB, gl.BYTE, TW, TH), tSNW: r8(), tLD: tex2(gl.RGB16UI, gl.RGB_INTEGER, u16, TW, TH), tWR: r16(), tWG: r16(), tWB: r16(), tWV: r16(), tDEP: rf(), tRO: r8() }; if (NEU) R.W.tSF = tex2(gl.RG8, gl.RG, u8, TW, TH);
    const af = R.f32 ? gl.RGBA32F : gl.RGBA16F, at = R.f32 ? gl.FLOAT : gl.HALF_FLOAT, a = () => tex2(af, gl.RGBA, at, TW, TH); R.A = { tA0: a(), tA1: a(), tA2: a(), tA3: a() };
    R.V = { tFR: rf(), tFG: rf(), tFB: rf(), tNOF: r8(), tMASK: r8(), tSW: null }; { ST.neu++; const t = R.V.tSW = gl.createTexture(), A2 = gl.TEXTURE_2D_ARRAY; gl.bindTexture(A2, t); gl.texStorage3D(A2, 1, gl.RGBA8, TW, TH, 3); gl.texParameteri(A2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(A2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(A2, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(A2, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); R.swg = -1; }   /* 36-GRAFIK */
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo); ['tA0', 'tA1', 'tA2', 'tA3'].forEach((k, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, R.A[k].t, 0));
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2, gl.COLOR_ATTACHMENT3]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Zwischenbild nicht nutzbar');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); R.keyS = ''; }
  if (FVN.length < VW * VH) FVN = new Uint32Array(R.tw * R.th);
  if (fw > R.fw || fh > R.fh) { del(R.F); const dreh = R.fw > fw * 1.5 || R.fh > fh * 1.5; R.fw = vorrat(dreh ? 0 : R.fw, fw, 16); R.fh = vorrat(dreh ? 0 : R.fh, fh, 16); R.F = { tFOG: tex2(gl.RGBA32F, gl.RGBA, gl.FLOAT, R.fw, R.fh), tBLO: tex2(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, R.fw, R.fh) }; }
  if (vtW > R.mw || vtH > R.mh) { del(R.M); R.mw = vorrat(R.mw, vtW, 8); R.mh = vorrat(R.mh, vtH, 8); R.M = { tMAP: tex2(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, R.mw, R.mh) }; } if (MAPB.length < need * 4) MAPB = new Uint8Array(need * 8);
  // Leinwand: beim Zoomen nur wachsen lassen (gezeichnet wird die linke obere Ecke, der Rest ist durchsichtig); steht der Zoom 0,4 s, wieder genau passend
  const ruhig = t0 - R.gt > 400, cw = ruhig ? OW : Math.max(OW <= cv.width ? cv.width : Math.min(R.maxT, R.tw * K), OW), ch = ruhig ? OH : Math.max(OH <= cv.height ? cv.height : Math.min(R.maxT, R.th * K), OH);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; ST.leinw++; } const CHO = ch - OH;
  // 3) Kacheln: Platz zuteilen, geänderte hochladen (höchstens ein paar je Bild – der Rest zeigt so lange das normale Bild)
  flat0(); frameN++; let ups = 0, vsum = 0; const L = R.L, nl = R.nl, upMax = coarse() ? 8 : 24, t = Q.t, mb = MAPB;
  for (let k = 0; k < need; k++) { const c = VT[k], li = c ? c._gl : undefined; if (li !== undefined && li < nl && L[li] && L[li].c === c) L[li].last = frameN; }   /* sichtbare Kacheln zuerst als gebraucht merken – nie eine sichtbare verdrängen */
  for (let k = 0; k < need; k++) { const c = VT[k], m = k * 4; mb[m + 2] = 0; if (!c || !c.an || !c.rgb) continue; vsum += c.v;
    let li = c._gl; let e = li !== undefined && li < nl ? L[li] : null;
    if (!e || e.c !== c) { if (ups >= upMax) continue; li = -1; let old = -1, ot = frameN;
      for (let q = 0; q < nl; q++) { const o = L[q]; if (!o) { li = q; break; } if (o.last < ot) { ot = o.last; old = q; } }
      if (li < 0) li = old; if (li < 0) continue; e = L[li] = { c, v: -1, last: frameN, emi: false }; c._gl = li; }
    e.last = frameN;
    if (e.v !== c.v) { if (ups >= upMax && e.v < 0) continue;
      if (ups < upMax) { ups++; e.v = c.v; e.emi = !!c.emi;
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.C.tCR); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, li, CD, CD, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c.rgb.buffer, c.rgb.byteOffset, CD * CD * 4));
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.C.tCS); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, li, CD, CD, 1, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(c.sh.buffer, c.sh.byteOffset, CD * CD * 2));
        if (c.emi) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.C.tCE); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, li, CD, CD, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c.emi.buffer, c.emi.byteOffset, CD * CD * 4)); } } }
    const age = t - c.zs; mb[m] = li & 255; mb[m + 1] = li >> 8; mb[m + 2] = age >= 120 ? 255 : Math.max(8, (age / 120 * 255) | 0); mb[m + 3] = e.emi ? 255 : 0; }
  ST.chunksUp += ups; upAll(R.M.tMAP, mb.subarray(0, need * 4), vtW, vtH); const t1 = performance.now(); ST.tC = ST.tC * 0.9 + (t1 - t0) * 0.1;
  // 4) Durchgang A: nur wenn Kamera, Licht oder eine Kachel/Welt sich geändert hat (Welt-Ausschnitt zur Sicherheit spätestens jedes 30. Bild neu)
  const amb = F.amb, sun = F.sun, il = F.lamp / P.LSC, ie = F.emiK / P.ESC, night = F.dark, ex = F.exp, okv = WS.ok || WS.ver, sl = Q.sl, SNA = P.SNA || [0, 0, 0], SUN = (window.WART && WART.SUN) || [0, 0, 1];
  /* drei Schlüssel: Welt-Ausschnitt (Kamera/Kacheln), Zwischenspeicher WS (dazu Lichtstand, laufende Bänder), Licht-Werte. Wandert nur die Sonne, wird nichts hochgeladen – nur neu gerechnet */
  const ro = (window.G36 && G36.teile && G36.teile.rand && G36.ro && G36.ro.length === W * H) ? G36.ro : null, keyS = cx + ',' + cy + ',' + vsum + ',' + W + ',' + VW + ',' + VH + ',' + (ro ? 1 : 0), keyW = keyS + ',' + WS.ver + ',' + okv + ',' + WS.cyc, keyU = amb[0] + ',' + amb[1] + ',' + amb[2] + ',' + sun[0] + ',' + sun[1] + ',' + sun[2] + ',' + il + ',' + ie + ',' + sl;
  const old = ++R.ageA >= 30, nS = old || keyS !== R.keyS, nW = nS || keyW !== R.keyW;
  if (nW || keyU !== R.keyU) { R.keyU = keyU; const w = R.W, ta = performance.now(); ST.passA++;
    if (nS) { R.keyS = keyS; R.ageA = 0; ST.upS++; upWin(w.tKIND, P.KIND, W, cx, cy); upWin(w.tSKY, P.SKY, W, cx, cy); upWin(w.tSUNB, P.SUNB, W, cx, cy); upWin(w.tALB, P.ALB, W, cx, cy); upWin(w.tEMI, P.EMI, W, cx, cy); upWin(w.tNRM, P.NRM, W, cx, cy);
      if (P.SNW) upWin(w.tSNW, P.SNW, W, cx, cy); upWin(w.tLD, P.LD, W, cx, cy); upWin(w.tDEP, P.DEP, W, cx, cy); if (NEU && P.SF8) upWin(w.tSF, P.SF8, W, cx, cy); }
    if (nW) { R.keyW = keyW; ST.upW++; upWin(w.tWR, WS.r, W, cx, cy); upWin(w.tWG, WS.g, W, cx, cy); upWin(w.tWB, WS.b, W, cx, cy); upWin(w.tWV, WS.v, W, cx, cy); if (ro) upWin(w.tRO, ro, W, cx, cy); }
    flat0(); bind(R.PA, w); const U = R.PA.U; gl.uniform3f(U.uAmb, amb[0], amb[1], amb[2]); gl.uniform3f(U.uSun, sun[0], sun[1], sun[2]); gl.uniform3f(U.uSNA, SNA[0], SNA[1], SNA[2]); gl.uniform3f(U.uSunV, SUN[0], SUN[1], SUN[2]); gl.uniform4f(U.uQ, il, ie, P.SNW ? sl : 0, okv); gl.uniform1f(U.uRO, ro ? 1 : 0); { const T = window.G36 && G36.randTP || [0, 0, 0]; gl.uniform3f(U.uRT, T[0], T[1], T[2]); } if (NEU) gl.uniform1f(U.uSY, cy - P.OY);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo); gl.viewport(0, 0, VW, VH); gl.bindVertexArray(R.vao); if (MESS) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); } gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    ST.up = ST.up * 0.9 + (performance.now() - ta) * 0.1; }
  // 5) je Bild: normales Bild, Masken, Nebel, Leuchten
  const t2 = performance.now(), v = R.V, n = VW * VH; upAll(v.tFR, P.fR, VW, VH); upAll(v.tFG, P.fG, VW, VH); upAll(v.tFB, P.fB, VW, VH); { const sw = P.swb && window.G36 ? G36.sw : null; if (NZ.length < n) NZ = new Uint8Array(R.tw * R.th); const NOF = P.NOF, Z = sw ? P.swz : null, KD = P.KIND;   /* 46-HD: dazu die Art des normalen Punkts (Bit 3–4: 1 Boden, 2 Körper) – Durchgang B holt an Umrissen das Licht vom passenden Nachbarn */ for (let y = 0, o = 0; y < VH; y++) { const wr = (y + cy) * W + cx; for (let x = 0; x < VW; x++, o++) NZ[o] = (NOF[o] ? 128 : 0) | ((KD[wr + x] & 3) << 3) | (Z ? Z[o] : 0); } upAll(v.tNOF, NZ, VW, VH); }   /* 36-GRAFIK: NOF + Höhen-Stufe der Figuren */ upAll(v.tMASK, Q.MASK.length === n ? Q.MASK : Q.MASK.subarray(0, n), VW, VH);
  upAll(R.F.tFOG, fogD.length === fw * fh * 4 ? fogD : fogD.subarray(0, fw * fh * 4), fw, fh);
  const SWq = P.swb && window.G36 ? G36.sw : null, swOn = !!SWq, GZq = P.gz && P.spg ? P.gz : null, A3 = gl.TEXTURE_2D_ARRAY;   /* 36-GRAFIK: Nebel-Puffer nur hochladen, wenn er sich geändert hat */
  if (swOn && (R.swg !== SWq.gen || R.swn !== n)) { R.swg = SWq.gen; R.swn = n; gl.bindTexture(A3, v.tSW); [SWq.be, SWq.bg].forEach((b, li) => gl.texSubImage3D(A3, 0, 0, 0, li, VW, VH, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(b.buffer, 0, n * 4))); if (!GZq) { gl.texSubImage3D(A3, 0, 0, 0, 2, VW, VH, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(SWq.bl.buffer, 0, n * 4)); R.gzk = ''; } }
  if (GZq) { const S = P.spg, bl = swOn ? SWq.bl : null, key = (swOn ? SWq.gen : -1) + ',' + cx + ',' + cy + ',' + n + ',' + P.bakeV;   /* Glanz: Schicht 2 = Lampenlicht des Nebels (rgb) + Lichtbahn-Byte (Alpha); nur neu, wenn sich Kamera, Nebel oder gebackene Welt ändern */
    if (key !== R.gzk) { R.gzk = key; if (GL2.length < n) GL2 = new Uint32Array(R.tw * R.th); for (let y = 0, o = 0; y < VH; y++) { const wi = (y + cy) * W + cx; if (bl) for (let x = 0; x < VW; x++, o++) GL2[o] = ((bl[o] & 0xffffff) | (S[wi + x] << 24)) >>> 0; else for (let x = 0; x < VW; x++, o++) GL2[o] = (S[wi + x] << 24) >>> 0; }
      gl.bindTexture(A3, v.tSW); gl.texSubImage3D(A3, 0, 0, 0, 2, VW, VH, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(GL2.buffer, 0, n * 4)); } }
  else if (R.gzk) { R.gzk = ''; R.swg = -1; }
  const bgain = Q.bgain; if (bgain) { const bd = window.G36 && G36.scheinWeich ? G36.scheinWeich(P.bloom.data, fw, fh) /* 46-HD: Lampenschein weich und rund */ : P.bloom.data; if (u8c !== bd) { u8c = bd; u8b = new Uint8Array(bd.buffer, bd.byteOffset, bd.length); } upAll(R.F.tBLO, u8b, fw, fh); }
  const t3 = performance.now(); ST.tV = ST.tV * 0.9 + (t3 - t2) * 0.1;
  // 6) Durchgang B
  bind(R.PB, R.A); bind(R.PB, v); bind(R.PB, R.F); bind(R.PB, R.M); bind(R.PB, R.C); const U = R.PB.U, offx = cx & 3, offy = cy & 3, vk = 0.5 + night * 0.5;
  gl.uniform4i(U.uView, VW, VH, OW, ch); gl.uniform4i(U.uCam, cx, cy, offx, offy); gl.uniform4i(U.uVT, Q.vtA, Q.vtB, K, 6); gl.uniform2i(U.uFog, fw, fh); gl.uniform1i(U.uSW, swOn ? 1 : 0); gl.uniform1i(U.uGZ, GZq ? 1 : 0); if (GZq) gl.uniform3fv(U.uGP, GZq.p);
  if (swOn) { const q = SWq, tp = q.tp || [0, 0, 0]; gl.uniform3fv(U.uSC, q.c); gl.uniform3f(U.uSA, q.al[0], q.al[1], q.al[2]); gl.uniform3f(U.uSZK, q.zk[0], q.zk[1], q.zk[2]); gl.uniform3f(U.uSTP, tp[0], tp[1], tp[2]); gl.uniform4f(U.uSP, q.at, q.cap, q.kd, q.fr); gl.uniform2f(U.uSQ, q.g0, q.g1); }
  gl.uniform3f(U.uAmb, amb[0], amb[1], amb[2]); gl.uniform3f(U.uSun, sun[0], sun[1], sun[2]); gl.uniform3f(U.uSNA, SNA[0], SNA[1], SNA[2]); gl.uniform4f(U.uP, ie, vk, ex, 1 + night * 0.05); gl.uniform1f(U.uSL, P.SNW ? sl : 0); gl.uniform1f(U.uBgain, bgain || 0); gl.uniform1i(U.uBoff, P.g36bl ? 0 : 2);
  if (!R.bay) { R.bay = 1; gl.uniform1fv(U.uBay, new Float32Array(P.BAY)); }
  gl.viewport(0, CHO, OW, OH); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(R.vao); if (MESS) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (PROBE) { const px = new Uint8Array(OW * OH * 4); gl.readPixels(0, CHO, OW, OH, gl.RGBA, gl.UNSIGNED_BYTE, px); PROBE = { w: OW, h: OH, px }; gl.bindVertexArray(null); return false; }   /* Prüfskript: GL-Bild (Welt, ohne Figuren-Schatten) merken, dann rechnet 2D dasselbe Bild */
  // 7) Bodenschatten der feinen Figuren
  const D = Q.DRAW; let ns = 0; if (D && D.length) { if (SH.length < D.length * 5) SH = new Float32Array(D.length * 5 + 100); const dx = Math.round(F.day * 2);
    for (const it of D) { if (it.t !== 0) continue; const sp = it.sp, rw = Math.max(3, it.h.w * 0.2), o = ns * 5; SH[o] = (it.x + sp.ax) * K + dx; SH[o + 1] = (it.y + sp.ay) * K; SH[o + 2] = rw; SH[o + 3] = rw * 0.45; SH[o + 4] = it.d; ns++; } }
  if (ns) { bind(R.PS, R.W); const US = R.PS.U; gl.uniform2f(US.uO, OW, OH); gl.uniform2i(US.uOK, ch, K); gl.bindVertexArray(R.vaoS); gl.bindBuffer(gl.ARRAY_BUFFER, R.sbuf);
    if (R.scap < ns * 20) { R.scap = Math.max(ns * 20, 2000); gl.bufferData(gl.ARRAY_BUFFER, R.scap, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, SH, 0, ns * 5);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); gl.disable(gl.BLEND); }
  gl.bindVertexArray(null);
  if (R.chk > 0) { R.chk--; const er = gl.getError(); if (er && er !== gl.CONTEXT_LOST_WEBGL) throw new Error('GL-Fehler ' + er); }   /* nur in den ersten Bildern prüfen (teuer) */
  if (gl.isContextLost()) return false;
  // 8) Leinwand direkt über dem Spielbild, unter der Figuren-Leinwand (#nah)
  if (game.nextElementSibling !== cv) game.after(cv);
  const st = cv.style, gs = P.cvs.style, a = window.NAH ? NAH.alpha : 1, op = a >= 1 ? '1' : (+a).toFixed(3);
  const sw = cw === OW ? gs.width : parseFloat(gs.width) * cw / OW + 'px', sh = ch === OH ? gs.height : parseFloat(gs.height) * ch / OH + 'px'; if (st.width !== sw) st.width = sw; if (st.height !== sh) st.height = sh; if (st.opacity !== op) st.opacity = op; if (!shown) { st.display = 'block'; shown = true; }
  Q0 = Q; Q0.offx = offx; Q0.offy = offy; Q0.vk = vk; Q0.ex = ex; fvS++; drew = true; fails = 0;
  const t4 = performance.now(); ST.tB = ST.tB * 0.9 + (t4 - t3) * 0.1; ST.frames++; ST.ms = ST.ms * 0.9 + (t4 - t0) * 0.1; ST.bytes = sizeNow(); ST.fallback = '';
  return true;
}
function miss(why) { ST.fallback = why; return false; }
function world(Q) {
  if (!WANT || DEAD || LOST) return false;
  if (!gl && !init()) return false; if (!R || gl.isContextLost()) return false;
  try { return draw(Q); }
  catch (e) { if (++fails >= 2) kill(String(e && e.message || e)); else { ST.fallback = String(e && e.message || e); R.keyS = ''; } return false; }
}
// 36-GRAFIK Bodennebel 2: fertig geschnittener Nebel eines normalen Bildpunkts für die Figuren (nach Höhe, sonst kein Nebel auf NOF-Punkten) – gleiche Regel wie render.js finalPass
let NZ = new Uint8Array(0), GL2 = new Uint32Array(0);
function swOne(P, o) { const B = P.swb; if (!B) return 0; const s = B[o]; if (!(s & 255)) return 0; const zc = P.swz[o]; if (zc) return zc > 3 ? 0 : ((s & 0xffffff00) | Math.max(1, ((s & 255) * G36.swZT[zc]) | 0)) >>> 0; return P.NOF[o] ? 0 : s; }
// Nebel/Randabdunklung für einen normalen Bildpunkt (für die Figuren in nahdetail.js put) – nur dort, wo wirklich eine Figur gezeichnet wird
function fv(o, FV) {
  if (FVN[o] === fvS) return; FVN[o] = fvS; const Q = Q0, P = Q.P, VW = P.VW, x = o % VW, y = (o - x) / VW, fogD = P.fogD, fw4 = P.fw * 4;
  const qy = y + Q.offy, r0 = (qy >> 2) * fw4, r1 = r0 + fw4, ty = (qy & 3) * 0.25, qx = x + Q.offx, j0 = (qx >> 2) << 2, j1 = j0 + 4, tx = (qx & 3) * 0.25, f5 = o * 5;
  const a0 = fogD[r0 + j0] + (fogD[r1 + j0] - fogD[r0 + j0]) * ty, b0 = fogD[r0 + j1] + (fogD[r1 + j1] - fogD[r0 + j1]) * ty; let fd = a0 + (b0 - a0) * tx; if (fd <= 0.003 || P.NOF[o]) fd = 0; FV[f5] = fd;
  for (let k = 1; k < 4; k++) { const a = fogD[r0 + j0 + k] + (fogD[r1 + j0 + k] - fogD[r0 + j0 + k]) * ty, b = fogD[r0 + j1 + k] + (fogD[r1 + j1 + k] - fogD[r0 + j1 + k]) * ty; FV[f5 + k] = a + (b - a) * tx; }
  const sw = swOne(P, o); if (sw) { const a = (sw & 255) * (1 / 510), f1 = 1 - (1 - a) * (1 - fd), w = a * (1 - fd) / f1, u = 1 - w; FV[f5 + 1] = ((sw >>> 8) & 255) * (1 / 120) * w + FV[f5 + 1] * u; FV[f5 + 2] = ((sw >>> 16) & 255) * (1 / 120) * w + FV[f5 + 2] * u; FV[f5 + 3] = (sw >>> 24) * (1 / 120) * w + FV[f5 + 3] * u; FV[f5] = f1; }   /* 36-GRAFIK */
  const vx = x / VW - 0.5, vy = y / P.VH - 0.5; FV[f5 + 4] = (1 - vy * vy * Q.vk) * Q.ex - vx * vx * Q.vk * Q.ex;
}
// NAH.frame einhüllen: zeichnet nahdetail.js in einem Bild nicht über die Grafikkarte (ausgeblendet, Rückfall, Übersicht), verschwindet die GL-Leinwand
function wrap() { const N = window.NAH; if (!N || N._gl34) return !!N; const f0 = N.frame; N._gl34 = 1; N.frame = function (api, real) { drew = false; if (ZUV && api && api.VW * api.VH < ZUV.a) ZUV = null; f0(api, real); if (!drew) hideCv(); }; return true; }
if (!wrap()) addEventListener('load', wrap);
if (WANT && FEST === null) queueMicrotask(init);   /* Handy: Grafikkarte schon beim Laden vorbereiten, damit später nichts hängt */

let PROBE = null, MESS = false;   /* MESS (nur Prüfskripte ohne echte Grafikkarte): Grafikkarte zeichnet nur 1 Bildpunkt – alle Aufrufe und Uploads bleiben gleich, so lässt sich die reine Prozessor-Zeit messen */
window.NAHGL = {
  get on() { return WANT && !DEAD && !LOST && !ZUV; },   /* ZUV: dieser Ausschnitt braucht mehr Kacheln als erlaubt – ehrlich „aus“ melden */
  leeren,
  an(v) { FEST = v == null ? null : !!v; WANT = FEST === null ? AUTO : FEST; if (WANT) { if (DEAD && DEAD !== 'kein WebGL2' && FEST) { DEAD = ''; fails = 0; if (gl && !R && !LOST) try { build(); } catch (e) { kill(String(e && e.message || e)); } } wrap(); } else hideCv(); return this.on; },
  /* Automatik (Regler in nahdetail.js): frei = darf wählen, auto = jetziger Weg */ get frei() { return FEST === null && !DEAD && !LOST; }, get auto() { return AUTO; }, set auto(v) { AUTO = !!v; if (FEST === null) { WANT = AUTO; if (!WANT) hideCv(); else if (!DEAD && !LOST && !gl) init(); } },
  world, fv,
  get anker() { return shown && cv && cv.parentNode && game.nextElementSibling === cv ? cv : null; },   /* nahdetail.js hängt seine Leinwand direkt dahinter */
  get dead() { return DEAD; }, get lost() { return LOST; }, get gpu() { return R ? R.gpu : ''; }, get cv() { return cv; },
  get stats() { return Object.assign({ on: this.on, dead: DEAD, lost: LOST, gpu: R ? R.gpu : '', f32: R ? R.f32 : null, mb: +(sizeNow() / 1048576).toFixed(1), capMb: capBytes() / 1048576 }, ST); },
  /* Prüfskripte: */ probe() { PROBE = true; }, get shot() { return PROBE && PROBE.px ? PROBE : null; }, probeEnd() { PROBE = null; },
  mess(v) { MESS = !!v; },
  lose() { const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) { e.loseContext(); return e; } return null; },
};
})();
