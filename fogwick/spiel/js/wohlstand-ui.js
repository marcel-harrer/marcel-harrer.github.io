// Fogwick – Wohlstand: Anzeige in Akte (Reiter „Arbeit“) und Bank-Fenster. Daten kommen aus SIM.person(id).wohl (sim.js, Haken // WOHL).
// Liebevoll statt Zahlen-Wand: Klassen-Band + kleine Treppe (wo steht die Person?), 3 Zeilen, Besitz als Pixel-Bildchen, Traum als Satz.
(() => {
'use strict';
if (!window.WOHL) return;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, window.LANG === 'en' ? ',' : '.');
const T = (k, o) => (window.t ? window.t(k, o) : k);
const K = WOHL.KLASSEN, COL = {}; for (const k of K) COL[k.id] = k.col;

// Pixel-Bildchen (je 12×8, eine Zeichenkette je Zeile; Buchstabe = Farbe)
const PAL = { k: '#3a2410', r: '#c0402a', R: '#8a2a1a', b: '#4a7ac0', B: '#2a4a80', w: '#fff6da', g: '#7a7a7a', y: '#f0c040', Y: '#b08018', n: '#9a6a3c', N: '#6a4422', s: '#9ad0f0', c: '#e8d8b8' };
const PIX = {
  auto0: ['............', '...kkkkk....', '..kswswrk...', '.krrrrrrrk..', '.krrrrrrrrk.', '.kkgkkkkgkk.', '...k....k...', '............'],
  auto1: ['............', '..kkkkkkk...', '.kssbsssbk..', 'kbbbbbbbbbk.', 'kbbbbbbbbbbk', 'kkgkkkkkgkkk', '..k.....k...', '............'],
  auto2: ['............', '...kkkkkk...', '..kswwwwsk..', 'kkyyyyyyyykk', 'kyyyyyyyyyyk', 'kkgkkkkkkgkk', '..k......k..', '............'],
  boot: ['.....k......', '.....kw.....', '.....kww....', '.....kwww...', '.....k......', 'knnnnnnnnnnk', '.kNNNNNNNNk.', '..ssssssss..'],
  moebel: ['............', '..kkkkkkkk..', '.knnnnnnnnk.', '.knccccccnk.', 'knnnnnnnnnnk', 'knnnnnnnnnnk', '.k........k.', '............'],
  stern: ['.....k......', '....kyk.....', 'kkkkkyykkkk.', '.kyyyyyyyk..', '..kyyyyyk...', '..kyykyyk...', '.kyk...kyk..', '.k.......k..'],
};
const svgC = new Map();
function pix(id, s) {   // fertige <svg> als Text, einmal je Bildchen gebaut
  const key = id + s; if (svgC.has(key)) return svgC.get(key); const rows = PIX[id]; let r = '';
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = PAL[row[x]]; if (c) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + c + '"/>'; } });
  const out = '<svg class="wl-px" viewBox="0 0 12 8" width="' + 12 * s + '" height="' + 8 * s + '" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>'; svgC.set(key, out); return out;
}

function css() {
  if (document.getElementById('wl-css')) return; const st = document.createElement('style'); st.id = 'wl-css';
  st.textContent = '.wl-card{display:flex;flex-direction:column;gap:5px;margin:2px 0 6px;padding:7px 9px;border:2px solid #c9a46a;border-radius:10px;background:#fff6da;box-shadow:inset 0 2px 0 #fffaf0}'
    + '.wl-top{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}'
    + '.wl-rib{display:inline-flex;align-items:center;gap:6px;padding:2px 10px 2px 8px;border:2px solid #3a2410;border-radius:4px 12px 12px 4px;color:#fff;font-size:16px;line-height:1.15;text-shadow:0 1px 0 rgba(0,0,0,.4);box-shadow:0 2px 0 rgba(58,36,16,.35);white-space:nowrap}'
    + '.wl-rib small{font-size:12px;opacity:.9}'
    + '.wl-st{display:flex;align-items:flex-end;gap:3px;flex:none}.wl-st i{display:block;width:11px;border:2px solid #3a2410;border-bottom-width:3px;border-radius:2px 2px 0 0;opacity:.32}.wl-st i.on{opacity:1;position:relative}.wl-st i.on:after{content:"";position:absolute;left:50%;top:-9px;margin-left:-4px;border:4px solid transparent;border-top:5px solid #3a2410}'
    + '.wl-own{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:14px}.wl-own>span{display:inline-flex;align-items:center;gap:5px;padding:1px 7px 1px 4px;border:1px solid #c9a46a;border-radius:9px;background:#f3dfb0}.wl-px{display:block;image-rendering:pixelated}'
    + '.wl-dream{display:flex;align-items:center;gap:6px;margin:0;font-size:15px;color:#5a3a1a}.wl-help{margin:0;font-size:14px;color:#a8321f}'
    + '.wl-card .kf-kv{margin-top:0;font-size:15px}'
    + '.kbk-w .w-knapp{border-color:' + COL.knapp + '}.kbk-w .w-normal{border-color:' + COL.normal + '}.kbk-w .w-wohlhabend{border-color:' + COL.wohlhabend + '}.kbk-w .w-arm{border-color:' + COL.arm + '}'
    + '.wl-bk{margin:2px 0 0;font-size:13px;line-height:1.3;color:#6b4a28}';
  document.head.appendChild(st);
}

function akte(d) {
  css(); const w = d.wohl; if (!w) return ''; const rg = WOHL.rang(w.k), col = COL[w.k] || '#5a7fb0';
  const stairs = '<span class="wl-st" aria-hidden="true">' + K.map((k, i) => '<i class="' + (i === rg ? 'on' : '') + '" style="height:' + (7 + i * 4) + 'px;background:' + k.col + '"></i>').join('') + '</span>';
  const rows = [[T('wl_a_lohn'), w.lohn > 0 ? T('wl_a_lohnV', { g: fmt(w.lohn) }) : ''], [T('wl_a_spar'), T('wl_a_sparV', { q: w.spar })], [T('wl_a_miete'), w.miete > 0 ? T('wl_a_mieteV', { g: fmt(w.miete) }) : '']].filter(r => r[1]);
  const own = []; if (w.autoK != null && PIX['auto' + w.autoK]) own.push(pix('auto' + w.autoK, 2) + esc(T('wl_a_auto' + w.autoK))); if (w.boot) own.push(pix('boot', 2) + esc(T('wl_a_boot'))); if (w.sach > (w.autoK != null ? 1500 : 0) + (w.boot ? 4000 : 0) + 300) own.push(pix('moebel', 2) + esc(T('wl_a_moebel')));
  return '<div class="wl-card"><div class="wl-top"><span class="wl-rib" style="background:' + col + '">' + esc(T('s_wl_' + w.k)) + '</span>' + stairs + '</div>'
    + (rows.length ? '<div class="kf-kv">' + rows.map(r => '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>').join('') + '</div>' : '')
    + (own.length ? '<div class="wl-own">' + own.map(x => '<span>' + x + '</span>').join('') + '</div>' : '')
    + (w.wunsch ? '<p class="wl-dream">' + pix('stern', 2) + '<span>' + esc(T('wl_w_' + w.wunsch)) + '</span></p>' : '')
    + (w.hilfe ? '<p class="wl-help">' + esc(T('wl_k_hilfe', { w: T('wl_hg_' + w.hilfe) })) + '</p>' : '') + '</div>';
}

function bankNote() {
  css(); const g = WOHL.grenzen();
  return '<p class="wl-bk">' + esc(T('wl_grenzen', { a: fmt(g.knapp), b: fmt(g.normal), c: fmt(g.wohlhabend), d: fmt(g.reich) })) + '<br>' + esc(T('wl_bk_note')) + '</p>';
}

window.WOHLUI = { akte, bankNote, pix };
})();
