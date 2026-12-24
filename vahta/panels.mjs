// A draft drives the live preview. Only ENTER changes the saved/exportable hero.
import {plotTile, plots} from './plots.mjs?v=studio9';
import {entriesFor, sectionLetter} from './collection.mjs?v=studio10';
import {catalogTile} from './catalog3d.mjs?v=studio10';
import {fieldsForOrg, orgKey} from './orgs.mjs?v=studio10';
import {byPose, companies} from './catalog.mjs?v=studio7';
import {initial} from './data.mjs?v=studio10';
import {icon} from './icons.mjs?v=studio10';

const $ = id => document.getElementById(id);
const labels = ['Добавить организацию', 'Загрузить свой фон', 'Загрузить своё фото', 'Загрузить свою модель'];
const ids = ['companyPicker', 'allPlaces', 'allFaces', 'allStories', 'allPlots'];
const keys = [
  'plot', 'company', 'customCompany', 'companyText', 'standSite', 'standName', 'name',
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
  if (type === 'plot') {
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
  if (!isPublicOrg(company) || hero.photo || hero.background || hero.cutout || hero.group.length || hero.face >= 5) return null;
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
    const rows = Math.max(2, Math.floor((height + gap + .5) / (63 + gap)));
    const size = (height + gap) / rows - gap;
    lanes.style.setProperty('--fit', size + 'px');
    lanes.classList.toggle('compact', size < 68);
    // A smaller viewport may now hide an earlier selection even though the
    // browser kept each list snapped to the same first item.
    requestAnimationFrame(reveal);
  });
  let previewCode = '', appliedCode = '';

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
    const changed = pending();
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
    if (type === 'plot') return {plot: row.id};
    if (type === 'background') return row.url ? {background: hero.background} : {background: null, place: row.id};
    if (type === 'face') return row.url ? {cutout: null} : {photo: null, cutout: null, face: row.i, detail: false};
    if (row.url) return {cutout: hero.cutout};
    const story = byPose[row.id];
    return story ? storyChange(story, hero) : {pose: row.id, cutout: null};
  }

  function selectItem(type, row) {
    if (row.url) return openSection(type, type === 'face' ? undefined : row.i);
    if (memo.get(type).active === row.code) {
      input.value = previewCode;
      input.removeAttribute('aria-invalid');
      syncActions();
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
    input.value = previewCode;
    input.removeAttribute('aria-invalid');
    syncActions();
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
    if (input.value !== previewCode && !chooseCode(input.value)) {
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      input.select();
      tell('Проверьте код. Например, ЛП-B5C4D15E8.');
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
   $('usePlot').onclick=()=>{close();choose({plot:plots[i].id});reveal();showRow()};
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
    const browse = () => type === 'plot' ? openPlots() : openSection(type);
    const label = button('Открыть справочник «' + title + '»', browse, 'laneTitle');
    label.id = ids[index];
    label.setAttribute('aria-haspopup', 'dialog');
    label.append(make('span', 'sectionCode', letter), make('span', 'laneName', title));
    label.insertAdjacentHTML('beforeend', icon('expand'));
    head.append(label);
    if (labels[index]) {
      const upload = button(labels[index], () => openSection(type, 'upload'), 'addOwn', type === 'company' ? 'plus' : 'upload');
      if (type === 'face') upload.id = 'upload';
      head.append(upload);
    }
    lane.append(head, list);
    lanes.append(lane);
    if (index === 0) fitRows.observe(list);
    list.addEventListener('keydown', moveWithinList);
    return {list, lane};
  }

  function option(type, row, hero) {
    const el = button(row.code + ' · ' + row.name, () => selectItem(type, row), 'option');
    el.dataset.code = row.code;
    if (type !== 'company') el.append(art(type, row, hero));
    const copy = make('span', 'itemText');
    copy.append(make('span', 'itemName', row.name), make('small', 'itemCode', row.code));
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
    const code = entries.find(row => row.selected)?.code || sectionLetter(type) + '0';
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
    if (rebuild || code !== control.active) {
      control.active = code;
      const buttons = list.querySelectorAll('.option');
      const selected = [...buttons].find(b => b.dataset.code === code);
      for (const b of buttons) {
        b.setAttribute('aria-pressed', String(b === selected));
        b.tabIndex = b === (selected || buttons[0]) ? 0 : -1;
      }
      scrollToSelection(list);
    }
    return code;
  }

  function render() {
    const hero = current();
    const [org, ...codes] = entriesFor(hero).slice(0, 5)
      .map(([type, title, rows], j) => drawLane(type, title, rows, j, hero));
    previewCode = org + '-' + codes.join('');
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
      input.value = previewCode;
      input.removeAttribute('aria-invalid');
      syncActions();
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
    current, pending, choose, reset, rewind, showRow, render, syncActions, abandon,
    restore, hydrate, accept, stop, chooseCode, loadCode, shareCode, openPlots
  };
}
