// Two independent slip-fit rotors. Dimensions here and in every STL are millimetres.
// The original figure remains intact. Its first 7.8 nominal mm nest inside the tray.
import {companies} from './catalog.mjs?v=polar1';
import {inkId} from '../workwear.mjs';
import {stl} from '../figure-files.mjs';
import {strToU8,zipSync} from '../vendor/solid/fflate.mjs';

const radial=.35, seating=.45, roof=2, ledge=.55, engagement=4.5, axial=.55;
const chars=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ').replace(/[‑‐—–−]/g,'-').replace(/[«»“”]/g,'"').toUpperCase();

// Include the outer edge of the plinth, its relief and the exact section at the lip.
// Measuring the profile keeps the seat compatible with wide compositions too.
function measure(h,mesh) {
  const k=h.height/mesh.maxZ,centerX=mesh.centerX||0,z=7.8;
  const {vertices:v,triangles:t}=mesh;
  const points=[];
  for(let i=0;i<v.length;i+=3)if(v[i+2]<=z)points.push([(v[i]-centerX)*k,v[i+1]*k]);
  for(let i=0;i<t.length;i+=3)for(let j=0;j<3;j++){
    const a=t[i+j]*3,b=t[i+(j+1)%3]*3;
    if(v[a+2]>z||v[b+2]<=z)continue;
    const f=(z-v[a+2])/(v[b+2]-v[a+2]);
    points.push([(v[a]-centerX+(v[b]-v[a])*f)*k,(v[a+1]+(v[b+1]-v[a+1])*f)*k]);
  }
  if(!points.length||!(k>0))throw Error('Не удалось определить размеры основания фигурки.');
  const name=chars(h.name||'')||'ВАХТОВИК';
  const company=chars(h.companyText||'')||chars(companies[h.company]?.[0]||'Вахта');
  return {company,name,k,centerX,height:h.height,points,depth:z*k};
}

// Each glyph is one solid tangent to the disc. Embed its full width in the wall,
// allowing for the curvature at the outermost point of the glyph.
function lettering(CS,font,label,r,z,span,targets){
  const letters=Array.from(label,c=>{
    if(c===' ')return {width:.46,rings:[]};
    if(!Object.hasOwn(font,c))throw Error('Для знака «'+c+'» нет контура. Используйте буквы и цифры.');
    return font[c];
  });
  const spacing=.143;
  const length=letters.reduce((s,g)=>s+g.width+spacing,0)-spacing;
  const yy=letters.flatMap(g=>g.rings.flat().map(p=>p[1]));
  const lo=Math.min(...yy),hi=Math.max(...yy);
  // Use the entire circumference of the lower rotor if needed. Leave a gap
  // at the seam, even for the widest inscription on the smallest cylinder.
  const arc=targets?2*Math.PI*r-6:r*2.48;
  const size=Math.min(span/(hi-lo),arc/length, .34*r/Math.max(...letters.map(g=>g.width)));
  if(!Number.isFinite(size)||size<2.75)throw Error('Сократите надпись на диске или увеличьте размер фигурки.');
  const shapes=[];
  let pos=-length*.5,start=pos;
  for(const [i,glyph] of letters.entries()){
    const a=(pos+glyph.width*.5)*size/r;
    if(targets&&glyph.rings.length&&!letters[i+1]?.rings.length){
      // Rotate the midpoint of each word to the centre of the front view.
      targets.push(Math.round(-(start+pos+glyph.width)*.5*size/r*180/Math.PI));
    }
    pos+=glyph.width+spacing;
    if(!glyph.rings.length){start=pos;continue}
    const rings=glyph.rings.map(line=>line.map(([x,y])=>[(x-glyph.width*.5)*size,(y-(lo+hi)*.5)*size]));
    const inset=r-Math.sqrt(r*r-(glyph.width*size/2)**2)+.45;
    const solid=new CS(rings,'EvenOdd').extrude(inset+.63).rotate([90,0,0])
      .translate([0,inset-r,z]).rotate([0,0,a*180/Math.PI]);
    shapes.push(solid);
  }
  return shapes;
}

function construct({Manifold:M,CrossSection:CS},font,{points,...spec}){
  const {depth,k,company,name}=spec;
  const radius=Math.ceil(points.reduce((r,p)=>Math.max(r,Math.hypot(...p)),0)+seating+Math.max(3.2,3.5*k));
  const diameter=2*(radius+3);
  const spindle=Math.max(3.6,Math.ceil(k*3.7*4)/4),bore=spindle+radial;
  const foot=Math.max(3.4,3.5*k),lower=Math.max(9.8,10.4*k),floor=engagement+axial+roof;
  const upper=floor+depth;
  // Stack the contact surfaces at exactly the same precision as the STL vertices.
  const z1=Math.fround(foot+ledge),z2=z1+Math.fround(lower+ledge),rise=z2+Math.fround(floor);
  const axleTop=z2+engagement;
  const turn=path=>new CS([path],'EvenOdd').revolve(160);
  // Two narrow, integral thrust rings on each supporting face leave an air gap
  // between the broad faces. Both discs can be removed vertically for cleaning.
  const races=z=>[radius*.78,bore+3].flatMap(r=>[
    [r+1.08,z],[r+.65,z+ledge],[r-.65,z+ledge],[r-1.08,z]
  ]);
  const base=turn([
    [0,0],[radius+2.2,0],[radius+3,.8],[radius+3,foot-1.55],
    [radius+2.45,foot-1],[radius+1.9,foot-1],[radius+.9,foot],
    ...races(foot),[spindle+.65,foot],[spindle,foot+.65],
    [spindle,axleTop-.72],[spindle-.72,axleTop],[0,axleTop]
  ]);
  const body=(r,h)=>[
    [bore+.68,0],[r-.72,0],[r,.72],[r,h-1.6],
    [r+.39,h-1.22],[r+.39,h-.65],[r-.26,h]
  ];
  const r1=radius+.95,r2=radius;
  const bottom=turn([...body(r1,lower),...races(lower),[bore+.45,lower],[bore,lower-.45],[bore,.68]]);
  const seat=CS.hull(points).offset(seating,'Round',2,48).extrude(depth+1).translate([0,0,floor]);
  const top=turn([...body(r2,upper),[0,upper],[0,engagement+axial],[bore,engagement+axial],[bore,.68]])
    .subtract(seat);
  const wordAngles=[];
  function part(body,r,h,caption,attempt=0) {
    const main=body.asOriginal();
    if(r===r1)wordAngles.length=0;
    const text=caption?lettering(CS,font,caption,r,(h-.8)*.5,Math.min(h-3.7,7.5*k),r===r1?wordAngles:null):[];
    if(attempt)for(let i=0;i<text.length;i++)text[i]=text[i].rotate([0,0,[0,.13,-.19,.35][attempt]]);
    const object=text.length?M.union([main,...text]).simplify(.003):main;
    if(object.status()!=='NoError'||object.isEmpty()||object.decompose().length!==1)
      throw Error('Не удалось соединить надпись с диском. Проверьте текст.');
    const m=object.getMesh(),vertices=m.vertProperties,triangles=m.triVerts;
    const colors=new Uint8Array(triangles.length/3);
    const dark=inkId('base'),band=inkId('trim'),light=inkId('name'),steel=inkId('steel'),ivory=inkId('white');
    for(let j=0;j<m.runOriginalID.length;j++){
      const engraved=m.runOriginalID[j]!==main.originalID();
      for(let i=m.runIndex[j];i<m.runIndex[j+1];i+=3){
        const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2];
        const z=(vertices[a+2]+vertices[b+2]+vertices[c+2])/3;
        const d=Math.hypot(vertices[a]+vertices[b]+vertices[c],vertices[a+1]+vertices[b+1]+vertices[c+1])/3;
        colors[i/3]=engraved?(r===r1?light:ivory):!caption?
          (z>foot+.68?steel:z>foot-1.55?band:dark):
          (d>r-1&&z>h-1.6?band:z>h+.02||d<bore+.3?steel:dark);
      }
    }
    const mesh={vertices,triangles,colors,maxZ:object.boundingBox().max[2]};
    // A glyph edge may coincide with a cylinder edge at STL's float32 precision.
    // Check the actual export and shift the entire inscription by a fraction of a degree if needed.
    try{stl(mesh,mesh.maxZ)}
    catch(e){if(caption&&attempt<3)return part(body,r,h,caption,attempt+1);throw e}
    return mesh;
  }
  const parts=[part(base,radius+3,foot),part(bottom,r1,lower,company),part(top,r2,upper,name)];
  return {...spec,wordAngles,diameter,rise,totalHeight:spec.height+rise,spindle,bore,parts,levels:[0,z1,z2]};
}

const workerURL=new URL(import.meta.url);
if(workerURL.searchParams.get('build')==='turntable'&&typeof document==='undefined'){
  self.onmessage=async ({data})=>{
    try{
      const [{default:factory},response]=await Promise.all([
        import('../vendor/solid/manifold.mjs'),fetch(new URL('../assets/stencil-glyphs.json',import.meta.url))
      ]);
      if(!response.ok)throw Error('Не удалось загрузить контуры букв.');
      const lib=await factory();lib.setup();
      const kit=construct(lib,await response.json(),data);
      self.postMessage(kit,kit.parts.flatMap(m=>[m.vertices.buffer,m.triangles.buffer,m.colors.buffer]));
    }catch(e){self.postMessage({error:e.message})}
    finally{self.close()}
  };
}

export async function prepareStand(h,full,signal){
  signal?.throwIfAborted();
  const spec=measure(h,full);
  return new Promise((ok,no)=>{
    const url=new URL(workerURL);url.searchParams.set('build','turntable');
    const worker=new Worker(url,{type:'module'});
    const stop=()=>{worker.terminate();clearTimeout(timer);signal?.removeEventListener('abort',cancel)};
    const cancel=()=>{stop();no(new DOMException('Cancelled','AbortError'))};
    const fail=()=>{stop();no(Error('Не удалось собрать подставку. Попробуйте ещё раз.'))};
    const timer=setTimeout(fail,60000);
    signal?.addEventListener('abort',cancel,{once:true});
    worker.onerror=fail;
    worker.onmessage=({data})=>{stop();data.error?no(Error(data.error)):ok(data)};
    worker.postMessage(spec);
  });
}

// In a combined view preserve the original vertex and texture coordinates of the
// figure. Only the stand moves down. The name rotor and the figure turn as one.
export function standPreview(kit,{company=0,name=0,explode=false,figure=null}={}){
  const {parts,levels,diameter,depth,rise}=kit;
  const ratio=figure?1/kit.k:1,centerX=figure?kit.centerX:0;
  const air=explode?diameter*.29:0;
  const down=figure?rise+2*air:0;
  const seq=figure?[...parts,figure]:parts;
  const vertices=new Float32Array(seq.reduce((n,m)=>n+m.vertices.length,0));
  const triangles=new Uint32Array(seq.reduce((n,m)=>n+m.triangles.length,0));
  const colors=new Uint8Array(triangles.length/3);
  let v=0,t=0;
  for(const [i,m] of seq.entries()){
    if(i<3){
      const a=[0,company,figure?0:name][i]*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
      for(let j=0;j<m.vertices.length;j+=3){
        const x=m.vertices[j],y=m.vertices[j+1];
        vertices[v+j]=(x*co-y*si)*ratio+centerX;
        vertices[v+j+1]=(x*si+y*co)*ratio;
        vertices[v+j+2]=(m.vertices[j+2]+levels[i]+i*air-down)*ratio;
      }
    }else vertices.set(m.vertices,v);
    for(let j=0;j<m.triangles.length;j++)triangles[t+j]=m.triangles[j]+v/3;
    if(m.colors)colors.set(m.colors,t/3);
    v+=m.vertices.length;t+=m.triangles.length;
  }
  const minZ=-down*ratio,maxZ=figure?figure.maxZ:rise+depth+2*air;
  const dims=[0,1].map(i=>Math.max(diameter*ratio,figure?.dims?.[i]||0));dims.push(maxZ-minZ);
  return {...figure,vertices,triangles,colors,minZ,maxZ,centerX,dims};
}

export async function standZip(kit,figure=null){
  const f=x=>Number(x.toFixed(2)).toString().replace('.',',');
  const note=[
    'ВАХТА  /  Поворотная подставка  /  Пробная сборка',
    'Верхний диск — '+kit.name+'. Нижний — '+kit.company+'.',
    'Диаметр основания '+f(kit.diameter)+' мм. Фигурка '+f(kit.height)+' мм, вместе с подставкой '+f(kit.totalHeight)+' мм.',
    'Печатайте каждую деталь отдельно в миллиметрах, масштаб 100 %. STL не содержит цвета.',
    '',
    '1. Положите основание 01_axle.stl на стол осью вверх.',
    '2. Наденьте диск 02_company.stl сквозным отверстием на ось. Узкие кольцевые дорожки должны смотреть вверх.',
    '3. Наденьте верхний диск 03_name.stl круглым гнездом вниз. Проверьте свободное вращение обоих дисков.',
    '4. Поместите '+(figure?'фигурку 04_figure.stl':'фигурку из этого проекта высотой '+f(kit.height)+' мм')+' в фигурную выемку. При желании закрепите её только в выемке, оставив ось и дорожки свободными.',
    '',
    'Ось Ø '+f(2*kit.spindle)+' мм, оба отверстия Ø '+f(2*kit.bore)+' мм. Радиальный зазор '+f(radial)+' мм.',
    'Зазор над осью '+f(axial)+' мм. Выступ дорожек '+f(ledge)+' мм. Выемка для фигурки глубиной '+f(kit.depth)+' мм с запасом '+f(seating)+' мм по контуру.',
    'Оба диска съёмные. Для вращения достаточно оси и кольцевых дорожек, отдельные подшипники не нужны.',
    'До сборки проверьте усадку, зазоры и поддержки в слайсере. Уберите наплывы и остатки поддержек из гнезда, с оси и кольцевых дорожек. Примерьте детали без усилия.'
  ].join('\r\n');
  const entries={'README_RU.txt':strToU8('\uFEFF'+note)};
  const files=['01_axle.stl','02_company.stl','03_name.stl','04_figure.stl'];
  const parts=figure?[...kit.parts,figure]:kit.parts;
  for(const [i,m] of parts.entries())entries[files[i]]=new Uint8Array(await stl(m,i===3?kit.height:m.maxZ).arrayBuffer());
  return new Blob([zipSync(entries,{level:2})],{type:'application/zip'});
}
