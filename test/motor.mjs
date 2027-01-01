import * as M from '../motor.js'; import * as A from '../ai.js';
let t=Date.now(); const c=Array(9).fill(0),h=[0,0,0,0,0];
for(h[0]=0;h[0]<48;h[0]++)for(h[1]=h[0]+1;h[1]<49;h[1]++)for(h[2]=h[1]+1;h[2]<50;h[2]++)for(h[3]=h[2]+1;h[3]<51;h[3]++)for(h[4]=h[3]+1;h[4]<52;h[4]++)c[M.poang(h)>>20]++;
const want=[1302540,1098240,123552,54912,10200,5108,3744,624,40];
console.log('5-korts',JSON.stringify(c)===JSON.stringify(want),c.join(),Date.now()-t,'ms');
// 7-kort: direkt värdering = bästa av 21
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
let bad=0;for(let i=0;i<20000;i++){const k=M.blanda(Math.random).slice(0,7);if(M.poang(k)!==M.beskriv(k).poang)bad++}console.log('7-kort fel',bad);
// slumpspel: marker bevaras, inga låsningar
let hands=0,side=0;for(let g=0;g<4000;g++){const n=2+(Math.random()*4|0);const b=M.nyttBord(Array.from({length:n},()=>({marker:20+10*(Math.random()*100|0)})));const tot=b.spelare.reduce((s,p)=>s+p.marker,0);
 for(let r=0;r<6&&b.spelare.filter(p=>p.marker>0).length>1;r++){M.nyGiv(b);let st=0;while(b.fas!=='klar'){if(++st>300)throw Error('låst');if(b.fas==='agera'){const m=M.mojligt(b);if(b.spelare[b.tur].marker<=0||b.spelare[b.tur].lagt)throw Error('fel tur');const x=Math.random();M.agera(b,x<.15?{typ:'lägg'}:x<.65?{typ:'syna'}:{typ:'höj',till:m.min+Math.random()*(m.max-m.min)*(Math.random()<.3?1:.2)})}else M.fortsatt(b);
  if(b.spelare.some(p=>p.marker<0))throw Error('neg')}
  hands++;if(b.resultat.potter.length>1)side++;if(b.spelare.reduce((s,p)=>s+p.marker,0)!==tot)throw Error('marker försvann')}}console.log('givar',hands,'med sidopotter',side,'ok');
// känd chans: AA mot en slumpad ~85 %, 72o ~35 %
const k=(v,f)=>v*4+f;console.log('AA',A.vinstchans([k(12,0),k(12,1)],[],[{andel:1,urval:1}],20000).toFixed(3),'72o',A.vinstchans([k(5,0),k(0,1)],[],[{andel:1,urval:1}],20000).toFixed(3),'99',A.vinstchans([k(7,0),k(7,1)],[],[{andel:1,urval:1}],20000).toFixed(3));
// sidopott för hand: A allt in 100 (bäst), B 300 (näst), C 300
{const b=M.nyttBord([{marker:100},{marker:300},{marker:500}]);const lek=Array.from({length:52},(_,i)=>i);
 // knapp=0, ordning 1,2,0,1,2,0
 const d=[k(11,0),k(10,0),k(12,0),k(11,1),k(10,1),k(12,1),/*bränn*/k(0,0),k(1,2),k(3,3),k(5,2),k(0,1),k(7,3),k(0,2),k(8,0)];
 M.nyGiv(b,Math.random,[...d].reverse());while(b.fas!=='klar'){if(b.fas==='agera')M.agera(b,{typ:'höj',till:9999});else M.fortsatt(b)}
 console.log('sidopott',b.spelare.map(p=>p.marker).join(),'väntat 300,400,200')}
// nivåer mot varandra
function duell(a,b2,N,f){let sum=0;for(let i=0;i<N;i++){const b=M.nyttBord([{niva:a},{niva:b2}]);b.knapp=i%2;M.nyGiv(b);while(b.fas!=='klar'){if(b.fas==='agera'){const v=A.vy(b,b.tur);let d;if(b.tur===0&&f&&Math.random()<f){const r=A.rad(v,{varv:300});d=r}else d=A.valj(v,b.spelare[b.tur].niva);M.agera(b,d)}else M.fortsatt(b)}sum+=b.spelare[0].marker-1000}return (sum/N/20*100).toFixed(0)}
const N=+process.argv[2]||4000;t=Date.now();
for(const [a,b] of [[1,0],[2,1],[3,2],[2,0],[3,0]])console.log(`nivå ${a} mot ${b}:`,duell(a,b,N),'storamörkar/100');
console.log('helt ny mot van utan hjälp',duell(0,2,N),' med hjälp 80 %',duell(0,2,N,.8),' alltid',duell(0,2,N,1),Date.now()-t,'ms');
