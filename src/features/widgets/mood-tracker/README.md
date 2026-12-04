# Mood tracker widget

Log today's mood in one click: sad, tired, okay or great. 1x1 and 2x1. Needs an account; a signed-out click opens the sign-in prompt.

## Files

| Path | Holds |
|---|---|
| `mood-tracker.widget.tsx` | Entry. Today's mood (with an optimistic value while saving), the save, the share action in the menu and the share modal. |
| `variants/mood-tracker-2x1.tsx` | A small header («امروز چه حسی داری؟», or «حال امروز» and «ثبت شد») with the ⋯, then four labelled tiles. |
| `variants/mood-tracker-1x1.tsx` | Today's mood or «حس امروزت؟», its picture, and a strip of four small buttons. |
| `constants.ts` | The colours of a selected tile. |
| `components/mood-share-modal.tsx`, `utils/render-mood-share-canvas.ts`, `utils/share-month.ts` | The monthly share image. The modal opens on this Jalali month and its arrows step back up to 11 months (`year` and `month` go to `GET /users/@me/moods/stats`). |

## Data

`useGetMoods` for the last seven days, `useUpsertMoodLog` to save. Clicking the logged mood again removes it. The toasts say «حالت ثبت شد» and «حالت پاک شد». The mood list and pictures are shared with the calendar and the navbar (`src/common/constants/moods.ts`).

## Menu

«اشتراک‌گذاری ماه» opens the share modal. The ⋯ sits in the 2x1 header and floats at 1x1; the widget's old menu of its own is gone. There are no settings.

## Design decisions

- A selected tile is tinted in its mood's colour with a thin ring of the same colour. The design uses a softer ring; the theme tokens have no half-strength version of these colours, so the ring is the full colour.
- The okay mood is brand coloured, as in the design. It was the secondary colour.
- The share modal keeps its month picker, copy and download controls. It draws the collectible-card story (board option B in `design/share-images/`): a 1080×1920 dark gradient from the dominant mood colour, «حال‌های {month}م», four small tilted cards with flat faces ranked by days, and the same ranking as a list. Legacy `tired` logs count as `normal`, and ties follow the mobile mood order. The preview fits within the modal's available height alongside the month picker and actions. Copy and download wait for the selected month's finished drawing. A failed fetch or drawing shows a retry.

## Not checked on screen

Both sizes at every density (the 2x1 tiles are tight at the smallest), each selected mood in light and dark, the ⋯ in the 2x1 header, the share item, the share modal's preview and its error state.
