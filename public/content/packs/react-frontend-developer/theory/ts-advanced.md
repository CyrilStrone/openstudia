## Generics

### Что такое generics в TypeScript?

Generics позволяют описать функцию, тип или класс так, чтобы он работал с разными типами, сохраняя связь между входом и выходом. Без generics пришлось бы либо дублировать код, либо терять тип через `any`.

```ts
function identity<T>(value: T): T {
  return value;
}

const a = identity('Hello'); // string
const b = identity(42); // number
```

Обычно параметр типа не указывают явно: TypeScript выводит его из аргументов. Явная запись нужна, когда вывода недостаточно.

```ts
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

const value = first([1, 2, 3]); // number | undefined
```

Ограничения задаются через `extends`. Они одновременно документируют требования и дают доступ к свойствам внутри функции.

```ts
function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

const users = [{ id: '1', name: 'Ann' }];
const names = pluck(users, 'name'); // string[]
```

У параметров могут быть значения по умолчанию, а у типа — несколько параметров.

```ts
type ApiResponse<T, E = Error> =
  | { ok: true; data: T }
  | { ok: false; error: E };
```

В React generics используются для компонентов-списков, таблиц и полей ввода.

```tsx
function List<T>({ items, getKey, render }: {
  items: readonly T[];
  getKey: (item: T) => string;
  render: (item: T) => React.ReactNode;
}) {
  return (
    <ul>
      {items.map((item) => (
        <li key={getKey(item)}>{render(item)}</li>
      ))}
    </ul>
  );
}
```

В `.tsx` стрелочную generic-функцию объявляют как `<T,>`, иначе компилятор примет `<T>` за JSX-элемент. Главное правило — не превращать generic в способ «сделать универсально»: если тип не связывает параметры между собой, скорее всего, хватит обычного типа или union.

## Строгость

### Как работает strictNullChecks в TypeScript?

`strictNullChecks` включает отдельные типы для `null` и `undefined`. Без флага они неявно входят в любой тип: переменной `string` можно присвоить `null`, и компилятор промолчит.

```ts
// strictNullChecks: false
let name: string = 'John';
name = null; // ошибки нет
```

С включённым флагом `null` и `undefined` допустимы только там, где указаны явно.

```ts
// strictNullChecks: true
let name: string | null = null;
name = 'John';
// name = undefined; // ошибка

function greet(name: string | undefined): string {
  return `Hello, ${name ?? 'guest'}`;
}
```

Дальше работает сужение: `if (value !== null)`, `typeof`, `in`, проверка на `undefined`, операторы `?.` и `??`. Non-null assertion `value!` отключает проверку и оставляет риск ошибки в runtime, поэтому его применяют точечно.

Флаг входит в `strict` и определяет смысл остальных проверок: без него `strictFunctionTypes` и `noImplicitAny` всё ещё работают, но большая часть гарантий теряется. В новом проекте `strict: true` — норма; в старом включать его стоит постепенно, начиная с новых модулей.

С `strictNullChecks` связаны ещё два полезных флага:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

- `noUncheckedIndexedAccess` добавляет `undefined` к результату доступа по индексу — честно отражает поведение массивов и словарей.
- `exactOptionalPropertyTypes` различает отсутствующее свойство и свойство со значением `undefined`.

Практическое следствие для React: `useRef<HTMLInputElement>(null)` даёт `RefObject<HTMLInputElement | null>`, и обращаться к `ref.current` нужно через `?.` либо после проверки. Это не шум, а напоминание, что до монтирования элемента ещё нет.

## Mapped и utility types

### Что такое mapped types в TypeScript?

Mapped type строит новый объектный тип, проходя по ключам исходного. Это тип-уровневый аналог `map` для свойств.

```ts
type User = {
  name: string;
  age: number;
};

type OptionalUser = {
  [K in keyof User]?: User[K];
};
```

Синтаксис `[K in keyof T]` перебирает ключи, а `T[K]` даёт тип значения. Модификаторы можно добавлять и снимать: `+?`/`-?` управляют опциональностью, `+readonly`/`-readonly` — доступом на запись.

```ts
type Required<T> = { [K in keyof T]-?: T[K] };
type Mutable<T> = { [K in keyof T]-readonly: T[K] };
```

Когда mapped type строится по `keyof T` без переименования ключей, он **гомоморфный**: сохраняет модификаторы исходных свойств. Именно поэтому `Partial<User>` не делает readonly-поля изменяемыми.

С TypeScript 4.1 ключи можно переименовывать через `as`, в том числе отбрасывать их, возвращая `never`.

```ts
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

type UserGetters = Getters<User>;
// { getName: () => string; getAge: () => number }

type DataKeys<T> = {
  [K in keyof T as T[K] extends Function ? never : K]: T[K];
};
```

Mapped types лежат в основе `Partial`, `Required`, `Readonly`, `Pick`, `Record` и большинства библиотечных типов. Их стоит писать самому, когда нужно системное преобразование формы данных: например, сделать все поля валидаторами или превратить модель в набор селекторов. Ограничение — работать можно только с известными на этапе компиляции ключами; динамические строки требуют template literal types или index signature.

### Что такое utility types в TypeScript?

Utility types — встроенные generic-типы для преобразования других типов. Они не магия: большинство из них выражено через mapped и conditional types, и их полезно уметь читать.

```ts
interface User {
  id: string;
  name: string;
  email?: string;
  readonly createdAt: Date;
}

type PartialUser = Partial<User>; // все поля опциональны
type RequiredUser = Required<User>; // все поля обязательны
type ReadonlyUser = Readonly<User>; // все поля readonly
type PublicUser = Pick<User, 'id' | 'name'>;
type UserWithoutEmail = Omit<User, 'email'>;
type UsersById = Record<string, User>;
```

Для объединений и функций:

```ts
type Status = 'idle' | 'loading' | 'success' | 'error';

type ActiveStatus = Exclude<Status, 'idle'>; // 'loading' | 'success' | 'error'
type IdleStatus = Extract<Status, 'idle'>; // 'idle'
type Defined = NonNullable<string | null | undefined>; // string

function createUser(name: string): User {
  throw new Error('not implemented');
}

type CreatedUser = ReturnType<typeof createUser>; // User
type CreateArgs = Parameters<typeof createUser>; // [name: string]
type UserPromise = Awaited<Promise<User>>; // User
```

`Pick` и `Omit` удобны для DTO и пропсов компонентов: из доменной модели выбирается только нужная часть. `Record` описывает словари. `ReturnType` и `Parameters` помогают типизировать обёртки вокруг существующих функций, не дублируя сигнатуру.

```ts
type ButtonProps = Pick<User, 'name'> & { onClick: () => void };
```

Стоит помнить о цене: глубокие цепочки utility types ухудшают сообщения об ошибках, а `Omit` по union распределяется не так, как ожидается, — иногда нужен явный `DistributiveOmit`. Если преобразование используется в публичном API, полезно дать ему имя, а не писать `Omit<Pick<...>>` в сигнатуре.

## Условные типы

### Что такое условные типы в TypeScript?

Условный тип выбирает результат по проверке совместимости: `T extends U ? X : Y`. Это `if` на уровне типов, а не значений.

```ts
type IsString<T> = T extends string ? 'yes' : 'no';

type A = IsString<string>; // 'yes'
type B = IsString<number>; // 'no'
```

Проверка `extends` здесь означает «T присваивается U», а не «T наследует U» в смысле классов. Внутри истинной ветки доступен `infer`, который извлекает часть типа.

```ts
type ElementType<T> = T extends readonly (infer U)[] ? U : never;

type Item = ElementType<string[]>; // string
type NotArray = ElementType<number>; // never

type UnwrapPromise<T> = T extends Promise<infer Value> ? Value : T;
```

Условные типы — основа библиотечных типов: `ReturnType`, `Awaited`, `Exclude`, `Extract` устроены именно так. Упрощённо их можно записать через те же правила:

```ts
type Exclude<T, U> = T extends U ? never : T;
type Awaited<T> = T extends Promise<infer U> ? Awaited<U> : T;
```

Ключевая тонкость — **распределение по union**. Если проверяемый тип — «голый» параметр типа, условие применяется к каждому члену объединения отдельно, а результаты объединяются. Это поведение по умолчанию, и его часто нужно контролировать.

```ts
type ToArray<T> = T extends unknown ? T[] : never;

type Distributed = ToArray<string | number>; // string[] | number[]
type NotDistributed = [string | number] extends [unknown]
  ? (string | number)[]
  : never; // (string | number)[]
```

Обёртка в кортеж `[T]` отключает распределение. Это стандартный приём, когда нужно проверить union целиком, например «является ли весь union строковым».

Отдельный случай — `any`: он ведёт себя как «истина и ложь одновременно», и условный тип над `any` даёт объединение обеих ветвей. Поэтому `any` в дженериках ломает вывод, а `unknown` — нет.

### Что такое Distributive Conditional Types в TypeScript?

Distributive conditional type — это условный тип, который автоматически применяется к каждому члену union. Распределение происходит, только если проверяемая сторона — голый параметр типа.

```ts
type ToArray<T> = T extends any ? T[] : never;

type Result = ToArray<number | string>; // number[] | string[]
```

Без распределения получился бы `(number | string)[]` — массив, в котором могут быть оба типа. С распределением — либо массив чисел, либо массив строк, что часто точнее.

```ts
type Exclude<T, U> = T extends U ? never : T;

type WithoutId = Exclude<'id' | 'name' | 'age', 'id'>;
// 'name' | 'age'
```

Полезные следствия:

- `never` в позиции голого параметра даёт `never`, потому что распределять не по чему. Это иногда ломает ожидания в generic-обёртках.
- Union в позиции проверяемого типа распределяется; union в позиции `U` — нет.
- Обёртка в кортеж останавливает распределение: `[T] extends [U] ? ... : ...`.

```ts
type IsUnion<T, U = T> = T extends U
  ? [U] extends [T]
    ? false
    : true
  : never;
```

Распределение удобно для фильтрации и преобразования вариантов: убрать `null`, собрать ключи только объектных членов union, применить модификатор к каждому варианту отдельно. Но если нужна единая проверка всего union, распределение — источник неожиданных результатов, и его отключают кортежем.

## Рекурсивные и шаблонные типы

### Как работают рекурсивные типы в TypeScript?

Рекурсивный тип ссылается на себя и описывает структуры произвольной глубины: деревья, JSON, вложенные меню, пути в объекте.

```ts
type JSONValue =
  | string
  | number
  | boolean
  | null
  | JSONValue[]
  | { [key: string]: JSONValue };
```

Для объектов с фиксированными полями удобнее interface: он может ссылаться на себя напрямую.

```ts
interface TreeNode {
  value: string;
  children: TreeNode[];
}

interface Category {
  id: string;
  title: string;
  subcategories: Category[];
}
```

Рекурсия работает и на уровне типов, а не только данных. Например, тип, собирающий все пути к листьям:

```ts
type Paths<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? `${K}.${Paths<T[K]>}`
        : K;
    }[keyof T & string]
  : never;

type Config = {
  server: { host: string; port: number };
  debug: boolean;
};

type ConfigPath = Paths<Config>; // 'server.host' | 'server.port' | 'debug'
```

У рекурсии есть предел: компилятор ограничивает глубину инстанцирования (порядка сотни уровней, точное число — деталь реализации). Слишком глубокая или не сходящаяся рекурсия даёт ошибку `Type instantiation is excessively deep`. С TypeScript 4.5 условные типы умеют оптимизировать хвостовую рекурсию, поэтому аккумуляторные обходы вроде `Awaited` работают на больших вложенных промисах.

Практическое правило: рекурсивный тип должен уменьшать вход на каждом шаге (убирать ключ, разворачивать массив, спускаться на уровень). Если этого не происходит, компилятор упрётся в лимит, а не найдёт неподвижную точку.

### Как работают шаблонные литеральные типы (template literal types) в TypeScript?

Template literal type собирает строковый тип из частей: `${A}${B}`. В отличие от обычной строки, он сохраняет структуру и позволяет проверять формат на этапе компиляции.

```ts
type Route = `/users/${string}`;

const ok: Route = '/users/john';
// const bad: Route = '/posts/john'; // ошибка

type Size = 'sm' | 'md' | 'lg';
type ClassName = `btn-${Size}`; // 'btn-sm' | 'btn-md' | 'btn-lg'
```

Если подставить union, TypeScript размножит варианты — это декартово произведение. Поэтому шаблонные типы удобны для генерации имён событий и CSS-классов.

```ts
type EventName = 'click' | 'focus';
type Handler = `on${Capitalize<EventName>}`; // 'onClick' | 'onFocus'
```

Встроенные intrinsic-типы `Uppercase`, `Lowercase`, `Capitalize`, `Uncapitalize` принимают строковые литеральные типы; чаще всего их применяют именно внутри шаблонных.

Шаблонные типы умеют разбирать строки через `infer`:

```ts
type ExtractId<T> = T extends `${string}/users/${infer Id}` ? Id : never;

type Id = ExtractId<'/api/users/42'>; // '42'
```

Отсюда — типизированные параметры маршрутов, имена обработчиков, ключи вида `data-*` и преобразование camelCase в kebab-case через посимвольный разбор строки.

Цена — размер union и глубина рекурсии. Комбинация нескольких больших union может дать тысячи вариантов, замедлить проверку и ухудшить подсказки. Шаблонные типы стоит применять к небольшим замкнутым наборам: варианты компонента, имена событий, префиксы API. Для произвольных строковых данных они не заменяют runtime-валидацию: тип проверяет форму кода, а не значение, пришедшее по сети.

## Модули

### Как работают модули в TypeScript?

TypeScript использует модульную систему ECMAScript: файл с `import`/`export` — модуль, у него своя область видимости. Файл без импортов и экспортов — глобальный скрипт, и его объявления попадают в общую область; на практике таких файлов в приложении быть не должно.

```ts
// user.ts
export interface User {
  id: string;
  name: string;
}

export function createUser(name: string): User {
  return { id: crypto.randomUUID(), name };
}

// main.ts
import { createUser, type User } from './user';

const user: User = createUser('John');
```

Типы существуют только на этапе компиляции и стираются. Ключевое слово `type` в импорте или экспорте делает это явным и гарантирует, что импорт не попадёт в runtime.

```ts
import type { User } from './user';
export type { User };
```

При `verbatimModuleSyntax` такое разделение обязательно: сборщик не догадывается, что именно является типом. Это же требование помогает `isolatedModules`, когда каждый файл транспилируется отдельно (Vite, esbuild, SWC).

Настройки разрешения модулей зависят от среды:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true,
    "noUncheckedSideEffectImports": true
  }
}
```

- `bundler` подходит для Vite и других сборщиков: разрешает импорты без расширения и учитывает `exports` в `package.json`.
- `NodeNext` нужен для кода, который исполняет Node напрямую: здесь относительные импорты пишутся с `.js`, даже если исходник `.ts`.
- `esModuleInterop` и `allowSyntheticDefaultImports` сглаживают импорт CommonJS-пакетов; для нового ESM-кода они не нужны.

Динамический импорт возвращает промис и используется для code splitting:

```ts
const { Chart } = await import('./chart');
```

Старый синтаксис `import x = require('x')` и `export =` относится к CommonJS и в ESM-проектах не применяется. Пути-алиасы (`@/features/...`) должны поддерживаться и TypeScript (`paths`), и сборщиком, и тестовым раннером — иначе код соберётся в одном инструменте и упадёт в другом. И наконец, `export *` удобен для публичного API пакета, но затрудняет tree shaking и контроль над тем, что реально экспортируется; в прикладном коде лучше явные экспорты.
