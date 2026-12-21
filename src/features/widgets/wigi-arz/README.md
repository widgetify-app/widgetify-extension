# Wigi-arz widget

Live prices of currencies, gold, coins, crypto and services (subscriptions and cloud plans). Two models: a list at 2x3 and one currency at 1x1 (PRO). The list rows are also drawn inside the combo widget.

## Files

| Path | Holds |
|---|---|
| `wigi-arz.widget.tsx` | Entry. Decides whose list to show, sets the frame, gives the menu its summary and «به‌روز کن». `WigiArzComboView` is the list inside the combo widget, under the combo's tabs. |
| `variants/wigi-arz-2x3.tsx` | Header «ویجی ارز» with the update time as info, «به‌روز می‌شه…» beside the title while a refresh runs, and an add button; then the list or the empty state. Inside the combo the title is the combo's tabs and there is no add button. |
| `variants/wigi-arz-1x1.tsx` | One currency, centred like the other 1x1 widgets: `WidgetCenteredHeader` with the flag and the code, then the price, sized to fit, over the unit and the change. «انتخاب ارز» when none is set, «نتونستیم قیمت رو بیاریم» with «دوباره» when the price fails. |
| `components/currency-list.tsx`, `components/sortable-currency-box.tsx` | Drag to reorder. |
| `components/currency-box.tsx` | One row, padded like a task row: icon, code, name, price and change. The drag handle sits outside the row, in the card's margin beside it, and fades in on hover; the list reaches into that margin (`-ms-2.5 ps-2.5`) so its `overflow-x-hidden` does not clip the handle. |
| `components/price-change.tsx` | The change with its arrow and colour: in percent by default, or as an amount when `amount` is given (the list rows and the 1x1 show the amount; the modal header shows the day's percent in a pill). Draws nothing when the percent rounds to zero, so a row never says «۰٪». |
| `components/currency-modal.tsx` | The approved design in `design/currency-chart/`: a header with the icon, the name, the code and, for pro, the range control; the large price with «تومان» or «دلار» and the change as an amount, hidden at zero, that follows the pointer along with the price; the chart from edge to edge with its highest and lowest price above it; the converter as the footer, with a swap button (`currency_converter_swapped`), hidden for services. No close button: the backdrop and Escape close it. Each row keeps its own modal mounted and only toggles it, so it opens and closes with the animation. |
| `components/currency-history.tsx` | The chart section of the modal and `HistoryRangeTabs` (روز، هفته، ماه), which the modal puts in its header. The range lives in the modal. It shows the chart, a skeleton while loading, a retry on failure, or «هنوز داده‌ی کافی برای نمودار جمع نشده» when the server has fewer than two points. Only fetches while the modal is open. |
| `components/price-chart.tsx` | The SVG area chart: a smooth line with a light fill, no gridlines, and five time labels under it, the last one «الان». Moving the pointer over it draws a line and a dot at the nearest point, shows its time over the line and tells the modal (`onActiveChange`) so the header price and change follow it. Always `dir="ltr"`, time runs left to right. |
| `components/counting-number.tsx` | The big price in the modal. When the text changes, only the characters that differ slide one step in the direction of the change (140 ms, through `Motion`, so optimisation mode keeps them still); the others never move. |
| `components/currency-empty.tsx` | The empty list: the coin icon, a line and «افزودن ارز». |
| `wigi-arz-setting.tsx` | Settings: the colour of a price change (top), then choose the currencies. |
| `hooks/use-currency-color-mode.ts` | The colour mode, read from storage key `currencyColorMode` into a small shared store, so every row, the modal and the chart agree and a change shows at once (`saveCurrencyColorMode` writes it; `watchStorage` carries it across tabs). |
| `utils/currency-color-mode.ts` | `normalizeCurrencyColorMode` (anything but `reverse` reads as `normal`) and `getChangeColorClass`. Tested. |
| `hooks/use-currency-price.ts` | One price, cached in storage under `currency:<code>`. |
| `utils/build-price-chart.ts` | Turns `priceHistory` into the chart: sorted points drawn at a rolling average, a curved line and its area, five evenly spaced moments for the time axis, and the change from the first price to the last. Tested. |
| `utils/` | Price, change, the settings options and who owns a list. Tested. |

## Data

- A 2x3 widget placed on the canvas keeps its own list in `meta.currencies`. Without one it shows the shared `currencies` list from `CurrencyProvider`, which the combo widget uses too.
- `ownsCurrencyList` (`utils/owns-currency-list.ts`) decides which list a widget shows and which list the settings edit. The widget and the settings both call it, so they cannot disagree. It checks the widget id as well as the size. The settings used to decide by size alone, and the combo widget is 2x3 too: from the combo, every currency you picked went into the combo's own `meta.currencies`, which nothing reads, and the combo kept showing the shared default of USD, EUR and GRAM.
- The 1x1 model keeps its code in `meta.currencyCode`.
- The header time is the latest reply among the listed currencies, from `useCurrenciesUpdatedAt` in `src/services/currency`.
- Every price request (`getCurrencyByCode` in `src/services/currency`) is sent with `FRESH_REQUEST`. The service worker answers `/currencies` stale-while-revalidate, so an ordinary request got the copy stored by an earlier visit and the new price only on the visit after: a tab opened hours after the last one showed hours old prices until «به‌روز کن» was pressed. The hook still draws the copy kept in storage (`currency:<code>`) first, so the widget does not wait for the network. `src/__tests__/currency-price-fresh.test.ts` keeps it that way.
- «به‌روز کن» calls `useRefreshCurrencies`, which runs the same request again with `staleTime: 0`, past the one minute the page keeps a price.

## Services

The server adds entries of `type: 'service'` to `/currencies/supported-list` for every pegged item in price-track (a base price in dollars times the live rate; see the API's currency README). They are a fourth group in the picker, «☁️ اشتراک و سرویس‌ها», and a fourth filter.

- A service row, the 1x1 and the modal work like a currency: price in toman, the change, the chart. The row's second line ends with the plan's period (` · ماهانه`), and the modal shows it beside the code.
- The converter is hidden for a service: converting a plan to toman is not a conversion.
- The converter tool (`src/features/widgets/tools/components/currency-converter.tsx`) leaves services out of its list.
- An old extension ignores a type it does not know, so it never offers a service.

## History chart

- The day range (`24h`, `FREE_HISTORY_RANGE`) is free for everyone, signed out too; the server skips auth for it. Week and month are Pro only (401 without a token, 403 `VIP_REQUIRED`). `HistoryRangeTabs` shows for everyone and starts on the day for a non-VIP, on the week for a VIP. A non-VIP who picks week or month sees a locked card instead of the chart: «ورود به حساب» (opens the profile) when signed out, «دیدن اشتراک پرو» (opens the VIP settings) otherwise; the button also closes the modal. The card also shows when the server still answers 401 or 403 (`isHistoryLocked`), so a VIP that ended since the profile was cached does not see a broken chart. The query does not run for a locked range.
- Data: `useGetCurrencyHistory` in `src/services/currency` asks `/currencies/<code>?history=24h|7d|30d` and keeps `priceHistory`. The API sends `[]` without `history`, so the list rows never ask for it. The service worker caches each range apart (the key is the full URL).
- Units: history `price` is in the same unit as the API's `price`: rial for currencies and coins, dollars for crypto. The chart shows what the modal shows, so `toDisplayValue` divides rial by 10 and leaves dollars (`getPrice(...).isDollar` decides).
- Colour: follows the colour mode, like `PriceChange`; a range that rounds to 0.0 is neutral.
- Smoothing: the line is drawn at a rolling average over about a twelfth of the points (none under eight points). price-track's history can flip between two prices about 1.6% apart for hours at a time; drawn raw, that was a square wave. The tooltip still shows each point's real price.
- Scale: the price axis is never narrower than 2% of the middle price, centred on the line, so a 1% move reads as a clear step. A wider move keeps its own size. It was 8% for a while because a 2% floor made every flip of the data source fall from the top to the bottom; the rolling average now carries that, and a test keeps a flipping price under a fifth of the height. If the flipping returns on a real coin, raise the floor again.
- Fit: the price range fills the chart height, the lowest price near the bottom and the highest near the top (10 of 120 units kept for the stroke, `CHART_PADDING_Y`), and the line runs from the left edge to the right edge of the modal. Do not add side or vertical margins; the owner wants the line pressed to the borders.
- Pointer: moving over the chart updates the modal's price, change amount and the time over the line; leaving it, changing the range or closing the modal puts the live values back. The change amount is the pointed price minus the first price of the range.
- The server only started recording history on 2026-10-13, so a short range can have one point. One point or none draws nothing and shows the empty line.

## Menu

Settings comes first, with "۶ ارز انتخاب شده" or "ارز: USD" under it, then «به‌روز کن» once there is a price to refresh. The add button in the header opens the same settings.

## Design decisions

- The colour of a change is a setting, one for every wigi-arz view (the lists, the 1x1, the combo, the modal and the chart): «معمولی» paints a rising price red and a falling one green, «معکوس» the other way. «معمولی» is the default, and what the widget did before the setting. The design draws it the other way; this needs the owner's call.
- Dollar priced items say "دلار" under the name instead of the 💲 emoji.
- No fade at the bottom of the list: Tailwind's mask utilities are unprefixed, and Chrome 109 needs `-webkit-mask-image`.
- The 1x1 laid everything against the start edge, which left its other half empty. It is now centred under the shared 1x1 header, and its ⋯ is the header's instead of one floating on glass.
- The drag handle used to appear with `hidden group-hover:grid`, pushing the row's contents aside the moment the pointer arrived. Laid over the row's 8px start padding instead, the 12px grip still covered the edge of the currency icon, so it moved out into the margin.
- The empty list used an illustration. It is now the icon, title, line and button of every other empty list.

## Not checked on screen

The redesigned modal: the header with a long name, the range control in the header, the price row with a long coin price, the chart from edge to edge and its time labels on all three ranges, the locked card signed out and signed in without pro, the skeleton, the failed and the empty states, the tooltip near both edges, touch, the line colour in a light and a dark theme, the converter and its swap button, and a service without the converter.

The rows in the list and in the combo widget, the drag handle fading in and while dragging, the header time and «به‌روز می‌شه…», the 1x1 with a long price at the narrowest 1x1, the 1x1 change amount beside «تومان» for a large one such as a coin, the 1x1 empty and failed states, the empty list.
