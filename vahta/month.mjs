import {icon} from './icons.mjs?v=studio10';
import {calendarKey, dayNames, monthName, occurs, planDay, planToday, readPlans, shiftMonth} from './planner.mjs?v=studio11';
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
export function renderMonth(host,{selected,move,openDay,close,write}){
 const previous=host.contains(document.activeElement)?document.activeElement.dataset.monthAction:'';
 const view=element('div','mcView');
 view.innerHTML=`
  <div class="mcHead">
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
 action('today').onclick=()=>move(today);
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
   for(const item of entries.slice(0,2)){
     button.append(element('span','mcEvent mc-'+item.kind+(item.done?' mcDone':''),item.text));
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
       chip.onclick=()=>openDay(day);
       agenda.append(chip);
     }
   }
 }
 const key=view.querySelector('.mcKey');
 for(const kind of order){
   if(types.has(kind))key.append(element('span','mc-'+kind,kind==='home'?'Домой':labels[kind]));
 }
 host.replaceChildren(view);
 const highlighted=agenda.querySelector('[data-date="'+selected+'"]');
 if(highlighted)requestAnimationFrame(()=>{
   if(highlighted.isConnected&&agenda.clientWidth){
     agenda.scrollLeft=highlighted.getBoundingClientRect().left-agenda.getBoundingClientRect().left+agenda.scrollLeft-6;
   }
 });
 if(previous){
   const next=previous==='day'?grid.querySelector('[aria-pressed="true"]'):action(previous);
   (next?.disabled?action('today'):next)?.focus({preventScroll:true});
 }
}
