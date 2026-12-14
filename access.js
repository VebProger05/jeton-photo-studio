// The existing GitHub Pages owner's controls apply to both editors.
(()=>{
 let lock=null,checking=false;
 function cover(value){
   if(!value){lock?.remove();lock=null;document.body.inert=false;return}
   if(!lock){
     lock=document.createElement('div');
     lock.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:9999;background:#152b27;color:white;font:600 19px/1.6 system-ui;padding:25px;text-align:center';
     lock.setAttribute('role','alert');document.documentElement.append(lock);
   }
   for(const d of document.querySelectorAll('dialog[open]'))d.close();
   document.body.inert=true;lock.textContent=value;
 }
 async function check(){
   if(checking)return;checking=true;
   try{
     const options={cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(18000)};
     const [flag,status]=await Promise.all(['stop.json','status.json'].map(url=>fetch(url,options)));
     if(flag.status!==404&&!flag.ok||status.status!==404&&!status.ok)throw Error();
     const cfg=status.ok?await status.json():{},stop=flag.ok?await flag.json().catch(()=>({})):null;
     cover(flag.ok||cfg.enabled===false?stop?.message||cfg.message||'Доступ приостановлен владельцем.':'');
   }catch{cover('Нет связи с сервером. Проверьте подключение и обновите страницу.')}
   finally{checking=false}
 }
 window.addEventListener('DOMContentLoaded',()=>{check();setInterval(check,60000)});
})();
