# D&D Online · 0.1.0

## 09-F · Proba s dva mobitela

1. Spoji računalo i oba mobitela na isti privatni Wi-Fi. Proba koristi nešifrirani HTTP. Poveznice omogućuju izravan ulazak pa ih čuvaj unutar grupe.
2. Na računalu pokreni **START-WIFI-PROBA.bat**. Pokretač izgradi sučelje i pokrene privremenu igru na Wi-Fi adresi računala, na portu 4175. DM prikaz otvara se na računalu. Ako se ne otvori, na istom računalu upotrijebi adresu uz DM.
3. Na prvom mobitelu otvori cijelu adresu uz DOC, a na drugom onu uz HEX. Svako pokretanje daje nove poveznice. Na oba mobitela pritisni **Uključi zvuk igre**. Koristi slušalice ako su uređaji blizu.
4. Na DOC-u otvori kockice, odaberi da rezultat vide svi i baci 1d20. Usporedi rezultat s HEX-om i DM-om. Pomakni DOC na karti i odobri pomak na računalu. Provjeri vide li ga oba igrača.
5. Na HEX-u isključi Wi-Fi, prebaci scenu iz bara u klub na računalu i provjeri kartu i glazbu na DOC-u. Vrati HEX na isti Wi-Fi. Provjeri vidi li klub i čuje li aktualni ambijent bez ponovnog učitavanja.
6. Završi probu s Ctrl+C u prozoru poslužitelja. Proba se sama gasi nakon dva sata. Pri urednom gašenju briše svoju privremenu bazu. Napredak se ne prenosi u redovnu igru.

Ako se mobiteli ne spoje, provjeri je li prozor poslužitelja ostao otvoren, odgovara li adresa trenutačnoj probi i dopušta li kućna mreža komunikaciju između uređaja. Pokretač ne mijenja postavke vatrozida. **START-LAN-TEST.bat** i dalje služi samo za provjeru prototipa.

## Lokalno pokretanje

Lokalna provjera veze za Neon Saints na Windowsu. SETUP.bat uz internet priprema Node.js 24+ s npm-om, Git, ovisnosti i web aplikaciju. Nakon promjena sučelja ponoviti npm run build.

START-GAME.bat pokreće prototip na 127.0.0.1:4173. START-DEV.bat koristi port 4174 i zasebne podatke. Za zaustavljanje pritisnuti Ctrl+C u prozoru poslužitelja. Bez izgrađenog sučelja postoji probni prikaz uz Node i ws ili kompatibilno okruženje Codexa.

Za provjeru otvoriti dvije kartice, promijeniti jezik u jednoj i baciti D20. Redni broj i rezultat moraju se podudarati. npm test provjerava protokol na privremenoj bazi. Za npm run e2e pokrenuti razvojni poslužitelj i prethodno instalirati Chromium naredbom npx playwright install chromium.

Baza preview.sqlite nalazi se u %LOCALAPPDATA%\DnDOnline\data ili development\data. Poslužitelj sada koristi SQLite shemu 015 za račune, igre, sesije, likove, borbe, priču, materijale i dnevnik. Preglednik još prikazuje prototip D20. Puni sadržaj Neon Saintsa i statistike likova tek treba uvesti. Upute za migracije, kopije i povrat su u [dokumentaciji baze](database/README.md).

## Mrežna provjera

START-LAN-TEST.bat otvara zaseban prikaz na privatnoj Wi-Fi adresi računala i portu 4175. Na uređajima iste pouzdane mreže otvoriti cijelu prikazanu adresu s dijelom iza znaka #. Koristi se HTTP bez šifriranja. Adresu ne dijeliti izvan grupe. Ctrl+C prekida sesiju i briše privremena bacanja iz memorije. START-DEV i START-GAME ostaju dostupni samo s računala koje ih pokreće.

## Arhitektura prototipa

apps/web prikazuje scenu i likove iz campaigns/neon-saints/campaign.json. packages/i18n sadrži prijevode. Lokalna izgradnja koristi React i Fastify, a LAN test koristi preview.html i isti modul ui.js. Otvorene kartice zasebno mijenjaju jezik, ali pri ponovnom učitavanju preuzimaju zadnji izbor iz zajedničke pohrane preglednika za tu adresu.

apps/server/main.ts preko WebSocketa prima identifikator i verziju bacanja. packages/shared provjerava oblik poruke. Poslužitelj određuje rezultat i upisuje ga samo za novu radnju s aktualnom verzijom. Nakon ponovnog spajanja klijent dobiva zadnje stanje. Prijava, uloge i povijest događaja dostupne su kroz lokalni API. LAN test koristi samo privremeni prototip.

## Prva kontrolna točka

FINISH-01.bat namijenjen je praznom repozitoriju. Ažurira Vitest na izdanje 4.x, zapisuje točnu verziju i provjerava npm audit, izgradnju, sinkronizaciju i jedinične testove. Ako provjera ne prođe, ažurirani paketi mogu ostati na disku. Git commit ostaje lokalan. Za provjeru postojećih paketa bez nadogradnje, audita i Git upisa koristiti node scripts/finish-01.mjs --check.
