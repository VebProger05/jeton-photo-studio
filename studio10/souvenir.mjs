import {get,draw,resources,surface,png} from './art.mjs?v=studio10';
import {companies} from './catalog.mjs?v=studio7';
import {title} from './data.mjs?v=studio10';
import {dye} from './model.mjs?v=studio10';
import {prepare,render} from '../figure-view.mjs?v=studio7';
import {texture} from '../figure-files.mjs?v=studio7';
import {zipSync} from '../vendor/solid/fflate.mjs';

export async function preload(h){
 const [r,bear]=await Promise.all([resources(h),h.mascot&&h.pose!=='hug'?get('bear'):null]);
 return {...r,bear};
}
export function arrange(canvas,r,options){
 const {x,y,size}=draw(canvas,r,options);
 if(!r.bear)return;
 const ctx=canvas.getContext('2d'),w=size*r.bear.width/r.bear.height;
 ctx.save();ctx.translate(x,y);ctx.scale(w*.68,size*.06);
 const shade=ctx.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'#08193299');shade.addColorStop(1,'#192c4800');
 ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
 ctx.drawImage(r.bear,x-w/2,y-size,w,size);
}
export function postcard(canvas,r,message){
 const w=canvas.width,H=canvas.height,c=canvas.getContext('2d',{alpha:false}),s=r.cast[0];
 arrange(canvas,r,{top:H*.18,bottom:H*.20});
 c.save();
 const shade=c.createLinearGradient(0,0,0,H);
 for(const [stop,color] of [[0,'#041a38cf'],[.24,'#0f295200'],[.72,'#0d274700'],[1,'#02132afc']])shade.addColorStop(stop,color);
 c.fillStyle=shade;c.fillRect(0,0,w,H);
 c.textAlign='center';c.fillStyle='white';c.font='800 '+H*.068+'px Manrope, sans-serif';
 c.shadowColor='#10274655';c.shadowBlur=6;c.shadowOffsetY=2;
 c.fillText(message.trim()||'Привет с вахты!',w/2,H*.113,w*.9);
 c.font='800 '+H*.046+'px Manrope, sans-serif';
 c.fillText(r.cast.map(a=>a.name.trim()||'Вахтовик').join('  ·  '),w/2,H*.906,w*.88);
 c.font='600 '+H*.028+'px Manrope, sans-serif';
 c.fillText([companies[s.company]?.[0]||s.customCompany,s.group.length?'Бригада':title(s)].filter(Boolean).join('  ·  '),w/2,H*.957,w*.88);
 c.restore();
}
// Four consistent orthographic views for manual import or comparison.
export async function fourViews(full,h,signal,report){
 dye(h);
 const m=prepare(full),pixels=texture(m,'paint'),q=1152,result={};
 const scratch=surface(q),layer=scratch.getContext('2d'),frame=surface(q),ctx=frame.getContext('2d');
 const names=['front','left','back','right'];
 for(let j=0;j<4;j++){
   signal.throwIfAborted();report('Готовим ракурс '+(j+1)+' из 4…');
   await new Promise(resolve=>setTimeout(resolve,20));
   const {out}=render(m,q,q,{yaw:j*Math.PI/2,pitch:0,zoom:1,focus:false,material:'paint',pixels,fast:false});
   layer.putImageData(new ImageData(out,q,q),0,0);
   ctx.fillStyle='#fff';ctx.fillRect(0,0,q,q);ctx.drawImage(scratch,0,0);
   result[(j+1)+'-'+names[j]+'.png']=new Uint8Array(await (await png(frame)).arrayBuffer());
 }
 return new Blob([zipSync(result,{level:0})],{type:'application/zip'});
}
