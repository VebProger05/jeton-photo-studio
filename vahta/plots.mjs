// Artwork for the illustration and postcards. Coordinates follow the character
// from crown (0) to boots (1000), so moving the camera also moves the props.
export const plots=[
 {id:'none',name:'Без сюжета'},
 {id:'tractor',name:'За рулём трактора'},
 {id:'plan',name:'За чертёжным столом'},
 {id:'radio',name:'На радиостанции'},
 {id:'fire',name:'У костра'},
 {id:'polar',name:'На Полярном круге'},
 {id:'night',name:'Ночная смена в метель'},
 {id:'station',name:'На геодезической съёмке'}
];

const iron=['#172234','#586e88','#324660','#19263a','#09131f'];
const chrome=['#334357','#b4cfe4','#f3faff','#758ea4','#263648'];
const orange=['#ffdb75','#ffa526','#ec6c11','#a83a0b'];
const ice=['#ffffff','#dbeffb','#9eb7d7','#647f9a'];
const wood=['#f8c58a','#da8b50','#af572c','#823e22'];
const navy='#122035',light='#effaff';
function brushes(c){
 const mix=(x,y,X,Y,inks)=>{
  const g=c.createLinearGradient(x,y,X,Y);
  inks.forEach((v,i)=>g.addColorStop(i/(inks.length-1),v));
  return g;
 };
 const grad=(x,w,colors)=>mix(x,0,x+w,0,colors);
 const tint=(y,h,colors)=>mix(0,y,0,y+h,colors);
 const paint=(path,fill,line,width)=>{
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(path)}
 };
 const rect=(x,y,w,h,r,fill,line,width=2)=>{
  const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,Array.isArray(fill)?tint(y,h,fill):fill,line,width);
 };
 const path=(d,fill,line,width=2)=>paint(new Path2D(d),fill,line,width);
 const ink=(d,line,width=2)=>path(d,null,line,width);
 const disk=(x,y,w,h,fill,line,width=2)=>{
  const p=new Path2D();p.ellipse(x,y,w,h,0,0,2*Math.PI);paint(p,Array.isArray(fill)?tint(y-h,h*2,fill):fill,line,width);
 };
 const glow=(x,y,w,h,color)=>{
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(.4,color+'72');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 };
 const shade=(x,y,w,h,opacity=.55)=>{
  c.save();c.globalAlpha=opacity;glow(x,y,w,h,'#122037');c.restore();
 };
 const at=(x,y,a,f)=>{c.save();c.translate(x,y);c.rotate(a);f();c.restore()};
 const mirror=f=>{f();c.save();c.scale(-1,1);f();c.restore()};
 const print=(s,x,y,max,size,color)=>{
  c.textAlign='center';c.font='800 '+size+'px Manrope, sans-serif';c.fillStyle=color;c.fillText(s,x,y,max);
 };
 return {c,grad,tint,rect,ink,path,disk,glow,shade,at,mirror,print};
}
function tractor(b,back,pose){
 const {rect,ink,path,grad,tint,disk,mirror,at,glow,shade}=b;
 if(back){
  shade(0,990,595,59);
  // Light through a wraparound rear window, seat and cab supports.
  path('M-348 507L-302 -5H302L348 507Z',tint(0,470,['#1e2c43b5','#5ba4ce62','#20384ada']),navy,14);
  rect(-206,132,412,462,64,grad(-200,400,iron),navy,6);
  rect(-139,32,278,191,40,grad(-139,278,iron),navy,6);
  mirror(()=>{
   ink('M290 0L295 502',navy,26);ink('M291 0L296 502','#8faac1',5);
   ink('M311 35H442Q462 35 462 55V115',navy,19);
   ink('M310 33H442Q462 33 462 53V115','#71849a',4);
   rect(412,83,100,154,23,grad(412,100,iron),navy,6);
   rect(428,96,60,120,14,['#a4cee5','#7995ad','#384b67']);
   rect(442,112,5,71,2,'#d7efff86');
  });
  return;
 }
 // Windscreen and wheel.
 path('M-351 512L-309 -8H309L351 512Z',tint(0,520,['#1c2a4945','#93c1e305','#86c9ee1c','#1929456b']));
 path('M-288 8H-174L-310 212ZM-156 8H-138L-312 266V240Z','#c6eeff36');
 mirror(()=>{
  ink('M294 0L345 524',navy,32);ink('M302 9L352 524','#acbece',5);
  ink('M291 0L342 524','#c36a15',7);
 });
 rect(-384,-44,768,52,19,orange,'#913a0f',4);
 rect(-363,-13,726,27,12,iron,navy);
 for(const x of [-270,270]){
  rect(x-66,-34,132,38,12,iron,navy,4);
  for(const d of [-33,33]){
   rect(x+d-24,-28,48,25,7,ice);
   glow(x+d,-16,48,29,'#fffada');
  }
 }
 rect(132,-83,76,45,19,['#ffc44c','#ff6705','#994206'],'#974513',3);
 rect(124,-56,92,16,5,iron);glow(168,-65,53,43,'#ffb128');
 // Exhaust stack with heat shield, left of the operator.
 rect(-392,112,48,410,7,grad(-392,48,iron),navy,4);
 rect(-407,114,78,22,10,iron,navy,3);
 rect(-401,232,66,249,16,grad(-401,66,chrome),navy,3);
 for(let y=252;y<445;y+=16)ink('M-391 '+y+'h23',navy,5);
 at(pose==='hug'?-102:0,pose==='hug'?22:pose==='story22'?55:0,0,()=>{
  disk(0,399,168,88,null,navy,26);
  disk(0,395,168,85,null,'#7e94a6',5);
  ink('M-154 368L0 406L154 368M0 400V518',navy,24);
  ink('M-154 363L0 401L154 363M0 396V518','#6e8196',5);
  disk(0,407,46,29,iron,navy,5);
 });
 // Chassis, tyres and fenders.
 rect(-360,614,720,385,46,iron,navy,5);
 mirror(()=>{
  rect(309,503,220,497,57,grad(309,220,['#101a23','#344050','#111927','#080d14']),navy,4);
  for(let i=0;i<11;i++){
   const y=520+42*i;
   at(419,y,0,()=>{
    path('M-105 0L-8 36V12L-96 -19Z','#28313d','#0b121e',3);
    path('M105 0L8 36V12L96 -19Z','#1d2634','#0b121e',3);
    ink('M-95 -16L-8 14M8 14L96 -16','#586273',3);
   });
  }
  path('M222 531L303 452Q313 444 335 444H477Q517 444 553 575L273 581Z',tint(445,138,orange),'#942f0d',5);
  rect(294,545,264,44,12,orange,'#8e360e',4);
  rect(380,550,120,32,6,iron,navy,3);rect(391,554,60,22,3,ice);rect(456,554,33,22,3,orange);
  ink('M325 458H462Q492 458 498 475','#fff0ad',5);
 });
 path('M-311 655L-246 489Q-233 451 -188 451H188Q233 451 246 489L311 655Z',tint(451,193,orange),'#93340c',6);
 path('M-220 578L-183 474H183L220 578Z',tint(479,120,['#ff9b0a','#ffde79']));
 for(let y=481;y<536;y+=11)rect(-92,y,184,6,3,'#763b1a');
 rect(-314,578,628,306,39,orange,'#963e14',6);
 rect(-290,600,580,247,32,iron,navy,4);
 rect(-191,622,382,205,20,'#0b1420');
 for(let y=635;y<824;y+=18)rect(-178,y,356,11,5,['#698096','#1e3348','#0c192b']);
 mirror(()=>{
  for(const y of [664,767]){
   disk(238,y,49,49,chrome,navy,4);disk(238,y,39,39,ice,navy,5);
   glow(238,y-7,41,38,'#ffffe4');
  }
 });
 rect(-345,855,690,85,16,iron,navy,5);
 rect(-313,866,626,5,2,'#b1c2d2');
 for(const x of [-297,-223,223,297])disk(x,901,10,10,chrome,navy,2);
 rect(-113,872,226,48,8,grad(-113,226,iron),navy,4);
 rect(-65,883,130,21,6,navy,'#64798b',3);
 rect(-290,942,580,22,6,navy);
 for(let x=-272;x<280;x+=17)ink('M'+x+' 946l-7 12','#3d5066',5);
 shade(0,989,337,20,.43);
}
function desk(b,orangeTop=false){
 const {rect,ink,path,grad,tint,mirror,shade}=b;
 mirror(()=>{
  shade(396,995,120,19);
  rect(374,613,48,386,5,grad(374,48,iron),navy,3);
  rect(371,966,54,30,5,iron,navy);
  ink('M398 845L207 666',navy,22);ink('M398 840L207 661','#798ba3',6);
 });
 path('M-495 642L-400 464H400L495 642Z',tint(464,179,orangeTop?iron:wood),'#3c302c',4);
 if(!orangeTop)for(let y=489;y<642;y+=34){
  const w=400+(y-464)*.53;ink('M-'+w+' '+y+'H'+w,'#794326',3);
  ink('M-'+w+' '+(y+3)+'H'+w,'#ebac69',2);
 }
 rect(-498,640,996,36,6,orangeTop?orange:wood,'#64351d',4);
 for(const x of [-412,-385,385,412])diskBolt(b,x,657);
}
function diskBolt({disk},x,y){disk(x,y,6,6,chrome,navy,2)}
function plan(b,back){
 if(back)return;
 const {rect,ink,path,disk,grad,tint,at,shade}=b;
 desk(b);
 shade(37,565,441,111);
 path('M-225 481L318 487L405 627L-248 611Z',tint(484,137,['#03497b','#0c77b1','#205081']),ice[0],6);
 at(70,548,.017,()=>{
  for(let x=-260;x<=260;x+=32)ink('M'+x+' -55l'+x*.13+' 112','#b5ddfd66',1);
  for(let y=-52;y<61;y+=12)ink('M-277 '+y+'h550','#b5ddfd66',1);
  ink('M-246 23v-49h142v26h95v-29h103v69h-340zM-193 23v-49M-104 23v-23M-9 0v36M64 -25v34h29M-214 -44h159M-214 -50v13M-55 -50v13',light,4);
  ink('M116 29h126v16h-126zM164 29v16M193 29v16M200 -37l30 28h-61zM201 -32V16',light,2);
 });
 at(-191,477,.25,()=>{
  rect(-38,-6,51,160,20,grad(-38,51,ice));
  disk(-12,140,26,12,ice,'#667281',2);disk(-12,141,16,7,iron);
 });
 shade(241,588,156,18);
 at(101,593,-.14,()=>{
  path('M0 0L29 -8H275V8H29Z',tint(-8,16,orange),'#763614',1);
  path('M0 0L30 -8V8Z','#ffe8bb');path('M0 0L11 -3V3Z',navy);
  rect(253,-8,17,16,2,chrome);
 });
 shade(-342,538,127,23);
 disk(-337,508,97,30,orange,'#663919',3);
 path('M-422 507C-423 388 -257 384 -255 506Q-320 535 -422 507Z',tint(421,100,orange),'#873c0c',4);
 ink('M-361 510Q-372 418 -321 417M-389 476Q-379 436 -366 434','#ffe39b',6);
 ink('M-346 513Q-352 431 -319 419','#bb4e10',7);
 disk(-323,512,109,13,orange,'#9b480d',3);
}
function radio(b,back){
 const {rect,ink,path,grad,tint,disk,at,glow,shade,print}=b;
 if(back){
  // The aerial is behind the character, the transmitter on the table.
  at(-340,481,0,()=>{
   path('M-65 0L-8 -495H8L65 0Z','#506e8626','#4c6076',9);
   for(let i=0;i<8;i++){
    const y=-494+i*60,w=7+6.6*i;
    ink('M-'+w+' '+y+'l'+(w*2+7)+' 60M'+w+' '+y+'l-'+(w*2+7)+' 60','#44546a',4);
    ink('M-'+w+' '+y+'h'+w*2,light,4);
   }
   for(const y of [-452,-416,-374]){
    ink('M-68 '+y+'h136','#333f52',9);
    ink('M-63 '+(y-3)+'h126','#a9ccdb',3);
   }
   rect(-6,-520,12,39,4,iron);
   disk(0,-520,8,8,'#ffb498','#e93015',2);
   glow(0,-520,34,32,'#ff4620');
  });
  return;
 }
 desk(b,true);
 b.c.translate(0,141);
 b.c.scale(.94,.78);
 shade(-102,561,334,62);
 // Field transceiver with frequency dial and articulated microphone.
 rect(-364,345,545,206,27,iron,navy,5);
 rect(-396,380,608,196,23,iron,navy,5);
 rect(-381,395,577,163,15,['#304963','#192a3e','#27384b'],navy,3);
 rect(-316,423,341,76,12,'#07101b','#6692ac',4);
 rect(-305,434,318,54,6,['#e2ffd7','#b2e2a2','#73b387']);
 print('145.500',-216,475,147,35,'#193625');
 for(let i=0;i<13;i++)rect(-125+i*10,479-i*2.7,7,5+i*2.7,1,i>9?'#7b4928':'#284832');
 for(let i=0;i<8;i++)rect(-316+43*i,514,37,23,4,i===7?orange:chrome,navy,2);
 for(let i=0;i<3;i++){disk(-349,433+i*39,16,16,chrome,navy,3);disk(-349,433+i*39,9,10,iron)}
 disk(111,476,70,70,chrome,navy,3);
 disk(111,476,62,62,iron,navy,3);disk(111,476,46,46,grad(65,92,iron),navy,3);
 ink('M111 475l-17 -38','#edfafc',6);
 for(let i=0;i<18;i++)at(111,476,-2.36+i*.27,()=>ink('M0 -51v-7','#e4faff',2));
 for(const y of [407,546])for(const x of [-369,184])diskBolt(b,x,y);
 shade(285,584,144,31);
 ink('M-348 548C-389 640 121 675 290 577',navy,12);
 ink('M-348 545C-389 637 121 672 290 574','#617079',3);
 disk(312,580,105,24,iron,navy,4);
 ink('M312 570V329',navy,21);ink('M308 569V327','#adc6d6',4);
 ink('M236 237V320Q236 368 262 368H369Q384 368 384 321V241',navy,20);
 ink('M231 237V321Q231 370 262 370H367','#8195a3',4);
 rect(251,143,120,204,53,grad(250,123,chrome),navy,5);
 for(let y=169;y<=260;y+=15){
  const r=y===169?33:47;
  rect(311-r,y,r*2,8,4,iron);
 }
 disk(311,305,16,16,iron,navy,2);disk(311,305,8,8,'#ff7432');glow(311,305,15,15,'#ff8242');
}
function fire(b,back){
 const {rect,path,grad,tint,disk,at,glow,shade,ink}=b;
 if(back){glow(75,777,529,484,'#ff9b27');return}
 shade(38,957,518,74);
 glow(20,870,412,208,'#ff8722');
 for(let i=0;i<22;i++){
  const k=i*Math.PI/11;
  at(347*Math.cos(k),938+46*Math.sin(k),.1*Math.sin(i),()=>{
   disk(0,0,41+(i%3)*10,20+(i%2)*9,['#95a8b7','#5c6e7c','#2e3948','#212734']);
   ink('M-30 -9Q0 -25 28 -12','#d7ecf6',4);
  });
 }
 // Birch logs with growth rings, glowing embers below the flames.
 for(const [x,y,a,l] of [[-247,898,.23,470],[-209,953,-.17,472],[-128,939,-.72,305],[181,938,-2.44,322]]){
  at(x,y,a,()=>{
   rect(0,-32,l,64,16,['#ffb452','#70422f','#351f1c','#130f19']);
   for(let i=20;i<l-20;i+=17)ink('M'+i+' -22l-5 20','#d68b50',4);
   disk(0,0,27,32,wood,'#442526',5);disk(0,0,17,20,null,'#8e4a28',4);disk(0,0,8,10,null,'#8e4a28',3);
  });
 }
 const flame='M0 0C-119 0 -115 -65 -124 -132Q-73 -81 -59 -105C-73 -181 -33 -210 -12 -267C23 -222 21 -163 37 -153Q64 -184 61 -211C149 -130 140 0 0 0Z';
 at(0,906,-.06,()=>{
  glow(0,-123,374,284,'#ff7623');
  path(flame,tint(-268,269,['#ff6921c0','#ff5e02','#ff9e0b','#e83d02']));
  at(-8,-5,.06,()=>{
   b.c.scale(.74,.67);path(flame,tint(-250,245,['#ffba14','#fff540','#fffcdc']));
   b.c.scale(.58,.68);path(flame,'#fffbea');
  });
  for(let i=0;i<29;i++){
   const x=180*Math.sin(13*i)+i*.55,y=-36-i*11;
   disk(x,y,1+i%3,2+i%5,'#fff0ab','#ffb22d',1);glow(x,y,7,10,'#ffc844');
  }
 });
}
function polar(b,back){
 const {rect,path,grad,tint,disk,at,shade,ink,print}=b;
 if(back){
  for(const [x,y,s] of [[360,970,.72],[445,960,.51],[257,955,.37],[-459,970,.36],[-284,977,.44]]){
   at(x,y,0,()=>{
    b.c.scale(s,s);shade(0,0,147,32);
    rect(-20,-127,40,125,5,grad(-20,40,wood));
    for(let i=0;i<7;i++){
     const w=148-14*i,t=-24-82*i;
     path('M-'+w+' '+t+'q'+(w*.8)+' -100 '+w+' -174q'+(w*.15)+' 77 '+w+' 174Q0 '+(t+50)+' -'+w+' '+t+'Z',tint(t-141,151,['#6d9bb8','#194463','#133253']));
     ink('M-'+w+' '+t+'q'+(w*.7)+' -62 '+w+' -151q'+(w*.33)+' 88 '+w+' 151','#cadce9',16);
     ink('M-'+w+' '+t+'q'+(w*.7)+' -62 '+w+' -151','#f5fbff',18);
    }
   });
  }
  return;
 }
 at(-357,998,-.03,()=>{
  shade(0,0,143,31);
  rect(-22,-802,44,802,7,grad(-22,44,chrome),navy,3);
  for(let y=-780;y<-12;y+=126)rect(-22,y,44,58,4,grad(-22,44,['#841618','#ff6445','#c91b0a','#631924']));
  disk(0,-816,32,27,ice,navy,3);
  rect(-180,-712,360,122,17,['#2d7bc2','#155597','#123967'],navy,6);
  rect(-171,-704,342,105,11,null,light,3);
  print('ПОЛЯРНЫЙ',0,-649,296,49,light);print('КРУГ',0,-610,227,35,light);
  path('M-170 -713Q-116 -746 -50 -725Q-18 -743 30 -725Q94 -736 176 -710L178 -698Q125 -707 60 -698Q-28 -685 -126 -704L-170 -697Z',tint(-741,46,ice));
  function arrow(y,angle,dir,text){
   at(0,y,angle,()=>{
    b.c.save();b.c.scale(dir,1);
    path('M-154 -41H112L168 0L112 41H-154Z',tint(-42,84,wood),'#6b361b',4);
    ink('M-157 -36L112 -36L160 -2','#f8e9d8',5);
    b.c.restore();
    print(text,-dir*18,16,213,43,'#422a25');
    diskBolt(b,-132*dir,0);
   });
  }
  arrow(-490,-.05,-1,'СЕВЕР');
  arrow(-373,.056,1,'ЯМАЛ');
  disk(0,-10,82,17,ice);
 });
}

function night(b,back,pose){
 const {c,rect,path,glow,tint,disk}=b;
 if(back)rect(-5000,-5000,10000,10000,0,tint(-200,1400,['#04224bee','#112d5bb0','#123363d8']));
 tractor(b,back,pose);
 if(back)return;
 rect(-5000,-5000,10000,10000,0,'#1025504a');
 for(const side of [-1,1]){
  for(const x of [236,304]){
   rect(side*x-24,-27,48,25,7,'#fff7dd');
   glow(side*x,-17,125,94,'#fff2c0');
  }
  c.save();c.scale(side,1);
  for(let i=0;i<8;i++){
   path('M201 674L'+(147-i*22)+' 1321H'+(788+i*80)+'L272 648Z',tint(651,615,['#fff7bd10','#ffffff00']));
  }
  for(const y of [664,767]){
   disk(238,y,34,34,'#fffade');glow(238,y,150,144,'#ffecac');
  }
  c.restore();
 }
 glow(168,-71,175,108,'#ff911c');
 // Fixed locations keep snow in the same place in screenshots and exports.
 for(let i=0;i<550;i++){
  const x=1721*Math.sin(i*233.43),y=-411+(i*113)%1823;
  if(Math.abs(x)<282&&y>-50&&y<445)continue;
  c.save();c.translate(x,y);c.rotate(.57);
  disk(0,0,i%3+1,i%10+4,['#ffffff93','#ffffff60','#ffffff26'][i%3]);c.restore();
 }
}
function station(b,back){
 const {c,rect,ink,grad,disk,at,shade,mirror,glow}=b;
 if(back){
  at(-374,982,.032,()=>{
   shade(0,0,66,14);
   rect(-17,-835,34,837,3,grad(-17,34,ice),navy,3);
   for(let i=0;i<10;i++){
    rect(-17,-830+i*80,34,40,1,grad(-17,34,['#a81411','#ff4c3a','#b21920']));
    for(let j=0;j<4;j++)rect(-17,-790+i*80+j*10,j%2?7:15,4,0,navy);
   }
   rect(-50,-708,100,100,4,orange,navy,4);
   disk(0,-658,39,39,chrome,navy,3);disk(0,-658,31,31,['#04264e','#14b6d2','#005a89']);
   disk(-11,-674,10,7,light);
  });
  return;
 }
 at(333,0,0,()=>{
  shade(0,973,270,45);
  rect(-19,477,38,454,7,grad(-19,38,chrome),navy,4);
  mirror(()=>{
   at(45,456,-.309,()=>{
    rect(-13,70,26,481,4,grad(-13,26,chrome),navy,3);
    rect(-21,0,42,299,9,grad(-21,42,['#efa629','#ffe558','#ffaf16','#993c0a']),navy,4);
    rect(-24,262,48,46,3,iron,navy,3);
    rect(-21,494,42,41,7,iron,navy,3);
    diskBolt(b,0,279);
   });
  });
  rect(-95,420,190,67,13,iron,navy,4);
  rect(-113,452,226,28,8,orange,navy,4);
  rect(-78,395,156,40,6,grad(-78,156,chrome),navy,4);
  rect(-117,217,234,189,29,grad(-117,234,['#e9810e','#ffeb5a','#ffc02a','#e48613']),navy,5);
  rect(-90,236,180,102,18,iron,navy,4);
  rect(-82,348,164,45,7,iron,navy,3);
  rect(-72,355,98,30,4,['#dfffd8','#7fb68e']);
  for(let i=0;i<3;i++)rect(36+i*14,357,9,22,2,i===2?orange:chrome);
  for(const x of [-103,103])rect(x-25,254,51,68,6,iron,navy,3);
  disk(0,263,78,78,chrome,navy,5);
  disk(0,263,64,64,iron,navy,5);
  disk(0,263,49,49,['#091d39','#0a5680','#41d0e6'],navy,4);
  disk(0,263,29,29,['#121433','#103651','#1a3055']);
  disk(-18,238,14,9,'#defaff');glow(-18,238,24,24,'#c7fdff');
 });
}
const artwork={tractor,plan,radio,fire,polar,night,station};
export function renderPlot(ctx,id,layer,{x,y,w,h,pose}){
 if(!Object.hasOwn(artwork,id)||!(w>0&&h>0))return;
 ctx.save();
 try{
  ctx.translate(x,y-h);
  // Avoid collapsing the cab over the face on narrow portrait screens.
  ctx.scale(Math.max(.89*h/1000,Math.min(w/1120,h/1000)),h/1000);
  ctx.lineJoin='round';ctx.lineCap='round';
  artwork[id](brushes(ctx),layer==='back',pose);
 }finally{ctx.restore()}
}

// Preview the same drawings with a stock worker. Reuse the two images across
// catalogue updates and retain the background in case a request fails.
const images=new Map();
function source(id){
 if(!images.has(id)){
  const img=new Image();
  img.src=new URL('art/'+id+'.webp',import.meta.url);
  images.set(id,img.decode().then(()=>img,()=>{images.delete(id);return null}));
 }
 return images.get(id);
}
export function plotTile(id,scale=1){
 const tile=document.createElement('canvas');
 tile.className='plotArt';tile.setAttribute('aria-hidden','true');
 const c=tile.getContext('2d');
 let bg,worker;
 function paint(width){
  tile.width=width*scale;tile.height=292*scale;
  c.scale(scale,scale);c.imageSmoothingQuality='high';
  const h=Math.min(249,width*.85),area={x:width/2,y:146+h*.53,w:width*.97,h};
  c.fillStyle='#cee4f7';c.fillRect(0,0,width,292);
  if(bg){
   const k=Math.max(width/bg.width,292/bg.height),bw=k*bg.width,bh=k*bg.height;
   c.drawImage(bg,(width-bw)/2,(292-bh)*.55,bw,bh);
  }
  renderPlot(c,id,'back',area);
  if(worker){
   const w=area.h*worker.width/worker.height;
   c.drawImage(worker,area.x-w/2,area.y-area.h,w,area.h);
  }
  renderPlot(c,id,'front',area);
 }
 paint(360);
 // Fit the landscape to the slot rather than cropping the helmet on wide displays.
 if(typeof ResizeObserver!=='undefined'){
  const observer=new ResizeObserver(([{contentRect:r}])=>{
   if(!r.height||!r.width||tile.closest('.plotSamples'))return;
   const width=Math.max(95,Math.min(1260,Math.round(r.width*292/r.height)));
   if(tile.width!==width*scale)paint(width);
  });
  observer.observe(tile);
 }
 Promise.all([source(id==='fire'?'camp':'north'),source('hips')]).then(images=>{
  [bg,worker]=images;paint(tile.width/scale);
 });
 return tile;
}
