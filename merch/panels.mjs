// The scene and the catalogue are separate. A click changes a single selection,
// never an example or the scene currently available for download.
import {entriesFor,sectionLetter} from './collection.mjs?v=studio8';
import {catalogTile} from './catalog3d.mjs?v=studio8';
import {fieldsForOrg,orgColor,orgKey} from './orgs.mjs?v=studio8';
import {byPose} from './catalog.mjs?v=studio7';
import {icon} from './icons.mjs?v=studio8';

const $=id=>document.getElementById(id);
const make=(tag,cls='',text='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const sections=['company','background','face','pose'];
const labels=['Своя организация','Загрузить свой фон','Загрузить своё фото','Загрузить свою модель'];
const ids=['companyPicker','allPlaces','allFaces','allStories'];
const keys=['company','customCompany','companyText','standSite','tint','hat','pose','job','place','background','photo','detail','face','mascot','cutout'];
function button(label,action,cls,svg){
 const b=make('button',cls);b.title=label;b.setAttribute('aria-label',label);b.type='button';b.onclick=action;
 if(svg)b.innerHTML=icon(svg);return b;
}
function art(type,o,h){
 const box=make('span','pickArt');
 if(type==='company'){
   const mark=make('span','orgStamp');
   mark.style.setProperty('--tone',orgColor(o.id));
   if(o.id){
     const monograms={rosneft:'РН',surgut:'СНГ',lukoil:'ЛК',gsp:'ГСП',gazprom:'ГП',novatek:'НТ',gazneft:'ГПН',transgas:'ТГ',transneft:'ТН'};
     mark.textContent=monograms[o.id]||o.name.split(/[\s-]+/).map(x=>Array.from(x)[0]).join('').slice(0,3).toLocaleUpperCase('ru');
   }else mark.innerHTML=icon('user');
   box.append(mark);
 }else if(o.url||type==='background'){
   const img=new Image();img.alt='';img.src=o.url||'art/'+o.id+'.webp';box.append(img);
 }else if(type==='pose')box.append(catalogTile(o.id));
 else box.append(catalogTile(h.pose,o.i));
 return box;
}
export function mountPanels({getHero,apply,openSection,storyChange,tell}){
 let draft={},past=[],future=[],axis='v';
 const current=()=>({...getHero(),...draft});
 const pending=()=>!!Object.keys(draft).length;
 const lanes=$('lanes'),summary=$('summaryTiles'),memo=new Map();
 const memoryKey='vahta.catalog.8';
 function remember(){
   // Retain public preset IDs only. Photos and projects require explicit save.
   const snapshot=obj=>{
     const company=orgKey(obj);
     if(obj.photo||obj.background||obj.cutout||obj.group.length||obj.face>=5||obj.customCompany&&!/^branch[0-9]+$/.test(company))return null;
     const {place,face,pose,tint,hat,job}=obj;
     return {company,place,face,pose,tint,hat,job};
   };
   try{
     sessionStorage.setItem(memoryKey,JSON.stringify({axis,shown:snapshot(getHero()),draft:pending()?snapshot(current()):null}));
   }catch{}
 }
 function syncActions(){
   $('draftStatus').textContent=pending()?'Есть изменения':'';
   $('picks').classList.toggle('changed',pending());
   $('undo').disabled=!past.length&&!getHero().canUndo;
   $('redo').disabled=!future.length&&(past.length>0||!getHero().canRedo);
 }
 function reset(){
   draft={};past=[];future=[];
 }
 function update(next){
   const h=getHero();
   draft=Object.fromEntries(keys.filter(key=>Object.hasOwn(next,key)&&next[key]!==h[key]).map(key=>[key,next[key]]));
   render();
 }
 function choose(fields){
   if(!fields)return;
   const next={...draft,...fields};
   if(!keys.some(k=>(Object.hasOwn(next,k)?next[k]:getHero()[k])!==current()[k]))return;
   past.push(draft);if(past.length>24)past.shift();future=[];
   update(next);
 }
 function abandon(){reset();render()}
 function rewind(back){
   const source=back?past:future,dest=back?future:past;
   if(!source.length)return false;
   dest.push(draft);update(source.pop());return true;
 }
 function showRow(){
   const top=$('picks').getBoundingClientRect().top;
   if(top<=$('mast').offsetHeight||top>innerHeight-120)$('controls').scrollIntoView({block:'start'});
 }
 function accept(){
   const patch={...draft};
   reset();
   apply(patch);
   window.scrollTo({top:0,behavior:'instant'});
 }
 function selectItem(type,row){
   const h=current();
   if(type==='company')return choose(fieldsForOrg(h,row.id));
   if(row.url)return openSection(type,type==='face'?undefined:row.i);
   if(type==='background')return choose({background:null,place:row.id});
   if(type==='face')return choose({photo:null,cutout:null,face:row.i,detail:false});
   const story=byPose[row.id];
   choose(story?storyChange(story,h):{pose:row.id,cutout:null});
 }
 function mount(type,title,j){
   const lane=make('section','lane '+(type==='pose'?'modelLane':type)),head=make('div','laneHead'),list=make('div','laneList');
   lane.setAttribute('aria-label',title);
   const label=button('Все варианты · '+title,()=>openSection(type),'laneTitle');
   label.id=ids[j];label.setAttribute('aria-haspopup','dialog');
   label.append(make('b','sectionCode',sectionLetter(type)),make('span','',title));
   const count=make('small');
   const upload=button(labels[j],()=>openSection(type,'upload'),'addOwn',type==='company'?'plus':'upload');
   if(type==='face')upload.id='upload';
   const search=button('Открыть справочник · '+title,()=>openSection(type),'browse','expand');
   head.append(label,count,upload,search);lane.append(head,list);
   const back=button(title+' · Назад',()=>step(-1),'step back','down'),next=button(title+' · Вперёд',()=>step(1),'step next','down');
   head.append(back,next);lanes.append(lane);
   function step(dir){
     const size=list.firstElementChild?.offsetWidth||0;
     const atEnd=list.scrollLeft+list.clientWidth>=list.scrollWidth-1;
     const left=dir===1&&atEnd?0:dir===-1&&list.scrollLeft<1?list.scrollWidth:list.scrollLeft+(size+8)*dir;
     list.scrollTo({left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   }
   return {list,count,lane,back,next};
 }
 function drawLane(type,title,entries,j,h){
   if(!memo.has(type))memo.set(type,mount(type,title,j));
   const control=memo.get(type);
   const {list,count,back,next}=control;
   count.textContent=entries.length;
   back.disabled=next.disabled=entries.length<5;
   const selected=entries.find(o=>o.selected)||entries[0];
   const faceStandIn=type==='face'&&h.cutout;
   const active=faceStandIn?{...selected,code:'C',url:h.cutout,name:'На своём фото'}:selected;
   const tile=button(title+' · '+active.name,()=>openSection(type),'summaryItem '+(type==='pose'?'modelLane':type));
   tile.setAttribute('aria-haspopup','dialog');
   const caption=make('span','sumText'),top=make('span','sumDetail',title);
   top.prepend(make('b','',active.code));
   caption.append(top,make('strong','',active.name));tile.append(art(type,active,h),caption);
   tile.insertAdjacentHTML('beforeend',icon('down'));
   summary.append(tile);
   const signature=entries.map(row=>row.id+'|'+row.name).join('~')+(type==='face'?h.pose:'');
   const own=type==='face'?h.photo:entries.at(-1)?.url;
   if(signature!==control.signature||own!==control.own){
     const last=list.scrollTop,left=list.scrollLeft;
     control.signature=signature;control.own=own;
     list.replaceChildren();
     for(const row of entries){
       const b=button('Выбрать · '+row.name,()=>selectItem(type,row),'option');
       b.dataset.code=row.code;
       const pic=art(type,row,h);
       const copy=make('span','itemText');
       copy.append(make('small','',row.code),make('span','',row.name));
       const preview=button('Посмотреть · '+row.name,()=>openSection(type,type==='face'&&row.url?undefined:row.i),'inspect','expand');
       preview.setAttribute('aria-haspopup','dialog');
       const mark=make('span','mark');mark.innerHTML=icon('check');
       b.append(pic,copy,mark);
       const wrap=make('div','pickOption');wrap.append(b,preview);list.append(wrap);
     }
     list.scrollTop=last;list.scrollLeft=left;
   }
   for(const b of list.querySelectorAll('.option')){
     b.setAttribute('aria-pressed',String(!faceStandIn&&b.dataset.code===active.code));
   }
 }
 function render(){
   const h=current();
   const focus=summary.contains(document.activeElement)?Array.from(summary.children).indexOf(document.activeElement):-1;
   summary.replaceChildren();
   entriesFor(h).slice(0,4).forEach(([type,title,rows],j)=>drawLane(type,title,rows,j,h));
   if(focus>=0)summary.children[focus]?.focus({preventScroll:true});
   $('ownInfo').hidden=!h.cutout;
   syncActions();remember();
 }
 function layout(value){
   axis=value;lanes.dataset.axis=value;
   for(const b of $('axes').children)b.setAttribute('aria-pressed',String(b.dataset.axis===value));
   for(const {list} of memo.values()){
     const selected=list.querySelector('[aria-pressed=true]')?.parentElement;
     list.scrollTop=value==='v'&&selected&&selected.offsetTop+selected.offsetHeight>list.clientHeight?Math.max(0,selected.offsetTop-selected.offsetHeight-8):0;
     list.scrollLeft=value==='h'&&selected?Math.max(0,selected.offsetLeft-selected.offsetWidth):0;
   }
   remember();
 }
 for(const b of $('axes').children)b.onclick=()=>layout(b.dataset.axis);
 $('createHero').onclick=accept;
 $('menuCatalog').onclick=()=>{$('controls').scrollIntoView({block:'start'});$('picks').focus({preventScroll:true})};
 $('picks').tabIndex=-1;
 document.addEventListener('vahta:orgschange',()=>{memo.get('company').signature=null;render()});
 function restore(){
   let saved;try{saved=JSON.parse(sessionStorage.getItem(memoryKey))}catch{}
   if(saved?.axis==='h')axis='h';
   return saved;
 }
 function hydrate(value,validate){
   if(value?.draft)try{
     const next=validate(value.draft);
     if(next)choose(next);
   }catch{}
   render();layout(axis);
 }
 return {current,pending,choose,reset,rewind,showRow,render,syncActions,abandon,restore,hydrate,accept};
}
