// A link reconstructs an order from data, never from an executable or a remote ZIP.
// Send only cropped 256×256 face pixels, face landmarks and optional relative depth, not a camera file or EXIF.
const $=id=>document.getElementById(id);
const jobs=()=>new URL('./api/jobs',document.baseURI).href;
const head={'X-Studio':'v1'};
const api=(url,options={})=>fetch(url,{...options,cache:'no-store',redirect:'error',referrerPolicy:'same-origin',signal:AbortSignal.timeout(35000)});
const base64=arr=>btoa(String.fromCharCode(...arr)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const raw=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
const code=key=>crypto.subtle.importKey('raw',key,{name:'AES-GCM'},false,['encrypt','decrypt']);
const idRx=/^[0-9]{13}-[0-9a-f]{32}$/;
const check=ok=>{if(!ok)throw Error('Данные повреждены. Попросите отправителя создать новую ссылку.')};
function validate(s){
 check(s?.version===1&&s.info&&typeof s.info==='object'&&Object.keys(s.info).length<=18);
 check(Object.entries(s.info).every(([k,v])=>k.length<45&&typeof v==='string'&&v.length<=610));
 check(/^SF-[0-9A-F]{10}$/.test(s.info['Номер']));
 check(['polar','shirt','signal','armor','robe','suit'].includes(s.clothes)&&['helmet','knot','crop','long'].includes(s.hair)&&['none','hammer','tablet'].includes(s.gear));
 check(['paint','stone','clay','bronze'].includes(s.finish)&&Number.isSafeInteger(s.height)&&s.height<=180&&s.height>=70);
 check(s.handSide===undefined||['left','right'].includes(s.handSide));
 if(s.depth!=null)check(!!s.points&&typeof s.depth==='string'&&s.depth.length===21846&&/^[A-Za-z0-9_-]+$/.test(s.depth)&&raw(s.depth).length===16384);
 check(typeof s.name==='string'&&s.name.length<=20);
 if(s.points!==null)check(Array.isArray(s.points)&&s.points.length===468&&s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<1000)));
}
export async function seal(s,pixels){
  validate(s);
  const bytes=new TextEncoder().encode(JSON.stringify(s)),len=pixels?.length||0;
  check((s.points?262144:0)===len&&bytes.length<120000);
  const packet=new Uint8Array(4+bytes.length+len);
  new DataView(packet.buffer).setUint32(0,bytes.length);packet.set(bytes,4);
  if(len)packet.set(pixels,4+bytes.length);
  const key=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await code(key),packet));
  const body=new Uint8Array(16+cipher.length);
  new DataView(body.buffer).setUint32(0,0x53334d31);body.set(iv,4);body.set(cipher,16);
  return {body,secret:base64(key)};
}
export async function unseal(data,k){
  check(data.byteLength<=393216&&data.byteLength>48&&new DataView(data).getUint32(0)===0x53334d31);
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(4,16)},await code(raw(k)),data.slice(16));
  const n=new DataView(clear).getUint32(0),s=JSON.parse(new TextDecoder().decode(clear.slice(4,n+4)));
  validate(s);check(clear.byteLength===4+n+(s.points?262144:0));
  s.photo=s.points?{points:s.points,pixels:new Uint8ClampedArray(clear,4+n),depth:s.depth?raw(s.depth):undefined}:null;return s;
}
export function ready(){return !!(document.querySelector('meta[name=order-links]')&&crypto.subtle&&AbortSignal.timeout)}
export function controls(){
  let rev=0,token;
  const panel=$('linkPanel'),issue=$('makeLink'),out=$('linkResult'),addr=$('accessLink'),note=$('linkNote');
  async function revoke(t){
    const res=await api(jobs()+'/'+t.id,{method:'DELETE',headers:{...head,'X-Revoke':t.cancel}});
    if(!res.ok&&![404,410].includes(res.status))throw Error();
  }
  $('revokeLink').onclick=async()=>{
    if(!token)return;
    const v=rev,t=token;
    $('revokeLink').disabled=true;
    try{await revoke(t);if(v===rev){out.hidden=true;addr.value='';issue.hidden=false;token=null;note.textContent='Доступ закрыт. Уже скачанные копии останутся у получателей.'}}
    catch{if(v===rev)note.textContent='Не удалось удалить ссылку. Попробуйте ещё раз.'}
    finally{$('revokeLink').disabled=false}
  };
  $('copyAccess').onclick=async()=>{
    addr.focus();addr.select();
    try{await navigator.clipboard.writeText(addr.value);note.textContent='Ссылка скопирована. Передайте её только выбранному мастеру.'}
    catch{note.textContent='Скопируйте выделенную ссылку и передайте её мастеру.'}
  };
  $('shareAccess').hidden=!navigator.share;
  $('shareAccess').onclick=async()=>{try{await navigator.share({title:'Заявка на 3D-печать',url:addr.value})}catch(e){if(e.name!=='AbortError')note.textContent='Скопируйте ссылку вручную.'}};
  function reset(){
    rev++;token=null;panel.hidden=true;out.hidden=true;addr.value='';issue.disabled=issue.hidden=false;note.textContent='';issue.onclick=null;
  }
  function show(current,info){
   if(!ready())return;
   const version=rev;
   panel.hidden=false;
   issue.onclick=async()=>{
    issue.disabled=true;note.textContent='Шифруем заявку и готовим ссылку…';
    try{
      const {clothes,gearKey,hairKey,name,height,finish,photo,handSide}=current;
      const {body,secret}=await seal({version:1,clothes,handSide,depth:photo?.depth?base64(photo.depth):null,gear:gearKey,hair:hairKey,name,height,finish,info,points:photo?.points||null},photo?.pixels);
      if(version!==rev)return;
      const res=await api(jobs(),{method:'POST',headers:{...head,'Content-Type':'application/octet-stream'},body});
      if(res.status===429)throw Error('Превышен лимит заявок. Скачайте ZIP или попробуйте позже.');
      if(!res.ok)throw Error();
      const t=await res.json();check(idRx.test(t.id)&&/^[0-9a-f]{32}$/.test(t.cancel));
      if(version!==rev){await revoke(t);return}
      token=t;
      const url=new URL(location.pathname,location.origin);url.hash='request='+t.id+'.'+secret;
      addr.value=url.href;
      $('activeUntil').textContent='Доступ до '+new Date(t.until).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})+' по вашему времени. Отозвать ссылку можно до закрытия этого окна.';
      out.hidden=false;issue.hidden=true;note.textContent='Готово. Передайте ссылку мастеру.';
      out.scrollIntoView({block:'nearest'});
    }catch(e){if(version===rev)note.textContent=/^Превышен/.test(e.message)?e.message:'Ссылка сейчас недоступна. Передайте ZIP или повторите попытку.'}
    finally{if(version===rev)issue.disabled=false}
   };
  }
  return {reset,show};
}
function workerBuild(s){
  const w=new Worker(new URL('./figure-worker.mjs',import.meta.url),{type:'module'});
  return new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{w.terminate();fail(Error())},60000);
    w.onmessage=e=>{clearTimeout(timer);if(e.data.error)fail(Error());else ok(e.data.mesh)};
    w.onerror=()=>{clearTimeout(timer);fail(Error())};
    w.postMessage({gear:s.gear,handSide:s.handSide,hair:s.hair,clothes:s.clothes,photo:s.photo,name:s.name});
  });
}
let receiverEpoch=0;
export function receive(hash){
  const dialog=$('collect'),fetchBtn=$('collectBtn'),status=$('collectNote'),download=$('collectSave'),canvas=$('collectImg'),list=$('collectInfo');
  const id=++receiverEpoch,valid=()=>receiverEpoch===id&&dialog.open;
  const m=hash.match(/^#request=([0-9]{13}-[0-9a-f]{32})\.([-_A-Za-z0-9]{43})$/);
  list.replaceChildren();canvas.hidden=download.hidden=true;download.onclick=null;fetchBtn.disabled=false;
  fetchBtn.hidden=!m||!ready();status.textContent=fetchBtn.hidden?'Некорректная ссылка. Попросите отправителя создать новую.':'Открывайте заявки только от знакомых отправителей. Ссылка действует 72 часа с момента создания.';
  dialog.onclose=()=>{receiverEpoch++;download.onclick=fetchBtn.onclick=null;list.replaceChildren();canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);if(location.hash===hash)location.replace('#home')};
  if(!dialog.open)dialog.showModal();
  fetchBtn.onclick=async()=>{
    if(!m||!valid())return;
    status.textContent='Загружаем зашифрованные данные…';fetchBtn.disabled=true;
    try{
      const res=await api(jobs()+'/'+m[1],{headers:head});
      if(!valid())return;
      if([410,404].includes(res.status)){status.textContent='Срок ссылки истёк или отправитель её отозвал.';fetchBtn.hidden=true;return}
      if(!res.ok)throw Error();
      const s=await unseal(await res.arrayBuffer(),m[2]);
      if(!valid())return;
      status.textContent='Создаём объёмную модель и готовим файлы…';
      const [mesh,{makeBundle,poseCanvas}]=await Promise.all([workerBuild(s),import('./parcel.mjs')]);
      if(!valid())return;
      const png=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
      const encode=async pixels=>{
        const c=document.createElement('canvas');c.width=c.height=256;
        c.getContext('2d').putImageData(new ImageData(pixels,256,256),0,0);
        return new Uint8Array(await (await png(c)).arrayBuffer());
      };
      poseCanvas(canvas,mesh,s.finish);
      const data=await makeBundle(mesh,s.height,s.finish,encode,await png(canvas),s.info);
      if(!valid())return;
      for(const [k,v] of Object.entries(s.info)){if(!v)continue;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;list.append(dt,dd)}
      download.onclick=()=>downloadFile(new Blob([data],{type:'application/zip'}),s.info['Номер']+'.zip');
      download.hidden=canvas.hidden=false;fetchBtn.hidden=true;status.textContent='Проверьте параметры. Архив содержит STL, 3MF, PNG и текст заявки.';
    }catch(e){if(valid())status.textContent='Не удалось открыть заявку. Проверьте ссылку и подключение к интернету.'}
    finally{if(valid())fetchBtn.disabled=false}
  };
}
