# gifts

The corner card, the modal and the settings section for gifts (Gift and Incentive Release 1), and the featured card (ads). The boards are in `design/gift-inbox/`; the API is in `.github/Api-doc.md` ("Connections, rewards and activity"). The server decides every claim.

## Files

| File | Does |
|---|---|
| `gifts.tsx` | Entry. `GiftsHost` (mounted by the navbar) draws the modal and listens to `openGifts` (`source: 'card'` from the card). `useGiftBubble` gives the navbar's bubble host the card to show (the host positions it, see Bubbles in `src/features/README.md`). Re-exports `useGiftCardState` (the mobile promo), `useGiftsSection` and its card type (the settings section) |
| `components/gift-card.tsx` | The corner card, 300px, above the bottom bar |
| `components/gift-modal.tsx` | The modal: tabs, rows, «دریافت همه», the panel text. Built on `Modal` with `bare` |
| `components/gift-row.tsx`, `gift-reward.tsx`, `gift-tab-list.tsx`, `gift-panel.tsx`, `gift-list-states.tsx` | Parts of the modal |
| `hooks/use-gift-card-state.ts` | Inbox + dismissals + open modals → does the card show |
| `utils/gift-card-store.ts` | One store per page: the device-only list of closed gifts (`giftsDismissed`) and whether the card was shown |
| `hooks/use-gift-claims.ts` | One claim or Claim All at a time, with analytics; never retries by itself. A claim that makes a new grant (or one of Claim All) plays the synthesized success sound once (`playNativeToastSound('success')`, Web Audio, no file). An answer of `ALREADY_CLAIMED` (the gift was taken in another tab or device) is silent and is sent as `gifts_claim_failed` (`isNewClaim` in `utils/claim-outcome.ts`) |
| `hooks/use-gifts-section.ts` | Everything the settings section shows and does, with toasts |
| `utils/` | Pure rules, each tested in `__tests__/` |

## Rules

- **Card.** Shows for a signed in person when the inbox loaded without error and at least one `AVAILABLE` gift is not hidden, and no modal is open. Right after a sign in on this page it waits 15 seconds, counted while no modal is open (`useSignInPause`), and the mobile promo waits with it. The X dismisses the shown gifts. Closing the modal dismisses every gift that was `AVAILABLE` then. A dismissed gift is hidden, and returns once inside the last 24 hours before `endsAt` if it was dismissed before that window began (`utils/gift-card-rule.ts`). A gift never dismissed shows. A dismissal stamped in the future counts as made now. Saving drops ids no longer in the inbox. The modal never opens by itself.
- **Mobile promo.** It may show together with the card (stacked, gift in front) and comes forward when the card is closed. It waits while the inbox of a signed in person loads. Card and promo read one shared store (`utils/gift-card-store.ts`).
- **Closing the modal** dismisses the gifts that are `AVAILABLE` in the cache at that moment. A gift that arrived by a refetch while the modal was open, on a tab the person never looked at, counts as seen.
- **Stale errors.** An error is shown only when there is no data (`utils/inbox-phase.ts`); a failed background refetch keeps the list.
- **Rows stay.** The item as it was when a claim was sent is kept (`withSnapshots`), so a gift the server stops listing after a refusal keeps its row or card with its answer.
- **Tabs.** «قابل دریافت» is `AVAILABLE`, «گرفته‌شده» `CLAIMED`, «تموم‌شده» `UNAVAILABLE` and `EXPIRED`. A gift claimed or refused while the modal is open keeps its row, in its place, until the tab changes or the modal closes (`rowsForTab`).
- **Claims.** While one claim or Claim All runs, every claim button is disabled. 404 not available, 410 ended, 409 full, anything else (503, 429, no answer) is «الان نشد» with «دوباره». A success is written into the cached inbox and the profile is refetched, so coins and Pro refresh.
- **Permanent Pro.** The profile marks it as `isVip` with no `vipExpiresAt`. Before the claim the row shows only the coins and says so. After the claim the grant's `vipEffect` decides what the panel and the toast say.
- **Instruction link.** Rendered only when `resolveLink` (`common/utils/resolve-link.ts`) turns it into an in-app action; a web address shows the text only. Following it closes the modal first.
- **Settings.** `src/features/setting/account/rewards/components/gifts-section.tsx` shows only the gifts that can still be claimed (and one the server just refused, with its answer), nothing when signed out, and an empty state («الان هدیه‌ای برای گرفتن نداری», `EmptyState` with the `giftBox` art) when there is none. Claimed, full and ended gifts are not listed there; they stay on the modal's tabs. A card's art or title fires `openGifts` with its id; its button claims in place.
- **Look.** The modal is theme based: the standard modal surface (`bg-glass-modal` through `Modal` with `bare`), text, fill, line, brand and status tokens only. The mascot panel and the narrow banner use the `gift-panel-art` and `gift-banner-art` utilities (a brand tint over the surface), and `gift-panel-fade` fades the panel to the surface on short windows. No literal colour anywhere.

- **Daily gifts** (owner, 2026-12-03). `repeat: 'DAILY'` gives the coins once per Tehran day, with no end unless staff set one. Dismissing a daily gift on the card hides it until the next Tehran day (`utils/gift-card-rule.ts`, `utils/tehran-day.ts`); it has no 24-hour reminder. A daily gift that is full today is `UNAVAILABLE` with `nextAt` and stays on the «تموم‌شده» tab; the card never counts it. A null or invalid `endsAt` means no end, an unknown `repeat` means once. `hooks/use-gift-day-refresh.ts` arms one timer for the next Tehran day (or an earlier `nextAt`), capped at 6 hours, and refetches the inbox when it fires or when the tab becomes visible after the time passed; there is no polling. Row texts come from `utils/row-meta.ts`.

## Featured card (ads)

Boards A1 to A12. `GET /v2/gifts` returns `featured`; `services/gifts/gifts-map.ts` drops an ad without an `https` link or a web icon. The banner is optional: without one, or when it fails to load, the card starts at the advertiser row and the close button sits there (board A11). `hooks/use-featured-bubble.tsx` shows `featured[0]` to a signed in person when no modal is open, with the same wait after sign in as the gift card. It comes before the own gift card and the mobile promo, which wait behind it: a press on the peek brings the next one to the front, so only one card is ever open. A waiting card is not reported as shown.

- `viewed` is sent after the card has been on a visible tab for 1 second; a claim or the site link sends it at once, and a claim waits for it. Once the server has it, the stored copy of the list marks the ad `seenBefore`, so the next new tab shows it as seen. A refused claim refetches the list, and the retry sends `viewed` again.
- × hides the card for this page, sends `closed` and drops the ad from the cached list. It never sends `viewed` itself. The server keeps a closed ad away for a few hours, not for good.
- The first time a person sees an ad, the close button comes after 5 seconds (a draining ring around the number, board A6), counted only while the tab is visible. On a later look (`seenBefore`) it is there at once (`utils/featured-rule.ts`). The claim button and the site link work from the start.
- On a later look (board A12) the gift row says the gift was claimed, or offers it again; when the ad ran out of coins there is no row.
- The advertiser's button colour comes from the server; its text turns dark when white is under 3:1.
- Events: `featured_card_shown`, `featured_card_closed`, `featured_link_opened`, `featured_claimed`, `featured_claim_failed` (`reason`).

## Events

`gifts_card_shown`, `gifts_card_closed`, `gifts_modal_opened` (`source`: `card` or `settings`), `gifts_claimed` (a new grant only), `gifts_claim_failed` (`reason`, including `ALREADY_CLAIMED`), `gifts_claim_all` (`total`, `claimed`) and `gifts_link_opened`. No personal data.

## Tests

`__tests__/` covers the pure files; `src/__tests__/gifts-map.test.ts` covers the mapping in `src/services/gifts/gifts-map.ts` (inbox, HTTP statuses, 30 per Claim All request).
