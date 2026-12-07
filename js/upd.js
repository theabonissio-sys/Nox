/* Atualiza sozinho: quando há versão nova do app, ela entra ao abrir qualquer tela. */
(() => {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload(); } });
  const apply = w => w && navigator.serviceWorker.controller && w.postMessage('nox-update');
  navigator.serviceWorker.getRegistration().then(reg => {
    if (!reg) return;
    apply(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') apply(w); }); });
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
})();
