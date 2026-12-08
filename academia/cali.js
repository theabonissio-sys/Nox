/* Calistenia pela câmera: abre a câmera, acha o corpo (MediaPipe) e conta as repetições (js/reps.js). */
const Cali = (() => {
  'use strict';
  const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';
  let lib;
  const load = () => lib || (lib = import(CDN + '/vision_bundle.mjs').then(async m => {
    const fs = await m.FilesetResolver.forVisionTasks(CDN + '/wasm');
    const mk = d => m.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numPoses: 1 });
    return mk('GPU').catch(() => mk('CPU'));
  }).catch(e => { lib = null; throw e; }));

  const start = (id, done, opts = {}) => {
    const ex = Reps.EXS[id], counter = Reps.createCounter(id);
    const el = document.createElement('div');
    el.id = 'cam';
    el.innerHTML = `<video playsinline muted></video><canvas></canvas>
      <div class="cam-top"><b>${ex.name}</b><button data-x aria-label="Fechar">✕</button></div>
      <div class="cam-n">0</div><div class="cam-opp" hidden><span>AMIGO</span><b>0</b></div><div class="cam-time" hidden></div><div class="cam-msg">Abrindo câmera…</div>
      <div class="cam-bar"><i></i></div>
      <div class="cam-bot"><button class="btn block" data-end hidden>Terminar</button></div>`;
    document.body.appendChild(el);
    const $ = s => el.querySelector(s), video = $('video'), cv = $('canvas'), ctx = cv.getContext('2d');
    let stream, pose, raf, alive = true, t0 = 0, facing = 'user', countdown = 0, lastTs = -1, endAt = 0, opp = 0, peerReady = false, myReady = false;
    const B = opts.battle, send = m => { try { B.conn.send(m); } catch (e) {} };
    const go = () => { countdown = performance.now() + 4000; if (B) endAt = countdown + B.secs * 1000; if (!loopOn) { loopOn = true; loop(); } };
    let loopOn = false;
    const tryGo = () => { if (B.host && peerReady && myReady) { send({ t: 'go' }); go(); } };
    if (B) {
      $('.cam-opp').hidden = false; $('.cam-time').hidden = false; $('.cam-n').classList.add('mine'); $('[data-end]').remove();
      B.conn.on('data', m => {
        if (m.t === 'ready') { peerReady = true; tryGo(); }
        else if (m.t === 'go' && myReady) go();
        else if (m.t === 'r' || m.t === 'done') { opp = m.n | 0; $('.cam-opp b').textContent = opp; }
      });
      B.conn.on('close', () => { if (alive && now0() < endAt) { msg('Seu amigo saiu'); setTimeout(() => finish(false), 1800); } });
    }
    const msg = t => { $('.cam-msg').textContent = t; $('.cam-msg').style.opacity = t ? 1 : 0; };
    const now0 = () => performance.now();
    const finish = save => {
      alive = false; cancelAnimationFrame(raf);
      stream?.getTracks().forEach(t => t.stop());
      try { pose?.close(); } catch (e) {}
      el.remove();
      if (B && save) done({ id, reps: counter.reps, ms: Date.now() - t0, opp, battle: true });
      else if (save && counter.reps > 0) done({ id, reps: counter.reps, ms: Date.now() - t0 });
      else done(null);
    };
    $('[data-x]').onclick = () => finish(false);
    const eb = $('[data-end]'); if (eb) eb.onclick = () => finish(true);

    const draw = (lm, asp) => {
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (!lm) return;
      const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
      const P = i => [lm[i].x * vw * s + ox, lm[i].y * vh * s + oy];
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#b6f23a'; ctx.fillStyle = '#fff';
      Reps.LINES.forEach(([a, b]) => { if ((lm[a].visibility ?? 1) < .4 || (lm[b].visibility ?? 1) < .4) return; const A = P(a), B = P(b); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); });
      [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => { if ((lm[i].visibility ?? 1) < .4) return; const p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.fill(); });
    };
    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (video.readyState < 2 || video.currentTime === lastTs) return;
      lastTs = video.currentTime;
      const now = performance.now();
      cv.width = el.clientWidth; cv.height = el.clientHeight;
      let r;
      try { r = pose.detectForVideo(video, now); } catch (e) { return; }
      const lm = r?.landmarks?.[0];
      draw(lm);
      if (B && !countdown) return;
      if (now < countdown) { msg(String(Math.ceil((countdown - now) / 1000))); return; }
      if (!t0) { t0 = Date.now(); if (!B) $('[data-end]').hidden = false; }
      if (B) {
        const left = Math.max(0, Math.ceil((endAt - now) / 1000));
        $('.cam-time').textContent = left + 's';
        if (now >= endAt) { send({ t: 'done', n: counter.reps }); setTimeout(() => finish(true), 1200); alive = false; cancelAnimationFrame(raf); msg('Fim!'); return; }
      }
      const o = counter.update(lm, video.videoWidth / video.videoHeight, now);
      $('.cam-bar i').style.width = Math.round(o.progress * 100) + '%';
      msg(!lm ? 'Não vejo você. Afaste o celular' : !o.ok ? (o.hint || ex.cue) : o.phase === 'wait' ? 'Comece quando quiser' : o.hint);
      if (o.ev === 'rep') {
        const n = $('.cam-n'); n.textContent = o.reps; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop');
        navigator.vibrate?.(40);
        if (B) send({ t: 'r', n: o.reps });
      }
    };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        video.srcObject = stream; await video.play();
        msg('Carregando detector (só na 1ª vez, precisa de internet)…');
        pose = await load();
        if (!alive) return;
        if (B) { myReady = true; msg('Esperando seu amigo…'); send({ t: 'ready' }); tryGo(); loopOn = true; loop(); }
        else { countdown = performance.now() + 4000; loopOn = true; loop(); }
      } catch (e) {
        const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        msg(denied ? 'Permita a câmera para contar' : !pose ? 'Não consegui carregar o detector. Conecte à internet' : 'Algo deu errado');
      }
    })();
  };
  return { start };
})();
