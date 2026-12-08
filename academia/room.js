/* Salas de batalha num servidor gratuito (Firebase Realtime Database, pela API REST, sem biblioteca).
   Cole a URL do seu banco em DB_URL. Vazio = usa a ligação direta entre celulares (PeerJS). */
const Room = (() => {
  'use strict';
  const DB_URL = 'https://vitahub-c0e6e-default-rtdb.firebaseio.com';
  const base = DB_URL.replace(/\/$/, '');
  const api = (path, method = 'GET', body) => fetch(`${base}/rooms/${path}.json`, { method, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', mk = () => Array.from({ length: 4 }, () => CODE[Math.random() * CODE.length | 0]).join('');

  /* cria a sala e devolve o código */
  const create = async (id, secs, nick) => {
    for (let i = 0; i < 6; i++) {
      const code = mk(), old = await api(code);
      if (old && Date.now() - (old.at || 0) < 36e5) continue;
      await api(code, 'PUT', { id, secs, nick, at: Date.now() });
      return code;
    }
    throw new Error('sem código livre');
  };
  const peek = code => api(code);
  const join = (code, nick) => api(`${code}/guest`, 'PUT', { nick, at: Date.now() });
  const watchGuest = (code, cb) => { const t = setInterval(async () => { try { const g = await api(`${code}/guest`); if (g) { clearInterval(t); cb(g); } } catch (e) {} }, 1500); return () => clearInterval(t); };
  const remove = code => api(code, 'DELETE').catch(() => {});

  /* faz a sala parecer uma conexão (send/on), para o contador da câmera usar igual ao PeerJS */
  const link = (code, role) => {
    const other = role === 'host' ? 'guest' : 'host', h = {}, seen = { ready: false, go: false, n: 0, done: false };
    const emit = m => h.data && h.data(m);
    const t = setInterval(async () => {
      try {
        const r = await api(code); if (!r) return;
        const p = r[other] || {};
        if (p.ready && !seen.ready) { seen.ready = true; emit({ t: 'ready' }); }
        if (r.go && !seen.go) { seen.go = true; emit({ t: 'go' }); }
        if (p.done && !seen.done) { seen.done = true; seen.n = p.n | 0; emit({ t: 'done', n: seen.n }); }
        else if ((p.n | 0) !== seen.n && !p.done) { seen.n = p.n | 0; emit({ t: 'r', n: seen.n }); }
      } catch (e) { /* sem sinal: tenta de novo */ }
    }, 500);
    return {
      on: (e, f) => { h[e] = f; },
      send: m => {
        if (m.t === 'ready') api(`${code}/${role}/ready`, 'PUT', true);
        else if (m.t === 'go') api(`${code}/go`, 'PUT', true);
        else if (m.t === 'r') api(`${code}/${role}/n`, 'PUT', m.n);
        else if (m.t === 'done') api(`${code}/${role}`, 'PATCH', { n: m.n, done: true });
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
  return { on: !!base, profile, who, friendUp, friends, invite, inbox, dropInvite, create, peek, join, watchGuest, remove, link };
})();
