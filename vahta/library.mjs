// Keep the index separate so opening a long list never reads every video.
const categories={all:'Все',movie:'Фильмы',audio:'Музыка',book:'Книги',image:'Фото'};
const formats={
 mp4:['movie','video/mp4'],webm:['movie','video/webm'],mov:['movie','video/quicktime'],m4v:['movie','video/mp4'],
 mp3:['audio','audio/mpeg'],m4a:['audio','audio/mp4'],ogg:['audio','audio/ogg'],wav:['audio','audio/wav'],flac:['audio','audio/flac'],opus:['audio','audio/ogg'],
 pdf:['book','application/pdf'],txt:['book','text/plain'],epub:['book','application/epub+zip'],fb2:['book','application/octet-stream'],
 jpg:['image','image/jpeg'],jpeg:['image','image/jpeg'],png:['image','image/png'],webp:['image','image/webp']
};
const extOf=f=>f.name.includes('.')?f.name.split('.').pop().toLowerCase():'';
const pretty=n=>n>=1048576?(n/1048576).toLocaleString('ru',{maximumFractionDigits:1})+' МБ':Math.ceil(n/1024)+' КБ';
const kindIcon={book:'file',movie:'movie',image:'picture',audio:'audio'};
const music='<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 17V5l12-3v13M9 9l12-3"/><ellipse cx="5.5" cy="18" rx="3.5" ry="3"/><ellipse cx="17.5" cy="16" rx="3.5" ry="3"/></svg>';

function connect(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('vahta-media-library',1);
  req.onupgradeneeded=()=>{
   req.result.createObjectStore('info',{keyPath:'id'});
   req.result.createObjectStore('media');
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error('blocked'));
 });
}
function access(db,write,act){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['info','media'],write?'readwrite':'readonly');
  tx.onabort=()=>reject(tx.error);
  try{
   const request=act(tx.objectStore('info'),tx.objectStore('media'));
   tx.oncomplete=()=>resolve(request?.result);
  }catch(e){tx.abort();reject(e)}
 });
}
export function openLibrary({section='all',dialog,modal,icon,download,shelf,resume,usePhoto}){
 const initialGroup=Object.hasOwn(categories,section)?section:'all';
 const signal=dialog(initialGroup==='all'?'Моя библиотека':categories[initialGroup],`
  <section id="vaLib">
   <div class="lbActions">
    <button class="btn" id="lbHeroes">${icon('users')}Мои герои</button>
    <button class="btn" id="lbResume">${icon('file')}Мои резюме</button>
    <button class="btn primary" id="lbAdd" disabled>${icon('upload')}Добавить файлы</button>
    <input id="lbFiles" type="file" multiple hidden accept="${Object.keys(formats).map(k=>'.'+k).join(',')}">
   </div>
   <div class="lbSearch">
    <div class="lbFilter" role="group" aria-label="Разделы библиотеки">${Object.entries(categories).map(([k,title])=>`<button data-filter="${k}" aria-pressed="${k===initialGroup}">${title}</button>`).join('')}</div>
    <input id="lbFind" type="search" placeholder="Поиск по названию" aria-label="Поиск по названию">
   </div>
   <div class="lbInfo">${icon('lock')}<span>Файлы хранятся в этом браузере. Сохраните копии перед очисткой данных сайта.</span></div>
   <div id="lbStatus" role="status" hidden></div>
   <div class="lbWorkspace">
    <div id="lbList" role="group" aria-label="Мои файлы"></div>
    <div id="lbPlayer"></div>
   </div>
   <small id="lbSpace"></small>
  </section>`,true);
 const root=document.getElementById('vaLib'),$=s=>root.querySelector(s),player=$('#lbPlayer'),list=$('#lbList'),search=$('#lbFind'),add=$('#lbAdd'),input=$('#lbFiles');
 modal.classList.add('libraryOpen');
 let db,rows=[],group=initialGroup,selected='',request=0,clip='',writing=false;
 $('#lbHeroes').onclick=()=>shelf();
 $('#lbResume').onclick=()=>resume();
 function status(text='',error=false){
  const node=$('#lbStatus');
  node.textContent=text;node.classList.toggle('lbError',error);node.hidden=!text;
 }
 function clear(){
  request++;
  player.querySelector('video,audio')?.pause();
  player.replaceChildren();if(clip)URL.revokeObjectURL(clip);clip='';
 }
 signal.addEventListener('abort',()=>{clear();db?.close();modal.classList.remove('libraryOpen')},{once:true});
 function lock(active){
  writing=active;add.disabled=active;
  const btn=$('#lbTrash');if(btn)btn.disabled=active;
 }
 function mark(){
  for(const el of list.children)el.setAttribute('aria-pressed',String(el.dataset.id===selected));
 }
 async function preview(item){
  clear();selected=item.id;mark();
  const current=request;
  player.innerHTML='<div class="lbMeta"><strong></strong><small></small></div><div class="lbShow">Загружаем…</div>';
  $('.lbMeta strong').textContent=item.name;
  $('.lbMeta small').textContent=item.ext.toUpperCase()+' · '+pretty(item.size)+' · '+new Date(item.date).toLocaleDateString('ru');
  const area=$('.lbShow');
  try{
   const raw=await access(db,false,(_,files)=>files.get(item.id));
   if(signal.aborted||request!==current)return;
   if(!raw)throw Error('missing');
   area.replaceChildren();
   const {kind,ext}=item;
   if(kind==='book'&&ext==='txt'){
    const snippet=await raw.slice(0,250000).text();
    if(signal.aborted||request!==current)return;
    area.classList.add('lbReader');area.tabIndex=0;
    area.textContent=snippet+(item.size>250000?'\n\nПродолжение в скачанном файле.':'');
   }else if(kind==='book'){
    area.innerHTML=`<div class="lbCover">${icon('file')}<strong>${ext.toUpperCase()}</strong></div><p>Скачайте книгу и откройте её в приложении для чтения.</p>`;
   }else{
    const el=document.createElement(kind==='movie'?'video':kind==='audio'?'audio':'img');
    if(kind==='image')el.alt=item.name;
    else{
     el.controls=true;el.preload='metadata';el.playsInline=true;
     if(kind==='audio')area.innerHTML='<div class="lbCover lbSong">'+music+'</div>';
    }
    el.onerror=()=>{area.textContent='Этот формат не удалось открыть. Скачайте файл для просмотра на устройстве.'};
    clip=URL.createObjectURL(raw);el.src=clip;area.append(el);
   }
   const foot=document.createElement('div');
   foot.className='lbFoot';
   foot.innerHTML=`<button class="btn" id="lbGet">${icon('download')}Скачать</button><button class="btn" id="lbTrash">${icon('trash')}Удалить</button>`;
   if(kind==='image'&&usePhoto){
     const file=new File([raw],item.name,{type:formats[item.ext][1]});
     const actions=document.createElement('div');
     actions.className='lbFoot';
     actions.innerHTML='<button class="btn" id="lbToFace">'+icon('user')+'Для лица</button><button class="btn" id="lbToPlace">'+icon('picture')+'На фон</button>';
     actions.firstElementChild.onclick=()=>usePhoto(file,'face');
     actions.lastElementChild.onclick=()=>usePhoto(file,'background');
     player.append(actions);
   }
   player.append(foot);
   $('#lbGet').onclick=()=>download(raw,item.name);
   $('#lbTrash').disabled=writing;
   $('#lbTrash').onclick=()=>{
    foot.innerHTML='<strong>Удалить файл?</strong><button class="btn" id="lbUndo">Отмена</button><button class="btn" id="lbYes">Удалить</button>';
    $('#lbUndo').focus();
    $('#lbUndo').onclick=()=>preview(item);
    $('#lbYes').onclick=async()=>{
     if(writing)return;
     lock(true);
     try{
      await access(db,true,(info,media)=>{info.delete(item.id);media.delete(item.id)});
      if(signal.aborted)return;
      rows=rows.filter(r=>r.id!==item.id);render();status('Файл удалён.');
     }catch{status('Не удалось удалить файл.',true)}
     finally{lock(false)}
    };
   };
  }catch{if(current===request)area.textContent='Не удалось прочитать файл. Откройте библиотеку ещё раз.'}
 }
 function render(){
  const q=search.value.trim().toLowerCase(),filtered=rows.filter(r=>(group==='all'||r.kind===group)&&r.name.toLowerCase().includes(q));
  $('#lbSpace').textContent=rows.length?'Всего файлов — '+rows.length+' · '+pretty(rows.reduce((n,v)=>n+v.size,0)):'';
  list.replaceChildren();$('.lbWorkspace').classList.toggle('lbEmpty',!filtered.length);
  if(!filtered.length){
   clear();selected='';
   player.innerHTML=`<div class="lbBlank">${icon('folder')}<strong>${q?'Ничего не найдено':group==='all'?'Здесь пока нет файлов':'В этом разделе пока пусто'}</strong><p>${q?'Попробуйте другое название или выберите «Все».':'Добавьте фильм, любимую песню, книгу или фото.'}</p>${!q?'<small>MP4, WebM, MOV · MP3, WAV, M4A, OGG, FLAC, OPUS<br>PDF, TXT, EPUB, FB2 · JPG, PNG, WebP</small>':''}</div>`;
   return;
  }
  for(const item of filtered){
   const b=document.createElement('button');
   b.dataset.id=item.id;
   b.innerHTML=`${item.kind==='audio'?music:icon(kindIcon[item.kind])}<span><strong></strong><small>${item.ext.toUpperCase()} · ${pretty(item.size)}</small></span>`;
   b.querySelector('strong').textContent=item.name;b.title=item.name;
   b.onclick=()=>{if(selected!==item.id)preview(item)};
   list.append(b);
  }
  if(!filtered.some(v=>v.id===selected))preview(filtered[0]);else mark();
 }
 function choose(k){
  group=k;
  root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(k===b.dataset.filter)));
  render();list.scrollTop=0;
 }
 $('.lbFilter').onclick=e=>{const v=e.target.closest('[data-filter]');if(v)choose(v.dataset.filter)};
 search.oninput=render;
 add.onclick=()=>input.click();
 input.onchange=async()=>{
  const picked=Array.from(input.files);input.value='';
  if(!picked.length||writing)return;
  const files=picked.filter(f=>f.size&&Object.hasOwn(formats,extOf(f)));
  if(!files.length){status('Выберите видео, аудио, фото или книгу в формате PDF, TXT, EPUB или FB2.',true);return}
  const batch=files.map((f,i)=>{
   const ext=extOf(f),[kind,mime]=formats[ext];
   return {info:{id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),name:f.name,kind,ext,date:Date.now()-i,size:f.size},blob:f.slice(0,f.size,mime)};
  });
  lock(true);status('Сохраняем файлы в браузере…');
  try{
   await access(db,true,(info,media)=>{for(const rec of batch){info.add(rec.info);media.add(rec.blob,rec.info.id)}});
   if(signal.aborted)return;
   rows.unshift(...batch.map(rec=>rec.info));selected='';search.value='';choose(batch.every(r=>r.info.kind===group)?group:'all');
   const skipped=picked.length-files.length;
   status('Добавлено файлов — '+files.length+'.'+(skipped?' Пропущено пустых или неподдерживаемых файлов — '+skipped+'.':''),!!skipped);
  }catch{status('Браузер не смог сохранить файлы. Проверьте свободное место или выберите файл поменьше.',true)}
  finally{lock(false)}
 };
 connect().then(async connection=>{
  db=connection;
  if(signal.aborted){db.close();return}
  db.onversionchange=()=>db.close();
  rows=await access(db,false,info=>info.getAll());
  if(signal.aborted)return;
  rows.sort((a,b)=>b.date-a.date);render();lock(false);
 }).catch(()=>{if(!signal.aborted)status('Хранилище браузера недоступно. Разрешите сайту сохранять данные и попробуйте снова.',true)});
}
