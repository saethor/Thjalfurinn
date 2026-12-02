import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PlayerProgressPrototype, type VariantKey, variants } from '../prototype/player-progress-variants.tsx';

// PROTOTYPE (#65), throwaway: three variants of how locks and the week look to the Player in Player
// Mode (home, start screen, scoring), switchable with ?variant=A|B|C. Stub data, no sign-in, landscape
// tablet. Lives on the prototype/player-progress-65 branch only; never merged.
export const Route = createFileRoute('/prototype-player-progress')({
  validateSearch: (search: Record<string, unknown>): { variant?: VariantKey } => {
    const v = String(search.variant ?? '');
    return v in variants ? { variant: v as VariantKey } : {};
  },
  component: Page,
});

function Page() {
  const { variant = 'A' } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <PlayerProgressPrototype
      variant={variant}
      onVariant={(next) => void navigate({ to: '/prototype-player-progress', search: { variant: next }, replace: true })}
    />
  );
}
