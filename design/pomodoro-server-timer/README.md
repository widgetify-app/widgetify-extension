# Pomodoro on the server timer

**Status:** approved by the owner on 2026-12-24 and built.

The server now owns the timer (`widgetify-api`, `/pomodoro/timer`), so a round counts with every tab closed. This board shows what changes in the widget, the always-on-top window, the settings and the notification.

## Board

`board.html` is a static render of the real components (`TimerDisplay`, `ControlButton`, `TabNavigation`, `PomodoroSettingsForm`, `WidgetEmpty`), compiled with the project's own stylesheet in the light theme. The window frame and the notification cards are only sketches: the browser and the system draw those.

## What changes

| # | Change |
|---|---|
| 2 | A button for the always-on-top window, at the end of the mode switch row, on hover. The tooltip of the pause button says that closing the page is fine |
| 3 | A paused timer says so in the ring. Today it says «کار» |
| 5, 6 | «حساب نمیشه» in the ring when the day is full or the server cannot be reached, with the reason in the tooltip of the pause button |
| 7 | The banned state. The leaderboard stays open from the crown |
| 9 to 13 | An always-on-top window, like Spotify's mini player. Start opens it. It stays when the tab closes. Closing it does not stop the timer, and it does not open again until the next start or a click on its button |
| 14, 16 | The window is also in the widget menu, and in the modal of the 2x1 widget |
| 15 | A new length applies from the next round. Today it resets the running one. A new switch stops the window from opening on start |

The owner dropped a normal separate window on 2026-12-24.

## How the window can outlive the tab

It is a Document Picture-in-Picture window, and one opened from a tab closes with that tab. So a minimized helper window of the extension has to own it. Tested on 2026-12-24 in Chromium 148 and Edge 159, from one click with nothing prepared, in about 0.4 seconds:

1. The click handler creates a `popup` window with `state: 'minimized'` and no width or height (Chrome rejects them together).
2. It sends the helper a runtime message. The click's user activation travels with the message, so the helper may call `documentPictureInPicture.requestWindow`. The first message can arrive before the helper listens, so retry.
3. It minimizes the helper again: Chrome had shown it in the test. It may flash for a moment.

- The helper stays as a minimized entry in the taskbar. Close it together with the window.
- An offscreen document cannot own the window: the request never answers.
- It needs Chrome or Edge 116. Hide the button and the switch where `documentPictureInPicture` is missing: Firefox and older Chrome.
- Browsers slow timers down in hidden pages, so work out the time left from the end time and never by counting ticks.

## What the code has to keep

- The owner moved the line under the controls into the pause button's tooltip after seeing it built (2026-12-24): it cluttered the widget. The gaps are 10px again.
- The approved board drew the window button in the header of a 290px widget. The widget is 256px wide on every normal screen, where a third header button would cut a tab, so it moved to the mode switch row and the board was redrawn at 256px. Below 234px it is only in the menu.
- The lock drawing is `EmptyArt` `lock`. Its two stars are gone everywhere it is used.

## New copy (drafts)

| Where | Draft |
|---|---|
| Ring, paused | مکث |
| Ring, not counted | حساب نمیشه |
| Tooltip, counted | صفحه رو هم ببندی، زمانت حساب میشه |
| Tooltip, day full | ۱۲ ساعت امروزت پر شده |
| Tooltip, no server | به سرور وصل نیستی |
| Banned | پومودورو برات بسته شده / بقیه‌ی ویجت‌ها مثل قبل کار میکنن |
| Menu, modal row | پنجره‌ی همیشه رو |
| Settings switch | پنجره‌ی همیشه رو / با شروع تایمر باز میشه |
| Toast, pause or reset failed | به سرور وصل نشدیم، دوباره امتحان کن |
| Notification dialog | وقتی کار یا استراحتت تموم شد خبرت میکنیم، حتی اگه این صفحه باز نباشه؛ مناسبت‌ها و یادآوری‌های ویجتیفای هم از همین راه میرسه |
| Settings hint | زمان جدید از دور بعدی حساب میشه |

## Open questions

- Where a banned user can object. The only link in the extension is the Telegram channel, so the board offers no contact.

## To check in the other themes

The widget and both modals in glass, icy and dark, over a busy wallpaper.
