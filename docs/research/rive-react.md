# Rive in the React web app: playback, mirroring and loading ahead for offline

Research for [#5](https://github.com/saethor/Thjalfurinn/issues/5). Checked on 2026-12-02 against `@rive-app/react-*@4.41.0`, which pins `@rive-app/canvas*`/`webgl2@2.54.0`. The latest web runtime on npm that day is 2.56.0. Everything below comes from Rive's docs (`rive.app/docs/*.md`), the published npm tarballs (`rive.d.ts`, `rive.js`, `dist/types/index.d.ts`), the `rive-app/rive-react` source on GitHub, Cloudflare's R2 docs and the Workbox / vite-plugin-pwa docs. Where something is my inference and no source states it, it is marked **(inference)**.

## Answer in short

- **Package:** use `@rive-app/react-canvas-lite`. It has the same API as the other React packages and the smallest runtime: `rive.wasm` is 905 KB raw and about 295 KB with brotli, against 2.35 MB / 776 KB for `react-canvas` and 2.54 MB / 834 KB for `react-webgl2`. Its condition is that the animator uses no Rive Text, Layouts, audio, scripting or Vector Feathering. A flat ink line figure should not need any of them. If the animator later needs one, change the import to `@rive-app/react-canvas`; nothing else changes. Choose `react-webgl2` only if the figure needs features that only the Rive Renderer has.
- **Playback:** use `useRive({ riveFile, stateMachine, autoplay: true })`, then `rive.play()`, `pause()` and `stop()`. Pause and skip in a Session Run map straight onto these. Linear-animation playback is deprecated, so every Exercise file needs a state machine.
- **Mirroring:** the runtime has no flip option. Apply `transform: scaleX(-1)` to the canvas with CSS (inference, but safe here because the figure is not interactive and has no text). Turn Rive listeners off.
- **Swapping between Exercises:** before the run starts, load each Exercise's `.riv` once as a `RiveFile`, then hand the next one to the Rive instance. Note that `useRive` ignores a changed `src`.
- **Offline:** host `rive.wasm` ourselves, because by default it comes from unpkg with a jsDelivr fallback. Precache it, and fetch every `.riv` for the Session (into Cache Storage and as `RiveFile`s) before the run starts.
- **R2:** works. Set a CORS policy for `GET` from the app's origin and serve through a custom domain.
- **Reduced motion:** Rive does nothing automatically. Pass `prefersReducedMotion` into the file through data binding. The animation is the instruction, so do not hide it: do not autoplay, and offer a play button.
- **Placeholder:** an Exercise with no animation, or one that fails to load, shows the static ink figure from DESIGN.md. It is plain SVG and needs no Rive.

## 1. Which runtime, and how big

There are three React packages. Each wraps one web runtime, with identical hooks. Rive's renderer guide ([choose-a-renderer](https://rive.app/docs/runtimes/choose-a-renderer/overview.md), "Web (React)" tab) describes them as follows.

| Package | Renderer | Rive's "use when" |
| - | - | - |
| `@rive-app/react-webgl2` | Rive Renderer | "best support for Rive Renderer features … and rendering fidelity" |
| `@rive-app/react-canvas` | Canvas2D | "several Rive instances on screen, want a slightly smaller package, or do not need Rive Renderer-only features" |
| `@rive-app/react-canvas-lite` | Canvas2D | "the smallest Canvas2D package and do not need the full Canvas2D runtime feature set" |

- `webgl2` "support[s] every Rive Editor feature". On `canvas`, "Some rendering features, such as Layer Masks and Bitmap Cache, are not supported" ([feature-support](https://rive.app/docs/feature-support.md)).
- `canvas-lite` "drops the text, layout, audio, and scripting engines, as well as Vector Feathering, to save space", and content that uses those features does not appear ([canvas-vs-webgl](https://rive.app/docs/runtimes/web/canvas-vs-webgl)). Data binding is not on that list, so the reduced-motion approach in section 6 works on lite.
- `react-webgl` (WebGL1) is deprecated as of 4.30.0 ([feature-support](https://rive.app/docs/feature-support.md)).
- A browser allows only a limited number of WebGL contexts per page. `react-webgl2` shares one offscreen context by default (`useOffscreenRenderer`, per `index.d.ts`), while Canvas2D has "no practical limit on graphics per page" ([canvas-vs-webgl](https://rive.app/docs/runtimes/web/canvas-vs-webgl)). This matters if the builder or the Scoring album ever animates many sticker faces at once.

**Sizes**, measured from the npm tarballs at the versions `react-*@4.41.0` pins (2.54.0). Brotli is quality 11 and gzip is level 9.

| Runtime | `rive.wasm` raw | wasm gzip | wasm brotli | `rive.js` gzip (unminified) |
| - | - | - | - | - |
| `canvas-lite` | 905 KB | 372 KB | 295 KB | 128 KB |
| `canvas` | 2,349 KB | 978 KB | 776 KB | 159 KB |
| `webgl2` | 2,536 KB | 1,052 KB | 834 KB | 155 KB |

- The React wrapper (`dist/index.js`) adds about 6 KB gzipped.
- Each package also ships a `rive_fallback.wasm` of about the same size, built "for older architectures". It is only fetched if the main wasm fails to load (`rive.js`, `RuntimeLoader`).
- Bundle sizes: `npm view @rive-app/<pkg> dist.unpackedSize`, which is 3.4 MB for `canvas-lite`, 6.7 MB for `canvas` and 7.2 MB for `webgl2`, mostly the two wasm files.

**Recommendation:**
- Use `react-canvas-lite`, and record the authoring constraint (no Text, Layouts, Feathering, audio or scripting) where the animator will see it.
- The ink-line style in DESIGN.md (round caps and joins, no fill, a white ball outlined in ink) fits well within Canvas2D (inference).
- With pnpm, also add the matching `@rive-app/canvas-lite` as a direct dependency (see section 4).

## 2. Playing a state machine or animation

From [React state machines](https://rive.app/docs/runtimes/react/state-machines.md) and `index.d.ts`:

- `useRive({ src | buffer | riveFile, artboard?, stateMachine?, autoplay })` returns `{ rive, RiveComponent, setCanvasRef, setContainerRef }`. If you don't pass `stateMachine`, the artboard's default state machine plays.
- `rive.play()`, `rive.pause()` and `rive.stop()` control playback. "When playing from pause, the state machine resumes from where it left off, whereas when playing from stop, it restarts from the entry state."
- Passing `animations` (linear timelines) and the `stateMachines` array are both `@deprecated` in 4.41 ("Support for starting playback with named animations will be removed in a future major version"). The animator should therefore give every Exercise a state machine, even one with a single looping state.
- State machine *inputs* (`useStateMachineInput`) are also deprecated in favour of **data binding** (`useViewModel`, `useViewModelInstance`, `useViewModelInstanceBoolean`/`Number`/`Trigger`, …). Use data binding for any runtime control, such as the reduced-motion flag.
- **Settling:** a state machine stops advancing once nothing changes, and a looping Exercise animation never settles. `enableSettling` (off by default, "will be enabled by default in the next major version") stops the render loop altogether while settled (`rive.d.ts`).
- The rendering loop pauses when the tab is hidden, and it does not apply the time that passed on return (`_onPageVisibilityChange` in `rive.d.ts`).
- `useRive` stops rendering when the canvas is off screen, through an IntersectionObserver (`shouldUseIntersectionObserver`, on by default; `useRive.tsx`).
- Mapping to the Session Run: the pause button calls `rive.pause()` and resume calls `rive.play()`. Skip and the next Exercise load a new file (section 3).

## 3. Mirroring, and swapping between Exercises without jank

### Mirroring

- **The runtime has no flip option.** `Layout` only takes `fit`, `alignment`, `layoutScaleFactor` and min/max bounds. `Fit` has `cover`, `contain`, `fill`, `fitWidth`, `fitHeight`, `none`, `scaleDown` and `layout`. None of the `RiveParameters` mirror anything (`rive.d.ts`), and the docs index has no mirroring page ([llms.txt](https://rive.app/docs/llms.txt)).
- **Recommended (inference):** mirror the `<canvas>` with CSS, `transform: scaleX(-1)`, combined with the sticker's tilt, for example `rotate(-2deg) scaleX(-1)`. This costs nothing and keeps one file per Exercise.
- **What to watch with CSS mirroring:**
  - Any Rive Text would read backwards, which is one more reason the figure has no text.
  - Rive's pointer listeners would hit-test unmirrored coordinates. Pass `shouldDisableRiveListeners: true`, since the figure is not interactive.
  - Use `Alignment.Center`, so the mirrored figure sits where the original did.
- **Alternative (inference, not verified):** a Boolean `mirrored` view-model property drives a root group's X scale to -1 inside the file. Only choose this if mirroring has to happen inside Rive, for example to keep a ball's shading unflipped.

### Swapping between Exercises

- `useRive` builds its `Rive` instance once per canvas. Its creation effect depends only on `[canvasElem, isParamsLoaded, rive]` (`src/hooks/useRive.tsx` in rive-react), **so a changed `src` or `riveFile` prop is silently ignored.**
- There are two correct ways to change the file:
  - Remount the wrapper component with `key={exerciseId}`. This gives a new canvas and a new instance.
  - Call `rive.load({ riveFile, stateMachine, autoplay: true })` on the existing instance. It "Loads a new Rive file, keeping listeners in place" (`Rive.prototype.load` in `rive.js`: `stop()` then `init(params)`), and `RiveLoadParameters` accepts `riveFile`.
- Rive's React guidance is to keep `useRive` and `<RiveComponent/>` together in one wrapper component, because "If React repeatedly unmounts or recreates that canvas, the animation may restart, disappear, or fail to display" ([best-practices](https://rive.app/docs/runtimes/react/best-practices.md)).
- **Where jank comes from (inference from the above):**
  - fetching the `.riv` over the network
  - parsing it (`RiveFile.init`)
  - a blank canvas between unmount and first frame
- **The plan for a jank-free swap:**
  1. At run start, before the countdown, create one `RiveFile` per Exercise in the Session: `new RiveFile({ buffer })`, then `await init()`. Rive's [caching page](https://rive.app/docs/runtimes/react/caching-a-rive-file.md) shows `useRiveFile` for reusing a loaded file. For a list known up front, a small imperative cache outside React is simpler.
  2. Wait for `RuntimeLoader.awaitInstance()` and every `init()` before showing "start".
  3. On the next Exercise, call `rive.load({ riveFile: next, … })` on the same canvas, or render the next wrapper underneath and cross-fade, which needs two instances.
  4. When the run ends, call `cleanup()` on each `RiveFile`, because they hold WASM memory.
- `deferDecoding: true` on a `RiveFile` decodes animations "the first time they're played" (`rive.d.ts`). It is not needed for small files. Leave it off, so all the work happens before the run.

## 4. Loading ahead so a Session Run survives losing wifi

### The WASM runtime

- **By default the runtime is fetched from a third-party CDN.**
  - `RuntimeLoader.wasmURL` is `https://unpkg.com/@rive-app/<pkg>@<version>/rive.wasm`, and the fallback is `https://cdn.jsdelivr.net/npm/<pkg>@<version>/rive_fallback.wasm` (`rive.js`).
  - The [React preloading page](https://rive.app/docs/runtimes/react/preloading-wasm.md) confirms the unpkg default.
  - Offline, or with that CDN blocked, Rive fails with "Could not load Rive WASM file …".
  - It is also a request to a non-EU third party on every cold load, which conflicts with ADR 0005's spirit (inference).
- **Self-host it with the bundler.** This is the documented Vite form:

  ```ts
  import riveWasmUrl from '@rive-app/canvas-lite/rive.wasm?url';
  import { RuntimeLoader } from '@rive-app/react-canvas-lite';
  RuntimeLoader.setWasmUrl(riveWasmUrl);
  RuntimeLoader.setWasmFallbackUrl(null); // or a second ?url import of rive_fallback.wasm
  RuntimeLoader.awaitInstance().catch(() => {}); // start compiling early
  ```

  - Rive: "The import emits rive.wasm as a separate hashed file". Because `@rive-app/canvas` is only a transitive dependency, the import "fails under pnpm unless you add `@rive-app/canvas` to your own package.json at the matching version" ([preloading-wasm](https://rive.app/docs/runtimes/react/preloading-wasm.md)). This repo uses pnpm, so pin `@rive-app/canvas-lite@2.54.0` to match `react-canvas-lite@4.41.0`'s dependency.
  - `setWasmFallbackUrl(null)` "disable[s] the fallback entirely" (`rive.js`). Otherwise an offline failure goes on to try jsDelivr.
  - Serve the wasm as `application/wasm`, with a long immutable cache on the versioned file ([web preloading-wasm](https://rive.app/docs/runtimes/web/preloading-wasm)).
- **Precache it in the PWA.**
  - vite-plugin-pwa's default `globPatterns` is `**/*.{js,css,html}` ([vite-pwa static assets](https://vite-pwa-org.netlify.app/guide/static-assets.html)), so `wasm` has to be added.
  - Workbox skips precaching any file larger than `maximumFileSizeToCacheInBytes`, which defaults to **2,097,152 bytes** (`workbox-build@7.4.1`, `GenerateSWOptions.json`).
  - `canvas-lite`'s 905 KB wasm fits under that limit. `canvas` (2.35 MB) and `webgl2` (2.54 MB) do not, so they would be silently left out unless the limit is raised. This is one more reason for lite.
- **CSP:** the wasm needs `script-src 'wasm-unsafe-eval'` if the CSP blocks `unsafe-eval` ([web FAQ](https://rive.app/docs/runtimes/web/faq.md)).

### The `.riv` files

- Rive fetches `src` with `fetch(new Request(src))` (`loadRiveFile` in `rive.js`). For a cross-origin URL that is a CORS-mode request (section 5). Alternatively, fetch the bytes yourself and pass `buffer` or a `RiveFile`.
- Before a run, for each Exercise in the Session:
  1. fetch the `.riv`
  2. put the response in a Cache Storage cache (a Workbox `CacheFirst` route on the animations origin, or `caches.open(...).put` directly), so a reload mid-run still works
  3. build the in-memory `RiveFile` from the bytes (section 3)
- Because responses are CORS (not opaque), the service worker can read and validate them (inference, from standard Fetch/Cache semantics).
- Version the `.riv` URLs, for example with a content hash in the key, so `CacheFirst` and long `Cache-Control` are safe (inference).
- **Hosted assets:** `enableRiveAssetCDN` defaults to `true`. It lets the runtime "automatically load assets hosted in Rive's CDN" (`rive.d.ts`). Export every asset embedded in the file, or set `enableRiveAssetCDN: false`, so a `.riv` never reaches out to Rive's CDN mid-run.

What else must be on the device for an offline run is #16's question. From this ticket it needs: the precached wasm, the cached `.riv` files and the initialised `RiveFile`s.

## 5. Serving `.riv` from R2 with CORS

- Rive's FAQ: if `.riv` files live on another host, "make sure to set CORS headers on the host platform" ([web FAQ](https://rive.app/docs/runtimes/web/faq.md)).
- R2 supports this on a public bucket or a custom domain ([R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/)).
  - "Custom domains connected to an R2 bucket with a CORS policy automatically return CORS response headers for cross-origin requests."
  - A minimal policy, set in the dashboard or with `npx wrangler r2 bucket cors set <BUCKET> --file cors.json`:

    ```json
    [{ "AllowedOrigins": ["https://thjalfurinn.saethor.is", "http://localhost:5173"], "AllowedMethods": ["GET", "HEAD"], "MaxAgeSeconds": 86400 }]
    ```

  - Origins are `scheme://host[:port]` with no path. Ports cannot be wildcards, so list each localhost port.
- **Gotchas:**
  - CORS headers come back only when the request carries a matching `Origin`. `curl` without `-H Origin:` shows none.
  - "If you set a CORS policy on a bucket that is already serving traffic using a custom domain, any existing cached assets will not reflect the CORS response headers until they are refreshed in cache". Set the policy before going live, or purge the cache.
  - Propagation can take up to 30 seconds.
- Serve through a custom domain such as `anim.thjalfurinn.saethor.is`, not the `r2.dev` URL. R2's [public bucket docs](https://developers.cloudflare.com/r2/buckets/public-buckets/) say `r2.dev` is "for non-production use cases" and has no caching.
- ADR 0005 already says "Animations are served directly" from R2 with EU jurisdiction, and this fits.

## 6. Reduced motion and an Exercise with no animation

### Reduced motion

- Rive does not apply it for you. "Rive does not automatically apply reduced motion. File authors need to decide which motion is essential". The runtime has no built-in value yet: "pass the user's motion preference into the file yourself" through a data-binding property such as `prefersReducedMotion` ([reduced motion](https://rive.app/docs/editor/accessibility/reduced-motion.md)).
- Rive suggests these strategies:
  - a separate reduced-motion state machine path
  - binding animation speed to the flag through converters (speed 0)
  - replacing motion with opacity or colour
  - reducing the distance things travel
- For Þjálfurinn the motion *is* the teaching, so it is essential and should not be removed (inference). Proposed behaviour under `prefers-reduced-motion: reduce`:
  - don't autoplay
  - show a representative still frame (state machine paused at its first frame, or `autoplay: false`)
  - give the sticker a big play/replay button, and stop after one loop
- This also satisfies WCAG 2.2.2 Pause, Stop, Hide for motion that starts automatically and lasts more than 5 s. The Session Run pause button already covers it in normal mode (inference).
- Read the preference with `matchMedia('(prefers-reduced-motion: reduce)')`. Drive the runtime with `rive.pause()` and `rive.play()`. Only if the animator builds a reduced path, also set the bound Boolean through `useViewModelInstanceBoolean`.

### No animation, or the animation fails

- Show the DESIGN.md placeholder: the static ink-line figure on the Skill-hue face. Make it an SVG component and leave Rive out of it, so it needs no wasm.
- Use the same component for the `'failed'` status of `useRiveFile` or `RiveFile` `onLoadError`, and for `RuntimeLoader` errors. An Exercise is then never blank, and a run never blocks on an animation.
- Whether an Exercise *has* an animation is a library-content question (a nullable animation key on the Exercise) and belongs in the library context's design, not here.

## Surprises that affect other decisions

1. **WASM comes from unpkg/jsDelivr by default.** Offline (#16) and the EU-only hosting stance (ADR 0005) both need `setWasmUrl` and a self-hosted, precached wasm, plus `setWasmFallbackUrl(null)` or a self-hosted fallback.
2. **Workbox's 2 MiB precache limit** silently excludes the full `canvas` and `webgl2` wasm. `canvas-lite` fits. Picking lite constrains the animator: no Rive Text, Layouts, Feathering, audio or scripting.
3. **pnpm** needs the inner `@rive-app/canvas-lite` added as a direct dependency at the exact pinned version to import its wasm, and that pin must move together with `react-canvas-lite`.
4. **`useRive` ignores `src` changes.** Swapping Exercises needs `rive.load()` or a keyed remount.
5. **Linear animations and state machine inputs are deprecated.** Exercise files should be built around one state machine, with data binding for any runtime control.
6. **No runtime mirroring.** Mirror with CSS on a non-interactive, text-free canvas.

## Sources

- Rive docs: [choose a renderer](https://rive.app/docs/runtimes/choose-a-renderer/overview.md), [canvas vs WebGL2](https://rive.app/docs/runtimes/web/canvas-vs-webgl), [feature support](https://rive.app/docs/feature-support.md), [React state machines](https://rive.app/docs/runtimes/react/state-machines.md), [React best practices](https://rive.app/docs/runtimes/react/best-practices.md), [React caching a Rive file](https://rive.app/docs/runtimes/react/caching-a-rive-file.md), [React preloading WASM](https://rive.app/docs/runtimes/react/preloading-wasm.md), [web preloading WASM](https://rive.app/docs/runtimes/web/preloading-wasm), [web FAQ](https://rive.app/docs/runtimes/web/faq.md), [reduced motion](https://rive.app/docs/editor/accessibility/reduced-motion.md), [docs index](https://rive.app/docs/llms.txt)
- npm tarballs: `@rive-app/react-canvas@4.41.0` (`dist/types/index.d.ts`), `@rive-app/canvas@2.54.0`, `canvas-lite@2.54.0`, `webgl2@2.54.0` (`rive.d.ts`, `rive.js`, wasm files)
- GitHub: [rive-app/rive-react `src/hooks/useRive.tsx`, `useRiveFile.ts`, `package.json`](https://github.com/rive-app/rive-react/tree/main/src/hooks)
- Cloudflare: [R2 Configure CORS](https://developers.cloudflare.com/r2/buckets/cors/)
- PWA: [vite-plugin-pwa static assets](https://vite-pwa-org.netlify.app/guide/static-assets.html), `workbox-build@7.4.1` `build/schema/GenerateSWOptions.json`
- W3C: [Understanding SC 2.2.2 Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)
