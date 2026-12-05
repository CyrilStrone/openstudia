## Зачем нужен глобальный state

Половина вопросов про Redux на самом деле про другое: где должно жить конкретное состояние. Redux — один из вариантов, а не обязательный слой любого React-приложения.

### Каковы преимущества использования Redux по сравнению с локальным состоянием компонентов?

Локальное состояние (`useState`, `useReducer`) — дефолт. Оно простое, изолированное и не требует инфраструктуры. Redux нужен, когда появляются требования, которые локальное состояние не покрывает.

**Что даёт Redux**

- **Единый источник истины** для данных, которые нужны в разных частях дерева: корзина, профиль, права, настройки.
- **Предсказуемые переходы**: изменение описывается action'ом, а не набором сеттеров в разных компонентах.
- **Инструменты**: DevTools с историей действий, time-travel, диффом состояния.
- **Правила вместо договорённостей**: где хранится, как меняется, кто читает — зафиксировано структурой.
- **Побочные эффекты в одном месте**: thunk, listener middleware, RTK Query вместо `useEffect` в каждом компоненте.
- **Переживание размонтирования**: состояние не теряется при переходе между страницами.

**Чего Redux не даёт**

- Автоматической производительности: подписки и селекторы всё равно нужно продумывать.
- Меньше связанности: глобальный store добавляет индирекцию, и без дисциплины код читается хуже.
- Выигрыша в маленьком приложении: три экрана и одна форма прекрасно живут на `useState`.

```tsx
// Локально: состояние нужно только этой форме
const [draft, setDraft] = useState('');

// Глобально: заказ нужен шапке, странице оформления и экрану оплаты
const items = useAppSelector(selectCartItems);
```

Практический критерий: если данные нужны **двум и более удалённым друг от друга ветвям** и меняются по нетривиальным правилам — глобальное состояние оправдано. Если данные нужны одной ветви — держите их там.

### Какова цель библиотеки Redux и как она работает с React?

Redux — самостоятельная библиотека управления состоянием, не привязанная к React. Store хранит состояние, action'ы описывают события, reducer'ы вычисляют новое состояние.

С React его связывает `react-redux`:

```tsx
// main.tsx
import { Provider } from 'react-redux';
import { store } from './store';

<Provider store={store}>
  <App />
</Provider>;
```

```tsx
// cart.tsx
import { useAppDispatch, useAppSelector } from './store';
import { addItem } from './cart.slice';

function AddToCart({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const inCart = useAppSelector((state) => selectIsInCart(state, product.id));
  return (
    <button disabled={inCart} onClick={() => dispatch(addItem(product))}>
      {inCart ? 'В корзине' : 'Купить'}
    </button>
  );
}
```

Как это устроено внутри:

- `Provider` кладёт store в React-контекст, но не заставляет всех потребителей рендериться при каждом изменении.
- `useSelector` подписывается на store через `useSyncExternalStore`: React узнаёт об изменении и вызывает селектор, чтобы понять, изменился ли результат.
- Компонент рендерится, только если результат селектора отличается от предыдущего (`Object.is`, либо своя функция сравнения).
- `connect` делает то же самое для классовых компонентов через HOC; в новом коде его заменяют хуки.

Ключевая мысль: Redux решает задачу «состояние + правила его изменения + подписки», а React Redux — только задачу эффективной подписки компонентов на это состояние.

## Принципы и поток данных

### Какие ключевые принципы Redux?

Три принципа, которые не менялись с 2015 года, хотя инструменты вокруг них сильно обновились.

**1. Единое хранилище.** Всё состояние приложения — в одном дереве объектов. Это упрощает сериализацию, отладку и восстановление.

**2. Состояние только для чтения.** Изменить его можно лишь через action — объект, описывающий, что произошло.

**3. Изменения вычисляются чистыми функциями.** Reducer получает текущее состояние и action и возвращает новое состояние, не мутируя старое.

```ts
type CartState = { items: CartItem[] };

function cartReducer(state: CartState = { items: [] }, action: CartAction): CartState {
  switch (action.type) {
    case 'cart/itemAdded':
      return { ...state, items: [...state.items, action.payload] };
    default:
      return state;
  }
}
```

Что стоит добавить к классической формулировке:

- Состояние — **сериализуемые данные**: без классов, функций, промисов и `Date` в качестве значений (даты лучше хранить строками или числами).
- Reducer'ы **комбинируются**: каждый отвечает за свою ветку.
- Побочные эффекты (сеть, логирование, доступ к `localStorage`) живут в middleware, а не в reducer'ах.
- В современном Redux Toolkit «не мутировать» пишется как `state.items.push(...)` — Immer создаёт новый объект за вас, но принцип тот же.

### Как работает хранилище (store) в Redux?

Store — объект с тремя методами и подписками.

```ts
import { configureStore } from '@reduxjs/toolkit';
import { cartReducer } from './cart.slice';

export const store = configureStore({
  reducer: { cart: cartReducer },
});

store.getState();                                  // текущее состояние
store.dispatch(cartSlice.actions.addItem(item));   // изменение
const unsubscribe = store.subscribe(() => {         // уведомление
  console.log(store.getState());
});
unsubscribe();
```

Что важно знать:

- **Store один.** Не «по store на фичу»: разделение делается через reducer'ы и срезы, а не через несколько хранилищ.
- **`subscribe` не даёт diff.** Слушатель вызывается после каждого dispatch, даже если ветка не изменилась; сравнение — задача подписчика.
- **В React `subscribe` напрямую почти не нужен**: `useSelector` делает это эффективнее и с отпиской при размонтировании.
- **`configureStore`** сразу включает DevTools (в dev), thunk, проверку сериализуемости и иммутабельности. В продакшене проверки отключены.
- **`replaceReducer`** существует для динамической подстановки редьюсеров, но в обычном приложении не нужен: `combineSlices` в RTK 2 решает эту задачу аккуратнее.

Store — не «база данных»: он живёт в памяти и исчезает при перезагрузке. Персистентность — отдельный слой (localStorage, IndexedDB, сервер).

### Объясните структуру действий (actions) в Redux

Action — обычный объект, описывающий событие. Обязательно есть `type`, остальное — по соглашению.

```ts
type AddTodoAction = {
  type: 'todos/add';
  payload: { id: string; text: string };
};

const addTodo = (text: string): AddTodoAction => ({
  type: 'todos/add',
  payload: { id: crypto.randomUUID(), text },
});
```

Стандартные поля:

- `type` — строка, обычно `домен/событие`.
- `payload` — данные события.
- `meta` — служебная информация (например, для middleware).
- `error` — флаг ошибки (`true`), если action описывает неудачу.

В RTK action создаётся автоматически из имени reducer'а, а `prepare` позволяет добавить вычисляемые поля:

```ts
import { createAction, nanoid } from '@reduxjs/toolkit';

const addTodo = createAction('todos/add', (text: string) => ({
  payload: { id: nanoid(), text, createdAt: new Date().toISOString() },
}));
```

Практические правила:

- Action — **событие**, а не команда установки: `userLoggedIn`, а не `setUser`. Событие описывает, что произошло, и reducer сам решает, как это отразить.
- Payload должен быть сериализуемым: он попадает в DevTools и в логи.
- Тип лучше держать в одном месте (константы или `createSlice`), чтобы не искать опечатки по строкам.
- Не кладите в action функции и классы: время путешествия по истории кончится на первом же сериализованном снимке.

### Можете объяснить роль действий, редьюсеров и хранилища в Redux?

Это три роли одного цикла.

- **Action** — «что произошло». Иммутабельное описание события.
- **Reducer** — «как это меняет состояние». Чистая функция `(state, action) => state`.
- **Store** — «где это лежит». Хранит состояние, принимает action'ы, вызывает reducer'ы и уведомляет подписчиков.

```ts
// 1. Компонент отправляет событие
dispatch({ type: 'counter/incremented' });

// 2. Reducer вычисляет новое состояние
function counterReducer(state = 0, action: { type: string }) {
  switch (action.type) {
    case 'counter/incremented':
      return state + 1;
    default:
      return state;
  }
}

// 3. Подписчики получают новое значение
const count = useSelector((state: RootState) => state.counter);
```

Между action и reducer стоит middleware: именно там выполняются побочные эффекты. Reducer остаётся чистым и синхронным, а всё «грязное» — сеть, логи, таймеры — происходит вокруг него.

Полезно помнить: reducer'ов много, store один, action'ов — сколько нужно. Reducer не «вызывает» другой reducer; композиция делается через `combineReducers` или `extraReducers`, а cross-slice реакции — через listener middleware.

### Как выглядит типичный поток данных в приложении React с Redux?

Однонаправленный цикл:

1. Пользователь взаимодействует с UI.
2. Компонент вызывает `dispatch(action)`.
3. Middleware может перехватить action (логирование, запрос, thunk).
4. Reducer'ы вычисляют новое состояние.
5. Store уведомляет подписчиков.
6. `useSelector` сравнивает результат и решает, рендерить ли компонент.
7. UI отображает новое состояние — и цикл повторяется.

```tsx
function AddButton({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  return <button onClick={() => dispatch(addItem(product))}>Добавить</button>;
}
```

Особенности, которые ломают наивную модель:

- **Асинхронность.** Между dispatch и обновлением состояния проходит время. Поэтому в состоянии появляются `status`, `error`, а в UI — pending-состояния.
- **Не все подписчики рендерятся.** `useSelector` сравнивает результат; изменение несвязанной ветки не должно будить компонент.
- **Селектор выполняется на каждый dispatch.** Дорогой селектор без мемоизации — частая причина просадок.
- **Один dispatch может обновить несколько веток** (через несколько reducer'ов), и React отрендерит затронутые компоненты один раз, если обновления попали в один тик.

### Что такое чистые функции в контексте Redux?

Чистая функция:

- при одних и тех же аргументах возвращает один и тот же результат;
- не имеет побочных эффектов: не пишет в сеть, не трогает DOM, не меняет аргументы, не зависит от внешнего изменяемого состояния.

```ts
// Чисто: результат зависит только от аргументов
function addItem(state: CartState, item: CartItem): CartState {
  return { ...state, items: [...state.items, item] };
}

// Нечисто: глобальное время, сеть, мутация
function addItemImpure(state: CartState, item: CartItem) {
  state.items.push(item);                  // мутация аргумента
  localStorage.setItem('cart', '…');       // побочный эффект
  return { ...state, savedAt: Date.now() }; // недетерминизм
}
```

Почему в Redux это критично:

- **DevTools воспроизводит историю**, прогоняя action'ы заново. Если reducer зависит от времени или случая, состояние не воспроизведётся.
- **Тесты** становятся тривиальными: `expect(reducer(state, action)).toEqual(expected)`.
- **Оптимизация.** React и Redux полагаются на сравнение ссылок; мутация ломает обнаружение изменений.
- **Предсказуемость.** Любое изменение можно объяснить парой «старое состояние + action».

Immer в RTK позволяет писать `state.items.push(item)` — это синтаксический сахар: библиотека отслеживает изменения черновика и возвращает новое состояние. Правило «не мутировать входные данные» остаётся, но за вас его соблюдает Immer.

### Каково значение неизменности в Redux?

**Неизменность (immutability)** — состояние не меняется на месте: создаётся новая версия, а старая остаётся нетронутой.

```ts
// Плохо: старый объект изменён, ссылка та же
state.user.name = 'Анна';

// Хорошо: новая ветка, новая ссылка
return { ...state, user: { ...state.user, name: 'Анна' } };
```

Зачем это нужно:

- **Обнаружение изменений по ссылке.** Redux и React сравнивают ссылки (`prev === next`), а не глубоко обходят объекты. Новая ссылка = изменение.
- **История и time-travel.** Каждый снимок остаётся валидным, потому что никто не менял старые объекты.
- **Мемоизация.** `reselect` кэширует по ссылкам входных данных; мутация делает кэш неверным.
- **Параллельные фичи.** Компонент, который держит ссылку на старое состояние, не увидит внезапных изменений.

В RTK это выглядит как мутация, но не является ею:

```ts
const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] as CartItem[] },
  reducers: {
    addItem(state, action: PayloadAction<CartItem>) {
      state.items.push(action.payload); // Immer создаст новый объект
    },
  },
});
```

Важное ограничение: внутри `createSlice` нельзя одновременно мутировать `state` и возвращать новое значение — выберите одно. И нельзя выносить draft наружу: после завершения reducer'а он недействителен.

Если иммутабельность нарушена, симптом обычно такой: компонент не обновляется, селектор возвращает устаревшие данные, DevTools показывает «ничего не изменилось».

### Каково назначение dispatch в React Redux?

`dispatch` отправляет action в store. Это единственный штатный способ инициировать изменение состояния.

```tsx
import { useDispatch } from 'react-redux';
import type { AppDispatch } from './store';

function Counter() {
  const dispatch = useDispatch<AppDispatch>();
  return <button onClick={() => dispatch(incremented())}>+1</button>;
}
```

Что полезно знать:

- **`dispatch` стабилен** между рендерами, его можно не указывать в зависимостях эффекта.
- **Возвращаемое значение.** Для обычного action это сам action, для thunk — то, что вернула функция (часто промис):

```tsx
const result = await dispatch(createOrder(payload)).unwrap();
```

- **Не dispatch'ьте во время рендера.** Это побочный эффект: только обработчики событий и эффекты.
- **Типизация.** `useDispatch.withTypes<AppDispatch>()` (react-redux 9.1+) избавляет от приведения типов в каждом компоненте.
- **Батчинг.** Несколько dispatch подряд в одном обработчике дадут один рендер React 18+, отдельный `batch` не нужен.

`dispatch` не «меняет состояние» напрямую: он лишь передаёт событие в цепочку middleware → reducer. Именно поэтому в DevTools видно, какой action привёл к какому изменению.

## React Redux: подключение

### Как подключить React-компонент к Redux-store?

Три шага: провайдер, типизированные хуки, чтение и отправка.

```tsx
// store.ts
import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { cartReducer } from './cart.slice';

export const store = configureStore({ reducer: { cart: cartReducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

```tsx
// main.tsx
createRoot(document.getElementById('root')!).render(
  <Provider store={store}>
    <App />
  </Provider>,
);
```

```tsx
// CartBadge.tsx
export function CartBadge() {
  const count = useAppSelector((state) => state.cart.items.length);
  const dispatch = useAppDispatch();

  return (
    <button onClick={() => dispatch(clearCart())}>
      Корзина: {count}
    </button>
  );
}
```

Правила подписки:

- `useSelector` вызывается на каждый dispatch. Селектор должен быть быстрым и чистым.
- Компонент рендерится, только если результат изменился по ссылке. Возврат нового объекта (`{ a, b }`) каждый раз вызывает рендер — либо два отдельных `useSelector`, либо `shallowEqual`.
- Один компонент может иметь несколько подписок; это нормально и точнее, чем одна большая.
- `connect` остаётся для классовых компонентов; для функций хуки короче и не добавляют обёртку.

### Для чего используется функция connect в React Redux? Какие параметры принимает?

`connect` — HOC, который подписывает компонент на store и передаёт ему props.

```tsx
import { connect } from 'react-redux';

type StateProps = { count: number };
type DispatchProps = { increment: () => void };

function Counter({ count, increment }: StateProps & DispatchProps) {
  return <button onClick={increment}>{count}</button>;
}

const mapStateToProps = (state: RootState): StateProps => ({
  count: state.counter,
});

const mapDispatchToProps = { increment };  // объектная форма: action creator

export default connect(mapStateToProps, mapDispatchToProps)(Counter);
```

Параметры:

- **`mapStateToProps(state, ownProps)`** — какие данные из store попадут в props. Вызывается при каждом изменении store; возвращаемый объект сравнивается поверхностно.
- **`mapDispatchToProps`** — объект с action creator'ами (оборачиваются в `dispatch` автоматически) или функция `(dispatch, ownProps) => props`.
- **`mergeProps(stateProps, dispatchProps, ownProps)`** — если нужно собрать props вручную.
- **`options`** — `pure`, `areStatesEqual`, `areStatePropsEqual`, `forwardRef` и другие тонкие настройки сравнения.

Почему в новом коде его не используют:

- это лишний HOC-слой и отдельный файл-обёртка;
- типизация громоздкая;
- `useSelector`/`useDispatch` делают то же самое без обёртки;
- `connect` скрывает, какие именно данные нужны компоненту.

`connect` всё ещё уместен в большом легаси на классах или когда нужна нестандартная логика сравнения props. Как основной инструмент в 2026 году он устарел.

### Объясните концепцию «компонентов-контейнеров» в React Redux

Классическое разделение (Дэн Абрамов):

- **Presentational** — только разметка и стили, получает данные через props, ничего не знает о Redux.
- **Container** — знает о store, достаёт данные, передаёт action'ы, рендерит presentational-компонент.

```tsx
// presentational: чистая функция от props
export function CartView({ items, total, onRemove }: CartViewProps) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          {item.title} — {item.price}
          <button onClick={() => onRemove(item.id)}>Удалить</button>
        </li>
      ))}
      <li>Итого: {total}</li>
    </ul>
  );
}
```

```tsx
// container: знает про store
export function CartContainer() {
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const dispatch = useAppDispatch();

  return (
    <CartView
      items={items}
      total={total}
      onRemove={(id) => dispatch(removeItem(id))}
    />
  );
}
```

Что изменилось с хуками: контейнер перестал быть отдельным HOC-слоем и стал обычным компонентом-страницей. Разделение при этом осталось полезным:

- **UI-компоненты** проще тестировать и переиспользовать: они не требуют `Provider`.
- **Контейнер** — единственное место, где известны селекторы и action'ы; при рефакторинге store меняется только он.
- **Дизайн-система** не зависит от состояния приложения.

Вредная крайность — делать контейнер на каждый чих. Если компонент используется в одном месте и уже получает данные из хука, дополнительный слой только добавляет файлов.

## Redux Toolkit

### Что такое Redux Toolkit и зачем он нужен?

**Redux Toolkit (RTK)** — официальный способ писать Redux. Это не «другой Redux», а набор утилит и правильных настроек по умолчанию.

Что входит:

- `configureStore` — store с thunk, DevTools и проверками.
- `createSlice` — reducer'ы и action creator'ы в одном месте.
- `createAsyncThunk` — стандартные асинхронные операции.
- `createEntityAdapter` — нормализованные коллекции.
- `createSelector` (реэкспорт `reselect`) — мемоизированные селекторы.
- `createListenerMiddleware` — реакции на action'ы.
- **RTK Query** — слой работы с API и кэшем.

```ts
export const store = configureStore({
  reducer: { cart: cartReducer, api: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});
```

Зачем это нужно:

- **Меньше шаблонного кода.** Не нужно вручную писать константы типов, action creator'ы и `switch`.
- **Immer из коробки**: reducer'ы выглядят как мутации, но остаются иммутабельными.
- **Правильные настройки**: thunk подключён, DevTools включён, проверки сериализуемости и мутаций работают в dev.
- **Единый стиль** в команде и в документации.

Чего RTK не делает: не решает, нужно ли вам вообще глобальное состояние, и не отменяет необходимость думать о структуре и селекторах. Для маленького приложения Redux в любом виде — лишний слой.

### Как использовать createSlice и какие преимущества он предоставляет?

`createSlice` объединяет начальное состояние, reducer'ы и автоматически созданные action creator'ы.

```ts
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type CartState = { items: CartItem[]; coupon: string | null };

const initialState: CartState = { items: [], coupon: null };

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    itemAdded(state, action: PayloadAction<CartItem>) {
      state.items.push(action.payload);        // Immer
    },
    itemRemoved(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    couponApplied: {
      reducer(state, action: PayloadAction<string>) {
        state.coupon = action.payload;
      },
      prepare(code: string) {
        return { payload: code.trim().toUpperCase() };
      },
    },
  },
  extraReducers: (builder) => {
    builder.addCase(checkout.fulfilled, (state) => {
      state.items = [];
      state.coupon = null;
    });
  },
});

export const { itemAdded, itemRemoved, couponApplied } = cartSlice.actions;
export const selectCartItems = (state: RootState) => state.cart.items;
export default cartSlice.reducer;
```

Преимущества:

- **Один файл** на срез состояния: типы, начальное состояние, reducer'ы, action'ы, селекторы.
- **Автоматические типы action'ов**: `cart/itemAdded`. Их не нужно синхронизировать вручную.
- **`prepare`** убирает нормализацию payload'а из компонентов.
- **`extraReducers`** позволяет реагировать на чужие action'ы (например, на `createAsyncThunk`) без циклических импортов.
- **Immer** делает обновления вложенных структур читаемыми.
- **Локальные селекторы** рядом со срезом уменьшают связность.

Ограничение: `createSlice` (как и `createReducer`) всегда оборачивает reducer'ы в Immer. Для `Map`/`Set` нужно дополнительно вызвать `enableMapSet()` из Immer, а если Immer не подходит вовсе — reducer пишут обычной функцией и подключают через `combineReducers` или `configureStore`.

### Что такое createReducer и как его использовать?

`createReducer` создаёт reducer из карты обработчиков и включает Immer.

```ts
import { createReducer } from '@reduxjs/toolkit';

type State = { count: number; lastError: string | null };

const initialState: State = { count: 0, lastError: null };

export const counterReducer = createReducer(initialState, (builder) => {
  builder
    .addCase(incremented, (state) => {
      state.count += 1;
    })
    .addCase(reset, () => initialState)
    .addMatcher(
      (action) => action.type.endsWith('/rejected'),
      (state, action) => {
        state.lastError = action.error.message ?? 'Unknown error';
      },
    );
});
```

Зачем он нужен, если есть `createSlice`:

- reducer без собственных action'ов (обрабатывает только чужие);
- общий reducer для нескольких срезов;
- когда не нужен файл среза и автоматические creator'ы.

Что важно:

- Обработчики могут либо мутировать `state` (Immer), либо вернуть новое значение, но не то и другое одновременно.
- `addDefaultCase` задаёт поведение по умолчанию.
- `builder.addMatcher` удобен для типовых паттернов: «любая ошибка», «любой pending».
- Возврат `initialState` напрямую безопасен, если Immer не пытается его мутировать: для полного сброса лучше `return { ...initialState }` или фабрика.

В большинстве случаев `createSlice` читается лучше; `createReducer` — инструмент для особых случаев.

### Как использовать combineReducers и зачем это нужно?

`combineReducers` собирает несколько reducer'ов в один, где каждый управляет своей веткой состояния.

```ts
import { combineReducers } from '@reduxjs/toolkit';

const rootReducer = combineReducers({
  users: usersReducer,
  posts: postsReducer,
  comments: commentsReducer,
});
```

Что происходит:

- Каждый reducer получает **только свою** часть состояния и весь action.
- Ключи объекта становятся ключами state: `state.users`, `state.posts`.
- Неизвестный action проходит через все reducer'ы; каждый возвращает своё состояние без изменений.
- В dev-режиме Redux предупреждает о неожиданных ключах — это ловит опечатки в именах.

В RTK `combineReducers` вызывать вручную почти не нужно: `configureStore` делает это сам.

```ts
export const store = configureStore({
  reducer: {
    users: usersReducer,
    posts: postsReducer,
  },
});
```

Когда всё же нужен явно:

- reducer собирается вне `configureStore` (тесты, SSR, переиспользуемая фабрика store);
- нужен `preloadedState` для гидрации;
- а если ветки нужно добавлять позже, смотрят в сторону `combineSlices` (RTK 2), а не `combineReducers`.

Совет по структуре: группируйте состояние по **домену**, а не по типу данных. `cart`, `orders`, `session` полезнее, чем `entities`, `ui`, `forms`.

### Как RTK помогает в обработке асинхронных запросов и побочных эффектов?

Три инструмента под разные задачи.

**1. `createAsyncThunk`** — стандартный запрос с жизненным циклом.

```ts
export const fetchOrders = createAsyncThunk(
  'orders/fetch',
  async (_, { signal, rejectWithValue }) => {
    const response = await fetch('/api/orders', { signal });
    if (!response.ok) return rejectWithValue('Не удалось загрузить заказы');
    return (await response.json()) as Order[];
  },
);
```

**2. `extraReducers`** — реакции на `pending`/`fulfilled`/`rejected`.

```ts
extraReducers: (builder) => {
  builder
    .addCase(fetchOrders.pending, (state) => {
      state.status = 'loading';
      state.error = null;
    })
    .addCase(fetchOrders.fulfilled, (state, action) => {
      state.status = 'succeeded';
      state.items = action.payload;
    })
    .addCase(fetchOrders.rejected, (state, action) => {
      state.status = 'failed';
      state.error = (action.payload as string) ?? action.error.message ?? 'Ошибка';
    });
},
```

**3. RTK Query** — когда запросов много и нужен кэш, дедупликация и инвалидация. Тогда `createAsyncThunk` для чтения данных не нужен вовсе.

Для цепочек реакций (например, «после оформления заказа очистить корзину и показать уведомление») удобен `createListenerMiddleware`:

```ts
listener.startListening({
  matcher: orderPlaced.match,
  effect: async (action, api) => {
    api.dispatch(cartCleared());
    api.dispatch(notificationShown('Заказ оформлен'));
  },
});
```

Что RTK не прячет: гонки запросов, отмену, повторные попытки и ошибки сети всё равно нужно обрабатывать явно.

### Что такое createAsyncThunk и как его использовать?

`createAsyncThunk` создаёт thunk с тремя автоматическими action'ами: `pending`, `fulfilled`, `rejected`.

```ts
type Order = { id: string; title: string };

export const createOrder = createAsyncThunk<
  Order,                                  // результат
  { title: string },                      // аргумент
  { rejectValue: { message: string } }    // типы для rejectWithValue
>('orders/create', async (input, { rejectWithValue, signal }) => {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  });

  if (!response.ok) {
    return rejectWithValue({ message: 'Не удалось создать заказ' });
  }
  return (await response.json()) as Order;
});
```

Использование в компоненте:

```tsx
const dispatch = useAppDispatch();

async function handleSubmit(values: FormValues) {
  try {
    const order = await dispatch(createOrder(values)).unwrap();
    navigate(`/orders/${order.id}`);
  } catch (error) {
    // rejectWithValue кладёт значение в error, обычная ошибка — в error.message
  }
}
```

Детали:

- **`pending`/`fulfilled`/`rejected`** создаются автоматически; reducer ловит их в `extraReducers`.
- **`rejectWithValue`** даёт предсказуемый payload ошибки вместо сериализованного исключения. Если его не использовать, в `action.error.message` будет общее сообщение.
- **`signal`** приходит из `thunkAPI` и позволяет отменить запрос при `dispatch(thunk.abort())` или размонтировании экрана.
- **`condition`** в конфигурации `createAsyncThunk` позволяет не запускать запрос (например, если данные уже грузятся).
- **`unwrap()`** возвращает промис с результатом и бросает при ошибке — удобно для навигации и обработки в компоненте.
- **`getState` и `dispatch`** доступны в `thunkAPI`, но злоупотреблять ими не стоит: логика в компоненте часто читается лучше.

Для чтения с кэшем `createAsyncThunk` избыточен — там лучше RTK Query.

### Как использовать RTK Query для работы с API запросами?

RTK Query — часть RTK, которая берёт на себя загрузку, кэш и инвалидацию.

```ts
// api.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Order'],
  endpoints: (builder) => ({
    getOrders: builder.query<Order[], void>({
      query: () => 'orders',
      providesTags: ['Order'],
    }),
    createOrder: builder.mutation<Order, NewOrder>({
      query: (body) => ({ url: 'orders', method: 'POST', body }),
      invalidatesTags: ['Order'],   // список перезагрузится сам
    }),
  }),
});

export const { useGetOrdersQuery, useCreateOrderMutation } = api;
```

```ts
// store.ts
export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});
```

```tsx
function OrdersPage() {
  const { data, isLoading, isError, refetch } = useGetOrdersQuery();
  const [createOrder, { isLoading: isCreating }] = useCreateOrderMutation();

  if (isLoading) return <Spinner />;
  if (isError) return <button onClick={refetch}>Повторить</button>;

  return (
    <>
      {data?.map((order) => <OrderRow key={order.id} order={order} />)}
      <button onClick={() => createOrder({ title: 'Новый' })} disabled={isCreating}>
        Создать
      </button>
    </>
  );
}
```

Что даёт:

- **Дедупликация.** Два компонента с одинаковым запросом используют один кэш и один сетевой вызов.
- **Инвалидация по тегам.** После мутации связанные запросы перезагружаются без ручного кода.
- **Состояния.** `isLoading`, `isFetching`, `isError`, `error`, `refetch` — уже есть.
- **Оптимистичные обновления.** `onQueryStarted` + `updateQueryData`.
- **Условные запросы.** `skipToken` или `{ skip: !id }`.

Не для всего: локальный UI-стейт, формы и сложная бизнес-логика остаются в обычном state. RTK Query — про серверные данные.

### Что такое RTK Query?

**RTK Query** — слой получения и кэширования данных внутри Redux Toolkit. Он генерирует reducer, middleware и хуки из описания эндпоинтов.

Из чего состоит:

- **`createApi`** — конфигурация: базовый query, теги, эндпоинты.
- **`fetchBaseQuery`** — обёртка над `fetch` с заголовками, JSON и обработкой ошибок.
- **`builder.query`** — чтение; **`builder.mutation`** — изменение.
- **Кэш** — нормализованный по ключу `endpoint + аргумент`, с временем жизни и перезагрузкой при монтировании.
- **Хуки** — `useGetXQuery`, `useXMutation` с состояниями и методами.

Чем отличается от «просто fetch в useEffect»:

- нет ручных `loading`/`error`/`data` в каждом компоненте;
- нет повторных запросов при каждом монтировании, если данные свежие;
- есть инвалидация и обновление связанных данных;
- есть отмена, повтор и поллинг.

Чем отличается от TanStack Query: RTK Query живёт в Redux store (и это плюс, если Redux уже есть) и теснее связан с RTK; TanStack Query не требует Redux и удобнее в приложении без глобального store. Оба — про **серверное** состояние, а не про замену Redux целиком.

### Как использовать createSelector из reselect с RTK?

RTK реэкспортирует `createSelector`, поэтому отдельная зависимость не нужна.

```ts
import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './store';

const selectOrders = (state: RootState) => state.orders.items;
const selectFilter = (state: RootState) => state.orders.filter;

export const selectVisibleOrders = createSelector(
  [selectOrders, selectFilter],
  (orders, filter) => orders.filter((order) => order.status === filter),
);
```

Как это работает:

- Входные селекторы выполняются при каждом вызове.
- Если их результаты совпали по ссылке с предыдущими, возвращается закэшированный результат без пересчёта.
- Если нет — вызывается вторая функция, результат кэшируется.

Правила:

- Селектор должен быть **чистым**: никаких запросов и мутаций.
- Мемоизация опирается на иммутабельность: если массив мутировали на месте, ссылка не изменилась и кэш вернёт старое.
- В reselect 5 кэш по умолчанию (`weakMapMemoize`) держит результаты для разных наборов аргументов, в старых версиях (`defaultMemoize`) — только последний. Для параметризованных селекторов с большой кардинальностью всё равно нужен `re-reselect` или явное ограничение кэша.
- Не создавайте селектор внутри компонента: он будет новым на каждом рендере, и кэш не сработает.

```tsx
// Селектор создаётся на уровне модуля
const visible = useAppSelector(selectVisibleOrders);
```

### Что такое createEntityAdapter и как он используется?

`createEntityAdapter` — утилита RTK для нормализованных коллекций: она хранит сущности как `{ ids, entities }` и даёт готовые CRUD-reducer'ы.

```ts
import { createEntityAdapter, createSlice, type PayloadAction } from '@reduxjs/toolkit';

type Order = { id: string; title: string; createdAt: string };

const ordersAdapter = createEntityAdapter<Order>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
});

const ordersSlice = createSlice({
  name: 'orders',
  initialState: ordersAdapter.getInitialState({ status: 'idle' as 'idle' | 'loading' }),
  reducers: {
    orderAdded: ordersAdapter.addOne,
    ordersReceived(state, action: PayloadAction<Order[]>) {
      ordersAdapter.setAll(state, action.payload);
    },
    orderUpdated: ordersAdapter.updateOne,
    orderRemoved: ordersAdapter.removeOne,
  },
});

// Селекторы генерируются из того же адаптера
export const {
  selectAll: selectAllOrders,
  selectById: selectOrderById,
  selectIds: selectOrderIds,
  selectTotal: selectOrdersTotal,
} = ordersAdapter.getSelectors<RootState>((state) => state.orders);
```

Что это даёт:

- **Единый формат** `ids` + `entities` — не нужно изобретать структуру в каждом срезе.
- **Готовые операции**: `addOne`, `addMany`, `upsertOne`, `upsertMany`, `setAll`, `updateOne`, `removeMany`. `upsertMany` особенно удобен для ответов API.
- **Сортировка** через `sortComparer` влияет на порядок в `selectAll`, а не на хранение.
- **Селекторы** уже мемоизированы и типизированы.
- **Дополнительные поля** состояния (`status`, `error`) живут рядом с коллекцией через `getInitialState(extra)`.

Ограничения: адаптер работает с сущностями, у которых есть один ключ (по умолчанию `id`). Для составных ключей нужен `selectId`, а для дерева или графа он не подходит.

## Асинхронность и побочные эффекты

### Как вы используете redux-thunk для работы с асинхронными действиями?

Thunk — это функция, которую можно отправить в `dispatch` вместо action'а. Middleware вызывает её, передав `dispatch` и `getState`.

В современном Redux отдельно устанавливать `redux-thunk` не нужно: он входит в `configureStore` по умолчанию.

```ts
// store.ts
export type AppThunk<R = void> = (
  dispatch: AppDispatch,
  getState: () => RootState,
) => R;

export const refreshCart =
  (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const userId = selectUserId(getState());
    if (!userId) return;

    dispatch(cartLoadingStarted());
    try {
      const cart = await api.getCart(userId);
      dispatch(cartLoaded(cart));
    } catch (error) {
      dispatch(cartLoadFailed(toMessage(error)));
    }
  };

// вызов
await dispatch(refreshCart());
```

Когда хватает thunk'а:

- оркестрация нескольких action'ов;
- чтение состояния перед запросом (`getState`);
- условная логика «если уже загружается — не начинать».

Когда лучше `createAsyncThunk`: стандартный запрос с `pending/fulfilled/rejected`, отменой и типизированной ошибкой. Когда лучше RTK Query: чтение серверных данных с кэшем. Когда лучше listener middleware: реакция на уже случившийся action.

Чего избегать: гигантских thunk'ов с бизнес-логикой на 300 строк. Если функция знает про пять срезов и три API, её место — в отдельном сервисе, а не в «экшене».

Старая схема с `createStore(reducer, applyMiddleware(thunk))` встречается в легаси; в новом коде `createStore` не используют.

### Что такое middleware в Redux и для чего он используется?

Middleware — функция, которая оборачивает `dispatch` и может делать что-то до или после передачи action дальше.

```ts
import type { Middleware } from '@reduxjs/toolkit';

export const logger: Middleware = (store) => (next) => (action) => {
  console.log('dispatching', action);
  const result = next(action);
  console.log('next state', store.getState());
  return result;
};
```

Форма записи: `store => next => action => result`. `next(action)` передаёт action следующему middleware или в store; вернуть результат нужно всегда, иначе thunk'и и промисы «потеряются».

Для чего используют:

- **Асинхронность** — thunk, saga, observables.
- **Логирование и аналитика** — какие события происходят и в каком порядке.
- **Обработка ошибок** — централизованный репорт в мониторинг.
- **Побочные эффекты** — сохранение в `localStorage`, обновление токена, отправка в WebSocket.
- **Трансформация action'ов** — нормализация, добавление метаданных.

Подключение в RTK:

```ts
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(logger).prepend(analytics),
});
```

`getDefaultMiddleware()` уже включает thunk и проверки; `prepend`/`concat` добавляют свои, не теряя стандартные.

Современная альтернатива для «реакций на action» — `createListenerMiddleware`: он не оборачивает dispatch, а подписывается на конкретные action'ы, умеет ждать, отменяться и работать с `AbortSignal`. Middleware остаётся для сквозных задач вроде логирования.

Правила: не мутировать `action`, не вызывать `next` дважды, не глотать ошибки и не превращать middleware в место для бизнес-логики.

### Как вы используете redux-saga для работы с асинхронными действиями?

`redux-saga` описывает побочные эффекты генераторами: сага «слушает» action'ы и выполняет шаги, которые можно тестировать по отдельности.

```ts
import { call, put, takeLatest } from 'redux-saga/effects';

function* fetchOrdersSaga(action: ReturnType<typeof ordersRequested>) {
  try {
    const orders: Order[] = yield call(api.getOrders, action.payload.userId);
    yield put(ordersSucceeded(orders));
  } catch (error) {
    yield put(ordersFailed(toMessage(error)));
  }
}

export function* ordersSaga() {
  yield takeLatest(ordersRequested.type, fetchOrdersSaga);
}
```

Что даёт:

- **Декларативные эффекты** (`call`, `put`, `select`, `fork`, `race`) — сага описывает, что сделать, а не как.
- **Управление потоком**: `takeLatest` отменяет предыдущий запрос, `takeEvery` обрабатывает все, `race` — таймауты.
- **Тестируемость**: генератор можно «прокрутить» и сравнить yielded-эффекты без реальной сети.
- **Сложные сценарии**: очереди, повторные попытки, координация нескольких запросов.

Цена:

- дополнительная парадигма (генераторы, эффекты) и порог входа;
- много кода на типовой запрос;
- отладка через DevTools сложнее, чем у thunk;
- в 2026 году саги — это поддержка существующих кодовых баз, а не выбор по умолчанию.

Современные альтернативы: `createAsyncThunk` для стандартных запросов, `createListenerMiddleware` для реакций и цепочек, RTK Query для кэша и отмены. Saga стоит оставить там, где уже есть сложные потоки и команда умеет с ней работать.

## Селекторы и Reselect

### Что такое селекторы и как их использовать? Какие есть библиотеки?

**Селектор** — функция `(state) => value`, которая извлекает или вычисляет данные.

```ts
// простой селектор
export const selectCartItems = (state: RootState) => state.cart.items;

// производный
export const selectCartCount = (state: RootState) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);

// использование
const count = useAppSelector(selectCartCount);
```

Зачем они нужны:

- **Инкапсуляция структуры.** Компонент не знает, что `items` лежит в `cart`, а не в `orders`.
- **Переиспользование.** Один селектор — много компонентов.
- **Тестируемость.** Чистая функция от состояния.
- **Точка оптимизации.** Мемоизация добавляется в одном месте.

Библиотеки:

- **`reselect`** — стандарт: `createSelector`, мемоизация по ссылкам. Входит в RTK.
- **`re-reselect`** — кэш на каждый ключ (например, по `userId`), когда параметризованный селектор вызывается для многих сущностей.
- **`proxy-memoize`** — мемоизация по фактически прочитанным полям, удобно для «умных» селекторов без ручного списка входов.

Правила:

- Именуйте с `select`: `selectVisibleOrders`.
- Храните селекторы рядом со срезом.
- Не создавайте селектор в рендере.
- Возвращайте минимально необходимое: подписка на весь объект будит компонент чаще, чем нужно.

### Reselect для чего?

`reselect` решает две связанные проблемы: **повторные вычисления** и **нестабильные ссылки**.

Без мемоизации:

```ts
// Новый массив на каждый вызов: и пересчёт, и новая ссылка
const visible = orders.filter((order) => order.status === filter);
```

С мемоизацией:

```ts
import { createSelector } from 'reselect';

export const selectVisibleOrders = createSelector(
  [(state: RootState) => state.orders.items, (state: RootState) => state.orders.filter],
  (items, filter) => items.filter((order) => order.status === filter),
);
```

Что это даёт:

- **Производительность.** Пересчёт только при изменении входов.
- **Стабильные ссылки.** Пока входы те же, возвращается тот же массив — `memo`-дети не рендерятся зря, эффекты не перезапускаются.
- **Читаемость.** Сложная логика вынесена из компонента.

Ограничения:

- В reselect 5 по умолчанию работает `weakMapMemoize`: результаты хранятся для нескольких наборов аргументов. В версиях до 5 кэш был на один набор. Это не отменяет осторожности: ключом служит ссылка на аргумент, и кэш может расти.
- Нужна иммутабельность: мутация входа не изменит ссылку, и кэш вернёт старое.
- Мемоизация не нужна для дешёвых селекторов: накладные расходы на сравнение могут быть выше выигрыша.

### Что такое мемоизация и как она используется в Redux с помощью reselect?

Мемоизация — кэширование результата функции по её аргументам. В Redux она применяется к селекторам, потому что они вызываются на каждый dispatch и на каждый рендер подписчика.

```ts
import { createSelector } from '@reduxjs/toolkit';

const selectUsers = (state: RootState) => state.users.entities;
const selectQuery = (state: RootState) => state.users.query;

export const selectMatchingUsers = createSelector(
  [selectUsers, selectQuery],
  (users, query) => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return Object.values(users);
    return Object.values(users).filter((user) =>
      user.name.toLowerCase().includes(normalized),
    );
  },
);
```

Как это работает в `reselect`:

1. Вызываются входные селекторы.
2. Их результаты сравниваются с предыдущими (`Object.is` по каждому).
3. Если все совпали — возвращается кэшированный результат.
4. Иначе вызывается вычислительная функция, результат кэшируется.

Практические выводы:

- Селектор должен зависеть только от состояния (или явных аргументов).
- Для параметризованных селекторов следите за размером кэша и стабильностью аргументов; при высокой кардинальности помогает `re-reselect`.
- Мемоизация не спасёт, если входной селектор сам возвращает новый объект каждый раз.
- Не мемоизируйте всё подряд: селектор из одного `state.x.y` дешевле любого кэша.

### Как оптимизировать производительность Redux приложения?

Оптимизация начинается с вопроса «что именно тормозит»: лишние рендеры, дорогие селекторы или слишком частые dispatch. Дальше — по порядку.

**1. Точность подписок**

```tsx
// Плохо: новый объект на каждый вызов — рендер при любом изменении store
const { items, total } = useAppSelector((state) => ({
  items: state.cart.items,
  total: selectCartTotal(state),
}));

// Хорошо: две отдельные подписки
const items = useAppSelector((state) => state.cart.items);
const total = useAppSelector(selectCartTotal);
```

Если объект действительно нужен целиком, используйте поверхностное сравнение:

```tsx
import { shallowEqual, useSelector } from 'react-redux';

const { a, b } = useSelector(
  (state: RootState) => ({ a: state.x.a, b: state.y.b }),
  shallowEqual,
);
```

**2. Мемоизация производных данных.** `createSelector` спасает и от пересчёта, и от новых ссылок, которые ломают `memo` у дочерних компонентов.

**3. Структура состояния.** Нормализация и `createEntityAdapter` уменьшают объём обновлений: изменилась одна сущность — меняется один объект, а не весь список.

**4. Частота dispatch.** Ввод в поле на каждое нажатие в глобальный store — плохая идея: держите черновик локально, отправляйте по blur или дебаунсу.

**5. Dev-проверки.** `serializableCheck` и `immutableCheck` включены только в разработке, но на больших состояниях заметны и там; при необходимости их настраивают точечно.

Ключевое на интервью — **порядок действий**:

1. **Измерьте.** React DevTools Profiler покажет, какие компоненты рендерятся и почему; Redux DevTools — какие action'ы летят и как часто.
2. **Уберите лишние dispatch.** Ввод, скролл, движение мыши не должны обновлять глобальный store на каждое событие.
3. **Сузьте подписки.** Один компонент — минимально необходимые поля.
4. **Мемоизируйте производные данные**, особенно массивы и объекты.
5. **Нормализуйте.** Обновление одной сущности не должно пересобирать весь список.
6. **Разделяйте состояние.** Огромный срез с разнородными данными заставляет подписчиков проверять всё.
7. **Не храните производные данные.** Дублирование требует синхронизации и увеличивает число обновлений.

Чего избегать:

- `useSelector((state) => state)` — подписка на весь store.
- Мемоизация inline-селекторов внутри компонента.
- `useEffect` на каждое изменение store вместо селектора.
- Хранения «на всякий случай»: каждая лишняя ветка — лишние обновления и баги.

## Данные и структура

### Что такое нормализация данных в Redux? Почему это важно?

Нормализация — хранение сущностей по id вместо вложенных массивов.

```ts
// Ненормализовано: пользователь дублируется в разных местах
const nestedState = {
  orders: [
    { id: 'o1', user: { id: 'u1', name: 'Анна' } },
    { id: 'o2', user: { id: 'u1', name: 'Анна' } },
  ],
};

// Нормализовано: одна запись на сущность
const normalizedState = {
  orders: { byId: { o1: { id: 'o1', userId: 'u1' }, o2: { id: 'o2', userId: 'u1' } }, allIds: ['o1', 'o2'] },
  users: { byId: { u1: { id: 'u1', name: 'Анна' } }, allIds: ['u1'] },
};
```

Почему это важно:

- **Один источник истины.** Изменение имени пользователя не требует обходить все заказы.
- **Дешёвые обновления.** Меняется один объект — не пересобирается вложенное дерево.
- **O(1) доступ** по id вместо `find` по массиву.
- **Простое слияние ответов API**, особенно при пагинации и обновлении.
- **Меньше рассинхронизации** между копиями.

Инструмент — `createEntityAdapter`, который даёт `ids`/`entities`, CRUD-reducer'ы и селекторы.

Когда нормализация не нужна:

- данные вложены и всегда читаются целиком (документ, статья, конфиг);
- сущности не обновляются по отдельности;
- список небольшой и живёт в одном компоненте.

Нормализуйте то, что повторяется и обновляется. Нормализация ради нормализации добавляет `byId`/`allIds` и селекторы там, где хватило бы массива.

### Как эффективно управлять состоянием большого приложения с помощью Redux?

**1. Структура по доменам.** `src/features/orders/orders.slice.ts`, `orders.selectors.ts`, `orders.api.ts`. Не `reducers/`, `actions/`, `selectors/`.

**2. Один срез — одна ответственность.** `cart` не должен знать про `auth`. Взаимодействие — через listener middleware или на уровне компонента.

**3. Селекторы как публичный API среза.** Остальной код не читает `state.orders.items[0].status`, а вызывает `selectOrderStatus(state, id)`.

**4. Нормализация и entity adapter** для коллекций.

**5. Серверное состояние — в RTK Query**, а не в ручных `loading/error` полях каждого среза.

**6. Ленивая загрузка срезов.** В RTK 2 есть `combineSlices`, который позволяет добавлять reducer'ы по мере загрузки фичи:

```ts
import { combineSlices } from '@reduxjs/toolkit';

const rootReducer = combineSlices(cartSlice, ordersSlice);
// позже, при загрузке раздела:
rootReducer.inject(analyticsSlice);
```

**7. Типизированные хуки** и строгие типы `RootState`, чтобы рефакторинг был безопасным.

**8. Дисциплина в DevTools.** Именованные action'ы, читаемые payload'ы, без «мусорных» dispatch на каждое движение.

**9. Тесты.** Reducer'ы и селекторы тестируются без React; компоненты — с реальным store и `renderWithProviders`.

Чего избегать: одного гигантского среза, хранения состояния, которое принадлежит URL или форме, дублирования серверных данных и «на всякий случай» флагов.

## Формы и авторизация

### Как использовать Redux для управления состоянием многокомпонентных форм?

Redux для формы оправдан, когда:

- шаги формы разнесены по маршрутам;
- черновик должен переживать перезагрузку;
- данные формы нужны вне формы (например, предпросмотр в шапке);
- несколько независимых компонентов редактируют одну сущность.

Если ничего из этого нет, локальный `useState`/`useReducer` проще.

```ts
type CheckoutState = {
  step: 1 | 2 | 3;
  values: { name: string; email: string; address: string };
  errors: Partial<Record<'name' | 'email' | 'address', string>>;
};

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: { step: 1, values: { name: '', email: '', address: '' }, errors: {} } as CheckoutState,
  reducers: {
    fieldChanged(state, action: PayloadAction<{ field: keyof CheckoutState['values']; value: string }>) {
      state.values[action.payload.field] = action.payload.value;
      delete state.errors[action.payload.field];
    },
    stepAdvanced(state) {
      state.step = Math.min(3, state.step + 1) as CheckoutState['step'];
    },
    validationFailed(state, action: PayloadAction<CheckoutState['errors']>) {
      state.errors = action.payload;
    },
    checkoutReset: () => initialState,
  },
});
```

Практика:

- **Один action на изменение поля**, а не action на каждое поле: иначе срез разрастается.
- **Валидация** — в селекторах или схеме (Zod), результат складывается в состояние только там, где нужен UI.
- **Черновик** сохраняйте в `localStorage` через listener middleware, а не в reducer'е.
- **Сброс** после успешной отправки обязателен, иначе следующий заход покажет старые данные.
- **Альтернативы**: `react-hook-form` + контекст шага, Zustand для черновика, URL для шага (`/checkout/2`). Redux здесь не единственный и часто не самый лёгкий вариант.

### Какие бывают способы обработки авторизации и аутентификации с использованием Redux?

В store обычно хранят **состояние сессии**, а не саму механику входа.

```ts
type SessionState = {
  status: 'idle' | 'loading' | 'authenticated' | 'error';
  user: User | null;
  error: string | null;
};

const sessionSlice = createSlice({
  name: 'session',
  initialState: { status: 'idle', user: null, error: null } as SessionState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.user = action.payload.user;
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload ?? 'Не удалось войти';
      })
      .addCase(logout.fulfilled, (state) => {
        state.status = 'idle';
        state.user = null;
      });
  },
});
```

Правила, которые важнее кода:

- **Токен не в Redux.** Долгоживущий токен лучше держать в `httpOnly` cookie: `localStorage` доступен XSS. В store — только профиль и признак авторизации.
- **Статус — состояние, а не набор флагов.** `status` исключает невозможные комбинации `isLoading && isAuthenticated`.
- **Обновление токена** делайте одним «single-flight» запросом: параллельные 401 не должны запускать пять refresh-ов одновременно.
- **Выход** должен очищать всё пользовательское: `dispatch(api.util.resetApiState())`, сброс кэшей, отписки.
- **Проверка прав** дублируется на сервере; клиентская — только для UX.
- **Восстановление сессии** при старте: пока идёт проверка, показывайте загрузку, а не логин-страницу.

После логина сохраняйте `from`-маршрут и возвращайте пользователя туда, откуда он пришёл; после выхода — на главную или логин с `replace`.
