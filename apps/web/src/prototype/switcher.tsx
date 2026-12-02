// PROTOTYPE, throwaway: the floating variant switcher. Hidden in production builds.
import { useEffect } from 'react';

export function PrototypeSwitcher<K extends string>({
  keys,
  current,
  label,
  onChange,
}: {
  keys: K[];
  current: K;
  label: (key: K) => string;
  onChange: (key: K) => void;
}) {
  const index = keys.indexOf(current);
  const step = (by: number) => {
    const next = keys[(index + by + keys.length) % keys.length];
    if (next !== undefined) onChange(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (import.meta.env.PROD) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black px-2 py-1.5 font-mono text-sm text-white shadow-2xl ring-2 ring-fuchsia-400">
      <button type="button" aria-label="Previous variant" className="rounded-full px-3 py-1 hover:bg-white/15" onClick={() => step(-1)}>
        ←
      </button>
      <span className="min-w-60 text-center">{label(current)}</span>
      <button type="button" aria-label="Next variant" className="rounded-full px-3 py-1 hover:bg-white/15" onClick={() => step(1)}>
        →
      </button>
    </div>
  );
}
