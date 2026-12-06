# Þjálfurinn

A gamified football training app for children. Players work through timed **Sessions** of indoor exercises they can do in the living room, earn points, and level up their profile.

## Language

### People

**Player**:
A child who trains in the app. Has their own profile and their own progress.
_Avoid_: Kid, user, athlete

**Parent**:
An adult responsible for one or more **Players**: creates and owns their profiles.
_Avoid_: Guardian, owner

**Player Mode**:
The state of a device after a **Player** has picked their **Player Card** and entered their PIN. The app acts as that **Player** until a **Parent** confirms leaving it.
_Avoid_: Kid mode, child view

**Switch Player**:
Going from one **Player's** **Player Mode** straight to another's on the same **Device**, for the same **Parent's** **Players**: the next **Player** picks their **Player Card** and types their **PIN**, and the **Parent** isn't asked.
_Avoid_: Change user, swap, log in as

**Device**:
A phone, tablet or computer a **Parent** is signed in on. It is either in the **Parent's** hands or in **Player Mode**, and keeps the **Outbox**.
_Avoid_: Session, browser, client

**PIN**:
The four-digit code a **Player** types after picking their **Player Card** to enter **Player Mode**. Set by their **Parent**, who can reset it but never see it.
_Avoid_: Password, passcode

**Consent**:
A **Parent's** confirmation, when creating a **Player**, that they are the child's parent or legal guardian and agree to the **Player's** data being kept. Withdrawing it means the **Player's** data is erased.
_Avoid_: Agreement, permission, terms

**Coach**:
An adult who builds **Sessions** for the **Players** they coach. The same adult can also be a **Parent**.
_Avoid_: Trainer

**Admin**:
The person who curates the shared **Exercise** library.
_Avoid_: Owner, superuser

**Steini**:
The elf who coaches every **Player** in the app: he shows each **Exercise** in its animation and speaks to the **Player** during a **Session Run**. Not a person, and not a **Coach**.
_Avoid_: Elf, mascot, coach, Þjálfurinn (the app's name)

**Rig**:
**Steini** with his legs, shoes, mittens and ball, drawn once and shared by every **Exercise Animation**, which poses him and uses only the **Parts** it needs. A change to the **Rig** shows up in every **Exercise Animation**.
_Avoid_: Figure, component, puppet, character

**Move**:
A named piece of the **Rig's** motion, such as a hop, a squash or a blink, defined once and used by every **Exercise Animation** that needs it. The **Move** decides how the motion looks; the **Exercise** decides when it happens. Its keys are offsets, added to where the **Exercise Animation** has that **Part** at each of the **Move's** frames, so it rides on the **Exercise's** own motion, or on its **Pose** where it doesn't key that **Part**.
_Avoid_: Clip, tween, animation

**Exercise Animation**:
**Steini** showing one **Exercise**, built from the **Rig**: its **Pose**, its own motion and the **Moves** it places.
_Avoid_: Drill (a **Drill** is an **Exercise** done with a ball)

**Part**:
A piece of the **Rig**, such as a shoe, the hat or the ball. Some are optional: an **Exercise Animation** chooses the optional **Parts** it uses and has none of the others.
_Avoid_: Prop, layer, component

**Pose**:
Where an **Exercise Animation** puts the **Rig's** **Parts** at its first frame, the still shown at rest, on pause and with reduced motion.
_Avoid_: Stance, rest position

**Ball Design**:
How the ball in the **Rig** looks, such as the classic ball or a World Cup ball. The **Rig** holds several, and one is current for every **Exercise Animation**.
_Avoid_: Ball skin, ball variant

**View**:
Where an **Exercise Animation** is seen from, the front or the side. Each **Exercise Animation** is seen from one **View**, and the **Rig** draws a **Part** once for each **View** where it looks different.
_Avoid_: Angle, camera, perspective

**Contact Sheet**:
One image of every **Exercise Animation** built from the **Rig**, each **Pose** beside frames through its loop, for approving a **Rig** or **Move** change at one look.
_Avoid_: Preview, storyboard

### Training

**Exercise**:
One item in the shared library: an animated, explained activity a **Player** can do in a living room. Is either a **Drill** or a **Fitness Exercise**.
_Avoid_: Workout, activity

**Drill**:
An **Exercise** done with a ball.
_Avoid_: Ball exercise

**Fitness Exercise**:
An **Exercise** done without a ball, such as strength, power or speed work.
_Avoid_: Workout, physical exercise

**Skill**:
A football ability that an **Exercise** trains, one of a fixed six: Boltastjórn, Rekjur, Gabb, Snerpa, Spyrnur and Vinstri. An **Exercise** has one to three.
_Avoid_: Category, tag

**Difficulty**:
How hard an **Exercise** is: Beginner, Intermediate or Advanced (Byrjandi, Miðstig, Framhald). Harder Difficulties are locked until the **Player** unlocks them, in order, by reaching enough **Trained Days**, or their **Parent** unlocks them. A **Session**'s Difficulty is that of its hardest **Exercise**, so a **Session** with a locked **Exercise** in it is locked as a whole.
_Avoid_: Level, tier, stage

**Opened up to**:
A **Parent's** setting, one per **Player**, for how far up the **Difficulties** they have opened by hand: nothing, Intermediate or Advanced (Miðstig or Framhald). Opening Advanced opens Intermediate with it. The **Player's** open **Difficulties** are the higher of this setting and what their **Trained Days** have earned, so lowering it never closes what training opened, and it adds no **Trained Days**.
_Avoid_: Manual unlock, override, unlock level

**Retired**:
An **Exercise** taken out of the library for good: it can't be added to a **Session** any more, but past **Session Runs** still refer to it. **Exercises** are retired, never deleted.
_Avoid_: Deleted, archived, hidden

**Collection**:
An unordered, themed group of **Exercises**, such as the moves of a **Hero**.
_Avoid_: Category, pack, playlist

**Hero**:
A real footballer a **Player** wants to be like, from a list the **Admin** curates. Each **Player** picks one, and **Exercises** can explain why that **Hero** trains them.
_Avoid_: Idol, role model

**Session**:
An ordered list of **Exercises** that a **Player** goes through from start to finish. Has no **Intensity** of its own. Can be saved and repeated. Built by the **Admin** (built-in, visible to everyone), by a **Parent** (for their own **Players**), by a **Coach** (shared with chosen **Players**) or by a **Player** (for themselves).
_Avoid_: Playlist, workout, program

**Intensity**:
How hard a **Session Run** is: Létt, Miðlungs or Erfitt, chosen by the **Player** each time they start one. Sets the work and rest times and multiplies the **Skill Points** earned.
_Avoid_: Level, difficulty, mode

**Session Run**:
One time a **Player** goes through a **Session** at one **Intensity**, ended by finishing its last **Exercise** or by the **Player** stopping early. An **Exercise** in the run counts as completed once at least half its time has passed; the run counts as completed once at least half its **Exercises** are.
_Avoid_: Attempt, play, workout

**Outbox**:
The finished **Session Runs** a **Device** keeps until the server has recorded them, each tagged with the **Parent** whose **Player** ran it and sent only while that **Parent** is signed in.
_Avoid_: Queue, kept runs, pending runs, sync queue

**Video**:
A recording a **Player** makes of themselves doing an **Exercise**, to compare with its animation. Only the **Player** and their **Parent** can see it by default.
_Avoid_: Clip, recording

### Progress

**Day**:
A calendar day in the time zone of the device a **Session Run** happened on. Each **Session Run** belongs to the **Day** it started, wherever the **Player** was.
_Avoid_: Date, 24 hours

**Trained Day**:
A **Day** on which a **Player** completed at least one **Session Run**. A **Day** that reached the **Daily Cap** still counts. Belongs to the week (Monday to Sunday) its **Day** falls in.
_Avoid_: Workout day, streak day, active day

**Skill Points**:
Points a **Player** earns towards one **Skill** by completing **Exercises** that train it. An **Exercise** that trains several **Skills** earns its full points in each. Limited by a **Daily Cap**.
_Avoid_: XP, score, stars

**Daily Cap**:
The most **Skill Points** a **Player** can earn in one **Day**, counted across all **Skills**. Training goes on after it is reached; it just earns nothing more that **Day**.
_Avoid_: Limit, max

**Skill Rating**:
A 0–99 number for one **Skill**, derived from the **Player's** **Skill Points** in it. It starts at 0, rises fastest at first, and never goes down.
_Avoid_: Skill level, stat

**Overall Rating**:
The average of all of a **Player's** **Skill Ratings**, untrained **Skills** included, as a whole number. Never goes down.
_Avoid_: OVR, total rating

**Tier**:
The rank of a **Player Card**, from Brons through Silfur, Gull, Platína and Demantur to Goðsögn, reached by total **Skill Points** across all **Skills**. Every new **Player** starts at Brons, and a Tier is never lost. Going up a Tier is what "leveling up" means.
_Avoid_: Level, rank, league

**Player Card**:
A **Player's** identity in the app: their photo framed by their **Tier**, with their number, **Skill Ratings** and **Overall Rating**.
_Avoid_: Avatar, profile card

**Weekly Goal**:
The number of **Trained Days**, 1 to 7, a **Player** should have in a week (Monday to Sunday), set by any of their **Parents**. Every **Player** has one, starting at 3. Lowering it counts from the current week; raising it counts from next Monday. A week is met when its **Trained Days** reach the lowest goal it had, and a met week is never lost.
_Avoid_: Streak, weeks in a row, target

**Badge**:
An achievement a **Player** earns once by meeting a condition.
_Avoid_: Trophy, medal, achievement

**Weekly Challenge**:
A counted **Exercise** with a time limit and a goal ("how many in 30 seconds?") that changes each week.
_Avoid_: Contest, quest

**Record**:
A **Player's** best count in a counted **Exercise**, such as juggling.
_Avoid_: Met, high score, personal best
