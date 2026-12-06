# Steini plays the Exercise animations, drawn as a glossy toy

> Each Exercise being its own Rive project, with its own copy of Steini, is replaced by [ADR 0022](./0022-exercise-animations-are-assembled-from-one-rig.md).

Every **Exercise** animation shows **Steini** doing the drill himself, not the plain ink line figure that [ADR 0013](./0013-agents-author-exercise-animations-as-rml-in-the-repo.md) set as the contract. He is the logo's drawing, converted to Rive markup and posed, never redrawn, with rubber-hose ink legs, ink shoes and mittens added. He is shaded like a glossy vinyl toy, lit from the top left in only Print Ink and Sticker White, so the shading stays inside the album palette and he can stand on any face. The ball he plays with is a classic football. DESIGN.md (Components, "Exercise animation") holds the drawing rules. The first one is Tipp-tapp, in `content/rive/tipp`; Rúlla, in `content/rive/rulla`, is drawn the same way.

This replaces two parts of ADR 0013's contract and keeps the rest (RML in the repo, a 1:1 transparent artboard, a front view with the right foot working, a fixed ground line, a state machine named `Exercise` with no inputs or data binding, frame 0 as the key pose, only features `@rive-app/react-canvas-lite` plays, and the owner approving technique):

- **The figure** is Steini, shaded as above, instead of the ink line figure.
- **The state machine** may hold more than one layer, as long as each layer is a single looping state, so a blink can run on its own rhythm beside the drill.

## Considered Options

- **Keep the ink line figure**: rejected. It teaches the technique, but it looks like a placeholder next to the rest of the album, and the owner disliked it.
- **Steini drawn flat, like the logo**: not chosen. The owner wanted the depth of glossy highlights and shadows, and the shading also helps the ball and the feet stand out from the face.
- **A new character drawn for the animations (or generated with `rive illustrate`)**: rejected. **Steini** already coaches the **Player**, and DESIGN.md forbids redrawing him.

## Consequences

- Animations are exported from a paid Rive plan. A file with the Free plan's splash screen plays, but its still frame (rest, pause and reduced motion) renders as a black square. This replaces ADR 0013's note that the skeleton could ship on Free.
- The shared figure parts under `content/rive/figure/` and the shared project that held them are gone, now that no **Exercise** uses the ink line figure.
- Each Steini **Exercise** has its own folder (`content/rive/tipp/` for Tipp-tapp, `content/rive/rulla/` for Rúlla), built from the **Rig** in `content/rive/rig/` ([ADR 0022](./0022-exercise-animations-are-assembled-from-one-rig.md)). Its `.riv` holds only that **Exercise**.
- Each animation costs more to author: shading layers and a fuller pose per **Exercise**.
- The Run sticker's face is Deep Cobalt, the same family as Steini's cobalt hat. The ink outline and the hat's white gloss keep them apart, but the hat stands out less there than on a Skill hue.
