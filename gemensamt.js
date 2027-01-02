// Det som alla spel delar: kort, ansikten, minne och byte av skärm.
import { TECKEN, FARGER, ENTAL, valor, farg } from './motor.js';

export const $ = id => document.getElementById(id);
export const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text !== undefined) e.textContent = text; return e; };
export const lugnt = matchMedia('(prefers-reduced-motion: reduce)');
export const minne = {
  las: (k, annars) => { try { return JSON.parse(localStorage.getItem('giv-' + k)) ?? annars; } catch { return annars; } },
  spara: (k, v) => { try { localStorage.setItem('giv-' + k, JSON.stringify(v)); } catch { /* privat läge */ } }
};

// --- Kort och ansikten ----------------------------------------------------
export const SVG = 'http://www.w3.org/2000/svg';
export const TECKNING = [
  'M12 2C5 8 2 11 2 14.6 2 17 3.9 19 6.3 19c1.7 0 3.2-.9 4.2-2.4-.2 2.3-1 4-2.5 5.4h8c-1.5-1.4-2.3-3.1-2.5-5.4 1 1.5 2.5 2.4 4.2 2.4 2.4 0 4.3-2 4.3-4.4C22 11 19 8 12 2z',
  'M12 21C5 15.5 2 12 2 8.2 2 5.3 4.2 3 7 3c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 2.8 0 5 2.3 5 5.2 0 3.8-3 7.3-10 12.8z',
  'M12 2l8 10-8 10-8-10z',
  'M12 2a4.6 4.6 0 0 1 4 6.9 4.6 4.6 0 1 1-2.7 7.9c.2 2 1 3.7 2.7 5.2H8c1.7-1.5 2.5-3.2 2.7-5.2A4.6 4.6 0 1 1 8 8.9 4.6 4.6 0 0 1 12 2z'
];
export function kort(k, klass = 'liten', vanta = 0) {
  const e = el('div', `kort ${klass}` + (farg(k) === 1 || farg(k) === 2 ? ' rod' : ''));
  e.setAttribute('role', 'img');
  e.setAttribute('aria-label', `${FARGER[farg(k)]} ${ENTAL[valor(k)]}`);
  if (vanta) e.style.setProperty('--d', vanta + 's');
  const svg = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', TECKNING[farg(k)]); svg.append(p);
  e.append(el('b', '', TECKEN[valor(k)]), svg);
  e.dataset.k = k;
  return e;
}
// Kort där valören syns även när de ligger tätt.
export function pkort(k) {
  const e = kort(k, 'pk'), m = e.querySelector('svg').cloneNode(true);
  m.classList.add('mini'); e.querySelector('b').after(m);
  return e;
}
export const BAKSIDA = '<svg class="baksida" viewBox="0 0 48 68" aria-hidden="true"><rect width="48" height="68" rx="7" fill="#fff"/><rect x="3.5" y="3.5" width="41" height="61" rx="4.5" fill="#1F3F8F"/><g fill="#fff"><circle cx="24" cy="34" r="5"/><path d="M24 27c-7-5-7-13 0-18 7 5 7 13 0 18zM24 41c-7 5-7 13 0 18 7-5 7-13 0-18zM18 31C9 31 7 24 8 17c7 1 11 6 10 14zM30 31c9 0 11-7 10-14-7 1-11 6-10 14zM18 37c-9 0-11 7-10 14 7-1 11-6 10-14zM30 37c9 0 11 7 10 14-7-1-11-6-10-14z"/></g></svg>';
export const ansikte = (bg, hud, har, troja, bak, fram) => `<svg viewBox="0 0 68 68" aria-hidden="true"><rect width="68" height="68" fill="${bg}"/>${bak ? `<path d="${bak}" fill="${har}"/>` : ''}<path d="M14 68c1-12 9-16 20-16s19 4 20 16z" fill="${troja}"/><rect x="28" y="42" width="12" height="14" rx="6" fill="${hud}"/><ellipse cx="34" cy="33" rx="13" ry="15" fill="${hud}"/><path d="${fram}" fill="${har}"/><circle cx="29" cy="34" r="1.8" fill="#12294A"/><circle cx="39" cy="34" r="1.8" fill="#12294A"/><path d="M30 41c2 2 6 2 8 0" stroke="#8A2A20" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
export const AI = [
  ['Ester', ansikte('#F2A7A0', '#FBE0CB', '#6E1F1A', '#FFC93C', 'M12 42C10 16 22 9 34 9s24 7 22 33c-1 8-6 10-10 10H22c-4 0-9-2-10-10z', 'M20 30c2-12 10-13 14-13s12 1 14 13c-8-1-12-4-14-8-3 4-7 7-14 8z')],
  ['Nils', ansikte('#A9D3E8', '#F3CDB0', '#B5742B', '#C2392B', '', 'M20 30c-2-12 5-18 15-17 9 0 15 6 13 17-3-5-4-7-5-9-7 2-14 2-20 1-1 3-2 5-3 8z')],
  ['Samira', ansikte('#D9C7EE', '#C98F68', '#241A2B', '#2E8B6B', 'M13 50C7 20 20 8 34 8s27 12 21 42c-2 6-8 6-10 2H23c-2 4-8 4-10-2z', 'M20 32c0-12 7-16 13-16 8 0 15 4 15 16-4-4-7-8-8-11-5 5-12 8-20 11z')]
];
// Ansikten för spelare som är människor.
export const FOLK = [
  ansikte('#F6D58A', '#F3CDB0', '#3B2A20', '#1F3F8F', '', 'M20 31c-1-13 6-18 14-18s15 5 14 18c-2-6-4-9-7-10-5 1-10 1-14 0-3 1-5 4-7 10z'),
  ansikte('#BFE0C8', '#E0AC84', '#1E1A18', '#C2392B', 'M14 46C10 18 22 9 34 9s24 9 20 37c-3 3-7 3-9 0H23c-2 3-6 3-9 0z', 'M20 30c3-11 8-14 14-14s11 3 14 14c-9-2-19-2-28 0z'),
  ansikte('#F3B9C6', '#FBE0CB', '#D9A441', '#1C6B48', '', 'M19 32c-3-14 6-20 16-19 9 0 15 7 14 19-3-4-5-8-6-10-8 1-16 1-20-1-1 4-2 7-4 11z'),
  ansikte('#B9C7EE', '#8A5A3C', '#14100E', '#E58A3A', '', 'M20 29c0-11 7-15 14-15s14 4 14 15c-3-4-5-6-7-7H27c-2 1-4 3-7 7z')
];
export const ansiktet = a => a < 3 ? AI[a][1] : FOLK[(a - 3) % 4];

// Visar en skärm i taget. Spelen lyssnar på 'vy' för att pausa klockan.
export function visa(id) {
  document.querySelectorAll('main.vy').forEach(v => { v.hidden = v.id !== id; });
  scrollTo(0, 0);
  dispatchEvent(new CustomEvent('vy', { detail: id }));
}
export const slumpa = n => Math.floor(Math.random() * n);
export const klocka = s => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;

// Knappar där ett val är aktivt, som i nivåvalet.
export function valgrupp(ruta, namn, alternativ, nu, andra) {
  ruta.replaceChildren(...alternativ.map(([varde, text]) => {
    const l = el('label'), i = el('input');
    Object.assign(i, { type: 'radio', name: namn, value: varde, checked: nu === varde });
    i.addEventListener('change', () => andra(varde));
    l.append(i, el('span', '', text));
    return l;
  }));
}
