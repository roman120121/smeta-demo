'use strict';
const el=id=>document.getElementById(id);
const all=s=>[...document.querySelectorAll(s)];
const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2,style:'currency',currency:'RUB'}).format(n).replace(',00','');
const fmt=n=>number.format(n);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finishNames={matte:'Матовый',gloss:'Глянцевый',satin:'Сатиновый'};
const materials={textile:'Тканевое полотно',print:'Полотно с фотопечатью',translucent:'Светопрозрачное полотно'};
const projectDefaults={travel:'city',km:'',access:'Обычный доступ',timing:'По согласованию'};
let project={...projectDefaults};
const rates={matte:{200:{white:390,colored:600},320:{white:500,colored:650}},gloss:{200:{white:550,colored:600},320:{white:600,colored:700}},satin:{200:{white:550,colored:600},320:{white:600,colored:700}}};
const fittings={spots:['Точечные светильники','светильник',48],lamps:['Люстры','люстра',12],pipes:['Обводы труб','обвод трубы',30]};
const stages=['Новая','В работе','Смета подготовлена','Согласована'];
const key='plan-potolka-2026-requests-v1';
const inputKeys=['length','width','height','extra','cutL','cutW','track','strip','cornice','remarks'];
const selects=['material','shape','color','roll','layout','edge','levels','wall'];
const checks=['tape','furniture','dismantle'];
const titles=['Гостиная','Спальня','Кухня','Детская','Прихожая','Кабинет','Ванная','Комната'];
let sequence=1;
function newRoom(which=0){return {id:sequence++,name:titles[which%titles.length],material:'standard',length:'4',width:'3',shape:'rect',cutL:'1',cutW:'1',height:'2,7',extra:'0',finish:'matte',color:'white',roll:'320',edge:'Классическое',levels:'1',wall:'Бетон или кирпич',tape:false,cornice:'0',layout:'grid',spots:4,lamps:0,pipes:0,track:'0',strip:'0',furniture:false,dismantle:false,remarks:''};}
let rooms=[newRoom()],active=rooms[0].id,step='geometry',selected='';
function readTickets(){try{const parsed=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(parsed)?parsed.filter(t=>t&&Array.isArray(t.rooms)&&t.rooms.length&&Array.isArray(t.manual)&&typeof t.id==='string'):[]}catch{return []}}
let tickets=readTickets();
function writeTickets(){try{localStorage.setItem(key,JSON.stringify(tickets))}catch{el('storage-note').hidden=false;el('storage-note').textContent='Браузер блокирует локальное сохранение. До закрытия страницы заявки доступны в этом кабинете.'}}
function decimal(v,min=0,max=1000){const s=String(v).trim().replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(s))return null;const n=Number(s);return Number.isFinite(n)&&n>=min&&n<=max?n:null}
function parseRoom(r){
  const bad=[];
  const read=(k,min,max)=>{const v=decimal(r[k],min,max);if(v===null)bad.push(k);return v??0};
  const l=read('length',.01,100),w=read('width',.01,100),height=read('height',.01,100);
  let cl=0,cw=0;if(r.shape==='el'){cl=read('cutL',.01,100);cw=read('cutW',.01,100);if(cl>=l)bad.push('cutL');if(cw>=w)bad.push('cutW')}
  const ex=read('extra',0,50);if(!Number.isInteger(ex))bad.push('extra');
  const cornice=read('cornice',0,1000),strip=read('strip',0,1000),track=read('track',0,1000);
  const area=Math.round((l*w-cl*cw)*10000)/10000,per=Math.round(2*(l+w)*100)/100;
  const rate=materials[r.material]?null:(rates[r.finish]?.[r.roll]?.[r.color]??null);
  return {valid:!bad.length,bad,l,w,cl,cw,height,area,per,rate,angles:(r.shape==='el'?6:4)+ex,amount:rate===null?null:Math.round(area*rate*100)/100,cornice,strip,track};
}
function lineExtras(r,m){
  const lines=[]; const push=(id,name,detail)=>lines.push({key:r.id+'_'+id,label:name,qty:detail});
  if(m.rate===null)push('material',materials[r.material]||'Специальное полотно',fmt(m.area)+' м² · вся стоимость по согласованию');
  if(r.spots)push('spots','Точечные светильники',r.spots+' шт., '+(r.layout==='edge'?'по периметру':'равномерно'));
  if(r.lamps)push('lamps','Люстры',r.lamps+' шт.');
  if(r.pipes)push('pipes','Обводы труб',r.pipes+' шт.');
  if(m.track)push('track','Трек',fmt(m.track)+' м');
  if(m.strip)push('strip','Линейная подсветка',fmt(m.strip)+' м');
  if(m.cornice)push('cornice','Ниша карниза',fmt(m.cornice)+' м');
  if(r.edge!=='Классическое')push('edge',r.edge,fmt(m.per)+' м по контуру');
  if(r.tape)push('tape','Маскировочная лента',fmt(m.per)+' м');
  if(Number(r.levels)>1)push('levels','Многоуровневая конструкция',r.levels+' ур.');
  if(r.shape==='el'||Number(r.extra)>0)push('angles','Сложная геометрия',m.angles+' угл.');
  if(r.wall!=='Бетон или кирпич')push('wall','Крепление к основанию',r.wall);
  if(m.height!==2.7)push('height','Высота монтажа',fmt(m.height)+' м');
  if(r.dismantle)push('dismantle','Демонтаж',fmt(m.area)+' м²');
  if(r.furniture)push('furniture','Защита или перестановка мебели','уточнить объём');
  if(r.remarks.trim())push('remarks','Другие особенности',r.remarks.trim());
  return lines;
}
function roomLabel(r){if(materials[r.material])return materials[r.material];return finishNames[r.finish]+' · '+(r.color==='white'?'белый':'цветной')+' · '+r.roll+' см'}
function breakdown(r,m){
 const text=!m.valid?'—':m.amount===null?'По согласованию':money(m.amount);
 const note=!m.valid?'Проверьте параметры комнаты':m.rate===null?fmt(m.area)+' м² · '+roomLabel(r)+' · отдельная оценка':fmt(m.area)+' м² × '+money(m.rate)+'/м² · '+roomLabel(r);
 return '<div class="est-row"><strong>'+esc(r.name)+'</strong><b>'+esc(text)+'</b><small>'+esc(note)+'</small></div>';
}
function summary(data){const models=data.map(parseRoom);return {models,valid:models.every(m=>m.valid),known:models.filter(m=>m.rate!==null).length,special:models.some(m=>m.rate===null),sum:Math.round(models.reduce((sum,m)=>sum+(m.amount??0),0)*100)/100,area:models.reduce((sum,m)=>sum+m.area,0)}}
function knownPrice(s){if(!s.known)return 'Стоимость полотна по согласованию';return (s.special?'Известная часть стоимости: ':'По базовым ставкам: ')+money(s.sum)}
function projectOptions(p=projectDefaults){
 const items=[];const put=(key,label,qty)=>items.push({key:'project_'+key,label,qty,roomName:'Весь объект'});
 if(p.travel==='outside')put('travel','Выезд за город',p.km.trim()?p.km+' км от города':'расстояние уточняется');
 if(p.access!==projectDefaults.access)put('access','Доступ к объекту',p.access);
 if(p.timing!==projectDefaults.timing)put('timing','Срок и время работ',p.timing);
 return items;
}
function projectValid(p){return p.travel!=='outside'||!p.km.trim()||decimal(p.km,0,5000)!==null}
function announce(t){el('announcement').textContent=t}
if(new URLSearchParams(location.search).get('primer')==='potolki-house'){el('attribution').textContent=el('signature').textContent='Демо Романа для Potolki-House';document.title='Проект потолка · Демо Романа для Potolki-House'}
const current=()=>rooms.find(r=>r.id===active);
function draw(room,m) {
 const canvas=el('plan'),ctx=canvas.getContext('2d');if(!ctx)return;
 const box=canvas.getBoundingClientRect(),cw=box.width,ch=box.height;if(!cw||!ch)return;
 const dpi=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(cw*dpi);canvas.height=Math.round(ch*dpi);ctx.setTransform(dpi,0,0,dpi,0,0);
 ctx.clearRect(0,0,cw,ch);ctx.fillStyle='#24342e';ctx.fillRect(0,0,cw,ch);
 for(let x=7;x<cw;x+=14){for(let y=7;y<ch;y+=14){ctx.fillStyle='#46534c';ctx.fillRect(x,y,1,1)}}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='12px system-ui';
 if(!m.valid){ctx.fillStyle='#dde5da';ctx.fillText('Проверьте параметры комнаты',cw/2,ch/2);return}
 const scale=Math.min((cw-82)/m.l,(ch-57)/m.w),w=m.l*scale,h=m.w*scale;
 const x=(cw-w)/2+7,y=(ch-h)/2+3,cl=m.cl*scale,cut=m.cw*scale;
 function line(x1,y1,x2,y2,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 const poly=[[x,y],[x+w-cl,y],...(cl?[[x+w-cl,y+cut],[x+w,y+cut]]:[]),[x+w,y+h],[x,y+h]];
 if(!cl)poly.splice(2,0,[x+w,y]);
 ctx.beginPath();poly.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle='#344b3f';ctx.fill();ctx.strokeStyle='#dce7d7';ctx.lineWidth=1.9;ctx.stroke();
 // Маркировка размера вынесена за контур.
 line(x,y-12,x+w,y-12,'#8f9e92');[x,x+w].forEach(a=>line(a-2,y-9,a+2,y-15,'#b4c2b4'));
 line(x-13,y,x-13,y+h,'#8f9e92');[y,y+h].forEach(b=>line(x-16,b+2,x-10,b-2,'#b4c2b4'));
 function badge(label,a,b,vertical=false){ctx.save();ctx.translate(a,b);if(vertical)ctx.rotate(-Math.PI/2);const width=ctx.measureText(label).width+7;ctx.fillStyle='#26362f';ctx.fillRect(-width/2,-7,width,14);ctx.fillStyle='#e6eae2';ctx.fillText(label,0,0);ctx.restore()}
 badge(fmt(m.l)+' м',x+w/2,y-12);badge(fmt(m.w)+' м',x-13,y+h/2,true);
 const cols=Math.min(room.spots||1,Math.max(1,Math.ceil(Math.sqrt((room.spots||1)*m.l/m.w))));const rowsN=Math.ceil(room.spots/cols);
 function point(px,py,kind){let a=px,b=py;if(cl&&a>x+w-cl-3&&b<y+cut+3){a=x+(a-x)*(w-cl)/w;b=y+(b-y)*(h-cut)/h+cut}const size=Math.max(1,Math.min(4,w/15,h/15));ctx.strokeStyle=kind==='spot'?'#f2cd9e':'#f3b47e';ctx.fillStyle='#f5c88c';ctx.lineWidth=1.5;if(kind==='spot'){ctx.beginPath();ctx.arc(a,b,size,0,2*Math.PI);ctx.stroke();ctx.beginPath();ctx.arc(a,b,size*.37,0,2*Math.PI);ctx.fill()}else{line(a-size,b-size,a+size,b+size,'#ffd7a8',1.8);line(a+size,b-size,a-size,b+size,'#ffd7a8',1.8)}}
 for(let i=0;i<room.spots;i++){let px,py;if(room.layout==='edge'){const ang=(i+.5)*2*Math.PI/room.spots-Math.PI/2;const vx=Math.cos(ang),vy=Math.sin(ang);const f=.36/Math.max(Math.abs(vx),Math.abs(vy));px=x+w*(.5+f*vx);py=y+h*(.5+f*vy)}else{const row=Math.floor(i/cols),count=Math.min(cols,room.spots-row*cols);px=x+w*((i%cols+1)/(count+1));py=y+h*((row+1)/(rowsN+1))}point(px,py,'spot')}
 for(let i=0;i<room.lamps;i++)point(x+w*(i+1)/(room.lamps+1),y+h*.53,'lamp');
 canvas.setAttribute('aria-label',room.name+' · '+fmt(m.area)+' м² · '+room.spots+' точечных светильников · '+room.lamps+' люстр');
}
function showStep(value){step=value;all('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.step===value)));for(const s of ['geometry','fabric','light'])el('pane-'+s).hidden=s!==value}
function renderTabs(){el('room-tabs').innerHTML=rooms.map((r,i)=>'<button type="button" data-room="'+r.id+'" aria-pressed="'+(r.id===active)+'">'+(i+1)+'. '+esc(r.name)+'</button>').join('');el('remove-room').hidden=rooms.length===1;el('add-room').disabled=rooms.length>=20}
function fillEditor(){const r=current();[...inputKeys,...selects].forEach(k=>el(k).value=r[k]);checks.forEach(k=>el(k).checked=r[k]);el('room-name').value=r.name;renderTabs();refresh()}
function refresh(){
 const r=current(),data=summary(rooms),m=parseRoom(r);
 const names={length:'Длина',width:'Ширина',cutL:'Длина выреза',cutW:'Ширина выреза',height:'Высота',extra:'Дополнительные углы',cornice:'Ниша карниза',track:'Трек',strip:'Подсветка'};
 const errText='Проверьте поля: '+[...new Set(m.bad)].map(k=>names[k]||k).join(', ')+'. '+(m.bad.some(k=>k==='cutL'||k==='cutW')?'Вырез должен быть меньше комнаты.':'Допускаются положительные размеры до 100 м; количество углов — целое число.');
 el('dims-error').hidden=m.valid;el('dims-error').textContent=errText;el('cut-inputs').hidden=r.shape!=='el';
 inputKeys.filter(k=>k!=='remarks').forEach(k=>el(k).setAttribute('aria-invalid',String(m.bad.includes(k))));
 el('standard-fabric').hidden=m.rate===null;el('room-rate').textContent=m.rate===null?'Индивидуальная оценка':money(m.rate)+'/м²';el('plan-room').textContent=r.name;
 el('perimeter').textContent=m.valid?'Периметр '+fmt(m.per)+' м · '+m.angles+' угл.':'—';
 Object.keys(fittings).forEach(k=>{el(k+'-count').textContent=r[k];el(k+'-minus').disabled=r[k]<=0;el(k+'-plus').disabled=r[k]>=fittings[k][2]});
 all('[data-finish]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.finish===r.finish)));
 el('line-items').innerHTML=rooms.map((room,i)=>breakdown(room,data.models[i])).join('');
 el('km-field').hidden=project.travel!=='outside';el('km-error').hidden=projectValid(project);el('km').setAttribute('aria-invalid',String(!projectValid(project)));
 const objectOpts=projectOptions(project);
 const manual=rooms.map((room,i)=>{if(!data.models[i].valid)return '';const vals=lineExtras(room,data.models[i]);return vals.length?'<strong>'+esc(room.name)+'</strong><ul class="manual-list">'+vals.map(s=>'<li>'+esc(s.label)+' · '+esc(s.qty)+'</li>').join('')+'</ul>':''}).join('')+(objectOpts.length?'<strong>Весь объект</strong><ul class="manual-list">'+objectOpts.map(o=>'<li>'+esc(o.label)+' · '+esc(o.qty)+'</li>').join('')+'</ul>':'');
 el('manual-items').innerHTML=manual||'<p class="note">Дополнительные опции не выбраны.</p>';
 el('scope').textContent=rooms.length+' пом.'+(data.valid?' · '+fmt(data.area)+' м²':'');
 el('subtotal-label').textContent=data.special?'Известная часть стоимости':'По базовым ставкам';el('total').classList.toggle('pending',!data.known);el('total').textContent=!data.valid?'—':data.known?money(data.sum):'Индивидуальная оценка';
 el('create').disabled=!data.valid||!projectValid(project);el('create').title=data.valid?'':'Проверьте параметры помещений';draw(r,m);
}
el('finish-options').innerHTML=Object.keys(finishNames).map(k=>'<button type="button" data-finish="'+k+'"><i class="sw '+k+'"></i>'+finishNames[k]+'</button>').join('');
el('counters').innerHTML=Object.keys(fittings).map(k=>'<div class="counter"><span>'+fittings[k][0]+'</span><div class="count-control"><button type="button" id="'+k+'-minus" data-counter="'+k+'" data-add="-1" aria-label="Уменьшить: '+fittings[k][0]+'">−</button><output id="'+k+'-count"></output><button type="button" id="'+k+'-plus" data-counter="'+k+'" data-add="1" aria-label="Увеличить: '+fittings[k][0]+'">+</button></div></div>').join('');
for(const k of ['travel','km','access','timing'])el(k).addEventListener(k==='km'?'input':'change',()=>{project[k]=el(k).value;refresh()});
for(const k of inputKeys)el(k).addEventListener('input',()=>{current()[k]=el(k).value;refresh()});
for(const k of selects)el(k).addEventListener('change',()=>{current()[k]=el(k).value;refresh()});
for(const k of checks)el(k).addEventListener('change',()=>{current()[k]=el(k).checked;refresh()});
el('room-name').addEventListener('change',()=>{current().name=el('room-name').value;renderTabs();refresh()});
el('room-tabs').addEventListener('click',e=>{const target=e.target.closest('[data-room]');if(target){active=Number(target.dataset.room);fillEditor()}});
all('[data-step],[data-next]').forEach(b=>b.addEventListener('click',()=>showStep(b.dataset.step||b.dataset.next)));
all('[data-finish]').forEach(b=>b.addEventListener('click',()=>{current().finish=b.dataset.finish;refresh()}));
all('[data-counter]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.counter;current()[k]=Math.max(0,Math.min(fittings[k][2],current()[k]+Number(b.dataset.add)));refresh()}));
el('add-room').addEventListener('click',()=>{if(rooms.length>=20)return;const r=newRoom(rooms.length);rooms.push(r);active=r.id;showStep('geometry');fillEditor();announce('Добавлена комната '+r.name)});
el('remove-room').addEventListener('click',()=>{if(rooms.length<2)return;const index=rooms.findIndex(r=>r.id===active);rooms.splice(index,1);active=rooms[Math.min(index,rooms.length-1)].id;fillEditor()});
if('ResizeObserver' in window)new ResizeObserver(()=>draw(current(),parseRoom(current()))).observe(el('plan').parentElement);else window.addEventListener('resize',refresh);
function projectNote(list,object=projectDefaults){
 const data=summary(list);if(!data.valid||!projectValid(object))return '';
 const objectOpts=projectOptions(object);
 return list.map((r,i)=>{const m=data.models[i];const opt=lineExtras(r,m).map(x=>x.key.endsWith('_remarks')?'Особенности объекта отмечены':x.label+' '+x.qty);return r.name+' · '+fmt(m.l)+' × '+fmt(m.w)+' м · '+fmt(m.area)+' м² · '+m.angles+' угл.\n'+roomLabel(r)+' · '+(m.amount===null?'по согласованию':money(m.amount))+'\nВысота '+fmt(m.height)+' м · '+r.wall+' · '+r.edge+(opt.length?'\nК уточнению: '+opt.join(', '):'')}).join('\n\n')+(objectOpts.length?'\n\nОбъект: '+objectOpts.map(x=>x.label+' · '+x.qty).join(', '):'')+'\n\n'+knownPrice(data)+'. Итоговую цену подтверждает компания.';
}
window.getDemoEstimateSummary=()=>projectNote(rooms,project);
function createTicket(id,roomList,sample=false,object=projectDefaults){
 const clean=JSON.parse(JSON.stringify(roomList));
 return {id,created:Date.now(),status:stages[0],rooms:clean,object:{...object},manual:[...clean.flatMap(r=>lineExtras(r,parseRoom(r)).map(x=>({...x,roomName:r.name}))),...projectOptions(object)],prices:{},discount:'',sample};
}
function ticketCode(t){return t.sample?'Образец':'Проект '+t.id}
function ticketTime(t){return t.sample?'Пример сценария':new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(t.created)}
const sampleTicket=createTicket('example',[rooms[0]],true);
function setDesk(open,scroll=true){
 el('customer').hidden=open;el('manager').hidden=!open;
 el('nav-project').setAttribute('aria-pressed',String(!open));el('nav-desk').setAttribute('aria-pressed',String(open));
 if(open){if(!selected)selected=tickets[0]?.id||'';renderDesk()}else refresh();
 if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
el('nav-project').addEventListener('click',()=>setDesk(false));el('nav-desk').addEventListener('click',()=>setDesk(true));el('back-project').addEventListener('click',()=>setDesk(false));
el('create').addEventListener('click',()=>{
 if(!summary(rooms).valid||!projectValid(project))return;
 const seq=tickets.reduce((max,t)=>Math.max(max,Number(t.id)||0),0)+1;
 const ticket=createTicket(String(seq).padStart(3,'0'),rooms,false,project);tickets.unshift(ticket);selected=ticket.id;writeTickets();setDesk(true);announce('Демозаявка создана в кабинете менеджера')
});
function activeTicket(){return selected==='example'?sampleTicket:tickets.find(t=>t.id===selected)}
function deskRows(t){
 return t.rooms.map(r=>{const m=parseRoom(r);const desc=(r.shape==='el'?'Г-образная':'Прямоугольная')+' · '+fmt(m.l)+' × '+fmt(m.w)+' м · периметр '+fmt(m.per)+' м · '+m.angles+' угл. · высота '+fmt(m.height)+' м. Крепление: '+r.wall+'. Примыкание: '+r.edge+'.';return breakdown(r,m)+'<p class="note room-spec">'+esc(desc)+'</p>'}).join('');
}
function ticketTotals(t){
 const data=summary(t.rooms),base=data.sum;
 const validations=t.manual.map(s=>({key:s.key,value:String(t.prices?.[s.key]??'').trim()}));
 const invalid=validations.filter(x=>x.value&&decimal(x.value,0,10000000)===null).length>0;
 const sum=validations.reduce((n,s)=>n+(decimal(s.value,0,10000000)||0),0);
 const missing=validations.filter(x=>x.value==='').length;
 const d=t.discount===''||t.discount===undefined?0:decimal(t.discount,0,100);
 const anyPrice=data.known>0||validations.some(v=>v.value!==''&&decimal(v.value,0,10000000)!==null);
 return {anyPrice,valid:!invalid&&d!==null,amount:Math.round((base+sum)*(1-(d||0)/100)*100)/100,missing};
}
function updateCalculated(t){
 const val=ticketTotals(t);el('desk-total').textContent=!val.valid?'—':val.anyPrice?money(val.amount):'Индивидуальная оценка';
 el('desk-status').textContent=!val.valid?'Проверьте доплаты и скидку.':val.missing?'Позиции без оценки: '+val.missing+'. Сумма учитывает заполненные доплаты.':'Учтены введённые менеджером доплаты и скидка.';
 el('telegram').textContent=(t.sample?'Пример заявки':'Новая демозаявка '+t.id)+'\n'+t.rooms.map(r=>r.name+' · '+fmt(parseRoom(r).area)+' м²').join('\n')+'\n'+knownPrice(summary(t.rooms))+'\nПозиции для уточнения: '+t.manual.length;
}
function renderDesk(){
 const groups=[...tickets,sampleTicket];el('requests').innerHTML=groups.map(t=>'<button type="button" class="req '+(t.sample?'req-example':'')+'" data-ticket="'+esc(t.id)+'" aria-pressed="'+(selected===t.id)+'"><b>'+esc(ticketCode(t))+'</b><span>'+esc(t.rooms.map(r=>r.name).join(', '))+'</span><small>'+esc(ticketTime(t))+' · '+esc(t.status)+'</small></button>').join('');
 const t=activeTicket(),node=el('ticket');
 if(!t){node.innerHTML='<h2 class="empty-title">Здесь появится ваш проект</h2><p class="note">Соберите комнаты в планировщике и нажмите «Создать демозаявку». Для знакомства с кабинетом можно открыть готовый образец.</p><button class="outlined" data-ticket="example" type="button">Открыть образец</button>';return}
 node.innerHTML='<div class="ticket-head"><div><small>'+esc(ticketTime(t))+'</small><h2>'+esc(ticketCode(t))+'</h2></div><label class="label">Статус<div class="select-box"><select id="desk-stage">'+stages.map(s=>'<option'+(s===t.status?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></div></label></div>'+deskRows(t)+'<h3>Согласованные позиции и доплаты</h3><p class="note">Укажите сумму за всю строку в рублях. Для специального полотна введите полную стоимость покрытия. Пустое поле оставляет позицию на уточнении.</p><div class="desk-additions">'+(t.manual.length?t.manual.map((s,i)=>'<label class="desk-price-row"><span>'+esc(s.roomName)+' · '+esc(s.label)+' · '+esc(s.qty)+'</span><input type="text" class="numeric" inputmode="decimal" maxlength="12" data-price="'+i+'" placeholder="Сумма, ₽" value="'+esc(t.prices?.[s.key]??'')+'"></label>').join(''):'<p class="note">Для этой конфигурации дополнительные работы не выбраны.</p>')+'<label class="desk-price-row"><b>Согласованная скидка, %</b><input id="discount" class="numeric" inputmode="decimal" maxlength="6" value="'+esc(t.discount||'')+'" placeholder="0"></label></div><label class="label">С учётом введённых условий</label><strong id="desk-total" class="ticket-amount"></strong><p id="desk-status" class="note"></p><h3>Пример сообщения в Telegram</h3><div id="telegram" class="telegram"></div><p class="telegram-caption">Предпросмотр. Отправку уведомлений подключают в проекте компании.</p>';
 updateCalculated(t);
}
el('manager').addEventListener('click',e=>{const b=e.target.closest('[data-ticket]');if(b){selected=b.dataset.ticket;renderDesk()}});
el('manager').addEventListener('change',e=>{const t=activeTicket();if(t&&e.target.id==='desk-stage'){t.status=e.target.value;if(!t.sample)writeTickets();renderDesk();announce('Статус сохранён')}});
el('manager').addEventListener('input',e=>{
 const t=activeTicket();if(!t)return;const field=e.target;
 if(field.matches('[data-price]')){const entry=t.manual[Number(field.dataset.price)];t.prices??={};t.prices[entry.key]=field.value;field.setAttribute('aria-invalid',String(field.value.trim()!==''&&decimal(field.value,0,10000000)===null))}
 else if(field.id==='discount'){t.discount=field.value;field.setAttribute('aria-invalid',String(field.value.trim()!==''&&decimal(field.value,0,100)===null))}
 else return;
 if(!t.sample)writeTickets();updateCalculated(t);
});
fillEditor();showStep('geometry');
