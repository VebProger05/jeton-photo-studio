import {prepareMount,prepareStand,standPreview,standZip,missingGlyph,ringHeight,diameters} from './stand.mjs?v=studio10';
import {companyLimit,noteLimit,companyLine,standDefaults,dedications} from './data.mjs?v=studio10';
import {mountInscriptions} from './stand-library.mjs?v=studio10';
import {companies} from './catalog.mjs?v=studio7';

const rotors=[
 ['name','Name','ФИО','Верхний диск · ФИО'],
 ['company','Org','Компания','Средний диск · Организация и год'],
 ['site','Site','Объект','Нижний диск · Место работы']
];
const count=s=>Array.from(s).length;
const notePresets=['Девиз','Держим слово','Благодарность','Без текста'];
const thanks=[
 'Спасибо за отличную работу и внимательное отношение к делу.',
 'Благодарю за профессионализм, ответственность и результат.',
 'Спасибо за ваш труд, терпение и вовлечённость.',
 'Очень ценю вашу помощь и поддержку в работе.',
 'Спасибо за качественно выполненную задачу.',
 'Благодарю за оперативность и внимательность к деталям.',
 'Спасибо за вклад в общий результат.',
 'Ваша работа действительно важна для команды.',
 'Благодарю за инициативу и надёжность.',
 'Спасибо за то, что всегда можно рассчитывать на вас.',
 'Ценим ваш труд и вашу ответственность.',
 'Спасибо за спокойствие, профессионализм и точность.',
 'Благодарю за помощь в нужный момент.',
 'Спасибо за отличный результат и деловой подход.',
 'Ваш вклад очень заметен и важен.'
];
let cache;
export function openStand({dialog,modal,source,make,historyKey,dye,makeViewer,icon,download,tell,warn,commit,restore}){
 const signal=dialog('Поворотная подставка',`
 <div class="kitGrid">
  <div class="kitVisual">
   <div class="kitStage">
    <canvas id="kitCanvas" tabindex="0" aria-label="Вращайте подставку мышью, пальцем или клавишами со стрелками."></canvas>
    <div class="kitTabs rail glass" role="group" aria-label="Вид подставки">
     <button data-tab="complete" aria-pressed="true">С героем</button>
     <button data-tab="discs" aria-pressed="false">Диски</button>
     <button data-tab="parts" aria-pressed="false">По частям</button>
     <button data-tab="underside" aria-pressed="false">Дно</button>
    </div>
    <span class="notice busy" id="kitLoad" role="status">Готовим модель…</span>
    <button class="iconOnly glass" id="kitHome" aria-label="Исходный ракурс" title="Исходный ракурс">${icon('center')}</button>
   </div>
   <div id="angles" hidden>
    ${rotors.map(([,id,title])=>`<label class="rangeRow" for="angle${id}"><span>${title}</span><input type="range" min="-180" max="180" value="0" id="angle${id}"><output id="deg${id}">0°</output></label>`).join('')}
   </div>
   <div id="kitProof" hidden>
    <div id="kitWords" role="group" aria-label="Надписи на дисках"></div>
    <p id="kitTip">${icon('spin')} Нажмите на слово, чтобы повернуть к нему диск</p>
   </div>
  </div>
  <div class="kitOptions">
   ${[...rotors,['note','Note','','Гравировка на дне']].map(([key,id,,title])=>`
    <div class="rotorField">
     <div class="rowlabel kitOrgLabel"><label for="kit${id}">${title}</label><span class="kitCount" id="count${id}"></span></div>
     ${key==='note'?'<textarea id="kitNote" autocapitalize="none" aria-describedby="countNote kitError" rows="3" placeholder="Напишите пожелание"></textarea>':
      `<input type="text" id="kit${id}" autocapitalize="none" spellcheck="false" autocomplete="off" aria-describedby="count${id} kitError">`}
    </div>`).join('')}
   <div id="notePresets" role="group" aria-label="Варианты гравировки">
    ${notePresets.map((label,i)=>`<button data-note="${i}">${label}</button>`).join('')}
   </div>
   <select id="kitThanks" aria-label="Выбрать слова благодарности">
    <option value="">Ещё 15 вариантов благодарности</option>
    ${thanks.map((text,i)=>`<option value="${i}">${text}</option>`).join('')}
   </select>
   <p class="hint bad" id="kitError" role="alert" hidden></p>
   <div id="kitLibrary">
    <button class="btn" id="kitRemember">${icon('save')}Сохранить надписи</button>
    <button class="btn" id="kitBrowse" aria-haspopup="dialog">Мои надписи <span id="kitCount" hidden></span></button>
   </div>
   <p id="kitFeedback" class="hint" role="status"></p>
   <div class="kitLevels">
     <label for="kitBottom">Высота нижнего кольца</label>
     <select id="kitBottom"><option value="5">5 мм</option><option value="7" selected>7 мм</option></select>
   </div>
   <p id="kitDims" class="hint" aria-live="polite"></p>
   <details class="kitFit"><summary>Размеры и сборка</summary>
    <ol>
     <li>Нижнее кольцо Ø${diameters[0]} мм со штырём Ø50 мм. Штырь выступает на 10 мм.</li>
     <li>Среднее кольцо Ø${diameters[1]} мм со сквозным отверстием Ø50,7 мм. Опорные дорожки сверху.</li>
     <li>Верхнее кольцо Ø${diameters[2]} мм с глухим гнездом Ø50,7 мм глубиной 3,5 мм. Гнездо обращено вниз.</li>
     <li>Приклейте основание фигурки Ø80 × 5 мм только к верху именного кольца. Оставьте штырь и стыки колец свободными.</li>
    </ol>
    <p>Ширина каждой ступени 4 мм с каждой стороны. Диаметры указаны по нижней кромке. Радиальный зазор 0,35 мм, зазор над штырём 0,5 мм. Кольца можно снять, поэтому держите изделие за низ.</p>
   </details>
   <p class="hint" id="kitSupport" role="status" hidden></p>
   <button class="btn primary" id="kitSave" disabled>${icon('download')}Скачать 4 STL · ZIP</button>
   <p class="hint">В архиве три кольца, фигурка на основании Ø80 × 5 мм и инструкция. Сначала проверьте посадку на пробной печати.</p>
  </div>
 </div>`,true);
 modal.classList.add('kitDialog');
 const $=id=>modal.querySelector('#'+id);
 const canvas=$('kitCanvas'),view=makeViewer(canvas),loader=$('kitLoad'),proof=$('kitProof'),words=$('kitWords'),
       dims=$('kitDims'),err=$('kitError'),save=$('kitSave'),angles=$('angles');
 const support=$('kitSupport');
 const bottom=$('kitBottom');bottom.value=source.standBottom===5?'5':'7';
 bottom.onchange=()=>{changeTab('parts',true);update(0);reveal()};
 const defaults=standDefaults(),brand=companies[source.company]?.[0]||source.customCompany||'Вахта';
 const name=$('kitName'),org=$('kitOrg'),site=$('kitSite'),note=$('kitNote');
 name.placeholder=source.name||'Вахтовик';name.value=source.standName||source.name;
 org.placeholder=brand;org.value=source.companyText||brand;
 site.value=source.standSite??defaults.standSite;site.placeholder='Например, Уренгойское НГКМ';
 note.value=source.standNote??defaults.standNote;
 const inputs=[name,org,site,note];
 const library=mountInscriptions({modal,signal,icon,download,apply:values=>{
  inputs.forEach((el,i)=>el.value=values[i]);
  for(const {el} of sliders)el.value='0';
  changeTab('discs',true);update(0);reveal();
 }});
 const tabs=modal.querySelectorAll('[data-tab]'),presets=modal.querySelectorAll('[data-note]');
 const texts=[...dedications,''];
 const sliders=rotors.map(([key,id])=>({key,el:$('angle'+id),out:$('deg'+id)}));
 let tab='complete',kit,full,figureTask,job,timer,frame,pending,ready=false,saving=false;
 const report=s=>{loader.hidden=false;loader.textContent=s};
 const show=()=>{
  if(signal.aborted)return;
  const rotation={};
  for(const {key,el,out} of sliders){out.textContent=el.value+'°';rotation[key]=Number(el.value)}
  if(!ready)return;
  dye(source);
  view.set(standPreview(kit,tab==='complete'?{figure:full}:{...rotation,explode:tab==='parts',underside:tab==='underside'}));
 };
 const changeTab=(id,front=false)=>{
  tab=id;
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.tab===id));
  angles.hidden=id!=='discs'&&id!=='parts';
  view.preset(front||id==='complete'||id==='underside'?'front':'home');
  show();
 };
 const reveal=()=>{if(canvas.getBoundingClientRect().top<modal.getBoundingClientRect().top+42)modal.scrollTop=0};
 for(const b of tabs)b.onclick=()=>changeTab(b.dataset.tab);
 for(const {el} of sliders)el.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(show)};
 $('kitHome').onclick=()=>{for(const {el} of sliders)el.value='0';changeTab(tab)};
 function showProof(){
  words.replaceChildren();
  for(const [key,,,title] of rotors){
   if(!kit[key])continue;
   const line=document.createElement('div');line.setAttribute('role','group');line.setAttribute('aria-label',title);
   kit[key].split(' ').forEach((word,i)=>{
    const b=document.createElement('button');b.textContent=word;
    b.setAttribute('aria-label','Показать на диске «'+word+'»');
    b.onclick=()=>{
     sliders.find(item=>item.key===key).el.value=kit.wordAngles[key][i];
     changeTab('discs',true);reveal();
    };
    line.append(b);
   });
   words.append(line);
  }
  proof.style.visibility='';proof.hidden=false;
 }
 function reject(message){
  ready=false;save.disabled=true;loader.hidden=true;canvas.style.visibility='hidden';
  pending=null;proof.hidden=true;err.textContent=message;err.hidden=false;
 }
 function update(delay){
  clearTimeout(timer);job?.abort();job=new AbortController();
  const task=job.signal;
  ready=false;save.disabled=true;proof.style.visibility='hidden';err.hidden=true;err.textContent='';dims.textContent='';support.hidden=true;
  const values=inputs.map(el=>companyLine(el.value));
  const shown=[values[0]||companyLine(source.name)||'Вахтовик',values[1]||brand,...values.slice(2)];
  let issue='';
  inputs.forEach((el,i)=>{
   const max=el===note?noteLimit:companyLimit,n=count(values[i]),over=n>max;
   const missing=!over&&missingGlyph(shown[i]);
   const counter=$('count'+el.id.slice(3));
   counter.textContent=(over?'Лишних '+(n-max):'Осталось '+(max-n))+' · '+n+'/'+max;
   counter.title=over?'Лишних знаков — '+(n-max):'Можно добавить ещё '+(max-n);
   counter.classList.toggle('bad',over);
   el.setAttribute('aria-invalid',String(over||!!missing));
   if(over&&!issue)issue='Сократите текст в выделенном поле. Лишних знаков — '+(n-max)+'.';
   if(missing&&!issue)issue='Для знака «'+missing+'» нет контура. Замените его в выделенном поле.';
  });
  library.current(issue?null:shown);
  const choice=thanks.indexOf(values[3]);
  $('kitThanks').value=choice<0?'':String(choice);
  for(const b of presets)b.setAttribute('aria-pressed',String(values[3]===texts[b.dataset.note]));
  if(issue)return reject(issue+' Изменения не применены.');
  const fields={standBottom:+bottom.value,standName:values[0]===source.name?'':values[0],companyText:values[1]===brand?'':values[1],standSite:values[2],standNote:values[3]};
  pending=fields;
  const item={...source,...fields};
  report('Готовим подставку…');
  timer=setTimeout(async()=>{
   try{
    const key=[...historyKey(item),item.height,item.company,...Object.values(fields)];
    if(cache&&key.every((x,i)=>x===cache.key[i]))({kit,full}=cache);
    else{
     // Reuse the same figure throughout typing. Only the rotary assembly changes.
     figureTask??=make(source,signal,msg=>{if(!signal.aborted&&!job.signal.aborted&&!err.textContent)report(msg)})
        .then(model=>prepareMount(model.full,item.height,signal)).catch(e=>{figureTask=null;throw e});
     full=await figureTask;task.throwIfAborted();
     report('Собираем диски и гравировку…');
     const result=await prepareStand(item,task);task.throwIfAborted();
     kit=result;cache={key,kit,full};
    }
    const mm=x=>Number(x.toFixed(1)).toLocaleString('ru-RU');
    dims.textContent='Сборка '+mm(kit.totalHeight)+' мм · Подставка '+kit.rise+' мм · Кольца '+kit.bottom+' + '+ringHeight+' + '+ringHeight+' мм';
    support.hidden=!full.overhang;
    if(full.overhang)support.textContent='Свес у основания до '+mm(full.overhang)+' мм. Проверьте поддержки в слайсере или уменьшите высоту героя.';
    ready=true;loader.hidden=true;canvas.style.visibility='';showProof();show();
    pending=null;commit(fields);save.disabled=false;
   }catch(e){if(!task.aborted)reject(/[а-яё]/i.test(e.message)?e.message:'Не удалось собрать подставку. Проверьте надписи.')}
  },delay);
 }
 for(const el of inputs)el.oninput=()=>{
  if(el===note&&tab!=='underside')changeTab('underside');
  if(el!==note&&tab==='underside')changeTab('discs');
  update(420);
 };
 $('kitThanks').onchange=e=>{
  if(e.target.value==='')return;
  note.value=thanks[+e.target.value];changeTab('underside');update(0);reveal();
 };
 for(const b of presets)b.onclick=()=>{
  note.value=texts[b.dataset.note];changeTab('underside');update(0);reveal();
 };
 signal.addEventListener('abort',()=>{
  clearTimeout(timer);job?.abort();cancelAnimationFrame(frame);view.destroy();modal.classList.remove('kitDialog');
  // A fast close must not lose valid input during debounce or triangulation.
  if(pending)commit(pending);
  restore();
 },{once:true});
 save.onclick=async()=>{
  if(!ready||saving)return;
  const lock=on=>{saving=on;for(const e of [save,bottom,...inputs,...presets,$('kitBrowse'),$('kitThanks')])e.disabled=on};
  lock(true);
  try{
   report('Проверяем детали для печати…');
   await new Promise(resolve=>setTimeout(resolve,70));signal.throwIfAborted();
   const file=await standZip(kit,full);signal.throwIfAborted();
   download(file,'Вахта-'+kit.name.replace(/[^\p{L}\d_-]+/gu,'-')+'-подставка.zip');
   tell('Архив с четырьмя деталями готов');
  }catch(e){if(!signal.aborted)warn(e.message)}
  finally{loader.hidden=true;lock(false)}
 };
 changeTab('complete');update(0);
}
