import {storyScene} from './vahta/sculpt-scenes.mjs?v=studio7';
// Millimetres at nominal size. Colours survive boolean operations by original ID.
export const pigments={
  base:[33,48,68], trim:[203,166,107], name:[250,217,154], boot:[40,45,54], sole:[24,31,42],
  jeans:[30,73,125], knee:[34,52,80], coat:[29,96,175], dark:[20,62,121], piping:[69,138,209],
  strip:[199,218,230], glove:[42,54,67], steel:[145,164,179], screen:[92,153,167],
  wood:[194,112,48], orange:[232,100,32], brick:[154,57,32], white:[237,240,236],
  hair:[58,39,32], skin:[202,149,116], cap:[245,244,227], zip:[38,42,45],
  // Dedicated pigments stay fixed when the worker changes colours.
  cubCoat:[30,73,170], cubTrim:[17,43,105], cubJeans:[28,62,136], cubMark:[11,43,101]
};
export const palette=Object.values(pigments);
export const inkId=name=>Object.keys(pigments).indexOf(name);
export function band(M,S,mark,garment,oval,box,slice,{clothes,gear}){
  const shirt=clothes==='shirt',bright=clothes==='signal',main=shirt?'white':bright?'orange':'coat',seam=shirt?'strip':bright?'brick':'dark';
  function ball([x,y,z],r){return M.sphere(1,24).scale(Array.isArray(r)?r:[r,r,r]).translate([x,y,z])}
  function tube(c,p,q,r,d=r){
    mark(c);S(M.hull([ball(p,r),ball(q,d)]));
  }
  function board(c,x,y,z,w,d,h,r=.45){
    mark(c);box(x,y,z,w,d,h,Math.min(r,w*.44,d*.44));
  }
  function hem(c,z,rx,ry,x,y,h,n=44){
    mark(c);
    garment([[z,rx-.23,ry-.25,x,y],[z+.23,rx,ry,x,y],[z+h-.23,rx,ry,x,y],[z+h,rx-.24,ry-.23,x,y]],n,.85)
  }
  const story=gear==='hug'?'hug':/^story(\d+)$/.exec(gear)?.[1];
  const props=story?storyScene(story==='hug'?story:+story,{M,S,mark,garment,oval,board,tube}):null;
  for(const s of [-1,1]){
    if(props?.legs.has(s))continue;
    let x=s*6.23;
    mark('sole');garment([[10.43,4.76,8.75,x,-2.16],[10.78,4.99,8.99,x,-2.16],[11.74,4.99,8.99,x,-2.16],[12.25,4.68,8.67,x,-2.16]],46,.76);
    mark('boot');
    garment([[11.79,4.71,8.49,x,-2.07],[12.76,4.87,8.75,x,-2.11],[14.12,4.65,8.41,x,-2.03],[14.88,4.4,7.99,x,-1.7],[15.48,4.24,6.42,x,-.97],[17.7,4.16,4.88,x,.23],[21.5,4.2,4.94,x,.17]],48,.85);
    for(let i=0;i<3;i++) tube('knee',[x-2.36,-7.42+i*.97,15.2+i*1.12],[x+2.36,-7.42+i*.97,15.2+i*1.12],.45);
    mark('jeans');
    garment([[17.3,4.73,5.1,x,.19],[17.99,5.21,5.88,x,.12],[19.17,5.32,5.95,x,.12],[20.15,5.11,5.6,x,.28],[21.6,5.63,6.02,x,.21],[24.91,5.27,5.82,x,.22],[25.68,5.55,5.96,x,.23],[27.2,5.37,5.85,x,.22],[29.21,5.42,5.79,x,.1],[30.23,5.68,6.19,x,.18],[31.97,5.23,5.91,x,.19],[33.62,5.63,6.44,x,-.23],[36.61,5.42,6.35,x,-.21],[43.9,6.27,6.83,x*.94,.13],[49.1,6.27,7.01,x*.84,.15],[51.8,5.64,6.22,x*.86,.23]],44,.85,(z,t)=>.115*Math.sin(t*7+z*.58));
    hem('strip',22.42,5.88,6.34,x,.22,2.1);
    mark('knee');
    garment([[29.81,3.8,2.48,x,-3.69],[31.2,4.45,3.1,x,-3.62],[35.84,4.37,3.26,x,-3.6],[37.4,3.41,2.8,x,-3.53]],34,.65);
    board('dark',s*10.99,-.75,37.7,2.96,7.6,5.88,.8);board('jeans',s*11.38,-.75,41.97,3.16,7.81,1.66,.57);
  }
  if(shirt){
    mark('jeans');garment([[44,11,6.5],[46,12,7.88],[49.33,11.67,7.87],[51,10.66,7.42]],54,.83);
    hem('sole',48.6,12.12,8.13,0,0,2.51);
    board('steel',0,-7.98,48.95,4.4,1.08,1.84);
  }
  mark(main);
  const bot=shirt?50.5:42.12;
  const rows=shirt?[[bot,10.58,7.08],[51.37,11.42,8.07],[52.47,11.54,8.14],[54.8,11.15,7.84]]:[[bot,12.2,8.63],[42.69,13.07,9.21],[45.11,13.28,9.33],[46.09,12.61,8.83],[49.28,12.22,8.8],[51.68,12.53,8.91],[54.65,12.84,9.26]];
  garment(rows.concat([[57.92,13.07,9.16],[61.87,13.69,8.73],[64.64,13.32,7.54],[66.78,12.32,6.43],[68.69,8.45,5.79],[70.29,5.17,4.83]]),76,.85,(z,t)=>.115*Math.cos(t*13+.44*z));
  if(!shirt){
    hem(seam,42.41,13.45,9.56,0,0,1.59,68);
    hem('strip',54.62,13.31,9.67,0,0,2.1,64);
    hem(seam,64.14,13.49,8.19,0,0,1.34);
    for(const s of [-1,1]){
      tube(seam,[s*6.6,-7.75,46.6],[s*10.2,-6.61,51.57],.88);
      tube('piping',[s*6.72,-8.15,46.4],[s*10.36,-6.93,51.31],.46);
    }
    board(seam,0,-8.32,43.02,1.79,2.91,22.69);
    board('zip',0,-9.6,43.69,.55,.92,21.14,.2);
    board('steel',0,-10.04,62.12,.96,.89,2.37);
    for(const s of [-1,1]){
      board(main,s*6.21,-7.35,57.68,6.57,3.62,5.47,.84);
      board(seam,s*6.21,-7.72,61.29,6.78,3.81,1.58,.72);
      mark('strip');oval(s*6.24,-9.69,62.02,.37,.31,.37,16);
    }
    // Radio, antenna and speaker grille.
    board('boot',-7.5,-9.58,57.82,3.53,2.27,6.3);
    board('glove',-7.44,-10.47,60.89,2.68,.78,1.52);
    for (let i=0;i<3;i++) board('steel',-7.5,-10.7,58.53+i*.64,2.34,.52,.25);
    tube('boot',[-8.37,-9.54,63.7],[-8,-8.37,67.63],.56,.43);
    mark(seam);oval(0,3.65,66.54,11.33,6.03,5.87,42);
    hem(main,67.94,8.02,7.43,0,.32,4.37,52);
    hem(seam,71.25,8.03,7.58,0,.3,1.34,50);
    for(const s of [-1,1])tube(main,[s*6.61,-3.07,70.54],[s*2.35,-7.78,66.12],2.65,2.26);
  } else {
    mark('white');
    for(const s of [-1,1])slice([[[s*.21,65.62],[s*4.29,70.31],[s*7.51,67.52],[s*4.58,62.85]]],-3.68,4.88);
    board('white',0,-7.95,51.14,1.9,2,14.4);
    for(let z=52;z<65;z+=3.21){mark('steel');oval(0,-8.98,z,.48,.4,.48,16);}
    board('white',6.43,-7.29,57.71,5.89,3.59,4.59);
    board('strip',6.43,-8.77,61.28,6.02,1.12,.8);
  }
  for(const s of [-1,1]){
    const joint=props?.arms[s>0?1:0];
    const folded=gear==='cross'||props?.folded, wave=s===-1&&gear==='hello',tray=gear==='cook';
    const flex=joint?joint[2]!==false:folded||tray||wave||(s===1&&!['none','hello'].includes(gear));
    const a=[s*12.01,.25,62.88],b=joint?joint[0]:folded?[s*13.85,-6.1,51.4]:wave?[-21.4,-2.12,55.1]:flex?[s*15.84,-2.49,51.48]:[s*20.8,-1.23,54.29];
    const hand=joint?joint[1]:folded?[-s*9.58,-11.29,s>0?58.12:51.97]:wave?[-24.75,-6.82,65.68]:tray?[s*9.6,-10.86,48.69]:flex?(gear==='hammer'?[14.9,-10.15,54.39]:[10.56,-10.02,49.29]):[s*13.11,-6.05,46.48];
    const lerp=(p,q,t)=>p.map((x,j)=>x+(q[j]-x)*t);
    function sleeve(p,q,stops){
      const path=stops.map(([u,r])=>[lerp(p,q,u),r]);
      const normal=q.map((v,i)=>v-p[i]);const len=Math.hypot(...normal);
      const n=normal.map(v=>v/len);
      const u=[-n[1],n[0],0];const ul=Math.hypot(...u);const [x,y]=u.map(v=>v/ul);
      const axis=[-y*n[2],x*n[2],Math.hypot(n[0],n[1])];
      // Adjacent truncated cones meet inside the sleeve, with overlapping caps.
      for(let j=1;j<path.length;j++){
        const [p0,r0]=path[j-1],[p1,r1]=path[j];
        const disk=(p,r)=>M.cylinder(.36,r,r,32,true).rotate([0,Math.acos(n[2])*180/Math.PI,Math.atan2(n[1],n[0])*180/Math.PI]).translate(p);
        mark(stops[j][2]||main);S(M.hull([disk(p0,r0),disk(p1,r1)]));
      }
    }
    mark(main);oval(...a,5.24,5.38,5.28,32);oval(...b,4.92,4.96,4.94,32);
    sleeve(a,b,[[0,5.11],[.31,5.34],[.39,5.16],[.42,5.56,shirt?main:seam],[.62,5.55,shirt?main:'strip'],[.67,5.1],[.84,5.37],[1,4.89]]);
    sleeve(b,hand,[[0,4.86],[.19,5.12],[.36,4.62],[.41,4.99],[.58,4.91,shirt?main:'strip'],[.62,4.56],[.69,4.54],[.79,4.06,seam]]);
    const hc=shirt||props?.bare?'skin':'glove';
    if(gear==='hug'&&s===1){
      const [x,y,z]=hand;
      tube(hc,lerp(b,hand,.72),hand,3.13,3.43);
      for(let j=0;j<4;j++){
        const dx=(j-1.5)*1.43;
        tube(hc,[x+dx,y-1.11,z-.26],[x+dx+.36,y-3.95,z-3.69+.53*Math.abs(j-1)],1.12,.94);
      }
      tube(hc,[x-1.76,y-1.17,z+.7],[x-3.6,y-2.83,z-.98],1.37,1.12);
      continue;
    }
    mark(hc);oval(...hand,3.32,3.17,3.84,28,flex?5:28*s);
    const [hx,hy,hz]=hand;
    if(wave){
      for(let j=0;j<4;j++)tube(hc,[hx-2+j*1.42,hy,hz+1.02],[hx-3+j*1.85,hy-.53,hz+6.24-Math.abs(1-j)*.64],1.14,.84);
      tube(hc,[hx+1.86,hy,hz],[hx+4.66,hy-.82,hz+3.18],1.46,.97);
      continue;
    }
    for(let j=0;j<4;j++) {
      if(flex)oval(hx-(joint?s:1)*.55,hy-1.6,hz+1.91-1.39*j,2.65,1.82,.94,20,-7);
      else oval(hx-s*1.06,hy-1.19+j*.92,hz-1.61-j*.29,2.41,.84,1.18,20,-27*s);
    }
    oval(hx-s*2.08,hy-2.24,hz+1.24,1.4,1.23,2.03,24,-s*36);
    if(flex&&gear==='hammer'){
      tube('wood',[hx,hy,45.21],[hx,hy,67.35],1.27,1.16);
      board('boot',hx,hy,46.22,2.89,2.87,4.4,1.3);
      mark('steel');slice([[[hx-6,65.97],[hx-2.4,64.97],[hx+5.23,65.07],[hx+5.23,68.58],[hx-2.88,68.63],[hx-6,67.4]]],hy+1.82,3.65);
      board('glove',hx+5.2,hy,64.92,1.57,4.28,3.88);
      board('steel',hx,hy,64.53,3.65,4.04,4.41);
    }
    if(flex&&gear==='weld'){
      board('sole',hx-1.3,-13.08,45.9,14.76,3.74,18.82,1.62);
      board('knee',hx-1.3,-14.84,54.37,12.31,1.4,7.3,.57);
      board('screen',hx-1.3,-15.51,55.3,10.03,1.08,5.64,.42);
      for(const side of [-1,1])board('boot',hx-1.3+side*6.71,-11.63,47.26,2.53,4.77,16.44);
    }
    if(tray&&s>0){
      board('wood',0,-12.24,49.99,23.2,10.5,1.41,1.08);
      mark('trim');oval(0,-12.26,52.8,8,5.1,4.31);
      for(let i=-1;i<=1;i++){mark('name');oval(i*3,-14.22,55.36,.56,2.43,.9,20,20)}
    }
    if(flex&&gear==='tablet'){
      board('boot',2.22,-11.03,44.82,16.56,2.19,11.83,.82);
      board('screen',2.16,-12.14,45.81,14.41,.52,9.85,.21);
      board('steel',2.16,-12.39,53.35,10.12,.44,.49);
      for(let k=0;k<3;k++)board('steel',.12,-12.39,51.59-k*1.42,5.88,.44,.42);
    }
  }
}
export function helmet(mark,garment,oval,box){
  mark('cap');
  garment([[90.46,10.7,11.11,0,-1.02],[90.8,11.97,12.53,0,-1.15],[91.63,11.91,12.54,0,-1.16],[91.86,11.23,11.88,0,-.8],[93.7,11.11,11.27],[96.5,10.48,10.71],[98.41,9.15,9.86],[100.11,6.92,7.92],[101.11,3.7,5.09],[101.35,1.2,1.7]],72,.97);
  oval(0,-3.21,91.14,11.77,12.09,.92,56);
  for(const x of [-4,0,4])oval(x,.03,95.26,1.13,10.71,x===0?6.74:6.16,40);
  for(const s of [-1,1]){mark('boot');box(s*10.82,.11,89.3,2.17,5.22,3.35,.8);mark('cap');box(s*11.11,.11,90.13,2.21,5.47,2.68,.82)}
  mark('coat');oval(0,-11.46,94.08,1.86,.45,1.89,32);
  mark('white');oval(0,-11.73,94.07,.59,.37,1.22,20,28);
}

// Ribbed turned-up cuff and gathered crown, same nominal peak as the helmet.
export function beanie(mark,garment,oval){
  mark('glove');
  garment([[90.32,9.87,10.03],[90.67,11.63,11.82],[91.08,11.89,12.04],[94.24,11.78,11.94],[94.66,11.41,11.71],[94.82,10.97,11.12],[95.28,10.99,11.15],[97.01,10,10.6,0,.4],[99,8.55,9.25,0,.65],[100.8,6.21,7.31,0,.91],[101.54,4.19,4.7,0,1],[101.84,1.54,1.89,0,1]],180,1,(z,t)=>z<90.5||z>101.6?0:.18*Math.cos(36*t+Math.max(0,z-95)*.19));
  mark('boot');oval(0,1.12,101.26,2.02,1.81,.74,32);
}
