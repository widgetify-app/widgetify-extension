# Wico on the bottom bar

Wico, the Widgetify mascot, stands on the top edge of the bottom bar, always awake and moving. A press switches between two animations, snowy ones while the Christmas switch is on, and hovering makes it say today's pinned event, or a line of its own.

**Status:** the look, the cell size and the settings copy are approved. The owner then asked for two winter animations and the pinned event over its head; both are built (`src/features/navbar/components/wico.tsx`, `wico-note.tsx`). The owner approved the merge on 2026-12-24.

## Board

| File | Shows |
|---|---|
| `board.html` | W1 and W2 the two winter animations and W7 and W8 the two ordinary ones, live and frame by frame; W3 the bar without a card (light, dark, glass, light on pure white); W4 Wico beside an open card, also at 500 px; W5 the pinned event over its head; W6 the settings row |
| `assets/snowballs.png`, `assets/ski.png` | The winter sprite sheets, one row of square frames each |
| `assets/hello.png`, `assets/dance.png` | The ordinary sprite sheets |
| `assets/note-one.png`, `assets/note-two.png` | The note as the extension draws it, for a day with one and with two pinned events |
| `art/draw-wico.ts` | The script that draws the sheets. `bun design/wico-mascot/art/draw-wico.ts` writes them here as PNG. The extension ships all four as lossless WebP: `cwebp -lossless -exact -z 9 ski.png -o ski.webp`, into `src/assets/images/wico/` |

The board is plain HTML and every bar on it is live: click a Wico, or hover it.

## What the owner decided

- Full body, softly pixelated, in a jacket of the brand colour. This is the one exception to the rule that coloured pictures are soft and rounded.
- Always awake and animated, like a small character that lives on the bar. A click swaps the animation, and each one loops without a visible end.
- Snow only while Christmas is on (2026-12-24): playing with snow and skiing follow the same server switch as the snow on the bar (`christmasSnow` in the profile, turned on in the admin panel). Otherwise, and for guests, who never get the switch, Wico waves and dances.
- On hover, the pinned event from the server shows over its head in the same pixel style, and stays there in both animations.
- On the start side beside the logo. When a gift, ad or promo card is open, it moves to the far side of the card.
- On for everyone, signed in or not. A switch in the settings turns it off, and the choice stays in the user's own storage.
- No admin panel in this step. Looks for special days come later.

## The animations

| Name | Frames | Frame time | What it does |
|---|---|---|---|
| `snowballs` | 24 | 100 ms | Juggles three snowballs in a scarf while snow falls. A new tab starts with it while Christmas is on |
| `ski` | 26 | 90 ms | Skis with goggles and poles, passes a pine and jumps off a bump |
| `hello` | 6 | 180 ms | Stands, blinks, looks aside and waves. A new tab starts with it otherwise |
| `dance` | 5 | 200 ms | Dances with a note over its head and jumps |

The frame counts, times and the order the frames play in are in `src/features/navbar/utils/wico-animations.ts`; the board repeats them.

## The note

- It lists today's events with `isPinned` from `GET /date/events`, in the user's time zone: Persian calendar first, then Hijri, then Gregorian, one under the other. On a day with none, or when the list cannot be loaded, Wico says one of its own lines (owner, 2026-12-24): a random one from `src/features/navbar/utils/wico-lines.ts`, never the same twice in a row. While the list is still loading nothing shows.
- It shows on hover and on keyboard focus, and a press does not close it.
- `src/features/navbar/utils/draw-wico-note.ts` draws it on a canvas: the text in the user's own font with its soft edges cut to whole pixels, the box in 2 px steps. A screen reader gets the same text as the button's description.
- It is centred over the head, up to 240 px wide; a longer word is cut. In a narrow window it moves in from the edge, and beside a card it stays off the card and wraps to the room that is left.

## Notes

- A frame is 44 by 44 cells, 66 by 66 px on the bar. The button is only the body, 42 by 54 px; the snow around it does not take clicks.
- A moustache or a hat for a special day has to follow the head and the ski jump, so draw it in the script per frame.
- The colours of Wico and the note are the picture's own (content), not tokens, so they stay the same in every theme.
- Frames change on a timer, and nothing is drawn in between. The timer stops while the bar is closed, the tab is hidden or Wico is ducked. The strip has its own layer (`will-change-transform`): without it every frame redrew the page behind it. Measured in Chromium 148 on 2026-12-24, that halved what Wico adds to the browser's CPU (35 to 17 ms per second); a CSS or canvas animation was heavier. In optimal mode Wico stands still; a press still swaps the picture and the note still shows.

## When it is in the way

On a laptop Wico stands over the widget at the bottom and took its clicks. So it ducks behind the bar while the pointer is in a widget that reaches its place, and comes back when the pointer leaves or the page is scrolled past it. Coming from the bar, it stays and can be played with. It does not duck while it has keyboard focus.

## Overlaps to check

Wico covers a 66 by 66 px spot over the page and the note sits above it, so both can cover the corner of a widget. Check them over a busy wallpaper in glass and icy, beside a real card, and behind the friends sheet.

## Copy

| Where | Text | |
|---|---|---|
| Settings row | ویکو روی نوار | approved |
| Settings hint | ویکو پایین صفحه کنارت میشینه و باهات بازی میکنه | approved |
| `aria-label` | بازی با ویکو | approved |
| Screen reader text of the note | امروز: {events} | new |
| Its own lines | من ویکوم / روم کلیک کن / یه لیوان آب بخور / خسته نباشی / امروز چه خبر؟ / من همین‌جام / یه لبخند بزن | «من ویکوم» from the owner, the rest drafts |
| Only while Christmas is on | بریم برف‌بازی؟ / خودت رو گرم نگه دار | drafts |
