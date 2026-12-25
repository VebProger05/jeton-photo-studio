import {icon} from './icons.mjs?v=studio10';

import {holiday} from './holidays.mjs?v=studio11';

const key='vahta.plans.v1';
const labels={task:'Задача',note:'Заметка',birthday:'День рождения'};
const two=n=>String(n).padStart(2,'0');
const iso=d=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-');
const date=s=>new Date(s+'T12:00:00');
const today=()=>iso(new Date());
const valid=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(date(s))===s;
const fmt=(s,options)=>date(s).toLocaleDateString('ru-RU',options);
const dayName=s=>fmt(s,{day:'numeric',month:'long',year:'numeric'}).replace(/\s*г\.$/,'');
const cap=s=>s[0].toLocaleUpperCase('ru')+s.slice(1);
function daysLeft(home){
 if(!home)return '';
 // UTC midnight for calendar differences, including zones with daylight saving.
 const n=(Date.parse(home)-Date.parse(today()))/86400000;
 if(n<0)return '';
 if(!n)return 'Сегодня домой!';
 const unit=(n%100>=11&&n%100<=14)?'дней':n%10===1?'день':n%10>=2&&n%10<=4?'дня':'дней';
 return 'До дома '+n+' '+unit;
}
let memory;
function read(){
 if(memory)return memory;
 // A comparison link must never display private notes from the active profile.
 if(window!==window.top&&new URLSearchParams(location.search).has('preview'))return {home:'',items:[]};
 try{
  const p=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(p?.items))return {home:valid(p.home)?p.home:'',items:p.items.filter(i=>i&&(valid(i.day)||(i.day===''&&i.kind==='task'))&&Object.hasOwn(labels,i.kind)&&typeof i.text==='string')};
 }catch{}
 return {home:'',items:[]};
}
export function countdown(){return daysLeft(read().home)}
export const plansTemporary=()=>!!memory;
export function savePlans(data){
 try{
  localStorage.setItem(key,JSON.stringify(data));
  memory=null;
 }catch{
  memory=data;
 }
 window.dispatchEvent(new Event('vahta-plans'));
 return !memory;
}
export function occurs(i,day){
 return i.day===day || (i.kind==='birthday'&&i.day<=day&&i.day.slice(5)===day.slice(5));
}
function next(i,day){
 if(i.kind!=='birthday'||i.day>=day)return i.day;
 for(let y=+day.slice(0,4);y<10000;y++){
  const d=y+i.day.slice(4);
  if(d>=day&&valid(d))return d;
 }
 return i.day;
}
const el=(tag,cls,text='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
};
function action(title,symbol,fn){
 const b=el('button','vpAction');b.type='button';b.title=title;b.setAttribute('aria-label',title);
 b.innerHTML=icon(symbol);b.onclick=fn;return b;
}
// Both the slide-out calendar and the full planner use the same dates and
// occurrence rules. Noon avoids drift on daylight-saving boundaries.
export const planToday=today;
export const readPlans=read;
export const planDay=dayName;
export const planHome=daysLeft;
export const monthName=s=>cap(fmt(s,{year:'numeric',month:'long'}).replace(/\s*г\.$/,''));
export const dayNames='Пн Вт Ср Чт Пт Сб Вс'.split(' ').map(s=>'<span>'+s+'</span>').join('');
export function shiftMonth(selected,delta){
 const d=date(selected),last=new Date(d.getFullYear(),d.getMonth()+delta+1,0);
 last.setDate(Math.min(last.getDate(),d.getDate()));
 const result=iso(last);
 return valid(result)&&result>='1000-01-01'?result:selected;
}
export function calendarKey(event,selected,choose){
 const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];
 let target;
 if(step){
   const d=date(selected);
   d.setDate(d.getDate()+step);
   target=iso(d);
 }else if(event.key==='PageUp'||event.key==='PageDown'){
   target=shiftMonth(selected,event.key==='PageUp'?-1:1);
 }else return;
 event.preventDefault();
 if(valid(target)&&target>='1000-01-01')choose(target);
}
export function drawMonth(grid,selected,data,choose,allWeeks=false){
 const d=date(selected),month=d.getMonth(),now=today();
 d.setDate(1);
 const count=allWeeks?42:Math.ceil(((d.getDay()+6)%7+new Date(d.getFullYear(),month+1,0).getDate())/7)*7;
 d.setDate(1-(d.getDay()+6)%7);
 const fragment=document.createDocumentFragment();
 for(let n=0;n<count;n++,d.setDate(d.getDate()+1)){
   const s=iso(d),button=el('button',d.getMonth()===month?'':'vpMuted',String(d.getDate()));
   button.type='button';
   const marks=new Set(data.items.filter(i=>occurs(i,s)).map(i=>i.kind));
   if(data.home===s)marks.add('home');
   const feast=holiday(s);
   if(feast)marks.add('holiday');
   button.dataset.day=s;
   const title=[dayName(s),...Array.from(marks,k=>labels[k]||(k==='holiday'?feast:'Отъезд домой'))].join(', ');
   button.title=title;button.setAttribute('aria-label',title);
   button.setAttribute('aria-pressed',String(selected===s));
   if(s===now)button.setAttribute('aria-current','date');
   if(marks.size){
    button.classList.add('vpMarked');
    if(marks.has('birthday'))button.classList.add('vpBirthday');
    else if(feast)button.classList.add('vpFeast');
   }
   button.disabled=!valid(s)||s<'1000-01-01';
   button.tabIndex=s===selected?0:-1;
   button.onclick=()=>choose(s);
   fragment.append(button);
 }
 grid.replaceChildren(fragment);
}
export function openPlanner({card,selectedDay,focusField}={}){
 if(document.getElementById('vahtaPlanner')?.open)return;
 const dialog=el('dialog','vp');dialog.id='vahtaPlanner';dialog.setAttribute('aria-labelledby','vpTitle');
 dialog.innerHTML=`
 <div class="vpHead"><h2 id="vpTitle">Планировщик</h2><button class="vpAction" id="vpClose" aria-label="Закрыть" autofocus>${icon('close')}</button></div>
 <div class="vpGrid">
  <div class="vpMonth">
   <div class="vpBar"><button id="vpToday">Сегодня</button>
    <strong id="vpName" aria-live="polite"></strong>
    <button class="vpAction" id="vpPrev" aria-label="Предыдущий месяц">${icon('down')}</button>
    <button class="vpAction" id="vpNext" aria-label="Следующий месяц">${icon('down')}</button>
   </div>
   <div class="vpWeek" aria-hidden="true">${dayNames}</div>
   <div id="vpDays" role="group" aria-labelledby="vpName" aria-description="Используйте стрелки для перехода по дням"></div>
   <div class="vpReturn">
    <div><label for="vpHome">Дата отъезда домой</label><strong id="vpLeft" aria-live="polite"></strong></div>
    <div><input id="vpHome" type="date" max="9999-12-31"><button class="vpAction" id="vpClear" aria-label="Сбросить дату" title="Сбросить дату">${icon('close')}</button></div>
   </div>
  </div>
  <div class="vpAgenda">
   <h3>Мои задачи</h3>
   <div id="vpDate" aria-live="polite"></div>
   <form id="vpForm">
    <div id="vpTypes" role="group" aria-label="Тип записи">${Object.entries(labels).map(([k,v])=>'<button type="button" data-kind="'+k+'">'+v+'</button>').join('')}</div>
    <textarea id="vpText" rows="2" required maxlength="2000"></textarea>
    <div class="vpFormBar"><input id="vpDay" type="date" aria-label="Дата записи" min="1000-01-01" max="9999-12-31" required>
     <button id="vpCancel" type="button">Отмена</button><button type="submit" id="vpAdd">Добавить</button>
    </div>
   </form>
   <div id="vpList"></div>
  </div>
 </div>
 <p class="vpFoot" role="status">Записи сохраняются только в этом браузере.</p>`;
 document.body.append(dialog);
 const $=s=>dialog.querySelector('#vp'+s);
 const data=read();
 if(memory)dialog.querySelector('.vpFoot').textContent='Записи доступны до обновления страницы.';
 let selected=valid(selectedDay)&&selectedDay>='1000-01-01'?selectedDay:today();
 let kind='task',edit=null;
 const home=$('Home'),day=$('Day'),input=$('Text');
 const close=()=>dialog.close();
 $('Close').onclick=close;
 dialog.onclose=()=>dialog.remove();
 dialog.onkeydown=e=>e.stopPropagation();
 function save(){
  dialog.querySelector('.vpFoot').textContent=savePlans(data)?'Записи сохраняются только в этом браузере.':'Браузер не смог сохранить записи. Они доступны до обновления страницы.';
  draw();
 }
 function choose(s){
  if(!valid(s)||s<'1000-01-01')return;
  selected=s;day.value=s;draw();$('List').scrollTop=0;
 }
 $('Today').onclick=()=>choose(today());
 $('Prev').onclick=()=>choose(shiftMonth(selected,-1));
 $('Next').onclick=()=>choose(shiftMonth(selected,1));
 function focusDay(s){
   choose(s);
   $('Days').querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 $('Days').onkeydown=e=>calendarKey(e,selected,focusDay);
 day.onchange=()=>{if(day.validity.valid)choose(day.value)};
 home.min=today();
 home.value=data.home;
 home.onchange=()=>{
  if(!home.reportValidity()){home.value=data.home;return}
  data.home=home.value;save();
 };
 $('Clear').onclick=()=>{home.value='';data.home='';save()};
 function calendar(){
  $('Name').textContent=monthName(selected);
  $('Date').textContent=(selected===today()?'Сегодня':cap(fmt(selected,{weekday:'long'})))+', '+dayName(selected);
  $('Left').textContent=daysLeft(data.home)||(data.home?'Дата прошла':'');
  $('Clear').hidden=!data.home;
  drawMonth($('Days'),selected,data,focusDay,true);
 }
 function mode(k){
  kind=k;
  day.required=kind!=='task'||edit?.day!=='';
  if(day.required&&!day.value)day.value=selected;
  input.setCustomValidity('');
  for(const b of $('Types').children)b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  input.placeholder={task:'Что нужно сделать?',note:'Напишите заметку',birthday:'Кого поздравить? Повторяется каждый год.'}[kind];
  input.setAttribute('aria-label',kind==='birthday'?'Имя именинника':labels[kind]);
  input.maxLength=kind==='birthday'?90:2000;
  $('Add').textContent=edit?'Сохранить':'Добавить';
  $('Cancel').hidden=!edit;
 }
 function reset(){edit=null;day.value=selected;day.required=true;input.value='';input.setCustomValidity('');mode('task')}
 for(const b of $('Types').children)b.onclick=()=>{mode(b.dataset.kind);input.focus()};
 $('Cancel').onclick=reset;
 input.oninput=()=>input.setCustomValidity('');
 $('Form').onsubmit=e=>{
  e.preventDefault();
  const text=kind==='birthday'?input.value.trim().replace(/\s+/g,' '):input.value.trim();
  if(!text||text.length>input.maxLength){
   input.setCustomValidity(text?'Сократите имя до 90 символов.':'Введите текст записи.');input.reportValidity();return;
  }
  if(day.value)selected=day.value;
  const item={kind,text,day:day.value,done:kind==='task'&&!!edit?.done};
  if(edit?.notebook&&(kind!=='note'||(edit.day!==selected&&data.items.some(i=>i.day===selected&&i.kind==='note'&&i.notebook))))delete edit.notebook;
  if(edit)Object.assign(edit,item);else data.items.unshift(item);
  reset();save();
  $('List').scrollTop=0;
 };
 function line(i,s){
  const row=el('div','vpEntry');
  if(i.kind==='task'){
   const chk=el('input','');chk.type='checkbox';chk.checked=!!i.done;
   chk.setAttribute('aria-label','Выполнено, '+i.text);
   chk.onchange=()=>{i.done=chk.checked;save()};row.append(chk);
  }
  const info=el('div','vpContent');
  const label=el('button','vpLabel',!s?'Без даты':s===selected?labels[i.kind]:fmt(s,{day:'numeric',month:'short',year:s.slice(0,4)!==selected.slice(0,4)?'numeric':undefined})+' · '+labels[i.kind]);
  label.onclick=()=>s?choose(s):change.click();
  info.append(label,el('div',i.done?'vpDone':'',i.text));
  if(i.kind==='birthday'&&card){
   const b=el('button','vpCard','Создать открытку');
   b.insertAdjacentHTML('afterbegin',icon('card'));b.onclick=()=>{close();card(i.text)};
   info.append(b);
  }
  const change=action('Изменить','tune',()=>{
   edit=i;choose(i.day);mode(i.kind);input.value=i.text;input.setCustomValidity('');
   if(!i.day){day.value='';day.required=false}
   input.focus();
  });
  const remove=action('Удалить','trash',()=>{
   if(!confirm(i.kind==='birthday'?'Удалить день рождения на все годы?':'Удалить эту запись?'))return;
   if(edit===i)reset();
   data.items=data.items.filter(x=>x!==i);save();
  });
  row.append(info,change,remove);return row;
 }
 function draw(){
  calendar();
  const list=$('List');list.replaceChildren();
  const feast=holiday(selected);
  if(feast)list.append(el('strong','vpHomeDay vpFeast',feast));
  if(selected===data.home)list.append(el('strong','vpHomeDay','День отъезда домой'));
  const all=data.items.map(i=>({i,s:next(i,selected)}));
  const now=all.filter(r=>r.s===selected);
  if(!now.length&&!feast&&selected!==data.home)list.append(el('p','vpEmpty','На этот день записей нет.'));
  for(const {i,s} of now)list.append(line(i,s));
  const undated=all.filter(r=>!r.s);
  if(undated.length)list.append(el('h4','','Мои задачи без даты'));
  for(const {i,s} of undated)list.append(line(i,s));
  for(const upcoming of [true,false]){
   const rows=all.filter(({s})=>s&&(upcoming?s>selected:s<selected)).sort((a,b)=>(upcoming?1:-1)*a.s.localeCompare(b.s));
   if(rows.length)list.append(el('h4','',upcoming?'Дальше по календарю':'Ранее'));
   for(const {i,s} of rows)list.append(line(i,s));
  }
 }
 reset();choose(selected);dialog.showModal();
 if(focusField==='home'||focusField==='task'){
  const field=focusField==='home'?home:input;
  field.focus({preventScroll:true});
  field.scrollIntoView({block:'nearest'});
 }
}
