// Fixed map coordinates keep the illustrated landmarks and keyboard-accessible stops together.
const route = [
  [420,410,'Площадь','Центральная площадь','Мастер смены','newyear4',
   'Здесь встречаются бригады. Мастер распределяет задачи и связывает работу разных специалистов. За ёлкой видна буровая вышка.',
   'Кто согласует работу всей смены?',['Геодезист','Мастер смены','Повар'],1],
  [420,216,'Буровая','Буровая площадка','Бурильщик','rig',
   'Бурильщик и его помощники работают посменно. Сведения о пройденной глубине, ходе работ и состоянии оборудования передают следующей бригаде.',
   'В чём ведут записи о ходе смены?',['В вахтовом журнале','В путевом листе','В меню столовой'],0],
  [145,216,'Трасса','Трубопроводная трасса','Геодезист','pipes',
   'До строителей здесь проходит геодезист. По проекту он отмечает на местности ось будущего трубопровода и сверяет высоты.',
   'Кто переносит проектные точки на местность?',['Изолировщик','Сварщик','Геодезист'],2],
  [145,410,'Сварка','Сварочный пост','Электрогазосварщик','rig',
   'Из отдельных труб собирают длинные секции. Сварщик соединяет кромки труб, а специалисты по контролю проверяют готовый шов.',
   'Как называется место соединения двух труб?',['Стык','Пролёт','Скважина'],0],
  [695,216,'Кран','Крановая площадка','Машинист крана','port',
   'С высоты кабины видна разгрузочная площадка. Машинист управляет краном, а внизу ему помогает стропальщик, который готовит груз к подъёму.',
   'Кто закрепляет груз на стропах?',['Геодезист','Стропальщик','Бурильщик'],1],
  [695,410,'Жильё','Жилые вагончики','Электромонтёр','camp',
   'В полярную ночь свет в жилых модулях горит даже днём. Электромонтёр обслуживает сеть, светильники и распределительные щиты.',
   'Что входит в работу электромонтёра?',['Обслуживание освещения','Разметка трассы','Учёт продуктов'],0],
  [695,602,'Зал','Спортивный зал','Инструктор','north',
   'У соседних бригад разное время отдыха. Инструктор составляет расписание тренировок и собирает команды для турнира по волейболу.',
   'На час свободен один зал. Как провести два занятия по полчаса?',['Отменить оба','Начать одновременно','Поставить по очереди'],2],
  [420,602,'Столовая','Столовая','Повар','newyear3',
   'В столовой готовят обеды сразу для нескольких бригад. Повар сверяет количество порций с графиком смен и рассчитывает продукты по технологической карте.',
   'На столе 18 обедов. Придут две бригады по 12 человек. Сколько ещё нужно?',['4 порции','6 порций','12 порций'],1],
  [145,602,'Медпункт','Медпункт','Фельдшер','newyear1',
   'В медпункте посёлка дежурит фельдшер. В конце смены он передаёт дежурство коллеге. За окнами уже зажглись огни праздничной площади.',
   'Кто из команды работает в медпункте?',['Фельдшер','Машинист крана','Мастер смены'],0]
];
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const pine=(x,y,s=1)=>`<use href="#vpine" transform="translate(${x} ${y}) scale(${s})"/>`;
const glow=(x,y,r=17)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#vglow)"/><circle cx="${x}" cy="${y}" r="2.8" fill="#fffbd9"/>`;
const shadow=(w,h=17)=>`<ellipse cx="-9" cy="1" rx="${w}" ry="${h}" fill="#1e397a" opacity=".27"/>`;
function house(col,emblem=''){
 return `${shadow(95)}
 <path fill="#1c3962" d="M-81 -64v50L-36 4V-48Z"/>
 <path fill="${col}" d="M-36 -47v51L81 -13V-63Z"/>
 <path fill="#122e54" d="M-82 -61l46 18 119 -17V-68l-45 -18 -120 16Z"/>
 <path fill="#f3fbff" d="M-85 -68l48 19 122 -18 -46 -18Z"/>
 <path fill="#b2d1fa" d="M-85 -68v-6l48 18v7Z"/>
 <path fill="#dfeeff" d="M-85 -74l48 18 122 -17 -46 -18Z"/>
 <path fill="#5d79a4" d="M-60 -81v-21l8 -1 6 2v18l-9 4Z"/>
 <path fill="#fff" d="M-63 -102l10 -3 9 3 -10 3Z"/>
 ${repeat(2,i=>`<path fill="#ffbb61" d="M${-74+19*i} ${-51+7*i}l12 5v17l-12 -5Z"/>`)}
 <g transform="translate(-35 -46) skewY(-8)">
 <rect width="116" height="4" y="39" fill="#e4f6ff" opacity=".55"/>
 ${repeat(5,i=> i===2?'<path fill="#173a67" d="M49 15h19v35H49Z"/><path fill="#ffca76" d="M52 18h13v12H52Z"/>':`<rect x="${6+i*22}" y="12" width="16" height="20" rx="2" fill="url(#vlight)" stroke="#294164" stroke-width="2"/><path d="M${14+i*22} 12v20" stroke="#5c454c"/>`)}
 ${repeat(12,i=>glow(4+9.6*i,4+(i%2)*1.7,7))}
 </g><path d="M11 0l25 -4 11 5 -27 4Z" fill="#d6eeff"/>${emblem}`;
}
function scene(){
 const tower=`${shadow(81)}
 <path d="M-42 -12L-13 -160H13L42 -12 M-22 -117H22M-30 -75H30M-37 -36H37" stroke="#243557" stroke-width="7" fill="none"/>
 <path d="M-42 -12 30 -75 -20 -117 12 -156 M42 -12 -30 -75 20 -117 -12 -156" fill="none" stroke="#fdb76b" stroke-width="4"/>
 <path d="M-32 -122h64v8h-64ZM-20 -162h40v11h-40Z" fill="#bb482a"/><path d="M-18 -163h36M-31 -122h62" stroke="#fff" stroke-width="3"/>
 <path fill="#344e71" d="M-67 -38l33 8v34l-33 -8ZM-35 -30l96 -5v29L-35 4Z"/>
 <path fill="#f1faff" d="M-69 -39l102 -6 30 9 -97 7Z"/>
 ${repeat(6,i=>`<rect x="${-28+i*14}" y="${-20-i}" width="9" height="13" fill="#ffca72"/>`)}
 ${glow(0,-169,30)}${glow(-29,-116)}${glow(29,-116)}${glow(0,-40,48)}`;
 const crane=`${shadow(83)}
 <g stroke="#283857" stroke-width="2"><path d="M-73 -113L36 -141V-29M-64 -109V-58" fill="none"/>
 <path fill="#e99a33" d="M25 -12v-126h21v126ZM-86 -115H83v13H-86Z"/>
 <path d="M-86 -114H82" stroke="#ffebaf" stroke-width="4"/>
 <path fill="none" d="${repeat(5,i=>'M26 '+(-22-19*i)+'l19 -9 -19 -10')}${repeat(8,i=>'M'+(-84+20*i)+' -103l10 -11 10 11')}"/>
 <rect x="12" y="-100" width="25" height="24" fill="#ffcf7e"/><rect x="15" y="-97" width="17" height="13" fill="#24517c"/>
 <rect x="54" y="-101" width="29" height="16" fill="#274669"/><path fill="none" d="M-70 -61v12h10v-12M-65 -48q0 9 9 2" stroke-width="4"/></g>
 <path fill="#405878" d="M-2 -19h75V-5L0 2Z"/>${glow(36,-141)}${glow(-85,-111)}`;
 const pipes=`${shadow(91)}
 ${repeat(3,i=>`<g transform="translate(${i*22-20} ${i*13-32})"><path d="M-63 8L53 -28" fill="none" stroke="url(#vpipe)" stroke-width="29" stroke-linecap="round"/>
 <path d="M-63 -2l114 -35" stroke="#e6f3ff" stroke-width="5" stroke-linecap="round"/>
 <ellipse cx="-63" cy="8" rx="12" ry="14" stroke="#bdd9ff" stroke-width="4" fill="#1e3258"/></g>`)}
 <path d="M-72 -55v-36H20" fill="none" stroke="#475880" stroke-width="9"/>${glow(-62,-91,25)}${glow(16,-91,23)}`;
 const fir=`<ellipse rx="113" ry="31" fill="#556db4"/><ellipse cy="-6" rx="114" ry="29" fill="#d4eaff"/>
 ${pine(0,-3,1.7)}
 ${repeat(4,k=>repeat(7,i=>glow((i-3)*(8+3*k),-114+k*26-(i-3)**2*1.04,12)))}
 <circle cy="-162" r="54" fill="url(#vglow)"/><path fill="#fff3a7" stroke="#ffc36a" stroke-width="2" d="M0 -186l6 14 16 2 -12 10 4 16 -14 -8 -14 8 4 -16 -12 -10 16 -2Z"/>
 ${repeat(4,i=>`<g transform="translate(${[52,-61,-35,24][i]} ${[0,1,11,10][i]})"><rect x="-12" y="-21" width="25" height="21" fill="${i%2?'#ba443b':'#1d66ab'}"/><path d="M0 -20V0M-13 -17h26" stroke="#ffcb76" stroke-width="4"/></g>`)}`;
 const decor=(d)=>`<circle cy="-63" r="24" fill="#fffdf3" stroke="#203a64" stroke-width="3"/><path transform="translate(0 -63)" d="${d}" stroke="#19467c" stroke-width="4" stroke-linecap="round" fill="none"/>`;
 const buildings=[fir,tower,pipes,house('#35527b',`<path d="M-40 -30l-34 -23 -4 5 33 25" fill="#1d344d"/>${repeat(11,i=>`<path d="M-41 -25l${32*Math.cos(i*1.7)} ${41*Math.sin(i*1.7)}" stroke="#fce597" stroke-width="2"/>`)}${glow(-41,-25,38)}`),crane,
 `<g transform="translate(-30 -51) scale(.73)">${house('#375b93')}</g>${house('#297ca3')}`,
 house('#456992',decor('M-14 -5V5m5 -14V9M-9 0H9M9 -9V9M14 -5V5')),
 house('#b5552c',decor('M-7 12V0M-13 -11v6a6 6 0 0 0 12 0v-6M-7 -11v7M8 12V-11Q2 -7 4 2H8')),
 house('#2e7793','<rect x="-22" y="-87" width="45" height="45" rx="8" fill="white"/><path d="M0 -80v31M-15 -65h30" stroke="#e54a49" stroke-width="10"/>')];
 return `<svg aria-hidden="true" class="vIllustration" viewBox="0 0 840 680" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="vlight" x2="0" y2="1"><stop stop-color="#ffb45d"/><stop offset="1" stop-color="#fff0b1"/></linearGradient>
 <linearGradient id="vpipe" x2=".27" y2="1"><stop stop-color="#8faacc"/><stop offset="1" stop-color="#345381"/></linearGradient>
 <linearGradient id="vSnow" x2=".2" y2="1"><stop stop-color="#849bce"/><stop offset=".55" stop-color="#bacfec"/><stop offset="1" stop-color="#6e8eca"/></linearGradient>
 <radialGradient id="vglow"><stop stop-color="#fff"/><stop offset=".2" stop-color="#ffe077" stop-opacity=".86"/><stop offset="1" stop-color="#ffba56" stop-opacity="0"/></radialGradient>
 <g id="vpine">
 <ellipse rx="34" ry="7" fill="#153f72" opacity=".24"/><path d="M-4 -20H4V0H-4Z" fill="#314373"/>
 ${repeat(4,i=>`<g transform="translate(0 ${-9-i*17}) scale(${1-i*.145} 1)"><path fill="${i%2?'#134c65':'#126173'}" d="M0 -38L-39 -2Q-20 13 0 2Q24 12 39 -2Z"/><path fill="#e9f6ff" d="M0 -38L-35 -7Q-22 -3 -18 -11Q-5 3 9 -12Q19 -4 34 -7Z"/></g>`)}
 </g></defs>
 <image href="art/camp.webp" width="840" height="400" preserveAspectRatio="xMidYMin slice"/>
 <path fill="#48629a" d="M0 161l87 -52 33 13 37 -28 59 52 79 -31 44 19 88 -38 75 27 93 -47 71 48 112 -44 62 35V245H0Z"/>
 <path fill="#aac9f8" d="M65 123l22 -14 33 13 37 -28 38 32 -35 -17 -11 19 -8 -12 -26 17 -27 -14ZM550 100l45 -24 47 32 -43 -17 -10 18 -5 -13ZM726 101l52 -21 54 30 -49 -19 -14 19 -4 -17Z"/>
 <path fill="url(#vSnow)" d="M0 159Q110 130 240 156T510 151T840 140V680H0Z"/>
 ${repeat(41,i=>pine(i*21,157+Math.sin(i*7)*8,.21+(i%5)*.05))}
 <path d="M-10 349L429 167 850 350 430 553Z M117 678L410 346 714 680M-15 535L410 346 855 546M426 168L410 346 433 538" fill="none" stroke="#7289bb" stroke-width="27" stroke-linejoin="round"/>
 <path d="M-10 349L429 167 850 350 430 553Z M117 678L410 346 714 680M-15 535L410 346 855 546M426 168L410 346 433 538" fill="none" stroke="#c9e0ff" stroke-width="2" stroke-dasharray="10 10"/>
 ${repeat(12,i=>pine(i%2?825:15,185+42*i,.61+(i%4)*.09))}
 ${repeat(8,i=>`<g transform="translate(${i%2?569:270} ${190+112*Math.floor(i/2)})"><path d="M0 0V-45" stroke="#244474" stroke-width="5"/><path d="M-9 -41v-14l9 -8 9 8v14Z" fill="#34537b"/>${glow(0,-49,29)}</g>`)}
 ${[2,1,4,3,0,5,8,7,6].map(i=>`<g data-stop="${i}" transform="translate(${route[i][0]} ${route[i][1]})">${buildings[i]}</g>`).join('')}
 ${repeat(14,i=>pine(i*67,700+Math.cos(i)*15,.55+(i%3)*.1))}
 ${repeat(81,i=>`<circle cx="${(i*137)%841}" cy="${i*79%679}" pointer-events="none" r="${.72+i%3*.56}" fill="white" opacity=".8"/>`)}
 </svg>`;
}
const key='vahta.village.1';
const day=new Date();
const today=1+Math.floor(Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000)%8;
const serial=n=>String(n+1).padStart(2,'0');
export function openVillage({dialog,modal,icon}){
 const signal=dialog('Посёлок героев',`<section id="vaVillage">
 <div class="vTools"><button data-act="tour">${icon('spin')}Экскурсия</button><button data-act="day">${icon('spark')}Профессия дня</button><button data-act="lesson">${icon('movie')}Видеоурок</button><button data-act="book">${icon('save')}Книжка героя <span></span></button></div>
 <div class="vBody"><div class="vMap" role="group" aria-label="Карта посёлка">
 <div class="vTerrain">${scene()}${route.map(([x,y,label,long],i)=>`<button data-place="${i}" aria-label="${serial(i)} · ${long}" style="left:${x/8.4}%;top:${(y+22)/6.8}%"><b>${serial(i)}</b>${label}</button>`).join('')}</div>
 </div><div class="vPanel" aria-live="polite"></div></div>
 <div class="vBar"><button data-act="prev" aria-label="Предыдущая остановка">‹</button><div class="vPos"></div><button data-act="next" aria-label="Следующая остановка">›</button>
 <button data-act="voice" aria-pressed="false">Озвучка</button><button data-act="music" aria-pressed="false">Музыка</button></div>
 </section>`,true);
 modal.classList.add('villageOpen');
 const root=modal.querySelector('#vaVillage'),sel=s=>root.querySelector(s),panel=sel('.vPanel'),control=name=>sel('[data-act="'+name+'"]');
 let done=new Set(),canStore=true,place=0,page='explore',timer=0,tour=false,voice=false,speaking=false,player=null,clip='',beat=0;
 try{const v=JSON.parse(localStorage.getItem(key)||'[]');done=new Set(route.map((_,i)=>i).filter(i=>v.includes(i)))}catch{canStore=false}
 const canSpeak='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
 control('voice').hidden=!canSpeak;
 control('music').hidden=!window.AudioContext;
 function stopVoice(){if(speaking){speaking=false;window.speechSynthesis.cancel()}}
 function speak(){
   stopVoice();if(!voice||page!=='explore')return;
   const entry=route[place],speech=new SpeechSynthesisUtterance(entry[3]+'. '+entry[6]);
   speech.lang='ru-RU';speech.rate=1.04;
   speech.onerror=e=>{
    if(['canceled','interrupted'].includes(e.error)||signal.aborted)return;
    voice=false;control('voice').setAttribute('aria-pressed','false');control('voice').textContent='Нет голоса';control('voice').disabled=true;
   };
   speaking=true;window.speechSynthesis.speak(speech);
 }
 function stopMusic(){
   clearInterval(beat);
   if(player){player.close().catch(()=>{});player=null}
   control('music').setAttribute('aria-pressed','false');
 }
 function music(){
   if(player)return stopMusic();
   try{
    player=new AudioContext();let t=0;
    const tune=[76,79,83,81,79,74,71,0,72,76,79,83,81,79,76,0,74,78,81,86,83,81,78,0,76,79,83,88,86,83,79,0],low=[52,48,50,55];
    function note(id,dur,level){
      if(!id)return;
      let o=player.createOscillator(),g=player.createGain(),s=player.currentTime;
      o.frequency.value=440*2**((id-69)/12);
      g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(level,s+.027);g.gain.exponentialRampToValueAtTime(.0001,s+dur);
      o.connect(g);g.connect(player.destination);o.start();o.stop(s+dur+.01);
    }
    function step(){
      if(!player)return;
      if(t%4===0){const n=low[Math.floor(t/8)];note(n,3,.049);note(n+7,2.5,.027)}
      note(tune[t],1.8,.04);t=(t+1)%32;
    }
    step();beat=setInterval(step,406);control('music').setAttribute('aria-pressed','true');
   }catch{stopMusic();control('music').hidden=true}
 }
 function showProgress(){
   control('book').querySelector('span').textContent=done.size+'/9';
   root.querySelectorAll('[data-place]').forEach((b,i)=>{
     b.setAttribute('aria-pressed',i===place&&page!=='book'?'true':'false');
     b.querySelector('b').textContent=done.has(i)?'✓':serial(i);
   });
 }
 function setTour(value){
   clearTimeout(timer);tour=value;
   control('tour').setAttribute('aria-pressed',String(tour));
   control('tour').innerHTML=icon('spin')+(tour?'Остановить':'Экскурсия');
   sel('.vMap').classList.toggle('vFlying',tour);
 }
 function explore(n,auto=false){
   if(!auto)setTour(false);
   place=(n+9)%9;page='explore';panel.scrollTop=0;
   const [x,y,,name,job,img,desc]=route[place];
   sel('.vTerrain').style.transformOrigin=(x/8.4)+'% '+(y/6.8)+'%';
   sel('.vPos').textContent=serial(place)+' / 09';
   panel.innerHTML=`<img class="vScene" alt="" src="art/${img}.webp"><div class="vPadded">
    <div class="vOver">${place===today?'Профессия дня · ':''}${job}</div>
    <h3>${name}</h3><p>${desc}</p>
    <button class="vAction" data-act="quiz">${icon(done.has(place)?'check':'spark')}${done.has(place)?'Пройти ещё раз':'Ответить на вопрос · +10'}</button>
    </div>`;
   showProgress();speak();
   if(auto){
    clearTimeout(timer);
    timer=setTimeout(()=>{
     if(place===8){setTour(false);panel.querySelector('.vOver').textContent='С Новым годом, герои!'}
     else explore(place+1,true)
    },voice?19000:12500);
   }
 }
 function switchPage(name){
  setTour(false);stopVoice();page=name;panel.scrollTop=0;
  showProgress();
 }
 function quiz(){
   switchPage('quiz');
   const entry=route[place];
   panel.innerHTML=`<div class="vPadded"><div class="vOver">${entry[3]} · ${entry[4]}</div>
   <h3>${entry[7]}</h3><div class="vOptions">${entry[8].map((s,i)=>`<button data-answer="${i}">${s}</button>`).join('')}</div>
   <p class="vFeedback" role="status"></p><button data-act="read">← К описанию</button></div>`;
 }
 function answer(btn){
   if(+btn.dataset.answer!==route[place][9]){
     btn.disabled=true;sel('.vFeedback').textContent='Попробуйте другой вариант или вернитесь к описанию.';return;
   }
   const first=!done.has(place);
   done.add(place);
   try{localStorage.setItem(key,JSON.stringify([...done]))}catch{canStore=false}
   showProgress();
   panel.querySelectorAll('[data-answer]').forEach(b=>b.disabled=true);
   btn.classList.add('vRight');
   sel('.vFeedback').textContent=(first?'Верно! +10 очков.':'Верно! Баллы за эту точку уже получены.')+(done.size===9?' Вы прошли весь маршрут!':'');
   control('read').remove();
   sel('.vFeedback').insertAdjacentHTML('afterend',`<button class="vAction" data-act="${done.size===9?'book':'more'}">${done.size===9?'Мои достижения':'К следующему заданию'} →</button>`);
 }
 function book(){
   switchPage('book');
   const title=done.size===9?'Герой Севера':done.size>=6?'Полярник':done.size>=3?'Следопыт':'Новичок';
   panel.innerHTML=`<div class="vPadded"><div class="vOver">Профсоюзная книжка героя</div>
   <h3>${title} · ${done.size*10} из 90</h3>
   <div class="vOptions vList">${route.map((e,i)=>`<button data-jump="${i}"><b>${done.has(i)?'✓':serial(i)}</b>${e[4]}</button>`).join('')}</div>
   <p class="vFeedback">${canStore?'Прогресс хранится в этом браузере.':'Хранилище недоступно. Прогресс доступен до закрытия окна.'}</p></div>`;
 }
 function lesson(){
   switchPage('lesson');stopMusic();
   panel.innerHTML=`<div class="vPadded"><div class="vOver">Экран на площади</div><h3>Видеоурок</h3>
   <video controls playsinline preload="metadata" poster="art/newyear4.webp"></video>
   <p class="vFeedback">Откройте запись урока со своего устройства. Видео останется в этом окне. Прямой эфир и общий чат пока не подключены.</p>
   <input type="file" accept="video/*" hidden><button class="vAction" data-act="file">${icon('folder')}Открыть запись</button>
   <button data-act="read">← На карту</button></div>`;
   const video=sel('video'),file=sel('input');
   video.onerror=()=>sel('.vFeedback')&&(sel('.vFeedback').textContent='Браузер не смог воспроизвести запись. Попробуйте MP4 или WebM.');
   if(clip)video.src=clip;
   file.onchange=()=>{
     if(!file.files[0])return;
     if(clip)URL.revokeObjectURL(clip);clip=URL.createObjectURL(file.files[0]);
     video.removeAttribute('poster');video.src=clip;
     sel('.vFeedback').textContent=file.files[0].name;video.play().catch(()=>{});
   };
 }
 root.addEventListener('click',e=>{
   const target=e.target.closest('[data-stop]');if(target)return explore(+target.dataset.stop);
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.dataset.place!=null)return explore(+b.dataset.place);
   if(b.dataset.jump!=null)return explore(+b.dataset.jump);
   if(b.dataset.answer!=null)return answer(b);
   switch(b.dataset.act){
    case 'tour':setTour(!tour);if(tour)explore(0,true);return;
    case 'next':return explore(place+1);
    case 'prev':return explore(place-1);
    case 'day':return explore(today);
    case 'read':return explore(place);
    case 'more':return explore(Array.from({length:9},(_,i)=>(place+1+i)%9).find(i=>!done.has(i))??0);
    case 'book':return page==='book'?explore(place):book();
    case 'lesson':return lesson();
    case 'file':return sel('input').click();
    case 'quiz':return quiz();
    case 'music':return music();
    case 'voice':voice=!voice;b.setAttribute('aria-pressed',String(voice));if(page!=='explore'||tour)explore(place,tour);else speak();return;
   }
 },{signal});
 signal.addEventListener('abort',()=>{
  clearTimeout(timer);stopVoice();stopMusic();
  if(clip)URL.revokeObjectURL(clip);
  modal.classList.remove('villageOpen');
 },{once:true});
 explore(0);
}
