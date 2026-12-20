import {places,heads,poses} from './data.mjs?v=studio5';
import {byPose,stories} from './catalog.mjs?v=studio5';
import {storyTile} from './story-art.mjs?v=studio5';
import {thumb} from './art.mjs?v=studio5';

const uploadText={
 background:'Загрузить свой фон',face:'Загрузить своё фото',pose:'Загрузить свою позу',card:'Загрузить свою открытку'
};
const samples=[
 ['audio','Открытка со звуком','newyear4',6],
 ['hello','Мини-ролик «Привет!»','camp',4],
 ['newyear','С Новым годом!','newyear1',9]
];
const svg=(d,filled=false)=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="'+(filled?'currentColor':'none')+'"><path d="'+d+'"/></svg>';
const arrow=svg('M9 5l7 7-7 7');
const play=svg('M7 4l12 8-12 8Z',true);
const src=url=>'art/'+url+'.webp';

function options(hero){
 const backgrounds=Object.entries(places).map(([id,name],i)=>({i,name,id,selected:!hero.background&&hero.place===id}));
 const faces=heads.slice(0,5).map((name,i)=>({
   i,name:i===0&&byPose[hero.pose]?'Из сюжета':name,id:'person'+i,selected:!hero.photo&&i===hero.face&&!hero.cutout
 }));
 const storyPoses=[byPose.hug,...stories.filter(s=>s.id!=='hug')].map(({i,label:name,id})=>({i,name,story:i,selected:hero.pose===id&&!hero.cutout}));
 for(const [id,name] of Object.entries(poses)){
   if(!byPose[id])storyPoses.push({id,i:id,name,selected:hero.pose===id&&!hero.cutout});
 }
 if(hero.background)backgrounds.unshift({i:'own',name:'Свой фон',url:hero.background,selected:true});
 if(hero.cutout)storyPoses.unshift({i:'own',name:'Своя поза',url:hero.cutout,selected:true});
 const cards=['Наша команда','Вахтовый посёлок','За общим столом','Полярное сияние'].map((name,i)=>({name,i,id:'newyear'+(i+1)}));
 return [['background','Фон',backgrounds],['face','Лицо',faces],['pose','Поза',storyPoses],['card','Открытка с текстом',cards]];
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
    <button type="button" class="ovCustom" aria-expanded="false" aria-controls="ovUpload">${icon('camera')}Свои фото${icon('down')}</button>
   </div>
   <div id="ovUpload" hidden role="group" aria-label="Свои фото">
    <button data-target="background">${icon('picture')}Свой фон</button>
    <button data-target="face">${icon('user')}Своё лицо</button>
    <button data-target="pose">${icon('users')}Своя поза</button>
    <button data-target="card">${icon('picture')}Открытка</button>
    <button data-target="audio">${icon('picture')}Со звуком</button>
    <button data-target="hello">${icon('movie')}Привет!</button>
    <button data-target="newyear">${icon('movie')}Новый год</button>
   </div>
   <div class="ovLanes"></div>
   <div class="ovDemos"></div>
  </section>`,true);
 const root=document.getElementById('vaOverview'),modal=root.closest('dialog');
 const top=modal.querySelector('.dialogHead'),bar=root.querySelector('.ovToolbar');
 modal.classList.add('overviewOpen');
 top.insertBefore(bar,top.lastElementChild);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=!reduced.matches,vertical=innerWidth>=820;
 const axes=bar.querySelectorAll('[data-axis]'),pause=bar.querySelector('.ovPlay');
 const custom=bar.querySelector('.ovCustom'),uploads=root.querySelector('#ovUpload');
 const showUploads=show=>{
   uploads.hidden=!show;
   custom.setAttribute('aria-expanded',String(show));
   if(show)modal.scrollTop=0;
 };
 custom.onclick=()=>showUploads(uploads.hidden);
 for(const b of uploads.children){
   b.title=uploadText[b.dataset.target]||uploadText.face;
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

 function section(category,title,number,time){
   const scrollable=number<=3;
   const lane=document.createElement('section');
   lane.className=(scrollable?'ovLane':'ovGroup')+' ov-'+category;
   lane.setAttribute('aria-label',title);
   const stepper=`<div class="ovStep">
     <button type="button" aria-label="${title} · Назад">${arrow}</button>
     <button type="button" aria-label="${title} · Вперёд">${arrow}</button>
   </div>`;
   const details=time?`<small>Образец · 0:0${time}</small>`:'';
   const label=uploadText[category]||uploadText.face;
   lane.innerHTML=`<div class="ovHead">
     <button class="ovName" type="button" aria-haspopup="dialog"><span>${number}</span>${title}</button>
     ${scrollable?stepper:details}
   </div>
   <div class="${scrollable?'ovRail':'ovRow'}" role="group" aria-label="${title}"></div>
   <button type="button" class="ovAdd" data-target="${category}" aria-label="${label} · ${title}" title="${label}">${icon('upload')}<span>${label}</span></button>`;
   lane.querySelector('.ovName').onclick=()=>open(category);
   lane.querySelector('.ovAdd').onclick=()=>open(category,'upload');
   root.querySelector(scrollable?'.ovLanes':'.ovDemos').append(lane);
   return lane;
 }
 const lanes=[];
 for(const [n,[category,title,entries]] of options(hero).entries()){
   const lane=section(category,title,n+1);
   const rail=lane.querySelector('.ovRail,.ovRow');
   const items=entries.map(({i,name,id,url,story,selected})=>{
     const item=document.createElement('button');
     item.className='ovTile';item.title=name;item.type='button';
     item.setAttribute('aria-haspopup','dialog');item.setAttribute('aria-label',name);
     item.onclick=()=>open(category,i);
     const label=document.createElement('span');label.textContent=name;
     if(selected){
       item.setAttribute('aria-current','true');
       item.innerHTML='<i>'+icon('check')+'</i>';
     }
     if(story!==undefined){
       const preview=document.createElement('canvas');
       preview.width=240;preview.height=270;preview.setAttribute('aria-hidden','true');
       item.append(preview);
       storyTile(story).then(img=>{
         if(signal.aborted)return;
         const ctx=preview.getContext('2d'),k=Math.min(236/img.width,264/img.height);
         ctx.imageSmoothingQuality='high';
         ctx.drawImage(img,(240-img.width*k)/2,268-img.height*k,img.width*k,img.height*k);
       }).catch(()=>preview.remove());
     }else{
       const image=new Image();image.alt='';image.src=url||src(id);image.draggable=false;
       item.append(image);
       if(category==='face'&&i===0&&byPose[hero.pose]){
         thumb({...hero,photo:null,face:0,cutout:null}).then(url=>{
           if(!signal.aborted){image.src=url;image.className='ovSceneHead'}
         }).catch(()=>{});
       }
     }
     item.append(label);rail.append(item);
     return item;
   });
   rail.addEventListener('keydown',e=>{
     const dir=['ArrowDown','ArrowRight'].includes(e.key)?1:['ArrowUp','ArrowLeft'].includes(e.key)?-1:0;
     if(!dir||!items.includes(e.target))return;
     e.preventDefault();
     const selected=items[(items.indexOf(e.target)+items.length+dir)%items.length];
     selected.focus({preventScroll:true});
     selected.scrollIntoView({block:'nearest',inline:'nearest'});
   });
   // All four text cards stay visible, regardless of scroll direction.
   if(category==='card')continue;
   const position=()=>vertical?rail.scrollTop:rail.scrollLeft;
   const spacing=()=>vertical?items[1].offsetTop-items[0].offsetTop:items[1].offsetLeft-items[0].offsetLeft;
   const max=()=>vertical?rail.scrollHeight-rail.clientHeight:rail.scrollWidth-rail.clientWidth;
   function step(dir){
     const span=spacing();
     const edge=max(),start=position();
     if(edge<2||span<1)return;
     const wrap=dir>0?start>=edge-1:start<=1;
     const end=dir>0?(start>=edge-1?0:(Math.floor(start/span+.05)+1)*span):
       (start<=1?edge:(Math.ceil(start/span-.05)-1)*span);
     rail.scrollTo({top:vertical?end:0,left:vertical?0:end,behavior:reduced.matches||wrap?'instant':'smooth'});
   }
   const [prev,next]=lane.querySelectorAll('.ovStep button');
   prev.onclick=()=>step(-1);next.onclick=()=>step(1);
   const manual=()=>{if(playing)setPlaying(false)};
   rail.addEventListener('touchstart',manual,{passive:true});
   rail.addEventListener('wheel',manual,{passive:true});
   let current=items.find(item=>item.hasAttribute('aria-current'))||items[0];
   lanes.push({lane,step,remember(){
     const firstVisible=Math.round(position()/spacing());
     current=items[firstVisible]||current;
   },align(){
     const many=max()>1;
     prev.disabled=next.disabled=!many;
     rail.scrollTop=vertical?current.offsetTop-items[0].offsetTop:0;
     rail.scrollLeft=vertical?0:current.offsetLeft-items[0].offsetLeft;
   }});
 }

 for(const [n,[key,title,image,time]] of samples.entries()){
   const row=section(key,title,n+5,time).querySelector('.ovRow');
   const poster=document.createElement('button');
   poster.type='button';poster.className='ovPoster';poster.setAttribute('aria-haspopup','dialog');
   poster.setAttribute('aria-label',`${n+5} Образец · 0:0${time} ${title}`);
   poster.title='Смотреть образец «'+title+'»';
   poster.innerHTML=`<img src="${src(image)}" alt="">
     ${key==='hello'?'<img src="art/hello.webp" class="ovWorker" alt="">':''}
     <span class="ovWatch">${play}</span>`;
   poster.onclick=()=>open(key);
   row.append(poster);
   for(let i=1;i<4;i++){
     const empty=document.createElement('span');empty.className='ovBlank';
     empty.setAttribute('aria-hidden','true');row.append(empty);
   }
 }
 function direction(v){
   if(root.dataset.dir)lanes.forEach(lane=>lane.remember());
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
 // Staggered paging gives each strip time to rest. Keep a focused card still.
 let tick=0;
 const timer=setInterval(()=>{
   if(!playing||document.hidden)return;
   const {lane,step}=lanes[tick++%lanes.length];
   if(lane.matches(':hover,:focus-within'))return;
   const bounds=lane.getBoundingClientRect(),area=modal.getBoundingClientRect();
   if(bounds.bottom>area.top+top.offsetHeight&&bounds.top<area.bottom)step(1);
 },1500);
 signal.addEventListener('abort',()=>{
   clearInterval(timer);resize.disconnect();bar.remove();modal.classList.remove('overviewOpen');
 },{once:true});
}
