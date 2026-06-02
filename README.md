# AttendJump

AttendJump is a lightweight Chrome Extension Manifest V3 reminder tool. It opens a registered URL in a new browser tab at a scheduled day of the week and time.

It does not submit attendance, log in to LMS sites, inspect pages, integrate calendars, or use external services.

## Load in Chrome

1. Open Chrome and go to `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this folder: `/Users/toshi/Codex/chrom-extension`.

## Use

1. Open the AttendJump extension popup.
2. Enter a reminder name, URL, day of the week, and time.
3. Click Add reminder.
4. At the scheduled time, AttendJump opens the URL in a new tab.

Use Skip today to skip only the current local date for one reminder. Use Delete to remove a reminder and clear its alarm.

## Manual Tests

### Add Reminder

1. Add a reminder from the popup.
2. Confirm it appears in the list.
3. Close and reopen the popup.
4. Confirm it is still saved.

### Automatic URL Opening

1. Create a reminder for 1 or 2 minutes from now.
2. Wait until the scheduled time.
3. Confirm the URL opens in a new tab.

### Skip Today

1. Create a reminder for 1 or 2 minutes from now.
2. Click Skip today.
3. Confirm the URL does not open at the scheduled time.

### Delete Reminder

1. Delete a reminder.
2. Confirm it disappears from the list.
3. Confirm it does not open at its scheduled time.

### Restore After Chrome Restart

1. Create a reminder.
2. Restart Chrome.
3. Confirm the reminder still appears in the popup.
4. Wait for the scheduled time and confirm the URL opens.
# AttendJump
