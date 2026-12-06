import { type Ref, useLayoutEffect, useRef } from 'react';
import { takeSignInArrival } from './arrival.ts';
import { AppIcon, Hat, travelClass } from './steini.tsx';

// Archivo's A at 900 and 125% width, measured in hundredths of an em on a line-height of 1: its
// advance, its ink from left to right, and its cap from top to baseline.
const a = { advance: 95.4, left: 0.8, right: 94.6, top: 14.7, baseline: 83.5 };

// The A wears Steini's hat (DESIGN.md): the band 60% of the A's width, its bottom 27% of the cap
// height below the peak, tilted 12° to the right, with outlines about 3% of the type size.
const width = a.right - a.left;
const scale = (0.6 * width) / 134;
const x = (a.left + a.right) / 2 + 0.01 * width;
const y = a.top + 0.27 * (a.baseline - a.top);
const stroke = 3.1 / scale;

/**
 * ÞJÁLFURINN on its white sticker plate: ÞJ in Album Cobalt, ÁLFURINN in Print Ink, so the *álfur*
 * reads on a second look, and the A wears Steini's hat for its accent. Size it with the font size.
 * The brand is a name, the same in every language.
 */
export function Wordmark({
  className = '',
  travelName,
  ref,
}: {
  className?: string;
  /** Its name in a view transition, so it travels to its place on the next screen. */
  travelName?: string | undefined;
  ref?: Ref<HTMLSpanElement>;
}) {
  return (
    <span
      ref={ref}
      role="img"
      aria-label="Þjálfurinn"
      className={`inline-flex items-center rounded-[0.2em] bg-sticker-white px-[0.42em] pt-[0.62em] pb-[0.3em] leading-none font-black tracking-[-0.01em] whitespace-nowrap text-print-ink uppercase shadow-[0_6px_14px_rgb(0_0_0/0.35),0_1px_2px_rgb(0_0_0/0.3)] [font-stretch:125%] ${travelName ? travelClass[travelName] : ''} ${className}`}
    >
      <span aria-hidden="true" className="text-album-cobalt">
        ÞJ
      </span>
      <span aria-hidden="true" className="relative inline-block">
        A
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${a.advance} 100`}
          className="pointer-events-none absolute top-0 left-0 h-[1em] overflow-visible"
          style={{ width: `${a.advance / 100}em` }}
        >
          <g transform={`translate(${x} ${y}) rotate(12) scale(${scale}) translate(-120 -120)`}>
            <g stroke="var(--color-print-ink)" strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round">
              <Hat ballStrokeWidth={stroke * 0.85} />
            </g>
          </g>
        </svg>
      </span>
      <span aria-hidden="true">LFURINN</span>
    </span>
  );
}

// Steini and the wordmark keep these names on every screen, so moving between screens carries them
// from one place to the next (the sign-in screen's middle to a header's corner, and back).
const steini = 'steini';
const wordmark = 'wordmark';

/**
 * The app icon to the left of the wordmark: the app's name in a header's top-left corner. Where a
 * header is short of room, `wordmarkClassName` can hide the plate and leave Steini on his own.
 * `travels` marks the one lockup on a screen that Steini moves to and from.
 */
export function Lockup({
  className = '',
  wordmarkClassName = '',
  travels = false,
}: {
  className?: string;
  wordmarkClassName?: string;
  travels?: boolean;
}) {
  const icon = useRef<HTMLSpanElement>(null);
  const plate = useRef<HTMLSpanElement>(null);

  // Opened from a sign-in link: Steini flies in from where he stood on the sign-in screen.
  useLayoutEffect(() => {
    if (!travels || !takeSignInArrival()) return;
    if (icon.current && plate.current) flyInFromSignIn(icon.current, plate.current);
  }, [travels]);

  return (
    <span className={`flex flex-none items-center gap-[0.55em] ${className}`}>
      <AppIcon ref={icon} travelName={travels ? steini : undefined} className="size-[2.1em]" />
      <Wordmark ref={plate} travelName={travels ? wordmark : undefined} className={wordmarkClassName} />
    </span>
  );
}

/** The sign-in screen's centred mark: a big Steini, his hat tip swaying, over the wordmark. */
export function CentredLogo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <AppIcon sway travelName={steini} className="size-[clamp(112px,32vw,152px)] -rotate-2" />
      <Wordmark travelName={wordmark} className="text-[clamp(26px,8.2vw,38px)]" />
    </div>
  );
}

const expoOut = 'cubic-bezier(0.16, 1, 0.3, 1)';
const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Plays the move a view transition makes from the sign-in screen, for a page load that has no
 * sign-in screen to morph from: each piece starts where `CentredLogo` draws it and settles in place.
 */
function flyInFromSignIn(icon: HTMLElement, plate: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  // CentredLogo's sizes, and roughly where the vertically centred sign-in puts it.
  const iconSize = clamp(112, 0.32 * width, 152);
  const iconY = Math.max(iconSize / 2 + 72, height / 2 - 250);
  const fontSize = clamp(26, 0.082 * width, 38);

  const iconBox = icon.getBoundingClientRect();
  const iconScale = iconSize / iconBox.width;
  from(icon, width / 2, iconY, iconBox, iconScale, -2, 0);

  const plateBox = plate.getBoundingClientRect();
  const plateScale = fontSize / Number.parseFloat(getComputedStyle(plate).fontSize);
  const plateY = iconY + iconSize / 2 + 24 + (plateBox.height * plateScale) / 2;
  // The wordmark follows a beat behind Steini.
  from(plate, width / 2, plateY, plateBox, plateScale, 0, 70);
  // The screen's content waits until they have passed over it.
  document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 360,
    delay: 280,
    easing: expoOut,
    fill: 'backwards',
  });
}

function from(element: HTMLElement, x: number, y: number, box: DOMRect, scale: number, tilt: number, delay: number) {
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  element.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${tilt}deg)` }, { transform: 'none' }],
    { duration: 600, delay: 60 + delay, easing: expoOut, fill: 'backwards' },
  );
}
