/* VitaHub: rever treino. Grava o vídeo da câmera durante a série (sem esqueleto) e guarda no aparelho.
   O vídeo se apaga sozinho depois de 12 horas. Nada sai do aparelho. */
const Replay = (() => {
  'use strict';
  const IDX = 'academia-replay-idx', TTL = 12 * 3600e3, KEEP = 8, DB = 'vitahub-replay';
  try { localStorage.removeItem('academia-replay'); } catch (e) {} // replay antigo (esqueleto)
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const idx = () => { try { return JSON.parse(localStorage.getItem(IDX)) || {}; } catch (e) { return {}; } };
  const setIdx = o => { try { localStorage.setItem(IDX, JSON.stringify(o)); } catch (e) {} };

  /* ---------- armazenamento (IndexedDB guarda o vídeo; o índice fica no localStorage) ---------- */
  const db = () => new Promise((ok, fail) => {
    if (!window.indexedDB) return fail(new Error('sem IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  });
  const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, fail) => { const t = d.transaction('clips', mode), q = fn(t.objectStore('clips')); t.oncomplete = () => { d.close(); ok(q?.result); }; t.onerror = t.onabort = () => { d.close(); fail(t.error); }; }); };
  const put = (id, blob) => tx('readwrite', s => s.put(blob, id));
  const get = id => tx('readonly', s => s.get(id));
  const del = id => tx('readwrite', s => s.delete(id));
  const keys = () => tx('readonly', s => s.getAllKeys());

  /* apaga o que passou de 12 horas, mais o que sobrou sem registro */
  const purge = async () => {
    const i = idx(), now = Date.now(); let changed = false;
    for (const [id, m] of Object.entries(i)) if (m.exp <= now) { delete i[id]; changed = true; try { await del(id); } catch (e) {} }
    const old = Object.entries(i).sort((a, b) => b[1].exp - a[1].exp).slice(KEEP); // guarda só os mais novos
    for (const [id] of old) { delete i[id]; changed = true; try { await del(id); } catch (e) {} }
    if (changed) setIdx(i);
    try { for (const k of await keys()) if (!i[k] && !pend[k]) await del(k); } catch (e) {}
  };
  const pend = {};
  const has = id => { const m = idx()[id]; return !!m && m.exp > Date.now(); };
  const remove = id => { const i = idx(); delete i[id]; setIdx(i); del(id).catch(() => {}); };

  /* ---------- gravar ---------- */
  const recorder = stream => {
    let mr = null, chunks = [], started = 0, mime = '';
    try {
      mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '';
      mr = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 1.2e6 } : { videoBitsPerSecond: 1.2e6 });
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    } catch (e) { mr = null; }
    return {
      start() { if (mr && mr.state === 'inactive' && !started) { chunks = []; started = Date.now(); try { mr.start(1000); } catch (e) { mr = null; } } },
      cancel() { started = 0; try { if (mr && mr.state !== 'inactive') mr.stop(); } catch (e) {} chunks = []; },
      /* encerra e guarda; devolve o id já (o vídeo termina de salvar em seguida) */
      stop(meta) {
        if (!mr || !started) return null;
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ms = Date.now() - started; started = 0;
        const i = idx(); i[id] = { exp: Date.now() + TTL, title: meta.title || 'Treino', ms }; setIdx(i);
        pend[id] = new Promise(done => {
          const fin = async () => {
            const blob = new Blob(chunks, { type: mime || 'video/webm' });
            try { if (blob.size < 3000) throw 0; await put(id, blob); done(true); } catch (e) { const j = idx(); delete j[id]; setIdx(j); done(false); }
            delete pend[id]; purge();
          };
          mr.onstop = fin;
          try { if (mr.state !== 'inactive') mr.stop(); else fin(); } catch (e) { fin(); }
        });
        return id;
      },
    };
  };

  /* ---------- rever ---------- */
  let view = null, url = '';
  const close = () => { if (!view) return; view.pause?.(); view.el.remove(); if (url) URL.revokeObjectURL(url); url = ''; view = null; };
  const open = async id => {
    close(); await purge();
    if (pend[id]) await pend[id];
    const m = idx()[id];
    if (!m || m.exp <= Date.now()) return false;
    let blob; try { blob = await get(id); } catch (e) { return false; }
    if (!blob) { remove(id); return false; }
    url = URL.createObjectURL(blob);
    const left = Math.max(0, m.exp - Date.now()), h = Math.floor(left / 3600e3), mi = Math.floor(left % 3600e3 / 60e3);
    const el = document.createElement('div'); el.id = 'replay';
    el.innerHTML = `<video playsinline src="${url}"></video><div class="rp-top"><b>${esc(m.title)}</b><button data-x aria-label="Fechar">✕</button></div>
      <p class="rp-del">Some em ${h ? h + ' h ' : ''}${mi} min</p>
      <div class="rp-bar"><div class="rp-line"><button data-play aria-label="Tocar">▶</button><input type="range" min="0" max="1000" step="1" value="0" aria-label="Linha do tempo"><span class="rp-t">0:00</span></div>
      <div class="rp-speed">${[['.5', '0,5x'], ['1', '1x'], ['2', '2x']].map(([v, l]) => `<button data-s="${v}" class="${v === '1' ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    document.body.appendChild(el);
    const v = el.querySelector('video'), range = el.querySelector('input'), play = el.querySelector('[data-play]'), tt = el.querySelector('.rp-t');
    view = { el, pause: () => v.pause() };
    let total = (m.ms || 0) / 1000, drag = false;
    const dur = () => (isFinite(v.duration) && v.duration > 0 ? v.duration : total); // webm gravado ao vivo pode não trazer a duração
    // o navegador só descobre a duração de um webm gravado ao vivo se for até o fim uma vez
    v.addEventListener('loadedmetadata', () => { if (!isFinite(v.duration)) { v.currentTime = 1e9; v.addEventListener('timeupdate', function fix() { v.removeEventListener('timeupdate', fix); total = v.duration; v.currentTime = 0; v.play().catch(() => {}); }); } });
    const paint = () => { const d = dur(); if (!drag) range.value = d ? Math.min(1000, v.currentTime / d * 1000) : 0; tt.textContent = `${clock(v.currentTime * 1000)} / ${clock(d * 1000)}`; play.textContent = v.paused ? (v.ended ? '↻' : '▶') : '⏸'; };
    ['timeupdate', 'play', 'pause', 'ended', 'durationchange'].forEach(e => v.addEventListener(e, paint));
    play.onclick = () => { if (v.ended) v.currentTime = 0; v.paused ? v.play().catch(() => {}) : v.pause(); };
    range.addEventListener('pointerdown', () => { drag = true; });
    range.addEventListener('input', () => { v.currentTime = range.value / 1000 * dur(); });
    range.addEventListener('change', () => { drag = false; });
    el.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { v.playbackRate = +b.dataset.s; el.querySelectorAll('[data-s]').forEach(o => o.classList.toggle('on', o === b)); }; });
    el.querySelector('[data-x]').onclick = close;
    v.play().catch(() => {});
    return true;
  };

  purge(); setInterval(purge, 60000);
  return { recorder, has, remove, open, close, purge, count: () => Object.keys(idx()).length };
})();
