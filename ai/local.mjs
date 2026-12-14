export function infer(task,value,signal,progress=()=>{}){
  return new Promise((resolve,reject)=>{
    signal?.throwIfAborted?.();
    const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
    let timer;
    function done(fn,arg){
      clearTimeout(timer);
      w.terminate();signal?.removeEventListener('abort',cancel);
      fn(arg);
    }
    function cancel(){done(reject,new DOMException('Cancelled','AbortError'))}
    signal?.addEventListener('abort',cancel,{once:true});
    timer=setTimeout(()=>done(reject,Error('Timeout')),['scene','tag'].includes(task)?40000:180000);
    w.onmessage=({data})=>{
      if(data.message)progress(data.message);
      else if(data.error)done(reject,Error(task));
      else done(resolve,data.result);
    };
    w.onerror=()=>done(reject,Error(task));
    w.postMessage({task,value});
  });
}
