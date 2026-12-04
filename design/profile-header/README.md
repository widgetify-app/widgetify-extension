# Profile header

The card at the top of the profile page in settings (`src/features/setting/account/components/profile-header.tsx`): avatar, name, username, badges, coins, Pro credit and the join date. The goal is less height; no new data.

**Status:** option A approved by the owner and built; option B stays on the board, rejected.

## Board

| File | Shows |
|---|---|
| `board.html` | Option A (badges in a small row under the username), also without Pro and badges and with a long name; option B (badges still float around the avatar, in a smaller orbit) |

## Both options

- A horizontal row instead of a centred stack: avatar on the right, name and `@username` beside it, coins and Pro credit side by side on the left. Height drops from 168px to about 104px (A) or 114px (B).
- The avatar menu (upload, gallery), the camera dot, the Pro tooltip and the coins button that opens the market stay as they are.
- A long name is cut with «…».

## Option A only

- Badges are 24px, side by side, still, with the name in a tooltip; more than 5 shows `+N`.
- «شروع ماجرا» moves under the coins, or under the username when there are no badges.

## Option B only

- Badges keep floating and bouncing around the avatar, at most 4, in a 96 by 80 orbit.

## Built differently from the board

- Measured in the web clone with Pro and 7 badges, the header is 118px, not 104px: the real line heights of the name and username add a little. Still 50px less than before.
- The pulsing red dot on the avatar (profile not finished) is gone, like the dots in the profile list.
- The badges no longer bounce, so `FloatingBadge` and the `bounce-slow` animation were removed as dead code.
- The card is `bg-surface-2`, like the profile rows below it (it was `bg-surface-veil`, which looked a different colour).
