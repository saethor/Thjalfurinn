/** A chevron: `forward` on a row that opens a screen, `back` on the link that leaves one. */
export function ChevronIcon({ className, direction }: { className: string; direction: 'forward' | 'back' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d={direction === 'back' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
