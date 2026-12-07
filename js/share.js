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

  /* Poligonal: a medalha vem de js/medal.js (mesmo desenho da tela), fundo liso e texto grande. */
  const render = ({ kicker, title, desc, date, colors, tier = 2, num = null, band, color }) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const col = color || Medal.METAL[tier], cx = W / 2, cy = 500, S = 520;
    const year = (String(date).match(/20\d\d/) || [new Date().getFullYear()])[0];
    ctx.fillStyle = '#0b0e17'; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 4;
    [[1.3, .18], [1.56, .09]].forEach(([k, al]) => {
      ctx.globalAlpha = al; ctx.strokeStyle = col;
      ctx.beginPath(); Medal.hexAt(cx, cy, S * .5 * k).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.font = `700 30px ${FONT}`;
    ctx.fillText('V I T A H U B', W / 2, 130);
    Medal.draw(ctx, cx, cy, S, { tier, num, on: true, color, band: band || `${Medal.NAMES[tier]} · ${year}` }, FONT);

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
