// The contact sheets are transparent renders of the same meshes as the
// printable models. Use a single decode per sheet; build only the active mesh.
import {mEmblem} from './mishutka.mjs?v=studio8';
import {byPose} from './catalog.mjs?v=studio7';
import {dye,prepare3D} from './model.mjs?v=studio10';
import {makeViewer} from '../figure-view.mjs?v=studio7';
import {icon} from './icons.mjs?v=studio10';

const samples=['cross','hips','hello','tablet','hammer','weld','cook','bear'];
const sheets=new Map();
function sheet(id){
 if(!sheets.has(id)){
   const image=new Image();
   image.src=new URL('catalog-'+id+'-3d.webp',import.meta.url);
   sheets.set(id,image.decode().then(()=>image).catch(error=>{sheets.delete(id);throw error}));
 }
 return sheets.get(id);
}

// The contact sheet includes baked lettering. Match each view's perspective
// on the face of the pedestal, leaving the mascot-only round base intact.
function catalogName(ctx,index,label){
 const x=({0:124,5:118,9:125,12:101,13:122,22:119,23:120,24:113,27:109})[index]||103;
 const slope=index===24?.012:x>115?-.023:.022;
 ctx.save();
 ctx.transform(1,slope,0,1,x,282.7);
 const side=ctx.createLinearGradient(-55,0,55,0);
 side.addColorStop(0,'#1c2a3d');side.addColorStop(.54,'#192638');side.addColorStop(1,'#152033');
 ctx.fillStyle=side;
 ctx.fillRect(-54,-9.6,108,18.9);
 const gold=ctx.createLinearGradient(0,-7,0,7);
 gold.addColorStop(0,'#fff0ce');gold.addColorStop(1,'#dbaf71');
 ctx.fillStyle=gold;
 ctx.textAlign='center';ctx.font='bold 18px Arial, sans-serif';
 ctx.fillText(label,0,6.3,103);
 ctx.restore();
}

export function catalogTile(pose,face,label=''){
 const isFace=face!=null,story=byPose[pose]?.i;
 const index=isFace?(face>=1&&face<=4?25+Number(face):story??25):
   story??(25+Math.max(0,samples.indexOf(pose)));
 const tile=document.createElement('canvas'),w=224,h=isFace?224:312;
 tile.width=w;tile.height=h;tile.setAttribute('aria-hidden','true');
 tile.className=isFace?'catPortrait':'catFigure';
 sheet(isFace?'face':'pose').then(image=>{
   const ctx=tile.getContext('2d');
   ctx.drawImage(image,index%6*w,Math.floor(index/6)*h,w,h,0,0,w,h);
   if(!isFace&&index<32)catalogName(ctx,index,label);
   // The two stock thumbnails predate the current die. Reuse its exact
   // paths at contact-sheet scale instead of regenerating all 33 models.
   if(!isFace&&(pose==='hug'||pose==='bear')){
     ctx.save();
     if(pose==='hug')ctx.transform(.078,-.007,.007,.072,151.3,118.8);
     else ctx.transform(.118,.020,-.022,.105,121.6,40.6);
     const shade=ctx.createRadialGradient(0,0,120,0,0,195);
     shade.addColorStop(0,'#ed6b1f');shade.addColorStop(.54,'#e1661ce0');shade.addColorStop(1,'#e1661c00');
     ctx.fillStyle=shade;ctx.fillRect(-195,-195,390,390);
     ctx.fillStyle='#102b59';ctx.fill(new Path2D(mEmblem));
     ctx.restore();
   }
 }).catch(()=>{
   // Keep the text label and the selectable button on a flaky connection.
   const g=tile.getContext('2d');
   g.textAlign='center';g.fillStyle='#445d79';g.font='bold 34px sans-serif';g.fillText('3D',w/2,h/2+12);
 });
 return tile;
}

const sameShape=(a,b)=>a&&b&&a.pose===b.pose&&a.name===b.name&&a.standName===b.standName&&a.face===b.face&&a.photo===b.photo&&a.detail===b.detail;

// The selector owns the 2D preview and its normal sizing. The 3D viewport
// sits on top, so changing modes doesn't disturb the scroll position.
export function mountSpin({view,type,signal,hero,pause}){
 if(type==='background')return ()=>{};
 const portrait=type==='face',box=view.parentElement;
 const wrap=document.createElement('div');
 wrap.className='catSpin';wrap.hidden=true;
 wrap.innerHTML=`
  <div class="catModes" role="group" aria-label="Вид модели">
   <button type="button" class="cat2d" aria-label="Иллюстрация" title="Иллюстрация">${icon('picture')}</button>
   <button type="button" class="cat3d" aria-label="3D" title="Посмотреть в 3D">${icon('cube')}</button>
  </div>
  <div class="catVolume">
    <canvas class="catMesh" data-clear="true" tabindex="0" aria-label="Вращайте фигурку пальцем, мышью или клавишами со стрелками. Home возвращает исходный вид."></canvas>
    <div class="catLoading" role="status">Собираем 3D…</div>
    <button class="catTurn" type="button" title="Повернуть на 360°" aria-label="Повернуть на 360°" aria-pressed="false">${icon('spin')}360°</button>
    <button class="catHome" type="button" title="Исходный вид" aria-label="Исходный вид модели">${icon('center')}</button>
  </div>`;
 view.after(wrap);
 const find=key=>wrap.querySelector('.cat'+key);
 const mesh=find('Mesh'),volume=find('Volume'),loading=find('Loading');
 const three=find('3d'),two=find('2d'),home=find('Home'),turn=find('Turn');
 const viewer=makeViewer(mesh);
 let scene,active=false,pending,frame,cache=[],shown;
 function stop(){
   cancelAnimationFrame(frame);frame=0;
   turn.setAttribute('aria-pressed','false');
   turn.title='Повернуть на 360°';
   turn.setAttribute('aria-label',turn.title);
 }
 function cancel(){

   pending?.controller.abort();pending=null;stop();
 }
 function reset(){
   viewer.preset(portrait?'face':'home');
 }
 function show(entry){
   dye(scene);viewer.set(entry.mesh);reset();
   home.hidden=turn.hidden=mesh.hidden=false;
   loading.hidden=true;
   box.classList.add('showsSpin');
   shown=entry;
   if(entry.fallback){
     loading.textContent='Базовое лицо';
     loading.hidden=false;
   }
 }
 function update(){
   stop();
   const allowed=scene&&!scene.cutout;
   wrap.hidden=!allowed;
   box.classList.toggle('hasSpin',!!allowed);
   box.classList.remove('showsSpin');
   three.setAttribute('aria-pressed',String(active));
   two.setAttribute('aria-pressed',String(!active));
   volume.hidden=!active;
   if(!allowed||!active){cancel();if(shown)dye(hero);shown=null;return}
   const hit=cache.find(e=>sameShape(e.scene,scene));
   if(hit){cancel();show(hit);return}
   if(sameShape(pending?.scene,scene))return;
   cancel();shown=null;
   home.hidden=turn.hidden=mesh.hidden=true;
   loading.textContent='Собираем 3D…';loading.hidden=false;
   const controller=new AbortController(),s=controller.signal;
   pending={scene,controller};
   // Keep the full resolution illustration until the mesh is ready.
   (async()=>{
     try{
       const result=await prepare3D(scene,s,()=>{});
       if(signal.aborted||s.aborted)return;
       const entry={scene,mesh:result.full,fallback:result.canonical};
       cache=[entry,...cache.slice(0,1)];
       pending=null;show(entry);
     }catch{
       if(signal.aborted||s.aborted)return;
       pending=null;
       loading.textContent='3D недоступно. Нажмите «3D» ещё раз или откройте иллюстрацию.';
     }
   })();
 }
 const interact=()=>{stop();pause()};
 mesh.addEventListener('keydown',e=>{e.stopPropagation();interact()});
 mesh.addEventListener('pointerdown',interact);
 mesh.addEventListener('wheel',interact,{passive:true});
 home.onclick=()=>{interact();reset()};
 three.onclick=()=>{interact();active=true;update()};
 two.onclick=()=>{interact();active=false;update()};
 turn.onclick=()=>{
   if(frame){stop();return}
   if(!shown)return;
   pause();
   turn.setAttribute('aria-pressed','true');
   turn.title='Остановить вращение';
   turn.setAttribute('aria-label',turn.title);
   const started=performance.now();
   let prev=0;
   function step(now){
     const t=Math.min(1,(now-started)/6000),angle=(1-Math.cos(Math.PI*t))*Math.PI;
     viewer.turn(angle-prev);prev=angle;
     if(t>=1)stop();else frame=requestAnimationFrame(step);
   }
   frame=requestAnimationFrame(step);
 };
 signal.addEventListener('abort',()=>{
   cancel();cache=[];if(shown)dye(hero);shown=null;viewer.destroy();wrap.remove();
   box.classList.remove('hasSpin','showsSpin');
 },{once:true});
 return next=>{if(!signal.aborted){scene=next;active=false;update()}};
}
