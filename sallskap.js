// Spel mot AI och vänner för Crazy Eights, Chicago och Backgammon.
// Värdens telefon sköter reglerna. Gästerna får bara det de själva ska se och skickar sina drag.
// Varje spel består av en motor (reglerna) och ett bord (det som syns):
//   motor: nytt, nyGiv, tur, tillatet, gor, syn, ai, rad, forlust
//   bord: vy, oppna(s), visa(v, h, s), fraga(v, s, klar), avbryt(), slut(v, s), info(text)
import { $, el, minne, visa, AI, ansiktet, valgrupp } from './gemensamt.js';
import { NIVAER } from './ai.js';
import { hjalplage, HJALPTEXT } from './tips.js';
import { Kanal, nyttRum, nyToken, visaKod } from './nat.js';
import { fraga, slutskarm, harLast } from './solo.js';
import { gaMedKod } from './holdem.js';

const SPEL = new Map();
export const registrera = s => SPEL.set(s.id, s);
const val = Object.assign({ jag: 0, ai: 2, antal: 1, fyll: 0 }, minne.las('sall-val', {}));
const sparaVal = () => minne.spara('sall-val', val);
const DYGN = 864e5, sov = ms => new Promise(r => setTimeout(r, ms));
let S = null, p = null, korning = 0;

// --- Startsidan ---
function visaStart(s) {
  S = s;
  $('sallBild').innerHTML = s.bild; $('sallNamn').textContent = s.namn; $('sallText').textContent = s.text;
  ritaVal();
  const sparat = minne.las(s.id, null), van = vannerna(s);
  $('sallFortsatt').hidden = !sparat;
  $('sallVanner').textContent = van ? 'Tillbaka till vännerna' : 'Spela med en vän';
  $('sallNyttVan').hidden = !van;
  $('sallAntalRuta').hidden = s.max < 3;
  visa('sallStart');
}
const vannerna = s => { const v = minne.las('sall-van', null); return v && v.spel === s.id && Date.now() - v.tid < DYGN ? v : null; };
function ritaVal() {
  const niv = NIVAER.map((t, i) => [i, t]), satt = n => v => { val[n] = v; sparaVal(); ritaVal(); };
  valgrupp($('sallJag'), 'sallJag', niv, val.jag, satt('jag'));
  valgrupp($('sallAi'), 'sallAi', niv, val.ai, satt('ai'));
  valgrupp($('sallAntal'), 'sallAntal', [[1, '1'], [2, '2'], [3, '3']], val.antal, satt('antal'));
  [$('sallHjalpRubrik').textContent, $('sallHjalp').textContent] = { ...HJALPTEXT, full: [HJALPTEXT.full[0], 'Giv visar ett bra drag och förklarar varför det är bra.'], viktigt: [HJALPTEXT.viktigt[0], 'Giv ger ett tips när valet spelar stor roll. Annars väljer du själv.'], regler: [HJALPTEXT.regler[0], 'Du ser vad som gäller just nu, men väljer själv. Tryck på frågetecknet för ett tips.'] }[hjalplage(val.jag, val.ai)];
}
$('sallMotAi').addEventListener('click', () => {
  const antal = S.max < 3 ? 1 : val.antal;
  starta({ roll: 'solo', platser: [{ typ: 'jag', namn: 'Du', niva: val.jag, ans: 3 }, ...AI.slice(0, antal).map(([namn], i) => ({ typ: 'ai', namn, niva: val.ai, ans: i }))] });
});
$('sallFortsatt').addEventListener('click', () => fortsatt(S));
$('sallRegler').addEventListener('click', () => S.regler());
$('sallVanner').addEventListener('click', () => { const v = vannerna(S); if (v) v.roll === 'vard' ? oppnaLobby(v) : gaMed(v); else visaVan(null); });
$('sallNyttVan').addEventListener('click', () => visaVan(null));

export const oppna = id => () => visaStart(SPEL.get(id));
export const fortsatt = s => { S = typeof s === 'string' ? SPEL.get(s) : s; const x = minne.las(S.id, null); if (x) starta({ roll: 'solo', ...x }); };

// --- Spelet ---
const alternativ = platser => ({ kub: platser.every(x => x.typ === 'ai' || x.niva >= 2) && platser.some(x => x.niva >= 2) });
function starta(x) {
  const min = ++korning;
  // Värdens session behålls, för kanalen lyssnar på just den.
  p = x.kanal ? x : { logg: [], ...x };
  p.st ||= S.motor.nytt(p.platser.length, alternativ(p.platser)); p.st.steg ||= 0;
  if (p.st.klar) S.motor.nyGiv(p.st);
  oppnaBord();
  const kor = () => { if (min === korning) spela(min); };
  if (val.jag < 2 && !harLast(S.id)) S.regler(kor); else kor();
}
function oppnaBord() { visa(S.bord.vy); S.bord.oppna(vinkel(0)); hallTand(); }
// Det bordet behöver veta om spelarna, sett från spelare k.
function vinkel(k, platser = p.platser) {
  const n = platser.length, v = platser.map((_, i) => platser[(i + k) % n]);
  const mot = Math.max(...v.slice(1).map(x => x.niva)), jag = p.roll === 'gast' ? val.jag : v[0].niva;
  return { platser: v.map((x, i) => ({ ...x, namn: i ? x.namn : 'Du' })), hjalp: hjalplage(jag, mot), niva: jag };
}
function vrid(h, k, n) {
  if (!h) return h;
  const r = i => (i - k + n) % n, ut = { ...h, i: r(h.i) };
  if (ut.i) delete ut.hemligt;
  if (h.stick) ut.stick = { vinnare: r(h.stick.vinnare), bord: h.stick.bord.map(x => ({ ...x, i: r(x.i) })) };
  if (h.poker) ut.poker = { ...h.poker, vinnare: h.poker.vinnare.map(r) };
  return ut;
}
function spara() {
  if (p.roll === 'solo') { minne.spara(S.id, p.st.matchklar ? null : { platser: p.platser, st: p.st }); minne.spara('senast', S.id); } else if (p.roll === 'vard') minne.spara('sall-van', { spel: S.id, roll: 'vard', kod: p.kod, token: p.token, platser: p.platser.map(({ online, ...x }) => x), st: p.st, igang: p.igang, tid: Date.now() });
}
function skickaLage(h = null, bara = null) {
  if (p.roll !== 'vard') return;
  p.platser.forEach((x, k) => {
    if (x.typ === 'gast' && x.online && (!bara || bara === x)) p.kanal.skicka({ t: 'l', spel: S.id, steg: p.st.steg, h: vrid(h, k, p.platser.length), v: S.motor.syn(p.st, k), platser: p.platser.map((_, i) => { const { typ, namn, niva, ans, online } = p.platser[(i + k) % p.platser.length]; return { typ, namn, niva, ans, online }; }) }, x.id);
  });
}
async function spela(min) {
  const M = S.motor, st = p.st, n = p.platser.length;
  p.logg = []; spara(); skickaLage();
  await S.bord.visa(M.syn(st, 0), null, vinkel(0));
  while (min === korning) {
    const i = M.tur(st);
    if (i === null) return slut(M.syn(st, 0), min);
    const plats = p.platser[i];
    let d;
    if (plats.typ === 'jag') d = await fragaMig(M.syn(st, 0), min);
    else if (plats.typ === 'gast') d = await gastensDrag(plats, i, min);
    else {
      S.bord.info(`${plats.namn} tänker`);
      await sov(500); if (min !== korning) return;
      const t = performance.now(); d = M.ai(M.syn(st, i), plats.niva);
      await sov(Math.max(0, 250 + Math.random() * 350 - (performance.now() - t)));
    }
    if (min !== korning) return;
    let giltigt = false; try { giltigt = M.tillatet(st, i, d); } catch { /* trasigt meddelande */ }
    if (!giltigt) { if (plats.typ === 'ai') throw Error('AI gjorde ett otillåtet drag'); await sov(50); continue; }
    const h = M.gor(st, i, d); st.steg++;
    spara(); skickaLage(h);
    await S.bord.visa(M.syn(st, 0), vrid(h, 0, n), vinkel(0));
  }
}
// Räknar ut rådet, låter spelaren välja och minns hur bra valet var.
function fragaMig(v, min) {
  return new Promise(klar => setTimeout(() => {
    if (min !== korning) return;
    const r = S.motor.rad(v);
    S.bord.fraga(v, r, vinkel(0), d => {
      if (min !== korning) return;
      const { stallning, ...rent } = d;
      if (r.viktig || (r.alt.length > 1 && S.motor.forlust(r, d) > 0.05)) p.logg.push({ f: S.motor.forlust(r, d), rubrik: r.rubrik, text: r.text });
      klar(rent);
    });
  }, 30));
}
// Väntar på en gäst. Är gästen borta en stund spelar AI:n så länge.
function gastensDrag(plats, i, min) {
  const nyckel = p.st.steg;
  if (p.tidigt?.steg === nyckel && p.tidigt.id === plats.id) { const d = p.tidigt.d; p.tidigt = null; return Promise.resolve(d); }
  return new Promise(klar => {
    let borta = 0;
    const svar = d => { clearInterval(koll); p.svar = null; klar(d); };
    const visaText = () => S.bord.info(plats.online ? `${plats.namn} tänker` : `${plats.namn} är borta. AI:n hoppar in om en stund.`);
    const koll = setInterval(() => {
      if (min !== korning) return clearInterval(koll);
      visaText(); borta = plats.online ? 0 : borta + 1;
      if (borta > 15 || (plats.auto && !plats.online && borta > 1)) { plats.auto = true; svar(S.motor.ai(S.motor.syn(p.st, i), plats.niva)); }
    }, 1000);
    p.svar = { id: plats.id, steg: nyckel, svar }; visaText();
  });
}

// --- När en giv är slut ---
function genomgang(logg) {
  const rutor = [], samst = [...logg].sort((a, b) => b.f - a.f)[0], bra = [...logg].reverse().find(x => x.f < 0.02);
  if (bra) rutor.push(['Ett bra val', `”${bra.rubrik}” var rätt drag. ${bra.text}`]);
  if (samst?.f > 0.06) rutor.push(['Testa nästa gång', `I ett läge hade hjälpen valt ”${samst.rubrik}”. ${samst.text}`]);
  else if (!bra && logg.length > 2) rutor.push(['Inget att ändra', 'Du valde ungefär som hjälpen hade gjort.' + (val.jag < 3 && p.roll === 'solo' ? ` Prova gärna nivån ${NIVAER[val.jag + 1]}.` : '')]);
  return rutor;
}
async function slut(v, min) {
  await sov(900); if (min !== korning) return;
  const nasta = () => { if (min !== korning && p?.roll !== 'gast') return; S.motor.nyGiv(p.st); p.st.steg++; const ny = ++korning; visa(S.bord.vy); S.bord.oppna(vinkel(0)); spela(ny); };
  if (p.roll === 'solo' && S.motor.syn(p.st, 0).matchklar) minne.spara(S.id, null);
  const s = S.bord.slut(v, vinkel(0)), vard = p.roll === 'gast' ? p.platser[1 + p.platser.slice(1).findIndex(x => x.typ === 'jag')]?.namn : '';
  slutskarm({ ...s, rutor: genomgang(p.logg), knappar: p.roll === 'gast' ? [] : [[s.nasta || 'Ny giv', nasta]] });
  if (p.roll === 'gast') $('klartKnappar').append(el('p', 'vantar', `Väntar på att ${vard || 'värden'} ska starta nästa.`));
}

// --- Bjuda in ---
let inbjudan = null;
function visaVan(rum) {
  inbjudan = rum;
  $('sallVanRubrik').textContent = rum ? 'Du är bjuden till ett bord' : S.namn + ' med vänner';
  $('sallVanText').textContent = rum ? 'Hjälpen anpassas efter din nivå. Bara du ser dina kort och tips.' : 'Var och en spelar på sin telefon via internet. Ni behöver inte vara på samma wifi.';
  $('sallVanKlar').textContent = rum ? 'Sätt dig vid bordet' : 'Skapa bord';
  $('sallFyllRuta').hidden = !!rum || S.max < 3;
  $('sallVanTillbaka').onclick = () => rum ? dispatchEvent(new Event('giv-hem')) : visaStart(S);
  $('sallVanNamn').value = minne.las('namn', '');
  valgrupp($('sallVanNiva'), 'sallVanNiva', NIVAER.map((t, i) => [i, t]), val.jag, v => { val.jag = v; sparaVal(); });
  valgrupp($('sallFyll'), 'sallFyll', [[0, 'Ingen'], [1, '1'], [2, '2']], val.fyll, v => { val.fyll = v; sparaVal(); });
  visa('sallVan');
}
const rensa = n => String(n ?? '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) || 'Gäst';
$('sallVanNamn').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('sallVanKlar').addEventListener('click', () => {
  const namn = $('sallVanNamn').value.trim();
  if (!namn) { $('sallVanNamn').focus(); $('sallVanText').textContent = 'Skriv ditt namn, så att de andra ser vem du är.'; return; }
  minne.spara('namn', rensa(namn));
  if (inbjudan) { const f = minne.las('sall-van', null); return gaMed(f?.roll === 'gast' && f.kod === inbjudan.kod ? f : { kod: inbjudan.kod, token: nyToken() }); }
  const platser = [{ typ: 'jag', namn: rensa(namn), niva: val.jag, ans: 3 }];
  if (S.max > 2) for (let i = 0; i < val.fyll; i++) platser.push({ typ: 'ai', namn: AI[i][0], niva: val.ai, ans: i });
  oppnaLobby({ ...nyttRum(), roll: 'vard', token: nyToken(), platser, igang: false });
});

// --- Värden ---
const lanken = () => `${location.origin}${location.pathname}#${S.id}=${p.kod}`;
function oppnaLobby(v) {
  korning++;
  if (p?.kanal) p.kanal.stang();
  p = { logg: [], ...v, roll: 'vard', iRum: true, platser: v.platser.map(x => ({ ...x, online: x.typ !== 'gast' })) };
  const k = p.kanal = new Kanal(p), jag = p;
  spara(); hallTand(); ritaQr();
  $('sallLobbyRubrik').textContent = p.igang ? 'Väntar på vännerna' : 'Bjud in vänner';
  $('sallQr').hidden = $('sallKod').hidden = $('sallDela').hidden = false;
  visa('sallLobby'); ritaLobby();
  const ok = f => e => { if (p === jag) f(e.detail); };
  k.addEventListener('uppe', ok(d => { for (const x of p.platser) if (x.typ === 'gast') x.online = d.gaster.includes(x.id); ritaLobby(); if (!p.iRum) skickaLage(); }));
  k.addEventListener('nere', ok(() => ritaLobby()));
  k.addEventListener('stopp', ok(d => stoppad(d.kod)));
  k.addEventListener('ut', ok(d => { const x = p.platser.find(y => y.id === d.id); if (x) { x.online = false; ritaLobby(); } }));
  k.addEventListener('m', ok(d => franGast(d.fran, d.m)));
}
function franGast(id, m) {
  let x = p.platser.find(y => y.id === id);
  if (m.t === 'hej') {
    const namn = rensa(m.namn), niva = [0, 1, 2, 3].includes(m.niva) ? m.niva : 0;
    if (!x) {
      if (!p.iRum || p.igang || p.platser.length >= S.max) return p.kanal.skicka({ t: 'fullt', spel: S.id }, id);
      const ans = [4, 5, 6].find(a => !p.platser.some(y => y.ans === a));
      p.platser.splice(p.platser.filter(y => y.typ !== 'ai').length, 0, x = { typ: 'gast', id, ans });
    }
    Object.assign(x, { namn, niva, online: true, auto: false });
    spara(); ritaLobby();
    if (!p.iRum) skickaLage(null, x);
  } else if (m.t === 'drag' && x && !p.iRum && m.steg === p.st?.steg && m.d && typeof m.d === 'object') {
    if (p.svar?.id === id && p.svar.steg === m.steg) p.svar.svar(m.d); else p.tidigt = { id, steg: m.steg, d: m.d };
  }
}
function ritaLobby() {
  if (!p || p.roll !== 'vard' || !p.iRum) return;
  ritaPlatser(p.platser);
  const inne = p.platser.filter(x => x.typ === 'gast' && x.online);
  $('sallLobbyText').textContent = !p.kanal?.uppe ? 'Ansluter till servern.' : inne.length ? `${inne.map(x => x.namn).join(' och ')} är med.` + (p.platser.length < S.max && !p.igang ? ' Fler kan skanna samma kod.' : '') : 'Låt dem skanna koden med kameran, eller skicka en inbjudan.';
  $('sallStarta').hidden = false; $('sallStarta').textContent = p.igang ? 'Fortsätt spela' : S.borja;
  $('sallStarta').disabled = !inne.length || !p.kanal?.uppe;
  for (const g of inne) p.kanal.skicka({ t: 'rum', spel: S.id, platser: p.platser.map(({ typ, namn, niva, ans, online }) => ({ typ, namn, niva, ans, online })) }, g.id);
}
function ritaPlatser(platser) {
  $('sallLista').replaceChildren(...platser.map(x => {
    const e = el('div', 'sittplats' + (x.online === false ? ' borta' : '')), a = el('div', 'ansikte'), t = el('div');
    a.innerHTML = ansiktet(x.ans); t.append(el('b', '', x.namn), el('span', '', (x.typ === 'ai' ? 'AI, ' : '') + (NIVAER[x.niva] ?? '').toLowerCase()));
    e.append(a, t); return e;
  }));
}
function ritaQr() {
  const q = window.qrcode(0, 'L'); q.addData(lanken(), 'Byte'); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  $('sallQr').innerHTML = `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="QR-kod till bordet" shape-rendering="crispEdges"><path d="${d}" fill="#0E2F22"/></svg>`;
  $('sallKod').textContent = visaKod(p.kod);
  $('sallDela').textContent = 'Skicka inbjudan';
}
$('sallDela').addEventListener('click', async () => {
  const url = lanken(), text = `Spela ${S.namn} med mig i Giv! Tryck på länken eller skriv koden ${visaKod(p.kod)}.`;
  if (navigator.share) return navigator.share({ text, url }).catch(() => {});
  try { await navigator.clipboard.writeText(text + ' ' + url); $('sallDela').textContent = 'Inbjudan är kopierad'; } catch { prompt('Kopiera inbjudan:', url); }
});
$('sallStarta').addEventListener('click', () => {
  if (!p.igang) p.platser = p.platser.filter(x => x.typ !== 'gast' || x.online);
  p.igang = true; p.iRum = false;
  starta(p);
});

// --- Gästen ---
function gaMed(v) {
  korning++;
  if (p?.kanal) p.kanal.stang();
  const jag = p = { ...v, roll: 'gast', platser: [], logg: [], ko: [], steg: -1 };
  minne.spara('sall-van', { spel: v.spel || null, roll: 'gast', kod: v.kod, token: v.token, tid: Date.now() });
  const k = p.kanal = new Kanal(p);
  $('sallLobbyRubrik').textContent = 'Välkommen till bordet'; $('sallLobbyText').textContent = 'Ansluter.';
  $('sallQr').hidden = $('sallKod').hidden = $('sallDela').hidden = $('sallStarta').hidden = true;
  ritaPlatser([]); visa('sallLobby'); hallTand();
  const ok = f => e => { if (p === jag) f(e.detail); };
  const hej = () => k.skicka({ t: 'hej', namn: minne.las('namn', ''), niva: val.jag });
  const text = t => { $('sallLobbyText').textContent = t; if (p.v) S.bord.info(t); };
  const borta = () => text('Den som skapade bordet är inte ansluten just nu. Spelet fortsätter när hen är tillbaka.');
  k.addEventListener('uppe', ok(d => d.vard ? hej() : borta()));
  k.addEventListener('in', ok(hej));
  k.addEventListener('ut', ok(borta));
  k.addEventListener('nere', ok(() => text('Ingen kontakt. Försöker igen.')));
  k.addEventListener('stopp', ok(d => stoppad(d.kod)));
  k.addEventListener('m', ok(d => {
    if (d.fran !== 'vard') return;
    const m = d.m;
    // Ett bord utan spelnamn är ett pokerbord.
    if (!m.spel) { if (m.t === 'rum' || m.t === 'h') { p = null; korning++; k.stang(); minne.spara('sall-van', null); gaMedKod({ kod: v.kod, token: v.token }, val.jag); } else if (m.t === 'fullt') stoppad(4005); return; }
    if (!SPEL.has(m.spel)) return;
    if (S?.id !== m.spel || !p.spel) { S = SPEL.get(m.spel); p.spel = m.spel; minne.spara('sall-van', { spel: m.spel, roll: 'gast', kod: v.kod, token: v.token, tid: Date.now() }); history.replaceState(null, '', lanken().slice(location.origin.length)); }
    if (m.t === 'fullt') return stoppad(4005);
    if (m.t === 'rum') { ritaPlatser(m.platser); $('sallLobbyRubrik').textContent = S.namn; $('sallLobbyText').textContent = `Du är med. ${m.platser[0].namn} startar snart spelet.`; if (p.v) { korning++; p.v = null; p.steg = -1; p.ko.length = 0; visa('sallLobby'); } return; }
    if (m.t === 'l') { p.ko.push(m); if (!p.jobbar) beta(jag); }
  }));
}
async function beta(jag) {
  jag.jobbar = true;
  try {
    while (p === jag && jag.ko.length) {
      const m = jag.ko.shift();
      // Samma läge igen, till exempel efter ett avbrott: låt spelaren fortsätta tänka.
      if (m.steg === jag.steg && !m.h && jag.v) { jag.platser = m.platser; continue; }
      const forsta = !jag.v || (jag.v.klar && !m.v.klar) || $(S.bord.vy).hidden && !m.v.klar;
      const min = ++korning;
      S.bord.avbryt();
      Object.assign(jag, { steg: m.steg, v: m.v, platser: m.platser });
      if (forsta) { jag.logg = []; oppnaBord(); if (val.jag < 2 && !harLast(S.id) && !document.querySelector('dialog[open]')) S.regler(); }
      await S.bord.visa(m.v, forsta ? null : m.h, vinkel(0));
      if (p !== jag || min !== korning) break;
      if (jag.ko.length) continue;
      if (m.v.klar) { jag.platser[0] = { ...jag.platser[0] }; slut(m.v, min); continue; }
      if (m.v.tur === 0) fragaMig(m.v, min).then(d => {
        S.bord.avbryt(); S.bord.info('Skickar ditt drag');
        const skicka = () => { if (p !== jag || jag.steg !== m.steg) return; jag.kanal.skicka({ t: 'drag', steg: m.steg, d }); setTimeout(skicka, 4000); };
        skicka();
      }); else S.bord.info(`${m.platser[m.v.tur]?.namn} tänker`);
    }
  } finally { jag.jobbar = false; if (p === jag && jag.ko.length) beta(jag); }
}

// --- Lämna ---
function lamna() {
  S?.bord.avbryt();
  korning++;
  if (!p) return;
  const q = p; p = null;
  q.kanal?.stang(); las?.release?.().catch(() => {}); las = null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
function stoppad(kod) {
  const s = S;
  if (kod !== 4001) minne.spara('sall-van', null);
  lamna();
  const text = { 4001: 'Bordet är öppet i ett annat fönster.', 4003: 'Koden är upptagen. Skapa ett nytt bord.', 4004: 'Bordet finns inte längre. Be om en ny länk.', 4005: 'Bordet är fullt, eller så har spelet redan börjat.' }[kod] || 'Det gick inte att ansluta.';
  if (s) visaStart(s); else dispatchEvent(new Event('giv-hem'));
  fraga('Du är inte med vid bordet', text, [['Okej']]);
}
addEventListener('vy', e => { if (['valj', 'start', 'sallStart'].includes(e.detail)) lamna(); });
document.querySelectorAll('[data-sall]').forEach(k => k.addEventListener('click', () => S ? visaStart(S) : dispatchEvent(new Event('giv-hem'))));
let las = null;
async function hallTand() { if (p?.roll === 'solo') return; try { las = await navigator.wakeLock?.request('screen'); } catch { /* stöds inte */ } }
document.addEventListener('visibilitychange', () => { if (p && document.visibilityState === 'visible') hallTand(); });

// --- Länkar och koder ---
const KOD = /^#(\w+)=([A-HJ-NP-Z2-9]{12})$/;
// Öppnar bordet i en länk. Pokerns egna länkar börjar med #bord och tas om hand där.
export function franLank() {
  const m = location.hash.match(KOD);
  if (!m || !SPEL.has(m[1])) return false;
  S = SPEL.get(m[1]);
  const v = minne.las('sall-van', null);
  if (v?.kod === m[2] && v.roll === 'gast' && minne.las('namn', '')) gaMed(v); else visaVan({ kod: m[2] });
  return true;
}
addEventListener('hashchange', () => { const h = location.hash; if (KOD.test(h)) { lamna(); history.replaceState(null, '', h); franLank(); } });
// En kod som skrivs för hand säger inte vilket spel det är. Det får man veta av värden.
addEventListener('giv-kod', e => { S ||= [...SPEL.values()][0]; visaVan(e.detail); });
window.givSall = { get p() { return p; }, get S() { return S; } };
