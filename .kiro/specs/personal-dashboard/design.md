# Design Document

## Overview

A single-page personal dashboard built with plain HTML, CSS, and Vanilla JavaScript. No build tools, no frameworks, no backend. The app loads directly in the browser and persists all state via `localStorage`. Four widgets are rendered in a responsive grid: Greeting, Focus Timer, To-Do List, and Quick Links.

---

## Architecture

### File Structure

```
personal-dashboard/
├── index.html       # Single HTML entry point, loads all widgets
├── style.css        # All styles, including responsive breakpoints
└── app.js           # All JavaScript logic, split into modules/sections
```

### Module Breakdown (inside `app.js`)

| Section | Responsibility |
|---|---|
| `storage.js` (inline) | Read/write JSON to `localStorage` |
| `greeting.js` (inline) | Time/date display and greeting logic |
| `timer.js` (inline) | Focus timer state machine |
| `todo.js` (inline) | Task CRUD and rendering |
| `links.js` (inline) | Quick links CRUD and rendering |
| `init` block | Bootstraps all widgets on `DOMContentLoaded` |

All sections live in a single `app.js` file, separated by clear comments. No module bundler is needed.

---

## Component Design

### Greeting Widget

- Reads `new Date()` on load and every 60 seconds via `setInterval`.
- Derives greeting string from `date.getHours()`:
  - 5–11 → "Good Morning"
  - 12–17 → "Good Afternoon"
  - 18–21 → "Good Evening"
  - 22–23, 0–4 → "Good Night"
- Formats time as `HH:MM` using `padStart(2, '0')`.
- Formats date using `toLocaleDateString('en-US', { weekday, year, month, day })`.

### Focus Timer

State machine with three states: `idle`, `running`, `paused`.

```
idle ──[start]──► running ──[stop]──► paused ──[start]──► running
 ▲                   │                                        │
 └──────[reset]──────┘◄──────────────[reset]─────────────────┘
                     │
               [reaches 00:00]
                     ▼
                  idle (notify)
```

- Internal state: `{ remaining: number (seconds), intervalId: number | null, state: 'idle'|'running'|'paused' }`
- `start`: sets `setInterval` at 1000ms, decrements `remaining` each tick.
- `stop`: clears interval, sets state to `paused`.
- `reset`: clears interval, sets `remaining = 1500`, state to `idle`.
- On `remaining === 0`: clears interval, sets state to `idle`, adds `.timer-done` CSS class for visual indicator.
- Display formatted as `MM:SS` via `Math.floor(remaining / 60)` and `remaining % 60`.

### To-Do List

- Data model: `Task[]` where `Task = { id: string, text: string, done: boolean }`.
- `id` generated via `Date.now().toString()`.
- Operations:
  - **Add**: push new Task, re-render, persist.
  - **Toggle**: flip `done`, re-render, persist.
  - **Edit**: replace `text` in-place, re-render, persist.
  - **Delete**: filter out by `id`, re-render, persist.
- Render: full list re-render on every mutation (simple, no virtual DOM needed at this scale).
- Empty label guard: `text.trim() === ''` → reject.

### Quick Links

- Data model: `Link[]` where `Link = { id: string, label: string, url: string }`.
- `id` generated via `Date.now().toString()`.
- Operations:
  - **Add**: validate both `label` and `url` non-empty, push, re-render, persist.
  - **Delete**: filter out by `id`, re-render, persist.
- Link buttons open via `window.open(url, '_blank', 'noopener,noreferrer')`.
- URL stored as-is; no normalization enforced (user is responsible for valid URLs).

### Storage Layer

```js
const KEYS = { todos: 'pd_todos', links: 'pd_links' };

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? [];
  } catch {
    return [];
  }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}
```

- Returns `[]` on missing key or parse error — satisfies the empty-state requirement.
- No migration logic needed for v1.

---

## Layout and Styling

- CSS Grid: two-column layout on wide screens, single-column below 768px via `@media`.
- Widget cards use consistent padding, border-radius, and a subtle box-shadow.
- Typography: system font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`).
- Color scheme: light background (`#f5f5f5`), white cards, dark text (`#1a1a1a`) for contrast.
- Completed tasks: `text-decoration: line-through` + muted color.
- Timer done state: `.timer-done` adds a colored border or background flash.

---

## Correctness Properties

### Property 1: Greeting message covers all 24 hours

For every integer hour H in [0, 23], `getGreeting(H)` returns exactly one of the four defined strings and no hour is left unhandled.

- Type: invariant / exhaustive coverage
- Rationale: the four time ranges must partition all 24 hours with no gaps or overlaps.

### Property 2: Focus Timer remaining time never goes negative

For any sequence of `tick()` calls on a running timer, `remaining >= 0` always holds.

- Type: invariant
- Rationale: the timer must clamp at 0 and stop, never produce a negative display value.

### Property 3: Focus Timer tick count invariant

After N `tick()` calls on a fresh timer (starting at 1500s), `remaining === max(0, 1500 - N)`.

- Type: metamorphic / model-based
- Rationale: verifies the countdown arithmetic is correct for arbitrary N.

### Property 4: To-Do List add increases length by exactly 1

For any valid (non-empty) task text T added to a list of length N, the resulting list has length N+1 and contains T.

- Type: invariant
- Rationale: add must not duplicate or drop items.

### Property 5: To-Do List toggle is idempotent over two applications

For any Task, `toggle(toggle(task)).done === task.done`.

- Type: idempotence
- Rationale: toggling completion twice must return to the original state.

### Property 6: To-Do List delete removes exactly the target item

After deleting a Task with id X from a list, the resulting list does not contain X and all other items are preserved.

- Type: invariant / metamorphic
- Rationale: delete must not affect unrelated tasks.

### Property 7: Task list localStorage round-trip

For any array of Tasks, `load(KEYS.todos)` after `save(KEYS.todos, tasks)` returns a structurally equivalent array.

- Type: round-trip
- Rationale: serialization/deserialization must be lossless for all valid task shapes.

### Property 8: Link list localStorage round-trip

For any array of Links, `load(KEYS.links)` after `save(KEYS.links, links)` returns a structurally equivalent array.

- Type: round-trip
- Rationale: same as Property 7, applied to the links data model.

### Edge Case: Empty or corrupt localStorage initializes to empty state

When `localStorage` contains no key or invalid JSON for `pd_todos` / `pd_links`, `load()` returns `[]` without throwing.

- Type: error condition / edge case
- Rationale: the app must be safe to open in a fresh browser with no prior data.

---

## Feature: Todo Time Columns

### Overview

Extends the To-Do List widget so each task can carry an optional `time` field (HH:MM). Tasks are then grouped into four buckets — Morning, Afternoon, Evening/Night, and Unscheduled — rendered as side-by-side columns inside the widget. All existing pure functions remain backward-compatible; legacy tasks without a `time` field fall into Unscheduled automatically.

---

### Data Model Change

```ts
// Before
type Task = { id: string; text: string; done: boolean }

// After
type Task = { id: string; text: string; done: boolean; time?: string }
// time is HH:MM (e.g. "09:30"), undefined/null/'' means unscheduled
```

`addTask` and `editTask` gain an optional `time` parameter:

```js
function addTask(tasks, text, time = undefined)
function editTask(tasks, id, newText, newTime = undefined)
```

Both remain pure and return new arrays. Passing `time = ''` or `time = undefined` stores no time (unscheduled).

---

### Column Classification Logic

A single pure function `getTaskColumn(time)` maps an HH:MM string (or falsy value) to one of four string literals:

```
'morning'   → 03:00 – 12:00  (inclusive)
'afternoon' → 12:01 – 18:00  (inclusive)
'evening'   → 18:01 – 02:59  (wraps past midnight: 18:01–23:59 and 00:00–02:59)
'unscheduled' → no time / empty / null / undefined
```

Implementation sketch:

```js
function getTaskColumn(time) {
  if (!time) return 'unscheduled';
  const [h, m] = time.split(':').map(Number);
  const minutes = h * 60 + m;
  if (minutes >= 180 && minutes <= 720) return 'morning';    // 03:00–12:00
  if (minutes >= 721 && minutes <= 1080) return 'afternoon'; // 12:01–18:00
  // evening: 18:01–23:59 (1081–1439) and 00:00–02:59 (0–179)
  return 'evening';
}
```

The four ranges are exhaustive and non-overlapping across all 1440 valid minute values.

---

### HTML Structure

The `<ul id="todo-list">` is replaced by a column layout inside `#widget-todo`:

```html
<section class="widget" id="widget-todo">
  <h2>To-Do List</h2>
  <form id="todo-form">
    <input id="todo-input" type="text" placeholder="Add a task..." autocomplete="off" />
    <input id="todo-time" type="time" />
    <button type="submit">Add</button>
  </form>

  <div class="todo-columns">
    <div class="todo-column" id="col-morning">
      <h3 class="col-header">Morning</h3>
      <ul class="col-list"></ul>
    </div>
    <div class="todo-column" id="col-afternoon">
      <h3 class="col-header">Afternoon</h3>
      <ul class="col-list"></ul>
    </div>
    <div class="todo-column" id="col-evening">
      <h3 class="col-header">Evening / Night</h3>
      <ul class="col-list"></ul>
    </div>
  </div>

  <div id="todo-unscheduled">
    <h3 class="col-header">Unscheduled</h3>
    <ul class="col-list"></ul>
  </div>
</section>
```

---

### CSS Layout

```css
/* Three-column layout inside the todo widget */
.todo-columns {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  margin-bottom: 16px;
}

.todo-column {
  background: #111;
  border-radius: 8px;
  padding: 10px;
}

.col-header {
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #9ca3af;
  margin-bottom: 8px;
}

/* Responsive: stack columns on small screens */
@media (max-width: 768px) {
  .todo-columns {
    grid-template-columns: 1fr;
  }
}
```

The `#todo-unscheduled` section sits below the three columns and uses the same `.col-header` / `.col-list` styles.

---

### Render Logic Change

`initTodo()` is updated to:

1. Read the `#todo-time` input value on form submit.
2. Pass `time` to `addTask(tasks, text, time)`.
3. On `render()`, call `getTaskColumn(task.time)` for each task and append the `<li>` to the matching column's `<ul>`.
4. On edit, show the current `task.time` in the prompt (or a dedicated time input) and call `editTask(tasks, id, newText, newTime)`.

The render function clears all four `<ul>` elements before re-populating, keeping the same full-re-render strategy already in use.

---

### Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

#### Property 9: Column classification is exhaustive and correct

*For any* HH:MM time string drawn from the full range of valid times (00:00–23:59), `getTaskColumn(time)` returns exactly one of `'morning'`, `'afternoon'`, or `'evening'`, and the returned value matches the boundary rules: morning for 03:00–12:00, afternoon for 12:01–18:00, evening for 18:01–02:59 (wrapping). For any falsy value (undefined, null, empty string), `getTaskColumn` returns `'unscheduled'`.

**Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.12**

#### Property 10: Task with time field survives localStorage round-trip

*For any* array of tasks where each task may or may not have a `time` field, `load(KEYS.todos)` after `save(KEYS.todos, tasks)` returns a structurally equivalent array with all `time` values (including `undefined` serialized as absent) preserved.

**Validates: Requirements 7.2, 7.10, 7.11**

#### Property 11: editTask correctly updates the time field

*For any* task list and any target task id, calling `editTask(tasks, id, newText, newTime)` with a valid `newTime` (or `undefined` to clear) returns a new array where the target task has `time === newTime` and all other tasks are unchanged.

**Validates: Requirements 7.8, 7.9**
