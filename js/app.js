// Mentors: the app's starting point.
//
// It decides which screen to show from the part of the address after "#":
//   #/             the home screen (or setup, the first time)
//   #/setup        choose traditions and depth (Settings, once set up)
//   #/setup/key    the same, scrolled to the API key
//   #/library      every text, by tradition
//   #/saved        passages the person has saved
//   #/text/<id>    a reader for one text
//   #/text/<id>/<passage>   the same, opened at one passage (for citations)
//   #/import/<data>   settings arriving from another device by QR code
//
// Each screen lives in its own file in this folder.

import { esc, wireVersionSwitches, getCatalog } from "./data.js";
import { getSettings } from "./store.js";
import { showHome } from "./home.js";
import { showSetup } from "./setup.js";
import { showLibrary, showText } from "./library.js";
import { showImport } from "./transfer.js";
import { showSaved, wireSaveButtons } from "./saved.js";
import "./install.js"; // listens early for the browser's own install offer

const view = document.getElementById("view");

async function route() {
  try {
    const [, screen, id, passage] = location.hash.split("/");
    if (screen === "setup") await showSetup(view, id);
    else if (screen === "library") await showLibrary(view);
    else if (screen === "saved") showSaved(view, await getCatalog());
    else if (screen === "text" && id) await showText(view, id, passage);
    else if (screen === "import" && id) showImport(view, id);
    else if (!getSettings()) await showSetup(view);
    else await showHome(view);
    if (!passage && !(screen === "setup" && id)) window.scrollTo(0, 0);
  } catch (err) {
    view.innerHTML = `<p>Something went wrong: ${esc(err.message)}</p>`;
  }
}

wireVersionSwitches();
wireSaveButtons();
window.addEventListener("hashchange", route);
route();
