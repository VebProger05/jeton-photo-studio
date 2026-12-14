// Every task runs in its own short-lived worker. All weights come from this site.
const here=new URL('./',import.meta.url);
const file=async name=>{
  const r=await fetch(new URL(name,here));
  if(!r.ok)throw Error('Missing local asset '+name);
  return r;
};
const binary=async name=>new Uint8Array(await (await file(name)).arrayBuffer());
const json=async name=>(await file(name)).json();
// Binary parts are served by GitHub Pages and reassembled in their original order.
const bundles={"depth": [27258801, 3], "decoder": [30727765, 3], "speech-runtime": [21596019, 2]};
async function join(name) {
  const [size,count]=bundles[name];
  const parts=await Promise.all(Array.from({length:count},(_,i)=>binary(name+'.part'+i+'.bin')));
  const bytes=new Uint8Array(size);
  let offset=0;
  for(const chunk of parts){
    bytes.set(chunk,offset);
    offset+=chunk.length;
  }
  if(offset!==size) throw Error('Неполная загрузка модели. Обновите страницу и попробуйте снова.');
  return bytes;
}
async function runtime(){
  const ort=await import('../vendor/vision/ort.wasm.min.mjs');
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=new URL('../vendor/vision/',here).href;
  return ort;
}
function tokenize(s,words){
  const out=[2];
  for(const w of s.toLowerCase().match(/[а-яёa-z0-9]+|[^а-яёa-z0-9\s]/gu)||[]){
    let i=0,temp=[];
    while(i<w.length){
      let j=w.length;
      while(j>i){
        const id=words[(i?'##':'')+w.slice(i,j)];
        if(Number.isInteger(id)){temp.push(id);break}
        j--;
      }
      if(i===j){temp=[1];break}
      i=j;
    }
    out.push(...temp);if(out.length>=95)break;
  }
  return [...out.slice(0,95),3];
}
export async function makeReader(kind="scene"){
  const [ort,model,vocab,heads]=await Promise.all([runtime(),binary('russian.onnx'),json('words.json'),json('scenes.json')]);
  const {classes,w,b}=kind==='tag'?heads.tags:heads;
  const net=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
  return async s=>{
    const ids=tokenize(s,vocab),n=ids.length;
    const tensor=v=>new ort.Tensor('int64',BigInt64Array.from(v,x=>BigInt(x)),[1,n]);
    const inputs={input_ids:tensor(ids),attention_mask:tensor(ids.map(()=>1)),token_type_ids:tensor(ids.map(()=>0))};
    const out=(await net.run(inputs))[net.outputNames[0]].data;
    const m=out.length/n,mean=new Float32Array(m);
    for(let i=0;i<out.length;i++)mean[i%m]+=out[i]/n;
    function unit(v){const mag=Math.hypot(...v)||1;return Array.from(v,x=>x/mag)}
    const x=unit(out.subarray(0,m)).concat(unit(mean));
    const logits=w.map((row,j)=>row.reduce((sum,c,i)=>sum+c*x[i],b[j]));
    const p=logits.map(v=>Math.exp(v-Math.max(...logits))),total=p.reduce((a,b)=>a+b,0);
    const rank=classes.map((key,i)=>({key,confidence:p[i]/total})).sort((a,b)=>b.confidence-a.confidence);
    return rank[0];
  };
}
export async function depthMap(pixels,progress=()=>{}){
  if(pixels?.length!==262144)throw Error('Missing face');
  const [ort,model]=await Promise.all([runtime(),join('depth')]);
  progress('Оцениваем глубину портрета…');
  const net=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
  const n=294,buf=new Float32Array(n*n*3),mean=[.485,.456,.406],sd=[.229,.224,.225];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=Math.min(254.999,Math.max(0,(x+.5)*256/n-.5)),v=Math.min(254.999,Math.max(0,(y+.5)*256/n-.5));
    const i=4*(Math.floor(u)+256*Math.floor(v)),fx=u%1,fy=v%1;
    for(let c=0;c<3;c++){
      const p=i+c;
      const val=(pixels[p]*(1-fx)+pixels[p+4]*fx)*(1-fy)+(pixels[p+1024]*(1-fx)+pixels[p+1028]*fx)*fy;
      buf[c*n*n+y*n+x]=(val/255-mean[c])/sd[c];
    }
  }
  const input=new ort.Tensor('float32',buf,[1,3,n,n]);
  const out=(await net.run({pixel_values:input}))[net.outputNames[0]];
  const h=out.dims.at(-2),w=out.dims.at(-1),d=out.data;
  const values=[];
  for(let y=Math.floor(h*.19);y<h*.81;y+=2)for(let x=Math.floor(w*.19);x<w*.81;x+=2)values.push(d[y*w+x]);
  values.sort((a,b)=>a-b);
  const a=values[Math.floor(values.length*.03)],b=values[Math.floor(values.length*.98)];
  if(!(b>a))throw Error('Depth unavailable');
  const map=new Uint8ClampedArray(128*128);
  for(let i=0;i<map.length;i++){
    const y=Math.floor((Math.floor(i/128)+.5)*h/128),x=Math.floor((i%128+.5)*w/128);
    map[i]=10+235*(d[y*w+x]-a)/(b-a);
  }
  return map;
}
export async function hear(audio,progress){
  const {env,pipeline}=await import('./transformers.min.js');
  env.backends.onnx.wasm.wasmPaths=here.href;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.wasmBinary=(await join('speech-runtime')).buffer;
  env.allowRemoteModels=false;env.allowLocalModels=true;
  env.useBrowserCache=false;env.useFSCache=false;env.localModelPath=here.href;
  env.useCustomCache=true;
  const local=['tokenizer.json','tokenizer_config.json','config.json','preprocessor_config.json','generation_config.json'];
  // The merged decoder is split to keep each file below the web upload limit.
  env.customCache={
    async match(key){
      const name=String(key).split('/').pop();
      if(name==='encoder_model_quantized.onnx')return file('encoder.bin');
      if(name==='decoder_model_merged_quantized.onnx'){
        const data=await join('decoder');
        return new Response(data,{headers:{'Content-Length':String(data.byteLength),'Content-Type':'application/octet-stream'}});
      }
      if(local.includes(name))return file(name);
      return new Response('',{status:404});
    },
    async put(){}
  };
  const decode=await pipeline('automatic-speech-recognition','whisper',{device:'wasm',dtype:'q8'});
  progress('Распознаём речь на устройстве…');
  const out=await decode(audio,{language:'russian',task:'transcribe',max_new_tokens:125,do_sample:false});
  return out.text.trim();
}
if(typeof self!=='undefined'&&typeof window==='undefined')self.onmessage=async({data:{task,value}})=>{
  const progress=message=>self.postMessage({message});
  try{
    let result;
    if(task==='scene'||task==='tag')result=await (await makeReader(task))(value);
    else if(task==='depth')result=await depthMap(value,progress);
    else if(task==='speech')result=await hear(value,progress);
    else throw Error('Unsupported task');
    self.postMessage({result});
  }catch(e){console.error(task,e);self.postMessage({error:true})}
  finally{self.close()}
};
