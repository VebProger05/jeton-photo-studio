// The table stores the four displayed texts only. A hero, portrait and STL
// never have to be loaded to reuse a set of inscriptions.
import {companyLimit,noteLimit} from './data.mjs?v=studio12';

const key='vahta-stand-library-v1';
const labels=['ФИО','Организация и год','Место работы','Гравировка на дне'];
const size=5;
const same=(a,b)=>a.every((text,i)=>text===b[i]);
function read(){
 const rows=JSON.parse(localStorage.getItem(key)??'[]');
 if(!Array.isArray(rows)||!rows.every(row=>Array.isArray(row)&&row.length===4&&row.every((s,i)=>
  typeof s==='string'&&Array.from(s).length<=(i===3?noteLimit:companyLimit))))throw Error('Invalid inscription table');
 return rows;
}
function csv(rows){
 // Always quote fields and guard text beginning with a spreadsheet formula.
 const field=text=>'"'+(/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(text)?"'":'')+text.replaceAll('"','""')+'"';
 const lines=[labels,...rows].map(row=>row.map(field).join(';'));
 return new Blob(['\uFEFF',lines.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'});
}
export function mountInscriptions({modal,signal,icon,apply,download}){
 const $=id=>modal.querySelector('#'+id);
 const save=$('kitRemember'),browse=$('kitBrowse'),count=$('kitCount'),feedback=$('kitFeedback');
 const sheet=document.createElement('dialog');
 sheet.className='kitLibrarySheet';
 sheet.setAttribute('aria-labelledby','kitTableTitle');
 sheet.innerHTML=`
  <div class="dialogHead"><h2 id="kitTableTitle">Мои надписи</h2>
   <button class="iconOnly" id="kitTableClose" aria-label="Закрыть мои надписи">${icon('close')}</button>
  </div>
  <div class="kitTableBody">
   <p class="hint">Наборы хранятся только в этом браузере. «Применить» заменит надписи на трёх дисках и на дне.</p>
   <div class="kitTableControls">
    <input type="search" id="kitFind" aria-label="Поиск по надписям" placeholder="Поиск" autocomplete="off">
    <button class="btn" id="kitCSV" title="Скачать все сохранённые надписи">${icon('download')}Таблица CSV</button>
   </div>
   <table aria-label="Сохранённые надписи">
    <thead><tr>${[...labels,'Действия'].map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead>
    <tbody></tbody>
   </table>
   <p id="kitEmpty" hidden></p>
   <div class="kitTableNav">
    <button class="btn" id="kitPrev">Назад</button>
    <span id="kitPage" role="status"></span>
    <button class="btn" id="kitNext">Далее</button>
   </div>
   <p class="hint bad" id="kitStorageError" role="alert" hidden></p>
  </div>`;
 document.body.append(sheet);
 const get=id=>sheet.querySelector('#'+id);
 const body=sheet.querySelector('tbody'),search=get('kitFind'),empty=get('kitEmpty'),error=get('kitStorageError');
 const prev=get('kitPrev'),next=get('kitNext'),exportAll=get('kitCSV');
 let rows=[],current=null,page=0,enabled=true;
 const failure='Таблица недоступна. Сохраните проект через «Экспорт».';
 function refresh(){
  try{rows=read();enabled=true}
  catch{enabled=false}
  count.hidden=!enabled||!rows.length;
  count.textContent=rows.length;
  browse.disabled=!enabled;
  currentSet(current);
  if(sheet.open)render();
 }
 function currentSet(values){
  current=values;
  const stored=!!current&&rows.some(row=>same(row,current));
  save.disabled=!enabled||!values||stored;
  feedback.classList.toggle('bad',!enabled);
  feedback.textContent=!enabled?failure:stored?'Этот набор сохранён в «Моих надписях».':'Регистр букв сохранится на дисках и в STL.';
 }
 function write(row,remove=false){
  try{
   // Read again before mutating. A second open tab may have added a set.
   const kept=read().filter(item=>!same(row,item));
   if(!remove)kept.unshift(row);
   localStorage.setItem(key,JSON.stringify(kept));
   refresh();
  }catch{
   const target=remove?error:feedback;
   target.hidden=false;target.classList.add('bad');target.textContent=failure;
  }
 }
 function render(){
  const query=search.value.trim().toLowerCase().replaceAll('ё','е');
  const matches=query?rows.filter(row=>row.some(s=>s.toLowerCase().replaceAll('ё','е').includes(query))):rows;
  const pages=Math.ceil(matches.length/size);
  page=Math.max(0,Math.min(page,pages-1));
  const start=page*size;
  prev.disabled=!page;next.disabled=page>=pages-1;
  prev.hidden=next.hidden=pages<=1;
  exportAll.disabled=!rows.length;
  body.parentElement.hidden=!matches.length;empty.hidden=!!matches.length;
  empty.textContent=rows.length?'Совпадений нет. Попробуйте другое слово.':'Пока нет наборов. В окне подставки заполните поля и нажмите «Сохранить надписи».';
  const end=Math.min(start+size,matches.length);
  get('kitPage').textContent=pages?(end===start+1?end:(start+1)+'–'+end)+' из '+matches.length:'';
  body.replaceChildren();
  for(const row of matches.slice(start,start+size)){
   const tr=body.insertRow();
   row.forEach((s,i)=>{
    const cell=tr.insertCell();
    cell.dataset.label=labels[i];
    cell.textContent=s||'Без текста';
   });
   const actions=tr.insertCell();
   const use=document.createElement('button'),del=document.createElement('button');
   use.className='btn';use.textContent='Применить';
   use.onclick=()=>{sheet.close();apply(row)};
   del.className='iconOnly';del.innerHTML=icon('trash');del.title='Удалить набор';
   del.setAttribute('aria-label','Удалить набор «'+row[0]+'»');
   del.onclick=()=>{
    const cancel=document.createElement('button'),confirm=document.createElement('button');
    cancel.className='btn';cancel.textContent='Отмена';
    confirm.className='btn';confirm.textContent='Удалить';confirm.classList.add('kitErase');
    cancel.onclick=()=>{actions.replaceChildren(use,del);del.focus()};
    confirm.onclick=()=>{write(row,true);search.focus()};
    actions.replaceChildren(cancel,confirm);cancel.focus();
   };
   actions.append(use,del);
  }
 }
 function move(delta){page+=delta;render();sheet.scrollTop=0;search.focus({preventScroll:true})}
 save.onclick=()=>{if(current)write(current)};
 browse.onclick=()=>{
  page=0;search.value='';error.hidden=true;refresh();
  if(!enabled)return;
  render();sheet.showModal();sheet.scrollTop=0;
 };
 get('kitTableClose').onclick=()=>sheet.close();
 sheet.onclick=e=>{
  if(e.target!==sheet)return;
  const r=sheet.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
 };
 prev.onclick=()=>move(-1);
 next.onclick=()=>move(1);
 exportAll.onclick=()=>download(csv(rows),'Вахта-надписи.csv');
 search.oninput=()=>{page=0;render()};
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refresh()},{signal});
 signal.addEventListener('abort',()=>{sheet.close();sheet.remove()},{once:true});
 refresh();
 return {current:currentSet};
}
