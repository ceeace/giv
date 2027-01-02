// Crazy Eights: reglerna, AI:n och råden.
// Kort är tal som i motor.js. AI:n och råden ser bara det spelaren själv ser (se syn).
import { valor, farg, blanda, FARGER, ENTAL } from './motor.js';

export const ATTA = 6;
export const arAtta = k => valor(k) === ATTA;
const passar = (k, topp, f) => arAtta(k) || farg(k) === f || valor(k) === valor(topp);

export function nytt(n) { return nyGiv({ n, vinster: Array(n).fill(0), giv: -1 }); }
export function nyGiv(s, slump = Math.random) {
  const lek = blanda(slump), antal = s.n === 2 ? 7 : 5;
  const hand = Array.from({ length: s.n }, () => lek.splice(-antal));
  // Det första kortet ska inte vara en åtta.
  const i = lek.findLastIndex(k => !arAtta(k)), [topp] = lek.splice(i, 1);
  const giv = s.giv + 1;
  return Object.assign(s, { giv, lek, hand, hog: [topp], farg: farg(topp), tur: giv % s.n, dragna: 0, passar: 0, saknar: hand.map(() => -1), klar: false, vinnare: -1 });
}
export const tur = s => s.klar ? null : s.tur;
const kanDra = s => s.dragna < 3 && s.lek.length + s.hog.length > 1;
export function tillatet(s, i, d) {
  if (s.klar || s.tur !== i || !d) return false;
  if (d.typ === 'lagg') return s.hand[i].includes(d.k) && passar(d.k, s.hog.at(-1), s.farg) && (!arAtta(d.k) || [0, 1, 2, 3].includes(d.farg));
  if (d.typ === 'dra') return kanDra(s);
  return d.typ === 'pass' && !kanDra(s);
}
export function gor(s, i, d, slump = Math.random) {
  if (d.typ === 'lagg') {
    s.hand[i].splice(s.hand[i].indexOf(d.k), 1);
    s.hog.push(d.k); s.farg = arAtta(d.k) ? d.farg : farg(d.k); s.passar = 0;
    const h = { typ: 'lagg', i, k: d.k, farg: s.farg };
    if (!s.hand[i].length) { s.klar = true; s.vinnare = i; s.vinster[i]++; h.slut = true; } else vidare(s);
    return h;
  }
  if (d.typ === 'dra') {
    if (!s.lek.length) { const t = s.hog.pop(); s.lek = s.hog; s.hog = [t]; for (let a = s.lek.length - 1; a > 0; a--) { const b = Math.floor(slump() * (a + 1)); [s.lek[a], s.lek[b]] = [s.lek[b], s.lek[a]]; } }
    const k = s.lek.pop();
    s.hand[i].push(k); s.dragna++; s.saknar[i] = -1;
    return { typ: 'dra', i, hemligt: { k } };
  }
  s.saknar[i] = s.farg; s.passar++;
  const h = { typ: 'pass', i };
  // Ingen kan lägga och leken är slut: lägst summa vinner.
  if (s.passar >= s.n && s.lek.length + s.hog.length <= 1) {
    const v = s.hand.map(a => a.reduce((x, k) => x + varde(k), 0));
    s.klar = true; s.vinnare = v.indexOf(Math.min(...v)); s.vinster[s.vinnare]++; h.slut = true;
  } else vidare(s);
  return h;
}
const vidare = s => { s.tur = (s.tur + 1) % s.n; s.dragna = 0; };
const varde = k => arAtta(k) ? 50 : valor(k) === 12 ? 1 : valor(k) >= 8 ? 10 : valor(k) + 2;

// Det spelare p ser. Spelarna vrids så att man själv alltid är nummer 0.
export function syn(s, p) {
  const v = a => a.map((_, i) => a[(i + p) % s.n]);
  return { n: s.n, tur: s.klar ? -1 : (s.tur - p + s.n) % s.n, egna: [...s.hand[p]], antal: v(s.hand.map(h => h.length)), hog: [...s.hog], farg: s.farg, lek: s.lek.length, dragna: s.dragna, saknar: v(s.saknar), vinster: v(s.vinster), giv: s.giv, klar: s.klar, vinnare: s.klar ? (s.vinnare - p + s.n) % s.n : -1, hander: s.klar ? v(s.hand) : null };
}

// --- AI och råd ---
export const spelbara = v => v.egna.filter(k => passar(k, v.hog.at(-1), v.farg));
export const farDra = v => v.dragna < 3 && v.lek + v.hog.length > 1;
const bastFarg = (hand, utom, undvik = -1) => { const n = [0, 0, 0, 0]; for (const k of hand) if (k !== utom && !arAtta(k)) n[farg(k)]++; if (undvik >= 0) n[undvik] += 0; return n.indexOf(Math.max(...n)); };
// Snabb tumregel: lägg i den färg man har flest av och spara åttorna.
function tumregel(hand, topp, f, slump) {
  let bast = null, b = -1;
  for (const k of hand) {
    if (!passar(k, topp, f)) continue;
    const samma = hand.filter(x => x !== k && !arAtta(x) && farg(x) === farg(k)).length;
    const v = arAtta(k) ? (hand.length <= 2 ? 3 : 0) : 1 + samma + (valor(k) >= 8 ? 0.3 : 0) + slump() * 0.2;
    if (v > b) { b = v; bast = k; }
  }
  return bast === null ? null : { typ: 'lagg', k: bast, farg: arAtta(bast) ? bastFarg(hand, bast) : undefined };
}
function alternativ(v) {
  const ut = [];
  for (const k of spelbara(v)) {
    if (!arAtta(k)) ut.push({ typ: 'lagg', k });
    else for (let f = 0; f < 4; f++) if (v.egna.some(x => x !== k && farg(x) === f) || v.egna.length === 1) ut.push({ typ: 'lagg', k, farg: f });
  }
  // En åtta som enda slags kort kvar: vilken färg som helst.
  if (!ut.length && spelbara(v).length) ut.push({ typ: 'lagg', k: spelbara(v)[0], farg: 0 });
  if (farDra(v) && (!ut.length || ut.every(d => arAtta(d.k)))) ut.push({ typ: 'dra' });
  if (!ut.length) ut.push({ typ: 'pass' });
  return ut;
}
// Gissar hur de andras kort kan ligga, utifrån det man har sett.
function varld(v, slump) {
  const sedda = new Set([...v.egna, ...v.hog]), rest = blanda(slump).filter(k => !sedda.has(k));
  const hand = [[...v.egna]];
  for (let i = 1; i < v.n; i++) {
    const h = [];
    for (let j = rest.length - 1; j >= 0 && h.length < v.antal[i]; j--) if (v.saknar[i] < 0 || (farg(rest[j]) !== v.saknar[i] && !arAtta(rest[j]))) h.push(...rest.splice(j, 1));
    while (h.length < v.antal[i] && rest.length) h.push(rest.pop());
    hand.push(h);
  }
  return { n: v.n, hand, lek: rest, hog: [...v.hog], farg: v.farg, tur: 0, dragna: v.dragna, passar: 0, saknar: [...v.saknar], vinster: Array(v.n).fill(0), klar: false, vinnare: -1 };
}
function spelaUt(s, slump) {
  for (let n = 0; n < 160 && !s.klar; n++) {
    const d = tumregel(s.hand[s.tur], s.hog.at(-1), s.farg, slump) || (kanDra(s) ? { typ: 'dra' } : { typ: 'pass' });
    gor(s, s.tur, d, slump);
  }
  if (s.klar) return s.vinnare === 0 ? 1 : 0;
  return s.hand[0].length <= Math.min(...s.hand.map(h => h.length)) ? 1 / s.n : 0;
}
// Provspelar varje drag många gånger. Svarar med vinstchansen för varje.
export function prova(v, { ms = 90, varv = 400, slump = Math.random } = {}) {
  const alt = alternativ(v).map(d => ({ d, v: 0 })), t = Date.now();
  if (alt.length === 1) return [{ ...alt[0], chans: null }];
  let n = 0;
  for (; n < varv && (n < 30 || Date.now() - t < ms); n++) {
    const w = varld(v, slump);
    for (const a of alt) { const s = { ...w, hand: w.hand.map(h => [...h]), lek: [...w.lek], hog: [...w.hog], saknar: [...w.saknar], vinster: [...w.vinster] }; gor(s, 0, a.d, slump); a.v += spelaUt(s, slump); }
  }
  return alt.map(a => ({ ...a, chans: a.v / n })).sort((a, b) => b.chans - a.chans);
}
export function ai(v, niva, slump = Math.random) {
  const s = spelbara(v);
  if (!s.length) return farDra(v) ? { typ: 'dra' } : { typ: 'pass' };
  if (niva >= 3) return prova(v, { ms: 120, slump })[0].d;
  if (niva === 2) return tumregel(v.egna, v.hog.at(-1), v.farg, slump);
  if (niva === 0 && slump() < 0.25 && farDra(v)) return { typ: 'dra' };
  const vanliga = s.filter(k => !arAtta(k)), ur = niva === 1 && vanliga.length ? vanliga : s, k = ur[Math.floor(slump() * ur.length)];
  return { typ: 'lagg', k, farg: niva === 1 ? bastFarg(v.egna, k) : Math.floor(slump() * 4) };
}

export const namn = k => `${FARGER[farg(k)]} ${ENTAL[valor(k)]}`;
const FLERFARG = ['spader', 'hjärter', 'ruter', 'klöver'];
export function rad(v, opt) {
  const alt = prova(v, opt), d = alt[0].d, topp = v.hog.at(-1), s = spelbara(v);
  const lage = arAtta(topp) ? `Färgen är ${FARGER[v.farg]}. ${stor(FARGER[v.farg])} eller en åtta passar.` : `${stor(FARGER[v.farg])}, ${valor(topp) === 12 ? 'ett' : 'en'} ${ENTAL[valor(topp)]} eller en åtta passar.`;
  let rubrik, text;
  if (d.typ === 'dra') { rubrik = 'Dra ett kort'; text = s.length ? 'Du kan lägga åttan, men den är värd mer senare.' : `Inget kort passar. ${v.dragna ? '' : 'Du får dra högst tre.'}`; }
  else if (d.typ === 'pass') { rubrik = 'Säg pass'; text = 'Inget kort passar och du får inte dra fler. Turen går vidare.'; }
  else {
    const kvar = v.egna.filter(x => x !== d.k && !arAtta(x) && farg(x) === (arAtta(d.k) ? d.farg : farg(d.k))).length;
    rubrik = `Lägg ${namn(d.k)}`;
    if (v.egna.length === 1) text = 'Det är ditt sista kort. Du vinner!';
    else if (arAtta(d.k)) text = `Åttan passar alltid. Välj ${FLERFARG[d.farg]} efteråt${kvar ? `, för där har du ${kvar === 1 ? 'ett kort' : kvar + ' kort'} kvar` : ''}.`;
    else text = `${lage} ${kvar ? `Du har ${kvar === 1 ? 'ett' : kvar} ${FLERFARG[farg(d.k)]} kvar att lägga sedan.` : 'Då blir du av med ett kort som är svårt att para ihop.'}${v.egna.some(arAtta) ? ' Spara åttan.' : ''}`;
  }
  return { drag: d, rubrik, text: text.trim(), lage, alt, viktig: alt.length > 1 && alt[0].chans !== null && alt[0].chans - alt.at(-1).chans > 0.12 };
}
const stor = t => t[0].toUpperCase() + t.slice(1);
// Hur mycket sämre ett valt drag var än det bästa, 0 till 1.
export function forlust(r, d) {
  const lika = a => a.d.typ === d.typ && a.d.k === d.k && (d.farg === undefined || a.d.farg === undefined || a.d.farg === d.farg);
  const x = r.alt.find(lika);
  return !x || x.chans === null ? 0 : r.alt[0].chans - x.chans;
}
