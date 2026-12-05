// Why the content sync refuses `content/library/` (ADR 0015). Each one fails the deploy.

/** An Exercise in the library is missing from the files. Exercises are retired, never deleted (ADR 0009). */
export class ExerciseRemovedFromContent extends Error {
  override name = 'ExerciseRemovedFromContent';

  constructor(exerciseId: string) {
    super(`Exercise ${exerciseId} is in the library but not in content/library/. Retire it instead.`);
  }
}

export class SessionUsesRetiredExercise extends Error {
  override name = 'SessionUsesRetiredExercise';

  constructor(sessionId: string, exerciseId: string) {
    super(`Session ${sessionId} uses Exercise ${exerciseId}, which is Retired.`);
  }
}

export class SessionUsesUnknownExercise extends Error {
  override name = 'SessionUsesUnknownExercise';

  constructor(sessionId: string, exerciseId: string) {
    super(`Session ${sessionId} uses Exercise ${exerciseId}, which content/library/ doesn't have.`);
  }
}

/** A built-in Session has fewer than 1 or more than 12 Exercises. */
export class SessionSizeOutOfRange extends Error {
  override name = 'SessionSizeOutOfRange';

  constructor(sessionId: string, size: number) {
    super(`Session ${sessionId} has ${size} Exercises; a Session has 1 to 12.`);
  }
}

export class SessionRepeatsExerciseBackToBack extends Error {
  override name = 'SessionRepeatsExerciseBackToBack';

  constructor(sessionId: string, exerciseId: string) {
    super(`Session ${sessionId} has Exercise ${exerciseId} twice in a row.`);
  }
}

/** No built-in Session works out to Byrjandi, so a new Player would have nothing to open (ADR 0015). */
export class NoBeginnerSession extends Error {
  override name = 'NoBeginnerSession';

  constructor() {
    super('No built-in Session is Byrjandi: a new Player would have nothing to open.');
  }
}

/** An Exercise's animation key has no `.riv` in R2. The owner uploads it before merging the PR that points at it. */
export class AnimationMissing extends Error {
  override name = 'AnimationMissing';

  constructor(exerciseId: string, key: string) {
    super(`Exercise ${exerciseId}'s animation ${key} isn't in R2. Upload it first.`);
  }
}

/** No built-in Session has this id: it never existed, or a deploy removed it. */
export class SessionNotFound extends Error {
  override name = 'SessionNotFound';

  constructor(sessionId: string) {
    super(`There is no Session ${sessionId}.`);
  }
}

/** The content isn't shaped as `content/library/` must be: a field is missing, empty or out of range, or an id is used twice. */
export class BuiltInContentMalformed extends Error {
  override name = 'BuiltInContentMalformed';
}
