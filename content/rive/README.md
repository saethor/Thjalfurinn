# Authoring an Exercise animation

Every **Exercise Animation** is **Steini** from the **Rig** (`rig/rig.rml`), posed and animated by one RML file per **Exercise** (`<exercise-id>/<exercise-id>.rml`). Shared motion lives in **Moves** (`rig/moves/*.rml`). The build assembles the **Rig**, the placed **Moves** and one **Exercise** into a temporary Rive project and publishes one `.riv` per **Exercise** ([ADR 0022](../../docs/adr/0022-exercise-animations-are-assembled-from-one-rig.md)). The contract every file meets (1:1 artboard, front view, state machine `Exercise`, frame 0 as the key pose, only what `@rive-app/react-canvas-lite` plays) is in [ADR 0013](../../docs/adr/0013-agents-author-exercise-animations-as-rml-in-the-repo.md) and [ADR 0021](../../docs/adr/0021-steini-plays-the-exercise-animations-drawn-glossy.md); the drawing rules are in `.impeccable/design-full.md` ("Exercise animation").

`rive docs workflow` says never to generate RML with a script; ADR 0022 assembles it at build time anyway, because the sources stay hand-written RML and nothing here round-trips through `rive push` or the Editor. Author by hand; the RML reference is `rive docs <topic>`.

## Adding an Exercise animation

1. **Start from the Rig.** Read the comment at the top of `rig/rig.rml`, then its nodes and their ids: an **Exercise** keys the **Rig's** ids and adds no drawing of its own. `tipp/tipp.rml` and `rulla/rulla.rml` are the worked examples.
2. **Create the Exercise file.** `<exercise-id>/<exercise-id>.rml`, root `<Exercise>`, with the id of its entry in `content/library/exercises/<exercise-id>.ts` (listed in `exercises/index.ts`). Give that entry `animation: { key: 'exercises/<exercise-id>.00000000.riv', stateMachine: 'Exercise' }`; the build overwrites the hash.
3. **Choose parts.** `<Part name="Ball"/>` for each optional **Part** (`part="…"` in the **Rig**) the animation uses. Leave the rest out; the build drops them from the `.riv`. The **Ball Design** is the **Rig's** `currentBall`, never the **Exercise's**.
4. **Set the Pose.** One `<Pose objectId="…" …/>` per **Part** the animation places: body, feet, hips and ankles, ball, contact shadows. Frame 0 is the still for rest, pause and reduced motion, so it is the clearest moment of the technique.
5. **Write the animation.** One `<StateMachineLayer>` (a single looping state) for the **Rig's** `Exercise` state machine, and its `<LinearAnimation>`. The **Rig's** Blink layer runs beside it; leave the blink alone.
6. **Place Moves.** Inside the **Exercise's** `<LinearAnimation>`, `<Move name="Hop" frame="…"/>` keys the **Move** there: each of its offsets is added to the **Exercise's** own value of that property at that frame (its keys' value there, eased as they ease, or the **Pose**), and outside the **Move** the property moves as the **Exercise's** keys say. The **Exercise** may key the property at the **Move's** first or last frame but not between them. Read the **Move's** comment for which of its frames to line up with the animation (the Hop squashes at its frame 13, on the incoming foot's landing). New shared motion becomes a new **Move** in `rig/moves/`, not keys copied between **Exercises**.
7. **Build.** `pnpm build:animations` (Apple Silicon, Rive CLI logged in; never in CI). It writes `build/<exercise-id>.<hash>.riv`, points the content entry at `exercises/<exercise-id>.<hash>.riv`, and renders `build/contact-sheet.png`. Build every **Exercise** at least once: the contact sheet needs each `.riv`, and `pnpm build:animations <exercise-id>` then rebuilds only the one you changed. A failure names its cause (`KeyOfUnchosenPart`, `KeyOfMissingPart`, `UnknownPart`, `MissingAttribute`, `MoveOverlapsExerciseKeys`, `MovesOverlap`, `UnknownMove`, `MoveOfUnposedProperty`, `UnsupportedInterpolator`, `FeatheredFill`, …) in `assembler/`.
8. **Review.** Look at the **Contact Sheet**, `build/contact-sheet.png`: frame 0 and five frames through each animation's loop, drawn by `@rive-app/canvas-lite`, the app's player. Review there, never with `rive --screenshot`, which draws what the app doesn't. Then get the approval below.
9. **Upload.** The owner uploads `build/<exercise-id>.<hash>.riv` to the animations bucket in R2 under `exercises/<exercise-id>.<hash>.riv`, by hand: there is no upload script, and the API's R2 token is read-only. The key is uploaded before the content change merges ([ADR 0015](../../docs/adr/0015-built-in-content-is-code-until-the-admin-page.md)); old keys stay for tablets that cached them.
10. **Commit the content key.** Commit the RML and the updated `content/library/exercises/<exercise-id>.ts`, never the `.riv` (`build/` is ignored). `pnpm check` runs `check:animations`, which recomputes every hash without the Rive CLI and fails, naming the **Exercise** and the key it expects, when the content points at a stale file.

## Approvals

| Change | Approval |
| --- | --- |
| An **Exercise Animation**: its **Pose**, its keys or where its **Moves** go | The owner approves the technique (ADR 0013) |
| The **Rig** or a **Move** | One **Contact Sheet** review of every **Exercise** by the owner (ADR 0022) |

A **Rig** or **Move** change rebuilds every **Exercise** that uses it, so it changes their hashes and needs each new `.riv` uploaded before it ships.
