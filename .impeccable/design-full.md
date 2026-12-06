---
name: Þjálfurinn
description: A living-room football coach, drawn as the Player's own tournament sticker album.
colors:
  album-cobalt: "#1b2fa8"
  album-cobalt-deep: "#14238a"
  cobalt-ink-tint: "#c9d2ff"
  print-ink: "#0d0f1a"
  sticker-white: "#ffffff"
  peel-grey: "#c7ccd6"
  skill-boltastjorn: "#ff7a1a"
  skill-rekjur: "#19b36b"
  skill-gabb: "#ff4f8b"
  skill-snerpa: "#ffd21f"
  skill-spyrnur: "#00b2d6"
  skill-vinstri: "#8f5bff"
  tier-silfur: "#d9dee8"
  tier-gull: "#ffcf3f"
  stone-speckle: "#9aa1b2"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(110px, 25vh, 210px)"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(44px, 9vh, 92px)"
    fontWeight: 900
    lineHeight: 0.95
    fontVariation: "'wdth' 122"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(30px, 5.6vh, 54px)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0.01em"
    fontVariation: "'wdth' 118"
  numeral:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 900
    lineHeight: 1
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 125"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(20px, 3.4vh, 32px)"
    fontWeight: 600
    lineHeight: 1.3
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 800
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 105"
rounded:
  tag: "6px"
  face: "8px"
  slot: "10px"
  tile: "12px"
  sticker: "14px"
  sheet: "20px"
  card: "22px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "28px"
components:
  sticker:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.print-ink}"
    rounded: "{rounded.sticker}"
    padding: "10px"
  sticker-plate:
    backgroundColor: "{colors.print-ink}"
    textColor: "{colors.sticker-white}"
    typography: "{typography.title}"
  skill-chip:
    textColor: "{colors.print-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.3em 0.75em"
  slot-empty:
    textColor: "{colors.sticker-white}"
    rounded: "{rounded.slot}"
  slot-filled:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "{rounded.slot}"
  slot-now:
    textColor: "{colors.sticker-white}"
    rounded: "{rounded.slot}"
  button-round:
    textColor: "{colors.sticker-white}"
    rounded: "{rounded.pill}"
    size: "clamp(64px, 10vh, 96px)"
  button-round-hover:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
  button-big-action:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "{rounded.sticker}"
    padding: "0.7em 1.3em"
  button-go:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "{rounded.tile}"
    padding: "12px 18px"
  intensity-tag:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "{rounded.face}"
    padding: "0.35em 0.8em"
  album-sheet:
    backgroundColor: "{colors.album-cobalt-deep}"
    rounded: "{rounded.sheet}"
    padding: "3.4vh 2.2vw"
  segmented-track:
    backgroundColor: "{colors.album-cobalt-deep}"
    rounded: "{rounded.tile}"
    padding: "4px"
  segmented-on:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "9px"
  filter-chip:
    textColor: "{colors.sticker-white}"
    rounded: "{rounded.pill}"
    padding: "8px 14px"
  filter-chip-on:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
  skill-tally:
    textColor: "{colors.print-ink}"
    rounded: "{rounded.tile}"
    padding: "0.4em 0.9em"
  tier-pill:
    backgroundColor: "{colors.print-ink}"
    textColor: "{colors.tier-silfur}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  session-tray:
    backgroundColor: "{colors.print-ink}"
    padding: "12px 16px"
  scoreboard:
    backgroundColor: "{colors.print-ink}"
    textColor: "{colors.sticker-white}"
    rounded: "{rounded.sticker}"
    padding: "20px 24px"
  session-card:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt}"
    rounded: "{rounded.sticker}"
    padding: "16px"
  session-card-taped:
    backgroundColor: "{colors.sticker-white}"
    textColor: "{colors.album-cobalt-deep}"
    rounded: "{rounded.sticker}"
    padding: "16px"
  tape:
    backgroundColor: "{colors.album-cobalt-deep}"
    textColor: "{colors.sticker-white}"
    typography: "{typography.label}"
---

# Design System: Þjálfurinn

## Overview

**Creative North Star: "The Player's Own Sticker Album"**

Every surface is a page of a tournament sticker album. The background is the album page itself: a saturated cobalt printed with a faint dot screen. Exercises are die-cut stickers with a white border and a small peeled corner; a Session is a page of numbered slots that fill as the Player trains; the Player Card is the foil shiny at the back of the album. Nothing is a generic panel or card: if it holds an Exercise it is a sticker, if it waits for one it is a dashed empty slot. The interface speaks the album's language too: a Session is a "síða" (page) and an Exercise an "æfing" on screen, and every sticker keeps its fixed library number wherever it appears.

The system is loud, flat-coloured and chunky because it is read from three metres by an early reader. Colour carries meaning before words do: each Skill owns one full-strength hue, and that hue follows the Skill onto sticker faces, chips, tallies, rating bars and the Session timeline. Type is one variable family, Archivo, pushed to its widest black cut for names and numbers and kept at normal width for the few words of instruction.

The world rejects the dark neon game UI with gold glow and the rounded progress-ring fitness timer. Progress is a page filling up, never a ring closing.

**Key Characteristics:**
- Cobalt album page with a printed dot screen; never a flat or dark-mode background.
- White die-cut stickers with a peel corner, slightly tilted, lifted by a soft shadow.
- One hue per Skill, everywhere the Skill appears.
- Archivo expanded black (900) for names and numbers; normal width for steps.
- Empty means a dashed white outline; done means solid white; now means a heavier white border, lifted.
- Foil only on the Tier frame of the Player Card.

## Colors

A cobalt album page, white sticker stock and near-black print ink, with six full-strength Skill hues as the only real colour. There is no separate "now" colour: state is drawn in sticker white.

### Primary
- **Album Cobalt** (album-cobalt): the page every screen sits on, overprinted with a dot screen of white at 7% opacity on a 20px grid. Also the text colour on white controls (filled slots, selected segments, big actions), so the page "shows through" a white sticker.
- **Deep Cobalt** (album-cobalt-deep): recessed tracks on the page: progress bar troughs, the segmented control track, rest gaps in the Session timeline, locked sticker backs.

### Secondary
- **Skill hues**: Boltastjórn orange, Rekjur green, Gabb pink, Snerpa yellow, Spyrnur cyan, Vinstri violet. Always used at full strength as a solid fill with print ink on top: sticker faces, chips, tallies, rating bars, timeline blocks, tray minis. An Exercise's sticker face takes the hue of its first Skill.

### Tertiary
- **Tier Silfur** and **Tier Gull**: Tier colours, used only for Tier text on the Tier pill and the gradient of the progress-to-next-Tier bar. Other Tiers (Brons, Platína, Demantur, Goðsögn) have no recorded value yet.
- **Foil**: a metallic 115° gradient that frames the Player Card: dark silver stops (#7f889b, #707a8f, #848da0) against pale silvers, a faint lilac and ice-blue cast, one narrow white specular, and a single gold band (#e6d79a). The dark stops are what make it read as metal rather than pastel. Carried in the sidecar; it is not a flat token.

### Neutral
- **Print Ink** (print-ink): text on every coloured or white fill, sticker name plates, the Tier pill, the builder's bottom tray, the outlines, legs and shoes of Steini in the Exercise animations, and their shading (at 30–50%).
- **Sticker White** (sticker-white): sticker borders, filled slots, the countdown and headlines on cobalt, primary action fills, and every "now" or "selected" mark (current slot, selected sticker, Intensity tag, step bullets). Also the only light in the Exercise animations: their highlights, sheens and rims.
- **Cobalt Ink Tint** (cobalt-ink-tint): secondary text on cobalt (totals, meta lines, "Næst" label, helper lines).
- **Peel Grey** (peel-grey): the underside of a sticker's peeled corner, and Steini's stone body and ears. Nothing else.
- **Stone Speckle** (stone-speckle): the few darker dots on Steini's stone. Nothing else.

### Named Rules
**The One Hue Per Skill Rule.** A Skill's hue is its identity. Anywhere a Skill is named, shown or counted, it wears its hue as a solid fill; no other element may borrow a Skill hue for decoration.

**The Ink On Colour Rule.** Text on a Skill hue is always Print Ink; text on white is Album Cobalt (or Print Ink on a sticker). White text never sits on a Skill hue.

**The Now Is White Rule.** The current or selected thing is marked in Sticker White, never in a hue: the current slot takes a solid 5px white border and lifts 6px, a selected builder sticker takes a 4px white outline, and status tags and start actions are white with cobalt text. A hue means a Skill, so "now" and "selected" cannot borrow one. The build keeps two older exceptions, both Snerpa yellow: the rest phase (The Rest Is Yellow Rule) and the focus ring. They are recorded as built, not as precedent for new states.

**The Rest Is Yellow Rule.** During rest, the countdown and the progress bar switch from white to the Snerpa yellow; work is white. The Player reads the phase from colour alone.

## Typography

**Display Font:** Archivo (variable, width 62–125%, weight 100–900), with system-ui fallback. The app ships the variable font itself (latin and latin-ext woff2 in `packages/ui`), so the width axis is there on every device.
**Body Font:** Archivo at normal width

Two utilities carry the expanded voice: `wide` (width 122%, 900, uppercase) for labels, names, tags, tape and big actions, and `num` (width 125%, 900, tabular) for numerals, weekday letters and the takeover's Difficulty name.

**Character:** One family doing two jobs by width. Expanded black Archivo is the printed-sticker voice for names and numbers; normal-width semibold is the plain voice for the two short steps. All numerals are tabular.

### Hierarchy
- **Display** (900, width 125%, clamp(110px, 25vh, 210px), line-height 0.86, tracking -0.03em): the Session Run countdown. Nothing is stacked above it; on rest the phase line sits below it. The unlock takeover sets the opened Difficulty's name in the same cut, a little smaller (clamp(48px, min(20vh, 14vw), 190px)) so it fits a phone.
- **Phase** (900, width 115%, clamp(22px, 3.6vh, 34px), uppercase): the rest line under the countdown, "Hvíld · næst [Exercise]". Hidden during work.
- **Headline** (900, width 120–122%, clamp(44px, 9vh, 92px) on scoring, clamp(40px, 7vh, 72px) on the Player Card, clamp(30px, 6vw, 52px) in the builder, line-height 0.95, uppercase): one screen title.
- **Title** (900, width 115–118%, uppercase, line-height 1): Exercise names on sticker name plates and the "next" Exercise name. Scales with the sticker: clamp(30px, 5.6vh, 54px) on the Run sticker, 15–17px on small stickers.
- **Numeral** (900, width 120–125%): Skill Ratings (40px), Overall Rating (64px), shirt number (40px), slot numbers, sticker numbers, tally values.
- **Body** (600, normal width, clamp(20px, 3.4vh, 32px), line-height 1.3, max 26ch): the Exercise steps on Session Run. Phone-side helper text runs 16–20px at 600–700.
- **Label** (800, width ~105%, 13–19px, uppercase, tracking 0.04em): Skill chips, filter chips, Difficulty meta under builder stickers.

### Named Rules
**The Wide For Names Rule.** Names and numbers are set expanded and black; instructions are set at normal width. Never set steps in the expanded cut.

**The Two Steps Rule.** Session Run shows at most two short steps per Exercise, each under 26ch; the animation teaches, the steps confirm.

## Layout

**Session Run (landscape tablet, read from 3 m).** A full-viewport grid of two columns (47fr / 53fr) and three rows. The top row spans both columns: page title, Intensity tag, and the round pause and skip buttons pushed right. Left column: the current Exercise as one big sticker, tilted -2°, up to 55vh wide. Right column: countdown, the phase line below it on rest only, two steps, Skill chips, progress bar. Bottom row spans both columns: the numbered slot strip with the next Exercise's name right-aligned. Spacing uses viewport units (padding 3.2vh 3.4vw, gaps 2.4vh 3.4vw) so the composition holds at any tablet size.

**Player Mode (landscape tablet, read from across the room).** The home, the start screen and the scoring screen are the whole album page, edge to edge, with no app header and no phone-width column: padding 4vh 3vw, gaps 3vh. The home is the Player's number and name (the Player Card pill beside them), the scoreboard band across the full width, the Session cards in a three-column grid (two from 640px, one on a phone), and Switch Player and Leave Player Mode at the foot. On a phone the same screens keep 20px padding, the band stacks its three cells as rows, and the cards run in one column.

**Start screen.** A Back pill (expanded black, chevron, 2px white outline at 40%), the scoreboard band, the Session's name as a headline (clamp(32px, min(7vh, 9vw), 72px)), its Exercises as small tilted stickers in a six-column row (three on a phone), then at the foot the Intensity control with the total under it and the Go button.

**Scoring.** Title ("Settið er klárað!", a headline at clamp(32px, min(8vh, 10vw), 80px)), the scoreboard band, then the album sheet: a recessed Deep Cobalt panel with its own dot screen (white at 6%) and 20px corners. Inside, a six-column grid of stickers (three on a phone), each with its printed slot number beneath in Cobalt Ink Tint, alternate stickers tilted -1.8° and +1.4°; a 2px dashed rule at 25% white; then the Skill tallies and one total line. The big action sits below the sheet, aligned right.

**Player Card.** Centred, max 1180px, two columns: the card (300–420px) and a side column with name, Tier progress, and a two-column Skill Rating grid. Stacks to one column under 760px.

**Session builder (phone-first).** Single column, max 1180px, 16px side padding. Title, Intensity segmented control (max 520px), Session timeline, Skill filter row (horizontal scroll), then a sticker library grid of auto-filling 150px-minimum tiles with 16px gaps. A fixed ink tray at the bottom holds the picked Session and the start button; under 600px it wraps so the start button spans full width.

Fixed spacing steps are 4, 8, 12, 16 and 28px; everything on the Run screen is fluid in vh/vw.

## Elevation & Depth

Depth is physical: stickers sit on a page. Everything printed on the page (slots, bars, text, chips, the scoring sheet) is flat; everything stuck onto it (stickers, the big action, the Tier pill, the Player Card) is lifted by a soft, short shadow. There are no glows and no coloured shadows. The Exercise animation's shading is light on a drawn object, not elevation: it stays inside the animation, in Print Ink and Sticker White only (The Vinyl Gloss Rule).

### Shadow Vocabulary
- **Sticker lift** (`box-shadow: 0 6px 14px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.3)`): every sticker, locked sticker back, the big action, the Tier pill.
- **Card lift** (`box-shadow: 0 14px 30px rgba(0,0,0,0.45), 0 2px 4px rgba(0,0,0,0.3)`): the Player Card only; it is the object held highest.
- **Tray cast** (`box-shadow: 0 -8px 20px rgba(0,0,0,0.35)`): the fixed bottom tray in the builder.

### Named Rules
**The Stuck Or Printed Rule.** An element either sits on the page (flat) or is stuck onto it (Sticker lift). There is no third elevation for UI chrome.

## Shapes

Stickers are white rounded rectangles (14px corners, 10–12px on smaller stickers) with an inset coloured face (8px corners) and a triangular peel corner at bottom right, 13% of the sticker's width, showing Peel Grey. Stickers tilt a degree or two, never more than 2° at rest. Slots share the sticker's proportions (about 5:6) with 10px corners; empty slots are a 3px dashed white outline at 45–55% opacity. Controls that are pressed by a child are circles (pause, skip) or pills (chips, filters, Tier pill). The scoring sheet has 20px corners; the Player Card has the softest corner (22px) and a 5:7 trading-card ratio.

## Components

### Sticker (signature)
The atom of the whole system: anything that represents an Exercise.
- **Structure:** white border (sticker padding), a face, sticker number top right in expanded black ink (the Exercise's fixed library number, the same on every screen, never its order in the Session), Exercise animation in the middle, ink name plate across the bottom in expanded black uppercase.
- **Face:** the stills on the start and scoring screens take the Exercise's first Skill hue. The big Run sticker's face is Deep Cobalt, as built since the first Session Run. The animation is drawn to stand on either, so neither decides the drawing.
- **Animation face:** Steini plays the Exercise (see Exercise animation below), on a transparent background straight onto the face.
- **Hover (builder):** tilts -1.5° and rises 2px.
- **Selected (builder):** 4px Sticker White outline with 3px offset, plus a round ink badge at top left with the order number.
- **Locked:** a sticker back instead of a face: Deep Cobalt with faint 45° stripes, a 6px white border, a lock icon and the sticker number.

### Exercise animation (signature)
Steini plays every Exercise, as a glossy vinyl toy of himself: the same drawing as the logo, given light and weight so it reads as an object a child could pick up. The animation teaches; everything in it serves seeing the technique from 3 m. Reference: the Rig in `content/rive/rig`, posed by each Exercise (Tipp-tapp in `content/rive/tipp`), built as Rive markup (ADR 0013, ADR 0021, ADR 0022). To author one, follow `content/rive/README.md`.
- **Steini:** his geometry is the logo's, converted from `steini.tsx`, never redrawn: stone, ears, hat, face, ink arms. He stands at 0.82 of the 240-unit drawing on a 320-unit square artboard, centred, with his hat clear of the top edge. His Print Ink outlines stay; the idle face (open eyes, closed smile) is his face while he plays.
- **Legs and feet:** rubber-hose legs, one smooth Print Ink stroke each (7–8 units, round caps) from the hip to the ankle, with no knee joint, so a leg can reach anywhere without folding the wrong way in a front view. Feet are ink shoe ovals (36×18) with a small white shine. Hands are ink mittens at the arm ends.
- **Ball:** a classic football, 52 units across: Sticker White leather, a Print Ink pentagon in the middle, five more turning away round the rim (clipped by the ball), thin ink seams (2.5 units) between the white hexagons, and a 5-unit ink outline. The football on Steini's hat tip keeps its simple brand drawing; only the ball he plays with is the classic one.
- **Staging:** seen from the front (the Front **View**), so the Player's right foot is on screen left; a drill that moves the ball forward and back is seen from the side (the Side **View**, ADR 0023): Steini, still his front-facing logo drawing with his face turned to screen right, faces screen right, the right foot nearest and drawn in front of him, the left behind, shoes in profile. A drill for one named foot is drawn with that foot (ADR 0024). A fixed ground line near the bottom of the artboard (y 296 of 320); the ball sits on it in front of Steini. The ball stays still unless the Exercise moves it.
- **Key pose:** frame 0 is the clearest moment of the technique, because it is also the still for rest, pause and reduced motion. It must not read as a different drill: weight over the standing leg, the working foot placed exactly as the technique wants it (for a toe tap, only the shoe's inner tip on the ball).
- **Motion:** the teaching move first, at a teaching tempo (Tipp-tapp: two taps in 0.8 s). No ambiguous frame: a foot in the air is never beside the ball where it reads as squeezing it, so the leaving foot steps out over the edge and the incoming foot rises outside and comes over the top. Landings line up on one frame: the foot presses 2–4 units in, the ball gives (scale 0.94), the body squashes (0.95 high, 1.04 wide), then they all settle. A small hop (7 units) carries each switch.
- **Secondary motion:** quiet, and never competing with the feet: the arms swing against the feet, the hat tip lags each hop by about 4°, the eyes follow the working foot, contact shadows show only under what touches the ground. A blink every 2.8 s, from the Rig, runs on its own layer so it never locks to the rhythm.
- **Gloss:** see The Vinyl Gloss Rule.

**The Vinyl Gloss Rule.** The light comes from the top left, and only two colours paint it. Every edge is hard, like a cel-shaded toy: the app's Rive player draws no feathering, so nothing is blurred. Shade is Print Ink at 30–50% opacity, as a crescent on the far side (right and bottom). Light is Sticker White: one specular spot (with a smaller pip beside it) on the lit side, a translucent sheen shape across it, and a thin white rim just inside the shadowed edge. On white surfaces, like the ball, the highlights go on the black panels, where they can be seen. Contact shadows are Print Ink at 30%, flat ovals on the ground line. No hue ever shades or lights the figure, and nothing glows.

**The Key Pose Rule.** Frame 0 alone must teach the drill. If the still could be mistaken for another technique, the pose is wrong, whatever the motion does.

**The Splash-Free Rule.** Exercise animations are exported from a Rive plan without the splash screen. A watermarked file plays, but its still (rest, pause, reduced motion) renders as a black square.

### Slots
- **Empty:** dashed white outline, white number.
- **Now:** 5px solid white border, white number, lifted 6px above the strip.
- **Filled:** solid white, cobalt number.
- **Skipped:** solid outline at 25% white, number at 35%.
- **Slap:** when an Exercise ends, the slot fills white with a 240ms slap (from scale 1.25, rotated -6°, to rest) on the expo-out curve. The Run sticker slaps in the same way as the next Exercise lands (from -9° and scale 1.12 to -2°).

### Buttons
- **Round (Session Run):** a white 4px ring, 64–96px, with a filled white icon; hover inverts to a white disc with a cobalt icon. Only pause and skip use it.
- **Big action:** white fill, cobalt expanded black uppercase text at 24px, 14px corners, Sticker lift; hover rises 2px. One per screen.
- **Go ("Byrja"):** white fill, cobalt expanded black uppercase text, 12px corners, play icon; disabled at 40% opacity. Starts a Session from the builder tray.
- **Focus:** every focusable element gets a 4px Sticker White outline with 3px offset (white, never a Skill hue).

### Chips and tallies
- **Skill chip:** pill, solid Skill hue, ink uppercase label. Read-only; it names a Skill.
- **Filter chip:** pill with a 2px white outline at 40%; on, it is solid white with cobalt text.
- **Skill tally (scoring):** 12px-corner block in the Skill hue, ink text with the points value in expanded black ("Rekjur +27").

### Intensity tag (Session Run)
A white tag with cobalt 900 text, 8px corners, in the Run header next to the page title. Step bullets beside it on the same screen are white dots.

### Album sheet (scoring)
The full page as a recessed Deep Cobalt sheet holding the stickers, their printed slot numbers, a dashed rule, the Skill tallies and one total line. On arrival each slot is dealt in: its wrapper slaps in (360ms on the expo-out curve, staggered 90ms from 120ms) while the sticker inside keeps its tilt. No deal under reduced motion.

### Segmented control (Intensity)
A Deep Cobalt track with 4px padding; options are bold labels with the work and rest times beneath in Cobalt Ink Tint. The selected option is a white block with cobalt text. Changing Intensity re-times every block in the Session timeline at once (400ms on the expo-out curve).

### Session timeline
A 30px-high strip of blocks: work blocks in each Exercise's Skill hue with its order number, rest blocks in Deep Cobalt, block width proportional to seconds.

### Progress bars
Rounded troughs in Deep Cobalt with a fill: white on Run work (Snerpa yellow on rest), the Skill hue on Skill Ratings, Silfur-to-Gull gradient for Tier progress.

### Player Card (signature)
A 5:7 card framed in foil (the only place foil appears), with a cobalt inner panel, the Parent-supplied photo, the Overall Rating top right in 64px expanded black, an ink name plate with name and shirt number, and an ink Tier pill overlapping the bottom edge. On entry the foil sweeps once across the frame (1600ms, 200ms delay); under reduced motion it does not sweep and rests at its final position. A Skill Rating that has just changed stays lit (a white underline under the numeral and a small white "+N" tag) until the Player has seen it.

### Session tray
A fixed Print Ink bar at the bottom of the builder: small Skill-hue tiles (38×46px, numbered) for the picked Exercises, a dashed empty tile for the next free slot, and the Go button.

## Steini and the Wordmark

**Steini** (GLOSSARY.md) is the elf who coaches the Player. He is drawn in the album's own colours, never a Skill hue, so he can stand on any Skill face without reading as a Skill. His face is white with no skin tone, for the same reason the Player Card uses a photo instead of a drawn avatar. Source drawings: `prototypes/brand/steini.html` (Steinn) and `prototypes/brand/wordmark.html` (version 1).

### Steini
- **Body:** a small round stone in Peel Grey with a few Stone Speckle dots, pointed stone ears either side, short ink arms and two ink feet. A cartoon in Print Ink outlines (6 units on a 240-unit drawing, round caps and joins), not the stick figure.
- **Face:** ink oval eyes with a small white shine, ink brows, a Cobalt Ink Tint nose outlined in ink, an ink mouth.
- **Hat:** a tall cone in Album Cobalt with a Deep Cobalt band. Its right side slopes up to a fold, and the tip flops over to the right, ending in a white football with an ink pentagon. On the Run sticker and the sign-in screen the tip sways gently; it stays still under reduced motion.
- **Moods:** he speaks, so the face carries the line. *Explaining*: raised brows, a small round open mouth. *Pushing*: brows angled down, a wide open mouth. *Praising*: eyes closed in happy arcs, a big open smile. *Idle*: open eyes, a closed smile.
- **In the Exercise animations** he plays the drill himself, shaded as a glossy vinyl toy (ADR 0021; see Components, Exercise animation). That is the only place he is shaded; the logo, the app icon and the wordmark's hat stay flat.

### Wordmark
- **ÞJÁLFURINN** in Archivo 900 at 125% width, uppercase, tracking -0.01em. **ÞJ** in Album Cobalt and **ÁLFURINN** in Print Ink, so the *álfur* reads on a second look. It sits on a white sticker plate with 0.2em corners and the Sticker lift.
- **The A wears Steini's hat** instead of an accent. It is the same hat, not a redrawing: its band hugs the A's peak, so the peak disappears inside it, with the band's bottom about 27% of the cap height below the peak and the band 60% of the A's width. It is tilted 12° to the right, so the tip flops where the acute would lean. Outlines are about 3% of the type size.
- **One colour:** where only ink is possible, the hat and band turn Print Ink, with a white line separating the band.
- **Sizes:** the wordmark keeps the hat down to 22px (the app header). In email, where web fonts and SVG don't load, it is a PNG.
- **Lockup:** the app icon to the left of the wordmark, in the top-left corner of every screen (the way home, except on Session Run, where it isn't a link). On a portrait Session Run, Steini's icon stands alone.
- **Sign-in:** the only screen without the corner lockup: Steini big, his hat tip swaying, over the wordmark, centred above the form.
- **Travel:** moving between screens, Steini and the wordmark travel from their place on one to their place on the next (view transitions named `steini` and `wordmark`, 620ms on the expo-out curve, the wordmark 50ms behind and passing under him; back to sign-in is a 440ms return). A sign-in link opens a fresh page, so there the header lockup flies in from the sign-in screen's centre and the content fades in after it. Screens cross-fade (out 140ms, in 320ms), and every page load fades in. Under reduced motion nothing travels; the fades stay.

### App icon
Steini's head and hat, die-cut with a thick white border and the Sticker lift, on the Album Cobalt page with its dot screen, with 22.5% corners. It must still read at 16px in a browser tab, where only the outline of the hat and ears survives.

### Scoreboard
A Print Ink band with 14px corners, printed flat on the page (no lift), under the Player's name on the Player Mode home and under Back on the start screen. It is a row of cells (1.25 : 0.75 : 1.2, from 768px; stacked rows on a phone) split by 2px rules of white at 15%; each cell has a Cobalt Ink Tint label in expanded black uppercase, then its value in Sticker White. It shows only what the server last said for the Player, never a guess from runs still waiting to send.
- **Vikan:** this week's Trained Days over the Weekly Goal as a big "N/goal" (the "/goal" in Cobalt Ink Tint), counting on past the goal ("5/3"). Beside it, once the week is met, a white "✓ Náð" tag in Album Cobalt. Under it the seven weekdays as 36px discs spread across the cell, their letters fixed per language ("M Þ M F F L S"; browsers carry no Icelandic weekday names, so they never come from `Intl`): a Trained Day solid white with Print Ink letter (today too, once trained), an untrained today outlined in a 3px white ring, other days white at 45%. Missed weeks never show: on Monday it reads "0/N" with nothing said about last week.
- **Markmiði náð:** a pennant and the all-time total of weeks met in the big numeral, "vika"/"vikur" under it. It never goes down, and nothing like "weeks in a row" is ever shown.
- **Næst opnast:** a lock and the label, the next locked Difficulty's name in expanded black (clamp(28px, min(5vh, 9vw), 46px)), a 16px Deep Cobalt trough with a white fill over that Difficulty's own span (Framhald's 7 Days after Miðstig, so the bar starts empty again once Miðstig opens), and "N dagar í viðbót". With everything open it reads "Allt opið" over a large open lock.
- **On the scoring screen:** above the album sheet, once the run's result is in (never for a run scored offline). On the run that met this week the "✓ Náð" tag slaps in late, once the screen has settled (360ms on the expo-out curve after 700ms); a late run that met a week that has ended celebrates nothing. No slap under reduced motion.
- **Nudge:** tapping a locked Session card pulses the cell twice (scale 1.04, 500ms on the expo-out curve). None under reduced motion.
- **Stack:** in each Player's column on the Parent home, the same cells in portrait: Vikan across the top (a 48px numeral, 32px discs spread across the column), then Markmiði náð and Næst opnast side by side under a 2px rule of white at 10% (0.8 : 1.2), in smaller type (14px labels, 16px padding). It shows exactly what the Player sees.

### Player column
On the Parent home, one per Player under "Leikmennirnir þínir" (with its one-line explainer, and Fara í leikmannsham and Búa til leikmann beside it): the shirt number (`num`, 30px) and name (`wide`, 24px), the scoreboard stacked, then a white settings list with 14px corners and 2px Print Ink rules at 10%: Vikumarkmið ("3 dagar"), Erfiðleikastig ("Bara Byrjandi", "Upp í Miðstig" or "Allt opið") and Nafn, númer og PIN, each value in Album Cobalt. The columns stack on a phone and sit in an auto-fit grid (296px minimum) from 1000px wide.

### Session card
A white card with 14px corners, 16px padding and Sticker lift, rising 2px on hover: the Session's name in expanded black (24px), a row of Skill-hue minis (20×24px, 4px corners, one per Exercise in its first Skill's hue, like the builder tray's), then "Difficulty · N æfingar · length" in 14px bold Print Ink at 70%. The list runs Byrjandi, Miðstig, Framhald.
- **Taped (locked):** the same card dimmed to white at 35% with Deep Cobalt text and no lift, its meta "N æfingar · length", taped over by a band of striped Deep Cobalt (the locked sticker back's stripes) with 4px white edges, tilted -3° and running past both sides. The tape sits across the card's lower third, over the minis and the meta, so the name stays readable above it. The tape names the Difficulty it waits for beside a lock, in expanded black. It isn't a link: a tap wiggles the card twice (±2°, 300ms) and nudges the Næst opnast cell. No wiggle under reduced motion.
- **Nýtt:** a card whose Difficulty opened since the Player last looked on this device carries a small Print Ink tag with an open lock and "Nýtt", tilted -3° over its top-left corner, and slaps in once (from 125% and -6°, 240ms on the expo-out curve). No slap under reduced motion.

### Unlock takeover
When a run opens a Difficulty, it takes the whole screen before the scoring screen, under only the corner lockup: a white disc with an open lock that slaps in, the Difficulty's name at display size in the widest black cut, "er opið!" under it in expanded black, its Sessions as lifted white cards (name and minis), and the big action "Áfram" on to the scoring screen. The heading rises into place (24px up and fading in, 500ms on the expo-out curve) 200ms in, the cards 450ms in. No slap or rise under reduced motion.

## Do's and Don'ts

### Do:
- **Do** put every Exercise on a sticker: white border, its face, Steini playing the animation, ink name plate, peel corner.
- **Do** make frame 0 of every Exercise animation its clearest key pose; it is also the still.
- **Do** shade the animation's figure and ball in Print Ink at 30–50% and light them in Sticker White, from the top left.
- **Do** colour every Skill by its own hue as a solid fill with ink text, wherever the Skill appears.
- **Do** show "empty" as a dashed white outline and "done" as solid white; the page filling up is the progress.
- **Do** mark the current or selected item in Sticker White (heavier border, lift, or outline).
- **Do** use the 240ms slap on the expo-out curve (cubic-bezier(0.16, 1, 0.3, 1)) when a sticker lands; drop it under reduced motion.
- **Do** set names and numbers in Archivo 900 at 115–125% width and steps at normal width.
- **Do** keep the Session Run countdown, controls and next Exercise legible from 3 m (countdown never below 110px, controls never below 64px).

### Don't:
- **Don't** put any of Steini besides his hat into the wordmark, and don't redraw the hat for it.
- **Don't** colour Steini with a Skill hue, give him a skin tone, or swap his hat.
- **Don't** use a dark or neon game palette, gold glows, or coloured shadows.
- **Don't** show time or progress as a ring; time is a number and a straight bar, Session progress is the slot strip.
- **Don't** apply foil anywhere except the Player Card's Tier frame.
- **Don't** put white text on a Skill hue, or tint a Skill hue down to a pastel.
- **Don't** give "now", "selected" or "start" its own hue; any hue reads as a Skill.
- **Don't** add a third elevation; things are printed on the page or stuck onto it.
- **Don't** tilt stickers more than 2° at rest.
- **Don't** shade Steini outside the Exercise animations, or shade anything in the animations with a hue.
- **Don't** redraw Steini for an animation; pose his logo geometry and add only legs, shoes and hands.
- **Don't** ship an Exercise animation exported with the Rive splash screen.
