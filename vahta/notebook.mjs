import {icon} from './icons.mjs?v=studio10';
import {occurs,planDay,planToday,plansTemporary,readPlans,savePlans} from './planner.mjs?v=studio11';

const LIMIT=2000;
const dateOf=day=>new Date(day+'T12:00:00');
function adjacent(day,offset){
 const d=dateOf(day);
 d.setDate(d.getDate()+offset);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}

// Ordinary notes in the planner are independent of the notebook page for that day.
export function renderNotebook(host,{selected,move,openDay,close,calendar}){
 const root=document.createElement('section');
 root.className='nbSheet';
 root.setAttribute('aria-label','Блокнот');
 root.innerHTML=`
  <div class="nbBar">
   <h2>${icon('book')}Блокнот</h2>
   <div class="nbDate">
    <button type="button" id="nbPrev" title="Предыдущий день" aria-label="Предыдущий день">${icon('down')}</button>
    <time id="nbDate" aria-live="polite" tabindex="-1"></time>
    <button type="button" id="nbNext" title="Следующий день" aria-label="Следующий день">${icon('down')}</button>
   </div>
   <div class="nbTools">
    <button type="button" id="nbToday" aria-label="Сегодня" title="Сегодня">Сегодня</button>
    <button type="button" id="nbCalendar" title="Мой календарь" aria-label="Мой календарь">${icon('calendar')}<span>Мой календарь</span></button>
    <button type="button" id="nbClose" title="Вернуться к изображению" aria-label="Вернуться к изображению">${icon('picture')}<span>К изображению</span></button>
   </div>
  </div>
  <textarea id="nbText" rows="3" maxlength="${LIMIT}" aria-describedby="nbStatus" placeholder="Запишите, что важно. Например, забрать чертежи перед сменой." spellcheck="true"></textarea>
  <div class="nbFoot">
   <span id="nbStatus" role="status"></span>
   <span id="nbCounter" hidden></span>
   <button type="button" id="nbEntries" aria-haspopup="dialog">Записи дня<span></span></button>
   <button type="button" id="nbClear"></button>
  </div>`;
 host.replaceChildren(root);
 const $=id=>root.querySelector('#nb'+id);
 const text=$('Text'),status=$('Status'),counter=$('Counter'),clear=$('Clear');
 const date=$('Date'),dateText=planDay(selected);
 date.dateTime=selected;
 date.textContent=dateText;
 text.setAttribute('aria-label','Заметка на '+dateText);
 const page=data=>data.items.find(i=>i.day===selected&&i.kind==='note'&&i.notebook===true);
 let baseline='',removed='',saving=false,secondary=false;
 function changeDay(id,day){
   move(day);
   // Retain keyboard navigation when the caller rebuilds the panel.
   const next=host.querySelector('#nb'+id);
   if(next&&!next.disabled)next.focus({preventScroll:true});
 }
 $('Prev').disabled=selected==='1000-01-01';
 $('Next').disabled=selected==='9999-12-31';
 $('Prev').onclick=()=>changeDay('Prev',adjacent(selected,-1));
 $('Next').onclick=()=>changeDay('Next',adjacent(selected,1));
 $('Today').onclick=()=>changeDay('Date',planToday());
 $('Today').disabled=selected===planToday();
 $('Calendar').onclick=()=>calendar();
 $('Close').onclick=()=>close();
 $('Entries').onclick=()=>openDay(selected);

 function show(data,message=''){
   const initial=baseline?'Сохранено в этом браузере':'Автосохранение в этом браузере';
   const warning=plansTemporary();
   const value=warning?'Запись доступна до перезагрузки':message||(secondary?'Другая версия в записях дня':initial);
   if(status.textContent!==value)status.textContent=value;
   status.classList.toggle('nbWarning',warning);
   const count=data.items.filter(i=>occurs(i,selected)).length;
   $('Entries').querySelector('span').textContent=count?' · '+count:'';
   counter.hidden=text.value.length<LIMIT-200;
   counter.textContent=text.value.length+' / '+LIMIT;
   counter.classList.toggle('nbWarning',text.value.length===LIMIT);
   clear.disabled=!baseline&&!removed;
   const action=removed?'Восстановить запись':'Очистить запись';
   if(clear.title!==action){
     clear.title=action;
     clear.setAttribute('aria-label',action);
     clear.innerHTML=icon(removed?'undo':'trash')+'<span>'+(removed?'Вернуть':'Очистить')+'</span>';
   }
 }
 function refresh(){
   if(saving)return;
   const data=readPlans();
   const current=page(data)?.text||'';
   if(current!==baseline){
     // A remote update must not steal the caret or replace a line mid-typing.
     if(document.activeElement===text){
       show(data,'Запись изменена в другой вкладке');
       return;
     }
     removed='';
     secondary=false;
     baseline=current;
     text.value=current;
   }
   show(data);
 }
 function save(){
   const value=text.value.trim()?text.value:'';
   if(value===baseline)return;
   const data=readPlans(),current=page(data);
   // Re-read before each write. Preserve a concurrent edit as a separate
   // planner note, instead of overwriting someone else's version of the page.
   if(current&&current.text!==baseline&&current.text!==value){
     delete current.notebook;
     secondary=true;
   }
   if(!value){
     removed=baseline;
     if(current?.notebook)data.items=data.items.filter(i=>i!==current);
   }else{
     removed='';
     if(current?.notebook)current.text=value;
     else data.items.unshift({kind:'note',notebook:true,day:selected,text:value});
   }
   baseline=value;
   saving=true;
   try{savePlans(data)}finally{saving=false}
   show(data);
 }
 clear.onclick=()=>{
   text.value=removed||'';
   save();
   text.focus({preventScroll:true});
 };
 text.oninput=save;
 text.onpaste=e=>{
   const pasted=e.clipboardData?.getData('text/plain');
   if(pasted&&text.value.length-text.selectionEnd+text.selectionStart+pasted.replace(/\r\n?/g,'\n').length>LIMIT){
     e.preventDefault();
     status.textContent='Сократите текст до '+LIMIT+' знаков для вставки';
     status.classList.add('nbWarning');
   }
 };
 text.onblur=refresh;
 text.onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
     e.preventDefault();
     save();
     refresh();
   }
 };
 const events=new AbortController();
 for(const name of ['storage','vahta-plans','focus'])window.addEventListener(name,refresh,{signal:events.signal});
 refresh();
 return ()=>events.abort();
}
