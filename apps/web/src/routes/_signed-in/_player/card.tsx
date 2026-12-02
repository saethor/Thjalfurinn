import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { formatPoints } from '@thjalfurinn/ui/lib/format';
import { skillNames } from '../../../i18n/skill-names.ts';
import { tierNames } from '../../../i18n/tier-names.ts';
import { orpc } from '../../../lib/orpc.ts';
import { deviceQuery } from '../../../player-mode/device-query.ts';
import type { Tier } from '../../../session-run/run-result.ts';
import { skillFills } from '../../../session-run/skill-hues.ts';

// The Player Card (DESIGN.md): the foil-framed card with the Overall Rating, name, number and Tier,
// and beside it the way to the next Tier and every Skill's Rating and points. The name and number
// come from `family.device`; the rest from `progress.playerCard`.
export const Route = createFileRoute('/_signed-in/_player/card')({
  component: PlayerCardScreen,
});

function PlayerCardScreen() {
  const { i18n, t } = useLingui();
  const { data: device } = useQuery(deviceQuery);
  const card = useQuery(orpc.progress.playerCard.queryOptions());
  if (device?.mode !== 'player') return null;
  const { player } = device;

  const back = (
    <Link to="/player" className="self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink">
      <Trans>Back</Trans>
    </Link>
  );
  if (card.isError) {
    return (
      <>
        {back}
        <p role="alert">
          <Trans>The Player Card couldn't be loaded. Try again.</Trans>
        </p>
      </>
    );
  }
  if (card.data === undefined) return back;
  const { skills, overallRating, tier, totalPoints, nextThreshold } = card.data;
  const tierName = i18n._(tierNames[tier]);
  const total = formatPoints(totalPoints, i18n.locale);

  return (
    <>
      {back}
      <div className="mx-auto grid w-full max-w-[1180px] items-center gap-[5vw] min-[760px]:grid-cols-[minmax(300px,420px)_1fr]">
        <div className="foil relative aspect-[5/7] w-full max-w-[420px] rounded-[22px] p-5 text-print-ink shadow-[0_14px_30px_rgba(0,0,0,0.45),0_2px_4px_rgba(0,0,0,0.3)] motion-safe:animate-foil-sweep">
          <div className="grid h-full grid-rows-[1fr_auto] overflow-hidden rounded-xl bg-album-cobalt">
            <div className="relative grid place-items-end bg-[#8e98ad]">
              <svg viewBox="0 0 200 180" aria-hidden="true" className="mx-auto w-[78%]">
                <circle cx="100" cy="62" r="38" fill="currentColor" />
                <path d="M22 180c4-46 36-72 78-72s74 26 78 72z" fill="currentColor" />
              </svg>
              <p className="absolute top-3 right-3.5 text-center leading-[0.9]">
                <b className="block text-[64px] font-black [font-stretch:125%]">
                  {formatPoints(overallRating, i18n.locale)}
                </b>
                <span className="text-[13px] font-extrabold tracking-[0.12em] uppercase">
                  <Trans>Overall</Trans>
                </span>
              </p>
            </div>
            <p className="flex items-baseline gap-3 bg-print-ink px-[18px] py-3.5 text-sticker-white">
              <b className="truncate text-[34px] font-black uppercase [font-stretch:120%]">{player.name}</b>
              <span className="ml-auto text-[40px] font-black tabular-nums [font-stretch:125%]">{player.number}</span>
            </p>
          </div>
          <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-print-ink px-4 py-1.5 text-[15px] font-black tracking-[0.14em] text-tier-silfur uppercase shadow-[0_6px_14px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.3)]">
            {tierName}
          </span>
        </div>
        <div className="flex flex-col">
          <h1 className="text-[clamp(40px,7vh,72px)] leading-[0.95] font-black uppercase [font-stretch:122%]">
            {player.name}
          </h1>
          <p className="mt-[1.4vh] text-xl font-semibold text-cobalt-ink-tint">
            {nextThreshold === null ? (
              <Trans>
                {tierName} · {total} Skill Points
              </Trans>
            ) : (
              <ToNextTier tierName={tierName} total={total} nextThreshold={nextThreshold} next={nextTier(tier)} />
            )}
          </p>
          <div
            role="progressbar"
            aria-label={t`Points to the next Tier`}
            aria-valuemin={0}
            aria-valuemax={nextThreshold ?? totalPoints}
            aria-valuenow={totalPoints}
            className="mt-[1.6vh] h-4 max-w-[520px] overflow-hidden rounded-full bg-album-cobalt-deep"
          >
            <i
              className="block h-full rounded-full bg-linear-to-r from-tier-silfur to-tier-gull"
              style={{ width: `${nextThreshold === null ? 100 : (100 * totalPoints) / nextThreshold}%` }}
            />
          </div>
          <ul aria-label={t`Skill Ratings`} className="mt-[4vh] grid max-w-[620px] grid-cols-2 gap-x-7 gap-y-4">
            {skills.map(({ skill, points, rating }) => (
              <li key={skill} className="grid grid-cols-[76px_1fr] items-center gap-x-3.5">
                <b className="row-span-2 text-[40px] leading-none font-black tabular-nums [font-stretch:125%]">
                  {formatPoints(rating, i18n.locale)}
                </b>
                <span className="text-lg font-extrabold tracking-[0.04em]">
                  {i18n._(skillNames[skill])} <SkillPoints points={points} />
                </span>
                <span className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-album-cobalt-deep">
                  <i className={`block h-full rounded-full ${skillFills[skill]}`} style={{ width: `${rating}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

function ToNextTier(props: { tierName: string; total: string; nextThreshold: number; next: Tier }) {
  const { i18n } = useLingui();
  const { tierName, total } = props;
  const threshold = formatPoints(props.nextThreshold, i18n.locale);
  const nextTierName = i18n._(tierNames[props.next]);
  return (
    <Trans>
      {tierName} · {total} of {threshold} Skill Points to {nextTierName}
    </Trans>
  );
}

function SkillPoints(props: { points: number }) {
  const { i18n } = useLingui();
  const points = formatPoints(props.points, i18n.locale);
  return (
    <span className="font-semibold text-cobalt-ink-tint">
      <Trans>{points} Skill Points</Trans>
    </span>
  );
}

/** Brons, Silfur, Gull, Platína, Demantur, Goðsögn, lowest first. */
const tierOrder: readonly Tier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend'];

/** The Tier above `tier`; only asked below Goðsögn, where there is a next threshold. */
function nextTier(tier: Tier): Tier {
  return tierOrder[tierOrder.indexOf(tier) + 1] ?? 'legend';
}
