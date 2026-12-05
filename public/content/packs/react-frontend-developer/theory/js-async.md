## Колбэки: зачем они нужны

### Для чего нужны callback и что такое Callback Hell?

Колбэк — это функция, которую передают другой функции и вызывают позже: когда закончится операция, сработает событие или придёт ответ сети. Колбэк нужен, потому что результат асинхронной операции нельзя вернуть через `return`: к моменту возврата значения ещё нет.

```js
// Соглашение error-first: первый аргумент — ошибка, второй — результат
function loadUser(id, callback) {
  setTimeout(() => {
    if (id <= 0) callback(new Error('bad id'));
    else callback(null, { id, name: 'Ada' });
  }, 300);
}

loadUser(1, (err, user) => {
  if (err) return console.error(err);
  console.log(user.name);
});
```

**Callback Hell** — это не просто «много вложенности». Настоящие проблемы глубже:

- обработку ошибок приходится повторять на каждом уровне, и легко её потерять;
- последовательность шагов выражена вложенностью, а не линейным кодом;
- поток управления отдан наружу (inversion of control): вызываемая функция решает, когда и сколько раз вызвать колбэк;
- нет возвращаемого значения, поэтому нельзя собрать шаги в цепочку, повторить или отменить их;
- отмена и таймауты требуют ручных флагов.

```js
// Колбэки вкладываются, ошибки дублируются, отменить нельзя
getUser(id, (err, user) => {
  if (err) return done(err);
  getOrders(user, (err, orders) => {
    if (err) return done(err);
    getTotal(orders, (err, total) => {
      if (err) return done(err);
      done(null, total);
    });
  });
});
```

Современный ответ: колбэки остаются на низком уровне (события, `addEventListener`, `requestAnimationFrame`, Node-API), а прикладной код пишут на промисах и `async/await`, которые дают единый канал ошибок, композицию и читаемый порядок шагов.

## Промисы: базовые понятия

### Что такое промис и для чего он нужен?

`Promise` — объект, который представляет будущий результат асинхронной операции. У промиса три состояния: `pending`, `fulfilled`, `rejected`. Переход из `pending` возможен только один раз; после этого состояние и значение не меняются.

```js
const request = new Promise((resolve, reject) => {
  setTimeout(() => {
    const ok = Math.random() > 0.2;
    if (ok) resolve({ status: 200 });
    else reject(new Error('network failed'));
  }, 500);
});

request.then((data) => console.log(data.status)).catch((err) => console.error(err.message));
```

Executor выполняется **синхронно** в момент создания промиса, а обработчики `then` — всегда асинхронно, в микрозадаче. Поэтому `new Promise` не делает код асинхронным сам по себе: он только даёт способ сообщить результат позже.

Зачем нужен:

- единый канал ошибок вместо `if (err)` на каждом шаге;
- композиция: `then` возвращает новый промис, цепочки читаются сверху вниз;
- `Promise.all`/`allSettled`/`any`/`race` для групп операций;
- интеграция с `async/await` и с современными API (`fetch`, `AbortSignal`, streams).

Практические правила: не оборачивайте в `new Promise` то, что уже возвращает промис (`fetch`, `response.json()`); не создавайте промис ради синхронного значения — есть `Promise.resolve`. Промис не отменяется: для отмены нужен `AbortController` или собственный флаг.

### Перечислите свойства и методы промисов?

Публичного свойства с состоянием у промиса нет. Внутренние слоты `[[PromiseState]]` и `[[PromiseResult]]` недоступны из кода — именно поэтому нельзя синхронно прочитать результат. Наружу видны только методы прототипа и статические методы.

**Методы экземпляра:**

| Метод | Что делает |
| --- | --- |
| `then(onFulfilled, onRejected)` | Возвращает новый промис; результат колбэка попадает в него |
| `catch(onRejected)` | Сокращение для `then(undefined, onRejected)` |
| `finally(onFinally)` | Вызывается при любом исходе, значение/ошибку пропускает дальше |

```js
fetch('/api/user')
  .then((res) => res.json())
  .then((user) => console.log(user.name))
  .catch((err) => console.error('не удалось загрузить', err))
  .finally(() => spinner.hidden = true);
```

**Статические методы:** `Promise.resolve`, `Promise.reject`, `Promise.all`, `Promise.allSettled`, `Promise.any`, `Promise.race`, а также `Promise.withResolvers()` — удобный способ вынести `resolve`/`reject` наружу без ручного создания замыкания:

```js
const { promise, resolve, reject } = Promise.withResolvers();
button.addEventListener('click', () => resolve('clicked'), { once: true });
setTimeout(() => reject(new Error('timeout')), 3000);
await promise;
```

Важно: `then`/`catch`/`finally` **не читают** состояние синхронно и не превращают промис в значение. Любой доступ к результату — только через колбэк или `await`. Значение, возвращённое из `then`, оборачивается в промис; если вернуть промис — он «развернётся» (assimilation), а не станет вложенным.

### Расскажите про все методы Promise?

Кроме `then`/`catch`/`finally` у промиса есть статические комбинаторы. Они принимают итерируемое (обычно массив) и возвращают новый промис.

| Метод | Когда завершается | Результат | Поведение при ошибке |
| --- | --- | --- | --- |
| `Promise.all` | Когда завершились все | Массив значений в порядке входа | Отклоняется сразу при первой ошибке |
| `Promise.allSettled` | Когда завершились все | Массив `{ status, value }` / `{ status, reason }` | Никогда не отклоняется |
| `Promise.any` | При первом успехе | Значение первого успешного | `AggregateError`, если упали все |
| `Promise.race` | При первом завершении (успех или ошибка) | Значение/ошибка первого | Отклоняется, если первой пришла ошибка |

```js
const a = Promise.resolve(10);
const b = Promise.resolve(20);
const c = new Promise((resolve) => setTimeout(resolve, 1000, 30));

console.log(await Promise.all([a, b, c]));        // [10, 20, 30]
console.log(await Promise.race([a, c]));          // 10 — но c продолжает работать
```

Тонкости, которые спрашивают:

- `all`/`race`/`any` **не запускают** операции: промисы уже запущены в момент создания. Комбинатор только ждёт.
- `all` при первой ошибке теряет остальные результаты, но не отменяет операции. Отмена — отдельно, через `AbortController`.
- Пустой массив: `all` и `allSettled` сразу выполняются (`[]`), `any` сразу отклоняется с `AggregateError`, `race` остаётся навсегда в `pending`.
- `allSettled` удобен, когда часть запросов может упасть, а показать нужно всё, что получилось.

```js
const results = await Promise.allSettled(urls.map((url) => fetch(url, { signal })));
const failed = results.filter((r) => r.status === 'rejected');
```

### Цепочка промисов. Что это и для чего?

Цепочка — это последовательность `then`, где каждый вызов возвращает новый промис. Это позволяет выполнять асинхронные шаги по порядку, не вкладывая колбэки друг в друга.

Правила, которые надо знать точно:

- `then` всегда возвращает **новый** промис;
- обычное значение становится результатом следующего `then`;
- возвращённый промис разворачивается, а не вкладывается;
- `throw` внутри колбэка превращается в отклонение;
- если обработчик не передан, значение или ошибка проходят дальше без изменений;
- `finally` пропускает значение дальше, но его собственный `throw` или возвращённый отклонённый промис перекрывает результат.

```js
function fetchUser(id) {
  return fetch(`/api/users/${id}`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  });
}

fetchUser(7)
  .then((user) => fetch(`/api/orders?user=${user.id}`))
  .then((res) => res.json())
  .then((orders) => orders.filter((o) => o.paid))
  .catch((err) => console.error('шаг упал:', err))
  .finally(() => setLoading(false));
```

Зачем: линейный порядок шагов, один `catch` на всю цепочку, возможность вернуть цепочку из функции и продолжить её снаружи. Цепочка не делает шаги параллельными — они выполняются строго друг за другом. Для параллельной работы нужен `Promise.all`, а не цепочка.

### Что такое промисификация?

Промисификация — обёртка функции с колбэком в функцию, возвращающую промис. Она нужна, чтобы старые API (error-first колбэки, события) можно было использовать в цепочках и с `async/await`.

```js
// Было: callback(error, result)
function readConfig(path, callback) {
  fs.readFile(path, 'utf8', callback);
}

// Стало: Promise<result>
function readConfigAsync(path) {
  return new Promise((resolve, reject) => {
    fs.readFile(path, 'utf8', (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });
}
```

Что важно не потерять:

- **контекст**: если метод зависит от `this`, вызывайте `fn.call(this, ...args)`;
- **несколько результатов**: колбэк может отдавать больше одного значения — верните массив или объект;
- **ошибки**: проверяйте `err` и передавайте его в `reject`, иначе промис останется в `pending`;
- **однократность**: промис завершается один раз, а колбэк может вызываться многократно (события) — такие API лучше превращать в поток/асинхронный итератор, а не в промис.

В Node.js есть готовая утилита `util.promisify`, которая понимает соглашение error-first и символ `util.promisify.custom`:

```js
import { promisify } from 'node:util';
const readFile = promisify(fs.readFile);
```

На практике промисифицируют только legacy-API: современные модули (`node:fs/promises`, `node:timers/promises`, `fetch`) уже возвращают промисы, и оборачивать их повторно не нужно.

## async/await

### Для чего нужны Async/await?

`async/await` — синтаксис поверх промисов, который позволяет писать асинхронный код в порядке выполнения. Функция с `async` всегда возвращает промис: обычное значение оборачивается, `throw` превращается в отклонение.

```js
async function loadDashboard(userId, signal) {
  const res = await fetch(`/api/dashboard/${userId}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.widgets;
}
```

Что происходит на самом деле:

- `await` приостанавливает **только текущую функцию**, а не поток; остальной код продолжает работать;
- продолжение после `await` выполняется в микрозадаче, даже если awaited-значение не промис;
- ошибки ловятся обычным `try/catch`, потому что отклонение приходит в точку `await`;
- функция возвращает промис, поэтому её можно комбинировать с `Promise.all` и вызывать из другой async-функции.

```js
try {
  const widgets = await loadDashboard(1, signal);
  render(widgets);
} catch (err) {
  if (err.name === 'AbortError') return; // отмена — не ошибка интерфейса
  showError(err);
}
```

Частая ошибка — `await` в цикле, когда шаги независимы: получается последовательное выполнение. Независимые запросы запускают параллельно и ждут вместе:

```js
// последовательно: 3 × 300 мс
for (const id of ids) await load(id);

// параллельно: ~300 мс
await Promise.all(ids.map((id) => load(id)));
```

В модулях верхнего уровня доступен top-level `await`, но он задерживает выполнение модуля и его импортёров — используйте осознанно.

### Объясните разницу между последовательным и параллельным выполнением асинхронных функций. Как работают Promise.all() и Promise.allSettled()?

**Последовательное** выполнение: каждый следующий шаг стартует после завершения предыдущего. Время складывается, зато шаги можно связать данными.

**Параллельное**: независимые операции запускаются сразу, а ожидание идёт одним `Promise.all`. Время равно самому медленному шагу, но нагрузка на сеть/CPU растёт.

```js
// последовательно — нужно, если шаг зависит от предыдущего
const user = await getUser(id);
const orders = await getOrders(user.id);

// параллельно — шаги независимы
const [profile, settings, notifications] = await Promise.all([
  getProfile(id),
  getSettings(id),
  getNotifications(id),
]);

// параллельно, но не падаем из-за одного сбоя
const results = await Promise.allSettled([getProfile(id), getSettings(id)]);
for (const result of results) {
  if (result.status === 'fulfilled') render(result.value);
  else log(result.reason);
}
```

Разница между комбинаторами:

- `Promise.all` — «всё или ничего»: первое отклонение отклоняет результат, остальные значения теряются (операции при этом не отменяются).
- `Promise.allSettled` — «дождаться всех»: всегда выполняемый промис с массивом `{ status, value | reason }`. Подходит для частичных данных.
- `Promise.any` — первый успех, ошибки игнорируются; если упали все — `AggregateError`. Удобно для зеркал/резервных источников.
- `Promise.race` — первое завершение любого типа: таймаут, гонка, «первый ответивший».

Параллелизм стоит ограничивать, иначе сотни запросов одновременно положат соединение и память:

```js
async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;

  async function run() {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

const pages = await mapLimit(urls, 5, (url) => fetch(url).then((r) => r.json()));
```

## Event loop: очереди и порядок

### Что такое цикл событий (event loop) и как он работает?

Event loop — механизм, который позволяет однопоточному JavaScript выполнять асинхронную работу. Он не запускает код параллельно: он решает, **что** выполнить следующим, когда текущий стек вызовов опустел.

Модель, которой достаточно для точных ответов:

1. **Стек** — синхронный код. Выполняется до конца, прервать его нельзя.
2. **Очереди задач (tasks, «макрозадачи»)** — таймеры, события ввода, сетевые колбэки, `postMessage`.
3. **Очередь микрозадач** — реакции промисов, `queueMicrotask`, `MutationObserver`.
4. **Этап отрисовки** — между задачами, когда браузеру пора обновить кадр: `requestAnimationFrame`, style/layout/paint.

Порядок одного витка:

1. Взять одну задачу из очереди и выполнить её целиком.
2. Полностью опустошить очередь микрозадач (включая те, что добавились во время выполнения).
3. При необходимости выполнить отрисовку.
4. Перейти к следующей задаче.

```js
console.log('A');

setTimeout(() => console.log('B'), 0);

Promise.resolve()
  .then(() => console.log('C'))
  .then(() => console.log('D'));

queueMicrotask(() => console.log('E'));

console.log('F');

// A F C E D B
```

Разбор: синхронно печатаются `A` и `F`; затем опустошается очередь микрозадач — `C`, `E`, и только потом `D` (его добавил `C`); таймер `B` — уже следующая задача.

Что важно не утверждать: «`setTimeout(fn, 0)` выполнится сразу после текущего кода». Выполнится он после микрозадач и после того, как браузер освободится; задержка не гарантирована, а минимальная может быть увеличена (вложенные таймеры, фоновые вкладки, занятый main thread). Также нельзя гарантировать порядок между разными источниками задач — спецификация не фиксирует, какую очередь браузер выберет следующей.

В Node.js модель другая: есть фазы (`timers`, `poll`, `check`), `setImmediate` и отдельная очередь `process.nextTick`, которая приоритетнее промисов. Поэтому браузерные примеры нельзя механически переносить в Node.

### В чем отличие между microtask queue и task queue?

Обе очереди хранят колбэки, но правила обработки разные. Это ключевое отличие для предсказания порядка вывода.

| Свойство | Task queue (макрозадачи) | Microtask queue |
| --- | --- | --- |
| Что попадает | `setTimeout`, `setInterval`, события, сетевые колбэки, `postMessage` | `then`/`catch`/`finally`, продолжения `await`, `queueMicrotask`, `MutationObserver` |
| Сколько выполняется за виток | Одна задача | Очередь опустошается полностью |
| Может ли отрисоваться кадр между ними | Да | Нет |
| Приоритет | Ниже | Выше |

```js
setTimeout(() => console.log('task'), 0);

Promise.resolve().then(() => {
  console.log('micro 1');
  Promise.resolve().then(() => console.log('micro 2'));
});

console.log('sync');
// sync, micro 1, micro 2, task
```

Микрозадача, добавленная во время обработки микрозадач, выполняется в том же витке — очередь именно «дренируется», а не «берётся по одной». Отсюда практическое следствие: бесконечная цепочка микрозадач (например, рекурсивный `Promise.resolve().then(...)`) полностью блокирует отрисовку и обработку событий, потому что до следующей задачи управление не дойдёт.

```js
// Плохо: цикл микрозадач не даёт браузеру отрисовать кадр
function spin() {
  Promise.resolve().then(spin);
}
```

`requestAnimationFrame` не относится ни к одной из очередей: его колбэки вызываются на этапе отрисовки, перед paint, и только когда браузер действительно собирается рисовать кадр.

### Является ли код внутри тега ``<script>`` макрозадачей?

Нет, в том смысле, в котором говорят про «макрозадачи» на собеседованиях. Код в `<script>` выполняется **синхронно** при разборе документа: парсер доходит до тега, выполняет скрипт целиком и только потом продолжает разбор. Он не ставится в очередь и не ждёт, пока освободится стек — он и есть текущая работа.

Практические следствия:

- `setTimeout` и промисы, созданные внутри скрипта, не выполнятся, пока скрипт не закончится;
- микрозадачи, поставленные в скрипте, выполняются после его завершения (контрольная точка микрозадач после evaluation), но до следующей задачи;
- тяжёлый скрипт блокирует парсинг и первую отрисовку — это причина, по которой скрипты выносят вниз или помечают `defer`.

```html
<script>
  console.log('start');
  setTimeout(() => console.log('timeout'), 0);
  Promise.resolve().then(() => console.log('micro'));
  console.log('end');
</script>
<!-- start, end, micro, timeout -->
```

Тонкость формулировки: в HTML-спецификации вычисление скрипта действительно происходит внутри «task», но сам код не является отложенным колбэком и не конкурирует с другими задачами. Поэтому корректный ответ — «это синхронный код, а не макрозадача в очереди».

Как отличаются способы подключения:

- `<script>` — блокирует парсинг до загрузки и выполнения;
- `<script defer>` — скачивается параллельно, выполняется после разбора DOM, в порядке документа;
- `<script async>` — скачивается параллельно, выполняется, как только загрузился (порядок не гарантирован);
- `<script type="module">` — по умолчанию отложенный, имеет свою область видимости и strict mode.

## Потоки, блокировки и планирование

### Как устроены потоки в JavaScript?

Сам язык и его исполнение в браузере однопоточные: один main thread, один стек, один event loop на агент. «Однопоточность» означает, что в каждый момент выполняется ровно один фрагмент JS — гонок данных на обычных объектах нет.

Но браузер в целом многопроцессный и многопоточный:

- отдельные процессы для вкладок и для разных сайтов (site isolation);
- compositor и raster-потоки рисуют и скроллят независимо от JS;
- сетевой поток и таймеры живут вне main thread;
- Web Workers, Service Worker и worklets дают дополнительные JS-потоки.

```js
console.log('Start');

setTimeout(() => console.log('Async task'), 1000);

console.log('End');
// Start, End, затем Async task примерно через секунду
```

Асинхронность здесь — не параллельное выполнение того же кода, а делегирование: таймер отсчитывает браузер, а колбэк возвращается в очередь main thread.

Что важно для интервью:

- долгая синхронная работа блокирует всё: обработку ввода, отрисовку, таймеры;
- настоящий параллелизм для CPU-задач — только через workers;
- `SharedArrayBuffer` и `Atomics` позволяют делить память, но требуют cross-origin isolation и осторожности: `Atomics.wait` нельзя вызывать в main thread;
- у каждой вкладки свой event loop, поэтому вкладки не блокируют друг друга (кроме общих ресурсов процесса).

```js
// CPU-задача в worker — main thread остаётся отзывчивым
const worker = new Worker(new URL('./hash.worker.js', import.meta.url), { type: 'module' });
worker.postMessage({ text });
worker.onmessage = ({ data }) => render(data.digest);
```

### Объясните влияние блокирующих операций на Event Loop и как их избежать.

Пока синхронный код выполняется, event loop стоит: не обрабатываются клики, не выполняются таймеры, не рисуется кадр. Браузер считает задачу «долгой», если она занимает больше ~50 мс; такие задачи напрямую ухудшают INP и ощущаются как зависание.

```js
console.log('start');
for (let i = 0; i < 1e9; i++) { /* тяжёлая синхронная работа */ }
console.log('end'); // всё это время UI не отвечает
```

Важное уточнение: `setTimeout(fn, 0)` **не делает работу неблокирующей**. Он лишь откладывает её: когда колбэк начнёт выполняться, он точно так же заблокирует поток на своё время, только ещё и с задержкой.

```js
// Не решение: работа та же, просто позже
setTimeout(() => heavyLoop(), 0);
```

Что реально помогает:

- **вынести в worker** — единственный способ получить настоящий параллелизм для CPU-кода;
- **разбить на части** и отдавать управление браузеру между ними;
- **не делать лишнего**: кэшировать, дебаунсить, виртуализировать списки, не читать layout в цикле;
- **понизить приоритет** фоновой работы, чтобы ввод обрабатывался раньше.

```js
// Разбиение с уступкой браузеру; scheduler.yield() есть в современных Chromium,
// fallback — макрозадача через setTimeout
const yieldToBrowser = globalThis.scheduler?.yield
  ? () => globalThis.scheduler.yield()
  : () => new Promise((resolve) => setTimeout(resolve, 0));

async function processInChunks(items, handle) {
  for (let i = 0; i < items.length; i++) {
    handle(items[i]);
    if (i % 200 === 199) await yieldToBrowser();
  }
}
```

Дополнительно: `scheduler.postTask(fn, { priority: 'background' })` задаёт приоритет задачи, `requestIdleCallback` подходит для необязательной работы в простое (но может не вызваться вовсе). Синхронные `alert`, тяжёлый `localStorage`, синхронный XHR и огромные JSON.parse — такие же блокировки, как и цикл.

### Как реализовать собственную очередь задач и управлять приоритетами выполнения?

Своя очередь нужна, когда несколько операций конкурируют за ограниченный ресурс: загрузка файлов, запросы к API, запись в IndexedDB. Приоритеты решают, что запускать раньше, а лимит параллелизма — сколько одновременно.

Ключевые свойства хорошей реализации: стабильный порядок при равных приоритетах, ограничение параллелизма, изоляция ошибок (одна упавшая задача не ломает очередь), возможность остановки.

```js
class TaskQueue {
  #queue = [];
  #seq = 0;
  #running = 0;

  constructor({ concurrency = 1, onError = (error) => console.error(error) } = {}) {
    this.concurrency = concurrency;
    this.onError = onError;
  }

  add(task, priority = 0) {
    const item = { task, priority, seq: this.#seq++ };
    // вставка по убыванию приоритета; при равенстве — FIFO
    let i = this.#queue.length;
    while (i > 0 && this.#queue[i - 1].priority < priority) i--;
    this.#queue.splice(i, 0, item);
    this.#pump();
    return this;
  }

  #pump() {
    while (this.#running < this.concurrency && this.#queue.length > 0) {
      const { task } = this.#queue.shift();
      this.#running++;
      Promise.resolve()
        .then(task)
        .catch(this.onError)
        .finally(() => {
          this.#running--;
          this.#pump();
        });
    }
  }

  get size() {
    return this.#queue.length + this.#running;
  }
}
```

```js
const queue = new TaskQueue({ concurrency: 2 });

queue.add(() => upload('photo-1.jpg'), 10);
queue.add(() => upload('photo-2.jpg'), 10);
queue.add(() => upload('avatar.jpg'), 100); // запустится первым из ожидающих
```

Ограничения, о которых стоит сказать: приоритет влияет только на выбор **следующей** задачи — уже запущенную нельзя прервать; `Promise.resolve().then(task)` стартует задачу в микрозадаче, а не синхронно; очередь живёт в памяти и не переживает перезагрузку; для отмены нужно прокидывать `AbortSignal` внутрь задач. Для продакшена обычно берут готовую библиотеку (`p-limit`, `p-queue`), но принцип тот же.

## Таймеры, генераторы и потоки данных

### Что такое setTimeout и setInterval?

`setTimeout(fn, delay, ...args)` вызывает функцию один раз не раньше чем через `delay` мс. `setInterval(fn, delay, ...args)` вызывает её повторно с этим интервалом, пока не вызван `clearInterval`.

```js
const timeoutId = setTimeout((name) => {
  console.log(`Привет, ${name}`);
}, 2000, 'Ада');

const intervalId = setInterval(() => {
  console.log('тик');
}, 3000);

clearTimeout(timeoutId);
clearInterval(intervalId);
```

Что нужно понимать про задержки:

- `delay` — минимальная задержка, а не точное время: колбэк попадёт в очередь, когда поток освободится;
- `0` не значит «сразу»: колбэк выполнится после текущего кода и всех микрозадач, обычно с задержкой ~1–4 мс;
- вложенные таймеры (глубже 5 уровней) ограничены минимальными ~4 мс;
- в фоновых вкладках таймеры замедляются (до секунды и больше), поэтому на них нельзя строить точные измерения;
- передавайте аргументы третьим параметром, а не строкой: строка выполняется как код и опасна.

`setInterval` не гарантирует отсутствие наложений: если колбэк работает дольше интервала, вызовы могут копиться. Надёжнее самопланирующийся `setTimeout`, который учитывает фактическое время:

```js
let expected = performance.now() + 1000;

function tick() {
  doWork();
  expected += 1000;
  const drift = performance.now() - expected;
  setTimeout(tick, Math.max(0, 1000 - drift)); // компенсируем дрейф
}

setTimeout(tick, 1000);
```

Для анимаций используйте `requestAnimationFrame`, для фоновой низкоприоритетной работы — `scheduler.postTask`, для точных пауз в async-коде — `await new Promise((r) => setTimeout(r, ms))`.

### Расскажите о генераторах и итераторах в JavaScript и приведите пример их использования.

**Итератор** — объект с методом `next()`, который возвращает `{ value, done }`. **Итерируемое** — объект с методом `Symbol.iterator`, возвращающим итератор. Цикл `for...of`, spread и деструктуризация работают именно с этим протоколом.

**Генератор** — функция `function*`, которая сама создаёт итератор. Вызов такой функции не выполняет тело, а возвращает объект; тело продвигается вызовом `next()`, а `yield` отдаёт значение наружу и приостанавливает выполнение.

```js
function* idGenerator(prefix) {
  let id = 0;
  while (true) {
    const next = yield `${prefix}-${++id}`;
    if (next === 'stop') return; // досрочное завершение
  }
}

const ids = idGenerator('user');
console.log(ids.next().value); // user-1
console.log(ids.next().value); // user-2
console.log(ids.next('stop')); // { value: undefined, done: true }
```

Зачем это нужно:

- **ленивые последовательности** — бесконечный ряд вычисляется по требованию;
- **пошаговые алгоритмы** — пагинация, обход дерева, парсинг;
- **двусторонний обмен** — значение, переданное в `next(value)`, становится результатом `yield`;
- **делегирование** — `yield* otherGenerator()` встраивает другой генератор;
- **очистка** — `return()`/`throw()` и `try/finally` позволяют освободить ресурсы при досрочном выходе.

```js
function* walk(node) {
  yield node;
  for (const child of node.children ?? []) yield* walk(child);
}

for (const item of walk(tree)) {
  if (item.type === 'file') console.log(item.path);
}
```

Практическое ограничение: генератор выполняется синхронно. Если шаги асинхронные, нужен асинхронный генератор или `for await...of`.

### Как работает асинхронная итерация в ES6+ с использованием for-await-of?

`for await...of` работает с **асинхронными итерируемыми** — объектами с методом `Symbol.asyncIterator`, чей `next()` возвращает промис результата. Также он принимает обычные синхронные итерируемые: значения просто оборачиваются в промисы.

```js
async function* pages(baseUrl, signal) {
  let url = baseUrl;
  while (url) {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const page = await res.json();
    yield page.items;
    url = page.next;
  }
}

for await (const items of pages('/api/items?page=1', signal)) {
  render(items); // страницы приходят по мере готовности
}
```

Что важно:

- итерация **последовательная**: следующий `next()` вызывается только после обработки текущего значения — это естественный backpressure;
- `break`, `return` или исключение вызывают `return()` итератора, что позволяет закрыть соединение в `finally`;
- ошибка внутри итератора или `throw` в теле цикла пробрасывается наружу — оборачивайте в `try/catch`;
- `for await` можно применять к массиву промисов, но это будет последовательное ожидание; для параллелизма нужен `Promise.all`.

```js
async function* withCleanup(source) {
  try {
    yield* source;
  } finally {
    console.log('ресурс освобождён');
  }
}
```

Не стоит использовать `for await` там, где нужна максимальная скорость: каждая итерация добавляет микрозадачу. Для независимых элементов лучше `Promise.all` с ограничением параллелизма.

### В чём особенности асинхронных генераторов? Как их использовать для создания потоков данных?

Асинхронный генератор — `async function*`, который может и `await`, и `yield`. Он реализует `Symbol.asyncIterator`, поэтому его естественно потреблять через `for await...of`.

Особенности:

- вызовы `next()` сериализуются: следующий шаг не начнётся, пока не завершился предыдущий, даже если потребитель вызвал `next()` дважды;
- `yield` отдаёт значение потребителю, `await` внутри ждёт ресурс;
- `return()`/`throw()` выполняют `finally` — удобно для закрытия соединений;
- генератор ленив: работа происходит только при запросе следующего значения.

```js
async function* readLines(response, signal) {
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) if (line) yield line;
    }
    if (buffer) yield buffer;
  } finally {
    // освобождаем поток при break/ошибке, не перекрывая исходное исключение
    await reader.cancel().catch(() => {});
  }
}

const res = await fetch('/api/logs', { signal });
for await (const line of readLines(res, signal)) {
  console.log(JSON.parse(line));
}
```

Так строят обработку NDJSON, SSE-подобных ответов, постраничных API и больших файлов: память занята одним буфером, а не всем ответом. Ограничение — потребитель задаёт темп; если производитель пишет быстрее, чем читают, данные копятся в буфере потока. Для параллельной обработки элементов внутри генератора нужен отдельный пул задач.

## Workers и каналы

### Как работает Web Workers? В чем их преимущества и ограничения?

Web Worker — отдельный поток JavaScript со своим стеком и event loop. Он не имеет доступа к DOM, но может считать, парсить, сжимать, работать с `fetch`, IndexedDB, `OffscreenCanvas` и `WebAssembly`.

```js
// main.js
const worker = new Worker(new URL('./search.worker.js', import.meta.url), {
  type: 'module',
});

worker.postMessage({ query: 'async', limit: 20 });
worker.onmessage = ({ data }) => renderResults(data.items);
worker.onerror = (event) => console.error(event.message);
```

```js
// search.worker.js
self.onmessage = async ({ data }) => {
  const index = await loadIndex();
  const items = index.search(data.query).slice(0, data.limit);
  self.postMessage({ items });
};
```

Преимущества: main thread остаётся отзывчивым, CPU-работа идёт параллельно, можно использовать несколько ядер (`navigator.hardwareConcurrency`).

Ограничения:

- нет DOM, `window`, `document`, `alert`; часть API доступна только в worker-контексте;
- обмен данными — через сообщения; объекты копируются структурным клонированием (функции и DOM-узлы не клонируются, а классовые экземпляры теряют прототип);
- дорогие данные лучше **передавать** (transferables: `ArrayBuffer`, `MessagePort`, `OffscreenCanvas`), тогда копирования нет, но источник становится недоступен;
- запуск worker стоит миллисекунды и память — не создавайте его на каждую мелкую задачу;
- ошибки не всплывают автоматически: нужен `onerror`/`onmessageerror`;
- `SharedArrayBuffer` требует cross-origin isolation (COOP/COEP).

```js
// Ноль копирования: буфер переходит worker'у
worker.postMessage({ buffer }, [buffer]);
```

Виды: dedicated worker (один владелец), shared worker (несколько вкладок), service worker (сеть и офлайн, без DOM), worklets (audio/paint, очень ограниченные). Для React-приложений типичный сценарий — вынести парсинг, шифрование, diff или генерацию отчётов.

### Как можно синхронизировать работу между главным потоком и воркерами?

Основной механизм — асинхронный обмен сообщениями: `postMessage` и обработчик `message`. Общей памяти по умолчанию нет, поэтому «синхронизация» здесь означает согласование протокола, а не блокировки.

```js
// main.js
const worker = new Worker(new URL('./counter.worker.js', import.meta.url));
worker.postMessage({ type: 'start', total: 1000 });
worker.onmessage = ({ data }) => {
  if (data.type === 'progress') setProgress(data.done / data.total);
  if (data.type === 'done') finish(data.result);
};
```

```js
// counter.worker.js
self.onmessage = ({ data }) => {
  let sum = 0;
  for (let i = 0; i < data.total; i++) {
    sum += i;
    if (i % 100 === 0) self.postMessage({ type: 'progress', done: i, total: data.total });
  }
  self.postMessage({ type: 'done', result: sum });
};
```

Правила, которые делают обмен предсказуемым:

- сообщения одного порта доставляются **в порядке отправки**, но время доставки не гарантировано;
- каждая сторона должна знать формат сообщений — опишите его типами и валидируйте на границе;
- не отправляйте сообщение на каждый элемент: батчите, иначе очередь сообщений станет узким местом;
- для подтверждений используйте request-id и `Map` ожидающих промисов;
- для отмены передайте `AbortSignal`-подобный флаг сообщением, потому что сигнал не клонируется;
- большие бинарные данные передавайте как transferable, а не копируйте.

```js
// Запрос-ответ с корреляцией
let nextId = 0;
const pending = new Map();

worker.onmessage = ({ data }) => {
  const entry = pending.get(data.id);
  if (!entry) return;
  pending.delete(data.id);
  data.error ? entry.reject(new Error(data.error)) : entry.resolve(data.result);
};

function call(method, params) {
  const id = nextId++;
  worker.postMessage({ id, method, params });
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
```

Настоящая синхронизация через общую память возможна с `SharedArrayBuffer` + `Atomics` (ожидание в worker, не в main thread), но требует cross-origin isolation и сложнее в поддержке; в большинстве приложений достаточно сообщений и `MessageChannel`.

### Как использовать MessageChannel для обмена сообщениями между потоками?

`MessageChannel` создаёт пару связанных портов: сообщение, отправленное в `port1`, приходит в `port2`, и наоборот. Это двусторонний канал с собственным порядком сообщений.

```js
const channel = new MessageChannel();

channel.port1.onmessage = ({ data }) => {
  console.log('получено в main:', data);
};

channel.port2.postMessage({ hello: 'world' });

// При подписке через addEventListener порт нужно запустить явно:
// channel.port1.addEventListener('message', onMessage);
// channel.port1.start();
```

Главная ценность — возможность **передать порт** другой стороне. Порт клонируется как transferable, и после этого два контекста общаются напрямую, без участия посредника.

```js
// main.js — соединяем worker с iframe напрямую
const channel = new MessageChannel();
iframe.contentWindow.postMessage({ type: 'connect' }, '*', [channel.port1]);
worker.postMessage({ type: 'connect' }, [channel.port2]);
```

Где применяется:

- прямой канал worker ↔ worker или worker ↔ iframe;
- изоляция запросов: у каждого запроса свой порт, ответы не смешиваются;
- планирование задачи: `port.postMessage()` доставляет сообщение как **задачу** (макрозадачу), а не микрозадачу — на этом построен планировщик React;
- передача `MessagePort` в `postMessage` позволяет строить топологии, где main thread не пересылает каждое сообщение.

```js
// Простейший планировщик: отдать управление браузеру между задачами
const { port1, port2 } = new MessageChannel();
const queue = [];

port1.onmessage = () => {
  const job = queue.shift();
  if (job) job();
  if (queue.length) port2.postMessage(null);
};

function schedule(job) {
  queue.push(job);
  if (queue.length === 1) port2.postMessage(null);
}
```

Не забывайте закрывать каналы (`port.close()`), иначе они удерживают ресурсы; после закрытия сообщения игнорируются. `MessageChannel` не даёт общей памяти — только сообщения, но с гарантированным порядком внутри порта.

## Отмена, сеть и стримы

### Что такое AbortController и как он используется в JavaScript для отмены асинхронных операций?

`AbortController` — стандартный способ отменить асинхронную операцию. Контроллер хранит `AbortSignal`; сигнал передаётся в операцию, а вызов `controller.abort()` переводит его в состояние «отменён».

```js
const controller = new AbortController();
const { signal } = controller;

const request = fetch('/api/search?q=react', { signal })
  .then((res) => res.json())
  .then(setResults)
  .catch((error) => {
    if (error.name === 'AbortError') return; // ожидаемая отмена
    throw error;
  });

searchInput.addEventListener('input', () => {
  controller.abort();      // отменяем предыдущий запрос
  startNewRequest();       // и запускаем новый контроллер
}, { passive: true });
```

Ключевые детали:

- отмена `fetch` отклоняет промис с `DOMException` с именем `AbortError` (если не передан свой `reason`); проверяйте `name`, а не текст сообщения;
- `signal.reason` содержит причину; `signal.throwIfAborted()` бросает её, если отмена уже произошла;
- один сигнал можно передать в несколько операций — отменятся все;
- сигнал **не отменяет работу на сервере**: он закрывает соединение на клиенте, но сервер может продолжить вычисление;
- отменённый запрос не должен показывать ошибку пользователю и не должен затирать более свежие данные.

Готовые конструкции:

```js
// Таймаут без ручного setTimeout
const signal = AbortSignal.timeout(5000);

// Комбинация: отмена пользователем или таймаут
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);

// Уже отменённый сигнал
const signal = AbortSignal.abort(new Error('cancelled'));
```

Тот же сигнал работает и для DOM-слушателей — это современная замена ручному `removeEventListener`:

```js
const controller = new AbortController();

button.addEventListener('click', onClick, { signal: controller.signal });
window.addEventListener('resize', onResize, { signal: controller.signal, passive: true });

// при размонтировании компонента или уходе со страницы
controller.abort();
```

В React это естественно ложится в `useEffect`: создаём контроллер, возвращаем `() => controller.abort()` из cleanup. Тот же подход используют для отмены стримов, `addEventListener`, `IDBRequest` (через проверку флага) и собственных функций, которые принимают `{ signal }`.

### Как использовать Fetch API и Streams для обработки больших объемов данных?

`fetch` возвращает `Response`, у которого есть `body` — `ReadableStream`. Методы `json()`, `text()`, `blob()` буферизуют ответ целиком; для больших данных читают поток по частям.

```js
const controller = new AbortController();
const res = await fetch('/api/export', { signal: controller.signal });

if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();

try {
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    processChunk(value); // строка, а не байты
  }
} finally {
  await reader.cancel();
}
```

Современные движки поддерживают асинхронную итерацию по потоку, что убирает ручной цикл:

```js
for await (const text of res.body.pipeThrough(new TextDecoderStream())) {
  processChunk(text);
}
```

Разбор построчного формата (NDJSON) с сохранением неполной строки:

```js
let buffer = '';
for await (const text of res.body.pipeThrough(new TextDecoderStream())) {
  buffer += text;
  const lines = buffer.split('\n');
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    if (line.trim()) handle(JSON.parse(line));
  }
}
if (buffer.trim()) handle(JSON.parse(buffer));
```

Что важно понимать:

- поток даёт **backpressure**: `reader.read()` запрашивает следующую порцию, поэтому память ограничена буфером, а не размером файла;
- декодировать нужно через `TextDecoderStream`, иначе многобайтовый UTF-8 символ может разорваться между чанками;
- отмена — через `AbortSignal` у `fetch` и `reader.cancel()` в `finally`;
- `pipeTo`/`pipeThrough` соединяют потоки, `TransformStream` позволяет вставлять обработку;
- `fetch` не даёт события прогресса: для скачивания считают прочитанные чанки `res.body`, для отправки используют `ReadableStream` в теле запроса (`duplex: 'half'`, Chromium) или `XMLHttpRequest` с событием `progress`;
- для SSE обычно берут `EventSource`, если нужен только серверный поток, и `fetch` + поток, если нужны заголовки, `POST` или отмена.

### В чем различие между Observable и Promise? Где применяется каждый из этих паттернов?

`Promise` — одно значение (или одна ошибка), `Observable` — поток из нуля, одного или многих значений во времени с возможностью отмены подписки.

| | Promise | Observable |
| --- | --- | --- |
| Значений | Одно | Много (0…∞) |
| Момент старта | Сразу при создании (eager) | При подписке (lazy) |
| Отмена | Нет; только через `AbortSignal` | `unsubscribe()` |
| Композиция | `then`, `Promise.all` | Операторы (`map`, `filter`, `switchMap`, …) |
| Повторные значения | Невозможны | Норма |
| Ошибки | Одна, терминальная | Может завершить поток или обработаться оператором |

```js
// Promise: один HTTP-ответ
const user = await fetch('/api/user/1').then((r) => r.json());

// Observable: поток событий ввода с переключением на последний запрос
input$.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap((query) => http.get(`/api/search?q=${query}`).pipe(catchError(() => of([])))),
).subscribe(setResults);
```

Где что применять:

- **Promise / async-await** — запрос-ответ, чтение файла, одна операция с одним результатом, последовательные сценарии, серверный код;
- **Observable (RxJS)** — события DOM, WebSocket, сложные потоки с дебаунсом, retry, отменой предыдущего запроса, объединением источников; Angular исторически строит HTTP и формы на Observable;
- **асинхронные итераторы** — нативная альтернатива для последовательных потоков без операторной библиотеки;
- **`AbortSignal`** — нативная отмена для `fetch`, таймеров и слушателей, покрывает частый случай «отменить запрос при новом вводе».

Практическое замечание: Observable не входит в стандарт языка; это паттерн (и библиотека RxJS). В React его обычно подключают через `useEffect`/`useSyncExternalStore`, а в современном коде часто заменяют на `AbortSignal` + async iterators, если не нужна богатая композиция операторов.

## Async в React

### Расскажи про event loop в React.

У React **нет собственного event loop**. Он работает в том же браузерном цикле, что и остальной код: обработчики событий, промисы, таймеры и эффекты подчиняются общим правилам задач и микрозадач.

Что действительно относится к React:

- **обработчики событий** вызываются как обычные DOM-колбэки; React 17+ навешивает слушатели на корневой контейнер и использует всплытие, но это не отдельный цикл;
- **обновления состояния** не «попадают в event loop»: React складывает их в свою очередь и планирует рендер через планировщик;
- **автоматический батчинг** (React 18+): несколько `setState` в одном обработчике, промис-колбэке или `setTimeout` объединяются в один рендер;
- **конкурентный рендеринг** позволяет прерывать работу и уступать браузеру; планировщик для этого использует `MessageChannel`, то есть макрозадачи, а не микрозадачи;
- **эффекты**: `useLayoutEffect` — синхронно после мутаций DOM, до paint; `useEffect` — после paint, асинхронно.

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  const [query, setQuery] = useState('all');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    console.log('после отрисовки, count =', count);
  }, [count]);

  async function load() {
    const data = await fetch('/api/items').then((r) => r.json());
    setCount(data.length); // в React 18+ тоже батчится
  }

  return (
    <button
      onClick={() => {
        setCount((c) => c + 1);
        startTransition(() => setQuery('all')); // неблокирующее обновление
      }}
    >
      {isPending ? '…' : count}
    </button>
  );
}
```

Частые заблуждения:

- «`setState` асинхронен из-за event loop» — нет, он асинхронен из-за планирования React; внутри `flushSync` обновление применяется сразу;
- «React pooling событий» — пулинг удалён в React 17, `event` можно читать и после обработчика;
- «`useEffect` выполняется в микрозадаче» — он планируется после отрисовки, а не как микрозадача промиса;
- «тяжёлый рендер можно исправить `setTimeout`» — рендер всё равно блокирует поток; помогают мемоизация, виртуализация, разбиение на transitions и вынос вычислений в worker.

Практический вывод: порядок «синхронный код → микрозадачи → рендер React → paint → `useEffect`» объясняет большинство багов с «миганием» и устаревшими данными; для синхронизации с DOM до paint нужен `useLayoutEffect`, для подписки на внешние источники — `useSyncExternalStore`.
