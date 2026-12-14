'use strict';
(() => {
  const modes=[...document.querySelectorAll('[data-mode]')];
  Brief.bind();
  const names={lace:'Оформление жетона',photo:'Макет по фото',compose:'Готовые сюжеты',custom:'Свой рисунок',catalog:'Каталог жетонов'};
  let recording=false,figureModule,batchModule;
  function mode(){
    return LaceUI.open()?'lace':JetonPhoto.isActive()?'photo':JetonAI.isActive()?'compose':JetonEditor.isEnabled()?'custom':'catalog';
  }
  function exports() {
    const ready=!!active&&!$('product').hidden&&!$('dxf').disabled;
    $('ai').hidden=mode()!=='custom';
    $('mp4').hidden=$('corel').hidden=false;
    $('mp4').disabled=!ready||recording;
    $('corel').disabled=!ready;
    $('corel').textContent='SVG';$('corel').title='Векторный SVG 1:1 для CorelDRAW';
    $('corel').setAttribute('aria-label','Скачать SVG для CorelDRAW');
    $('tagExports').classList.toggle('not-ready',!ready);
    if(!ready)$('tagFeedback').hidden=true;
  }
  function sync(){
    const m=mode();
    $('tagModes').hidden=false;
    $('catalogHeading').textContent=names[m];
    modes.forEach(b=>b.setAttribute('aria-pressed',String(m===b.dataset.mode)));
    exports();
  }
  function choose(key){
    const old=mode();if(old===key)return;
    Brief.stop();
    if(old==='lace')LaceUI.toggle(false);
    else if(old!=='catalog')$(old+'Toggle').click();
    if(key==='lace')LaceUI.toggle(true);
    else if(key!=='catalog')$(key+'Toggle').click();
    else if(old==='lace'){updateTitle();loadSelection()}
    $('showPhoto').hidden=key!=='lace';
    $('tagFeedback').hidden=true;
    sync();
  }
  modes.forEach(b=>b.onclick=()=>choose(b.dataset.mode));

  // Parse the inscription separately. Words printed on the item are never a scene cue.
  const promptSheet=$('promptSheet'),description=$('description'),proposal=$('tagProposal'),words=$('proposedWords'),style=$('proposedStyle');
  const promptStatus=$('descriptionSpeech'),suggest=$('suggestTag');
  let choosing=null;
  function cancelSuggestion(){
    choosing?.abort();choosing=null;suggest.disabled=false;suggest.textContent='Подобрать';
  }
  $('openBrief').onclick=()=>{promptSheet.showModal();description.focus()};
  promptSheet.addEventListener('close',cancelSuggestion);
  window.addEventListener('hashchange',()=>{if(promptSheet.open)promptSheet.close()});
  description.oninput=()=>{cancelSuggestion();proposal.hidden=true;promptStatus.textContent=''};
  const samples={
    victoryPrompt:'Полированный металлический жетон. Сквозная надпись «День Победы» изящным каллиграфическим шрифтом. Буквы переплетаются, сквозь узор видна ткань.',
    cityPrompt:'Жетон на память о белых ночах с надписью «Я люблю Россию»',
    fieldPrompt:'Хочу жетон на память о летнем луге. Текст «С любовью»'
  };
  for(const [id,value] of Object.entries(samples))$(id).onclick=()=>{description.value=value;description.oninput();$('tagPrompt').requestSubmit()};
  function checkText(){
    const lace=['lace','block'].includes(style.value);
    const max=lace?22:30,t=words.value.trim();
    const size=lace?(/широк|46\s*[×хx*]\s*66|wide/iu.test(description.value)?'46 × 66':'33 × 58'):(/д\.?0?90|d\.?0?90|24\s*[×хx*]\s*43|прорез/iu.test(description.value)?'24 × 43':'33 × 58');
    $('proposalSize').textContent=size+' мм · '+t.length+' из '+max+' знаков.'+(t.length>max?' Сократите надпись.':!t?' Укажите надпись.':'');
    $('buildProposal').disabled=!t||t.length>max;
    return size;
  }
  words.oninput=style.onchange=checkText;
  $('tagPrompt').onsubmit=async ev=>{
    ev.preventDefault();cancelSuggestion();proposal.hidden=true;
    const raw=description.value.trim().replace(/\s+/g,' ');
    if(!raw){promptStatus.textContent='Опишите жетон или выберите пример.';description.focus();return}
    const quotes=Array.from(raw.matchAll(/[«“„"]([^»“”"]{1,160})[»“”"]/gu));
    const q=quotes.find(m=>/(?:надпис[а-яё]*|текст[а-яё]*|фраз[а-яё]*|напиш[а-яё]*|text|words|inscription)\s*[:—-]?\s*$/iu.test(raw.slice(0,m.index)))||quotes.at(-1);
    const body=raw.replace(/[«“„"][^»“”"]{1,160}[»“”"]/gu,' ').trim();
    const tail=raw.match(/(?:надпис[ьиюе]+|текст(?:ом)?|фраз(?:ой|а|у)|напиш(?:и|ите)|напечатай|напечатать|надо написать|слова|text|inscription)\s*[:—-]?\s+([^.;]+)/iu)?.[1];
    let caption=q?.[1]||tail||(/^.{1,22}$/u.test(raw)&&!/жетон|брелок|сувенир|хочу|сделай|подарок|кулон|нарисуй|создай|вырежи|картинк|шрифт|узор|стиль|трафарет|каллиграф/iu.test(raw)?raw:'');
    if(!q&&/день победы/iu.test(raw))caption='День Победы';
    if(!q&&/я люблю россию/iu.test(raw))caption='Я люблю Россию';
    if(!q&&caption)caption=caption[0].toLocaleUpperCase('ru')+caption.slice(1);
    const context=(q?body:raw.replace(tail||caption,'')).replace(/[.;:,!]/g,' ').replace(/\s+/g,' ').trim();
    const token=choosing=new AbortController();
    let choice='',byModel=false,failed=false;
    suggest.disabled=true;suggest.textContent='Подбираем…';
    promptStatus.textContent='Подбираем оформление. Первая загрузка ruBERT занимает 12 МБ.';
    try{
      if(context){
        const {infer}=await import('./ai/local.mjs');
        if(token!==choosing)return;
        const {key,confidence}=await infer('tag',context,token.signal);
        if(key!=='none'&&confidence>=.69){choice=key;byModel=true}
      }
    }catch{failed=true}
    if(choosing!==token)return;
    cancelSuggestion();
    let explicit='';
    if(/только (?:буквы|текст|надпись)|без (?:сюжет|рисунк)|text only/iu.test(body))explicit='lace';
    else if(/(санкт[- ]?)?петербург|питер(?:[аеу]|ом|ск|$|\s)|петропавловск|разводн[а-я]* мост|saint petersburg/iu.test(body))explicit='petersburg';
    else if(/цвето(?:к|чн)|цветы|полев[а-я]* цвет|ромашк|flower|floral/iu.test(body))explicit='flower';
    else if(/каллиграф|ажур|курсив|пропись|трафарет|сквозн|calligraph|filigree|cursive|stencil/iu.test(body))explicit='lace';
    if(/печатн|прямы[ем] букв|block letter/iu.test(body)&&(!explicit||explicit==='lace'))explicit='block';
    if(explicit&&explicit!==choice){byModel=false;choice=explicit}
    style.value=choice||'lace';words.value=caption.trim();proposal.hidden=false;checkText();
    promptStatus.textContent=(failed?'ruBERT недоступна. ':'')+(byModel?'ruBERT предложила оформление. ':choice?'Нашли оформление по описанию. ':'За основу взяли ажурную надпись. ')+'Проверьте текст и стиль. Фон и освещение из описания в чертёж не входят.';
    $('buildProposal').scrollIntoView({block:'nearest'});
  };
  proposal.onsubmit=ev=>{
    ev.preventDefault();const size=checkText();if($('buildProposal').disabled)return;
    const text=words.value.trim(),theme=style.value;
    promptSheet.close();
    if(theme==='lace'||theme==='block'){
      const already=LaceUI.open();$('laceText').value=text;$('laceSize').value=size==='46 × 66'?'wide':'classic';
      $('laceForm').elements.pen.value=theme==='block'?'block':'script';
      if(already)$('laceForm').requestSubmit();else choose('lace');
    }else{
      choose('compose');JetonAI.reset();$('composeShape').value=size==='24 × 43'?'d090':'oval';
      $('composeTheme').value=theme;$('composePhrase').value=text;$('composeForm').requestSubmit();
    }
  };
  let ready=false;
  window.studioTagsReady=()=>{ready=true;$('openBrief').disabled=false;sync();route()};
  new MutationObserver(exports).observe($('dxf'),{attributes:true,attributeFilter:['disabled']});
  $('openPetersburg').onclick=()=>{
    choose('compose');JetonAI.reset();$('composeShape').value='oval';$('composeTheme').value='petersburg';$('composePhrase').value='Я люблю Россию';
    $('composeForm').requestSubmit();window.scrollTo(0,0);
  };
  $('corel').onclick=()=>{
    if(active)downloadFile(new Blob([jetonVectorSvg(active.geometry)],{type:'image/svg+xml'}),exportName()+'.svg');
  };
  $('mp4').onclick=async()=>{
    if(!active||recording)return;
    const selection=active,filename=exportName(),box=$('tagFeedback');
    recording=true;exports();
    function note(value,error=false){
      if(selection!==active)return;
      box.hidden=false;box.textContent=value;box.classList.toggle('error',error);
    }
    note('Готовим видео…');
    try{
      const data=await JetonSoftware3D.movie(selection,p=>note('Создаём MP4 · '+Math.round(p*100)+'%'));
      downloadFile(data,filename+'.mp4');note('Видео MP4 готово.');
    }catch{note('Не удалось создать видео. Проверьте подключение и повторите.',true)}
    finally{recording=false;exports();if(selection!==active)box.hidden=true}
  };
  function route(){
    const hash=location.hash;
    const figure=hash==='#figures';
    const batch=hash==='#series'||hash==='#series-figures';
    $('series').hidden=!batch;
    document.body.classList.toggle('series-mode',batch);
    $('seriesTab').setAttribute('aria-current',batch?'page':'false');
    const inbound=hash.startsWith("#request=");
    const home=inbound||(!hash&&!location.search)||hash==='#home';
    document.body.classList.toggle('home',home);
    $('showcase').hidden=!home;$('aboutOpen').hidden=!home&&!batch;
    $('homeTab').setAttribute('aria-current',home?'page':'false');
    $('figureStudio').hidden=$('figureExports').hidden=!figure;
    $('tagStudio').hidden=$('tagExports').hidden=figure||home||batch;
    document.body.classList.toggle('figure-mode',figure);
    $('tagTab').setAttribute('aria-current',figure||home||batch?'false':'page');
    $('figureTab').setAttribute('aria-current',figure?'page':'false');
    if(inbound){
      import('./transfer.mjs').then(mod=>{if(location.hash===hash)mod.receive(hash)});
    }else if($('collect').open)$('collect').close();
    if(batch){
      batchModule??=import('./series.mjs').then(mod=>mod.init()).catch(e=>{
       $('batchInfo').textContent='Не удалось открыть серию. Проверьте подключение и обновите страницу.';batchModule=null;
      });
      batchModule.then(mod=>{if(location.hash===hash)mod?.setMode(hash==='#series-figures'?'fig':'tag')});
    }else if(figure){
      figureModule??=import('./figures.mjs').then(mod=>mod.initFigures()).catch(()=>{
        $('figureWait').textContent='Не удалось открыть модуль фигурки. Обновите страницу.';
        figureModule=null;
      });
      figureModule.then(view=>view?.draw());
    }else if(!home&&ready){
      if(hash==='#victory'){
        if(LaceUI.open())LaceUI.sample();else{LaceUI.reset();choose('lace')}
      }
      else if(hash==='#petersburg')$('openPetersburg').click();
      else if(hash==='#catalog')choose('catalog');
      else if(hash==='#photos')choose('photo');
      else if(hash==='#tags'&&!active&&mode()==='photo'&&!$('photoItems').children.length)choose('lace');
      if(active)requestAnimationFrame(()=>{if(active)drawFixedPlan()});
      sync()
    }
    window.scrollTo(0,0);
  }
  $('aboutOpen').onclick=()=>$('about').showModal();
  window.addEventListener('hashchange',route);route();
})();
