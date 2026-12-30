## Объединения и пересечения

### Что такое union-типы в TypeScript и зачем они нужны?

Union-тип записывается через `|` и означает «значение принадлежит хотя бы к одному из перечисленных типов». Это основной способ описать данные, которые могут быть в нескольких состояниях, не теряя проверку типов.

```ts
let id: string | number;
id = 'a1';
id = 42;
// id = true; // ошибка

type Status = 'idle' | 'loading' | 'success' | 'error';
```

С union нельзя просто вызвать метод, который есть только у одной ветки: сначала тип нужно сузить.

```ts
function format(id: string | number): string {
  return typeof id === 'string' ? id.toUpperCase() : id.toFixed(0);
}
```

Главный практический сценарий — **discriminated union**: общее поле-дискриминант делает набор вариантов безопасным и проверяемым на полноту.

```ts
type RequestState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: string[] }
  | { status: 'error'; message: string };

function render(state: RequestState): string {
  switch (state.status) {
    case 'idle':
      return 'Ожидание';
    case 'loading':
      return 'Загрузка';
    case 'success':
      return state.data.join(', ');
    case 'error':
      return state.message;
  }
}
```

Union выгоднее `any`: каждая ветка проверяется, а забытый вариант ловится компилятором. Если добавить в `RequestState` новый статус, функция перестанет компилироваться, пока его не обработают.

### Что такое пересечение типов (intersection types) в TypeScript, и как оно используется?

Пересечение записывается через `&` и означает «значение удовлетворяет всем перечисленным типам одновременно». В отличие от union, это не «или», а «и».

```ts
interface Person {
  name: string;
}

interface Employee {
  employeeId: number;
}

type Worker = Person & Employee;

const worker: Worker = {
  name: 'John',
  employeeId: 123,
};
```

Пересечения применяют для композиции независимых контрактов: базовые поля плюс роль, сущность плюс метаданные, компонент плюс дополнительные возможности. Тот же результат часто даёт `interface Worker extends Person, Employee`, и для объектов это читается лучше; `&` незаменим, когда нужно соединить типы, которые нельзя расширить, — например, union с объектом.

```ts
type WithMeta<T> = T & { createdAt: Date };
type Admin = Person & { role: 'admin' };
```

Важная ловушка: если у двух типов одно свойство с несовместимыми типами, пересечение даёт `never`, и такой объект нельзя создать.

```ts
type A = { id: string };
type B = { id: number };

type Broken = A & B; // id: string & number, то есть never
```

Компилятор не сообщит об ошибке в объявлении `Broken`, ошибка появится позже — при попытке присвоить значение. Поэтому пересечения стоит держать простыми, а конфликтующие контракты перепроектировать.

## interface против type

### В чем разница между интерфейсом (interface) и типом (type) в TypeScript?

Оба описывают форму значения, оба поддерживают generics и оба могут быть реализованы классом. Различия — в возможностях и в том, как их расширяют.

| Возможность | `interface` | `type` |
| --- | --- | --- |
| Объектная форма | да | да |
| Union, tuple, примитивы | нет | да |
| Mapped, conditional, template literal | нет | да |
| Расширение | `extends` | пересечение `&` |
| Declaration merging | да | нет |
| `implements` у класса | да | да (для объектного типа) |

```ts
interface Animal {
  species: string;
}

interface Dog extends Animal {
  breed: string;
}

type Pet = { name: string } | { id: number };
type Point = readonly [x: number, y: number];
```

`interface` удобен для публичных объектов и контрактов, которые предполагается расширять: он лучше читается в сообщениях об ошибках и допускает слияние объявлений — например, при расширении типов сторонней библиотеки.

```ts
interface Window {
  analytics?: { track(event: string): void };
}
```

`type` нужен там, где интерфейс бессилен: объединения, кортежи, условные и mapped-типы, алиасы примитивов. Для простой формы поля разница вкусовая; правило «interface для объектов, type для всего остального» — разумное соглашение, а не требование языка. Раньше встречался совет выбирать по производительности компилятора, но на актуальных версиях TypeScript это не аргумент.

## Сужение типов

### Как работает type guards в TypeScript?

Type guard — это проверка, после которой TypeScript сужает тип переменной в своей ветке кода. Сужение работает на уровне анализа потока управления: компилятор знает, какие проверки уже выполнены.

Встроенные guard'ы:

- `typeof` — для примитивов;
- `instanceof` — для классов;
- `in` — для наличия свойства;
- сравнение с литералом или `null`/`undefined`;
- `Array.isArray`;
- проверка поля-дискриминанта.

```ts
function printValue(value: string | number): void {
  if (typeof value === 'string') {
    console.log(value.toUpperCase());
  } else {
    console.log(value.toFixed(2));
  }
}
```

Для собственных проверок используется предикат с `value is T`. Это основной способ «объяснить» компилятору произвольную логику.

```ts
interface User {
  id: string;
  name: string;
}

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value
  );
}
```

Если проверка должна не возвращать boolean, а выбрасывать ошибку, применяется assertion-функция.

```ts
function assertIsString(value: unknown): asserts value is string {
  if (typeof value !== 'string') {
    throw new TypeError('Ожидалась строка');
  }
}
```

Предикат — это обещание, которое компилятор не проверяет. Если тело функции ошибочно, TypeScript не заметит: `isUser` может вернуть `true` для объекта без `name`. Поэтому предикаты держат короткими и покрывают тестами, а для внешних данных предпочитают полноценную валидацию схемой (Zod), которая одновременно проверяет структуру и возвращает типизированный результат.

Начиная с TypeScript 5.5 компилятор умеет выводить предикаты сам для простых функций, возвращающих boolean, но на публичных границах явная аннотация всё равно полезнее.

`Array.isArray` сужает `unknown` до `any[]`, поэтому для массива объектов безопаснее собственный предикат с проверкой элементов.

### Чем отличается тип unknown от типа any в TypeScript?

`any` отключает проверку типов для значения и «заражает» всё, с чем соприкасается: свойство, результат вызова и присваивание тоже становятся `any`. Ошибка не будет найдена ни компилятором, ни редактором, а проявится в runtime.

`unknown` — безопасный верхний тип. Значение известно, но работать с ним нельзя, пока тип не сужен проверкой.

```ts
let data: unknown = 'Hello';

// data.toUpperCase(); // ошибка: Object is of type 'unknown'

if (typeof data === 'string') {
  console.log(data.toUpperCase()); // безопасно
}
```

Практические различия:

| Свойство | `any` | `unknown` |
| --- | --- | --- |
| Присваивается куда угодно | да | только после сужения |
| Можно вызвать/прочитать | да | нет |
| Теряется при выводе типа | да | нет |
| Подходит для внешних данных | нет | да |

`unknown` — правильный тип для всего, что приходит извне: ответ API, `JSON.parse`, сообщение из `postMessage`, значение из `localStorage`, переменная в `catch` (при включённом `useUnknownInCatchVariables`). Дальше значение сужают guard'ом или валидируют схемой.

```ts
function parseConfig(raw: string): { theme: 'light' | 'dark' } {
  const value: unknown = JSON.parse(raw);
  if (
    typeof value === 'object' &&
    value !== null &&
    'theme' in value &&
    (value.theme === 'light' || value.theme === 'dark')
  ) {
    return { theme: value.theme };
  }
  throw new Error('Некорректный конфиг');
}
```

`any` допустим как временный escape hatch при миграции или в типах-адаптерах к нему, но в прикладном коде почти всегда есть более точная замена. Отдельно стоит помнить про `never` — нижний тип, который означает «значения не существует»; он полезен для проверки исчерпывающих `switch`.

## Утверждения и неизменяемость

### Что такое утверждение типа (type assertion) в TypeScript, и как оно используется?

Утверждение типа сообщает компилятору «считай это значение таким-то типом», не выполняя никакой проверки в runtime. Записывается через `as` (или `<T>` в `.ts`, но не в `.tsx`, где угловые скобки конфликтуют с JSX).

```ts
const value: unknown = 'Hello';
const length = (value as string).length;
```

Утверждение не преобразует значение: если под `as string` окажется число, ошибка вылезет позже, при вызове `.length`. Поэтому `as` применяют в местах, где разработчик знает больше компилятора, и стараются локализовать такие места.

Типичные оправданные случаи:

- `document.querySelector('#app') as HTMLDivElement`, когда селектор гарантированно находит нужный элемент;
- сужение после проверки, которую компилятор не понимает;
- тестовые двойники и моки;
- `as const` — но это другое: оно не расширяет литералы, а фиксирует их.

```ts
const config = {
  retries: 3,
  mode: 'strict',
} as const; // retries: 3, mode: "strict"

const el = document.querySelector<HTMLInputElement>('#name');
el?.focus();
```

Последний пример показывает более безопасную альтернативу: generic-параметр `querySelector` вместо утверждения.

Для проверки значения без изменения его типа есть `satisfies` (TypeScript 4.9): объект проверяется на соответствие, но сохраняет точный вывод.

```ts
type Route = { path: string; title: string };

const routes = {
  home: { path: '/', title: 'Главная' },
  about: { path: '/about', title: 'О нас' },
} satisfies Record<string, Route>;

routes.home.path; // известно точное значение
```

Опасные приёмы: двойное утверждение `value as unknown as T` и утверждение к типу, который не пересекается с исходным, — компилятор такие вещи либо запрещает, либо пропускает только через `unknown`. Это способ обойти систему типов, а не часть нормального проектирования. Если данные пришли извне, их валидируют схемой, а не утверждают.

### Что такое readonly свойства в TypeScript?

`readonly` запрещает присваивание свойства после инициализации. Это проверка на этапе компиляции: в runtime объект остаётся обычным и изменяемым.

```ts
interface Person {
  readonly name: string;
  age: number;
}

const person: Person = { name: 'John', age: 30 };
person.age = 31; // можно
// person.name = 'Jack'; // ошибка
```

Модификатор работает на нескольких уровнях:

```ts
type Config = {
  readonly apiUrl: string;
  readonly headers: Readonly<Record<string, string>>;
};

function sum(values: readonly number[]): number {
  return values.reduce((acc, value) => acc + value, 0);
}

const ids = [1, 2, 3] as const;
```

- `readonly` у свойства — запрет записи в это свойство.
- `readonly T[]` или `ReadonlyArray<T>` — запрет `push`, `sort`, `splice` и записи по индексу.
- `Readonly<T>` — все свойства верхнего уровня только для чтения.
- `as const` — максимально узкий тип: литералы не расширяются, массивы становятся readonly-кортежами.

Ключевое ограничение — **поверхностность**. `readonly` не делает вложенные объекты неизменяемыми и не защищает от мутации через другую ссылку.

```ts
interface State {
  readonly user: { name: string };
}

const state: State = { user: { name: 'John' } };
state.user.name = 'Jack'; // ошибки нет: readonly только у ссылки user
```

Для настоящей неизменяемости в runtime нужен `Object.freeze` (тоже поверхностный) или иммутабельные обновления: создавать новые объекты вместо изменения старых. В React-коде `readonly` в props и состоянии — хорошая привычка: она документирует контракт и ловит случайную мутацию ещё до ревью. Заодно `readonly`-массив нельзя передать туда, где ожидается изменяемый, поэтому функции, которые только читают коллекцию, стоит типизировать через `readonly T[]`.

## Перечисления

### Что такое enum в TypeScript и как его использовать?

`enum` — способ объявить именованный набор констант. В отличие от type alias, enum существует и в runtime: компилятор создаёт объект.

```ts
enum Direction {
  Up = 1,
  Down,
  Left,
  Right,
}

const dir: Direction = Direction.Up; // 1
```

Числовые enum поддерживают автоинкремент и обратное отображение (`Direction[1] === 'Up'`), строковые — только явные значения и читаемее в логах.

```ts
enum OrderStatus {
  Draft = 'draft',
  Paid = 'paid',
  Shipped = 'shipped',
}
```

С TypeScript 5.0 все enum считаются union enum: литерал вне набора даёт ошибку. Но runtime-значение из JSON или API всё равно не проверяется, поэтому на границе приложения нужна валидация.

```ts
function isOrderStatus(value: unknown): value is OrderStatus {
  return Object.values(OrderStatus).includes(value as OrderStatus);
}
```

`const enum` подставляет значения на этапе компиляции и не создаёт объект, но плохо сочетается с `isolatedModules` и внешними инструментами. Флаг `erasableSyntaxOnly` (TypeScript 5.8) вообще запрещает enum, namespace и parameter properties — их нельзя стереть без генерации кода, что мешает сборщикам вроде Vite работать с файлами по отдельности.

В современном коде enum часто заменяют объектом `as const` или union-типом строковых литералов: они дают тот же уровень проверки, лучше сжимаются tree-shaking'ом и не добавляют runtime-кода.

```ts
const OrderStatus = {
  Draft: 'draft',
  Paid: 'paid',
  Shipped: 'shipped',
} as const;

type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

const status: OrderStatus = OrderStatus.Paid;
```

Enum уместен, когда нужна именно именованная группа констант с общим типом и не мешает конфигурация сборки. Для набора строковых значений в прикладном коде union или `as const` обычно проще.
