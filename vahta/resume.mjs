import {title as jobTitle} from './data.mjs?v=studio10';

// The downloaded document has no scripts or network dependencies. The preview
// and standalone page share the same markup, styling and disclosure widgets.
const paperStyle=`
.cvPaper{font:15px/1.53 Manrope,Arial,sans-serif;letter-spacing:-.012em;overflow-wrap:anywhere;color:#192f45;background:#fff;border-radius:16px;box-shadow:0 6px 26px #142b5114;border:1px solid #dfe6ee;overflow:hidden}
.cvPaper *{box-sizing:border-box}
.cvCover{position:relative;background:#173650;color:white;isolation:isolate;padding:28px 25px 31px;display:flex;align-items:center;gap:18px}
.cvRange{position:absolute;inset:auto 0 0;width:100%;height:100%;z-index:-1}
.cvPortrait{width:80px;height:80px;flex-shrink:0;border-radius:50%;border:3px solid #ffffff85;background:#dae8f1;color:#1c4462;display:grid;place-items:center;object-fit:cover;font:bold 29px/1 Arial,sans-serif}
.cvPortrait svg{width:35px;height:35px}
.cvPaper .cvMovie{display:block;width:38%;max-width:230px;height:auto;max-height:254px;object-fit:contain;border-radius:11px;background:#122b3d;flex:none}
.cvPaper .cvCover:has(.cvMovie){padding:17px;gap:15px}
.cvPaper .cvCover:has(.cvMovie) .cvPortrait{display:none}
@media(max-width:470px){
 .cvPaper .cvCover:has(.cvMovie){display:grid;grid-template-columns:1fr}
 .cvPaper .cvMovie{width:100%;max-width:100%;max-height:235px}
}
.cvPaper .cvPerson{min-width:0;flex:1}
.cvPaper .cvName{font-weight:800;font-size:1.55em;line-height:1.18;letter-spacing:-.038em;margin:0;color:white}
.cvRole{margin-top:7px;line-height:1.36;font-weight:600;color:#c4e6f9}
.cvSections{padding:4px 25px 13px}
.cvPaper .cvBlock{padding:17px 0}
.cvPaper .cvBlock+.cvBlock{border-top:1px solid #e1e8ed}
.cvPaper .cvHeading{display:flex;align-items:center;gap:8px;font-size:1.06em;letter-spacing:-.02em;line-height:1.35;font-weight:800;margin:0 0 10px}
.cvHeading:before{content:'';display:block;width:4px;height:15px;background:#ff762f;border-radius:3px;transform:skew(-12deg)}
.cvPaper .cvBio{white-space:pre-line;line-height:1.57;color:#334a5f}
.cvPaper .cvChips{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:0}
.cvPaper .cvChips li{max-width:100%;color:#184463;background:#e8f2f9;border-radius:7px;padding:4px 9px;font-size:.9em;font-weight:650}
.cvContacts{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;font-size:.91em}
.cvPaper .cvContact,.cvPaper .cvContact a{display:flex;align-items:center;gap:6px;max-width:100%;min-width:0;font:inherit;font-weight:620;white-space:normal;color:#245677;letter-spacing:inherit;text-decoration:none}
.cvContact svg{flex:none;width:16px;height:16px;color:#577993}
.cvPaper .cvContact a:hover,.cvPaper .cvContact a:focus-visible{text-decoration:underline}
.cvPaper .cvPoint{padding:5px 0}
.cvPoint+.cvPoint{border-top:1px solid #e7edf3;margin-top:8px;padding-top:12px}
.cvPaper summary{display:flex;gap:12px;align-items:center;list-style:none;cursor:pointer}
.cvPaper summary::-webkit-details-marker{display:none}
.cvPaper .cvChevron{width:26px;height:26px;flex:none;color:#31506d;background:#eef3f8;border-radius:50%;display:grid;place-items:center;margin-left:auto}
.cvPaper .cvChevron svg{width:16px;height:16px}
.cvPaper details[open] .cvChevron{transform:rotate(180deg)}
.cvPaper summary:hover .cvChevron{background:#dce7ef}
.cvPaper .cvEmployer{display:block;color:#4f6477;font-weight:510;margin-top:2px}
.cvPaper .cvPeriod{display:block;color:#516a80;font-size:.86em;font-weight:650;margin-bottom:3px}
.cvPaper .cvPoint .cvBio{margin-top:8px}
.cvPaper .cvOnPaper{display:none}
@media(max-width:500px){
 .cvPaper{font-size:14px}.cvCover{padding:22px 15px;gap:13px}.cvPortrait{width:58px;height:58px;font-size:22px}.cvSections{padding:1px 15px 9px}
 .cvPaper .cvName{font-size:1.36em}.cvRange path:last-child{display:none}
}
@media print{
 @page{size:auto;margin:15mm}
 .cvPaper{font:11pt/1.45 Arial,sans-serif;border:0;border-radius:0;box-shadow:none;overflow:visible}
 .cvPaper .cvMovie{display:none}
 .cvPaper .cvCover:has(.cvMovie) .cvPortrait{display:grid}
 .cvCover{background:white;padding:0 0 15px;border-bottom:1.5pt solid #31506d}
 .cvPaper .cvName,.cvPaper .cvRole{color:#152f4c}
 .cvPaper .cvOnPaper{display:block}
 .cvPaper .cvRange,.cvPaper details,.cvPaper .cvChevron{display:none}
 .cvSections{padding:0}
 .cvPaper .cvBlock{padding:10pt 0}
 .cvPaper .cvCover,.cvPaper .cvPoint,.cvPaper .cvChips{break-inside:avoid}
 .cvPaper .cvHeading{break-after:avoid}
 .cvPaper .cvChips li{border:1px solid #c5d5e0}
}`;

const key='vahta.resume.v1';
// Drafts live on this device. Each video is stored with its form in a single transaction.
const parts={bio:'О себе',jobs:'Опыт работы',skills:'Навыки',education:'Образование',training:'Курсы и допуски',languages:'Языки',hobbies:'Увлечения'};
const freshId=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random();
let sessionBook;
function persist(write){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('vahta-resumes',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts',{keyPath:'id'});
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error('busy'));
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tx=db.transaction('drafts',write?'readwrite':'readonly');
    const store=tx.objectStore('drafts');
    const task=write?write(store):store.getAll();
    tx.oncomplete=()=>resolve(task.result);
    tx.onabort=()=>reject(tx.error);
   }catch(err){reject(err)}finally{db.close()}
  };
 });
}
async function readBook(){
 const page={list:[],active:'',dirty:new Set(),unavailable:false};
 try{
  page.list=(await persist()).filter(d=>d?.id&&Array.isArray(d.order)&&Array.isArray(d.jobs));
  page.list.sort((a,b)=>b.updated-a.updated);
 }catch{page.unavailable=true}
 try{
  if(localStorage.getItem(key)&&!page.list.some(d=>d.id==='legacy'))page.list.push({...readDraft(),id:'legacy'});
 }catch{}
 if(!page.list.length)page.list.push(empty());
 page.active=page.list[0].id;
 return page;
}
const maxVideo=32*1024*1024;
function embedded(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=reject;
  reader.readAsDataURL(blob);
 });
}

const emptyJob=()=>({position:'',company:'',period:'',duties:''});
const empty=()=>({id:freshId(),order:Object.keys(parts),extra:[],video:null,languages:'',hobbies:'',name:'',role:'',city:'',email:'',phone:'',availability:'',bio:'',skills:'',education:'',training:'',photo:'',jobs:[emptyJob()]});
const clean=s=>String(s??'').trim();
const esc=s=>clean(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const symbols={
 pin:'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 phone:'M3 5q0-2 2-2h3l2 5-2 2q2 4 6 6l2-2 5 2v3q0 2-2 2C11 21 3 13 3 5Z',
 mail:'M3 5h18v14H3ZM3 6l9 7 9-7',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 print:'M6 8V3h12v5M6 16H3V8h18v8h-3M6 13h12v8H6zM17 10.5h1',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2'
};
const mountains=`<svg class="cvRange" aria-hidden="true" viewBox="0 0 500 145" preserveAspectRatio="none">
 <path fill="#1e4564" d="M0 123 67 74l82 46 58-38 66 26 55-42 32 19 70-61 70 54v67H0z"/>
 <path fill="#2c5979" d="M280 145 381 95l26 7 54-53 39 21v75z"/>
 <path fill="#32607e" d="m368 78 62-54 42 32-30-13 3 11-18-14-19 18 2-9z"/>
 <path fill="#22415d" d="M0 116 71 98l78 35 64-11 38 6 85-24 60 15 75-38 29 18v46H0z"/>
 <path fill="#112d46" d="m0 118 58 11 42-7 90 18 104-10 48 7 52-13 40 4 66-26v43H0z"/>
 <path fill="#fcb476" d="m374 13 2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>
</svg>`;
function readDraft(){

 const data=empty();
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(!saved||!Array.isArray(saved.jobs))return data;
  for(const name of Object.keys(data)){
   if(typeof data[name]!=='string'||name==='id'||typeof saved[name]!=='string')continue;
   if(name==='photo'){
    if(/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(saved.photo)&&saved.photo.length<500000)data.photo=saved.photo;
   }else data[name]=saved[name].slice(0,2000);
  }
  data.jobs=saved.jobs.slice(0,12).map(j=>Object.fromEntries(Object.keys(emptyJob()).map(k=>[k,typeof j?.[k]==='string'?j[k].slice(0,2000):''])));
  if(!data.jobs.length)data.jobs=[emptyJob()];
 }catch{ /* Local storage may be disabled. Editing and exports still work. */ }
 return data;
}
const contact=(symbol,value,url='')=>clean(value)?`<div class="cvContact">${svg(symbols[symbol])}${url?'<a href="'+esc(url)+'">'+esc(value)+'</a>':'<span>'+esc(value)+'</span>'}</div>`:'';
const bio=t=>'<div class="cvBio">'+esc(t)+'</div>';
const heading=(label,content)=>content?`<section class="cvBlock"><div role="heading" aria-level="2" class="cvHeading">${label}</div>${content}</section>`:'';
function experience(job,i){
 const {position,company,period,duties}=job;
 const row=(s,k)=>clean(s)?'<span class="'+k+'">'+esc(s)+'</span>':'';
 const header=row(period,'cvPeriod')+(clean(position)?'<strong>'+esc(position)+'</strong>':'')+row(company,'cvEmployer');
 const body=clean(duties)?bio(duties):'';
 if(!header&&!body)return '';
 const flat=header+body;
 return '<div class="cvPoint">'+(header&&body?
  `<details data-index="${i}" ${i===0?'open':''}><summary><span>${header}</span><span class="cvChevron">${svg('m6 9 6 6 6-6')}</span></summary>${body}</details><div class="cvOnPaper">${flat}</div>`:flat)+'</div>';
}
function paper(data,editing=false,clip=''){
 const name=clean(data.name);
 const initials=Array.from(name.split(/\s+/).slice(0,2),s=>Array.from(s)[0]).join('').toUpperCase();
 const portrait=data.photo?`<img alt="" class="cvPortrait" src="${esc(data.photo)}">`:`<div class="cvPortrait" aria-hidden="true">${esc(initials)||svg(symbols.person)}</div>`;
 const phone=clean(data.phone).replace(/[\s()-]/g,'');
 const email=clean(data.email);
 const contacts=contact('pin',data.city)+contact('clock',data.availability)+
  contact('phone',data.phone,/^\+?\d{5,17}$/.test(phone)?'tel:'+phone:'')+
  contact('mail',email,/^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/.test(email)?'mailto:'+encodeURIComponent(email).replace('%40','@'):'');
 const skills=[...new Set(data.skills.split(/[,;\n]+/).map(clean).filter(Boolean))];
 const jobs=data.jobs.map(experience).join('');
 const hint=(tab,label)=>editing?`<button type="button" class="cvJump" data-jump="${tab}">${svg('M12 5v14M5 12h14')}${label}</button>`:'';
 const content={
  bio:clean(data.bio)?bio(data.bio):hint(0,'Рассказать о себе'),
  jobs:jobs||hint(1,'Добавить место работы'),
  skills:skills.length?'<ul class="cvChips">'+skills.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':hint(2,'Добавить навыки')
 };
 const sections=data.order.map(id=>{
  if(Object.hasOwn(parts,id))return heading(parts[id],content[id]??(clean(data[id])?bio(data[id]):''));
  const item=data.extra.find(v=>v.id===id);
  return item&&clean(item.text)?heading(esc(item.title)||'Дополнительно',bio(item.text)):'';
 });
 return `<article class="cvPaper">
  <div class="cvCover">${mountains}${clip?`<video class="cvMovie" aria-label="Видеовизитка" controls playsinline preload="metadata" src="${esc(clip)}"></video>`:''}${portrait}<div class="cvPerson">
   <h1 class="cvName">${esc(name)||'Имя и фамилия'}</h1>
   <div class="cvRole">${esc(data.role)||'Желаемая должность'}</div>
  </div></div>
  <div class="cvSections">
   ${contacts?'<div class="cvBlock cvContacts">'+contacts+'</div>':''}
   ${sections.join('')}
  </div>
 </article>`;
}
function standalone(data,clip=''){
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(data.name)} — ${esc(data.role)}</title><style>
 body{margin:0 auto;max-width:780px;padding:clamp(10px,4vw,36px);background:#edf3f7}
 ${paperStyle}
 @media print{body{margin:0;padding:0;max-width:none;background:white}}
 </style></head><body>${paper(data,false,clip)}</body></html>`;
}
function portrait(source){
 const box=document.createElement('canvas'),size=384;
 box.width=box.height=size;
 const c=box.getContext('2d');
 c.fillStyle='#e7eff4';c.fillRect(0,0,size,size);
 const d=Math.min(source.width,source.height);
 c.drawImage(source,(source.width-d)/2,(source.height-d)*.27,d,d,0,0,size,size);
 return box.toDataURL('image/jpeg',.9);
}
function heroPortrait(raw){
 const box=document.createElement('canvas');box.width=box.height=256;
 const pixels=Uint8ClampedArray.from(atob(raw),c=>c.charCodeAt(0));
 box.getContext('2d').putImageData(new ImageData(pixels,256,256),0,0);
 return portrait(box);
}
const field=(key,label,max,placeholder='',rows=0,mode='text')=>{
 const props=`data-field="${key}" maxlength="${max}" placeholder="${placeholder}"`;
 return `<label class="cvField"><span>${label}</span>${rows?`<textarea ${props} rows="${rows}"></textarea>`:`<input type="text" inputmode="${mode}" ${props}>`}</label>`;
};
function download(data,clip){
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([standalone(data,clip)],{type:'text/html;charset=utf-8'}));
 link.href=url;link.download='Резюме-'+clean(data.name).replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,70)+'.html';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}

export function openResume({dialog,icon,hero}){
 const signal=dialog('Мои резюме',`
  <style>${paperStyle}</style>
  <div id="vaCV" data-view="edit">
   <div class="cvShelf">
    <select id="cvList" aria-label="Выбрать резюме" disabled><option>Загрузка…</option></select>
    <button id="cvNew" class="btn" disabled>${icon('plus')}Новое</button>
    <button id="cvCopy" class="btn" title="Создать копию резюме" aria-label="Создать копию резюме" disabled>${icon('copy')}</button>
   </div>
   <div class="cvSwitch" role="group" aria-label="Режим работы">
    <button data-view="edit" aria-pressed="true">${icon('tune')}Анкета</button>
    <button data-view="see" aria-pressed="false">${icon('file')}Просмотр</button>
   </div>
   <div class="cvWorkspace">
    <div class="cvForm">
     <div class="cvTabs" role="group" aria-label="Разделы резюме">
      ${['Профиль','Опыт','Навыки','Видео','Блоки'].map((s,i)=>`<button data-tab="${i}" aria-pressed="${i===0}">${icon(['user','case','check','movie','grid'][i])}${s}</button>`).join('')}
     </div>
     <div id="cvFields">
      <div data-step="0">
       <div class="cvQuick">
        <button id="cvAddPhoto">${icon('camera')}Добавить фото</button>
        <input id="cvUpload" type="file" accept="image/png,image/jpeg,image/webp" hidden>
        <button id="cvNoPhoto" hidden aria-label="Убрать фото" title="Убрать фото">${icon('close')}</button>
        <button id="cvHero" aria-label="Взять данные из героя" title="Взять имя, профессию и загруженное фото героя из конструктора">${icon('user')}Из героя</button>
       </div>
       <button class="cvShortcut" id="cvVideoJump">${icon('movie')}Записать или добавить видео</button>
       ${field('name','Имя и фамилия',90)}
       ${field('role','Желаемая должность',100)}
       <div class="cvPair">${field('city','Город',80)}${field('availability','График',80,'Например, 30/30')}</div>
       <div class="cvPair">${field('phone','Телефон',32,'',0,'tel')}${field('email','Электронная почта',120,'',0,'email')}</div>
       ${field('bio','О себе',1200,'Что вы умеете и чем гордитесь?',4)}
      </div>
      <div data-step="1" hidden>
       <div id="cvJobList"></div>
       <button class="btn" id="cvAddJob">${icon('plus')}Добавить место работы</button>
      </div>
      <div data-step="2" hidden>
       ${field('skills','Навыки через запятую',600,'Например, чтение чертежей, работа с нивелиром',3)}
       ${field('education','Образование',900,'Учебное заведение, специальность и год выпуска',4)}
       ${field('training','Курсы и допуски',900,'Квалификация, категория, срок действия',4)}
       ${field('languages','Языки',400,'Укажите уровень владения',2)}
       ${field('hobbies','Увлечения',400,'Что вам нравится делать вне работы?',2)}
      </div>
      <div data-step="3" hidden>
       <p class="cvHelp">Представьтесь и расскажите о своём опыте. Видео займёт место фото в шапке резюме. При печати останется фото.</p>
       <video id="cvMonitor" playsinline hidden></video>
       <div id="cvClock" hidden>00:00</div>
       <div class="cvQuick">
        <button id="cvRecord">${icon('camera')}Записать видео</button>
        <button id="cvStop" hidden>Остановить</button>
        <button id="cvPick">${icon('upload')}Загрузить видео</button>
        <input hidden type="file" id="cvClip" accept="video/webm,video/mp4,video/quicktime">
        <button id="cvRemoveClip" hidden>${icon('trash')}Убрать видео</button>
       </div>
       <div class="cvHelp">Запись до 60 секунд с камерой и микрофоном. Для загрузки подойдёт MP4, WebM или MOV до 32 МБ. Видео войдёт в скачанный HTML.</div>
      </div>
      <div data-step="4" hidden>
       <p class="cvHelp">Расставьте разделы в удобном порядке. Пустые блоки останутся только в редакторе.</p>
       <div id="cvBlocks"></div>
       <button id="cvAddBlock" class="btn">${icon('plus')}Добавить свой блок</button>
      </div>
      <div class="cvNote">${icon('lock')}Черновик можно сохранить в этом браузере. На сервер данные не отправляются.</div>
     </div>
    </div>
    <div class="cvStage" aria-label="Предпросмотр резюме">
     <div class="cvStageHead"><strong>Предпросмотр</strong><span>Пустые поля не войдут в файл</span></div>
     <div id="cvPreview"></div>
    </div>
   </div>
   <div id="cvFeedback" role="status" hidden></div>
   <div class="cvFooter">
    <button class="btn" id="cvSave" title="Сохранить черновик в этом браузере">${icon('save')}Сохранить</button>
    <button class="btn" id="cvClear" aria-label="Удалить выбранное резюме" title="Удалить выбранное резюме">${icon('trash')}</button>
    <button class="btn" id="cvPrint" aria-label="Печать" title="Печать или сохранение в PDF">${svg(symbols.print)}<span>Печать</span></button>
    <button class="btn primary" id="cvDownload" title="Скачать интерактивное резюме в виде HTML-файла">${icon('download')}Скачать HTML</button>
   </div>
   <div class="cvClearBar" hidden>
    <strong>Удалить это резюме вместе с видео?</strong>
    <button class="btn" id="cvCancel">Отмена</button><button class="btn" id="cvDelete">Удалить</button>
   </div>
  </div>`,true);
 const root=document.getElementById('vaCV'),modal=root.closest('dialog');
 modal.classList.add('resumeOpen');
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 let data=empty(),book,uploadId=0,clipId=0,clipUrl='',recorder,stream,clock,busy=false,pending=false;
 const list=$('#cvList'),monitor=$('#cvMonitor');
 root.addEventListener('play',e=>{
  for(const v of all('video'))if(v!==e.target&&!v.srcObject)v.pause();
 },true);
 root.inert=true;
 const stage=$('.cvStage'),fields=$('#cvFields'),preview=$('#cvPreview'),feedback=$('#cvFeedback');
 signal.addEventListener('abort',()=>{
  ++clipId;
  stopCamera();
  releaseClip();
  modal.classList.remove('resumeOpen');
  // Escape cancels native dialogs without the application's close button.
  root.remove();
 },{once:true});
 function message(text='',err=false){
  feedback.textContent=text;feedback.hidden=!text;feedback.classList.toggle('cvError',err);
 }
 function mode(k){
  if(k==='see'){finish();monitor.pause();stage.scrollTop=0}
  else preview.querySelector('video')?.pause();
  root.dataset.view=k;
  draw();
  all('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===k)));
  modal.scrollTop=0;
 }
 function tab(index){
  if(index!==3){finish();monitor.pause()}
  all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tab===index)));
  all('[data-step]').forEach(b=>b.hidden=+b.dataset.step!==index);
  fields.scrollTop=0;mode('edit');message();
 }
 function draw(){
  const viewed=new Map([...preview.querySelectorAll('details')].map(e=>[e.dataset.index,e.open]));
  const old=preview.querySelector('video');
  preview.innerHTML=paper(data,root.dataset.view==='edit',clipUrl);
  if(clipUrl&&old?.src===clipUrl)preview.querySelector('video').replaceWith(old);
  for(const d of preview.querySelectorAll('details'))if(viewed.has(d.dataset.index))d.open=viewed.get(d.dataset.index);
 }
 function changed(){
  book.dirty.add(data.id);refreshList();message();draw();
 }
 function jobs(){
  $('#cvJobList').innerHTML=data.jobs.map((j,i)=>`
   <div class="cvWork" data-job="${i}">
    <div class="cvWorkTop"><strong>Место работы ${i+1}</strong>
     ${data.jobs.length>1?`<button data-remove="${i}" aria-label="Убрать место работы ${i+1}">${icon('trash')}Убрать</button>`:''}
    </div>
    ${field('company','Организация',100)}
    ${field('position','Должность',100)}
    ${field('period','Период работы',70,'Месяц и год начала и окончания')}
    ${field('duties','Обязанности и достижения',1600,'Опишите задачи и результаты работы',4)}
   </div>`).join('');
  $('#cvAddJob').hidden=data.jobs.length>=12;
  for(const input of all('.cvWork [data-field]'))input.value=data.jobs[+input.closest('.cvWork').dataset.job][input.dataset.field];
 }
 function photoButton(){
  $('#cvAddPhoto').innerHTML=(data.photo?'<img alt="" src="'+esc(data.photo)+'">':icon('camera'))+(data.photo?'Сменить фото':'Добавить фото');
  $('#cvNoPhoto').hidden=!data.photo;
 }
 function populate(){
  for(const input of all('[data-step="0"] [data-field],[data-step="2"] [data-field]'))input.value=data[input.dataset.field];
  photoButton();jobs();blocks();draw();stage.scrollTop=0;
 }
 root.addEventListener('input',e=>{
  const input=e.target,k=input.dataset.field;if(!k)return;
  const extra=input.closest('[data-extra]');
  if(extra){data.extra.find(v=>v.id===extra.dataset.extra)[k]=input.value;changed();return}
  const job=input.closest('.cvWork');
  (job?data.jobs[+job.dataset.job]:data)[k]=input.value;
  changed();
 });
 all('button[data-view]').forEach(b=>b.onclick=()=>mode(b.dataset.view));
 all('[data-tab]').forEach(b=>b.onclick=()=>tab(+b.dataset.tab));
 preview.onclick=e=>{
  const jump=e.target.closest('[data-jump]');if(!jump)return;
  const i=+jump.dataset.jump;tab(i);
  $('[data-field="'+['bio','company','skills'][i]+'"]').focus();
 };
 $('#cvHero').hidden=!hero;
 $('#cvHero').onclick=()=>{
  let transferred=false;
  if(!clean(data.name)&&hero.name){data.name=hero.name;transferred=true}
  if(!clean(data.role)&&hero.job){data.role=jobTitle(hero);transferred=true}
  if(!data.photo&&hero.photo?.rgba){
   try{data.photo=heroPortrait(hero.photo.rgba);transferred=true}catch{}
  }
  if(transferred){
   ++uploadId;populate();changed();message('Данные героя перенесены. Проверьте их перед отправкой.');
  }else message('Данные героя можно перенести только в пустые поля.');
 };
 $('#cvAddPhoto').onclick=()=>$('#cvUpload').click();
 $('#cvNoPhoto').onclick=()=>{++uploadId;data.photo='';photoButton();changed()};
 $('#cvUpload').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const id=++uploadId;
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>15*1024*1024){message('Выберите JPG, PNG или WebP до 15 МБ.',true);return}
  let source;
  try{
   source=await createImageBitmap(file,{imageOrientation:'from-image'});
   if(signal.aborted||id!==uploadId)return;
   data.photo=portrait(source);photoButton();changed();
  }catch{if(!signal.aborted&&id===uploadId)message('Не удалось открыть фото. Попробуйте другое изображение.',true)}
  finally{source?.close()}
 };
 $('#cvJobList').onclick=e=>{
  const button=e.target.closest('[data-remove]');if(!button)return;
  data.jobs.splice(+button.dataset.remove,1);jobs();changed();
 };
 $('#cvAddJob').onclick=()=>{
  if(data.jobs.length>=12)return;
  data.jobs.push(emptyJob());jobs();changed();
  $('.cvWork:last-child [data-field]').focus();
 };
 function refreshList(){
  list.replaceChildren(...book.list.map((d,i)=>{
   const caption=[d.name,d.role].map(clean).filter(Boolean).join(' · ')||'Без названия';
   return new Option((i+1)+'. '+caption+(book.dirty.has(d.id)?' •':''),d.id);
  }));
  list.value=data.id;
 }
 function state(){
  const locked=busy||pending;
  for(const b of all('#cvList,#cvNew,#cvCopy,#cvSave,#cvClear,#cvDownload,#cvPrint,#cvDelete,#cvCancel,#cvPick,#cvRemoveClip,#cvRecord'))b.disabled=locked;
  $('#cvStop').hidden=!(recorder?.state==='recording');
  $('#cvPick').hidden=$('#cvRecord').hidden=pending;
  $('#cvRemoveClip').hidden=!data.video||pending;
  $('#cvClock').hidden=$('#cvStop').hidden;
 }
 function blocks(){
  const html=data.order.map((id,i)=>{
   const item=data.extra.find(e=>e.id===id);
   const title=item?'Свой блок':parts[id];
   return `<div class="cvSectionRow" ${item?'data-extra="'+esc(id)+'"':''}>
    <div class="cvSectionBar"><strong>${esc(title)}</strong>
    ${item?`<button data-remove-block="${i}" aria-label="Удалить блок ${i+1}">${icon('trash')}</button>`:''}
    <button data-up="${i}" aria-label="Поднять блок ${i+1}" ${!i?'disabled':''}>${icon('down')}</button>
    <button data-down="${i}" aria-label="Опустить блок ${i+1}" ${i+1===data.order.length?'disabled':''}>${icon('down')}</button>
    </div>
    ${item?field('title','Заголовок',80,'Например, проекты')+field('text','Описание',1600,'',3):''}
   </div>`;
  });
  $('#cvBlocks').innerHTML=html.join('');
  for(const el of all('[data-extra] [data-field]'))el.value=data.extra.find(v=>v.id===el.closest('[data-extra]').dataset.extra)[el.dataset.field];
  $('#cvAddBlock').hidden=data.extra.length>=10;
 }
 $('#cvAddBlock').onclick=()=>{
  const item={id:freshId(),title:'',text:''};
  data.extra.push(item);data.order.push(item.id);blocks();changed();
  $('#cvBlocks .cvSectionRow:last-child input').focus();
 };
 $('#cvBlocks').onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const a=btn.dataset,order=data.order;
  if(a.removeBlock!==undefined){
   const [id]=order.splice(+a.removeBlock,1);
   data.extra=data.extra.filter(v=>v.id!==id);blocks();changed();return;
  }
  const i=+(a.up??a.down),j=i+(a.up!==undefined?-1:1);
  if(!order[i]||!order[j])return;
  [order[i],order[j]]=[order[j],order[i]];blocks();changed();
  const row=$('#cvBlocks').children[j];
  row.querySelector('button:enabled')?.focus({preventScroll:true});
  row.scrollIntoView({block:'nearest'});
 };
 function select(id){
  ++uploadId;++clipId;data=book.list.find(d=>d.id===id)||book.list[0];
  book.active=data.id;$('.cvFooter').hidden=false;$('.cvClearBar').hidden=true;
  refreshList();showClip();populate();tab(0);
 }
 list.onchange=()=>select(list.value);
 function add(d){
  book.list.push(d);select(d.id);changed();$('[data-field="name"]').focus();
 }
 $('#cvNew').onclick=()=>add(empty());
 const snapshot=()=>({...data,order:[...data.order],jobs:data.jobs.map(j=>({...j})),extra:data.extra.map(block=>({...block}))});
 $('#cvCopy').onclick=()=>add({...snapshot(),id:freshId()});
 $('#cvSave').onclick=async()=>{
  const draft=data;
  busy=true;state();book.dirty.delete(draft.id);
  try{
   if(book.unavailable)throw new Error('Unavailable');
   const entry={...snapshot(),updated:Date.now()};
   await persist(store=>store.put(entry));
   if(draft.id==='legacy'){try{localStorage.removeItem(key)}catch{}}
   refreshList();
   message(book.dirty.has(draft.id)?'Есть новые изменения. Нажмите «Сохранить» ещё раз.':'Резюме сохранено в этом браузере.');
  }catch{book.dirty.add(draft.id);refreshList();message('Браузер не смог сохранить резюме. Скачайте его в HTML.',true)}
  finally{busy=false;state()}
 };
 function releaseClip(){
  monitor.pause();monitor.srcObject=null;monitor.removeAttribute('src');monitor.load();
  if(clipUrl)URL.revokeObjectURL(clipUrl);
  clipUrl='';
 }
 function showClip(){
  releaseClip();monitor.hidden=!data.video;
  monitor.muted=false;monitor.controls=true;
  if(data.video){clipUrl=URL.createObjectURL(data.video);monitor.src=clipUrl}
  $('#cvVideoJump').innerHTML=icon('movie')+(data.video?'Открыть видеовизитку':'Записать или добавить видео');
  state();
 }
 function setClip(clip){
  data.video=clip;showClip();changed();
  if(clip)message('Видео вставлено в резюме. Нажмите «Сохранить», чтобы оставить его в браузере.');
 }
 $('#cvVideoJump').onclick=()=>tab(3);
 $('#cvRemoveClip').onclick=()=>{++clipId;setClip(null)};
 $('#cvPick').onclick=()=>$('#cvClip').click();
 $('#cvClip').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(!/^video\/(mp4|webm|quicktime)$/i.test(file.type)||file.size>maxVideo){
   message('Выберите MP4, WebM или MOV до 32 МБ.',true);return;
  }
  const id=++clipId;
  pending=true;state();message('Проверяем видео…');
  const probe=document.createElement('video'),url=URL.createObjectURL(file);
  try{
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(reject,12000);
    probe.onloadedmetadata=()=>{clearTimeout(timer);probe.videoWidth?resolve():reject()};
    probe.onerror=()=>{clearTimeout(timer);reject()};
    probe.preload='metadata';probe.src=url;
   });
   if(!signal.aborted&&id===clipId)setClip(file);
  }catch{if(!signal.aborted&&id===clipId)message('Не удалось открыть видео. Попробуйте MP4 с кодеком H.264 или WebM.',true)}
  finally{probe.removeAttribute('src');probe.load();URL.revokeObjectURL(url);pending=false;state()}
 };
 function stopCamera(){
  clearInterval(clock);
  if(recorder?.state==='recording')recorder.stop();
  stream?.getTracks().forEach(t=>t.stop());stream=null;
 }
 function finish(){
  if(recorder?.state==='recording')stopCamera();
  if(pending&&!recorder&&monitor.srcObject===null&&$('#cvRecord').dataset.waiting){
   ++clipId;pending=false;delete $('#cvRecord').dataset.waiting;state();message();
  }
 }
 $('#cvStop').onclick=finish;
 $('#cvRecord').onclick=async()=>{
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
   message('Запись недоступна в этом браузере. Снимите видео на телефон и загрузите файл.',true);return;
  }
  const id=++clipId;
  pending=true;state();message('Разрешите доступ к камере и микрофону. Запись начнётся сразу.');
  $('#cvRecord').dataset.waiting='yes';
  try{
   const live=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:720},height:{ideal:720},facingMode:'user'},audio:true});
   if(signal.aborted||clipId!==id){live.getTracks().forEach(t=>t.stop());return}
   delete $('#cvRecord').dataset.waiting;
   stream=live;
   for(const track of live.getTracks())track.addEventListener('ended',()=>{if(live===stream)stopCamera()},{once:true});
   monitor.hidden=false;monitor.muted=true;monitor.controls=false;
   monitor.srcObject=stream;monitor.play().catch(()=>{});
   const mimeType=['video/webm;codecs=vp8,opus','video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   const r=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:1650000});
   recorder=r;
   const chunks=[];let failed=false;
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   r.onerror=()=>{failed=true;stopCamera()};
   r.onstop=()=>{
    stopCamera();recorder=null;pending=false;
    if(signal.aborted||id!==clipId)return;
    const clip=new Blob(chunks,{type:(r.mimeType||chunks[0]?.type||mimeType||'video/webm').split(';')[0]});
    if(failed||!clip.size||clip.size>maxVideo){
     showClip();message('Не удалось сохранить запись. Попробуйте более короткое видео.',true);return;
    }
    setClip(clip);
   };
   r.start(1000);state();message();
   const start=Date.now();
   $('#cvClock').textContent='Запись 00:00';
   clock=setInterval(()=>{
    const n=Math.floor((Date.now()-start)/1000);
    $('#cvClock').textContent='Запись 00:'+String(n).padStart(2,'0');
    if(n>=60)stopCamera();
   },250);
  }catch{
   if(signal.aborted||id!==clipId)return;
   delete $('#cvRecord').dataset.waiting;
   stopCamera();recorder=null;pending=false;showClip();
   message('Не удалось включить камеру и микрофон. Проверьте разрешения или загрузите видео с устройства.',true);
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()},{signal});
 function clearing(active){
  $('.cvFooter').hidden=active;$('.cvClearBar').hidden=!active;
  $(active?'#cvCancel':'#cvClear').focus();message();
 }
 $('#cvClear').onclick=()=>clearing(true);
 $('#cvCancel').onclick=()=>clearing(false);
 $('#cvDelete').onclick=async()=>{
  const doomed=data;
  busy=true;state();
  try{
   if(!book.unavailable)await persist(store=>store.delete(doomed.id));
   if(doomed.id==='legacy'){try{localStorage.removeItem(key)}catch{}}
   book.list=book.list.filter(d=>d!==doomed);book.dirty.delete(doomed.id);
   if(!book.list.length)book.list.push(empty());
   book.active=book.list[0].id;
   if(!signal.aborted){clearing(false);select(book.active);message('Резюме удалено.')}
  }catch{message('Не удалось удалить резюме в браузере.',true)}
  finally{busy=false;state()}
 };
 function ready(){
  const k=['name','role'].find(k=>!clean(data[k]));
  if(k){
   tab(0);$('[data-field="'+k+'"]').focus();
   message(k==='name'?'Укажите имя и фамилию.':'Укажите желаемую должность.',true);return false;
  }
  return true;
 }
 $('#cvDownload').onclick=async()=>{
  if(!ready())return;
  busy=true;state();
  try{
   const content=snapshot();
   const raw=content.video?await embedded(content.video):'';
   if(signal.aborted)return;
   download(content,raw);
   message('Откройте скачанный файл в браузере.'+(raw?' Видео уже внутри.':''));
  }catch{message('Не удалось создать файл. Попробуйте видео меньшего размера.',true)}
  finally{busy=false;state()}
 };
 $('#cvPrint').onclick=()=>{
  if(!ready())return;
  const frame=document.createElement('iframe');
  frame.title='Резюме для печати';frame.className='cvPrintFrame';
  frame.onload=()=>{
   const dispose=()=>frame.remove();
   if(signal.aborted){dispose();return}
   frame.contentWindow.addEventListener('afterprint',dispose,{once:true});
   try{frame.contentWindow.print()}catch{dispose();message('Откройте файл HTML и выберите «Печать» в браузере.',true)}
   setTimeout(dispose,120000);
  };
  frame.srcdoc=standalone(data);
  document.body.append(frame);
 };
 sessionBook??=readBook();
 sessionBook.then(value=>{
  if(signal.aborted)return;
  book=value;select(book.active);root.inert=false;
  if(book.unavailable)message('Постоянное хранилище недоступно. Скачайте резюме в HTML до обновления страницы.',true);
 });
}
