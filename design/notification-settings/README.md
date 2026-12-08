# Notification settings tab

A new «اعلان‌ها» tab in the settings dialog, next to «عمومی». It has the same options as the mobile app's notification settings (`widgetify-mobile-v2/src/features/notification-settings`). The extension plays no notification sound.

**Status:** approved by the owner, mood reminder row included, and built in `src/features/setting/notifications/`.

## Board

| File | Shows |
|---|---|
| `board.html` | Where the tab sits, the full tab for a signed in user on Chrome or Edge, and the signed out, loading and error states |

## Notes

- Built from `SettingsGroup`, `SettingRow` and `ToggleSwitch`, in the row language of `settings-general` option A. The mobile gradient push card is not copied.
- The push row moves here from the general tab, which then keeps only lite mode under «رفتار». The `settings-general` board changes with it.
- «روی این مرورگر» holds only the push row, so the group is hidden when signed out and on Firefox. Reminder, occasions and quiet hours are account settings on the server (`/v2/notifications/preferences`, `/v2/notifications/reminders`), so they need a signed in user.
- Quiet hours is on or off only, with the default range 23:00 to 07:00, as on mobile.
- The quiet hours range is the row's muted hint, like every other hint.
- The mobile reminder time picker is not on this board, so the extension only turns the reminder on or off.
- Copy comes from the mobile catalog, and the new lines were approved with the board.
