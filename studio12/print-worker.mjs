import {engine,sculpt} from '../sculpt.mjs?v=studio10';
import {split,options} from './parts.mjs?v=studio10';
async function json(url){
 const r=await fetch(new URL(url,import.meta.url));
 if(!r.ok)throw Error('Данные для 3D пока недоступны. Обновите страницу.');
 return r.json();
}
self.onmessage=async ({data:{h,photo}})=>{
 try{
 if(h.pose==='bear'){
   const [{bear},lib]=await Promise.all([import('./bear.mjs?v=studio8'),engine()]);
   const full=bear(lib);
   self.postMessage({full},[full.vertices.buffer,full.triangles.buffer]);return;
 }
 const [lib,ref,font]=await Promise.all([engine(),json('../models/face-mesh.json'),json('../assets/stencil-glyphs.json')]);
 const full=sculpt(lib,ref,font,options(h,photo));
 const parts=split(lib,full);
 const result={full,...parts};
 self.postMessage(result,Object.values(result).flatMap(m=>[m.vertices.buffer,m.triangles.buffer]));
 }catch(e){self.postMessage({error:e.message||'Не удалось построить фигурку.'})}
 finally{self.close()}
};
