import {openOrgs} from './orgs.mjs?v=studio10';
import {icon} from './icons.mjs?v=studio10';
import {stories,byPose,categories,uniform} from './catalog.mjs?v=studio7';
import {places,poses,heads,jobs,role,initial} from './data.mjs?v=studio10';
import {surface,actor,get,getBackground,patch} from './art.mjs?v=studio10';
import {catalogTile,mountSpin} from './catalog3d.mjs?v=studio10';
import {sectionLetter,codeFor} from './collection.mjs?v=studio10';
import {storyPortrait} from './story-art.mjs?v=studio8';
import {arrange,preload} from './souvenir.mjs?v=studio10';

const el=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e};
const key=s=>s.toLowerCase().replaceAll('ё','е').trim();
const id=s=>document.getElementById(s);
const slotCount=25,portraitDB='vahta-portraits-1';
const examples=['cross','hips','hello','tablet','hammer','weld','cook'];
const titleByType={face:'Лицо',pose:'Модель',background:'Фон',job:'Профессия',company:'Организация',outfit:'Экипировка'};
const enterIcon='<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5v7q0 2-2 2H3m5-5-5 5 5 5"/></svg>';
const useLabel={face:'Выбрать лицо',pose:'Выбрать модель',background:'Выбрать фон',job:'Выбрать профессию',company:'Выбрать организацию',outfit:'Выбрать форму'};
let db;
async function portraits(method='getAll',arg){
 db??=new Promise((yes,no)=>{
   const req=indexedDB.open(portraitDB,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'slot'});
   req.onsuccess=()=>yes(req.result);
   req.onerror=()=>no(req.error);
 });
 const conn=await db;
 return new Promise((yes,no)=>{
   const tx=conn.transaction('pictures',method==='getAll'?'readonly':'readwrite');
   const req=tx.objectStore('pictures')[method](arg);
   tx.oncomplete=()=>yes(req.result);
   tx.onabort=tx.onerror=()=>no(tx.error);
 });
}

export async function readBackground(file){
 if(!/^image\/(jpeg|webp|png)$/i.test(file.type)||file.size>25*1024*1024)throw Error('Подойдёт JPG, PNG или WebP до 25 МБ.');
 const img=await createImageBitmap(file,{imageOrientation:'from-image'});
 try{
   if(!img.width||!img.height||img.width*img.height>6e7)throw Error('Выберите изображение до 60 мегапикселей.');
   let k=Math.min(1,2160/Math.max(img.width,img.height));
   for(let pass=0;pass<4;pass++,k*=.8){
     const c=surface(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k))),g=c.getContext('2d');
     g.fillStyle='#e2ebf4';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
     const src=c.toDataURL('image/jpeg',pass ? .86 : .93);
     if(src.startsWith('data:image/jpeg;base64,')&&src.length<2800000)return src;
   }
   throw Error('Не удалось уменьшить снимок. Попробуйте другой фон.');
 }finally{img.close()}
}

export function choosePanel({type,hero,index,dialog,close,warn,choose,upload,openCutout,storyChange,ownCompany}){
 if(type==='company')return openOrgs({hero,index,dialog,close,warn,choose});
 const isPose=type==='pose',isFace=type==='face',isBg=type==='background',canUpload=isPose||isFace||isBg;
 const letter=sectionLetter(type);
 const signal=dialog((letter?letter+' · ':'')+titleByType[type],`
 <div class="vPick" data-kind="${type}">
   <div class="vSide">
    <div class="vImage"><canvas width="560" height="610" id="vScene" aria-label="Предпросмотр"></canvas>
     <div id="vError" role="status" hidden></div>
     <button class="vPrev" id="vPrev" aria-label="Предыдущий вариант">${icon('down')}</button>
     <button class="vNext" id="vNext" aria-label="Следующий вариант">${icon('down')}</button>
    </div>
    <div class="vCaption">
      <div class="vDetails"><strong id="vTitle" aria-live="polite"></strong><span id="vNumber"></span></div>
      <button class="vPlay" id="vPlay" aria-label="Слайд-шоу" title="Слайд-шоу" aria-pressed="false"></button>
      ${canUpload?`<button class="btn pickUpload" id="vUpload" title="${isFace?'Загрузить своё фото':isPose?'Загрузить свою модель':'Загрузить свой фон'}">${icon('upload')}Загрузить</button>`:''}
      <button id="vApply" class="btn primary" aria-label="${useLabel[type]}" title="${useLabel[type]}">${enterIcon}Выбрать</button>
    </div>
   </div>
   <div class="vOptions">
    ${isPose?`<div class="vFilters"><input type="search" id="storySearch" aria-label="Найти модель или сюжет" placeholder="Поиск модели">
      <div class="vChips" id="vChips" role="group" aria-label="Темы"></div></div>`:''}
    ${isFace?'<p class="vLabel">Готовые лица</p>':''}
    <div class="vTiles" id="vTiles" role="group" aria-label="Варианты"></div>
    <p id="vNone" class="hint" hidden>Совпадений нет. Выберите другую тему или измените запрос.</p>
    ${isFace?`<div class="vOwn"><p class="vLabel">Мои портреты</p><span id="vFree"></span></div>
    <div id="vSlots" role="group" aria-label="Рамки для своих портретов"></div>
    <div id="vManage" hidden><button id="vChange">${icon('camera')}Заменить</button><button id="vRemove">${icon('trash')}Удалить</button></div>
    <p class="hint">Нажмите на пустую рамку, чтобы сохранить портрет в этом браузере. Фото не отправляется на сервер.</p>`:''}
    ${isPose?'<p class="hint">Можно заменить героя на снимок в полный рост для иллюстрации. Для 3D выберите готовую модель.</p>':''}
    ${isBg?'<p class="hint">Свой фон останется при смене модели. Чтобы вернуться к готовому фону, выберите его здесь.</p>':''}
    ${isFace||isPose?'<p class="vNote" id="vNote" hidden></p>':''}
   </div>
 </div>`,true);
 const root=id('modal');root.classList.add('isChoice');
 const view=id('vScene'),grid=id('vTiles'),apply=id('vApply'),play=id('vPlay'),map=new Map();
 const choices=[];let repaint,indicator,current,serial=0,interval=0,category=0,alive=true,files=[],selectedSlot=-1;
 const spin=mountSpin({view,type,signal,hero,pause:()=>togglePlay(false)});
 const add=(k,label,fields,src,extra={})=>choices.push({k,label,fields,src,code:letter?codeFor(type,choices.length):'',...extra});
 switch(type){
   case 'background':
     Object.entries(places).forEach(([place,label],i)=>add(i,label,{place,background:null},'art/'+place+'.webp'));
     if(hero.background)add('own','Свой фон',{background:hero.background},hero.background);
     break;
   case 'face':
     heads.slice(0,5).forEach((label,face)=>add(face,face===0&&byPose[hero.pose]?'Лицо из сюжета':label,{face,photo:null,detail:false,cutout:null},'art/person'+face+'.webp'));
     break;
   case 'pose':
     [byPose.hug,...stories.filter(s=>s.id!=='hug')].forEach(s=>add(s.i,s.label,storyChange(s),null,{story:s,category:s.cat}));
     examples.forEach(pose=>add(pose,poses[pose],{pose,cutout:null},'art/'+pose+'.webp',{category:4}));
     if(hero.cutout)add('own','Своя модель',{cutout:hero.cutout},hero.cutout,{category:5});
     break;
   case 'job':
     for(const [job,[name]] of Object.entries(jobs)){
       const keep=byPose[hero.pose]&&!['chef','welder'].includes(job);
       add(job,name,keep?{job}:{...role(job),...(hero.company?uniform(hero.company):{}),cutout:null},null,{symbol:'case'});
     }
     break;
   case 'outfit':
     for(const option of id('outfit').options){
       const v=option.value,p=v==='winter'?'cross':v;
       add(v,option.textContent,{pose:p,hat:v==='cook'?1:hero.hat,cutout:null},'art/'+p+'.webp');
     }
     break;
 }
 function addThumb(o,destination=grid){
   const b=el('button','vThumb');map.set(o,b);
   b.type='button';b.setAttribute('aria-label',o.label);b.title=o.label;
   if(o.code){b.dataset.code=o.code;b.title=o.code+' · '+o.label}
   if((isPose||type==='outfit')&&o.fields.pose){
     b.append(catalogTile(o.fields.pose,null,hero.standName||hero.name));
   }else if(isFace&&o.slot==null){
     b.append(catalogTile(hero.pose,o.k));
   }else if(o.src){
     const img=new Image();img.alt='';img.src=o.src;b.append(img);
   }else if(o.slot!=null)b.append(patch(o.fields.photo));
   else if(o.color){const dot=el('i','vSwatch');dot.style.backgroundColor=o.color;b.append(dot)}
   else b.innerHTML=icon(o.symbol);
   if(!isFace)b.append(el('span','',o.label));
   b.onclick=()=>focus(o,true);
   destination.append(b);return b;
 }
 choices.forEach(o=>addThumb(o));
 // An imported legacy face or a one-off photo remains available without
 // filling any empty slot or changing the five samples.
 let own=(isFace&&(hero.photo||hero.face>=5))?{k:'project',code:'C6',label:hero.photo?'Своё фото':'Лицо из проекта',fields:{face:hero.face,photo:hero.photo,cutout:null}}:null;
 const available=()=>choices.filter(o=>!map.get(o).hidden).concat(files,own?[own]:[]);
 function updateNum(){
   const list=available(),i=list.indexOf(current);
   const number=current?.code||((i+1)+'');
   id('vNumber').textContent=i<0?'':number+' / '+(current===own?choices.length+1:current?.code?choices.length:list.length);
   play.disabled=id('vPrev').disabled=id('vNext').disabled=list.length<2;
   apply.disabled=!current;
 }
 function togglePlay(on){
   clearInterval(interval);interval=0;
   if(on)interval=setInterval(()=>{if(!document.hidden)step(1,false)},3200);
   play.setAttribute('aria-pressed',!!on);
   play.innerHTML='<svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">'+
     (on?'<rect x="3" y="3" width="10" height="10" rx="1.5"/>':'<path d="M3.5 1.5 14 8 3.5 14.5Z"/>')+'</svg>'+(on?'Стоп':'Авто');
   play.title=on?'Остановить слайд-шоу':'Слайд-шоу';
   play.setAttribute('aria-label',play.title);
 }
 const resize=new ResizeObserver(()=>repaint?.());
 resize.observe(view);
 signal.addEventListener('abort',()=>{
   alive=false;clearInterval(interval);clearTimeout(indicator);
   resize.disconnect();root.classList.remove('isChoice');
 },{once:true});
 async function focus(o,manual=false,scroll=false){
   if(!alive)return;
   if(manual)togglePlay(false);
   const unchanged=current===o&&o;
   current=o;selectedSlot=o?.slot??-1;
   for(const [item,btn] of map)btn.setAttribute('aria-pressed',item===o);
   if(scroll&&o){
     const elem=map.get(o),box=grid.parentElement;
     if(elem&&box.scrollHeight>box.clientHeight+2){
       const rr=elem.getBoundingClientRect(),r=box.getBoundingClientRect();
       if(elem.offsetTop===grid.firstElementChild?.offsetTop&&elem.parentElement===grid)box.scrollTop=0;
       else if(rr.bottom>r.bottom||rr.top<r.top)box.scrollTop+=rr.top-r.top-(r.height-rr.height)/2;
     }
   }
   updateNum();id('vTitle').textContent=o?.label||'Ничего не найдено';
   if(isFace){
     id('vManage').hidden=selectedSlot<0;
     id('vRemove').textContent='Удалить';
     id('vRemove').removeAttribute('data-confirm');
   }
   if(unchanged&&id('vError').hidden)return;
   const task=++serial,err=id('vError');
   repaint=null;clearTimeout(indicator);err.hidden=true;
   view.setAttribute('aria-busy',String(!!o));
   if(!o){spin(null);view.getContext('2d').clearRect(0,0,view.width,view.height);return}
   indicator=setTimeout(()=>{err.textContent='Загрузка…';err.hidden=false},350);
   // The catalog contains immutable examples. Only the explicit selection
   // below passes the requested fields back to the user's separate draft.
   const scene=isPose&&!o.fields.cutout
     ?{...initial(),pose:o.fields.pose,place:o.story?.place||(o.fields.pose==='cook'?'diner':'north')}
     :{...hero,...o.fields,group:[]};
   spin(scene);
   if(isPose||isFace){
     const note=id('vNote');note.hidden=!hero.cutout||!!scene.cutout;
     note.textContent='Новая модель или лицо вернут фигурку вместо загруженного силуэта.';
   }
   try{
     // No WebP round-trip or mesh build is required to browse the catalog.
     const storyFace=isFace&&!scene.photo&&!scene.face&&byPose[scene.pose];
     const src=isBg?await getBackground(scene):isFace
       ?(storyFace?await actor(scene):scene.photo?patch(scene.photo):await get('person'+scene.face))
       :await preload(scene);
     if(task!==serial||!alive)return;
     repaint=()=>{
       const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);
       const ratio=Math.min(2,Math.max(1.4,devicePixelRatio||1),Math.sqrt(1200000/(w*h)));
       view.width=Math.round(w*ratio);view.height=Math.round(h*ratio);
       const W=view.width,H=view.height,g=view.getContext('2d');
       g.imageSmoothingQuality='high';
       if(isFace){
         if(storyFace){
           const [x,t,width]=storyPortrait(scene.pose,src),scale=H/(width*1.72);
           g.drawImage(src,W/2-x*scale,H*.04-t*scale,src.width*scale,src.height*scale);
         }else{
           const size=Math.min(H*.94,W*.82);
           g.drawImage(src,(W-size)/2,(H-size)/2,size,size);
         }
       }else if(isBg){
         // Keep custom backgrounds uncropped so the complete photo is visible.
         const fit=scene.background?Math.min:Math.max,k=fit(W/src.width,H/src.height);
         g.drawImage(src,(W-src.width*k)/2,(H-src.height*k)/2,src.width*k,src.height*k);
       }else arrange(view,src,{top:H*.045,bottom:H*.055});
     };
     repaint();err.hidden=true;
   }catch{
     if(task!==serial||!alive)return;
     view.getContext('2d').clearRect(0,0,view.width,view.height);
     err.textContent='Не удалось загрузить пример. Выберите другой вариант.';err.hidden=false;
   }finally{
     if(alive&&task===serial){clearTimeout(indicator);view.setAttribute('aria-busy','false')}
   }
 }
 function step(delta,manual=true){
   const list=available();if(!list.length)return;
   const n=list.indexOf(current);
   focus(list[(n+delta+list.length)%list.length],manual,true);
 }
 id('vPrev').onclick=()=>step(-1);id('vNext').onclick=()=>step(1);
 togglePlay(false);play.onclick=()=>togglePlay(!interval);
 root.addEventListener('keydown',e=>{
   if(e.target.matches('textarea,input,select'))return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 },{signal});
 let start;
 view.onpointerdown=e=>{start=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId)};
 view.onpointercancel=()=>start=null;
 view.onpointerup=e=>{if(start){const dx=e.clientX-start[0];if(Math.abs(dx)>36&&Math.abs(dx)>Math.abs(e.clientY-start[1]))step(dx<0?1:-1)}start=null};
 if(isPose){
   const filters=id('vChips'),input=id('storySearch');
   const filter=which=>{
     category=which;togglePlay(false);
     const q=key(input.value);
     choices.forEach(o=>map.get(o).hidden=!!(category&&o.category!==category)||!key(o.code+' '+o.label+' '+(o.story?jobs[o.story.job][0]:'')).includes(q));
     Array.from(filters.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===category));
     grid.parentElement.scrollTop=0;
     const results=available();
     id('vNone').hidden=!!results.length;
     focus(results.includes(current)?current:results[0]);
   };
   [...categories,'Базовые'].forEach((name,i)=>{
     const b=el('button','',name);b.setAttribute('aria-pressed',i===0);
     b.onclick=()=>filter(i);filters.append(b);
   });
   input.oninput=()=>filter(category);
 }
 if(isFace){

   const destination=id('vSlots');
   function drawSlots(){
     const data=new Map(files.map(x=>[x.slot,x]));
     destination.replaceChildren();
     for(let n=0;n<slotCount;n++){
       let b;
       if(data.has(n))b=addThumb(data.get(n),destination);
       else{
         b=el('button','vBlank');b.innerHTML=icon('plus');
         const title='Загрузить портрет в рамку '+(n+1);
         b.title=title;b.setAttribute('aria-label',title);
         b.onclick=()=>{togglePlay(false);upload({slot:n})};destination.append(b);
       }

     }
     id('vFree').textContent=files.length+' / '+slotCount;updateNum();
   }
   drawSlots();
   portraits().then(all=>{
     if(!alive)return;
     files=all.map(({slot,photo})=>({slot,k:'slot'+slot,label:'Портрет '+(slot+1),fields:{photo,detail:false,cutout:null}}));
     drawSlots();
     if(hero.photo&&own){
       const active=files.find(o=>o.k===index)||files.find(o=>o.fields.photo.rgba===hero.photo.rgba&&['zoom','dx','dy'].every(k=>hero.photo[k]===o.fields.photo[k]));
       if(active){
         const initiallySelected=current===own;
         own=null;
         if(initiallySelected)focus(active,false,true);else updateNum();
       }
     }
   }).catch(()=>{if(alive)id('vFree').textContent='Без сохранения'});
   id('vChange').onclick=()=>{togglePlay(false);upload({slot:selectedSlot})};
   id('vRemove').onclick=async e=>{
     togglePlay(false);
     const b=e.currentTarget;
     if(!b.dataset.confirm){b.textContent='Удалить из рамки?';b.dataset.confirm='1';return}
     try{
       const item=current;
       await portraits('delete',item.slot);if(!alive)return;
       files=files.filter(f=>f!==item);map.delete(item);drawSlots();focus(choices[0]);
     }catch{if(alive)warn('Не удалось убрать фото из рамки.')}
   };
 }
 if(canUpload)id('vUpload').onclick=()=>{
   togglePlay(false);if(isPose)openCutout();else upload(isBg?{background:true}:{});
 };
 apply.onclick=()=>{if(current){const choice=current;close();choose(choice.fields,choice.k)}};
 const active={pose:hero.cutout?'own':byPose[hero.pose]?.i??hero.pose,face:hero.face,background:hero.background?'own':Object.keys(places).indexOf(hero.place),job:hero.job,outfit:id('outfit').value};
 const selected=((index==null||String(index).startsWith('slot'))&&own)||choices.find(x=>x.k===(index??active[type]))||choices[0];
 focus(selected,false,true);
}

export function storePortrait(slot,photo){return portraits('put',{slot,photo})}
