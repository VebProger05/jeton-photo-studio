// The palette describes the illustration. It is editable, not a dress standard.
export const companies={
 rosneft:['Роснефть',5,2,'#fdc600'],
 surgut:['Сургутнефтегаз',3,0,'#dd9249'],
 lukoil:['Лукойл',4,4,'#f24c51'],
 gsp:['Газстройпром',0,1,'#228ada'],
 gazprom:['Газпром',0,1,'#53afff'],
 novatek:['Новатэк',6,1,'#51cfc7'],
 gazneft:['Газпром нефть',0,3,'#5591fc'],
 transgas:['ТрансГаз',6,3,'#66e0ef'],
 transneft:['Транснефть',3,1,'#e9efff']
};
export const categories=['Все','В пути','На смене','На отдыхе'];
// Stable IDs also control the artwork crops and the corresponding parametric bodies.
export const stories=[
 ['На вахту',1,'north','foreman',/на вахту|на плеч|с сумк/],
 ['Ночной обход',2,'pipes','operator',/фонар|ночн[а-я]+ обход/],
 ['Обеденный перерыв',3,'diner','driver',/обед|ланч/],
 ['Журнал смены',2,'camp','engineer',/журнал|книг/],
 ['В лютый мороз',2,'taiga','rigger',/мороз|зам[её]рз|ушанк/],
 ['Звонок домой',3,'camp','mechanic',/звон|телефон/],
 ['Мастер участка',2,'north','foreman',/руки на поясе/],
 ['План работ',2,'pipes','engineer',/план работ|с планшет/],
 ['Замер показаний',2,'pipes','operator',/замер|датчик|газоанализ/],
 ['У вентиля',2,'pipes','mechanic',/вентил|задвижк/],
 ['На связи',2,'camp','rigger',/раци[еюя]|на связи/],
 ['Бригадир',2,'north','foreman',/бригадир|руки скрещ/],
 ['Посадка в автобус',1,'north','driver',/автобус|вахтовк/],
 ['В ожидании рейса',1,'camp','driver',/ожидан|рейс|на чемодан/],
 ['У вагончика',3,'camp','foreman',/вагончик|с кружк/],
 ['Смена окончена',1,'north','mechanic',/смена оконч|каск[а-я]* в рук|после смены/],
 ['У газопровода',2,'pipes','operator',/оп[еи]р[а-я]* на трубу|у трубы/],
 ['Проверка трубы',2,'pipes','mechanic',/проверк[а-я]* труб|диагностик/],
 ['Горячий чай',3,'taiga','driver',/чай|термос/],
 ['Геодезист',2,'north','survey',/нивелир|теодолит|штатив/],
 ['На вызов',1,'pipes','mechanic',/на вызов|с кейс|чемоданчик/],
 ['Сверка чертежей',2,'north','engineer',/черт[её]ж|схем/],
 ['Контроль давления',2,'pipes','operator',/манометр|давлен/],
 ['Уборка снега',2,'north','rigger',/лопат|уборк[а-я]* снег|чистит снег/]
].map(([label,cat,place,job,pattern],i)=>({id:'story'+i,label,cat,place,job,pattern,i,cap:[0,4,5,12,13].includes(i)?'beanie':[2,15].includes(i)?'crop':'helmet'}));
stories.push({id:'hug',i:24,label:'В обнимку с Северком',cat:3,place:'forest',job:'foreman',cap:'helmet',pattern:/обним|обнят/});
export const byPose=Object.fromEntries(stories.map(s=>[s.id,s]));
export function uniform(company){
 const [,tint,hat]=companies[company]||['',0,1];
 return {company,tint,hat};
}
export const storySettings=s=>({pose:s.id,place:s.place,job:s.job,...(s.id==='hug'?{mascot:false}:{})});
export const helmetFor=h=>byPose[h.pose]?.cap||'helmet';
export function fromDescription(src){
 const compact=src.toLowerCase().replace(/[\s-]+/g,'');
 const org=Object.keys(companies).sort((a,b)=>companies[b][0].length-companies[a][0].length).find(k=>compact.includes(companies[k][0].toLowerCase().replaceAll(' ','')));
 const a=stories.find(s=>src.includes(s.label.toLowerCase()))||stories.find(s=>s.pattern.test(src));
 const d=Object.assign({},org?uniform(org):{},a?storySettings(a):{});
 if(/север[оё]к|северк|талисман|медвеж|медвед/.test(src))d.mascot=!/без (?:северк|медве|талисм)/.test(src);
 if(d.pose==='hug')d.mascot=false;
 return d;
}
