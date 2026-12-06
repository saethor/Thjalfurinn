import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { isDefinedError } from '@orpc/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { type MouseEvent, useEffect, useReducer, useRef, useState } from 'react';
import { reportError } from '../../../error-reports.ts';
import { orpc } from '../../../lib/orpc.ts';
import { forgetAllButSignIn } from '../../../player-mode/device.ts';
import { kickTo, type Spot } from '../../../player-mode/kick.ts';
import { type PinPad, type PinPadEvent, pinPad, secondsLocked, startingPinPad } from '../../../player-mode/pin-pad.ts';

// The PIN pad: the picked Player types their PIN to enter Player Mode, or to switch to them. The
// server counts wrong PINs and locks the Player out; this screen shows what it said.
export const Route = createFileRoute('/_signed-in/pick-player/$playerId')({
  component: EnterPin,
});

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const keyClassName =
  'flex aspect-square items-center justify-center rounded-full bg-sticker-white text-4xl font-black text-print-ink disabled:opacity-40';

function EnterPin() {
  const { playerId } = Route.useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const players = useQuery(orpc.family.players.queryOptions());
  const player = players.data?.find((each) => each.id === playerId);
  const [pad, dispatch] = useReducer(pinPad, startingPinPad);
  // Where the last digit was typed: the right PIN kicks a football through the screen to land there.
  const lastKey = useRef<Spot>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const entering = useMutation(
    orpc.family.enterPlayerMode.mutationOptions({
      // The Player Mode home is put up behind the ball; without the ball, it fades in as any screen does.
      onSuccess: () =>
        kickTo(lastKey.current, async (covered) => {
          forgetAllButSignIn(queryClient);
          await navigate({ to: '/player', ...(covered && { viewTransition: false }) });
        }).catch(reportError),
      onError: (error) => {
        if (isDefinedError(error) && error.code === 'WrongPin') {
          dispatch({ type: 'wrong', attemptsLeft: error.data.attemptsLeft });
        } else if (isDefinedError(error) && error.code === 'PinLocked') {
          dispatch({ type: 'locked', until: Date.now() + error.data.retryAfterSeconds * 1000 });
        } else {
          dispatch({ type: 'failed' });
        }
      },
    }),
  );

  const locked = pad.lockedUntil !== null;
  const typed = (event: PinPadEvent) => {
    const next = pinPad(pad, event);
    dispatch(event);
    // Sent as soon as the fourth digit is typed.
    if (next.complete && !pad.complete) entering.mutate({ playerId, pin: next.digits });
  };
  const press = (digit: string, event: MouseEvent<HTMLButtonElement>) => {
    // A key pressed from the keyboard has no spot: the ball lands on the key's middle.
    const key = event.currentTarget.getBoundingClientRect();
    lastKey.current =
      event.detail === 0
        ? { x: key.left + key.width / 2, y: key.top + key.height / 2 }
        : { x: event.clientX, y: event.clientY };
    typed({ type: 'pressed', digit });
  };

  return (
    <>
      <h1 className="flex items-baseline gap-4 font-black uppercase">
        {player !== undefined && (
          <>
            <span className="text-5xl tabular-nums">{player.number}</span>
            <span className="text-4xl">{player.name}</span>
          </>
        )}
      </h1>
      <p className="text-xl font-extrabold">
        <Trans>Type your PIN</Trans>
      </p>
      <PinDots count={pad.digits.length} />
      <Refusal pad={pad} onUnlocked={() => dispatch({ type: 'unlocked' })} />
      {entering.isError && !isDefinedError(entering.error) && (
        <p role="alert">
          <Trans>Something went wrong. Try again.</Trans>
        </p>
      )}
      {entering.isError && isDefinedError(entering.error) && entering.error.code === 'NotYourPlayer' && (
        <p role="alert">
          <Trans>That Player isn't one of yours.</Trans>
        </p>
      )}
      <div className="grid grid-cols-3 gap-4">
        {keys.map((digit) => (
          <button
            key={digit}
            type="button"
            className={keyClassName}
            disabled={locked || entering.isPending}
            onClick={(event) => press(digit, event)}
          >
            {digit}
          </button>
        ))}
        <span />
        <button
          type="button"
          className={keyClassName}
          disabled={locked || entering.isPending}
          onClick={(event) => press('0', event)}
        >
          0
        </button>
        <EraseKey disabled={locked || entering.isPending} onErase={() => typed({ type: 'erased' })} />
      </div>
      <Link
        to="/pick-player"
        className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink"
      >
        <Trans>Back</Trans>
      </Link>
    </>
  );
}

function PinDots({ count }: { count: number }) {
  const { t } = useLingui();
  return (
    <div className="flex justify-center gap-4" role="img" aria-label={t`${count} of 4 digits typed`}>
      {[0, 1, 2, 3].map((at) => (
        <span
          key={at}
          className={`size-6 rounded-full border-4 border-sticker-white ${at < count ? 'bg-sticker-white' : ''}`}
        />
      ))}
    </div>
  );
}

function EraseKey({ disabled, onErase }: { disabled: boolean; onErase: () => void }) {
  const { t } = useLingui();
  return (
    <button type="button" className={keyClassName} disabled={disabled} aria-label={t`Erase`} onClick={onErase}>
      ⌫
    </button>
  );
}

/** What the server said about the last PIN: the tries left, or the lockout counting down. */
function Refusal({ pad, onUnlocked }: { pad: PinPad; onUnlocked: () => void }) {
  const now = useNow(pad.lockedUntil !== null);
  const seconds = secondsLocked(pad, now);

  // The lockout's time ran out: let the Player type again.
  useEffect(() => {
    if (pad.lockedUntil !== null && seconds === 0) onUnlocked();
  }, [pad.lockedUntil, seconds, onUnlocked]);

  if (pad.lockedUntil !== null) {
    return (
      <p role="alert" className="text-xl font-extrabold">
        <Plural
          value={seconds}
          one="Too many wrong PINs. Try again in # second."
          other="Too many wrong PINs. Try again in # seconds."
        />
      </p>
    );
  }
  if (pad.attemptsLeft !== null) {
    return (
      <p role="alert" className="text-xl font-extrabold">
        <Plural value={pad.attemptsLeft} one="Wrong PIN. # try left." other="Wrong PIN. # tries left." />
      </p>
    );
  }
  return null;
}

/** The time now, in milliseconds, kept up to date while `ticking`. */
function useNow(ticking: boolean): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!ticking) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [ticking]);
  return now;
}
