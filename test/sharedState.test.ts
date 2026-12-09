import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SharedState } from '../src/presence/sharedState.js';

function tmp(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'magik-presence-'));
}

test('estado compartido: valores por defecto', () => {
  const s = new SharedState(path.join(tmp(), 'no-existe'));
  assert.equal(s.lastWindow, undefined);
  assert.equal(s.paused, false);
});

test('estado compartido: otra instancia ve los cambios al momento', () => {
  const dir = tmp();
  const a = new SharedState(dir);
  const b = new SharedState(dir);
  a.lastWindow = 1234;
  a.paused = true;
  assert.equal(b.lastWindow, 1234);
  assert.equal(b.paused, true);
  b.paused = false;
  assert.equal(a.paused, false);
});

test('estado compartido: archivo corrupto no rompe', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'estado.json'), '{no es json');
  const s = new SharedState(dir);
  assert.equal(s.paused, false);
  s.paused = true;
  assert.equal(s.paused, true);
});
