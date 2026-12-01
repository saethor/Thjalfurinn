# Exercise animations are 2D Rive animations of one stylised figure

Every **Exercise** is taught through an animation that has to be clear from 2–3 metres away, look the same across the whole library, and be mirrorable for the other foot. We chose 2D vector animation in Rive, built from one stylised figure (later the elf mascot) with reusable movements combined per **Exercise**. Every **Exercise** we add depends on this choice, so changing it later would mean redoing the whole library.

## Considered Options

- **3D figure driven by keyframes in code** (what the Artifact prototype did, using Three.js): consistent and mirrorable, but every animation took a lot of manual work and still looked stiff. Dropped as part of rethinking all animations.
- **Filmed video**: realistic and quick to make, but hard to keep consistent and it ties the content to particular people.
- **AI-generated video**: fast, but it often gets the ball technique wrong, and correct technique is the whole point of the animation.
