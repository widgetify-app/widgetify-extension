# Share images

The two 1080×1920 story PNGs the extension makes: habit progress for a month (`src/features/widgets/habit/utils/render-habit-share-canvas.ts`) and mood of the month (`src/features/widgets/mood-tracker/utils/render-mood-share-canvas.ts`). Both draw through `src/features/widgets/utils/share-card.ts`.

**Status:** option B of `boards/wrapped-board.html` (collectible cards, after Spotify Wrapped) is approved by the owner and built. The owner called the earlier images (a dark card with a flame and glossy beads, a white card with mood tiles and a mascot) too fantasy-like.

## Boards

| File | Shows |
|---|---|
| `boards/wrapped-board.html` | Option A (bento, after git-wrapped), option B (collectible cards, approved) and option C (a shared «کارنامه‌ی ماه» bento, suggested by a second model), with the nickname table |
| `boards/calm-board.html` | Two calm concepts drawn after the owner found A and C busy and too close to the references: «یادداشت ماه» and «برگ تقویم». Not chosen |
| `boards/*.dc.html`, `reference/` | The proposal before the mobile v2 images; history only |

## Option B as built

- A dark radial gradient from the accent: the habit colour, or the month's most logged mood.
- The title «{month} من» or «حال‌های {month}م» in a light tint of the accent.
- Habit: one card tilted 4°, with a rainbow edge, the habit emoji in a light disc, the habit name, «زنجیره» and «انجام» (percentage of the month's days so far), and the side text «ویجتیفای · {month year} · عادت». Below it, a ranked list: days done, best streak in the month, and the golden weekday.
- Mood: four small cards with flat faces, ranked by days (ties follow excited, happy, normal, sad), each with its days and share; the same ranking as a list below.
- Footer: logo and «ویجتیفای» on the right, `widgetify.ir` on the left.
- No profile picture or name, as on the board. The avatar critters, glow, gloss, flame and mood mascots were removed from `src/assets/images/share/`.

## Built differently from the board

- On a light habit or mood colour (yellow, lime) the card text turns dark so it stays readable; the board shows white everywhere.
- The golden weekday row only shows when one weekday clearly leads with at least 3 done days; otherwise the list has two rows.
- An empty current month shows «امروز شروعش کن» (habit) or «هنوز چیزی ثبت نکردی» (mood) in place of the list.
- Everything sits inside the story safe area (top 96 and bottom 160 of 768 kept clear), so the card and list are slightly smaller than on the board.

The month picker, copy and download in both dialogs are unchanged.
