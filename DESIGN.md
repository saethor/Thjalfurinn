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

<!-- impeccable:design-map -->
Name: Þjálfurinn
Colors: primary: album-cobalt #1b2fa8; secondary: skill-boltastjorn #ff7a1a; tertiary: tier-silfur #d9dee8; neutral: cobalt-ink-tint #c9d2ff; primary: album-cobalt-deep #14238a (+10 more in the sidecar)
Fonts: Archivo (display, headline, title, numeral, body, label)
Spacing: xs 4px, sm 8px, md 12px, lg 16px, xl 28px
Radius: tag 6px, face 8px, slot 10px, tile 12px, sticker 14px, sheet 20px, card 22px, pill 999px
North Star: "The Player's Own Sticker Album"
Rules:
- The One Hue Per Skill Rule. A Skill's hue is its identity.
- The Ink On Colour Rule. Text on a Skill hue is always Print Ink; text on white is Album Cobalt (or Print Ink on a sticker).
- The Now Is White Rule. The current or selected thing is marked in Sticker White, never in a hue: the current slot takes a solid 5px white border and lifts 6px, a selected builder sticker takes a 4px white outline, and status tags and start actions are white with cobalt text.
- The Rest Is Yellow Rule. During rest, the countdown and the progress bar switch from white to the Snerpa yellow; work is white.
- The Wide For Names Rule. Names and numbers are set expanded and black; instructions are set at normal width.
- The Two Steps Rule. Session Run shows at most two short steps per Exercise, each under 26ch; the animation teaches, the steps confirm.
- (+4 more, including The Vinyl Gloss Rule and The Key Pose Rule for the Exercise animations)
Elevation:
- Sticker lift: 0 6px 14px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.3)
- Card lift: 0 14px 30px rgba(0,0,0,0.45), 0 2px 4px rgba(0,0,0,0.3)
- Tray cast: 0 -8px 20px rgba(0,0,0,0.35)
Don't:
- Don't put any of Steini besides his hat into the wordmark, and don't redraw the hat for it.
- Don't colour Steini with a Skill hue, give him a skin tone, or swap his hat.
- Don't use a dark or neon game palette, gold glows, or coloured shadows.
- Don't show time or progress as a ring; time is a number and a straight bar, Session progress is the slot strip.
- Don't apply foil anywhere except the Player Card's Tier frame.
- Don't put white text on a Skill hue, or tint a Skill hue down to a pastel.
- Don't give "now", "selected" or "start" its own hue; any hue reads as a Skill.
- Don't add a third elevation; things are printed on the page or stuck onto it.
- Don't tilt stickers more than 2° at rest.
- Don't shade Steini outside the Exercise animations, or shade anything in the animations with a hue.
- Don't redraw Steini for an animation; pose his logo geometry and add only legs, shoes and hands.
- Don't ship an Exercise animation exported with the Rive splash screen.
Map: prototypes/brand/steini.html
Map: prototypes/brand/wordmark.html
Map: content/rive/rig (the Rig: glossy Steini that every Exercise animation poses; authoring guide in content/rive/README.md)
Full: .impeccable/design-full.md (read a section when you need its detail)
