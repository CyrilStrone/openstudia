## React Testing Library

### Как использовать React Testing Library?

React Testing Library (RTL) проверяет компонент так, как с ним взаимодействует пользователь: по видимому тексту, роли, подписи и поведению, а не по внутреннему состоянию или именам методов.

Минимальная настройка с Vitest:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
  },
});
```

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);
```

Пример компонента и теста:

```tsx
// Greeting.tsx
export function Greeting({ name }: { name: string }) {
  return <h1>Привет, {name}!</h1>;
}
```

```tsx
// Greeting.test.tsx
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Greeting } from './Greeting';

test('показывает имя пользователя', () => {
  render(<Greeting name="Алекс" />);
  expect(screen.getByRole('heading', { name: /привет, алекс/i })).toBeInTheDocument();
});
```

Основные инструменты:

- `render` — монтирует компонент;
- `screen` — глобальные запросы к документу;
- `getByRole`, `getByLabelText`, `getByText` — поиск;
- `findBy*` — асинхронное ожидание появления;
- `userEvent` — реалистичные клики и ввод (предпочтительнее `fireEvent`);
- `waitFor` — ожидание условия, когда `findBy` недостаточно.

Запросы по роли и доступному имени одновременно проверяют доступность: если кнопку нельзя найти по роли, скринридер тоже может её не увидеть.

Не стоит искать по CSS-классам, `data-testid` без необходимости или обращаться к внутреннему state. Если тест ломается от рефакторинга без изменения поведения, он тестирует реализацию, а не контракт.

### Как тестировать React компоненты?

Тестируют **поведение**: что видит пользователь, что происходит после действия и какие побочные эффекты вызваны. Внутренние хуки, state и структура DOM — детали реализации.

Базовый сценарий:

1. Arrange — отрендерить компонент с нужными props и провайдерами.
2. Act — выполнить действие через `userEvent`.
3. Assert — проверить видимый результат или вызов callback.

```tsx
import { useState } from 'react';

export function Search({ onSearch }: { onSearch: (value: string) => void }) {
  const [value, setValue] = useState('');

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
    >
      <label>
        Поиск
        <input value={value} onChange={(event) => setValue(event.target.value)} />
      </label>
      <button type="submit">Найти</button>
    </form>
  );
}
```

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { Search } from './Search';

test('отправляет введённый запрос', async () => {
  const user = userEvent.setup();
  const onSearch = vi.fn();

  render(<Search onSearch={onSearch} />);

  await user.type(screen.getByLabelText('Поиск'), '  react  ');
  await user.click(screen.getByRole('button', { name: 'Найти' }));

  expect(onSearch).toHaveBeenCalledWith('react');
});
```

Уровни тестов:

- **unit** — чистая функция, хук, небольшой компонент;
- **integration** — несколько компонентов и взаимодействие с API через mock;
- **e2e** — реальный браузер (Playwright, Cypress) и настоящий backend.

Пирамида не догма: для фронтенда часто полезна «трофейная» модель, где больше integration-тестов компонентов и меньше хрупких e2e.

Сетевые запросы мокают на границе API, например через MSW, а не подменой внутренних модулей. Проверяйте загрузку, успех, пустое состояние и ошибку. Асинхронность — через `findBy*` и `waitFor`, таймеры — через fake timers. Не проверяйте в одном тесте всё сразу: падение должно указывать на конкретное поведение. Snapshot-тесты полезны точечно, но не заменяют проверки сценариев.

## Покрытие и стратегия

### Что такое code coverage?

Code coverage — метрика, показывающая, какая часть кода была выполнена тестами. Основные виды:

- **statement coverage** — доля выполненных инструкций;
- **branch coverage** — все ли ветки условий пройдены;
- **function coverage** — все ли функции вызваны;
- **line coverage** — доля выполненных строк.

В Vitest:

```bash
npx vitest run --coverage
```

```ts
// vitest.config.ts (фрагмент)
test: {
  coverage: {
    provider: 'v8',
    reporter: ['text', 'html'],
    include: ['src/**/*.{ts,tsx}'],
    exclude: ['src/**/*.test.tsx', 'src/main.tsx'],
    thresholds: {
      lines: 80,
      branches: 70,
    },
  },
}
```

Для `provider: 'v8'` нужен пакет `@vitest/coverage-v8`.

В Jest аналогично используется `--coverage` и Istanbul.

Что важно понимать:

- покрытие показывает **исполнение**, а не качество проверок: тест без `expect` тоже повышает процент;
- 100% не гарантирует отсутствие багов;
- конфигурация, типы и простые презентационные компоненты могут давать шум;
- полезнее diff coverage — покрытие нового кода в PR — и проверка критических путей.

Порог покрытия разумен как защита от регрессий, но не как цель сама по себе. Если нужна уверенность в силе тестов, смотрят на mutation testing (например, Stryker), которое проверяет, ловят ли тесты намеренно внесённые ошибки.
