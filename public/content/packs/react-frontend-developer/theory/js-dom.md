## DOM: как устроен документ

### Можете объяснить концепцию модели документа (DOM)?

DOM (Document Object Model) — программное представление HTML-документа в виде дерева узлов. Браузер разбирает разметку и строит это дерево; JavaScript работает не с текстом HTML, а с объектами: элементами, текстовыми узлами, комментариями, документом.

```js
const article = document.createElement('article');
const title = document.createElement('h2');
title.textContent = 'Async в браузере';

article.append(title, 'Текст параграфа');
document.body.append(article);
```

Что важно понимать:

- DOM — это API, а не сама отрисовка. Отдельно существуют CSSOM и этапы layout/paint; изменение DOM лишь помечает страницу как «грязную».
- Узлы бывают разных типов: `Element`, `Text`, `Comment`, `Document`, `DocumentFragment`. Текст внутри элемента — отдельный узел, поэтому `childNodes` и `children` дают разное.
- Дерево живое: добавление элемента сразу меняет навигацию (`parentElement`, `children`, `nextElementSibling`).
- Изменения батчатся браузером: несколько мутаций подряд приводят к одному пересчёту layout перед следующим кадром, но чтение геометрии (`offsetHeight`, `getBoundingClientRect`) между записями вызывает принудительный reflow.
- `DocumentFragment` позволяет собрать поддерево вне документа и вставить его одной операцией.

```js
const fragment = document.createDocumentFragment();
for (const item of items) {
  const li = document.createElement('li');
  li.textContent = item.title;
  fragment.append(li);
}
list.replaceChildren(fragment); // одна вставка вместо N
```

DOM в браузере — часть платформы, а не языка JavaScript. Поэтому `document` нет в Node.js, а `Element` нельзя «поднять» в отдельный поток: в worker доступен только `OffscreenCanvas` и ограниченный набор API.

### Какие методы есть для взаимодействия с элементами DOM?

Методы делятся на группы: поиск, создание, вставка, удаление, атрибуты и состояние.

**Поиск:**

```js
const el = document.getElementById('app');
const first = document.querySelector('.card');
const all = document.querySelectorAll('.card');
```

**Создание и вставка** (современные методы принимают и узлы, и строки):

```js
const card = document.createElement('article');
card.className = 'card';

card.append('Заголовок', document.createElement('hr')); // в конец
card.prepend(icon);                                     // в начало
card.before(badge);                                     // перед элементом
card.after(note);                                       // после элемента
parent.replaceChild(card, oldCard);
list.replaceChildren(card, otherCard);                  // заменить всё содержимое
parent.insertBefore(card, reference);
```

**Удаление и клонирование:**

```js
card.remove();
const copy = card.cloneNode(true); // true — с потомками
```

**Атрибуты, классы, стили, текст:**

```js
el.setAttribute('aria-expanded', 'true');
el.getAttribute('href');
el.toggleAttribute('hidden', true);
el.dataset.userId = '42';           // data-user-id
el.classList.add('is-open');
el.style.setProperty('--gap', '12px');
el.textContent = 'Новый текст';
```

**Связи и геометрия:**

```js
el.closest('[data-row]');
el.matches(':disabled');
el.contains(other);
const rect = el.getBoundingClientRect();
```

Практические предпочтения: `append`/`prepend`/`replaceChildren` вместо `appendChild`/`innerHTML`, `textContent` вместо `innerHTML` для данных, `classList` вместо `className +=`, `dataset` для data-атрибутов. `innerHTML` оставляйте для доверенной статической разметки.

### Какие методы DOM вы знаете для поиска элементов?

Основные точки входа:

| Метод | Что возвращает | Живость |
| --- | --- | --- |
| `getElementById(id)` | `Element \| null` | — |
| `getElementsByClassName(names)` | `HTMLCollection` | живая |
| `getElementsByTagName(tag)` | `HTMLCollection` | живая |
| `querySelector(selector)` | первый `Element \| null` | — |
| `querySelectorAll(selector)` | `NodeList` | статическая |
| `closest(selector)` | ближайший предок (или сам элемент) | — |
| `matches(selector)` | `boolean` | — |

```js
const app = document.getElementById('app');
const cards = app.querySelectorAll('.card[data-state="open"]');
const firstButton = app.querySelector('button');
const row = firstButton.closest('[data-row]');
```

Дополнительно:

- поиск можно начинать с любого элемента, а не только с `document` — это сужает область и ускоряет селектор;
- `:scope` ограничивает селектор текущим элементом: `el.querySelectorAll(':scope > li')`;
- `form.elements` даёт доступ к контролам формы по имени;
- `document.links`, `document.forms`, `document.images` — legacy-коллекции, редко нужны;
- `CSS.escape(value)` обязателен, если значение подставляется в селектор;
- невалидный селектор в `querySelector` бросает `SyntaxError`, а не возвращает `null`.

```js
const name = 'user card';
const escaped = CSS.escape(name);
const node = document.querySelector(`[data-name="${escaped}"]`);
```

По производительности `getElementById` формально самый дешёвый, но разница на реальных страницах незначима; важнее не выполнять поиск в цикле и не читать layout без необходимости. `querySelectorAll` возвращает статический снимок — удобно, когда список меняется во время обхода.

### Что такое живая коллекция DOM?

Живая коллекция — объект, который автоматически отражает текущее состояние документа. Это не массив и не снимок: при добавлении или удалении подходящих элементов меняются `length` и содержимое.

```js
const items = document.getElementsByTagName('li');
console.log(items.length); // 3

document.querySelector('ul').append(document.createElement('li'));
console.log(items.length); // 4 — коллекция обновилась сама
```

Живые: `getElementsByTagName`, `getElementsByClassName`, `children`, `childNodes`, `document.forms`.

Статические: `querySelectorAll` (NodeList-снимок), `Array.from(...)`, spread.

```js
const snapshot = document.querySelectorAll('li'); // не изменится
const array = [...document.getElementsByTagName('li')]; // явный снимок
```

Почему это важно:

- обход живой коллекции с одновременной мутацией может зациклиться или пропустить элементы;
- `HTMLCollection` не имеет `forEach`, `NodeList` из `querySelectorAll` имеет;
- живая коллекция пересчитывается при обращении — в горячем цикле это заметно;
- для React и любого кода, который сравнивает «до/после», нужен снимок, иначе сравнение всегда даст «равно».

```js
// Опасно: коллекция живая, условие меняется по ходу цикла
for (let i = 0; i < list.children.length; i++) {
  if (shouldRemove(list.children[i])) list.children[i].remove();
}

// Надёжно: снимок
for (const child of [...list.children]) {
  if (shouldRemove(child)) child.remove();
}
```

### Работа с классами на элементах DOM?

Для классов есть `classList` — `DOMTokenList` с методами `add`, `remove`, `toggle`, `replace`, `contains`. Он работает с отдельными токенами и не ломает соседние классы, в отличие от ручной склейки `className`.

```js
const el = document.getElementById('panel');

el.classList.add('is-open');
el.classList.add('is-open', 'is-animated'); // несколько сразу
el.classList.remove('is-loading');
el.classList.toggle('is-hidden');           // добавит или уберёт
el.classList.toggle('is-active', isActive); // явное состояние
el.classList.replace('is-old', 'is-new');
el.classList.contains('is-open');           // true/false
```

Что нужно знать:

- `classList` — не массив; обход через `for...of`, снимок через `[...el.classList]`;
- у SVG-элементов `className` — объект `SVGAnimatedString`, поэтому `classList` там обязателен;
- `className = 'x'` полностью заменяет набор классов, `classList.add` — дополняет;
- имена классов чувствительны к регистру в standards mode; в quirks mode селекторы классов сравниваются без учёта регистра;
- состояние лучше выражать одним классом-модификатором, а не комбинацией противоречивых;
- для скрытия предпочтительнее атрибут `hidden` или `aria-hidden` + CSS, а не класс, который никто не проверяет;
- `classList` меняет только атрибут, CSS-переходы запускаются браузером на следующем кадре — иногда нужен `requestAnimationFrame` между добавлением класса и изменением свойства.

```js
// Плавное появление: сначала класс, затем свойство на следующем кадре
el.hidden = false;
el.classList.add('is-visible');
requestAnimationFrame(() => el.style.opacity = '1');
```

Не используйте классы как хранилище данных — для этого есть `dataset`, а для состояния доступности — ARIA-атрибуты.

### Как изменить текст содержимого HTML-элемента?

Для текста используйте `textContent` — он безопасен и не парсит разметку.

```js
const el = document.getElementById('message');
el.textContent = 'Новый текст';       // весь текст внутри заменён
el.textContent;                        // прочитать всё текстовое содержимое
```

Альтернативы и их особенности:

- `innerText` — «отрендеренный» текст: учитывает CSS (`display: none` не попадёт), схлопывает пробелы, вызывает пересчёт layout при чтении. Подходит, когда нужен именно видимый текст.
- `insertAdjacentText(position, text)` — вставить текст, не трогая соседние узлы: `beforebegin`, `afterbegin`, `beforeend`, `afterend`.
- `replaceChildren('текст')` — заменить содержимое одним текстовым узлом.
- `innerHTML` — только для доверенной разметки; с пользовательскими данными это XSS.

```js
el.insertAdjacentText('beforeend', ' (черновик)');
el.replaceChildren(document.createTextNode('Только текст'));
```

Важные нюансы:

- `textContent` возвращает текст и из `script`/`style`, и из скрытых элементов; `innerText` — только видимый;
- установка `textContent` удаляет всех потомков, включая обработчики и состояние;
- для полей формы текст не меняется через `textContent`: у `input`/`textarea` есть свойство `value`, а `textContent` у `textarea` задаёт начальное значение;
- если нужен текст с переносами, используйте CSS `white-space: pre-line`, а не `<br>` из строки.

```js
input.value = 'Новое значение';        // контрол
textarea.value = 'Строка 1\nСтрока 2'; // контрол
output.textContent = 'Готово';          // обычный элемент
```

### В чем разница между innerHTML и innerText?

`innerHTML` возвращает или задаёт HTML-разметку внутри элемента: теги сохраняются, при записи браузер **парсит** строку и создаёт новые узлы. `innerText` работает с видимым текстом: теги отбрасываются, учитывается CSS и переносы.

```html
<div id="box"><strong>Текст</strong> и <span hidden>секрет</span></div>
```

```js
box.innerHTML;  // '<strong>Текст</strong> и <span hidden>секрет</span>'
box.innerText;  // 'Текст и' — только видимое, с учётом layout
box.textContent; // 'Текст и секрет' — весь текст, без парсинга
```

Ключевые различия:

| Свойство | `innerHTML` | `innerText` | `textContent` |
| --- | --- | --- | --- |
| Парсит HTML | Да | Нет | Нет |
| Учитывает CSS/видимость | Нет | Да | Нет |
| Стоимость чтения | Парсинг/сериализация | Пересчёт layout | Дёшево |
| Безопасность при вставке данных | XSS | Безопасно | Безопасно |

**Риск `innerHTML`.** Любая строка, пришедшая от пользователя, из API или из URL, может содержать `<img src=x onerror=...>` или `<svg onload=...>`. Браузер выполнит это в контексте вашего origin.

```js
// Опасно: XSS
comment.innerHTML = userComment;

// Безопасно для текста
comment.textContent = userComment;

// Если разметка действительно нужна — санитизация и Trusted Types
comment.innerHTML = DOMPurify.sanitize(userComment);
```

Дополнительно:

- `innerHTML +=` пересоздаёт всех потомков: обработчики теряются, состояние полей сбрасывается, ссылки на узлы становятся невалидными;
- `innerHTML` не выполняет `<script>`, но вставленные обработчики-атрибуты (`onerror`, `onload`) срабатывают, а `javascript:`-ссылки — при клике; этого достаточно для атаки;
- в проектах с CSP и Trusted Types присваивание `innerHTML` строкой может быть запрещено политикой; используйте `trustedTypes.createPolicy` или шаблоны;
- для вставки фрагмента из доверенного шаблона лучше `<template>` + `cloneNode`, а не конкатенация строк;
- `outerHTML` заменяет сам элемент целиком — ссылка на него после этого указывает на устаревший узел.

## События

### Что такое событие в контексте DOM и как его можно обработать?

Событие — сигнал платформы о том, что что-то произошло: клик, ввод, загрузка ресурса, изменение размера, ответ сети. Событие проходит по дереву DOM, а обработчики — функции, которые вызываются в подходящий момент.

```js
const button = document.getElementById('save');

button.addEventListener('click', (event) => {
  console.log('клик по', event.currentTarget);
});
```

Способы подписки:

- `addEventListener(type, handler, options)` — основной и предпочтительный: несколько обработчиков, фазы, `once`, `passive`, `signal`;
- `element.onclick = handler` — один обработчик, перезаписывается, нет фазы захвата;
- HTML-атрибут `onclick="..."` — смешивает разметку и логику, плохо сочетается с CSP; в современном коде не используется.

```js
const controller = new AbortController();

button.addEventListener('click', onClick, { signal: controller.signal });
window.addEventListener('scroll', onScroll, { passive: true });

// Снять все слушатели разом
controller.abort();
```

Событие можно не только слушать, но и создавать (`dispatchEvent`), а также останавливать его распространение или отменять поведение по умолчанию. `dispatchEvent` синхронный: обработчики выполняются до его возврата.

### Что такое объект события в JavaScript? Какие свойства он содержит?

Объект события — экземпляр `Event` (или подкласса: `MouseEvent`, `KeyboardEvent`, `PointerEvent`, `SubmitEvent`) с информацией о произошедшем. Он создаётся платформой и передаётся в каждый обработчик.

```js
button.addEventListener('click', (event) => {
  console.log(event.type);          // 'click'
  console.log(event.target);        // элемент, где событие возникло
  console.log(event.currentTarget); // элемент, на котором сейчас работает обработчик
  console.log(event.isTrusted);     // true для действий пользователя
});
```

Основные свойства:

- `type`, `target`, `currentTarget`, `eventPhase`;
- `bubbles`, `cancelable`, `defaultPrevented`, `composed`;
- `timeStamp` (время от начала навигации, не `Date.now()`);
- `detail` — дополнительные данные (для `CustomEvent` и кликов);
- `composedPath()` — путь от цели до корня, включая shadow DOM.

Для указателя: `clientX/clientY` (viewport), `pageX/pageY` (документ), `offsetX/offsetY`, `button`, `buttons`, `pointerId`, `pointerType`, `pressure`. Для клавиатуры: `key` (символ с учётом раскладки), `code` (физическая клавиша), `repeat`, `ctrlKey`/`shiftKey`/`altKey`/`metaKey`. Для формы: `SubmitEvent.submitter`, `InputEvent.data`, `inputType`.

```js
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.isComposing) submit(); // isComposing — для IME
});
```

Методы: `preventDefault()`, `stopPropagation()`, `stopImmediatePropagation()`, `composedPath()`. `currentTarget` обнуляется после завершения обработки — не сохраняйте его в замыкании, сохраните `target` или конкретный элемент.

### Какие есть фазы события?

Событие проходит три фазы:

1. **Capture (погружение)** — от `window`/`document` вниз к цели.
2. **Target** — на самом целевом элементе.
3. **Bubble (всплытие)** — от цели обратно вверх.

```js
outer.addEventListener('click', () => console.log('capture outer'), { capture: true });
inner.addEventListener('click', () => console.log('bubble inner'));
button.addEventListener('click', () => console.log('target'));
```

Порядок для клика по `button` внутри `inner` внутри `outer`:

```text
capture outer → target → bubble inner
```

Детали, которые проверяют на собеседовании:

- по умолчанию `addEventListener` регистрирует обработчик на фазе всплытия;
- `{ capture: true }` (или третий аргумент `true`) — на фазе погружения;
- на самом целевом элементе обработчики вызываются в порядке регистрации, независимо от флага `capture`;
- не все события всплывают: `focus`/`blur` не всплывают (есть `focusin`/`focusout`), `mouseenter`/`mouseleave` не всплывают, `scroll` на элементе не всплывает (но всплывает на `document` в некоторых случаях), `load`/`error` на ресурсах — нет;
- `event.eventPhase` позволяет узнать текущую фазу (1 — capture, 2 — target, 3 — bubble).

```js
document.addEventListener('focusin', onFocus);   // вместо focus + capture
form.addEventListener('submit', onSubmit);       // submit всплывает
```

Полный набор опций `addEventListener`:

```js
el.addEventListener('click', handler, {
  capture: false,
  once: true,       // автоматически снимается после первого вызова
  passive: true,    // обещает не вызывать preventDefault (лучше для scroll/touch)
  signal,           // снятие через AbortController
});
```

`{ passive: true }` для `touchstart`/`wheel`/`scroll` убирает блокировку прокрутки, но внутри такого обработчика `preventDefault()` игнорируется.

### Как остановить всплытие события в JavaScript и для чего это нужно?

`event.stopPropagation()` прекращает движение события к следующим узлам: обработчики выше по дереву не вызовутся. `event.stopImmediatePropagation()` дополнительно отменяет остальные обработчики на текущем элементе.

```js
menu.addEventListener('click', (event) => {
  event.stopPropagation(); // клик внутри меню не закроет его
});

document.addEventListener('click', () => closeMenu());
```

Когда это уместно:

- вложенные интерактивные области (меню внутри кликабельной карточки, кнопка внутри ссылки);
- модальное окно, клик по подложке которого не должен доходить до страницы;
- виджет, который не должен реагировать на глобальные горячие клавиши.

Почему этим не стоит злоупотреблять:

- ломается делегирование: обработчик на контейнере не увидит событие;
- ломается аналитика и глобальные слушатели (закрытие по клику вне, трекинг);
- причина и следствие становятся неочевидными: «почему не работает клик снаружи?»;
- `stopPropagation` **не отменяет** поведение по умолчанию — для этого нужен `preventDefault`.

```js
// Аккуратная альтернатива: проверить, был ли клик внутри
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) closeMenu();
});
```

В React `event.stopPropagation()` работает через синтетическую систему, но эффект тот же; для порталов событие всплывает по React-дереву, а не по DOM, что иногда удивляет.

### Как можно отменить действие по умолчанию при возникновении события и где это применяется?

`event.preventDefault()` отменяет встроенное поведение браузера, если событие отменяемое (`event.cancelable === true`). Распространение события при этом продолжается.

```js
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  save(new FormData(form));
});

link.addEventListener('click', (event) => {
  event.preventDefault();
  router.navigate(link.href); // навигация без перезагрузки
});
```

Типичные применения:

- валидация и отправка формы через `fetch` вместо полной перезагрузки;
- SPA-навигация по ссылкам с сохранением модификаторов (`ctrl`, `meta`, средняя кнопка);
- кастомные контекстные меню и drag-and-drop;
- блокировка прокрутки при открытом модальном окне (но лучше `overflow: hidden` на `html`);
- отмена перехода по `javascript:`-ссылке — хотя такие ссылки лучше не использовать вовсе.

```js
// Не мешаем открывать ссылку в новой вкладке
link.addEventListener('click', (event) => {
  if (event.defaultPrevented) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(link.href);
});
```

Что важно помнить:

- `preventDefault` не останавливает всплытие, `stopPropagation` не отменяет поведение — это разные вещи;
- в passive-обработчике `preventDefault()` игнорируется (и может дать предупреждение в консоли);
- `return false` работает только в inline-атрибутах и legacy-свойствах (`onclick`), в `addEventListener` он ничего не делает;
- отмена `wheel`/`touchmove` ухудшает прокрутку; для своих жестов используйте `touch-action` в CSS.

### Как создать и инициировать пользовательское событие в JavaScript?

Пользовательское событие создают через `CustomEvent`, если нужны данные, или `Event`, если данных нет. Отправка — `dispatchEvent`, она синхронная: обработчики выполняются до возврата.

```js
const cartUpdated = new CustomEvent('cart:updated', {
  detail: { items: 3, total: 4200 },
  bubbles: true, // поднимется к предкам
});

document.addEventListener('cart:updated', (event) => {
  badge.textContent = event.detail.items;
});

document.body.dispatchEvent(cartUpdated);
```

Свойства и нюансы:

- `detail` может быть любым значением, но не копируется — это ссылка на объект;
- `bubbles: true` нужен, если слушатель выше по дереву; `composed: true` — если событие должно выйти из shadow DOM;
- `cancelable: true` позволяет слушателю вызвать `preventDefault()`, а `dispatchEvent` вернёт `false`;
- имя события в нижнем регистре с двоеточием (`cart:updated`) снижает риск конфликта с нативными;
- `isTrusted` у таких событий всегда `false`; это не отключает активационное поведение (синтетический `click()` по чекбоксу или ссылке сработает), но часть привилегированных API требует пользовательской активации;
- событие не сохраняет историю: если слушателя ещё нет, оно просто потеряется.

```js
const event = new Event('app:ready', { bubbles: true });
const notCanceled = window.dispatchEvent(event);
console.log(notCanceled); // true, если никто не вызвал preventDefault
```

Где применять: коммуникация между независимыми компонентами (виджет и хост-страница), интеграция со сторонним кодом, телеметрия, мост между vanilla-кодом и фреймворком. Для состояния внутри приложения обычно лучше явные вызовы или хранилище: глобальная шина событий плохо отслеживается и легко превращается в скрытые зависимости.

### В чем разница между событиями mouseleave и mouseout в JavaScript?

Оба срабатывают, когда курсор уходит с элемента, но по-разному относятся к дочерним элементам.

- `mouseout` всплывает и срабатывает при переходе **на любой дочерний элемент** — событие «покинул элемент или его потомка».
- `mouseleave` не всплывает и срабатывает только когда курсор покинул элемент **вместе со всеми потомками**.

```js
card.addEventListener('mouseleave', () => console.log('курсор вне карточки'));
card.addEventListener('mouseout', (event) => {
  console.log('ушли с', event.target, '→', event.relatedTarget);
});
```

Практическое следствие: `mouseout` на контейнере с вложенными элементами сработает много раз (при каждом переходе между детьми), `mouseleave` — один раз.

```js
// Подсветка: mouseleave не «мигает» при движении внутри
card.addEventListener('mouseleave', () => card.classList.remove('is-hovered'));
```

Что ещё стоит знать:

- парные события: `mouseover`/`mouseout` (всплывают), `mouseenter`/`mouseleave` (не всплывают);
- `relatedTarget` показывает, откуда/куда ушёл курсор; `null` — если ушли за пределы окна;
- для делегирования подходят только всплывающие `mouseover`/`mouseout`, `mouseenter`/`mouseleave` делегировать нельзя;
- на сенсорных экранах поведение эмуляции мыши отличается — для универсальной логики используйте Pointer Events (`pointerenter`/`pointerleave`, `pointerover`/`pointerout`);
- для визуального hover в CSS есть `:hover`, и он надёжнее JS-класса.

### Зачем необходимо удалять обработчики событий?

Слушатель удерживает ссылку на функцию, а функция — на замыкание и часто на элемент. Если слушатель остаётся на долгоживущем объекте (`window`, `document`, `body`), он не даёт собрать мусор и продолжает вызываться, даже когда компонент уже не нужен.

```js
function mountPanel(panel) {
  const onResize = () => layout(panel);
  window.addEventListener('resize', onResize);

  return () => window.removeEventListener('resize', onResize);
}
```

Когда удаление обязательно:

- одностраничное приложение: страница «размонтирована», а слушатели на `window` живы;
- слушатели на внешних объектах (`window`, `document`, `MediaQueryList`, `IntersectionObserver`, `WebSocket`);
- анимации, таймеры, подписки — всё, что продолжает работу после удаления элемента;
- повторное монтирование: без снятия обработчики дублируются.

```js
// Снять можно только ту же функцию с тем же capture
el.addEventListener('click', handler, { capture: true });
el.removeEventListener('click', handler, { capture: true });

// Или одним сигналом
const controller = new AbortController();
el.addEventListener('click', handler, { signal: controller.signal });
controller.abort();
```

Нюансы:

- `removeEventListener` требует ту же ссылку на функцию, тот же тип и то же значение `capture`; анонимную функцию снять нельзя;
- `{ once: true }` снимает обработчик автоматически после первого вызова;
- удаление элемента из DOM само по себе не снимает слушатели, но если на элемент больше нет ссылок, сборщик мусора может удалить всё вместе;
- `element.onclick = null` снимает только свойство, а не слушатели из `addEventListener`;
- в React очистка выполняется в `useEffect` через возвращаемую функцию; в vanilla-коде — в функции `destroy`/`dispose`.

## Делегирование событий

### Что такое делегирование событий в JavaScript?

Делегирование — приём, при котором один обработчик ставится на общего предка, а конкретный элемент определяется по `event.target`. Работает благодаря всплытию: событие с дочернего элемента поднимается к контейнеру.

```js
const list = document.getElementById('list');

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !list.contains(button)) return;

  console.log('действие:', button.dataset.action);
});
```

Почему `closest`, а не `event.target.matches`:

- внутри кнопки может быть `<span>` или `<svg>`, и `target` будет им, а не кнопкой;
- `closest` поднимается до нужного элемента и возвращает `null`, если клик был по пустому месту;
- проверка `list.contains(button)` защищает от выхода за пределы контейнера.

Преимущества:

- один слушатель вместо сотен — меньше памяти и подписок;
- динамически добавленные элементы работают без повторной привязки;
- проще очистка: снимается один обработчик;
- единая точка логики для списка, таблицы, меню.

Ограничения:

- нужны всплывающие события (`click`, `input`, `change`, `submit`, `keydown`); для `focus`/`blur` берите `focusin`/`focusout`;
- `stopPropagation` внутри дочернего обработчика ломает делегирование;
- для событий, не всплывающих из shadow DOM, нужен `composed: true` и `composedPath()`;
- проверка цели на каждом событии — небольшая, но реальная работа; при тысячах событий в секунду это заметно.

### Что такое делегирование событий JavaScript?

Делегирование (event delegation) — обработка событий на родителе вместо каждого потомка. Родитель перехватывает всплывшее событие и решает, к какому элементу оно относится.

```js
document.getElementById('parent').addEventListener('click', (event) => {
  const child = event.target.closest('.child');
  if (!child) return;
  console.log('нажат дочерний элемент:', child.textContent);
});
```

Зачем это нужно на практике:

- **динамические элементы**: строки таблицы, добавленные после загрузки, сразу работают;
- **меньше обработчиков**: одна подписка на список из 1000 элементов;
- **проще жизненный цикл**: при перерисовке контейнера не нужно перепривязывать слушатели;
- **единая логика**: все действия списка описаны в одном месте.

```js
// Делегирование для формы: ловим input у любого поля
form.addEventListener('input', (event) => {
  const field = event.target.closest('[data-field]');
  if (!field) return;
  validate(field);
});
```

Условия корректной работы: событие должно всплывать, цель нужно приводить к нужному элементу через `closest`, а обработчик — не вызывать `stopPropagation` на потомках. Если внутри есть вложенный интерактивный компонент со своим поведением, проверяйте его первым и выходите.

### Как работает event delegation, и как оно может повлиять на производительность приложений?

Механика: браузер поднимает событие от цели к корню, вызывая слушатели на каждом узле, у которого они есть. Делегирование использует этот проход: слушатель один, на контейнере, а разбор цели выполняется в JS.

```js
table.addEventListener('click', (event) => {
  const row = event.target.closest('tr[data-id]');
  if (!row) return;
  selectRow(row.dataset.id);
});
```

Влияние на производительность:

- **память**: один слушатель вместо N функций и N замыканий. Для длинных списков и виртуализированных таблиц это существенно;
- **скорость установки**: не нужно обходить DOM при каждом рендере;
- **динамика**: новые узлы не требуют подписки — меньше работы в hot path;
- **стоимость обработки**: всплытие само по себе дешёвое (глубина дерева невелика), но `closest` и `matches` на каждом событии добавляют работу; для `mousemove`/`pointermove`/`scroll` это может быть заметно, и там лучше троттлинг или `requestAnimationFrame`;
- **частота**: делегирование не уменьшает число событий, только число слушателей. Если обработчик тяжёлый, выигрыша не будет.

Когда делегирование вредит:

- событие не всплывает (`focus`, `blur`, `mouseenter`, `mouseleave`, `load`);
- вложенные компоненты вызывают `stopPropagation`, и контейнер перестаёт получать события;
- нужна точная семантика «вошёл/вышел» для каждого элемента — тогда проще навесить `mouseenter`/`mouseleave` на элементы;
- shadow DOM: цель ретаргетится, и снаружи виден хост, а не внутренний узел; нужен `composedPath()`.

Практическое правило: делегируйте клики, ввод и submit на стабильный контейнер; для высокочастотных событий ограничивайте частоту; не делегируйте то, что не всплывает.

## Браузерные API

### Что такое HTML5 History API и как его использовать для управления навигацией без перезагрузки страницы?

History API позволяет менять URL и хранить состояние, не перезагружая документ. На нём построен роутинг SPA: адресная строка отражает экран, кнопки «назад/вперёд» работают, а сервер отдаёт один HTML.

Основные методы:

```js
// Добавить запись в историю
history.pushState({ page: 'settings' }, '', '/settings');

// Заменить текущую запись (фильтры, пагинация — чтобы не засорять историю)
history.replaceState({ page: 'settings', tab: 'profile' }, '', '/settings?tab=profile');

// Прочитать состояние текущей записи
console.log(history.state);

// Перемещение по истории
history.back();
history.forward();
```

Второй аргумент (title) исторически игнорируется браузерами — передавайте пустую строку. Третий аргумент должен быть same-origin URL; иначе будет исключение.

Маршрутизация строится из двух частей: перехват переходов и реакция на кнопки браузера.

```js
function render(pathname, state) {
  // здесь выбирается экран по pathname/state
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-link]');
  if (!link) return;
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  history.pushState({ from: location.pathname }, '', link.href);
  render(link.pathname, history.state);
});

window.addEventListener('popstate', (event) => {
  render(location.pathname, event.state); // назад/вперёд
});
```

Что важно знать:

- `pushState`/`replaceState` **не вызывают** `popstate` — UI обновляйте сами;
- `popstate` приходит при переходе по истории, но не при `pushState`; `event.state` может быть `null`;
- состояние хранится структурным клонированием и ограничено по размеру; большие данные — в IndexedDB, в state только идентификатор;
- `history.scrollRestoration = 'manual'` отключает автоматическое восстановление прокрутки, если вы управляете ей сами;
- сервер должен отдавать `index.html` на любой путь SPA (fallback), иначе прямой заход по `/settings` даст 404;
- для хеш-роутинга есть `hashchange`, но path-based URL предпочтительнее для SEO и аналитики;
- Navigation API (`window.navigation`) с перехватом навигаций стал Baseline в 2026 году и поддерживается во всех основных браузерах; History API остаётся рабочим вариантом для старых окружений и простых случаев.

### Какие есть хранилища в браузере и чем они отличаются?

| Хранилище | Объём | Тип данных | Синхронность | Жизнь | Доступно JS |
| --- | --- | --- | --- | --- | --- |
| `localStorage` | ~5–10 МБ | строки | синхронное | до очистки | да |
| `sessionStorage` | ~5–10 МБ | строки | синхронное | до закрытия вкладки | да |
| `IndexedDB` | сотни МБ+ | структурное клонирование | асинхронное | до очистки/вытеснения | да |
| Cookies | ~4 КБ на cookie | строки | синхронное (через `document.cookie`) | задаётся `Max-Age`/`Expires` | не `HttpOnly` |
| Cache Storage | квота origin | `Response`/`Request` | асинхронное | до очистки | да (глобальный `caches`) |
| OPFS | квота origin | файлы | асинхронное | до очистки | да |

**localStorage / sessionStorage.** Простой key-value, только строки, поэтому объекты сериализуют через `JSON.stringify`. Синхронные: чтение и запись блокируют main thread, поэтому большие объёмы и частые записи — плохая идея. `localStorage` общий для всех вкладок origin, изменения приходят другим вкладкам событием `storage`. `sessionStorage` уникален для вкладки (и её iframe).

```js
localStorage.setItem('theme', 'dark');
const theme = localStorage.getItem('theme'); // 'dark' | null

window.addEventListener('storage', (event) => {
  if (event.key === 'theme') applyTheme(event.newValue);
});
```

**IndexedDB.** Транзакционная база: объектные склады, индексы, курсоры, версии схемы. Асинхронная, подходит для больших наборов и офлайн-данных. Работать напрямую многословно — обычно берут обёртку (Dexie, `idb`). Структурное клонирование позволяет хранить `Date`, `Blob`, `Map`, но не функции и не DOM-узлы.

```js
const request = indexedDB.open('app', 1);
request.onupgradeneeded = () => {
  request.result.createObjectStore('notes', { keyPath: 'id' });
};
```

**Cookies.** Маленькие, автоматически уходят на сервер с каждым запросом к тому же origin. Для сессий используются `HttpOnly` (недоступны JS — защита от XSS), `Secure`, `SameSite`. Не подходят для больших данных и для клиентского кэша. Токены в `localStorage` доступны любому внедрённому скрипту, поэтому для сессий предпочтительнее `HttpOnly` cookie.

**Cache Storage** — хранилище пар `Request`/`Response`; доступно и в window, и в Service Worker: офлайн-оболочка, кэш ассетов. **OPFS** — файловая система в origin для больших бинарных данных.

Общее:

- всё привязано к origin (схема + домен + порт);
- квоту можно оценить через `navigator.storage.estimate()`; браузер вправе вытеснить данные, для важных — `navigator.storage.persist()`;
- в приватном режиме объём может быть сильно ограничен, а запись — падать;
- данные в `localStorage`/`IndexedDB` не шифруются: любой скрипт на странице их прочитает.

### Что такое requestAnimationFrame?

`requestAnimationFrame(callback)` просит браузер вызвать функцию перед следующей отрисовкой кадра и передаёт ей `DOMHighResTimeStamp`. Колбэки выполняются на этапе rendering, синхронно перед style/layout/paint, и группируются по кадрам.

```js
let frameId = 0;
let start = 0;

function animate(now) {
  if (!start) start = now;
  const progress = Math.min((now - start) / 300, 1);
  box.style.transform = `translateX(${progress * 200}px)`;
  if (progress < 1) frameId = requestAnimationFrame(animate);
}

frameId = requestAnimationFrame(animate);
// cancelAnimationFrame(frameId) — при размонтировании
```

Преимущества перед `setTimeout`:

- вызов привязан к кадру, а не к произвольной задержке — нет лишних кадров и рывков;
- браузер сам решает частоту: 60, 120 Гц или ниже при нагрузке;
- в фоновой вкладке колбэки не вызываются, работа не тратится зря;
- все изменения в одном кадре батчатся в один layout/paint.

Ограничения и практика:

- `requestAnimationFrame` не гарантирует 60 fps: если кадр занят, следующий вызов придёт позже;
- внутри колбэка не читайте layout без нужды: `offsetHeight`/`getBoundingClientRect` после записи стилей вызывают принудительный reflow. Читайте до записи;
- анимируйте `transform` и `opacity`, а не `top`/`width` — они не вызывают layout;
- учитывайте `prefers-reduced-motion`: при `reduce` либо не анимируйте, либо сокращайте движение;
- для отмены используйте `cancelAnimationFrame`, иначе цикл продолжит работать после ухода со страницы;
- для сложных анимаций есть Web Animations API (`element.animate`), который делает то же декларативно и умеет работать в compositor;
- таймстамп — это время от начала навигации, а не `Date.now()`; используйте его для расчёта прогресса.

### Как использовать API геолокации и сенсоров для создания интерактивных веб-приложений?

**Geolocation** даёт координаты устройства. API асинхронный, требует secure context (HTTPS или localhost) и разрешения пользователя; запрос лучше делать по действию пользователя, а не при загрузке.

```js
const options = {
  enableHighAccuracy: true, // GPS вместо сети, если доступно (медленнее, больше энергии)
  timeout: 10_000,
  maximumAge: 30_000,      // допустимый кэш координат
};

navigator.geolocation.getCurrentPosition(
  ({ coords }) => {
    console.log(coords.latitude, coords.longitude, coords.accuracy);
  },
  (error) => {
    // error.code: 1 — PERMISSION_DENIED, 2 — POSITION_UNAVAILABLE, 3 — TIMEOUT
    console.warn('геолокация:', error.message);
  },
  options,
);
```

Для отслеживания используется `watchPosition`, который возвращает идентификатор; его обязательно нужно снять, иначе подписка живёт до закрытия вкладки.

```js
const watchId = navigator.geolocation.watchPosition(onMove, onError, options);
// при уходе со страницы
navigator.geolocation.clearWatch(watchId);
```

Проверить разрешение заранее можно через Permissions API:

```js
const status = await navigator.permissions.query({ name: 'geolocation' });
if (status.state === 'granted') startTracking();
```

**Сенсоры.** `deviceorientation`/`devicemotion` дают ориентацию и ускорение; на iOS 13+ требуется явный запрос разрешения из жеста пользователя.

```js
async function enableOrientation() {
  if (typeof DeviceOrientationEvent?.requestPermission === 'function') {
    const state = await DeviceOrientationEvent.requestPermission();
    if (state !== 'granted') return;
  }

  window.addEventListener('deviceorientation', ({ alpha, beta, gamma }) => {
    // alpha — вокруг оси Z, beta — X, gamma — Y (градусы)
    tilt(alpha, beta, gamma);
  }, { passive: true });
}
```

Практические ограничения:

- точность геолокации зависит от устройства и окружения; `accuracy` в метрах нужно показывать или учитывать;
- координаты — персональные данные: спрашивайте разрешение осознанно, не логируйте их без нужды;
- сенсоры есть не на всех устройствах, а `Generic Sensor API` (`new Accelerometer()`, `new Gyroscope()`) до сих пор не во всех браузерах — используйте его как прогрессивное улучшение с fallback на события;
- `beta`/`gamma` зависят от ориентации экрана: учитывайте `screen.orientation.angle`;
- батарея: `enableHighAccuracy` и `watchPosition` заметно расходуют заряд, отключайте подписки, когда они не нужны;
- в iframe геолокация требует `allow="geolocation"`.

## Практика без библиотек

### Как создать простое модальное окно на чистом JavaScript без использования библиотек?

Современный ответ — использовать нативный `<dialog>`: он даёт модальность, Esc, фокус-ловушку, `::backdrop` и инертность фона без ручного кода.

```html
<button id="open-settings">Настройки</button>

<dialog id="settings" aria-labelledby="settings-title">
  <h2 id="settings-title">Настройки</h2>
  <p>Текст модального окна.</p>
  <form method="dialog">
    <button value="cancel">Отмена</button>
    <button value="save">Сохранить</button>
  </form>
</dialog>
```

```js
const dialog = document.getElementById('settings');
const opener = document.getElementById('open-settings');

opener.addEventListener('click', () => dialog.showModal());

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close('backdrop'); // клик по подложке
});

dialog.addEventListener('close', () => {
  // браузер сам возвращает фокус; opener.focus() — страховка для сложных случаев
  console.log('результат:', dialog.returnValue);
});
```

Почему это лучше самодельного `<div>`:

- `showModal()` делает фон инертным: клики и Tab не уходят на страницу;
- Esc закрывает окно и вызывает `cancel`, фокус возвращается автоматически;
- `::backdrop` стилизует подложку без отдельного элемента;
- `method="dialog"` закрывает форму и записывает `value` кнопки в `returnValue`.

```css
dialog::backdrop {
  background: rgb(0 0 0 / 0.5);
}

dialog[open] {
  border: 0;
  border-radius: 16px;
  max-width: min(560px, calc(100vw - 2rem));
}
```

Что добавить для продакшена: блокировку прокрутки страницы (`html:has(dialog[open]) { overflow: hidden }`), анимацию появления с учётом `prefers-reduced-motion`, ограничение высоты с внутренним скроллом, обработку `cancel`, если закрытие нужно подтверждать, и `aria-labelledby`/`aria-describedby`. Для старых браузеров без `<dialog>` нужен fallback, но в 2026 году это уже редкость. Главное — не показывать окно через `display: none/block` без управления фокусом: клавиатурный пользователь останется «за» окном.

### Как реализовать простой слайдер на чистом JavaScript без использования библиотек?

Слайдер — это трек со слайдами и управление. Важно не только переключение, но и доступность: клавиатура, подписи, объявление текущего слайда и отсутствие автопрокрутки без контроля.

```html
<section class="slider" aria-roledescription="карусель" aria-label="Скриншоты">
  <div class="slider__viewport" tabindex="0">
    <ul class="slider__track">
      <li class="slide">Слайд 1</li>
      <li class="slide">Слайд 2</li>
      <li class="slide">Слайд 3</li>
    </ul>
  </div>
  <button type="button" data-prev aria-label="Предыдущий слайд">‹</button>
  <button type="button" data-next aria-label="Следующий слайд">›</button>
  <p class="slider__status" aria-live="polite"></p>
</section>
```

```js
const slider = document.querySelector('.slider');
const track = slider.querySelector('.slider__track');
const slides = [...track.children];
const status = slider.querySelector('.slider__status');
let index = 0;

function show(next) {
  index = (next + slides.length) % slides.length;
  track.style.transform = `translateX(${-index * 100}%)`;

  slides.forEach((slide, i) => {
    const active = i === index;
    slide.toggleAttribute('inert', !active);
    slide.setAttribute('aria-hidden', String(!active));
  });

  status.textContent = `Слайд ${index + 1} из ${slides.length}`;
}

slider.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
slider.querySelector('[data-next]').addEventListener('click', () => show(index + 1));

slider.querySelector('.slider__viewport').addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') show(index - 1);
  if (event.key === 'ArrowRight') show(index + 1);
});

show(0);
```

```css
.slider__viewport { overflow: hidden; }
.slider__track {
  display: flex;
  margin: 0;
  padding: 0;
  list-style: none;
  transition: transform 300ms ease;
}
.slide { flex: 0 0 100%; }

@media (prefers-reduced-motion: reduce) {
  .slider__track { transition: none; }
}
```

Решения, которые стоит объяснить:

- `transform` вместо `left`/`display: none` — анимация на compositor, без layout на каждый шаг;
- `inert` и `aria-hidden` убирают неактивные слайды из фокуса и из дерева доступности; `display: none` тоже работает, но убивает переходы;
- `aria-live="polite"` объявляет смену слайда, но только по действию пользователя;
- кнопки — настоящие `<button>` с `aria-label`, поэтому работают с клавиатуры и скринридером;
- автопрокрутка допустима только с кнопкой паузы и остановкой при hover/focus (WCAG 2.2.2), иначе лучше её не делать;
- свайп добавляют через Pointer Events, но клики по кнопкам должны остаться как fallback;
- при уходе со страницы снимите слушатели и отмените анимационные кадры, если они есть.
