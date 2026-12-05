## Текст, шрифты и нумерация

Визуальное оформление начинается с текста: от шрифта, размера и межстрочного интервала зависит, будет ли интерфейс читаемым. Затем — фон, границы, тени и движение.

### Каковы существуют атрибуты CSS, связанные со шрифтами?

Основные свойства:

```css
.text {
  font-family: "Inter", system-ui, sans-serif;
  font-size: clamp(1rem, 0.95rem + 0.25vw, 1.25rem);
  font-weight: 500;
  font-style: normal;
  font-stretch: 100%;
  line-height: 1.6;
  letter-spacing: 0.01em;
  word-spacing: 0.05em;
  text-transform: none;
}
```

- `font-family` — список шрифтов с fallback; последним ставят generic family (`sans-serif`, `serif`, `monospace`).
- `font-size` — размер; для доступности лучше `rem`.
- `font-weight` — 100–900; с variable fonts можно задавать любое значение.
- `font-style` — `normal`, `italic`, `oblique`.
- `font-stretch` — ширина глифа (для variable/condensed шрифтов).
- `line-height` — межстрочный интервал; безразмерное число предпочтительнее, потому что наследуется как множитель.
- `letter-spacing`, `word-spacing` — трекинг.
- `font-variant-*` — капитель, табличные цифры, лигатуры.
- `font-feature-settings` — низкоуровневый доступ к OpenType-фичам.
- `font-optical-sizing` — оптический размер для variable fonts.

`font` — шорткат, который требует `font-size` и `font-family`:

```css
.button {
  font: 600 1rem/1.4 "Inter", system-ui, sans-serif;
}
```

`line-height` формально не относится к шрифту, но влияет на типографику сильнее многих «шрифтовых» свойств.

### Какое свойство используется для перевода текста в заглавные или строчные буквы?

`text-transform`:

```css
.label {
  text-transform: uppercase;
}

.title {
  text-transform: capitalize;
}

.code {
  text-transform: lowercase;
}
```

Значения:

- `uppercase` — все буквы заглавные;
- `lowercase` — все строчные;
- `capitalize` — первая буква каждого слова;
- `none` — без изменений;
- `full-width` — полноширинные формы для CJK.

Особенности:

- `text-transform` меняет только отображение, а не значение в DOM и не данные формы. Если нужен верхний регистр в отправке, преобразуйте значение в JS или на сервере.
- `capitalize` не делает «заголовочный регистр» по правилам языка: это просто первая буква каждого слова.
- Регистр зависит от языка: в турецком `i` → `İ`, и браузер учитывает `lang`.
- Длинный текст в `uppercase` читается хуже; для акцентов и коротких меток — нормально.
- Для капители лучше `font-variant-caps: small-caps`, а не `uppercase` с уменьшенным шрифтом.
- Screen reader читает исходный текст, а не визуальный регистр, — ещё одна причина не хранить смысл только в CSS.

### Как сделать одинаковую ширину шрифта?

Речь обычно о **табличных цифрах**: чтобы числа в колонке не «плясали» по ширине.

```css
.numbers {
  font-variant-numeric: tabular-nums;
  /* эквивалент для старых шрифтов */
  font-feature-settings: "tnum" 1;
}
```

- `tabular-nums` включает одинаковую ширину цифр.
- `lining-nums` — цифры высотой с заглавные буквы; `oldstyle-nums` — «строчные» цифры.
- `slashed-zero` — перечёркнутый ноль, полезно для кодов.
- `font-variant-numeric: lining-nums tabular-nums` — частая комбинация для таблиц.
- `ch` — единица, равная ширине символа «0»; удобна для monospace-верстки, но не гарантирует совпадение для пропорционального шрифта.

Если нужен именно monospace-шрифт:

```css
.code {
  font-family: "JetBrains Mono", "SFMono-Regular", Consolas, monospace;
}
```

Моноширинный шрифт делает одинаковой ширину всех глифов, а `tabular-nums` — только цифр. Для таблиц и таймеров чаще достаточно второго: текст остаётся пропорциональным и читаемым.

### Как отменить подчеркивание гиперссылок?

```css
a {
  text-decoration: none;
}
```

Но просто убрать подчёркивание недостаточно: ссылка должна оставаться отличимой от обычного текста.

```css
a {
  color: var(--color-link);
  text-decoration: none;
}

a:hover,
a:focus-visible {
  text-decoration: underline;
  text-underline-offset: 0.2em;
  text-decoration-thickness: 2px;
}
```

Практика:

- Внутри текста ссылку лучше подчёркивать постоянно: цвет — не единственный признак (WCAG 1.4.1).
- В навигации, где ссылки очевидны по контексту, подчёркивание можно убрать, но добавьте hover/focus-состояние.
- Не убирайте `outline` у `:focus-visible`: это отдельный индикатор.
- `text-decoration-color`, `text-decoration-style`, `text-decoration-thickness`, `text-underline-offset` помогают сделать подчёркивание аккуратным.
- `text-decoration-skip-ink: auto` (по умолчанию) не даёт линии перечёркивать выносные элементы.

### Как использовать шрифты с поддержкой различных форматов и организовать кроссбраузерную загрузку шрифтов?

```css
@font-face {
  font-family: "Inter";
  src: url("/fonts/inter-var.woff2") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0000-00FF, U+0400-04FF;
}
```

- **WOFF2** — основной формат: хорошее сжатие, поддержка всеми современными браузерами.
- **WOFF** — запасной вариант для очень старых браузеров; сегодня почти не нужен.
- **TTF/OTF/EOT** — легаси; EOT был нужен только для IE.
- `font-display: swap` показывает fallback сразу и подменяет шрифт после загрузки; `optional` — не ждёт и может не применить шрифт; `block` — короткий невидимый период.
- `unicode-range` позволяет разбить шрифт на подсеты и грузить только нужные символы.
- `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` помогают согласовать метрики fallback и уменьшить сдвиг layout.
- `preload` для критичного шрифта:

```html
<link
  rel="preload"
  href="/fonts/inter-var.woff2"
  as="font"
  type="font/woff2"
  crossorigin
>
```

- Variable fonts заменяют несколько файлов одним и позволяют плавно менять вес/ширину.
- Самостоятельный хостинг даёт контроль над кешем и приватностью; CDN удобнее, но добавляет внешний запрос.

Не подключайте десять начертаний «на всякий случай»: каждый файл — сетевой запрос и работа по разбору.

### Можете привести пример counter-increment и counter-reset в CSS для создания автоматической нумерации на веб-странице?

CSS-счётчики позволяют нумеровать элементы без JavaScript.

```html
<div class="sections">
  <section>
    <h2>Установка</h2>
    <p>...</p>
  </section>
  <section>
    <h2>Настройка</h2>
    <p>...</p>
  </section>
</div>
```

```css
.sections {
  counter-reset: section;
}

.sections h2 {
  counter-increment: section;
}

.sections h2::before {
  content: "Раздел " counter(section) ". ";
  font-weight: 700;
}
```

Вложенная нумерация:

```css
.chapter {
  counter-reset: section;
  counter-increment: chapter;
}

.chapter h2 {
  counter-increment: section;
}

.chapter h2::before {
  content: counter(chapter) "." counter(section) " ";
}
```

- `counter-reset` создаёт счётчик и задаёт начальное значение.
- `counter-increment` увеличивает его.
- `counter(name)` выводит значение, `counters(name, ".")` — вложенную цепочку.
- `@counter-style` позволяет описать собственный стиль маркера.
- `counter-set` задаёт точное значение.

Предостережение: CSS-контент — не замена семантическому `<ol>`. Screen reader может не озвучить сгенерированный номер или озвучить его непоследовательно. Если нумерация важна по смыслу, используйте `<ol>` и `::marker`, а счётчики — для декоративной нумерации разделов.

## Фоны и границы

### Как мы можем добавить градиенты в CSS?

Градиент — это изображение, создаваемое функцией и используемое в `background-image`:

```css
.hero {
  background-image: linear-gradient(135deg, #2563eb, #7c3aed);
}

.spotlight {
  background-image: radial-gradient(circle at 30% 20%, #dbeafe, transparent 60%);
}

.conic {
  background-image: conic-gradient(from 0deg, #2563eb, #7c3aed, #2563eb);
}
```

Виды:

- `linear-gradient(angle | to side, stops...)` — по прямой;
- `radial-gradient(shape size at position, stops...)` — из центра/точки;
- `conic-gradient(from angle at position, stops...)` — по кругу;
- `repeating-linear-gradient()` и другие repeating-варианты;
- `color-mix()` и OKLCH для плавных переходов.

```css
.card {
  background:
    linear-gradient(180deg, rgb(255 255 255 / 0.9), rgb(255 255 255 / 0.7)),
    url("/images/texture.webp") center / cover;
}

.title {
  background: linear-gradient(90deg, #2563eb, #db2777);
  background-clip: text;
  color: transparent;
}
```

Особенности:

- градиент нельзя анимировать как обычное изображение; для анимации используйте `@property` с типизированным углом/цветом или слой с прозрачностью;
- на 8-битных экранах возможны полосы (banding); помогает шум или больший gamut;
- `background-clip: text` требует `color: transparent` и может ухудшить доступность — проверяйте контраст;
- градиент — декоративный фон; не делайте его единственным носителем смысла.

### Какие бывают значения у background-size?

```css
.a { background-size: auto; }          /* исходный размер */
.b { background-size: cover; }         /* заполнить, обрезая */
.c { background-size: contain; }       /* вписать целиком */
.d { background-size: 200px 100px; }   /* явные размеры */
.e { background-size: 50% auto; }      /* ширина 50%, высота пропорционально */
```

- `auto` — естественный размер изображения.
- `cover` — масштабирует так, чтобы покрыть весь элемент; часть изображения может обрезаться.
- `contain` — масштабирует так, чтобы изображение целиком поместилось; могут остаться пустые поля.
- Два значения задают ширину и высоту; одно значение — ширину, высота `auto`.
- Можно задавать несколько слоёв через запятую: `background-size: cover, auto`.

```css
.avatar {
  background-image: url("/avatar.jpg");
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
```

Для `<img>` аналог — `object-fit: cover | contain`; не путайте: `background-size` работает с фоновым слоем, `object-fit` — с содержимым заменяемого элемента.

`image-set()` позволяет выбрать файл под DPR:

```css
.logo {
  background-image: image-set(
    url("logo.png") 1x,
    url("logo@2x.png") 2x
  );
}
```

### Как вы контролируете повтор изображений с помощью CSS?

```css
.pattern {
  background-image: url("/pattern.svg");
  background-repeat: repeat;      /* по умолчанию */
}

.pattern-x {
  background-repeat: repeat-x;    /* только по горизонтали */
}

.pattern-y {
  background-repeat: repeat-y;    /* только по вертикали */
}

.pattern-none {
  background-repeat: no-repeat;
}
```

Современные значения:

- `space` — повторяет с равными промежутками, не обрезая;
- `round` — масштабирует, чтобы поместилось целое число раз;
- два значения (`repeat no-repeat`) задают поведение по осям.

```css
.hero {
  background-image: url("/hero.webp");
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
}
```

Связанные свойства:

- `background-position` — положение;
- `background-origin` — от какой области считается позиция (padding/border/content);
- `background-clip` — где обрезается фон;
- `mask-repeat` — аналог для масок.

Шорткат `background` сбрасывает все подсвойства, включая `background-size` и `background-repeat`. Если задаёте слой через шорткат, указывайте нужные значения явно.

### Какое свойство используется для управления прокруткой изображения?

`background-attachment`:

```css
.hero {
  background-image: url("/hero.jpg");
  background-attachment: fixed;
}
```

Значения:

- `scroll` — фон привязан к элементу и не прокручивается вместе с его содержимым (значение по умолчанию);
- `fixed` — фон привязан к viewport;
- `local` — фон прокручивается вместе с содержимым элемента.

Особенности:

- `fixed` на мобильных браузерах часто работает нестабильно и дорого стоит по производительности; parallax лучше делать через `transform`/`scroll-driven animations`;
- `background-attachment: fixed` может ломаться внутри элемента с `transform`, потому что создаётся новый containing block;
- для «закреплённого» фона иногда используют отдельный `position: fixed` слой с `z-index: -1`;
- если вопрос про прокрутку содержимого, а не фона, речь может идти об `overflow` — уточняйте контекст.

Современный parallax:

```css
@supports (animation-timeline: scroll()) {
  .hero__image {
    animation: parallax linear both;
    animation-timeline: scroll();
  }

  @keyframes parallax {
    to { translate: 0 -20%; }
  }
}
```

### Как сделать так, чтобы у блока были закруглённые углы?

```css
.card {
  border-radius: 0.75rem;
}
```

Формы записи:

```css
.box {
  border-radius: 10px;                  /* все углы */
  border-radius: 10px 20px;             /* TL/BR, TR/BL */
  border-radius: 10px 20px 30px 40px;   /* TL, TR, BR, BL */
  border-radius: 10px / 20px;           /* эллиптические углы */
  border-radius: 50%;                   /* круг/эллипс */
}
```

- `border-radius` не влияет на layout, только на отрисовку.
- Чтобы дочерние элементы не вылезали за скругление, используйте `overflow: hidden` или `clip-path`.
- Для изображений работает и на `<img>`, и на фоне.
- Логические варианты: `border-start-start-radius`, `border-start-end-radius` и т.д. — полезны для RTL.
- Для нестандартных форм — `clip-path: polygon(...)`, `circle()`, `ellipse()`.
- `corner-shape` (новое свойство) позволяет делать скошенные/вырезанные углы, но поддержка ещё не повсеместная.

## Тени, обводки и трансформации

### Как сделать тень падающую от блока?

```css
.card {
  box-shadow: 0 8px 24px rgb(15 23 42 / 0.12);
}
```

Синтаксис: `offset-x offset-y blur-radius spread-radius color`.

- `offset-x` — смещение по горизонтали (плюс — вправо);
- `offset-y` — по вертикали (плюс — вниз);
- `blur-radius` — размытие; чем больше, тем мягче;
- `spread-radius` — расширение/сжатие тени (необязательно);
- `color` — цвет, часто с прозрачностью;
- `inset` — внутренняя тень.

```css
.card {
  box-shadow:
    0 1px 2px rgb(15 23 42 / 0.06),
    0 8px 24px rgb(15 23 42 / 0.12);
}

.card--pressed {
  box-shadow: inset 0 2px 4px rgb(15 23 42 / 0.2);
}
```

Практика:

- многослойные тени с малой альфой выглядят естественнее одной большой;
- `box-shadow` не влияет на layout; тень может обрезаться `overflow: hidden` у предка;
- большие размытия дороги для paint; не анимируйте `box-shadow` без необходимости;
- для тени по форме прозрачного изображения нужен `filter: drop-shadow()`.

### Как сделать тень, падающую по границе изображения?

`box-shadow` рисует тень по прямоугольнику, а `filter: drop-shadow()` — по альфа-каналу, поэтому повторяет контур прозрачного PNG/SVG.

```css
.logo {
  filter: drop-shadow(0 4px 8px rgb(15 23 42 / 0.25));
}

.photo {
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / 0.3));
}
```

Параметры: `offset-x offset-y blur color` (без spread).

Отличия:

- `drop-shadow` учитывает прозрачность и форму;
- `box-shadow` всегда прямоугольный (с учётом `border-radius`);
- `filter` создаёт stacking context и может быть дорогим при анимации;
- `drop-shadow` можно комбинировать с другими фильтрами.

```css
.icon {
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.3)) saturate(1.2);
}
```

Для SVG внутри HTML можно использовать и `filter: drop-shadow()`, и SVG-фильтры. Для простых карточек дешевле `box-shadow`.

### Чем отличается border от outline?

```css
.bordered {
  border: 2px solid #111827;
}

.outlined {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
```

| | `border` | `outline` |
| --- | --- | --- |
| Влияет на layout | да, входит в box model | нет |
| Можно задать сторону | да (`border-left`) | нет, рисуется вокруг |
| Форма | прямоугольник/скругление | следует `border-radius` в современных браузерах |
| Назначение | рамка элемента | фокус, акцент, отладка |

- `border` занимает место: при `content-box` увеличивает размер, при `border-box` уменьшает content.
- `outline` не занимает место и не сдвигает соседей; рисуется поверх.
- `outline-offset` задаёт зазор между border edge и обводкой.
- `outline` исторически не следовал `border-radius`; современные браузеры это умеют.
- `outline: none` без замены ломает доступность. Используйте `:focus-visible` и свой видимый стиль.
- В `forced-colors` режиме `outline` часто сохраняется лучше, чем `box-shadow`.

```css
:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
```

### Как повернуть блок на 45 градусов?

```css
.rotated {
  rotate: 45deg;
}
```

Или через `transform`:

```css
.rotated {
  transform: rotate(45deg);
}
```

- Положительный угол — по часовой стрелке.
- `transform-origin` задаёт центр вращения (по умолчанию `50% 50%`).
- Трансформация не влияет на layout: соседи не сдвигаются, но визуально элемент может перекрывать их.
- `rotate` — отдельное свойство, читается проще и не конфликтует с другими трансформациями.
- Вращение создаёт stacking context и containing block для `fixed`-потомков.
- Для анимации вращения используйте `transform`/`rotate`, а не `top/left`.

```css
.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { rotate: 360deg; }
}
```

Не вращайте текст, который нужно читать: это ухудшает доступность и типографику.

### Как увеличить в размере при наведении элемент, не сдвигая соседние?

Используйте `transform: scale()` (или `scale`), потому что трансформация не влияет на layout:

```css
.card {
  transition: scale 180ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .card:hover {
    scale: 1.04;
  }
}
```

Почему не `width`/`height`/`margin`: они вызывают пересчёт layout и сдвигают соседей.

Нюансы:

- `transform-origin` по умолчанию центр; при необходимости задайте край.
- Увеличенный элемент может перекрыть соседей. Помогает `z-index`/`isolation` или `overflow: hidden` у контейнера, если нужно обрезать.
- `overflow: hidden` у родителя обрежет выступ, но не изменит layout.
- Для текста масштабирование может ухудшить читаемость; для карточек и иконок — нормально.
- Уважайте `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
  .card:hover { scale: 1; }
}
```

- На тач-устройствах hover может «залипать»; оборачивайте эффект в `@media (hover: hover)`.

### Что такое keyframes и как можно использовать?

`@keyframes` описывает состояния анимации, а `animation` применяет её к элементу.

```css
@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.element {
  animation: fade-in 300ms ease-out both;
}
```

Более сложная анимация:

```css
@keyframes bounce {
  0%   { transform: translateY(-20px); }
  50%  { transform: translateY(10px); }
  100% { transform: translateY(0); }
}

.ball {
  animation: bounce 600ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
```

Шорткат `animation`: `name duration timing-function delay iteration-count direction fill-mode play-state`.

- `animation-fill-mode: both` сохраняет начальное и конечное состояние.
- `animation-direction: alternate` даёт «туда-обратно».
- `animation-play-state: paused` останавливает.
- `steps()` и `linear()` создают ступенчатые/кастомные easing.
- `@starting-style` помогает анимировать появление элемента.
- `animation-composition` управляет наложением анимаций.

Производительность: анимируйте `transform` и `opacity`; `width`, `height`, `top`, `box-shadow` вызывают layout/paint. Для сложных сценариев — Web Animations API.

### Как сделать анимацию бесконечно повторяющейся?

```css
.pulse {
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
```

- `infinite` — значение `animation-iteration-count`.
- `animation-direction: alternate` делает плавный «маятник» без скачка в конце.
- `animation-play-state: paused` останавливает по действию пользователя.
- Для фоновых анимаций добавьте паузу при `prefers-reduced-motion`.

```css
@media (prefers-reduced-motion: reduce) {
  .pulse {
    animation: none;
  }
}
```

Доступность: WCAG 2.2.2 требует возможность поставить на паузу, остановить или скрыть движение длительностью более 5 секунд, если оно не критично. Бесконечная пульсация может мешать при вестибулярных расстройствах и отвлекать. Не анимируйте всё подряд; оставьте движение для состояний загрузки и акцентов.
