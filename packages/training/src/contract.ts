import { oc } from '@orpc/contract';
import { intensities } from '@thjalfurinn/shared/contract';
import { z } from 'zod';

// Public to apps/web: the Training context's part of the oRPC contract. Each procedure's comment names
// its audience (ADR 0016); its handler runs that audience's middleware from shared.
//
// `recordRun`'s input only ever changes additively, so a tab still on an older version can send the
// runs waiting on its device to a newer server (ADR 0012).

/** The same checks the domain makes (domain/session-run.ts). */
const ranExercise = z
  .object({
    exerciseId: z.string().min(1),
    plannedSeconds: z.int().min(1),
    doneSeconds: z.int().min(0),
  })
  .refine(({ plannedSeconds, doneSeconds }) => doneSeconds <= plannedSeconds, {
    message: 'Done work is at most the planned work.',
  });

const timeZone = z.string().refine(
  (zone) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  },
  { message: 'Not an IANA time zone.' },
);

/** A finished Session Run's facts (ADR 0006). The instants are ISO 8601, so the run waits on the device as plain JSON. */
const sessionRun = z.object({
  /** Made on the device (a UUID), so sending the run again is a no-op. */
  id: z.uuid(),
  playerId: z.uuid(),
  sessionId: z.string().min(1),
  intensity: z.enum(intensities),
  exercises: z.array(ranExercise).min(1),
  startedAt: z.iso.datetime({ offset: true }),
  endedAt: z.iso.datetime({ offset: true }),
  timeZone,
});

const NotYourPlayer = { status: 404, message: 'You have no Player with that id.' };
const UnknownExercise = {
  status: 422,
  message: 'The run names an Exercise the library never had.',
  data: z.object({ exerciseId: z.string() }),
};
const RunIdTaken = { status: 409, message: 'Another family’s Session Run has that id.' };
/** The domain's own check of a run (domain/session-run.ts), behind the input's: reached only by a run the input lets through. */
const InvalidSessionRun = { status: 400, message: 'The run breaks a rule of Session Runs.' };

export const trainingContract = {
  /**
   * Family. Records a finished Session Run for any of the Parent's Players (ADR 0012). The same id
   * again is a no-op success. Retired Exercises are accepted.
   */
  recordRun: oc
    .input(sessionRun)
    .output(z.object({ runId: z.string() }))
    .errors({ NotYourPlayer, UnknownExercise, RunIdTaken, InvalidSessionRun }),

  /** Player. The Intensity of the Player's most recent run by start instant: Miðlungs before the first. */
  lastIntensity: oc.output(z.enum(intensities)),
};
