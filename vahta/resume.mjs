import {title as jobTitle} from './data.mjs?v=studio6';

// The downloaded document has no scripts or network dependencies. The preview
// and standalone page share the same markup, styling and disclosure widgets.
const paperStyle=`
.cvPaper{font:15px/1.53 Manrope,Arial,sans-serif;letter-spacing:-.012em;overflow-wrap:anywhere;color:#192f45;background:#fff;border-radius:16px;box-shadow:0 6px 26px #142b5114;border:1px solid #dfe6ee;overflow:hidden}
.cvPaper *{box-sizing:border-box}
.cvCover{position:relative;background:#173650;color:white;isolation:isolate;padding:28px 25px 31px;display:flex;align-items:center;gap:18px}
.cvRange{position:absolute;inset:auto 0 0;width:100%;height:100%;z-index:-1}
.cvPortrait{width:80px;height:80px;flex-shrink:0;border-radius:50%;border:3px solid #ffffff85;background:#dae8f1;color:#1c4462;display:grid;place-items:center;object-fit:cover;font:bold 29px/1 Arial,sans-serif}
.cvPortrait svg{width:35px;height:35px}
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
let sessionDraft=null;
const emptyJob=()=>({position:'',company:'',period:'',duties:''});
const empty=()=>({name:'',role:'',city:'',email:'',phone:'',availability:'',bio:'',skills:'',education:'',training:'',photo:'',jobs:[emptyJob()]});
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
 if(sessionDraft)return sessionDraft;
 const data=empty();
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(!saved||!Array.isArray(saved.jobs))return data;
  for(const name of Object.keys(data)){
   if(name==='jobs'||typeof saved[name]!=='string')continue;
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
function paper(data,editing=false){
 const name=clean(data.name);
 const initials=Array.from(name.split(/\s+/).slice(0,2),s=>Array.from(s)[0]).join('').toUpperCase();
 const portrait=data.photo?`<img alt="" class="cvPortrait" src="${data.photo}">`:`<div class="cvPortrait" aria-hidden="true">${esc(initials)||svg(symbols.person)}</div>`;
 const phone=clean(data.phone).replace(/[\s()-]/g,'');
 const email=clean(data.email);
 const contacts=contact('pin',data.city)+contact('clock',data.availability)+
  contact('phone',data.phone,/^\+?\d{5,17}$/.test(phone)?'tel:'+phone:'')+
  contact('mail',email,/^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/.test(email)?'mailto:'+encodeURIComponent(email).replace('%40','@'):'');
 const skills=[...new Set(data.skills.split(/[,;\n]+/).map(clean).filter(Boolean))];
 const jobs=data.jobs.map(experience).join('');
 const hint=(tab,label)=>editing?`<button type="button" class="cvJump" data-jump="${tab}">${svg('M12 5v14M5 12h14')}${label}</button>`:'';
 return `<article class="cvPaper">
  <div class="cvCover">${mountains}${portrait}<div class="cvPerson">
   <h1 class="cvName">${esc(name)||'Имя и фамилия'}</h1>
   <div class="cvRole">${esc(data.role)||'Желаемая должность'}</div>
  </div></div>
  <div class="cvSections">
   ${contacts?'<div class="cvBlock cvContacts">'+contacts+'</div>':''}
   ${heading('О себе',clean(data.bio)?bio(data.bio):hint(0,'Рассказать о себе'))}
   ${heading('Опыт работы',jobs||hint(1,'Добавить место работы'))}
   ${heading('Навыки',skills.length?'<ul class="cvChips">'+skills.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':hint(2,'Добавить навыки'))}
   ${heading('Образование',clean(data.education)?bio(data.education):'')}
   ${heading('Курсы и допуски',clean(data.training)?bio(data.training):'')}
  </div>
 </article>`;
}
function standalone(data){
 return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${esc(data.name)} — ${esc(data.role)}</title><style>
 body{margin:0 auto;max-width:780px;padding:clamp(10px,4vw,36px);background:#edf3f7}
 ${paperStyle}
 @media print{body{margin:0;padding:0;max-width:none;background:white}}
 </style></head><body>${paper(data)}</body></html>`;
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
function download(data){
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([standalone(data)],{type:'text/html;charset=utf-8'}));
 link.href=url;link.download='Резюме-'+clean(data.name).replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,70)+'.html';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}

export function openResume({dialog,icon,hero}){
 const signal=dialog('Моё резюме',`
  <style>${paperStyle}</style>
  <div id="vaCV" data-view="edit">
   <div class="cvSwitch" role="group" aria-label="Режим работы">
    <button data-view="edit" aria-pressed="true">${icon('tune')}Анкета</button>
    <button data-view="see" aria-pressed="false">${icon('file')}Просмотр</button>
   </div>
   <div class="cvWorkspace">
    <div class="cvForm">
     <div class="cvTabs" role="group" aria-label="Разделы резюме">
      ${['Профиль','Опыт','Навыки'].map((s,i)=>`<button data-tab="${i}" aria-pressed="${i===0}">${icon(['user','case','check'][i])}${s}</button>`).join('')}
     </div>
     <div id="cvFields">
      <div data-step="0">
       <div class="cvQuick">
        <button id="cvAddPhoto">${icon('camera')}Добавить фото</button>
        <input id="cvUpload" type="file" accept="image/png,image/jpeg,image/webp" hidden>
        <button id="cvNoPhoto" hidden aria-label="Убрать фото" title="Убрать фото">${icon('close')}</button>
        <button id="cvHero" aria-label="Взять данные из героя" title="Взять имя, профессию и загруженное фото героя из конструктора">${icon('user')}Из героя</button>
       </div>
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
    <button class="btn" id="cvClear" aria-label="Очистить анкету и удалить черновик" title="Очистить анкету и удалить черновик">${icon('trash')}</button>
    <button class="btn" id="cvPrint" aria-label="Печать" title="Печать или сохранение в PDF">${svg(symbols.print)}<span>Печать</span></button>
    <button class="btn primary" id="cvDownload" title="Скачать интерактивное резюме в виде HTML-файла">${icon('download')}Скачать HTML</button>
   </div>
   <div class="cvClearBar" hidden>
    <strong>Очистить анкету и удалить сохранённый черновик?</strong>
    <button class="btn" id="cvCancel">Отмена</button><button class="btn" id="cvDelete">Удалить</button>
   </div>
  </div>`,true);
 const root=document.getElementById('vaCV'),modal=root.closest('dialog');
 modal.classList.add('resumeOpen');
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 let data=readDraft(),uploadId=0;
 const stage=$('.cvStage'),fields=$('#cvFields'),preview=$('#cvPreview'),feedback=$('#cvFeedback');
 signal.addEventListener('abort',()=>{
  modal.classList.remove('resumeOpen');
  // Escape cancels native dialogs without the application's close button.
  root.remove();
 },{once:true});
 function message(text='',err=false){
  feedback.textContent=text;feedback.hidden=!text;feedback.classList.toggle('cvError',err);
 }
 function mode(k){
  root.dataset.view=k;
  all('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===k)));
  modal.scrollTop=0;
 }
 function tab(index){
  all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tab===index)));
  all('[data-step]').forEach(b=>b.hidden=+b.dataset.step!==index);
  fields.scrollTop=0;mode('edit');message();
 }
 function draw(){
  const viewed=new Map([...preview.querySelectorAll('details')].map(e=>[e.dataset.index,e.open]));
  preview.innerHTML=paper(data,true);
  for(const d of preview.querySelectorAll('details'))if(viewed.has(d.dataset.index))d.open=viewed.get(d.dataset.index);
 }
 function changed(){
  sessionDraft=data;message();draw();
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
  $('#cvAddPhoto').innerHTML=(data.photo?'<img alt="" src="'+data.photo+'">':icon('camera'))+(data.photo?'Сменить фото':'Добавить фото');
  $('#cvNoPhoto').hidden=!data.photo;
 }
 function populate(){
  for(const input of all('[data-step="0"] [data-field],[data-step="2"] [data-field]'))input.value=data[input.dataset.field];
  photoButton();jobs();draw();stage.scrollTop=0;
 }
 root.addEventListener('input',e=>{
  const input=e.target,k=input.dataset.field;if(!k)return;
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
 $('#cvSave').onclick=()=>{
  try{
   localStorage.setItem(key,JSON.stringify(data));sessionDraft=null;
   message('Черновик сохранён в этом браузере.');
  }catch{message('Браузер не смог сохранить черновик. Скачайте резюме в HTML.',true)}
 };
 function clearing(active){
  $('.cvFooter').hidden=active;$('.cvClearBar').hidden=!active;
  $(active?'#cvCancel':'#cvClear').focus();message();
 }
 $('#cvClear').onclick=()=>clearing(true);
 $('#cvCancel').onclick=()=>clearing(false);
 $('#cvDelete').onclick=()=>{
  let failed=false;
  try{localStorage.removeItem(key)}catch{failed=true}
  ++uploadId;sessionDraft=null;data=empty();populate();clearing(false);tab(0);
  message(failed?'Браузер не дал доступ к сохранённому черновику.':'Анкета очищена.',failed);
 };
 function ready(){
  const k=['name','role'].find(k=>!clean(data[k]));
  if(k){
   tab(0);$('[data-field="'+k+'"]').focus();
   message(k==='name'?'Укажите имя и фамилию.':'Укажите желаемую должность.',true);return false;
  }
  return true;
 }
 $('#cvDownload').onclick=()=>{if(ready()){download(data);message('Откройте скачанный HTML в браузере. Разделы с опытом работы можно раскрывать.')}};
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
 populate();
}
