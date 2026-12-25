import {
 calendarKey, drawMonth, monthName, planDay, planHome,
 planToday, readPlans, shiftMonth
} from './planner.mjs?v=studio12';

const paths={
 pin:'M8 3h8M9 3v7l-4 4v2h14v-2l-4-4V3m-3 13v6',
 phone:'M5.2 3h3l2 5.2-2.4 2.2a13.8 13.8 0 0 0 5.8 5.8l2.2-2.4 5.2 2v3c0 1.3-1 2.2-2.3 2.2A17 17 0 0 1 3 5.3C3 4 3.9 3 5.2 3z',
 write:'m4 15 11.8-11.8a1.2 1.2 0 0 1 1.7 0l3.3 3.3a1.2 1.2 0 0 1 0 1.7L9 20l-6 1zM14 5l5 5',
 forward:'M3 12h17m-7-7 7 7-7 7',
 home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9'
};
const symbol=name=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
const $=id=>document.getElementById(id);

function dial({dialog}){
 const signal=dialog('Позвонить',`
  <form id="qaPhone" autocomplete="off">
   <label for="qaTel">Номер телефона</label>
   <input id="qaTel" type="tel" inputmode="tel" required maxlength="30" placeholder="+7 000 000-00-00">
   <p class="hint">Откроется приложение для звонков на вашем устройстве. Сайт не сохраняет номер.</p>
   <div class="foot"><button type="submit" class="btn primary">${symbol('phone')}Позвонить</button></div>
  </form>`);
 const number=$('qaTel');
 number.focus();
 signal.addEventListener('abort',()=>{number.value=''});
 number.oninput=()=>number.setCustomValidity('');
 $('qaPhone').onsubmit=event=>{
   event.preventDefault();
   const tel=number.value.replace(/[\s().-]/g,'');
   if(!/^\+?\d{3,15}$/.test(tel)){
    number.setCustomValidity('Укажите номер телефона от 3 до 15 цифр.');
    number.reportValidity();
    return;
   }
   location.href='tel:'+tel;
 };
}

function transfer({dialog,close,icon,shareCode,exportProject}){
 // Only preset identifiers travel in the URL, never a photo or user text.
 const code=shareCode();
 const native=typeof navigator.share==='function';
 const signal=dialog('Передать сборку',`
  <div id="qaShare">
   ${code?`<p>Ссылка откроет пять выбранных позиций каталога. Фото и личные надписи в неё не входят.</p>
    <label for="qaLink">Ссылка на сборку</label>
    <input type="text" id="qaLink" readonly>
    <div class="qaShareRow">
     <button class="btn primary" id="qaCopy">${icon('copy')}Копировать ссылку</button>
     ${native?`<button class="btn" id="qaSend">${symbol('forward')}Поделиться</button>`:''}
    </div>
    <p class="hint" id="qaResult" role="status"></p>`:
    '<p>Для передачи этой сборки понадобится файл проекта.</p>'}
   <div class="qaSaveRow">
    <button class="btn" id="qaSave">${icon('download')}Скачать проект .vahta</button>
    <p class="hint">В проекте сохраняются фотографии и надписи. Получатель сможет открыть файл через настройки.</p>
   </div>
  </div>`);
 $('qaSave').onclick=()=>{close();exportProject()};
 if(!code)return;
 const url=new URL(location.href);
 url.search='';
 url.hash='build='+encodeURIComponent(code);
 const link=$('qaLink'),result=$('qaResult');
 link.value=url.href;
 const select=()=>{link.focus();link.select()};
 link.onclick=select;
 $('qaCopy').onclick=async()=>{
   try{
    await navigator.clipboard.writeText(link.value);
    result.textContent='Ссылка скопирована.';
   }catch{
    if(signal.aborted)return;
    select();
    result.textContent='Скопируйте выделенную ссылку вручную.';
   }
 };
 if(native)$('qaSend').onclick=async()=>{
   try{
    await navigator.share({title:'Вахтовик',url:link.value});
   }catch(e){
    if(!signal.aborted&&e.name!=='AbortError')result.textContent='Поделиться не удалось. Скопируйте ссылку.';
   }
 };
}

import {renderMonth} from './month.mjs?v=studio12';
import {renderNotebook} from './notebook.mjs?v=studio12';

const prefKey='vahta.agenda.view.11';
const comparing = window!==window.top && new URLSearchParams(location.search).has('preview');
function preference(){
 if(!comparing)try{return JSON.parse(localStorage.getItem(prefKey))||{}}catch{}
 return {};
}
const week='П В С Ч П С В'.split(' ').map(s=>'<span>'+s+'</span>').join('');
export function initAgenda(options){
 const {planner,icon,tell}=options;
 const rail=$('quickRail'),stage=$('stage'),host=$('dateWorkspace'),visual=$('visual');
 const prefs=preference(), compact=matchMedia('(max-width:700px)');
 const taskState={draft:''};
 let mini=innerWidth>=860;
 let selected=planToday(), month=selected.slice(0,7)+'-01',mode='scene',cleanup;
 let double=prefs.double!==false, pinned=prefs.pinned===true;
 const persist=()=>{if(!comparing)try{localStorage.setItem(prefKey,JSON.stringify({double,pinned}))}catch{}};
 rail.innerHTML=`
  <div class="qaTools">
   <button id="stripToggle" title="Календарь" aria-label="Календарь" aria-controls="dateWorkspace" aria-expanded="false">${icon('calendar')}<span>Календарь</span></button>
   <button id="quickCall" title="Позвонить" aria-label="Позвонить" aria-haspopup="dialog">${symbol('phone')}<span>Позвонить</span></button>
   <button id="quickWrite" title="Записать в блокнот" aria-label="Записать" aria-controls="dateWorkspace" aria-pressed="false">${symbol('write')}<span>Записать</span></button>
   <button id="quickShare" title="Передать" aria-label="Передать" aria-haspopup="dialog">${symbol('forward')}<span>Передать</span></button>
  </div>
  <section id="quickCalendar" aria-label="Календарь" inert>
   <div class="qaMonths">
    <div class="qaMini">
     <div class="qaMonth">
      <button id="qaPin" aria-pressed="false">${symbol('pin')}</button>
      <span id="qaMonthName" aria-live="polite"></span>
      <button id="qaPrev" title="Предыдущий месяц" aria-label="Предыдущий месяц">${icon('down')}</button>
      <button id="qaNext" title="Следующий месяц" aria-label="Следующий месяц">${icon('down')}</button>
     </div>
     <div class="qaWeek" aria-hidden="true">${week}</div>
     <div class="qaGrid" id="qaDays" role="group" aria-labelledby="qaMonthName"></div>
    </div>
    <div class="qaMini" id="qaSecond">
     <div class="qaMonth"><span id="qaMonthTwo"></span></div>
     <div class="qaWeek" aria-hidden="true">${week}</div>
     <div class="qaGrid" id="qaDaysTwo" role="group" aria-labelledby="qaMonthTwo"></div>
    </div>
   </div>
   <button id="qaFold" aria-controls="qaSecond">${icon('down')}</button>
   <div class="qaFooter">
    <div class="qaMainLinks"><label for="myCalendar"><input id="myCalendar" type="checkbox" aria-controls="dateWorkspace">Мой календарь</label><button id="calendarNav" title="Сегодня" aria-label="Сегодня">Сегодня</button></div>
    <div class="qaLinks">
     <button id="tasksNav" aria-haspopup="dialog" title="Задачи, дни рождения и заметки">${icon('file')}Мои задачи<span id="qaTaskCount"></span></button>
     <button id="homeInfo" aria-haspopup="dialog">${symbol('home')}<span></span></button>
    </div>
   </div>
  </section>`;
 const drawer=$('quickCalendar'),toggle=$('stripToggle'),grid=$('qaDays'),second=$('qaDaysTwo');
 const check=$('myCalendar'),fold=$('qaFold'),write=$('quickWrite');
 let today=planToday();
 function visible(){return !drawer.inert}
 function showPanel(on){
   drawer.inert=!on;
   stage.classList.toggle('withCalendar',on);
   $('qaPin').setAttribute('aria-pressed',String(pinned));
   $('qaPin').title=pinned?'Открепить от изображения':'Закрепить рядом с изображением';
   $('qaPin').setAttribute('aria-label',$('qaPin').title);
   if(on)renderMini();
 }
 function miniGrid(node,first,data){
   const inMonth=first.slice(0,7)===selected.slice(0,7);
   drawMonth(node,inMonth?selected:first,data,choose);
   for(const b of node.children){
     const other=b.classList.contains('vpMuted');
     if(other){b.disabled=true;b.setAttribute('aria-hidden','true')}
     if(!inMonth)b.setAttribute('aria-pressed','false');
     b.tabIndex=!other&&b.dataset.day===(inMonth?selected:first)?0:-1;
   }
 }
 function renderMini(){
   const data=readPlans(),next=shiftMonth(month,1),secondVisible=double&&next!==month;
   today=planToday();
   $('calendarNav').title='Сегодня, '+planDay(today);
   $('qaMonthName').textContent=monthName(month);
   $('qaPrev').disabled=shiftMonth(month,-1)===month;
   $('qaNext').disabled=next===month;
   $('qaSecond').hidden=!secondVisible;
   drawer.classList.toggle('paired',secondVisible);
   fold.hidden=next===month;
   fold.title=secondVisible?'Свернуть второй месяц':'Показать второй месяц';
   fold.setAttribute('aria-label',fold.title);
   fold.setAttribute('aria-expanded',String(secondVisible));
   miniGrid(grid,month,data);
   if(secondVisible){
    $('qaMonthTwo').textContent=monthName(next);
    miniGrid(second,next,data);
   }else second.replaceChildren();
   drawer.style.setProperty('--rows',compact.matches?Math.max(grid.childElementCount,second.childElementCount)/7:(grid.childElementCount+second.childElementCount)/7);
   const count=data.items.filter(i=>i.kind==='task'&&!i.done).length;
   $('qaTaskCount').textContent=count?(count>99?'99+':count):'';
   const home=planHome(data.home)||'Когда домой?';
   $('homeInfo').querySelector('span').textContent=home;
   $('homeInfo').title=home;
 }
 function toggleMini(){
   mini=!visible();
   showPanel(mini);
   const switcher=host.querySelector('[data-month-action=mini]');
   if(switcher){
     switcher.setAttribute('aria-pressed',String(mini));
     switcher.title=mini?'Скрыть мини-календарь':'Показать мини-календарь';
   }
 }
 function showCenter(){
   toggle.setAttribute('aria-expanded',String(mode==='month'));
   toggle.title=mode==='month'?'Закрыть календарь':'Календарь';
   stage.classList.toggle('hasMonth',mode==='month');
   check.checked=mode==='month';
   write.setAttribute('aria-pressed',String(mode==='note'));
   host.hidden=mode==='scene';
   visual.inert=!host.hidden;
   stage.classList.toggle('working',!host.hidden);
   cleanup?.();cleanup=null;
   if(host.hidden){host.replaceChildren();return}
   const render=mode==='month'?renderMonth:renderNotebook;
   cleanup=render(host,{selected,move,openDay,close:picture,write:note,calendar:showMonth,tell,taskState,mini:visible(),toggleMini});
 }
 function picture(){
   const restore=host.contains(document.activeElement);
   mode='scene';showPanel(pinned);showCenter();
   if(restore)(visible()?check:toggle).focus({preventScroll:true});
 }
 function showMonth(){
   showPanel(mini||pinned);
   mode='month';showCenter();
 }
 function note(){
   mode='note';showCenter();
   if(compact.matches&&visible())showPanel(false);
   $('nbText')?.focus({preventScroll:true});
 }
 function selectDate(day,ensureFirst=false){
   selected=day;
   if(ensureFirst||!double||shiftMonth(month,1).slice(0,7)!==day.slice(0,7))month=day.slice(0,7)+'-01';
   if(visible())renderMini();
 }
 function move(day){
   selectDate(day,true);showCenter();
 }
 function openDay(day,focusField){
   selectDate(day);
   planner({selectedDay:day,focusField});
   const modal=$('vahtaPlanner');
   modal?.addEventListener('close',()=>{if(mode!=='scene')showCenter()},{once:true});
 }
 function choose(day){
   if(mode==='scene')return openDay(day,'task');
   selectDate(day);showCenter();
   if(compact.matches){
    if(mode==='note')showPanel(false);
    const focus=mode==='note'?$('nbText'):host.querySelector('.mcGrid [aria-pressed=true]');
    focus?.focus({preventScroll:true});
   }else focusSelected();
 }
 function focusSelected(){
   drawer.querySelector('.qaGrid [aria-pressed=true]:not(:disabled)')?.focus({preventScroll:true});
 }
 toggle.onclick=event=>{
   if(mode==='month')picture();
   else{
     showMonth();
     if(!event.detail)host.querySelector('.mcGrid [aria-pressed=true]')?.focus({preventScroll:true});
   }
 };
 $('qaPin').onclick=()=>{
   pinned=!pinned;persist();
   showPanel(mode!=='scene'||pinned);
   if(!visible())toggle.focus({preventScroll:true});
 };
 fold.onclick=()=>{
   double=!double;
   if(!double)month=selected.slice(0,7)+'-01';
   persist();renderMini();
 };
 $('calendarNav').onclick=()=>move(planToday());
 function advance(by){
   const base=shiftMonth(month,by);
   move(base.slice(0,7)===shiftMonth(selected,by).slice(0,7)?shiftMonth(selected,by):base);
 }
 $('qaPrev').onclick=()=>advance(-1);
 $('qaNext').onclick=()=>advance(1);
 for(const node of [grid,second]){
   node.onkeydown=e=>calendarKey(e,e.target.dataset.day||selected,day=>{
     selectDate(day);showCenter();focusSelected();
   });
 }
 check.onchange=()=>check.checked?showMonth():picture();
 $('tasksNav').onclick=()=>openDay(selected);
 $('homeInfo').onclick=()=>openDay(selected,'home');
 write.onclick=()=>mode==='note'?picture():note();
 $('quickCall').onclick=()=>dial(options);
 $('quickShare').onclick=()=>transfer(options);
 // Keep the sidebar pinned when the visitor works in the catalogue.
 // A new choice brings the figure back without losing the selected date.
 $('controls').addEventListener('click',e=>{
   if(mode!=='scene'&&e.target.closest('.option,#createHero,#undo,#redo'))picture();
 },true);
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]')||!$('toolsList').hidden)return;
   if(mode!=='scene')picture();
   else if(visible()){pinned=false;persist();showPanel(false);toggle.focus({preventScroll:true})}
   else return;
   e.preventDefault();e.stopPropagation();
 },true);
 function refresh(){
   const before=drawer.querySelector('.qaGrid :focus')?.dataset.day;
   if(visible()){
    renderMini();
    if(before)drawer.querySelector('.qaGrid [data-day="'+before+'"]:not(:disabled)')?.focus({preventScroll:true});
   }
   if(mode==='month')showCenter();
 }
 window.addEventListener('vahta-plans',refresh);
 window.addEventListener('storage',e=>{if(!e.key||e.key==='vahta.plans.v1')refresh()});
 compact.addEventListener('change',()=>{
   mini=innerWidth>=860;
   showPanel(mode==='month'?mini||pinned:pinned);
   if(mode==='month')showCenter();
 });
 window.addEventListener('focus',refresh);
 setInterval(()=>{if(today!==planToday()){today=planToday();refresh()}},60000);
 const showOnce=!comparing&&new URLSearchParams(location.search).get('calendar')==='1';
 if(showOnce)showMonth();else showPanel(pinned);
 return {month:showMonth,notebook:note};
}
