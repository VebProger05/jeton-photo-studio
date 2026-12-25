import {initAgenda} from './agenda.mjs?v=studio11';
import {openPlanner} from './planner.mjs?v=studio11';
import {openJobs} from './jobs.mjs?v=studio10';
const $=id=>document.getElementById(id);

function mountLauncher(){
 const menu=$('toolsList'),launcher=$('layout'),list=$('navScroll'),mask=$('shade');
 const tiles=Array.from(list.children);
 const hide=(focus=false)=>{
   menu.hidden=mask.hidden=true;
   launcher.setAttribute('aria-expanded','false');
   if(focus)launcher.focus({preventScroll:true});
 };
 launcher.onclick=()=>{
   if(!menu.hidden)return hide(true);
   menu.hidden=mask.hidden=false;
   launcher.setAttribute('aria-expanded','true');
   menu.scrollTop=0;
   tiles[0].focus({preventScroll:true});
 };
 mask.onclick=()=>hide(true);
 menu.addEventListener('click',e=>{if(e.target.closest('button'))hide(true)},true);
 document.addEventListener('focusin',e=>{
   if(!menu.hidden&&!menu.contains(e.target)&&!launcher.contains(e.target))hide();
 });
 list.addEventListener('keydown',e=>{
   const n=tiles.indexOf(e.target);
   if(n<0)return;
   const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4,Home:-n,End:tiles.length-n-1};
   if(!Object.hasOwn(moves,e.key))return;
   e.preventDefault();
   tiles[(n+moves[e.key]+tiles.length)%tiles.length].focus();
 });
 return ()=>{if(menu.hidden)return false;hide(true);return true};
}

export function initHub({dialog,close,tell,icon,card,getHero,select,shareCode,exportProject}){
 const closeMenu=mountLauncher(),stage=$('stage');
 const planner=(options={})=>openPlanner({card:name=>card(name?'С днём рождения, '+name+'!':'С днём рождения!'),...options});
 $('plannerNav').onclick=()=>planner();
 const agenda=initAgenda({planner,dialog,close,tell,icon,shareCode,exportProject});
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
 return {planner,month:agenda.month,notebook:agenda.notebook,plots:()=>select('plot'),jobs:()=>$('jobsNav').click(),merch:()=>$('merchNav').click()};
}
