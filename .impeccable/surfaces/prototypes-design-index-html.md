---
version: 1
slug: "prototypes-design-index-html"
primary_target: "prototypes/design/index.html"
related_targets: []
---

Scope: clickable design prototype of three Player-facing screens (Session Run on a landscape tablet, scoring screen, Player Card) and the Session builder (phone-first, also on tablet). Mode: operate. Static HTML/CSS/JS in prototypes/design/, throwaway; it sets the visual world the real apps/web build will adopt.

Audience and task: an 8-year-old Player, early reader, standing 3 m from a tablet with a ball; Parents build Sessions on phones. Constraints from PRODUCT.md: show, don't tell; no comparison between Players; Icelandic UI.

## Direction contract

THESIS: The app is the Player's own tournament sticker album. Exercises are stickers, a Session is an album page of numbered slots that fill as he trains, the Player Card is the foil shiny. It refuses the dark neon game UI with gold glow and the rounded progress-ring fitness timer.

OWN-WORLD: Album-page cobalt #1b2fa8 with a faint printed dot screen; die-cut white sticker borders with a small peel corner; sticker faces in one full-strength hue per Skill (Boltastjórn orange, Rekjur green, Gabb pink, Snerpa yellow, Spyrnur cyan, Vinstri violet); ink #0d0f1a; empty slots dashed white; foil sheen only on Tier frames. Archivo, expanded black for names and numbers, normal width for steps.

STORY: The Player sees what to do now (the animated sticker), how long (the countdown) and what comes next; each finished Exercise sticks into its slot; a full page ends on the scoring screen with Skill Points per Skill; the Player Card shows his photo in a Tier foil frame with Skill Ratings. Builder: pick stickers into slots, choose Intensity, see the time.

FIRST VIEWPORT: Session Run, 1180x820 landscape. Left 42%: the current Exercise as a big tilted sticker (animation, number, name plate). Right: a 230px countdown, two short steps, Skill chips. Bottom: seven numbered slots, finished ones filled white, current outlined orange, next Exercise named at right. Pause and skip as large round buttons, top right.

FORM: Tournament Sticker Album, position 1 on the ordered list, chosen as IMPECCABLE'S PICK over the rolled Tactics Board; seed:1598170212c71f28. Signature interaction: when an Exercise ends its sticker slaps into its slot (scale down, settle rotation, 240ms ease-out) and the slot turns white. Kept raises: each Skill owns one hue everywhere; a rating or Tier change stays lit until seen; Session Run shows now and next at full scale; Intensity re-times the whole Session's bars at once.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
