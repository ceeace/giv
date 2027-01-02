// Spelväljaren. Ett spel syns här först när det går att spela.
import { $, el, minne, visa } from './gemensamt.js';
import { BORD } from './bilder.js';
import { start, visaStart } from './holdem.js';
import * as klondike from './klondike-bord.js';
import { oppna, fortsatt, franLank } from './sallskap.js';
import './kortbord.js';
import './brade.js';
import * as mahjong from './mahjong-bord.js';

// fortsatt: finns ett sparat spel att gå tillbaka till?
const SPEL = [
  { id: 'holdem', namn: 'Texas Hold’em', vilka: '2–4 spelare', sida: 'kort', oppna: visaStart, sparat: 'spel', fortsatt: () => $('fortsatt').click() },
  { id: 'klondike', namn: 'Klondike', vilka: '1 spelare', sida: 'kort', oppna: klondike.visaStart, sparat: 'klondike', fortsatt: klondike.fortsatt },
  { id: 'crazy', namn: 'Crazy Eights', vilka: '2–4 spelare', sida: 'kort', oppna: oppna('crazy'), sparat: 'crazy', fortsatt: () => fortsatt('crazy') },
  { id: 'chicago', namn: 'Chicago', vilka: '2–4 spelare', sida: 'kort', oppna: oppna('chicago'), sparat: 'chicago', fortsatt: () => fortsatt('chicago') },
  { id: 'backgammon', namn: 'Backgammon', vilka: '2 spelare', sida: 'brad', oppna: oppna('backgammon'), sparat: 'backgammon', fortsatt: () => fortsatt('backgammon') },
  { id: 'mahjong', namn: 'Mahjong', vilka: '1 spelare', sida: 'brad', oppna: mahjong.visaStart, sparat: 'mahjong', fortsatt: mahjong.fortsatt }
];
const SIDOR = [['kort', 'Kortspel'], ['brad', 'Brädspel']].filter(([id]) => SPEL.some(s => s.sida === id));

const rulle = $('valRulle'), lugnt = matchMedia('(prefers-reduced-motion: reduce)');
let sida = 0;
function rita() {
  rulle.replaceChildren(...SIDOR.map(([id, namn]) => {
    const s = el('section', 'valsida v-' + id);
    s.setAttribute('aria-label', namn);
    s.append(...SPEL.filter(x => x.sida === id).map(x => {
      const knapp = el('button', 'valbord'), filt = el('span', 'valfilt');
      filt.innerHTML = BORD[x.id]();
      knapp.append(filt, el('b', '', x.namn), el('small', '', x.vilka));
      knapp.addEventListener('click', x.oppna);
      return knapp;
    }));
    return s;
  }));
  $('valFlikar').replaceChildren(...SIDOR.map(([, namn], i) => {
    const f = el('button', '', namn);
    f.addEventListener('click', () => rulle.scrollTo({ left: i * rulle.clientWidth, behavior: lugnt.matches ? 'auto' : 'smooth' }));
    return f;
  }));
  $('valPrickar').replaceChildren(...SIDOR.map(() => el('i')));
  $('valFlikar').hidden = $('valPrickar').hidden = SIDOR.length < 2;
  markera();
}
function markera() {
  [...$('valFlikar').children].forEach((f, i) => f.setAttribute('aria-pressed', i === sida));
  [...$('valPrickar').children].forEach((p, i) => p.classList.toggle('pa', i === sida));
  // Det som ligger utanför skärmen ska inte gå att nå med tangentbord eller skärmläsare.
  [...rulle.children].forEach((s, i) => { s.inert = i !== sida; });
}
rulle.addEventListener('scroll', () => {
  const n = Math.round(rulle.scrollLeft / (rulle.clientWidth || 1));
  if (n !== sida && SIDOR[n]) { sida = n; markera(); }
}, { passive: true });
addEventListener('resize', () => { if (!$('valj').hidden) rulle.scrollLeft = sida * rulle.clientWidth; });

function visaValj() {
  const finns = SPEL.filter(s => minne.las(s.sparat, null)), senast = minne.las('senast', null);
  const s = finns.find(x => x.id === senast) || finns[0];
  $('valFortsatt').hidden = !s;
  if (s) { $('valFortsatt').textContent = 'Fortsätt ' + s.namn; $('valFortsatt').onclick = s.fortsatt; }
  const nu = sida;
  visa('valj');
  rulle.scrollLeft = nu * rulle.clientWidth;
}
document.querySelectorAll('[data-till="valj"]').forEach(k => k.addEventListener('click', visaValj));
$('valKod').addEventListener('click', () => $('harKod').click());

rita();
addEventListener('giv-hem', visaValj);
if (!franLank() && !start()) visaValj();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
