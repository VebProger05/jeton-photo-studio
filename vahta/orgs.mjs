import {companies,uniform} from './catalog.mjs?v=studio7';
import {coats,hats} from './data.mjs?v=studio12';

import {missingGlyph} from './stand.mjs?v=studio10';

const key='vahta-organizations-1';
const vacancySource='https://vacancies.club/?s='+encodeURIComponent('Газпром');
const branches=[
 ['gsp','ГСП-Сервис','Сервис на строящихся объектах газотранспортной инфраструктуры','',null,null,'https://gsprom.ru/company/structure/ooo-gsp-servis/'],
 ['gazprom','Газпром добыча Ямбург','Добыча газа и газового конденсата','Ямбургское НГКМ',76,68,'https://www.gazpromfakel.ru/fakel/companies/gd-jamburg/'],
 ['gazprom','Газпром добыча Астрахань','Добыча газа и газового конденсата','Астраханское ГКМ',48.2,46.8,'https://www.gazpromspartakiada.ru/companies/gd-astrakhan/'],
 ['gazprom','Газпром добыча Иркутск','Добыча газа и газового конденсата','Ковыктинское ГКМ',106,55],
 ['lukoil','ЛУКОЙЛ-Западная Сибирь','Добыча нефти и газа','Когалым',75,62,'https://zs.lukoil.ru/ru/About/GeneralInformation'],
 ['lukoil','ЛУКОЙЛ-ПЕРМЬ','Разведка и добыча нефти и газа','Пермский край',56,58,'https://perm.lukoil.ru/ru/About/GeneralInformation'],
 ['rosneft','РН-Ванкор','Разработка месторождений на севере Красноярского края','Ванкорское месторождение',83,68,'https://nhpa.ru/customers/ooo-rn-vankor/'],
 ['rosneft','РН-Сахалинморнефтегаз','Добыча нефти на Сахалине','Север Сахалина',143,53,'https://www.rosneft.ru/press/news/item/191921/'],
 ['novatek','Ямал СПГ','Производство сжиженного природного газа','Южно-Тамбейское месторождение',72,71,'https://www.novatek.ru/ru/about/lng-projects/yamal-lng/'],
 ['gazprom','Газпром переработка','Переработка газа и газового конденсата','',null,null,vacancySource],
 ['gazprom','Газпром бурение','Бурение скважин','',null,null,vacancySource],
 ['gazprom','Газпром газнадзор','Надзор за эксплуатацией газовых объектов','',null,null,vacancySource],
 ['gazprom','Газпром трансгаз Югорск','УЭЗиС','УЭЗиС',null,null,vacancySource],
 ['gazprom','Газпромнефть-Ангара','','',null,null,vacancySource],
 ['gazprom','Газпром трансгаз Томск','Алданское ЛПУМГ','Алданское ЛПУМГ',null,null,vacancySource],
 ['gazprom','Газпром добыча Надым','УСКиС','УСКиС',null,null,vacancySource]
];
const groups=['gazprom','lukoil','gsp','rosneft','novatek','surgut','transgas','transneft'];
const fixed=Object.entries(companies).map(([id,[name]])=>({id,name,group:id==='gazneft'?'gazprom':id}));
branches.forEach(([group,name,note,site,lng,lat,source],i)=>fixed.push({group,name,note,site,lng,lat,source,id:'branch'+i}));
const empty={id:'',name:'Без компании',group:''};
const names=k=>companies[k]?.[0]||'Другие';
const normalize=s=>s.trim().toLowerCase().replaceAll('ё','е');
const limit=500;
// A user may have entered a company before it joined the shared catalogue.
// Keep that row editable and prefer its existing metadata until it is removed.
function visiblePresets(rows){
 const own=new Set(rows.map(o=>normalize(o.name)));
 return fixed.filter(o=>o.source!==vacancySource||!own.has(normalize(o.name)));
}
function validated(rows,previous=local) {
 if(!Array.isArray(rows)||rows.length>limit)throw Error();
 const used=new Set(visiblePresets(previous).map(o=>normalize(o.name)).concat('без компании'));
 return rows.map(o=>{
   const {group='',lng=null,lat=null,tone=''}=o;
   if(typeof tone!=='string'||(tone&&!/^#[a-f0-9]{6}$/i.test(tone)))throw Error();
   const name=o.name.trim().replace(/\s+/gu,' '),note=(o.note??'').trim(),site=(o.site??'').trim().replace(/\s+/gu,' ');
   if(!name||name.length>42||note.length>550||site.length>65||missingGlyph(name)||missingGlyph(site)||used.has(normalize(name))||(!groups.includes(group)&&group!==''))throw Error();
   if(lng!==null||lat!==null){
     if(!site||![lng,lat].every(Number.isFinite)||lat<41||lat>82||!((lng>=19&&lng<=180)||(lng>=-180&&lng<=-168)))throw Error();
     const [x,y]=project(lng,lat);if(x<0||x>1000||y<0||y>578)throw Error();
   }
   used.add(normalize(name));return {name,group,note,site,lng,lat,tone};
 });
}
let local=[];
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');local=validated(saved,saved)}catch{}
const ownRecords=()=>local.map((o,i)=>({...o,id:'user'+i,local:i}));
function records(hero){
 const all=[...visiblePresets(local),...ownRecords(),empty];
 if(hero.customCompany&&!all.some(o=>o.name===hero.customCompany))all.push({id:'own',group:'',name:hero.customCompany});
 return all.sort((a,b)=>a.name.localeCompare(b.name,'ru',{sensitivity:'base'}));
}
export const orgChoices=hero=>records(hero);
export const orgKey=hero=>hero.company||(hero.customCompany?records(hero).find(o=>o.name===hero.customCompany)?.id:'');
// Read the same draft values in the catalog, directory and map. Never mutate
// the current hero or an organization when browsing the reference entries.
export function fieldsForOrg(hero,id,withSite=false){
 const o=records(hero).find(row=>row.id===id);
 if(!o)return null;
 const preset=Object.hasOwn(companies,id);
 const fields=uniform(preset?id:o.group);
 fields.company=preset?id:'';
 fields.customCompany=preset||!id?'':o.name;
 // Follow the organization while the hero still has its factory label.
 // Keep personal names and an explicitly edited top ring on a switch.
 const previous=companies[hero.company]?.[0]||hero.customCompany||'Вахтовик';
 const brand=id?o.name:'Вахтовик';
 if(id!==orgKey(hero)||previous!==brand){
   const before=normalize(previous),after=id?brand.toLocaleUpperCase('ru'):brand;
   const automatic=!hero.name?.trim()||normalize(hero.name)===before;
   if(automatic)fields.name=after;
   if(hero.standName&&normalize(hero.standName)===before)fields.standName='';
   const year=hero.companyText?.match(/ (?:19|20)\d\d$/)?.[0]||'';
   fields.companyText=year&&id?((preset?after:brand)+year).slice(0,65):fields.customCompany;
 }
 if(!o.group){fields.hat=hero.hat;fields.tint=hero.tint}
 if(withSite&&o.site)fields.standSite=o.site;
 return fields;
}
const color=o=>o?.tone||companies[o?.group]?.[3]||'#8295b3';
export const orgColor=id=>color(fixed.find(o=>o.id===id)||ownRecords().find(o=>o.id===id));
const el=(tag,cls,label)=>{const e=document.createElement(tag);e.className=cls;if(label)e.textContent=label;return e};
const btn=(label,fn,cls='btn')=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b};
const enter='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M20 5v8a2 2 0 0 1-2 2H4m5-5-5 5 5 5"/></svg>';
// Natural Earth public-domain 1:110m outline, conic projection shared by user points.
const outline='M827,60 824,53 833,56 831,61 827,60zM149,396 141,400 133,395 117,399 115,414 108,420 105,439 105,439 98,439 94,440 92,436 92,426 90,424 88,417 90,412 85,403 80,401 80,398 76,384 68,373 65,365 63,365 63,349 60,338 62,327 67,331 80,329 81,322 94,329 96,327 89,322 94,319 99,320 106,325 110,323 114,317 121,315 124,313 120,301 116,297 118,289 112,286 110,275 112,273 115,268 111,262 114,259 118,259 121,251 115,245 114,243 110,243 109,240 109,240 115,234 118,230 119,231 123,236 127,237 128,233 127,227 129,226 130,222 134,214 138,213 143,209 142,202 138,199 140,197 139,189 145,183 150,179 151,175 156,175 165,167 174,167 176,165 176,165 186,167 187,158 187,158 208,160 218,160 225,158 227,146 236,144 241,134 253,131 262,118 273,116 276,105 284,101 287,103 296,107 296,107 302,108 300,119 305,131 305,154 303,161 297,167 288,167 280,163 274,139 270,137 267,150 263,154 252,162 253,170 254,176 259,172 261,166 267,166 269,181 275,182 280,173 297,173 300,177 300,184 309,180 311,171 318,167 322,159 328,171 325,179 320,176 315,181 314,187 322,190 328,185 340,187 360,188 362,191 354,194 358,199 363,197 371,202 379,201 380,211 389,206 389,197 393,195 402,205 406,212 414,233 420,228 419,220 420,217 415,214 419,209 422,198 424,195 436,187 443,178 447,177 455,184 453,191 445,199 446,204 444,213 436,229 438,239 433,246 417,260 422,264 425,260 432,259 435,253 441,249 441,241 446,234 442,231 444,224 452,213 450,201 460,195 463,186 465,186 464,194 458,205 462,209 463,200 471,197 479,199 485,208 484,196 487,183 494,182 503,185 511,185 510,177 515,169 519,170 527,164 536,164 537,160 546,160 548,163 556,156 562,156 563,151 566,145 573,139 578,143 574,147 581,148 583,154 585,151 595,150 603,155 606,159 607,166 604,171 596,179 594,184 598,185 604,187 607,184 611,192 612,188 617,185 629,184 632,190 648,187 645,178 653,177 658,175 667,179 672,186 672,192 681,199 689,201 687,187 695,189 700,183 709,183 709,178 716,176 707,167 709,159 742,145 750,149 765,149 775,135 783,130 789,131 796,138 802,137 804,130 809,124 816,119 820,111 834,111 834,104 825,102 821,97 831,87 835,79 847,70 855,67 902,89 902,89 904,98 900,104 909,103 920,105 924,104 930,105 932,108 925,117 926,136 924,141 927,154 929,166 933,171 921,173 920,193 914,192 915,200 908,206 914,213 919,227 923,230 930,226 944,239 941,244 947,253 953,255 950,269 960,281 955,291 963,302 964,319 955,314 939,303 916,286 905,270 904,261 900,256 905,247 900,227 897,210 896,195 884,180 881,186 887,195 888,216 872,209 865,224 870,250 879,252 871,265 865,273 859,265 850,270 848,280 831,290 816,306 812,339 804,379 815,375 822,381 830,379 831,371 838,368 855,374 861,383 863,398 871,411 879,431 878,454 881,463 878,483 875,502 873,511 865,524 860,527 852,524 845,538 845,543 845,543 845,543 845,543 843,541 843,541 840,535 844,533 839,518 832,509 837,501 848,499 847,485 843,470 844,465 843,452 832,462 828,470 816,476 808,466 795,461 780,463 772,452 767,446 762,442 753,431 745,429 733,429 724,432 715,438 711,446 716,447 718,454 715,460 712,475 714,481 705,492 694,489 685,492 680,489 675,489 665,500 655,504 648,508 637,508 629,509 624,503 615,497 607,496 597,499 589,502 578,497 576,487 566,484 559,482 551,477 542,490 545,498 537,507 525,503 517,502 512,495 504,494 498,490 485,494 468,503 459,504 455,505 453,496 442,496 440,489 435,486 433,477 429,474 417,475 408,464 402,470 396,433 390,420 394,417 372,423 365,421 368,414 361,407 353,407 356,393 346,385 338,387 319,384 314,385 288,375 283,377 283,388 275,387 274,391 265,392 271,406 266,411 257,404 252,406 248,395 237,388 227,388 223,378 214,360 205,353 183,353 176,359 175,348 160,354 160,358 150,362 149,373 154,377 152,387 147,392 149,396zM545,95 550,93 554,99 560,112 559,124 553,126 546,121 542,116 541,106 538,103 545,95zM567,119 575,126 574,131 558,137 563,119 565,118 567,119zM681,126 688,122 702,121 706,130 695,137 691,143 681,139 678,130 681,126zM712,116 721,113 721,120 716,123 708,123 706,119 712,116zM703,155 703,149 706,145 714,146 716,149 711,152 704,155 703,155zM437,51 443,53 445,55 443,58 446,57 450,57 451,61 449,62 445,61 443,61 441,62 437,62 437,58 441,56 437,51zM99,167 93,155 90,146 96,145 104,152 106,160 105,164 102,165 99,167zM399,137 412,133 415,127 425,126 439,125 450,128 457,126 463,127 463,133 459,136 446,136 434,137 418,141 406,149 394,155 388,165 388,178 385,178 375,168 378,163 374,155 378,149 383,150 387,144 400,140 399,137zM860,361 869,370 877,380 887,389 907,404 895,407 901,426 916,432 921,440 911,437 912,449 904,440 898,429 889,418 885,409 876,394 865,386 855,370 858,362 852,358 853,355 860,361zM886,54 893,57 897,55 888,53 894,41 909,35 913,42 912,50 924,55 926,58 923,62 918,65 911,70 906,69 902,73 901,79 896,80 892,77 892,84 898,84 902,89 855,67 869,61 886,54zM834,51 833,56 824,53 824,52 826,49 832,45 833,46 834,51zM52,298 56,298 57,305 58,307 57,310 57,311 57,312 57,317 63,324 58,326 50,319 37,314 36,308 42,306 40,296 43,296 51,300 52,298z';
function project(lng,lat){
 const a=((lng+360)%360-100)*Math.PI/180*.81,r=(90-lat)*10+38,s=928/706.1453;
 return [36+(Math.sin(a)*r+398.34879)*s,35+(Math.cos(a)*r-81.432526)*s];
}
export function openMap(opts){return openOrgs(opts,true)}
export function openOrgs({hero,dialog,close,warn,choose,index},map=false){
 let group='*',query='',onlyMine=false;
 const active=orgKey(hero);
 function view(title,wide=false){
   const signal=dialog(title,'<div class="org7"></div>',wide);
   const root=document.querySelector('#inner .org7');return {root,signal};
 }
 function select(o,withSite){
   const fields=fieldsForOrg(hero,o.id,withSite);
   if(!fields)return list();
   close();choose(fields,o.id);
 }
 function detail(o,rows=records(hero)){
   const {root}=view(o.name),actions=el('div','orgActions');
   root.style.setProperty('--org',color(o));
   const bar=el('div','orgRibbon');
   bar.append(el('b','',o.group?names(o.group):'Своя организация'),el('span','',o.local!=null?'Моя запись':'Справочник'));
   root.append(bar);
   const items=rows.filter(row=>row.id),at=items.findIndex(row=>row.id===o.id);
   if(items.length>1&&at>=0){
     const browse=el('div','orgBrowse');
     const step=delta=>detail(items[(at+delta+items.length)%items.length],rows);
     browse.append(btn('← Назад',()=>step(-1),''),el('span','',(at+1)+' / '+items.length),btn('Вперёд →',()=>step(1),''));
     root.prepend(browse);
   }
   if(o.note)root.append(el('p','',o.note));
   if(o.source){
    const source=el('a','orgOrigin','Источник — '+new URL(o.source).hostname+' ↗');
    source.href=o.source;source.target='_blank';source.rel='noopener noreferrer';root.append(source);
   }
   if(o.group){
     const {tint,hat}=uniform(Object.hasOwn(companies,o.id)?o.id:o.group);
     const palette=el('div','orgPalette');
     for(const [label,piece] of [['Форма',coats[tint]],['Каска',hats[hat]]]){
       const line=el('span','',label+' · '+piece[0].toLowerCase());line.style.setProperty('--piece',piece[1]);palette.append(line);
     }
     root.append(palette);
   }
   const tick=el('input','');tick.type='checkbox';tick.checked=map;
   if(o.site){const label=el('label','orgTick');label.append(tick,'Добавить на нижнее кольцо «'+o.site+'»');root.append(label)}
   const pick=btn('Выбрать',()=>select(o,tick.checked),'btn primary');
   pick.setAttribute('aria-label','Выбрать организацию');
   pick.insertAdjacentHTML('afterbegin',enter);
   actions.append(btn('← К списку',list),btn(o.local!=null?'Изменить':'Создать копию',()=>edit(o)),pick);
   root.append(actions);
 }
 function save(rows,done){
   let checked;
   try{checked=validated(rows)}
   catch{return warn('Проверьте уникальность названий, длину текста и знаки для печати. Для точки укажите место и обе координаты в пределах карты России.')}
   try{localStorage.setItem(key,JSON.stringify(checked));local=checked}
   catch{return warn('Не удалось сохранить справочник. Проверьте доступ к хранилищу браузера.')}
   document.dispatchEvent(new Event('vahta:orgschange'));
   done();
 }
 function edit(o){
   const {root}=view(o?.local!=null?'Изменить запись':'Своя организация');
   root.innerHTML=`<form class="orgForm">
    <label>Название организации<input id="ownOrg" type="text" maxlength="42" required placeholder="Например, Северстрой"></label>
    <label>Группа<select id="orgGroup"></select></label>
    <label class="orgTint">Цвет на карте<input id="orgTint" type="color"></label>
    <label>Об организации<textarea id="orgNote" maxlength="550" rows="3"></textarea></label>
    <label>Место работы<input id="orgSite" type="text" maxlength="65" placeholder="Объект или населённый пункт"></label>
    <details><summary>Точка на карте России</summary>
     <div class="orgCoords"><label>Широта<input id="orgLat" type="number" min="41" max="82" step="any" placeholder="66,1"></label>
     <label>Долгота<input id="orgLng" type="number" min="-180" max="180" step="any" placeholder="76,6"></label></div>
     <small>Оставьте оба поля пустыми, чтобы скрыть точку.</small>
    </details>
    <small>Запись сохранится только в этом браузере.</small>
    <div class="orgActions"><button id="orgApply" class="btn primary">${enter}Сохранить и выбрать</button></div>
   </form>`;
   const field=id=>root.querySelector('#'+id),form=root.querySelector('form'),actions=root.querySelector('.orgActions');
   for(const k of ['',...groups])field('orgGroup').add(new Option(names(k),k));
   field('orgGroup').value=o?.group??(groups.includes(group)?group:'');
   field('orgTint').value=o?.tone||color({group:field('orgGroup').value});
   field('orgGroup').onchange=()=>field('orgTint').value=color({group:field('orgGroup').value});
   field('ownOrg').value=o?.name||'';
   for(const k of ['Note','Site','Lat','Lng'])field('org'+k).value=o?.[k.toLowerCase()]??'';
   if(o?.lat!=null)root.querySelector('details').open=true;
   field('ownOrg').focus();field('ownOrg').select();
   form.onsubmit=e=>{
     e.preventDefault();
     const rows=local.slice(),row=o?.local??rows.length;
     rows[row]={tone:field('orgTint').value,group:field('orgGroup').value,name:field('ownOrg').value,note:field('orgNote').value,site:field('orgSite').value};
     for(const k of ['Lat','Lng']){const input=field('org'+k);rows[row][k.toLowerCase()]=input.value===''?null:input.valueAsNumber}
     save(rows,()=>select(ownRecords()[row],false));
   };
   actions.prepend(btn('К списку',list));
   if(o?.local!=null)actions.insertBefore(btn('Удалить',e=>{
     const b=e.currentTarget;
     if(!b.dataset.sure){b.dataset.sure='yes';b.textContent='Точно удалить?';return}
     save(local.filter((_,i)=>i!==o.local),list);
   }),field('orgApply'));
 }
 function list(){
   const {root,signal}=view(map?'Страна героев':'A · Организации',true);
   const all=records(hero),tools=el('div','orgActions'),chips=el('div','orgGroups'),grid=el('div','orgGrid'),canvas=el('div','orgMap'),head=el('div','orgHead');
   const search=el('input','');search.type='search';search.placeholder='Название, объект или город';search.setAttribute('aria-label','Поиск по организациям');search.value=query;
   head.append(search,btn(map?'Справочник':'Карта России',()=>{map=!map;group='*';query='';onlyMine=false;list()}),btn('Своя организация',()=>edit(),'btn primary'));
   const allGroups=['*',...groups,'','mine'];
   for(const k of allGroups){
     const b=btn(k==='*'?'Все':k==='mine'?'Мои':names(k),()=>{group=k;onlyMine=k==='mine';render()},'orgChip');
     if(k==='')b.textContent='Другие';
     if(k!=='*'&&k!=='mine')b.style.setProperty('--org',color({group:k}));
     chips.append(b);
   }
   const legend=el('small','orgCount');legend.setAttribute('role','status');
   root.append(head,chips);
   if(map)root.append(canvas,el('small','orgCaption','Регионы работы показаны условно. Выберите метку или название в списке. Контуры карты — Natural Earth.'));
   root.append(legend,grid);
   function render(){
     grid.replaceChildren();
     for(const [i,b] of [...chips.children].entries()){
       const k=allGroups[i];b.setAttribute('aria-pressed',group===k);
       b.hidden=map&&k!=='*'&&!all.some(o=>o.lat!=null&&(k==='mine'?o.local!=null:o.group===k));
     }
     const result=all.filter(o=>(!map||o.lat!=null)&&(onlyMine?o.local!=null:group==='*'||o.group===group)&&normalize([o.name,o.note,o.site,names(o.group),'A'+(all.indexOf(o)+1)].join(' ')).includes(normalize(query)));
     if(map){
       canvas.innerHTML=`<svg aria-hidden="true" viewBox="0 0 1000 578"><path d="${outline}"/></svg>`;
     }
     legend.textContent=result.length?(map?'Места работы':'Организации')+' · '+result.length:'Совпадений нет. Выберите другую группу или добавьте организацию.';
     for(const o of result){
       const click=()=>o.id?detail(o,result):select(o);
       const card=btn('',click,'orgCard'),text=el('span','');
       const row='A'+(all.indexOf(o)+1);
       const number=el('small','orgBadge',row);
       card.style.setProperty('--org',color(o));card.setAttribute('aria-pressed',active===o.id);
       text.append(el('b','',o.name),el('small','',o.site||(o.id?o.local!=null?'Моя запись':o.group===o.id?'Палитра формы':names(o.group):'Снять название')));
       card.append(number,text);grid.append(card);
       if(map){
         const point=btn('',click,'orgPoint'),[x,y]=project(o.lng,o.lat);
         point.style.left=x/10+'%';point.style.top=y/5.78+'%';point.style.setProperty('--org',color(o));
         point.title=o.site+' · '+o.name;point.setAttribute('aria-label',point.title);
         point.append(el('span','',o.site));canvas.append(point);
         for(const k of ['pointerenter','focus'])card['on'+k]=()=>point.classList.add('on');
         for(const k of ['pointerleave','blur'])card['on'+k]=()=>point.classList.remove('on');
       }
     }
   }
   search.oninput=()=>{query=search.value;render()};
   render();
   const input=el('input','');input.type='file';input.hidden=true;input.accept='.json,application/json';
   tools.append(btn('Скачать JSON',()=>{
     const a=el('a','');a.download='organizations.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(local,null,2)],{type:'application/json'}));
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }),btn('Загрузить JSON',()=>input.click()),input);
   input.onchange=async()=>{
     const f=input.files[0];if(!f)return;
     input.value='';
     try{
       if(f.size>3000000)throw Error();
       const rows=JSON.parse(await f.text());if(signal.aborted)return;
       if(!Array.isArray(rows)||!rows.length)throw Error();
       save([...local,...rows],()=>{group='mine';onlyMine=true;query='';map=false;list()});
     }catch{if(!signal.aborted)warn('Выберите непустой JSON-массив записей до 3 МБ.')}
   };
   const manage=el('details','orgManage');
   manage.append(el('summary','','Управление справочником'),el('p','hint','Собственные записи хранятся в этом браузере. Встроенные можно скопировать и переименовать. Выгрузите свои записи в JSON, чтобы дополнить их в редакторе. Загружайте только новые записи с уникальными названиями. Всего до '+limit+' записей.'),el('code','',JSON.stringify([{name:'Название',group:'gsp',note:'Описание',site:'Посёлок',lat:66.1,lng:76.6,tone:'#228ada'}])),tools);
   manage.append(el('small','','Коды групп — '+groups.map(k=>k+' ('+names(k)+')').join(', ')+'. Если группа неизвестна, поле group можно пропустить.'));
   root.append(manage);
 }
 if(index==='upload')edit();
 else if(index!=null){
   const row=records(hero).find(o=>o.id===index);
   if(row&&row.id)detail(row);else list();
 }else list();
}
