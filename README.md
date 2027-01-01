# Giv

Pokerspel för telefoner där hjälpen anpassar sig efter spelarnas nivå.

Just nu finns bara ett **kopplingstest**: två enheter skannar varandras QR-koder och kopplas ihop direkt med WebRTC, utan konto och utan server.

- `koppling.js` – anslutningen mellan enheterna
- `app.js`, `index.html`, `stil.css` – testsidan
- `sw.js` – sparar sidan för användning utan internet

Inget byggsteg. Starta lokalt med `python3 -m http.server` och öppna `http://localhost:8000`.

Använder [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) och typsnittet Familjen Grotesk (OFL).
