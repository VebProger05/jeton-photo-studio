const $=id=>document.getElementById(id);
const safeRead=k=>{try{return localStorage.getItem('vahta.studio.'+k)}catch{return null}};
const saveLocal=(k,v)=>{try{localStorage.setItem('vahta.studio.'+k,v);return true}catch{return false}};

export function mountStudio(ctx){
 const {dialog,modal,close,icon,tell,warn,download,shelf,applyName,map,village,guide,companies,models,render}=ctx;
 const menu=$('toolsList'),button=$('constructorBtn');
 function showMenu(open){
   menu.hidden=!open;
   button.setAttribute('aria-expanded',String(open));
 }
 button.onclick=()=>showMenu(menu.hidden);
 button.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();showMenu(true);menu.firstElementChild.focus()}};
 menu.onkeydown=e=>{
   const buttons=[...menu.querySelectorAll('button')],n=buttons.indexOf(document.activeElement);
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     buttons[(n+buttons.length+(e.key==='ArrowUp'?-1:1))%buttons.length].focus();e.preventDefault();
   }
 };
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!menu.hidden){showMenu(false);button.focus();e.preventDefault()}
 });
 document.addEventListener('click',e=>{
   if(!menu.hidden&&!button.contains(e.target)){
     if(menu.contains(e.target))button.focus({preventScroll:true});
     showMenu(false);
   }
 },true);
 document.addEventListener('focusin',e=>{if(!e.target.closest('.vsMenu'))showMenu(false)});
 function compact(stacked,scroll){
   document.body.classList.toggle('stacked',stacked);
   for(const id of ['layout','stackLayout']){
     const b=$(id);
     b.setAttribute('aria-pressed',String(stacked));
     b.setAttribute('title',stacked?'Модель рядом с каталогом':'Модель над каталогом');
     b.setAttribute('aria-label',b.title);
   }
   if(scroll){
     $('controls').scrollTop=0;
     window.scrollTo({top:0,behavior:'instant'});
     saveLocal('stack',stacked?'1':'0');
     requestAnimationFrame(render);
   }
 }
 compact(safeRead('stack')==='1');
 $('layout').onclick=$('stackLayout').onclick=()=>compact(!document.body.classList.contains('stacked'),true);
 let profile=null;
 try{
   const p=JSON.parse(safeRead('profile'));
   if(p&&p.name?.trim()&&typeof p.job==='string')profile=p;
 }catch{}
 function userLabel(){
   $('register').querySelector('span').textContent=profile?.name||'Регистрация';
   $('register').title=profile?'Мой профиль':'Регистрация на этом устройстве';
 }
 userLabel();
 function registration(){
   dialog(profile?'Мой профиль':'Регистрация на устройстве',`
    <form class="vsProfile">
     <p>Профиль хранится в этом браузере. Имя можно перенести на иллюстрацию. Пароль и электронная почта не нужны.</p>
     <label>Имя или псевдоним<input name="nick" required maxlength="20" autocomplete="nickname" placeholder="Как к вам обращаться?"></label>
     <label>Профессия или должность<input name="job" maxlength="42" placeholder="Например, мастер участка"></label>
     <label class="tick"><input type="checkbox" name="apply" checked> Использовать имя в конструкторе</label>
     <div class="foot">${profile?'<button id="forget" type="button" class="btn">Сбросить профиль</button>':''}<button type="submit" class="btn primary">${profile?'Сохранить':'Создать профиль'}</button></div>
    </form>`);
   const form=modal.querySelector('.vsProfile');
   form.elements.nick.value=profile?.name||'';
   form.elements.job.value=profile?.job||'';
   form.onsubmit=e=>{
    e.preventDefault();const name=form.elements.nick.value.trim(),job=form.elements.job.value.trim();
    if(!name)return warn('Укажите имя.');
    if(!saveLocal('profile',JSON.stringify({name,job})))return warn('В браузере отключено сохранение данных.');
    profile={name,job};userLabel();if(form.elements.apply.checked)applyName(name,job);
    close();tell('Профиль сохранён в этом браузере');
   };
   if(profile)$('forget').onclick=()=>{
     if(!saveLocal('profile',''))return warn('Не удалось сбросить профиль.');
     profile=null;userLabel();close();tell('Профиль сброшен. Герои и библиотека сохранены.');
   };
 }
 function tokens(){
   dialog('Жетоны','<iframe title="Двусторонний жетон" id="otisk" src="otisk.html?v=studio7"></iframe>',true);
 }
 async function library(){
   const signal=dialog('Моя библиотека','<progress aria-label="Открываем библиотеку"></progress>');
   try{
     const {openLibrary}=await import('./library.mjs?v=studio7');
     if(!signal.aborted)openLibrary({dialog,modal,icon,warn,tell,download,shelf,resume:()=>$('resumeNav').click()});
   }catch(e){if(!signal.aborted){$('inner').querySelector('progress')?.remove();warn('Не удалось открыть библиотеку. Обновите страницу.');console.error(e)}}
 }
 function invite(){
   const slides=[
     ['newyear4','Добро пожаловать на вахту!','Здесь можно собрать подарок коллеге, рассказать о своей профессии и показать близким жизнь на Севере.','Посмотреть посёлок',village],
     ['forest','Ваш герой в миниатюре','Примерьте рабочую форму, добавьте свой портрет и выберите надпись для фигурки. Рассмотрите её со всех сторон.','Выбрать модель',models],
     ['newyear3','Скажите спасибо','Запишите поздравление своим голосом. Мелодию и зимний пейзаж можно выбрать в редакторе открыток.','Создать открытку',()=>$('holiday').click()],
     ['rig','Отметьте свою вахту','Найдите организацию на карте или добавьте свою точку. Сохраните название объекта на подставке.','Открыть карту',map],
     ['camp','Расскажите о себе','Соберите резюме из блоков и добавьте короткую видеовизитку. Если нужна подсказка, спросите Мишутку.','Мои резюме',()=>$('resumeNav').click()]
   ];
   const signal=dialog('VISUAL-STUDIO',`<section class="vsInvite" aria-label="Знакомство со студией" aria-roledescription="Слайдер">
     <div id="vsPhoto"><img alt="" src="art/newyear4.webp"><img alt="" hidden src="art/hug.webp" class="vsHug"></div>
     <div class="vsWords"><small></small><h3></h3><p></p><button class="btn primary" id="vsGo"></button></div>
     <div class="vsPager">
      <button aria-label="Назад" id="vsLeft">${icon('down')}</button>
      ${slides.map((s,i)=>'<button data-step="'+i+'" aria-label="'+s[1]+'"></button>').join('')}
      <button aria-label="Вперёд" id="vsRight">${icon('down')}</button>
      <button id="vsPlay"></button>
     </div>
    </section>`,true);
   const box=modal.querySelector('.vsInvite');
   let step=0,timer=0;
   function show(i){
     step=(i+slides.length)%slides.length;
     const [pic,title,body,cta,go]=slides[step];
     const photo=$('vsPhoto').firstElementChild;
     photo.src='art/'+pic+'.webp';photo.nextElementSibling.hidden=step!==1;
     box.querySelector('small').textContent='ВАХТОВИК  /  0'+(step+1);
     box.querySelector('h3').textContent=title;box.querySelector('p').textContent=body;
     $('vsGo').textContent=cta;$('vsGo').onclick=go;
     for(const b of box.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===step));
   }
   function auto(on){
     clearInterval(timer);timer=on?setInterval(()=>show(step+1),7200):0;
     $('vsPlay').textContent=on?'Пауза':'Авто';
   }
   function go(n){auto(false);show(n)}
   $('vsLeft').onclick=()=>go(step-1);$('vsRight').onclick=()=>go(step+1);
   for(const b of box.querySelectorAll('[data-step]'))b.onclick=()=>go(+b.dataset.step);
   $('vsPlay').onclick=()=>auto(!timer);
   let x;
   box.ontouchstart=e=>x=e.changedTouches[0].clientX;
   box.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>45)go(step-Math.sign(dx))};
   document.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')go(step-1);if(e.key==='ArrowRight')go(step+1)},{signal});
   signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
   show(0);auto(!matchMedia('(prefers-reduced-motion: reduce)').matches);
 }
 for(const [id,fn] of Object.entries({invite,register:registration,tokenNav:tokens,figureNav:models,
  libraryNav:library,openDirectory:companies,openMap:map,mapNav:map,villageNav:village,openVillage:village,tourHelp:()=>$('help').click()})){
   $(id).onclick=fn;
 }
 return {library,map,village,companies,registration,tokens};
}
