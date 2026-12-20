// Millimetres at 102 mm scale. Assets below the neck share a single connected
// print solid, including the miniature tools, clothes, snow and name plate.
export function storyScene(id,{M,S,mark,garment,oval,board,tube}) {
  const sides=[-1,1],legs=new Set(),arms=[];
  const arm=(s,elbow,glove,bent=true)=>arms[s>0?1:0]=[elbow,glove,bent];
  const rest=s=>arm(s,[s*16.1,.2,50.9],[s*17.7,-3.9,38.7],false);
  const ball=(c,...args)=>{mark(c);oval(...args)};
  function cylinder(c,x,y,z,r,h,rot=[0,0,0],r2=r,n=28){
    mark(c);S(M.cylinder(h,r,r2,n,true).rotate(rot).translate([x,y,z]));
  }
  const axial=[0,90,0],front=[90,0,0];
  function strut(c,p,q,r,d=r){
    const [x,y,z]=p.map((v,j)=>q[j]-v),len=Math.hypot(x,y,z);
    cylinder(c,...p.map((v,j)=>(v+q[j])*.5),r,len+.27,[0,Math.acos(z/len)*180/Math.PI,Math.atan2(y,x)*180/Math.PI],d,24);
  }
  function snow(x,y,z,w,d,h){
    ball('white',x,y,z,w,d,h,28);
    for(const [a,b,k] of [[-.55,-.41,.48],[.45,-.51,.56],[.18,.47,.59],[-.1,-.64,.54]])
      ball('white',x+w*a,y+d*b,z-.25,w*k,d*k*.89,h*(1.19-b*b),20);
  }
  function block(x,y,z,w=17,d=17) {
    board('steel',x,y,10.21,w,d,z-10.72,1.31);
    snow(x,y,z-.64,w*.56,d*.55,1.64);
    for(const t of [-.34,.06,.29])ball('white',x+t*w,y-.47*d,z-.78,2.28,1.68,t<0?2.33:1.58,20);
  }
  // The oval cornice expands the usable surface of the nameplate for deep sets.
  const seated=[2,5,13,18].includes(id),kneeling=[9,17,22].includes(id);
  const wide=seated||kneeling||[3,12,14,15,16,19,20,21,23].includes(id);
  if(id==='hug'){
    arm(-1,[-20.39,-1.22,53.96],[-12.18,-7.32,46.81],false);
    arm(1,[25.78,9.76,54.91],[38.08,-5.48,42.11]);
    snow(22.92,3.24,10.57,12.7,9.21,2.36);
    snow(-12,3.67,10.49,6.5,6.21,1.83);
    snow(1.35,6.56,10.77,11.6,5.24,1.64);
    return {arms,legs};
  }
  const w=wide?30.24:28.16,d=seated||kneeling?23.65:wide?19.72:19.12;
  mark('base');garment([[7.91,w-5,d-3],[9.12,w-.48,d-.48],[9.45,w,d],[10.48,w,d],[10.81,w-.47,d-.47]],76,.88);
  mark('trim');garment([[9.37,w-.09,d-.09],[9.52,w+.31,d+.31],[9.86,w+.31,d+.31],[10,w-.1,d-.1]],91,.88);

  // Bend the knees by moving the ankle, kneecap and hip independently.
  function leg(s,x,y,z,kx,ky,kz) {
    legs.add(s);
    const foot=(c,sections)=>{
      mark(c);garment(sections.map(([level,u,v,dy])=>[z+level,u,v,x,y+dy]),40,.78);
    };
    foot('sole',[[0,4.8,8.78,-2.1],[.39,5.13,9.12,-2.1],[1.65,5.12,9.09,-2.1],[2.03,4.8,8.73,-2.1]]);
    foot('boot',[[1.72,4.86,8.76,-2.08],[2.81,4.92,8.8,-2.06],[3.88,4.76,8.55,-2.04],[4.74,4.28,7.65,-1.6],[5.78,4.2,6.1,-1],[7.8,4.29,5.08,0],[10.43,4.16,4.91,.15]]);
    for(let j=0;j<3;j++)tube('knee',[x-2.45,y-7.68+j,z+4.9+j*1.11],[x+2.45,y-7.68+j,z+4.9+j*1.11],.48);
    for(let j=-1;j<=1;j++)board('sole',x+j*2.94,y-10.62,z+.34,1.51,1.4,.79,.25);
    const ankle=[x,y,z+7.27],knee=[kx,ky,kz],hip=[s*5.98,0,44.9];
    const p=t=>ankle.map((v,j)=>v+(knee[j]-v)*t);
    let prev=0,r=5.12;
    for(const [u,R,key] of [[.1,5.84],[.17,5.29],[.25,5.5],[.35,5.75],[.37,5.93,'strip'],[.5,5.98,'strip'],[.53,5.62],[.75,5.27],[.81,5.67],[1,5.5]]){
      strut(key||'jeans',p(prev),p(u),r,R);prev=u;r=R;
    }
    tube('jeans',knee,hip,[5.6,6.35,5.78],[6.35,6.9,6.01]);
    ball('knee',kx,ky-3.91,kz,4.46,3.06,5.05,28,-s*6);
    const px=(kx+hip[0])*.5+s*5,py=ky*.49,pz=(kz+hip[2])*.5;
    board('dark',px,py,pz-3.4,2.8,7.82,5.67,.67);
    board('jeans',px+s*.35,py,pz+1.34,3,7.93,1.48,.56);
  }
  function duffel(x,y,z,k,shoulder=false) {
    const r=7.42*k;
    mark('boot');
    garment([[-1,.76,.53],[-.92,.93,.76],[-.71,.98,.93],[0,1,1],[.66,.97,.94],[.9,.89,.71],[1,.72,.5]].map(([a,b,c])=>[z+a*r,12.71*k*b,r*c,x,y]),44,.68);
    for(const s of sides){
      const xx=x+s*6.82*k;
      mark('glove');
      garment([[-1.04,.57],[-.99,.74],[-.81,.91],[-.51,1.03],[.49,1.03],[.84,.89],[1.036,.58]].map(([a,b])=>[z+a*r,1.41*k,b*r,xx,y]),28,.4);
      board('steel',xx,y-r-.38,z+1.4*k,2.89*k,.89,2.6*k,.24);
      board('sole',xx,y-r-.78,z+2*k,2.17*k,.53,1.27*k,.16);
      board('glove',x+s*12.14*k,y,z-3.96*k,1.92*k,9.45*k,8.62*k,.92);
      if(shoulder){
        tube('boot',[xx,y,z+r-.46],[-9.62,-11.34,57.75],1.38);
      }else{
        tube('boot',[xx,y,z+r-.41],[x+s*3.56*k,y,z+13.54*k],1.32);
      }
    }
    board('steel',x,y-r+.14,z+.09,10.94*k,1,.54,.22);
    board('glove',x+3.62*k,y-r-.38,z-1.68,1.2,.71,2.24,.21);
    if(shoulder){
      tube('sole',[-9.76,-11.4,57.1],[-10.4,-4.27,67.33],1.87);
      tube('sole',[-10.4,-4.27,67.33],[-11.55,4.38,65.1],1.87);
      tube('sole',[-11.55,4.38,65.1],[x-4.29,4.03,47.66],1.72);
      tube('sole',[x-4.29,4.03,47.66],[x-5.33,y+4.24,z+3.25],1.71);
    }else tube('sole',[x-3.56*k,y,z+13.54*k],[x+3.56*k,y,z+13.54*k],1.4);
  }

  function flange(x,y,z,r=6.5) {
    cylinder('dark',x,y,z,r,2.12);
    cylinder('steel',x,y,z+1.19,r*.95,.72);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+.125;
      cylinder('boot',x+r*.81*Math.cos(a),y+r*.81*Math.sin(a),z+1.93,.79,1.27,undefined,.79,8);
    }
  }
  function elbow(z){
    const start=11.4,end=20.41,y=2.5;
    cylinder('coat',end,y,(z+1)/2,4.73,z-19.1);
    cylinder('coat',6.4,y,z,4.72,10.6,axial);
    for(let i=0;i<=6;i++) {
      const t=i*Math.PI/12;
      ball('coat',start+9*Math.cos(t),y,z-9+9*Math.sin(t),4.74,4.74,4.74,24);
    }
    flange(end,y,z>41?30.54:14.12);
  }
  function valvePipe(){
    cylinder('coat',1,-14,20,6.77,40,axial);
    for(const s of sides){
      cylinder('knee',1+s*17.87,-14,20,8.26,1.6,axial);
      cylinder('steel',1+s*19.69,-14,20,7.65,1.32,axial);
      board('steel',1+s*10,-14,10.18,4.9,8.63,6.1,.67);
    }
  }
  function handle(x,y,z,r){
    tube('boot',[x-r,y,z],[x+r,y,z],1.17);
    for(const s of sides)tube('glove',[x+s*r,y,z],[x+s*r*1.28,y,z-4.44],1.09);
  }
  function crate(x,y,z,w,d,h) {
    board('boot',x,y,z,w,d,h,1.75);
    board('glove',x,y,z+h*.73,w+1,d+1,h*.2,1.62);
    board('sole',x,y,z+h*.74,w+1.37,d+1.35,.84,1.61);
    for(const s of sides){
      for(const n of [.15,.36])board('glove',x+s*w*n,y,z+.88,1.45,d+1.24,h-.92,.62);
      board('steel',x+s*w*.265,y-d*.5-.54,z+h*.71-1.27,2.75,1.42,4.15,.36);
      board('sole',x+s*w*.265,y-d*.5-1.16,z+h*.71-.73,1.79,.68,.78,.12);
    }
  }
  function mug(x,y,z){
    cylinder('white',x,y,z,3.81,7.43);
    cylinder('steel',x,y,z+3.61,3.96,.68);
    cylinder('hair',x,y,z+3.93,3.27,.22);
    tube('steel',[x+3.16,y,z+2.02],[x+5.49,y,z],.75);
    tube('steel',[x+3.16,y,z-2.02],[x+5.49,y,z],.75);
    board('coat',x,y-3.65,z-1.59,2.82,.78,3.08,.29);
    ball('white',x,y-4.06,z,.57,.26,1.05,16,27);
  }
  function instrument(x,y,z,w=6,d=3,h=11,c='orange'){
    board('sole',x,y,z,w+.76,d+.35,h,1.02);
    board(c,x,y-.68,z+.49,w,d,h-.92,1);
    board('screen',x,y-d*.5-.61,z+h*.54,w*.78,.72,h*.31,.23);
    for(let i=-1;i<2;i++) for(const j of [.18,.34])
      board('glove',x+w*.23*i,y-d*.5-.68,z+h*j,w*.14,.61,h*.084,.16);
  }
  if(seated){
    for(const s of sides)leg(s,s*9,-10.12,10.47,s*9.19,-13.12,36.55);
    if(id===2||id===5){
      for(const s of sides)board('wood',s*17.11,.04,10.35,5.32,12.55,23.95,.77);
      board('wood',0,2.02,17.33,35.31,4.32,4.74,.59);
      for(const j of [-1,0,1])board('wood',0,1.26+j*5.94,33.7,48.11,5.78,4.67,.69);
      for(const s of sides)cylinder('boot',s*17.11,-7.51,35.9,.82,1.19,front);
    }else crate(0,2.12,10.31,39.04,17.73,27.09);
  }else if(kneeling){
    leg(1,9.8,-8.52,10.42,10.15,-11.3,38.66);
    legs.add(-1);
    const knee=[-10.04,-4.43,23.3];
    tube('jeans',[-5.87,.16,44.09],knee,6.12,5.73);
    tube('jeans',knee,[-9.61,11.34,16.89],5.45,5.37);
    strut('strip',[-9.91,3.25,20.19],[-9.76,5.84,19.12],5.72);
    ball('knee',-10.21,-6.85,22.49,4.64,3.98,5.33);
    ball('boot',-9.56,13.72,16.43,4.71,4.83,7.25);
    board('sole',-9.56,17.59,10.3,8.62,2.01,12.71,.86);
    snow(-9.61,1.52,10.34,7.44,10.52,7.89);
  }
  switch(id){
    case 0: // Arrival
      arm(-1,[-20.36,-6.73,54.31],[-9.87,-12.63,58.47]);
      arm(1,[16.7,1.32,51.34],[20.37,-3.87,39.22],false);
      leg(-1,-8.61,1.63,10.55,-7.58,-.44,33.11);
      leg(1,10.3,-2.3,20.23,12.33,-10.01,41.22);
      block(10.4,-4.14,20.5,17.22,18.41);
      snow(3.36,-8.89,10.81,6.52,4.24,1.81);
      snow(17.07,2.4,10.77,6.37,5.35,1.52);
      duffel(-18.09,-10.77,39.54,1.045,true);
      break;
    case 1: // Lantern, pipe elbow
      arm(-1,[-16.12,-4.31,51.88],[-9.48,-13.39,58.8]);rest(1);
      handle(-9.48,-13.39,58.89,3.58);
      for(const s of sides)tube('boot',[-9.48+s*4.48,-13.39,54.79],[-9.48+s*4.68,-13.39,51],.83);
      cylinder('boot',-9.48,-13.39,51.64,5.58,3.1,undefined,3.13);
      cylinder('name',-9.48,-13.39,45.75,4.27,9.12);
      for(const z of [41.17,50.34])cylinder('boot',-9.48,-13.39,z,5.45,1.32);
      for(const x of [-13.53,-10.97,-7.99,-5.43])cylinder('boot',x,x<-12||x>-7?-15:-17.35,45.77,.49,9.05);
      elbow(26.56);snow(15.9,2.62,30.41,7.43,4.45,1.64);snow(-9,4.1,10.33,8.66,7.46,2.19);
      break;
    case 2: // Lunch box
      arm(-1,[-15.72,-5.86,53.11],[-6.1,-12.63,55.52]);
      arm(1,[15.81,-6.34,51.27],[10.13,-14.6,46.68]);
      board('steel',0,-15.2,42.16,17.72,8.33,6.23,1.88);
      board('glove',0,-15.2,47.77,18.4,9.13,1.17,1.93);
      board('steel',0,-11.63,48.2,17.92,1.76,8.35,.82);
      board('boot',0,-19.74,44.27,3.66,1.26,3.19,.41);
      for(let i=-2;i<=2;i++)ball(i%2?'wood':'trim',i*3.09,-15.73,48.47,1.89,2.13,1.77);
      break;
    case 3: // Logbook
      crate(0,-15.51,10.47,29.7,10.7,32.53);
      for(const s of sides){
        arm(s,[s*15.1,-6.48,52.38],[s*11.13,-14.41,47.84]);
        tube('coat',[0,-16.43,44.28],[s*12.63,-16.23,49.17],[1.43,4.24,1.48]);
        tube('white',[0,-16.53,45.49],[s*11.99,-16.21,50.1],[1.16,4.01,1.21]);
      }
      break;
    case 4: // Warming hands
      for(const s of sides){
        arm(s,[s*13.92,-9.43,53.07],[s*2.28,-14.29,62.18]);
        leg(s,s*7.1,s*2,10.35,s*8.81,-4.91,31.79);
        snow(s*12,0,10.44,9.31,9.16,2.35);
      }
      snow(0,-8.96,10.43,13.33,5.21,1.94);
      break;
    case 5: // Calling home
      arm(1,[19.82,-6.71,58.14],[12.42,-6.82,68.58]);
      board('boot',11.67,-8.19,62.05,3.88,4.76,10.82,.77);
      board('screen',11.67,-10.51,63.41,3.03,.48,8.45,.16);
      arm(-1,[-16.3,-6.79,51.38],[-10.43,-14.44,43.48]);
      duffel(-19.44,-9.54,16.71,.79);
      break;
    case 6:
      for(const s of sides)arm(s,[s*21.13,-1.36,54.44],[s*12.8,-6.54,46.98],false);
      break;
    case 7: // Two-handed tablet
      for(const s of sides)arm(s,[s*15.64,-5.55,52.19],[s*9.46,-12.73,51.73]);
      board('boot',0,-14.18,47.24,18.93,2.7,14.34,1.25);
      board('screen',0,-15.56,48.3,16.84,.66,12.15,.27);
      for(let i=0;i<4;i++)tube(i===2?'trim':'strip',[-6,-15.87,51.01+i*1.83],[i===2?2.8:5.47,-15.87,51.01+i*1.83],.39);
      break;
    case 8:
      arm(-1,[-16.87,-3.68,51.42],[-10.48,-11.76,54.72]);rest(1);
      instrument(-9.85,-13.59,51.19);cylinder('steel',-9.85,-13.59,63.54,1.21,3.95);
      break;
    case 9: { // Valve and handwheel
      valvePipe();
      cylinder('coat',1,-14,29.09,5.91,13.51);flange(1,-14,34.32,7.24);
      cylinder('steel',1,-14,40.19,1.87,13.38);
      for(const s of sides)arm(s,[s*16.06,-6.17,51.78],[1+s*10.16,-14,47.22]);
      for(let j=0;j<16;j++){
        const f=i=>[1+10.4*Math.cos(i*Math.PI/8),-14+10.4*Math.sin(i*Math.PI/8),46.63];
        tube('coat',f(j),f(j+1),1.21);
        if(!(j%4))tube('coat',[1,-14,46.63],f(j),.92);
      }
      break;
    }
    case 10:
      arm(-1,[-18.61,-5.66,55.83],[-11.88,-12.39,63.31]);rest(1);
      instrument(-11.62,-13.74,59.04,5.14,2.28,9.41,'glove');
      tube('boot',[-13.24,-13.74,67.37],[-13.37,-13.7,72.38],.72,.54);
      break;
    case 11: break; // Folded arms
    case 12: // Boarding the crew shuttle
      arm(-1,[-20.3,-4.71,54.62],[-9.68,-10.32,58.47]);
      arm(1,[19.76,-4.47,51.47],[23.09,-5.45,61.26]);
      leg(-1,-8.61,1.63,10.55,-7.58,-.44,33.11);
      leg(1,10.3,-2.3,20.23,12.33,-10.01,41.22);
      // Backpack and stitched canvas pockets.
      board('boot',-8.54,11.32,39.42,18.41,10.63,24.71,4.15);
      board('glove',-8.54,14.46,41.72,15.81,7.4,11.51,2.74);
      board('sole',-8.54,14.46,51.34,16.05,7.91,2.48,2.74);
      for(const s of sides){
        const x=-8.54+s*5.53;
        tube('sole',[x,14.69,51.93],[x,14.69,61.25],1.07);
        board('steel',x,18.76,49.52,1.91,.93,2.59,.34);
      }
      tube('boot',[-10,12.77,60.83],[-10.42,-3.61,67.71],1.82);
      tube('boot',[-10.42,-3.61,67.71],[-9.68,-10.32,58.47],1.79);
      tube('boot',[-9.68,-10.32,58.47],[-12.12,-4.75,45.17],1.57);
      // Two treads, door and handrail.
      board('boot',16.33,1.84,10.44,24.3,20.61,8.68,1.36);
      board('steel',16.33,-3.16,18.68,24.52,20.76,1.83,.69);
      board('boot',16.33,8.53,20.23,24.32,8.58,7.46,1);
      board('steel',16.33,8.53,27.14,24.52,10.21,1.52,.83);
      board('coat',23.94,6.77,27.98,11.92,9.54,44.57,.88);
      board('sole',23.94,2.18,50.72,10.54,1.46,20.83,.57);
      board('screen',23.94,1.43,51.56,9.02,1.23,19.11,.48);
      board('orange',25.24,1.83,37.93,5.77,1.52,3.59,.53);
      for(const z of [34.47,68.26])tube('steel',[22.02,-5.18,z],[22.02,3.21,z],1.11);
      tube('steel',[22.02,-5.18,34.47],[22.02,-5.18,68.26],1.11);
      snow(15.6,-10.72,10.84,7.44,3.81,1.59);
      break;
    case 13: // Packed and waiting, bedroll strapped to the case
      for(const s of sides)arm(s,[s*15.6,-5.34,51.68],[s*4.2,-13.43,44.31]);
      cylinder('coat',-21.79,1.46,24.2,6.1,15.11,front);
      for (const y of [-2.63,5.46]) cylinder('boot',-21.79,y,24.2,6.46,1.53,front);
      for(let j=0;j<2;j++)cylinder(j?'coat':'dark',-21.79,-6.25-j*.36,24.2,4.81-j*2.39,.83,front);
      break;
    case 14: // Tea by a site cabin
      arm(1,[19.19,1.96,51.33],[11.61,-6.68,48.84],false);
      arm(-1,[-18.27,-4.14,50.91],[-10.73,-12.54,54.14]);
      mug(-6.12,-14.13,54.62);
      leg(-1,-1.16,-5,10.52,-5.77,-3.81,32.21);
      leg(1,5.79,4.48,10.55,8.12,1.79,32.11);
      board('dark',0,12.18,10.2,47.18,3.59,60.78,.48);
      for(let j=0;j<12;j++)board('coat',-22+j*4.01,12.2,10.35,3.51,4.43,60.34,.68);
      board('steel',0,11.5,70.33,49.28,6.71,2.18,.92);
      board('knee',6.32,9.91,11.33,31.38,2.67,56.57,.87);
      board('coat',6.32,9.13,12.12,29.11,2.47,54.53,.79);
      board('screen',6.32,7.91,46.39,23.67,1.41,16.78,.7);
      for(const z of [18.81,42.26,61.44])cylinder('steel',21.31,8.45,z,.97,5.2);
      ball('name',-17.3,9.07,62.32,3.91,3.04,6.15);
      for(const z of [58.83,62.12,65.62])tube('boot',[-20.7,7.45,z],[-13.79,7.45,z],.72);
      snow(-14.32,6.11,10.6,9.4,4.21,2.51);snow(14.17,6.79,10.47,8.62,3.83,2.04);
      break;
    case 15: // Helmet under arm
      arm(-1,[-20,-3.46,51.81],[-13.82,-11.12,46.41]);rest(1);
      mark('white');
      garment([[49.39,7.24,7.45],[49.68,8.39,8.88],[50.31,8.29,8.84],[50.82,7.98,8.15],[53.41,7.81,7.93],[55.22,7.34,7.44],[57.32,6.11,6.29],[58.67,4.73,5.02],[59.43,2.14,2.2]].map(([z,u,v])=>[z,u,v,-13.06,-10.37]),48,.96);
      ball('white',-13.137,-12.23,50.11,8.52,8.79,.77);
      for(const x of [-2.93,0,2.93])ball('white',-13.012+x,-10.89,55.42,.77,6.74,x?3.89:4.44);
      ball('coat',-13.11,-18.07,53.65,1.29,.57,1.45);
      block(20.87,-4.28,22.93,16.71,14.21);
      duffel(20.65,-4.19,28.84,.827);
      break;
    case 16: // Looped pipeline
      arm(-1,[-21.07,-.13,54.62],[-12.83,-6.62,47.06],false);
      arm(1,[22.62,1.32,56.68],[14.84,-8.92,51.78],false);
      leg(-1,.05,-5.11,10.51,-4.72,-5.4,33.17);
      leg(1,5.77,4.68,10.47,7.31,2.53,32.41);
      elbow(49.31);flange(20.41,2.5,11.61);
      break;
    case 17: // Inspection of a pipeline joint
      valvePipe();
      arm(-1,[-14.9,-5.98,49.79],[-5.63,-15.54,43.25]);
      arm(1,[15.74,-6.09,52.05],[5.99,-14.11,45.19]);
      board('sole',0,-14.17,38.65,16.74,7.51,5.52,1.17);
      board('orange',0,-14.17,39.92,15.83,7.88,5.62,1.12);
      board('screen',0,-18.06,41.11,8.09,.51,3.28,.17);
      handle(0,-14.17,49.01,3.76);
      tube('boot',[-6.27,-14.17,40.38],[-4.74,-14.13,30.81],.85);
      tube('boot',[-4.74,-14.13,30.81],[1,-14.13,29.35],.85);
      cylinder('steel',1,-14.13,27.32,2.47,5.68);
      break;
    case 18:
      arm(-1,[-16.29,-5.43,53.74],[-8.14,-12.71,55.84]);
      arm(1,[16.6,-4.11,51.16],[9.32,-12.36,55.49]);
      cylinder('steel',-7.48,-14.82,54.88,3.82,14.71);
      for(const z of [47.74,61.67])cylinder('boot',-7.48,-14.82,z,3.94,1.55);
      cylinder('steel',-7.48,-14.82,63.91,3.11,3.72);
      mug(4.81,-14.85,55.52);
      break;
    case 19: { // Survey scope and three-section tripod
      arm(-1,[-18.21,-3.63,50.62],[-12.18,-10.09,42.87],false);
      arm(1,[20.01,-4.32,52.33],[20.28,-10.48,65.12]);
      leg(-1,-7.88,-3.7,10.47,-11.32,-8.41,34.58);
      const x=17.47,y=-8.42;
      for(const p of [[9.32,-14.04,11],[24.64,-8.82,11],[18.11,7.04,11]]){
        const a=[x,y,58.13],mid=a.map((v,i)=>(p[i]+v)*.5);
        strut('steel',p,mid,1.08,1.21);strut('boot',mid,a,1.6,1.11);
        cylinder('glove',...mid,1.91,2.44);board('sole',p[0],p[1],10.21,4.96,5.02,2,.66);
      }
      for(const z of [58.12,60.61])cylinder('boot',x,y,z,5.04,1.72);
      cylinder('steel',x,y,59.41,3.17,3.67);
      cylinder('steel',x,y,62.07,2.36,3.85);
      board('orange',x,y,63.84,8.77,9.14,8.59,1.19);
      cylinder('boot',x,y-4.35,68.16,3.08,6.81,front);
      cylinder('screen',x,y-7.54,68.16,2.43,.96,front);
      break;
    }
    case 20:
      arm(-1,[-16.69,-.86,50.43],[-18.18,-5.46,38.59],false);
      arm(1,[16.43,2.67,50.66],[17.23,5.72,38.15],false);
      leg(-1,-7.38,5.14,10.46,-7.43,1.09,33.02);
      leg(1,7.33,-5.97,10.46,7.73,-5.6,33.39);
      crate(-18.18,-5.46,20.41,17.42,8.64,14.1);handle(-18.18,-5.46,38.35,3.95);
      cylinder('coat',20.98,-6.55,21.44,4,22.31);
      ball('coat',20.98,-6.55,32.04,4,4,4);
      cylinder('strip',20.98,-6.55,31.71,4.17,1.97);
      tube('white',[18.34,-10.09,25.44],[23.51,-10.09,25.44],.63);
      tube('white',[20.98,-10.32,25.44],[20.98,-10.32,28.45],.61);
      break;
    case 21: // Rolled blueprint, raised directional hand
      arm(-1,[-16.7,-4.77,53.31],[-11.67,-13.12,47.98]);
      arm(1,[20.92,-3.31,60.69],[25.69,-9.93,65.27]);
      tube('glove',[25.71,-11.19,66.77],[30.92,-11.37,69.19],1.23,.95);
      for(const s of sides){
        board('boot',s*10.16,-12.35,10.17,5.44,7.18,2.27,.62);
        board('dark',s*10.16,-12.35,11.5,3.31,4.52,25.3,.66);
        board('steel',s*10.16,-12.35,27.8,3.69,4.94,2.07,.47);
        strut('coat',[s*10.16,-12.35,35.34],[s*10.16,-17.41,47.33],2.1);
      }
      board('coat',0,-17.53,32.6,33.81,3.11,16.18,1.11);
      board('white',0,-19.11,33.24,30.34,.85,15.03,.36);
      for(const s of sides)cylinder('strip',s*14.53,-19.61,40.87,1.31,15.68);
      for(const [x,z,l,t] of [[-7.4,44.11,8.61,.61],[-2.83,39.84,.66,4.92],[2.46,39.84,11.24,.62],[7.75,36.73,.69,3.47],[-5,35.32,12.31,.53]]){
        board('coat',x,-19.38,z,l,.78,t,.17);
      }
      break;
    case 22: // Dial and raised pointer
      arm(-1,[-14.48,-4.77,52.04],[-6.12,-11.67,45.48]);
      arm(1,[15.88,-4.21,51.03],[10.87,-12.82,56.2]);
      cylinder('coat',19.63,-4.12,36.15,5.67,51.61);
      for(const z of [22.52,37.23,61.31])flange(19.63,-4.12,z,7.32);
      cylinder('boot',19.63,-11.61,51.33,9.85,6.8,front);
      cylinder('white',19.63,-14.92,51.33,8.38,.98,front);
      cylinder('steel',19.63,-15.63,51.33,1.24,1.13,front);
      tube('brick',[15.18,-15.59,48.84],[24.34,-15.54,55.12],.54);
      for(let i=-2;i<=10;i++) {
        const point=r=>[19.63+r*Math.cos(i*Math.PI/8),-15.51,51.33+r*Math.sin(i*Math.PI/8)];
        tube('boot',point(6.37),point(7.76),.33);
      }
      break;
    case 23: // Snow shovel
      arm(-1,[-18.07,-3.77,51.19],[-9.62,-12.43,48.81]);
      arm(1,[13.45,-7.71,49.74],[-.71,-13.62,39.77]);
      for(const s of sides)leg(s,s*12.48,.21,10.42,s*10.24,-3.29,31.55);
      tube('wood',[-11.9,-12.81,54.09],[13.9,-14.46,18.49],1.38);
      handle(-12.12,-12.81,54.36,2.89);
      board('coat',13.47,-14.13,11.91,19.49,2.43,11.39,1.09);
      for(let j=-2;j<=2;j++)board('dark',13.47+j*3.65,-15.37,12.01,.91,1.16,9.41,.36);
      snow(12.9,-14.48,12.38,11.02,4.81,3.86);
      snow(1.54,-11.77,10.93,9.58,6.41,2.48);
      break;
  }
  return {arms,legs,folded:id===11,bare:[2,5,13,18].includes(id)};
}
