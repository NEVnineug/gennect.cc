# gennect.cc

Лендинг Gennect: платформа автоматизації TikTok і YouTube Shorts.

## Структура

```
index.html, en/index.html   готові сторінки (генеруються, не редагувати вручну)
css/site.css                стилі
js/site.js                  шапка, меню, калькулятор, кейси, форми заявки, модалки
js/demos.js                 інтерактивні демо-попапи (кнопки «Протестувати»)
src/content/uk.mjs, en.mjs  усі тексти сторінки й попапів (UA / EN)
src/render.mjs              шаблон сторінки
src/build.mjs               збірка
assets/                     логотип, шрифти, відео, скріни кейсів, OG-картинки
```

## Робота

```bash
npm run build   # перезбирає index.html і en/index.html з src/
npm run serve   # локальний сервер на http://localhost:8080
```

Тексти змінюються в `src/content/*.mjs`, потім `npm run build`. Залежностей немає, потрібен лише Node 18+.

## Демо-попапи

Кожна кнопка з `data-demo-open="<id>"` відкриває покрокове демо модуля:
`hub` (вибір модуля), `content`, `autopost`, `analytics`, `health`, `profile`.
Кроки описані в `js/demos.js` (об'єкт `MODULES`), тексти — у `demo.<id>` у файлах контенту.
Останній крок кожного демо — форма заявки.

## Заявки

Усі форми шлють `POST https://app.gennect.cc/api/leads` з полями
`name`, `email`, `contact`, `lang`, `selectedOffer` (як і раніше). У `selectedOffer`
передається контекст: з якого демо/пакета прийшла заявка і що користувач обрав.
