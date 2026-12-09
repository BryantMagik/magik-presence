import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { DiscordClient, type ClientStatus } from '../src/ipc/discordClient.js';
import { Op, encodeFrame, decodeFrames, type DecodedFrame } from '../src/ipc/frame.js';

let counter = 0;
function pipeName(): string {
  return `\\\\?\\pipe\\magik-test-${process.pid}-${counter++}`;
}

const READY = { cmd: 'DISPATCH', evt: 'READY', data: {} };

interface FakeServer {
  received: DecodedFrame[];
  handshakes: number;
  kill(): Promise<void>;
}

// Servidor falso de Discord. Por defecto responde al saludo con READY.
function startServer(
  path: string,
  onHandshake: (sock: net.Socket) => void = (sock) => sock.write(encodeFrame(Op.Frame, READY)),
): Promise<FakeServer> {
  const sockets = new Set<net.Socket>();
  const fake: FakeServer = {
    received: [],
    handshakes: 0,
    kill: () =>
      new Promise((resolve) => {
        for (const s of sockets) s.destroy();
        server.close(() => resolve());
      }),
  };
  const server = net.createServer((sock) => {
    sockets.add(sock);
    sock.on('close', () => sockets.delete(sock));
    sock.on('error', () => {});
    let buf: Buffer = Buffer.alloc(0);
    sock.on('data', (chunk: Buffer) => {
      buf = Buffer.concat([buf, chunk]);
      const { frames, rest } = decodeFrames(buf);
      buf = rest;
      for (const f of frames) {
        fake.received.push(f);
        if (f.op === Op.Handshake) {
          fake.handshakes++;
          onHandshake(sock);
        }
      }
    });
  });
  return new Promise((resolve) => server.listen(path, () => resolve(fake)));
}

async function waitUntil(cond: () => boolean, ms = 3000): Promise<void> {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error('tiempo agotado esperando la condición');
    await new Promise((r) => setTimeout(r, 10));
  }
}

function setActivityFrames(srv: FakeServer): DecodedFrame[] {
  return srv.received.filter((f) => f.op === Op.Frame && f.data?.cmd === 'SET_ACTIVITY');
}

test('saluda con el client id', async () => {
  const path = pipeName();
  const srv = await startServer(path);
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  client.start();
  try {
    await waitUntil(() => srv.received.length >= 1);
    assert.deepEqual(srv.received[0], { op: Op.Handshake, data: { v: 1, client_id: 'abc' } });
  } finally {
    client.stop();
    await srv.kill();
  }
});

test('envía la actividad guardada tras READY', async () => {
  const path = pipeName();
  const srv = await startServer(path);
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  client.setActivity({ details: 'Editando a.ts' });
  client.start();
  try {
    await waitUntil(() => setActivityFrames(srv).length >= 1);
    const f = setActivityFrames(srv)[0];
    assert.equal(f.data.args.pid, process.pid);
    assert.equal(f.data.args.activity.details, 'Editando a.ts');
    assert.equal(typeof f.data.nonce, 'string');
  } finally {
    client.stop();
    await srv.kill();
  }
});

test('prueba el siguiente pipe', async () => {
  const path = pipeName();
  const srv = await startServer(path);
  const client = new DiscordClient('abc', { pipePaths: [pipeName(), path], retryMs: 50 });
  const statuses: ClientStatus[] = [];
  client.onStatus((s) => statuses.push(s));
  client.start();
  try {
    await waitUntil(() => statuses.includes('conectado'));
  } finally {
    client.stop();
    await srv.kill();
  }
});

test('reconecta tras cerrar el servidor', async () => {
  const path = pipeName();
  const srv1 = await startServer(path);
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  const statuses: ClientStatus[] = [];
  client.onStatus((s) => statuses.push(s));
  client.setActivity({ details: 'Editando b.ts' });
  client.start();
  let srv2: FakeServer | undefined;
  try {
    await waitUntil(() => statuses.includes('conectado'));
    await srv1.kill();
    await waitUntil(() => statuses.includes('desconectado'));
    srv2 = await startServer(path);
    const s2 = srv2;
    await waitUntil(() => s2.handshakes >= 1 && setActivityFrames(s2).length >= 1);
    assert.equal(setActivityFrames(s2)[0].data.args.activity.details, 'Editando b.ts');
    assert.deepEqual(statuses, ['conectado', 'desconectado', 'conectado']);
  } finally {
    client.stop();
    await srv2?.kill();
  }
});

test('servidor que cierra tras el saludo', async () => {
  const path = pipeName();
  const srv = await startServer(path, (sock) => sock.destroy());
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  const statuses: ClientStatus[] = [];
  client.onStatus((s) => statuses.push(s));
  client.start();
  try {
    await waitUntil(() => srv.handshakes >= 2);
    assert.ok(!statuses.includes('conectado'));
  } finally {
    client.stop();
    await srv.kill();
  }
});

test('responde a ping', async () => {
  const path = pipeName();
  const srv = await startServer(path, (sock) => {
    sock.write(encodeFrame(Op.Frame, READY));
    sock.write(encodeFrame(Op.Ping, { x: 1 }));
  });
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  client.start();
  try {
    await waitUntil(() => srv.received.some((f) => f.op === Op.Pong));
    assert.deepEqual(
      srv.received.find((f) => f.op === Op.Pong),
      { op: Op.Pong, data: { x: 1 } },
    );
  } finally {
    client.stop();
    await srv.kill();
  }
});

test('stop no deja reintentos pendientes', async () => {
  const path = pipeName();
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50 });
  client.start();
  await new Promise((r) => setTimeout(r, 20));
  client.stop();
  const srv = await startServer(path);
  try {
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(srv.handshakes, 0);
  } finally {
    await srv.kill();
  }
});

test('reintenta si Discord no responde al saludo', async () => {
  const path = pipeName();
  const srv = await startServer(path, () => {});
  const client = new DiscordClient('abc', { pipePaths: [path], retryMs: 50, handshakeTimeoutMs: 100 });
  client.start();
  try {
    await waitUntil(() => srv.handshakes >= 2);
  } finally {
    client.stop();
    await srv.kill();
  }
});
