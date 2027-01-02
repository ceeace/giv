# Giv

Texas hold'em för telefonen där hjälpen anpassar sig efter spelarnas nivå. Spela mot en till tre AI-motståndare, även utan internet.

- `motor.js` – reglerna: kort, satsningar, sidopotter, vem som vinner
- `ai.js` – vinstchans, AI:ns drag och det rekommenderade draget
- `tips.js` – hjälpen på fyra nivåer, varningar och genomgång
- `intro.js` – introduktionen: två guidade givar
- `grunder.js` – hjälpavsnittet Så spelar du
- `spel.js`, `index.html`, `spel.css` – bordet
- `nat.js` – spel med vänner via internet, krypterat i telefonen
- `server/` – liten Cloudflare Worker som skickar de krypterade meddelandena vidare
- `koppling/` – test för att koppla ihop två enheter direkt, utan konto och server
- `test/motor.mjs` – kör med `node test/motor.mjs`

Inget byggsteg. Starta lokalt med `python3 -m http.server` och öppna `http://localhost:8000`.

Använder [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) och typsnittet Familjen Grotesk (OFL).
