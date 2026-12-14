import {controls,ready} from './transfer.mjs';
import {zipSync,strToU8} from './vendor/solid/fflate.mjs';
import {stl,mf} from './figure-files.mjs';
import {prepare,render} from './figure-view.mjs';
import {texture} from './figure-files.mjs';

export const clothesTitles={polar:'Вахтовик',signal:'Сигнальная куртка',shirt:'Белая рубашка',armor:'Терракотовая фигурка',robe:'Фигурка в халате',suit:'Фигурка в костюме'};
const finishes={paint:'В цвете',stone:'Гипс',clay:'Глина',bronze:'Бронза'};
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
export function poseCanvas(canvas,m,finish){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
  const {out}=render(prepare(m),w,h,{yaw:.2,pitch:.10,zoom:1,material:finish,pixels:texture(m,finish)});
  ctx.putImageData(new ImageData(out,w,h),0,0);
  ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#e7eef4';ctx.fillRect(0,0,w,h);ctx.restore();
}
export async function makeBundle(mesh,height,material,encode,preview,info){
  const a=stl(mesh,height),b=await mf(mesh,height,material,encode),data=async blob=>new Uint8Array(await blob.arrayBuffer());
  const notes=Object.entries(info).map(([k,v])=>k+' — '+(v||'не указано')).join('\r\n');
  const txt='Заявка на изготовление сувенира\r\n\r\n'+notes+'\r\n\r\nSTL — геометрия в миллиметрах. 3MF — материалы и текстура при наличии портрета. Перед печатью согласуйте сходство, цвет, опоры и минимальные размеры элементов. Цена и доставка согласуются с мастерской отдельно.\r\n';
  return zipSync({'order.txt':strToU8('\ufeff'+txt),'order.json':strToU8(JSON.stringify(info,null,2)),'preview.png':await data(preview),'figure.3mf':[await data(b),{level:0}],'figure.stl':await data(a)},{level:4});
}
export function attachOrders(snapshot,encode,blob){
 const el=id=>document.getElementById(id);
 const dialog=el('orderModal'),form=el('receiptForm'),button=el('assembleOrder'),note=el('orderNote'),actions=el('parcel');
 const links=controls();let current,file,rev=0,values;
 function clear(){links.reset();rev++;file=null;actions.hidden=note.hidden=true;button.disabled=false;el('voiceNotice').textContent=''}
 form.addEventListener('input',clear);
 dialog.addEventListener('close',clear);
 const info=()=>({
   'Номер':current.id,'Дата':new Date().toISOString(),'Образ':clothesTitles[current.clothes],
   'В руках':current.gear,'Голова':current.hair,'Портрет':current.kind,
   'Надпись':current.name,'Высота с подставкой':current.height+' мм','Материал на экране':finishes[current.finish],
   'Получатель':el('recipient').value,'Имя':el('recipientName').value.trim(),'Доставка':el('delivery').value.trim(),
   'Контакт':el('contact').value.trim(),'Пожелания':el('comment').value.trim()
 });
 function open(){
   if(!snapshot().mesh)return;
   Brief.stop();clear();
   const old=current;current={...snapshot(),id:'SF-'+key()};
   if(!old||old.wish!==current.wish||!el('comment').value)el('comment').value=current.wish;
   el('orderName').textContent=clothesTitles[current.clothes]+(current.name?' · '+current.name:'');
   el('orderSpec').textContent=[current.height+' мм',current.hair,current.gear].filter(Boolean).join(' · ');
   el('orderFace').textContent=current.kind;
   poseCanvas(el('receiptImg'),current.mesh,current.finish);dialog.showModal();dialog.scrollTop=0;
 }
 el('orderBtn').onclick=el('orderBottom').onclick=open;
 form.onsubmit=async e=>{
   e.preventDefault();Brief.stop();clear();const version=rev;values=info();
   note.hidden=false;note.classList.remove('error');note.textContent='Упаковываем STL, 3MF, PNG и данные заявки…';button.disabled=true;
   try{
    await new Promise(r=>setTimeout(r,45));
    if(version!==rev)return;
    const c=document.createElement('canvas');c.width=760;c.height=960;
    const {mesh,height,finish,id}=current;
    poseCanvas(c,mesh,finish);
    const data=await makeBundle(mesh,height,finish,encode,await blob(c),values);
    if(version!==rev)return;
    file=new File([data],id+'.zip',{type:'application/zip'});
    actions.hidden=false;links.show(current,values);
    note.textContent='Заявка '+id+' собрана ('+(file.size/1048576).toFixed(1)+' МБ). '+(ready()?'Скачайте архив или создайте ссылку ниже.':'Скачайте архив и передайте его мастеру.');
    el('shareOrder').hidden=!navigator.canShare?.({files:[file]});
    (ready()?el("makeLink"):actions).scrollIntoView({block:'nearest'});
   }catch(e){if(version===rev){note.classList.add('error');note.textContent=/^[А-ЯЁ]/u.test(e.message)?e.message:'Сборка не удалась. Попробуйте ещё раз или скачайте файлы по отдельности.'}}
   finally{if(version===rev)button.disabled=false}
 };
 el('downloadOrder').onclick=()=>{if(file)downloadFile(file,file.name)};
 el('shareOrder').onclick=async()=>{if(!file)return;try{await navigator.share({files:[file],title:'Заявка на печать '+current.id})}catch(e){if(e.name!=='AbortError')note.textContent='Скачайте ZIP и прикрепите его в переписке с мастерской.'}};
}

