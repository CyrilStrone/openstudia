## Refs

### Для чего использует ref?

Ref — это «карман» для значения, которое переживает рендеры, но не запускает перерисовку при изменении. В React ref решает две задачи: даёт доступ к DOM-узлу и хранит изменяемое значение, не являющееся состоянием.

Типичные случаи:

- сфокусировать поле, выделить текст, прокрутить элемент;
- хранить идентификатор таймера, `AbortController`, WebSocket;
- запомнить предыдущее значение между рендерами;
- хранить флаг «уже инициализировано» для ленивой настройки;
- интегрироваться со сторонней библиотекой, которой нужен реальный DOM-узел.

```tsx
function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <input ref={inputRef} type="search" />
      <button onClick={() => inputRef.current?.focus()}>Фокус</button>
    </div>
  );
}
```

Ключевое отличие от `useState`: запись в `ref.current` не вызывает рендер. Это преимущество, когда значение не влияет на разметку, и ловушка, когда влияет: UI не обновится, потому что React не узнает об изменении.

```tsx
const clicks = useRef(0);

function handleClick() {
  clicks.current += 1; // рендера нет
}
```

Ref — escape hatch из декларативной модели. Его используют, когда без прямого доступа к узлу или изменяемой ячейке не обойтись, а не как замену состоянию. Если значение должно отображаться или влиять на поведение компонента, это state; если оно нужно только внутри обработчиков и эффектов — ref.

### Что такое refs и как они используются?

Ref создаётся хуком `useRef` и представляет объект с одним изменяемым полем `current`. Один и тот же объект живёт всё время жизни компонента.

```tsx
const countRef = useRef(0);
const inputRef = useRef<HTMLInputElement>(null);

countRef.current = 1;
inputRef.current?.focus();
```

В React 19 `ref` — обычный prop функционального компонента, поэтому `forwardRef` больше не обязателен (он остался для совместимости). До React 19 ref пробрасывали через `forwardRef`.

```tsx
function FancyInput({ ref, ...props }: React.ComponentProps<'input'>) {
  return <input ref={ref} {...props} />;
}
```

Виды ref:

- **DOM-ref** — `useRef<HTMLInputElement>(null)` плюс `ref={inputRef}` на элементе. `current` равен `null` до монтирования и после размонтирования.
- **Mutable-ref** — `useRef<T>(initial)` для значения, не связанного с DOM: таймеры, счётчики, предыдущие значения.
- **Callback-ref** — функция `(node) => void`, которая получает узел при монтировании и `null` при удалении. Удобна, когда ref нужно повесить на список элементов.

```tsx
const items = useRef(new Map<string, HTMLLIElement>());

function setItemRef(id: string) {
  return (node: HTMLLIElement | null) => {
    if (node) items.current.set(id, node);
    else items.current.delete(id);
  };
}
```

В React 19 callback-ref может вернуть cleanup-функцию — это заменяет парную проверку на `null` и упрощает подписки.

```tsx
function MeasuredBox() {
  const [width, setWidth] = useState(0);

  return (
    <div
      ref={(node) => {
        if (!node) return;
        const observer = new ResizeObserver(([entry]) => {
          setWidth(entry.contentRect.width);
        });
        observer.observe(node);
        return () => observer.disconnect();
      }}
    >
      {width}px
    </div>
  );
}
```

Правила безопасности:

- не читайте и не записывайте `ref.current` во время рендера: рендер должен быть чистым, а в конкурентном режиме он может выполняться несколько раз;
- исключение — ленивая инициализация: `if (ref.current === null) ref.current = createValue()`, когда вычисление идемпотентно и не влияет на другие компоненты;
- в типах React 19 `useRef` возвращает `RefObject<T>` с изменяемым `current`, поэтому `useRef<HTMLInputElement>(null)` даёт `RefObject<HTMLInputElement | null>`;
- в React 19 `ref` приходит в props, поэтому его можно принять как обычное поле (`{ ref }`); до React 19 для этого требовался `forwardRef`;
- для доступа к дочернему компоненту нужен не DOM-ref, а `useImperativeHandle` либо forwardRef-контракт.

`React.createRef()` — API классовых компонентов. В функциональных компонентах его не используют: он создаёт новый объект при каждом вызове, тогда как `useRef` сохраняет один и тот же.

### Как управлять фокусом с помощью хука useRef?

Фокус — самый частый сценарий DOM-ref. Ссылка на элемент создаётся через `useRef`, вешается на `ref`, а методы `focus()`, `blur()`, `select()` вызываются в обработчиках или эффектах.

```tsx
function SearchBox() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <form role="search">
      <label htmlFor="search">Поиск</label>
      <input id="search" ref={inputRef} type="search" />
    </form>
  );
}
```

Фокус при монтировании ставят в эффект, а не в тело компонента: во время рендера DOM-узла ещё может не быть, а побочные действия в рендере недопустимы. Если фокус нужно поставить до отрисовки, чтобы пользователь не увидел промежуточное состояние, используют `useLayoutEffect`.

```tsx
useLayoutEffect(() => {
  inputRef.current?.focus();
}, []);
```

Атрибут `autoFocus` тоже работает при монтировании, но он менее предсказуем: срабатывает и при повторном появлении элемента, мешает управляемому фокусу в модальных окнах и плохо сочетается с серверным рендерингом. Для контролируемых сценариев — открытие диалога, переход по шагам, возврат фокуса — эффект и ref надёжнее.

Практические детали:

- `focus()` не сработает на `disabled`-элементе; для навигации по форме используйте `tabIndex={-1}` на контейнере;
- тип ref должен соответствовать элементу: `HTMLInputElement`, `HTMLTextAreaElement`, `HTMLButtonElement`;
- в обработчике проверяйте `current` через `?.`: до монтирования и после размонтирования там `null`;
- не ставьте фокус на каждый рендер — это отбирает управление у пользователя;
- при закрытии модального окна возвращайте фокус на элемент, который его открыл;
- для связки label и input используйте `useId`, а не случайные строки.

```tsx
function Dialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => openerRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true">
      <button ref={closeRef} onClick={onClose}>Закрыть</button>
    </div>
  );
}
```

Управление фокусом — часть доступности: без него клавиатурный пользователь остаётся на элементе за пределами диалога и не понимает, куда переместился интерфейс.

### Для чего нужен хук useImperativeHandle?

`useImperativeHandle` позволяет компоненту самому решить, что именно попадёт в ref родителя. Вместо целого DOM-узла или экземпляра класса родитель получает узкий объект с методами.

```tsx
type TextFieldHandle = {
  focus(): void;
  selectAll(): void;
};

function TextField({ ref }: { ref?: React.Ref<TextFieldHandle> }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    selectAll: () => inputRef.current?.select(),
  }), []);

  return <input ref={inputRef} />;
}
```

```tsx
function Form() {
  const fieldRef = useRef<TextFieldHandle>(null);

  return (
    <>
      <TextField ref={fieldRef} />
      <button onClick={() => fieldRef.current?.focus()}>К полю</button>
      <button onClick={() => fieldRef.current?.selectAll()}>Выделить</button>
    </>
  );
}
```

Зачем это нужно:

- родитель не получает доступ ко всему DOM и не может делать с ним что угодно;
- компонент сохраняет контроль над своим внутренним устройством;
- API получается декларативным: `focus`, `scrollTo`, `play`, `reset`, а не «вот тебе узел, разбирайся».

До React 19 компонент оборачивали в `forwardRef`:

```tsx
const TextField = forwardRef<TextFieldHandle, TextFieldProps>(
  function TextField(props, ref) {
    // ...
  },
);
```

В React 19 `ref` передаётся как обычный prop, и `forwardRef` нужен только для совместимости со старыми версиями React.

Типичные применения — дизайн-система и интеграция с imperative-библиотеками: фокус, выделение, прокрутка к элементу, запуск анимации, вызов метода карты или видеоплеера.

Ограничения и предостережения:

- это escape hatch, а не основной способ общения компонентов; данные и колбэки должны идти через props;
- список методов стоит держать минимальным, иначе получится второй, недокументированный API;
- зависимости `useImperativeHandle` работают как у `useMemo`: если метод замыкает изменяющееся значение, его нужно указать;
- в StrictMode dev-режима ref может создаваться и очищаться дважды, поэтому методы не должны иметь побочных эффектов при создании;
- если родителю нужен только DOM-узел, обычно достаточно обычного ref, без imperative handle.

## Эффекты

### Какие особенности имеют хуки useEffect и useLayoutEffect?

Оба хука запускают побочный эффект после коммита, но в разное время.

`useEffect` выполняется после того, как React применил изменения к DOM, и обычно после отрисовки браузером. Он не блокирует появление кадра, поэтому подходит для запросов, подписок, таймеров, логирования и синхронизации с внешними системами.

```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/items`, { signal: controller.signal })
    .then((response) => response.json())
    .then(setItems)
    .catch(() => {});

  return () => controller.abort();
}, []);
```

`useLayoutEffect` выполняется синхронно сразу после изменения DOM, но до того, как браузер отрисует кадр. Он блокирует отрисовку, зато позволяет измерить элементы и синхронно скорректировать разметку, избежав мерцания.

```tsx
function Tooltip({ anchor }: { anchor: HTMLElement | null }) {
  const [top, setTop] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!anchor || !ref.current) return;
    const rect = anchor.getBoundingClientRect();
    setTop(rect.bottom + window.scrollY);
  }, [anchor]);

  return <div ref={ref} style={{ position: 'absolute', top }}>Подсказка</div>;
}
```

Сравнение:

| Свойство | `useEffect` | `useLayoutEffect` |
| --- | --- | --- |
| Момент запуска | после коммита, обычно после отрисовки | после коммита, до отрисовки |
| Блокирует кадр | нет | да |
| Назначение | запросы, подписки, таймеры | измерения, синхронная правка layout |
| SSR | безопасен | предупреждение, DOM недоступен |

Тонкости:

- «асинхронный» `useEffect` — неточная формулировка: колбэк синхронный, но вызывается позже; асинхронную функцию передавать нельзя, внутри создают отдельную `async`-функцию;
- cleanup выполняется перед следующим запуском эффекта и при размонтировании;
- в StrictMode dev-режима эффект монтируется, очищается и монтируется снова — это проверка, что cleanup корректен;
- `useLayoutEffect` на сервере не выполняется и вызывает предупреждение; для изоморфного кода берут `useEffect` или обёртку, выбирающую реализацию по наличию `window`;
- если эффект не работает с DOM и не влияет на layout, `useLayoutEffect` только замедляет интерфейс.

Есть ещё `useInsertionEffect` — он нужен библиотекам CSS-in-JS, которые вставляют стили до чтения layout. В прикладном коде его не используют.

### Как правильно использовать useEffect для различных ситуаций?

`useEffect` предназначен для синхронизации компонента с внешними системами: сетью, браузерными API, сторонними библиотеками. Он не заменяет вычисления, обработчики событий и жизненный цикл «на всякий случай».

Главное правило — честный массив зависимостей. В нём перечислено всё, что читается из props, state и контекста внутри эффекта. Лгать массиву (оставлять `[]`, когда эффект использует `roomId`) значит получить stale closure: эффект навсегда запомнит старое значение.

```tsx
useEffect(() => {
  const id = setInterval(() => {
    setSeconds((s) => s + 1); // функциональный апдейтер не зависит от seconds
  }, 1000);

  return () => clearInterval(id);
}, []);
```

```tsx
useEffect(() => {
  const socket = new WebSocket(`/ws?room=${roomId}`);
  socket.onmessage = (event) => setMessages((prev) => [...prev, event.data]);

  return () => socket.close();
}, [roomId]); // при смене комнаты соединение пересоздаётся
```

Запрос с отменой:

```tsx
useEffect(() => {
  const controller = new AbortController();
  let active = true;

  async function load() {
    try {
      const response = await fetch(`/api/items/${id}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as Item;
      if (active) setItem(data);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (active) setError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  void load();

  return () => {
    active = false;
    controller.abort();
  };
}, [id]);
```

Когда эффект не нужен:

- **Производные данные.** Полное имя, отфильтрованный список, сумму считают во время рендера: `const fullName = first + ' ' + last`. `useEffect` + `setState` даёт лишний рендер и рассинхронизацию.
- **Реакция на действие пользователя.** Отправка формы, аналитика по клику, навигация — это обработчик события, а не эффект. Эффект сработает и при других причинах изменения состояния.
- **Сброс состояния при смене сущности.** Вместо эффекта, который сравнивает `id` и вызывает сеттеры, используют `key`: `<Profile key={userId} />`.
- **Подписка на внешний store.** Для этого есть `useSyncExternalStore`, который корректно работает с конкурентным рендерингом.
- **Начальная загрузка данных, которая должна переживать переходы.** Кешированием и дедупликацией запросов занимается слой серверного состояния (TanStack Query и подобные), а не разрозненные эффекты.

```tsx
// Плохо: лишний рендер и риск рассинхронизации
const [fullName, setFullName] = useState('');
useEffect(() => setFullName(`${first} ${last}`), [first, last]);

// Хорошо
const fullName = `${first} ${last}`;
```

Объекты и функции в зависимостях сравниваются по ссылке. Если эффект перезапускается на каждом рендере, причина обычно в объекте, созданном в теле компонента, или в inline-колбэке.

```tsx
// Перезапуск на каждом рендере: options — новый объект
useEffect(() => {
  chart.update(options);
}, [options]);

// Решение: стабильные примитивы или мемоизация на стороне владельца
useEffect(() => {
  chart.update({ color, showGrid });
}, [color, showGrid]);
```

Проверять зависимости помогает `eslint-plugin-react-hooks` с правилом `exhaustive-deps`. Подавлять предупреждение `// eslint-disable-next-line` стоит только осознанно, с объяснением, почему значение намеренно не включено.

## Мемоизация

### Отличие useMemo от useCallback.

Оба хука сохраняют результат между рендерами и пересчитывают его только при изменении зависимостей, но запоминают разное: `useMemo` — значение, `useCallback` — функцию.

```tsx
const sorted = useMemo(() => [...items].sort(compare), [items]);

const handleSelect = useCallback((id: string) => {
  setSelected(id);
}, []);
```

Формально `useCallback(fn, deps)` эквивалентен `useMemo(() => fn, deps)`. `useCallback` существует отдельно ради читаемости.

```tsx
const handleSelect = useMemo(() => (id: string) => setSelected(id), []);
```

Зачем это нужно:

- сохранить ссылочную стабильность функции, чтобы `memo`-ребёнок не перерисовывался;
- не пересоздавать функцию, которая указана в зависимостях другого хука;
- не выполнять тяжёлое вычисление при каждом рендере.

```tsx
const Row = memo(function Row({ item, onSelect }: RowProps) {
  return <button onClick={() => onSelect(item.id)}>{item.name}</button>;
});

function List({ items }: { items: Item[] }) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleSelect = useCallback((id: string) => setSelected(id), []);

  return items.map((item) => (
    <Row key={item.id} item={item} onSelect={handleSelect} />
  ));
}
```

Когда мемоизация не нужна или вредна:

- вычисление дешёвое, а зависимостей много: накладные расходы и память дороже выигрыша;
- результат используется один раз и не передаётся в `memo`-компонент или в зависимости эффекта;
- мемоизация маскирует проблему: компонент перерисовывается слишком часто из-за архитектуры;
- зависимости меняются на каждом рендере (новый объект, inline-функция), и кеш всё равно не срабатывает.

`useMemo` не гарантирует, что значение сохранится навсегда: React вправе отбросить кеш, например при размонтировании или в будущих оптимизациях. Поэтому мемоизация — это производительность, а не корректность: код должен работать и без неё.

В React 19 большую часть ручной мемоизации берёт на себя React Compiler: он анализирует компонент и сам решает, что кешировать. Пока проект на нём не работает, `useMemo` и `useCallback` остаются точечным инструментом, а не обязательным атрибутом каждой функции.

### Почему Хук useMemo в React не используется для замены shouldComponentUpdate?

Потому что они управляют разными вещами. `shouldComponentUpdate` решал, нужно ли вообще перерисовывать компонент. `useMemo` лишь переиспользует вычисленное значение внутри рендера, который всё равно происходит.

```tsx
function Expensive({ items }: { items: Item[] }) {
  const sorted = useMemo(() => heavySort(items), [items]);

  console.log('render'); // выполнится при каждом рендере родителя
  return <List items={sorted} />;
}
```

Если родитель перерисовался, `Expensive` тоже вызовется: React не пропускает рендер из-за `useMemo`. Хук может сэкономить время на сортировке, но не на самом рендере, создании элементов и согласовании.

Аналог `shouldComponentUpdate` в функциональном мире — `React.memo`: он сравнивает props и при равенстве переиспользует предыдущий результат, пропуская рендер компонента.

```tsx
const Expensive = memo(function Expensive({ items }: { items: Item[] }) {
  const sorted = useMemo(() => heavySort(items), [items]);
  return <List items={sorted} />;
});
```

Но и `memo` не полный аналог:

- сравнение поверхностное, объекты и функции нужно стабилизировать;
- собственный state и изменения контекста всё равно вызывают рендер;
- `memo` не спасает, если родитель передаёт новый объект или inline-колбэк каждый раз;
- `shouldComponentUpdate` мог вернуть `false` и для state, `memo` так не умеет;
- в классах `PureComponent` давал поверхностное сравнение props и state.

`useMemo` к тому же работает во время рендера и должен быть чистым: в нём нельзя делать запросы, подписки и мутации. `shouldComponentUpdate`, наоборот, вызывался до рендера и мог принимать решение на основе старых и новых props.

Практический вывод: для пропуска рендера используют `memo` и стабильные props, для тяжёлых вычислений — `useMemo`, для стабильных колбэков — `useCallback`. Заменять одно другим нельзя, а измерять эффект стоит профайлером, а не на глаз.

## Кастомные хуки

### Как создать и использовать кастомные хуки?

Кастомный хук — обычная функция, имя которой начинается с `use` и которая вызывает другие хуки. Он позволяет вынести повторяющуюся логику состояния и эффектов из компонентов.

```tsx
function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
```

```tsx
function Search() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 400);

  useEffect(() => {
    if (!debouncedQuery) return;
    void search(debouncedQuery);
  }, [debouncedQuery]);

  return <input value={query} onChange={(e) => setQuery(e.currentTarget.value)} />;
}
```

Правила:

- имя начинается с `use`, иначе линтер не проверит правила хуков;
- хук вызывается только на верхнем уровне компонента или другого хука — не в условии, цикле или обычной функции;
- внутри можно использовать любые хуки React;
- каждый вызов создаёт своё состояние: два компонента с `useDebouncedValue` не делят значение;
- хук возвращает то, что удобно: значение, кортеж `[value, actions]` или объект; главное — стабильный и понятный контракт.

Пример с загрузкой данных:

```tsx
type AsyncState<T> = {
  data: T | null;
  loading: boolean;
  error: Error | null;
};

function useFetch<T>(url: string): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: null });

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<T>;
      })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState({
          data: null,
          loading: false,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      });

    return () => controller.abort();
  }, [url]);

  return state;
}
```

```tsx
function UserCard({ id }: { id: string }) {
  const { data, loading, error } = useFetch<User>(`/api/users/${id}`);

  if (loading) return <Spinner />;
  if (error) return <ErrorNotice message={error.message} />;
  return <h2>{data?.name}</h2>;
}
```

Когда стоит выносить хук:

- одна и та же связка состояния и эффекта повторяется в нескольких компонентах;
- логика сложная и её хочется тестировать отдельно;
- компонент разрастается, и навигацию по нему можно упростить.

Когда не стоит: если логика используется один раз или это просто набор вычислений без хуков — достаточно обычной функции. Преждевременная абстракция прячет код и усложняет отладку.

Для отладки в DevTools есть `useDebugValue`, который показывает подпись хука. Для тестов хуки проверяют через `renderHook` из Testing Library, оборачивая вызов в компонент. И главное: кастомный хук не является глобальным стором — если состояние должно быть общим, его поднимают выше или выносят во внешний store.
