import {openPlanner,countdown} from './planner.mjs?v=studio9';
import {openJobs} from './jobs.mjs?v=studio9';
const $=id=>document.getElementById(id);
export function initHub({dialog,close,tell,icon,card,stop,getHero,select}){
 const menu=$('toolsList'),launcher=$('layout'),search=$('findApp'),list=$('navScroll');
 const apps=[...list.children],mask=$('shade');
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
 const filter=()=>{
   const q=normalize(search.value);
   for(const app of apps)app.hidden=!normalize(app.textContent+' '+(app.dataset.find||'')).includes(q);
   $('noApps').hidden=apps.some(a=>!a.hidden);
 };
 search.oninput=filter;
 function toggle(on,focus=false){
   menu.hidden=mask.hidden=!on;
   launcher.setAttribute('aria-expanded',String(on));
   if(on){
     search.value='';filter();list.scrollTop=0;
     if(matchMedia('(pointer:fine)').matches)search.focus({preventScroll:true});
   }else if(focus)launcher.focus({preventScroll:true});
 }
 launcher.onclick=()=>toggle(menu.hidden,true);
 mask.onclick=$('dismissApps').onclick=()=>toggle(false,true);
 menu.addEventListener('click',event=>{if(event.target.closest('button:not(#dismissApps)'))toggle(false,true)},true);
 document.addEventListener('focusin',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!launcher.contains(e.target))toggle(false)});
 menu.addEventListener('keydown',e=>{
   const visible=apps.filter(a=>!a.hidden);
   if(!visible.length)return;
   if(e.target===search&&e.key==='Enter'){e.preventDefault();visible[0].click();return}
   const n=visible.indexOf(e.target);
   if(e.target===search&&e.key==='ArrowDown'){e.preventDefault();visible[0].focus();return}
   if(n<0)return;
   const cols=getComputedStyle(list).gridTemplateColumns.split(' ').length;
   const jump={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
   if(jump){e.preventDefault();(visible[n+jump]||(jump<0?search:visible[0])).focus()}
 });
 const today=$('todayInfo');
 function dateLine(){
   const now=new Date();
   today.textContent='Сегодня, '+new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).format(now).replace(/\s*г\.$/,'');
   const left=countdown();
   $('homeInfo').textContent=left||'Когда домой?';
   $('homeInfo').classList.toggle('hasDate',!!left);
 }
 const strip=$('stripToggle'),stage=$('stage');
 function reveal(on){
   strip.setAttribute('aria-expanded',String(on));$('agenda').hidden=!on;
   stage.classList.toggle('agendaOpen',on);
   if(on)dateLine();
 }
 strip.onclick=()=>reveal($('agenda').hidden);
 window.addEventListener('vahta-plans',dateLine);
 window.addEventListener('focus',dateLine);
 setInterval(()=>{if(!$('agenda').hidden)dateLine()},60000);
 const planner=()=>openPlanner({card:name=>card(name?'С днём рождения, '+name+'!':'С днём рождения!')});
 for(const id of ['plannerNav','calendarNav','homeInfo','tasksNav'])$(id).onclick=planner;
 $('jobsNav').onclick=()=>openJobs({dialog,close,icon,tell,hero:getHero(),planner,resume:()=>$('resumeNav').click()});
 const openFile=()=>$('project').click();
 $('openFile').onclick=$('loadProject').onclick=openFile;
 $('openDirectory').onclick=()=>{
   const dirs=[['company','building','Организация'],['background','picture','Фон'],['face','user','Лицо'],['pose','cube','Модель'],['plot','movie','Сюжет'],['job','case','Профессия'],['outfit','shirt','Экипировка']];
   dialog('Справочники','<div class="hubDirs">'+dirs.map(([type,key,name])=>'<button class="btn" data-dir="'+type+'">'+icon(key)+name+'</button>').join('')+'</div>');
   for(const b of document.querySelectorAll('[data-dir]'))b.onclick=()=>select(b.dataset.dir);
 };
 $('merchNav').onclick=()=>dialog('Мерч-Студия',
   '<div class="merchGrid"><a href="../merch/" target="_blank" rel="noopener"><div class="legacyPic"><img alt="" src="art/hug.webp"></div><strong>Прежняя версия «Вахтовика» ↗</strong><small>Четыре раздела каталога и строка «Ваш выбор»</small></a>'+
   '<a href="../#home" target="_blank" rel="noopener">'+icon('tag')+'<strong>Мастерская сувениров ↗</strong><small>Жетоны, фигурки и серии подарков</small></a></div>');
 $('stopCatalog').onclick=()=>{stop();$('stopCatalog').classList.add('halted');setTimeout(()=>$('stopCatalog').classList.remove('halted'),440)};
 for(const [a,b] of [['larger','zoomIn'],['smaller','zoomOut'],['defaultView','recenter']])$(a).onclick=()=>$(b).click();
 const full=$('fullView');
 function focusStage(on){
   stage.classList.toggle('focus',on);
   document.body.classList.toggle('full',on);
   full.innerHTML=icon(on?'shrink':'expand');
   full.setAttribute('aria-label',full.title=on?'Свернуть':'На весь экран');
   for(const id of ['mast','controls'])$(id).inert=on;
   if(!on)full.focus({preventScroll:true});
 }
 function exit(){
   focusStage(false);
   if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
 }
 full.onclick=()=>{
   if(stage.classList.contains('focus'))return exit();
   focusStage(true);
   // Window-filling fallback on mobile browsers and within embedded frames.
   if(document.fullscreenEnabled&&!document.fullscreenElement)
     document.documentElement.requestFullscreen().catch(()=>{});
 };
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&stage.classList.contains('focus'))focusStage(false)});
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
   if(!menu.hidden)toggle(false,true);
   else if(stage.classList.contains('focus'))exit();
   else reveal(false);
 });
 return {planner,plots:()=>select('plot'),jobs:()=>$('jobsNav').click(),merch:()=>$('merchNav').click()};
}
