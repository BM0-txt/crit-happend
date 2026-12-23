# 02-L · Prva migracija prototipa

```mermaid
erDiagram
  campaigns ||--o{ scenes : sadrzi
  campaigns ||--o{ character_templates : definira
  campaigns ||--o{ games : pokrece
  scenes ||--o{ games : aktivna
  games ||--o{ game_characters : ima
  character_templates ||--o{ game_characters : predlozak
  games ||--o{ sessions : traje
  sessions ||--o{ events : biljezi
```

Poslužitelj čita javni prikaz iz baze. Pri prvom pokretanju verzije 1 učitava početnu scenu i imena iz campaigns/neon-saints/campaign.json. Listovi su prazni do uvoza provjerenih statistika. Naknadne izmjene izvornog JSON-a zahtijevaju novi uvoz ili migraciju.

Prije migracije postojeće baze poslužitelj izrađuje samostalnu kopiju u backups/before-v15-*.sqlite i provjerava integritet. Migracija i provjera veza odvijaju se u jednoj transakciji. Neuspjeh vraća staru shemu. Nepoznata verzija zaustavlja otvaranje. LAN test koristi memoriju.

Stara tablica rolls služi samo prototipu. Migracija prenosi povijest po redoslijedu verzija. SQLite okidač za svako novo bacanje upisuje događaj u istoj naredbi. seq označava redoslijed događaja, a version u poruci prototipa redni broj bacanja. Za buduće igre potrebno je uvesti provjeru članstva, autora i vidljivosti prije izlaganja dnevnika klijentima.

## Sljedeće ovisnosti

- Računi, članstva i ovlasti prethode privatnim porukama, pojedinačnoj vidljivosti i izvozu.
- Verzije stanja i autor radnje potrebni su za sukobe, poništavanje i grananje.
- Scene i likovi povezuju inventar, borbe, mape i zadatke. Materijali trebaju stabilne identifikatore prije izvoza kampanje.
- Kontrolne točke moraju uključiti verzije povezanih podataka i materijala. Test povrata izvodi se na zasebnoj kopiji.

Provjera iz korijena projekta — `node --test tests/*.test.mjs`.

## 02-L.B · Računi i ovlasti (verzija 2)

Migracija 002 nadograđuje i verziju 1. Novi računi ne dobivaju članstvo automatski.
API je dostupan na lokalnom poslužitelju 127.0.0.1. LAN test zadržava samo javni prototip D20.
U ovoj fazi javni prototip nema pristup privatnim podacima, a njegova bacanja ostaju anonimna.

Za razvojni pristup postavi DND_SETUP_KEY na nasumičnu tajnu od najmanje 24 znaka u okruženju poslužitelja.
Prvi registrirani korisnik koji pozove POST /api/setup s poljem key i valjanim tokenom postaje DM igre preview.
Bez ključa dodjela je isključena. Nakon dodjele ukloni varijablu iz okruženja. Ne spremaj je u repozitorij.

Sve putanje imaju prefiks /api. Tijela zahtjeva su JSON. Osim registracije i prijave šalji Authorization s vrijednošću Bearer i tokenom.
Token vrijedi 12 sati. Poslužitelj sprema samo njegov sažetak. Ne zapisuj token u dnevnik.

| Metoda i putanja | Podaci i ovlasti |
|---|---|
| POST /register, POST /login | username (2–40 slova, brojki ili znakova _.-), password (12–256 znakova), pri registraciji opcionalno language (hr ili en). Vraća id, token i expires u milisekundama. |
| POST /logout | Opoziva samo trenutnu prijavu. |
| GET /me, PATCH /me | Vlastiti profil i članstva. Izmjena displayName i language za račun. |
| POST /games/:game/guests | DM izdaje privremeni gostujući pristup bez profila. |
| PUT /games/:game/members/:target | DM dodjeljuje postojećem računu ulogu role (player ili co-dm). Co-DM može dobiti readAll i editAll za listove. Uređivanje zahtijeva čitanje. |
| PUT /games/:game/characters/:character/owner | DM šalje target s identifikatorom člana. |
| GET ili PATCH /games/:game/characters/:character | Vlasnik, DM ili ovlašteni Co-DM. Od verzije 4 vidi 02-L.D. Zastarjela izmjena vraća 409. |

Identitet gosta ostaje za povezivanje s poviješću igre. Pozivnice, prijenos gostovanja na račun, i odobrenja razrađeni su u nastavku. Privatne DM podatke nemoj spremati u dostupni list lika.

## 02-L.C · Igre, sesije i pozivnice (verzija 3)

Migracija 003 zadržava članstva i listove, postojeće sesije bez podataka o vremenu označava završenima i dodaje postavke za svaku igru. Vremena i trajanja izražena su u milisekundama. Rokovi i zakazani početak koriste Unix vrijeme.

Sve putanje imaju prefiks /api i traže Bearer token. G je /games/:game. Administrativne akcije izvodi glavni DM.

| Poziv | Učinak |
|---|---|
| POST /games | Registrirani korisnik šalje title za novu igru iz predloška Neon Saints i postaje njezin DM. |
| GET G | Član vidi igru i ulogu. DM dobiva i članove te osnovne brojke za sesije i događaje. |
| POST G/branch | Uz title kopira trenutno stanje, listove, sesije, prisutnost i događaje. Aktivna sesija u kopiji je pauzirana. Pristup ima samo DM, vlasnike dodjeljuje ponovno. |
| PATCH G | locked zatvara pristup novim članovima. archived arhivira ili vraća igru bez aktivne ili pauzirane sesije. Javni preview ne može se arhivirati. |
| POST G/invites | expires, approval, neobavezni maxUses (zadano 1) i target (ID računa). Samo odgovor pri stvaranju sadrži code, link i SVG qr. U bazi je sažetak koda. |
| GET G/invites, DELETE G/invites/:invite | Pregled iskorištenosti i opoziv. Za novi kod opozovi stari i izdaj novi. |
| POST /join | Registrirani korisnik šalje code ili guestToken. Gostovanje uvijek čeka DM-a. Pri odobrenju vlasništvo prelazi na račun, gostov pristup prestaje, a povijesni zapisi ostaju. |
| GET G/requests, POST G/requests/:request | Za odluku poslati approve kao boolean. Odobrenje ponovno provjerava raspoloživost pozivnice i tek tada troši mjesto. |
| DELETE G/members/:target, DELETE G/bans/:target | Uklanjanje uz opciju ?ban=true ili zasebno ukidanje zabrane računu. |
| GET ili POST G/sessions | Pregled ili zakazivanje s title i opcionalnim scheduled. |
| PATCH G/sessions/:session | action je start, pause, resume, end ili summary uz tekst summary. Trajanje izostavlja pauze. Završetak sastavlja početni DM popis vremena i vrsta događaja. |
| PUT G/sessions/:session/attendance/:target | present bilježi prisutnost. Kod odsutnosti controller određuje zamjenu, bez njega lik ostaje bez privremenog upravitelja. Povratak ili kraj sesije poništava dodjelu. |

QR se izrađuje lokalno ugrađenim kodom QRCode iz qrcode-terminal 0.12.0. Poveznica koristi fragment #join= na lokalnom poslužitelju. Obrada fragmenta u sučelju i pristup računima s drugih uređaja još nisu povezani. Ne dijeliti tokene kroz URL. API testovi koriste privremene baze i Fastify inject.

## 02-L.D · Listovi i ostali likovi (verzija 4)

Migracija 004 sprema prvo poznato stanje svakog postojećeg lista s izvornim brojem verzije. Ranija se stanja ne rekonstruiraju. Pripremljeni likovi ostaju u game_characters, a cast_members čuva ostale likove pojedine igre. Pogled sheets objedinjuje ih za čitanje. Nova grana dobiva kopiju listova i povijesti bez neriješenih zahtjeva i starih ovlasti.

Putanja G označava /api/games/:game. Pozivi traže Bearer token.

| Poziv | Podaci |
|---|---|
| GET G/characters | Dostupni listovi. Igrač bez ovlasti vidi samo polja označena kao all. |
| GET G/characters/:id | Trenutni sheet i version. |
| PATCH G/characters/:id | Trenutni version i polja koja se mijenjaju. Polja poput stats mijenjaju se u cijelosti, a visibility spaja postavke po ključu. |
| POST G/characters | Samo DM. kind je npc, enemy, companion, pet, summon ili ghost. sheet sadrži podatke, source je opcionalni ID predloška u igri, parent povezuje pratitelja s pripremljenim likom. Kopije ne nasljeđuju javne postavke izvornika. |
| GET G/characters/:id/history | Snimke od najnovije do najstarije. Za uvid je potrebna ovlast nad listom. Filtriraju se prema tadašnjim i trenutnim ograničenjima. |
| GET G/sheet-requests | DM vidi sve zahtjeve, ostali samo svoje i njihov status. |
| POST G/sheet-requests/:request | DM šalje approve kao boolean. Odobravanje ponovno provjerava verziju i kontrolu nad likom. |

Primjer DM izmjene za testne podatke

~~~json
{"version":0,"nickname":"Primjer","hp":12,"maxHp":14,"stats":{"str":10,"dex":12,"con":11,"int":14,"wis":13,"cha":8},"visibility":{"nickname":"all","hp":"owner","goals":"dm"}}
~~~

Zadana je vidljivost većine polja owner. Određena osjetljiva polja zadano vidi samo DM, a dmNotes se ne može otkriti. Co-DM s ovlastima za sve listove i dalje nema pristup DM poljima. Vlasnik i privremeni upravitelj mogu odmah promijeniti nadimak. Ostale dopuštene izmjene šalju na odobrenje. Statusi su pending, approved, rejected i stale. Sukob verzije vraća 409.

Polja i granice ulaza definirana su u apps/server/src/characters/sheet.ts. Granice su tehničke provjere, a pravila pojedinog izdanja tek se povezuju. Pratitelj nasljeđuje kontrolu prema parent. Vrijednosti roundsRemaining, items i phases opisuju trenutno stanje prije povezivanja s borbom i inventarom. DM može promijeniti life ili iz mrtvog ili arhiviranog lista napraviti zasebnu kopiju kao NPC, duh ili neprijatelj. Odluke o vlasništvu izvornika ostaju zasebne.

## 02-L.E · Priča i posljedice (verzija 5)

Svaka igra ima lokalne definicije story_nodes, stanje story_state i dnevnik story_log. Polje games.scene_id ostaje početna referenca na predložak. Za trenutnu scenu koristi story_state.current_node, uključujući pri grananju. Migracija otkriva samo dotadašnju aktivnu scenu. Podaci se čuvaju odvojeno od javnog D20 prototipa.

GET /api/games/:game/story vraća DM-u stanje, verziju, definicije, dostupne izbore, upozorenja i rokove. Ostali članovi dobivaju samo javne naslove i tekst, javne opcije, otkrivene događaje i datum ako je sat uključen. GET iste putanje s nastavkom /history ograničen je na DM-a.

POST na osnovnu putanju zahtijeva DM ovlasti, jedinstveni actionId i trenutni version. Zastarjela ili ponovljena radnja vraća 409. Priprema definicija dopuštena je i izvan sesije. Ostale naredbe traže aktivnu sesiju. Primjer testne odluke

~~~json
{"action":"define","actionId":"prep-1","version":0,"kind":"decision","id":"help","definition":{"title":"Pomozi","public":true,"from":"start","effects":[{"key":"reputation.group","add":1}]}}
~~~

~~~json
{"action":"fire","actionId":"play-1","version":1,"id":"help"}
~~~

- define zamjenjuje cijelu definiciju istog ID-a i vrste. Vrste su scene, ending, event, decision, dialogue i quest. Za poglavlje se koristi chapter, za podscenu parent. from ograničava izvor, a to vodi na postojeću scenu ili završetak. Javni prikaz uključuje samo izričito objavljen sadržaj. notes je privatan.
- fire izvršava odabir. DM može upotrijebiti override za zaobilaženje uvjeta ili roka. Ponovni posjeti scenama su dopušteni. Ostale definicije su jednokratne po igri.
- when spaja sve uvjete. Svaki ima key, op (eq, gte, lte ili missing) i value osim za missing. Koriste se scene, time, daylight, visited.ID, decision.ID (izvršeni čvor), npc.ID (životno stanje) i činjenice svijeta.
- effects mijenja činjenice s pomoću set ili add. Prefiksi su flag, location, reputation, relationship, item, roll i quest, npr. relationship.NPC.DOC. Oznake za predmete i bacanja zasad unosi DM. Ne čitaju se iz inventara ili javnog prototipa.
- improvise bilježi text i opcionalne effects bez stvaranja trajne definicije. Za spremanje događaja za kasnije koristi define.
- mode je manual, notify ili auto. Automatski se pokreću samo događaji. Provjera slijedi poslije radnje u priči osim define, ili pozivom evaluate nakon vanjske promjene. Redoslijed je po ID-u, a jedan događaj može omogućiti sljedeći. Neuspjeli prijelaz poništava cijelu radnju.
- clock prima objekt clock s postavkama enabled, paused, minute, speed, dayLength, sunrise, sunset i months (broj dana po mjesecu). Vrijeme napreduje naredbom advance s minutes puta speed. Sat ne teče sam u pozadini. deadline je apsolutna minuta svijeta, a pri isključenom satu rokovi se ne primjenjuju.
- Za provjeru pokreni node --test tests/story.test.mjs tests/database.test.mjs. Testne priče ne popunjavaju kampanju Neon Saints.

## 02-L.F · Inventar, trgovina i valute (verzija 6)

Migracija 006 stvara economy za svaku igru. Početno nema predmeta, spremnika ni valuta. Polje items na starom listu ostaje opisno. Izvor količina je economy. Svaka radnja i zapis inventory_log spremaju se u istoj transakciji s učincima na priču. Pri grananju kopiraju se stanje i povijest, ali ne i otvorene ponude, zahtjevi za plijen ili glasovi.

GET /api/games/:game/inventory vraća version i dopuštene podatke. Parametri q i category filtriraju katalog. GET /history na toj putanji dostupan je samo DM-u. POST traži zadnji version, jedinstveni actionId i action. Nakon odgovora 409 osvježi stanje i provjeri izmjene prije nove odluke. ID-jevi su do 60 znakova (slova ASCII, brojke, crtica i podvlaka).

Primjer pripreme za testnu igru, po jedan POST po retku

~~~json
{"action":"box","version":0,"actionId":"a","id":"doc","kind":"personal","owner":"DOC","name":"DOC"}
{"action":"item","version":1,"actionId":"b","id":"pass","name":"Propusnica","weight":10}
{"action":"grant","version":2,"actionId":"c","box":"doc","items":{"pass":1}}
~~~

- DM koristi box za personal, shared, merchant, bank i bag. Polje owner je ID lika, parent je nadređeni spremnik. allowed ograničava zajednički spremnik na kontrolore navedenih likova. Prazan popis daje pristup svim članovima. limits mijenja allowed, capacity u gramima, mode (off, warn ili apply) i penalty za brzinu. Kapacitet torbe je čvrst, osobna preopterećenost ovisi o postavkama.
- item definira svojstva. Identični primjerci zbrajaju se po ID-u i dijele identifikaciju. Predmet s charges ili durability treba jedinstveni ID po primjerku. grant dodaje predmete ili novac. move traži from, to i items ili money kao mapu ID-a i količine. equip, bind i favorite koriste box, item i on. consume troši primjerak ili korištenje. DM koristi identify i repair. Izračunate vrijednosti ac, speed, initiative i maxHp nalaze se u effective na listu. Izvornik ostaje neizmijenjen.
- currency definira name, symbol, icon i cjelobrojni rate prema zajedničkoj jedinici. exchange traži box, from, to i amount. Razlomljeni iznosi se odbijaju. DM vodi dug pomoću debt na bankovnom spremniku s currency i delta.
- DM postavlja price s id, shop, item, currency, buy, sell, hidden, faction i discount. Pozitivna reputacija kod frakcije uključuje postotni popust. buy i sell koriste price, box, quantity i očekivani total. Kupac može navesti payWith i exchangeCost za automatsku konverziju razlike. Zalihe se dopunjuju preko grant, a dogovorena cijena ručno preko price.
- offer koristi id, osobne spremnike a i b te left i right s items i money. Prazna strana predstavlja poklon. Svaka izmjena briše potvrde. confirm zahtijeva id i box, cancel samo id. Ako DM uključi settings.approval, potreban je i approve. Nema rezervacije zaliha prije zaključenja.
- split dijeli novac iz from među targets, ostatak ostaje u spremniku. request i vote koriste from, item i to. DM zaključuje s award prema method (vote ili random) ili ručno dodjeljuje s to. Kod izjednačenja odlučuje slučajni odabir.
- settings.crafting uključuje recepte. recipe definira id, name, inputs, outputs, tools, skill, dc i minutes. craft koristi recipe i box. Provjera je D20 plus spremljena vještina. Neuspjeh troši materijale. Vremensku izradu pokreće DM uz aktivnu sesiju i uključen sat. Recepti mogu predstavljati rastavljanje ili nadogradnju.
- Promjena posjedovanja ažurira item.ID i item.LIK.ID za osobne spremnike te item.ID za zajedničke. U aktivnoj sesiji provjeravaju se automatski događaji. Zalihe trgovca i banka se ne računaju. DM određuje težine, tečajeve, bonuse i pragove. Automatski raspored obnove zaliha i posebna pravila izdanja nisu uključeni.

## 02-L.G · Borba, kockice i efekti (verzija 7)

GET /api/games/:game/combat vraća trenutno stanje i version. GET /history uz tu putanju vraća povijest prema ovlastima. POST na osnovnu putanju zahtijeva action, jedinstveni actionId i zadnji version. Zastarjele i ponovljene radnje vraćaju 409. Radnje tijekom igre zahtijevaju aktivnu sesiju. Priprema, postavke, konfiguracija i spremanje formula mogući su prije početka. Javni D20 prototip ostaje odvojen.

Primjer pripreme testnog susreta s već dodijeljenim likovima

~~~json
{"action":"prepare","actionId":"prep1","version":0,"saveAs":"demo","title":"Test","participants":[{"id":"DOC","initiative":14,"show":["name","rolls"]},{"id":"HEX","initiative":9,"hpView":"band"}]}
~~~

- prepare učitava i template prema imenu. start pokreće, pause zaustavlja, resume nastavlja. Aktivna borba prelazi u pauzu pri kraju sesije i u novoj grani. Nova priprema moguća je nakon završetka ili umjesto prethodne pripreme.
- Svaki sudionik koristi postojeći id lista. Polje group dijeli inicijativu. Kod izjednačenja vrijedi redoslijed unosa dok DM ne pošalje order sa svim ID-jevima. add prima participant. configure mijenja target i svojstva inicijative, otpornosti (resist, immune, weak), resources, phase, morale, stance i prikaz. Skriveni sudionici (hidden) ne šalju se igračima. show dopušta name, ac, abilities, statuses, initiative i rolls. hpView je none, exact ili band. thresholds su tri rastuća postotka.
- spend prima target i slot (action, bonus, reaction ili move uz distance), opcionalno resource ili prepared. Provjerava vlasnika ili privremenu kontrolu. resetTurn ručno obnavlja potez. next prelazi na sljedećeg sudionika i ažurira trajanje. undo vraća samo zadnji prijelaz poteza prije daljnjih izmjena borbe. Ne poništava HP, nagrade ili povijest.
- roll podržava formula, mode (normal, advantage ili disadvantage), count za grupno bacanje, physical kao niz pojedinačnih vrijednosti i audience (private, dm ili all). Primjeri su 4d6kh3 i 2d20kl1+2. Najviše 100 kockica po formuli i 30 ponavljanja. preset sprema name i formula za korisnika. DM povezuje pojedinačno bacanje s pričom uz storyKey i publiku dm ili all. Uvjet je roll.ime. Privatne rezultate vidi samo autor i ne prenose se u granu.
- POST /preview na putanji borbe računa štetu bez spremanja. damage prima target, amount, type i za critical dodatnu vrijednost extraDice bez ponovnog dodavanja fiksnih bonusa. heal, temp i revive koriste amount. Za primjenu su potrebni stvarni hp i maxHp na listu. Promjene se bilježe u povijesti lista. death prihvaća face ili baca D20, stabilize stabilizira. rest nakon borbe koristi target i kind short ili long. Kratki odmor prima healing, a ručni način prima hp. Resursi se prate unutar pojedinog susreta.
- effect prima target, source, name, turns i opcionalno concentration, ac, speed, block ili remove. Trajanje se broji na kraju poteza pogođenog sudionika. concentration prima target i total za provjeru. DM ručno određuje posebne posljedice, promjenu faze, bijeg i predaju. Prijedlozi ovise o stanju, moralu, resursima i fazi.
- settings prihvaća preset i pojedinačne modes za initiative, damage, effects, death i rest. Vrijednosti su manual, assisted i automatic. Assisted zahtijeva confirm pri primjeni odgovarajuće naredbe. Manual koristi unesenu inicijativu, konačnu štetu, ručno trajanje efekta, unesenu kockicu smrti ili HP nakon odmora. Izračuni su osnovna pravila aplikacije. Razlike izdanja i svi posebni slučajevi sposobnosti nisu automatizirani.
- end prima outcome (victory, defeat, escape, surrender ili agreement), opcionalno xp po ID-u, loot kao niz prijenosa iz zajedničkih u osobne spremnike i effects u formatu priče. Nagrade, sažetak, flag.combat i učinci spremaju se u jednoj transakciji. DM odlučuje o količinama i reputaciji.

## 02-L.H · Materijali i Soundboard (verzija 8)

Baza čuva metapodatke i verzije. Originali su pod assets u aplikacijskoj pohrani, s nazivom jednakim SHA-256 sadržaja. Za prijenos i oporavak trebaju i baza i datoteke. Kopija prije migracije pokriva samo SQLite. U ovoj fazi koš ne briše fizičke datoteke.

A označava /api/games/:game/assets, a S označava /api/games/:game/audio. Primjenjuju se Bearer tokeni. Uvoz i uređivanje dostupni su glavnom DM-u.

- POST A/import prima files s name, folder, data (base64 bez prefiksa), tags i categories. Najprije šalji commit false za pregled, a zatim true za spremanje. Do 100 stavki, 36 MiB po izvorniku i 50 MiB za cijeli kodirani JSON. Podržani potpisi PNG, JPEG, GIF, WebP, MP3, WAV, FLAC, Ogg Vorbis/Opus i M4A. Provjera potpisa ne jamči uspješno dekodiranje.
- GET A/library vraća zajedničku zbirku DM-a i ukupan broj jedinstvenih bajtova kroz sve verzije. Filtri su q, kind, folder, tag, category, favorite, unused i trash. PUT A/filters sprema name i criteria s tekstualnim vrijednostima za GET A/library?filter=ime.
- GET A daje dopuštene materijale u igri. GET A/:asset/file šalje sadržaj uz podršku za jedan HTTP Range. GET A/:asset/versions daje verzije i uporabu. POST A/:asset/replace prima data, latest i scope game ili all. Lokalna zamjena ne mijenja library_revision. Globalna zamjena blokirana je dok postoji veza s arhiviranom igrom. Zamijenjeni sadržaj traži ponovno dijeljenje.
- PATCH A/:asset prima action metadata, attach, detach, revision, share, links, image, trash ili restore. share koristi audience dm, all, selected s readers ili screen. Screen zasad ostaje privatan. Links sprema tip i cilj. Za uklanjanje veze prvo očisti links i ukloni zapise iz zvučnih kombinacija. U koš idu samo materijali bez veza. Nova grana dobiva privatne veze i kombinacije bez aktivne reprodukcije.
- PUT S/mixes/:mix prima name, opcionalni scene, autoplay i niz tracks. Svaki zapis ima asset, channel (music, ambience, effects, voice), volume 0–100, start, end, offset, loop, loopStart, loopEnd, fadeIn, fadeOut, crossfade, minDelay, maxDelay i normalize. Vremena su u milisekundama. DELETE uklanja neaktivnu kombinaciju.
- POST S prima action play ili stop, version te za pokretanje mix i mode (online, tabletop, hybrid). GET S vraća početak, vrijeme poslužitelja i dopuštene zapise. U načinu tabletop samo DM dobiva aktivne zapise. PUT S/levels sprema master i razine kanala zasebno po članu igre. Promjena scene u istoj transakciji ažurira automatsku kombinaciju.
- Klijentski prikaz i obrada slike, uređivanje valnog oblika, stvarni audio izlaz, predmemorija i sinkronizacija uređaja slijede u fazi 06. Trenutačno se spremaju postavke i stanje. Segmenti ne stvaraju dodatne kopije izvornika.

## 02-L.I - Interaktivne mape (009)

### Korištenje API-ja

Osnova je /api/games/:game/maps uz postojeću prijavu. DM može napraviti mapu POST zahtjevom s title, width, height, grid (square, hex ili free), scale, pixels, unit, kind, opcionalnim asset i fog. Početno je magla isključena. Podržani kind su world, city, district, location, battle i submap.

GET na osnovnoj putanji vraća popis dostupan korisniku. GET /:map vraća verziju i prikaz. DM može provjeriti pogled pomoću ?viewer=ID ili ?viewer=screen. Dok DM ne dodijeli pogled, igrači ne vide novu mapu. Svi upisi na /:map traže action, jedinstveni actionId i posljednju version. Odgovor 409 zahtijeva ponovno čitanje stanja i provjeru poteza.

| Radnja | Polja i ponašanje |
|---|---|
| camera | x, y, zoom, viewer (all, screen ili ID članstva), locked. DM može usmjeriti pogled svih, igrači mogu samostalno pomaknuti otključan pogled. |
| layer | layer, visible, locked, opacity, order i drawing za sloj drawings. |
| fog, fogUndo | enabled, points, viewer, state (visible, explored, unexplored ili dm). Zajedničko polje dm ima prednost nad osobnim otkrivanjem. |
| token | character, x, y, label, size, rotation, hidden, policy (locked, free ili approval). Spremi vraćeni token za sljedeće radnje. Za izmjenu pošalji cijeli zapis uz postojeći id. |
| move, resolve | id i points bez početne točke. Za odluku DM šalje id i approve. Put do odredišta provjerava prepreke. U borbi se trošak knjiži uz potez, a DM može svjesno koristiti override. |
| group, undo | ids, dx, dy. Grupno pomicanje i povrat položaja dostupni su izvan aktivne ili pauzirane borbe. |
| object, interact | Objekt može imati layer, title, description, notes, hidden, blocked, state, link, requires, dc i event. DM potvrđuje interakciju s id, state, total, fire ili travel. |
| draw, erase | kind (ping, line, arrow, text, circle, rectangle ili free), points, color, ttl u ms, private. Brisanje preko id oznake. |
| save, restore, reset | Imenovana kontrolna točka stanja i javnih trajnih crteža ili reset sloja layer. Povrat nije dostupan tijekom aktivne ili pauzirane borbe. |

POST /:map/preview s action measure mjeri niz points. Za action area šalju se shape (circle, ring, square, line, cone, polygon), origin i pripadajući radius, inner, width, angle, aperture ili points. Za kvadratnu mrežu dijagonala košta jedno polje, za hex vrijede aksijalne koordinate, a za free euklidska udaljenost. U borbi jedinice mape i brzine moraju se podudarati. Provjera područja koristi središte tokena. Prepreke se provjeravaju uzorkovanjem putanje po poljima.

### Ograničenja

- Mapa s uključenom maglom ne šalje igračima izvornu pozadinu. Za djelomično otkrivanje same slike treba pripremiti maskirani prikaz u fazi 08. Prethodno preuzetu sliku nije moguće povući s uređaja.
- Privatne oznake vraćaju se samo autoru. Kontrolne točke ne vraćaju borbu, inventar, okidače priče, privatne crteže ili kameru. Za zajednički povrat potreban je 02-L.K.
- Različite skupine dobivaju različite prikaze pojedinačnim dodjelama. Zaseban televizijski prikaz, sučelje miša, sinkronizacija u preglednicima i dinamično osvjetljenje nisu dio ove poslužiteljske inačice.

## 02-L.J – Dnevnik i razgovori (010)

Osnovni put je /api/games/:game/journal. GET poštuje članstvo i publiku prije pretraživanja. Filtri su kind, author, session, category, channel, importance, location, character, scene, tag i search. Vrsta history čita postojeće zapise bez kopiranja. Izvorni zapisi nemaju uvijek sesiju, vrijeme igre ili oba stanja. Scena je vidljiva samo DM-u.

POST prima text i kind (event, note ili message). Samo DM može stvoriti event, zadano za DM-a. Bilješke su zadano privatne, a obična poruka ide svima. Za odabrane primatelje koristi audience selected i niz readers. U sučelju uvijek pokaži publiku. Channel je naziv teme i sam po sebi ne ograničava pristup.

- Zajednička polja uključuju category, tags, links, images, items i format (plain ili markdown). Prilozi su reference uz ponovnu provjeru prava pri čitanju. Tekst tretirati kao nepouzdan sadržaj bez izvršavanja HTML-a.
- Bilješke i događaji podržavaju pinned, characters, location, importance i consequences. Event podržava summary. Autor bilješku uređuje putem PATCH /:id uz version. Za ukidanje dijeljenja poslati audience private i prazan readers.
- GET /policy vraća mode i dm. Samo DM koristi PUT /policy za private, monitored ili disabled. U monitored klijent mora izričito dodati DM-a u readers pri privatnom razgovoru među igračima. Bez toga poslužitelj vraća 409. Promjena pravila ne mijenja stare poruke.
- Poruke koriste channel, mentions i reply. Odgovor mora zadržati temu i publiku. PUT /:id/reaction prima emoji i active.
- Nova grana prenosi događaje i bilješke za sve ili za DM-a. Ne prenosi razgovore, reakcije, privatne i selektivne zapise dnevnika. Pravila razgovora vraćaju se na private.

## 02-L.J – Otkrića i zadaci (011)

GET /api/games/:game/journal/tracks vraća prikaz člana igre. DM vidi definicije i verzije. GET /:track/history na istom putu i povijest kategorija discovery i quest u dnevniku dostupni su DM-u. Evidencija označava otkrivanje, a ne potvrdu čitanja. Pri grananju kopiraju se definicije, dodjele vezane uz identitete i povijest. Novi član ne nasljeđuje tuđi osobni pristup.

POST na osnovni put prima DM-ovu naredbu s id i action. Za create treba navesti kind i title, a ostale naredbe traže trenutni version. Zastarjela naredba vraća 409.

- discovery koristi stages s poljima text, when i variants (opis prema identitetu). Naredba reveal prima stage od nule i readers kao niz članova ili vrijednost all. Svaki primatelj mora imati pristup svim prethodnim koracima. Uvjeti se provjeravaju pri otkrivanju.
- quest podržava type main, side, hidden ili personal, description, readers, npcs (identifikatori NPC-eva igre), locations (oznake), when, deadline (apsolutna minuta uključenog sata), tasks i outcomes. Personal traži jednog člana, hidden čeka reveal. Ostali su zadano vidljivi svima.
- Uvjeti when koriste pravila priče. Dostupnost se računa do start. Aktivni zadatak podržava pause, resume nakon pauze, task s index od nule te complete s odabranim outcome. Podzadaci imaju title i when. Fail i abandon završavaju zadatak bez nagrade. Istek vrijedi i za pauzirani zadatak.
- Svaki ishod ima id, title i po izboru when, reward i effects. Complete traži aktivnu sesiju i sve riješene podzadatke. Sprema quest.<id> kao oznaku ishoda, primjenjuje učinke priče i pokreće automatske događaje u istoj transakciji. Reward opisuje nagradu. Predmeti i novac dodjeljuju se odvojeno kroz inventar.

## 02-L.J – Kronika i obavijesti (012)

Putovi su relativni prema /api/games/:game/journal. Ovlasti se provjeravaju pri čitanju. Target self označava vlastiti prikaz. Samo DM može odabrati group ili identifikator pojedinog člana. Za grupu se koriste javni podaci, a za pojedinca informacije dostupne DM-u i tom članu. Odluke moraju biti javne u vrijeme izbora i u trenutku pripreme prikaza.

- GET /timeline prihvaća session, category, player, npc, location, quest, decision, consequence i importance. Polje id povezuje stavku s izvornim zapisom. Stariji zapisi mogu biti bez vremena igre ili sesije. Za ranije grane datum može biti nepoznat.
- DM koristi GET /recaps/preview i POST /recaps s target i opcionalnim session. Lokalni predložak sažima događaje i povijest bez privatnih bilježaka i razgovora. Uvod pokriva do tri zadnje stavke. PATCH /recaps/:id prima revision, text, intro i publish. Publika je fiksna. Ako izvor postane nedostupan prije objave, treba novi nacrt. DM provjerava vlastiti tekst. GET /recaps vraća dopuštene sažetke. Objavljeni tekst je samostalna kopija.
- GET /notifications vraća postavke, broj nepročitanih i vidljive stavke. PUT /notifications prima id i action (ack, unread ili snooze uz minutes). PUT /notifications/settings prima quiet, popup, sound, priority (low, normal, high) i muted kao niz kategorija. Klijent treba prikazati ili ozvučiti novi signal samo jednom do nove odgode.
- POST /export prima format (txt, md, html, pdf ili json), target, sessions i categories kao nizove te images i stats kao logičke vrijednosti. TXT sliku navodi oznakom. Ostali formati mogu ugraditi dostupne slike do 16 MiB izvornih podataka. JSON zadržava strukturirane pojedinosti. PDF koristi Playwright i lokalni Chrome, Chromium ili Edge bez pristupa mreži za sadržaj stranice. Ako preglednik nije dostupan, API vraća 503.

## 02-L.K – Kontrolne točke i nacrti (013)

Putovi su relativni prema /api/games/:game. Kontrolne točke dostupne su samo DM-u. Nalaze se u istoj bazi kao igra pa gubitak baze ugrožava i njih. Ne sadrže datoteke materijala.

- POST /checkpoints prima title i opcionalni description. GET /checkpoints vraća popis s vremenom, autorom, scenom, prisutnim sudionicima, podacima o zajedničkoj mapi i brojačima.
- Pokretanje i završetak sesije spremaju zasebne točke u transakciji promjene statusa. Dok radi lokalni poslužitelj provjera se izvršava svakih 15 sekundi. Nakon 15 minuta aktivnog vremena od zadnje privremene točke sprema se nova. Čuva se deset privremenih po igri. Pauza se ne broji. Ostale vrste nemaju automatsko brisanje.
- GET /checkpoints/:point uspoređuje tablice i provjerava SHA-256 snimke i povezanih verzija materijala. POST /checkpoints/:point/branch prima title i token iz pregleda. Nakon promjene stanja treba ponoviti pregled. U istoj transakciji nastaju sigurnosna točka i nova igra. Izvornik ostaje dostupan.
- Grana počinje s DM-om. Aktivne sesije i borbe u kopiji su pauzirane. Kopiraju se likovi, priča, inventar, borba, mape, veze na materijale, zadaci, otkrića i dio dnevnika. Ne prenose se aktivna prava drugih sudionika, privatna bacanja, poruke, privatne i selektivne bilješke, nacrti, sažeci iz journal_recaps, osobni pogledi, oznake i snimke slojeva mapa ili neriješene ponude.
- GET /drafts popisuje vlastite dokumente. GET /drafts/:document vraća verzije od najnovije. PUT na isti put prima očekivani version (0 za prvi upis) i content ili restore s brojem ranije verzije. Povrat stvara novu verziju. Kod 409 klijent treba dohvatiti novije verzije prije odluke o spajanju.

## 02-L.K – Zasebne kopije i selektivni povrat (shema 013, format kopije 1)

Lokalni alat pokreće se iz korijena projekta. Zadani izvor je DnDOnline u LOCALAPPDATA, a odredište backups/archive u izvoru. Za razvojnu bazu izričito odaberi njezinu mapu preko --dir. Primjeri koriste PowerShell i ogledne lokacije.

```powershell
$alat = 'apps/server/src/storage/backup.mjs'
$repo = 'D:\DnD-kopije'
$drugi = 'E:\DnD-kopije'
$puna = node $alat create --repo $repo --mirror $drugi | ConvertFrom-Json
node $alat verify --repo $repo --id $puna.id
node $alat create --repo $repo --base $puna.id --mirror $drugi
node $alat list --repo $repo
node $alat restore --repo $repo --id $puna.id --out 'D:\DnD-oporavak'
```

- Zadani storage obuhvaća SQLite bazu i sve registrirane datoteke materijala. Ne uključuje izvorni kod, stare kopije, izvoze i zapisnike procesa. --scope database sprema samo bazu. --scope campaign --game ID_IGRE sprema stanje jedne igre po pravilima grananja i povezane verzije materijala. Izdvaja se data/campaign.json s materijalima za kasniji uvoz.
- Puna kopija otvara vlastiti skup gzip blokova od 256 KiB. Uz --base se ponovno koriste provjereni blokovi u istom skupu. Zadrži JSON popis i mapu blokova zajedno. Za dodatni disk ponovi --mirror pri svakoj izradi. List pokazuje slobodan prostor i logičke veličine. Written je broj novozapisanih komprimiranih bajtova bez popisa.
- Lokacije se mogu postaviti i kroz DND_DATA_DIR, DND_BACKUP_DIR i DND_BACKUP_MIRROR. DND_DATA_DIR usmjerava i aplikaciju na izdvojenu pohranu. Zaštiti kopije pristupnim pravima diska. Nisu šifrirane. Pune baze sadrže privatne podatke. SHA-256 otkriva promjene sadržaja, ali ne potvrđuje autora. Koristi samo pouzdane kopije.
- Restore odbija postojeće odredište. Ako postoji izvorna baza, prvo sprema dodatnu kopiju baze u repozitorij. U izdvojenoj bazi uklanjaju se prijavni tokeni i pauziraju aktivne sesije i borbe. --asset SHA256 izdvaja samo jednu datoteku u assets. Prije prebacivanja aplikacije na obnovljenu pohranu provjeri rezultat.
- DM koristi GET /api/games/:game/checkpoints/:point sa scope i target pa iste vrijednosti, token i title šalje na POST /api/games/:game/checkpoints/:point/branch. Scope može biti game, inventory ili combat bez cilja te character, npc, session, asset, map ili note s ID-em cilja. Primjenjuju se pravila privatnosti grananja. Bilješke moraju biti zajedničke ili za DM-a. Za aktivnu ili pauziranu sesiju koristi cijelu igru. Borba uključuje listove sudionika, inventar usklađuje činjenice posjedovanja, a sesija obuhvaća svoj zapis, prisutnost i događaje. Kasnije posljedice u priči ne poništavaju se automatski.
- Lokalni poslužitelj prije stvaranja grane iz kontrolne točke izrađuje i provjerava zasebnu kopiju baze s materijalima. Pogreška zaustavlja povrat. Za velik skup materijala sinkroni postupak može privremeno usporiti posluživanje.

## 02-L.K – Oporavak i uvoz (014)

Putovi su relativni prema /api/games/:game. Nadogradnja uzima zatečenu verziju svake bilješke kao početak povijesti. Stare verzije koje prije nisu bile spremljene ne mogu se rekonstruirati.

- GET /journal/:id/versions daje autoru povijest bilješke. POST /journal/:id/reconcile prima action merge, version i changes. Za undo i redo navedi broj izmjene koju vraćaš ili ponavljaš. Neovisna polja ostaju sačuvana, a preklapanje vraća saved=false s verzijama za usporedbu. Promjena publike može zahtijevati ponovno učitavanje uz 409. Prava čitanja mijenjaju se zasebno. DM koristi GET /conflicts za javne bilješke i resolve s aktualnom verzijom i odabranim poljima. Privatni prijedlozi ne šalju se DM-u.
- GET /trash prikazuje autorove obrisane bilješke. POST /trash prima action remove ili restore i entries s id i version. Cijela skupina uspijeva ili se poništava. DM uređuje days preko PUT /trash/policy. Zadano je 30 dana, 0 isključuje čišćenje. Čišćenje se provjerava pri pokretanju i svakog sata. Povijest se trajno uklanja s bilješkom. Ranije sigurnosne kopije zadržavaju svoj sadržaj.
- GET /recovery vraća vrijeme pokretanja, podatak o prekidu, vlastite nacrte i dostupne bilješke. DM vidi i posljednju kontrolnu točku. Poslužitelj bilježi aktivnost svakih 15 sekundi. Nakon prekida mjeri trajanje do zadnjeg zapisa aktivnosti. Koristi jednu instancu poslužitelja po mapi podataka.
- apps/web/src/journal/reconnect.js namijenjen je budućem prijavljenom klijentu. Funkcija request prima metodu, put bez /api i podatke te za pogreške baca objekt s poljem status. Nakon prijave pozvati sync, pri odjavi close(true). Bez mreže se sprema samo tekst bilješke ili nacrta. Lokalna predmemorija preglednika nije šifrirana. Ne koristi se za trgovanje, poteze ili zajednička bacanja.

### Lokalni uvoz

Koristi samo vlastite pouzdane kopije kampanje. Ciljna baza mora biti nadograđena na 015, s postojećim DM računom i kompatibilnim predloškom kampanje. Primjer je za PowerShell u korijenu projekta. Zamijeni ogledne vrijednosti stvarnim podacima.

```powershell
$alat = 'apps/server/src/storage/backup.mjs'
$repo = 'D:\DnD-kopije'
$id = 'ID_KOPIJE_KAMPANJE'
$dm = 'IME_RACUNA'
$pregled = node $alat preview-import --repo $repo --id $id --dm $dm | ConvertFrom-Json
$pregled
```

Nakon pregleda provjeri vlasnika, broj likova, sesija, mapa i materijala. Ako duplicate sadrži identifikator postojeće igre, novi se uvoz preskače. Za potvrdu upotrijebi isti izvor, naslov i račun.

```powershell
node $alat import --repo $repo --id $id --dm $dm --token $pregled.token
```

Uvoz koristi arhivu formata 1 iz sheme 013, 014 ili 015. Paket se provjerava probnom transakcijom. Potvrda stvara kopiju ciljne pohrane i novu igru. Nepoznati autori dobivaju anonimne identitete, a materijali počinju s pristupom samo za DM-a. Sukob verzije ili vlasnika postojećeg materijala zaustavlja uvoz. Ovaj postupak ne prihvaća proizvoljne JSON datoteke.

## 02-M – Provjera baze (015)

Putovi su relativni prema /api/games/:game. Uloge i ograničenja vrijede na poslužitelju. Prikaz sučelja slijedi od faze 03.

| Područje | Povrat i ograničenja |
|---|---|
| Bilješke | Povijest polja i koš za autora. Promjena publike može zahtijevati osvježenje. |
| Borba | DM poziva undo ili redo za zadnji prijelaz poteza. Pomak na mapi koji troši kretanje prekida tu povijest. |
| Mape | DM koristi undo i redo za pomak izvan borbe te fogUndo i fogRedo za maglu. Promjena prepreka prekida povrat pomaka. |
| Oznake | GET /maps/:map/trash i naredba restoreMarks s ids. Privatne oznake dostupne su samo autoru. Privremene oznake istječu bez koša. |
| Zvuk | GET /audio/trash i POST /audio/trash/restore s ids za DM-a. Nedostupna ili promijenjena verzija zvuka zaustavlja cijeli povrat. |
| Materijali | Vlastiti koš zbirke i odabir revizije. Povezane materijale treba prvo odvezati. |
| Priča, trgovina i povezane promjene više modula | Pregled kontrolne točke i povrat u novu granu. Ne postoji univerzalno poništavanje svih povezanih posljedica jednom naredbom. |

Postavka days iz /trash/policy primjenjuje se na bilješke, trajne oznake i zvučne kombinacije. Zadano je 30 dana. Vrijednost 0 isključuje čišćenje. Pohranjeni materijali imaju zaseban koš.

Test tests/phase02.test.mjs koristi dvije privremene pohrane. Izrađuje kopiju aktivne igre, nastavlja obnovljenu sesiju i provjerava odvajanje ovlasti, položaja i potrošenog kretanja. Za ponavljanje svih poslužiteljskih testova koristi node --test tests/*.test.mjs uz Node 24 ili noviji i instalirane ovisnosti projekta.
