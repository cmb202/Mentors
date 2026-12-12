// The opening animation: the owl draws itself in, blinks once, then
// shrinks and glides up into the header beside "Mentors".
//
// img/owl.svg is a line drawing made of strokes. Below, each stroke is
// measured and turned into one dash as long as itself, pushed out of view;
// CSS then slides it back in (see .intro in css/style.css). The two eyes
// are separate shapes so they can blink.
//
// The header has its own small copy of the owl (.brand-owl in index.html).
// It stays hidden while the intro runs; the big owl flies onto it, then
// the big one is removed and the small one is shown in its place.
//
// Tap anywhere to skip. People who have asked their device for reduced
// motion see the finished drawing for a moment, then it fades, with no
// drawing, blinking or gliding.

const intro = document.getElementById("intro");
const root = document.documentElement;

const DRAW_AND_BLINK_MS = 2900;  // matches the timings in style.css
const STILL_MS = 1200;           // reduced motion: how long the still owl shows
const GLIDE_MS = 900;            // matches .intro.gliding in style.css
const FADE_MS = 500;

function end() {
  root.classList.remove("intro-on");   // shows the header owl
  intro.remove();
}

// Fade the whole intro away (reduced motion, or a tap to skip).
function fade() {
  if (intro.classList.contains("done")) return;
  intro.classList.add("done");
  setTimeout(end, FADE_MS);
}

// Shrink the big owl onto the header owl while the page appears behind it.
function glide() {
  if (intro.classList.contains("done")) return;
  const owl = intro.querySelector("svg");
  const mark = document.querySelector(".brand-owl");
  const to = mark && mark.getBoundingClientRect();
  if (!to || !to.height) return fade();
  const from = owl.getBoundingClientRect();
  const scale = to.height / from.height;
  intro.classList.add("done", "gliding");
  owl.style.transform =
    `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${scale})`;
  setTimeout(end, GLIDE_MS);
}

async function start() {
  if (!intro) return;
  try {
    const res = await fetch("img/owl.svg?v=5");
    if (!res.ok) throw new Error();
    intro.innerHTML = await res.text();
  } catch {
    intro.remove();   // no owl, no fuss: just show the app
    return;
  }
  // If the page's styles haven't loaded (for example an old copy saved by
  // the browser), the owl would sit unstyled at full size. Skip it instead.
  if (getComputedStyle(intro).position !== "fixed") {
    intro.remove();
    return;
  }
  root.classList.add("intro-on");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) {
    for (const line of intro.querySelectorAll("path")) {
      const len = Math.ceil(line.getTotalLength()) + 1;
      line.style.strokeDasharray = `${len} ${len}`;
      line.style.strokeDashoffset = len;
    }
  }
  intro.classList.add(still ? "still" : "play");
  intro.addEventListener("click", fade);
  setTimeout(still ? fade : glide, still ? STILL_MS : DRAW_AND_BLINK_MS);
}

start();
