// Kopplar ihop två enheter direkt (WebRTC) utan server.
// Värden visar en QR-kod med sin anslutningsinfo, gästen svarar med en egen.

const PREFIX = 'GIV1';

const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const line = (sdp, key) => {
  const hit = sdp.split(/\r?\n/).find(l => l.startsWith('a=' + key + ':'));
  return hit ? hit.slice(key.length + 3).trim() : '';
};

// Plockar ut det lilla som behövs ur en SDP, så att QR-koden blir lätt att skanna.
export function pack(kind, sdp, ref = '') {
  const fp = line(sdp, 'fingerprint').split(' ')[1].split(':').map(h => parseInt(h, 16));
  const seen = new Set();
  const cands = sdp.split(/\r?\n/).filter(l => l.startsWith('a=candidate:')).map(l => l.slice(12).split(' '))
    .filter(p => p[2].toLowerCase() === 'udp' && p[7] === 'host')
    .map(p => p[4] + ',' + p[5])
    .filter(c => !seen.has(c) && seen.add(c)).slice(0, 6);
  return [PREFIX + kind, ref, line(sdp, 'mid'), line(sdp, 'ice-ufrag'), line(sdp, 'ice-pwd'), b64(fp), cands.join(';')].join('~');
}

export function unpack(text) {
  const p = text.split('~');
  if (p.length !== 7 || !p[0].startsWith(PREFIX)) return null;
  const [head, ref, mid, ufrag, pwd, fp, cands] = p;
  const ok = /^[\w+/-]+$/;
  if (!ok.test(mid) || !/^[\w+/-]{4,256}$/.test(ufrag) || !/^[\w+/-]{22,256}$/.test(pwd)) return null;
  let bytes;
  try { bytes = unb64(fp); } catch { return null; }
  if (bytes.length !== 32) return null;
  const list = cands ? cands.split(';').map(c => c.split(',')) : [];
  if (list.some(([a, port]) => !/^[\w.:-]+$/.test(a) || !/^\d{1,5}$/.test(port))) return null;
  const kind = head.slice(PREFIX.length);
  const sdp = [
    'v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE ' + mid,
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd, 'a=ice-options:trickle',
    'a=fingerprint:sha-256 ' + [...bytes].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':'),
    'a=setup:' + (kind === 'V' ? 'actpass' : 'active'), 'a=mid:' + mid,
    'a=sctp-port:5000', 'a=max-message-size:262144', ''
  ].join('\r\n');
  const candidates = list.map(([a, port], i) => ({
    candidate: `candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${a} ${port} typ host`, sdpMid: mid, sdpMLineIndex: 0
  }));
  return { kind, ref, ufrag, sdp, candidates };
}

function gathered(pc) {
  return new Promise(done => {
    const check = () => pc.iceGatheringState === 'complete' && done();
    pc.addEventListener('icegatheringstatechange', check);
    setTimeout(done, 3000);
    check();
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Lägger till motpartens adresser om och om igen tills det är anslutet. Gästen
// börjar försöka långt innan värden har skannat svaret, och webbläsaren ger annars upp.
async function keepTrying(link, candidates) {
  while (!link.open && !link.closed) {
    for (const c of candidates) {
      try { await link.pc.addIceCandidate(c); } catch { /* t.ex. en .local-adress som inte går att slå upp */ }
    }
    await sleep(2500);
  }
}

class Link extends EventTarget {
  constructor() {
    super();
    this.pc = new RTCPeerConnection({ iceServers: [] });
    this.open = false;
    this.closed = false;
    this.pc.addEventListener('connectionstatechange', () => {
      const s = this.pc.connectionState;
      if (this.open && (s === 'failed' || s === 'disconnected')) this.emit('tapp', s);
      if (this.open && s === 'connected') this.emit('åter');
    });
  }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  use(channel) {
    this.channel = channel;
    channel.onopen = () => { this.open = true; this.emit('öppen'); };
    channel.onclose = () => { if (!this.closed) this.emit('stängd'); };
    channel.onmessage = e => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'ping') return this.send({ t: 'pong', n: m.n });
      if (m.t === 'pong') { const w = this.waiting?.get(m.n); if (w) { this.waiting.delete(m.n); w(performance.now()); } return; }
      this.emit('meddelande', m);
    };
  }
  send(m) { if (this.channel?.readyState === 'open') this.channel.send(JSON.stringify(m)); }
  async ping() {
    this.waiting ??= new Map();
    const n = (this.count = (this.count || 0) + 1), start = performance.now();
    const back = new Promise(r => this.waiting.set(n, r));
    this.send({ t: 'ping', n });
    const end = await Promise.race([back, sleep(3000).then(() => null)]);
    return end === null ? null : end - start;
  }
  // Vilken väg trafiken tar, utan att visa hela adresser.
  async route() {
    const stats = await this.pc.getStats();
    let pair;
    stats.forEach(s => { if (s.type === 'transport' && s.selectedCandidatePairId) pair = stats.get(s.selectedCandidatePairId); });
    if (!pair) stats.forEach(s => { if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s; });
    if (!pair) return 'okänd';
    const show = id => { const c = stats.get(id); return c ? addressKind(c.address || c.ip || '') + ' (' + c.candidateType + ')' : 'okänd'; };
    return show(pair.localCandidateId) + ' till ' + show(pair.remoteCandidateId);
  }
  close() { this.closed = true; try { this.pc.close(); } catch { /* redan stängd */ } }
}

export function addressKind(a) {
  if (!a) return 'dold adress';
  if (a.endsWith('.local')) return 'dold adress';
  if (a.includes(':')) return /^fe[89ab]/i.test(a) ? 'IPv6 länk' : /^f[cd]/i.test(a) ? 'IPv6 lokal' : 'IPv6';
  if (a.startsWith('172.20.10.')) return 'surfzon';
  if (a.startsWith('10.2.0.')) return 'troligen Proton VPN (10.2.0.x)';
  if (a.startsWith('192.0.0.')) return 'surfzon 192.0.0.x';
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)) return 'lokalt nät ' + a.split('.')[0] + '.x';
  return 'IPv4';
}

export async function host() {
  const link = new Link();
  link.use(link.pc.createDataChannel('giv', { ordered: true }));
  await link.pc.setLocalDescription(await link.pc.createOffer());
  await gathered(link.pc);
  const sdp = link.pc.localDescription.sdp;
  link.invite = pack('V', sdp);
  link.ref = line(sdp, 'ice-ufrag');
  link.addresses = unpack(link.invite).candidates.map(c => addressKind(c.candidate.split(' ')[4]));
  link.accept = async text => {
    const a = unpack(text);
    if (!a || a.kind !== 'G') return 'fel kod';
    if (a.ref !== link.ref) return 'gammal kod';
    link.theirs = a.candidates.map(c => addressKind(c.candidate.split(' ')[4]));
    await link.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp });
    keepTrying(link, a.candidates);
    return 'ok';
  };
  return link;
}

export async function join(text) {
  const o = unpack(text);
  if (!o || o.kind !== 'V') return null;
  const link = new Link();
  link.pc.addEventListener('datachannel', e => link.use(e.channel));
  await link.pc.setRemoteDescription({ type: 'offer', sdp: o.sdp });
  await link.pc.setLocalDescription(await link.pc.createAnswer());
  await gathered(link.pc);
  link.theirs = o.candidates.map(c => addressKind(c.candidate.split(' ')[4]));
  link.answer = pack('G', link.pc.localDescription.sdp, o.ufrag);
  link.addresses = unpack(link.answer).candidates.map(c => addressKind(c.candidate.split(' ')[4]));
  keepTrying(link, o.candidates);
  return link;
}
