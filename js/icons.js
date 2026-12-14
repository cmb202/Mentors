// Small line drawings for the eight traditions, in the owl's style:
// one grey line weight, rounded ends, no fill.
//
//   Stoic      laurel        Taoist   flowing water
//   Theravada  lotus         Hindu    oil lamp (diya)
//   Ignatian   flame         Psalms   lyre
//   Confucian  bell with a wooden clapper (Analects 3.24: "Heaven is going
//              to use your Master as its wooden-tongued bell")
//   Hebrew wisdom  scroll
//
// iconHTML("stoic") gives the drawing to put in a page. Each one moves a
// little now and then (see js/icon-motion.js and the end of css/style.css):
// the laurel and lotus sway, the flame swells, the water flows, the lamp
// flickers, the bell swings and its clapper strikes, the lyre's strings
// tremble, and the scroll's lines are read again, one after another.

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
