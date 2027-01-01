/* VitaHub Academia: rotina por dia da semana e guia de aparelhos. Dados só no aparelho. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  ICONS.dumbbell = ICONS.dumbbell || 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12';

  let S = { week: {}, log: {} };
  const social = () => { Object.defineProperties(S, { me: { get: () => Social.id(), enumerable: false, configurable: true }, nick: { get: () => Social.nick(), set: v => Social.setNick(v), enumerable: false, configurable: true }, friends: { get: () => Social.friends(), set: v => Social.setFriends(v), enumerable: false, configurable: true } }); };
  try { S = { ...S, ...JSON.parse(localStorage.getItem('academia') || '{}') }; } catch { /* começa vazio */ }
  social();
  delete S.walks; delete S.walking; delete S.walkGoal; // o Caminhar saiu do app
  const save = () => { try { localStorage.setItem('academia', JSON.stringify(S)); } catch { toast('Não foi possível salvar'); } };

  let tab = 'hoje', day = new Date().getDay(), group = 'Todos', toastT, restT, shown;
  const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 2400); };
  const plan = d => S.week[d] || { name: '', items: [] };
  const edit = d => (S.week[d] = S.week[d] || { name: '', items: [] });
  const info = it => EX.find(e => e.id === it.ex);
  const label = it => info(it)?.name || it.name || 'Exercício';
  const thumb = it => it.guia >= 0 ? `<span class="stat-ico">${icon('dumbbell')}</span>` : it.cali ? (CLIB.find(e => e.id === it.cali)?.photo ? `<img src="img/c-${it.cali}-0.jpg" alt="" loading="lazy">` : `<span class="stat-ico">${icon('dumbbell')}</span>`) : info(it) ? `<img src="img/${info(it).id}-0.jpg" alt="" loading="lazy">` : `<span class="stat-ico">${icon('dumbbell')}</span>`;
  const header = (title, sub) => `<header class="top"><div><p class="muted">${sub}</p><h1>${title}</h1></div><a class="brand" href="../index.html">‹ VITAHUB</a></header>`;
  const lastLoad = (key, before) => Object.keys(S.log).filter(d => d < before && S.log[d][key]?.load).sort().reverse().map(d => S.log[d][key].load)[0];

  const todayView = () => {
    const now = new Date(), d = now.getDay(), p = plan(d), date = iso(now), log = S.log[date] || {};
    const sub = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    if (!p.items.length) {
      return header(p.name ? esc(p.name) : 'Sem treino hoje', sub) + `<section class="card empty">${icon('dumbbell')}<h3>${DAYS[d]} está livre</h3><p>Descanse, ou monte o treino deste dia em poucos toques.</p><button class="btn primary block" data-act="build" data-v="${d}">${icon('plus')} Montar treino</button></section>`;
    }
    const done = p.items.filter(it => log[it.key]?.done).length;
    return header(esc(p.name || `Treino de ${DAYS[d].toLowerCase()}`), sub) +
      `<section class="card"><div class="row between"><h3>${done === p.items.length ? 'Treino concluído' : 'Progresso'}</h3><span class="muted">${done} de ${p.items.length}</span></div><div class="bar"><i style="width:${done / p.items.length * 100}%"></i></div></section>` +
      p.items.map(it => {
        const l = log[it.key] || {}, prev = lastLoad(it.key, date);
        return `<article class="card ex ${l.done ? 'done' : ''}"><button class="ex-head" data-act="${it.guia >= 0 ? 'teenEx' : it.cali ? 'learn' : 'info'}" data-v="${esc(it.guia >= 0 ? it.guia : it.cali || it.ex || '')}">${thumb(it)}<span><b>${esc(label(it))}</b><small>${it.guia >= 0 ? 'No seu ritmo, sem pressa' : `${esc(it.sets)} séries de ${esc(it.reps)}`}${prev ? ` · última: ${esc(prev)} kg` : ''}</small></span></button>
        <div class="${it.guia >= 0 ? '' : 'two'}">${it.guia >= 0 ? '' : `<label>Carga (kg)<input type="number" inputmode="decimal" min="0" max="999" data-load="${it.key}" value="${esc(l.load || '')}"></label>`}<button class="btn ${l.done ? 'primary' : 'ghost'} ${it.guia >= 0 ? 'block' : ''}" data-act="done" data-v="${it.key}">${icon('check')} ${l.done ? 'Feito' : 'Marcar'}</button></div></article>`;
      }).join('') + `<button class="btn ${done === p.items.length ? 'ghost' : 'primary'} block" data-act="doneAll" data-v="${done === p.items.length ? 0 : 1}">${icon('check')} ${done === p.items.length ? 'Desmarcar treino' : 'Marcar treino como feito'}</button><button class="btn ghost block" data-act="rest">${icon('clock')} Descanso de 60 s</button>`;
  };

  const routineView = () => {
    const p = plan(day);
    return header('Minha rotina', 'Escolha o dia') +
      `<div class="chips">${DAYS.map((n, i) => `<button class="${i === day ? 'on' : ''}" data-act="day" data-v="${i}">${n.slice(0, 3)}${plan(i).items.length ? ' •' : ''}</button>`).join('')}</div>
      <section class="card form"><label>Nome do treino de ${DAYS[day].toLowerCase()}<input id="dayname" maxlength="40" placeholder="Ex.: Peito e tríceps" value="${esc(p.name)}"></label></section>
      ${p.items.map(it => `<article class="card ex"><div class="row">${thumb(it)}<span class="grow"><b>${esc(label(it))}</b><small>${it.guia >= 0 ? 'No seu ritmo' : `${esc(it.sets)} × ${esc(it.reps)}`}</small></span><button class="icon-btn" aria-label="Remover" data-act="remove" data-v="${it.key}">${icon('trash')}</button></div></article>`).join('')}
      <button class="btn primary block" data-act="add">${icon('plus')} Adicionar exercício</button>${fitCard()}`;
  };

  const groups = () => ['Todos', ...new Set(EX.map(e => e.group))];
  const gearView = () => header('Aparelhos', 'Toque para entender cada um') +
    `<button class="scan-hero" data-act="scan"><span class="sh-ico"><i></i></span><span><b>Escanear máquina</b><small>Tire uma foto e descubra qual é</small></span></button>
    <div class="chips">${groups().map(g => `<button class="${g === group ? 'on' : ''}" data-act="group" data-v="${g}">${g}</button>`).join('')}</div>
    <div class="catalog">${EX.filter(e => group === 'Todos' || e.group === group).map(e => `<button data-act="info" data-v="${e.id}"><img src="img/${e.id}-0.jpg" alt="" loading="lazy"><b>${e.name}</b><small>${e.gear}</small></button>`).join('')}</div>`;

  const sheet = html => { const s = $('#sheet'); s.innerHTML = `<div class="panel">${html}<button class="btn ghost block" data-act="close">Fechar</button></div>`; s.hidden = false; };
  const close = () => { scanRun++; $('#sheet').querySelectorAll('iframe').forEach(f => f.remove()); $('#sheet').hidden = true; if (tab === 'calistenia' && !$('#cam')) render(); };
  document.addEventListener('click', e => { if (e.target.closest?.('#sheet [data-act=close]')) { rClose(); if (typeof hosting !== 'undefined' && hosting) { hosting = null; stopPeer(); } } });
  const showInfo = id => {
    const e = EX.find(x => x.id === id);
    if (!e) return;
    sheet(`<p class="muted">${e.group} · ${e.gear}</p><h2>${e.name}</h2>${demo('img/' + e.id, e.name)}
    <div class="info"><h3>Para que serve</h3><p>${e.why}</p><h3>Músculos</h3><p>${e.muscles}</p><h3>Como fazer</h3><p>${e.how}</p><h3>Erro comum</h3><p>${e.mistake}</p><p><small>Comece leve e peça orientação a um professor. Se sentir dor, pare.</small></p></div>`);
  };
  // outros nomes que as pessoas usam na academia
  const ALIAS = { 'supino': 'supino livre barra', 'supino-inc': 'supino inclinado livre', 'chest-press': 'chest press supino maquina', 'voador': 'peck deck pec fly crucifixo maquina', 'crossover': 'cross over polia crucifixo', 'puxada': 'pulley pulldown puxador frente', 'remada-baixa': 'remada sentada triangulo', 'barra-fixa': 'pull up', 'desenvolvimento': 'ombro press militar', 'elevacao-lateral': 'lateral ombro', 'voador-inverso': 'crucifixo inverso peck deck', 'triceps-polia': 'triceps pulley corda pushdown', 'paralelas': 'mergulho dips triceps', 'rosca-barra': 'biceps barra', 'rosca-halter': 'biceps alternada', 'rosca-martelo': 'biceps hammer', 'scott': 'biceps banco scott', 'agachamento': 'squat', 'leg-press': 'leg 45', 'extensora': 'cadeira extensora quadriceps', 'flexora-deitado': 'flexora deitada posterior', 'flexora-sentado': 'flexora sentada posterior', 'abdutora': 'abducao gluteo', 'adutora': 'aducao', 'hip-thrust': 'gluteo quadril', 'panturrilha': 'gemeos', 'abdominal': 'abs crunch', 'prancha': 'plank abdomen', 'lombar': 'hiperextensao extensao', 'esteira': 'corrida caminhada', 'bicicleta': 'bike', 'eliptico': 'transport' };
  const norm = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  // cada palavra digitada precisa ser o começo de uma palavra do nome ou apelido
  const search = text => {
    const q = norm(text).split(/\s+/).filter(Boolean);
    if (!q.length) return [];
    const hits = EX.filter(e => { const words = norm(`${e.name} ${ALIAS[e.id] || ''}`).split(/[\s-]+/); return q.every(p => words.some(w => w.startsWith(p))); });
    return hits.sort((a, b) => norm(b.name).startsWith(q[0]) - norm(a.name).startsWith(q[0])).slice(0, 5);
  };
  let picked = '';
  const suggest = () => {
    const text = $('#q').value, exact = EX.find(e => norm(e.name) === norm(text));
    picked = exact ? exact.id : '';
    const list = exact ? [exact] : search(text);
    $('#sugs').innerHTML = list.map(e => `<button class="${e.id === picked ? 'on' : ''}" data-act="pick" data-v="${e.id}"><img src="img/${e.id}-0.jpg" alt=""><span><b>${e.name}</b><small>${e.gear}</small></span>${e.id === picked ? icon('check') : ''}</button>`).join('') ||
      (text.trim() ? '<p class="muted">Sem foto para esse nome. Ele será salvo como você escreveu.</p>' : '');
  };
  const addSheet = () => {
    picked = '';
    sheet(`<h2>Adicionar em ${DAYS[day].toLowerCase()}</h2>
    <label>Nome do exercício<input id="q" maxlength="40" autocomplete="off" placeholder="Ex.: supino, pulley, leg"></label>
    <div id="sugs" class="sugs" aria-live="polite"></div>
    <div class="two"><label>Séries<input id="sets" type="number" min="1" max="20" value="3"></label><label>Repetições ou tempo<input id="reps" maxlength="12" value="10"></label></div>
    <button class="btn primary block" data-act="confirm">Adicionar</button>`);
  };

  /* ---------- demonstração: ver antes de fazer ---------- */
  const demo = (src, alt) => `<div class="demo" role="img" aria-label="${alt}: início e fim do movimento"><img src="${src}-0.jpg" alt=""><img src="${src}-1.jpg" alt=""><span>Movimento</span></div>`;
  const videoBox = e => e.video
    ? `<button class="yt" data-act="video" data-v="${e.video}"><i>▶</i><span><b>Ver vídeo aula</b><small>YouTube · precisa de internet</small></span></button>`
    : `<a class="yt" href="https://www.youtube.com/results?search_query=${encodeURIComponent('como fazer ' + e.name + ' calistenia')}" target="_blank" rel="noopener noreferrer"><i>▶</i><span><b>Procurar vídeo aula</b><small>Abre a busca no YouTube</small></span></a>`;
  const learn = id => {
    const e = CLIB.find(x => x.id === id);
    if (!e) return;
    sheet(`<p class="muted">${e.group} · ${e.level}</p><h2>${e.name}</h2>${e.photo ? demo('img/c-' + e.id, e.name) : ''}${videoBox(e)}
    <div class="info"><h3>Como fazer</h3><p>${e.how}</p><h3>Músculos</h3><p>${e.muscles}</p><h3>Erro comum</h3><p>${e.mistake}</p></div>
    ${e.cam ? `<button class="btn primary block" data-act="caliStart" data-v="${e.cam}">Começar com a câmera</button>` : `<button class="btn primary block" data-act="freeSet" data-v="${e.id}">Anotar uma série</button>`}`);
  };
  let cgroup = 'Todos';
  const libCard = () => `<h3 class="sec">Aprender os exercícios</h3>
    <div class="chips">${['Todos', ...new Set(CLIB.map(e => e.group))].map(g => `<button class="${g === cgroup ? 'on' : ''}" data-act="cgroup" data-v="${g}">${g}</button>`).join('')}</div>
    <div class="catalog lib">${CLIB.filter(e => cgroup === 'Todos' || e.group === cgroup).map(e => `<button data-act="learn" data-v="${e.id}">${e.photo ? `<img src="img/c-${e.id}-0.jpg" alt="" loading="lazy">` : '<span class="noimg">▶</span>'}<em>${e.level}</em><b>${e.name}</b><small>${e.cam ? 'A câmera conta' : e.group}</small></button>`).join('')}</div>`;
  const freeCard = () => (S.free || []).length ? `<section class="card"><h3>Séries anotadas</h3>${S.free.slice(0, 8).map(x => `<div class="row between lt-row"><span>${x.date.slice(8)}/${x.date.slice(5, 7)}</span><b>${esc(CLIB.find(e => e.id === x.id)?.name || x.id)}</b><b>${x.n}</b></div>`).join('')}</section>` : '';

  /* ---------- scanner de máquina ---------- */
  let scanRun = 0;
  const shrink = file => new Promise((ok, no) => {
    const img = new Image(), rd = new FileReader(); // data: porque a política da página não aceita blob: em imagens
    img.onload = () => {
      const k = Math.min(1, 768 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .75));
    };
    img.onerror = rd.onerror = () => { no(new Error('Não consegui abrir essa foto.')); };
    rd.onload = () => { img.src = rd.result; };
    rd.readAsDataURL(file);
  });
  const scanMachine = async file => {
    let photo = '';
    const my = ++scanRun;
    const view = body => sheet(`<p class="muted">Scanner de máquina</p>${photo ? `<div class="scanbox ${body ? '' : 'busy'}"><img src="${photo}" alt="Sua foto"><i></i></div>` : ''}${body || '<h2>Analisando…</h2>'}`);
    try {
      photo = await shrink(file);
      if (my !== scanRun) return;
      view('');
      const prompt = `Identifique o aparelho de academia na foto. Lista (id=nome): ${EX.map(e => `${e.id}=${e.name} (${e.gear})`).join('; ')}. Responda só com JSON: {"found":boolean,"id":string,"name":string,"use":string,"others":string[]}. "id" é o da lista que melhor combina com o aparelho, ou "" se nenhum combinar. "others" são até 3 ids da lista feitos no mesmo aparelho. "name" e "use" (como usar, em até duas frases) em português. "found" é false se não houver aparelho ou equipamento de treino.`;
      const r = await fetch(PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(40000), body: JSON.stringify({ prompt, image: photo.split(',')[1] }) });
      if (!r.ok) throw new Error(r.status === 429 ? 'Muitas leituras seguidas. Espere um minuto.' : 'A IA não respondeu. Tente de novo.');
      const text = (await r.json()).candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      const a = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
      if (my !== scanRun) return;
      if (!a.found) return view('<h2>Não achei uma máquina</h2><p class="muted">Fotografe o aparelho inteiro, de lado e com boa luz.</p>' + scanBtn('Tentar de novo'));
      const main = EX.find(e => e.id === a.id);
      const rel = [...new Set([a.id, ...(Array.isArray(a.others) ? a.others : [])])].map(i => EX.find(e => e.id === i)).filter(Boolean).slice(0, 4);
      view(`<h2>${esc(a.name || main?.name || 'Aparelho')}</h2><p>${esc(a.use || main?.how || '')}</p>
        ${rel.length ? `<div class="sugs">${rel.map(e => `<button data-act="info" data-v="${e.id}"><img src="img/${e.id}-0.jpg" alt=""><span><b>${e.name}</b><small>Ver como fazer</small></span></button>`).join('')}</div>` : ''}
        <p class="note">A identificação pode errar. Confira com um professor.</p>` + scanBtn('Escanear outra'));
    } catch (e) {
      if (my !== scanRun) return;
      view(`<h2>Não deu certo</h2><p class="muted">${esc(navigator.onLine ? (e.message.endsWith('.') ? e.message : 'A IA não respondeu. Tente de novo.') : 'O scanner precisa de internet.')}</p>` + scanBtn('Tentar de novo'));
    }
  };
  const scanBtn = t => `<button class="btn primary block" data-act="scan">${t}</button>`;
  const pickPhoto = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
    i.onchange = () => i.files[0] && scanMachine(i.files[0]); i.click();
  };

  /* ---------- treino sob medida ---------- */
  /* ---------- 12 a 17 anos: guia de movimentos; a pessoa escolhe, o app não prescreve por idade, peso ou altura ---------- */
  const isTeen = () => S.fit?.age >= 12 && S.fit.age < 18;
  const SESSIONS = [
    ['A', 'Estou aprendendo', 'Familiarização', ['Marcha no lugar', 'Agachamento até um banco', 'Flexão na parede', 'Bird-dog', 'Dead bug']],
    ['B', 'Já faço com controle', 'Prática em desenvolvimento', ['Marcha no lugar', 'Agachamento livre controlado', 'Flexão inclinada', 'Ponte de glúteos', 'Equilíbrio em um pé com apoio']],
    ['C', 'Um profissional já me orientou', 'Experiência supervisionada', ['Marcha no lugar', 'Agachamento livre controlado', 'Flexão inclinada', 'Remada com elástico leve', 'Ponte de glúteos', 'Equilíbrio em um pé com apoio']],
  ];
  const RULES = ['Comece com alguns minutos de movimento leve.', 'Respire normalmente e não vá até a falha.', 'Dor, tontura, falta de ar estranha ou mal-estar: pare e avise um responsável.', 'Sem teste de máximo, carga pesada ou competição.', 'Elástico, degrau e banco: só com um adulto olhando.'];
  const guide = () => sheet(`<p class="muted">12 a 17 anos</p><h2>Guia de treino</h2><div class="info">${RULES.map(r => `<p>• ${r}</p>`).join('')}</div>
    <h3 class="sec">Escolha pela sua experiência</h3>${SESSIONS.map(([k, n, sub, list]) => `<button class="yt" data-act="teenUse" data-v="${k}"><i>${k}</i><span><b>${n}</b><small>${sub} · ${list.length} movimentos</small></span></button>`).join('')}
    <h3 class="sec">Movimentos</h3>${GUIA.map((e, i) => `<button class="yt" data-act="teenEx" data-v="${i}"><i>▶</i><span><b>${e.name}</b><small>${e.goal}</small></span></button>`).join('')}`);
  const teenEx = i => {
    const e = GUIA[+i];
    if (!e) return;
    sheet(`<h2>${e.name}</h2>${e.photo ? demo('img/' + e.photo, e.name) : ''}<div class="info">${[['Objetivo', e.goal], ['Posição inicial', e.setup], ['Como fazer', e.how], ['Atenção', e.cues], ['Mais simples', e.easier], ['Desafio, só com controle', e.harder], ['Segurança', e.safety]].map(([h, v]) => `<h3>${h}</h3><p>${v}</p>`).join('')}</div><button class="btn primary block" data-act="teenGuide">Voltar ao guia</button>`);
  };
  const teenUse = k => {
    const s = SESSIONS.find(x => x[0] === k);
    if (k === 'C' && !confirm('Um professor de educação física já viu você fazer os movimentos básicos?')) return;
    const p = plan(day);
    if (p.items.length && !confirm(`Substituir o treino de ${DAYS[day].toLowerCase()}?`)) return;
    S.week[day] = { name: `Sessão ${k}`, items: s[3].map((name, n) => ({ key: `g${Date.now().toString(36)}${n}`, guia: GUIA.findIndex(e => e.name === name), ex: '', name, sets: 1, reps: 'no seu ritmo' })) };
    save(); close(); tab = 'rotina'; render(); toast(`Salvo em ${DAYS[day].toLowerCase()}`);
  };
  const fitCard = () => `<section class="card"><h3>Treino e dieta sob medida</h3><p class="muted">18 anos ou mais: informe seus dados. De 12 a 17: use o guia.</p><button class="btn ghost block" data-act="teenGuide">Guia de 12 a 17 anos</button>${S.diet ? '<button class="btn ghost block" data-act="dietOpen">Ver minha dieta</button>' : ''}<button class="btn primary block" data-act="fitOpen">${Plan.valid(S.fit) ? 'Refazer meu plano' : 'Criar meu plano'}</button></section>`;
  const fitOpen = () => {
    const f = S.fit || {}, num = (id, label, v, extra) => `<label>${label}<input id="${id}" class="fi" type="number" inputmode="decimal" ${extra} value="${v || ''}"></label>`;
    const pick = (id, label, opts, v) => `<label>${label}<select id="${id}" class="fi">${opts.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
    sheet(`<h2>Seu plano</h2>${num('fage', 'Idade (mínimo 12)', f.age, 'min="12" max="90"')}
      <p class="note">De 12 a 17 anos, preencha só a idade: você vai para o guia.</p><div class="two">${num('fweight', 'Peso (kg)', f.weight, 'step="0.1"')}${num('fheight', 'Altura (cm)', f.height, '')}</div>
      ${pick('fsex', 'Sexo (para a conta)', [['m', 'Masculino'], ['f', 'Feminino']], f.sex || 'm')}
      ${pick('fgoal', 'Objetivo', [['massa', 'Ganhar massa'], ['manter', 'Manter o peso']], f.goal || 'massa')}
      <label>Alergias ou restrições na comida<input id="fdiet" class="fi" maxlength="120" placeholder="Ex.: sem lactose" value="${esc(f.diet || '')}"></label>
      ${pick('fplace', 'Onde vai treinar', [['academia', 'Na academia'], ['casa', 'Em casa (calistenia)']], f.place || 'academia')}
      ${pick('flevel', 'Experiência', [['novo', 'Estou começando'], ['inter', 'Já treino há alguns meses']], f.level || 'novo')}
      ${pick('fbar', 'Em casa: tem barra para se pendurar?', [['nao', 'Não'], ['sim', 'Sim']], f.bar ? 'sim' : 'nao')}
      ${pick('fpain', 'Tem dor, lesão ou problema de saúde?', [['nao', 'Não'], ['sim', 'Sim']], 'nao')}
      <p class="note">Esses dados são enviados à IA do Google.</p>
      <button class="btn primary block" data-act="fitMake">Montar treino e dieta</button>`);
  };
  const askAI = async prompt => {
    const r = await fetch(PROXY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(40000), body: JSON.stringify({ prompt }) });
    if (!r.ok) throw new Error(r.status);
    const text = (await r.json()).candidates?.[0]?.content?.parts?.map(x => x.text || '').join('') || '';
    return JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  };
  const askPlan = async p => {
    const base = Plan.gym(p) ? EX : CLIB, list = base.filter(e => Plan.allowed(p, e.id)).map(e => `${e.id}=${e.name}`).join('; ');
    const [sets, reps, secs] = Plan.limit(p), w = Plan.week(p);
    const prompt = `Você é um treinador. Monte a semana de treino ${Plan.gym(p) ? 'de musculação na academia' : 'de calistenia'} com foco em desenvolvimento e segurança. Pessoa: ${p.age} anos, ${p.weight} kg, ${p.height} cm, ${p.level === 'inter' ? 'treina há alguns meses' : 'iniciante'}, objetivo ${p.goal === 'manter' ? 'manter o peso' : 'ganhar massa'}. Dias de treino, nesta ordem: ${w.names.join(' | ')}. Comece cada dia pelos exercícios compostos, equilibre empurrar e puxar e não repita o mesmo grupo forte em dias seguidos. Use só estes exercícios (id=nome): ${list}. No máximo ${sets} séries, ${reps} repetições (ou ${secs} segundos nos isométricos; em cardio, reps são minutos). De 5 a 6 exercícios por dia. Responda só com JSON: {"days":[[{"id":string,"sets":number,"reps":number}]]} com exatamente ${w.train.length} dias.`;
    return Plan.check(p, (await askAI(prompt)).days, base.map(e => e.id));
  };
  /* ---------- dieta: números só para adultos; de 12 a 17, orientação de prato sem contar calorias ---------- */
  const PLATE = [['Café da manhã', 'Uma fruta, uma fonte de proteína e um pão, cuscuz ou aveia.'], ['Almoço', 'Arroz e feijão, uma proteína e bastante salada ou legumes.'], ['Lanche', 'Fruta com iogurte, ou um sanduíche caseiro.'], ['Jantar', 'Parecido com o almoço, no tamanho da sua fome.']];
  const makeDiet = async p => {
    if (Plan.teen(p)) return { teen: true, meals: p.diet ? [] : PLATE };
    const prof = { sex: p.sex, age: p.age, height: p.height, weight: p.weight, goal: p.goal, diet: p.diet };
    if (!Calc.valid(prof)) return null;
    const n = Calc.plan(prof, Calc.gym(S, new Date().getDay()));
    try { // a Saúde passa a usar a mesma meta
      const h = JSON.parse(localStorage.getItem('saude') || '{}');
      localStorage.setItem('saude', JSON.stringify({ ...h, profile: { ...h.profile, ...prof } }));
    } catch { /* segue sem salvar na Saúde */ }
    let meals = null;
    try {
      const a = await askAI(`Monte um cardápio brasileiro de um dia, simples e barato, para um adulto com meta de ${n.kcal} kcal e ${n.protein} g de proteína, objetivo ${p.goal === 'manter' ? 'manter o peso' : 'ganhar massa'}. Alergias ou restrições (respeite sempre): ${JSON.stringify(p.diet || 'nenhuma')}. Sem suplementos. Responda só com JSON: {"meals":[{"name":string,"food":string}]} com 4 ou 5 refeições, com as quantidades em medidas caseiras.`);
      if (Array.isArray(a.meals)) meals = a.meals.slice(0, 6).filter(m => m?.name && m?.food).map(m => [String(m.name).slice(0, 40), String(m.food).slice(0, 220)]);
    } catch { /* usa o modelo de prato */ }
    const ai = !!meals?.length;
    return { kcal: n.kcal, protein: n.protein, carbs: n.carbs, fat: n.fat, ai, meals: ai ? meals : p.diet ? [] : PLATE };
  };
  const dietOpen = () => {
    const d = S.diet;
    if (!d) return;
    sheet(`<h2>Minha dieta</h2>${d.kcal ? `<div class="mini3"><div><b>${d.kcal}</b><small>kcal por dia</small></div><div><b>${d.protein} g</b><small>proteína</small></div><div><b>${d.carbs} g</b><small>carbo</small></div></div>` : ''}
      ${d.meals.map(([n, f]) => `<div class="info"><h3>${esc(n)}</h3><p>${esc(f)}</p></div>`).join('') || '<p>Como você tem alergias ou restrições, monte o cardápio com um nutricionista.</p>'}
      <p class="note">${d.teen ? 'Na sua idade o corpo está crescendo: coma bem, sem cortar refeições nem contar calorias, e converse com um responsável e um nutricionista.' : `${d.ai ? 'Cardápio sugerido pela IA: confira os ingredientes se tiver alergia. ' : ''}São estimativas e não substituem um nutricionista.`}</p>`);
  };
  const fitMake = async () => {
    const v = id => +String($('#' + id).value).replace(',', '.');
    const p = { age: Math.floor(v('fage')), weight: v('fweight'), height: v('fheight'), level: $('#flevel').value, bar: $('#fbar').value === 'sim', place: $('#fplace').value, sex: $('#fsex').value, goal: $('#fgoal').value, diet: $('#fdiet').value.trim().slice(0, 120) };
    if (p.age && p.age < 12) return toast('O treino é a partir de 12 anos');
    if (p.age >= 12 && p.age < 18) { S.fit = { age: p.age }; S.diet = null; save(); render(); return guide(); } // peso e altura não são guardados
    if (!Plan.valid(p)) return toast('Confira idade, peso e altura');
    if ($('#fpain').value === 'sim') return toast('Fale com um médico antes e treine com um professor');
    const busy = [1, 2, 3, 4, 5, 6, 0].filter(d => plan(d).items.some(i => !i.auto));
    if (busy.length && !confirm(`Substituir o que você já montou em ${busy.map(d => DAYS[d].toLowerCase()).join(', ')}?`)) return;
    const my = ++scanRun;
    sheet('<h2>Montando seu treino e sua dieta…</h2>');
    let days = null;
    if (!Plan.teen(p)) { try { days = await askPlan(p); } catch { /* sem IA: usa o cálculo do aparelho */ } }
    if (my !== scanRun) return;
    const ai = !!days;
    days = days || Plan.make(p);
    S.fit = p;
    const w = Plan.week(p), stamp = Date.now().toString(36);
    [1, 2, 3, 4, 5, 6, 0].forEach(d => {
      const i = w.train.indexOf(d);
      S.week[d] = i < 0 ? { name: w.rest(d), items: [] } : { name: w.names[i], items: days[i].map((x, n) => ({ key: `c${stamp}${i}${n}`, ...(Plan.gym(p) ? { ex: x.id, name: '' } : { cali: x.id, ex: '', name: CLIB.find(e => e.id === x.id).name }), auto: true, sets: x.sets, reps: x.min ? `${x.reps} min` : x.time ? `${x.reps} s` : String(x.reps) })) };
    });
    const diet = await makeDiet(p);
    if (my !== scanRun) return;
    S.diet = diet;
    save(); close(); day = 1; tab = 'rotina'; render(); dietOpen();
    toast(ai ? 'Semana montada pela IA e salva' : 'Semana calculada e salva');
  };

  const acts = {
    info: showInfo,
    fitOpen,
    teenGuide: guide,
    teenEx,
    teenUse,
    fitMake,
    dietOpen,
    scan: pickPhoto,
    learn,
    cgroup: g => { cgroup = g; render(); },
    video: id => { const b = document.querySelector(`.yt[data-v="${id}"]`); if (b) b.outerHTML = `<iframe class="ytf" src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0" title="Vídeo aula" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">Não tocou? Abrir no YouTube</a>`; },
    freeSet: id => sheet(`<h2>${CLIB.find(e => e.id === id).name}</h2><label>Repetições ou segundos<input id="fs" class="fi" type="number" inputmode="numeric" min="1" max="999"></label><button class="btn primary block" data-act="freeSave" data-v="${id}">Salvar série</button>`),
    freeSave: id => { const n = Math.min(999, Math.round(+$('#fs').value || 0)); if (n < 1) return toast('Digite um número'); S.free = [{ id, n, date: iso() }, ...(S.free || [])].slice(0, 40); save(); close(); render(); toast('Série salva'); },
    close,
    day: v => { day = +v; render(); },
    group: v => { group = v; render(); },
    go: v => { tab = v; render(); },
    build: v => { day = +v; tab = 'rotina'; render(); },
    add: addSheet,
    pick: id => { $('#q').value = EX.find(e => e.id === id).name; suggest(); },
    confirm: () => {
      const ex = picked, name = $('#q').value.trim(), sets = Math.round(+$('#sets').value), reps = $('#reps').value.trim();
      if (!ex && !name) return toast('Escreva o nome do exercício');
      if (!(sets >= 1 && sets <= 20) || !reps) return toast('Confira séries e repetições');
      edit(day).items.push({ key: `e${Date.now().toString(36)}`, ex, name: ex ? '' : name, sets, reps });
      save(); close(); render();
    },
    remove: key => { const p = edit(day); p.items = p.items.filter(i => i.key !== key); save(); render(); },
    done: key => {
      const log = (S.log[iso()] = S.log[iso()] || {});
      log[key] = { ...log[key], done: !log[key]?.done };
      save(); render(); navigator.vibrate?.(25);
    },
    doneAll: v => {
      const log = (S.log[iso()] = S.log[iso()] || {});
      plan(new Date().getDay()).items.forEach(it => { log[it.key] = { ...log[it.key], done: v === '1' }; });
      save(); render(); navigator.vibrate?.(v === '1' ? [30, 40, 30] : 20); if (v === '1') toast('Treino feito. Bom trabalho!');
    },
    rest: () => {
      clearInterval(restT);
      $('.rest')?.remove();
      const total = 60, end = Date.now() + total * 1000, box = document.createElement('div');
      box.className = 'rest';
      box.innerHTML = `<div class="dial" role="timer"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="left" cx="60" cy="60" r="52" pathLength="100"/></svg><div><b></b><small>segundos</small></div></div><p>Descanso</p><button class="btn ghost block" data-act="stop">Parar</button>`;
      document.body.append(box);
      const tick = () => {
        const ms = Math.max(0, end - Date.now());
        if (!ms) { acts.stop(); toast('Descanso acabou'); navigator.vibrate?.([200, 100, 200]); return; }
        box.querySelector('b').textContent = Math.ceil(ms / 1000);
        box.querySelector('.left').style.strokeDashoffset = 100 - ms / (total * 10);
      };
      tick(); restT = setInterval(tick, 100);
    },
    stop: () => {
      clearInterval(restT);
      const box = $('.rest:not(.out)');
      if (!box) return;
      box.classList.add('out');
      setTimeout(() => box.remove(), 300);
    },
  };

    ICONS.cali = 'M12 3a2 2 0 100 4 2 2 0 000-4zM5 9h14M12 9v6M12 15l-4 6M12 15l4 6';
  const CEX = [['flexao', 'Flexão'], ['agachamento', 'Agachamento'], ['abdominal', 'Abdominal'], ['polichinelo', 'Polichinelo'], ['barra', 'Barra']];
  const CALL = [...CEX, ['prancha', 'Prancha']]; // a prancha é de tempo: treina sozinho, fora da batalha
  const tmr = (s, tenths) => { s = Math.max(0, s); const m = s / 60 | 0, r = s - m * 60; return `${m}:${tenths ? (r < 10 ? '0' : '') + r.toFixed(1).replace('.', ',') : String(r | 0).padStart(2, '0')}`; };
  const show = (id, n) => id === 'prancha' ? tmr(n) : n;
  const what = (id, n) => id === 'prancha' ? `${tmr(n)} de prancha` : `${n} ${Reps.EXS[id].name.toLowerCase()}`;
  /* ---------- amigos ---------- */
  const FC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const me = () => { if (!S.me) { S.me = Array.from({ length: 6 }, () => FC[Math.random() * FC.length | 0]).join(''); save(); } return S.me; };
  const meLink = () => `${location.origin}${location.pathname}?f=${me()}`;
  const pushProfile = () => { if (Room.on) Social.patch({ cali: Object.fromEntries(CALL.map(([id]) => [id, best(id)])) }); };
  const friendsCard = () => {
    const f = Object.entries(S.friends || {});
    return `<section class="card"><div class="row between"><h3>Amigos</h3><button class="btn ghost small" data-act="friendAdd">Adicionar</button></div>
      ${f.map(([id, n]) => `<div class="row between"><b>${esc(n)}</b><button class="btn ghost small" data-act="friendCall" data-v="${id}">Chamar</button></div>`).join('') || '<p class="muted">Adicione um amigo e chame direto para uma batalha.</p>'}</section>`;
  };
  let callTo = null;
  const syncSocial = async () => {
    if (!Room.on || document.hidden || !S.me) return;
    const fr = await Room.friends(S.me);
    if (fr) { const o = Object.fromEntries(Object.entries(fr).map(([k, v]) => [k, String(v.nick || 'Amigo').slice(0, 16)])); if (JSON.stringify(o) !== JSON.stringify(S.friends || {})) { S.friends = o; save(); if (tab === 'calistenia' && !$('#cam') && $('#sheet').hidden) render(); } }
    // os convites de batalha e pedidos de amizade chegam pelo aviso global (js/avisos.js), em qualquer tela
  };
  /* recorde fica guardado à parte: não some quando a lista de últimas séries enche */
  const notePR = (id, n) => { S.pr = S.pr || {}; if (n > (S.pr[id] || 0)) S.pr[id] = n; };
  (S.cali || []).forEach(x => notePR(x.id, x.reps));
  const best = id => Math.max(S.pr?.[id] || 0, ...(S.cali || []).filter(x => x.id === id).map(x => x.reps));
  let cmode = 'treino', bsel = { id: 'flexao', secs: 60 };
  const chips = (list, cur, act) => `<div class="chips">${list.map(([v, n]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-act="${act}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const SECS = [[30, '30s'], [60, '60s'], [90, '90s']];
  const caliView = () => {
    const l = S.cali || [], today = l.filter(x => x.date === iso()), d = S.duels || [], w = d.filter(x => x.mine > x.theirs).length;
    const seg = `<div class="seg"><button class="${cmode === 'treino' ? 'on' : ''}" data-act="caliMode" data-v="treino">Treinar</button><button class="${cmode === 'batalha' ? 'on' : ''}" data-act="caliMode" data-v="batalha">Batalha</button></div>`;
    if (cmode === 'batalha' && isTeen()) return header('Calistenia', '12 a 17 anos') + seg + '<section class="card"><h3>Batalhas desativadas</h3><p class="muted">Competição de repetições não é indicada para a sua idade.</p></section>';
    if (cmode === 'batalha') return header('Calistenia', 'Até 6 pessoas, ao vivo') + seg +
      `<section class="card form"><h3>Criar sala</h3>
        ${chips(CEX, bsel.id, 'bselEx')}${chips(SECS, bsel.secs, 'bselSecs')}
        <button class="btn primary block" data-act="battleNew">Criar sala de ${Reps.EXS[bsel.id].name.toLowerCase()}</button></section>
      <section class="card form"><h3>Entrar numa sala</h3><div class="join"><input id="bcode" maxlength="4" placeholder="CÓDIGO" autocapitalize="characters" autocomplete="off"><button class="btn primary" data-act="battleJoin">Entrar</button></div></section>
      ${Room.on ? friendsCard() : ''}
      <section class="card"><div class="row between"><h3>Placar</h3><b>${d.length ? `${w} de ${d.length}` : '—'}</b></div>${d.length ? d.slice(0, 6).map(x => `<div class="row between"><span>${esc(x.who)}</span><b>${Reps.EXS[x.id]?.name || x.id}</b><b>${x.mine} x ${x.theirs}</b></div>`).join('') : '<p class="muted">Suas batalhas aparecem aqui.</p>'}</section>`;
    return header('Calistenia', 'A câmera conta por você') + seg +
      `<section class="card hero"><strong class="walk-dist">${today.filter(x => x.id !== 'prancha').reduce((a, x) => a + x.reps, 0)}</strong><span class="muted">repetições hoje</span></section>
      <div class="cali-pick">${CALL.map(([id, n]) => `<button data-act="caliGo" data-v="${id}"><b>${n}</b><span>${best(id) ? 'Recorde ' + show(id, best(id)) : Reps.EXS[id].cue.split(',')[0]}</span></button>`).join('')}</div>
      ${libCard()}${freeCard()}
      <section class="card"><h3>Últimas séries</h3>${l.slice(0, 12).map((x, i) => `<div class="row between lt-row"><button class="row between walk-row" data-act="caliShare" data-v="${i}"><span>${x.date.slice(8)}/${x.date.slice(5, 7)}</span><b>${Reps.EXS[x.id]?.name || x.id}</b><b>${show(x.id, x.reps)}${x.id === 'prancha' ? '' : 'x'}</b></button>${x.rid && Replay.has(x.rid) ? `<button class="btn ghost small" data-act="replayOpen" data-v="${x.rid}" aria-label="Rever treino">▶ Rever</button>` : ''}</div>`).join('') || '<p class="muted">Nenhuma ainda.</p>'}</section>`;
  };
  const link = (id, reps) => `${location.origin}${location.pathname}?d=${id}.${reps}.${encodeURIComponent(S.nick || 'Amigo')}`;
  const share = (id, reps, rec) => {
    const big = String(show(id, reps)), name = Reps.EXS[id].name, who = S.nick || '';
    Share.open({ spec: { theme: 'lime', kicker: rec ? 'Novo recorde' : 'Desafio', num: { text: big, unit: id === 'prancha' ? 'de prancha' : 'repetições' }, title: name, sub: `${who || 'Eu'}${rec ? ' bateu o recorde.' : ' fez.'} Dá para você superar?`, stats: [{ v: S.cali?.length || 1, l: 'Séries' }, { v: Math.max(reps || 0, best(id)) > 0 && id !== 'prancha' ? best(id) : '—', l: 'Recorde' }], cta: 'Consegue superar?', who },
      text: `Fiz ${what(id, reps)}. Consegue superar?`, url: link(id, reps), name: 'desafio-vitahub' });
  };
  /* ---------- programa de 12 semanas ---------- */
  let progRun = false;
  const prs = () => Object.fromEntries(Object.keys(Prog.NAMES).map(id => [id, best(id)]));
  const curSess = () => {
    const s = Prog.session((S.prog?.n || 0) + 1, prs());
    s.blocks.forEach(b => { if (b.target) b.target = Math.min(b.target, Plan.cap(S.fit, b.id)); }); // limite por série
    return s;
  };
  const progNote = r => {
    if (!progRun || !S.prog?.on || !(r.reps > 0)) { progRun = false; return 0; }
    progRun = false;
    const s = curSess();
    if (Prog.done(S.prog.cur, r.id) < (s.blocks.find(b => b.id === r.id)?.sets || 0)) S.prog.cur.push({ id: r.id, reps: r.reps });
    if (Prog.finished(s, S.prog.cur)) { S.prog.hist = [{ n: s.n, date: iso(), vol: Prog.volume(S.prog.cur) }, ...(S.prog.hist || [])].slice(0, 40); S.prog.n = s.n; S.prog.cur = []; return s.n; }
    return 0;
  };
  const weekVol = (from, to) => { const f = iso(new Date(Date.now() - from * 864e5)), t = iso(new Date(Date.now() - to * 864e5)); return Prog.volume((S.cali || []).filter(x => x.date > f && x.date <= t)); };
  const tgt = b => b.test ? 'Máximo (teste)' : b.id === 'prancha' ? tmr(b.target) : b.target + ' reps';
  const progView = () => {
    if (isTeen()) return header('Programa', '12 a 17 anos') + `<section class="card"><h3>Use o guia</h3><p class="muted">O programa usa teste de máximo, que não é indicado para a sua idade.</p><button class="btn primary block" data-act="teenGuide">Abrir guia</button></section>${fitCard()}`;
    if (!S.prog?.on) return header('Programa', '12 semanas em casa') +
      `<section class="card hero"><strong class="walk-dist">12</strong><span class="muted">semanas, 3 treinos por semana</span></section>
      <section class="card"><p>Cada treino diz o que fazer hoje. As metas saem do seu recorde e sobem sozinhas a cada semana, com descanso ativo nas semanas 4, 8 e 12.</p>
      <p class="muted">Sem equipamento, só o chão. O primeiro treino é um teste para achar seu ponto de partida.</p></section>
      <button class="btn primary block" data-act="progStart">Começar o programa</button>${fitCard()}`;
    const s = curSess(), fin = (S.prog.n || 0) >= Prog.WEEKS * Prog.PER, pct = Math.round((S.prog.n || 0) / (Prog.WEEKS * Prog.PER) * 100);
    const p = prs(), v7 = weekVol(7, 0), v14 = weekVol(14, 7), diff = v14 ? Math.round((v7 - v14) / v14 * 100) : null;
    let w = 0; try { const sv = JSON.parse(localStorage.getItem('saude') || '{}').profile; if (sv?.weight >= 40) w = Math.round(sv.weight * 1.8); } catch (e) { /* sem perfil */ }
    const up = Object.keys(Prog.NAMES).map(id => ({ id, l: Prog.level(id, p[id]), n: Prog.nextLevel(id, p[id]) })).filter(x => x.n);
    return header('Programa', fin ? 'Concluído' : `Semana ${s.w} de ${Prog.WEEKS}`) +
      `<section class="card"><div class="row between"><h3>${fin ? 'Programa concluído' : `Treino ${s.n} · ${s.day.name}`}</h3><b>${pct}%</b></div>
        <div class="bar"><i style="width:${pct}%;display:block;height:6px;border-radius:6px;background:var(--acc,#e53935)"></i></div>
        ${fin ? '<p class="muted">Você fechou as 12 semanas. Veja seus recordes abaixo e recomece quando quiser.</p>' : `${s.deload ? '<p class="muted">Semana de descanso ativo: metas mais leves para o corpo crescer.</p>' : ''}
        ${s.blocks.map(b => { const d = Prog.done(S.prog.cur, b.id), ok = d >= b.sets; return `<div class="row between lt-row"><span><b>${Prog.NAMES[b.id]}</b><br><small class="muted">${b.sets} séries · ${tgt(b)}</small></span><span>${ok ? '<b>✓</b>' : `<b>${d}/${b.sets}</b> <button class="btn ghost small" data-act="progGo" data-v="${b.id}">Série</button> <button class="btn ghost small" data-act="progManual" data-v="${b.id}">Sem câmera</button>`}</span></div>`; }).join('')}`}</section>
      ${diff === null ? '' : `<section class="card"><div class="row between"><h3>Volume da semana</h3><b>${diff >= 0 ? '+' : ''}${diff}%</b></div><p class="muted">Comparado com os 7 dias anteriores.</p></section>`}
      <section class="card"><h3>Seus recordes</h3>${Object.keys(Prog.NAMES).map(id => `<div class="row between lt-row"><span>${Prog.NAMES[id]}</span><b>${p[id] ? show(id, p[id]) : '—'}</b></div>`).join('')}<p class="muted">Ficam guardados, mesmo com o vídeo apagado.</p></section>
      ${up.length ? `<section class="card"><h3>Hora de evoluir</h3>${up.filter(x => p[x.id] > 0).map(x => `<p>${Prog.NAMES[x.id]}: faça <b>${x.l}</b>. Próxima variação com ${x.n.at}${x.id === 'prancha' ? ' s' : ' reps'}: ${x.n.name}.</p>`).join('') || '<p class="muted">Faça o teste para ver sua variação.</p>'}</section>` : ''}
      ${w ? `<section class="card"><h3>Para crescer</h3><p>Meta de proteína: <b>${w} g por dia</b>. Ovo, frango, feijão e arroz fecham a conta com pouco dinheiro.</p><a class="btn ghost block" href="../saude/" style="text-align:center">Receitas pelo meu orçamento</a></section>` : '<section class="card"><h3>Para crescer</h3><p class="muted">Coloque peso e altura em Saúde para ver sua meta de proteína e receitas baratas.</p><a class="btn ghost block" href="../saude/" style="text-align:center">Abrir Saúde</a></section>'}
      ${fitCard()}<button class="link" data-act="progReset">Reiniciar programa</button>`;
  };
  let chal = null, last = null;
  const run = (id, opts) => Cali.start(id, r => {
    opts?.done?.();
    if (!r) { chal = null; render(); return; }
    if (r.battle) return battleEnd(r);
    const rec = r.reps > best(id);
    notePR(id, r.reps); const pdone = progNote(r);
    S.cali = [{ date: iso(), id: r.id, reps: r.reps, ms: r.ms, rid: r.rid }, ...(S.cali || [])].slice(0, 60);
    let res = '';
    if (chal && chal.id === id) {
      S.duels = [{ who: chal.who, id, mine: r.reps, theirs: chal.reps }, ...(S.duels || [])].slice(0, 30);
      res = r.reps > chal.reps ? `<p class="eyebrow">VOCÊ VENCEU ${esc(chal.who.toUpperCase())}</p>` : r.reps === chal.reps ? '<p class="eyebrow">EMPATE</p>' : `<p class="eyebrow">${esc(chal.who.toUpperCase())} VENCEU</p>`;
      res += `<p class="muted">${show(id, r.reps)} x ${show(id, chal.reps)}</p>`;
    } else if (rec) res = '<p class="eyebrow">NOVO RECORDE</p>';
    chal = null; last = { id, reps: r.reps, rec }; save(); pushProfile(); render();
    sheet(`${res}<h2>${id === 'prancha' ? tmr(r.ms / 1000, true) + ' de prancha' : what(id, r.reps)}</h2>${pdone ? `<p class="eyebrow">SESSÃO ${pdone} DO PROGRAMA COMPLETA</p>` : ''}<button class="btn primary block" data-act="caliSend">Desafiar um amigo</button>${r.rid ? `<button class="btn ghost block" data-act="replayOpen" data-v="${r.rid}">${icon('eye')} Rever treino</button>` : ''}`);
  }, opts);
  const battleEnd = r => {
    const list = (r.players || []).slice().sort((a, b) => b.n - a.n || (a.me ? -1 : 1)), pos = list.findIndex(p => p.me) + 1, medal = ['🥇', '🥈', '🥉'];
    notePR(r.id, r.reps);
    if (r.reps > 0) S.cali = [{ date: iso(), id: r.id, reps: r.reps, ms: r.ms, rid: r.rid }, ...(S.cali || [])].slice(0, 60);
    S.duels = [{ who: list.filter(p => !p.me).map(p => p.nick).join(', ').slice(0, 24) || 'Amigo', id: r.id, mine: r.reps, theirs: r.opp }, ...(S.duels || [])].slice(0, 30);
    save(); pushProfile(); render();
    sheet(`${pos === 1 ? '<div class="crown">👑</div>' : ''}<p class="eyebrow">${pos === 1 ? 'VOCÊ VENCEU' : `VOCÊ FICOU EM ${pos}º`}</p><h2>${r.reps} ${Reps.EXS[r.id].name.toLowerCase()}</h2><div class="pod">${list.map((p, i) => `<div class="pr ${p.me ? 'me' : ''} ${i === 0 ? 'w1' : ''}"><span class="md">${medal[i] || i + 1}</span><span class="av sm">${esc((p.nick || '?').charAt(0).toUpperCase())}</span><span class="nm">${p.me ? 'Você' : esc(p.nick)}</span><span class="pn">${p.n}</span></div>`).join('')}</div>${r.rid ? `<button class="btn ghost block" data-act="replayOpen" data-v="${r.rid}">${icon('eye')} Rever treino</button>` : ''}`);
    Cali.celebrate(pos === 1 ? 160 : 70); pos === 1 ? Cali.Sfx.win() : Cali.Sfx.end(); navigator.vibrate?.(pos === 1 ? [60, 40, 60, 40, 120] : 60);
  };
  /* batalha ao vivo: os dois celulares se ligam direto (PeerJS), só o placar viaja */
  let bwho = '', peer;
  const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  const stopPeer = () => { try { peer?.destroy(); } catch (e) {} peer = null; };
  const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', mkCode = () => Array.from({ length: 4 }, () => CODE[Math.random() * CODE.length | 0]).join('');
  const battle = (id, conn, host, secs) => { close(); run(id, { battle: { conn, host, secs }, done: stopPeer }); };
  /* servidor (Firebase): a sala fica salva, então sair do app não derruba. Até 6 pessoas. */
  let rcode = null, rstop = null, rrole = null, rsig = '', invited = {};
  const rClose = () => { if (!rcode) return; rstop?.(); rrole === 'host' ? Room.remove(rcode) : Room.leave(rcode, me()); rcode = null; closeLobby(); };
  const rBattle = (id, secs, code, role) => {
    rstop?.(); rstop = null; const conn = Room.link(code, me(), role === 'host'); rcode = null; closeLobby(); close();
    run(id, { battle: { conn, host: role === 'host', secs }, done: () => { conn.stop(); if (role === 'host') setTimeout(() => Room.remove(code), 20000); } });
  };
  const closeLobby = () => { document.getElementById('lobby')?.remove(); };
  const lobby = (r, code, role) => {
    const list = Room.ordered(r), inRoom = new Set(list.map(p => p.id));
    const sig = [list.map(p => p.id + p.nick).join(), r.id, r.secs, role, Object.keys(invited).join()].join('|');
    let el = document.getElementById('lobby');
    if (el && el.dataset.sig === sig) return;
    if (!el) { el = document.createElement('div'); el.id = 'lobby'; document.body.appendChild(el); }
    el.dataset.sig = sig; $('#sheet').hidden = true;
    const host = role === 'host', fr = Object.entries(S.friends || {}).filter(([k]) => !inRoom.has(k)).slice(0, 8);
    const cards = list.map((p, i) => `<div class="pc ${p.id === me() ? 'me' : ''}" style="--i:${i}"><span class="a">${esc((p.nick || '?').charAt(0).toUpperCase())}</span><b>${esc(p.nick || 'Amigo')}</b><small>${p.id === r.owner ? 'dono' : p.id === me() ? 'você' : 'na sala'}</small></div>`).join('') + Array.from({ length: Math.max(0, Room.MAX - list.length) }, () => '<div class="pc slot"><span class="a">+</span><small>vaga livre</small></div>').join('');
    el.innerHTML = `<div class="lb-top"><button class="lb-x" data-act="roomLeave" aria-label="Sair">✕</button><div class="lb-c" data-act="roomCode"><small>CÓDIGO DA SALA</small><b>${code}</b></div><span class="lb-n">${list.length}/${Room.MAX}</span></div>
      <div class="lb-body">
        ${host ? `<div class="lb-cfg"><small>EXERCÍCIO</small>${chips(CEX, r.id, 'roomEx')}<small>TEMPO</small>${chips(SECS, r.secs, 'roomSecs')}</div>` : `<div class="lb-cfg"><small>EXERCÍCIO</small><h2>${Reps.EXS[r.id].name} · ${r.secs}s</h2></div>`}
        <div class="pgrid">${cards}</div>
        ${host ? `<div class="lb-share"><button class="btn ghost" data-act="battleInvite" data-v="${code}">Enviar convite</button><button class="btn ghost" data-act="battleCopy" data-v="${code}">Copiar link</button></div>
        ${fr.length ? `<small class="lb-h">CHAMAR AMIGOS</small><div class="lb-fr">${fr.map(([k, n]) => `<button class="fr ${invited[k] ? 'sent' : ''}" data-act="lobbyCall" data-v="${k}"><span class="a">${esc(n.charAt(0).toUpperCase())}</span>${esc(n)}<small>${invited[k] ? 'chamado' : 'chamar'}</small></button>`).join('')}</div>` : ''}` : '<p class="muted lb-wait">Esperando o dono começar. Deixe esta tela aberta.</p>'}
      </div>
      ${host ? `<div class="lb-bar"><button class="btn primary block" data-act="battleStart" ${list.length < 2 ? 'disabled' : ''}>${list.length < 2 ? 'Esperando alguém entrar…' : `Começar com ${list.length}`}</button></div>` : ''}`;
  };
  const roomHost = async (id, secs) => {
    sheet('<h2>Criando sala…</h2>');
    try {
      rClose(); rsig = ''; rrole = 'host'; invited = {};
      const code = rcode = await Room.create(id, secs, S.nick || 'Amigo', me());
      if (callTo) { Room.invite(callTo, me(), { nick: S.nick || 'Amigo', id, secs, code, at: Date.now() }); invited[callTo] = 1; callTo = null; }
      lobby(await Room.peek(code), code, 'host');
      rstop = Room.watch(code, r => { if (r) lobby(r, code, 'host'); });
    } catch (e) { sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet.</p>'); }
  };
  const roomJoin = async code => {
    sheet('<h2>Entrando…</h2>');
    try {
      rClose(); rsig = ''; rrole = 'guest';
      const r = await Room.join(code, me(), S.nick || 'Amigo'); rcode = code;
      lobby(r, code, 'guest');
      rstop = Room.watch(code, x => {
        if (!x) { rClose(); closeLobby(); return sheet('<h2>Sala fechada</h2><p class="muted">O dono saiu.</p>'); }
        if (x.state === 'cam' && x.players?.[me()]) rBattle(x.id, Math.min(120, +x.secs || 60), code, 'guest'); else lobby(x, code, 'guest');
      });
    } catch (e) {
      const m = { none: ['Não achei a sala', 'Confira o código ou peça para criarem de novo.'], started: ['Já começou', 'A batalha dessa sala já está rolando.'], full: ['Sala cheia', 'Já tem 6 pessoas.'] }[e.message];
      sheet(m ? `<h2>${m[0]}</h2><p class="muted">${m[1]}</p>` : '<h2>Sem internet</h2><p class="muted">A batalha precisa de internet.</p>');
    }
  };
  let hosting = null;
  const hostRoom = async (id, secs, tries = 0, keep) => {
    if (Room.on) return roomHost(id, secs);
    if (!keep) sheet('<h2>Criando sala…</h2>');
    try { await loadPeer(); } catch (e) { return sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet nos dois celulares.</p>'); }
    stopPeer(); const code = keep || mkCode(); peer = new Peer('vh-' + code); hosting = { id, secs, code };
    peer.on('open', () => { if (!keep) sheet(`<p class="eyebrow">CÓDIGO DA SALA</p><div class="code">${code}</div><p class="muted">${Reps.EXS[id].name} · ${secs}s. Esperando seu amigo entrar…</p><button class="btn primary block" data-act="battleInvite" data-v="${code}">Enviar convite</button><button class="btn ghost block" data-act="battleCopy" data-v="${code}">Copiar link</button>`); });
    peer.on('disconnected', () => setTimeout(() => { try { if (hosting && peer && peer.disconnected && !peer.destroyed) peer.reconnect(); } catch (e) {} }, 800));
    const me = peer;
    peer.on('close', () => { if (hosting && peer === me && hosting.code === code) setTimeout(() => hosting && hostRoom(id, secs, 0, code), 1000); });
    peer.on('connection', conn => conn.on('open', () => {
      bwho = 'Amigo'; hosting = null;
      conn.on('data', m => { if (m.t === 'hi') bwho = String(m.nick || 'Amigo').slice(0, 16); });
      conn.send({ t: 'cfg', id, secs, nick: S.nick || 'Amigo' });
      battle(id, conn, true, secs);
    }));
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { if (keep && tries < 8) setTimeout(() => hosting && hostRoom(id, secs, tries + 1, keep), 1500); else if (!keep && tries < 4) hostRoom(id, secs, tries + 1); else { hosting = null; sheet('<h2>Não deu certo</h2><p class="muted">Tente de novo.</p>'); } }
      else if (hosting && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) setTimeout(() => { try { peer.disconnected ? peer.reconnect() : 0; } catch (x) {} }, 1500);
      else { hosting = null; sheet('<h2>Não deu certo</h2><p class="muted">Tente de novo.</p>'); }
    });
  };
  /* ao voltar para o app (ex.: depois de mandar o convite no WhatsApp), religa a sala se o celular derrubou */
  const wakeHost = () => {
    if (!hosting || document.hidden) return;
    if (!peer || peer.destroyed) hostRoom(hosting.id, hosting.secs, 0, hosting.code);
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} }
  };
  document.addEventListener('visibilitychange', wakeHost); addEventListener('online', wakeHost); addEventListener('pageshow', wakeHost);
  setInterval(wakeHost, 4000);
  const joinRoom = async code => {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 4) return toast('O código tem 4 letras');
    if (Room.on) return roomJoin(code);
    sheet('<h2>Entrando…</h2>');
    try { await loadPeer(); } catch (e) { return sheet('<h2>Sem internet</h2><p class="muted">A batalha precisa de internet nos dois celulares.</p>'); }
    stopPeer(); peer = new Peer(); let ok = false;
    const fail = () => { if (!ok) { stopPeer(); sheet('<h2>Não achei a sala</h2><p class="muted">Confira o código e peça para o amigo criar de novo.</p>'); } };
    setTimeout(fail, 15000);
    peer.on('error', fail);
    peer.on('open', () => {
      const conn = peer.connect('vh-' + code, { reliable: true });
      conn.on('data', m => {
        if (m.t !== 'cfg' || ok || !Reps.EXS[m.id]) return;
        ok = true; bwho = String(m.nick || 'Amigo').slice(0, 16);
        conn.send({ t: 'hi', nick: S.nick || 'Amigo' });
        battle(m.id, conn, false, Math.min(120, +m.secs || 60));
      });
    });
  };
  Object.assign(acts, {
    friendAdd: () => { location.href = '../amigos.html'; },
    friendShare: async () => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); pushProfile(); const url = meLink(); Share.open({ spec: { theme: 'violet', kicker: 'Convite', num: { text: 'BORA?', unit: 'ser meu amigo' }, title: `${S.nick || 'Eu'} te chamou`, sub: 'Entre no VitaHub, aceite o convite e vamos competir.', stats: [{ v: 'Sono', l: 'Dormir bem' }, { v: 'Água', l: 'Meta diária' }, { v: 'Treino', l: 'Desafios' }], cta: 'Toque no link e entre', who: S.nick || '' }, text: `${S.nick || 'Eu'} te chamou para ser amigo no VitaHub. Toque no link:`, url, name: 'convite-vitahub' }); },
    friendType: async () => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); await addFriend(($('#fcode')?.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); },
    friendCall: id => { callTo = id; hostRoom(bsel.id, bsel.secs); },
    caliGo: id => learn(id),
    caliStart: id => { close(); run(id); },
    progStart: () => { S.prog = { on: true, n: 0, cur: [], hist: [] }; save(); render(); },
    progGo: id => { progRun = true; run(id); },
    progManual: id => sheet(`<h2>${Prog.NAMES[id]} sem câmera</h2><p class="muted">${id === 'prancha' ? 'Segundos' : 'Repetições'} que você fez nesta série.</p><input id="pm" type="number" inputmode="numeric" min="1" max="999" class="fi" autofocus><button class="btn primary block" data-act="progManualSave" data-v="${id}">Salvar série</button>`),
    progManualSave: id => { const n = Math.max(0, Math.min(999, Math.round(+$('#pm')?.value || 0))); if (!n) return toast('Digite um número'); progRun = true; close(); const d = progNote({ id, reps: n }); notePR(id, n); save(); render(); toast(d ? `Treino ${d} completo` : 'Série salva'); },
    progReset: () => { if (confirm('Reiniciar o programa? Seus recordes continuam.')) { S.prog = null; save(); render(); } },
    battleStart: async () => { if (!rcode) return; const code = rcode, r = await Room.peek(code); if (!r || Room.ordered(r).length < 2) return toast('Precisa de mais alguém'); await Room.setState(code, 'cam'); rBattle(r.id, +r.secs || 60, code, 'host'); },
    lobbyCall: k => { if (!rcode) return; Room.peek(rcode).then(r => { if (r) { Room.invite(k, me(), { nick: S.nick || 'Amigo', id: r.id, secs: r.secs, code: rcode, at: Date.now() }); invited[k] = 1; rsig = ''; lobby(r, rcode, 'host'); toast(`Convite enviado para ${S.friends[k] || 'amigo'}`); } }); },
    caliMode: m => { cmode = m; render(); },
    bselEx: id => { bsel.id = id; render(); },
    bselSecs: t => { bsel.secs = +t; render(); },
    battleNew: () => hostRoom(bsel.id, bsel.secs),
    roomEx: id => { if (rcode) Room.update(rcode, { id }); },
    roomSecs: t => { if (rcode) Room.update(rcode, { secs: +t }); },
    roomLeave: () => { rClose(); closeLobby(); },
    roomCode: () => { if (rcode) { navigator.clipboard?.writeText(rcode).then(() => toast('Código copiado'), () => {}); } },
    battleJoin: () => joinRoom($('#bcode')?.value),
    battleInvite: async code => { const url = `${location.origin}${location.pathname}?b=${code}`, text = `Bora uma batalha de calistenia (até 6 pessoas)? Toque no link e já entra na sala (código ${code})`; Share.open({ spec: { theme: 'orange', kicker: 'Batalha de calistenia', num: { text: code, unit: 'código da sala' }, title: 'Bora uma batalha?', sub: 'Até 6 pessoas. Toque no link e já entra na sala.', stats: [{ v: '6', l: 'Jogadores' }, { v: 'Ao vivo', l: 'Câmera' }], cta: 'Entre na sala', who: S.nick || '' }, text, url, name: 'batalha-vitahub' }); },
    battleCopy: async code => { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?b=${code}`); toast('Link copiado'); } catch (e) { toast('Não consegui copiar'); } },
    caliSend: () => last && share(last.id, last.reps, last.rec),
    caliShare: i => { const x = (S.cali || [])[+i]; if (x) share(x.id, x.reps, x.reps >= best(x.id)); },
    caliAccept: () => { close(); run(chal.id); },
  });
  document.addEventListener('change', e => { if (e.target.id === 'nick') { S.nick = e.target.value.trim().slice(0, 16); save(); } });
  /* abriu por um link de desafio */
  try {
    const m = new URLSearchParams(location.search).get('d')?.split('.');
    if (m && Reps.EXS[m[0]] && +m[1] > 0) {
      chal = { id: m[0], reps: Math.min(999, +m[1]), who: decodeURIComponent(m.slice(2).join('.') || 'Amigo').slice(0, 16) };
      tab = 'calistenia'; history.replaceState(null, '', location.pathname);
      setTimeout(() => sheet(`<p class="eyebrow">DESAFIO</p><h2>${esc(chal.who)} fez ${what(chal.id, chal.reps)}</h2><button class="btn primary block" data-act="caliAccept">Aceitar desafio</button>`), 300);
    }
    const b = new URLSearchParams(location.search).get('b');
    if (b) { tab = 'calistenia'; history.replaceState(null, '', location.pathname); setTimeout(() => joinRoom(b), 300); }
  } catch (e) { /* link inválido */ }
  const addFriend = async id => {
    if (!Room.on || id.length !== 6 || id === me()) return toast('Código inválido');
    pushProfile();
    const r = await Social.request(id); // só vira amigo quando o outro aceitar
    if (r.err) return toast(r.err);
    close(); render(); toast(r.accepted ? `${r.nick} é seu amigo agora` : `Pedido enviado para ${r.nick}. Falta ele aceitar`);
  };
  if (Room.on) {
    pushProfile();
    try { const f = new URLSearchParams(location.search).get('f'); if (f) location.replace('../amigos.html?f=' + encodeURIComponent(f)); const c = new URLSearchParams(location.search).get('call'); if (c && S.friends[c]) { tab = 'calistenia'; history.replaceState(null, '', location.pathname); cmode = 'batalha'; setTimeout(() => { callTo = c; hostRoom(bsel.id, bsel.secs); }, 500); } } catch (e) {}
    Object.assign(acts, { friendLink: async id => { const n = $('#nick2')?.value.trim(); if (n) S.nick = n.slice(0, 16); save(); await addFriend(id); } });
    setInterval(syncSocial, 6000); document.addEventListener('visibilitychange', syncSocial); setTimeout(syncSocial, 1500);
  }
  Object.assign(acts, { replayOpen: async id => { if (!(await Replay.open(id))) { toast('O vídeo já foi apagado (12 horas)'); render(); } } });
  const TABS = [['hoje', 'Hoje', 't-hoje'], ['rotina', 'Rotina', 't-rotina'], ['aparelhos', 'Aparelhos', 't-aparelhos'], ['calistenia', 'Calistenia', 't-calistenia'], ['programa', 'Programa', 't-programa']];
  const wheel = Wheel({ nav: $('#nav'), items: TABS, onPick: v => { tab = v; render(); }, onStep: () => navigator.vibrate?.(12) });
  function render() {
    const v = $('#view');
    v.className = tab === shown ? 'still' : 'enter'; shown = tab;
    v.innerHTML = { hoje: todayView, rotina: routineView, aparelhos: gearView, calistenia: caliView, programa: progView }[tab]();
    wheel.select(TABS.findIndex(t => t[0] === tab));
  }
  document.addEventListener('click', e => {
    const n = e.target.closest('#nav button');
    if (n) { tab = n.dataset.v; render(); return; }
    const b = e.target.closest('[data-act]');
    if (b) acts[b.dataset.act]?.(b.dataset.v); else if (e.target.id === 'sheet') close();
  });
  document.addEventListener('input', e => { if (e.target.id === 'q') suggest(); });
  document.addEventListener('change', e => {
    if (e.target.id === 'dayname') { edit(day).name = e.target.value.trim(); save(); }
    const key = e.target.dataset.load;
    if (key) { const log = (S.log[iso()] = S.log[iso()] || {}); log[key] = { ...log[key], load: Math.max(0, Math.min(999, +e.target.value || 0)) || '' }; save(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  render();
  Cali.warm();
})();
