// One phrase per line, two 4/4 bars per phrase. The keys, soft bass
// and chimes are synthesized locally. No mic or network audio service.
const example=`Вдоль дороги дремлют ели,
Всё вокруг белым-бело.
Даже здесь, среди метели,
Мне от слов твоих тепло.`;
const title='Одна дорога';
const maxLines=32, maxChars=64;
const verses=[
 ['Одна дорога',example],
 ['Напарнику',`В тот день метель мела стеной,
И встал мотор на перевале.
Спасибо, что остался ты со мной,
Пока мы помощь вызывали.

Давай приедем в этот край,
Когда взойдут лесные травы.
И снова заварим крепкий чай
У нашей старой переправы.`],
 ['Нашей смене',`Давно в посёлке гасят свет,
На сопках тает луч заката.
За добрый смех и за совет
Спасибо вам, мои ребята.

Пускай за окнами пурга
И ночь полярная над нами,
Мне эта смена дорога
Людьми, делами и друзьями.`],
 ['Тем, кто ждёт',`Здесь ночь полярная длинна,
И вьюга заметает двери.
А мне из вашего окна
Светло на Крайнем Севере.

Спасибо, что в родном краю
Вы так тепло меня встречаете.
Я ваши письма берегу,
А вы об этом и не знаете.`]
];
// Fit a small transition model to the reference bell phrases. Sample
// transitions on weak beats, favor chord tones on strong beats and land
// on the tonic. Syllables set the note count, letters seed repeatable takes.
function melodyFor(line,k,chords,phrases,take,last){
 const steps=new Map(),scale=[66,67,69,71,73,74,76,78,79,81];
 for(const phrase of phrases){
  for(let i=1;i<phrase.length;i++){
   const a=phrase[i-1],b=phrase[i];
   if(a&&b)steps.set(a,[...(steps.get(a)||[]),b]);
  }
 }
 let seed=take*197+17;
 for(const ch of line)seed=Math.imul(seed^ch.codePointAt(0),16777619)>>>0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const syllables=line.match(/[аеёиоуыэюяaeiouy]/giu)?.length||4;
 const pulses=Math.max(3,Math.min(last?10:14,syllables));
 let prev=phrases[k][0];
 return Array.from({length:pulses},(_,i)=>{
  const at=Math.round(i*(last?12:14)/(pulses-1))*.5;
  const chord=chords[at>=4?1:0];
  const tones=scale.filter(n=>chord.some(v=>(v-n)%12===0));
  const pool=at%2===0?tones:(steps.get(prev)||scale);
  const choices=pool.filter(n=>Math.abs(n-prev)<=5);
  const list=choices.length?choices:tones;
  const pitch=i===pulses-1&&last?74:list[Math.floor(random()*list.length)];
  prev=pitch;
  return [at,pitch];
 });
}
function instrumental(words,bpm,take){
 const count=words.length;
 const hz=22050,beat=60/bpm;
 const parts=[
   // Two voicings, each with a bass note and an arpeggio
   [[38,57,62,66,69],[45,57,61,64,69]],  // D, A
   [[47,54,59,62,66],[43,55,59,62,66]],  // Bm, Gmaj7
   [[42,57,62,66,69],[40,55,59,62,67]],  // D/F#, Em7
   [[45,57,62,64,69],[38,54,57,62,66]]   // Asus4, D
 ];
 const tune=[
  [69,74,76,78,76,73,71,69],
  [71,74,78,78,79,78,76,74],
  [69,74,76,78,76,74,71,67],
  [69,71,73,76,74,null,69,74]
 ];
 const patterns=[[1,3,2,4,3,2,3,2],[1,2,4,3,2,3,4,3]];
 const length=Math.round(count*8*beat*hz),wave=new Float32Array(length),cache=new Map();
 function voice(key,note){
   const id=key+note;
   if(cache.has(id))return cache.get(id);
   const bass=key==='bass',bell=key==='bell';
   const v=new Float32Array(Math.round((bass?3.5:bell?2.45:1.75)*hz));
   const omega=Math.PI*2*440*Math.pow(2,(note-69)/12)/hz;
   const fall=Math.exp(-1/(hz*(bass?1.12:bell?.62:.44)));
   const attack=Math.exp(-1/(hz*(bass?.045:bell?.012:.006)));
   let a=1,d=1;
   for(let i=0;i<v.length;i++){
     const x=omega*i;
     const fundamental=Math.sin(x)+.38*Math.sin(x*1.0019);
     const upper=bell?.15*Math.sin(x*3.007)+.07*Math.sin(x*4.011):
       .34*Math.sin(2.001*x)+.13*Math.sin(3.002*x);
     v[i]=(fundamental+d*upper)*d*(1-a)*Math.min(1,(v.length-i)/(hz*.22));
     d*=fall;a*=attack;
   }
   cache.set(id,v);return v;
 }
 function strike(key,note,t,volume){
   const offset=Math.round(t*beat*hz),sound=voice(key,note),n=Math.min(length-offset,sound.length);
   for(let i=0;i<n;i++)wave[offset+i]+=volume*sound[i];
 }
 for(let line=0;line<count;line++){
   const k=line===count-1?3:line%4;
   if(take){
     for(const [at,pitch] of melodyFor(words[line],k,parts[k],tune,take,line===count-1))
       strike('bell',pitch,line*8+at,at%2===0?.105:.077);
   }
   for(let bar=0;bar<2;bar++){
     const notes=parts[k][bar],start=line*8+bar*4;
     strike('bass',notes[0],start,.17);
     strike('bass',notes[0]+12,start+2,.065);
     const ending=line===count-1&&bar===1;
     const sequence=patterns[(bar+Math.floor(line/4))%2];
     for(let i=0;i<(ending?4:8);i++)strike('key',notes[sequence[i]],start+i*.5+(i%2?.014:0),[.11,.05,.077,.049][i%4]);
     for(let i=0;i<4;i++){
       const note=tune[k][bar*4+i];
       if(!take&&note!==null&&(!ending||!i))strike('bell',note,start+i,i%2?.076:.098);
     }
   }
 }
 // Short, quiet reflections. Final fade prevents a click at the seam.
 let peak=.01;
 const early=Math.round(.117*hz),late=Math.round(.274*hz);
 for(let i=0;i<length;i++){
   wave[i]=(wave[i]+(i>early?.084*wave[i-early]:0)+(i>late?.13*wave[i-late]:0))*Math.min(1,(length-i)/(hz*.86));
   peak=Math.max(peak,Math.abs(wave[i]));
 }
 const buffer=new ArrayBuffer(44+length*2),view=new DataView(buffer);
 function put(k,text){for(let i=0;i<text.length;i++)view.setUint8(k+i,text.charCodeAt(i))}
 put(0,'RIFF');put(8,'WAVEfmt ');put(36,'data');
 for(const [k,n] of [[4,36+length*2],[16,16],[24,hz],[28,hz*2],[40,length*2]])view.setUint32(k,n,true);
 for(const [k,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(k,n,true);
 for(let i=0;i<length;i++)view.setInt16(44+2*i,Math.round(wave[i]*25200/peak),true);
 return new Blob([buffer],{type:'audio/wav'});
}

const player=`
 <div class="songPlayer">
   <div class="songCover">
     <div class="songTop"><span class="songTrack"></span><span class="songCount"></span></div>
     <div class="songLyrics" dir="auto">
       <strong class="songNow"></strong>
       <span class="songNext"></span>
     </div>
   </div>
   <div class="songTransport">
     <button type="button" class="songPlay" aria-label="Воспроизвести">
       <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="songStart" d="M6 3.5v17l14-8.5z"/><path class="songPause" d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>
     </button>
     <span class="songElapsed">0:00</span>
     <input type="range" min="0" max="1" value="0" step="0.001" class="songTime" aria-label="Позиция в песне">
     <span class="songTotal">0:00</span>
   </div>
   <audio preload="metadata"></audio>
   <div class="songError" role="alert" hidden></div>
 </div>`;

// This same player drives the offline, self-contained karaoke file.
function attach(root){
 const find=s=>root.querySelector(s);
 const sound=find('audio'),toggle=find('.songPlay'),seek=find('.songTime');
 const line=find('.songNow'),next=find('.songNext'),counter=find('.songCount'),error=find('.songError');
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 let lyrics=[],index=-1,tick=0,source='';
 function paint(){
   const span=Number.isFinite(sound.duration)?sound.duration:0;
   const t=sound.currentTime||0,progress=span?Math.min(1,t/span):0;
   const row=Math.min(lyrics.length-1,Math.floor(progress*lyrics.length));
   if(row!==index){
     line.textContent=lyrics[row]||'';
     next.textContent=lyrics[row+1]||'';
     counter.textContent=(row+1)+' / '+lyrics.length;
     line.classList.toggle('songLong',lyrics[row]?.length>34);
     next.classList.toggle('songLong',lyrics[row+1]?.length>34);
     index=row;
   }
   find('.songElapsed').textContent=clock(t);
   find('.songTotal').textContent=clock(span);
   seek.value=progress;
   seek.setAttribute('aria-valuetext',clock(t)+' из '+clock(span));
   seek.disabled=!span;
   const running=!sound.paused&&!sound.ended;
   toggle.setAttribute('aria-label',running?'Пауза':'Воспроизвести');
   toggle.classList.toggle('songRunning',running);
   cancelAnimationFrame(tick);
   if(running)tick=requestAnimationFrame(paint);
 }
 function report(){
   error.textContent='Не удалось включить звук. Попробуйте другую запись или другой браузер.';
   error.hidden=false;
 }
 toggle.onclick=async()=>{
   if(!sound.paused){sound.pause();return}
   if(sound.ended)sound.currentTime=0;
   error.hidden=true;
   try{await sound.play()}catch(e){if(e.name!=='AbortError')report()}
 };
 seek.oninput=()=>{if(sound.duration){sound.currentTime=sound.duration*Number(seek.value);paint()}};
 for(const event of ['loadedmetadata','durationchange','play','pause','ended','seeked'])sound.addEventListener(event,paint);
 sound.addEventListener('error',()=>{if(sound.hasAttribute('src'))report()});
 return {
   use(words,track,name){
     sound.pause();error.hidden=true;
     lyrics=words;index=-2;
     find('.songTrack').textContent=name;
     if(source!==track){
       if(source)URL.revokeObjectURL(source);
       source=track;sound.src=source;
     }else sound.currentTime=0;
     paint();
   },
   pause(){sound.pause()},
   cleanup(){
     sound.pause();sound.removeAttribute('src');sound.load();
     cancelAnimationFrame(tick);
     if(source)URL.revokeObjectURL(source);
   }
 };
}
function asURI(blob){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
 });
}
function save(blob,filename){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download=filename;
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),120000);
}
async function karaoke(words,sound,name){
 const local=async path=>{
   const r=await fetch(new URL(path,import.meta.url));
   if(!r.ok)throw Error('resource');
   return r;
 };
 const [track,cover,css]=await Promise.all([
   asURI(sound),local('art/camp.webp').then(r=>r.blob()).then(asURI),
   local('song.css?v=studio7').then(r=>r.text())
 ]);
 const style=css.split('/* editor */')[0].replace('url(art/camp.webp)','url('+cover+')');
 const content=JSON.stringify([words,track,name]).replace(/</g,'\\u003c');
 const html=`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data:">
 <title>Вахтовик · Караоке</title><style>
 *{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;background:#0a1a31;display:grid;place-items:center;padding:16px;font:16px/1.45 Arial,sans-serif}
 button,input{cursor:pointer}button{border:0}main{width:min(720px,100%);min-width:0}input[type=range]{accent-color:#ff681f}
 ${style}</style>
 <main>${player}<noscript style="color:white">Для показа стихов включите JavaScript в браузере.</noscript></main>
 <script>const view=(${attach.toString()})(document);view.use(...${content})<\/script></html>`;
 return new Blob(['\uFEFF',html],{type:'text/html;charset=utf-8'});
}
function readLyrics(raw){
 if(raw.length>2500)throw Error('Текст слишком длинный. Оставьте до 2 500 символов.');
 const words=raw.split(/\r\n?|\n/).map(s=>s.trim()).filter(Boolean);
 if(!words.length)throw Error('Добавьте хотя бы одну строку.');
 if(words.length>maxLines)throw Error('Добавьте до '+maxLines+' непустых строк.');
 const bad=words.findIndex(s=>s.length>maxChars);
 if(bad>=0)throw Error('Разделите строку № '+(bad+1)+' на части до '+maxChars+' символов.');
 return words;
}
function audioFile(file,signal){
 const ext=file.name.split('.').pop().toLowerCase();
 const type=new Map([['mp3','audio/mpeg'],['m4a','audio/mp4'],['wav','audio/wav'],['ogg','audio/ogg']]).get(ext);
 if(!type||file.size>12*1024*1024||!file.size)throw Error('Выберите MP3, M4A, OGG или WAV до 12 МБ.');
 const sound=new Blob([file],{type});
 return new Promise((resolve,reject)=>{
   const audio=new Audio(),url=URL.createObjectURL(sound);
   const timer=setTimeout(()=>finish(false),12000);
   const stop=()=>finish(false);
   const finish=ok=>{
     clearTimeout(timer);signal.removeEventListener('abort',stop);
     audio.onloadedmetadata=audio.onerror=null;
     audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);
     if(ok)resolve(sound);
     else reject(Error('Выберите запись длиной от 1 секунды до 10 минут в поддерживаемом браузером формате.'));
   };
   audio.preload='metadata';
   audio.onloadedmetadata=()=>finish(audio.duration>=1&&audio.duration<=600);
   audio.onerror=stop;signal.addEventListener('abort',stop,{once:true});audio.src=url;
 });
}

// A draft survives closing the dialog, but never leaves this tab.
let draft=example,bpm=88,custom=null,take=0;
export function openSong({dialog,icon,upload=false}){
 const signal=dialog('Песня на свои стихи',`
  <div id="songBox">
    ${player}
    <div class="songForm">
      <section>
        <div class="songLabel"><label for="songText">Слова песни</label>
         <button id="songImport">${icon('upload')}Загрузить TXT</button>
        </div>
        <div class="verseRow">
         <select id="songExample" aria-label="Примеры стихов">
         <option value="">Идеи для песни</option>
         ${verses.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}
         </select>
         <button id="songUndo" hidden>Вернуть свой текст</button>
        </div>
        <textarea id="songText" rows="5" spellcheck="true" maxlength="2500" aria-describedby="songHelp" placeholder="Напишите по одной строке на каждый музыкальный фрагмент"></textarea>
        <div class="songMeta"><button id="songReset">${icon('reset')}Вернуть пример</button><span id="songAmount"></span></div>
        <input hidden type="file" id="songTxt" accept=".txt,text/plain">
      </section>
      <section>
        <div class="songLabel"><label for="songTempo">Музыка</label><button id="songAudio">${icon('upload')}Своё аудио</button></div>
        <input hidden type="file" id="songFile" accept=".mp3,.m4a,.wav,.ogg">
        <select id="songTempo" aria-label="Темп мелодии «Одна дорога»">
          <option value="72">Спокойно · 72 уд/мин</option>
          <option value="88">Умеренно · 88 уд/мин</option>
          <option value="108">Бодро · 108 уд/мин</option>
        </select>
        <div id="songCustom" hidden><span></span><button aria-label="Убрать своё аудио" title="Убрать своё аудио">${icon('close')}</button></div>
        <button id="songCompose" type="button">${icon('spark')}Сочинить мелодию по стихам</button>
        <p id="songHelp"></p>
        <div class="songLinks">
          <button type="button" id="songBacking">${icon('download')}Минус WAV</button>
          <button type="button" id="songWords">${icon('download')}Стихи TXT</button>
        </div>
      </section>
    </div>
    <div id="songWarning" role="alert" hidden></div>
    <div class="songFoot">
     <span>Файл с музыкой и словами откроется в браузере без интернета.</span>
     <button class="btn primary" id="songExport">${icon('download')}Скачать караоке</button>
    </div>
  </div>`,true);
 const box=document.getElementById('songBox'),get=id=>box.querySelector('#song'+id);
 const view=attach(box),poem=get('Text'),tempo=get('Tempo'),extra=get('Custom'),warning=get('Warning');
 let rendered=null,signature='',words,uri='',pending=0;
 const name=()=>custom?.name||(take?'Моя мелодия · '+take:title);
 function report(message){
   warning.hidden=!message;warning.textContent=message;
   if(message)warning.scrollIntoView({block:'nearest'});
 }
 function update(){
   report('');
   const count=poem.value.split('\n').filter(s=>s.trim()).length;
   get('Amount').textContent=count+' / '+maxLines;
   tempo.hidden=!!custom;extra.hidden=!custom;
   get('Backing').hidden=get('Compose').hidden=!!custom;
   get('Compose').lastChild.textContent=take?'Другой вариант мелодии':'Сочинить мелодию по стихам';
   extra.querySelector('span').textContent=custom?.name||'';
   get('Help').textContent=custom?'Слова сменяются через равные интервалы по всей длине вашей записи. Для своей песни загрузите запись с вокалом.':take?'Мелодия подобрана в браузере по ритму строк. Музыка без вокала. Чтобы добавить голос, загрузите готовую запись.':'Мелодия «Одна дорога» без вокала. Пойте по одной строке на два такта или добавьте свою запись с голосом.';
   try{words=readLyrics(poem.value)}
   catch(e){
     view.pause();report(e.message);
     for(const b of [get('Export'),get('Backing'),get('Words'),get('Compose'),box.querySelector('.songPlay')])b.disabled=true;
     return;
   }
   for(const b of [get('Export'),get('Backing'),get('Words'),get('Compose'),box.querySelector('.songPlay')])b.disabled=false;
   const key=custom||JSON.stringify([take?words:words.length,bpm,take]);
   if(key!==signature){
     signature=key;rendered=custom?.sound||instrumental(words,bpm,take);
     uri=URL.createObjectURL(rendered);
   }
   view.use(words,uri,name());
 }
 signal.addEventListener('abort',()=>view.cleanup(),{once:true});
 poem.value=draft;tempo.value=bpm;
 let own=null;
 const undo=get('Undo'),examples=get('Example');
 examples.onchange=()=>{
   if(!examples.value)return;
   if(own===null)own=poem.value;
   draft=poem.value=verses[+examples.value][1];undo.hidden=false;update();
 };
 undo.onclick=()=>{draft=poem.value=own;own=null;undo.hidden=true;examples.value='';update()};
 let revise;
 function edit(){
  examples.value='';own=null;undo.hidden=true;draft=poem.value;clearTimeout(revise);
  if(!take||custom)return update();
  view.pause();
  for(const b of [get('Export'),get('Backing'),get('Words'),get('Compose'),box.querySelector('.songPlay')])b.disabled=true;
  revise=setTimeout(update,270);
 }
 signal.addEventListener('abort',()=>clearTimeout(revise),{once:true});
 poem.oninput=edit;
 get('Compose').onclick=()=>{take++;update()};
 tempo.onchange=()=>{bpm=Number(tempo.value);update()};
 get('Import').onclick=()=>get('Txt').click();
 get('Audio').onclick=()=>get('File').click();
 get('Reset').onclick=()=>{pending++;poem.value=example;custom=null;take=0;bpm=88;tempo.value=bpm;edit()};
 extra.querySelector('button').onclick=()=>{pending++;custom=null;update()};
 get('Txt').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';if(!file)return;
   try{
     if(!/\.txt$/i.test(file.name)||file.size>12000)throw Error('Выберите файл .txt со стихами до 12 КБ.');
     const bytes=await file.arrayBuffer();
     if(signal.aborted)return;
     let text=new TextDecoder().decode(bytes);
     if(text.includes('\ufffd'))text=new TextDecoder('windows-1251').decode(bytes);
     if(text.includes('\x00'))throw Error('Сохраните стихи в текстовом файле в кодировке UTF-8.');
     readLyrics(text);
     poem.value=text;edit();
   }catch(e){if(!signal.aborted)report(e.message)}
 };
 get('File').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';if(!file)return;
   const job=++pending;view.pause();
   try{
     const sound=await audioFile(file,signal);
     if(signal.aborted||pending!==job)return;
     custom={sound,name:file.name};update();
   }catch(e){if(!signal.aborted&&pending===job)report(e.message)}
 };
 get('Backing').onclick=()=>save(rendered,name()+' · '+bpm+'.wav');
 get('Words').onclick=()=>save(new Blob(['\uFEFF',draft.replace(/\n/g,'\r\n')],{type:'text/plain;charset=utf-8'}),'Слова песни.txt');
 get('Export').onclick=async()=>{
   const button=get('Export');
   button.disabled=true;report('');
   try{
     const file=await karaoke(words,rendered,name());
     if(!signal.aborted)save(file,'Вахтовик · Караоке.html');
   }catch{if(!signal.aborted)report('Не удалось собрать караоке. Проверьте соединение и попробуйте ещё раз.')}
   finally{button.disabled=!!words&&get('Words').disabled}
 };
 update();
 if(upload)get('Txt').click();
}
