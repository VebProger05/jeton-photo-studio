import {places,heads,poses} from './data.mjs?v=studio12';
import {companies,byPose,stories} from './catalog.mjs?v=studio7';
import {patch} from './art.mjs?v=studio12';
import {icon} from './icons.mjs?v=studio10';
import {plots} from './plots.mjs?v=studio9';
import {orgChoices,orgKey,orgColor} from './orgs.mjs?v=studio12';

export const sectionNames={company:'Организация',background:'Фон',face:'Лицо',pose:'Модель',plot:'Сюжет',card:'Открытка со звуком',hello:'Ролик',newyear:'Фильм',song:'Песня на свои стихи'};
const letters={company:'A',background:'B',face:'C',pose:'D',plot:'E',card:'E',audio:'E',hello:'F',newyear:'G',song:'H'};
export const sectionLetter=type=>letters[type]||'';
export const codeFor=(type,offset)=>sectionLetter(type)+(offset+1);
export const orgName=h=>companies[h.company]?.[0]||h.customCompany||'';
export {orgChoices,orgKey};
export const poseList=[byPose.hug,...stories.filter(s=>s.id!=='hug'),...Object.entries(poses).filter(([id])=>!byPose[id]).map(([id,label])=>({id,label,i:id}))];
export const themes=['Наша команда','Вахтовый посёлок','За общим столом','Полярное сияние'];

// Names carry their own mnemonics. Sorting the directory or adding a local
// entry must never renumber the codes of the original organizations.
const initials={
 rosneft:'РН',surgut:'СНГ',lukoil:'ЛК',gsp:'ГСП',gazprom:'ГП',novatek:'НТ',
 gazneft:'ГПН',transgas:'ТГ',transneft:'ТН',branch0:'ГСПС',branch1:'ГДЯ',
 branch2:'ГДА',branch3:'ГДИ',branch4:'ЛЗС',branch5:'ЛП',branch6:'РНВ',
 branch7:'РНС',branch8:'ЯСПГ',branch9:'ГПР',branch10:'ГБ',branch11:'ГГН',branch12:'ГТЮ',branch13:'ГНА',branch14:'ГТТ',branch15:'ГДН','':'БО'
};
export function orgCode(id,name=''){
 if(Object.hasOwn(initials,id))return initials[id];
 const words=name.toUpperCase().match(/[А-ЯЁA-Z0-9]+/g)||[];
 return (words.length>1?words.map(w=>w[0]).join('').slice(0,4):words[0]?.slice(0,3))||'МО';
}
const movements=['С сумкой в руке','Держит фонарь','С обедом','С журналом','Кутается от холода','С телефоном','Руки на поясе','С планшетом','С прибором','Поворачивает вентиль','С рацией','Скрестил руки','У двери автобуса','На чемодане','С кружкой','С каской в руке','Опирается на трубу','Проверяет трубу','С термосом','У нивелира','С кейсом','Указывает на план','С манометром','С лопатой','Обнимает Мишутку'];
export function entriesFor(h){
 const key=orgKey(h),used=new Set(Object.values(initials));
 const org=orgChoices(h).map(({id,name})=>{
   const base=orgCode(id,name);let code=base;
   if(!Object.hasOwn(initials,id)){
     for(let i=2;used.has(code);i++)code=base+i;
     used.add(code);
   }
   return {id,name,code,i:id,selected:key===id};
 });
 const bg=Object.entries(places).map(([id,name],i)=>({i,id,name,selected:!h.background&&h.place===id}));
 const face=heads.slice(0,5).map((name,i)=>({i,id:'person'+i,name:i===0&&byPose[h.pose]?'Лицо модели':name,selected:!h.photo&&h.face===i&&!h.cutout}));
 const pose=poseList.map(({id,i,label})=>({id,i,name:movements[i]||(id==='hello'?'Машет рукой':label),selected:!h.cutout&&h.pose===id}));
 const plot=plots.map(({id,name},i)=>({id,name,i,selected:(h.plot||'none')===id}));
 const extra=(name,url)=>({id:'own',i:'own',url,name,selected:true});
 if(h.plotImage)plot.push(extra('Свой сюжет',h.plotImage));
 if(h.background)bg.push(extra('Свой фон',h.background));
 if(h.photo)face.push({...extra('Своё фото',patch(h.photo).toDataURL()),selected:!h.cutout});
 else if(h.face>=5)face.push(extra('Лицо из проекта','art/person'+h.face+'.webp'));
 if(h.cutout)pose.push(extra('Своя модель',h.cutout));
 const card=themes.map((name,i)=>({name,i,id:'newyear'+(i+1)}));
 card.push({name:'Голосовое поздравление · образец',id:'newyear4',i:'audio',time:6});
 const groups={company:org,background:bg,face,pose,plot,card,
   hello:[{i:0,id:'camp',name:'Привет с вахты',time:4}],
   newyear:[{i:0,id:'newyear1',name:'С Новым годом!',time:9}],
   song:[{i:0,id:'camp',name:'Одна дорога'}]};
 return Object.entries(sectionNames).map(([key,title])=>[key,title,groups[key].map((o,i)=>({...o,code:o.code||codeFor(key,i)}))]);
}
export function companyTile(id){
 const box=document.createElement('div');
 box.className='companyArt';
 box.setAttribute('aria-hidden','true');
 box.style.setProperty('--coat',orgColor(id));
 box.innerHTML=icon(id?'building':'user');
 return box;
}
