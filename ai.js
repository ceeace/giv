// Räknar ut vinstchansen och väljer drag. Samma beräkning styr AI:n och tipsen.
import { poang, pott, mojligt, valor, farg } from './motor.js';

export const NIVAER = ['Helt ny', 'Nybörjare', 'Van', 'Proffs'];

// Startkortens styrka (Chens formel) som andel: 0.05 betyder bland de fem procent bästa.
const PROCENT = (() => {
  const chen = (h, l, s) => {
    const bas = v => v === 12 ? 10 : v === 11 ? 8 : v === 10 ? 7 : v === 9 ? 6 : (v + 2) / 2;
    if (h === l) return Math.max(5, bas(h) * 2) + h / 100;
    const gap = h - l - 1;
    let p = bas(h) + (s ? 2 : 0) - [0, 1, 2, 4][Math.min(gap, 3)] - (gap >= 4 ? 1 : 0);
    if (gap <= 1 && h < 10) p++;
    return p + h / 100 + l / 1000;
  };
  const alla = [];
  for (let h = 0; h < 13; h++) for (let l = 0; l <= h; l++) {
    if (h === l) alla.push([h * 26 + l * 2, chen(h, l, false), 6]);
    else { alla.push([h * 26 + l * 2, chen(h, l, false), 12]); alla.push([h * 26 + l * 2 + 1, chen(h, l, true), 4]); }
  }
  alla.sort((a, b) => b[1] - a[1]);
  const ut = new Float32Array(13 * 26 + 2);
  let sum = 0;
  for (const [nyckel, , n] of alla) { ut[nyckel] = (sum + n / 2) / 1326; sum += n; }
  return ut;
})();
export function startStyrka(a, b) {
  const x = a >> 2, y = b >> 2;
  return PROCENT[Math.max(x, y) * 26 + Math.min(x, y) * 2 + (x !== y && (a & 3) === (b & 3) ? 1 : 0)];
}

// Andel av potten man kan räkna med att vinna, genom att spela klart given många gånger.
// mot: en post per motståndare, {andel: hur stor del av starthänderna hen spelar, urval: 1–3}.
export function vinstchans(kort, bord, mot, varv = 600, slump = Math.random) {
  const kand = new Uint8Array(52);
  for (const k of kort) kand[k] = 1;
  for (const k of bord) kand[k] = 1;
  const rest = [];
  for (let i = 0; i < 52; i++) if (!kand[i]) rest.push(i);
  const n = rest.length, saknas = 5 - bord.length;
  const upptagen = new Int32Array(52).fill(-1);
  const min = [...kort, ...bord, 0, 0, 0, 0, 0].slice(0, 7), din = new Array(7);
  const delvis = new Array(2 + bord.length);
  for (let i = 0; i < bord.length; i++) { min[2 + i] = bord[i]; din[2 + i] = bord[i]; delvis[2 + i] = bord[i]; }
  let summa = 0;
  for (let v = 0; v < varv; v++) {
    const dra = () => { let k; do k = rest[slump() * n | 0]; while (upptagen[k] === v); return k; };
    const hander = [];
    for (const m of mot) {
      let ba = -1, bb = -1, bp = -1;
      const prov = bord.length >= 3 ? m.urval : 1;
      for (let u = 0; u < prov; u++) {
        let a, b, t = 0;
        do { a = dra(); do b = dra(); while (b === a); } while (startStyrka(a, b) > m.andel && ++t < 14);
        if (prov === 1) { ba = a; bb = b; break; }
        delvis[0] = a; delvis[1] = b;
        const p = poang(delvis);
        if (p > bp) { bp = p; ba = a; bb = b; }
      }
      upptagen[ba] = v; upptagen[bb] = v;
      hander.push(ba, bb);
    }
    for (let i = 0; i < saknas; i++) { const k = dra(); upptagen[k] = v; min[2 + bord.length + i] = k; din[2 + bord.length + i] = k; }
    const jag = poang(min);
    let lika = 1, forlust = false;
    for (let i = 0; i < hander.length; i += 2) {
      din[0] = hander[i]; din[1] = hander[i + 1];
      const p = poang(din);
      if (p > jag) { forlust = true; break; }
      if (p === jag) lika++;
    }
    if (!forlust) summa += 1 / lika;
  }
  return summa / varv;
}

// Det spelaren själv kan se vid bordet. Motståndarnas kort följer aldrig med.
export function vy(b, i) {
  const s = b.spelare[i], m = mojligt(b);
  const mot = b.spelare.filter(p => p !== s && p.kort.length && !p.lagt);
  return {
    kort: s.kort, bord: b.bord, gata: b.gata, pott: pott(b), ...m, marker: s.marker, insats: s.insats, hogst: b.hogst, stor: b.stor,
    sist: b.gata > 0 ? i === b.knapp : i === b.bb,
    mot: mot.map(p => ({ niva: p.niva, hojtFore: p.hojtFore, satsadeNu: p.satsadeNu, hojt: p.hojt, betalat: p.totalt > b.stor || (p.totalt >= b.stor && p.id !== b.bb), allt: p.marker === 0 }))
  };
}

function lasMotstand(v) {
  return v.mot.map(p => {
    const vid = [1.7, 1.35, 1, 1][p.niva ?? 2];
    const andel = p.hojtFore >= 2 ? 0.12 : p.hojtFore === 1 ? 0.36 : p.betalat ? 0.75 : 1;
    const urval = Math.min(3, 1 + (v.gata > 0 ? (p.satsadeNu ? 1 : 0) + (p.hojt - p.hojtFore - p.satsadeNu > 0 ? 1 : 0) + (p.satsadeNu > 1 ? 1 : 0) : 0));
    return { andel: Math.min(1, andel * vid), urval };
  });
}

const jamna = (x, steg = 10) => Math.round(x / steg) * steg;
export function lagomHojning(v) {
  let till;
  if (v.gata === 0) till = v.hogst <= v.stor ? v.stor * 3 : v.hogst * 3;
  else if (v.hogst === 0) till = v.pott * 0.6;
  else till = v.hogst * 2 + (v.pott - v.hogst) * 0.4;
  till = Math.max(v.min, Math.min(v.max, jamna(till)));
  return till > v.max * 0.75 ? v.max : till;
}

// Ett bra, enkelt drag för den här situationen, utan bluffar.
export function rad(v, { varv = 1500, slump = Math.random, chans = null, laser = true } = {}) {
  const n = v.mot.length;
  const eq = chans ?? vinstchans(v.kort, v.bord, laser ? lasMotstand(v) : lasMotstand(v).map(m => ({ andel: Math.min(1, m.andel * 1.6), urval: 1 })), varv, slump);
  const pris = v.attSyna > 0 ? v.attSyna / (v.pott + v.attSyna) : 0;
  const rattvis = 1 / (n + 1);
  const stark = rattvis + (1 - rattvis) * (v.gata === 0 ? 0.13 : 0.24);
  const ut = { eq, pris, till: v.kanHoja ? lagomHojning(v) : 0 };
  const trott = v.mot.some(p => p.satsadeNu > 1);
  const allIn = ut.till >= v.max;
  const kravHoj = (v.attSyna > 0 ? stark + 0.08 : stark) + (allIn ? 0.12 : 0) + (trott ? 0.1 : 0);
  if (v.kanHoja && eq > kravHoj) ut.typ = 'höj';
  else if (v.attSyna === 0) ut.typ = 'syna';
  else ut.typ = eq >= pris + (v.gata > 0 ? 0.02 : v.hogst <= v.stor ? -0.1 : 0.03) ? 'syna' : 'lägg';
  return ut;
}

const normal = slump => Math.sqrt(-2 * Math.log(1 - slump())) * Math.cos(2 * Math.PI * slump());

// AI-motståndarens drag på en viss nivå.
export function valj(v, niva, slump = Math.random) {
  if (niva >= 2) {
    const r = rad(v, { varv: niva === 3 ? 900 : 350, slump, laser: niva === 3 });
    const eq = r.eq + normal(slump) * (niva === 3 ? 0.01 : 0.07);
    const d = rad(v, { chans: eq });
    if (niva === 3 && v.kanHoja) {
      // Ibland en halvbluff eller ett försök att ta en pott som ingen vill ha.
      const ensam = v.mot.length === 1;
      if (d.typ === 'syna' && v.attSyna === 0 && v.gata > 0 && ensam && slump() < (v.sist ? 0.2 : 0.07)) return { typ: 'höj', till: Math.max(v.min, Math.min(v.max, jamna(v.pott * 0.5))) };
      if (d.typ === 'höj' && v.attSyna === 0 && slump() < 0.12) return { typ: 'syna' };
      if (d.typ === 'höj' && d.till < v.max) d.till = Math.max(v.min, Math.min(v.max, jamna(d.till * (0.85 + slump() * 0.4))));
    }
    return d.typ === 'höj' ? { typ: 'höj', till: d.till } : { typ: d.typ };
  }
  // De lägre nivåerna ser mest på sina egna kort och synar för ofta.
  const eq = vinstchans(v.kort, v.bord, v.mot.map(() => ({ andel: 1, urval: 1 })), 160, slump) + normal(slump) * (niva === 0 ? 0.15 : 0.09);
  const pris = v.attSyna > 0 ? v.attSyna / (v.pott + v.attSyna) : 0;
  const rattvis = 1 / (v.mot.length + 1);
  const hojGrans = rattvis + (1 - rattvis) * (niva === 0 ? 0.55 : 0.38);
  if (v.kanHoja && (eq > hojGrans || (niva === 0 && slump() < 0.04))) {
    const till = niva === 0 ? Math.max(v.min, jamna(v.hogst ? v.hogst * 2 : v.pott * 0.35)) : lagomHojning(v);
    if (till < v.max * 0.6 || eq > hojGrans + 0.1) return { typ: 'höj', till: Math.min(v.max, till) };
  }
  if (v.attSyna === 0) return { typ: 'syna' };
  return { typ: eq > pris - (niva === 0 ? 0.1 : 0.03) ? 'syna' : 'lägg' };
}

// Kort som skulle ge stege, färg eller bättre, när man inte redan har det.
export function dragkort(kort, bord) {
  if (bord.length < 3 || bord.length > 4) return null;
  const alla = [...kort, ...bord];
  if (poang(alla) >> 20 >= 4) return null;
  let fargUt = 0, stegUt = 0;
  for (let k = 0; k < 52; k++) {
    if (alla.includes(k)) continue;
    const t = poang([...alla, k]) >> 20;
    // Räkna bara kort som hjälper mig mer än bordet hjälper alla.
    const allas = bord.length + 1 >= 5 ? poang([...bord, k]) >> 20 : 0;
    if (t === allas) continue;
    if (t === 5 || t === 8) fargUt++;
    else if (t === 4) stegUt++;
  }
  if (!fargUt && !stegUt) return null;
  return { farg: fargUt, stege: stegUt, kort: fargUt + stegUt, chans: (fargUt + stegUt) / (52 - alla.length) };
}
