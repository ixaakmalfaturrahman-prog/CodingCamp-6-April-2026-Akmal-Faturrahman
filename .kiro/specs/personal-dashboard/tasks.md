# Implementation Plan: Personal Dashboard

## Overview

Build a single-page personal dashboard as three files: `index.html`, `style.css`, and `app.js`. All logic lives in `app.js` organized by widget section. Data persists via `localStorage`. No build tools or frameworks required.

## Tasks

- [x] 1. Create project files and base HTML structure
  - Create `index.html` with semantic markup for all four widget sections: greeting, focus timer, to-do list, and quick links
  - Link `style.css` and `app.js` in the HTML
  - Create empty `style.css` and `app.js` placeholder files
  - _Requirements: 6.1_

- [ ] 2. Implement storage layer
  - [x] 2.1 Write the `load` and `save` functions in `app.js`
    - Use `KEYS = { todos: 'pd_todos', links: 'pd_links' }`
    - `load` must return `[]` on missing key or JSON parse error
    - `save` must serialize to JSON and write to `localStorage`
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 2.2 Write property test for localStorage round-trip (Property 7 & 8)
    - **Property 7: Task list localStorage round-trip**
    - **Property 8: Link list localStorage round-trip**
    - **Validates: Requirements 5.1, 5.2**
    - Write as a standalone `tests/storage.test.js` using plain JS assertions (no framework)

  - [ ]* 2.3 Write edge case test for empty/corrupt localStorage
    - **Edge Case: Empty or corrupt localStorage initializes to empty state**
    - **Validates: Requirements 5.3**

- [ ] 3. Implement greeting widget
  - [x] 3.1 Write `initGreeting()` in `app.js`
    - Read `new Date()` and derive greeting string from `getHours()`
    - Format time as `HH:MM` using `padStart(2, '0')`
    - Format date using `toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })`
    - Update DOM elements for time, date, and greeting message
    - Call `setInterval` every 60 000ms to refresh
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 3.2 Write property test for greeting coverage (Property 1)
    - **Property 1: Greeting message covers all 24 hours**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - Extract `getGreeting(hour)` as a pure function and assert it returns a defined string for every integer in [0, 23] with no gaps or overlaps

- [ ] 4. Implement focus timer
  - [x] 4.1 Write `initTimer()` in `app.js`
    - Internal state: `{ remaining: 1500, intervalId: null, state: 'idle' }`
    - Implement `start`, `stop`, and `reset` controls matching the state machine in the design
    - On each tick decrement `remaining`; when `remaining === 0` clear interval, set state to `idle`, add `.timer-done` class
    - Format display as `MM:SS`
    - Wire start/stop/reset button click handlers
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [ ]* 4.2 Write property test for timer remaining never negative (Property 2)
    - **Property 2: Focus Timer remaining time never goes negative**
    - **Validates: Requirements 2.6**
    - Simulate arbitrary tick sequences and assert `remaining >= 0` always holds

  - [ ]* 4.3 Write property test for timer tick count invariant (Property 3)
    - **Property 3: Focus Timer tick count invariant**
    - **Validates: Requirements 2.3, 2.6**
    - After N ticks from a fresh timer assert `remaining === Math.max(0, 1500 - N)`

- [x] 5. Checkpoint — Ensure greeting and timer work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement to-do list
  - [x] 6.1 Write `initTodo()` in `app.js`
    - Load initial tasks from `localStorage` via `load(KEYS.todos)`
    - Implement `addTask(text)`: guard `text.trim() === ''`, push `{ id: Date.now().toString(), text, done: false }`, re-render, persist
    - Implement `toggleTask(id)`: flip `done`, re-render, persist
    - Implement `deleteTask(id)`: filter by id, re-render, persist
    - Implement `editTask(id, newText)`: guard empty label, replace text in-place, re-render, persist
    - Wire form submit and per-task button click handlers
    - Apply visual distinction (line-through + muted color) for completed tasks
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ]* 6.2 Write property test for add increases length by 1 (Property 4)
    - **Property 4: To-Do List add increases length by exactly 1**
    - **Validates: Requirements 3.1**

  - [ ]* 6.3 Write property test for toggle idempotence (Property 5)
    - **Property 5: To-Do List toggle is idempotent over two applications**
    - **Validates: Requirements 3.3**

  - [ ]* 6.4 Write property test for delete removes only target (Property 6)
    - **Property 6: To-Do List delete removes exactly the target item**
    - **Validates: Requirements 3.7**

- [ ] 7. Implement quick links
  - [x] 7.1 Write `initLinks()` in `app.js`
    - Load initial links from `localStorage` via `load(KEYS.links)`
    - Implement `addLink(label, url)`: guard both fields non-empty, push `{ id: Date.now().toString(), label, url }`, re-render, persist
    - Implement `deleteLink(id)`: filter by id, re-render, persist
    - Render each link as a button that calls `window.open(url, '_blank', 'noopener,noreferrer')`
    - Wire form submit and per-link delete button handlers
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 8. Checkpoint — Ensure all widget logic and persistence work correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Write CSS layout and visual styles
  - [x] 9.1 Implement base styles and CSS Grid layout
    - System font stack, light background `#f5f5f5`, white cards, dark text `#1a1a1a`
    - Two-column grid on wide screens; `@media (max-width: 768px)` single-column reflow
    - Consistent card padding, border-radius, and box-shadow for each widget
    - _Requirements: 6.2, 6.3, 6.4, 6.5_

  - [x] 9.2 Add widget-specific styles
    - Completed task: `text-decoration: line-through` + muted color
    - `.timer-done` class: colored border or background flash
    - Quick link buttons: clear clickable affordance
    - _Requirements: 2.6, 3.3, 6.2_

- [x] 10. Wire up `DOMContentLoaded` init block and final integration
  - Add `init` block at the bottom of `app.js` that calls `initGreeting()`, `initTimer()`, `initTodo()`, `initLinks()` on `DOMContentLoaded`
  - Verify all widgets render correctly on page load with and without existing `localStorage` data
  - _Requirements: 5.2, 5.3, 6.1_

- [x] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Feature: Todo Time Columns

- [ ] 12. Update Task data model and pure functions
  - [ ] 12.1 Add optional `time` field to Task model and update `addTask` and `editTask`
    - Extend `addTask(tasks, text, time = undefined)` to accept optional `time` parameter
    - Extend `editTask(tasks, id, newText, newTime = undefined)` to accept optional `newTime` parameter
    - Both functions remain pure and return new arrays; passing `time = ''` or `undefined` stores no time
    - _Requirements: 7.2, 7.8, 7.9_

  - [ ] 12.2 Implement `getTaskColumn(time)` pure function
    - Returns `'morning'` for 03:00–12:00 (minutes 180–720)
    - Returns `'afternoon'` for 12:01–18:00 (minutes 721–1080)
    - Returns `'evening'` for 18:01–02:59 wrapping past midnight (minutes 1081–1439 and 0–179)
    - Returns `'unscheduled'` for any falsy value (undefined, null, empty string)
    - _Requirements: 7.3, 7.4, 7.5, 7.6, 7.12_

  - [ ]* 12.3 Write property test for `getTaskColumn` exhaustiveness (Property 9)
    - **Property 9: Column classification is exhaustive and correct**
    - **Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.12**
    - Iterate all 1440 valid HH:MM values and assert each maps to exactly one of `'morning'`, `'afternoon'`, `'evening'`
    - Assert falsy inputs (`undefined`, `null`, `''`) return `'unscheduled'`
    - Write as additions to `tests/todo.test.js`

  - [ ]* 12.4 Write property test for Task with time field round-trip (Property 10)
    - **Property 10: Task with time field survives localStorage round-trip**
    - **Validates: Requirements 7.2, 7.10, 7.11**
    - Generate task arrays with mixed `time` values (set, empty string, undefined/absent) and assert `load` after `save` returns structurally equivalent arrays with all `time` values preserved

- [ ] 13. Update HTML structure for time columns
  - Replace `<ul id="todo-list">` with the four-section column layout inside `#widget-todo`
  - Add `<input id="todo-time" type="time" />` to `#todo-form` between the text input and submit button
  - Add `.todo-columns` div containing three `.todo-column` divs: `#col-morning`, `#col-afternoon`, `#col-evening`
  - Add `#todo-unscheduled` div below `.todo-columns` with its own `<ul class="col-list">`
  - Each column div has an `<h3 class="col-header">` and `<ul class="col-list">`
  - _Requirements: 7.1, 7.7_

- [ ] 14. Update CSS for three-column layout inside todo widget
  - Add `.todo-columns` grid: `grid-template-columns: 1fr 1fr 1fr`, `gap: 12px`, `margin-bottom: 16px`
  - Add `.todo-column` styles: `background: #111`, `border-radius: 8px`, `padding: 10px`
  - Add `.col-header` styles: `font-size: 0.85rem`, uppercase, letter-spacing, muted color `#9ca3af`
  - Add `@media (max-width: 768px)` rule to reflow `.todo-columns` to `grid-template-columns: 1fr`
  - Style `#todo-time` input to fit within the existing `#todo-form` flex layout
  - _Requirements: 7.7, 7.13_

- [ ] 15. Update `initTodo()` render logic for column distribution
  - Read `#todo-time` input value on form submit and pass to `addTask(tasks, text, time)`
  - Update `render()` to clear all four `<ul class="col-list">` elements before re-populating
  - For each task call `getTaskColumn(task.time)` and append the `<li>` to the matching column's `<ul>`
  - On edit prompt, pass current `task.time` as default and call `editTask(tasks, id, newText, newTime)`
  - Remove references to the old `#todo-list` element
  - _Requirements: 7.1, 7.3, 7.4, 7.5, 7.6, 7.8, 7.9, 7.10, 7.11, 7.12_

- [ ] 16. Final checkpoint — Ensure all todo time column tasks pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests are plain JS files in `tests/` — run directly in Node with `node tests/<file>.test.js`
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
