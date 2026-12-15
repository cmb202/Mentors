// "Put Mentors on your home screen": short steps for iPhone and Android, in
// Welcome and Settings (js/setup.js). The app's name, icon and full-screen
// look on a phone come from manifest.webmanifest and the tags in index.html.
//
// Where the browser offers its own install button (Chrome and Edge on
// Android and computers), the section shows an "Install Mentors" button too.

// Already opened from the home screen: nothing to explain.
const standalone = () =>
  matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const ua = navigator.userAgent;
// iPadOS reports itself as a Mac, so a Mac with a touch screen is an iPad.
const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);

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
  </ol>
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

export function installSection() {
  if (standalone()) return "";
  const steps = apple ? IPHONE : android ? ANDROID : IPHONE + ANDROID + `
    <p><strong>On a computer</strong></p>
    <p>In Chrome or Edge, use the install icon at the right of the address bar. In Safari on a Mac,
      choose File, then Add to Dock.</p>`;
  return `
    <details class="install sent-where small">
      <summary>Put Mentors on your home screen</summary>
      <p>Mentors can sit on your phone like an app, with the owl as its icon, opening full screen
        without the browser around it. Nothing to download from an app store.</p>
      <p><button type="button" class="install-now" ${deferred ? "" : "hidden"}>Install Mentors</button></p>
      ${steps}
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
}
