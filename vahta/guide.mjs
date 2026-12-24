import {stories,byPose,companies} from './catalog.mjs?v=studio7';
import {places,poses,title,describe,coats,hats,heads,companyLimit,noteLimit} from './data.mjs?v=studio10';
import {mountMascot} from './mascot.mjs?v=studio11';
import {icon} from './icons.mjs?v=studio10';

// Only these locally defined commands can change the editor, always after a click.
// Questions, ratings and replies live in the current page and never enter a project file.
const log=[];
const links={
 notebook:['Блокнот','file'],month:['Мой календарь','calendar'],planner:['Мои задачи','calendar'],jobs:['Работа','case'],plots:['Сюжеты','movie'],merch:['Мерч-Студия','shirt'],
 library:['Моя библиотека','folder'],map:['Страна героев','center'],village:['Посёлок героев','spark'],
 companies:['Организации','building'],registration:['Профиль','user'],tokens:['Жетоны','disks'],
 song:['Песня на свои стихи','movie'],resume:['Мои резюме','file'],
 samples:['Привет с вахты','movie'],sound:['Образец со звуком','picture'],newyear:['Новогодний ролик','movie'],overview:['К столбцам','grid'],versions:['Сравнить версии','compare'],share:['Передать','forward'],phone:['Позвонить','phone'],
 stand:['Подставка','disks'],bear:['Фигурка Мишутки','cube'],stories:['Выбрать модель','grid'],
 faces:['Выбрать лицо','user'],places:['Сменить фон','picture'],photo:['Загрузить фото','camera'],
 settings:['Настройки','gear'],export:['Экспорт','download'],shelf:['Мои герои','users'],
 card:['Открытка с героем','picture'],holiday:['Открытка со звуком','spark'],spin:['Смотреть в 3D','spin'],
 crew:['Собрать бригаду','users'],project:['Скачать проект','folder'],describe:['Применить к герою','check'],
 story:['Выбрать модель','grid'],place:['Выбрать фон','picture']
};
const command=(action,value,label)=>({action,value,label:label||links[action][0]});
const suggest=(question,label,glyph)=>({question,label,glyph});
const shortcuts=[
 suggest('Как оформить подставку?','Надпись на подставке','disks'),
 suggest('Как добавить своё фото?','Герой по фото','camera'),
 suggest('Как сделать открытку со звуком?','Открытка со звуком','picture'),
 suggest('Как подготовить фигурку к печати?','Файл для 3D-печати','cube'),
 suggest('Подбери модель','Выбрать модель','grid'),
 suggest('Собери героя по описанию','Собрать по описанию','tune'),
 suggest('Как добавить видео в резюме?','Видеорезюме','file'),
 suggest('Где посёлок героев?','Посёлок героев','spark')
];
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const aka={north:/(^| )стройк|стройплощад/,forest:/зимн.*лес|лесу|лес$/,camp:/посел/,taiga:/тайг/,pipes:/газопровод/,diner:/столов/,port:/(^| )порт(у|а)?($| )/,rig:/буров/,pass:/перевал|горы|горах/};
const sceneChoice=s=>command('story',s.id,s.label);
const nextScenes={engineer:['story21','story7'],foreman:['story6','story11'],operator:['story8','story22'],survey:['story19'],driver:['story12','story13'],mechanic:['story9','story17'],rigger:['story10','story23']};
const example='«Александр» с планшетом, Газстройпром, в зимнем лесу';
const explain=(t,text,...buttons)=>({topic:t,text,buttons:buttons.map(b=>typeof b==='string'?command(b):b)});
function answer(raw,h,last){
 const s=normalize(raw).replace(/^мишутка (?=.{4})/,'');
 if(/сравн.*верси|верси.*сравн|стар(ая|ую|ой).*верси|предыдущ.*верси|прежн.*верси/.test(s))
  return explain('versions','Откройте «Сравнить версии» рядом с шестерёнкой. Выберите два варианта и сравните главную, меню, столбцы или календарь. Можно переключиться на вид с телефона.','versions');
 if(/поделит|передать|отправить.*(героя|сборку|ссылку)|ссылк.*сборк/.test(s))
  return explain('share','Нажмите «Передать» слева от картинки. Ссылка повторяет выбор из готовых образцов. Для своих фотографий и надписей скачайте и передайте файл проекта .vahta.','share','project');
 const at=(rx,topic)=>rx.test(s)||!!(topic&&last?.topic===topic&&/^(а |и |тогда )?(дальше|еще|как|зачем|где|покажи|как это|как сделать|почему|подробнее|что дальше|а потом)$/.test(s));
 const stand=last?.topic==='stand';
 const brief=raw.replace(/^мишутка[!, .]+(?=.{4})/i,'')
  .replace(/каск[а-яё]*\s+(?:на |в )?(бел|ж[её]лт|оранжев|син|красн)[а-яё]*/iu,'$1ая каска');
 const prompt=describe(brief);
 const site=Object.keys(aka).find(id=>aka[id].test(s));
 const story=stories.find(x=>s.includes(normalize(x.label)))||stories.find(x=>x.pattern.test(s));
 if(/блокнот|заметк|записать мысл|записать иде/.test(s))
  return explain('notebook','Выберите дату в календаре слева и нажмите «Записать». Текст сохранится в этом браузере. Заметку за этот день можно найти и в разделе «Мои задачи».','notebook','month');
 if(/календар|когда.*день рожден|именинник|какие праздник|посмотреть.*праздник/.test(s))
  return explain('month','Нажмите на три полоски слева. В панели появятся два месяца. Стрелка под вторым месяцем сворачивает его. Отметьте «Мой календарь», чтобы увидеть праздники, дни рождения и задачи вместо картинки. Нажмите на дату, чтобы добавить событие.','month','planner','notebook');
 if(/сегодня|планировщик|задач|сколько.*домой|дата отъезда|напомин|записать.*день рожден/.test(s))
  return explain('planner','Слева под четырьмя квадратами нажмите три полоски и откройте «Мои задачи». Выберите дату отъезда, чтобы увидеть обратный отсчёт. Можно добавить задачу, заметку или день рождения и подготовить открытку. Записи хранятся в этом браузере.','planner');
 if(/ваканс|отклик|ищу работу|искать работу|трудоустро/.test(s))
  return explain('jobs','В разделе «Работа» можно найти предложения на hh.ru, сохранить ссылку, условия вахты и статус отклика. Резюме и задачи открываются оттуда же.','jobs','resume');
 if(/позвон|телефон.*номер|набрать номер/.test(s))
  return explain('phone','Выберите «Позвонить» под тремя полосками. Введите номер и подтвердите переход в приложение для звонков. Сайт не сохраняет номер.','phone');
 if(/мерч|стар[ауо].*верси|прежн.*вариант/.test(s))
  return explain('merch','В меню с четырьмя квадратами выберите «Мерч». Там есть прежний конструктор и мастерская сувениров.','merch');
 if(/код (сборки|героя)|собрать по коду|как вводить код|enter/.test(s))
  return explain('intro','Код рядом с ENTER запоминает сочетание готовых вариантов. Введите, например, ЛП-B5C4D15E8 и нажмите ENTER. После сборки у кнопки появится синяя рамка. Для своих файлов скачайте полный проект.','overview','project');
 if(/за рулем|сюжет|трактор|фонар.*кабин|костер|костра/.test(s)&&!/сделай|собери/.test(s))
  return explain('plots','Сюжет добавляет детали к иллюстрации, например кабину трактора или костёр. Выберите его в разделе E и нажмите «Собрать». Поза, лицо и фон сохранятся. Для 3D и печати используется только фигурка.','plots','stories');
 if(/библиотек|мои фильм|мои книг|моя музык/.test(s))
  return explain('library','Нажмите на четыре квадрата и выберите «Библиотека». Здесь можно добавить книги, музыку и фильмы. Доступ к коллекции привязан к этому браузеру.','library');
 if(/поселок героев|поселка героев|экскурси|прогулк|книжк.*героя|професси.*дня|поселк.*геро/.test(s)||/поселок/.test(s)&&!/фон|в посел|на фон/.test(s))
  return explain('village','В «Посёлке героев» можно заглянуть на буровую и в столовую или отправиться на экскурсию. Выберите место на карте посёлка.','village');
 if(/карта|карте|карту|стран[аеу] героев|точки вахт|места вахт/.test(s))
  return explain('map','Откройте «Страну героев» и выберите точку на карте. Цвет подскажет, к какой организации относится объект.','map','companies');
 if(/регистрац|зарегистр|войти|профил|аккаунт|пароль|личный кабинет/.test(s))
  return explain('registration','Нажмите на кнопку справа в шапке. Данные профиля хранятся в этом браузере. На другом устройстве их нужно указать заново.','registration');
 if(/жетон/.test(s))
  return explain('tokens','В меню приложений выберите «Жетоны». Для объёмного персонажа вернитесь в раздел «Фигурки».','tokens');
 if(/организац|компани/.test(s)&&!/надпис|собери|добавь|на диск|печат|сделай|подстав|создай/.test(s))
  return explain('companies','Выберите карточку в столбце A. На подставке появится название организации. Если вы уже задали имя, оно сохранится, а организация обновится на среднем кольце.','companies','map');
 if(/алис[аеуы]|поговор|голосом|микрофон|ты говор|ты слыш|озвуч|тебя слыш|разговар|как говор/.test(s)&&!/открытк|музык|резюме|запис/.test(s))
  return explain('voice','Нажмите на микрофон рядом с полем ввода и задайте вопрос. Я отвечу вслух, если браузер поддерживает озвучку. Кнопка с динамиком вверху включает и выключает голос. Если микрофон недоступен, напишите мне.');
 if(/сохран.*(надпис|диск|текст|гравир)|(надпис|диск|гравир).*(сохран|таблиц)|таблиц|регистр|строчны|прописны|заглавны|мои надписи|csv/.test(s))
  return explain('stand','В разделе «Подставка» нажмите «Сохранить надписи». Буквы останутся такими, как вы их ввели. «Мои надписи» откроет таблицу в этом браузере. Там можно найти нужный набор, применить его к другой фигурке или скачать таблицу CSV.','stand');
 if(/ступен|штыр|ос[ьи] подстав|кольц|глух[ао]|прикле|скле.*(диск|подстав)|(диск|подстав|фигурк).*(клеит|клей|крепит)|высот.*диск|диаметр.*(диск|подстав)|подстав.*(размер|диаметр|высот)|гнезд.*диск/.test(s))
  return explain('stand','Нижнее кольцо — '+(h.standBottom===5?'5':'7')+' мм, два верхних — по 7 мм. Для нижнего можно выбрать 5 или 7 мм. Диаметры снизу вверх — 104, 96 и 88 мм. Ширина ступеньки 4 мм с каждой стороны. Штырь Ø50 мм составляет одно целое с нижним кольцом. Наденьте среднее кольцо, сверху установите кольцо с именем глухим гнездом вниз. Приклейте круглое основание фигурки Ø80 × 5 мм к плоскому верху. Ось и стыки колец оставьте свободными.','stand');
 if(/резюме|резуме|портфолио|анкет[уыа]|ищу работу/.test(s))
  return explain('resume','Нажмите на четыре квадрата и выберите «Резюме». Добавьте опыт и навыки. В блоке видео можно выбрать файл или записать обращение с камеры. Проверьте резюме перед скачиванием.','resume');
 if(/открытк|запис.*(голос|поздрав)|прикрепить аудио/.test(s)&&!/пожелан|напиши|придумай|обним|фото|портрет|фон/.test(s))
  return explain('holiday','Нажмите на четыре квадрата и выберите «Открытки». Выберите фон, добавьте слова и портрет. В блоке «Звук открытки» можно записать свой голос или загрузить аудио. Нажмите «Скачать со звуком» и передайте получателю HTML-файл.','holiday','sound');
 if(/стих|песн|петь|караоке|пою|музык|мелоди/.test(s))
  return explain('song','В разделе «Песни» можно вписать слова или загрузить текстовый файл. Нажмите «Сочинить мелодию по стихам» или загрузите свою аудиодорожку. Текст и музыку можно скачать вместе.','song');
 if(/зву[кч]|сообщение голосом|запись голос|аудио|мах[ан]|помаш|помах|мини ролик|привет с вахты|новогод.*ролик|ролик.*нов.*год/.test(s))
  return explain('video','В разделах «Ролики» и «Фильмы» есть образцы роликов с готовым звуком. Для поздравления своим голосом откройте «Открытки».','holiday','samples','newyear');
 if(/сво[юя].*(поз|модел)|в полный рост|вырезать фигуру|силуэт/.test(s))
  return explain('story','Нажмите значок загрузки рядом с «Модель». Загрузите снимок в полный рост и уберите фон или обведите фигуру. Такая модель видна на иллюстрации и в PNG. Для 3D используется выбранная модель из каталога.','stories');
 if(/сво[ийеюя].*фон|фон.*(сним|фото|загруз|сво)|фото.*фон/.test(s))
  return explain('places','В окне «Фон» нажмите «Загрузить свой фон», выберите фото и подтвердите выбор. На открытке можно использовать тот же фон или другой снимок.','places','holiday');
 if(/каталог|меню|пере[кл].*картин|смен.*картин|листать|прокрутк|слайд шоу/.test(s))
  return explain('intro','В каталоге пять разделов. Выберите организацию, фон, лицо, модель и сюжет, затем нажмите «Собрать». Четыре квадрата открывают приложения, три полоски показывают календарь. Сохранение и экспорт находятся под шестерёнкой.','overview');
 if(story&&s===normalize(story.label))return explain('story','При выборе сюжета «'+story.label+'» фон останется прежним. Изменить его можно в разделе «Фон».',sceneChoice(story),'stories');
 if(/^(привет( мишутка)?|приветствую|добр(ый|ое) (вечер|утро|день)|здравствуй(те)?|что (ты )?умеешь|помоги|помощь|кто ты|начать)$/.test(s)||/возможност|чем (ты )?можешь помочь|как пользоваться/.test(s))
  return explain('intro','Я Мишутка, помощник «Вахтовика». Задайте вопрос голосом, напишите мне или выберите задачу.',...shortcuts);
 if(/^(спасибо|благодарю|супер|класс|отлично|ок|хорошо|понятно)( тебе| большое| за помощь)?$/.test(s))
  return explain('intro','Рад помочь! Если захотите вернуться к герою на другом устройстве, сохраните проект .vahta.','project');
 if(/где хран|конфиденц|переда[ею]|приватн|данные|на сервер|удалить фото|убрать фото/.test(s))
  return explain('photo','Портрет обрабатывается в браузере. Чтобы убрать его со сцены, выберите лицо из каталога. У сохранённых героев останутся свои копии. Файл .vahta может содержать фрагменты портретов, делитесь им только с согласия участников.','faces','shelf');
 if(/(что|кто|какой|какая).*(выбран|сейчас|текущ|мо[ей] геро|на сцене)|моя фигурка|мой герой/.test(s)&&!/подстав|диск|надпис|дне|дно|снизу/.test(s))
  return explain('current','Ваш герой — '+(h.name||'Вахтовик')+', '+title(h).toLowerCase()+'. Модель «'+(h.cutout?'Своя модель':poses[h.pose])+'», фон «'+(h.background?'Свой фон':places[h.place])+'». Высота фигурки без поворотной подставки '+h.height+' мм.','spin','settings');
 if(/(что|какие|какая).*(написан|надпис).*(сейчас|диск|подстав|дне|снизу)|текущие надписи/.test(s)){
  const fields=[h.standName||h.name||'Вахтовик',h.companyText||companies[h.company]?.[0]||h.customCompany||'Вахта',h.standSite||'Без надписи'];
  return explain('stand','Сверху вниз — '+fields.map(v=>'«'+v+'»').join(', ')+'. '+(h.standNote?'На дне — «'+h.standNote+'»':'Дно без надписи.'),'stand');
 }
 if(stand&&/^(а |и )?(сколько|какой лимит|сколько можно)( |$)/.test(s)&&!/дне|дно|снизу|детал|файл|стл|stl/.test(s))
  return explain('stand','На каждом из трёх дисков помещается до '+companyLimit+' знаков, на дне нижнего кольца — до '+noteLimit+'. Пробелы входят в лимит. Длинная надпись автоматически уменьшается.','stand');
 if(at(/днищ|снизу|на дне|на дно|девиз|благодарност|профессионализм|гравиров|изнанк|обороте|держим слово/))
  return explain('stand','В поле «Гравировка на дне» выберите «Девиз» или «Благодарность» либо введите свой текст до '+noteLimit+' знаков. Проверьте его на вкладке «Дно». Гравировка войдёт в STL основания.','stand',suggest('Как скачать все детали?','Скачать детали','download'));
 if(at(/подстав|пьедестал|диск|букв|символ|знак|надпис|не влез|обреза|по кругу|фамил|фио|отчеств|месторожден|нгкм|написать год/,'stand')||stand&&/сколько|вмещ|влез|имя|а год|а где|лимит|не видно|дли[нт]/.test(s)){
  if(/печат|файл|скача|архив|сохранить|экспорт|сборк/.test(s))return printKit();
  if(/не влез|обреза|не видно|не помест|длин|поворот|поверн|крут/.test(s))
   return explain('stand','На экране видна только часть окружности. Нажмите на слово на тёмной полосе под моделью, чтобы повернуть к нему диск. Для длинного текста размер букв подбирается автоматически.','stand','settings');
  return explain('stand','Сверху разместите ФИО, посередине — организацию и год, внизу — объект или месторождение. На каждом диске до '+companyLimit+' знаков с пробелами. Кнопка «Сохранить надписи» запомнит весь набор с учётом регистра букв.','stand',suggest('Что написать на дне?','Надпись снизу','tune'),suggest('Как скачать все детали?','Печать','download'));
 }
 if(/новогод|нов(ый|ым|ому|ого) год|празднич|елк[ауи]|дед мороз|рождеств/.test(s)&&!/придум|напиши|сочин|состав|пожелан|текст для|поздравление для/.test(s))
  return explain('holiday','Выберите одну из четырёх зимних иллюстраций или свой фон. Добавьте пожелание, портрет и звук. Скачайте открытку со звуком или отдельно картинку PNG.','holiday','card',suggest('Придумай пожелание к Новому году','Идея пожелания','spark'));
 if(/видео|ролик|mp4|мп4|анимаци/.test(s))
  return explain('video','В разделах «Ролики» и «Фильмы» можно посмотреть два образца со звуком. В «Экспорте» доступен отдельный MP4 с вращением фигурки и своей надписью без звука.','samples','newyear','export');
 if(/придум.*(текст|подар|пожел|поздр|год|фраз)|напиши|пожелан|поздрав[ьи]|сочин|составь|вариант текста/.test(s)||['wish','holiday'].includes(last?.topic)&&/еще|вариант|друг|короче/.test(s)){
  const wishes=/нов[ыо]|праздн/.test(s)||last?.topic==='holiday'||last?.holiday?['С Новым годом! Тепла вдали от дома!','Пусть новый год начнётся с добрых встреч!','Лёгких смен и тёплых встреч в новом году!']:['Пусть каждая вахта кончается встречей дома!','Спасибо за надёжное плечо на смене!','Тёплых встреч после каждой вахты!'];
  const n=last?.topic==='wish'?((last.index??0)+1)%wishes.length:0;
  return {...explain('wish',wishes[n],command('card',wishes[n]),command('holiday',wishes[n]),suggest('Ещё вариант','Другой вариант','reset')),index:n,holiday:wishes[0].includes('Новым')};
 }
 if(at(/открытк|поздрав|подар[оа]|сувенир/,'holiday'))return explain('holiday','Выберите героя и фон, добавьте пожелание. Для голосового поздравления откройте «Открытку со звуком» и нажмите «Записать голос».','card','holiday','places');
 if(/сохранить фото|скачать фото|сохранить картинку/.test(s))return explain('export','Чтобы получить изображение готового героя, откройте «Экспорт» и скачайте сцену или героя без фона в PNG.','export');
 if(at(/фото|фотк|портрет|селфи|снимок|похож|анфас/,'photo')||last?.topic==='photo'&&/формат|не.*работ|не наш|размер/.test(s))
  return explain('photo','Возьмите чёткий снимок одного человека анфас, без тёмных очков, в JPG, PNG или WebP до 25 МБ. После загрузки совместите лицо с шаблоном. В 3D черты стилизованы.','photo','faces');
 if(/бригад(?!ир)|команд(?!ы$)|коллег.*(рядом|сцен|кадр)|вместе с коллег|несколько геро|двух геро|добавить людей/.test(s))return explain('crew','Сохраните коллег в «Моих героях». В «Бригаде» выберите до двух коллег к основному герою. Сохраните общую сцену в PNG. У 3D-модели останется один главный герой.','crew','shelf');
 if(/открыть проект|восстанов|перенес|другом (телефоне|устройстве|компьютере)|импорт|загрузить проект|мои герои/.test(s))
  return explain('save','На исходном устройстве скачайте проект .vahta. На другом откройте «Мои герои» → «Открыть файл» и выберите этот проект. Сохраните героя в новом браузере.','shelf','project');
 if(/четыре файл|4 stl|сколько (файл|детал|стл|stl)|комплект|все детал|собрать диски|архив|набор детал|все файл/.test(s)||stand&&!/геро|сюжет|проект|фото/.test(s)&&/скач|сохран|печат|файл|собрат|экспорт/.test(s))return printKit();
 if(/разъем|голов|корпус|ше[яиею]|штифт|гнезд|разделить|раздельн/.test(s))
  return explain('print','Откройте настройки и включите «Показать разъём на шее». В «Экспорте» выберите «Голова и корпус», чтобы скачать два STL одним архивом. До склейки проверьте посадку деталей.','settings','export');
 if(/3mf|цветн.*(модел|файл|3д|3d|печат|фигур)|stl.*цвет|цвет.*stl/.test(s))
  return explain('print','Для цветной фигурки выберите в «Экспорте» формат 3MF. Он хранит цвета и текстуру лица для совместимых программ. В STL записана только форма.','export','spin');
 if(/медве|мишутк|талисман/.test(s)&&!story&&!/создай|собери|сделай|без мишутк/.test(s))
  return explain('bear','Меня можно скачать отдельной фигуркой в STL или 3MF. Для общей модели выберите «В обнимку с Мишуткой». В остальных сюжетах меня можно добавить к иллюстрации.','bear',sceneChoice(byPose.hug),'card');
 if(/высот|габарит|размер|миллиметр|\d\s*мм/.test(s))
  return explain('size','Сейчас высота героя '+h.height+' мм. Настройте её в пределах 80–180 мм с шагом 5 мм. Высота сборки и диаметр основания появятся в «Подставке» после расчёта.','settings','stand');
 if(at(/stl|стл|печат|принтер|слайсер/,'print'))
  return explain('print','Для одной детали выберите «Цельная фигурка» в «Экспорте». Для фигурки с тремя дисками скачайте ZIP из «Подставки». Откройте STL в слайсере в миллиметрах, проверьте опоры и сделайте пробную печать.','export','stand',suggest('Как скачать голову отдельно?','Голова отдельно','cube'));
 if(/вращ|поверн|крут|^осмотр|ракурс|покажи.*модел|3d|3д/.test(s))
  return explain('spin','В режиме 3D тяните фигурку мышью или пальцем. Для масштаба используйте Ctrl с колесом мыши или жест двумя пальцами. В «Экспорте» есть архив с четырьмя ракурсами.','spin','export');
 if(/png|пнг|без фона|прозрачн|скачать (фото|картин)|сцен.*картин/.test(s))
  return explain('export','Чтобы получить целую иллюстрацию, выберите «Сцена · PNG». Для прозрачного фона выберите «Герой без фона · PNG».','export');
 if(at(/сохра|проект|vahta|библиотек/,'save'))return explain('save','Кнопка «Сохранить» добавит героя в «Мои герои» в этом браузере. Для резервной копии скачайте файл .vahta. Он может содержать фрагменты фотографий.','project','shelf');
 if(/экспорт|скача|выгруз|формат|получить файл/.test(s))
  return explain('export','Для печати выберите STL или 3MF, для изображения — PNG, а для продолжения работы на другом устройстве — проект .vahta.','export','stand','project');
 if(/лица|лицо|лиц[оуе]|портреты|физионом|бород|волос|усы/.test(s)&&(!Object.keys(prompt).length||!/(сделай|создай|собери|добавь)/.test(s)))
  return explain('photo','Нажмите заголовок «ЛИЦО» над столбцом C. Сверху пять готовых вариантов. Ниже пять рядов пустых рамок. Нажмите на рамку, чтобы сохранить в ней портрет для других героев в этом браузере.','faces','photo');
 if(/\b(gpt|ai)\b|(^| )ии( |$)|нейросет|искусственн|кто отвеч|как работаешь|чат бот/.test(s))
  return explain('ai','Я отвечаю по справке «Вахтовика» и предлагаю действия с героем. В режиме «ИИ» модель браузера может придумать поздравление или подробнее объяснить задачу. Короткие вопросы и команды обрабатывает сам конструктор. Распознавание речи может использовать онлайн-службу браузера.');
 if((/по описан|как (собра|созда|сдела).*геро|с чего нач|хочу (создать|собрать) героя/.test(s)&&!story&&!prompt.job)||!s)
  return explain('description','Опишите профессию, одежду и место. Имя поставьте в кавычки. Например, '+example+'. Я покажу, что нашёл, и предложу применить изменения.',suggest(example,'Попробовать пример','spark'),'settings');
 if(/буровик|бурильщи/.test(s)&&/сюжет|подб[ое]|созда|соб[еир]/.test(s))
  return explain('story','Для буровика подойдёт «Контроль давления» или «Замер показаний». Сначала выберите сюжет, затем поменяйте фон на «Буровая».',sceneChoice(byPose.story22),sceneChoice(byPose.story8),command('place','rig',places.rig));
 if(/подбери|подобрать|посовет|порекомендуй|подходит|предложи|для (инженер|водител|мастер|механик|монтажник)/.test(s)&&!story){
  const job=prompt.job||h.job;
  const list=nextScenes[job]||['hug','story14'];
  return explain('story','Для профессии «'+title({...h,job})+'» предлагаю начать с этих сюжетов.',...list.map(id=>sceneChoice(byPose[id])),'stories');
 }
 if((/фон|место|локаци/.test(s)||site)&&!story&&!prompt.job&&!prompt.name){
  return explain('places','Сейчас выбран фон «'+(h.background?'Свой фон':places[h.place])+'». Его можно поменять отдельно от героя.',...(site?[command('place',site,places[site])]:[command('place','forest',places.forest),command('place','rig',places.rig)]),'places');
 }
 if(Object.keys(prompt).length&&(prompt.name||prompt.job||prompt.company||prompt.pose||prompt.mascot!=null||prompt.hat!=null||prompt.tint!=null||/создай|сделай|собери|добавь|выбери|поменяй|хочу/.test(s))&&!/как (менять|изменить)|где поменять/.test(s)){
  const changes=[prompt.name,prompt.company&&companies[prompt.company][0],prompt.job&&title({...h,...prompt}),prompt.pose&&'«'+poses[prompt.pose]+'»',prompt.place&&places[prompt.place],prompt.tint!=null&&'цвет формы — '+coats[prompt.tint][0].toLowerCase(),prompt.hat!=null&&'цвет каски — '+hats[prompt.hat][0].toLowerCase(),prompt.mascot&&'Мишутка рядом',prompt.mascot===false&&prompt.pose!=='hug'&&'без талисмана',prompt.face!=null&&('лицо «'+heads[prompt.face]+'»'+(h.photo?' вместо фото':''))].filter(Boolean);
  if(changes.length)return explain('description','Нашёл подходящие настройки. '+changes.join(' · ')+'. Применить их к герою?',command('describe',brief),'settings');
 }
 if(/^(сделай|создай|собери|подбери|придумай).*(героя|фигурку|человека)$/.test(s))
  return explain('description','Опишите внешность, профессию или обстановку. Я предложу подходящие настройки. Например, '+example+'.',suggest(example,'Попробовать пример','spark'),'stories');
 if(/сюжет|силуэт|поз[ауы]|модел|сцен|варианты|обним/.test(s)||story)
  return explain('story','В каталоге '+Object.keys(poses).length+' модели. Можно искать по названию или профессии. Базовые модели и инструменты доступны в настройках.',...(story?[sceneChoice(story)]:[]),'stories','settings');
 if(/организац|компани|форм[ауые]|професси|цвет|одежд|каск|экипиров|настрой|имя/.test(s))
  return explain('settings','Выберите организацию в разделе A. Профессию, цвет формы, каску и инструмент можно менять в настройках. Для длинного ФИО есть отдельное поле на верхнем диске.','settings','stand');
 if(last?.buttons&&/^(да|давай|сделай|применить|покажи|открой|хочу|и как)$/.test(s))
  return explain(last.topic,'Выберите действие, чтобы продолжить.',...last.buttons);
 return explain('unknown','Я помогаю с конструктором «Вахтовик». Что вам ближе — сделать героя по описанию, подписать подставку или выбрать файл для печати?',shortcuts[5],shortcuts[0],shortcuts[3]);
}
function printKit(){
 return explain('stand','В «Подставке» проверьте надписи на трёх дисках и на дне. В архиве четыре STL и инструкция. Нижнее кольцо печатается вместе со штырём. Наденьте среднее кольцо и верхнее с именем. Приклейте основание фигурки только к верхнему кольцу.','stand');
}

// Prefer native Russian. On devices with an English-only model, the optional
// browser translators run both legs locally. Checking availability never starts a download.
const language=lang=>({expectedInputs:[{type:'text',languages:[lang]}],expectedOutputs:[{type:'text',languages:[lang]}]});
const translations=[{sourceLanguage:'ru',targetLanguage:'en'},{sourceLanguage:'en',targetLanguage:'ru'}];
async function capabilities(){
 const {LanguageModel:LM,Translator:T}=globalThis;
 if(!LM?.availability||!LM.create)return null;
 const state=async(api,opt)=>{try{return await api.availability(opt)}catch{return 'unavailable'}};
 const ok=s=>['available','downloadable','downloading'].includes(s);
 const ru=await state(LM,language('ru'));
 if(ok(ru))return {lang:'ru',ready:ru==='available'};
 if(!T?.availability||!T.create)return null;
 const all=await Promise.all([state(LM,language('en')),...translations.map(t=>state(T,t))]);
 return all.every(ok)?{lang:'en',ready:all.every(s=>s==='available')}:null;
}
async function startModel(info,signal,progress){
 const {LanguageModel:LM,Translator:T}=globalThis;
 const monitor=key=>m=>m.addEventListener('downloadprogress',e=>{if(!signal.aborted)progress(key,Math.floor(100*e.loaded))});
 const jobs=[LM.create({...language(info.lang),signal,monitor:monitor(0)})];
 if(info.lang==='en')jobs.push(...translations.map((t,i)=>T.create({...t,signal,monitor:monitor(i+1)})));
 const [session,toEnglish,toRussian]=await Promise.all(jobs.map(async p=>{
  const resource=await p;
  const release=()=>{try{resource.destroy()}catch{}};
  if(signal.aborted)release();else signal.addEventListener('abort',release,{once:true});
  return resource;
 }));
 return async(question,reference,signal)=>{
  const ask=async text=>session.prompt(text,{signal});
  const base=(reference.topic==='unknown'?'Помощник конструктора сувенирных 3D-фигурок «Вахтовик».':reference.text)+'\nВопрос: '+question;
  let result;
  if(toEnglish){
   const text=await toEnglish.translate(base,{signal});
   const en=reference.topic==='wish'?await ask('Write only one very short greeting of at most 5 words, with no quotation marks or explanation. Use this example and question for context.\n'+text):await ask('You are a polar bear guide for a figurine editor. Use the reference below to answer the last question in plain English in up to 3 sentences. Stay on figurines, shift work and gifts. Never claim to change files or settings. Do not invent features or URLs.\n'+text);
   result=await toRussian.translate(en,{signal});
  }else{
   result=reference.topic==='wish'?await ask('Ответь только коротким пожеланием до 45 знаков, без кавычек, списков и пояснений. Пример и тема ниже.\n'+base):await ask('Ты Мишутка, помощник конструктора «Вахтовик». Ответь по-русски в трёх коротких предложениях без разметки. Используй справку ниже. Отвечай только о фигурках, вахте и подарках, не выдумывай функции и адреса. Ты не меняешь настройки и не создаёшь файлы.\n'+base);
  }
  if(!/[а-яё]/i.test(result))throw Error();
  return result.trim().slice(0,1200);
 };
}
const soundIcon=path=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
const speaker=soundIcon('M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14');
const silent=soundIcon('M3 9h4l5-4v14l-5-4H3ZM16 10l5 5M16 15l5-5');
const microphone=soundIcon('M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3');
const stopIcon=soundIcon('M6 6h12v12H6z');
const thumb='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 9h4v11H3zM7 10l5-8q3 0 2 4l-.5 3H20q2 0 1.5 2l-2 8q-.3 1-2 1H7"/></svg>';
const send='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 4 18 8-18 8 3-8-3-8ZM6 12h14"/></svg>';
const el=(tag,css,text)=>{
 const node=document.createElement(tag);node.className=css;
 if(text!=null)node.textContent=text;
 return node;
};
export function openGuide({dialog,close,getHero,run}){
 const signal=dialog('Мишутка',`
   <section id="north" aria-label="Помощник конструктора">
    <div class="ngBar">
     <button type="button" class="ngAloud" title="Включить голос" aria-label="Озвучивать ответы" aria-pressed="false">${silent}</button>
     <button type="button" class="ngAI" aria-pressed="false" aria-expanded="false" aria-controls="ngInfo">${icon('spark')}<span>ИИ</span></button>
     <button type="button" class="ngClear" title="Очистить чат" aria-label="Очистить чат">${icon('trash')}</button>
    </div>
    <div id="ngInfo" hidden><div class="ngStatus" role="status"></div><button type="button" class="ngOn" hidden>Включить</button><button type="button" class="ngCancel">Закрыть</button></div>
    <div class="ngLog" role="log" aria-live="polite" aria-label="Диалог с Мишуткой" tabindex="0"></div>
    <div class="ngVoiceNote" hidden>
     <span role="status" aria-live="polite"></span>
     <button class="ngBegin" type="button" hidden>Говорить</button>
     <button class="ngDismiss" type="button" aria-label="Закрыть подсказку">${icon('close')}</button>
    </div>
    <form class="ngAsk"><button type="button" class="ngMic" title="Спросить голосом" aria-label="Спросить голосом" aria-pressed="false">${microphone}</button><input type="text" maxlength="450" placeholder="Спросите Мишутку…" aria-label="Сообщение Мишутке" autocomplete="off"><button type="submit" class="ngSend" aria-label="Отправить" disabled>${send}</button></form>
   </section>`,true);
 const modal=document.getElementById('modal');
 modal.classList.add('northDialog');
 const q=s=>modal.querySelector(s),history=q('.ngLog'),form=q('.ngAsk'),input=q('.ngAsk input'),submit=q('.ngSend');
 const toggle=q('.ngAI'),info=q('#ngInfo'),status=q('.ngStatus'),on=q('.ngOn'),cancel=q('.ngCancel');
 const header=el('div','ngHero');
 const bear=el('button','ngBear');bear.type='button';bear.title='Фигурка Мишутки';bear.setAttribute('aria-label',bear.title);
 const unmount=mountMascot(bear);
 header.append(bear);
 const welcome=el('div','ngWelcome');
 welcome.append(el('strong','','Здравствуйте!'),el('span','','Задай мне вопрос — я знаю ответ!'));
 header.append(welcome);history.before(header);
 const starter=el('div','ngStarter');
 let device,model,modelSession,currentTask,busy=false,recognizer;
 const scroll=()=>{history.scrollTop=history.scrollHeight};
 const sync=()=>{
  submit.disabled=busy||!!recognizer||!input.value.trim();
  input.disabled=busy;
  input.readOnly=!!recognizer;
  mic.disabled=busy;
 };
 const open=(action,value)=>{if(!signal.aborted&&Object.hasOwn(links,action)){close();run(action,value)}};
 bear.onclick=()=>open('bear');
 const mic=q('.ngMic'),volume=q('.ngAloud'),note=q('.ngVoiceNote'),start=q('.ngBegin');
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 const tts=window.speechSynthesis,canSpeak=!!(tts?.speak&&window.SpeechSynthesisUtterance);
 let aloud=false,reading,confirmed=false,spokenChoice=false,listenTimeout,transcript='',draft='';
 function notice(message,askConsent=false){
  note.hidden=!message;note.querySelector('span').textContent=message;
  start.hidden=!askConsent;
 }
 function setAloud(value){
  aloud=value&&canSpeak;
  volume.setAttribute('aria-pressed',String(aloud));
  volume.innerHTML=aloud?speaker:silent;
  volume.title=aloud?'Выключить голос':'Включить голос';
 }
 function stopVoice(){
  if(!reading)return;
  const {button,timer}=reading;
  reading=null;clearTimeout(timer);
  bear.removeAttribute('data-speaking');
  if(button){button.innerHTML=speaker;button.title='Прочитать ответ вслух';button.setAttribute('aria-label',button.title)}
  tts.cancel();
 }
 function speak(text,button){
  if(!canSpeak||signal.aborted||recognizer)return;
  stopVoice();
  const utter=new SpeechSynthesisUtterance(text);
  utter.lang='ru-RU';
  const voices=(tts.getVoices?.()||[]).filter(v=>/^ru\b/i.test(v.lang));
  if(voices.length)utter.voice=voices.find(v=>v.localService)||voices[0];
  const task=reading={button};
  function finish(failed=false){
   if(reading!==task||signal.aborted)return;
   stopVoice();
   if(failed)notice('Озвучка не сработала. Проверьте русский голос в настройках устройства или прочитайте ответ в чате.');
  }
  utter.onstart=()=>{
   if(reading!==task)return;
   bear.dataset.speaking='true';
   clearTimeout(task.timer);task.timer=setTimeout(()=>finish(true),Math.max(30000,text.length*175));
  };
  utter.onend=()=>finish();utter.onerror=()=>finish(true);
  if(button){button.innerHTML=stopIcon;button.title='Остановить озвучку';button.setAttribute('aria-label',button.title)}
  task.timer=setTimeout(()=>finish(true),6500);
  try{tts.speak(utter)}catch{finish(true)}
 }
 volume.onclick=()=>{
  if(!canSpeak)return notice('В этом браузере нет озвучки. Все ответы доступны в чате.');
  if(recognizer)return;
  spokenChoice=true;stopVoice();setAloud(!aloud);notice('');
  if(aloud)speak(log.at(-1)?.text||'Привет! Я Мишутка. О чём хотите спросить?',log.at(-1)?.play);
 };
 function endInput(){
  if(!recognizer)return;
  const current=recognizer;recognizer=null;
  clearTimeout(listenTimeout);input.value=draft;
  mic.setAttribute('aria-pressed','false');
  mic.title='Спросить голосом';mic.setAttribute('aria-label',mic.title);mic.innerHTML=microphone;
  bear.removeAttribute('data-listening');
  try{current.abort()}catch{}
  sync();
 }
 function resetAudio(){endInput();stopVoice();notice('')}
 function begin(){
  if(recognizer||busy||signal.aborted)return;
  confirmed=true;stopVoice();panel(false);
  if(!spokenChoice)setAloud(true);
  const fail=err=>{
   endInput();
   const errors={
    'not-allowed':'Нет доступа к микрофону. Разрешите его в настройках сайта или напишите вопрос.',
    'service-not-allowed':'Распознавание речи отключено в браузере. Напишите вопрос.',
    'network':'Нет связи со службой распознавания. Повторите попытку или напишите вопрос.',
    'audio-capture':'Микрофон недоступен. Проверьте подключение или напишите вопрос.',
    'no-speech':'Не расслышал. Нажмите микрофон и повторите или напишите вопрос.'
   };
   notice(errors[err]||'Голосовой ввод сейчас недоступен. Попробуйте написать вопрос.');
  };
  try{
   const rec=recognizer=new Speech();
   draft=input.value;transcript='';
   rec.lang='ru-RU';rec.interimResults=true;rec.continuous=false;
   rec.onstart=()=>{if(recognizer===rec){notice('Слушаю…');bear.dataset.listening='true'}};
   rec.onerror=e=>{if(recognizer===rec)fail(e.error)};
   rec.onresult=e=>{
    if(recognizer!==rec)return;
    let text='';
    for(const result of Array.from(e.results))text+=result[0].transcript+' ';
    transcript=text.trim().slice(0,450);
    input.value=transcript;
   };
   rec.onend=()=>{
    if(recognizer!==rec)return;
    if(!transcript)return fail('no-speech');
    const question=transcript,keep=draft;endInput();
    ask(question).then(()=>{if(keep&&!signal.aborted&&!recognizer&&!input.value){input.value=keep;sync()}});
   };
   mic.title='Отменить голосовой ввод';mic.setAttribute('aria-label',mic.title);
   mic.setAttribute('aria-pressed','true');mic.innerHTML=stopIcon;
   sync();notice('Подключаю микрофон…');
   listenTimeout=setTimeout(()=>{if(recognizer===rec)fail('no-speech')},28000);
   rec.start();
  }catch{fail('not-allowed')}
 }
 mic.onclick=()=>{
  if(recognizer)return resetAudio();
  stopVoice();panel(false);
  if(!Speech||!window.isSecureContext)return notice('Голосовой ввод недоступен в этом браузере. Напишите вопрос или используйте диктовку клавиатуры.');
  if(confirmed)begin();
  else notice('Задайте один вопрос. Браузер может передать звук службе распознавания речи. Мишутка ответит вслух, если включена озвучка.',true);
 };
 start.onclick=begin;
 q('.ngDismiss').onclick=resetAudio;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)resetAudio()},{signal});

 function actions(box,list){
  for(const a of list){
   const b=el('button','ngAction');b.type='button';b.innerHTML=icon(a.glyph||links[a.action][1]);
   b.append(el('span','',a.label));
   b.onclick=()=>{if(!busy){if(a.question)ask(a.question);else open(a.action,a.value)}};
   box.append(b);
  }
 }
 actions(starter,shortcuts);
 function render(row){
  history.append(el('div','ngMine',row.question));
  const box=el('div','ngReply');
  box.append(el('div','ngText',row.text));
  const bar=el('div','ngActions');actions(bar,row.buttons);box.append(bar);
  const rating=el('div','ngRating');
  const label=el('span','',row.ai?'Ответ ИИ · проверьте детали':'Мишутка');
  rating.append(label);
  if(canSpeak){
   const play=row.play=el('button','ngPlay');
   play.type='button';play.title='Прочитать ответ вслух';play.setAttribute('aria-label',play.title);
   play.innerHTML=speaker;
   play.onclick=()=>{if(!busy&&!recognizer){if(reading?.button===play)stopVoice();else speak(row.text,play)}};
   rating.append(play);
  }
  const rates=[1,-1].map(n=>{
   const b=el('button',n===1?'ngUp':'ngDown');
   b.type='button';b.innerHTML=thumb;b.title=n===1?'Полезно':'Не помогло';b.setAttribute('aria-label',b.title);
   b.setAttribute('aria-pressed',String(row.rate===n));
   b.onclick=()=>{
    row.rate=row.rate===n?0:n;
    rates.forEach((v,i)=>v.setAttribute('aria-pressed',String(row.rate===[1,-1][i])));
    label.textContent=row.rate===1?'Спасибо!':row.rate===-1?'Выберите другую тему ниже':row.ai?'Ответ ИИ · проверьте детали':'Мишутка';
    fallback.hidden=row.rate!==-1;
    if(row.rate===-1)fallback.scrollIntoView({block:'nearest'});
   };
   rating.append(b);return b;
  });
  const fallback=el('div','ngActions');actions(fallback,shortcuts);fallback.hidden=row.rate!==-1;
  box.append(rating,fallback);history.append(box);
 }
 function refresh(){
  header.classList.toggle('ngSmall',!!log.length);
  starter.hidden=!!log.length;
  history.replaceChildren(starter);log.forEach(render);scroll();
 }
 async function ask(raw){
  const question=raw.trim();
  if(!question||busy||signal.aborted)return;
  if(recognizer)endInput();
  stopVoice();notice('');
  header.classList.add('ngSmall');starter.hidden=true;
  input.value='';
  const row=answer(question,getHero(),log.at(-1));row.question=question;
  if(model&&question.split(/\s+/).length>2&&['unknown','wish','intro','holiday','story','settings','crew','places','photo'].includes(row.topic)){
   const task=currentTask=new AbortController();
   busy=true;sync();
   const user=el('div','ngMine',question),note=el('div','ngReply','Обдумываю ответ…');
   history.append(user,note);scroll();
   const timeout=setTimeout(()=>task.abort(),30000);
   try{const response=await model(question,row,task.signal);if(!task.signal.aborted){row.text=response;row.ai=true}}
   catch{if(!signal.aborted)row.text+='\n\nИИ недоступен. Ответил по справке.'}
   finally{clearTimeout(timeout);user.remove();note.remove()}
   if(currentTask!==task||signal.aborted)return;
   currentTask=null;busy=false;
  }
  if(row.ai&&row.topic==='wish'){
   const wish=row.text.trim().replace(/\s+/gu,' ');
   const options=[suggest('Ещё вариант','Другой вариант','reset')];
   if(wish.length<=160)options.unshift(command('holiday',wish));
   if(wish.length<=45)options.unshift(command('card',wish));
   row.buttons=options;
  }
  log.push(row);
  if(log.length>18){log.shift();history.children[1].remove();history.children[1].remove()}
  render(row);scroll();sync();
  if(aloud)speak(row.text,row.play);
 }
 form.onsubmit=e=>{e.preventDefault();ask(input.value)};
 input.oninput=sync;
 const panel=show=>{info.hidden=!show;toggle.setAttribute('aria-expanded',String(show))};
 function disable(){
  modelSession?.abort();modelSession=undefined;model=undefined;
  currentTask?.abort();currentTask=null;busy=false;sync();
  toggle.setAttribute('aria-pressed','false');toggle.querySelector('span').textContent='ИИ';
  cancel.textContent='Закрыть';panel(false);
 }
 toggle.onclick=async()=>{
  resetAudio();
  if(model||modelSession){disable();refresh();return}
  if(!info.hidden)return panel(false);
  panel(true);on.hidden=true;status.textContent='Проверяю поддержку ИИ в браузере…';
  device=await capabilities();
  if(signal.aborted||info.hidden)return;
  if(!device){
   status.textContent='На этом устройстве нет доступной модели с поддержкой русского языка. Я продолжу отвечать по справке конструктора. История чата останется на этой странице.';
   return;
  }
  status.textContent='Модель браузера поможет с развёрнутыми ответами и текстами поздравлений.'+(device.lang==='en'?' Перевод выполняется на устройстве.':'')+(device.ready?'':' Браузер может загрузить языковые модели объёмом в несколько ГБ.')+' Распознавание речи может использовать онлайн-службу браузера. ИИ может ошибаться.';
  on.textContent=device.ready?'Включить ИИ':'Загрузить и включить';on.hidden=false;
 };
 on.onclick=async()=>{
  const task=modelSession=new AbortController();
  on.hidden=true;cancel.textContent='Отменить';status.textContent='Запускаю модель браузера…';
  const progress=(index,percent)=>status.textContent=(index?'Загрузка переводчика':'Загрузка модели')+' · '+percent+' %';
  try{
   const next=await startModel(device,task.signal,progress);
   if(signal.aborted||task.signal.aborted)return;
   model=next;toggle.setAttribute('aria-pressed','true');toggle.querySelector('span').textContent='ИИ вкл.';
   panel(false);
  }catch{
   if(signal.aborted||task.signal.aborted)return;
   task.abort();modelSession=undefined;cancel.textContent='Закрыть';
   status.textContent='Запустить модель не удалось. Могу отвечать по справке конструктора.';
  }
 };
 cancel.onclick=disable;
 q('.ngClear').onclick=()=>{resetAudio();disable();log.length=0;input.value='';sync();refresh()};
 signal.addEventListener('abort',()=>{resetAudio();log.forEach(row=>delete row.play);disable();unmount();modal.classList.remove('northDialog')},{once:true});
 refresh();
 if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
}
