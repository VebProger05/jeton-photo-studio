import {inkId} from '../workwear.mjs?v=studio6';

// The authored soles pass into a plinth that tops out at Z=10.81. Keep the
// remaining mesh in portrait space, including the UV coordinates of the face.
const cut=10.8984375, thickness=5, radius=40;
export function mountFigure({Manifold:M,CrossSection:CS,Mesh},full,height){
  const {vertices,triangles,colors,centerX=0}=full;
  const scale=(height-thickness)/(full.maxZ-cut);
  if(!Number.isFinite(scale)||scale<=0)throw Error('Проверьте высоту фигурки.');
  const minZ=Math.fround(cut-thickness/scale);
  const subject=M.reserveIDs(1);
  const model=new M(new Mesh({
    numProp:3,vertProperties:vertices,triVerts:triangles,
    runIndex:new Uint32Array([0,triangles.length]),runOriginalID:new Uint32Array([subject]),
    faceID:Uint32Array.from({length:triangles.length/3},(_,i)=>i)
  }));
  const figure=model.trimByPlane([0,0,1],cut);
  // The only contact with the upper ring is a flat Ø80 mm underside.
  const profile=[[0,0],[radius,0],[radius,3.1],[radius-.14,3.26],
    [radius-.14,3.81],[radius,3.97],[radius,4.7],[radius-.3,5],[0,5]];
  const plate=new CS([profile.map(([r,z])=>[r/scale,z?cut+(z-thickness)/scale:minZ])],'EvenOdd')
    .revolve(192).translate([centerX,0,0]).asOriginal();
  const solid=figure.add(plate);
  if(solid.status()!=='NoError'||solid.isEmpty()||solid.decompose().length!==1)
    throw Error('Не удалось соединить фигурку с круглым основанием. Уменьшите высоту героя.');
  const mesh=solid.getMesh(),v=mesh.vertProperties,t=mesh.triVerts;
  const inks=new Uint8Array(t.length/3),base=inkId('base'),trim=inkId('trim'),snow=inkId('white'),sole=inkId('sole');
  const plateID=plate.originalID();
  for(let j=0;j<mesh.runOriginalID.length;j++){
    const id=mesh.runOriginalID[j];
    for(let i=mesh.runIndex[j];i<mesh.runIndex[j+1];i+=3){
      if(id===subject)inks[i/3]=colors?.[mesh.faceID[i/3]]??base;
      else if(id===plateID){
        const z=((v[3*t[i]+2]+v[3*t[i+1]+2]+v[3*t[i+2]+2])/3-minZ)*scale;
        inks[i/3]=z>4.7?snow:z>3.1&&z<3.97?trim:base;
      }else inks[i/3]=sole;
    }
  }
  // A tall figure keeps its requested height. Measure the unsupported
  // outer edge of the cut face so the slicer can add supports if needed.
  let overhang=0;
  for(let i=0;i<v.length;i+=3){
    if(Math.abs(v[i+2]-cut)<.00001)
      overhang=Math.max(overhang,Math.hypot(v[i]-centerX,v[i+1])*scale-radius);
  }
  const bounds=solid.boundingBox(),dims=bounds.max.map((x,i)=>x-bounds.min[i]);
  return {...full,vertices:v,triangles:t,colors:inks,dims,volume:solid.volume(),
    minZ,scale,centerX,overhang:Math.ceil(overhang*10)/10};
}
