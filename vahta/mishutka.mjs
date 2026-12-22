// Three separate strokes of the helmet emblem. Coordinates are centred on
// the supplied artwork, +Y down. Use the same contours for print and screen.
function arc(x,y,r,start,end) {
  const segments=Math.ceil(Math.abs(end-start)/9);
  return Array.from({length:segments+1},(_,i)=>{
    const a=(start+(end-start)*i/segments)*Math.PI/180;
    return [x+r*Math.cos(a),y+r*Math.sin(a)];
  });
}
const left=[[-123.5,-15],...arc(-83,80.5,40.5,-45,180)];
const crown=[
  ...arc(-82.5,-80,41,135,315),
  ...arc(0,-112,41,135,45),
  ...arc(82.5,-80,41,-135,45),
  ...arc(0,2.5,41,45,135)
];
const shapes=[crown,left,left.map(([x,y])=>[-x,y]).reverse()];
export const mEmblem=shapes.map(path=>'M'+path.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L')+'Z').join('');
export const emblemRings=width=>shapes.map(path=>path.map(([x,y])=>[x*width/247,-y*width/247]));

// Match the slope of the brim and the receding ribs in each illustration.
export function markHelmet(c,paired){
  c.save();
  if(paired)c.transform(.223,.043,-.071,.211,722,336);
  else c.transform(.235,.055,-.091,.226,382,56);
  const shape=new Path2D(mEmblem);
  c.shadowColor='#76241080';c.shadowBlur=1.5;c.shadowOffsetY=1.2;
  c.strokeStyle='#ffca89';c.lineWidth=2.6;c.stroke(shape);
  c.shadowColor='transparent';
  const ink=c.createLinearGradient(0,-121,0,121);
  ink.addColorStop(0,'#242d39');ink.addColorStop(.8,'#0e1118');
  c.fillStyle=ink;c.fill(shape);
  c.restore();
}
