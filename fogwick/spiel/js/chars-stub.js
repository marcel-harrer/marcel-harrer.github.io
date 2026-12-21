// Platzhalter-Figuren: wird nur benutzt, wenn js/chars.js (Agent FIGUREN) fehlt oder nicht geladen wurde.
if (!window.CHARS) (function () {
  const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const COL = { slime: '#3fae5a', ghost: '#c8d4f0', shroom: '#c4423a', skel: '#e4dcc8', knight: '#9aa4b0', archer: '#4a7a3a', mage: '#6a4aa0', boss: '#d8b048' };
  const cache = {};
  function make(type, frame, dir) {
    const big = type === 'boss', w = big ? 20 : 14, h = big ? 26 : 20, n = w * h;
    const s = { w, h, ax: w >> 1, ay: h - 1, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) };
    const c = lin(COL[type] || '#888888'), bob = frame & 1, cx = w / 2, cy = h * 0.55 - bob, rx = w * 0.36, ry = h * 0.42;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, e = nx * nx + ny * ny; if (e > 1) continue;
      const i = y * w + x, nz = Math.sqrt(1 - e);
      s.nrm[i * 3] = nx; s.nrm[i * 3 + 1] = nz * 0.8; s.nrm[i * 3 + 2] = -ny * 0.6 + 0.3;
      const eye = dir < 2 && Math.abs(ny + 0.3) < 0.14 && Math.abs(Math.abs(nx) - 0.32) < 0.12;
      const col = eye ? [0.01, 0.01, 0.02] : c; s.alb[i * 3] = col[0]; s.alb[i * 3 + 1] = col[1]; s.alb[i * 3 + 2] = col[2];
      s.a[i] = type === 'ghost' ? 0.75 : 1; s.spec[i] = type === 'slime' ? 0.8 : 0.2;
    }
    return s;
  }
  window.CHARS = {
    types: ['slime', 'ghost', 'shroom', 'skel', 'knight', 'archer', 'mage', 'boss'], frames: 4,
    get(type, frame, dir) { const k = type + frame + dir; return cache[k] || (cache[k] = make(type, frame & 3, dir & 3)); },
    icon(type) { const s = this.get(type, 0, 0), c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d'), im = x.createImageData(32, 32);
      for (let y = 0; y < s.h; y++) for (let i = 0; i < s.w; i++) { const k = y * s.w + i; if (!s.a[k]) continue; const o = ((y + 32 - s.h) * 32 + i + 16 - (s.w >> 1)) * 4, l = 0.6 + 0.4 * Math.max(0, s.nrm[k * 3 + 2]); for (let q = 0; q < 3; q++) im.data[o + q] = 255 * Math.pow(Math.min(1, s.alb[k * 3 + q] * l * 1.3), 1 / 2.2); im.data[o + 3] = 255 * s.a[k]; }
      x.putImageData(im, 0, 0); return c; },
  };
})();
