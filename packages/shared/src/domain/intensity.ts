/** How hard a Player goes through a Session (GLOSSARY.md): Létt, Miðlungs or Erfitt in the UI. */
export const intensities = ['light', 'medium', 'hard'] as const;

export type Intensity = (typeof intensities)[number];

/** Miðlungs: the Intensity a Player starts on before their first Session Run. */
export const FIRST_INTENSITY: Intensity = 'medium';

/**
 * Each Intensity's work and rest interval, in whole seconds. The Session Run times itself by these,
 * and the web app shows a Session's length from them: display durations, not game rules.
 */
export const INTENSITY_SECONDS: Record<Intensity, { work: number; rest: number }> = {
  light: { work: 30, rest: 20 },
  medium: { work: 45, rest: 15 },
  hard: { work: 60, rest: 15 },
};
