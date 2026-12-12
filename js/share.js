/* VitaHub: cartão de compartilhar (formato de story, 1080x1920) e a tela de compartilhar, iguais em todo o app. */
const Share = (() => {
  'use strict';
  const W = 1080, H = 1920, SITE = 'theabonissio-sys.github.io/Nox';
  const FONT = '"DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  // cada tema: [cor viva, cor escura do fundo, cor do texto sobre a cor viva]
  const THEMES = {
    lime: ['#b6f23a', '#16210a', '#0b0e17'], cyan: ['#38d6bb', '#082320', '#04100e'], violet: ['#9a8cff', '#1a1340', '#0d0a24'],
    orange: ['#ff9442', '#2c1405', '#1a0b02'], pink: ['#ff5d8f', '#2b0a19', '#1a050e'], blue: ['#5aa9ff', '#0a1a33', '#04101f'],
  };
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
  const fit = (x, text, weight, size, max) => { let s = size; do { x.font = `${weight} ${s}px ${FONT}`; s -= 4; } while (x.measureText(text).width > max && s > 40); return s + 4; };
  const wrap = (x, text, cx, y, max, lh, maxLines = 3) => {
    const words = String(text).split(' '), lines = []; let line = '';
    words.forEach(w => { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; });
    lines.push(line);
    lines.slice(0, maxLines).forEach((l, i) => x.fillText(i === maxLines - 1 && lines.length > maxLines ? l + '…' : l, cx, y + i * lh));
    return y + (Math.min(lines.length, maxLines) - 1) * lh;
  };

  /* spec: { theme, kicker, num:{text,unit} | medal:{tier,num,color,band}, title, sub, stats:[{v,l}], cta, who } */
  const draw = async spec => {
    try { await document.fonts.load('900 100px "DM Sans"'); } catch (e) {}
    const [A, D, ON] = THEMES[spec.theme] || THEMES.lime;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    // fundo: degradê escuro com a cor do tema e luzes grandes
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, D); g.addColorStop(.55, '#0b0e17'); g.addColorStop(1, D); x.fillStyle = g; x.fillRect(0, 0, W, H);
    [[W * .85, 260, 700, .55], [W * .1, 1150, 620, .32], [W * .8, 1700, 560, .4]].forEach(([cx, cy, r, al]) => {
      g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, A + Math.round(al * 255).toString(16).padStart(2, '0')); g.addColorStop(1, A + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    });
    // faixas diagonais
    x.save(); x.rotate(-.26); x.fillStyle = A + '16'; [[-300, 520, 1700, 150], [-300, 1180, 1700, 70], [-300, 1400, 1700, 220]].forEach(([a, b, w, h]) => x.fillRect(a, b, w, h)); x.restore();

    // topo
    x.fillStyle = '#fff'; x.font = `800 34px ${FONT}`; x.fillText('V I T A H U B', W / 2, 120);
    rr(x, W / 2 - 300, 170, 600, 76, 38); x.fillStyle = A; x.fill();
    x.fillStyle = ON; x.font = `800 30px ${FONT}`; x.fillText(String(spec.kicker || '').toUpperCase().split('').join(' '), W / 2, 220);

    // destaque: número gigante ou medalha
    let y = 1000;
    if (spec.medal && typeof Medal !== 'undefined') {
      x.globalAlpha = .25; x.strokeStyle = spec.medal.color || A; x.lineWidth = 5;
      [1.18, 1.38].forEach(k => { x.beginPath(); Medal.hexAt(W / 2, 700, 330 * .5 * k * 1.6).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.stroke(); });
      x.globalAlpha = 1;
      Medal.draw(x, W / 2, 700, 640, { tier: spec.medal.tier || 3, num: spec.medal.num ?? null, on: true, color: spec.medal.color, band: spec.medal.band }, FONT);
      y = 1180;
    } else if (spec.num) {
      const t = String(spec.num.text), s = fit(x, t, 900, 520, 900);
      x.font = `900 ${s}px ${FONT}`;
      x.fillStyle = A + '55'; x.fillText(t, W / 2 + 14, 760 + 14); // sombra deslocada
      x.fillStyle = A; x.fillText(t, W / 2, 760);
      x.fillStyle = '#fff'; x.font = `900 64px ${FONT}`; x.fillText(String(spec.num.unit || '').toUpperCase().split('').join(' '), W / 2, 880);
      y = 1010;
    }
    // título e subtítulo
    x.fillStyle = '#fff'; const ts = fit(x, String(spec.title || ''), 900, 104, 900); x.font = `900 ${ts}px ${FONT}`;
    y = wrap(x, spec.title || '', W / 2, y, 900, ts * 1.08, 2);
    if (spec.sub) { x.fillStyle = '#c3c8d6'; x.font = `500 44px ${FONT}`; y = wrap(x, spec.sub, W / 2, y + 78, 820, 58, 3); }
    // números de apoio
    const st = (spec.stats || []).slice(0, 3);
    if (st.length) {
      const bw = (W - 160 - (st.length - 1) * 24) / st.length, top = Math.max(y + 70, 1290);
      st.forEach((s, i) => {
        const bx = 80 + i * (bw + 24);
        rr(x, bx, top, bw, 190, 36); x.fillStyle = 'rgba(255,255,255,.09)'; x.fill(); x.strokeStyle = A + '55'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#fff'; const vs = fit(x, String(s.v), 900, 72, bw - 40); x.font = `900 ${vs}px ${FONT}`; x.fillText(String(s.v), bx + bw / 2, top + 100);
        x.fillStyle = A; x.font = `700 28px ${FONT}`; x.fillText(String(s.l).toUpperCase(), bx + bw / 2, top + 150);
      });
    }
    // convite
    rr(x, 90, 1580, W - 180, 150, 75); x.fillStyle = A; x.fill();
    x.fillStyle = ON; const cs = fit(x, spec.cta || 'Consegue me superar?', 900, 66, W - 330); x.font = `900 ${cs}px ${FONT}`; x.fillText(spec.cta || 'Consegue me superar?', W / 2, 1680);
    x.fillStyle = '#fff'; x.font = `700 38px ${FONT}`; x.fillText(spec.who ? `${spec.who} está no VitaHub. Entre também.` : 'Entre no VitaHub', W / 2, 1796);
    x.fillStyle = '#ffffffaa'; x.font = `500 32px ${FONT}`; x.fillText(SITE, W / 2, 1850);
    return c;
  };

  /* ---------- tela de compartilhar ---------- */
  const css = `#shov{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 16px);background:radial-gradient(circle at 50% 30%,var(--sh,#b6f23a)33,#05070c 70%),#05070c;animation:shIn .3s ease-out;font-family:${FONT};color:#fff}
#shov .sh-x{position:absolute;right:14px;top:calc(env(safe-area-inset-top) + 12px);width:44px;height:44px;border-radius:50%;border:0;background:#ffffff22;color:#fff;font-size:20px}
#shov .sh-h{margin:0;font-size:1.05rem;font-weight:800;letter-spacing:.02em;opacity:.9}
#shov .sh-card{position:relative;height:min(64vh,calc((100vw - 36px) * 16 / 9));aspect-ratio:9/16;border-radius:26px;overflow:hidden;box-shadow:0 30px 80px #000a,0 0 80px var(--sh,#b6f23a)55;animation:shCard .7s cubic-bezier(.2,1.3,.4,1) both}
#shov .sh-card img{width:100%;height:100%;display:block}
#shov .sh-card::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,#ffffff40 50%,transparent 65%);transform:translateX(-120%);animation:shShine 1.6s .6s ease-out}
#shov .sh-go{width:100%;max-width:420px;min-height:60px;border:0;border-radius:30px;font:800 1.15rem ${FONT};color:var(--on,#0b0e17);background:var(--sh,#b6f23a);box-shadow:0 10px 30px var(--sh,#b6f23a)66;animation:shPulse 1.8s ease-in-out infinite}
#shov .sh-row{display:flex;gap:10px;width:100%;max-width:420px}
#shov .sh-row button{flex:1;min-height:50px;border-radius:25px;border:1px solid #ffffff33;background:#ffffff14;color:#fff;font:700 .95rem ${FONT}}
#shov .sh-t{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 90px);padding:10px 18px;border-radius:99px;background:#fff;color:#0b0e17;font-weight:700;opacity:0;transition:opacity .2s}#shov .sh-t.on{opacity:1}
@keyframes shIn{from{opacity:0}}@keyframes shCard{from{opacity:0;transform:translateY(60px) rotate(-5deg) scale(.86)}}
@keyframes shShine{to{transform:translateX(120%)}}@keyframes shPulse{50%{transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){#shov *{animation:none!important}}`;
  let styled = false;
  const toBlob = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));

  /* open({ spec, text, url, name }): mostra o cartão e compartilha a imagem com a mensagem e o link */
  const open = async ({ spec, text = '', url = '', name = 'vitahub' }) => {
    if (!styled) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); styled = true; }
    document.getElementById('shov')?.remove();
    const [A, , ON] = THEMES[spec.theme] || THEMES.lime;
    const ov = document.createElement('div'); ov.id = 'shov'; ov.style.setProperty('--sh', A); ov.style.setProperty('--on', ON);
    ov.innerHTML = '<button class="sh-x" aria-label="Fechar">✕</button><p class="sh-h">Mostre para seus amigos</p><div class="sh-card"></div><button class="sh-go">Compartilhar</button><div class="sh-row"><button data-d>Baixar</button><button data-c>Copiar link</button></div><span class="sh-t"></span>';
    document.body.append(ov);
    const say = m => { const t = ov.querySelector('.sh-t'); t.textContent = m; t.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('on'), 2200); };
    const close = () => ov.remove();
    ov.querySelector('.sh-x').onclick = close;
    let blob, file;
    try {
      const cv = await draw(spec); blob = await toBlob(cv); file = new File([blob], `${name}.png`, { type: 'image/png' });
      const img = new Image(); img.alt = 'Cartão para compartilhar'; img.src = cv.toDataURL('image/png'); ov.querySelector('.sh-card').append(img);
    } catch (e) { close(); return; }
    const msg = `${text}${url ? ` ${url}` : ` https://${SITE}`}`.trim();
    ov.querySelector('.sh-go').onclick = async () => {
      navigator.vibrate?.(20);
      try {
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: msg });
        else if (navigator.share) await navigator.share({ text: text, url: url || `https://${SITE}` });
        else { await navigator.clipboard.writeText(msg); say('Mensagem copiada'); }
      } catch (e) { if (e?.name !== 'AbortError') say('Não deu para compartilhar. Use Baixar'); }
    };
    ov.querySelector('[data-d]').onclick = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000); say('Imagem salva');
    };
    ov.querySelector('[data-c]').onclick = async () => { try { await navigator.clipboard.writeText(msg); say('Link copiado'); } catch (e) { say('Não consegui copiar'); } };
  };
  return { draw, open, THEMES };
})();
