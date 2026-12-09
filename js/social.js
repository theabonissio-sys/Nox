/* VitaHub: amigos. Seu perfil resumido (nível, sequência, semana, recordes) fica num banco gratuito (Firebase)
   para os amigos verem. Não tem login: quem tem o seu link ou código vira seu amigo. */
const Social = (() => {
  'use strict';
  const URL_DB = 'https://vitahub-c0e6e-default-rtdb.firebaseio.com', KEY = 'vh_social';
  const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
  const api = async (path, method = 'GET', body) => { const q = typeof Acct !== 'undefined' ? await Acct.q() : ''; const r = await fetch(`${URL_DB}/rooms/${path}.json${q}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  let st = rd(KEY);
  if (!st) { // traz quem já tinha usado amigos dentro da Academia
    const g = rd('academia') || {};
    st = { me: g.me || Array.from({ length: 6 }, () => CODE[Math.random() * CODE.length | 0]).join(''), nick: g.nick || '', friends: g.friends || {} };
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sem espaço */ } };
  save();

  const id = () => st.me;
  const nick = () => (typeof Acct !== 'undefined' && Acct.user()) || st.nick || '';
  const setId = c => { if (/^[A-Z0-9]{6}$/.test(c)) { st.me = c; save(); } };
  const setNick = n => { st.nick = String(n || '').trim().slice(0, 16); save(); };
  const friends = () => st.friends;
  const setFriends = f => { st.friends = f; save(); };
  const link = () => `${location.origin}${location.pathname.replace(/[^/]*$/, '').replace(/academia\/$/, '')}amigos.html?f=${st.me}`;

  /* meu perfil completo */
  const publish = p => api(`_u/${st.me}/p`, 'PUT', { ...p, nick: nick() || 'Amigo', at: Date.now() }).catch(() => {});
  /* só alguns campos (a Academia atualiza os recordes sem mexer no resto) */
  const patch = o => api(`_u/${st.me}/p`, 'PATCH', { ...o, nick: nick() || 'Amigo', at: Date.now() }).catch(() => {});
  const profile = fid => api(`_u/${fid}/p`).catch(() => null);

  const add = async fid => {
    fid = String(fid || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (fid.length !== 6 || fid === st.me) return { err: 'Código inválido' };
    const o = await profile(fid);
    if (!o) return { err: 'Não achei esse amigo' };
    try {
      await api(`_u/${fid}/friends/${st.me}`, 'PUT', { nick: nick() || 'Amigo' });
      await api(`_u/${st.me}/friends/${fid}`, 'PUT', { nick: o.nick || 'Amigo' });
    } catch (e) { return { err: 'Sem internet' }; }
    st.friends = { ...st.friends, [fid]: String(o.nick || 'Amigo').slice(0, 16) }; save();
    return { ok: true, nick: st.friends[fid] };
  };
  const remove = async fid => {
    const f = { ...st.friends }; delete f[fid]; st.friends = f; save();
    api(`_u/${st.me}/friends/${fid}`, 'DELETE').catch(() => {});
    api(`_u/${fid}/friends/${st.me}`, 'DELETE').catch(() => {});
  };
  /* amigos que me adicionaram pelo meu link */
  const sync = async () => {
    try {
      const fr = await api(`_u/${st.me}/friends`);
      if (fr) { const o = {}; Object.entries(fr).forEach(([k, v]) => { o[k] = String(v?.nick || 'Amigo').slice(0, 16); }); st.friends = { ...o }; save(); }
      else if (Object.keys(st.friends).length) { /* o servidor perdeu a lista: sobe de novo */ Object.entries(st.friends).forEach(([k, n]) => api(`_u/${st.me}/friends/${k}`, 'PUT', { nick: n }).catch(() => {})); }
    } catch { /* offline */ }
    return st.friends;
  };

  /* resumo da semana a partir do Hub (hubdata.js) e da Academia */
  const snapshot = H => {
    const g = rd('academia') || {}, week = H.week, back7 = new Set(week.map(d => d.date));
    const hit = k => week.filter(d => d[`${k}Hit`]).length;
    const pts = week.reduce((a, d) => a + Hub.AREAS.reduce((s, [k]) => s + (d[k] ? 5 : 0) + (d[`${k}Hit`] ? 20 : 0), 0) + (Hub.AREAS.every(([k]) => d[k]) ? 20 : 0), 0);
    const sono = week.filter(d => d.minutes);
    const cali = {}; (g.cali || []).forEach(x => { cali[x.id] = Math.max(cali[x.id] || 0, x.reps); });
    return {
      lv: H.level.n, title: H.level.title, xp: H.level.xp, streak: H.streak.now, best: H.streak.best, medals: H.medals.filter(m => m.done).length,
      wk: {
        pts, noites: week.filter(d => d.sono).length, sonoMin: sono.length ? Math.round(sono.reduce((a, d) => a + d.minutes, 0) / sono.length) : 0,
        agua: hit('agua'), treino: week.filter(d => d.treino).length,
        km: Math.round((g.walks || []).filter(w => back7.has(w.date)).reduce((a, w) => a + (+w.m || 0), 0) / 100) / 10,
        reps: (g.cali || []).filter(x => back7.has(x.date)).reduce((a, x) => a + (+x.reps || 0), 0),
      },
      cali,
    };
  };
  return { id, setId, nick, setNick, friends, setFriends, link, publish, patch, profile, add, remove, sync, snapshot };
})();
