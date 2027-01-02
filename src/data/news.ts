// Новини сайту для екрана в рубці і стрічки в шапці. Збираються під час збірки, без запитів назовні.
import { CHLOG, VID } from './site';
interface Post { frontmatter: { title: string; date: string; description: string }; file: string }
export type News = { k: string; h: string; t: string; href: string; go?: string; ext?: boolean };
export function getNews(): News[] {
  const posts = Object.values(import.meta.glob<Post>('../content/blog/*.md', { eager: true }))
    .map((p) => ({ ...p.frontmatter, slug: p.file.split('/').pop()!.replace(/\.md$/, '') }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const astro = posts.find((p) => p.slug.endsWith('astro'));
  return [
    { k: 'ОНОВЛЕННЯ · ' + CHLOG[0][1], h: 'З HTML і Bootstrap на Astro', t: 'Я переписав сайт з нуля: замість старих HTML-сторінок на Bootstrap тепер Astro і TypeScript. Сторінки відкриваються швидше, зʼявились озвучка, налаштування доступності, сервіси і вхід в акаунт.', href: astro ? '/blog/' + astro.slug : '/#log-changelog', go: 'ЩО НОВОГО' },
    { k: 'ДОНАТ · ЗСУ', h: 'Третя штурмова', t: 'Підтримай Третю штурмову: офіційний сайт підрозділу з актуальними зборами.', href: 'https://ab3.army', go: 'ПІДТРИМАТИ', ext: true },
    { k: 'ДОНАТ · НГУ', h: 'Азов', t: 'Струм: регулярна підтримка бригади «Азов» на офіційній платформі Azov One.', href: 'https://strum.azov.one/', go: 'ПІДТРИМАТИ', ext: true },
    { k: 'ДОНАТ · 242 ЦПП', h: '242 центр підготовки', t: 'Регулярний донат на навчання 242 центру підготовки підрозділів через Subscribe to Army, від 10 ₴.', href: 'https://subscribetoarmy.com/brygady/242-tsentr-pidhotovky-pidrozdiliv', go: 'ПІДТРИМАТИ', ext: true },
    { k: 'ВІЙСЬКОВА ПІДГОТОВКА', h: 'Посібники БЗВП', t: 'Відкриті матеріали 242 центру: тактична медицина, мінна безпека, права військового. Курсантам, мобілізованим і цивільним.', href: '/services/training', go: 'ВІДКРИТИ' },
    ...posts.filter((p) => p !== astro).slice(0, 2).map((p) => ({ k: 'БЛОГ · ' + p.date, h: p.title, t: p.description, href: '/blog/' + p.slug, go: 'ЧИТАТИ' })),
    { k: 'СЕРВІС', h: 'Відключення світла за чергою', t: 'Обери область і чергу, щоб бачити, коли вимикатимуть сьогодні й завтра. Дані Світлобота, оновлюються самі.', href: '/services/energy#grid', go: 'ДИВИТИСЬ ГРАФІК' },
    { k: 'СЕРВІС', h: 'Сповіщення і 13 нових сервісів', t: 'Енергія, гроші, безпека, погода й магнітні бурі для всієї України. Нагадування приходять сповіщенням у браузер, без реєстрації.', href: '/services', go: 'ВІДКРИТИ' },
    { k: 'СЕРВІС', h: 'Фото для OLX', t: 'До 10 фото товару: вирівняю світло, обріжу під майданчик і згенерую нові кадри для оголошення. Безкоштовно.', href: '/olx', go: 'СПРОБУВАТИ' },
    { k: 'YOUTUBE', h: 'Ukrainian GeekLife', t: 'Ігрові стріми, шортси і баги в іграх. Найпопулярніше відео каналу: баг фоторежиму в Ghost Recon Breakpoint.', href: 'https://www.youtube.com/watch?v=' + VID.popular[0][0], go: 'ДИВИТИСЬ', ext: true },
    { k: 'КАБІНЕТ', h: 'Акаунт на сайті', t: 'Вхід через Google або пошту. Там профіль, збережені відео й записи, твоя черга світла і добірка «Для тебе».', href: '/cabinet#register', go: 'СТВОРИТИ АКАУНТ' }
  ];
}
