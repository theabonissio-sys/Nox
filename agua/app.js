const KEY='aqua',$=s=>document.querySelector(s);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=k=>new Date(k+'T12:00'),shift=(k,n)=>{const d=at(k);d.setDate(d.getDate()+n);return iso(d)},today=()=>iso(new Date()),last=(n,end=today())=>[...Array(n)].map((_,i)=>shift(end,i-n+1));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const fresh=()=>({ok:false,name:'Aqua',goal:2000,days:{},frozen:[],seen:{},owned:[],wear:{},light:false,remind:0,from:'09:00',to:'21:00'});
let S=fresh();try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Não foi possível salvar')}};
let tab=0,step=0,range=7,month=0,tt;
function toast(m){const t=$('#toast'),d=$('#dlg');(d.open?d:document.body).append(t);t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2600)}

// ---- tudo é calculado a partir dos registros ----
const get=k=>S.days[k]||{goal:S.goal,log:[]};
const ml=k=>get(k).log.reduce((a,l)=>a+l.ml,0);
const tracked=k=>get(k).log.length>0;
const hit=k=>tracked(k)&&ml(k)>=get(k).goal;
const kept=k=>hit(k)||S.frozen.includes(k);
const periods=k=>new Set(get(k).log.map(l=>{const h=+l.time.slice(0,2);return h<12?0:h<18?1:2})).size;
function streak(){let k=today(),n=0;if(!kept(k))k=shift(k,-1);while(kept(k)){if(hit(k))n++;k=shift(k,-1)}return n}
function record(){let best=0,n=0,prev;for(const k of [...new Set([...Object.keys(S.days),...S.frozen])].sort()){if(!kept(k))continue;if(prev!==shift(k,-1))n=0;if(hit(k))n++;prev=k;best=Math.max(best,n)}return best}
const monday=k=>shift(k,-((at(k).getDay()+6)%7));
const weekDays=m=>[0,1,2,3,4,5,6].map(i=>shift(m,i));
const count=(a,f)=>a.filter(f).length;
const daily=k=>[['Primeiro gole','Registre um consumo',count([k],tracked),1,20],['Rotina distribuída','Registre em manhã, tarde e noite',periods(k),3,30],['Meta do dia','Alcance sua meta',count([k],hit),1,40]];
const weekly=m=>{const w=weekDays(m);return[['Semana acompanhada','Registre nos 7 dias',count(w,tracked),7,120],['Regularidade','Bata a meta em 5 dias',count(w,hit),5,150]]};
function monthly(p){const ks=Object.keys(S.days).filter(k=>k.startsWith(p)).sort();let n=0,best=0,prev;for(const k of ks){if(!hit(k))continue;n=prev===shift(k,-1)?n+1:1;prev=k;best=Math.max(best,n)}
const ms=[...new Set(ks.map(monday))].filter(m=>m.startsWith(p));
return[['Mês presente','Acompanhe 20 dias',count(ks,tracked),20,300],['Maré constante','7 metas seguidas',best,7,250],['Semanas completas','Complete as missões de 4 semanas',count(ms,m=>weekly(m).every(q=>q[2]>=q[3])),4,400]]}
const xpOf=a=>a.filter(q=>q[2]>=q[3]).reduce((s,q)=>s+q[4],0);
const RAR=['Comum','Rara','Épica','Lendária'];
function medals(){const n=count(Object.keys(S.days),tracked),r=record();return[
['drop','Primeira gota','Primeiro registro',n>=1,0],['leaf','Começando bem','Primeiro dia acompanhado',n>=1,0],['wave','Três marés','3 dias de consistência',r>=3,0],['flame','Uma semana','7 dias de consistência',r>=7,1],['bolt','Disciplina','14 dias de consistência',r>=14,1],['crown','Um mês inteiro','30 dias de consistência',r>=30,2],['trophy','Sessenta ondas','60 dias de consistência',r>=60,2],['star','Cem dias','100 dias de consistência',r>=100,3],['compass','Explorador','Veja semana, mês e calendário',S.seen.w&&S.seen.m&&S.seen.c,1],['bag','Colecionador','Tenha 10 itens',S.owned.length>=10,2]]}
function xp(){const ks=Object.keys(S.days),ms=[...new Set(ks.map(monday))],ps=[...new Set(ks.map(k=>k.slice(0,7)))];
return ks.reduce((s,k)=>s+(tracked(k)?Math.round(Math.min(ml(k)/get(k).goal,1)*60)+(hit(k)?40:0)+xpOf(daily(k)):0),0)+ms.reduce((s,m)=>s+xpOf(weekly(m)),0)+ps.reduce((s,p)=>s+xpOf(monthly(p)),0)+medals().filter(m=>m[3]).reduce((s,m)=>s+[30,80,200,500][m[4]],0)}
const level=()=>Math.floor((Math.sqrt(1+8*xp()/100)-1)/2)+1; // nível n pede n*100 XP
const base=l=>50*l*(l-1);
const title=l=>l>=30?'Mestre oceânico':l>=15?'Guardião das águas':l>=5?'Explorador':'Gota iniciante';
const coins=()=>Math.floor(xp()/5)-S.owned.reduce((s,id)=>s+(ITEMS.find(i=>i[0]===id)?.[3]||0),0);
const crystals=()=>Math.min(2,Math.floor(record()/7)-S.frozen.length); // 1 a cada 7 dias de recorde
const canRecover=()=>{const y=shift(today(),-1);return !kept(y)&&kept(shift(y,-1))&&crystals()>0&&!S.frozen.includes(shift(y,-1))};

// id, tipo, nome, preço, região exigida
const ITEMS=[['cap','chapeu','Boné',40,0],['crown','chapeu','Coroa',300,2],['leaf','chapeu','Folha',90,1],['glass','oculos','Óculos',50,0],['sun','oculos','Escuros',100,0],['scarf','roupa','Cachecol',80,0],['bow','roupa','Gravata',60,0],['star','efeito','Brilho',150,1],['bubble','efeito','Bolhas',120,2],['coral','cenario','Corais',200,2],['cloud','cenario','Nuvens',250,3],['deep','cenario','Abismo',350,4],['wink','olhos','Piscadinha',70,0],['shine','olhos','Brilhantes',140,1],['mint','tema','Menta',100,0],['violet','tema','Violeta',180,3]];
// nome, cores, XP, missões concluídas, melhor sequência
const WORLD=[['Lago Cristalino',['#A9E7F5','#247BA0'],0,0,0],['Floresta das Chuvas',['#76DCC5','#17685c'],800,10,3],['Reino dos Corais',['#ffab9c','#9b4a78'],2500,35,7],['Ilhas Flutuantes',['#c9d8ff','#6a72c9'],6000,80,14],['Oceano Profundo',['#3f7bd0','#0a1c46'],12000,150,30]];
const missionsDone=()=>Object.keys(S.days).reduce((s,k)=>s+count(daily(k),q=>q[2]>=q[3]),0);
const region=()=>{const x=xp(),m=missionsDone(),r=record();let i=0;while(i<4&&x>=WORLD[i+1][2]&&m>=WORLD[i+1][3]&&r>=WORLD[i+1][4])i++;return i};

const P='stroke-linecap="round" stroke-linejoin="round"';
const DRAW={
cap:'<path d="M31 37q1-22 21-22t20 22q-20-7-41 0z" fill="#ff7a6b"/><path d="M62 33q18-3 25 6-12-3-23 0z" fill="#e45a50"/><circle cx="52" cy="15" r="3" fill="#fff"/>',
crown:'<path d="M32 33l-2-22 12 10 8-16 8 16 12-10-2 22q-18-6-36 0z" fill="#ffd45e" stroke="#e8a528" stroke-width="1.5"/><circle cx="50" cy="24" r="3" fill="#ff6f91"/>',
leaf:'<path d="M50 20q2-20 28-16-4 22-28 16z" fill="#76DCC5"/><path d="M50 20q8-9 18-11" stroke="#17685c" stroke-width="1.5" fill="none"/>',
glass:'<g fill="#ffffff30" stroke="#0b1f33" stroke-width="2.5"><circle cx="37" cy="70" r="11"/><circle cx="63" cy="70" r="11"/><path d="M48 69h4"/></g>',
sun:'<g fill="#0b1f33"><path d="M25 63h22q0 17-11 17t-11-17zM53 63h22q0 17-11 17t-11-17z"/><path d="M45 63h10v3H45z"/></g><path d="M30 67l6-1M58 67l6-1" stroke="#fff8" stroke-width="2"/>',
scarf:'<path d="M19 96q31 18 62 0l-3 11q-28 15-56 0z" fill="#ff7a6b"/><path d="M62 107l5 19 11-4-6-18z" fill="#e45a50"/>',
bow:'<path d="M50 103l-14-8v16zM50 103l14-8v16z" fill="#8b6ef6"/><circle cx="50" cy="103" r="4" fill="#c9bbff"/>',
star:'<g fill="#fff3b0"><path d="M12 38l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM88 66l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM82 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>',
bubble:'<g fill="#fff2" stroke="#fffc" stroke-width="1.2"><circle cx="10" cy="80" r="8"/><circle cx="90" cy="48" r="6"/><circle cx="84" cy="100" r="10"/><circle cx="17" cy="34" r="4"/></g>',
coral:'<g stroke="#ff8f86" stroke-width="5" fill="none" '+P+'><path d="M8 128v-24m0 12l-7-10m7 3l8-11M92 128v-19m0 9l-8-9m8 2l7-11"/></g>',
cloud:'<g fill="#fffc"><path d="M2 36q-4-13 10-12 7-12 17 0 9 1 6 12zM68 18q-2-9 8-8 6-9 13 1 8 0 6 7z"/></g>',
deep:'<path d="M66 20q13-14 27-1l7-7v18l-7-6q-13 11-27-4z" fill="#5b7cc4"/><circle cx="73" cy="19" r="1.500" fill="#fff"/>'};
let uid=0,mood=-1;
// [braço esq., braço dir., perna esq., perna dir.] em graus, um por expressão
const POSES=[[125,-125,14,-14],[75,-75,22,-22],[8,-135,0,-24],[-38,38,8,-8],[100,-20,26,0],[4,-4,4,-4],[8,-150,0,12],[60,-105,-18,18]];
const REST=[12,-12,0,0];
function aqua(p=0.5,w=S.wear){const still=w!==S.wear,[a,b]=w.tema==='mint'?['#b9f6e6','#2ca58c']:w.tema==='violet'?['#d9ccff','#7457d6']:['#c4f1ff','#2388c4'],id='g'+(uid++);
const d=k=>w[k]&&DRAW[w[k]]?`<g class="acc a-${w[k]}">${DRAW[w[k]]}</g>`:'';
const eye=x=>`<ellipse cx="${x}" cy="70" rx="5.500" ry="7" fill="#0b1f33"/><circle cx="${x+2}" cy="67" r="2.200" fill="#fff"/>`;
const eyes=w.olhos==='shine'?[37,63].map(x=>`<circle cx="${x}" cy="70" r="8" fill="#0b1f33"/><circle class="glint" cx="${x+3}" cy="67" r="3" fill="#fff"/><circle cx="${x-3}" cy="73" r="1.500" fill="#fff"/>`).join(''):w.olhos==='wink'?eye(37)+'<path d="M56 71q7-8 14 0" stroke="#0b1f33" stroke-width="3" fill="none" '+P+'/>':eye(37)+eye(63);
const face=!still&&mood>=0?MOODS[mood]:eyes+(p>=1?'<path d="M40 82q10 19 20 0z" fill="#0b1f33"/>':`<path d="${p>0?'M42 84q8 9 16 0':'M44 87q6 4 12 0'}" stroke="#0b1f33" stroke-width="2.800" fill="none" ${P}/>`);
const pose=!still&&mood>=0?POSES[mood]:REST,limb=(c,i,path)=>`<g class="limb ${c}" style="transform:rotate(${pose[i]}deg)">${path}</g>`;
const arm=x=>`<path d="M${x} 88v17" stroke="${b}" stroke-width="7" ${P}/><circle cx="${x}" cy="107" r="5.500" fill="${b}"/>`;
const leg=(x,s)=>`<path d="M${x} 114v16" stroke="${b}" stroke-width="8" ${P}/><ellipse cx="${x+s*3}" cy="132" rx="9" ry="5" fill="${b}"/>`;
return `<svg class="aqua ${still?'still':''}" viewBox="-12 0 124 142" role="img" aria-label="${esc(S.name)}"><defs><radialGradient id="${id}" cx=".34" cy=".38" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}" stop-opacity=".92"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>
${d('cenario')}<ellipse cx="50" cy="138" rx="28" ry="3.500" fill="#0003"/>${limb('ll',2,leg(38,-1))}${limb('lr',3,leg(62,1))}${limb('al',0,arm(17))}${limb('ar',1,arm(83))}<path d="M50 13C55 13 88 52 88 82C88 105 71 120 50 120S12 105 12 82C12 52 45 13 50 13Z" fill="url(#${id})"/><ellipse cx="29" cy="55" rx="5" ry="10" fill="#fffc" transform="rotate(40 29 55)"/><g class="face">${face}</g>${d('oculos')}${d('roupa')}${d('chapeu')}${d('efeito')}</svg>`}

// ---- ações ----
const unlocked=()=>({l:level(),m:medals().filter(m=>m[3]).map(m=>m[1]),q:daily(today()).filter(q=>q[2]>=q[3]).length});
function change(fn){const a=unlocked();fn();save();render();const b=unlocked(),m=b.m.find(x=>!a.m.includes(x));
const msg=b.l>a.l?`Nível ${b.l}! ${title(b.l)}`:m?`Conquista: ${m}`:b.q>a.q?'Missão concluída':'';if(msg){toast(msg);$('.aqua')?.classList.add('done')}return msg}
const nowTime=()=>new Date().toTimeString().slice(0,5);
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
function allowed(log,amount,time,goal){if(!(amount>=50&&amount<=1000))return 'Use de 50 a 1000 ml';
if(log.reduce((s,l)=>s+l.ml,amount)>Math.min(goal+1000,4500))return 'Limite diário de registro atingido';
const all=[...log,{ml:amount,time}];if(all.some(a=>all.reduce((s,l)=>{const d=mins(l.time)-mins(a.time);return d>=0&&d<60?s+l.ml:s},0)>1000))return 'Muita água em pouco tempo faz mal. Vá com calma';return ''}
function add(amount){const k=today(),d=get(k),time=nowTime(),err=allowed(d.log,amount,time,d.goal);if(err)return toast(err);shut();tab=0;
const msg=change(()=>{d.log.push({ml:amount,time});S.days[k]=d});if(!msg)toast(`+${amount} ml`);navigator.vibrate?.(30);
const f=document.createElement('div');f.className='fall';f.innerHTML=icon('drop');document.body.append(f);for(let i=0;i<14;i++){const s=document.createElement('i');s.className='spark';s.style.setProperty('--x',Math.cos(i)*110+'px');s.style.setProperty('--y',Math.sin(i)*110+'px');document.body.append(s);setTimeout(()=>s.remove(),1500)}setTimeout(()=>f.remove(),900);$('#view').classList.add('happy');setTimeout(()=>$('#view').classList.remove('happy'),1700)}
function del(i){change(()=>{const k=today();S.days[k].log.splice(i,1);if(!S.days[k].log.length)delete S.days[k]})}
function buy(id){const it=ITEMS.find(i=>i[0]===id);if(S.owned.includes(id))return change(()=>S.wear[it[1]]=S.wear[it[1]]===id?'':id);if(region()<it[4])return toast('Libere '+WORLD[it[4]][0]);if(coins()<it[3])return toast('Moedas insuficientes');change(()=>{S.owned.push(id);S.wear[it[1]]=id})}
function recover(){if(canRecover())change(()=>S.frozen.push(shift(today(),-1)))}
function insight(){const a=count(last(7),tracked),b=count(last(7,shift(today(),-7)),tracked);return `Você acompanhou ${a} dos últimos 7 dias.${a>b&&b?' Sua consistência está melhorando!':a?'':' Quando quiser, é só recomeçar.'}`}
function hello(){const h=new Date().getHours(),keys=Object.keys(S.days).sort(),gap=keys.length&&keys.at(-1)<shift(today(),-2);return [h<12?'Bom dia':h<18?'Boa tarde':'Boa noite',gap?'Que bom te ver de novo!':hit(today())?'Meta de hoje feita!':tracked(today())?'Estamos indo bem.':'Vamos começar?']}

const bar=(p,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,p*100))}%"></i></div>`;
const header=(t,s,b='‹ VITAHUB')=>`<header class="top"><div>${s?`<p class="muted">${s}</p>`:''}<h1>${t}</h1></div><a class="brand" href="../index.html">${b}</a></header>`;
const stat=(i,l,v)=>`<div class="card stat">${icon(i)}<small>${l}</small><b>${v}</b></div>`;
const colors=[['#76DCC5','#247BA0'],['#6fd3ff','#4a63d9'],['#c3a6ff','#7440c9'],['#ffd67a','#e0762f']];
const medal=(m,on)=>`<span class="medal ${on?'on':''}" style="--a:${colors[m[4]][0]};--b:${colors[m[4]][1]}">${icon(m[0])}${on?'':`<span class="lock">${icon('lock')}</span>`}</span>`;
const shut=()=>$('#dlg').close();
const open=h=>{const d=$('#dlg');document.body.append($('#toast'));d.innerHTML=h+'<button class="btn ghost block" onclick="shut()">Fechar</button>';if(!d.open)d.showModal()};
const other=()=>open(`<h2>Outra quantidade</h2><label>Quantidade em ml<input id="custom" type="number" inputmode="numeric" placeholder="Ex.: 200"></label><button class="btn primary block" onclick="add(Math.round(+$('#custom').value))">Adicionar</button>`);
const SIZES=[['Copo pequeno',150,'glass'],['Copo médio',250,'glass'],['Copo grande',350,'glass'],['Garrafa',500,'bottle']];
const quick=()=>`<div class="stats">${SIZES.map(([n,v,i])=>`<button class="card stat size" onclick="add(${v})"><span class="stat-ico">${icon(i)}</span><small>${n}</small><b>${v} ml</b></button>`).join('')}</div><section class="card form"><label>Outra quantidade (ml)<input id="custom" type="number" inputmode="numeric" placeholder="Ex.: 200"></label><button class="btn primary block" onclick="add(Math.round(+$('#custom').value))">${icon('plus')} Adicionar</button></section>`;
function edit(i){const l=get(today()).log[i];open(`<h2>Editar registro</h2><label>Quantidade (ml)<input id="ed" type="number" value="${l.ml}"></label><button class="btn primary block" onclick="saveEdit(${i})">Salvar</button>`)}
function saveEdit(i){const d=get(today()),l=d.log[i],n=Math.round(+$('#ed').value),err=allowed(d.log.filter((_,j)=>j!==i),n,l.time,d.goal);if(err)return toast(err);shut();change(()=>l.ml=n)}
function summary(){const k=today();open(`<p class="eyebrow">RESUMO DO DIA</p><h2>${ml(k)} de ${get(k).goal} ml</h2>${bar(ml(k)/get(k).goal)}<div class="stats">${stat('drop','Registros',get(k).log.length)}${stat('target','Missões',count(daily(k),q=>q[2]>=q[3])+'/3')}${stat('flame','Sequência',streak())}${stat('trophy','Conquistas',count(medals(),m=>m[3]))}</div>`)}
const log=()=>`<section class="card"><h3>Diário de hoje</h3>${get(today()).log.map((l,i)=>`<div class="mini"><span class="check">${icon('drop')}</span><div class="grow"><b>${l.ml} ml</b><small>${l.time}</small></div><button class="icon-btn" aria-label="Editar" onclick="edit(${i})">${icon('edit')}</button><button class="icon-btn" aria-label="Excluir" onclick="del(${i})">${icon('trash')}</button></div>`).join('')||'<p class="muted">Nenhum registro ainda.</p>'}</section>`;
function ring(p){const C=2*Math.PI*88;return `<div class="ring"><div class="tank"><div class="water" style="top:${96-Math.min(p,1)*72}%"></div></div><svg viewBox="0 0 200 200"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9E7F5"/><stop offset=".5" stop-color="#76DCC5"/><stop offset="1" stop-color="#247BA0"/></linearGradient></defs><circle class="track" cx="100" cy="100" r="88"/>${p>0?`<circle class="fill" cx="100" cy="100" r="88" stroke="url(#rg)" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(p,1))}" style="--c:${C}"/>`:''}</svg><div class="ring-in">${aqua(p)}</div></div>`}
const mission=q=>{const ok=q[2]>=q[3];return `<article class="card mission ${ok?'done':''}"><div class="row between"><h3>${q[0]}</h3><span class="xp">+${q[4]} XP</span></div><p class="muted">${q[1]}</p>${bar(q[2]/q[3])}<div class="row between"><span class="state">${ok?'Concluída':'Em andamento'}</span><span class="muted">${Math.min(q[2],q[3])}/${q[3]}</span></div></article>`};
function levelCard(){const l=level(),x=xp();return `<section class="card level"><div class="lvl-badge"><small>NÍVEL</small><b>${l}</b></div><div class="grow"><div class="row between"><h3>${title(l)}</h3><span class="xp">${x} XP</span></div>${bar((x-base(l))/(base(l+1)-base(l)),'xpbar')}<p class="muted">Faltam ${base(l+1)-x} XP</p></div></section>`}
function calendar(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+month);const y=d.getFullYear(),m=d.getMonth();let c='<span></span>'.repeat(d.getDay());for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const k=iso(new Date(y,m,i,12));c+=`<button class="${hit(k)?'met':S.frozen.includes(k)?'low':tracked(k)?'part':'none'} ${k===today()?'is-today':''}"><b>${i}</b><i></i></button>`}return `<section class="card"><div class="month-nav"><button class="icon-btn" aria-label="Mês anterior" onclick="month--;render()">${icon('left')}</button><h3>${d.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h3><button class="icon-btn" aria-label="Próximo mês" onclick="month++;render()">${icon('right')}</button></div><div class="grid cal-head">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x=>`<span>${x}</span>`).join('')}</div><div class="grid cal">${c}</div></section>`}
const seg=(opts,cur,fn)=>`<div class="seg">${opts.map(([v,n])=>`<button class="${v===cur?'on':''}" onclick="${fn}('${v}')">${n}</button>`).join('')}</div>`;
function setRange(v){range=+v;S.seen[range===7?'w':'m']=1;save();render()}
function setSub(v){sub=v;if(v==='stats'){S.seen.c=1;S.seen[range===7?'w':'m']=1;save()}render()}
function stats(){const ks=last(range),used=ks.filter(tracked),avg=a=>{const u=a.filter(tracked);return u.length?Math.round(u.reduce((s,k)=>s+ml(k),0)/u.length):0},max=Math.max(S.goal,...ks.map(ml));
return `${seg([['7','Semana'],['30','Mês']],String(range),'setRange')}<section class="card chart-card"><div class="row between period"><div><small>Média</small><b class="big">${avg(ks)} ml</b></div><div><small>Registros</small><b>${used.reduce((s,k)=>s+get(k).log.length,0)}</b></div><div><small>Na meta</small><b>${count(ks,hit)} de ${used.length}</b></div></div><div class="cols" style="gap:${range===7?10:3}px">${ks.map(k=>`<button class="col" aria-label="${k}" onclick="toast('${k.slice(8)}/${k.slice(5,7)}: ${ml(k)} ml')"><i class="${hit(k)?'met':tracked(k)?'low':''}" style="height:${Math.max(5,ml(k)/max*100)}%"></i></button>`).join('')}</div><p class="readout">Esta semana: ${avg(last(7))} ml · anterior: ${avg(last(7,shift(today(),-7)))} ml</p><p class="muted center">${insight()}</p></section>`}

let sub='medals';
const views=[
()=>{const k=today(),v=ml(k),g=get(k).goal,p=v/g,[greet,msg]=hello(),next=ITEMS.filter(i=>!S.owned.includes(i[0])&&i[4]<=region()).sort((a,b)=>a[3]-b[3])[0];
return header(greet,new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))+`<section class="card hero"><p class="eyebrow">HIDRATAÇÃO DE HOJE</p>${ring(p)}<div><strong class="total">${v}</strong><span class="muted"> / ${g} ml</span></div><p class="msg">${msg} — ${esc(S.name)}</p><div class="quickrow">${SIZES.map(([n,v,i])=>`<button aria-label="${n}, ${v} ml" onclick="add(${v})">${icon(i)}<b>${v}</b><small>ml</small></button>`).join('')}</div><button class="btn ghost block" onclick="other()">${icon('plus')} Outra quantidade</button></section>${canRecover()?`<button class="btn ghost block" onclick="recover()">${icon('gem')} Usar Cristal e recuperar ontem</button>`:''}<div class="trio">${stat('flame','Sequência',streak())}${stat('bolt','Nível',level())}${stat('coin','Moedas',coins())}</div><section class="card"><div class="row between"><h3>Missões de hoje</h3><button class="link" onclick="go(1)">Ver todas</button></div>${daily(k).map(q=>`<div class="mini ${q[2]>=q[3]?'done':''}"><span class="check">${q[2]>=q[3]?icon('check'):''}</span><div class="grow"><b>${q[0]}</b><small>${q[1]}</small></div><span class="xp">+${q[4]} XP</span></div>`).join('')}</section>${next?`<section class="card"><div class="row between"><h3>Próxima recompensa</h3><span class="muted">${next[2]}</span></div>${bar(coins()/next[3])}<p class="muted">${Math.max(0,coins())} de ${next[3]} moedas</p></section>`:''}${log()}<button class="btn ghost block" onclick="summary()">${icon('moon')} Resumo do dia</button>`},
()=>{const k=today();return header('Missões')+levelCard()+`<h2>Diárias</h2>${daily(k).map(mission).join('')}<h2>Semanais</h2>${weekly(monday(k)).map(mission).join('')}<h2>Mensais</h2>${monthly(k.slice(0,7)).map(mission).join('')}`},
()=>header('Registrar',`${ml(today())} de ${get(today()).goal} ml hoje`)+quick()+log(),
()=>header('Conquistas')+seg([['medals','Medalhas'],['stats','Estatísticas'],['world','Mundo']],sub,'setSub')+(sub==='medals'?`<p class="muted center">${count(medals(),m=>m[3])} de ${medals().length} desbloqueadas</p><div class="medals">${medals().map(m=>`<article class="card medal-card ${m[3]?'':'locked'}">${medal(m,m[3])}<h3>${m[1]}</h3><p>${m[2]}</p><small>${RAR[m[4]]}</small></article>`).join('')}</div><button class="btn ghost block" onclick="share()">${icon('share')} Compartilhar sequência</button>`
:sub==='stats'?`<div class="trio">${stat('flame','Atual',streak())}${stat('trophy','Recorde',record())}${stat('gem','Cristais',Math.max(0,crystals()))}</div>${stats()}${calendar()}`
:WORLD.map(([n,c,x,m,r],j)=>`<article class="region ${j<=region()?'':'locked'}" style="--a:${c[0]};--b:${c[1]}"><svg viewBox="0 0 300 110" preserveAspectRatio="none"><circle cx="${240-j*30}" cy="26" r="14" fill="#fff9"/><path d="M0 70q50-${20+j*8} 100 0t100 0 100-${j*6}v40H0z" fill="#fff3"/><path d="M0 90q50-18 100 0t100 0 100 0v20H0z" fill="#0003"/></svg><div><b>${n}</b><small>${j<=region()?'Liberada':`${x} XP · ${m} missões · sequência de ${r}`}</small></div>${j<=region()?'':icon('lock')}</article>`).join('')),
()=>header('Meu '+esc(S.name))+`<section class="card hero stage-aqua">${aqua(1)}</section>${levelCard()}<section class="card"><div class="row between"><h3>Loja</h3><span class="xp">${coins()} moedas</span></div><div class="shop">${ITEMS.map(([id,type,n,price,r])=>`<button class="${S.wear[type]===id?'on':''}" onclick="buy('${id}')">${aqua(.5,{[type]:id})}<b>${n}</b><small>${S.owned.includes(id)?(S.wear[type]===id?'Em uso':'Usar'):r>region()?'Bloqueado':price+' moedas'}</small></button>`).join('')}</div></section><section class="card form"><h3>Perfil e meta</h3><label>Nome<input maxlength="16" value="${esc(S.name)}" onchange="change(()=>S.name=this.value.trim()||'Aqua')"></label><label>Meta diária (ml)<input type="number" min="1000" max="3500" step="50" value="${S.goal}" onchange="setGoal(this.value)"></label></section><section class="card form"><h3>Lembretes</h3>${reminderFields()}</section><section class="card"><h3>Aparência</h3>${seg([['dark','Escuro'],['light','Claro']],S.light?'light':'dark','setTheme')}</section><button class="btn ghost block" onclick="replayTour()">${icon('sparkle')} Ver tutorial</button><section class="card"><h3>Backup</h3><p class="muted">Seus dados ficam só neste aparelho.</p><button class="btn ghost block" onclick="backup()">${icon('download')} Exportar</button><label class="btn ghost block file">${icon('upload')} Importar<input type="file" accept=".json" hidden onchange="restore(this.files[0])"></label></section>`];
function setTheme(v){change(()=>S.light=v==='light')}
function setGoal(v){const g=Math.max(1000,Math.min(3500,Math.round(+v)||2000));change(()=>{S.goal=g;const d=S.days[today()];if(d&&!hit(today()))d.goal=g})}
const reminderFields=()=>`<label>Frequência<select onchange="setRemind(+this.value)">${[[0,'Desligados'],[60,'A cada 1 h'],[120,'A cada 2 h'],[180,'A cada 3 h']].map(([v,n])=>`<option value="${v}" ${S.remind===v?'selected':''}>${n}</option>`).join('')}</select></label><div class="two"><label>Das<input type="time" value="${S.from}" onchange="S.from=this.value;save()"></label><label>Às<input type="time" value="${S.to}" onchange="S.to=this.value;save()"></label></div>`;
async function setRemind(v){S.remind=v;save();if(v&&'Notification'in window&&Notification.permission==='default')await Notification.requestPermission();if(v)toast('Lembretes funcionam com o app aberto')}
let lastRemind=Date.now();
setInterval(()=>{const t=nowTime();if(!S.ok||!S.remind||t<S.from||t>S.to||hit(today())||Date.now()-lastRemind<S.remind*6e4)return;lastRemind=Date.now();const m=['Que tal conferir seu progresso de hoje?',S.name+' tem uma missão esperando!'][Math.random()*2|0];toast(m);if(window.Notification?.permission==='granted'){navigator.serviceWorker?.ready.then(r=>r.showNotification('AQUA',{body:m})).catch(()=>{})}},30000);

function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
const backup=()=>download(new Blob([JSON.stringify(S)],{type:'application/json'}),'aqua-backup.json');
// o backup é validado campo a campo antes de entrar no app
function clean(d){const date=/^\d{4}-\d\d-\d\d$/,time=/^([01]\d|2[0-3]):[0-5]\d$/,ids=ITEMS.map(i=>i[0]),s=fresh();if(!d||typeof d.days!=='object')throw 0;
for(const[k,v]of Object.entries(d.days)){if(!date.test(k)||!(v.goal>=1000&&v.goal<=3500))throw 0;s.days[k]={goal:+v.goal,log:v.log.map(l=>{if(!(l.ml>=50&&l.ml<=1000)||!time.test(l.time))throw 0;return{ml:+l.ml,time:l.time}})}}
s.ok=true;s.name=String(d.name||'Aqua').slice(0,16);s.goal=Math.max(1000,Math.min(3500,+d.goal||2000));s.frozen=(d.frozen||[]).filter(k=>date.test(k));s.owned=ids.filter(i=>d.owned?.includes(i));for(const i of ITEMS)if(s.owned.includes(i[0])&&d.wear?.[i[1]]===i[0])s.wear[i[1]]=i[0];for(const k of['w','m','c'])s.seen[k]=d.seen?.[k]?1:0;s.light=!!d.light;s.remind=[60,120,180].includes(d.remind)?d.remind:0;if(time.test(d.from))s.from=d.from;if(time.test(d.to))s.to=d.to;return s}
async function restore(f){try{S=clean(JSON.parse(await f.text()));save();render();toast('Restaurado')}catch(e){toast('Arquivo inválido')}}
function share(){const c=document.createElement('canvas');c.width=c.height=1080;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#102C46');g.addColorStop(1,'#247BA0');x.fillStyle=g;x.fillRect(0,0,1080,1080);x.textAlign='center';x.fillStyle='#A9E7F5';x.font='60px sans-serif';x.fillText('AQUA 💧',540,190);x.fillStyle='#F5FBFF';x.font='bold 300px sans-serif';x.fillText(streak(),540,600);x.font='56px sans-serif';x.fillText('dias de sequência',540,730);x.fillStyle='#76DCC5';x.fillText(`Nível ${level()} · ${count(medals(),m=>m[3])} medalhas`,540,870);c.toBlob(async b=>{const f=new File([b],'aqua.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else download(b,f.name)})}

// ---- introdução e tutorial ----
let tour=false;
const LAST=8;
const chip=(i,t,n)=>`<span class="tchip" style="--i:${n}">${icon(i)}${t}</span>`;
const SLIDES=[
['Oi! Eu sou o Aqua','Vou te acompanhar na sua jornada de hidratação.',{},''],
['Registre em um toque','No Início, toque no copo ou na garrafa.',{roupa:'bow'},chip('glass','250 ml',0)+chip('bottle','500 ml',1)+chip('edit','Edite',2)],
['Cumpra missões','Missões e metas dão XP, níveis e moedas.',{chapeu:'cap',oculos:'glass'},chip('target','Missões',0)+chip('bolt','XP',1)+chip('coin','Moedas',2)],
['Mantenha a sequência','Cada dia na meta conta. O Cristal recupera um dia perdido.',{oculos:'sun',efeito:'star'},chip('flame','Sequência',0)+chip('gem','Cristal',1)+chip('trophy','Medalhas',2)],
['Vista e explore','Use moedas na loja e libere novas regiões. Arraste a barra de baixo para trocar de aba.',{chapeu:'crown',roupa:'scarf',efeito:'bubble'},chip('bag','Loja',0)+chip('compass','Mundo',1)+chip('right','Arraste',2)]];
function next(){if(step===5)S.name=$('#n').value.trim()||'Aqua';if(step===6)S.goal=Math.max(1000,Math.min(3500,Math.round(+$('#goal').value)||2000));
if(tour&&step===4){tour=false;S.ok=true}else if(step===LAST)S.ok=true;else step++;save();render()}
function back(){if(step>0){step--;render()}}
function skip(){diveTimers.forEach(clearTimeout);$('#intro').classList.remove('diving');$('#intro').getAnimations({subtree:true}).forEach(a=>{if(a.constructor.name==='Animation')a.cancel()});if(tour){tour=false;S.ok=true}else step=5;render()}
function replayTour(){tour=true;step=0;S.ok=false;render()}
function suggest(w){if(w>=40&&w<=200)$('#goal').value=Math.max(1500,Math.min(3500,Math.round(w*35/50)*50))}
// cena do oceano: montada uma vez; só a fala e os botões mudam a cada passo
const wave=(c,d)=>`<svg class="swell ${c}" viewBox="0 0 800 100" preserveAspectRatio="none"><path d="${d}"/></svg>`;
const scene=()=>`<div class="intro-top"><span class="brand">AQUA</span><button class="link" id="iskip" onclick="skip()">Pular</button></div>
<div class="sea"><span class="sun"></span>${[12,28,67,84].map((x,i)=>`<i class="bub" style="left:${x}%;animation-delay:${i*.9}s"></i>`).join('')}
${wave('back','M0 40Q50 15 100 40T200 40T300 40T400 40T500 40T600 40T700 40T800 40V100H0z')}<div class="hero-drop"></div>
${wave('front','M0 45Q50 70 100 45T200 45T300 45T400 45T500 45T600 45T700 45T800 45V100H0z')}<span class="float"></span><span class="faller"></span><i class="ring-w"></i><i class="ring-w"></i></div>
<div class="say" aria-live="polite"></div><div class="dots"></div><div class="intro-btns"></div>`;
function renderIntro(){const el=$('#intro'),first=!el.querySelector('.sea');if(first)el.innerHTML=scene();
let body,wear={};
if(step<5){const [t,p,w,c]=SLIDES[step];wear=w;body=`<h1>${t}</h1><p>${p}</p><div class="tchips">${c}</div>`}
else body=[`<h1>Como vai me chamar?</h1><label>Nome da gotinha<input id="n" maxlength="16" value="${esc(S.name)}"></label>`,
`<h1>Sua meta</h1><label>Peso em kg (opcional)<input type="number" oninput="suggest(+this.value)"></label><label>Meta diária em ml<input id="goal" type="number" value="${S.goal}"></label><p class="note">É só uma estimativa. Com problema nos rins ou no coração, gravidez, amamentação ou orientação médica, siga seu médico.</p>`,
`<h1>Quer que eu te lembre?</h1>${reminderFields()}`,
'<h1>Tudo pronto!</h1><p>Vamos registrar o primeiro gole?</p>'][step-5];
if(step===LAST)wear={chapeu:'cap'};
el.classList.toggle('compact',step===6||step===7);
el.querySelector('.hero-drop').innerHTML=aqua(.5,{...wear,live:1}).replace('aqua still','aqua');
const say=el.querySelector('.say');say.innerHTML=body;say.scrollTop=0;
if(say.animate&&!calm())say.animate([{opacity:0,transform:'translateY(14px) scale(.96)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.2,1.4,.4,1)'});
const total=tour?5:LAST+1,end=tour?step===4:step===LAST;
el.querySelector('#iskip').hidden=!(tour||step<5);
el.querySelector('.dots').innerHTML=Array.from({length:total},(_,i)=>`<button class="${i===step?'on':''}" tabindex="-1"><i></i></button>`).join('');
el.querySelector('.intro-btns').innerHTML=`${step?'<button class="btn ghost" aria-label="Voltar" onclick="back()">'+icon('left')+'</button>':''}<button class="btn primary grow" onclick="next()">${end?(tour?'FECHAR':'ENTRAR'):'CONTINUAR'}</button>`;
if(first&&step===0)dive();else if(!first)hop()}
function hop(){const h=$('#intro .hero-drop');if(!h.animate||calm())return;
h.animate([{translate:'0 0',scale:'1 1'},{scale:'1.1 .88',offset:.18},{translate:'0 -34px',scale:'.94 1.08',offset:.55},{translate:'0 0',scale:'1.08 .92',offset:.85},{translate:'0 0',scale:'1 1'}],{duration:620,easing:'ease-out'});
setTimeout(()=>splash(h.querySelector('svg')),500)}
// abertura: uma gota cai no oceano e o Aqua salta de dentro da água
let diveTimers=[];
function dive(){const el=$('#intro'),h=el.querySelector('.hero-drop'),f=el.querySelector('.faller');if(!h.animate||calm())return;
el.classList.add('diving');const at=(ms,fn)=>diveTimers.push(setTimeout(fn,ms));
h.animate([{translate:'0 190px'},{translate:'0 190px'}],{duration:1250,fill:'backwards'});
f.animate([{top:'-12%',opacity:1,scale:'1 1'},{top:'60%',opacity:1,scale:'.8 1.35',offset:.96},{top:'66%',opacity:0,scale:'1.6 .3'}],{duration:1000,delay:150,easing:'cubic-bezier(.5,0,1,.6)',fill:'both'});
at(1120,()=>{el.querySelectorAll('.ring-w').forEach((r,i)=>r.animate([{opacity:.9,scale:'.1'},{opacity:0,scale:'1'}],{duration:1100,delay:i*220,easing:'ease-out'}));burst(el.querySelector('.sea'),22);navigator.vibrate?.(30)});
at(1250,()=>h.animate([{translate:'0 190px',scale:'.8 1.2',rotate:'0deg'},{translate:'0 -90px',scale:'.9 1.12',rotate:'360deg',offset:.55},{translate:'0 0',scale:'1.18 .8',rotate:'360deg',offset:.82},{translate:'0 -16px',scale:'.96 1.05',rotate:'360deg',offset:.91},{translate:'0 0',scale:'1 1',rotate:'360deg'}],{duration:1300,easing:'ease-out'}));
at(1350,()=>burst(el.querySelector('.sea'),16));
at(2350,()=>{el.classList.remove('diving');const svg=h.querySelector('svg');splash(svg);morph(svg.querySelector('.face'),MOODS[0]);svg.querySelector('.ar').style.transform='rotate(-135deg)'})}
// água espirrando a partir da superfície
function burst(sea,n){const r=sea.getBoundingClientRect();for(let i=0;i<n;i++){const d=document.createElement('i'),z=6+Math.random()*10,x=(Math.random()-.5)*r.width*.7,y=-50-Math.random()*130;d.className='bead';
d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height*.7}px;width:${z}px;height:${z}px`;document.body.append(d);
d.animate([{transform:'translate(0,0)',opacity:1},{transform:`translate(${x*.6}px,${y}px) rotate(45deg)`,opacity:1,offset:.5},{transform:`translate(${x}px,30px) rotate(45deg)`,opacity:0}],{duration:800+Math.random()*350,easing:'ease-in-out'}).onfinish=()=>d.remove()}}
function endIntro(){diveTimers.forEach(clearTimeout);diveTimers=[];const el=$('#intro');el.classList.remove('diving','compact');el.innerHTML=''}
let ix=null;
$('#intro').addEventListener('pointerdown',e=>ix=e.target.closest('input,select,button')?null:e.clientX);
$('#intro').addEventListener('pointerup',e=>{if(ix===null)return;const dx=e.clientX-ix;ix=null;if(dx<-60&&!$('#intro').classList.contains('diving')&&step<(tour?4:5))next();else if(dx>60)back()});

const TABS=[['0','Início','home'],['1','Missões','target'],['2','Registrar','plus'],['3','Conquistas','trophy'],['4','Perfil','user']];
let wheel,shown;
function go(i){tab=i;render();scrollTo(0,0)}
function render(){document.documentElement.dataset.theme=S.light?'light':'dark';$('#intro').hidden=S.ok;$('#nav').hidden=$('#view').hidden=!S.ok;
if(!S.ok){renderIntro();return}
if($('#intro').firstChild)endIntro();
const v=$('#view'),key=tab+sub;v.className=key===shown?'still':'enter';shown=key;v.innerHTML=views[tab]();
if(!wheel)wheel=Wheel({nav:$('#nav'),items:TABS,onPick:i=>go(+i),onStep:()=>navigator.vibrate?.(12)});wheel.select(tab);syncMood()}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.v)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.ok)render()});

// expressões, cada uma com seu complemento animado
const K='stroke="#0b1f33" stroke-width="3" fill="none" stroke-linecap="round"';
const dot=(x,y=70)=>`<ellipse cx="${x}" cy="${y}" rx="5.500" ry="7" fill="#0b1f33"/><circle cx="${x+2}" cy="${y-3}" r="2.200" fill="#fff"/>`;
const happyEyes=`<path d="M30 72q7-9 14 0M56 72q7-9 14 0" ${K}/>`;
const heart=(x,y,k=1,c='')=>`<g class="${c}"><path transform="translate(${x} ${y}) scale(${k})" d="M0 7c-12-7-9-16-3-14q3 1 3 4 0-3 3-4c6-2 9 7-3 14z" fill="#ff5c86"/></g>`;
const txt=(x,y,n,v,c,d=0)=>`<text class="${c}" style="animation-delay:${d}s" x="${x}" y="${y}" font-size="${n}" font-weight="800" fill="#fff">${v}</text>`;
const spk=(x,y,c='#fff3b0',d=0)=>`<path class="twinkle" style="animation-delay:${d}s" d="M${x} ${y-7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${c}"/>`;
const MOODS=[
happyEyes+'<path class="talk" d="M40 82q10 19 20 0z" fill="#0b1f33"/>'+spk(0,40)+spk(100,34,'#fff3b0',.4)+spk(96,66,'#fff3b0',.8),
dot(37)+dot(63)+'<ellipse class="talk" cx="50" cy="89" rx="5" ry="7" fill="#0b1f33"/>'+txt(88,34,24,'!','jump')+txt(4,40,18,'!','jump',.2),
dot(37)+`<path d="M56 71q7-8 14 0M42 84q8 9 16 0" ${K}/>`+spk(84,58)+spk(94,44,'#A9E7F5',.5),
heart(37,70,1,'beat')+heart(63,70,1,'beat')+`<path d="M42 84q8 9 16 0" ${K}/>`+heart(2,56,.8,'rise')+heart(96,48,1,'rise r2')+heart(84,24,.6,'rise r3'),
happyEyes+'<path d="M42 83h16q-1 8-8 8t-8-8z" fill="#0b1f33"/><path class="tongue" d="M46 89h9v4q-4 6-9 0z" fill="#ff8fa8"/>'+txt(88,42,18,'♪','rise')+txt(0,52,15,'♫','rise r2'),
`<path d="M30 70h14M56 70h14M45 87h10" ${K}/><circle class="snot" cx="58" cy="83" r="5" fill="#fff6"/>`+txt(76,52,11,'z','zz')+txt(86,38,15,'Z','zz',.6)+txt(94,22,20,'Z','zz',1.2),
`<g class="look">${dot(39,68)}${dot(65,68)}</g><path d="M43 87q8 3 14-3" ${K}/>`+txt(88,36,26,'?','swing'),
`<path d="M31 64l12 6-12 6M69 64l-12 6 12 6M40 87q5-6 10 0t10 0" ${K}/>`+spk(2,44,'#8ff0d9')+spk(98,52,'#8ff0d9',.3)+spk(84,20,'#8ff0d9',.6)
];
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// gotinhas que saltam do mascote a cada troca
function splash(svg){const r=svg.getBoundingClientRect();if(!r.width||calm()||!svg.animate)return;
for(let i=0;i<10;i++){const d=document.createElement('i'),t=-Math.PI*(i/9)*1.3+Math.PI*.15,m=r.width*(.42+Math.random()*.2),n=7+Math.random()*8;d.className='bead';
d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height*.5}px;width:${n}px;height:${n}px`;document.body.append(d);
const x=Math.cos(t)*m,y=Math.sin(t)*m;
d.animate([{transform:'translate(0,0) scale(.2)',opacity:0},{transform:`translate(${x}px,${y}px) scale(1) rotate(45deg)`,opacity:1,offset:.55},{transform:`translate(${x*1.2}px,${y+45}px) scale(.4) rotate(45deg)`,opacity:0}],{duration:900+Math.random()*300,easing:'ease-out'}).onfinish=()=>d.remove()}}
// a expressão depende de quanto você bebeu hoje
function moodNow(){const v=ml(today());if(!S.ok)return -1;if(v===0)return 5;if(v>=get(today()).goal)return 3;return v<250?6:v<=500?2:v<=1000?4:v<=1500?1:0}
function setMood(m){mood=m;if(m<0)return;document.querySelectorAll('.aqua:not(.still)').forEach(svg=>{morph(svg.querySelector('.face'),MOODS[m]);
['al','ar','ll','lr'].forEach((c,i)=>svg.querySelector('.'+c).style.transform=`rotate(${POSES[m][i]}deg)`);splash(svg)})}
let moodTimer;
function syncMood(){clearTimeout(moodTimer);moodTimer=setTimeout(()=>{const m=moodNow();if(m!==mood)setMood(m)},350)}
setInterval(()=>{if(!document.hidden)syncMood()},60000);
// o rosto fecha como um piscar, troca e volta saltando
function morph(f,html){if(!f.animate||calm()){f.innerHTML=html;return}
f.animate([{transform:'scaleY(1)'},{transform:'scaleY(.05)'}],{duration:150,easing:'ease-in',fill:'forwards'}).onfinish=e=>{f.innerHTML=html;e.target.cancel();
f.animate([{transform:'scaleY(.05)'},{transform:'scale(1.16)',offset:.55},{transform:'scale(.95)',offset:.8},{transform:'scale(1)'}],{duration:440,easing:'ease-out'});
f.closest('svg').animate([{scale:'1 1'},{scale:'1.08 .92',offset:.25},{scale:'.95 1.06',offset:.55},{scale:'1 1'}],{duration:520,easing:'ease-out'})}}

mood=moodNow();render();
