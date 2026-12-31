# UkrGeekLife v5 — як влаштований сайт

Стек: **Astro + TypeScript**. Хостинг: **GitHub Pages** (збирає `.github/workflows/deploy-pages.yml`) і **Vercel** (там ще працюють `/api/chat` і `/api/whoami`). Все тільки безкоштовне.

На GitHub Pages серверного коду немає: ядро говорить за скриптом, IP визначається через ipapi.co.

## Де що лежить
- `src/data/site.ts` — усі тексти й дані сайту (меню, проєкти, відео, хронологія). Правиш тут, код не чіпаєш.
- `src/content/blog/*.md` — записи блогу. Новий запис = новий `.md` файл.
- `src/pages/` — сторінки: `index.astro` (головна), `services.astro`, `blog/`, `map.astro`.
- `src/pages/api/` — серверні маршрути на Vercel: `chat.ts` (ядро ВАРТА-27), `whoami.ts` (IP і геодані відвідувача).
- `src/components/` — частини інтерфейсу, `src/components/views/` — розділи головної.
- `src/scripts/app.ts` — логіка рубки, трекера, ядра, терміналу.
- `src/styles/site.css` — стилі.
- `public/` — файли як є (favicon, CNAME, переадресації старих сторінок).

Старі файли сайту в корені (deploy.py, css/, js/, *.html) у збірку не входять. Стара версія — у гілці `backup/alpha-0.2-2026-12-31`.

## Команди
```
npm install
npm run dev     # локально на http://localhost:4321
npm run build
npm run check   # перевірка TypeScript
```

## Змінні середовища у Vercel
- `GEMINI_API_KEY` — безкоштовний ключ з aistudio.google.com, вмикає LLM у ядрі.
- `GEMINI_MODEL` — за замовчуванням `gemini-3.5-flash`.
- `CHAT_DAILY_LIMIT` — повідомлень на відвідувача на день, за замовчуванням 20.
- `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` — платна опція, не обовʼязкова.
