# Reading Tracker API — документация и тестирование

Лабораторная работа №6: тестирование REST API приложения «Трекер чтения» с использованием Postman, Mock Server, Environment и автоматических JavaScript-проверок.

> API в этой работе является mock-контрактом для будущего backend. Текущий HTML/CSS/JS-прототип продолжает использовать `localStorage`; утверждения о подключении интерфейса к этому API нет.

## 1. Mock Server URL

**Postman Cloud Mock (реально развёрнут и проверен):**

```text
https://76844f33-1574-474f-ab4e-7e55fdafd0f1.mock.pstmn.io
```

Mock Server создан в Postman Cloud из коллекции **Reading Tracker API** (публичный, без `x-api-key`). Base URL хранится в переменной `base_url` окружения **Reading Tracker Postman Mock**.

**Скриншоты проверки:**

- Ответ Cloud Mock на `GET /books`:
  ![Cloud Mock GET /books](screenshots/cloud-mock-books-response.png)
- Прогон полной коллекции через Newman напрямую на Cloud Mock (20 запросов, 84 assertions, 0 ошибок):
  ![Newman run against Cloud Mock](screenshots/newman-cloud-mock-run.png)

Для локальной проверки используется `http://127.0.0.1:3000`.

## 2. Артефакты

| Файл | Назначение |
|---|---|
| `postman/Reading_Tracker_API.postman_collection.json` | Collection v2.1: 20 запросов, JavaScript-тесты и 32 сохранённых Examples |
| `postman/Reading_Tracker_Postman_Mock.postman_environment.json` | Environment для Postman Cloud Mock |
| `postman/Reading_Tracker_Local.postman_environment.json` | Environment для локального mock server |
| `api/mock-server.js` | Локальный stateful mock server без внешних runtime-зависимостей |
| `api/run-tests.js` | Автоматический запуск коллекции через Newman |
| `package.json` / `package-lock.json` | Команды запуска и фиксированная версия Newman |

## 3. Запуск в Postman

1. Импортируйте `Reading_Tracker_API.postman_collection.json` через **Import**.
2. Импортируйте `Reading_Tracker_Postman_Mock.postman_environment.json`.
3. Mock Server уже развёрнут: `https://76844f33-1574-474f-ab4e-7e55fdafd0f1.mock.pstmn.io` (создан через **коллекция → More → Create mock server**, источник — **Existing collection: Reading Tracker API**).
4. `base_url` в Environment **Reading Tracker Postman Mock** уже указывает на этот сервер.
5. Выберите Environment **Reading Tracker Postman Mock** в правом верхнем углу.
6. Откройте **Collection Runner** и запустите всю коллекцию в исходном порядке.

Заголовок `x-mock-match-request-body: true` включён в запросы с JSON Body. Он позволяет Postman Mock различать успешный и ошибочный Examples по телу запроса.

## 4. Переменные Environment

| Переменная | Начальное значение | Назначение |
|---|---|---|
| `base_url` | URL mock server | Базовый адрес API |
| `auth_token` | пусто, `secret` | Токен из ответа `Login` |
| `user_id` | пусто | ID пользователя из ответа `Login` |
| `book_id` | `1` | ID первой книги из списка |
| `created_book_id` | пусто | ID книги из ответа `Create Book`; используется в `Get Created Book` |

## 5. Endpoints

### Authentication

| Метод | Endpoint | Назначение | Успех | Ошибки |
|---|---|---|---|---|
| `POST` | `/auth/login?username=reader` | Авторизация пользователя | `200 OK` | `401 Unauthorized` |

Тело успешного запроса:

```json
{
  "username": "reader",
  "password": "read123"
}
```

Успешный ответ содержит `token`, `user_id`, `username` и `message`. Тесты сохраняют токен и ID в Environment.

### Books Management

| Метод | Endpoint | Назначение | Успех | Ошибки |
|---|---|---|---|---|
| `GET` | `/books` | Получить, найти, отфильтровать и отсортировать книги | `200 OK` | — |
| `POST` | `/books` | Добавить книгу | `201 Created` | `400`, `409` |
| `GET` | `/books/:id` | Получить книгу по ID | `200 OK` | `404` |
| `PATCH` | `/books/:id` | Изменить статус или прогресс | `200 OK` | `400`, `404` |
| `DELETE` | `/books/:id` | Удалить книгу | `200 OK` | `404` |

Query-параметры `GET /books`:

- `status` — `planned`, `reading`, `finished` или `dropped`;
- `query` — поиск по названию или автору без учёта регистра;
- `sort` — `title`, `author` или `progress`.

Пример создания книги:

```http
POST {{base_url}}/books?title=Postman
Content-Type: application/json
```

```json
{
  "title": "Изучить Postman",
  "author": "Алексей Иванов",
  "total_pages": 240
}
```

Ответ `201 Created`:

```json
{
  "book_id": 3,
  "message": "Book created successfully",
  "created_at": "2026-12-01T12:00:00.000Z"
}
```

Пример обновления прогресса:

```json
{
  "status": "reading",
  "current_page": 120
}
```

Для книги объёмом 328 страниц API возвращает `progress: 37`: значение вычисляется как `round(120 / 328 × 100)`.

### Reviews

| Метод | Endpoint | Назначение | Успех | Ошибки |
|---|---|---|---|---|
| `PUT` | `/books/:id/review` | Создать или изменить рецензию | `200 OK` | `400`, `404` |
| `GET` | `/books/:id/review` | Получить рецензию | `200 OK` | `404` |
| `DELETE` | `/books/:id/review` | Удалить рецензию | `200 OK` | `404` |

Тело рецензии:

```json
{
  "review_text": "Сильный роман-антиутопия. Особенно впечатлила тема контроля над информацией.",
  "rating": 5
}
```

`rating` может быть `null` или целым числом от 1 до 5. Пустой текст и оценка вне диапазона возвращают `400 Bad Request` с деталями полей.

## 6. Модель книги

| Поле | Тип | Ограничение |
|---|---|---|
| `id` | number | Уникальный идентификатор |
| `title` | string | Непустое название; дубликат возвращает `409` |
| `author` | string | Непустой автор |
| `total_pages` | number | Целое число больше 0 |
| `status` | string | `planned`, `reading`, `finished`, `dropped` |
| `current_page` | number | Целое число от 0 до `total_pages` |
| `progress` | number | Рассчитанный процент от 0 до 100 |
| `created_at` | string | Дата и время ISO 8601 |

## 7. Формат ошибок

```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": {
    "current_page": "Current page must be an integer from 0 to 328"
  }
}
```

Используются коды `AUTH_ERROR`, `VALIDATION_ERROR`, `BOOK_EXISTS`, `BOOK_NOT_FOUND`, `REVIEW_NOT_FOUND` и `NOT_FOUND`.

## 8. Автоматические тесты

Для каждого запроса проверяются HTTP-статус, JSON Content-Type и время ответа. Дополнительно проверяются структура и значения ответов, ошибки валидации, цепочка создания/получения книги, сохранение переменных и вычисление прогресса.

Последняя локальная проверка:

- **20 запросов**;
- **84 assertions**;
- **0 ошибок**;
- **32 Examples**, включая `200`, `201`, `400`, `401`, `404` и `409`.

### Проверка реального Postman Cloud Mock

Коллекция также прогнана через Newman напрямую на развёрнутый облачный Mock Server
(`https://76844f33-1574-474f-ab4e-7e55fdafd0f1.mock.pstmn.io`):

```bash
npx newman run postman/Reading_Tracker_API.postman_collection.json \
  -e postman/Reading_Tracker_Postman_Mock.postman_environment.json
```

Результат: **20 запросов, 84 assertions, 0 ошибок** — идентичен локальному прогону, что
подтверждает корректную работу облачного мока и сопоставление Examples по заголовку
`x-mock-match-request-body`.

### Воспроизведение локально

Требуется Node.js 20 или новее:

```bash
npm ci
npm run test:api
```

Команда автоматически запускает локальный mock на свободном порту, выполняет всю Postman-коллекцию через Newman и останавливает сервер. Отчёты сохраняются в `reports/newman-report.json` и `reports/newman-report.xml`; каталог `reports/` исключён из Git.

Для ручных запросов из Postman к локальному серверу:

```bash
npm run mock
```

Затем выберите Environment **Reading Tracker Local** и запустите коллекцию. Локальный mock сохраняет состояние между запросами, поэтому для повторного независимого прогона перезапустите его либо используйте `npm run test:api`.
