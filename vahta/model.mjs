import {byPose} from './catalog.mjs?v=studio7';
import {decode,sampleStory,sampleFace,png,surface,getBackground,backdrop} from './art.mjs?v=studio12';
import {palette,inkId} from '../workwear.mjs?v=studio7';
import {prepare,render} from '../figure-view.mjs?v=studio7';
import {texture,stl,mf} from '../figure-files.mjs?v=studio7';
import {zipSync,strToU8} from '../vendor/solid/fflate.mjs';
import {enhance} from './portrait-detail.mjs?v=studio7';
import {note} from './parts.mjs?v=studio10';
import {coats,hats,title} from './data.mjs?v=studio12';
const toRgb=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16));
const tones=new WeakMap();
function portraitTone(input){
 if(tones.has(input.points))return tones.get(input.points);
 const {points,pixels}=decode(input),samples=[];
 // A centre-biased sample of the two cheeks matches ears and neck to
 // skin tone, excluding hair, the eyes and the mouth.
 for(const idx of [50,280,205,425,101,330]){
   const [x,y]=points[idx];
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
     const u=Math.round(x)+i,v=256-Math.round(y)+j;
     if(u<0||v<0||u>=256||v>=256)continue;
     const k=(u+v*256)*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2];
     if(r<37||r>250||r<b*.93||r<g*.91)continue;
     samples.push([r,g,b]);
   }
 }
 samples.sort((a,b)=>(a[0]+a[1]*2+a[2])-(b[0]+b[1]*2+b[2]));
 const rgb=samples[Math.floor(samples.length*.55)]||[202,149,116];
 tones.set(input.points,rgb);
 return rgb;
}
export function dye(h){
 const body=toRgb(h.pose==='weld'?'#78442c':h.pose==='cook'?'#384358':coats[h.tint][1]);
 for(const [k,f] of [['coat',1.25],['dark',.73],['jeans',.99],['piping',1.6],['knee',.58]]){
 palette[inkId(k)]=body.map(n=>Math.min(Math.round(n*f),255))}
 palette[inkId('cap')]=toRgb(hats[h.hat][1]);
 const skin=h.photo?portraitTone(h.photo):({12:[113,71,54],39:[112,73,56],43:[175,113,80],33:[175,118,90],10:[178,118,88]})[h.face]||[202,149,116];
 palette[inkId('skin')].splice(0,3,...skin);
 palette[inkId('hair')]=!h.photo&&[2,7,14,16,23,25,31,39,47,48].includes(h.face)?[138,135,125]:!h.photo&&[5,13,17,21,26,32,34,35,44].includes(h.face)?[144,85,47]:[57,38,32];
}
export function prepareBear(signal){
 return new Promise((ok,no)=>{
   signal.throwIfAborted();
   const w=new Worker(new URL('print-worker.mjs?v=studio10',import.meta.url),{type:'module'});
   const done=()=>{w.terminate();clearTimeout(timer);signal.removeEventListener('abort',cancel)};
   const cancel=()=>{done();no(new DOMException('Cancelled','AbortError'))};
   const error=()=>{done();no(Error('Не удалось собрать талисман. Обновите страницу и повторите попытку.'))};
   const timer=setTimeout(error,90000);
   signal.addEventListener('abort',cancel,{once:true});
   w.onerror=error;w.onmessage=({data})=>{if(data.error)return error();done();ok(data.full)};
   w.postMessage({h:{pose:'bear'}});
 });
}
const demo=new Map();
export async function prepare3D(h,signal,report){
 report('Подбираем черты лица…');
 let photo=null,canonical=false,depthFallback=false;
 if(h.photo){
   photo=decode(h.photo);
   if(h.detail)try{photo=await enhance(photo,signal,report,h.photo)}
   catch(e){signal.throwIfAborted();depthFallback=true}
 }
 else {
 try{
 const story=!h.face&&byPose[h.pose],key=story?h.pose:h.face;
 if(!demo.has(key))demo.set(key,(story?sampleStory(story.i):sampleFace(h.face)).catch(e=>{demo.delete(key);throw e}));
 photo=await demo.get(key);
 }catch{canonical=true}
 }
 signal.throwIfAborted();
 report('Собираем корпус и голову…');
 const result=await new Promise((ok,no)=>{
 const w=new Worker(new URL('print-worker.mjs?v=studio10',import.meta.url),{type:'module'});
 const fail=()=>{done();w.terminate();no(new DOMException('Cancelled','AbortError'))};
 const timer=setTimeout(()=>{done();w.terminate();no(Error('Не хватило времени на расчёт. Закройте лишние вкладки и попробуйте ещё раз.'))},120000);
 const done=()=>{clearTimeout(timer);signal.removeEventListener('abort',fail)};
 signal.addEventListener('abort',fail,{once:true});
 w.onerror=()=>{done();w.terminate();no(Error('Не удалось запустить расчёт. Обновите страницу.'))};
 w.onmessage=({data})=>{done();data.error?no(Error(data.error)):ok(data)};
 w.postMessage({h:{name:h.standName||h.name,pose:h.pose},photo});
 });
 return {...result,canonical,depthFallback};
}
export async function printFile(model,h,which){
 const {height}=h;
 if(['head','body'].includes(which))return stl(model[which],height);
 if(which==='solid')return stl(model.full,height);
 if(which==='color'){
 dye(h);
 return mf(model.full,height,'paint',async pixels=>{
 const c=surface(256);c.getContext('2d').putImageData(new ImageData(pixels,256,256),0,0);
 return new Uint8Array(await (await png(c)).arrayBuffer());
 });
 }
 const entry=async m=>new Uint8Array(await stl(m,height).arrayBuffer());
 const parts={'head.stl':await entry(model.head),'body.stl':await entry(model.body),'README_RU.txt':strToU8('\uFEFF'+note(height,model.full))};
 return new Blob([zipSync(parts,{level:2})],{type:'application/zip'});
}
let codec;
async function encoder(){
 if(!codec)codec=new Promise((ok,no)=>{
 const tag=document.createElement('script');tag.src=new URL('../vendor/h264-mp4-encoder.web.js',import.meta.url).href;
 tag.onload=()=>window.HME?ok(window.HME):no(Error('Не удалось запустить запись MP4.'));
 tag.onerror=()=>no(Error('Кодировщик не загрузился. Проверьте соединение.'));
 document.head.appendChild(tag);
 }).catch(e=>{codec=null;throw e});
 return (await codec).createH264MP4Encoder();
}
export async function video(model,h,message,seconds,progress,signal){
 dye(h);const bg=await getBackground(h),m=prepare(model.full),pixels=texture(m,'paint'),size=720;
 const canvas=surface(size),layer=surface(444,560),ctx=canvas.getContext('2d',{willReadFrequently:true}),frames=seconds*20;
 const c=layer.getContext('2d'),codec=await encoder();dye(h);
 try{
 codec.outputFilename='vahta.mp4';codec.width=codec.height=size;codec.frameRate=20;codec.quantizationParameter=20;codec.speed=8;codec.initialize();
 const vignette=ctx.createLinearGradient(0,0,0,size);vignette.addColorStop(0,'#071c39bc');vignette.addColorStop(.35,'#29426923');vignette.addColorStop(.68,'#14294518');vignette.addColorStop(1,'#07172eed');
 ctx.textAlign='center';
 for(let i=0;i<frames;i++){
 signal.throwIfAborted();
 const t=i/(frames-1),u=Math.max(0,Math.min(1,(t-.10)/.8)),yaw=.12+2*Math.PI*u*u*(3-2*u);
 const {out}=render(m,444,560,{yaw,pitch:.107,zoom:1,focus:false,material:'paint',pixels,fast:false});
 c.putImageData(new ImageData(out,444,560),0,0);
 backdrop(ctx,bg,size,size);ctx.fillStyle=vignette;ctx.fillRect(0,0,size,size);
 ctx.save();ctx.translate(360,588);ctx.scale(1,.16);const gr=ctx.createRadialGradient(0,0,15,0,0,160);gr.addColorStop(0,'#091325ad');gr.addColorStop(1,'#09132500');ctx.fillStyle=gr;ctx.fillRect(-162,-162,324,324);ctx.restore();
 ctx.drawImage(layer,138,63);
 ctx.fillStyle='white';ctx.font='800 39px Manrope, sans-serif';ctx.fillText(message||'Привет с вахты!',360,65,646);
 ctx.font='800 35px Manrope, sans-serif';ctx.fillText(h.name||'Вахтовик',360,651,640);
 ctx.font='600 22px Manrope, sans-serif';ctx.fillText(title(h),360,687,630);
 codec.addFrameRgba(new Uint8Array(ctx.getImageData(0,0,size,size).data.buffer));
 if(i%3===0){progress((i+1)/frames);await new Promise(r=>setTimeout(r,5))}
 }
 codec.finalize();const out=codec.FS.readFile(codec.outputFilename);
 if(out.length<200)throw Error('Видео не сохранилось. Попробуйте на компьютере.');
 return new Blob([out],{type:'video/mp4'});
 }finally{codec.delete()}
}
