# Invite code card

The «کد دعوت» card in the rewards tab (`src/features/setting/account/components/referral-code-section.tsx`). A visual pass only: the data stays the code and one hint.

**Status:** option A approved by the owner and built; option B stays on the board, rejected. The same card shows on the profile page.

## Board

| File | Shows |
|---|---|
| `board.html` | Option A (large code and a copy button) and option B (the code in a dashed ticket with an icon button), each with the copied state; loading for A |

## Notes

- Both options: a small header like the gifts section, no repeated «کد دعوت» label, the code in Latin digits left to right in a fixed-width font, the hint inside the card, and the button itself turns into «کپی شد» for two seconds instead of a toast.
- While loading, a skeleton; the copy button waits for the code.
- No new numbers, link or list of invited friends: those need server answers first.
