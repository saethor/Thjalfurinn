export function CheckIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A pennant: the weeks the Player reached their Weekly Goal. */
export function PennantIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M5 3v18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.2 4h12.3l-3.6 4.5 3.6 4.5H6.2z" fill="currentColor" />
    </svg>
  );
}
