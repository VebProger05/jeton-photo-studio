import {preload,arrange} from './souvenir.mjs?v=studio12';
import {surface} from './art.mjs?v=studio12';
import {diameters,ringHeight} from './stand.mjs?v=studio10';
import {icon} from './icons.mjs?v=studio10';
import {makePDF,dxf} from './workshop-art.mjs?v=studio12';

const edge=4;
const settings={top:46,bottom:67};
const formatMM=n=>Number(n.toFixed(1)).toLocaleString('ru-RU');
const sizeLabel=(w,h)=>formatMM(w)+' × '+formatMM(h)+' мм';
const mm=(n)=>Math.round(n*1e3)/1e3;
function trace(data,w,h){
 // Oriented pixel boundaries form closed rings. Keep cutouts, not just
 // the exterior polygon. The right-turn test separates diagonal pixels.
 const stride=w+1,edges=new Map(),step=[1,stride,-1,-stride];
 const dark=i=>data[i*4+3]>=148;
 const add=(p,s)=>edges.set(p,(edges.get(p)||0)|(1<<s));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,p=y*stride+x;
  if(!dark(i))continue;
  if(y===0||!dark(i-w))add(p,0);
  if(x===w-1||!dark(i+1))add(p+1,1);
  if(y===h-1||!dark(i+w))add(p+1+stride,2);
  if(x===0||!dark(i-1))add(p+stride,3);
 }
 const contours=[];
 while(edges.size){
  const start=edges.keys().next().value,line=[];let p=start,d=0,area=0;
  do{
   const dirs=edges.get(p);
   if(!dirs)throw Error('Нет замкнутого контура.');
   d=[(d+1)&3,d,(d+3)&3,(d+2)&3].find(t=>dirs&(1<<t));
   const rest=dirs&~(1<<d);
   if(!rest)edges.delete(p);else edges.set(p,rest);
   const next=p+step[d];
   const x=p%stride,y=Math.floor(p/stride);
   area+=x*Math.floor(next/stride)-y*(next%stride);
   line.push([x,y]);p=next;
  }while(p!==start);
  if(Math.abs(area)<56)continue;
  // Preserve sharp corners and suppress stair steps in the exported profile.
  line.push(line[0]);
  const indices=new Set([0]),chunks=[[0,line.length-1]];
  while(chunks.length){
   const [i,j]=chunks.pop(),[ax,ay]=line[i],dx=line[j][0]-ax,dy=line[j][1]-ay;
   let best=.98,b=-1;
   for(let k=i+1;k<j;k++){
    const x=line[k][0]-ax,y=line[k][1]-ay,t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    const diff=(x-dx*t)**2+(y-dy*t)**2;
    if(diff>best){best=diff;b=k}
   }
   if(b>=0){indices.add(b);chunks.push([i,b],[b,j])}
  }
  if(indices.size>=3)contours.push([...indices].sort((a,b)=>a-b).map(k=>line[k]));
 }
 return contours;
}
function bounds(loops){
 let l=Infinity,r=0,t=Infinity,b=0;
 for(const loop of loops)for(const [x,y] of loop){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 if(!(b>t&&r>l))throw Error('Не удалось определить силуэт.');
 return {l,r,t,b,w:r-l,h:b-t};
}
function mounted(res,hero){
 const parts=[...res.bodies,...(res.bear?[res.bear]:[])];
 const heights=parts.map((p,i)=>p===res.bear?236:i?458:510);
 const widths=parts.map((p,i)=>Math.min(1300,heights[i]*p.width/p.height));
 const extra=parts.length>1?-14:0;
 const alpha=surface(Math.ceil(widths.reduce((a,b)=>a+b,0)+2*edge),510+edge*2);
 const ctx=alpha.getContext('2d',{willReadFrequently:true});
 let x=edge;
 const order=res.bodies.length===3?[1,0,2,...(res.bear?[3]:[])]:parts.map((_,i)=>i);
 for(const i of order){
  ctx.drawImage(parts[i],x,edge+510-heights[i],widths[i],heights[i]);x+=widths[i]+extra;
 }
 const rings=trace(ctx.getImageData(0,0,alpha.width,alpha.height).data,alpha.width,alpha.height);
 const box=bounds(rings),scale=(hero.height-5)/box.h;
 const w=Math.max(box.w*scale,diameters[0]),h=hero.height+2*ringHeight+(hero.standBottom===5?5:7);
 const x0=(w-box.w*scale)/2,y0=hero.height-5;
 const outlines=rings.map(line=>[line.map(([x,y])=>[mm(x0+(x-box.l)*scale),mm((y-box.t)*scale)]),'CUT']);
 const output=surface(Math.round(1510*w/Math.max(w,h)),Math.round(1510*h/Math.max(w,h)));
 const paper=output.getContext('2d');paper.fillStyle='#fff';paper.fillRect(0,0,output.width,output.height);
 paper.scale(output.width/w,output.height/h);paper.imageSmoothingQuality='high';
 paper.drawImage(alpha,x0-box.l*scale,-box.t*scale,alpha.width*scale,alpha.height*scale);
 let y=y0;
 const labels=['',hero.standName||hero.name,hero.companyText,hero.standSite];
 [80,...[...diameters].reverse()].forEach((width,i)=>{
  const x=(w-width)/2,thickness=i===0?5:i===3&&hero.standBottom===5?5:ringHeight;
  outlines.push([[[x,y],[x+width,y],[x+width,y+thickness],[x,y+thickness]],'MARK']);
  const grad=paper.createLinearGradient(x,0,x+width,0);
  for(const [t,color] of [[0,'#0a1d32'],[.32,'#234467'],[.74,'#192e49'],[1,'#071729']])grad.addColorStop(t,color);
  paper.fillStyle=grad;paper.fillRect(x,y,width,thickness);paper.fillStyle='#e5bf75';paper.fillRect(x,y,width,.45);
  if(labels[i]){
   paper.textBaseline='middle';paper.textAlign='center';paper.font='bold '+thickness*.68+'px Arial,sans-serif';
   paper.fillStyle='#ffe4a7';paper.fillText(labels[i],w/2,y+thickness*.54,width*.9);
  }
  y+=thickness;
 });
 return {outlines,words:[],w,h,paper:output};
}
function outlineSVG(shape){
 const paths=shape.outlines.map(([line,layer])=>'<path d="M'+line.map(([x,y])=>mm(x)+' '+mm(y)).join('L')+'Z" stroke="'+(layer==='CUT'?'#e2f7ff':'#77d9ef')+'" stroke-width="'+mm(shape.h*.0047)+'" stroke-linejoin="round" fill="none"/>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 '+(shape.w+2)+' '+(shape.h+2)+'">'+paths+'</svg>';
}
function button(k,title,name){
 const sym=k==='play'?'M7 4 20 12 7 20Z':k==='ruler'?'M2 15 15 2l7 7L9 22zM6 12l2 2m1-5 3 3m0-6 2 2M3 15l3 3':null;
 return '<button type="button" data-fp="'+k+'" aria-label="'+title+' '+name+'" title="'+title+' '+name+'">'+(sym?'<svg class="ico" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" stroke-linejoin="round" fill="none"><path d="'+sym+'"/></svg>':icon(k))+'</button>';
}
function pane(fmt){
 const story=fmt==='MP4';
 const label=({SVG:'Иллюстрация в SVG с растровым изображением',PDF:'Фигурка с подставкой',DXF:'Фронтальный контур по изображению',MP4:'Вращение 3D-фигурки'})[fmt];
 return '<div class="wsPane" data-format="'+fmt+'"><div class="wsImage"><img alt="'+label+'" title="'+label+'" draggable="false"></div>'+
 (story?button('play','Смотреть вращение ·',fmt):'')+'<div class="fpSize" hidden></div><div class="wsTools"><b>'+fmt+'</b>'+
 button('minus','Отдалить',fmt)+button('plus','Приблизить',fmt)+button('ruler','Размеры',fmt)+button('download','Скачать',fmt)+'</div></div>';
}
function download(blob,filename){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=filename;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
export function mountFigurePreviews(host,{getHero,tell,clip,preview}){
 const root=document.createElement('div');root.className='wsPreviews fpPreviews';
 root.innerHTML=['SVG','MP4','PDF','DXF'].map(pane).join('');host.replaceChildren(root);
 const lifetime=new AbortController(),local={signal:lifetime.signal};
 const views=[...root.querySelectorAll('.wsPane')].map(node=>{
  const label=node.dataset.format,area=node.querySelector('.wsImage'),img=area.querySelector('img'),sizes=node.querySelector('.fpSize');
  let scale=1,x=0,y=0,grip;
  function zoom(step){
   scale=step!==undefined?Math.max(.5,Math.min(3,scale+step)):1;
   const a=area.clientWidth*Math.max(0,scale-1)/2,b=area.clientHeight*Math.max(0,scale-1)/2;
   x=Math.max(-a,Math.min(a,x));y=Math.max(-b,Math.min(b,y));
   area.classList.toggle('wsPan',scale>1);
   for(const el of area.children)el.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
   node.querySelector('[data-fp=minus]').disabled=scale===.5;node.querySelector('[data-fp=plus]').disabled=scale===3;
  }
  area.onpointerdown=e=>{if(scale>1){area.setPointerCapture(e.pointerId);grip=[e.clientX-x,e.clientY-y];e.preventDefault()}};
  area.onpointermove=e=>{if(grip){x=e.clientX-grip[0];y=e.clientY-grip[1];zoom(0)}};
  area.onlostpointercapture=()=>grip=null;
  area.ondblclick=()=>zoom();
  node.addEventListener('click',e=>{
   const b=e.target.closest('[data-fp]');if(!b)return;
   const action=b.dataset.fp;
   if(action==='minus'||action==='plus')zoom(action==='minus'?-.25:.25);
   if(action==='ruler'){
    sizes.hidden=!sizes.hidden;b.setAttribute('aria-pressed',String(!sizes.hidden));
   }
   if(action==='play')play();
   if(action==='download')save(label);
  },local);
  return {node,area,img,sizes,zoom};
 });
 let movie,handle,movieFile,pending,current,serial=0,signature;
 const videoPane=views[1],control=videoPane.node.querySelector('[data-fp=play]'),playIcon=control.innerHTML;
 function reset(){
  pending?.abort();pending=null;
  if(movie){movie.pause();movie.remove();URL.revokeObjectURL(handle);movie=handle=movieFile=null}
  videoPane.img.hidden=false;
  control.disabled=false;control.classList.remove('fpWaiting');
  control.setAttribute('aria-label','Смотреть вращение · MP4');control.title='Смотреть вращение · MP4';
 }
 function pauseIcon(on){
  control.innerHTML=on?icon('stop'):playIcon;
  control.title=on?'Остановить':'Смотреть вращение · MP4';control.setAttribute('aria-label',control.title);
 }
 async function play(){
  if(movie&&!movie.paused){movie.pause();pauseIcon(false);return}
  if(!preview){clip();return}
  if(pending||!current)return;
  const task=pending=new AbortController();control.disabled=true;control.classList.add('fpWaiting');
  try{
   if(!movie){
    const data=await preview(current.hero,task.signal);if(task.signal.aborted)return;
    movieFile=data;handle=URL.createObjectURL(data);movie=document.createElement('video');
    movie.muted=movie.loop=movie.playsInline=true;movie.src=handle;
    videoPane.area.append(movie);videoPane.zoom();
   }
   await movie.play();
   if(!task.signal.aborted){videoPane.img.hidden=true;pauseIcon(true)}
  }catch{
   if(!task.signal.aborted){reset();pauseIcon(false);tell('Не удалось показать вращение. Попробуйте скачать MP4.')}
  }finally{
   if(pending===task){pending=null;control.disabled=false;control.classList.remove('fpWaiting')}
  }
 }
 async function save(type){
  if(!current){tell('Дождитесь загрузки фигурки.');return}
  try{
   const {shape,canvas,hero}=current;
   if(type==='MP4'){
    if(movie&&!pending)download(movieFile,'figure.mp4');else if(pending)tell('Готовим видео. Дождитесь завершения.');else clip();
    return;
   }
   const blob=type==='DXF'?dxf(shape):type==='PDF'?await makePDF(shape.paper,shape.w,shape.h):new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+canvas.width+'" height="'+canvas.height+'" viewBox="0 0 '+canvas.width+' '+canvas.height+'"><image href="'+canvas.toDataURL('image/png')+'" width="100%" height="100%"/></svg>'],{type:'image/svg+xml'});
   if(!local.signal.aborted)download(blob,'figure-'+hero.height+'mm.'+type.toLowerCase());
  }catch{tell('Не удалось скачать файл. Попробуйте ещё раз.')}
 }
 async function refresh(){
  const hero=getHero();
  const mark=JSON.stringify(hero);
  if(mark===signature||local.signal.aborted)return;
  signature=mark;
  const ticket=++serial;
  reset();pauseIcon(false);current=null;
  root.setAttribute('aria-busy','true');
  try{
   const assets=await preload(hero);
   if(local.signal.aborted||ticket!==serial)return;
   const canvas=surface(1450,1080);
   arrange(canvas,assets,settings);
   const shape=mounted(assets,hero);
   const src=canvas.toDataURL('image/jpeg',.94);
   views[0].img.src=src;views[1].img.src=src;views[2].img.src=shape.paper.toDataURL('image/png');
   views[3].img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(outlineSVG(shape));
   views[0].sizes.textContent=canvas.width+' × '+canvas.height+' px';
   views[1].sizes.textContent='720 × 720 px';
   views[2].sizes.textContent=views[3].sizes.textContent=sizeLabel(shape.w,shape.h);
   views.forEach(v=>v.zoom());
   current={hero,shape,canvas};
  }catch{
   if(!local.signal.aborted&&ticket===serial){signature=null;tell('Не удалось загрузить фигурку. Выберите другую модель.')}
  }finally{if(ticket===serial)root.setAttribute('aria-busy','false')}
 }
 function destroy(){++serial;lifetime.abort();reset();root.remove();current=null}
 refresh();return {refresh,destroy};
}
