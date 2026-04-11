/**
 * Unit and Property-Based Tests for To-Do List pure functions
 *
 * Property 4: To-Do List add increases length by exactly 1
 * Property 5: To-Do List toggle is idempotent over two applications
 * Property 6: To-Do List delete removes exactly the target item
 *
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9
 *
 * Run with: node tests/todo.test.js
 */

'use strict';

const assert = require('assert');

// ---------------------------------------------------------------------------
// Pure functions inlined from app.js (no DOM dependency)
// ---------------------------------------------------------------------------

function addTask(tasks, text) {
  if (text.trim() === '') return tasks;
  return [...tasks, { id: Date.now().toString(), text, done: false }];
}

function toggleTask(tasks, id) {
  return tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
}

function deleteTask(tasks, id) {
  return tasks.filter(t => t.id !== id);
}

function editTask(tasks, id, newText) {
  if (newText.trim() === '') return tasks;
  return tasks.map(t => t.id === id ? { ...t, text: newText } : t);
}

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

function randomString(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function randomNonEmptyString() {
  return randomString(Math.floor(Math.random() * 20) + 1).trim() || 'x';
}

function makeTask(overrides = {}) {
  return {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    text: randomNonEmptyString(),
    done: Math.random() < 0.5,
    ...overrides,
  };
}

function randomTaskArray(maxLen = 10) {
  const len = Math.floor(Math.random() * (maxLen + 1));
  return Array.from({ length: len }, makeTask);
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

// ---------------------------------------------------------------------------
// Unit tests — addTask
// Validates: Requirements 3.1, 3.2
// ---------------------------------------------------------------------------
console.log('\naddTask — unit tests');

test('adds a task to an empty list', () => {
  const result = addTask([], 'Buy milk');
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].text, 'Buy milk');
  assert.strictEqual(result[0].done, false);
  assert.ok(typeof result[0].id === 'string' && result[0].id.length > 0);
});

test('adds a task to a non-empty list', () => {
  const initial = [makeTask({ id: '1' })];
  const result = addTask(initial, 'New task');
  assert.strictEqual(result.length, 2);
  assert.strictEqual(result[1].text, 'New task');
});

test('rejects empty string', () => {
  const tasks = [makeTask()];
  const result = addTask(tasks, '');
  assert.strictEqual(result, tasks); // same reference — no mutation
});

test('rejects whitespace-only string', () => {
  const tasks = [makeTask()];
  const result = addTask(tasks, '   ');
  assert.strictEqual(result, tasks);
});

test('does not mutate the original array', () => {
  const original = [makeTask()];
  const copy = [...original];
  addTask(original, 'New');
  assert.strictEqual(original.length, copy.length);
});

// ---------------------------------------------------------------------------
// Unit tests — toggleTask
// Validates: Requirements 3.3
// ---------------------------------------------------------------------------
console.log('\ntoggleTask — unit tests');

test('toggles done from false to true', () => {
  const task = makeTask({ id: 'a', done: false });
  const result = toggleTask([task], 'a');
  assert.strictEqual(result[0].done, true);
});

test('toggles done from true to false', () => {
  const task = makeTask({ id: 'a', done: true });
  const result = toggleTask([task], 'a');
  assert.strictEqual(result[0].done, false);
});

test('only toggles the targeted task', () => {
  const t1 = makeTask({ id: '1', done: false });
  const t2 = makeTask({ id: '2', done: false });
  const result = toggleTask([t1, t2], '1');
  assert.strictEqual(result[0].done, true);
  assert.strictEqual(result[1].done, false);
});

// ---------------------------------------------------------------------------
// Unit tests — deleteTask
// Validates: Requirements 3.7
// ---------------------------------------------------------------------------
console.log('\ndeleteTask — unit tests');

test('removes the task with the given id', () => {
  const t1 = makeTask({ id: '1' });
  const t2 = makeTask({ id: '2' });
  const result = deleteTask([t1, t2], '1');
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].id, '2');
});

test('returns empty array when last task is deleted', () => {
  const t = makeTask({ id: 'x' });
  const result = deleteTask([t], 'x');
  assert.strictEqual(result.length, 0);
});

test('no-op when id does not exist', () => {
  const tasks = [makeTask({ id: '1' })];
  const result = deleteTask(tasks, 'nonexistent');
  assert.strictEqual(result.length, 1);
});

// ---------------------------------------------------------------------------
// Unit tests — editTask
// Validates: Requirements 3.4, 3.5, 3.6
// ---------------------------------------------------------------------------
console.log('\neditTask — unit tests');

test('updates the text of the target task', () => {
  const t = makeTask({ id: '1', text: 'Old text' });
  const result = editTask([t], '1', 'New text');
  assert.strictEqual(result[0].text, 'New text');
});

test('rejects empty new text', () => {
  const tasks = [makeTask({ id: '1', text: 'Keep me' })];
  const result = editTask(tasks, '1', '');
  assert.strictEqual(result, tasks);
  assert.strictEqual(result[0].text, 'Keep me');
});

test('rejects whitespace-only new text', () => {
  const tasks = [makeTask({ id: '1', text: 'Keep me' })];
  const result = editTask(tasks, '1', '   ');
  assert.strictEqual(result, tasks);
});

test('does not affect other tasks', () => {
  const t1 = makeTask({ id: '1', text: 'First' });
  const t2 = makeTask({ id: '2', text: 'Second' });
  const result = editTask([t1, t2], '1', 'Updated');
  assert.strictEqual(result[0].text, 'Updated');
  assert.strictEqual(result[1].text, 'Second');
});

// ---------------------------------------------------------------------------
// Property 4: add increases length by exactly 1
// **Validates: Requirements 3.1**
// ---------------------------------------------------------------------------
console.log('\nProperty 4: add increases length by exactly 1');

test('property: addTask with valid text always increases length by 1', () => {
  for (let i = 0; i < 100; i++) {
    const tasks = randomTaskArray();
    const text = randomNonEmptyString();
    const result = addTask(tasks, text);
    assert.strictEqual(
      result.length,
      tasks.length + 1,
      `Expected length ${tasks.length + 1}, got ${result.length}`
    );
  }
});

test('property: addTask result contains the new text', () => {
  for (let i = 0; i < 100; i++) {
    const tasks = randomTaskArray();
    const text = randomNonEmptyString();
    const result = addTask(tasks, text);
    assert.ok(
      result.some(t => t.text === text),
      `New task with text "${text}" not found in result`
    );
  }
});

test('property: addTask with empty/whitespace text never changes the array', () => {
  const empties = ['', ' ', '   ', '\t', '\n'];
  for (const empty of empties) {
    const tasks = randomTaskArray();
    const result = addTask(tasks, empty);
    assert.strictEqual(result, tasks, `Expected same reference for empty text "${JSON.stringify(empty)}"`);
  }
});

// ---------------------------------------------------------------------------
// Property 5: toggle is idempotent over two applications
// **Validates: Requirements 3.3**
// ---------------------------------------------------------------------------
console.log('\nProperty 5: toggle idempotent over two applications');

test('property: double-toggle restores original done state', () => {
  for (let i = 0; i < 100; i++) {
    const task = makeTask({ id: 'target' });
    const tasks = [task, ...randomTaskArray(5)];
    const once = toggleTask(tasks, 'target');
    const twice = toggleTask(once, 'target');
    assert.strictEqual(
      twice.find(t => t.id === 'target').done,
      task.done,
      `Double-toggle did not restore original done=${task.done}`
    );
  }
});

// ---------------------------------------------------------------------------
// Property 6: delete removes exactly the target item
// **Validates: Requirements 3.7**
// ---------------------------------------------------------------------------
console.log('\nProperty 6: delete removes exactly the target item');

test('property: deleted id is absent from result', () => {
  for (let i = 0; i < 100; i++) {
    const target = makeTask({ id: 'del-target' });
    const others = randomTaskArray(9);
    const tasks = [...others, target];
    const result = deleteTask(tasks, 'del-target');
    assert.ok(
      !result.some(t => t.id === 'del-target'),
      'Deleted task still present in result'
    );
  }
});

test('property: all other tasks are preserved after delete', () => {
  for (let i = 0; i < 100; i++) {
    const target = makeTask({ id: 'del-target' });
    const others = randomTaskArray(9);
    const tasks = [...others, target];
    const result = deleteTask(tasks, 'del-target');
    assert.strictEqual(
      result.length,
      others.length,
      `Expected ${others.length} remaining tasks, got ${result.length}`
    );
    others.forEach(o => {
      assert.ok(result.some(t => t.id === o.id), `Task ${o.id} was unexpectedly removed`);
    });
  }
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
