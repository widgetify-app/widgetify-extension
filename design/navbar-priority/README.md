# Navbar priority and where the market lives

The bottom bar has six buttons on the left (close, notifications, hidden mode, friends, widget layout, profile). The market is only reachable from the profile menu, so most people never find it. This board compares two ways to free room and put the market in sight.

**Status:** option A approved by the owner and built. Option B stays on the board as the rejected direction.

## Board

| File | Shows |
|---|---|
| `board.html` | The bar and its menus as they are now, option A and option B, and a comparison table |

The board is plain HTML with the project's own icons (`src/icons`) and the light theme token values. It is not a canvas export.

## The options

| | Now | A | B |
|---|---|---|---|
| Buttons on the left of the bar | 6 | 6 | 5 |
| Market | profile menu | its own bar button | in the personalise menu |
| Hidden mode | bar button | profile menu, as a switch row | profile menu, as a switch row |
| Clicks to the market | 2 | 1 | 2 |

- **A:** hidden mode moves into the profile menu, the market gets a bar button next to friends.
  The layout button's icon changes from `layout` (four squares, too close to the mini-apps tab) to `pencilRuler` (`LuPencilRuler`), chosen by the owner from four candidates. It reads as design and arrange, which fits all four rows of its menu.
- **B:** hidden mode moves into the profile menu, «چیدمان ویجت‌ها» becomes «شخصی‌سازی» and gains a «فروشگاه» row after the theme and wallpapers rows. A one-time `Coachmark` (`useFeatureIntro`) points at the button.

## What the code has to keep

- Hidden mode keeps its first-time confirmation (`blurModeConfirmed`) and the `blur_mode_toggled` event. The profile row is a `Toggle` and calls the same handler as `BlurModeButton`.
- The layout menu keeps its four rows. Its button id `layout-menu-button` stays, since other code may target it.
- Close bar stays a direct button.

## New or changed copy (drafts)

| Key | Draft |
|---|---|
| `navbar.layout.widgets` (B only) | شخصی‌سازی |
| `navbar.layout.market` (B only) | فروشگاه |
| `navbar.profile.blur` | حالت مخفی (the existing `navbar.blur.title`) |

## Overlaps to check

The two menus float over the bar and the wallpaper. Check both in glass and icy over a busy wallpaper (`bg-glass-modal`).

## Open questions

- A or B.
- Whether «چیدمان ویجت‌ها» should also leave the bar (it holds the theme and wallpaper shortcuts, so this board keeps it).
