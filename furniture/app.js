'use strict';
const goods = [
  {id:'sofa3', group:'sofa', name:'Трёхместный диван', price:2400, popular:true},
  {id:'chair', group:'chair', name:'Стул с мягким сиденьем', price:400, popular:true},
  {id:'arm', group:'armchair', name:'Кресло', price:700, popular:true},
  {id:'double', group:'mattress', name:'Двуспальный матрас', price:1600, popular:true},
  {id:'sofa2', group:'sofa', name:'Двухместный диван', price:2200},
  {id:'corner', group:'sofa', name:'Угловой диван', price:3200},
  {id:'module', group:'sofa', name:'Модульный диван', price:null},
  {id:'office', group:'armchair', name:'Компьютерное кресло', price:500},
  {id:'bedchair', group:'armchair', name:'Кресло-кровать', price:1500},
  {id:'backchair', group:'chair', name:'Стул с тканевой спинкой', price:400},
  {id:'single', group:'mattress', name:'Односпальный матрас', price:1100}
];
const categories = {popular:'Популярное', sofa:'Диваны', armchair:'Кресла', chair:'Стулья', mattress:'Матрасы'};
const fabrics = ['Уточнить по фото', 'Рогожка или микрофибра', 'Велюр или флок', 'Шенилл или жаккард', 'Натуральная кожа', 'Экокожа', 'Замша или нубук'];
const concerns = {stains:'Застарелые пятна',pets:'Следы животных',worn:'Засаленные участки',fold:'Чистка в разложенном виде'};
const statuses = ['Новая', 'В работе', 'Завершена'];
const initialQuantity = {sofa3:1, chair:2};
const cart = { ...initialQuantity };
const config = {fabric:fabrics[0],flags:[],seats:4,sections:2,sides:'both',cushions:0,stains:1,stainItem:'sofa3',petItem:'any',zone:'city',distance:10,comment:''};
const defaultConfig = {...config,flags:[]};
const storageKey = 'roman.cleaning.orders.v3';
const dom = id => document.getElementById(id);
const money = n => new Intl.NumberFormat('ru-RU').format(n)+' ₽';
let category = 'popular';
let selectedId = '';
let view = 'calc';
let storageOK = true;
let savedFingerprint = '';
let savedOrderId = '';
function make(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function validOrder(o) {
  return o && typeof o.id==='string' && typeof o.code==='string' && statuses.includes(o.status)
    && Number.isFinite(o.time) && o.quote && Array.isArray(o.quote.rows) && Array.isArray(o.quote.notes)
    && Array.isArray(o.quote.manual) && Number.isFinite(o.quote.total) && Number.isFinite(o.quote.floor);
}
function loadOrders() {
  try {
    const data=JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(data)?data.filter(validOrder):[];
  } catch { storageOK=false; return []; }
}
let orders=loadOrders();
function saveOrders() {
  try {localStorage.setItem(storageKey, JSON.stringify(orders));storageOK=true;}
  catch {storageOK=false;}
  dom('storage-msg').textContent = storageOK?'':'Браузер ограничил сохранение. Заявки доступны до закрытия этой страницы.';
}

function estimate(quantities, cfg) {
  const rows=[], manual=[], notes=[];
  let units=0, subtotal=0;
  const selected=goods.filter(g=>quantities[g.id]>0);
  const hasSofa=selected.some(g=>g.group==='sofa');
  const hasMattress=selected.some(g=>g.group==='mattress');
  const hasSections=selected.some(g=>['corner','module'].includes(g.id));
  for (const g of selected) {
    const count=quantities[g.id];
    const usePrice=g.id==='double' && cfg.sides!=='both'?null:g.price;
    const amount=usePrice===null?null:usePrice*count;
    rows.push({name:g.name, count, unit:usePrice, amount});
    if(amount!==null) subtotal+=amount;
    units+=count;
  }
  if (!units) return {rows,manual,notes,units:0,subtotal:0,floor:0,total:0};
  notes.push('Материал основной мебели — '+cfg.fabric.toLowerCase()+'.');
  if(cfg.comment?.trim()) notes.push('Комментарий к заказу — '+cfg.comment.trim().slice(0,450));
  if (cfg.fabric!==fabrics[0] && cfg.fabric!==fabrics[1]) manual.push('Подобрать способ обработки для обивки «'+cfg.fabric+'».');
  if (hasSections) {
    notes.push('Для углового или модульного дивана указано '+cfg.seats+' мест и '+cfg.sections+' секций на изделие.');
    manual.push('Сверить конфигурацию секций по фото и рассчитать выбранные диваны.');
  }
  if (hasMattress) {
    const sides={both:'обе стороны',one:'одна сторона',unknown:'число сторон уточнить'};
    notes.push('Матрасы — '+sides[cfg.sides]+'.');
    if(cfg.sides!=='both' && quantities.double>0) manual.push('Согласовать стоимость двуспального матраса: опубликована ставка на обе стороны.');
    if(quantities.single>0) manual.push('Уточнить, какие стороны односпального матраса входят в базовую ставку.');
  }
  if (hasSofa && cfg.cushions>0) manual.push('Дополнительные съёмные подушки — '+cfg.cushions+' шт.; оценить по размеру и обивке.');
  if (cfg.flags.includes('stains')) {
    const g=selected.find(g=>g.id===cfg.stainItem);
    const known=g?.group==='sofa';
    const amount=known?300*cfg.stains:null;
    rows.push({name:'Застарелые пятна'+(g?' · '+g.name:''),count:cfg.stains,unit:known?300:null,amount});
    if(known) {
      subtotal+=amount;
      notes.push('Застарелые пятна — '+cfg.stains+' шт. Стартовая ставка для дивана — 300 ₽ за пятно.');
    } else manual.push('Оценить обработку застарелых пятен на выбранном изделии.');
  }
  if(cfg.flags.includes('pets')) {
    const g=selected.find(g=>g.id===cfg.petItem);
    manual.push('Следы животных'+(g?' · '+g.name:'')+'. '+(g?.group==='sofa'?'При ферментной обработке следов мочи на диване надбавка от 30%. Точную сумму определит мастер.':'Способ обработки и доплату определит мастер.'));
  }
  if(cfg.flags.includes('worn')) manual.push('Оценить обработку засаленных участков.');
  if(cfg.flags.includes('fold') && hasSofa) manual.push('Уточнить площадь чистки при разложенном спальном месте.');
  if(cfg.zone==='outside') manual.push('Выезд за город · '+cfg.distance+' км. Согласовать транспортную доплату.');
  else notes.push('Выезд в черте города.');
  if(units>1) manual.push('Определить скидку за несколько изделий.');
  const floor=Math.max(0,3000-subtotal);
  return {rows,manual,notes,units,subtotal,floor,total:subtotal+floor};
}
function quoteText(q) {
  if(!q.units) return '';
  const lines=q.rows.map(item=>item.name+' × '+item.count+' — '+(item.amount===null?'индивидуальная оценка':money(item.amount)));
  if(q.floor) lines.push('До минимального выезда — '+money(q.floor));
  return ['Химчистка мебели',...lines,'Ориентир по известным позициям до скидки — '+money(q.total),...q.notes,...q.manual].join('\n');
}
window.getDemoEstimateSummary=()=>quoteText(estimate(cart,config));

function renderCategories() {
  const filters=dom('categories');
  filters.replaceChildren();
  for (const [id,label] of Object.entries(categories)) {
    const button=make('button',label,'filter');
    button.type='button';button.dataset.category=id;
    button.setAttribute('aria-pressed',String(id===category));
    filters.append(button);
  }
}
function renderProducts() {
  const products=dom('products');
  products.replaceChildren();
  for (const g of goods.filter(g=>category==='popular'?g.popular:g.group===category)) {
    const row=make('li',undefined,'product');
    const pict=make('span',undefined,'pict '+g.group);pict.setAttribute('aria-hidden','true');
    for(const cls of ['back','base','legs']) pict.append(make('i',undefined,cls));
    const image=make('img');image.alt='';image.src='assets/'+g.group+'.webp';image.decoding='async';image.loading='lazy';
    image.addEventListener('error',()=>image.remove(),{once:true});pict.append(image);
    const label=make('div');
    const price=g.price===null?'По параметрам и фото':'от '+money(g.price)+(g.id==='double'?' за обе стороны':'');
    label.append(make('div',g.name,'product-name'),make('small',price,'product-rate'));
    const control=make('div',undefined,'stepper');control.setAttribute('role','group');control.setAttribute('aria-label','Количество · '+g.name);
    control.dataset.good=g.id;
    for(const [step,sign] of [[-1,'−'],[1,'+']]) {
      const b=make('button',sign);b.type='button';b.dataset.step=String(step);
      b.setAttribute('aria-label',g.id==='chair'?(step>0?'Добавить один стул':'Убрать один стул'):((step>0?'Добавить':'Убрать')+' · '+g.name));
      control.append(b);
      if(step===-1) control.append(make('output',String(cart[g.id]||0)));
    }
    row.append(pict,label,control);products.append(row);
  }
  syncQuantities();
}
function syncQuantities() {
  for(const el of document.querySelectorAll('[data-good]')) {
    const count=cart[el.dataset.good]||0;
    el.querySelector('output').textContent=String(count);
    el.querySelector('[data-step="-1"]').disabled=count===0;
    el.querySelector('[data-step="1"]').disabled=count>=99;
  }
}
function pushRow(dl, name, value) {
  const row=make('div');row.append(make('dt',name),make('dd',value));dl.append(row);
}
function updateConditionControls() {
  const selected=goods.filter(g=>cart[g.id]>0);
  const sofa=selected.some(g=>g.group==='sofa');
  const sections=selected.some(g=>['module','corner'].includes(g.id));
  const mattress=selected.some(g=>g.group==='mattress');
  dom('seat-field').hidden=dom('section-field').hidden=!sections;
  dom('cushion-field').hidden=!sofa;
  dom('sides-field').hidden=!mattress;
  dom('size-settings').hidden=!sofa&&!mattress;
  dom('size-help').textContent=sections?'Для угловой и модульной мебели укажите число мест и секций на одном диване. Мастер проверит конфигурацию по фото.':'В этом разделе появляются параметры для выбранных изделий.';
  const fold=document.querySelector('input[value="fold"]');
  fold.closest('label').hidden=!sofa;
  if(!sofa && fold.checked){fold.checked=false;config.flags=config.flags.filter(v=>v!=='fold');}
  dom('stain-field').hidden=!config.flags.includes('stains');
  dom('pet-field').hidden=!config.flags.includes('pets');
  dom('distance-field').hidden=config.zone!=='outside';
  for (const [id,key] of [['pet-item','petItem'],['stain-item','stainItem']]) {
    const target=dom(id);
    target.replaceChildren(new Option('Уточнить по фото','any'));
    for(const g of selected) target.add(new Option(g.name,g.id));
    if (config[key]!=='any' && !selected.some(g=>g.id===config[key])) config[key]=key==='stainItem'?(selected[0]?.id??'any'):'any';
    target.value=config[key];
  }
  dom('condition-help').textContent=config.fabric==='Уточнить по фото'?'Если материал неизвестен, менеджер уточнит его по фото или ярлыку.':('В заявку будет включена обивка «'+config.fabric+'». Менеджер проверит состояние до согласования цены.');
}
function renderEstimate() {
  updateConditionControls();
  const q=estimate(cart,config);
  const lineBox=dom('estimate-lines');lineBox.replaceChildren();
  if(!q.units) lineBox.append(make('div','Добавьте мебель из каталога.','empty-line'));
  for(const line of q.rows) pushRow(lineBox,line.name+' × '+line.count,line.amount===null?'Уточнить':money(line.amount));
  if(q.floor) pushRow(lineBox,'До минимальной суммы выезда',money(q.floor));
  dom('estimate-sum').textContent=dom('mobile-sum').textContent=money(q.total);
  dom('estimate-note').textContent=q.units?(q.units>1?'Сумма по известным ставкам до скидки за комплект. Окончательную цену менеджер подтвердит по фото.':'Учтён минимальный выезд 3 000 ₽. Окончательную цену менеджер подтвердит по фото.'):'Расчёт начнётся с первого предмета.';
  dom('estimate-flags').hidden=q.manual.length===0;
  dom('flag-heading').textContent='Уточнить с менеджером ('+q.manual.length+')';
  dom('flag-list').replaceChildren(...q.manual.map(line=>make('li',line)));
  dom('create').disabled=!q.units;
}
function changeView(newView, scroll=true) {
  view=newView;
  const isManager=view==='manager';
  dom('view-manager').hidden=!isManager;dom('view-calc').hidden=isManager;
  for(const [id,selected] of [['nav-calc',!isManager],['nav-manager',isManager]]) {
    const link=dom(id);
    if(selected) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  if(isManager) renderManager();
  updateMobile();
  if(scroll) window.scrollTo({top:0,behavior:'instant'});
}
function route(scroll=true) {
  const hash=location.hash;
  if(hash==='#manager') changeView('manager',scroll);
  else if(hash==='#calc'||hash===''||hash==='#builder'||hash==='#estimate') {
    changeView('calc',scroll && hash!=='#builder' && hash!=='#estimate');
    if(scroll && (hash==='#builder'||hash==='#estimate')) requestAnimationFrame(()=>document.querySelector(hash)?.scrollIntoView());
  }
}
function updateMobile() {
  const b=dom('builder').getBoundingClientRect(), e=dom('estimate').getBoundingClientRect();
  dom('mobile-estimate').hidden=view!=='calc'||b.top>window.innerHeight*0.6||e.top<window.innerHeight*.9||b.bottom<=0;
}
function makeOrder(quote,sample=false) {
  if(!quote.units) return;
  const fingerprint=JSON.stringify(quote);
  if(!sample && fingerprint===savedFingerprint && orders.some(o=>o.id===savedOrderId)) {
    selectedId=savedOrderId;dom('filter-status').value='';location.hash='manager';return;
  }
  const highest=Math.max(0,...orders.map(o=>Number(o.code)||0));
  const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
  const order={id,code:String(highest+1).padStart(3,'0'),time:Date.now(),quote,status:statuses[0],agreed:null,sample};
  orders.unshift(order);selectedId=id;savedOrderId=id;savedFingerprint=sample?'':fingerprint;
  dom('filter-status').value='';saveOrders();
  if(location.hash==='#manager') renderManager();else location.hash='manager';
}
function renderManager() {
  dom('storage-msg').textContent=storageOK?'':'Браузер ограничил сохранение. Заявки доступны до закрытия этой страницы.';
  dom('nav-count').hidden=!orders.length;dom('nav-count').textContent=String(orders.length);
  dom('manager-empty').hidden=orders.length>0;dom('manager-work').hidden=!orders.length;
  if(!orders.length) return;
  const filtered=orders.filter(o=>!dom('filter-status').value || o.status===dom('filter-status').value);
  const order=filtered.find(o=>o.id===selectedId)||filtered[0];
  const list=dom('order-list');list.replaceChildren();
  if(!order){list.append(make('li','На этом этапе пока нет заявок.','filter-notice'));dom('detail').hidden=true;return;}
  selectedId=order.id;dom('detail').hidden=false;
  for(const o of filtered) {
    const li=make('li'), button=make('button',undefined,'order-link');
    button.type='button';button.dataset.id=o.id;button.setAttribute('aria-pressed',String(o.id===order.id));
    button.append(make('strong','Заявка № '+o.code),make('small',o.status+' · '+money(o.quote.total)));
    li.append(button);list.append(li);
  }
  const q=order.quote, detail=dom('detail');detail.replaceChildren();
  const head=make('div',undefined,'detail-head'), title=make('h2','Заявка № '+order.code);
  title.id='detail-title';head.append(title,make('span',order.status,'status'));
  const time = new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(order.time);
  detail.append(head,make('p',(order.sample?'Учебный пример':'Заявка из калькулятора')+' · '+time,'detail-blurb'));
  const lines=make('dl',undefined,'order-sums');
  for(const r of q.rows) pushRow(lines,r.name+' × '+r.count,r.amount===null?'Уточнить':money(r.amount));
  if(q.floor) pushRow(lines,'До минимальной суммы выезда',money(q.floor));
  pushRow(lines,'Ориентир до скидки',money(q.total));
  if(order.agreed!==null) pushRow(lines,'Уточнённая сумма',money(order.agreed));
  detail.append(lines,make('h3','Параметры заказа'));
  const noteList=make('ul',undefined,'quote-flags');
  noteList.append(...q.notes.map(s=>make('li',s)));detail.append(noteList);
  if(q.manual.length){
    const flags=make('ul',undefined,'quote-flags');flags.append(...q.manual.map(s=>make('li',s)));
    detail.append(make('h3','Что уточнить'),flags);
  }
  const form=make('form',undefined,'editbox');
  const statusLabel=make('label','Этап работы'), sel=make('select');sel.name='status';for(const s of statuses) sel.add(new Option(s,s));sel.value=order.status;statusLabel.append(sel);
  const priceLabel=make('label','Уточнённая сумма, ₽'), price=make('input');price.type='number';price.name='price';price.min='0';price.max='99999999';price.step='0.01';price.placeholder='После оценки';price.value=order.agreed??'';priceLabel.append(price);
  const submit=make('button','Сохранить изменения','button primary');submit.type='submit';
  const help=make('p','Изменения сохраняются в этом браузере.','edit-help');help.setAttribute('role','status');
  form.append(statusLabel,priceLabel,submit,help);detail.append(form);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    order.status=sel.value;order.agreed=price.value===''?null:Number(price.value);
    saveOrders();
    if(dom('filter-status').value && dom('filter-status').value!==order.status) dom('filter-status').value='';
    renderManager();const feedback=dom('detail').querySelector('.edit-help');feedback.textContent=storageOK?'Изменения сохранены.':'Изменения действуют до закрытия страницы.';feedback.scrollIntoView({block:'nearest'});
  });
  const tg=make('details',undefined,'tg');tg.append(make('summary','Предпросмотр уведомления в Telegram'),make('p','Пример сообщения для менеджера. Реальные уведомления подключаются в проекте компании.'),make('pre','Новая заявка № '+order.code+'\n'+quoteText(q)));detail.append(tg);
}
function positiveInt(input) {
  const n=Number(input.value);return Math.max(Number(input.min),Math.min(Number(input.max),Number.isFinite(n)?Math.round(n):Number(input.min)));
}
for(const fabric of fabrics) dom('fabric').add(new Option(fabric,fabric));
dom('categories').addEventListener('click',e=>{
  const b=e.target.closest('[data-category]');if(!b)return;
  category=b.dataset.category;
  for(const item of dom('categories').children) item.setAttribute('aria-pressed',String(item===b));
  renderProducts();
});
dom('products').addEventListener('click',e=>{
  const b=e.target.closest('[data-step]');if(!b)return;
  const id=b.closest('[data-good]').dataset.good;
  cart[id]=Math.max(0,Math.min(99,(cart[id]||0)+Number(b.dataset.step)));
  syncQuantities();renderEstimate();
});
for(const [id,key] of [['fabric','fabric'],['zone','zone'],['sides','sides'],['pet-item','petItem'],['stain-item','stainItem']]) {
  dom(id).addEventListener('change',e=>{config[key]=e.target.value;renderEstimate();});
}
for(const [id,key] of [['seats','seats'],['sections','sections'],['cushions','cushions'],['stain-count','stains'],['distance','distance']]) {
  const el=dom(id);
  el.addEventListener('input',()=>{if(el.value!=='' && el.checkValidity()){config[key]=positiveInt(el);renderEstimate();}});
  el.addEventListener('change',()=>{config[key]=positiveInt(el);el.value=String(config[key]);renderEstimate();});
}
document.querySelector('.checks').addEventListener('change',()=>{
  config.flags=Array.from(document.querySelectorAll('.checks input:checked')).map(e=>e.value);
  renderEstimate();
});
dom('order-comment').addEventListener('input',e=>{config.comment=e.target.value.slice(0,450);});
dom('create').addEventListener('click',()=>makeOrder(estimate(cart,config)));
dom('create-example').addEventListener('click',()=>makeOrder(estimate(initialQuantity,defaultConfig),true));
dom('filter-status').addEventListener('change',renderManager);
dom('order-list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;selectedId=b.dataset.id;renderManager();});
window.addEventListener('storage',e=>{if(e.key===storageKey){orders=loadOrders();if(view==='manager') renderManager();else{dom('nav-count').hidden=!orders.length;dom('nav-count').textContent=String(orders.length);}}});
window.addEventListener('hashchange',()=>route());
window.addEventListener('scroll',updateMobile,{passive:true});
window.addEventListener('resize',updateMobile);
if(new URLSearchParams(location.search).get('primer')==='kristalny-mir'){
  document.title='Химчистка мебели · Демо для «Кристального мира»';
  dom('maker').textContent='Для «Кристального мира» · Саранск';
}
dom('nav-count').hidden=!orders.length;dom('nav-count').textContent=String(orders.length);
renderCategories();renderProducts();renderEstimate();route(false);
