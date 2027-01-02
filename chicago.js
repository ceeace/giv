// Chicago: reglerna, AI:n och råden. Två byten, pokerpoäng efter det första bytet och i slutet,
// fem poäng för sista sticket och först till 52.
import { valor, farg, blanda, poang, beskriv, FARGER, ENTAL } from './motor.js';

export const MAL = 52;
// Handen som ord i en mening: du har ett par, en triss, en stege.
const HAR = ['inget par', 'ett par', 'två par', 'en triss', 'en stege', 'en färg', 'en kåk', 'ett fyrtal', 'en färgstege'];
export const har = h => HAR[poang(h) >> 20];
// Poäng för högt kort, par, två par, triss, stege, färg, kåk, fyrtal och färgstege.
const P = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const pokerpoang = kort => { const b = beskriv(kort); return b.plats === 10 ? MAL : P[poang(kort) >> 20]; };
const ordna = h => h.sort((a, b) => farg(a) - farg(b) || valor(b) - valor(a));

export function nytt(n) { return nyGiv({ n, poang: Array(n).fill(0), giv: -1 }); }
export function nyGiv(s, slump = Math.random) {
  if (s.matchklar) { s.poang = Array(s.n).fill(0); }
  const lek = blanda(slump), giv = s.giv + 1, forst = giv % s.n;
  const hand = Array.from({ length: s.n }, () => ordna(lek.splice(-5)));
  return Object.assign(s, { giv, lek, hand, slangda: [], egnaSlangda: hand.map(() => []), fas: 'byt1', forst, tur: forst, gjort: 0, bytte: Array(s.n).fill(-1), bord: [], forra: null, spelade: [], utan: hand.map(() => []), stick: 0, femma: null, poker: null, rader: [], klar: false, matchklar: false, vinnare: -1 });
}
export const tur = s => s.klar ? null : s.tur;
export const lagliga = (hand, bord) => { const f = bord.length ? hand.filter(k => farg(k) === farg(bord[0].k)) : []; return f.length ? f : hand; };
export function tillatet(s, i, d) {
  if (s.klar || s.tur !== i || !d) return false;
  if (s.fas !== 'spel') return d.typ === 'byt' && Array.isArray(d.kort) && new Set(d.kort).size === d.kort.length && d.kort.every(k => s.hand[i].includes(k));
  return d.typ === 'lagg' && lagliga(s.hand[i], s.bord).includes(d.k);
}
// Bästa pokerhanden får poäng. Är två lika bra får båda.
function raknaPoker(s, hander, namn) {
  const v = hander.map(poang), m = Math.max(...v), vinnare = v.flatMap((x, i) => x === m ? [i] : []), p = pokerpoang(hander[vinnare[0]]);
  if (p) for (const i of vinnare) { s.poang[i] += p; s.rader.push({ i, p, text: `${beskriv(hander[i]).ord[0].toUpperCase()}${beskriv(hander[i]).ord.slice(1)} ${namn}` }); }
  return { vinnare, p, ord: beskriv(hander[vinnare[0]]).ord };
}
export const stickvinnare = bord => bord.reduce((a, b) => farg(b.k) === farg(a.k) && valor(b.k) > valor(a.k) ? b : a).i;
export function gor(s, i, d, slump = Math.random) {
  if (d.typ === 'byt') {
    const nya = [];
    s.hand[i] = s.hand[i].filter(k => !d.kort.includes(k));
    for (let j = 0; j < d.kort.length; j++) {
      if (!s.lek.length) { s.lek = s.slangda.sort(() => slump() - 0.5); s.slangda = []; }
      nya.push(s.lek.pop());
    }
    s.slangda.push(...d.kort); s.egnaSlangda[i].push(...d.kort);
    s.hand[i].push(...nya); ordna(s.hand[i]);
    s.bytte[i] = d.kort.length; s.gjort++; s.tur = (i + 1) % s.n;
    const h = { typ: 'byt', i, antal: d.kort.length, hemligt: { nya } };
    if (s.gjort === s.n) {
      s.gjort = 0; s.tur = s.forst;
      if (s.fas === 'byt1') { h.poker = s.poker = raknaPoker(s, s.hand, 'efter första bytet'); s.fas = 'byt2'; } else { s.fas = 'spel'; s.femma = s.hand.map(x => [...x]); h.spel = true; }
    }
    return h;
  }
  const lett = s.bord.length ? farg(s.bord[0].k) : farg(d.k);
  s.hand[i].splice(s.hand[i].indexOf(d.k), 1);
  if (farg(d.k) !== lett && !s.utan[i].includes(lett)) s.utan[i].push(lett);
  s.bord.push({ i, k: d.k }); s.spelade.push(d.k);
  const h = { typ: 'lagg', i, k: d.k };
  if (s.bord.length < s.n) { s.tur = (i + 1) % s.n; return h; }
  const v = stickvinnare(s.bord);
  h.stick = { vinnare: v, bord: s.bord }; s.forra = s.bord; s.bord = []; s.tur = v; s.stick++;
  if (s.stick === 5) {
    s.poang[v] += 5; s.rader.push({ i: v, p: 5, text: 'Sista sticket' });
    h.poker = s.poker = raknaPoker(s, s.femma, 'i slutet');
    s.klar = true; h.slut = true;
    const m = Math.max(...s.poang), basta = s.poang.flatMap((x, j) => x === m ? [j] : []);
    // Står två lika på toppen spelas en giv till.
    if (m >= MAL && basta.length === 1) { s.matchklar = true; s.vinnare = basta[0]; }
  }
  return h;
}
export function syn(s, p) {
  const r = i => (i - p + s.n) % s.n, v = a => a.map((_, i) => a[(i + p) % s.n]), bord = b => b.map(x => ({ i: r(x.i), k: x.k }));
  return { n: s.n, tur: s.klar ? -1 : r(s.tur), fas: s.fas, egna: [...s.hand[p]], egnaSlangda: s.egnaSlangda[p], mina5: s.femma?.[p] || null, antal: v(s.hand.map(h => h.length)), poang: v(s.poang), bytte: v(s.bytte), bord: bord(s.bord), spelade: s.spelade, utan: v(s.utan), stick: s.stick, giv: s.giv, poker: s.poker && { ...s.poker, vinnare: s.poker.vinnare.map(r) }, rader: s.rader.map(x => ({ ...x, i: r(x.i) })), klar: s.klar, matchklar: s.matchklar, vinnare: s.matchklar ? r(s.vinnare) : -1, hander: s.klar ? v(s.femma) : null };
}

// --- Byten ---
// Så behåller en van spelare: par och bättre, annars fyra i färg eller följd, annars de högsta korten.
function behall(h, niva = 2) {
  const n = {}; for (const k of h) (n[valor(k)] ||= []).push(k);
  if (poang(h) >> 20 >= 4) return [...h];
  const par = Object.values(n).filter(a => a.length > 1).flat();
  if (par.length) return par;
  if (niva >= 2) {
    for (let f = 0; f < 4; f++) { const a = h.filter(k => farg(k) === f); if (a.length === 4) return a; }
    const v = [...h].sort((a, b) => valor(a) - valor(b));
    for (const a of [v.slice(0, 4), v.slice(1)]) if (valor(a[3]) - valor(a[0]) === 3 && valor(a[3]) < 12) return a;
  }
  return h.filter(k => valor(k) >= 11).slice(0, 2);
}
// Hur starka händer de andra brukar ha efter ett byte. Räknas ut en gång.
let jamfor = null;
function motstand(slump) {
  if (jamfor) return jamfor;
  const a = [[], []];
  for (let i = 0; i < 500; i++) {
    const lek = blanda(slump); let h = lek.splice(-5);
    for (let b = 0; b < 2; b++) { h = behall(h); while (h.length < 5) h.push(lek.pop()); a[b].push(poang(h)); }
  }
  a.forEach(x => x.sort((p, q) => p - q));
  return jamfor = a;
}
const andel = (lista, x) => { let a = 0, b = lista.length; while (a < b) { const m = (a + b) >> 1; if (lista[m] < x) a = m + 1; else b = m; } return a / lista.length; };
// Värdet av en hand: pokerpoäng gånger chansen att den är bäst, och lite för höga kort till sticken.
function handvarde(h, v, slump) {
  const x = poang(h), p = pokerpoang(h), [m1, m2] = motstand(slump), q = v.n - 1;
  const hoga = h.reduce((s, k) => s + Math.max(0, valor(k) - 8), 0) * 0.13;
  return v.fas === 'byt1' ? p * andel(m1, x) ** q + p * 0.8 * andel(m2, x) ** q + hoga * 0.5 : p * andel(m2, x) ** q + hoga;
}
export function provaByten(v, { ms = 90, slump = Math.random } = {}) {
  const sedda = new Set([...v.egna, ...v.egnaSlangda]), rest = Array.from({ length: 52 }, (_, k) => k).filter(k => !sedda.has(k)), t = Date.now();
  let alt = Array.from({ length: 32 }, (_, m) => ({ kort: v.egna.filter((_, i) => m >> i & 1), v: 0, n: 0 }));
  const kor = (a, varv) => {
    const kvar = v.egna.filter(k => !a.kort.includes(k));
    for (let i = 0; i < varv; i++) { const h = [...kvar]; while (h.length < 5) { const k = rest[Math.floor(slump() * rest.length)]; if (!h.includes(k)) h.push(k); } a.v += handvarde(h, v, slump); a.n++; if (!a.kort.length) break; }
  };
  alt.forEach(a => kor(a, 30));
  const s = a => a.v / a.n;
  alt = alt.sort((a, b) => s(b) - s(a));
  for (let i = 0; i < 12 && (i < 3 || Date.now() - t < ms); i++) alt.slice(0, 6).forEach(a => a.kort.length && kor(a, 50));
  return alt.map(a => ({ d: { typ: 'byt', kort: a.kort }, chans: s(a) })).sort((a, b) => b.chans - a.chans);
}

// --- Sticken ---
function varld(v, slump) {
  const sedda = new Set([...v.egna, ...v.egnaSlangda, ...v.spelade]), rest = blanda(slump).filter(k => !sedda.has(k)), hand = [[...v.egna]];
  for (let i = 1; i < v.n; i++) {
    const h = [];
    for (let j = rest.length - 1; j >= 0 && h.length < v.antal[i]; j--) if (!v.utan[i].includes(farg(rest[j]))) h.push(...rest.splice(j, 1));
    while (h.length < v.antal[i]) h.push(rest.pop());
    hand.push(h);
  }
  return hand;
}
// Bara sista sticket räknas, så man vill ha ett högt kort kvar och vinna det näst sista.
function enkelt(hand, bord, slump) {
  const l = lagliga(hand, bord);
  if (l.length === 1) return l[0];
  const s = [...l].sort((a, b) => valor(a) - valor(b));
  if (!bord.length) return hand.length === 2 ? s.at(-1) : s[Math.floor(slump() * s.length)];
  const hogst = Math.max(...bord.filter(x => farg(x.k) === farg(bord[0].k)).map(x => valor(x.k))), slar = farg(s[0]) === farg(bord[0].k) ? s.filter(k => valor(k) > hogst) : [];
  if (hand.length <= 3 && slar.length) return slar.at(-1);
  return slar.length && slump() < 0.4 ? slar[0] : s[0];
}
function spelaUt(hand, bord, tur, n, slump) {
  let t = tur, sist = 0;
  while (hand.some(h => h.length) || bord.length) {
    if (bord.length === n) { t = sist = stickvinnare(bord); bord = []; if (!hand[t].length) break; continue; }
    const k = enkelt(hand[t], bord, slump);
    hand[t].splice(hand[t].indexOf(k), 1); bord = [...bord, { i: t, k }]; t = (t + 1) % n;
  }
  return sist === 0 ? 1 : 0;
}
export function provaStick(v, { ms = 90, varv = 500, slump = Math.random } = {}) {
  const alt = lagliga(v.egna, v.bord).map(k => ({ d: { typ: 'lagg', k }, v: 0 })), t = Date.now();
  if (alt.length === 1) return [{ ...alt[0], chans: null }];
  let n = 0;
  for (; n < varv && (n < 40 || Date.now() - t < ms); n++) {
    const w = varld(v, slump);
    for (const a of alt) { const h = w.map(x => [...x]); h[0].splice(h[0].indexOf(a.d.k), 1); a.v += spelaUt(h, [...v.bord, { i: 0, k: a.d.k }], 1 % v.n, v.n, slump); }
  }
  return alt.map(a => ({ ...a, chans: a.v / n })).sort((a, b) => b.chans - a.chans || valor(a.d.k) - valor(b.d.k));
}
export function ai(v, niva, slump = Math.random) {
  if (v.fas !== 'spel') {
    if (niva >= 3) return provaByten(v, { slump })[0].d;
    if (niva === 0) { const par = behall(v.egna, 1); return { typ: 'byt', kort: v.egna.filter(k => !par.includes(k) ? slump() < 0.7 : slump() < 0.2) }; }
    const b = behall(v.egna, niva); return { typ: 'byt', kort: v.egna.filter(k => !b.includes(k)) };
  }
  const l = lagliga(v.egna, v.bord);
  if (niva === 0) return { typ: 'lagg', k: l[Math.floor(slump() * l.length)] };
  if (niva === 1) return { typ: 'lagg', k: slump() < 0.5 ? l[Math.floor(slump() * l.length)] : enkelt(v.egna, v.bord, slump) };
  return provaStick(v, { slump, varv: niva === 2 ? 25 : 500, ms: niva === 2 ? 20 : 120 })[0].d;
}

// --- Råd ---
const ORD = ['inget', 'ett', 'två', 'tre', 'fyra', 'fem'];
const namn = k => `${FARGER[farg(k)]} ${ENTAL[valor(k)]}`;
const lista = a => a.map(namn).join(', ').replace(/, ([^,]*)$/, ' och $1');
const bestamd = { kung: 'kungen', dam: 'damen', knekt: 'knekten', ess: 'esset' };
export function rad(v, opt) {
  if (v.fas !== 'spel') {
    const alt = provaByten(v, opt), d = alt[0].d, spar = v.egna.filter(k => !d.kort.includes(k)), extra = spar.filter(k => spar.filter(x => valor(x) === valor(k)).length === 1), typ = poang(v.egna) >> 20;
    const n = d.kort.length, rubrik = !n ? 'Behåll alla korten' : n === 5 ? 'Byt alla fem korten' : `Byt ${ORD[n]} kort`;
    let text;
    if (!n) text = `Du har ${har(v.egna)}. Det är svårt att göra bättre.`;
    else if (typ >= 1 && spar.length >= 2 && new Set(spar.map(valor)).size < spar.length) text = `Du har ${har(v.egna)}. Spara ${typ === 2 ? 'båda paren' : typ === 3 ? 'trissen' : 'paret'}${extra.length ? `, och ${extra.map(namn).join(' och ')} till sticken` : ' och hoppas på mer'}.`;
    else if (spar.length === 4 && new Set(spar.map(farg)).size === 1) text = `Du har fyra ${FARGER[farg(spar[0])]}. Får du en till har du färg.`;
    else if (spar.length === 4) text = 'Du har fyra kort i följd. Passar det nya kortet får du en stege.';
    else if (spar.length === 3 && new Set(spar.map(farg)).size === 1) text = `Du har tre ${FARGER[farg(spar[0])]}. Får du två till har du färg.`;
    else if (spar.length && spar.every(k => valor(k) >= 8)) text = `Du har inget par. Spara ${lista(spar)}, för höga kort är bra både i poker och när ni spelar stick.`;
    else if (spar.length) text = `Du har ${har(v.egna)}. Spara ${lista(spar)}, det ger bäst chans.`;
    else text = 'Du har inget som är värt att spara.';
    return { drag: d, rubrik, text, lage: `Du har ${har(v.egna)}. ${v.fas === 'byt1' ? 'Bäst hand efter bytet får poäng.' : 'Det här är sista bytet.'}`, alt, viktig: typ < 4 };
  }
  const alt = provaStick(v, opt), k = alt[0].d.k, l = lagliga(v.egna, v.bord), lett = v.bord.length ? farg(v.bord[0].k) : null, kvar = v.egna.length;
  const hogst = lett === null ? -1 : Math.max(...v.bord.filter(x => farg(x.k) === lett).map(x => valor(x.k))), tar = lett !== null && farg(k) === lett && valor(k) > hogst;
  const rubrik = tar && l.length > 1 ? `Ta sticket med ${bestamd[ENTAL[valor(k)]] || ENTAL[valor(k)] + 'n'}` : `Lägg ${namn(k)}`;
  let text;
  if (l.length === 1) text = kvar === 1 ? 'Det är ditt sista kort. Sista sticket ger fem poäng.' : `Du måste följa ${FARGER[lett]}, och det här är ditt enda kort.`;
  else if (lett === null) text = kvar === 2 ? 'Vinner du sticket börjar du det sista, och det är bra.' : 'Bara det sista sticket ger poäng. Spara det som är bäst till dess.';
  else if (farg(l[0]) !== lett) text = `Du har ingen ${FARGER[lett]}, så du får lägga vad du vill. Gör dig av med det du behöver minst.`;
  else if (tar) text = kvar === 2 ? 'Den som vinner börjar det sista sticket.' : 'Då bestämmer du vilken färg som kommer sedan.';
  else text = `Du måste följa ${FARGER[lett]}. Spara det högre kortet till slutet.`;
  return { drag: alt[0].d, rubrik, text, lage: lett === null ? 'Du börjar. Lägg vilket kort du vill.' : farg(l[0]) === lett ? `Du måste följa ${FARGER[lett]}.` : `Du har ingen ${FARGER[lett]} och får lägga vad du vill.`, alt, viktig: l.length > 1 && kvar <= 3 && alt[0].chans - alt.at(-1).chans > 0.08 };
}
export function forlust(r, d) {
  const nyckel = x => x.typ + (x.typ === 'byt' ? [...x.kort].sort().join() : x.k), x = r.alt.find(a => nyckel(a.d) === nyckel(d));
  return !x || x.chans === null ? 0 : (r.alt[0].chans - x.chans) * (d.typ === 'byt' ? 0.3 : 1);
}
