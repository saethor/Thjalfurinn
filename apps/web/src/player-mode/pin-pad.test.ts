import { describe, expect, it } from 'vitest';
import { type PinPad, type PinPadEvent, pinPad, startingPinPad } from './pin-pad.ts';

const after = (...events: PinPadEvent[]): PinPad => events.reduce(pinPad, startingPinPad);
const press = (...digits: string[]): PinPadEvent[] => digits.map((digit) => ({ type: 'pressed', digit }));

describe('the PIN pad', () => {
  it('is ready to send once four digits are typed, and takes no fifth', () => {
    expect(after(...press('1', '2', '3', '4', '5'))).toMatchObject({ digits: '1234', complete: true });
  });

  it('erases the last digit', () => {
    expect(after(...press('1', '2'), { type: 'erased' }).digits).toBe('1');
  });

  it('starts again empty after a wrong PIN, and shows the tries left', () => {
    expect(after(...press('1', '2', '3', '4'), { type: 'wrong', attemptsLeft: 3 })).toMatchObject({
      digits: '',
      complete: false,
      attemptsLeft: 3,
    });
  });

  it('takes no digits while the Player is locked out', () => {
    const locked = after(...press('1', '2', '3', '4'), { type: 'locked', until: 60_000 });

    expect(after({ type: 'locked', until: 60_000 }, ...press('1')).digits).toBe('');
    expect(locked).toMatchObject({ digits: '', lockedUntil: 60_000 });
  });

  it('takes digits again when the lockout is over, with no tries-left warning', () => {
    const pad = after(
      { type: 'wrong', attemptsLeft: 1 },
      { type: 'locked', until: 60_000 },
      { type: 'unlocked' },
      ...press('7'),
    );

    expect(pad).toMatchObject({ digits: '7', lockedUntil: null, attemptsLeft: null });
  });
});
