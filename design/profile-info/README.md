# Profile info list

The list of profile fields on the profile page in settings (`src/features/setting/account/components/profile-display.tsx`). A visual pass only: same fields, same edit modals.

**Status:** option A approved by the owner and built; option B stays on the board, rejected.

## Board

| File | Shows |
|---|---|
| `board.html` | Option A (two groups, «حساب» and «درباره من», two-line rows) filled and with empty fields; option B (one list, label and value on one line) |

## Both options

- The coloured icons in tinted squares go (that pattern is banned). Labels become `text-xs text-fg-muted` instead of `text-3xs` at 60% opacity.
- The whole row is a button that opens the existing edit modal, with a chevron at the end. A row that cannot change (email today) has no chevron.
- An empty field shows «اضافه کن» in `brand` instead of `-` and the pulsing red dot.
- Interests are plain tags, not clickable `Chip`s, with `+N` when they do not fit.
- Gender shows «آقا» / «خانم» instead of «آقا هستم» / «خانم هستم».

## Draft copy

- Group titles «حساب» and «درباره من»
- «با این‌ها وارد ویجتیفای میشی»
- «دوستات شهر و تولدت رو روی کارت پروفایلت می‌بینن» (option A only)
- «با این وارد میشی» beside the email (option A only)
- «اضافه کن», «آقا», «خانم»

All approved with option A and in the catalog under `setting.profile.*`.

## Built differently from the first drawing

- A saved phone number cannot be changed in the code (there is only an add modal), so its row shows «با این وارد میشی» like the email instead of a chevron. The board was redrawn to match.
- An empty gender shows «اضافه کن»; «بماند» shows for `OTHER`.
- A birthday that can no longer be changed shows no chevron and no reason yet (open question below).

## Changed after the build

- The owner asked for no divider lines, and for each group to stay one section (not a card per row): the group is one `surface-2` box with 6px padding, and the rows inside have no border; the hover fill is a `rounded-xl` inside it. Option A on the board was redrawn to match.
- The profile header above uses the same `surface-2` as the rows.

## Open questions

- A birthday that can no longer be changed (`isBirthDateEditable` false): which reason should the row show?
- The job label can carry an emoji from the server (📘). Strip it in the extension, or drop it in the API?
