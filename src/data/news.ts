// Новини сайту для екрана в рубці і стрічки в шапці. Збираються під час збірки, без запитів назовні.
import { CHLOG, VID } from './site';
interface Post { frontmatter: { title: string; date: string; description: string }; file: string }
export type News = { k: string; h: string; t: string; href: string; go?: string; ext?: boolean };
export function getNews(): News[] {
  const posts = Object.values(import.meta.glob<Post>('../content/blog/*.md', { eager: true }))
    .map((p) => ({ ...p.frontmatter, slug: p.file.split('/').pop()!.replace(/\.md$/, '') }))
    .sort((a, b) => b.date.localeCompare(a.date));
  return [
    { k: 'НОВЕ НА САЙТІ · ' + CHLOG[0][1], h: 'Що змінилось', t: CHLOG[0][2], href: '/#log-changelog', go: 'CHANGELOG' },
    ...posts.slice(0, 2).map((p) => ({ k: 'БЛОГ · ' + p.date, h: p.title, t: p.description, href: '/blog/' + p.slug, go: 'ЧИТАТИ' })),
    { k: 'СЕРВІС', h: 'Світло в Києві', t: 'Графік відключень за твоєю чергою на сьогодні й завтра. Оновлюється сам.', href: '/services', go: 'ГРАФІК' },
    { k: 'СЕРВІС', h: 'OLX STUDIO', t: 'Закинь до 10 фото: я вирівняю світло й зроблю промпт на 10 кадрів для оголошення.', href: '/olx', go: 'ВІДКРИТИ' },
    { k: 'КАНАЛ · CH-01', h: VID.popular[0][1], t: 'Свіже з YouTube-каналу Ukrainian GeekLife.', href: 'https://www.youtube.com/watch?v=' + VID.popular[0][0], go: 'ДИВИТИСЬ', ext: true },
    { k: 'КАБІНЕТ', h: 'Зареєструйся', t: 'Збережене, сповіщення і твоя черга світла в одному місці.', href: '/cabinet#register', go: 'РЕЄСТРАЦІЯ' }
  ];
}
