const themes=['Наша команда','Вахтовый посёлок','За общим столом','Полярное сияние'];
export function holidayTiles(row,choose){
 themes.forEach((label,i)=>{
   const tile=document.createElement('button'),img=new Image();
   img.alt='';img.src='art/newyear'+(i+1)+'.webp';
   tile.title=label;tile.setAttribute('aria-label','Открытка «'+label+'»');tile.append(img);
   tile.onclick=()=>choose(i);row.append(tile);
 });
}
export function openHoliday({dialog,download,icon,warn,png,index,wish}){
 const signal=dialog('Новогодние открытки',`
  <canvas id="holidayCard" width="1536" height="864" aria-label="Предпросмотр новогодней открытки"></canvas>
  <div class="seasonRow" id="holidayRow" role="group" aria-label="Выберите иллюстрацию"></div>
  <label for="seasonWish" class="rowlabel">Ваше пожелание</label>
  <textarea id="seasonWish" rows="2" maxlength="160" placeholder="Напишите поздравление или оставьте поле пустым"></textarea>
  <div class="foot between"><span id="holidaySize"></span><button class="btn primary" id="holidaySave" disabled>${icon('download')}Скачать PNG</button></div>`,true);
 const $=id=>document.getElementById(id);
 const canvas=$('holidayCard'),ctx=canvas.getContext('2d'),input=$('seasonWish'),rows=$('holidayRow'),save=$('holidaySave'),size=$('holidaySize');
 input.value=wish||'';
 let selected=-1,photo,version=0;
 const artwork=new Map();
 // Decode the original pixels separately from the clickable thumbnail.
 function original(i){
  if(!artwork.has(i)){
   const promise=new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);image.onerror=reject;image.src=rows.children[i].firstChild.src;
   });
   artwork.set(i,promise);promise.catch(()=>artwork.delete(i));
  }
  return artwork.get(i);
 }
 function redraw(){
  if(!photo||signal.aborted)return;
  const text=input.value.trim().replace(/\s+/gu,' ');
  ctx.font='650 43px Manrope,Arial,sans-serif';
  const lines=[];let line='';
  for(const word of text.split(' ')){
   if(line&&ctx.measureText(line+' '+word).width>1390){lines.push(line);line=''}
   if(line)line+=' ';
   for(const c of word){
    if(ctx.measureText(line+c).width>1390){lines.push(line);line=''}
    line+=c;
   }
  }
  if(line)lines.push(line);
  canvas.height=864+(lines.length?88+lines.length*59:0);
  ctx.drawImage(photo,0,0,1536,864);
  if(lines.length){
   // The dedication is outside the illustration to keep faces and signs intact.
   ctx.fillStyle='#102745';ctx.fillRect(0,864,1536,canvas.height-864);
   ctx.fillStyle='#f0c684';ctx.fillRect(0,864,1536,5);
   ctx.font='650 43px Manrope,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff9e9';
   lines.forEach((t,i)=>ctx.fillText(t.trim(),768,939+i*59,1400));
  }
  size.textContent=canvas.width+' × '+canvas.height+' пикселей';
  canvas.setAttribute('aria-label',themes[selected]+(text?' · '+text:''));
 }
 async function select(i){
  if(selected===i)return;
  const revision=++version;
  photo?.close?.();selected=i;photo=null;save.disabled=true;$('warning').hidden=true;
  Array.from(rows.children).forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));

  try{
   const [img]=await Promise.all([original(i),document.fonts.ready]);
   if(signal.aborted||revision!==version)return;
   photo=img;redraw();
   if(ctx.getImageData(120,50,1,1).data[3]===0){
    // A cached image in WebKit can signal completion before the first paint.
    const response=await fetch(img.src,{signal});
    const bitmap=await createImageBitmap(await response.blob());
    if(signal.aborted||revision!==version){bitmap.close();return}
    photo=bitmap;redraw();
    if(ctx.getImageData(120,50,1,1).data[3]===0)throw Error();
   }
   save.disabled=false;
  }catch{if(!signal.aborted&&revision===version){selected=-1;photo=null;warn('Не удалось загрузить открытку. Выберите другую иллюстрацию.')}}
 }
 signal.addEventListener('abort',()=>photo?.close?.(),{once:true});
 holidayTiles(rows,select);
 input.oninput=redraw;
 save.onclick=async()=>{
  const number=selected+1;
  save.disabled=true;
  try{const blob=await png(canvas);if(!signal.aborted)download(blob,'Вахта-Новый-год-'+number+'.png')}
  catch(e){if(!signal.aborted)warn(e.message)}
  finally{if(photo)save.disabled=false}
 };
 select(index);
}
