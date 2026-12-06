import { describe, expect, it } from 'vitest';
import { assembleExercise, PoseOfMissingPart, RmlSyntaxError } from './assemble.ts';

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
    </Artboard>
</Rive>`;

const exercise = `
<Exercise>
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

describe('assembling an Exercise from the Rig', () => {
  it("poses the Rig's parts and adds the Exercise's drill to the Rig's artboard", () => {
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

  it('fails on an Exercise whose elements are not closed', () => {
    const unclosed = exercise.replace(
      '<KeyFrameDouble value="118" frame="8"/>',
      '<KeyFrameDouble value="118" frame="8">',
    );

    expect(() => assembleExercise({ rig, exercise: unclosed })).toThrow(RmlSyntaxError);
  });
});
