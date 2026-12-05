## Адаптивные стратегии и типографика

Адаптивность — это не «три брейкпоинта под iPhone, iPad и desktop». Это способность интерфейса оставаться удобным при любой ширине, зуме, направлении текста и способе ввода.

### Какова важность адаптивного дизайна во фронтенд-разработке?

Большая часть трафика приходит с мобильных устройств, а поисковики используют mobile-first индексацию. Но дело не только в телефонах:

- **Разные размеры и ориентации.** Телефон, планшет, ноутбук, широкий монитор, складные устройства.
- **Зум и увеличение текста.** Пользователь может увеличить страницу до 200–400%; layout не должен ломаться.
- **Способы ввода.** Мышь, палец, клавиатура, стилус, голос. Hover-эффекты не должны быть единственным способом взаимодействия.
- **Направление текста.** RTL-языки требуют логических свойств и зеркальной раскладки.
- **Производительность.** Адаптивные изображения и лёгкий layout уменьшают трафик и улучшают Core Web Vitals.
- **Доступность.** Контраст, размер целей, отсутствие горизонтального скролла — часть адаптивности.

Плохая адаптивность проявляется как:

- горизонтальная прокрутка на 320px;
- обрезанный текст при увеличении;
- кнопки меньше 24×24 px;
- меню, доступное только по hover;
- фиксированная ширина, из-за которой контент вылезает за экран.

Современный подход: сначала мобильная версия, затем усложнение; компоненты реагируют на свою ширину через container queries, а не только на viewport.

### Какие есть подходы к адаптивной разработке?

**1. Responsive (отзывчивый) дизайн.** Один layout, который перестраивается через media queries, `%`, `fr`, `clamp()`.

**2. Adaptive (адаптивный) дизайн.** Несколько фиксированных макетов под конкретные диапазоны. Больше контроля, меньше гибкости.

**3. Mobile-first.** Базовые стили — для узкого экрана; дальше добавляем улучшения через `min-width`.

```css
/* mobile-first */
.cards {
  display: grid;
  gap: 1rem;
}

@media (min-width: 48rem) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 72rem) {
  .cards {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

**4. Desktop-first.** Базовые стили для широкого экрана, затем `max-width`. Чаще даёт лишний CSS и сложнее в поддержке.

**5. Fluid (текучий) layout.** Без брейкпоинтов: `clamp()`, `minmax()`, `auto-fit`, `%`.

```css
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
}
```

**6. Container queries.** Компонент реагирует на ширину родителя, а не viewport:

```css
.card {
  container-type: inline-size;
}

@container (min-width: 30rem) {
  .card__body {
    display: grid;
    grid-template-columns: 1fr 2fr;
  }
}
```

**7. Intrinsic layout.** Layout, который сам распределяет пространство на основе содержимого: `min-content`, `max-content`, `fit-content()`, flex-wrap.

Современная рекомендация: mobile-first + fluid + container queries для компонентов. Брейкпоинты выбирайте по моменту, когда контент начинает выглядеть плохо, а не по названиям устройств.

### Какие подходы существуют для создания адаптивной типографики?

**Относительные единицы:**

```css
body {
  font-size: 1rem;      /* зависит от настройки браузера */
  line-height: 1.6;
}

h1 {
  font-size: 2.5rem;
}
```

`rem` уважает пользовательский размер шрифта; `em` удобен для компонентов, где масштаб задаётся локально.

**Fluid type через `clamp()`:**

```css
h1 {
  font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3.5rem);
  line-height: 1.1;
  text-wrap: balance;
}
```

Важно: `vw`-только размеры ломают зум. Если задать `font-size: 3vw`, при увеличении страницы текст может не вырасти. В `clamp()` нижнюю и верхнюю границы лучше задавать в `rem`, чтобы текст оставался масштабируемым.

**Компонентная типографика через container units:**

```css
.card {
  container-type: inline-size;
}

.card__title {
  font-size: clamp(1.1rem, 4cqi, 1.8rem);
}
```

**Читаемость:**

- длина строки — примерно 45–75 символов; `max-inline-size: 65ch`;
- `line-height` 1.5–1.7 для основного текста;
- не фиксируйте высоту текстовых блоков;
- `text-wrap: balance` для заголовков, `pretty` для абзацев (поддержка современная);
- `hyphens: auto` требует `lang`;
- `font-size-adjust` помогает сохранить визуальный размер при смене шрифта.

**Шрифты:**

- variable fonts позволяют плавно менять вес и ширину;
- `font-display: swap` и `size-adjust` уменьшают FOIT/CLS;
- не используйте слишком много начертаний.

**Проверка:** zoom 200%, ширина 320px, длинные переводы, пользовательский шрифт больше 16px. Текст должен оставаться читаемым без горизонтальной прокрутки.

## Media queries, сетки и предпочтения

### Для каких типов носителей существуют CSS медиазапросы?

В Media Queries Level 4 валидны три типа носителей:

- `all` — все устройства;
- `screen` — экраны;
- `print` — печать и PDF.

Остальные (`tv`, `handheld`, `projection`, `speech`, `braille`, `embossed`, `aural`, `tty`) объявлены устаревшими. Писать `@media screen and (...)` не обязательно: `@media (...)` по умолчанию означает `all`.

```css
@media (min-width: 48rem) {
  .sidebar { display: block; }
}

@media print {
  nav, .no-print { display: none; }
  a[href]::after { content: " (" attr(href) ")"; }
}

@page {
  margin: 2cm;
}
```

Современные возможности:

- диапазонный синтаксис: `@media (400px <= width <= 900px)`;
- `orientation`, `aspect-ratio`, `resolution`;
- `hover`, `any-hover`, `pointer`, `any-pointer` — способ ввода;
- `prefers-color-scheme`, `prefers-reduced-motion`, `prefers-contrast`, `prefers-reduced-transparency`;
- `forced-colors` — режим высокой контрастности Windows;
- `scripting: none | initial-only | enabled`;
- `display-mode: standalone | fullscreen | browser`;
- `update: none | slow | fast` — частота обновления экрана.

```css
@media (hover: hover) and (pointer: fine) {
  .card:hover { transform: translateY(-2px); }
}

@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
}
```

Не путайте тип носителя с возможностями: `screen` не говорит, мобильное это устройство или нет. Для этого есть `width`, `hover`, `pointer`.

### Как использовать CSS grid для создания сеток, которые адаптируются под разные размеры экранов?

Самый универсальный приём — `auto-fit`/`auto-fill` с `minmax()`:

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  gap: 1rem;
}
```

- `auto-fit` создаёт столько колонок, сколько помещается, и растягивает их.
- `auto-fill` оставляет пустые треки, если элементов мало.
- `minmax(min(18rem, 100%), 1fr)` не даёт колонке стать шире контейнера на узком экране.
- `1fr` распределяет свободное место.

Именованные области для страницы:

```css
.layout {
  display: grid;
  grid-template-areas:
    "header header"
    "sidebar content"
    "footer footer";
  grid-template-columns: minmax(12rem, 20rem) 1fr;
  gap: 1.5rem;
}

.layout__header { grid-area: header; }
.layout__sidebar { grid-area: sidebar; }
.layout__content { grid-area: content; }
.layout__footer { grid-area: footer; }

@media (max-width: 48rem) {
  .layout {
    grid-template-areas:
      "header"
      "content"
      "sidebar"
      "footer";
    grid-template-columns: 1fr;
  }
}
```

Дополнительно:

- `subgrid` позволяет вложенной сетке наследовать треки родителя;
- `fit-content()`, `min-content`, `max-content` помогают контенту задавать размер;
- container queries лучше media queries, если сетка — часть компонента;
- `grid-auto-flow: dense` заполняет дыры, но меняет визуальный порядок — осторожно с доступностью.

### Как реализовать поддержку темной темы (dark mode) с помощью HTML и CSS? Какие метатеги и медиавыражения используются?

**Автоматически по системной настройке:**

```css
:root {
  color-scheme: light dark;
  --bg: #ffffff;
  --text: #111827;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0f172a;
    --text: #e5e7eb;
  }
}

body {
  background: var(--bg);
  color: var(--text);
}
```

**Современный `light-dark()`:**

```css
:root {
  color-scheme: light dark;
}

body {
  background: light-dark(#ffffff, #0f172a);
  color: light-dark(#111827, #e5e7eb);
}
```

`color-scheme` сообщает браузеру, какие темы поддерживаются, и позволяет ему правильно отрисовать нативные контролы, скроллбары и фон до загрузки CSS.

**Ручное переключение:**

```html
<button type="button" id="theme-toggle" aria-pressed="false">Тёмная тема</button>
```

```js
const root = document.documentElement;
const toggle = document.querySelector("#theme-toggle");

const saved = localStorage.getItem("theme");
if (saved) {
  root.dataset.theme = saved;
}

toggle.addEventListener("click", () => {
  const isDark = root.dataset.theme === "dark";
  root.dataset.theme = isDark ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
  toggle.setAttribute("aria-pressed", String(!isDark));
});
```

```css
:root[data-theme="dark"] {
  --bg: #0f172a;
  --text: #e5e7eb;
}
```

Чтобы не было вспышки светлой темы, ставьте тему до первого рендера — маленьким блокирующим скриптом в `<head>`:

```html
<script>
  const theme = localStorage.getItem("theme");
  if (theme) document.documentElement.dataset.theme = theme;
</script>
```

**Метатеги:**

```html
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0f172a" media="(prefers-color-scheme: dark)">
```

Практика:

- по умолчанию следуйте системе, но давайте ручной выбор;
- храните выбор пользователя, а не только системную настройку;
- проверьте контраст в обеих темах;
- изображения и SVG могут требовать отдельной версии;
- `forced-colors` — отдельный режим, не путайте с тёмной темой.

### Как использовать CSS для поддержки многоязычности и локализации веб-сайтов?

**Логические свойства вместо физических:**

```css
.card {
  margin-inline-start: 1rem;   /* слева в LTR, справа в RTL */
  padding-inline: 1.25rem;
  border-inline-start: 3px solid var(--accent);
  text-align: start;
}
```

Вместо `margin-left`, `padding-right`, `left`, `text-align: left` используйте `inline-start`/`inline-end`, `block-start`/`block-end`. Тогда RTL работает без дублирования правил.

**Направление текста:**

```css
[dir="rtl"] .icon {
  transform: scaleX(-1);
}

/* современный селектор, поддержка хорошая */
:dir(rtl) .arrow {
  rotate: 180deg;
}
```

`dir="rtl"` ставят на `<html>` или на конкретный блок. Для пользовательского контента — `dir="auto"`.

**Языковые особенности:**

```css
:lang(ja) {
  font-family: "Noto Sans JP", system-ui, sans-serif;
  line-break: strict;
}

:lang(de) {
  hyphens: auto;
}
```

`hyphens: auto` работает только при указанном `lang`. Для CJK полезны `line-break`, `word-break: normal` и `text-spacing-trim` (где поддерживается).

**Не фиксируйте ширину под конкретный язык.** Немецкий текст длиннее русского, арабский может требовать другого межстрочного интервала. Используйте `min-inline-size`, `max-inline-size`, `flex-wrap` и `clamp()`.

```css
.button {
  min-inline-size: 8rem;
  padding-inline: 1rem;
  white-space: nowrap; /* только если текст короткий */
}
```

**Вертикальные языки:**

```css
.vertical {
  writing-mode: vertical-rl;
  text-orientation: mixed;
}
```

**Изоляция направления:**

```html
<p>Телефон: <bdi>+7 999 123-45-67</bdi></p>
```

`<bdi>` не даёт номеру или нику перевернуть строку. В CSS аналог — `unicode-bidi: isolate`.

**Шрифты:** для каждого script нужен свой стек; не рассчитывайте, что один шрифт покрывает кириллицу, арабский и CJK. Учитывайте `font-size-adjust` и разные метрики.

**SEO:** `hreflang` и отдельные URL для языков; CSS не должен быть единственным механизмом переключения языка.
