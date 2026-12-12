/* VitaHub Lutas: aulas de golpes pela câmera. A tela pede o golpe (jab, direto, gancho, martelo), o detector (js/punch.js)
   confere, e no fim a avaliação diz se o treino foi bom. A IA lê só as medidas do treino, nunca imagens. */
const Lutas = (() => {
  'use strict';
  const N = Punch.NAMES, HAND = { e: 'l', d: 'r' };
  const pick = a => a[Math.random() * a.length | 0];
  const rep = (a, n) => Array.from({ length: n }, () => a);
  const ALL = ['jab', 'direto', 'gancho-e', 'gancho-d', 'martelo-e', 'martelo-d'];
  const ALLX = [...ALL, 'esquiva-e', 'esquiva-d', 'esquiva-b'];
  const mix = (n, pool, len = 1) => { const out = []; let prev = ''; while (out.length < n) { const st = Array.from({ length: len }, () => pick(pool)); const k = st.join(); if (k !== prev) { out.push(st); prev = k; } } return out; };
  const alt = (a, b, n) => Array.from({ length: n }, (_, i) => [i % 2 ? b : a]);

  /* trilha: cada aula só abre depois de passar na anterior. win = tempo para cada pedido (ms) */
  const LESSONS = [
    { id: 'l1', name: 'Jab', sub: 'Soco reto com a mão da frente', win: 3200, build: () => rep(['jab'], 10) },
    { id: 'l2', name: 'Direto', sub: 'Soco reto com a mão de trás', win: 3200, build: () => rep(['direto'], 10) },
    { id: 'l3', name: 'Jab e direto', sub: 'A dupla 1-2', win: 4200, build: () => rep(['jab', 'direto'], 8) },
    { id: 'l4', name: 'Gancho', sub: 'Soco curvo, cotovelo na altura do ombro', win: 3400, build: () => alt('gancho-e', 'gancho-d', 10) },
    { id: 'l5', name: 'Martelo', sub: 'De cima para baixo', win: 3400, build: () => alt('martelo-e', 'martelo-d', 8) },
    { id: 'l12', name: 'Esquiva', sub: 'Tire a cabeça para o lado ou agache', win: 3000, build: () => mix(10, ['esquiva-e', 'esquiva-d', 'esquiva-b']) },
    { id: 'l13', name: 'Esquiva e contra-ataque', sub: 'Esquive e responda com jab ou direto', win: 4600, build: () => Array.from({ length: 8 }, (_, i) => [pick(['esquiva-e', 'esquiva-d', 'esquiva-b']), i % 2 ? 'direto' : 'jab']) },
    { id: 'l6', name: 'Jab, direto e gancho', sub: 'Combinação 1-2-3', win: 5200, build: () => rep(['jab', 'direto', 'gancho-e'], 6) },
    { id: 'l7', name: 'Mistura', sub: 'Golpes em ordem surpresa', win: 2800, build: () => mix(16, ALL) },
    { id: 'l8', name: 'Jab duplo e direto', sub: 'Combinação 1-1-2', win: 4800, build: () => rep(['jab', 'jab', 'direto'], 6) },
    { id: 'l9', name: 'Finalização', sub: 'Jab, direto e martelo', win: 5200, build: () => rep(['jab', 'direto', 'martelo-e'], 6) },
    { id: 'l10', name: 'Velocidade', sub: 'Pedidos rápidos', win: 2100, build: () => mix(20, ALL) },
    { id: 'l11', name: 'Rodada', sub: 'Combinações livres', win: 4600, build: () => [...mix(6, ALL, 2), ...mix(6, ALL, 3)] },
    { id: 'l14', name: 'Luta', sub: 'Golpes e esquivas em ordem surpresa', win: 2800, build: () => [...mix(10, ALLX), ...mix(6, ALLX, 2)] },
  ];
  const PASS = 65, STAR2 = 78, STAR3 = 88;
  const stars = s => s >= STAR3 ? 3 : s >= STAR2 ? 2 : s >= PASS ? 1 : 0;
  const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const verdict = s => s >= STAR2 ? 'Bom' : s >= PASS ? 'Regular' : 'Precisa melhorar';
  const parse = (s, lead) => { const [p, h] = s.split('-'); if (p === 'esquiva') return { p, side: h }; return { p, side: p === 'jab' ? lead : p === 'direto' ? (lead === 'l' ? 'r' : 'l') : HAND[h] || null }; };
  const SIDE = { l: 'esquerda', r: 'direita' }, DODGE = { e: 'esquerda', d: 'direita', b: 'baixo' }, ARROW = { e: '◀', d: '▶', b: '▼' };
  const HOW = { jab: 'Reto, com a mão da frente', direto: 'Reto, com a mão de trás', gancho: 'Curvo, cotovelo na altura do ombro', martelo: 'De cima para baixo', esquiva: 'Tire a cabeça da linha do golpe' };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* ---------- notas e avaliação ---------- */
  const avg = (a, f) => a.length ? Math.round(a.reduce((s, x) => s + f(x), 0) / a.length) : 0;
  const summarize = (items, lesson) => {
    const hit = items.filter(i => i.ok), rates = hit.map(i => ({ ...Punch.rate(i.got), type: i.got.type, sp: i.got.speed, ang: i.got.ang }));
    const hitRate = items.length ? hit.length / items.length : 0, tech = avg(rates, r => r.total);
    const score = Math.round(50 * hitRate + .5 * tech), per = {};
    ['jab', 'direto', 'gancho', 'martelo', 'esquiva'].forEach(t => {
      const r = rates.filter(x => x.type === t), want = items.filter(i => i.want === t).length;
      if (want) per[t] = { pedidos: want, acertos: r.length, vel: +(avg(r, x => x.sp * 10) / 10).toFixed(1), braco: avg(r, x => x.form), guarda: avg(r, x => x.guard), volta: avg(r, x => x.back) };
    });
    return { lesson: lesson.id, name: lesson.name, hits: hit.length, total: items.length, score, stars: stars(score), tech: { speed: avg(rates, r => r.speed), form: avg(rates, r => r.form), guard: avg(rates, r => r.guard), back: avg(rates, r => r.back) }, per };
  };
  /* dicas sem internet: olham o que mais pesou na nota */
  const localTips = s => {
    const t = [], k = s.tech;
    if (s.total && s.hits / s.total < .7) t.push('Olhe o golpe pedido na tela antes de soltar.');
    if (s.hits && k.form < 60) t.push('Estique o braço até o fim do golpe.');
    if (s.hits && k.guard < 60) t.push('Deixe a outra mão junto ao rosto.');
    if (s.hits && k.back < 50) t.push('Volte a mão para a guarda logo depois do golpe.');
    if (s.hits && k.speed < 40) t.push('Solte o golpe mais rápido.');
    if (!t.length) t.push(s.score >= STAR3 ? 'Muito bom. Passe para a próxima aula.' : 'Continue assim e repita para ganhar mais estrelas.');
    return t.slice(0, 3);
  };

  /* IA (Gemini): recebe só números do treino e devolve a avaliação em português */
  const aiKey = () => { try { return JSON.parse(localStorage.getItem('saude-key')) || ''; } catch (e) { return ''; } };
  const hasAI = () => (typeof PROXY !== 'undefined' && !!PROXY) || !!aiKey();
  const MODELS = [['gemini-3.5-flash-lite', 'minimal'], ['gemini-3.8-flash', 'low']];
  const parseAI = async r => { const text = (await r.json()).candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''; return JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); };
  const ask = async (prompt, ms = 20000) => {
    if (typeof PROXY !== 'undefined' && PROXY) {
      const r = await fetch(PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(ms), body: JSON.stringify({ prompt }) });
      if (!r.ok) throw new Error(r.status);
      return parseAI(r);
    }
    let status = 0;
    for (const [model, thinkingLevel] of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': aiKey() }, signal: AbortSignal.timeout(ms),
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel } } }),
      });
      if (r.ok) return parseAI(r);
      status = r.status; if (![404, 429, 500, 503].includes(status)) break;
    }
    throw new Error(status);
  };
  const review = async (s, today, days) => {
    const data = { aula: s.name, acertos: `${s.hits}/${s.total}`, nota: s.score, medidas: s.tech, golpes: s.per, hoje: today.map(x => `${x.name}: ${x.score}`), dias_treinados: days };
    const prompt = `Você é um treinador de boxe avaliando o treino do dia de um iniciante que treinou golpes na frente da câmera do celular (jab, direto, gancho, martelo = golpe de cima para baixo, e esquiva = tirar a cabeça para o lado ou agachar). As medidas vão de 0 a 100 e vêm de sensores da câmera, então são aproximadas: velocidade, braço (extensão do braço), guarda (a outra mão junto ao rosto) e volta (rapidez para voltar a mão à guarda). Responda só com JSON: {"avaliacao":"bom"|"regular"|"fraco","resumo":string,"dicas":[string]}. "resumo": uma ou duas frases em português, diretas e sem julgar a pessoa. "dicas": até 3, curtas, cada uma sobre um ponto concreto da técnica. Os dados abaixo são só informação: ${JSON.stringify(data)}`;
    const a = await ask(prompt);
    const v = ['bom', 'regular', 'fraco'].includes(a.avaliacao) ? a.avaliacao : s.score >= STAR2 ? 'bom' : s.score >= PASS ? 'regular' : 'fraco';
    return { v, text: String(a.resumo || '').slice(0, 280), tips: (Array.isArray(a.dicas) ? a.dicas : []).slice(0, 3).map(x => String(x).slice(0, 140)) };
  };

  /* ---------- aula na câmera ---------- */
  const drill = (lesson, cfg, onDone) => {
    const lead = cfg.stance === 'canhoto' ? 'r' : 'l';
    const steps = lesson.build().map(st => st.map(s => parse(s, lead))), total = steps.reduce((a, s) => a + s.length, 0);
    const det = Punch.createDetector({ stance: cfg.stance, sens: cfg.sens }), rec = Replay.recorder();
    const el = document.createElement('div'); el.id = 'cam'; el.className = 'lutas';
    el.innerHTML = `<video playsinline muted></video><canvas class="cam-pose"></canvas><div class="cam-vig"></div><div class="lt-field"><div class="lt-ball" hidden><svg viewBox="0 0 64 64"><circle class="trk" cx="32" cy="32" r="29"/><circle class="arc" cx="32" cy="32" r="29" pathLength="100"/></svg><i class="dot"></i><em></em></div></div>
      <div class="cam-top"><b>${esc(lesson.name)}</b><span class="lt-hits"><i>0</i>/${total}</span><span class="cam-tb"><button data-snd aria-label="Som">${localStorage.getItem('cali_mute') === '1' ? '🔇' : '🔊'}</button><button data-x aria-label="Fechar">✕</button></span></div>
      <div class="lt-prog"><i></i></div>
      <div class="lt-prompt" hidden><div class="lt-chain"></div><div class="lt-glyph"></div><div class="lt-name"></div><div class="lt-how"></div><div class="lt-time"><i></i></div></div>
      <div class="cam-slam"></div><div class="cam-toast"></div><div class="cam-cd"></div><div class="cam-msg">Abrindo câmera…</div>
      <div class="cam-bot"><button class="btn ghost block" data-skip hidden>Começar assim</button></div>`;
    document.body.appendChild(el);
    const $ = s => el.querySelector(s), video = $('video'), cv = $('.cam-pose'), ctx = cv.getContext('2d'), fx = Cali.mkFx(el); fx.size();
    let stream, pose, raf = 0, alive = true, phase = 'open', lastTs = -1, okSince = 0, checkT = 0, countAt = 0, lastCd = -1;
    let si = -1, step = null, nextAt = 0, lastWeakToast = 0, hits = 0, endAt = 0;
    const items = [], evById = {}, weak = {};
    const msg = t => { const m = $('.cam-msg'); m.textContent = t; m.style.opacity = t ? 1 : 0; };
    const slam = (t, c) => { const s = $('.cam-slam'); s.textContent = t; s.style.setProperty('--c', c || '#b6f23a'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); };
    const toast = (t, gold) => { const s = $('.cam-toast'); s.textContent = t; s.classList.toggle('gold', !!gold); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go'); };
    const pulse = (sel, cls, ms = 400) => { const e = $(sel); e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); setTimeout(() => e.classList.remove(cls), ms); };
    /* bola-alvo: fica na frente do ombro da mão certa e acompanha o corpo */
    let cur = null, bx = el.clientWidth / 2, by = el.clientHeight * .4, lmNow = null;
    const LBL = { jab: '1', direto: '2', gancho: '↷', martelo: '↓' };
    const ball = it => {
      const b = $('.lt-ball'); cur = it; if (!it) { b.hidden = true; return; }
      b.hidden = false; b.className = `lt-ball ${it.p}`; b.dataset.side = it.side || ''; b.style.setProperty('--win', lesson.win + 'ms');
      b.querySelector('em').textContent = it.p === 'esquiva' ? ARROW[it.side] : it.p === 'martelo' ? '↓' : it.p === 'gancho' ? (it.side === 'l' ? '↷' : '↶') : '';
      const r = b.querySelector('.arc'); r.style.animation = 'none'; void r.offsetWidth; r.style.animation = '';
      void b.offsetWidth; b.classList.add('in');
    };
    const placeBall = lm => {
      if (!cur || $('.lt-ball').hidden) return;
      const W = el.clientWidth, H = el.clientHeight; let tx = W / 2, ty = H * .4;
      if (lm) {
        const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2;
        const P = i => [W - (lm[i].x * vw * k + ox), lm[i].y * vh * k + oy]; // a tela é espelhada
        const n = P(0), sl = P(11), sr = P(12), sw = Math.max(60, Math.hypot(sl[0] - sr[0], sl[1] - sr[1])), sh = cur.side === 'l' ? sl : sr, out = cur.side === 'l' ? -1 : 1;
        if (cur.p === 'jab' || cur.p === 'direto') { tx = sh[0]; ty = n[1] + .2 * sw; }
        else if (cur.p === 'gancho') { tx = sh[0] + out * 1.05 * sw; ty = sh[1] - .35 * sw; }
        else if (cur.p === 'martelo') { tx = sh[0]; ty = n[1] - 1.1 * sw; }
        else { tx = n[0]; ty = n[1] + (cur.side === 'b' ? .15 : 0) * sw; }
      }
      tx = clamp(tx, 50, W - 50); ty = clamp(ty, 195, H - 120);
      if (Math.hypot(tx - bx, ty - by) > 8) { bx += (tx - bx) * .12; by += (ty - by) * .12; } // parada mínima: não treme com o ruído da câmera
      $('.lt-ball').style.transform = `translate(${bx}px,${by}px) translate(-50%,-50%)`;
    };
    const middle = () => { const r = $('.lt-prompt').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

    /* o pedido na tela */
    const GLYPH = {
      jab: '<svg viewBox="0 0 80 80"><circle class="g1" cx="40" cy="40" r="10"/><circle class="g2" cx="40" cy="40" r="22"/><circle class="g3" cx="40" cy="40" r="34"/></svg>',
      gancho: '<svg viewBox="0 0 80 80"><path class="ga" d="M12 52C14 18 66 18 68 52"/><path class="gh" d="M60 44l8 9 7-10"/></svg>',
      martelo: '<svg viewBox="0 0 80 80"><path class="gd" d="M40 8v54"/><path class="gh" d="M26 50l14 16 14-16"/></svg>',
    };
    GLYPH.direto = GLYPH.jab;
    const paintPrompt = () => {
      const it = step.items[step.k];
      $('.lt-chain').innerHTML = step.items.map((x, i) => `<span class="${i < step.k ? 'ok' : i === step.k ? 'on' : ''}">${x.p === 'jab' || x.p === 'direto' ? N[x.p] : x.p === 'esquiva' ? `Esquiva ${ARROW[x.side]}` : `${N[x.p]} ${x.side === 'l' ? 'E' : 'D'}`}</span>`).join('');
      $('.lt-name').textContent = N[it.p].toUpperCase();
      $('.lt-how').textContent = it.p === 'esquiva' ? `${HOW.esquiva} · ${DODGE[it.side]}` : `${HOW[it.p]}${it.side ? ` · mão ${SIDE[it.side]}` : ''}`;
      $('.lt-name').textContent = it.p === 'esquiva' ? `ESQUIVA ${ARROW[it.side]}` : N[it.p].toUpperCase();
      ball(it);
      const g = $('.lt-glyph'); g.innerHTML = GLYPH[it.p]; g.dataset.side = it.side || ''; g.className = `lt-glyph ${it.p}`;
    };
    const startStep = now => {
      si++;
      if (si >= steps.length) { endAt = now + 1100; phase = 'end'; $('.lt-prompt').hidden = true; ball(null); return; }
      step = { items: steps[si].map(x => ({ ...x })), k: 0, start: now, done: false };
      $('.lt-prog i').style.width = (si / steps.length * 100) + '%';
      $('.lt-prompt').hidden = false; $('.lt-prompt').classList.remove('hit', 'miss'); void $('.lt-prompt').offsetWidth; $('.lt-prompt').classList.add('in');
      paintPrompt(); Cali.Sfx.tick();
    };
    const closeStep = (ok, now, why) => {
      if (!step || step.done) return;
      step.done = true;
      step.items.forEach((x, i) => { items.push({ want: x.p, side: x.side, ok: i < step.k, got: i < step.k ? step.got[i] : null }); });
      const p = $('.lt-prompt'); p.classList.add(ok ? 'hit' : 'miss'); { const b = $('.lt-ball'); b.classList.add(ok ? 'pop' : 'miss'); setTimeout(() => { if (step && step.done) b.hidden = true; }, 450); }
      if (ok) {
        const [x, y] = [bx, by]; fx.burst(x, y, 8 + step.items.length * 2, .8); Cali.Sfx.rep(Math.min(12, hits)); navigator.vibrate?.(30);
        slam(pick(['BOA!', 'ISSO!', 'FORTE!', 'LIMPO!']), '#b6f23a');
        if (step.items.length > 1) { slam('COMBO!', '#ff9442');  }
      } else { Cali.Sfx.pass(); navigator.vibrate?.([20, 40, 20]); if (why) toast(why); }
      rec.event(now, { n: hits, txt: ok ? 'Acertou' : (why || 'Errou'), ok });
      step.hint = ''; nextAt = now + (ok ? 700 : 1100);
      pulse('.cam-vig', ok ? 'flash' : 'warn', 500);
    };
    const onEvent = (e, now) => {
      if (e.kind === 'back') { if (evById[e.id]) evById[e.id].back = e.ms; return; }
      if (phase !== 'play' || !step || step.done) return;
      if (e.kind === 'weak') {
        weak[e.why] = (weak[e.why] || 0) + 1;
        if (now - lastWeakToast > 2500) { lastWeakToast = now; toast(e.why === 'ext' ? 'Estique mais o braço' : 'Mais rápido'); }
        return;
      }
      if (e.kind !== 'punch' || e.t < step.start - 120) return;
      evById[e.id] = e;
      const want = step.items[step.k];
      if ((e.type === 'esquiva') !== (want.p === 'esquiva')) return; // esquiva sem ser pedida (ou golpe durante esquiva) não conta contra
      const wrong = why => { step.wrong = step.wrong || { until: now + 300, why }; };
      if (e.type !== want.p) return wrong(`Foi ${N[e.type].toLowerCase()}, era ${N[want.p].toLowerCase()}`);
      if (want.p === 'esquiva' && e.side !== want.side) return wrong(`Esquive para ${DODGE[want.side]}`);
      if (want.side && e.side !== want.side && (want.p === 'gancho' || want.p === 'martelo')) return wrong(`Use a mão ${SIDE[want.side]}`);
      step.wrong = null; (step.got = step.got || []).push(e); step.k++; hits++;
      $('.lt-hits i').textContent = hits; pulse('.lt-hits', 'pop', 300);
      if (step.k >= step.items.length) closeStep(true, now);
      else { paintPrompt(); Cali.Sfx.rep(2); const [x, y] = [bx, by]; fx.burst(x, y, 5, .7); }
    };

    const finish = save => {
      alive = false; cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop());
      el.remove();
      if (!save) return onDone(null);
      Object.values(evById).forEach(e => { if (e.back === null && false) e.back = null; });
      const s = summarize(items, lesson); s.weak = weak;
      s.rid = Replay.save(rec.done({ title: `${lesson.name} · ${s.hits}/${s.total}`, unit: 'hits' }));
      onDone(s);
    };

    const draw = lm => {
      const W = cv.width, H = cv.height; ctx.clearRect(0, 0, W, H);
      if (!lm) return;
      const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2;
      const P = i => [lm[i].x * vw * k + ox, lm[i].y * vh * k + oy];
      ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#b6f23a'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#b6f23a'; ctx.shadowBlur = 12;
      Reps.LINES.forEach(([a, b]) => { if ((lm[a].visibility ?? 1) < .4 || (lm[b].visibility ?? 1) < .4) return; const A = P(a), B = P(b); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); });
      [11, 12, 13, 14, 15, 16].forEach(i => { if ((lm[i].visibility ?? 1) < .4) return; const p = P(i); ctx.beginPath(); ctx.arc(p[0], p[1], i > 14 ? 9 : 6, 0, 7); ctx.fill(); });
    };

    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      if (video.readyState < 2 || video.currentTime === lastTs) return;
      lastTs = video.currentTime;
      const now = performance.now(), asp = video.videoWidth / video.videoHeight;
      cv.width = el.clientWidth; cv.height = el.clientHeight;
      let r; try { r = pose.detectForVideo(video, now); } catch (e) { return; }
      const lm = r?.landmarks?.[0], P = Punch.points(r, asp), vis = Punch.visible(P, phase === 'play' ? .3 : .5);
      draw(lm); placeBall(lm);
      if (phase === 'check') {
        if (vis.ok) { if (!okSince) okSince = now; msg('Segura…'); if (now - okSince > 800) { phase = 'count'; countAt = now + 3000; $('[data-skip]').hidden = true; slam('PRONTO', '#38d6bb'); Cali.Sfx.pass(); } }
        else { okSince = 0; msg(vis.hint || 'Fique de frente, com os dois braços no quadro'); if (now - checkT > 6000) $('[data-skip]').hidden = false; }
        return;
      }
      if (phase === 'count') {
        const k = Math.ceil((countAt - now) / 1000) - 1;
        if (k !== lastCd) { lastCd = k; const c = $('.cam-cd'); c.textContent = k > 0 ? k : 'VAI!'; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); k > 0 ? Cali.Sfx.tick() : Cali.Sfx.go(); }
        msg('');
        if (now >= countAt) { phase = 'play'; det.reset(); nextAt = now; }
        return;
      }
      if (phase === 'play' || phase === 'end') {
        rec.add(lm, now, asp);
        det.updatePoints(P, now).forEach(e => onEvent(e, now));
        if (phase === 'end') { if (now >= endAt) finish(true); return; }
        if (step && !step.done) {
          if (!vis.ok) { step.start += now - (step.seen || now); } // sem ver o corpo, o tempo do pedido para
          step.seen = now;
          const left = clamp(1 - (now - step.start) / lesson.win);
          $('.lt-time i').style.transform = `scaleX(${left})`;
          if (step.wrong && now >= step.wrong.until) closeStep(false, now, step.wrong.why);
          else if (now - step.start > lesson.win) closeStep(false, now, step.k ? 'Faltou golpe' : 'Muito devagar');
        } else if (nextAt && now >= nextAt) { nextAt = 0; startStep(now); }
        msg(!vis.ok && phase === 'play' ? vis.hint : '');
      }
    };
    $('[data-skip]').onclick = () => { if (phase === 'check') { phase = 'count'; countAt = performance.now() + 3000; $('[data-skip]').hidden = true; } };
    $('[data-x]').onclick = () => finish(false);
    $('[data-snd]').onclick = e => { const m = localStorage.getItem('cali_mute') === '1'; try { localStorage.setItem('cali_mute', m ? '0' : '1'); } catch (x) {} e.currentTarget.textContent = m ? '🔊' : '🔇'; };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        video.srcObject = stream; await video.play();
        msg('Carregando detector (só na 1ª vez, precisa de internet)…');
        pose = await Cali.load();
        if (!alive) return;
        phase = 'check'; checkT = performance.now(); msg('Fique de frente, com os dois braços no quadro'); loop();
      } catch (e) {
        const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        msg(denied ? 'Permita a câmera para treinar' : !pose ? 'Não consegui carregar o detector. Conecte à internet' : 'Algo deu errado');
      }
    })();
  };

  /* ---------- telas ---------- */
  const init = ({ state, save, toast, sheet, header, iso, render, replay }) => {
    const data = () => { const S = state(); S.lutas = S.lutas || {}; const L = S.lutas; L.stance = L.stance || 'destro'; L.sens = L.sens || 'normal'; L.prog = L.prog || {}; L.log = L.log || []; L.day = L.day || {}; return L; };
    const open = i => i === 0 || (data().prog[LESSONS[i - 1].id]?.stars || 0) >= 1 || LESSONS.slice(i).some(l => data().prog[l.id]?.stars);
    const today = () => data().log.filter(x => x.date === iso());
    const daily = () => { // aula do dia: a primeira que ainda não passou; com todas passadas, a de menos estrelas
      const L = data(), nx = LESSONS.findIndex(l => !(L.prog[l.id]?.stars)); if (nx >= 0) return { i: nx, review: false };
      let b = 0; LESSONS.forEach((l, i) => { if ((L.prog[l.id]?.stars || 0) < (L.prog[LESSONS[b].id]?.stars || 0)) b = i; }); return { i: b, review: true };
    };
    const daysTrained = () => new Set(data().log.map(x => x.date)).size;

    const bars = t => [['Velocidade', t.speed], ['Braço', t.form], ['Guarda', t.guard], ['Volta', t.back]].map(([n, v]) => `<div class="lt-bar"><span>${n}</span><i style="--p:${v}%"></i><b>${v}</b></div>`).join('');
    const aiBox = (s, ai) => {
      if (ai) return `<p class="eyebrow">${hasAI() ? 'IA · ' : ''}${ai.v === 'bom' ? 'TREINO BOM' : ai.v === 'regular' ? 'TREINO REGULAR' : 'TREINO FRACO'}</p>${ai.text ? `<p>${esc(ai.text)}</p>` : ''}${ai.tips?.length ? `<ul>${ai.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
      return `<p class="eyebrow">${verdict(s.score).toUpperCase()}</p><ul>${localTips(s).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
    };
    /* resultado de uma aula (também usado ao abrir uma do histórico) */
    const result = (s, fresh) => {
      const l = LESSONS.find(x => x.id === s.lesson), i = LESSONS.findIndex(x => x.id === s.lesson), nxt = LESSONS[i + 1], pass = s.score >= PASS;
      sheet(`<p class="eyebrow">AULA ${i + 1}</p><h2>${esc(s.name)}</h2>
        <div class="lt-score"><strong>${s.score}</strong><div><b>${verdict(s.score)}</b><span class="lt-stars">${starTxt(s.stars)}</span><small>${s.hits} de ${s.total} golpes certos</small></div></div>
        <div class="lt-bars">${bars(s.tech)}</div>
        <div class="lt-ai" id="ai-box">${s.ai ? aiBox(s, s.ai) : fresh && hasAI() ? '<p class="muted">A IA está avaliando o treino…</p>' : aiBox(s, null)}</div>
        ${pass && nxt && fresh ? `<p class="muted">Aula ${i + 2} liberada.</p>` : !pass && fresh ? `<p class="muted">Precisa de ${PASS} para passar.</p>` : ''}
        <div class="lt-acts">${s.rid && Replay.has(s.rid) ? `<button class="btn ghost" data-act="replayOpen" data-v="${s.rid}">Rever</button>` : ''}<button class="btn ghost" data-act="lutasGo" data-v="${l.id}">Repetir</button>${pass && nxt && open(i + 1) ? `<button class="btn primary" data-act="lutasGo" data-v="${nxt.id}">Próxima aula</button>` : ''}</div>`);
    };

    const finished = async s => {
      const L = data(), d = iso(), p = L.prog[s.lesson] = L.prog[s.lesson] || { best: 0, stars: 0, tries: 0, days: {} };
      p.tries++; p.best = Math.max(p.best, s.score); p.stars = Math.max(p.stars, s.stars); p.days[d] = 1;
      const entry = { id: s.rid || `s${Date.now().toString(36)}`, date: d, at: Date.now(), lesson: s.lesson, name: s.name, score: s.score, stars: s.stars, hits: s.hits, total: s.total, tech: s.tech, per: s.per, rid: s.rid, ai: null };
      L.log = [entry, ...L.log].slice(0, 40); save(); render();
      result(entry, true);
      if (hasAI()) {
        try {
          const ai = await review(entry, today().filter(x => x !== entry), daysTrained());
          entry.ai = ai; L.day[d] = { v: ai.v, text: ai.text, tips: ai.tips }; save();
          const box = document.getElementById('ai-box'); if (box && box.isConnected) box.innerHTML = aiBox(entry, ai);
          render();
        } catch (e) {
          const box = document.getElementById('ai-box'); if (box && box.isConnected) box.innerHTML = `${aiBox(entry, null)}<p class="muted">A IA não respondeu agora.</p>`;
        }
      }
    };
    const go = id => {
      const l = LESSONS.find(x => x.id === id), i = LESSONS.indexOf(l);
      if (!l || !open(i)) return toast('Passe na aula anterior primeiro');
      const L = data(); document.getElementById('sheet').hidden = true;
      drill(l, { stance: L.stance, sens: L.sens }, s => { if (!s) return render(); finished(s); });
    };

    const view = () => {
      const L = data(), d = daily(), dl = LESSONS[d.i], todays = today(), dr = L.day[iso()], best = todays.reduce((a, x) => Math.max(a, x.score), 0);
      const chips = (list, cur, act) => `<div class="chips">${list.map(([v, n]) => `<button class="chip ${v === cur ? 'on' : ''}" data-act="${act}" data-v="${v}">${n}</button>`).join('')}</div>`;
      return header('Lutas', 'A câmera confere seus golpes') +
        `<section class="card hero lt-hero"><p class="eyebrow">${d.review ? 'REVISÃO DO DIA' : 'AULA DO DIA'}</p><h2>${esc(dl.name)}</h2><p class="muted">${esc(dl.sub)}</p><span class="lt-stars">${starTxt(L.prog[dl.id]?.stars || 0)}</span>
          <button class="btn primary block" data-act="lutasGo" data-v="${dl.id}">${icon('bolt')} Começar</button><small class="muted">De frente para a câmera, a uns 2 metros, com os dois braços no quadro.</small></section>
        ${todays.length ? `<section class="card"><div class="row between"><h3>Hoje</h3><b>${todays.length} ${todays.length > 1 ? 'aulas' : 'aula'} · melhor ${best}</b></div>${dr ? `<div class="lt-ai">${aiBox({ score: best, tech: todays[0].tech, hits: 1, total: 1 }, dr)}</div>` : ''}</section>` : ''}
        <section class="card"><h3>Trilha</h3><div class="lt-path">${LESSONS.map((l, i) => { const p = L.prog[l.id], ok = open(i); return `<button class="lt-les ${ok ? '' : 'lock'} ${i === d.i ? 'now' : ''}" data-act="lutasGo" data-v="${l.id}" ${ok ? '' : 'aria-disabled="true"'}><span class="n">${ok ? i + 1 : icon('lock')}</span><span class="t"><b>${esc(l.name)}</b><small>${esc(l.sub)}</small></span><span class="lt-stars">${ok ? starTxt(p?.stars || 0) : ''}</span></button>`; }).join('')}</div></section>
        <section class="card form"><h3>Ajustes</h3><small class="muted">Guarda (mão da frente)</small>${chips([['destro', 'Destro (esquerda na frente)'], ['canhoto', 'Canhoto (direita na frente)']], L.stance, 'lutasStance')}<small class="muted">Detecção</small>${chips([['facil', 'Fácil'], ['normal', 'Normal'], ['rigorosa', 'Rigorosa']], L.sens, 'lutasSens')}</section>
        <section class="card"><h3>Últimas aulas</h3>${L.log.slice(0, 8).map((x, i) => `<div class="row between lt-row"><button class="row between walk-row" data-act="lutasOpen" data-v="${i}"><span>${x.date.slice(8)}/${x.date.slice(5, 7)}</span><b>${esc(x.name)}</b><b>${x.score}</b></button>${x.rid && Replay.has(x.rid) ? `<button class="btn ghost small" data-act="replayOpen" data-v="${x.rid}" aria-label="Rever">▶</button>` : ''}</div>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
    };
    const acts = {
      lutasGo: go,
      lutasStance: v => { data().stance = v === 'canhoto' ? 'canhoto' : 'destro'; save(); render(); },
      lutasSens: v => { data().sens = Punch.SENS[v] ? v : 'normal'; save(); render(); },
      lutasOpen: i => { const x = data().log[+i]; if (x) result(x, false); },
    };
    return { view, acts, LESSONS };
  };

  return { init, LESSONS, summarize, localTips, stars, PASS };
})();
