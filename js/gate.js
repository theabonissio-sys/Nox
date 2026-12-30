/* VitaHub: tela de conta. Na primeira abertura pede e-mail e senha e depois um nome de usuário que ninguém usa. */
(() => {
  'use strict';
  if (typeof Acct === 'undefined' || !Acct.on) return;
  if (Acct.ready()) { addEventListener('load', () => setTimeout(Acct.backupSoon, 4000)); document.addEventListener('visibilitychange', () => { if (document.hidden) Acct.backupSoon(); }); return; }
  /* conta é opcional: só aparece em Amigos (onde ela é necessária) */
  if (!/amigos/.test(location.pathname)) return;
  const css = document.createElement('style'); css.textContent = `#gate{position:fixed;inset:0;z-index:1000;background:#0b0e17;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;overflow-y:auto;font-family:'DM Sans',system-ui,sans-serif}
#gate .gc{width:100%;max-width:380px;display:flex;flex-direction:column;gap:12px;animation:gIn .4s ease-out}
@keyframes gIn{from{opacity:0;transform:translateY(16px)}}
#gate .gl{width:64px;height:64px;margin-bottom:6px}
#gate h1{margin:0;font-size:2rem;letter-spacing:-.03em}
#gate .gs{margin:0 0 8px;color:#9aa1b3;line-height:1.45}
#gate .gseg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:16px;background:#171b28}
#gate .gseg button{padding:11px;border:0;border-radius:12px;background:none;color:#9aa1b3;font:inherit;font-weight:700}
#gate .gseg button.on{background:#b6f23a;color:#0b0e17}
#gate input{padding:16px;border-radius:16px;border:1px solid #262b3b;background:#171b28;color:#fff;font:inherit;font-size:1rem;width:100%;box-sizing:border-box}
#gate input:focus{outline:2px solid #b6f23a;border-color:transparent}
#gate .ge{min-height:20px;margin:0;color:#ff6b81;font-size:.88rem}#gate .ge.ok{color:#b6f23a}#gate .gi{color:#b6f23a}
#gate .gb{padding:17px;border:0;border-radius:18px;background:#b6f23a;color:#0b0e17;font:inherit;font-weight:800;font-size:1.05rem}
#gate .gb:disabled{opacity:.4}
#gate .gl2{padding:12px;border:0;background:none;color:#9aa1b3;font:inherit;text-decoration:underline}
`; document.head.appendChild(css);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const el = document.createElement('div'); el.id = 'gate'; document.documentElement.appendChild(el);
  let mv = '', mode = 'new', step = !Acct.hasAccount() ? 'auth' : !Acct.verified() ? 'verify' : 'name', busy = false, err = '', info = '', nameOk = null, nameWhy = '';
  const $ = s => el.querySelector(s);
  const logo = '<svg class="gl" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="18" fill="#b6f23a"/><path d="M20 18l12 16 12-16M32 34v14" fill="none" stroke="#0b0e17" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const draw = () => {
    if (step === 'auth') {
      el.innerHTML = `<div class="gc">${logo}<h1>${mode === 'new' ? 'Crie sua conta' : 'Entrar'}</h1><p class="gs">${mode === 'new' ? 'A conta é só para amigos, batalhas e backup. O resto do app funciona sem ela.' : 'Bem-vindo de volta.'}</p>
        <div class="gseg"><button class="${mode === 'new' ? 'on' : ''}" data-m="new">Criar conta</button><button class="${mode === 'in' ? 'on' : ''}" data-m="in">Entrar</button></div>
        <input id="gm" type="email" autocomplete="email" placeholder="E-mail" inputmode="email" autocapitalize="none" value="${esc(mv)}"><input id="gp" type="password" autocomplete="${mode === 'new' ? 'new-password' : 'current-password'}" placeholder="Senha (6+ caracteres)">
        <p class="ge">${esc(err)}${info ? `<span class="gi">${esc(info)}</span>` : ''}</p>
        <button class="gb" id="go" ${busy ? 'disabled' : ''}>${busy ? 'Aguarde…' : mode === 'new' ? 'Continuar' : 'Entrar'}</button>
        ${mode === 'in' ? '<button class="gl2" id="fg">Esqueci a senha</button>' : ''}<button class="gl2" id="skip">Agora não</button></div>`;
    } else if (step === 'name') {
      el.innerHTML = `<div class="gc">${logo}<h1>Escolha seu nome</h1><p class="gs">É assim que seus amigos vão te ver nas batalhas e no ranking. Não dá para repetir o nome de outra pessoa.</p>
        <input id="gn" maxlength="16" autocomplete="off" autocapitalize="none" placeholder="seunome" value="${esc($('#gn')?.value || suggest())}">
        <p class="ge ${nameOk ? 'ok' : ''}" id="gw">${nameOk === true ? '✓ Disponível' : esc(nameWhy)}</p>
        <button class="gb" id="gok" ${busy || nameOk !== true ? 'disabled' : ''}>${busy ? 'Aguarde…' : 'Entrar no VitaHub'}</button></div>`;
    } else if (step === 'verify') {
      el.innerHTML = `<div class="gc">${logo}<h1>Confirme seu e-mail</h1><p class="gs">Mandamos um link para <b>${esc(Acct.email())}</b>. Abra o e-mail (olhe também o spam), toque no link e volte aqui.</p>
        <p class="ge ${info ? 'ok' : ''}">${esc(err || info)}</p>
        <button class="gb" id="vk" ${busy ? 'disabled' : ''}>${busy ? 'Conferindo…' : 'Já confirmei'}</button><button class="gl2" id="vr">Reenviar e-mail</button><button class="gl2" id="vo">Usar outro e-mail</button></div>`;
    } else if (step === 'restore') {
      const d = new Date(el._bk.at || Date.now());
      el.innerHTML = `<div class="gc">${logo}<h1>Backup encontrado</h1><p class="gs">Sua conta tem dados salvos de ${d.toLocaleDateString('pt-BR')}. Quer trazer para este aparelho?</p>
        <button class="gb" id="rs">Restaurar meus dados</button><button class="gl2" id="rk">Manter o que está aqui</button></div>`;
    }
    bind();
  };
  const suggest = () => { const n = (Social.nick() || '').replace(/[^A-Za-z0-9_.]/g, '').slice(0, 16); return n.length >= 3 ? n : ''; };
  const finish = async () => { await Acct.backup(); el.remove(); location.reload(); };

  let lastSend = 0;
  /* e-mail confirmado: conta nova vai escolher o nome; conta antiga traz nome, código de amigo e backup */
  const afterAuth = async () => {
    busy = true; draw();
    try {
      const pr = await Acct.profile();
      if (pr?.user) {
        if (pr.code) Social.setId(pr.code);
        const bk = await Acct.peekBackup();
        if (bk && Object.keys(bk.ls || {}).length) { el._bk = bk; step = 'restore'; } else return finish();
      } else step = 'name';
    } catch (e) { err = e.message; }
    busy = false; draw();
  };
  const verify = async manual => {
    if (step !== 'verify' || busy) return;
    if (manual) { busy = true; err = info = ''; draw(); }
    let ok = false;
    try { ok = await Acct.check(); } catch (e) { if (manual) err = e.message; }
    busy = false;
    if (ok) { err = info = ''; return afterAuth(); }
    if (manual) { err = err || 'Ainda não confirmado. Toque no link do e-mail primeiro.'; draw(); }
  };
  setInterval(() => verify(false), 4000); document.addEventListener('visibilitychange', () => { if (!document.hidden) verify(false); });
  let tm;
  const check = () => {
    const v = $('#gn').value.trim(); nameOk = null; nameWhy = v ? 'Verificando…' : '';
    $('#gw').textContent = nameWhy; $('#gw').classList.remove('ok'); $('#gok').disabled = true;
    clearTimeout(tm); if (!v) return;
    tm = setTimeout(async () => { const r = await Acct.free(v); if ($('#gn')?.value.trim() !== v) return; nameOk = r.ok; nameWhy = r.why || ''; $('#gw').textContent = r.ok ? '✓ Disponível' : r.why; $('#gw').classList.toggle('ok', r.ok); $('#gok').disabled = !r.ok; }, 380);
  };

  const bind = () => {
    el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => { mv = $('#gm')?.value.trim() || mv; mode = b.dataset.m; err = info = ''; draw(); }; });
    $('#go')?.addEventListener('click', async () => {
      const m = $('#gm').value.trim(), p = $('#gp').value; mv = m; err = info = '';
      if (!m || !p) { err = 'Preencha e-mail e senha.'; return draw(); }
      busy = true; draw();
      try {
        if (mode === 'new') { await Acct.signUp(m, p); step = 'verify'; }
        else {
          await Acct.signIn(m, p);
          if (!Acct.verified()) { step = 'verify'; try { await Acct.sendVerify(); info = 'Reenviamos o e-mail de confirmação.'; } catch (e) { /* já enviado */ } busy = false; return draw(); }
          return afterAuth();
        }
      } catch (e) { err = e.message; }
      busy = false; draw();
    });
    $('#fg')?.addEventListener('click', async () => { const m = $('#gm').value.trim(); mv = m; if (!m) { err = 'Digite seu e-mail primeiro.'; return draw(); } try { await Acct.reset(m); err = ''; info = 'Mandamos um e-mail para trocar a senha.'; } catch (e) { err = e.message; } draw(); });
    const gn = $('#gn'); if (gn) { gn.oninput = check; if (gn.value) check(); }
    $('#gok')?.addEventListener('click', async () => {
      const v = $('#gn').value.trim(); busy = true; draw(); $('#gn').value = v;
      try { await Acct.claim(v, Social.id()); finish(); return; } catch (e) { nameOk = false; nameWhy = e.message; }
      busy = false; draw();
    });
    $('#skip')?.addEventListener('click', () => { location.href = './'; });
    $('#vk')?.addEventListener('click', () => verify(true));
    $('#vr')?.addEventListener('click', async () => { if (Date.now() - lastSend < 30000) { err = 'Espere uns segundos para reenviar.'; info = ''; return draw(); } try { await Acct.sendVerify(); lastSend = Date.now(); err = ''; info = 'E-mail reenviado.'; } catch (e) { err = e.message; info = ''; } draw(); });
    $('#vo')?.addEventListener('click', () => { Acct.out(); step = 'auth'; mode = 'new'; err = info = ''; draw(); });
    $('#rs')?.addEventListener('click', async () => { await Acct.restore(el._bk); location.reload(); });
    $('#rk')?.addEventListener('click', finish);
  };
  draw();
})();
