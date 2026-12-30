## Документ и метаданные

HTML-документ — это дерево элементов с одним корнем `<html>`. Браузер разбирает разметку в DOM, поэтому порядок, вложенность и атрибуты влияют не только на вид, но и на поведение, доступность и индексацию.

### Как выглядит базовая структура HTML страницы?

Минимальная современная страница:

```html
<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Моя первая страница</title>
  </head>
  <body>
    <h1>Привет, мир!</h1>
  </body>
</html>
```

- `<!DOCTYPE html>` включает стандартный режим рендеринга.
- `lang` на `<html>` нужен экранным читалкам, переносам слов и проверке орфографии. Если часть текста на другом языке, язык ставят на конкретном элементе: `<span lang="en">deploy</span>`.
- `<meta charset>` должен идти первым, чтобы браузер не переключал кодировку после начала разбора.
- `<title>` — обязательный элемент `<head>`; он же используется как заголовок вкладки и в результатах поиска.

`<head>` и `<body>` можно опустить в разметке, но браузер всё равно создаст их в DOM. Явно писать их полезнее: код читается одинаково для человека и для инструментов.

### Что такое DOCTYPE и зачем он нужен?

`<!DOCTYPE html>` — это не тег, а инструкция перед корневым элементом. Она сообщает браузеру, что документ нужно обрабатывать по современному стандарту, а не в *quirks mode* — режиме совместимости с очень старыми страницами.

В quirks mode браузер иначе считает ширину блоков, иначе обрабатывает таблицы и некоторые свойства. Без DOCTYPE страница может «поехать», даже если CSS корректный.

```html
<!DOCTYPE html>
<html lang="ru">
  ...
</html>
```

Длинные формы вида `<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01//EN" ...>` — история. В HTML Living Standard существует только `<!DOCTYPE html>`; регистр не важен, но принято писать заглавными.

### Для чего нужен тег `<head>`?

`<head>` — контейнер метаданных документа. Его содержимое не отображается на странице, но влияет на то, как браузер загружает и показывает документ.

Что обычно лежит внутри:

```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Каталог курсов</title>
  <meta name="description" content="Курсы по фронтенду и не только">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css">
  <script type="module" src="/app.js"></script>
</head>
```

`<head>` также содержит `<base>`, `<style>`, `<link>` для шрифтов и preload, социальные метатеги (`og:title`), `<noscript>` и служебные `<meta>`. Скрипты в `<head>` без `defer`/`async` блокируют разбор HTML — об этом ниже.

### Что такое мета-теги?

`<meta>` — пустой элемент, который передаёт машиночитаемую информацию о документе. Метаданные не видны пользователю, но используются браузером и краулерами.

Основные группы:

```html
<!-- кодировка -->
<meta charset="UTF-8">

<!-- адаптивность -->
<meta name="viewport" content="width=device-width, initial-scale=1">

<!-- описание для поисковой выдачи и соцсетей -->
<meta name="description" content="Практический курс по React">
<meta property="og:title" content="React Frontend Developer">
<meta property="og:image" content="https://example.com/cover.png">

<!-- поведение краулера -->
<meta name="robots" content="index, follow">

<!-- цвет интерфейса браузера -->
<meta name="theme-color" content="#2563eb" media="(prefers-color-scheme: light)">
```

Важно:

- `<meta name="keywords">` современные поисковики игнорируют; это наследие 2000-х.
- `description` не является прямым фактором ранжирования, но влияет на кликабельность сниппета. Оптимально — 140–160 символов.
- `og:*` и `twitter:*` читают социальные сети и мессенджеры, а не поисковики.
- Один и тот же документ может иметь несколько `<meta>`, если у них разные `name`/`property` или разные условия `media`.

### Что делают метатеги `<meta charset="UTF-8">`, `<meta viewport>`, `<meta http-equiv>`?

**`<meta charset="UTF-8">`** задаёт кодировку. Браузер должен встретить её в первых 1024 байтах документа, иначе может начать разбор с другой кодировкой и показать «кракозябры». UTF-8 покрывает все современные языки, поэтому других кодировок в новых проектах не нужно.

**`<meta name="viewport">`** управляет layout viewport на мобильных устройствах:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

Без него мобильный браузер отрисует страницу в виртуальном окне шириной около 980px и уменьшит её. `width=device-width` приравнивает layout viewport к ширине экрана, `initial-scale=1` задаёт начальный масштаб.

Не добавляйте `user-scalable=no` и `maximum-scale=1`: это запрещает зум и нарушает WCAG 1.4.4. Пользователь должен иметь возможность увеличить текст.

**`<meta http-equiv>`** имитирует HTTP-заголовок. Реально полезны немногие:

```html
<!-- обновление/редирект; для редиректа лучше HTTP 3xx -->
<meta http-equiv="refresh" content="30">

<!-- политика безопасности контента, если нет возможности задать заголовок -->
<meta http-equiv="Content-Security-Policy" content="default-src 'self'">
```

`http-equiv="X-UA-Compatible" content="IE=edge"` — мёртвая практика: современный Edge работает на Chromium и этот тег игнорирует. `cache-control` через `<meta>` тоже ненадёжен: кешированием управляют HTTP-заголовки.

## Элементы и атрибуты

### Что такое атрибут в html?

Атрибут — пара «имя — значение» в открывающем теге, которая настраивает элемент:

```html
<a href="/catalog" target="_blank" rel="noopener">Каталог</a>
```

- Имена атрибутов регистронезависимы (`HREF` = `href`), значения — обычно регистрозависимы.
- Значение можно не заключать в кавычки, только если в нём нет пробелов и специальных символов. На практике кавычки ставят всегда.
- **Логические атрибуты** (`disabled`, `required`, `checked`, `hidden`, `open`) работают по факту присутствия. `disabled="false"` всё равно отключает элемент.
- Часть атрибутов глобальные (`id`, `class`, `style`, `lang`, `dir`, `hidden`, `tabindex`, `data-*`), часть — специфичные для элемента (`href`, `src`, `alt`, `type`).

Атрибут и DOM-свойство — не одно и то же. `input.value` — текущее значение в поле, а атрибут `value` — значение по умолчанию. `checked` атрибут задаёт начальное состояние, `element.checked` — текущее.

Атрибуты не «влияют на внешний вид» сами по себе: на вид влияют CSS и встроенное поведение элемента. Но атрибуты меняют семантику и поведение — `type="email"` включает валидацию и правильную клавиатуру, `alt` даёт текстовую альтернативу.

### Для чего нужны data-атрибуты?

`data-*` — способ хранить собственные данные в разметке, не изобретая нестандартные атрибуты:

```html
<button data-user-id="12345" data-role="admin">Профиль</button>
```

В JavaScript они доступны через `dataset`. Имена преобразуются в camelCase:

```js
const button = document.querySelector("[data-user-id]");
console.log(button.dataset.userId); // "12345"
console.log(button.dataset.role);   // "admin"

button.dataset.role = "editor"; // установит data-role="editor"
```

Правила использования:

- Значения всегда строки. Числа и объекты нужно сериализовать (`JSON.stringify`) и разбирать вручную.
- `data-*` — для данных и JS-хуков, а не для замены семантических классов. Если элемент уже имеет смысл (`<button>`), не добавляйте `data-button`.
- Не храните в `data-*` секреты и персональные данные: они видны в DOM, в devtools и в сохранённой странице.
- CSS тоже может читать атрибуты: `[data-state="open"]`, `[data-role^="super"]`, `[data-role*="manager"]`, `content: attr(data-role)`.

Селекторы по `data-*` удобны для состояний компонентов (`data-state="open|closed"`), но не стоит строить на них всю стилизацию, если есть классы или нативные псевдоклассы (`:checked`, `:open`, `[aria-expanded="true"]`).

### С помощью каких тегов можно сверстать таблицу?

Таблица — это табличные данные, а не способ разложить страницу на колонки.

```html
<table>
  <caption>Продажи по кварталам</caption>
  <colgroup>
    <col span="2">
    <col class="numbers">
  </colgroup>
  <thead>
    <tr>
      <th scope="col">Квартал</th>
      <th scope="col">Регион</th>
      <th scope="col">Выручка</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Q1</th>
      <td>Москва</td>
      <td>1 200 000 ₽</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">Итого</th>
      <td></td>
      <td>1 200 000 ₽</td>
    </tr>
  </tfoot>
</table>
```

- `<caption>` — подпись таблицы; её читают экранные читалки.
- `<thead>`, `<tbody>`, `<tfoot>` — смысловые секции. `<tbody>` браузер создаёт автоматически, если его нет.
- `<th scope="col">` и `<th scope="row">` связывают заголовки с ячейками. Для сложных таблиц используют `headers` и `id`.
- `<colgroup>`/`<col>` задают стили колонок, но не ячейки.
- `border-collapse: collapse` и `border-spacing` управляют рамками.

Для раскладки таблицы не нужны: используйте Grid или Flexbox. Если таблица всё же используется как layout (например, в письмах), добавьте `role="presentation"`, чтобы убрать табличную семантику.

### Какие есть виды списков в HTML?

Три основных типа:

```html
<!-- маркированный: порядок не важен -->
<ul>
  <li>React</li>
  <li>TypeScript</li>
</ul>

<!-- нумерованный: порядок важен -->
<ol start="3" reversed>
  <li>Проверить сборку</li>
  <li>Запустить тесты</li>
  <li>Задеплоить</li>
</ol>

<!-- список определений -->
<dl>
  <dt>HTML</dt>
  <dd>Язык гипертекстовой разметки</dd>
  <dt>CSS</dt>
  <dd>Каскадные таблицы стилей</dd>
</dl>
```

- `<ol>` поддерживает `start`, `reversed`, `type` (`1`, `a`, `A`, `i`, `I`). Но `type` — презентационный атрибут; в CSS используют `list-style-type`.
- `<ul>` и `<ol>` могут быть вложены друг в друга, но только внутри `<li>`.
- `<dl>` — не только «словарь»: подходит для пар «метка — значение», FAQ, метаданных. У одного `<dt>` может быть несколько `<dd>`.
- Пункты списка можно стилизовать через `::marker` и `list-style`.

Списки — готовая семантика: экранные читалки сообщают количество элементов и позволяют перемещаться по ним. Не заменяйте их набором `<div>` с маркерами.

## Ссылки и специальные URL

### Какой тег используется для создания ссылок в HTML?

Гиперссылку создаёт `<a>` с атрибутом `href`:

```html
<a href="https://example.com">Посетить Example</a>
```

Основные атрибуты:

- `href` — URL. Может быть абсолютным, относительным, якорем (`#section`), `mailto:`, `tel:`.
- `target` — где открыть (`_self` по умолчанию, `_blank`, `_parent`, `_top`, имя фрейма).
- `rel` — отношение к цели: `noopener`, `noreferrer`, `nofollow`, `sponsored`, `ugc`.
- `download` — подсказка браузеру скачать ресурс; работает только для same-origin или с корректным CORS.
- `hreflang`, `type`, `referrerpolicy`.

```html
<a href="/docs" hreflang="ru">Документация</a>
<a href="#pricing">К ценам</a>
<a href="/report.pdf" download="report.pdf">Скачать отчёт</a>
```

Правила:

- Ссылка ведёт на другой ресурс или место в документе. Кнопка выполняет действие. `<a>` без `href` — не ссылка: она не фокусируется с клавиатуры и не имеет роли link. Для действия используйте `<button>`.
- `<a href="javascript:void(0)">` — антипаттерн: ломает клавиатуру, контекстное меню и SEO.
- Ссылка должна иметь понятный текст. «Читать далее» без контекста плохо для экранных читалок; добавьте `aria-label` или скрытый текст.

### Как можно создать телефонную ссылку?

Используется схема `tel:`:

```html
<a href="tel:+79991234567">+7 999 123-45-67</a>
```

Номер лучше указывать в формате E.164: `+` и код страны, без пробелов, дефисов и скобок. Тогда устройство однозначно распознает его.

```html
<!-- с добавочным номером -->
<a href="tel:+74951234567;ext=42">Позвонить в офис</a>
```

Особенности:

- На смартфоне ссылка открывает приложение звонков; на десктопе может ничего не делать или предложить выбрать приложение.
- Всегда показывайте номер текстом — если звонок недоступен, пользователь хотя бы сможет переписать его.
- `tel:` не отправляет данные и не требует разрешений, но клик пользователя — это действие, которое стоит делать явным.

### Что нужно сделать, чтобы отправить почту в HTML?

Базовая ссылка использует схему `mailto:`:

```html
<a href="mailto:example@email.com">Написать письмо</a>
```

Можно задать тему, тело, копию и скрытую копию:

```html
<a
  href="mailto:example@email.com?cc=manager@example.com&subject=%D0%92%D0%BE%D0%BF%D1%80%D0%BE%D1%81&body=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5%21"
>
  Задать вопрос
</a>
```

Параметры нужно кодировать через `encodeURIComponent`: пробелы — `%20`, кириллица — UTF-8 percent-encoding, `&` внутри значения — `%26`.

```js
const subject = encodeURIComponent("Вопрос по заказу");
const body = encodeURIComponent("Здравствуйте!\n\nМне нужна помощь.");
location.href = `mailto:example@email.com?subject=${subject}&body=${body}`;
```

Ограничения:

- Нужен настроенный почтовый клиент. В веб-почте ссылка может открыть выбор приложения или ничего.
- Длина URL ограничена, вложения так не прикрепить.
- Для реальной отправки с сайта нужен backend или почтовый сервис (SMTP/API). `mailto:` — только удобный черновик.

### Как изменить стандартное поведение тега `<a>`, так чтобы ссылка открывалась в новой вкладке?

Добавить `target="_blank"`:

```html
<a href="https://example.com" target="_blank" rel="noopener">
  Открыть в новой вкладке
</a>
```

Современные браузеры неявно добавляют `noopener` для `target="_blank"`, поэтому новая страница не получает доступ к `window.opener`. Но явный `rel="noopener"` полезен для старых браузеров и для читаемости.

`rel="noreferrer"` дополнительно скрывает заголовок `Referer` и тоже подразумевает `noopener`:

```html
<a href="https://example.com" target="_blank" rel="noopener noreferrer">
  Открыть безопасно
</a>
```

Практические правила:

- Не открывайте в новой вкладке каждую внешнюю ссылку без причины: это ломает ожидания пользователя и кнопку «Назад».
- Если новая вкладка нужна, предупредите об этом — иконкой и текстом для экранных читалок.
- Для внутренней навигации `target="_blank"` почти всегда ошибка.
- `window.open()` без `noopener` в третьем аргументе (`"noopener"`) даёт новой странице `window.opener`; не используйте его для обычных ссылок.

## Подключение ресурсов и кода

### Для чего используется тег `<link>`?

`<link>` связывает документ с внешним ресурсом. Чаще всего — со стилями:

```html
<link rel="stylesheet" href="/styles.css">
```

Другие частые применения:

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="canonical" href="https://example.com/catalog">
<link rel="alternate" hreflang="en" href="https://example.com/en/catalog">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.example.com" crossorigin>
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/app.js">
```

- `rel` задаёт тип связи, `href` — адрес.
- `preload` сообщает о критичном ресурсе, `preconnect` заранее устанавливает соединение, `dns-prefetch` — только DNS.
- `as` обязателен для `preload`: без него браузер не применит предзагрузку.
- `media` позволяет подключать стили условно: `<link rel="stylesheet" href="print.css" media="print">`.

`<link>` не отображается на странице. В отличие от `<a>`, он не создаёт навигацию для пользователя.

### Какие есть виды подключения JavaScript к HTML?

1. **Внешний модуль** — основной способ в современном фронтенде:

```html
<script type="module" src="/app.js"></script>
```

`type="module"` включает строгий режим, собственную область видимости, `import`/`export` и отложенное выполнение (как `defer`).

2. **Внешний классический скрипт**:

```html
<script src="/analytics.js" defer></script>
```

3. **Встроенный скрипт**:

```html
<script>
  window.__APP_CONFIG__ = { apiUrl: "/api" };
</script>
```

4. **Обработчик события в атрибуте**:

```html
<button onclick="alert('Hello!')">Нажми меня</button>
```

Так делать не стоит: логика смешивается с разметкой, обработчик выполняется в глобальной области, его сложно отлаживать и невозможно нормально переиспользовать. Используйте `addEventListener`:

```js
document.querySelector("#my-button").addEventListener("click", () => {
  console.log("clicked");
});
```

5. **Динамический импорт** — для ленивой загрузки:

```js
const { Chart } = await import("./chart.js");
```

6. **`javascript:` URL** — устаревший и небезопасный способ; не используйте.

Для production предпочтительны внешние модули: их можно кешировать, собирать бандлером и подключать с `defer`/`async`. Встроенные скрипты оставляйте для критичных настроек и загрузчика аналитики.

### Зачем для тега `<script>` добавляют атрибуты async и defer?

Оба атрибута позволяют скачивать скрипт параллельно с разбором HTML, не блокируя парсер. Разница — в моменте выполнения и порядке.

| Атрибут | Загрузка | Выполнение | Порядок |
| --- | --- | --- | --- |
| без атрибутов | блокирует парсер | сразу после загрузки | как в документе |
| `async` | параллельно | сразу после загрузки, до окончания парсинга | не гарантирован |
| `defer` | параллельно | после разбора документа, до `DOMContentLoaded` | как в документе |

```html
<script async src="https://analytics.example.com/script.js"></script>
<script defer src="/app.js"></script>
```

- `async` подходит независимым скриптам: аналитика, реклама, виджеты. Они не должны зависеть от DOM и от других скриптов.
- `defer` подходит коду, которому нужен готовый DOM: он выполнится после разбора, в порядке подключения.
- Модульные скрипты (`type="module"`) по умолчанию ведут себя как `defer`. `async` на модуле тоже работает.
- `async` и `defer` игнорируются у встроенных скриптов без `src`.
- `DOMContentLoaded` не ждёт `async`-скрипты, но ждёт `defer`.

### Для чего нужен тег `<noscript>`?

`<noscript>` показывает содержимое, если JavaScript отключён или не поддерживается:

```html
<noscript>
  <p>Для работы приложения включите JavaScript.</p>
</noscript>
```

Особенности:

- В `<head>` внутри `<noscript>` разрешены только `<link>`, `<style>`, `<meta>`.
- В `<body>` можно размещать обычную разметку.
- `<noscript>` не помогает, если скрипт упал с ошибкой или не загрузился: он реагирует именно на отключённый/неподдерживаемый JS.
- Для SPA это скорее сообщение, чем полноценный fallback. Если контент должен быть доступен без JS, используйте серверный рендеринг или статическую разметку.

`<noscript>` — не средство доступности. Экранные читалки работают с DOM и не «видят» `<noscript>` как особый случай.

## Интерактивность, формы и совместимость

### Как работает элемент `<dialog>` и API для управления модальными окнами? Какие особенности его использования?

`<dialog>` — нативный элемент диалога с встроенной модальностью, фокус-ловушкой и `::backdrop`.

```html
<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Удалить файл?</h2>
  <p>Действие нельзя отменить.</p>
  <form method="dialog">
    <button value="cancel">Отмена</button>
    <button value="delete">Удалить</button>
  </form>
</dialog>

<button id="open">Удалить</button>

<script>
  const dialog = document.querySelector("#confirm");
  const openButton = document.querySelector("#open");

  openButton.addEventListener("click", () => dialog.showModal());

  dialog.addEventListener("close", () => {
    console.log(dialog.returnValue); // "cancel" | "delete" | ""
    openButton.focus();
  });
</script>
```

Ключевые методы и поведение:

- `showModal()` — модальный режим: фон становится `inert`, фокус не выходит за пределы диалога, появляется `::backdrop`.
- `show()` — немодальный диалог; фон остаётся интерактивным.
- `close(value)` — закрывает и записывает `returnValue`. Форма с `method="dialog"` закрывает диалог кнопкой и передаёт её `value`.
- `cancel` — событие при Escape; его можно отменить через `event.preventDefault()`.
- `close` — событие после закрытия.
- `autofocus` внутри диалога задаёт начальный фокус; иначе браузер фокусирует первый интерактивный элемент.
- `::backdrop` стилизует затемнение.
- `closedby="any | closerequest | none"` — новый атрибут, управляющий закрытием по клику вне и по Escape; поддержка ещё выравнивается, проверяйте через `@supports`/feature detection.

```css
dialog::backdrop {
  background: rgb(0 0 0 / 0.5);
  backdrop-filter: blur(2px);
}
```

Что важно помнить:

- `dialog` не блокирует скролл страницы автоматически. Если нужно, добавьте `overflow: hidden` на `body` и снимите при закрытии.
- Вложенные модальные диалоги работают, но фокус-менеджмент усложняется; лучше избегать.
- Для немодальных подсказок, меню и тултипов используйте атрибут `popover` и `popovertarget`, а не `dialog`.
- Возвращайте фокус на элемент, который открыл диалог, — это ожидаемое поведение для клавиатуры.

### Как работают форматы ввода и валидация данных в HTML5? В чем различие между встроенной и кастомной валидацией?

Встроенная валидация работает без JavaScript. Тип поля и атрибуты задают ограничения:

```html
<form>
  <label>
    Email
    <input type="email" name="email" autocomplete="email" required>
  </label>

  <label>
    Сайт
    <input type="url" name="site" placeholder="https://example.com">
  </label>

  <label>
    Возраст
    <input type="number" name="age" min="18" max="120" step="1" required>
  </label>

  <label>
    Промокод
    <input type="text" name="promo" pattern="[A-Z]{2}-\d{4}" title="Например, AB-1234">
  </label>

  <button type="submit">Отправить</button>
</form>
```

Что даёт HTML:

- `type` выбирает клавиатуру, формат и базовую проверку: `email`, `url`, `number`, `date`, `time`, `tel`, `password`, `search`.
- `required`, `min`, `max`, `step`, `minlength`, `maxlength`, `pattern` описывают ограничения.
- `type="tel"` **не** проверяет формат телефона — только подсказывает клавиатуру. Для формата нужен `pattern` или JS.
- `pattern` автоматически якорится (`^...$`), а в современных браузерах компилируется с флагом `v`; некоторые символы нужно экранировать.
- `inputmode` управляет экранной клавиатурой, `autocomplete` помогает автозаполнению, `enterkeyhint` меняет подпись Enter.
- Браузер показывает свои сообщения об ошибках и подсвечивает поля через `:invalid`, `:user-invalid`, `:valid`.

Встроенная валидация:

- бесплатна и работает до загрузки JS;
- даёт базовые сообщения и доступность «из коробки»;
- ограничена по логике: не проверит совпадение паролей или занятость email.

Кастомная валидация использует Constraint Validation API:

```html
<form id="signup" novalidate>
  <label>
    Пароль
    <input type="password" name="password" required minlength="8">
  </label>
  <label>
    Повторите пароль
    <input type="password" name="confirm" required>
  </label>
  <button type="submit">Зарегистрироваться</button>
</form>

<script>
  const form = document.querySelector("#signup");
  const confirm = form.elements.confirm;

  form.addEventListener("submit", (event) => {
    if (form.elements.password.value !== confirm.value) {
      event.preventDefault();
      confirm.setCustomValidity("Пароли не совпадают");
      confirm.reportValidity();
    }
  });

  confirm.addEventListener("input", () => {
    confirm.setCustomValidity("");
  });
</script>
```

- `novalidate` отключает автоматическую проверку при submit, чтобы показать свои сообщения.
- `checkValidity()` возвращает `false` и запускает событие `invalid`; `reportValidity()` ещё и показывает сообщение.
- `setCustomValidity(message)` задаёт ошибку; пустая строка сбрасывает её.
- `validity` содержит флаги (`valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`, `rangeUnderflow`, `customError`).

Главное правило: **серверная валидация обязательна всегда**. Клиентскую можно обойти через devtools, curl или отключённый JS. HTML-валидация — это UX, а не безопасность.

### Что такое Progressive Enhancement и Graceful Degradation? Как HTML может поддерживать оба подхода?

**Progressive Enhancement** — строим базовый рабочий опыт на простых технологиях, затем добавляем улучшения там, где браузер их поддерживает.

**Graceful Degradation** — строим современную версию, а для старых окружений предусматриваем упрощённый режим.

На практике PE надёжнее: если JS не загрузился, страница всё равно читается и форма отправляется.

```html
<!-- базовая ссылка работает без JS -->
<a href="/catalog">Каталог</a>

<!-- улучшение: перехватываем клик и делаем клиентскую навигацию -->
<script type="module">
  document.querySelector("a[href='/catalog']")?.addEventListener("click", (event) => {
    if (!window.fetch) return; // пусть браузер перейдёт по ссылке
    event.preventDefault();
    // ... загрузка и рендер
  });
</script>
```

HTML поддерживает оба подхода:

- `<a href>` работает без JS, а JS может улучшить навигацию.
- `<form action method>` отправляется без JS, а JS может отправить его через `fetch`.
- `<picture>` и `<srcset>` дают fallback по формату и размеру.
- `<video>`/`<audio>` показывают вложенный текст, если воспроизведение недоступно.
- `<noscript>` объясняет, что нужно включить JS.
- `<details>/<summary>` дают раскрывающийся блок без скриптов.
- `<dialog>` и `popover` постепенно заменяют самописные модалки.

Современный PE — это не «полифиллы для IE», а feature detection:

```js
if ("showModal" in HTMLDialogElement.prototype) {
  dialog.showModal();
} else {
  dialog.setAttribute("open", "");
}
```

```css
@supports (container-type: inline-size) {
  .card { container-type: inline-size; }
}
```

Проверяйте возможность, а не браузер по User-Agent. Полифиллы подключайте только под конкретную задачу и с fallback.

### Как работают fallback-механизмы в HTML5 для старых браузеров и какие техники следует применять для кроссбраузерной совместимости?

Fallback — это запасной вариант, который срабатывает, если основная возможность недоступна.

```html
<picture>
  <source srcset="photo.avif" type="image/avif">
  <source srcset="photo.webp" type="image/webp">
  <img src="photo.jpg" alt="Рабочее место разработчика" width="800" height="600">
</picture>

<video controls poster="preview.jpg">
  <source src="video.webm" type="video/webm">
  <source src="video.mp4" type="video/mp4">
  <p>Ваш браузер не поддерживает видео. <a href="video.mp4">Скачать файл</a>.</p>
</video>
```

Что реально работает сегодня:

- Вложенный контент `<video>`/`<audio>`/`<object>` — показывается, если элемент или источники не поддержаны.
- `<picture>` с `type` и `<source>` — выбор формата.
- `srcset`/`sizes` — выбор размера.
- `<noscript>` — сообщение при отключённом JS.
- `@supports` и `CSS.supports()` — проверка CSS-возможностей.
- Feature detection в JS — проверка API.
- `nomodule` — скрипт для старых браузеров, которые не понимают модули (исторический приём; сегодня почти не нужен).

Что устарело:

- Flash/Silverlight-вставки и `<object>` с `video.swf` — не нужны.
- Условные комментарии `<!--[if IE]>...<![endif]-->` — IE мёртв, современные браузеры их игнорируют.
- `Modernizr` как обязательная зависимость — сегодня дешевле проверить конкретное API.
- Префиксы «на всякий случай» — используйте Autoprefixer по browserslist.

Стратегия совместимости: определите поддерживаемые браузеры, опирайтесь на Baseline/Can I Use, добавляйте fallback для критичных функций и не тащите полифиллы для функций, которые вам не нужны.

### Что такое HTML Imports и почему они были отклонены стандартом? Какие современные альтернативы существуют для организации модулей?

HTML Imports — экспериментальная технология Web Components, позволявшая подключать HTML-файлы:

```html
<link rel="import" href="/components/user-card.html">
```

Идея была в том, чтобы один файл содержал разметку, стили и скрипт компонента. Chrome поддерживал это с 2014 года, другие браузеры — нет. В 2019 году поддержку удалили из Chrome 73; стандарт так и не стал кроссбраузерным.

Причины отказа:

- Дублирование возможностей ES-модулей.
- Проблемы с кешированием, порядком загрузки и областью видимости.
- Отсутствие поддержки в Safari и Firefox.
- Сложность композиции и инструментов сборки.

Современные альтернативы:

- **ES-модули** — `import`/`export`, динамический `import()`, import maps.
- **Бандлеры** — Vite, esbuild, Rollup, Webpack собирают граф модулей.
- **Web Components** — `<template>`, Shadow DOM, Custom Elements; декларативный Shadow DOM через `<template shadowrootmode="open">`.
- **Фреймворки** — React/Vue/Svelte-компоненты как единица переиспользования.
- **HTML partials на сервере** — SSI, шаблонизаторы, server components.

Если встретите `<link rel="import">` в старом коде, это признак легаси-проекта: переносите компонент на ES-модули или фреймворк.
