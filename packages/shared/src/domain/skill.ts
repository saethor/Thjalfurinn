/**
 * The fixed six Skills an Exercise trains (GLOSSARY.md): Boltastjórn, Rekjur, Gabb, Snerpa, Spyrnur
 * and Vinstri, keyed as in the Artifact. Their names are UI text, in the web app's catalogue.
 */
export const skills = ['BOL', 'REK', 'GAB', 'SNE', 'SPY', 'VIN'] as const;

export type Skill = (typeof skills)[number];
