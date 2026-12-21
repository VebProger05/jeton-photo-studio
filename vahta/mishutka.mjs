// One rounded monogram, in the same local coordinates on the helmet, the
// illustrated assistant and the printable cub. Origin in the centre, Y up.
export const mPath=[[-4,-3.15],[-3.86,-.96],[-3.57,1.15],[-3.24,2.38],[-2.90,2.98],[-2.5,3.15],[-2.13,3.03],[-1.69,2.45],[-1.09,1.23],[0,-1.47],[1.09,1.23],[1.69,2.45],[2.13,3.03],[2.5,3.15],[2.9,2.98],[3.24,2.38],[3.57,1.15],[3.86,-.96],[4,-3.15]];
export const mRadius=.91;
export const mStroke=mPath.map(([x,y],i)=>(i?'L':'M')+x+' '+(-y)).join('');

// Locate the same painted mark in the two original illustrations. The
// rotation follows the pitch of the brim, not the camera or the worker.
export function markHelmet(c,paired){
 c.save();
 c.translate(...(paired?[715,335]:[366,57]));
 c.rotate(paired?.216:.255);
 c.scale(7.7,7.7);
 c.lineJoin=c.lineCap='round';
 const shape=new Path2D(mStroke);
 c.shadowColor='#76331099';c.shadowBlur=2;c.shadowOffsetY=1.5;
 c.strokeStyle='#ffcb81';c.lineWidth=2*mRadius+.21;c.stroke(shape);
 c.shadowColor='transparent';
 const ink=c.createLinearGradient(0,-4,0,4);
 ink.addColorStop(0,'#1c478c');ink.addColorStop(.8,'#0c2857');
 c.strokeStyle=ink;c.lineWidth=2*mRadius;c.stroke(shape);
 c.restore();
}
