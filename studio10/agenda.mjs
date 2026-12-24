import {
 calendarKey, dayNames, drawMonth, monthName, planDay, planHome,
 planToday, readPlans, shiftMonth
} from './planner.mjs?v=studio10';

const paths={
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

export function initAgenda(options){
 const {planner,icon}=options;
 const rail=$('quickRail');
 rail.setAttribute('aria-label','Календарь и быстрые действия');
 rail.innerHTML=`
  <div class="qaTools">
   <button id="stripToggle" title="Календарь" aria-label="Календарь" aria-controls="quickCalendar" aria-expanded="false">${icon('menu')}</button>
   <button id="quickCall" title="Позвонить" aria-label="Позвонить" aria-haspopup="dialog">${symbol('phone')}<span>Позвонить</span></button>
   <button id="quickWrite" title="Записать" aria-label="Записать" aria-haspopup="dialog">${symbol('write')}<span>Записать</span></button>
   <button id="quickShare" title="Передать" aria-label="Передать" aria-haspopup="dialog">${symbol('forward')}<span>Передать</span></button>
  </div>
  <section id="quickCalendar" aria-label="Календарь" inert>
   <div class="qaHeader">
    <button id="calendarNav" title="Вернуться к сегодняшней дате">Сегодня</button>
    <time id="todayInfo"></time>
    <button id="qaClose" title="Свернуть календарь" aria-label="Свернуть календарь">${icon('close')}</button>
   </div>
   <div class="qaMonth">
    <span id="qaMonthName" aria-live="polite"></span>
    <button id="qaPrev" aria-label="Предыдущий месяц">${icon('down')}</button>
    <button id="qaNext" aria-label="Следующий месяц">${icon('down')}</button>
   </div>
   <div class="qaWeek" aria-hidden="true">${dayNames}</div>
   <div id="qaDays" role="group" aria-labelledby="qaMonthName" aria-description="Стрелки для выбора дня, Enter для открытия планировщика"></div>
   <div class="qaFooter">
    <button id="tasksNav" aria-haspopup="dialog">${icon('calendar')}Мои задачи<span id="qaTaskCount"></span></button>
    <button id="homeInfo" aria-haspopup="dialog">${symbol('home')}<span></span></button>
   </div>
  </section>`;
 const drawer=$('quickCalendar'),toggle=$('stripToggle'),grid=$('qaDays');
 let selected=planToday();
 function render(){
   const data=readPlans();
   $('todayInfo').dateTime=planToday();
   $('todayInfo').textContent=planDay(planToday());
   $('qaMonthName').textContent=monthName(selected);
   $('qaTaskCount').textContent=data.items.filter(i=>i.kind==='task'&&!i.done).length||'';
   $('homeInfo').querySelector('span').textContent=planHome(data.home)||'Когда домой?';
   drawMonth(grid,selected,data,day=>openDay(day,'task'));
 }
 function closeAgenda(focus=false){
   if(drawer.hasAttribute('inert'))return;
   if(focus)toggle.focus({preventScroll:true});
   drawer.setAttribute('inert','');
   toggle.setAttribute('aria-expanded','false');
 }
 function openDay(selectedDay,focusField){
   closeAgenda(true);
   planner({selectedDay,focusField});
 }
 function move(day,focus=false){
   selected=day;
   render();
   if(focus)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 toggle.onclick=event=>{
   if(!drawer.hasAttribute('inert'))return closeAgenda();
   move(planToday());
   drawer.scrollTop=0;
   toggle.setAttribute('aria-expanded','true');
   drawer.removeAttribute('inert');
   if(!event.detail)requestAnimationFrame(()=>{
     if(!drawer.hasAttribute('inert'))grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   });
 };
 $('qaClose').onclick=()=>closeAgenda(true);
 $('calendarNav').onclick=()=>move(planToday(),true);
 $('qaPrev').onclick=()=>move(shiftMonth(selected,-1));
 $('qaNext').onclick=()=>move(shiftMonth(selected,1));
 grid.onkeydown=e=>calendarKey(e,selected,day=>move(day,true));
 $('tasksNav').onclick=()=>openDay(selected);
 $('homeInfo').onclick=()=>openDay(selected,'home');
 $('quickWrite').onclick=()=>openDay(drawer.hasAttribute('inert')?planToday():selected,'task');
 $('quickCall').onclick=()=>{closeAgenda();dial(options)};
 $('quickShare').onclick=()=>{closeAgenda();transfer(options)};
 function outside(e){
   if(!drawer.hasAttribute('inert')&&!rail.contains(e.target))closeAgenda();
 }
 document.addEventListener('pointerdown',outside,true);
 document.addEventListener('focusin',outside,true);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!drawer.hasAttribute('inert')&&!document.querySelector('dialog[open]')){
    e.preventDefault();e.stopPropagation();closeAgenda(true);
   }
 },true);
 function refresh(){
   if(drawer.hasAttribute('inert'))return;
   move(selected,grid.contains(document.activeElement));
 }
 window.addEventListener('vahta-plans',refresh);
 window.addEventListener('storage',refresh);
 window.addEventListener('focus',refresh);
 setInterval(()=>{if($('todayInfo').dateTime!==planToday())refresh()},60000);
 return {closeAgenda};
}
