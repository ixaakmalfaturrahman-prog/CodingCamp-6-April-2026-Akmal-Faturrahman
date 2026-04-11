/**
 * Tests for createTimer() and formatTime()
 *
 * Property 2: Focus Timer remaining time never goes negative
 * Property 3: Focus Timer tick count invariant
 *
 * Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7
 *
 * Run with: node tests/timer.test.js
 */

'use strict';

const assert = require('assert');

// ---------------------------------------------------------------------------
// Inline implementations (mirrors app.js — no DOM)
// ---------------------------------------------------------------------------

function createTimer() {
  const state = { remaining: 1500, intervalId: null, state: 'idle' };

  function getState() {
    return { ...state };
  }

  function tick(onTick, onDone) {
    if (state.remaining > 0) {
      state.remaining -= 1;
      if (onTick) onTick(state.remaining);
    }
    if (state.remaining === 0) {
      clearInterval(state.intervalId);
      state.intervalId = null;
      state.state = 'idle';
      if (onDone) onDone();
    }
  }

  function start(onTick, onDone) {
    if (state.state === 'running') return;
    if (state.remaining === 0) return;
    state.state = 'running';
    state.intervalId = setInterval(() => tick(onTick, onDone), 1000);
  }

  function stop() {
    if (state.state !== 'running') return;
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.state = 'paused';
  }

  function reset() {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.remaining = 1500;
    state.state = 'idle';
  }

  return { tick, start, stop, reset, getState };
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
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
// Unit tests — formatTime
// ---------------------------------------------------------------------------
console.log('\nUnit tests: formatTime()');

test('1500s → 25:00', () => assert.strictEqual(formatTime(1500), '25:00'));
test('0s → 00:00', () => assert.strictEqual(formatTime(0), '00:00'));
test('90s → 01:30', () => assert.strictEqual(formatTime(90), '01:30'));
test('61s → 01:01', () => assert.strictEqual(formatTime(61), '01:01'));
test('59s → 00:59', () => assert.strictEqual(formatTime(59), '00:59'));
test('3600s → 60:00', () => assert.strictEqual(formatTime(3600), '60:00'));

// ---------------------------------------------------------------------------
// Unit tests — initial state (Req 2.1)
// ---------------------------------------------------------------------------
console.log('\nUnit tests: initial state');

test('initialises with remaining=1500', () => {
  const t = createTimer();
  assert.strictEqual(t.getState().remaining, 1500);
});

test('initialises with state=idle', () => {
  const t = createTimer();
  assert.strictEqual(t.getState().state, 'idle');
});

// ---------------------------------------------------------------------------
// Unit tests — state machine transitions
// ---------------------------------------------------------------------------
console.log('\nUnit tests: state machine');

test('start transitions idle → running', () => {
  const t = createTimer();
  t.start();
  assert.strictEqual(t.getState().state, 'running');
  t.reset();
});

test('stop transitions running → paused', () => {
  const t = createTimer();
  t.start();
  t.stop();
  assert.strictEqual(t.getState().state, 'paused');
});

test('start transitions paused → running', () => {
  const t = createTimer();
  t.start();
  t.stop();
  t.start();
  assert.strictEqual(t.getState().state, 'running');
  t.reset();
});

test('reset from running → idle with remaining=1500', () => {
  const t = createTimer();
  t.start();
  t.tick(); // decrement once
  t.reset();
  const s = t.getState();
  assert.strictEqual(s.state, 'idle');
  assert.strictEqual(s.remaining, 1500);
});

test('reset from paused → idle with remaining=1500', () => {
  const t = createTimer();
  t.start();
  t.stop();
  t.reset();
  const s = t.getState();
  assert.strictEqual(s.state, 'idle');
  assert.strictEqual(s.remaining, 1500);
});

test('reset from idle → idle with remaining=1500', () => {
  const t = createTimer();
  t.reset();
  const s = t.getState();
  assert.strictEqual(s.state, 'idle');
  assert.strictEqual(s.remaining, 1500);
});

// ---------------------------------------------------------------------------
// Unit tests — tick behaviour (Req 2.3)
// ---------------------------------------------------------------------------
console.log('\nUnit tests: tick behaviour');

test('tick decrements remaining by 1', () => {
  const t = createTimer();
  t.tick();
  assert.strictEqual(t.getState().remaining, 1499);
});

test('tick calls onTick with new remaining', () => {
  const t = createTimer();
  let received = null;
  t.tick((r) => { received = r; });
  assert.strictEqual(received, 1499);
});

test('tick at remaining=1 calls onDone and sets state=idle', () => {
  const t = createTimer();
  // Manually set remaining to 1
  for (let i = 0; i < 1499; i++) t.tick();
  assert.strictEqual(t.getState().remaining, 1);
  let doneCalled = false;
  t.tick(null, () => { doneCalled = true; });
  assert.ok(doneCalled, 'onDone should be called');
  assert.strictEqual(t.getState().remaining, 0);
  assert.strictEqual(t.getState().state, 'idle');
});

test('stop retains current remaining (Req 2.4)', () => {
  const t = createTimer();
  t.tick();
  t.tick();
  t.tick();
  const before = t.getState().remaining;
  t.start();
  t.stop();
  assert.strictEqual(t.getState().remaining, before);
});

// ---------------------------------------------------------------------------
// Property 2: remaining never goes negative
// Validates: Requirements 2.6
// ---------------------------------------------------------------------------
console.log('\nProperty 2: remaining never goes negative');

test('ticking 2000 times never produces remaining < 0', () => {
  const t = createTimer();
  for (let i = 0; i < 2000; i++) {
    t.tick();
    assert.ok(t.getState().remaining >= 0, `remaining went negative at tick ${i + 1}`);
  }
});

test('remaining clamps at 0 after full countdown', () => {
  const t = createTimer();
  for (let i = 0; i < 1500; i++) t.tick();
  assert.strictEqual(t.getState().remaining, 0);
  t.tick(); // extra tick — must not go below 0
  assert.strictEqual(t.getState().remaining, 0);
});

// ---------------------------------------------------------------------------
// Property 3: tick count invariant — remaining === max(0, 1500 - N)
// Validates: Requirements 2.2, 2.3
// ---------------------------------------------------------------------------
console.log('\nProperty 3: tick count invariant');

test('after N ticks, remaining === max(0, 1500 - N) for N in [0, 1500]', () => {
  // Sample a range of N values to keep the test fast
  const samples = [0, 1, 10, 100, 500, 750, 1000, 1499, 1500, 1501, 2000];
  for (const n of samples) {
    const t = createTimer();
    for (let i = 0; i < n; i++) t.tick();
    const expected = Math.max(0, 1500 - n);
    assert.strictEqual(
      t.getState().remaining,
      expected,
      `After ${n} ticks expected remaining=${expected}, got ${t.getState().remaining}`
    );
  }
});

test('exhaustive: every N from 0 to 1600 satisfies the invariant', () => {
  for (let n = 0; n <= 1600; n++) {
    const t = createTimer();
    for (let i = 0; i < n; i++) t.tick();
    const expected = Math.max(0, 1500 - n);
    assert.strictEqual(t.getState().remaining, expected, `N=${n}`);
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
