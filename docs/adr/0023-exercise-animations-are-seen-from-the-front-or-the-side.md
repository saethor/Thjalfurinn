# Exercise animations are seen from the front or the side

Half the library moves the ball forward and back: Ýta og draga, Draga, V-hreyfing, Lyfta upp, Stopp & sprettur, Krókur, Cruyff, Hælspyrna. A front view can't show that, because the ball would have to move towards the camera, off the fixed ground line. So every **Exercise Animation** is now seen in one of two **Views**, Front or Side, and names the one it uses. Front stays the default, and it is still the only **View** for drills that go side to side. The **Rig** draws a **Part** once for each **View** where it looks different, and that **Part** keeps its ids in both, so an **Exercise** keys the **Rig** the same way whichever **View** it uses. The build keeps only the chosen **View's** drawings, the same way it keeps only the current **Ball Design** ([ADR 0022](./0022-exercise-animations-are-assembled-from-one-rig.md)).

In the Side **View**, **Steini** faces screen right, so forward is screen right and the Player's right foot is the near one. The near foot is drawn in front of him and the far foot behind him. The ground line, the framing and the ball are the same as in the Front **View**. The shoes are drawn in profile. **Steini** himself is not redrawn: the logo has no profile, and [ADR 0021](./0021-steini-plays-the-exercise-animations-drawn-glossy.md) forbids redrawing him. He keeps his drawing, with his face turned towards screen right. Mirroring with `scaleX(-1)` still gives the left foot: he faces the other way, with the left foot near.

## Considered Options

- **Fake depth in the front view, by moving the ball down the screen and growing it**: rejected. It breaks the fixed ground line, and from 3 m away a ball growing reads as a ball bouncing, not as a ball coming forward.
- **A second Rig for the side**: rejected. The ball, the blink, the palette and most of **Steini** would be drawn twice and drift apart, which is what ADR 0022 exists to stop.
- **Steini redrawn in profile**: rejected. It is a new drawing of the mascot, which ADR 0021 rules out, and he would no longer look like the logo.

## Consequences

- An **Exercise** that never names a **View** keeps the Front **View**, so Tipp-tapp, Rúlla and the other front-view drills build exactly as before.
- Læri og fótur is tried in the Side **View** with the knee-less rubber-hose leg. Whether the thigh touch reads, or the **Rig** needs a knee, is decided from that attempt.
- V-hreyfing turned out to be seen from the front after all. Its ball goes back and then across behind the standing foot, and no **View** shows both legs of the V. The Side **View** would show the drag back, but the push behind the standing foot goes straight into the picture, so the drill would read as Draga. The Front **View** shows the push behind the standing foot, which is what sets the drill apart, and shows the drag back only as the sole pressing the ball.
- The props some drills need (cones for Svig, a wall for Veggurinn, a target or a box for Snúningsskot and Trivela) are new optional **Parts** of the **Rig**, chosen like the ball. ADR 0022's "today the ball is the only optional part" no longer holds.
