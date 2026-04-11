/**
 * Property-Based Tests for localStorage round-trip
 *
 * Property 7: Task list localStorage round-trip
 * Property 8: Link list localStorage round-trip
 *
 * Validates: Requirements 5.1, 5.2
 *
 * Run with: node tests/storage.test.js
 */

'use strict';

const assert = require('assert');

// ---------------------------------------------------------------------------
// Mock localStorage (Node.js doesn't have it natively)
// ---------------------------------------------------------------------------
const localStorageMock = (() => {
  let store = {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem(key, value) {
      store[key] = String(value);
    },
    removeItem(key) {
      delete store[key];
    },
    clear() {
      store = {};
    },
  };
})();

global.localStorage = localStorageMock;

// ---------------------------------------------------------------------------
// Storage layer (inlined from design.md)
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Generators for random test data
// ---------------------------------------------------------------------------
function randomString(length = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !@#$%';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function randomId() {
  return Date.now().toString() + Math.floor(Math.random() * 1e9).toString();
}

function randomTask() {
  return {
    id: randomId(),
    text: randomString(Math.floor(Math.random() * 40) + 1),
    done: Math.random() < 0.5,
  };
}

function randomLink() {
  return {
    id: randomId(),
    label: randomString(Math.floor(Math.random() * 20) + 1),
    url: `https://${randomString(6)}.example.com/${randomString(4)}`,
  };
}

function randomTaskArray(maxLen = 20) {
  const len = Math.floor(Math.random() * (maxLen + 1));
  return Array.from({ length: len }, randomTask);
}

function randomLinkArray(maxLen = 20) {
  const len = Math.floor(Math.random() * (maxLen + 1));
  return Array.from({ length: len }, randomLink);
}

// ---------------------------------------------------------------------------
// Deep structural equality helper
// ---------------------------------------------------------------------------
function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEqual(item, b[i]));
  }
  if (typeof a === 'object' && a !== null && b !== null) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every(k => deepEqual(a[k], b[k]));
  }
  return false;
}

// ---------------------------------------------------------------------------
// Test runner helpers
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
// Property 7: Task list localStorage round-trip
// Validates: Requirements 5.1, 5.2
// ---------------------------------------------------------------------------
console.log('\nProperty 7: Task list localStorage round-trip');

// Fixed edge cases
test('empty task array round-trips correctly', () => {
  localStorage.clear();
  save(KEYS.todos, []);
  const result = load(KEYS.todos);
  assert.ok(deepEqual(result, []), `Expected [], got ${JSON.stringify(result)}`);
});

test('single task round-trips correctly', () => {
  localStorage.clear();
  const tasks = [{ id: '1', text: 'Buy milk', done: false }];
  save(KEYS.todos, tasks);
  const result = load(KEYS.todos);
  assert.ok(deepEqual(result, tasks), `Round-trip mismatch:\n  in:  ${JSON.stringify(tasks)}\n  out: ${JSON.stringify(result)}`);
});

test('task with done=true round-trips correctly', () => {
  localStorage.clear();
  const tasks = [{ id: '2', text: 'Done task', done: true }];
  save(KEYS.todos, tasks);
  const result = load(KEYS.todos);
  assert.ok(deepEqual(result, tasks), `Round-trip mismatch`);
});

test('task with special characters in text round-trips correctly', () => {
  localStorage.clear();
  const tasks = [{ id: '3', text: 'Buy "milk" & eggs <today>', done: false }];
  save(KEYS.todos, tasks);
  const result = load(KEYS.todos);
  assert.ok(deepEqual(result, tasks), `Round-trip mismatch for special chars`);
});

// Property-based: 50 random task arrays
test('property: 50 random task arrays all round-trip correctly', () => {
  for (let i = 0; i < 50; i++) {
    localStorage.clear();
    const tasks = randomTaskArray();
    save(KEYS.todos, tasks);
    const result = load(KEYS.todos);
    assert.ok(
      deepEqual(result, tasks),
      `Round-trip failed on iteration ${i}:\n  in:  ${JSON.stringify(tasks)}\n  out: ${JSON.stringify(result)}`
    );
  }
});

test('property: round-trip preserves array length for tasks', () => {
  for (let i = 0; i < 30; i++) {
    localStorage.clear();
    const tasks = randomTaskArray();
    save(KEYS.todos, tasks);
    const result = load(KEYS.todos);
    assert.strictEqual(
      result.length,
      tasks.length,
      `Length mismatch: expected ${tasks.length}, got ${result.length}`
    );
  }
});

test('property: round-trip preserves id, text, done fields for each task', () => {
  for (let i = 0; i < 30; i++) {
    localStorage.clear();
    const tasks = randomTaskArray(10);
    save(KEYS.todos, tasks);
    const result = load(KEYS.todos);
    tasks.forEach((task, idx) => {
      assert.strictEqual(result[idx].id, task.id, `id mismatch at index ${idx}`);
      assert.strictEqual(result[idx].text, task.text, `text mismatch at index ${idx}`);
      assert.strictEqual(result[idx].done, task.done, `done mismatch at index ${idx}`);
    });
  }
});

test('property: saving to KEYS.todos does not affect KEYS.links', () => {
  localStorage.clear();
  const links = [{ id: 'L1', label: 'Google', url: 'https://google.com' }];
  save(KEYS.links, links);
  const tasks = randomTaskArray(5);
  save(KEYS.todos, tasks);
  const linksAfter = load(KEYS.links);
  assert.ok(deepEqual(linksAfter, links), 'Saving tasks should not overwrite links');
});

// ---------------------------------------------------------------------------
// Property 8: Link list localStorage round-trip
// Validates: Requirements 5.1, 5.2
// ---------------------------------------------------------------------------
console.log('\nProperty 8: Link list localStorage round-trip');

test('empty link array round-trips correctly', () => {
  localStorage.clear();
  save(KEYS.links, []);
  const result = load(KEYS.links);
  assert.ok(deepEqual(result, []), `Expected [], got ${JSON.stringify(result)}`);
});

test('single link round-trips correctly', () => {
  localStorage.clear();
  const links = [{ id: '1', label: 'GitHub', url: 'https://github.com' }];
  save(KEYS.links, links);
  const result = load(KEYS.links);
  assert.ok(deepEqual(result, links), `Round-trip mismatch:\n  in:  ${JSON.stringify(links)}\n  out: ${JSON.stringify(result)}`);
});

test('link with special characters in label round-trips correctly', () => {
  localStorage.clear();
  const links = [{ id: '2', label: 'My "Site" & More', url: 'https://example.com/path?q=1' }];
  save(KEYS.links, links);
  const result = load(KEYS.links);
  assert.ok(deepEqual(result, links), `Round-trip mismatch for special chars`);
});

// Property-based: 50 random link arrays
test('property: 50 random link arrays all round-trip correctly', () => {
  for (let i = 0; i < 50; i++) {
    localStorage.clear();
    const links = randomLinkArray();
    save(KEYS.links, links);
    const result = load(KEYS.links);
    assert.ok(
      deepEqual(result, links),
      `Round-trip failed on iteration ${i}:\n  in:  ${JSON.stringify(links)}\n  out: ${JSON.stringify(result)}`
    );
  }
});

test('property: round-trip preserves array length for links', () => {
  for (let i = 0; i < 30; i++) {
    localStorage.clear();
    const links = randomLinkArray();
    save(KEYS.links, links);
    const result = load(KEYS.links);
    assert.strictEqual(
      result.length,
      links.length,
      `Length mismatch: expected ${links.length}, got ${result.length}`
    );
  }
});

test('property: round-trip preserves id, label, url fields for each link', () => {
  for (let i = 0; i < 30; i++) {
    localStorage.clear();
    const links = randomLinkArray(10);
    save(KEYS.links, links);
    const result = load(KEYS.links);
    links.forEach((link, idx) => {
      assert.strictEqual(result[idx].id, link.id, `id mismatch at index ${idx}`);
      assert.strictEqual(result[idx].label, link.label, `label mismatch at index ${idx}`);
      assert.strictEqual(result[idx].url, link.url, `url mismatch at index ${idx}`);
    });
  }
});

test('property: saving to KEYS.links does not affect KEYS.todos', () => {
  localStorage.clear();
  const tasks = [{ id: 'T1', text: 'Write tests', done: false }];
  save(KEYS.todos, tasks);
  const links = randomLinkArray(5);
  save(KEYS.links, links);
  const tasksAfter = load(KEYS.todos);
  assert.ok(deepEqual(tasksAfter, tasks), 'Saving links should not overwrite tasks');
});

test('property: multiple sequential saves, last write wins for tasks', () => {
  for (let i = 0; i < 20; i++) {
    localStorage.clear();
    const first = randomTaskArray(5);
    const second = randomTaskArray(5);
    save(KEYS.todos, first);
    save(KEYS.todos, second);
    const result = load(KEYS.todos);
    assert.ok(deepEqual(result, second), 'Last save should be what is loaded');
  }
});

test('property: multiple sequential saves, last write wins for links', () => {
  for (let i = 0; i < 20; i++) {
    localStorage.clear();
    const first = randomLinkArray(5);
    const second = randomLinkArray(5);
    save(KEYS.links, first);
    save(KEYS.links, second);
    const result = load(KEYS.links);
    assert.ok(deepEqual(result, second), 'Last save should be what is loaded');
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
