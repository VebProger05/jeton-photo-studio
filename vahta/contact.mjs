import {capture,canRecord,mmss} from './voice-input.mjs?v=studio12';

const $=id=>document.getElementById(id);
const glyph=shape=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+shape+'"/></svg>';
const chat=glyph('M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 9h8M8 12h5');
const microphone=glyph('M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3');
const mail=glyph('M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM3 7l9 6 9-6');
export function initContacts(ctx){
 if($('quickMessage'))return;
 const b=document.createElement('button');
 b.type='button';b.id='quickMessage';b.title='Написать в MAX, по почте или записать голосовое сообщение';
 b.setAttribute('aria-haspopup','dialog');
 b.innerHTML=chat+'<span>Написать</span>';
 $('quickWrite').before(b);
 b.onclick=()=>openContacts(ctx);
}
function openContacts({dialog,close,icon,notebook}){
 const signal=dialog('Написать',`
 <div id="ctCompose">
  <div class="ctModes" role="group" aria-label="Способ связи">
    <button data-mode="max" aria-pressed="true">${chat}MAX</button>
    <button data-mode="voice" aria-pressed="false">${microphone}Голосом</button>
    <button data-mode="email" aria-pressed="false">${mail}Почта</button>
  </div>
  <form id="ctText" autocomplete="off">
   <label id="ctRecipient" hidden>Кому<input id="ctAddress" type="email" maxlength="128" placeholder="name@example.ru" inputmode="email" disabled required></label>
   <label>Сообщение<textarea id="ctMessage" maxlength="850" required placeholder="Напишите сообщение…"></textarea></label>
   <div id="ctForMax">
    <p class="hint" id="ctMaxInfo">Скопируйте текст, откройте MAX и вставьте его в чат с получателем.</p>
    <div class="ctButtons">
     <button class="btn" type="button" id="ctCopy">${icon('copy')}Копировать</button>
     <a href="https://web.max.ru/" class="btn" target="_blank" rel="noopener noreferrer">Открыть MAX ${icon('forward')}</a>
     <button class="btn primary" type="button" id="ctShare" hidden>Поделиться</button>
    </div>
   </div>
   <div id="ctForMail" hidden>
    <p class="hint">Проверьте и отправьте письмо в своей почтовой программе.</p>
    <div class="ctButtons"><button class="btn primary" type="submit">${mail}Открыть письмо</button></div>
   </div>
  </form>
  <div id="ctVoice" hidden>
   <div id="ctMicBar">
    <button class="btn primary" id="ctMic">${microphone}Начать запись</button>
    <time id="ctClock">00:00</time>
    <button id="ctDiscard" hidden>Отменить</button>
   </div>
   <audio controls preload="metadata" id="ctPlayer" hidden></audio>
   <p class="hint" id="ctVoiceHint">Запишите до двух минут. Можно прослушать запись перед отправкой. При закрытии окна запись удалится.</p>
   <div class="ctButtons" id="ctVoiced" hidden>
    <button id="ctReset" class="btn" title="Удалить запись" aria-label="Удалить запись">${icon('trash')}</button>
    <a id="ctDownload" class="btn" download>${icon('download')}Скачать</a>
    <button id="ctSend" class="btn primary" hidden>Поделиться</button>
   </div>
  </div>
  <div id="ctStatus" role="status"></div>
  <div class="ctBottom">
   <button id="ctPhone">${icon('phone')}Позвонить</button>
   <button id="ctNote">${icon('book')}Блокнот</button>
  </div>
 </div>`);
 const message=$('ctMessage'),player=$('ctPlayer'),mic=$('ctMic'),clock=$('ctClock'),address=$('ctAddress');
 const say=t=>{if(!signal.aborted)$('ctStatus').textContent=t};
 const available=canRecord(),native=typeof navigator.share==='function';
 let recording,preview,file;
 const choose=mode=>{
   if(recording)return;
   say('');player.pause();
   document.querySelectorAll('#ctCompose [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(mode===b.dataset.mode)));
   $('ctText').hidden=mode==='voice'; $('ctVoice').hidden=mode!=='voice';
   $('ctForMax').hidden=mode!=='max';
   address.disabled=$('ctRecipient').hidden=$('ctForMail').hidden=mode!=='email';
   if(mode==='voice'&&!available)say('Этот браузер не поддерживает запись. Выберите MAX или почту.');
 };
 const share=async payload=>{
   player.pause();say('');
   try{await navigator.share(payload)}
   catch(e){if(e.name!=='AbortError')say(payload.files?'Скачайте запись и прикрепите её к сообщению.':'Скопируйте текст и вставьте его в чат.')}
 };
 if(native){
  $('ctShare').hidden=false;
  $('ctMaxInfo').textContent='Нажмите «Поделиться» и выберите MAX или скопируйте текст в чат.';
  $('ctShare').onclick=()=>share({text:message.value.trim()});
 }
 message.oninput=()=>{say('');$('ctCopy').disabled=$('ctShare').disabled=!message.value.trim()};
 message.oninput();
 $('ctText').onsubmit=e=>{
   e.preventDefault();
   if(address.disabled)return;
   if(!message.value.trim()){message.focus();return say('Добавьте текст сообщения.')}
   location.href='mailto:'+encodeURIComponent(address.value.trim()).replace('%40','@')+'?body='+encodeURIComponent(message.value.trim());
 };
 $('ctCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(message.value);say('Скопировано. Вставьте сообщение в чат MAX.')}
   catch{if(!signal.aborted){message.focus();message.select();say('Скопируйте выделенный текст вручную.')}}
 };
 const modes=[...document.querySelectorAll('#ctCompose [data-mode]')];
 modes.forEach(b=>b.onclick=()=>choose(b.dataset.mode));
 const idle=()=>{
   recording=null;mic.innerHTML=microphone+'Начать запись';mic.classList.remove('ctLive');
   clock.textContent='00:00';mic.disabled=!available;$('ctDiscard').hidden=true;
   [...modes,$('ctPhone'),$('ctNote')].forEach(b=>b.disabled=false);
 };
 const remove=()=>{
   recording?.cancel();idle();file=null;
   player.pause();player.removeAttribute('src');player.load();
   if(preview)URL.revokeObjectURL(preview);preview=null;
   $('ctDownload').removeAttribute('href');
   player.hidden=$('ctVoiced').hidden=true;$('ctMicBar').hidden=false;
   $('ctVoiceHint').textContent='Запишите до двух минут. Можно прослушать запись перед отправкой. При закрытии окна запись удалится.';
   say('');
 };
 const save=({blob,duration})=>{
   idle();
   const ext=/mp4/.test(blob.type)?'m4a':/ogg/.test(blob.type)?'ogg':'webm';
   file=new File([blob],'Сообщение.'+ext,{type:blob.type.split(';')[0]});
   preview=URL.createObjectURL(blob);
   $('ctDownload').href=player.src=preview;$('ctDownload').download=file.name;
   $('ctMicBar').hidden=true;player.hidden=$('ctVoiced').hidden=false;
   let canSend=false;try{canSend=native&&!!navigator.canShare?.({files:[file]})}catch{}
   $('ctSend').hidden=!canSend;
   $('ctVoiceHint').textContent=mmss(Math.ceil(duration))+' · '+(canSend?'Выберите приложение и получателя через «Поделиться».':'Скачайте файл и прикрепите его к сообщению в MAX или к письму.');
 };
 $('ctSend').onclick=()=>share({files:[file]});
 $('ctReset').onclick=$('ctDiscard').onclick=remove;
 mic.disabled=!available;
 mic.onclick=()=>{
   if(recording){mic.disabled=true;recording.stop();return}
   say('Разрешите доступ к микрофону.');mic.disabled=true;
   [...modes,$('ctPhone'),$('ctNote')].forEach(b=>b.disabled=true);
   $('ctDiscard').hidden=false;
   recording=capture({signal,limit:120,onStart:()=>{
    say('');mic.disabled=false;mic.classList.add('ctLive');
    mic.innerHTML=icon('stop')+'Остановить';
   },onTick:t=>clock.textContent=mmss(t),onFailure:m=>{idle();say(m)},onSave:save});
 };
 $('ctPhone').onclick=()=>{close();$('quickCall').click()};
 $('ctNote').onclick=()=>{close();notebook()};
 signal.addEventListener('abort',remove,{once:true});
 if(matchMedia('(pointer:fine)').matches)message.focus({preventScroll:true});
}
