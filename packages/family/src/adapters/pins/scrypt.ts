import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Pins } from '../../application/family-adapters.ts';

const derive = promisify(scrypt) as (pin: string, salt: Buffer, length: number) => Promise<Buffer>;

const SALT_BYTES = 16;
const KEY_BYTES = 32;

/**
 * PINs hashed with scrypt (Node's defaults: N 16384, r 8, p 1) and a random salt per hash, stored
 * as `scrypt$<salt>$<key>` in base64. Ten thousand PINs are few, so the slow hash and the salt are
 * what stand between a leaked row and a child's PIN.
 */
export const scryptPins: Pins = {
  async hash(pin) {
    const salt = randomBytes(SALT_BYTES);
    const key = await derive(pin, salt, KEY_BYTES);
    return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
  },
  async matches(pin, pinHash) {
    const [scheme, salt, key] = pinHash.split('$');
    if (scheme !== 'scrypt' || salt === undefined || key === undefined) return false;
    const expected = Buffer.from(key, 'base64');
    const actual = await derive(pin, Buffer.from(salt, 'base64'), expected.length);
    return timingSafeEqual(actual, expected);
  },
};
