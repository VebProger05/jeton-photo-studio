// Local inference. Nothing from the input image is sent to a service.
let models;
async function load() {
  const ort=await import('./vendor/vision/ort.wasm.min.mjs');
  ort.env.wasm.numThreads=1;
  ort.env.wasm.wasmPaths=new URL('./vendor/vision/',import.meta.url).href;
  const open=name=>ort.InferenceSession.create(new URL('./models/'+name+'.onnx',import.meta.url).href,{executionProviders:['wasm']});
  return {ort, locate:await open('locate'), face:await open('portrait')};
}
export function inference() {
  models??=load().catch(e=>{models=null;throw e;});
  return models;
}
async function run(ort,model,data,n,range) {
  const s=n*n, a=new Float32Array(3*s);
  for(let i=0;i<s;i++)for(let c=0;c<3;c++)a[i+c*s]=data[i*4+c]*(range/255)-(range-1);
  const x=new ort.Tensor('float32',a,[1,3,n,n]);
  let result;
  try {
    result=await model.run({[model.inputNames[0]]:x});
    return model.outputNames.map(key=>result[key].data.slice());
  } finally {x.dispose?.();if(result)Object.values(result).forEach(y=>y.dispose?.())}
}
function patch(img,cx,cy,side,size,angle=0) {
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#777';ctx.fillRect(0,0,size,size);
  ctx.translate(size/2,size/2);ctx.scale(size/side,size/side);ctx.rotate(-angle);
  ctx.imageSmoothingQuality='high';ctx.drawImage(img,-cx,-cy);
  return ctx.getImageData(0,0,size,size).data;
}
// Decode the 896 short-range BlazeFace anchors (2 per 16x16, 6 per 8x8).
export function locatePerson(boxes,scores,width,height){
  let j=0;
  for(let i=0;i<scores.length;i++) if(scores[i]>scores[j]) j=i;
  if(scores[j]<.10)throw Error('Лицо не найдено. Выберите более крупный портрет анфас при хорошем освещении.');
  const s=Math.max(width,height),d=boxes.slice(j*16,j*16+16);
  const k=j<512?Math.floor(j/2):Math.floor((j-512)/6),n=j<512?16:8;
  const x=(width-s)/2+s*((k%n+.5)/n+d[0]/128),y=(height-s)/2+s*((Math.floor(k/n)+.5)/n+d[1]/128);
  const side=Math.max(d[2],d[3])*1.55*s/128,angle=Math.atan2(d[7]-d[5],d[6]-d[4]);
  if(side<48 || !Number.isFinite(side))throw Error('Лицо слишком мелкое. Выберите более крупный портрет.');
  return {x,y,side,angle};
}
export async function analyze(img) {
  const {ort,locate,face}=await inference();
  const {width:w,height:h}=img;
  const [boxes,scores]=await run(ort,locate,patch(img,w/2,h/2,Math.max(w,h),128),128,2);
  const {x,y,side,angle}=locatePerson(boxes,scores,w,h);
  const pixels=patch(img,x,y,side,256,angle);
  const [landmarks,conf]=await run(ort,face,pixels,256,1);
  if(conf[0]<0.7)throw Error('Не удалось выделить черты лица. Попробуйте снимок анфас без очков и сильных теней.');
  const points=Array.from({length:468},(_,i)=>[landmarks[3*i],256-landmarks[3*i+1],-landmarks[3*i+2]]);
  return {points,pixels};
}

// Normalize yaw/tilt and project the measured depth and source UVs into a
// common face plane. Keep the individual's feature proportions.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
export function align(p,keepAspect=false) {
  const X=unit(sub(p[454],p[234])), Z=unit(cross(X,sub(p[10],p[152]))),Y=cross(Z,X);
  const center=p[10].map((v,i)=>(v+p[152][i])*.5);
  const ratio=20/dot(sub(p[10],p[152]),Y);
  const w=dot(sub(p[454],p[234]),X)*ratio;
  // Normally the rig fits every face to 17.65 mm. For a detailed portrait,
  // retain part of the measured aspect ratio. Limit the deviation to leave
  // room for the helmet, including for photos taken at a steep angle.
  const fit=clamp(17.65/w,.87,1.14);
  const sx=ratio*(keepAspect ? fit+(1-fit)*.48 : fit);
  const width=clamp(w*sx/ratio/17.65,.91,1.08);
  const map=p.map(v=>{
    const d=sub(v,center);
    return [dot(d,X)*sx, dot(d,Y)*ratio,12.1+dot(sub(v,p[1]),Z)*ratio*.85,v[0],256-v[1]];
  });
  return {map,width,profile:Math.abs(X[2])>.44};
}

const N=256;
function fillGrid(grid,coords,vertices,tri) {
  const [a,b,c]=vertices;
  const step=N/22;
  const [x0,y0]=[128+a[0]*step,128-a[1]*step];
  const dx1=(b[0]-a[0])*step,dy1=(a[1]-b[1])*step,dx2=(c[0]-a[0])*step,dy2=(a[1]-c[1])*step;
  const det=dx1*dy2-dx2*dy1;
  if(Math.abs(det)<.001) return;
  const left=Math.max(0,Math.floor(x0+Math.min(0,dx1,dx2))),right=Math.min(255,Math.ceil(x0+Math.max(0,dx1,dx2)));
  const top=Math.max(0,Math.floor(y0+Math.min(0,dy1,dy2))),bottom=Math.min(255,Math.ceil(y0+Math.max(0,dy1,dy2)));
  for (let y=top;y<=bottom;y++) for(let x=left;x<=right;x++){
    const u=((x-x0)*dy2-(y-y0)*dx2)/det,v=((y-y0)*dx1-(x-x0)*dy1)/det;
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const i=y*N+x,z=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v;
    if(z<grid[i])continue;
    grid[i]=z;
    for(let k=3;k<=4;k++) coords[i*2+k-3]=clamp(a[k]+(b[k]-a[k])*u+(c[k]-a[k])*v,0,255);
  }
}
function soften(a,runs=1){
  const b=a.slice();
  while(runs-->0){
    for(let i=N+1;i<a.length-N-1;i++) b[i]=a[i]*.5+(a[i-1]+a[i+1]+a[i-N]+a[i+N])*.125;
    a.set(b);
  }
}
// Interpolate the landmark surface, filling the two eyes and mouth, which
// are open in the reference topology. Edge blending joins it to the skull.
export function faceField(reference,photo,portraitCorrection=false) {
  const detailed=photo?.depth?.length===16384;
  const {map,width,profile}=align(photo?.points||reference.points,detailed);
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  const p=photo?.points;
  const turn=p&&portraitCorrection?(p[234][2]-p[454][2])/Math.max(1,p[454][0]-p[234][0]):0;
  const repair=smooth((Math.abs(turn)-.19)/.50),far=Math.sign(turn);
  // A profile hides landmarks on the far cheek. Stabilise those positions
  // using their symmetric partners in the reference topology, but retain
  // the original image coordinates for the visible part of the portrait.
  if(repair){
    const pairs=new Map(reference.points.map(([x,y,z],i)=>[[-x,y,z].join(','),i]));
    const original=map.map(a=>a.slice());
    for(let i=0;i<map.length;i++){
      const other=original[pairs.get(reference.points[i].join(','))];
      if(!other)continue;
      const t=repair*(.14+.73*smooth((far*map[i][0]+1)/2));
      for(let c=0;c<3;c++)map[i][c]+=t*((c?1:-1)*other[c]-map[i][c]);
    }
  }
  const grid=new Float32Array(N*N).fill(-100),coords=new Float32Array(N*N*2);
  const faces=reference.triangles;
  for(let i=0;i<faces.length;i+=3)fillGrid(grid,coords,[map[faces[i]],map[faces[i+1]],map[faces[i+2]]]);
  for(const ids of [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249],[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]]){
    const c=map[0].map((_,k)=>ids.reduce((sum,id)=>sum+map[id][k],0)/ids.length);
    c[2]+=ids[0]===78?-.24:.48;
    ids.forEach((v,i)=>fillGrid(grid,coords,[map[v],map[ids[(i+1)%ids.length]],c]));
  }
  const weights=new Float32Array(N*N),tex=new Uint8ClampedArray(N*N*4),light=new Float32Array(N*N);
  const mask=grid.map(v=>v>-50?1:0);
  for(let i=0;i<grid.length;i++){
    if(!mask[i]){grid[i]=8;continue;}
    const x=(i%N-128)*22/N,y=(128-(i>>8))*22/N;
    const rr=(x/(8.75*width))**2+((y-.15)/10.05)**2;
    weights[i]=clamp((1-rr)*4.5);
    if(photo){
      const u=coords[2*i],v=coords[2*i+1],x0=Math.min(254,Math.floor(u)),y0=Math.min(254,Math.floor(v));
      const fx=u-x0,fy=v-y0,o=(y0*N+x0)*4,d=photo.pixels;
      for(let k=0;k<3;k++){
        const j=o+k,h=j+N*4;
        tex[4*i+k]=portraitCorrection?((1-fx)*d[j]+fx*d[j+4])*(1-fy)+((1-fx)*d[h]+fx*d[h+4])*fy:d[(Math.round(v)*N+Math.round(u))*4+k];
      }
      light[i]=(.3*tex[4*i]+.58*tex[4*i+1]+.12*tex[4*i+2])/255;
      tex[4*i+3]=255;
    }
  }
  // A turned head can end inside the oval on the far cheek. Fade to the
  // skull over the actual measured boundary, before smoothing the depth.
  const dist=mask.map(v=>v?N:0),diag=Math.SQRT2;
  for(let i=N+1;i<dist.length-N-1;i++)if(dist[i]){
    dist[i]=Math.min(dist[i],1+Math.min(dist[i-1],dist[i-N]),diag+Math.min(dist[i-N-1],dist[i-N+1]));
  }
  for(let i=dist.length-N-2;i>N;i--)if(dist[i]){
    dist[i]=Math.min(dist[i],1+Math.min(dist[i+1],dist[i+N]),diag+Math.min(dist[i+N+1],dist[i+N-1]));
    const t=clamp((dist[i]-2)/(profile?23:18));
    weights[i]*=t*t*(3-2*t);
  }
  if(photo&&portraitCorrection){
    // Keep hard edges of hair, the background and clipped photo margins
    // outside the blended portrait. Feather around the actual face mask.
    for(let i=0;i<weights.length;i++){
      const x=(i%N-128)/width,y=(i>>8)-126;
      const rim=(x/99)**2+(y/114)**2;
      const u=coords[i*2],v=coords[i*2+1];
      weights[i]*=smooth((1-rim)*3.9)*smooth(Math.min(u,v,255-u,255-v)/9);
    }
    // Match only the occluded side. The weights fade at the centreline
    // to avoid a mirror seam over the nose. Leave front-on faces intact.
    if(repair)for(let y=0;y<N;y++)for(let x=1;x<128;x++){
      const i=y*N+128+far*x,j=y*N+128-far*x;
      if(!tex[j*4+3]||!tex[i*4+3])continue;
      const t=repair*smooth(x/19)*smooth(weights[j]*3);
      for(let k=0;k<3;k++)tex[i*4+k]+=t*(tex[j*4+k]-tex[i*4+k]);
      light[i]+=t*(light[j]-light[i]);
      grid[i]+=t*.67*(grid[j]-grid[i]);
    }
    // A hard side shadow must not become a black cavity in the relief.
    // Require broad contrast across several features before compensating.
    // A dark iris, mole or eyebrow on its own never triggers this pass.
    let left=0,right=0;
    for(let y=84;y<164;y+=2)for(let x=18;x<65;x+=2){
      const i=y*N+128-x,j=i+2*x,w=Math.min(weights[i],weights[j]);
      left+=w*light[i];right+=w*light[j];
    }
    const shaded=left<right?-1:1;
    const contrast=smooth((.71-Math.min(left,right)/Math.max(1,left,right))/.42);
    if(contrast){
      const average=light.slice();soften(average,95);
      for(let y=0;y<N;y++)for(let x=1;x<128;x++){
        const i=y*N+128+shaded*x,j=y*N+128-shaded*x;
        if(!tex[i*4+3]||!tex[j*4+3])continue;
        const broad=smooth((.79-average[i]/Math.max(.08,average[j]))/.53);
        const dark=smooth((.68-light[i]/Math.max(.08,light[j]))/.46);
        const t=contrast*smooth(x/9)*smooth(weights[j]*3)*(.36*broad+.64*dark);
        for(let k=0;k<3;k++)tex[i*4+k]+=t*(tex[j*4+k]-tex[i*4+k]);
        light[i]+=t*(light[j]-light[i]);
      }
    }
  }
  soften(weights,24);soften(grid,detailed?20:5);
  // Intensity can be a weak cue without depth. When a depth map is present,
  // avoid engraving beard texture, shadows and specular highlights twice.
  if(photo&&!detailed){const local=light.slice();soften(local,60);soften(light,8);for(let i=0;i<grid.length;i++)grid[i]+=clamp((light[i]-local[i])*.84,-.23,.23);}
  if(detailed){
    // Relative depth is a detail cue only. Preserve the landmark alignment,
    // taper at the boundary, and bound displacement independently of crop contrast.
    const relief=new Float32Array(N*N);
    for(let i=0;i<relief.length;i++){
      if(!mask[i]){relief[i]=.5;continue}
      const u=Math.min(126.999,Math.max(0,coords[2*i]/2-.25)),v=Math.min(126.999,Math.max(0,coords[2*i+1]/2-.25));
      const j=Math.floor(u)+128*Math.floor(v),fx=u%1,fy=v%1,d=photo.depth;
      relief[i]=((d[j]*(1-fx)+d[j+1]*fx)*(1-fy)+(d[j+128]*(1-fx)+d[j+129]*fx)*fy)/255;
    }
    soften(relief,32);
    const low=relief.slice();soften(low,160);
    for(let i=0;i<grid.length;i++)grid[i]+=weights[i]*clamp((relief[i]-low[i])*2.4+(relief[i]-.52)*.64,-.56,.64);
  }
  const eyes=[[33,133,159,145,52],[362,263,386,374,282]].map(([l,r,t,b,h])=>[
    (map[l][0]+map[r][0])*.5,(map[t][1]+map[b][1])*.5,clamp((map[r][0]-map[l][0])*.5,1.25,2.1),clamp((map[t][1]-map[b][1])*.5,.34,.8),map[h][1]]);
  function detail(x,z) {
    let v=0;
    for(const [a,b,w,h,brow] of eyes){
      const u=(x-a)/w,y=z-b,k=1-u*u;
      if(k>0){
        const edge=h*Math.sqrt(k);
        v+=Math.sqrt(k)*(.29*Math.exp(-(((y-edge-.16)/.18)**2))-.36*Math.exp(-(((y-edge+.08)/.14)**2))-.19*Math.exp(-(((y+edge)/.13)**2)));
        v-=.44*Math.exp(-((x-a)**2+y*y)/.13);
        // A shallow continuous globe under the eyelids. The eye region of
        // the original landmark mesh is a hole, previously filled by a fan.
        if(detailed)v+=.35*k*Math.exp(-((y/(h+.14))**2));
      }
      if(Math.abs(u)<1.36)v+=.43*(1-(u/1.36)**2)*Math.exp(-(((z-brow+.36*u*u)/.25)**2));
    }
    const a=map[61],b=map[291],m=map[13],n=map[14];
    const u=(x-(a[0]+b[0])*.5)/Math.max(1,(b[0]-a[0])*.5);
    if(Math.abs(u)<1.07) {
      const mid=(m[1]+n[1])*.5,y=mid+((a[1]+b[1])*.5-mid)*u*u+.06*Math.cos(8*u);
      v-=.38*Math.exp(-(((z-y)/.135)**2));
      if(detailed&&Math.abs(u)<1){
        const k=1-u*u,upper=clamp(m[1]-map[0][1],-1,-.34),lower=clamp(n[1]-map[17][1],.45,1.1);
        v+=k*(.22*Math.exp(-(((z-y+.54*upper)/.27)**2))+.29*Math.exp(-(((z-y+.52*lower)/.31)**2)));
      }
    }
    for(const j of [98,327])v-=.31*Math.exp(-(((x-map[j][0]*.72)/.28)**2+((z-map[j][1])/.23)**2));
    return v;
  }
  function depth(x,z,d){
    const u=128+x*N/22,v=128-z*N/22, a=Math.floor(u),b=Math.floor(v);
    if(a<0||b<0||a>=N-1||b>=N-1)return d;
    const i=b*N+a, tx=u-a,ty=v-b;
    const sample=g=>(g[i]*(1-tx)+g[i+1]*tx)*(1-ty)+(g[i+N]*(1-tx)+g[i+N+1]*tx)*ty;
    const weight=sample(weights);
    if(!weight)return d;
    return d+(clamp(sample(grid),d-1.6,d+4.4)+detail(x,z)-d)*weight;
  }
  return {width,profile,depth,tex,weights};
}
