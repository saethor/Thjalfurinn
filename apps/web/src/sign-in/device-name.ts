/** A signed-in device as a Parent would recognise it: its browser and its kind of device or system. */
export type DeviceName = { browser: string | null; system: string | null };

// Checked in order: Edge and the iOS Chrome and Firefox builds also say "Safari" or "Chrome".
const browsers: [RegExp, string][] = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/(CriOS|Chrome)\//, 'Chrome'],
  [/(FxiOS|Firefox)\//, 'Firefox'],
  [/Safari\//, 'Safari'],
];

// An iPad set to "request desktop website" (iPadOS's default) says Macintosh and is named Mac.
const systems: [RegExp, string][] = [
  [/iPad/, 'iPad'],
  [/iPhone/, 'iPhone'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Macintosh/, 'Mac'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

/** Names a device from the browser's identifying string (its UA), as the signed-in devices list shows it. */
export function deviceName(agent: string | null): DeviceName {
  if (agent === null) return { browser: null, system: null };
  return { browser: firstMatch(browsers, agent), system: firstMatch(systems, agent) };
}

function firstMatch(patterns: [RegExp, string][], agent: string): string | null {
  return patterns.find(([pattern]) => pattern.test(agent))?.[1] ?? null;
}
