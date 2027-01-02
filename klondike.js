// Reglerna för Klondike, och hjälpen som hittar nästa drag.
// Ett kort är ett tal: valor * 4 + farg, som i motor.js. Här är esset lägst.
import { valor, farg, blanda } from './motor.js';

export const rang = k => (valor(k) + 1) % 13; // ess 0, tvåa 1, kung 12
export const rod = k => farg(k) === 1 || farg(k) === 2;
export const passarHem = (s, k) => s.hem[farg(k)] === rang(k);
export const passarPa = (k, under) => under === undefined ? rang(k) === 12 : rod(k) !== rod(under) && rang(under) === rang(k) + 1;

// Samma frö ger alltid samma giv.
export function slumpare(fro) {
  let a = fro >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function ny(fro, drar) {
  const lek = blanda(slumpare(fro));
  // hem: hur många kort som ligger hemma i varje färg
  const s = { fro, drar, lek, hog: [], hem: [0, 0, 0, 0], kol: [] };
  for (let i = 0; i < 7; i++) s.kol.push({ ned: lek.splice(-i - 1, i), upp: [lek.pop()] });
  return s;
}
export const kopia = s => ({ ...s, lek: [...s.lek], hog: [...s.hog], hem: [...s.hem], kol: s.kol.map(k => ({ ned: [...k.ned], upp: [...k.upp] })) });
export const klar = s => s.hem.every(n => n === 13);
const sist = a => a[a.length - 1];

// Kortet eller korten som ett drag flyttar.
export function korten(s, d) {
  if (d.fran === 'hog') return s.hog.slice(-1);
  if (d.fran === 'hem') return s.hem[d.i] ? [((s.hem[d.i] - 1 + 12) % 13) * 4 + d.i] : [];
  return s.kol[d.i].upp.slice(-d.antal);
}
export function tillatet(s, d) {
  if (d.typ === 'dra') return s.lek.length + s.hog.length > 0;
  const k = korten(s, d);
  if (!k.length || (d.fran === 'kol' && k.length !== d.antal)) return false;
  if (d.till === 'hem') return d.fran !== 'hem' && k.length === 1 && passarHem(s, k[0]);
  if (d.fran === 'kol' && d.i === d.j) return false;
  return passarPa(k[0], sist(s.kol[d.j].upp));
}
// Gör draget. Svarar med hur många dolda kort som vändes.
export function gor(s, d) {
  if (d.typ === 'dra') {
    if (!s.lek.length) { s.lek = s.hog.reverse(); s.hog = []; } else for (let i = 0; i < s.drar && s.lek.length; i++) s.hog.push(s.lek.pop());
    return 0;
  }
  const k = korten(s, d);
  if (d.fran === 'hog') s.hog.pop();
  else if (d.fran === 'hem') s.hem[d.i]--;
  else s.kol[d.i].upp.splice(-d.antal);
  if (d.till === 'hem') s.hem[farg(k[0])]++; else s.kol[d.j].upp.push(...k);
  if (d.fran === 'kol') {
    const v = s.kol[d.i];
    if (!v.upp.length && v.ned.length) { v.upp.push(v.ned.pop()); return 1; }
  }
  return 0;
}

const kanSpelas = (s, k) => passarHem(s, k) || s.kol.some(v => passarPa(k, sist(v.upp)));
// Kommer något kort fram i högen som går att lägga?
export function hogenHjalper(s) {
  const lek = [...s.lek], hog = [...s.hog];
  const varv = Math.ceil((lek.length + hog.length) / s.drar) + 2;
  for (let v = 0, vant = 0; v < varv * 2 && vant < 2; v++) {
    if (!lek.length) { lek.push(...hog.reverse()); hog.length = 0; vant++; }
    for (let i = 0; i < s.drar && lek.length; i++) hog.push(lek.pop());
    if (hog.length && kanSpelas(s, sist(hog))) return true;
  }
  return false;
}

// Alla drag som för spelet framåt, med en vikt och ett skäl.
export function forslag(s) {
  const ut = [], lagg = (vikt, skal, d) => ut.push({ vikt, skal, d: { typ: 'flytta', ...d } });
  // Säkert att lägga hem: inget kort i motsatt färg kan behöva det längre.
  const saker = k => { const a = rod(k) ? [0, 3] : [1, 2]; return rang(k) <= 1 || rang(k) <= Math.min(s.hem[a[0]], s.hem[a[1]]) + 1; };
  const h = sist(s.hog);
  const kungVantar = (h !== undefined && rang(h) === 12) || s.kol.some(v => v.ned.length && rang(v.upp[0]) === 12);
  if (h !== undefined) {
    if (passarHem(s, h)) lagg(saker(h) ? 92 : 40, 'hem', { fran: 'hog', till: 'hem' });
    let tom = false;
    s.kol.forEach((v, j) => { if (!passarPa(h, sist(v.upp))) return; if (!v.upp.length) { if (tom) return; tom = true; } lagg(v.upp.length ? 50 : 48, v.upp.length ? 'hog' : 'kung', { fran: 'hog', till: 'kol', j }); });
  }
  s.kol.forEach((v, i) => {
    if (!v.upp.length) return;
    const t = sist(v.upp), dolda = v.ned.length;
    if (passarHem(s, t)) lagg(saker(t) ? 95 : v.upp.length === 1 && dolda ? 90 : 38, v.upp.length === 1 && dolda ? 'vandhem' : 'hem', { fran: 'kol', i, antal: 1, till: 'hem' });
    let tom = false;
    s.kol.forEach((m, j) => {
      if (i === j) return;
      const mal = sist(m.upp), antal = v.upp.length;
      if (mal === undefined) {
        if (!tom && dolda && passarPa(v.upp[0], undefined)) { tom = true; lagg(70 + dolda, 'kungvand', { fran: 'kol', i, antal, till: 'kol', j }); }
        return;
      }
      if (passarPa(v.upp[0], mal)) {
        if (dolda) lagg(80 + dolda, 'vand', { fran: 'kol', i, antal, till: 'kol', j });
        else if (kungVantar) lagg(60, 'tom', { fran: 'kol', i, antal, till: 'kol', j });
      }
      for (let p = 1; p < antal; p++) if (passarPa(v.upp[p], mal) && passarHem(s, v.upp[p - 1])) lagg(36, 'frigor', { fran: 'kol', i, antal: antal - p, till: 'kol', j });
    });
  });
  if (hogenHjalper(s)) ut.push({ vikt: 30, skal: 'dra', d: { typ: 'dra' } });
  return ut.sort((a, b) => b.vikt - a.vikt);
}

// Spelar färdigt på låtsas. Med brus provas olika vägar. Svarar med dragen om det gick ut.
export function spelaUt(s0, slump = null, brus = 0, max = 700) {
  const s = kopia(s0), vag = [];
  let utan = 0;
  while (!klar(s)) {
    const f = forslag(s);
    if (!f.length || vag.length > max || utan > 60) return null;
    let val = f[0];
    if (slump) { let b = -1; for (const x of f) { const v = x.vikt + slump() * brus; if (v > b) { b = v; val = x; } } }
    utan = val.skal === 'dra' ? utan + 1 : 0;
    gor(s, val.d); vag.push(val);
  }
  return vag;
}
// Letar en väg som går ut. Hinner den inte svarar den null, vilket inte betyder att det är omöjligt.
export function losning(s, { ms = 60, slump = Math.random } = {}) {
  const t = Date.now();
  let vag = spelaUt(s);
  while (!vag && Date.now() - t < ms) vag = spelaUt(s, slump, 15 + slump() * 45);
  return vag;
}
// När alla kort är vända går resten av sig själv.
export const kanSkordas = s => s.kol.every(v => !v.ned.length) && !klar(s) ? spelaUt(s) : null;

// Dit ett kort helst går när man trycker på det.
export function bastaMal(s, fran) {
  const k = korten(s, fran);
  if (!k.length) return null;
  const hem = { typ: 'flytta', ...fran, till: 'hem' };
  if (tillatet(s, hem)) return hem;
  const botten = fran.fran === 'kol' && s.kol[fran.i].upp.length === fran.antal && !s.kol[fran.i].ned.length;
  const mal = s.kol.map((v, j) => ({ v, d: { typ: 'flytta', ...fran, till: 'kol', j } })).filter(x => tillatet(s, x.d) && !(botten && !x.v.upp.length));
  mal.sort((a, b) => b.v.upp.length - a.v.upp.length);
  return mal[0]?.d ?? null;
}
