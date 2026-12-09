/* VitaHub: conta (e-mail + senha, Firebase Authentication) com nome de usuário único e backup dos seus dados.
   Cole a "Chave de API da Web" do Firebase em API_KEY. Vazio = o app funciona sem conta. */
const Acct = (() => {
  'use strict';
  const API_KEY = 'AIzaSyBW95FtQbWG7X-eNmUMph0xs75I1HXsHQ4';
  const DB_URL = 'https://vitahub-c0e6e-default-rtdb.firebaseio.com', KEY = 'vh_acct';
  const on = !!API_KEY;
  const rd = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
  let st = rd(KEY) || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sem espaço */ } };

  const MSG = {
    EMAIL_EXISTS: 'Esse e-mail já tem conta. Toque em Entrar.', INVALID_LOGIN_CREDENTIALS: 'E-mail ou senha incorretos.', INVALID_PASSWORD: 'E-mail ou senha incorretos.', EMAIL_NOT_FOUND: 'E-mail ou senha incorretos.',
    WEAK_PASSWORD: 'Senha fraca: use pelo menos 6 caracteres.', INVALID_EMAIL: 'E-mail inválido.', MISSING_PASSWORD: 'Digite a senha.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas. Espere um pouco.',
    RESET_PASSWORD_EXCEED_LIMIT: 'Muitos e-mails enviados. Espere um pouco.', OPERATION_NOT_ALLOWED: 'O login por e-mail não está ativado no Firebase.', USER_DISABLED: 'Essa conta foi desativada.',
  };
  const post = async (url, body, form) => {
    let r;
    try { r = await fetch(url, { method: 'POST', headers: form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : undefined, body: form ? new URLSearchParams(body) : JSON.stringify(body) }); }
    catch { throw new Error('Sem internet'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const c = String(j?.error?.message || '').split(' ')[0]; throw new Error(MSG[c] || 'Algo deu errado. Tente de novo.'); }
    return j;
  };
  const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts';
  const take = j => { st = { ...st, uid: j.localId, email: j.email || st.email, idToken: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 }; save(); };

  const signUp = async (email, pw) => { st = {}; take(await post(`${AUTH}:signUp?key=${API_KEY}`, { email, password: pw, returnSecureToken: true })); await sendVerify(); };
  const signIn = async (email, pw) => { st = {}; take(await post(`${AUTH}:signInWithPassword?key=${API_KEY}`, { email, password: pw, returnSecureToken: true })); await check(); };
  /* confirmação de e-mail: manda o link e depois confere se a pessoa clicou */
  const sendVerify = async () => { const t = await token(); return post(`${AUTH}:sendOobCode?key=${API_KEY}`, { requestType: 'VERIFY_EMAIL', idToken: t }); };
  const check = async () => {
    const t = await token(); if (!t) return false;
    const j = await post(`${AUTH}:lookup?key=${API_KEY}`, { idToken: t });
    const v = !!j?.users?.[0]?.emailVerified;
    if (v && !st.verified) { st.verified = true; st.exp = 0; save(); await token(); } // renova o token para valer como e-mail confirmado
    return v;
  };
  const reset = email => post(`${AUTH}:sendOobCode?key=${API_KEY}`, { requestType: 'PASSWORD_RESET', email });
  const token = async () => {
    if (!st.refresh) return '';
    if (!st.idToken || Date.now() > (st.exp || 0) - 60000) {
      try { const j = await post(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, { grant_type: 'refresh_token', refresh_token: st.refresh }, true); st.idToken = j.id_token; st.refresh = j.refresh_token; st.exp = Date.now() + (+j.expires_in || 3600) * 1000; save(); }
      catch (e) { if (!st.idToken) return ''; }
    }
    return st.idToken || '';
  };
  /* sufixo ?auth=... para as chamadas ao banco */
  const q = async () => { if (!on) return ''; const t = await token(); return t ? `?auth=${t}` : ''; };
  const db = async (path, method = 'GET', body) => {
    const r = await fetch(`${DB_URL}/${path}.json${await q()}`, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw Object.assign(new Error(r.status), { status: r.status });
    return r.json();
  };

  const OK = /^[A-Za-z0-9_.]{3,16}$/;
  const keyOf = n => String(n || '').toLowerCase();
  /* o nome está livre? (consulta aberta, vale antes de logar) */
  const free = async n => {
    if (!OK.test(n)) return { ok: false, why: 'Use 3 a 16 letras, números, _ ou .' };
    try { const r = await fetch(`${DB_URL}/usernames/${keyOf(n)}.json`); if (!r.ok) return { ok: false, why: 'Não consegui verificar' }; const v = await r.json(); return v && v !== st.uid ? { ok: false, why: 'Esse nome já está em uso' } : { ok: true }; }
    catch { return { ok: false, why: 'Sem internet' }; }
  };
  /* reserva o nome (as regras do banco só deixam gravar se ainda não existir) */
  const claim = async (n, code) => {
    const f = await free(n); if (!f.ok) throw new Error(f.why);
    try { await db(`usernames/${keyOf(n)}`, 'PUT', st.uid); }
    catch (e) { throw new Error(e.status === 401 || e.status === 403 ? 'Esse nome acabou de ser usado. Escolha outro.' : 'Sem internet'); }
    await db(`accounts/${st.uid}/p`, 'PUT', { user: n, code });
    st.user = n; save();
  };
  /* depois de entrar: traz o nome e o código de amigo da conta */
  const profile = async () => { try { const p = await db(`accounts/${st.uid}/p`); if (p?.user) { st.user = p.user; save(); } return p; } catch { return null; } };

  /* backup na nuvem: dados de cada área */
  const LS = ['aqua', 'academia', 'saude', 'vitahub-medalhas'];
  const backup = async () => {
    if (!on || !st.uid || !st.user) return false;
    const ls = {}; LS.forEach(k => { const v = localStorage.getItem(k); if (v) ls[k] = v; });
    let sleep = null;
    try { if (typeof DB !== 'undefined') { await DB.open(); const d = await DB.load(); sleep = { records: d.records, rewards: d.rewards, settings: d.settings || null }; } } catch { /* sem sono */ }
    try { await db(`accounts/${st.uid}/backup`, 'PUT', { at: Date.now(), ls, sleep }); st.lastBackup = Date.now(); save(); return true; } catch { return false; }
  };
  const backupSoon = () => { if (Date.now() - (st.lastBackup || 0) > 10 * 60 * 1000) backup(); };
  const peekBackup = async () => { try { return await db(`accounts/${st.uid}/backup`); } catch { return null; } };
  const restore = async b => {
    Object.entries(b.ls || {}).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* cheio */ } });
    if (b.sleep && typeof DB !== 'undefined') { try { await DB.open(); await DB.commit({ replace: true, put: b.sleep.records || [], rewards: b.sleep.rewards || [], settings: b.sleep.settings || undefined }); } catch { /* sem sono */ } }
  };
  const out = () => { try { localStorage.removeItem(KEY); localStorage.removeItem('vh_social'); } catch { /* ok */ } st = {}; };

  return {
    on, OK, signUp, signIn, reset, token, q, free, claim, profile, backup, backupSoon, peekBackup, restore, out,
    ready: () => !on || !!(st.uid && st.user && st.verified), verified: () => !!st.verified, sendVerify, check, user: () => st.user || '', email: () => st.email || '', uid: () => st.uid || '', hasAccount: () => !!st.uid,
  };
})();
