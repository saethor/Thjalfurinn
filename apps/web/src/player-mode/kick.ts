import { reportError } from '../error-reports.ts';
import { type Panel, type Point3, panels, turn } from './football.ts';

// The right PIN typed: a football is kicked up from under the screen, curls in, and flies at
// the Player until it fills the whole screen with its centre on the very key they typed last. The next
// screen is put up behind it, and the ball carries on through, past the Player, and is gone.

export type Spot = { x: number; y: number };

/** Up from below and in at the Player. */
const flightMs = 480;
/** Past the Player and gone: quicker than the way in. */
const throughMs = 240;
/** Covering and going through, the ball keeps turning, slowly. */
const throughTurnPerMs = 0.0008;
/** The turns the ball makes in flight, slowing as it arrives so the full-screen ball is sharp. */
const flightTurn = Math.PI * 3.2;
/** Topspin from a kick, tipped a little so it isn't a plain roll. */
const spinAxis = normalise([1, 0.28, 0.18]);
/** How much bigger than covering the ball grows as it passes. */
const throughGrowth = 1.9;

function normalise([x, y, z]: Point3): Point3 {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInQuad = (t: number) => t * t;

/**
 * Plays the kick to `spot` and calls `behind` once the ball covers the screen; the ball goes on
 * through once what `behind` returns has settled. Without motion, only `behind` runs, told the
 * screen is not `covered`, so the screen change can fade as any other does.
 */
export async function kickTo(spot: Spot, behind: (covered: boolean) => Promise<unknown>): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await behind(false);
    return;
  }

  let ball: Ball;
  try {
    ball = new Ball(spot);
  } catch (error) {
    // No ball to kick: the Player still gets where they were going.
    reportError(error);
    await behind(false);
    return;
  }
  try {
    await ball.flyIn();
    // A slow screen keeps the ball turning, never a still picture filling the screen.
    const stopTurning = ball.keepTurning();
    try {
      await behind(true);
      // The next screen has been drawn before the ball moves off it.
      await nextFrame();
      await nextFrame();
    } finally {
      stopTurning();
    }
    await ball.goThrough();
  } finally {
    ball.remove();
  }
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

class Ball {
  private readonly canvas = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;
  private readonly width = window.innerWidth;
  private readonly height = window.innerHeight;
  private readonly ink: string;
  private readonly white: string;
  private readonly start: Spot;
  private readonly bend: Spot;
  private readonly startRadius: number;
  /** Just past the farthest corner from the spot: the whole screen is ball. */
  private readonly coverRadius: number;
  private angle = 0;

  private readonly spot: Spot;

  constructor(spot: Spot) {
    this.spot = spot;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * scale);
    this.canvas.height = Math.round(this.height * scale);
    this.canvas.setAttribute('aria-hidden', 'true');
    // Over everything, and taking every tap, so nothing is opened twice on the way.
    Object.assign(this.canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      zIndex: '2147483647',
      touchAction: 'none',
    });
    const context = this.canvas.getContext('2d');
    if (context === null) throw new Error('No 2D canvas for the kick');
    context.scale(scale, scale);
    this.context = context;

    const colours = getComputedStyle(document.documentElement);
    this.ink = colours.getPropertyValue('--color-print-ink').trim() || '#0d0f1a';
    this.white = colours.getPropertyValue('--color-sticker-white').trim() || '#ffffff';

    const { width, height } = this;
    this.coverRadius =
      Math.max(
        Math.hypot(spot.x, spot.y),
        Math.hypot(width - spot.x, spot.y),
        Math.hypot(spot.x, height - spot.y),
        Math.hypot(width - spot.x, height - spot.y),
      ) + 2;
    this.startRadius = Math.max(14, Math.min(width, height) * 0.06);
    // Kicked from under the far side of the screen, so it crosses on its way in.
    const fromLeft = spot.x > width / 2;
    this.start = { x: width * (fromLeft ? 0.2 : 0.8), y: height + this.startRadius * 1.5 };
    // It curls up into where it lands: a ball in flight, not a slide.
    this.bend = { x: (this.start.x + spot.x) / 2, y: spot.y - height * 0.12 };

    document.body.append(this.canvas);
  }

  remove() {
    this.canvas.remove();
  }

  /** Up from below and in at the Player, until it covers the screen. */
  flyIn(): Promise<void> {
    return this.play(flightMs, (t) => {
      // Growing by the same share each moment, a little faster at the end as it comes at the Player,
      // and closing on the spot as it grows, so it lands there just as it covers the screen.
      const radius = this.startRadius * (this.coverRadius / this.startRadius) ** (t ** 1.25);
      const along = 1 - (1 - t) ** 2;
      const x = quadratic(this.start.x, this.bend.x, this.spot.x, along);
      const y = quadratic(this.start.y, this.bend.y, this.spot.y, along);
      this.angle = flightTurn * easeOutCubic(t);
      this.draw(x, y, radius, 0);
    });
  }

  /** Turns the covering ball slowly until stopped. */
  keepTurning(): () => void {
    let last: number | undefined;
    const tick = (now: number) => {
      this.angle += throughTurnPerMs * (now - (last ?? now));
      last = now;
      this.draw(this.spot.x, this.spot.y, this.coverRadius, 0);
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }

  /** On past the Player: the next screen opens out from the tapped spot as the ball rushes by. */
  goThrough(): Promise<void> {
    const from = this.angle;
    return this.play(throughMs, (t) => {
      const passing = easeInQuad(t);
      this.angle = from + throughTurnPerMs * throughMs * t;
      this.draw(
        this.spot.x,
        this.spot.y,
        this.coverRadius * (1 + (throughGrowth - 1) * passing),
        this.coverRadius * passing,
      );
    });
  }

  private play(duration: number, frame: (t: number) => void): Promise<void> {
    return new Promise((resolve) => {
      let began: number | undefined;
      const tick = (now: number) => {
        began ??= now;
        const t = Math.min(1, (now - began) / duration);
        frame(t);
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  }

  /** The ball at (`x`, `y`), with the next screen showing through a `hole` round the tapped spot. */
  private draw(x: number, y: number, radius: number, hole: number) {
    const { context: c } = this;
    c.clearRect(0, 0, this.width, this.height);
    const turned = turn(spinAxis, this.angle);

    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fillStyle = this.white;
    c.fill();

    c.save();
    c.clip();
    // The black pentagons, then the seams, which every hexagon's outline carries.
    c.fillStyle = this.ink;
    for (const panel of panels) {
      if (panel.kind === 'pentagon') this.fillPanel(panel, turned, x, y, radius);
    }
    c.strokeStyle = this.ink;
    c.globalAlpha = 0.4;
    c.lineWidth = Math.max(1, radius * 0.012);
    c.lineJoin = 'round';
    for (const panel of panels) {
      if (panel.kind === 'hexagon') this.strokeSeams(panel, turned, x, y, radius);
    }

    // Lit from above left: the ball darkens towards its far edge, like a printed ball, not a glow.
    c.globalAlpha = 1;
    const light = c.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
    light.addColorStop(0, 'rgb(13 15 26 / 0)');
    light.addColorStop(0.6, 'rgb(13 15 26 / 0.04)');
    light.addColorStop(1, 'rgb(13 15 26 / 0.32)');
    c.fillStyle = light;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    c.restore();

    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.lineWidth = Math.max(1.5, radius * 0.02);
    c.strokeStyle = this.ink;
    c.stroke();

    if (hole > 0) {
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      c.arc(this.spot.x, this.spot.y, hole, 0, Math.PI * 2);
      c.fill();
      c.globalCompositeOperation = 'source-over';
    }
  }

  /** A panel's face: the part round the back is pressed flat onto the ball's edge. */
  private fillPanel(panel: Panel, turned: (p: Point3) => Point3, x: number, y: number, radius: number) {
    const points = panel.outline.map(turned);
    if (points.every(([, , z]) => z < 0)) return;
    const { context: c } = this;
    c.beginPath();
    points.forEach(([px, py, pz], at) => {
      const flat = pz < 0 ? 1 / Math.hypot(px, py) : 1;
      const sx = x + px * flat * radius;
      const sy = y - py * flat * radius;
      if (at === 0) c.moveTo(sx, sy);
      else c.lineTo(sx, sy);
    });
    c.closePath();
    c.fill();
  }

  /** A panel's seams, only where they face the Player. */
  private strokeSeams(panel: Panel, turned: (p: Point3) => Point3, x: number, y: number, radius: number) {
    const points = panel.outline.map(turned);
    const { context: c } = this;
    c.beginPath();
    points.forEach(([px, py, pz], at) => {
      const [nx, ny, nz] = points[(at + 1) % points.length] as Point3;
      if (pz < 0 || nz < 0) return;
      c.moveTo(x + px * radius, y - py * radius);
      c.lineTo(x + nx * radius, y - ny * radius);
    });
    c.stroke();
  }
}

function quadratic(from: number, bend: number, to: number, t: number): number {
  const u = 1 - t;
  return u * u * from + 2 * u * t * bend + t * t * to;
}
