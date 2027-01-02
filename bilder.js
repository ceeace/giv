// Ritade bilder som text: kort, brickor och de små borden i spelväljaren.
import { TECKEN, valor, farg } from './motor.js';
import { TECKNING } from './gemensamt.js';
import { bricka } from './brickor.js';

const FARG = ['#12294A', '#C2392B', '#C2392B', '#12294A'];
export const k = t => TECKEN.indexOf(t.slice(0, -1)) * 4 + 'shrk'.indexOf(t.at(-1));
const symbol = (f, x, y, w) => `<path transform="translate(${x} ${y}) scale(${w / 24})" d="${TECKNING[f]}" fill="${FARG[f]}"/>`;

// Ett kort i en större teckning. w är bredden, v vridningen.
export function kortbild(kort, x, y, w, v = 0) {
  const f = farg(kort), h = w * 1.4, s = w / 50;
  return `<g transform="translate(${x} ${y}) rotate(${v} ${w / 2} ${h / 2}) scale(${s})"><rect y="1.5" width="50" height="70" rx="6" fill="#0E2F22" opacity=".35"/><rect width="50" height="70" rx="6" fill="#fff"/><text x="4" y="21" font-size="21" font-weight="700" letter-spacing="-1" fill="${FARG[f]}">${TECKEN[valor(kort)]}</text>${symbol(f, TECKEN[valor(kort)] === '10' ? 30 : 21, 6, 14)}${symbol(f, 17, 35, 28)}</g>`;
}
export const baksidebild = (x, y, w) => `<g transform="translate(${x} ${y}) scale(${w / 48})"><rect width="48" height="68" rx="6" fill="#fff"/><rect x="3" y="3" width="42" height="62" rx="4" fill="#1F3F8F"/><path fill="#fff" d="M24 27c-7-5-7-13 0-18 7 5 7 13 0 18zM24 41c-7 5-7 13 0 18 7-5 7-13 0-18zM18 31C9 31 7 24 8 17c7 1 11 6 10 14zM30 31c9 0 11-7 10-14-7 1-11 6-10 14zM18 37c-9 0-11 7-10 14 7-1 11-6 10-14zM30 37c9 0 11 7 10 14-7-1-11-6-10-14z"/></g>`;
const svg = (b, h, inne) => `<svg viewBox="0 0 ${b} ${h}" aria-hidden="true">${inne}</svg>`;

export const BORD = {
  holdem: () => svg(156, 162, '<circle cx="78" cy="37" r="13" fill="#C2392B"/><circle cx="78" cy="37" r="10.5" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="5.5 5.5"/><circle cx="78" cy="37" r="7" fill="#C2392B"/>'
    + ['Qs', '7s', '2r', 'Jh', '9k'].map((t, i) => kortbild(k(t), 14 + i * 26, 58, 24)).join('') + kortbild(k('As'), 48, 104, 30, -6) + kortbild(k('Ks'), 78, 104, 30, 6)),
  klondike: () => svg(140, 106, [[0, 'Ks'], [1, '9r'], [2, '3k'], [3, '7h']].map(([n, t], i) => Array.from({ length: n }, (_, j) => baksidebild(8 + i * 32, 20 + j * 9, 28)).join('') + kortbild(k(t), 8 + i * 32, 20 + n * 9, 28)).join('')),
  mahjong: () => svg(340, 162, ['c5', 'ost', 'b2', 't3', 'gron', 'b6', 't1', 'c9', 'syd', 'b8', 'c3', 't7'].map((t, i) => bricka(t, 44 + (i % 6) * 42, 20 + Math.floor(i / 6) * 57, 42)).join('') + bricka('rod', 122, 42, 42) + bricka('c7', 164, 42, 42))
};
