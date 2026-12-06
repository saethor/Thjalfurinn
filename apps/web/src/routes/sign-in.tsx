import { Plural, Trans, useLingui } from '@lingui/react/macro';
import { useMutation, useQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { CentredLogo } from '../brand/wordmark.tsx';
import { outboxQuery } from '../session-run/outbox-store.ts';
import {
  emailSignInLink,
  PasskeyNotUsed,
  passkeysWork,
  signInWithPasskey,
  TooManySignInLinks,
} from '../sign-in/sign-in.ts';
import { sendSignedInHome } from '../sign-in/signed-in.ts';

type SignInSearch = {
  /** `expired`: the visitor opened a sign-in link that had expired or was already used. */
  link?: 'expired';
};

// Signing up and signing in are the same form (ADR 0010): a Parent enters their email and opens
// the link they are sent.
export const Route = createFileRoute('/sign-in')({
  validateSearch: (search: Record<string, unknown>): SignInSearch =>
    search.link === 'expired' ? { link: 'expired' } : {},
  beforeLoad: sendSignedInHome,
  component: SignIn,
  staticData: { logo: 'centred' },
});

const buttonClassName = 'self-start rounded-full bg-sticker-white px-6 py-3 font-extrabold text-print-ink';

function SignIn() {
  const { t } = useLingui();
  const { link } = Route.useSearch();
  const sending = useMutation({ mutationFn: emailSignInLink });
  // Finished runs kept through sign-out or an ended session send once their Parent is back (ADR 0012).
  const { data: outbox = [] } = useQuery(outboxQuery);
  const waiting = outbox.filter((run) => run.status === 'waiting').length;

  return (
    // The whole sign-in sits in the middle of the page, under the app's name.
    <div className="my-auto flex flex-col gap-6 pb-[6vh]">
      <CentredLogo />
      <h1 className="mt-4 text-4xl font-black">
        <Trans>Sign in</Trans>
      </h1>
      {waiting > 0 && (
        <p role="status" className="font-bold">
          <Plural
            value={waiting}
            one="A Parent needs to sign in: # finished run is waiting to be sent."
            other="A Parent needs to sign in: # finished runs are waiting to be sent."
          />
        </p>
      )}
      {sending.isSuccess ? (
        <SentTo email={sending.variables} onAnotherEmail={() => sending.reset()} />
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const email = new FormData(event.currentTarget).get('email');
            if (typeof email === 'string') sending.mutate(email.trim());
          }}
        >
          {link === 'expired' && (
            <p role="alert">
              <Trans>That sign-in link has expired or was already used. Ask for a new one.</Trans>
            </p>
          )}
          <p>
            <Trans>
              Enter your email and we'll send you a link to sign in. New here? The same link creates your account.
            </Trans>
          </p>
          <label className="flex flex-col gap-2">
            <span className="font-extrabold">
              <Trans>Email</Trans>
            </span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={t`you@example.com`}
              className="rounded-lg bg-sticker-white px-4 py-3 text-print-ink"
            />
          </label>
          {sending.isError && (
            <p role="alert">
              {sending.error instanceof TooManySignInLinks ? (
                <Trans>Too many sign-in links were asked for. Try again in a few minutes.</Trans>
              ) : (
                <Trans>Sending the link failed. Try again.</Trans>
              )}
            </p>
          )}
          <button type="submit" className={buttonClassName} disabled={sending.isPending}>
            <Trans>Email me a sign-in link</Trans>
          </button>
        </form>
      )}
      {passkeysWork() && <PasskeySignIn />}
      <p className="text-sm">
        {/* The privacy notice is reachable signed out. */}
        <Link to="/personuvernd" className="underline">
          <Trans>How we look after your data</Trans>
        </Link>
      </p>
    </div>
  );
}

function SentTo({ email, onAnotherEmail }: { email: string; onAnotherEmail: () => void }) {
  return (
    <>
      <p role="status">
        <Trans>
          We sent a sign-in link to <strong>{email}</strong>. Open it on the device you want to sign in on.
        </Trans>
      </p>
      <button type="button" className="self-start underline" onClick={onAnotherEmail}>
        <Trans>Use another email</Trans>
      </button>
    </>
  );
}

/** Signing in with a passkey made on this device or one nearby, without opening email. */
function PasskeySignIn() {
  const navigate = useNavigate();
  const signingIn = useMutation({
    mutationFn: signInWithPasskey,
    onSuccess: async () => await navigate({ to: '/' }),
  });

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className="self-start underline"
        disabled={signingIn.isPending}
        onClick={() => signingIn.mutate()}
      >
        <Trans>Sign in with a passkey</Trans>
      </button>
      {signingIn.isError && (
        <p role="alert">
          {signingIn.error instanceof PasskeyNotUsed ? (
            <Trans>No passkey was used. Try again, or use the email link.</Trans>
          ) : (
            <Trans>Signing in failed. Try again.</Trans>
          )}
        </p>
      )}
    </div>
  );
}
