import {icon} from './icons.mjs?v=studio10';
import {animate,border,design,dxf,esc,loadGlyphs,makeMovie,makePDF} from './workshop-art.mjs?v=studio12';

const types=['SVG','MP4','PDF','DXF'];
const shapes={
 tokens:[['circle','Круг',50,50],['tag','Армейский',32,52],['hex','Шестиугольник',45,52],['shield','Щит',46,54],['badge','Квадрат',48,48],['tag','Горизонтальный',60,42]],
 flags:[['rectangle','Классический',900,600],['tail','Ласточкин хвост',1000,600],['rectangle','Квадратный',700,700],['pennant','Вымпел',900,480],['banner','Вертикальный',500,780],['rectangle','Настольный',225,150]]
};
const captions=['ВАХТОВИК','СЕВЕР','ГАЗСТРОЙПРОМ','УРЕНГОЙ','ЯМАЛ','Моя команда',''];
const engraving=['2027','А. Д. Золотухин','Уренгойское НГКМ','За верность делу','Держим слово','Работаем на максимуме',''];
const art=[['summit','Северные вершины'],['rose','Роза ветров'],['drill','Буровая вышка'],['pine','Тайга'],['star','Полярная звезда'],['blank','Без изображения']];
const lines=(list,empty)=>list.map(line=>({name:line||empty,line}));
const initial=kind=>[
 shapes[kind].map(([key,name,w,h])=>({key,name,w,h})),
 art.map(([key,name])=>({key,name})),
 lines(captions,'Без надписи'),
 ...(kind==='tokens'?[lines(engraving,'Без гравировки')]:[])
];
const names=['Форма','Картинка','Надпись','Гравировка'];
const addNames=['Свои размеры','Загрузить картинку','Своя надпись','Своя гравировка'];
const mark=(key)=>({
 ruler:'M2 15 15 2l7 7L9 22zM6 12l2 2m1-5 3 3m0-6 2 2M3 15l3 3',
 up:'m6 15 6-6 6 6',
 play:'M7 4 20 12 7 20Z',pause:'M8 5v14M16 5v14'
})[key];
const sym=k=>mark(k)?'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+mark(k)+'"/></svg>':icon(k);
const btn=(act,k,title,attrs='')=>'<button type="button" data-ws="'+act+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" '+attrs+'>'+sym(k)+'</button>';
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const image=async src=>{const img=new Image();img.src=src;await img.decode();return img};
function file(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);
 a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function thumb(i,v){
 if(i===0){
  const w=82*v.w/Math.max(v.w,v.h),h=w*v.h/v.w;
  const points=border(v.key).map(([x,y])=>[50+(x-50)*w/100,50+(y-50)*h/100].join(',')).join(' ');
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon stroke="#27699a" fill="#a4cbe3" stroke-width="2" points="'+points+'"/></svg>';
 }
 if(i===1){
  if(v.src)return '<img alt="" src="'+v.src+'">';
  if(v.key==='blank')return icon('picture');
  const svg=design(true,[{key:'rectangle',w:100,h:100},v,{line:''}]).svg(false,100,100);
  return '<img alt="" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'">';
 }
 return v.line?esc(Array.from(v.line).slice(0,2).join('')):'—';
}
const code=(i,j)=>'ABCD'[i]+(j+1);
const shapeSize=v=>v.w+' × '+v.h+' мм';
function choice(v,i,j,selected){
 return '<button type="button" class="wsChoice" aria-pressed="'+(selected===j)+'" data-ws="pick" data-i="'+i+'" data-j="'+j+'"><span class="wsThumb">'+thumb(i,v)+'</span><span>'+esc(v.name)+(i===0?'<small>'+shapeSize(v)+'</small>':'')+'</span><span class="wsCode">'+code(i,j)+'</span></button>';
}
function preview(fmt){
 const play=fmt==='MP4'?btn('play','play','Воспроизвести MP4','class="wsPlay"'):'';
 return '<div class="wsPane" data-format="'+fmt+'"><div class="wsImage">'+(play?'<canvas width="560" height="560" role="img" aria-label="Анимация"></canvas>':'<img alt="Предпросмотр '+fmt+'">')+'</div>'+play+
  '<div class="wsSize" hidden></div><div class="wsTools"><b>'+fmt+'</b>'+
  btn('minus','minus','Отдалить '+fmt)+btn('plus','plus','Приблизить '+fmt)+btn('ruler','ruler','Размеры '+fmt,'aria-pressed="false"')+
  btn('download','download',fmt==='DXF'?'Скачать DXF · контуры без растрового фото':'Скачать '+fmt)+'</div></div>';
}

export function mountWorkshop(host,kind){
 if(kind!=='tokens'&&kind!=='flags')throw Error('Unknown product');
 const catalogs=initial(kind),key='vahta.workshop.'+kind+'.1',flag=kind==='flags',custom=[],picked=catalogs.map(()=>0);
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  catalogs.forEach((list,i)=>{
   const v=saved.custom?.[i];
   if(v&&typeof v.name==='string'&&v.name.length<100&&(
    (i===0&&list.some(s=>s.key===v.key)&&[v.w,v.h].every(n=>Number.isFinite(n)&&n>0&&n<=5000))||
    (i===1&&typeof v.src==='string'&&/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v.src))||
    (i>1&&typeof v.line==='string'&&v.line.length<=45)
   )){const safe=i===0?{name:v.name,key:v.key,w:v.w,h:v.h}:i===1?{name:v.name,src:v.src}:{name:v.name,line:v.line};custom[i]=safe;list.push(safe)}
   const j=saved.picked?.[i];if(Number.isInteger(j)&&list[j])picked[i]=j;
  });
 }catch{}
 const abort=new AbortController(),signal=abort.signal,root=document.createElement('div');root.className='wsStudio';
 const $=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
 root.innerHTML='<div class="wsPreviews">'+types.map(preview).join('')+'</div><div class="wsPickLine"></div><div class="wsLists" data-kind="'+kind+'" style="--count:'+catalogs.length+'">'+catalogs.map((_,i)=>
  '<div class="wsLane"><div class="wsHeading"><button type="button" data-ws="expand" data-i="'+i+'"><span class="wsCode">'+'ABCD'[i]+'</span>'+names[i]+'</button>'+
  btn('own',i===1?'upload':'plus',addNames[i],'data-i="'+i+'"')+btn('expand','expand','Раскрыть · '+names[i],'data-i="'+i+'"')+
  '</div><div class="wsWell"><div class="wsScroll"></div><div class="wsThumbBar" aria-hidden="true"><i></i></div></div></div>').join('')+'</div><dialog class="wsDialog" aria-labelledby="wsTitle"></dialog><div class="wsStatus" aria-live="polite" hidden></div>';
 host.replaceChildren(root);
 const modal=$('.wsDialog'),message=$('.wsStatus'),lanes=all('.wsScroll');
 let notice,focus,model,photo,font,revision=0,playing=false,raf,recording;
 function say(text){
  clearTimeout(notice);message.textContent=text;message.hidden=false;
  notice=setTimeout(()=>message.hidden=true,4700);
 }
 const bars=lanes.map(lane=>{
  const track=lane.nextElementSibling,thumb=track.firstElementChild;
  const sync=()=>{
   const h=track.clientHeight,delta=lane.scrollHeight-lane.clientHeight;
   const size=delta<1?h:Math.max(15,h*lane.clientHeight/lane.scrollHeight);
   thumb.style.height=size+'px';
   thumb.style.top=(delta>0?(h-size)*Math.min(1,Math.max(lane.scrollTop/delta,0)):0)+'px';
  };
  let grip;
  const move=e=>{
   if(grip==null)return;
   const range=track.clientHeight-thumb.offsetHeight;
   if(range>0)lane.scrollTop=(lane.scrollHeight-lane.clientHeight)*(e.clientY-track.getBoundingClientRect().top-grip)/range;
  };
  track.onpointerdown=e=>{
   grip=e.target===thumb?e.clientY-thumb.getBoundingClientRect().top:thumb.offsetHeight/2;
   track.setPointerCapture(e.pointerId);lane.style.scrollSnapType='none';e.preventDefault();move(e);
  };
  track.onpointermove=move;track.onlostpointercapture=()=>{grip=null;lane.style.scrollSnapType=''};
  lane.addEventListener('scroll',sync,{passive:true,signal});
  return sync;
 });
 const resize=new ResizeObserver(()=>bars.forEach(sync=>sync()));
 lanes.forEach(l=>resize.observe(l));
 const selected=()=>catalogs.map((v,i)=>v[picked[i]]);
 const panes=all('.wsPane').map(el=>{
  const field=el.querySelector('.wsImage'),item=field.firstElementChild,size=el.querySelector('.wsSize');
  let scale=1,x=0,y=0,drag;
  function zoom(by,reset=false){
   scale=reset?1:Math.max(.5,Math.min(scale+by,3));
   const maxX=field.clientWidth*Math.max(0,scale-1)/2,maxY=field.clientHeight*Math.max(0,scale-1)/2;
   x=Math.min(maxX,Math.max(-maxX,x));y=Math.min(maxY,Math.max(-maxY,y));
   field.classList.toggle('wsPan',scale>1);
   item.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
   el.querySelector('[data-ws=minus]').disabled=scale===.5;
   el.querySelector('[data-ws=plus]').disabled=scale===3;
   size.textContent=shapeSize(selected()[0]);
   size.title='Масштаб '+Math.round(scale*100)+'%';
  }
  field.ondblclick=()=>zoom(0,true);
  field.onpointerdown=e=>{
   if(scale<=1)return;
   field.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y];e.preventDefault();
  };
  field.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];zoom(0)}};
  field.onlostpointercapture=()=>drag=null;
  return {el,item,size,zoom};
 });
 function play(on){
  cancelAnimationFrame(raf);playing=on;
  const control=$('.wsPlay');
  control.innerHTML=sym(on?'pause':'play');control.title=on?'Приостановить':'Воспроизвести MP4';control.setAttribute('aria-label',control.title);
  const ctx=panes[1].item.getContext('2d'),start=performance.now();
  function tick(now){
   if(!photo||signal.aborted)return;
   ctx.save();animate(ctx,(now-start)/4000,560,model,photo);ctx.restore();
   if(playing)raf=requestAnimationFrame(tick);
  }
  if(on)tick(start);
 }
 function updateLists(){
  for(const [i,list] of catalogs.entries()){
   const y=lanes[i].scrollTop;
   lanes[i].innerHTML=list.map((v,j)=>choice(v,i,j,picked[i])).join('');
   lanes[i].scrollTop=y;bars[i]();
  }
  $('.wsPickLine').innerHTML=selected().map((v,i)=>'<button type="button" data-ws="expand" data-i="'+i+'" title="'+esc(v.name)+'">'+'<span>'+esc(v.name)+'</span>'+sym('up')+'</button>').join('');
 }
 async function render(){
  const id=++revision;root.setAttribute('aria-busy','true');
  cancelAnimationFrame(raf);photo=null;
  if(recording)recording.abort();
  const items=selected();model=design(flag,items,font);
  const width=Math.round(1200*model.w/Math.max(model.w,model.h)),height=Math.round(1200*model.h/Math.max(model.w,model.h));
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(model.svg(false,width,height));
  panes[0].item.src=panes[2].item.src=url;
  panes[3].item.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(model.svg(true,width,height));
  panes.forEach(p=>p.zoom(0,true));
  try{
   const img=await image(url);if(signal.aborted||id!==revision)return;
   photo=img;const ctx=panes[1].item.getContext('2d');ctx.save();animate(ctx,0,560,model,img);ctx.restore();
   if(playing)play(true);root.setAttribute('aria-busy','false');
  }catch{if(id===revision){root.setAttribute('aria-busy','false');say('Не удалось показать изображение. Выберите другую картинку.')}}
 }
 function center(i){
  const lane=lanes[i],target=lane.children[picked[i]];
  const top=target.getBoundingClientRect().top-lane.getBoundingClientRect().top;
  if(top<0||top+target.offsetHeight>lane.clientHeight)lane.scrollTop+=top-(lane.clientHeight-target.offsetHeight)/2;
 }
 function choose(i,j,customOption){
  if(customOption){
   if(!custom[i])catalogs[i].push(customOption);
   custom[i]=customOption;j=catalogs[i].length-1;catalogs[i][j]=customOption;
  }
  picked[i]=j;
  try{localStorage.setItem(key,JSON.stringify({picked,custom}))}catch{say('Не удалось запомнить выбор в браузере. Скачайте макет перед выходом.')}
  if(modal.open)modal.close();
  updateLists();center(i);render();
  lanes[i].children[j].focus({preventScroll:true});
 }
 function open(i,add,target){
  if(!modal.open)focus=target;
  const current=selected()[i],title=add?addNames[i]:names[i];
  let body;
  if(!add)body='<div class="wsGallery">'+catalogs[i].map((v,j)=>choice(v,i,j,picked[i])).join('')+'</div>'+
   '<button class="wsNew" data-ws="own" data-i="'+i+'" type="button">'+icon(i===1?'upload':'plus')+addNames[i]+'</button>'+
   (custom[i]?'<button class="wsNew" data-ws="clear" data-i="'+i+'" type="button">'+icon('trash')+'Удалить свой вариант</button>':'');
  else{
   const max=flag?3000:150,min=flag?80:20;
   const fields=[
    '<label>Форма<select name="shape">'+initial(kind)[0].map((v,j)=>'<option value="'+j+'" '+(picked[i]===j||custom[i]===current&&current.key===v.key?'selected':'')+'>'+v.name+'</option>').join('')+'</select></label>'+
     ['Ширина','Высота'].map((name,k)=>'<label>'+name+', мм<input required name="'+(k?'height':'width')+'" type="number" step=".1" min="'+min+'" max="'+max+'" value="'+(k?current.h:current.w)+'"></label>').join(''),
    '<label>PNG, JPEG, WebP · до 12 МБ<input required type="file" name="picture" accept="image/png,image/jpeg,image/webp"></label><small class="wsUploadHint">В DXF сохраняются только векторные контуры. Снимок останется в этом браузере. Чтобы заменить его, загрузите новый файл.</small>',
    '<label>'+title+'<input required name="text" maxlength="36" value="'+esc(current.line||'')+'"></label>',
    '<label>'+title+'<input required name="text" maxlength="32" value="'+esc(current.line||'')+'"></label>'
   ];
   body='<form data-i="'+i+'">'+fields[i]+'<span role="alert"></span><button type="submit">'+icon('check')+'Применить</button></form>';
  }
  modal.innerHTML='<div class="wsWindowBar"><h2 id="wsTitle">'+title+'</h2><button type="button" data-ws="return">'+icon('undo')+'Вернуться</button></div>'+body;
  if(!modal.open)modal.showModal();
  const input=modal.querySelector('input[name=text]');if(input){input.focus();input.select()}
  else modal.querySelector('[aria-pressed=true]')?.focus();
 }
 modal.addEventListener('close',()=>{
  if(focus?.isConnected){focus.focus({preventScroll:true});focus.classList.add('wsFlash');const el=focus;setTimeout(()=>el.classList.remove('wsFlash'),1700)}
  focus=null;
 });
 modal.addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,i=Number(form.dataset.i),v=new FormData(form),warn=form.querySelector('[role=alert]');
  if(i===0){
   const w=Number(v.get('width')),h=Number(v.get('height')),base=initial(kind)[0][v.get('shape')];
   if(Math.max(w/h,h/w)>3){warn.textContent='Соотношение сторон не должно превышать 3 к 1.';return}
   choose(i,null,{key:base.key,name:'Своя форма',w,h});
  }else if(i===1){
   const f=v.get('picture');if(!f||!f.size||f.size>12e6||!['image/jpeg','image/png','image/webp'].includes(f.type)){warn.textContent='Выберите PNG, JPEG или WebP до 12 МБ.';return}
   const src=URL.createObjectURL(f);const submit=form.querySelector('[type=submit]');submit.disabled=true;
   try{
    const img=await image(src),k=Math.min(1,960/Math.max(img.width,img.height));
    if(!form.isConnected||!modal.open)return;
    const c=canvas(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k)));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    choose(i,null,{name:f.name.slice(0,54),src:c.toDataURL('image/webp',.94)});
   }catch{warn.textContent='Изображение не открылось. Выберите другой файл.'}
   finally{URL.revokeObjectURL(src);submit.disabled=false}
  }else{
   const line=v.get('text').replace(/[\x00-\x1f]/g,'').trim();if(!line){warn.textContent='Введите текст.';return}
   choose(i,null,{line,name:line});
  }
 });
 async function download(fmt,b){
  if(!model||!photo){say('Изображение загружается. Повторите скачивание через несколько секунд.');return}
  const shape=model,pic=photo,name=(flag?'flag':'jeton')+'-'+shape.w+'x'+shape.h+'.'+fmt.toLowerCase();
  let progress;
  try{
   let blob;
   if(fmt==='SVG')blob=new Blob([shape.svg()],{type:'image/svg+xml'});
   else if(fmt==='DXF')blob=dxf(shape);
   else if(fmt==='PDF'){
    const page=canvas(pic.width,pic.height),ctx=page.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,pic.width,pic.height);
    ctx.drawImage(pic,0,0);
    blob=await makePDF(page,shape.w,shape.h);
   }else{
    if(recording){recording.abort();return}
    progress=new AbortController();recording=progress;
    b.title='Остановить экспорт';b.innerHTML=icon('stop');
    const label=b.parentNode.querySelector('b');
    blob=await makeMovie((ctx,t,size)=>animate(ctx,t,size,shape,pic),u=>label.textContent=Math.round(u*100)+'%',progress.signal);
   }
   if(!signal.aborted&&!progress?.signal.aborted)file(blob,name);
  }catch{if(!signal.aborted&&!progress?.signal.aborted)say('Не удалось скачать '+fmt+'. Проверьте соединение и повторите попытку.')}
  finally{if(progress){recording=null;b.innerHTML=icon('download');b.title='Скачать MP4';b.parentNode.querySelector('b').textContent='MP4'}}
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-ws]');if(!b)return;
  const action=b.dataset.ws,i=Number(b.dataset.i),pane=panes.find(p=>p.el.contains(b));
  if(action==='pick')choose(i,Number(b.dataset.j));
  if(action==='expand'||action==='own')open(i,action==='own',b);
  if(action==='return')modal.close();
  if(action==='clear'&&custom[i]){
   if(!confirm('Удалить свой вариант из этого браузера?'))return;
   custom[i]=null;catalogs[i].pop();choose(i,catalogs[i][picked[i]]?picked[i]:0);
  }
  if(action==='minus'||action==='plus')pane.zoom(action==='plus'?.25:-.25);
  if(action==='ruler'){
   pane.size.hidden=!pane.size.hidden;b.setAttribute('aria-pressed',String(!pane.size.hidden));
  }
  if(action==='download')download(pane.el.dataset.format,b);
  if(action==='play')play(!playing);
 });
 updateLists();lanes.forEach((_,i)=>center(i));render();
 loadGlyphs().then(data=>{if(data&&!signal.aborted){font=data;if(!recording)render()}});
 return ()=>{abort.abort();recording?.abort();cancelAnimationFrame(raf);clearTimeout(notice);resize.disconnect();if(modal.open)modal.close();root.remove()};
}
