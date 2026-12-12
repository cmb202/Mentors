// The tradition icons (js/icons.js) move a little now and then, the way the
// header owl blinks.
//
// Every 12 to 24 seconds, one icon that's on screen is chosen at random and
// plays its small movement once (the movements are .trad-icon.move in
// css/style.css). Only one moves at a time, so a screen with several icons
// never feels busy. With two icons on the home screen, each moves about
// every half minute.
//
// Nothing moves for people who have asked their device for reduced motion,
// or while the tab is in the background.

const MIN_MS = 12000;
const MAX_MS = 24000;
const MOVE_MS = 2600;   // long enough for the slowest movement to finish

function onScreen(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
}

function play(icon) {
  icon.classList.add("move");
  // The lyre strings' tremble is drawn by <animate>s inside the icon,
  // each starting a moment apart (its data-delay, in seconds).
  icon.querySelectorAll("animate").forEach((a) => a.beginElementAt?.(Number(a.dataset.delay || 0)));
  setTimeout(() => icon.classList.remove("move"), MOVE_MS);
}

function next() {
  const wait = MIN_MS + Math.random() * (MAX_MS - MIN_MS);
  setTimeout(() => {
    if (!document.hidden) {
      const icons = [...document.querySelectorAll(".trad-icon")].filter(onScreen);
      if (icons.length) play(icons[Math.floor(Math.random() * icons.length)]);
    }
    next();
  }, wait);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) next();
