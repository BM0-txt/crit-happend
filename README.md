# D&D Online · 0.1.0

Lokalna provjera veze za Neon Saints na Windowsu. SETUP.bat uz internet priprema Node.js 24+ s npm-om, Git, ovisnosti i web aplikaciju. Nakon promjena sučelja ponoviti npm run build.

START-GAME.bat pokreće prototip na 127.0.0.1:4173. START-DEV.bat koristi port 4174 i zasebne podatke. Za zaustavljanje pritisnuti Ctrl+C u prozoru poslužitelja. Bez izgrađenog sučelja postoji probni prikaz uz Node i ws ili kompatibilno okruženje Codexa.

Za provjeru otvoriti dvije kartice, promijeniti jezik u jednoj i baciti D20. Redni broj i rezultat moraju se podudarati. npm test provjerava protokol na privremenoj bazi. Za npm run e2e pokrenuti razvojni poslužitelj i prethodno instalirati Chromium naredbom npx playwright install chromium.

Baza preview.sqlite nalazi se u %LOCALAPPDATA%\DnDOnline\data ili development\data. Čuva samo probna bacanja. Nema prijave ni pune kampanje.

## Mrežna provjera

START-LAN-TEST.bat otvara zaseban prikaz na privatnoj Wi-Fi adresi računala i portu 4175. Na uređajima iste pouzdane mreže otvoriti cijelu prikazanu adresu s dijelom iza znaka #. Koristi se HTTP bez šifriranja. Adresu ne dijeliti izvan grupe. Ctrl+C prekida sesiju i briše privremena bacanja iz memorije. START-DEV i START-GAME ostaju dostupni samo s računala koje ih pokreće.

## Arhitektura prototipa

apps/web prikazuje scenu i likove iz campaigns/neon-saints/campaign.json. packages/i18n sadrži prijevode. Lokalna izgradnja koristi React i Fastify, a LAN test koristi preview.html i isti modul ui.js. Otvorene kartice zasebno mijenjaju jezik, ali pri ponovnom učitavanju preuzimaju zadnji izbor iz zajedničke pohrane preglednika za tu adresu.

apps/server/main.ts preko WebSocketa prima identifikator i verziju bacanja. packages/shared provjerava oblik poruke. Poslužitelj određuje rezultat i upisuje ga samo za novu radnju s aktualnom verzijom. Nakon ponovnog spajanja klijent dobiva zadnje stanje. Uloge, dozvole i povijest događaja kampanje još nisu implementirane.

## Prva kontrolna točka

FINISH-01.bat namijenjen je praznom repozitoriju. Ažurira Vitest na izdanje 4.x, zapisuje točnu verziju i provjerava npm audit, izgradnju, sinkronizaciju i jedinične testove. Ako provjera ne prođe, ažurirani paketi mogu ostati na disku. Git commit ostaje lokalan. Za provjeru postojećih paketa bez nadogradnje, audita i Git upisa koristiti node scripts/finish-01.mjs --check.
