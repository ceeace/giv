// Gör om beräkningen till hjälp på den nivå spelaren har valt.
import { beskriv, FLERTAL, ENTAL, valor, farg, GATOR } from './motor.js';
import { startStyrka, dragkort } from './ai.js';

// Hur mycket hjälp: skillnaden mellan motståndarens nivå och din egen.
export function hjalplage(jag, mot) {
  const gap = mot - jag;
  if (gap >= 2) return 'full';
  if (gap === 1) return 'viktigt';
  return jag === 0 && gap === 0 ? 'regler' : 'av';
}
export const HJALPTEXT = {
  full: ['Du får hjälp i varje drag', 'Giv visar vad du har, vad det kostar och vad som är ett bra drag.'],
  viktigt: ['Du får hjälp när det gäller', 'Giv säger till vid svåra val och när du är på väg att göra ett misstag.'],
  regler: ['Giv förklarar läget', 'Du ser vad du har och vad det kostar, men väljer drag själv. Tryck på frågetecknet för mer.'],
  av: ['Inga automatiska tips', 'Hjälpen finns bakom frågetecknet när du vill ha den.']
};

export const tal = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const avTio = x => Math.max(0, Math.min(10, Math.round(x * 10)));
const avFem = x => Math.max(1, Math.min(5, Math.round(x * 5)));
const ganger = x => { const n = avTio(x); return n === 0 ? 'nästan aldrig' : n === 10 ? 'nästan alltid' : `ungefär ${n} ${n === 1 ? 'gång' : 'gånger'} av 10`; };
const procent = x => Math.round(x * 100) + '\u00a0%';

export function starthand([a, b]) {
  const h = Math.max(valor(a), valor(b)), l = Math.min(valor(a), valor(b)), par = h === l, samma = farg(a) === farg(b);
  const p = startStyrka(a, b);
  const betyg = p < 0.06 ? 'mycket stark start' : p < 0.17 ? 'stark start' : p < 0.42 ? 'okej start' : p < 0.67 ? 'ganska svag start' : 'svag start';
  const namn = par ? 'Ett par ' + FLERTAL[h] : `${ENTAL[h][0].toUpperCase() + ENTAL[h].slice(1)} och ${ENTAL[l]}`;
  let varfor;
  if (par) varfor = 'Du har redan ett par innan några kort har lagts på bordet.';
  else if (samma && h - l === 1) varfor = 'Korten har samma färg och ligger bredvid varandra, så de kan bli både färg och stege.';
  else if (samma) varfor = 'Korten har samma färg, så de kan bli en färg.';
  else if (h - l === 1) varfor = 'Korten ligger bredvid varandra, så de kan bli en stege.';
  else if (h >= 10 && l >= 8) varfor = 'Två höga kort ger ofta ett bra par.';
  else if (h === 12) varfor = 'Esset är högst, men det andra kortet hjälper inte så mycket.';
  else varfor = 'Korten passar inte så bra ihop.';
  return { namn, betyg, varfor, p };
}

export function lage(v) {
  if (v.gata === 0) { const s = starthand(v.kort); return { namn: s.namn, plats: valor(v.kort[0]) === valor(v.kort[1]) ? 2 : 1, start: s, lysKort: v.kort, drag: null }; }
  const hand = beskriv([...v.kort, ...v.bord]);
  const bordet = v.bord.length >= 5 ? beskriv(v.bord) : null;
  // Är det bara bordets kort som ger handen har alla andra den också.
  const delad = hand.typ > 0 && hand.karna.every(k => v.bord.includes(k));
  const drag = dragkort(v.kort, v.bord);
  let lys = hand.typ > 0 ? hand.karna : [];
  if (drag && hand.typ < 2 && drag.farg >= 7) {
    const f = [0, 1, 2, 3].find(x => [...v.kort, ...v.bord].filter(k => farg(k) === x).length === 4);
    lys = [...v.kort, ...v.bord].filter(k => farg(k) === f);
  }
  return { namn: hand.namn, plats: hand.plats, hand, bordet, delad, drag, lysKort: lys };
}

const dragNamn = d => d.farg && d.stege ? 'färg eller stege' : d.farg ? 'färg' : 'stege';
export const verb = (typ, v, till) => typ === 'lägg' ? 'Lägg dig' : typ === 'syna' ? (v.attSyna ? 'Syna' : 'Passa')
  : (v.hogst === 0 ? 'Satsa ' : 'Höj till ') + tal(till);

function varforDrag(v, r, l) {
  const betala = tal(v.attSyna);
  if (r.typ === 'höj') {
    if (r.till >= v.max) return 'Du är troligen bäst, så satsa allt.';
    return v.gata === 0 ? `Starta offensivt: ${verb('höj', v, r.till).toLowerCase()}.` : `Du har troligen bäst hand. ${verb('höj', v, r.till)}, så växer potten.`;
  }
  if (r.typ === 'syna' && v.attSyna === 0) return v.gata === 3 ? 'Passa gratis och se vem som vinner.' : 'Det är gratis att passa, så gör det och se nästa kort.';
  if (r.typ === 'syna') return l.drag && r.eq < 0.5 ? `Det kostar ${betala}, och chansen är värd det. Syna.` : `Det kostar ${betala}, och det är handen värd. Syna.`;
  if (v.gata === 0 && v.hogst > v.stor) return `Någon har höjt, så nu kostar det ${betala}. Det är för dyrt för den här handen. Lägg dig.`;
  return `Det kostar ${betala}, och det är för dyrt för den här handen. Lägg dig.`;
}

// Själva tipset. forslag = om det rekommenderade draget ska visas.
export function tips(v, r, niva, forslag = true) {
  const l = lage(v), ut = { lys: l.lysKort, plats: l.plats, namn: l.namn, rek: forslag && niva < 2 ? r.typ : null };
  const flera = v.mot.length > 1;
  if (niva >= 2) {
    // Van och proffs: bara siffrorna.
    const delar = [`Vinstchans ${procent(r.eq)}`];
    if (l.drag) delar.push(`${l.drag.kort} kort ger ${dragNamn(l.drag)}`);
    return { ...ut, slag: 'matare', rubrik: l.namn, chans: r.eq, pris: r.pris, text: delar.join(', '), rek: null };
  }
  if (niva === 1) {
    let rubrik = l.namn, text;
    if (v.gata === 0) text = `En ${l.start.betyg}${flera ? ' mot ' + v.mot.length + ' spelare' : ''}.`;
    else if (l.drag && (l.hand.typ === 0 || (l.hand.typ === 1 && l.drag.kort >= 8))) { rubrik = l.drag.kort >= 8 ? `Nästan ${dragNamn(l.drag)}` : `Chans på ${dragNamn(l.drag)}`; text = `${l.drag.kort} kort hjälper dig, ungefär ${avFem(l.drag.chans) === 1 && l.drag.chans < 0.13 ? '1 på ' + Math.round(1 / l.drag.chans) : avFem(l.drag.chans) + ' på 5'} att nästa är ett av dem.`; }
    else if (l.delad) text = 'Den ligger på bordet, så alla har den.';
    else text = `Du vinner ${ganger(r.eq)}.`;
    return { ...ut, slag: 'prickar', rubrik, chans: r.eq, text: forslag ? text + ' ' + varforDrag(v, r, l) : text + (v.attSyna ? ` Det kostar ${tal(v.attSyna)} att vara med.` : '') };
  }
  // Helt ny: vad du har, vad det betyder, vad du kan göra.
  let rubrik, text;
  if (v.gata === 0) { rubrik = l.start.namn; text = `En ${l.start.betyg}. ${l.start.varfor}`; }
  else if (l.hand.typ === 0) { rubrik = 'Inget par än'; text = l.drag ? `Men ${l.drag.kort} av de kort som är kvar ger dig ${dragNamn(l.drag)}.` : 'Just nu räknas bara ditt högsta kort.'; }
  else if (l.delad) { rubrik = l.hand.namn; text = 'De korten ligger på bordet, så alla har dem. Då avgör de högsta korten vid sidan av.'; }
  else { rubrik = 'Du har ' + (l.hand.typ === 1 ? 'ett par ' + FLERTAL[l.hand.a] : l.hand.namn[0].toLowerCase() + l.hand.namn.slice(1)); text = `Du vinner ${ganger(r.eq)}${flera ? ' mot de andra' : ''}.`; if (l.drag && l.hand.typ < 3) text += ` Du kan också få ${dragNamn(l.drag)}.`; }
  return { ...ut, slag: 'staplar', rubrik, text: forslag ? text + ' ' + varforDrag(v, r, l) : text + (v.attSyna ? ` Det kostar ${tal(v.attSyna)} att vara med om potten på ${tal(v.pott)}.` : ' Det är gratis att passa.') };
}

// Ska tipset visas av sig självt när hjälpen bara kommer "när det gäller"?
export function gallerDet(v, r) {
  if (r.typ === 'höj' && r.eq > 0.68) return true;
  if (v.attSyna === 0) return false;
  return Math.abs(r.eq - r.pris) < 0.1 || v.attSyna >= v.marker * 0.2;
}

// Varning innan ett drag som ser ut att vara ett tydligt misstag.
export function misstag(v, r, drag) {
  if (drag.typ === 'lägg' && v.attSyna === 0) return 'Det är gratis att passa. Lägger du dig ger du upp given i onödan.';
  if (drag.typ === 'lägg' && r.eq > r.pris + 0.14) return `Du vinner ${ganger(r.eq)} med den här handen. Det kostar bara ${tal(v.attSyna)} att vara kvar i en pott på ${tal(v.pott)}.`;
  if (drag.typ === 'syna' && v.attSyna > v.stor && r.eq < r.pris - 0.08) return `Det här är dyrt. Du vinner ${ganger(r.eq)}, men behöver vinna oftare än så för att det ska löna sig att betala ${tal(v.attSyna)}.`;
  if (drag.typ === 'höj' && r.eq < 1 / (v.mot.length + 1) * 0.8 && drag.till - v.insats > v.marker * 0.25) return `Det är en stor satsning på en svag hand. Blir du synad vinner du ${ganger(r.eq)}.`;
  return null;
}

export function bedom(v, r, drag) {
  // Ungefär hur många marker draget kostade jämfört med förslaget.
  if (drag.typ === r.typ) return 0;
  if (drag.typ === 'lägg') return Math.max(0, r.eq * (v.pott + v.attSyna) - v.attSyna);
  if (r.typ === 'lägg') return Math.max(0, v.attSyna - r.eq * (v.pott + v.attSyna)) + (drag.typ === 'höj' ? (drag.till - v.insats - v.attSyna) * 0.3 : 0);
  if (r.typ === 'höj') return Math.max(0, (2 * r.eq - 1)) * (r.till - v.hogst) * 0.6;
  return Math.max(0, 0.5 - r.eq) * (drag.till - v.hogst);
}

export function genomgang(logg, giv) {
  const ut = { bra: null, ova: null };
  if (!logg.length) return ut;
  const nar = g => g === 0 ? 'före de första korten' : g === 1 ? 'efter de tre första korten' : g === 2 ? 'på fjärde kortet' : 'på sista kortet';
  const gjorde = x => x.drag.typ === 'lägg' ? 'lade dig' : x.drag.typ === 'syna' ? (x.v.attSyna ? 'synade ' + tal(x.v.attSyna) : 'passade') : (x.v.hogst === 0 ? 'satsade ' : 'höjde till ') + tal(x.drag.till);
  const bra = logg.filter(x => x.kostnad < 3).sort((a, b) => (b.v.attSyna + (b.drag.till || 0)) - (a.v.attSyna + (a.drag.till || 0)))[0];
  const ova = logg.filter(x => x.kostnad >= 8).sort((a, b) => b.kostnad - a.kostnad)[0];
  if (bra) {
    const d = bra.drag.typ, c = avTio(bra.r.eq);
    ut.bra = `Du ${gjorde(bra)} ${nar(bra.v.gata)}. ` + (d === 'lägg' ? `Handen vinner ${ganger(bra.r.eq)}, så du sparade marker.`
      : d === 'höj' ? `Du hade ungefär ${c} chanser av 10 att vinna, så det var rätt att få in mer i potten.`
      : bra.v.attSyna ? `Priset var bra jämfört med din chans, ungefär ${c} av 10.` : 'Det var gratis att se mer, så det var ett klokt val.');
  }
  if (ova) {
    const t = ova.r.typ;
    ut.ova = `Du ${gjorde(ova)} ${nar(ova.v.gata)}. ` + (t === 'höj' ? `Med ungefär ${avTio(ova.r.eq)} chanser av 10 kunde du ha ${ova.v.hogst ? 'höjt till' : 'satsat'} ${tal(ova.r.till)} och fått mer betalt.`
      : t === 'lägg' ? `Handen vinner ${ganger(ova.r.eq)}. Det var för lite för priset, så spara markerna där.`
      : ova.v.attSyna ? `Handen var värd att syna med. Den vinner ${ganger(ova.r.eq)}.` : 'Att passa hade varit gratis och tryggare.');
  } else if (logg.length) ut.ova = null;
  return ut;
}
