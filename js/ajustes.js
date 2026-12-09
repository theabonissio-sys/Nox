/* VitaHub: ajustes do hub (conta e dados pessoais). */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const v = $('#view'), sheetEl = $('#sheet');
  const toast = t => { const e = $('#toast'); e.textContent = t; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 2200); };
  const sheet = html => { sheetEl.innerHTML = `<div class="scrim" data-x></div><div class="panel">${html}<button class="btn ghost block" data-x>Fechar</button></div>`; sheetEl.hidden = false; };
  const read = () => { try { return JSON.parse(localStorage.getItem('saude')) || {}; } catch { return {}; } };
  const RANGE = { age: [18, 90, 'Idade'], height: [130, 230, 'Altura'], weight: [40, 250, 'Peso'] };
  const name = Social.nick() || 'Você', ini = esc(name.charAt(0).toUpperCase());

  const render = () => {
    const p = read().profile || {};
    v.innerHTML = `<header class="top"><div><p>Sua conta</p><h1>Ajustes</h1></div><a class="brand" href="index.html">‹ VITAHUB</a></header>
      <section class="card"><div class="me"><span class="av">${ini}</span><div><h2>${esc(name)}</h2><small>${esc(Acct.email() || 'Sem conta neste aparelho')}</small></div></div>
        <div class="acts"><button class="btn ghost" id="cp">Meu código: ${Social.id()}</button><button class="btn ghost" id="fr">Amigos</button></div></section>
      <h2 class="sec fh">Dados pessoais</h2>
      <section class="card"><p class="muted" style="margin:0 0 4px">Usados no plano de calorias da Saúde e nas contas de calorias das caminhadas.</p>
        <label class="muted">Sexo<select class="fi" data-f="sex"><option value="">Escolher</option><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Masculino</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Feminino</option></select></label>
        <label class="muted">Idade<input class="fi" data-f="age" type="number" inputmode="numeric" placeholder="anos" value="${esc(p.age ?? '')}"></label>
        <label class="muted">Altura (cm)<input class="fi" data-f="height" type="number" inputmode="numeric" placeholder="cm" value="${esc(p.height ?? '')}"></label>
        <label class="muted">Peso (kg)<input class="fi" data-f="weight" type="number" inputmode="decimal" placeholder="kg" value="${esc(p.weight ?? '')}"></label></section>
      <h2 class="sec fh">App</h2>
      <section class="card"><div class="acts"><a class="btn ghost" href="reset.html" style="text-align:center">Atualizar o app</a><a class="btn ghost" href="conquistas.html" style="text-align:center">Conquistas</a></div>
        ${Acct.on && Acct.hasAccount() ? '<button class="btn ghost block" id="so" style="margin-top:10px">Sair da conta</button>' : ''}<p class="muted" style="margin:12px 0 0">VitaHub 2.1</p></section>`;
    v.querySelectorAll('[data-f]').forEach(el => { el.onchange = () => save(el.dataset.f, el.value); });
    $('#cp').onclick = () => { navigator.clipboard?.writeText(Social.id()).then(() => toast('Código copiado'), () => toast(Social.id())); };
    $('#fr').onclick = () => { location.href = 'amigos.html'; };
    if ($('#so')) $('#so').onclick = () => sheet('<h2>Sair da conta?</h2><p class="muted">Seus dados continuam salvos na nuvem. Para voltar, entre com o mesmo e-mail e senha.</p><button class="btn primary block" id="so2">Sair</button>');
  };
  const save = (k, val) => {
    const d = read(), p = d.profile || { sex: 'm', age: '', height: '', weight: '', goal: 'massa', diet: '' };
    if (RANGE[k]) { const n = Number(String(val).replace(',', '.')); if (val !== '' && !(n >= RANGE[k][0] && n <= RANGE[k][1])) { toast(`${RANGE[k][2]} entre ${RANGE[k][0]} e ${RANGE[k][1]}`); return render(); } p[k] = val === '' ? '' : String(n); }
    else p[k] = val;
    d.profile = p; try { localStorage.setItem('saude', JSON.stringify(d)); toast('Salvo'); } catch { toast('Não foi possível salvar'); }
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) sheetEl.hidden = true;
    if (e.target.id === 'so2') { Acct.out(); location.href = 'index.html'; }
  });
  render();
})();
