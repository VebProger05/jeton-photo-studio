import {entriesFor,sectionLetter,companyTile} from './collection.mjs?v=studio12';
import {catalogTile} from './catalog3d.mjs?v=studio12';

const addLabels={
 company:'Своя организация',background:'Загрузить свой фон',face:'Загрузить своё фото',
 pose:'Загрузить свою модель',card:'Загрузить свою открытку',audio:'Своё фото для открытки со звуком',
 hello:'Загрузить своё фото',newyear:'Загрузить своё фото',song:'Загрузить свои стихи'
};
const svg=(d,filled=false)=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="'+(filled?'currentColor':'none')+'"><path d="'+d+'"/></svg>';
const arrow=svg('M9 5l7 7-7 7');
const play=svg('M7 4l12 8-12 8Z',true);
const note=svg('M9 18V5l12-3v13M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M21 15a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0');
const media=['hello','newyear','song'];
function element(tag,cls,text){
 const el=document.createElement(tag);el.className=cls;
 if(text!==undefined)el.textContent=text;
 return el;
}
function picture(src,cls=''){
 const img=new Image();img.src=src;img.alt='';img.draggable=false;img.className=cls;
 return img;
}
function preview(category,{i,id,url,time},hero){
 const art=element('span','ovArt');
 art.setAttribute('aria-hidden','true');
 if(category==='company')art.append(companyTile(id));
 else if(url)art.append(picture(url));
 else if(category==='pose')art.append(catalogTile(id));
 else if(category==='face')art.append(catalogTile(hero.pose,i));
 else art.append(picture('art/'+id+'.webp'));
 if(category==='hello')art.append(picture('art/hello.webp','ovWorker'));
 if(media.includes(category)||i==='audio'){
   const watch=element('span','ovWatch');
   watch.innerHTML=category==='song'?note:play;
   art.append(watch);
 }
 if(time)art.append(element('span','ovTime','0:'+String(time).padStart(2,'0')));
 return art;
}

export function openOverview({dialog,icon,hero,open}){
 const signal=dialog('Каталог',`
  <section id="vaOverview" aria-label="Разделы каталога">
   <div class="ovToolbar">
    <div role="group" aria-label="Направление прокрутки" class="ovAxes">
     <button data-axis="v" type="button">${svg('M12 3v18m-5-13 5-5 5 5M7 16l5 5 5-5')}Вертикально</button>
     <button data-axis="h" type="button">${svg('M3 12h18m-13-5-5 5 5 5M16 7l5 5-5 5')}Горизонтально</button>
    </div>
    <button type="button" class="ovPlay"></button>
    <button type="button" class="ovCustom" aria-expanded="false" aria-controls="ovUpload">${icon('plus')}Добавить${icon('down')}</button>
   </div>
   <div id="ovUpload" hidden role="group" aria-label="Свои материалы">
    <button data-target="company">${icon('building')}Организация</button>
    <button data-target="background">${icon('picture')}Фон</button>
    <button data-target="face">${icon('user')}Лицо</button>
    <button data-target="pose">${icon('users')}Модель</button>
    <button data-target="card">${icon('picture')}Открытка</button>
    <button data-target="audio">${icon('picture')}Со звуком</button>
    <button data-target="hello">${icon('movie')}Ролик</button>
    <button data-target="newyear">${icon('movie')}Фильм</button>
    <button data-target="song">${note}Стихи</button>
   </div>
   <div class="ovLanes"></div>
  </section>`,true);
 const root=document.getElementById('vaOverview'),modal=root.closest('dialog');
 const top=modal.querySelector('.dialogHead'),bar=root.querySelector('.ovToolbar');
 modal.classList.add('overviewOpen');
 top.insertBefore(bar,top.lastElementChild);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=!reduced.matches,vertical=innerWidth>=820;
 const axes=bar.querySelectorAll('[data-axis]'),pause=bar.querySelector('.ovPlay');
 const custom=bar.querySelector('.ovCustom'),uploads=root.querySelector('#ovUpload');
 custom.onclick=()=>{
   uploads.hidden=!uploads.hidden;
   custom.setAttribute('aria-expanded',String(!uploads.hidden));
   if(!uploads.hidden)modal.scrollTop=0;
 };
 for(const b of uploads.children){
   b.title=addLabels[b.dataset.target];
   b.onclick=()=>open(b.dataset.target,'upload');
 }
 function setPlaying(on){
   playing=on;
   pause.innerHTML=(on?svg('M6 6h12v12H6Z',true):play)+(on?'Стоп':'Пуск');
   pause.title=on?'Остановить смену картинок':'Включить смену картинок';
   pause.setAttribute('aria-pressed',String(!on));
 }
 pause.onclick=()=>setPlaying(!playing);
 setPlaying(playing);
 reduced.addEventListener('change',e=>{if(e.matches)setPlaying(false)},{signal});
 const manual=()=>{if(playing)setPlaying(false)};

 const lanes=[];
 for(const [category,title,entries] of entriesFor(hero)){
   const lane=element('section','ovLane ov-'+category);
   lane.setAttribute('aria-label',title);
   const label=addLabels[category];
   lane.innerHTML=`<div class="ovHead">
     <button class="ovName" type="button" aria-haspopup="dialog"><span>${sectionLetter(category)}</span>${title}</button>
     <div class="ovStep">
       <button type="button" aria-label="${title} · Назад">${arrow}</button>
       <button type="button" aria-label="${title} · Вперёд">${arrow}</button>
     </div>
   </div>
   <div class="ovRail" role="group" aria-label="${title}"></div>
   <button type="button" class="ovAdd" data-target="${category}" aria-label="${label} · ${title}" title="${label}">${icon(category==='company'?'plus':'upload')}<span>${label}</span></button>`;
   lane.querySelector('.ovName').onclick=()=>open(category);
   lane.querySelector('.ovAdd').onclick=()=>open(category,'upload');
   root.querySelector('.ovLanes').append(lane);
   const rail=lane.querySelector('.ovRail');
   const items=entries.map(entry=>{
     const {i,name,selected,code}=entry;
     const item=element('button','ovTile');
     item.type='button';item.title=code+' · '+name;
     item.dataset.code=code;
     item.setAttribute('aria-haspopup','dialog');
     item.setAttribute('aria-label',code+' из '+entries.length+' · '+name);
     item.onclick=()=>i==='audio'?open('audio'):media.includes(category)?open(category):open(category,i);
     if(selected){
       item.setAttribute('aria-current','true');
       item.innerHTML='<i>'+icon('check')+'</i>';
     }
     const codeBox=element('span','ovCode',code);
     codeBox.append(element('span','ovTotal',' / '+entries.length));
     item.append(preview(category,entry,hero),codeBox,element('span','ovLabel',name));
     rail.append(item);
     return item;
   });
   for(let i=items.length;i<4;i++){
     const blank=element('span','ovBlank');blank.setAttribute('aria-hidden','true');
     rail.append(blank);
   }
   const [prev,next]=lane.querySelectorAll('.ovStep button');
   const position=()=>vertical?rail.scrollTop:rail.scrollLeft;
   const spacing=()=>{
     const first=rail.children[0].getBoundingClientRect(),second=rail.children[1].getBoundingClientRect();
     return vertical?second.top-first.top:second.left-first.left;
   };
   const visible=()=>Math.round((vertical?rail.clientHeight:rail.clientWidth)/spacing())||1;
   let current=Math.max(0,entries.findIndex(e=>e.selected)),tab=current;
   function anchor(index){
     if(items[tab])items[tab].tabIndex=-1;
     tab=index;
     if(items[tab])items[tab].tabIndex=0;
   }
   items.forEach(item=>item.tabIndex=-1);
   function align(index,animate=false){
     const end=Math.max(0,items.length-visible());
     current=Math.max(0,Math.min(index,end));
     const offset=current*spacing();
     anchor(current);
     prev.disabled=next.disabled=!end;
     rail.scrollTo({top:vertical?offset:0,left:vertical?0:offset,behavior:animate&&!reduced.matches?'smooth':'instant'});
   }
   function step(dir){
     const end=items.length-visible();
     if(end<1)return;
     const next=current+dir;
     align(next<0?end:next>end?0:next,next>=0&&next<=end);
   }
   prev.onclick=()=>{manual();step(-1)};
   next.onclick=()=>{manual();step(1)};
   rail.addEventListener('touchstart',manual,{passive:true});
   rail.addEventListener('wheel',manual,{passive:true});
   rail.addEventListener('scroll',()=>{
     const index=Math.max(0,Math.min(Math.round(position()/spacing()),items.length-visible()));
     if(index===current)return;
     current=index;
     if(!rail.contains(document.activeElement))anchor(index);
   },{passive:true});
   rail.addEventListener('keydown',e=>{
     const start=items.indexOf(e.target);
     if(start<0)return;
     let index;
     if(e.key==='Home')index=0;
     else if(e.key==='End')index=items.length-1;
     else if(['ArrowDown','ArrowRight'].includes(e.key))index=(start+1)%items.length;
     else if(['ArrowUp','ArrowLeft'].includes(e.key))index=(start+items.length-1)%items.length;
     else return;
     e.preventDefault();manual();
     const first=Math.round(position()/spacing());
     const pos=Math.max(index-visible()+1,Math.min(first,index));
     align(pos);anchor(index);items[index].focus({preventScroll:true});
     lane.scrollIntoView({block:'nearest',inline:'nearest'});
   });
   lanes.push({lane,align:()=>align(current),step,prev});
 }
 function direction(v){
   vertical=v;
   root.dataset.dir=v?'v':'h';
   axes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.axis===root.dataset.dir)));
   lanes.forEach(lane=>lane.align());
   modal.scrollTop=0;
 }
 axes.forEach(b=>b.onclick=()=>direction(b.dataset.axis==='v'));
 direction(vertical);
 const resize=new ResizeObserver(()=>lanes.forEach(lane=>lane.align()));
 resize.observe(root.querySelector('.ovLanes'));
 let tick=0;
 const timer=setInterval(()=>{
   if(!playing||document.hidden)return;
   const area=modal.getBoundingClientRect();
   for(let n=0;n<lanes.length;n++){
     const {lane,step,prev}=lanes[tick++%lanes.length];
     if(prev.disabled||lane.matches(':hover,:focus-within'))continue;
     const bounds=lane.getBoundingClientRect();
     if(bounds.bottom>area.top+top.offsetHeight&&bounds.top<area.bottom){step(1);return}
   }
 },1600);
 signal.addEventListener('abort',()=>{
   clearInterval(timer);resize.disconnect();bar.remove();modal.classList.remove('overviewOpen');
 },{once:true});
}
