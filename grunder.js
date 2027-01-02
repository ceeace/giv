// Hjälpavsnittet "Så spelar du". Varje kapitel är en fråga med korta stycken.
// Typer: text, steg (numrerat), ord (ord och förklaring), kort (en rad kort, ljusa = räknas).
export const KAPITEL = [
  { id: 'mal', fraga: 'Vad går spelet ut på?', innehall: [
    { text: 'Du vill vinna marker. Alla satsar i en gemensam pott, och varje giv har en vinnare som får den.' },
    { text: 'Man vinner på två sätt: genom att ha bäst kort när korten visas, eller genom att vara ensam kvar när alla andra har lagt sig.' }
  ] },
  { id: 'rundor', fraga: 'Hur går en giv till?', innehall: [
    { text: 'Korten kommer i fyra omgångar. Efter varje omgång får alla som är kvar satsa.' },
    { steg: ['Alla får två egna kort. Första satsningsrundan.', 'Tre gemensamma kort läggs upp. Det kallas floppen. Andra rundan.', 'Ett fjärde kort läggs upp, turn. Tredje rundan.', 'Ett femte kort läggs upp, river. Sista rundan.', 'De som är kvar visar korten, och bäst hand vinner.'] },
    { text: 'Lägger sig alla utom en slutar given direkt, och då behöver vinnaren inte visa sina kort.' }
  ] },
  { id: 'morkar', fraga: 'Vad är mörkar, och vad betyder D?', innehall: [
    { text: 'Mörkar är satsningar som två spelare måste lägga innan de har sett sina kort. De gör att det alltid finns något att spela om. I Giv är den lilla mörken 10 och den stora 20.' },
    { text: 'Brickan med D visar vem som delar ut. Den flyttas ett steg efter varje giv, så alla turas om att betala mörkarna.' },
    { ord: [['Tre eller fyra spelare', 'De två närmast efter D betalar mörkarna. Efter floppen börjar den som sitter närmast efter D, så D får agera sist. Det är en fördel.'], ['Två spelare', 'D betalar den lilla mörken och börjar före floppen. Sedan är det den andra som börjar.']] }
  ] },
  { id: 'val', fraga: 'Vad kan jag göra på min tur?', innehall: [
    { text: 'Det beror på om någon har satsat i den här rundan.' },
    { ord: [
      ['Passa', 'Du satsar inget men är kvar. Går bara när du inte har något att betala.'],
      ['Satsa', 'Du är först med att lägga i marker. De andra måste betala lika mycket, höja eller lägga sig.'],
      ['Syna', 'Du betalar det som saknas för att ha satsat lika mycket som den som har satsat mest.'],
      ['Höj', 'Du satsar mer än den förra. Då måste de andra svara igen.'],
      ['Lägg dig', 'Du ger upp given. Du förlorar det du redan har lagt i, men inget mer.']
    ] },
    { text: 'När det står ”Höj till 60” är 60 hela din insats i rundan. Har du redan lagt 20 betalar du alltså 40 till.' }
  ] },
  { id: 'runda', fraga: 'När är en satsningsrunda slut?', innehall: [
    { text: 'När alla som är kvar har fått agera och har satsat lika mycket, eller när alla har passat.' },
    { text: 'Därför kan turen komma tillbaka till dig. Höjer någon efter dig måste du svara igen: syna, höja eller lägga dig.' }
  ] },
  { id: 'vinner', fraga: 'Hur avgörs vem som har bäst hand?', innehall: [
    { text: 'Du har sju kort att välja på: dina två och de fem på bordet. De fem bästa räknas, och Giv väljer dem åt dig.' },
    { kort: [['Dina kort', 'Ah 7h', 'Ah 7h'], ['På bordet', '7k Kh 4h 2h 9s', 'Kh 4h 2h']], under: 'Fem hjärter ger färg. Paret i sjuor räknas inte, eftersom färg är bättre.' },
    { text: 'Det spelar ingen roll om korten är dina eller bordets. Du kan använda båda dina, ett eller inget av dem.' }
  ], lista: true },
  { id: 'lika', fraga: 'Vad händer om två har samma hand?', innehall: [
    { text: 'Först jämförs det som bildar handen. Ett par kungar slår till exempel ett par nior. Är paren lika avgör de högsta korten vid sidan av. De kallas sidokort.' },
    { kort: [['På bordet', 'Kh Js 8s 4r 2k', 'Kh Js 8s'], ['Du', 'Ks 9h', 'Ks 9h'], ['Ester', 'Kr 5k', 'Kr']], under: 'Båda har ett par kungar och en knekt. Ditt nästa kort är en nia, Esters är en åtta, så du vinner.' },
    { text: 'Är alla fem korten lika höga delas potten. Spader, hjärter, ruter och klöver är lika mycket värda.' }
  ] },
  { id: 'allt', fraga: 'Vad händer om jag satsar allt?', innehall: [
    { text: 'Då är du kvar tills given är slut utan att behöva betala mer. Du kan aldrig förlora mer än du har framför dig.' },
    { text: 'Du kan bara vinna lika mycket från var och en som du själv har lagt i. Satsar de andra mer gör de upp om resten i en egen pott, en sidopott.' },
    { ord: [['Exempel', 'Du satsar dina sista 100, och två andra satsar 300 var. Du spelar om 300: 100 från var och en av er. De andra spelar dessutom om 400 utan dig.']] }
  ] },
  { id: 'pris', fraga: 'Hur vet jag om det är värt att syna?', innehall: [
    { text: 'Jämför vad det kostar med vad du kan vinna.' },
    { ord: [['Exempel', 'Potten är 60 och det kostar 20 att syna. Då blir potten 80, och dina 20 är en fjärdedel av den. Vinner du oftare än 1 gång av 4 lönar det sig i längden.']] },
    { text: 'Ju mindre du behöver betala jämfört med potten, desto sämre kort räcker det med. Giv räknar åt dig, men tipsen är uppskattningar. Du kan göra rätt och ändå förlora given.' }
  ] },
  { id: 'start', fraga: 'Vilka startkort är bra?', innehall: [
    { ord: [['Starka', 'Höga par, som ess, kungar och damer. Även ess och kung.'], ['Lovande', 'Mindre par, två höga kort eller kort i samma färg som ligger bredvid varandra.'], ['Svaga', 'Låga kort som varken är ett par, har samma färg eller ligger nära varandra.']] },
    { text: 'Ju fler ni är, desto bättre kort behövs, för det räcker att en av de andra har något bra. Att lägga sig ofta är inte fegt, det är så man sparar marker.' }
  ] },
  { id: 'bluff', fraga: 'Vad är en bluff?', innehall: [
    { text: 'Att satsa som om du hade bra kort, så att de andra lägger sig. Det fungerar eftersom du vinner potten om ingen synar.' },
    { text: 'Bluffa hellre mot en spelare än mot flera, och inte mot någon som synar allt. Gissar du fel kostar det, så vänta gärna med bluffarna tills du känner dig säker på resten.' }
  ] },
  { id: 'hjalp', fraga: 'Vad betyder tecknen i tipsen?', innehall: [
    { ord: [
      ['Staplarna', 'Hur högt din hand ligger i listan över pokerhänder, från 1 till 10. Redan ett par kan räcka för att vinna när ni är två.'],
      ['Prickarna', 'Hur ofta du vinner. Tre av fem ifyllda betyder ungefär sex gånger av tio.'],
      ['Mätaren', 'Den vita delen är din vinstchans och strecket är priset. Når det vita förbi strecket lönar det sig att syna.'],
      ['Ljus ram runt korten', 'De kort som bildar din hand just nu.'],
      ['Ljus knapp', 'Draget som Giv föreslår. Du väljer själv.']
    ] },
    { text: 'Hur mycket hjälp du får beror på skillnaden mellan din nivå och motståndarens.' }
  ] }
];
