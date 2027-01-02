/* UkrGeekLife — контент сайту. Міняй тексти тут, код не чіпай. */
export interface Sub { 0: string; 1: string }
export interface MenuItem { id: string; n: string; d: string; subs: [string, string][] }
export interface Project { c: 'hw' | 'pw' | 'code' | 'media' | 'social'; k: string; n: string; s: string; st: '' | 'o' | 'a'; d: string; t: string[]; todo?: string; go?: string }
export type Video = [id: string, title: string, duration: string];
export interface Page { href: string; n: string; d: string; icon: string }
export const INTRO: string = 'SsS562lhEvE';
export const MENU: MenuItem[] = [
 {id:'home',n:'/HOME',d:'Головна',subs:[['room','Головний екран'],['oracle','Передбачення на 2027'],['index','Коротко про мене'],['guide','Як користуватись']]},
 {id:'identity',n:'/IDENTITY',d:'Про мене',subs:[['protocol','Мої принципи'],['dossier','Хто я'],['timeline','Мій шлях'],['stack','Навички'],['interests','Що я люблю'],['uplink','Соцмережі']]},
 {id:'arsenal',n:'/ARSENAL',d:'Проєкти',subs:[['all','Усі проєкти'],['hw','Залізо'],['pw','Живлення'],['code','Код'],['media','Медіа і ШІ'],['social','Волонтерство']]},
 {id:'media',n:'/MEDIA',d:'Канал, відео, фото, музика',subs:[['intro','Інтро каналу'],['popular','Популярні відео'],['streams','Стріми'],['shorts','Shorts'],['reels','Reels з Instagram'],['photo','Фото'],['music','Музика']]},
 {id:'log',n:'/LOG',d:'Записи, зміни сайту, плани',subs:[['blog','Блог'],['changelog','Зміни сайту'],['roadmap','Плани']]},
 {id:'system',n:'/SYSTEM',d:'Термінал, трекер, ядро, налаштування',subs:[['terminal','Термінал'],['tracker','Трекер руху'],['core','L.E.I.L.A.'],['settings','Налаштування'],['about','Про сайт']]},
 {id:'contact',n:'/CONTACT',d:'Контакти',subs:[['channels','Де мене знайти'],['collab','Співпраця'],['donate','Донат']]}
];
export const LEGACY: Record<string, string> = {photo:'media-photo',video:'media',blog:'log',cmd:'system-terminal',projects:'arsenal'};
export const DOSK: [string, string][] = [['ПОЗИВНИЙ','UkrGeekLife'],['РОЛЬ','Junior IT Support · технічна підтримка й інфраструктура'],['БАЗА','Київ, Україна'],['МОВИ','українська — рідна · англійська — технічна, документація й CLI'],['КАНАЛ','YouTube @UkrGeekLife · фото'],['ПРИНЦИП','автоматизувати все, що повторюється двічі']];
export const DEXP: [string, string[]][] = [['Що я роблю руками: робочі місця',['Розгортаю ОС зі стандартних образів і готую компʼютери для людей','Заводжу станції в домен Windows, веду облікові записи в Active Directory','Ловлю програмні й апаратні збої, підключаю периферію, витягую людей з проблем']],
 ['Ремонт',['Лагоджу ПК, ноутбуки й побутову електроніку','Міняю модулі й компоненти, паяю, міряю мультиметром і лабораторним блоком живлення','Тестую акумулятори Li-Ion 18650']],
 ['Мережі й камери',['Тягну виту пару, обтискаю RJ45, заводжу все в локалку','Ставлю камери й реєстратори, перевіряю лінії звʼязку й живлення','Обслуговую домофони']]];
export const TL: [string, string, string][] = [['12.09.2017','Перший коміт','Я заливаю перші файли сайту і favicon. Далі вісім років тиші.'],
 ['23.12.2025','Перезбірка','Я перезбираю сайт: Bootstrap-скелет, свій Python security scan перед кожним деплоєм, термінал з пасхалками.'],
 ['24.12.2025','51 коміт за добу','Matrix-дощ, Alien-лоадер, радар у шапці, меню як у «Космічній одіссеї». Пік — о першій ночі. Сон почекає.'],
 ['23.11.2026','Station OS alpha','Я будую Station OS: 2.5D-кімнату, ядро LEILA-9000, і відкочуюсь на стабільну alpha 0.2, бо стабільність важливіша.'],
 ['12.2026','Резюме','Я збираю резюме: Junior IT Support. Active Directory, Linux, ZFS, мережі, камери, ремонт.'],
 ['31.12.2026','v5 · цей сайт','Я переписую сайт з HTML і Bootstrap на Astro і TypeScript. Додаю озвучку, налаштування доступності, сервіси і кабінет. Стара версія лишається в окремій гілці.']];
export const CULT: [string, string, string][] = [['МОЯ ПОЛИЦЯ GOG','77 позицій. Серед них Cyberpunk 2077, SOMA, BioShock, Deus Ex, The Talos Principle, Master of Orion, The Witcher.','зріз 25.06.2025'],
 ['У МОЇХ НАВУШНИКАХ','Massive Attack, Tricky, IAMX, Boy Harsher, Phantogram, Korn, System of a Down, Moloko, M.I.A., Jamala, DakhaBrakha, LATEXFAUNA, Жадан і Собаки.','вибірка зі Spotify'],
 ['МОЇ ОЦІНКИ КІНО','453 оцінки, середня 7,46 з 10. Десятки: «Машиніст», «Пан Ніхто», «Краса по-американськи». «Інтерстеллар» — 5.','особиста таблиця оцінок']];
export const STACK: [string, string[]][] = [['CODE',['Python','OpenCV','Machine Learning','Bash','Zsh']],['SYSTEMS',['Ubuntu','ZFS','Samba','Windows','VirtualBox','ADB','Scrcpy']],['NETWORK',['Active Directory','домен Windows','вита пара · RJ45','DVR / CCTV','домофони']],['HARDWARE',['ESP32-S3','Arduino','WS2812B','паяння','мультиметр','Li-Ion 18650']],['POWER',['MUST PV18','Monbat AGM 24V','параметри заряду','діагностика']],['MEDIA',['YouTube','стріми','генеративне відео','Google Ads','Facebook Ads']]];
export const INTS: [string, string, string][] = [['fa-camera-retro','Старі камери','Я люблю старі камери. Знімаю, і це видно в профілі andrii_photographer.'],['fa-bicycle','Велосипед','Я ганяю на велосипеді. Без пояснень.'],['fa-floppy-disk','Старий софт','Я збираю старі програми. Історія — це факти.'],['fa-gamepad','Ігри','Dead Space, BioShock, PUBG, Far Cry 5, Ghost Recon. Я стрімлю й ловлю баги, яких не бачать тестери.'],['fa-microchip','Machine Learning','Я не кажу «штучний інтелект». Це статистика й математика, і я змушую її працювати на себе.'],['fa-music','Музика','Massive Attack, IAMX, Boy Harsher, Korn, DakhaBrakha. Мій плейлист у /MEDIA → Музика.']];
export const CHLOG: [string, string, string][] = [['02.01.2027','v5.4','Особистий кабінет, голосова L.E.I.L.A., блок «Для тебе», автопереклад сайту, застосунок для Android та iOS, донат через NovaPay і перероблена мобільна верстка.'],['31.12.2026','v5.3','Логотип-око L.E.I.L.A., озвучка і налаштування доступності, вхід через Google або пошту, генерація фото для OLX, графіки світла.'],['31.12.2026','v5.0','Переїзд з HTML і Bootstrap на Astro і TypeScript. Окремі сторінки, блог, карта сайту, сервіси, що вантажаться тільки на запит.'],['23.11.2026','alpha 0.2','Station OS: 2.5D-кімната і перше ядро L.E.I.L.A.'],['23.12.2025','v2.0','Перезбірка на HTML і Bootstrap з власним CSS і JavaScript: термінальний стиль, Matrix-дощ, термінал з пасхалками, перевірка безпеки Python-скриптом перед кожним викладанням.'],['12.09.2017','v1.0','Перший сайт на статичних HTML-сторінках, Bootstrap 3 і Font Awesome.']];
export const ROAD: string[] = ['Фото екіпажу ковчега','Описи Growing Box, Lighting і Global Box','Параметри Off-Grid Node: потужність, ємність, автономність','Фото збірок на ESP32 і прошивки','Робочий профіль GitHub замість посилання з 404','Перший випуск відеощоденника UkrGeekLife'];
export const COLLAB: string[] = ['Python-автоматизація для медіа: кадри, метадані, дублікати','Linux, Samba і домашні сервери','Саморобна електроніка на ESP32 і адресних LED','Автономне живлення: інвертори і AGM-банки','Відео і генеративні медіа'];
export const CHANS: [string, string, string, string][] = [['fa-brands fa-youtube','YouTube','@UkrGeekLife','https://www.youtube.com/@UkrGeekLife'],['fa-brands fa-instagram','Instagram','ivas_andrii','https://www.instagram.com/ivas_andrii/'],['fa-solid fa-camera','Instagram · фото','andrii_photographer','https://www.instagram.com/andrii_photographer/'],['fa-brands fa-linkedin','LinkedIn','ivas-andre','https://www.linkedin.com/in/ivas-andre/'],['fa-brands fa-x-twitter','X','Andrii_Ivas','https://x.com/Andrii_Ivas'],['fa-brands fa-facebook','Facebook','Andrii.Ivas','https://www.facebook.com/Andrii.Ivas/'],['fa-brands fa-twitch','Twitch','ivas_andre','https://www.twitch.tv/ivas_andre'],['fa-brands fa-tumblr','Tumblr','andre-ivas','https://www.tumblr.com/andre-ivas'],['fa-brands fa-spotify','Spotify','My Playlist','https://open.spotify.com/playlist/1BG0k1dDJN14PczoyvSD6T']];
export const KEYS: [string, string][] = [['Курсор або нахил телефона','огляд кімнати, трекер, око L.E.I.L.A.'],['Клік або дотик до екрана','наближення камери і перехід'],['T','трекер руху і скан'],['V','ядро L.E.I.L.A.'],['M · MENU','меню з підменю'],['0 – 6','розділи по черзі'],['Esc','закрити меню або панель'],['help','список команд у терміналі']];
export const CAT: Record<string, string> = {all:'УСІ',hw:'ЗАЛІЗО',pw:'ЖИВЛЕННЯ',code:'КОД',media:'МЕДІА І ШІ',social:'ВОЛОНТЕРСТВО'};
export const PJ: Project[] = [
 {c:'pw',k:'pwr',n:'Off-Grid Node',s:'ПРАЦЮЄ',st:'',d:'Автономне живлення дому: інвертор MUST PV18 і банк AGM-акумуляторів Monbat на 24 В. Налаштування параметрів заряду і діагностика несправностей.',t:['MUST PV18','AGM 24V','solar'],todo:'потужність, ємність, автономність'},
 {c:'hw',k:'esp',n:'ESP32 / LED Builds',s:'У РОБОТІ',st:'',d:'Залізо на ESP32-S3 і Arduino, адресні стрічки WS2812B, плати й корпуси, спроєктовані у Figma.',t:['ESP32-S3','Arduino','WS2812B','Figma'],todo:'фото збірок і прошивки'},
 {c:'hw',k:'box',n:'Growing Box',s:'ЗАДУМ',st:'o',d:'Гідропонна шафа для вирощування рослин.',t:['hydroponics'],todo:'датчики, керування, фото'},
 {c:'hw',k:'light',n:'Lighting',s:'ЗАДУМ',st:'o',d:'Освітлення з підібраним спектром.',t:['spectrum'],todo:'для чого і на чому зібрано'},
 {c:'hw',k:'arch',n:'Global Box',s:'ЗАДУМ',st:'o',d:'Архітектура системи, що обʼєднує модулі в одне ціле.',t:['architecture'],todo:'які модулі і як повʼязані'},
 {c:'code',k:'py',n:'Python Media Tools',s:'У РОБОТІ',st:'',d:'Автоматизація для медіа: OpenCV, метадані, аудит і дедуплікація. Сортувальник пройшов понад 38 000 файлів і розвів RAW та JPEG за метаданими.',t:['Python','OpenCV','ML']},
 {c:'code',k:'lab',n:'Home Lab',s:'ПРАЦЮЄ',st:'',d:'Файловий сервер удома: Samba на Linux, дисковий масив, ZFS. Ubuntu-станція, Bash, збірка софту через Meson і Ninja.',t:['Ubuntu','Samba','ZFS']},
 {c:'hw',k:'cam',n:'CCTV Grid',s:'ЗРОБЛЕНО',st:'',d:'Відеоспостереження в багатоквартирному будинку: спланував і проклав кабельні траси, встановив камери, налаштував відеореєстратор.',t:['DVR','CCTV','кабельні траси']},
 {c:'hw',k:'fix',n:'Repair Bench',s:'ПРАЦЮЄ',st:'',d:'Ремонт ПК, ноутбуків і побутової електроніки: компонентний ремонт, паяння, мультиметр, лабораторний блок живлення, тест 18650.',t:['паяння','мультиметр','18650']},
 {c:'code',k:'adb',n:'Android Control',s:'ПРАЦЮЄ',st:'o',d:'Керування Android-пристроями з Linux через ADB і Scrcpy.',t:['ADB','Scrcpy','Linux']},
 {c:'media',k:'yt',n:'Ukrainian GeekLife',s:'ПРАЦЮЄ',st:'',d:'YouTube-канал: ігрові стріми, шортси, баги в іграх. Новий формат: відеощоденник UkrGeekLife.',t:['YouTube','Twitch','Shorts'],go:'video'},
 {c:'media',k:'vid',n:'EAT ME AT × UkrGeekLife',s:'У РОБОТІ',st:'a',d:'Вертикальна відеоколаборація, зібране з готових фото й відео, без окремих зйомок.',t:['9:16','AI video']},
 {c:'media',k:'ai',n:'AI Media',s:'ЗАДУМ',st:'a',d:'Генеративне відео і промпт-інженерія як інструмент для контенту.',t:['GenAI','prompts']},
 {c:'media',k:'dna',n:'Digital Copy',s:'ЗАДУМ',st:'a',d:'Моя цифрова копія для ШІ: дані, сервіси, мій стиль спілкування. Клон голосу поки відкладено.',t:['AI','voice clone']},
 {c:'social',k:'cats',n:'Volunteer Cats',s:'У РОБОТІ',st:'',d:'Допомога тваринам.',t:['volunteer'],todo:'як допомогти і куди звертатися'}
];
export const VID: Record<"popular" | "streams" | "shorts", Video[]> = {
 popular:[['YLY-4DDUOfM','Tom Clancy’s Ghost Recon Breakpoint - Photo mode BUG','0:49'],['zx0Xcx5_tKY','WTF Days Gone? =)','0:23'],['-swa8ovXhpk','Tom Clancy’s Ghost Recon Breakpoint - Helicopter BUG','0:30'],['4PWcXSYQb2E','Tom Clancy’s Ghost Recon Breakpoint - Textures BUG','0:33'],['06GjXVzCSMo','Шахер-махер пішов нахер!','26:34'],['GeAL8N3UbmU','Tom Clancy’s Ghost Recon Breakpoint - NPC BUG','0:54']],
 streams:[['bJ-heatwQ00','Ранковий Dead Space','46:04'],['cmI7ieHLJBQ','Ранковий Bioshock','30:45'],['ONsEPADcTBo','Ранковий Dead Space','4:25:11'],['iV_FAytLF0A','Пригоди у всесвіті Marvel','1:34:04'],['44VuBGbrupM','Fun PUBG','1:32:49'],['haQg4hQz7ig','Fun FC5','2:59:03']],
 shorts:[['D7mNOQ1h9IQ','Easy Win? Hell No! Забрав цей Топ-1 на скілі! #PUBG','short'],['XLXRgfEAqCk','NO RIDE FOR YOU! Car Destroyer #PUBG','short'],['MphBq4qJtP4','VIBE CHECK PASSED. Victory Dance #PUBG','short'],['F_tDKBR-lB4','PHYSICS.EXE HAS STOPPED WORKING #PUBG','short'],['G_eH1riuzwU','FAST & FURIOUS: KYIV DRIFT #PUBG','short'],['k_TJ8fSEhps','COLD BLOODED AIM. Winter Soldier #PUBG','short']]
};

/* Окремі сторінки сайту (не розділи головної) */
export const PAGES: Page[] = [
  { href: '/services', n: '/SERVICES', d: 'Фото для OLX, енергія і світло по областях, гроші, безпека, погода й магнітні бурі, приватність, сповіщення браузера. Вантажиться тільки на запит.', icon: 'fa-toolbox' },
  { href: '/blog/', n: '/BLOG', d: 'Записи, зміни, думки. Без маркетингу.', icon: 'fa-pen-nib' },
  { href: '/cabinet', n: '/CABINET', d: 'Вхід через Google або пошту, профіль і налаштування.', icon: 'fa-user-astronaut' },
  { href: '/app', n: '/APP', d: 'Застосунок для Android і iPhone: Google Play або встановлення з браузера.', icon: 'fa-mobile-screen' },
  { href: '/map', n: '/MAP', d: 'Уся карта сайту на одній сторінці.', icon: 'fa-sitemap' }
];

// Швидкі посилання на сервіси: меню на сторінках і стрічка
export const SVC_LINKS: { href: string; n: string; icon: string }[] = [
  { href: '/services/free', n: 'Халява в іграх', icon: 'fa-gift' },
  { href: '/services/net', n: 'Мережа і швидкість', icon: 'fa-gauge-high' },
  { href: '/services/energy', n: 'Енергія і світло', icon: 'fa-bolt' },
  { href: '/services/weather', n: 'Погода і бурі', icon: 'fa-cloud-sun' },
  { href: '/services/safety', n: 'Безпека і укриття', icon: 'fa-shield-halved' },
  { href: '/services/money', n: 'Гроші і ФОП', icon: 'fa-coins' },
  { href: '/services/privacy', n: 'Приватність', icon: 'fa-user-secret' },
  { href: '/services/tools', n: 'Інструменти', icon: 'fa-toolbox' },
  { href: '/services/training', n: 'Військова підготовка', icon: 'fa-person-military-rifle' },
  { href: '/services/notify', n: 'Сповіщення', icon: 'fa-bell' },
  { href: '/olx', n: 'Фото для OLX', icon: 'fa-camera' },
];

// Екіпаж «ковчега»: пасхалка у футері й команда ark у терміналі. photo: намальований портрет у public/ark/ (за мотивами фото, справжні фото на сайт не йдуть).
export const ARK: { k: string; n: string; role: string; name?: string; photo?: string }[] = [
  { k: 'CAT_01', photo: '/ark/cat_01.svg', n: 'кіт', role: 'капітан нічної варти' }, { k: 'CAT_02', photo: '/ark/cat_02.svg', n: 'кіт', role: 'офіцер з перевірки клавіатури' }, { k: 'CAT_03', photo: '/ark/cat_03.svg', n: 'кіт', role: 'інспектор коробок і пакетів' },
  { k: 'DOG_01', photo: '/ark/dog_01.svg', n: 'собака', role: 'начальник охорони периметра' }, { k: 'DOG_02', photo: '/ark/dog_02.svg', n: 'собака', role: 'відділ обіймів і прогулянок' },
  { k: 'TURTLE_01', photo: '/ark/turtle_01.svg', n: 'черепаха', role: 'головний стратег: повільно, зате без помилок' }
];
