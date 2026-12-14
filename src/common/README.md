# common

Shared code with no UI of its own, except `motion.tsx` and `toast.tsx`, which are the gateways to two libraries.

## What is here

| File or folder | Holds |
|---|---|
| `storage.ts` | The only door to browser storage, including the Cache Storage reads behind the settings storage panel (`measureCaches`, `deleteCaches`, `estimateOriginUsage`, `measureSavedData`) |
| `constants/store-keys.ts` | `StorageKV`, the typed list of app wide storage keys |
| `utils/call-event.ts` | `callEvent` and `listenEvent`, typed messages between components |
| `motion.tsx` | `Motion`, `Presence`, `MotionPreferences`: the only door to framer-motion |
| `toast.tsx` | `showToast`: the only door to react-hot-toast |
| `utils/trusted-time.ts` | `nowMs()` and `nowDate()`: the system clock plus the gap to the server clock. Anything that shows a date, a time or a time left (widgets, the Pro days left in settings, a friend's card, news ages, the mood share month) reads these instead of `Date.now()`, `new Date()` or a bare `moment()`, so a wrong system clock does not show. `trusted-time-usage.test.ts` lists the few files that may read the system clock directly. `onClockCorrected` tells a component to redraw. The gap is set by `useSyncClock` (`services/date/sync-clock.hook.ts`): one `GET /date/now`, kept in storage as `clockSync` for 3 days, applied only when it is 10 seconds or more |
| `utils/resolve-link.ts`, `utils/open-link.ts` | `resolveLink(link)` turns a notification link into an external address or an internal event; `openLink(link)` runs it. The only code that reads a link, see Notification links below |
| `utils/cn.ts` | `cn()`, class merging (clsx and tailwind-merge) |
| `utils/lazy-view.ts` | `lazyView(load)` is a component whose code loads on first use, with `preload()` to load it ahead; `preloadWhenIdle(views)` does that for several. React keeps a placeholder on screen for 300 ms once it has shown one, so code the user is about to see is loaded before it is drawn. Use this instead of `lazy` for anything on the home screen |
| `utils/is-fresh.ts`, `utils/when-idle.ts` | `isFresh(savedAt, now, maxAgeMs)` says whether a saved time is still inside its window (a time in the future, after the clock moved back, counts as old; tested). `whenIdle()` resolves when the browser is idle, or after 2 seconds at most. The navbar uses both to send less on a new tab |
| `utils/` | Small helpers: colour, dates, error translation, timeouts |
	| `i18n/` | Persian message catalog and `t()`; the only place UI copy lives |
	| `types/` | Shapes shared by many features (`*.interface.ts`). `sw-events.interface.ts` is the contract with the background worker: its messages and the cache names (`CACHE_PREFIX`, `CACHE_BASE`) that the worker builds and the settings storage panel groups |

## Storage

- Everything goes through `getFromStorage`, `setToStorage` and the helpers in `storage.ts`. Nothing else touches `localStorage`, `browser.storage` or `chrome.storage`.
- Every key is typed on `StorageKV`. App wide keys are declared in `constants/store-keys.ts`. A key one feature owns is declared in that feature's `types.ts` by augmenting the interface:

```ts
declare module '@/common/constants/store-keys' {
	interface StorageKV {
		pets: PetSettings
	}
}
```

- A file that augments must stay a module (keep one `export`). Without it the `declare module` replaces the module instead of extending it.
- The one `localStorage` value is the Firefox favicon consent, read synchronously while rendering. Use `getFaviconConsent` and `setFaviconConsent`. Logout clears it with `clearLocalStorage`.
- Retired keys go into `DEPRECATED_STORAGE_KEYS` and `purgeDeprecatedStorageKeys` removes them.
- **Never trust what you read back.** An older version may have written something this one has never seen. Put a `normalize-*` helper in the feature's `utils/`, test it, and route every read through it. The bug is always a bare equality check that falls into the wrong branch instead of the default.

## Names that are data

Storage keys, analytics event names and widget ids live in places you do not control: a user's browser, a dashboard's history, a saved layout. Renaming one orphans everything recorded under the old name, and the build stays green. Rename the constant freely and leave the string alone. `data-names.test.ts` fails when one of them disappears.

## Events

`callEvent` and `listenEvent` are typed on the `EventName` interface. App wide events are declared in `utils/call-event.ts`, a feature's own events in its `types.ts`, the same way as storage keys.

## Notification links

A notification, island or dialog opens something through one string, `action.link`. No link means a text card that does nothing. `common/utils/resolve-link.ts` is the one place that reads it (pure, tested in `common/__tests__/resolve-link.test.ts`) and `common/utils/open-link.ts` runs the result. An unknown path or tab opens nothing.

| `link` | Opens |
|---|---|
| `https://...` or `http://...` | a new browser tab |
| `/home`, `/explorer`, `/mini-apps` | that page |
| `/mini-apps/<appId>` | one mini-app, on the mini-apps page |
| `/widgets` | the widget catalog |
| `/widgets/<key>` | the catalog on one widget (`widget:<slug>` or a native key such as `clock`) |
| `/profile`, `/profile/<tab>` | the profile, tab `friends`, `platforms`, `vip` or `pro` |
| `/friends`, `/friends?tab=requests` | the friends bottom sheet, with the friend requests open when `tab=requests` (a signed out visitor gets the sign-in prompt). `tab` is the only query any link takes; other values or other keys open nothing |
| `/market`, `/market/<view>` | the store, on `coins`, `wallpapers`, `themes`, `fonts`, `pets` or `titles` |
| `/settings`, `/settings/<tab>` | the settings, tab as listed in `SETTINGS_TABS` in `common/utils/call-event.ts` |

## Analytics

Events go through `Analytics` from `@/analytics`. The user can turn it off in settings, and the function checks that before it sends. Event names are data, like storage keys. The first argument must be a string literal, and parameters must not carry personal or free-text data.

Every feature sends events. A new feature, or a new action in an existing one, ships with at least one event for each thing the user does in it: opening it, the main action, and its failure when it can fail. Name them `<feature>_<what_happened>` in snake case (`storage_cleared`, `storage_clear_failed`). A parameter is a short id or a rounded number, never text the user typed. Add every new name to `ANALYTICS_EVENTS` in `src/__tests__/data-names.test.ts` in the same change, so it can never be renamed or dropped without the test failing.

## i18n

UI copy lives in `src/common/i18n/fa/<area>.ts` and is read with `t()` from `@/common/i18n`. Keys are flat (`area.scope.name`), typed as `MessageKey`, and never built from a template or concatenation. Name a key after its purpose (`market.coin.amountLabel`, `setting.auth.continue`), never after a file path and never with a numeric suffix. Parameters use `{name}` and are typed from the message text. A constant that needs a label stores a `MessageKey` (`labelKey`, `titleKey`, …) and the render site calls `t(...)`. Primitives take finished text from props; they do not import the catalog. Catalog wording follows `.agents/TYPOGRAPHY.md`: write `فعلا` / `مثلا` / `دقیقا` without tanween (`ً`), and do not end a UI sentence with a lone `.` (ellipsis `...` / `…` is fine; domains like `widgetify.ir` stay). Numbers and digits are not converted by i18n: a digit stays as written, and existing `toLocaleString('fa-IR')` / Jalali formatting is left alone. The short allowlist in `src/__tests__/i18n.test.ts` is only for locale data and saved/compared values, not for UI copy. A second locale later is a new `<locale>/` folder with the same keys plus a way to pick it; that is not built now.

## Animation

- Use `Motion` and `Presence` from `@/common/motion`, never `framer-motion`. The wrappers are what make optimisation mode work.
- Optimisation mode has two independent paths. framer is handled by those wrappers. CSS transitions are handled by the `html.optimal-mode` class and one rule in `src/styles/base.css`. A new animation needs whichever path it belongs to. Keyframe animations keep running on purpose so spinners and the notification ping still work.

## Toasts

Toasts are always dark, in every theme. They are a transient layer over the page and not part of it, so their colours are written literally inside arbitrary value classes. Leave them. `toast.tsx` is the only file allowed numeric colours in classes, apart from the drop shadow of the pet hearts in `pet-hud.tsx`.

## Mistakes that happened

- The profile was invalidated as `['getUser']` after a purchase while every query cached it as `['userProfile']`, so the coin balance never refreshed. Keys come from one place now (see `src/services/README.md`).
- A bulk replace of `@/common/wallpaper.interface` also rewrote `@/common/activeWallpaper.interface`. Use word boundaries and assert the match count.
- Four weather settings were read and honoured while no screen could change them, and a pomodoro long break was stored and never applied. A setting needs both a writer and a reader. When you find half of one, say so and ask; wiring it and deleting it are both product decisions.

## Known and not fixed

`convertShamsiToHijri` in `utils/date-events.ts` counts days with an Iranian month table (30 days for Muharram 1445) but builds the date with moment-hijri, which uses the Umm al-Qura calendar (29 days there). A month that is longer in the table rolls over in the library, so the Hijri date repeats: 1402/05/26 and 1402/05/27 both come out as 1 Safar 1445. Which calendar is right is a product decision; `date-events.test.ts` only asserts what holds under both.

Importing moment-hijri also sets the global moment locale to `ar-sa`. Bun runs every test file in one process, so a test that imports `date-events.ts` must set the locale back to `en`, or the date tests of other files start failing.

## Tests

`src/common/__tests__/` covers the Firefox value sanitiser (`storage.test.ts`), error translation, colour helpers, the date conversions and `getCurrentDate` (`get-current-date.test.ts`, which reads the chosen time zone, never the system one). Not tested, because they need the DOM or a browser: `timeout.ts`, `call-event.ts`. `architecture.test.ts` holds the gateway rules ("touches browser storage only through common/storage", "reach framer-motion only through common/motion", "reach react-hot-toast only through common/toast and the toaster"). `data-names.test.ts` holds the names that are data.
