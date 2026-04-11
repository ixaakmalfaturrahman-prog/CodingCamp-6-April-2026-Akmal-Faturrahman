/**
 * Tests for getGreeting(hour)
 *
 * Property 1: Greeting message covers all 24 hours
 *
 * Validates: Requirements 1.3, 1.4, 1.5, 1.6
 *
 * Run with: node tests/greeting.test.js
 */

'use strict';

const assert = require('assert');

// ---------------------------------------------------------------------------
// Inline getGreeting (mirrors app.js — pure function, no DOM)
// ---------------------------------------------------------------------------
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 21) return 'Good Evening';
  return 'Good Night';
}

const VALID_GREETINGS = new Set(['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night']);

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
// Unit tests — specific hours
// ---------------------------------------------------------------------------
console.log('\nUnit tests: specific hour → greeting');

test('hour 5 → Good Morning', () => assert.strictEqual(getGreeting(5), 'Good Morning'));
test('hour 8 → Good Morning', () => assert.strictEqual(getGreeting(8), 'Good Morning'));
test('hour 11 → Good Morning', () => assert.strictEqual(getGreeting(11), 'Good Morning'));
test('hour 12 → Good Afternoon', () => assert.strictEqual(getGreeting(12), 'Good Afternoon'));
test('hour 15 → Good Afternoon', () => assert.strictEqual(getGreeting(15), 'Good Afternoon'));
test('hour 17 → Good Afternoon', () => assert.strictEqual(getGreeting(17), 'Good Afternoon'));
test('hour 18 → Good Evening', () => assert.strictEqual(getGreeting(18), 'Good Evening'));
test('hour 20 → Good Evening', () => assert.strictEqual(getGreeting(20), 'Good Evening'));
test('hour 21 → Good Evening', () => assert.strictEqual(getGreeting(21), 'Good Evening'));
test('hour 22 → Good Night', () => assert.strictEqual(getGreeting(22), 'Good Night'));
test('hour 23 → Good Night', () => assert.strictEqual(getGreeting(23), 'Good Night'));
test('hour 0 → Good Night', () => assert.strictEqual(getGreeting(0), 'Good Night'));
test('hour 2 → Good Night', () => assert.strictEqual(getGreeting(2), 'Good Night'));
test('hour 4 → Good Night', () => assert.strictEqual(getGreeting(4), 'Good Night'));

// ---------------------------------------------------------------------------
// Property 1: every hour in [0, 23] returns exactly one valid greeting
// Validates: Requirements 1.3, 1.4, 1.5, 1.6
// ---------------------------------------------------------------------------
console.log('\nProperty 1: Greeting message covers all 24 hours');

test('all 24 hours return a valid greeting string', () => {
  for (let h = 0; h < 24; h++) {
    const result = getGreeting(h);
    assert.ok(
      VALID_GREETINGS.has(result),
      `Hour ${h} returned unexpected greeting: "${result}"`
    );
  }
});

test('no hour is left unhandled (returns a non-empty string)', () => {
  for (let h = 0; h < 24; h++) {
    const result = getGreeting(h);
    assert.ok(typeof result === 'string' && result.length > 0, `Hour ${h} returned empty/non-string`);
  }
});

test('morning range [5–11] all return Good Morning', () => {
  for (let h = 5; h <= 11; h++) {
    assert.strictEqual(getGreeting(h), 'Good Morning', `Hour ${h} should be Good Morning`);
  }
});

test('afternoon range [12–17] all return Good Afternoon', () => {
  for (let h = 12; h <= 17; h++) {
    assert.strictEqual(getGreeting(h), 'Good Afternoon', `Hour ${h} should be Good Afternoon`);
  }
});

test('evening range [18–21] all return Good Evening', () => {
  for (let h = 18; h <= 21; h++) {
    assert.strictEqual(getGreeting(h), 'Good Evening', `Hour ${h} should be Good Evening`);
  }
});

test('night range [22–23, 0–4] all return Good Night', () => {
  const nightHours = [22, 23, 0, 1, 2, 3, 4];
  for (const h of nightHours) {
    assert.strictEqual(getGreeting(h), 'Good Night', `Hour ${h} should be Good Night`);
  }
});

test('ranges are non-overlapping (each hour maps to exactly one greeting)', () => {
  const seen = new Map();
  for (let h = 0; h < 24; h++) {
    seen.set(h, getGreeting(h));
  }
  // Verify boundary hours are in the correct bucket
  assert.strictEqual(seen.get(4), 'Good Night');
  assert.strictEqual(seen.get(5), 'Good Morning');
  assert.strictEqual(seen.get(11), 'Good Morning');
  assert.strictEqual(seen.get(12), 'Good Afternoon');
  assert.strictEqual(seen.get(17), 'Good Afternoon');
  assert.strictEqual(seen.get(18), 'Good Evening');
  assert.strictEqual(seen.get(21), 'Good Evening');
  assert.strictEqual(seen.get(22), 'Good Night');
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
