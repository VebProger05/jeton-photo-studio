import {renderPlot} from './plots.mjs?v=studio9';
import {markHelmet} from './mishutka.mjs?v=studio8';
import {limit,outfit} from './data.mjs?v=studio12';
import {cachedFace,cachedStory} from './faces.mjs?v=studio7';
import {analyze} from '../portrait.mjs?v=north2';
import {storyIndex,storyActor,storyPortrait,suitTones,storyTile} from './story-art.mjs?v=studio8';

// [centre of helmet, top, width, chin, soles], local to each transparent illustration.
const dims={cross:[335,8,218,274,1530],hips:[301,14,166,209,1221],hello:[317,14,166,209,1222],tablet:[285,9,170,212,1234],hammer:[301,10,170,211,1234],weld:[314,6,175,216,1248],cook:[307,9,144,216,1248]};
const faces=[null,[326,23,464,590],[301,22,464,590],[326,18,466,592],[300,10,465,596],...Array(45).fill([326,23,464,590])];
const images=new Map(),actors=new Map();
export const surface=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
export function get(id){
 if(!images.has(id)){
   const p=new Promise((ok,no)=>{
     const i=new Image();
     i.onload=()=>{
       if(id!=='bear')return ok(i);
       const bear=surface(i.width,i.height),c=bear.getContext('2d');
       c.drawImage(i,0,0);markHelmet(c,false);ok(bear);
     };
     i.onerror=()=>no(Error('Не удалось открыть иллюстрацию. Обновите страницу.'));
     i.src=new URL('art/'+id+'.webp',import.meta.url).href;
   });
   images.set(id,p);p.catch(()=>images.delete(id));
 }
 return images.get(id);
}
export function encode(p){
 let s='';
 for(let j=0;j<p.pixels.length;j+=8192)s+=String.fromCharCode(...p.pixels.subarray(j,j+8192));
 return {rgba:btoa(s),points:p.points,dx:0,dy:0,zoom:100};
}
export const decode=p=>({points:p.points,pixels:Uint8ClampedArray.from(atob(p.rgba),c=>c.charCodeAt(0))});
export function patch(photo){
 const {points,pixels}=decode(photo),crop=surface(256),ctx=crop.getContext('2d');
 ctx.putImageData(new ImageData(pixels,256,256),0,0);
 const mask=surface(256),m=mask.getContext('2d');
 m.filter='blur(4px)';m.beginPath();
 for(const idx of [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]){
   const [x,y]=points[idx];m.lineTo(x,256-y);
 }
 m.closePath();m.fill();ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
 return crop;
}
function placePhoto(c,p){
 const pts=p.points,ox=(pts[234][0]+pts[454][0])/2,top=256-pts[10][1],end=256-pts[152][1];
 const sx=310/(pts[454][0]-pts[234][0])*p.zoom*.01,sy=402/(end-top)*p.zoom*.01;
 c.save();c.beginPath();c.moveTo(157,267);c.quadraticCurveTo(312,195,492,263);c.bezierCurveTo(500,425,463,586,335,590);c.bezierCurveTo(201,589,169,468,157,267);c.clip();
 c.translate(326+p.dx,383+p.dy);c.scale(sx,sy);c.drawImage(patch(p),-ox,-(top+end)*.5);c.restore();
}
export async function sampleStory(i){
 const img=await storyTile(i),[cx,top,width]=storyPortrait(i===24?'hug':'story'+i,img),tile=surface(512),c=tile.getContext('2d');
 const cy=top+width*.665;
 const stored=await cachedStory(i,img,cx,cy,width);if(stored)return stored;
 for(const ratio of [1.86,1.38]){
   const span=width*ratio;
   c.fillStyle='#e4e7ec';c.fillRect(0,0,512,512);
   c.imageSmoothingQuality='high';
   c.drawImage(img,cx-span/2,cy-span/2,span,span,0,0,512,512);
   try{
     const src=await analyze(tile),p=src.points;
     if(p[10][1]-p[152][1]>80&&p[454][0]-p[234][0]>59&&p[263][0]-p[33][0]>32)return src;
   }catch(error){if(!/лицо|портрет|черты/i.test(error.message))throw error}
 }
 throw Error('Не удалось выделить лицо персонажа.');
}
export async function sampleFace(n){
 const img=await get('person'+n),canvas=surface(512),c=canvas.getContext('2d');
 c.fillStyle='#dae4ea';c.fillRect(0,0,512,512);c.drawImage(img,0,0,512,512);
 const stored=await cachedFace(n,canvas);if(stored)return stored;
 try{return await analyze(canvas)}catch(e){
   const larger=surface(512),q=larger.getContext('2d');q.drawImage(canvas,43,121,426,391,0,0,512,512);
   return analyze(larger);
 }
}
export async function detect(img){
 const w=img.width,h=img.height;
 try{return await analyze(img)}catch(e){
   if(!/лицо|портрет|черты/i.test(e.message))throw Error('Не удалось загрузить модель распознавания. Проверьте соединение и повторите попытку.');
   for(const span of [.53,.33,.22]){
     const a=Math.floor(Math.min(h*span,w)),c=surface(Math.min(a,1000));
     c.getContext('2d').drawImage(img,(w-a)/2,0,a,a,0,0,c.width,c.height);
     try{return await analyze(c)}catch{}
   }
   throw Error('Лицо не найдено. Выберите чёткий портрет анфас или обрежьте фото до плеч.');
 }
}
function recolor(ctx,h,meta){
 const [cx,top,hw,chin]=meta,cook=h.pose==='cook';
 const dye=outfit(h.pose)==='winter'?h.tint:0,hard=cook?0:h.hat;
 if(!dye&&!hard)return;
 const w=ctx.canvas.width,H=dye?ctx.canvas.height:Math.ceil(chin*.57);
 const a=ctx.getImageData(0,0,w,H),d=a.data;
 const paint=suitTones[dye];
 const cap=[null,[1.25,1.29,1.34],[1.57,1.28,.11],[.19,.66,1.29],[1.27,.22,.15]][hard];
 for(let i=0;i<d.length;i+=4){
   if(d[i+3]<12)continue;
   const y=Math.floor(i/4/w),x=i/4%w,r=d[i],g=d[i+1],b=d[i+2];
   const helmet=cap&&y<top+(chin-top)*(h.face>=5&&!h.photo?.29+.13*Math.pow((x-cx)/(.5*hw),2):.37+.15*Math.pow((x-cx)/(.5*hw),2))&&Math.abs(cx-x)<hw*.54;
   const t=helmet?limit((r-b-23)/51,0,1):dye&&y>chin*.72?limit((b-r-5)/23,0,1)*limit((b-g)/7,0,1):0;
   if(!t)continue;
   const rgb=helmet?cap:paint,l=helmet?.48*r+.44*g+.08*b:.16*r+.54*g+.3*b;
   for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-t)+t*(l*rgb[k]+Math.max(0,l-172)*Math.max(0,1-rgb[k])*2);
 }
 ctx.putImageData(a,0,0);
}
// Remove only the head. Keep the edge of the hood and reconstruct the narrow
// strip of shadow and neck behind the replacement jaw before drawing it.
function neck(c,x,w,chin,leather){
 c.save();c.translate(x,chin);c.scale(w,w);
 c.beginPath();c.moveTo(-.56,-1.7);c.lineTo(.56,-1.7);
 c.lineTo(.56,-.53);c.lineTo(.41,-.44);c.lineTo(.39,-.29);
 c.bezierCurveTo(.37,-.11,.23,.025,0,.025);
 c.bezierCurveTo(-.23,.025,-.37,-.11,-.39,-.29);
 c.lineTo(-.41,-.44);c.lineTo(-.56,-.53);c.closePath();
 c.globalCompositeOperation='destination-out';c.fill();c.globalCompositeOperation='source-over';
 c.clip();
 const edge=leather?-.178:-.252;
 const shadow=c.createLinearGradient(0,edge,0,.03);
 shadow.addColorStop(0,leather?'#251914':'#191820');shadow.addColorStop(.64,leather?'#34231d':'#28212a');shadow.addColorStop(1,'#181318');c.fillStyle=shadow;
 c.fillRect(-.44,edge,.88,.4);
 const skin=c.createLinearGradient(0,-.17,0,.035);skin.addColorStop(0,'#45261e');skin.addColorStop(.6,'#5a3527');skin.addColorStop(1,'#794d39');
 c.fillStyle=skin;c.fillRect(-.283,-.2,.579,.285);
 c.restore();
}
export async function build(h){
 if(storyIndex(h.pose)>=0){
   if(!h.photo&&!h.face)return storyActor(h);
   const id=h.photo?1:h.face,head=await get('person'+id);
   const src=surface(627),ctx=src.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(head,0,0);if(h.photo)placePhoto(ctx,h.photo);
   return storyActor(h,src,faces[id][0]);
 }
 const img=await get(h.pose),a=surface(img.width,img.height),c=a.getContext('2d',{willReadFrequently:!!(h.tint||h.hat)}),meta=dims[h.pose];
 c.imageSmoothingQuality='high';c.drawImage(img,0,0);
 if(h.face||h.photo){
   const id=h.photo?1:h.face,head=await get('person'+id),[mx,t,width,end]=faces[id],[x,y,w,bottom]=meta,isChef=h.pose==='cook';
   const buffer=surface(627),bc=buffer.getContext('2d');bc.drawImage(head,0,0);if(h.photo)placePhoto(bc,h.photo);
   const sx=w*(isChef?1.20:1.03)/width,sy=(bottom-y+3)/(end-t)*(isChef?1.196:1);
   c.save();
   if(isChef){
     c.beginPath();c.moveTo(x-w*.47,y+79);c.quadraticCurveTo(x,y+34,x+w*.47,y+79);c.lineTo(x+w*.47,bottom+3);c.lineTo(x-w*.47,bottom+3);c.closePath();c.clip();
   }else{
     neck(c,x,w,bottom,h.pose==='weld');
   }
   c.drawImage(buffer,x-mx*sx,bottom+3-end*sy,627*sx,627*sy);c.restore();
 }
 recolor(c,h,meta);return a;
}
let qid=0;
const ids=new WeakMap();
const uploads=new Map();
function raster(src){
 if(!uploads.has(src)){
   if(uploads.size>=6)uploads.delete(uploads.keys().next().value);
   const load=new Promise((ok,no)=>{
     const image=new Image();
     image.onload=()=>image.width*image.height<=5e6?ok(image):no(Error('Уменьшите размер изображения.'));
     image.onerror=()=>no(Error('Не удалось прочитать фотографию.'));
     image.src=src;
   });
   uploads.set(src,load);load.catch(()=>uploads.delete(src));
 }
 return uploads.get(src);
}
export const getBackground=h=>h.background?raster(h.background):get(h.place);
export function actor(h){
 if(h.cutout)return raster(h.cutout).then(img=>{
   const a=surface(img.width,img.height);a.getContext('2d').drawImage(img,0,0);return a;
 });
 if(h.photo&&!ids.has(h.photo))ids.set(h.photo,++qid);
 const key=[h.pose,h.face,h.tint,h.hat,h.company,ids.get(h.photo)].join('/');
 if(!actors.has(key)){
   if(actors.size>=10)actors.delete(actors.keys().next().value);
   const p=build(h);actors.set(key,p);p.catch(()=>actors.delete(key));
 }
 return actors.get(key);
}
export async function resources(h){
 const cast=[h,...h.group];
 const [bg,inset,...bodies]=await Promise.all([getBackground(h),h.plot==='own'&&h.plotImage?raster(h.plotImage):null,...cast.map(actor)]);
 return {bg,bodies,cast,inset};
}
export function backdrop(c,img,w,H){
 const k=img.src?.startsWith('data:image/')?img.width/img.height:limit(w/H,1.24,1.73),bw=Math.max(w,H*k),bh=Math.max(H,w/k);
 const offset=img.src?.includes('taiga.webp')?1:.5;
 c.drawImage(img,(w-bw)*offset,(H-bh)*.55,bw,bh);
}
export function draw(canvas,res,{top=0,bottom=0,right=0,zoom=1,px=0,py=0}={}){
 const w=canvas.width,H=canvas.height,c=canvas.getContext('2d',{alpha:false}),{bg,bodies,cast}=res;
 c.imageSmoothingQuality='high';backdrop(c,bg,w,H);
 const n=bodies.length,stories=cast.map(h=>!!h.cutout||storyIndex(h.pose)>=0),collection=stories.some(Boolean);
 // Only the editor reserves a margin for the assistant. Keep the hero
 // centred when it already fits, and leave exports at the original scale.
 const area=w-right;
 const room=cast[0].mascot&&cast[0].pose!=='hug'?area-Math.min(area*.22,(H-top-bottom)*.35):area;
 if(res.inset){
  const pic=res.inset,scale=Math.min(area*.28/pic.width,(H-top-bottom)*.32/pic.height);
  const pw=pic.width*scale,ph=pic.height*scale,pad=Math.max(2,Math.round(Math.min(area,H)*.009));
  c.save();c.translate(area*.044+pw/2,top+ph/2+(H-top-bottom)*.095);c.rotate(-.056);
  c.shadowColor='#12334f55';c.shadowBlur=pad*2;c.shadowOffsetY=pad;
  c.fillStyle='white';c.fillRect(-pw/2-pad,-ph/2-pad,pw+pad*2,ph+pad*2);
  c.shadowColor='transparent';c.drawImage(pic,-pw/2,-ph/2,pw,ph);c.restore();
 }
 const order=n===3?[1,0,2]:n===2?[0,1]:[0];
 const widths=bodies.map((a,i)=>(stories[i]?a.width/a.height:.47)*(i?.90:1));
 const width=widths.reduce((a,b)=>a+b,0),base=Math.max(1,Math.min(H-top-bottom,room*(collection?.94/width:n===3?.71:n===2?1.04:1.87)));
 const center=H-bottom-(H-top-bottom-base)*.35;
 const half=collection?width/2:n===3?.64:n===2?.46:.22;
 const cxRoom=room/2+(right?Math.max(0,Math.min(right/2,room/2-base*half)):0);
 for(let i=n-1;i>=0;i--){
   const a=bodies[i],[cx,t,,,foot]=stories[i]?[a.width/2,0,0,0,a.height]:dims[cast[i].pose];
   const z=base*zoom*(i?.90:1),s=z/(foot-t);
   const dist=base*zoom*(n===3?.41:.222);
   const left=order.slice(0,order.indexOf(i)).reduce((a,k)=>a+widths[k],0);
   const offset=collection?(left+widths[i]/2-width/2)*base*zoom:(n===3?(!i?0:i===1?-1:1):n===2?(i?1:-1):0)*dist;
   const x=cxRoom+offset+px*w;
   const y=center-(i?base*.022:0)+py*H+(zoom-1)*base*.75;
   c.save();c.translate(x,y-z*(stories[i]?.018:0));c.scale(stories[i]?s*a.width*.6:z*.29,z*.042);
   const g=c.createRadialGradient(0,0,.02,0,0,1);g.addColorStop(0,'#111d35a6');g.addColorStop(.53,'#142b4d57');g.addColorStop(1,'#23364900');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
   const frame={x,y,w:Math.min(room,z*1.22),h:z,pose:cast[i].pose};
   if(!i)renderPlot(c,cast[i].plot,'back',frame);
   c.drawImage(a,x-cx*s,y-foot*s,a.width*s,a.height*s);
   if(!i)renderPlot(c,cast[i].plot,'front',frame);
   if(!i&&n===1){
     const label=(cast[i].standName||cast[i].name||'').trim();
     if(label)nameplate(c,x,y,z,label,stories[i]?a.width/a.height:.56);
   }
 }
 const size=Math.min(area*.255,base*.47)*zoom;
 const edge=cxRoom+base*zoom*half;
 return {x:Math.min(area-.42*size,edge+size*.31)+px*w,y:center+py*H+(zoom-1)*base*.75+size*.025,size};
}
export async function thumb(h){
 const c=surface(296),ctx=c.getContext('2d'),a=await actor(h),b=await getBackground(h);
 if(h.cutout){
   backdrop(ctx,b,296,296);const k=Math.min(288/a.width,288/a.height);
   ctx.drawImage(a,(296-a.width*k)/2,(296-a.height*k)/2,a.width*k,a.height*k);
   return c.toDataURL('image/webp',.9);
 }
 const [x,t,w]=dims[h.pose]||storyPortrait(h.pose,a);
 backdrop(ctx,b,296,296);const s=296/(w*2.15);
 ctx.drawImage(a,148-x*s,9-t*s,a.width*s,a.height*s);return c.toDataURL('image/webp',.86);
}
export const png=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Не удалось сохранить изображение.')),'image/png'));

// Text remains live on the illustration and on printable previews.
function nameplate(c,x,y,z,label,ratio){
 c.save();
 const width=z*Math.min(.94,Math.max(.49,ratio*.89)),height=z*.069;
 c.translate(x,y-height*.36);
 const fill=c.createLinearGradient(-width/2,0,width/2,0);
 fill.addColorStop(0,'#0d1e34');fill.addColorStop(.24,'#243954');fill.addColorStop(.86,'#12253b');fill.addColorStop(1,'#0c1829');
 c.beginPath();c.roundRect(-width/2,-height/2,width,height,height*.14);c.fillStyle=fill;
 c.shadowColor='#182b4c66';c.shadowBlur=.02*z;c.shadowOffsetY=.008*z;c.fill();c.shadowColor='transparent';
 const gold=c.createLinearGradient(0,-height*.5,0,height*.44);
 gold.addColorStop(0,'#e1b665');gold.addColorStop(.38,'#fff2c7');gold.addColorStop(1,'#d7a956');
 c.fillStyle=gold;c.fillRect(-width*.49,-height*.5,width*.98,height*.055);
 c.font='800 '+(height*.67)+'px Manrope,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(c.measureText(label).width>width*1.16){
   const chars=Array.from(label),mid=chars.length/2;
   const br=chars.map((ch,i)=>(' -–'.includes(ch)?i+1:0)).filter(i=>i>mid*.55&&i<mid*1.45)
     .sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0]||Math.ceil(mid);
   c.font='750 '+height*.42+'px Manrope,Arial,sans-serif';
   c.fillText(chars.slice(0,br).join('').trim(),0,-height*.19,width*.92);
   c.fillText(chars.slice(br).join('').trim(),0,height*.26,width*.92);
 }else c.fillText(label,0,height*.04,width*.90);
 c.restore();
}
