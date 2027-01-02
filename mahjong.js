// Mahjong som patiens: brädenas former, vilka brickor som är fria, och bräden som går att lösa.
// Platserna räknas i halva brickor, så att ett lager kan ligga förskjutet.

const ruta = (x, y, kol, rad) => Array.from({ length: kol * rad }, (_, i) => [x + (i % kol) * 2, y + Math.floor(i / kol) * 2]);
const rader = lista => lista.flatMap(([x, y, n]) => ruta(x, y, n, 1));
// Alla former har 84 brickor och är högst sju brickor breda och åtta höga.
const FORM = [
  ['Pyramiden', [ruta(0, 0, 7, 7), ruta(2, 2, 5, 5), ruta(4, 4, 3, 3), ruta(6, 6, 1, 1)]],
  ['Tornen', [ruta(0, 0, 7, 8), [...ruta(1, 3, 2, 5), ...ruta(9, 3, 2, 5)], [...ruta(2, 4, 1, 4), ...ruta(10, 4, 1, 4)]]],
  ['Trappan', [ruta(0, 0, 7, 6), ruta(1, 2, 6, 4), ruta(2, 3, 5, 3), ruta(4, 5, 3, 1)]],
  ['Korset', [[...ruta(4, 0, 3, 8), ...ruta(0, 4, 2, 4), ...ruta(10, 4, 2, 4)], [...ruta(4, 2, 3, 6), ...ruta(1, 4, 1, 4), ...ruta(11, 4, 1, 4)], ruta(4, 4, 3, 4), ruta(4, 6, 3, 2)]],
  ['Ringen', [ruta(0, 0, 7, 8).filter(([x, y]) => !(x >= 4 && x <= 8 && y >= 6 && y <= 8)), [...ruta(2, 1, 5, 2), ...ruta(2, 11, 5, 2)], [...ruta(3, 2, 4, 1), ...ruta(3, 12, 4, 1)], [...ruta(4, 2, 3, 1), ...ruta(4, 12, 3, 1)]]],
  ['Timglaset', [rader([[0, 0, 7], [0, 2, 7], [2, 4, 5], [4, 6, 3], [4, 8, 3], [2, 10, 5], [0, 12, 7], [0, 14, 7]]), rader([[2, 0, 5], [2, 2, 5], [4, 4, 3], [6, 6, 1], [6, 8, 1], [4, 10, 3], [2, 12, 5], [2, 14, 5]]), [...ruta(4, 0, 3, 2), ...ruta(4, 12, 3, 2)]]]
];
export const BRADEN = FORM.map(([namn, lager]) => ({ namn, plats: lager.flatMap((l, z) => l.map(([x, y]) => ({ x, y, z }))) }));

// Vilka brickor som ligger över och bredvid varje plats.
for (const b of BRADEN) {
  const nara = (a, c, dx, dy) => Math.abs(a.x - c.x) < dx && Math.abs(a.y - c.y) < dy;
  b.over = b.plats.map(p => b.plats.flatMap((q, i) => q.z > p.z && nara(p, q, 2, 2) ? [i] : []));
  b.vanster = b.plats.map(p => b.plats.flatMap((q, i) => q.z === p.z && q.x === p.x - 2 && Math.abs(q.y - p.y) < 2 ? [i] : []));
  b.hoger = b.plats.map(p => b.plats.flatMap((q, i) => q.z === p.z && q.x === p.x + 2 && Math.abs(q.y - p.y) < 2 ? [i] : []));
}

// brickor: en plats per bricka, null när den är borta.
export const arFri = (b, br, i) => br[i] !== null && b.over[i].every(j => br[j] === null) && (b.vanster[i].every(j => br[j] === null) || b.hoger[i].every(j => br[j] === null));
export const arTackt = (b, br, i) => b.over[i].some(j => br[j] !== null);
export const fria = (b, br) => br.flatMap((t, i) => t !== null && arFri(b, br, i) ? [i] : []);
export const kvar = br => br.reduce((n, t) => n + (t !== null), 0);

export const SORTER = [...'123456789'].flatMap(n => ['b' + n, 'c' + n, 't' + n]).concat(['ost', 'syd', 'vast', 'nord', 'rod', 'gron', 'vit']);
const blanda = (a, slump) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(slump() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Plockar platser parvis tills brädet är tomt och ger varje par samma bricka.
// Då finns alltid minst en väg som går ut.
function fordela(b, finns, par, slump) {
  for (let forsok = 0; forsok < 400; forsok++) {
    const br = finns.map(x => x ? '?' : null), ut = finns.map(() => null), p = blanda([...par], slump), vag = [];
    while (p.length) {
      const f = fria(b, br);
      if (f.length < 2) break;
      const [i, j] = blanda(f, slump);
      br[i] = br[j] = null; ut[i] = ut[j] = p.pop(); vag.push([i, j]);
    }
    if (!p.length) return { brickor: ut, vag };
  }
  return null;
}
export function nytt(nr, slump = Math.random) {
  const sorter = blanda([...SORTER], slump).slice(0, 21);
  return { nr, ...fordela(BRADEN[nr], BRADEN[nr].plats.map(() => true), sorter.flatMap(s => [s, s]), slump) };
}
// Blandar om brickorna som är kvar, så att det går att lösa igen. Null om det inte går.
export function blandaOm(nr, br, slump = Math.random) {
  const s = br.filter(t => t !== null).sort(), par = [];
  for (let i = 0; i < s.length; i += 2) par.push(s[i]);
  return fordela(BRADEN[nr], br.map(t => t !== null), par, slump);
}

export function parNu(b, br) {
  const f = fria(b, br), ut = [];
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (br[f[i]] === br[f[j]]) ut.push([f[i], f[j]]);
  return ut;
}
// Hur många olika par som går att ta. Tre lika räknas som ett par, fyra som två.
export function antalPar(b, br) {
  const n = {};
  for (const i of fria(b, br)) n[br[i]] = (n[br[i]] || 0) + 1;
  return Object.values(n).reduce((s, x) => s + (x >> 1), 0);
}
// Hur många nya brickor som blir fria när paret tas bort.
export function friar(b, br, [i, j]) {
  const fore = fria(b, br).length, x = [...br];
  x[i] = x[j] = null;
  return fria(b, x).length - fore + 2;
}
// Letar en väg till tomt bräde. Null betyder att ingen hittades i tid.
export function losning(nr, br0, { ms = 80, slump = Math.random } = {}) {
  const b = BRADEN[nr], t = Date.now();
  do {
    const br = [...br0], vag = [];
    for (;;) {
      const p = parNu(b, br);
      if (!p.length) break;
      let bast = null, v = -1;
      for (const x of p) {
        const n = br.filter(y => y === br[x[0]]).length;
        const w = friar(b, br, x) + (n === 2 ? 3 : 0) + slump() * 3;
        if (w > v) { v = w; bast = x; }
      }
      br[bast[0]] = br[bast[1]] = null; vag.push(bast);
    }
    if (!kvar(br)) return vag;
  } while (Date.now() - t < ms);
  return null;
}
