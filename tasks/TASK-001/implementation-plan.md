# TASK-001 — План реализации

- **Вход:** `tasks/TASK-001/requirements.md` (ред. 2, решения D1–D12)
- **Роль:** writing-plans
- **Дата:** 2026-11-30
- **Application Root:** корень репозитория (единственное приложение: Vite 8 + React 19 + TS, npm)

## 1. Текущее и целевое поведение

**Сейчас:** `src/App.tsx` — стартовый шаблон Vite (счётчик, ссылки). Тестового стека, mock-механизма и HTTP-слоя нет. Скрипты: `dev`, `build` (`tsc -b && vite build`), `lint`, `preview`.

**Цель:** `App` рендерит Training Sessions workspace: список сессий из MSW-mock через заменяемый слой `fetch`, фильтр по статусу, inline-форма создания с валидацией и защитой от повторной отправки; `npm test` запускает Vitest с поведенческими тестами.

## 2. Решения по неблокирующим вопросам (самый простой вариант)

| Вопрос | Решение |
|---|---|
| **Q7** формат даты | `Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })` — локаль и часовой пояс браузера. Минимального отступа «в будущем» нет: строго `> Date.now()` в момент отправки. |
| **Q11** контракт mock API | См. раздел 3. Дата — ISO-8601 строка в UTC (`Date#toISOString()`). Mock **не** повторяет валидацию R8/R9 (валидация только клиентская). Ошибки — HTTP 500 без тела; клиент проверяет только `response.ok`. |
| **Q12** фильтрация | На клиенте, над уже загруженным списком. API без параметров фильтра. |
| **Q13** размещение | Содержимое `src/App.tsx` полностью заменяется рендером workspace; шаблонные стили в `src/App.css` заменяются минимальными стилями workspace. `src/index.css` и файлы в `src/assets/` не трогаем (unrelated). |
| **Q15** момент валидации | Только при отправке формы; сообщения обновляются при каждой следующей попытке отправки. |
| **Q16** вид формы | Inline-блок на той же странице, открывается кнопкой `New session`. После успешного создания форма закрывается и поля очищаются; кнопка `Cancel` закрывает форму. |
| **Q17** ошибки в браузере | Query-параметр страницы: `?mockError=list` — **первый** `GET /api/sessions` отвечает 500, последующие успешны (проверка AC8→AC9); `?mockError=create` — **первый** `POST /api/sessions` отвечает 500 (проверка AC18). Читается в браузерных handlers через `location.search`; в тестах ошибки задаются через `server.use(...)`. |
| **Q18** тексты (EN) | Заголовок `Training sessions`; загрузка `Loading sessions…`; ошибка списка `Could not load sessions.` + кнопка `Retry`; пусто `No sessions found.`; фильтр label `Status`, опции `All`, `scheduled`, `completed`, `cancelled`; кнопка `New session`; поля `Title`, `Start date and time`; кнопки `Create session` / `Creating…` (во время запроса), `Cancel`; валидация `Title must be 3–80 characters.` и `Start date and time must be in the future.`; ошибка создания `Could not create session. Please try again.` Статус в списке выводится как значение (`scheduled` и т.д.). |

## 3. Контракт между шагами

**Типы (`src/sessions/types.ts`):**
- `SessionStatus = 'scheduled' | 'completed' | 'cancelled'`; экспортируемый массив `SESSION_STATUSES` в этом порядке (источник опций select).
- `Session = { id: string; title: string; status: SessionStatus; startsAt: string /* ISO-8601 */ }`.
- `CreateSessionInput = { title: string /* уже trimmed */; startsAt: string /* ISO-8601 */ }`.

**HTTP (mock MSW):**
| Операция | Запрос | Успех | Ошибка |
|---|---|---|---|
| Список | `GET /api/sessions` | 200, `Session[]` (порядок не гарантирован) | 500 |
| Создание | `POST /api/sessions`, body `CreateSessionInput` | 201, созданный `Session` со `status: 'scheduled'` и новым `id` | 500 |

**API-граница (`src/sessions/api.ts`):** `fetchSessions(signal?): Promise<Session[]>`, `createSession(input): Promise<Session>`. Бросает `Error` при `!response.ok` или сетевой ошибке. URL строится как `new URL('/api/sessions', window.location.origin)` — абсолютный URL нужен, чтобы `fetch` работал и в браузере, и в jsdom. Компоненты импортируют только этот модуль, никогда — `src/mocks/*` (AC19).

**Валидация (`src/sessions/validation.ts`):** чистые функции
- `validateTitle(raw: string): string | null` — `trim()`, длина 3..80 включительно, иначе текст ошибки.
- `validateStartsAt(localValue: string, now: number): string | null` — пусто → ошибка; `new Date(localValue).getTime()` (значение `datetime-local` интерпретируется в локальном поясе) должно быть `> now`, иначе ошибка.

## 4. Шаги

### Шаг 1. Зависимости и тестовый инструментарий
Файлы: `package.json`, `package-lock.json`, `public/mockServiceWorker.js` (сгенерированный), `vite.config.ts`.
- Установить dev-зависимости: `npm install -D msw vitest jsdom @testing-library/react @testing-library/dom` (`@testing-library/dom` — обязательная peer-зависимость `@testing-library/react`, не дополнительная библиотека).
- Сгенерировать worker: `npx msw init public --save` (создаёт `public/mockServiceWorker.js` и поле `msw.workerDirectory` в `package.json`).
- В `package.json` добавить скрипт `"test": "vitest run"`.
- В `vite.config.ts` добавить секцию `test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] }` и ссылку на типы `/// <reference types="vitest/config" />`. Остальной конфиг (devtools, react plugin) не менять.

Зависит от: —. Можно параллельно с шагом 2.

### Шаг 2. Типы и валидация
Файлы (новые): `src/sessions/types.ts`, `src/sessions/validation.ts`.
- По контракту раздела 3. Тексты ошибок — из Q18.

Зависит от: —.

### Шаг 3. API-граница
Файл (новый): `src/sessions/api.ts`.
- `fetchSessions` — `GET`, поддержка `AbortSignal` (для отмены при размонтировании / двойном эффекте StrictMode).
- `createSession` — `POST` с `Content-Type: application/json`, тело `CreateSessionInput`.

Зависит от: шаг 2 (типы).

### Шаг 4. MSW-mock и запуск в dev
Файлы (новые): `src/mocks/handlers.ts`, `src/mocks/browser.ts`; изменить `src/main.tsx`.
- `handlers.ts`:
  - Модульное in-memory хранилище; seed из 5 сессий, содержащий все три статуса, **намеренно не отсортированный** по `startsAt` (для AC3). Даты считаются относительно текущего момента при инициализации (scheduled — в будущем, completed — в прошлом), чтобы данные не устаревали.
  - Экспорт `resetMockSessions()` — восстанавливает seed (для изоляции тестов).
  - `GET` и `POST` по контракту раздела 3; `POST` присваивает `id` через `crypto.randomUUID()` и `status: 'scheduled'`, добавляет в хранилище.
  - Перед ответом `await delay()` из MSW (в браузере — реалистичная задержка, делает загрузку и «Creating…» видимыми; в Node — без задержки).
  - Q17: однократные ошибки по `?mockError=list|create`; доступ к `location` через `globalThis.location?.search`, чтобы handlers работали и в Node.
- `browser.ts`: `setupWorker(...handlers)`.
- `main.tsx`: перед `createRoot(...).render` в режиме `import.meta.env.DEV` динамически импортировать `./mocks/browser` и `await worker.start({ onUnhandledRequest: 'bypass' })`. В production-сборке mock не включается (бэкенда нет — см. раздел 7).

Зависит от: шаги 1, 2.

### Шаг 5. UI
Файлы: новые `src/sessions/SessionsWorkspace.tsx`, `src/sessions/CreateSessionForm.tsx`; изменить `src/App.tsx`, `src/App.css`.
- `SessionsWorkspace.tsx` — владелец состояния:
  - `loadState: 'loading' | 'error' | 'success'`, `sessions: Session[]`, `filter: 'all' | SessionStatus`, `isFormOpen: boolean`.
  - `load()` — ставит `loading`, вызывает `fetchSessions`; на ошибку → `error`. Вызывается в `useEffect` при монтировании (с `AbortController`, отмена в cleanup) и кнопкой `Retry` (AC8, AC9).
  - Рендер по состоянию: `loading` → текст загрузки (AC1); `error` → сообщение с `role="alert"` и кнопка `Retry` (AC8); `success` → select фильтра (`<label>` `Status`, опции `All` + `SESSION_STATUSES`, AC4) и список.
  - Видимый список = фильтр на клиенте (Q12) + сортировка копии по `startsAt` по возрастанию (AC3, AC5); пустой результат → `No sessions found.` (AC7).
  - Элемент списка: название, статус, `Intl.DateTimeFormat` от `startsAt` (AC2, Q7).
  - Кнопка `New session` открывает `CreateSessionForm` (AC10). Колбэк `onCreated(session)`: добавить сессию в `sessions`, `filter = 'all'`, закрыть форму (AC17, D4).
- `CreateSessionForm.tsx`:
  - Поля: `<input>` `Title` и `<input type="datetime-local">` `Start date and time`, оба с `<label>`; ошибки полей связаны через `aria-describedby` (нужно и для поиска в тестах).
  - `onSubmit`: `preventDefault`; если уже идёт отправка — выход (guard через `useRef`, чтобы блокировать быстрый второй клик/Enter до перерендера, AC16); `validateTitle` / `validateStartsAt(value, Date.now())` — при ошибках показать и не отправлять (AC11–AC15); иначе `submitting = true`, кнопка `disabled` с текстом `Creating…`, вызов `createSession({ title: trimmed, startsAt: new Date(value).toISOString() })`.
  - Успех → `onCreated(session)`. Ошибка → `role="alert"` сообщение в форме, значения полей сохраняются, `submitting = false` (AC18).
- `App.tsx`: рендерит только `<SessionsWorkspace />` (Q13).
- `App.css`: заменить шаблонные стили минимальными для workspace (вертикальная раскладка, отступы). Визуальная полировка вне скоупа.

Зависит от: шаги 2, 3. (Ручная проверка в браузере требует шаг 4.)

### Шаг 6. Тесты
Файлы (новые): `src/test/server.ts`, `src/test/setup.ts`, `src/sessions/SessionsWorkspace.test.tsx`.
- `server.ts`: `setupServer(...handlers)` из `msw/node`.
- `setup.ts`: `beforeAll(server.listen({ onUnhandledRequest: 'error' }))`; `afterEach` — `cleanup()` из RTL (globals Vitest не включаем, поэтому явно), `server.resetHandlers()`, `resetMockSessions()`; `afterAll(server.close())`. Импорты `beforeAll`/`afterEach`/`afterAll` — из `vitest`.
- **Обязательные поведенческие тесты** (рендер `<App />`, взаимодействие через `fireEvent` из `@testing-library/react`, поиск по ролям/labels):
  1. *Фильтрация (AC4–AC6):* дождаться списка → в select выбрать `completed` → видны только completed-сессии → выбрать `All` → видны все.
  2. *Успешное создание (AC17):* дождаться списка → выбрать `completed` → `New session` → ввести название с пробелами по краям и `datetime-local` значение «сейчас + 1 день» (форматировать локально `YYYY-MM-DDTHH:mm`) → `Create session` → новая сессия с trimmed-названием и статусом `scheduled` в списке, select = `All`.
- Тесты не требуют установки `@testing-library/user-event` или `jest-dom` — проверки через `expect(...).toBeNull()/not.toBeNull()` и тексты.

Зависит от: шаги 1, 4, 5.

### Шаг 7. Проверка
См. раздел 6.

**Порядок:** 1 ∥ 2 → 3 → 4 ∥ 5 → 6 → 7.

## 5. Сопоставление критериев приёмки

| AC | Шаг / файл |
|---|---|
| AC1, AC8, AC9 | 5 — `SessionsWorkspace.tsx`; ручная проверка через `?mockError=list` |
| AC2, AC3, AC7 | 5 — `SessionsWorkspace.tsx`; seed из шага 4 |
| AC4–AC6 | 5; тест 1 |
| AC10–AC16 | 5 — `CreateSessionForm.tsx`, 2 — `validation.ts` |
| AC17 | 5; тест 2 |
| AC18 | 5; ручная проверка через `?mockError=create` |
| AC19 | 3, 4 — `api.ts`, `src/mocks/*` |
| AC20 | 5 — тексты Q18 |
| AC21 | 1, 6 |
| AC22 | 4, 7 |

## 6. Команды проверки

Существующие: `npm run lint`, `npm run build`, `npm run dev`. Добавляется шагом 1 (D6): `npm test`.

1. `npm run lint` — без ошибок.
2. `npm run build` — `tsc -b` и сборка проходят (тестовые файлы в `src/` тоже проверяются `tsc`).
3. `npm test` — оба обязательных теста проходят.
4. `npm run dev` → браузер: список (AC2/AC3) → фильтр (AC5/AC6) → создание из фильтра `completed` (AC17); затем `/?mockError=list` → `Retry` (AC9); `/?mockError=create` → ошибка, данные сохранены, повторная отправка (AC18). Записать фактическое наблюдение.

## 7. Риски и ограничения

- **Типы `msw/node` в `tsc -b`:** `tsconfig.app.json` имеет `types: ["vite/client"]`. Если `npm run build` упадёт на типах тестовых файлов (`src/test/*`, `*.test.tsx`), минимальная правка — исключить их из `tsconfig.app.json` через `exclude` (тесты по-прежнему компилирует Vitest). Применять только при фактической ошибке и отметить в отчёте.
- **Production/preview без данных:** mock включается только в dev (`import.meta.env.DEV`); `npm run preview` покажет ошибку загрузки — ожидаемо, бэкенд вне скоупа.
- **StrictMode** вызывает эффект дважды в dev — отмена через `AbortController` в cleanup предотвращает гонку состояний.
- Откат не требуется: изменения локальны и выполняются в рабочей ветке.

## 8. Дополнительные тесты (необязательные, по риску)

Не входят в обязательный объём (TASK.md: «at least one»); рассмотреть в `test-generator`, если останется время:
- граничные значения названия (2/3/80/81 символ после trim) и дата в прошлом — unit-тесты `validation.ts`;
- ошибка списка + `Retry` (AC8–AC9) через `server.use(http.get(..., () => new HttpResponse(null, { status: 500 })))`;
- ошибка создания с сохранением полей (AC18);
- один POST при двойном клике (AC16).
