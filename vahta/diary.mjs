// The studio is static. Keep recordings in IndexedDB, separate from project
// exports, URL state, and public comparison previews. Never store DOM nodes.
const database='vahta.mishutka.1',collection='conversations';
const fallback=new Map();
export function localDiary(){
 let key='guest';
 try{const name=JSON.parse(localStorage.getItem('vahta.studio.profile'))?.name?.trim();if(name)key='profile:'+name.slice(0,128)}catch{}
 const preview=window!==window.top&&new URLSearchParams(location.search).has('preview');
 let available=false;
 try{available=!preview&&!!window.indexedDB}catch{}
 let db,offline=!available;
 const rows=preview?[]:fallback.get(key)||[];
 if(!preview)fallback.set(key,rows);
 function load(){
  if(!available)return Promise.resolve(false);
  return new Promise(resolve=>{
   let done=false;
   const end=ok=>{if(done)return;done=true;clearTimeout(timer);offline=!ok;resolve(ok)};
   const timer=setTimeout(()=>end(false),2200);
   try{
    const req=indexedDB.open(database,1);
    req.onupgradeneeded=()=>req.result.createObjectStore(collection);
    req.onerror=()=>end(false);
    req.onsuccess=()=>{
     if(done){req.result.close();return}
     db=req.result;
     db.onversionchange=()=>{offline=true;db.close()};
     const op=db.transaction(collection).objectStore(collection).get(key);
     op.onerror=()=>end(false);
     op.onsuccess=()=>{
      if(done)return;
      if(Array.isArray(op.result)){
       const clean=op.result.filter(row=>row&&typeof row.question==='string'&&typeof row.text==='string'&&Number.isFinite(row.time)&&!isNaN(new Date(row.time))&&Array.isArray(row.buttons));
       rows.splice(0,rows.length,...clean.slice(-30));
      }else rows.length=0;
      end(true);
     };
    };
   }catch{end(false)}
  });
 }
 function save(){
  if(offline||!db)return Promise.resolve(false);
  return new Promise(resolve=>{
   try{
    const txn=db.transaction(collection,'readwrite');
    const store=txn.objectStore(collection);
    if(rows.length)store.put(rows.map(({play,...data})=>data),key);else store.delete(key);
    txn.oncomplete=()=>resolve(true);
    txn.onabort=()=>resolve(false);
   }catch{resolve(false)}
  });
 }
 return {load,rows,save,close:()=>db?.close(),name:key.startsWith('profile:')?key.slice(8):''};
}
