// The assembler: one Exercise animation's RML, put together from the Rig and the Exercise (ADR 0022).
// A pure function over text, used by the local build and by `pnpm check`'s staleness step.

import { createHash } from 'node:crypto';
import { movesByName, placeMoves } from './moves.ts';
import { parseRml, printRml, type RmlElement, requiredAttribute } from './rml.ts';

export { MoveOverlapsExerciseKeys, MovesOverlap, NotAMove, UnknownMove } from './moves.ts';
export { MissingAttribute, RmlSyntaxError } from './rml.ts';

export type ExerciseSources = {
  /**
   * The Rig's RML: one `<Artboard>` holding Steini, with the ids every Exercise keys. Its ball designs
   * are marked `ballDesign="…"`, and `currentBall="…"` on its `<Rive>` names the one every Exercise gets.
   */
  rig: string;
  /**
   * One Exercise's RML: an `<Exercise>` of the optional parts it chooses (`<Part name="Ball"/>`), its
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
  const chosen = new Set(exercise.children.filter((element) => element.name === 'Part').map(partName));
  const optional = optionalParts(artboard);
  for (const part of chosen) if (!optional.has(part)) throw new UnknownPart(part);
  const leftOut = includeChosenParts(artboard, chosen);

  const parts = partsById(artboard);
  const keyed = (objectId: string) => partKeyed(parts, leftOut, objectId);
  for (const objectId of objectIdsKeyedBy(exercise)) keyed(objectId);
  const exerciseLayers: RmlElement[] = [];
  for (const element of exercise.children) {
    if (element.name === 'Pose') pose(keyed, element);
    else if (element.name === 'StateMachineLayer') exerciseLayers.push(element);
    else if (element.name !== 'Part') artboard.children.push(element);
  }
  if (exerciseLayers.length > 0) stateMachineOf(artboard).children.unshift(...exerciseLayers);
  placeMoves(exercise, moves, (objectId, property) => posedValue(keyed(objectId), objectId, property));

  const rml = printRml(rig);
  return { rml, hash: createHash('sha256').update(rml).digest('hex').slice(0, 8) };
}

/** Fails on the first `Feather` in any of `elements`, naming the fill that holds it. */
function refuseFeathers(elements: RmlElement[]): void {
  for (const element of elements) {
    if (element.children.some((child) => child.name === 'Feather')) {
      throw new FeatheredFill(element.attributes.get('name') ?? `<${element.name}>`);
    }
    refuseFeathers(element.children);
  }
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
  const kept = keepOnlyDesign(artboard, current);
  if (current !== undefined && kept === 0) throw new UnknownBallDesign(current);
}

/** Leaves out every ball design but `current`, and returns how many it kept. */
function keepOnlyDesign(element: RmlElement, current: string | undefined): number {
  let kept = 0;
  element.children = element.children.filter((child) => {
    const design = child.attributes.get('ballDesign');
    child.attributes.delete('ballDesign');
    if (design !== undefined && design === current) kept += 1;
    return design === undefined || design === current;
  });
  for (const child of element.children) kept += keepOnlyDesign(child, current);
  return kept;
}

function optionalParts(element: RmlElement, parts = new Set<string>()): Set<string> {
  const part = element.attributes.get('part');
  if (part !== undefined) parts.add(part);
  for (const child of element.children) optionalParts(child, parts);
  return parts;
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
    const part = child.attributes.get('part');
    if (part === undefined) return true;
    child.attributes.delete('part');
    if (chosen.has(part)) return true;
    for (const objectId of partsById(child).keys()) leftOut.set(objectId, part);
    return false;
  });
  for (const child of element.children) includeChosenParts(child, chosen, leftOut);
  return leftOut;
}

/** Every id the Exercise poses or animates. */
function objectIdsKeyedBy(element: RmlElement): string[] {
  const objectId = element.attributes.get('objectId');
  return [...(objectId === undefined ? [] : [objectId]), ...element.children.flatMap(objectIdsKeyedBy)];
}

function partsById(element: RmlElement, parts = new Map<string, RmlElement>()): Map<string, RmlElement> {
  const id = element.attributes.get('id');
  if (id !== undefined) parts.set(id, element);
  for (const child of element.children) partsById(child, parts);
  return parts;
}

/** The Rig part the Exercise keys with `objectId`, which the assembled Rig must have. */
function partKeyed(parts: Map<string, RmlElement>, leftOut: Map<string, string>, objectId: string): RmlElement {
  const leftOutOf = leftOut.get(objectId);
  if (leftOutOf !== undefined) throw new KeyOfUnchosenPart(leftOutOf, objectId);
  const part = parts.get(objectId);
  if (part === undefined) throw new KeyOfMissingPart(objectId);
  return part;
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

/** What a Move adds its offsets to: the Exercise's pose of a Rig part's property, or the Rig's own. */
function posedValue(part: RmlElement, objectId: string, property: string): number {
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
