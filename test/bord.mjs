// Kör med: node test/bord.mjs
import * as C from '../crazy.js'; import * as H from '../chicago.js'; import * as B from '../backgammon.js';
const kolla = (v, t) => { if (!v) throw Error(t); };
// Spelar en hel omgång och kontrollerar varje drag. nivaer: en per spelare.
function spela(M, s, nivaer, kontroll) {
  let n = 0;
  while (M.tur(s) !== null) {
    const i = M.tur(s), d = M.ai(M.syn(s, i), nivaer[i]);
    kolla(M.tillatet(s, i, d), 'otillåtet: ' + JSON.stringify(d)); kolla(!M.tillatet(s, (i + 1) % s.n, d), 'fel spelare fick dra');
    M.gor(s, i, d); kontroll(s); kolla(++n < 3000, 'tar aldrig slut');
  }
  return n;
}
const alla52 = a => a.length === 52 && new Set(a).size === 52;
for (const n of [2, 3, 4]) {
  let s = C.nytt(n); for (let g = 0; g < 400; g++) { spela(C, s, [0, 1, 2, 1], s => kolla(alla52([...s.lek, ...s.hog, ...s.hand.flat()]), 'kort')); kolla(s.vinster.reduce((a, b) => a + b) === g + 1, 'vinster'); C.nyGiv(s); }
  let m = 0, giv = 0; for (let k = 0; k < 25; k++) { s = H.nytt(n); do { if (s.klar) H.nyGiv(s); spela(H, s, [0, 1, 1, 1], s => kolla(alla52([...s.lek, ...s.slangda, ...s.hand.flat(), ...s.spelade]), 'kort')); giv++; kolla(s.rader.reduce((a, r) => a + r.p, 0) >= 5, 'poäng'); } while (!s.matchklar); m++; }
  console.log(n, 'spelare: crazy 400 ok, chicago', m, 'matcher', giv, 'givar ok');
}
{ let g = 0, v = [0, 0, 0, 0], drag = 0; for (; g < 400; g++) { const s = B.nytt(2, { kub: g % 2 === 1 }); drag += spela(B, s, [g % 3, (g >> 1) % 3], s => s.b.forEach(a => kolla(a.reduce((x, y) => x + y) === 15 && a.every(x => x >= 0), 'brickor'))); for (let p = 1; p < 25; p++) kolla(!(s.b[0][p] && s.b[1][25 - p]), 'båda på samma spets'); v[s.varde / s.kub]++; } console.log('backgammon', g, 'partier', drag, 'drag ok, enkla/dubbla/tredubbla', v.slice(1).join('/')); }
// Kända lägen
{ const j = Array(26).fill(0), h = Array(26).fill(0); j[25] = 1; j[6] = 14; for (const p of [1, 2, 3, 4, 5, 6]) h[p] = 2; h[13] = 3; kolla(!B.stegNu(j, h, [3, 4]).length, 'stängt bräde'); h[3] = 0; h[13] = 5; const x = B.stegNu(j, h, [3, 4]); kolla(x.length === 1 && x[0][0] === 25 && x[0][1] === 22, 'in från mitten'); }
{ const j = Array(26).fill(0), h = Array(26).fill(0); h[1] = 15; j[5] = 1; j[2] = 1; j[0] = 13; kolla(B.stegNu(j, h, [6, 3]).some(x => x.join() === '5,0,6'), 'högre tärning tar av bakersta'); kolla(!B.stegNu(j, h, [6, 3]).some(x => x[0] === 2 && x[2] === 3), 'inte förbi en bakre'); }
const o = B.rad(B.syn({ ...B.nytt(2), tur: 0, t: [3, 1], fas: 'flytta' }, 0)); console.log('öppning 3-1:', JSON.stringify(o.drag.vag), o.rubrik);
// Varje nivå ska vinna oftare än den under.
if (!process.argv.includes('snabb')) for (const [namn, M, antal, ny] of [['crazy', C, 400, () => C.nytt(2)], ['chicago', H, 60, () => H.nytt(2)], ['backgammon', B, 200, () => B.nytt(2)]]) for (const a of [1, 2, 3]) {
  let v = 0, n = a === 3 ? Math.ceil(antal / (namn === 'backgammon' ? 2 : 2)) : antal; const t = Date.now(); let d = 0;
  for (let g = 0; g < n; g++) { const s = ny(), jag = g % 2; do { if (s.klar) M.nyGiv(s); d += spela(M, s, jag ? [a - 1, a] : [a, a - 1], () => {}); } while (M === H && !s.matchklar); if (s.vinnare === jag) v++; }
  console.log(namn, `nivå ${a} mot ${a - 1}: ${Math.round(v / n * 100)} %`, Math.round((Date.now() - t) / d), 'ms/drag');
}
