// Backgammon: reglerna, AI:n och råden.
// Varje spelare räknar sina egna spetsar från 24 till 1. Plats 25 är mitten (slagna brickor) och 0 är av brädet.
// Motståndarens spets q är alltså min spets 25 - q.

const START = () => { const a = Array(26).fill(0); a[24] = 2; a[13] = 5; a[8] = 3; a[6] = 5; return a; };
export const steg = a => a.reduce((s, n, p) => s + n * p, 0);

export function nytt(n, { kub = false } = {}, slump = Math.random) { return nyGiv({ n: 2, poang: [0, 0], kubPa: kub, giv: -1 }, slump); }
export function nyGiv(s, slump = Math.random) {
  let a, b; do { a = 1 + Math.floor(slump() * 6); b = 1 + Math.floor(slump() * 6); } while (a === b);
  return Object.assign(s, { giv: s.giv + 1, b: [START(), START()], tur: a > b ? 0 : 1, fas: 'flytta', t: [a, b], kub: 1, agare: -1, drag: 0, klar: false, vinnare: -1, varde: 0, ge: false });
}
export const tur = s => s.klar ? null : s.fas === 'svar' ? 1 - s.tur : s.tur;

// --- Dragen ---
const bakre = a => { for (let p = 25; p > 0; p--) if (a[p]) return p; return 0; };
// Vart en bricka hamnar, eller -1 om det inte går.
export function mal(jag, hon, fran, t) {
  if (!jag[fran] || (jag[25] && fran !== 25)) return -1;
  const till = fran - t;
  if (till > 0) return hon[25 - till] > 1 ? -1 : till;
  const b = bakre(jag);
  if (b > 6) return -1;
  return till === 0 || fran === b ? 0 : -1;
}
export function flytta(jag, hon, fran, till) {
  const j = [...jag], h = [...hon];
  j[fran]--; j[till]++;
  let slog = false;
  if (till > 0 && h[25 - till] === 1) { h[25 - till] = 0; h[25]++; slog = true; }
  return { j, h, slog };
}
const fler = t => t[0] === t[1] ? [t[0], t[0], t[0], t[0]] : [...t];
// Flest tärningar som går att använda härifrån.
function mest(j, h, kvar) {
  let m = 0;
  for (const t of new Set(kvar)) for (let p = 25; p > 0; p--) {
    const till = mal(j, h, p, t);
    if (till < 0) continue;
    const r = [...kvar]; r.splice(r.indexOf(t), 1);
    const x = flytta(j, h, p, till);
    m = Math.max(m, 1 + (r.length ? mest(x.j, x.h, r) : 0));
    if (m === kvar.length) return m;
  }
  return m;
}
// De steg som är tillåtna nu: [från, till, tärning]. Man måste använda så många tärningar som går.
export function stegNu(j, h, kvar) {
  const m = kvar.length ? mest(j, h, kvar) : 0, ut = [];
  if (!m) return ut;
  for (const t of new Set(kvar)) for (let p = 25; p > 0; p--) {
    const till = mal(j, h, p, t);
    if (till < 0) continue;
    const r = [...kvar]; r.splice(r.indexOf(t), 1);
    const x = flytta(j, h, p, till);
    if (1 + (r.length ? mest(x.j, x.h, r) : 0) === m) ut.push([p, till, t]);
  }
  // Går bara den ena tärningen att använda ska det vara den högre om det går.
  if (m === 1 && kvar.length === 2 && kvar[0] !== kvar[1]) { const hog = Math.max(...kvar), a = ut.filter(x => x[2] === hog); return a.length ? a : ut; }
  return ut;
}
// Alla ställningar man kan nå, med stegen dit.
export function allaDrag(j, h, t) {
  const ut = new Map(), sedda = new Set(), kvar0 = fler(t), m = mest(j, h, kvar0), hog = Math.max(...t);
  const ga = (j, h, kvar, vag) => {
    const nyckel = j.join() + '|' + h.join() + '|' + kvar.length + (kvar[0] ?? '');
    if (sedda.has(nyckel)) return; sedda.add(nyckel);
    if (vag.length === m) { const n = j.join() + '|' + h.join(); if (!(m === 1 && t[0] !== t[1] && vag[0][2] !== hog && [...Array(26).keys()].some(p => p && mal(j0, h0, p, hog) >= 0))) ut.has(n) || ut.set(n, { j, h, vag }); return; }
    for (const d of new Set(kvar)) for (let p = 25; p > 0; p--) {
      const till = mal(j, h, p, d);
      if (till < 0) continue;
      const r = [...kvar]; r.splice(r.indexOf(d), 1);
      const x = flytta(j, h, p, till);
      ga(x.j, x.h, r, [...vag, [p, till, d]]);
    }
  };
  const j0 = j, h0 = h;
  if (!m) return [{ j, h, vag: [] }];
  ga(j, h, kvar0, []);
  return [...ut.values()];
}
const kanDubbla = s => s.kubPa && s.kub < 64 && (s.agare === -1 || s.agare === s.tur);
export function tillatet(s, i, d) {
  if (tur(s) !== i || !d) return false;
  if (s.fas === 'slag') return d.typ === 'sla' || (d.typ === 'dubbla' && kanDubbla(s));
  if (s.fas === 'svar') return d.typ === 'ta' || d.typ === 'ge';
  if (d.typ !== 'flytta' || !Array.isArray(d.vag)) return false;
  let j = s.b[i], h = s.b[1 - i], kvar = fler(s.t);
  for (const [p, till, t] of d.vag) {
    if (!stegNu(j, h, kvar).some(x => x[0] === p && x[1] === till && x[2] === t)) return false;
    ({ j, h } = flytta(j, h, p, till)); kvar.splice(kvar.indexOf(t), 1);
  }
  return !stegNu(j, h, kvar).length;
}
const sla = (s, slump) => { s.t = [1 + Math.floor(slump() * 6), 1 + Math.floor(slump() * 6)]; s.fas = 'flytta'; };
function slut(s, i, varde) { s.klar = true; s.vinnare = i; s.varde = varde; s.poang[i] += varde; }
export function gor(s, i, d, slump = Math.random) {
  if (d.typ === 'sla') { sla(s, slump); return { typ: 'sla', i, t: s.t }; }
  if (d.typ === 'dubbla') { s.fas = 'svar'; return { typ: 'dubbla', i, v: s.kub * 2 }; }
  if (d.typ === 'ta') { s.kub *= 2; s.agare = i; sla(s, slump); return { typ: 'ta', i, t: s.t }; }
  if (d.typ === 'ge') { s.ge = true; slut(s, 1 - i, s.kub); return { typ: 'ge', i, slut: true }; }
  let j = s.b[i], h = s.b[1 - i], slog = 0;
  for (const [p, till] of d.vag) { const x = flytta(j, h, p, till); j = x.j; h = x.h; slog += x.slog; }
  s.b[i] = j; s.b[1 - i] = h; s.drag++;
  const e = { typ: 'flytta', i, vag: d.vag, slog, t0: s.t };
  if (j[0] === 15) {
    // Har motståndaren inte fått av någon bricka blir det dubbelt, och tredubbelt om någon är kvar hos vinnaren.
    const g = h[0] ? 1 : h.slice(19).some(Boolean) ? 3 : 2;
    slut(s, i, s.kub * g); e.slut = true; return e;
  }
  s.tur = 1 - i;
  if (kanDubbla(s)) s.fas = 'slag'; else { sla(s, slump); e.t = s.t; }
  return e;
}
export function syn(s, p) {
  const r = i => i < 0 ? -1 : (i - p + 2) % 2, t = tur(s);
  return { n: 2, tur: t === null ? -1 : r(t), fas: s.fas, jag: s.b[p], hon: s.b[1 - p], t: s.t, kub: s.kub, agare: r(s.agare), kubPa: s.kubPa, kanDubbla: s.fas === 'slag' && kanDubbla(s), poang: p ? [s.poang[1], s.poang[0]] : s.poang, giv: s.giv, drag: s.drag, klar: s.klar, vinnare: s.klar ? r(s.vinnare) : -1, varde: s.varde, ge: s.ge };
}
export const tarningar = v => fler(v.t);

// --- Bedömning av en ställning ---
const SKOTT = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3];
const VIKT = [0, 1, 2, 5, 8, 10, 8, 7, 3, 2, 2, 1, 1];
export const kontakt = (j, h) => bakre(j) + bakre(h) > 25;
// Chansen ungefär att motståndaren träffar min ensamma bricka på spets p.
function risk(h, p) {
  let fri = 1;
  for (let q = 25; q > 25 - p; q--) if (h[q]) { const d = q - (25 - p); fri *= 1 - (SKOTT[d] ?? 1) / 36; }
  return 1 - fri;
}
function halva(j, h) {
  let v = 0, hem = 0, langd = 0, bast = 0;
  const hemH = [1, 2, 3, 4, 5, 6].filter(p => h[p] > 1).length;
  for (let p = 1; p <= 24; p++) {
    if (j[p] > 1) { v += VIKT[p] ?? 0; if (p <= 6) hem++; if (p >= 18) v += p === 20 || p === 21 ? 7 : 3; }
    if (j[p] > 1 && p <= 12) bast = Math.max(bast, ++langd); else langd = 0;
    if (j[p] > 4) v -= (j[p] - 4) * 1.5;
    if (j[p] === 1) v -= risk(h, p) * ((25 - p) + 5 + hemH * 4);
  }
  if (bast > 3 && bakre(h) > 12) v += (bast - 3) * 7;
  if (h[25]) v += h[25] * (3 + hem * hem * 0.8);
  return v;
}
// Ungefärliga steg i försprång för den som just flyttat. Används för att jämföra drag.
export function betyg(j, h) {
  if (j[0] === 15) return 200;
  const d = steg(h) - steg(j);
  if (kontakt(j, h)) return d + halva(j, h) - halva(h, j) * 0.9;
  // Ren kapplöpning: undvik att slösa steg på de lägsta spetsarna.
  const sl = a => a[1] * 1.5 + a[2] * 0.8 + (15 - a[0]) * 1.2;
  return (d + sl(h) - sl(j)) * 1.6;
}
const SLAG = []; for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) SLAG.push([a, b, a === b ? 1 : 2]);
const bast = (j, h, t, f = betyg) => { let m = -1e9, x = null; for (const d of allaDrag(j, h, t)) { const v = f(d.j, d.h); if (v > m) { m = v; x = d; } } return { v: m, x }; };
// Tänker också igenom motståndarens svar på alla 21 slag.
function djupt(d) { let s = 0; for (const [a, b, n] of SLAG) s += n * bast(d.h, d.j, [a, b]).v; return -s / 36; }
export function provaDrag(v, { djup = 4 } = {}) {
  const alt = allaDrag(v.jag, v.hon, v.t).map(x => ({ x, v: betyg(x.j, x.h) })).sort((a, b) => b.v - a.v);
  if (djup && alt.length > 1 && kontakt(v.jag, v.hon) && alt[0].v < 190) {
    const topp = alt.slice(0, djup); topp.forEach(a => { a.v = a.x.j[0] === 15 ? 200 : djupt(a.x); }); topp.sort((a, b) => b.v - a.v);
    const min = topp.at(-1).v, ref = alt[Math.min(djup, alt.length) - 1].v;
    alt.slice(djup).forEach(a => { a.v = Math.min(min, min + a.v - ref); });
    return [...topp, ...alt.slice(djup)];
  }
  return alt;
}
// Vinstchansen före eget slag.
export function chans(j, h) {
  const d = steg(h) - steg(j);
  if (!kontakt(j, h)) return 1 / (1 + Math.exp(-(d + 4) / (2.2 + 0.055 * steg(j))));
  return 1 / (1 + Math.exp(-(-betyg(h, j) + 6) / 32));
}
export function ai(v, niva, slump = Math.random) {
  if (v.fas === 'slag') { const c = chans(v.jag, v.hon); return { typ: v.kanDubbla && niva >= 2 && c > 0.72 && c < 0.9 ? 'dubbla' : 'sla' }; }
  if (v.fas === 'svar') return { typ: 1 - chans(v.hon, v.jag) > (niva >= 2 ? 0.24 : 0.15) ? 'ta' : 'ge' };
  if (niva === 0) { const a = allaDrag(v.jag, v.hon, v.t); return { typ: 'flytta', vag: a[Math.floor(slump() * a.length)].vag }; }
  const alt = provaDrag(v, { djup: niva >= 3 ? 4 : 0 });
  // Nybörjaren väljer ofta något som bara är hyfsat.
  const i = niva === 1 ? Math.min(alt.length - 1, Math.floor(-Math.log(1 - slump()) * 2.2)) : 0;
  return { typ: 'flytta', vag: alt[i].x.vag };
}

// --- Råd ---
export function rad(v) {
  if (v.fas === 'slag') {
    const c = chans(v.jag, v.hon), ja = v.kanDubbla && c > 0.72 && c < 0.9;
    return { drag: { typ: ja ? 'dubbla' : 'sla' }, rubrik: ja ? 'Dubbla' : 'Slå tärningarna', text: ja ? `Du leder klart. Dubblar du måste motståndaren ge upp eller spela vidare om ${v.kub * 2} poäng.` : c >= 0.9 ? 'Du leder så mycket att motståndaren skulle ge upp. Spela vidare och försök vinna dubbelt.' : 'Det är för tidigt att dubbla.', alt: [], viktig: ja };
  }
  if (v.fas === 'svar') {
    const c = 1 - chans(v.hon, v.jag), ja = c > 0.24;
    return { drag: { typ: ja ? 'ta' : 'ge' }, rubrik: ja ? 'Ta emot' : 'Ge upp partiet', text: ja ? 'Du har tillräckligt god chans för att det ska löna sig. Sedan är det bara du som får dubbla.' : `Du ligger för långt efter. Det är bättre att förlora ${v.kub} än ${v.kub * 2}.`, alt: [], viktig: true };
  }
  const alt = provaDrag(v), x = alt[0].x, vag = x.vag, j = v.jag, h = v.hon;
  const ensam = a => a.reduce((s, n, p) => s + (n === 1 && p > 0 && p < 25 && risk(h, p) > 0.02), 0);
  const nya = [...Array(25).keys()].filter(p => p && x.j[p] > 1 && j[p] < 2);
  const slog = x.h[25] - h[25], av = x.j[0] - j[0];
  let rubrik, text;
  if (!vag.length) { rubrik = 'Du kan inte flytta'; text = j[25] ? 'Brickan i mitten måste in först, men de platser du slog är stängda.' : 'Alla platser du kan nå är stängda. Turen går vidare.'; }
  else if (slog > 0) { rubrik = slog > 1 ? 'Slå två brickor' : 'Slå brickan'; text = 'En ensam bricka går att slå. Den hamnar i mitten och måste börja om från början.'; }
  else if (j[25]) { rubrik = 'Gå in från mitten'; text = 'En slagen bricka måste in på brädet innan du får flytta något annat.'; }
  else if (av) { rubrik = av > 1 ? `Ta av ${['', '', 'två', 'tre', 'fyra'][av]} brickor` : 'Ta av en bricka'; text = 'Alla dina brickor är hemma, så nu får du ta av dem. Först med alla av vinner.'; }
  else if (!kontakt(j, h)) { rubrik = 'Spring hem'; text = 'Ni har passerat varandra. Nu gäller det bara att komma hem fort utan att slösa steg.'; }
  else if (nya.length) { rubrik = 'Ställ två brickor ihop'; text = 'Två på samma plats är trygga och stänger vägen för motståndaren. En ensam bricka kan bli slagen.'; }
  else if (ensam(x.j) < ensam(j)) { rubrik = 'Gå i säkerhet'; text = 'Då lämnar du färre brickor ensamma.'; }
  else if (ensam(x.j) > ensam(j)) { rubrik = 'Ta en liten risk'; text = 'Brickan blir ensam, men kan hjälpa dig att stänga en plats i nästa drag.'; }
  else { rubrik = 'Flytta tryggt framåt'; text = 'Du kommer närmare utan att lämna någon bricka i fara.'; }
  return { drag: { typ: 'flytta', vag }, rubrik, text, alt, viktig: alt.length > 1 && (slog > 0 || (alt[0].v - alt[Math.min(4, alt.length - 1)].v > 6)) };
}
export function forlust(r, d) {
  if (d.typ !== 'flytta' || !r.alt.length) return r.drag.typ === d.typ ? 0 : 0.1;
  const slutlage = vag => vag.map(x => x.slice(0, 2).join('/')).sort().join(' ');
  const a = r.alt.find(a => a.x.j.join() === d.stallning) ?? r.alt.find(a => slutlage(a.x.vag) === slutlage(d.vag));
  return a ? Math.min(1, (r.alt[0].v - a.v) / 60) : 0;
}
