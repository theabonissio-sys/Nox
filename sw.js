/* Offline: guarda o app no aparelho. Ao publicar uma mudança, troque o número da versão. */
importScripts('js/logic.js', 'js/db.js');
const CACHE = 'nox-v140';
const FILES = ['./', 'icons/logo.svg', 'academia/', 'academia/index.html', 'academia/app.js', 'academia/guia.js', 'academia/plan.js', 'academia/img/agach-frontal-0.jpg', 'academia/img/agach-frontal-1.jpg', 'academia/img/c-abdominal-0.jpg', 'academia/img/c-abdominal-1.jpg', 'academia/img/c-afundo-0.jpg', 'academia/img/c-afundo-1.jpg', 'academia/img/c-agachamento-0.jpg', 'academia/img/c-agachamento-1.jpg', 'academia/img/c-agachamento-salto-0.jpg', 'academia/img/c-agachamento-salto-1.jpg', 'academia/img/c-barra-0.jpg', 'academia/img/c-barra-1.jpg', 'academia/img/c-barra-escapular-0.jpg', 'academia/img/c-barra-escapular-1.jpg', 'academia/img/c-barra-supinada-0.jpg', 'academia/img/c-barra-supinada-1.jpg', 'academia/img/c-bulgaro-0.jpg', 'academia/img/c-bulgaro-1.jpg', 'academia/img/c-elevacao-barra-0.jpg', 'academia/img/c-elevacao-barra-1.jpg', 'academia/img/c-elevacao-pernas-0.jpg', 'academia/img/c-elevacao-pernas-1.jpg', 'academia/img/c-flexao-0.jpg', 'academia/img/c-flexao-1.jpg', 'academia/img/c-flexao-aberta-0.jpg', 'academia/img/c-flexao-aberta-1.jpg', 'academia/img/c-flexao-declinada-0.jpg', 'academia/img/c-flexao-declinada-1.jpg', 'academia/img/c-flexao-diamante-0.jpg', 'academia/img/c-flexao-diamante-1.jpg', 'academia/img/c-flexao-inclinada-0.jpg', 'academia/img/c-flexao-inclinada-1.jpg', 'academia/img/c-mergulho-banco-0.jpg', 'academia/img/c-mergulho-banco-1.jpg', 'academia/img/c-mountain-0.jpg', 'academia/img/c-mountain-1.jpg', 'academia/img/c-muscle-up-0.jpg', 'academia/img/c-muscle-up-1.jpg', 'academia/img/c-parada-mao-0.jpg', 'academia/img/c-parada-mao-1.jpg', 'academia/img/c-paralelas-0.jpg', 'academia/img/c-paralelas-1.jpg', 'academia/img/c-ponte-0.jpg', 'academia/img/c-ponte-1.jpg', 'academia/img/c-prancha-0.jpg', 'academia/img/c-prancha-1.jpg', 'academia/img/c-prancha-lateral-0.jpg', 'academia/img/c-prancha-lateral-1.jpg', 'academia/img/c-remada-australiana-0.jpg', 'academia/img/c-remada-australiana-1.jpg', 'academia/img/c-superman-0.jpg', 'academia/img/c-superman-1.jpg', 'academia/img/crossover-baixo-0.jpg', 'academia/img/crossover-baixo-1.jpg', 'academia/img/crucifixo-inc-0.jpg', 'academia/img/crucifixo-inc-1.jpg', 'academia/img/desenv-smith-0.jpg', 'academia/img/desenv-smith-1.jpg', 'academia/img/elevacao-polia-0.jpg', 'academia/img/elevacao-polia-1.jpg', 'academia/img/flexora-pe-0.jpg', 'academia/img/flexora-pe-1.jpg', 'academia/img/glute-polia-0.jpg', 'academia/img/glute-polia-1.jpg', 'academia/img/panturrilha-leg-0.jpg', 'academia/img/panturrilha-leg-1.jpg', 'academia/img/pull-through-0.jpg', 'academia/img/pull-through-1.jpg', 'academia/img/puxada-aberta-0.jpg', 'academia/img/puxada-aberta-1.jpg', 'academia/img/remada-maquina-0.jpg', 'academia/img/remada-maquina-1.jpg', 'academia/img/remada-smith-0.jpg', 'academia/img/remada-smith-1.jpg', 'academia/img/rosca-maquina-0.jpg', 'academia/img/rosca-maquina-1.jpg', 'academia/img/rosca-w-0.jpg', 'academia/img/rosca-w-1.jpg', 'academia/img/supino-maquina-inc-0.jpg', 'academia/img/supino-maquina-inc-1.jpg', 'academia/img/supino-smith-0.jpg', 'academia/img/supino-smith-1.jpg', 'academia/img/triceps-corda-0.jpg', 'academia/img/triceps-corda-1.jpg', 'academia/img/triceps-maquina-0.jpg', 'academia/img/triceps-maquina-1.jpg', 'academia/calilib.js', 'academia/data.js', 'academia/gym.css', 'academia/img/abdominal-0.jpg', 'academia/img/abdominal-1.jpg', 'academia/img/abdutora-0.jpg', 'academia/img/abdutora-1.jpg', 'academia/img/adutora-0.jpg', 'academia/img/adutora-1.jpg', 'academia/img/agachamento-0.jpg', 'academia/img/agachamento-1.jpg', 'academia/img/barra-fixa-0.jpg', 'academia/img/barra-fixa-1.jpg', 'academia/img/bicicleta-0.jpg', 'academia/img/bicicleta-1.jpg', 'academia/img/chest-press-0.jpg', 'academia/img/chest-press-1.jpg', 'academia/img/crossover-0.jpg', 'academia/img/crossover-1.jpg', 'academia/img/desenvolvimento-0.jpg', 'academia/img/desenvolvimento-1.jpg', 'academia/img/elevacao-lateral-0.jpg', 'academia/img/elevacao-lateral-1.jpg', 'academia/img/eliptico-0.jpg', 'academia/img/eliptico-1.jpg', 'academia/img/esteira-0.jpg', 'academia/img/esteira-1.jpg', 'academia/img/extensora-0.jpg', 'academia/img/extensora-1.jpg', 'academia/img/flexora-deitado-0.jpg', 'academia/img/flexora-deitado-1.jpg', 'academia/img/flexora-sentado-0.jpg', 'academia/img/flexora-sentado-1.jpg', 'academia/img/hack-0.jpg', 'academia/img/hack-1.jpg', 'academia/img/hip-thrust-0.jpg', 'academia/img/hip-thrust-1.jpg', 'academia/img/leg-press-0.jpg', 'academia/img/leg-press-1.jpg', 'academia/img/lombar-0.jpg', 'academia/img/lombar-1.jpg', 'academia/img/panturrilha-0.jpg', 'academia/img/panturrilha-1.jpg', 'academia/img/paralelas-0.jpg', 'academia/img/paralelas-1.jpg', 'academia/img/prancha-0.jpg', 'academia/img/prancha-1.jpg', 'academia/img/puxada-0.jpg', 'academia/img/puxada-1.jpg', 'academia/img/remada-baixa-0.jpg', 'academia/img/remada-baixa-1.jpg', 'academia/img/remada-curvada-0.jpg', 'academia/img/remada-curvada-1.jpg', 'academia/img/rosca-barra-0.jpg', 'academia/img/rosca-barra-1.jpg', 'academia/img/rosca-halter-0.jpg', 'academia/img/rosca-halter-1.jpg', 'academia/img/rosca-martelo-0.jpg', 'academia/img/rosca-martelo-1.jpg', 'academia/img/scott-0.jpg', 'academia/img/scott-1.jpg', 'academia/img/supino-0.jpg', 'academia/img/supino-1.jpg', 'academia/img/supino-inc-0.jpg', 'academia/img/supino-inc-1.jpg', 'academia/img/triceps-polia-0.jpg', 'academia/img/triceps-polia-1.jpg', 'academia/img/voador-0.jpg', 'academia/img/voador-1.jpg', 'academia/img/voador-inverso-0.jpg', 'academia/img/voador-inverso-1.jpg', 'academia/img/supino-declinado-0.jpg', 'academia/img/supino-declinado-1.jpg', 'academia/img/supino-halteres-0.jpg', 'academia/img/supino-halteres-1.jpg', 'academia/img/supino-inc-halteres-0.jpg', 'academia/img/supino-inc-halteres-1.jpg', 'academia/img/crucifixo-0.jpg', 'academia/img/crucifixo-1.jpg', 'academia/img/flexao-0.jpg', 'academia/img/flexao-1.jpg', 'academia/img/remada-cavalinho-0.jpg', 'academia/img/remada-cavalinho-1.jpg', 'academia/img/serrote-0.jpg', 'academia/img/serrote-1.jpg', 'academia/img/puxada-fechada-0.jpg', 'academia/img/puxada-fechada-1.jpg', 'academia/img/pulldown-reto-0.jpg', 'academia/img/pulldown-reto-1.jpg', 'academia/img/terra-0.jpg', 'academia/img/terra-1.jpg', 'academia/img/desenv-maquina-0.jpg', 'academia/img/desenv-maquina-1.jpg', 'academia/img/arnold-0.jpg', 'academia/img/arnold-1.jpg', 'academia/img/elevacao-frontal-0.jpg', 'academia/img/elevacao-frontal-1.jpg', 'academia/img/remada-alta-0.jpg', 'academia/img/remada-alta-1.jpg', 'academia/img/encolhimento-0.jpg', 'academia/img/encolhimento-1.jpg', 'academia/img/face-pull-0.jpg', 'academia/img/face-pull-1.jpg', 'academia/img/triceps-testa-0.jpg', 'academia/img/triceps-testa-1.jpg', 'academia/img/triceps-frances-0.jpg', 'academia/img/triceps-frances-1.jpg', 'academia/img/mergulho-banco-0.jpg', 'academia/img/mergulho-banco-1.jpg', 'academia/img/rosca-concentrada-0.jpg', 'academia/img/rosca-concentrada-1.jpg', 'academia/img/rosca-polia-0.jpg', 'academia/img/rosca-polia-1.jpg', 'academia/img/rosca-punho-0.jpg', 'academia/img/rosca-punho-1.jpg', 'academia/img/smith-0.jpg', 'academia/img/smith-1.jpg', 'academia/img/afundo-0.jpg', 'academia/img/afundo-1.jpg', 'academia/img/bulgaro-0.jpg', 'academia/img/bulgaro-1.jpg', 'academia/img/goblet-0.jpg', 'academia/img/goblet-1.jpg', 'academia/img/stiff-0.jpg', 'academia/img/stiff-1.jpg', 'academia/img/sumo-0.jpg', 'academia/img/sumo-1.jpg', 'academia/img/coice-0.jpg', 'academia/img/coice-1.jpg', 'academia/img/panturrilha-sentado-0.jpg', 'academia/img/panturrilha-sentado-1.jpg', 'academia/img/abdominal-maquina-0.jpg', 'academia/img/abdominal-maquina-1.jpg', 'academia/img/abdominal-polia-0.jpg', 'academia/img/abdominal-polia-1.jpg', 'academia/img/elevacao-pernas-0.jpg', 'academia/img/elevacao-pernas-1.jpg', 'academia/img/russian-twist-0.jpg', 'academia/img/russian-twist-1.jpg', 'academia/img/remo-0.jpg', 'academia/img/remo-1.jpg', 'academia/img/escada-0.jpg', 'academia/img/escada-1.jpg', 'academia/img/corda-0.jpg', 'academia/img/corda-1.jpg', 'saude/', 'saude/index.html', 'saude/app.js', 'saude/calc.js', 'saude/daily.js', 'saude/config.js', 'saude/saude.css', 'index.html', 'sono.html', 'agua/', 'agua/index.html', 'agua/app.js', 'agua/icons.js', 'agua/wheel.js', 'agua/style.css', 'manifest.webmanifest', 'css/styles.css', 'css/hub.css', 'css/modern.css', 'css/conquistas.css', 'conquistas.html', 'js/hubdata.js', 'js/medal.js','js/reps.js','js/social.js','js/avisos.js','js/account.js','js/gate.js','js/amigos.js','js/ajustes.js','ajustes.html','css/amigos.css','amigos.html','academia/cali.js','academia/prog.js', 'academia/replay.js','academia/room.js', 'js/upd.js', 'js/conquistas.js', 'fonts/dmsans.woff', 'js/hub.js', 'js/logic.js', 'js/db.js', 'js/icons.js', 'js/share.js', 'js/wheel.js', 'js/app.js', 'icons/vh6-192.png', 'icons/vh6-512.png', 'icons/vh6-maskable.png', 'icons/badge.png'];

let upgrade = false;
self.addEventListener('install', e => {
  upgrade = !!self.registration.active; // já havia uma versão antiga instalada
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
/* a versão nova espera o toque em "Atualizar" (ou o app ser fechado) */
self.addEventListener('message', e => { if (e.data === 'nox-update') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nox-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(async () => {
    /* versão nova: recarrega as telas abertas para elas já usarem os arquivos novos, sem depender do código antigo */
    if (!upgrade) return;
    const list = await self.clients.matchAll({ type: 'window' });
    list.forEach(c => c.navigate(c.url).catch(() => {}));
  }));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && /(^|\.)(jsdelivr\.net|googleapis\.com)$/.test(url.hostname) && /mediapipe|peerjs/.test(url.href)) {
    /* biblioteca e modelo do detector de corpo: baixa uma vez e guarda para usar offline */
    return e.respondWith(caches.open('ml-v1').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    if (e.request.mode === 'navigate') return (await c.match(url.pathname.endsWith('/agua') ? 'agua/index.html' : url.pathname.endsWith('/academia') ? 'academia/index.html' : url.pathname.endsWith('/saude') ? 'saude/index.html' : 'index.html')) || fetch(e.request);
    return fetch(e.request);
  }));
});

/* Botões da notificação do modo "Vou dormir": funcionam com o app fechado. */
const showApp = async () => {
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const open = list.find(c => c.url.includes('/sono.html'));
  if (!open) return self.clients.openWindow(self.registration.scope + 'sono.html');
  open.postMessage('nox-session');
  return open.focus();
};

const showNotice = session => {
  const n = Logic.sessionNotice(session);
  return self.registration.showNotification(n.title, n.options);
};

/* Os botões agem na própria notificação. Tocar no corpo atualiza o tempo mostrado. */
self.addEventListener('notificationclick', e => {
  e.waitUntil((async () => {
    if (e.notification.tag === 'nox-reminder') { e.notification.close(); return showApp(); }
    if (e.action === 'review') return showApp();
    await DB.open();
    const session = await DB.updateSession(s => e.action ? Logic.sessionAction(s, e.action) : Logic.expire(s));
    if (!session) { e.notification.close(); return showApp(); }
    if (!e.action && session.status === 'ended') return showApp();
    await showNotice(session);
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    list.forEach(c => c.postMessage('nox-session'));
  })());
});

/* Lembrete diário. O Android decide quando acordar o app (sincronização periódica). */
const remind = async () => {
  await DB.open();
  const data = await DB.load();
  const now = new Date(), day = Logic.today();
  if (data.settings?.reminders === false || (data.session && data.session.status !== 'ended')) return;
  if (await DB.getMeta('lastReminder') === day) return;
  const text = Logic.reminderFor(now.getHours(), Math.floor(Logic.parse(day) / 864e5));
  if (!text) return;
  await self.registration.showNotification('VitaHub', { body: text, tag: 'nox-reminder', icon: 'icons/vh6-192.png', badge: 'icons/badge.png' });
  await DB.setMeta('lastReminder', day);
};
self.addEventListener('periodicsync', e => { if (e.tag === 'nox-reminder') e.waitUntil(remind()); });

/* Se a notificação for arrastada para fora com o cronômetro ligado, ela volta. */
self.addEventListener('notificationclose', e => {
  if (e.notification.tag !== 'nox-sleep') return;
  e.waitUntil((async () => {
    await new Promise(r => setTimeout(r, 400));
    await DB.open();
    const session = await DB.updateSession(s => Logic.expire(s));
    if (session && session.status !== 'ended') await showNotice(session);
  })());
});
