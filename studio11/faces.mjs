// Stable identifiers: the first five portraits keep their previous indexes.
export const heads=[
 'С бородой','Без бороды','С усами','Женщина','Короткая стрижка',
 'Рыжая борода','Тёмные волосы','Седые брови','Чёрная борода','Светлые волосы',
 'Тёмные усы','Каштановые волосы','Короткая борода','Рыжие пряди','Борода с проседью',
 'Светлые глаза','Белая борода','Рыжие усы','Прямая чёлка','Лёгкая щетина',
 'Шрам на лбу','Кудрявые волосы','Круглое лицо','Пышные усы','Тёмные кудри',
 'Седые волосы','Рыжая эспаньолка','Карие глаза','Густая борода','Короткие волосы',
 'Волосы собраны','Седая щетина','Светлые усы','Аккуратная борода','Ямочки на щеках',
 'Светлая борода','Длинные усы','Тёмно-русые волосы','Подкрученные усы','Седая борода',
 'Густые брови','Светлые пряди','Русая борода','Тёмные глаза','Веснушки',
 'Усы и эспаньолка','Русые волосы','Усы с проседью','Белые брови','Широкая улыбка'
];

// Generated from the final WebP sheets with the same 468-point model used for
// uploaded photos. No user input is stored here. Avoid warming up the ONNX
// runtime on phones when a visitor only wants to try the ready-made faces.
// Each record stores the crop (4 float32 values), then 468 XYZ triplets in
// signed 1/64-pixel units, little endian. Portraits 0–49 precede stories 0–24.
const stride=16+468*6;
let atlas;
async function load(){
 const r=await fetch(new URL('./art/landmarks.bin?v=1',import.meta.url));
 if(!r.ok)throw Error('Не удалось загрузить портреты.');
 const buffer=await r.arrayBuffer();
 if(buffer.byteLength!==75*stride)throw Error('Не удалось прочитать портреты.');
 return new DataView(buffer);
}
const square=n=>Object.assign(document.createElement('canvas'),{width:n,height:n});
export async function cachedFace(index,src){
 if(!Number.isInteger(index)||index<0||index>=75)return null;
 try{
  atlas??=load().catch(err=>{atlas=null;throw err});
  const v=await atlas,offset=index*stride;
  const [x,y,side,angle]=[0,4,8,12].map(k=>v.getFloat32(offset+k,true));
  if(![x,y,side,angle].every(Number.isFinite)||side<48||side>1024)return null;
  const points=Array.from({length:468},(_,i)=>[0,2,4].map(k=>v.getInt16(offset+16+6*i+k,true)/64));
  const ctx=square(256).getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#777';ctx.fillRect(0,0,256,256);
  ctx.translate(128,128);ctx.scale(256/side,256/side);ctx.rotate(-angle);
  ctx.imageSmoothingQuality='high';ctx.drawImage(src,-x,-y);
  return {points,pixels:ctx.getImageData(0,0,256,256).data};
 }catch{return null} // Missing atlas: the caller runs the original estimator.
}
export function cachedStory(i,img,cx,cy,width){
 if(!Number.isInteger(i)||i<0||i>=25)return null;
 const tile=square(512),c=tile.getContext('2d'),span=width*1.86;
 c.fillStyle='#e4e7ec';c.fillRect(0,0,512,512);
 c.imageSmoothingQuality='high';
 c.drawImage(img,cx-span/2,cy-span/2,span,span,0,0,512,512);
 return cachedFace(50+i,tile);
}
