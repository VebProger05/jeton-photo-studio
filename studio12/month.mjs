import {icon} from './icons.mjs?v=studio10';
import {calendarKey, dayNames, monthName, occurs, planDay, planToday, readPlans, shiftMonth, savePlans, plansTemporary} from './planner.mjs?v=studio12';
import {holiday} from './holidays.mjs?v=studio11';

const labels={birthday:'День рождения',holiday:'Праздник',home:'Отъезд домой',task:'Задача',note:'Заметка'};
const order=Object.keys(labels);
const two=n=>String(n).padStart(2,'0');
const iso=d=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-');
function element(tag,cls,text=''){
 const n=document.createElement(tag);
 n.className=cls;
 n.textContent=text;
 return n;
}

function eventsOf(day,plans){
 const items=plans.items.filter(i=>occurs(i,day));
 if(day===plans.home)items.push({kind:'home',text:'Домой'});
 const title=holiday(day);
 if(title)items.push({kind:'holiday',text:title});
 return items.sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind)||Number(!!a.done)-Number(!!b.done));
}

function eventText(item){
 return labels[item.kind]+(item.kind==='home'?'':' · '+item.text)+(item.done?' (выполнено)':'');
}

// Only the selected date has a tab stop in the grid. Arrow keys move it and keep the mini calendar in sync.
export function renderMonth(host,{selected,move,openDay,close,write,mini,toggleMini,taskState,tell}){
 const board=element('div','mcBoard');
 const entryFocus=host.contains(document.activeElement)&&document.activeElement.id==='mcNew';
 const entryCursor=entryFocus?document.activeElement.selectionStart:null;
 const previous=host.contains(document.activeElement)?document.activeElement.dataset.monthAction:'';
 const view=element('div','mcView');
 view.innerHTML=`
  <div class="mcHead">
   <button type="button" data-month-action="mini" aria-controls="quickCalendar" aria-pressed="${mini}" aria-label="Мини-календарь">${icon('columns')}</button>
   <button type="button" data-month-action="today" title="Перейти к сегодняшней дате" aria-label="Сегодня">${icon('calendar')}<span>Сегодня</span></button>
   <button type="button" data-month-action="prev" aria-label="Предыдущий месяц" title="Предыдущий месяц">${icon('down')}</button>
   <button type="button" data-month-action="next" aria-label="Следующий месяц" title="Следующий месяц">${icon('down')}</button>
   <h2 aria-live="polite"></h2>
   <div class="mcKey"></div>
   <button type="button" data-month-action="write" aria-label="Блокнот" title="Открыть блокнот">${icon('book')}<span>Блокнот</span></button>
   <button type="button" data-month-action="close" aria-label="Вернуться к изображению" title="Вернуться к изображению">${icon('picture')}<span>К изображению</span></button>
  </div>
  <div class="mcWeek" aria-hidden="true">${dayNames}</div>
  <div class="mcGrid" role="group" aria-description="Стрелками выберите дату и нажмите Enter, чтобы открыть день."></div>
  <div class="mcAgenda" role="group" aria-label="События за месяц"></div>`;
 const action=name=>view.querySelector('[data-month-action="'+name+'"]');
 const grid=view.querySelector('.mcGrid'), agenda=view.querySelector('.mcAgenda');
 const today=planToday(),plans=readPlans(),name=monthName(selected);
 view.querySelector('h2').textContent=name;
 grid.setAttribute('aria-label',name);
 action('mini').title=mini?'Скрыть мини-календарь':'Показать мини-календарь';
 action('mini').onclick=toggleMini;
 action('today').onclick=()=>move(today);
 const tasks=mountTasks({board,host,plans,selected,move,taskState,tell});
 for(const [label,delta] of [['prev',-1],['next',1]]){
   const next=shiftMonth(selected,delta);
   action(label).disabled=next===selected;
   action(label).onclick=()=>move(next);
 }
 action('close').onclick=()=>close();
 action('write').onclick=()=>write();
 grid.onkeydown=e=>calendarKey(e,selected,day=>{
   move(day);
   host.querySelector('.mcGrid [aria-pressed="true"]')?.focus({preventScroll:true});
 });

 const cursor=new Date(selected.slice(0,7)+'-01T12:00:00');
 const month=cursor.getMonth(),offset=(cursor.getDay()+6)%7;
 const length=new Date(cursor.getFullYear(),month+1,0).getDate();
 const weeks=Math.ceil((offset+length)/7);
 const types=new Set();
 grid.style.gridTemplateRows='repeat('+weeks+',minmax(0,1fr))';
 cursor.setDate(1-offset);
 for(let i=0;i<weeks*7;i++,cursor.setDate(cursor.getDate()+1)){
   const day=iso(cursor),outside=cursor.getMonth()!==month;
   const button=element('button','mcDay'+(outside?' mcOutside':''));
   button.type='button';
   button.tabIndex=day===selected?0:-1;
   button.dataset.monthAction='day';
   button.dataset.date=day;
   button.setAttribute('aria-pressed',String(day===selected));
   button.setAttribute('aria-haspopup','dialog');
   if(day===today)button.setAttribute('aria-current','date');
   grid.append(button);
   if(cursor.getFullYear()<1000||cursor.getFullYear()>9999){button.disabled=true;continue}
   const entries=eventsOf(day,plans);
   const label=[planDay(day),...entries.map(eventText)].join('\n');
   button.title=label;
   button.setAttribute('aria-label',label);
   button.onclick=()=>openDay(day);
   const number=element('time','mcNumber',String(cursor.getDate()));
   number.dateTime=day;
   button.append(number);
   if(!entries.length)continue;

   const dots=element('span','mcDots');
   for(const kind of new Set(entries.map(i=>i.kind))){
     dots.append(element('i','mc-'+kind));
     types.add(kind);
   }
   button.append(dots);
   // Keep one task within dragging reach even on a busy holiday.
   const task=entries.find(i=>i.kind==='task');
   const visible=task?[task,...entries.filter(i=>i!==task)]:entries;
   for(const item of visible.slice(0,2)){
     const badge=element('span','mcEvent mc-'+item.kind+(item.done?' mcDone':''),item.text);
     if(item.kind==='task')tasks.bind(badge,item);
     button.append(badge);
   }
   if(entries.length>1)button.append(element('span','mcMore','+'+(entries.length-1)));
   if(entries.length>2)button.append(element('span','mcExtra','+'+(entries.length-2)));

   // A phone has space for indicators on the day and a separate list of readable names.
   if(!outside){
     for(const item of entries){
       const chip=element('button','mcItem mc-'+item.kind+(item.done?' mcDone':''));
       chip.type='button';
       chip.setAttribute('aria-haspopup','dialog');
       chip.setAttribute('aria-label',planDay(day)+', '+eventText(item));
       chip.title=chip.getAttribute('aria-label');
       chip.dataset.date=day;
       chip.append(element('span','mcItemDate',cursor.toLocaleDateString('ru-RU',{month:'short',day:'numeric'})),element('span','mcItemName',item.text));
       if(item.kind==='task')tasks.bind(chip,item);else chip.onclick=()=>openDay(day);
       agenda.append(chip);
     }
   }
 }
 const key=view.querySelector('.mcKey');
 for(const kind of order){
   if(types.has(kind))key.append(element('span','mc-'+kind,kind==='home'?'Домой':labels[kind]));
 }
 board.prepend(view);
 host.replaceChildren(board);
 const highlighted=agenda.querySelector('[data-date="'+selected+'"]');
 if(highlighted)requestAnimationFrame(()=>{
   if(highlighted.isConnected&&agenda.clientWidth){
     agenda.scrollLeft=highlighted.getBoundingClientRect().left-agenda.getBoundingClientRect().left+agenda.scrollLeft-6;
   }
 });
 if(entryFocus){
   const entry=board.querySelector('#mcNew');
   entry.focus({preventScroll:true});
   entry.setSelectionRange(entryCursor,entryCursor);
 }else if(previous){
   const next=previous==='day'?grid.querySelector('[aria-pressed="true"]'):action(previous);
   (next?.disabled?action('today'):next)?.focus({preventScroll:true});
 }
 return tasks.destroy;
}

// A task with an empty day is kept in the same collection as dated tasks.
// Resolve against the latest store so a second tab cannot silently move an unrelated task.
function mountTasks({board,host,plans,selected,move,taskState,tell}){
 const panel=element('section','mcTasks');
 panel.setAttribute('aria-labelledby','mcTasksTitle');
 panel.innerHTML=`
   <div class="mcTaskHead"><h3 id="mcTasksTitle">Мои задачи</h3><span class="mcCount"></span></div>
   <form id="mcAdd"><input type="text" maxlength="2000" autocomplete="off" placeholder="Новая задача" aria-label="Новая задача без даты" required id="mcNew"><button type="submit" title="Добавить задачу" aria-label="Добавить задачу">${icon('plus')}</button></form>
   <div class="mcFilters"><button type="button" data-list="inbox">Без даты</button><button type="button" data-list="month">На месяц</button></div>
   <div class="mcList"></div>
   <div class="mcHelp"></div>`;
 board.append(panel);
 const entry=panel.querySelector('input'),list=panel.querySelector('.mcList'),help=panel.querySelector('.mcHelp');
 const tabs=[...panel.querySelectorAll('[data-list]')];
 const tasks=plans.items.filter(i=>i.kind==='task');
 entry.value=taskState.draft;
 entry.oninput=()=>{taskState.draft=entry.value;entry.setCustomValidity('')};
 if(taskState.expanded===undefined)taskState.expanded=!tasks.some(i=>!i.day)&&tasks.some(i=>i.day.startsWith(selected.slice(0,7)));
 const count=tasks.filter(i=>!i.done&&(!i.day||i.day.startsWith(selected.slice(0,7)))).length;
 panel.querySelector('.mcCount').textContent=count>99?'99+':count;
 panel.querySelector('.mcCount').title='Открытые задачи без даты и на этот месяц';
 const fail=()=>tell('Задача изменилась в другой вкладке. Проверьте список.');
 function save(data){
   if(!savePlans(data))tell('Записи останутся доступны до обновления страницы.');
 }
 function mutate(item,patch){
   const data=readPlans();
   const index=plans.items.indexOf(item);
   if(index<0||JSON.stringify(data.items[index])!==JSON.stringify(item))return fail();
   if(patch)Object.assign(data.items[index],patch);
   else data.items.splice(index,1);
   save(data);
   return true;
 }
 function reschedule(item,day,edits={}){
   if(day&&(!/^\d{4}-\d\d-\d\d$/.test(day)||day<'1000-01-01'||iso(new Date(day+'T12:00:00'))!==day))return;
   // After dropping one item, keep the remaining unscheduled tasks within reach.
   taskState.expanded=!!day&&(taskState.expanded||!tasks.some(i=>i!==item&&!i.day&&!i.done));
   if(mutate(item,{...edits,day})&&day&&day.slice(0,7)!==selected.slice(0,7))move(day);
 }
 panel.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   const text=entry.value.trim();
   if(!text){entry.setCustomValidity('Введите текст задачи.');entry.reportValidity();return}
   taskState.draft='';taskState.expanded=false;
   const data=readPlans();
   data.items.unshift({kind:'task',text,day:'',done:false});
   save(data);
   host.querySelector('#mcNew')?.focus({preventScroll:true});
 };
 function edit(item){
   const dialog=element('dialog','mcTaskDialog');
   dialog.setAttribute('aria-labelledby','mcEditTitle');
   dialog.innerHTML=`
   <form>
    <div><h3 id="mcEditTitle">Задача</h3><button type="button" class="mcCancel" aria-label="Закрыть">${icon('close')}</button></div>
    <textarea rows="3" required maxlength="2000" aria-label="Текст задачи" autofocus></textarea>
    <label for="mcDate">Когда выполнить</label>
    <div><input type="date" min="1000-01-01" max="9999-12-31" id="mcDate"><button type="button" class="mcUndate">Без даты</button></div>
    <label><input type="checkbox">Выполнено</label>
    <div><button type="button" class="mcRemove" title="Удалить задачу" aria-label="Удалить задачу">${icon('trash')}</button><button type="submit">Сохранить</button></div>
   </form>`;
   document.body.append(dialog);
   const form=dialog.querySelector('form'),text=form.querySelector('textarea'),date=form.querySelector('#mcDate'),done=form.querySelector('[type=checkbox]');
   date.value=item.day;text.value=item.text;done.checked=!!item.done;
   text.oninput=()=>text.setCustomValidity('');
   form.querySelector('.mcCancel').onclick=()=>dialog.close();
   form.querySelector('.mcUndate').onclick=()=>{date.value='';date.focus()};
   form.querySelector('.mcRemove').onclick=()=>{
     if(!confirm('Удалить эту задачу?'))return;
     dialog.close();mutate(item,null);
   };
   form.onsubmit=e=>{
     e.preventDefault();
     const value=text.value.trim();
     if(!value){text.setCustomValidity('Введите текст задачи.');text.reportValidity();return}
     dialog.close();
     reschedule(item,date.value,{text:value,done:done.checked});
   };
   dialog.onclose=()=>dialog.remove();
   dialog.showModal();
 }
 let dragging,drop;
 const controller=new AbortController(),stage=host.closest('#stage');
 function clean(){
   dragging=null;drop?.classList.remove('mcTarget');drop=null;
   stage.classList.remove('mcDragging');
 }
 function bind(node,item){
   node.draggable=true;
   node.title=item.text+' · Нажмите, чтобы изменить дату';
   node.ondragstart=e=>{
     e.dataTransfer.effectAllowed='move';
     e.dataTransfer.setData('application/x-vahta-task','move');
     dragging=item;
     stage.classList.add('mcDragging');
   };
   node.ondragend=clean;
   node.onclick=e=>{e.stopPropagation();edit(item)};
 }
 const target=e=>e.target.closest('.mcDay:enabled,.qaGrid button:enabled,.mcTasks');
 stage.addEventListener('dragover',e=>{
   if(!dragging)return;
   const hit=target(e);
   if(drop!==hit){drop?.classList.remove('mcTarget');drop=hit;hit?.classList.add('mcTarget')}
   if(hit){e.preventDefault();e.dataTransfer.dropEffect='move'}
 },{signal:controller.signal});
 stage.addEventListener('drop',e=>{
   if(!dragging)return;
   e.preventDefault();
   const hit=target(e),source=dragging;
   clean();
   if(hit)reschedule(source,hit.dataset.date||hit.dataset.day||'');
 },{signal:controller.signal});
 function renderList(){
   const dated=taskState.expanded;
   tabs.forEach(tab=>tab.setAttribute('aria-pressed',String((tab.dataset.list==='month')===dated)));
   const shown=tasks.filter(i=>dated?i.day.startsWith(selected.slice(0,7)):!i.day)
     .sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.day.localeCompare(b.day));
   list.replaceChildren();
   help.textContent=plansTemporary()?'Задачи доступны до перезагрузки страницы.':dated?'Верните задачу сюда с календаря, чтобы снять срок.':'Перетащите задачу на дату или нажмите на неё.';
   if(!shown.length){
     const empty=element('div','mcEmpty');
     empty.innerHTML=icon('check');
     empty.append(element('span','',dated?'На этот месяц задач нет':'Нет задач без даты'));
     list.append(empty);
   }
   for(const item of shown){
     const row=element('div','mcRow');
     const check=element('input','');
     check.type='checkbox';check.checked=!!item.done;
     check.setAttribute('aria-label','Выполнено, '+item.text);
     check.onchange=()=>mutate(item,{done:check.checked});
     const label=element('button','mcTaskLabel');
     label.type='button';label.setAttribute('aria-haspopup','dialog');
     if(dated)label.append(element('time','',new Date(item.day+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'short'})));
     label.append(element('span',item.done?'mcDone':'',item.text));
     row.append(check,label);
     bind(row,item);
     check.onclick=e=>e.stopPropagation();
     list.append(row);
   }
 }
 for(const tab of tabs)tab.onclick=()=>{taskState.expanded=tab.dataset.list==='month';renderList();list.scrollTop=0};
 renderList();
 return {bind,destroy(){clean();controller.abort()}};
}
