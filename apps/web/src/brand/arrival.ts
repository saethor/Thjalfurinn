// A sign-in link opens a new page load, often in a new tab, so the sign-in screen Steini stood on is
// gone and nothing can morph from it. The link's landing address carries this mark instead, and the
// header's Steini flies in from where he stood on the sign-in screen.

const mark = 'signed-in';

/** Appended to where a sign-in link lands. */
export const signInArrivalSearch = `?${mark}`;

let arriving = false;

/** Read once before the router starts: notes the arrival and takes the mark out of the address. */
export function noteSignInArrival(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(mark)) return;
  url.searchParams.delete(mark);
  window.history.replaceState(window.history.state, '', url);
  arriving = true;
}

/** True once, for the first header Steini drawn after a sign-in link was opened. */
export function takeSignInArrival(): boolean {
  const arrived = arriving;
  arriving = false;
  return arrived;
}
