# DevLink

Telegram Mini App и минимальный TypeScript/PostgreSQL API. Закладки хранятся в `localStorage`; в базе используются только таблицы пользователей, задач, резюме и откликов.

## Локальный запуск

1. Установите Node.js 20+ и Docker Desktop.
2. Скопируйте `.env.example` в `.env` в корне проекта. Чтобы включить бота, задайте `BOT_TOKEN` и HTTPS-адрес Mini App в `MINI_APP_URL`.
3. Запустите PostgreSQL: `docker compose up -d db`.
4. Установите зависимости: `npm install`.
5. Создайте/обновите таблицы: `npm run db:migrate`.
6. Запустите API и веб-приложение: `npm run dev`.
7. Откройте <http://localhost:3000/>. В обычном браузере на localhost используются моковые данные. Параметр `?api=1` отключает локальный фолбэк и позволяет увидеть ошибки API; `?demo=1` явно включает демо-режим.

Клиент отправляет подписанный `Telegram.WebApp.initData` в заголовке `X-Telegram-Init-Data`. Для API в production требуется свежая корректная подпись Telegram; не используйте `initDataUnsafe` для серверной авторизации. Для публикации Mini App настройте HTTPS-адрес приложения в Telegram. В production задайте `BOT_TOKEN`, `DATABASE_URL`, `PORT`, `MINI_APP_URL` и `CORS_ORIGIN`.

`docker-compose.yml` и `.env.example` рассчитаны на запуск из корня проекта. `DATABASE_URL` указывает на PostgreSQL, доступный хосту приложения (`localhost:5432` при запуске API локально). Для API внутри Docker Compose используйте имя сервиса базы в адресе подключения (`db:5432`). Значения `POSTGRES_*` в примере предназначены только для локальной разработки; в production используйте защищённые секреты.

## API

- `GET /api/health`
- `GET /api/me`; `PATCH /api/me/status`; `PUT /api/me/resume`
- `GET /api/tasks?category=&search=&stack=`; `GET /api/tasks/:id`; `POST /api/tasks`; `PATCH /api/tasks/:id/close`
- `GET /api/developers`; `GET /api/developers/:id`
- `POST /api/tasks/:id/responses`; `GET /api/me/activity`

На GitHub Pages фронтенд отправляет API-запросы на `https://devlink-ksp0.onrender.com`; локально для `localhost`, `127.0.0.1` и `::1` используется `http://localhost:3000`. При необходимости базовый адрес можно переопределить через `window.DEVLINK_API_BASE`, заданный до загрузки клиентского модуля. В Render добавьте origin GitHub Pages (`https://haus44199-hub.github.io`) в `CORS_ORIGIN`. `npm run build` компилирует TypeScript-сервер; собранный сервер запускается командой `npm start`.
