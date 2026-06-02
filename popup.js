const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const STORAGE_KEYS = {
  reminders: "reminders",
  skipDates: "skipDates"
};

const form = document.getElementById("reminder-form");
const titleInput = document.getElementById("title");
const urlInput = document.getElementById("url");
const daySelect = document.getElementById("day-of-week");
const timeInput = document.getElementById("time");
const errorMessage = document.getElementById("error-message");
const reminderList = document.getElementById("reminder-list");

let reminders = [];
let skipDates = {};

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function getStorage(keys) {
  return chrome.storage.local.get(keys);
}

function setStorage(values) {
  return chrome.storage.local.set(values);
}

function sendRuntimeMessage(message) {
  return chrome.runtime.sendMessage(message);
}

function setError(message) {
  errorMessage.textContent = message;
}

function normalizeReminder(reminder) {
  return {
    ...reminder,
    dayOfWeek: Number(reminder.dayOfWeek),
    hour: Number(reminder.hour),
    minute: Number(reminder.minute)
  };
}

function formatTime(reminder) {
  return `${String(reminder.hour).padStart(2, "0")}:${String(reminder.minute).padStart(2, "0")}`;
}

function sortReminders(items) {
  return [...items].sort((a, b) => {
    if (a.dayOfWeek !== b.dayOfWeek) {
      return a.dayOfWeek - b.dayOfWeek;
    }

    if (a.hour !== b.hour) {
      return a.hour - b.hour;
    }

    return a.minute - b.minute;
  });
}

function validateForm() {
  const title = titleInput.value.trim();
  const url = urlInput.value.trim();
  const dayOfWeek = daySelect.value;
  const time = timeInput.value;

  if (!title) {
    return "Reminder name is required.";
  }

  if (!url) {
    return "URL is required.";
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    return "URL must start with http:// or https://.";
  }

  if (dayOfWeek === "") {
    return "Day of the week is required.";
  }

  if (!time) {
    return "Time is required.";
  }

  return "";
}

function renderReminders() {
  reminderList.innerHTML = "";

  if (reminders.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.className = "empty-state";
    emptyState.textContent = "No reminders registered.";
    reminderList.append(emptyState);
    return;
  }

  const today = formatLocalDate(new Date());

  for (const reminder of sortReminders(reminders)) {
    const card = document.createElement("article");
    card.className = "reminder-card";

    const title = document.createElement("p");
    title.className = "reminder-title";
    title.textContent = reminder.title;

    const time = document.createElement("p");
    time.className = "reminder-time";
    time.textContent = `${DAYS[reminder.dayOfWeek]} ${formatTime(reminder)}`;

    const url = document.createElement("p");
    url.className = "reminder-url";
    url.textContent = reminder.url;

    const actions = document.createElement("div");
    actions.className = "reminder-actions";

    const skipButton = document.createElement("button");
    skipButton.className = "secondary-button";
    skipButton.type = "button";
    skipButton.textContent = skipDates[reminder.id] === today ? "Skipped today" : "Skip today";
    skipButton.disabled = skipDates[reminder.id] === today;
    skipButton.addEventListener("click", () => skipReminderToday(reminder.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "danger-button";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteReminder(reminder.id));

    actions.append(skipButton, deleteButton);
    card.append(title, time, url, actions);
    reminderList.append(card);
  }
}

async function loadReminders() {
  const data = await getStorage([STORAGE_KEYS.reminders, STORAGE_KEYS.skipDates]);
  reminders = (data.reminders || []).map(normalizeReminder);
  skipDates = data.skipDates || {};
  renderReminders();

  if (reminders.length > 0) {
    await sendRuntimeMessage({ type: "rescheduleAll" });
  }
}

async function addReminder(event) {
  event.preventDefault();
  setError("");

  const validationError = validateForm();
  if (validationError) {
    setError(validationError);
    return;
  }

  const [hour, minute] = timeInput.value.split(":").map(Number);
  const reminder = {
    id: createId(),
    title: titleInput.value.trim(),
    url: urlInput.value.trim(),
    dayOfWeek: Number(daySelect.value),
    hour,
    minute,
    createdAt: new Date().toISOString()
  };

  reminders = [...reminders, reminder];
  await setStorage({ [STORAGE_KEYS.reminders]: reminders });
  const response = await sendRuntimeMessage({ type: "scheduleReminder", reminder });

  if (!response || !response.ok) {
    setError("Reminder was saved, but its alarm could not be scheduled.");
    return;
  }

  form.reset();
  renderReminders();
}

async function skipReminderToday(reminderId) {
  skipDates = {
    ...skipDates,
    [reminderId]: formatLocalDate(new Date())
  };
  await setStorage({ [STORAGE_KEYS.skipDates]: skipDates });
  renderReminders();
}

async function deleteReminder(reminderId) {
  reminders = reminders.filter((reminder) => reminder.id !== reminderId);

  const nextSkipDates = { ...skipDates };
  delete nextSkipDates[reminderId];
  skipDates = nextSkipDates;

  await setStorage({
    [STORAGE_KEYS.reminders]: reminders,
    [STORAGE_KEYS.skipDates]: skipDates
  });

  await sendRuntimeMessage({ type: "clearReminderAlarm", reminderId });
  renderReminders();
}

form.addEventListener("submit", addReminder);
document.addEventListener("DOMContentLoaded", loadReminders);
