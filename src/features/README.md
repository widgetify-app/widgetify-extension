# features

One folder per product feature. Widgets are features too and live in `widgets/` (see `widgets/README.md`).

## What is here

`explorer`, `friends`, `gifts`, `market`, `mini-apps`, `mobile-promo`, `navbar`, `push`, `release-notes`, `setting`, `widgets`. `src/features/` holds only feature folders, nothing loose.

## Rules

- The shape of a feature folder and its names are in `src/README.md`. The architecture test names the rule a misplaced file breaks.
- **A feature reaches another only through its public files:** the entry (and what it re-exports), the settings panel and `*.context.tsx`. Example: `friends.tsx` exports `FriendsDirectView` for the navbar.
- **Settings panels** are `<feature>-setting.tsx` at the feature root and are public.
- **Contexts** are `<name>.context.tsx` at the feature root and are public.
- Server calls go through `src/services`. A feature never calls the API client.
- A feature's own storage keys and events are declared in its `types.ts` (see `src/common/README.md`).
- UI is built from `@/components/ui`. Text is Persian, right to left, and friendly (see `src/components/ui/README.md`). A feature's copy goes in its area file under `src/common/i18n/fa/`, not in the feature folder.
- Do not animate a container-query sized element, and draw loading, error and empty states distinctly (see `widgets/README.md`; the same defects appear outside widgets).

## Adding a feature

1. Make `<feature>/` with `<feature>.tsx` as the entry.
2. Add role folders only when you have a file of that role.
3. Count importers before you put anything in a shared layer.
4. Run `npm test`. The architecture test says what is wrong, in words.

## Mistakes that happened

- `google-calendar` imported fifteen files from `calendar/utils`. The shared code moved to the common parent.
- A shared file sat in a global folder with one user, which hid who owned it.
- A deep import into another feature broke when that feature reorganised.

## Tests

Feature logic is tested where it is pure, in `<feature>/__tests__/`. Rules about where files go are in `architecture.test.ts`.

## Navbar: blur mode

The blur-mode switch (a row in the profile menu, `navbar/hooks/use-blur-mode.ts`) asks for confirmation until the user accepts. The confirmation dialog lives in `ProfileNav`, so it stays open after the menu closes. Acceptance saves `blurModeConfirmed` in local extension storage, so later activations skip the dialog across tabs and restarts. Cancel, close and backdrop dismissal do not save acceptance. Disabling never asks. A failed read shows the confirmation; a failed save still enables blur mode but may ask again next time. `navbar/utils/blur-mode.ts` defines the toggle decision, covered by `navbar/__tests__/blur-mode.test.ts`.

## Navbar: what a new tab sends

Every new tab mounts the navbar with an empty query cache, so it keeps short copies in storage, waits for the browser to be idle (`whenIdle`) before it asks the server, and sends those requests with `QUICK_REQUEST` (10 seconds, no retry). Account sync (`navbar/hooks/use-sync-account.ts`) runs at most once in 3 minutes across all tabs (`accountSyncAt`, saved only after a sync that worked); the push preference keeps its 6 hours. Logout clears all storage; a 401 on the profile removes these keys too.
- Push registration (`push/push.tsx`): at most once in 3 days. `pushRegistration` holds the token and when it was sent; inside the window Firebase is not loaded. A token equal to the saved one only renews the date; a new one goes to `PUT /v2/push/subscriptions` and is saved only when that succeeds. Turning push on or off drops it.
- Notifications (`services/extension/get-notifications.hook.ts`): the raw feed for 5 minutes, signed in only (`notificationsFeed`, read through `feedFromCopy`, tested in `src/__tests__/notifications-no-storage.test.ts`). Marking something seen and a push tap drop the copy before the feed is read again (`refreshNotifications`), so a closed island never comes back from it. What was dismissed is still kept only on the server.
- Gifts (`services/gifts/gifts.hook.ts`): the raw inbox for 10 minutes (`giftsCopy`). The inbox carries `fetchedAt` and `gifts/hooks/use-gift-day-refresh.ts` counts the next refresh from it, so a copy saved before midnight is refreshed at once. A claim or the day refresh drops the copy (`refreshGifts`).

## Friends: the profile card

Any user shown in the friends sheet (a friend or a request in the list, a friend's status bubble, a person under the reactions) opens a profile card, and so does a row of the pomodoro leaderboard, through `ProfileCardTrigger`, which `friends.tsx` re-exports. It is a `PopoverMenu`, so it rises above the sheet and above a modal. The data is `GET /friends/users/{username}/card` (`useGetFriendCard`, keyed under `['friends']`, so every friend mutation refreshes an open card); the contract and the chosen design are in the workspace's `docs/friends/`. A stranger sees only what introduces the person; a friend, and you on your own card, also see the status, Pro badge, wallpaper banner, friendship length, city, Jalali birthday, member since and collection. Removing a friend is confirmed inside the card, because a modal would count as a click outside the popover. Labels are in `friends/utils/profile-card.ts` (tested).

The sheet also shows «شاید بشناسیشون» between the statuses and the list (`friends/components/friend-suggestions.tsx`, `GET /friends/suggestions`): each card opens the profile card, «افزودن» sends a request and drops the person (the server leaves out anyone with a pair row), and «نه» is kept on the device under the storage key `friendSuggestionsDismissed`. The reason line comes from `friends/utils/suggestion-reason.ts` (tested): mutual friends, then a shared interest, then the city. A user with no friends yet sees «اولین درخواستت سکه داره 🪙». The settings friends tab starts with «حالت مخفی» (`GET` and `PUT /friends/privacy`): a hidden user is never suggested, and a request by username still works.

Statuses: your own status says who reacted («سارا و ۲ نفر دیگه واکنش دادن»; names from the reactions route, only when there are reactions), and a friend's status you have not seen carries a dot for that open (seen ids are kept on the device under `seenFriendActivities`, the newest 200). Both rules are in `friends/utils/activity-seen.ts` (tested). On a friend's birthday (`isBirthdayToday` in `GET /friends`) their row shows 🎂 and «🎂 تبریک», and so does their card; it calls `POST /friends/users/{username}/congratulate`, once a day per friend. Statuses expire on their own (1, 4 or 24 hours, kept by the content service).

## Notifications that open a mini-app

A notification, island or dialog opens one mini-app with the link `/mini-apps/<appId>` (see Notification links in `common/README.md`). The click calls `callEvent('openMiniApp', appId)`; `pages/root.tsx` moves to the mini-apps page and hands the id to `MiniAppsLayout` (`focusAppId`), which runs the app in the page, brings its window forward when it already runs in one, and scrolls its card into view. An id that is not shaped like an app id (`mini-apps/utils/focus-app.ts`, letters, digits, `_`, `.` and `-`, at most 100) is ignored, and an id with no app shows the runner's own error.

## Settings: storage

`setting/general/components/storage-usage.tsx` is a `SectionPanel` like the other General sections, kept small: the total, a bar split by what the space holds, how much can be freed, and a soft danger button that clears the cache after a confirmation. Each colour in the bar is a button: clicking it opens a `ClickableTooltip` with that part's name, size and reason, the way a phone's storage screen does. A segment is at least `min-w-1.5` wide so a small one can still be clicked. It replaced a panel that listed every row at once and took too much of the tab. The segments use status colours and ink fills only (app files `fill-3`, the browser's extra `danger-fill-2`, your data `secondary`), never a text token as a background.

| Row | Comes from | Cleared by the button |
|---|---|---|
| Wallpaper, explorer images, online data, fonts and icons | Each `wgf-` cache, grouped by its base name | Yes |
| Leftovers from older versions | Any cache name the app no longer uses, such as `images-cache-v1` | Yes |
| Counted by the browser | `navigator.storage.estimate()` minus the measured cache files. Mostly the padding Chrome adds for opaque responses | Yes, it goes with the caches |
| App files | The Workbox precache | No |
| Your data | The size of `browser.storage.local` as JSON: settings, widgets, notes | No |

- `setting/general/utils/storage-usage.ts` is pure: it groups cache names, adds the rows up, sorts them and picks a unit. `setting/general/__tests__/storage-usage.test.ts` covers it.
- `setting/general/hooks/use-storage-usage.ts` measures on mount, deletes the clearable caches and measures again; the toast reports the difference.
- A cache file is counted by its `content-length`, or by reading its body when the header is missing. An opaque response reads as 0 bytes, which is why the browser row exists.
- On Firefox the browser row is skipped: the background there has no service worker, and `browser.storage.local` lives inside the same origin quota, so the estimate would count your data twice.
- The cache names come from `src/common/types/sw-events.interface.ts`, shared with `background/cache-names.ts`. A new cache needs a category here, or it shows as leftovers.

## Settings: notifications

The «اعلان‌ها» tab (`setting/notifications/notifications.tsx`), with the options of the mobile app's notification settings. Design: `design/notification-settings/`.

- «روی این مرورگر» holds the push row, and shows only to a signed in user on a browser that has push. The island makes no sound.
- The other groups are account settings and show only for a signed in user: the `mood.daily` reminder (`/v2/notifications/reminders`), daily occasions (the `occasion.daily` kind in `mutedKinds`) and quiet hours (23:00 to 07:00, on or off). Each switch changes at once and rolls back with a toast if the server refuses. Requests: `services/notification-settings/`.
- A settings tab with `newIntro` shows a «جدید» badge until the first click on it. The ids live in `FEATURE_INTRO_IDS` and the clicked ones are saved in `seenFeatureIntros` (event `feature_intro_dismissed`). «اعلان‌ها» and the rewards tab use it.
- `setting/notifications/utils/notification-options.ts` is pure and tested in `setting/notifications/__tests__/`.
- Events: `notification_reminder_toggled`, `notification_occasions_toggled`, `notification_quiet_toggled` (each with `on`), `notification_settings_save_failed`.

## Push (`push/`)

Push notifications in Chrome and Edge, none on Firefox. Design: `design/push/`.

- `push/push.tsx` is `PushHost`, mounted in the navbar. Once push is allowed here and wanted, at most once in 3 days (see Navbar: what a new tab sends), it gets a Firebase token (`getToken` with the VAPID key and the registration of the extension's own service worker, `firebase/messaging` loaded on demand) and sends `PUT /v2/push/subscriptions` (platform `EXTENSION`). It reads `?pushTap=&pushLink=` when a notification click opened the page (marks it read, opens the link), and shows the ask island (`push/components/push-ask.tsx`). `push/push-setting.tsx` is the switch row in the notifications settings tab.
- «روشن کن» on the island is the tap that requests the notification permission, which is all it needs (no manifest permission). Right after a sign in it waits 45 seconds, counted once the sign in window is closed, and the gift card waits 15 (`useSignInPause`), so the two do not arrive together. The island shows only once: `pushAskedAt` is saved as soon as it appears, whether or not a button is pressed (`push/utils/push-ask.ts`). A refusal by the browser stops the island, the card stays. Everyone who has not turned push on is asked, including people who allowed notifications for the Pomodoro, because nothing about that is stored.
- The notification service sends an `EXTENSION` token the same data only web message as a PWA. `background/push.ts` handles the `push` event, draws it with `registration.showNotification`, and a click opens `newtab.html?pushTap=<id>&pushLink=<link>`. `chrome.gcm` is not used: its registration for our sender answers `UNKNOWN_ERROR`.
- The build needs `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_SENDER_ID` and `VITE_VAPID_KEY` (public values of the Firebase web app, in `.env.example`). Without them push is off.
- `push/utils/push.ts` is the only door to the token and the permission. Sign out calls `forgetPushSubscription` first (3 seconds at most). The install id is `installationId()` in `src/common/utils/installation-id.ts`.
- Tests: `push/__tests__/push-ask.test.ts`, `push/__tests__/cold-tap.test.ts`, `background/__tests__/push-notification.test.ts`.

## Mobile promo: the download card

A card with a QR code that asks signed in people to install the mobile version (the Android app or its PWA). The design is `design/mobile-promo/`. The entry is `src/features/mobile-promo/mobile-promo.tsx` (`useMobilePromoBubble`: decides when it shows and hands the card to the navbar's bubble host), with `src/features/mobile-promo/components/mobile-promo-card.tsx`, `src/features/mobile-promo/components/qr-code.tsx` and, in `utils/`, `src/features/mobile-promo/utils/show-rule.ts`, `src/features/mobile-promo/utils/qr.ts` and `src/features/mobile-promo/utils/mobile-promo-url.ts`.

- It shows only to a signed in person whose profile says `mobileV2.linked` is false. The Android app and the PWA count the same, so either one hides it for good. A profile without `mobileV2` (an older server or an old cache) counts as not linked.
- It hides while any modal is open (an open `dialog`, found by `useModalOpen` in `src/hooks/use-modal-open.ts`, shared with the gift card) and comes back when the last one closes. `mobile_promo_shown` is sent once per page load, not on every return.
- **The server decides when it is live.** The profile carries `mobilePromoReleased` (`GET /extension/@me`, the switch is the `MOBILE_PROMO_RELEASED` constant in the API's extension module). Anything but `true`, including a profile without the field, hides the card. No extra request.
- It waits 2 days after the person closes it (`MOBILE_PROMO_COOLDOWN_MS`). The close time is saved as `mobilePromoClosedAt`. Nothing is saved when it is only shown, and a close time in the future counts as never closed.
- The QR code opens `https://widgetify.ir/apps`, drawn with `qrcode-generator` at the highest error correction, always black on a white tile with a 4 module quiet zone, in every theme, or phones cannot read it.
- The picture is content, not chrome: `src/assets/images/mobile-promo/phones.webp`, three screens of the v2 app with fake data. How it is made is in `design/mobile-promo/README.md`.
- A link under the text, «بدون اسکن، بازش کن», opens the same address in a new tab for people who cannot scan.
- It may show together with the gift card (they stack, see Bubbles below). While the gift inbox of a signed in person is still loading it waits (`giftsPending`), so it does not jump; once the gift card is closed the promo comes forward.
- Events: `mobile_promo_shown`, `mobile_promo_closed` and `mobile_promo_link_opened`. Tests: `mobile-promo/__tests__/` (the show rule, and the QR matrix).

## Bubbles from the bottom bar

`navbar/components/navbar-cards.tsx` is the one place that positions the gift card, the featured (ad) card and the mobile promo card (owner approved, boards K5 to K9 in `design/gift-inbox/`). The features decide when their card shows and give the host a card (`useGiftBubble`, `useMobilePromoBubble`); the host anchors a bubble to the bar: with the bar open its start edge is 14px past the bar's start edge and the tail points at the logo centre; with it closed the bubble is centred over the handle; in canvas edit mode there are none. The anchor is computed from the real elements (`navbar/hooks/use-bubble-anchor.ts`, measured again on resize and when the bar finishes moving) by the pure `navbar/utils/bubble-anchor.ts`. The featured (ad) card comes first (352px), then the own gift card, then the promo; with more than one card the next one is a 54px peek behind the front one (`navbar/utils/bubble-stack.ts`). Without an ad, the gift card and the promo open together on hover (mouse), focus or a press, with the promo above. With an ad, cards never open together: a press on the peek brings the next one to the front, the peek names the one after it (the advertiser with the «تبلیغ» chip), and the ad is in front again when the picked card goes away. The tail is a translucent clipped copy of the modal surface with a stroked outline: no overlap with the card except one hidden row. The same file renders Wico, the pixel mascot on the bar's top edge (`navbar/components/wico.tsx`; design, behaviour and how to redraw it in `design/wico-mascot/`): `navbar/utils/wico-place.ts` puts it beside the logo, or past the widest card that can open, and hides it when no room is left. On hover or keyboard focus `wico-note.tsx` shows today's pinned events over its head. The switch is `wicoEnabled` in `generalSettings`, on when missing.

## Gifts

The corner card, the modal and the settings section for gifts. The guide is `src/features/gifts/README.md`; the approved boards are in `design/gift-inbox/`.
