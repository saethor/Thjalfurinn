# Agents author Exercise animations as RML in the repo, and a human approves the technique

> The ink line figure, the single looping state and the note about shipping on the Free plan are replaced by [ADR 0021](./0021-steini-plays-the-exercise-animations-drawn-glossy.md). The hand-bumped `<n>` in the R2 key is replaced by a content hash in [ADR 0022](./0022-exercise-animations-are-assembled-from-one-rig.md). The front view is one of two **Views** since [ADR 0023](./0023-exercise-animations-are-seen-from-the-front-or-the-side.md), and an **Exercise** for one named foot is drawn with that foot ([ADR 0024](./0024-an-exercise-for-one-named-foot-is-drawn-with-that-foot.md)).

The **Exercise** animations (ADR 0002) are written by a coding agent with the Rive CLI, not drawn by hand in the Rive Editor. Nobody on the project can animate. The CLI lets an agent describe a Rive scene as text (RML), compile it, inspect it and render screenshots. The RML is the source and lives in the repo under `content/rive/`: one shared figure (body, legs, feet, ball) and one folder per **Exercise** that uses it. The `.riv` built from it is output. It never goes in git, and it is uploaded to R2 under a versioned key, `exercises/<exercise-id>.<n>.riv`, so a new export reaches tablets that cached the old one. An agent can't judge football technique, and correct technique is the whole point of the animation, so the owner approves each animation from screenshots and the live preview before it is uploaded.

Every file follows one contract so any **Exercise** can be swapped into the Run sticker:

- The plain ink line figure from DESIGN.md (round caps, no fill, a white ball outlined in ink) on a transparent background, so the **Skill**-hue face shows through.
- Drawn from the front, using the right foot, with feet on a fixed ground line. Mirroring with CSS `scaleX(-1)` gives the left foot later.
- A 1:1 artboard.
- One state machine named `Exercise` holding one looping state, with no inputs and no data binding.
- The first frame is a clear key pose, used as the still frame for reduced motion and rest.
- Only features `@rive-app/react-canvas-lite` plays: no Rive Text, Layouts, Feathering, audio, scripting or listeners.

## Considered Options

- **The owner animating in the Rive Editor**: rejected. The owner has no animation experience, and Editor files are binary, so they can't be reviewed or diffed in a PR.
- **A commissioned animator**: deferred, not rejected. It costs money and time before the contract above has been proven. An animator can still work from the Editor: `rive create --from-rev` turns a `.rev` back into RML.
- **A stand-in file from the Rive community**: rejected. It would prove the runtime but not the contract, since it wouldn't follow the figure, the framing or the state machine names.

## Consequences

- On Rive's Free plan, a published `.riv` plays a Rive splash screen. The skeleton may ship on Free, and moving to the Cadet plan is required once a real **Player** would see the splash screen.
- The CLI's macOS build runs only on Apple Silicon, and publishing needs a Rive login, so the `.riv` is built and uploaded locally, not in CI.
