import {helmetFor} from './catalog.mjs?v=studio7';
// Both parts keep the assembled scale. The collar ends below z=73.2.
export const CUT=73.33,PIN=2.26,DEPTH=3.13,GAP=.21;
export function split(lib,mesh){
 const M=lib.Manifold,toSolid=m=>new M(new lib.Mesh({numProp:3,vertProperties:m.vertices,triVerts:m.triangles}));
 const whole=toSolid(mesh);
 const [top,bot]=whole.splitByPlane([0,0,1],CUT);
 // Keep the joint size independent of the chosen hat at equal print heights.
 const k=mesh.maxZ/102;
 const cylinder=(r,h)=>M.cylinder(h*k+.6,r*k,r*k,48).translate([0,0,CUT-.6]);
 const result=(solid,offset)=>{
 const pieces=solid.decompose().sort((a,b)=>b.volume()-a.volume());
 if(solid.status()!=='NoError'||!pieces.length||pieces.slice(1).some(t=>t.volume()>.001))throw Error('Не удалось отделить голову. Измените модель или портрет.');
 const m=pieces[0].translate([0,0,-offset]).getMesh();
 return {vertices:m.vertProperties,triangles:m.triVerts,maxZ:mesh.maxZ,centerX:offset?0:mesh.centerX};
 };
 return {head:result(top.subtract(cylinder(PIN+GAP,DEPTH+.34)),CUT),body:result(bot.add(cylinder(PIN,DEPTH)),0)};
}
export function options(h,photo){
 return {photo,name:h.name,nameLimit:65,clothes:h.pose==='cook'?'shirt':'polar',hair:h.pose==='cook'?'chef':helmetFor(h),handSide:h.pose==='hammer'?'right':'left',gear:h.pose==='hips'?'none':h.pose};
}
export function explode({head,body}){
 const gap=14,split=body.vertices.length;
 const vertices=new Float32Array(split+head.vertices.length),triangles=new Uint32Array(body.triangles.length+head.triangles.length);
 vertices.set(body.vertices);vertices.set(head.vertices,split);
 for(let i=split+2;i<vertices.length;i+=3)vertices[i]+=CUT+gap;
 triangles.set(body.triangles);triangles.set(head.triangles.map(n=>n+split/3),body.triangles.length);
 return {vertices,triangles,maxZ:head.maxZ+gap,centerX:body.centerX};
}
export function note(height,m){
 const f=x=>(x*height/102).toFixed(2).replace('.',',');
 return ['ВАХТА   /   Пробная сборка','Высота с подставкой '+height+' мм. Оба файла масштабированы одинаково. Единицы в слайсере — миллиметры.','Корпус body.stl, высота до стыка '+f(CUT*102/m.maxZ)+' мм. Штифт Ø '+f(PIN*2)+' мм, высота '+f(DEPTH)+' мм.','Голова head.stl, гнездо Ø '+f((PIN+GAP)*2)+' мм, глубина '+f(DEPTH+.34)+' мм.','Радиальный зазор '+f(GAP)+' мм. При замене головы используйте ту же высоту сборки для обеих деталей. Диаметр посадки одинаков для всех сюжетов одной высоты. При смене головного убора общая высота может немного измениться.','Это эскиз для пробы. Проверьте размеры, поддержки, усадку и посадку на вашем оборудовании до склейки. STL передаёт форму без цвета и фотографии.'].join('\r\n')
}
