/* VitaHub: amigos. Ranking da semana, estatísticas lado a lado e desafio na Calistenia. */
(async () => {
  'use strict';
  const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const v = $('#view'), sheetEl = $('#sheet');
  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2600); };
  const sheet = html => { sheetEl.innerHTML = `<div class="scrim" data-x></div><div class="panel">${html}<button class="btn ghost block" data-x>Fechar</button></div>`; sheetEl.hidden = false; };
  const close = () => { sheetEl.hidden = true; };
  const fmtMin = m => m ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : '—';
  const ini = n => esc((n || '?').trim().charAt(0).toUpperCase());

  let records = [];
  try { await DB.open(); records = (await DB.load()).records; } catch { /* segue sem o sono */ }
  const H = Hub.compute(records);
  let mine = Social.snapshot(H), others = {}, reqs = [];
  const publish = () => Social.publish(mine);

  const row = (rank, id, p, me, max) => `<button class="rk ${me ? 'me2' : ''}" ${me ? '' : `data-f="${id}"`}><span class="n">${rank}</span><span class="av sm">${ini(p.nick)}</span><span><b>${esc(me ? (Social.nick() || 'Você') + ' (você)' : p.nick)}</b><small>Nível ${p.lv || 1} · ${p.streak || 0} ${p.streak === 1 ? 'dia' : 'dias'} seguidos</small><span class="pb"><i style="width:${max ? Math.round((p.wk?.pts || 0) / max * 100) : 0}%"></i></span></span><span class="pts">${p.wk?.pts || 0}</span></button>`;

  const render = () => {
    const f = Social.friends(), ids = Object.keys(f);
    const all = [{ id: Social.id(), p: { ...mine, nick: Social.nick() || 'Você' }, me: true }, ...ids.map(i => ({ id: i, p: others[i] || { nick: f[i], wk: {} } }))].sort((a, b) => (b.p.wk?.pts || 0) - (a.p.wk?.pts || 0));
    const max = Math.max(1, ...all.map(x => x.p.wk?.pts || 0));
    v.innerHTML = `<header class="top"><div><p>Compare e compita</p><h1>Amigos</h1></div><a class="brand" href="index.html">‹ VITAHUB</a></header>
      <section class="card"><div class="me"><span class="av">${ini(Social.nick() || 'V')}</span><div><h2>${esc(Social.nick() || 'Seu nome')}</h2><small>Nível ${mine.lv} · ${mine.streak} ${mine.streak === 1 ? 'dia' : 'dias'} seguidos</small></div></div>
        ${Acct.on ? `<p class="muted" style="margin:14px 0 0">${esc(Acct.email())} · nome fixo para os amigos</p>` : `<label class="muted" style="display:block;margin-top:14px">Como seus amigos te veem</label><input class="fi" id="nick" maxlength="16" placeholder="Seu nome" value="${esc(Social.nick())}" style="margin-bottom:0">`}
        <div class="acts"><button class="btn primary" id="inv">Convidar amigo</button><button class="btn ghost" id="addc">Usar código</button></div>${Acct.on ? '<div class="acts"><button class="btn ghost" id="so" style="grid-column:1/-1">Sair da conta</button></div>' : ''}</section>
      ${reqs.length ? `<h2 class="sec fh">Pedidos de amizade</h2><section class="card">${reqs.map(q => `<div class="rq"><span class="av sm">${ini(q.nick)}</span><b>${esc(q.nick)}</b><button class="btn primary small" data-ra="${q.id}">Aceitar</button><button class="btn ghost small" data-rd="${q.id}">Recusar</button></div>`).join('')}</section>` : ''}
      <h2 class="sec fh">Ranking da semana <span class="muted">${ids.length ? 'pontos dos últimos 7 dias' : ''}</span></h2>
      <section class="card">${ids.length ? `<div class="rank">${all.map((x, i) => row(i + 1, x.id, x.p, x.me, max)).join('')}</div><p class="muted" style="margin:10px 0 0">Toque em um amigo para comparar.</p>` : '<p class="empty">Convide um amigo para ver as estatísticas dele e competir.</p>'}</section>`;
    if ($('#nick')) $('#nick').onchange = e => { Social.setNick(e.target.value); publish(); render(); };
    if ($('#so')) { $('#so').onclick = () => sheet('<h2>Sair da conta?</h2><p class="muted">Seus dados continuam salvos na nuvem. Para voltar, entre com o mesmo e-mail e senha.</p><button class="btn primary block" id="so2">Sair</button>'); }
    $('#inv').onclick = invite; $('#addc').onclick = askCode;
    v.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => compare(b.dataset.f); });
  };

  const invite = async () => {
    if (!Social.nick()) { $('#nick')?.focus(); return toast('Coloque seu nome primeiro'); }
    await publish();
    const url = Social.link(), text = `${Social.nick()} te chamou para o VitaHub. Toque no link para ser meu amigo e competir comigo:`;
    Share.open({ spec: { theme: 'violet', kicker: 'Convite', num: { text: 'BORA?', unit: 'ser meu amigo' }, title: `${Social.nick()} te chamou`, sub: 'Entre no VitaHub, aceite o convite e vamos competir.', stats: [{ v: 'Sono', l: 'Dormir bem' }, { v: 'Água', l: 'Meta diária' }, { v: 'Treino', l: 'Desafios' }], cta: 'Toque no link e entre', who: Social.nick() }, text, url, name: 'convite-vitahub' });
  };
  const askCode = () => sheet(`<h2>Adicionar por código</h2><p class="muted">Peça o código de 6 letras do seu amigo. O seu é <b>${Social.id()}</b>.</p><input class="fi" id="fc" maxlength="6" autocapitalize="characters" placeholder="ABC123"><p class="muted">Ele recebe um pedido e só vira seu amigo depois de aceitar.</p><button class="btn primary block" id="go">Enviar pedido</button>`);
  /* por código: manda um pedido e espera o aceite (se o outro já tinha pedido, vira amizade na hora) */
  const sendRequest = async id => {
    if (!Social.nick()) Social.setNick('Amigo');
    await publish();
    const r = await Social.request(id);
    if (r.err) return toast(r.err);
    close();
    if (r.accepted) { toast(`${r.nick} é seu amigo agora`); await load(); render(); }
    else toast(`Pedido enviado para ${r.nick}. Falta ele aceitar`);
  };
  /* por link: quem abre o link aceita na hora */
  const acceptLink = async id => {
    if (!Social.nick()) Social.setNick('Amigo');
    await publish();
    const r = await Social.accept(id);
    if (r.err) return toast(r.err);
    close(); toast(`${r.nick} é seu amigo agora`); await load(); render();
  };
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-x]')) close();
    if (e.target.id === 'go') sendRequest($('#fc').value);
    const ra = e.target.closest('[data-ra]'), rd = e.target.closest('[data-rd]');
    if (ra) { const r = await Social.accept(ra.dataset.ra); toast(r.err || `${r.nick} é seu amigo agora`); await load(); render(); }
    if (rd) { await Social.decline(rd.dataset.rd); toast('Pedido recusado'); await load(); render(); }
    if (e.target.id === 'so2') { Acct.out(); location.href = 'index.html'; }
  });

  const STAT = [
    ['Nível', p => p.lv || 1], ['Pontos da semana', p => p.wk?.pts || 0], ['Dias seguidos', p => p.streak || 0], ['Melhor sequência', p => p.best || 0], ['Medalhas', p => p.medals || 0],
    ['Sono médio', p => p.wk?.sonoMin || 0, fmtMin], ['Dias com meta de água', p => p.wk?.agua || 0], ['Dias de treino', p => p.wk?.treino || 0],
    ['Repetições na semana', p => p.wk?.reps || 0],
    ['Recorde de flexão', p => p.cali?.flexao || 0], ['Recorde de agachamento', p => p.cali?.agachamento || 0], ['Recorde de prancha', p => p.cali?.prancha || 0, x => x ? `${x / 60 | 0}:${String(x % 60).padStart(2, '0')}` : '—'],
  ];
  const compare = async id => {
    const p = others[id] || await Social.profile(id) || { nick: Social.friends()[id], wk: {} }, name = esc(p.nick || Social.friends()[id] || 'Amigo');
    const rows = STAT.map(([l, g, fm = (x => x || '—')]) => { const a = g(mine), b = g(p); return `<span class="v ${a > b ? 'win' : ''}">${fm(a)}</span><span class="l">${l}</span><span class="v ${b > a ? 'win' : ''}">${fm(b)}</span>`; }).join('');
    const old = p.at ? Math.round((Date.now() - p.at) / 864e5) : null;
    sheet(`<h2>Você x ${name}</h2><div class="vs"><span class="h"><span class="av">${ini(Social.nick() || 'V')}</span>Você</span><span></span><span class="h"><span class="av">${ini(p.nick)}</span>${name}</span>${rows}</div>
      ${old > 1 ? `<p class="muted">Os dados dele são de ${old} dias atrás. Atualizam quando ele abre o app.</p>` : ''}
      <a class="btn primary block" href="academia/index.html?call=${id}">Chamar para batalha</a>
      <button class="btn ghost block" id="rm">Remover amigo</button>`);
    $('#rm').onclick = async () => { await Social.remove(id); close(); render(); };
  };

  const load = async () => {
    await Social.sync();
    const ids = Object.keys(Social.friends());
    const ps = await Promise.all(ids.map(i => Social.profile(i)));
    others = {}; ids.forEach((i, k) => { if (ps[k]) others[i] = ps[k]; });
    reqs = await Social.requests();
  };

  /* chegou por um link de amigo */
  const f = new URLSearchParams(location.search).get('f');
  render(); publish();
  if (f) {
    history.replaceState(null, '', location.pathname);
    const p = await Social.profile(f.toUpperCase().slice(0, 6));
    if (!p) toast('Link de amigo inválido');
    else if (f.toUpperCase().slice(0, 6) === Social.id()) toast('Esse é o seu próprio link');
    else if (Social.friends()[f.toUpperCase().slice(0, 6)]) toast('Vocês já são amigos');
    else {
      sheet(`<p class="eyebrow">CONVITE</p><h2>${esc(p.nick || 'Alguém')} quer ser seu amigo</h2><p class="muted">Vocês vão poder ver as estatísticas um do outro e competir.</p>${Social.nick() ? '' : '<input class="fi" id="n2" maxlength="16" placeholder="Seu nome">'}<button class="btn primary block" id="ok">Aceitar</button>`);
      $('#ok').onclick = () => { const n = $('#n2')?.value.trim(); if (n) Social.setNick(n); acceptLink(f); };
    }
  }
  await load(); render();
  setInterval(async () => { if (!document.hidden && sheetEl.hidden) { await load(); render(); } }, 20000);
})();
