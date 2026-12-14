// Production data stays on this device. A row is a unique design, qty is its run.
export const styles={
 script:'Каллиграфия',block:'Печатные буквы',petersburg:'Санкт-Петербург',flower:'Полевой цветок',
 polar:'Вахтовик',signal:'Монтажник',engineer:'Инженер',shirt:'Мастер',armor:'Терракота',suit:'Костюм',robe:'Халат'
};
export const looks={
 polar:['polar','none','helmet'],signal:['signal','hammer','helmet'],engineer:['polar','tablet','helmet'],
 shirt:['shirt','hammer','helmet'],armor:['armor','none','knot'],suit:['suit','none','crop'],robe:['robe','none','long']
};
export const norm=s=>String(s||'').trim().normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');
const key=s=>norm(s).replace(/\.(jpe?g|png|webp)$/iu,'').replace(/[_-]+/g,' ').replace(/ +/g,' ');
const heads=[
 ['имя','текст','надпись','фио','name','text','ф.и.о.'],
 ['файл','портрет','фото','photo','file','filename'],
 ['образ','одежда','дизайн','вариант','стиль','style','look','type','модель'],
 ['шт','шт.','количество','тираж','кол-во','qty','quantity','copies'],
 ['высота','высота мм','высота, мм','мм','height','height_mm'],['формат','форматы','format']
];
export function readTable(text){
 const raw=text.replace(/^\uFEFF/,'').trimEnd().split(/\r\n?|\n/g);
 if(raw.length>1500||text.length>250000)throw Error('Разделите список на части до 500 моделей.');
 const first=raw.find(s=>s.trim())||'';
 const delim=first.includes('\t')?'\t':first.includes(';')?';':first.includes(',')&&heads[0].includes(norm(first.split(',')[0].replaceAll('"','')))?',':';';
 function split(s){
   let c='',arr=[],quoted=false;
   for(let i=0;i<s.length;i++){
     if(s[i]==='"'){
       if(quoted&&s[i+1]==='"'){c+='"';i++}else quoted=!quoted;
     }else if(!quoted&&s[i]===delim){arr.push(c.trim());c=''}else c+=s[i];
   }
   if(quoted)throw Error('Проверьте парные кавычки в строке с именем.');
   arr.push(c.trim());return arr;
 }
 const list=raw.map((line,i)=>({line:i+1,v:split(line)})).filter(r=>r.v.some(Boolean));
 if(!list.length)return [];
 const names=list[0].v.map(norm);
 const header=names.some(s=>heads[0].includes(s))&&names.length>1;
 const order=header?heads.map(h=>names.findIndex(n=>h.includes(n))):[0,1,2,3,4,5];
 if(header){
   if(names.some((v,i)=>v&&!order.includes(i)))throw Error('Неизвестный столбец. Скачайте пример таблицы с названиями полей.');
   list.shift();
 }
 if(list.length>500)throw Error('За один запуск можно обработать до 500 строк. Разделите таблицу на части.');
 return list.map(({line,v})=>{
   const [name,file,look,qty,mm,ext]=order.map(i=>v[i]||'');
   return {line,name:name.replace(/\s+/g,' ').normalize('NFC'),file,look,qty,mm,ext,extra:v.slice(header?names.length:6).some(Boolean)};
 });
}
export function plan(text,files,config){
 const fig=config.type==='fig',rows=readTable(text),included=new Set(),byName=new Map(),byStem=new Map();
 for(const f of files)for(const [map,k] of [[byName,norm(f.name)],[byStem,key(f.name)]]){if(!map.has(k))map.set(k,[]);map.get(k).push(f)}
 let total=0;
 const jobs=rows.map(({name,file,look,qty,mm,ext,line,extra},i)=>{
   const style=look?Object.keys(styles).find(s=>[s,norm(styles[s])].includes(norm(look))):config.style;
   const opts=fig?looks[style]:null;
   const kind=ext?norm(ext).replace(/stl\s*\+\s*3mf/,'both'):config.kind;
   const n=qty?Number(qty):1,h=mm?Number(mm):config.height;
   const matches=fig?(file?(byName.get(norm(file))||(!/\.[\p{L}0-9]+$/u.test(file)&&byStem.get(key(file)))||[]):(byStem.get(key(name))||[])):[];
   const photo=matches.length===1?matches[0]:null;
   const limit=fig?20:style==='petersburg'||style==='flower'?30:22;
   let error='';
   if(fig&&!['3mf','stl','both'].includes(kind))error='Формат STL, 3MF или STL + 3MF';
   else if(extra)error='Лишние столбцы';
   else if(!name||!/[\p{L}\d]/u.test(name))error='Укажите надпись';
   else if([...name].length>limit)error='До '+limit+' знаков';
   else if(!style||!!looks[style]!==fig)error='Проверьте стиль или образ';
   else if(!Number.isInteger(n)||n<1||n>500)error='Тираж от 1 до 500';
   else if(fig&&(!Number.isInteger(h)||h<70||h>180||h%5))error='Высота 70–180 мм с шагом 5';
   else if(!fig&&(file||mm||ext))error='Фото и высота доступны для фигурок';
   else if(fig&&matches.length>1)error='Несколько фото с таким именем';
   else if(fig&&!photo&&(file||config.require))error=file?'Нет файла '+file:'Нужно фото';
   else if(photo&&photo.size>12*1024*1024)error='Фото больше 12 МБ';
   else if(photo&&!/\.(png|jpe?g|webp)$/i.test(photo.name))error='Нужны PNG, JPG или WebP';
   if(photo)included.add(photo);
   if(!error)total+=n;
   const id=String(i+1).padStart(3,'0');
   const stem=id+'_'+name.replace(/[^\p{L}\p{N}-]+/gu,'_').replace(/_+$/,'');
   const [clothes,gear,hair]=opts||[];
   return {id,stem,kind,name,line,style,qty:n,height:h,photo,clothes,gear,hair,handSide:config.side,finish:['polar','signal','shirt'].includes(clothes)?'paint':clothes==='armor'?'clay':'stone',error};
 });
 return {jobs,total,unused:files.filter(f=>!included.has(f))};
}
export function table(rows){
 const cell=x=>'"'+String(x??'').replace(/^\s*[=+@-]/,c=>"'"+c).replaceAll('"','""')+'"';
 return '\uFEFF'+rows.map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n';
}
// Translate native DXF bulge vertices, preserving the original circular arcs.
// Number sheets left-to-right, bottom-to-top. No cutting outline around the stock.
export function makeSheets(template,items,{width,height,spacing}){
 const margin=5;
 let x=margin,y=margin,rowH=0,stacks=[],sheets=[],map=[['Лист','№','Надпись','Экземпляр','X, мм','Y, мм','Ширина, мм','Высота, мм']];
 function complete(){
   if(!stacks.length)return;
   let next=template.nextHandle,owner=template.blank[0].owner,entities=[];
   for(const outside of [false,true])for(const box of stacks){
     const {x,y,geometry}=box;
     const rings=outside?geometry.profiles.slice(0,1):geometry.profiles.slice(1);
     for(const p of rings){
       const vertices=p.vertices?p.vertices.map(v=>({x:v.x,y:v.y,bulge:v.b||v.bulge||0})):p.ring.map(([x,y])=>({x,y}));
       entities.push(dxfPairText(fixedEntities([{vertices}],[1,0,0,1,x,y],outside?'BLANK':'CUT',owner,next++)));
     }
   }
   const head=catalogHeader(template.prefix,{origin:[0,0],w:width,h:height},next);
   sheets.push(dxfPairText(head)+entities.join('')+dxfPairText(template.suffix));stacks=[];x=y=margin;rowH=0;
 }
 for(const {job,geometry} of items){
   const {w,h}=geometry;
   if(w>width-2*margin+.001||h>height-2*margin+.001)throw Error('Для жетона недостаточно места на листе.');
   for(let i=1;i<=job.qty;i++){
     if(x+w>width-margin+.001){x=margin;y+=rowH+spacing;rowH=0}
     if(y+h>height-margin+.001)complete();
     stacks.push({x,y,geometry});
     map.push([sheets.length+1,job.id,job.name,i,number(x),number(y),number(w),number(h)]);
     x+=w+spacing;rowH=Math.max(rowH,h);
   }
 }
 complete();
 return {sheets,map:table(map)};
}
