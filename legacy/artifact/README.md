# The Artifact

The earlier prototype of Þjálfurinn: one self-contained HTML file built as a Claude Artifact. Kept as source data for the **Exercise** library. Its look and code are not a reference for the new design or the new code.

- `oliver-taekni.html`: the original file, unchanged (SHA-1 prefix `3f5bf037e29f`). It opens in a browser. Progress is kept in `localStorage` under `oli3`.
- `drills.json`: the 29 Drills and 6 Skills exported from the HTML's `DRILLS`, `WHY`, `SKL` and `TR` constants. The text is verbatim; only the field names were changed for readability. It is a one-time export. If the two files ever disagree, the HTML is right.

## Shape of `drills.json`

```ts
{
  skills: { key: "BOL" | "REK" | "GAB" | "SNE" | "SPY" | "VIN"; name: string }[]; // 6
  drills: {
    id: string;            // ASCII slug, e.g. "tipp", "skaeri"
    name: string;          // Icelandic display name
    difficulty: 1 | 2 | 3; // shown as 1–3 bars
    group: "Grunnatriði" | "Miðstig" | "Framhald" | "Yamal-tækni";
    skills: string[];      // 1–3 Skill keys
    steps: string[];       // 3–5 short cues, shown one after another during the Drill
    why: string;           // why it matters, told through Yamal
    fixedSeconds?: 60;     // only "lofti": runs 60 s whatever the Intensity
    counted?: true;        // only "lofti": the Player taps +1 per touch and chases a record
  }[];                     // 29
}
```

The Skills are Boltastjórn (BOL), Rekjur (REK), Gabb (GAB), Snerpa (SNE), Spyrnur (SPY) and Vinstri (VIN).

The groups and Difficulty are two separate axes in the Artifact:

| group       | Drills | difficulty 1 | 2 | 3 |
| ----------- | -----: | -----------: | -: | -: |
| Grunnatriði |      8 |            3 | 3 | 2 |
| Yamal-tækni |      9 |              | 5 | 4 |
| Miðstig     |      5 |              | 5 |   |
| Framhald    |      7 |              | 1 | 6 |

## Where it differs from `GLOSSARY.md`

For the Library model to settle, not settled here:

- The glossary's **Difficulty** is Beginner, Intermediate or Advanced, locked until unlocked. The Artifact has a 1–3 `difficulty` and, separately, the groups Grunnatriði, Miðstig and Framhald (Framhald was meant to unlock; in this version nothing is locked).
- Yamal-tækni is a group of its own in the Artifact. In the glossary it is closest to a **Collection** of the **Hero**'s moves. Every Drill has a `why`, not just the Yamal-tækni ones, and all but `lofti` explain it through Yamal.
- The Artifact has only Drills; there are no **Fitness Exercises**.
- The animations are not assets. Each Drill's motion is JavaScript in the HTML (`M[id]`) that draws a stick figure as SVG, or in 3D with Three.js. Nothing in it can be carried over to Rive.

## Game numbers in the Artifact

What the Artifact did, for the tickets on the game rule numbers and on Skill Ratings. These are not decisions:

- Intensity (`LV`): Létt 30 s work / 20 s rest, Miðlungs 45/15, Erfitt 60/15. Points multiplier (`MULT`): 1, 1.5, 2.
- A Drill counts once at least half its time has passed. Each counted Drill gives `round(12 × difficulty × multiplier)` points to **each** of its Skills, until the Daily Cap (`CAP`) of 300 for the Day is used up.
- Skill Rating (`rate`): `min(99, floor(99 × (1 − e^(−points / 1200))))`. Overall (`ovr`): the rounded mean of the six Skill Ratings.
- Tiers (`TIERS`), by total Skill Points across all Skills: Brons 0, Silfur 1000, Gull 3000, Platína 6000, Demantur 10000, Goðsögn 15000.
