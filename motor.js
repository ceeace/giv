// Pokerreglerna: kort, handvärdering och en giv no-limit Texas hold'em.
// Ett kort är ett heltal 0–51: valören är k >> 2 (0 = tvåa, 12 = ess), färgen k & 3.

export const FARGER = ['spader', 'hjärter', 'ruter', 'klöver'];
export const TECKEN = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const ENTAL = ['tvåa', 'trea', 'fyra', 'femma', 'sexa', 'sjua', 'åtta', 'nia', 'tia', 'knekt', 'dam', 'kung', 'ess'];
export const FLERTAL = ['tvåor', 'treor', 'fyror', 'femmor', 'sexor', 'sjuor', 'åttor', 'nior', 'tior', 'knektar', 'damer', 'kungar', 'ess'];
export const valor = k => k >> 2;
export const farg = k => k & 3;

const antal = new Uint8Array(13), fargAntal = new Uint8Array(4), fargMask = new Uint16Array(4);

function stegeTopp(m) {
  for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h;
  return (m & 0x100F) === 0x100F ? 3 : -1;
}

// Högre tal = bättre hand. Tar 5 till 7 kort. Bit 20 och uppåt är handtypen (0–8).
export function poang(kort) {
  antal.fill(0); fargAntal.fill(0); fargMask.fill(0);
  let mask = 0;
  for (let i = 0; i < kort.length; i++) {
    const v = kort[i] >> 2, f = kort[i] & 3;
    antal[v]++; fargAntal[f]++; fargMask[f] |= 1 << v; mask |= 1 << v;
  }
  let fm = 0;
  for (let f = 0; f < 4; f++) if (fargAntal[f] >= 5) fm = fargMask[f];
  if (fm) { const s = stegeTopp(fm); if (s >= 0) return (8 << 20) | (s << 16); }
  let fyra = -1, tre = -1, tre2 = -1, par = -1, par2 = -1;
  for (let v = 12; v >= 0; v--) {
    const n = antal[v];
    if (n === 4) { if (fyra < 0) fyra = v; }
    else if (n === 3) { if (tre < 0) tre = v; else if (tre2 < 0) tre2 = v; }
    else if (n === 2) { if (par < 0) par = v; else if (par2 < 0) par2 = v; }
  }
  const sido = (bas, skift, hur, a, b) => {
    for (let v = 12; v >= 0 && hur > 0; v--) if (antal[v] && v !== a && v !== b) { bas |= v << skift; skift -= 4; hur--; }
    return bas;
  };
  if (fyra >= 0) return sido((7 << 20) | (fyra << 16), 12, 1, fyra, -1);
  if (tre >= 0 && (tre2 >= 0 || par >= 0)) return (6 << 20) | (tre << 16) | (Math.max(tre2, par) << 12);
  if (fm) { let r = 5 << 20, s = 16; for (let v = 12; v >= 0 && s >= 0; v--) if (fm >> v & 1) { r |= v << s; s -= 4; } return r; }
  const st = stegeTopp(mask);
  if (st >= 0) return (4 << 20) | (st << 16);
  if (tre >= 0) return sido((3 << 20) | (tre << 16), 12, 2, tre, -1);
  if (par2 >= 0) return sido((2 << 20) | (par << 16) | (par2 << 12), 8, 1, par, par2);
  if (par >= 0) return sido((1 << 20) | (par << 16), 12, 3, par, -1);
  return sido(0, 16, 5, -1, -1);
}

const TYP = ['högt kort', 'par', 'två par', 'triss', 'stege', 'färg', 'kåk', 'fyrtal', 'färgstege'];

// Bästa femkortshanden med svenskt namn.
export function beskriv(kort) {
  let bast = -1, fem = null;
  const n = kort.length;
  if (n <= 5) { fem = [...kort]; bast = poang(kort); }
  else {
    const prova = val => { const p = poang(val); if (p > bast) { bast = p; fem = val; } };
    if (n === 6) for (let i = 0; i < 6; i++) prova(kort.filter((_, x) => x !== i));
    else for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) prova(kort.filter((_, x) => x !== i && x !== j));
  }
  const typ = bast >> 20, a = (bast >> 16) & 15, b = (bast >> 12) & 15;
  const royal = typ === 8 && a === 12;
  const namn = [
    'Högt kort, ' + ENTAL[a], 'Ett par ' + FLERTAL[a], `Två par, ${FLERTAL[a]} och ${FLERTAL[b]}`, 'Triss i ' + FLERTAL[a],
    'Stege till ' + ENTAL[a], 'Färg, ' + ENTAL[a] + ' högst', `Kåk, ${FLERTAL[a]} och ${FLERTAL[b]}`, 'Fyrtal i ' + FLERTAL[a],
    royal ? 'Royal flush' : 'Färgstege till ' + ENTAL[a]
  ][typ];
  // De kort som utgör själva kombinationen (sidokort räknas inte).
  const karna = fem.filter(k => {
    const v = k >> 2;
    if (typ === 0) return v === a;
    if (typ === 1 || typ === 3 || typ === 7) return v === a;
    if (typ === 2) return v === a || v === b;
    return true;
  });
  return { poang: bast, typ, a, b, namn, ord: royal ? 'royal flush' : TYP[typ], fem, karna, plats: typ + 1 + (royal ? 1 : 0) };
}

export function blanda(slump = Math.random) {
  const lek = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [lek[i], lek[j]] = [lek[j], lek[i]]; }
  return lek;
}

export const GATOR = ['före floppen', 'floppen', 'fjärde kortet', 'sista kortet'];

// --- Bordet -------------------------------------------------------------

export function nyttBord(spelare, { liten = 10, stor = 20 } = {}) {
  return { spelare: spelare.map((s, i) => ({ id: i, marker: 1000, kort: [], ...s })), liten, stor, knapp: -1, nr: 0, fas: 'klar' };
}

const iGiv = s => s.kort.length > 0 && !s.lagt;
const kanAgera = s => iGiv(s) && s.marker > 0;
function nasta(b, fran, villkor) {
  const n = b.spelare.length;
  for (let i = 1; i <= n; i++) { const j = (fran + i) % n; if (villkor(b.spelare[j])) return j; }
  return -1;
}
function satsa(s, belopp) {
  const x = Math.min(belopp, s.marker);
  s.marker -= x; s.insats += x; s.totalt += x;
  return x;
}

export function nyGiv(b, slump = Math.random, lek = null) {
  for (const s of b.spelare) Object.assign(s, { kort: [], insats: 0, totalt: 0, lagt: false, agerat: false, hojt: 0, hojtFore: 0, satsadeNu: 0, vinst: 0, visar: false });
  const med = b.spelare.filter(s => s.marker > 0);
  if (med.length < 2) throw new Error('för få spelare');
  b.nr++;
  b.lek = lek ? [...lek] : blanda(slump);
  b.bord = []; b.gata = 0; b.resultat = null;
  b.knapp = nasta(b, b.knapp, s => s.marker > 0);
  const aktiv = s => s.marker > 0 || s.insats > 0;
  for (let v = 0; v < 2; v++) for (let i = 1; i <= b.spelare.length; i++) {
    const s = b.spelare[(b.knapp + i) % b.spelare.length];
    if (s.marker > 0) s.kort.push(b.lek.pop());
  }
  b.sb = med.length === 2 ? b.knapp : nasta(b, b.knapp, aktiv);
  b.bb = nasta(b, b.sb, aktiv);
  satsa(b.spelare[b.sb], b.liten);
  satsa(b.spelare[b.bb], b.stor);
  b.hogst = b.stor; b.minHojning = b.stor;
  b.tur = b.bb;
  b.fas = 'agera';
  vidare(b);
  return b;
}

export const pott = b => b.spelare.reduce((s, p) => s + p.totalt, 0);

export function mojligt(b) {
  const s = b.spelare[b.tur];
  const attSyna = Math.min(b.hogst - s.insats, s.marker);
  const max = s.insats + s.marker;
  const motstand = b.spelare.some(p => p !== s && kanAgera(p));
  const kanHoja = !s.agerat && max > b.hogst && motstand;
  return { attSyna, kanHoja, min: Math.min(b.hogst + b.minHojning, max), max };
}

// drag: {typ:'lägg'} | {typ:'syna'} (passa om det är gratis) | {typ:'höj', till}
export function agera(b, drag) {
  if (b.fas !== 'agera') throw new Error('inte läge att agera');
  const s = b.spelare[b.tur], m = mojligt(b);
  let handelse;
  if (drag.typ === 'lägg') { s.lagt = true; handelse = { typ: 'lägg' }; }
  else if (drag.typ === 'syna' || !m.kanHoja) {
    const x = satsa(s, m.attSyna);
    handelse = { typ: x ? 'syna' : 'passa', belopp: x };
  } else {
    const till = Math.max(m.min, Math.min(m.max, Math.round(drag.till)));
    const ny = b.hogst === 0, okning = till - b.hogst;
    satsa(s, till - s.insats);
    if (okning >= b.minHojning) {
      // En hel höjning öppnar satsningen igen för alla andra.
      b.minHojning = okning;
      for (const p of b.spelare) p.agerat = false;
    }
    b.hogst = till;
    s.hojt++; s.satsadeNu++;
    if (b.gata === 0) s.hojtFore++;
    handelse = { typ: ny ? 'satsa' : 'höj', till };
  }
  handelse.allt = handelse.typ !== 'lägg' && handelse.typ !== 'passa' && s.marker === 0;
  s.agerat = true;
  handelse.spelare = b.tur;
  vidare(b);
  return handelse;
}

function vidare(b) {
  const kvar = b.spelare.filter(iGiv);
  if (kvar.length === 1) return avgor(b);
  const behover = s => kanAgera(s) && (s.insats < b.hogst || (!s.agerat && kvar.filter(kanAgera).length > 1));
  const j = nasta(b, b.tur, behover);
  if (j >= 0) { b.tur = j; return; }
  b.fas = b.gata === 3 ? 'visa' : 'dela';
}

// Delar nästa gata, eller avgör given efter sista kortet.
export function fortsatt(b) {
  if (b.fas === 'visa') return avgor(b);
  if (b.fas !== 'dela') return;
  for (const s of b.spelare) { s.insats = 0; s.agerat = false; s.satsadeNu = 0; }
  b.hogst = 0; b.minHojning = b.stor;
  b.gata++;
  b.lek.pop();
  for (let i = b.gata === 1 ? 3 : 1; i > 0; i--) b.bord.push(b.lek.pop());
  b.fas = 'agera';
  b.tur = b.knapp;
  if (b.spelare.filter(kanAgera).length < 2) { b.fas = b.gata === 3 ? 'visa' : 'dela'; return; }
  vidare(b);
}

function avgor(b) {
  const kvar = b.spelare.filter(iGiv);
  const visning = kvar.length > 1;
  const total = pott(b);
  if (visning) for (const s of kvar) { s.hand = beskriv([...s.kort, ...b.bord]); s.visar = true; }
  const nivaer = [...new Set(b.spelare.map(s => s.totalt).filter(x => x > 0))].sort((x, y) => x - y);
  let forra = 0;
  const vinnare = new Set();
  const potter = [];
  let ater = 0;
  for (const niva of nivaer) {
    const bidrar = b.spelare.filter(s => s.totalt >= niva);
    const summa = (niva - forra) * bidrar.length;
    forra = niva;
    const ratt = bidrar.filter(iGiv);
    if (bidrar.length === 1) { bidrar[0].marker += summa; ater += summa; continue; } // satsning som ingen synade
    const tavlar = ratt.length ? ratt : kvar;
    const topp = visning ? Math.max(...tavlar.map(s => s.hand.poang)) : 0;
    const vann = visning ? tavlar.filter(s => s.hand.poang === topp) : tavlar;
    const andel = Math.floor(summa / vann.length);
    let rest = summa - andel * vann.length;
    for (let i = 1; i <= b.spelare.length; i++) {
      const s = b.spelare[(b.knapp + i) % b.spelare.length];
      if (!vann.includes(s)) continue;
      const x = andel + (rest > 0 ? (rest--, 1) : 0);
      s.marker += x; s.vinst += x; vinnare.add(s.id);
    }
    potter.push({ summa, vann: vann.map(s => s.id) });
  }
  b.resultat = { visning, vinnare: [...vinnare], potter, pott: total - ater, ater };
  b.fas = 'klar';
}
