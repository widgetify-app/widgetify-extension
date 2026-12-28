# Gifts: card, modal and settings (Gift & Incentive Release 1)

Status: **modal look approved (N1), the other boards waiting for the owner's check**. The code exists (`src/features/gifts/`, `src/services/gifts/`, `src/features/setting/account/rewards/components/gifts-section.tsx`) and is waiting for the owner's visual check. The owner rejected putting gifts in the notification center (concepts A, B and C, kept only in the canvas history) because notifications are sent separately and mixing them gets crowded. The direction the owner asked for:

1. A **small corner card** announces claimable gifts on the new tab. It blocks nothing.
2. A click on it opens a **modal, the way games present rewards**. The modal never opens by itself.
3. Gifts also live in **Settings › «ماموریت‌ها و پاداش»** as a «هدیه‌ها» section above the referral code and the tasks.

The notification center is not touched.

The API is done on the `widgetify-api` branch `feature/gift-incentive-release1`: `GET /v2/gifts` (inbox), `GET /v2/gifts/history`, `POST /v2/gifts/programs/:id/claim`, `POST /v2/gifts/claim-all`. Behaviour: the gifts module README in the API repo.

## Boards

`canvas/project/` holds the canvas (`canvas.json`) and one `.dc.html` per board. The canvas link stays with the owner.

Page «کارت هدیه و مسیر»:

| Board | Shows |
|---|---|
| `K1-Card.dc.html` | The card in its corner, above the bottom bar |
| `K2-CardStates.dc.html` | One gift, two rewards, several gifts, last day reminder, hover, focus; light and dark |
| `K3-Narrow.dc.html` | 500 and 360 px, and the card hidden while the modal is open |
| `M7-Flow.dc.html` | From the card to the claim, and what closing it does |

Page «مودال هدیه» (look approved by the owner on board N1, 2026-12-03; the other boards apply it):

| Board | Shows |
|---|---|
| `N1-Gifts.dc.html` | The modal: mascot panel, three tabs, gift rows, «دریافت همه»; the rows of the other tabs and an opened row |
| `Main.dc.html` (M1) | One gift: no «دریافت همه» |
| `M2-Claim.dc.html` | Claim pending, claimed, permanent Pro (only the coins arrive) |
| `M3-Multiple.dc.html` | The «گرفته‌شده» and «تموم‌شده» tabs |
| `M4-ClaimAll.dc.html` | Claim All pending, a mixed result, the «دوباره» row |
| `M5-Outcomes.dc.html` | The server's answers in the row; loading, error and empty lists |
| `M6-Narrow.dc.html` | A 390 px window: the mascot becomes a banner on top |

Page «تنظیمات · ماموریت‌ها و پاداش»:

| Board | Shows |
|---|---|
| `S1-Tab.dc.html` | The «هدیه‌ها» section on top of the tab, three gift cards, «دریافت همه», the collapsed «هدیه‌های قبلی» |
| `S2-History.dc.html` | A claim in progress, a gift just claimed moving into «هدیه‌های قبلی», the history opened |
| `S3-States.dc.html` | No gifts (section hidden), only earlier gifts, loading, error |
| `S4-ClaimAll.dc.html` | Claim All with a mixed result in the tab |
| `S5-Open.dc.html` | Tapping a gift opens the same modal, the result comes back to the tab |
| `S6-Narrow.dc.html` | A narrow settings window: tab icons in a row, cards stacked |

## Decisions in the boards

- Coins are «ویج‌کوین», Pro is «پرو», like the rest of the extension.
- The gift box is the owner's own picture (512×512 transparent WebP, same pictures in light and dark). Copies are in `assets/`; the product loads them from storage, folder `system`:
  - closed, a gift waiting: `https://cdn.widgetapp.ir/system/gift-closed.webp`
  - open, just claimed: `https://cdn.widgetapp.ir/system/gift-open.webp`
  - grey, can't be claimed any more or an earlier gift: `https://cdn.widgetapp.ir/system/gift-unavailable.webp`
- The coin is the extension's own picture, `ConfigKey.WIG_COIN_ICON` (`wig-icon.png`, copy in `assets/`), not a line icon.
- The modal is 1024×620 (`2xl`). Under 1056 px of window width it becomes one column, 560 px at most, 16 px from each side. More gifts scroll; «دریافت همه» stays at the bottom.
- Tabs: «قابل دریافت» = `AVAILABLE`, «گرفته‌شده» = `CLAIMED`, «تموم‌شده» = `UNAVAILABLE` and `EXPIRED`. A gift claimed or refused while the modal is open stays in its row until the tab changes or the modal closes. The modal has no «بعدا»; closing it is the same.
- The mascot (`assets/mascot-gift.webp`) has its cut edge exactly on the modal's left border and its fingertips touch that border from the inside; nothing sticks out.
- API limits: no image field; `userTitle` 120, `userMessage` 1000 (optional), `instruction.text` 300 with an optional in-app link. `GET /v2/gifts/history` has no `userMessage`. A row shows one title line and two message lines; «بیشتر» opens the rest.
- The owner asked for a theme based modal (2026-12-03). The boards draw the light theme; every colour in the code is a theme token.
- The server decides every claim: the modal and the tab show its answer in place (claimed, limit reached, ended, not available, try later with a retry).
- The gifts section is not behind the verification gate of the «ماموریت‌ها و پاداش» tab; eligibility is the server's.
- With no gifts at all, the section is not shown and the tab looks as today.

## Card rules (owner, 2026-12-02)

- It shows only for gifts the server marks `AVAILABLE`, and has no timer. Nothing shows while gifts load or on an error.
- Right after a sign in it appears 15 seconds after the sign in window is closed.
- A click opens the gift modal, not Settings. The card has no claim button.
- Closing the card or the modal hides it for those gifts. It returns once, in the last 24 hours before the deadline. The gifts stay in Settings.
- A new gift brings the card back.
- The gift card and the mobile promo stack as bubbles (gift in front); see the bubble section below.
- It hides while any modal is open (`use-modal-open`).
- What was closed is remembered on the device only.

## Where the code is

See `src/features/gifts/README.md`. The API spec is in the `widgetify-api` repo.

## Daily gifts (owner decision, 2026-12-03)

A daily gift gives its coins once per Tehran day. The row says «هر روز یک بار» (with an end: «هر روز، تا …»), «گرفتی امروز، فردا دوباره» after a claim, and «ظرفیت امروز پر شد، فردا دوباره» when the limit for today is used up; the card hides it until the next day after a dismissal. No new boards: the wording follows the approved rows.

## Bubble from the bottom bar (approved by the owner, 2026-12-03, built)

Boards K5 to K9: the gift card and the mobile card come out of the bottom bar as a bubble (tail to the logo when the bar is open, to the handle when it is closed). With both, they stack: gift in front, the mobile card behind it showing its title; hover or a press on it opens both. It replaced the bottom corner position and the rule that the two never show together: the mobile card comes forward when the gift card is closed.

## Featured card, the ad (approved by the owner, 2026-12-14, built)

Page «تبلیغ + هدیه» of the canvas. The API design is in the widgetify-api repository; how the code behaves is in `src/features/gifts/README.md`.

| Board | Shows |
|---|---|
| `A1-SponsorCard.dc.html` | The card, with and without a gift |
| `A3-SponsorStates.dc.html` | The gift line while claiming, after a failure, when the gift has run out |
| `A4-SponsorOrder.dc.html` | Order of the bubbles: the ad, then the own gift, then the mobile card |
| `A5-SponsorAfter.dc.html` | After the claim: the ad stays, with the added coins |
| `A6-Timer.dc.html` | The 5 second countdown, then the close button |
| `A7-Journey.dc.html` | What a person sees, from the first day of an account to the next ad |
| `A8-Media.dc.html` | A picture, a GIF or a video |
| `A9-ButtonColor.dc.html` | The site button in the colour chosen for the ad |
| `A10-SponsorStack.dc.html` | With an ad the cards never open together: a press on the peek brings the next one forward |
| `A11-SponsorNoBanner.dc.html` | An ad without a banner: the close button sits beside the advertiser |
| `A12-SponsorRepeat.dc.html` | The same ad seen again: gift already claimed, not claimed yet, ad out of coins (approved by the owner, 2026-12-28) |

«کافه دم» and all sponsored copy on the boards are placeholders.
