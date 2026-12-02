import { type QueryClient, queryOptions } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';
import { isSignedIn } from './sign-in.ts';

/** Whether a Parent is signed in on this device, asked again on every navigation. */
const signedInQuery = queryOptions({ queryKey: ['signed-in'], queryFn: isSignedIn, staleTime: 0 });

/** For a route's `beforeLoad`: a signed-out visitor is sent to sign in. */
export async function sendSignedOutToSignIn({ context }: { context: { queryClient: QueryClient } }) {
  if (!(await context.queryClient.fetchQuery(signedInQuery))) throw redirect({ to: '/sign-in' });
}

/** For the sign-in screen's `beforeLoad`: a Parent already signed in goes home. */
export async function sendSignedInHome({ context }: { context: { queryClient: QueryClient } }) {
  if (await context.queryClient.fetchQuery(signedInQuery)) throw redirect({ to: '/' });
}
