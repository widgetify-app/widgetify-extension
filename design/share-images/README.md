# Share images

The two 1080×1920 story PNGs the extension makes: habit progress for a month (`src/features/widgets/habit/utils/render-habit-share-canvas.ts`) and mood of the month (`src/features/widgets/mood-tracker/utils/render-mood-share-canvas.ts`). Both draw through `src/features/widgets/utils/share-card.ts`, in Liana: `loadShareFonts` loads weights 400 to 900 from `cdn.widgetapp.ir/fonts/liana/` under its own family name, so the page's three-weight Liana from the CDN font sheet does not get in the way; offline it falls back to Vazir.

**Status:** the mood image uses option B of `boards/wrapped-board.html` (collectible cards, after Spotify Wrapped). The habit image first shipped as option B too; the owner then picked option C (the lime «کارنامه‌ی ماه») for habits only, with the habit icon and name in place of the avatar and «{month} من», and that is built. The owner called the earlier images (a dark card with a flame and glossy beads, a white card with mood tiles and a mascot) too fantasy-like.

## Boards

| File | Shows |
|---|---|
| `boards/wrapped-board.html` | Option A (bento, after git-wrapped), option B (collectible cards, built for mood) and option C (a «کارنامه‌ی ماه» bento, suggested by a second model, built for habits), with the nickname table |
| `boards/calm-board.html` | Two calm concepts drawn after the owner found A and C busy and too close to the references: «یادداشت ماه» and «برگ تقویم». Not chosen |
| `boards/*.dc.html`, `reference/` | The proposal before the mobile v2 images; history only |

## Habit: option C as built

- Near-black background, tiles with 18px corners, everything inside the story safe area.
- Header as on the board, except the avatar is the habit emoji in a square tinted with the habit colour, the title is the habit name (shrinks, then «…»), and the line under it is the month. The handle shows only when the user has a username; the pill reads «{done} از {total} روز», or «کل ماه: …» for a past month.
- Top row: the streak tile in the habit colour (label «زنجیره», or «زنجیره‌ی آخر ماه» for a past month; «امروز شروعش کن» on an empty current month) with the last 7 days as squares, and a paper tile «انجام دادم» with «از {total} روز».
- Three small tiles: best streak, percent, then the golden weekday, or the open days when no weekday leads.
- The month strip, one square per day, shaded by the logged amount like the detail chart (four solid steps of the habit colour; a done day at least the third), an empty day faint, a future day outlined.
- «لقب این ماه» with the nickname from `habitNickname` (hidden when nothing is done), in a frame filled and edged with dark mixes of the habit colour and the nickname in the habit colour, in place of the board's white outline; then the footer.
- Not built from the board: the swatch colour picker; the accent is the habit's own colour, and text on a light accent turns dark.

## Mood: option B as built

- A dark radial gradient from the month's most logged mood.
- The title «حال‌های {month}م» in a light tint of the accent.
- Mood: four small cards with flat faces, ranked by days (ties follow excited, happy, normal, sad), each with its days and share; the same ranking as a list below.
- Footer: logo and «ویجتیفای» on the right, `widgetify.ir` on the left.
- No profile picture or name, as on the board. The avatar critters, glow, gloss, flame and mood mascots were removed from `src/assets/images/share/`.

## Mood: built differently from the board

- On a light mood colour the card text turns dark so it stays readable; the board shows white everywhere.
- An empty current month shows «هنوز چیزی ثبت نکردی» in place of the list.
- Everything sits inside the story safe area (top 96 and bottom 160 of 768 kept clear), so the card and list are slightly smaller than on the board.

The month picker, copy and download in both dialogs are unchanged.
