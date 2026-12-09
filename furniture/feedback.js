(() => {
  'use strict';
  const isCeiling = /потол/i.test(document.title) || location.hostname.includes('ceiling');
  const section = document.createElement('section');
  section.id = 'feedback';
  section.setAttribute('aria-label', 'Обратная связь');
  const footer = document.querySelector('body > footer, main > footer, footer');
  if (footer) footer.before(section); else document.body.append(section);
  const root = section.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{display:block;scroll-margin-top:84px;background:var(--fb-bg);color:var(--fb-ink);font:400 16px/1.55 Inter,system-ui,sans-serif}
    *{box-sizing:border-box}p,h2{margin:0}.shell{max-width:1280px;margin:auto;padding:clamp(36px,6vw,82px) clamp(18px,5vw,76px);display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(26px,8vw,108px)}
    .intro{max-width:440px}.mark{font-size:.81rem;font-weight:650;letter-spacing:.10em;text-transform:uppercase;color:var(--fb-accent)}
    h2{font-family:var(--fb-display);font-size:clamp(2.15rem,4.8vw,4.25rem);font-weight:500;line-height:1.02;letter-spacing:-.038em;margin:12px 0 21px}
    .desc,.consent,.note{color:var(--fb-muted)}.desc{line-height:1.65;max-width:40ch}
    form{margin:0;max-width:670px;width:100%}.two{display:grid;grid-template-columns:1fr 1.25fr;gap:12px}.field{display:block;margin-bottom:15px;font-size:.875rem;font-weight:600}.field input,.field select,.field textarea{
      appearance:auto;width:100%;display:block;margin-top:6px;border:1px solid var(--fb-line);border-radius:5px;background:var(--fb-card);color:var(--fb-ink);padding:10px 12px;min-height:46px;font:400 16px/1.4 Inter,system-ui,sans-serif}
    .field textarea{resize:vertical;min-height:92px}.field input:focus,.field textarea:focus{outline:2px solid var(--fb-accent);outline-offset:2px}
    .checks{display:grid;gap:9px;margin:0 0 16px}.check{display:flex;align-items:flex-start;gap:9px;font-size:.875rem;line-height:1.45}.check input{flex:none;margin:2px 0 0;width:17px;height:17px;accent-color:var(--fb-button)}
    .bar{display:flex;align-items:center;gap:15px;flex-wrap:wrap}button{appearance:none;cursor:pointer;border:0;border-radius:5px;background:var(--fb-button);color:var(--fb-btext);font:600 .95rem Inter,system-ui,sans-serif;min-height:46px;padding:11px 19px}button:disabled{opacity:.55;cursor:progress}button:focus-visible,a:focus-visible{outline:2px solid var(--fb-accent);outline-offset:4px}
    .note{font-size:.85rem}.result{margin-top:12px;font-size:.95rem;line-height:1.5}.result:not(:empty){border-left:3px solid var(--fb-accent);padding:8px 12px}
    .honey{position:absolute;left:-9999px;opacity:0}.example{font-size:.85rem;color:var(--fb-muted);margin:0 0 12px;white-space:pre-line;max-height:12rem;overflow:auto}
    a{color:inherit}.compact{margin-top:6px}.contact-method{margin-bottom:13px}.contact-method select{max-width:21rem}.sent form{display:none}
    @media(max-width:720px){.shell{grid-template-columns:1fr;gap:22px;padding:36px 18px}.intro{max-width:100%}.two{grid-template-columns:1fr}.field{margin-bottom:12px}h2{font-size:2.45rem;margin-bottom:12px}.desc{max-width:55ch}}
  </style><div class="shell">
  <div class="intro"><p class="mark">Обратная связь</p><h2>Уточнить расчёт</h2><p class="desc">Попробуйте форму клиента на вымышленных данных. Обращение останется в этом браузере и появится в демонстрационном кабинете менеджера.</p></div>
  <div><form autocomplete="off"><label class="field contact-method">Цель обращения<select name="topic"><option>Проверить мой расчёт</option><option>Заказать обратный звонок</option><option>Уточнить стоимость дополнительной работы</option><option>Задать другой вопрос</option></select></label><div class="two"><label class="field">Имя для примера<input name="name" maxlength="80" autocomplete="off" placeholder="Например, Алексей"></label>
  <label class="field">Контакт для примера<input name="contact" maxlength="160" required autocomplete="off" placeholder="Email, телефон или @username"></label></div>
  <label class="field">Комментарий <span class="note">· по желанию</span><textarea name="message" maxlength="1600"></textarea></label>
  <div class="checks"><label class="check"><input type="checkbox" name="attach">Приложить выбранные параметры и сумму</label></div>
  <p class="example" hidden></p><div class="bar"><button type="submit">Создать демообращение</button><button type="button" class="secondary" id="sample">Подставить пример</button></div>
  </form><p class="result" role="status" aria-live="polite"></p><div class="bar" id="success-nav" hidden><button type="button" id="open-inbox">Открыть в кабинете</button><button type="button" class="secondary" id="another">Новое обращение</button></div></div></div>`;
  const palette = isCeiling
    ? {bg:'#e7e6df',ink:'#1b262b',muted:'#3e5055',accent:'#77451e',line:'#a8b2af',card:'#fffef9',button:'#263536',btext:'#fff',display:'Inter, system-ui, sans-serif'}
    : {bg:'#e5ecdf',ink:'#1a3026',muted:'#3e5548',accent:'#365a3f',line:'#a0b39f',card:'#fffef8',button:'#274a37',btext:'#fff',display:'"Cormorant Garamond", Georgia, serif'};
  Object.entries(palette).forEach(([key,value])=>section.style.setProperty('--fb-'+key,value));
  const form=root.querySelector('form'), status=root.querySelector('.result'), example=root.querySelector('.example'), f=form.elements;
  const extraStyles=document.createElement('style');extraStyles.textContent='[hidden]{display:none!important}.secondary{color:var(--fb-ink);border:1px solid var(--fb-line);background:transparent}#success-nav{margin-top:12px}';root.append(extraStyles);
  f.message.placeholder=isCeiling?'Например, сколько будет стоить ниша под карниз?':'Например, можно ли почистить диван и кресла за один выезд?';
  const namespace='roman.demo.feedback.v1.'+(isCeiling?'ceiling.':'cleaning.');
  const memory=new Map();
  const steps=['Новая','В работе','Закрыта'];
  let activeRecord='';
  const make=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
  const remember=r=>{memory.set(r.id,r);try{localStorage.setItem(namespace+r.id,JSON.stringify(r));return true}catch{return false}};
  const records=()=>{
    const found=new Map(memory);
    try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith(namespace))continue;try{const r=JSON.parse(localStorage.getItem(key));if(r&&typeof r.id==='string'&&typeof r.contact==='string'&&typeof r.topic==='string'&&steps.includes(r.stage)&&Number.isFinite(r.when))found.set(r.id,r)}catch{}}}catch{}
    return [...found.values()].sort((a,b)=>b.when-a.when);
  };
  const manager=document.querySelector(isCeiling?'#manager':'#view-manager');
  const card=document.createElement('section');card.setAttribute('aria-label','Демонстрационные обращения');card.style.cssText='display:block;margin:28px auto 48px;scroll-margin-top:84px;width:100%';
  manager?.append(card);
  const desk=card.attachShadow({mode:'open'}), css=make('style');
  css.textContent=':host{font:15px/1.5 Inter,system-ui,sans-serif;color:#20342c}*{box-sizing:border-box}main{padding:clamp(18px,3vw,32px);border:1px solid #b9c7b9;border-radius:8px;background:#f3f6ee}h2{margin:0 0 6px;font-size:clamp(1.25rem,2.5vw,1.65rem)}p{margin:4px 0 12px}details{padding:12px 0;border-top:1px solid #cbd5cb}summary{cursor:pointer;font-weight:650}small,pre{display:block;line-height:1.5}pre{font-family:inherit;white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0}label{display:inline-flex;align-items:center;gap:8px}select{font:inherit;background:white;padding:6px;border:1px solid #9cab9f;border-radius:4px}';
  desk.append(css);const panel=make('main');desk.append(panel);
  const renderDesk=()=>{
    const rows=records();panel.replaceChildren(make('h2','Обратная связь'),make('p',rows.length?'Демонстрационные обращения из этого браузера.':'Пока нет демообращений. Заполните форму обратной связи, чтобы увидеть карточку клиента.'));
    for(const r of rows){
      const item=make('details');item.open=r.id===activeRecord;
      const summary=make('summary',r.code+' · '+r.topic+' · '+r.stage);
      item.append(summary,make('small',new Date(r.when).toLocaleString('ru-RU')+' · '+(r.name||'Без имени')+' · '+r.contact));
      if(r.message)item.append(make('p',r.message));
      if(r.estimate){const quote=make('details');quote.append(make('summary','Приложенный расчёт'),make('pre',r.estimate));item.append(quote)}
      const label=make('label','Статус обращения'),select=make('select');for(const step of steps)select.append(new Option(step,step));select.value=r.stage;select.addEventListener('change',()=>{r.stage=select.value;activeRecord=r.id;remember(r);renderDesk()});label.append(select);item.append(label);panel.append(item);
    }
  };
  renderDesk();window.addEventListener('storage',e=>{if(e.key?.startsWith(namespace))renderDesk()});
  const summary=()=>typeof window.getDemoEstimateSummary==='function'?String(window.getDemoEstimateSummary()||''):'';
  f.attach.addEventListener('change',()=>{example.hidden=!f.attach.checked;if(f.attach.checked)example.textContent=summary()||'Сейчас в расчёте нет выбранных позиций.'});
  document.addEventListener('click',event=>{
    const trigger=event.target instanceof Element?event.target.closest('a[data-attach-estimate]'):null;
    if(!trigger)return;
    const current=summary();f.attach.checked=Boolean(current);example.hidden=!current;example.textContent=current;
    f.topic.selectedIndex=0;
  });
  form.addEventListener('input',()=>{status.textContent='';f.contact.setCustomValidity('')});
  root.querySelector('#sample').addEventListener('click',()=>{f.name.value='Алексей';f.contact.value='primer@example.invalid';f.topic.selectedIndex=1;f.contact.setCustomValidity('');f.message.value=isCeiling?'Хотелось бы обсудить светильники и карниз в этой комнате.':'Хочу уточнить стоимость обработки пятен на диване.';status.textContent='';});
  form.addEventListener('submit',event=>{
    event.preventDefault();if(form.hidden)return;
    const contact=f.contact.value.trim(), message=f.message.value.trim();
    const digits=contact.replace(/\D/g,'');
    const isPhone=/^\+?[\d\s().-]+$/.test(contact)&&digits.length>=7&&digits.length<=15;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)&&!/^@[A-Za-z0-9_]{4,32}$/.test(contact)&&!isPhone){
      f.contact.setCustomValidity('Введите email, телефон или имя в Telegram с @.');f.contact.reportValidity();return;
    }
    if(!form.reportValidity())return;
    const id=crypto.randomUUID(),code='ДЕМО-'+id.slice(0,6).toUpperCase();
    const persisted=remember({id,code,when:Date.now(),stage:steps[0],name:f.name.value.trim(),contact,topic:f.topic.value,message,estimate:f.attach.checked?summary():''});
    activeRecord=id;renderDesk();form.hidden=true;root.querySelector('#success-nav').hidden=false;
    status.textContent='Обращение '+code+' появилось в демонстрационном кабинете. '+(persisted?'Данные сохранены только в этом браузере.':'Данные доступны до закрытия вкладки.');
  });
  root.querySelector('#open-inbox').addEventListener('click',()=>{if(isCeiling)document.querySelector('#nav-desk').click();else location.hash='manager';requestAnimationFrame(()=>requestAnimationFrame(()=>card.scrollIntoView({block:'start'})))});
  root.querySelector('#another').addEventListener('click',()=>{form.reset();f.contact.setCustomValidity('');example.hidden=true;status.textContent='';root.querySelector('#success-nav').hidden=true;form.hidden=false;f.name.focus()});
  if(location.hash==='#feedback') requestAnimationFrame(()=>section.scrollIntoView());
})();
