# Giv

Kortspel och brädspel för telefonen där hjälpen anpassar sig efter spelarens nivå. Fungerar utan internet.

**Gemensamt**

- `app.js` – spelväljaren
- `gemensamt.js` – kort, ansikten, minne och byte av skärm
- `bilder.js`, `brickor.js` – ritade kort, bord och mahjongbrickor
- `solo.js` – klocka, regelruta och slutskärm för patienserna
- `index.html`, `spel.css`, `sw.js`

**Texas Hold'em** (mot AI eller vänner)

- `motor.js` – reglerna, `ai.js` – AI:n och det rekommenderade draget, `tips.js` – hjälpen
- `intro.js` – två guidade givar, `grunder.js` – Så spelar du
- `holdem.js` – bordet
- `nat.js` – spel med vänner via internet, krypterat i telefonen
- `server/` – liten Cloudflare Worker som skickar de krypterade meddelandena vidare
- `koppling/` – test för att koppla ihop två enheter direkt, utan konto och server

**Klondike**

- `klondike.js` – reglerna och förslagen, `givar.js` – givar som går att lösa, `klondike-bord.js` – bordet

**Mahjong** (patiens, para ihop lika brickor)

- `mahjong.js` – brädena och reglerna, `mahjong-bord.js` – bordet

**Crazy Eights, Chicago och Backgammon** (mot AI eller vänner)

- `sallskap.js` – turordning, sparning, inbjudan och vänspel för de tre spelen
- `crazy.js`, `chicago.js`, `backgammon.js` – regler, AI och råd
- `kortbord.js` – bordet för Crazy Eights och Chicago, `brade.js` – brädet för Backgammon

Testerna körs med `node test/motor.mjs`, `node test/patiens.mjs` och `node test/bord.mjs`. Nya filer ska också in i listan i `sw.js`.

Inget byggsteg. Starta lokalt med `python3 -m http.server` och öppna `http://localhost:8000`.

Använder [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) och typsnittet Familjen Grotesk (OFL).
