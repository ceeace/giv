// Förbindelsen mellan spelarna när de spelar via internet.
// Allt krypteras i telefonen. Inbjudningskoden står efter # i länken och skickas aldrig till
// servern. Ur koden räknas både krypteringsnyckeln och ett rumsnummer fram, och servern får
// bara rumsnumret. Det går inte att räkna baklänges till koden.

const ADRESS = ''; // wss://giv.<ditt namn>.workers.dev
const lokalt = ['localhost', '127.0.0.1'].includes(location.hostname);
export const SERVER = (lokalt && localStorage.getItem('giv-server')) || ADRESS;

const TECKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const slump = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = x => btoa(String.fromCharCode(...x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const nyttRum = () => ({ kod: [...slump(12)].map(x => TECKEN[x % 32]).join('') });
export const nyToken = () => b64(slump(24));
export const visaKod = kod => kod.match(/.{4}/g).join('-');
export const lasKod = text => { const k = text.toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-HJ-NP-Z2-9]{12}$/.test(k) ? { kod: k } : null; };
export const lank = r => `${location.origin}${location.pathname}#bord=${r.kod}`;
export const lasLank = hash => hash.startsWith('#bord=') ? lasKod(hash.slice(6)) : null;

async function harled(kod) {
  const e = x => new TextEncoder().encode(x);
  const bas = await crypto.subtle.importKey('raw', e(kod), 'PBKDF2', false, ['deriveBits']);
  const x = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e('giv-poker-v1'), iterations: 300000 }, bas, 256));
  return { nyckel: await crypto.subtle.importKey('raw', x.slice(0, 16), 'AES-GCM', false, ['encrypt', 'decrypt']), rum: [...x.slice(16, 24)].map(y => TECKEN[y % 32]).join('') };
}

// Händelser: 'uppe' (ansluten), 'nere', 'stopp' {kod}, 'in' och 'ut' {roll, id}, 'm' {fran, m}
export class Kanal extends EventTarget {
  constructor({ kod, token, roll }) {
    super();
    Object.assign(this, { token, roll, id: null, uppe: false, stangd: false, forsok: 0 });
    this.ut = Promise.resolve(); this.inn = Promise.resolve();
    this.syns = () => { if (document.visibilityState === 'visible') this.kolla(); };
    document.addEventListener('visibilitychange', this.syns);
    addEventListener('online', this.syns);
    this.puls = setInterval(() => this.kolla(), 15000);
    harled(kod).then(x => { Object.assign(this, x); this.anslut(); });
  }
  sag(typ, detail) { if (!this.stangd) this.dispatchEvent(new CustomEvent(typ, { detail })); }
  anslut() {
    if (this.stangd || !this.rum) return;
    clearTimeout(this.nasta);
    const ws = this.ws = new WebSocket(`${SERVER}/rum/${this.rum}`);
    const tid = setTimeout(() => ws.close(), 10000);
    ws.onopen = () => ws.send(JSON.stringify({ roll: this.roll, token: this.token }));
    ws.onmessage = e => {
      if (ws !== this.ws) return;
      this.svar = Date.now();
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.h === 'valkommen') { clearTimeout(tid); this.id = m.id; this.uppe = true; this.forsok = 0; this.sag('uppe', m); }
      else if (m.h) this.sag(m.h, m);
      else if (m.d) this.inn = this.inn.then(async () => { const x = await this.las(m.fran, m.d); if (x) this.sag('m', { fran: m.fran, m: x }); });
    };
    ws.onclose = e => {
      clearTimeout(tid);
      if (ws !== this.ws || this.stangd) return;
      const var_uppe = this.uppe;
      this.uppe = false;
      // 4001: samma spelare öppnade bordet på nytt. 4003–4005: bordet går inte att använda.
      if ([4001, 4003, 4004, 4005].includes(e.code)) { this.sag('stopp', { kod: e.code }); return this.stang(); }
      if (var_uppe || !this.forsok) this.sag('nere');
      this.nasta = setTimeout(() => this.anslut(), Math.min(8000, 400 * 2 ** this.forsok++));
    };
  }
  // Telefoner stänger av nätet i bakgrunden utan att säga till, så svaret kontrolleras.
  kolla() {
    if (this.stangd || !this.ws) return;
    if (this.ws.readyState > 1) return this.anslut();
    if (this.ws.readyState !== 1 || !this.uppe) return;
    const ws = this.ws, skickat = Date.now();
    ws.send('ping');
    setTimeout(() => {
      if (ws !== this.ws || this.stangd || (this.svar || 0) >= skickat) return;
      ws.onclose = null; ws.close();
      this.uppe = false; this.sag('nere'); this.anslut();
    }, 4000);
  }
  async las(fran, d) {
    try {
      const x = unb64(d), klart = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.slice(0, 12), additionalData: this.markning(fran, this.roll === 'vard' ? 'vard' : this.id) }, this.nyckel, x.slice(12));
      return JSON.parse(new TextDecoder().decode(klart));
    } catch { return null; }
  }
  markning(fran, till) { return new TextEncoder().encode(`${this.rum} ${fran}>${till}`); }
  skicka(m, till = 'vard') {
    const text = new TextEncoder().encode(JSON.stringify(m));
    this.ut = this.ut.then(async () => {
      if (!this.uppe) return;
      const iv = slump(12), fran = this.roll === 'vard' ? 'vard' : this.id;
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: this.markning(fran, till) }, this.nyckel, text));
      const allt = new Uint8Array(12 + c.length);
      allt.set(iv); allt.set(c, 12);
      if (this.uppe && this.ws.readyState === 1) this.ws.send(JSON.stringify({ till, d: b64(allt) }));
    }).catch(() => {});
  }
  stang() {
    this.stangd = true; this.uppe = false;
    clearInterval(this.puls); clearTimeout(this.nasta);
    document.removeEventListener('visibilitychange', this.syns); removeEventListener('online', this.syns);
    this.ut.finally(() => { try { this.ws?.close(1000); } catch { /* redan stängd */ } });
  }
}
