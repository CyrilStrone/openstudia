## Объект и его свойства

### Что такое объект и зачем он нужен?

Объект — набор пар «ключ — значение» с прототипом. Ключи — строки или символы, значения — любые. Объект используют, чтобы сгруппировать связанные данные и поведение в одну сущность.

```js
const user = {
  name: 'Ann',
  age: 30,
  greet() {
    return `Привет, ${this.name}`;
  },
};

user.name;      // "Ann"
user.greet();   // "Привет, Ann"
```

Объект — ссылочный тип: переменная хранит ссылку, а не сами данные. Он mutable по умолчанию, если не заморожен. Порядок строковых ключей при переборе: сначала целочисленные по возрастанию, затем остальные в порядке добавления; символы идут отдельно.

Объекты — основа многих структур: массивов, функций, классов, `Map` (сам `Map` — объект, но данные хранит внутри). Для словаря с произвольными ключами лучше `Map`, для записи с фиксированными полями — обычный объект.

### Для чего и как работает this в методах объекта?

В методе `this` — объект, через который метод вызван, а не обязательно тот, в котором он объявлен.

```js
const user = {
  name: 'Ann',
  greet() {
    return `Привет, ${this.name}`;
  },
};

user.greet(); // "Привет, Ann"

const fn = user.greet;
// fn(); // TypeError: this === undefined в модуле
```

`this` определяется в момент вызова: `user.greet()` даёт `user`, `obj.method.call(other)` — `other`, а отвязанный вызов в строгом режиме даёт `undefined`. В нестрогом скрипте был бы `globalThis`.

Стрелочная функция в объекте не получает объект как `this`: она берёт `this` из окружающей области. Поэтому методы объявляют обычной функцией или сокращённой записью. Если метод передают колбэком, контекст сохраняют через `bind` или стрелку-обёртку:

```js
button.addEventListener('click', user.greet.bind(user));
```

### Перечислите основные методы объектов

Статические методы `Object`:

- `keys`, `values`, `entries` — собственные перечисляемые свойства;
- `fromEntries` — обратное к `entries`, удобно для `Map`;
- `assign` — поверхностное копирование и слияние;
- `create` — объект с заданным прототипом;
- `getPrototypeOf`, `setPrototypeOf` — работа с прототипом;
- `defineProperty`, `defineProperties`, `getOwnPropertyDescriptor(s)` — дескрипторы;
- `getOwnPropertyNames`, `getOwnPropertySymbols` — все собственные ключи;
- `hasOwn` — собственное свойство без прототипа;
- `freeze`, `seal`, `preventExtensions` и их проверки;
- `is` — сравнение с учётом `NaN` и `-0`;
- `groupBy` — группировка по ключу (ES2024).

```js
const user = { name: 'Ann', age: 30 };

Object.keys(user);    // ["name", "age"]
Object.values(user);  // ["Ann", 30]
Object.entries(user); // [["name", "Ann"], ["age", 30]]
Object.hasOwn(user, 'name'); // true
```

У прототипа есть `hasOwnProperty`, `propertyIsEnumerable`, `isPrototypeOf`, но `hasOwnProperty` может быть перекрыт полем объекта, поэтому предпочтителен `Object.hasOwn`.

### Object.entries: для чего нужен и что возвращает?

`Object.entries(obj)` возвращает массив пар `[key, value]` для собственных перечисляемых строковых свойств. Символы и неперечисляемые свойства не попадают в результат.

```js
const person = { name: 'Ann', age: 30 };

Object.entries(person).forEach(([key, value]) => {
  console.log(`${key}: ${value}`);
});

const map = new Map(Object.entries(person));
```

Метод удобен для преобразования объекта в массив, `Map` или HTML-список. Обратная операция — `Object.fromEntries`:

```js
const upper = Object.fromEntries(
  Object.entries(person).map(([key, value]) => [key, String(value).toUpperCase()]),
);
```

Порядок пар совпадает с порядком перебора: целочисленные ключи первыми по возрастанию, затем строковые в порядке добавления. Для унаследованных свойств `entries` ничего не вернёт — нужен `for...in` с проверкой `Object.hasOwn`, но обычно лучше работать с собственными данными.

### Как проверить, существует ли свойство в объекте или его прототипе?

- `'key' in obj` — ищет и в объекте, и в цепочке прототипов.
- `Object.hasOwn(obj, 'key')` — только собственное свойство.
- `obj.hasOwnProperty('key')` — то же, но метод можно случайно перекрыть.
- `Object.keys(obj).includes('key')` — только собственные перечисляемые.
- `obj.key !== undefined` — ненадёжно: свойство может существовать со значением `undefined`.

```js
const animal = { canMove: true };
const dog = Object.create(animal);
dog.barks = true;

'barks' in dog;              // true
'canMove' in dog;            // true — унаследовано
Object.hasOwn(dog, 'barks'); // true
Object.hasOwn(dog, 'canMove'); // false
```

`in` — правильный выбор, когда нужно учитывать прототип. `Object.hasOwn` — когда важны только собственные данные. Для объектов с `Object.create(null)` метод `hasOwnProperty` отсутствует, а `Object.hasOwn` работает. Проверка `!== undefined` подходит только если `undefined` заведомо не является валидным значением.

## Геттеры, сеттеры и дескрипторы

### Что такое геттеры и сеттеры?

Геттер и сеттер — это accessor-свойства: при чтении вызывается функция `get`, при записи — `set`. Снаружи они выглядят как обычные поля.

```js
const user = {
  firstName: 'Ann',
  lastName: 'Smith',

  get fullName() {
    return `${this.firstName} ${this.lastName}`;
  },

  set fullName(value) {
    [this.firstName, this.lastName] = value.split(' ');
  },
};

user.fullName;            // "Ann Smith"
user.fullName = 'Bob Jones';
user.firstName;           // "Bob"
```

Внутри геттера и сеттера `this` — объект, через который идёт доступ. В классах аксессоры объявляют так же; они лежат в прототипе и не перечисляются.

```js
class Temperature {
  #celsius = 0;

  get fahrenheit() {
    return this.#celsius * 9 / 5 + 32;
  }

  set fahrenheit(value) {
    this.#celsius = (value - 32) * 5 / 9;
  }
}
```

Аксессоры нужны для вычисляемых значений, валидации, ленивой инициализации и совместимости API. Опасность — скрытые побочные эффекты и дорогие вычисления на каждом чтении; тяжёлую работу лучше делать явным методом.

### Что такое флаги свойств и как их изменить?

У свойства есть три флага:

- `writable` — можно ли менять значение;
- `enumerable` — участвует ли свойство в `for...in`, `Object.keys`, spread и `JSON.stringify`;
- `configurable` — можно ли удалить свойство и менять его флаги.

Флаги задают через `Object.defineProperty`. Если флаг не указан, он равен `false`.

```js
const user = { name: 'Ann' };

Object.defineProperty(user, 'id', {
  value: 42,
  writable: false,
  enumerable: false,
  configurable: false,
});

user.id = 100;          // не изменится
Object.keys(user);      // ["name"] — id скрыт
delete user.id;         // false
```

`configurable: false` — почти необратимо: удалить свойство или поменять флаги больше нельзя. Исключение — `writable: true` можно один раз сменить на `false`. `writable: false` само по себе не делает свойство константным навсегда: пока `configurable: true`, его можно переопределить через `defineProperty`.

Флаги читают через `Object.getOwnPropertyDescriptor`. Они объясняют, почему встроенные методы классов не видны в `Object.keys` и почему некоторые свойства нельзя перезаписать.

### Что такое дескрипторы свойств и как их использовать на практике?

Дескриптор — объект, описывающий свойство. Два вида:

- data descriptor: `value`, `writable`, `enumerable`, `configurable`;
- accessor descriptor: `get`, `set`, `enumerable`, `configurable`.

Смешивать `value` с `get`/`set` нельзя — будет `TypeError`.

```js
const obj = {};

Object.defineProperty(obj, 'readonly', {
  value: 'fixed',
  writable: false,
  enumerable: true,
  configurable: false,
});

Object.defineProperty(obj, 'double', {
  get() {
    return this.readonly.length * 2;
  },
  enumerable: true,
});
```

Все дескрипторы сразу можно получить через `Object.getOwnPropertyDescriptors(obj)` — это удобно для точного клонирования вместе с аксессорами и флагами, чего не делает spread.

```js
const clone = Object.create(
  Object.getPrototypeOf(obj),
  Object.getOwnPropertyDescriptors(obj),
);
```

На практике дескрипторы нужны для неперечисляемых служебных полей, read-only API, ленивых геттеров и библиотек. В обычном коде достаточно литералов и классов; злоупотребление `defineProperty` делает объект неожиданным для читателя и для инструментов.

## Копирование, сравнение и иммутабельность

### Перечислите все способы копирования объектов

- Spread `{ ...obj }` — поверхностная копия собственных перечисляемых свойств, включая символы.
- `Object.assign({}, obj)` — то же, но цель мутируется и срабатывают сеттеры.
- `structuredClone(obj)` — глубокая копия для поддерживаемых типов.
- `JSON.parse(JSON.stringify(obj))` — глубокий обход только JSON-совместимых данных.
- Рекурсивная функция с `WeakMap` — свой глубокий клон с контролем циклов и прототипов.
- `Object.create(Object.getPrototypeOf(obj), Object.getOwnPropertyDescriptors(obj))` — копия с прототипом и дескрипторами.
- Библиотеки (`lodash.cloneDeep`, `structuredClone`-полифилы).

```js
const source = { user: { name: 'Ann' }, tags: ['a'] };

const shallow = { ...source };
shallow.user.name = 'Bob';
source.user.name; // "Bob" — вложенный объект общий

const deep = structuredClone(source);
deep.user.name = 'Carol';
source.user.name; // "Bob" — независимая копия
```

`structuredClone` поддерживает `Date`, `Map`, `Set`, `ArrayBuffer`, циклические ссылки, но не копирует функции, DOM-узлы и не сохраняет прототипы классов (получится обычный объект). JSON-трюк теряет `undefined`, функции, `symbol`, превращает `Date` в строку, `Map`/`Set` — в `{}`, а `NaN` — в `null`. Выбор способа зависит от данных, а не от привычки.

### Как сравниваются объекты?

Объекты сравниваются по ссылке. `===` истинно только для одной и той же ссылки, даже если содержимое идентично.

```js
const a = { x: 1 };
const b = { x: 1 };

a === b;              // false
a === a;              // true
Object.is(a, b);      // false

const c = a;
c === a;              // true
```

`Object.is` отличается от `===` только для `NaN` и `-0`, объектов это не касается. Поэтому «глубокое равенство» приходится реализовывать отдельно: рекурсивно сравнивать ключи и значения или использовать библиотеку.

```js
function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;

  const keysA = Reflect.ownKeys(a);
  const keysB = Reflect.ownKeys(b);
  if (keysA.length !== keysB.length) return false;

  return keysA.every((key) => deepEqual(a[key], b[key]));
}
```

`JSON.stringify` для сравнения ненадёжен: порядок ключей влияет на строку, `undefined` и функции исчезают, циклы ломают вызов. Приведённая функция упрощена: `Date`, `Map`, `Set` и типизированные массивы требуют отдельных правил. В React сравнение по ссылке — это механизм обнаружения изменений, поэтому состояние обновляют новыми объектами, а не мутацией.

### В чём особенность хранения объектов?

Переменная хранит ссылку на объект в heap, а не сам объект. Присваивание и передача в функцию копируют ссылку, поэтому обе переменные указывают на одни данные.

```js
const original = { count: 0 };
const alias = original;

alias.count = 1;
original.count; // 1 — это один и тот же объект

function increment(obj) {
  obj.count++;
}
increment(original);
original.count; // 2
```

Примитивы хранятся по значению: `let a = 1; let b = a;` создаёт независимую копию. Для объектов «копия» появляется только при явном клонировании.

```js
const copy = { ...original };
copy.count = 10;
original.count; // 2
```

`const` защищает только привязку: `const obj = {}` нельзя переприсвоить, но поля менять можно. Чтобы получить независимую версию, нужен shallow или deep copy. Понимание ссылок критично для React, Redux и любого кеша: мутация общего объекта меняет данные у всех владельцев.

### Что такое иммутабельность и мутабельность?

Иммутабельность — свойство значения не меняться после создания. Мутабельность — возможность менять состояние на месте.

Примитивы в JavaScript иммутабельны: строку нельзя изменить по индексу, методы возвращают новую строку. Объекты и массивы мутабельны по умолчанию.

```js
let str = 'Hello';
str[0] = 'h';       // не сработает
console.log(str);   // "Hello"

const arr = [1, 2, 3];
arr[0] = 10;        // мутация
console.log(arr);   // [10, 2, 3]
```

Иммутабельный подход — создавать новую версию:

```js
const next = { ...state, user: { ...state.user, name: 'Bob' } };
const sorted = [...items].sort(byPrice);
```

Плюсы: предсказуемость, безопасное сравнение по ссылке, возможность отката и параллельных вычислений. Минусы: аллокации и необходимость structural sharing, иначе копирование больших деревьев дорого. `Object.freeze` даёт поверхностную неизменяемость; глубокая требует рекурсии или библиотеки. В React иммутабельность — условие корректного обновления состояния.

## Spread, rest и деструктуризация

### Какие преимущества даёт spread по сравнению с concat и Object.assign?

Spread `...` короче и лучше читается, но главное — он работает через итератор для массивов и копирует собственные перечисляемые свойства для объектов.

```js
const a = [1, 2];
const b = [3, 4];

const spread = [...a, ...b];   // [1, 2, 3, 4]
const concat = a.concat(b);    // [1, 2, 3, 4]

const base = { x: 1 };
const merged = { ...base, y: 2 };        // { x: 1, y: 2 }
const assigned = Object.assign({}, base, { y: 2 });
```

Отличия:

- spread массива разворачивает любой итерируемый объект (`Set`, строку, генератор), `concat` ожидает массивы и не раскрывает вложенные.
- `concat` сохраняет «дыры» массива, spread превращает их в `undefined`.
- `Object.assign` мутирует первый аргумент и вызывает сеттеры цели; spread создаёт новый объект и просто задаёт свойства.
- оба варианта поверхностны и не копируют прототип.

```js
const set = new Set([1, 2]);
[...set]; // [1, 2]

const withProto = Object.create({ inherited: true });
({ ...withProto }); // {} — прототип не копируется
```

Spread удобен для иммутабельных обновлений и слияний, но для глубоких структур нужен `structuredClone` или ручное копирование по пути. Для больших массивов spread создаёт промежуточные значения и может быть дороже `concat`; в горячем коде это стоит измерять.

### Что такое rest-оператор?

Rest (`...`) собирает оставшиеся значения в массив или объект. В параметрах он должен быть последним и может быть только один.

```js
function sum(...numbers) {
  return numbers.reduce((acc, n) => acc + n, 0);
}

sum(1, 2, 3, 4); // 10

function printInfo(name, ...info) {
  console.log(name, info.join(', '));
}

printInfo('Alice', 25, 'Engineer'); // Alice 25, Engineer
```

В деструктуризации rest собирает остаток:

```js
const person = { name: 'Alice', age: 25, city: 'New York' };
const { name, ...otherInfo } = person;
otherInfo; // { age: 25, city: 'New York' }

const [first, ...tail] = [1, 2, 3];
tail; // [2, 3]
```

Rest всегда создаёт настоящий массив, в отличие от `arguments`, который не массив и отсутствует в стрелках. В объектах rest копирует собственные перечисляемые свойства, включая символы, и не включает ключи, перечисленные до него.

Не путайте rest и spread: синтаксис один, но rest — в левой части (сбор), spread — в правой (разворот). `...` в объектном литерале — это spread, а не rest.

### Что такое деструктуризация?

Деструктуризация извлекает значения из массива или объекта в переменные по позиции или ключу.

```js
const colors = ['red', 'green', 'blue'];
const [first, second] = colors;

const person = { name: 'Alice', age: 25 };
const { name, age } = person;
const { name: userName, ...rest } = person;

function greet({ name, age = 18 }) {
  return `${name}, ${age}`;
}
```

В массивах работает итератор, поэтому деструктурировать можно строку, `Set`, `Map.entries()`. В объектах — по имени ключа, с переименованием через `:`. Значение по умолчанию срабатывает только на `undefined`, но не на `null` и не на `0`:

```js
const { count = 10 } = { count: 0 }; // 0
const { missing = 10 } = {};         // 10
```

Можно менять местами переменные, пропускать элементы (`const [, second] = list`), использовать вложенность и rest. Обращение к `null`/`undefined` бросает `TypeError`, поэтому для необязательных данных нужен fallback: `const { name } = user ?? {}`.

Деструктуризация — не копия: объекты внутри остаются теми же ссылками. Это синтаксический сахар для чтения полей, который делает код короче, но глубокая вложенность ухудшает читаемость.

## Прототипы

### Для чего нужен прототип?

Прототип — объект, от которого другой объект наследует свойства. У каждого объекта есть внутренний слот `[[Prototype]]`; при чтении отсутствующего свойства движок идёт по цепочке прототипов, пока не найдёт его или не дойдёт до `null`.

```js
const animal = {
  eats: true,
  speak() {
    return `${this.name} издаёт звук`;
  },
};

const dog = Object.create(animal);
dog.name = 'Rex';

dog.eats;    // true — из прототипа
dog.speak(); // "Rex издаёт звук"
```

Прототип позволяет хранить общие методы в одном месте, а не копировать их в каждый объект. На этом построены классы, массивы, строки и `Object.prototype`.

```js
Object.getPrototypeOf(dog) === animal; // true
Object.getPrototypeOf(animal) === Object.prototype; // true
Object.getPrototypeOf(Object.prototype); // null
```

Чтение идёт по цепочке, запись — нет: `dog.eats = false` создаст собственное свойство `dog`, не меняя `animal`. Длинные цепочки замедляют поиск и усложняют понимание, поэтому наследование делают неглубоким, а общие функции часто заменяют композицией.

### Что такое __proto__ и prototype?

Это разные вещи, хотя обе связаны с наследованием.

- `[[Prototype]]` — внутренний слот объекта, ссылка на его прототип.
- `__proto__` — устаревший accessor в `Object.prototype`, который читает и записывает `[[Prototype]]`. Он есть не у каждого объекта: у `Object.create(null)` его нет.
- `prototype` — обычное свойство функции (и класса), которое станет прототипом объектов, созданных через `new`.

```js
function Animal(name) {
  this.name = name;
}

Animal.prototype.speak = function () {
  return `${this.name} speaks`;
};

const dog = new Animal('Rex');
dog.speak(); // "Rex speaks"

Object.getPrototypeOf(dog) === Animal.prototype; // true
```

Для чтения и записи прототипа используют `Object.getPrototypeOf` и `Object.setPrototypeOf` (или `Object.create` при создании). `__proto__` работает, но считается legacy: он медленнее, участвует в prototype pollution и отсутствует у объектов без прототипа. В литерале `{ __proto__: proto }` задаёт прототип, но это особый синтаксис, а не обычное свойство.

У стрелочных функций и методов нет `prototype`, поэтому они не могут быть конструкторами.

### Для чего нужен прототип и как присвоить прототип объекту?

Прототип задаёт общее поведение для группы объектов и позволяет переиспользовать методы. Присвоить его можно несколькими способами.

```js
const animal = {
  speak() {
    return 'Animal speaks';
  },
};

// 1. При создании — предпочтительно
const dog = Object.create(animal);

// 2. Через setPrototypeOf — меняет уже созданный объект
const cat = {};
Object.setPrototypeOf(cat, animal);

// 3. Через литерал (особый синтаксис)
const cow = { __proto__: animal };

// 4. Через класс
class Dog {
  speak() {
    return 'Dog speaks';
  }
}
```

`Object.create` — самый предсказуемый вариант: объект сразу получает нужный прототип, без промежуточного состояния. `Object.setPrototypeOf` и `__proto__` меняют форму уже существующего объекта, что может ухудшить оптимизации движка; в горячем коде их избегают.

Функция-конструктор задаёт прототип через `F.prototype`, класс — через `extends`. Не стоит путать прототип экземпляра (`Object.getPrototypeOf(obj)`) и свойство `prototype` самой функции.

### Объясните концепцию прототипного наследования

Наследование в JavaScript — делегирование: объект не копирует свойства прототипа, а ищет их по цепочке во время чтения.

```js
const animal = {
  speak() {
    return 'Animal speaks';
  },
};

const dog = Object.create(animal);
dog.bark = function () {
  return 'Dog barks';
};

dog.speak(); // "Animal speaks" — найдено в animal
dog.bark();  // "Dog barks" — собственный метод
```

Поиск идёт от самого объекта вверх: собственное свойство, затем прототип, затем его прототип и так до `null`. Первое совпадение выигрывает, поэтому собственное свойство затеняет унаследованное.

```js
dog.speak = () => 'Dog speaks';
dog.speak();                 // "Dog speaks"
animal.speak();              // "Animal speaks"
```

Классы — синтаксис над этой моделью: `class Dog extends Animal` связывает `Dog.prototype` с `Animal.prototype`, а `super` вызывает метод по цепочке. Наследование стоит применять для настоящих отношений «является», а для переиспользования кода чаще лучше композиция: объект хранит другой объект, а не наследует его.

### Как создать наследование с использованием прототипов?

Исторический способ — функция-конструктор и связывание прототипов:

```js
function Animal(name) {
  this.name = name;
}

Animal.prototype.speak = function () {
  return `${this.name} speaks`;
};

function Dog(name) {
  Animal.call(this, name);
}

Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;

Dog.prototype.bark = function () {
  return `${this.name} barks`;
};

const rex = new Dog('Rex');
rex.speak(); // "Rex speaks"
rex.bark();  // "Rex barks"
```

Важно не делать `Dog.prototype = new Animal()`: это создаст лишний экземпляр и выполнит побочные эффекты конструктора. После `Object.create` нужно восстановить `constructor`, иначе он укажет на `Animal`.

Современный вариант — классы:

```js
class Animal {
  constructor(name) { this.name = name; }
  speak() { return `${this.name} speaks`; }
}

class Dog extends Animal {
  bark() { return `${this.name} barks`; }
}
```

`extends` делает то же самое, но без ручной сборки прототипов. В обоих случаях экземпляр получает свойства из цепочки, а `this` в методах указывает на конкретный объект.

### Как работает this для прототипов объекта?

`this` в унаследованном методе указывает на объект, через который метод вызван, а не на прототип, где метод объявлен.

```js
const animal = {
  speak() {
    return `${this.name} speaks`;
  },
};

const dog = Object.create(animal);
dog.name = 'Rex';

dog.speak(); // "Rex speaks" — this === dog
```

Метод найден в `animal`, но вызван как `dog.speak()`, поэтому `this` — `dog`. Если вызвать `animal.speak()`, получится строка `"undefined speaks"`, потому что у `animal` нет `name`.

```js
const speak = dog.speak;
// speak(); // TypeError: this === undefined в модуле
```

Отсюда правило: метод ищется по цепочке, а получатель определяется точкой перед вызовом. `call`/`apply`/`bind` могут задать другой объект. Стрелочная функция в роли метода не подошла бы: она захватила бы `this` из места создания, а не получила бы `dog`. В классах `super.method()` тоже вызывает метод с текущим `this`, а не с прототипом.

## Классы и наследование

### Для чего нужен конструктор объектов и какие правила работы с ним?

Конструктор создаёт экземпляры с одинаковой структурой. В современном JS это `class`, исторически — функция с `new`.

```js
class User {
  constructor(name) {
    this.name = name;
  }
}

const user = new User('Ann');
```

`new` выполняет четыре шага: создаёт пустой объект, ставит ему прототип `User.prototype`, вызывает конструктор с этим объектом как `this`, возвращает объект (если конструктор явно не вернул другой объект).

Правила:

- вызывать класс только через `new` — иначе `TypeError`;
- инициализировать все поля в конструкторе;
- не возвращать примитив из конструктора — он будет проигнорирован;
- возврат объекта перекрывает созданный экземпляр, и это почти всегда ошибка;
- имя класса — с большой буквы, поля — в `this`;
- для простых случаев лучше фабричная функция без `new`.

```js
class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
}

const p = new Point(1, 2);
p instanceof Point; // true
```

`new.target` позволяет отличить вызов с `new` от обычного, но в классах это уже не нужно: обычный вызов запрещён.

### Что такое классы, для чего они нужны и какие ключевые слова есть?

Класс — синтаксис для создания объектов с общим поведением и наследованием. Он делает прототипную модель явной и удобной.

```js
class Animal {
  static count = 0;
  #secret = 'hidden';

  constructor(name) {
    this.name = name;
    Animal.count++;
  }

  speak() {
    return `${this.name} speaks`;
  }

  get upperName() {
    return this.name.toUpperCase();
  }

  static create(name) {
    return new Animal(name);
  }
}

class Dog extends Animal {
  constructor(name) {
    super(name);
  }

  speak() {
    return `${super.speak()} loudly`;
  }
}
```

Ключевые слова: `class`, `constructor`, `extends`, `super`, `static`, `get`, `set`, `#` для приватных полей, `static {}` для статических блоков. Поля класса можно объявлять без `constructor`.

Классы не поднимаются как функции: до объявления действует TDZ. Тело класса всегда строгое. Методы не перечисляются и лежат в прототипе. `typeof Class` равно `"function"`, но вызвать класс без `new` нельзя.

### Что происходит при создании класса и объявлении методов?

При вычислении класса создаётся функция-конструктор и объект `prototype`. Методы, геттеры и сеттеры попадают в `prototype` как неперечисляемые свойства; поля экземпляра создаются в каждом объекте при вызове конструктора.

```js
class Car {
  brand = 'unknown';       // поле экземпляра

  constructor(brand) {
    this.brand = brand;
  }

  drive() {                // метод в Car.prototype
    return `${this.brand} is driving`;
  }

  static create() {        // метод конструктора
    return new Car('Tesla');
  }
}

const car = new Car('BMW');
Object.getOwnPropertyNames(Car.prototype); // ["constructor", "drive"]
Object.hasOwn(car, 'drive');               // false
```

Общие методы хранятся один раз, поэтому экземпляры не дублируют функции. Поля класса — наоборот, собственные у каждого объекта; они инициализируются до тела конструктора (после `super` в наследнике).

Статические методы и поля принадлежат конструктору, а не экземплярам. Приватные поля и методы создаются с брендом класса и доступны только внутри тела класса.

### Как работают классы под капотом?

Классы — синтаксис над прототипами, но не просто «сахар»: у них есть отличия в семантике.

```js
class User {
  constructor(name) {
    this.name = name;
  }

  sayHi() {
    return `Привет, я ${this.name}`;
  }
}

const user = new User('Ann');
Object.getPrototypeOf(user) === User.prototype; // true
user.sayHi === User.prototype.sayHi;           // true
```

Под капотом:

- создаётся функция `User` и объект `User.prototype`;
- методы добавляются в прототип как неперечисляемые;
- `new` создаёт объект с прототипом `User.prototype` и вызывает конструктор;
- `extends` связывает и прототип класса, и сам конструктор с родителем;
- `super` ищет метод в родительском прототипе, сохраняя текущий `this`.

Отличия от функции-конструктора: класс нельзя вызвать без `new`, он не поднимается, тело строгое, методы не перечисляются, а `Class.prototype` нельзя заменить. Поэтому «классы — просто сахар» верно лишь как общая модель, а не как точное описание поведения.

### Как проверить, является ли объект экземпляром класса?

Оператор `instanceof` проверяет, есть ли `Constructor.prototype` в цепочке прототипов объекта.

```js
class Animal {}
class Dog extends Animal {}

const rex = new Dog();

rex instanceof Dog;    // true
rex instanceof Animal; // true
rex instanceof Object; // true

Animal.prototype.isPrototypeOf(rex); // true
```

`instanceof` работает и с функциями-конструкторами, и с классами. Он учитывает `Symbol.hasInstance`, поэтому библиотеки могут переопределять поведение.

Ограничения:

- примитивы всегда дают `false`;
- объекты из другого realm (iframe, worker) могут не пройти проверку, потому что у них другие конструкторы;
- для массивов надёжнее `Array.isArray`;
- объект с `Object.create(null)` не является экземпляром `Object`.

```js
Array.isArray([]);          // true — работает между realm
[] instanceof Array;        // true в текущем realm
```

Для проверки «похож на» иногда достаточно структурной проверки полей, но это уже не `instanceof`, а duck typing.

### Расскажите про множественное наследование в JavaScript

Множественного наследования классов нет: у объекта один `[[Prototype]]`, у класса один родитель в `extends`. Это осознанное ограничение, которое убирает ромбовидные иерархии.

Вместо него используют миксины и композицию.

```js
const CanRun = {
  run() {
    return `${this.name} is running`;
  },
};

const CanSwim = {
  swim() {
    return `${this.name} is swimming`;
  },
};

class Animal {}
class Dog extends Animal {}

Object.assign(Dog.prototype, CanRun, CanSwim);

const rex = new Dog();
rex.name = 'Rex';
rex.run();  // "Rex is running"
rex.swim(); // "Rex is swimming"
```

Функциональные миксины аккуратнее работают с `super`:

```js
const withLogging = (Base) => class extends Base {
  log(message) {
    console.log(message);
  }
};

class Service {}
class LoggedService extends withLogging(Service) {}
```

Минусы `Object.assign` в прототип: конфликтующие имена перезаписываются последним, геттеры превращаются в значения, а `super` не работает. Композиция — хранить зависимости полями и вызывать их методы — часто понятнее наследования и не создаёт жёсткой иерархии.

### Расскажите о принципах ООП в JavaScript

Четыре принципа:

- **Инкапсуляция** — данные и методы объединены, внутреннее состояние скрыто. В JS: `#private` поля, замыкания, `WeakMap`.
- **Наследование** — повторное использование поведения через прототипы и `extends`.
- **Полиморфизм** — один интерфейс, разные реализации: переопределение метода в наследнике, duck typing.
- **Абстракция** — работа с сущностью через её интерфейс, без деталей реализации.

```js
class Shape {
  area() {
    throw new Error('Not implemented');
  }
}

class Circle extends Shape {
  constructor(radius) { super(); this.radius = radius; }
  area() { return Math.PI * this.radius ** 2; }
}

class Square extends Shape {
  constructor(side) { super(); this.side = side; }
  area() { return this.side ** 2; }
}

const shapes = [new Circle(1), new Square(2)];
shapes.map((shape) => shape.area());
```

JavaScript — прототипно-ориентированный язык с классовым синтаксисом. В отличие от классических ООП-языков, здесь нет интерфейсов и настоящих приватных полей до ES2022, а полиморфизм часто строится на утиной типизации. На практике предпочитают композицию глубоким иерархиям.

## Инкапсуляция и защита состояния

### Как запечатать объект?

`Object.seal(obj)` запрещает добавлять и удалять свойства и делает все существующие свойства неконфигурируемыми. Значения записываемых свойств при этом менять можно.

```js
const user = { name: 'Ann', age: 30 };

Object.seal(user);
user.age = 31;        // можно
user.email = 'a@b.c'; // не добавится, в strict — TypeError
delete user.name;     // false, в strict — TypeError

Object.isSealed(user); // true
```

Это не то же самое, что «сделать объект неизменяемым»: `seal` не запрещает менять значения. Для полной поверхностной неизменяемости нужен `Object.freeze`, который дополнительно ставит `writable: false`.

```js
Object.freeze(user);
user.age = 40; // не изменится
```

Оба метода работают только на верхнем уровне: вложенный объект остаётся мутабельным. Если нужно запретить расширение, но разрешить удаление и переопределение, есть `Object.preventExtensions`.

```js
Object.preventExtensions(user);
Object.isExtensible(user); // false
```

Запечатывание полезно для конфигураций и объектов-справочников, но злоупотребление им усложняет тесты и расширение API.

### Назовите способы создания неизменного объекта

- `Object.freeze(obj)` — запрещает добавление, удаление и изменение собственных свойств.
- Глубокая заморозка — рекурсивный `freeze` всех вложенных объектов.
- `Object.seal` — запрещает добавление/удаление, но не изменение значений; это не полная неизменяемость.
- Копирование при обновлении (`{ ...obj, field }`, `toSpliced`, `with`) — исходный объект не меняется.
- `readonly` в TypeScript — проверка на этапе компиляции, во время выполнения объект мутабелен.
- `structuredClone` для независимой копии, если нужна изоляция, а не запрет.
- Libraries: Immer, Immutable.js.

```js
function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return value;

  seen.add(value);
  for (const key of Reflect.ownKeys(value)) {
    deepFreeze(value[key], seen);
  }

  return Object.freeze(value);
}
```

`Object.freeze` поверхностен: вложенный массив или объект можно изменить. Он также не делает привязку переменной константной и не мешает заменить объект целиком. `seal` не запрещает запись значений, поэтому его нельзя считать способом получить неизменяемый объект.

```js
const config = Object.freeze({ nested: { debug: true } });
config.nested.debug = false; // сработает
```

Для неизменяемости в React обычно достаточно не мутировать данные и создавать новые объекты при обновлении, а `freeze` используют точечно в разработке.

### Защищённые свойства: для чего и как сделать свойство защищённым?

В JavaScript нет модификатора `protected`. Есть несколько способов ограничить доступ, с разной степенью надёжности.

1. Соглашение об имени `_internal` — только договорённость, код снаружи может обратиться.
2. Приватное поле `#field` — настоящая языковая приватность внутри класса.
3. `Symbol` — ключ не виден в `Object.keys`, но доступен через `Reflect.ownKeys`; это не защита.
4. `WeakMap` — данные вне объекта, доступ только через методы.
5. Замыкание — переменная живёт в фабрике и не доступна снаружи.

```js
class Account {
  #balance = 0;

  deposit(amount) {
    if (amount <= 0) throw new RangeError('amount must be positive');
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}
```

`#balance` нельзя прочитать или записать снаружи, нельзя добавить динамически и нельзя унаследовать в подклассе. Это лучший выбор для инкапсуляции в современном коде.

TypeScript `protected` существует только на этапе типов: после компиляции поле доступно, и полагаться на него как на защиту во время выполнения нельзя. Для «защищённого» в смысле «доступно наследникам, но не внешнему коду» в JS прямого аналога нет; обычно используют `#private` плюс защищённые методы в базовом классе.

### Как работают приватные поля классов (#field) и какие преимущества дают?

Приватное поле объявляется с `#` в теле класса и доступно только внутри этого класса. Оно не становится свойством прототипа и не появляется в `Object.keys`, `JSON.stringify` или `for...in`.

```js
class User {
  #password;

  constructor(name, password) {
    this.name = name;
    this.#password = password;
  }

  checkPassword(input) {
    return this.#password === input;
  }

  static isValid(value) {
    return #password in value; // brand check
  }
}

const user = new User('John', 'secret');
user.#password; // SyntaxError: приватное поле недоступно снаружи
```

Преимущества: настоящая инкапсуляция, защита от случайного изменения, отсутствие конфликтов имён с подклассами, возможность использовать в `#x in obj` для проверки бренда. Приватные методы и статические приватные поля работают так же.

Ограничения: нет динамического доступа по строке, поле нельзя удалить, подкласс не видит приватные поля родителя, а отладка и тестирование требуют публичных методов. Приватность обеспечивает движок, а не соглашение; это принципиально надёжнее `_name` или `Symbol`.

## Коллекции Map, Set, WeakMap, WeakSet

### Map: в чём особенность, какие методы и как перебирать?

`Map` хранит пары «ключ — значение», где ключом может быть любое значение: объект, функция, `NaN`, примитив. Ключи сравниваются по SameValueZero, порядок вставки сохраняется.

```js
const map = new Map();
const key = { id: 1 };

map.set(key, 'value');
map.set('name', 'Ann');
map.set(NaN, 'not a number');

map.get(key);      // "value"
map.has('name');   // true
map.size;          // 3
map.delete('name');
map.clear();
```

Методы: `set`, `get`, `has`, `delete`, `clear`, свойство `size`. Перебор: `keys()`, `values()`, `entries()`, `forEach((value, key, map) => {})`, `for...of` (по умолчанию `entries`).

```js
for (const [key, value] of map) {
  console.log(key, value);
}

[...map.keys()];
[...map.values()];
```

Отличия от объекта: ключи любого типа, нет наследуемых свойств и prototype pollution, предсказуемый `size`, удобная итерация. Объект лучше для записей с фиксированными полями и JSON. Для сериализации `Map` преобразуют в массив: `JSON.stringify([...map])`.

### Set: в чём особенность, какие методы и как перебирать?

`Set` — коллекция уникальных значений. Дубликаты игнорируются, порядок вставки сохраняется, сравнение — SameValueZero (поэтому `NaN` считается равным `NaN`, а `0` и `-0` — одним значением).

```js
const set = new Set([1, 2, 2, 3]);

set.add(4);
set.has(2);    // true
set.delete(1);
set.size;      // 3

[...set];      // [2, 3, 4]
```

Методы: `add`, `has`, `delete`, `clear`, `size`. Перебор: `values()` (он же `keys()`), `entries()` (пары `[value, value]`), `forEach((value, value, set) => {})`, `for...of`.

```js
for (const value of set) console.log(value);
```

Типичные применения: удаление дубликатов (`[...new Set(list)]`), проверка принадлежности, объединение и пересечение. В ES2025 появились методы `union`, `intersection`, `difference`, `symmetricDifference`, `isSubsetOf`, `isSupersetOf`, `isDisjointFrom`.

```js
new Set([1, 2]).union(new Set([2, 3])); // Set {1, 2, 3}
```

Объекты в `Set` сравниваются по ссылке: два одинаковых по содержимому объекта будут разными элементами.

### WeakSet: в чём особенность, какие методы и как перебирать?

`WeakSet` — коллекция объектов (и незарегистрированных символов), которые удерживаются слабо: если на элемент больше нет других ссылок, сборщик мусора может удалить его вместе с записью в коллекции.

```js
const visited = new WeakSet();

function mark(obj) {
  if (visited.has(obj)) return;
  visited.add(obj);
  process(obj);
}
```

Методы: `add`, `has`, `delete`. Нет `size`, `clear` и перебора — иначе можно было бы наблюдать за сборкой мусора и удерживать элементы.

```js
const obj = {};
visited.add(obj);
visited.has(obj); // true
visited.delete(obj);
```

Применения: пометка объектов, которые уже обработаны, отслеживание DOM-узлов, предотвращение повторной инициализации, хранение флагов без изменения самого объекта.

Поскольку перебора нет, `WeakSet` не подходит для хранения списка элементов. Он полезен именно как память об объектах без утечки: когда объект исчезает, запись тоже исчезает.

### WeakMap: в чём особенность, какие методы и как перебирать?

`WeakMap` — коллекция пар, где ключи — объекты или незарегистрированные символы, а значения — любые. Ключи удерживаются слабо, поэтому запись исчезает, когда на ключ не остаётся ссылок.

```js
const privateData = new WeakMap();

class User {
  constructor(password) {
    privateData.set(this, { password });
  }

  check(input) {
    return privateData.get(this).password === input;
  }
}
```

Методы: `set`, `get`, `has`, `delete`. Нет `size`, `clear` и итерации — по той же причине, что и у `WeakSet`: перебор зависел бы от момента сборки мусора.

```js
const key = {};
const map = new WeakMap();

map.set(key, 'meta');
map.get(key); // "meta"
map.has(key); // true
map.delete(key);
```

Применения: приватные данные объекта, метаданные, кеш, привязанный к объекту, служебные флаги без изменения целевого объекта. Если нужен перебор или размер, `WeakMap` не подходит — берите `Map`, но тогда ключи будут удерживаться.

## Метапрограммирование и сериализация

### Что такое Proxy?

`Proxy` создаёт объект-обёртку, которая перехватывает операции над целевым объектом через handler с ловушками (traps).

```js
const target = { message: 'Привет' };

const proxy = new Proxy(target, {
  get(obj, property, receiver) {
    if (property in obj) return Reflect.get(obj, property, receiver);
    return 'Свойство не найдено';
  },
  set(obj, property, value) {
    if (typeof value !== 'string') throw new TypeError('only strings');
    return Reflect.set(obj, property, value);
  },
});

proxy.message;      // "Привет"
proxy.unknown;      // "Свойство не найдено"
proxy.message = 42; // TypeError
```

Основные ловушки: `get`, `set`, `has`, `deleteProperty`, `ownKeys`, `getOwnPropertyDescriptor`, `defineProperty`, `apply`, `construct`, `getPrototypeOf`, `setPrototypeOf`, `isExtensible`, `preventExtensions`.

Применения: реактивность (Vue 3), валидация, логирование, значения по умолчанию, отрицательные индексы массивов, виртуализация API. Прокси не является полной заменой объекта: у него есть инварианты (нельзя нарушать согласованность с target), он добавляет накладные расходы и может ломать `instanceof`, приватные поля и встроенные методы без правильного `this`.

```js
const reactive = (obj) => new Proxy(obj, {
  set(target, key, value) {
    target[key] = value;
    render();
    return true;
  },
});
```

Для простых задач прокси избыточен: обычный объект или `Object.defineProperty` дешевле и понятнее.

### Что такое Reflect API и как его использовать?

`Reflect` — встроенный объект с методами для базовых операций над объектами. Они соответствуют внутренним методам языка и удобны в ловушках `Proxy`.

```js
const user = { name: 'John', age: 30 };

Reflect.set(user, 'age', 31);
Reflect.get(user, 'age');       // 31

Reflect.has(user, 'name');      // true
Reflect.ownKeys(user);          // ["name", "age"]
Reflect.apply(Math.max, Math, [1, 2, 3]); // 3
```

Методы: `get`, `set`, `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`, `defineProperty`, `getOwnPropertyDescriptor`, `getPrototypeOf`, `setPrototypeOf`, `isExtensible`, `preventExtensions`.

Отличия от аналогов в `Object`: `Reflect.set` возвращает boolean, а не бросает исключение; `Reflect.construct` умеет задавать `newTarget`; `Reflect.get`/`set` принимают `receiver`, что важно для аксессоров и прокси.

```js
const proxy = new Proxy(target, {
  get(obj, key, receiver) {
    return Reflect.get(obj, key, receiver); // сохраняет this для геттеров
  },
});
```

`Reflect` не является конструктором и не имеет собственного состояния. В обычном коде он нужен редко, в основном в метапрограммировании и библиотеках.

### Что такое JSON, для чего его используют и какие методы есть?

JSON (JavaScript Object Notation) — текстовый формат обмена данными, независимый от языка. Он похож на литералы JavaScript, но строже: только двойные кавычки, нет комментариев, висячих запятых и функций.

```js
const user = { name: 'Alice', age: 25 };

const text = JSON.stringify(user);
const parsed = JSON.parse(text);

console.log(parsed.name); // "Alice"
```

Методы:

- `JSON.stringify(value, replacer, space)` — объект в строку; `replacer` может быть функцией или списком ключей, `space` добавляет отступы.
- `JSON.parse(text, reviver)` — строка в объект; `reviver` позволяет преобразовать значения.
- `toJSON()` — метод объекта, который `stringify` вызывает перед сериализацией (так `Date` превращается в ISO-строку).

Ограничения: `undefined`, функции и `symbol` в объекте пропускаются, в массиве превращаются в `null`; `BigInt` и циклические ссылки бросают `TypeError`; `Map`, `Set`, `RegExp` теряют данные; `NaN` и `Infinity` становятся `null`; прототипы не сохраняются.

```js
JSON.stringify({ a: undefined, b: () => {}, c: NaN });
// "{\"c\":null}"
```

JSON используется для API, конфигов, `localStorage`. Разбирать его безопаснее через `JSON.parse`, а не `eval`. Для больших документов на клиенте стоит учитывать стоимость парсинга и размер payload.

### Что такое записи (records) и кортежи (tuples) и чем они отличаются от обычных объектов?

Record и Tuple — предложение TC39 (stage 2), а не действующий стандарт 2026 года. Синтаксис `#{ name: 'Alice' }` и `#[1, 2, 3]` в основных движках не поддерживается, поэтому в продакшен-коде его использовать нельзя.

Идея: неизменяемые структуры, похожие на объект и массив, но сравниваемые по значению.

```js
// Гипотетический синтаксис предложения, не выполняется в браузерах
const record = #{ name: 'Alice' };
const tuple = #[1, 2, 3];

record.name;          // "Alice"
record === #{ name: 'Alice' }; // true по значению
```

Отличия от обычных объектов и массивов: глубокая неизменяемость, равенство по содержимому, возможность быть ключом `Map`, предсказуемая сериализация. Ограничения: только примитивы и другие record/tuple внутри, нет прототипов и методов.

Пока предложение не стандартизировано, аналоги собирают вручную: `Object.freeze` плюс глубокое сравнение, Immer, Immutable.js или обычные иммутабельные обновления. На интервью важно назвать статус предложения, а не выдавать его за готовую возможность языка.
