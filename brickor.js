// Ritar mahjongbrickorna. Allt är tecknat för Giv.
const RADER = { 1: [1], 2: [1, 1], 3: [1, 1, 1], 4: [2, 2], 5: [2, 1, 2], 6: [2, 2, 2], 7: [3, 1, 3], 8: [3, 2, 3], 9: [3, 3, 3] };
const KINA = '一二三四五六七八九', G = '#1C6B48', R = '#C2392B', B = '#1F3F8F', YTA = '#FFFDF4';
const HEDER = { ost: ['東', B, 'östan'], syd: ['南', B, 'sunnan'], vast: ['西', B, 'västan'], nord: ['北', B, 'nordan'], rod: ['中', R, 'röd drake'], gron: ['發', G, 'grön drake'], vit: ['', B, 'vit drake'] };
const ORD = ['', 'ettor', 'tvåor', 'treor', 'fyror', 'femmor', 'sexor', 'sjuor', 'åttor', 'nior'];
const SORT = { b: 'bambu', c: 'cirklar', t: 'tecken' };
export const namn = t => HEDER[t]?.[2] ?? `${SORT[t[0]]} ${t[1]}`;
const DRAKE = { rod: 'röda', gron: 'gröna', vit: 'vita' };
export const parnamn = t => DRAKE[t] ? `de två ${DRAKE[t]} drakarna` : HEDER[t] ? 'de två brickorna med ' + HEDER[t][2] : `de två ${ORD[t[1]]}na i ${SORT[t[0]]}`;

const text = (y, sz, c, z) => `<text x="23" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="700" fill="${c}" font-family="'PingFang SC','Hiragino Sans','Noto Sans CJK SC','Noto Sans SC',sans-serif">${z}</text>`;
function motiv(t) {
  const h = HEDER[t];
  if (h) return h[0] ? text(43, 31, h[1], h[0]) : `<rect x="10" y="13" width="26" height="36" rx="3" fill="none" stroke="${B}" stroke-width="3.5"/><rect x="15.5" y="18.5" width="15" height="25" rx="1.5" fill="none" stroke="${B}" stroke-width="1.5"/>`;
  const n = +t[1], siffra = `<text x="4" y="13" font-size="12.5" font-weight="700" fill="#12294A">${n}</text>`;
  if (t[0] === 't') return text(31, 19, B, KINA[n - 1]) + text(53, 19, R, '萬') + siffra;
  const rader = RADER[n], dy = Math.min(18, 42 / rader.length);
  let ut = '';
  rader.forEach((antal, a) => {
    const y = 35.5 + (a - (rader.length - 1) / 2) * dy;
    for (let b = 0; b < antal; b++) {
      const x = 23 + (b - (antal - 1) / 2) * (antal === 3 ? 11.5 : 15), c = antal === 1 && rader.length > 1 ? R : t[0] === 'b' ? G : B;
      if (t[0] === 'b') ut += `<rect x="${x - 2.7}" y="${y - dy * 0.43}" width="5.4" height="${dy * 0.86}" rx="2.7" fill="${c}"/><path d="M${x - 2.7} ${y}h5.4" stroke="${YTA}" stroke-width="1.4"/>`;
      else { const r = n === 1 ? 12 : antal === 3 ? 5 : 6.3; ut += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="${YTA}"/>`; }
    }
  });
  return ut + siffra;
}
// Motivet på en bricka. Kanten och skuggan ritas av stilmallen.
export const brickbild = t => `<svg viewBox="0 0 46 61" aria-hidden="true">${motiv(t)}</svg>`;
// En hel bricka i en större teckning.
export const bricka = (t, x, y, w, v = 0) => `<g transform="translate(${x} ${y}) rotate(${v} ${w / 2} ${w * 0.66}) scale(${w / 46})"><rect x="4" y="5" width="46" height="61" rx="6" fill="#0E2F22"/><rect x="3" y="4" width="46" height="61" rx="6" fill="#3C8F68"/><rect width="46" height="61" rx="6" fill="${YTA}" stroke="#B9B08F"/>${motiv(t)}</g>`;
