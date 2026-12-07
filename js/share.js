/* NOX: cartão digital de conquista desenhado em canvas (1080x1350). */
const Share = (() => {
  'use strict';
  const W = 1080, H = 1350;
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  const wrap = (ctx, text, y, max, lh) => {
    let line = '';
    text.split(' ').forEach(w => {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > max && line) { ctx.fillText(line, W / 2, y); y += lh; line = w; }
      else line = t;
    });
    ctx.fillText(line, W / 2, y);
    return y;
  };

  const HEX = [[50, 0], [93, 25], [93, 75], [50, 100], [7, 75], [7, 25]];
  const hex = (ctx, cx, cy, size) => {
    ctx.beginPath();
    HEX.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](cx + (x - 50) / 100 * size, cy + (y - 50) / 100 * size));
    ctx.closePath();
  };
  const mix = (hexColor, p) => {
    const n = parseInt(hexColor.slice(1, 7), 16);
    return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * p)).join(',')})`;
  };

  /* Chapado: fundo liso, medalha hexagonal em duas faces, sem brilho nem degradê de cor. */
  const render = ({ kicker, title, desc, date, iconName, colors, tier = 1 }) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const col = colors[0], cx = W / 2, cy = 500, S = 440;
    ctx.fillStyle = '#0b0e17'; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 4;
    [[1.3, .18], [1.56, .09]].forEach(([k, al]) => {
      ctx.globalAlpha = al; ctx.strokeStyle = col; hex(ctx, cx, cy, S * k); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`;
    ctx.fillText('V I T A H U B', W / 2, 130);

    const dark = p => { const n = parseInt(col.slice(1, 7), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * p + 14 * (1 - p))).join(',')})`; };
    const light = mix(col, .78);
    ctx.fillStyle = mix(col, .2); hex(ctx, cx, cy, S); ctx.fill();
    const f = S * .875;
    const g = ctx.createLinearGradient(cx - f * .25, cy - f * .43, cx + f * .25, cy + f * .43);
    g.addColorStop(0, dark(.44)); g.addColorStop(.5, dark(.44)); g.addColorStop(.5, dark(.36)); g.addColorStop(1, dark(.36));
    ctx.fillStyle = g; hex(ctx, cx, cy, f); ctx.fill();
    ctx.save(); hex(ctx, cx, cy, f); ctx.clip();
    // faixa diagonal (a mesma do app): 30 graus, do lado esquerdo até a ponta de baixo
    const band = (t0, t1) => {
      const dx = Math.cos(Math.PI / 6), dy = Math.sin(Math.PI / 6), nx = -dy, ny = dx, L = S * 1.2;
      const p = t => [cx + nx * t * f, cy + ny * t * f];
      const [ax, ay] = p(t0), [bx, by] = p(t1);
      ctx.beginPath(); ctx.moveTo(ax - dx * L, ay - dy * L); ctx.lineTo(ax + dx * L, ay + dy * L); ctx.lineTo(bx + dx * L, by + dy * L); ctx.lineTo(bx - dx * L, by - dy * L); ctx.closePath(); ctx.fill();
    };
    ctx.fillStyle = col; band(.24, .6);
    ctx.restore();
    const bc = [cx + (-Math.sin(Math.PI / 6)) * .42 * f + 34, cy + Math.cos(Math.PI / 6) * .42 * f - 14];
    const star = (x, y, r) => {
      ctx.beginPath();
      [[0, -1], [.24, -.24], [1, 0], [.24, .24], [0, 1], [-.24, .24], [-1, 0], [-.24, -.24]].forEach(([dx, dy], i) => ctx[i ? 'lineTo' : 'moveTo'](x + dx * r, y + dy * r));
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    };
    const pip = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
      ctx.closePath(); ctx.fillStyle = '#0a0c10'; ctx.fill();
    };
    for (let i = 0; i < tier; i++) { const o = (i - (tier - 1) / 2) * 56; pip(bc[0] + Math.cos(Math.PI / 6) * o, bc[1] + Math.sin(Math.PI / 6) * o, 24); }
    if (tier >= 3) star(cx + S * .4, cy - S * .4, 48);
    if (tier >= 4) star(cx - S * .4, cy + S * .3, 28);
    ctx.save(); ctx.translate(cx - 108, cy - 150); ctx.scale(9, 9);
    ctx.strokeStyle = light; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(ICONS[iconName])); ctx.restore();

    ctx.fillStyle = col; ctx.font = `700 28px ${FONT}`;
    ctx.fillText(kicker.toUpperCase().split('').join('\u200a'), W / 2, 860);
    ctx.fillStyle = '#fff'; ctx.font = `800 88px ${FONT}`;
    const y = wrap(ctx, title, 960, 900, 98);
    ctx.fillStyle = '#9aa1b3'; ctx.font = `400 38px ${FONT}`;
    wrap(ctx, desc, y + 76, 760, 54);
    ctx.fillStyle = col; ctx.fillRect(W / 2 - 30, 1230, 60, 6);
    ctx.fillStyle = '#6d7488'; ctx.font = `400 28px ${FONT}`;
    ctx.fillText(date, W / 2, 1290);
    return c;
  };

  const toBlob = canvas => new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('Falha ao gerar imagem')), 'image/png'));

  return { render, toBlob };
})();
