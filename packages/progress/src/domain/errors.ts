/** No Session Run of this Player's has this id: it was never recorded, or it is another Player's. */
export class RunNotFound extends Error {
  override name = 'RunNotFound';

  constructor(runId: string) {
    super(`The Player has no Session Run ${runId}.`);
  }
}

/** A recorded run names an Exercise the library doesn't have. Exercises are never deleted (ADR 0009), so this is a bug. */
export class RunExerciseMissing extends Error {
  override name = 'RunExerciseMissing';

  constructor(runId: string, exerciseId: string) {
    super(`Session Run ${runId} names Exercise ${exerciseId}, which the library doesn't have.`);
  }
}

/** The Parent has no Player with this id: another family's, or none. */
export class NotYourPlayer extends Error {
  override name = 'NotYourPlayer';

  constructor(playerId: string) {
    super(`The Parent has no Player ${playerId}.`);
  }
}
