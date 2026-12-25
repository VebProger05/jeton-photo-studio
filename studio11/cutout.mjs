// Photo layers are only used in the illustration. Keep the file and its mask on the device.
const edge=1450, maxLength=5_000_000;
function surface(w,h){
 const c=document.createElement('canvas');
 c.width=w;c.height=h;return c;
}
function bounds(bytes,w,h){
 let left=w,top=h,right=-1,bottom=-1;
 for(let y=0;y<h;y++)for(let x=0,k=y*w*4+3;x<w;x++,k+=4){
   if(!bytes[k])continue;
   if(x<left)left=x;if(x>right)right=x;
   if(y<top)top=y;if(y>bottom)bottom=y;
 }
 return right<0?null:[left,top,right+1-left,bottom+1-top];
}
// Erase only pixels connected to a sampled piece of the backdrop, not an
// identically coloured detail inside the subject. Extra clicks add regions.
function erase(data,w,h,seeds,tolerance){
 const stack=new Uint32Array(w*h),margin=tolerance*tolerance*3;
 for(const [sx,sy] of seeds){
   const n=sy*w+sx,offset=4*n;
   if(!data[offset+3])continue;
   const r=data[offset],g=data[offset+1],b=data[offset+2];
   let end=0;
   const visit=i=>{
     const j=4*i;
     if(!data[j+3])return;
     const dr=data[j]-r,dg=data[j+1]-g,db=data[j+2]-b;
     if(dr*dr+dg*dg+db*db>margin)return;
     data[j+3]=0;stack[end++]=i;
   };
   visit(n);
   for(let pos=0;pos<end;pos++){
     const i=stack[pos],x=i%w;
     if(x)visit(i-1);if(x<w-1)visit(i+1);
     if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w);
   }
 }
}
function prepare(layer,rect){
 const [x,y,w,h]=rect;
 let scale=1;
 for(;;){
   const out=surface(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
   const ctx=out.getContext('2d');
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(layer,x,y,w,h,0,0,out.width,out.height);
   const uri=out.toDataURL('image/png');
   if(!uri.startsWith('data:image/png;base64,'))throw Error('Не удалось подготовить фото.');
   if(uri.length<=maxLength)return uri;
   scale*=.94*Math.sqrt(maxLength/uri.length);
 }
}
export function openCutout({dialog,icon,warn,back,apply}){
 const signal=dialog('Своя модель',`
 <section class="cutTool">
   <input type="file" hidden id="cutFile" accept="image/jpeg,image/png,image/webp">
   <button class="cutDrop" id="cutDrop">
     <span>${icon('upload')}</span><b>Выбрать фото в полный рост</b>
     <small>PNG, JPG или WebP до 25 МБ</small>
     <small>Можно перетащить файл сюда</small>
   </button>
   <div class="cutBody" id="cutBody" hidden>
     <div class="cutScene">
       <div class="cutImage" id="cutImage">
         <canvas id="cutResult" aria-label="Предпросмотр фигуры"></canvas>
         <canvas id="cutEdit" tabindex="0" aria-label="Отметьте фон или контур на фото. Стрелки перемещают указатель, пробел ставит точку."></canvas>
       </div>
     </div>
     <div class="cutOptions">
       <div class="cutModes" role="group" aria-label="Способ обработки">
         <button data-cut="original" aria-pressed="true">${icon('picture')}Как есть</button>
         <button data-cut="color" aria-pressed="false">${icon('spark')}Убрать фон</button>
         <button data-cut="path" aria-pressed="false">${icon('crop')}Обвести</button>
       </div>
       <p class="hint" id="cutTip"></p>
       <div id="cutRange" hidden>
         <label for="cutTolerance">Допуск цвета <output id="cutTol" for="cutTolerance"></output></label>
         <input type="range" id="cutTolerance" min="3" max="100" value="32">
       </div>
       <div class="cutEditBar" id="cutBar" hidden>
         <button id="cutCompare" aria-pressed="false">${icon('picture')}<span>Вид</span></button>
         <button id="cutUndo">${icon('undo')}Отменить</button>
         <button id="cutReset">${icon('reset')}Очистить</button>
       </div>
       <div class="cutMeta">
        <output id="cutCount" aria-live="polite"></output>
        <button id="cutOther" class="link">${icon('camera')}Другое фото</button>
       </div>
     </div>
   </div>
   <p id="cutStatus" class="hint" role="status" hidden></p>
   <p class="hint cutHint">Фото появится в иллюстрации. В 3D останется модель, выбранная в каталоге. Снимок обрабатывается в этом браузере.</p>
   <div class="foot between">
    <button id="cutBack" class="btn">К моделям</button>
    <button id="cutApply" class="btn primary" disabled>${icon('check')}Применить</button>
   </div>
 </section>`,true);
 const $=key=>document.getElementById('cut'+key), tool=$('Drop').parentNode;
 const out=$('Result'),edit=$('Edit'),layer=out.getContext('2d',{willReadFrequently:true}),guide=edit.getContext('2d');
 let src,rgba,w=0,h=0,mode='original',box=null,seeds=[],strokes=[],pointer=null,cursor=null,busy=false,compare=false,scheduled=0;
 const tabs=tool.querySelectorAll('[data-cut]');
 const steps=()=>mode==='color'?seeds:strokes;
 const tips={
  original:'Для PNG с прозрачным фоном всё готово. Если фон остался, уберите его по цвету или обведите силуэт.',
  color:'Нажмите на однотонный фон в одном или нескольких местах. Если видна кайма, увеличьте допуск.',
  path:'Обведите фигуру пальцем или расставьте точки по краю. Контур замкнётся сам. Нажмите «Смотреть», чтобы проверить силуэт.'
 };
 function compareTo(flag){
   compare=flag;
   $('Compare').setAttribute('aria-pressed',String(flag));
   $('Compare').querySelector('span').textContent=flag?'Править':'Смотреть';
   edit.classList.toggle('passive',flag||mode==='original');
   edit.tabIndex=flag||mode==='original'?-1:0;
 }
 function guides(){
   guide.clearRect(0,0,w,h);
   if(compare)return;
   if(mode==='original')return;
   const scale=w/Math.max(1,edit.getBoundingClientRect().width);
   guide.lineJoin='round';guide.lineCap='round';
   const mark=(x,y,size)=>{
     guide.beginPath();guide.arc(x,y,size*scale,0,2*Math.PI);
     guide.strokeStyle='#142949';guide.lineWidth=3.5*scale;guide.stroke();
     guide.fillStyle='#ff722c';guide.fill();guide.lineWidth=1.6*scale;guide.strokeStyle='#fff';guide.stroke();
   };
   if(mode==='path'){
     const pts=strokes.flat();
     if(pts.length>=3){
       guide.globalAlpha=.24;guide.drawImage(src,0,0);guide.globalAlpha=1;
     }
     guide.beginPath();for(const [x,y] of pts)guide.lineTo(x,y);
     guide.strokeStyle='#132a48';guide.lineWidth=3.6*scale;guide.stroke();
     guide.strokeStyle='#ff7025';guide.lineWidth=1.8*scale;guide.stroke();
     if(pts.length>=3){
       guide.beginPath();guide.moveTo(...pts[0]);guide.lineTo(...pts.at(-1));
       guide.setLineDash([4*scale,4*scale]);guide.stroke();guide.setLineDash([]);
     }
     for(const stroke of strokes)mark(...stroke[0],3);
     if(pts.length)mark(...pts.at(-1),4);
   }else for(const p of seeds)mark(...p,3);
   if(cursor)mark(...cursor,6);
 }
 function repaint(){
   if(!src||signal.aborted)return;
   layer.clearRect(0,0,w,h);
   let data;
   if(mode==='color'&&seeds.length){
     data=new ImageData(new Uint8ClampedArray(rgba.data),w,h);
     erase(data.data,w,h,seeds,Number($('Tolerance').value));
     layer.putImageData(data,0,0);
   }else{
     const pts=mode==='path'?strokes.flat():[];
     layer.save();
     if(pts.length>=3){
       layer.beginPath();for(const p of pts)layer.lineTo(...p);layer.closePath();layer.clip();
     }
     layer.drawImage(src,0,0);layer.restore();
     data=pts.length>=3?layer.getImageData(0,0,w,h):rgba;
   }
   box=bounds(data.data,w,h);
   guides();
   $('Tol').textContent=$('Tolerance').value;
   $('Undo').disabled=$('Reset').disabled=!steps().length;
   const incomplete=mode==='path'&&strokes.flat().length<3||mode==='color'&&!seeds.length;
   $('Count').textContent=!box?'Область пуста. Отмените последний шаг.':incomplete?(mode==='path'?'Нужно не меньше трёх точек':'Выберите фон на фото'):'Выделено '+box[2]+' × '+box[3]+' пикс.';
   $('Apply').disabled=busy||!box||incomplete;
 }
 function show(next){
   mode=next;cursor=pointer=null;
   for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset.cut===mode));
   $('Range').hidden=mode!=='color';$('Bar').hidden=mode==='original';$('Compare').hidden=mode==='original';
   $('Tip').textContent=tips[mode];compareTo(false);repaint();
 }
 function size(){
   if(!src||signal.aborted)return;
   const wrap=$('Image').parentNode,k=Math.min((wrap.clientWidth-16)/w,(wrap.clientHeight-16)/h);
   $('Image').style.width=w*k+'px';$('Image').style.height=h*k+'px';
   guides();
 }
 const resize=new ResizeObserver(size);resize.observe($('Image').parentNode);
 signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(scheduled);src=null;rgba=null},{once:true});
 function status(text='',bad=false){
   $('Status').hidden=!text;$('Status').textContent=text;$('Status').classList.toggle('bad',bad);
 }
 async function load(file){
   if(!file||busy||signal.aborted)return;
   busy=true;status('Открываем фото…');$('Apply').disabled=true;
   let bitmap;
   try{
     if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>25*1024*1024)throw Error('Подойдёт JPG, PNG или WebP до 25 МБ.');
     bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
     if(signal.aborted)return;
     if(bitmap.width*bitmap.height>6e7)throw Error('Выберите фотографию до 60 мегапикселей.');
     const k=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));
     const image=surface(Math.max(1,Math.round(bitmap.width*k)),Math.max(1,Math.round(bitmap.height*k)));
     const c=image.getContext('2d',{willReadFrequently:true});
     c.imageSmoothingQuality='high';c.drawImage(bitmap,0,0,image.width,image.height);
     const pixels=c.getImageData(0,0,image.width,image.height);
     if(!bounds(pixels.data,image.width,image.height))throw Error('В этом файле все пиксели прозрачны. Выберите другое фото.');
     src=image;rgba=pixels;
     w=out.width=edit.width=image.width;h=out.height=edit.height=image.height;
     seeds=[];strokes=[];$('Tolerance').value=32;
     $('Drop').hidden=true;$('Body').hidden=false;
     size();show('original');status();
   }catch(e){
     if(!signal.aborted)status(e.name==='Error'?e.message:'Не удалось прочитать фото. Выберите другой файл.',true);
   }finally{
     bitmap?.close();busy=false;repaint();
   }
 }
 function at(e){
   const r=edit.getBoundingClientRect();
   return [Math.max(0,Math.min(w-1,Math.floor((e.clientX-r.left)*w/r.width))),Math.max(0,Math.min(h-1,Math.floor((e.clientY-r.top)*h/r.height)))];
 }
 function add(point){
   if(compare)compareTo(false);
   if(mode==='color'){
     const [x,y]=point;
     if(!rgba.data[(y*w+x)*4+3])return;
     seeds.push(point);
   }else strokes.push([point]);
   repaint();
 }
 edit.onpointerdown=e=>{
   if(mode==='original'||compare||pointer!==null||e.button!==0)return;
   e.preventDefault();cursor=null;pointer=e.pointerId;edit.setPointerCapture(pointer);add(at(e));
 };
 edit.onpointermove=e=>{
   if(pointer===null||pointer!==e.pointerId||mode!=='path'||!strokes.length)return;
   const p=at(e),stroke=strokes.at(-1),[x,y]=stroke.at(-1);
   if(Math.hypot(p[0]-x,p[1]-y)<4*w/edit.clientWidth)return;
   stroke.push(p);guides();
 };
 edit.onlostpointercapture=edit.onpointerup=edit.onpointercancel=e=>{
   if(pointer===e.pointerId){pointer=null;repaint()}
 };
 edit.onkeydown=e=>{
   if(mode==='original'||compare)return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
     e.preventDefault();$('Undo').click();return;
   }
   const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!direction&&e.key!==' '&&e.key!=='Enter')return;
   e.preventDefault();cursor??=[w>>1,h>>1];
   if(!direction)return add([...cursor]);
   const delta=e.shiftKey?1:Math.max(1,Math.round(Math.max(w,h)/50));
   cursor=cursor.map((v,i)=>Math.max(0,Math.min((i?h:w)-1,v+direction[i]*delta)));guides();
 };
 edit.onblur=()=>{if(cursor){cursor=null;guides()}};
 $('Drop').onclick=$('Other').onclick=()=>$('File').click();
 $('File').onchange=e=>{const f=e.target.files[0];e.target.value='';load(f)};
 tool.ondragover=e=>{e.preventDefault();tool.classList.add('over')};
 tool.ondragleave=()=>tool.classList.remove('over');
 tool.ondrop=e=>{e.preventDefault();tool.classList.remove('over');load(e.dataTransfer.files[0])};
 for(const t of tabs)t.onclick=()=>show(t.dataset.cut);
 $('Undo').onclick=()=>{steps().pop();compareTo(false);repaint()};
 $('Reset').onclick=()=>{steps().length=0;compareTo(false);repaint()};
 $('Compare').onclick=()=>{compareTo(!compare);guides()};
 $('Tolerance').oninput=()=>{
   compareTo(false);cancelAnimationFrame(scheduled);scheduled=requestAnimationFrame(repaint);
 };
 $('Back').onclick=()=>back();
 $('Apply').onclick=()=>{
   if(busy||!src)return;
   repaint();if(!box||$('Apply').disabled)return;
   try{apply(prepare(out,box))}catch(e){if(!signal.aborted)warn(e.message)}
 };
}
