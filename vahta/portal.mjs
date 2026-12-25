import {icon} from './icons.mjs?v=studio10';
const $=id=>document.getElementById(id);
const flagIcon='<svg class="ico" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4c6-6 10 4 16-1v11c-6 5-10-5-16 1"/></svg>';
const symbol=k=>k==='flag'?flagIcon:icon(k);
const sites=[
 ['north','Вахта','#1269b0',[
 ['country','Страна','map','north','Места работы на карте России','Посмотрите, где работают бригады. Выберите организацию и добавьте место работы на подставку.','Открыть карту','#mapNav'],
 ['village','Посёлок','tent','camp','Вахтовый посёлок','Загляните в посёлок и узнайте, кто встречает вас на смене.','Войти в посёлок','#villageNav'],
 ['jobs','Работа','case','pipes','Следующая вахта','Сохраняйте вакансии, отмечайте отклики и назначайте даты собеседований.','Мои вакансии','#jobsNav'],
 ['resume','Резюме','file','port','Расскажите о своём опыте','Соберите резюме из разделов, добавьте фотографию и сохраните копию для работодателя.','Создать резюме','#resumeNav']]],
 ['studio','Творчество','#8445a1',[
 ['photo','Фото','camera','pass','Фотографии с вахты','Добавьте снимки с устройства. Выберите портрет для фигурки или фон для открытки.','Мои фотографии','[data-library=image]'],
 ['cards','Открытки','card','newyear1','Открытка для своих','Выберите зимний пейзаж, напишите поздравление и запишите пожелание своим голосом.','Создать открытку','#holiday'],
 ['videos','Ролики','video','newyear4','Привет с вахты','Посмотрите короткое приветствие или новогоднюю историю с участием вашего героя.','Смотреть образцы','[data-section=hello]'],
 ['songs','Песни','music','newyear3','Песня для бригады','Подберите звучание, добавьте свои строки или запишите голос.','Открыть студию','[data-section=song]']]],
 ['media','Медиатека','#10795e',[
 ['books','Книги','book','forest','Почитать в дороге','Соберите книги и документы на этом устройстве. Поддерживаются PDF, TXT, EPUB и FB2.','Открыть книги','[data-library=book]'],
 ['movies','Фильмы','movie','newyear2','Кино после смены','Добавьте собственные видео и смотрите их в браузере.','Мои фильмы','[data-library=movie]'],
 ['music','Музыка','audio','taiga','Музыка с собой','Сохраните аудиозаписи на устройстве и возвращайтесь к ним в любое время.','Мои записи','[data-library=audio]'],
 ['library','Библиотека','folder','diner','Все файлы в одном месте','Находите фотографии, книги, фильмы и записи в библиотеке этого браузера.','Открыть библиотеку','#libraryNav']]],
 ['merch','Сувениры','#b04a32',[
 ['figures','Фигурки','cube','hug'],['tokens','Жетоны','tag','tag0'],['flags','Флаги','flag','flag'],
 ['gifts','Мерч','shirt','shirthammer','Подарки для команды','Соберите серию именных сувениров или откройте мастерскую для работы с макетами.','Мастерская сувениров','../#series']]]
];
const mod=(n,m)=>(n+m)%m;
const addr=(i,j)=>'./?v=studio13&site='+sites[i][0]+'&section='+sites[i][3][j][0];
const home='./?v=studio13';
const glyph=k=>'<span>'+symbol(k)+'</span>';
function cover(pic){
 if(pic==='flag')return '<svg class="prFlag" viewBox="0 0 180 165" aria-hidden="true"><path d="M28 155V10" stroke="#8ca3b0" stroke-width="5"/><path d="M31 17Q61 3 95 17T164 17V119Q135 133 95 119T31 119Z" fill="#fff"/><path d="M31 51Q61 37 95 51T164 51V119Q135 133 95 119T31 119Z" fill="#237ad2"/><path d="M31 85Q61 71 95 85T164 85V119Q135 133 95 119T31 119Z" fill="#db3b4b"/></svg>';
 return '<img alt="" draggable="false" src="'+(['tag0','shirthammer'].includes(pic)?'../assets/':'art/')+pic+'.webp">';
}
export function createPortal({tell,close,onFigure}){
 const list=$('navScroll'),menu=$('toolsList'),launcher=$('layout'),mask=$('shade');
 const portal=$('portal'),slides=$('slides'),sections=$('sections'),host=$('thematic');
 const main=$('workshop'),brand=$('wordmark'),intro=$('invite');
 // Position from the actual rail, including when the comparison page opens
 // the launcher directly. The first two months remain usable beside the menu.
 const rail=$('quickRail');
 function placeMenu(){
   if(menu.hidden)return;
   const headerBottom=$('mast').getBoundingClientRect().bottom;
   const w=document.documentElement.clientWidth;
   const calendar=$('quickCalendar');
   const dock=rail.getBoundingClientRect(),months=calendar?.getBoundingClientRect();
   const launcherRight=launcher.getBoundingClientRect().right;
   let left=dock.bottom>headerBottom?Math.max(launcherRight,dock.right):launcherRight,top=headerBottom;
   if(calendar&&!calendar.inert&&months.bottom>headerBottom&&months.width){
     if(w-months.right>=285)left=months.right;
     else top=months.bottom;
   }
   for(const el of [menu,mask]){
     el.style.setProperty('--menu-left',left+'px');
     el.style.setProperty('--menu-top',top+'px');
   }
 }
 const bounds=new ResizeObserver(placeMenu);
 [rail,$('mast')].forEach(node=>bounds.observe(node));
 const changes=new MutationObserver(placeMenu);
 changes.observe(menu,{attributes:true,attributeFilter:['hidden']});
 // initAgenda builds the calendar immediately after createPortal returns.
 queueMicrotask(()=>{
   const calendar=$('quickCalendar');
   if(calendar){
     bounds.observe(calendar);
     changes.observe(calendar,{attributes:true,attributeFilter:['inert','hidden']});
   }
 });
 window.addEventListener('resize',placeMenu);
 window.addEventListener('scroll',placeMenu,{passive:true});
 const closeMenu=(focus=false)=>{
  menu.hidden=mask.hidden=true;launcher.setAttribute('aria-expanded','false');
  if(focus)launcher.focus({preventScroll:true});
 };
 list.innerHTML=sites.map(([,name,tone,tools],i)=>'<div class="prGroup" style="--tone:'+tone+'"><a class="prRow" href="'+addr(i,0)+'" aria-label="'+name+'"></a>'+tools.map(([key,label,k],j)=>'<a class="prLink" data-app="'+key+'" href="'+addr(i,j)+'">'+glyph(k)+label+'</a>').join('')+'</div>').join('');
 const tiles=[...list.querySelectorAll('.prLink')];
 launcher.onclick=()=>{
   if(!menu.hidden)return closeMenu(true);
   menu.hidden=mask.hidden=false;launcher.setAttribute('aria-expanded','true');menu.scrollTop=0;placeMenu();
   tiles[0].focus({preventScroll:true});
 };
 mask.onclick=()=>closeMenu(true);
 // Tapping a rail control should both dismiss the menu and use that control,
 // even in browsers which don't focus buttons on tap.
 document.addEventListener('click',e=>{
  if(!menu.hidden&&e.target!==mask&&!menu.contains(e.target)&&!launcher.contains(e.target))closeMenu();
 },true);
 document.addEventListener('focusin',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!launcher.contains(e.target))closeMenu()});
 list.addEventListener('keydown',e=>{
  const n=tiles.indexOf(e.target);if(n<0)return;
  const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4,Home:-n,End:15-n};
  if(Object.hasOwn(shifts,e.key)){e.preventDefault();tiles[mod(n+shifts[e.key],16)].focus()}
 });
 let ticket=0,dispose,site=-1,part=0;
 const about=intro.onclick;
 const go=(i,j,replace=false)=>{
  if(i===site&&j===part)return;
  history[replace?'replaceState':'pushState'](null,'',i<0?home:addr(i,j));
  show(i,j);
 };
 const navigate=e=>{
  const a=e.target.closest('a');
  if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
  if(a.origin!==location.origin||a.pathname!==new URL('./',location.href).pathname)return;
  e.preventDefault();closeMenu();route(new URL(a.href),true);
 };
 menu.addEventListener('click',navigate);portal.addEventListener('click',navigate);
 function route(url,click=false){
  const i=sites.findIndex(([key])=>key===url.searchParams.get('site'));
  const j=Math.max(0,sites[i]?.[3].findIndex(([key])=>key===url.searchParams.get('section'))??0);
  if(click)go(i,j);else show(i,j);
 }
 function show(i,j){
  const active=++ticket;
  site=i;part=j;dispose?.();dispose=null;
  if($('modal').open)close();if($('preferences').open)$('preferences').close();closeMenu();
  host.replaceChildren();const figurine=i===3&&j===0;
  main.hidden=i!==-1&&!figurine;
  portal.hidden=i===-1;
  document.body.classList.toggle('themeActive',i>=0);
  document.body.classList.toggle('figureSite',figurine);
  intro.onclick=i<0?about:()=>go(-1,0);
  intro.title=i<0?'О студии':'На главную';
  intro.setAttribute('aria-label',intro.title);
  brand.textContent=i===-1?'ВАХТОВИК':sites[i][1].toUpperCase();
  document.title=(i===-1?'Вахтовик':sites[i][1]+' · '+sites[i][3][j][1])+' · VISUAL-STUDIO';
  if(onFigure)onFigure(figurine);
  if(i===-1){window.scrollTo(0,0);return}
  const [group,siteName,tone,tools]=sites[i], [key,label,k,pic,title,blurb,cta,action]=tools[j];
  portal.style.setProperty('--tone',tone);
  portal.className=i===3?'prMaker':'';
  if(slides.dataset.site!==group){
  slides.dataset.site=group;
  slides.innerHTML='<div class="prList">'+tools.map(([id,name,ic,src],n)=>'<a class="prSlide" draggable="false" href="'+addr(i,n)+'" data-n="'+n+'" aria-current="'+(j===n?'page':'false')+'">'+cover(src)+'<span>'+name+'</span></a>').join('')+'</div>'+
    '<button class="prArrow prBack" aria-label="Предыдущий раздел">'+symbol('down')+'</button><button class="prArrow prNext" aria-label="Следующий раздел">'+symbol('down')+'</button>';
  slides.querySelector('.prBack').onclick=()=>go(i,mod(part-1,4));
  slides.querySelector('.prNext').onclick=()=>go(i,mod(part+1,4));
  }else{
    for(const tile of slides.querySelectorAll('.prSlide'))tile.setAttribute('aria-current',Number(tile.dataset.n)===j?'page':'false');
  }
  sections.innerHTML='<a href="'+home+'" title="Виртуальная реальность" aria-label="На главную">'+symbol('grid')+'<span>На главную</span></a><div>'+tools.map(([id,name,ic],n)=>'<a href="'+addr(i,n)+'" aria-current="'+(j===n?'page':'false')+'">'+symbol(ic)+name+'</a>').join('')+'</div>';
  if(i===3&&j<3){
    if(!figurine){
      host.setAttribute('aria-busy','true');
      import('./workshop.mjs?v=studio13').then(({mountWorkshop})=>{
       if(ticket!==active)return;
       dispose=mountWorkshop(host,key);host.removeAttribute('aria-busy');
      }).catch(e=>{if(ticket===active){host.removeAttribute('aria-busy');tell('Не удалось открыть мастерскую. Обновите страницу.');console.error(e)}});
    }
  }else{
   host.removeAttribute('aria-busy');
   const extra={
    country:[['Справочник организаций','#companyPicker']],jobs:[['Поиск на Vacancies.Club','https://vacancies.club/?s=Газпром']],resume:[['Мои вакансии','#jobsNav']],
    photo:[['Генераторы изображений','https://ppc.world/articles/11-neyrosetey-dlya-generacii-izobrazheniy-v-2025-godu/'],['SYNTX.AI','https://syntx.ai/ru']],
    cards:[['Образец с голосом','audio']],videos:[['С Новым годом','[data-section=newyear]']],
    gifts:[['Жетоны и резка','#tokenNav'],['Сравнить макеты','../cut.html']]
   }[key]||[];
   host.innerHTML='<section class="prFeature"><div><h2>'+title+'</h2><p>'+blurb+'</p></div><div class="prActions"></div></section>';
   const actions=host.querySelector('.prActions');
   for(const [text,target] of [[cta,action],...extra]){
    const external=target.startsWith('http')||target.startsWith('../');
    const b=document.createElement(external?'a':'button');
    b.textContent=text;b.insertAdjacentHTML('beforeend',symbol('forward'));
    if(external){b.href=target;b.target='_blank';b.rel='noopener noreferrer'}
    else b.onclick=()=>{if(target==='audio')$('destinations').querySelector('[data-section=hello]').dispatchEvent(new CustomEvent('cardaudio'));else document.querySelector(target).click()};
    actions.append(b);
   }
  }
  if(active>1){window.scrollTo(0,0);if(document.activeElement===document.body)sections.querySelector('[aria-current=page]').focus({preventScroll:true})}
 }
 let start,skip=0;
 slides.addEventListener('pointerdown',e=>{if(e.target.closest('.prList'))start=[e.clientX,e.clientY,e.pointerId]});
 slides.addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start[2])return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.35){skip=performance.now()+320;go(site,mod(part-Math.sign(dx),4))}
 });
 slides.addEventListener('click',e=>{if(skip>performance.now()){e.preventDefault();e.stopPropagation()}},true);
 portal.addEventListener('keydown',e=>{
  if(!e.target.closest('#slides,#sections')||!['ArrowRight','ArrowLeft'].includes(e.key))return;
  e.preventDefault();go(site,mod(part+(e.key==='ArrowRight'?1:-1),4));sections.querySelector('[aria-current=page]').focus({preventScroll:true});
 });
 window.addEventListener('popstate',()=>route(new URL(location.href)));
 return {start:()=>route(new URL(location.href)),closeMenu:()=>{if(menu.hidden)return false;closeMenu(true);return true}};
}
