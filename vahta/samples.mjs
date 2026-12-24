// The three examples share a recorded soundtrack clock. The portrait never
// leaves the browser. No microphone, recording permission or remote TTS.
import {get,getBackground,surface,thumb,sampleStory,sampleFace,encode} from './art.mjs?v=studio10';
import {dye,prepare3D} from './model.mjs?v=studio10';
import {prepare,render} from '../figure-view.mjs?v=studio7';
import {texture} from '../figure-files.mjs?v=studio7';
import {align} from '../portrait.mjs?v=north2';
import {byPose} from './catalog.mjs?v=studio7';
import {restoreStory} from './story-art.mjs?v=studio8';
import {palette} from '../workwear.mjs?v=studio7';

const codes=['E5','F1','G1'];
const samples=[
 {label:'Открытка со звуком',name:'Открытка',seconds:6,art:'newyear4',words:'Друзья, с праздником! Пусть дома всегда ждут и любят.'},
 {label:'Привет с вахты',name:'Приветствие',seconds:4,art:'camp',words:'Привет!'},
 {label:'С Новым годом!',name:'Новый год',seconds:9,art:'newyear1',words:'С Новым годом! Счастья вам и вашим близким!'}
];
const paths={
 play:'M7 4.6v14.8l12-7.4Z',pause:'M7 5v14M17 5v14',
 sound:'M3 9v6h4l5 4V5L7 9ZM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12',
 muted:'M3 9v6h4l5 4V5L7 9Zm13 1 5 5m0-5-5 5',
 replay:'M4 3v6h6M4.6 8.9a8 8 0 1 1-.4 5'
};
const svg=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
const clamp=x=>Math.max(0,Math.min(1,x));
function smooth(x){const u=clamp(x);return u*u*(3-2*u)}
const width=1280,height=720,tau=Math.PI*2;
const time=t=>'0:'+String(Math.floor(t+.001)).padStart(2,'0');
function text(c,label,x,y,size,color='white',max=1100,align='left'){
 c.font='800 '+size+'px Manrope,Arial,sans-serif';
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
 c.fillText(label,x,y,max);
}
function cover(c,pic,zoom=1,x=.5,y=.5){
 const k=Math.max(width/pic.width,height/pic.height)*zoom;
 c.drawImage(pic,(width-pic.width*k)*x,(height-pic.height*k)*y,pic.width*k,pic.height*k);
}
function shade(c,x,y,X,Y,start,end){
 const g=c.createLinearGradient(x,y,X,Y);g.addColorStop(0,start);g.addColorStop(1,end);
 c.fillStyle=g;c.fillRect(0,0,width,height);
}
function portrait(c,image,x,y,radius){
 c.save();c.translate(x,y);
 c.beginPath();c.arc(0,0,radius,0,tau);c.fillStyle='#122d53';c.fill();
 c.lineWidth=5;c.strokeStyle='#ffe7ab';c.stroke();
 c.clip();c.drawImage(image,2-radius,2-radius,2*radius-4,2*radius-4);
 c.restore();
}
async function portraitTile(h){
 const url=await thumb({...h,cutout:null});
 const image=new Image();image.src=url;await image.decode();return image;
}
function snow(c,t){
 for(let i=0;i<111;i++){
  const a=(i*.618)%1,z=.4+2.8*((i*.421)%1);
  const age=t*(28+z*22);
  const x=(i*139+54+Math.sin(i*45+t*.94)*16+age*.28)%width;
  const y=(i*247+age+83*Math.cos(i)+100)%height;
  c.fillStyle='rgba(242,250,255,'+(.23+.67*a)+')';
  c.beginPath();c.arc(x,y,z,0,tau);c.fill();
 }
}
// Ballistic shells, with successively shorter trails as embers cool.
function fireworks(c,t){
 c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 for(const [burst,x,y,r,color] of [[1.25,230,172,130,'#ffe3a2'],[4.9,1080,177,151,'#ffd590'],[6.29,576,147,111,'#a5dfff'],[7.26,958,184,161,'#ffdf92']]){
  const age=t-burst;
  if(age<-.32||age>1.55)continue;
  if(age<0){
   c.strokeStyle=color;c.lineWidth=3;c.globalAlpha=.82;
   c.beginPath();c.moveTo(x+age*80,y-age*790);c.lineTo(x+age*80-4,y-age*790+36);c.stroke();
   continue;
  }
  c.strokeStyle=color;
  for(let i=0;i<57;i++){
   const a=i*2.39996,len=r*(.25+.92*((i*.6153)%1));
   const point=s=>{const d=len*(1-Math.exp(-3.7*s));return [x+d*Math.cos(a),y+d*Math.sin(a)+62*s*s]};
   c.globalAlpha=clamp(1.18-age*.88)*(.73+.27*Math.sin(23*age+i));
   c.lineWidth=1.5+(i%5)*.47;
   c.beginPath();c.moveTo(...point(age));c.lineTo(...point(Math.max(0,age-.115)));c.stroke();
  }
 }
 c.restore();
}
const levels=[4,4,4,4,4,4,4,3,2,5,5,6,8,4,4,8,4,4,4,3,2,2,2,2,6,5,6,7,7,4,4,8,8,4,5,6,5,4,4,2,2,2,2,3,4,4,4,3,4,3,4,3,3,3,3,2,2,1,1,1,0];
function audioCard(c,image,tile,t){
 cover(c,image);
 shade(c,0,317,0,678,'#04163000','#051a39fa');
 portrait(c,tile,152,558,94);
 text(c,'Друзья, с праздником!',295,463,55,'#ffe8aa',927);
 text(c,'Пусть дома всегда ждут и любят.',295,538,46,'#fff',927);
 c.lineWidth=6;c.lineCap='round';
 levels.forEach((v,i)=>{
  const x=300+i*15.1;
  c.strokeStyle=i/levels.length<=t/6?'#ffd484':'#e4f0ff9a';
  c.beginPath();c.moveTo(x,630-v*4);c.lineTo(x,630+v*4);c.stroke();
 });
}
function holidayFilm(c,pictures,tile,t){
 const [camp,village,supper,team]=pictures;
 cover(c,camp,1.05+.05*smooth(t*.5));
 for(const [at,img,duration] of [[1.57,village,2.17],[3.74,supper,1.89],[5.63,team,3.37]]){
  if(t<at)break;
  c.save();c.globalAlpha=smooth((t-at)/.42);
  cover(c,img,1+.045*(img===team?1-smooth((t-at)/duration):smooth((t-at)/duration)));
  c.restore();
 }
 if(t<4.1||t>5.65)snow(c,t);
 fireworks(c,t);
 if(t<1.99){
  c.save();c.globalAlpha=1-smooth((t-1.57)/.42);
  shade(c,0,182,0,620,'#081e3300','#051a38de');
  const y=531-19*smooth(t/1.15);
  portrait(c,tile,222,y,107);
  text(c,'Север поздравляет',383,y-45,66,'#fff',809);
  text(c,'С Новым годом!',383,y+41,76,'#ffe6a0',809);
  c.restore();
 }
 if(t>3.06){
  const a=smooth((t-3.06)/.36);
  c.save();c.globalAlpha=a;
  shade(c,0,462,0,713,'#08183000','#051633f5');
  if(t<5.95)text(c,'Счастья вам и вашим близким!',640,625+28*(1-a),55,'white',1115,'center');
  else{
   portrait(c,tile,132,598,73);
   text(c,'Пусть сбываются мечты!',250,600,63,'#ffecbc',949);
  }
  c.restore();
 }
}

// Animate the actual colour miniature in its native XYZ coordinates. The
// sleeve is continuous, so weights fall off smoothly between the three joints.
// Keep the print model and all source vertices untouched.
// The two stressed mouth openings follow the prerecorded syllables. Face UVs
// in the rasterizer are projected from X,Z, so the jaw motion must also move
// the mouth's texture sample, including the newly visible cavity.
function speech(mesh,rest,points,pixels){
 if(!points||!pixels)return ()=>{};
 const {map}=align(points),mouth=(map[13][1]+map[14][1])*.5;
 const left=map[61][0],right=map[291][0],span=(right-left)*.5;
 if(span<1||span>8||mouth>0||mouth< -8)return ()=>{};
 const center=left+span,corner=(map[61][1]+map[291][1])*.5;
 const line=x=>mouth+(corner-mouth)*Math.min(1,((x-center)/span)**2);
 const side=x=>smooth(1-((x-center)/(span*1.14))**2);
 const jaw=[],source=pixels.slice(),scale=256/22;
 for(let i=0;i<rest.length;i+=3){
  const x=rest[i],y=rest[i+1],z=rest[i+2]-84;
  if(y>1||z< -11||z>mouth+1||Math.abs(x)>9)continue;
  const weight=smooth((line(x)-z+.14)/.28)*smooth((1-y)/8)*smooth((z+11)/3);
  if(weight)jaw.push([i,weight*(.5+.5*side(x))]);
 }
 let last=0;
 return t=>{
  const peak=(at,spread)=>Math.exp(-(((t-at)/spread)**2));
  const amount=.67*peak(1.235,.052)+peak(1.39,.062);
  if(amount<.005&&!last)return;
  last=amount>.005?amount:0;
  const angle=last*.091,sa=Math.sin(angle),ca=Math.cos(angle);
  for(const [i,k] of jaw){
   const y=rest[i+1]-1,z=rest[i+2]-82;
   mesh.vertices[i+1]=rest[i+1]+(y*(ca-1)-z*sa)*k;
   mesh.vertices[i+2]=rest[i+2]+(z*(ca-1)+y*sa)*k;
  }
  pixels.set(source);
  if(!last)return;
  for(let x=30;x<226;x++){
   const u=(x-128)/scale,height=last*scale*side(u);
   if(height<.4)continue;
   const start=128-line(u)*scale;
   for(let y=Math.ceil(start);y<251;y++){
    const i=(256*y+x)*4,d=y-start;
    if(d<height){
     const teeth=d<height*.22&&d<2;
     pixels[i]=teeth?226:68;pixels[i+1]=teeth?199:28;pixels[i+2]=teeth?172:30;
    }else{
     const src=i-Math.round(height*smooth((251-y)/63))*1024;
     for(let k=0;k<3;k++)pixels[i+k]=source[src+k];
    }
   }
  }
 };
}
function greetingRig(mesh,h,points){
 const layer=surface(810,657),ctx=layer.getContext('2d');
 const rig={...mesh,vertices:mesh.vertices.slice(),minZ:39,maxZ:104,centerX:-6};
 const rest=mesh.vertices,joints=[];
 const vertices=rig.vertices;
 for(let i=0;i<rest.length;i+=3){
  const x=rest[i],y=rest[i+1],z=rest[i+2];
  if(x>-12||z<48)continue;
  const shoulder=smooth((-x-12)/8);
  const forearm=smooth((-x-17.9-y*.33)/6.5)*smooth((z-52)/8);
  const palm=smooth((z-61.4)/4.3)*smooth((-x-16)/3.2);
  joints.push([i,shoulder,forearm,palm]);
 }
 const previous=palette.map(v=>v.slice());
 const restore=colors=>colors.forEach((color,i)=>palette[i].splice(0,3,...color));
 let colors,pixels;
 try{
  dye(h);
  pixels=texture(mesh,'paint');colors=palette.map(v=>v.slice());
 }finally{restore(previous)}
 const motion=speech(rig,rest,points,pixels);
 return (c,t)=>{
  const greet=smooth((t-.21)/.68)*(1-smooth((t-2.78)/.91));
  const phase=(t-.66)*7.24;
  const a=.58*greet-.06;
  const b=(.58+.23*Math.sin(phase))*greet;
  const w=.28*Math.sin(phase-.38)*greet;
  const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),sw=Math.sin(w),cw=Math.cos(w);
  for(const [i,shoulder,forearm,palm] of joints){
   let x=rest[i],z=rest[i+2];
   const turn=(dx,dz,sin,cos,weight)=>{
    const u=x-dx,v=z-dz;
    x+=(u*(cos-1)-v*sin)*weight;
    z+=(v*(cos-1)+u*sin)*weight;
   };
   turn(-24.4,64,sw,cw,palm);
   turn(-21.4,55.1,sb,cb,forearm);
   turn(-12.01,62.88,-sa,ca,shoulder);
   vertices[i]=x;vertices[i+2]=z;
  }
  motion(t);
  const current=palette.map(v=>v.slice());
  try{
   restore(colors);
   const {out}=render(prepare(rig),layer.width,layer.height,{
    yaw:.12-.18*greet,pitch:.036+.046*Math.sin(phase*.52)*greet,
    zoom:1.155,material:'paint',pixels,fast:true
   });
   ctx.putImageData(new ImageData(out,layer.width,layer.height),0,0);
  }finally{restore(current)}
  c.drawImage(layer,429,0,888,height);
 };
}
async function scene(i,c,hero,signal,report){
 if(i===0){
  const [image,tile]=await Promise.all([get('newyear4'),portraitTile(hero)]);
  return t=>audioCard(c,image,tile,t);
 }
 if(i===2){
  const [images,tile]=await Promise.all([Promise.all(['camp','newyear4','newyear3','newyear1'].map(get)),portraitTile(hero)]);
  return t=>holidayFilm(c,images,tile,t);
 }
 const worker={...hero,name:'',pose:'hello',cutout:null,detail:false};
 const story=!hero.face&&!hero.photo&&byPose[hero.pose];
 if(!worker.photo){
  const source=await (story?sampleStory(story.i):sampleFace(hero.face)).catch(()=>null);
  if(source)worker.photo=encode(source);
 }
 signal.throwIfAborted();
 const [background,{full}]=await Promise.all([
  getBackground({...hero,place:'camp'}),prepare3D(worker,signal,report)
 ]);
 signal.throwIfAborted();
 if(story)restoreStory(full);
 const wave=greetingRig(full,{...worker,photo:hero.photo},worker.photo?.points);
 return t=>{
  cover(c,background,1.03+.02*smooth(t/4));
  shade(c,0,0,860,0,'#061438d9','#0e245622');
  snow(c,t);
  wave(c,t);
  const y=312-18*smooth((t-.97)/.35);
  text(c,'Привет!',70,y,113,'#fff',488);
  text(c,'С вахты',74,y+99,62,'#ffe1a3',447);
 };
}
export function openSamples({dialog,icon,warn,index=0,hero,upload}){
 const signal=dialog('Поздравления со звуком',`
 <div id="sampleBox" role="region" aria-label="Образцы поздравлений">
  <div class="sampleChoice" role="group" aria-label="Выберите образец">
   ${samples.map((s,i)=>`<button type="button" aria-label="${s.label}" data-code="${codes[i]}" data-sample="${i}"><img src="art/${s.art}.webp" alt=""><span>${s.name}</span></button>`).join('')}
  </div>
  <div class="sampleStage">
   <canvas id="sampleCanvas" width="1280" height="720"></canvas>
   <div role="status" id="sampleLoading"></div>
   <div class="sampleBar">
    <button id="samplePlay" aria-label="Воспроизвести">${svg('play')}</button>
    <span id="sampleTime">0:00</span>
    <input id="sampleScrub" aria-label="Позиция воспроизведения" type="range" value="0" step="0.01" min="0">
    <span id="sampleTotal"></span>
    <button id="sampleSound" aria-label="Выключить звук">${svg('sound')}</button>
   </div>
  </div>
  <div class="sampleMeta">
   <div><small id="sampleNumber"></small><strong id="sampleTitle" aria-live="polite"></strong></div>
   <button class="btn pickUpload" id="samplePhoto" ${upload?'':'hidden'}>${icon('upload')}${hero.photo?'Сменить фото':'Загрузить своё фото'}</button>
  </div>
  <p class="hint">Можно примерить свой портрет. Голос и музыка в образцах записаны заранее.</p>
 </div>`,true);
 const $=id=>document.getElementById(id);
 const canvas=$('sampleCanvas'),c=canvas.getContext('2d',{alpha:false});
 const loading=$('sampleLoading'),play=$('samplePlay'),sound=$('sampleSound'),scrub=$('sampleScrub');
 const choices=[...$('sampleBox').querySelectorAll('[data-sample]')];
 let selected=-1,audio,clip,track,frame,muted=false,previous=0;
 function stop(){
  clip?.abort();cancelAnimationFrame(frame);
  if(audio){
   audio.pause();audio.removeAttribute('src');audio.load();audio=null;
  }
  track=null;
 }
 signal.addEventListener('abort',stop,{once:true});
 function update(){
  const running=!audio.paused;
  const end=audio.ended||audio.currentTime>=samples[selected].seconds;
  play.innerHTML=svg(running?'pause':end?'replay':'play');
  play.title=running?'Пауза':end?'Повторить':'Воспроизвести';
  play.setAttribute('aria-label',play.title);
 }
 function paint(){
  const t=Math.min(audio.currentTime,samples[selected].seconds);
  track?.(t);scrub.value=t;$('sampleTime').textContent=time(t);
  scrub.setAttribute('aria-valuetext',time(t)+' из '+time(samples[selected].seconds));
 }
 function tick(now){
  if(!audio||audio.paused)return;
  if(now-previous>32&&!audio.seeking){paint();previous=now}
  frame=requestAnimationFrame(tick);
 }
 function toggle(){
  if(!track||play.disabled)return;
  if(!audio.paused){audio.pause();return}
  if(audio.ended||audio.currentTime>=samples[selected].seconds)audio.currentTime=0;
  const current=audio;
  audio.play().catch(e=>{
   if(current===audio&&e.name!=='AbortError')warn('Не удалось начать воспроизведение. Проверьте звук в браузере и попробуйте ещё раз.');
  });
 }
 play.onclick=toggle;
 canvas.onclick=toggle;
 scrub.oninput=()=>{audio.currentTime=Number(scrub.value);paint();update()};
 sound.onclick=()=>{
  muted=audio.muted=!muted;
  sound.innerHTML=svg(muted?'muted':'sound');
  sound.title=muted?'Включить звук':'Выключить звук';
  sound.setAttribute('aria-label',sound.title);
 };
 $('samplePhoto').onclick=()=>{audio?.pause();upload?.(selected)};
 async function select(i){
  if(i===selected&&!play.disabled&&!audio?.error)return;
  stop();selected=i;
  const record=samples[i],controller=clip=new AbortController();
  const opts={signal:controller.signal};
  const trackAudio=audio=new Audio();
  const active=()=>!controller.signal.aborted;
  const report=s=>{if(active())loading.textContent=s};
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  $('sampleNumber').textContent=codes[i]+' · '+(i+1)+' из 3';
  $('sampleTitle').textContent=record.label;
  canvas.setAttribute('aria-label',record.label+'. '+record.words);
  canvas.setAttribute('aria-busy','true');
  loading.hidden=false;report('Загружаем образец…');
  $('warning').hidden=true;
  play.disabled=scrub.disabled=true;scrub.value=0;
  $('sampleTotal').textContent=time(scrub.max=record.seconds);
  $('sampleTime').textContent='0:00';
  c.fillStyle='#0c1e36';c.fillRect(0,0,width,height);
  trackAudio.muted=muted;
  trackAudio.preload='auto';
  trackAudio.addEventListener('play',()=>{update();cancelAnimationFrame(frame);previous=0;frame=requestAnimationFrame(tick)},opts);
  for(const name of ['pause','ended']){
   trackAudio.addEventListener(name,()=>{cancelAnimationFrame(frame);paint();update()},opts);
  }
  trackAudio.addEventListener('seeked',()=>{paint();update()},opts);
  trackAudio.addEventListener('error',()=>{
   if(active())warn('Не удалось загрузить звук. Проверьте подключение и откройте образец ещё раз.');
  },opts);
  // Local object URLs make short samples fully seekable, including on static
  // servers that don't implement HTTP range requests.
  const soundtrack=async()=>{
   const response=await fetch(new URL('art/sample'+(i+1)+'.mp3',import.meta.url),opts);
   if(!response.ok)throw Error('Не удалось загрузить запись.');
   const file=await response.blob();
   if(!active())return;
   const src=URL.createObjectURL(file);
   controller.signal.addEventListener('abort',()=>URL.revokeObjectURL(src),{once:true});
   trackAudio.src=src;
  };
  update();
  try{
   const [draw]=await Promise.all([scene(i,c,hero,controller.signal,report),soundtrack(),document.fonts.ready]);
   if(!active())return;
   track=draw;paint();
   canvas.setAttribute('aria-busy','false');
   loading.hidden=true;play.disabled=scrub.disabled=false;
  }catch(e){
   if(!active())return;
   report('Не удалось открыть образец.');
   warn(e.message||'Повторите попытку.');
  }
 }
 choices.forEach((b,i)=>b.onclick=()=>select(i));
 let start;
 canvas.onpointerdown=e=>{canvas.onclick=toggle;start=[e.clientX,e.clientY]};
 canvas.onpointercancel=()=>{start=null};
 canvas.onpointerup=e=>{
  if(!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){
   canvas.onclick=null;
   select((selected+(dx<0?1:2))%3);
  }
 };
 $('sampleBox').onkeydown=e=>{
  if(e.target===scrub||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();const target=(selected+(e.key==='ArrowRight'?1:2))%3;
   select(target);choices[target].focus();
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio?.pause()},{signal});
 select(index);
}
