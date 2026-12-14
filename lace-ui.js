'use strict';
window.LaceUI=(()=>{
 let generation=0,assets,variants=[],last='',initial=true;
 const status=$('laceStatus'),form=$('laceForm'),go=$('laceGo'),bar=$('laceChoices');
 const open=()=>!form.hidden;
 const jump=document.createElement('button');jump.className='action';jump.id='jumpLace';jump.textContent='Посмотреть в 3D ↓';jump.type='button';jump.hidden=true;
 jump.onclick=()=>$('product').scrollIntoView({block:'start'});bar.after(jump);
 function msg(str,error=false){status.textContent=str;status.hidden=!str;status.classList.toggle('error',error)}
 function discard(){
   generation++;jump.hidden=true;go.disabled=false;active=null;viewer.clear();$('product').hidden=true;$('dxf').disabled=$('pdf').disabled=true;bar.replaceChildren();
   $('tagFeedback').hidden=true;variants=[];msg('');$('message').textContent='';
 }
 function toggle(on){
   if(on===open())return;
   loadVersion++;discard();form.hidden=!on;$('catalogMain').hidden=on;planZoom=1;
   document.body.classList.toggle('lace-mode',on);$('showPhoto').hidden=!on;
   if(on)generate(false);
 }
 function select(index,scroll=false){
   if(!open()||!variants[index])return;
   jump.hidden=false;active=variants[index];$('designName').textContent=active.design.name;
   bar.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));
   $('tagName').textContent=active.geometry.w+' × '+active.geometry.h+' мм';$('tagFeedback').hidden=true;
   renderViews();$('dxf').disabled=$('pdf').disabled=false;
   msg('Цельный контур. Минимальное расстояние между контурами — '+format(active.gap)+' мм.');
   if(scroll&&matchMedia('(max-width:700px)').matches)$('product').scrollIntoView({block:'start'});
 }
 async function generate(scroll=true){
   if(!open())return;
   const opts={phrase:$('laceText').value.trim(),shape:$('laceSize').value,style:form.elements.pen.value};
   const key=JSON.stringify(opts);
   const reuse=!initial&&key===last;
   discard();const seq=generation;go.disabled=true;
   $('message').textContent='Подбираем начертание и соединяем буквы…';msg('Готовим варианты…');
   let failure;
   try{
    assets??=Promise.all([loadCatalogDxf('d090-blank.dxf'),...['assets/stencil-glyphs.json','models/pen.json'].map(url=>jetonAsset(url).then(r=>r.json()))]).catch(()=>{assets=null;throw Error('Не удалось получить контуры. Повторите попытку.')});
    const [template,glyphs,model]=await assets;
    for(let i=0;i<3;i++){
      await new Promise(resolve=>setTimeout(resolve,22));
      if(generation!==seq)return;
      const seed=reuse?Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n/4294967296):[.5,.5,.5];
      let v;
      try{v=JetonLace.build({...opts,template,glyphs,model,variant:i,seed})}
      catch(e){failure=e;continue}
      const n=variants.length;variants.push(v);
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Вариант '+(n+1));
      const {w,h}=v.geometry;
      b.innerHTML='<svg aria-hidden="true" viewBox="-1 -1 '+(w+2)+' '+(h+2)+'"><path transform="translate(0 '+h+') scale(1 -1)" d="'+v.path+'" fill="currentColor" fill-rule="evenodd"/></svg>';
      b.onclick=()=>select(n,true);bar.append(b);
      if(!n)select(0,scroll);else b.setAttribute('aria-pressed','false');
    }
    if(!variants.length)throw failure||Error('Не удалось создать надпись.');
    initial=false;last=key;go.textContent='Ещё варианты с ИИ';
   }catch(e){if(seq===generation){msg(e.message,true);$('message').textContent='Сократите надпись или выберите широкий жетон.'}}
   finally{if(seq===generation)go.disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();generate()};
 form.oninput=()=>{discard();go.textContent='Создать варианты с ИИ';$('message').textContent='Создайте варианты с новыми параметрами.'};
 form.onchange=e=>{if(e.target.id!=='laceText')generate(false)};
 function reset(){$('laceText').value='День Победы';$('laceSize').value='classic';form.elements.pen.value='script';initial=true;}
 function sample(scroll=false){reset();generate(scroll)}
 $('laceSample').onclick=()=>sample(true);
 $('showPhoto').onclick=()=>$('tagRender').showModal();
 return {toggle,open,reset,sample};
})();


