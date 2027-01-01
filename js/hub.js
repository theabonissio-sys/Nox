/* VitaHub: resumo do dia. Só lê os dados de cada área. */
(async () => {
  'use strict';
  // convites e atalhos antigos apontavam para cá: seguem para o Sono
  if (location.hash || location.search) return location.replace('sono.html' + location.search + location.hash);
  ICONS.flame = ICONS.flame || 'M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-6 1 2 2 2 2 2s1-4 1-7z';
  ICONS.drop = ICONS.drop || 'M12 3s-7 7.500-7 12a7 7 0 0014 0c0-4.500-7-12-7-12z';
  ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';
  ICONS.food = 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 2-4 5-4 9h4';
  // abertura: os arcos da logo chegam um a um e o V aparece no meio (uma vez por entrada no app)
  const splash = () => {
    try { if (sessionStorage.getItem('vitahub-aberto')) return; sessionStorage.setItem('vitahub-aberto', '1'); } catch { /* anima assim mesmo */ }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.createElement('div');
    el.id = 'opening';
    el.innerHTML = `<svg class="canto c-cima" viewBox="0 0 640 152"><path/></svg><svg class="canto c-baixo" viewBox="0 0 640 152"><path/></svg><svg viewBox="0 0 120 120" aria-hidden="true"><path class="part st" pathLength="1" d="M16 62H40L52 62L68 62L80 62H104" fill="none" stroke="#e53935" stroke-width="11"/></svg><b>${[...'VITAHUB'].map((l, i) => `<span style="--i:${i}">${l}</span>`).join('')}</b>`;
    document.body.append(el);
    /* a linha nasce reta; depois cada ponta é puxada, uma de cada vez, e balança até parar */
    const line = el.querySelector('.st'), t0 = performance.now();
    const spring = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(13 * t);
    const pull = now => {
      const ms = now - t0, up = 62 - 28 * spring((ms - 650) / 750), down = 62 + 28 * spring((ms - 1150) / 750);
      line.setAttribute('d', `M16 62H40L52 ${up.toFixed(2)}L68 ${down.toFixed(2)}L80 62H104`);
      if (ms < 1900 && el.isConnected) requestAnimationFrame(pull);
    };
    requestAnimationFrame(pull);
    /* um batimento em cada canto: linha reta com picos em distâncias sorteadas, que crescem e diminuem */
    const beats = [...el.querySelectorAll('.canto path')].map((path, side) => {
      const peaks = [];
      let x = Math.random() * 60;
      for (; x < 720; x += 75 + Math.random() * 110) peaks.push({ x, size: 40 + Math.random() * 26, speed: 4 + Math.random() * 4, phase: Math.random() * 6.3 });
      return { path, peaks, cycle: x, start: side ? 1150 : 650 };
    });
    const beat = now => {
      const ms = now - t0;
      beats.forEach(({ path, peaks, cycle, start }) => {
        const grow = Math.max(0, Math.min(1, (ms - start) / 300));
        /* os picos deslizam pela linha e voltam pelo outro lado, mantendo as distâncias sorteadas */
        const moving = peaks.map(p => ({ ...p, x: (p.x + ms * .11) % cycle - 50 })).sort((a, b) => a.x - b.x);
        path.setAttribute('d', 'M-60 76' + moving.map(p => {
          const h = grow * p.size * (.6 + .4 * Math.sin(ms / 1000 * p.speed + p.phase));
          return `H${p.x.toFixed(1)}L${(p.x + 11).toFixed(1)} ${(76 - h).toFixed(1)}L${(p.x + 29).toFixed(1)} ${(76 + h).toFixed(1)}L${(p.x + 40).toFixed(1)} 76`;
        }).join('') + 'H700');
      });
      if (el.isConnected) requestAnimationFrame(beat);
    };
    requestAnimationFrame(beat);
    const bye = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 450); };
    el.onclick = bye;
    setTimeout(bye, 3500);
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
  let sleep = null, records = [];
  try {
    await DB.open();
    const data = await DB.load();
    records = data.records;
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
  const H = Hub.compute(records);
  const risk = H.streak.now > 0 && !H.streak.today;
  const nfr = Object.keys(Social.friends()).length;
  Social.publish(Social.snapshot(H));
  const friendsStrip = `<a class="strip fr" href="amigos.html"><span class="ti">${icon('users')}</span><div class="grow"><b>Amigos</b><small>${nfr ? `${nfr} ${nfr === 1 ? 'amigo' : 'amigos'} · ranking da semana` : 'Convide alguém e compitam'}</small></div><span class="chev">›</span></a>`;
  const strip = `<a class="strip ${risk ? 'risk' : ''}" href="conquistas.html"><span class="fl">${Hub.flame(H.streak.now > 0)}</span><div class="grow"><b>${H.streak.now} ${H.streak.now === 1 ? 'dia seguido' : 'dias seguidos'}</b><small>${risk ? `Registre algo hoje para manter a sequência` : `Nível ${H.level.n} · ${H.level.title}`}</small></div><div class="lv"><span><i style="width:${H.level.pct * 100}%"></i></span><small>${H.level.xp} XP</small></div>${icon('right')}</a>`;
  // medalha nova: avisa uma vez (na primeira vez só guarda o que já existia)
  let toastMedal = null;
  try {
    const key = 'vitahub-medalhas', had = localStorage.getItem(key), seen = new Set(had ? JSON.parse(had) : []), got = H.medals.filter(m => m.done);
    toastMedal = had ? got.find(m => !seen.has(m.id)) : null;
    localStorage.setItem(key, JSON.stringify(got.map(m => m.id)));
  } catch { /* sem aviso */ }

  /* apresentação: fotos em movimento ao fundo, frase grande e um botão. Três telas, deslizando ou tocando. */
  const showIntro = () => {
    const slides = [
      { title: 'Seu corpo.<br>Sua rotina.<br><em>Um app só.</em>', text: 'Academia, calistenia, sono, água e comida.', tags: ['Academia', 'Sono', 'Água', 'Saúde'], pics: ['supino', 'c-barra', 'agachamento', 'c-flexao', 'corda', 'puxada', 'c-prancha', 'bicicleta', 'c-paralelas'] },
      { title: 'Aprenda<br>antes de<br><em>fazer.</em>', text: 'Demonstração e vídeo aula. Não conhece a máquina? Escaneie.', tags: ['Vídeo aulas', 'Scanner de máquina'], pics: ['leg-press', 'voador', 'extensora', 'crossover', 'hack', 'remada-baixa', 'smith', 'chest-press', 'esteira'] },
      { title: 'Treine.<br>Desafie.<br><em>Evolua.</em>', text: 'A câmera conta suas repetições e você compete com amigos.', tags: ['Batalhas', 'Medalhas', 'Sequência'], pics: ['c-muscle-up', 'c-agachamento', 'c-remada-australiana', 'c-afundo', 'c-barra', 'c-mountain', 'c-mergulho-banco', 'c-flexao-declinada', 'c-ponte'] },
    ];
    const el = document.createElement('section');
    el.id = 'intro';
    el.className = 'wow';
    document.body.append(el);
    document.body.classList.add('locked');
    let i = 0, x = null;
    const close = () => {
      try { localStorage.setItem('vitahub-intro-3', '1'); } catch { /* sem armazenamento */ }
      el.remove(); document.body.classList.remove('locked');
    };
    const go = n => { if (n >= slides.length) return close(); i = Math.max(0, n); paint(); };
    const column = (list, c) => `<div class="col c${c}">${[...list, ...list].map(p => `<img src="academia/img/${p}-${c % 2}.jpg" alt="">`).join('')}</div>`;
    const paint = () => {
      const d = slides[i];
      el.innerHTML = `<div class="wall" aria-hidden="true">${[0, 1, 2].map(c => column(d.pics.slice(c * 3, c * 3 + 3), c)).join('')}</div>
        <div class="vtop"><img src="icons/logo.svg" alt="" width="30" height="30"><span class="brand">VITAHUB</span><button class="link" data-go="skip">Pular</button></div>
        <div class="foot">
          <div class="rail">${slides.map((_, n) => `<i class="${n < i ? 'full' : n === i ? 'now' : ''}"></i>`).join('')}</div>
          <h1>${d.title}</h1><p>${d.text}</p>
          <div class="tags">${d.tags.map((t, n) => `<span style="--i:${n}">${t}</span>`).join('')}</div>
          <div class="intro-btns">${i ? `<button class="btn ghost" data-go="back" aria-label="Voltar">${icon('left')}</button>` : ''}<button class="btn primary grow" data-go="next">${i === slides.length - 1 ? 'Começar agora' : 'Continuar'}</button></div>
        </div>`;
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
  document.getElementById('view').innerHTML = `<header class="top"><div><p>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}</p><h1>Seu dia</h1></div><a class="mark-btn" href="ajustes.html" aria-label="Ajustes e conta"><img class="mark" src="icons/logo.svg" alt="" width="44" height="44"></a></header>
    <section class="card today"><div class="rings">${ring('sono', recent ? `${Math.floor(sleep.minutes / 60)}h${String(sleep.minutes % 60).padStart(2, '0')}` : '—', 'Sono', recent ? sleep.minutes / sleep.goal : 0)}${ring('water', water.ok ? `${(water.total / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L` : '—', 'Água', water.ok ? water.total / water.goal : 0)}${ring('food', eaten ? pt(eaten) : '—', 'kcal', kcalGoal ? eaten / kcalGoal : 0)}</div><p class="gap">${gap}</p></section>
    ${strip}<a class="btn primary block" href="agua/?add=250" style="margin:0 0 12px;text-align:center">${icon('drop')} Beber um copo (+250 ml)</a><div class="tiles">${tiles}</div>${friendsStrip}<button class="link" id="tour">Ver apresentação</button>`;
  document.getElementById('tour').onclick = showIntro;
  let seen = false;
  try { seen = !!localStorage.getItem('vitahub-intro-3'); } catch { seen = true; }
  if (!seen) showIntro();
  else if (toastMedal) {
    const m = toastMedal, el = document.createElement('div');
    el.className = 'newmedal';
    el.innerHTML = `<div class="box" style="--t:${m.color}"><small>NOVA MEDALHA</small><span class="medal on">${Medal.svg({ tier: ({ bronze: 1, prata: 2, ouro: 3 })[m.tier], num: m.target, band: Medal.NAMES[({ bronze: 1, prata: 2, ouro: 3 })[m.tier]] })}</span><h2>${clean(m.name)}</h2><p>${clean(m.desc)}</p><a class="btn primary block" href="conquistas.html">Ver conquistas</a><button class="link" data-x>Fechar</button></div>`;
    el.onclick = e => { if (e.target === el || e.target.closest('[data-x]')) el.remove(); };
    document.body.append(el);
    navigator.vibrate?.([40, 60, 40]);
  }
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
