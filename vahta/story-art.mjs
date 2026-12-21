import {markHelmet} from './mishutka.mjs?v=studio7';
// Source coordinates in the original sheets. Entries are:
// crop, portrait (cx,cy,w,h,roll,yaw), helmet (cx,cy,w,h,roll),
// and the fabric and helmet emblems to neutralise for other colourways.
const frames=[
 [[58,115,907,1361],[529,217,116,120,-10,.19],null,[[633,405,83,47,11],[338,333,58,42,-15]]],
 [[575,3,963,509],[733,69,57,60,-13,.18],[719,35,89,42,-19],[[779,139,39,20,7],[649,126,22,19]]],
 [[1068,24,1470,509],[1264,86,65,74,17,.07],[1404,277,92,63,-2],[[1299,151,41,18,4],[1163,142,23,20],[1419,281,42,28,0,1]]],
 [[85,512,472,1015],[282,601,65,64,18,.09],[286,548,97,52,18],[[309,660,32,17,11],[184,640,23,19],[305,554,42,29,14,1]]],
 [[570,512,961,1016],[808,596,46,56,12,.14],null,[[712,620,23,25]]],
 [[1050,512,1484,1016],[1256,578,63,63,-16,.13],null,[[1311,651,34,15,5],[1174,654,26,21]]],
 [[120,129,411,657],[267,195,57,59,-3,.08],[262,156,81,42,-9],[[306,280,41,23,9],[181,260,20,17],[272,154,43,18,7,1]]],
 [[614,129,902,657],[749,196,56,57,-4,.11],[745,158,82,41,-11],[[780,285,23,14],[673,273,19,20],[752,154,39,21,5,1]]],
 [[1105,130,1396,657],[1237,193,55,58,-6,.15],[1230,155,80,40,-13],[[1280,272,37,20,7],[1162,265,19,19],[1240,151,33,16,0,1]]],
 [[50,710,464,1181],[242,789,62,60,-1,.14],[240,741,95,51,-7],[[254,883,21,17,-8],[170,858,22,21],[255,741,41,21,4,1]]],
 [[615,658,905,1179],[762,713,54,55,-4,.12],[757,679,76,36,-10],[[788,794,45,19,4],[848,796,13,20],[764,675,35,17,1,1]]],
 [[1111,658,1416,1179],[1249,714,54,58,-6,.1],[1243,679,80,38,-13],[[1288,786,35,16,3],[1195,777,17,18],[1254,674,39,18,2,1]]],
 [[143,102,581,639],[326,157,55,53,-15,.17],null,[[364,241,30,21],[249,217,24,18,-9]]],
 [[850,114,1327,639],[1116,175,70,65,-14,.17],null,[[1154,266,48,27,7],[1028,241,28,23]]],
 [[140,646,591,1264],[359,723,59,60,-9,.16],[350,685,81,44,-21],[[405,798,42,22,10],[279,796,20,20],[366,676,30,19,-18,1],[374,837,26,28,0,1]]],
 [[874,651,1332,1266],[1047,696,59,60,-11,.15],[997,837,91,65,-23],[[1101,788,46,25,12],[966,770,27,21,-12],[1008,840,40,31,-21,1]]],
 [[48,7,380,484],[181,67,51,57,-6,.1],[176,31,78,41,-12],[[210,139,36,19,9],[102,123,21,17,-18],[189,28,37,18,2,1]]],
 [[400,77,758,483],[569,152,53,51,19,.17],[570,108,85,47,15],[[558,218,21,14],[491,196,22,22],[592,116,30,24,10,1]]],
 [[788,27,1126,484],[943,95,67,68,-8,.14],[934,56,81,45,-19],[[992,157,40,18],[860,162,21,19],[945,49,37,19,-3,1]]],
 [[1172,30,1529,484],[1334,108,58,50,-5,.16],[1331,62,87,48,-9],[[1329,169,25,13,-20],[1248,151,21,20],[1346,59,36,21,0,1]]],
 [[22,514,381,1002],[188,576,53,52,-6,.13],[182,541,75,39,-16],[[220,649,27,18,11],[125,638,19,19],[192,535,35,18,-1,1]]],
 [[405,513,742,1002],[506,573,54,57,-9,.15],[500,542,74,38,-17],[[549,640,34,17,-4],[447,635,16,18],[507,534,35,17,-2,1]]],
 [[766,516,1136,1001],[930,650,64,65,-19,.19],[912,608,96,53,-22],[[868,711,22,22,-17],[928,599,42,22,-10,1]]],
 [[1159,522,1517,1002],[1345,596,57,51,-5,.16],[1343,551,78,45,-5],[[1341,663,42,21,16],[1245,594,20,18,-24],[1360,553,35,21,4,1]]],
 [[0,0,1074,1465],[423,193,159,157,0,.015],[422,67,235,125,0],[[428,87,60,52,0,1]]]
];
const tiles=new Map(),sheets=new Map();
const clamp=t=>Math.max(0,Math.min(1,t));
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const angle=deg=>deg*Math.PI/180;
export const storyIndex=pose=>pose==='hug'||pose==='story24'?24:/^story(?:[0-9]|1[0-9]|2[0-3])$/.test(pose)?Number(pose.slice(5)):-1;
function load(i){
 const id=i===24?'hug':i===0?'large':'set'+(i<6?1:i<12?2:i<16?3:4);
 if(!sheets.has(id)){
  const p=new Promise((ok,no)=>{
   const img=new Image();
   img.onload=()=>ok(img);
   img.onerror=()=>no(Error('Не удалось загрузить сюжет. Обновите страницу.'));
   img.src=new URL('art/'+id+'.webp',import.meta.url).href;
  });
  sheets.set(id,p);p.catch(()=>sheets.delete(id));
 }
 return sheets.get(id);
}

// Measure against edge-connected studio white. A guard inside the helmet
// preserves near-white highlights, even when the source is heavily compressed.
function isolate(c,i){
 const {width:w,height:h}=c.canvas,im=c.getImageData(0,0,w,h),d=im.data,N=w*h;
 const [[x0,y0],,hat]=frames[i],seen=new Uint8Array(N),queue=new Int32Array(N);
 let n=0;
 if(hat){
  const [cx,cy,W,H,a]=hat,t=angle(a),co=Math.cos(t),si=Math.sin(t);
  for(let y=Math.max(0,Math.floor(cy-y0-H));y<Math.min(h,cy-y0+H);y++){
   for(let x=Math.max(0,Math.floor(cx-x0-W));x<Math.min(w,cx-x0+W);x++){
    const X=x+x0-cx,Y=y+y0-cy,u=(X*co+Y*si)/W,v=(Y*co-X*si)/H;
    if(u*u*6.7+v*v*4.7<.83&&v>-.29)seen[x+y*w]=2;
   }
  }
 }
 // Guide the rounded crowns on the original low-contrast white backdrops.
 const crown=[null,[716,13],[1402,248],[287,518],null,null,
 [259,138],[743,140],[1228,139],[237,718],[757,662],[1244,662],
 null,null,[350,665],[992,805],[175,14],[567,85],[932,35],
 [1329,39],[181,521],[498,522],[908,582],[1341,531]][i];
 if(crown&&hat){
  const [cx,cy]=crown,r=hat[2]*.39;
  for(let y=0;y<Math.floor(r);y++){
   const half=Math.floor(Math.sqrt(y*(2*r-y)));
   const px=(cy+y-y0)*w+cx-x0;
   seen.fill(2,px-half,px+half+1);
  }
 }
 if(i===0||i===15){
  const [cx,cy,rx,ry]=i===0?[681,1098,150,39]:[1242,1071,49,13];
  for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1)seen[(y-y0)*w+x-x0]=2;
 }
 function add(k){
  if(seen[k])return;
  const j=k*4,threshold=k>N*.91?225:245;
  if(Math.min(d[j],d[j+1],d[j+2])<threshold)return;
  seen[k]=1;queue[n++]=k;
 }
 for(let x=0;x<w;x++){add(x);add(N-w+x)}
 for(let y=0;y<N;y+=w){add(y);add(y+w-1)}
 // Enclosed gaps underneath bent arms, tools and between the legs.
 const gaps=[
 [[438,1080],[664,637]],[[798,257],[702,349],[699,382],[795,347],[890,386]],[[1357,383],[1358,433],[1176,377],[1270,371],[1267,431],[1176,440]],[[189,916],[187,881]],[[725,886]],[],
 [[196,329],[263,471],[268,522],[326,334]],[[747,548],[748,470]],[[1304,420],[1305,410],[1308,428],[1236,539],[1236,467]],[[270,978],[117,1108]],[[777,1074],[803,1019]],[[1257,1041],[1254,992]],
 [[422,314],[301,465]],[],[],[[1021,1080],[1141,947],[1192,964],[1106,1136],[1112,1056]],
 [[235,344],[115,180]],[[576,241],[565,287],[648,404],[457,414]],[],[[1363,130],[1363,220],[1362,343],[1463,346],[1255,357]],
 [[257,841],[156,879],[121,766]],[[594,870],[637,673],[493,874],[587,816]],[[1003,872],[1002,712],[831,937]],[[1295,846],[1256,836],[1353,824],[1359,846]]
 ][i];
 for(const [x,y] of gaps)add((y-y0)*w+x-x0);
 for(let j=0;j<n;j++){
  const k=queue[j];d[k*4+3]=0;
  if(k>=w)add(k-w);if(k<N-w)add(k+w);
  if(k%w)add(k-1);if(k%w!==w-1)add(k+1);
 }
 // Decontaminate edge pixels against white paper, keeping original shading.
 const nearby=new Uint8Array(N),base=new Uint8Array(N);
 for(let k=0;k<N;k++)base[k]=Math.min(d[k*4],d[k*4+1],d[k*4+2]);
 for(let k=w+1;k<N-w-1;k++){
  if(!seen[k]&&(seen[k-1]===1||seen[k+1]===1||seen[k-w]===1||seen[k+w]===1)){
   for(let j=k-3*w;j<=k+3*w;j+=w)nearby.fill(1,Math.max(0,j-3),Math.max(0,j+4));
  }
 }
 for(let k=0;k<N;k++){
  if(!nearby[k]||seen[k])continue;
  const j=4*k,lo=Math.min(d[j],d[j+1],d[j+2]);
  if(lo<65)continue;
  let min=186;
  for(let l=k-2*w;l<=k+2*w;l+=w){
   for(let m=l-2;m<=l+2;m++)if(m>=0&&m<N&&seen[m]!==1){
    min=Math.min(min,base[m]);
   }
  }
  const op=clamp((247-lo)/(246-Math.min(214,min+19)));
  if(op>.01)for(let z=0;z<3;z++)d[j+z]=255-(255-d[j+z])/op;
  d[j+3]=255*op;
 }
 const crevices={
  1:[[797,262,7,10],[700,346,8,12]],
  6:[[264,469,10,16]],7:[[751,472,9,15]],
  8:[[1306,421,7,30],[1236,464,9,14]],
  10:[[764,970,8,11],[831,930,5,20]],11:[[1257,984,8,13]],
  19:[[1411,376,5,31]]
 };
 // Tiny enclosed openings can be too soft to seed a flood at native scale.
 for(const [cx,cy,rx,ry] of crevices[i]||[]){
  for(let y=cy-ry;y<=cy+ry;y++)for(let x=cx-rx;x<=cx+rx;x++){
   const k=(y-y0)*w+(x-x0);d[4*k+3]*=clamp((210-base[k])/128);
  }
 }
 c.putImageData(im,0,0);
}
export async function storyTile(i){
 if(!Number.isInteger(i)||!frames[i])throw Error('Выберите сюжет из каталога.');
 if(!tiles.has(i)){
  const task=(async()=>{
   const img=await load(i),[[x,y,r,b]]=frames[i],w=r-x,h=b-y;
   const tile=canvas(w,h),ctx=tile.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(img,x,y,w,h,0,0,w,h);if(i===24)markHelmet(ctx,true);else isolate(ctx,i);return tile;
  })();
  tiles.set(i,task);task.catch(()=>tiles.delete(i));
 }
 return tiles.get(i);
}

// These transforms operate in a prop's local frame, leaving the hands and face alone.
function region(d,w,h,x0,y0,[cx,cy,W,H,a=0],fn){
 const t=angle(a),co=Math.cos(t),si=Math.sin(t),r=Math.ceil(Math.hypot(W,H)*.55);
 for(let y=Math.max(y0,cy-r);y<Math.min(y0+h,cy+r);y++){
  for(let x=Math.max(x0,cx-r);x<Math.min(x0+w,cx+r);x++){
   const u=((x-cx)*co+(y-cy)*si)/W,v=((y-cy)*co-(x-cx)*si)/H;
   const j=((y-y0)*w+x-x0)*4;
   if(d[j+3]&&Math.abs(u)<.55&&Math.abs(v)<.55)fn(j,u,v);
  }
 }
}
const hardHats=[[1.14,.52,.07],null,[1.12,.84,.08],[.13,.35,.77],[.96,.13,.11]];
const monograms={gsp:"ГСП",rosneft:'РН',surgut:'СНГ',lukoil:'ЛК',novatek:'НТ',gazneft:'ГПН',transgas:'ТГ',transneft:'ТН'};
export const suitTones=[null,[2.94,1.15,.18],[.54,1.32,1.16],[.84,.91,1.02],[2.46,.42,.46],[3.04,2.19,.21],[.16,1.73,1.83]];
// The two jackets in the hug share identical dyes in the source image.
// A silhouette follows the cub's lifted sleeve, waist and both legs, keeping
// the worker's hand and the arm behind the shoulder outside the mask.
let cubMask;
function cubAlpha(w,h){
 if(!cubMask){
  const c=canvas(w,h).getContext('2d',{willReadFrequently:true});
  c.translate(390,265);
  c.fill(new Path2D(`
   M304 -15 L235 75 Q185 56 165 114 L169 177
   Q125 255 185 306 L173 311 Q152 305 130 323 L119 395
   Q88 358 48 360 L43 376 L19 380 L14 405 L4 410 L5 460
   L30 482 L77 495 Q76 507 104 517 Q125 538 147 544
   L142 577 L136 594 L131 643 L140 654 L140 697
   L149 721 L149 743 L154 763 L150 814 L167 843
   L153 944 L173 990 L164 1093 L570 1093 L570 489
   L446 465 Q413 440 443 345 Q450 319 427 321
   Q453 296 455 268 L476 242 L477 225 L561 214 L560 -15 Z`));
  cubMask=c.getImageData(0,0,w,h).data;
 }
 return cubMask;
}
function dress(c,i,h){
 const [[x0,y0],,hat,marks]=frames[i],{width:w,height:H}=c.canvas;
 const tint=suitTones[h.tint],tone=hardHats[h.hat],clean=h.company!=='gazprom';
 if(!clean&&!tint&&(!hat||!tone))return;
 const image=c.getImageData(0,0,w,H),d=image.data;
 if(clean)for(const m of marks){
  const pale=m[5],target=pale?[225,225,227]:m[2]<29?[49,89,153]:[30,63,131];
  region(d,w,H,x0,y0,m,(j,u,v)=>{
   const edge=clamp((.54-Math.max(Math.abs(u),Math.abs(v)))*11);
   const t=edge*(pale?clamp((d[j+2]-d[j])/13):1);
   for(let k=0;k<3;k++)d[j+k]+=t*(target[k]-d[j+k]);
  });
 }
 if(tint){
  const shield=i===24?cubAlpha(w,H):null;
  for(let j=0;j<d.length;j+=4){
   if(!d[j+3]||shield?.[j+3]===255)continue;
   const [r,g,b]=[d[j],d[j+1],d[j+2]],diff=b-r;
   if(diff<9||b-g<6)continue;
   const t=(shield?1-shield[j+3]/255:1)*clamp((diff-9)/29)*clamp((b-g-6)/12)*clamp((.82*b-r)/(.18*b)),l=.16*r+.54*g+.30*b;
   for(let k=0;k<3;k++){
    let channel=tint[k];
    const v=l<80?l*channel:80*channel+(l-80)*(255-80*channel)/175;
    d[j+k]+=t*(v-d[j+k]);
   }
  }
 }
 if(hat&&tone){
  region(d,w,H,x0,y0,hat,(j,u,v)=>{
   if(i===1&&Math.hypot(j/4%w+x0-747,Math.floor(j/4/w)+y0-22)<14)return;
   const lum=.25*d[j]+.5*d[j+1]+.25*d[j+2];
   const t=clamp((lum-85)/63)*clamp((.55-v)*18)*clamp(1-(d[j]-d[j+2]-7)/12);
   for(let k=0;k<3;k++)d[j+k]+=t*(lum*tone[k]+Math.max(0,lum-240)*1.8-d[j+k]);
  });
 }
 c.putImageData(image,0,0);
 const initials=monograms[h.company];
 if(clean&&typeof initials==='string'){
  c.save();c.globalCompositeOperation='source-atop';
  c.textAlign='center';c.textBaseline='middle';
  for(const [cx,cy,W,HH,a=0,pale] of marks){
   c.save();c.translate(cx-x0,cy-y0);c.rotate(angle(a));
   c.fillStyle=pale&&h.hat===1||(!pale&&h.tint===5)?'#163254dd':'#ffffffef';
   c.font='800 '+Math.round(Math.min(HH*.72,W*.52))+'px Manrope,Arial,sans-serif';
   c.fillText(initials,0,0,W*.81);c.restore();
  }
  c.restore();
 }
}

// Project only the central face onto each turn and head inclination.
// The original hat, ear, outer cheek, silhouette and neck stay in the drawing.
function portrait(c,i,head,mx,scale,custom){
 const [[x0,y0],[cx,cy,W,H,a,yaw]]=frames[i];
 const size=Math.round(W*scale*1.88),ratio=size/627;
 const cropped=canvas(size,size),ctx=cropped.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';ctx.drawImage(head,0,0,size,size);
 const pixels=ctx.getImageData(0,0,size,size).data;
 const x=Math.max(0,Math.round(scale*(cx-x0-W))),y=Math.max(0,Math.round(scale*(cy-y0-H)));
 const w=Math.round(W*scale*2),h=Math.round(H*scale*2);
 const area=c.getImageData(x,y,w,h),d=area.data;
 const co=Math.cos(angle(a)),si=Math.sin(angle(a));
 for(let row=0;row<h;row++)for(let col=0;col<w;col++){
  const j=(row*w+col)*4;
  if(!d[j+3])continue;
  const X=(x+col+.5)/scale+x0-cx,Y=(y+row+.5)/scale+y0-cy;
  const v=(Y*co-X*si)/H,u=(X*co+Y*si)/W;
  const shape=Math.pow(Math.abs(u)*1.95,2.6)+Math.pow(Math.abs(v)*1.92,2.75);
  if(shape>=1)continue;
  const q=u-yaw*(1-4*u*u)*(.98-1.3*v*v);
  const px=(mx+q*311)*ratio,py=(custom?Math.max(225,380+v*377):396+v*338)*ratio,fx=px%1,fy=py%1;
  const k=(Math.floor(py)*size+Math.floor(px))*4;
  const t=clamp((1-shape)*2.3)*pixels[k+3]/255;
  const shade=1+.28*q-.2*v*v;
  for(let b=0;b<3;b++){
   const p=k+b,r=p+size*4;
   const value=(pixels[p]*(1-fx)+pixels[p+4]*fx)*(1-fy)+(pixels[r]*(1-fx)+pixels[r+4]*fx)*fy;
   d[j+b]+=t*(value*shade-d[j+b]);
  }
 }
 c.putImageData(area,x,y);
}
export async function storyActor(h,head,mx){
 const i=storyIndex(h.pose),tile=await storyTile(i);
 const scale=head&&i!==0&&i!==24?2:1;
 const a=canvas(tile.width,tile.height),c=a.getContext('2d',{willReadFrequently:true});
 c.drawImage(tile,0,0);dress(c,i,h);
 if(!head)return a;
 const out=scale===1?a:canvas(a.width*scale,a.height*scale);
 const ctx=out.getContext('2d',{willReadFrequently:true});
 if(scale!==1){ctx.imageSmoothingQuality='high';ctx.drawImage(a,0,0,out.width,out.height)}
 portrait(ctx,i,head,mx,scale,!!h.photo);return out;
}
export function storyPortrait(pose,image){
 const [[x,y,r],[cx,cy,w,h]]=frames[storyIndex(pose)],scale=image.width/(r-x);
 return [(cx-x)*scale,(cy-y-h)*scale,w*scale*1.52];
}

// All original illustrations face the same way. In their frontal 3D portrait,
// the far cheek can sample empty space or reflected light from the helmet.
// Reuse the visible cheek at the edge and feather into the base skin colour.
// This is for stock characters only. User photographs are not mirrored.
export function restoreStory(full){
 const {tex,weights,profile}=full;
 if(!tex||!weights)return full;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const p=y*256+x,j=p*4;
  if(!tex[j+3])continue;
  const rim=((x-128)/97)**2+((y-126)/113)**2;
  const fade=clamp((1.04-rim)*2.6);
  weights[p]*=fade*fade*(3-2*fade);
  if(x<=128)continue;
  const q=(y*256+256-x)*4;
  if(!tex[q+3])continue;
  const t=clamp((x-129)/42),blend=t*t*(3-2*t)*(profile?.98:.69);
  for(let k=0;k<3;k++)tex[j+k]+=blend*(tex[q+k]*.97-tex[j+k]);
 }
 return full;
}
