// Mentors: the app's starting point.
//
// It decides which screen to show from the part of the address after "#":
//   #/             the home screen (or setup, the first time)
//   #/setup        choose traditions and depth
//   #/library      every text, by tradition
//   #/text/<id>    a reader for one text
//   #/text/<id>/<passage>   the same, opened at one passage (for citations)
//   #/import/<data>   settings arriving from another device by QR code
//
// Each screen lives in its own file in this folder.

import { esc, wireVersionSwitches } from "./data.js";
import { getSettings } from "./store.js";
import { showHome } from "./home.js";
import { showSetup } from "./setup.js";
import { showLibrary, showText } from "./library.js";
import { showImport } from "./transfer.js";
import "./install.js"; // listens early for the browser's own install offer

const view = document.getElementById("view");

async function route() {
  try {
    const [, screen, id, passage] = location.hash.split("/");
    if (screen === "setup") await showSetup(view);
    else if (screen === "library") await showLibrary(view);
    else if (screen === "text" && id) await showText(view, id, passage);
    else if (screen === "import" && id) showImport(view, id);
    else if (!getSettings()) await showSetup(view);
    else await showHome(view);
    if (!passage) window.scrollTo(0, 0);
  } catch (err) {
    view.innerHTML = `<p>Something went wrong: ${esc(err.message)}</p>`;
  }
}

wireVersionSwitches();
window.addEventListener("hashchange", route);
route();
