// Microphone access is initiated only by a deliberate press, never by opening
// a dialog. Stopping or cancelling releases the capture tracks immediately.
export const canRecord=()=>!!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export const mmss=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0');
export function capture({signal,limit=60,onStart,onTick,onSave,onFailure}){
 let active=true,rec,stream,interval,origin;
 const chunks=[];
 const elapsed=()=>origin?(performance.now()-origin)/1000:0;
 const release=()=>{
  clearInterval(interval);
  signal.removeEventListener('abort',cancel);
  document.removeEventListener('visibilitychange',background);
  window.removeEventListener('pagehide',cancel);
  if(rec?.state==='recording')try{rec.stop()}catch{}
  stream?.getTracks().forEach(t=>t.stop());
 };
 function cancel(){active=false;release()}
 function fail(error){
  if(!active)return;
  cancel();
  onFailure(error?.name==='NotAllowedError'?'Нет доступа к микрофону. Разрешите его в настройках сайта.':'Запись недоступна. Проверьте подключение микрофона.');
 }
 function stop(){if(!origin)cancel();else release()}
 function background(){
  if(!document.hidden)return;
  if(origin)stop();
  else {cancel();onFailure('Запись прервана. Нажмите на микрофон ещё раз.')}
 }
 if(!signal.aborted){
  signal.addEventListener('abort',cancel,{once:true});
  document.addEventListener('visibilitychange',background);
  window.addEventListener('pagehide',cancel,{once:true});
  (async()=>{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!active||signal.aborted){cancel();return}
   const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported?.(t));
   rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),audioBitsPerSecond:64000});
   rec.ondataavailable=e=>{if(active&&e.data.size)chunks.push(e.data)};
   rec.onerror=fail;
   rec.onstop=()=>{
    release();
    if(!active||signal.aborted)return;
    if(!chunks.length)return fail();
    active=false;
    const blob=new Blob(chunks,{type:chunks[0].type||rec.mimeType});
    onSave({blob,duration:elapsed()});
   };
   rec.start();origin=performance.now();
   interval=setInterval(()=>{const t=elapsed();onTick?.(Math.min(t,limit));if(t>=limit)stop()},200);
   onStart?.();
  })().catch(fail);
 }
 return {stop,cancel};
}
