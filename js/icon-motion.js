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

import { placeStar } from "./icons.js";

const MIN_MS = 12000;
const MAX_MS = 24000;
const MOVE_MS = 2600;   // long enough for the slowest movement to finish
const SUN_MS = 4600;    // the rising sun is slower
const ENSO_MS = 3300;   // and so is the ensō's redraw

function onScreen(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
}

function play(icon) {
  icon.classList.add("move");
  // The lyre strings' tremble and the ensō's redraw are drawn by <animate>s inside the icon,
  // each starting a moment apart (its data-delay, in seconds).
  icon.querySelectorAll("animate").forEach((a) => a.beginElementAt?.(Number(a.dataset.delay || 0)));
  const ms = icon.classList.contains("trad-morning") ? SUN_MS
    : icon.classList.contains("trad-zen") ? ENSO_MS : MOVE_MS;
  setTimeout(() => icon.classList.remove("move"), ms);
}

function next() {
  const wait = MIN_MS + Math.random() * (MAX_MS - MIN_MS);
  setTimeout(() => {
    if (!document.hidden) {
      const icons = [...document.querySelectorAll(".trad-icon")].filter(onScreen);
      // The sun gets two chances in the draw, so it moves more often.
      icons.push(...icons.filter((i) => i.classList.contains("trad-morning")));
      if (icons.length) play(icons[Math.floor(Math.random() * icons.length)]);
    }
    next();
  }, wait);
}

// The stars beside the evening moon come and go on their own, more often
// than the icons move: every 1.5 to 4 seconds one star fades out, moves to
// a new random spot in its own patch of sky beside the moon, and fades back in a little
// later.
const FADE_MS = 1700;

function twinkle() {
  setTimeout(() => {
    const stars = [...document.querySelectorAll(".trad-evening .star:not(.out)")]
      .filter((s) => onScreen(s.ownerSVGElement));
    if (!document.hidden && stars.length) {
      const s = stars[Math.floor(Math.random() * stars.length)];
      s.classList.add("out");
      setTimeout(() => {
        placeStar(s);
        setTimeout(() => s.classList.remove("out"), 400 + Math.random() * 2000);
      }, FADE_MS);
    }
    twinkle();
  }, 1500 + Math.random() * 2500);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  next();
  twinkle();
}
