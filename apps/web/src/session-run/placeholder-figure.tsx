/**
 * DESIGN.md's placeholder figure: an ink line figure with a white ball outlined in ink, for an
 * Exercise with no animation, or one that failed to load. Decorative: the Exercise's name is beside it.
 */
export function PlaceholderFigure({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="var(--color-print-ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g strokeWidth={9}>
        <circle cx="130" cy="40" r="21" />
        <path d="M130 61 L128 132" />
        <path d="M128 80 L92 112 M128 80 L166 104" />
        <path d="M128 132 L106 180 L98 226" />
        <path d="M128 132 L152 180 L160 226" />
      </g>
      <circle cx="130" cy="232" r="17" strokeWidth={6} fill="var(--color-sticker-white)" />
    </svg>
  );
}
