// "Put Mentors on your home screen": short steps for iPhone and Android.
//   - Welcome (first time): a "Getting started" checklist at the top, with
//     the home screen as step 1 and its steps shown open on a phone.
//   - Today: a reminder card on a phone, until it's installed or dismissed.
//   - Settings: the same steps, folded. The app's name, icon and full-screen
// look on a phone come from manifest.webmanifest and the tags in index.html.
//
// Where the browser offers its own install button (Chrome and Edge on
// Android and computers), the section shows an "Install Mentors" button too.

import { keyGuide } from "./key-guide.js";

// Already opened from the home screen: nothing to explain.
const standalone = () =>
  matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const ua = navigator.userAgent;
// iPadOS reports itself as a Mac, so a Mac with a touch screen is an iPad.
const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
const phone = apple || android;

// "Not now" on Today's reminder, remembered in this browser.
const DISMISSED = "mentors-install-dismissed";

// Chrome's own install prompt, kept until the button is pressed.
let deferred = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e;
  document.querySelectorAll(".install-now").forEach((b) => { b.hidden = false; });
});
window.addEventListener("appinstalled", () => {
  deferred = null;
  document.querySelectorAll(".install-now").forEach((b) => { b.hidden = true; });
});

const IPHONE = `
  <p><strong>iPhone or iPad (Safari)</strong></p>
  <ol>
    <li>Tap the Share button. In newer Safari it's inside the ••• menu.</li>
    <li>Tap <em>Add to Home Screen</em> (you may need to tap <em>More</em> first).</li>
    <li>Leave <em>Open as Web App</em> on, and tap <em>Add</em>.</li>
  </ol>`;

const IPHONE_NOTE = `
  <p class="muted">On iPhone and iPad, the home-screen app keeps its own settings, apart from
    Safari's. Open it and set it up there, or bring everything across with
    <em>Move to another device</em> in Settings.</p>`;

const ANDROID = `
  <p><strong>Android (Chrome)</strong></p>
  <ol>
    <li>Tap the ⋮ menu at the top right.</li>
    <li>Tap <em>Add to home screen</em> or <em>Install app</em>.</li>
    <li>Tap <em>Install</em>.</li>
  </ol>`;

// The steps for this device; on a computer, all of them.
// Leave out the iPhone storage note where the text around it already says so.
function steps({ note = true } = {}) {
  const iphone = IPHONE + (note ? IPHONE_NOTE : "");
  return apple ? iphone : android ? ANDROID : iphone + ANDROID + `
    <p><strong>On a computer</strong></p>
    <p>In Chrome or Edge, use the install icon at the right of the address bar. In Safari on a Mac,
      choose File, then Add to Dock.</p>`;
}

const INSTALL_BUTTON = () =>
  `<p><button type="button" class="primary install-now" ${deferred ? "" : "hidden"}>Install Mentors</button></p>`;

// Welcome, the first time: three steps, the home screen first.
export function gettingStarted() {
  const done = standalone();
  const first = done
    ? `<li class="done"><strong>Put Mentors on your home screen.</strong> Done: you're in the app.</li>`
    : `<li><strong>Put Mentors on your home screen.</strong>
        ${apple ? `Do this first: on iPhone the home-screen app keeps its own settings, so set it up there.`
          : phone ? `It opens like an app, full screen, with the owl as its icon.`
          : `Best done on your phone: open this page there. On a computer you can add it too.`}
        <div class="install-steps">
          ${INSTALL_BUTTON()}
          ${phone ? steps({ note: false }) : `<details class="plain"><summary class="plain-label">Show the steps</summary>${steps()}</details>`}
        </div>
      </li>`;
  return `
    <section class="getting-started">
      <h2>Getting started</h2>
      <ol class="start-steps">
        ${first}
        <li><strong>Choose your traditions and depth,</strong> just below.</li>
        <li><strong>Add your Claude API key</strong> in Settings when you'd like to talk things through.
          The daily passages work without it.
          ${keyGuide()}</li>
      </ol>
    </section>`;
}

// Today, on a phone that hasn't installed it yet and hasn't said "Not now".
export function installReminder() {
  if (!phone || standalone() || localStorage.getItem(DISMISSED)) return "";
  return `
    <section class="install-reminder">
      <p><strong>Put Mentors on your home screen</strong><br>
        <span class="small">It opens like an app, full screen, with the owl as its icon.</span></p>
      ${INSTALL_BUTTON()}
      <details class="plain small"><summary class="plain-label">Show me how</summary>${steps()}</details>
      <p class="small"><button type="button" class="install-dismiss link">Not now</button></p>
    </section>`;
}

// Settings: the same steps, folded.
export function installSection() {
  if (standalone()) return "";
  return `
    <details class="install sent-where small">
      <summary>Put Mentors on your home screen</summary>
      <p>Mentors can sit on your phone like an app, with the owl as its icon, opening full screen
        without the browser around it. Nothing to download from an app store.</p>
      ${INSTALL_BUTTON()}
      ${steps()}
    </details>`;
}

export function wireInstall(view) {
  view.querySelectorAll(".install-now").forEach((b) => b.addEventListener("click", async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    b.hidden = true;
  }));
  view.querySelectorAll(".install-dismiss").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem(DISMISSED, "1");
    b.closest(".install-reminder").remove();
  }));
}
