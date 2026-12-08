/* VitaHub: medalha toda de polígonos (aro, face e cubo em facetas). Só geometria: serve para SVG na tela e para o canvas do cartão. */
const Medal = (() => {
  'use strict';
  const HEX = [[50, 0], [93, 25], [93, 75], [50, 100], [7, 75], [7, 25]];
  const NAMES = ['', 'BRONZE', 'SILVER', 'GOLD', 'DIAMOND'];
  const METAL = ['', '#d99358', '#c3ccda', '#f4c542', '#6fd3ff'];
  const rgb = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const tone = (h, t) => { const k = t > 0 ? 255 : 0, a = Math.abs(t); return `rgb(${rgb(h).map(v => Math.round(v + (k - v) * a)).join(',')})`; };
  const hexAt = (cx, cy, r) => HEX.map(([x, y]) => [cx + (x - 50) / 50 * r, cy + (y - 50) / 50 * r]);
  /* recorta um polígono qualquer por um polígono convexo (Sutherland-Hodgman) */
  const clip = (poly, win) => {
    let out = poly;
    for (let i = 0; i < win.length && out.length; i++) {
      const a = win[i], b = win[(i + 1) % win.length], inp = out; out = [];
      const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
      inp.forEach((p, j) => {
        const q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q);
        if (sp >= 0) out.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
    }
    return out;
  };
  const strip = (o1, o2, cx, cy) => { // faixa a 30 graus entre dois deslocamentos
    const d = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)], n = [-d[1], d[0]], L = 120;
    const P = (o, s) => [cx + n[0] * o + d[0] * s, cy + n[1] * o + d[1] * s];
    return [P(o1, -L), P(o1, L), P(o2, L), P(o2, -L)];
  };
  const star4 = (cx, cy, r) => [[0, -1], [.24, -.24], [1, 0], [.24, .24], [0, 1], [-.24, .24], [-1, 0], [-.24, -.24]].map(([x, y]) => [cx + x * r, cy + y * r]);

  /* opts: tier 1-4, num (número no cubo) ou null (estrela), on, band (texto da faixa), color (troca o metal) */
  const geo = ({ tier = 1, num = null, on = true, band, color } = {}) => {
    const base = on ? (color || METAL[tier]) : '#4a5063', k = on ? 1 : .35;
    const polys = [], texts = [];
    const add = (p, f) => polys.push({ p, f });
    const out = hexAt(50, 50, 50), inn = hexAt(50, 50, 42.5);
    const rim = [.38, .2, -.06, -.3, -.16, .06];   // luz vinda do canto de cima à esquerda
    out.forEach((v, i) => { const j = (i + 1) % 6; add([v, out[j], inn[j], inn[i]], tone(base, rim[(i + 5) % 6] * k)); });
    const dark = on ? '#0b0e17' : '#14171f', face = [-.5, -.58, -.7, -.66, -.56, -.46];
    inn.forEach((v, i) => add([[50, 50], v, inn[(i + 1) % 6]], tone(base, on ? face[i] : face[i] * .6)));
    const bev = hexAt(50, 50, 37.5);
    inn.forEach((v, i) => { const j = (i + 1) % 6; add([v, inn[j], bev[j], bev[i]], tone(base, (on ? face[i] + .16 : face[i] * .6 + .05) * (on ? 1 : 1))); });
    const cy = on && band ? 41 : 48, g = hexAt(50, cy, 25), c = [50, cy];
    const f = (a, b, t) => add([g[a], g[b], c], tone(base, t * k));
    f(5, 0, .62); f(0, 1, .44);
    f(1, 2, .06); f(2, 3, -.08);
    f(3, 4, .32); f(4, 5, .2);
    if (on && band) {
      const bandP = clip(strip(19, 40, 50, 50), inn), fold = clip(strip(34, 40, 50, 50), inn);
      add(bandP, tone(base, .06));
      add(fold, tone(base, -.28));
      const bs = band.length > 9 ? 5.2 : 7; texts.push({ t: band, x: 36.8 - .175 * bs, y: 72.9 + .303 * bs, size: bs, rot: 30, fill: '#0b0e17', ls: .4 });
    }
    if (num != null) { const s = String(num); texts.push({ t: s, x: 50, y: cy + (s.length > 2 ? 6.4 : 8.6), size: s.length > 2 ? 19 : 25, rot: 0, fill: dark, ls: -.5 }); }
    else add(star4(50, cy, 17), dark);
    if (on && tier >= 3) add(star4(96, 4, 11), tone(base, .1));
    if (on && tier >= 4) add(star4(4, 14, 6.5), tone(base, .1));
    return { polys, texts };
  };

  const svg = o => {
    const { polys, texts } = geo(o);
    return `<svg class="mdl" viewBox="-12 -12 124 124" aria-hidden="true">${polys.map(q => `<polygon points="${q.p.map(a => a.map(v => +v.toFixed(2)).join(',')).join(' ')}" fill="${q.f}"/>`).join('')}${texts.map(t => `<text x="${t.x}" y="${t.y}" font-size="${t.size}" font-weight="800" text-anchor="middle" letter-spacing="${t.ls}" fill="${t.fill}"${t.rot ? ` transform="rotate(${t.rot} ${t.x} ${t.y})"` : ''}>${String(t.t).replace(/[&<>]/g, '')}</text>`).join('')}</svg>`;
  };

  const draw = (ctx, cx, cy, size, o, font) => {
    const k = size / 100, { polys, texts } = geo(o), X = v => cx + (v - 50) * k, Y = v => cy + (v - 50) * k;
    polys.forEach(q => { ctx.beginPath(); q.p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); ctx.closePath(); ctx.fillStyle = q.f; ctx.fill(); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    texts.forEach(t => {
      ctx.save(); ctx.translate(X(t.x), Y(t.y)); if (t.rot) ctx.rotate(t.rot * Math.PI / 180);
      ctx.fillStyle = t.fill; ctx.font = `800 ${t.size * k}px ${font}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${t.ls * k}px`;
      ctx.fillText(t.t, 0, 0); ctx.restore();
    });
  };

  return { geo, svg, draw, NAMES, METAL, tone, hexAt };
})();
