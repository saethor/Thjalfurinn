import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { ParentViewPrototype, type VariantKey, variants } from '../prototype/parent-view-variants.tsx';

// PROTOTYPE (#66), throwaway: three variants of the Parent's view of a Player on a phone, switchable
// with ?variant=A|B|C. Stub data, no sign-in. Lives on the prototype/parent-view-66 branch only;
// never merged.
export const Route = createFileRoute('/prototype-parent-view')({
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
    <ParentViewPrototype
      variant={variant}
      onVariant={(next) => void navigate({ to: '/prototype-parent-view', search: { variant: next }, replace: true })}
    />
  );
}
