## Модули JavaScript

Модуль — это файл со своей областью видимости, который явно экспортирует значения и импортирует чужие. Модульная система решает три задачи: изоляция имён, явные зависимости и возможность статического анализа.

### Что такое модули в JavaScript и как вы их используете?

Модуль — файл, который выполняется в собственной области видимости и обменивается значениями через `export`/`import`. В отличие от обычного скрипта, модуль не засоряет глобальный объект, работает в строгом режиме и загружается один раз, сколько бы раз его ни импортировали.

```js
// math.js
export const PI = 3.14159;

export function add(x, y) {
  return x + y;
}

export default class Calculator {
  multiply(a, b) {
    return a * b;
  }
}
```

```js
// app.js
import Calculator, { add, PI } from './math.js';

console.log(add(2, 3)); // 5
console.log(new Calculator().multiply(2, 3)); // 6
```

Свойства ES-модулей:

- **Статическая структура.** Импорты и экспорты объявлены на верхнем уровне, поэтому бандлер может построить граф зависимостей до выполнения и выбросить неиспользуемое.
- **Живые привязки.** Импортированное имя отражает текущее значение экспорта, а не копию на момент импорта.
- **Строгий режим по умолчанию** и собственная область видимости верхнего уровня.
- **Один экземпляр.** Модуль выполняется один раз, повторный импорт отдаёт тот же результат.
- **`type="module"` в браузере** загружается как `defer`: после разбора HTML, в порядке зависимостей.
- **Top-level await** позволяет ждать асинхронную инициализацию прямо в модуле (осторожно: это задерживает зависимые модули).
- **`import.meta`** даёт метаданные, например `import.meta.url`.

Формы импорта:

```js
import defaultExport from './module.js';
import * as namespace from './module.js';
import { named as localName } from './module.js';
import './side-effect.js'; // только ради побочного эффекта
const lazy = await import('./heavy.js'); // динамический импорт, отдельный чанк
```

В браузере путь должен быть полным (`./math.js`, а не `./math`), а «голые» спецификаторы (`react`) требуют import map или бандлера. В Node.js используются `type: "module"` в `package.json` или расширение `.mjs`.

CommonJS (`require`/`module.exports`) — другая система: синхронная, с вычисляемыми экспортами, без статического анализа. Бандлеры поддерживают оба формата, но смешивать их стоит аккуратно: у ESM и CJS разные правила интеропа.

### Какие способы организации кода были до появления модулей?

До ES-модулей (и до того, как они стали массовыми) код организовывали вручную.

1. **Глобальные переменные и функции.** Несколько `<script>` подряд, всё в `window`. Просто, но имена конфликтуют, порядок подключения критичен, зависимости не видны.

2. **Пространства имён через объекты.** Один глобальный объект на библиотеку.

```js
var MyApp = MyApp || {};
MyApp.utils = {
  formatDate(date) {
    return date.toISOString().slice(0, 10);
  },
};
```

Изоляции нет: любой код может перезаписать `MyApp.utils`.

3. **IIFE (Immediately Invoked Function Expression).** Функция создаёт локальную область видимости и сразу вызывается, наружу отдаётся только публичный API.

```js
var Counter = (function () {
  var count = 0; // приватное состояние

  function increment() {
    count += 1;
    return count;
  }

  return { increment: increment };
})();

Counter.increment(); // 1
```

Это «revealing module pattern»: зависимости передаются аргументами, приватное остаётся внутри, наружу торчит один глобальный объект.

4. **AMD и RequireJS.** Асинхронная загрузка в браузере с явным объявлением зависимостей.

```js
define(['./math'], function (math) {
  return { sum: math.add };
});
```

5. **CommonJS.** `require`/`module.exports` в Node.js: синхронная загрузка, удобные пакеты, но плохо подходит браузеру без сборки.

6. **UMD.** Обёртка, которая определяет окружение и работает и в AMD, и в CommonJS, и как глобальная переменная. Спасала совместимость, но усложняла код.

Общие проблемы всех подходов: ручной порядок подключения, глобальные коллизии, отсутствие статического анализа и tree shaking, сложность переиспользования. ES-модули и бандлеры убрали большую часть этой рутины.

### Что такое дефолтный и именованный экспорт в модулях JavaScript?

**Именованный экспорт** объявляет одно или несколько имён. Импортировать нужно ровно под этими именами (или переименовать при импорте).

```js
// math.js
export function add(a, b) {
  return a + b;
}
export const PI = 3.14;
```

```js
// app.js
import { add, PI as pi } from './math.js';
```

**Дефолтный экспорт** — один на модуль. При импорте имя выбирает потребитель.

```js
// math.js
export default function add(a, b) {
  return a + b;
}
```

```js
// app.js
import sum from './math.js';
```

Детали, которые полезно знать:

- `export default expr` фактически создаёт именованный экспорт с именем `default`. Поэтому `import { default as x }` тоже валиден.
- В одном модуле можно совмещать оба вида: `export default` плюс любое число именованных.
- Именованные экспорты — **живые привязки**: если модуль изменит значение, импорт увидит новое. Дефолтный экспорт тоже привязан, но переприсвоить его извне нельзя.
- Реэкспорт: `export { add } from './math.js'`, `export * from './math.js'`, `export { default as Math } from './math.js'`.
- `import * as ns` даёт объект со всеми экспортами; `default` в нём лежит как `ns.default`.

Что выбрать:

- **Именованные экспорты** удобнее для библиотек и утилит: имена стабильны, автопереименование работает, реэкспорт проще, а tree shaking опирается на статически известные имена. Если из модуля нужно несколько сущностей — почти всегда именованные.
- **Дефолтный экспорт** уместен, когда модуль представляет одну сущность: компонент, класс, конфиг. Минус — потребитель может назвать его как угодно, что затрудняет поиск и единообразие; в CommonJS-интеропе появляется лишний `.default`.

Tree shaking работает с обоими видами, если импорт статический и модуль помечен как не имеющий побочных эффектов. Но именованные экспорты дают инструментам больше информации и меньше сюрпризов при рефакторинге.

## Webpack: основные концепции

Webpack — модульный бандлер: он строит граф зависимостей от точек входа, применяет преобразования и собирает чанки и ассеты.

### Что такое Webpack?

Webpack — сборщик, который начинает с точки входа, рекурсивно разрешает `import`/`require`, применяет загрузчики к модулям и плагины к сборке, а на выходе отдаёт бандлы, чанки и скопированные ресурсы.

Что он умеет:

- собирать JS, TS, JSX, CSS, изображения и шрифты в единый граф;
- делать code splitting и ленивую загрузку;
- удалять неиспользуемый код (tree shaking);
- подставлять хеши в имена файлов для кэширования;
- запускать dev-сервер с HMR;
- собирать библиотеки и приложения, в том числе через Module Federation;
- кэшировать сборку между запусками (`cache: { type: 'filesystem' }`).

Минимальная конфигурация:

```js
const path = require('node:path');

module.exports = {
  entry: './src/index.js',
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
  },
};
```

Когда Webpack всё ещё уместен:

- **Большое legacy-приложение**, где уже настроены лоадеры, плагины и нестандартные форматы.
- **Module Federation** и микрофронтенды, где нужны общие модули между независимыми сборками.
- **Глубокая кастомизация** пайплайна: свои загрузчики, нестандартные ассеты, сложная логика чанков.
- **Команда и инфраструктура**, где смена сборщика дороже, чем поддержка текущего.

Когда Webpack избыточен:

- **Новое SPA или SSG** — Vite даёт быстрый dev-сервер на нативных ESM и простую конфигурацию; для Next.js часто Turbopack.
- **Библиотека** — Rollup, tsup или аналоги проще и дают более чистый output.
- **Небольшая утилита** — esbuild или SWC справятся быстрее.

Webpack не «умер»: он остаётся зрелым инструментом с огромной экосистемой. Но для нового проекта выбор по умолчанию в 2026 году — Vite, а Webpack берут осознанно под конкретные требования.

### Что делают режимы Webpack?

`mode` — не просто флаг окружения. Он включает набор встроенных оптимизаций и подставляет `process.env.NODE_ENV`.

| | `development` | `production` | `none` |
| --- | --- | --- | --- |
| `process.env.NODE_ENV` | `development` | `production` | не задаётся |
| Минификация | выключена | включена (Terser) | выключена |
| Tree shaking | частично | да | нет |
| `devtool` по умолчанию | `eval` | нет | нет |
| Оптимизации модулей | минимальные | scope hoisting, deterministic ids | нет |

```js
module.exports = {
  mode: 'production',
};
```

Что важно:

- `production` включает `optimization.minimize`, `usedExports`, `sideEffects`, `concatenateModules`, `moduleIds: 'deterministic'`, `chunkIds: 'deterministic'` и подстановку `NODE_ENV`.
- `development` даёт читаемый output и быструю пересборку; имена модулей остаются понятными.
- `none` отключает все встроенные оптимизации — полезно для отладки или нестандартных сценариев, но не для продакшена.
- `mode` не равен окружению приложения. Переменные вроде `API_URL` задавайте отдельно через `DefinePlugin` или `.env`-плагин; не путайте их с `NODE_ENV`.
- Библиотеки проверяют `process.env.NODE_ENV`, чтобы выбросить dev-код. Если `NODE_ENV` не подставлен, в бандл попадёт лишнее.

### Какие основные концепции Webpack должен знать каждый разработчик?

| Концепция | Что делает |
| --- | --- |
| `entry` | с чего начинается граф зависимостей |
| `output` | куда и под какими именами писать результат |
| `module.rules` / loaders | как преобразовывать отдельные файлы |
| `plugins` | как влиять на всю сборку |
| `mode` | набор встроенных оптимизаций |
| `resolve` | как искать модули (`extensions`, `alias`) |
| `optimization` | splitChunks, minimizer, tree shaking, ids |
| `devtool` | какие source maps генерировать |
| `devServer` | локальная разработка и HMR |
| `target` | среда исполнения (`web`, `node`, browserslist) |
| `cache` | кэш между сборками |

Как это связано:

1. Webpack читает `entry` и строит граф: каждый импорт — ребро, каждый файл — модуль.
2. Для каждого модуля применяются подходящие правила из `module.rules`: `babel-loader` для JS, `css-loader` для CSS, asset modules для картинок.
3. Плагины вмешиваются в жизненный цикл: генерируют HTML, минифицируют, копируют файлы, анализируют бандл.
4. `optimization` решает, как сгруппировать модули в чанки и что выбросить.
5. `output` записывает результат, подставляя `[name]`, `[contenthash]` и другие шаблоны.

Полезные практики:

- Разделяйте конфигурации `common`/`dev`/`prod` и не дублируйте правила.
- Включайте `cache: { type: 'filesystem' }` для больших проектов.
- Не отключайте `mode`, иначе потеряете оптимизации.
- Следите за размером через анализатор бандла, а не на глаз.
- Проверяйте, что `resolve.alias` не расходится с `tsconfig.paths`.

## Точки входа и выход

`entry` описывает начало графа, `output` — форму результата. Ошибки здесь проявляются как дублирование кода или неверные пути в HTML.

### Какие точки входа в Webpack?

Точка входа — модуль, с которого Webpack начинает строить граф. Формы записи:

```js
// одна точка входа
module.exports = { entry: './src/index.js' };

// несколько независимых
module.exports = {
  entry: {
    app: './src/app.js',
    admin: './src/admin.js',
  },
};

// массив: модули объединяются в один чанк, порядок важен
module.exports = {
  entry: ['./src/polyfills.js', './src/index.js'],
};
```

Массив полезен, когда нужно гарантировать порядок побочных эффектов, но злоупотреблять им не стоит: лучше явный импорт.

Для нескольких точек входа можно описать зависимости между ними:

```js
module.exports = {
  entry: {
    shared: ['./src/vendor.js'],
    app: { import: './src/app.js', dependOn: 'shared' },
    admin: { import: './src/admin.js', dependOn: 'shared' },
  },
};
```

`dependOn` не даёт включить общий код в оба бандла. Альтернатива — `splitChunks`, который делает это автоматически.

Асинхронная точка входа (функция) нужна, когда конфигурация зависит от окружения:

```js
module.exports = async () => ({
  entry: './src/index.js',
});
```

На практике: SPA обычно имеет одну точку входа, MPA — по одной на страницу, библиотека — одну, но с разными `output.library`.

### Как настроить несколько точек входа?

Минимальная настройка:

```js
const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: {
    main: './src/main.js',
    admin: './src/admin.js',
  },
  output: {
    filename: '[name].[contenthash].js',
    path: path.resolve(__dirname, 'dist'),
    clean: true,
  },
  plugins: [
    new HtmlWebpackPlugin({ filename: 'index.html', chunks: ['main'] }),
    new HtmlWebpackPlugin({ filename: 'admin.html', chunks: ['admin'] }),
  ],
};
```

Что произойдёт:

- Появятся `main.<contenthash>.js` и `admin.<contenthash>.js`.
- `HtmlWebpackPlugin` подключит к каждой странице только её чанки; без `chunks` он вставит все.
- Общие зависимости (React, lodash) по умолчанию могут попасть в оба файла.

Чтобы избежать дублей:

```js
module.exports = {
  optimization: {
    splitChunks: { chunks: 'all' },
    runtimeChunk: 'single',
  },
};
```

`splitChunks` вынесет общий код в отдельный чанк, `runtimeChunk` — рантайм Webpack, чтобы изменение манифеста не инвалидировало основные бандлы.

Дополнительно:

- `[name]` подставляется из ключа `entry`; без него имена будут неинформативными.
- `[contenthash]` меняется только при изменении содержимого — это основа долгого кэширования.
- Для MPA удобно генерировать `entry` и `HtmlWebpackPlugin` из списка страниц, чтобы не дублировать конфигурацию.
- Проверяйте, что каждая HTML-страница получает нужные скрипты и не тянет лишние.

### Что такое выходное свойство Webpack?

`output` определяет, куда и в каком виде Webpack запишет результат.

```js
const path = require('node:path');

module.exports = {
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].chunk.js',
    assetModuleFilename: 'assets/[name].[contenthash][ext]',
    publicPath: 'auto',
    clean: true,
  },
};
```

Ключевые поля:

- **`path`** — абсолютный путь. `__dirname + '/dist'` работает, но `path.resolve` надёжнее и кроссплатформеннее.
- **`filename`** — имена основных чанков. Шаблоны: `[name]`, `[id]`, `[contenthash]`, `[fullhash]`, `[ext]`.
- **`chunkFilename`** — имена лениво загружаемых чанков.
- **`assetModuleFilename`** — имена файлов из asset modules (шрифты, изображения).
- **`publicPath`** — базовый URL, по которому браузер будет искать чанки. `'auto'` вычисляет его из расположения скрипта; при раздаче с CDN задайте явный префикс.
- **`clean: true`** — очищает `path` перед сборкой, заменяя `clean-webpack-plugin`.
- **`library` / `libraryTarget` / `module`** — нужны при сборке библиотеки, а не приложения.

Про хеши:

- `[hash]` — общий хеш всей сборки, в Webpack 5 переименован в `[fullhash]`; плохо подходит для долгого кэша, потому что меняется от любого модуля.
- `[chunkhash]` — хеш конкретного чанка, но зависит от id модулей.
- `[contenthash]` — хеш содержимого; лучший выбор для ассетов и чанков.
- Для стабильности включайте `optimization.moduleIds: 'deterministic'` и `chunkIds: 'deterministic'` (в production это по умолчанию) и `realContentHash`.

Итог: `output` — это контракт с браузером и CDN. Ошибка в `publicPath` ломает ленивую загрузку, а `[hash]` вместо `[contenthash]` — кэширование.

## Загрузчики и обработка файлов

Загрузчик превращает файл в модуль, который понимает Webpack. Цепочка загрузчиков применяется справа налево.

### Что такое загрузчики Webpack?

Загрузчик (loader) — функция, которая получает содержимое файла и возвращает JS-модуль (или передаёт результат следующему загрузчику). Webpack по умолчанию понимает только JavaScript и JSON; всё остальное подключают правилами.

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.css$/i,
        use: ['style-loader', 'css-loader'],
      },
      {
        test: /\.(png|jpe?g|svg)$/i,
        type: 'asset',
      },
    ],
  },
};
```

Важные детали:

- **Порядок.** В массиве `use` загрузчики выполняются **справа налево** (снизу вверх). В примере сначала `css-loader` разбирает `@import` и `url()`, затем `style-loader` вставляет CSS в DOM.
- **`test`/`include`/`exclude`.** Ограничивайте правила своим `src`: транспиляция `node_modules` замедляет сборку и может сломать пакеты.
- **`enforce: 'pre' | 'post'`** меняет место загрузчика в цепочке.
- **`oneOf`** помогает не применять несколько взаимоисключающих правил к одному файлу.
- **Asset modules** заменили `file-loader`, `url-loader` и `raw-loader`: `asset/resource`, `asset/inline`, `asset/source`, `asset` (авто).
- **`style-loader` — для разработки.** В продакшене CSS извлекают через `MiniCssExtractPlugin`, иначе стили появляются только после выполнения JS и не кэшируются отдельно.

Загрузчик — про **отдельный файл**. Если нужно влиять на всю сборку (сгенерировать HTML, минифицировать, скопировать папку), это уже плагин.

### Какова роль Babel-loader в Webpack?

`babel-loader` прогоняет JavaScript через Babel и отдаёт Webpack совместимый код. Он нужен, когда в проекте есть синтаксис, которого нет в целевых браузерах, или когда используются Babel-плагины.

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.[jt]sx?$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            cacheDirectory: true,
            presets: [
              ['@babel/preset-env', { targets: 'defaults' }],
              ['@babel/preset-react', { runtime: 'automatic' }],
              '@babel/preset-typescript',
            ],
          },
        },
      },
    ],
  },
};
```

Что важно:

- **`@babel/preset-env` + browserslist** определяют, какой синтаксис транспилировать. Без `targets` Babel может собрать лишнее.
- **Полифилы** — отдельная история. `@babel/preset-env` с `useBuiltIns: 'usage'` подключает `core-js` только для используемых API; без этого `Promise`/`fetch` не появятся.
- **Babel не проверяет типы.** `@babel/preset-typescript` только вырезает типы. Для проверки нужен `tsc --noEmit` или `fork-ts-checker-webpack-plugin`.
- **`cacheDirectory: true`** заметно ускоряет повторные сборки.
- **`exclude: /node_modules/`** — правило по умолчанию. Исключения нужны только для пакетов, которые сами поставляются с современным синтаксисом и не транспилируются.
- **Скорость.** Для больших проектов `swc-loader` или `esbuild-loader` обычно быстрее Babel. Babel оставляют, когда нужны его плагины или точный контроль над транспиляцией.
- **CSS/другие форматы** Babel не обрабатывает — это задача других загрузчиков.

Babel — про синтаксис и трансформации, а не про сборку графа. Граф, чанки и ассеты — ответственность Webpack.

### Разница между загрузчиками и плагинами

| | Загрузчики (loaders) | Плагины (plugins) |
| --- | --- | --- |
| Область | один файл/модуль | вся сборка |
| Когда работают | при разборе модуля | на хуках жизненного цикла |
| Задача | преобразовать содержимое | добавить поведение |
| Настройка | `module.rules` | массив `plugins` |
| Примеры | `babel-loader`, `css-loader`, `sass-loader` | `HtmlWebpackPlugin`, `DefinePlugin`, `MiniCssExtractPlugin` |

Загрузчик получает исходник и возвращает результат; он не знает о других модулях и не управляет output. Плагин подписывается на хуки компилятора (`emit`, `done`, `thisCompilation` и другие) и может делать что угодно: генерировать файлы, менять чанки, считать статистику.

```js
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  module: {
    rules: [{ test: /\.scss$/, use: ['style-loader', 'css-loader', 'sass-loader'] }],
  },
  plugins: [new HtmlWebpackPlugin({ template: './src/index.html' })],
};
```

Граница иногда размывается: asset modules встроены в ядро и ведут себя как загрузчики, а `MiniCssExtractPlugin` состоит из загрузчика и плагина. Правило простое: **преобразование файла — загрузчик, изменение сборки — плагин**.

### Как настроить Webpack для обработки файлов CSS?

Базовая цепочка:

```js
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  module: {
    rules: [
      {
        test: /\.css$/i,
        use: [
          process.env.NODE_ENV === 'production'
            ? MiniCssExtractPlugin.loader
            : 'style-loader',
          { loader: 'css-loader', options: { importLoaders: 1 } },
          'postcss-loader',
        ],
      },
    ],
  },
  plugins: [new MiniCssExtractPlugin({ filename: '[name].[contenthash].css' })],
};
```

Роли:

- **`css-loader`** разбирает `@import` и `url()`, превращает CSS в JS-модуль. `importLoaders: 1` говорит, что к импортированным файлам нужно применить ещё один загрузчик из цепочки после `css-loader` (в примере — PostCSS).
- **`style-loader`** вставляет `<style>` в DOM. Удобно в разработке, но в продакшене стили грузятся вместе с JS и мигают.
- **`MiniCssExtractPlugin.loader`** выносит CSS в отдельный файл — его можно кэшировать и загружать параллельно с JS.
- **`postcss-loader`** применяет PostCSS: autoprefixer, вложенность, Tailwind, современный синтаксис.
- **`sass-loader`** компилирует SCSS/Sass; ставится перед `css-loader`.

CSS Modules:

```js
{
  test: /\.module\.css$/i,
  use: [
    'style-loader',
    {
      loader: 'css-loader',
      options: {
        modules: {
          localIdentName: '[name]__[local]--[hash:base64:5]',
        },
      },
    },
  ],
}
```

Дополнительно:

- Порядок цепочки — справа налево: сначала Sass/PostCSS, затем `css-loader`, затем извлечение или инъекция.
- `sideEffects` в `package.json` помогает не удалять CSS при tree shaking: `"sideEffects": ["*.css"]`.
- Для SSR CSS нужно извлекать, а не вставлять через `style-loader`.
- Тяжёлые препроцессоры и PostCSS-плагины замедляют сборку; включайте только нужное.

### Как настроить Webpack для обработки шрифтов?

Шрифты — статические файлы. В современном Webpack их обрабатывают asset modules, без `file-loader`.

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.(woff2?|ttf|otf|eot)$/i,
        type: 'asset/resource',
        generator: {
          filename: 'fonts/[name].[contenthash][ext]',
        },
      },
    ],
  },
};
```

Почему так:

- `asset/resource` копирует файл в output и возвращает URL. Это то, что нужно шрифту: отдельный файл кэшируется независимо.
- `asset/inline` превращает шрифт в base64 внутри CSS/JS. Для шрифтов это почти всегда плохо: файл растёт примерно на треть, теряет отдельное кэширование и блокирует разбор CSS.
- `asset` (авто) инлайнит файлы меньше порога. Для шрифтов лучше `asset/resource`, чтобы не зависеть от размера.
- `[contenthash]` в имени даёт долгий `immutable`-кэш.
- `publicPath` должен указывать на место, откуда реально отдаются файлы (свой домен или CDN).

```js
// в CSS
@font-face {
  font-family: 'Inter';
  src: url('../fonts/inter.woff2') format('woff2');
  font-display: swap;
}
```

`css-loader` разрешит `url()` и подставит итоговый путь. Если шрифт подключается из JS, работает `new URL('./inter.woff2', import.meta.url)`.

Дополнительно:

- Отдавайте `woff2`; остальные форматы нужны только для очень старых браузеров.
- Предзагружайте только критичный шрифт (`<link rel="preload" as="font" type="font/woff2" crossorigin>`).
- Не инлайньте шрифты в JS-бандл: это раздувает его и мешает кэшу.

### Как настроить Webpack для работы с изображениями?

```js
module.exports = {
  module: {
    rules: [
      {
        test: /\.(png|jpe?g|gif|webp|avif)$/i,
        type: 'asset',
        parser: {
          dataUrlCondition: { maxSize: 8 * 1024 },
        },
        generator: {
          filename: 'images/[name].[contenthash][ext]',
        },
      },
      {
        test: /\.svg$/i,
        oneOf: [
          { resourceQuery: /url/, type: 'asset/resource' },
          { use: ['@svgr/webpack'] },
        ],
      },
    ],
  },
};
```

Как выбрать тип:

| Тип | Поведение | Когда |
| --- | --- | --- |
| `asset/resource` | копирует файл, возвращает URL | фотографии, крупные изображения |
| `asset/inline` | base64 в модуле | маленькие иконки, но осторожно с размером |
| `asset` | сам выбирает по `maxSize` | универсальный вариант по умолчанию |

Практика:

- Крупные фотографии — всегда отдельными файлами: base64 увеличивает размер и ломает кэширование.
- SVG в React часто импортируют как компонент через SVGR; для `<img src>` оставляют `asset/resource`.
- `ImageMinimizerPlugin` сожмёт изображения на этапе сборки, но современные форматы и ресайз лучше делать в CDN или пайплайне ассетов.
- `srcset` для адаптивности Webpack сам не генерирует: нужны плагины или ручные варианты.
- Хеш в имени обязателен для долгого кэша; `output.assetModuleFilename` задаёт правило по умолчанию.

## Плагины

Плагин подписывается на хуки компилятора и меняет сборку целиком: генерирует файлы, чистит output, оптимизирует, анализирует.

### Что такое плагины Webpack?

Плагин — объект с методом `apply(compiler)`, который подписывается на хуки жизненного цикла. В отличие от загрузчика, он видит всю сборку: модули, чанки, ассеты, манифест.

Что делают типичные плагины:

- **`HtmlWebpackPlugin`** — генерирует HTML и подключает к нему чанки.
- **`DefinePlugin`** — подставляет константы во время сборки (`process.env.NODE_ENV`).
- **`MiniCssExtractPlugin`** — выносит CSS в отдельные файлы.
- **`CopyWebpackPlugin`** — копирует статические файлы.
- **`BundleAnalyzerPlugin`** — строит карту размеров бандла.
- **`CompressionPlugin`** — готовит `.gz`/`.br` файлы.
- **`ModuleFederationPlugin`** — связывает независимые сборки.

```js
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  plugins: [
    new webpack.DefinePlugin({
      __API_URL__: JSON.stringify(process.env.API_URL ?? '/api'),
    }),
    new HtmlWebpackPlugin({ template: './src/index.html' }),
  ],
};
```

Что изменилось с Webpack 5:

- `clean-webpack-plugin` больше не нужен: есть `output.clean: true`.
- `file-loader`, `url-loader`, `raw-loader` заменены asset modules.
- `TerserPlugin` встроен и включается режимом `production`; трогать его нужно только для тонкой настройки.
- `optimization.minimizer` поддерживает `'...'`, чтобы сохранить встроенные минификаторы и добавить свои.

Плагин стоит писать самому редко: сначала проверьте, нет ли встроенной опции. Если пишете — подписывайтесь на минимально нужный хук и не делайте синхронную тяжёлую работу в `emit`.

### Для чего используется html-webpack-plugin?

`html-webpack-plugin` создаёт HTML-файл и автоматически подключает к нему сгенерированные скрипты и стили. Без него приходится вручную поддерживать `<script src="main.[contenthash].js">`, что ломается при каждой сборке.

```js
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/index.html',
      filename: 'index.html',
      inject: 'body',
      chunks: ['main'],
      minify: {
        collapseWhitespace: true,
        removeComments: true,
      },
    }),
  ],
};
```

Что он умеет:

- подставлять хешированные имена чанков;
- выбирать, какие чанки подключать (`chunks`, `excludeChunks`);
- использовать шаблон с параметрами (`templateParameters`);
- генерировать несколько HTML-страниц для MPA;
- добавлять `favicon`, `meta`, `base`;
- минифицировать HTML в продакшене;
- управлять способом подключения скриптов (`scriptLoading: 'defer' | 'module' | 'blocking'`).

Типичные ошибки:

- Забыть `chunks` в MPA — тогда на каждую страницу попадут все бандлы.
- Оставить `publicPath` пустым при раздаче с CDN — скрипты будут искаться не там.
- Минифицировать HTML в разработке — усложняет отладку.
- Смешивать `template` и ручные `<script>` — получаются дубли.

### Что такое webpack-chunk-hash и зачем он нужен?

`webpack-chunk-hash` — плагин эпохи Webpack 2–4, который делал хеши чанков стабильными. Проблема была в том, что `[chunkhash]` зависел от id модулей: добавление нового модуля меняло id у старых, хеш «соседних» чанков тоже менялся, и пользователи перекачивали неизменившийся код.

```js
// исторический пример, сегодня не нужен
const WebpackChunkHash = require('webpack-chunk-hash');

module.exports = {
  plugins: [new WebpackChunkHash()],
};
```

В современном Webpack это решено на уровне ядра:

- `optimization.moduleIds: 'deterministic'` и `chunkIds: 'deterministic'` дают стабильные id, не зависящие от порядка.
- `[contenthash]` считается от содержимого, а не от id.
- `optimization.realContentHash` пересчитывает хеш после минификации, чтобы он соответствовал финальным байтам.

Поэтому плагин не подключают: он остался в статьях и старых конфигурациях. Если видите его в проекте, скорее всего, это наследие Webpack 4, и его можно убрать, проверив, что имена файлов не начали меняться между сборками без изменений кода.

## Оптимизация сборки

Цель оптимизации — меньше кода на критическом пути, лучше кэширование и предсказуемая загрузка. Всё это проверяется анализатором и метриками, а не догадками.

### Что такое Tree Shaking в Webpack?

Tree shaking — удаление экспортов, которые никто не импортирует. Работает за счёт статической структуры ES-модулей: бандлер знает, какие имена используются, и может выбросить остальные.

```js
// utils.js
export function used() {
  return 'used';
}

export function unused() {
  return 'unused';
}
```

```js
// index.js
import { used } from './utils.js';
console.log(used());
// unused не попадёт в production-сборку
```

Что нужно, чтобы это работало:

1. **ESM, а не CommonJS.** `require` вычисляется в рантайме, поэтому статически удалить экспорт нельзя.
2. **Режим `production`.** Он включает `usedExports`, `sideEffects`, `concatenateModules` и минификацию.
3. **Корректный `sideEffects` в `package.json`.** Если модуль при импорте что-то делает (полифил, CSS, регистрация), его нельзя выбрасывать.

```json
{
  "sideEffects": ["*.css", "./src/polyfills.js"]
}
```

4. **Чистые вызовы.** Минификатор удаляет неиспользуемые функции, если уверен, что вызов не имеет побочных эффектов. Помогает аннотация `/*#__PURE__*/`.
5. **Без `eval` и динамических имён.** `export * from` и реэкспорты работают, но запутанные цепочки усложняют анализ.

Ограничения:

- Tree shaking удаляет **экспорты**, а не произвольный «мёртвый» код внутри функции; для этого работает dead code elimination в минификаторе.
- Побочные эффекты на уровне модуля мешают: `import './analytics'` нельзя выбросить.
- CSS tree shaking — отдельная задача (PurgeCSS и аналоги), Webpack сам по себе не анализирует селекторы.
- Полифилы и сторонние библиотеки с CommonJS могут не трястись.

### Что такое Code Splitting в Webpack?

Code splitting — разделение кода на чанки, которые загружаются по необходимости. Вместо одного огромного `bundle.js` браузер получает небольшие файлы: критичный старт грузится сразу, остальное — по маршруту или действию.

Способы:

1. **Несколько точек входа** — для MPA или независимых приложений.

```js
entry: {
  main: './src/main.js',
  admin: './src/admin.js',
}
```

2. **Динамический `import()`** — основной способ для SPA.

```js
const { openEditor } = await import('./editor.js');
openEditor();
```

3. **`splitChunks`** — вынос общих зависимостей.

```js
optimization: {
  splitChunks: { chunks: 'all' },
  runtimeChunk: 'single',
}
```

4. **`React.lazy` + `Suspense`** как обёртка над динамическим импортом для компонентов и маршрутов.

Что учитывать:

- **Не дробите слишком мелко.** Десятки чанков создают водопад запросов и задержку; группируйте по маршрутам и крупным фичам.
- **`runtimeChunk`** отделяет рантайм Webpack, чтобы изменение манифеста не инвалидировало основные бандлы.
- **`chunks: 'all'`** нужен, чтобы общий код выносился и из начальных чанков, а не только из асинхронных (по умолчанию `'async'`).
- **Предзагрузка.** `webpackPrefetch` грузит чанк в простое, `webpackPreload` — с высоким приоритетом; злоупотребление вредит.
- **Кэш.** `[contenthash]` в именах чанков обязателен, иначе браузер не сможет переиспользовать неизменённое.

Code splitting — это компромисс: меньше начальный бандл, но больше round-trip. Решение принимают по метрикам (LCP, INP, число запросов), а не по принципу «чем больше чанков, тем лучше».

### Как Webpack работает с динамическим импортом?

`import()` возвращает промис и создаёт точку разделения: модуль и его зависимости попадают в отдельный чанк, который загружается при вызове.

```js
button.addEventListener('click', async () => {
  try {
    const { openModal } = await import('./modal.js');
    openModal();
  } catch (error) {
    console.error('Не удалось загрузить модуль', error);
  }
});
```

Что происходит под капотом:

1. Webpack создаёт отдельный чанк для `modal.js`.
2. В основной бандл попадает ссылка на чанк и функция загрузки.
3. При вызове рантайм подгружает скрипт (через `<script>`/JSONP или `import()` в зависимости от `output.module`), ждёт выполнения и возвращает модуль.
4. Повторный вызов использует закэшированный модуль.

Управление через комментарии:

```js
const chart = await import(
  /* webpackChunkName: "charts" */
  /* webpackPrefetch: true */
  './charts.js'
);
```

- `webpackChunkName` задаёт читаемое имя.
- `webpackPrefetch` добавляет `<link rel="prefetch">` — загрузка в простое.
- `webpackPreload` — `<link rel="preload">` с высоким приоритетом, применять осторожно.
- `webpackMode: 'eager'` отключает отдельный чанк, `'weak'` не грузит модуль, если он уже есть.

Практика:

- Обрабатывайте ошибку загрузки: после деплоя старый чанк может исчезнуть, и пользователь получит `ChunkLoadError`. Помогает перезагрузка страницы или retry.
- Динамический импорт с шаблонной строкой (`import(`./pages/${name}.js`)`) создаёт context module и тянет все совпадения. Лучше явная карта импортов.
- `React.lazy` требует default-экспорт; для именованного используйте `.then((m) => ({ default: m.Component }))`.
- Не оборачивайте в `import()` то, что нужно для первого экрана: вы добавите лишний round-trip.

### Как настроить Webpack для сборки production?

Production-сборка — это режим, хеши, разделение чанков, извлечение CSS и понятные source maps.

```js
const path = require('node:path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');

module.exports = {
  mode: 'production',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].chunk.js',
    assetModuleFilename: 'assets/[name].[contenthash][ext]',
    clean: true,
  },
  module: {
    rules: [
      { test: /\.[jt]sx?$/, exclude: /node_modules/, use: 'babel-loader' },
      { test: /\.css$/, use: [MiniCssExtractPlugin.loader, 'css-loader'] },
      { test: /\.(woff2?|png|jpe?g|svg)$/i, type: 'asset/resource' },
    ],
  },
  optimization: {
    minimize: true,
    minimizer: ['...', new CssMinimizerPlugin()],
    splitChunks: { chunks: 'all' },
    runtimeChunk: 'single',
    moduleIds: 'deterministic',
    chunkIds: 'deterministic',
  },
  plugins: [new MiniCssExtractPlugin({ filename: '[name].[contenthash].css' })],
  devtool: 'hidden-source-map',
  performance: { hints: 'warning' },
};
```

Почему так:

- **`mode: 'production'`** включает минификацию, tree shaking и оптимизации по умолчанию.
- **`[contenthash]`** нужен для долгого кэша; `clean: true` убирает старые файлы.
- **`splitChunks` + `runtimeChunk`** уменьшают дублирование и стабилизируют хеши.
- **`minimizer: ['...', ...]`** сохраняет встроенный Terser и добавляет CSS-минификатор.
- **`hidden-source-map`** создаёт карты для отправки в систему мониторинга, но не публикует их.
- **`performance.hints`** предупреждает о слишком больших ассетах; бюджеты помогают не пропустить регрессию.

Что проверить перед выкладкой:

1. В бандле нет dev-кода и `process.env.NODE_ENV !== 'production'`.
2. CSS извлечён, а не вставлен через JS.
3. Source maps либо скрыты, либо доступны только внутри.
4. Ассеты сжаты (Brotli/gzip на CDN или в сборке).
5. Анализатор не показывает неожиданно большой чанк.
6. HTML ссылается на актуальные хешированные файлы.

## Режим разработки

Dev-сервер держит сборку в памяти, пересобирает изменённое и доставляет обновления в браузер.

### Зачем нужен webpack-dev-server?

`webpack-dev-server` запускает локальный HTTP-сервер, собирает проект в память и автоматически обновляет страницу при изменениях. Он не пишет файлы на диск (если не попросить), поэтому цикл правок короче.

```js
module.exports = {
  devServer: {
    static: { directory: path.resolve(__dirname, 'public') },
    port: 3000,
    hot: true,
    open: true,
    historyApiFallback: true,
    proxy: [{ context: ['/api'], target: 'http://localhost:8080' }],
    client: { overlay: true },
  },
};
```

Возможности:

- **HMR и live reload.** HMR обновляет модули без перезагрузки, live reload перезагружает страницу.
- **Прокси.** Запросы `/api` уходят на бэкенд, обходя CORS в разработке.
- **SPA fallback.** `historyApiFallback` отдаёт `index.html` на любой маршрут, чтобы работал клиентский роутинг.
- **Overlay.** Ошибки сборки показываются поверх страницы.
- **Статика.** `static.directory` раздаёт файлы, которых нет в сборке.

Что изменилось:

- `contentBase` удалён; используйте `static.directory`.
- Формат `proxy` зависит от версии dev-server: в новых версиях это массив объектов с `context`.
- `hot` в современных версиях включён по умолчанию, но явное указание делает конфигурацию понятнее.
- `writeToDisk` нужен редко — например, если внешний инструмент читает файлы.

Dev-сервер — только для разработки. В продакшене статику отдаёт CDN или сервер, а `devServer` не участвует.

### Как webpack-dev-server обрабатывает замену горячего модуля (HMR)?

HMR — это протокол обновления модулей без полной перезагрузки страницы.

Как это работает:

1. Dev-сервер следит за файлами (watchpack).
2. При изменении пересобираются только затронутые модули.
3. Сервер отправляет в браузер сообщение по WebSocket: есть новый manifest и hot-update-файлы.
4. HMR-рантайм в браузере скачивает обновление и пытается применить его по цепочке `module.hot.accept`.
5. Если цепочка не находится, выполняется полная перезагрузка.

```js
// Точка принятия обновления
if (import.meta.webpackHot) {
  import.meta.webpackHot.accept('./App', () => {
    renderApp();
  });
}
```

В React вручную это уже не пишут: `react-refresh` вместе с `@pmmmwh/react-refresh-webpack-plugin` сохраняет состояние компонентов и перерисовывает только изменившиеся. Старый пример с `module.hot.accept` и повторным `ReactDOM.render` устарел.

Что важно:

- HMR сохраняет состояние приложения, но не гарантирует его: изменения в структуре хуков, контексте или сторе могут потребовать перезагрузки.
- CSS HMR работает через `style-loader`: стили заменяются без перезагрузки. С `MiniCssExtractPlugin` в разработке HMR для CSS ограничен.
- Побочные эффекты (подписки, таймеры) нужно очищать в `module.hot.dispose`, иначе они накопятся.
- HMR не попадает в продакшен-бандл: `module.hot` там отсутствует.
- Если обновление не применилось, dev-server делает full reload — это нормальный fallback, а не ошибка.

## CLI и организация конфигурации

Конфигурация Webpack — это JavaScript-объект, но её можно собирать из частей и запускать разными способами.

### Для чего нужен webpack-cli?

`webpack-cli` — пакет с командами для запуска Webpack из терминала. Сам `webpack` — это библиотека; CLI добавляет парсинг аргументов, `serve`, `watch` и удобные флаги.

```bash
npx webpack --mode production
npx webpack serve --config webpack.dev.js
npx webpack --env production --stats detailed
npx webpack --json > stats.json
```

Что даёт:

- `webpack` — одноразовая сборка.
- `webpack serve` — запуск dev-сервера.
- `--config` — альтернативный файл конфигурации.
- `--env` — передача переменных в функцию конфигурации.
- `--watch` — пересборка при изменениях без dev-сервера.
- `--stats` — детализация вывода; `--json` удобен для анализа.
- Ненулевой код возврата при ошибке — важно для CI.

В проекте команды обычно прячут в `package.json`:

```json
{
  "scripts": {
    "dev": "webpack serve --mode development",
    "build": "webpack --mode production",
    "build:stats": "webpack --mode production --json > stats.json"
  }
}
```

CLI не обязателен, если вы используете API Webpack из Node.js или обёртку фреймворка. Но для ручных сборок и CI он удобнее.

### Что такое webpack-merge и в каких случаях его используют?

`webpack-merge` объединяет несколько конфигураций в одну. Типичный проект держит общую часть и небольшие overrides для разработки и продакшена.

```js
// webpack.common.js
module.exports = {
  entry: './src/index.js',
  module: {
    rules: [{ test: /\.[jt]sx?$/, exclude: /node_modules/, use: 'babel-loader' }],
  },
};
```

```js
// webpack.dev.js
const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');

module.exports = merge(common, {
  mode: 'development',
  devtool: 'eval-cheap-module-source-map',
  devServer: { hot: true },
});
```

```js
// webpack.prod.js
const { merge } = require('webpack-merge');
const common = require('./webpack.common.js');

module.exports = merge(common, {
  mode: 'production',
  devtool: 'hidden-source-map',
});
```

Зачем:

- не дублировать `entry`, `resolve`, правила загрузчиков;
- держать различия окружений явными и небольшими;
- переиспользовать общую часть в нескольких сборках.

Нюансы:

- Массивы по умолчанию **конкатенируются**. Это удобно для `plugins`, но может привести к дублям правил. Для точечного слияния есть `mergeWithRules`, где можно указать, какие поля заменять, а какие объединять.
- `merge` не «умный»: если два правила конфликтуют, порядок и структура важны. Проверяйте итоговую конфигурацию.
- Альтернатива — функция конфигурации `(env, argv) => config`, которая возвращает нужный объект. Для двух окружений это часто проще, чем три файла.
- В Vite аналогичная задача решается через `defineConfig(({ mode }) => ...)`, а не через merge.

`webpack-merge` оправдан, когда конфигураций несколько и они заметно пересекаются. Для одного маленького проекта лишний слой абстракции только запутает.

### Чем отличаются обычные исходные карты от дешёвых исходных карт в Webpack?

Source map сопоставляет сгенерированный код с исходным. `devtool` задаёт, насколько точным будет это сопоставление и сколько времени займёт сборка.

| Значение | Точность | Скорость | Когда |
| --- | --- | --- | --- |
| `source-map` | полная, с колонками | медленно | продакшен, если карты нужны публично |
| `cheap-source-map` | только строки, без колонок | быстрее | отладка без пошагового дебага |
| `cheap-module-source-map` | строки + исходники после загрузчиков | средне | разработка |
| `eval-cheap-module-source-map` | то же, модули в `eval` | быстро | разработка по умолчанию |
| `eval-source-map` | полная, в `eval` | медленнее | точечная отладка |
| `hidden-source-map` | полная, без ссылки в бандле | медленно | продакшен + Sentry |
| `nosources-source-map` | без исходного кода | средне | продакшен без раскрытия исходников |

«Дешёвая» карта (`cheap-*`) не хранит информацию о колонках, поэтому компактнее и быстрее. Вариант без `module` к тому же не восстанавливает исходный код после загрузчиков: вы увидите транспилированный JS, а не исходный TS/JSX. `cheap-module-*` сохраняет связь с исходниками, но по-прежнему только по строкам.

Практические рекомендации:

- **Разработка:** `eval-cheap-module-source-map` — быстрая пересборка и приемлемая точность.
- **Продакшен:** `hidden-source-map` + загрузка карт в систему ошибок. Не публикуйте карты в открытом доступе: они раскрывают исходный код.
- **Библиотека:** либо `source-map` с включёнными исходниками, либо без карт, в зависимости от политики.
- **Отключение:** `devtool: false`, если карты не нужны и важна скорость.

Помните, что карты увеличивают размер сборки и время. Для продакшена их обычно не раздают вместе с бандлом, а хранят отдельно.
