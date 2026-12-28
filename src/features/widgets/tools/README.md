# Tools widget

Pomodoro, prayer times and a currency converter. 2x3 with tabs in the header; 2x1 (PRO) with three live tiles, each opening its tool in a modal.

## Files

| Path | Holds |
|---|---|
| `tools.widget.tsx` | Entry. Tabs, the stored tab, the 2x1 modal. Passes the tabs to the active tool; a tool rendered without tabs is inside the modal. The modal keeps the last tool it opened (`modalTool`, separate from `isModalOpen`), so its title and content stay while it closes; the pomodoro opens it `lg`, the other two `md`. |
| `components/tool-header.tsx` | `WidgetHeader` in the widget; in the modal, a plain row of the same parts, because hover controls and ⋯ do not exist there. |
| `pomodoro/pomodoro.tsx` | Mode switch, dial, controls, the leaderboard view, the banned state. In the widget the settings open from "تنظیمات تایمر" in the menu, with the current times under it; in the 2x1 modal the dial is larger and the settings sit beside it, with links to the window and the leaderboard under them. |
| `pomodoro/pomodoro-window/` | The always-on-top window. `entrypoints/pomodoro-window` renders it. |
| `pomodoro/utils/pomodoro-window.ts` | Opens that window from a click and answers for it on the other side. See "The window". |
| `pomodoro/utils/timer-label.ts` | Which text goes in the ring and which in the tooltip of the pause button. The tooltip was a line under the buttons first; the owner found it cluttered (2026-12-24). |
| `pomodoro/components/timer-display.tsx`, `pomodoro/components/control-button.tsx` | The dial and the round buttons. |
| `pomodoro/components/settings-form.tsx` | The settings: work and break steppers, the alarm switch and the window switch, in one grouped panel. Shared by the modal below and the 2x1 modal. |
| `pomodoro/components/settings-panel.tsx` | The settings modal of the 2x3: a line saying a new length counts from the next round, then the form. |
| `pomodoro/top-users/` | Leaderboard list and rows. |
| `components/religious-time.tsx` | Six times, the next one highlighted with the time left, and the zikr of the day. |
| `components/currency-converter.tsx` | Two amount fields, swap, and the price of the source currency. |
| `variants/tools-2x1.tsx` | `WidgetHeader` «ابزارها», the header of the tasks 2x1, then three tiles: «پومودورو» with the time left, the next time by its full name («اذان ظهر», «طلوع آفتاب») and «تبدیل ارز» with the symbols of the pair the converter opens with («€ ⇄ $», from `CONVERTER_DEFAULT_PAIR`). |
| `hooks/use-religious-times.ts` | Prayer times for the user's city, or Tehran. Shared by the tab and the 2x1 tile. |
| `hooks/use-pomodoro-timer.ts` | The timer, settings and seconds left, for the widget, the 2x1 tile and the window. Ends a round that is due, plays the alarm. |
| `utils/pomodoro-actions.ts` | Play, pause, reset, sync and finish: each changes the stored timer and tells the server. |
| `utils/next-prayer.ts`, `utils/pomodoro-time.ts`, `utils/pomodoro-alarm.ts`, `utils/normalize-tools-tab.ts` | Tested helpers (`__tests__/pomodoro-alarm.test.ts` covers alarm settings gating). `stepDuration` moves a stepper by whole steps and snaps an odd stored value onto them. |

## Storage

`toolsTab`, `pomodoro_timer`, `pomodoro_checked_at`, `pomodoro_settings`. The ids are data. `pomodoro_session`, the timer from before the server had one, is removed on start; a round that was running during that update is lost.

## The timer

The server owns the work rounds of a signed in person (`/pomodoro/timer`). It records a round when its time is over, whether or not anything is open. What runs here is a copy of it, one record in storage (`pomodoro_timer`) that every tab, the window and the background read and write. Nothing keeps its own countdown.

- **`isSynced`** says the server knows this round. A round that starts without the server runs only here and shows «حساب نمیشه». Guests always run here, without that text.
- **The end is a time, never a count of ticks.** `adoptServerTimer` works it out from `serverTime`, so a wrong clock on this computer does not matter.
- **The server confirms the end.** Another browser may have paused or reset the round, so `settlePomodoroEnd` asks before anything is announced, and takes over what the server says when it did not finish this `runId`. Without an answer in 2.5 seconds the round ends here. Before this, a second browser announced a paused round as done and its break replaced it.
- **Ask the server as little as possible** (owner, 2026-12-24). A whole round is two requests: the start and the check at the end. Pause, resume and reset are one each. Pomodoro is the default tab of a default widget, so anything asked on every new tab is asked by everyone. `shouldAskServer` decides: never for someone without a stored timer, at most every 5 minutes with an active one and every 30 minutes with an idle one, and once after a sign in. There is no polling. A pause in another browser therefore shows up late, but never does harm: the end is confirmed first and the server never replaces paused work.
- **Breaks stay here.** They never count, so the server does not hear of them, and another browser does not show them.
- **One place ends a round.** `finishDuePomodoro` runs under a browser wide lock, so one tab notifies and starts the break however many are open. Nothing in the background does it: with no page and no window open the round still counts on the server, and only its notification is missing. The `alarms` permission would fix that and was dropped (owner, 2026-12-24): the store asks to justify it, and the window is open in most rounds.
- After work the break starts by itself when a page is open. When the end was missed by more than a minute (nothing was open, or the computer slept), it waits for a start.
- **Read storage, not the screen, before you act.** `playPomodoro` reads the length and the mode from storage. It took them from the component before, and a click in the first moment started 25 minutes whatever the setting was.
- Compare timers with `isSameTimer`. Chrome gives a stored object back with its keys sorted, so comparing the JSON says two equal timers differ.
- A pause or a reset the server does not answer is put back, with a toast.

## Notifications

The dialog on the first start asks through `useAskForNotifications` from `features/push`, not with its own `Notification.requestPermission`. One yes turns on the timer's notifications and push messages: it saves the preference on the server and registers this browser, and the dialog says so. A guest, or a browser without push, only gets the browser permission; push is registered when they sign in. The dialog writes `pushAskedAt`, so the push island does not ask the same thing again.

## The window

A Document Picture-in-Picture window closes with the page that opened it, so a tab cannot own it. `openPomodoroWindow` makes a minimized helper window and sends it a message; the click's permission travels with the message, and the helper opens the window and stays minimized in the taskbar. Closing the window closes the helper.

- Chrome and Edge 116 and later. `canOpenPomodoroWindow` hides the button, the menu row and the switch elsewhere, and in Firefox.
- The window has its own document. `use-floating-window.ts` copies the stylesheets, the theme and the font into it, and copies again when they change.
- Its ticks use the window's own `setInterval`: the helper is hidden, and browsers slow a hidden page down.
- Its button sits at the end of the mode switch row and shows on hover. The header has no room for a third one: the grid stops growing at 1048px, so the widget is 256px wide on every normal screen. Below 234px the button is only in the menu.

## Layout

The tasks frame: `p-3 gap-2` at 2x3, `px-3 py-2.5 gap-1.5` at 2x1, then `WidgetHeader`. A 2x1 tile is a `px-2` card with the label line (icon and name) over the value. The value gets about 41px of width at the narrowest 2x1 and 57px at a usual one, and both lines fit in the 34px a tile gets at 88px cells.

## Header and menu

| Tab | On hover | Info | Menu actions |
|---|---|---|---|
| Pomodoro | جدول برترین‌ها | none | تنظیمات تایمر, with the current times |
| Leaderboard | back button and title replace the tabs | none | تنظیمات تایمر |
| Prayer times | none | city | none |
| Converter | none | none | none |

In the 2x1 modal the settings are on screen, because the widget menu sits behind the modal.

## Design decisions

- The pomodoro's own ⋯ ("شخصی سازی") is gone; its settings moved into the widget menu.
- The settings are steppers and a switch instead of number fields that only took a value inside the range and a checkbox, and they are saved as you change them.
- A new length counts from the next round. It used to stop the running one, and a round could be reported with a length it never had.
- The 2x1 tiles used to fill the widget, and the floating ⋯ covered the converter. A short top row then gave ⋯ its own place, but its small label, its padding and its smaller ⋯ matched only the calendar's 2x1. The 2x1 now has the tasks header, so the title, padding and ⋯ match tasks.
- The prayer tile used the short name («ظهر»), which read as the time of day. It shows the full name; «اذان» alone would be wrong for sunrise and midnight.
- The converter tile is named for the tool, «تبدیل ارز», and shows no price: the converter is general, and one currency's price said nothing about it. It shows the pair the converter opens with, from the same constant the converter starts from, so the two cannot drift. As codes («EUR ⇄ USD») the pair needed about 75px, more than any tile has, so «EU» was cut off and the tile read «R ⇄ USD». The symbols need about 36px.
- `Checkbox` left `components/ui`: the old settings were its last user.
- The converter dropped the reverse-rate box and the target currency's toman price.
- The zikr shows the day's name instead of its meaning.

## Not checked on screen

The dial and buttons, the mode switch, the leaderboard, the highlighted prayer, the converter fields and selects, the 2x1 header and tiles (the labels and «€ ⇄ $» at the narrowest 2x1), the pomodoro modal with the settings beside the larger dial (and at a 500px window), the steppers, the notification modal, and whether the 2x1 tile follows a running pomodoro. The timer itself, two tabs, the window in all five themes, a server that is down, a banned person and a round that ends with nothing open were tried in Chromium 148 with the built extension and the real API on 2026-12-24.
