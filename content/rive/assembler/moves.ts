// Moves (ADR 0022): shared motion, keyed once from frame 0 as offsets from the pose. An Exercise
// animation places one with `<Move name="…" frame="…"/>` in its `<LinearAnimation>`, and the assembler keys it there,
// adding each offset to the Exercise's pose of that property, so a hop works in any stance.

import { parseRml, type RmlElement, requiredAttribute } from './rml.ts';

export class UnknownMove extends Error {
  override name = 'UnknownMove';

  readonly move: string;

  constructor(move: string) {
    super(`The Exercise places the ${move} Move, but the Rig has no <Move name="${move}">`);
    this.move = move;
  }
}

export class MoveOverlapsExerciseKeys extends Error {
  override name = 'MoveOverlapsExerciseKeys';

  readonly move: string;
  readonly animation: string;
  readonly objectId: string;
  readonly property: string;

  constructor(move: string, animation: string, objectId: string, property: string) {
    super(
      `The ${move} Move and the Exercise's ${animation} animation both key ${property} of ${objectId} at overlapping frames`,
    );
    this.move = move;
    this.animation = animation;
    this.objectId = objectId;
    this.property = property;
  }
}

export class MovesOverlap extends Error {
  override name = 'MovesOverlap';

  readonly first: string;
  readonly second: string;
  readonly objectId: string;
  readonly property: string;

  constructor(first: string, second: string, objectId: string, property: string) {
    super(`The ${first} and ${second} Moves both key ${property} of ${objectId} at overlapping frames`);
    this.first = first;
    this.second = second;
    this.objectId = objectId;
    this.property = property;
  }
}

export class NotAMove extends Error {
  override name = 'NotAMove';
}

/** The Rig's Moves by name, read from their RML. */
export function movesByName(sources: string[]): Map<string, RmlElement> {
  const moves = new Map<string, RmlElement>();
  for (const source of sources) {
    const move = parseRml(source);
    const name = move.attributes.get('name');
    if (move.name !== 'Move' || name === undefined) throw new NotAMove('A Move\'s RML is a <Move name="…">');
    moves.set(name, move);
  }
  return moves;
}

/** One property of one Rig part, which a Move or an Exercise keys. */
export type Track = { objectId: string; property: string };

/** What a Move's offsets on one track are added to. */
export type PosedValue = (track: Track) => number;

/** Replaces each `<Move>` placed in the Exercise's animations with its keyframes, added to the pose. */
export function placeMoves(exercise: RmlElement, moves: Map<string, RmlElement>, posed: PosedValue): void {
  for (const animation of exercise.children) {
    if (animation.name === 'LinearAnimation') placeMovesIn(animation, moves, posed);
  }
}

function placeMovesIn(animation: RmlElement, moves: Map<string, RmlElement>, posed: PosedValue): void {
  const placements = animation.children.filter((element) => element.name === 'Move');
  animation.children = animation.children.filter((element) => element.name !== 'Move');
  const placedOn = new Map<RmlElement, Span[]>();
  for (const placement of placements) {
    const name = requiredAttribute(placement, 'name');
    const move = moves.get(name);
    if (move === undefined) throw new UnknownMove(name);
    const frame = Number(requiredAttribute(placement, 'frame'));
    for (const { track, keyFrames } of tracksOf(move)) {
      const { objectId, property } = track;
      const pose = posed(track);
      const moved = keyFrames.map((keyFrame) => placed(keyFrame, frame, pose));
      const span = spanOf(name, moved);
      const keyed = keyedPropertyOf(animation, track);
      const spans = placedOn.get(keyed) ?? [];
      const other = spans.find(({ first, last }) => first <= span.last && span.first <= last);
      if (other !== undefined) throw new MovesOverlap(other.move, name, objectId, property);
      // Any key already within the span is the Exercise's own: another Move's would have overlapped above.
      if (keyed.children.some((key) => frameOf(key) >= span.first && frameOf(key) <= span.last)) {
        throw new MoveOverlapsExerciseKeys(name, requiredAttribute(animation, 'name'), objectId, property);
      }
      keyed.children = [...keyed.children, ...moved].sort((a, b) => frameOf(a) - frameOf(b));
      placedOn.set(keyed, [...spans, span]);
    }
  }
}

/** The frames one placed Move keys on one property, its ends included. */
type Span = { move: string; first: number; last: number };

function spanOf(move: string, keyFrames: RmlElement[]): Span {
  const frames = keyFrames.map(frameOf);
  return { move, first: Math.min(...frames), last: Math.max(...frames) };
}

function tracksOf(move: RmlElement): { track: Track; keyFrames: RmlElement[] }[] {
  return move.children.flatMap((keyedObject) =>
    keyedObject.children.map((keyedProperty) => ({
      track: {
        objectId: requiredAttribute(keyedObject, 'objectId'),
        property: requiredAttribute(keyedProperty, 'property'),
      },
      keyFrames: keyedProperty.children,
    })),
  );
}

function frameOf(keyFrame: RmlElement): number {
  return Number(keyFrame.attributes.get('frame') ?? '0');
}

/** A copy of a Move's keyframe, moved to `frame` and added to `pose`. */
function placed(keyFrame: RmlElement, frame: number, pose: number): RmlElement {
  const attributes = new Map(keyFrame.attributes);
  attributes.set('value', String(round(pose + Number(attributes.get('value') ?? '0'))));
  attributes.set('frame', String(frame + Number(attributes.get('frame') ?? '0')));
  return { name: keyFrame.name, attributes, children: keyFrame.children };
}

/** Rounds away the float error of adding an offset, so 1 + 0.03 prints as 1.03. */
function round(value: number): number {
  return Number(value.toFixed(6));
}

function keyedPropertyOf(animation: RmlElement, { objectId, property }: Track): RmlElement {
  const keyedObject = childWith(animation, 'KeyedObject', 'objectId', objectId);
  return childWith(keyedObject, 'KeyedProperty', 'property', property);
}

/** The child `<name key="value">`, added if there is none. */
function childWith(parent: RmlElement, name: string, key: string, value: string): RmlElement {
  const found = parent.children.find((child) => child.name === name && child.attributes.get(key) === value);
  if (found !== undefined) return found;
  const added: RmlElement = { name, attributes: new Map([[key, value]]), children: [] };
  parent.children.push(added);
  return added;
}
