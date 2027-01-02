// Det som patienserna delar: klockan, frågerutan, regelrutan och skärmen när spelet är klart.
import { $, el, minne, visa, klocka } from './gemensamt.js';

// Räknar bara tiden när spelet syns.
export class Tid {
  constructor(vy, visaTid) {
    this.s = 0; this.gar = false;
    const kolla = () => { this.gar = !$(vy).hidden && !document.hidden && this.pa; };
    addEventListener('vy', kolla); document.addEventListener('visibilitychange', kolla);
    setInterval(() => { if (this.gar && !document.querySelector('dialog[open]')) { this.s++; visaTid(); } }, 1000);
  }
  starta(s, vy) { this.s = s; this.pa = true; this.gar = !$(vy).hidden && !document.hidden; }
  stanna() { this.pa = this.gar = false; }
}

// En fråga med egna svar. Varje svar är [text, vad som händer].
export function fraga(rubrik, text, svar) {
  $('valfragaRubrik').textContent = rubrik; $('valfragaText').textContent = text;
  $('valfragaSvar').replaceChildren(...svar.map(([t, gor], i) => {
    const k = el('button', 'knapp ' + (i ? 'ljus' : 'mork'), t);
    k.addEventListener('click', () => { $('valfraga').close(); gor?.(); });
    return k;
  }));
  $('valfraga').showModal();
}

// Reglerna i några få steg. Visas av sig själv första gången.
export function regler(spel, namn, steg, tips, bild, efter) {
  $('reglerRubrik').textContent = 'Så spelar du ' + namn;
  const o = el('ol');
  o.append(...steg.map(t => el('li', '', t)));
  const f = el('figure', 'regelbild'); f.innerHTML = bild;
  $('reglerText').replaceChildren(f, o, el('p', '', tips));
  $('regler').addEventListener('close', () => { minne.spara(spel + '-regler', true); efter?.(); }, { once: true });
  $('regler').showModal();
  $('regler').firstElementChild.scrollTop = 0;
}
export const harLast = spel => minne.las(spel + '-regler', false);

// rutor: [[rubrik, text], …], knappar: [[text, vad som händer], …]
export function slutskarm({ bild, rubrik, text, rutor, knappar, extra = [] }) {
  $('klartBild').replaceChildren(...bild);
  $('klartRubrik').textContent = rubrik; $('klartText').textContent = text;
  $('klartRutor').replaceChildren(...extra, ...rutor.map(([r, t]) => { const d = el('section', 'lart'); d.append(el('h2', '', r), el('p', '', t)); return d; }));
  $('klartKnappar').replaceChildren(...knappar.map(([t, gor], i) => { const k = el('button', 'knapp' + (i ? ' svag' : ''), t); k.addEventListener('click', gor); return k; }));
  visa('klart');
}
// Bästa tiden per variant. Svarar med en mening att visa.
export function rekord(nyckel, s) {
  const r = minne.las('rekord', {}), forut = r[nyckel];
  if (forut !== undefined && forut <= s) return ` Din bästa tid är ${klocka(forut)}.`;
  r[nyckel] = s; minne.spara('rekord', r);
  return forut === undefined ? '' : ' Det är din bästa tid!';
}
