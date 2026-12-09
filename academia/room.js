/* Salas de batalha num servidor gratuito (Firebase Realtime Database, pela API REST, sem biblioteca).
   Cole a URL do seu banco em DB_URL. Vazio = usa a ligação direta entre celulares (PeerJS). */
const Room = (() => {
  'use strict';
  const DB_URL = 'https://vitahub-c0e6e-default-rtdb.firebaseio.com';
  const base = DB_URL.replace(/\/$/, '');
  const api = async (path, method = 'GET', body) => { const q = typeof Acct !== 'undefined' ? await Acct.q() : ''; const r = await fetch(`${base}/rooms/${path}.json${q}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', mk = () => Array.from({ length: 4 }, () => CODE[Math.random() * CODE.length | 0]).join('');

  const MAX = 6, STALE = 36e5;
  /* cria a sala (quem cria é o dono) e devolve o código */
  const create = async (id, secs, nick, uid) => {
    for (let i = 0; i < 6; i++) {
      const code = mk(), old = await api(code);
      if (old && Date.now() - (old.at || 0) < STALE) continue;
      await api(code, 'PUT', { id, secs, owner: uid, at: Date.now(), state: 'lobby', players: { [uid]: { nick, at: Date.now(), n: 0 } } });
      return code;
    }
    throw new Error('sem código livre');
  };
  const peek = code => api(code);
  const ordered = r => Object.entries(r?.players || {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.at || 0) - (b.at || 0));
  /* entra na sala; erros: 'none' (não existe), 'started' (já começou), 'full' (6 pessoas) */
  const join = async (code, uid, nick) => {
    const r = await api(code);
    if (!r || !r.id || Date.now() - (r.at || 0) > STALE) throw new Error('none');
    if (r.state !== 'lobby' && !r.players?.[uid]) throw new Error('started');
    await api(`${code}/players/${uid}`, 'PUT', { nick, at: r.players?.[uid]?.at || Date.now(), n: 0 });
    const r2 = await api(code);
    if (ordered(r2).findIndex(p => p.id === uid) >= MAX) { await api(`${code}/players/${uid}`, 'DELETE').catch(() => {}); throw new Error('full'); }
    return r2;
  };
  const leave = (code, uid) => api(`${code}/players/${uid}`, 'DELETE').catch(() => {});
  const update = (code, o) => api(code, 'PATCH', o);
  const setState = (code, state) => api(code, 'PATCH', { state, at: Date.now() });
  /* acompanha a sala (lobby): chama cb(sala) a cada 1,2 s; sala null = fechada */
  const watch = (code, cb) => { let on = true; const t = setInterval(async () => { try { const r = await api(code); if (on) cb(r); } catch (e) {} }, 1200); return () => { on = false; clearInterval(t); }; };
  const remove = code => api(code, 'DELETE').catch(() => {});

  /* a batalha em si: quem manda e quem recebe, igual para 2 a 6 pessoas */
  const link = (code, uid, host) => {
    const h = {}, seen = { go: false, allReady: false }, t0 = Date.now();
    const emit = m => h.data && h.data(m);
    const t = setInterval(async () => {
      try {
        const r = await api(code); if (!r) return emit({ t: 'closed' });
        const list = ordered(r), others = list.filter(p => p.id !== uid);
        emit({ t: 'players', list: list.map(p => ({ id: p.id, nick: p.nick, n: p.n | 0, done: !!p.done, ready: !!p.ready, me: p.id === uid })) });
        if (host && !seen.allReady && others.length && (others.every(p => p.ready) || (Date.now() - t0 > 30000 && others.some(p => p.ready)))) { seen.allReady = true; emit({ t: 'ready', all: true }); }
        if (!host && r.go && !seen.go) { seen.go = true; emit({ t: 'go' }); }
      } catch (e) { /* sem sinal: tenta de novo */ }
    }, 400);
    return {
      on: (e, f) => { h[e] = f; },
      send: m => {
        if (m.t === 'ready') api(`${code}/players/${uid}/ready`, 'PUT', true);
        else if (m.t === 'go') { seen.go = true; api(`${code}/go`, 'PUT', true); }
        else if (m.t === 'r') api(`${code}/players/${uid}/n`, 'PUT', m.n);
        else if (m.t === 'done') api(`${code}/players/${uid}`, 'PATCH', { n: m.n, done: true });
      },
      stop: () => clearInterval(t),
    };
  };

  /* amigos e convites: ficam em rooms/_u e rooms/_i para valer com as mesmas regras do banco */
  const profile = (id, nick, best) => api(`_u/${id}/p`, 'PUT', { nick, best, at: Date.now() }).catch(() => {});
  const who = id => api(`_u/${id}/p`).catch(() => null);
  const friendUp = async (me, meNick, other) => {
    const o = await who(other); if (!o) return null;
    await api(`_u/${other}/friends/${me}`, 'PUT', { nick: meNick });
    await api(`_u/${me}/friends/${other}`, 'PUT', { nick: o.nick });
    return o;
  };
  const friends = me => api(`_u/${me}/friends`).catch(() => null);
  const invite = (to, from, data) => api(`_i/${to}/${from}`, 'PUT', data).catch(() => {});
  const inbox = me => api(`_i/${me}`).catch(() => null);
  const dropInvite = (me, from) => api(`_i/${me}/${from}`, 'DELETE').catch(() => {});
  return { on: !!base, MAX, profile, who, friendUp, friends, invite, inbox, dropInvite, create, peek, join, leave, update, setState, watch, ordered, remove, link };
})();
