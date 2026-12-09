/* VitaHub: avisos de amigos em qualquer tela. Convite de batalha e pedido de amizade chegam como um cartão
   por cima do app, em qualquer tela (Sono, Água, Saúde, Academia, Amigos…). Precisa de conta (js/account.js). */
(() => {
  'use strict';
  if (typeof Acct === 'undefined' || typeof Social === 'undefined' || !Acct.on) return;
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const sub = /\/(academia|agua|saude)\//.test(location.pathname), up = sub ? '../' : '';
  const onFriends = /amigos\.html$/.test(location.pathname); // lá os pedidos já aparecem numa lista
  const KEY = 'vh_avisos_vistos';
  let seen = new Set(); try { seen = new Set(JSON.parse(sessionStorage.getItem(KEY) || '[]')); } catch (e) { /* sem sessionStorage */ }
  const mark = k => { seen.add(k); try { sessionStorage.setItem(KEY, JSON.stringify([...seen].slice(-40))); } catch (e) { /* ok */ } };

  const css = document.createElement('style');
  css.textContent = `#avisos{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;font-family:inherit}
#avisos .av-s{position:absolute;inset:0;background:rgba(3,5,14,.7);animation:avF .25s}
#avisos .av-p{position:relative;width:100%;max-width:520px;box-sizing:border-box;background:var(--solid,#141a32);color:var(--text,#fff);border:1px solid var(--line,rgba(160,172,230,.2));border-radius:30px 30px 0 0;padding:26px 20px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px;animation:avU .35s cubic-bezier(.2,.9,.25,1)}
#avisos .av-e{margin:0;font-size:.72rem;font-weight:800;letter-spacing:.14em;color:var(--acc,#38d6bb)}
#avisos h2{margin:0;font-size:1.35rem;line-height:1.2}
#avisos p{margin:0;color:var(--muted,#9aa1b3);font-size:.92rem}
#avisos button{min-height:50px;border-radius:16px;border:1px solid var(--line,rgba(160,172,230,.2));background:var(--soft,rgba(255,255,255,.06));color:inherit;font:inherit;font-weight:650;font-size:.95rem;cursor:pointer}
#avisos button.go{background:var(--grad,linear-gradient(135deg,#5b7cff,#8a5cf6));color:#fff;border:0}
@keyframes avF{from{opacity:0}}@keyframes avU{from{transform:translateY(100%)}}`;
  document.head.appendChild(css);

  const box = () => document.getElementById('avisos');
  const close = () => box()?.remove();
  const open = (key, html) => {
    close();
    const el = document.createElement('div'); el.id = 'avisos'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="av-s" data-x></div><div class="av-p">${html}</div>`;
    el.addEventListener('click', e => { if (e.target.closest('[data-x]')) { mark(key); close(); } }); // fechou sem responder: não insiste nesta sessão
    document.body.appendChild(el);
    return el;
  };
  const busy = () => document.getElementById('cam') || document.getElementById('lobby') || box();

  const friendCard = (from, d) => {
    const key = 'f' + from + (d.at || ''), nick = esc(String(d.nick || 'Amigo').slice(0, 16));
    const el = open(key, `<p class="av-e">PEDIDO DE AMIZADE</p><h2>${nick} quer ser seu amigo</h2><p>Se aceitar, vocês veem as estatísticas um do outro e podem competir.</p><button class="go" data-ok>Aceitar</button><button data-no>Recusar</button><button data-x>Agora não</button>`);
    el.querySelector('[data-ok]').onclick = async e => {
      e.target.disabled = true; e.target.textContent = 'Aceitando…';
      const r = await Social.accept(from);
      if (r.err) { e.target.disabled = false; e.target.textContent = 'Aceitar'; return open(key, `<h2>Não deu certo</h2><p>${esc(r.err)}. Tente de novo mais tarde.</p><button data-x>Fechar</button>`); }
      mark(key); open(key, `<p class="av-e">PRONTO</p><h2>${nick} é seu amigo agora</h2><button class="go" data-x>Ok</button>`); setTimeout(close, 2200);
    };
    el.querySelector('[data-no]').onclick = async () => { mark(key); await Social.decline(from); close(); };
  };
  const battleCard = (from, d) => {
    const key = 'b' + from + d.code, nick = esc(String(d.nick || 'Amigo').slice(0, 16));
    const ex = { flexao: 'flexão', agachamento: 'agachamento', abdominal: 'abdominal', polichinelo: 'polichinelo', barra: 'barra' }[d.id] || 'calistenia';
    const el = open(key, `<p class="av-e">CONVITE</p><h2>${nick} chamou você</h2><p>Batalha de ${ex} · ${+d.secs || 60}s</p><button class="go" data-ok>Entrar na batalha</button><button data-no>Agora não</button>`);
    el.querySelector('[data-ok]').onclick = async () => { mark(key); await Social.decline(from); location.href = `${up}academia/index.html?b=${encodeURIComponent(String(d.code).slice(0, 4))}`; };
    el.querySelector('[data-no]').onclick = async () => { mark(key); await Social.decline(from); close(); };
  };

  let busyPoll = false;
  const poll = async () => {
    if (busyPoll || document.hidden || busy() || !Acct.ready()) return;
    busyPoll = true;
    try {
      const inbox = await Social.inbox();
      for (const [from, d] of Object.entries(inbox || {})) {
        if (!d || busy()) continue;
        if (d.k === 'f') { if (!onFriends && !seen.has('f' + from + (d.at || '')) && !Social.friends()[from]) return friendCard(from, d); continue; }
        if (!d.code || Date.now() - (d.at || 0) > 6e5) { Social.decline(from); continue; } // convite vencido
        if (!seen.has('b' + from + d.code)) return battleCard(from, d);
      }
    } finally { busyPoll = false; }
  };
  setInterval(poll, 7000); document.addEventListener('visibilitychange', poll); setTimeout(poll, 1800);
})();
