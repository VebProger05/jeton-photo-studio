'use strict';
self.window=self;
importScripts('vendor/clipper-6.4.2.js','cad-core.js','custom-geometry.js','pen.js','lace.js','jeton-composition.js','vector-svg.js');
let base,template,glyphs,model;
const art=new Map();
self.onmessage=({data})=>{
 try{
  if(data.init){({base,template,glyphs,model}=data.init);return}
  const {name,style,shape,variant}=data;
  if(data.pixels)art.set(style,data.pixels);
  let result;
  if(['script','block'].includes(style)){
    let last;
    for(const i of [variant,...[0,1,2].filter(v=>v!==variant)]){
      try{result=JetonLace.build({phrase:name,style,shape,template,glyphs,model,variant:i});break}catch(e){last=e}
    }
    if(!result)throw last;
  }else{
    result=JetonComposition.compose({form:'oval',theme:style,phrase:name,base,template,glyphs,pixels:art.get(style)});
  }
  const {file,gap,geometry,path}=result;
  self.postMessage({geometry,gap,file,path:path||shapePath(geometry.profiles),svg:jetonVectorSvg(geometry),pdf:catalogPDF(result)});
 }catch(e){self.postMessage({error:e.message})}
};
