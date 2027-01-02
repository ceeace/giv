// Bordet för Crazy Eights och Chicago.
import { $, el, pkort, BAKSIDA, TECKNING, ansiktet, lugnt } from './gemensamt.js';
import { FARGER, farg } from './motor.js';
import { regler, fraga as fragaRuta } from './solo.js';
import { BORD } from './bilder.js';
import * as C from './crazy.js';
import * as H from './chicago.js';
import { registrera } from './sallskap.js';

const sov = ms => new Promise(r => setTimeout(r, lugnt.matches ? Math.min(ms, 600) : ms));
const stor = t => t[0].toUpperCase() + t.slice(1);
const symbol = (f, k = '') => `<svg class="${k}" viewBox="0 0 24 24" aria-hidden="true" style="fill:${f === 1 || f === 2 ? '#C2392B' : '#12294A'}"><path d="${TECKNING[f]}"/></svg>`;
let v = null, s = null, spel = null, fragan = null, bubblor = [], valda = new Set(), visarRad = false, stickNu = null;
const namn = i => s.platser[i].namn;

// --- Rita ---
function rita() {
  const crazy = spel === 'crazy';
  $('kbInfo').textContent = crazy ? 'Crazy Eights' : v.fas === 'byt1' ? 'Byte 1 av 2' : v.fas === 'byt2' ? 'Byte 2 av 2' : `Stick ${Math.min(5, v.stick + (stickNu ? 0 : 1))} av 5`;
  $('kbMot').className = 'kbmot n' + v.n;
  $('kbMot').replaceChildren(...s.platser.slice(1).map((x, j) => {
    const i = j + 1, e = el('div', 'mot' + (v.tur === i && !stickNu ? ' tur' : '') + (x.online === false ? ' ute' : '')), topp = el('div', 'topp'), a = el('div', 'ansikte'), k = el('div', 'kbkort'), n = el('div', 'namn', x.namn + ' ');
    a.innerHTML = ansiktet(x.ans);
    k.innerHTML = BAKSIDA.repeat(Math.min(v.antal[i], 6));
    topp.append(a, k);
    n.append(el('span', '', crazy ? `${v.antal[i]} kort` : `${v.poang[i]} p`));
    e.append(topp, n, el('div', 'bubbla' + (bubblor[i]?.vinst ? ' vinst' : ''), bubblor[i]?.text || ''));
    return e;
  }));
  ritaMitt(); ritaHand(); ritaRad();
}
function ritaMitt() {
  const m = $('kbMitt');
  if (spel === 'crazy') {
    const lek = el('button', 'kblek'), topp = v.hog.at(-1), t = el('div', 'kbtopp');
    lek.innerHTML = (v.lek + v.hog.length > 1 ? BAKSIDA : '') + '<span>Dra kort</span>';
    lek.disabled = !fragan || !C.farDra(v);
    lek.addEventListener('click', () => svara({ typ: 'dra' }));
    t.append(pkort(topp));
    if (C.arAtta(topp)) { const f = el('span', 'kbfarg'); f.innerHTML = symbol(v.farg) + `<b>${stor(FARGER[v.farg])} gäller</b>`; t.append(f); } else t.append(el('span', '', 'Senaste kortet'));
    return m.replaceChildren(lek, t);
  }
  if (v.fas !== 'spel') {
    const t = el('div', 'kbtext'), p = v.poker;
    t.innerHTML = BAKSIDA;
    const d = el('div');
    if (v.fas === 'byt1') d.append(el('b', '', 'Bäst hand efter bytet'), 'får pokerpoäng');
    else d.append(el('b', '', p.p ? `${p.vinnare.map(namn).join(' och ')} fick ${p.p} p` : 'Ingen fick poäng'), p.p ? `för ${p.ord}` : 'Ingen hade ens ett par');
    t.append(d);
    return m.replaceChildren(t);
  }
  // Sticket: en plats per spelare, i den ordning de lägger.
  const bord = stickNu?.bord ?? v.bord, forst = bord[0]?.i ?? v.tur;
  m.replaceChildren(...Array.from({ length: v.n }, (_, j) => {
    const i = (forst + j) % v.n, x = bord.find(y => y.i === i), e = el('div', 'kbstick' + (stickNu?.vinnare === i ? ' vann' : ''));
    e.append(x ? pkort(x.k) : el('div', 'kbplats'), el('span', '', namn(i)));
    return e;
  }));
}
function ritaHand() {
  const h = $('kbHand'), n = v.egna.length, B = h.clientWidth || 390, H0 = h.clientHeight || 170;
  const hojd = Math.min(H0 - 46, 150), w = hojd * 0.71, steg = n > 1 ? Math.min(w * (n > 6 ? 0.52 : 0.66), (B - w - 54) / (n - 1)) : 0, vin = n > 1 ? Math.min(5, 26 / n) : 0;
  h.style.setProperty('--h', hojd + 'px'); h.style.setProperty('--w', w + 'px');
  const min = !!fragan, byt = spel === 'chicago' && v.fas !== 'spel';
  const ok = !min ? null : spel === 'crazy' ? C.spelbara(v) : byt ? v.egna : H.lagliga(v.egna, v.bord);
  const rek = min && visarRad ? fragan.r.drag : null;
  h.replaceChildren(...v.egna.map((k, i) => {
    const e = pkort(k), knapp = el('button', 'kbk'), a = i - (n - 1) / 2;
    const upp = byt ? valda.has(k) : rek?.k === k;
    knapp.style.cssText = `left:${(B - w) / 2 + a * steg}px;rotate:${a * vin}deg;translate:0 ${Math.abs(a) ** 1.6 * vin * 0.55 - (upp ? 20 : 0)}px`;
    knapp.classList.toggle('nej', !!ok && !ok.includes(k));
    if (rek && !byt && rek.k === k) e.classList.add('lys');
    if (rek && byt && !rek.kort.includes(k)) e.classList.add('lys');
    knapp.setAttribute('aria-label', C.namn(k) + (byt && valda.has(k) ? ', byts' : ''));
    if (byt) knapp.setAttribute('aria-pressed', valda.has(k));
    knapp.append(e);
    knapp.addEventListener('click', () => tryck(k, knapp));
    return knapp;
  }));
}
function ritaRad() {
  const [a, b] = $('kbRad').children;
  if (spel === 'crazy') {
    a.textContent = fragan ? 'Din tur' : '';
    b.textContent = v.vinster.some(Boolean) ? `Vinster: ${v.vinster.map((x, i) => `${namn(i)} ${x}`).join(', ')}` : fragan ? `${C.spelbara(v).length} av ${v.egna.length} kort passar` : '';
  } else {
    const h = v.mina5 ?? v.egna, o = H.rad && h.length === 5 ? ordnamn(h) : '';
    a.textContent = v.fas === 'spel' ? 'Sista sticket ger 5 p' : o;
    b.replaceChildren('Du har ', el('b', '', v.poang[0] + ' p'), ' av 52');
  }
}
const ordnamn = h => stor(H.har(h));

// --- Min tur ---
function tryck(k, knapp) {
  if (!fragan) return;
  if (spel === 'chicago' && v.fas !== 'spel') { valda.has(k) ? valda.delete(k) : valda.add(k); ritaHand(); return ritaKnappar(); }
  const ok = spel === 'crazy' ? C.spelbara(v) : H.lagliga(v.egna, v.bord);
  if (!ok.includes(k)) {
    knapp.classList.remove('skaka'); knapp.getBoundingClientRect(); knapp.classList.add('skaka');
    return tips('Kortet passar inte', fragan.r.lage);
  }
  if (spel === 'crazy' && C.arAtta(k)) return valjFarg(k);
  svara({ typ: 'lagg', k });
}
function valjFarg(k) {
  const kvar = v.egna.filter(x => x !== k), n = f => kvar.filter(x => farg(x) === f && !C.arAtta(x)).length;
  const basta = fragan.r.alt.filter(a => a.d.k === k).sort((a, b) => b.chans - a.chans)[0]?.d.farg, hjalp = s.hjalp === 'full';
  $('fargText').textContent = !kvar.length ? 'Det är ditt sista kort, så du har redan vunnit.' : hjalp && basta !== undefined ? `${stor(FARGER[basta])} ger dig bäst chans att lägga nästa gång.` : 'De andra måste följa färgen du väljer.';
  $('fargVal').replaceChildren(...[0, 1, 2, 3].map(f => {
    const b = el('button', hjalp && f === basta ? 'bast' : ''); b.innerHTML = symbol(f) + `<b>${stor(FARGER[f])}</b><small>${n(f) ? `du har ${n(f)}` : 'du har inga'}</small>`;
    b.addEventListener('click', () => { $('fargRuta').close(); svara({ typ: 'lagg', k, farg: f }); });
    return b;
  }));
  $('fargRuta').showModal();
}
function svara(d) {
  if (!fragan) return;
  const { klar } = fragan;
  avbryt(); klar(d);
}
function ritaKnappar() {
  const ut = [], k = (text, under, d, rek) => { const b = el('button', rek ? 'rek' : ''); b.append(el('b', '', text)); if (under) b.append(el('small', '', under)); b.addEventListener('click', typeof d === 'function' ? d : () => svara(d)); ut.push(b); };
  if (!fragan) return;
  const r = fragan.r, visar = visarRad;
  if (spel === 'crazy') {
    if (C.farDra(v)) k('Dra kort', v.dragna ? `${v.dragna} av 3 dragna` : '', { typ: 'dra' }, visar && r.drag.typ === 'dra');
    else if (!C.spelbara(v).length || v.dragna >= 3) k('Pass', 'turen går vidare', { typ: 'pass' }, !C.spelbara(v).length);
    if (visar && r.drag.typ === 'lagg') k(r.rubrik, '', () => svara(r.drag), true);
  } else if (v.fas !== 'spel') {
    if (valda.size) k('Behåll alla', '', { typ: 'byt', kort: [] });
    k(valda.size ? `Byt ${valda.size} kort` : 'Behåll alla', valda.size ? '' : 'eller tryck på kort att byta', () => svara({ typ: 'byt', kort: [...valda] }), true);
  } else if (visar) k(r.rubrik, '', () => svara(r.drag), true);
  if (ut.length) $('kbKnappar').replaceChildren(...ut); else info('Tryck på kortet du vill lägga');
}
function tips(rubrik, text) {
  const t = el('div', 'tip');
  t.append(el('h1', '', rubrik), el('p', '', text));
  $('kbTips').replaceChildren(t);
}
const info = text => { $('kbKnappar').replaceChildren(el('p', '', text)); };
function visaRad() { visarRad = true; valda = new Set(fragan.r.drag.kort || []); tips(fragan.r.rubrik, fragan.r.text); ritaHand(); ritaKnappar(); }
function avbryt() { fragan = null; visarRad = false; valda = new Set(); if ($('fargRuta').open) $('fargRuta').close(); $('kbTips').replaceChildren(); }

const bord = {
  vy: 'kortbord',
  oppna(x) { s = x; bubblor = []; stickNu = null; avbryt(); $('kbHand').replaceChildren(); $('kbMitt').replaceChildren(); $('kbMot').replaceChildren(); info(''); },
  async visa(ny, h, x) {
    const gammal = v; v = ny; s = x; stickNu = null; avbryt(); info('');
    if (!h) { bubblor = []; rita(); return sov(300); }
    const i = h.i;
    if (h.typ === 'byt') { bubblor[i] = { text: h.antal ? `bytte ${h.antal} kort` : 'behöll alla' }; }
    if (h.typ === 'dra') bubblor[i] = { text: 'drog ett kort' };
    if (h.typ === 'pass') bubblor[i] = { text: 'pass' };
    if (h.typ === 'lagg' && spel === 'crazy') bubblor[i] = { text: C.arAtta(h.k) ? `valde ${FARGER[h.farg]}` : `la ${C.namn(h.k)}` };
    if (spel === 'chicago' && h.typ === 'lagg') { if (gammal?.fas !== 'spel' || !gammal.bord.length) bubblor = []; bubblor[i] = { text: gammal?.bord.length ? (farg(h.k) === farg(gammal.bord[0].k) ? 'följde färg' : 'kunde inte följa') : 'började' }; }
    if (h.stick) { stickNu = h.stick; bubblor[h.stick.vinnare] = { text: 'tog sticket', vinst: true }; }
    rita();
    // Det egna nya kortet dyker upp från leken.
    if (!i && h.hemligt) { const nya = h.hemligt.nya ?? [h.hemligt.k]; [...$('kbHand').children].forEach(b => { if (nya.includes(+b.firstElementChild.dataset.k)) b.firstElementChild.classList.add('in'); }); }
    if (h.typ === 'lagg') ($('kbMitt').querySelector(spel === 'crazy' ? '.kbtopp .pk' : `.kbstick:nth-child(${(stickNu?.bord ?? v.bord).length}) .pk`))?.classList.add(i ? 'ner' : 'upp');
    await sov(i ? 650 : 350);
    if (h.stick) { await sov(1100); stickNu = null; if (!h.slut) { bubblor = []; rita(); } }
    if (h.poker && !h.slut) {
      const p = h.poker, vem = p.vinnare.map(namn).join(' och ');
      tips(p.p ? `${vem} har bäst hand` : 'Ingen har ens ett par', p.p ? `${stor(p.ord)} ger ${p.p} poäng. Nu får alla byta en gång till.` : 'Ingen får poäng. Nu får alla byta en gång till.');
      bubblor = []; p.p && p.vinnare.forEach(j => { bubblor[j] = { text: `${p.ord}, +${p.p} p`, vinst: true }; });
      rita(); await sov(2600); $('kbTips').replaceChildren(); bubblor = []; rita();
    }
    if (h.spel) { bubblor = []; rita(); }
  },
  fraga(ny, r, x, klar) {
    v = ny; s = x; fragan = { r, klar };
    visarRad = s.hjalp === 'full' || (s.hjalp === 'viktigt' && r.viktig);
    if (visarRad && s.hjalp === 'full') return rita(), visaRad();
    rita();
    if (visarRad) visaRad(); else { if (s.hjalp === 'regler') tips('Din tur', r.lage); ritaKnappar(); }
  },
  avbryt, info,
  slut(ny, x) {
    v = ny; s = x;
    if (spel === 'crazy') {
      const jag = v.vinnare === 0;
      const bild = [pkort(v.hog.at(-1))]; bild[0].style.cssText = 'left:50%;top:6%;margin-left:calc(var(--w)*-.5);rotate:-5deg;--d:0ms';
      return { bild, rubrik: jag ? 'Du vann!' : `${namn(v.vinnare)} vann`, text: jag ? (v.egna.length ? 'Ingen kunde lägga mer, och du hade lägst summa kvar.' : `${stor(C.namn(v.hog.at(-1)))} var ditt sista kort.`) : `Du hade ${v.egna.length} kort kvar.`, extra: kvarvarande() };
    }
    const mina = v.rader.filter(r => r.i === 0), p = mina.reduce((a, r) => a + r.p, 0);
    const bild = v.hander[0].map((k, i) => { const e = pkort(k); e.style.cssText = `left:${6 + i * 18}%;top:${6 + Math.abs(i - 2) * 3}%;rotate:${(i - 2) * 5}deg;--d:${i * 70}ms`; return e; });
    return { bild, rubrik: v.matchklar ? (v.vinnare ? `${namn(v.vinnare)} vann matchen` : 'Du vann matchen!') : p ? `${p} poäng till dig` : 'Inga poäng den här gången', text: v.matchklar ? 'Först till 52 är avgjort.' : '', extra: stallning(), nasta: v.matchklar ? 'Ny match' : 'Nästa giv' };
  },
  get v() { return v; }, get fragan() { return fragan; }
};
function kvarvarande() {
  return s.platser.slice(1).map((x, j) => {
    const e = el('div', 'kbkvar'), a = el('div', 'ansikte'), t = el('div'), h = el('div', 'kbrest'), kvar = v.hander[j + 1];
    a.innerHTML = ansiktet(x.ans); t.append(el('b', '', x.namn), el('span', '', kvar.length ? `${kvar.length} kort kvar` : 'Alla kort borta'));
    h.append(...kvar.slice(0, 7).map(k => pkort(k))); e.append(a, t, h); return e;
  });
}
function stallning() {
  const r = el('div', 'kbrader');
  r.append(...v.rader.map(x => { const d = el('div'); d.append(el('span', '', `${namn(x.i)}: ${x.text[0].toLowerCase()}${x.text.slice(1)}`), el('b', '', '+' + x.p)); return d; }));
  const t = el('div', 'kbtavla');
  t.append(...v.poang.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p).map(({ p, i }) => {
    const d = el('div', i ? '' : 'du'), a = el('div', 'ansikte'), m = el('div', 'matare'), f = el('i');
    a.innerHTML = i ? ansiktet(s.platser[i].ans) : '<b>Du</b>'; f.style.width = Math.min(100, p / 52 * 100) + '%'; m.append(f); d.append(a, m, el('b', '', p)); return d;
  }));
  return [r, t];
}

// --- Registrera spelen ---
const crazyRegler = efter => regler('crazy', 'Crazy Eights', ['Målet är att bli av med alla kort först.', 'Lägg ett kort i samma färg eller med samma valör som det översta kortet.', 'En åtta passar alltid. Då väljer du vilken färg som ska gälla.', 'Har du inget som passar drar du kort, högst tre. Går det ändå inte säger du pass.'], 'Spara gärna åttorna till slutet, när du behöver dem som mest.', BORD.crazy(), efter);
const chicagoRegler = efter => regler('chicago', 'Chicago', ['Alla får fem kort. Du får byta valfria kort två gånger.', 'Efter det första bytet får den som har bäst pokerhand poäng: par 1, två par 2, triss 3, stege 4, färg 5, kåk 6, fyrtal 7 och färgstege 8.', 'Sedan spelar ni fem stick. Lägg ett kort i samma färg som det första om du kan. Högst kort i den färgen tar sticket.', 'Den som tar det sista sticket får 5 poäng.', 'Till slut får den bästa pokerhanden poäng en gång till. Först till 52 vinner.'], 'Ett högt kort på slutet är ofta värt mer än ett par. En royal flush vinner hela matchen.', BORD.chicago(), efter);
const gemensamt = { max: 4, borja: 'Dela ut korten' };
const omslag = id => ({ ...bord, oppna(x) { spel = id; document.getElementById('kortbord').dataset.spel = id; bord.oppna(x); } });
registrera({ ...gemensamt, id: 'crazy', namn: 'Crazy Eights', text: 'Bli av med korten. Åttan passar alltid.', bild: BORD.crazy(), motor: C, bord: omslag('crazy'), regler: crazyRegler });
registrera({ ...gemensamt, id: 'chicago', namn: 'Chicago', text: 'Pokerhänder och stick, först till 52.', bild: BORD.chicago(), motor: H, bord: omslag('chicago'), regler: chicagoRegler });
$('kbHjalp').addEventListener('click', () => fragaRuta('Hjälp', fragan ? fragan.r.lage : 'Vänta på din tur, så kan du få ett tips.', [...(fragan ? [['Visa ett tips', visaRad]] : []), ['Så spelar du', spel === 'crazy' ? crazyRegler : chicagoRegler], ['Stäng']].map(([t, g]) => [t, g && (() => g())])));
addEventListener('resize', () => { if (!$('kortbord').hidden && v) ritaHand(); });
window.givKort = bord;
