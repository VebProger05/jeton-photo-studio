import {infer} from '../ai/local.mjs';

// Projects store the encoded portrait. Keep its derived depth map in memory
// only, and reuse it when the same portrait moves to a new pose.
const maps=new WeakMap();

export async function enhance(photo,signal,report=()=>{},source=photo){
  signal?.throwIfAborted();
  if(photo?.pixels?.length!==256*256*4)throw Error('Для расчёта рельефа нужен портрет.');
  const key=source?.points||photo;
  let depth=maps.get(key);
  if(!depth){
    report('Загружаем модель глубины на устройство…');
    try{
      depth=await infer('depth',photo.pixels,signal,report);
      signal?.throwIfAborted();
      if(!(depth instanceof Uint8ClampedArray)||depth.length!==128*128)throw Error();
      maps.set(key,depth);
    }catch(error){
      signal?.throwIfAborted();
      if(error?.name==='AbortError')throw error;
      throw Error('Не удалось рассчитать рельеф. Проверьте соединение или отключите уточнение глубины.');
    }
  }
  return {...photo,depth};
}

// Evaluate the same aligned, upright crop used for the landmarks. Landmark
// Y points up, but RGBA rows run downwards. Only sample the inner face so
// that a bright sky or a dark background does not trigger a warning.
export function photoHint(photo){
  const p=photo?.points;
  if(p?.length!==468)return '';
  const left=p[234],right=p[454],top=p[10],bottom=p[152];
  const w=right[0]-left[0],h=top[1]-bottom[1];
  if(w<16||h<25)return 'Попробуйте снимок, где лицо видно крупнее.';
  if(Math.abs(right[2]-left[2])>.65*w){
    return 'Часть лица скрыта. В 3D она будет восстановлена приблизительно. Для точного портрета загрузите фото анфас.';
  }
  if(Math.abs(right[2]-left[2])>.39*w||Math.abs(top[2]-bottom[2])>.48*h){
    return 'Голова повёрнута или наклонена. Для лучшего сходства попробуйте фото анфас на уровне глаз.';
  }
  if(left[0]<2||right[0]>254||top[1]>254||bottom[1]<2){
    return 'Край лица выходит за границу кадра. Выберите фото, где видны лоб и подбородок.';
  }
  if(!photo.rgba)return '';
  const bytes=atob(photo.rgba);
  const x=(left[0]+right[0])/2,y=256-(top[1]+bottom[1])/2;
  let bright=0,dark=0,n=0;
  for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
    if(i*i+j*j>100)continue;
    const k=4*(Math.round(x+i*w*.034)+256*Math.round(y+j*h*.036));
    const l=(bytes.charCodeAt(k)*3+bytes.charCodeAt(k+1)*6+bytes.charCodeAt(k+2))/10;
    if(l>246)bright++;
    if(l<11)dark++;
    n++;
  }
  if(bright>n*.2||dark>n*.2)return 'Часть деталей теряется из-за освещения. Лучше подойдёт фото с мягким светом на лице.';
  return '';
}
