/* VitaHub: resumo do dia. Só lê os dados de cada área. */
(async () => {
  'use strict';
  // convites e atalhos antigos apontavam para cá: seguem para o Sono
  if (location.hash || location.search) return location.replace('sono.html' + location.search + location.hash);
  // sons da abertura, gerados na hora: cada arco tem um tom e um timbre; o V solta um brilho
  const chime = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC(), t = ctx.currentTime;
    const note = (freq, at, len, vol, type = 'sine', from = freq) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t + at);
      o.frequency.exponentialRampToValueAtTime(freq, t + at + .12); // desliza até a nota
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(vol, t + at + .02);
      g.gain.exponentialRampToValueAtTime(.001, t + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(t + at); o.stop(t + at + len);
    };
    note(392, .45, .45, .13, 'sine', 196);       // roxo: grave subindo
    note(587.33, .7, .45, .11, 'triangle', 880); // azul: gota descendo
    note(880, .95, .45, .1, 'triangle', 440);    // laranja: salto para cima
    note(130.81, 1.3, .9, .12);                  // base do V
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, 1.3 + i * .07, .9, .06));
    [1567.98, 2093].forEach((f, i) => note(f, 1.62 + i * .1, .5, .03));
    ctx.resume().catch(() => {}); // sem permissão do navegador, a abertura segue muda
    return ctx;
  };

  // abertura: os arcos da logo chegam um a um e o V aparece no meio (uma vez por entrada no app)
  const splash = () => {
    try { if (sessionStorage.getItem('vitahub-aberto')) return; sessionStorage.setItem('vitahub-aberto', '1'); } catch { /* anima assim mesmo */ }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.createElement('div');
    el.id = 'opening';
    el.innerHTML = `<i class="glow g1"></i><i class="glow g2"></i><i class="glow g3"></i><svg viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="sp-s" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a855f7"/><stop offset="1" stop-color="#6366f1"/></linearGradient><linearGradient id="sp-w" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#76dcc5"/><stop offset="1" stop-color="#247ba0"/></linearGradient><linearGradient id="sp-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffc04d"/><stop offset="1" stop-color="#e0562f"/></linearGradient><linearGradient id="sp-v" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#b9d4ff"/></linearGradient><radialGradient id="sp-bg"><stop stop-color="#24306a" stop-opacity=".9"/><stop offset="1" stop-color="#070a18" stop-opacity="0"/></radialGradient></defs><g class="part p1"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-s)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(-71 256 256)"/></g><g class="part p2"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-w)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(49 256 256)"/></g><g class="part p3"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-a)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(169 256 256)"/></g><g class="vee"><path d="M184 196L256 330L328 196" fill="none" stroke="url(#sp-v)" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/></g></svg><b>VITAHUB</b>`;
    document.body.append(el);
    let audio = null;
    try { audio = chime(); } catch { /* sem áudio */ }
    // fechar o áudio impede que um som bloqueado toque mais tarde
    const bye = () => { if (el.classList.contains('bye')) return; setTimeout(() => audio?.close().catch(() => {}), el.skipped ? 0 : 400); el.classList.add('bye'); setTimeout(() => el.remove(), 450); };
    el.onclick = () => { el.skipped = true; bye(); };
    setTimeout(bye, 2300);
  };
  splash();
  const card = (href, cls, ic, name, value, note, pct) => `<a class="card module ${cls}" href="${href}"><span class="stat-ico">${icon(ic)}</span><div class="grow"><small>${name}</small><b>${value}</b><small>${note}</small>${pct === null ? '' : `<div class="bar"><i style="width:${Math.min(100, pct * 100)}%"></i></div>`}</div>${icon('right')}</a>`;
  const water = () => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('aqua') || '{}'); } catch { /* sem dados */ }
    const day = s.days?.[Logic.today()], goal = Number(day?.goal || s.goal) || 2000;
    const total = (day?.log || []).reduce((a, l) => a + (Number(l.ml) || 0), 0);
    ICONS.drop = ICONS.drop || 'M12 3s-7 7.500-7 12a7 7 0 0014 0c0-4.500-7-12-7-12z';
    return card('agua/index.html', 'water', 'drop', 'Água', s.ok ? `${total} ml` : 'Começar', s.ok ? `Meta de hoje: ${goal} ml` : 'Comece a registrar', s.ok ? total / goal : null);
  };
  const gym = () => {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('academia') || '{}'); } catch { /* sem dados */ }
    const p = s.week?.[new Date().getDay()], n = p?.items?.length || 0;
    const name = String(p?.name || (n ? 'Treino de hoje' : 'Sem treino')).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';
    return card('academia/index.html', 'gym', 'dumbbell', 'Academia', name, n ? `${n} exercícios hoje` : 'Monte sua rotina', null);
  };
  const health = () => {
    ICONS.food = 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 5-4 9h4';
    return card('saude/index.html', 'food', 'food', 'Saúde', 'Scanner', 'Calorias e comida', null);
  };
  let sleep = card('sono.html', '', 'moon', 'Sono', 'Abrir', 'Registre sua noite', null);
  try {
    await DB.open();
    const data = await DB.load();
    const last = [...data.records].sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (last) sleep = card('sono.html', '', 'moon', 'Sono', Logic.fmtDur(last.minutes), `Último registro: ${last.date.slice(8)}/${last.date.slice(5, 7)}`, last.minutes / (last.goal || data.settings?.goal || 480));
  } catch { /* o cartão simples continua funcionando */ }
  /* apresentação: explica cada setor na primeira visita */
  const showIntro = () => {
    ICONS.food = 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 5-4 9h4';
    const slides = [
      ['', 'sparkle', 'Bem-vindo ao VitaHub', 'Seus hábitos em um só lugar.'],
      ['', 'moon', 'Sono', 'Toque em “Vou dormir” ou anote suas horas. Acompanhe gráficos, missões e conquistas.'],
      ['water', 'drop', 'Água', 'Registre o que bebeu em um toque e acompanhe a meta do dia.'],
      ['gym', 'dumbbell', 'Academia', 'Veja como usar os aparelhos, monte sua rotina e abra o treino do dia.'],
      ['food', 'food', 'Saúde', 'Veja quanto comer por dia e escaneie produtos e pratos. As análises são apenas aproximações.'],
    ];
    const el = document.createElement('section');
    el.id = 'intro';
    document.body.append(el);
    document.body.classList.add('locked');
    let i = 0, x = null;
    const close = () => {
      try { localStorage.setItem('vitahub-intro-2', '1'); } catch { /* sem armazenamento */ }
      el.remove(); document.body.classList.remove('locked');
    };
    const go = n => { if (n >= slides.length) return close(); i = Math.max(0, n); paint(); };
    const paint = () => {
      const [cls, ic, title, text, tag] = slides[i];
      el.innerHTML = `<div class="intro-top"><span class="brand">VITAHUB</span><button class="link" data-go="skip">Pular</button></div>
        <div class="slide ${cls}"><span class="hub-ico">${icon(ic)}</span>${tag ? `<span class="chip">${tag}</span>` : ''}<h1>${title}</h1><p>${text}</p></div>
        <div class="dots">${slides.map((_, n) => `<button tabindex="-1" class="${n === i ? 'on' : ''}"><i></i></button>`).join('')}</div>
        <div class="intro-btns">${i ? `<button class="btn ghost" data-go="back" aria-label="Voltar">${icon('left')}</button>` : ''}<button class="btn primary grow" data-go="next">${i === slides.length - 1 ? 'ENTRAR' : 'CONTINUAR'}</button></div>`;
    };
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-go]')?.dataset.go;
      if (a === 'skip') close(); else if (a) go(a === 'next' ? i + 1 : i - 1);
    });
    el.addEventListener('pointerdown', e => { x = e.target.closest('button') ? null : e.clientX; });
    el.addEventListener('pointerup', e => {
      if (x === null) return;
      const d = e.clientX - x; x = null;
      if (d < -60 && i < slides.length - 1) go(i + 1); else if (d > 60) go(i - 1);
    });
    paint();
  };
  const h = new Date().getHours();
  document.getElementById('view').innerHTML = `<header class="top"><div><p>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}</p><h1>Seu hub</h1></div><span class="brand">VITAHUB</span></header><div class="logo"><img src="icons/logo.svg" alt="Logo VitaHub"></div>${sleep}${water()}${gym()}${health()}<button class="link" id="tour">Ver apresentação</button>`;
  document.getElementById('tour').onclick = showIntro;
  let seen = false;
  try { seen = !!localStorage.getItem('vitahub-intro-2'); } catch { seen = true; }
  if (!seen) showIntro();
  // no hub não há nada sendo digitado: versão nova entra na hora, sem botão
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    const apply = w => w && navigator.serviceWorker.controller && w.postMessage('nox-update');
    navigator.serviceWorker.register('sw.js').then(reg => {
      apply(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') apply(w); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
