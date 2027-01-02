// Bordet för Backgammon. Brädet står på höjden så att brickorna blir stora.
import { $, el, ansiktet, lugnt } from './gemensamt.js';
import { regler, fraga as fragaRuta } from './solo.js';
import { BORD, tarning, spelbricka } from './bilder.js';
import * as B from './backgammon.js';
import { registrera } from './sallskap.js';

const sov = ms => new Promise(r => setTimeout(r, lugnt.matches ? Math.min(ms, 400) : ms));
const yta = $('brYta');
let v = null, s = null, fragan = null, L = null, visarRad = false, tar = [], spelar = false;
// Det egna draget medan man flyttar: ställningen, tärningar kvar och gjorda steg.
let drag = null, vald = null;
const namn = i => s.platser[i].namn;

// Spetsarna 1–12 ligger till höger med 1 längst ner, 13–24 till vänster med 24 längst ner.
function matt() {
  const W = yta.clientWidth, H = yta.clientHeight, bar = Math.max(40, Math.min(58, H * 0.085)), R = (H - bar) / 12, d = Math.min(R - 3, (W / 2 - 6) / 5.15, 60);
  L = { W, H, bar, R, d };
}
function plats(p, i, antal) {
  const { W, R, bar, d } = L, hoger = p <= 12, rad = hoger ? 12 - p : p - 13, max = W / 2 - 8 - d, steg = antal > 1 ? Math.min(d, max / (antal - 1)) : d;
  return [hoger ? W - 2 - d - i * steg : 2 + i * steg, rad * R + (rad >= 6 ? bar : 0) + (R - d) / 2];
}
const mitten = (jag, i) => [L.W * (jag ? 0.62 : 0.46) + i * L.d * 0.5, 6 * L.R + (L.bar - L.d) / 2];
function ritaBrade() {
  const { W, H, R, bar } = L; let t = '';
  for (let p = 1; p <= 24; p++) { const rad = p <= 12 ? 12 - p : p - 13, y = rad * R + (rad >= 6 ? bar : 0), x = W / 2 - 14; t += `<path d="${p <= 12 ? `M${W} ${y + 2}L${W - x} ${y + R / 2}L${W} ${y + R - 2}z` : `M0 ${y + 2}L${x} ${y + R / 2}L0 ${y + R - 2}z`}" fill="${p % 2 ? '#0E2F22' : '#7FBFA0'}"/>`; }
  return `<svg class="brbild" viewBox="0 0 ${W} ${H}" aria-hidden="true">${t}<rect y="${6 * R}" width="${W}" height="${bar}" fill="#5A2E17"/></svg>`;
}
function rita() {
  if (!v || !yta.clientWidth) return;
  matt();
  const j = drag?.j ?? v.jag, h = drag?.h ?? v.hon, { d, R, bar } = L;
  yta.style.setProperty('--d', d + 'px');
  yta.innerHTML = ritaBrade();
  const satt = (x, y, mig, klass = '') => { const e = el('div', 'tbricka ' + klass); e.innerHTML = spelbricka(mig); e.style.left = x + 'px'; e.style.top = y + 'px'; yta.append(e); return e; };
  const rorliga = fragan && drag && !spelar ? new Set(B.stegNu(j, h, drag.kvar).map(x => x[0])) : new Set();
  for (let p = 1; p <= 24; p++) {
    for (let i = 0; i < h[p]; i++) satt(...plats(25 - p, i, h[p]), false);
    for (let i = 0; i < j[p]; i++) satt(...plats(p, i, j[p]), true, i === j[p] - 1 ? (vald === p ? 'vald' : rorliga.has(p) && vald === null && !visarRad ? 'kan' : '') : '');
  }
  for (let i = 0; i < h[25]; i++) satt(...mitten(false, i), false);
  for (let i = 0; i < j[25]; i++) satt(...mitten(true, i), true, i === j[25] - 1 && rorliga.size ? (vald === 25 ? 'vald' : 'kan') : '');
  // Tryckytor över hela spetsen, så att man inte behöver pricka brickan.
  if (fragan && drag && !spelar) {
    const mal = vald === null ? new Map() : vagar(vald);
    for (let p = 1; p <= 25; p++) {
      if (!rorliga.has(p) && !mal.has(p)) continue;
      const b = el('button', 'brtryck');
      if (p === 25) b.style.cssText = `left:${L.W * 0.56}px;top:${6 * R}px;width:${L.W * 0.44}px;height:${bar}px`;
      else { const [, y] = plats(p, 0, 1); b.style.cssText = `left:${p <= 12 ? L.W / 2 : 0}px;top:${y - (R - d) / 2}px;width:${L.W / 2}px;height:${R}px`; }
      b.setAttribute('aria-label', mal.has(p) ? `Flytta till plats ${p}` : p === 25 ? 'Din bricka i mitten' : `Din bricka på plats ${p}`);
      if (mal.has(p)) { const n = j[p], r = el('i', 'brring'); const [x, y] = plats(p, n, n + 1); r.style.cssText = `left:${x}px;top:${y}px`; yta.append(r); }
      b.addEventListener('click', () => tryck(p)); yta.append(b);
    }
    if (mal.has(0)) { const b = el('button', 'brav', 'Ta av'); b.style.cssText = `top:${6 * R + 3}px;height:${bar - 6}px`; b.addEventListener('click', () => tryck(0)); yta.append(b); }
  }
  if (visarRad && fragan?.r.drag.vag && drag && !drag.vag.length) pilar(fragan.r.drag.vag);
  const t = el('div', 'brtarn'); t.style.cssText = `top:${6 * R}px;height:${bar}px`;
  const kvar = drag ? [...drag.kvar] : null;
  t.innerHTML = tar.map(x => { let av = false; if (kvar) { const i = kvar.indexOf(x); if (i < 0) av = true; else kvar.splice(i, 1); } return `<span class="${av ? 'av' : ''}">${tarning(x)}</span>`; }).join('');
  yta.append(t);
  if (v.kubPa) { const k = el('div', 'brkub' + (v.agare === 0 ? ' min' : v.agare === 1 ? ' hennes' : ''), String(v.kub === 1 ? 64 : v.kub)); k.setAttribute('aria-label', v.kub === 1 ? 'Dubbleringstärningen, ingen har dubblat' : `Partiet gäller ${v.kub} poäng`); k.style.cssText = `top:${6 * R + 3}px;height:${bar - 6}px;width:${bar - 6}px`; yta.append(k); }
  $('brNamn').replaceChildren(namn(1) + ' ', el('span', '', `${B.steg(h)} steg kvar`));
  $('brAv').textContent = `Du har ${B.steg(j)} steg kvar` + (j[0] || h[0] ? `. Av brädet: du ${j[0]}, ${namn(1)} ${h[0]}` : '');
  $('brPoang').textContent = v.poang.some(Boolean) ? `${v.poang[0]}–${v.poang[1]}` : '';
}
function pilar(vag) {
  let j = v.jag, h = v.hon; const kedjor = [];
  for (const [p, till] of vag) { const k = kedjor.find(x => x.till === p && !x.last); if (k) k.till = till; else kedjor.push({ fran: p, i: j[p] - 1, n: j[p], till }); ({ j, h } = B.flytta(j, h, p, till)); }
  const { d, W } = L, c = ([x, y]) => [x + d / 2, y + d / 2], pa = {}; let t = '';
  for (const k of kedjor) {
    const n = Math.max(v.jag[k.till], 0) + (pa[k.till] = (pa[k.till] || 0) + 1) - 1;
    const a = k.fran === 25 ? c(mitten(true, 0)) : c(plats(k.fran, k.i, k.n)), b = k.till === 0 ? [W - 24, 6 * L.R + L.bar / 2] : c(plats(k.till, n, n + 1));
    const sida = k.fran <= 12 || k.fran === 25 ? -1 : 1, m = [(a[0] + b[0]) / 2 + (Math.abs(a[0] - b[0]) < W / 3 ? sida * d * 1.1 : 0), (a[1] + b[1]) / 2];
    const v0 = Math.atan2(b[1] - m[1], b[0] - m[0]), s2 = x => [b[0] - 15 * Math.cos(v0 + x), b[1] - 15 * Math.sin(v0 + x)], [e, f] = [s2(0.6), s2(-0.6)];
    const bana = `M${a}Q${m} ${b}M${e}L${b}L${f}`;
    t += `<path d="${bana}" stroke="#0E2F22" stroke-width="9"/><path d="${bana}" stroke="#FFD9A0" stroke-width="5"/>`;
  }
  yta.insertAdjacentHTML('beforeend', `<svg class="brbild brpil" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${t}</svg>`);
}
// Alla platser en bricka kan nå med en eller flera tärningar, och vägen dit.
function vagar(fran) {
  const ut = new Map();
  const ga = (j, h, kvar, p, vag) => {
    for (const [f, till, t] of B.stegNu(j, h, kvar)) {
      if (f !== p) continue;
      const ny = [...vag, [f, till, t]];
      if (!ut.has(till)) ut.set(till, ny);
      if (till > 0) { const x = B.flytta(j, h, f, till), k = [...kvar]; k.splice(k.indexOf(t), 1); ga(x.j, x.h, k, till, ny); }
    }
  };
  ga(drag.j, drag.h, drag.kvar, fran, []);
  return ut;
}
function steg(x) {
  drag.forut.push({ j: drag.j, h: drag.h, kvar: drag.kvar, vag: drag.vag });
  const { j, h } = B.flytta(drag.j, drag.h, x[0], x[1]), kvar = [...drag.kvar]; kvar.splice(kvar.indexOf(x[2]), 1);
  Object.assign(drag, { j, h, kvar, vag: [...drag.vag, x] });
}
function tryck(p) {
  if (!fragan || spelar) return;
  const mal = vald === null ? new Map() : vagar(vald);
  if (mal.has(p)) { const fore = drag.forut.length, lage = { j: drag.j, h: drag.h, kvar: drag.kvar, vag: drag.vag }; mal.get(p).forEach(steg); drag.forut.length = fore; drag.forut.push(lage); vald = null; gomTips(); } else if (vald === p) vald = null;
  else if (B.stegNu(drag.j, drag.h, drag.kvar).some(x => x[0] === p)) { vald = p; gomTips(); }
  // Finns bara en bricka att flytta i mitten väljs den direkt.
  if (vald === null && drag.j[25] && B.stegNu(drag.j, drag.h, drag.kvar).length) vald = 25;
  rita(); ritaKnappar();
}
const gomTips = () => { visarRad = false; if (s.hjalp === 'full' && !drag.vag.length) return; $('brTips').replaceChildren(); };
async function gorRadet() {
  if (!fragan || spelar) return;
  spelar = true; visarRad = false; $('brKnappar').replaceChildren(el('p', '', ''));
  const min = fragan;
  while (drag.forut.length) Object.assign(drag, drag.forut.pop());
  for (const x of fragan.r.drag.vag) { steg(x); rita(); await sov(330); if (fragan !== min) return; }
  spelar = false; klart();
}
function klart() { svara({ typ: 'flytta', vag: drag.vag, stallning: drag.j.join() }); }
function svara(d) { if (!fragan) return; const { klar } = fragan; avbryt(); klar(d); }
function ritaKnappar() {
  if (!fragan) return;
  const ut = [], k = (text, under, gor, rek, av) => { const b = el('button', rek ? 'rek' : ''); b.append(el('b', '', text)); if (under) b.append(el('small', '', under)); b.disabled = !!av; b.addEventListener('click', gor); ut.push(b); }, r = fragan.r;
  if (v.fas === 'slag') {
    if (v.kanDubbla) k('Dubbla', `till ${v.kub * 2} poäng`, () => svara({ typ: 'dubbla' }), visarRad && r.drag.typ === 'dubbla');
    k('Slå', 'tärningarna', () => svara({ typ: 'sla' }), !(visarRad && r.drag.typ === 'dubbla'));
  } else if (v.fas === 'svar') {
    k('Ge upp', `förlora ${v.kub}`, () => svara({ typ: 'ge' }), visarRad && r.drag.typ === 'ge');
    k('Ta emot', `spela om ${v.kub * 2}`, () => svara({ typ: 'ta' }), !(visarRad && r.drag.typ === 'ge'));
  } else {
    const slut = !B.stegNu(drag.j, drag.h, drag.kvar).length;
    if (slut && !drag.vag.length) k('Vidare', 'inget går att flytta', klart, true);
    else {
      k('Ångra', '', () => { Object.assign(drag, drag.forut.pop()); vald = null; if (!drag.vag.length && s.hjalp === 'full') return visaRad(); rita(); ritaKnappar(); }, false, !drag.forut.length);
      if (slut) k('Klar', '', klart, true); else if (visarRad) k('Gör draget', tar[0] === tar[1] ? `fyra ${['', 'ettor', 'tvåor', 'treor', 'fyror', 'femmor', 'sexor'][tar[0]]}` : `${tar[0]} och ${tar[1]}`, gorRadet, true);
      else if (s.hjalp !== 'av') k('Tips', '', visaRad);
    }
  }
  $('brKnappar').replaceChildren(...ut);
}
function tips(rubrik, text) { const t = el('div', 'tip'); t.append(el('h1', '', rubrik), el('p', '', text)); $('brTips').replaceChildren(t); }
function visaRad() {
  if (!fragan) return;
  if (drag) while (drag.forut.length) Object.assign(drag, drag.forut.pop());
  visarRad = true; vald = null; tips(fragan.r.rubrik, fragan.r.text); rita(); ritaKnappar();
}
const info = text => { $('brKnappar').replaceChildren(el('p', '', text)); };
function avbryt() { fragan = null; visarRad = false; vald = null; spelar = false; $('brTips').replaceChildren(); }

const bord = {
  vy: 'brade',
  oppna(x) { s = x; drag = null; tar = []; v = null; avbryt(); yta.replaceChildren(); $('brAnsikte').innerHTML = ansiktet(s.platser[1].ans); $('brNamn').textContent = namn(1); info(''); },
  async visa(ny, h, x) {
    const gammal = v, mitt = drag; s = x; avbryt(); info(''); drag = null; $('brSkede').textContent = '';
    if (!h) { v = ny; tar = ny.klar ? [] : ny.fas === 'flytta' ? B.tarningar(ny) : []; $('brSkede').textContent = ny.drag ? '' : ny.tur ? `${namn(1)} börjar` : 'Du börjar'; rita(); return sov(500); }
    const hon = h.i === 1;
    if (h.typ === 'flytta' && hon && gammal) {
      // Visa motståndarens drag steg för steg.
      let j = gammal.hon, k = gammal.jag; v = { ...gammal }; tar = B.tarningar({ t: h.t0 }); rita();
      if (!h.vag.length) { $('brSkede').textContent = 'Kunde inte flytta'; await sov(1100); }
      for (const [p, till] of h.vag) { await sov(380); const y = B.flytta(j, k, p, till); j = y.j; k = y.h; v = { ...v, hon: j, jag: k }; rita(); if (till) { const e = [...yta.querySelectorAll('.tbricka')]; const n = j[till], [X, Y] = plats(25 - till, n - 1, n); e.find(q => Math.abs(parseFloat(q.style.left) - X) < 1 && Math.abs(parseFloat(q.style.top) - Y) < 1)?.classList.add('ny'); } if (y.slog) $('brSkede').textContent = 'Slog din bricka'; }
      await sov(650);
    } else if (h.typ === 'flytta' && mitt) { v = { ...ny, jag: mitt.j, hon: mitt.h }; rita(); await sov(250); }
    if (h.typ === 'dubbla') { v = ny; tar = []; $('brSkede').textContent = hon ? 'Vill dubbla' : ''; rita(); return sov(500); }
    v = ny;
    if (h.typ === 'ta') $('brSkede').textContent = hon ? 'Tog emot' : '';
    if (ny.klar) { rita(); return sov(300); }
    tar = ny.fas === 'flytta' && h.t ? B.tarningar(ny) : ny.fas === 'flytta' ? tar : [];
    rita(); if (h.t) { yta.querySelector('.brtarn')?.classList.add('slas'); await sov(450); }
  },
  fraga(ny, r, x, klar) {
    v = ny; s = x; fragan = { r, klar }; vald = null;
    drag = v.fas === 'flytta' ? { j: v.jag, h: v.hon, kvar: B.tarningar(v), vag: [], forut: [] } : null;
    if (drag) tar = B.tarningar(v);
    const kan = drag && B.stegNu(drag.j, drag.h, drag.kvar).length;
    if (drag?.j[25] && kan && s.hjalp !== 'full') vald = 25;
    if (s.hjalp === 'full' || (s.hjalp === 'viktigt' && r.viktig) || (drag && !kan)) visaRad();
    else { rita(); ritaKnappar(); if (v.fas === 'svar') tips(`${namn(1)} vill dubbla`, `Tar du emot gäller partiet ${v.kub * 2} poäng.`); else if (s.hjalp === 'regler' && drag) tips('Din tur', 'Tryck på en bricka som lyser, och sedan på en ring.'); }
  },
  avbryt, info,
  slut(ny, x) {
    v = ny; s = x;
    const jag = v.vinnare === 0, typ = v.ge ? '' : ['', '', ' Det blev dubbel vinst.', ' Det blev tredubbel vinst.'][v.varde / v.kub] || '';
    const bild = Array.from({ length: 15 }, (_, i) => { const e = el('div', 'tbricka'); e.innerHTML = spelbricka(jag); e.style.cssText = `left:${13 + (i % 5) * 15.5}%;top:${2 + Math.floor(i / 5) * 33}%;--d:${i * 40}ms`; return e; });
    const e = el('div', 'kbkvar'), a = el('div', 'ansikte'), t = el('div'), kvar = 15 - (jag ? v.hon[0] : v.jag[0]);
    a.innerHTML = ansiktet(s.platser[1].ans); t.append(el('b', '', namn(1)), el('span', '', `${v.poang[1]} poäng, du har ${v.poang[0]}`)); e.append(a, t);
    return { bild, rubrik: jag ? 'Du vann!' : `${namn(1)} vann`, text: (v.ge ? (jag ? `${namn(1)} gav upp när du dubblade.` : 'Du gav upp partiet.') : jag ? `Alla dina brickor är av brädet. ${namn(1)} hade ${kvar} kvar.` : `Du hade ${kvar} ${kvar === 1 ? 'bricka' : 'brickor'} kvar.`) + typ + (v.varde > 1 ? ` Partiet gav ${v.varde} poäng.` : ''), extra: [e], nasta: 'Nytt parti' };
  },
  get fragan() { return fragan; }, get drag() { return drag; }, get v() { return v; }
};
const hjalpRegler = efter => regler('backgammon', 'Backgammon', ['Du har de vita brickorna. De går uppför vänstra sidan och nerför högra, hem till rutan längst ner till höger.', 'Slå två tärningar och flytta en bricka för varje. Slår du lika på båda får du flytta fyra gånger.', 'Du får inte ställa dig där motståndaren har två eller fler brickor.', 'En ensam bricka kan bli slagen. Då hamnar den i mitten och måste in på nytt innan du får flytta något annat.', 'När alla dina brickor är i hemmet får du ta av dem. Först med alla 15 av vinner.'], 'Ställ gärna brickorna två och två, så är de trygga. Nivåerna Van och Proffs har också en dubbleringstärning: före ditt slag kan du föreslå att partiet ska gälla dubbelt.', BORD.backgammon(), efter);
registrera({ id: 'backgammon', namn: 'Backgammon', text: 'Spring hem med brickorna före motståndaren.', bild: BORD.backgammon(), max: 2, borja: 'Börja spela', motor: B, bord, regler: hjalpRegler });
$('brHjalp').addEventListener('click', () => fragaRuta('Hjälp', fragan ? 'Tryck på en bricka som lyser, och sedan på en av ringarna.' : 'Vänta på din tur, så kan du få ett tips.', [...(fragan ? [['Visa ett tips', () => visaRad()]] : []), ['Så spelar du', () => hjalpRegler()], ['Stäng']]));
addEventListener('resize', () => { if (!$('brade').hidden) rita(); });
window.givBrade = bord;
