// Three independent slip-fit rotors. Dimensions here and in every STL are millimetres.
// The original figure remains intact. Its first 7.8 nominal mm nest inside the tray.
import {companies} from './catalog.mjs?v=polar1';
import {inkId} from '../workwear.mjs';
import {stl} from '../figure-files.mjs';
import {strToU8,zipSync} from '../vendor/solid/fflate.mjs';

const radial=.35, seating=.45, roof=2, ledge=.55, engagement=4.5, axial=.55;
// Keep the original case on every surface, including the exported solids.
// Only map punctuation without its own outline in stencil-glyphs.json.
const chars=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ').replace(/[‑‐−]/g,'-').replace(/[“”„]/g,'"').replace(/‘/g,'’');
// Match the shipped stencil repertoire before committing a draft. The worker
// still checks the outlines when generating the solids.
export const missingGlyph=text=>chars(text).match(/[^ -~\u0400-\u045f–—«»№·×’]/u)?.[0];
const dedication='Держим слово. Работаем на максимуме. Стремимся вперёд.';
const groove=.56, spacing=.143, seam=6, minType=2.75;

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
  const name=chars(h.standName||'')||chars(h.name||'')||'Вахтовик';
  const company=chars(h.companyText||'')||chars(companies[h.company]?.[0]||'Вахта');
  const site=chars(h.standSite??'Уренгойское НГКМ');
  const note=chars(h.standNote??dedication);
  return {company,name,site,note,k,centerX,height:h.height,points,depth:z*k};
}

function typeset(font,label){
  return Array.from(label,c=>{
    if(c===' ')return {width:.46,rings:[]};
    if(!Object.hasOwn(font,c))throw Error('Для знака «'+c+'» нет контура. Используйте буквы и цифры.');
    return font[c];
  });
}
function width(letters){
  return letters.reduce((s,g)=>s+g.width,0)+spacing*Math.max(0,letters.length-1);
}

// Each glyph is one solid tangent to the disc. Embed its full width in the wall,
// allowing for the curvature at the outermost point of the glyph.
function lettering(CS,letters,r,z,span,targets){
  const length=width(letters);
  const yy=letters.flatMap(g=>g.rings.flat().map(p=>p[1]));
  const lo=Math.min(...yy),hi=Math.max(...yy);
  const size=Math.min(span/Math.max(1,hi-lo),(2*Math.PI*r-seam)/length,.34*r/Math.max(...letters.map(g=>g.width)));
  if(!Number.isFinite(size)||size<minType-.00001)throw Error('Сократите надпись на диске или увеличьте размер фигурки.');
  const shapes=[];
  let pos=-length*.5,start=pos;
  for(const [i,glyph] of letters.entries()){
    const a=(pos+glyph.width*.5)*size/r;
    if(glyph.rings.length&&!letters[i+1]?.rings.length){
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

// Balanced lines in the central rectangle of the bottom face. Prefer complete
// sentences for short mottos, then whole words. A long word may span lines.
function layoutNote(font,text,r){
  const sentences=text.replace(/([.!?]) /g,'$1\n').split('\n').map(s=>typeset(font,s));
  const words=text.split(' ').map(s=>typeset(font,s)),space=typeset(font,' ')[0];
  let best;
  function fit(lines,quality){
    const length=Math.max(...lines.map(width));
    const size=Math.min(r*.205,1.6*r/length,1.11*r/(lines.length*1.68));
    const score=size>=2.1?size*quality:size-2.1;
    if(!best||best.score<score)best={lines,size,score};
  }
  if(sentences.length>1)fit(sentences,1.3);
  for(let limit=6;limit<=38;limit+=.5){
    const lines=[];
    let current=[],broken=false;
    for(const word of words){
      if(current.length&&width([...current,space,...word])>limit){
        lines.push(current);current=[];
      }
      if(current.length)current.push(space);
      for(const g of word){
        if(width(current)+spacing+g.width>limit){
          lines.push(current);current=[];broken=true;
        }
        current.push(g);
      }
    }
    if(current.length)lines.push(current);
    fit(lines,broken ? .54 : 1);
  }
  return best;
}

// Recess the words into the foot, keeping the bearing face flat. Mirror the
// y coordinates in CAD so the text reads normally when turned over about X.
function engrave(CS,{lines,size},r){
  const rings=[];
  for(const [i,line] of lines.entries()){
    let left=-width(line)/2;
    const baseline=((lines.length-1)*.5-i)*1.68-.45;
    for(const glyph of line){
      for(const path of glyph.rings)rings.push(path.map(([x,y])=>[(x+left)*size,-(y+baseline)*size]));
      left+=glyph.width+spacing;
    }
  }
  // An engraved border and two compass points, clear of the inscription.
  for(const radius of [r+.33,r-.32])rings.push(Array.from({length:160},(_,i)=>{
    const a=2*Math.PI*i/160;
    return [Math.cos(a)*radius,Math.sin(a)*radius];
  }));
  for(const sign of [-1,1]){
    const y=sign*.745*r;
    rings.push([[0,-.099],[.027,-.027],[.084,0],[.027,.027],[0,.099],[-.027,.027],[-.084,0],[-.027,-.027]].map(([x,z])=>[x*r,y+z*r]));
    for(const side of [1,-1])rings.push([[.115,-.32],[.36,-.32],[.37,0],[.36,.32],[.115,.32],[.105,0]].map(([x,z])=>[side*x*r,y+z]));
  }
  return new CS(rings,'EvenOdd').extrude(groove+.3).translate([0,0,-.3]);
}

function construct({Manifold:M,CrossSection:CS},font,{points,...spec}){
  const {depth,k,company,name,site,note}=spec;
  const lines={site:typeset(font,site),company:typeset(font,company),name:typeset(font,name)};
  const wordAngles={site:[],company:[],name:[]};
  // Keep the seat accurately fitted, growing the shell only when the text
  // otherwise cannot clear the seam at the minimum readable letter height.
  const textRadius=(Math.max(...Object.values(lines).map(width))*minType+seam)/(Math.PI*2);
  const fitRadius=points.reduce((r,p)=>Math.max(r,Math.hypot(...p)),0)+seating+Math.max(3.2,3.5*k);
  let radius=Math.ceil(Math.max(textRadius,fitRadius));
  const layout=note?layoutNote(font,note,radius):null;
  if(layout&&layout.size<2.1){
    const oldRadius=radius;
    radius=Math.ceil(2.1*oldRadius/layout.size);
    layout.size*=radius/oldRadius;
  }
  const diameter=2*(radius+3);
  const spindle=Math.max(3.6,Math.ceil(k*3.7*4)/4),bore=spindle+radial;
  const foot=Math.max(3.4,3.5*k),lower=Math.max(9.8,10.4*k),floor=engagement+axial+roof;
  const upper=floor+depth;
  // Stack the contact surfaces at exactly the same precision as the STL vertices.
  const z1=Math.fround(foot+ledge),step=Math.fround(lower+ledge),z2=z1+step,z3=z2+step;
  const rise=z3+Math.fround(floor),axleTop=z3+engagement;
  const turn=path=>new CS([path],'EvenOdd').revolve(160);
  // Two narrow, integral thrust rings on each supporting face leave an air gap
  // between the broad faces. All discs can be removed vertically for cleaning.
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
  const through=r=>turn([...body(r,lower),...races(lower),[bore+.45,lower],[bore,lower-.45],[bore,.68]]);
  const seat=CS.hull(points).offset(seating,'Round',2,48).extrude(depth+1).translate([0,0,floor]);
  const top=turn([...body(radius,upper),[0,upper],[0,engagement+axial],[bore,engagement+axial],[bore,.68]])
    .subtract(seat);
  const cutter=layout?engrave(CS,layout,radius):null;
  function part(body,r,h,key,attempt=0) {
    const main=body.asOriginal();
    if(key)wordAngles[key].length=0;
    const raised=key&&lines[key].length;
    const text=raised?lettering(CS,lines[key],r,(h-.8)*.5,Math.min(h-3.7,7.5*k),wordAngles[key]):[];
    if(attempt)for(let i=0;i<text.length;i++)text[i]=text[i].rotate([0,0,[0,.13,-.19,.35][attempt]]);
    const object=raised?M.union([main,...text]).simplify(.003):!key&&cutter?main.subtract(cutter):main;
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
        colors[i/3]=engraved?(key==='name'||key==='site'?ivory:light):!key?
          (z>foot+.68?steel:z>foot-1.55?band:dark):
          (d>r-1&&z>h-1.6?band:z>h+.02||d<bore+.3?steel:dark);
      }
    }
    const mesh={vertices,triangles,colors,maxZ:object.boundingBox().max[2]};
    // A glyph edge may coincide with a cylinder edge at STL's float32 precision.
    // Check the actual export and shift the entire inscription by a fraction of a degree if needed.
    try{stl(mesh,mesh.maxZ)}
    catch(e){if(raised&&attempt<3)return part(body,r,h,key,attempt+1);throw e}
    return mesh;
  }
  const parts=[
    part(base,radius+3,foot),
    part(through(radius+1.1),radius+1.1,lower,'site'),
    part(through(radius+.55),radius+.55,lower,'company'),
    part(top,radius,upper,'name')
  ];
  return {...spec,wordAngles,diameter,rise,totalHeight:spec.height+rise,spindle,bore,parts,levels:[0,z1,z2,z3]};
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
export function standPreview(kit,{company=0,name=0,site=0,explode=false,figure=null,underside=false}={}){
  const {parts,levels,diameter,depth,rise}=kit;
  if(underside){
    // A rigid -90° rotation about X brings the actual engraved base to the
    // front camera. Keep the rear spindle in the mesh when rotating by hand.
    // Split the face normals for this view only. Averaging the engraved
    // vertical walls with the flat surface would cause radial streaks.
    const base=parts[0],v=base.vertices,triangles=new Uint32Array(base.triangles.length);
    const vertices=new Float32Array(3*triangles.length);
    for(let i=0;i<triangles.length;i++){
      const j=3*base.triangles[i];
      triangles[i]=i;
      vertices[3*i]=v[j];vertices[3*i+1]=v[j+2];vertices[3*i+2]=diameter*.5-v[j+1];
    }
    return {...base,vertices,triangles,minZ:0,maxZ:diameter,dims:[diameter,base.maxZ,diameter],centerX:0};
  }
  const ratio=figure?1/kit.k:1,centerX=figure?kit.centerX:0;
  const air=explode?diameter*.235:0;
  const down=figure?rise+3*air:0;
  const seq=figure?[...parts,figure]:parts;
  const vertices=new Float32Array(seq.reduce((n,m)=>n+m.vertices.length,0));
  const triangles=new Uint32Array(seq.reduce((n,m)=>n+m.triangles.length,0));
  const colors=new Uint8Array(triangles.length/3);
  let v=0,t=0;
  for(const [i,m] of seq.entries()){
    if(i<4){
      const a=[0,site,company,figure?0:name][i]*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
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
  const minZ=-down*ratio,maxZ=figure?figure.maxZ:rise+depth+3*air;
  const dims=[0,1].map(i=>Math.max(diameter*ratio,figure?.dims?.[i]||0));dims.push(maxZ-minZ);
  return {...figure,vertices,triangles,colors,minZ,maxZ,centerX,dims};
}

export async function standZip(kit,figure=null){
  const f=x=>Number(x.toFixed(2)).toString().replace('.',',');
  const note=[
    'ВАХТА  /  Поворотная подставка  /  Пробная сборка',
    'Верхний диск — '+kit.name,
    'Средний диск — '+kit.company,
    'Нижний диск — '+(kit.site||'без надписи'),
    kit.note?'Гравировка на дне основания — «'+kit.note+'». Глубина '+f(groove)+' мм.':'Основание без гравировки.',
    'Диаметр основания '+f(kit.diameter)+' мм. Фигурка '+f(kit.height)+' мм, вместе с подставкой '+f(kit.totalHeight)+' мм.',
    'Печатайте каждую деталь отдельно в миллиметрах, масштаб 100 %. STL не содержит цвета.',
    '',
    '1. Положите основание 01_axle.stl на стол осью вверх.',
    '2. Наденьте нижний диск 02_site.stl сквозным отверстием на ось. Узкие кольцевые дорожки должны смотреть вверх.',
    '3. Так же наденьте средний диск 03_company.stl дорожками вверх.',
    '4. Наденьте верхний диск 04_name.stl круглым гнездом вниз. Проверьте свободное вращение трёх дисков.',
    '5. Поместите '+(figure?'фигурку 05_figure.stl':'фигурку из этого проекта высотой '+f(kit.height)+' мм')+' в фигурную выемку. При желании закрепите её только в выемке, оставив ось и дорожки свободными.',
    '',
    'Ось Ø '+f(2*kit.spindle)+' мм, отверстия дисков Ø '+f(2*kit.bore)+' мм. Радиальный зазор '+f(radial)+' мм.',
    'Зазор над осью '+f(axial)+' мм. Выступ дорожек '+f(ledge)+' мм. Выемка для фигурки глубиной '+f(kit.depth)+' мм с запасом '+f(seating)+' мм по контуру.',
    'Все три диска съёмные. Для вращения достаточно оси и кольцевых дорожек, отдельные подшипники не нужны.',
    'До сборки проверьте усадку, зазоры и поддержки в слайсере. Уберите наплывы и остатки поддержек из гнезда, с оси и кольцевых дорожек. Примерьте детали без усилия.'
  ].join('\r\n');
  const entries={'README_RU.txt':strToU8('\uFEFF'+note)};
  const files=['01_axle.stl','02_site.stl','03_company.stl','04_name.stl','05_figure.stl'];
  const parts=kit.parts.slice();
  if(figure){
    // Calculate normals from the exact float32 coordinates stored in the STL.
    // This also catches triangles collapsed by scaling, before offering the ZIP.
    const scale=kit.height/figure.maxZ;
    parts.push({...figure,vertices:Float32Array.from(figure.vertices,x=>x*scale),maxZ:kit.height});
  }
  for(const [i,m] of parts.entries())entries[files[i]]=new Uint8Array(await stl(m,m.maxZ).arrayBuffer());
  return new Blob([zipSync(entries,{level:2})],{type:'application/zip'});
}
