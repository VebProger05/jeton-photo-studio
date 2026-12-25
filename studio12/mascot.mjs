import {mEmblem} from './mishutka.mjs?v=studio8';
// Мишутка is drawn here in articulated layers. His gaze and the tip of the
// muzzle travel further than his ears as the head turns toward the pointer.
let nextId=0;
export function mountMascot(button){
  const prefix='mishutka'+(++nextId)+'-';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 318 325" aria-hidden="true" focusable="false"
    style="display:block;width:100%;height:auto;overflow:visible;pointer-events:none">
    <defs>
      <radialGradient id="fur" cx=".39" cy=".32" r=".71">
        <stop stop-color="#fff"/><stop offset=".53" stop-color="#fffaf3"/>
        <stop offset=".77" stop-color="#f8ece3"/><stop offset=".92" stop-color="#dfcfc6"/>
        <stop offset="1" stop-color="#a79fa3"/>
      </radialGradient>
      <radialGradient id="ear" cx=".54" cy=".53" r=".53">
        <stop stop-color="#9c6957"/><stop offset=".56" stop-color="#dbab98"/><stop offset="1" stop-color="#fff6e9"/>
      </radialGradient>
      <radialGradient id="cheek">
        <stop stop-color="#ff956b" stop-opacity=".52"/><stop offset="1" stop-color="#ff9666" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="brim" cx=".5" cy=".85" r=".69">
        <stop stop-color="#692515"/><stop offset=".8" stop-color="#a92f0b"/><stop offset="1" stop-color="#ff7718"/>
      </radialGradient>
      <radialGradient id="cap" cx=".34" cy=".3" r=".85">
        <stop stop-color="#ffb12e"/><stop offset=".53" stop-color="#ff730c"/><stop offset=".91" stop-color="#ed4405"/><stop offset="1" stop-color="#a3310b"/>
      </radialGradient>
      <linearGradient id="lip" x2=".1" y2="1">
        <stop stop-color="#ffcd6e"/><stop offset=".22" stop-color="#ff8517"/><stop offset=".7" stop-color="#ff6d09"/><stop offset="1" stop-color="#c73809"/>
      </linearGradient>
      <linearGradient id="visor" x2="0" y2="1">
        <stop stop-color="#602322" stop-opacity=".44"/><stop offset="1" stop-color="#974c36" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="eye" cx=".6" cy=".75" r=".72">
        <stop stop-color="#6c3c20"/><stop offset=".73" stop-color="#2b1b19"/><stop offset="1" stop-color="#130e12"/>
      </radialGradient>
      <radialGradient id="nose" cx=".39" cy=".11" r=".84">
        <stop stop-color="#666473"/><stop offset=".48" stop-color="#342b32"/><stop offset="1" stop-color="#180f14"/>
      </radialGradient>
      <linearGradient id="tongue" x2="0" y2="1">
        <stop stop-color="#c84348"/><stop offset="1" stop-color="#ff8a83"/>
      </linearGradient>
      <radialGradient id="parka" cx=".47" cy=".51" r=".6">
        <stop stop-color="#2e65dc"/><stop offset=".56" stop-color="#1144aa"/><stop offset=".88" stop-color="#0a2c78"/><stop offset="1" stop-color="#071e4b"/>
      </radialGradient>
      <linearGradient id="sleeve" x2="1" y2="0">
        <stop stop-color="#172a63"/><stop offset=".29" stop-color="#2859c5"/><stop offset=".62" stop-color="#1745a7"/><stop offset=".91" stop-color="#0a2a77"/><stop offset="1" stop-color="#071c51"/>
      </linearGradient>
      <linearGradient id="steel" x2=".95" y2=".28">
        <stop stop-color="#8893af"/><stop offset=".36" stop-color="#fafafa"/><stop offset=".74" stop-color="#ced9e2"/><stop offset="1" stop-color="#818aa1"/>
      </linearGradient>
      <linearGradient id="pad" x2="0" y2="1">
        <stop stop-color="#47383b"/><stop offset="1" stop-color="#251f29"/>
      </linearGradient>
    </defs>
    <!-- Rounded parka, hood lining, zipper and reflective piping -->
    <g stroke-linecap="round" stroke-linejoin="round">
      <path d="M117 208C85 204 60 207 46 226S53 268 86 268L118 266" fill="url(#parka)"/>
      <path d="M219 197C250 199 278 239 280 268Q274 282 245 292L218 222Z" fill="url(#sleeve)"/>
      <path d="M253 242Q263 235 268 237L274 249Q264 248 255 259Z" fill="url(#steel)"/>
      <path d="M83 284C86 225 97 196 132 184H206C241 191 259 233 258 286Q174 323 83 284Z" fill="url(#parka)"/>
      <path d="M84 271Q141 262 257 271L258 283Q169 276 83 283Z" fill="url(#steel)" stroke="#d6deee" stroke-width="1"/>
      <path d="M101 201C87 188 98 171 128 169L226 168C256 169 267 194 250 219L180 249L108 224Z" fill="url(#parka)"/>
      <path d="M104 191C110 166 243 158 249 189Q249 211 178 242Q107 215 104 191" fill="#071d49"/>
      <path d="M130 181H215L181 236L175 237Z" fill="url(#fur)"/>
      <path d="M90 189Q94 197 117 201C144 205 160 207 177 243C147 232 106 237 94 218Q88 208 90 189M251 187C246 203 233 202 211 207Q191 211 179 243C207 233 241 237 252 213Q258 199 251 187Z" fill="url(#sleeve)" stroke="#0c2b63" stroke-width="1.6"/>
      <path d="M96 200C123 211 146 201 167 230M246 200C219 213 210 202 189 231" fill="none" stroke="#709cfa" opacity=".66" stroke-width="2"/>
      <path d="M155 237L155 300M199 237L199 300" fill="none" stroke="#79a2fc" opacity=".63" stroke-dasharray="2 4"/>
      <path d="M177 243V296" stroke="#0a2153" stroke-width="14"/>
      <path d="M177 243V302" stroke="#b7b8bb" stroke-width="6" stroke-dasharray="1.6 3" stroke-linecap="butt"/>
      <rect x="171" y="234" width="12" height="17" rx="3" fill="url(#steel)" stroke="#0c1d37" stroke-width="1.5"/>
      <rect x="174.5" y="240" width="5" height="7" rx="2" fill="#172c59"/>
      ${[123,226].map(x=>`<circle cx="${x}" cy="218" r="6" fill="#192335" stroke="url(#steel)" stroke-width="3"/>
        <path d="M${x} 218q-1 11 2 27" stroke="#13203e" stroke-width="5"/>
        <rect x="${x-4}" y="236" width="12" height="8" rx="3" fill="url(#nose)"/>
        <circle cx="${x<180?148:204}" cy="221" r="3.9" fill="url(#steel)" stroke="#13203e"/>`).join('')}
      <g data-joint="head" transform="rotate(7 175 180)">
        ${[-1,1].map(s=>`<g transform="translate(${175+s*83} 86) rotate(${s*23})">
          <ellipse rx="27" ry="31" fill="url(#fur)" stroke="#dbd4d4" stroke-width="1.5"/>
          <ellipse cy="2" rx="18" ry="22" fill="url(#ear)"/></g>`).join('')}
        <path d="M79 109Q80 68 174 45Q262 48 269 113C262 141 86 141 79 109Z" fill="url(#brim)"/>
        <path d="M91 130C91 80 122 54 175 54C228 54 261 85 259 130C272 178 233 207 175 207C116 207 77 178 91 130Z" fill="url(#fur)" stroke="#dbd4d4" stroke-width="1.2"/>
        <g data-joint="face">
          ${[-1,1].map(s=>`<ellipse cx="${175+s*54}" cy="148" rx="23" ry="14" fill="url(#cheek)"/>
          <g transform="translate(${175+s*35} 124) scale(${-s} 1)">
            <path d="M-15 -19Q-11 -31 1 -31Q7 -31 8 -26Q7 -24 3 -25Q-5 -26 -15 -19Z" fill="#38292c"/>
            <g data-joint="eye">
              <path d="M-14 6C-16 -14 9 -22 13 3Q5 13 -14 6" fill="#fff"/>
              <g data-joint="pupil">
                <ellipse rx="11.5" ry="13" fill="url(#eye)"/>
                <ellipse rx="8.4" ry="10" fill="#120f15"/>
                <circle cx="${s*3.3}" cy="-5.6" r="3.7" fill="#fff"/>
                <circle cx="${-s*3}" cy="4.3" r="1.35" fill="#b8d4e8"/>
              </g>
              <path d="M-15 3Q-15 -16 1 -16Q10 -15 13 -5Q9 -12 1 -12Q-10 -12 -15 3" fill="#251c20"/>
            </g>
          </g>`).join('')}
          <g data-joint="snout">
            <ellipse cy="159" cx="175" rx="41" ry="34" fill="#b17963" opacity=".14"/>
            <ellipse cy="157" cx="175" rx="41" ry="34" fill="url(#fur)"/>
            <g data-joint="mouth"><path d="M144 157Q175 167 206 157C191 196 160 196 144 157" fill="#3d161c"/>
            <path d="M159 178Q162 168 175 172Q188 168 191 178Q176 192 159 178" fill="url(#tongue)"/></g>
            <path d="M136 150C139 124 205 124 214 150Q202 171 175 161Q149 171 136 150" fill="url(#fur)"/>
            <path d="M143 157Q157 169 175 161Q192 169 207 157M175 161L175 151" fill="none" stroke="#3d161c" stroke-width="2.3"/>
            <path d="M153 139C153 123 197 123 197 139C197 146 186 156 175 156C164 156 153 146 153 139" fill="url(#nose)"/>
            <ellipse cx="167" cy="132.7" rx="7" ry="2.1" fill="#ffffff" opacity=".62" transform="rotate(-9 167 132.7)"/>
            <path d="M159 144Q163 142 165 148M190 144Q186 142 184 148" stroke="#180e13" stroke-width="3" fill="none"/>
          </g>
        </g>
        <g data-joint="helmet">
          <path d="M91 108Q175 66 259 108L256 121Q175 84 93 121Z" fill="url(#visor)"/>
          <path d="M86 96C86 -13 264 -13 264 96Q173 64 86 96Z" fill="url(#cap)" stroke="#e35313" stroke-width="2"/>
          <path d="M135 72Q135 28 154 19Q162 12 176 14Q195 15 200 22Q215 34 215 72" fill="url(#cap)" stroke="#eb5505" stroke-width="3"/>
          <path d="M142 68Q145 9 173 16M108 80Q107 54 127 38M220 31Q235 45 237 71" stroke="#ffce7a" fill="none" stroke-width="3.5"/>
          <path d="M157 25Q176 18 194 25" stroke="#ffc25f" stroke-width="5" fill="none" opacity=".58"/>
          <path d="${mEmblem}" transform="translate(176 47.5) scale(.183)" fill="#14161d"/>
          <path d="M81 109C72 95 95 73 172 72C242 72 272 89 269 109C242 78 113 77 81 109Z" fill="url(#lip)" stroke="#e85909" stroke-width="1.6"/>
          <path d="M88 92Q121 68 203 76" stroke="#ffda89" stroke-width="3" fill="none"/>
        </g>
      </g>
      <g data-joint="forearm" transform="rotate(-11 80 236)">
        <path d="M45 232C42 219 48 198 50 188H111C113 209 120 220 116 238C106 280 50 268 45 232Z" fill="url(#sleeve)" stroke="#092960" stroke-width="1.6"/>
        <path d="M45 219Q78 234 115 217L117 232Q79 251 44 234Z" fill="url(#steel)" stroke="#d9dce5" stroke-width=".8"/>
        <rect x="48" y="179" width="64" height="23" rx="10" fill="url(#sleeve)" stroke="#092960" stroke-width="1.6"/>
        <path d="M54 200V187M63 202V187M72 203V187M81 203V187M90 203V187M99 201V187M107 199V187" stroke="#061f50" stroke-width="2" opacity=".42"/>
        <g data-joint="paw">
          <path d="M49 151C46 132 53 119 65 126C69 107 85 108 89 121C103 112 112 129 105 149C116 134 131 149 116 166Q110 175 106 184Q80 201 56 183C51 173 45 164 49 151Z" fill="url(#fur)" stroke="#cec3c1" stroke-width="1.6"/>
          <ellipse cx="59.5" cy="141" rx="7.2" ry="9.6" fill="url(#pad)" transform="rotate(-9 59.5 141)"/>
          <ellipse cx="77" cy="131" rx="7.5" ry="10" fill="url(#pad)"/>
          <ellipse cx="96" cy="135" rx="7" ry="10" fill="url(#pad)" transform="rotate(10 96 135)"/>
          <ellipse cx="110" cy="155" rx="6" ry="8" fill="url(#pad)" transform="rotate(26 110 155)"/>
          <path d="M64 166C66 155 75 149 81 149C88 149 100 160 99 168C98 176 89 171 80 172C71 173 62 177 64 166Z" fill="url(#pad)"/>
        </g>
      </g>
    </g>
  </svg>`;
  button.innerHTML=svg.replace(/(id="|url\(#)/g,'$1'+prefix);
  const root=button.firstElementChild;
  if(button.id==='mascot'){
    const tag=document.createElement('span');
    tag.className='bearCaption';
    button.setAttribute('aria-label','Мишутка · Задать вопрос');
    tag.setAttribute('aria-hidden','true');
    tag.innerHTML='<span class="intro"><strong>Мишутка</strong>Задай мне вопрос</span><span class="hello">Привет! Я — Мишутка. <br>Задай мне вопрос <br>— я знаю ответ!</span>';
    button.prepend(tag);
  }
  const parts={};
  root.querySelectorAll('[data-joint]').forEach(el=>(parts[el.dataset.joint]??=[]).push(el));
  function joint(name,transform){parts[name].forEach((el,i)=>el.setAttribute('transform',typeof transform==='function'?transform(i):transform))}
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController();
  const options={signal:abort.signal,passive:true};
  let frame=0,blinkDue,waveDue,waveAt,blinkAt,prev,dx=0,dy=0,x=0,y=0,visible=true;
  const active=()=>visible&&!document.hidden&&!motion.matches&&!abort.signal.aborted;
  function request(){if(!frame&&active())frame=requestAnimationFrame(animate)}
  function animate(now){
    frame=0;
    if(!active())return;
    const step=1-Math.exp(-Math.min(60,now-(prev||now-16))/94);
    prev=now;
    const tracking=Math.abs(dx-x)+Math.abs(dy-y)>.006;
    x=tracking?x+(dx-x)*step:dx;y=tracking?y+(dy-y)*step:dy;
    const lift=(now-waveAt)/1690;
    const moving=lift>=0&&lift<1;
    const intensity=moving?Math.sin(Math.PI*lift)**.8:0;
    const swing=moving?Math.sin(lift*Math.PI*6)*intensity:0;
    const tilt=7+6*x+2*y+intensity*2;
    joint('head',`translate(${x*5} ${y*4-intensity*3}) rotate(${tilt} 175 180)`);
    joint('helmet',`translate(${x*3} ${y*4})`);
    joint('face',`translate(${x*10} ${y*6})`);
    joint('pupil',i=>`translate(${(i?-1:1)*x*1.8} ${y*1.25})`);
    joint('snout',`translate(${x*5} ${y*2})`);
    joint('forearm',`rotate(${-12+9*swing} 80 236)`);
    joint('paw',`rotate(${-5+14*swing} 80 184)`);
    const t=(now-blinkAt)/155,blinking=t>=0&&t<1;
    joint('eye',`scale(1 ${blinking?1-.92*Math.sin(Math.PI*t):1})`);
    if(tracking||moving||blinking)request();
  }
  function aim(e){
    if(!active())return;
    const r=button.getBoundingClientRect();
    dx=Math.tanh((e.clientX-r.left-.57*r.width)/Math.max(145,innerWidth*.35));
    dy=Math.tanh((e.clientY-r.top-.39*r.height)/Math.max(130,innerHeight*.43));
    request();
  }
  function rest(){dx=dy=0;request()}
  function wave(){
    if(!active()||performance.now()-waveAt<1800)return;
    clearTimeout(waveDue);
    waveAt=performance.now();request();
    waveDue=setTimeout(wave,6900+Math.random()*2200);
  }
  function blink(){
    if(!active())return;
    blinkAt=performance.now();request();
    blinkDue=setTimeout(blink,3500+Math.random()*2900);
  }
  function resume(){
    clearTimeout(blinkDue);clearTimeout(waveDue);cancelAnimationFrame(frame);frame=0;
    blinkAt=waveAt=-Infinity;prev=0;
    if(active()){
      request();
      waveDue=setTimeout(wave,290);
      blinkDue=setTimeout(blink,2400);
    }else if(motion.matches){
      x=y=dx=dy=0;
      joint('head','rotate(7 175 180)');
      for(const name of ['helmet','face','snout','pupil'])joint(name,'translate(0 0)');
      joint('eye','scale(1)');joint('forearm','rotate(-12 80 236)');joint('paw','rotate(-5 80 184)');
    }
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()});
  observer.observe(button);
  motion.addEventListener('change',resume,options);
  document.addEventListener('visibilitychange',resume,options);
  document.addEventListener('pointermove',aim,options);
  document.addEventListener('pointerdown',aim,options);
  document.documentElement.addEventListener('pointerleave',rest,options);
  window.addEventListener('blur',rest,options);
  if(button.id==='mascot')greeting(button,options);
  button.addEventListener('pointerenter',wave,options);
  button.addEventListener('focus',wave,options);
  return ()=>{abort.abort();observer.disconnect();resume();root.remove()};
}

// Only the launcher greets visitors. Other copies of the bear are illustrations.
function greeting(button,options){
 const $=id=>document.getElementById(id);
 const storeKey='vahta.hello.recording',silentKey='vahta.hello.off';
 const status=$('helloStatus'),enable=$('enableHello'),file=$('helloFile'),test=$('testHello');
 const player=new Audio();
 const preview=window!==window.top&&new URLSearchParams(location.search).has('preview');
 let dismiss,last=-Infinity,custom='',timer;
 const tts=window.speechSynthesis;
 const speakable=!!(tts?.speak&&window.SpeechSynthesisUtterance);
 const line='Привет! Я — Мишутка. Задай мне вопрос — я знаю ответ!';
 let speech=null;
 const allowed=/^data:audio\/(?:mpeg|mp4|wav|webm|ogg);base64,[A-Za-z0-9+/=]+$/;
 if(!preview)try{
   const saved=localStorage.getItem(storeKey);
   if(saved&&saved.length<1400000&&allowed.test(saved))custom=saved;
   enable.checked=!localStorage.getItem(silentKey);
 }catch{}
 const notice=text=>{status.textContent=text};
 const reset=()=>{
   player.pause();clearTimeout(timer);
   if(speech){speech=null;try{tts.cancel()}catch{}}
   button.removeAttribute('data-speaking');
   test.textContent='Послушать';
 };
 function sync(){
   reset();
   const src=custom;
   if(src)player.src=src;else player.removeAttribute('src');
   $('helloLabel').hidden=test.hidden=!src&&!speakable;
   $('clearHello').hidden=!custom;
   notice(custom?'Ваша запись хранится только в этом браузере.':speakable?'Приветствие читает голос устройства. Иногда для звука нужно сначала нажать на страницу.':'Можно добавить короткую запись до 1 МБ. Она останется только в этом браузере.');
 }
 function play(manual){
   if(!(custom||speakable)||preview||document.hidden)return;
   if(!manual&&(!enable.checked||performance.now()-last<6500||document.querySelector('dialog[open]')))return;
   if(speech||!player.paused){if(manual)reset();return}
   last=performance.now();
   if(!custom){
     if(tts.speaking||tts.pending)return;
     const phrase=speech=new SpeechSynthesisUtterance(line);
     phrase.lang='ru-RU';phrase.rate=1;phrase.pitch=1.14;
     const ru=tts.getVoices?.().filter(v=>v.lang.toLowerCase().startsWith('ru'));
     if(ru?.length)phrase.voice=ru.find(v=>v.localService)||ru[0];
     phrase.onstart=()=>{if(speech===phrase){button.dataset.speaking='true';test.textContent='Остановить'}};
     phrase.onend=()=>{if(speech===phrase){speech=null;reset()}};
     phrase.onerror=()=>{if(speech===phrase){speech=null;reset();notice('Не удалось включить голос устройства. Нажмите «Послушать» или загрузите запись.')}};
     timer=setTimeout(reset,9000);
     try{tts.speak(phrase)}catch{phrase.onerror()}
     return;
   }
   player.currentTime=0;
   player.play().then(()=>{
     if(player.paused)return;
     button.dataset.speaking='true';test.textContent='Остановить';
     clearTimeout(timer);timer=setTimeout(reset,9000);
   }).catch(e=>{
     if(e.name!=='AbortError')notice(e.name==='NotAllowedError'?'Браузер заблокировал звук. Нажмите «Послушать».':'Не удалось воспроизвести запись. Выберите другой аудиофайл.');
   });
 }
 function hello(ev){
   if(ev.type==='pointerenter'&&ev.pointerType==='touch')return;
   if(ev.type==='focus'&&!button.matches(':focus-visible'))return;
   clearTimeout(dismiss);
   button.classList.add('greeting');
   play(false);
 }
 function rest(){
   clearTimeout(dismiss);
   dismiss=setTimeout(()=>button.classList.remove('greeting'),160);
 }
 button.addEventListener('pointerenter',hello,options);
 button.addEventListener('focus',hello,options);
 button.addEventListener('pointerleave',rest,options);
 button.addEventListener('blur',rest,options);
 button.addEventListener('click',()=>{button.classList.remove('greeting');reset()},options);
 player.onended=reset;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()},options);
 window.addEventListener('pagehide',reset,options);
 document.addEventListener('click',e=>{
   if(!button.contains(e.target)&&!$('helloPrefs').contains(e.target))reset();
 },{...options,capture:true});
 $('preferences').addEventListener('close',reset,options);
 enable.onchange=()=>{
   if(!enable.checked)reset();
   try{if(enable.checked)localStorage.removeItem(silentKey);else localStorage.setItem(silentKey,'1')}catch{notice('Настройка действует до обновления страницы.')}
 };
 $('loadHello').onclick=()=>file.click();
 file.onchange=async()=>{
   const audio=file.files[0];file.value='';if(!audio)return;
   const type={mp3:'mpeg',wav:'wav',m4a:'mp4',ogg:'ogg',webm:'webm'}[audio.name.split('.').pop().toLowerCase()];
   if(!type||!audio.size||audio.size>1000000)return notice('Выберите MP3, M4A, WAV, OGG или WebM до 1 МБ.');
   const reader=new FileReader();
   reader.onload=()=>{
    const value=reader.result;
    if(!allowed.test(value))return notice('Не удалось прочитать запись.');
    const probe=new Audio();
    probe.onloadedmetadata=()=>{
     if(Number.isFinite(probe.duration)&&probe.duration>9.05)return notice('Сократите приветствие до 9 секунд.');
     custom=value;sync();
     try{localStorage.setItem(storeKey,value)}catch{notice('Не хватило места. Запись доступна до перезагрузки.')}
    };
    probe.onerror=()=>notice('Этот файл не воспроизводится. Попробуйте другой формат.');
    probe.src=value;
   };
   reader.onerror=()=>notice('Не удалось прочитать запись.');
   reader.readAsDataURL(new Blob([audio],{type:'audio/'+type}));
 };
 $('clearHello').onclick=()=>{
   try{localStorage.removeItem(storeKey)}catch{}
   custom='';sync();
 };
 test.onclick=()=>play(true);
 sync();
}
