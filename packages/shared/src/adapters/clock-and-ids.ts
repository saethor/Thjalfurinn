import { randomBytes } from 'node:crypto';
import type { Clock, Ids } from '../application/clock-and-ids.ts';

/** The machine's clock. */
export const systemClock: Clock = { now: () => new Date() };

let lastMillis = 0;
let sequence = 0;

/**
 * UUIDv7 (RFC 9562): a 48-bit millisecond timestamp, a 12-bit counter, then random bits. The
 * counter keeps ids made in this process in creation order within one millisecond, so ordering
 * by id is ordering by creation.
 */
export const uuidV7Ids: Ids = {
  next() {
    const now = Date.now();
    if (now > lastMillis) {
      lastMillis = now;
      sequence = 0;
    } else if (++sequence > 0xfff) {
      lastMillis++;
      sequence = 0;
    }
    const bytes = randomBytes(16);
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(lastMillis / 2 ** (8 * (5 - i))) % 256;
    bytes[6] = 0x70 | (sequence >> 8);
    bytes[7] = sequence & 0xff;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  },
};
