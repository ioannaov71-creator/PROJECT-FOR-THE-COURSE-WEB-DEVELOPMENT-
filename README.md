# «Курс.» — проект мониторинга валют

Учебный проект по курсу «Веб-разработка». Telegram-бот в проект не входит.

## Состав
- React + Vite — клиентское приложение.
- PostgreSQL — четыре предметные таблицы:
  - `auth.users` — пользователи, роли, имена и bcrypt-хеши паролей;
  - `public.currencies` — справочник валют;
  - `public.rate_sources` — справочник источников курсов;
  - `public.exchange_rates` — основная таблица курсов с внешними ключами на оба справочника.
- `public.users_directory` — безопасное представление пользователей, доступное только администратору.
- PostgREST — REST API по таблицам и RPC-функциям.
- JWT — подтверждение входа; роль из токена (`app_user` или `app_admin`) определяет права.

## Запуск в Windows
1. Установить Docker Desktop и Node.js LTS.
2. Открыть папку `kurs_react_project` в VS Code.
3. В корне проекта выполнить:
   ```powershell
   docker compose up -d
   ```
   При первом запуске PostgreSQL создаст таблицы и демонстрационные записи.
4. В другом терминале выполнить:
   ```powershell
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```
5. Открыть адрес: `http://localhost:5173`.

## Демо-доступ
| Роль | Логин | Пароль | Доступ |
| --- | --- | --- | --- |
| `app_user` | `demo` | `demo123` | Основная страница, работа с курсами |
| `app_admin` | `admin` | `admin123` | Основная страница, справочники, `/admin` |

## Маршруты приложения
- `/login` — страница входа.
- `/` — основная страница с таблицей курсов.
- `/admin` — страница администратора. Для роли `app_user` показывается ошибка 403.

## API / Swagger
- PostgREST API: `http://localhost:3000`
- OpenAPI schema: `http://localhost:3000/`
- Защищённые запросы выполняются с `Authorization: Bearer <JWT>`.

Основные endpoint:
- `POST /rpc/login` — получение JWT по логину и паролю.
- `GET /currencies`, `GET /rate_sources` — справочники.
- `GET /exchange_rates` — чтение курсов с вложенными данными справочников.
- `POST /exchange_rates`, `PATCH /exchange_rates?id=eq.{id}`, `DELETE /exchange_rates?id=eq.{id}` — CRUD основной таблицы.
- `POST`, `PATCH`, `DELETE` для `/currencies` и `/rate_sources` — только для `app_admin`.
- `GET /users_directory` — просмотр учётных записей только для `app_admin`.

## Важные замечания
- Демо-значения курсов не являются текущими официальными котировками.
- JWT-секрет и пароли в `docker-compose.yml` и `database/init.sql` учебные. Для реального развёртывания их необходимо заменить.
- SQL-скрипт `init.sql` автоматически выполняется только при первом создании пустого тома PostgreSQL. Если структура базы уже создавалась, для чистой установки выполните `docker compose down -v`, затем `docker compose up -d`. Команда `down -v` удалит данные локальной базы.
- Проект демонстрирует ограничения `UNIQUE` по набору `(currency_id, source_id, rate_date)` и `CHECK (rate > 0)`.
