## Flexbox, Grid и поток

Раскладка в CSS начинается с нормального потока, а Flexbox и Grid — это способы перераспределить пространство внутри контейнера. Понимание потока объясняет, почему `margin`, `height` и `position` ведут себя не так, как ожидается.

### Каковы преимущества использования CSS Grid и Flexbox?

**Flexbox** — одномерная раскладка: элементы выстраиваются по одной оси (строке или колонке), а выравнивание и распределение свободного места задаются вдоль неё.

```css
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
```

**Grid** — двумерная раскладка: одновременно управляет строками и колонками.

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  gap: 1rem;
}
```

Преимущества:

- `gap` вместо хаков с margin;
- выравнивание без absolute/float;
- адаптивность через `fr`, `minmax()`, `auto-fit`;
- Grid умеет именованные области и `subgrid`;
- Flexbox лучше для «контент решает размер», Grid — для «макет задаёт сетку»;
- оба поддерживаются всеми современными браузерами.

Когда что:

- панель инструментов, строка кнопок, карточка с «прижатым» футером — Flexbox;
- страница с header/sidebar/content/footer, галерея, таблица раскладки — Grid;
- сложный компонент — комбинация: Grid снаружи, Flexbox внутри.

### Как устроены Flexbox и его свойства?

Flex-контейнер создаётся через `display: flex` (или `inline-flex`). Его дети становятся flex-элементами.

```css
.container {
  display: flex;
  flex-direction: row;      /* главная ось */
  flex-wrap: wrap;
  justify-content: space-between; /* вдоль главной оси */
  align-items: center;      /* вдоль поперечной */
  align-content: flex-start; /* строки при wrap */
  gap: 1rem;
}
```

- `flex-direction`: `row`, `row-reverse`, `column`, `column-reverse`. Главная ось — направление раскладки, поперечная — перпендикуляр.
- `justify-content`: `flex-start`, `flex-end`, `center`, `space-between`, `space-around`, `space-evenly`. Современные значения `start`/`end` тоже работают.
- `align-items`: `stretch` (по умолчанию), `flex-start`, `flex-end`, `center`, `baseline`.
- `align-content` управляет строками при `flex-wrap: wrap`; без wrap он не действует.
- `flex-wrap`: `nowrap`, `wrap`, `wrap-reverse`.

Свойства элементов:

```css
.item {
  flex: 1 1 0%; /* grow shrink basis */
  min-width: 0;
}
```

- `flex-grow` — как делить свободное место.
- `flex-shrink` — как сжиматься при нехватке места.
- `flex-basis` — стартовый размер по главной оси.
- `flex: 1` = `1 1 0%`; `flex: auto` = `1 1 auto`; `flex: none` = `0 0 auto`.
- `min-width: auto` у flex-элемента мешает ему сжиматься ниже содержимого. Часто лечится `min-width: 0` (или `min-inline-size: 0`).

`order` меняет визуальный порядок, но не порядок в DOM. Это влияет на доступность: не переставляйте так смысловые блоки.

### Что такое поток документа в CSS?

Нормальный поток — базовый алгоритм раскладки, при котором элементы располагаются в порядке DOM:

- блочные элементы идут сверху вниз, занимая доступную ширину;
- строчные — слева направо (с учётом `direction`), переносясь на новую строку;
- размеры зависят от содержимого и ограничений.

Из потока можно выйти:

- `position: absolute` / `fixed` — элемент больше не занимает место;
- `float: left/right` — обтекание, элемент вынут из потока, но влияет на строки;
- flex/grid-элементы подчиняются правилам контейнера, а не обычному потоку;
- `display: contents` убирает коробку элемента, оставляя детей;
- `position: sticky` остаётся в потоке, но «прилипает» при прокрутке.

```css
.layout {
  display: flow-root; /* создаёт BFC и содержит float-детей */
}
```

Поток важен для доступности: визуальный порядок должен совпадать с логическим. Flex `order`, Grid `dense`, абсолютное позиционирование могут поставить элементы визуально иначе, чем они идут в DOM, и сломать навигацию с клавиатуры.

### Как центрировать элемент по горизонтали и вертикали в CSS?

Самые надёжные способы:

**Grid:**

```css
.parent {
  display: grid;
  place-items: center;
  min-block-size: 100dvh;
}
```

**Flexbox:**

```css
.parent {
  display: flex;
  align-items: center;
  justify-content: center;
  min-block-size: 100dvh;
}
```

**Блочный элемент по горизонтали:**

```css
.child {
  inline-size: min(100%, 40rem);
  margin-inline: auto;
}
```

**Абсолютное позиционирование** — когда элемент нужно вырвать из потока:

```css
.parent { position: relative; }

.child {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 50%;
  translate: -50% -50%;
}
```

Современные альтернативы:

- `margin: auto` внутри flex/grid работает и по вертикали, и по горизонтали;
- `place-self: center` для отдельного grid-элемента;
- `align-content: center` на блочном контейнере с `min-height` (поддержка современная);
- `translate` вместо `transform: translate()` — отдельное свойство, читается проще.

Не используйте `height: 100vh` на мобильных без необходимости: адресная строка меняет высоту. `100dvh` учитывает динамический viewport, `100svh` — минимальный.

Для текста внутри блока достаточно `text-align: center`, но это не вертикальное центрирование.

## Позиционирование и наложение

### Какие есть значения у свойства position, и когда стоит использовать каждый из них?

```css
.box { position: static; }   /* по умолчанию */
.box { position: relative; }
.box { position: absolute; }
.box { position: fixed; }
.box { position: sticky; }
```

- **`static`** — обычный поток. `top/left/z-index` не действуют.
- **`relative`** — остаётся в потоке, но визуально смещается через `inset`. Часто используется как «якорь» для абсолютных детей.
- **`absolute`** — вырывается из потока, позиционируется относительно ближайшего содержащего блока (предок с `position != static`, `transform`, `filter`, `contain`, `container-type` и т.п.). Если такого нет — относительно initial containing block.
- **`fixed`** — относительно viewport, но предок с `transform`/`filter`/`contain` может стать содержащим блоком. Часто используется для «закреплённых» панелей.
- **`sticky`** — гибрид: остаётся в потоке, пока не достигнет порога (`top`, `bottom`, `left`, `right`), затем «прилипает» в пределах родителя.

```css
.toolbar {
  position: sticky;
  inset-block-start: 0;
  z-index: 10;
}
```

Для `sticky` нужны:

- заданный порог (`top: 0` и т.п.);
- прокручиваемый предок;
- достаточно высокий родитель;
- отсутствие `overflow: hidden` у предка, который создаёт скролл-контейнер и мешает «прилипанию».

Современная альтернатива для тултипов и поповеров — **anchor positioning**: `anchor-name`, `position-anchor`, `anchor()`, `position-try-fallbacks`. Поддержка выравнивается, поэтому используйте с fallback.

### Что такое z-index в CSS?

`z-index` задаёт порядок наложения по оси Z внутри **stacking context** (контекста наложения).

```css
.modal {
  position: fixed;
  z-index: 100;
}
```

Важно:

- `z-index` работает у позиционированных элементов и у flex/grid-детей (даже без `position`);
- он не сравнивает элементы из разных stacking context: контекст родителя решает, куда попадёт всё его содержимое;
- `z-index: 9999` не «выше всего», если родитель создаёт контекст с меньшим z-index.

Stacking context создают:

- корень документа;
- `position` + `z-index` (не `auto`);
- `opacity < 1`;
- `transform`, `translate`, `rotate`, `scale`, `filter`, `backdrop-filter`;
- `mix-blend-mode`, `isolation: isolate`;
- `will-change` с соответствующим свойством;
- `contain: paint/layout`, `container-type`;
- `position: fixed` и `position: sticky` (всегда).

Top layer (модальные `<dialog>`, `popover`, fullscreen) рисуется выше обычных stacking context, независимо от `z-index`.

Практика:

- задайте шкалу слоёв через токены (`--z-dropdown: 100`, `--z-modal: 300`);
- используйте `isolation: isolate` на компоненте, чтобы его внутренние z-index не воевали с соседями;
- не поднимайте z-index без понимания, какой контекст создаёт родитель.

### Объясните, в каком случае вы бы использовали функцию translate() вместо абсолютного позиционирования?

`translate()` (или отдельное свойство `translate`) сдвигает элемент визуально, **не меняя его места в потоке**.

```css
.badge {
  translate: 0 -0.5rem;
  transition: translate 150ms ease;
}
```

Когда лучше `translate()`:

- hover-эффекты, «подпрыгивание», лёгкие сдвиги;
- анимации: `transform`/`translate` часто выполняются на compositor, без layout;
- нужно сохранить влияние элемента на соседей;
- сдвиг в процентах от собственного размера (`translate: -50% -50%`);
- нужно избежать создания нового потока и пересчёта геометрии.

Когда лучше `position: absolute`:

- элемент должен перекрывать другие и не занимать место (tooltip, dropdown, overlay);
- нужна привязка к координатам родителя;
- элемент существует вне обычного порядка (модальное окно, всплывающая панель);
- нужно позиционировать относительно контейнера, а не самого себя.

```css
/* абсолютное позиционирование + translate для центрирования */
.overlay {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 50%;
  translate: -50% -50%;
}
```

Помните: `transform`/`translate` создают stacking context и containing block для `fixed`-потомков. Это может неожиданно изменить поведение вложенных элементов.

### За что отвечает свойство float и какие принимает значения?

`float` вынимает элемент из нормального потока и прижимает его к краю контейнера, позволяя тексту и строчным элементам обтекать его.

```css
.figure {
  float: inline-end;
  inline-size: 16rem;
  margin-inline-start: 1rem;
  margin-block-end: 0.5rem;
}
```

Значения: `left`, `right`, `none`, `inline-start`, `inline-end`.

Особенности:

- float-элемент не занимает место в потоке, но влияет на line boxes;
- он создаёт BFC и может влиять на схлопывание margin;
- родитель может «схлопнуться» по высоте — исторический clearfix;
- `clear: left | right | both` запрещает обтекание;
- современный способ containment — `display: flow-root` на родителе.

```css
.clearfix {
  display: flow-root;
}
```

Где float уместен сегодня:

- обтекание изображения текстом;
- `shape-outside` для сложного обтекания;
- старые email-шаблоны.

Где нет:

- колонки страницы, сетки карточек, выравнивание — для этого есть Flexbox/Grid.

Исторический clearfix с `::after { content: ""; display: table; clear: both; }` знать полезно, но в новом коде достаточно `flow-root`.
