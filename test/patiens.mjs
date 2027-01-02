// Kör med: node test/patiens.mjs
import * as K from '../klondike.js'; import * as M from '../mahjong.js'; import { LOSBARA } from '../givar.js';
const kolla = (v, t) => { if (!v) throw Error(t); };
const alla = s => [...s.lek, ...s.hog, ...s.kol.flatMap(v => [...v.ned, ...v.upp]), ...s.hem.flatMap((n, f) => Array.from({ length: n }, (_, r) => ((r + 12) % 13) * 4 + f))];
const hel = s => { const a = alla(s); return a.length === 52 && new Set(a).size === 52; };
// Slumpade drag: inga kort försvinner, och kolumnerna följer alltid reglerna.
let drag = 0;
for (let g = 0; g < 3000; g++) {
  const s = K.ny(g * 77 + 1, g % 2 ? 3 : 1), r = K.slumpare(g);
  for (let n = 0; n < 150; n++) {
    const d = [{ typ: 'dra' }];
    for (let j = 0; j < 7; j++) { d.push({ typ: 'flytta', fran: 'hog', till: 'kol', j }); for (let f = 0; f < 4; f++) d.push({ typ: 'flytta', fran: 'hem', i: f, till: 'kol', j }); for (let i = 0; i < 7; i++) for (let a = 1; a <= s.kol[i].upp.length; a++) d.push({ typ: 'flytta', fran: 'kol', i, antal: a, till: 'kol', j }); d.push({ typ: 'flytta', fran: 'kol', i: j, antal: 1, till: 'hem' }); }
    d.push({ typ: 'flytta', fran: 'hog', till: 'hem' });
    const ok = d.filter(x => K.tillatet(s, x)); if (!ok.length) break;
    K.gor(s, ok[Math.floor(r() * ok.length)]); drag++;
    kolla(hel(s), 'kort saknas');
    for (const v of s.kol) { kolla(v.upp.length || !v.ned.length, 'dolt kort överst'); for (let i = 1; i < v.upp.length; i++) kolla(K.passarPa(v.upp[i], v.upp[i - 1]), 'fel ordning'); }
    for (const f of K.forslag(s)) kolla(K.tillatet(s, f.d), 'förslag som inte är tillåtet');
  }
}
console.log('klondike: slumpade drag ok', drag);
for (const d of [1, 3]) {
  for (const f of LOSBARA[d].latt) { const s = K.ny(f, d), v = K.spelaUt(s); kolla(v, 'lätt giv går inte ut'); for (const x of v) { kolla(K.tillatet(s, x.d), 'otillåtet'); K.gor(s, x.d); } kolla(K.klar(s) && hel(s), 'inte klar'); }
  let n = 0; for (const f of LOSBARA[d].gar) if (K.losning(K.ny(f, d), { ms: 1500 })) n++;
  console.log('klondike: drar', d, 'lätta', LOSBARA[d].latt.length, 'ok, svårare lösta på nytt', n, 'av', LOSBARA[d].gar.length);
}
for (let nr = 0; nr < 6; nr++) for (let g = 0; g < 300; g++) {
  const x = M.nytt(nr), b = M.BRADEN[nr], br = [...x.brickor], antal = {};
  br.forEach(t => { antal[t] = (antal[t] || 0) + 1; });
  kolla(br.length === 84 && Object.values(antal).every(n => n === 4), 'fel brickor');
  const stopp = Math.floor(Math.random() * 42);
  x.vag.forEach(([i, j], n) => { if (n >= stopp) return; kolla(M.arFri(b, br, i) && M.arFri(b, br, j) && br[i] === br[j], 'vägen stämmer inte'); br[i] = br[j] = null; });
  const y = M.blandaOm(nr, br); if (stopp < 42) { kolla(y, 'gick inte att blanda'); kolla([...y.brickor].filter(Boolean).sort().join() === br.filter(Boolean).sort().join(), 'brickor byttes ut'); }
}
console.log('mahjong: 1 800 bräden ok');
