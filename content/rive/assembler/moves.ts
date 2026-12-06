// Moves (ADR 0022): shared motion, keyed once from frame 0 as offsets. An Exercise animation places one
// with `<Move name="…" frame="…"/>` in its `<LinearAnimation>`, and the assembler keys it there, adding
// each offset to the Exercise's value of that property at that frame, so a hop rides on whatever the
// Exercise is doing: its own keys' motion there, or its pose.

import { frameOf, motionBetween, round, travelling, valueAt } from './motion.ts';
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

/** What a Move's offsets on one track are added to where the Exercise doesn't key it. */
export type PosedValue = (track: Track) => number;

/**
 * Replaces each `<Move>` placed in the Exercise's animations with its keyframes, each one's offset added
 * to the Exercise's value of that property at that frame: its own keys' value there, or its pose.
 */
export function placeMoves(exercise: RmlElement, moves: Map<string, RmlElement>, posed: PosedValue): void {
  for (const animation of exercise.children) {
    if (animation.name === 'LinearAnimation') placeMovesIn(animation, moves, posed);
  }
}

/** One Move placed on one property: the frames it spans and its keyframes, moved there as offsets. */
type Placement = { move: string; first: number; last: number; offsets: RmlElement[] };

/** One property's keys in an animation: the Exercise's own, in frame order, and the Moves placed on it. */
type PlacedTrack = { track: Track; exerciseKeys: RmlElement[]; placements: Placement[] };

function placeMovesIn(animation: RmlElement, moves: Map<string, RmlElement>, posed: PosedValue): void {
  const placements = animation.children.filter((element) => element.name === 'Move');
  animation.children = animation.children.filter((element) => element.name !== 'Move');
  const placed = new Map<RmlElement, PlacedTrack>();
  for (const placement of placements) {
    const name = requiredAttribute(placement, 'name');
    const move = moves.get(name);
    if (move === undefined) throw new UnknownMove(name);
    const frame = Number(requiredAttribute(placement, 'frame'));
    for (const { track, keyFrames } of tracksOf(move)) {
      const keyed = keyedPropertyOf(animation, track);
      const onTrack = placed.get(keyed) ?? { track, exerciseKeys: byFrame(keyed.children), placements: [] };
      onTrack.placements.push(placementOf(name, keyFrames, frame, onTrack, requiredAttribute(animation, 'name')));
      placed.set(keyed, onTrack);
    }
  }
  for (const [keyed, onTrack] of placed) keyed.children = mergedKeys(onTrack, posed);
}

/** The Move placed at `frame` on a property, which neither another Move nor the Exercise keys within. */
function placementOf(
  move: string,
  keyFrames: RmlElement[],
  frame: number,
  { track, exerciseKeys, placements }: PlacedTrack,
  animation: string,
): Placement {
  const offsets = keyFrames.map((keyFrame) => at(keyFrame, frame + frameOf(keyFrame)));
  const frames = offsets.map(frameOf);
  const [first, last] = [Math.min(...frames), Math.max(...frames)];
  const other = placements.find((placed) => placed.first <= last && first <= placed.last);
  if (other !== undefined) throw new MovesOverlap(other.move, move, track.objectId, track.property);
  if (exerciseKeys.some((key) => frameOf(key) > first && frameOf(key) < last)) {
    throw new MoveOverlapsExerciseKeys(move, animation, track.objectId, track.property);
  }
  return { move, first, last, offsets };
}

/** A keyframe, its offset added to the Exercise's value at its frame and travelling on as each part should. */
type MergedKey = { keyFrame: RmlElement; from: Placement | 'Exercise' };

/**
 * The Exercise's keys and the placed Moves' keys as one track. An Exercise key at the end of a Move gives
 * way to the Move's. Between a Move's keys the property travels as the Move says; anywhere else, as the
 * Exercise's own keys move it.
 */
function mergedKeys({ track, exerciseKeys, placements }: PlacedTrack, posed: PosedValue): RmlElement[] {
  const base = (frame: number) => (exerciseKeys.length === 0 ? posed(track) : valueAt(exerciseKeys, frame));
  const ends = new Set(placements.flatMap(({ first, last }) => [first, last]));
  const merged: MergedKey[] = [
    ...exerciseKeys
      .filter((key) => !ends.has(frameOf(key)))
      .map((keyFrame) => ({ keyFrame, from: 'Exercise' as const })),
    ...placements.flatMap((placement) =>
      placement.offsets.map((offset) => ({ keyFrame: added(offset, base(frameOf(offset))), from: placement })),
    ),
  ].sort((a, b) => frameOf(a.keyFrame) - frameOf(b.keyFrame));
  return merged.map(({ keyFrame, from }, index) => {
    const next = merged[index + 1];
    if (next === undefined || next.from === from) return keyFrame;
    const travel = motionBetween(exerciseKeys, frameOf(keyFrame), frameOf(next.keyFrame));
    return travel === undefined ? keyFrame : travelling(keyFrame, travel);
  });
}

function byFrame(keyFrames: RmlElement[]): RmlElement[] {
  return [...keyFrames].sort((a, b) => frameOf(a) - frameOf(b));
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

/** A copy of a Move's keyframe, moved to `frame`. */
function at(keyFrame: RmlElement, frame: number): RmlElement {
  const attributes = new Map(keyFrame.attributes);
  attributes.set('frame', String(frame));
  return { name: keyFrame.name, attributes, children: keyFrame.children };
}

/** A copy of a Move's keyframe with `base` added to its offset. */
function added(keyFrame: RmlElement, base: number): RmlElement {
  const attributes = new Map(keyFrame.attributes);
  attributes.set('value', String(round(base + Number(attributes.get('value') ?? '0'))));
  return { name: keyFrame.name, attributes, children: keyFrame.children };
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
