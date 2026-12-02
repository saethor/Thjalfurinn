# Keeping a Session Run alive on a tablet

Research for [issue #6](https://github.com/saethor/Thjalfurinn/issues/6), checked against primary sources on 2026-12-02.

**Question:** a **Session Run** lasts 10–20 minutes on a tablet in landscape, and the only taps are pause and skip. How do we keep the screen on, keep the countdown accurate, keep working when the wifi drops, and get the finished run to the server later? The targets are iPadOS Safari and Android Chrome.

## Answer in brief

- **Screen Wake Lock works in both target browsers, in a normal tab.** It needs Safari/iPadOS 16.4+ (tab) or 18.4+ (Home Screen web app), and Chrome 84+. Request it when the run starts and request it again on every `visibilitychange` back to `visible`, because the browser drops it whenever the page is hidden. Low battery and power-saving modes can refuse it. There is no reliable in-page fallback, so the app should show when it has no lock.
- **Work out the countdown from timestamps, not from counting ticks.** Draw it with `requestAnimationFrame`. When the page is hidden, timers are throttled or the page is frozen, and on device sleep nothing runs at all. So **pause the run automatically on `hidden`**, and don't try to catch up afterwards.
- **A service worker works in a plain Safari tab (iOS 11.3+) without installing the app.** `vite-plugin-pwa` with `manifest: false` gives us a Workbox precache of the app shell and nothing to do with installing. Add `.riv` and font files to `globPatterns`, set `navigateFallback` for the SPA, and use `registerType: 'prompt'` so an update never reloads the page during a run.
- **Make our own outbox in IndexedDB and empty it from the page.** Safari and Firefox have no Background Sync. Send the outbox on app start, on `online`, on `visibilitychange` → `visible`, and right after each run, with backoff. The server accepts the device-made ID idempotently, as `CODING_STANDARDS.md` already requires. Chrome's Background Sync is an optional extra, not the mechanism.
- **Eviction on iPadOS is a real risk in a Safari tab, though small for us.** Safari deletes all script-writable storage (IndexedDB, service worker, Cache) after 7 days of Safari use with no interaction on the site, and evicts least-recently-used origins under storage pressure. `navigator.storage.persist()` is granted on heuristics such as "opened as a Home Screen web app". Home Screen web apps keep their own count of days of use. Installing is **not required** for offline to work, but it does make storage more durable (see the surprises at the end).

## 1. Screen Wake Lock

### Support

| Browser | Screen Wake Lock | Source |
|---|---|---|
| Safari / Safari on iOS and iPadOS, in a tab | 16.4+ | [caniuse](https://caniuse.com/wake-lock) |
| Home Screen web app on iOS/iPadOS | Broken until 18.4: "Fixed Wake Lock API for Home Screen Web Apps. (108573133)" | [Safari 18.4 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes) |
| Chrome (desktop and Android) | 84+ | [caniuse](https://caniuse.com/wake-lock) |
| Firefox | 126+ | [caniuse](https://caniuse.com/wake-lock) |

MDN lists the API as Baseline 2025 ("Since March 2025, this feature works across the latest devices and browser versions") ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)).

### Behaviour that matters for a Session Run

- **Secure context only** (HTTPS). Our production site is HTTPS. On a tablet, local development over the LAN needs HTTPS too ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)).
- **Released when the page is hidden.** "previously acquired locks are automatically released when document becomes inactive. Therefore make sure to re-acquire screen wake lock if necessary when document becomes active (listen for `visibilitychange` event)" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)). A hidden document can't request a lock; the request is rejected with `InvalidStateError` ([W3C spec, §8.1, §11.3](https://www.w3.org/TR/screen-wake-lock/)). Chrome's guide says the same ([developer.chrome.com](https://developer.chrome.com/docs/capabilities/web-apis/wake-lock)).
- **Can be refused or dropped at any time.** The spec lets the user agent release it when "Battery is considered low and discharging" or when "The user turns on some kind of device power conservation mode", and lets it deny requests "by any implementation-specific reason" ([W3C spec, §4, §11.1, §12](https://www.w3.org/TR/screen-wake-lock/)). MDN: "A request may be rejected for a number of reasons, including system settings (such as power save mode or low battery level)". On iPad that means **Low Power Mode**. The sources don't confirm how iPadOS behaves in Low Power Mode, so test it on a device.
- **A released sentinel is dead.** "After being released a `WakeLockSentinel` can no longer be used… the application will need to request a new one" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)). Listen for its `release` event.
- **No permission prompt, no user-activation requirement in the spec.** "no implementation requires an explicit permission grant" ([W3C spec](https://www.w3.org/TR/screen-wake-lock/)). Requesting it from the Start tap is still the safe place to do it.
- **Permissions Policy** `screen-wake-lock` defaults to `self`, so it works in our own top-level document ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API)).
- WebKit fixed a bug where the wake lock permission was denied after `visibilitychange` ("Fixed Wake Lock permission denied after `visibilitychange`. (108279602)", [WebKit Features in Safari 17.0](https://webkit.org/blog/14445/webkit-features-in-safari-17-0/)). This is one more reason to stay on current iPadOS.

### Recommendation

1. Request `navigator.wakeLock.request('screen')` when the **Session Run** starts (the Start tap).
2. On `visibilitychange` → `visible` while a run is open (running or paused), request it again.
3. Keep the lock while paused. The child may be fetching the ball, and a sleeping screen would hide the paused state.
4. Release it on the scoring screen or when the run ends.
5. Wrap every request in `try/catch`. If no lock is held, show a small, non-blocking "screen may turn off" indicator on the Session Run screen.

**Fallbacks:** none that are reliable inside the page. The old "NoSleep" trick of looping a hidden video isn't documented in any primary source and isn't needed on browsers that have the API. Outside the page, a **Parent** can set iPad Auto-Lock to "Never" or plug the tablet in. That can go in a help note, not into code.

## 2. Keeping the countdown accurate

### What the platform does to timers

- **Hidden pages are throttled.** Chrome checks timers in hidden pages "once per **second**". After 5 minutes hidden and silent, chained timers run about once per minute ("intensive throttling") ([Chrome blog, timer throttling in Chrome 88](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)).
- **`requestAnimationFrame` stops in the background.** "`requestAnimationFrame()` calls are paused in most browsers when running in background tabs" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)).
- **Pages get frozen.** In the frozen state the browser suspends freezable tasks, so JavaScript timers and fetch callbacks don't run, until a `resume` event fires. Mobile browsers freeze background pages ([Chrome, Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api)).
- **Device sleep stops everything.** Even the monotonic clock is unreliable across sleep: "The specification (Level 2) requires that `performance.now()` should tick when the operating system sleeps… It appears that only browsers on Windows keep ticking during sleep" (WebKit bug [225610](https://webkit.org/b/225610), Chromium [1206450](https://crbug.com/1206450)). `Date.now()` keeps wall-clock time across sleep but moves when the clock is adjusted ([MDN `performance.now()`](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now)).

### Recommendation

- **Model a running Session Run as timestamps, not ticks.** Keep `startedAt` plus a list of pause and skip events, and compute "elapsed in this interval" as a pure function of now. `setInterval(…, 1000)` that decrements a counter drifts and loses time when throttled. A pure function also suits the `training` domain and the three test suites, because tests can drive it with a fake clock.
- **While visible**, take "now" from `performance.now()` (monotonic, not affected by clock changes) and draw with `requestAnimationFrame`. Cross interval boundaries (work → rest → next **Exercise**) when the computed elapsed time crosses them, not when a timer fires.
- **When hidden, pause automatically.** On `visibilitychange` → `hidden` (and `freeze`), record a pause at that instant. This covers the device sleeping, the app being switched away from and the screen locking. When the page comes back, the Session Run waits paused for the **Player** to tap play. There is then no catch-up logic, nothing depends on how each browser's clock behaves during sleep, and the "completed once at least half its time has passed" rule only counts time the **Player** could actually train. *(This is a product decision for the Session Run ticket. The research only shows it is the robust option.)*
- **Save the run in progress** to IndexedDB on `hidden` as well, as the Page Lifecycle guide advises ("persist unsaved application state" on hidden). Then a page that the browser discards in the background can offer to resume or finish the run after it reloads.
- The **Day** and the "instant it actually happened" that the server needs come from `Date.now()` and `Intl.DateTimeFormat().resolvedOptions().timeZone` when the run ends, as `CODING_STANDARDS.md` ("A Session Run can arrive late and twice") already says.

## 3. Caching the app shell without an installable PWA

### A service worker doesn't need installation

Service workers work in Safari on iOS from 11.3 and in Chrome for Android, in an ordinary tab ([caniuse](https://caniuse.com/serviceworkers)). A web app manifest is only what makes the app *installable*. Offline caching doesn't need one.

Separately, from Safari 26 "every website added to the Home Screen opens as a web app" and "nothing is *required* beyond the basics of an HTML file and a URL" ([WebKit, WWDC25](https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/)). So a Parent can still add the app to the Home Screen of an iPad on iPadOS 26+ even if we ship no manifest.

### vite-plugin-pwa helps, with the manifest turned off

- It builds the service worker with Workbox (`workbox-build`) and generates the registration script ([vite-pwa guide](https://vite-pwa-org.netlify.app/guide/)).
- "You can also specify `manifest: false` to disable the `Web App Manifest` generation" ([minimal requirements](https://vite-pwa-org.netlify.app/guide/pwa-minimal-requirements.html)). That leaves us a precaching service worker with nothing to do with installing, which fits "PWA installability" being out of scope on the map.
- By default it precaches only `css`, `js` and `html`; other types go in `workbox.globPatterns` ([precache guide](https://vite-pwa-org.netlify.app/guide/service-worker-precache.html)).

Workbox `generateSW` defaults that matter ([workbox-build](https://developer.chrome.com/docs/workbox/modules/workbox-build)):

| Option | Default | What we need |
|---|---|---|
| `globPatterns` | `**/*.{js,wasm,css,html}` | Add fonts (`woff2`), icons, and `.riv` files if they are built in. Rive's runtime ships a `.wasm`, which is already covered. |
| `maximumFileSizeToCacheInBytes` | 2 097 152 (2 MB) | Raise it if the Rive WASM or a `.riv` file is bigger, or the build silently leaves it out of the precache. |
| `navigateFallback` | `null` | `index.html` so every SPA route opens offline, with `navigateFallbackDenylist` for `/api/`. |
| `skipWaiting` / `clientsClaim` | `false` | Keep them `false` and use `registerType: 'prompt'`. Apply an update only outside a Session Run, so a deploy never reloads a page in the middle of a run. |
| `cleanupOutdatedCaches` | `false` | Set `true`. |

**Animations stored in R2** (ADR 0005) are not in the build. Cache them with a Workbox `runtimeCaching` route (`CacheFirst`). Better still, **fetch the Session's `.riv` files and its data before the run starts**, so a run that has started needs no network at all. The service worker is what lets the app be *reopened* or *reloaded* offline. A wifi drop during a run is already covered if everything the run needs is in memory when it starts.

## 4. Queueing a finished Session Run and syncing it

### No Background Sync on Safari

Background Sync (`SyncManager`): Chrome 49+ and Chrome for Android yes; **Safari (all versions, including iOS) no; Firefox no** ([caniuse](https://caniuse.com/background-sync)). MDN: "not Baseline because it does not work in some of the most widely-used browsers" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)). On browsers without it, Workbox's `workbox-background-sync` only "will automatically attempt a replay whenever your service worker starts up", and that needs a page running ([Workbox](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync)). So on iPad, every sync happens while our page is open.

### Recommendation: an outbox the page empties

1. When a run ends, **before** the scoring screen, write the finished **Session Run** to an IndexedDB `outbox` store. It has a device-made ID (`crypto.randomUUID()`), the end instant and the IANA time zone. This one write is the record, and it is never changed again ("A Session Run is never written to").
2. Then try to send it straight away.
3. Send the outbox again on: app start, `window` `online`, `visibilitychange` → `visible`, and a backoff timer while the app is open. Treat `navigator.onLine` only as a hint: "this property is inherently unreliable… only provide hints when the user may seem offline" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)). A failed `fetch` is the real signal.
4. Delete an entry only after the server answers 2xx. The server treats a repeated ID as a no-op, which `CODING_STANDARDS.md` already requires, so sending twice is safe.
5. Optional: on Chrome, also call `registration.sync.register(...)` when `SyncManager` exists. Don't depend on it.

Auth: Player Mode lives in the Parent's server session (ADR 0004). If that session has expired by the time the device is back online, the outbox has to wait until a Parent signs in again. That is one more state the "waiting to sync" UI must show.

## 5. Storage eviction on iPadOS

- **7-day cap (Safari, cross-site tracking prevention on, the default):** WebKit deletes "all of a website's script-writable storage after seven days of Safari use without user interaction on the site". This covers "Indexed DB, LocalStorage, Media keys, SessionStorage, Service Worker registrations and cache". "Web applications added to the home screen are not part of Safari and thus have their own counter of days of use", and actual use of the app resets it ([WebKit blog](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/); also [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)).
  - *For us:* each Session Run involves taps, which reset the counter, and the outbox is emptied the next time the app is opened online. A run is only lost if it finishes offline and then Safari is used for 7 days without anyone opening our app. Possible on a family tablet, but unlikely. Losing the service worker and cache costs only a re-download.
- **Quota:** in Safari 17+, an origin may use up to about 60% of disk, and a Home Screen web app gets the same quota as the browser ([WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). Our data is tiny.
- **Eviction under storage pressure:** least-recently-used origins are evicted first, "Origins with an active page at eviction time, or in persistent mode, may be excluded" ([WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/)).
- **`navigator.storage.persist()`:** "WebKit currently grants a request based on heuristics like whether the website is opened as a Home Screen Web App" ([WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)). Chrome grants it silently on engagement, installation or bookmarking, and notification permission ([web.dev](https://web.dev/articles/persistent-storage)). Call it anyway, because it costs nothing. In a Safari tab, expect it to be refused.

## Surprises that affect other decisions

1. **Installing is not required for offline, but it does make storage more durable.** A Safari tab gets service workers, the Cache API, IndexedDB and wake lock. A Home Screen web app gets its own 7-day counter and a better chance of `persist()`, and since iPadOS 26 it needs no manifest. So "PWA installability out of scope" is safe for the walking skeleton. Note that `PRODUCT.md` ("Installable PWA") and `README.md` ("It is an installable PWA") still say otherwise.
2. **Wake lock in a Home Screen web app was broken until iPadOS 18.4.** If Parents add the app to the Home Screen, require iPadOS 18.4 or later.
3. **An offline scoring screen can't show Skill Points as things stand.** `CODING_STANDARDS.md` puts the game rules in `progress`'s domain and forbids repeating their numbers in the web app, and `apps/web` may import only contracts and UI. So a run that finishes offline can show which **Exercises** were completed, but not points, ratings or **Tier** change, until it syncs. That has to be decided by the ticket on "what the scoring screen shows while a run waits to sync", or the rules need a shared pure package the web app may import, which would need an ADR.
4. **Pausing on `hidden` is the simplest accurate rule.** It is a product decision for the Session Run ticket: a run doesn't advance while the screen is off or the app is in the background.
5. **Deploys must not reload a page during a run.** Use `registerType: 'prompt'` and apply updates between runs. This affects the deploy ticket.
