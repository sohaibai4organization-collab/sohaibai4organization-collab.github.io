const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let CITIES = [
  ["New York", "America/New_York"], ["Los Angeles", "America/Los_Angeles"], ["Chicago", "America/Chicago"],
  ["Houston", "America/Chicago"], ["Phoenix", "America/Phoenix"], ["Philadelphia", "America/New_York"],
  ["San Antonio", "America/Chicago"], ["San Diego", "America/Los_Angeles"], ["Dallas", "America/Chicago"],
  ["San Jose", "America/Los_Angeles"], ["Austin", "America/Chicago"], ["Jacksonville", "America/New_York"],
  ["Fort Worth", "America/Chicago"], ["Columbus", "America/New_York"], ["Indianapolis", "America/Indiana/Indianapolis"],
  ["Charlotte", "America/New_York"], ["San Francisco", "America/Los_Angeles"], ["Seattle", "America/Los_Angeles"],
  ["Denver", "America/Denver"], ["Washington, D.C.", "America/New_York"], ["Boston", "America/New_York"],
  ["Nashville", "America/Chicago"], ["Detroit", "America/Detroit"], ["Portland", "America/Los_Angeles"],
  ["Las Vegas", "America/Los_Angeles"],
  ["Karachi", "Asia/Karachi"], ["Lahore", "Asia/Karachi"], ["Islamabad", "Asia/Karachi"],
  ["Rawalpindi", "Asia/Karachi"], ["Faisalabad", "Asia/Karachi"], ["Multan", "Asia/Karachi"],
  ["Peshawar", "Asia/Karachi"],
  ["Toronto", "America/Toronto"], ["Vancouver", "America/Vancouver"], ["Montreal", "America/Toronto"],
  ["Mexico City", "America/Mexico_City"], ["Guadalajara", "America/Mexico_City"], ["Monterrey", "America/Monterrey"],
  ["Sao Paulo", "America/Sao_Paulo"], ["Rio de Janeiro", "America/Sao_Paulo"], ["Brasilia", "America/Sao_Paulo"],
  ["London", "Europe/London"], ["Edinburgh", "Europe/London"], ["Manchester", "Europe/London"],
  ["Paris", "Europe/Paris"], ["Lyon", "Europe/Paris"], ["Marseille", "Europe/Paris"],
  ["Dubai", "Asia/Dubai"], ["Abu Dhabi", "Asia/Dubai"], ["Sharjah", "Asia/Dubai"],
  ["Mumbai", "Asia/Kolkata"], ["New Delhi", "Asia/Kolkata"], ["Bengaluru", "Asia/Kolkata"],
  ["Singapore", "Asia/Singapore"], ["Jurong East", "Asia/Singapore"], ["Woodlands", "Asia/Singapore"],
  ["Tokyo", "Asia/Tokyo"], ["Osaka", "Asia/Tokyo"], ["Kyoto", "Asia/Tokyo"],
  ["Seoul", "Asia/Seoul"], ["Busan", "Asia/Seoul"], ["Incheon", "Asia/Seoul"],
  ["Sydney", "Australia/Sydney"], ["Melbourne", "Australia/Melbourne"], ["Perth", "Australia/Perth"],
  ["Brisbane", "Australia/Brisbane"], ["Adelaide", "Australia/Adelaide"],
  ["Auckland", "Pacific/Auckland"], ["Wellington", "Pacific/Auckland"], ["Christchurch", "Pacific/Auckland"],
  ["Beijing", "Asia/Shanghai"], ["Shanghai", "Asia/Shanghai"], ["Guangzhou", "Asia/Shanghai"],
  ["Berlin", "Europe/Berlin"], ["Munich", "Europe/Berlin"], ["Hamburg", "Europe/Berlin"],
  ["Madrid", "Europe/Madrid"], ["Barcelona", "Europe/Madrid"], ["Valencia", "Europe/Madrid"],
  ["Rome", "Europe/Rome"], ["Milan", "Europe/Rome"], ["Naples", "Europe/Rome"],
  ["Istanbul", "Europe/Istanbul"], ["Ankara", "Europe/Istanbul"], ["Izmir", "Europe/Istanbul"],
  ["Moscow", "Europe/Moscow"], ["Saint Petersburg", "Europe/Moscow"], ["Kazan", "Europe/Moscow"],
  ["Johannesburg", "Africa/Johannesburg"], ["Cape Town", "Africa/Johannesburg"], ["Durban", "Africa/Johannesburg"],
  ["Lagos", "Africa/Lagos"], ["Abuja", "Africa/Lagos"], ["Kano", "Africa/Lagos"],
  ["Cairo", "Africa/Cairo"], ["Alexandria", "Africa/Cairo"], ["Giza", "Africa/Cairo"],
  ["Jakarta", "Asia/Jakarta"], ["Surabaya", "Asia/Jakarta"], ["Bandung", "Asia/Jakarta"],
  ["Bangkok", "Asia/Bangkok"], ["Chiang Mai", "Asia/Bangkok"], ["Phuket", "Asia/Bangkok"],
  ["Kuala Lumpur", "Asia/Kuala_Lumpur"], ["George Town", "Asia/Kuala_Lumpur"], ["Johor Bahru", "Asia/Kuala_Lumpur"],
  ["Riyadh", "Asia/Riyadh"], ["Jeddah", "Asia/Riyadh"], ["Mecca", "Asia/Riyadh"],
  ["Buenos Aires", "America/Argentina/Buenos_Aires"], ["Cordoba", "America/Argentina/Cordoba"], ["Mendoza", "America/Argentina/Mendoza"]
];
const SOUND_PROFILES = {
  classic: { notes: [880, 660, 880, 1046], type: "sine", level: 0.82, interval: 680, duration: 0.42 },
  bright: { notes: [1046, 1318, 1568], type: "triangle", level: 0.78, interval: 620, duration: 0.46 },
  siren: { notes: [520, 920], type: "sawtooth", level: 0.62, interval: 480, duration: 0.42, sweep: true },
  digital: { notes: [1320, 880, 1320, 660], type: "square", level: 0.62, interval: 440, duration: 0.2 },
  pulse: { notes: [880, 880, 1174], type: "square", level: 0.62, interval: 350, duration: 0.19 },
  deep: { notes: [220, 330, 262], type: "triangle", level: 0.88, interval: 980, duration: 0.72 },
  soft: { notes: [587, 784], type: "sine", level: 0.62, interval: 820, duration: 0.5 }
};
const FULLSCREEN_THEME_LABELS = { liquid: "Golden", classic: "Classic", minimal: "Minimal" };
const state = {
  alarms: [], cities: [], settings: {}, focus: {},
  view: "dashboard", editAlarmId: null, alarmRinging: null, focusMode: "work",
  focusRemaining: 1500, focusRunning: false, stopwatchElapsed: 0, stopwatchRunning: false,
  countdownRemaining: 300, countdownInitial: 300, countdownRunning: false, laps: [],
  lastAlarmCheckAt: Date.now()
};
let toastTimer;
let alarmAudio;
let alarmSoundInterval;
let audioContext;
let alarmFormReturnFocus = null;
let pendingMissedAlarms = [];
let clockStateLoaded = false;
let queuedAndroidAlarmNotifications = [];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

async function persist() {
  try {
    await window.clockApp.saveState({
      alarms: state.alarms,
      cities: state.cities,
      settings: state.settings,
      focus: state.focus
    });
  } catch (error) {
    console.error("Could not save clock data:", error);
    showToast("Your changes could not be saved.");
  }
}

function formatClock(date, seconds = true, use24Hour = state.settings.use24Hour) {
  const { base, second, period } = formatClockParts(date, use24Hour);
  return `${base}${seconds ? `:${second}` : ""}${period ? ` ${period}` : ""}`;
}

function formatClockParts(date, use24Hour = state.settings.use24Hour) {
  const parts = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: !use24Hour
  }).formatToParts(date);
  const value = (type) => parts.find((part) => part.type === type)?.value || "";
  return {
    base: `${value("hour")}:${value("minute")}`,
    second: value("second"),
    period: value("dayPeriod")
  };
}

function formatDuration(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = whole % 60;
  const base = hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return base;
}

function updateClock() {
  const now = new Date();
  const { base, second, period } = formatClockParts(now);
  const hero = $("#hero-clock");
  if (hero) {
    hero.innerHTML = `<span class="hero-time-digits">${escapeHTML(base)}${state.settings.seconds ? `<span>:${escapeHTML(second)}</span>` : ""}</span>`;
  }
  const heroPeriod = $("#hero-period");
  if (heroPeriod) {
    heroPeriod.textContent = period.toUpperCase();
    heroPeriod.hidden = !period;
  }
  const date = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(now);
  if ($("#hero-date")) $("#hero-date").textContent = date;
  if ($("#mini-time")) $("#mini-time").textContent = formatClock(now, false);
  if ($("#mini-date")) $("#mini-date").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(now);
  if ($("#numeral-preview-value")) $("#numeral-preview-value").textContent = formatClock(now, Boolean(state.settings.seconds));
  if ($("#numeral-preview-date")) $("#numeral-preview-date").textContent = date;
  if ($("#greeting")) {
    const hour = now.getHours();
    $("#greeting").textContent = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  }
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  if ($("#today-day")) $("#today-day").textContent = String(dayOfYear).padStart(3, "0");
  if ($("#week-number")) $("#week-number").textContent = String(Math.ceil((dayOfYear + start.getDay()) / 7)).padStart(2, "0");
  renderCities();
  checkAlarms(now);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function openView(name) {
  const target = $("#view-" + name) ? name : "dashboard";
  state.view = target;
  $$(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${target}`));
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === target));
  if (target === "alarms") renderAlarms();
  if (target === "world") renderCities();
}

function daysLabel(days) {
  if (!days?.length) return "Once";
  if (days.length === 7) return "Every day";
  if (days.length === 5 && [1, 2, 3, 4, 5].every((day) => days.includes(day))) return "Weekdays";
  if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekends";
  return [...days].sort((a, b) => a - b).map((day) => DAYS[day]).join(", ");
}

function renderAlarms() {
  const list = $("#alarm-list");
  if (!list) return;
  const alarms = [...state.alarms].sort((a, b) => a.time.localeCompare(b.time));
  list.innerHTML = alarms.map((alarm) => `
    <article class="alarm-row glass-panel ${alarm.enabled ? "" : "disabled"}">
      <div class="alarm-time">${escapeHTML(formatAlarmTime(alarm.time))}</div>
      <div class="alarm-info"><strong>${escapeHTML(alarm.label || "Alarm")}</strong><span>${escapeHTML(daysLabel(alarm.days))} · ${escapeHTML(alarm.soundName || soundLabel(alarm.sound))}</span></div>
      <div class="alarm-row-actions">
        <button class="toggle ${alarm.enabled ? "on" : ""}" data-alarm-toggle="${escapeHTML(alarm.id)}" aria-label="Toggle alarm"><span></span></button>
        <button class="small-action" data-alarm-edit="${escapeHTML(alarm.id)}" aria-label="Edit alarm">✎</button>
        <button class="small-action" data-alarm-delete="${escapeHTML(alarm.id)}" aria-label="Delete alarm">×</button>
      </div>
    </article>`).join("");
  $("#alarm-empty").classList.toggle("hidden", alarms.length > 0);
  list.classList.toggle("hidden", alarms.length === 0);
  $("#alarm-count").textContent = String(state.alarms.filter((alarm) => alarm.enabled).length);
  renderNextAlarm();
}

function formatAlarmTime(time) {
  const [hour, minute] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", hour12: !state.settings.use24Hour }).format(new Date(2000, 0, 1, hour, minute));
}

function soundLabel(sound) {
  return ({
    classic: "Classic bells", bright: "Bright chimes", siren: "Rising siren",
    digital: "Digital alert", pulse: "Pulse alarm", deep: "Deep gong", soft: "Soft chime"
  })[sound] || "Classic bells";
}

function getAudioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!audioContext || audioContext.state === "closed") audioContext = new AudioContext();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => console.warn("Audio could not resume:", error));
  }
  return audioContext;
}

function renderNextAlarm() {
  const element = $("#next-alarm");
  if (!element) return;
  const enabled = state.alarms.filter((alarm) => alarm.enabled);
  if (!enabled.length) {
    element.innerHTML = '<div class="empty-inline">No alarms set. Enjoy the quiet.</div>';
    return;
  }
  const now = new Date();
  const next = enabled.map((alarm) => {
    const [hour, minute] = alarm.time.split(":").map(Number);
    let candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
    for (let day = 0; day < 8; day++) {
      const currentDay = candidate.getDay();
      const matches = !alarm.days?.length || alarm.days.includes(currentDay);
      if (matches && candidate > now) break;
      candidate.setDate(candidate.getDate() + 1);
    }
    return { alarm, candidate };
  }).sort((a, b) => a.candidate - b.candidate)[0];
  const dayLabel = next.candidate.toDateString() === now.toDateString() ? "Today" :
    next.candidate.toDateString() === new Date(now.getTime() + 86400000).toDateString() ? "Tomorrow" :
      new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(next.candidate);
  element.innerHTML = `<span class="next-alarm-time">${escapeHTML(formatAlarmTime(next.alarm.time))}</span><span class="next-alarm-details">${escapeHTML(next.alarm.label || "Alarm")}<small>${dayLabel} · ${escapeHTML(daysLabel(next.alarm.days))}</small></span>`;
}

function renderCities() {
  const preview = $("#world-preview");
  const grid = $("#city-grid");
  if (!preview && !grid) return;
  const cities = state.cities.map((city, index) => ({ city, index }))
    .sort((a, b) => Number(Boolean(b.city.favorite)) - Number(Boolean(a.city.favorite)));
  const renderTime = (city) => {
    try {
      const now = new Date();
      const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", hour12: !state.settings.use24Hour, timeZone: city.zone }).format(now);
      const day = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric", timeZone: city.zone }).format(now);
      const date = new Intl.DateTimeFormat("en-US", { timeZone: city.zone, timeZoneName: "short" }).formatToParts(now).find((part) => part.type === "timeZoneName")?.value || "";
      return { time, day, date };
    } catch {
      return { time: "--:--", day: "Timezone unavailable", date: "" };
    }
  };
  if (preview) {
    const cards = cities.slice(0, 3);
    preview.innerHTML = cards.map(({ city }) => {
      const current = renderTime(city);
      return `<div class="world-preview-card"><span>${escapeHTML(city.name)}</span><strong>${escapeHTML(current.time)}</strong><small>${escapeHTML(current.date)}</small></div>`;
    }).join("") || '<div class="empty-inline">Add cities to see the world in sync.</div>';
  }
  if (grid) {
    grid.innerHTML = cities.map(({ city, index }) => {
      const current = renderTime(city);
      return `<article class="city-card glass-panel"><div class="city-card-top"><div><span class="city-name">${escapeHTML(city.name)}</span><span class="city-zone">${escapeHTML(city.country ? `${city.country} · ` : "")}${escapeHTML(city.zone.replaceAll("_", " "))}</span></div><div class="city-card-actions"><span class="city-offset">${escapeHTML(current.date)}</span><button class="small-action city-favorite" data-city-favorite="${index}" aria-label="${city.favorite ? "Remove from" : "Add to"} favorites" aria-pressed="${Boolean(city.favorite)}">${city.favorite ? "★" : "☆"}</button><button class="small-action city-remove" data-city-remove="${index}" aria-label="Remove ${escapeHTML(city.name)}">×</button></div></div><div class="city-time">${escapeHTML(current.time)}</div><div class="city-day">${escapeHTML(current.day)}</div></article>`;
    }).join("");
    if (!cities.length) grid.innerHTML = '<div class="empty-state glass-panel"><h2>Make it a little less local</h2><p class="muted-copy">Add a city to see its time alongside yours.</p><button class="button primary-button" id="empty-add-city">Add a city</button></div>';
    $("#empty-add-city")?.addEventListener("click", showCityForm);
  }
}

function refreshCityOptions(query = "") {
  const needle = query.trim().toLocaleLowerCase();
  const available = CITIES.filter(([name, zone, country, countryCode]) =>
    !state.cities.some((added) => added.name === name && added.zone === zone &&
      (!added.countryCode || added.countryCode === countryCode) && (!added.country || added.country === country))
  ).filter(([name, zone, country]) => !needle ||
    `${name} ${country || ""} ${zone}`.toLocaleLowerCase().includes(needle));
  const groups = new Map();
  for (const city of available) {
    const country = city[2] || "Other";
    if (!groups.has(country)) groups.set(country, []);
    groups.get(country).push(city);
  }
  $("#city-select").innerHTML = [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([country, cities]) =>
    `<optgroup label="${escapeHTML(country)}">${cities.map(([name, zone, _country, countryCode]) =>
      `<option value="${escapeHTML(JSON.stringify([name, zone, country, countryCode]))}">${escapeHTML(name)} · ${escapeHTML(zone)}</option>`
    ).join("")}</optgroup>`
  ).join("") || '<option disabled selected>No matching cities</option>';
  $("#confirm-city").disabled = available.length === 0;
}

function renderAlarmDays(selected = []) {
  $("#alarm-days").innerHTML = DAYS.map((day, index) => {
    const isSelected = selected.includes(index);
    return `<button type="button" class="day-choice ${isSelected ? "selected" : ""}" data-day="${index}" aria-label="${day}" aria-pressed="${isSelected}">${day.slice(0, 2)}</button>`;
  }).join("");
}

function getAlarmTimeParts() {
  const [hourValue, minuteValue] = ($("#alarm-time").value || "07:00").split(":").map(Number);
  return {
    hour: Number.isInteger(hourValue) ? (hourValue + 24) % 24 : 7,
    minute: Number.isInteger(minuteValue) ? Math.min(59, Math.max(0, minuteValue)) : 0
  };
}

function renderAlarmTimePicker() {
  const { hour, minute } = getAlarmTimeParts();
  const use24Hour = Boolean(state.settings.use24Hour);
  const displayHour = use24Hour ? hour : (hour % 12 || 12);
  $("#alarm-hour-display").value = String(displayHour).padStart(2, "0");
  $("#alarm-minute-display").value = String(minute).padStart(2, "0");
  $("#alarm-time-format").textContent = use24Hour ? "24-HOUR" : "12-HOUR";
  $("#alarm-period").hidden = use24Hour;
  const period = hour >= 12 ? "PM" : "AM";
  $("#alarm-period-am").setAttribute("aria-pressed", String(period === "AM"));
  $("#alarm-period-pm").setAttribute("aria-pressed", String(period === "PM"));
}

function setAlarmTime(hour, minute) {
  const totalMinutes = ((hour * 60 + minute) % 1440 + 1440) % 1440;
  $("#alarm-time").value = `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
  renderAlarmTimePicker();
}

function adjustAlarmTime(unit, amount) {
  const { hour, minute } = getAlarmTimeParts();
  // Stepping always moves by one real hour (11 AM -> 12 PM, 11 PM -> 12 AM),
  // regardless of whether the picker is showing 12-hour or 24-hour time.
  setAlarmTime(hour + (unit === "hour" ? amount : 0), minute + (unit === "minute" ? amount : 0));
}

function commitAlarmTimeField(unit) {
  const field = unit === "hour" ? $("#alarm-hour-display") : $("#alarm-minute-display");
  const parsed = Number(field.value);
  const max = unit === "hour" ? (state.settings.use24Hour ? 23 : 12) : 59;
  const min = unit === "hour" && !state.settings.use24Hour ? 1 : 0;
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    renderAlarmTimePicker();
    return;
  }

  const { hour, minute } = getAlarmTimeParts();
  if (unit === "minute") {
    setAlarmTime(hour, parsed);
  } else if (state.settings.use24Hour) {
    setAlarmTime(parsed, minute);
  } else {
    setAlarmTime((hour >= 12 ? 12 : 0) + (parsed % 12), minute);
  }
}

function syncGlassSelect(id) {
  const input = document.getElementById(id);
  const control = document.querySelector(`[data-glass-select="${id}"]`);
  const options = [...control.querySelectorAll("[data-glass-option]")];
  const selected = options.find((option) => option.dataset.value === input.value) || options[0];
  input.value = selected.dataset.value;
  control.querySelector(".glass-select-value").textContent = selected.querySelector("strong").textContent;
  options.forEach((option) => option.setAttribute("aria-selected", String(option === selected)));
}

function closeGlassSelect(control, { restoreFocus = false } = {}) {
  if (!control) return;
  control.classList.remove("open");
  control.querySelector("[data-glass-select-trigger]").setAttribute("aria-expanded", "false");
  control.querySelector(".glass-select-menu").hidden = true;
  if (restoreFocus) control.querySelector("[data-glass-select-trigger]").focus();
}

function openGlassSelect(control, { focusFirst = false } = {}) {
  document.querySelectorAll("#alarm-editor .glass-select.open").forEach((openControl) => closeGlassSelect(openControl));
  control.classList.add("open");
  control.querySelector("[data-glass-select-trigger]").setAttribute("aria-expanded", "true");
  control.querySelector(".glass-select-menu").hidden = false;
  if (focusFirst) control.querySelector("[data-glass-option]").focus();
}

function showAlarmForm(alarm = null) {
  if ($("#alarm-form").classList.contains("hidden")) alarmFormReturnFocus = document.activeElement;
  state.editAlarmId = alarm?.id || null;
  $("#alarm-form-title").textContent = alarm ? "Edit alarm" : "New alarm";
  $("#alarm-submit-label").textContent = alarm ? "Save changes" : "Create alarm";
  $("#alarm-time").value = alarm?.time || "07:00";
  $("#alarm-label").value = alarm?.label || "";
  $("#alarm-sound").value = alarm?.sound || "classic";
  $("#alarm-snooze").value = String(alarm?.snooze || 5);
  renderAlarmTimePicker();
  syncGlassSelect("alarm-sound");
  syncGlassSelect("alarm-snooze");
  renderAlarmDays(alarm?.days || []);
  $("#alarm-form").classList.remove("hidden");
  $("#alarm-hour-display").focus();
}

function hideAlarmForm() {
  document.querySelectorAll("#alarm-editor .glass-select.open").forEach((control) => closeGlassSelect(control));
  $("#alarm-form").classList.add("hidden");
  state.editAlarmId = null;
  if (alarmFormReturnFocus?.isConnected) alarmFormReturnFocus.focus();
  alarmFormReturnFocus = null;
}

function showCityForm() {
  $("#city-add").classList.remove("hidden");
  $("#city-search").focus();
  refreshCityOptions($("#city-search").value);
}

function ringAlarm(alarm, { snoozed = false, missed = false } = {}) {
  state.alarmRinging = alarm;
  $("#ringing-label").textContent = alarm.label || "Alarm";
  const reason = missed ? "Missed while Windows slept" : snoozed ? "Snoozed alarm" : "It's time";
  $("#ringing-time").textContent = `${reason} · ${formatAlarmTime(alarm.time)}`;
  $("#snooze-alarm").textContent = `Snooze ${alarm.snooze || 5} min`;
  $("#alarm-overlay").classList.remove("hidden");
  startAlarmSound(alarm.sound);
  window.clockApp.notifyAlarm(alarm.label).catch((error) => console.error("Could not show alarm notification:", error));
}

function startAlarmSound(sound = "classic") {
  stopAlarmSound();
  try {
    alarmAudio = getAudioContext();
    if (!alarmAudio) return;
    const profile = SOUND_PROFILES[sound] || SOUND_PROFILES.classic;
    const volume = clamp(Number(state.settings.soundVolume ?? 90) / 100, 0.5, 1);
    let note = 0;
    const beep = () => {
      if (!alarmAudio || alarmAudio.state === "closed") return;
      const start = alarmAudio.currentTime;
      const oscillator = alarmAudio.createOscillator();
      const gain = alarmAudio.createGain();
      oscillator.type = profile.type;
      const frequency = profile.notes[note++ % profile.notes.length];
      oscillator.frequency.setValueAtTime(frequency, start);
      if (profile.sweep) oscillator.frequency.linearRampToValueAtTime(frequency * 1.65, start + profile.duration);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(profile.level * volume, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + profile.duration);
      oscillator.connect(gain).connect(alarmAudio.destination);
      oscillator.start(start);
      oscillator.stop(start + profile.duration + 0.02);
    };
    beep();
    alarmSoundInterval = setInterval(beep, profile.interval);
  } catch (error) {
    console.warn("Alarm audio could not start:", error);
  }
}

function previewAlarmSound(sound) {
  const context = getAudioContext();
  if (!context) return showToast("Audio playback is unavailable.");
  const profile = SOUND_PROFILES[sound] || SOUND_PROFILES.classic;
  const volume = clamp(Number(state.settings.soundVolume ?? 90) / 100, 0.5, 1);
  profile.notes.forEach((frequency, index) => {
    const start = context.currentTime + index * Math.max(0.24, profile.interval / 1000);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = profile.type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (profile.sweep) oscillator.frequency.linearRampToValueAtTime(frequency * 1.65, start + profile.duration);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(profile.level * volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, start + profile.duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + profile.duration + 0.02);
  });
}

function stopAlarmSound() {
  clearInterval(alarmSoundInterval);
  alarmSoundInterval = null;
  alarmAudio = null;
}

function localDateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function findMissedAlarm(alarm, from, to) {
  if (alarm.snoozedUntil) {
    return alarm.snoozedUntil > from.getTime() && alarm.snoozedUntil <= to.getTime()
      ? { snoozed: true }
      : null;
  }
  const [hour, minute] = alarm.time.split(":").map(Number);
  const day = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const lastDay = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (day <= lastDay) {
    const dateKey = localDateKey(day);
    const matchesDay = !alarm.days?.length || alarm.days.includes(day.getDay());
    const occurrence = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
    if (matchesDay && occurrence > from && occurrence <= to && alarm.lastFired !== dateKey) {
      return { dateKey };
    }
    day.setDate(day.getDate() + 1);
  }
  return null;
}

function showNextMissedAlarm() {
  if (state.alarmRinging || !pendingMissedAlarms.length) return;
  const missed = pendingMissedAlarms.shift();
  ringAlarm(missed.alarm, { missed: true, snoozed: missed.snoozed });
}

function finishAlarm() {
  $("#alarm-overlay").classList.add("hidden");
  stopAlarmSound();
  state.alarmRinging = null;
  if (pendingMissedAlarms.length) setTimeout(showNextMissedAlarm, 250);
}

function checkAlarms(now, resumed = false) {
  const previous = new Date(state.lastAlarmCheckAt || now.getTime());
  const elapsed = now.getTime() - previous.getTime();
  state.lastAlarmCheckAt = now.getTime();
  if (resumed || elapsed > 15000) {
    const missed = [];
    for (const alarm of state.alarms) {
      if (!alarm.enabled && !alarm.snoozedUntil) continue;
      const occurrence = findMissedAlarm(alarm, previous, now);
      if (!occurrence) continue;
      if (occurrence.snoozed) alarm.snoozedUntil = null;
      else {
        alarm.lastFired = occurrence.dateKey;
        if (!alarm.days?.length) alarm.enabled = false;
      }
      missed.push({ alarm, snoozed: occurrence.snoozed });
    }
    if (missed.length) {
      persist();
      renderAlarms();
      if (state.settings.missedAlarmBehavior === "skip") {
        showToast(`${missed.length} missed alarm${missed.length === 1 ? "" : "s"} skipped.`);
      } else {
        pendingMissedAlarms.push(...missed);
        showNextMissedAlarm();
      }
    }
    return;
  }

  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const date = localDateKey(now);
  for (const alarm of state.alarms) {
    if (alarm.snoozedUntil && now.getTime() >= alarm.snoozedUntil) {
      alarm.snoozedUntil = null;
      persist();
      ringAlarm(alarm, { snoozed: true });
      return;
    }
    if (!alarm.enabled) continue;
    if (alarm.time !== time || alarm.lastFired === date || (alarm.days?.length && !alarm.days.includes(now.getDay()))) continue;
    alarm.lastFired = date;
    alarm.snoozedUntil = null;
    if (!alarm.days?.length) alarm.enabled = false;
    persist();
    renderAlarms();
    ringAlarm(alarm);
    return;
  }
}

function applySettings() {
  const fullscreenStyle = state.settings.fullscreenStyle || "liquid";
  document.documentElement.style.setProperty("--accent", state.settings.accent);
  document.documentElement.style.setProperty("--font", `"${state.settings.font}", "DM Sans", "Segoe UI", sans-serif`);
  document.body.dataset.background = state.settings.background;
  document.body.dataset.fullscreenStyle = fullscreenStyle;
  document.body.dataset.numerals = state.settings.numeralStyle || "fluid";
  if ($("#accent-color")) $("#accent-color").value = state.settings.accent;
  if ($("#clock-font")) $("#clock-font").value = state.settings.font;
  if ($("#numeral-style")) $("#numeral-style").value = state.settings.numeralStyle || "fluid";
  if ($("#time-format")) $("#time-format").value = state.settings.use24Hour ? "24" : "12";
  if ($("#show-seconds")) $("#show-seconds").value = state.settings.seconds ? "yes" : "no";
  if ($("#startup-view")) $("#startup-view").value = state.settings.startupView || "dashboard";
  if ($("#fullscreen-style")) $("#fullscreen-style").value = fullscreenStyle;
  if ($("#fullscreen-theme-button")) {
    const label = FULLSCREEN_THEME_LABELS[fullscreenStyle] || FULLSCREEN_THEME_LABELS.liquid;
    $("#fullscreen-theme-button").textContent = `Theme · ${label}`;
    $("#fullscreen-theme-button").setAttribute("aria-label", `Change fullscreen theme. Current theme: ${label}`);
  }
  if ($("#startup-login")) $("#startup-login").checked = Boolean(state.settings.startupAtLogin);
  if ($("#missed-alarm-behavior")) $("#missed-alarm-behavior").value = state.settings.missedAlarmBehavior || "ring";
  if ($("#sound-volume")) {
    $("#sound-volume").value = state.settings.soundVolume;
    $("#sound-volume-value").textContent = `${state.settings.soundVolume}%`;
  }
  $$(".background-choice").forEach((button) => button.classList.toggle("selected", button.dataset.background === state.settings.background));
}

function playCue({ urgent = false } = {}) {
  try {
    const context = getAudioContext();
    if (!context) return;
    const notes = urgent ? [784, 988, 1174, 1568, 1174, 1568, 1760, 1568, 1174, 1568, 1760, 2093] : [660, 880];
    const volume = clamp(Number(state.settings.soundVolume ?? 90) / 100, 0.5, 1);
    const interval = urgent ? 0.22 : 0.16;
    const duration = urgent ? 0.28 : 0.34;
    const level = (urgent ? 0.82 : 0.62) * volume;
    notes.forEach((frequency, index) => {
      const start = context.currentTime + index * interval;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = urgent ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    });
  } catch (error) {
    console.warn("Timer sound could not play:", error);
  }
}

function updateFocusDisplay() {
  $("#focus-clock").textContent = formatDuration(state.focusRemaining);
  const total = (state.focusMode === "work" ? state.focus.workMinutes : state.focus.breakMinutes) * 60;
  const progress = total ? (1 - state.focusRemaining / total) * 100 : 0;
  $("#focus-ring").style.setProperty("--progress", `${progress}%`);
  $("#focus-label").textContent = state.focusMode === "work" ? "TIME TO FOCUS" : "TIME TO RESET";
  $("#focus-cycle").textContent = state.focusMode === "work" ? "Your next small win starts here" : "Step away. You earned this.";
  $("#focus-toggle").textContent = state.focusRunning ? "Pause session" : state.focusMode === "work" ? "Start focus" : "Start break";
  $("#session-count").textContent = String(state.focus.sessions);
  $$(".focus-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === state.focusMode));
}

function setFocusMode(mode) {
  state.focusMode = mode;
  state.focusRunning = false;
  state.focusRemaining = (mode === "work" ? state.focus.workMinutes : state.focus.breakMinutes) * 60;
  updateFocusDisplay();
}

function toggleFocus() {
  if (!state.focusRunning) getAudioContext();
  state.focusRunning = !state.focusRunning;
  updateFocusDisplay();
}

function updateStopwatch() {
  const elapsed = state.stopwatchElapsed + (state.stopwatchRunning ? (performance.now() - state.stopwatchStarted) / 1000 : 0);
  const whole = Math.floor(elapsed);
  const hundredths = String(Math.floor((elapsed % 1) * 100)).padStart(2, "0");
  $("#stopwatch-clock").innerHTML = `${formatDuration(whole)}<span>.${hundredths}</span>`;
}

function updateFloatingStopwatch() {
  const elapsed = state.stopwatchElapsed + (state.stopwatchRunning ? (performance.now() - state.stopwatchStarted) / 1000 : 0);
  const whole = Math.floor(elapsed);
  const hundredths = String(Math.floor((elapsed % 1) * 100)).padStart(2, "0");
  $("#mini-stopwatch-time").innerHTML = `${escapeHTML(formatDuration(whole))}<span>.${hundredths}</span>`;
  $("#mini-stopwatch-toggle").textContent = state.stopwatchRunning ? "Pause" : "Start";
}

function updateFloatingCountdownDisplay() {
  $("#mini-countdown-time").textContent = formatDuration(state.countdownRemaining);
  $("#mini-countdown-toggle").textContent = state.countdownRunning ? "Pause" : state.countdownRemaining ? "Start" : "Again";
  $("#mini-countdown-minutes").disabled = state.countdownRunning;
  $("#mini-countdown-seconds").disabled = state.countdownRunning;
}

function setFloatingCountdownFromInputs() {
  const minutes = clamp(Number($("#mini-countdown-minutes").value) || 0, 0, 999);
  const seconds = clamp(Number($("#mini-countdown-seconds").value) || 0, 0, 59);
  $("#mini-countdown-minutes").value = String(minutes);
  $("#mini-countdown-seconds").value = String(seconds);
  state.countdownInitial = minutes * 60 + seconds;
  state.countdownRemaining = state.countdownInitial;
  updateFloatingCountdownDisplay();
}

function setFloatingMode(mode) {
  $$("#mini-clock [data-mini-mode]").forEach((button) => {
    const active = button.dataset.miniMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  $$("#mini-clock [data-mini-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.miniPanel !== mode;
  });
  if (mode === "stopwatch") updateFloatingStopwatch();
  if (mode === "countdown") updateFloatingCountdownDisplay();
}

function updateCountdownDisplay() {
  $("#countdown-clock").textContent = formatDuration(state.countdownRemaining);
  $("#countdown-toggle").textContent = state.countdownRunning ? "Pause countdown" : state.countdownRemaining ? "Start countdown" : "Start again";
}

function requestWeather() {
  if (!navigator.geolocation) {
    showToast("Location is unavailable on this device.");
    return;
  }
  $("#weather-value").textContent = "Finding your forecast...";
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const params = new URLSearchParams({
        latitude: coords.latitude, longitude: coords.longitude,
        current: "temperature_2m,weather_code", timezone: "auto"
      });
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error(`Forecast request failed (${response.status}).`);
      const data = await response.json();
      const current = data.current;
      const code = current.weather_code;
      const description = code === 0 ? "Clear sky" : code <= 3 ? "Partly cloudy" : code <= 48 ? "Foggy" : code <= 67 ? "Rain nearby" : code <= 77 ? "Snow nearby" : code <= 82 ? "Showers" : code <= 86 ? "Snow showers" : "Thunderstorms";
      $("#weather-value").textContent = `${Math.round(current.temperature_2m)}° · ${description}`;
      $("#weather-place").textContent = "Local forecast · Open-Meteo";
      $(".weather-icon").textContent = code === 0 ? "☀" : code <= 3 ? "◐" : code >= 95 ? "ϟ" : "☁";
      showToast("Local weather updated.");
    } catch (error) {
      console.error("Could not load weather:", error);
      $("#weather-value").textContent = "Forecast unavailable";
      $("#weather-place").textContent = "Check your internet connection";
      showToast("Could not load weather right now.");
    }
  }, (error) => {
    $("#weather-value").textContent = "Location not shared";
    $("#weather-place").textContent = "Allow location access to see weather";
    showToast(error.code === error.PERMISSION_DENIED ? "Location access was not allowed." : "Could not determine your location.");
  }, { timeout: 10000, maximumAge: 600000 });
}

function initialize() {
  const query = new URLSearchParams(location.search);
  if (query.get("mode") === "floating") {
    document.body.classList.add("floating-mode");
    $("#mini-fullscreen").addEventListener("click", () => window.clockApp.toggleFullscreen());
    $("#mini-close").addEventListener("click", () => window.clockApp.closeWindow());
    $("#mini-clock").addEventListener("dblclick", (event) => {
      if (!event.target.closest("button, input")) window.clockApp.toggleFullscreen();
    });
    $("#mini-clock").addEventListener("click", (event) => {
      const modeButton = event.target.closest("[data-mini-mode]");
      if (modeButton) setFloatingMode(modeButton.dataset.miniMode);
    });
    $("#mini-stopwatch-toggle").addEventListener("click", () => {
      if (state.stopwatchRunning) {
        state.stopwatchElapsed += (performance.now() - state.stopwatchStarted) / 1000;
        state.stopwatchRunning = false;
      } else {
        state.stopwatchStarted = performance.now();
        state.stopwatchRunning = true;
      }
      updateFloatingStopwatch();
    });
    $("#mini-stopwatch-reset").addEventListener("click", () => {
      state.stopwatchRunning = false;
      state.stopwatchElapsed = 0;
      updateFloatingStopwatch();
    });
    $("#mini-countdown-toggle").addEventListener("click", () => {
      if (state.countdownRunning) {
        state.countdownRunning = false;
      } else {
        if (!state.countdownRemaining) setFloatingCountdownFromInputs();
        if (!state.countdownRemaining) return showToast("Set a duration first.");
        getAudioContext();
        state.countdownRunning = true;
      }
      updateFloatingCountdownDisplay();
    });
    $("#mini-countdown-reset").addEventListener("click", () => {
      state.countdownRunning = false;
      setFloatingCountdownFromInputs();
    });
    ["mini-countdown-minutes", "mini-countdown-seconds"].forEach((id) => {
      document.getElementById(id).addEventListener("change", setFloatingCountdownFromInputs);
    });
    window.clockApp.loadState().then((saved) => {
      state.settings = {
        accent: "#48a2ff", background: "aurora", font: "Inter",
        numeralStyle: "fluid", use24Hour: false, seconds: true, sound: "classic", soundVolume: 90,
        ...saved.settings
      };
      applySettings();
      updateClock();
    });
    window.clockApp.onFullscreenChange((active) => {
      document.body.classList.toggle("fullscreen", active);
      $("#mini-fullscreen").textContent = active ? "Windowed" : "Fullscreen";
      $("#mini-fullscreen").setAttribute("aria-label", active ? "Exit floating fullscreen" : "Enter floating fullscreen");
    });
    updateClock();
    updateFloatingStopwatch();
    updateFloatingCountdownDisplay();
    setInterval(updateClock, 1000);
    setInterval(() => {
      if (state.stopwatchRunning) updateFloatingStopwatch();
    }, 50);
    setInterval(() => {
      if (!state.countdownRunning) return;
      state.countdownRemaining = Math.max(0, state.countdownRemaining - 1);
      if (!state.countdownRemaining) {
        state.countdownRunning = false;
        playCue({ urgent: true });
        showToast("Countdown complete.");
      }
      updateFloatingCountdownDisplay();
    }, 1000);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        window.clockApp.fullscreenState().then((active) => {
          if (active) window.clockApp.toggleFullscreen();
        });
      }
    });
    return;
  }
  document.body.append($("#alarm-form"));
  window.clockApp.onFullscreenChange((active) => document.body.classList.toggle("fullscreen", active));
  window.addEventListener("clock:alarm-permission-denied", () =>
    showToast("Allow notifications in Android settings so alarms can ring.")
  );
  window.addEventListener("clock:alarm-exact-warning", () =>
    showToast("Android may delay alarms until exact alarm access is enabled.")
  );
  window.addEventListener("clock:alarm-scheduling-error", () =>
    showToast("Android could not schedule alarms. Check notification permissions.")
  );
  window.addEventListener("clock:alarm-notification-opened", (event) => {
    if (!clockStateLoaded) {
      queuedAndroidAlarmNotifications.push(event.detail);
      return;
    }
    handleAndroidAlarmNotification(event.detail);
  });
  if (query.get("mode") === "alarm") {
    document.body.classList.add("alarm-mode");
  }

  Promise.all([window.clockApp.loadState(), window.clockApp.loadCityCatalog()]).then(([saved, cityCatalog]) => {
    state.alarms = Array.isArray(saved.alarms) ? saved.alarms : [];
    state.cities = Array.isArray(saved.cities) ? saved.cities : [];
    CITIES = cityCatalog;
    state.cities = state.cities.map((city) => {
      const match = CITIES.find(([name, zone]) => name === city.name && zone === city.zone);
      return match ? { ...city, country: city.country || match[2], countryCode: city.countryCode || match[3] } : city;
    });
    state.settings = {
      accent: "#48a2ff", background: "aurora", font: "Inter", numeralStyle: "fluid", use24Hour: false, seconds: true,
      sound: "classic", soundVolume: 90, startupAtLogin: false, missedAlarmBehavior: "ring",
      startupView: "dashboard", fullscreenStyle: "liquid", ...saved.settings
    };
    state.focus = { workMinutes: 25, breakMinutes: 5, sessions: 0, ...saved.focus };
    state.focusRemaining = state.focus.workMinutes * 60;
    state.lastAlarmCheckAt = Date.now();
    clockStateLoaded = true;
    $("#work-minutes").value = state.focus.workMinutes;
    $("#break-minutes").value = state.focus.breakMinutes;
    applySettings();
    renderAlarmDays();
    renderAlarms();
    renderCities();
    updateFocusDisplay();
    refreshCityOptions();
    openView(state.settings.startupView);
    window.clockApp.onSystemResume(() => checkAlarms(new Date(), true));
    queuedAndroidAlarmNotifications.splice(0).forEach(handleAndroidAlarmNotification);
  }).catch((error) => {
    console.error("Could not load clock data:", error);
    showToast("Saved data could not be loaded.");
  });

  $$(".nav-item").forEach((button) => button.addEventListener("click", () => openView(button.dataset.view)));
  $$("[data-open-view]").forEach((button) => button.addEventListener("click", () => openView(button.dataset.openView)));
  $("#focus-quick-start").addEventListener("click", () => {
    openView("focus");
    if (!state.focusRunning) toggleFocus();
  });
  $("#fullscreen-button").addEventListener("click", async () => {
    const active = await window.clockApp.toggleFullscreen();
    document.body.classList.toggle("fullscreen", active);
  });
  $("#fullscreen-theme-button").addEventListener("click", async () => {
    const styles = Object.keys(FULLSCREEN_THEME_LABELS);
    const current = styles.indexOf(state.settings.fullscreenStyle || "liquid");
    state.settings.fullscreenStyle = styles[(current + 1) % styles.length];
    applySettings();
    await persist();
  });
  $("#settings-fullscreen").addEventListener("click", () => $("#fullscreen-button").click());
  $("#floating-button").addEventListener("click", () => window.clockApp.toggleFloating().then((opened) => showToast(opened ? "Floating clock opened." : "Floating clock closed.")));
  $("#settings-floating").addEventListener("click", () => $("#floating-button").click());
  $("#minimize-window").addEventListener("click", () => window.clockApp.minimizeWindow());
  $("#maximize-window").addEventListener("click", () => window.clockApp.maximizeWindow());
  $("#close-window").addEventListener("click", () => window.clockApp.closeWindow());
  $("#clock-format").addEventListener("click", async () => {
    state.settings.use24Hour = !state.settings.use24Hour;
    applySettings();
    if (!$("#alarm-form").classList.contains("hidden")) renderAlarmTimePicker();
    updateClock();
    renderAlarms();
    await persist();
    showToast(state.settings.use24Hour ? "24-hour time" : "12-hour time");
  });
  $("#weather-button").addEventListener("click", requestWeather);

  $("#add-alarm-button").addEventListener("click", () => showAlarmForm());
  $("#empty-add-alarm").addEventListener("click", () => showAlarmForm());
  $("#cancel-alarm").addEventListener("click", hideAlarmForm);
  $("#cancel-alarm-secondary").addEventListener("click", hideAlarmForm);
  $("#alarm-time-picker").addEventListener("click", (event) => {
    const stepper = event.target.closest("[data-time-step]");
    if (stepper) {
      adjustAlarmTime(stepper.dataset.timeStep, Number(stepper.dataset.step));
      return;
    }
    const periodButton = event.target.closest("[data-period]");
    if (periodButton) {
      const { hour, minute } = getAlarmTimeParts();
      const hour12 = hour % 12 || 12;
      setAlarmTime((periodButton.dataset.period === "PM" ? 12 : 0) + (hour12 % 12), minute);
    }
  });
  [["alarm-hour-display", "hour"], ["alarm-minute-display", "minute"]].forEach(([id, unit]) => {
    const field = document.getElementById(id);
    field.addEventListener("focus", () => field.select());
    field.addEventListener("input", () => {
      field.value = field.value.replace(/\D/g, "").slice(0, 2);
    });
    field.addEventListener("change", () => commitAlarmTimeField(unit));
    field.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        adjustAlarmTime(unit, event.key === "ArrowUp" ? 1 : -1);
        field.select();
      } else if (event.key === "Enter") {
        event.preventDefault();
        commitAlarmTimeField(unit);
      }
    });
  });
  $("#alarm-form").addEventListener("click", (event) => {
    if (event.target === $("#alarm-form")) {
      hideAlarmForm();
      return;
    }
    const trigger = event.target.closest("[data-glass-select-trigger]");
    if (trigger) {
      const control = trigger.closest("[data-glass-select]");
      if (control.classList.contains("open")) closeGlassSelect(control);
      else openGlassSelect(control);
      return;
    }
    const option = event.target.closest("[data-glass-option]");
    if (option) {
      const control = option.closest("[data-glass-select]");
      document.getElementById(control.dataset.glassSelect).value = option.dataset.value;
      syncGlassSelect(control.dataset.glassSelect);
      closeGlassSelect(control, { restoreFocus: true });
      return;
    }
    if (!event.target.closest("[data-glass-select]")) {
      document.querySelectorAll("#alarm-editor .glass-select.open").forEach((control) => closeGlassSelect(control));
    }
  });
  $("#alarm-days").addEventListener("click", (event) => {
    const button = event.target.closest("[data-day]");
    if (button) {
      const selected = button.classList.toggle("selected");
      button.setAttribute("aria-pressed", String(selected));
    }
  });
  $("#alarm-editor").addEventListener("submit", async (event) => {
    event.preventDefault();
    const existing = state.alarms.find((alarm) => alarm.id === state.editAlarmId);
    const alarm = {
      id: existing?.id || crypto.randomUUID(),
      time: $("#alarm-time").value,
      label: $("#alarm-label").value.trim() || "Alarm",
      sound: $("#alarm-sound").value,
      soundName: soundLabel($("#alarm-sound").value),
      snooze: Number($("#alarm-snooze").value),
      days: $$("#alarm-days .selected").map((day) => Number(day.dataset.day)),
      enabled: existing?.enabled ?? true,
      lastFired: existing?.lastFired || null,
      snoozedUntil: null
    };
    if (existing) state.alarms = state.alarms.map((item) => item.id === existing.id ? alarm : item);
    else state.alarms.push(alarm);
    await persist();
    renderAlarms();
    hideAlarmForm();
    showToast(existing ? "Alarm updated." : "Alarm set.");
  });
  $("#alarm-list").addEventListener("click", async (event) => {
    const toggle = event.target.closest("[data-alarm-toggle]");
    const edit = event.target.closest("[data-alarm-edit]");
    const remove = event.target.closest("[data-alarm-delete]");
    if (toggle) {
      const alarm = state.alarms.find((item) => item.id === toggle.dataset.alarmToggle);
      if (alarm) alarm.enabled = !alarm.enabled;
      await persist(); renderAlarms();
    } else if (edit) {
      const alarm = state.alarms.find((item) => item.id === edit.dataset.alarmEdit);
      if (alarm) showAlarmForm(alarm);
    } else if (remove) {
      state.alarms = state.alarms.filter((item) => item.id !== remove.dataset.alarmDelete);
      await persist(); renderAlarms(); showToast("Alarm deleted.");
    }
  });

  $("#add-city-button").addEventListener("click", showCityForm);
  $("#cancel-city").addEventListener("click", () => {
    $("#city-add").classList.add("hidden");
    $("#city-search").value = "";
    refreshCityOptions();
  });
  $("#city-search").addEventListener("input", (event) => refreshCityOptions(event.target.value));
  $("#confirm-city").addEventListener("click", async () => {
    const selection = $("#city-select").value;
    const city = CITIES.find(([name, zone, country, countryCode]) =>
      JSON.stringify([name, zone, country, countryCode]) === selection
    );
    if (!city) return;
    state.cities.push({ name: city[0], zone: city[1], country: city[2], countryCode: city[3] });
    await persist();
    renderCities();
    refreshCityOptions($("#city-search").value);
    $("#city-add").classList.add("hidden");
    showToast(`${city[0]} added.`);
  });
  $("#city-grid").addEventListener("click", async (event) => {
    const favorite = event.target.closest("[data-city-favorite]");
    const remove = event.target.closest("[data-city-remove]");
    if (favorite) {
      const city = state.cities[Number(favorite.dataset.cityFavorite)];
      if (city) city.favorite = !city.favorite;
      await persist();
      renderCities();
      return;
    }
    if (!remove) return;
    state.cities.splice(Number(remove.dataset.cityRemove), 1);
    await persist(); renderCities();
    refreshCityOptions($("#city-search").value);
  });

  $$(".focus-tab").forEach((tab) => tab.addEventListener("click", () => setFocusMode(tab.dataset.mode)));
  $("#focus-toggle").addEventListener("click", toggleFocus);
  $("#focus-reset").addEventListener("click", () => setFocusMode(state.focusMode));
  $("#save-focus-settings").addEventListener("click", async () => {
    state.focus.workMinutes = clamp(Number($("#work-minutes").value) || 25, 1, 180);
    state.focus.breakMinutes = clamp(Number($("#break-minutes").value) || 5, 1, 60);
    $("#work-minutes").value = state.focus.workMinutes;
    $("#break-minutes").value = state.focus.breakMinutes;
    await persist(); setFocusMode(state.focusMode); showToast("Focus timer updated.");
  });

  $("#stopwatch-toggle").addEventListener("click", () => {
    if (state.stopwatchRunning) {
      state.stopwatchElapsed += (performance.now() - state.stopwatchStarted) / 1000;
      state.stopwatchRunning = false;
    } else {
      state.stopwatchStarted = performance.now();
      state.stopwatchRunning = true;
    }
    $("#stopwatch-toggle").textContent = state.stopwatchRunning ? "Pause" : "Start";
  });
  $("#stopwatch-reset").addEventListener("click", () => {
    state.stopwatchRunning = false; state.stopwatchElapsed = 0; state.laps = [];
    $("#stopwatch-toggle").textContent = "Start"; $("#lap-list").innerHTML = ""; updateStopwatch();
  });
  $("#stopwatch-lap").addEventListener("click", () => {
    if (!state.stopwatchRunning) return;
    const elapsed = state.stopwatchElapsed + (performance.now() - state.stopwatchStarted) / 1000;
    state.laps.unshift(elapsed);
    $("#lap-list").innerHTML = state.laps.map((lap, index) => `<div class="lap-row"><span>Lap ${state.laps.length - index}</span><span>${formatDuration(lap)}.${String(Math.floor((lap % 1) * 100)).padStart(2, "0")}</span></div>`).join("");
  });

  const setCountdownFromInputs = () => {
    const minutes = clamp(Number($("#countdown-minutes").value) || 0, 0, 999);
    const seconds = clamp(Number($("#countdown-seconds").value) || 0, 0, 59);
    state.countdownInitial = minutes * 60 + seconds;
    state.countdownRemaining = state.countdownInitial;
    updateCountdownDisplay();
  };
  $("#countdown-minutes").addEventListener("change", setCountdownFromInputs);
  $("#countdown-seconds").addEventListener("change", setCountdownFromInputs);
  $("#countdown-toggle").addEventListener("click", () => {
    if (!state.countdownRemaining && !state.countdownRunning) setCountdownFromInputs();
    if (!state.countdownRemaining) return showToast("Set a duration first.");
    if (!state.countdownRunning) getAudioContext();
    state.countdownRunning = !state.countdownRunning;
    updateCountdownDisplay();
  });
  $("#countdown-reset").addEventListener("click", () => {
    state.countdownRunning = false; setCountdownFromInputs();
  });

  $("#accent-color").addEventListener("input", async (event) => {
    state.settings.accent = event.target.value; applySettings(); await persist();
  });
  $("#clock-font").addEventListener("change", async (event) => {
    state.settings.font = event.target.value; applySettings(); await persist();
  });
  $("#numeral-style").addEventListener("change", async (event) => {
    state.settings.numeralStyle = event.target.value;
    applySettings();
    await persist();
  });
  $("#time-format").addEventListener("change", async (event) => {
    state.settings.use24Hour = event.target.value === "24"; applySettings();
    if (!$("#alarm-form").classList.contains("hidden")) renderAlarmTimePicker();
    updateClock(); renderAlarms(); await persist();
  });
  $("#show-seconds").addEventListener("change", async (event) => {
    state.settings.seconds = event.target.value === "yes"; updateClock(); await persist();
  });
  $("#sound-volume").addEventListener("input", async (event) => {
    state.settings.soundVolume = Number(event.target.value);
    $("#sound-volume-value").textContent = `${state.settings.soundVolume}%`;
    await persist();
  });
  $("#preview-alarm-sound").addEventListener("click", () => previewAlarmSound($("#alarm-sound").value));
  $("#test-alert-sound").addEventListener("click", () => previewAlarmSound($("#alarm-sound").value || state.settings.sound));
  $("#startup-view").addEventListener("change", async (event) => {
    state.settings.startupView = event.target.value;
    await persist();
    showToast("Startup page saved.");
  });
  $("#fullscreen-style").addEventListener("change", async (event) => {
    state.settings.fullscreenStyle = event.target.value;
    applySettings();
    await persist();
  });
  $("#missed-alarm-behavior").addEventListener("change", async (event) => {
    state.settings.missedAlarmBehavior = event.target.value;
    await persist();
  });
  $("#startup-login").addEventListener("change", async (event) => {
    const enabled = event.target.checked;
    try {
      const actual = await window.clockApp.setLaunchAtLogin(enabled);
      if (actual !== enabled) throw new Error("Windows did not apply the startup preference.");
      state.settings.startupAtLogin = enabled;
      await persist();
      showToast(enabled ? "Clock will start when you sign in." : "Launch at sign-in turned off.");
    } catch (error) {
      console.error("Could not update launch-at-login setting:", error);
      event.target.checked = Boolean(state.settings.startupAtLogin);
      showToast("Could not change the launch-at-sign-in setting.");
    }
  });
  $$(".background-choice").forEach((button) => button.addEventListener("click", async () => {
    state.settings.background = button.dataset.background; applySettings(); await persist();
  }));
  $("#shortcuts-button").addEventListener("click", () => $("#shortcuts-overlay").classList.remove("hidden"));
  $("#close-shortcuts").addEventListener("click", () => $("#shortcuts-overlay").classList.add("hidden"));
  $("#shortcuts-overlay").addEventListener("click", (event) => {
    if (event.target === $("#shortcuts-overlay")) $("#shortcuts-overlay").classList.add("hidden");
  });
  $("#dismiss-alarm").addEventListener("click", finishAlarm);
  $("#snooze-alarm").addEventListener("click", async () => {
    if (state.alarmRinging) {
      state.alarmRinging.snoozedUntil = Date.now() + (state.alarmRinging.snooze || 5) * 60000;
      await persist();
    }
    finishAlarm();
    showToast("Alarm snoozed.");
  });

  document.addEventListener("keydown", (event) => {
    const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if (event.key === "Escape") {
      if (!$("#alarm-form").classList.contains("hidden")) {
        event.preventDefault();
        const openSelect = document.querySelector("#alarm-editor .glass-select.open");
        if (openSelect) {
          closeGlassSelect(openSelect, { restoreFocus: true });
          return;
        }
        hideAlarmForm();
        return;
      }
      if (!$("#alarm-overlay").classList.contains("hidden")) {
        finishAlarm();
        return;
      }
      $("#shortcuts-overlay").classList.add("hidden");
      window.clockApp.fullscreenState().then((active) => {
        if (active) window.clockApp.toggleFullscreen().then(() => document.body.classList.remove("fullscreen"));
      });
    }
    const activeOption = event.target.closest?.("[data-glass-option]");
    if (activeOption && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const options = [...activeOption.closest("[role=listbox]").querySelectorAll("[data-glass-option]")];
      const index = options.indexOf(activeOption);
      const nextIndex = event.key === "Home" ? 0
        : event.key === "End" ? options.length - 1
          : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      options[nextIndex].focus();
    }
    const activeTrigger = event.target.closest?.("[data-glass-select-trigger]");
    if (activeTrigger && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const control = activeTrigger.closest("[data-glass-select]");
      openGlassSelect(control, { focusFirst: event.key === "ArrowDown" });
      if (event.key === "ArrowUp") control.querySelectorAll("[data-glass-option]")[control.querySelectorAll("[data-glass-option]").length - 1].focus();
    }
    if (event.key === "Tab" && !$("#alarm-form").classList.contains("hidden")) {
      const controls = [...$("#alarm-form").querySelectorAll("button:not(:disabled), input:not([type=hidden]):not(:disabled), select:not(:disabled)")]
        .filter((control) => control.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (event.ctrlKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openView("world");
      showCityForm();
    }
    if (typing || event.repeat) return;
    if (event.code === "Space" && state.view === "focus" && !event.target.closest("button, a")) {
      event.preventDefault();
      toggleFocus();
    }
    if (event.key.toLowerCase() === "s" && state.view === "stopwatch") $("#stopwatch-toggle").click();
    if (event.key === "?") $("#shortcuts-overlay").classList.toggle("hidden");
    if (event.altKey && /^[1-6]$/.test(event.key)) {
      const views = ["dashboard", "alarms", "world", "focus", "stopwatch", "countdown"];
      event.preventDefault();
      openView(views[Number(event.key) - 1]);
    }
  });

  updateClock();
  updateStopwatch();
  updateCountdownDisplay();
  setInterval(updateClock, 1000);
  setInterval(async () => {
    if (state.focusRunning && state.focusRemaining > 0) {
      state.focusRemaining--;
      if (state.focusRemaining === 0) {
        const finishedMode = state.focusMode;
        state.focusRunning = false;
        if (finishedMode === "work") state.focus.sessions++;
        await persist();
        playCue();
        state.focusMode = finishedMode === "work" ? "break" : "work";
        state.focusRemaining = (state.focusMode === "work" ? state.focus.workMinutes : state.focus.breakMinutes) * 60;
        showToast(finishedMode === "work" ? "Focus session complete. Take a break." : "Break complete. Ready to focus?");
        updateFocusDisplay();
      } else updateFocusDisplay();
    }
    if (state.countdownRunning) {
      state.countdownRemaining--;
      if (state.countdownRemaining <= 0) {
        state.countdownRemaining = 0; state.countdownRunning = false; playCue({ urgent: true }); showToast("Countdown complete.");
      }
      updateCountdownDisplay();
    }
  }, 1000);
  setInterval(() => {
    if (!document.hidden) updateStopwatch();
  }, 50);
  setInterval(async () => {
    const active = await window.clockApp.fullscreenState();
    document.body.classList.toggle("fullscreen", active);
  }, 1000);
}

function handleAndroidAlarmNotification({ alarmId, snoozed } = {}) {
  const alarm = state.alarms.find((item) => item.id === alarmId);
  if (!alarm || state.alarmRinging) return;
  const today = localDateKey(new Date());
  if (!snoozed && alarm.lastFired === today) return;
  if (snoozed) {
    alarm.snoozedUntil = null;
  } else {
    alarm.lastFired = today;
    if (!alarm.days?.length) alarm.enabled = false;
  }
  persist();
  renderAlarms();
  ringAlarm(alarm, { snoozed });
}

initialize();
