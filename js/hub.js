/* VitaHub: resumo do dia. Só lê os dados de cada área. */
(async () => {
  'use strict';
  // convites e atalhos antigos apontavam para cá: seguem para o Sono
  if (location.hash || location.search) return location.replace('sono.html' + location.search + location.hash);
  ICONS.drop = ICONS.drop || 'M12 3s-7 7.500-7 12a7 7 0 0014 0c0-4.500-7-12-7-12z';
  ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';
  ICONS.food = 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 5-4 9h4';
  // abertura: os arcos da logo chegam um a um e o V aparece no meio (uma vez por entrada no app)
  const splash = () => {
    try { if (sessionStorage.getItem('vitahub-aberto')) return; sessionStorage.setItem('vitahub-aberto', '1'); } catch { /* anima assim mesmo */ }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.createElement('div');
    el.id = 'opening';
    el.innerHTML = `<i class="glow g1"></i><i class="glow g2"></i><i class="glow g3"></i><svg viewBox="0 0 512 512" aria-hidden="true"><defs><linearGradient id="sp-s" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a855f7"/><stop offset="1" stop-color="#6366f1"/></linearGradient><linearGradient id="sp-w" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#76dcc5"/><stop offset="1" stop-color="#247ba0"/></linearGradient><linearGradient id="sp-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffc04d"/><stop offset="1" stop-color="#e0562f"/></linearGradient><linearGradient id="sp-v" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#b9d4ff"/></linearGradient><radialGradient id="sp-bg"><stop stop-color="#24306a" stop-opacity=".9"/><stop offset="1" stop-color="#070a18" stop-opacity="0"/></radialGradient></defs><g class="part p1"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-s)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(-71 256 256)"/></g><g class="part p2"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-w)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(49 256 256)"/></g><g class="part p3"><circle cx="256" cy="256" r="168" fill="none" stroke="url(#sp-a)" stroke-width="40" stroke-linecap="round" pathLength="360" stroke-dasharray="82 278" transform="rotate(169 256 256)"/></g><g class="vee"><path d="M184 196L256 330L328 196" fill="none" stroke="url(#sp-v)" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/></g></svg><b>VITAHUB</b>`;
    document.body.append(el);
    const bye = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 450); };
    el.onclick = bye;
    setTimeout(bye, 2300);
  };
  splash();
  const read = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const clean = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pt = n => Math.round(n).toLocaleString('pt-BR');

  const aqua = read('aqua'), day = aqua.days?.[Logic.today()];
  const water = { goal: Number(day?.goal || aqua.goal) || 2000, total: (day?.log || []).reduce((a, l) => a + (Number(l.ml) || 0), 0), ok: !!aqua.ok };
  const gymData = read('academia'), plan = gymData.week?.[new Date().getDay()], n = plan?.items?.length || 0;
  const health = read('saude');
  const eaten = (health.log?.[Logic.today()] || []).reduce((a, m) => a + (Number(m.kcal) || 0), 0);
  const kcalGoal = Calc.valid(health.profile) ? Calc.plan(health.profile, Calc.gym(gymData, new Date().getDay())).kcal : 0;
  let sleep = null;
  try {
    await DB.open();
    const data = await DB.load();
    const last = [...data.records].sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (last) sleep = { minutes: last.minutes, goal: last.goal || data.settings?.goal || 480, date: last.date };
  } catch { /* o resumo segue sem o sono */ }
  // só conta como "hoje" a noite de ontem ou de hoje
  const recent = sleep && sleep.date >= local(new Date(Date.now() - 864e5));

  const ring = (cls, value, label, pct) => {
    const c = 2 * Math.PI * 26;
    return `<div class="r ${cls}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="t" cx="32" cy="32" r="26"/><circle class="f" cx="32" cy="32" r="26" style="--len:${c.toFixed(1)};stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - Math.max(0, Math.min(1, pct || 0)))).toFixed(1)}"/></svg><b>${value}</b><small>${label}</small></div>`;
  };
  const left = [];
  if (water.ok && water.total < water.goal) left.push(water.goal - water.total >= 1000 ? `${((water.goal - water.total) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L de água` : `${pt(water.goal - water.total)} ml de água`);
  if (kcalGoal && eaten < kcalGoal) left.push(`${pt(kcalGoal - eaten)} kcal`);
  const gap = !recent && !water.ok && !eaten ? 'Registre uma noite, um copo d’água ou uma refeição e seu dia aparece aqui.' : left.length ? `Para fechar o dia: ${left.join(' · ')}` : 'Metas de hoje em dia. Bom trabalho!';

  const tile = (href, cls, ic, name, value, note, pct) => `<a class="tile ${cls}" href="${href}"><span class="ti">${icon(ic)}</span><small>${name}</small><b class="${value === '—' ? 'none' : ''}">${value}</b><small class="note">${note}</small>${pct === null ? '' : `<div class="bar"><i style="width:${Math.min(100, pct * 100)}%"></i></div>`}</a>`;
  const tiles = [
    tile('sono.html', 'sono', 'moon', 'Sono', sleep ? Logic.fmtDur(sleep.minutes) : '—', sleep ? `Última noite: ${sleep.date.slice(8)}/${sleep.date.slice(5, 7)}` : 'Registrar sua noite', sleep ? sleep.minutes / sleep.goal : null),
    tile('agua/index.html', 'water', 'drop', 'Água', water.ok ? `${pt(water.total)} ml` : '—', water.ok ? `Meta: ${pt(water.goal)} ml` : 'Registrar agora', water.ok ? water.total / water.goal : null),
    tile('academia/index.html', 'gym', 'dumbbell', 'Academia', n ? clean(plan?.name || 'Treino de hoje') : '—', n ? `${n} exercícios hoje` : 'Montar treino', null),
    tile('saude/index.html', 'food', 'food', 'Saúde', eaten ? `${pt(eaten)} kcal` : '—', kcalGoal ? `Meta: ${pt(kcalGoal)} kcal` : 'Calorias e comida', kcalGoal ? eaten / kcalGoal : null),
  ].join('');

  /* apresentação: uma tela para cada área, deslizando ou tocando */
  const showIntro = () => {
    const slides = [
      ['', 'sparkle', 'Bem-vindo ao VitaHub', 'Sono, água, treino e comida em um só lugar, com o seu dia à vista.'],
      ['sono', 'moon', 'Sono', 'Toque em “Vou dormir” ou anote suas horas. Acompanhe gráficos, missões e conquistas.'],
      ['water', 'drop', 'Água', 'Registre o que bebeu em um toque e acompanhe a meta do dia.'],
      ['gym', 'dumbbell', 'Academia', 'Veja como usar os aparelhos, monte sua rotina, abra o treino do dia e conte seus passos.'],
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
      const [cls, ic, title, text] = slides[i];
      el.innerHTML = `<div class="intro-top"><span class="brand">VITAHUB</span><button class="link" data-go="skip">Pular</button></div>
        <div class="slide ${cls}"><span class="hub-ico">${icon(ic)}</span><h1>${title}</h1><p>${text}</p></div>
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
  document.getElementById('view').innerHTML = `<header class="top"><div><p>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}</p><h1>Seu dia</h1></div><img class="mark" src="icons/logo.svg" alt="VitaHub" width="44" height="44"></header>
    <section class="card today"><div class="rings">${ring('sono', recent ? `${Math.floor(sleep.minutes / 60)}h${String(sleep.minutes % 60).padStart(2, '0')}` : '—', 'Sono', recent ? sleep.minutes / sleep.goal : 0)}${ring('water', water.ok ? `${(water.total / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L` : '—', 'Água', water.ok ? water.total / water.goal : 0)}${ring('food', eaten ? pt(eaten) : '—', 'kcal', kcalGoal ? eaten / kcalGoal : 0)}</div><p class="gap">${gap}</p></section>
    <div class="tiles">${tiles}</div><button class="link" id="tour">Ver apresentação</button>`;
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
