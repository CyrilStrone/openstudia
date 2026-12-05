## Массив: создание, проверка и перебор

### Что такое массив и какой у него тип данных?

Массив — упорядоченная коллекция значений с целочисленными индексами и свойством `length`. С точки зрения языка это объект особого вида: `typeof []` возвращает `"object"`, а не `"array"`.

```js
const list = [1, 'two', { three: 3 }, [4]];

typeof list;        // "object"
Array.isArray(list); // true
list.length;        // 4
list[0];            // 1
```

Индексы — строковые ключи `"0"`, `"1"`, …, но движок хранит их эффективно. `length` обновляется автоматически при добавлении элементов и может быть записана вручную: уменьшение обрезает массив.

```js
const arr = [1, 2, 3];
arr.length = 1;
arr; // [1]
```

Массивы мутабельны и могут содержать значения любых типов, включая «дыры» (sparse array). Отдельного типа для них нет, поэтому проверять нужно через `Array.isArray`, а не `typeof`. Типизированные массивы (`Uint8Array` и др.) — другая структура, хотя тоже работают с индексами.

### Какими способами можно создать массив?

- Литерал `[1, 2, 3]` — основной и самый читаемый способ.
- `Array.of(1, 2, 3)` — создаёт массив из аргументов, без ловушки с одним числом.
- `Array.from(iterable, mapFn)` — из итерируемого или array-like, с преобразованием.
- `new Array(3)` — массив длины 3 с дырами; `new Array(1, 2)` — `[1, 2]`.
- Spread `[...set]`, `[...'abc']` — из итерируемого.
- `Array(3).fill(0)` — заполнение после создания.
- `Array.from({ length: 3 }, (_, i) => i)` — последовательность.

```js
Array.of(3);              // [3]
new Array(3);             // [ <3 empty items> ]
Array.from('abc');        // ["a", "b", "c"]
Array.from({ length: 3 }, (_, i) => i * 2); // [0, 2, 4]
```

`new Array(3)` опасен тем, что один числовой аргумент задаёт длину, а не элемент. Именно поэтому появился `Array.of`. Литерал предпочтителен, если элементы известны заранее; `Array.from` — если нужно преобразовать итерируемое или сгенерировать последовательность.

### Как проверить, что значение является массивом?

Основной способ — `Array.isArray(value)`. Он проверяет внутренний признак массива и работает между realm (iframe, worker), где `instanceof` ломается.

```js
Array.isArray([]);          // true
Array.isArray({ length: 0 }); // false
Array.isArray('abc');       // false
Array.isArray(new Uint8Array(3)); // false
```

`value instanceof Array` работает только в пределах одного realm: массив из iframe имеет другой конструктор `Array` и проверку не пройдёт.

```js
// В родительском окне
iframe.contentWindow.Array === Array; // false
```

`Object.prototype.toString.call(value) === '[object Array]'` исторически использовали до `Array.isArray`, но он менее прямолинейен и может быть подменён через `Symbol.toStringTag`. Проверка `value.constructor === Array` ненадёжна: конструктор можно переопределить, а у массива без прототипа его нет.

`Array.isArray` возвращает `true` и для `Proxy` над массивом, потому что проверка идёт по цели прокси. Для типизированных массивов он даёт `false` — это отдельные структуры.

### Какими способами можно перебрать массив?

- `for` — полный контроль индекса и `break`/`continue`.
- `for...of` — значения, работает с `break`, `continue` и `await`.
- `forEach` — побочные эффекты, но нельзя прервать.
- `map`, `filter`, `reduce` — преобразование и агрегация.
- `for...in` — ключи, включая унаследованные; для массивов не используют.
- `entries()`, `keys()`, `values()` — итераторы индексов и значений.

```js
const items = ['a', 'b', 'c'];

for (const item of items) {
  if (item === 'b') break;
  console.log(item);
}

items.forEach((item, index) => console.log(index, item));

const upper = items.map((item) => item.toUpperCase());
```

Разница в обработке дыр: `forEach` и `map` пропускают пустые элементы, а `for...of` выдаёт `undefined`. `for...in` перебирает индексы как строки и может зацепить свойства прототипа, поэтому для массивов он неуместен.

```js
const sparse = [1, , 3];
sparse.forEach((v) => console.log(v)); // 1, 3
[...sparse]; // [1, undefined, 3]
```

Для асинхронной обработки последовательно используют `for await...of` или `for...of` с `await`; `forEach` с `async` не дожидается промисов.

## Изменение массива и бинарные данные

### Что такое мутирующие и не мутирующие методы?

Мутирующие меняют исходный массив и обычно возвращают его же или удалённые элементы. Не мутирующие возвращают новый массив, не трогая исходный.

```js
const arr = [3, 1, 2];

arr.sort();            // мутация: [1, 2, 3]
arr.push(4);           // мутация: [1, 2, 3, 4]
arr.splice(1, 1);      // мутация: [1, 3, 4]

const doubled = arr.map((n) => n * 2); // новый массив
const copy = arr.slice();              // новый массив
```

Мутирующие: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`. Не мутирующие: `map`, `filter`, `slice`, `concat`, `flat`, `flatMap`, `join`, `toSorted`, `toReversed`, `toSpliced`, `with`.

```js
const original = [3, 1, 2];
const sorted = original.toSorted(); // [1, 2, 3]
original;                           // [3, 1, 2]
```

`sort` по умолчанию сравнивает элементы как строки, поэтому `[10, 9].sort()` даёт `[10, 9]`; для чисел нужен компаратор `(a, b) => a - b`. `sort` стабилен в современных движках. В React и Redux мутирующие методы применяют к копии, чтобы не менять состояние на месте.

### Перечислите основные методы массивов

- Добавление и удаление: `push`, `pop`, `shift`, `unshift`, `splice`, `toSpliced`, `with`.
- Преобразование: `map`, `filter`, `flat`, `flatMap`, `slice`, `concat`, `join`, `toReversed`, `toSorted`.
- Поиск: `find`, `findLast`, `findIndex`, `findLastIndex`, `includes`, `indexOf`, `lastIndexOf`, `some`, `every`.
- Агрегация: `reduce`, `reduceRight`.
- Перебор: `forEach`, `entries`, `keys`, `values`.
- Прочее: `at`, `fill`, `copyWithin`, `reverse`, `sort`.

```js
const users = [
  { name: 'Ann', active: true },
  { name: 'Bob', active: false },
];

const names = users
  .filter((user) => user.active)
  .map((user) => user.name)
  .join(', '); // "Ann"

const total = [1, 2, 3].reduce((sum, n) => sum + n, 0); // 6
```

`includes` использует SameValueZero и находит `NaN`, а `indexOf` — нет. `at(-1)` возвращает последний элемент без вычисления `length - 1`. `flat(depth)` разворачивает вложенность, `flatMap` совмещает `map` и `flat(1)`. Выбор метода зависит от задачи: преобразование — `map`, отбор — `filter`, свёртка — `reduce`, проверка — `some`/`every`.

### Как удалить элемент из массива?

Способ зависит от того, нужно ли менять исходный массив и по какому признаку удалять.

```js
const arr = ['a', 'b', 'c', 'd'];

arr.pop();        // удаляет последний, возвращает "d"
arr.shift();      // удаляет первый, возвращает "a"
arr.splice(1, 1); // удаляет 1 элемент с индекса 1
```

`splice(start, deleteCount, ...items)` может удалять, вставлять и заменять; он мутирует массив и возвращает массив удалённых элементов. Для не мутирующего удаления:

```js
const list = [1, 2, 3, 4];

const withoutTwo = list.filter((n) => n !== 2);
const withoutIndex = list.toSpliced(1, 1);
const replaced = list.with(1, 99); // [1, 99, 3, 4]
```

Опасный вариант — `delete arr[1]`: он удаляет свойство, но оставляет дыру и не меняет `length`. `forEach` такую дыру пропустит, а `for...of` вернёт `undefined`.

```js
const broken = [1, 2, 3];
delete broken[1];
broken;        // [1, <1 empty item>, 3]
broken.length; // 3
```

Удаление по значению без мутации — `filter`; удаление по индексу с мутацией — `splice`; обрезка конца — `length = n` или `slice`. Для стека и очереди подходят `pop`/`shift`, но `shift` на больших массивах дороже из-за сдвига элементов.

### Что такое ArrayBuffer и в чём разница между Uint32Array и Float32Array?

`ArrayBuffer` — блок сырых байт фиксированной длины. Сам по себе он не даёт доступа к элементам: для чтения и записи создают представление (view), например `Uint32Array`, `Float32Array` или `DataView`.

```js
const buffer = new ArrayBuffer(8); // 8 байт

const uints = new Uint32Array(buffer);   // 2 элемента по 4 байта
const floats = new Float32Array(buffer); // те же 8 байт как 2 float

uints[0] = 1;
floats[0]; // 1.401298464324817e-45 — та же память, другая интерпретация
```

- `Uint32Array` хранит беззнаковые целые от `0` до `2^32 - 1`, каждый элемент занимает 4 байта; выход за диапазон усекается по модулю.
- `Float32Array` хранит числа с плавающей точкой одинарной точности IEEE 754, тоже по 4 байта, но с ограниченной точностью (около 7 значащих цифр).

```js
const f = new Float32Array([0.1]);
f[0]; // 0.10000000149011612 — потеря точности

const u = new Uint32Array([2 ** 32]);
u[0]; // 0 — переполнение
```

Типизированные массивы имеют фиксированную длину, не содержат дыр, не являются `Array` и не поддерживают `push`/`splice`. `DataView` нужен, когда важен порядок байт (endianness) или чтение разных типов с одного буфера. Применения: бинарные протоколы, WebGL, аудио, изображения, работа с `fetch` и `SharedArrayBuffer`.
