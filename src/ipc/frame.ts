// Formato de los mensajes del canal local de Discord:
// cabecera de 8 bytes (op uint32 LE, longitud uint32 LE) seguida de JSON en UTF-8.

export enum Op {
  Handshake = 0,
  Frame = 1,
  Close = 2,
  Ping = 3,
  Pong = 4,
}

export interface DecodedFrame {
  op: Op;
  data: any;
}

const HEADER = 8;

export function encodeFrame(op: Op, payload: unknown): Buffer {
  const json = Buffer.from(JSON.stringify(payload), 'utf8');
  const header = Buffer.alloc(HEADER);
  header.writeUInt32LE(op, 0);
  header.writeUInt32LE(json.length, 4);
  return Buffer.concat([header, json]);
}

export function decodeFrames(buf: Buffer): { frames: DecodedFrame[]; rest: Buffer } {
  const frames: DecodedFrame[] = [];
  let offset = 0;
  while (buf.length - offset >= HEADER) {
    const op = buf.readUInt32LE(offset) as Op;
    const length = buf.readUInt32LE(offset + 4);
    if (buf.length - offset - HEADER < length) break;
    const body = buf.subarray(offset + HEADER, offset + HEADER + length).toString('utf8');
    frames.push({ op, data: JSON.parse(body) });
    offset += HEADER + length;
  }
  return { frames, rest: buf.subarray(offset) };
}
