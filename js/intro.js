// The opening animation: the owl draws itself in, then blinks once.
//
// img/owl.svg is a line drawing made of strokes. Below, each stroke is
// measured and turned into one dash as long as itself, pushed out of view;
// CSS then slides it back in (see .intro in css/style.css). The two eyes are separate circles so
// they can blink.
//
// Tap anywhere to skip. People who have asked their device for reduced
// motion see the finished drawing for a moment instead, with no movement.

const intro = document.getElementById("intro");

const DRAW_AND_BLINK_MS = 3000;  // matches the timings in style.css
const STILL_MS = 1200;           // reduced motion: how long the still owl shows
const FADE_MS = 500;

function finish() {
  if (!intro || intro.classList.contains("done")) return;
  intro.classList.add("done");
  setTimeout(() => intro.remove(), FADE_MS);
}

async function start() {
  if (!intro) return;
  try {
    const res = await fetch("img/owl.svg?v=3");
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
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) {
    for (const line of intro.querySelectorAll("path")) {
      const len = Math.ceil(line.getTotalLength()) + 1;
      line.style.strokeDasharray = `${len} ${len}`;
      line.style.strokeDashoffset = len;
    }
  }
  intro.classList.add(still ? "still" : "play");
  intro.addEventListener("click", finish);
  setTimeout(finish, still ? STILL_MS : DRAW_AND_BLINK_MS);
}

start();
