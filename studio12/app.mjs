import {initHub} from './hub.mjs?v=studio12';
import {plots} from './plots.mjs?v=studio9';
import {mountStudio} from './studio.mjs?v=studio12';
import {openMap,fieldsForOrg} from './orgs.mjs?v=studio12';
import {openVillage} from './village.mjs?v=studio7';
import {mountPanels} from './panels.mjs?v=studio12';
import {choosePanel,readBackground,storePortrait} from './selector.mjs?v=studio12';
import {openCutout} from './cutout.mjs?v=studio7';
import {mountMascot} from './mascot.mjs?v=studio12';
import {openStand} from './pedestal.mjs?v=studio12';
import {openHoliday,pickOwnCard} from './holiday.mjs?v=studio12';
import {openGuide} from './guide.mjs?v=studio12';
import {icons,icon} from './icons.mjs?v=studio10';
import {initial,role,heads,coats,hats,jobs,places,poses,title,demo,limit,outfit,library,describe,clean,standDefaults} from './data.mjs?v=studio12';
import {get,patch,surface,actor,draw,resources,build,thumb,encode,detect,png} from './art.mjs?v=studio12';
import {makeViewer} from '../figure-view.mjs?v=studio7';
import {explode} from './parts.mjs?v=studio10';
import {stories,byPose,categories,companies,uniform,storySettings,helmetFor} from './catalog.mjs?v=studio7';
import {catalogTile} from './catalog3d.mjs?v=studio12';
import {openResume} from './resume.mjs?v=studio12';
import {openSong} from './song.mjs?v=studio7';
import {orgName,poseList,codeFor} from './collection.mjs?v=studio12';
import {missingGlyph} from './stand.mjs?v=studio10';
import {photoHint} from './portrait-detail.mjs?v=studio7';
import {arrange,preload,postcard,fourViews} from './souvenir.mjs?v=studio12';
import {dye,prepareBear,prepare3D,printFile,video} from './model.mjs?v=studio12';
import {infer} from '../ai/local.mjs';
const $=s=>document.getElementById(s),button=(id,fn)=>$(id).onclick=fn,pressed=(el,on)=>el.setAttribute('aria-pressed',!!on);
icons();
mountMascot($('mascot'));
const settings=$('preferences');
button('settings',()=>confirmDraft(()=>{settings.showModal();settings.scrollTop=0}));
button('closeSettings',()=>settings.close());
settings.addEventListener('click',e=>{
 if(e.target===settings){
   const r=settings.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settings.close();
 }
 if(e.target.closest('.shortcuts button, .printActions button, .last button'))settings.close();
},true);
button('bearOption',()=>mascotDialog());
button('standOption',()=>confirmDraft(standDialog));

const stage=$('stage'),scene=$('scene'),viewer=makeViewer($('model')),modal=$('modal');
let h={...initial(),place:'north'},undo=[],redo=[],mode=false,saved=[],res,loading=0,model,modelKey,building,rotationTimer,redrawFrame,toastTimer,session;
const historyKey=s=>[s.pose,s.face,s.standName||s.name,s.photo,s.detail];
let cam;
const clearCam=()=>{cam={zoom:1,px:0,py:0}};
clearCam();
function tell(s,duration=3200){
 clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,duration);
}
function notice(s='',busy=false){const e=$('loading');e.hidden=!s;e.classList.toggle('busy',busy);e.textContent=s}
function dialog(t,body,wide=false){
 if(settings.open)settings.close();
 session?.abort();session=new AbortController();
 $('title').textContent=t;$('inner').innerHTML=body+'<p class="hint bad" role="alert" id="warning" hidden></p>';
 modal.classList.remove('catalogOpen');
 $('returnToList').hidden=!$('inner').querySelector('.vPick,.org7,.plotPicker,.kitOptions');
 modal.classList.toggle('wide',wide);
 stopSpin();if(!modal.open)modal.showModal();modal.scrollTop=0;return session.signal;
}
function warn(msg){if(modal.open){$('warning').textContent=msg;$('warning').hidden=false;$('warning').scrollIntoView({block:'nearest'})}else tell(msg)}
const close=()=>{session?.abort();modal.close();$('inner').replaceChildren()};
modal.addEventListener('close',()=>{if(!mode)return;const subject=panels.current();if(modelReady(subject)){dye(subject);viewer.draw()}});
button('close',close);button('returnToList',close);
modal.addEventListener('cancel',()=>session?.abort());
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
function confirmBox(header,msg,label,fn){
 dialog(header,'<p></p><div class="foot"><button class="btn" id="no">Отмена</button><button class="btn primary" id="yes"></button></div>');
 $('inner').querySelector('p').textContent=msg;$('yes').textContent=label;
 button('no',close);button('yes',async()=>{close();await fn()});
}
let typed,stamp;
function set(change,typing=''){
 if('id' in change)panels.reset();
 if('name' in change&&!('standName' in change)&&!('company' in change))change={...change,standName:''};
 const now=performance.now();
 if('company' in change&&!('customCompany' in change))change={...change,customCompany:''};
 if(('pose' in change||'photo' in change||'face' in change)&&!('cutout' in change))change={...change,cutout:null};
 if('place' in change&&!('background' in change))change={...change,background:null};
 if(!typing||typed!==typing||now-stamp>1000){
 undo.push(h);if(undo.length>30)undo.shift();
 }
 typed=typing;stamp=now;redo=[];h={...h,...change};display();
}
function rewind(a,b){if(panels.rewind(a===undo)||!a.length)return;panels.reset();b.push(h);h=a.pop();typed=null;display()}
button('undo',()=>rewind(undo,redo));button('redo',()=>rewind(redo,undo));
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||document.body.classList.contains('themeActive')&&!document.body.classList.contains('figureSite'))return;

 if(e.target.matches('input,select,textarea'))return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
});
function painting(){
 if(mode||!res)return;
 const w=scene.clientWidth,H=scene.clientHeight;if(!w||!H)return;
 const k=Math.min(2,Math.max(1.35,devicePixelRatio||1),Math.sqrt(3600000/(w*H)));
 const W=Math.round(w*k),Y=Math.round(H*k);if(scene.width!==W||scene.height!==Y){scene.width=W;scene.height=Y}
 arrange(scene,res,{...cam,top:Math.max(Y*.05,(w<600?31:10)*k),bottom:Y*.074,right:0});
}
function frame(){stage.classList.toggle('crowded',!!(res?.cast?.length>1||cam.zoom>1.05||cam.px>.04||res?.cast?.[0]?.mascot));cancelAnimationFrame(redrawFrame);redrawFrame=requestAnimationFrame(painting)}
const resizeStage=new ResizeObserver(frame);
resizeStage.observe(scene);
let justCreated=false;
function creationDone(){
 if(!justCreated)return;
 justCreated=false;tell('Сборка готова',1600);
}
async function picture(subject=panels.current()){
 const n=++loading;
 try{
 const data=await preload(subject);if(n!==loading||mode)return;
 res=data;notice();frame();creationDone();
 }catch(e){if(n===loading&&!mode){justCreated=false;notice(e.message)}}
}
function modelReady(s){return model&&historyKey(s).every((x,i)=>x===modelKey[i])}
async function make(s,signal,report){
 if(modelReady(s))return model;
 const m=await prepare3D(s,signal,report);signal.throwIfAborted();model=m;modelKey=historyKey(s);return m;
}
function geometry(m,subject=h){
 const open=$('explode').checked;dye(subject);viewer.color(!open&&!$('mono').checked);
 viewer.set(open?explode(m):m.full);viewer.material(open||$('mono').checked?'stone':'paint');$('model').style.visibility='';$('model').classList.remove('updating');
 const dim=m.full.dims.map(v=>(v*subject.height/m.full.maxZ).toFixed(1).replace('.',','));
 $('dimensions').textContent='Размеры модели '+dim.join(' × ')+' мм. '+(m.canonical?'Показано базовое лицо. ':m.depthFallback?'Уточнение глубины недоступно, использован основной рельеф. ':h.photo&&h.detail?'Рельеф уточнён по фото. ':'')+(open?'Голова приподнята для осмотра штифта. ':'')+'Перед печатью проверьте посадку и поддержки в слайсере.';
}
let pending,spinFrame;
function stopSpin(){
 cancelAnimationFrame(spinFrame);spinFrame=null;
}
function turnAround(){
 if(!modelReady(h)||!mode||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 stopSpin();viewer.preset('front');
 let prev=0;
 const start=performance.now();
 const tick=now=>{
   if(!mode||!modelReady(h)||modal.open||settings.open)return stopSpin();
   const t=Math.min(1,(now-start)/5200),delta=(.5-.5*Math.cos(Math.PI*t))*2*Math.PI;
   viewer.turn(delta-prev);prev=delta;
   if(t<1)spinFrame=requestAnimationFrame(tick);
 };
 spinFrame=requestAnimationFrame(tick);
}
let initialSpin=false;
for(const evt of ['pointerdown','wheel','keydown'])stage.addEventListener(evt,()=>{stopSpin();initialSpin=false},{capture:true,passive:true});

function typingDelay(){return typed?160:0}
function sculpt(subject=h,delay=typingDelay()){
 if(pending&&pending.every((x,i)=>x===historyKey(subject)[i])&&!building?.signal.aborted)return;
 clearTimeout(rotationTimer);building?.abort();building=new AbortController();const signal=building.signal;
 if(modelReady(subject)){notice();pending=null;geometry(model,subject);creationDone();if(initialSpin)turnAround();initialSpin=false;return}
 $('model').style.visibility=model?'':'hidden';
 $('model').classList.toggle('updating',!!model);pending=historyKey(subject);
 $('dimensions').textContent='Рассчитываем размеры…';notice('Подготовка 3D…',true);
 rotationTimer=setTimeout(async()=>{
 try{
 const m=await make(subject,signal,t=>{if(!signal.aborted)notice(t,true)});
 if(signal.aborted)return;
 geometry(m,panels.current());notice();creationDone();if(initialSpin)turnAround();initialSpin=false;
 }catch(e){if(!signal.aborted){justCreated=false;$('model').style.visibility='hidden';notice(e.message);$('dimensions').textContent='Измените параметры и повторите попытку.'}}
 finally{if(!signal.aborted)pending=null}
 },delay);
}
function toggle(x){
 if(x===mode)return;
 if(!x){initialSpin=false;stopSpin()}
 mode=x;loading++;notice();building?.abort();clearTimeout(rotationTimer);pending=null;
 pressed($('toScene'),!x);pressed($('to3d'),x);stage.classList.toggle('is3d',x);if(!x)$('dimensions').textContent='Для просмотра размеров выберите режим 3D.';
 $('scene').hidden=x;
 for(const id of ['model','views'])$(id).hidden=!x;
 if(x){viewer.preset('home');sculpt();if(h.cutout||h.plot!=='none')tell('Свой силуэт и сюжет доступны в иллюстрации. В 3D показана базовая фигурка.')}else picture();
}
button('rotate',()=>{settings.close();window.scrollTo(0,0);if(mode)return turnAround();initialSpin=true;toggle(true)});
button('toScene',()=>toggle(false));button('to3d',()=>confirmDraft(()=>toggle(true)));$('explode').onchange=()=>{showStage();if(!mode)toggle(true);else if(modelReady(h)){viewer.preset('home');geometry(model)}};
$('views').onclick=e=>{const t=e.target.closest('[data-view]');if(t&&modelReady(h)){settings.close();window.scrollTo(0,0);if(t.dataset.view==='face'&&$('explode').checked){$('explode').checked=false;geometry(model)}viewer.preset(t.dataset.view)}};
$('mono').onchange=()=>{showStage();if(!mode)toggle(true);else if(modelReady(h))geometry(model)};
button('quickHead',()=>output('head'));button('quickBody',()=>output('body'));
function zoom(k){if(mode)return viewer.zoom(k);cam.zoom=limit(cam.zoom*k,.56,2.95);frame()}
$('model').addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.altKey)e.stopImmediatePropagation()},{capture:true,passive:true});
$('model').ondblclick=()=>viewer.preset('home');
function showStage(){settings.close();window.scrollTo(0,0)}
button('zoomIn',()=>{showStage();zoom(1.17)});button('zoomOut',()=>{showStage();zoom(1/1.17)});button('recenter',()=>{showStage();if(mode)return viewer.preset('home');clearCam();frame()});
scene.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.altKey)return;e.preventDefault();zoom(Math.exp(-limit(e.deltaY,-180,180)*.0017))},{passive:false});
const fingers=new Map(),distance=()=>{const [a,b]=fingers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
scene.onpointerdown=e=>{scene.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
scene.onpointermove=e=>{
 const a=fingers.get(e.pointerId);if(!a)return;
 const x=e.clientX,y=e.clientY,n=distance();fingers.set(e.pointerId,{x,y});
 if(n>0)return zoom(distance()/n);
 cam.px=limit(cam.px+(x-a.x)/scene.clientWidth,-.43,.43);cam.py=limit(cam.py+(y-a.y)/scene.clientHeight,-.75,.7);frame();
};
scene.onlostpointercapture=scene.onpointerup=scene.onpointercancel=e=>fingers.delete(e.pointerId);
scene.ondblclick=()=>$('recenter').click();
function choice(parent,k,label,cl,img,fn){
 const e=document.createElement('button');e.className=cl;e.dataset.value=k;e.title=label;e.setAttribute('aria-label',label);
 if(img)e.innerHTML='<img '+(parent==='faces'&&+k>=10?'loading="lazy" ':'')+'src="art/'+img+'.webp" alt="">';
 e.onclick=fn;$(parent).append(e);return e;
}
function select(id,key){for(const b of $(id).querySelectorAll('button'))pressed(b,b.dataset.value===String(key))}
for(const [key,label]of Object.entries(jobs))$('job').add(new Option(label[0],key));
for(const [id,list,prop] of [['tints',coats,'tint'],['hats',hats,'hat']]){
 $(id).innerHTML='<span class="lbl">'+(id==='tints'?'Костюм':'Каска')+'</span>';
 list.forEach(([name,color],i)=>{
 const e=choice(id,i,name,'dot'+(id==='hats'&&i===1?' pale':''),null,()=>set({[prop]:i}));
 e.style.setProperty('--dye',color);e.innerHTML=icon('check');
 });
}
function poseStrip(){
 const type=outfit(h.pose);
 const label=h.standName||h.name;
 if($('poses').dataset.type!==type||$('poses').dataset.label!==label){
 $('poses').dataset.label=label;
 $('poses').dataset.type=type;$('poses').replaceChildren();
 for(const [key,name] of Object.entries(poses)){
 if(byPose[key]||outfit(key)!==type)continue;
 const e=choice('poses',key,name,type==='winter'?'pose':'poseType',null,()=>pickPanel('pose',key));e.append(catalogTile(key,null,label));e.dataset.code=codeFor('pose',poseList.findIndex(o=>o.id===key));
 if(type!=='winter'){e.append(name);e.disabled=true;e.style.opacity=1}
 }
 }
 select('poses',h.pose);$('currentPose').textContent=type==='winter'?poses[h.pose]:'';
 $('tints').hidden=type!=='winter';$('hats').hidden=type==='cook'||helmetFor(h)==='beanie';
 
 $('simple').hidden=type!=='winter';$('simple').textContent=byPose[h.pose]?'Базовые модели':'К сюжетам';
 $('poses').parentElement.hidden=!!byPose[h.pose];
}
function display(){
 for(const id of ['name','otherJob','job','height'])if($(id).value!==String(h[id]))$(id).value=h[id];
 $('otherJob').hidden=h.job!=='other';$('outfit').value=outfit(h.pose);
 $('mm').textContent=h.height+' мм';
 if(byPose[h.pose])previousStory=h.pose;
 $('detailWrap').hidden=!h.photo;$('detail').checked=!!h.detail;
 $('visual').style.backgroundImage=h.background?'url("'+h.background+'")':'url("art/'+h.place+'.webp")';
 $('ownInfo').hidden=!h.cutout;
 if(!mode)$('dimensions').textContent='Для просмотра размеров выберите режим 3D.';
 $('crew').querySelector('span').textContent=h.group.length?'Бригада · '+(h.group.length+1):'Бригада';
 select('tints',h.tint);select('hats',h.hat);
 for(const k of ['job','outfit']){
   const text=$(k).selectedOptions[0]?.textContent||'Выбрать';
   const b=$(k+'Picker');b.querySelector('span').textContent=text;b.title=text;
 }
 $('adjust').hidden=$('photoState').hidden=!h.photo;
 $('photoState').textContent=h.photo?(photoHint(h.photo)||'Портрет обработан на устройстве. Выберите другое лицо, чтобы убрать фото.'):'';

 poseStrip();panels.render();if(mode)sculpt(panels.current());else picture();
}
for(const id of ['name','otherJob'])$(id).oninput=e=>set({[id]:e.target.value},id);
$('detail').onchange=e=>set({detail:e.target.checked});
$('job').onchange=e=>{const key=e.target.value;
 if(byPose[h.pose]&&!['chef','welder'].includes(key))set({job:key});
 else set({...role(key),...(h.company?uniform(h.company):{})});if(h.job==='other')$('otherJob').focus()};
$('outfit').onchange=e=>{const k=e.target.value;set({pose:k==='winter'?'cross':k,tint:h.tint,hat:k==='cook'?1:h.hat})};
$('height').oninput=e=>set({height:Number(e.target.value)},'height');
const pick=a=>a[Math.floor(Math.random()*a.length)];
button('dice',()=>{if(byPose[h.pose])return chooseStory(pick(stories.filter(s=>s.id!==h.pose)));
 clearCam();const d=role(pick(Object.keys(jobs).filter(k=>k!=='other'&&k!==h.job)));
 set({...d,place:pick(Object.keys(places)),...(h.company?uniform(h.company):{})})});
button('reset',()=>confirmBox('Начать заново?','Сохранённые герои останутся в библиотеке. Текущие настройки можно будет вернуть кнопкой отмены.','Сбросить',()=>{clearCam();$('explode').checked=$('mono').checked=false;set({...initial(),place:'north'})}));
let storageOK=true;
async function sync(){
 try{saved=(await library()).sort((a,b)=>b.modified-a.modified);storageOK=true}
 catch{storageOK=false}
 $('count').textContent=saved.length;$('count').hidden=!saved.length;
}
async function save(copy=false){
 const source=h,id=!copy&&source.id?source.id:crypto.randomUUID();
 $('save').disabled=true;
 try{
 const image=await thumb(source);
 const item={...source,name:source.name.trim()||'Вахтовик',id,modified:Date.now(),image};
 await library('put',item);if(h===source)h={...h,id};
 await sync();tell('Герой сохранён в «Моих героях»');
 }catch{tell('Память браузера недоступна. Сохраните файл через «Экспорт».')}
 finally{$('save').disabled=false}
}
function confirmDraft(fn){
 if(panels.pending()){panels.accept();justCreated=false}
 return fn();
}
button('save',()=>confirmDraft(()=>{
 if(!h.id||!saved.some(x=>x.id===h.id))return save();
 dialog('Сохранить изменения','<p>Можно обновить героя или оставить обе версии в библиотеке.</p><div class="foot"><button class="btn" id="copySave">Создать копию</button><button class="btn primary" id="replace">Обновить героя</button></div>');
 button('copySave',()=>{close();save(true)});button('replace',()=>{close();save()});
}));
function openHero(item){
 clearCam();close();if(mode)toggle(false);
 const {modified,image,...data}=item;
 set({...standDefaults(),standBottom:7,plot:'none',plotImage:null,company:'',companyText:'',mascot:false,detail:false,cutout:null,background:null,...data});window.scrollTo(0,0);
}
async function shelf(group=false){
 await sync();
 const base=group?'Бригада':'Мои герои';
 const signal=dialog(base,'<p class="hint" id="shelfHint"></p>'+
 '<div class="line"><input type="search" id="needle" placeholder="Имя, профессия, сюжет или компания" aria-label="Поиск героев"></div><div class="shelfGrid" id="cards"></div><div class="empty" id="empty" hidden>'+icon('users')+'<p></p></div><div class="foot between">'+
 (group?'<button class="btn" id="solo">Убрать всех</button><button class="btn primary" id="applyGroup">В кадр</button>':'<button class="btn" id="import">'+icon('folder')+'Открыть файл</button><button class="btn primary" id="new">'+icon('plus')+'Новый герой</button>')+'</div>',true);
 const chosen=[...h.group];
 $('shelfHint').textContent=group?'Выберите до двух коллег для общей сцены. Здесь есть ваши герои и четыре примера. В 3D появится только основной персонаж.':
 storageOK?'Герои хранятся в этом браузере. Чтобы использовать портрет в другой сцене, нажмите «Взять лицо».':'Память браузера недоступна. Используйте экспорт и импорт файлов.';
 const all=group?[...saved.filter(x=>x.id!==h.id),...demo]:saved;
 for(const old of chosen)if(!all.some(a=>a.id===old.id))all.push(old);
 function renderCards(){
 if(signal.aborted)return;
 const query=$('needle').value.toLowerCase().trim(),cards=$('cards');cards.replaceChildren();
 const list=all.filter(a=>(a.name+' '+title(a)+' '+poses[a.pose]+' '+(orgName(a)||'')).toLowerCase().includes(query));
 $('empty').hidden=!!list.length;$('empty').querySelector('p').textContent=query?'По этому запросу никого не нашли.':'Соберите героя и нажмите «Сохранить».';
 if(group){$('applyGroup').textContent='В кадр · '+(1+chosen.length);$('solo').disabled=!chosen.length}
 for(const a of list){
 const div=document.createElement('div');div.className='member';
 const j=chosen.findIndex(x=>x.id===a.id);
 div.innerHTML='<button class="view"><img alt="">'+(j>=0?icon('check'):'')+'</button><strong></strong><small></small>';
 const b=div.firstChild,bg=b.querySelector('img');
 if(a.image)bg.src=a.image;else thumb(a).then(x=>bg.src=x).catch(()=>{});
 b.setAttribute('aria-label',a.name);if(group)pressed(b,j!==-1);
 div.querySelector('strong').textContent=a.name;div.querySelector('small').textContent=[orgName(a),byPose[a.pose]?.label||title(a)].filter(Boolean).join(' · ');
 b.onclick=()=>{
 if(!group)return openHero(a);
 if(j>=0)chosen.splice(j,1);
 else if(chosen.length<2)chosen.push(clean(a,true));
 else return warn('В кадре уже три человека. Снимите выделение с одного из коллег.');
 $('warning').hidden=true;renderCards();
 };
 if(!group){
 const bar=document.createElement('div');bar.className='smallActions';
 for(const [key,label,func] of [
 ['','Взять лицо',()=>{close();set({face:a.face,photo:a.photo,detail:!!a.detail,name:a.name,id:'',group:h.group.filter(x=>x.id!==a.id)});tell('Портрет перенесён в текущую сцену.')}],['copy','Создать копию',()=>{openHero({...a,id:''});tell('Копия открыта. Внесите изменения и сохраните её.')}],
 ['trash','Удалить',()=>confirmBox('Удалить героя?','«'+a.name+'» исчезнет из библиотеки. Отдельно сохранённые сцены и файлы останутся.','Удалить',async()=>{
 try{await library('delete',a.id);if(h.id===a.id)h={...h,id:''};await shelf()}catch{tell('Не удалось удалить героя.')}
 })]]){
 const item=document.createElement('button');item.title=label;item.setAttribute('aria-label',label+' · '+a.name);item.innerHTML=key?icon(key):label;
 item.onclick=func;bar.append(item);
 }
 b.title='Открыть героя';div.append(bar);
 }
 cards.append(div);
 }
 }
 $('needle').oninput=renderCards;
 if(group){
 button('solo',()=>{chosen.length=0;renderCards()});button('applyGroup',()=>{close();clearCam();set({group:chosen})});
 }else{
 button('new',()=>{close();clearCam();set({...initial(),name:'',face:1,pose:'hips'});window.scrollTo(0,0);$('settings').click();$('name').focus()});
 button('import',()=>$('project').click());
 }
 renderCards();
}
button('shelf',()=>shelf());button('crew',()=>{toggle(false);shelf(true)});
$('project').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
 if(file.size>20000000)throw Error();
 const doc=JSON.parse(await file.text());
 if(doc.format!=='vahta-1')throw Error();
 const hero=clean(doc.person);
 for(const src of [hero.plotImage,hero.background,hero.cutout,...hero.group.map(p=>p.cutout)].filter(Boolean)){
   const i=new Image();i.src=src;await i.decode();
   if(i.width*i.height>5e6)throw Error();
 }
 hero.group=hero.group.map(p=>({...p,id:p.id||crypto.randomUUID()}));
 openHero(hero);tell('Проект открыт. Нажмите «Сохранить», чтобы добавить его в библиотеку.');
 }catch{warn('Файл не распознан. Загрузите проект .vahta из этого конструктора.')}
};
function adjust(input,returnTo={}){
 let p={...input},token=0;
 const signal=dialog('Посадка лица','<canvas id="photoPreview" width="540" height="440"></canvas><p class="hint">Перетащите лицо или используйте ползунки. Эти правки меняют иллюстрацию. Для 3D используются черты с фотографии.</p>'+
 [['zoom','Масштаб',75,135],['dx','По ширине',-45,45],['dy','По высоте',-45,45]].map(([k,n,lo,hi])=>'<label class="rangeRow"><span>'+n+'</span><input id="p'+k+'" type="range" min="'+lo+'" max="'+hi+'"><output id="o'+k+'"></output></label>').join('')+
 '<div class="foot between"><button class="btn" id="neutral">Сбросить</button><button class="btn primary" id="apply">'+icon('check')+'Применить</button></div>');
 if(photoHint(p)){
 const msg=document.createElement('p');msg.textContent=photoHint(p);msg.className='hint bad';$('photoPreview').after(msg);
 }
 const preview=$('photoPreview'),ctx=preview.getContext('2d');
 async function redraw(){
 const t=++token;
 for(const k of ['dx','dy','zoom']){$('p'+k).value=p[k];$('o'+k).textContent=p[k]+(k==='zoom'?' %':'')}
 const a=await build({...h,photo:p,pose:'cross'});if(t!==token||signal.aborted)return;
 ctx.clearRect(0,0,540,440);ctx.drawImage(a,127,0,418,341,0,0,540,440);
 }
 let frameId;
 const queue=()=>{cancelAnimationFrame(frameId);frameId=requestAnimationFrame(()=>{if(!signal.aborted)redraw().catch(()=>warn('Не удалось показать портрет. Повторите попытку.'))})};
 for(const k of ['dx','dy','zoom'])$('p'+k).oninput=e=>{p[k]=+e.target.value;queue()};
 let start;
 preview.onpointerdown=e=>{start=[e.clientX,e.clientY,p.dx,p.dy];preview.setPointerCapture(e.pointerId)};
 preview.onpointermove=e=>{if(!start)return;const k=880/Math.min(preview.clientWidth,preview.clientHeight*540/440);
 p.dx=limit(Math.round(start[2]+(e.clientX-start[0])*k),-45,45);p.dy=limit(Math.round(start[3]+(e.clientY-start[1])*k),-45,45);queue()};
 preview.onlostpointercapture=preview.onpointerup=preview.onpointercancel=()=>start=null;
 button('neutral',()=>{p={...p,dx:0,dy:0,zoom:100};queue()});
 button('apply',async()=>{
   const {slot,sample}=returnTo;
   $('apply').disabled=true;
   let stored=false;
   if(Number.isInteger(slot)){
     try{await storePortrait(slot,p);stored=true}catch{}
     if(signal.aborted)return;
   }
   close();
   if(sample!=null||returnTo.adjust)set({photo:p,cutout:null});
   else {panels.choose({photo:p,cutout:null,detail:false});if(!Number.isInteger(slot))panels.showRow()}
   if(sample!=null)openSection(['audio','hello','newyear'][sample]);
   else if(Number.isInteger(slot)){
     pickPanel('face',stored?'slot'+slot:undefined);
     if(!stored)warn('Портрет добавлен в строку выбора. Сохранить его в рамку не удалось. Проверьте доступ к памяти браузера.');
   }
 });
 queue();
}
let photoIntent={};
function requestPhoto(options={}){
 if(options.background){$('backFile').click();return}
 photoIntent=options;$('imagefile').click();
}
button('adjust',()=>adjust(h.photo,{adjust:true}));
$('backFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(f)changeBackground(f);
};
async function changeBackground(f){
 const signal=dialog('Свой фон','<p>Готовим фотографию…</p><progress></progress>');
 try{
   const background=await readBackground(f);if(signal.aborted)return;
   pickPanel('background','own',{...panels.current(),background});
 }catch(e){if(!signal.aborted){$('inner').querySelector('progress').remove();$('inner').querySelector('p').textContent='Не удалось открыть снимок.';warn(/[Ѐ-ӿ]/.test(e.message)?e.message:'Попробуйте другую фотографию.')} }
};
$('imagefile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)addPhoto(f,photoIntent)};
function bindDrops(){
 for(const area of [$('upload'),stage]){
   area.ondragover=e=>{e.preventDefault();$('upload').classList.add('drop')};
   area.ondragleave=()=>$('upload').classList.remove('drop');
   area.ondrop=e=>{e.preventDefault();$('upload').classList.remove('drop');if(e.dataTransfer.files.length)addPhoto(e.dataTransfer.files[0])};
 }
}
async function addPhoto(file,returnTo={}){
 const signal=dialog('Обработка фотографии','<p id="photoWait">Ищем черты лица на вашем устройстве…</p><progress></progress><p class="hint">При первом запуске загружается модель распознавания. Фотография остаётся в этом браузере. Используйте снимки с разрешения человека.</p>');
 let img;
 try{
 if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>25*1024*1024)throw Error('Подойдёт JPG, PNG или WebP до 25 МБ.');
 img=await createImageBitmap(file,{imageOrientation:'from-image'});
 if(img.width*img.height>6e7)throw Error('Слишком большое изображение. Выберите фотографию до 60 мегапикселей.');
 const data=await detect(img);
 if(!signal.aborted)adjust(encode(data),returnTo);
 }catch(e){
 if(signal.aborted)return;
 $('inner').querySelector('progress').remove();$('photoWait').textContent=e.name==='Error'?e.message:'Попробуйте открыть другую фотографию.';
 const b=document.createElement('button');b.className='btn primary';b.style.marginTop='16px';b.textContent='Другое фото';b.onclick=()=>requestPhoto(returnTo);$('inner').append(b);
 }finally{img?.close()}
}

button('brief',()=>{
 const signal=dialog('Собрать по описанию','<p>Опишите героя, одежду и обстановку. Для имени используйте кавычки.</p><label for="prompt" class="rowlabel">Что показать в кадре?</label><textarea maxlength="360" id="prompt" placeholder="Например, инженер в белой каске с планшетом у газопровода"></textarea><div id="samples" class="items"></div><p class="hint" id="briefInfo">Конструктор подбирает элементы из каталога. Для незнакомых фраз используется локальная языковая модель.</p><div class="foot"><button class="btn primary" id="applyBrief">'+icon('spark')+'Собрать сцену</button></div>');
 for(const phrase of ['«Александр» в обнимку с Мишуткой, Газстройпром, в зимнем лесу','«Михалыч» с сумкой на плече, Газпром, рядом Мишутка','Геодезист с нивелиром, Лукойл','У вагончика с кружкой, Роснефть','Повар «Петрович» с хлебом в столовой','Геодезист в зелёной куртке с планшетом в посёлке','Сварщик в белой каске у газопровода']){
 const b=document.createElement('button');b.textContent=phrase;b.onclick=()=>$('prompt').value=phrase;$('samples').append(b);
 }
 button('applyBrief',async()=>{
 const text=$('prompt').value.trim();if(!text)return warn('Введите описание или выберите пример.');
 let d=describe(text);
 if(d.company&&d.company!==h.company)Object.assign(d,{...fieldsForOrg(h,d.company),...d});
 const existing=saved.find(s=>s.name.toLowerCase()===d.name?.toLowerCase());
 if(existing){d.face=existing.face;d.photo=existing.photo;d.id=''}
 if(!Object.keys(d).length){
 $('applyBrief').disabled=true;$('briefInfo').textContent='Подбираем профессию на вашем устройстве…';
 try{
 const result=await infer('scene',text,signal);
 const match={engineer:'engineer',polar:'excavator',shirt:'chef',signal:'rigger',suit:'foreman'}[result.key];
 if(match&&result.confidence>.54)d=role(match);
 }catch{}
 if(signal.aborted)return;
 $('applyBrief').disabled=false;$('briefInfo').textContent='Поддерживаются элементы из каталога конструктора.';
 }
 if(!Object.keys(d).length)return warn('Не нашли такой вариант. Добавьте профессию, модель или место из списка.');
 close();toggle(false);clearCam();set(d);
 });
});
button('help',()=>dialog('Как собрать героя',`
 <h3>Выбор героя</h3><p>Выберите организацию, фон, лицо, модель и сюжет. Нажмите на заголовок раздела, чтобы открыть все варианты. Чтобы добавить свой материал, нажмите значок рядом с заголовком. На телефоне переключайтесь между столбцами по названиям.</p>
 <h3>Код сборки</h3><p>Введите цифры в поля B, C, D, E, например 1252, и нажмите «Пуск» или Enter. Чтобы вставить целый код с организацией, скопируйте его в любое поле. Изменения в списках сразу видны на картинке. Тёмная рамка на кнопке подтверждает сборку. Для готовых образцов можно повторить сочетание по коду, например ЛП-B5C4D15E8. Чтобы перенести свои фото и надписи, скачайте проект.</p>
 <h3>Просмотр и печать</h3><p>Перетаскивайте фигурку, регулируйте масштаб или разверните кадр на весь экран. Сюжет и свой силуэт видны на иллюстрации. В 3D вы увидите стилизованную модель без этих дополнений. «Подставка» открывает три кольца с гравировкой и выгрузку комплекта для пробной печати.</p>
 <h3>Календарь и блокнот</h3><p>Кнопка «Календарь» открывает месяц на месте картинки. Чтобы вернуться к изображению, нажмите её ещё раз. Задачу можно перетащить из списка справа на дату и обратно или выбрать дату при редактировании. Выберите день и добавьте событие. Дни рождения повторяются ежегодно. Кнопка «Записать» открывает блокнот на выбранную дату. Записи дня также видны в разделе «Мои задачи».</p>
 <h3>Приложения и файлы</h3><p>Четыре квадрата открывают меню. Каждая строка ведёт на отдельный сайт с четырьмя разделами. Кнопка с сеткой возвращает к конструктору. Кнопка «Сравнить версии» рядом с шестерёнкой показывает текущий и прежние варианты сайта. Через «Передать» можно скопировать ссылку на сборку или скачать проект со своими материалами. Для настройки, сохранения и экспорта нажмите на шестерёнку.</p>
 <p>Профиль, герои и записи хранятся в этом браузере. Для переноса героя используйте «Экспорт» → «Проект» и «Открыть проект». Файл может содержать фотографии. Передавайте их с согласия участников.</p>`));
function download(blob,filename){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
}
const choices=[
 ['stand','disks','Фигурка с подставкой · ZIP','Три кольца и фигурка на круглой площадке · 4 STL'],
 ['frame','picture','Сцена · PNG','Весь кадр без кнопок, 2160 × 1440 пикселей'],
 ['cutout','users','Герой без фона · PNG','Персонаж на прозрачном фоне'],
 ['holiday','picture','Открытка со звуком · HTML','Иллюстрация, портрет и голосовое поздравление'],
 ['card','picture','Иллюстрация с Мишуткой · PNG','Ваш герой и талисман с личным пожеланием'],
 ['pair','cube','Голова и корпус · ZIP','Два файла STL для раздельной печати, размеры и зазоры'],
 ['head','cube','Только голова · STL','Портрет с гнездом для крепления'],
 ['body','cube','Только корпус · STL','Фигурка на подставке со штифтом'],
 ['solid','cube','Цельная фигурка · STL','Одноцветная модель с именной подставкой'],
 ['color','cube','Цветная фигурка · 3MF','Цвета и текстура лица для совместимых программ'],
 ['clip','movie','Видеопоздравление · MP4','Вращение 3D-фигурки с вашей надписью, без звука'],
 ['angles','picture','Четыре ракурса · ZIP','Вид спереди, сзади и с двух сторон на белом фоне'],
 ['project','folder','Проект · .vahta','Герой и бригада для другого устройства']
];
function exportsDialog(){
 dialog('Экспорт',(h.cutout?'<p class="hint">Для 3D и видеопоздравления используется модель «'+poses[h.pose]+'». Свой силуэт доступен в PNG и проекте.</p>':'')+'<div class="outList">'+choices.map(([k,i,t,s])=>'<button class="btn" id="out_'+k+'">'+icon(i)+'<div><b>'+t+'</b><small>'+s+'</small></div></button>').join('')+'</div><p class="hint">Высота фигурки без поворотных дисков '+h.height+' мм. В 3D и видео попадает основной герой. Сюжет виден на иллюстрации и в PNG. Перед печатью проверьте модель в слайсере.</p><p class="hint">Для внешних сервисов можно скачать героя без фона или четыре ракурса. Файлы передаёте только вы.</p><p class="altFoot"><a target="_blank" rel="noopener noreferrer" href="https://hunyuan3d.info/">Hunyuan 3D ↗</a><a target="_blank" rel="noopener noreferrer" href="https://aiprintgen.ru/">AIPrintGen ↗</a></p>');
 for(const [k] of choices)button('out_'+k,()=>{
 if(k==='holiday')return holidayDialog();
 if(k==='card')return cardDialog();
 if(k==='stand')return standDialog();
 if(k==='clip'){
 dialog('Видеопоздравление','<label for="greet" class="rowlabel">Надпись над фигуркой</label><input type="text" id="greet" maxlength="58" value="Привет с вахты!"><label class="rowlabel" for="duration">Длительность</label><select id="duration"><option value="5">5 секунд</option><option value="8">8 секунд</option></select><p class="hint">Квадратное видео 720 × 720 без звука. Ролик создаётся на вашем устройстве. Оставьте вкладку открытой до завершения.</p><div class="foot"><button class="btn" id="back">Назад</button><button class="btn primary" id="record">Создать MP4</button></div>');
 button('back',exportsDialog);button('record',()=>output(k,$('greet').value.trim(),+$('duration').value));
 }else output(k);
 });
}
button('export',()=>confirmDraft(exportsDialog));
async function output(k,msg,seconds){
 const s=h,base=(s.name.trim().replace(/[^\p{L}\d_-]+/gu,'-')||'Вахта');
 const signal=dialog('Подготовка файла','<p role="status" id="wait">Готовим файл…</p><progress id="bar" max="1"></progress><div class="foot"><button class="btn" id="cancel">Отмена</button></div>');
 button('cancel',close);
 const report=t=>{if(!signal.aborted)$('wait').textContent=t};
 let file,ext;
 try{
 if(k==='project'){
 file=new Blob([JSON.stringify({format:'vahta-1',person:clean(s)})],{type:'application/octet-stream'});ext='.vahta';
 }else if(k==='frame'){
 const a=surface(2160,1440);arrange(a,await preload(s),{top:64,bottom:94,...cam});
 file=await png(a);ext='-сцена.png';
 }else if(k==='cutout'){file=await png(await actor(s));ext='-герой.png'}
 else{
 const m=await make(s,signal,report);signal.throwIfAborted();
 if(m.depthFallback)tell('Уточнение глубины недоступно. Использован основной рельеф.');
 if(k==='angles'){file=await fourViews(m.full,s,signal,report);ext='-ракурсы.zip'}
 else if(k==='clip'){
 report('Записываем вращение фигурки…');
 file=await video(m,s,msg,seconds,f=>{if(!signal.aborted)$('bar').value=f},signal);ext='.mp4';
 }else{
 report('Проверяем замкнутость поверхности…');await new Promise(r=>setTimeout(r,40));signal.throwIfAborted();
 file=await printFile(m,s,k);ext='-'+s.height+'мм'+({head:'-голова.stl',body:'-корпус.stl',pair:'-детали.zip',solid:'.stl',color:'.3mf'}[k]);
 }
 }
 signal.throwIfAborted();
 download(file,base+ext);
 if(k==='clip'){
 const local=dialog('Видео готово','<video controls playsinline autoplay muted loop style="width:100%;max-height:54vh;border-radius:15px"></video><div class="foot"><button class="btn primary" id="again">Скачать ещё раз</button></div>');
 const url=URL.createObjectURL(file);$('inner').querySelector('video').src=url;
 local.addEventListener('abort',()=>URL.revokeObjectURL(url),{once:true});button('again',()=>download(file,base+ext));
 }else{close();tell('Файл подготовлен · '+base+ext)}
 }catch(e){
 if(signal.aborted)return;
 $('wait').textContent='Не удалось создать файл.';$('bar').hidden=true;$('cancel').textContent='Назад';button('cancel',exportsDialog);
 warn(/[\u0400-\u04ff]/.test(e.message)?e.message:'Проверьте соединение и попробуйте ещё раз на компьютере.');
 }
}


// Collection navigation. Company presets do not discard a custom portrait.
function storyChange(story,source=h){
 const {place,...settings}=storySettings(story);
 const keep=source.job==='other'||!byPose[source.pose]&&!['chef','welder'].includes(source.job)||byPose[source.pose]&&source.job!==byPose[source.pose].job;
 return {...settings,cutout:null,...(keep?{job:source.job}:{})};
}
function chooseStory(story){
 clearCam();set(storyChange(story));
}
function catalog(){pickPanel('pose')}
function pickPanel(type,index,hero){
 const staged=['company','background','face','pose'].includes(type);
 hero??=staged?panels.current():h;
 choosePanel({type,index,hero,dialog,warn,close,tell,storyChange:s=>storyChange(s,hero),upload:requestPhoto,openCutout:ownPose,
   choose(fields){
     if(staged){panels.choose(fields);panels.showRow();return}
     set(fields);
     if(type==='job'&&fields.job==='other'){$('settings').click();$('otherJob').focus()}
   }});
}
function ownPose(){
 openCutout({dialog,icon,warn,back:()=>pickPanel('pose'),apply:cutout=>{
   close();panels.choose({cutout});panels.showRow();
 }});
}
let dialogTicket=0;
async function openSection(type,index){
 const ticket=++dialogTicket;
 if(type==='plot')return panels.openPlots(index);
 if(type==='catalog'){panels.showRow();return}
 if(type==='resume')return openResume({dialog,icon,hero:panels.current()});
 if(type==='song')return openSong({dialog,icon,hero:panels.current(),upload:index==='upload'});
 if(type==='company'&&index==='upload')return pickPanel('company','upload');
 if(type==='face'&&index==='own')return pickPanel('face');
 if(type==='card'&&index==='audio')type='audio';
 if(index==='upload'){
   if(type==='card')return pickOwnCard({dialog,download,icon,warn,png,hero:h,thumb});
   const sample=['audio','hello','newyear'].indexOf(type);
   if(sample>=0)return requestPhoto({sample});
   if(type==='pose')return ownPose();
   return requestPhoto({background:type==='background'});
 }
 if(type==='card')return holidayDialog(index);
 if(['face','pose','background','job','outfit','company'].includes(type))return pickPanel(type,index);
 const action=['audio','hello','newyear'].indexOf(type);
 const signal=dialog('Образцы поздравлений','<p>Загружаем…</p><progress></progress>');
 try{
   if(action>=0){
     const {openSamples}=await import('./samples.mjs?v=studio12');
     if(!signal.aborted&&ticket===dialogTicket)openSamples({dialog,icon,warn,index:action,hero:panels.current(),upload:sample=>requestPhoto({sample})});
   }
 }catch(e){if(!signal.aborted){$('inner').querySelector('progress')?.remove();$('inner').firstElementChild.textContent='Раздел пока не открылся. Обновите страницу или проверьте соединение.';console.error(e)}}
}
for(const b of document.querySelectorAll('[data-section]')){
 b.setAttribute('aria-haspopup','dialog');b.onclick=()=>openSection(b.dataset.section);
}
button('resumeNav',()=>openSection('resume'));
for(const [key,type] of Object.entries({jobPicker:'job',outfitPicker:'outfit'}))button(key,()=>pickPanel(type));
let previousStory='';
button('catalog',catalog);
button('simple',()=>{if(byPose[h.pose])set({pose:'cross'});else if(previousStory)chooseStory(byPose[previousStory]);else catalog()});
// The mascot is an independent solid, so that it can be printed at a different size.
let bearMesh,bearSize=65;
button('mascot',assistant);
button('holiday',()=>holidayDialog(0));

function holidayDialog(index=0,wish){openHoliday({dialog,download,icon,warn,png,index,wish,hero:panels.current(),thumb})}
function stageFromGuide(fields){panels.choose(fields);panels.showRow()}
function assistant(){
 openGuide({dialog,close,getHero:()=>panels.current(),run(action,value){
   if(action==='faces'||action==='places'){

     return pickPanel(action==='faces'?'face':'background');
   }
   if(action==='story'&&Object.hasOwn(byPose,value))return stageFromGuide(storyChange(byPose[value],panels.current()));
   if(action==='place'&&Object.hasOwn(places,value))return stageFromGuide({place:value,background:null});
   if(action==='describe'&&typeof value==='string'){
     if(panels.pending()){panels.accept();justCreated=false}
     const d=describe(value);
     if(!Object.keys(d).length){$('brief').click();$('prompt').value=value;return}
     if(d.company&&d.company!==h.company)Object.assign(d,{...fieldsForOrg(h,d.company),...d});
     toggle(false);clearCam();set(d);return;
   }
   const acts={...extraTools,...hub,versions:()=>$('versions').click(),share:()=>$('quickShare').click(),phone:()=>$('quickCall').click(),resume:()=>openSection('resume'),song:()=>openSection('song'),stand:()=>confirmDraft(standDialog),bear:mascotDialog,stories:catalog,photo:()=>$('upload').click(),samples:()=>openSection('hello'),sound:()=>openSection('audio'),newyear:()=>openSection('newyear'),overview:()=>openSection('catalog'),
    settings:()=>$('settings').click(),export:()=>confirmDraft(exportsDialog),shelf:()=>shelf(),card:()=>cardDialog(value),holiday:()=>holidayDialog(0,value),
    spin:()=>confirmDraft(()=>{if(mode)turnAround();else $('rotate').click()}),crew:()=>{toggle(false);shelf(true)},project:()=>confirmDraft(()=>output('project'))};
   if(Object.hasOwn(acts,action))return acts[action]();
 }});
}
function mascotDialog(){
 const s=h;
 const signal=dialog('Мишутка · талисман «Вахтовика»',
 '<div class="bearView"><img id="bearImg" alt="Медвежонок Мишутка в каске"><canvas id="bear3d" tabindex="0" hidden aria-label="Вращайте талисман мышью или пальцем"></canvas><button id="spinBear" class="btn">'+icon('cube')+'В 3D</button><span id="bearLoad" hidden role="status"></span></div>'+
 '<button class="btn primary" id="bearHug">'+icon('users')+'В обнимку с Мишуткой</button>'+
 '<button class="btn" id="bearScene" '+(s.pose==='hug'?'hidden':'')+'>'+icon(s.mascot?'minus':'plus')+(s.mascot?'Убрать со сцены':'Добавить на сцену')+'</button>'+
 '<button class="btn" id="bearCardBtn">'+icon('picture')+'Открытка с Мишуткой</button>'+
 '<div class="line bearOpts"><label for="bearHeight">Высота талисмана</label><select id="bearHeight">'+[45,55,65,80,100,120,150].map(mm=>'<option value="'+mm+'">'+mm+' мм</option>').join('')+'</select></div>'+
 '<div class="bearTools"><button class="btn" id="bearSTL">'+icon('download')+'STL</button><button class="btn" id="bearMF">'+icon('download')+'3MF в цвете</button></div>'+
 '<p class="hint">В сюжете «В обнимку с Мишуткой» герой и медвежонок соединены. Можно скачать и Мишутку отдельно. В разделе «Подставка» введите надписи в нужном регистре и нажмите «Сохранить надписи». Список «Мои надписи» хранится в этом браузере. Скачайте комплект из четырёх STL для пробной печати. В режиме 3D можно рассмотреть точную форму файла перед скачиванием.</p>');
 const picture=$('bearImg'),canvas=$('bear3d'),loading=$('bearLoad'),spin=$('spinBear'),height=$('bearHeight');
 get('bear').then(img=>{if(!signal.aborted)picture.src=img.toDataURL?.()||img.src}).catch(()=>{picture.src='art/bear.webp'});
 let v;
 height.value=bearSize;height.onchange=()=>bearSize=+height.value;
 button('bearHug',()=>{close();chooseStory(byPose.hug);if(!mode)toggle(true)});
 button('bearScene',()=>{close();clearCam();set({mascot:!s.mascot});if(mode)toggle(false)});
 button('bearCardBtn',cardDialog);
 const buttons=[spin,$('bearSTL'),$('bearMF'),height];
 async function act(k){
   const subject={pose:'bear',tint:0,face:0,hat:0,height:bearSize};
   buttons.forEach(b=>b.disabled=true);loading.textContent='Собираем фигурку…';loading.hidden=false;
   try{
     if(!bearMesh)bearMesh=await prepareBear(signal);
     signal.throwIfAborted();
     if(k==='view'){
       if(!v){
         v=makeViewer(canvas);signal.addEventListener('abort',()=>v.destroy?.(),{once:true});
         dye(subject);v.set(bearMesh);
       }
       picture.hidden=!picture.hidden;canvas.hidden=!picture.hidden;
       spin.innerHTML=picture.hidden?icon('picture')+'Эскиз':icon('cube')+'В 3D';
       if(!canvas.hidden){dye(subject);v.draw()}
     }else{
       loading.textContent='Готовим файл…';
       const file=await printFile({full:bearMesh},subject,k);
       signal.throwIfAborted();download(file,'Мишутка-'+bearSize+'мм.'+(k==='color'?'3mf':'stl'));
     }
   }catch(e){if(!signal.aborted)warn(e.message)}
   finally{loading.hidden=true;buttons.forEach(b=>b.disabled=false)}
 }
 signal.addEventListener('abort',()=>{dye(h);if(mode)viewer.draw()},{once:true});
 spin.onclick=()=>act('view');button('bearSTL',()=>act('solid'));button('bearMF',()=>act('color'));
}
async function cardDialog(wish){
 const signal=dialog('Открытка с Мишуткой','<canvas id="bearCard" width="1620" height="1080" aria-label="Предпросмотр открытки"></canvas><label class="rowlabel" for="wish">Ваше пожелание</label><input type="text" id="wish" maxlength="45" value="Привет с вахты!"><div class="foot"><button class="btn" id="backBear">Мишутка</button><button class="btn primary" id="saveCard" disabled>'+icon('download')+'Скачать PNG</button></div>');
 button('backBear',mascotDialog);
 const canvas=$('bearCard'),input=$('wish'),save=$('saveCard');
 if(typeof wish==='string'&&wish.length<=45)input.value=wish;
 try{
   const data=await preload({...h,mascot:h.pose!=='hug'});
   if(signal.aborted)return;
   const redraw=()=>postcard(canvas,data,input.value);
   redraw();input.oninput=redraw;save.disabled=false;
   save.onclick=async()=>{
     try{const blob=await png(canvas);if(!signal.aborted){download(blob,'Вахта-Мишутка.png');close()}}
     catch(e){if(!signal.aborted)warn(e.message)}
   };
 }catch(e){if(!signal.aborted)warn(e.message)}
}
function standDialog(){
 openStand({dialog,modal,source:h,make,historyKey,dye,makeViewer,icon,download,tell,warn,
  commit:fields=>{
    if(Object.keys(fields).some(k=>h[k]!==fields[k]))set(fields,'stand');
  },
  restore:()=>{dye(h);if(mode)viewer.draw()}
 });
}

const extraTools=mountStudio({dialog,modal,icon,close,tell,warn,download,getHero:()=>h,
  usePhoto:(file,kind)=>kind==='background'?changeBackground(file):addPhoto(file),
  applyName:(name,job)=>confirmDraft(()=>set(job?{name,job:'other',otherJob:job}:{name})),companies:()=>pickPanel('company'),models:()=>pickPanel('pose'),
  map:()=>openMap({hero:panels.current(),dialog,warn,close,choose:stageFromGuide,tell}),
  village:()=>openVillage({dialog,modal,icon,tell}),guide:assistant,
  saveHero:()=>save(),shelf:()=>shelf(),render:()=>{frame();viewer.draw()}
});
const panels=mountPanels({
 getHero:()=>({...h,canUndo:undo.length>0,canRedo:redo.length>0}),openSection,storyChange,tell,dialog,close,
 preview(draft){
   if(mode&&(draft.cutout||draft.plot!==h.plot))toggle(false);
   else if(mode){
     $('visual').style.backgroundImage=draft.background?'url("'+draft.background+'")':'url("art/'+draft.place+'.webp")';
     sculpt(draft,190);
   }else picture(draft)
 },
 apply(fields){
   clearCam();justCreated=true;const changed=Object.keys(fields).length>0;
   if(mode){if(panels.current().cutout||fields.cutout||'plot' in fields)toggle(false);else viewer.preset('home')}
   if(changed)set({...fields,id:''});
   else if(mode){viewer.preset('home');sculpt();panels.render()}else{picture();panels.render()}
 }
});
function restoreChoices(record){
 if(!record||!Object.hasOwn(poses,record.pose)||!Object.hasOwn(places,record.place)||!Object.hasOwn(jobs,record.job)||!Number.isInteger(record.face)||record.face<0||record.face>=5||!Number.isInteger(record.tint)||!Number.isInteger(record.hat)||!coats[record.tint]||!hats[record.hat]||typeof record.company!=='string')return null;
 const {company,place,face,pose,tint,hat,job}=record;
 if(company&&!Object.hasOwn(companies,company)&&!/^branch[0-9]+$/.test(company))return null;
 const org=fieldsForOrg(initial(),company);
 if(!org)return null;
 return {...org,place,face,pose,tint,hat,job,plot:plots.some(p=>p.id===record.plot)?record.plot:'none'};
}
$('plotFile').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';
 if(!file)return;
 try{
  const plotImage=await readBackground(file);
  panels.choose({plot:'own',plotImage});panels.showRow();
  tell('Фотография добавлена к сюжету.');
 }catch(error){tell(error.message||'Не удалось загрузить изображение.')}
};
let figures=null,figureEpoch=0;
async function onFigure(active){
 const epoch=++figureEpoch,host=$('figPanes');
 figures?.destroy();figures=null;
 host.hidden=!active;
 if(active&&mode)toggle(false);
 panels.figure(active);
 if(!active)return;
 try{
  const {mountFigurePreviews}=await import('./figures12.mjs?v=studio12');
  if(epoch!==figureEpoch)return;
  figures=mountFigurePreviews(host,{getHero:()=>panels.current(),tell,
   clip:()=>confirmDraft(()=>output('clip','',4)),
   preview:async(hero,signal)=>{
    const model=await make(hero,signal,()=>{});
    signal.throwIfAborted();
    return video(model,hero,'',4,()=>{},signal);
   }});
 }catch(error){if(epoch===figureEpoch){tell('Не удалось открыть предпросмотр. Обновите страницу.');console.error(error)}}
}
document.addEventListener('vahta:preview',()=>figures?.refresh());
const hub=initHub({onFigure,dialog,close,tell,icon,getHero:()=>panels.current(),select:openSection,
 card:text=>holidayDialog(3,text),
 shareCode:()=>panels.shareCode(),exportProject:()=>confirmDraft(()=>output('project'))
});
$('destinations').querySelector('[data-section=hello]').addEventListener('cardaudio',()=>openSection('audio'));
const remembered=panels.restore();
Object.assign(h,restoreChoices(remembered?.shown)||{});
panels.hydrate(remembered,restoreChoices);
bindDrops();sync();display();
function receiveBuild(){
 const code=new URLSearchParams(location.hash.slice(1)).get('build');
 if(code===null)return;
 if(code.length>64||!panels.loadCode(code))tell('Не удалось открыть сборку. Проверьте код в ссылке.');
 history.replaceState(history.state,'',location.pathname+location.search);
}
window.addEventListener('hashchange',receiveBuild);
receiveBuild();

hub.start();
