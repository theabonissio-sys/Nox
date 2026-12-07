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

    ctx.fillStyle = col; hex(ctx, cx, cy, S); ctx.fill();
    const d = S * .43, v = [.5, .866];
    const g = ctx.createLinearGradient(cx - d * v[0], cy - d * v[1], cx + d * v[0], cy + d * v[1]);
    g.addColorStop(0, mix(col, .3)); g.addColorStop(.5, mix(col, .3)); g.addColorStop(.5, mix(col, .1)); g.addColorStop(1, mix(col, .1));
    ctx.fillStyle = g; hex(ctx, cx, cy, S * .875); ctx.fill();
    ctx.save(); hex(ctx, cx, cy, S * .875); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    [[.52, .60, .3], [.66, .70, .18]].forEach(([a, b, al]) => {
      ctx.fillStyle = `rgba(255,255,255,${al})`;
      ctx.beginPath(); ctx.moveTo(cx + S * (a - .5) + S * .45, cy - S * .6); ctx.lineTo(cx + S * (b - .5) + S * .45, cy - S * .6);
      ctx.lineTo(cx + S * (b - .5) - S * .55, cy + S * .6); ctx.lineTo(cx + S * (a - .5) - S * .55, cy + S * .6); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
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
    for (let i = 0; i < tier; i++) pip(cx + (i - (tier - 1) / 2) * 50, cy + S * .35, 22);
    if (tier >= 3) star(cx + S * .4, cy - S * .4, 48);
    if (tier >= 4) star(cx - S * .4, cy + S * .3, 28);
    ctx.save(); ctx.translate(cx - 108, cy - 128); ctx.scale(9, 9);
    ctx.strokeStyle = '#0a0c10'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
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
