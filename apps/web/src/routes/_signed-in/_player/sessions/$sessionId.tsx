import { Trans, useLingui } from '@lingui/react/macro';
import { isDefinedError } from '@orpc/client';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { INTENSITY_SECONDS, type Intensity, intensities } from '@thjalfurinn/shared/contract';
import { formatDuration } from '@thjalfurinn/ui/lib/format';
import { intensityNames } from '../../../../i18n/intensity-names.ts';
import { localized } from '../../../../i18n/localized.ts';
import { orpc } from '../../../../lib/orpc.ts';
import { ExerciseStill } from '../../../../session-run/exercise-still.tsx';
import { firstIntensity } from '../../../../session-run/first-intensity.ts';
import { sessionLength } from '../../../../session-run/session-length.ts';

type StartSearch = {
  /** The Intensity picked on this screen; the screen starts on `firstIntensity` without one. */
  intensity?: Intensity;
};

// The start screen: what's coming in a Session, the Intensity to run it at, and Start. No points
// preview: the Daily Cap would make it wrong.
export const Route = createFileRoute('/_signed-in/_player/sessions/$sessionId')({
  validateSearch: (search: Record<string, unknown>): StartSearch => {
    const intensity = intensities.find((each) => each === search.intensity);
    return intensity === undefined ? {} : { intensity };
  },
  component: StartScreen,
});

function StartScreen() {
  const { i18n } = useLingui();
  const { sessionId } = Route.useParams();
  const { intensity = firstIntensity } = Route.useSearch();
  const session = useQuery(orpc.library.session.queryOptions({ input: { sessionId } }));

  return (
    <>
      <Link to="/player" className="self-start underline">
        <Trans>Back</Trans>
      </Link>
      {session.isError && (
        <p role="alert">
          {isDefinedError(session.error) && session.error.code === 'SessionNotFound' ? (
            <Trans>This Session doesn't exist any more.</Trans>
          ) : (
            <Trans>The Session couldn't be loaded. Try again.</Trans>
          )}
        </p>
      )}
      {session.data !== undefined && (
        <>
          <h1 className="text-4xl font-black uppercase">{localized(session.data.name, i18n.locale)}</h1>
          <ol className="grid grid-cols-3 gap-3">
            {session.data.exercises.map((exercise, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a Session may repeat an Exercise, and its order never changes on this screen, so the place is the identity.
              <li key={`${index}-${exercise.id}`}>
                <ExerciseStill name={localized(exercise.text, i18n.locale).name} skills={exercise.skills} />
              </li>
            ))}
          </ol>
          <IntensityPicker sessionId={sessionId} picked={intensity} />
          <p className="text-xl font-extrabold tabular-nums">
            <Total seconds={sessionLength(session.data.exercises.length, intensity)} />
          </p>
          {/* The Session Run (#48) starts here, with this Session's data and `intensity`. */}
          <button
            type="button"
            disabled
            className="rounded-[14px] bg-sticker-white px-6 py-4 text-2xl font-black text-album-cobalt uppercase shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)] disabled:opacity-40"
          >
            <Trans>Start</Trans>
          </button>
        </>
      )}
    </>
  );
}

function Total({ seconds }: { seconds: number }) {
  const length = formatDuration(seconds);
  return <Trans>Total {length}</Trans>;
}

/** Létt, Miðlungs or Erfitt, each with its work and rest times. The pick lives in the URL. */
function IntensityPicker({ sessionId, picked }: { sessionId: string; picked: Intensity }) {
  const { i18n } = useLingui();
  return (
    <fieldset className="flex rounded-xl bg-album-cobalt-deep p-1">
      <legend className="sr-only">
        <Trans>Intensity</Trans>
      </legend>
      {intensities.map((intensity) => {
        const work = formatDuration(INTENSITY_SECONDS[intensity].work);
        const rest = formatDuration(INTENSITY_SECONDS[intensity].rest);
        const isPicked = intensity === picked;
        return (
          <Link
            key={intensity}
            to="/sessions/$sessionId"
            params={{ sessionId }}
            search={{ intensity }}
            replace
            aria-current={isPicked ? 'true' : undefined}
            className={`flex flex-1 flex-col items-center rounded-[9px] px-1.5 py-2.5 leading-tight ${isPicked ? 'bg-sticker-white text-album-cobalt' : ''}`}
          >
            <span className="font-extrabold">{i18n._(intensityNames[intensity])}</span>
            <span className={`text-xs font-semibold tabular-nums ${isPicked ? '' : 'text-cobalt-ink-tint'}`}>
              <Trans>
                {work} work · {rest} rest
              </Trans>
            </span>
          </Link>
        );
      })}
    </fieldset>
  );
}
