// Skickar krypterade meddelanden mellan spelarna vid ett bord.
// Servern kan inte läsa innehållet: nyckeln finns bara i länken som spelarna delar.
import { DurableObject } from 'cloudflare:workers';

const TILLATNA = ['https://ceeace.github.io'];
const LOKALT = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const KOD = /^[A-HJ-NP-Z2-9]{8}$/;
const MAX_GASTER = 3, MAX_STORLEK = 16384, DYGN = 24 * 60 * 60 * 1000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const kod = url.pathname.match(/^\/rum\/([^/]+)$/)?.[1];
    if (!kod) return new Response('Giv är igång.', { status: url.pathname === '/' ? 200 : 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const fran = request.headers.get('Origin') || '';
    if (!TILLATNA.includes(fran) && !LOKALT.test(fran)) return new Response('Inte tillåtet', { status: 403 });
    if (!KOD.test(kod)) return new Response('Fel kod', { status: 400 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket krävs', { status: 426 });
    return env.RUM.get(env.RUM.idFromName(kod)).fetch(request);
  }
};

async function kortId(token) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return [...h.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const sand = (ws, m) => { try { ws.send(JSON.stringify(m)); } catch { /* på väg att stängas */ } };

export class Rum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.takt = new Map();
  }
  inne() { return this.ctx.getWebSockets().map(ws => ({ ws, a: ws.deserializeAttachment() })).filter(x => x.a && !x.a.ersatt); }

  async fetch() {
    if (this.ctx.getWebSockets().length >= 12) return new Response('Fullt', { status: 429 });
    const [klient, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: klient });
  }

  async webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX_STORLEK) return ws.close(4000, 'fel format');
    const nu = Date.now(), t = this.takt.get(ws) || { start: nu, antal: 0 };
    if (nu - t.start > 5000) { t.start = nu; t.antal = 0; }
    t.antal++; this.takt.set(ws, t);
    if (t.antal > 100) return ws.close(4008, 'för många meddelanden');
    let m;
    try { m = JSON.parse(text); } catch { return ws.close(4000, 'fel format'); }
    const jag = ws.deserializeAttachment();
    if (!jag) return this.slappIn(ws, m);
    if (jag.ersatt || typeof m?.d !== 'string') return;
    // Gäster når bara värden. Värden når en gäst i taget.
    const mal = this.inne().find(x => jag.roll === 'gast' ? x.a.roll === 'vard' : x.a.roll === 'gast' && x.a.id === m.till);
    if (mal) sand(mal.ws, { fran: jag.roll === 'vard' ? 'vard' : jag.id, d: m.d });
  }

  async slappIn(ws, m) {
    if (!['vard', 'gast'].includes(m?.roll) || typeof m.token !== 'string' || !/^[\w-]{20,64}$/.test(m.token)) return ws.close(4000, 'fel format');
    const id = await kortId(m.token), vard = await this.ctx.storage.get('vard');
    if (m.roll === 'vard') {
      if (vard && vard !== id) return ws.close(4003, 'upptaget');
      if (!vard) await this.ctx.storage.put('vard', id);
      await this.ctx.storage.setAlarm(Date.now() + DYGN);
    } else {
      if (!vard) return ws.close(4004, 'bordet finns inte');
      if (new Set(this.inne().filter(x => x.a.roll === 'gast' && x.a.id !== id).map(x => x.a.id)).size >= MAX_GASTER) return ws.close(4005, 'fullt');
    }
    for (const x of this.inne()) if (x.a.id === id && x.a.roll === m.roll) { x.ws.serializeAttachment({ ...x.a, ersatt: true }); x.ws.close(4001, 'ersatt'); }
    const andra = this.inne();
    ws.serializeAttachment({ id, roll: m.roll });
    sand(ws, { h: 'valkommen', id, vard: andra.some(x => x.a.roll === 'vard'), gaster: m.roll === 'vard' ? andra.filter(x => x.a.roll === 'gast').map(x => x.a.id) : undefined });
    this.beratta(ws, { roll: m.roll, id }, 'in');
  }
  // Gästerna får bara veta om värden är på plats.
  beratta(fran, vem, h) {
    for (const x of this.inne()) if (x.ws !== fran && (vem.roll === 'vard' ? x.a.roll === 'gast' : x.a.roll === 'vard')) sand(x.ws, { h, roll: vem.roll, id: vem.id });
  }
  gick(ws) {
    this.takt.delete(ws);
    const a = ws.deserializeAttachment();
    if (a && !a.ersatt && !this.inne().some(x => x.ws !== ws && x.a.id === a.id && x.a.roll === a.roll)) this.beratta(ws, a, 'ut');
  }
  webSocketClose(ws) { this.gick(ws); try { ws.close(1000); } catch { /* redan stängd */ } }
  webSocketError(ws) { this.gick(ws); }
  async alarm() {
    if (this.inne().some(x => x.a.roll === 'vard')) return this.ctx.storage.setAlarm(Date.now() + DYGN);
    for (const ws of this.ctx.getWebSockets()) ws.close(4004, 'bordet finns inte');
    await this.ctx.storage.deleteAll();
  }
}
