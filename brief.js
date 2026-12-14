'use strict';
// Interpret frequent Russian order phrases. Keep free-form requests verbatim
// in the order, even when the studio cannot represent a feature in the mesh.
window.Brief=(()=>{
  function parse(input){
    let raw=input.trim(),parts={},warnings=[];
    // Set inscription aside before reading sizes and clothing. Preserve exact quoted spelling.
    const clear=/(?:без|убер(?:и|ите)|удал(?:и|ите)|сотри|не надо)\s+(?:надпис|текст|имен|имя|подпис)[а-яё]*/iu;
    const prefix=/(?:с\s+именем|на\s+(?:подставк[уе]|табличк[еу])(?:\s+(?:напиш(?:и|ите)|написать|надпись|подпись|имя))?|надпис(?:ь|ью|и)|подпис(?:ь|ью)|зовут|напиш(?:и|ите)|имя|подпиш(?:и|ите))(?:\s+на\s+(?:подставке|табличке))?\s*[:—,–-]*\s*/iu;
    const quoted=raw.match(/[«“„"]([^»“”"]{1,160})[»“”"]/u);
    const start=raw.match(prefix);
    if(clear.test(raw)&&!quoted){parts.name='';raw=raw.replace(clear,'')}
    else if(quoted||start){
      let v;
      if(quoted){
        v=quoted[1].trim();raw=raw.replace(quoted[0],' ').replace(prefix,' ');
      }else{
        const rest=raw.slice(start.index+start[0].length);
        const segment=rest.split(/[,;\n]|\.\s|\s+(?:и\s+)?(?:высота|размер|высотой|высоту|с молотком|в каске|в белой|в синей|без каски|\d{1,3}\s*(?:см|мм))/iu)[0];
        raw=raw.slice(0,start.index)+' '+rest.slice(segment.length);
        v=segment.replace(/[.\s]+$/,'').trim();
        if(v)v=v[0].toLocaleUpperCase('ru')+v.slice(1);
      }
      if(v&&v.length<=20)parts.name=v;
      else warnings.push('Для подставки нужна надпись до 20 знаков.');
    }
    let x=raw.toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').replace(/молодк/g,'молотк');
    const words='семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать'.split(' ');
    x=x.replace(/(^|[^а-я])([а-я]+)(?=\s*(?:см|сантиметр))/gu,(all,p,w)=>words.includes(w)?p+(words.indexOf(w)+7):all);
    const size=/(?:^|[^\d])(\d{1,4})(?:[,.](\d{1,2}))?\s*(мм|миллиметр[а-я]*|см|сантиметр[а-я]*)/u;
    const n=x.match(size);
    if(n){
      const a=Number(n[1]+'.'+(n[2]||0))*(n[3][0]==='с'?10:1);
      if(a>=70&&a<=180){parts.height=5*Math.round(a/5);if(a!==parts.height)warnings.push('Высота округлена до 5 мм.')}
      else warnings.push('Допустимая высота от 70 до 180 мм.');
      x=x.replace(size,' ').replace(/(?:высот[а-я]*|размер[а-я]*)/g,' ');
    }
    const match=(key,tests)=>{for(const [re,val] of tests)if(re.test(x)){parts[key]=val;break}};
    // Keep an explicit alternative in "не X, а Y" / "Y, а не X".
    x=x.replace(/(?:^|\s)не\s+(?!надо|нуж|хочу)[^.,;]{1,55}?,?\s+а\s+(?!не\s)/g,' ').replace(/\s*[,]?\s+а не [^,;.]+/g,' ');
    const noGear=/(?:без|убери|убрать|не нужен|не нужна|сними|не надо|не хочу|никаких|не с) (?:всяких )?(?:инструмент|молот|планшет|кувалд)[а-я]*|руки (?:на (?:бедр|пояс)[а-я]*|в бок[а-я]*)|ничего (?:в рук[а-я]*|не держит)|в руках ничего|пуст[а-я]* рук|рук[а-я]* пуст[а-я]*|молоток не нужен|планшет не нужен|ни молотка[,]? ни планшета|ни планшета[,]? ни молотка/g;
    if(noGear.test(x)){parts.gear='none';x=x.replace(noGear,' ')}
    const bare=/(?:(?:без|сними|снять|убери|убрать) |не (?:нужна |надо |хочу |в )?)(?:бел[а-я]+ )?(?:каск|шлем)[а-я]*|каск[а-я]+ (?:снять|убрать|не нужна)/g;
    if(bare.test(x)){parts.hair='crop';x=x.replace(bare,' ')}
    x=x.replace(/(?:без|не хочу|не в) (?:белой |синей |делового )?(?:костюм|рубаш|пиджак|куртк|халат|доспех)[а-я]*/g,' ');
    match('clothes',[[/доспех|в латах|терракотов[а-я]+ (?:воин|арми)/,'armor'],[/халат|кимоно/,'robe'],[/делов[а-я]* костюм|пиджак|смокинг|в костюме/,'suit'],[/рубаш|рубах|сороч|бел[а-я]+ (?:форм|спецодеж)/,'shirt'],[/сигналь|оранжев|ярк[а-я]* (?:форм|куртк)|монтажни|светоотраж/,'signal'],[/син[еияюо][а-я]* (?:форм|куртк|комбинезон|спец)|голуб[а-я]* (?:форм|куртк)|темн[а-я]* (?:форм|куртк)|вахтов|спецодеж|зимн[а-я]* курт/,'polar']]);
    match('gear',[[/молот|кувалд|забива[а-я]* гвозд/,'hammer'],[/планшет|айпад/,'tablet']]);
    match('handSide',[[/прав[а-я]* (?:рук|ладон)|рук[а-я]* прав[а-я]*|справа в руке/,'right'],[/лев[а-я]* (?:рук|ладон)|рук[а-я]* лев[а-я]*|слева в руке/,'left']]);
    match('hair',[[/каск|шлем/,'helmet'],[/длинн[а-я]* волос|до плеч/,'long'],[/пуч[оаек]/,'knot'],[/коротк[а-я]* (?:стриж|волос)/,'crop']]);
    match('finish',[[/бронз/,'bronze'],[/гипс/,'stone'],[/глин|терракот/,'clay'],[/цветн|полноцвет|в цвете/,'paint']]);
    const context=x.replace(/(?:с |со |из )?(?:молот[а-я]*|планшет[а-я]*|кувалд[а-я]*)|(?:в )?(?:прав[а-я]* |лев[а-я]* )?рук[а-я]*|(?:в )?(?:бел[а-я]* )?(?:каск|шлем)[а-я]*|(?:из |в )?(?:бронз|гипс|глин|полноцвет)[а-я]*/g,' ')
      .replace(/(?:^|[\s.,;])(?:и|с|в|для|а|из)(?=[\s.,;]|$)/g,' ').replace(/[.,;:!?]/g,' ').replace(/\s+/g,' ').trim();
    return {parts,warnings,context};
  }
  function extract(input){return parse(input).parts}
  let live;
  const stop=()=>{if(live){let prev=live;live=null;prev.cancel()}};
  function voice(btn){
    const input=$(btn.dataset.voice),key=input.id;
    const help=input.closest('#photoForm')?'photoSpeech':input.closest('#customForm')?'customSpeech':input.closest('#composeForm')?'composeSpeech':null;
    const message=$(help|| (key==='laceText'?'laceSpeech':key==='description'?'descriptionSpeech':input.closest('#orderModal')?'voiceNotice':'wishStatus'));
    btn.title='Голосовой ввод. Распознавание речи может выполняться сервисом браузера.';
    function say(msg){message.hidden=false;message.textContent=msg;}
    function fallback(msg){say(msg+' Используйте микрофон клавиатуры или введите текст.');input.focus()}
    btn.onclick=()=>{
      if(input.disabled)return;
      if(live?.btn===btn){live.end();return}
      stop();
      let API=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!API)return fallback('Браузер не поддерживает диктовку.');
      if(!window.isSecureContext)return fallback('Для микрофона нужно подключение по HTTPS.');
      const original=btn.querySelector('span'),caption=original?.textContent;
      let active=true,heard=false,error=false,timer,rec;
      const done=()=>{active=false;clearTimeout(timer);btn.classList.remove('listening');btn.setAttribute('aria-pressed','false');if(original)original.textContent=caption;if(live?.btn===btn)live=null};
      try{
        rec=new API();rec.lang='ru-RU';rec.interimResults=true;rec.maxAlternatives=1;rec.continuous=false;
        live={btn,cancel(){done();rec.abort();say('Диктовка отменена.')},end(){rec.stop()}};
        rec.onresult=e=>{
          if(!active)return;
          if(!input.isConnected||input.disabled){stop();return}
          let t=Array.from(e.results,v=>v[0].transcript.trim()).join(' ').trim();
          if(!t)return;
          say(t);if(!e.results[e.results.length-1].isFinal)return;
          heard=true;
          if(key==='laceText'||key==='plinthName'||help)t=t.replace(/^(?:надпись|напиши(?:те)?|на жетоне|сделай надпись)\s*[:—-]?\s+/iu,'').replace(/\.$/,'');
          if(t.length>input.maxLength){say('Фраза слишком длинная. Оставьте до '+input.maxLength+' знаков.');return}
          input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}));
          say('Проверьте распознанный текст.');
          if(key==='wish')$('applyWish').click();
          if(key==='laceText')$('laceForm').requestSubmit();
          if(key==='description')$('tagPrompt').requestSubmit();
        };
        rec.onerror=e=>{if(!active)return;error=true;const details={'no-speech':'Речь не распознана.','network':'Сервис распознавания недоступен.','audio-capture':'Микрофон недоступен.','not-allowed':'Доступ к микрофону закрыт.','service-not-allowed':'Распознавание заблокировано.'};done();fallback(details[e.error]||'Диктовка прервана.')};
        rec.onend=()=>{if(!active)return;done();if(!heard&&!error)say('Речь не распознана. Повторите или введите текст.')};
        say('Говорите по-русски. Звук может обрабатываться сервисом браузера.');
        btn.setAttribute('aria-pressed','true');btn.classList.add('listening');if(original)original.textContent='Остановить';
        rec.start();timer=setTimeout(()=>{if(active){rec.stop();setTimeout(()=>{if(active)live?.cancel()},3500)}},25000);
      }catch{done();fallback('Диктовка недоступна.')}
    };
    const dictate=btn.onclick;
    btn.title='Голосовой ввод или аудиофайл';
    btn.onclick=()=>{
      if(input.disabled)return;
      if(live?.btn===btn)return dictate();
      stop();
      VoiceDialog.open(input,dictate);
    };
  }
  function bind(){
    for(const btn of document.querySelectorAll('[data-voice]'))voice(btn);
    for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
    document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',stop));
    window.addEventListener('hashchange',stop);window.addEventListener('pagehide',stop);
  }
  return {extract,parse,bind,stop,voice};
})();
