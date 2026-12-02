/** The run's Player doesn't exist, or isn't one of the signed-in Parent's: the two are never told apart. */
export class NotYourPlayer extends Error {
  override name = 'NotYourPlayer';

  constructor(playerId: string) {
    super(`Player ${playerId} isn't one of this Parent's Players.`);
  }
}

/** The run names an Exercise the library never had. A Retired one is fine (ADR 0009). */
export class UnknownExercise extends Error {
  override name = 'UnknownExercise';

  readonly exerciseId: string;

  constructor(exerciseId: string) {
    super(`There is no Exercise ${exerciseId}.`);
    this.exerciseId = exerciseId;
  }
}

/** Another Parent's Session Run already has this id. Run ids are made on the device, so this is a forged or broken one. */
export class RunIdTaken extends Error {
  override name = 'RunIdTaken';

  constructor(runId: string) {
    super(`Session Run ${runId} was recorded under another Parent.`);
  }
}

/** Facts no finished Session Run can have. The contract refuses these first. */
export class InvalidSessionRun extends Error {
  override name = 'InvalidSessionRun';
}
