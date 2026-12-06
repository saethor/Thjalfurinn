// The assembler: one Exercise animation's RML, put together from the Rig and the Exercise (ADR 0022).
// A pure function over text, used by the local build and by `pnpm check`'s staleness step.

import { createHash } from 'node:crypto';
import { parseRml, printRml, type RmlElement } from './rml.ts';

export { RmlSyntaxError } from './rml.ts';

export type ExerciseSources = {
  /** The Rig's RML: one `<Artboard>` holding Steini, with the ids every Exercise keys. */
  rig: string;
  /**
   * One Exercise's RML: an `<Exercise>` of `<Pose>`s and the drill: its `<StateMachineLayer>`s, which join the
   * Rig's `Exercise` state machine, and their animations.
   */
  exercise: string;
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

export class PoseOfMissingPart extends Error {
  override name = 'PoseOfMissingPart';

  readonly objectId: string;

  constructor(objectId: string) {
    super(`The Exercise poses ${objectId}, but the Rig has no part with that id`);
    this.objectId = objectId;
  }
}

export function assembleExercise(sources: ExerciseSources): AssembledExercise {
  const rig = parseRml(sources.rig);
  const artboard = artboardOf(rig);
  const exercise = parseRml(sources.exercise);
  if (exercise.name !== 'Exercise')
    throw new NotAnExercise(`An Exercise's RML is an <Exercise>, not <${exercise.name}>`);

  const parts = partsById(artboard);
  const drillLayers: RmlElement[] = [];
  for (const element of exercise.children) {
    if (element.name === 'Pose') pose(parts, element);
    else if (element.name === 'StateMachineLayer') drillLayers.push(element);
    else artboard.children.push(element);
  }
  if (drillLayers.length > 0) stateMachineOf(artboard).children.unshift(...drillLayers);

  const rml = printRml(rig);
  return { rml, hash: createHash('sha256').update(rml).digest('hex').slice(0, 8) };
}

function artboardOf(rig: RmlElement): RmlElement {
  const [artboard, ...rest] = rig.children;
  if (rig.name !== 'Rive' || artboard?.name !== 'Artboard' || rest.length > 0) {
    throw new RigWithoutArtboard("The Rig's RML is a <Rive> holding one <Artboard>");
  }
  return artboard;
}

/** The Rig's `Exercise` state machine, the artboard's default; its own layers (the blink) play under every drill. */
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

function partsById(element: RmlElement, parts = new Map<string, RmlElement>()): Map<string, RmlElement> {
  const id = element.attributes.get('id');
  if (id !== undefined) parts.set(id, element);
  for (const child of element.children) partsById(child, parts);
  return parts;
}

/** Sets a Rig part's attributes to the Exercise's frame-0 pose. */
function pose(parts: Map<string, RmlElement>, element: RmlElement): void {
  const { objectId, attributes } = poseOf(element);
  const part = parts.get(objectId);
  if (part === undefined) throw new PoseOfMissingPart(objectId);
  for (const [name, value] of attributes) part.attributes.set(name, value);
}

function poseOf(element: RmlElement): { objectId: string; attributes: Map<string, string> } {
  const attributes = new Map(element.attributes);
  const objectId = attributes.get('objectId') ?? '';
  attributes.delete('objectId');
  return { objectId, attributes };
}
