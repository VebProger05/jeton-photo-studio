import {createPortal} from './portal.mjs?v=studio13';
import {initContacts} from './contact.mjs?v=studio12';
import {initAgenda} from './agenda.mjs?v=studio13';
import {openPlanner} from './planner.mjs?v=studio13';
import {openJobs} from './jobs.mjs?v=studio12';
const $=id=>document.getElementById(id);

export function initHub({dialog,close,tell,icon,card,getHero,select,shareCode,exportProject,onFigure}){
 const stage=$('stage');
 const {start,closeMenu}=createPortal({tell,close,onFigure:active=>{
  if(stage.classList.contains('working')&&(active||$('workshop').hidden))agenda.picture();
  onFigure?.(active);
 }});
 const wish=name=>card(name?'С днём рождения, '+name+'!':'С днём рождения!');
 const planner=(options={})=>openPlanner({card:wish,...options});
 $('plannerNav').onclick=()=>planner();
 const agenda=initAgenda({planner,card:wish,dialog,close,tell,icon,shareCode,exportProject});
 initContacts({dialog,close,icon,tell,notebook:agenda.notebook});
 $('standNav').onclick=()=>$('standOption').click();
 $('jobsNav').onclick=()=>openJobs({dialog,close,icon,tell,hero:getHero(),planner:()=>planner(),resume:()=>$('resumeNav').click()});
 $('loadProject').onclick=()=>$('project').click();
 $('openDirectory').onclick=()=>{
   const dirs=[['company','building','Организация'],['background','picture','Фон'],['face','user','Лицо'],['pose','cube','Модель'],['plot','movie','Сюжет'],['job','case','Профессия'],['outfit','shirt','Экипировка']];
   dialog('Справочники','<div class="hubDirs">'+dirs.map(([type,key,name])=>'<button class="btn" data-dir="'+type+'">'+icon(key)+name+'</button>').join('')+'</div>');
   for(const b of document.querySelectorAll('[data-dir]'))b.onclick=()=>select(b.dataset.dir);
 };
 $('merchNav').onclick=()=>dialog('Мерч-Студия',
   '<div class="merchGrid"><a href="../merch/" target="_blank" rel="noopener"><div class="legacyPic"><img alt="" src="art/hug.webp"></div><strong>Прежняя версия «Вахтовика» ↗</strong><small>Четыре раздела каталога и строка «Ваш выбор»</small></a>'+
   '<a href="../#home" target="_blank" rel="noopener">'+icon('tag')+'<strong>Мастерская сувениров ↗</strong><small>Жетоны, фигурки и серии подарков</small></a></div>');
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
   if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open]'))return;
   if(closeMenu())return;
   else if(stage.classList.contains('focus'))exit();

 });
 return {start,planner,month:agenda.month,birthdays:()=>{agenda.month();$('qaBirthdays').click()},notebook:agenda.notebook,plots:()=>select('plot'),jobs:()=>$('jobsNav').click(),merch:()=>$('merchNav').click()};
}
