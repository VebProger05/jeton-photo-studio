import {themes} from './collection.mjs?v=studio10';
const width=1536,height=864;
const font='650 43px Manrope,Arial,sans-serif';
const freshCrop=()=>({zoom:100,x:50,y:50});
const accept='image/jpeg,image/png,image/webp';

export function holidayTiles(row,choose){
 themes.forEach((label,i)=>{
  const tile=document.createElement('button'),img=new Image();
  img.alt='';img.src='art/newyear'+(i+1)+'.webp';
  tile.dataset.code='E'+(i+1);tile.title=tile.dataset.code+' · '+label;tile.setAttribute('aria-label','Открытка «'+label+'»');tile.append(img);
  tile.onclick=()=>choose(i);row.append(tile);
 });
}

function decode(src){
 return new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>reject(Error('Не удалось открыть фотографию. Выберите другой файл.'));
  img.src=src;
 });
}
async function uploaded(file,limit){
 if(!accept.split(',').includes(file.type))throw Error('Выберите изображение в формате JPG, PNG или WebP.');
 if(file.size>25*1024*1024)throw Error('Выберите фотографию до 25 МБ.');
 const url=URL.createObjectURL(file);
 try{
  const img=await decode(url);
  const ratio=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));
  const reduced=document.createElement('canvas');
  reduced.width=Math.max(1,Math.round(ratio*img.naturalWidth));
  reduced.height=Math.max(1,Math.round(ratio*img.naturalHeight));
  const c=reduced.getContext('2d');
  c.imageSmoothingQuality='high';
  c.drawImage(img,0,0,reduced.width,reduced.height);
  return reduced;
 }finally{URL.revokeObjectURL(url)}
}
function paintCrop(c,photo,crop,x,y,w,h){
 const scale=Math.max(w/photo.width,h/photo.height)*crop.zoom/100;
 const sw=Math.min(w/scale,photo.width),sh=Math.min(h/scale,photo.height);
 c.drawImage(photo,(photo.width-sw)*crop.x/100,(photo.height-sh)*crop.y/100,sw,sh,x,y,w,h);
}
function linesFor(ctx,text,maxWidth){
 ctx.font=font;
 const lines=[];
 // Keep explicit line breaks in short greetings, reflow long pasted poems so
 // that the picture stays legible in the preview and on the printed card.
 const breaks=text.split(/\r?\n/u);
 for(const paragraph of breaks.length>6?[text]:breaks){
  let line='';
  for(const word of paragraph.trim().split(/\s+/u)){
   if(line&&ctx.measureText(line+' '+word).width>maxWidth){lines.push(line);line=''}
   if(line)line+=' ';
   for(const ch of word){
    if(ctx.measureText(line+ch).width>maxWidth){lines.push(line);line=''}
    line+=ch;
   }
  }
  if(line)lines.push(line);
 }
 return lines;
}
function medallion(c,photo,crop,x,y){
 const disk=r=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2)};
 c.save();
 c.fillStyle='#102745';c.shadowBlur=21;c.shadowColor='#00112799';c.shadowOffsetY=5;
 disk(108);c.fill();c.shadowColor='transparent';
 const rim=c.createLinearGradient(x-75,y-95,x+70,y+110);
 ['#d79442','#ffedc6','#c89152','#ffe8b5','#d79442'].forEach((color,i)=>rim.addColorStop(i/4,color));
 c.strokeStyle=rim;c.lineWidth=6;disk(102);c.stroke();
 disk(96);c.clip();
 c.fillStyle='#f5eee4';c.fillRect(x-96,y-96,192,192);
 paintCrop(c,photo,crop,x-96,y-96,192,192);
 c.restore();
}
function compose(canvas,photo,crop,person,faceCrop,side,text){
 const c=canvas.getContext('2d'),maxWidth=person?1140:1390;
 const lines=linesFor(c,text,maxWidth),banner=lines.length?Math.max(person?268:0,88+lines.length*59):0;
 if(canvas.height!==height+banner)canvas.height=height+banner;
 c.imageSmoothingQuality='high';
 c.clearRect(0,0,width,canvas.height);
 if(crop){
  c.fillStyle='#102745';c.fillRect(0,0,width,height);
  paintCrop(c,photo,crop,0,0,width,height);
 }else c.drawImage(photo,0,0,width,height);
 // Keep the message below the original illustration, clear of faces and existing captions.
 if(banner){
  const grad=c.createLinearGradient(0,height,width,canvas.height);
  grad.addColorStop(0,'#102745');grad.addColorStop(.5,'#173962');grad.addColorStop(1,'#102745');
  c.fillStyle=grad;c.fillRect(0,height,width,banner);
  c.fillStyle='#f0c684';c.fillRect(0,height,width,5);
  c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff9e9';
  const x=width/2+(person?(side==='left'?118:-118):0);
  const y=height+(banner-(lines.length-1)*59)/2+3;
  lines.forEach((t,i)=>c.fillText(t,x,y+i*59,maxWidth));
 }
 if(person)medallion(c,person,faceCrop,side==='left'?158:width-158,banner?height+banner/2:height-150);
}

function cropTools(id,label,icon){
 return `<details class="postCrop" id="${id}" hidden>
  <summary>${icon('crop')}${label}${icon('down')}</summary>
  <div>
   <label>Масштаб<input type="range" data-control="zoom" min="100" max="300" value="100"></label>
   <label>По горизонтали<input type="range" data-control="x" min="0" max="100" value="50"></label>
   <label>По вертикали<input type="range" data-control="y" min="0" max="100" value="50"></label>
   <button class="link">Сбросить кадр</button>
  </div>
 </details>`;
}

// One track per postcard. Preview and export use the same bytes, never an
// external URL. Recorded audio is discarded when its editor is closed.
function asData(blob){
 return new Promise((resolve,reject)=>{
  const r=new FileReader();
  r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);
 });
}
async function postcardFile(image,sound){
 const [picture,music]=await Promise.all([asData(image),asData(sound)]);
 // Both media types are hardcoded/allowlisted. All user text is rasterized,
 // so the offline card has no executable code or external dependencies.
 const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:">
 <title>Привет с вахты</title><style>
 *{box-sizing:border-box}body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100dvh;background:radial-gradient(ellipse at top,#1a5169,#071b34 73%);color:white;font:600 16px/1.4 Arial,sans-serif;padding:14px}
 main{width:min(100%,1080px);min-width:0;text-align:center}img{width:100%;max-height:77vh;max-height:77dvh;display:block;object-fit:contain;border-radius:18px}p{margin:14px 0 9px;color:#ffdf9e}audio{width:min(100%,540px);display:block;margin:auto}
 </style></head><body><main><img src="${picture}" alt="Открытка с вахты"><p>Послушайте поздравление</p>
 <audio controls preload="metadata" src="${music}">Откройте открытку в браузере со звуком.</audio></main></body></html>`;
 return new Blob(['\uFEFF',html],{type:'text/html;charset=utf-8'});
}
const formats={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',webm:'audio/webm'};
function attachVoice({$,signal,warn,changed,stopSlide}){
 const player=$('postAudio'),record=$('postRecord'),file=$('postAudioFile'),load=$('postAddAudio'),reset=$('postReset'),label=$('postAudioLabel');
 let capture,clock,src='',sound=null,pending=false,version=0,valid=false;
 const release=()=>{clearInterval(clock);capture?.stream.getTracks().forEach(t=>t.stop());capture=null};
 function state(wait=false){
  pending=wait;
  record.disabled=wait&&capture?.state!=='recording';
  record.setAttribute('aria-pressed',String(capture?.state==='recording'));
  record.textContent=capture?.state==='recording'?'Остановить':wait?'Подождите…':'Записать голос';
  load.disabled=reset.disabled=wait;player.hidden=wait;
  changed();
 }
 function setTrack(blob=null,title='Готовое поздравление · 6 с'){
  player.pause();if(src)URL.revokeObjectURL(src);
  sound=blob;reset.hidden=!blob;label.textContent=title;valid=false;
  const current=++version;
  player.oncanplay=player.onloadedmetadata=player.onloadeddata=()=>{
   if(current!==version||valid)return;
   valid=true;changed();
  };
  player.onerror=()=>{
   if(current!==version||signal.aborted)return;
   valid=false;changed();
   warn(blob?'Запись не воспроизводится. Выберите другой файл или верните образец.':'Не удалось открыть образец. Загрузите своё аудио.');
  };
  src=blob?URL.createObjectURL(blob):'';
  player.src=src||new URL('art/sample1.mp3',import.meta.url).href;
  state();
 }
 player.onplay=stopSlide;
 reset.onclick=()=>{setTrack();$('warning').hidden=true};
 load.onclick=()=>file.click();
 file.onchange=()=>{
  const pick=file.files[0];file.value='';if(!pick)return;
  const ext=pick.name.split('.').pop().toLowerCase();
  if(!Object.hasOwn(formats,ext)||!pick.size||pick.size>12*1024*1024)return warn('Выберите файл MP3, M4A, WAV, OGG или WebM до 12 МБ.');
  $('warning').hidden=true;setTrack(new Blob([pick],{type:formats[ext]}),pick.name);
 };
 record.hidden=!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder;
 record.onclick=async()=>{
  if(capture?.state==='recording'){capture.stop();state(true);return}
  if(pending)return;
  stopSlide();player.pause();$('warning').hidden=true;state(true);
  let stream;
  const before=label.textContent;
  function failed(){
   release();stream?.getTracks().forEach(t=>t.stop());
   if(signal.aborted)return;
   label.textContent=before;state();warn('Не удалось записать голос. Проверьте доступ к микрофону или загрузите аудиофайл.');
  }
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
   const mimeType=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
   const parts=[],rec=capture=new MediaRecorder(stream,mimeType?{mimeType}:{}),start=performance.now();
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onerror=failed;
   rec.onstop=()=>{
    if(signal.aborted||capture!==rec)return;
    release();
    const type=rec.mimeType.split(';')[0]||parts[0]?.type.split(';')[0];
    const blob=new Blob(parts,{type});
    if(!Object.values(formats).includes(type)||!blob.size||blob.size>12*1024*1024)return failed();
    setTrack(blob,'Запись с микрофона');
   };
   rec.start();state(true);
   const update=()=>{
    const s=Math.floor((performance.now()-start)/1000);
    label.textContent='Идёт запись · '+s+' / 60 с';
    if(s>=60&&rec.state==='recording')rec.stop();
   };
   update();clock=setInterval(update,250);
  }catch{failed()}
 };
 signal.addEventListener('abort',()=>{
  version++;if(capture?.state==='recording')capture.stop();release();
  player.pause();player.removeAttribute('src');player.load();if(src)URL.revokeObjectURL(src);
 },{once:true});
 setTrack();
 return {
  ready:()=>valid&&!pending,
  async soundtrack(){
   if(sound)return sound;
   const response=await fetch(new URL('art/sample1.mp3',import.meta.url),{signal});
   if(!response.ok)throw Error('Нет образца');
   return new Blob([await response.blob()],{type:'audio/mpeg'});
  }
 };
}

// Keep the native file dialog in the originating click, including on iOS.
export function pickOwnCard(options){
 openHoliday({...options,pick:true});
}

export function openHoliday({dialog,download,icon,warn,png,index=0,wish,hero,thumb,pick=false}){
 const signal=dialog('Открытка со звуком',`
 <div class="postEditor">
  <div class="postGallery">
   <canvas id="holidayCard" width="1536" height="864" aria-label="Предпросмотр открытки со звуком" tabindex="0"></canvas>
   <div class="postNav">
    <button id="postPrev" aria-label="Предыдущая открытка">${icon('down')}</button>
    <button id="postNext" aria-label="Следующая открытка">${icon('down')}</button>
    <strong id="postCaption" aria-live="polite"></strong>
    <button id="postPlay" aria-pressed="false" title="Автоматическая смена открыток">
      <svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3v18l15-9z"/></svg><span>Слайд-шоу</span>
    </button>
   </div>
   <div class="seasonRow" id="holidayRow" role="group" aria-label="Выберите иллюстрацию"></div>
   <div class="postBg">
    <button class="pickUpload" id="postBgUpload">${icon('upload')}Загрузить свою открытку</button>
    <button id="postBgHero" ${hero?.background?'':'hidden'}>${icon('picture')}Фон героя</button>
    <button id="postBgClear" hidden>${icon('trash')}Убрать фон</button>
    <input id="postBgFile" type="file" accept="${accept}" hidden>
   </div>
   ${cropTools('postBgCrop','Кадрировать фон',icon)}
  </div>
  <div class="postOptions">
   <div class="postHeading"><label for="seasonWish" class="rowlabel">Ваше пожелание</label><span id="postCount"></span></div>
   <textarea id="seasonWish" rows="3" maxlength="160" placeholder="Напишите поздравление или оставьте поле пустым"></textarea>
   <div class="postHeading"><span class="rowlabel">Портрет на открытке</span></div>
   <div class="postSource" role="group" aria-label="Портрет на открытке">
    <button id="postHero" aria-pressed="false" ${hero&&thumb?'':'hidden'}>${icon('user')}Герой</button>
    <button class="pickUpload" id="postUpload" aria-pressed="false">${icon('upload')}Загрузить своё фото</button>
    <input id="postFaceFile" type="file" accept="${accept}" hidden>
   </div>
   <div class="postSide" role="group" aria-label="Положение портрета" hidden>
    <button id="postLeft" aria-pressed="true">Слева</button>
    <button id="postRight" aria-pressed="false">Справа</button>
    <button id="postClear" aria-label="Убрать портрет" title="Убрать портрет">${icon('trash')}</button>
   </div>
   ${cropTools('postFaceCrop','Кадрировать портрет',icon)}
   <div class="postHeading"><span class="rowlabel">Звук открытки</span><button hidden class="link" id="postReset">Вернуть образец</button></div>
   <div class="postSound">
    <span role="status" id="postAudioLabel"></span>
    <audio id="postAudio" preload="auto" controls aria-label="Послушать поздравление"></audio>
    <div class="postSource">
     <button id="postRecord">Записать голос</button>
     <button id="postAddAudio">${icon('upload')}Аудиофайл</button>
     <input type="file" id="postAudioFile" accept=".mp3,.m4a,.ogg,.wav,.webm" hidden>
    </div>
   </div>
   <span class="postPrivacy">${icon('lock')}Открытка с аудио сохранится в одном HTML-файле. Его можно открыть в браузере без интернета.</span>
   <div class="postExport"><button class="btn primary" id="holidaySave" disabled>${icon('download')}Скачать со звуком</button><button id="postImage" class="link">Иллюстрация PNG</button><span id="holidaySize"></span></div>
  </div>
 </div>`,true);
 const $=id=>document.getElementById(id);
 const modal=$('modal'),canvas=$('holidayCard'),input=$('seasonWish'),rows=$('holidayRow'),save=$('holidaySave'),play=$('postPlay');
 modal.classList.add('postDialog');
 const artwork=new Map();
 let selected=-1,photo,version=0,timer=null,custom,side='left',person,portraitVersion=0,bgVersion=0,loadingBg=false,loadingPerson=false,saving=false;
 let bgCrop=freshCrop(),faceCrop=freshCrop();
 const cardCount=()=>themes.length+(custom?1:0);
 let voice;
 function enabled(){
  $('postImage').disabled=!photo||loadingBg||loadingPerson||saving;
  save.disabled=$('postImage').disabled||!voice?.ready();
 }
 voice=attachVoice({$,signal,warn,changed:enabled,stopSlide:()=>autoplay()});
 function render(){
  const customActive=selected===themes.length;
  $('postBgCrop').hidden=!customActive;
  $('postBgClear').hidden=!custom;
  $('postCount').textContent=input.value.length+'/160';
  $('postFaceCrop').hidden=!person;
  $('postLeft').parentElement.hidden=!person;
  if(!photo||signal.aborted)return;
  const text=input.value.trim();
  compose(canvas,photo,customActive?bgCrop:null,person,faceCrop,side,text);
  $('holidaySize').textContent=canvas.width+' × '+canvas.height+' пикселей';
  canvas.setAttribute('aria-label',`${themes[selected]||'Своя открытка'}${person?' · с портретом':''}${text?' · '+text:''}`);
 }
 function autoplay(on=false){
  clearInterval(timer);timer=null;
  play.setAttribute('aria-pressed',String(on));
  play.lastElementChild.textContent=on?'Пауза':'Слайд-шоу';
  play.querySelector('path').setAttribute('d',on?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z');
  if(on)timer=setInterval(()=>{if(!document.hidden&&photo)step(1,true)},4000);
 }
 async function select(i,auto=false){
  if(!auto)autoplay();
  if(selected===i&&photo)return;
  const revision=++version;
  selected=i;photo=null;enabled();$('warning').hidden=true;
  rows.querySelectorAll('button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  $('postCaption').textContent=(i===themes.length?'E6':'E'+(i+1))+' · '+(themes[i]||'Своя открытка');
  canvas.setAttribute('aria-busy','true');
  try{
   if(i<themes.length&&!artwork.has(i))artwork.set(i,decode(rows.children[i].firstChild.src));
   const [img]=await Promise.all([i===themes.length?custom:artwork.get(i),document.fonts.ready]);
   if(signal.aborted||revision!==version)return;
   photo=img;render();
   if(i<themes.length&&!canvas.getContext('2d').getImageData(120,50,1,1).data[3]){
    // WebKit can signal successful loading of a cached picture before the first paint.
    const response=await fetch(rows.children[i].firstChild.src,{signal});
    const bitmap=await createImageBitmap(await response.blob());
    if(signal.aborted||revision!==version){bitmap.close();return}
    artwork.set(i,bitmap);photo=bitmap;render();
    if(!canvas.getContext('2d').getImageData(120,50,1,1).data[3])throw Error();
   }
  }catch{
   if(signal.aborted||revision!==version)return;
   autoplay();artwork.delete(i);photo=null;warn('Не удалось загрузить открытку. Выберите другую иллюстрацию.');
  }finally{
   if(!signal.aborted&&revision===version){canvas.removeAttribute('aria-busy');enabled()}
  }
 }
 function step(delta,auto=false){
  const n=cardCount();
  select((selected+delta+n)%n,auto);
 }
 holidayTiles(rows,select);
 $('postPrev').onclick=()=>step(-1);
 $('postNext').onclick=()=>step(1);
 play.onclick=()=>autoplay(timer===null);
 modal.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select,audio')||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
  }
 },{signal});
 let swipe;
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  swipe=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointercancel=()=>{swipe=null};
 canvas.onpointerup=e=>{
  if(!swipe||!e.isPrimary)return;
  const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>1.35*Math.abs(dy))step(dx>0?-1:1);
 };
 function setCrop(id,crop){
  const block=$(id);
  for(const field of block.querySelectorAll('input')){
   const key=field.dataset.control;
   field.value=crop[key];
   field.oninput=()=>{autoplay();crop[key]=+field.value;render()};
  }
  block.querySelector('button').onclick=()=>{setCrop(id,Object.assign(crop,freshCrop()));render()};
 }
 async function background(file){
  autoplay();const revision=++bgVersion;
  loadingBg=true;enabled();$('warning').hidden=true;
  try{
   const image=file?await uploaded(file,2560):await decode(hero.background);
   if(signal.aborted||revision!==bgVersion)return;
   custom=image;bgCrop=freshCrop();setCrop('postBgCrop',bgCrop);
   const existing=rows.children[themes.length],button=existing||document.createElement('button');
   button.dataset.code='E6';button.setAttribute('aria-label','Своя открытка');
   button.replaceChildren(image);
   button.onclick=()=>select(themes.length);
   if(!existing){
    rows.append(button);
    // Empty frames are decorative. Only actual cards are selectable.
    for(let i=1;i<4;i++){
     const blank=document.createElement('span');
     blank.setAttribute('aria-hidden','true');blank.className='postBlank';
     rows.append(blank);
    }
   }
   selected=-1;select(themes.length);
  }catch(e){if(!signal.aborted&&revision===bgVersion)warn(e.message)}
  finally{if(revision===bgVersion){loadingBg=false;enabled()}}
 }
 $('postBgHero').onclick=()=>background();
 $('postBgClear').onclick=()=>{
  ++bgVersion;loadingBg=false;custom=null;
  while(rows.children.length>themes.length)rows.lastElementChild.remove();
  const i=selected===themes.length?0:selected;
  selected=-1;select(i);
 };
 function setPortrait(image,source){
  person=image;faceCrop=freshCrop();setCrop('postFaceCrop',faceCrop);
  $('postHero').setAttribute('aria-pressed',String(source==='hero'));
  $('postUpload').setAttribute('aria-pressed',String(source==='file'));
  render();
 }
 async function portrait(file){
  autoplay();const revision=++portraitVersion;
  loadingPerson=true;enabled();$('warning').hidden=true;
  try{
   const picture=file?await uploaded(file,1024):await decode(await thumb(hero));
   if(!signal.aborted&&revision===portraitVersion)setPortrait(picture,file?'file':'hero');
  }catch(e){if(!signal.aborted&&revision===portraitVersion)warn(file?e.message:'Не удалось добавить героя. Попробуйте ещё раз.')}
  finally{if(revision===portraitVersion){loadingPerson=false;enabled()}}
 }
 $('postHero').onclick=()=>portrait();
 $('postClear').onclick=()=>{
  ++portraitVersion;loadingPerson=false;setPortrait(null);enabled();
 };
 for(const [id,direction] of [['postLeft','left'],['postRight','right']]){
  $(id).onclick=()=>{
   autoplay();side=direction;
   $('postLeft').setAttribute('aria-pressed',String(side==='left'));
   $('postRight').setAttribute('aria-pressed',String(side==='right'));
   render();
  };
 }
 for(const [button,id,callback] of [['postUpload','postFaceFile',portrait],['postBgUpload','postBgFile',background]]){
  $(button).onclick=()=>{autoplay();$(id).click()};
  $(id).onchange=()=>{
   const file=$(id).files[0];$(id).value='';
   if(file)callback(file);
  };
 }
 input.value=(wish||'').slice(0,160);
 input.onfocus=()=>autoplay();
 input.oninput=()=>{autoplay();render()};
 async function saveCard(withAudio){
  autoplay();saving=true;enabled();
  const number=selected+1;
  try{
   const picture=withAudio?new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error()),"image/jpeg",.95)):png(canvas);
   const [image,sound]=await Promise.all([picture,withAudio?voice.soundtrack():null]);
   const blob=withAudio?await postcardFile(image,sound):image;
   if(!signal.aborted)download(blob,'Вахтовик-открытка-'+number+(withAudio?'.html':'.png'));
  }catch{if(!signal.aborted)warn('Не удалось сохранить открытку. Попробуйте другую запись или иллюстрацию.')}
  finally{saving=false;enabled()}
 }
 save.onclick=()=>saveCard(true);
 $('postImage').onclick=()=>saveCard(false);
 signal.addEventListener('abort',()=>{
  clearInterval(timer);modal.classList.remove('postDialog');
  artwork.forEach(image=>image.close?.());artwork.clear();
 },{once:true});
 select(Number.isInteger(index)&&index>=0&&index<themes.length?index:0);
 if(pick)$('postBgFile').click();
}
