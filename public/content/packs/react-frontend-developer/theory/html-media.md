## Изображения и адаптивная графика

Изображение — самый тяжёлый ресурс на большинстве страниц. Современный подход: отдавать браузеру несколько вариантов и позволять ему выбрать формат, размер и кадр под конкретный экран.

### Что за тег `<picture>`? Чем он отличается от тега `<img>`?

`<picture>` — контейнер, который позволяет указать несколько источников изображения. Сам он ничего не рисует: внутри обязателен `<img>`, который и отображается.

```html
<picture>
  <source srcset="hero.avif" type="image/avif">
  <source srcset="hero.webp" type="image/webp">
  <img src="hero.jpg" alt="Команда на конференции" width="1200" height="600">
</picture>
```

Браузер проходит `<source>` сверху вниз и выбирает первый подходящий по `type` и `media`. Если ни один не подошёл, используется `<img>`.

Два основных сценария:

**1. Формат.** Браузер берёт AVIF, если умеет, иначе WebP, иначе JPEG. Это экономит трафик без JS.

**2. Art direction.** Для узкого экрана нужен другой кадр, а не просто уменьшенная копия:

```html
<picture>
  <source media="(min-width: 900px)" srcset="hero-wide.avif 1600w, hero-wide-800.avif 800w" sizes="100vw">
  <source media="(max-width: 899px)" srcset="hero-tall.avif 800w" sizes="100vw">
  <img src="hero-wide.jpg" alt="Рабочее место разработчика" width="1600" height="900">
</picture>
```

Отличия от `<img>`:

- `<img>` с `srcset`/`sizes` — выбор **разрешения** одного и того же изображения.
- `<picture>` — выбор **другого ресурса**: формата или кадра.
- `alt`, `width`, `height`, `loading`, `fetchpriority` ставятся на `<img>`, а не на `<source>`.
- `<picture>` не заменяет `<img>` и не работает без него.

### Как использовать атрибут srcset с тегом `<img>`?

`srcset` перечисляет варианты изображения, а `sizes` сообщает браузеру, какую ширину займёт картинка на странице.

```html
<img
  src="photo-800.jpg"
  srcset="
    photo-480.jpg 480w,
    photo-800.jpg 800w,
    photo-1200.jpg 1200w,
    photo-1600.jpg 1600w
  "
  sizes="(max-width: 600px) 100vw, (max-width: 1200px) 50vw, 600px"
  alt="Собака бежит по пляжу"
  width="1600"
  height="1067"
  loading="lazy"
  decoding="async"
>
```

Как это работает:

- `480w` — дескриптор ширины: реальная ширина файла в пикселях.
- `sizes` — сколько места изображение займёт при разных условиях. Браузер умножает ширину слота на DPR и выбирает ближайший подходящий файл.
- Если `sizes` не указан, по умолчанию считается `100vw`.
- `src` — запасной вариант для браузеров без поддержки `srcset`. При наличии `srcset` с дескрипторами ширины он формально не обязателен, но оставлять его — хорошая практика для совместимости и SEO.
- `width` и `height` задают соотношение сторон и предотвращают сдвиг layout (CLS).
- `loading="lazy"` откладывает загрузку за пределами экрана. Не ставьте его на LCP-изображение: для него полезнее `fetchpriority="high"`.
- `decoding="async"` не блокирует рендер, но не гарантирует порядок декодирования.

Можно использовать дескрипторы плотности вместо ширины:

```html
<img src="logo.png" srcset="logo.png 1x, logo@2x.png 2x" alt="Логотип" width="120" height="40">
```

Для retina-логотипов это нормально; для контентных фото `w` + `sizes` точнее.

### Что такое атрибут alt у тега `<img>` и почему он важен?

`alt` — текстовая альтернатива изображению. Она нужна, когда картинка не загрузилась, и является основным способом передать её смысл screen reader.

```html
<!-- информативное изображение -->
<img src="chart.png" alt="Выручка выросла с 1,2 до 1,8 млн рублей за квартал" width="640" height="360">

<!-- декоративное: пустой alt, чтобы screen reader пропустил -->
<img src="divider.svg" alt="">

<!-- изображение-ссылка: alt описывает назначение ссылки -->
<a href="/catalog">
  <img src="catalog-icon.svg" alt="Перейти в каталог">
</a>
```

Правила:

- `alt=""` — для декоративных изображений. Именно пустой, а не отсутствующий: отсутствие `alt` заставит screen reader прочитать имя файла.
- Не начинайте с «изображение» или «картинка»: роль уже сообщается.
- Не дублируйте подпись, если рядом есть `<figcaption>`; лучше дополните её.
- Для сложных графиков и схем краткий `alt` + подробное описание рядом или в `<figcaption>`.
- Для SVG внутри HTML используйте `<title>` и `role="img"`, либо `aria-label`.

`alt` также помогает поисковикам понять изображение, но это побочный эффект, а не повод пихать ключевые слова. Спам в `alt` ухудшает доступность и может считаться манипуляцией.

### Какие преимущества и недостатки использования SVG вместо растровой графики в веб-дизайне?

SVG — векторный формат на основе XML. Растровые форматы (JPEG, PNG, WebP, AVIF) хранят пиксели.

**Преимущества SVG:**

- масштабируется без потери качества на любом DPR;
- обычно меньше для иконок, логотипов, схем;
- стилизуется через CSS (`fill`, `stroke`, `currentColor`);
- анимируется через CSS/JS;
- текст внутри остаётся текстом: его можно выделить, перевести, проиндексировать;
- хорошо подходит для диаграмм и иллюстраций.

**Недостатки:**

- не подходит для фотографий;
- сложные SVG с фильтрами, масками и тысячами путей могут тормозить;
- при инлайне увеличивает HTML и может конфликтовать со стилями;
- требует аккуратной оптимизации (SVGO);
- при вставке недоверенного SVG есть риск XSS;
- внешний SVG в `<img>` нельзя стилизовать извне.

Практика:

- иконки — SVG-спрайт или инлайн, если нужен `currentColor`;
- фото — AVIF/WebP с fallback;
- диаграммы — SVG, если важны доступность и масштабирование; Canvas — если точек очень много;
- логотип — SVG, но проверьте, что он читаем в обеих темах.

## SVG и Canvas

### Что такое SVG?

SVG (Scalable Vector Graphics) — формат векторной графики на основе XML. Изображение описывается геометрией: линиями, кривыми, фигурами, текстом, а не пикселями.

```html
<svg viewBox="0 0 24 24" width="24" height="24" role="img" aria-labelledby="icon-title">
  <title id="icon-title">Настройки</title>
  <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" fill="currentColor" />
</svg>
```

Ключевые понятия:

- `viewBox` задаёт систему координат и соотношение сторон; без него масштабирование работает иначе.
- `width`/`height` задают размер на странице, `viewBox` — внутреннюю геометрию.
- `fill`, `stroke`, `stroke-width`, `opacity` — презентационные атрибуты, которые можно переопределить в CSS.
- `currentColor` наследует цвет текста — удобно для иконок.
- `<use href="#icon">` переиспользует символ из спрайта.
- `vector-effect="non-scaling-stroke"` сохраняет толщину обводки при масштабировании.

SVG можно вставлять тремя способами:

```html
<!-- инлайн: доступен CSS и JS -->
<svg aria-hidden="true">...</svg>

<!-- как изображение: кешируется, но не стилизуется извне -->
<img src="icon.svg" alt="Настройки" width="24" height="24">

<!-- как фон: только декоративно -->
<div class="icon-bg"></div>
```

Для доступности: декоративный SVG — `aria-hidden="true"`; смысловой — `role="img"` + `<title>`/`aria-label`. Текст в SVG остаётся доступным для поиска и частично для screen reader, но не полагайтесь на это без проверки.

### Как интегрировать SVG в CSS и использовать стили для управления его внешним видом?

**Инлайн-SVG** — самый гибкий вариант: он часть DOM, поэтому работают обычные CSS-селекторы.

```html
<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="9" />
  <path d="M8 12h8" />
</svg>
```

```css
.icon {
  inline-size: 1.5rem;
  block-size: 1.5rem;
  color: var(--color-accent);
}

.icon circle {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

.icon path {
  stroke: currentColor;
  stroke-linecap: round;
}

.icon:hover {
  color: var(--color-accent-hover);
}
```

**Внешний SVG через `<img>` или `background-image`** не даёт доступа к внутренним элементам. Но его можно перекрасить:

```css
.icon-mask {
  inline-size: 24px;
  block-size: 24px;
  background-color: currentColor;
  mask: url("/icons/settings.svg") center / contain no-repeat;
}
```

`mask` использует альфа-канал SVG как трафарет, а цвет задаётся через `background-color`. Это работает и для `currentColor`, и для тем.

Другие приёмы:

- `filter: drop-shadow(...)` — тень по контуру;
- `fill: currentColor` для инлайн-иконок;
- CSS-переменные внутри SVG: `fill="var(--icon-color)"`;
- `@media (prefers-color-scheme: dark)` внутри SVG-файла, если он открывается напрямую;
- `stroke-dasharray`/`stroke-dashoffset` для анимации линий.

Ограничения: CSS не проникает в `<img src="...svg">`, а `background-image` нельзя анимировать по частям. Если нужна сложная стилизация — инлайньте SVG или используйте маску.

### Что такое Canvas?

`<canvas>` — элемент для растровой графики, которая рисуется через JavaScript. В отличие от SVG, canvas не хранит объекты: после рисования остаются только пиксели.

```html
<canvas id="chart" width="600" height="300" role="img" aria-label="График продаж по месяцам">
  График продаж: январь — 120, февраль — 180, март — 240.
</canvas>
```

Возможности:

- 2D-графика: линии, фигуры, текст, изображения, градиенты;
- попиксельная работа (`getImageData`, `putImageData`);
- анимации через `requestAnimationFrame`;
- игры и интерактивные визуализации;
- 3D через WebGL/WebGL2, современные API — WebGPU.

Ограничения:

- нет DOM-узлов, поэтому нет встроенной доступности и стилизации;
- текст нельзя выделить или прочитать screen reader без альтернативы;
- при изменении размера нужно перерисовывать;
- на retina нужно учитывать `devicePixelRatio`, иначе картинка будет мыльной.

Canvas выбирают, когда важна производительность при большом количестве объектов: игры, редакторы изображений, тяжёлые графики, частицы. Для иконок, диаграмм с подписями и всего, что должно быть доступным и стилизуемым, чаще лучше SVG.

### Как использовать элемент `<canvas>` для рисования графики на стороне клиента? В каких сценариях это применимо?

Базовая настройка с учётом плотности пикселей:

```html
<canvas id="scene" width="800" height="450" role="img" aria-label="Синяя карточка на светлом фоне"></canvas>
```

```js
const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");

// физические пиксели = CSS-пиксели × DPR
const dpr = window.devicePixelRatio || 1;
const cssWidth = 800;
const cssHeight = 450;

canvas.width = cssWidth * dpr;
canvas.height = cssHeight * dpr;
canvas.style.width = `${cssWidth}px`;
canvas.style.height = `${cssHeight}px`;
ctx.scale(dpr, dpr);

ctx.fillStyle = "#2563eb";
ctx.fillRect(40, 40, 240, 120);

ctx.strokeStyle = "#111827";
ctx.lineWidth = 2;
ctx.strokeRect(40, 40, 240, 120);
```

Анимация:

```js
let x = 0;

function frame() {
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  ctx.fillRect(x, 200, 40, 40);
  x = (x + 2) % cssWidth;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
```

Практические сценарии:

- игры и симуляции;
- редакторы изображений и фильтры;
- большие интерактивные графики;
- генеративное искусство и частицы;
- превью и обработка файлов перед загрузкой;
- WebGL/WebGPU-визуализации.

Что важно:

- `canvas.width/height` — размер буфера, а CSS `width/height` — размер на экране. Это разные вещи.
- Для анимаций используйте `requestAnimationFrame`, а не `setInterval`.
- Очищайте через `clearRect()` или `ctx.reset()`.
- Для частого чтения пикселей создавайте контекст с `{ willReadFrequently: true }`.
- Тяжёлую работу можно вынести в `OffscreenCanvas` и Web Worker.
- Всегда давайте текстовую альтернативу: `aria-label`, подпись, таблицу с данными.

## Встроенный контент и медиа

### Для чего используется тег `<iframe>`?

`<iframe>` встраивает в страницу отдельный документ: карту, видео, виджет оплаты, стороннюю форму, sandbox-превью.

```html
<iframe
  src="https://www.youtube.com/embed/VIDEO_ID"
  title="Видео: введение в React"
  width="560"
  height="315"
  loading="lazy"
  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
  allowfullscreen
  referrerpolicy="strict-origin-when-cross-origin"
  sandbox="allow-scripts allow-same-origin allow-presentation"
></iframe>
```

Атрибуты:

- `src` — адрес документа; `srcdoc` — встроенный HTML вместо URL.
- `title` — обязателен для доступности: screen reader объявляет фрейм по нему.
- `sandbox` — ограничивает возможности: скрипты, формы, popups, same-origin. Пустой `sandbox` — максимальные ограничения.
- `allow` — разрешения (камера, микрофон, fullscreen, payment).
- `loading="lazy"` — отложенная загрузка.
- `referrerpolicy` — сколько URL передавать.
- `allowfullscreen` — разрешает fullscreen API.
- `frameborder` устарел; используйте `border: 0` в CSS.

Безопасность:

- не встраивайте недоверенный контент без `sandbox`;
- комбинация `allow-scripts` + `allow-same-origin` для чужого origin снимает большую часть защиты;
- встраивание вашего сайта в чужие iframe ограничивают `X-Frame-Options` и CSP `frame-ancestors`;
- для платёжных виджетов проверяйте требования провайдера.

Когда iframe не нужен: для композиции собственных страниц. Компоненты, layout и навигация должны быть в основном документе; iframe создаёт проблемы с фокусом, SEO, адаптивностью и историей.

### Как вставить аудио в HTML?

```html
<audio controls preload="metadata">
  <source src="podcast.mp3" type="audio/mpeg">
  <source src="podcast.ogg" type="audio/ogg">
  <p>
    Ваш браузер не поддерживает аудио.
    <a href="podcast.mp3">Скачать файл</a>.
  </p>
</audio>
```

Атрибуты:

- `controls` — показывает нативные элементы управления. Без него плеер не виден.
- `preload="none" | "metadata" | "auto"` — подсказка, сколько загружать заранее. `metadata` — разумный компромисс.
- `autoplay` — браузеры блокируют автозапуск со звуком без действия пользователя. Обычно работает только `autoplay muted`.
- `loop` — повтор.
- `muted` — без звука.
- `crossorigin` — если файл с другого origin и нужен доступ из JS.

Доступность:

- если аудио содержит речь, добавьте транскрипт;
- для музыки и подкастов полезны главы и описание;
- нативные `controls` доступны с клавиатуры — не заменяйте их полностью кастомным плеером без необходимости;
- не запускайте звук автоматически: это раздражает и часто блокируется.

### Как вставить видео в HTML?

```html
<video
  controls
  width="800"
  height="450"
  poster="preview.jpg"
  preload="metadata"
  playsinline
>
  <source src="video.webm" type="video/webm">
  <source src="video.mp4" type="video/mp4">
  <track
    kind="captions"
    src="captions.ru.vtt"
    srclang="ru"
    label="Русский"
    default
  >
  <p>
    Ваш браузер не поддерживает видео.
    <a href="video.mp4">Скачать файл</a>.
  </p>
</video>
```

Основные атрибуты:

- `controls` — нативные элементы управления.
- `poster` — изображение до начала воспроизведения.
- `preload="metadata"` — не тянуть весь файл заранее.
- `playsinline` — не открывать видео на весь экран автоматически в iOS.
- `muted` + `autoplay` — фоновое видео без звука; со звуком автозапуск заблокируют.
- `loop` — повтор.
- `width`/`height` — предотвращают сдвиг layout.

Субтитры и доступность:

- `<track kind="captions">` — субтитры для глухих и слабослышащих, включая описание звуков;
- `kind="subtitles"` — перевод диалогов;
- `kind="descriptions"` — аудиоописание;
- `default` включает дорожку по умолчанию;
- для видео с чужого origin может понадобиться `crossorigin`.

Форматы: MP4 (H.264/AAC) — универсальный; WebM (VP9/Opus) — часто меньше. HLS в Chrome напрямую не играет — нужен `hls.js` и MSE; Safari поддерживает HLS нативно.

## Web Components

### Что такое `<template>` и `<slot>`, как их использовать при создании кастомных элементов и динамических структур на странице?

`<template>` хранит разметку, которая не рендерится и не выполняется, пока её не клонируют через JavaScript.

```html
<template id="row-template">
  <tr>
    <td class="name"></td>
    <td class="email"></td>
  </tr>
</template>

<table>
  <tbody id="rows"></tbody>
</table>

<script>
  const template = document.querySelector("#row-template");
  const tbody = document.querySelector("#rows");

  for (const user of [{ name: "Анна", email: "anna@example.com" }]) {
    const row = template.content.cloneNode(true);
    row.querySelector(".name").textContent = user.name;
    row.querySelector(".email").textContent = user.email;
    tbody.append(row);
  }
</script>
```

Особенности `<template>`:

- `template.content` — `DocumentFragment`, а не обычный DOM-узел;
- содержимое инертно: скрипты не выполняются, изображения не загружаются, стили не применяются;
- `cloneNode(true)` создаёт копию;
- шаблон можно держать внутри `<table>`, `<select>` и других контекстов, где парсер иначе переставил бы элементы;
- `<template>` не заменяет `<dialog>` или `hidden`: это именно заготовка.

`<slot>` работает внутри Shadow DOM и вставляет содержимое, переданное снаружи:

```html
<user-card>
  <h2 slot="title">Анна</h2>
  <p slot="content">Frontend-разработчик</p>
</user-card>

<script>
  class UserCard extends HTMLElement {
    constructor() {
      super();
      const shadow = this.attachShadow({ mode: "open" });
      shadow.innerHTML = `
        <style>
          .card { border: 1px solid #ccc; border-radius: 8px; padding: 16px; }
          ::slotted(h2) { margin-block: 0 8px; }
        </style>
        <div class="card">
          <slot name="title"><h2>Без имени</h2></slot>
          <slot name="content"></slot>
        </div>
      `;
    }
  }

  customElements.define("user-card", UserCard);
</script>
```

- Именованные слоты сопоставляются по атрибуту `slot`.
- Содержимое слота остаётся в light DOM и доступно для стилей снаружи.
- Внутри слота можно задать fallback-контент.
- `slotchange` сообщает, что набор назначенных узлов изменился.
- `::slotted(selector)` стилизует только верхний уровень переданных элементов.

Для декларативного Shadow DOM без JS используется `<template shadowrootmode="open">` — браузер сам создаёт shadow root при парсинге.

### Как работает Shadow DOM? Какие преимущества он дает для разработки веб-компонентов?

Shadow DOM создаёт изолированное дерево внутри элемента-хоста. Стили снаружи не проникают внутрь, а стили внутри не утекают наружу.

```html
<div id="host"></div>

<script>
  const host = document.querySelector("#host");
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      p { color: red; font-weight: bold; }
    </style>
    <p>Это внутри Shadow DOM</p>
  `;
</script>
```

Что даёт изоляция:

- компонент не ломается от глобальных селекторов вроде `p { ... }`;
- его внутренние стили не влияют на остальную страницу;
- разметка и логика инкапсулированы;
- можно безопасно использовать простые имена классов.

Что важно понимать:

- `mode: "open"` даёт доступ к `host.shadowRoot`; `"closed"` скрывает ссылку, но **не является границей безопасности** — код на странице всё равно может добраться до DOM.
- Наследуемые свойства (цвет, шрифт) и CSS-переменные проникают внутрь. Это используют для темизации: `--card-bg`.
- `:host` стилизует сам хост, `:host(.active)` — состояние, `::part(name)` открывает часть внутренностей для внешней стилизации.
- События из shadow DOM ретаргетируются: снаружи `event.target` выглядит как хост. Чтобы событие вышло наружу, нужно `composed: true`.
- Фокус и ARIA не всегда пересекают границу: `aria-labelledby` не может ссылаться на элемент внутри shadow root. Используйте `ElementInternals` или `aria-label`.
- `delegatesFocus: true` помогает с фокусом внутри компонента.
- Формы: `ElementInternals` и `formAssociated` позволяют компоненту участвовать в отправке формы.

Когда использовать: переиспользуемые виджеты, дизайн-системы, встраивание в чужие страницы. Когда не стоит: обычные компоненты приложения — лишняя сложность, проблемы с SSR, стилями и отладкой.

### Как работает HTML Custom Elements API, и как можно создать и зарегистрировать собственные элементы?

Custom Elements позволяет определить собственный HTML-тег с классом и жизненным циклом.

```html
<user-badge name="Анна" data-role="admin"></user-badge>

<script>
  class UserBadge extends HTMLElement {
    static observedAttributes = ["name", "data-role"];

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
    }

    connectedCallback() {
      this.render();
    }

    disconnectedCallback() {
      // отписки, очистка таймеров
    }

    attributeChangedCallback(name, oldValue, newValue) {
      if (oldValue !== newValue) this.render();
    }

    render() {
      const name = this.getAttribute("name") ?? "Без имени";
      const role = this.getAttribute("data-role") ?? "user";

      this.shadowRoot.innerHTML = `
        <style>
          :host { display: inline-flex; gap: 8px; align-items: center; }
          .badge { padding: 4px 8px; border-radius: 999px; background: #eef2ff; }
        </style>
        <span class="badge">${name}</span>
        <small>${role}</small>
      `;
    }
  }

  customElements.define("user-badge", UserBadge);
</script>
```

Правила:

- Имя должно содержать дефис (`user-badge`), быть в нижнем регистре и не совпадать с существующим тегом. Дефис отделяет кастомные элементы от нативных.
- Класс наследуется от `HTMLElement` (или другого встроенного элемента для customized built-ins, но их поддержка ограничена).
- В `constructor` нельзя читать атрибуты, детей и добавлять их: элемент ещё не «поднят». Для этого есть `connectedCallback`.
- `observedAttributes` + `attributeChangedCallback` реагируют на изменения атрибутов.
- `connectedCallback` вызывается при вставке в документ, `disconnectedCallback` — при удалении, `adoptedCallback` — при переносе в другой документ.
- `customElements.whenDefined("user-badge")` ждёт регистрации; `:defined` стилизует поднятые элементы.
- `this.attachInternals()` даёт доступ к ARIA и form-associated поведению.

Преимущества: нативные теги, интеграция с DOM, инкапсуляция, возможность использовать в любом фреймворке. Ограничения: нет встроенного шаблонирования и реактивности, SSR требует отдельной поддержки, а стили и ARIA через границу shadow DOM нужно проектировать осознанно.
