// The small owl in the header blinks now and then.
//
// index.html shows img/owl-mark.svg as a plain picture, which can't move.
// Here it's swapped for the drawing itself (same look), so its eyes can be
// animated. Then, at a random moment every 20 to 40 seconds, it blinks
// once (the blink itself is .brand-owl.blink in css/style.css).
//
// No blinking for people who have asked their device for reduced motion.
// If anything here fails, the plain picture simply stays.

const MIN_MS = 20000;
const MAX_MS = 40000;

async function start() {
  const img = document.querySelector("img.brand-owl");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const res = await fetch(img.getAttribute("src"));
  if (!res.ok) return;
  const holder = document.createElement("span");
  holder.innerHTML = await res.text();
  const owl = holder.querySelector("svg");
  if (!owl) return;
  owl.classList.add("brand-owl");
  owl.setAttribute("aria-hidden", "true");
  owl.removeAttribute("role");
  img.replaceWith(owl);

  owl.addEventListener("animationend", () => owl.classList.remove("blink"));
  const next = () => {
    const wait = MIN_MS + Math.random() * (MAX_MS - MIN_MS);
    setTimeout(() => {
      if (!document.hidden) owl.classList.add("blink");  // not while the tab is in the background
      next();
    }, wait);
  };
  next();
}

start().catch(() => {});
