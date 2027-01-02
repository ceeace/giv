// Bordet för Mahjong: ritar brickorna, parar ihop dem och visar hjälpen.
import { $, el, minne, visa, lugnt, klocka, valgrupp } from './gemensamt.js';
import { NIVAER } from './ai.js';
import * as M from './mahjong.js';
import { brickbild, namn, parnamn } from './brickor.js';
import { BORD } from './bilder.js';
import { Tid, fraga, regler, harLast, slutskarm, rekord } from './solo.js';

const HJALP = [
  ['Full hjälp', 'Brickor som sitter fast är mörka. Du får förslag på vilket par du ska ta och varför.'],
  ['Mycket hjälp', 'Brickor som sitter fast är mörka. Du får ett förslag när du stannar upp.'],
  ['Lite hjälp', 'Du ser hur många par som går att ta. Tips bara när du trycker på knappen.'],
  ['Ingen hjälp', 'Inga tips. Du får hitta paren själv.']
];
const val = minne.las('mahjong-val', { niva: 0, form: 0 });
let g = null, b = null, vald = null, tips = null, vag = null, sover = 0;
const tid = new Tid('mahjong', () => ritaHuvud());
const bord = $('mahjongBord');

// --- Startsidan ---
$('mahjongStart').querySelector('.startbild').innerHTML = BORD.mahjong();
function visaStart() {
  const rita = () => {
    valgrupp($('mahjongNiva'), 'mahjongNiva', NIVAER.map((t, i) => [i, t]), val.niva, v => { val.niva = v; minne.spara('mahjong-val', val); rita(); });
    valgrupp($('mahjongForm'), 'mahjongForm', M.BRADEN.map((x, i) => [i, x.namn]), val.form, v => { val.form = v; minne.spara('mahjong-val', val); });
    [$('mahjongHjalpRubrik').textContent, $('mahjongHjalp').textContent] = HJALP[val.niva];
  };
  rita();
  $('mahjongFortsatt').hidden = !minne.las('mahjong', null);
  visa('mahjongStart');
}
$('mahjongLagg').addEventListener('click', () => nytt());
$('mahjongFortsatt').addEventListener('click', fortsatt);

const fran = x => ({ nr: x.nr, start: x.brickor, startvag: x.vag, brickor: [...x.brickor], niva: val.niva, historik: [], tid: 0, stat: { angrat: 0, tips: 0, blandat: 0, mest: 0, mestNamn: '' } });
function nytt() { const x = M.nytt(val.form); borja(fran(x), x.vag); }
function samma() { borja(fran({ nr: g.nr, brickor: g.start, vag: g.startvag }), [...g.startvag]); }
export function fortsatt() { const x = minne.las('mahjong', null); if (x) borja(x, null); }
function borja(x, v) {
  g = x; b = M.BRADEN[g.nr]; vald = tips = null; vag = v ? [...v] : null;
  visa('mahjong');
  tid.starta(g.tid, 'mahjong');
  skapa();
  if (g.niva < 2 && !harLast('mahjong')) visaRegler(efter); else efter();
}
const spara = () => { if (g && M.kvar(g.brickor)) { g.tid = tid.s; g.historik = g.historik.slice(-60); minne.spara('mahjong', g); minne.spara('senast', 'mahjong'); } };
addEventListener('pagehide', () => { if (!$('mahjong').hidden) spara(); });
addEventListener('vy', e => { clearTimeout(sover); if (e.detail === 'valj') spara(); });

// --- Brickorna ---
let delar = [];
const ordning = () => b.plats.map((p, i) => i).sort((i, j) => b.plats[i].z - b.plats[j].z || b.plats[i].y - b.plats[j].y || b.plats[i].x - b.plats[j].x);
function skapa() {
  delar = [];
  bord.querySelectorAll('.bricka').forEach(e => e.remove());
  for (const i of ordning()) {
    const e = el('button', 'bricka z' + b.plats[i].z);
    e.dataset.i = i; delar[i] = e; bord.append(e);
    satt(i);
  }
  ordna(); ritaLage();
}
function satt(i) {
  const e = delar[i], t = g.brickor[i];
  if (t === null) { e.classList.add('borta'); e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); return; }
  e.classList.remove('borta'); e.removeAttribute('aria-hidden');
  if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = brickbild(t); }
}
function ordna() {
  if (!g || !bord.clientWidth) return;
  const ruta = $('mahjongTips'), B = bord.clientWidth, H = bord.clientHeight - 14 - (ruta.hidden ? 0 : ruta.offsetHeight + 14);
  const kol = Math.max(...b.plats.map(p => p.x)) / 2 + 1, rad = Math.max(...b.plats.map(p => p.y)) / 2 + 1;
  const w = Math.min((B - 14) / (kol + 0.5), (H - 8) / ((rad + 0.6) * 1.33), 84), h = w * 1.33, lx = w * 0.13, ly = w * 0.17;
  const x0 = (B - kol * w) / 2 + lx * 0.6, y0 = Math.max(10, (H - rad * h) / 2) + ly * 1.4;
  bord.style.setProperty('--b', w + 'px');
  b.plats.forEach((p, i) => { delar[i].style.left = x0 + p.x / 2 * w - p.z * lx + 'px'; delar[i].style.top = y0 + p.y / 2 * h - p.z * ly + 'px'; });
}
addEventListener('resize', () => { if (!$('mahjong').hidden) ordna(); });
function ritaLage() {
  delar.forEach((e, i) => {
    const t = g.brickor[i];
    if (t === null) return;
    const fri = M.arFri(b, g.brickor, i), tackt = M.arTackt(b, g.brickor, i);
    e.classList.toggle('mork', g.niva < 2 && !fri);
    e.classList.toggle('vald', vald === i || !!tips?.includes(i));
    e.tabIndex = tackt ? -1 : 0;
    e.setAttribute('aria-label', namn(t) + (fri ? '' : ', sitter fast'));
    if (tackt) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden');
  });
  ritaHuvud();
}
const ritaHuvud = () => { if (g) $('mahjongInfo').textContent = `${klocka(tid.s)}   ${M.kvar(g.brickor)} kvar`; };

// --- Dragen ---
bord.addEventListener('click', e => {
  const m = e.target.closest('.bricka');
  if (!m || m.classList.contains('borta')) return;
  const i = +m.dataset.i;
  if (!M.arFri(b, g.brickor, i)) {
    skaka(m);
    if (g.niva < 2) visaTips('Den sitter fast', M.arTackt(b, g.brickor, i) ? 'Det ligger en bricka ovanpå. Ta bort den först.' : 'Den har grannar på båda sidor. Vänster eller höger sida måste vara öppen.', true);
    return;
  }
  if (vald === i) vald = null;
  else if (vald !== null && g.brickor[vald] === g.brickor[i]) return ta([vald, i]);
  else { if (vald !== null) skaka(delar[vald]); vald = i; if (tips && !tips.includes(i)) tips = null; }
  ritaLage(); ritaKnappar();
});
function skaka(e) { e.classList.remove('skaka'); e.getBoundingClientRect(); e.classList.add('skaka'); }
function ta([i, j]) {
  const t = g.brickor[i], n = M.friar(b, g.brickor, [i, j]);
  if (n > g.stat.mest) { g.stat.mest = n; g.stat.mestNamn = parnamn(t); }
  g.historik.push({ par: [i, j], t });
  g.brickor[i] = g.brickor[j] = null;
  const nasta = vag?.[0];
  vag = nasta && nasta.includes(i) && nasta.includes(j) ? vag.slice(1) : null;
  satt(i); satt(j);
  efter();
}
function angra() {
  const f = g.historik.pop();
  if (!f) return;
  if (f.par) { g.brickor[f.par[0]] = g.brickor[f.par[1]] = f.t; f.par.forEach(satt); } else { g.brickor = f.fore; delar.forEach((_, i) => satt(i)); }
  g.stat.angrat++; vag = null;
  efter();
}
function blanda() {
  const x = M.blandaOm(g.nr, g.brickor);
  if (!x) return visaTips('Det går inte att blanda om', 'Brickorna som är kvar ligger på varandra. Ångra några steg i stället.');
  g.historik.push({ fore: [...g.brickor] });
  g.brickor = x.brickor; vag = x.vag; g.stat.blandat++;
  delar.forEach((_, i) => satt(i));
  efter();
}
function efter() {
  vald = tips = null; clearTimeout(sover);
  $('mahjongTips').hidden = true;
  if (!M.kvar(g.brickor)) { ritaLage(); return vinst(); }
  spara();
  const par = M.antalPar(b, g.brickor);
  $('mahjongPar').hidden = g.niva !== 2 || !par;
  $('mahjongPar').textContent = par === 1 ? 'Ett par går att ta just nu.' : `${par} par går att ta just nu.`;
  if (!par) fast();
  else if (g.niva === 0) foresla();
  else if (g.niva === 1) sover = setTimeout(() => { if (!$('mahjong').hidden && !document.querySelector('dialog[open]')) foresla(); }, 12000);
  ritaLage(); ritaKnappar(); ordna();
}

// --- Hjälpen ---
function foresla(bett = false) {
  if (bett) g.stat.tips++;
  if (!vag?.length) vag = M.losning(g.nr, g.brickor, { ms: 120 });
  const hittad = !!vag;
  const p = vag?.[0] ?? M.parNu(b, g.brickor).sort((x, y) => M.friar(b, g.brickor, y) - M.friar(b, g.brickor, x))[0];
  if (!p) return fast();
  tips = [...p]; vald = null;
  const t = g.brickor[p[0]], n = M.friar(b, g.brickor, p), forsta = g.historik.length < 2;
  const varfor = !hittad ? 'Jag hittar ingen säker väg till ett tomt bräde härifrån. Går det inte vidare kan du ångra eller blanda om.'
    : forsta && g.niva === 0 ? 'En bricka är fri när inget ligger ovanpå och vänster eller höger sida är öppen. De mörka sitter fast än så länge.'
    : M.kvar(g.brickor) === 2 ? 'Sedan är brädet tomt.'
    : n > 1 ? `Då blir ${n} nya brickor fria.` : n === 1 ? 'Då blir en ny bricka fri.' : 'De behövs inte till något annat, så det är ett säkert par.';
  visaTips('Ta ' + parnamn(t), varfor);
  ritaLage(); ritaKnappar();
}
function fast() {
  const gar = M.blandaOm(g.nr, g.brickor);
  visaTips('Inga fler par går att ta', gar ? 'Blanda om brickorna som är kvar, eller ångra några steg och välj andra par.' : 'Ångra några steg och välj andra par.');
  ritaKnappar();
}
let sloss = 0;
function visaTips(rubrik, text, kort = false) {
  const t = $('mahjongTips');
  clearTimeout(sloss);
  t.replaceChildren(el('h1', '', rubrik), el('p', '', text));
  t.hidden = false; ordna();
  // Korta förklaringar lämnar plats åt förslaget igen.
  if (kort) sloss = setTimeout(() => { if (tips) foresla(); else if (M.antalPar(b, g.brickor)) { if (g.niva === 0) foresla(); else { t.hidden = true; ordna(); } } }, 3500);
}
function ritaKnappar() {
  const k = (text, gor, klass = '', av = false) => { const x = el('button', klass); x.append(el('b', '', text)); x.disabled = av; x.addEventListener('click', gor); return x; };
  const slut = !M.antalPar(b, g.brickor), ut = [k('Ångra', angra, '', !g.historik.length)];
  if (tips) ut.push(k('Ta paret', () => { if (tips) ta(tips); }, 'rek')); else if (g.niva < 3 && !slut) ut.push(k('Tips', () => foresla(true)));
  ut.push(k('Blanda', blanda, slut ? 'rek' : ''));
  ut.push(k('Nytt', () => g.historik.length < 3 ? nytt() : fraga('Vill du ha ett nytt bräde?', 'Brädet du spelar nu försvinner.', [['Nytt bräde', nytt], ['Börja om samma bräde', samma], ['Fortsätt spela']])));
  $('mahjongKnappar').replaceChildren(...ut);
}

// --- Reglerna och slutet ---
function visaRegler(efterat) {
  regler('mahjong', 'Mahjong', [
    'Målet är att plocka bort alla 84 brickor.',
    'Du tar två brickor som är lika. Tryck på den ena och sedan på den andra.',
    'En bricka går att ta när inget ligger ovanpå den och vänster eller höger sida är öppen.',
    'Ta helst brickor som ligger högt eller som låser många andra.'
  ], 'Siffran i hörnet visar vilken bricka det är, så du behöver inte kunna tecknen. Tar paren slut kan du ångra eller blanda om.', BORD.mahjong(), efterat);
}
$('mahjongRegler').addEventListener('click', () => visaRegler());
$('mahjongRegler2').addEventListener('click', () => visaRegler());

function vinst() {
  tid.stanna(); clearTimeout(sover);
  minne.spara('mahjong', null); $('mahjongKnappar').replaceChildren(); $('mahjongPar').hidden = true;
  const s = g.stat, sek = tid.s;
  const nasta = s.blandat ? 'Försök klara brädet utan att blanda om. Är tre lika fria tar du de två som låser flest andra.'
    : s.angrat > 8 ? 'Du ångrade ofta. Titta efter vad som blir fritt innan du tar ett par.'
    : s.tips > 5 && g.niva > 0 ? 'Leta själv en stund innan du trycker på Tips. Börja med de högsta brickorna.'
    : g.niva < 3 ? `Det gick bra. Prova nivån ${NIVAER[g.niva + 1]}.` : 'Prova en annan form, Trappan är svårast.';
  const bild = [['c7', -12, 3, 8], ['c7', 5, 21, 0], ['t8', -6, 55, 0], ['t8', 10, 74, 7], ['rod', -5, 30, 46], ['rod', 6, 49, 46]].map(([t, v, x, y], i) => {
    const e = el('div', 'bricka'); e.innerHTML = brickbild(t); e.style.cssText = `left:${x}%;top:${y}%;rotate:${v}deg;--d:${i * 90}ms`; return e;
  });
  setTimeout(() => slutskarm({
    bild, rubrik: 'Brädet är tomt!',
    text: `Alla 84 brickor är borta. Det tog ${klocka(sek)}` + (s.blandat ? `, och du blandade om ${s.blandat === 1 ? 'en gång' : s.blandat + ' gånger'}.` : '.') + (s.blandat ? '' : rekord('mahjong' + g.nr, sek)),
    rutor: [['Ditt bästa drag', `När du tog ${s.mestNamn} blev ${s.mest} nya brickor fria.`], ['Testa nästa gång', nasta]],
    knappar: [['Nytt bräde', nytt], ['Spela samma bräde igen', samma]]
  }), lugnt.matches ? 0 : 450);
}
export { visaStart };
window.givMahjong = { get g() { return g; }, get tips() { return tips; }, get vag() { return vag; }, M, ta };
