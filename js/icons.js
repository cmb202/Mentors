// Small line drawings for the eight traditions, in the owl's style:
// one grey line weight, rounded ends, no fill.
//
//   Stoic      laurel        Taoist   flowing water
//   Theravada  lotus         Hindu    oil lamp (diya)
//   Ignatian   flame         Psalms   lyre
//   Confucian  bell with a wooden clapper (Analects 3.24: "Heaven is going
//              to use your Master as its wooden-tongued bell")
//   Hebrew wisdom  scroll
//   Zen        ensō, the circle drawn in one brush stroke
//
// iconHTML("stoic") gives the drawing to put in a page. Each one moves a
// little now and then (see js/icon-motion.js and the end of css/style.css):
// the laurel and lotus sway, the flame swells, the water flows, the lamp
// flickers, the bell swings and its clapper strikes, the lyre's strings
// tremble, and the scroll's lines are read again, one after another, and the ensō is
// drawn again with the brush.

// A leaf: a pointed oval from (x, y), length len, turned by angle degrees.
const leaf = (x, y, angle, len = 4.2, w = 1.1) =>
  `<path d="M0 0C${len * 0.3} -${w} ${len * 0.75} -${w} ${len} 0C${len * 0.75} ${w} ${len * 0.3} ${w} 0 0Z"
     transform="translate(${x} ${y}) rotate(${angle})"/>`;

// One branch of the laurel (the left one; the right is its mirror image).
const branch = `
  <path d="M11 20.5C6.5 18.5 4 14.5 4.6 9.5C4.9 7.2 5.8 5.2 7 3.8"/>
  ${leaf(7.6, 18.9, 205)}
  ${leaf(5.2, 14.9, 228)}
  ${leaf(4.6, 10.4, 252)}
  ${leaf(5.8, 6.0, 280, 3.6)}
  ${leaf(6.4, 16.9, 95, 3.4)}
  ${leaf(4.9, 12.5, 70, 3.4)}
  ${leaf(5.3, 8.0, 45, 3.2)}`;

const DRAWINGS = {
  stoic: `
    <g class="sway-l">${branch}</g>
    <g class="sway-r"><g transform="matrix(-1 0 0 1 24 0)">${branch}</g></g>`,

  theravada: `
    <path class="sway-c" d="M12 4.5C9.6 7.3 9.6 11.8 12 15C14.4 11.8 14.4 7.3 12 4.5Z"/>
    <path class="sway-l" d="M12 15C8.4 14.2 6.3 11 6.6 7.6C9.3 8.6 11.2 11.3 12 15Z"/>
    <path class="sway-r" d="M12 15C15.6 14.2 17.7 11 17.4 7.6C14.7 8.6 12.8 11.3 12 15Z"/>
    <path class="sway-l" d="M12 15C7.6 15.8 4 14.3 2.6 11.4C6 10.9 9.4 12.4 12 15Z"/>
    <path class="sway-r" d="M12 15C16.4 15.8 20 14.3 21.4 11.4C18 10.9 14.6 12.4 12 15Z"/>
    <path d="M4.5 18.2C7 17.3 9 19.1 12 18.2C15 17.3 17 19.1 19.5 18.2"/>
    <path d="M8 21H16"/>`,

  ignatian: `
    <g class="swell">
      <path d="M12 2.8C13.2 6.4 18 8.6 18 14.2C18 17.9 15.3 20.6 12 20.6C8.7 20.6 6 17.9 6 14.2
               C6 11.4 7.4 9.6 8.6 8.2C8.8 10 9.6 11.2 10.6 11.6C10.4 8.4 10.9 5.6 12 2.8Z"/>
      <path d="M12 20.6C10.3 20.6 9.3 19.3 9.3 17.8C9.3 15.9 10.8 14.8 12 12.6
               C13.2 14.8 14.7 15.9 14.7 17.8C14.7 19.3 13.7 20.6 12 20.6Z"/>
    </g>`,

  taoist: `
    <path class="flow" pathLength="30" d="M2.5 7.5C4.5 5.5 6.5 5.5 8.5 7.5S12.5 9.5 14.5 7.5S18.5 5.5 20.5 7.5"/>
    <path class="flow f2" pathLength="30" d="M3.5 12.5C5.5 10.5 7.5 10.5 9.5 12.5S13.5 14.5 15.5 12.5S19.5 10.5 21.5 12.5"/>
    <path class="flow f3" pathLength="30" d="M2.5 17.5C4.5 15.5 6.5 15.5 8.5 17.5S12.5 19.5 14.5 17.5S18.5 15.5 20.5 17.5"/>`,

  hindu: `
    <path d="M3 13.5H16.5L21.5 11.5C20.8 16.8 16.8 19.8 12 19.8C7.2 19.8 3.4 17.6 3 13.5Z"/>
    <path d="M9 22H15"/>
    <path d="M12 19.8V22"/>
    <g class="flicker">
      <path d="M19.8 10.3C18.4 10.3 17.8 9.2 18.1 8C18.4 6.6 19.6 5.9 19.6 3.8
               C21 5.2 21.8 6.6 21.6 8.2C21.4 9.4 20.7 10.3 19.8 10.3Z"/>
    </g>
    <g class="glow">
      <path d="M16.4 6.4L15.4 5.6"/>
      <path d="M23 6.4L23.6 5.6"/>
    </g>`,

  confucian: `
    <g class="ring">
      <path d="M12 2.5V5.2"/>
      <path d="M10.2 2.5H13.8"/>
      <path d="M6.6 17.2C6.8 10.6 8.6 5.2 12 5.2C15.4 5.2 17.2 10.6 17.4 17.2"/>
      <path d="M4.6 17.2H19.4"/>
      <g class="clapper">
        <path d="M12 8.8V18.6"/>
        <path d="M10.9 18.6H13.1V21H10.9Z"/>
      </g>
    </g>`,

  psalms: `
    <path d="M8.4 20C5 18.6 3.8 14.4 5.2 10.6C6.2 8 7.4 6.6 6.8 4.8C6.4 3.7 5.2 3.5 4.6 4.2"/>
    <path d="M15.6 20C19 18.6 20.2 14.4 18.8 10.6C17.8 8 16.6 6.6 17.2 4.8C17.6 3.7 18.8 3.5 19.4 4.2"/>
    <path d="M8.4 20H15.6"/>
    <path d="M5.6 9.2H18.4"/>
    <path class="string" d="M9.6 9.2Q9.6 14.6 9.6 20">
      <animate attributeName="d" begin="indefinite" dur="1.3s" fill="remove" data-delay="0.15"
        values="M9.6 9.2Q9.6 14.6 9.6 20;M9.6 9.2Q10.9 14.6 9.6 20;M9.6 9.2Q8.4 14.6 9.6 20;M9.6 9.2Q10.6 14.6 9.6 20;M9.6 9.2Q8.8 14.6 9.6 20;M9.6 9.2Q10.2 14.6 9.6 20;M9.6 9.2Q9.2 14.6 9.6 20;M9.6 9.2Q9.8 14.6 9.6 20;M9.6 9.2Q9.6 14.6 9.6 20"/>
    </path>
    <path class="string" d="M12 9.2Q12 14.6 12 20">
      <animate attributeName="d" begin="indefinite" dur="1.6s" fill="remove" data-delay="0"
        values="M12 9.2Q12 14.6 12 20;M12 9.2Q14.2 14.6 12 20;M12 9.2Q10 14.6 12 20;M12 9.2Q13.7 14.6 12 20;M12 9.2Q10.5 14.6 12 20;M12 9.2Q13.2 14.6 12 20;M12 9.2Q11.1 14.6 12 20;M12 9.2Q12.6 14.6 12 20;M12 9.2Q11.7 14.6 12 20;M12 9.2Q12 14.6 12 20"/>
    </path>
    <path class="string" d="M14.4 9.2Q14.4 14.6 14.4 20">
      <animate attributeName="d" begin="indefinite" dur="1.3s" fill="remove" data-delay="0.25"
        values="M14.4 9.2Q14.4 14.6 14.4 20;M14.4 9.2Q13.1 14.6 14.4 20;M14.4 9.2Q15.6 14.6 14.4 20;M14.4 9.2Q13.4 14.6 14.4 20;M14.4 9.2Q15.2 14.6 14.4 20;M14.4 9.2Q13.8 14.6 14.4 20;M14.4 9.2Q14.8 14.6 14.4 20;M14.4 9.2Q14.2 14.6 14.4 20;M14.4 9.2Q14.4 14.6 14.4 20"/>
    </path>`,

  "hebrew-wisdom": `
    <path d="M7 5.5H17"/>
    <path d="M7 18.5H17"/>
    <rect x="4" y="3.5" width="3" height="17" rx="1.5"/>
    <rect x="17" y="3.5" width="3" height="17" rx="1.5"/>
    <path class="read" pathLength="10" d="M9.5 9H14.5"/>
    <path class="read r2" pathLength="10" d="M9.5 12H14.5"/>
    <path class="read r3" pathLength="10" d="M9.5 15H13"/>`,

  // The ensō: one brush stroke, drawn as a core line with thinner
  // brushlines beside it that run out at different points, the way a dry
  // brush splits at the end of a stroke. Its movement is a full redraw:
  // the circle fades, then the brush draws it again from the start, each
  // brushline appearing as the brush reaches it.
  zen: `
    <g class="enso">
    <path class="brush" pathLength="1" stroke-width="1.1"
      d="M18.48 6.94C18.09 6.59 17.00 5.39 16.11 4.88C15.22 4.37 14.16 4.04 13.14 3.88C12.12 3.73 11.01 3.74 9.99 3.94C8.97 4.15 7.88 4.54 7.01 5.13C6.13 5.71 5.28 6.55 4.72 7.45C4.17 8.35 3.81 9.49 3.69 10.53C3.57 11.58 3.72 12.71 4.00 13.70C4.28 14.69 4.79 15.65 5.38 16.47C5.97 17.29 6.72 18.05 7.54 18.61C8.37 19.17 9.36 19.63 10.34 19.83C11.31 20.03 12.42 20.02 13.38 19.81C14.34 19.59 15.30 19.12 16.10 18.56C16.90 18.01 17.60 17.26 18.16 16.48C18.73 15.70 19.20 14.80 19.49 13.87C19.78 12.94 19.83 11.39 19.90 10.89">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.164;0.800;1"/>
    </path>
    <path class="brush b2" pathLength="1" stroke-width="0.5"
      d="M17.59 7.14C17.21 6.84 16.18 5.74 15.34 5.32C14.49 4.89 13.48 4.68 12.53 4.61C11.58 4.53 10.57 4.61 9.63 4.86C8.69 5.11 7.66 5.49 6.90 6.10C6.13 6.70 5.42 7.60 5.01 8.49C4.60 9.38 4.45 10.47 4.44 11.44C4.44 12.41 4.64 13.43 4.98 14.31C5.32 15.19 5.87 16.05 6.49 16.74C7.12 17.42 7.92 18.01 8.74 18.43C9.57 18.86 10.53 19.20 11.44 19.26C12.36 19.33 13.39 19.17 14.23 18.84C15.08 18.51 15.85 17.88 16.50 17.27C17.16 16.65 17.89 15.50 18.17 15.14">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.170;0.733;1"/>
    </path>
    <path class="brush b3" pathLength="1" stroke-width="0.5"
      d="M18.98 6.34C18.54 5.97 17.31 4.65 16.30 4.10C15.30 3.54 14.11 3.15 12.97 3.02C11.83 2.88 10.58 3.00 9.46 3.29C8.33 3.59 7.16 4.08 6.21 4.78C5.27 5.48 4.33 6.44 3.78 7.47C3.23 8.50 2.95 9.82 2.91 10.98C2.86 12.14 3.14 13.36 3.51 14.43C3.88 15.51 4.44 16.57 5.15 17.44C5.85 18.30 6.78 19.09 7.75 19.62C8.73 20.15 9.89 20.50 10.99 20.61C12.08 20.72 13.30 20.63 14.33 20.30C15.37 19.96 16.39 19.33 17.20 18.62C18.01 17.92 18.67 16.99 19.20 16.06C19.74 15.13 20.22 13.54 20.42 13.03">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.166;0.771;1"/>
    </path>
    <path class="brush b4" pathLength="1" stroke-width="0.38"
      d="M16.68 7.16C16.33 6.94 15.32 6.16 14.57 5.83C13.81 5.51 12.97 5.27 12.14 5.22C11.32 5.16 10.41 5.25 9.61 5.50C8.80 5.75 7.98 6.19 7.32 6.73C6.66 7.27 6.01 7.99 5.63 8.75C5.24 9.52 5.02 10.47 5.00 11.31C4.99 12.16 5.25 13.05 5.55 13.83C5.84 14.60 6.27 15.33 6.77 15.97C7.26 16.62 7.85 17.25 8.53 17.68C9.21 18.12 10.46 18.41 10.84 18.55">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.179;0.592;1"/>
    </path>
    <path class="brush b5" pathLength="1" stroke-width="0.38"
      d="M19.04 5.21C18.50 4.86 16.97 3.60 15.82 3.13C14.66 2.65 13.35 2.39 12.09 2.35C10.83 2.30 9.46 2.43 8.27 2.86C7.08 3.29 5.87 4.04 4.96 4.93C4.05 5.83 3.27 7.03 2.82 8.22C2.36 9.41 2.15 10.81 2.23 12.06C2.31 13.31 2.75 14.61 3.30 15.71C3.85 16.81 4.65 17.82 5.53 18.66C6.40 19.50 7.45 20.29 8.57 20.74C9.68 21.19 11.02 21.41 12.21 21.34C13.40 21.26 15.11 20.47 15.70 20.30">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.175;0.657;1"/>
    </path>
    <path class="brush head" pathLength="1" stroke-width="1.2"
      d="M18.97 6.93C18.54 6.55 17.34 5.22 16.35 4.66C15.37 4.09 14.21 3.72 13.09 3.55C11.96 3.38 10.18 3.62 9.60 3.63">
      <animate attributeName="stroke-dashoffset" begin="indefinite" dur="3.2s" fill="remove"
        values="0;0;1;1;0;0" keyTimes="0;0.14;0.15;0.160;0.295;1"/>
    </path>
    </g>`,
};

// The two times of day on the home screen, in the same style.
// Morning: a sun half risen over the horizon, its rays attached. Now and
// then it slowly rises in one piece, so the low rays come up from behind
// the horizon with it, then it settles back.
// Evening: a crescent moon that tilts now and then, with a few stars
// (simple points) that slowly come and go beside it; js/icon-motion.js
// moves each star to a new random spot while it's out of sight.
// The sky beside the moon is split into four patches, one star in each,
// so the stars never bunch up.
export const STAR_PATCHES = [
  { x: [15.5, 19], y: [0, 3.5] },
  { x: [19.5, 23.5], y: [0, 3.5] },
  { x: [20, 24], y: [4.5, 8.5] },
  { x: [16.5, 19.5], y: [4.5, 7.5] },
];
export function placeStar(el) {
  const patch = STAR_PATCHES[el.dataset.patch];
  const r = ([lo, hi]) => (lo + Math.random() * (hi - lo)).toFixed(1);
  el.setAttribute("cx", r(patch.x));
  el.setAttribute("cy", r(patch.y));
}
const star = (i) => {
  const { x, y } = STAR_PATCHES[i];
  const r = ([lo, hi]) => (lo + Math.random() * (hi - lo)).toFixed(1);
  return `<circle class="star" data-patch="${i}" r="0.7" cx="${r(x)}" cy="${r(y)}"/>`;
};

const TIMES = {
  morning: `
    <clipPath id="sun-sky"><rect x="-4" y="-6" width="32" height="23"/></clipPath>
    <g clip-path="url(#sun-sky)">
      <g class="rise">
        <circle cx="12" cy="17" r="5.6"/>
        <path d="M6.40 17.00L2.80 17.00"/>
        <path d="M7.15 14.20L4.03 12.40"/>
        <path d="M9.20 12.15L7.40 9.03"/>
        <path d="M12.00 11.40L12.00 7.80"/>
        <path d="M14.80 12.15L16.60 9.03"/>
        <path d="M16.85 14.20L19.97 12.40"/>
        <path d="M17.60 17.00L21.20 17.00"/>
        <path d="M16.85 19.80L19.97 21.60"/>
        <path d="M7.15 19.80L4.03 21.60"/>
      </g>
    </g>
    <path d="M0.5 17H23.5"/>`,

  evening: `
    <path class="tilt" d="M13.6 4.2A8.6 8.6 0 1 0 20.4 17.4A7 7 0 0 1 13.6 4.2Z"/>
    ${[0, 1, 2, 3].map(star).join("")}`,
};

export function timeIconHTML(time) {
  return `<svg class="trad-icon time-icon trad-${time}" viewBox="0 0 24 24" aria-hidden="true"
    fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${TIMES[time]}</svg>`;
}

export function iconHTML(tradition, extraClass = "") {
  const drawing = DRAWINGS[tradition];
  if (!drawing) return "";
  return `<svg class="trad-icon trad-${tradition} ${extraClass}" viewBox="0 0 24 24" aria-hidden="true"
    fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
}
