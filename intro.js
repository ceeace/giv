// Introduktionen: två förberedda givar där spelaren lär sig genom att spela.
import { TECKEN } from './motor.js';

const k = t => TECKEN.indexOf(t.slice(0, -1)) * 4 + 'shrk'.indexOf(t.at(-1));
// Korten i den ordning de delas ut. Ett bränt kort läggs undan före varje gata.
const lek = text => text.split(' ').map(k).reverse();

// plats: var rutan ligger. 'under'/'over' målet, 'topp' eller 'botten' på skärmen.
// gor: draget spelaren ska göra själv. Utan gor visas knappen Nästa.
export const GIVAR = [
  {
    knappFore: 1, // spelaren delar ut och lägger den lilla mörken
    lek: lek('7k Kr Qh 10k 3s Ks 7h 4k 5s 2r 6k 10h'),
    ai: [{ typ: 'syna' }, { typ: 'syna' }, { typ: 'syna' }, { typ: 'syna' }, { typ: 'höj', till: 40 }],
    start: [
      { rubrik: 'Så går poker till', text: 'Du och Ester tävlar om en pott med marker. Den med bäst kort vinner, eller den som är ensam kvar när alla andra har gett upp. Vi spelar två givar ihop.', plats: 'mitt', knapp: 'Visa mig' },
      { mal: 'hand', rubrik: 'Dina två kort', text: 'Bara du ser dem. Ester har också två, men hennes är dolda för dig.', plats: 'over' },
      { mal: 'gemensamma', rubrik: 'Fem gemensamma kort', text: 'Här läggs kort som alla får använda: först tre, sedan ett och sist ett till. Målet är att få bästa handen på fem kort.', plats: 'under' },
      { mal: 'pott', rubrik: 'Potten', text: 'Här samlas allt som satsas. I varje giv måste två spelare lägga i lite från start. Det kallas mörkar. Du har lagt 10 och Ester 20.', plats: 'under' }
    ],
    tur: [
      [{ gor: 'syna', rubrik: 'Din tur: syna', text: 'Ester har lagt 20 och du 10. För att vara med lägger du lika mycket som hon. Det heter att syna. Tryck på Syna.' }],
      [{ mal: 'gemensamma', lys: ['Kr', 'Ks'], rubrik: 'Du har ett par!', text: 'Kungen på bordet och kungen på din hand hör ihop. Ett par är ofta bra när ni bara är två.', plats: 'under' },
        { gor: 'höj', belopp: 20, lys: ['Kr', 'Ks'], rubrik: 'Dags att satsa', text: 'Ester passade, alltså satsade hon inget. Du har bra kort, så få in mer i potten. Tryck på Satsa.', panel: { rubrik: 'Välj belopp', text: 'Med reglaget väljer du hur mycket. Nu tar vi 20. Tryck på Satsa 20.' } }],
      [{ gor: 'syna', lys: ['Kr', 'Ks'], rubrik: 'Prova att passa', text: 'Tvåan hjälper dig inte. När ingen har satsat kan du passa: du lägger inget men är kvar. Tryck på Passa.' }],
      [{ gor: 'syna', lys: ['Kr', 'Ks', '10k', '10h'], rubrik: 'Nu har du två par', text: 'Kungar och tior! Ester satsar 40. Syna, så visar ni korten och ser vem som vinner.' }]
    ],
    slut: [
      { rubrik: 'Du vann potten!', text: 'Du har sju kort att välja på: dina två och de fem på bordet. De fem bästa räknas. Dina två par slår Esters par i sjuor.', plats: 'botten' },
      { rubrik: 'Vad slår vad?', text: 'Två par slår ett par, men det finns bättre händer. Ta en titt på listan. Du behöver inte kunna den, för Giv säger alltid vad du har.', plats: 'botten', knapp: 'Visa listan', lista: true }
    ]
  },
  {
    knappFore: 0,
    lek: lek('7r Ah 2k Ak 9s 8h Js 3r 4s Qk 5h 6h'),
    ai: [{ typ: 'höj', till: 60 }],
    start: [{ mal: 'hand', rubrik: 'En ny giv', text: 'Sjua och tvåa är en av de sämsta starterna som finns. Korten är låga och passar inte ihop.', plats: 'over' }],
    tur: [[{ gor: 'lägg', rubrik: 'Ibland är det bäst att ge upp', text: 'Ester höjer till 60. Lägger du dig förlorar du bara de 20 du redan har lagt i. Tryck på Lägg dig.' }]],
    slut: [
      { rubrik: 'Helt rätt', text: 'Att slänga dåliga kort är halva spelet. Det fungerar åt andra hållet också: lägger alla andra sig får du potten, även med dåliga kort. Det är därför man kan bluffa.', plats: 'mitt' },
      { rubrik: 'Nu spelar du på riktigt', text: 'Alla börjar om med 1 000 marker. Du får tips när det är din tur, och den ljusa knappen är förslaget. Du bestämmer alltid själv.', plats: 'mitt', knapp: 'Börja spela' }
    ]
  }
];
GIVAR.forEach(g => [...g.start, ...g.tur.flat(), ...g.slut].forEach(s => { if (s.lys) s.lys = s.lys.map(k); }));
const ANTAL = GIVAR.reduce((n, g) => n + g.start.length + g.tur.flat().length + g.slut.length, 0);

// Visar en ruta med text och en ljus ring runt det den handlar om.
export class Guide {
  constructor(hoppa) {
    this.nr = 0; this.hoppa = hoppa;
    this.skugga = document.createElement('div'); this.skugga.className = 'guideskugga';
    this.ruta = document.createElement('section'); this.ruta.className = 'guide'; this.ruta.setAttribute('role', 'dialog'); this.ruta.setAttribute('aria-live', 'polite');
    this.flytta = () => this.placera();
    addEventListener('resize', this.flytta);
    this.dolj();
    document.body.append(this.skugga, this.ruta);
  }
  // Löses när spelaren trycker på knappen. Vid egna drag visas bara texten.
  visa(s, mal, { rakna = true } = {}) {
    if (rakna) this.nr++;
    this.steg = s; this.mal = mal;
    const e = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
    const rad = e('div', 'guiderad'), fram = e('div', 'framsteg'), i = e('i');
    i.style.width = this.nr / ANTAL * 100 + '%'; fram.append(i);
    fram.setAttribute('role', 'img'); fram.setAttribute('aria-label', `Steg ${this.nr} av ${ANTAL}`);
    const hoppa = e('button', 'hoppa', 'Hoppa över'); hoppa.onclick = this.hoppa;
    rad.append(fram, hoppa);
    const h = e('h1', '', s.rubrik);
    this.ruta.setAttribute('aria-label', s.rubrik);
    this.ruta.replaceChildren(rad, h, e('p', '', s.text));
    this.ruta.hidden = this.skugga.hidden = false;
    this.skugga.classList.toggle('slapp', !!s.gor);
    this.ruta.style.animation = 'none'; void this.ruta.offsetWidth; this.ruta.style.animation = '';
    let klar;
    if (!s.gor) {
      const k = e('button', 'knapp mork', s.knapp || 'Nästa');
      this.ruta.append(k);
      klar = new Promise(r => { k.onclick = () => { this.dolj(); r(); }; });
      this.placera();
      k.focus({ preventScroll: true });
    } else this.placera();
    return klar;
  }
  placera() {
    if (this.ruta.hidden) return;
    const r = this.mal?.getBoundingClientRect(), st = this.ruta.style, sk = this.skugga.style, p = this.steg.gor ? 'topp' : this.steg.plats;
    if (r) Object.assign(sk, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
    else Object.assign(sk, { left: '50%', top: '-50px', width: '0', height: '0' });
    // Korten ska synas när utfallet förklaras.
    this.skugga.classList.toggle('klar', p === 'botten');
    const hand = document.getElementById('hand');
    hand.style.translate = '';
    Object.assign(st, { top: 'auto', bottom: 'auto' });
    const h = this.ruta.offsetHeight, H = innerHeight;
    if (p === 'topp') st.top = 'calc(env(safe-area-inset-top) + 8px)';
    else if (p === 'botten') st.bottom = 'calc(env(safe-area-inset-bottom) + 10px)';
    else if (p === 'over' && r) st.top = Math.max(8, r.top - h - 20) + 'px';
    else if (p === 'under' && r) st.top = Math.min(H - h - 8, r.bottom + 18) + 'px';
    else st.top = Math.max(8, (H - h) / 2) + 'px';
    if (p === 'botten') {
      // Lyft upp korten så att de syns ovanför rutan.
      const k = hand.firstElementChild.getBoundingClientRect(), bord = document.getElementById('gemensamma').getBoundingClientRect();
      const upp = Math.min(Math.max(0, k.bottom - (H - h - 10) + 6), Math.max(0, k.top - bord.bottom - 6));
      hand.style.translate = `0 ${-upp}px`;
    }
  }
  dolj() { document.getElementById('hand').style.translate = ''; this.ruta.hidden = this.skugga.hidden = true; }
  stang() { document.getElementById('hand').style.translate = ''; removeEventListener('resize', this.flytta); this.skugga.remove(); this.ruta.remove(); }
}
