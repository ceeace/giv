import { host, join, unpack } from './koppling.js';

const $ = id => document.getElementById(id);
const VERSION = 'test 2';
const vyer = ['start', 'vard', 'kamera', 'gast', 'vantar', 'klar', 'fel'];
const visa = id => {
  vyer.forEach(v => { $(v).hidden = v !== id; });
  // Frågan om nät och VPN följer med till den skärm där resultatet kopieras.
  const kopiera = $(id).querySelector('[data-kopiera]');
  if (kopiera) kopiera.before($('villkor'));
  scrollTo(0, 0);
};
const VPN_ADRESS = /Proton/;

const minne = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat läge */ } }
};

const FARG = {
  spader: 'M12 2C5 8 2 11 2 14.6 2 17 3.900 19 6.300 19c1.700 0 3.200-.9 4.200-2.400-.2 2.300-1 4-2.500 5.400h8c-1.500-1.400-2.300-3.100-2.500-5.400 1 1.500 2.500 2.400 4.200 2.400 2.400 0 4.300-2 4.300-4.400C22 11 19 8 12 2z',
  hjärter: 'M12 21C5 15.500 2 12 2 8.200 2 5.300 4.200 3 7 3c2 0 3.900 1.100 5 3 1.100-1.900 3-3 5-3 2.800 0 5 2.300 5 5.200 0 3.800-3 7.300-10 12.800z',
  ruter: 'M12 2l8 10-8 10-8-10z',
  klöver: 'M12 2a4.600 4.600 0 0 1 4 6.900 4.600 4.600 0 1 1-2.700 7.900c.2 2 1 3.700 2.700 5.200H8c1.700-1.500 2.500-3.200 2.700-5.200A4.600 4.600 0 1 1 8 8.900 4.600 4.600 0 0 1 12 2z'
};
const VALOR = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

function kort(valor, farg, vinkel, vanta = 0) {
  const el = document.createElement('div');
  el.className = 'kort' + (farg === 'hjärter' || farg === 'ruter' ? ' rod' : '');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', farg + ' ' + valor);
  el.style.setProperty('--v', vinkel + 'deg');
  el.style.setProperty('--d', vanta + 's');
  const b = document.createElement('b');
  b.textContent = valor;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', FARG[farg]);
  svg.append(p);
  el.append(b, svg);
  return el;
}
[['10', 'hjärter'], ['J', 'spader'], ['Q', 'ruter'], ['K', 'klöver'], ['A', 'hjärter']]
  .forEach(([v, f], i) => $('solfjader').append(kort(v, f, (i - 2) * 13, i * 0.07)));

function qr(el, text, namn) {
  const q = qrcode(0, 'L');
  q.addData(text, 'Byte');
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  el.innerHTML = `<svg viewBox="0 0 ${n} ${n}" role="img" shape-rendering="crispEdges"><path d="${d}" fill="#0E2F22"/></svg>`;
  el.firstChild.setAttribute('aria-label', namn);
}

let notisTid;
function notis(text) {
  $('notis').textContent = text;
  $('notis').hidden = false;
  clearTimeout(notisTid);
  notisTid = setTimeout(() => { $('notis').hidden = true; }, 2600);
}

let link = null, strom = null, skannar = false, vakt = null, las = null, roll = '', rapport = {};

async function kameraPa() {
  if (strom?.active) return;
  strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
}
function kameraAv() {
  skannar = false;
  strom?.getTracks().forEach(t => t.stop());
  strom = null;
  $('video').srcObject = null;
}
async function hallTand() {
  try { las = await navigator.wakeLock?.request('screen'); } catch { /* stöds inte */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && link && !link.closed) hallTand(); });

function hem() {
  clearTimeout(vakt);
  kameraAv();
  link?.close();
  link = null;
  las?.release?.().catch(() => {});
  rapport = {};
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  visa('start');
}
document.querySelectorAll('[data-hem]').forEach(b => b.addEventListener('click', hem));

function misslyckas(rubrik, text, lista = true) {
  clearTimeout(vakt);
  kameraAv();
  rapport.status = 'misslyckades: ' + rubrik;
  rapport.ice = link?.pc.iceConnectionState;
  rapport.andras = link?.theirs?.join(', ');
  link?.close();
  $('felRubrik').textContent = rubrik;
  $('felText').textContent = text;
  $('felLista').hidden = !lista;
  visa('fel');
}

function lyssna(l) {
  l.addEventListener('öppen', async () => {
    clearTimeout(vakt);
    kameraAv();
    hallTand();
    rapport.status = 'kopplade';
    visa('klar');
    const tider = [];
    for (let i = 0; i < 5; i++) { const t = await l.ping(); if (t !== null) tider.push(t); }
    tider.sort((a, b) => a - b);
    rapport.svarstid = tider.length ? Math.max(1, Math.round(tider[tider.length >> 1])) : null;
    try { rapport.vag = await l.route(); } catch { rapport.vag = 'okänd'; }
    if (rapport.svarstid) $('klarText').textContent = `Ett kort tar ungefär ${rapport.svarstid} ms fram och tillbaka. Skicka ett!`;
  });
  l.addEventListener('meddelande', e => {
    const { t, v, f } = e.detail;
    if (t !== 'kort' || !VALOR.includes(v) || !Object.hasOwn(FARG, f)) return;
    $('tomt').hidden = true;
    const filt = $('filt');
    filt.append(kort(v, f, Math.round(Math.random() * 36 - 18)));
    while (filt.querySelectorAll('.kort').length > 6) filt.querySelector('.kort').remove();
    rapport.mottagna = (rapport.mottagna || 0) + 1;
    l.send({ t: 'landat' });
  });
  l.addEventListener('meddelande', e => { if (e.detail.t === 'landat') notis('Kortet kom fram'); });
  l.addEventListener('tapp', () => { rapport.tapp = (rapport.tapp || 0) + 1; $('klarRubrik').textContent = 'Kontakten bröts'; $('klarText').textContent = 'Väntar på att den andra enheten ska komma tillbaka.'; });
  l.addEventListener('åter', () => { $('klarRubrik').textContent = 'Ihopkopplade'; $('klarText').textContent = 'Kontakten är tillbaka.'; });
  l.addEventListener('stängd', () => misslyckas('Den andra enheten lämnade', 'Skanna varandra igen för att fortsätta.', false));
}

$('bjud').addEventListener('click', async () => {
  const knapp = $('bjud');
  knapp.disabled = true;
  try {
    if (!window.RTCPeerConnection || !navigator.mediaDevices) return misslyckas('Webbläsaren stöds inte', 'Öppna sidan i Safari.', false);
    // Kameran behövs för svarskoden, och gör också att Safari lämnar ut den lokala adressen.
    try { await kameraPa(); } catch {
      return misslyckas('Kameran är avstängd', 'Tillåt kameran för den här sidan i Safari och försök igen. Den behövs för att skanna din väns svarskod.', false);
    }
    roll = 'värd';
    $('klarRubrik').textContent = 'Ihopkopplade';
    link = await host();
    lyssna(link);
    rapport.egna = link.addresses.join(', ') || 'inga';
    qr($('vardQr'), location.origin + location.pathname + '#' + link.invite, 'QR-kod som öppnar bordet');
    $('vardAdress').textContent = !link.addresses.length ? 'Ingen nätverksadress hittades. Kontrollera att wifi är på.'
      : link.addresses.every(a => VPN_ADRESS.test(a)) ? 'Safari ser bara VPN-adressen. Då kommer din vän troligen inte fram. Pausa VPN och bjud in igen.' : '';
    visa('vard');
    hallTand();
  } catch (e) {
    misslyckas('Något gick fel', String(e?.message || e), false);
  } finally { knapp.disabled = false; }
});

$('skanna').addEventListener('click', async () => {
  try { await kameraPa(); } catch { return misslyckas('Kameran är avstängd', 'Tillåt kameran för den här sidan i Safari och försök igen.', false); }
  $('kameraText').textContent = 'Håll kameran mot koden på din väns skärm.';
  visa('kamera');
  const video = $('video');
  video.srcObject = strom;
  await video.play().catch(() => {});
  skannar = true;
  const duk = document.createElement('canvas'), rit = duk.getContext('2d', { willReadFrequently: true });
  let upptagen = false;
  const titta = async () => {
    if (!skannar) return;
    if (!upptagen && video.videoWidth) {
      const skala = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      duk.width = video.videoWidth * skala;
      duk.height = video.videoHeight * skala;
      rit.drawImage(video, 0, 0, duk.width, duk.height);
      const hit = jsQR(rit.getImageData(0, 0, duk.width, duk.height).data, duk.width, duk.height, { inversionAttempts: 'dontInvert' });
      if (hit?.data) {
        upptagen = true;
        const svar = await link.accept(hit.data);
        if (svar === 'ok') {
          skannar = false;
          if (!link.open) visa('vantar');
          vakt = setTimeout(() => { if (!link?.open) misslyckas('Det gick inte att koppla ihop er', 'Nätverket släpper troligen inte igenom trafik mellan enheterna.'); }, 25000);
          return;
        }
        $('kameraText').textContent = svar === 'gammal kod' ? 'Den koden är från ett tidigare försök. Låt din vän skanna din nya kod först.' : 'Det där är inte en svarskod från Giv.';
        upptagen = false;
      }
    }
    setTimeout(titta, 120);
  };
  titta();
});
$('kameraTillbaka').addEventListener('click', () => { skannar = false; visa('vard'); });

async function gaMed(text) {
  roll = 'gäst';
  $('klarRubrik').textContent = 'Ihopkopplade';
  link?.close();
  link = await join(text);
  if (!link) return misslyckas('Koden gick inte att läsa', 'Be din vän visa en ny kod och skanna den igen.', false);
  lyssna(link);
  rapport.egna = link.addresses.join(', ') || 'inga';
  qr($('gastQr'), link.answer, 'Svarskod');
  visa('gast');
  hallTand();
}
$('gastKamera').addEventListener('click', async () => {
  try { await kameraPa(); } catch { return notis('Kameran är inte tillåten i Safari'); }
  rapport.gastkamera = 'ja';
  await gaMed(location.hash.slice(1));
  $('gastKamera').hidden = true;
  $('gastAdress').textContent = 'Ny svarskod. Har din vän redan skannat den förra behöver ni börja om.';
});
function lasHash() {
  const text = decodeURIComponent(location.hash.slice(1));
  if (!text) return;
  if (unpack(text)?.kind === 'V') gaMed(text).catch(e => misslyckas('Något gick fel', String(e?.message || e), false));
  else misslyckas('Koden gick inte att läsa', 'Be din vän visa en ny kod och skanna den igen.', false);
}
addEventListener('hashchange', lasHash);

$('skicka').addEventListener('click', () => {
  const farger = Object.keys(FARG);
  link?.send({ t: 'kort', v: VALOR[Math.random() * 13 | 0], f: farger[Math.random() * 4 | 0] });
});

for (const namn of ['nat', 'vpn']) document.querySelectorAll(`input[name=${namn}]`).forEach(i => {
  i.checked = minne.get('giv-' + namn) === i.value;
  i.addEventListener('change', () => minne.set('giv-' + namn, i.value));
});
document.querySelectorAll('[data-kopiera]').forEach(b => b.addEventListener('click', async () => {
  const valt = n => document.querySelector(`input[name=${n}]:checked`)?.value || 'ej valt';
  const os = navigator.userAgent.match(/(?:OS|Version)[ /](\d+[._]\d+)/)?.[1]?.replace('_', '.') || '?';
  const text = [`Giv ${VERSION}`, `Resultat: ${rapport.status || 'inget'}`, `Roll: ${roll || '-'}`, `Nät: ${valt('nat')}, ${valt('vpn')}`,
    `Svarstid: ${rapport.svarstid ? rapport.svarstid + ' ms' : '-'}`, `Väg: ${rapport.vag || '-'}`, `Egna adresser: ${rapport.egna || '-'}`, `Den andras adresser: ${rapport.andras ?? link?.theirs?.join(', ') ?? '-'}`,
    `Kort mottagna: ${rapport.mottagna || 0}, avbrott: ${rapport.tapp || 0}`, rapport.ice ? `ICE: ${rapport.ice}` : '',
    `Enhet: ${/iPad|Macintosh/.test(navigator.userAgent) ? 'iPad/Mac' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'annan'} ${os}`].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(text); notis('Kopierat. Klistra in det i chatten.'); } catch { prompt('Kopiera texten:', text); }
}));

lasHash();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
window.givTest = { get link() { return link; } };
