import { describe, expect, it } from 'vitest';
import {
  assembleExercise,
  FeatheredFill,
  KeyOfUnchosenPart,
  PoseOfMissingPart,
  RmlSyntaxError,
  UnknownBallDesign,
  UnknownPart,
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
  it("poses the Rig's parts, includes the ones the Exercise chooses and adds its drill to the Rig's artboard", () => {
    expect(squash(assembleExercise({ rig, exercise }).rml)).toBe(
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
    expect(squash(assembleExercise({ rig, exercise: kneeUps }).rml)).toBe(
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

    expect(() => assembleExercise({ rig, exercise: posingTheBall })).toThrow(new KeyOfUnchosenPart('Ball', '1:400'));
    expect(() => assembleExercise({ rig, exercise: squashingTheBall })).toThrow(new KeyOfUnchosenPart('Ball', '1:400'));
  });

  it("plays the Exercise's drill layers in the Rig's Exercise state machine, before the Rig's own blink", () => {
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
    const drill = `
<Exercise>
    <StateMachineLayer name="Roll"><AnimationState animationId="1:800" id="1:901"/></StateMachineLayer>
    <LinearAnimation duration="150" name="Roll" id="1:800"/>
</Exercise>`;

    expect(squash(assembleExercise({ rig: blinkingRig, exercise: drill }).rml)).toBe(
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

  it('fails, naming the part, when the Exercise poses a part the Rig does not have', () => {
    const posingAHat = exercise.replace('<Pose objectId="1:301"', '<Pose objectId="1:130"');

    expect(() => assembleExercise({ rig, exercise: posingAHat })).toThrow(new PoseOfMissingPart('1:130'));
  });

  it('fails, naming the part, when the Exercise chooses a part the Rig does not have', () => {
    const choosingAHat = exercise.replace('<Part name="Ball"/>', '<Part name="Ball"/><Part name="Hat"/>');

    expect(() => assembleExercise({ rig, exercise: choosingAHat })).toThrow(new UnknownPart('Hat'));
  });

  it('keeps the hash for unchanged sources and changes it when the Rig or the Exercise changes', () => {
    const hashOf = (sources: { rig: string; exercise: string }) => assembleExercise(sources).hash;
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

    expect(assembleExercise({ rig, exercise: reworded }).hash).toBe(assembleExercise({ rig, exercise }).hash);
  });

  it('fails, naming the fill, when the Rig or the Exercise feathers a fill, which the app player draws hard', () => {
    const feather = '<Fill name="Shade"><SolidColor colorValue="660D0F1A"/><Feather strength="8" name="Core"/></Fill>';
    const featheredRig = rig.replace('<Ellipse width="36" height="18" name="Path"/>', `$&${feather}`);
    const featheredExercise = exercise.replace('</Exercise>', `<Shape name="Dust">${feather}</Shape></Exercise>`);

    expect(() => assembleExercise({ rig: featheredRig, exercise })).toThrow(new FeatheredFill('Shade'));
    expect(() => assembleExercise({ rig, exercise: featheredExercise })).toThrow(new FeatheredFill('Shade'));
  });

  it('fails on an Exercise whose elements are not closed', () => {
    const unclosed = exercise.replace(
      '<KeyFrameDouble value="118" frame="8"/>',
      '<KeyFrameDouble value="118" frame="8">',
    );

    expect(() => assembleExercise({ rig, exercise: unclosed })).toThrow(RmlSyntaxError);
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
    expect(squash(assembleExercise({ rig: rigWithBallDesigns, exercise: ballTaps }).rml)).toBe(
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
    const hashes = (rig: string) => [ballTaps, kneeUps].map((exercise) => assembleExercise({ rig, exercise }).hash);
    const [withBall, withoutBall] = hashes(rigWithBallDesigns);

    expect(hashes(goldBall)).toEqual([expect.not.stringMatching(withBall ?? ''), withoutBall]);
  });

  it("fails, naming the design, when the current ball is not one of the Rig's designs", () => {
    const missing = rigWithBallDesigns.replace('currentBall="Classic"', 'currentBall="World Cup"');

    expect(() => assembleExercise({ rig: missing, exercise: ballTaps })).toThrow(new UnknownBallDesign('World Cup'));
  });
});
