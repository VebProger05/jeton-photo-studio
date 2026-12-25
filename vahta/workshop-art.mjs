// The preview and all four exports share one description in millimetres.
// The CAD file separates the silhouette, lettering and ornamental contours.
export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const round=n=>Math.round(n*10000)/10000;
const polar=(x,y,a,b,n=96,phase=0)=>Array.from({length:n},(_,i)=>[x+a*Math.cos(phase+i*Math.PI*2/n),y+b*Math.sin(phase+i*Math.PI*2/n)]);
const corners=(x,y,w,h,r)=>[[x+w-r,y+r],[x+w-r,y+h-r],[x+r,y+h-r],[x+r,y+r]].flatMap(([cx,cy],i)=>Array.from({length:13},(_,j)=>[cx+r*Math.cos((i-1+j/12)*Math.PI/2),cy+r*Math.sin((i-1+j/12)*Math.PI/2)]));
const path=rings=>rings.map(line=>'M'+line.map(([x,y])=>round(x)+' '+round(y)).join('L')+'Z').join('');
const colors=['#123e67','#1a5a91','#52c2de','#eaf8ff','#ffd587'];
export function border(shape){
 switch(shape){
  case 'circle':return polar(50,50,50,50,160);
  case 'hex':return [[50,0],[100,22],[100,78],[50,100],[0,78],[0,22]];
  case 'shield':return [[0,0],[100,0],[100,45],[99,56],[96,65],[91,74],[84,81],[75,87],[50,100],[25,87],[16,81],[9,74],[4,65],[1,56],[0,45]];
  case 'tag':return corners(0,0,100,100,21);
  case 'badge':return corners(0,0,100,100,7);
  case 'pennant':return [[0,0],[100,50],[0,100]];
  case 'tail':return [[0,0],[100,0],[81,50],[100,100],[0,100]];
  case 'banner':return [[0,0],[100,0],[100,80],[50,100],[0,80]];
  default:return [[0,0],[100,0],[100,100],[0,100]];
 }
}
function motif(key){
 const inset=(p,c)=>[p,c];
 const star=(x,y,r,n)=>polar(x,y,r,r,2*n,-Math.PI/2).map(([u,v],i)=>i%2?[x+(u-x)*.36,y+(v-y)*.36]:[u,v]);
 switch(key){
 case 'summit':return [
  [polar(73,30,13,13,52),4],
  [[[0,84],[24,30],[36,47],[56,10],[100,84]],3],
  [[[9,84],[24,46],[26,56],[35,51],[20,84]],2],
  [[[36,84],[56,28],[62,52],[69,45],[92,84]],2],
  [[[17,84],[45,62],[37,79],[66,59],[78,74],[83,72],[92,84]],1],
  [[[0,90],[100,90],[74,94],[7,94]],4]
 ];
 case 'rose':return [
  [star(50,50,45,8),2],[star(50,50,50,4),3],
  [[[50,0],[50,50],[63,37]],4],[[[100,50],[50,50],[63,63]],4],
  [[[50,100],[50,50],[37,63]],4],[[[0,50],[50,50],[37,37]],4],[polar(50,50,6,6,24),0]
 ];
 case 'drill':return [
  [polar(80,24,13,13,48),4],
  [[[15,90],[43,13],[57,13],[85,90],[75,90],[50,20],[25,90]],3],
  ...[8,28,55,80].map((y,i)=>{const x=[36,31,20,9][i];return inset([[x,y],[100-x,y],[100-x,y+6],[x,y+6]],2)}),
  [[[29,82],[61,55],[39,27],[45,24],[71,56],[35,86]],3],
  [[[8,89],[92,89],[95,95],[5,95]],4]
 ];
 case 'pine':return [
  [polar(73,25,16,16,42),4],
  ...[[20,39,52,2],[80,43,48,2],[50,3,88,3]].map(([x,y,h,c])=>[[[x,y],[x-h*.23,y+h*.37],[x-7,y+h*.37],[x-h*.31,y+h*.68],[x-12,y+h*.68],[x-h*.39,91],[x+h*.39,91],[x+12,y+h*.68],[x+h*.31,y+h*.68],[x+7,y+h*.37],[x+h*.23,y+h*.37]],c]),
  [[[0,96],[100,96],[92,100],[8,100]],4]
 ];
 case 'star':return [[star(50,50,48,5),4],[star(50,50,35,5),0],[star(50,50,27,5),3]];
 default:return [];
 }
}
let glyphs;
export const loadGlyphs=()=>glyphs??=fetch(new URL('../assets/stencil-glyphs.json',import.meta.url)).then(r=>r.json()).catch(()=>null);
function wordPaths(line,font,x,y,w,h){
 const letters=Array.from(line,ch=>ch===' '?{width:.42,rings:[]}:font?.[ch]);
 if(!letters.length||letters.includes(undefined))return null;
 const width=letters.reduce((total,g)=>total+g.width+.14,-.14);
 const size=Math.min(w/width,h);
 let dx=x-size*width/2;
 return letters.flatMap(g=>{
  const parts=g.rings.map(ring=>ring.map(([u,v])=>[dx+size*u,y+(.5-v)*size]));
  dx+=size*(g.width+.14);return parts;
 });
}
export function design(isFlag,[shape,picture,title,legend],font){
 const {w,h,key}=shape,colorset=colors;
 const layers=[], outlines=[], words=[];
 const map=ring=>ring.map(([x,y])=>[x*w/100,y*h/100]);
 const put=(rings,fill,layer='MARK')=>{
  layers.push('<path fill-rule="evenodd" d="'+path(rings)+'" fill="'+fill+'"/>');
  if(layer)for(const line of rings)outlines.push([line,layer]);
 };
 const trim=border(key),hole=isFlag?null:polar(w*.5,h*.093,Math.min(w,h)*.038,Math.min(w,h)*.038,64);
 const frame=(factor,fill,layer=null)=>put([map(trim.map(([x,y])=>[50+(x-50)*factor,50+(y-50)*factor]))],fill,layer);
 frame(1,isFlag?'#123f68':'url(#rim)','CUT');
 if(!isFlag){
  frame(.972,'#665137');frame(.952,'url(#rim)');frame(.873,'#987849');
 }
 frame(isFlag?.994:.854,'url(#base)');
 if(hole){
  const ring=polar(w*.5,h*.093,Math.min(w,h)*.055,Math.min(w,h)*.055,64);
  put([ring],'url(#rim)',null);outlines.push([hole,'CUT']);
 }
 if(isFlag){
  put([[[0,0],[.025*w,.014*h],[.025*w,.986*h],[0,h]]],'#52c2de',null);
  if(!['pennant','banner'].includes(key))put([map([[0,94],[95,94],[100,100],[0,100]])],'#59c6dd',null);
 }
 const cx=({pennant:.28,tail:.424})[key]||.5;
 const area=({pennant:.39,tail:.62,circle:.708,hex:.75,shield:.676,banner:.79})[key]||.798;
 const hasImage=picture.key!=='blank',hasTitle=Boolean(title.line),hasMark=Boolean(legend?.line);
 const mid=key==='banner'?.43:key==='pennant'?.452:isFlag?.48:.51;
 const top=mid-(hasTitle?.096:0)-(hasMark?(hasTitle?.026:.086):0);
 const d=Math.min(area*w*.93,h*(key==='pennant'?.34:hasTitle||hasMark?.426:.512));
 const sx=w*cx-d/2,sy=top*h-d/2;
 if(picture.src)layers.push('<image x="'+sx+'" y="'+sy+'" width="'+d+'" height="'+d+'" preserveAspectRatio="xMidYMid meet" href="'+picture.src+'"/>');
 else for(const [ring,index] of motif(picture.key))put([ring.map(([x,y])=>[sx+x*d/100,sy+y*d/100])],colorset[index]);
 const text=(line,y,width,height,fill)=>{
  if(!line)return;
  const rings=wordPaths(line,font,cx*w,y*h,width,height);
  if(rings)put(rings,fill,'TYPE');
  else{
   const fs=Math.min(height*1.15,width/Array.from(line).length);
   const tag='<text font-family="Arial,sans-serif" text-anchor="middle" font-weight="bold" font-size="'+fs+'" x="'+cx*w+'" y="'+(y*h+fs*.33)+'" fill="'+fill+'">'+esc(line)+'</text>';
   words.push({tag,line,x:cx*w,y:y*h,fs});layers.push(tag);
  }
 };
 const mainY=hasImage?(key==='pennant'?.615:mid+.167):mid;
 text(title.line,mainY,w*area*(key==='pennant'?.83:.926),h*(key==='pennant'?.068:.078),'#fff');
 if(hasMark)text(legend.line,hasTitle?mainY+.105:mid+.19,w*area*(key==='shield'?.57:.746),h*.043,'#f9d68d');
 const stroke=Math.min(w,h)*.006;
 const cutting=path([map(trim),...(hole?[hole]:[])]);
 const clip='<clipPath id="cut"><path clip-rule="evenodd" d="'+cutting+'"/></clipPath>';
 const definitions='<defs>'+clip+'<linearGradient id="base" x1="0" x2=".7" y1="0" y2="1"><stop stop-color="#236f9a"/><stop offset=".46" stop-color="#153e69"/><stop offset="1" stop-color="#071b38"/></linearGradient><linearGradient id="rim" x1=".08" x2=".85" y1=".2" y2=".82"><stop stop-color="#9b672a"/><stop offset=".27" stop-color="#fae5ac"/><stop offset=".38" stop-color="#fffae0"/><stop offset=".60" stop-color="#d6a764"/><stop offset=".84" stop-color="#ad782f"/><stop offset="1" stop-color="#fae4a2"/></linearGradient></defs>';
 const svg=(drawing=false,width=w+'mm',height=h+'mm')=>{
   const markup=drawing?outlines.map(([line,layer])=>'<path d="'+path([line])+'" stroke="'+(layer==='CUT'?'#94e8ff':'#d9f7ff')+'" stroke-width="'+(layer==='CUT'?stroke*1.65:stroke*.64)+'" stroke-linejoin="round" fill="none"/>').join('')+words.map(k=>k.tag).join(''):definitions+'<g clip-path="url(#cut)">'+layers.join('')+'</g>';
   return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+w+' '+h+'">'+markup+'</svg>';
 };
 return {w,h,svg,flag:isFlag,outlines,words};
}
export function dxf({h,outlines,words}){
 const out=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1015','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','TABLES'];
 out.push(0,'TABLE',2,'LAYER',70,4);
 for(const [name,color] of [['0',7],['CUT',1],['MARK',5],['TYPE',3]])
  out.push(0,'LAYER',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,name,70,0,62,color,6,'CONTINUOUS');
 out.push(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 for(const [line,layer] of outlines){
  out.push(0,'LWPOLYLINE',100,'AcDbEntity',8,layer,100,'AcDbPolyline',90,line.length,70,1);
  for(const [x,y] of line)out.push(10,round(x),20,round(h-y));
 }
 for(const item of words){
  const safe=item.line.split('').map(c=>c.charCodeAt()>126?'\\U+'+c.charCodeAt().toString(16).padStart(4,'0'):c).join('');
  out.push(0,'TEXT',100,'AcDbEntity',8,'TYPE',100,'AcDbText',10,item.x,20,h-item.y,40,item.fs,1,safe,72,1,11,item.x,21,h-item.y,100,'AcDbText',73,2);
 }
 out.push(0,'ENDSEC',0,'EOF','');
 return new Blob([out.join('\r\n')],{type:'application/dxf'});
}
export async function makePDF(canvas,wMM,hMM){
 const w=round(wMM*72/25.4),h=round(hMM*72/25.4);
 const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PDF')),'image/jpeg',.97));
 const parts=['%PDF-1.4\n'],positions=[];
 let size=parts[0].length;
 const append=(...data)=>{parts.push(...data);for(const k of data)size+=k.size??k.length};
 const obj=(...data)=>{positions.push(size);append(positions.length+' 0 obj\n',...data,'\nendobj\n')};
 obj('<< /Type /Catalog /Pages 2 0 R >>');
 obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 obj('<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Photo 4 0 R >> >> /MediaBox [0 0 '+w+' '+h+'] /Contents 5 0 R >>');
 obj('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n',jpeg,'\nendstream');
 const stream='q\n'+w+' 0 0 '+h+' 0 0 cm\n/Photo Do\nQ\n';
 obj('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');
 const start=size;
 append('xref\n0 6\n0000000000 65535 f \n',...positions.map(n=>String(n).padStart(10,'0')+' 00000 n \n'),'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
 return new Blob(parts,{type:'application/pdf'});
}
let encoder;
export async function makeMovie(draw,progress,signal){
 if(!window.HME){
  encoder??=new Promise((ok,no)=>{
   const tag=document.createElement('script');tag.src=new URL('../vendor/h264-mp4-encoder.web.js',import.meta.url).href;
   tag.onload=()=>window.HME?ok():no(Error('MP4'));tag.onerror=()=>no(Error('MP4'));document.head.append(tag);
  }).catch(e=>{encoder=null;throw e});
  await encoder;
 }
 signal?.throwIfAborted();
 const enc=await window.HME.createH264MP4Encoder(),side=720,frames=96;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=side;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 try{
  enc.outputFilename='workshop.mp4';enc.width=enc.height=side;enc.frameRate=24;enc.speed=8;enc.quantizationParameter=18;enc.initialize();
  for(let i=0;i<frames;i++){
   signal?.throwIfAborted();
   ctx.save();ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);
   await draw(ctx,i/frames,side,side);ctx.restore();
   const pix=ctx.getImageData(0,0,side,side).data;
   enc.addFrameRgba(new Uint8Array(pix.buffer,pix.byteOffset,pix.byteLength));
   if(i%4===0){progress?.(i/frames);await new Promise(r=>setTimeout(r,0))}
  }
  enc.finalize();progress?.(1);
  return new Blob([enc.FS.readFile(enc.outputFilename)],{type:'video/mp4'});
 }finally{enc.delete()}
}
export function animate(ctx,t,size,shape,img){
 const {w,h,flag}=shape,angle=2*Math.PI*t;
 const width=size*.76*w/Math.max(w,h),height=width*h/w;
 const bg=ctx.createRadialGradient(size/2,size/2,1,size/2,size/2,size*.5);bg.addColorStop(0,'#f3faff');bg.addColorStop(1,'#d5e6f3');
 ctx.fillStyle=bg;ctx.fillRect(0,0,size,size);
 ctx.translate(size/2,size/2);
 if(flag){
  // wave along the long edge of the cloth, fixed at the hoist
  const strips=128,sw=width/strips;
  for(let i=0;i<strips;i++){
   const u=i/strips,shift=u*size*.056*Math.sin(angle-8*u);
   ctx.drawImage(img,img.width*u,0,img.width/strips,img.height,-width/2+sw*i,-height/2+shift,sw+1,height)
  }
 }else{
  ctx.rotate(-.11*Math.sin(angle));ctx.translate(0,size*.018*Math.sin(angle*2));
  ctx.scale(.84+.16*Math.cos(angle),1);
  ctx.shadowColor='#213d5d50';ctx.shadowBlur=size*.035;ctx.shadowOffsetY=size*.045;
  ctx.drawImage(img,-width/2,-height/2,width,height);
  ctx.shadowColor='transparent';ctx.globalCompositeOperation='source-over';
  for(let i=4;i>=0;i--)ctx.drawImage(img,-width/2+Math.sin(angle)*size*i*.006,-height/2+i*size*.002,width,height);
 }
}
