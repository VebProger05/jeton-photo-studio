import {places,heads,poses} from './data.mjs?v=studio6';
import {companies,byPose,stories} from './catalog.mjs?v=studio6';
import {patch} from './art.mjs?v=studio6';
import {icon} from './icons.mjs?v=studio6';

export const sectionNames={company:'Организация',background:'Фон',face:'Лицо',pose:'Поза',card:'Открытка',hello:'Ролик',newyear:'Фильм',song:'Песня на свои стихи'};
export const sectionLetter=type=>type==='audio'?'E':'ABCDEFGH'[Object.keys(sectionNames).indexOf(type)]||'';
export const codeFor=(type,offset)=>sectionLetter(type)+(offset+1);
export const orgName=h=>companies[h.company]?.[0]||h.customCompany||'';
export const orgKey=h=>h.company|| (h.customCompany?'own':'');
export const orgChoices=h=>[...Object.entries(companies).map(([id,[name]])=>({id,name})),{id:'',name:'Без компании'},...(h.customCompany?[{id:'own',name:h.customCompany}]:[])];
export const poseList=[byPose.hug,...stories.filter(s=>s.id!=='hug'),...Object.entries(poses).filter(([id])=>!byPose[id]).map(([id,label])=>({id,label,i:id}))];
export const themes=['Наша команда','Вахтовый посёлок','За общим столом','Полярное сияние'];

export function entriesFor(h){
 const org=orgChoices(h).map(({id,name})=>({id,name,i:id,selected:orgKey(h)===id}));
 const bg=Object.entries(places).map(([id,name],i)=>({i,id,name,selected:!h.background&&h.place===id}));
 const face=heads.slice(0,5).map((name,i)=>({i,id:'person'+i,name:i===0&&byPose[h.pose]?'Лицо из сюжета':name,selected:!h.photo&&h.face===i&&!h.cutout}));
 const pose=poseList.map(({id,i,label:name})=>({id,i,name,selected:!h.cutout&&h.pose===id}));
 const extra=(name,url)=>({id:'own',i:'own',url,name,selected:true});
 if(h.background)bg.push(extra('Свой фон',h.background));
 if(h.photo)face.push({...extra('Своё фото',patch(h.photo).toDataURL()),selected:!h.cutout});
 else if(h.face>=5)face.push(extra('Лицо из проекта','art/person'+h.face+'.webp'));
 if(h.cutout)pose.push(extra('Своя поза',h.cutout));
 const card=themes.map((name,i)=>({name,i,id:'newyear'+(i+1)}));
 card.push({name:'Открытка со звуком',id:'newyear4',i:'audio',time:6});
 const groups={company:org,background:bg,face,pose,card,
   hello:[{i:0,id:'camp',name:'Привет с вахты',time:4}],
   newyear:[{i:0,id:'newyear1',name:'С Новым годом!',time:9}],
   song:[{i:0,id:'camp',name:'Одна дорога'}]};
 return Object.entries(sectionNames).map(([key,title])=>[key,title,groups[key].map((o,i)=>({...o,code:codeFor(key,i)}))]);
}
export function companyTile(id){
 const box=document.createElement('div');
 box.className='companyArt';
 box.setAttribute('aria-hidden','true');
 box.style.setProperty('--coat',companies[id]?.[3]||'#b9cadb');
 box.innerHTML=icon(id?'building':'user');
 return box;
}
