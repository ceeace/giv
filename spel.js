import { TECKEN, FARGER, ENTAL, nyttBord, nyGiv, agera, fortsatt, mojligt, pott, beskriv, valor, farg } from './motor.js';
import { NIVAER, vy, rad, valj } from './ai.js';
import { KAPITEL } from './grunder.js';
import { GIVAR, Guide } from './intro.js';
import { SERVER, Kanal, nyttRum, nyToken, lank, lasLank, lasKod, visaKod } from './nat.js';
import { hjalplage, HJALPTEXT, tips, gallerDet, misstag, bedom, genomgang, lage, tal, verb } from './tips.js';

const $ = id => document.getElementById(id);
const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text !== undefined) e.textContent = text; return e; };
const lugnt = matchMedia('(prefers-reduced-motion: reduce)');
const minne = {
  las: (k, annars) => { try { return JSON.parse(localStorage.getItem('giv-' + k)) ?? annars; } catch { return annars; } },
  spara: (k, v) => { try { localStorage.setItem('giv-' + k, JSON.stringify(v)); } catch { /* privat läge */ } }
};

// --- Kort och ansikten ----------------------------------------------------
const SVG = 'http://www.w3.org/2000/svg';
const TECKNING = [
  'M12 2C5 8 2 11 2 14.6 2 17 3.9 19 6.3 19c1.7 0 3.2-.9 4.2-2.4-.2 2.3-1 4-2.5 5.4h8c-1.5-1.4-2.3-3.1-2.5-5.4 1 1.5 2.5 2.4 4.2 2.4 2.4 0 4.3-2 4.3-4.4C22 11 19 8 12 2z',
  'M12 21C5 15.5 2 12 2 8.2 2 5.3 4.2 3 7 3c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 2.8 0 5 2.3 5 5.2 0 3.8-3 7.3-10 12.8z',
  'M12 2l8 10-8 10-8-10z',
  'M12 2a4.6 4.6 0 0 1 4 6.9 4.6 4.6 0 1 1-2.7 7.9c.2 2 1 3.7 2.7 5.2H8c1.7-1.5 2.5-3.2 2.7-5.2A4.6 4.6 0 1 1 8 8.9 4.6 4.6 0 0 1 12 2z'
];
function kort(k, klass = 'liten', vanta = 0) {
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
const BAKSIDA = '<svg class="baksida" viewBox="0 0 48 68" aria-hidden="true"><rect width="48" height="68" rx="7" fill="#fff"/><rect x="3.5" y="3.5" width="41" height="61" rx="4.5" fill="#1F3F8F"/><g fill="#fff"><circle cx="24" cy="34" r="5"/><path d="M24 27c-7-5-7-13 0-18 7 5 7 13 0 18zM24 41c-7 5-7 13 0 18 7-5 7-13 0-18zM18 31C9 31 7 24 8 17c7 1 11 6 10 14zM30 31c9 0 11-7 10-14-7 1-11 6-10 14zM18 37c-9 0-11 7-10 14 7-1 11-6 10-14zM30 37c9 0 11 7 10 14-7-1-11-6-10-14z"/></g></svg>';
const ansikte = (bg, hud, har, troja, bak, fram) => `<svg viewBox="0 0 68 68" aria-hidden="true"><rect width="68" height="68" fill="${bg}"/>${bak ? `<path d="${bak}" fill="${har}"/>` : ''}<path d="M14 68c1-12 9-16 20-16s19 4 20 16z" fill="${troja}"/><rect x="28" y="42" width="12" height="14" rx="6" fill="${hud}"/><ellipse cx="34" cy="33" rx="13" ry="15" fill="${hud}"/><path d="${fram}" fill="${har}"/><circle cx="29" cy="34" r="1.8" fill="#12294A"/><circle cx="39" cy="34" r="1.8" fill="#12294A"/><path d="M30 41c2 2 6 2 8 0" stroke="#8A2A20" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const AI = [
  ['Ester', ansikte('#F2A7A0', '#FBE0CB', '#6E1F1A', '#FFC93C', 'M12 42C10 16 22 9 34 9s24 7 22 33c-1 8-6 10-10 10H22c-4 0-9-2-10-10z', 'M20 30c2-12 10-13 14-13s12 1 14 13c-8-1-12-4-14-8-3 4-7 7-14 8z')],
  ['Nils', ansikte('#A9D3E8', '#F3CDB0', '#B5742B', '#C2392B', '', 'M20 30c-2-12 5-18 15-17 9 0 15 6 13 17-3-5-4-7-5-9-7 2-14 2-20 1-1 3-2 5-3 8z')],
  ['Samira', ansikte('#D9C7EE', '#C98F68', '#241A2B', '#2E8B6B', 'M13 50C7 20 20 8 34 8s27 12 21 42c-2 6-8 6-10 2H23c-2 4-8 4-10-2z', 'M20 32c0-12 7-16 13-16 8 0 15 4 15 16-4-4-7-8-8-11-5 5-12 8-20 11z')]
];
// Ansikten för spelare som är människor.
const FOLK = [
  ansikte('#F6D58A', '#F3CDB0', '#3B2A20', '#1F3F8F', '', 'M20 31c-1-13 6-18 14-18s15 5 14 18c-2-6-4-9-7-10-5 1-10 1-14 0-3 1-5 4-7 10z'),
  ansikte('#BFE0C8', '#E0AC84', '#1E1A18', '#C2392B', 'M14 46C10 18 22 9 34 9s24 9 20 37c-3 3-7 3-9 0H23c-2 3-6 3-9 0z', 'M20 30c3-11 8-14 14-14s11 3 14 14c-9-2-19-2-28 0z'),
  ansikte('#F3B9C6', '#FBE0CB', '#D9A441', '#1C6B48', '', 'M19 32c-3-14 6-20 16-19 9 0 15 7 14 19-3-4-5-8-6-10-8 1-16 1-20-1-1 4-2 7-4 11z'),
  ansikte('#B9C7EE', '#8A5A3C', '#14100E', '#E58A3A', '', 'M20 29c0-11 7-15 14-15s14 4 14 15c-3-4-5-6-7-7H27c-2 1-4 3-7 7z')
];
const ansiktet = a => a < 3 ? AI[a][1] : FOLK[(a - 3) % 4];

// --- Vyer -------------------------------------------------------------------
let b = null, inst = null, korning = 0, fart = 1, logg = [], rek = null, drag = null, visarTips = true, vantar = null, hoppar = false, manus = null, net = null;
function visa(id) { for (const v of ['start', 'niva', 'van', 'rum', 'bord']) $(v).hidden = v !== id; scrollTo(0, 0); }
document.querySelectorAll('[data-till]').forEach(k => k.addEventListener('click', () => { korning++; avslutaIntro(); lamna(); visaStart(); }));
document.querySelectorAll('[data-stang]').forEach(k => k.addEventListener('click', () => k.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

[[8, 1], [9, 0], [10, 2], [11, 3], [12, 1]].forEach(([v, f], i) => {
  const k = kort(v * 4 + f, 'stor', i * 0.07 || 0.001);
  k.style.setProperty('--v', (i - 2) * 13 + 'deg');
  $('solfjader').append(k);
});
function visaStart() {
  const s = minne.las('spel', null);
  $('fortsatt').hidden = !s;
  $('motAi').textContent = s ? 'Nytt spel mot AI' : 'Spela mot AI';
  $('spelaIntro').textContent = minne.las('introKlar', false) ? 'Spela introduktionen igen' : 'Ny på poker? Spela introduktionen';
  $('motAi').style.cssText = s ? 'background:var(--panel);color:#fff' : '';
  const van = minne.las('van', null), farsk = van && Date.now() - van.tid < 864e5;
  $('medVan').hidden = !SERVER;
  $('medVan').textContent = farsk ? 'Tillbaka till vännerna' : 'Spela med en vän';
  $('nyVan').hidden = !SERVER || !farsk;
  visa('start');
}
$('motAi').addEventListener('click', () => { ritaNiva(); visa('niva'); });
$('fortsatt').addEventListener('click', () => { const s = minne.las('spel', null); if (s) borja(s); });

// --- Nivåer -----------------------------------------------------------------
let val = minne.las('val', { jag: 0, ai: 2, antal: 1 });
function ritaNiva() {
  const grupp = (id, namn, alt, nyckel) => $(id).replaceChildren(...alt.map(([varde, text]) => {
    const l = el('label'), i = el('input');
    Object.assign(i, { type: 'radio', name: namn, value: varde, checked: val[nyckel] === varde });
    i.addEventListener('change', () => { val[nyckel] = varde; minne.spara('val', val); ritaVag(); });
    l.append(i, el('span', '', text));
    return l;
  }));
  const niv = NIVAER.map((t, i) => [i, t]);
  grupp('minNiva', 'jag', niv, 'jag'); grupp('aiNiva', 'ai', niv, 'ai'); grupp('antal', 'antal', [[1, '1'], [2, '2'], [3, '3']], 'antal');
  ritaVag();
}
function ritaVag() {
  const hog = (id, niva, hjalp) => $(id).replaceChildren(...Array.from({ length: (niva + 1 + hjalp) * 2 }, (_, i) => el('i', i < hjalp * 2 ? 'hjalp' : '')));
  hog('hogJag', val.jag, Math.max(0, val.ai - val.jag)); hog('hogAi', val.ai, 0);
  [$('hjalpRubrik').textContent, $('hjalpText').textContent] = HJALPTEXT[hjalplage(val.jag, val.ai)];
}
const nyttSpel = () => borja({ ...val, marker: Array(val.antal + 1).fill(1000), knapp: -1, givar: 0, raknat: [0, 0] });
// Den som är helt ny får spela introduktionen första gången.
$('satt').addEventListener('click', () => { if (val.jag === 0 && !minne.las('introKlar', false)) introducera(nyttSpel); else nyttSpel(); });
$('spelaIntro').addEventListener('click', () => introducera(() => { ritaNiva(); visa('niva'); }));

// --- Spelet -----------------------------------------------------------------
function borja(s) {
  korning++;
  inst = s;
  visarTips = true;
  dukaBord(s);
  spelaGiv();
}
function dukaBord(s) {
  b = nyttBord(s.marker.map((m, i) => ({ marker: m, niva: i ? s.ai : s.jag, namn: i ? AI[i - 1][0] : 'Du', ans: i - 1 })));
  b.knapp = s.knapp;
  $('motspelare').className = s.marker.length === 4 ? 'tre-mot' : '';
  visa('bord');
}

// --- Introduktionen -----------------------------------------------------------
function avslutaIntro() { manus?.guide.stang(); manus = null; $('fraga').disabled = false; }
async function introducera(sedan) {
  const min = ++korning;
  avslutaIntro();
  const klar = () => { korning++; avslutaIntro(); minne.spara('introKlar', true); sedan(); };
  const guide = new Guide(klar);
  inst = { jag: 0, ai: 2, antal: 1, marker: [1000, 1000], knapp: 0, givar: 0, raknat: [0, 0] };
  visarTips = false;
  dukaBord(inst);
  $('fraga').disabled = true;
  for (const g of GIVAR) {
    manus = { ...g, ai: [...g.ai], tur: [...g.tur], guide };
    b.knapp = g.knappFore;
    const k = await spelaGiv();
    if (k !== korning) return;
    for (const s of g.slut) {
      await guide.visa(s, null);
      if (s.lista) await new Promise(r => { visaLista(); $('lista').addEventListener('close', r, { once: true }); });
      if (k !== korning) return;
    }
  }
  klar();
}
// Går igenom stegen för spelarens tur och låter bara rätt knapp fungera.
async function introTur(v, klar) {
  const { guide, tur } = manus, min = korning, steg = tur.shift();
  ritaDrag(v, null, () => {});
  const las = () => $('drag').querySelectorAll('button').forEach(k => { k.disabled = true; });
  las();
  for (const s of steg) {
    lys(s.lys);
    if (!s.gor) { await guide.visa(s, $(s.mal)); if (min !== korning) return; continue; }
    const valj = d => { guide.dolj(); klar(d); };
    const k = $('drag').children[{ lägg: 0, syna: 1, höj: 2 }[s.gor]];
    k.disabled = false; k.classList.add('rek', 'puff');
    const ny = k.cloneNode(true);
    if (s.gor === 'höj') ny.querySelector('small').textContent = 'välj belopp';
    k.replaceWith(ny);
    ny.addEventListener('click', () => {
      if (s.gor !== 'höj') return valj({ typ: s.gor });
      hojPanel(v, s.belopp, null, valj);
      const ok = $('drag').lastElementChild;
      $('drag').firstElementChild.disabled = true;
      $('hojPanel').inert = true;
      guide.visa({ gor: 'höj', ...s.panel }, ok, { rakna: false });
    }, { once: true });
    guide.visa(s, ny);
  }
}

const spara = () => { if (manus) return; if (net) return sparaBord(); Object.assign(inst, { marker: b.spelare.map(p => p.marker), knapp: b.knapp }); minne.spara('spel', inst); };
const lageNu = () => hjalplage(inst.jag, inst.ai);
const sov = ms => new Promise(r => setTimeout(r, lugnt.matches ? Math.min(ms, 500) * fart : ms * fart));

function ritaNyGiv() {
  logg = []; fart = 1; rek = null; hoppar = false;
  tomt();
  ritaMot(); ritaPott();
  $('gemensamma').replaceChildren(...Array.from({ length: 5 }, () => el('div', 'plats')));
  $('hand').className = 'hand';
  $('hand').replaceChildren(...b.spelare[0].kort.map((k, i) => { const d = el('div'); d.append(kort(k, 'stor', 0.1 + i * 0.12)); return d; }));
  for (const i in bubblor) delete bubblor[i];
  for (const [i, t] of [[b.sb, 'liten mörk 10'], [b.bb, 'stor mörk 20']]) if (i) bubbla(i, t);
  ritaMin();
}

async function spelaGiv() {
  const min = ++korning;
  $('hojPanel').inert = false;
  if ($('genomgang').open) $('genomgang').close();
  spara();
  nyGiv(b, Math.random, manus?.lek);
  ritaNyGiv();
  meddela('giv');
  vanta('Korten delas ut');
  await sov(800);
  if (manus) for (const s of manus.start) { if (min !== korning) return; await manus.guide.visa(s, $(s.mal)); }
  while (min === korning && b.fas !== 'klar') {
    if (b.fas === 'agera') {
      const i = b.tur;
      ritaMot();
      if (i === 0) {
        const d = await minTur();
        if (min !== korning) return;
        gor(d);
        if (d.typ === 'lägg') { if (!net) fart = 0.35; $('hand').classList.add('lagd'); }
        vanta('');
      } else if (net?.platser[i].typ === 'gast') {
        const d = await gastensDrag(i);
        if (min !== korning) return;
        gor(d);
      } else {
        vanta(`${b.spelare[i].namn} tänker`);
        const t = performance.now(), d = manus ? manus.ai.shift() : valj(vy(b, i), b.spelare[i].niva);
        await sov(Math.max(0, 750 + Math.random() * 500 - (performance.now() - t)));
        if (min !== korning) return;
        gor(d);
      }
      await sov(450);
    } else if (b.fas === 'dela') {
      await sov(350);
      if (min !== korning) return;
      const fore = b.bord.length;
      const allaInne = b.spelare.filter(p => p.kort.length && !p.lagt && p.marker > 0).length < 2;
      fortsatt(b);
      ritaGata(fore);
      meddela('gata');
      await sov(allaInne ? 1100 : 650);
    } else fortsatt(b);
  }
  if (min === korning) { meddela('slut'); slut(); }
  return min;
}
function ritaGata(fore) {
  b.spelare.forEach((p, i) => { if (i && !p.lagt) bubbla(i, ''); });
  b.bord.slice(fore).forEach((k, i) => $('gemensamma').children[fore + i].append(kort(k, 'liten', i * 0.12 || 0.001)));
  tomt(); ritaMot(); ritaMin();
}

function gor(d) {
  const i = b.tur, fore = b.spelare[i].marker, h = agera(b, d);
  if (net) net.steg++;
  meddela('drag', { ...h, fore });
  ritaHandelse(h, i, fore);
}
function ritaHandelse(h, i, fore) {
  const text = h.allt ? 'satsar allt' : { lägg: 'lägger sig', passa: 'passar', syna: 'synar ' + tal(h.belopp || 0), satsa: 'satsar ' + tal(h.till || 0), höj: 'höjer till ' + tal(h.till || 0) }[h.typ];
  if (i) bubbla(i, text);
  if (b.spelare[i].marker < fore || h.allt) flyg(i ? motRuta(i) : $('mina'), $('pott'));
  ritaPott(); ritaMot(); ritaMin(); tomt();
}
const motRuta = i => $('motspelare').children[i - 1]?.querySelector('.ansikte');
function flyg(fran, till, antal = 3) {
  if (!fran || lugnt.matches) return;
  const a = fran.getBoundingClientRect(), c = till.getBoundingClientRect();
  for (let n = 0; n < antal; n++) {
    const m = el('div', 'flygmarker');
    m.style.left = a.left + a.width / 2 - 13 + 'px'; m.style.top = a.top + a.height / 2 - 13 + 'px';
    document.body.append(m);
    m.animate([{ transform: 'none' }, { transform: `translate(${c.left + c.width / 2 - a.left - a.width / 2 + (n - 1) * 12}px,${c.top + c.height / 2 - a.top - a.height / 2}px)` }],
      { duration: 420, delay: n * 60, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished.finally(() => m.remove());
  }
}

// --- Rita -------------------------------------------------------------------
const bubblor = {};
function bubbla(i, text, vinst = false) { bubblor[i] = { text, vinst, ny: true }; ritaMot(); }
function ritaMot() {
  $('motspelare').replaceChildren(...b.spelare.slice(1).map((p, n) => {
    const i = n + 1, med = p.kort.length > 0;
    const e = el('div', 'mot' + (!med || p.lagt || p.borta ? ' ute' : '') + (b.fas === 'agera' && b.tur === i ? ' tur' : ''));
    const topp = el('div', 'topp'), a = el('div', 'ansikte');
    a.innerHTML = ansiktet(p.ans);
    if (b.knapp === i) { const d = el('span', 'knappmark', 'D'); d.title = 'Delar ut'; a.append(d); }
    topp.append(a);
    if (med && !p.lagt) {
      const k = el('div', 'motkort' + (p.visar ? ' visar' : ''));
      if (p.visar) k.append(...p.kort.map(x => kort(x))); else k.innerHTML = BAKSIDA + BAKSIDA;
      topp.append(k);
    }
    const namn = el('div', 'namn', p.namn + ' ');
    namn.append(el('span', '', med || p.marker ? tal(p.marker) : 'ute'));
    const q = bubblor[i], bu = el('div', 'bubbla' + (q?.vinst ? ' vinst' : '') + (q?.ny ? ' ny' : ''), p.borta ? 'borta' : med ? q?.text || '' : '');
    if (q) q.ny = false;
    e.append(topp, namn, bu);
    return e;
  }));
}
function ritaPott() { $('pottTal').textContent = tal(pott(b)); }
function ritaMin() {
  const jag = b.spelare[0];
  $('mina').textContent = tal(jag.marker);
  // Handens namn är hjälp, så vana spelare utan hjälp får läsa korten själva.
  $('handNamn').textContent = !jag.kort.length ? 'Du är ute ur spelet' : jag.lagt ? 'Du har lagt dig' : lageNu() === 'av' && inst.jag >= 2 ? '' : lage(vyLugn()).namn;
}
const vyLugn = () => ({ kort: b.spelare[0].kort, bord: b.bord, gata: b.bord.length ? b.gata : 0 });
function lys(kort = []) { document.querySelectorAll('#hand .kort,#gemensamma .kort').forEach(k => k.classList.toggle('lys', kort.includes(+k.dataset.k))); }
function tomt() { $('tips').replaceChildren(); $('tips').style.width = '100%'; lys(); $('hojPanel').hidden = true; $('bord').classList.remove('hojer'); }
function vanta(text) {
  if (b.spelare[0].lagt && !hoppar && !manus && !net) return $('drag').replaceChildren(knapp('Hoppa till nästa giv', '', () => { fart = 0; hoppar = true; vanta(''); }, 'rek'));
  $('drag').replaceChildren(el('p', '', text));
}
function knapp(text, under, gor, klass = '') {
  const k = el('button', klass);
  k.append(el('b', '', text));
  if (under) k.append(el('small', '', under));
  k.addEventListener('click', gor);
  return k;
}

function ritaTips(t) {
  const e = el('div', 'tip ' + t.slag), huvud = el('div', 'huvud');
  huvud.append(el('h1', '', t.rubrik));
  if (t.slag === 'staplar') {
    const s = el('div', 'stapelrad');
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Handens plats: ${t.plats} av 10`);
    for (let i = 0; i < 10; i++) { const x = el('i', i < t.plats ? 'pa' : ''); x.style.height = 7 + i * 2.3 + 'px'; x.style.animationDelay = 0.2 + i * 0.03 + 's'; s.append(x); }
    huvud.append(s);
  } else if (t.slag === 'prickar') {
    const s = el('div', 'prickrad'), n = Math.max(1, Math.round(t.chans * 5));
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Vinstchans ungefär ${n} av 5`);
    for (let i = 0; i < 5; i++) s.append(el('i', i < n ? 'pa' : ''));
    huvud.append(s);
  }
  e.append(huvud);
  if (t.slag === 'matare') {
    const s = el('div', 'skala'), i = el('i');
    i.style.width = t.chans * 100 + '%'; s.append(i);
    const r = el('div', 'siffror'), a = el('span', '', t.text);
    r.append(a);
    if (t.pris) { const u = el('u'); u.style.left = `calc(${t.pris * 100}% - 2px)`; s.append(u); const p = el('span', '', 'Priset kräver '); p.append(el('b', '', Math.round(t.pris * 100) + ' %')); r.append(p); }
    e.append(s, r);
  } else e.append(el('p', '', t.text));
  $('tips').replaceChildren(e);
  lys(t.lys);
}

// --- Min tur ------------------------------------------------------------------
function minTur() {
  const v = vy(b, 0);
  rek = rad(v);
  if (manus) return new Promise(klar => { introTur(v, klar); });
  const hjalp = lageNu();
  const auto = visarTips && (hjalp === 'full' || hjalp === 'regler' || (hjalp === 'viktigt' && gallerDet(v, rek)));
  return new Promise(klar => {
    const forsok = async d => {
      if (!vantar) return;
      if ((hjalp === 'full' || hjalp === 'viktigt' || hjalp === 'regler')) {
        const m = misstag(v, rek, d);
        if (m && !(await saker(m, verb(d.typ, v, d.till)))) return;
      }
      if (!vantar) return;
      vantar = null;
      logg.push({ v, r: rek, drag: d, kostnad: bedom(v, rek, d) });
      klar(d);
    };
    const visaTips = forslag => { const t = tips(v, rek, inst.jag, forslag); ritaTips(t); ritaDrag(v, t.rek, forsok); };
    vantar = { visaTips, v, forsok };
    turNotis();
    ritaDrag(v, null, forsok);
    if (auto) visaTips(hjalp !== 'regler');
  });
}
function ritaDrag(v, rekTyp, forsok) {
  $('bord').classList.remove('hojer');
  const puff = t => rekTyp === t ? 'rek puff' : '';
  $('hojPanel').hidden = true;
  const knappar = [
    knapp('Lägg dig', 'ge upp given', () => forsok({ typ: 'lägg' }), puff('lägg')),
    knapp(v.attSyna ? 'Syna' : 'Passa', v.attSyna ? (v.attSyna === v.marker ? 'satsa allt, ' : 'betala ') + tal(v.attSyna) : 'gratis', () => forsok({ typ: 'syna' }), puff('syna'))
  ];
  if (v.kanHoja) {
    const start = rek.typ === 'höj' ? rek.till : Math.min(v.max, Math.max(v.min, v.gata === 0 ? v.stor * 3 : Math.round(v.pott * 0.05) * 10));
    knappar.push(knapp(v.hogst ? 'Höj' : 'Satsa', rekTyp === 'höj' ? 'förslag ' + tal(rek.till) : 'välj belopp', () => hojPanel(v, start, rekTyp, forsok), puff('höj')));
  }
  $('drag').replaceChildren(...knappar);
}
function hojPanel(v, start, rekTyp, forsok) {
  const r = $('belopp'), steg = 10;
  let nu = start;
  const ok = knapp('', '', () => forsok({ typ: 'höj', till: nu }), 'rek');
  const satt = x => {
    nu = x >= v.max - steg / 2 ? v.max : Math.max(v.min, Math.min(v.max, Math.round(x / steg) * steg));
    r.value = nu;
    ok.firstChild.textContent = nu === v.max ? 'Satsa allt, ' + tal(nu) : verb('höj', v, nu);
  };
  Object.assign(r, { min: v.min, max: v.max, step: 1 });
  r.oninput = () => satt(+r.value);
  $('mindre').onclick = () => satt(nu - 20 < v.min ? v.min : nu === v.max ? Math.ceil(v.max / 20) * 20 - 20 : nu - 20);
  $('mer').onclick = () => satt(nu + 20);
  const efterSyn = v.pott + v.attSyna;
  $('snabbval').replaceChildren(...[['Minst', v.min], ['Halva', v.hogst + efterSyn / 2], ['Potten', v.hogst + efterSyn], ['Allt', v.max]].map(([t, x]) => { const k = el('button', '', t); k.addEventListener('click', () => satt(x)); return k; }));
  satt(start);
  $('hojPanel').hidden = false;
  $('bord').classList.add('hojer');
  const avbryt = knapp('Avbryt', '', () => ritaDrag(v, rekTyp, forsok));
  $('drag').replaceChildren(avbryt, ok);
  ok.focus({ preventScroll: true });
}
function saker(text, gorText) {
  return new Promise(svar => {
    const d = $('varning');
    let ja = false;
    $('varningText').textContent = text;
    $('anda').textContent = gorText + ' ändå';
    $('anda').onclick = () => { ja = true; d.close(); };
    $('angra').onclick = () => d.close();
    d.onclose = () => svar(ja);
    d.showModal();
  });
}
// Frågetecknet: tips för den här turen, förklaringar och listan över händer.
$('fraga').addEventListener('click', () => {
  const minTur = b.fas === 'agera' && b.tur === 0 && vantar, d = $('hjalpmeny');
  const val = (text, under, gor, klass = 'svag') => {
    const k = el('button', 'knapp ' + klass, text);
    if (under) k.append(el('small', '', under));
    k.addEventListener('click', () => { d.close(); gor(); });
    return k;
  };
  const ut = [];
  if (minTur) ut.push($('tips').firstChild
    ? val('Dölj tipsen', 'de kommer tillbaka när du trycker här igen', () => { if (!vantar) return; tomt(); ritaDrag(vantar.v, null, vantar.forsok); visarTips = false; })
    : val('Visa tips för det här draget', '', () => { visarTips = true; vantar?.visaTips(true); }, ''));
  const [text, kapitel] = minTur ? (vantar.v.attSyna ? ['Är det värt att syna?', 'pris'] : ['Vad kan jag göra nu?', 'val'])
    : b.fas === 'klar' ? (b.resultat.visning ? ['Varför vann den handen?', 'vinner'] : ['Varför tog given slut?', 'rundor']) : ['Vad händer nu?', 'rundor'];
  ut.push(val(text, '', () => visaGrunder(kapitel)), val('Så spelar du', 'grunderna, fråga för fråga', () => visaGrunder()), val('Vad slår vad?', 'pokerhänderna i ordning', visaLista));
  $('hjalpval').replaceChildren(...ut);
  d.showModal();
});

// --- Så spelar du ------------------------------------------------------------------
const lasKort = t => t.split(' ').map(x => TECKEN.indexOf(x.slice(0, -1)) * 4 + 'shrk'.indexOf(x.at(-1)));
function ritaGrunder() {
  $('kapitlen').replaceChildren(...KAPITEL.map(k => {
    const d = el('details', 'kapitel'), rubrik = el('summary', '', k.fraga), ruta = el('div');
    d.id = 'kap-' + k.id;
    for (const x of k.innehall) {
      if (x.text) ruta.append(el('p', '', x.text));
      if (x.steg) { const o = el('ol'); o.append(...x.steg.map(t => el('li', '', t))); ruta.append(o); }
      if (x.ord) { const l = el('dl'); for (const [a, t] of x.ord) l.append(el('dt', '', a), el('dd', '', t)); ruta.append(l); }
      if (x.kort) {
        const f = el('figure');
        for (const [namn, alla, lysta] of x.kort) {
          const rad = el('div', 'kortrad'), ja = lasKort(lysta), h = el('div');
          h.append(...lasKort(alla).map(c => kort(c, 'liten ' + (ja.includes(c) ? 'lys' : 'blek'))));
          rad.append(el('span', '', namn), h); f.append(rad);
        }
        f.append(el('figcaption', '', x.under)); ruta.append(f);
      }
    }
    if (k.lista) { const l = el('button', 'lank', 'Se alla händer i ordning'); l.addEventListener('click', visaLista); ruta.append(l); }
    d.append(rubrik, ruta);
    // Ett kapitel i taget, så att man inte tappar bort sig.
    d.addEventListener('toggle', () => { 
      if (!d.open) return;
      for (const a of $('kapitlen').children) if (a !== d) a.open = false;
      const ark = $('grunder').firstElementChild;
      if (d.getBoundingClientRect().top < ark.getBoundingClientRect().top) ark.scrollTop = d.offsetTop - 12;
    });
    return d;
  }));
}
function visaGrunder(id) {
  if (!$('kapitlen').children.length) ritaGrunder();
  for (const d of $('kapitlen').children) d.open = d.id === 'kap-' + id;
  turNotis();
  $('grunder').showModal();
  const ark = $('grunder').firstElementChild, mal = id && $('kap-' + id);
  ark.scrollTop = mal ? mal.offsetTop - 12 : 0;
}
// Den som läser medan de andra spelar får veta när det är dags.
function turNotis() { $('grunderTur').hidden = $('bord').hidden || !vantar; }
$('grunderTur').addEventListener('click', () => $('grunder').close());
$('visaGrunder').addEventListener('click', () => visaGrunder());

// --- Efter given ----------------------------------------------------------------
function slut() {
  const r = b.resultat, jag = b.spelare[0], namn = i => i ? b.spelare[i].namn : 'Du';
  const jagVann = r.vinnare.includes(0), flera = r.vinnare.length > 1;
  for (const i of r.vinnare) if (i) bubbla(i, 'vinner ' + tal(b.spelare[i].vinst), true);
  ritaMot();
  $('mina').textContent = tal(jag.marker);
  flyg($('pott'), jagVann ? $('mina') : motRuta(r.vinnare[0]), 5);
  const bast = r.visning ? b.spelare[r.vinnare[0]].hand : null;
  if (bast) lys(bast.fem);
  const rubrik = flera && jagVann ? `Ni delar, du får ${tal(jag.vinst)}` : jagVann ? `Du vann ${tal(jag.vinst)} marker` : flera ? 'Potten delas' : `${namn(r.vinnare[0])} vann ${tal(b.spelare[r.vinnare[0]].vinst)}`;
  let text;
  if (r.visning) {
    const forlorare = b.spelare.filter(p => p.visar && !r.vinnare.includes(p.id)).sort((x, y) => y.hand.poang - x.hand.poang)[0];
    text = forlorare ? (forlorare.hand.typ === bast.typ ? `Båda hade ${bast.ord}, men ${jagVann ? 'dina' : namn(r.vinnare[0]).replace(/s?$/, 's')} kort var högre.` : `${bast.namn}, slår ${forlorare.hand.ord}.`.replace(/^(.*), slår/, (_, h) => (h.includes(',') ? h.split(',')[0] : h) + ' slår')) : `Händerna är lika bra: ${bast.ord}.`;
  } else text = jagVann ? 'Alla andra lade sig.' : 'Ingen annan var kvar, så korten visas inte.';
  const t = el('div', 'tip');
  t.append(el('h1', '', rubrik), el('p', '', text));
  $('tips').replaceChildren(t);
  if (!jag.lagt && jag.kort.length) ritaMin();
  $('mina').textContent = tal(jag.marker);
  if (manus) { $('tips').replaceChildren(); return $('drag').replaceChildren(el('p', '', '')); }
  inst.givar++;
  for (const x of logg) { inst.raknat[0]++; if (x.kostnad < 5) inst.raknat[1]++; }
  spara();
  if (net) return efterGivenIhop(t);
  const kvar = b.spelare.slice(1).some(p => p.marker > 0);
  if (!jag.marker || !kvar) {
    minne.spara('spel', null);
    t.append(el('p', '', jag.marker ? 'Du har tagit alla marker och vunnit bordet!' : 'Dina marker är slut.'));
    $('drag').replaceChildren(knapp('Genomgång', '', visaGenomgang), knapp('Spela igen', 'alla får 1 000', () => borja({ ...inst, marker: inst.marker.map(() => 1000), givar: 0 }), 'rek'));
  } else $('drag').replaceChildren(knapp('Genomgång', '', visaGenomgang), knapp('Ny giv', '', spelaGiv, 'rek'));
  if (hoppar && jag.marker && kvar) { const min = korning; $('drag').replaceChildren(el('p', '', '')); setTimeout(() => { if (min === korning) spelaGiv(); }, 1100); }
}
function visaGenomgang() {
  const r = b.resultat, g = genomgang(logg, b), ut = [], jag = b.spelare[0];
  ut.push(el('h1', '', $('tips').querySelector('h1')?.textContent || 'Genomgång'), el('p', 'liten-text', $('tips').querySelector('p')?.textContent || ''));
  for (const p of b.spelare.filter(p => p.visar).sort((x, y) => y.hand.poang - x.hand.poang)) {
    const d = el('section', 'visad'), rad = el('div');
    d.append(el('b', '', p.namn), document.createTextNode(': ' + p.hand.namn));
    const fem = [...p.hand.fem].sort((x, y) => p.hand.karna.includes(y) - p.hand.karna.includes(x) || valor(y) - valor(x));
    rad.append(...fem.map(k => kort(k, 'liten' + (r.vinnare.includes(p.id) && p.hand.karna.includes(k) ? ' lys' : ''))));
    d.append(rad); ut.push(d);
  }
  const l = el('section', 'lart');
  if (g.bra) l.append(el('h2', '', 'Ditt bästa drag'), el('p', '', g.bra));
  if (g.ova) l.append(el('h2', '', 'Testa nästa gång'), el('p', '', g.ova));
  else if (g.bra) l.append(el('h2', '', 'Inget att ändra'), el('p', '', 'Du spelade ungefär som hjälpen hade gjort.' + (r.vinnare.includes(0) ? '' : ' Även bra spel förlorar ibland.')));
  const [n, ratt] = inst.raknat;
  if (n >= 20 && ratt / n > 0.85 && inst.jag < 3 && hjalplage(inst.jag, inst.ai) !== 'av') {
    l.append(el('h2', '', 'Dags att gå upp en nivå?'), el('p', '', `${ratt} av dina ${n} senaste drag var bra. Som ${NIVAER[inst.jag + 1].toLowerCase()} får du mindre hjälp.`));
    const k = el('button', 'knapp mork', 'Byt till ' + NIVAER[inst.jag + 1]);
    k.style.width = '100%';
    k.addEventListener('click', () => { inst.jag++; inst.raknat = [0, 0]; b.spelare[0].niva = inst.jag; val.jag = inst.jag; minne.spara('val', val); if (net) nyNiva(); else spara(); k.replaceWith(el('p', '', 'Klart. Det gäller från nästa giv.')); });
    l.append(k);
  }
  if (l.children.length) ut.push(l);
  $('genomgangen').replaceChildren(...ut);
  const slutspelat = net || !jag.marker || !b.spelare.slice(1).some(p => p.marker > 0);
  $('nyFranGenomgang').textContent = slutspelat ? 'Stäng' : 'Ny giv';
  $('nyFranGenomgang').onclick = () => { $('genomgang').close(); if (!slutspelat) spelaGiv(); };
  $('genomgang').showModal();
  $('genomgang').firstElementChild.scrollTop = 0;
}

// --- Pokerhänderna ---------------------------------------------------------------
function visaLista() {
  const jag = !$('bord').hidden && b && !b.spelare[0].lagt && b.spelare[0].kort.length && b.spelare[0].kort;
  const nu = jag ? (b.bord.length ? beskriv([...jag, ...b.bord]).plats : valor(jag[0]) === valor(jag[1]) ? 2 : 1) : 0;
  const las = t => t.split(' ').map(x => TECKEN.indexOf(x.slice(0, -1)) * 4 + 'shrk'.indexOf(x.at(-1)));
  const TYPER = [['Royal flush', '10h Jh Qh Kh Ah', 5], ['Färgstege', '5s 6s 7s 8s 9s', 5], ['Fyrtal', 'Jh Jr Js Jk 4r', 4], ['Kåk', '9s 9h 9r Kk Kh', 5], ['Färg', '2r 6r 8r Jr Ar', 5], ['Stege', '4k 5h 6r 7s 8h', 5], ['Triss', '7h 7k 7s 2r Kk', 3], ['Två par', 'Qh Qs 5r 5k 8s', 4], ['Ett par', '9s 9h 4h Jk Ar', 2], ['Högt kort', 'As Jr 8k 5h 2s', 1]];
  $('listan').replaceChildren(...TYPER.map(([namn, k, n], i) => {
    const rad = el('div', 'typrad' + (10 - i === nu ? ' nu' : '')), t = el('div', '', namn), d = el('div');
    if (10 - i === nu) t.append(el('small', '', 'din hand nu'));
    d.append(...las(k).map((x, j) => kort(x, 'liten' + (j >= n ? ' blek' : ''))));
    rad.append(t, d);
    return rad;
  }));
  $('lista').showModal();
  $('lista').firstElementChild.scrollTop = 0;
}
$('larDig').addEventListener('click', visaLista);

// --- Spela med vänner ------------------------------------------------------------
// Värdens telefon delar ut korten och håller ordning på given. Gästerna får bara
// se det de själva ska se, och räknar ut sina egna tips.
const avbild = ['marker', 'niva', 'ans', 'insats', 'totalt', 'lagt', 'agerat', 'hojt', 'hojtFore', 'satsadeNu', 'vinst', 'visar'];
const arVard = () => net?.roll === 'vard';
const namnen = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' och ' + a.at(-1);
const rensaNamn = n => String(n ?? '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) || 'Gäst';
const mitt = () => minne.las('namn', '');

function bildFor(k) {
  const n = b.spelare.length, vrid = i => (i - k + n) % n, r = b.resultat;
  return {
    nr: b.nr, liten: b.liten, stor: b.stor, bord: b.bord, gata: b.gata, hogst: b.hogst, minHojning: b.minHojning, fas: b.fas, steg: net.steg,
    tur: vrid(b.tur), knapp: vrid(b.knapp), sb: vrid(b.sb), bb: vrid(b.bb),
    resultat: r && { visning: r.visning, pott: r.pott, ater: r.ater, vinnare: r.vinnare.map(vrid), potter: r.potter.map(p => ({ summa: p.summa, vann: p.vann.map(vrid) })) },
    spelare: b.spelare.map((_, j) => {
      const i = (j + k) % n, p = b.spelare[i], ut = Object.fromEntries(avbild.map(x => [x, p[x]]));
      return { ...ut, namn: net.platser[i].namn, borta: !!p.borta, kort: j === 0 || p.visar ? p.kort : p.kort.map(() => -1) };
    })
  };
}
function packaUpp(x) {
  return { ...x, spelare: x.spelare.map((p, i) => ({ ...p, id: i, namn: i ? p.namn : 'Du', hand: p.visar ? beskriv([...p.kort, ...x.bord]) : undefined })) };
}
// Värden berättar för varje gäst vad som hände, sett från gästens plats.
function meddela(typ, h) {
  if (!arVard()) return;
  const n = b.spelare.length;
  net.platser.forEach((p, k) => { if (p.typ === 'gast' && p.online) net.kanal.skicka({ t: 'h', typ, h: h && { ...h, spelare: (h.spelare - k + n) % n }, b: bildFor(k) }, p.id); });
}
function natText(text) { $('morkar').textContent = text || 'Mörkar 10 och 20'; }
async function hallTand() { try { net.las = await navigator.wakeLock?.request('screen'); } catch { /* stöds inte */ } }
document.addEventListener('visibilitychange', () => { if (net && document.visibilityState === 'visible') hallTand(); });

// Skärmen där man skriver namn och väljer nivå, både för värd och gäst.
let inbjudan = null;
function visaVan(rum) {
  inbjudan = rum;
  $('vanRubrik').textContent = rum ? 'Du är bjuden till ett bord' : 'Spela med vänner';
  $('vanText').textContent = rum ? 'Hjälpen anpassas efter din nivå. Bara du ser dina kort och tips.' : 'Var och en spelar på sin telefon via internet. Ni behöver inte vara på samma wifi.';
  $('vanKlar').textContent = rum ? 'Sätt dig vid bordet' : 'Skapa bord';
  $('vanAi').hidden = $('harKod').hidden = !!rum;
  $('vanNamn').value = mitt();
  const grupp = (id, alt, varde, satt) => $(id).replaceChildren(...alt.map((text, i) => {
    const l = el('label'), x = el('input');
    Object.assign(x, { type: 'radio', name: id, checked: i === varde });
    x.addEventListener('change', () => satt(i));
    l.append(x, el('span', '', text));
    return l;
  }));
  grupp('vanNiva', NIVAER, val.jag, i => { val.jag = i; minne.spara('val', val); });
  grupp('vanAntal', ['Ingen', '1', '2'], val.fyll || 0, i => { val.fyll = i; minne.spara('val', val); });
  visa('van');
}
$('medVan').addEventListener('click', () => {
  const v = minne.las('van', null);
  if (v && Date.now() - v.tid < 864e5) return v.roll === 'vard' ? oppnaBord(v) : gaMed(v);
  visaVan(null);
});
$('nyVan').addEventListener('click', () => visaVan(null));
$('harKod').addEventListener('click', () => { $('kodFalt').value = ''; $('kodFel').textContent = ''; $('kodRuta').showModal(); });
$('kodFalt').addEventListener('input', e => {
  const ren = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (e.target.selectionStart === e.target.value.length) e.target.value = ren.replace(/(.{4})(?=.)/g, '$1-');
  $('kodFel').textContent = '';
});
$('kodForm').addEventListener('submit', e => {
  e.preventDefault();
  // Den som klistrar in hela länken ska också komma rätt.
  const text = $('kodFalt').value, rum = lasKod(text.split('#bord=').pop());
  if (!rum) { $('kodFel').textContent = 'Koden ska ha tolv tecken, till exempel K7Q4-9XWM-2HTP.'; return; }
  $('kodRuta').close(); visaVan(rum);
});
$('vanNamn').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('vanKlar').addEventListener('click', () => {
  const namn = $('vanNamn').value.trim();
  if (!namn) { $('vanNamn').focus(); $('vanText').textContent = 'Skriv ditt namn, så att de andra ser vem du är.'; return; }
  minne.spara('namn', rensaNamn(namn));
  if (inbjudan) {
    const forra = minne.las('van', null);
    return gaMed(forra?.roll === 'gast' && forra.kod === inbjudan.kod ? forra : { ...inbjudan, roll: 'gast', token: nyToken() });
  }
  const platser = [{ typ: 'jag', namn: mitt(), niva: val.jag, ans: 3, marker: 1000 }];
  for (let i = 0; i < (val.fyll || 0); i++) platser.push({ typ: 'ai', namn: AI[i][0], niva: val.ai, ans: i, marker: 1000 });
  oppnaBord({ ...nyttRum(), roll: 'vard', token: nyToken(), platser, knapp: -1, nr: 0, igang: false });
});
function lamna() {
  if (!net) return;
  const n = net;
  if (n.roll === 'vard') for (const p of n.platser) if (p.typ === 'gast' && p.online) n.kanal.skicka({ t: 'paus' }, p.id);
  n.kanal.stang();
  n.las?.release?.().catch(() => {});
  net = null; vantar = null;
  natText();
  if ($('varning').open) $('varning').close();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
function stoppad(kod) {
  korning++;
  if (kod !== 4001) minne.spara('van', null);
  const text = { 4001: 'Bordet är öppet i ett annat fönster.', 4003: 'Koden är upptagen. Skapa ett nytt bord.', 4004: 'Bordet finns inte längre. Be om en ny länk.', 4005: 'Bordet är fullt.' }[kod];
  avslutaIntro(); lamna(); visaStart();
  $('startText').textContent = text;
}
function ritaRum(platser, vard) {
  $('rumLista').replaceChildren(...platser.map(p => {
    const e = el('div', 'sittplats' + (p.online === false ? ' borta' : '')), a = el('div', 'ansikte'), t = el('div');
    a.innerHTML = ansiktet(p.ans);
    t.append(el('b', '', p.namn), el('span', '', p.typ === 'ai' ? 'AI, ' + NIVAER[p.niva].toLowerCase() : NIVAER[p.niva] + (p.online === false ? ', inte ansluten' : '')));
    e.append(a, t);
    return e;
  }));
  $('rumQr').hidden = $('rumKod').hidden = $('rumDela').hidden = $('rumStart').hidden = !vard;
}

// --- Värden ---
const sparaBord = () => {
  if (!arVard()) return;
  if (b && net.igang) { b.spelare.forEach((p, i) => { net.platser[i].marker = p.marker; }); net.knapp = b.knapp; net.nr = b.nr; }
  const { kod, token, platser, knapp, nr, igang } = net;
  minne.spara('van', { roll: 'vard', kod, token, platser: platser.map(({ typ, id, namn, niva, ans, marker }) => ({ typ, id, namn, niva, ans, marker })), knapp, nr, igang, tid: Date.now() });
};
function oppnaBord(v) {
  korning++;
  net = { ...v, platser: v.platser.map(p => ({ ...p, online: p.typ !== 'gast' })), steg: 0, klara: new Set(), iRum: true };
  b = null;
  net.kanal = new Kanal(v);
  sparaBord(); hallTand();
  const q = qrcode(0, 'L');
  q.addData(lank(net), 'Byte'); q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  $('rumQr').innerHTML = `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR-kod till bordet" shape-rendering="crispEdges"><path d="${d}" fill="#0E2F22"/></svg>`;
  $('rumKod').textContent = visaKod(net.kod);
  $('rumRubrik').textContent = net.igang ? 'Väntar på vännerna' : 'Bjud in vänner';
  $('rumIntro').hidden = true;
  visa('rum');
  uppdateraRum();
  const k = net.kanal;
  k.addEventListener('uppe', e => {
    for (const p of net.platser) if (p.typ === 'gast') narvaro(p, e.detail.gaster.includes(p.id));
    natText(); uppdateraRum();
    if (b && !net.iRum) meddela('allt');
  });
  k.addEventListener('nere', () => { natText('Ingen kontakt, försöker igen'); uppdateraRum(); });
  k.addEventListener('stopp', e => stoppad(e.detail.kod));
  k.addEventListener('ut', e => { const p = net.platser.find(x => x.id === e.detail.id); if (p) { narvaro(p, false); uppdateraRum(); } });
  k.addEventListener('m', e => franGast(e.detail.fran, e.detail.m));
}
function narvaro(p, online) {
  p.online = online;
  if (online) p.auto = false;
  const i = net.platser.indexOf(p);
  if (b && !net.iRum) { b.spelare[i].borta = !online; ritaMot(); net.koll?.(); kollaKlara(); }
}
function uppdateraRum() {
  if (!arVard() || !net.iRum) return;
  ritaRum(net.platser, true);
  const gaster = net.platser.filter(p => p.typ === 'gast'), inne = gaster.filter(p => p.online);
  $('rumText').textContent = !net.kanal.uppe ? 'Ansluter till servern.' : inne.length ? `${namnen(inne.map(p => p.namn))} är med. ${net.platser.length < 4 && !net.igang ? 'Fler kan skanna samma kod.' : ''}` : 'Låt dem skanna koden med kameran, eller skicka en inbjudan.';
  $('rumStart').textContent = net.igang ? 'Fortsätt spela' : 'Dela ut korten';
  $('rumStart').disabled = !inne.length || !net.kanal.uppe;
  for (const g of inne) net.kanal.skicka({ t: 'rum', platser: net.platser.map(({ typ, namn, niva, ans, online }) => ({ typ, namn, niva, ans, online })) }, g.id);
}
function franGast(id, m) {
  let p = net.platser.find(x => x.id === id);
  if (m.t === 'hej') {
    const namn = rensaNamn(m.namn), niva = [0, 1, 2, 3].includes(m.niva) ? m.niva : 0;
    if (!p) {
      if (!net.iRum || net.igang || net.platser.length >= 4) return net.kanal.skicka({ t: 'fullt' }, id);
      const ans = [4, 5, 6].find(a => !net.platser.some(x => x.ans === a));
      net.platser.splice(net.platser.filter(x => x.typ !== 'ai').length, 0, p = { typ: 'gast', id, ans, marker: 1000 });
    }
    Object.assign(p, { namn, niva });
    const i = net.platser.indexOf(p);
    if (b && !net.iRum) Object.assign(b.spelare[i], { namn, niva });
    narvaro(p, true);
    sparaBord(); uppdateraRum();
    if (b && !net.iRum) net.kanal.skicka({ t: 'h', typ: 'allt', b: bildFor(i), klar: net.klara.has(id) }, id);
    return;
  }
  if (!p || !b || net.iRum || m.nr !== b.nr) return;
  if (m.t === 'drag' && net.platser[b.tur] === p && b.fas === 'agera' && m.steg === net.steg) {
    const d = m.d || {};
    if (!['lägg', 'syna', 'höj'].includes(d.typ) || (d.typ === 'höj' && !Number.isFinite(d.till))) return;
    const rent = d.typ === 'höj' ? { typ: 'höj', till: d.till } : { typ: d.typ };
    // Ett snabbt svar kan komma medan värden fortfarande visar förra draget.
    if (net.svar) net.svar(rent); else net.tidigt = { nyckel: b.nr + ':' + net.steg, d: rent };
  }
  if (m.t === 'klar' && b.fas === 'klar') { net.klara.add(id); kollaKlara(); }
}
$('rumDela').addEventListener('click', async () => {
  const url = lank(net), text = `Spela poker med mig i Giv! Tryck på länken eller skriv koden ${visaKod(net.kod)}.`;
  if (navigator.share) return navigator.share({ text, url }).catch(() => {});
  try { await navigator.clipboard.writeText(text + ' ' + url); $('rumDela').textContent = 'Inbjudan är kopierad'; } catch { prompt('Kopiera inbjudan:', url); }
});
$('rumStart').addEventListener('click', () => {
  if (!net.igang) net.platser = net.platser.filter(p => p.typ !== 'gast' || p.online);
  net.igang = true; net.iRum = false; net.klara.clear();
  b = nyttBord(net.platser.map((p, i) => ({ marker: p.marker, niva: p.niva, namn: i ? p.namn : 'Du', ans: p.ans, borta: p.online === false })));
  b.knapp = net.knapp; b.nr = net.nr;
  // Sparades bordet efter att någon vunnit allt börjar alla om.
  if (b.spelare.filter(p => p.marker > 0).length < 2) b.spelare.forEach(p => { p.marker = 1000; });
  instIhop(net.platser[0].niva);
  visa('bord');
  spelaGiv();
});
function instIhop(jag) {
  inst = { jag, ai: Math.max(...b.spelare.slice(1).map(p => p.niva)), raknat: inst?.ihop ? inst.raknat : [0, 0], givar: 0, ihop: true };
  visarTips = true;
  $('motspelare').className = b.spelare.length === 4 ? 'tre-mot' : '';
}
// Väntar på att en gäst gör sitt drag. Är gästen borta kan AI:n ta över så länge.
function gastensDrag(i) {
  const p = net.platser[i], n = net, tidigt = n.tidigt;
  n.tidigt = null;
  if (tidigt?.nyckel === b.nr + ':' + n.steg) return Promise.resolve(tidigt.d);
  return new Promise(klar => {
    let lange = false;
    const tid = setTimeout(() => { lange = true; n.koll?.(); }, 60000);
    const svar = d => { clearTimeout(tid); clearTimeout(ai); n.svar = n.koll = null; klar(d); };
    let ai = 0;
    const taOver = () => { ai = setTimeout(() => svar(valj(vy(b, i), p.niva)), 700); };
    n.svar = svar;
    n.koll = () => {
      clearTimeout(ai);
      if (p.auto && !p.online) { vanta(`AI:n spelar för ${p.namn}`); return taOver(); }
      if (p.online && !lange) return vanta(`${p.namn} tänker`);
      $('drag').replaceChildren(el('p', '', p.online ? `${p.namn} tänker länge` : `${p.namn} är borta`), knapp('Låt AI:n spela', p.online ? 'den här gången' : 'tills ' + p.namn + ' är tillbaka', () => { p.auto = true; svar(valj(vy(b, i), p.niva)); }, 'rek'));
    };
    n.koll();
  });
}

// --- Efter given, för alla ---
function efterGivenIhop(t) {
  const kvar = b.spelare.filter(p => p.marker > 0), slutspelat = kvar.length < 2;
  if (slutspelat) t.append(el('p', '', kvar[0] === b.spelare[0] ? 'Du har tagit alla marker och vunnit bordet!' : `${kvar[0].namn} har vunnit bordet.`));
  else if (!b.spelare[0].marker) t.append(el('p', '', 'Dina marker är slut, men du kan titta på.'));
  net.jagKlar = false;
  const oga = logg.length || b.resultat.visning ? [knapp('Genomgång', '', visaGenomgang)] : [];
  $('drag').replaceChildren(...oga, knapp(slutspelat ? 'Spela igen' : 'Ny giv', slutspelat ? 'alla får 1 000' : '', () => {
    net.jagKlar = true;
    if (arVard()) kollaKlara();
    else { net.kanal.skicka({ t: 'klar', nr: b.nr }); vanta('Väntar på de andra'); }
  }, 'rek'));
}
function kollaKlara() {
  if (!arVard() || net.iRum || b?.fas !== 'klar' || !net.jagKlar) return;
  const slutspelat = b.spelare.filter(p => p.marker > 0).length < 2;
  const saknas = net.platser.filter((p, i) => p.typ === 'gast' && p.online && !net.klara.has(p.id) && (slutspelat || b.spelare[i].marker > 0));
  const starta = () => {
    net.jagKlar = false; net.klara.clear(); net.steg = 0;
    if (slutspelat) b.spelare.forEach(p => { p.marker = 1000; });
    inst.ai = Math.max(...b.spelare.slice(1).map(p => p.niva));
    spelaGiv();
  };
  if (!saknas.length) return starta();
  $('drag').replaceChildren(el('p', '', `Väntar på ${namnen(saknas.map(p => p.namn))}`), knapp('Starta ändå', '', starta));
}
function nyNiva() {
  if (arVard()) { net.platser[0].niva = inst.jag; sparaBord(); } else net.kanal.skicka({ t: 'hej', namn: mitt(), niva: inst.jag });
}

// --- Gästen ---
function gaMed(v) {
  korning++;
  net = { ...v, roll: 'gast', ko: [], tur: null, skickat: null };
  b = null;
  minne.spara('van', { roll: 'gast', kod: v.kod, token: v.token, tid: Date.now() });
  // Koden i adressen gör att man kommer tillbaka till bordet om sidan laddas om.
  history.replaceState(null, '', lank(v).slice(location.origin.length));
  const k = net.kanal = new Kanal(net);
  $('rumRubrik').textContent = 'Välkommen till bordet';
  $('rumText').textContent = 'Ansluter.';
  ritaRum([], false);
  $('rumIntro').hidden = val.jag > 0 || minne.las('introKlar', false);
  visa('rum'); hallTand();
  const hej = () => k.skicka({ t: 'hej', namn: mitt(), niva: val.jag });
  const vantaVard = () => { natText('Värden är borta, väntar'); $('rumText').textContent = 'Värden är inte ansluten just nu. Bordet öppnas när hen är tillbaka.'; };
  k.addEventListener('uppe', e => { if (e.detail.vard) { natText(); hej(); } else vantaVard(); });
  k.addEventListener('in', () => { natText(); hej(); });
  k.addEventListener('ut', vantaVard);
  k.addEventListener('nere', () => { natText('Ingen kontakt, försöker igen'); $('rumText').textContent = 'Ingen kontakt. Försöker igen.'; });
  k.addEventListener('stopp', e => stoppad(e.detail.kod));
  k.addEventListener('m', e => {
    if (e.detail.fran !== 'vard') return;
    const m = e.detail.m;
    if (m.t === 'rum') {
      ritaRum(m.platser, false);
      $('rumText').textContent = `Du är med. ${m.platser[0].namn} delar snart ut korten.`;
      if (!manus && $('rum').hidden) { avbrytTur(); net.ko.length = 0; b = null; net.tur = null; visa('rum'); }
    } else if (m.t === 'fullt') stoppad(4005);
    else if (m.t === 'paus') vantaVard();
    else if (m.t === 'h') { net.ko.push(m); if (!net.jobbar) betaAv(net); }
  });
}
$('rumIntro').addEventListener('click', () => introducera(() => { $('rumIntro').hidden = true; visa('rum'); }));
function avbrytTur() { vantar = null; if ($('varning').open) $('varning').close(); }
// Visar händelserna i tur och ordning, så att allt hinner synas.
async function betaAv(n) {
  n.jobbar = true;
  while (net === n && n.ko.length) {
    const m = n.ko.shift(), x = m.typ;
    if (manus) { korning++; avslutaIntro(); }
    const ny = packaUpp(m.b), nyckel = ny.nr + ':' + ny.steg;
    const forsta = !b || $('bord').hidden;
    if (x === 'allt' && !forsta && n.tur === nyckel && vantar) { b = ny; ritaMot(); continue; }
    const fore = b?.bord?.length ?? 0;
    if (!vantar || n.tur !== nyckel) avbrytTur();
    const gammal = b;
    b = ny;
    if (forsta || x === 'giv') instIhop(val.jag);
    if (forsta) visa('bord');
    if (x === 'giv' || x === 'allt' || forsta || gammal?.nr !== b.nr) {
      if ($('genomgang').open) $('genomgang').close();
      const behall = x === 'allt' && gammal?.nr === b.nr ? logg : [];
      ritaNyGiv();
      logg = behall;
      if (b.bord.length) ritaGata(0);
      if (b.spelare[0].lagt) $('hand').classList.add('lagd');
      if (b.fas === 'klar') { slut(); if (n.klarNr === b.nr || m.klar) vanta('Väntar på de andra'); }
      else if (x === 'giv') { vanta('Korten delas ut'); await sov(700); }
    } else if (x === 'drag') {
      ritaHandelse(m.h, m.h.spelare, m.h.fore);
      if (m.h.spelare === 0 && m.h.typ === 'lägg') $('hand').classList.add('lagd');
      await sov(n.ko.length > 3 ? 60 : 300);
    } else if (x === 'gata') { ritaGata(fore); await sov(n.ko.length > 3 ? 60 : 500); }
    else if (x === 'slut') slut();
    if (net !== n) break;
    if (!n.ko.length && b.fas === 'agera') {
      ritaMot();
      if (b.tur === 0) minTurSomGast(n, nyckel); else vanta(`${b.spelare[b.tur].namn} tänker`);
    }
  }
  n.jobbar = false;
}
async function minTurSomGast(n, nyckel) {
  if (n.skickat?.nyckel === nyckel) { n.kanal.skicka(n.skickat.m); return vanta('Skickar ditt drag'); }
  n.tur = nyckel;
  const m = { t: 'drag', nr: b.nr, steg: b.steg };
  const d = await minTur();
  if (net !== n || n.tur !== nyckel) return;
  n.tur = null;
  n.skickat = { nyckel, m: { ...m, d } };
  const skicka = () => {
    if (net !== n || n.skickat.nyckel !== nyckel || b.nr + ':' + b.steg !== nyckel) return;
    n.kanal.skicka(n.skickat.m);
    setTimeout(skicka, 4000);
  };
  skicka();
  tomt(); vanta('Skickar ditt drag');
}

function start() {
  const rum = lasLank(location.hash);
  if (!rum || !SERVER) return visaStart();
  const v = minne.las('van', null);
  // Den som laddar om sidan kommer direkt tillbaka till sin plats.
  if (v?.kod === rum.kod && v.roll === 'gast' && mitt()) return gaMed(v);
  visaVan(rum);
}
addEventListener('hashchange', () => { if (lasLank(location.hash)) { korning++; avslutaIntro(); const h = location.hash; lamna(); history.replaceState(null, '', h); start(); } });
start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.givTest = { get b() { return b; }, get rek() { return rek; }, get net() { return net; } };
