import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Op, encodeFrame, decodeFrames } from '../src/ipc/frame.js';

test('codifica cabecera y JSON', () => {
  const b = encodeFrame(Op.Handshake, { v: 1, client_id: '123' });
  const json = JSON.stringify({ v: 1, client_id: '123' });
  assert.equal(b.readUInt32LE(0), 0);
  assert.equal(b.readUInt32LE(4), Buffer.byteLength(json));
  assert.equal(b.subarray(8).toString('utf8'), json);
});

test('ida y vuelta con acentos', () => {
  const { frames, rest } = decodeFrames(encodeFrame(Op.Frame, { t: 'Depurando canción.ts' }));
  assert.deepEqual(frames, [{ op: Op.Frame, data: { t: 'Depurando canción.ts' } }]);
  assert.equal(rest.length, 0);
});

test('dos mensajes en un trozo', () => {
  const buf = Buffer.concat([encodeFrame(Op.Frame, { a: 1 }), encodeFrame(Op.Ping, { b: 2 })]);
  assert.deepEqual(decodeFrames(buf).frames, [
    { op: Op.Frame, data: { a: 1 } },
    { op: Op.Ping, data: { b: 2 } },
  ]);
});

test('mensaje partido se completa con el siguiente trozo', () => {
  const full = encodeFrame(Op.Frame, { a: 1 });
  const first = decodeFrames(full.subarray(0, 5));
  assert.equal(first.frames.length, 0);
  const second = decodeFrames(Buffer.concat([first.rest, full.subarray(5)]));
  assert.deepEqual(second.frames, [{ op: Op.Frame, data: { a: 1 } }]);
});
