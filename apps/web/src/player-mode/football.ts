// A classic football: the truncated icosahedron, 12 black pentagons and 20 white hexagons, blown
// up onto a sphere. Each panel is a closed outline of unit vectors, its edges bent along the sphere
// so the ball reads round, not faceted.

export type Point3 = readonly [number, number, number];

export type Panel = {
  /** Pentagons are the black panels, hexagons the white. */
  kind: 'pentagon' | 'hexagon';
  /** The panel's outline on the unit sphere, in order around it. */
  outline: readonly Point3[];
};

const phi = (1 + Math.sqrt(5)) / 2;

/** Each panel edge is bent into this many straight steps along the sphere. */
const stepsPerEdge = 8;

function normalise([x, y, z]: Point3): Point3 {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

function dot(a: Point3, b: Point3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Point3, b: Point3): Point3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Every sign of every non-zero coordinate, in each of the three cyclic orders. */
function cyclicWithSigns([a, b, c]: Point3): Point3[] {
  const points: Point3[] = [];
  for (const sa of a === 0 ? [1] : [1, -1]) {
    for (const sb of b === 0 ? [1] : [1, -1]) {
      for (const sc of c === 0 ? [1] : [1, -1]) {
        const p: Point3 = [a * sa, b * sb, c * sc];
        points.push(p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]);
      }
    }
  }
  return points;
}

const corners = [
  ...cyclicWithSigns([0, 1, 3 * phi]),
  ...cyclicWithSigns([1, 2 + phi, 2 * phi]),
  ...cyclicWithSigns([phi, 2, phi ** 3]),
].map(normalise);

/** The corners nearest a panel's centre, in order around it. */
function panelCorners(centre: Point3, count: number): Point3[] {
  const nearest = [...corners].sort((a, b) => dot(b, centre) - dot(a, centre)).slice(0, count);
  const across = normalise(cross(centre, Math.abs(centre[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(centre, across);
  const angle = (p: Point3) => Math.atan2(dot(p, up), dot(p, across));
  return nearest.sort((a, b) => angle(a) - angle(b));
}

/** The corners joined along the sphere, not straight through it. */
function bentOutline(cornersInOrder: Point3[]): Point3[] {
  const outline: Point3[] = [];
  cornersInOrder.forEach((from, at) => {
    const to = cornersInOrder[(at + 1) % cornersInOrder.length] as Point3;
    for (let step = 0; step < stepsPerEdge; step++) {
      const t = step / stepsPerEdge;
      outline.push(
        normalise([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]),
      );
    }
  });
  return outline;
}

const pentagonCentres = cyclicWithSigns([0, 1, phi]).map(normalise);
/** (±1, ±1, ±1): its cyclic orders are the same eight points, so they're listed once. */
const cubeCorners: Point3[] = [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z): Point3 => [x, y, z])));
const hexagonCentres = [...cubeCorners, ...cyclicWithSigns([0, 1 / phi, phi])].map(normalise);

export const panels: readonly Panel[] = [
  ...hexagonCentres.map((centre) => ({ kind: 'hexagon' as const, outline: bentOutline(panelCorners(centre, 6)) })),
  ...pentagonCentres.map((centre) => ({ kind: 'pentagon' as const, outline: bentOutline(panelCorners(centre, 5)) })),
];

/** A turn of `angle` radians about the unit `axis`, as a function on points. */
export function turn(axis: Point3, angle: number): (p: Point3) => Point3 {
  const [x, y, z] = axis;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return ([px, py, pz]) => [
    (c + x * x * k) * px + (x * y * k - z * s) * py + (x * z * k + y * s) * pz,
    (y * x * k + z * s) * px + (c + y * y * k) * py + (y * z * k - x * s) * pz,
    (z * x * k - y * s) * px + (z * y * k + x * s) * py + (c + z * z * k) * pz,
  ];
}
