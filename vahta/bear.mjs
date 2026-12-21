// «Мишутка» — independent one-piece miniature. Z-up, flat footprint at Z=0.
// Pigment IDs are retained across all unions, including the face and paw pads.
import {mPath,mRadius} from './mishutka.mjs?v=studio6';
import {inkId} from '../workwear.mjs?v=studio6';

// In the paired pose, pass the individual coloured solids to the same union
// as the figure. The cub's helmet stays below the detachable head joint.
export function bear(lib,mount=null) {
  const {Manifold:M,Mesh,CrossSection:CS}=lib;
  const {sin,cos,PI,abs,sign}=Math;
  const solids=[],inks=new Map();
  let head=false;
  const cubPigments={coat:'cubCoat',dark:'cubTrim',jeans:'cubJeans'};
  function add(c,obj){
    c=cubPigments[c]||c;
    if(head)obj=obj.translate([0,0,-67]).rotate(mount?[-3,-7,-4]:[-5,10,0]).translate([.59,-.23,67.28]);
    if(mount){
      mount(c,obj.scale([.73,.73,.73]).translate([26.6,-4.85,5.38]));
      return;
    }
    const m=obj.asOriginal();
    solids.push(m);inks.set(m.originalID(),inkId(c));
  }
  const ball=(p,r,n=24)=>M.sphere(1,n).scale(typeof r==='number'?[r,r,r]:r).translate(p);
  function oval(c,x,y,z,w,d,h,n=32,angle=0){
    const m=M.sphere(1,n).scale([w,d,h]);
    add(c,(angle?m.rotate([0,angle,0]):m).translate([x,y,z]));
  }
  function stroke(c,a,b,r,s=r){add(c,M.hull([ball(a,r,16),ball(b,s,16)]))}
  function curve(c,path,r){
    for(let i=1;i<path.length;i++)stroke(c,path[i-1],path[i],r);
  }
  // A loft of slightly squared oval rings, from sole to crown.
  function form(c,rings,power=1,n=48,orient=null){
    const v=[],t=[],pow=x=>sign(x)*abs(x)**power;
    // Stagger adjoining rings so slicers do not merge nearly coincident edges.
    const phase=(c==='trim'||c==='strip') ? .022 : 0;
    for(const [z,rx,ry=rx,x=0,y=0] of rings){
      const k=v.length/3;
      for(let j=0;j<n;j++){
        const a=2*PI*j/n+phase;
        v.push(x+rx*pow(sin(a)),y-ry*pow(cos(a)),z);
        if(k){const b=k+j,d=k+(j+1)%n;t.push(b-n,d-n,d,b-n,d,b)}
      }
    }
    const end=v.length/3-n;
    for(let i=1;i<n-1;i++)t.push(0,i+1,i,end,end+i,end+i+1);
    const m=new M(new Mesh({numProp:3,vertProperties:new Float32Array(v),triVerts:new Uint32Array(t)}));
    add(c,orient?orient(m):m);
    return m;
  }
  // Dark plinth, a bronze rim, and an irregular bank of wind-blown snow.
  if(!mount){
    form('base',[[0,23.7],[.53,24.3],[1.12,24.35],[1.64,23.95],[4.52,23.95],[5.05,23.18]],1,88);
    form('trim',[[3.27,23.84],[3.58,24.2],[4.02,24.2],[4.34,23.81]],1,88);
    form('white',[[4.59,21.86],[5.05,22.92],[5.72,22.88],[6.72,21.78],[7.14,19.81],[7.39,14.5]],1,84);
    for(let i=0;i<19;i++){
      const a=i*2*PI/19;
      oval('white',19.5*cos(a),19.5*sin(a),6.02+.31*cos(3*a),3.42+.48*sin(7*a),3.02+.71*cos(5*a),1.48+.53*sin(3*a),24);
    }
  }

  // Rounded boots with layered soles and laces, tucked trousers and safety tape.
  for(const s of [-1,1]){
    const x=s*8.71;
    for(let j=-1;j<=1;j++)oval('sole',x+s*.54+j*3.48,-11.51+.83*abs(j),8.39,1.36,.74,1.05,20);
    form('sole',[[6.68,6.64,9.03,x+s*.54,-2.33],[7.62,7.28,9.64,x+s*.54,-2.33],[9.11,7.29,9.65,x+s*.54,-2.33],[9.83,6.85,9.33,x+s*.54,-2.33]],.81);
    form('boot',[[9.39,6.91,9.43,x+s*.52,-2.32],[10.88,7.08,9.52,x+s*.52,-2.32],[12.19,6.89,9.29,x+s*.48,-2.31],[13.28,6.68,8.64,x+s*.45,-2.21],[14.3,6.44,7.48,x+s*.32,-1.14],[15.96,6.1,6.8,x,-.45],[19.1,5.89,6.32,x,0]],.83);
    for(let j=0;j<3;j++){
      const y=[-9.97,-8.44,-7.32][j],z=13.59+j*1.4;
      stroke('glove',[x-3.04,y,z],[x+3.04,y,z],.62);
      for(const side of [-1,1])oval('steel',x+side*3.21,y+.07,z,.69,.69,.67,16);
    }
    form('jeans',[[16.68,5.75,6.41,x,.25],[17.2,6.65,7.21,x,.14],[18.71,6.9,7.43,x,.12],[19.36,6.56,7.17,x*.975,.1],[22.64,6.89,7.49,x*.955,.22],[25.09,6.99,7.82,x*.921,.21],[26.08,6.43,7.47,x*.911,.15],[30,7.1,8.13,x*.82,.14],[33.41,7.1,8.1,x*.72,.14]],.84);
    form('strip',[[20.13,6.57,7.15,x*.97,.2],[20.51,7,7.55,x*.97,.2],[22.61,7.11,7.77,x*.953,.2],[22.94,6.64,7.17,x*.953,.2]],.84);
    oval('white',s*15.34,2.34,7.36,4.57,4.6,1.94,24);
    oval('white',s*16.29,-.61,7.36,2.42,3.65,1.23,24);
  }

  // Layered insulated jacket. Each quilt is a separate rounded section.
  form('dark',[[26.5,12.44,10.11],[26.98,14.74,11.39],[28.36,15.07,11.72],[30,14.73,11.42]],.92);
  form('coat',[
    [28.06,13.99,10.97],[28.57,15.1,11.83],[29.67,15.75,12.4],[32.8,15.67,12.73],
    [34.62,15.12,12.34],[35.27,14.51,11.79],[35.87,15.15,12.36],[37.84,15.46,12.59],
    [40.73,15.19,12.37],[42.76,14.45,11.97],[44.29,14.89,12.18],[46.89,14.37,11.83],
    [49.07,13.24,11.46],[50.82,11.36,10.26],[53,9.58,9.12],[55.18,8,8]
  ],.95,52);
  form('strip',[[39.49,14.81,11.9],[39.86,15.57,12.76],[40.51,15.56,12.75],[42.26,15.11,12.46],[42.8,14.41,11.84]],.95,64);
  for(const s of [-1,1]){
    // Gusset pockets, flaps and inset press studs, wrapping around the belly.
    const patch=(x,y,z,w,h,r)=>M.hull([-1,1].flatMap(i=>[-1,1].map(j=>ball([s*(x+i*w),y+i*w*.49,z+j*h],r,20))));
    add('dark',patch(8.69,-10.59,33.35,3.18,2.61,1.56));
    add('coat',patch(8.7,-11.07,33.15,3.18,2.63,1.41));
    add('dark',patch(8.7,-11.63,36.37,3.84,1.17,1.05));
    add('coat',patch(8.72,-11.93,36.72,3.87,.91,.93));
    stroke('strip',[s*4.89,-14.21,35.61],[s*12.57,-10.48,35.61],.38);
    oval('steel',s*6.3,-13.97,36.88,.74,.47,.78,20);
    stroke('base',[s*6.74,-11.01,49.87],[s*6.85,-10.79,46.05],.53);
    oval('boot',s*6.86,-10.93,46.28,1.06,.91,.88,22);
    oval('steel',s*6.72,-11.04,50.39,.92,.92,.91,24);
  }
  // Jacket closure and pull tab.
  const zip=[[0,-11.32,27.68],[0,-12.57,31.32],[0,-12.04,35.18],[0,-12.49,38.3],[0,-12.48,40.15],[0,-11.98,44.62],[0,-11.61,48.06],[0,-10.12,51.34]];
  curve('dark',zip,1.16);
  curve('zip',zip.map(([x,y,z])=>[x,y-.95,z]),.48);
  stroke('steel',[.08,-13.28,48.43],[.27,-13.82,45.89],.92,.96);
  oval('zip',.29,-14.58,46,.44,.33,.53,16);

  oval('dark',0,4.28,51.71,15.84,11.79,7.32,48);
  for(const s of [-1,1]){
    stroke('coat',[s*10.55,-2.9,54.03],[s*3.55,-9.78,50.62],4.03,2.85);
    stroke('dark',[s*9.5,-3.93,55.37],[s*2.44,-10.45,51.84],2.95,2.03);

  }

  // The raised and relaxed sleeves follow different bent arm axes.
  function sleeve(p,q,r,s,band=true){
    const d=p.map((v,i)=>q[i]-v);
    const length=Math.hypot(...d);
    const pitch=Math.acos(d[2]/length)*180/PI,yaw=Math.atan2(d[1],d[0])*180/PI;
    const orient=m=>m.rotate([0,pitch,yaw]).translate(p);
    const rows=band?[[0,r],[.21,r+.15],[.29,r-.29],[.37,r-.31],[.56,r-.32],[.65,r-.21],[.73,r-.06],[.89,s+.08],[.94,s-.26],[1,s-.36]]:[[0,r],[.27,r+.03],[.53,r-.72],[.62,r-.16],[.87,s],[.96,s-.21],[1,s-.52]];
    const path=rows=>rows.map(([t,r])=>[t*length,r]);
    form('coat',path(rows),1,40,orient);
    if(band)form('strip',path([[.295,r-.54],[.32,r+.05],[.58,r+.01],[.61,r-.51]]),1,40,orient);
    else form('dark',path([[.863,s-.41],[.88,s+.15],[.98,s+.05],[1.02,s-.61]]),1,32,orient);
    add('coat',ball(p,r,36));
  }
  if(mount){
    // Wrap the near paw over the person's jacket, and keep the other paw
    // just in front of the gloved hand that rests on the cub's shoulder.
    const elbow=[-19.89,-5.97,44.17],wrist=[-26.98,-6.67,51.21];
    sleeve([-11.77,-1.99,47.01],elbow,6.11,5.69);
    sleeve(elbow,wrist,5.75,4.46,false);
    oval('white',-28.79,-6.57,52.57,5.74,3.63,4.38,40,-16);
    for(let i=-1;i<=1;i++)
      oval('white',-32.43+i*.67,-7.86,53.78+i*2.21,2.86,2.67,1.76,32,-19);
    oval('white',-27.41,-7.54,55.88,2.17,2.21,2.89,28,13);
  }else{
    const shoulder=[-12.13,.24,46.95],elbow=[-21.46,-1.93,43.36],wrist=[-24.95,-6.61,55.53];
    sleeve(shoulder,elbow,6.35,5.65,false);
    sleeve(elbow,wrist,5.85,4.35);
    stroke('dark',[-24.51,-6.27,54.34],wrist,[4.73,4.76,1.64],[4.51,4.61,1.57]);
    oval('white',-24.94,-7.17,59.07,4.36,3.89,5.62,40,5);
    oval('sole',-24.94,-10.74,59.19,2.42,.77,1.97,28);
    for(let i=-1;i<2;i++){
      const x=-24.72+i*2.84,z=63.16-.84*abs(i);
      oval('white',x,-7.64,z,1.88,2.49,2.67,28,10*i);
      oval('sole',x,-9.93,z+.38,.97,.64,1.12,24,10*i);
    }
    oval('white',-21.33,-8.1,59.09,1.83,2.26,2.78,28,29);
    oval('sole',-20.99,-10.1,59.54,.85,.58,1.1,20,29);
  }
  sleeve([12.65,.11,46.65],[19.05,.26,39.51],6.22,5.87);
  sleeve([19.05,.26,39.51],[19.47,-4.53,31.61],5.88,4.39,false);
  oval('white',19.26,-5.79,29.63,4.21,4.16,5.13,36,9);
  for(let i=-1;i<=1;i++)oval('white',19.47+i*2.11,-7.62,27.31+.26*abs(i),1.49,1.77,2.81,24,7);
  oval('white',16.54,-8.01,29.42,1.79,2.07,2.77,24,11);

  head=true;
  // Wide pear-shaped cheeks, ears emerging beside the helmet.
  form('white',[
    [51.52,4.55,4.18,0,-1.8],[52.74,9.15,8.76,0,-1.82],[54.43,13.34,11.52,0,-1.79],
    [56.44,15.66,13.35,0,-1.62],[58.91,17.31,14.38,0,-1.41],[61.55,17.95,15.09,0,-1.12],
    [64.53,17.85,15.38,0,-.83],[67.62,17.05,15.08,0,-.53],[70.67,16.33,14.41,0,-.39],
    [73.37,15.67,14.13,0,-.24],[76.54,14.11,12.7,0,0],[80.33,9.68,9.71],[82.33,3,4]
  ],.93,80);
  for(const s of [-1,1]){
    oval('white',s*16.73,-.72,74.78,5.03,3.89,5.11,44,s*26);
    oval('strip',s*17.58,-3.7,74.99,3.16,1.55,3.32,32,s*26);
    // Glossy, slightly oval black eyes with offset catchlights.
    oval('sole',s*7.56,-14.75,65.68,2.17,1.79,2.7,40);
    oval('white',s*7.56-.58,-16.32,66.59,.63,.43,.66,24);
    oval('strip',s*7.56+.77,-16.15,64.58,.34,.34,.34,16);
    stroke('boot',[s*5.41,-14.1,70.06],[s*7.14,-13.4,70.63],.61,.71);
    stroke('boot',[s*7.14,-13.4,70.63],[s*8.75,-12.93,70.19],.71,.61);
    stroke('boot',[s*8.75,-12.93,70.19],[s*10.53,-12.13,68.81],.61,.33);
  }
  oval('white',0,-14.77,60.54,8.14,5.32,6.04,60);
  // Turned-up corners and a small tongue below the two muzzle pads.
  form('sole',[
    [55.93,.81,.64,0,-18.06],[56.39,2.42,1.32,0,-18.17],
    [57.51,3.79,1.58,0,-18.52],[58.71,4.86,1.68,0,-18.64],
    [59.74,5.57,1.93,0,-18.17],[60.56,5.93,1.79,0,-17.76],
    [61.03,4.63,1.65,0,-17.99],[61.42,3.32,1.34,0,-18.26]
  ],.79,48);
  oval('brick',0,-19.22,57.61,2.71,1.22,1.26,32);
  for(const s of [-1,1])oval('white',s*3.05,-18.43,62.21,4.54,3.32,3.07,44,-11*s);
  form('sole',[
    [61.01,.71,.85,0,-21.41],[61.76,2.12,1.61,0,-21.23],
    [63.48,3.92,2.02,0,-20.87],[64.29,4,2.08,0,-20.86],[65.24,3.33,1.61,0,-20.8],
    [65.81,2.09,1.08,0,-20.67],[65.98,.91,.64,0,-20.67]
  ],.88,44);
  oval('steel',-1.11,-22.41,64.79,1.02,.31,.35,20,-5);

  // Domed safety helmet with three reinforcement ribs and a wide rolled peak.
  const dome=form('orange',[
    [72.27,16.28,15.02,0,-.54],[72.69,17.54,16.43,0,-.83],[73.57,17.52,16.52,0,-.89],
    [74.08,16.67,15.25,0,-.31],[76.84,16.46,15.13],[80.02,15.69,14.55],
    [82.81,14.29,13.45],[85.11,12.24,11.56],[87.12,9.04,9.22],[88.32,5.03,5.4],[88.76,1,1]
  ],.97,76);
  oval('orange',0,-5.43,73.04,17.28,14.95,1.14,60);
  for(const k of [-1,0,1])oval('orange',k*5.52,-.03,79.71,1.44,14.37-abs(k)*.78,9.72-abs(k)*.77,48);


  // Cut the rounded stroke from an offset dome so that even the upper
  // ends follow the hard hat. It is embedded in the shell and survives STL.
  const pen=CS.circle(mRadius,24);
  const runs=mPath.slice(1).map((p,i)=>CS.hull([pen.translate(mPath[i]),pen.translate(p)]));
  const mask=CS.union(runs).simplify(.015).extrude(12).rotate([90,0,0]).translate([0,-7.2,79.48]);
  add('cubMark',dome.translate([0,-.94,0]).intersect(mask));

  if(mount)return;
  const merged=M.union(solids).simplify(.008);
  if(merged.status()!=='NoError'||merged.isEmpty())throw Error('Не удалось собрать талисман.');
  const shells=merged.decompose().sort((a,b)=>b.volume()-a.volume());
  if(shells.slice(1).some(p=>p.volume()>.001))throw Error('У талисмана обнаружена отдельная деталь.');
  const body=shells[0],mesh=body.getMesh(),box=body.boundingBox();
  const vertices=mesh.vertProperties,triangles=mesh.triVerts,colors=new Uint8Array(triangles.length/3);
  for(let i=0;i<mesh.runOriginalID.length;i++)
    colors.fill(inks.get(mesh.runOriginalID[i])??0,mesh.runIndex[i]/3,mesh.runIndex[i+1]/3);
  return {vertices,triangles,colors,volume:body.volume(),maxZ:box.max[2],dims:box.max.map((x,i)=>x-box.min[i]),faceZ:67,tex:null,weights:null};
}
