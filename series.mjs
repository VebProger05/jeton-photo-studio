import {styles,looks,plan,table,readTable,makeSheets} from './production.mjs';
import {zipSync,strToU8} from './vendor/solid/fflate.mjs';
import {poseCanvas} from './parcel.mjs';
import {stl,mf} from './figure-files.mjs';
import {analyze} from './portrait.mjs';
import {infer} from './ai/local.mjs';

const el=id=>document.getElementById(id);
const make=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value!=null)a.textContent=value;return a};
const objectURL=blob=>URL.createObjectURL(blob);
const png=canvas=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Не удалось создать изображение.')),'image/png'));
const bytes=async b=>new Uint8Array(await b.arrayBuffer());
async function encode(pixels){
 const c=make('canvas');c.width=c.height=256;
 c.getContext('2d').putImageData(new ImageData(pixels,256,256),0,0);
 return bytes(await png(c));
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const readable=(e,def='Ошибка обработки. Проверьте данные.')=>/^[а-яё]/iu.test(e?.message)?e.message:def;
const csv=(data,name)=>downloadFile(new Blob([data],{type:'text/csv;charset=utf-8'}),name+'.csv');
const demo={tag:'День Победы\nАлександр\nС Новым годом\nС любовью',fig:'Александр;;Вахтовик\nМария;;Инженер\nАлексей;;Мастер'};
const examples={tag:[['Надпись','Стиль','Тираж'],['День Победы','Каллиграфия',3],['Я люблю Россию','Санкт-Петербург',1],['Мария','Полевой цветок',2],['Александр','Печатные буквы',2]],fig:[['Имя','Фото','Образ','Высота','Тираж','Формат'],['Александр','Александр.jpg','Вахтовик',100,1,'STL + 3MF'],['Мария','Мария.png','Инженер',120,1,'3MF'],['Лев','','Терракота',100,1,'STL']]};
function qty(n,one,two,many){return n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?two:many)}
const designs=n=>qty(n,'макет','макета','макетов');

export function init(){
 const list=el('batchList'),select=el('batchStyle'),buttons=[...document.querySelectorAll('[data-series]')],rows=el('batchRows'),info=el('batchInfo'),run=el('batchRun'),out=el('batchSave'),thumbs=[],meter=el('batchMeter');
 let type='tag',files=[],queue=[],config,locked=false,cancel,paused=false,handle,advance,latest=null,report=[],finished=false;
 const memory={tag:{list:demo.tag,style:'script'},fig:{list:demo.fig,style:'polar'}};
 const fig=()=>type==='fig';
 const say=(s,bad=false)=>{info.textContent=s;info.classList.toggle('warn',bad)};
 const note=(job,s,state)=>{job.note.textContent=s;job.row.dataset.state=state;job.result=s};
 function show(job,url){
   el('bvTitle').textContent=job.name;el('bvPhoto').src=url;
   el('bvNote').textContent=job.desc.textContent+' · '+job.note.textContent;
   el('batchPreview').showModal();
 }
 function thumbnail(job,url){
   thumbs.push(url);job.img.src=url;job.img.hidden=false;
   job.open.disabled=false;job.open.onclick=()=>show(job,url);job.num.hidden=true;
 }
 function rowFor(job){
   const row=job.row=make('div','bt-row');
   const open=job.open=make('button','bt-preview');open.disabled=true;open.title='Посмотреть крупнее';open.setAttribute('aria-label','Предпросмотр · '+job.name);
   const img=job.img=make('img');img.alt='';img.hidden=true;
   open.append(job.num=make('span','',job.id),img);
   const sum=make('div','bt-copy');
   job.desc=make('span','',[styles[job.style],fig()?job.height+' мм':config.shape==='wide'&&['script','block'].includes(job.style)?'46 × 66 мм':'33 × 58 мм',job.qty>1?job.qty+' шт.':''].filter(Boolean).join(' · '));
   sum.append(make('strong','',job.name||'Строка '+job.line),job.desc);
   const state=job.note=make('span','bt-state');
   row.append(open,sum,state);
   if(job.photo&&!job.error){img.loading='lazy';img.decoding='async';thumbnail(job,objectURL(job.photo))}
   note(job,job.error||(job.photo?job.photo.name:fig()?'Базовое лицо':'В очереди'),job.error?'error':'new');
   return row;
 }
 function release(){for(const url of thumbs)URL.revokeObjectURL(url);thumbs.length=0;el('bvPhoto').removeAttribute('src');rows.replaceChildren()}
 function refresh(){
   if(locked)return;
   release();finished=false;out.hidden=!latest;
   if(latest)el('batchOut').textContent='Предыдущая сборка · '+latest.name+'. Соберите серию заново, чтобы применить изменения.';el('nextBatch').hidden=true;run.disabled=true;
   el('batchBlank').hidden=true;el('batchTotal').textContent='';el('batchCount').textContent='Макеты';queue=[];
   const [width,height]=el('sheetSize').value.split(' × ').map(Number);
   config={type,style:select.value,shape:el('batchSize').value,height:+el('batchHeight').value,require:el('needFace').checked,kind:el('batchKind').value,side:el('batchHand').value,depth:el('batchDepth').checked,
    sheets:!fig()&&el('useSheets').checked?{width,height,spacing:+el('sheetSpacing').value}:null};
   config.video=!fig()&&el('batchVideo').checked;
   el('batchVideoHint').hidden=!config.video;
   if(!fig())el('batchHint').textContent='В архиве будут DXF, SVG, PDF'+(config.video?' и MP4':'')+' для каждого макета и общая ведомость.';
   const fixed=['petersburg','flower'].includes(config.style);
   el('sheetSettings').hidden=!config.sheets;el('batchSize').disabled=fixed;
   el('batchTotalPhotos').hidden=!files.length;el('batchPhotoCount').textContent='Выбрано фото · '+files.length;
   el('folderLabel').hidden=!window.showDirectoryPicker;
   try{
    const {jobs,total,unused}=plan(list.value,fig()?files:[],config);
    if(!jobs.length){el('batchBlank').hidden=false;say('Список пока пуст.');return}
    const errs=jobs.filter(j=>j.error).length;
    el('batchCount').textContent=designs(jobs.length);
    el('batchTotal').textContent='Тираж · '+total+' шт.';
    run.textContent='Собрать '+designs(jobs.length);
    rows.append(...jobs.map(rowFor));
    if(errs){say('Исправьте строки с ошибками ('+errs+'). Проверьте надписи и соответствие фотографий.',true);return}
    if(config.sheets&&!el('sheetSpacing').checkValidity()){say('Задайте зазор от 1 до 20 мм с шагом 0,5 мм.',true);return}
    if(config.sheets&&total>1000){say('На листах можно разместить до 1 000 копий за запуск. Уменьшите тираж или отключите раскладку.',true);return}
    if(unused.length){say('Не удалось сопоставить фото ('+unused.length+'). Проверьте имя в списке и файл «'+unused[0].name+'» или уберите лишние фото.',true);return}
    queue=jobs;run.disabled=false;
    const matched=jobs.filter(j=>j.photo).length;
    say(fig()?'С портретом · '+matched+'   /   Без фото · '+(jobs.length-matched)+'. Проверьте соответствие перед запуском.':'Список проверен. При сборке каждый макет пройдёт проверку контуров.');
   }catch(e){say(readable(e),true)}
 }
 function setMode(next,first=false){
   if(locked||(!first&&next===type))return;
   if(!first)memory[type]={list:list.value,style:select.value};
   type=next;list.value=memory[next].list;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.series===next)));
   for(const id of ['batchHeightBox','batchPortrait','batchFigExtra'])el(id).hidden=!fig();
   for(const id of ['batchSizeBox','batchSheet'])el(id).hidden=fig();
   select.replaceChildren(...Object.entries(styles).filter(([k])=>Boolean(looks[k])===fig()).map(([k,v])=>new Option(v,k)));
   select.value=memory[next].style;
   el('styleLabel').textContent=fig()?'Образ по умолчанию':'Стиль по умолчанию';
   el('batchHint').textContent=fig()?'Каждому имени соответствует отдельная 3D-модель и снимок PNG. Большие заказы разбиваются на архивы.':'В архиве будут DXF, SVG и PDF каждого макета, а также ведомость серии.';
   refresh();
 }
 buttons.forEach(b=>b.onclick=()=>{
   if(locked)return;
   setMode(b.dataset.series);
   history.replaceState(null,'',fig()?'#series-figures':'#series');
 });
 el('sampleCSV').onclick=()=>csv(table(examples[type]),'Jeton_'+type);
 el('batchFields').oninput=e=>{if(e.target.type!=='file'&&e.target.id!=='batchFolder')refresh()};
 el('batchClear').onclick=()=>{list.value='';if(fig())files=[];refresh();list.focus()};
 el('batchExample').onclick=()=>{list.value=demo[type];if(fig())files=[];el('needFace').checked=false;refresh()};
 el('batchEmpty').onclick=()=>{files=[];refresh()};
 el('batchUpload').onclick=()=>el('batchCSV').click();
 el('batchCSV').onchange=async e=>{
   const f=e.target.files[0];e.target.value='';if(!f)return;
   try{
     if(f.size>500000||!/\.(txt|tsv|csv)$/i.test(f.name))throw Error('Выберите CSV, TXT или TSV до 500 КБ.');
     const raw=await f.arrayBuffer();let data;
     try{data=new TextDecoder('utf-8',{fatal:true}).decode(raw)}catch{data=new TextDecoder('windows-1251').decode(raw)}
     readTable(data);if(locked)return;list.value=data;refresh();
   }catch(e){say(readable(e,'Не удалось прочитать список.'),true)}
 };
 const pick=el('pickPortraits');
 pick.onclick=()=>el('batchFaces').click();
 function addPhotos(received){
   if(locked||!fig()||!received.length)return;
   if(received.length>500){say('Выберите не более 500 фото.',true);return}
   const names=received.map(f=>f.name.replace(/\.[^.]+$/,'').replace(/_/g,' '));
   if(!list.value.trim()||list.value===demo.fig)list.value=names.map((n,i)=>table([[n,received[i].name]]).slice(1).trimEnd()).join('\n');
   files=received;refresh();
 }
 el('batchFaces').onchange=e=>{addPhotos([...e.target.files]);e.target.value=''};
 pick.ondragover=e=>{e.preventDefault();pick.classList.add('over')};
 pick.ondragleave=()=>pick.classList.remove('over');
 pick.ondrop=e=>{e.preventDefault();pick.classList.remove('over');addPhotos([...e.dataTransfer.files])};
 function freeze(on){
   locked=on;buttons.forEach(b=>b.disabled=on);el('batchFields').disabled=on;run.hidden=on;
   el('batchRunning').hidden=!on;el('pauseBatch').textContent='Пауза';el('pauseBatch').disabled=false;paused=false;
 }
 function togglePause(){paused=!paused;el('pauseBatch').textContent=paused?'Продолжить':'Пауза'}
 el('pauseBatch').onclick=togglePause;
 el('stopBatch').onclick=()=>{cancel?.abort();advance?.()};
 el('getReport').onclick=()=>csv(table(report),'Jeton_report');
 el('getBatch').onclick=()=>{if(latest){downloadFile(latest.blob,latest.name);if(advance)el('nextBatch').disabled=false}};
 el('nextBatch').onclick=()=>advance?.();
 window.addEventListener('beforeunload',event=>{if(locked){event.preventDefault();event.returnValue=''}});
 function execute(worker,params,signal,ms){
   return new Promise((resolve,reject)=>{
     signal.throwIfAborted();
     const done=(fn,v)=>{clearTimeout(timer);signal.removeEventListener('abort',abort);worker.onmessage=worker.onerror=null;fn(v)};
     function abort(){worker.terminate();done(reject,signal.reason)}
     const timer=setTimeout(()=>{worker.terminate();done(reject,Error('Время обработки истекло. Попробуйте меньшую серию.'))},ms);
     signal.addEventListener('abort',abort,{once:true});
     worker.onmessage=e=>e.data.error?done(reject,Error(e.data.error)):done(resolve,e.data);
     worker.onerror=()=>done(reject,Error('Не загрузился модуль построения. Проверьте файлы сайта.'));
     worker.postMessage(params);
   });
 }

 async function figure(job,signal){
   let photo=null;
   if(job.photo){
     let img;
     try{
       img=await createImageBitmap(job.photo);
       if(img.width*img.height>50000000)throw Error('Снимок слишком большой. Уменьшите разрешение.');
       photo=await analyze(img);signal.throwIfAborted();
     }catch(e){throw Error(readable(e,'Не удалось распознать лицо. Попробуйте фото анфас.'))}
     finally{img?.close()}
     if(config.depth){
       try{photo.depth=await infer('depth',photo.pixels,signal)}
       catch{throw Error('Не загружена модель глубины. Проверьте подключение или отключите уточнение.')}
     }
   }
   signal.throwIfAborted();
   const w=new Worker(new URL('./figure-worker.mjs',import.meta.url),{type:'module'});
   const {clothes,hair,gear,handSide,name,height,finish,kind}=job;
   const {mesh}=await execute(w,{photo,clothes,hair,gear,handSide,name},signal,120000).finally(()=>w.terminate());
   const img=make('canvas');img.width=650;img.height=810;
   poseCanvas(img,mesh,finish);
   const preview=await png(img);
   const data={'preview.png':[await bytes(preview),{level:0}]};
   if(kind!=='3mf')data['figure.stl']=await bytes(stl(mesh,height));
   if(kind!=='stl')data['figure.3mf']=[await bytes(await mf(mesh,height,finish,encode)),{level:0}];
   return {data,url:objectURL(preview),detail:(photo?'По фото':'Базовое лицо')+(mesh.profile?' · проверьте ракурс':''),dims:height+' мм'};
 }
 let cutter,template,base,glyphs,model,art;
 async function tag(job,signal){
   if(!cutter){
     if(!template){
       const [catalog,g,m]=await Promise.all(['catalog/components.json','assets/stencil-glyphs.json','models/pen.json'].map(url=>jetonAsset(url).then(r=>r.json())));
       base=catalog.tags.find(t=>t.id==='d090');glyphs=g;model=m;
       template=parseCatalogDxf(catalog.sources?.[base.blank]||await jetonAsset('catalog/'+base.blank).then(r=>r.text()));
     }
     signal.throwIfAborted();art=new Set();
     cutter=new Worker(new URL('./cut-worker.js',import.meta.url));
     cutter.postMessage({init:{base,template,glyphs,model}});
   }
   const style=job.style;
   let pixels;
   if(!art.has(style)&&JetonComposition.themes[style]){
     const r=await jetonAsset('assets/'+JetonComposition.themes[style].file,{signal});
     pixels=await JetonGeometry.imagePixels(await r.blob());art.add(style);
   }
   const obj=await execute(cutter,{name:job.name,shape:config.shape,style,pixels,variant:0},signal,45000);
   const {geometry,gap,file,path,svg,pdf}=obj;
   const {w,h}=geometry;
   const card='<svg xmlns="http://www.w3.org/2000/svg" width="510" height="640" viewBox="-2 -2 '+(w+4)+' '+(h+4)+'"><path transform="translate(0 '+h+') scale(1 -1)" fill="#174f42" fill-rule="evenodd" d="'+path+'"/></svg>';
   let video,warning='';
   if(config.video){
     try{
       video=await JetonSoftware3D.movie({geometry,plateProfiles:geometry.profiles,design:{name:job.name}},p=>{
          signal.throwIfAborted();note(job,'Видео · '+Math.round(p*100)+'%','busy');
       });
       signal.throwIfAborted();
     }catch(e){if(signal.aborted)throw e;warning=' · не удалось записать MP4'}
   }
   return {geometry,warning,video:!!video,data:{...(video?{'tag.mp4':[await bytes(video),{level:0}]}:{}),'tag.dxf':await bytes(file),'tag.pdf':typeof pdf==='string'?strToU8(pdf):new Uint8Array(pdf),'tag.svg':strToU8(svg),'preview.svg':strToU8(card)},url:objectURL(new Blob([card],{type:'image/svg+xml'})),detail:'Зазор '+format(gap)+' мм'+warning,dims:format(w)+' × '+format(h)+' мм'};
 }
 async function start(){
   if(locked||!queue.length)return;
   freeze(true);Brief.stop();out.hidden=true;finished=false;latest=null;cancel=new AbortController();
   const {signal}=cancel;
   meter.max=queue.length;meter.value=0;
   if(matchMedia('(max-width: 930px)').matches)requestAnimationFrame(()=>{
    const target=el('batchRunning').hidden?el('batchInfo'):el('batchRunning');
    window.scrollBy({top:target.getBoundingClientRect().top-105,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   });
   const id='Jeton_'+(fig()?'3D':'DXF')+'_'+new Date().toISOString().slice(0,19).replace(/\D/g,'')+'_'+Math.random().toString(36).slice(2,6);
   let pack={},success=0,bad=0,videoErrors=0,chunk=1,size=0,items=[],partN=0,units=0,retained=false,sheetsN=0,finalNote='';
   handle=null;
   report=[['№','Надпись','Стиль','Тираж','Размер','Файл фото','Результат','Папка','Архив','Формат']];
   const zipName=()=>id+'_'+String(chunk).padStart(2,'0')+'.zip';
   async function volume(more=false){
     const name=zipName();
     if(!partN&&more)return;
     let layout='';
     if(items.length&&config.sheets){
       const {sheets,map}=makeSheets(template,items,config.sheets);
       sheets.forEach((s,i)=>pack['Sheets/sheet_'+String(i+1).padStart(3,'0')+'.dxf']=strToU8(s));
       pack['Sheets/positions.csv']=strToU8(map);
       sheetsN+=sheets.length;
       layout='На листах — '+sheets.length+' шт. Карта расположения в Sheets/positions.csv. Начало координат в левом нижнем углу. Размер листа '+config.sheets.width+' × '+config.sheets.height+' мм, зазор '+config.sheets.spacing+' мм, поля 5 мм. Контур самого листа не режется.';
     }
     pack['report.csv']=strToU8(table(report));
     pack['Readme.txt']=strToU8('\uFEFFСерия сувениров\r\n'+name+'\r\nВ архиве макетов — '+partN+'. Ведомость накапливается с начала запуска. Каждая папка соответствует отдельной строке заказа. Тираж смотрите в report.csv.\r\n'+(fig()?'Размеры модели заданы в миллиметрах. STL хранит геометрию, 3MF поддерживает цвет. Перед печатью проверьте сходство, масштаб, ориентацию и опоры.':'DXF и SVG выполнены в миллиметрах. При печати PDF выберите фактический размер. Проверьте материал, перемычки и компенсацию ширины реза на пробной детали.\r\n'+layout));
     const blob=new Blob([zipSync(pack,{level:4})],{type:'application/zip'});
     pack={};items=[];partN=0;size=0;chunk++;
     if(handle){
       try{
         const f=await handle.getFileHandle(name,{create:true}),stream=await f.createWritable();
         await stream.write(blob);await stream.close();return;
       }catch{handle=null;retained=true}
     }
     latest={blob,name};
     out.hidden=false;el('nextBatch').hidden=!more;el('nextBatch').disabled=true;el('getBatch').hidden=false;
     el('batchOut').textContent=(retained?'Запись в папку не удалась. ':'')+(more?'Сохраните эту часть и нажмите «Продолжить». ':'')+'Архив '+(chunk-1)+' · '+(blob.size/1048576).toFixed(1)+' МБ'+(sheetsN?' · листов DXF '+sheetsN:'');
     if(more){
        say('Часть готова. Для продолжения сохраните ZIP.');
        el('pauseBatch').disabled=true;
        await new Promise(resolve=>{advance=resolve;if(signal.aborted)resolve()});
        advance=null;el('nextBatch').hidden=true;el('pauseBatch').disabled=false;
        if(!signal.aborted){out.hidden=true;latest=null}
     }
   }
   try{
     if(!el('folderLabel').hidden&&el('batchFolder').checked){
       try{const dir=await window.showDirectoryPicker({mode:'readwrite'});handle=await dir.getDirectoryHandle(id,{create:true})}
       catch{say('Папка не выбрана. Отключите запись в папку, чтобы скачать ZIP в браузере.',true);return}
     }
     for(const j of queue)note(j,'В очереди','new');
     for(let i=0;i<queue.length;i++){
       if(paused)say('Пауза. Уже собрано макетов — '+success+'.');
       while(paused&&!signal.aborted)await wait(100);
       if(signal.aborted)break;
       const job=queue[i];
       say('Обработка '+(i+1)+' из '+queue.length+' · '+job.name);
       note(job,'Собираем…','busy');await wait(18);
       try{
         const result=await (fig()?figure(job,signal):tag(job,signal));
         if(signal.aborted){URL.revokeObjectURL(result.url);break}
         const {data,url,detail,dims,geometry}=result;
         for(const [key,file] of Object.entries(data)){
           pack[job.stem+'/'+key]=file;size+=file.byteLength||file[0].byteLength;
         }
         if(geometry&&config.sheets){items.push({job,geometry});units+=job.qty}
         thumbnail(job,url);if(result.warning)videoErrors++;note(job,detail,result.warning?'error':'ok');
         report.push([job.id,job.name,styles[job.style],job.qty,dims,job.photo?.name,detail,job.stem,zipName(),fig()?job.kind==='both'?'STL + 3MF':job.kind.toUpperCase():'DXF, SVG, PDF'+(result.video?', MP4':'')]);
         success++;partN++;
       }catch(e){
         if(signal.aborted)break;
         cutter?.terminate();cutter=null;
         const msg=readable(e);note(job,msg,'error');bad++;
         report.push([job.id,job.name,styles[job.style],job.qty,'',job.photo?.name,msg,'','','']);
       }
       meter.value=i+1;
       if((size>=36*1048576||units>=100)&&i<queue.length-1)await volume(true);
     }
     if(signal.aborted)for(const job of queue)if(['new','busy'].includes(job.row.dataset.state)){
       note(job,'Пропущено','new');report.push([job.id,job.name,styles[job.style],job.qty,'',job.photo?.name,'Остановлено','','','']);
     }
     say('Собираем ведомость…');await wait(16);
     if(partN)await volume();
     if(success||bad){
       out.hidden=false;
       el('getBatch').hidden=!latest;
       if(!latest)el('batchOut').textContent=handle&&success?'Записано архивов в папку '+id+' — '+(chunk-1)+'.':'Скачайте ведомость и проверьте строки.';
     }
     finalNote=(signal.aborted?'Остановлено. ':'')+'Готово '+success+' из '+queue.length+'. '+(bad?'С ошибками — '+bad+'. Они отмечены в ведомости.':success?'Нажмите на миниатюру для просмотра.':'');
     if(videoErrors)finalNote+=' Не удалось сохранить видео для '+videoErrors+' макетов. Чертежи включены в архив.';
     finished=success>0;say(finalNote,!!(bad||videoErrors));
   }catch(e){say(readable(e,'Не удалось собрать архив. Попробуйте разделить список на части.'),true)}
   finally{cutter?.terminate();cutter=null;freeze(false);run.textContent='Собрать заново';cancel=null;advance=null}
 }
 run.onclick=start;setMode('tag',true);
 return {setMode};
}
