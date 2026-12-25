import {planToday, planDay, readPlans, savePlans, plansTemporary} from './planner.mjs?v=studio13';

// Use the planner's first date and month/day recurrence, including 29 February.
function upcoming(first, today) {
  if (first >= today) return first;
  for (let y = Number(today.slice(0,4)); y <= 9999; y++) {
    const candidate = y + first.slice(4);
    if (candidate >= today && new Date(candidate+'T12:00:00').getDate() === Number(first.slice(-2))) return candidate;
  }
  return first;
}
function element(tag, cls, text='') {
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  return el;
}
function button(cls,title,run) {
  const el=element('button',cls);
  el.type='button';
  el.title=title;
  el.setAttribute('aria-label',title);
  el.onclick=run;
  return el;
}
const same=(a,b)=>a?.kind==='birthday' && a.day===b.day && a.text===b.text;
const shortDate=iso=>new Date(iso+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});

export function openBirthdays({selected,dialog,close,icon,card,choose}) {
  if (window!==window.top && new URLSearchParams(location.search).has('preview')) return;
  const signal=dialog('Дни рождения',`
    <section id="bdPanel">
      <form id="bdForm" autocomplete="off">
        <label for="bdName">Имя<input required id="bdName" type="text" maxlength="90" placeholder="Кого поздравить?"></label>
        <label for="bdDate">Дата<input required id="bdDate" type="date" min="1000-01-01" max="9999-12-31"></label>
        <button id="bdAdd" type="submit" class="bdPrimary">Добавить</button>
        <button id="bdCancel" type="button" hidden>Отменить</button>
      </form>
      <p id="bdHint">Повторяется каждый год</p>
      <p id="bdStatus" role="status"></p>
      <div id="bdUpcoming" role="list" aria-label="Ближайшие дни рождения"></div>
    </section>`);
  const root=document.getElementById('bdPanel');
  const get=id=>root.querySelector('#bd'+id);
  const form=get('Form'),name=get('Name'),date=get('Date'),list=get('Upcoming'),status=get('Status');
  const add=get('Add'),cancel=get('Cancel'),hint=get('Hint');
  let editing=null,removing=null;
  const temporary='Сейчас записи доступны только до перезагрузки страницы.';
  const today=planToday();
  date.value=selected||today;
  signal.addEventListener('abort',()=>root.remove(),{once:true});
  function reset() {
    editing=null;
    cancel.hidden=true;add.textContent='Добавить';
    name.value='';date.value=selected||today;
    name.setCustomValidity('');
  }
  function edit(person) {
    editing=person;removing=null;
    cancel.hidden=false;add.textContent='Сохранить';
    name.value=person.text;date.value=person.day;name.setCustomValidity('');
    render();
    root.closest('dialog').scrollTop=0;
    name.focus();name.select();
  }
  function update(person,item) {
    if(signal.aborted)return;
    // Read on every write so a change in another window cannot erase other events.
    const data=readPlans(),i=person?data.items.findIndex(p=>same(p,person)):-1;
    if(person&&i<0){
      removing=null;
      render('Запись уже изменилась. Выберите её заново.');
      return;
    }
    if(item&&data.items.some((p,j)=>j!==i&&p.kind==='birthday'&&p.day.slice(5)===item.day.slice(5)&&p.text.toLocaleLowerCase('ru')===item.text.toLocaleLowerCase('ru'))){
      name.setCustomValidity('Этот день рождения уже есть в списке.');
      name.reportValidity();
      return;
    }
    if(!item)data.items.splice(i,1);
    else if(i<0)data.items.unshift(item);
    else data.items[i]={...data.items[i],...item};
    if(item||editing&&same(editing,person))reset();
    removing=null;
    const saved=savePlans(data);
    render(saved?(!item?'День рождения удалён.':person?'Изменения сохранены.':'День рождения добавлен.'):temporary);
    if(matchMedia('(pointer:fine)').matches)name.focus({preventScroll:true});
  }
  form.oninput=()=>name.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const text=name.value.trim().replace(/\s+/g,' ');
    if(!text){name.setCustomValidity('Введите имя.');name.reportValidity();return}
    update(editing,{kind:'birthday',text,day:date.value,done:false});
  };
  cancel.onclick=()=>{reset();render();name.focus()};
  function line(person,day,rowIndex) {
    const row=element('div','bdRow');
    row.setAttribute('role','listitem');
    if(editing&&same(editing,person))row.classList.add('bdCurrent');
    const label=element('div','bdLabel',person.text);
    if(removing&&same(removing,person)){
      const ask=element('div','bdConfirm');
      ask.append(label,element('span','','Удалить на все годы?'));
      const keep=button('bdKeep','Отменить удаление',()=>{removing=null;render();list.querySelectorAll('.bdDelete')[rowIndex]?.focus()});
      keep.textContent='Отмена';
      const yes=button('bdYes','Удалить день рождения',()=>update(person,null));
      yes.textContent='Удалить';
      row.append(ask,keep,yes);return row;
    }
    const when=button('bdJump','Открыть '+planDay(day),()=>{close();choose(day)});
    const stamp=element('time','',shortDate(day));
    stamp.dateTime=day;
    when.append(stamp);
    if(day===today)when.append(element('small','','Сегодня'));
    else if(day.slice(0,4)!==today.slice(0,4))when.append(element('small','',day.slice(0,4)));
    const postcard=button('bdCard','Создать открытку для '+person.text,()=>{close();card(person.text)});
    postcard.innerHTML=icon('card')+'<span>Открытка</span>';
    const pencil=button('bdEdit','Изменить запись · '+person.text,()=>edit(person));
    pencil.innerHTML='<svg class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5"/></svg>';
    const remove=button('bdDelete','Удалить запись · '+person.text,()=>{
      removing=person;render();list.querySelector('.bdKeep')?.focus();
    });
    remove.innerHTML=icon('trash');
    row.append(when,label,postcard,pencil,remove);
    return row;
  }
  function render(message=''){
    const entries=readPlans().items.filter(p=>p.kind==='birthday')
      .map(p=>[p,upcoming(p.day,today)])
      .sort(([a,dayA],[b,dayB])=>dayA.localeCompare(dayB)||a.text.localeCompare(b.text,'ru'));
    list.replaceChildren(...entries.map(([person,day],index)=>line(person,day,index)));
    status.textContent=message||(plansTemporary()?temporary:'');
    hint.textContent=entries.length?'Даты повторяются каждый год':'Добавьте первый день рождения. Он будет повторяться каждый год.';
  }
  window.addEventListener('storage',e=>{
    if(!e.key||e.key==='vahta.plans.v1'){removing=null;render()}
  },{signal});
  render();
  if(matchMedia('(pointer:fine)').matches)name.focus({preventScroll:true});
}
