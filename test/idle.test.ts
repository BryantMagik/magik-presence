import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { IdleTracker } from '../src/presence/idle.js';

function setup() {
  mock.timers.enable({ apis: ['setTimeout'] });
  const calls: boolean[] = [];
  const tracker = new IdleTracker(300_000, (idle) => calls.push(idle));
  return { calls, tracker };
}

test('idle: se vuelve inactivo a los 5 min', (t) => {
  const { calls, tracker } = setup();
  t.after(() => { tracker.dispose(); mock.timers.reset(); });
  assert.equal(tracker.idle, false);
  mock.timers.tick(299_999);
  assert.deepEqual(calls, []);
  mock.timers.tick(1);
  assert.deepEqual(calls, [true]);
  assert.equal(tracker.idle, true);
  mock.timers.tick(600_000);
  assert.deepEqual(calls, [true]);
});

test('idle: touch reinicia', (t) => {
  const { calls, tracker } = setup();
  t.after(() => { tracker.dispose(); mock.timers.reset(); });
  mock.timers.tick(200_000);
  tracker.touch();
  mock.timers.tick(200_000);
  assert.deepEqual(calls, []);
  assert.equal(tracker.idle, false);
});

test('idle: touch al volver avisa', (t) => {
  const { calls, tracker } = setup();
  t.after(() => { tracker.dispose(); mock.timers.reset(); });
  mock.timers.tick(300_000);
  tracker.touch();
  assert.deepEqual(calls, [true, false]);
  tracker.touch();
  assert.deepEqual(calls, [true, false]);
  mock.timers.tick(300_000);
  assert.deepEqual(calls, [true, false, true]);
});

test('idle: dispose para el temporizador', (t) => {
  const { calls, tracker } = setup();
  t.after(() => mock.timers.reset());
  tracker.dispose();
  mock.timers.tick(300_000);
  assert.deepEqual(calls, []);
});

test('idle: no se vuelve inactivo si la ventana sigue activa', (t) => {
  mock.timers.enable({ apis: ['setTimeout'] });
  let active = true;
  const calls: boolean[] = [];
  const tracker = new IdleTracker(300_000, (idle) => calls.push(idle), () => active);
  t.after(() => { tracker.dispose(); mock.timers.reset(); });
  mock.timers.tick(300_000);
  assert.deepEqual(calls, []);
  active = false;
  mock.timers.tick(300_000);
  assert.deepEqual(calls, [true]);
});
