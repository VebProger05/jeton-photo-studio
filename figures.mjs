import {infer} from './ai/local.mjs';
import {attachOrders,clothesTitles} from './parcel.mjs';
import {makeViewer} from './figure-view.mjs';
import {stl,mf} from './figure-files.mjs';
import {analyze} from './portrait.mjs';

export async function initFigures() {
  const el=id=>document.getElementById(id);
  const viewer=makeViewer(el('statue')),file=el('faceFile'),name=el('plinthName'),hair=el('hair'),height=el('height');
  let reading=null,refining=null;
  const side=el('handSide'),gear=el('gear'),wish=el('wish'),looks=[...document.querySelectorAll('[data-look]')];
  let kind='Без портрета';
  const status=el('figureStatus'),faceStatus=el('faceStatus'),saveSTL=el('saveSTL'),saveMF=el('saveMF'),savePNG=el('savePNG');
  const get=group=>document.querySelector('input[name="'+group+'"]:checked').value;
  let revision=0,job=0,photo=null,mesh=null,building=false,detecting=false,packing=false,worker,pending;
  function notice(msg,error=false) {
    status.hidden=!msg;status.classList.toggle('error',error);status.textContent=msg;
  }
  function reveal(){
    if(!el('figureStudio').hidden&&matchMedia('(max-width:700px)').matches)window.scrollTo(0,0);
  }
  el('showFigure').onclick=()=>{viewer.preset('home');reveal()};
  function controls() {
    depthUI();
    el("applyWish").disabled=!!reading;
    el("applyWish").textContent=reading?"Подбираем…":"Применить";
    el("orderBottom").disabled=el("orderBtn").disabled=saveMF.disabled=savePNG.disabled=saveSTL.disabled=!mesh||detecting||building||packing||!!reading;
    el('figureWait').hidden=!(building||detecting);
    el('figureWait').textContent=refining?'ИИ уточняет рельеф лица…':detecting?'ИИ определяет черты лица…':'Собираем 3D-модель…';
    el('faceExample').disabled=el('facePick').disabled=detecting;
    el('faceDelete').hidden=!photo&&!detecting;
    el('portraitViews').hidden=!photo;
  }
  function dimensions(){
    const h=Number(height.value);
    el('heightOut').value=h+' мм';
    if(mesh){
      const size=mesh.dims.slice(0,2).map(v=>(v*h/mesh.maxZ).toLocaleString('ru-RU',{maximumFractionDigits:1}));
      el('figureDims').textContent=size.join(' × ')+' × '+h+' мм';
    }
  }
  function failure(message){
    building=false;mesh=null;controls();
    el('figureWait').textContent=message;el('figureWait').hidden=false;
    el('figureRetry').hidden=false;
    notice(message,true);
  }
  function schedule(delay=0){
    updateLook();
    const rev=++revision;
    clearTimeout(pending);worker?.terminate();
    building=true;mesh=null;controls();notice('');
    el('figureRetry').hidden=true;el('figureDims').textContent='';
    pending=setTimeout(()=>{
      if(rev!==revision)return;
      try{
        worker=new Worker(new URL('./figure-worker.mjs',import.meta.url),{type:'module'});
        worker.onmessage=({data})=>{
          if(rev!==revision)return;
          if(data.error){
            failure(/^[А-ЯЁ]/u.test(data.error)?data.error:'Не удалось собрать фигуру. Проверьте надпись или обновите страницу.');return;
          }
          mesh=data.mesh;building=false;viewer.set(mesh);dimensions();controls();
          el('statue').hidden=false;
          el('figureLabel').textContent=get('clothes')==='polar'&&gear.value==='tablet'?'Инженер':clothesTitles[get('clothes')];
          if(photo&&mesh.profile&&!faceStatus.classList.contains('error'))faceStatus.textContent='Голова повёрнута. Для лучшего сходства попробуйте фото анфас.';
        };
        worker.onerror=()=>{if(rev===revision)failure('Модуль 3D не загрузился. Откройте сайт через интернет и повторите.')};
        worker.postMessage({name:name.value,clothes:get('clothes'),gear:gear.value,handSide:side.value,hair:hair.value,photo});
      }catch{failure('Для построения модели откройте страницу в современном браузере через HTTPS.')}
    },delay);
  }
  el('figureRetry').onclick=()=>schedule();
  el('figureForm').onsubmit=e=>{e.preventDefault();schedule()};
  const presets={polar:['polar','none'],signal:['signal','hammer'],shirt:['shirt','hammer'],engineer:['polar','tablet']};
  const work=()=>['polar','signal','shirt'].includes(get('clothes'));
  const check=(group,v)=>{document.querySelector('input[name="'+group+'"][value="'+v+'"]').checked=true};
  function updateLook(){
    side.hidden=el('sideLabel').hidden=!work()||gear.value==='none';
    gear.hidden=el('gearLabel').hidden=!work();hair.options[0].disabled=!work();
    const paint=document.querySelector('[name="finish"][value="paint"]');
    paint.parentElement.hidden=paint.disabled=!work();
    if(!work()){
      if(hair.value==='helmet')hair.value='crop';
      if(get('finish')==='paint')check('finish','clay');
    }
    viewer.material(get('finish'));
    for(const b of looks){
      const [c,g]=presets[b.dataset.look];
      b.setAttribute('aria-pressed',String(c===get('clothes')&&g===gear.value));
    }
  }
  for(const b of looks)b.onclick=()=>{
    const [clothes,accessory]=presets[b.dataset.look];
    check('clothes',clothes);gear.value=accessory;hair.value='helmet';check('finish','paint');
    el('moreOutfits').open=false;viewer.preset('home');schedule();reveal();
  };
  side.onchange=gear.onchange=()=>{viewer.preset('home');schedule();reveal()};
  for(const item of document.querySelectorAll('input[name=clothes]'))item.onchange=()=>{
    if(work()){check('finish','paint');el('moreOutfits').open=false}
    else if(item.value==='armor')hair.value='knot';
    viewer.preset('home');schedule();reveal();
  };
  function cancelRead(){
    if(!reading)return;
    reading.abort();reading=null;controls();
  }
  function updatedManually(){
    cancelRead();
    if(wish.value.trim())el('wishStatus').textContent='Были ручные изменения. Проверьте прежний текст пожеланий перед отправкой.';
  }
  for(const look of looks)look.addEventListener('click',updatedManually);
  el('figureForm').addEventListener('input',e=>{if(e.target!==wish&&['clothes','finish','gear','handSide','hair','plinthName','height'].includes(e.target.name||e.target.id))updatedManually()});
  async function apply(){
    cancelRead();
    const {parts:x,warnings,context}=Brief.parse(wish.value),out=el('wishStatus');
    let actions=[],ai='';
    // A concrete requested garment always takes precedence over a scene suggestion.
    if(!x.clothes&&context.length>2&&/[а-яё]/iu.test(context)){
      const token=reading=new AbortController();controls();
      out.textContent='Подбираем образ по описанию. Первый запуск ruBERT загружает 12 МБ…';
      try{
        const {key,confidence}=await infer('scene',context,token.signal);
        if(reading!==token)return;
        if(key!=='none'&&confidence>=.69){
          const suggested=presets[key]||[key,'none'];
          x.clothes=suggested[0];
          if(!x.gear&&presets[key])x.gear=suggested[1];
          if(!x.hair)x.hair=presets[key]?'helmet':key==='armor'?'knot':'crop';
          ai='Образ подобран с ruBERT. ';
        }else if(!Object.keys(x).length)ai='Не удалось уверенно подобрать образ. ';
      }catch{
        if(reading!==token)return;
        ai='Модель ruBERT недоступна. ';
        if(/инженер|чертеж/i.test(context)){x.clothes='polar';x.gear??='tablet';x.hair??='helmet'}
      }finally{if(reading===token){reading=null;controls()}}
    }
    if(x.clothes){check('clothes',x.clothes);actions.push(x.clothes==='polar'&&x.gear==='tablet'?'Инженер':clothesTitles[x.clothes])}
    if(!x.clothes&&!work()&&((x.gear&&x.gear!=='none')||x.hair==='helmet'))check('clothes','polar');
    if(x.gear&&work()){gear.value=x.gear;actions.push(gear.selectedOptions[0].textContent)}
    if(x.handSide){
      side.value=x.handSide;
      if(work()&&gear.value!=='none')actions.push(x.handSide==='right'?'правая рука':'левая рука');
      else warnings.push('Чтобы выбрать руку, добавьте предмет.');
    }
    if(x.hair&&(x.hair!=='helmet'||work())){hair.value=x.hair;actions.push(hair.selectedOptions[0].textContent)}
    if(!work()&&(x.hair==='helmet'||(x.gear&&x.gear!=='none')||x.finish==='paint'))warnings.push('Каска, предметы и цвет доступны для рабочей одежды.');
    if(x.name!==undefined){name.value=x.name;actions.push(x.name?'«'+x.name+'»':'без надписи')}
    if(x.height){height.value=x.height;dimensions();actions.push(x.height+' мм')}
    if(x.finish&&(x.finish!=='paint'||work()))check('finish',x.finish);
    if(x.clothes&&work()&&!x.finish)check('finish','paint');
    if(x.finish&&(x.finish!=='paint'||work()))actions.push(document.querySelector('[name="finish"]:checked+span').textContent);
    el('moreOutfits').open=!work();
    out.textContent=ai+(actions.length?'Применено — '+actions.join(', ')+'. Проверьте модель.':wish.value.trim()?'Пожелание сохранится в заявке. Для модели выберите один из доступных образов.':'Сначала опишите желаемый образ.')+' '+warnings.join(' ');
    if(actions.length){viewer.preset('home');schedule();reveal()}
  }
  el('applyWish').onclick=apply;
  el('tryWish').onclick=()=>{wish.value='В белой рубашке и в белой каске. Молоток в правой руке. На подставке «Лучшему папе». Высота 15 см.';apply()};
  el('tryScene').onclick=()=>{wish.value='Папа проверяет чертежи на объекте. На подставке «С днём рождения!»';apply()};
  wish.oninput=()=>{cancelRead();el('wishStatus').textContent='Нажмите «Применить», чтобы обновить модель.'};
  const depthToggle=el('depthToggle'),depthStatus=el('depthStatus');
  function depthUI(){
    el('depthPanel').hidden=!photo;
    depthToggle.disabled=!photo||detecting&&!refining;
    depthToggle.setAttribute('aria-pressed',String(!!photo?.depth));
    depthToggle.textContent=refining?'Отменить обработку':photo?.depth?'Вернуть базовый рельеф':'Уточнить рельеф лица';
  }
  function resetDepth(){
    refining?.abort();refining=null;
    depthStatus.textContent=photo?.depth?'Уточнённый рельеф включён в 3D-модель.':'Depth Anything V2 · 27 МБ при первом запуске';
  }
  depthToggle.onclick=async()=>{
    if(!photo)return;
    if(refining){++job;resetDepth();detecting=false;controls();return}
    if(detecting)return;
    if(photo.depth){
      photo={...photo,depth:undefined};resetDepth();viewer.color(false);viewer.preset('face');schedule();reveal();return;
    }
    const token=refining=new AbortController(),n=++job;
    detecting=true;controls();
    depthStatus.textContent='Загружаем модель для оценки глубины…';
    try{
      const data=await infer('depth',photo.pixels,token.signal,msg=>{if(n===job)depthStatus.textContent=msg});
      if(job!==n)return;
      photo={...photo,depth:data};
      depthStatus.textContent='Рельеф уточнён по фото. Изменения войдут в STL и 3MF.';
      viewer.color(false);viewer.preset('face');schedule();reveal();
    }catch{if(n===job)depthStatus.textContent='Не удалось оценить глубину. Базовый рельеф сохранён. Проверьте соединение и повторите.'}
    finally{if(n===job){refining=null;detecting=false;controls()}}
  };
  for(const item of document.querySelectorAll('input[name=finish]'))item.onchange=()=>viewer.material(get('finish'));
  hair.onchange=()=>schedule();name.oninput=()=>schedule(380);height.oninput=dimensions;
  el('facePick').onclick=()=>file.click();
  el('photoShortcut').onclick=()=>file.click();
  el('cameraBtn').onclick=()=>el('useCamera').click();
  el('useCamera').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadFace(f)};
  async function loadFace(source){
    resetDepth();
    const n=++job;detecting=true;controls();faceStatus.textContent='Готовим портрет…';faceStatus.classList.remove('error');
    let img;
    try {
      const file=typeof source==='string'?await fetch(source).then(r=>{if(!r.ok)throw Error();return r.blob()}):source;
      if(file.size>12*1024*1024||!/^image\/(png|jpeg|webp)$/i.test(file.type))throw Error('Выберите PNG, JPG или WebP до 12 МБ.');
      img=await createImageBitmap(file);
      if(n!==job)return;
      if(!img.width||!img.height)throw Error('Файл не читается. Выберите другое фото.');
      faceStatus.textContent='ИИ обрабатывает фото на этом устройстве…';
      const result=await analyze(img);if(n!==job)return;
      photo=result;resetDepth();kind=typeof source==='string'?'Портрет из примера':'Личный портрет';
      const thumb=el('faceThumb');
      thumb.getContext('2d').putImageData(new ImageData(photo.pixels,256,256),0,0);
      thumb.hidden=false;
      el('facePickText').textContent='Заменить фото';
      faceStatus.textContent='Портрет загружен. Сравните виды «С фото» и «Рельеф».';
      viewer.color(true);viewer.preset('face');schedule();reveal();
    } catch(e) {
      if(n!==job)return;
      faceStatus.classList.add('error');
      faceStatus.textContent=(/^[А-ЯЁ]/u.test(e.message)?e.message:'Фото не обработано. Проверьте формат и подключение к интернету.')+(photo?' Оставлен предыдущий портрет.':'');
    } finally {img?.close();if(n===job){detecting=false;el('faceThumb').hidden=!photo;if(!revision)schedule();else controls()}}
  }
  el('faceExample').onclick=()=>loadFace('examples/portrait.png');
  el('faceDelete').onclick=()=>{
    job++;photo=null;resetDepth();kind='Без портрета';detecting=false;file.value='';
    el('facePickText').textContent='Загрузить фото';
    el('faceThumb').hidden=true;el('faceThumb').getContext('2d').clearRect(0,0,256,256);
    faceStatus.textContent='Один человек анфас. JPG, PNG или WebP до 12 МБ. Обработка в браузере.';faceStatus.classList.remove('error');
    viewer.preset('home');schedule();
  };
  file.onchange=()=>{const f=file.files[0];file.value='';if(f)loadFace(f)};
  for(const b of document.querySelectorAll('[data-pose]'))b.onclick=()=>viewer.preset(b.dataset.pose);
  el('statuePlus').onclick=()=>viewer.zoom(1.19);el('statueMinus').onclick=()=>viewer.zoom(1/1.19);
  el('colored').onclick=()=>viewer.color(true);el('plain').onclick=()=>viewer.color(false);
  viewer.onChange(state=>{
    el('colored').setAttribute('aria-pressed',String(state.colored));
    el('plain').setAttribute('aria-pressed',String(!state.colored));
    el('facePose').setAttribute('aria-pressed',String(state.focus));
  });
  const canvasBlob=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
  async function encodePNG(pixels) {
    const c=document.createElement('canvas');c.width=c.height=256;
    c.getContext('2d').putImageData(new ImageData(pixels,256,256),0,0);
    return new Uint8Array(await (await canvasBlob(c)).arrayBuffer());
  }
  async function download(ext){
    if(!mesh||detecting||building||packing)return;
    const h=+height.value, prefix=(name.value.trim().replace(/[^\p{L}\p{N}\-]+/gu,'_')||'Фигурка')+'_'+h+'mm';
    const old=mesh;const originalFinish=get('finish');
    packing=true;controls();notice('Готовим '+ext.toUpperCase()+'…');
    try{
      let blob;
      if(ext==='stl')blob=stl(mesh,h);
      if(ext==='3mf')blob=await mf(mesh,h,get('finish'),encodePNG);
      if(ext==='png'){viewer.paint();blob=await canvasBlob(el('statue'))}
      if(mesh!==old||detecting||h!==+height.value||get('finish')!==originalFinish){notice('Параметры изменились. Скачайте новый вариант.');return;}
      downloadFile(blob,prefix+'.'+ext);notice(ext.toUpperCase()+' готов.');
    }catch(e){notice(/^[А-ЯЁ]/u.test(e.message)?e.message:'Не удалось создать файл. Повторите экспорт.',true)}
    finally{packing=false;controls()}
  }
  saveMF.onclick=()=>download('3mf');saveSTL.onclick=()=>download('stl');savePNG.onclick=()=>download('png');
  attachOrders(()=>({mesh,photo,handSide:side.value,hairKey:hair.value,gearKey:work()?gear.value:'none',name:name.value.trim(),height:+height.value,clothes:get('clothes'),kind:kind+(photo?.depth?' · рельеф по глубине':''),wish:wish.value.trim(),finish:get('finish'),hair:hair.selectedOptions[0].textContent,gear:work()?gear.selectedOptions[0].textContent+(gear.value!=='none'?(side.value==='right'?' в правой руке':' в левой руке'):''):''}),encodePNG,canvasBlob);
  // Start with the generic mesh. Run portrait inference only on a user action.
  building=true;controls();
  for(const control of el('figureForm').querySelectorAll('[data-init-control]'))control.disabled=false;
  el('figureStudio').removeAttribute('inert');el('figureStudio').setAttribute('aria-busy','false');
  el('faceThumb').hidden=true;
  schedule();
  return viewer;
}
