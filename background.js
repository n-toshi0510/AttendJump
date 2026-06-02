const ALARM_PREFIX = "attendjump:";
const STORAGE_KEYS = {
  reminders: "reminders",
  skipDates: "skipDates"
};

function alarmNameFor(reminderId) {
  return `${ALARM_PREFIX}${reminderId}`;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateNextScheduledTime(reminder, fromDate = new Date()) {
  const scheduled = new Date(fromDate);
  scheduled.setHours(reminder.hour, reminder.minute, 0, 0);

  const daysUntilTarget = (reminder.dayOfWeek - fromDate.getDay() + 7) % 7;
  scheduled.setDate(fromDate.getDate() + daysUntilTarget);

  if (scheduled.getTime() <= fromDate.getTime()) {
    scheduled.setDate(scheduled.getDate() + 7);
  }

  return scheduled;
}

function getStorage(keys) {
  return chrome.storage.local.get(keys);
}

function scheduleReminder(reminder) {
  const when = calculateNextScheduledTime(reminder).getTime();
  return chrome.alarms.create(alarmNameFor(reminder.id), { when });
}

async function scheduleAllReminders() {
  const { reminders = [] } = await getStorage([STORAGE_KEYS.reminders]);
  await Promise.all(reminders.map((reminder) => scheduleReminder(reminder)));
}

chrome.runtime.onInstalled.addListener(() => {
  scheduleAllReminders();
});

chrome.runtime.onStartup.addListener(() => {
  scheduleAllReminders();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== "string") {
    return false;
  }

  if (message.type === "scheduleReminder") {
    scheduleReminder(message.reminder)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "clearReminderAlarm") {
    chrome.alarms.clear(alarmNameFor(message.reminderId))
      .then((wasCleared) => sendResponse({ ok: true, wasCleared }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "rescheduleAll") {
    scheduleAllReminders()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith(ALARM_PREFIX)) {
    return;
  }

  const reminderId = alarm.name.slice(ALARM_PREFIX.length);
  const {
    reminders = [],
    skipDates = {}
  } = await getStorage([STORAGE_KEYS.reminders, STORAGE_KEYS.skipDates]);

  const reminder = reminders.find((item) => item.id === reminderId);
  if (!reminder) {
    await chrome.alarms.clear(alarm.name);
    return;
  }

  const today = formatLocalDate(new Date());
  if (skipDates[reminderId] !== today) {
    await chrome.tabs.create({ url: reminder.url });
  }

  await scheduleReminder(reminder);
});
