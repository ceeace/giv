// Bordet för Klondike: ritar korten, tar emot tryck och drag, och visar hjälpen.
import { $, el, minne, visa, kort, BAKSIDA, TECKNING, lugnt, slumpa, klocka, valgrupp } from './gemensamt.js';
import { FARGER, TECKEN, valor, farg } from './motor.js';
import { NIVAER } from './ai.js';
import * as K from './klondike.js';
import { LOSBARA } from './givar.js';
import { BORD } from './bilder.js';
import { Tid, fraga, regler, harLast, slutskarm, rekord } from './solo.js';

const HJALP = [
  ['Full hjälp', 'Du får förslag på drag och varför de är bra. Given går alltid att lösa.'],
  ['Mycket hjälp', 'Du får ett förslag när du stannar upp. Given går alltid att lösa.'],
  ['Lite hjälp', 'Tips bara när du trycker på knappen. Given kan vara omöjlig att lösa.'],
  ['Ingen hjälp', 'Inga tips, och givar som kanske inte går att lösa.']
];
const val = minne.las('klondike-val', { niva: 0, drar: 1 });
let s = null, historik = [], drag = 0, niva = 0, stat = null, tips = null, vag = null, sover = 0, upptagen = false, forlorad = false;
const tid = new Tid('klondike', () => ritaHuvud());
const bord = $('klondikeBord');

// --- Startsidan ---
$('klondikeStart').querySelector('.startbild').innerHTML = BORD.klondike();
[...$('klondikePlatser').children].slice(0, 4).forEach((p, f) => { p.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TECKNING[f]}"/></svg>`; });
function visaStart() {
  const rita = () => {
    valgrupp($('klondikeNiva'), 'klondikeNiva', NIVAER.map((t, i) => [i, t]), val.niva, v => { val.niva = v; minne.spara('klondike-val', val); rita(); });
    valgrupp($('klondikeDrar'), 'klondikeDrar', [[1, 'Ett i taget'], [3, 'Tre i taget']], val.drar, v => { val.drar = v; minne.spara('klondike-val', val); });
    [$('klondikeHjalpRubrik').textContent, $('klondikeHjalp').textContent] = HJALP[val.niva];
  };
  rita();
  $('klondikeFortsatt').hidden = !minne.las('klondike', null);
  visa('klondikeStart');
}
$('klondikeLagg').addEventListener('click', () => nyGiv());
$('klondikeFortsatt').addEventListener('click', fortsatt);

function nyGiv(fro) {
  niva = val.niva;
  const l = LOSBARA[val.drar], lista = niva === 0 ? l.latt : niva === 1 ? [...l.latt, ...l.gar] : null;
  // Samma giv ska inte komma tillbaka förrän många andra har spelats.
  const nyss = minne.las('klondike-nyss', []);
  if (fro === undefined) {
    const nya = lista?.filter(f => !nyss.includes(f));
    fro = lista ? nya[slumpa(nya.length)] : 1e6 + slumpa(4e9);
    minne.spara('klondike-nyss', [fro, ...nyss].slice(0, 200));
  }
  borja({ s: K.ny(fro, val.drar), niva, historik: [], drag: 0, tid: 0, stat: { angrat: 0, tips: 0, varv: 0, vanda: 0 } }, true);
}
function samma() { const { fro, drar } = s; borja({ s: K.ny(fro, drar), niva, historik: [], drag: 0, tid: 0, stat: { angrat: 0, tips: 0, varv: 0, vanda: 0 } }, true); }
export function fortsatt() { const x = minne.las('klondike', null); if (x) borja(x, false); }
function borja(x, dela) {
  ({ s, niva, historik, drag, stat } = x);
  tips = vag = null; upptagen = false; forlorad = false;
  skapaKort();
  visa('klondike');
  tid.starta(x.tid, 'klondike');
  if (dela) { ordna(true); bord.offsetWidth; }
  bord.classList.toggle('delar', dela);
  const klar = () => { spara(); efterDrag(); };
  ritaKnappar(); ordna();
  if (dela) setTimeout(() => bord.classList.remove('delar'), 900);
  if (niva < 2 && !harLast('klondike')) visaRegler(klar); else klar();
}
const spara = () => { if (s) { minne.spara('klondike', { s, niva, historik: historik.slice(-150), drag, tid: tid.s, stat }); minne.spara('senast', 'klondike'); } };
addEventListener('pagehide', () => { if (!$('klondike').hidden && !K.klar(s)) spara(); });
addEventListener('vy', e => { clearTimeout(sover); if (e.detail === 'valj' && s && !K.klar(s)) spara(); });

// --- Korten på bordet ---
const delar = new Map();
function skapaKort() {
  if (delar.size) return;
  for (let k = 0; k < 52; k++) {
    const e = kort(k, 'pk');
    const liten = e.querySelector('svg').cloneNode(true); liten.classList.add('mini');
    e.querySelector('b').after(liten);
    e.insertAdjacentHTML('beforeend', BAKSIDA);
    delar.set(k, e); bord.append(e);
  }
}
let matt = null;
// Räknar ut var varje kort ska ligga och flyttar dit dem.
function ordna(iHogen = false) {
  if (!s) return;
  const B = bord.clientWidth, H = bord.clientHeight;
  if (!B) return;
  const g = B > 500 ? 8 : 4, w = Math.min((B - 14 - g * 6) / 7, 92, H / 7), h = Math.round(w * 1.4), x0 = (B - w * 7 - g * 6) / 2;
  const X = i => x0 + i * (w + g), y1 = 12, y2 = y1 + h + 30;
  bord.style.setProperty('--h', h + 'px'); bord.style.setProperty('--w', w + 'px');
  matt = { w, h, X, y1, y2, H };
  const satt = (k, x, y, z, upp = true) => {
    const e = delar.get(k);
    e.style.transform = `translate(${x}px,${y}px)`; e.style.zIndex = z;
    e.classList.toggle('ned', !upp); e.toggleAttribute('data-upp', upp);
    e.style.setProperty('--d', z * 12 + 'ms');
  };
  [...$('klondikePlatser').children].forEach((p, i) => { p.style.transform = `translate(${X(i < 4 ? i : 6)}px,${y1}px)`; });
  $('klondikeAntal').style.transform = `translate(${X(6)}px,${y1 + h + 4}px)`;
  if (iHogen) { for (let k = 0; k < 52; k++) satt(k, X(6), y1, k, false); return; }
  s.lek.forEach((k, i) => satt(k, X(6), y1, i, false));
  const visas = s.drar === 3 ? 3 : 2;
  s.hog.forEach((k, i) => { const fram = Math.max(0, i - s.hog.length + visas), antal = Math.min(s.hog.length, visas); satt(k, X(5) - (antal - 1 - Math.min(fram, antal - 1)) * w * 0.4, y1, 60 + i); });
  s.hem.forEach((n, f) => { for (let r = 0; r < n; r++) satt(((r + 12) % 13) * 4 + f, X(f), y1, r); });
  const ruta = $('klondikeTips'), plats = H - y2 - 12 - (ruta.hidden ? 0 : ruta.offsetHeight + 12);
  s.kol.forEach((v, i) => {
    let d = h * 0.23, u = h * 0.4;
    const behov = v.ned.length * d + Math.max(0, v.upp.length - 1) * u, far = Math.max(plats - h, h);
    if (behov > far) { d *= Math.max(0.45, far / behov); u = Math.min(u, Math.max(h * 0.28, (far - v.ned.length * d) / Math.max(1, v.upp.length - 1))); }
    v.ned.forEach((k, j) => satt(k, X(i), y2 + j * d, j, false));
    v.upp.forEach((k, j) => satt(k, X(i), y2 + v.ned.length * d + j * u, v.ned.length + j));
  });
  $('klondikeAntal').textContent = s.lek.length ? s.lek.length + ' kvar' : '';
  $('klondikeHog').classList.toggle('vand', !s.lek.length && s.hog.length > 0);
  $('klondikeHog').setAttribute('aria-label', s.lek.length ? 'Dra kort från högen' : s.hog.length ? 'Vänd högen och börja om' : 'Högen är slut');
  ritaHuvud();
}
const ritaHuvud = () => { $('klondikeInfo').textContent = `${klocka(tid.s)}   ${drag} drag`; };
addEventListener('resize', () => { if (!$('klondike').hidden) ordna(); });
addEventListener('vy', e => { if (e.detail === 'klondike') ordna(); });

// Var ligger kortet i spelet, och hur många följer med?
function hitta(k) {
  if (s.hog.at(-1) === k) return { fran: 'hog' };
  for (let i = 0; i < 7; i++) { const j = s.kol[i].upp.indexOf(k); if (j >= 0) return { fran: 'kol', i, antal: s.kol[i].upp.length - j }; }
  const f = farg(k);
  return s.hem[f] && K.rang(k) === s.hem[f] - 1 ? { fran: 'hem', i: f } : null;
}

// --- Dragen ---
function gor(d) {
  if (!K.tillatet(s, d)) return false;
  historik.push(packa(s)); if (historik.length > 300) historik.shift();
  if (d.typ === 'dra' && !s.lek.length) stat.varv++;
  const v = K.gor(s, d);
  stat.vanda += v;
  if (v && s.kol.every(x => !x.ned.length)) stat.allaUppe = drag + 1;
  drag++;
  // Följer man förslaget gäller resten av vägen fortfarande.
  vag = vag && JSON.stringify(vag[0]?.d) === JSON.stringify(d) ? vag.slice(1) : null;
  efterDrag();
  return true;
}
// Historiken sparas kort, för den kan bli lång.
const packa = x => JSON.stringify([x.lek, x.hog, x.hem, x.kol.map(v => [v.ned, v.upp])]);
function angra() {
  const f = historik.pop();
  if (!f || upptagen) return;
  const [lek, hog, hem, kol] = JSON.parse(f);
  Object.assign(s, { lek, hog, hem, kol: kol.map(([ned, upp]) => ({ ned, upp })) });
  stat.angrat++; drag++; vag = null;
  efterDrag();
}
function efterDrag() {
  tips = null; clearTimeout(sover);
  $('klondikeTips').hidden = true; slack();
  if (K.klar(s)) { ordna(); return vinst(); }
  spara();
  const skord = K.kanSkordas(s);
  if (skord) { ordna(); visaTips('Alla kort är vända', 'Nu går resten av sig själv. Tryck på knappen, så läggs korten hem.'); return ritaKnappar(skord); }
  ritaKnappar();
  if (niva === 0) foresla(); else {
    ordna();
    const f = K.forslag(s);
    if (!f.length && niva < 3) fast();
    else if (niva === 1) sover = setTimeout(() => { if (!$('klondike').hidden && !document.querySelector('dialog[open]')) foresla(); }, 12000);
  }
}
async function skorda(v) {
  upptagen = true; $('klondikeTips').hidden = true; $('klondikeKnappar').inert = true;
  for (const x of v) {
    if ($('klondike').hidden) break;
    K.gor(s, x.d); drag++; ordna();
    await new Promise(r => setTimeout(r, lugnt.matches ? 20 : x.skal === 'dra' ? 45 : 85));
  }
  upptagen = false; $('klondikeKnappar').inert = false;
  if (K.klar(s)) vinst(); else spara();
}

// --- Hjälpen ---
const ORD = { J: 'knekt', Q: 'dam', K: 'kung', A: 'ess' };
const namn = k => `${FARGER[farg(k)]} ${ORD[TECKEN[valor(k)]] || TECKEN[valor(k)]}`;
function forklara(x) {
  const k = x.skal === 'dra' ? null : K.korten(s, x.d)[0], mal = x.d.till === 'kol' ? s.kol[x.d.j].upp.at(-1) : undefined;
  const pa = mal !== undefined ? ` till ${namn(mal)}` : '';
  switch (x.skal) {
    case 'hem': return [`Lägg ${namn(k)} hem`, K.rang(k) === 0 ? 'Ess läggs alltid uppe till vänster. Sedan bygger du vidare med tvåan i samma färg.' : 'Kortet är nästa i sin färg, så det får ligga uppe till vänster.'];
    case 'vandhem': return [`Lägg ${namn(k)} hem`, 'Kortet är nästa i sin färg. Dessutom vänds ett nytt kort där det låg.'];
    case 'vand': return [`Flytta ${namn(k)}${pa}`, `${K.rod(k) ? 'Rött kort får ligga på svart' : 'Svart kort får ligga på rött'} som är ett högre. Då vänds ett nytt kort, och det är så du kommer vidare.`];
    case 'kungvand': return [`Flytta ${namn(k)} till den tomma platsen`, 'Bara en kung får ligga på en tom plats. Då vänds ett nytt kort där den låg.'];
    case 'kung': return [`Lägg ${namn(k)} på den tomma platsen`, 'Bara en kung får ligga där, och nu kan du bygga vidare på den.'];
    case 'hog': return [`Lägg ${namn(k)}${pa}`, 'Kortet passar, och nästa kort i högen kommer fram.'];
    case 'tom': return [`Flytta ${namn(k)}${pa}`, 'Då blir platsen tom, och du har en kung som kan flytta dit.'];
    case 'frigor': return [`Flytta ${namn(k)}${pa}`, 'Då kommer kortet under fram, och det kan läggas hem.'];
    default: return s.lek.length ? ['Dra från högen', 'Inget på bordet för dig framåt just nu, men det finns hjälp i högen.'] : ['Vänd högen', 'Högen är slut. Tryck där den låg, så börjar den om.'];
  }
}
function basta() {
  if (!vag?.length) vag = K.losning(s, { ms: 70 });
  forlorad = !vag;
  if (vag) return vag[0];
  return K.forslag(s)[0] ?? null;
}
function foresla(bett = false) {
  const x = basta();
  if (bett) stat.tips++;
  if (!x) { ordna(); return fast(); }
  tips = x;
  visaTips(...forklara(x));
  ritaKnappar();
  const e = x.d.typ === 'dra' ? [$('klondikeHog')] : [...K.korten(s, x.d).slice(0, 1).map(k => delar.get(k)), x.d.till === 'hem' ? $('klondikePlatser').children[farg(K.korten(s, x.d)[0])] : s.kol[x.d.j].upp.length ? delar.get(s.kol[x.d.j].upp.at(-1)) : null];
  e.forEach(y => y?.classList.add('lys'));
  if (x.d.till === 'hem') { const f = farg(K.korten(s, x.d)[0]), n = s.hem[f]; if (n) delar.get(((n - 1 + 12) % 13) * 4 + f).classList.add('lys'); }
}
function fast() {
  visaTips('Det går inte vidare härifrån', historik.length ? 'Inga drag hjälper längre. Ångra några steg och prova en annan väg, eller ta en ny giv.' : 'Den här given går inte att lösa. Ta en ny giv.');
  ritaKnappar();
}
function visaTips(rubrik, text) {
  const t = $('klondikeTips');
  t.replaceChildren(el('h1', '', rubrik), el('p', '', text));
  t.hidden = false; ordna();
}
const slack = () => bord.querySelectorAll('.lys').forEach(e => e.classList.remove('lys'));

function ritaKnappar(skord = null) {
  const k = (text, gorDet, klass = '', av = false) => { const b = el('button', klass); b.append(el('b', '', text)); b.disabled = av; b.addEventListener('click', gorDet); return b; };
  const ut = [k('Ångra', angra, '', !historik.length)];
  if (skord) ut.push(k('Lägg hem allt', () => skorda(skord), 'rek'));
  else if (tips) ut.push(k('Gör draget', () => { if (!upptagen && tips) gor(tips.d); }, 'rek'));
  else if (niva < 3) ut.push(k('Tips', () => foresla(true)));
  ut.push(k('Ny giv', franga));
  $('klondikeKnappar').replaceChildren(...ut);
}
function franga() {
  if (drag < 3) return nyGiv();
  fraga('Vill du ta en ny giv?', 'Given du spelar nu försvinner.', [['Ny giv', () => nyGiv()], ['Börja om samma giv', samma], ['Fortsätt spela']]);
}

// --- Tryck och drag med fingret ---
let drar = null;
bord.addEventListener('pointerdown', e => {
  if (upptagen || drar || e.button) return;
  // Läget avgör, inte kortet: ett kort på väg från högen ska inte fånga nästa tryck.
  const r = bord.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (px >= matt.X(6) - 2 && py <= matt.y1 + matt.h + 20) { e.preventDefault(); gor({ typ: 'dra' }); return; }
  const m = e.target.closest('.pk');
  if (!m) return;
  const k = +m.dataset.k, fran = m.hasAttribute('data-upp') ? hitta(k) : null;
  if (!fran) return;
  e.preventDefault();
  const e2 = K.korten(s, fran).map(x => delar.get(x));
  drar = { id: e.pointerId, x: e.clientX, y: e.clientY, fran, delar: e2, start: e2.map(d => new DOMMatrix(getComputedStyle(d).transform)), rort: false };
  bord.setPointerCapture(e.pointerId);
});
bord.addEventListener('pointermove', e => {
  if (!drar || e.pointerId !== drar.id) return;
  const dx = e.clientX - drar.x, dy = e.clientY - drar.y;
  if (!drar.rort && Math.hypot(dx, dy) < 7) return;
  drar.rort = true; drar.dx = dx; drar.dy = dy;
  drar.delar.forEach((d, i) => { d.classList.add('dras'); d.style.zIndex = 500 + i; d.style.transform = `translate(${drar.start[i].e + dx}px,${drar.start[i].f + dy}px)`; });
});
const slapp = e => {
  if (!drar || e.pointerId !== drar.id) return;
  const d = drar; drar = null;
  d.delar.forEach(x => x.classList.remove('dras'));
  if (e.type === 'pointercancel') return ordna();
  if (!d.rort) {
    const m = d.fran.fran === 'hem' ? null : K.bastaMal(s, d.fran);
    if (!m || !gor(m)) d.delar.forEach(x => { x.classList.remove('skaka'); x.getBoundingClientRect(); x.classList.add('skaka'); });
    return;
  }
  // Närmaste plats där korten får ligga.
  const x = d.start[0].e + d.dx, y = d.start[0].f + d.dy, { w, h, X, y1, y2 } = matt;
  const mal = [];
  if (d.delar.length === 1) mal.push([{ typ: 'flytta', ...d.fran, till: 'hem' }, Math.hypot(x - X(farg(+d.delar[0].dataset.k)), y - y1), y < y1 + h * 0.75 && x < X(4)]);
  s.kol.forEach((v, j) => mal.push([{ typ: 'flytta', ...d.fran, till: 'kol', j }, Math.abs(x - X(j)), Math.abs(x - X(j)) < w * 0.85 && y > y2 - h * 0.7]));
  const ratt = mal.filter(([m, , nara]) => nara && K.tillatet(s, m)).sort((a, b) => a[1] - b[1])[0];
  if (!ratt || !gor(ratt[0])) ordna();
};
bord.addEventListener('pointerup', slapp);
bord.addEventListener('pointercancel', slapp);
// Tangentbord och skärmläsare. Tryck med fingret tas om hand ovan.
$('klondikeHog').addEventListener('click', e => { if (!upptagen && e.detail === 0) gor({ typ: 'dra' }); });

// --- Reglerna och slutet ---
function visaRegler(efter) {
  regler('klondike', 'Klondike', [
    'Målet är att lägga hem alla kort uppe till vänster, en hög per färg, från ess till kung.',
    'På bordet lägger du korten i fallande ordning, varannan röd och svart. Röd sjua får ligga på svart åtta.',
    'När ett dolt kort blir ensamt kvar överst vänds det. Försök vända dem så tidigt du kan.',
    'Kommer du inte vidare trycker du på högen uppe till höger.',
    'Bara en kung får flytta till en tom plats.'
  ], 'Tryck på ett kort, så flyttar det dit det passar. Du kan också dra det själv.', BORD.klondike(), efter);
}
$('klondikeRegler').addEventListener('click', () => visaRegler());
$('klondikeRegler2').addEventListener('click', () => visaRegler());

function vinst() {
  tid.stanna(); clearTimeout(sover);
  minne.spara('klondike', null); $('klondikeKnappar').replaceChildren();
  const sek = tid.s, { drar: n } = s;
  const bra = stat.allaUppe ? `Du hade vänt alla dolda kort efter ${stat.allaUppe} drag. Därifrån var det klart.` : 'Du vände alla dolda kort, och det är det som avgör.';
  const nasta = stat.tips > 5 && niva > 0 ? 'Leta själv en stund innan du trycker på Tips. Titta först efter drag som vänder ett dolt kort.'
    : stat.angrat > 15 ? 'Du ångrade ofta. Välj hellre draget som vänder ett kort i den kolumn som har flest dolda.'
    : stat.varv > 3 ? `Du gick igenom högen ${stat.varv + 1} gånger. Titta efter drag på bordet innan du drar.`
    : niva < 3 ? `Det gick bra. Prova nivån ${NIVAER[niva + 1]}.` : n === 1 ? 'Prova att dra tre kort i taget.' : 'Försök slå din egen tid.';
  setTimeout(() => slutskarm({
    bild: studs(), rubrik: 'Den gick ut!',
    text: `Alla 52 kort ligger hemma. Det tog ${klocka(sek)} och ${drag} drag.` + rekord('klondike' + n, sek),
    rutor: [['Det som avgjorde', bra], ['Testa nästa gång', nasta]],
    knappar: [['Ny giv', () => nyGiv()], ['Spela samma giv igen', samma]]
  }), lugnt.matches ? 0 : 500);
}
// Kungen studsar över bordet.
function studs() {
  const ut = [], k = 11 * 4 + 1;
  let x = 80, y = -14, v = 0;
  for (let i = 0; i < 56; i++) {
    if (i % 2 === 0) { const e = kort(k, 'pk'); const m = e.querySelector('svg').cloneNode(true); m.classList.add('mini'); e.querySelector('b').after(m); e.style.cssText = `left:${x}%;top:${y}%;--d:${i * 22}ms`; ut.push(e); }
    x -= 1.9; v += 1.9; y += v;
    if (y > 58) { y = 58; v *= -0.84; }
  }
  return ut;
}
export { visaStart };
window.givKlondike = { get s() { return s; }, get vag() { return vag; }, get forlorad() { return forlorad; }, K, gor, satt: x => { s = x; historik = []; vag = null; efterDrag(); } };
