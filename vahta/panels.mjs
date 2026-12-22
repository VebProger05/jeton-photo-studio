// The scene and the catalogue are separate. A click changes a single selection,
// never an example or the scene currently available for download.
import {plotTile,plots} from './plots.mjs?v=studio9';
import {entriesFor,sectionLetter} from './collection.mjs?v=studio9';
import {catalogTile} from './catalog3d.mjs?v=studio9';
import {fieldsForOrg,orgColor,orgKey} from './orgs.mjs?v=studio9';
import {byPose} from './catalog.mjs?v=studio7';
import {icon} from './icons.mjs?v=studio9';

const $=id=>document.getElementById(id);
const make=(tag,cls='',text='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const labels=['Своя организация','Загрузить свой фон','Загрузить своё фото','Загрузить свою модель'];
const ids=['companyPicker','allPlaces','allFaces','allStories','allPlots'];
const keys=['plot','company','customCompany','companyText','standSite','tint','hat','pose','job','place','background','photo','detail','face','mascot','cutout'];
function button(label,action,cls,svg){
 const b=make('button',cls);b.title=label;b.setAttribute('aria-label',label);b.type='button';b.onclick=action;
 if(svg)b.innerHTML=icon(svg);return b;
}
function art(type,o,h){
 const box=make('span','pickArt');
 if(type==='company'){
   const mark=make('span','orgStamp');
   mark.style.setProperty('--tone',orgColor(o.id));
   mark.textContent=o.code;
   box.append(mark);
 }else if(type==='plot')box.append(plotTile(o.id));
 else if(o.url||type==='background'){
   const img=new Image();img.alt='';img.src=o.url||'art/'+o.id+'.webp';box.append(img);
 }else if(type==='pose')box.append(catalogTile(o.id));
 else box.append(catalogTile(h.pose,o.i));
 return box;
}
export function mountPanels({getHero,apply,openSection,storyChange,tell,dialog,close}){
 let draft={},past=[],future=[],axis='v';
 const current=()=>({...getHero(),...draft});
 const pending=()=>!!Object.keys(draft).length;
 const lanes=$('lanes'),input=$('selectionCode'),enter=$('createHero'),memo=new Map();
 let previewCode='',appliedCode='';
 const memoryKey='vahta.catalog.9';
 function remember(){
   // Retain public preset IDs only. Photos and projects require explicit save.
   const snapshot=obj=>{
     const company=orgKey(obj);
     if(obj.photo||obj.background||obj.cutout||obj.group.length||obj.face>=5||obj.customCompany&&!/^branch[0-9]+$/.test(company))return null;
     const {place,face,pose,plot,tint,hat,job}=obj;
     return {company,place,face,pose,plot,tint,hat,job};
   };
   try{
     sessionStorage.setItem(memoryKey,JSON.stringify({axis,appliedCode,shown:snapshot(getHero()),draft:pending()?snapshot(current()):null}));
   }catch{}
 }
 function syncActions(){
   if($('draftStatus'))$('draftStatus').textContent=pending()?'Есть изменения':'';
   enter.setAttribute('aria-pressed',String(!!appliedCode&&previewCode===appliedCode&&!pending()&&input.value===previewCode));
   $('picks').classList.toggle('changed',pending());
   $('undo').disabled=!past.length&&!getHero().canUndo;
   $('redo').disabled=!future.length&&(past.length>0||!getHero().canRedo);
 }
 function reset(){
   draft={};past=[];future=[];appliedCode='';
 }
 function update(next){
   appliedCode='';
   const h=getHero();
   draft=Object.fromEntries(keys.filter(key=>Object.hasOwn(next,key)&&next[key]!==h[key]).map(key=>[key,next[key]]));
   render();reveal();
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
   const top=$('catalogBar').getBoundingClientRect().top;
   if(top<=$('mast').offsetHeight||top>innerHeight-120)$('controls').scrollIntoView({block:'start'});
 }
 function accept(){
   const patch={...draft};
   reset();
   apply(patch);
   appliedCode=previewCode;syncActions();remember();
   window.scrollTo({top:0,behavior:'instant'});
 }
 function fields(type,row,h){
   if(type==='company')return fieldsForOrg(h,row.id);
   if(type==='plot')return {plot:row.id};
   if(type==='background')return row.url?{background:h.background}:{background:null,place:row.id};
   if(type==='face')return row.url?{cutout:null}:{photo:null,cutout:null,face:row.i,detail:false};
   if(row.url)return {cutout:h.cutout};
   const story=byPose[row.id];
   return story?storyChange(story,h):{pose:row.id,cutout:null};
 }
 function selectItem(type,row){
   if(!row.url&&memo.get(type).list.querySelector('[aria-pressed=true]')?.dataset.code===row.code){
     input.value=previewCode;input.removeAttribute('aria-invalid');syncActions();return;
   }
   if(row.url)return openSection(type,type==='face'?undefined:row.i);
   choose(fields(type,row,current()));
 }
 function chooseCode(raw){
   const code=String(raw).toUpperCase().replace(/\s/g,'').replace(/[–—]/g,'-');
   const parts=code.split('-');
   if(parts.length!==2)return false;
   const values=parts[1].replace(/[ВСЕ]/g,k=>({В:'B',С:'C',Е:'E'})[k]).match(/^B(\d+)C(\d+)D(\d+)E(\d+)$/);
   if(!values)return false;
   const h=current(),next={},groups=entriesFor(h).slice(0,5);
   const silhouette=groups[3][2][Number(values[3])-1]?.url;
   if(!!silhouette!==(values[2]==='0'))return false;
   for(const [j,[type,,rows]] of groups.entries()){
     if(type==='face'&&h.cutout&&values[j]==='0')continue;
     const row=j===0?rows.find(o=>o.code===parts[0]):rows[Number(values[j])-1];
     if(!row||row.url&&!row.selected)return false;
     if(!row.selected)Object.assign(next,fields(type,row,h));
   }
   choose(next);
   input.value=previewCode;input.removeAttribute('aria-invalid');syncActions();
   reveal();
   return true;
 }
 function submit(){
   if(input.value!==previewCode&&!chooseCode(input.value)){
     input.setAttribute('aria-invalid','true');input.focus();input.select();
     tell('Проверьте код. Например, ЛП-B5C4D15E8.');return;
   }
   input.removeAttribute('aria-invalid');
   input.blur();accept();
 }
 function openPlots(id=current().plot){
   let i=Math.max(0,plots.findIndex(o=>o.id===id));
   const signal=dialog('Сюжет',`<div class="plotPicker">
     <div class="plotStage"></div>
     <div class="plotStep"><button type="button" aria-label="Предыдущий сюжет">${icon('down')}</button>
      <b aria-live="polite"></b><button type="button" aria-label="Следующий сюжет">${icon('down')}</button></div>
     <div class="plotSamples"></div>
     <p class="hint">Сюжет дополняет иллюстрацию. Поза фигурки и фон выбираются отдельно.</p>
     <button type="button" class="btn primary" id="usePlot">${icon('check')}Выбрать сюжет</button></div>`,true);
   const root=document.querySelector('#inner .plotPicker'),samples=root.querySelector('.plotSamples');
   function show(n){
     i=(n+plots.length)%plots.length;
     root.querySelector('.plotStage').replaceChildren(plotTile(plots[i].id,2));
     root.querySelector('b').textContent='E'+(i+1)+' · '+plots[i].name;
     Array.from(samples.children).forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
   }
   plots.forEach((o,j)=>{
     const b=button(o.name,()=>show(j),'');
     b.append(plotTile(o.id),make('span','','E'+(j+1)));
     samples.append(b);
   });
   const [prev,next]=root.querySelectorAll('.plotStep button');
   prev.onclick=()=>show(i-1);next.onclick=()=>show(i+1);
   $('modal').addEventListener('keydown',e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(i+(e.key==='ArrowRight'?1:-1))}
   },{signal});
   $('usePlot').onclick=()=>{close();choose({plot:plots[i].id});reveal();showRow()};
   show(i);
 }
 function mount(type,title,j){
   const lane=make('section','lane '+(type==='pose'?'modelLane':type)),head=make('div','laneHead'),list=make('div','laneList');
   lane.setAttribute('aria-label',title);lane.dataset.kind=type;
   const browse=()=>type==='plot'?openPlots():openSection(type);
   const label=button('Все варианты · '+title,browse,'laneTitle');
   label.id=ids[j];label.setAttribute('aria-haspopup','dialog');
   label.append(make('b','sectionCode',sectionLetter(type)),make('span','',title));
   const count=make('small');head.append(label,count);
   if(labels[j]){
     const upload=button(labels[j],()=>openSection(type,'upload'),'addOwn',type==='company'?'plus':'upload');
     if(type==='face')upload.id='upload';
     head.append(upload);
   }
   const search=button('Открыть справочник · '+title,browse,'browse','expand');
   head.append(search);
   const back=button(title+' · Назад',()=>step(-1),'step back','down'),next=button(title+' · Вперёд',()=>step(1),'step next','down');
   lane.append(head,back,list,next);lanes.append(lane);
   function step(dir){
     const size=list.firstElementChild?.getBoundingClientRect().width||0;
     const end=list.scrollWidth-list.clientWidth;
     const left=dir===1&&list.scrollLeft>=end-1?0:dir===-1&&list.scrollLeft<1?end:list.scrollLeft+size*dir;
     list.scrollTo({left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   }
   list.addEventListener('keydown',event=>{
     if(!event.target.matches('.option'))return;
     const keys=axis==='v'?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'];
     if(!keys.includes(event.key))return;
     const row=event.target.parentNode;
     event.preventDefault();
     (event.key===keys[0]?row.previousElementSibling:row.nextElementSibling)?.querySelector('.option').focus();
   });
   return {list,count,lane,back,next};
 }
 function drawLane(type,title,entries,j,h){
   if(!memo.has(type))memo.set(type,mount(type,title,j));
   const control=memo.get(type);
   const {list,count,back,next}=control;
   count.textContent=entries.length;
   back.disabled=next.disabled=entries.length<5;
   const active=entries.find(o=>o.selected);
   const signature=entries.map(row=>row.id+'|'+row.name).join('~')+(type==='face'?h.pose:'');
   const own=type==='face'?h.photo:entries.at(-1)?.url;
   if(signature!==control.signature||own!==control.own){
     const last=list.scrollTop,left=list.scrollLeft;
     control.signature=signature;control.own=own;
     list.replaceChildren();
     for(const row of entries){
       const b=button(row.code+' · '+row.name,()=>selectItem(type,row),'option');
       b.dataset.code=row.code;
       const pic=art(type,row,h);
       const copy=make('span','itemText');
       copy.append(make('small','',row.code),make('span','',row.name));
       const preview=button('Посмотреть · '+row.name,()=>type==='plot'?openPlots(row.id):openSection(type,type==='face'&&row.url?undefined:row.i),'inspect','expand');
       preview.setAttribute('aria-haspopup','dialog');
       const mark=make('span','mark');mark.innerHTML=icon('check');
       b.append(pic,copy,mark);
       const wrap=make('div','pickOption');wrap.append(b,preview);list.append(wrap);
     }
     list.scrollTop=last;list.scrollLeft=left;
   }
   for(const b of list.querySelectorAll('.option')){
     b.setAttribute('aria-pressed',String(b.dataset.code===active?.code));
   }
   return active?.code||sectionLetter(type)+'0';
 }
 function render(){
   const h=current(),[org,...codes]=entriesFor(h).slice(0,5).map(([type,title,rows],j)=>drawLane(type,title,rows,j,h));
   previewCode=org+'-'+codes.join('');
   input.value=previewCode;input.removeAttribute('aria-invalid');
   $('ownInfo').hidden=!h.cutout;
   syncActions();remember();
 }
 function reveal(){
   for(const {list} of memo.values()){
     const selected=list.querySelector('[aria-pressed=true]')?.parentElement;
     if(!selected)continue;
     const offset=axis==='h'?selected.offsetLeft:selected.offsetTop;
     const size=axis==='h'?selected.offsetWidth:selected.offsetHeight;
     const start=axis==='h'?list.scrollLeft:list.scrollTop;
     const span=axis==='h'?list.clientWidth:list.clientHeight;
     if(offset>=start&&offset+size<=start+span)continue;
     list.scrollTo(axis==='h'?{left:Math.max(0,offset-size)}:{top:Math.max(0,offset-size)});
   }
 }
 function stop(){
   for(const {list} of memo.values())list.scrollTo({top:list.scrollTop,left:list.scrollLeft,behavior:'instant'});
   window.scrollTo({left:scrollX,top:scrollY,behavior:'instant'});
 }
 function layout(value){
   stop();
   axis=value;lanes.dataset.axis=value;
   for(const b of $('axes').children)b.setAttribute('aria-pressed',String(b.dataset.axis===value));
   reveal();remember();
 }
 for(const b of $('axes').children)b.onclick=()=>layout(b.dataset.axis);
 enter.onclick=submit;
 input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');syncActions()});
 input.addEventListener('keydown',e=>{
   if(e.key==='Enter'){e.preventDefault();submit()}
   if(e.key==='Escape'){input.value=previewCode;input.removeAttribute('aria-invalid');syncActions()}
 });
 const bar=$('catalogBar');
 if($('menuCatalog'))$('menuCatalog').onclick=()=>{$('controls').scrollIntoView({block:'start'});bar.focus({preventScroll:true})};
 bar.tabIndex=-1;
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
   if(value?.shown&&typeof value.appliedCode==='string')appliedCode=value.appliedCode;
   render();layout(axis);
 }
 return {current,pending,choose,reset,rewind,showRow,render,syncActions,abandon,restore,hydrate,accept,stop,chooseCode,openPlots};
}
