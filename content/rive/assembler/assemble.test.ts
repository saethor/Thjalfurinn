import { describe, expect, it } from 'vitest';
import {
  assembleExercise,
  FeatheredFill,
  KeyOfMissingPart,
  KeyOfUnchosenPart,
  MissingAttribute,
  MoveOverlapsExerciseKeys,
  MovesOverlap,
  RmlSyntaxError,
  UnknownBallDesign,
  UnknownMove,
  UnknownPart,
  UnknownView,
} from './assemble.ts';

const rig = `
<Rive version="1" kind="fragment">
    <!-- Steini, unposed. -->
    <Artboard defaultStateMachineId="1:900" width="320" height="320" name="Steini" id="1:1">
        <Node y="237" name="Foot R" id="1:200">
            <Shape name="Shoe"><Ellipse width="36" height="18" name="Path"/></Shape>
        </Node>
        <Shape name="Leg R">
            <PointsPath name="Path">
                <CubicDetachedVertex outDistance="18" id="1:301"/>
            </PointsPath>
        </Shape>
        <!-- An optional part: only an Exercise that chooses the ball has one. -->
        <Node y="296" name="Ball" id="1:400" part="Ball">
            <Shape name="Leather"><Ellipse width="52" height="52" name="Path"/></Shape>
        </Node>
    </Artboard>
</Rive>`;

const exercise = `
<Exercise>
    <Part name="Ball"/>
    <!-- Frame 0: right sole on the ball. -->
    <Pose objectId="1:200" x="154" y="230" rotation="0.2"/>
    <Pose objectId="1:301" x="158" y="206"/>
    <LinearAnimation loopValue="loop" fps="60" duration="48" name="Tap" id="1:800">
        <KeyedObject objectId="1:200">
            <KeyedProperty property="x">
                <KeyFrameDouble value="154" frame="0"/>
                <KeyFrameDouble value="118" frame="8"/>
            </KeyedProperty>
        </KeyedObject>
    </LinearAnimation>
</Exercise>`;

/** The same RML whatever its indentation. */
function squash(rml: string): string {
  return rml.replace(/>\s+</g, '><').trim();
}

const kneeUps = `
<Exercise>
    <Pose objectId="1:200" x="154" y="230"/>
</Exercise>`;

describe('assembling an Exercise from the Rig', () => {
  it("poses the Rig's parts, includes the ones the Exercise chooses and adds its animation to the Rig's artboard", () => {
    expect(squash(assembleExercise({ moves: [], rig, exercise }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard defaultStateMachineId="1:900" width="320" height="320" name="Steini" id="1:1">
        <Node y="230" name="Foot R" id="1:200" x="154" rotation="0.2">
            <Shape name="Shoe"><Ellipse width="36" height="18" name="Path"/></Shape>
        </Node>
        <Shape name="Leg R">
            <PointsPath name="Path">
                <CubicDetachedVertex outDistance="18" id="1:301" x="158" y="206"/>
            </PointsPath>
        </Shape>
        <Node y="296" name="Ball" id="1:400">
            <Shape name="Leather"><Ellipse width="52" height="52" name="Path"/></Shape>
        </Node>
        <LinearAnimation loopValue="loop" fps="60" duration="48" name="Tap" id="1:800">
            <KeyedObject objectId="1:200">
                <KeyedProperty property="x">
                    <KeyFrameDouble value="154" frame="0"/>
                    <KeyFrameDouble value="118" frame="8"/>
                </KeyedProperty>
            </KeyedObject>
        </LinearAnimation>
    </Artboard>
</Rive>`),
    );
  });

  it('leaves out an optional part the Exercise does not choose', () => {
    expect(squash(assembleExercise({ moves: [], rig, exercise: kneeUps }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard defaultStateMachineId="1:900" width="320" height="320" name="Steini" id="1:1">
        <Node y="230" name="Foot R" id="1:200" x="154">
            <Shape name="Shoe"><Ellipse width="36" height="18" name="Path"/></Shape>
        </Node>
        <Shape name="Leg R">
            <PointsPath name="Path">
                <CubicDetachedVertex outDistance="18" id="1:301"/>
            </PointsPath>
        </Shape>
    </Artboard>
</Rive>`),
    );
  });

  it('keeps a drawing marked as the stand-in for an optional part only while the Exercise does not choose that part', () => {
    const rigWithKnees = `
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Shape name="Leg R" part="!Knees">
            <PointsPath name="Path"><CubicDetachedVertex id="1:301"/><CubicDetachedVertex id="1:302"/></PointsPath>
        </Shape>
        <Shape name="Leg R" part="Knees">
            <PointsPath name="Path"><CubicDetachedVertex id="1:301"/><CubicDetachedVertex id="1:303"/><CubicDetachedVertex id="1:302"/></PointsPath>
        </Shape>
    </Artboard>
</Rive>`;
    const straight = '<Exercise><Pose objectId="1:302" x="154"/></Exercise>';
    const bent = '<Exercise><Part name="Knees"/><Pose objectId="1:303" x="150"/></Exercise>';

    expect(squash(assembleExercise({ moves: [], rig: rigWithKnees, exercise: straight }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Shape name="Leg R">
            <PointsPath name="Path"><CubicDetachedVertex id="1:301"/><CubicDetachedVertex id="1:302" x="154"/></PointsPath>
        </Shape>
    </Artboard>
</Rive>`),
    );
    expect(squash(assembleExercise({ moves: [], rig: rigWithKnees, exercise: bent }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Shape name="Leg R">
            <PointsPath name="Path"><CubicDetachedVertex id="1:301"/><CubicDetachedVertex id="1:303" x="150"/><CubicDetachedVertex id="1:302"/></PointsPath>
        </Shape>
    </Artboard>
</Rive>`),
    );
    expect(() =>
      assembleExercise({
        moves: [],
        rig: rigWithKnees,
        exercise: '<Exercise><Pose objectId="1:303" x="150"/></Exercise>',
      }),
    ).toThrow(new KeyOfUnchosenPart('Knees', '1:303'));
  });

  it('fails, naming the part, when the Exercise poses or animates a part it did not choose', () => {
    const posingTheBall = kneeUps.replace('</Exercise>', '<Pose objectId="1:400" x="160"/></Exercise>');
    const squashingTheBall = kneeUps.replace(
      '</Exercise>',
      `<LinearAnimation name="Knee-ups" id="1:800">
          <KeyedObject objectId="1:400">
              <KeyedProperty property="scaleY"><KeyFrameDouble value="0.9" frame="0"/></KeyedProperty>
          </KeyedObject>
      </LinearAnimation></Exercise>`,
    );

    expect(() => assembleExercise({ moves: [], rig, exercise: posingTheBall })).toThrow(
      new KeyOfUnchosenPart('Ball', '1:400'),
    );
    expect(() => assembleExercise({ moves: [], rig, exercise: squashingTheBall })).toThrow(
      new KeyOfUnchosenPart('Ball', '1:400'),
    );
  });

  it("plays the Exercise's layers in the Rig's Exercise state machine, before the Rig's own blink", () => {
    const blinkingRig = `
<Rive version="1" kind="fragment">
    <Artboard defaultStateMachineId="1:900" name="Steini" id="1:1">
        <Node name="Eyes" id="1:121"/>
        <StateMachine name="Exercise" id="1:900">
            <StateMachineLayer name="Blink"><AnimationState animationId="1:810" id="1:902"/></StateMachineLayer>
        </StateMachine>
        <LinearAnimation duration="170" name="Blink" id="1:810"/>
    </Artboard>
</Rive>`;
    const rolling = `
<Exercise>
    <StateMachineLayer name="Roll"><AnimationState animationId="1:800" id="1:901"/></StateMachineLayer>
    <LinearAnimation duration="150" name="Roll" id="1:800"/>
</Exercise>`;

    expect(squash(assembleExercise({ moves: [], rig: blinkingRig, exercise: rolling }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard defaultStateMachineId="1:900" name="Steini" id="1:1">
        <Node name="Eyes" id="1:121"/>
        <StateMachine name="Exercise" id="1:900">
            <StateMachineLayer name="Roll"><AnimationState animationId="1:800" id="1:901"/></StateMachineLayer>
            <StateMachineLayer name="Blink"><AnimationState animationId="1:810" id="1:902"/></StateMachineLayer>
        </StateMachine>
        <LinearAnimation duration="170" name="Blink" id="1:810"/>
        <LinearAnimation duration="150" name="Roll" id="1:800"/>
    </Artboard>
</Rive>`),
    );
  });

  it('fails, naming the part, when the Exercise poses or animates a part the Rig does not have', () => {
    const posingAHat = exercise.replace('<Pose objectId="1:301"', '<Pose objectId="1:130"');
    const tippingAHat = exercise.replace('<KeyedObject objectId="1:200">', '<KeyedObject objectId="1:130">');

    expect(() => assembleExercise({ moves: [], rig, exercise: posingAHat })).toThrow(new KeyOfMissingPart('1:130'));
    expect(() => assembleExercise({ moves: [], rig, exercise: tippingAHat })).toThrow(new KeyOfMissingPart('1:130'));
  });

  it('fails, naming the element and the attribute, when the Exercise leaves out one it needs', () => {
    const unnamedPart = exercise.replace('<Part name="Ball"/>', '<Part/>');
    const poseOfNothing = exercise.replace('<Pose objectId="1:301"', '<Pose');

    expect(() => assembleExercise({ moves: [], rig, exercise: unnamedPart })).toThrow(
      new MissingAttribute('Part', 'name'),
    );
    expect(() => assembleExercise({ moves: [], rig, exercise: poseOfNothing })).toThrow(
      new MissingAttribute('Pose', 'objectId'),
    );
  });

  it('fails, naming the part, when the Exercise chooses a part the Rig does not have', () => {
    const choosingAHat = exercise.replace('<Part name="Ball"/>', '<Part name="Ball"/><Part name="Hat"/>');

    expect(() => assembleExercise({ moves: [], rig, exercise: choosingAHat })).toThrow(new UnknownPart('Hat'));
  });

  it('keeps the hash for unchanged sources and changes it when the Rig or the Exercise changes', () => {
    const hashOf = (sources: { rig: string; exercise: string }) => assembleExercise({ ...sources, moves: [] }).hash;
    const before = hashOf({ rig, exercise });

    expect([
      hashOf({ rig, exercise }),
      hashOf({ rig: rig.replace('width="36"', 'width="38"'), exercise }),
      hashOf({ rig, exercise: exercise.replace('value="118"', 'value="120"') }),
    ]).toEqual([before, expect.not.stringMatching(before), expect.not.stringMatching(before)]);
  });

  it('keeps the hash when only a comment or the indentation changes, so nothing needs uploading', () => {
    const reworded = exercise
      .replace('right sole on the ball', 'the right sole rests on the ball')
      .replace(/ {4}/g, '  ');

    expect(assembleExercise({ moves: [], rig, exercise: reworded }).hash).toBe(
      assembleExercise({ moves: [], rig, exercise }).hash,
    );
  });

  it('fails, naming the fill, when the Rig, a Move or the Exercise feathers a fill, which the app player draws hard', () => {
    const feather = '<Fill name="Shade"><SolidColor colorValue="660D0F1A"/><Feather strength="8" name="Core"/></Fill>';
    const featheredRig = rig.replace('<Ellipse width="36" height="18" name="Path"/>', `$&${feather}`);
    const featheredMove = `<Move name="Dust"><Shape name="Dust">${feather}</Shape></Move>`;
    const featheredExercise = exercise.replace('</Exercise>', `<Shape name="Dust">${feather}</Shape></Exercise>`);

    expect(() => assembleExercise({ moves: [], rig: featheredRig, exercise })).toThrow(new FeatheredFill('Shade'));
    expect(() => assembleExercise({ moves: [featheredMove], rig, exercise })).toThrow(new FeatheredFill('Shade'));
    expect(() => assembleExercise({ moves: [], rig, exercise: featheredExercise })).toThrow(new FeatheredFill('Shade'));
  });

  it('fails on an Exercise whose elements are not closed', () => {
    const unclosed = exercise.replace(
      '<KeyFrameDouble value="118" frame="8"/>',
      '<KeyFrameDouble value="118" frame="8">',
    );

    expect(() => assembleExercise({ moves: [], rig, exercise: unclosed })).toThrow(RmlSyntaxError);
  });
});

/** A Rig with two ball designs, the classic one current. */
const rigWithBallDesigns = `
<Rive version="1" kind="fragment" currentBall="Classic">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Node y="237" name="Foot R" id="1:200"/>
        <Node y="296" name="Ball" id="1:400" part="Ball" ballDesign="Classic">
            <Shape name="Leather"><Ellipse width="52" height="52" name="Path"/></Shape>
        </Node>
        <Node y="296" name="Ball" id="1:400" part="Ball" ballDesign="Gold">
            <Shape name="Leather"><Ellipse width="52" height="52" name="Path"/><Fill name="Gold"/></Shape>
        </Node>
        <Shape y="296" name="Shadow Ball" id="1:520" part="Ball"/>
    </Artboard>
</Rive>`;

const ballTaps = `
<Exercise>
    <Part name="Ball"/>
    <Pose objectId="1:400" x="160"/>
</Exercise>`;

describe("the Rig's ball designs", () => {
  it('assembles only the current ball design, posed', () => {
    expect(squash(assembleExercise({ moves: [], rig: rigWithBallDesigns, exercise: ballTaps }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Node y="237" name="Foot R" id="1:200"/>
        <Node y="296" name="Ball" id="1:400" x="160">
            <Shape name="Leather"><Ellipse width="52" height="52" name="Path"/></Shape>
        </Node>
        <Shape y="296" name="Shadow Ball" id="1:520"/>
    </Artboard>
</Rive>`),
    );
  });

  it('changes the hash of an Exercise with the ball when the current ball changes, and not of one without it', () => {
    const goldBall = rigWithBallDesigns.replace('currentBall="Classic"', 'currentBall="Gold"');
    const hashes = (rig: string) =>
      [ballTaps, kneeUps].map((exercise) => assembleExercise({ moves: [], rig, exercise }).hash);
    const [withBall, withoutBall] = hashes(rigWithBallDesigns);

    expect(hashes(goldBall)).toEqual([expect.not.stringMatching(withBall ?? ''), withoutBall]);
  });

  it("fails, naming the design, when the current ball is not one of the Rig's designs", () => {
    const missing = rigWithBallDesigns.replace('currentBall="Classic"', 'currentBall="World Cup"');

    expect(() => assembleExercise({ moves: [], rig: missing, exercise: ballTaps })).toThrow(
      new UnknownBallDesign('World Cup'),
    );
  });
});

/** A Rig whose right shoe is drawn once per View, keeping its id, and whose ball is the same in both. */
const rigWithViews = `
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Node name="Foot R" id="1:200" view="Front">
            <Shape name="Shoe"><Ellipse width="36" height="18" name="Path"/></Shape>
        </Node>
        <Node name="Body" id="1:100"/>
        <Node name="Foot R" id="1:200" view="Side">
            <Shape name="Shoe"><Rectangle width="40" height="14" name="Path"/></Shape>
        </Node>
    </Artboard>
</Rive>`;

describe("the Rig's Views", () => {
  it('assembles the Front View for an Exercise that names no View', () => {
    const front = '<Exercise><Pose objectId="1:200" x="154"/></Exercise>';

    expect(squash(assembleExercise({ moves: [], rig: rigWithViews, exercise: front }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Node name="Foot R" id="1:200" x="154">
            <Shape name="Shoe"><Ellipse width="36" height="18" name="Path"/></Shape>
        </Node>
        <Node name="Body" id="1:100"/>
    </Artboard>
</Rive>`),
    );
  });

  it("assembles the View the Exercise names, posing that View's drawing of each part", () => {
    const side = '<Exercise><View name="Side"/><Pose objectId="1:200" x="154"/></Exercise>';

    expect(squash(assembleExercise({ moves: [], rig: rigWithViews, exercise: side }).rml)).toBe(
      squash(`
<Rive version="1" kind="fragment">
    <Artboard width="320" height="320" name="Steini" id="1:1">
        <Node name="Body" id="1:100"/>
        <Node name="Foot R" id="1:200" x="154">
            <Shape name="Shoe"><Rectangle width="40" height="14" name="Path"/></Shape>
        </Node>
    </Artboard>
</Rive>`),
    );
  });

  it('fails, naming the View, when the Exercise names a View the Rig does not draw', () => {
    const top = '<Exercise><View name="Top"/></Exercise>';

    expect(() => assembleExercise({ moves: [], rig: rigWithViews, exercise: top })).toThrow(new UnknownView('Top'));
  });
});

/** A hop: Steini's foot rises 7 and lands again, as offsets from wherever it stands. */
const hop = `
<Move name="Hop">
    <KeyedObject objectId="1:200">
        <KeyedProperty property="y">
            <KeyFrameDouble value="0" frame="0" interpolationType="cubic"/>
            <KeyFrameDouble value="-7" frame="6" interpolationType="cubic"/>
            <KeyFrameDouble value="0" frame="12" interpolationType="hold"/>
        </KeyedProperty>
    </KeyedObject>
</Move>`;

/** An Exercise that stands at `y` and hops at frame 4. */
function hoppingAt(y: number): string {
  return `
<Exercise>
    <Pose objectId="1:200" y="${y}"/>
    <LinearAnimation duration="48" name="Hop" id="1:800">
        <Move name="Hop" frame="4"/>
    </LinearAnimation>
</Exercise>`;
}

/** An Exercise whose foot eases by smoothstep from 200 at frame 0 to 224 at frame 24, hopping at frame 6. */
const smoothstepUnderAHopAt6 = hoppingAt(200).replace(
  '<Move name="Hop" frame="4"/>',
  `<KeyedObject objectId="1:200">
      <KeyedProperty property="y">
          <KeyFrameDouble value="200" frame="0" interpolationType="cubic"><CubicEaseInterpolator x1="0.3333333333333333" y1="0" x2="0.6666666666666666" y2="1"/></KeyFrameDouble>
          <KeyFrameDouble value="224" frame="24"/>
      </KeyedProperty>
  </KeyedObject>
  <Move name="Hop" frame="6"/>`,
);

/** Each keyframe's frame and value, in the order the RML has them. */
function keysOf(rml: string): number[][] {
  return Array.from(rml.matchAll(/<KeyFrameDouble value="([\d.-]+)" frame="(\d+)"/g), ([, value, frame]) => [
    Number(frame),
    Number(value),
  ]);
}

describe("Moves placed in an Exercise's animation", () => {
  it("keys the Move at the frame it is placed, as offsets from the Exercise's pose", () => {
    expect(squash(assembleExercise({ rig, moves: [hop], exercise: hoppingAt(230) }).rml)).toContain(
      squash(`
<LinearAnimation duration="48" name="Hop" id="1:800">
    <KeyedObject objectId="1:200">
        <KeyedProperty property="y">
            <KeyFrameDouble value="230" frame="4" interpolationType="cubic"/>
            <KeyFrameDouble value="223" frame="10" interpolationType="cubic"/>
            <KeyFrameDouble value="230" frame="16" interpolationType="hold"/>
        </KeyedProperty>
    </KeyedObject>
</LinearAnimation>`),
    );
  });

  it("adds its offsets to the Exercise's own motion at each of its keyframes, eased as the Exercise eases", () => {
    // Smoothstep from 200 at frame 0 to 224 at frame 24: the hop's keys at 6, 12 and 18 fall a quarter,
    // a half and three quarters of the way, where smoothstep is 0.15625, 0.5 and 0.84375.
    const keys = keysOf(assembleExercise({ rig, moves: [hop], exercise: smoothstepUnderAHopAt6 }).rml);

    expect(keys).toEqual([
      [0, 200],
      [6, 203.75],
      [12, 205],
      [18, 220.25],
      [24, 224],
    ]);
  });

  it("keeps the Exercise's own motion before and after the Move, cutting its ease at the Move's ends", () => {
    // Smoothstep's first quarter, scaled to fill its own segment, has handles (1/3, 0) and (2/3, 0.4);
    // its last quarter (1/3, 0.6) and (2/3, 1).
    expect(squash(assembleExercise({ rig, moves: [hop], exercise: smoothstepUnderAHopAt6 }).rml)).toContain(
      squash(`
<KeyedProperty property="y">
    <KeyFrameDouble value="200" frame="0" interpolationType="cubic"><CubicEaseInterpolator x1="0.333333" y1="0" x2="0.666667" y2="0.4"/></KeyFrameDouble>
    <KeyFrameDouble value="203.75" frame="6" interpolationType="cubic"/>
    <KeyFrameDouble value="205" frame="12" interpolationType="cubic"/>
    <KeyFrameDouble value="220.25" frame="18" interpolationType="cubic"><CubicEaseInterpolator x1="0.333333" y1="0.6" x2="0.666667" y2="1"/></KeyFrameDouble>
    <KeyFrameDouble value="224" frame="24"/>
</KeyedProperty>`),
    );
  });

  it("adds its offsets to the value an Exercise's held key holds", () => {
    const holdingUnderTheHop = hoppingAt(230).replace(
      '<Move name="Hop" frame="4"/>',
      `<KeyedObject objectId="1:200">
          <KeyedProperty property="y">
              <KeyFrameDouble value="230" frame="0" interpolationType="hold"/>
              <KeyFrameDouble value="260" frame="24"/>
          </KeyedProperty>
      </KeyedObject>
      <Move name="Hop" frame="4"/>`,
    );

    expect(keysOf(assembleExercise({ rig, moves: [hop], exercise: holdingUnderTheHop }).rml)).toEqual([
      [0, 230],
      [4, 230],
      [10, 223],
      [16, 230],
      [24, 260],
    ]);
  });

  it('moves relative to each stance it is placed in', () => {
    const peakOf = (y: number) =>
      /<KeyFrameDouble value="([\d.-]+)" frame="10"/.exec(
        assembleExercise({ rig, moves: [hop], exercise: hoppingAt(y) }).rml,
      )?.[1];

    expect([peakOf(230), peakOf(287)]).toEqual(['223', '280']);
  });

  it("fails, naming the Move and the Exercise's animation, when both key one property at overlapping frames", () => {
    const keyingY = (frames: number[]) =>
      hoppingAt(230).replace(
        '<Move name="Hop" frame="4"/>',
        `<KeyedObject objectId="1:200">
            <KeyedProperty property="y">
                ${frames.map((frame) => `<KeyFrameDouble value="230" frame="${frame}"/>`).join('')}
            </KeyedProperty>
        </KeyedObject>
        <Move name="Hop" frame="4"/>`,
      );

    expect(() => assembleExercise({ rig, moves: [hop], exercise: keyingY([0, 8]) })).toThrow(
      new MoveOverlapsExerciseKeys('Hop', 'Hop', '1:200', 'y'),
    );
    expect(squash(assembleExercise({ rig, moves: [hop], exercise: keyingY([0, 48]) }).rml)).toContain(
      squash(`
<KeyedProperty property="y">
    <KeyFrameDouble value="230" frame="0"/>
    <KeyFrameDouble value="230" frame="4" interpolationType="cubic"/>
    <KeyFrameDouble value="223" frame="10" interpolationType="cubic"/>
    <KeyFrameDouble value="230" frame="16" interpolationType="hold"/>
    <KeyFrameDouble value="230" frame="48"/>
</KeyedProperty>`),
    );
  });

  it('fails, naming both, when two Moves key one property at overlapping frames', () => {
    const squat = hop.replace('name="Hop"', 'name="Squat"').replace('value="-7"', 'value="5"');
    const hopIntoASquat = hoppingAt(230).replace(
      '<Move name="Hop" frame="4"/>',
      '<Move name="Hop" frame="4"/><Move name="Squat" frame="12"/>',
    );

    expect(() => assembleExercise({ rig, moves: [hop, squat], exercise: hopIntoASquat })).toThrow(
      new MovesOverlap('Hop', 'Squat', '1:200', 'y'),
    );
  });

  it('fails, naming the element and the attribute, when a placement or a Move leaves out one it needs', () => {
    const assembling =
      (exercise: string, move = hop) =>
      () =>
        assembleExercise({ rig, moves: [move], exercise });

    expect(assembling(hoppingAt(230).replace(' frame="4"', ''))).toThrow(new MissingAttribute('Move', 'frame'));
    expect(assembling(hoppingAt(230).replace('<Move name="Hop" ', '<Move '))).toThrow(
      new MissingAttribute('Move', 'name'),
    );
    expect(assembling(hoppingAt(230), hop.replace(' property="y"', ''))).toThrow(
      new MissingAttribute('KeyedProperty', 'property'),
    );
    expect(assembling(hoppingAt(230), hop.replace(' objectId="1:200"', ''))).toThrow(
      new MissingAttribute('KeyedObject', 'objectId'),
    );
  });

  it('changes the hash of an Exercise that places a changed Move, and not of one that does not', () => {
    const higherHop = hop.replace('value="-7"', 'value="-9"');
    const hashes = (moves: string[]) =>
      [hoppingAt(230), exercise].map((source) => assembleExercise({ rig, moves, exercise: source }).hash);
    const [hopping, tapping] = hashes([hop]);

    expect(hashes([higherHop])).toEqual([expect.not.stringMatching(hopping ?? ''), tapping]);
  });

  it('fails, naming the Move, when the Exercise places a Move the Rig does not have', () => {
    expect(() => assembleExercise({ rig, moves: [], exercise: hoppingAt(230) })).toThrow(new UnknownMove('Hop'));
  });
});
