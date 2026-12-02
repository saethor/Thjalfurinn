import type { Skill } from '@thjalfurinn/shared/contract';

/** Each Skill's hue as a solid fill (DESIGN.md, The One Hue Per Skill Rule). Written out whole so Tailwind sees them. */
export const skillFills: Record<Skill, string> = {
  BOL: 'bg-skill-boltastjorn',
  REK: 'bg-skill-rekjur',
  GAB: 'bg-skill-gabb',
  SNE: 'bg-skill-snerpa',
  SPY: 'bg-skill-spyrnur',
  VIN: 'bg-skill-vinstri',
};
