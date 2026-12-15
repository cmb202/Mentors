// Moving and keeping your data: the QR code for another device, the backup
// file, and calendar reminders. Everything here happens on the device; no
// server is involved.

import qrcode from "./vendor/qrcode.mjs";
import { esc } from "./data.js";
import { exportAll, importAll, keepKey, getReminders, saveReminders } from "./store.js";
import { todayString } from "./readings.js";

// ---------- Moving to another device (QR code) ----------
//
// The QR code holds a link to this app with your settings packed into the
// part after "#". Browsers never send that part to the website, so your key
// goes straight from one screen to the other camera.

const QR_LIMIT = 1000;   // characters; denser codes are hard for phone cameras

function appURL() {
  return location.origin + location.pathname;
}

// Text to and from a form that fits safely in a link (base64url of UTF-8).
function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unpack(text) {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// The link for the QR code. Today's conversation and passage stay behind;
// the summary comes along if it fits, and the API key only if asked for.
function transferLink(withKey) {
  const { settings, mentor, summary, reminders } = exportAll({ withKey });
  let link = `${appURL()}#/import/${pack({ settings, mentor, summary, reminders })}`;
  let leftSummary = false;
  if (link.length > QR_LIMIT) {
    link = `${appURL()}#/import/${pack({ settings, mentor, reminders })}`;
    leftSummary = true;
  }
  return { link, leftSummary, tooLong: link.length > QR_LIMIT };
}

function qrSVG(text) {
  const qr = qrcode(0, "L");     // 0: pick the size automatically
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true, alt: "QR code" });
}

export function transferSection() {
  return `
    <h2>Move to another device</h2>
    <p class="muted small">Show a QR code, then scan it with your phone's camera to copy your
      settings, profile, notes and summary there.</p>
    <label class="choice small"><input type="checkbox" id="qr-key"><span>Include my API key
      <span class="muted block">Saves pasting it on the other device. With this ticked, the key
      is inside the code, so don't share a picture of it.</span></span></label>
    <p><button type="button" id="show-qr">Show QR code</button></p>
    <div id="qr"></div>`;
}

function wireTransfer(view) {
  view.querySelector("#show-qr").addEventListener("click", () => {
    const box = view.querySelector("#qr");
    if (box.innerHTML) { box.innerHTML = ""; return; }
    const { link, leftSummary, tooLong } = transferLink(view.querySelector("#qr-key").checked);
    if (tooLong) {
      box.innerHTML = `<p class="error small">Your notes are too long to fit in a QR code.
        Use a backup file instead.</p>`;
      return;
    }
    box.innerHTML = `
      <div class="qr">${qrSVG(link)}</div>
      ${leftSummary ? `<p class="muted small">Your summary is too long for the code, so it stays
        here. Use a backup file to move it.</p>` : ""}
      <p class="muted small">Tap "Show QR code" again to hide it.</p>`;
  });
  // Changing the tick box hides a code made with the old choice.
  view.querySelector("#qr-key").addEventListener("change", () => {
    view.querySelector("#qr").innerHTML = "";
  });
}

// The screen a scanned QR code opens (#/import/...).
export function showImport(view, packed) {
  let data;
  try {
    data = unpack(packed);
  } catch {
    view.innerHTML = `<h1>Copy settings</h1><p>That link didn't come through whole. Try scanning the code again.</p>`;
    return;
  }
  // Take the key out of the address bar and this page's history entry.
  history.replaceState(null, "", appURL() + "#/import");

  view.innerHTML = `
    <h1>Copy settings</h1>
    <p>This copies the settings${data.mentor?.apiKey ? ", API key" : ""}, profile and notes${data.summary ? ", and summary" : ""}
      from your other device. Anything already set up here will be replaced${data.mentor?.apiKey ? "" :
      ", except an API key you've already added here"}.</p>
    <p class="row">
      <button type="button" class="primary" id="do-import">Copy to this device</button>
      <button type="button" id="no-import">Cancel</button>
    </p>`;
  view.querySelector("#do-import").onclick = () => {
    const keep = exportAll();
    importAll(keepKey({ conversation: keep.conversation, today: keep.today, summary: keep.summary, ...data }));
    location.hash = "#/";
  };
  view.querySelector("#no-import").onclick = () => { location.hash = "#/"; };
}

// ---------- Backup file ----------

function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function backupSection() {
  return `
    <h2>Backup</h2>
    <p class="muted small">Save everything to a file: settings, profile, notes, summary, saved
      passages and today's conversation. Keep it somewhere private. Restoring replaces what's on this device
      (a backup without a key keeps the key already here).</p>
    <label class="choice small"><input type="checkbox" id="backup-key"><span>Include my API key
      <span class="muted block">Anyone who opens the file could then use your key.</span></span></label>
    <p class="row">
      <button type="button" id="export">Save backup file</button>
      <button type="button" id="import">Restore from file</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
    </p>
    <p class="small" id="backup-msg"></p>`;
}

function wireBackup(view) {
  const msg = view.querySelector("#backup-msg");
  view.querySelector("#export").addEventListener("click", () => {
    download(`mentors-backup-${todayString()}.json`, "application/json",
      JSON.stringify({ app: "mentors", version: 1,
        ...exportAll({ withKey: view.querySelector("#backup-key").checked }) }, null, 2));
  });
  const file = view.querySelector("#import-file");
  view.querySelector("#import").addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      const { app, version, ...data } = JSON.parse(await f.text());
      if (!data.settings) throw new Error("That file isn't a Mentors backup.");
      msg.className = "small";
      msg.innerHTML = `Replace everything on this device with this backup?
        <span class="row"><button type="button" class="primary" id="restore-yes">Replace</button>
        <button type="button" id="restore-no">Cancel</button></span>`;
      msg.querySelector("#restore-yes").onclick = () => { importAll(keepKey(data)); location.hash = "#/"; };
      msg.querySelector("#restore-no").onclick = () => { msg.innerHTML = ""; };
    } catch (err) {
      msg.className = "small error";
      msg.textContent = err instanceof SyntaxError ? "That file isn't a Mentors backup." : err.message;
    } finally {
      file.value = "";
    }
  });
}

// ---------- Calendar reminders ----------
//
// A small calendar file with two daily events. Your calendar app does the
// reminding, so the app itself needs no server and no notifications.

function icsTime(hhmm) {
  return hhmm.replace(":", "") + "00";
}

function icsEvent(id, title, note, hhmm) {
  const start = todayString().replace(/-/g, "") + "T" + icsTime(hhmm);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return [
    "BEGIN:VEVENT",
    `UID:mentors-${id}@mentors.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${title}`,
    `DESCRIPTION:${note}\\n${appURL()}`,
    `URL:${appURL()}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
  ].join("\r\n");
}

export function remindersSection() {
  const r = getReminders();
  return `
    <h2>Reminders</h2>
    <p class="muted small">Adds two gentle daily reminders to your calendar, each with a link back
      here. To change the times later, delete the old events and add new ones.</p>
    <div class="times">
      <label>Morning <input type="time" id="rem-morning" value="${esc(r.morning)}"></label>
      <label>Evening <input type="time" id="rem-evening" value="${esc(r.evening)}"></label>
    </div>
    <p><button type="button" id="calendar">Add to calendar</button></p>`;
}

function wireReminders(view) {
  view.querySelector("#calendar").addEventListener("click", () => {
    const morning = view.querySelector("#rem-morning").value || "07:00";
    const evening = view.querySelector("#rem-evening").value || "21:00";
    saveReminders({ morning, evening });
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Mentors//Reminders//EN",
      "CALSCALE:GREGORIAN",
      icsEvent("morning", "Mentors: morning", "What is up to me today?", morning),
      icsEvent("evening", "Mentors: evening", "A brief look back over the day.", evening),
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    download("mentors-reminders.ics", "text/calendar", ics);
  });
}

// All three sections, for the Settings page.
export function dataSections() {
  return transferSection() + backupSection() + remindersSection();
}

export function wireDataSections(view) {
  wireTransfer(view);
  wireBackup(view);
  wireReminders(view);
}
