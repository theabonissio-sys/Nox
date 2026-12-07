const KEY='aqua',$=s=>document.querySelector(s);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=k=>new Date(k+'T12:00'),shift=(k,n)=>{const d=at(k);d.setDate(d.getDate()+n);return iso(d)},today=()=>iso(new Date()),last=(n,end=today())=>[...Array(n)].map((_,i)=>shift(end,i-n+1));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const fresh=()=>({ok:false,goal:2000,days:{},frozen:[],seen:{},light:false,remind:0,from:'09:00',to:'21:00'});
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
['drop','Primeiro registro','Anote sua primeira água',n>=1,0],['leaf','Começando bem','Primeiro dia acompanhado',n>=1,0],['wave','Três marés','3 dias de consistência',r>=3,0],['flame','Uma semana','7 dias de consistência',r>=7,1],['bolt','Disciplina','14 dias de consistência',r>=14,1],['crown','Um mês inteiro','30 dias de consistência',r>=30,2],['trophy','Sessenta ondas','60 dias de consistência',r>=60,2],['star','Cem dias','100 dias de consistência',r>=100,3],['compass','Explorador','Veja semana, mês e calendário',S.seen.w&&S.seen.m&&S.seen.c,1]]}
function xp(){const ks=Object.keys(S.days),ms=[...new Set(ks.map(monday))],ps=[...new Set(ks.map(k=>k.slice(0,7)))];
return ks.reduce((s,k)=>s+(tracked(k)?Math.round(Math.min(ml(k)/get(k).goal,1)*60)+(hit(k)?40:0)+xpOf(daily(k)):0),0)+ms.reduce((s,m)=>s+xpOf(weekly(m)),0)+ps.reduce((s,p)=>s+xpOf(monthly(p)),0)+medals().filter(m=>m[3]).reduce((s,m)=>s+[30,80,200,500][m[4]],0)}
const level=()=>Math.floor((Math.sqrt(1+8*xp()/100)-1)/2)+1; // nível n pede n*100 XP
const base=l=>50*l*(l-1);
const title=l=>l>=30?'Mestre oceânico':l>=15?'Guardião das águas':l>=5?'Explorador':'Iniciante';
const crystals=()=>Math.min(2,Math.floor(record()/7)-S.frozen.length); // 1 a cada 7 dias de recorde
const canRecover=()=>{const y=shift(today(),-1);return !kept(y)&&kept(shift(y,-1))&&crystals()>0&&!S.frozen.includes(shift(y,-1))};

// ---- ações ----
const unlocked=()=>({l:level(),m:medals().filter(m=>m[3]).map(m=>m[1]),q:daily(today()).filter(q=>q[2]>=q[3]).length});
function change(fn){const a=unlocked();fn();save();render();const b=unlocked(),m=b.m.find(x=>!a.m.includes(x));
const msg=b.l>a.l?`Nível ${b.l}! ${title(b.l)}`:m?`Conquista: ${m}`:b.q>a.q?'Missão concluída':'';if(msg){toast(msg)}return msg}
const nowTime=()=>new Date().toTimeString().slice(0,5);
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
function allowed(log,amount,time,goal){if(!(amount>=50&&amount<=1000))return 'Use de 50 a 1000 ml';
if(log.reduce((s,l)=>s+l.ml,amount)>Math.min(goal+1000,4500))return 'Limite diário de registro atingido';
const all=[...log,{ml:amount,time}];if(all.some(a=>all.reduce((s,l)=>{const d=mins(l.time)-mins(a.time);return d>=0&&d<60?s+l.ml:s},0)>1000))return 'Muita água em pouco tempo faz mal. Vá com calma';return ''}
function add(amount){const k=today(),d=get(k),time=nowTime(),err=allowed(d.log,amount,time,d.goal);if(err)return toast(err);shut();tab=0;
const msg=change(()=>{d.log.push({ml:amount,time});S.days[k]=d});if(!msg)toast(`+${amount} ml`);navigator.vibrate?.(30);}
function del(i){change(()=>{const k=today();S.days[k].log.splice(i,1);if(!S.days[k].log.length)delete S.days[k]})}
function recover(){if(canRecover())change(()=>S.frozen.push(shift(today(),-1)))}
function insight(){const a=count(last(7),tracked),b=count(last(7,shift(today(),-7)),tracked);return `Você acompanhou ${a} dos últimos 7 dias.${a>b&&b?' Sua consistência está melhorando!':a?'':' Quando quiser, é só recomeçar.'}`}
function hello(){const h=new Date().getHours(),keys=Object.keys(S.days).sort(),gap=keys.length&&keys.at(-1)<shift(today(),-2);return [h<12?'Bom dia':h<18?'Boa tarde':'Boa noite',gap?'Que bom te ver de novo!':hit(today())?'Meta de hoje feita!':tracked(today())?'Estamos indo bem.':'Vamos começar?']}

const bar=(p,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,p*100))}%"></i></div>`;
const header=(t,s,b='‹ VITAHUB')=>`<header class="top"><div>${s?`<p class="muted">${s}</p>`:''}<h1>${t}</h1></div><a class="brand" href="../index.html">${b}</a></header>`;
const stat=(i,l,v)=>`<div class="card stat">${icon(i)}<small>${l}</small><b>${v}</b></div>`;
const colors=[['#76DCC5','#247BA0'],['#6fd3ff','#4a63d9'],['#c3a6ff','#7440c9'],['#ffd67a','#e0762f']];
const medal=(m,on)=>`<span class="medal ${on?'on':''} k${m[4]+1}" style="--a:${colors[m[4]][0]};--b:${colors[m[4]][1]}"><i class="hx"></i><i class="hf"></i>${icon(m[0])}<i class="rk"></i><i class="sp"></i>${on?'':`<span class="lock">${icon('lock')}</span>`}</span>`;
const shut=()=>$('#dlg').close();
const open=h=>{const d=$('#dlg');document.body.append($('#toast'));d.innerHTML=h+'<button class="btn ghost block" onclick="shut()">Fechar</button>';if(!d.open)d.showModal()};
const other=()=>open(`<h2>Outra quantidade</h2><label>Quantidade em ml<input id="custom" type="number" inputmode="numeric" placeholder="Ex.: 200"></label><button class="btn primary block" onclick="add(Math.round(+$('#custom').value))">Adicionar</button>`);
const SIZES=[['Copo pequeno',150,'glass'],['Copo médio',250,'glass'],['Copo grande',350,'glass'],['Garrafa',500,'bottle']];
const quick=()=>`<div class="stats">${SIZES.map(([n,v,i])=>`<button class="card stat size" onclick="add(${v})"><span class="stat-ico">${icon(i)}</span><small>${n}</small><b>${v} ml</b></button>`).join('')}</div><section class="card form"><label>Outra quantidade (ml)<input id="custom" type="number" inputmode="numeric" placeholder="Ex.: 200"></label><button class="btn primary block" onclick="add(Math.round(+$('#custom').value))">${icon('plus')} Adicionar</button></section>`;
function edit(i){const l=get(today()).log[i];open(`<h2>Editar registro</h2><label>Quantidade (ml)<input id="ed" type="number" value="${l.ml}"></label><button class="btn primary block" onclick="saveEdit(${i})">Salvar</button>`)}
function saveEdit(i){const d=get(today()),l=d.log[i],n=Math.round(+$('#ed').value),err=allowed(d.log.filter((_,j)=>j!==i),n,l.time,d.goal);if(err)return toast(err);shut();change(()=>l.ml=n)}
function summary(){const k=today();open(`<p class="eyebrow">RESUMO DO DIA</p><h2>${ml(k)} de ${get(k).goal} ml</h2>${bar(ml(k)/get(k).goal)}<div class="stats">${stat('drop','Registros',get(k).log.length)}${stat('target','Missões',count(daily(k),q=>q[2]>=q[3])+'/3')}${stat('flame','Sequência',streak())}${stat('trophy','Conquistas',count(medals(),m=>m[3]))}</div>`)}
const log=()=>`<section class="card"><h3>Diário de hoje</h3>${get(today()).log.map((l,i)=>`<div class="mini"><span class="check">${icon('drop')}</span><div class="grow"><b>${l.ml} ml</b><small>${l.time}</small></div><button class="icon-btn" aria-label="Editar" onclick="edit(${i})">${icon('edit')}</button><button class="icon-btn" aria-label="Excluir" onclick="del(${i})">${icon('trash')}</button></div>`).join('')||'<p class="muted">Nenhum registro ainda.</p>'}</section>`;
function ring(p){const C=2*Math.PI*88;return `<div class="ring"><div class="tank"><div class="water" style="top:${96-Math.min(p,1)*72}%"></div></div><svg viewBox="0 0 200 200"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9E7F5"/><stop offset=".5" stop-color="#76DCC5"/><stop offset="1" stop-color="#247BA0"/></linearGradient></defs><circle class="track" cx="100" cy="100" r="88"/>${p>0?`<circle class="fill" cx="100" cy="100" r="88" stroke="url(#rg)" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(p,1))}" style="--c:${C}"/>`:''}</svg><div class="ring-in"><strong>${Math.round(p*100)}%</strong><span>da meta</span></div></div>`}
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
()=>{const k=today(),v=ml(k),g=get(k).goal,p=v/g,[greet,msg]=hello();
return header(greet,new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))+`<section class="card hero"><p class="eyebrow">HIDRATAÇÃO DE HOJE</p>${ring(p)}<div><strong class="total">${v}</strong><span class="muted"> / ${g} ml</span></div><p class="msg">${msg}</p><div class="quickrow">${SIZES.map(([n,v,i])=>`<button aria-label="${n}, ${v} ml" onclick="add(${v})">${icon(i)}<b>${v}</b><small>ml</small></button>`).join('')}</div><button class="btn ghost block" onclick="other()">${icon('plus')} Outra quantidade</button></section>${canRecover()?`<button class="btn ghost block" onclick="recover()">${icon('gem')} Usar Cristal e recuperar ontem</button>`:''}<div class="trio">${stat('flame','Sequência',streak())}${stat('bolt','Nível',level())}${stat('trophy','Medalhas',count(medals(),m=>m[3]))}</div><section class="card"><div class="row between"><h3>Missões de hoje</h3><button class="link" onclick="go(1)">Ver todas</button></div>${daily(k).map(q=>`<div class="mini ${q[2]>=q[3]?'done':''}"><span class="check">${q[2]>=q[3]?icon('check'):''}</span><div class="grow"><b>${q[0]}</b><small>${q[1]}</small></div><span class="xp">+${q[4]} XP</span></div>`).join('')}</section>${log()}<button class="btn ghost block" onclick="summary()">${icon('moon')} Resumo do dia</button>`},
()=>{const k=today();return header('Missões')+levelCard()+`<h2>Diárias</h2>${daily(k).map(mission).join('')}<h2>Semanais</h2>${weekly(monday(k)).map(mission).join('')}<h2>Mensais</h2>${monthly(k.slice(0,7)).map(mission).join('')}`},
()=>header('Registrar',`${ml(today())} de ${get(today()).goal} ml hoje`)+quick()+log(),
()=>header('Conquistas')+seg([['medals','Medalhas'],['stats','Estatísticas']],sub,'setSub')+(sub==='medals'?`<p class="muted center">${count(medals(),m=>m[3])} de ${medals().length} desbloqueadas</p><div class="medals">${medals().map(m=>`<article class="card medal-card ${m[3]?'':'locked'}">${medal(m,m[3])}<h3>${m[1]}</h3><p>${m[2]}</p><small>${RAR[m[4]]}</small></article>`).join('')}</div><button class="btn ghost block" onclick="share()">${icon('share')} Compartilhar sequência</button>`
:`<div class="trio">${stat('flame','Atual',streak())}${stat('trophy','Recorde',record())}${stat('gem','Cristais',Math.max(0,crystals()))}</div>${stats()}${calendar()}`
),
()=>header('Perfil')+`${levelCard()}<section class="card form"><h3>Meta</h3><label>Meta diária (ml)<input type="number" min="1000" max="3500" step="50" value="${S.goal}" onchange="setGoal(this.value)"></label></section><section class="card form"><h3>Lembretes</h3>${reminderFields()}</section><section class="card"><h3>Aparência</h3>${seg([['dark','Escuro'],['light','Claro']],S.light?'light':'dark','setTheme')}</section><button class="btn ghost block" onclick="replayTour()">${icon('sparkle')} Ver tutorial</button><section class="card"><h3>Backup</h3><p class="muted">Seus dados ficam só neste aparelho.</p><button class="btn ghost block" onclick="backup()">${icon('download')} Exportar</button><label class="btn ghost block file">${icon('upload')} Importar<input type="file" accept=".json" hidden onchange="restore(this.files[0])"></label></section>`];
function setTheme(v){change(()=>S.light=v==='light')}
function setGoal(v){const g=Math.max(1000,Math.min(3500,Math.round(+v)||2000));change(()=>{S.goal=g;const d=S.days[today()];if(d&&!hit(today()))d.goal=g})}
const reminderFields=()=>`<label>Frequência<select onchange="setRemind(+this.value)">${[[0,'Desligados'],[60,'A cada 1 h'],[120,'A cada 2 h'],[180,'A cada 3 h']].map(([v,n])=>`<option value="${v}" ${S.remind===v?'selected':''}>${n}</option>`).join('')}</select></label><div class="two"><label>Das<input type="time" value="${S.from}" onchange="S.from=this.value;save()"></label><label>Às<input type="time" value="${S.to}" onchange="S.to=this.value;save()"></label></div>`;
async function setRemind(v){S.remind=v;save();if(v&&'Notification'in window&&Notification.permission==='default')await Notification.requestPermission();if(v)toast('Lembretes funcionam com o app aberto')}
let lastRemind=Date.now();
setInterval(()=>{const t=nowTime();if(!S.ok||!S.remind||t<S.from||t>S.to||hit(today())||Date.now()-lastRemind<S.remind*6e4)return;lastRemind=Date.now();const m=['Que tal conferir seu progresso de hoje?','Você tem uma missão esperando!'][Math.random()*2|0];toast(m);if(window.Notification?.permission==='granted'){navigator.serviceWorker?.ready.then(r=>r.showNotification('Água',{body:m})).catch(()=>{})}},30000);

function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
const backup=()=>download(new Blob([JSON.stringify(S)],{type:'application/json'}),'aqua-backup.json');
// o backup é validado campo a campo antes de entrar no app
function clean(d){const date=/^\d{4}-\d\d-\d\d$/,time=/^([01]\d|2[0-3]):[0-5]\d$/,s=fresh();if(!d||typeof d.days!=='object')throw 0;
for(const[k,v]of Object.entries(d.days)){if(!date.test(k)||!(v.goal>=1000&&v.goal<=3500))throw 0;s.days[k]={goal:+v.goal,log:v.log.map(l=>{if(!(l.ml>=50&&l.ml<=1000)||!time.test(l.time))throw 0;return{ml:+l.ml,time:l.time}})}}
s.ok=true;s.goal=Math.max(1000,Math.min(3500,+d.goal||2000));s.frozen=(d.frozen||[]).filter(k=>date.test(k));for(const k of['w','m','c'])s.seen[k]=d.seen?.[k]?1:0;s.light=!!d.light;s.remind=[60,120,180].includes(d.remind)?d.remind:0;if(time.test(d.from))s.from=d.from;if(time.test(d.to))s.to=d.to;return s}
async function restore(f){try{S=clean(JSON.parse(await f.text()));save();render();toast('Restaurado')}catch(e){toast('Arquivo inválido')}}
function share(){const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),A='#38d6bb',F='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',P=[[50,0],[93,25],[93,75],[50,100],[7,75],[7,25]],hx=(cx,cy,s)=>{x.beginPath();P.forEach(([u,v],k)=>x[k?'lineTo':'moveTo'](cx+(u-50)/100*s,cy+(v-50)/100*s));x.closePath()};
x.fillStyle='#07141a';x.fillRect(0,0,W,H);x.textAlign='center';x.lineWidth=4;[[1.3,.18],[1.56,.09]].forEach(([k,al])=>{x.globalAlpha=al;x.strokeStyle=A;hx(540,520,440*k);x.stroke()});x.globalAlpha=1;
x.fillStyle='#fff';x.font='700 30px '+F;x.fillText('V I T A H U B',540,130);
x.fillStyle='#8fe9d9';hx(540,520,440);x.fill();const g=x.createLinearGradient(540-96,520-165,540+96,520+165);g.addColorStop(0,'#1b6b60');g.addColorStop(.5,'#1b6b60');g.addColorStop(.5,'#175a51');g.addColorStop(1,'#175a51');x.fillStyle=g;hx(540,520,385);x.fill();x.save();hx(540,520,385);x.clip();x.fillStyle=A;x.beginPath();x.moveTo(300,470);x.lineTo(780,747);x.lineTo(780,900);x.lineTo(300,623);x.closePath();x.fill();x.restore();
x.fillStyle='#d6faf3';x.font='800 200px '+F;x.fillText(streak(),540,535);x.fillStyle='#04201b';x.font='700 24px '+F;x.save();x.translate(480,640);x.rotate(Math.PI/6);x.textAlign='center';x.fillText('DIAS SEGUIDOS',0,0);x.restore();
x.fillStyle=A;x.font='700 28px '+F;x.fillText('S E Q U Ê N C I A   D E   Á G U A',540,860);
x.fillStyle='#fff';x.font='800 84px '+F;x.fillText(`Nível ${level()}`,540,965);x.fillStyle='#9aa1b3';x.font='400 38px '+F;x.fillText(`${count(medals(),m=>m[3])} medalhas conquistadas`,540,1040);
x.fillStyle=A;x.fillRect(510,1230,60,6);
c.toBlob(async b=>{const f=new File([b],'agua.png',{type:'image/png'});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch(e){}}else download(b,f.name)})}

// ---- introdução e tutorial ----
let tour=false;
const LAST=7;
const chip=(i,t,n)=>`<span class="tchip" style="--i:${n}">${icon(i)}${t}</span>`;
const SLIDES=[
['drop','Água no VitaHub','Acompanhe sua hidratação, um dia de cada vez.',''],
['glass','Registre em um toque','No Início, toque no copo ou na garrafa.',chip('glass','250 ml',0)+chip('bottle','500 ml',1)+chip('edit','Edite',2)],
['target','Cumpra missões','Missões e metas dão XP e níveis.',chip('target','Missões',0)+chip('bolt','XP',1)],
['flame','Mantenha a sequência','Cada dia na meta conta. O Cristal recupera um dia perdido.',chip('flame','Sequência',0)+chip('gem','Cristal',1)+chip('trophy','Medalhas',2)],
['right','Navegue','Arraste a barra de baixo para trocar de aba.','']];
function next(){if(step===5)S.goal=Math.max(1000,Math.min(3500,Math.round(+$('#goal').value)||2000));
if(tour&&step===4){tour=false;S.ok=true}else if(step===LAST)S.ok=true;else step++;save();render()}
function back(){if(step>0){step--;render()}}
function skip(){if(tour){tour=false;S.ok=true}else step=5;save();render()}
function replayTour(){tour=true;step=0;S.ok=false;render()}
function suggest(w){if(w>=40&&w<=200)$('#goal').value=Math.max(1500,Math.min(3500,Math.round(w*35/50)*50))}
function renderIntro(){const el=$('#intro');let body;
if(step<5){const [i,t,p,c]=SLIDES[step];body=`<span class="intro-ico">${icon(i)}</span><h1>${t}</h1><p>${p}</p><div class="tchips">${c}</div>`}
else body=[`<h1>Sua meta</h1><label>Peso em kg (opcional)<input type="number" oninput="suggest(+this.value)"></label><label>Meta diária em ml<input id="goal" type="number" value="${S.goal}"></label><p class="note">É só uma estimativa. Com problema nos rins ou no coração, gravidez, amamentação ou orientação médica, siga seu médico.</p>`,
`<h1>Quer que eu te lembre?</h1>${reminderFields()}`,
'<h1>Tudo pronto!</h1><p>Vamos registrar o primeiro gole?</p>'][step-5];
const total=tour?5:LAST+1,end=tour?step===4:step===LAST;
el.innerHTML=`<div class="intro-top"><span class="brand">ÁGUA</span>${tour||step<5?'<button class="link" onclick="skip()">Pular</button>':''}</div>
<div class="say" aria-live="polite">${body}</div><div class="dots">${Array.from({length:total},(_,i)=>`<button class="${i===step?'on':''}" tabindex="-1"><i></i></button>`).join('')}</div>
<div class="intro-btns">${step?'<button class="btn ghost" aria-label="Voltar" onclick="back()">'+icon('left')+'</button>':''}<button class="btn primary grow" onclick="next()">${end?(tour?'FECHAR':'ENTRAR'):'CONTINUAR'}</button></div>`}
function endIntro(){$('#intro').innerHTML=''}
let ix=null;
$('#intro').addEventListener('pointerdown',e=>ix=e.target.closest('input,select,button')?null:e.clientX);
$('#intro').addEventListener('pointerup',e=>{if(ix===null)return;const dx=e.clientX-ix;ix=null;if(dx<-60&&step<(tour?4:5))next();else if(dx>60)back()});

const TABS=[['0','Início','home'],['1','Missões','target'],['2','Registrar','plus'],['3','Conquistas','trophy'],['4','Perfil','user']];
let wheel,shown;
function go(i){tab=i;render();scrollTo(0,0)}
function render(){document.documentElement.dataset.theme=S.light?'light':'dark';$('#intro').hidden=S.ok;$('#nav').hidden=$('#view').hidden=!S.ok;
if(!S.ok){renderIntro();return}
if($('#intro').firstChild)endIntro();
const v=$('#view'),key=tab+sub;v.className=key===shown?'still':'enter';shown=key;v.innerHTML=views[tab]();
if(!wheel)wheel=Wheel({nav:$('#nav'),items:TABS,onPick:i=>go(+i),onStep:()=>navigator.vibrate?.(12)});wheel.select(tab)}
$('#nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(+b.dataset.v)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.ok)render()});

render();
