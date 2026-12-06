import type { Ref } from 'react';

// Steini, drawn as in prototypes/brand/steini.html (Steinn) on a 240-unit grid, in the album's own
// colours and never a Skill hue (DESIGN.md, "Steini and the Wordmark").

// Named only where motion is welcome: under reduced motion the logo fades with the screen instead.
// Spelled out in full so Tailwind finds the classes.
export const travelClass: Record<string, string> = {
  steini: 'motion-safe:[view-transition-name:steini]',
  wordmark: 'motion-safe:[view-transition-name:wordmark]',
};

const ink = 'var(--color-print-ink)';
const white = 'var(--color-sticker-white)';
const pentagon = '206,56.5 211.2,60.3 209.2,66.4 202.8,66.4 200.8,60.3';

/** How one layer of the drawing is painted: in its colours, or as the fat white die-cut behind it. */
type Paint = { cut: boolean };

function fill(colour: string, { cut }: Paint): { fill: string } {
  return cut ? { fill: white } : { fill: colour };
}

/**
 * Steini's hat: a cobalt cone, a Deep Cobalt band and a football on the flopped tip. Drawn with the
 * band's bottom centre near (120, 122). The wordmark's A wears this same hat, never a redrawing.
 */
export function Hat({
  cut = false,
  sway = false,
  ballStrokeWidth,
}: {
  cut?: boolean;
  sway?: boolean;
  /** The football's outline, thinner than the cone's where the hat is drawn small. */
  ballStrokeWidth?: number;
}) {
  const paint = { cut };
  return (
    <>
      {/* Only the cone and its football sway, from the band, like a hat tip in a breeze. */}
      <g className={sway ? 'origin-bottom-left [transform-box:fill-box] motion-safe:animate-sway' : undefined}>
        <path
          {...fill('var(--color-album-cobalt)', paint)}
          d="M60 118 Q58 64 96 36 Q122 16 152 18 Q190 22 204 54 Q184 44 158 50 Q166 86 180 118 Z"
        />
        <circle {...fill(white, paint)} cx="206" cy="62" r="13" strokeWidth={ballStrokeWidth} />
        <polygon {...fill(ink, paint)} points={pentagon} stroke={cut ? undefined : 'none'} />
      </g>
      <path {...fill('var(--color-album-cobalt-deep)', paint)} d="M54 108 Q120 92 186 108 L188 126 Q120 112 52 126 Z" />
    </>
  );
}

/** Steini's head (the stone, its ears, the hat and his idle face), without his arms and feet. */
function Head({ cut, sway }: { cut: boolean; sway: boolean }) {
  const paint = { cut };
  const stone = fill('var(--color-peel-grey)', paint);
  const speckle = fill('#9aa1b2', paint);
  const noStroke = cut ? undefined : 'none';
  return (
    <g
      stroke={cut ? white : ink}
      strokeWidth={cut ? 26 : 6}
      strokeLinejoin="round"
      strokeLinecap="round"
      filter={cut ? 'drop-shadow(0 3px 3px rgb(0 0 0 / 0.35))' : undefined}
    >
      <path {...stone} d="M66 128 Q40 116 22 100 Q36 134 66 152 Z" />
      <path {...stone} d="M182 128 Q208 116 226 100 Q212 134 182 152 Z" />
      <path {...stone} d="M60 210 Q30 160 58 120 Q84 80 126 80 Q182 82 194 140 Q206 180 178 210 Q122 222 60 210 Z" />
      <g stroke={noStroke}>
        <circle {...speckle} cx="80" cy="190" r="4" />
        <circle {...speckle} cx="170" cy="196" r="5" />
        <circle {...speckle} cx="152" cy="218" r="3.5" />
        <circle {...speckle} cx="98" cy="214" r="3" />
      </g>
      <g transform="translate(6 -8)">
        <Hat cut={cut} sway={sway} />
      </g>
      {!cut && (
        <g transform="translate(128 146) scale(.92)">
          <g fill={ink} stroke="none">
            <ellipse cx="-18" cy="0" rx="9" ry="12" />
            <ellipse cx="18" cy="0" rx="9" ry="12" />
          </g>
          <g fill={white} stroke="none">
            <circle cx="-15" cy="-5" r="3.5" />
            <circle cx="21" cy="-5" r="3.5" />
          </g>
          <path fill="none" d="M-32 -20 Q-19 -27 -7 -20 M7 -20 Q19 -27 32 -20" />
          <ellipse fill="var(--color-cobalt-ink-tint)" strokeWidth="4" cx="0" cy="13" rx="6" ry="5" />
          <path fill="none" d="M-18 24 Q0 38 18 24" />
        </g>
      )}
    </g>
  );
}

/**
 * The app icon: Steini's head and hat, die-cut with a thick white border and lifted, on the Deep
 * Cobalt page with its dot screen, with 22.5% corners. Size it with `className`.
 */
export function AppIcon({
  className = '',
  sway = false,
  travelName,
  ref,
}: {
  className?: string;
  sway?: boolean;
  /** Its name in a view transition, so it travels to its place on the next screen. */
  travelName?: string | undefined;
  ref?: Ref<HTMLSpanElement>;
}) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`block flex-none overflow-hidden rounded-[22.5%] bg-album-cobalt-deep shadow-[0_2px_6px_rgb(0_0_0/0.35)] ${travelName ? travelClass[travelName] : ''} ${className}`}
      style={{
        backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.08) 1.6px, transparent 1.8px)',
        backgroundSize: '12px 12px',
      }}
    >
      <svg aria-hidden="true" viewBox="-12 -26 264 264" className="block size-full overflow-visible">
        <Head cut sway={sway} />
        <Head cut={false} sway={sway} />
      </svg>
    </span>
  );
}
