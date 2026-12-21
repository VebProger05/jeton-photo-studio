// Each upload keeps the context of its section. The portrait button (#upload)
// is wired separately by the editor, including its drag-and-drop target.
export function mountPanels(openSection){
 const controls=document.getElementById('controls');
 for(const button of controls.querySelectorAll('[data-load]')){
   button.onclick=()=>openSection(button.dataset.load,'upload');
 }
 for(const button of controls.querySelectorAll('[data-preview]')){
   button.onclick=()=>openSection(button.dataset.preview);
 }
 const jump=document.getElementById('panelJump');
 const cards=document.getElementById('cardsRow').closest('section');
 const desktop=matchMedia('(min-width: 781px)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function syncJump(){
   const atEnd=controls.scrollHeight-controls.scrollTop-controls.clientHeight<12;
   const showUp=(!desktop.matches||document.body.classList.contains("stacked"))||atEnd||cards.getBoundingClientRect().top<controls.getBoundingClientRect().top+18;
   if(jump.dataset.up!==String(showUp)){
     jump.dataset.up=String(showUp);
     jump.querySelector('span').textContent=showUp?'К настройкам героя':'Открытки и ролики';
   }
   jump.parentElement.hidden=desktop.matches&&!document.body.classList.contains("stacked")&&controls.scrollHeight<=controls.clientHeight;
 }
 jump.onclick=()=>{
   const behavior=reduced.matches?'instant':'smooth';
   const up=jump.dataset.up==='true';
   const target=up?controls.querySelector('.identityTop'):cards;
   target.querySelector('button').focus({preventScroll:true});
   if((!desktop.matches||document.body.classList.contains("stacked"))){window.scrollTo({top:0,behavior});return}
   const top=up?0:target.getBoundingClientRect().top-controls.getBoundingClientRect().top+controls.scrollTop;
   controls.scrollTo({top,behavior});
 };
 controls.addEventListener('scroll',syncJump,{passive:true});
 window.addEventListener('resize',syncJump);
 const sizes=new ResizeObserver(syncJump);
 sizes.observe(controls);
 for(const part of controls.querySelectorAll('.block,.identityTop'))sizes.observe(part);
 syncJump();
}
