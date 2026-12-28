# iCORTEX pro

Gioco di prove mentali e riflessi, dal telefono e senza account. Il primo che preme BUZZ! risponde; vince chi completa per primo un cervello di 4 pezzi.

- **Tutti insieme:** la TV apre `/tv` e mostra il QR; il primo che entra fa da giudice. La carta si vede solo sulla TV, si risponde a voce e giudica chi ha creato la partita.
- **A distanza:** ognuno vede la carta sul suo schermo e risponde toccando.

File:
- `prove.js`: le 13 prove; ogni carta è generata al momento
- `gioco.js`: stanze, BUZZ, carte vinte, pezzi, correzioni
- `server.js`: server Node senza dipendenze; le stanze sono in memoria
- `public/`: schermate (`app.js`), disegno delle carte (`carte.js`), stile e disegni
- `test.js`: prove automatiche (`npm test`)

Avvio in locale: `node server.js`, poi http://localhost:3000

Disegni degli oggetti: Fluent Emoji di Microsoft (MIT). Icone: Lucide (ISC). QR: Kazuhiko Arase (MIT).
