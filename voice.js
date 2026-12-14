'use strict';
// A single local recognizer for all editor fields, including nested order dialogs.
window.VoiceDialog=(()=>{
  let dismiss;
  function open(input,native){
    dismiss?.();
    const sheet=document.createElement('dialog');
    sheet.id='voiceSheet';sheet.setAttribute('aria-labelledby','voiceTitle');
    sheet.innerHTML='<button type="button" class="dismiss" aria-label="Закрыть диктовку">×</button>'+
      '<h2 id="voiceTitle">Голосовой ввод</h2>'+
      '<p class="voice-intro">Продиктуйте фразу по-русски или выберите запись до 25 секунд. Whisper распознает её на этом устройстве. Первая загрузка около 65 МБ.</p>'+
      '<div class="speech-actions"><button type="button" class="action primary" id="startMic">Записать</button><button type="button" class="action" id="audioPick">Аудиофайл</button></div>'+
      '<input type="file" id="voiceFile" accept="audio/*,.wav,.mp3,.ogg,.m4a,.webm,.opus" hidden>'+
      '<p class="custom-help" role="status" id="listenState"></p>'+
      '<div id="speechText" hidden><label for="transcript">Проверьте текст</label><textarea id="transcript" rows="4" spellcheck="true"></textarea>'+
      '<div class="custom-help" id="speechCount"></div><button type="button" id="voiceApply" class="action primary">Вставить текст</button></div>'+
      '<div id="browserAlternative"><button type="button" class="photo-example" id="useNative">Быстрая диктовка браузера</button>'+
      '<p class="custom-help">Браузер может отправить звук в свою службу распознавания.</p></div>';
    document.body.appendChild(sheet);
    const at=id=>sheet.querySelector('#'+id),mic=at('startMic'),pick=at('audioPick'),file=at('voiceFile'),status=at('listenState'),text=at('transcript'),use=at('voiceApply');
    const supports=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.isSecureContext);
    const canNative=!!(window.SpeechRecognition||window.webkitSpeechRecognition)&&window.isSecureContext;
    const token=new AbortController();
    const say=msg=>{status.textContent=msg};
    let rec,stream,clock,closed=false,working=false;
    function cleanup(){
      clearInterval(clock);
      if(rec&&rec.state!=='inactive')try{rec.stop()}catch{}
      stream?.getTracks().forEach(t=>t.stop());stream=null;
    }
    function finish(){
      if(closed)return;
      closed=true;token.abort();cleanup();
      window.removeEventListener('hashchange',finish);window.removeEventListener('pagehide',finish);
      if(sheet.open)sheet.close();
      sheet.remove();dismiss=null;
    }
    dismiss=finish;
    function busy(value){
      working=value;
      pick.disabled=mic.disabled=at('useNative').disabled=working;
      if(value)at('speechText').hidden=true;
      mic.textContent='Записать';
    }
    function change(){
      const n=text.value.trim().length,limit=input.maxLength;
      use.disabled=!n||limit>0&&n>limit;
      at('speechCount').textContent=limit<1?'':n+' из '+limit+' знаков'+(n>limit?' · Сократите фразу':'');
    }
    async function run(blob){
      if(closed||!blob)return;
      busy(true);say('Проверяем запись…');
      let ctx;
      try{
        if(!blob.size||blob.size>10*1024*1024)throw Error('Выберите непустую запись до 10 МБ.');
        const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
        if(!Offline)throw Error('В этом браузере нет поддержки обработки звука.');
        ctx=new Offline(1,1,16000);
        const src=await ctx.decodeAudioData(await blob.arrayBuffer());
        if(closed)return;
        if(src.duration>26)throw Error('Запись длиннее 25 секунд. Выберите более короткую фразу.');
        if(src.duration<.35)throw Error('Запись слишком короткая. Попробуйте ещё раз.');
        const render=new Offline(1,Math.ceil(src.duration*16000),16000),source=render.createBufferSource();
        source.buffer=src;source.connect(render.destination);source.start(0);
        const samples=(await render.startRendering()).getChannelData(0);
        if(closed)return;
        let energy=0,peak=0;
        for(const x of samples){energy+=x*x;peak=Math.max(peak,Math.abs(x))}
        if(peak<.01||energy/samples.length<1e-6)throw Error('Слышна только тишина. Проверьте микрофон или выберите другую запись.');
        if(peak<.35){for(let i=0;i<samples.length;i++)samples[i]*=.75/peak}
        say('Загружаем Whisper. После первой загрузки браузер может сохранить файлы модели.');
        const {infer}=await import('./ai/local.mjs');
        if(closed)return;
        let result=await infer('speech',samples,token.signal,say);
        if(closed)return;
        if(!['description','wish','comment','contact','delivery'].includes(input.id))result=result.replace(/^(?:надпись|напишите|напиши|на жетоне|сделай надпись)\s*[:—-]?\s+/iu,'').replace(/\.$/,'');
        if(!result.trim())throw Error('Не удалось разобрать речь. Попробуйте ещё раз.');
        text.value=result;at('speechText').hidden=false;change();say('Готово. Исправьте ошибки, если они есть.');
        text.focus();
      }catch(e){
        if(!closed)say(/^[А-ЯЁ]/u.test(e.message)?e.message:e.name==='EncodingError'?'Не удалось открыть звук. Попробуйте MP3 или WAV.':'Whisper не запустилась. Проверьте подключение и свободную память или введите текст вручную.');
      }finally{if(!closed)busy(false)}
    }
    mic.hidden=!supports;
    if(!supports)say('Микрофон недоступен. Можно выбрать файл.');
    at('browserAlternative').hidden=!canNative;
    if(input.id==='description')use.textContent='Подобрать оформление';
    if(input.id==='wish')use.textContent='Применить к фигурке';
    if(input.id==='laceText')use.textContent='Создать жетон';
    use.onclick=()=>{
      if(!input.isConnected||input.disabled){say('Поле стало недоступно. Закройте окно и повторите.');return}
      if(use.disabled)return;
      const t=text.value.trim();
      finish();
      input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}));
      if(input.id==='description')document.getElementById('tagPrompt').requestSubmit();
      else if(input.id==='wish')document.getElementById('applyWish').click();
      else if(input.id==='laceText')document.getElementById('laceForm').requestSubmit();
      else input.focus();
    };
    text.oninput=change;
    sheet.querySelector('.dismiss').onclick=finish;sheet.onclose=finish;
    sheet.oncancel=ev=>{ev.preventDefault();finish()};
    window.addEventListener('hashchange',finish);window.addEventListener('pagehide',finish);
    at('useNative').onclick=()=>{finish();native()};
    pick.onclick=()=>file.click();
    file.onchange=()=>{const blob=file.files[0];file.value='';run(blob)};
    mic.onclick=async()=>{
      if(rec?.state==='recording'){mic.disabled=true;rec.stop();return}
      if(working)return;
      busy(true);say('Разрешите доступ к микрофону…');
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true}});
        if(closed){cleanup();return}
        let failed=false;
        rec=new MediaRecorder(stream);
        const chunks=[];
        rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)};
        rec.onerror=()=>{failed=true;cleanup();say('Запись прервалась. Попробуйте загрузить файл.');busy(false)};
        rec.onstop=()=>{
          cleanup();
          if(!closed&&!failed)run(new Blob(chunks,{type:rec.mimeType}));
        };
        rec.start();mic.disabled=false;mic.textContent='Остановить';
        const start=performance.now();
        function tick(){
          const sec=Math.floor((performance.now()-start)/1000);
          say('Идёт запись · '+sec+' из 25 с');
          if(sec>=25&&rec.state==='recording'){mic.disabled=true;rec.stop()}
        }
        tick();clock=setInterval(tick,200);
      }catch{cleanup();busy(false);say('Не удалось включить микрофон. Проверьте разрешения или выберите файл.')}
    };
    sheet.showModal();
  }
  return {open};
})();
