// The Exercise's own motion on one property, played the way Rive plays its keyframes: each keyframe
// says how the value travels to the next one (`hold`, linear, or a cubic curve nested in it), and the
// value holds at the first keyframe before it and at the last one after it. Pure functions over RML.

import { type RmlElement, requiredAttribute } from './rml.ts';

export class UnsupportedInterpolator extends Error {
  override name = 'UnsupportedInterpolator';

  readonly interpolator: string;

  constructor(interpolator: string) {
    super(`A Move is placed over the Exercise's ${interpolator}, which the assembler can't play`);
    this.interpolator = interpolator;
  }
}

/** The frame a keyframe is at. */
export function frameOf(keyFrame: RmlElement): number {
  return Number(keyFrame.attributes.get('frame') ?? '0');
}

/** The value the keyframes give their property at `frame`. `keyFrames` are in frame order. */
export function valueAt(keyFrames: RmlElement[], frame: number): number {
  const first = keyFrames[0];
  if (first === undefined) throw new RangeError('A property with no keyframes has no value');
  const segment = segmentAround(keyFrames, frame, frame);
  if (segment === undefined) return keyedValue(frame <= frameOf(first) ? first : (keyFrames.at(-1) ?? first));
  const { from, to } = segment;
  if (holds(from)) return keyedValue(from);
  return pointAt(curveOf(from, to), fractionOf(segment, frame)).value;
}

/**
 * How a keyframe at `start` should travel to the next one at `end` so the property moves between them
 * as `keyFrames` move it: their segment's curve, cut down to that stretch. Undefined when they hold it
 * still there, so any way of travelling keeps it still.
 */
export function motionBetween(keyFrames: RmlElement[], start: number, end: number): Travel | undefined {
  const segment = segmentAround(keyFrames, start, end);
  if (segment === undefined) return undefined;
  const { from, to } = segment;
  if (holds(from)) return end === frameOf(to) && keyedValue(from) !== keyedValue(to) ? { type: 'hold' } : undefined;
  const interpolator = interpolatorOf(from);
  if (interpolator === undefined) return { type: from.attributes.get('interpolationType') ?? 'linear' };
  const curve = curveOf(from, to);
  if (isStill(curve)) return undefined;
  return cut(curve, interpolator.name, fractionOf(segment, start), fractionOf(segment, end));
}

/** How a keyframe travels to the next: its `interpolationType` and the curve nested in it, if any. */
export type Travel = { type: string; interpolator?: RmlElement };

/** A copy of `keyFrame` that travels to the next keyframe as `travel` says. */
export function travelling(keyFrame: RmlElement, travel: Travel): RmlElement {
  const attributes = new Map(keyFrame.attributes);
  attributes.set('interpolationType', travel.type);
  return { name: keyFrame.name, attributes, children: travel.interpolator === undefined ? [] : [travel.interpolator] };
}

type Segment = { from: RmlElement; to: RmlElement };

/** The keyframe last at or before `start` and the next one, if that one is at or after `end`. */
function segmentAround(keyFrames: RmlElement[], start: number, end: number): Segment | undefined {
  const index = keyFrames.findLastIndex((keyFrame) => frameOf(keyFrame) <= start);
  const from = keyFrames[index];
  const to = keyFrames[index + 1];
  if (from === undefined || to === undefined || frameOf(to) < end) return undefined;
  return { from, to };
}

function fractionOf({ from, to }: Segment, frame: number): number {
  return (frame - frameOf(from)) / (frameOf(to) - frameOf(from));
}

function keyedValue(keyFrame: RmlElement): number {
  return Number(keyFrame.attributes.get('value') ?? '0');
}

/** A keyframe with no `interpolationType` holds too: Rive's default. */
function holds(keyFrame: RmlElement): boolean {
  return (keyFrame.attributes.get('interpolationType') ?? 'hold') === 'hold';
}

function interpolatorOf(keyFrame: RmlElement): RmlElement | undefined {
  return keyFrame.children.find((child) => child.name.endsWith('Interpolator'));
}

/** A point on a segment: how far through its time, and the value there. */
type Point = { time: number; value: number };

/** A segment as one cubic Bézier through time and value. */
type Curve = [Point, Point, Point, Point];

function curveOf(from: RmlElement, to: RmlElement): Curve {
  const [a, b] = [keyedValue(from), keyedValue(to)];
  const interpolator = interpolatorOf(from);
  const at = (time: number, value: number): Point => ({ time, value });
  if (interpolator === undefined)
    return [at(0, a), at(1 / 3, a + (b - a) / 3), at(2 / 3, a + ((b - a) * 2) / 3), at(1, b)];
  const handle = (name: string) => Number(requiredAttribute(interpolator, name));
  switch (interpolator.name) {
    case 'CubicEaseInterpolator':
      return [
        at(0, a),
        at(handle('x1'), a + (b - a) * handle('y1')),
        at(handle('x2'), a + (b - a) * handle('y2')),
        at(1, b),
      ];
    case 'CubicValueInterpolator':
      return [at(0, a), at(handle('x1'), handle('y1')), at(handle('x2'), handle('y2')), at(1, b)];
    default:
      throw new UnsupportedInterpolator(interpolator.name);
  }
}

function isStill([p0, p1, p2, p3]: Curve): boolean {
  return p0.value === p1.value && p1.value === p2.value && p2.value === p3.value;
}

/** The point at `fraction` of the segment's time. */
function pointAt(curve: Curve, fraction: number): Point {
  return bezier(curve, parameterAt(curve, fraction));
}

/** The curve's parameter where its time is `fraction`, its time rising with the parameter. */
function parameterAt(curve: Curve, fraction: number): number {
  let [low, high] = [0, 1];
  for (let step = 0; step < 60; step += 1) {
    const middle = (low + high) / 2;
    if (bezier(curve, middle).time < fraction) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function bezier([p0, p1, p2, p3]: Curve, t: number): Point {
  const along = (key: keyof Point) =>
    (1 - t) ** 3 * p0[key] + 3 * (1 - t) ** 2 * t * p1[key] + 3 * (1 - t) * t ** 2 * p2[key] + t ** 3 * p3[key];
  return { time: along('time'), value: along('value') };
}

function slope([p0, p1, p2, p3]: Curve, t: number): Point {
  const along = (key: keyof Point) =>
    3 * (1 - t) ** 2 * (p1[key] - p0[key]) + 6 * (1 - t) * t * (p2[key] - p1[key]) + 3 * t ** 2 * (p3[key] - p2[key]);
  return { time: along('time'), value: along('value') };
}

/** The curve between two fractions of its time, as the interpolator a keyframe nests to travel it. */
function cut(curve: Curve, kind: string, start: number, end: number): Travel {
  const [s, e] = [parameterAt(curve, start), parameterAt(curve, end)];
  const [q0, q3] = [bezier(curve, s), bezier(curve, e)];
  const handleFrom = (point: Point, direction: Point, sign: number): Point => ({
    time: point.time + (sign * (e - s) * direction.time) / 3,
    value: point.value + (sign * (e - s) * direction.value) / 3,
  });
  const q1 = handleFrom(q0, slope(curve, s), 1);
  const q2 = handleFrom(q3, slope(curve, e), -1);
  const time = (point: Point) => round((point.time - q0.time) / (q3.time - q0.time));
  const rise = q3.value - q0.value;
  if (kind === 'CubicEaseInterpolator' && Math.abs(rise) > 1e-9) {
    const eased = (point: Point) => round((point.value - q0.value) / rise);
    return interpolated('cubic', 'CubicEaseInterpolator', [time(q1), eased(q1), time(q2), eased(q2)]);
  }
  return interpolated('cubicValue', 'CubicValueInterpolator', [time(q1), round(q1.value), time(q2), round(q2.value)]);
}

function interpolated(type: string, name: string, [x1, y1, x2, y2]: number[]): Travel {
  const handles = { x1, y1, x2, y2 };
  return {
    type,
    interpolator: { name, attributes: new Map(Object.entries(handles).map(([k, v]) => [k, String(v)])), children: [] },
  };
}

/** Rounds away float error, so 1 + 0.03 prints as 1.03. */
export function round(value: number): number {
  return Number(value.toFixed(6));
}
