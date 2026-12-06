# Exercise animations are assembled from one Rig at build time

Every **Exercise** animation is built from one shared **Rig** and shared **Moves**, so a change to a part shows up in every animation. Before this, each animation drew all of **Steini** on its own ([ADR 0021](./0021-steini-plays-the-exercise-animations-drawn-glossy.md)). Rive can't share a part that an **Exercise** still has to pose, so the sharing happens in the RML source before Rive builds anything: a local script copies the **Rig**, the chosen parts, the expanded **Moves** and one **Exercise's** RML into a temporary project, and builds one `.riv` per **Exercise**.

- **The Rig** lives in `content/rive/rig/`. It holds **Steini** (stone, face, hat, legs, shoes and mittens), the palette, the framing and ground line, the blink (one length for every **Exercise**), and the optional parts. Its node ids are shared, and each **Exercise** keys them.
- **Optional parts.** Today the ball is the only optional part. An **Exercise** chooses the parts it uses, and the build leaves the rest out of its `.riv` instead of hiding them. The build fails if an **Exercise** keys a part it didn't choose. The **Rig** holds several ball designs and one setting names the current one, so a World Cup ball is a one-line change that rebuilds every **Exercise**. No **Exercise** overrides it.
- **Moves** are RML keyframe files in `content/rive/rig/moves/`, written as offsets from the pose, so a hop works in any stance. An **Exercise** places one with `<Move name="…" frame="…"/>` and the build expands it. The build fails if a **Move** and the **Exercise** key the same property at overlapping frames.
- **An Exercise** holds only its frame-0 pose, its own keys, and where its **Moves** go.
- **The version key** is a short hash of the assembled source, `exercises/<exercise-id>.<hash>.riv`, instead of ADR 0013's hand-bumped `<n>`. `pnpm check` recomputes it without the Rive CLI and fails when `content/library` points at a stale file.
- **Review.** A change to the **Rig** or a **Move** is approved once, from a contact sheet of every **Exercise** that the build makes. A change to one **Exercise's** animation still needs the owner to approve its technique.

The rest of ADR 0013's and ADR 0021's contract stays as it is.

## Considered Options

- **One Rive project per Exercise, each drawing Steini in full** (ADR 0021, Tipp-tapp and Rúlla): dropped. Changing a shoe or the ball meant editing every file by hand, and the files would drift apart.
- **Steini as a nested artboard (Rive's components)**: rejected. In a test, the host artboard could move the nested **Steini** only as a whole. It could not key his legs, feet or arms. A key aimed at an inner node built without any warning and moved the wrong object.
- **A `rive library` in a Rive account**: rejected. It is built on nested artboards, so it has the same limit. It also needs a login and the network, and it pins versions instead of keeping a live link.
- **One project with every Exercise as an artboard**: rejected. One project builds one `.riv`, and each artboard would still need its own copy of **Steini**.
- **Exercises written in TypeScript that generates RML**: not chosen. It would give type checking, but the RML would no longer be the source, and the Rive CLI's docs that agents author from would no longer apply directly.
- **The ball chosen at runtime**: not now. It needs an input or data binding, which the contract forbids, and a seasonal ball changes too rarely to need it.

## Consequences

- **No Feather.** `@rive-app/react-canvas-lite` keeps a feathered fill's offset but drops its blur. In a browser check, Tipp-tapp's soft shading came out as hard grey crescents. That cel-shaded look is what shipped and was approved, so the **Rig** draws its shading as deliberate hard shapes with no `Feather`. This settles ADR 0013's ban, which Tipp-tapp and Rúlla had broken. Switching to `@rive-app/react-webgl2` to get soft shading was not chosen: it means a bigger download and one WebGL canvas per animation, and the start screen shows many at once.
- **The contact sheet is rendered by `@rive-app/canvas-lite` in a browser, never by the Rive CLI.** The CLI's renderer draws features the app's player doesn't, so its screenshots can't be trusted for review.
- Tipp-tapp and Rúlla move onto the **Rig**. Rebuilt, they must match their current screenshots, apart from the blink length, before their single-file RML is deleted.
- Shared poses, a side view and a second **Rig** wait until an **Exercise** needs them.
