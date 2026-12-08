# Трекер чтения

## Описание проекта

«Трекер чтения» — приложение для ведения персонального списка книг.

Приложение позволяет пользователю добавлять книги в список, отслеживать статус чтения, фиксировать прогресс по текущей книге, оставлять рецензии, искать и фильтровать книги.

## Основные возможности

- добавление книг;
- редактирование информации о книгах;
- удаление книг;
- изменение статуса чтения;
- отслеживание прогресса чтения (страницы/процент);
- добавление и редактирование рецензий;
- поиск книг по названию или автору;
- фильтрация по статусу чтения;
- сортировка книг;
- автоматическое сохранение данных.

## Статусы чтения

Приложение поддерживает следующие статусы:

- Запланировано
- Читаю
- Прочитано
- Брошено

## Документация

Полное техническое задание проекта находится в разделе Wiki:

[Техническое задание](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/Техническое-задание)

## Управление требованиями

Детализация требований и критерии приёмки представлены в разделе Issues.

## Вариант

№7 — Трекер чтения: список книг к прочтению, отслеживание прогресса по текущей книге, рецензии.

<!-- LAB2-PLAN-LINKS:START -->
## План проекта (лабораторная работа №2)

- [План проекта в Wiki](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/%D0%9F%D0%BB%D0%B0%D0%BD-%D0%BF%D1%80%D0%BE%D0%B5%D0%BA%D1%82%D0%B0)
- [Диаграмма Ганта (GitHub Project)](https://github.com/users/alexlol1593-rgb/projects/1/views/2)
<!-- LAB2-PLAN-LINKS:END -->

<!-- LAB3-APP-LINKS:START -->
## Приложение (лабораторная работа №3)

Прототип реализован на HTML/CSS/JS. Запуск: откройте `index.html` в браузере.

- Исходный код: `index.html`, `style.css`, `script.js`
- [Релиз v1.0.0](https://github.com/alexlol1593-rgb/reading-tracker-srs/releases/tag/v1.0.0)
- [Процесс разработки (Wiki)](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/Процесс-разработки)
- [Pull Requests](https://github.com/alexlol1593-rgb/reading-tracker-srs/pulls?q=is%3Apr+is%3Aclosed)
<!-- LAB3-APP-LINKS:END -->

<!-- LAB4-DB:START -->
## База данных (лабораторная работа №4)

Спроектирована нормализованная схема БД до 3NF для SQLite.

- [ER-диаграмма (PNG)](docs/database/er_diagram.png) / [SVG](docs/database/er_diagram.svg)
- [DDL-схема](database/schema.sql)
- [Тестовые данные](database/seed_data.sql)
- [Процесс нормализации](database/normalization.md)
- [Wiki: normalization](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/normalization)
<!-- LAB4-DB:END -->

<!-- LAB5-BEHAVIOR:START -->
## Моделирование поведения (лабораторная работа №5)

Созданы Use Case диаграмма и четыре диаграммы последовательности для ключевых сценариев приложения.

- [Документация и описание сценариев](docs/behavior/README.md)
- [Use Case диаграмма (PNG)](docs/use_case/use_case_diagram.png) / [SVG](docs/use_case/use_case_diagram.svg) / [PlantUML](docs/use_case/use_case_diagram.puml)
- [Добавление книги](docs/behavior/sequence/add_book_sequence.png)
- [Обновление прогресса чтения](docs/behavior/sequence/update_progress_sequence.png)
- [Сохранение рецензии и оценки](docs/behavior/sequence/save_review_sequence.png)
- [Поиск, фильтрация и сортировка](docs/behavior/sequence/search_filter_sort_sequence.png)
- [Wiki: моделирование поведения](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/behavior-modeling)
<!-- LAB5-BEHAVIOR:END -->

<!-- LAB6-API-TESTING:START -->
## Тестирование API (лабораторная работа №6)

Подготовлена Postman-коллекция для REST API «Трекера чтения»: 20 запросов, 32 Examples и автоматические JavaScript-тесты. Локальный Newman-прогон: **84 assertions, 0 ошибок**. Коллекция развёрнута как реальный **Postman Cloud Mock Server** и проверена Newman напрямую через облако: **20 запросов, 84 assertions, 0 ошибок**.

- Postman Cloud Mock: `https://76844f33-1574-474f-ab4e-7e55fdafd0f1.mock.pstmn.io`
- [Документация API и инструкции](docs/api/README.md)
- [Postman Collection v2.1](postman/Reading_Tracker_API.postman_collection.json)
- [Environment для Postman Cloud Mock](postman/Reading_Tracker_Postman_Mock.postman_environment.json)
- [Environment для локального mock](postman/Reading_Tracker_Local.postman_environment.json)
- [Локальный mock server](api/mock-server.js)
- Запуск автоматической проверки: `npm ci && npm run test:api`
- [Wiki: тестирование API](https://github.com/alexlol1593-rgb/reading-tracker-srs/wiki/api-testing)
<!-- LAB6-API-TESTING:END -->
