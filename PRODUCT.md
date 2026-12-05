# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Player**: a child, starting with an 8-year-old boy, training alone with a ball in the family living room. He stands about 3 metres from a tablet in landscape and follows a timed Session. He is an early reader: during training he relies on the animation, the timer and spoken cues, not text. On the same tablet he picks or builds his own Sessions and looks at his Player Card.
- **Parent**: an adult who owns their children's Player profiles. Mostly on their own phone (portrait), sometimes on a laptop: creates Players, uploads the Player Card photo, sets the Weekly Goal, builds Sessions, invites other Parents, and unlocks Difficulties by hand. Confirms leaving Player Mode with the device lock.
- **Admin**: the owner (also a Parent). Curates the Exercise library, Collections, Heroes and built-in Sessions through an Admin page, mainly on a laptop.

A handful of families, all Icelandic. Parents sign up for themselves; invites later let two Parents share a Player. Players never see each other.

## Product Purpose

Help a child get better at football through short, timed training Sessions that can all be done indoors, in the living room. Every Exercise is taught by a clear animation and a few short steps. Completing Exercises earns Skill Points that raise Skill Ratings and move the Player Card up a Tier, so the child sees their football skills grow. Success is a child who wants to train several days a week, because it is fun and they can see themselves improving, not because they are pressured.

## Positioning

A football coach for the living room, built around one child's goal of playing like their Hero (Yamal first). Every Exercise works indoors; progress is shown as the child's own football card climbing from Brons to Goðsögn, with ratings per football Skill. It is deliberately not social: no leaderboards, no friends, nothing to buy.

## Operating Context

- **Session Run on the tablet**: landscape, the Player standing back with a ball, hands busy. Work interval with animation and countdown, then a rest interval that previews the next Exercise, repeated to the scoring screen. Pause and skip are the only interactions. Must keep working if the wifi drops mid-run.
- **Spoken cues in Icelandic** during a Session Run (next Exercise, countdown, go, rest), because the Player is not watching the screen the whole time.
- **Between runs on the tablet**: the Player browses Exercises, builds a Session, and looks at his Player Card. Entered via Player Mode (pick card, enter PIN).
- **Parent on a phone or laptop**: setup and oversight tasks, short visits.
- **Admin on a laptop**: content editing, including uploading Rive animations and translations.
- Weekly rhythm: a Parent-set Weekly Goal of days per week; no daily streaks.

## Capabilities and Constraints

- Terms are defined in `GLOSSARY.md`; the UI uses their Icelandic forms (e.g. Session: Æfingasett; Exercise: Æfing; Intensity: Létt, Miðlungs, Erfitt; Tiers: Brons, Silfur, Gull, Platína, Demantur, Goðsögn).
- Icelandic is the default language, English available; every person-facing string is translatable, and Exercise content falls back to Icelandic.
- Exercises: Drills (with ball) and Fitness Exercises (no ball, after the MVP), each with one Difficulty (Beginner, Intermediate, Advanced) and one or more Skills (Boltastjórn, Rekjur, Gabb, Snerpa, Spyrnur, Vinstri; later Styrkur, Kraftur). Harder Difficulties are locked until earned.
- Exercise animations are 2D Rive animations of one stylised figure, mirrorable for the other foot (ADR 0002).
- Session Run screens must be legible from 3 metres; the rest is phone-first and adapts to tablet and laptop.
- Works offline in the browser: a Session Run can finish without wifi and sync afterwards. Stack and hosting are decided in `README.md` and `docs/adr/`.
- MVP excludes the Coach role, Videos, Badges, Weekly Challenges, Records, more Heroes and the elf mascot.

## Brand Commitments

- Name: **Þjálfurinn**, a pun on *þjálfari* (coach) and *álfur* (elf). The elf coach is **Steini**, a small round stone in a floppy cobalt hat; the wordmark puts his hat on the Á (DESIGN.md). Steini as a speaking character in the app is planned after the MVP.
- The **Player Card** is a football card: the Player's photo framed by their Tier, with shirt number and Skill Ratings. It is the Player's avatar; there is no character builder.
- Real footballers (Heroes) appear only as text in Exercise explanations; no likenesses or club marks.

## Evidence on Hand

- 29 Drills with Icelandic names, steps, Skills, Difficulty and Yamal "why" texts, from the earlier Artifact prototype, in [`legacy/artifact/`](./legacy/artifact/) (the original HTML and a `drills.json` export). Its look is not a reference for the new design.
- No photos, logos, illustrations or animations exist yet. No testimonials or users beyond the owner's family; none may be invented.

## Product Principles

1. **Indoors first**: if it can't be done in a living room, it isn't an Exercise.
2. **Show, don't tell**: a child should understand an Exercise from the animation and the voice, before reading a word.
3. **Motivating, not pressuring**: progress is celebrated and never taken away; weekly goals, not streaks; nothing to buy; no comparison between children.
4. **The child's own card**: progress is always expressed as the Player's football card getting better.
5. **Parents stay in charge** of their child's data, photo and access.

## Accessibility & Inclusion

- Players are early readers: minimal text in Player-facing screens, large type, icons and audio carrying meaning alongside words.
- Legible and operable from a distance on the Session Run (large timer, large controls, high contrast).
- No skin-tone or character customisation by design; the photo keeps everyone represented as themselves.
- Respect reduced-motion settings outside the Exercise animations themselves.
