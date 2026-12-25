import {jobs,title} from './data.mjs?v=studio12';

const key='vahta.jobs.v1';
const stages=['Интересно','Отклик отправлен','Собеседование','Предложение','В архиве'];
const fields=['role','company','place','url','notes'];
const link=s=>{
 try{
  const u=new URL(s);
  if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u;
 }catch{}
};
let memory;
function read(){
 if(memory)return memory;
 try{
  const rows=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(rows))return rows.filter(row=>row&&fields.every(k=>typeof row[k]==='string')&&stages.includes(row.status));
 }catch{}
 return [];
}
const element=(tag,cls,text='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
};
export function openJobs({dialog,close,icon,resume,planner,hero}){
 const options=stages.map(s=>'<option>'+s+'</option>').join('');
 const signal=dialog('Работа',`
 <div id="vj">
  <div class="vjActions">
   <button id="vjCV">${icon('file')} Резюме</button>
   <button id="vjPlan">${icon('check')} Мои задачи</button>
   <a id="vjGazprom" href="https://vacancies.club/?s=${encodeURIComponent('Газпром')}" target="_blank" rel="noopener noreferrer" title="Результаты поиска по слову «Газпром» в новой вкладке">Газпром на Vacancies.Club <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13 13 3M5 3h8v8"/></svg></a>
  </div>
  <form id="vjForm">
   <label>Должность<input name="role" type="text" required maxlength="120" placeholder="Например, сварщик"></label>
   <a id="vjFind" target="_blank" rel="noopener noreferrer" title="Поиск вахтовых вакансий в новой вкладке">Искать на hh.ru <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13 13 3M5 3h8v8"/></svg></a>
   <label>Организация<input name="company" type="text" maxlength="160" placeholder="Название компании"></label>
   <label>Место работы<input name="place" type="text" maxlength="150" placeholder="Город или объект"></label>
   <label>Ссылка на вакансию<input name="url" type="url" maxlength="2000" placeholder="https://" autocomplete="off"></label>
   <label>Статус<select name="status">${options}</select></label>
   <label class="vjFull">Заметки<textarea name="notes" rows="2" maxlength="2000" placeholder="График вахты, зарплата, дата звонка"></textarea></label>
   <div class="vjFull vjSave">
    <button id="vjCancel" type="button" hidden>Отмена</button>
    <button id="vjSubmit" class="btn primary" type="submit">Сохранить вакансию</button>
   </div>
  </form>
  <div class="vjListHead"><h3>Мои вакансии</h3><select id="vjFilter" aria-label="Показать по статусу"><option value="">Все статусы</option>${options}</select></div>
  <div id="vjList"></div>
  <p id="vjMessage" role="status">Записи сохраняются только в этом браузере.</p>
 </div>`,true);
 const $=s=>document.getElementById('vj'+s);
 const rows=read(),form=$('Form'),input=form.elements,filter=$('Filter');
 let editing=null;
 const warn='Браузер не смог сохранить вакансии. Записи доступны до обновления страницы.';
 if(memory)$('Message').textContent=warn;
 $('CV').onclick=()=>{close();resume()};
 $('Plan').onclick=()=>{close();planner()};
 function search(){
  const target=new URL('https://hh.ru/search/vacancy');
  target.searchParams.set('text',(input.role.value.trim()+' вахта').trim());
  $('Find').href=target.href;
 }
 input.role.oninput=()=>{input.role.setCustomValidity('');search()};
 input.url.oninput=()=>input.url.setCustomValidity('');
 if(hero&&Object.hasOwn(jobs,hero.job))input.role.value=title(hero);
 search();
 function save(){
  if(signal?.aborted)return;
  try{
   localStorage.setItem(key,JSON.stringify(rows));memory=null;
   $('Message').textContent='Сохранено в этом браузере.';
  }catch{memory=rows;$('Message').textContent=warn}
  draw();
 }
 function edit(item){
  editing=item;
  for(const k of fields){input[k].value=item?.[k]||'';input[k].setCustomValidity('')}
  input.status.value=item?.status||stages[0];
  $('Cancel').hidden=!editing;
  $('Submit').textContent=editing?'Сохранить изменения':'Сохранить вакансию';
  search();
  if(item){
   form.closest('dialog').scrollTop=0;input.role.focus({preventScroll:true});
  }
 }
 $('Cancel').onclick=()=>edit(null);
 form.onsubmit=e=>{
  e.preventDefault();
  const data=Object.fromEntries(fields.map(k=>[k,input[k].value.trim()]));
  if(!data.role){
   input.role.setCustomValidity('Укажите должность.');input.role.reportValidity();return;
  }
  if(data.url&&!link(data.url)){
   input.url.setCustomValidity('Укажите ссылку с https:// или http:// без пароля и логина.');input.url.reportValidity();return;
  }
  data.status=input.status.value;
  if(editing)Object.assign(editing,data);else rows.unshift(data);
  edit(null);filter.value='';save();
  $('List').firstElementChild?.scrollIntoView({block:'nearest'});
 };
 function button(label,pic,fn){
  const b=element('button','vjIcon');b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML=icon(pic);b.onclick=fn;return b;
 }
 function row(item){
  const art=element('article','vjEntry'),summary=element('div','vjDetails');
  const url=link(item.url);
  const titleNode=element(url?'a':'strong','vjRole',item.role);
  if(url){
   titleNode.href=url.href;titleNode.target='_blank';titleNode.rel='noopener noreferrer';
   titleNode.append(element('small','vjHost',' · '+url.hostname));
  }
  summary.append(titleNode);
  const detail=[item.company,item.place].filter(Boolean).join(' · ');
  if(detail)summary.append(element('p','',detail));
  if(item.notes)summary.append(element('div','vjNotes',item.notes));
  const select=element('select','vjStatus');select.innerHTML=options;select.value=item.status;
  select.setAttribute('aria-label','Статус вакансии «'+item.role+'»');
  select.onchange=()=>{
   item.status=select.value;
   if(editing===item)input.status.value=item.status;
   save();
  };
  const remove=button('Удалить','trash',()=>{
   if(!confirm('Удалить вакансию «'+item.role+'»?'))return;
   if(editing===item)edit(null);
   rows.splice(rows.indexOf(item),1);save();
  });
  art.append(summary,select,button('Изменить','tune',()=>edit(item)),remove);return art;
 }
 function draw(){
  const list=$('List'),matches=rows.filter(r=>!filter.value||r.status===filter.value);
  list.replaceChildren(...matches.map(row));
  if(!matches.length)list.append(element('p','vjEmpty',rows.length?'Вакансий с этим статусом пока нет.':'Здесь появятся сохранённые вакансии.'));
 }
 filter.onchange=draw;draw();
}
