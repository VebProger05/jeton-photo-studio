'use strict';
window.JetonLace=(()=>{
 const C=window.ClipperLib,CL=C.Clipper,S=10000,twopi=Math.PI*2;
 const to=r=>r.map(([x,y])=>({X:Math.round(x*S),Y:Math.round(y*S)}));
 const from=r=>r.map(p=>[p.X/S,p.Y/S]);
 const clean=rs=>CL.CleanPolygons(rs,48).filter(r=>r.length>=3&&Math.abs(CL.Area(r))>S*S*.02);
 function merge(shapes,even=false){
   const f=even?C.PolyFillType.pftEvenOdd:C.PolyFillType.pftNonZero;
   const clip=new CL(CL.ioStrictlySimple),res=new C.Paths();
   clip.AddPaths(shapes,C.PolyType.ptSubject,true);clip.Execute(C.ClipType.ctUnion,res,f,f);return res
 }
 function offset(shapes,r){
   const co=new C.ClipperOffset(2,S*.008),res=new C.Paths();
   co.AddPaths(shapes,C.JoinType.jtRound,C.EndType.etClosedPolygon);
   co.Execute(res,r*S);return clean(res);
 }
 function circle(x,y,r,n=48){
   return to(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*twopi/n),y+r*Math.sin(i*twopi/n)]));
 }
 function ribbon(path,width,flow=.9) {
   if(path.length<2)return [];
   // Normal offsets vary with the direction of the pen. Reverse at
   // cusps to keep the counters of a loop open after union.
   const outlines=[],a=[],b=[];
   for(let j=0;j<path.length;j++){
    const [x,y]=path[j],u=path[j-1]||path[j],v=path[j+1]||path[j];
    const l=Math.hypot(v[0]-u[0],v[1]-u[1])||1,dx=(v[0]-u[0])/l,dy=(v[1]-u[1])/l;
    const r=width*.5*(1+flow*Math.max(0,dy-.22*dx)**2);
    a.push([x+r*dy,y-r*dx]);b.push([x-r*dy,y+r*dx]);
    if(j===0||j===path.length-1)outlines.push(circle(x,y,r,16));
   }
   const rr=to(a.concat(b.reverse()));
   if(!CL.Orientation(rr))rr.reverse();
   outlines.push(rr);return outlines;
 }
 function connected(full,w){
   // Join islands by the nearest pair of boundary points. Use a minimum
   // spanning tree, then re-union to eliminate overlapping tool paths.
   let parts=full.filter(CL.Orientation).sort((a,b)=>CL.Area(b)-CL.Area(a));
   if(parts.length<2)return full;
   const links=[],distances=[],n=parts.length;
   for(let j=1;j<n;j++){
     let best={d:Infinity};distances[j]=[];
     for(let i=0;i<j;i++){
       let d=Infinity,ends;
       for(const a of parts[i])for(const b of parts[j]){
        const dx=a.X-b.X,dy=a.Y-b.Y,dd=dx*dx+dy*dy;
        if(dd<d){d=dd;ends=[a,b]}
       }
       distances[j].push({i,j,d,ends});
     }
   }
   const sets=parts.map((_,j)=>j);
   for(const {i,j,ends} of distances.flat().sort((a,b)=>a.d-b.d)){
     const A=sets[i],B=sets[j];if(A===B)continue;
     for(let k=0;k<n;k++)if(sets[k]===B)sets[k]=A;
     links.push(...ribbon(from(ends),w,0));
   }
   return clean(merge([...full,...links]));
 }
 function split(value,variant){
   if(/^день победы$/iu.test(value)&&variant!==1)return ['День','Побе','ды'];
   let words=value.split(' '),rows=[];
   const limit=variant===1?8:6;
   for(let word of words){
     if(rows.length&&rows.at(-1).length+word.length+1<=limit&&value.length>10){rows[rows.length-1]+=' '+word;continue}
     while(word.length>limit+1){let k=Math.ceil(word.length/Math.ceil(word.length/limit));rows.push(word.slice(0,k));word=word.slice(k)}
     if(word)rows.push(word);
   }
   while(rows.length>4){
     let i=1;for(let j=2;j<rows.length;j++)if(rows[j].length+rows[j-1].length<rows[i].length+rows[i-1].length)i=j;
     rows.splice(i-1,2,rows[i-1]+' '+rows[i]);
   }
   return rows;
 }
 function layout(model,words,w,h,variant,seed){
   const f=[w/46,h/66,words.length/4,Math.max(...words.map(s=>s.length))/10,words.join('').length/24,variant/2,...seed];
   return model.layers.reduce((x,layer,j)=>layer.bias.map((b,k)=>{
     const v=x.reduce((s,n,i)=>s+n*layer.weights[i][k],b);return j+1===model.layers.length?Math.max(0,Math.min(1,v)):Math.tanh(v);
   }),f);
 }
 function build({phrase,shape='classic',style='script',variant=0,seed=[.5,.5,.5],model,template,glyphs}){
   const value=phrase.trim().normalize('NFC').replace(/\s+/gu,' ');
   if(!value)throw Error('Введите текст для жетона.');
   if(!/[\p{L}\d]/u.test(value))throw Error('Добавьте буквы или цифры.');
   if(value.length>22)throw Error('Для ажурной надписи оставьте до 22 знаков.');
   const rows=split(value,variant),wide=shape==='wide',w=wide?46:33,h=wide?66:58;
   const [slant,weight,rise,fill,curve]=layout(model,rows,w,h,variant,seed);
   const victory=/^день победы$/iu.test(value)&&style==='script'&&variant===0;
   if(variant===2&&/^день победы$/iu.test(value))rows.splice(0,rows.length,'День','По','беды');
   const shoulder=wide?6.48:4.65;
   const outer={vertices:[{x:w,y:shoulder},{x:w,y:h-shoulder,bulge:2*shoulder/w},{x:0,y:h-shoulder},{x:0,y:shoulder,bulge:2*shoulder/w}],owner:template.blank[0].owner};
   const hole={owner:outer.owner,vertices:[{x:w/2-2,y:h-4.25,bulge:1},{x:w/2+2,y:h-4.25,bulge:1}]};
   const R=w*w/(8*shoulder)+shoulder/2,delta=Math.asin(w/(2*R));
   const arc=Array.from({length:53},(_,i)=>[w/2+R*Math.sin((i/26-1)*delta),R-R*Math.cos((i/26-1)*delta)]);
   const outside=to(arc.concat(arc.map(([x,y])=>[w-x,h-y]))),border=variant===2?1.86:1.55;
   const ink=[outside,offset([outside],-border)[0].reverse(),circle(w/2,4.25,3.54)];
   function flourish(d,b=.76){for(const p of ForgePen.pen(d))ink.push(...ribbon(p.map(([x,y])=>[x*w/33,y*h/58]),b,.46))}
   const rowH=(h-11.9)/rows.length;
   if(!victory)rows.forEach((word,index)=>{
     const source=style==='script'?ForgePen.strokes(word,glyphs,.077+.4*slant):ForgePen.strokes(word.toUpperCase(),glyphs,.05,true);
     if(style==='block'){
       source.lines=[];source.solids=[];let x=0;
       for(const ch of word.toUpperCase()){
         const g=glyphs[ch];if(!g){x+=3.8;continue}
         source.solids.push(...g.rings.map(r=>r.map(([a,b])=>[x+a*10,10-b*10])));x+=g.width*10+1.15;
       }
     }
     const box=bounds([...source.lines,...source.solids]);
     let cy=7.49+rowH*(index+.5),cx=w/2;
     let targetH=Math.min(rowH*.89,20),targetW=w-2.27-(1-fill)*2;
     {
       targetH=Math.min(targetH,box.h*targetW/box.w*1.65);
       targetW=Math.min(targetW,box.w*targetH/box.h*1.5);
     }
     if(!victory&&variant===2)cx+=(index%2?-1:1)*Math.min((w-targetW)*.27,3);
     let sx=targetW/box.w,sy=targetH/box.h;
     const transform=([x,y])=>{
       const dx=(x-box.x-box.w/2)*sx;
       return [cx+dx,cy+(y-box.y-box.h/2)*sy-(rise-.34)*dx*.19+(curve-.5)*Math.pow(dx*2/w,2)*2];
     };
     const width=Math.max(.66,Math.min(.95,sx*(.58+weight*.4)));
     for(const p of source.lines)ink.push(...ribbon(p.map(transform),width,style==='script'?1.03:.12));
     if(source.solids.length)ink.push(...merge(source.solids.map(p=>to(p.map(transform))),true));
   });
   if(victory){
     // Lettering paths for the three interlocked lines, in 33 × 58 mm.
     // Keep the lettering, structural connections and the decorative strokes
     // in one union. The top loop meets the hanging eye, the tail meets the foot.
     const pen=(d,width=.87,stress=.87)=>{
       for(const p of ForgePen.pen(d))ink.push(...ribbon(p.map(([x,y])=>[
         (x+(seed[0]-.5)*.8*Math.sin(y*.19))*w/33,
         (y+(seed[1]-.5)*.8*Math.cos(x*.17))*h/58
       ]),width+(seed[2]-.5)*.09,stress));
     };
     // Д
     pen('M5.2 13.7 C.45 13.9 1.65 3.8 8.9 3.8 C17.1 3.8 15.8 20.6 6.7 19.3 C4.2 19 2.8 17.7 .92 19.9',.82,.52);
     pen('M14.7 3.38 C10.4 4.2 8.6 15.8 4.85 19.06',.94,.76);
     // е, н, ь
     pen('M10 18.8 C14.1 16.63 19.5 13.85 19.4 10.77 C19.38 7.16 14.93 11.6 14.85 17.8 C14.74 22.3 20.24 16.8 21.3 14.32',.825,.88);
     pen('M22.71 10.2 L20.92 16.23 M21.46 15.1 Q23.65 14.1 25.72 14.48 M27.1 9.91 C25.2 15.7 22.7 23.88 28.07 16.1',.88,.8);
     pen('M29.59 9.93 C29.16 11.47 25.1 21.3 29.42 18.33 C31.7 16.88 32 11.01 28.14 14.55 M30.9 16.1 L32.3 15.25',.89,.8);
     // П with a returning entrance stroke
     pen('M4.49 29.15 C.56 29.33 1.07 21.35 7.5 21.44 C13 21.5 20.9 24.44 21.09 15.92',.91,.54);
     pen('M9.3 21.93 C7.45 25.2 5.4 39.6 1.1 39.1 M14.5 22.35 C12.21 25.62 7.21 45.22 13.94 36.2',.93,1.04);
     // о, б, е
     pen('M17.58 29.26 C14.29 28.9 10.91 40.41 15.08 38.91 C18.23 37.76 20.22 28.97 17.58 29.26 M17.63 35.49 Q18.45 36.68 19.45 35.33',.85,.88);
     pen('M29.6 18.3 C29.85 26.43 19 18.52 21.07 24.06 C22.15 26.13 24.55 29.38 23.45 33.65',.91,.7);
     pen('M23.49 29.7 C20.8 27.15 16.04 42.8 21.24 38.2 C22.38 37.3 23.09 35.25 23.53 33.51 M23.05 34.4 C25.21 36.96 30.88 30.52 29.97 28.27 C28.85 25.75 24.65 32.56 25.42 37.19 C26.14 41.16 30.38 37.14 32.1 34.5',.84,.93);
     // д, ы
     pen('M18.93 41.18 C17.05 38.02 11.23 45.74 11.96 49.16 C12.76 52.13 17.21 46.66 19.46 41.07',.94,.94);
     pen('M19.47 40.62 C17.87 45.3 15.61 56.76 11.46 56.15 C8.03 55.65 11.2 51.56 16.15 49.14 Q20.59 47.15 21.8 44.68',.92,1);
     pen('M23.79 40.44 Q18.66 53.17 24.86 49.03 C28.05 46.4 26.54 41.75 21.92 45.15 M26 46.45 Q28.48 45.83 29.33 42.64 M30.26 40.26 C28.4 45.08 25.99 54.45 32.4 46.85',.939,.97);
   }else if(rows.length<3){
     const y=rows.length===1?18:8.1;
     flourish('M.85 '+y+' C6 '+(y+3)+' 10 '+(y-5)+' 16.5 '+(y-1)+' C23 '+(y+3)+' 26 '+(y-5)+' 32 '+(y-2),.86);
     flourish('M.7 49.7 C12 54.5 21.8 43.9 32.1 48.4',.84);
   }
   let solid=connected(clean(merge(ink)),.9);
   // Smooth the narrowest joins. Keep only the negative contours inside
   // the exact original outer arc. The hanging hole is a separate CAD entity.
   solid=offset(offset(solid,-.307),.354);
   solid=connected(solid,.96);
   // At a tangential meeting the shared neck may be below the web limit.
   // Locate these necks by intersecting inflated neighbouring openings.
   for(let pass=0;pass<3;pass++){
     const holes=solid.filter(p=>!CL.Orientation(p)&&Math.abs(CL.Area(p))>S*S*.26);
     const test=holes.map(r=>offset([r.slice().reverse()],.348)),fix=[];
     const bs=test.map(p=>bounds(p.map(from)));
     for(let j=1;j<holes.length;j++)for(let i=0;i<j;i++){
       const a=bs[i],b=bs[j];if(a.x>b.x+b.w||a.y>b.y+b.h||b.x>a.x+a.w||b.y>a.y+a.h)continue;
       const cl=new CL(),cuts=new C.Paths();
       cl.AddPaths(test[i],C.PolyType.ptSubject,true);cl.AddPaths(test[j],C.PolyType.ptClip,true);
       cl.Execute(C.ClipType.ctIntersection,cuts,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero);
       if(cuts.length)fix.push(...offset(cuts,.46));
     }
     if(!fix.length)break;
     solid=clean(merge([...solid,...fix]));
   }
   const voids=solid.filter(p=>!CL.Orientation(p)).map(from).filter(r=>Math.abs(area(r))>.26);
   const tag={name:'Ажурный жетон',width:w,height:h,blankToLocal:[1,0,0,1,0,0]};
   const result=JetonGeometry.assembleContours(tag,{...template,blank:[outer,hole]},voids.map(p=>p.map(([x,y])=>[x,h-y])));
   const name=value;
   return {...result,tag,filename:value.replace(/[^\p{L}\p{N}-]+/gu,'_')+'_'+w+'x'+h+'_v'+(variant+1),design:{name,islands:0,gap:result.gap},path:shapePath(result.geometry.profiles),plateProfiles:result.geometry.profiles};
 }
 return {build,split};
})();
