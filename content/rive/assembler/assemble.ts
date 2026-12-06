// The assembler: one Exercise animation's RML, put together from the Rig and the Exercise (ADR 0022).
// A pure function over text, used by the local build and by `pnpm check`'s staleness step.

import { versionOf } from './animation-key.ts';
import { movesByName, placeMoves, type Track } from './moves.ts';
import { elementsIn, parseRml, printRml, type RmlElement, requiredAttribute } from './rml.ts';

export { UnsupportedInterpolator } from './motion.ts';
export { MoveOverlapsExerciseKeys, MovesOverlap, NotAMove, UnknownMove } from './moves.ts';
export { MissingAttribute, RmlSyntaxError } from './rml.ts';

export type ExerciseSources = {
  /**
   * The Rig's RML: one `<Artboard>` holding Steini, with the ids every Exercise keys. Its ball designs
   * are marked `ballDesign="…"`, and `currentBall="…"` on its `<Rive>` names the one every Exercise gets.
   * A part drawn once per View is marked `view="…"`, keeping its ids in each.
   */
  rig: string;
  /**
   * One Exercise's RML: an `<Exercise>` of the View it is seen in (`<View name="Side"/>`, or the Front
   * View if none), the optional parts it chooses (`<Part name="Ball"/>`), its
   * `<Pose>`s and its animation: its `<StateMachineLayer>`s, which join the Rig's `Exercise` state machine, and
   * their animations.
   */
  exercise: string;
  /**
   * The Rig's Moves, each one `<Move name="…">` of keyframes from frame 0, written as offsets from the
   * pose. An Exercise's `<LinearAnimation>` places one with `<Move name="…" frame="…"/>`.
   */
  moves: string[];
};

export type AssembledExercise = {
  /** A whole Rive project's RML, ready for the Rive CLI. */
  rml: string;
  /** A short lowercase hex hash of `rml`, the version in the animation's key. */
  hash: string;
};

export class RigWithoutArtboard extends Error {
  override name = 'RigWithoutArtboard';
}

export class NotAnExercise extends Error {
  override name = 'NotAnExercise';
}

export class RigWithoutStateMachine extends Error {
  override name = 'RigWithoutStateMachine';
}

export class KeyOfMissingPart extends Error {
  override name = 'KeyOfMissingPart';

  readonly objectId: string;

  constructor(objectId: string) {
    super(`The Exercise keys ${objectId}, but the Rig has no part with that id`);
    this.objectId = objectId;
  }
}

export class KeyOfUnchosenPart extends Error {
  override name = 'KeyOfUnchosenPart';

  readonly part: string;
  readonly objectId: string;

  constructor(part: string, objectId: string) {
    super(`The Exercise keys ${objectId}, in the Rig's ${part}, but does not choose the ${part}`);
    this.part = part;
    this.objectId = objectId;
  }
}

export class UnknownPart extends Error {
  override name = 'UnknownPart';

  readonly part: string;

  constructor(part: string) {
    super(`The Exercise chooses the ${part}, but the Rig has no part="${part}"`);
    this.part = part;
  }
}

export class UnknownBallDesign extends Error {
  override name = 'UnknownBallDesign';

  readonly design: string;

  constructor(design: string) {
    super(`The Rig's current ball is ${design}, but no ball in the Rig has ballDesign="${design}"`);
    this.design = design;
  }
}

/**
 * A fill with a `Feather`. The app's player keeps a feather's offset and drops its blur (ADR 0022), so
 * the Rig's shading is drawn as hard shapes and the source says what the app shows.
 */
export class FeatheredFill extends Error {
  override name = 'FeatheredFill';

  readonly fill: string;

  constructor(fill: string) {
    super(`The fill ${fill} has a Feather, which the app's player draws hard: draw the shading as a hard shape`);
    this.fill = fill;
  }
}

export class UnknownView extends Error {
  override name = 'UnknownView';

  readonly view: string;

  constructor(view: string) {
    super(`The Exercise is seen in the ${view} View, but no part in the Rig has view="${view}"`);
    this.view = view;
  }
}

export class MoveOfUnposedProperty extends Error {
  override name = 'MoveOfUnposedProperty';

  readonly objectId: string;
  readonly property: string;

  constructor(objectId: string, property: string) {
    super(`A Move keys ${property} of ${objectId}, which neither the Exercise nor the Rig sets`);
    this.objectId = objectId;
    this.property = property;
  }
}

export function assembleExercise(sources: ExerciseSources): AssembledExercise {
  const rig = parseRml(sources.rig);
  const artboard = artboardOf(rig);
  const exercise = parseRml(sources.exercise);
  if (exercise.name !== 'Exercise')
    throw new NotAnExercise(`An Exercise's RML is an <Exercise>, not <${exercise.name}>`);
  const moves = movesByName(sources.moves);
  refuseFeathers([rig, ...moves.values(), exercise]);

  includeCurrentBall(rig, artboard);
  includeView(artboard, exercise);
  const leftOut = chooseParts(artboard, exercise);
  const parts = partsById(artboard);
  const keyed = (objectId: string) => partKeyed(parts, leftOut, objectId);
  for (const objectId of objectIdsKeyedBy(exercise)) keyed(objectId);
  const exerciseLayers: RmlElement[] = [];
  for (const element of exercise.children) {
    if (element.name === 'Pose') pose(keyed, element);
    else if (element.name === 'StateMachineLayer') exerciseLayers.push(element);
    else if (element.name !== 'Part' && element.name !== 'View') artboard.children.push(element);
  }
  if (exerciseLayers.length > 0) stateMachineOf(artboard).children.unshift(...exerciseLayers);
  placeMoves(exercise, moves, (track) => posedValue(keyed(track.objectId), track));

  const rml = printRml(rig);
  return { rml, hash: versionOf(rml) };
}

/** Fails on the first `Feather` in any of `elements`, naming the fill that holds it. */
function refuseFeathers(elements: RmlElement[]): void {
  const feathered = elements.flatMap(elementsIn).find((element) => element.children.some(isFeather));
  if (feathered !== undefined) throw new FeatheredFill(feathered.attributes.get('name') ?? `<${feathered.name}>`);
}

function isFeather(element: RmlElement): boolean {
  return element.name === 'Feather';
}

function artboardOf(rig: RmlElement): RmlElement {
  const [artboard, ...rest] = rig.children;
  if (rig.name !== 'Rive' || artboard?.name !== 'Artboard' || rest.length > 0) {
    throw new RigWithoutArtboard("The Rig's RML is a <Rive> holding one <Artboard>");
  }
  return artboard;
}

/**
 * Keeps only the ball design the Rig's `currentBall` names, without its mark, so no Exercise can have
 * another one. Every design keeps the ball's ids, so an Exercise keys whichever one is current.
 */
function includeCurrentBall(rig: RmlElement, artboard: RmlElement): void {
  const current = rig.attributes.get('currentBall');
  rig.attributes.delete('currentBall');
  const kept = keepOnlyMarked(artboard, 'ballDesign', current);
  if (current !== undefined && kept === 0) throw new UnknownBallDesign(current);
}

/** The View an Exercise is seen in when it names none. */
const defaultView = 'Front';

/**
 * Keeps only the Rig's drawings for the View the Exercise names (`<View name="Side"/>`), or the Front
 * View if it names none, without their marks. A part drawn per View keeps its ids in each, so an
 * Exercise keys it the same way in any View, and each View can stack the parts in its own order.
 */
function includeView(artboard: RmlElement, exercise: RmlElement): void {
  const named = exercise.children.find((element) => element.name === 'View');
  const view = named === undefined ? defaultView : requiredAttribute(named, 'name');
  const kept = keepOnlyMarked(artboard, 'view', view);
  if (named !== undefined && kept === 0) throw new UnknownView(view);
}

/** Leaves out every element marked `mark="…"` with another value than `value`, and returns how many it kept. */
function keepOnlyMarked(element: RmlElement, mark: string, value: string | undefined): number {
  let kept = 0;
  element.children = element.children.filter((child) => {
    const marked = child.attributes.get(mark);
    child.attributes.delete(mark);
    if (marked !== undefined && marked === value) kept += 1;
    return marked === undefined || marked === value;
  });
  for (const child of element.children) kept += keepOnlyMarked(child, mark, value);
  return kept;
}

/**
 * Includes the Rig's optional parts the Exercise chooses (`<Part name="Ball"/>`) and leaves out the rest.
 * Returns the ids left out, each with the name of its part.
 */
function chooseParts(artboard: RmlElement, exercise: RmlElement): Map<string, string> {
  const chosen = new Set(exercise.children.filter((element) => element.name === 'Part').map(partName));
  const optional = new Set(
    elementsIn(artboard).flatMap((element) => {
      const part = element.attributes.get('part');
      return part === undefined ? [] : [partMarked(part).name];
    }),
  );
  for (const part of chosen) if (!optional.has(part)) throw new UnknownPart(part);
  return includeChosenParts(artboard, chosen);
}

/** The Rig's `Exercise` state machine, the artboard's default; its own layers (the blink) play under every Exercise's. */
function stateMachineOf(artboard: RmlElement): RmlElement {
  const id = artboard.attributes.get('defaultStateMachineId');
  const stateMachine = artboard.children.find(
    (child) => child.name === 'StateMachine' && child.attributes.get('id') === id,
  );
  if (stateMachine === undefined) {
    throw new RigWithoutStateMachine("The Rig's artboard holds the state machine its defaultStateMachineId names");
  }
  return stateMachine;
}

function partName(part: RmlElement): string {
  return requiredAttribute(part, 'name');
}

/**
 * Keeps each of the Rig's optional parts (an element marked `part="Ball"`) if the Exercise chose it,
 * without the mark, and leaves it out if not, so an unchosen part is not in the `.riv` at all.
 * Returns the ids left out, each with the name of its part.
 */
function includeChosenParts(
  element: RmlElement,
  chosen: Set<string>,
  leftOut = new Map<string, string>(),
): Map<string, string> {
  element.children = element.children.filter((child) => {
    const mark = child.attributes.get('part');
    if (mark === undefined) return true;
    child.attributes.delete('part');
    const { name, standIn } = partMarked(mark);
    if (chosen.has(name) !== standIn) return true;
    for (const objectId of partsById(child).keys()) leftOut.set(objectId, name);
    return false;
  });
  for (const child of element.children) includeChosenParts(child, chosen, leftOut);
  return leftOut;
}

/**
 * A `part="…"` mark: `part="Knees"` is drawn only for an Exercise that chooses the Knees, and
 * `part="!Knees"` is its stand-in, drawn only for one that doesn't (a straight leg in place of a bent one).
 */
function partMarked(mark: string): { name: string; standIn: boolean } {
  return mark.startsWith('!') ? { name: mark.slice(1), standIn: true } : { name: mark, standIn: false };
}

/** Every id the Exercise poses or animates. */
function objectIdsKeyedBy(exercise: RmlElement): string[] {
  return elementsIn(exercise).flatMap((element) => element.attributes.get('objectId') ?? []);
}

function partsById(element: RmlElement): Map<string, RmlElement> {
  return new Map(
    elementsIn(element).flatMap((part) => {
      const id = part.attributes.get('id');
      return id === undefined ? [] : [[id, part] as const];
    }),
  );
}

/** The Rig part the Exercise keys with `objectId`, which the assembled Rig must have. */
function partKeyed(parts: Map<string, RmlElement>, leftOut: Map<string, string>, objectId: string): RmlElement {
  const part = parts.get(objectId);
  if (part !== undefined) return part;
  const leftOutOf = leftOut.get(objectId);
  if (leftOutOf !== undefined) throw new KeyOfUnchosenPart(leftOutOf, objectId);
  throw new KeyOfMissingPart(objectId);
}

/** Sets a Rig part's attributes to the Exercise's frame-0 pose. */
function pose(keyed: (objectId: string) => RmlElement, element: RmlElement): void {
  const { objectId, attributes } = poseOf(element);
  const part = keyed(objectId);
  for (const [name, value] of attributes) part.attributes.set(name, value);
}

function poseOf(element: RmlElement): { objectId: string; attributes: Map<string, string> } {
  const objectId = requiredAttribute(element, 'objectId');
  const attributes = new Map(element.attributes);
  attributes.delete('objectId');
  return { objectId, attributes };
}

/** What a Move adds its offsets to where the Exercise doesn't key the property: its pose of the Rig part, or the Rig's own. */
function posedValue(part: RmlElement, { objectId, property }: Track): number {
  const value = part.attributes.get(property) ?? unsetValues.get(property);
  if (value === undefined) throw new MoveOfUnposedProperty(objectId, property);
  return Number(value);
}

/** What Rive takes a property to be when the RML leaves it out. */
const unsetValues = new Map([
  ['x', '0'],
  ['y', '0'],
  ['rotation', '0'],
  ['scaleX', '1'],
  ['scaleY', '1'],
  ['opacity', '1'],
]);
