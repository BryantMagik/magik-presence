import net from 'node:net';
import { Op, encodeFrame, decodeFrames, type DecodedFrame } from './frame.js';
import type { Activity } from '../presence/types.js';

export type ClientStatus = 'conectado' | 'desconectado';

export interface DiscordClientOptions {
  pipePaths?: string[];
  retryMs?: number;
  handshakeTimeoutMs?: number;
}

function defaultPipePaths(): string[] {
  return Array.from({ length: 10 }, (_, i) => `\\\\?\\pipe\\discord-ipc-${i}`);
}

function tryConnect(path: string): Promise<net.Socket | null> {
  return new Promise((resolve) => {
    const sock = net.connect(path);
    sock.once('connect', () => {
      sock.removeAllListeners('error');
      resolve(sock);
    });
    sock.once('error', () => {
      sock.destroy();
      resolve(null);
    });
  });
}

// Habla con la app de Discord por su canal local. Nunca lanza errores hacia fuera:
// si Discord no está o cierra la conexión, reintenta en silencio.
export class DiscordClient {
  private readonly pipePaths: string[];
  private readonly retryMs: number;
  private readonly handshakeTimeoutMs: number;
  private socket?: net.Socket;
  private retryTimer?: NodeJS.Timeout;
  private activity: Activity | null = null;
  private status: ClientStatus = 'desconectado';
  private ready = false;
  private stopped = true;
  private nonce = 0;
  private readonly listeners: ((s: ClientStatus) => void)[] = [];

  constructor(private readonly clientId: string, opts: DiscordClientOptions = {}) {
    this.pipePaths = opts.pipePaths ?? defaultPipePaths();
    this.retryMs = opts.retryMs ?? 15_000;
    this.handshakeTimeoutMs = opts.handshakeTimeoutMs ?? 10_000;
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    void this.connect();
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    this.retryTimer = undefined;
    const sock = this.socket;
    this.socket = undefined;
    this.ready = false;
    sock?.destroy();
  }

  setActivity(activity: Activity | null): void {
    this.activity = activity;
    if (this.ready) this.sendActivity();
  }

  onStatus(cb: (s: ClientStatus) => void): void {
    this.listeners.push(cb);
  }

  private async connect(): Promise<void> {
    for (const path of this.pipePaths) {
      if (this.stopped) return;
      const sock = await tryConnect(path);
      if (!sock) continue;
      if (this.stopped) {
        sock.destroy();
        return;
      }
      this.attach(sock);
      return;
    }
    this.scheduleRetry();
  }

  private attach(sock: net.Socket): void {
    this.socket = sock;
    let buf: Buffer = Buffer.alloc(0);
    sock.on('error', () => {});
    sock.on('data', (chunk: Buffer) => {
      buf = Buffer.concat([buf, chunk]);
      let decoded;
      try {
        decoded = decodeFrames(buf);
      } catch {
        sock.destroy();
        return;
      }
      buf = decoded.rest;
      for (const frame of decoded.frames) this.handle(sock, frame);
    });
    // Si Discord no responde al saludo, se cierra y se reintenta.
    const handshakeTimer = setTimeout(() => {
      if (!this.ready) sock.destroy();
    }, this.handshakeTimeoutMs);
    sock.on('close', () => {
      clearTimeout(handshakeTimer);
      if (this.socket !== sock) return;
      this.socket = undefined;
      this.ready = false;
      this.setStatus('desconectado');
      this.scheduleRetry();
    });
    sock.write(encodeFrame(Op.Handshake, { v: 1, client_id: this.clientId }));
  }

  private handle(sock: net.Socket, frame: DecodedFrame): void {
    if (frame.op === Op.Ping) {
      sock.write(encodeFrame(Op.Pong, frame.data));
    } else if (frame.op === Op.Close) {
      sock.destroy();
    } else if (frame.op === Op.Frame && frame.data?.evt === 'READY') {
      this.ready = true;
      this.setStatus('conectado');
      this.sendActivity();
    }
  }

  private sendActivity(): void {
    const args: { pid: number; activity?: Activity } = { pid: process.pid };
    if (this.activity) args.activity = this.activity;
    this.socket?.write(
      encodeFrame(Op.Frame, { cmd: 'SET_ACTIVITY', args, nonce: `${Date.now()}-${++this.nonce}` }),
    );
  }

  private scheduleRetry(): void {
    if (this.stopped || this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      void this.connect();
    }, this.retryMs);
  }

  private setStatus(status: ClientStatus): void {
    if (status === this.status) return;
    this.status = status;
    for (const cb of this.listeners) cb(status);
  }
}
