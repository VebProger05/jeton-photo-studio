// Dimensions in mm. The first ring and spindle are one part, the third
// has a blind socket. There is no separate axle plate under the three rings.
import {mountFigure} from './mount.mjs?v=studio7';
import {companies} from './catalog.mjs?v=studio7';
import {inkId} from '../workwear.mjs?v=studio7';
import {stl} from '../figure-files.mjs?v=studio7';
import {strToU8,zipSync} from '../vendor/solid/fflate.mjs';

const radial=.35, ledge=.30, axial=.50, engagement=3;
// Both variants share the pin engagement, upper rings and bearing surfaces.
export const ringHeight=7, diameters=Object.freeze([104,96,88]);
const [diameter]=diameters, [baseR,centerR,topR]=diameters.map(d=>d/2);
const middle=ringHeight, upper=ringHeight, spindle=25, bore=spindle+radial;
const socket=engagement+axial;
// Keep the original case on every surface, including the exported solids.
// Only map punctuation without its own outline in stencil-glyphs.json.
const chars=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ').replace(/[‑‐−]/g,'-').replace(/[“”„]/g,'"').replace(/‘/g,'’');
// Match the shipped stencil repertoire before committing a draft. The worker
// still checks the outlines when generating the solids.
export const missingGlyph=text=>chars(text).match(/[^ -~\u0400-\u045f–—«»№·×’]/u)?.[0];
const dedication='Кто не работает — тот не ест!';
const groove=.56, spacing=.143, seam=6;

function measure(h) {
  const name=chars(h.standName||'')||chars(h.name||'')||'Вахтовик';
  const company=chars(h.companyText||'')||chars(companies[h.company]?.[0]||h.customCompany||'Вахта');
  const site=chars(h.standSite??'Уренгойское НГКМ');
  const note=chars(h.standNote??dedication);
  return {company,name,site,note,height:h.height,bottom:h.standBottom===5?5:ringHeight};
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
  const size=Math.min(span/Math.max(1,hi-lo),.34*r/Math.max(...letters.map(g=>g.width)));
  // On the 5 mm ring keep the stems wide enough for raised Cyrillic letters.
  const across=Math.min(Math.max(size,2.34),(2*Math.PI*r-seam)/length);
  if(!Number.isFinite(size)||across<2.14)throw Error('Сократите надпись на диске.');
  const shapes=[];
  let pos=-length*.5,start=pos;
  for(const [i,glyph] of letters.entries()){
    const a=(pos+glyph.width*.5)*across/r;
    if(glyph.rings.length&&!letters[i+1]?.rings.length){
      // Rotate the midpoint of each word to the centre of the front view.
      targets.push(Math.round(-(start+pos+glyph.width)*.5*across/r*180/Math.PI));
    }
    pos+=glyph.width+spacing;
    if(!glyph.rings.length){start=pos;continue}
    const rings=glyph.rings.map(line=>line.map(([x,y])=>[(x-glyph.width*.5)*across,(y-(lo+hi)*.5)*size]));
    const inset=r-Math.sqrt(r*r-(glyph.width*across/2)**2)+.45;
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

function construct({Manifold:M,CrossSection:CS},font,spec){
  const {company,name,site,note,bottom}=spec;
  const levels=[0,bottom,bottom+middle],rise=levels[2]+upper,axleTop=levels[2]+engagement;
  const lines={site:typeset(font,site),company:typeset(font,company),name:typeset(font,name)};
  const wordAngles={site:[],company:[],name:[]};
  const engravingRadius=baseR-3.6;
  const layout=note?layoutNote(font,note,engravingRadius):null;
  const turn=path=>new CS([path],'EvenOdd').revolve(192);
  // Bearing tracks are part of the specified overall heights, not extra shims.
  const races=h=>[40.5,29.5].flatMap(r=>[
    [r+.95,h-ledge],[r+.60,h],[r-.60,h],[r-.95,h-ledge]
  ]);
  // The text starts one millimetre in from the outer radius. The tangent
  // relief (0.63 mm) and both chamfers thus stay within the nominal diameter.
  const wall=(R,h=ringHeight)=>h===5?[
    [R-.22,0],[R,.22],[R,.40],[R-.18,.58],[R-1,.58],
    [R-1,4.19],[R-.78,4.36],[R-.78,4.53],[R-1,h-ledge]
  ]:[
    [R-.30,0],[R,.30],[R,.51],[R-.25,.76],[R-1,.76],
    [R-1,h-.98],[R-.78,h-.76],[R-.78,h-.52],[R-1,h-ledge]
  ];
  const base=turn([
    [0,0],...wall(baseR,bottom),...races(bottom),
    [spindle+.28,bottom-ledge],[spindle,bottom-.02],
    [spindle,axleTop-.42],[spindle-.42,axleTop],[0,axleTop]
  ]);
  const center=turn([[bore+.44,0],...wall(centerR),...races(middle),
    [bore+.36,middle-ledge],[bore,middle-ledge-.36],[bore,.44]]);
  const top=turn([[bore+.44,0],...wall(topR),[topR-1.3,upper],[0,upper],
    [0,socket],[bore,socket],[bore,.44]]);
  const cutter=layout?engrave(CS,layout,engravingRadius):null;
  function part(body,r,h,key,attempt=0) {
    const main=body.asOriginal();
    if(key)wordAngles[key].length=0;
    const raised=key&&lines[key].length;
    const low=key==='site';
    const text=raised?lettering(CS,lines[key],r,h*.5-.11,h===5?3.20:4.75,wordAngles[key]):[];
    if(attempt)for(let i=0;i<text.length;i++)text[i]=text[i].rotate([0,0,[0,.13,-.19,.35][attempt]]);
    let object=raised?M.union([main,...text]).simplify(.003):main;
    if(low&&cutter)object=object.subtract(cutter);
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
        // Flat caps span the axis. A triangle's centre can lie inside the
        // bore even when all three vertices are on the outer edge.
        const radii=[a,b,c].map(p=>Math.hypot(vertices[p],vertices[p+1]));
        const bevel=Math.min(...radii)>r-.56&&(z>(h===5?4.19:6.02)&&z<h-.001||z<=(h===5?.581:.761));
        const metal=low?z>bottom:Math.max(...radii)<bore+.5 && (key!=='name'||z<=socket);
        colors[i/3]=engraved?(low&&z<.8?light:key==='company'?light:ivory):
          (bevel?band:metal?steel:dark);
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
    part(base,baseR-1,bottom,'site'),
    part(center,centerR-1,middle,'company'),
    part(top,topR-1,upper,'name')
  ];
  return {...spec,wordAngles,diameter,rise,axleTop,totalHeight:spec.height+rise,spindle,bore,parts,levels};
}

const workerURL=new URL(import.meta.url);
if(workerURL.searchParams.has('build')&&typeof document==='undefined'){
  self.onmessage=async ({data})=>{
    try{
      const {default:factory}=await import('../vendor/solid/manifold.mjs');
      const lib=await factory();lib.setup();
      if(data.model){
        const full=mountFigure(lib,data.model,data.height);
        self.postMessage(full,[full.vertices.buffer,full.triangles.buffer,full.colors.buffer]);
        return;
      }
      const response=await fetch(new URL('../assets/stencil-glyphs.json',import.meta.url));
      if(!response.ok)throw Error('Не удалось загрузить контуры букв.');
      const kit=construct(lib,await response.json(),data);
      self.postMessage(kit,kit.parts.flatMap(m=>[m.vertices.buffer,m.triangles.buffer,m.colors.buffer]));
    }catch(e){self.postMessage({error:e.message})}
    finally{self.close()}
  };
}

function build(spec,signal){
  signal?.throwIfAborted();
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

// No texture copy in the worker. The original local portrait, if any,
// is put back on the exact same face coordinates after changing the plinth.
const mounts=new WeakMap();
export async function prepareMount(full,height,signal){
  signal?.throwIfAborted();
  const mounted=mounts.get(full);
  if(mounted?.height===height)return mounted.figure;
  const {vertices,triangles,colors,maxZ,centerX}=full;
  const result=await build({model:{vertices,triangles,colors,maxZ,centerX},height},signal);
  const figure={...full,...result};
  mounts.set(full,{height,figure});
  return figure;
}
export function prepareStand(h,signal){return build(measure(h),signal)}

export function standPreview(kit,{company=0,name=0,site=0,explode=false,figure=null,underside=false}={}){
  const {parts,levels,diameter,rise}=kit;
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
  const ratio=figure?1/figure.scale:1,centerX=figure?figure.centerX:0;
  const air=explode?19:0;
  const down=figure?rise+3*air-figure.minZ*figure.scale:0;
  const seq=figure?[...parts,figure]:parts;
  const vertices=new Float32Array(seq.reduce((n,m)=>n+m.vertices.length,0));
  const triangles=new Uint32Array(seq.reduce((n,m)=>n+m.triangles.length,0));
  const colors=new Uint8Array(triangles.length/3);
  let v=0,t=0;
  for(const [i,m] of seq.entries()){
    if(i<3){
      const a=[site,company,figure&&!explode?0:name][i]*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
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
  const minZ=-down*ratio,maxZ=figure?figure.maxZ:rise+2*air;
  const dims=[0,1].map(i=>Math.max(diameter*ratio,figure?.dims?.[i]||0));dims.push(maxZ-minZ);
  return {...figure,vertices,triangles,colors,minZ,maxZ,centerX,dims};
}

export async function standZip(kit,figure){
  const {rise,axleTop,bottom}=kit;
  const f=x=>Number(x.toFixed(2)).toString().replace('.',',');
  const note=[
    'ВАХТА  /  Поворотная подставка  /  Пробная сборка',
    'Верхнее кольцо — '+kit.name,
    'Среднее кольцо — '+kit.company,
    'Нижнее кольцо — '+(kit.site||'без надписи'),
    kit.note?'На дне нижнего кольца — «'+kit.note+'». Глубина гравировки '+f(groove)+' мм.':'Дно без гравировки.',
    'Высота колец снизу вверх — '+bottom+', '+middle+', '+upper+' мм. Высота подставки '+rise+' мм. Диаметры снизу вверх по нижней кромке каждого кольца — Ø'+diameters.join(', Ø')+' мм. Ширина каждой ступени 4 мм.',
    'Фигурка с круглым основанием '+f(kit.height)+' мм. Высота сборки '+f(kit.totalHeight)+' мм.',
    'Печатайте отдельно в миллиметрах, масштаб 100 %. STL содержит геометрию без цвета.',
    '',
    '1. Поставьте 01_site_pin.stl гравировкой вниз. Центральный штырь и нижнее кольцо составляют одну деталь.',
    '2. Наденьте 02_company.stl на штырь. Две узкие опорные дорожки должны смотреть вверх.',
    '3. Установите 03_name.stl глухим гнездом вниз. Убедитесь, что кольца вращаются свободно.',
    '4. Примерьте фигурку 04_figure.stl по центру. Приклейте её круглое основание Ø80 × 5 мм только к плоскому верху именного кольца. Клей не должен попасть в гнездо или между кольцами.',
    '',
    'Диаметр штыря '+2*spindle+' мм. Высота от опорных дорожек '+f(axleTop-bottom)+' мм, от дна '+axleTop+' мм.',
    'Сквозное отверстие и глухое гнездо Ø'+f(2*bore)+' мм. Радиальный зазор '+f(radial)+' мм.',
    'Глубина гнезда '+f(socket)+' мм, толщина крыши '+f(upper-socket)+' мм, зазор над штырём '+f(axial)+' мм.',
    'Высота каждой опорной дорожки '+f(ledge)+' мм включена в высоту колец. Отдельных шайб нет.',
    'Кольца разнимаются при подъёме. Переносите изделие за нижнее кольцо.',
    figure.overhang?'За край площадки выступают элементы фигурки до '+f(figure.overhang)+' мм. Проверьте поддержки под ними.':'',
    'До склейки проверьте калибровку принтера, зазоры, опоры под свесами, глухое гнездо и читаемость надписей на пробной печати.'
  ].join('\r\n');
  const entries={'README_RU.txt':strToU8('\uFEFF'+note)};
  const files=['01_site_pin.stl','02_company.stl','03_name.stl','04_figure.stl'];
  const {vertices,centerX,scale,minZ}=figure;
  const offsets=[centerX,0,minZ];
  const mounted={...figure,maxZ:kit.height,vertices:Float32Array.from(vertices,(x,i)=>(x-offsets[i%3])*scale)};
  for(const [i,m] of [...kit.parts,mounted].entries())
    entries[files[i]]=new Uint8Array(await stl(m,m.maxZ).arrayBuffer());
  return new Blob([zipSync(entries,{level:2})],{type:'application/zip'});
}
