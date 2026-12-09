import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { throttle } from '../src/presence/throttle.js';

function setup() {
  mock.timers.enable({ apis: ['setTimeout'] });
  let count = 0;
  const t = throttle(() => { count++; }, 5_000);
  return { t, count: () => count };
}

test('throttle: primera inmediata', (tt) => {
  const { t, count } = setup();
  tt.after(() => { t.dispose(); mock.timers.reset(); });
  t.call();
  assert.equal(count(), 1);
});

test('throttle: agrupa ráfagas', (tt) => {
  const { t, count } = setup();
  tt.after(() => { t.dispose(); mock.timers.reset(); });
  for (let i = 0; i < 5; i++) t.call();
  assert.equal(count(), 1);
  mock.timers.tick(5_000);
  assert.equal(count(), 2);
  mock.timers.tick(20_000);
  assert.equal(count(), 2);
});

test('throttle: tras el intervalo vuelve a ser inmediata', (tt) => {
  const { t, count } = setup();
  tt.after(() => { t.dispose(); mock.timers.reset(); });
  t.call();
  mock.timers.tick(5_000);
  t.call();
  assert.equal(count(), 2);
});

test('throttle: dispose cancela el pendiente', (tt) => {
  const { t, count } = setup();
  tt.after(() => mock.timers.reset());
  t.call();
  t.call();
  t.dispose();
  mock.timers.tick(5_000);
  assert.equal(count(), 1);
});
