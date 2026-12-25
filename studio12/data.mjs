import {plots} from './plots.mjs?v=studio9';
import {companies,stories,byPose,fromDescription} from './catalog.mjs?v=studio7';
export const places={north:'Стройка',forest:'Зимний лес',camp:'Посёлок',taiga:'Тайга',pipes:'Газопровод',diner:'Столовая',port:'Порт',rig:'Буровая',pass:'Перевал'};
export const poses={cross:'Руки скрещены',hips:'Руки на поясе',hello:'Приветствие',tablet:'Планшет',hammer:'Молоток',weld:'Сварочный щиток',cook:'Хлеб на подносе',...Object.fromEntries(stories.map(s=>[s.id,s.label]))};
export {heads} from './faces.mjs?v=studio7';
export const coats=[['Синий','#1c426d'],['Оранжевый','#ed6a21'],['Зелёный','#326059'],['Графит','#373e49'],['Красный','#a63737'],['Жёлтый','#dba20f'],['Бирюзовый','#047780']];
export const hats=[['Оранжевая','#fa741b'],['Белая','#f5f5ee'],['Жёлтая','#f4be27'],['Синяя','#2465bc'],['Красная','#c83829']];
export const jobs={
 excavator:['Машинист экскаватора','cross','north',0,0,/экскаваторщик|машинист/],
 foreman:['Мастер участка','hips','north',0,1,/мастер|прораб|начальник|бригадир/],
 engineer:['Инженер','tablet','pipes',0,1,/инженер|проектир|техник/],
 mechanic:['Слесарь','hammer','camp',3,0,/слесар|механик|ремонт/],
 driver:['Водитель','hello','camp',2,0,/водител|шоф[её]р/],
 tractor:['Тракторист','hips','taiga',2,2,/трактор/],
 survey:['Геодезист','tablet','taiga',1,1,/геодез|топограф/],
 welder:['Сварщик','weld','pipes',0,0,/свар/],
 chef:['Повар','cook','diner',0,1,/повар|кулинар|пекар/],
 operator:['Оператор газопровода','tablet','pipes',0,0,/газовик|оператор/],
 rigger:['Монтажник','hammer','north',1,2,/монтаж|строител(?!ьн)/],
 other:['Другая профессия','cross','north',0,0,/a^/]
};
export const dedications=[
 'Кто не работает — тот не ест!',
 'Держим слово. Работаем на максимуме. Стремимся вперёд.',
 'Спасибо за высокий профессионализм и добросовестное отношение к работе'
];
export const standDefaults=()=>({standName:'',standSite:'Уренгойское НГКМ',standNote:dedications[0]});
export const initial=()=>({...standDefaults(),standBottom:7,background:null,cutout:null,name:'ГАЗПРОМ',plot:'none',plotImage:null,face:0,photo:null,job:'foreman',otherJob:'',pose:'hug',company:'gazprom',customCompany:'',companyText:'ГАЗПРОМ 2027',tint:0,hat:1,mascot:false,detail:false,place:'forest',height:120,group:[],id:''});
export const outfit=p=>['cook','weld'].includes(p)?p:'winter';
export const title=h=>h.job==='other'?h.otherJob.trim()||'Вахтовик':jobs[h.job][0];
export function role(job){const [,pose,place,tint,hat]=jobs[job];return job==='other'?{job}:{job,pose,place,tint,hat}}
export const demo=[['Саныч',2,'welder'],['Анна',3,'engineer'],['Данил',1,'driver'],['Тимур',4,'mechanic']].map(([name,face,job],i)=>({...initial(),name,face,...role(job),id:'example'+i}));
export function describe(text){
 const src=text.toLowerCase().trim(),d={};
 const job=Object.keys(jobs).find(id=>jobs[id][5].test(src));if(job)Object.assign(d,role(job));
 const extra=fromDescription(src);Object.assign(d,extra);if(job&&extra.pose)d.job=job;
 const nick=text.match(/[«"“]([^"»”\n]{1,20})[»"”]/u)||text.match(/(?:по имени|зовут|прозвище|имя)\s+([а-яёa-z\-]{2,20})/iu)||text.match(/(михалыч|саныч|петрович|иваныч|сергеич)/iu);
 if(nick)d.name=nick[1][0].toUpperCase()+nick[1].slice(1);
 for(const [k,p] of Object.entries({north:/стройк|стройплоща|строительн|экскаватор/,taiga:/тайг|лесу|озер|озёр/,pipes:/труб|газопровод/,camp:/пос[её]л|лагер|сияни|ночью|ночн/,port:/ледокол|в порту|причал/,forest:/зимн[а-я]* лес|в лесу/,pass:/перевал|в горах/,rig:/буров|вышк/,diner:/столов|нов[ыо]м?й? год|праздни|(?:^|\s)ёлк/}))if(p.test(src))d.place=k;
 for(const [k,p] of Object.entries({cross:/скрест|скрещ|на груди/,hips:/пояс|в бок|боках/,hello:/машет|привет|здорова|поздрав/,tablet:/планшет|черт[её]ж/,hammer:/молот|кувалд/,weld:/щиток/,cook:/хлеб|поднос/}))if(!extra.pose&&p.test(src))d.pose=k;
 const hat=src.match(/(бел|ж[её]лт|оранжев|син|красн)[а-яё]*\s+каск[а-яё]*/);
 if(/ж[её]лт[а-я]* (курт|костюм|форм)/.test(src))d.tint=5;
 if(/бирюз/.test(src))d.tint=6;
 if(hat)d.hat=/бел/.test(hat[1])?1:/ж[её]/.test(hat[1])?2:/син/.test(hat[1])?3:/красн/.test(hat[1])?4:0;
 const s=src.replace(hat?.[0]||'','');
 for(const [i,p] of [/син[еиюя]/,/оранж|сигнал/,/зел[её]|хаки/,/серый|графит|ч[её]рн/,/красн/].entries())if(p.test(s))d.tint=i;
 if(/женщин|девушк/.test(src))d.face=3;
 else if(/усат|с усами/.test(src))d.face=2;
 else if(/без бород|молодо/.test(src))d.face=1;
 else if(/бород/.test(src))d.face=0;
 if('face' in d)d.photo=null;
 return d;
}
export const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
function validatePhoto(p){
 if(!p)return null;
 const valid=typeof p.rgba==='string'&&p.rgba.length===349528&&atob(p.rgba).length===262144&&Array.isArray(p.points)&&p.points.length===468&&p.points.every(v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<750));
 if(!valid||p.points[10][1]-p.points[152][1]<25||p.points[454][0]-p.points[234][0]<15)throw Error('Повреждены данные портрета.');
 return {points:p.points,rgba:p.rgba,dx:limit(+p.dx||0,-45,45),dy:limit(+p.dy||0,-45,45),zoom:limit(+p.zoom||100,75,135)};
}
export const companyLimit=65,noteLimit=105;
export const companyLine=text=>String(text||'').trim().normalize('NFC').replace(/\s+/gu,' ');
// Only raster data created by the editor may travel inside a project.
// Never resolve a remote URL from an imported document.
function localImage(value,type,max){
 if(value==null)return null;
 const lead='data:image/'+type+';base64,';
 if(typeof value!=='string'||value.length>max||!value.startsWith(lead))throw Error('Не удалось прочитать изображение.');
 const body=value.slice(lead.length);
 if(!body.startsWith(type==='png'?'iVBORw0KGgo':'/9j/')||/[^A-Za-z0-9+/=]/.test(body))throw Error('Повреждён файл изображения.');
 return value;
}
export function clean(h,nested=false){
 if(!h||!Object.hasOwn(poses,h.pose)||!Object.hasOwn(jobs,h.job)||!Object.hasOwn(places,h.place)||typeof h.name!=='string')throw Error('Не удалось прочитать героя.');
 const engravings={...standDefaults(),companyText:''};
 for(const k of Object.keys(engravings)){
   const value=companyLine(h[k]??engravings[k]);
   if(Array.from(value).length>(k==='standNote'?noteLimit:companyLimit))throw Error('Слишком длинная надпись на подставке.');
   engravings[k]=value;
 }
 const index=k=>Number.isInteger(k)&&k>=0&&k<=4?k:0;
 const plotImage=nested?null:localImage(h.plotImage,'jpeg',2800000);
 return {plotImage,plot:plotImage?'own':plots.some(p=>p.id===h.plot)?h.plot:'none',background:nested?null:localImage(h.background,'jpeg',2800000),cutout:localImage(h.cutout,'png',5000000),standBottom:h.standBottom===5?5:7,name:h.name.trim().slice(0,companyLimit),face:Number.isInteger(h.face)&&h.face>=0&&h.face<50?h.face:0,...engravings,photo:validatePhoto(h.photo),job:h.job,otherJob:String(h.otherJob||'').slice(0,42),pose:h.pose,company:Object.hasOwn(companies,h.company)?h.company:'',customCompany:!h.company&&typeof h.customCompany==='string'?companyLine(h.customCompany).slice(0,42):'',mascot:h.pose!=='hug'&&h.mascot===true,detail:!!h.photo&&h.detail===true,tint:Number.isInteger(h.tint)&&coats[h.tint]?h.tint:0,hat:index(h.hat),place:h.place,height:limit(Math.round(+h.height/5)*5||120,80,180),group:nested?[]:(h.group||[]).slice(0,2).map(x=>clean(x,true)),id:nested?String(h.id||'').slice(0,64):''};
}
let database;
function db(){
 database??=new Promise((ok,no)=>{const req=indexedDB.open('vahta-heroes-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('people',{keyPath:'id'});
 req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)});
 return database;
}
export async function library(method='getAll',arg){
 const conn=await db();
 return new Promise((ok,no)=>{
 const tr=conn.transaction('people',method==='getAll'?'readonly':'readwrite');
 const request=tr.objectStore('people')[method](arg);
 tr.oncomplete=()=>ok(request.result);tr.onabort=()=>no(tr.error);tr.onerror=()=>no(tr.error);
 });
}
