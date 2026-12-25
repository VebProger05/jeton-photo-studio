// A draft drives the live preview. Confirmation applies it to the saved/exportable hero.
import {plotTile, plots} from './plots.mjs?v=studio9';
import {entriesFor, sectionLetter} from './collection.mjs?v=studio12';
import {catalogTile} from './catalog3d.mjs?v=studio12';
import {fieldsForOrg, orgKey, orgColor} from './orgs.mjs?v=studio12';
import {byPose, companies} from './catalog.mjs?v=studio7';
import {initial} from './data.mjs?v=studio12';
import {icon} from './icons.mjs?v=studio10';

const $ = id => document.getElementById(id);
const labels = ['Добавить организацию', 'Загрузить свой фон', 'Загрузить своё фото', 'Загрузить свою модель', 'Добавить фотографию к сюжету'];
const ids = ['companyPicker', 'allPlaces', 'allFaces', 'allStories', 'allPlots'];
const keys = [
  'plot', 'plotImage', 'standBottom', 'company', 'customCompany', 'companyText', 'standSite', 'standName', 'name',
  'tint', 'hat', 'pose', 'job', 'place', 'background', 'photo', 'detail', 'face', 'mascot', 'cutout'
];
const memoryKey = 'vahta.catalog.10';
const isPublicOrg = id => id === '' || Object.hasOwn(companies, id) || /^branch[0-9]+$/.test(id);

function make(tag, cls = '', text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

function button(label, action, cls, svg) {
  const el = make('button', cls);
  el.title = label;
  el.setAttribute('aria-label', label);
  el.type = 'button';
  el.onclick = action;
  if (svg) el.innerHTML = icon(svg);
  return el;
}

function art(type, row, hero) {
  const box = make('span', 'pickArt');
  if(type==='company'){
    box.classList.add('orgArt');box.style.setProperty('--coat',orgColor(row.id));
    box.append(make('b','orgGlyph',row.code));
  }else if(row.stand){
    box.innerHTML=icon('disks');box.classList.add('diskArt');
    if(row.size)box.append(make('b','',row.size+' мм'));
  }else if (type === 'plot'&&!row.url) {
    box.append(plotTile(row.id));
  } else if (row.url || type === 'background') {
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.src = row.url || 'art/' + row.id + '.webp';
    box.append(img);
  } else {
    box.append(type === 'pose' ? catalogTile(row.id, null, hero.standName || hero.name) : catalogTile(hero.pose, row.i));
  }
  return box;
}

// The quick index scrolls whole columns on a narrow screen. Every list remains
// vertical, with its own scroll position and independent keyboard focus.
function indexFor(lanes) {
  const nav = make('div', 'laneJump');
  nav.id = 'laneJump';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Перейти к столбцу');
  lanes.before(nav);
  function update() {
    if (!nav.offsetWidth) return;
    const viewport = lanes.getBoundingClientRect();
    [...lanes.children].forEach((lane, index) => {
      const rect = lane.getBoundingClientRect();
      const visible = Math.min(rect.right, viewport.right) - Math.max(rect.left, viewport.left);
      nav.children[index].classList.toggle('inView', visible > rect.width * .8);
    });
  }
  let frame;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  }
  lanes.addEventListener('scroll', schedule, {passive: true});
  new ResizeObserver(schedule).observe(lanes);
  return (lane, letter, title) => {
    const jump = button('Перейти к столбцу «' + title + '»', event => {
      const target = lane.offsetLeft - lanes.firstElementChild.offsetLeft;
      lanes.scrollTo({left: target, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      if (!event.detail) lane.querySelector('.laneTitle').focus({preventScroll: true});
    }, 'jumpColumn');
    jump.append(make('span', '', letter), make('span', '', title === 'Организация' ? 'Фирма' : title));
    jump.setAttribute('aria-controls', lane.id);
    nav.append(jump);
  };
}

// Keep preset IDs only. Never persist an uploaded image, custom text or a
// private company identifier in the session state or a transferable code.
function snapshot(hero) {
  const company = orgKey(hero);
  if (!isPublicOrg(company) || hero.photo || hero.plotImage || hero.background || hero.cutout || hero.group.length || hero.face >= 5) return null;
  const {place, face, pose, plot, tint, hat, job} = hero;
  return {company, place, face, pose, plot, tint, hat, job};
}

export function mountPanels({getHero, apply, preview, openSection, storyChange, tell, dialog, close}) {
  let draft = {}, past = [], future = [];
  const current = () => ({...getHero(), ...draft});
  const pending = () => !!Object.keys(draft).length;
  const lanes = $('lanes'), input = $('selectionCode'), enter = $('createHero'), memo = new Map();
  const addJump = indexFor(lanes);
  // Align the bottom border of the last fully visible item with the viewport
  // instead of slicing a row midway through its label.
  const fitRows = new ResizeObserver(([entry]) => {
    const height = entry.contentRect.height;
    if (!height) return;
    const gap = parseFloat(getComputedStyle(entry.target).rowGap) || 0;
    const rows = Math.max(2, Math.floor((height + gap + .5) / (60 + gap)));
    const size = (height + gap) / rows - gap;
    lanes.style.setProperty('--fit', size + 'px');
    lanes.classList.toggle('compact', size < 68);
    // A smaller viewport may now hide an earlier selection even though the
    // browser kept each list snapped to the same first item.
    requestAnimationFrame(reveal);
  });
  let previewCode = '', appliedCode = '';

  let figureActive=false;
  const quick=$('quickCode'),summary=$('chosenRow');
  const letters=['B','C','D','E'];
  const orgButton=button('Выбрать организацию',()=>$('companyPicker').click(),'qCompany');
  quick.append(orgButton);
  const boxes=letters.map((letter,j)=>{
    const label=make('label','qCell',letter);
    const box=make('input');
    box.id='code'+letter;box.type='text';box.inputMode='numeric';box.autocomplete='off';
    box.enterKeyHint='go';box.setAttribute('aria-label',letter+' · '+['Фон','Лицо','Модель','Сюжет'][j]);
    box.title='Номер или сразу четыре цифры, например 1252';
    box.onfocus=()=>box.select();
    box.onclick=()=>box.select();
    box.onpaste=e=>{
      const text=e.clipboardData?.getData('text/plain')?.trim();
      if(text&&text.length>2){
        e.preventDefault();box.value=text;box.dispatchEvent(new Event('input'));
      }
    };
    box.oninput=()=>{
      const raw=box.value.trim().toUpperCase().replace(/\s/g,'').replace(/[–—]/g,'-');
      const full=raw.match(/^(?:(.+)-)?[BВ](\d{1,2})[CС](\d{1,2})D(\d{1,2})[EЕ](\d{1,2})$/);
      if(full||/^\d{4}$/.test(raw)){
        if(full?.[1])orgButton.textContent=full[1].slice(0,8);
        boxes.forEach((el,i)=>el.value=full?full[i+2]:raw[i]);
        boxes.at(-1).focus();
      }else{
        box.value=raw.replace(/\D/g,'').slice(0,2);
        if(box.value.length===2&&j<3)boxes[j+1].focus();
      }
      input.value=orgButton.textContent+'-'+boxes.map((el,i)=>letters[i]+el.value).join('');
      input.dispatchEvent(new Event('input'));
    };
    box.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();box.blur();submit()}
      if(e.key==='Escape'){e.preventDefault();render();box.blur()}
      if(e.key==='Backspace'&&!box.value&&j>0)boxes[j-1].focus();
    };
    label.append(box);quick.append(label);return box;
  });
  const copyCode=button('Скопировать код',async()=>{
    if(!snapshot(current()))return tell('Свои файлы и надписи можно передать через «Экспорт» → «Проект».');
    try{await navigator.clipboard.writeText(input.value);tell('Код скопирован · '+input.value)}
    catch{tell('Код сборки · '+input.value)}
  },'qCopy','copy');
  quick.append(copyCode);
  function matchCode(org,codes){
    orgButton.textContent=org;
    boxes.forEach((box,i)=>box.value=codes[i].slice(1));
    copyCode.title='Скопировать код '+previewCode;
  }
  function figure(active){
    if(figureActive===active)return;
    figureActive=active;
    const {lane}=memo.get('plot');
    const name=active?'Подставка':'Сюжет';
    const jump=$('laneJump').lastElementChild;
    jump.setAttribute('aria-label','Перейти к столбцу «'+name+'»');
    jump.lastElementChild.textContent=name;
    lane.setAttribute('aria-label',name);
    lane.querySelector('.laneName').textContent=name;
    for(const el of lane.querySelectorAll('.laneTitle,.laneExpand,.addOwn')){
      const text=active?'Настроить подставку':el.classList.contains('addOwn')?labels[4]:'Открыть справочник «Сюжет»';
      el.title=text;el.setAttribute('aria-label',text);
    }
    lane.querySelector('.addOwn').innerHTML=icon(active?'disks':'upload');
    render();
  }
  function browseFrom(type,source){
    const ctl=memo.get(type);
    const {list,lane}=ctl;
    const pos=[scrollX,scrollY,lanes.scrollLeft,list.scrollTop,summary.scrollLeft];
    const code=ctl.active;
    const stand=type==='plot'&&figureActive;
    if(stand)$('standOption').click();
    else if(type==='plot')openPlots();
    else openSection(type);
    const modal=$('modal');
    if(!modal.open)return;
    $('returnToList').hidden=false;
    modal.addEventListener('close',()=>{
      if(modal.open||!source.offsetWidth)return;
      requestAnimationFrame(()=>{
        if(modal.open||!source.offsetWidth)return;
        source.focus({preventScroll:true});
        lanes.scrollLeft=pos[2];summary.scrollLeft=pos[4];
        if(ctl.active===code)list.scrollTop=pos[3];else scrollToSelection(list);
        window.scrollTo({left:pos[0],top:pos[1],behavior:'instant'});
        lane.classList.add('justBack');ctl.chosen.classList.add('justBack');
        setTimeout(()=>{lane.classList.remove('justBack');ctl.chosen.classList.remove('justBack')},1300);
      });
    },{once:true});
  }
  // The visible track is also a pointer control on systems with overlay scrollbars.
  function scrollTrack(lane,list){
    const track=make('div','laneTrack'),thumb=make('span');
    track.setAttribute('aria-hidden','true');
    track.append(thumb);lane.append(track);
    let free=0,max=0,start=0;
    function paint(){
      const h=list.clientHeight;
      if(!h)return;
      const size=Math.min(h,Math.max(24,h*h/list.scrollHeight));
      max=list.scrollHeight-h;free=h-size;
      track.style.top=list.offsetTop+'px';track.style.height=h+'px';track.classList.toggle('idle',max<=1);
      thumb.style.height=size+'px';
      thumb.style.transform='translateY('+(max?free*list.scrollTop/max:0)+'px)';
    }
    const move=e=>{
      if(max&&free)list.scrollTop=(e.clientY-track.getBoundingClientRect().top-start)*max/free;
    };
    track.onpointerdown=e=>{
      if(!max||e.button!==0)return;
      e.preventDefault();track.setPointerCapture(e.pointerId);list.style.scrollSnapType='none';
      start=e.target===thumb?e.clientY-thumb.getBoundingClientRect().top:thumb.offsetHeight/2;
      move(e);
    };
    track.onpointermove=e=>{if(track.hasPointerCapture(e.pointerId))move(e)};
    track.onlostpointercapture=()=>list.style.removeProperty('scroll-snap-type');
    track.addEventListener('wheel',e=>{if(max){e.preventDefault();list.scrollTop+=e.deltaY}},{passive:false});
    list.addEventListener('scroll',paint,{passive:true});
    new ResizeObserver(paint).observe(list);
    return paint;
  }
  function standOptions(hero){
    return ['Нижнее кольцо 5 мм','Нижнее кольцо 7 мм','Надписи на дисках'].map((name,i)=>({
      name,stand:true,id:'stand'+i,code:'E'+(i+1),size:[5,7,null][i],selected:hero.standBottom===[5,7,null][i]
    }));
  }

  const comparing = window !== window.top && new URLSearchParams(location.search).has('preview');
  function remember() {
    if(comparing)return;
    try {
      const shown = snapshot(getHero());
      const state = {
        shown, appliedCode: shown ? appliedCode : '',
        draft: pending() ? snapshot(current()) : null
      };
      sessionStorage.setItem(memoryKey, JSON.stringify(state));
    } catch {}
  }

  function syncActions() {
    const changed = pending()||input.value!==previewCode;
    quick.classList.toggle('invalid',input.hasAttribute('aria-invalid'));
    if ($('draftStatus')) $('draftStatus').textContent = changed ? 'Есть изменения' : '';
    enter.setAttribute('aria-pressed', String(!!appliedCode && previewCode === appliedCode && !changed && input.value === previewCode));
    $('picks').classList.toggle('changed', changed);
    $('undo').disabled = !past.length && !getHero().canUndo;
    $('redo').disabled = !future.length && (past.length > 0 || !getHero().canRedo);
  }

  function reset() {
    draft = {};
    past = [];
    future = [];
    appliedCode = '';
  }

  function update(next) {
    appliedCode = '';
    const hero = getHero();
    draft = Object.fromEntries(keys
      .filter(key => Object.hasOwn(next, key) && next[key] !== hero[key])
      .map(key => [key, next[key]]));
    render();
    preview?.(current());
  }

  function choose(fields) {
    if (!fields) return;
    const hero = current();
    if (!keys.some(k => Object.hasOwn(fields, k) && fields[k] !== hero[k])) return;
    past.push(draft);
    if (past.length > 24) past.shift();
    future = [];
    update({...draft, ...fields});
  }

  function abandon() {
    reset();
    render();
    preview?.(current());
  }

  function rewind(back) {
    const source = back ? past : future;
    if (!source.length) return false;
    (back ? future : past).push(draft);
    update(source.pop());
    return true;
  }

  function showRow() {
    const top = $('catalogBar').getBoundingClientRect().top;
    if (top < $('mast').offsetHeight || top > innerHeight - 120) {
      $('controls').scrollIntoView({block: 'start'});
    }
  }

  function applyDraft(patch) {
    reset();
    apply(patch);
    appliedCode = previewCode;
    syncActions();
    remember();
    window.scrollTo({top: 0, behavior: 'instant'});
  }

  const accept = () => applyDraft({...draft});

  function fields(type, row, hero) {
    if (type === 'company') return fieldsForOrg(hero, row.id);
    if (type === 'plot') return {plot: row.id, plotImage:row.url||null};
    if (type === 'background') return row.url ? {background: hero.background} : {background: null, place: row.id};
    if (type === 'face') return row.url ? {cutout: null} : {photo: null, cutout: null, face: row.i, detail: false};
    if (row.url) return {cutout: hero.cutout};
    const story = byPose[row.id];
    return story ? storyChange(story, hero) : {pose: row.id, cutout: null};
  }

  function selectItem(type, row) {
    if(row.stand)return row.size?choose({standBottom:row.size}):$('standOption').click();
    if (type==='plot'&&row.url)return $('plotFile').click();
    if (row.url) return openSection(type, type === 'face' ? undefined : row.i);
    if (memo.get(type).active === row.code) {
      render();
      return;
    }
    choose(fields(type, row, current()));
  }

  function parseCode(raw, hero, publicOnly) {
    if (typeof raw !== 'string' || raw.length > 42) return null;
    const parts = raw.toUpperCase().replace(/\s/g, '').replace(/[–—]/g, '-').split('-');
    if (parts.length !== 2) return null;
    const values = parts[1].replace(/[ВСЕ]/g, k => ({В:'B', С:'C', Е:'E'})[k])
      .match(/^B(\d+)C(\d+)D(\d+)E(\d+)$/);
    if (!values) return null;
    const next = {}, groups = entriesFor(hero).slice(0, 5);
    const silhouette = groups[3][2][Number(values[3]) - 1]?.url;
    if (!!silhouette !== (values[2] === '0')) return null;
    for (const [j, [type, , rows]] of groups.entries()) {
      if (type === 'face' && hero.cutout && values[j] === '0') continue;
      const row = j === 0 ? rows.find(o => o.code === parts[0]) : rows[Number(values[j]) - 1];
      if (!row || (row.url && !row.selected)) return null;
      if (publicOnly && (row.url || (j === 0 && !isPublicOrg(row.id)))) return null;
      if (!row.selected) Object.assign(next, fields(type, row, hero));
    }
    return next;
  }

  function chooseCode(raw) {
    const next = parseCode(raw, current(), false);
    if (!next) return false;
    choose(next);
    render();
    reveal();
    return true;
  }

  function shareCode() {
    return snapshot(current()) ? previewCode : '';
  }

  // A URL is evaluated against public defaults, never against the recipient's
  // own files, notes or previously selected private portrait.
  function loadCode(code) {
    const hero = initial();
    const next = parseCode(code, hero, true);
    if (!next) return false;
    applyDraft({...hero, ...next});
    reveal();
    return true;
  }

  function submit() {
    if (!figureActive&&input.value !== previewCode && !chooseCode(input.value)) {
      input.setAttribute('aria-invalid', 'true');
      syncActions();boxes[0].focus();
      tell('Проверьте номера в справочниках. Пример кода — 1252.');
      return;
    }
    input.removeAttribute('aria-invalid');
    input.blur();
    accept();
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
   $('usePlot').onclick=()=>{close();choose({plot:plots[i].id,plotImage:null});reveal();showRow()};
   show(i);
 }

  function moveWithinList(event) {
    const item = event.target.closest('.option');
    if (!item) return;
    const row = item.parentElement, list = row.parentElement;
    let next;
    switch (event.key) {
      case 'ArrowUp': next = row.previousElementSibling; break;
      case 'ArrowDown': next = row.nextElementSibling; break;
      case 'Home': next = list.firstElementChild; break;
      case 'End': next = list.lastElementChild; break;
      case 'ArrowLeft': case 'ArrowRight': {
        const lane = list.parentElement;
        const adjacent = event.key === 'ArrowLeft' ? lane.previousElementSibling : lane.nextElementSibling;
        if (!adjacent) return;
        next = adjacent.querySelector('.option[aria-pressed=true]')?.parentElement || adjacent.querySelector('.pickOption');
        break;
      }
      default: return;
    }
    event.preventDefault();
    next?.querySelector('.option').focus();
  }

  function mount(type, title, index) {
    const letter = sectionLetter(type);
    const lane = make('section', 'lane ' + (type === 'pose' ? 'modelLane' : type));
    const head = make('div', 'laneHead');
    const list = make('div', 'laneList');
    lane.id = 'lane' + letter;
    lane.setAttribute('aria-label', title);
    lane.dataset.kind = type;
    addJump(lane, letter, title);
    const browse = e => browseFrom(type,e.currentTarget);
    const chosen=button(title,browse,'chosenItem');
    chosen.setAttribute('aria-haspopup','dialog');
    chosen.append(make('span','chosenName'));
    chosen.insertAdjacentHTML('beforeend',icon('down'));summary.append(chosen);
    const label = button('Открыть справочник «' + title + '»', browse, 'laneTitle');
    label.id = ids[index];
    label.setAttribute('aria-haspopup', 'dialog');
    label.append(make('span', 'sectionCode', letter), make('span', 'laneName', title));
    head.append(label);
    const upload=button(labels[index],()=>type==='plot'?$(figureActive?'standOption':'plotFile').click():openSection(type,'upload'),'addOwn','upload');
    if(type==='face')upload.id='upload';
    const expand=button('Открыть справочник «'+title+'»',browse,'laneExpand','expand');
    expand.setAttribute('aria-haspopup','dialog');
    head.append(upload,expand);
    lane.append(head,list);
    lanes.append(lane);
    const paint=scrollTrack(lane,list);
    if(index===0){
      fitRows.observe(list);
      const align=()=>{
        const width=list.getBoundingClientRect().right-$('quickRail').offsetWidth;
        if(innerWidth>980&&width>=200)$('stage').style.setProperty('--qa-panel',width+'px');
        else $('stage').style.removeProperty('--qa-panel');
      };
      new ResizeObserver(align).observe(list);
      window.addEventListener('resize',align);
    }
    list.addEventListener('keydown', moveWithinList);
    return {list,lane,chosen,paint};
  }

  function option(type, row, hero) {
    const el = button(row.code + ' · ' + row.name, () => selectItem(type, row), 'option');
    el.dataset.code = row.code;
    el.append(art(type, row, hero));
    const copy = make('span', 'itemText');
    copy.append(make('span', 'itemName', row.name), make('small', 'itemCode', type==='company'?'':row.code));
    el.append(copy);
    const wrap = make('div', 'pickOption');
    wrap.append(el);
    return wrap;
  }

  function scrollToSelection(list) {
    const selected = list.querySelector('[aria-pressed=true]')?.parentElement;
    if (!selected || !list.clientHeight) return;
    const start = selected.offsetTop, end = start + selected.offsetHeight;
    if (start < list.scrollTop - 1 || end > list.scrollTop + list.clientHeight + 1) {
      list.scrollTop = Math.max(0, start - selected.offsetHeight - 8);
    }
  }

  function drawLane(type, title, entries, index, hero) {
    if (!memo.has(type)) memo.set(type, mount(type, title, index));
    const control = memo.get(type);
    const {list} = control;
    const selectedEntry=entries.find(row=>row.selected);
    const code=selectedEntry?.code||sectionLetter(type)+'0';
    const name=selectedEntry?.name||'Силуэт модели';
    control.chosen.firstChild.textContent=name;
    control.chosen.title=type==='plot'&&figureActive?'Подставка · Нижнее кольцо '+hero.standBottom+' мм':title+' · '+name;
    control.chosen.setAttribute('aria-label',control.chosen.title+' · открыть');
    if(type==='plot'&&figureActive)entries=standOptions(hero);
    const selectedCode=entries.find(row=>row.selected)?.code||code;
    if(type==='plot'&&figureActive)control.chosen.firstChild.textContent=entries.find(o=>o.selected)?.name||'Подставка';
    const variant = type === 'face' ? hero.pose : type === 'pose' ? hero.standName || hero.name : '';
    const signature = JSON.stringify(entries.map(row => [row.id, row.name, row.code])) + variant;
    const own = type === 'face' ? hero.photo : entries.at(-1)?.url;
    const rebuild = signature !== control.signature || own !== control.own;
    if (rebuild) {
      const last = list.scrollTop;
      control.signature = signature;
      control.own = own;
      list.replaceChildren(...entries.map(row => option(type, row, hero)));
      list.scrollTop = last;
    }
    if (rebuild || selectedCode !== control.active) {
      control.active = selectedCode;
      const buttons = list.querySelectorAll('.option');
      const selected = [...buttons].find(b => b.dataset.code === selectedCode);
      for (const b of buttons) {
        b.setAttribute('aria-pressed', String(b === selected));
        b.tabIndex = b === (selected || buttons[0]) ? 0 : -1;
      }
      scrollToSelection(list);requestAnimationFrame(control.paint);
    }
    return code;
  }

  function render() {
    const hero = current();
    const [org, ...codes] = entriesFor(hero).slice(0, 5)
      .map(([type, title, rows], j) => drawLane(type, title, rows, j, hero));
    previewCode = org + '-' + codes.join('');
    matchCode(org,codes);
    document.dispatchEvent(new Event('vahta:preview'));
    input.value = previewCode;
    input.removeAttribute('aria-invalid');
    $('ownInfo').hidden = !hero.cutout;
    syncActions();
    remember();
  }

  function reveal() {
    for (const {list} of memo.values()) scrollToSelection(list);
  }

  function stop() {
    for (const {list} of memo.values()) list.scrollTo({top: list.scrollTop, behavior: 'instant'});
    lanes.scrollTo({left: lanes.scrollLeft, behavior: 'instant'});
    window.scrollTo({left: scrollX, top: scrollY, behavior: 'instant'});
  }

  enter.onclick = submit;
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    syncActions();
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
    if (e.key === 'Escape') {
      render();
    }
  });
  document.addEventListener('vahta:orgschange', () => {
    memo.get('company').signature = null;
    render();
  });

  function restore() {
    if(comparing)return null;
    try {
      return JSON.parse(sessionStorage.getItem(memoryKey) ?? sessionStorage.getItem('vahta.catalog.9'));
    } catch {
      return null;
    }
  }

  function hydrate(value, validate) {
    if (value?.draft) {
      try {
        const next = validate(value.draft);
        if (next) choose(next);
      } catch {}
    }
    if (value?.shown && typeof value.appliedCode === 'string') appliedCode = value.appliedCode;
    render();
    reveal();
  }

  return {
    figure, current, pending, choose, reset, rewind, showRow, render, syncActions, abandon,
    restore, hydrate, accept, stop, chooseCode, loadCode, shareCode, openPlots
  };
}
