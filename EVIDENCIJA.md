# D&D online — evidencija razvoja

Svaki zapis ima trajnu oznaku faze i redni broj. Primjer upita za izmjenu je „Promijenimo dogovor iz 00-002”. Naslov iza oznake služi kao naziv sekcije u razgovoru.

## Pregled faza

| Faza | Razgovor | Stanje |
|---|---|---|
| 00 | Glavni plan i evidencija razvoja | U tijeku |
| 01 | Arhitektura aplikacije i struktura foldera | Dovršeno |
| 02 | Baza podataka | Dovršeno |
| 03 | Dizajn korisničkog sučelja | Odluke potvrđene, prototip provjeren |
| 04 | DM Dashboard | Osnovni opseg dovršen, spremno za 05 |
| 05 | Character Sheets | Izgled odobren, provjera na uređajima u 09 |
| 06 | Soundboard i Asset Manager | Softverski provjereno, fizički uređaji u 09 |
| 07 | Campaign Editor | Osnovni opseg provjeren, spremno za 08 |
| 08 | Interaktivne mape | Otvoreno 08-013 prije testiranja u 09 |
| 09 | Testiranje i ispravci | U tijeku |
| 10 | Objava na Vercelu | U tijeku |

## 00 – Glavni plan i evidencija razvoja

### 00-001 · Organizacija razgovora
2026-12-12 · Odluka · Danijel otvara razgovore pojedinačno po fazama. Zajednička evidencija čuva odluke, odgođene zadatke i napredak kroz sve faze.

### 00-002 · Opseg aplikacije
2026-12-12 · Odluka · U pregledniku će DM moći voditi sesije i stvarati nove priče. Aplikacija će uključivati listove likova i omogućiti dodavanje materijala kroz sučelje uz pohranu u bazu.

### 00-003 · Zbirka zvukova
2026-12-12 · Za kasnije · U fazi 06 pregledati i pripremiti uvoz Danijelove zbirke zvukova kad bude dostupna na računalu. **Status:** zbirka pripremljena, pregled i uvoz otvoreni u [06-001](#06-001--početna-zbirka-zvukova-i-glazbe). **Probni uvoz završen:** [06-004](#06-004--uvoz-zvuka-iz-podmapa).

### 00-004 · Početak evidencije
2026-12-12 · Dovršeno · Postavljena je evidencija za svih deset faza i dogovoren način praćenja izmjena. Razvoj aplikacije još nije započeo.

### 00-005 · Otvaranje glavnog razgovora
2026-12-12 · Napredak · Otvoren je razgovor faze 00 za praćenje ukupnog plana i odluka kroz sve faze.

### 00-006 · Novi kod i promjenjiv broj likova
2026-12-12 · Odluka · Dopuna 00-002. Kod pišemo od početka, a NEON SAINTS - THE GAME služi kao funkcionalna i vizualna referenca. DM može dodavati i uklanjati listove likova bez ograničenja na staru postavu od tri ili četiri lika.

### 00-007 · Pregled funkcija Neon Saints
2026-12-12 · Napredak · Pregled koda i uputa obuhvatio je scene, tragove, bilješke, kontrolne popise, izvoz dnevnika, borbu, inicijativu, kockice, karte s maglom i tokenima, galeriju, glazbu, efekte i zaseban prikaz za igrače. Udaljeno bacanje kockica već ima zasebno sučelje.

### 00-008 · Raspored i unos materijala
2026-12-12 · Odluka · Zadržati osnovni raspored gumba i teksta kao polazište za optimizaciju u fazi 03. U fazi 06 pojednostaviti dodavanje slika i zvukova kroz aplikaciju.

### 00-009 · Online igra i sinkronizacija listova
2026-12-12 · Za kasnije · U fazi 01 razmotriti pristup istoj priči s više računala u ulogama DM-a i igrača te DM-ov pregled promjena na listovima uživo. O uvođenju online načina odlučiti kad se razjasne dostupnost i mogućnosti hostinga. **Status:** arhitektura dogovorena, hosting otvoren — [00-013](#00-013--lokalno-testiranje-i-online-igra).

### 00-010 · Jedan gumb za dodavanje materijala
2026-12-12 · Odluka · Dopuna 00-008. Jedan gumb radnog naziva Add Asset / Dodaj materijal otvara izbor između slika (karte, likovi, neprijatelji, lokacije, materijali za igrače, predmeti) i zvuka (glazba, efekti, ambijent, glasovi), zatim slijedi odabir podmape, pregled ili preslušavanje te spremanje za ponovnu uporabu.

### 00-011 · Dvojezično sučelje EN/HR
2026-12-12 · Odluka · DM sučelje i listovi likova od prve verzije imaju preklopnik EN/HR. U fazi 01 predvidjeti podršku za oba jezika, a svaki novi tekst sučelja dodavati istodobno na engleskom i hrvatskom.

### 00-012 · Izgled gumba i organizacija podmapa
2026-12-12 · Za kasnije · Za 00-010 u fazi 03 odabrati naziv ili ikonu gumba te popis ili skočni prozor. U fazi 06 dogovoriti praktičan način organizacije i odabira podmapa. **Status:** djelomično definirano u [02-041](#02-041--organizacija-zbirke), odabir u sučelju ostaje otvoren. **Djelomično riješeno:** [03-014](#03-014--mape-zvukovi-i-materijali), podmape u fazi 06.

### 00-013 · Lokalno testiranje i online igra
2026-12-12 · Odluka · Nastavak 00-009. Arhitektura od početka podržava istu sesiju na više računala i sinkronizaciju uživo, uz lokalno testiranje bez interneta prije objave. Izbor hostinga ostaje otvoren do pripreme objave. **Hosting odabran:** [10-001](#10-001--odluke-o-hostingu).

### 00-014 · Dinamično upravljanje susretima
2026-12-12 · Odluka · DM vidi igrače te po potrebi neprijatelje i NPC-eve. Može mijenjati statistike, odnos prema grupi i uključiti bilo kojeg NPC-a u borbu usred scene.

### 00-015 · Dnevnik igre i sažetak sesije
2026-12-12 · Odluka · Dnevnik uživo čuva tijek sesije, uključujući odluke igrača i posljedice koje treba prikazati u sažetku. DM može zabilježiti i neplanirane odluke izgovorene za stolom.

### 00-016 · Prava pristupa i stvaranje lika
2026-12-12 · Odluka · DM pregledava i uređuje sve likove, vodi kampanju, mapu i zvuk te jedini vidi skriveni scenarij i privatne DM bilješke. Igrač stvara i uređuje vlastitog lika na praznom listu, obje uloge mogu bacati kockice i vidjeti otkrivenu mapu.

### 00-017 · Vođeno stvaranje lika
2026-12-12 · Za kasnije · Nakon osnovnog praznog lista u fazi 05, po odabiru pravila, povezati polja s uputama, koracima i provjerama za stvaranje lika. **Status:** izbor načina definiran u [00-029](#00-029--vlasništvo-i-kompatibilnost-likova), vodič i dalje odgođen. **Novi rok:** nakon v1.0 prema [00-043](#00-043--kreiranje-nakon-v10).

### 00-018 · Jezik sučelja i jezik priče
2026-12-12 · Odluka · Dopuna 00-011. DM i svaki igrač zasebno biraju EN ili HR u gornjem kutu, a centralizirani prijevodi prikazuju samo odabrani jezik sučelja. Priča ostaje na jeziku autora bez obveze prijevoda.

### 00-019 · Quick Event i sažetak sesije
2026-12-12 · Odluka · Dopuna 00-015. DM gumbom Quick Event tijekom igre bilježi odluke i druge važne događaje za sažetak sesije. DM ima potpuni pregled, a igrači vide samo njima otkrivene informacije.

### 00-020 · Materijali po projektu
2026-12-12 · Otvoreno pitanje · Uz potvrđeni gumb iz 00-010 razmotriti automatsko spremanje slika i zvukova u mapu aktivnog DM projekta. U fazi 02 definirati vezu s projektom, a u fazi 06 prikaz mape uz 00-012. **Status:** riješeno u [00-021](#00-021--materijali-kampanje-i-global-asset-library).

### 00-021 · Materijali kampanje i Global Asset Library
2026-12-12 · Odluka · Zaključuje 00-020. U sučelju koristimo naziv kampanja umjesto projekt. Slike i zvukovi dodani u aktivnu kampanju dostupni su u njezinoj mapi i u DM-ovoj zajedničkoj zbirci Global Asset Library za ponovnu uporabu u drugim kampanjama.

### 00-022 · Izvoz i uvoz kampanje
2026-12-12 · Odluka · Export Campaign sprema cijelu kampanju sa svim pripadajućim materijalima, uključujući one koje koristi iz zajedničke zbirke. Import Campaign obnavlja kampanju i veze s materijalima i na drugom računalu.

### 00-023 · Prijava, profil i pozivni kod
2026-12-12 · Odluka · Za prijavu su dovoljni korisničko ime i lozinka bez dodatne potvrde. Na profilu se bira DM ili igrač, ovlasti ovise o kampanji prema 00-016, a za pridruživanje služi generirani pozivni kod.

### 00-024 · Gostovanje bez spremanja
2026-12-12 · Odluka · Gostovanje je sporedna opcija uz upozorenje prije ulaska da se podaci i rad gosta ne spremaju. U fazi 02 razjasniti kako tretirati posljedice gostovih poteza u zajedničkom stanju i dnevniku iz 00-015. **Status:** razjašnjeno u [02-004](#02-004--gostovanje-i-povezivanje-računa).

### 00-025 · Struktura kampanje i sesija
2026-12-12 · Odluka · Kampanja povezuje priču, likove, svijet, materijale i sesije. Priča se dijeli na poglavlja i scene s odlukama i posljedicama, a sesije zasebno bilježe stvarni tijek igre kroz scene, dnevnik i sažetak.

### 00-026 · Vremenska traka kampanje
2026-12-12 · Odluka · DM po potrebi otvara i skriva vremensku traku važnih događaja kroz sve sesije. Svaki događaj vodi do odgovarajućeg mjesta u dnevniku radi lakšeg pronalaženja.

### 00-027 · Proširenje profila
2026-12-12 · Za kasnije · Pri dizajnu profila u fazi 03 ostaviti prostor za statistike i odabir likova iz više kampanja. O uvođenju tih mogućnosti odlučiti nakon izrade osnovnog profila.

### 00-028 · Pravila i licence
2026-12-12 · Odluka · Modularna pravila odvajaju izdanja 2014. i 2024. od Homebrewa i izračune od sučelja. Provjereni su [SRD 5.1 i 5.2.1](https://www.dndbeyond.com/srd) pod CC BY 4.0, uz navođenje izvora, licence i izmjena uključujući prijevode.

### 00-029 · Vlasništvo i kompatibilnost likova
2026-12-12 · Odluka · Za 00-017 prvo se bira izdanje pravila ili Homebrew, a vođene provjere ostaju za fazu 05, a autor zadržava izvornik u Character Library uz odabranog lika, može koristiti dostupne materijale te uvoziti, izvoziti, duplicirati i arhivirati likove. Kampanja koristi zasebnu kopiju kompatibilnog lika, a Homebrew traži izričito dopuštenje kampanje.

### 00-030 · Spremanje i oporavak
2026-12-12 · Odluka · Ikona otvara status i opcije automatskog i ručnog spremanja, poništavanja i ponavljanja, kontrolnih točaka, koša i sigurnosnih kopija. Samo DM može vratiti cijelu kampanju.

### 00-031 · Glasanje
2026-12-12 · Za kasnije · DM pokreće glasanje i određuje koji igrači smiju glasati o pojedinom pitanju. Detalje razraditi u fazi 04 uz odobrenja. **Dovršeno:** [04-018](#04-018--glasanje-i-odabir-glasača).

### 00-032 · Sinkronizacija i odobrenja
2026-12-12 · Odluka · Dopuna 01-001. Poslužitelj provjerava ovlasti, identifikator radnje i verziju podataka te bilježi autora i promjenu. Ograničene izmjene lista čekaju DM-ovo odobrenje ili odbijanje uz obavijest igraču.

### 00-033 · Vidljivost i Whisper
2026-12-12 · Odluka · Sadržaj može biti za DM-a, sve, odabrane igrače, vlasnika i DM-a ili skriven do otkrivanja. Whisper omogućuje privatne poruke između DM-a i igrača.

### 00-034 · Odluke i posljedice
2026-12-12 · Odluka · Odluke i stanje kampanje uvjetuju scene, dijaloge i događaje. DM može zaobići uvjet i unaprijed uključiti automatsko pokretanje događaja u Story Modeu.

### 00-035 · Pregled borbe
2026-12-12 · Odluka · Podržati spremljene susrete, inicijativu, runde, grupe, skrivene i naknadne sudionike, HP, efekte, koncentraciju, sposobnosti i provjere smrti. U fazi 04 prikazati detalje na zahtjev te omogućiti pauzu, različite završetke, nagrade i zapis borbe.

### 00-036 · Inventar, trgovina i valute
2026-12-12 · Odluka · Osobni i zajednički inventar prate količinu, težinu, opremu, potrošnju, svojstva i slike, a kampanja ima vlastite valute s izborom simbola i ikona novčića. Razmjene igrača i trgovina s NPC-evima ovise o pravilima izdanja i po potrebi traže DM-ovu odluku o dodatnoj radnji.

### 00-037 · Zajednički zvuk
2026-12-12 · Odluka · DM i igrači čuju javnu reprodukciju i tijekom streama, a preslušavanje ostaje privatno. Kanali Master, Music, Ambience, Sound Effects i Voice imaju pristup pripadajućim naprednim postavkama ispod izbornika, uključujući petlje, prijelaze, favorite, prečace, nasumičnu reprodukciju, automatizaciju scena i Stop All.

### 00-038 · Interaktivne mape
2026-12-12 · Odluka · Magla je početno isključena, DM je može uključiti pri izradi, a kontrole su dostupne tijekom igre za DM, zajednički i pojedinačni prikaz. Predvidjeti pomicanje, zumiranje, mreže, mjerenje, tokene, ping, crtanje, skrivene i interaktivne objekte te povezane mape i tragove, a dinamično osvjetljenje razmotriti nakon osnovnih mapa u fazi 08.

### 00-039 · Sučelje i uređaji
2026-12-12 · Odluka · Podrška samo za stolna i prijenosna računala uz Story, Combat i Preparation Mode. Paneli se pomiču, zaključavaju, minimiziraju, mijenjaju veličinu i spremaju u rasporede uz reset, puni zaslon, veličinu teksta, teme, prečace i globalnu pretragu.

### 00-040 · Plan održavanja
2026-12-12 · Napredak · Za 00-O predložen je plan verzioniranja koda, baze i izvoza, testova ovlasti, migracije na kopiji i provjerenog povratka. Konkretni alati i učestalost kopija ostaju otvoreni za fazu 01. **Status:** plan potvrđen u [00-041](#00-041--potvrđen-plan-održavanja).

### 00-041 · Potvrđen plan održavanja
2026-12-12 · Odluka · Prihvaćen je plan 00-040 s Gitom, verzijama aplikacije, baze i formata, odvojenim razvojnim i stabilnim okruženjem, zaštitom podataka, dokumentacijom i automatiziranim testovima. Provjeravati migracije i povrat kopija, uz kontrolne točke svakih 15 minuta aktivne igre, zadnjih deset privremenih točaka te kopije prije i nakon sesije i prije rizičnih promjena.

### 00-042 · Opseg v1.0 za Neon Saints
2026-12-12 · Odluka · Lokalna v1.0 mora omogućiti cijelu pripremljenu kampanju Neon Saints sa svim dogovorenim funkcijama igre i pripremljenim likovima DOC, HEX, REX-09 i RIOT. Provjeriti svih sedam scena i grananja, igranje na više računala, spremanje, nastavak i završni sažetak, a objavu planirati kad hosting bude dostupan.

### 00-043 · Kreiranje nakon v1.0
2026-12-12 · Za kasnije · Izrada novih kampanja i novih likova iz 00-002, 00-016, 00-017 i 00-029 odgađa se do planiranja prve nadogradnje nakon v1.0. U v1.0 ostaju odabir i uređivanje pripremljenih likova, kopije za igru i DM-ovo upravljanje susretima.

### 00-044 · Objava na GitHubu
2026-12-23 · Odluka · Prema 00-041 projekt se objavljuje na javnom repou github.com/BM0-txt/crit-happend, grana main, uz očuvanu lokalnu točku 16b7676. Korisnik je odlučio uključiti Music i Sounds te potpisivati commitove GitHub noreply adresom. Sounds ima Kenney CC0 licencu, a za 18 pjesama u Music treba dopisati autore i licence.

## 01 – Arhitektura aplikacije i struktura foldera

### 01-001 · Zajednički poslužitelj sesije
2026-12-12 · Napredak · U razgovoru „00 – Glavni plan i evidencija razvoja” za 00-013 definirana je arhitektura s jednim poslužiteljem za lokalni ili web rad, provjerom uloga, zajedničkom bazom i WebSocket vezom. Svaka potvrđena promjena i pripadajući događaj spremaju se zajedno, a po povratku veze klijent dohvaća propuštene događaje prema rednom broju.

### 01-002 · Lokalno okruženje i redoslijed izrade
2026-12-12 · Napredak · U razgovoru „00 – Glavni plan i evidencija razvoja” provjereni su Node.js 24.22.3, Git i SQLite u memoriji, a npm nije pronađen u putanji. Za fazu 01 predloženi su React, Vite, TypeScript, Node.js, Fastify, WebSocket i SQLite, odvojena pohrana aktivnih podataka te prva provjera sa scenom Posljednja stanica.

### 01-003 · Provjera projektnog direktorija
2026-12-12 · Napredak · U korijenu su samo AGENTS.md i EVIDENCIJA.md. Git repozitorij još nije inicijaliziran, a npm iz 01-002 i dalje nije dostupan u putanji.

### 01-004 · Potvrđena arhitektura
2026-12-12 · Odluka · Prihvaćeni su prijedlozi 01-A do 01-F iz 01-002 s Reactom, Viteom, TypeScriptom, CSS Modules, Node.js, Fastifyjem, WebSocketom, SQLiteom, Gitom, Vitestom i Playwrightom. Odobreni su lokalna pohrana i instalacija potrebnih alata, struktura direktorija i zasebno pokretanje igre i razvoja.

### 01-005 · Lokalni prototip
2026-12-12 · Napredak · Postavljena je struktura projekta i pripremljeni su SETUP, START-GAME i START-DEV. Na probnom poslužitelju dva lokalna klijenta potvrdila su sinkronizaciju D20, odbijanje zastarjele i ponovljene radnje te oporavak iz SQLitea, a HR/EN logika provjerena je simulacijom.

### 01-006 · Prepreke pri instalaciji
2026-12-12 · Prepreka · Nastavak 01-003. Okruženje odbija stvaranje .git, npm nije dostupan, registar nije mrežno dostupan i Edge se zatvorio prije provjere pa u fazi 01 ostaju instalacija, izgradnja, provjera pokretača, preglednika i lokalne mreže. **Status:** djelomično riješeno u [01-007](#01-007--ispravak-pokretanja-iz-mape-dd).

### 01-007 · Ispravak pokretanja iz mape D&D
2026-12-12 · Napredak · Nastavak 01-006. Git, Node.js 26.15.0 i paketi su instalirani, a nakon izravnog pozivanja alata kroz Node prošli su Vite build, test sinkronizacije i Vitest. Ostaju provjere pokretača, preglednika i LAN-a. **Status:** razvojni prikaz potvrđen u [01-009](#01-009--provjera-razvojnog-prikaza).

### 01-008 · Sigurnosna upozorenja razvojnih paketa
2026-12-12 · Prepreka · Instalacijski zapis navodi Vitest i Tinypool. U fazi 01 provjeriti nadogradnju i ponoviti npm audit kad registar bude dostupan. Nastavak u [01-014](#01-014--završna-provjera-prototipa). **Status:** riješeno u [01-015](#01-015--završetak-faze-01).

### 01-009 · Provjera razvojnog prikaza
2026-12-12 · Napredak · Nastavak 01-007. Danijelova snimka potvrđuje prikaz scene Posljednja stanica, četiriju likova, statusa Povezano / Razvoj i rezultata 15 za bacanje #2 u pregledniku. Pristup s drugog računala još nije provjeren.

### 01-010 · Sinkronizacija u dva prozora
2026-12-12 · Napredak · Nakon 01-009 Danijel je potvrdio da se rezultat D20 i redni broj bacanja ažuriraju u oba prozora na istom računalu. Provjera veze između računala ostaje otvorena.

### 01-011 · Spremanje bacanja nakon ponovnog pokretanja
2026-12-12 · Napredak · Nakon testa 01-010 Danijel je potvrdio da su rezultat D20 i redni broj bacanja ostali isti nakon gašenja i ponovnog pokretanja razvojnog poslužitelja.

### 01-012 · Neovisni jezici i Wi-Fi test
2026-12-12 · Napredak · Danijel potvrđuje da promjena jezika u jednom otvorenom prozoru ne mijenja drugi. START-LAN-TEST.bat pokreće privremenu sesiju na privatnoj Wi-Fi adresi, a tri probna klijenta na istom računalu primila su isto bacanje. Provjera s mobitelima još je otvorena. **Status:** potvrđeno u [01-013](#01-013--sinkronizacija-na-tri-uređaja).

### 01-013 · Sinkronizacija na tri uređaja
2026-12-12 · Dovršeno · Wi-Fi test iz 01-012 prošao je na računalu i dva mobitela. Danijel je potvrdio da se promjene sa svakog uređaja prikazuju na sva tri.

### 01-014 · Završna provjera prototipa
2026-12-12 · Napredak · Dopunjena je dokumentacija i prošli su izgradnja, test sinkronizacije i jedinični test s postojećim paketima. Za 01-008 pripremljen je FINISH-01.bat jer okruženje ne može pristupiti npm registru ni zapisati .git/index.lock pa nadogradnja, audit i prva Git kontrolna točka još nisu potvrđeni. **Status:** riješeno u [01-015](#01-015--završetak-faze-01).

### 01-015 · Završetak faze 01
2026-12-12 · Dovršeno · Zaključeni su 01-008 i 01-014. Nakon nadogradnje Vitesta na 4.1.12 prošli su npm audit, izgradnja i testovi te je izrađena prva lokalna Git kontrolna točka 16b7676 za prototip Neon Saints.

## 02 – Baza podataka

### 02-001 · Početak faze i pregled baze
2026-12-12 · Napredak · Nakon 01-015 potvrđena je Git kontrolna točka 16b7676. Prototip u SQLiteu čuva samo bacanja D20 u tablici rolls, a LAN test koristi privremenu bazu u memoriji.

### 02-002 · Neovisne igre i grananje napretka
2026-12-12 · Odluka · Za 02-A potvrđena je opcija C. Ista kampanja podržava više neovisnih igara s vlastitim likovima, odlukama i dnevnikom, a dupliciranjem napretka može se nastaviti drugim putem bez promjene izvorne igre ili predloška kampanje.

### 02-003 · Ovlasti po igri i pomoćni DM
2026-12-12 · Odluka · 02-B1 C. Korisnik može biti DM u jednoj igri i igrač u drugoj. Glavni DM može dodati pomoćnog DM-a (Co-DM) i odrediti njegove ovlasti.

### 02-004 · Gostovanje i povezivanje računa
2026-12-12 · Odluka · 02-B2 C dopunjuje 00-024. Gost nema trajni profil, ali njegove odluke, promjene lika i posljedice ostaju u igri i dnevniku, a naknadno povezivanje s registriranim računom traži odobrenje DM-a.

### 02-005 · Kontrola pristupa igri
2026-12-12 · Odluka · 02-B3 C. DM bira je li za ulazak dovoljan pozivni kod ili treba i njegovo odobrenje. Može zaključati igru, promijeniti kod, ukloniti igrača i zabraniti mu ponovni pristup.

### 02-006 · Vođenje sesija
2026-12-12 · Odluka · 02-C1 C. DM imenuje, zakazuje, pokreće, pauzira, nastavlja i završava sesije uz evidenciju prisutnosti i automatsko mjerenje trajanja. DM može urediti sažetak koji aplikacija automatski izrađuje iz dnevnika.

### 02-007 · Pozivnice za igru
2026-12-12 · Odluka · 02-C2 C. DM određuje rok valjanosti i najveći broj korištenja koda te može izdati pojedinačne pozivnice za određene igrače. Aplikacija generira poveznice i QR kodove te prikazuje aktivne i iskorištene pozivnice.

### 02-008 · Odsutni igrači
2026-12-12 · Odluka · 02-C3 C. Za svakog odsutnog igrača DM može privremeno povući lika iz igre, preuzeti kontrolu ili je povjeriti drugom igraču. Vlasništvo nad likom ostaje nepromijenjeno.

### 02-009 · Završetak i nastavak igre
2026-12-12 · Odluka · 02-C4 C. Prema 02-002 svaka se igra zasebno arhivira i može se ponovno aktivirati za nastavak priče s postojećim likovima. Završni pregled uključuje statistike, odluke i posljedice, a DM vidi i alternativne završetke.

### 02-010 · Grananje priče
2026-12-12 · Odluka · 02-D1 C. Poglavlja, scene i podscene podržavaju alternativne putove, sporedne zadatke, opcionalne događaje, skrivene scene i više završetaka. Pri povratku na lokaciju igra pamti promjene.

### 02-011 · Dugoročne posljedice odluka
2026-12-12 · Odluka · 02-D2 C. Odluke iz dnevnika utječu na dostupnost scena i dijaloga, reputaciju kod frakcija, odnose s pojedinim NPC-evima i stanje svijeta.

### 02-012 · Improvizacija tijekom igre
2026-12-12 · Odluka · 02-D3 C. DM može dodati privremene događaje, NPC-eve i posljedice, trajno ih spremiti u aktivnoj igri, povezati sa scenama i naknadno uređivati. Izvorna kampanja ostaje nepromijenjena.

### 02-013 · Pokretanje događaja
2026-12-12 · Odluka · 02-D4 C. Dopuna 00-034. DM za svaki događaj bira ručno pokretanje, obavijest ili automatsko izvršavanje prema uvjetima koji mogu kombinirati lokaciju, predmete, sudbinu NPC-a, protek vremena, bacanja i odluke.

### 02-014 · Vrijeme u svijetu igre
2026-12-12 · Odluka · 02-D5 C. DM može isključiti praćenje vremena ili koristiti prilagodljivi kalendar, izmjenu dana i noći, vremenska ograničenja zadataka, odbrojavanje i automatske događaje. Može ručno mijenjati datum i vrijeme te zaustaviti ili ubrzati protok vremena.

### 02-015 · Povijest razvoja lika
2026-12-12 · Odluka · 02-E1 C. Uz trenutno stanje čuvaju se napredovanje po razinama, promjene statistika i sposobnosti, ozljede, smrti, oživljavanja i važne odluke. Moguć je pregled ranijih stanja lika.

### 02-016 · NPC-evi i odnosi s igračima
2026-12-12 · Odluka · 02-E2 C. NPC ima ime, sliku, opis, statistike, osobnost, motivaciju, tajne i pripremljene dijaloge. Prate se susreti, odnosi s pojedinim likovima, frakcije, poznate informacije, raspored kretanja i osobni ciljevi.

### 02-017 · Predlošci i varijacije neprijatelja
2026-12-12 · Odluka · 02-E3 C. DM može duplicirati i uređivati pripremljene neprijatelje te koristiti predloške, varijacije težine, grupe, posebne sposobnosti, faze borbe s glavnim protivnikom i definirano ponašanje. Neprijatelji mogu promijeniti stranu tijekom susreta.

### 02-018 · Vidljivost podataka o liku
2026-12-12 · Odluka · 02-E4 C. Vidljivost se podešava po podatku, uključujući pravi identitet, HP, predmete, sposobnosti, osobne ciljeve i tajne. DM vidi sve podatke, a privatne DM bilješke ostaju skrivene igračima.

### 02-019 · Smrt i zamjena lika
2026-12-12 · Odluka · 02-E5 C. Preminuli lik može se arhivirati uz očuvanje povijesti i upravljanje preostalim predmetima te oživjeti ili zamijeniti. DM može vratiti preminulog lika kao NPC-a, duha ili neprijatelja.

### 02-020 · Pratitelji i dodatni likovi
2026-12-12 · Odluka · 02-E6 C. Uz DM-ovo dopuštenje igrač može kontrolirati više likova, pratitelje, ljubimce i prizvana bića sa zasebnim statistikama, inventarom i inicijativom. Za prizvana bića prati se trajanje prizivanja.

### 02-021 · Organizacija inventara
2026-12-12 · Odluka · 02-F1 C. Uz 00-036 inventar prati vrijednost predmeta i podržava prilagodljive kategorije, torbe i ugniježđene spremnike s ograničenjem kapaciteta, pretraživanje, favorite i automatsko grupiranje jednakih predmeta.

### 02-022 · Svojstva predmeta
2026-12-12 · Odluka · 02-F2 C. Predmeti imaju naziv, opis, sliku, vrijednost, rijetkost, uvjete korištenja, trajnost, preostala korištenja i mogućnost vezivanja uz lika (Attunement). Bonusi se automatski primjenjuju na list lika, a DM određuje što je vidljivo prije identifikacije, uključujući skrivene efekte i prokletstva.

### 02-023 · Trgovina s NPC-evima
2026-12-12 · Odluka · 02-F3 C. Trgovac ima svoj inventar, novac i cijene koje mogu ovisiti o reputaciji. Podržani su ručno određivanje cijena i prijenos predmeta, pregovaranje, popusti, obnova zaliha, otkup, skrivena ponuda i povijest transakcija.

### 02-024 · Razmjena između igrača
2026-12-12 · Odluka · 02-F4 C. Obje strane nude predmete i novac, mogu odustati do završetka te moraju ponovno potvrditi svaku izmijenjenu ponudu. Podržani su pokloni, DM-ovo odobrenje po potrebi i povijest razmjena.

### 02-025 · Zajednički inventar i plijen
2026-12-12 · Odluka · 02-F5 C. Igrači preuzimaju predmete iz zajedničkih spremnika prema pravima pristupa. Podržani su automatska podjela novca, zahtjevi za predmetima, glasanje i dodjela bacanjem kockice, a DM uvijek može ručno raspodijeliti plijen.

### 02-026 · Valute i ekonomija
2026-12-12 · Odluka · 02-F6 C. Kampanja podržava više valuta s vlastitim nazivima, simbolima i ikonama, različite tečajeve, ručnu i automatsku konverziju, dugovanja, bankovne račune i povijest transakcija. Nazivi valuta za Neon Saints ostaju otvoreni.

### 02-027 · Težina i preopterećenje
2026-12-12 · Odluka · 02-F7 C. DM bira između isključenog praćenja, automatskog izračuna težine s upozorenjem i automatske primjene posljedica preopterećenja na statistike prema pravilima kampanje.

### 02-028 · Izrada i nadogradnja predmeta
2026-12-12 · Odluka · 02-F8 C. Sustav uključuje recepte, nacrte, materijale, alate, provjere sposobnosti, vrijeme izrade, mogućnost neuspjeha, rastavljanje, popravke i nadogradnje. Može se potpuno isključiti za pojedinu kampanju.

### 02-029 · Inicijativa
2026-12-12 · Odluka · 02-G1 C. Pojedinačna i grupna inicijativa podržava ručni unos, automatsko bacanje, rješavanje izjednačenja, skrivene i naknadne sudionike te izmjene redoslijeda tijekom borbe.

### 02-030 · Upravljanje potezima
2026-12-12 · Odluka · 02-G2 C. Prate se trenutni i sljedeći sudionik, runde, kretanje, akcije, bonus akcije, reakcije i pripremljene akcije. Sustav obnavlja akcije prema pravilima, prikazuje upozorenja i podsjetnike, a DM može intervenirati i vratiti prethodni potez.

### 02-031 · Šteta i liječenje
2026-12-12 · Odluka · 02-G3 C. Uz ručne izmjene HP-a podržani su automatski izračuni štete i liječenja prema pravilima kampanje, uključujući privremeni HP, vrste štete, otpornosti, imunitete, ranjivosti i kritične pogotke. DM može pregledati izračun prije potvrde.

### 02-032 · Statusi i efekti
2026-12-12 · Odluka · 02-G4 C. Podržane su ručne oznake, unaprijed definirani i Homebrew statusi, praćenje izvora, trajanja i koncentracije, međudjelovanje efekata te automatska primjena posljedica i istek.

### 02-033 · Bacanje kockica
2026-12-12 · Odluka · 02-G5 C. Virtualne kockice podržavaju modifikatore, Advantage i Disadvantage, prilagođene formule uključujući kh i kl, spremljena i grupna bacanja, tajna DM bacanja, privatne rezultate i povijest. Moguć je ručni unos rezultata fizičkih kockica.

### 02-034 · Vidljivost borbe
2026-12-12 · Odluka · 02-G6 C. DM za svakog sudionika određuje vidljivost HP-a, AC-a, inicijative, imena, statusa, sposobnosti i rezultata bacanja. Zdravlje protivnika može se prikazati opisno uz prilagodljive raspone HP-a.

### 02-035 · Upravljanje neprijateljima
2026-12-12 · Odluka · 02-G7 C. Lokalna pravila predlažu ponašanje, a DM zadržava konačnu odluku i ručnu kontrolu. Podržani su prikaz dostupnih akcija, pripremljene sposobnosti, podsjetnici, faze glavnog protivnika, moral, predaja i bijeg.

### 02-036 · Smrt, nesvijest i oporavak
2026-12-12 · Odluka · 02-G8 C. Uz ručne oznake podržani su automatsko praćenje provjera smrti, stabilizacija, nesvijest, podsjetnici, oživljavanje i trajne posljedice prema pravilima kampanje. Kratki i dugi odmor obnavljaju odgovarajuće resurse prema pravilima.

### 02-037 · Ishodi i nastavak borbe
2026-12-12 · Odluka · 02-G9 C. DM može završiti borbu pobjedom, porazom, bijegom, predajom ili dogovorom te prekinutu borbu nastaviti u sljedećoj sesiji. Sustav automatski sažima borbu, prati statistike, posljedice za priču i reputaciju te podržava raspodjelu iskustva, plijena i drugih nagrada.

### 02-038 · Razina automatizacije
2026-12-12 · Odluka · 02-G10 C. DM tijekom igre može mijenjati unaprijed pripremljene postavke Manual, Assisted i Automatic ili spremiti vlastitu kombinaciju (Custom). Za svaki sustav zasebno bira ručni rad, prijedlog uz potvrdu ili automatsko izvršavanje.

### 02-039 · Pohrana materijala
2026-12-12 · Odluka · 02-H1 C. Aplikacija upravlja vlastitim spremištem datoteka. SQLite čuva identifikatore, lokacije, kategorije, verzije, veze s kampanjama i kontrolne vrijednosti za prepoznavanje duplikata.

### 02-040 · Uvoz datoteka i mapa
2026-12-12 · Odluka · 02-H2 C. Podržani su pojedinačni i skupni uvoz, povlačenje i ispuštanje te uvoz cijelih mapa s podmapama uz očuvanje strukture. Aplikacija prepoznaje vrste datoteka i duplikate te omogućuje pregled prije uvoza.

### 02-041 · Organizacija zbirke
2026-12-12 · Odluka · 02-H3 C. Uz kategorije, mape i podmape podržani su oznake, favoriti, nedavno korišteni materijali, pretraživanje, filtri, pametne zbirke i svrstavanje istog materijala u više kategorija. Način odabira podmapa u sučelju ostaje za fazu 06 prema 00-012.

### 02-042 · Duplikati i verzije
2026-12-12 · Odluka · 02-H4 C. Identične datoteke dijele pohranjeni primjerak. Čuva se povijest verzija, a zamjena se može primijeniti na odabranu kampanju ili sve povezane kampanje.

### 02-043 · Obrada i prikaz slika
2026-12-12 · Odluka · 02-H5 C. Uz očuvanje izvornika podržani su minijature, zumiranje, rotacija, cijeli zaslon, izrezivanje, promjena veličine, transparentnost i optimizacija za prijenos. DM bira vlastiti prikaz, sve ili odabrane igrače ili zajednički zaslon.

### 02-044 · Soundboard i zvučne kombinacije
2026-12-12 · Odluka · 02-H6 C. DM može spremiti kombinacije istodobnih zvukova s neovisnim glasnoćama, postupnim pojačavanjem i stišavanjem, preklapanjem prijelaza, petljama, nasumičnim intervalima, redoslijedom i grupama za zajedničko pokretanje.

### 02-045 · Uređivanje zvuka
2026-12-12 · Odluka · 02-H7 C. Prikaz zvučnog vala omogućuje precizno rezanje, odabir početka, kraja i petlje, podešavanje glasnoće, postupne prijelaze i normalizaciju. Više isječaka iz iste datoteke čuva se uz očuvanje izvornika.

### 02-046 · Sinkronizacija zvuka
2026-12-12 · Odluka · 02-H8 C. DM bira primatelje i način reprodukcije na jednom uređaju (Tabletop), na pojedinačnim računalima (Online) ili kombinirano (Hybrid). Podržani su lokalna glasnoća po kanalu za svakog igrača, predmemoriranje, sinkronizacija i nastavak nakon prekida veze.

### 02-047 · Materijali u igri
2026-12-12 · Odluka · 02-H9 C. Materijali se povezuju sa scenama, lokacijama, NPC-evima, predmetima, događajima, odlukama i borbama. DM bira ručno ili automatsko pokretanje.

### 02-048 · Održavanje zbirke
2026-12-12 · Odluka · 02-H10 C. Prije brisanja provjerava se uporaba i prikazuje upozorenje. Podržani su uklanjanje iz samo jedne kampanje, zamjena, koš s povratom, pronalaženje neiskorištenih datoteka i pregled zauzetog prostora.

### 02-049 · Povezane mape
2026-12-12 · Odluka · 02-I1 C. DM može klikom prelaziti između povezanih mapa različite razine detalja, od svijeta, grada i četvrti do lokacije, borbene mape i podmape.

### 02-050 · Mreža i mjerenje
2026-12-12 · Odluka · 02-I2 C. Podržane su kvadratna i šesterokutna mreža ili slobodno kretanje bez mreže, prilagodljiva polja, kalibracija prema slici te mjerenje putanje kroz više točaka u odabranim jedinicama. DM može sakriti mrežu igračima.

### 02-051 · Magla i istraženost
2026-12-12 · Odluka · 02-I3 C. Prema 00-038 magla je početno isključena. DM može zajednički ili pojedinačno otkrivati i skrivati područja prilagodljivim alatima, razlikovati neistraženo, istraženo, vidljivo i dostupno samo DM-u te vratiti prethodno stanje magle.

### 02-052 · Tokeni i kontrola kretanja
2026-12-12 · Odluka · 02-I4 C. DM po tokenu određuje ovlasti i slobodno, odobreno ili zaključano kretanje. Tokeni se povezuju s listovima likova, prikazuju HP i statuse prema ovlastima te podržavaju promjenu veličine, rotaciju, planiranje putanje, mjerenje kretanja, povrat pozicije i grupno pomicanje.

### 02-053 · Interaktivni objekti
2026-12-12 · Odluka · 02-I5 C. Objekti imaju opis, informacije, stanje, uvjete interakcije, provjere sposobnosti i povezane događaje. Promjene ostaju spremljene nakon odlaska s lokacije.

### 02-054 · Slojevi mape
2026-12-12 · Odluka · 02-I6 C. DM može zasebno zaključati slojeve, mijenjati vidljivost, prozirnost i redoslijed. Slojevi obuhvaćaju pozadinu, mrežu, okoliš, objekte, tokene, efekte, maglu, crteže i privatne DM informacije.

### 02-055 · Crtanje i oznake
2026-12-12 · Odluka · 02-I7 C. DM i igrači prema ovlastima koriste boje po igraču, strelice, tekst, oblike, ping i privatne, trajne ili privremene oznake. Privremeni crteži mogu automatski nestati.

### 02-056 · Mapa u borbi
2026-12-12 · Odluka · 02-I8 C. Mapa povezuje tokene s inicijativom, preostalim kretanjem, dosegom, preprekama, statusima i područjima djelovanja u obliku kruga, kvadrata, stošca, linije, prstena ili prilagođenog oblika. DM može pregledati i ispraviti odabir zahvaćenih tokena prije potvrde.

### 02-057 · Prikazi igrača
2026-12-12 · Odluka · 02-I9 C. Igrači neovisno pomiču i zumiraju mapu, a DM može privremeno usmjeriti ili zaključati kameru svima ili pojedincu te provjeriti perspektivu igrača. Razdvojene skupine mogu vidjeti različite mape uz zaseban prikaz za televizor ili projektor.

### 02-058 · Spremanje stanja mape
2026-12-12 · Odluka · 02-I10 C. Svaka igra zasebno čuva tokene, maglu, individualnu vidljivost, crteže, izmjene objekata, aktivne efekte i stanje povezanih događaja. DM može spremiti kontrolnu točku, vratiti stanje mape ili resetirati pojedine slojeve.

### 02-059 · Automatski dnevnik igre
2026-12-12 · Odluka · 02-J1 C. Dnevnik automatski bilježi relevantne promjene, bacanja i borbe uz kategoriju, vrijeme, autora, prethodno i novo stanje, povezane likove i lokacije te omogućuje filtriranje.

### 02-060 · Brzi unos događaja
2026-12-12 · Odluka · 02-J2 C. Quick Event sprema rečenicu tipkom Enter uz automatsku vezu sa scenom, sesijom i vremenom. Kategorija, važnost, likovi, posljedice, vidljivost i uključivanje u sažetak dodatne su mogućnosti.

### 02-061 · Bilješke
2026-12-12 · Odluka · 02-J3 C. DM i igrači imaju privatne, zajedničke i selektivno dijeljene bilješke s oblikovanjem teksta, slikama, poveznicama, kategorijama, pretraživanjem, prikvačivanjem i vezama s elementima kampanje.

### 02-062 · Kanali i poruke
2026-12-12 · Odluka · 02-J4 C. Uz zajednički chat i Whisper podržani su privatni i grupni razgovori, tematski i prilagođeni kanali, slanje slika i predmeta, reakcije, odgovori i označavanje korisnika.

### 02-063 · Privatnost poruka između igrača
2026-12-12 · Odluka · 02-J5 C. Zadano privatne poruke vide samo sudionici. Pri pripremi igre DM određuje jesu li privatne poruke među igračima dopuštene i ima li u njih uvid, a prije slanja igrači jasno vide tko može pročitati poruku.

### 02-064 · Postupno otkrivanje informacija
2026-12-12 · Odluka · 02-J6 C. DM može otkrivati informacije postupno, pojedincima ili svima, uz različite opise za različite igrače, uvjete otkrivanja i evidenciju tko je što otkrio.

### 02-065 · Zadaci i ciljevi
2026-12-12 · Odluka · 02-J7 C. Glavni, sporedni, skriveni i osobni zadaci imaju opise, podzadatke, uvjete, rokove, nagrade, povezane NPC-eve, lokacije i alternativne ishode. Prate se zaključani, dostupni, aktivni, pauzirani, završeni, neuspješni, napušteni i istekli zadaci.

### 02-066 · Sažeci sesije
2026-12-12 · Odluka · 02-J8 C. Iz dnevnika, odluka, borbi, zadataka i otkrića lokalno se predlošcima generiraju zasebni sažeci za DM-a, grupu i pojedince te kratki uvod u sljedeću sesiju. DM može urediti sažetke prije dijeljenja uz poštovanje vidljivosti.

### 02-067 · Interaktivna vremenska traka
2026-12-12 · Odluka · 02-J9 C. Kroz sve sesije prikazuju se stvarno vrijeme i vrijeme igre, odluke, povezane posljedice i grananja s vezama na dnevnik. DM filtrira po igraču, NPC-u, lokaciji, sesiji, zadatku, odluci, posljedici i važnosti.

### 02-068 · Centar obavijesti
2026-12-12 · Odluka · 02-J10 C. Iskačuće obavijesti i povijest prilagođavaju se po korisniku, kategoriji i prioritetu. Podržani su zvučni signali, potvrda primitka, odgoda podsjetnika, nepročitane obavijesti i način Ne ometaj.

### 02-069 · Izvoz dnevnika i sažetaka
2026-12-12 · Odluka · 02-J11 C. Izvoz u TXT, PDF, HTML, Markdown i JSON omogućuje izbor sesija, kategorija, slika, statistika i razine vidljivosti. DM može izvesti cijelu kroniku ili verziju za igrače koja automatski izostavlja skrivene informacije.

### 02-070 · Automatsko spremanje
2026-12-12 · Odluka · 02-K1 C. Potvrđena promjena i događaj odmah se spremaju u istoj transakciji. Tekst se sprema nakon kratke pauze uz prikaz stanja spremanja i veze.

### 02-071 · Poništavanje i ponavljanje
2026-12-12 · Odluka · 02-K2 C. Povijest prikazuje autora, vrijeme, promjene i posljedice. Selektivno poništavanje i ponavljanje čuva nepovezane radnje te upozorava na ovisnosti.

### 02-072 · Ručne kontrolne točke
2026-12-12 · Odluka · 02-K3 C. Imenovane točke s opisom, datumom, scenom, pregledom mape, sudionicima i statistikom omogućuju grananje igre. Izuzete su iz ograničenja deset privremenih točaka iz 00-041.

### 02-073 · Sigurnosne kopije
2026-12-12 · Odluka · 02-K4 C. Kopije baze, kampanje s materijalima ili cijele pohrane podržavaju potpune i inkrementalne kopije, provjeru ispravnosti, kompresiju, pregled prostora, izbor lokacije i dodatni disk. Prije nadogradnje izrađuje se kopija.

### 02-074 · Selektivni oporavak
2026-12-12 · Odluka · 02-K5 C. DM može vratiti bazu, kampanju, igru, sesiju, lika, inventar, mapu, borbu, bilješke, NPC-eve ili materijale. Prije potvrde provjeravaju se veze i prikazuju razlike, a prije povrata automatski se kopira trenutno stanje.

### 02-075 · Prekid veze
2026-12-12 · Odluka · 02-K6 C. Klijent čuva nacrte, bilješke i predmemorirani prikaz lika, automatski se ponovno povezuje i dohvaća propuštene promjene. Dopuštene izmjene čekaju provjeru konflikata, a trgovina, potvrda borbenog poteza i zajednička bacanja zahtijevaju poslužitelj.

### 02-076 · Istodobne izmjene
2026-12-12 · Odluka · 02-K7 C. Kompatibilne izmjene spajaju se automatski. Sukobljene verzije prikazuju se za razrješenje, a DM odlučuje o zajedničkom stanju.

### 02-077 · Koš za smeće
2026-12-12 · Odluka · 02-K8 C. Koš prikazuje sadržaj, datum, autora, lokaciju i veze uz pojedinačni ili skupni povrat. Zadano zadržavanje od 30 dana može se promijeniti ili isključiti automatsko pražnjenje.

### 02-078 · Oporavak nakon rušenja
2026-12-12 · Odluka · 02-K9 C. Nakon nepravilnog gašenja aplikacija provjerava integritet, oporavlja potvrđene promjene i pronalazi nacrte. Nudi nastavak, pregled oporavka ili učitavanje kontrolne točke odnosno ispravne kopije.

### 02-079 · Prijenos i nadogradnja baze
2026-12-12 · Odluka · 02-K10 C. Verzionirani paketi kampanje uključuju pregled prije uvoza, provjeru kompatibilnosti i duplikata, migracije podržanih starijih verzija i mogućnost povratka nakon neuspješne nadogradnje.

### 02-080 · Prva migracija prototipa
2026-12-12 · Napredak · Za 02-L izrađeni su početni dijagram, SQL migracija i poslužiteljski sloj za kampanju, scenu, predloške i kopije likova, igre, sesije i događaje. Lokalni campaign.json sadrži početnu scenu i četiri imena, a puni sadržaj i statistike još nisu uvezeni.

### 02-081 · Provjera migracije i dnevnika
2026-12-12 · Napredak · Na privremenim bazama prošla su četiri Node testa i jedan Vitest test, uključujući čitanje kopije stare baze, povrat nakon pogreške, zajednički upis bacanja i događaja, izolaciju sesija i sinkronizaciju nakon ponovnog pokretanja. Aktivna baza nije mijenjana tijekom provjera.

### 02-082 · Računi i prijava
2026-12-12 · Napredak · Za 02-L.B migracija 002 uvodi račune, profile HR/EN, prijavu, odjavu i povijest promjena. Lokalni API koristi scrypt i tokene s rokom od 12 sati, a prva dodjela DM-a za preview zahtijeva DND_SETUP_KEY.

### 02-083 · Ovlasti i vlasništvo po igri
2026-12-12 · Napredak · DM dodjeljuje članstva, gostujući pristup i vlasništvo nad likovima te Co-DM prava čitanja i uređivanja listova. Izmjena lista zasad pokriva nadimak uz provjeru verzije, a javni D20 prototip ostaje odvojen od računa.

### 02-084 · Testovi računa i migracije 002
2026-12-12 · Napredak · Na privremenim bazama prošlo je sedam Node testova i jedan Vitest test, uključujući nadogradnju v1, prijavu, istek, odjavu, izolaciju igara i promjenu ovlasti. Prošla je stroga TypeScript provjera modula računa i pohrane.

### 02-085 · Igre i grananje napretka
2026-12-12 · Napredak · 02-L.C i migracija 003 uvode odvojene igre Neon Saints, kopiranje trenutnog napretka, arhiviranje i nastavak. Nova grana zadržava povijest i listove, aktivnu sesiju pauzira, a pristup i dodjelu vlasnika u početku ima samo DM.

### 02-086 · Sesije i privremena kontrola likova
2026-12-12 · Napredak · API podržava raspored, početak, pauzu, nastavak, trajanje, završetak, prisutnost i privremenu kontrolu bez promjene vlasništva. DM dobiva osnovne brojke i može urediti popis događaja, dok puni sažeci ovise o dnevniku i priči.

### 02-087 · Pozivnice i povezivanje gostovanja
2026-12-12 · Napredak · Lokalni API podržava ograničene i ciljane kodove, poveznice i QR, odobravanje, opoziv, zaključavanje, uklanjanje, zabrane i prijenos gostovanja uz potvrdu DM-a. Otvaranje poveznica u sučelju i pristup računima preko LAN-a još nisu povezani.

### 02-088 · Provjera migracije 003 i pristupa
2026-12-12 · Napredak · Na privremenim bazama prošlo je 11 Node testova i jedan Vitest test te stroga TypeScript provjera serverskih modula. Provjereni su nadogradnja v2, izolacija grane, trajanje, privremene ovlasti, gostovanje, zabrane i ograničenja pozivnica, uključujući novu prijavu nakon isteka stare.

### 02-089 · Listovi likova i povijest
2026-12-12 · Napredak · 02-L.D i migracija 004 uvode podatke lista, provjere unosa i snimke verzija od prvog poznatog stanja. Nova grana kopira listove i povijest bez neriješenih zahtjeva.

### 02-090 · Vidljivost i odobrenja izmjena
2026-12-12 · Napredak · DM upravlja vidljivošću po poljima, a privatne DM bilješke ostaju zaštićene i u povijesti. Igrači mogu odmah promijeniti nadimak, dok ostale dopuštene izmjene čekaju DM odluku uz provjeru verzije i ovlasti.

### 02-091 · NPC-evi, neprijatelji i pratitelji
2026-12-12 · Napredak · Dodani su zasebni likovi po igri, odnosi, varijacije, kopiranje i povratak preminulog lika kao NPC-a, duha ili neprijatelja. Pratitelj može naslijediti kontrolu povezanog lika, a automatizacija inventara i borbe slijedi u 02-L.F i 02-L.G.

### 02-092 · Provjera migracije 004 i listova
2026-12-12 · Napredak · Na privremenim bazama prošlo je 15 Node testova i jedan Vitest test te stroga TypeScript provjera serverskih modula. Provjereni su prijenos v3, privatnost povijesti, odobrenja, prekid upisa, grananje i privremene ovlasti.

### 02-093 · Scene i grananje priče
2026-12-12 · Napredak · Migracija 005 i API za 02-L.E odvajaju scene, podscene, dijaloge, zadatke, odluke i završetke po igri. Grana nasljeđuje trenutno stanje i dnevnik, a igrači vide samo objavljeni sadržaj.

### 02-094 · Odluke i automatski događaji
2026-12-12 · Napredak · DM može bilježiti improvizacije, mijenjati reputaciju, odnose i lokacije te zaobići uvjete. Jednokratni događaji podržavaju ručno pokretanje, obavijesti i automatsko ulančavanje, dok se podaci o predmetima i bacanjima do 02-L.F i 02-L.G unose ručno. **Status:** predmeti povezani u [02-097](#02-097--inventar-oprema-i-priča), bacanja ostaju za 02-L.G. **Dovršeno:** bacanja povezana u [02-101](#02-101--kockice-i-uvjeti-priče).

### 02-095 · Kalendar i rokovi
2026-12-12 · Napredak · Prilagodljivi kalendar podržava dan i noć, rokove, odbrojavanje, pauzu i brzinu. Vrijeme napreduje DM naredbom, a uvjeti se provjeravaju pri radnji u priči ili izričito nakon vanjskih promjena.

### 02-096 · Provjera migracije 005 i priče
2026-12-12 · Napredak · Na privremenim bazama prošlo je 19 Node testova i jedan Vitest test te stroga TypeScript provjera serverskih modula. Provjereni su prijenos v4, ponovno pokretanje, skrivena scena, uvjeti, posljedice, grananje i poništavanje radnje nakon greške pri upisu.

### 02-097 · Inventar, oprema i priča
2026-12-12 · Napredak · 02-L.F i migracija 006 uvode osobne i zajedničke spremnike, torbe, prava pristupa, težinu i izračunate bonuse na listu. Promjena posjedovanja povezuje uvjete priče iz 02-094 s inventarom, dok povezivanje bacanja ostaje za 02-L.G.

### 02-098 · Trgovina, valute i izrada
2026-12-12 · Napredak · Dodani su trgovci s popustom prema reputaciji, obostrana potvrda razmjene, podjela plijena, glasanje, tečajevi, banke, dugovi i recepti. DM zasad ručno obnavlja zalihe i dogovara cijene, a predmeti s trajnošću ili brojem korištenja trebaju zasebne identifikatore.

### 02-099 · Provjera migracije 006 i trgovine
2026-12-12 · Napredak · Na privremenim bazama prošla su 23 Node testa, jedan Vitest test i stroga TypeScript provjera serverskih modula. Provjereni su prijenos v5, očuvanje sredstava nakon greške, ovlasti, kapacitet, bonusi, glasanje, konverzija, izrada i grananje.

### 02-100 · Susreti, inicijativa i potezi
2026-12-12 · Napredak · 02-L.G i migracija 007 dodaju spremljene susrete, inicijativu, grupe, skrivene i naknadne sudionike, redoslijed, radnje, pauzu i nastavak. Povrat zadnjeg prijelaza poteza ne poništava izmjene lista.

### 02-101 · Kockice i uvjeti priče
2026-12-12 · Napredak · Dovršena veza bacanja iz 02-094. DM može povezati pojedinačno bacanje s uvjetom priče, a formule, fizičke vrijednosti, grupna i privatna bacanja imaju odvojene provjere i povijest.

### 02-102 · Efekti, oporavak i nagrade
2026-12-12 · Napredak · Borba koristi opremu i listove, prati HP, efekte, koncentraciju, provjere smrti i resurse susreta. Ishod, iskustvo, plijen i posljedice spremaju se zajedno, dok posebna pravila izdanja i izbor nagrada ostaju pod nadzorom DM-a.

### 02-103 · Provjera migracije 007 i borbe
2026-12-12 · Napredak · Prošlo je 30 Node testova, jedan Vitest test i stroga TypeScript provjera serverskih modula. Na privremenim bazama provjereni su prijenos v6, ponovno otvaranje, privatnost, nastavak borbe i poništavanje dodjele nagrada nakon pogreške.

### 02-104 · Pohrana i zajednička zbirka
2026-12-12 · Napredak · 02-L.H i migracija 008 dodaju skupni uvoz s pregledom, podmapama, kategorijama, oznakama, favoritima i spremljenim filtrima. Identične datoteke dijele pohranu prema SHA-256, uz odvojene zbirke DM-ova.

### 02-105 · Verzije i pristup materijalima
2026-12-12 · Napredak · Lokalna zamjena čuva izvornik zbirke, a globalna se blokira ako je materijal povezan s arhiviranom igrom. Zamjena i grananje vraćaju privatni prikaz, a koš prima samo nepovezane materijale.

### 02-106 · Soundboard i povezivanje scena
2026-12-12 · Napredak · Poslužitelj sprema isječke, kombinacije, glasnoće članova i stanje reprodukcije te ga mijenja pri prijelazu scena. Klijentska obrada slika i zvuka, reprodukcija i provjera sinkronizacije uređaja ostaju za fazu 06.

### 02-107 · Provjera migracije 008 i materijala
2026-12-12 · Napredak · Na privremenim bazama i testnim datotekama prošlo je 35 Node testova, jedan Vitest test i stroga TypeScript provjera. Provjereni su prijenos v7, očuvanje pauzirane borbe, duplikati, privatnost, verzije, čitanje dijela datoteke i poništavanje neuspjelog uvoza.

### 02-108 · Interaktivne mape i migracija 009
2026-12-13 · Napredak · Ugrađen je poslužiteljski dio 02-L.I za mape, vidljivost, crtanje, kretanje u borbi i događaje priče. Kopija igre dobiva prazne osobne prikaze i zahtjeve za kretanje.

### 02-109 · Provjera mapa
2026-12-13 · Napredak · Prošla su 43 Node testa, jedan Vitest test i stroga TypeScript provjera. Na privremenim bazama provjereni su prijenos v8, kopiranje igre, zaštita slike, događaj priče i poništavanje neuspjelog pomaka u borbi.

### 02-110 · Prikaz mape pod maglom
2026-12-13 · Odgoda · U fazi 08 izraditi sučelje i djelomično otkrivanje pozadine. Dok je magla uključena, poslužitelj igračima uskraćuje izvornu sliku. **Dovršeno na Windowsu:** [08-010](#08-010--pozadina-karte-pod-maglom).

### 02-111 · Dnevnik i bilješke
2026-12-13 · Napredak · Prvi dio 02-L.J i migracija 010 povezuju povijest priče, borbe, bacanja, inventara, mapa i listova. Brzi događaji spremaju scenu, aktivnu sesiju i uključeno vrijeme igre, a bilješke podržavaju uređivanje, oznake i odabir čitatelja.

### 02-112 · Razgovori i privatnost
2026-12-13 · Napredak · Dodani su kanali, grupne i privatne poruke, odgovori, reakcije te poveznice na slike i predmete prema ovlastima. Nadzor traži izričito navođenje DM-a među primateljima novih poruka i ne otkriva stare razgovore.

### 02-113 · Provjera migracije 010
2026-12-13 · Napredak · Prošlo je 50 Node testova, jedan Vitest test i stroga TypeScript provjera. Na privremenim bazama provjereni su prijenos v9, očuvanje mapa, grananje, privatnost i opoziv pristupa.

### 02-114 · Nastavak dnevnika
2026-12-13 · Odgoda · U nastavku 02-L.J slijede otkrića i zadaci (J6–J7), zatim sažeci, proširena kronologija, obavijesti i izvoz (J8–J11). Prikaz primatelja prije slanja, oblikovanje teksta i tipkovničke naredbe pripadaju sučelju. **J6–J7 dovršeni** u [02-115](#02-115--postupno-otkrivanje-tragova) i [02-116](#02-116--zadaci-i-ishodi). J8–J11 ostaju otvoreni. **Poslužiteljski dio J8–J11 dovršen** u [02-118](#02-118--sažeci-i-kronologija) i [02-119](#02-119--obavijesti-i-izvoz). Sučelje je i dalje otvoreno.

### 02-115 · Postupno otkrivanje tragova
2026-12-13 · Napredak · Za J6 iz 02-114 migracija 011 uvodi redoslijed tragova, uvjete priče, pojedinačne opise i DM-ovu evidenciju kome je što otkriveno. Evidencija prikazuje dodjelu pristupa, bez potvrde čitanja.

### 02-116 · Zadaci i ishodi
2026-12-13 · Napredak · Za J7 iz 02-114 uvedene su četiri vrste zadataka, osam stanja, podzadaci, rokovi, NPC-evi, lokacije i alternativni ishodi. Ishod mijenja priču i može pokrenuti događaje, dok DM predmete i valute dodjeljuje kroz inventar.

### 02-117 · Provjera migracije 011
2026-12-13 · Napredak · Prošlo je 55 Node testova, jedan Vitest test i stroga TypeScript provjera. Na privremenim bazama provjereni su prijenos privatnih bilježaka iz v10, grananje, vidljivost, rokovi i povrat nakon pogreške pri spremanju ishoda.

### 02-118 · Sažeci i kronologija
2026-12-13 · Napredak · Za J8–J9 iz 02-114 migracija 012 dodaje lokalne nacrte sažetaka i uvode za DM-a, grupu i pojedinca. Kronologija povezuje dostupne zapise, odluke, posljedice i grane, a objava provjerava jesu li izvori još vidljivi.

### 02-119 · Obavijesti i izvoz
2026-12-13 · Napredak · Za J10–J11 iz 02-114 dodani su osobne postavke, potvrde, odgode i izvoz u TXT, Markdown, HTML, JSON i PDF. U fazama 04–05 treba prikazati obavijesti i reproducirati zvuk u sučelju.

### 02-120 · Provjera migracije 012
2026-12-13 · Napredak · Prošao je 61 Node test, jedan Vitest test i stroga TypeScript provjera. Na privremenim bazama provjereni su prijenos v11, svih pet formata, vidljivost odluka i slika te blokiranje objave nakon povlačenja javne odluke.

### 02-121 · Kontrolne točke igre
2026-12-13 · Napredak · Migracija 013 uvodi imenovane točke, točke prije i nakon sesije te zadnjih deset privremenih točaka po igri u razmacima od 15 minuta aktivne igre. Sažeta snimka u bazi čuva stanje za grananje i reference na verzije materijala.

### 02-122 · Povrat u novu granu i nacrti
2026-12-13 · Napredak · DM dobiva pregled promjena i provjeru sadržaja datoteka prije stvaranja sigurnosne točke i nove grane s pauziranom sesijom. Svaki član ima svoje verzije nacrta uz odbijanje zastarjele izmjene i mogućnost vraćanja ranijeg teksta.

### 02-123 · Provjera migracije 013
2026-12-13 · Napredak · Prošlo je 67 Node testova, jedan Vitest test i stroga TypeScript provjera poslužitelja uz allowJs. Privremene baze pokrile su prijenos v12, rotaciju, privatnost, neuspjeh spremanja i odbijanje oštećene snimke ili slike.

### 02-124 · Nastavak zaštite podataka
2026-12-13 · Odgoda · U nastavku 02-L.K slijede zasebne kopije baze i datoteka, selektivni povrat i poništavanje povezanih radnji, sukobi, koš, oporavak i prijenos. Klijentsko spremanje nakon pauze u pisanju i izvanmrežni prikaz ostaju za sučelje. **Zasebne kopije i selektivni povrat ugrađeni** u [02-125](#02-125--zasebne-sigurnosne-kopije) i [02-126](#02-126--selektivni-povrat). Ostale stavke ostaju otvorene. **Djelomično obrađeno** u [02-128](#02-128--verzije-i-koš-bilježaka), [02-129](#02-129--oporavak-veze-i-sesije) i [02-130](#02-130--uvoz-kampanje). Preostalo je navedeno u [02-132](#02-132--preostale-provjere-i-sučelje).

### 02-125 · Zasebne sigurnosne kopije
2026-12-13 · Napredak · Za 02-124 lokalni alat izrađuje pune i inkrementalne kopije baze, pojedine igre s materijalima ili baze sa svim registriranim materijalima. Format 1 koristi gzip, SHA-256, provjeru SQLite baze i opcionalnu drugu lokaciju bez izmjene sheme 013.

### 02-126 · Selektivni povrat
2026-12-13 · Napredak · Za 02-124 DM može vratiti odabranu mapu, bilješku, list, NPC-a, materijal, inventar, borbu ili neaktivnu sesiju u novu granu. Poslužitelj prije povrata sprema zasebnu kopiju, a lokalni alat izdvaja podatke u novu mapu. Uvoz izdvojene kampanje slijedi u 02-K10. **Uvoz ugrađen** u [02-130](#02-130--uvoz-kampanje).

### 02-127 · Provjera zasebnih kopija
2026-12-13 · Napredak · Prošlo je 76 Node testova, jedan Vitest test i stroga TypeScript provjera poslužitelja uz allowJs. Testovi su koristili privremene baze i dvije mape na istom računalu, bez fizičkog dodatnog diska.

### 02-128 · Verzije i koš bilježaka
2026-12-13 · Napredak · Za 02-124 migracija 014 dodaje povijest sadržaja bilježaka, selektivni povrat i ponavljanje izmjena po poljima, spajanje i DM-ov pregled sukoba zajedničkih bilježaka. Autor može vratiti više bilježaka iz koša, a DM može promijeniti ili isključiti zadano čišćenje nakon 30 dana.

### 02-129 · Oporavak veze i sesije
2026-12-13 · Napredak · Za 02-124 klijentski modul sprema tekst nacrta i bilježaka te dohvaća dostupne listove nakon ponovnog spajanja. Poslužitelj bilježi prekid i pauzira aktivnu sesiju i borbu bez uračunavanja vremena izvan mreže.

### 02-130 · Uvoz kampanje
2026-12-13 · Napredak · Za 02-124 i 02-126 lokalni alat provjerava paket formata 1 iz sheme 013 ili 014 probnim uvozom i otkriva duplikate. Nakon potvrde sprema sigurnosnu kopiju i uvozi novu igru u shemu 014 uz povrat transakcije ako postupak ne uspije.

### 02-131 · Provjera migracije 014
2026-12-13 · Napredak · Prošla su 83 Node testa, jedan Vitest test i stroga TypeScript provjera poslužitelja uz allowJs. Na privremenim bazama provjereni su prijenos kampanje sa slikom, duplikati, oporavak sesije, povrat bilježaka, sukobi i red čekanja uz simuliranu lokalnu pohranu.

### 02-132 · Preostale provjere i sučelje
2026-12-13 · Odgoda · Prije zatvaranja faze 02 provjeriti ovisnosti među radnjama izvan bilježaka i obuhvat koša po modulima. U fazama 04–05 povezati klijentski modul s prijavom i ekranima te provjeriti prekid i povrat veze na stvarnim uređajima. **Provjera baze dovršena** u [02-133](#02-133--povrat-radnji-i-koš) i [02-135](#02-135--završna-provjera-baze). Klijentske provjere ostaju za faze 04–05.

### 02-133 · Povrat radnji i koš
2026-12-13 · Napredak · Za 02-132 migracija 015 uvodi koš za zvučne kombinacije i trajne oznake na mapama uz provjeru vlasništva, vidljivosti, zaključavanja i veza. Dodano je ponavljanje zadnjeg prijelaza poteza, pomaka izvan borbe i promjene magle, uz prekid ponavljanja nakon ovisne izmjene.

### 02-134 · Prijenos gostujućeg pristupa
2026-12-13 · Napredak · Nakon DM-ova odobrenja i ponovne provjere gostujuće prijave prenose se nacrti, pristup bilješkama, oznake i osobna otkrića u istoj transakciji. Odjava prije potvrde zaustavlja prijenos.

### 02-135 · Završna provjera baze
2026-12-13 · Dovršeno · Za 02-M prošao je 91 Node test, jedan Vitest test, stroga provjera poslužitelja uz allowJs i izgradnja web-aplikacije. Test na privremenom disku povezao je prijavu, ovlasti, list lika, mapu, borbu, dnevnik, kopiju, nastavak sesije, grananje i SQLite provjere integriteta i veza.

### 02-136 · Prijelaz na dizajn sučelja
2026-12-13 · Dovršeno · Faza 02 zaključena je za lokalni podatkovni sloj, a sljedeći razgovor je 03 – Dizajn korisničkog sučelja. Prijava i kontrole u pregledniku, provjera stvarnih uređaja iz 02-132 te puni sadržaj Neon Saintsa i statistike likova iz 02-080 ostaju za iduće faze.

## 03 – Dizajn korisničkog sučelja

### 03-001 · Početak dizajna sučelja
2026-12-13 · Napredak · Otvorena faza 03 prema 02-136. Rad se nastavlja prema dogovorima 00-008, 00-018 i 00-039.

### 03-002 · Vizualni identitet aplikacije
2026-12-13 · Odluka · Za 03-A potvrđeno je sve C. A1 Modern Fantasy, A2 dinamičke teme po kampanji uz zadani DM-ov odabir i lokalni izbor korisnika, A3 Immersive efekti uz osobnu prilagodbu intenziteta i mogućnost isključivanja.

### 03-003 · Pauza prije 03-B
2026-12-13 · Odgoda · Nakon obnove petosatnog limita, kad se Danijel vrati, nastaviti s 03-B (boje, tipografija i ikone). **Status:** pauza završena u [03-004](#03-004--nastavak-dizajna).

### 03-004 · Nastavak dizajna
2026-12-13 · Napredak · Završena pauza iz 03-003 i otvorena sekcija 03-B za boje, tipografiju i ikone.

### 03-005 · Boje, tipografija i ikone
2026-12-13 · Odluka · Za 03-B potvrđeno je svih pet opcija C. B1 omogućuje prilagodbu i spremanje tema, B2 kombinira fontove prema namjeni i temi, B3 spaja jednostavne i ilustrirane ikone, B4 koristi prilagodljive standardne boje uz simbole ili tekst, a B5 omogućuje osobni odabir gustoće prikaza po načinu rada.

### 03-006 · Glavna navigacija
2026-12-13 · Odluka · Za 03-C potvrđene su opcije C1–C7 C. Kombinirana navigacija uključuje interaktivnu gornju traku, prilagodljiv lijevi izbornik, dinamičku desnu traku, osobne brze akcije, globalnu pretragu s naredbama prema ovlastima i sinkronizirane kartice i prozore na više monitora uz zaseban prikaz za igrače.

### 03-007 · Prijava i korisnički profili
2026-12-13 · Odluka · Za 03-D potvrđeno je svih sedam opcija C od D1 do D7. Dizajn obuhvaća interaktivni početni ekran, naprednu prijavu i registraciju, proširiv profil, uloge po kampanji, vođeni ulazak gosta, dinamičke statuse i interaktivnu čekaonicu, a odluka o proširenjima profila iz 00-027 ostaje za nakon izrade osnovnog profila.

### 03-008 · Odabir kampanje i ulazak u sesiju
2026-12-13 · Odluka · Za E1–E8 potvrđene su sve opcije C, uključujući personaliziranu početnu stranicu, prilagodljiv prikaz kampanja, zasebnu stranicu kampanje, neovisne igre i nastavak s kontrolnim točkama i granama. Odabrani su i sinkronizirani uvod koji DM može preskočiti, automatski sažetak koji DM uređuje te završni pregled sa statistikama i opcionalnim titulama.

### 03-009 · DM Dashboard
2026-12-13 · Odluka · Za F1–F10 potvrđene su sve opcije C. Dizajn uključuje prilagodljiv radni prostor, interaktivnu DM skriptu, pregled grupe, navigator scena, NPC panel, kombinirane brze akcije, bilježnicu s improvizacijom, vremensku liniju, pregled sadržaja i primatelja prije otkrivanja te hitne kontrole sa zaklanjanjem zajedničkog ekrana.

### 03-010 · Story, Combat i Preparation Mode
2026-12-13 · Odluka · Za G1–G10 potvrđene su sve opcije C, uz ručne i automatske prijelaze, interaktivnu priču s teleprompterom, borbenu mapu, praćenje inicijative te potvrdu ishoda i nagrada. Priprema obuhvaća automatsku provjeru spremnosti, izoliranu simulaciju i privatne nacrte tijekom igre s provjerom sukoba prije primjene.

### 03-011 · Prilagodljivi paneli i rasporedi
2026-12-13 · Odluka · Za H1–H10 prihvaćene su sve opcije C, uključujući slobodno pomicanje i spajanje panela, napredne kontrole, imenovane radne prostore, više monitora, skaliranje, Focus Mode i traku otvorenih panela. Raspored se automatski sprema i obnavlja bez pokretanja radnji u igri, ima zasebnu povijest zadnjih 20 promjena te podržava sinkronizaciju po računu s postavkama po uređaju i prijenos konfiguracije u JSON-u bez privatnog sadržaja.

### 03-012 · Listovi likova
2026-12-13 · Odluka · Za I1–I12 potvrđene su opcije C za odabir pripremljenih likova, interaktivni list, statistike, HP, sposobnosti, borbeni prikaz, pomoć početnicima, odmor, personalizaciju i sinkronizaciju prema ovlastima. Odabir C vrijedi do kraja faze 03.

### 03-013 · Inventar, trgovina i kockice
2026-12-13 · Odluka · 03-J C prema 02-F i 02-G5 obuhvaća mrežu i popis s filtrima, usporedbu opreme, pregled cijene i salda, obostranu potvrdu izmijenjenih ponuda te podjelu plijena. Kockice imaju opcionalni 3D prikaz, ručni unos, formule, primatelje i povijest.

### 03-014 · Mape, zvukovi i materijali
2026-12-13 · Odluka · 03-K C uključuje slojeve mape, maglu, tokene, pregled perspektive igrača i zvučne kanale s odabirom primatelja. Za 00-012 gumb + Dodaj materijal / + Add Asset otvara skočni prozor za slike ili zvuk s pregledom, a odabir podmapa ostaje za fazu 06.

### 03-015 · Obavijesti, dijalozi i postavke
2026-12-13 · Odluka · 03-L C obuhvaća centar obavijesti s prioritetima, poviješću, odgodom i načinom Ne ometaj, pregled primatelja i posljedica prije potvrde te osobne postavke jezika, zvuka, izgleda i prečaca.

### 03-016 · Prototip i provjere
2026-12-13 · Napredak · 03-M C uključuje interaktivni prototip docs/Neon-Saints-03.html s probnim podacima, bez veze s bazom. U Chromeu na širinama 1366 i 1920 px prošle su provjere navigacije, skrivanja DM teksta u pregledu, poteza, bilješke, HP-a, kupnje, bacanja i jezika, a pune funkcije i provjera stvarnih ovlasti ostaju za implementaciju.

## 04 – DM Dashboard

### 04-001 · Početak faze DM Dashboard
2026-12-13 · Napredak · Otvorena je faza 04 prema odlukama 03-009 do 03-011 i prototipu 03-016. Glasanje iz 00-031 ostaje otvoreno.

### 04-002 · Opcije C za fazu 04
2026-12-13 · Odluka · Potvrđene su opcije C za 04-A1 do A5 i preporučene opcije C za nastavak faze 04. Pitati samo kad je potrebna korisnikova osobna odluka.

### 04-003 · Prvi radni panel i sesije
2026-12-13 · Napredak · Za 04-A i dio 04-B dodani su prijava, odabir zadnje igre, pregled scene, likova i materijala te upravljanje sesijama na stvarnom API-ju. Prošlo je 91 Node testova i provjera sesije u Chromeu na privremenoj bazi, a zastor zasad pokriva samo lokalnu karticu i osvježavanje je ručno.

### 04-004 · Pozivnice, čekaonica i prisutnost
2026-12-13 · Napredak · U 04-B dodani su pozivnice s odobrenjem, zahtjevi, čekaonica, ovlasti pomoćnog DM-a, prisutnost i zamjena za odsutnog igrača te termin i uređivanje sažetka sesije. Grupa se osvježava svakih 5 sekundi, signal vrijedi 30 sekundi neovisno o prisutnosti, a prijava zasad radi samo na istom računalu.

### 04-005 · Provjera s dva računa
2026-12-13 · Napredak · Prošla su 92 Node testa i provjera u Chromeu s odvojenim računima DM-a i igrača na privremenoj bazi, uključujući obnovu čekaonice, odobrenje, promjenu ovlasti, prisutnost i spremanje sažetka.

### 04-006 · Story Mode i interaktivna skripta
2026-12-13 · Napredak · U 04-C dodani su uređivanje teksta i privatnih bilješki, teleprompter s lokalnim pamćenjem položaja, dodavanje scena i izbora, pregled posljedica prije potvrde te prikaz napretka. Lokalni predložak Neon Saints nema cjelovitu skriptu pa probni tekst nije unesen u korisnikovu igru.

### 04-007 · Provjera skripte i posljedica
2026-12-13 · Napredak · Ispravljeno je otvaranje scene bez teksta i prošla su 92 Node testa te test s dva računa u Chromeu. Provjereni su nastavak čitanja, privatnost bilješki, pregled bez promjene stanja, odustajanje i trajni prijelaz nakon potvrde.

### 04-008 · Navigator scena i grananje priče
2026-12-13 · Napredak · U 04-D dodane su pretražive kartice scena s putanjama i uvjetima, alternativni završeci, ručni prijelazi uz dodatnu potvrdu za zaobilaženje uvjeta i privatna povijest odluka s učincima. Pregled upozorava na dostupne radnje koje bi prijelaz zatvorio, a završetak priče ostavlja sesiju otvorenom.

### 04-009 · Provjera uvjeta i prijelaza
2026-12-13 · Napredak · Prošla su 93 Node testa, stroga provjera TypeScripta za poslužitelj, izgradnja aplikacije i test u Chromeu s dva računa. Provjereni su otključavanje završetka izborom, upozorenja, odustajanje od zaobilaženja uvjeta i zapis posljedica.

### 04-010 · Kartice NPC-eva i neprijatelja
2026-12-13 · Napredak · U 04-E dodani su pretraga, brzo stvaranje i kopiranje kartica, portreti iz materijala igre, statistike, sposobnosti, privatni dijalozi, motivacije, odnosi i ručna evidencija susreta. DM može pripremiti susret, dodavati skrivene sudionike u pripremljenu ili aktivnu borbu i zasebno otkriti ime i oznaku poteza.

### 04-011 · Provjera privatnosti i postave susreta
2026-12-13 · Napredak · Prošla su 94 Node testa, stroga provjera TypeScripta za poslužitelj, izgradnja aplikacije i test u Chromeu s dva računa na privremenoj bazi. Provjereni su spremanje podataka, kopiranje, očuvanje postave, zabrana duplikata u susretu i skrivanje privatnih podataka od igrača.

### 04-012 · Pregled grupe i likova
2026-12-13 · Napredak · U 04-F dodane su kartice igrača s dodjelom vlasnika, unosom statistika, prikazom inventara, efekata i zahtjeva te osvježavanjem svakih pet sekundi. DM može pregledati i potvrditi štetu, liječenje i privremeni HP u aktivnoj sesiji, uz upozorenje na 25 % HP-a ili manje i provjeru verzija lista, borbe i inventara.

### 04-013 · Provjera HP-a i zahtjeva igrača
2026-12-13 · Napredak · Prošlo je 95 Node testova, stroga provjera TypeScripta za poslužitelj, izgradnja i test u Chromeu s dva računa na privremenoj bazi. Provjereni su privremeni HP, otpornost, granice liječenja, zastarjele izmjene, dodjela lika i odbijanje te odobrenje zahtjeva poslanih kroz API igrača.

### 04-014 · Combat Mode i inicijativa
2026-12-13 · Napredak · Za 04-G i 00-035 dodani su priprema i predlošci susreta, grupna i pojedinačna inicijativa, ručni redoslijed, runde, radnje, efekti, koncentracija, provjere smrti, pauza, nastavak i zapis borbe. DM potvrđuje ishod, XP, ugled i podjelu plijena iz postojećih spremnika, a prikaz igrača u čekaonici osvježava se svakih pet sekundi prema ovlastima.

### 04-015 · Provjera borbe i nagrada
2026-12-13 · Napredak · Prošlo je 95 Node testova, stroga provjera TypeScripta za poslužitelj, izgradnja aplikacije i dva testa u Chromeu na privremenim bazama. Provjereni su skrivanje sudionika, redoslijed, istek efekta, povrat poteza, nastavak nakon osvježavanja, provjera smrti i spremanje pobjede, XP-a i plijena.

### 04-016 · Kockice, provjere i Homebrew efekti
2026-12-13 · Napredak · U 04-H dodani su paneli za DM-a i igrače, virtualna i fizička bacanja, opcionalni 3D prikaz rezultata, prednost i nedostatak, modifikatori s lista, DC, formule, povijest i spremanje predložaka efekata u borbi. DM može poslati i povući jednokratni zahtjev osobi koja upravlja likom, odrediti vidljivost rezultata i dopustiti fizički unos.

### 04-017 · Provjera istodobnih bacanja i privatnosti
2026-12-13 · Napredak · Prošlo je 97 Node testova, stroga provjera TypeScripta za poslužitelj, izgradnja i tri testa u Chromeu na privremenim bazama. Provjereni su istodobni odgovori, zaštita od ponavljanja, promjena vlasnika, tajni i javni rezultati, DC, prikaz fizičkih kockica i ponovna uporaba efekta.

### 04-018 · Glasanje i odabir glasača
2026-12-13 · Dovršeno · Za 04-I dovršen je zadatak 00-031 uz migraciju 016. DM bira glasače, javno ili anonimno glasanje i rok koji teče i tijekom pauze, a anonimni rezultati prikazuju se tek nakon zatvaranja bez povezivanja odgovora s imenima.

### 04-019 · Zajednički pregled odobrenja
2026-12-13 · Napredak · Za 04-I objedinjeni su zahtjevi za ulazak, povezivanje gosta, izmjene listova, pomake po karti, razmjene i dodjelu predmeta. Panel prikazuje posljednje odluke o ulasku i listovima, a glasanja imaju zasebnu povijest rezultata.

### 04-020 · Provjera glasanja i nadogradnje
2026-12-13 · Napredak · Prošao je 101 Node test, stroga provjera TypeScripta za poslužitelj, izgradnja i četiri testa u Chromeu na privremenim bazama. Provjereni su prijenos v15 na v16, ovlasti, rokovi, blokiranje drugog glasa i izjednačen rezultat s DM-om i dva igrača.

### 04-021 · Dnevnik i vremenska linija
2026-12-14 · Napredak · U 04-J dodani su privatni i dijeljeni zapisi, brzi unos, filtri, verzije, koš, izvoz i uređivanje sažetka prije objave.

### 04-022 · Provjera privatnosti i sažetaka
2026-12-14 · Napredak · Prošla su 102 Node testa, izgradnja, provjera TypeScripta za poslužitelj i pet scenarija u Chromeu. Provjereni su izostavljanje privatnog događaja iz grupnog nacrta i očuvanje teksta pri promjeni scene.

### 04-023 · Prikaz za igrače
2026-12-14 · Napredak · U 04-K DM može pregledati, objaviti i sakriti tekst ili javnu scenu za cijelu grupu uz opciju cijelog zaslona. Prikaz se osvježava svakih pet sekundi i vrijedi do skrivanja, zamjene, pauze, završetka sesije ili ponovnog pokretanja poslužitelja.

### 04-024 · Provjera grupnog prikaza
2026-12-14 · Napredak · Prošli su izgradnja, TypeScript poslužitelja i dva scenarija u Chromeu. Provjereni su privatnost nacrta, zabrana objave igraču, odbijanje zastarjele izmjene, objava, skrivanje i pauza.

### 04-025 · Slike i karte na grupnom prikazu
2026-12-14 · Napredak · U 04-K dodan je pregled i prikaz slika podijeljenih sa svima te karata s grupno vidljivim objektima i tokenima. Uz maglu se prikazuju polja bez pozadinske slike, a promjena vidljivog sadržaja traži novu objavu.

### 04-026 · Provjera skrivanja sadržaja
2026-12-14 · Napredak · Prošla su 102 Node testa, izgradnja, TypeScript poslužitelja i prošireni test prikaza u Chromeu. Provjereni su povlačenje slike, skrivanje privatnih oznaka i bilježaka te uklanjanje prikaza nakon promjene magle.

### 04-027 · Brze DM akcije i improvizacija
2026-12-14 · Napredak · U 04-L prečac Alt + I otvara privatnu bilješku uz scenu, stvaranje NPC-a, promjenu ugleda i oznaka priče te skrivanje grupnog prikaza. Promjene priče traže potvrdu zbog mogućih automatskih događaja.

### 04-028 · Provjera brzih akcija
2026-12-14 · Napredak · Prošli su izgradnja i dva testa u Chromeu. Provjereni su zadržavanje nacrta nakon zatvaranja izbornika, privatnost bilješke i podataka NPC-a, odustajanje i potvrda promjene ugleda, oznaka priče, skrivanje prikaza i tijek sesije.

### 04-029 · Prilagodba DM Dashboarda
2026-12-14 · Napredak · U 04-M DM može premještati i skrivati 12 panela, uključiti jedan stupac, označiti omiljene radnje i dodijeliti prečace Alt + Shift + 1–9. Postavke se spremaju u pregledniku po računu i igri, uz povratak na početne vrijednosti.

### 04-030 · Provjera radnog prostora
2026-12-14 · Napredak · Ispravljeno je nenamjerno aktiviranje zastora tipkom Esc pri zatvaranju brzih akcija. Prošli su izgradnja i sedam scenarija u Chromeu, uključujući očuvanje nacrta pri premještanju i skrivanju, povrat postavki nakon osvježavanja i sprečavanje dvostruke dodjele prečaca.

### 04-031 · Integracijska provjera Dashboarda
2026-12-14 · Napredak · U 04-N ispravljen je gubitak nacrta pri lokalnom zastoru i blokirani su prečaci iza zastora. Na privremenim bazama prošlo je sedam scenarija u Chromeu, uključujući ponovno učitavanje prikaza igrača pri pauzi i nastavku te uklanjanje sadržaja na kraju sesije, uz 102 Node testa, jedan Vitest test, izgradnju i provjeru TypeScripta poslužitelja.

### 04-032 · Preostali opseg faze 04
2026-12-14 · Stanje · Prije zatvaranja faze dovršiti provjeru spremnosti, izoliranu simulaciju i nacrte iz 03-010 te napredne rasporede, povijest, više monitora, sinkronizaciju i prijenos postavki iz 03-011. Integracijski testovi dostupni su naredbom npm run test:dashboard i ne obuhvaćaju cijelu kampanju Neon Saints. **Djelomično dovršeno:** provjera spremnosti u [04-033](#04-033--automatska-provjera-spremnosti). Simulacija priče dodana u [04-035](#04-035--izolirana-simulacija-priče). Lokalni rasporedi i povijest dodani u [04-037](#04-037--imenovani-radni-prostori-i-fokus). Odvojeni prozori i prijenos dodani u [04-039](#04-039--odvojeni-prozori-i-prijenos-rasporeda). Privatni nacrti scena dodani u [04-041](#04-041--privatni-nacrti-scena-i-završetaka). Provjera osnovnog opsega završena u [04-044](#04-044--završna-provjera-dashboarda).

### 04-033 · Automatska provjera spremnosti
2026-12-14 · Napredak · U 04-O za 04-032 dodana je provjera sesije, teksta i veza scena, dodjele likova, HP-a i AC-a, zahtjeva i materijala. Upozorenja vode do odgovarajućih panela bez blokiranja početka igre, uz automatsku i ručnu obnovu.

### 04-034 · Provjera pripreme sesije
2026-12-14 · Napredak · Prošlo je 105 Node testova, sedam scenarija u Chromeu i izgradnja. Provjereni su otvaranje skrivenog panela, promjene sesije i skripte, prazni podaci, 0 HP-a i pogrešna odredišta.

### 04-035 · Izolirana simulacija priče
2026-12-14 · Napredak · Za 04-P i 04-032 DM može isprobati izbore, scene, uvjete, posljedice i sat na privatnoj kopiji u pregledniku, vratiti korak ili započeti ispočetka. Zatvaranje briše probu, a borba i inventar nisu uključeni u simulaciju.

### 04-036 · Provjera izolacije i posljedica
2026-12-14 · Napredak · Prošlo je 106 Node testova, sedam scenarija u Chromeu, izgradnja i provjera TypeScripta poslužitelja. Probni izbor pokrenuo je isti lanac događaja kao na testnoj bazi bez upisa tijekom probe, a pristup gosta kopiji je odbijen.

### 04-037 · Imenovani radni prostori i fokus
2026-12-14 · Napredak · Za 04-Q i 04-032 dodani su lokalni imenovani rasporedi, premještanje povlačenjem ili strelicama, širina i skaliranje panela te fokus na jedan panel. Svaki prostor ima zasebno poništavanje i ponavljanje zadnjih 20 izmjena rasporeda.

### 04-038 · Provjera rasporeda i povijesti
2026-12-14 · Napredak · Prošlo je 108 Node testova, sedam scenarija u Chromeu i izgradnja. Provjereni su prijenos starog rasporeda, povijest, zadržavanje nacrta pri prebacivanju i obnova prostora nakon osvježavanja.

### 04-039 · Odvojeni prozori i prijenos rasporeda
2026-12-14 · Napredak · Za 04-R i 04-032 dodano je odvajanje panela bez gubitka nacrta, ručna sinkronizacija po DM računu i igri s provjerom verzije te JSON prijenos bez povijesti i podataka igre. Baza v17 sprema rasporede, a korisnik može zadržati lokalno skaliranje i prikaz stupaca.

### 04-040 · Provjera više prozora i sinkronizacije
2026-12-14 · Napredak · Prošlo je 110 Node testova, sedam Chrome scenarija, izgradnja i provjera TypeScripta poslužitelja. Provjereni su nadogradnja v16 na v17, zabrana pristupa igraču, sukob verzija, JSON, povratak nacrta, zastor i cijeli zaslon u zasebnom prozoru, bez probe na dva fizička monitora.

### 04-041 · Privatni nacrti scena i završetaka
2026-12-14 · Napredak · Za 04-S i 04-032 u Pripremi se mogu ručno spremiti naslov, tekst, privatne bilješke i vidljivost scene ili završetka. DM uspoređuje izmjene, rješava sukobe po poljima i potvrđuje primjenu uz provjeru verzije priče i nacrta u istoj transakciji.

### 04-042 · Provjera istodobnog uređivanja
2026-12-14 · Napredak · Prošlo je 111 Node testova, osam scenarija u Chromeu, izgradnja i provjera TypeScripta poslužitelja. Provjereni su sukob dvaju prozora, zaštita od ponovne primjene, odustajanje, privatnost bilježaka i očuvanje uvjeta i posljedica.

### 04-043 · Kartice panela i karta borbe
2026-12-14 · Napredak · U reviziji 04-T prema 03-009 do 03-011 dodani su traka otvorenih panela i tri grupe kartica koje se spremaju s rasporedom. U borbi se može usporediti grupni prikaz karte s privatnim slojevima DM-a bez objave igračima.

### 04-044 · Završna provjera Dashboarda
2026-12-14 · Završetak · Osnovni opseg iz 04-032 provjeren je za prijelaz na 05 Character Sheets. Prošli su izgradnja, TypeScript poslužitelja, 112 Node testova, jedan Vitest test i osam Chrome scenarija na privremenim bazama.

### 04-045 · Preostale provjere prije v1.0
2026-12-14 · Za kasnije · U fazi 08 povezati pregled karte s interaktivnim upravljanjem, a u 09 provjeriti fizička dva monitora i cijelu pripremljenu kampanju Neon Saints s igračima. Simulacija pokriva priču bez borbe i inventara, sinkronizacija rasporeda je ručna, a grupni prikaz s maglom nema pozadinsku sliku. **Karta dovršena na Windowsu, fizička provjera ostaje u 09:** [08-010](#08-010--pozadina-karte-pod-maglom).



### 04-046 · Pregled DM sučelja
2026-12-24 · Prijenos teme iz razgovora 09. Testiranje i ispravci u 04. DM Dashboard. Zbog dugog skrolanja, praznog prostora i lomljenja naslova predložen je zaseban prototip s lijevom navigacijom, scenom i kartom u sredini, igračima i borbom desno te statusom i glazbom na vrhu. Odabir pristupa ostaje otvoren. **Odabrano:** C u [04-047](#04-047--odvojeni-prototip-dm-sučelja).

### 04-047 · Odvojeni prototip DM sučelja
2026-12-24 · Odluka i napredak · Za 04-046 odabrana je opcija C. U docs/DM-04-C.html izrađen je zaseban lokalni prikaz s kartama Neon Saints, probnim stanjem u memoriji i tihim glazbenim kontrolama, bez povezivanja na igru.

### 04-048 · Provjera rasporeda
2026-12-24 · Provjera · U Chromeu je početni prikaz provjeren na pet veličina od 390 × 844 do 1440 × 900, kao i navigacija, tokeni, HP, potezi, kockice, bilješke, zadaci i promjena jezika. Prije integracije pregledati prototip s Danijelom.

### 04-049 · Prilagodljiva visina karte
2026-12-24 · Odluka · Danijel potvrđuje sadašnju gustoću i preglednost desnog panela, a karta može biti manja kada sadržaj scene treba prostor. Prototip prilagođava visinu karte tekstu, bilješkama i zadacima, provjereno u Chromeu na pet veličina prikaza.

### 04-050 · Gornja statusna traka
2026-12-24 · Napredak · U prototipu 04-U dodani su izbor scene, pregled probne grupe, vrijeme posljednje izmjene, HR/EN i vizualne kontrole glazbe bez zvuka. U Chromeu je provjereno sedam širina od 320 do 1440 px, bez povezivanja na stvarnu igru.

### 04-051 · Prilagodljivi lijevi izbornik
2026-12-24 · Odluka i provjera · Za 04-V odabrana je opcija C. Prototip pamti odabir između stalno otvorenog izbornika, ikona i automatskog proširenja mišem ili tipkom Tab bez pomicanja karte, provjereno na pet širina i uz donju traku na mobitelu.

### 04-052 · Raspored prema situaciji
2026-12-24 · Odluka i provjera · Za 04-W potvrđena je opcija C. Prototip mijenja raspored prema probnoj sceni i borbi, uz ručni izbor istraživanja, razgovora, borbe i pripreme, provjereno u Chromeu na sedam veličina zaslona.

### 04-053 · Kontekstualni desni panel
2026-12-24 · Odluka i provjera · Za 04-X prihvaćena je opcija C. Prototip zadržava HP na vrhu, prikazuje provjere i zahtjeve izvan borbe, inicijativu, akcije i trajanje efekata u borbi te pamti prikvačene sekcije, uz provjeru u Chromeu na pet veličina zaslona.

### 04-054 · Brze akcije i naredbe
2026-12-24 · Odluka i provjera · 04-Y, opcija C. U zasebnom prototipu provjereni Ctrl + K, lokalni precaci nakon osvjezavanja, dodavanje neprijatelja, povratak iz iznenadne scene, tri zvuka i probni zastor. Chrome 1366x768 i otvaranje naredbi na 390x844. Bez integracije.

### 04-055 · Postupna integracija Dashboarda
2026-12-24 · Odluka i provjera · 04-Z C, prvi korak u aplikaciji: opcionalni raspored, navigacija, grupa, Ctrl + K i povratak na stari prikaz. Build i oba testa Dashboarda prosla na izoliranoj bazi, slijede kontekstualni paneli i gornja traka.

### 04-056 · Prebacivanje rasporeda u zaglavlju
2026-12-24 · Ispravak · Obje lokalne kopije imaju Novi Dashboard uz Otvori kartu nakon odabira igre. Provjeren novi paket na portu 4174 i oba testa Dashboarda u glavnoj mapi.

### 04-057 · Izravno otvaranje novog rasporeda
2026-12-24 · Ispravak · START-DM.bat otvara /?dm#dashboard, novi raspored iznad postavki. Oba testa prosla, ukljucujuci vidljivost navigacije i povratak na stari prikaz.

### 04-058 · Aktivna scena i pregled grupe
2026-12-24 · Integracija · Zaglavlje igre i scene, ikone, pregled povezane DM karte i HP, AC i efekti grupe. Oba testa Dashboarda prosla, ukljucujuci ucitavanje karte i cetiri lika.

### 04-059 · Borba u desnom panelu
2026-12-24 · Integracija i provjera · Aktivna i pauzirana borba prikazuju rundu, redoslijed, HP i akcije trenutnog sudionika uz brze kontrole. Tri testa prosla, dodatno provjereni potrosena akcija DOC-a i prijelaz na HEX sa sve tri dostupne akcije u Chromeu.

### 04-060 · Brze radnje, kockice i Soundboard
2026-12-24 · Integracija i provjera · Desni panel nudi bilješku, NPC-a, kockice, Soundboard i zadnje bacanje. Šest testova u Chromeu prošlo na izoliranim bazama, uključujući zatvaranje bez zastora i očuvanje formule.

### 04-061 · Kartice aktivne scene
2026-12-24 · Integracija i provjera · Čitanje, Zadaci, Bilješke i Scene ispod karte. Osobni popis ostaje lokalno po sceni, nacrt u kartici preglednika, a spremljene bilješke u kampanji. Četiri testa prošla u Chromeu na izoliranim bazama.

### 04-062 · Prilagodba visine panela
2026-12-24 · Integracija i provjera · Manja karta, više prostora za čitanje i zaseban red po liku. Početna scena s četiri lika stane na četiri provjerene desktop veličine, na mobilnoj širini 390 px ostaje okomito pomicanje. Četiri testa prošla.

### 04-063 · Manji tekst aktivne scene
2026-12-24 · Ispravak · Novi raspored koristi 16 px za čitanje, 14 px za sadržaj i 13 px za nazive kartica. Klizač 13–42 px pamti izbor lokalno po korisniku. Oba testa Dashboarda prošla.

### 04-064 · Gornja traka igre
2026-12-24 · Integracija i provjera · Broj igrača i gostiju sa signalom u 30 s, stanje privatne bilješke scene i lokalna glasnoća glazbe. Šest testova prošlo, dodatno provjeren prikaz 1/2 s jednim povezanim igračem.

### 04-065 · Ikone i veličine kontrola
2026-12-24 · Integracija i provjera · SVG ikone izbornika, pretraživanja i brzih radnji, manje kontrole i prilagodba borbe širini panela. Šest testova prošlo, uključujući provjeru početne scene na pet veličina zaslona.

### 04-066 · Postavke izvan radnog prostora
2026-12-24 · Integracija i provjera · Nova igra, pridruživanje i materijali u Postavkama preko izbornika ili Ctrl + K. Šest testova prošlo, početna scena bez okomitog pomicanja stranice na četiri provjerene desktop veličine.

### 04-067 · Prikaz aktivne borbe
2026-12-24 · Ispravak i provjera · Ispravljeno preklapanje inicijative i imena, akcije u jednom redu, HP iznad brzih radnji, na mobitelu potez iznad karte. Pet testova prošlo, uključujući borbu četiri lika na pet veličina zaslona.

### 04-068 · Karta, kockice i upravljanje igračima
2026-12-24 · Ispravak i provjera · Manje kontrole karte, obrazac kockica u stupcima, četiri lika u mreži s proširenjem pri uređivanju. Šest testova prošlo, novi test pokriva širine 1366, 1024 i 390 px.

### 04-069 · Privatni slojevi DM-a
2026-12-24 · Ispravak · U novom prikazu alati privatne karte otvaraju se pojedinačno, uz manje oznake i koordinate tokena. Tri testa prošla, uključujući otvaranje i zatvaranje alata na četiri širine.

### 04-070 · Soundboard, likovi i dnevnik
2026-12-24 · Dorada · Smanjeni naslovi i kontrole zvuka, prosiren popis likova prije odabira i automatski otvoren dnevnik. Proslo svih sest testova, ukljucujuci raspored na tri sirine.

### 04-071 · Odobrenja, glasanja i priprema sesije
2026-12-24 · Dorada · Kompaktniji prikaz odluka i glasanja, upozorenja na vrhu provjera te prilagodljiv broj stupaca. Prosla cetiri testa u pregledniku i sest testova logike.

### 04-072 · Sesije i postavke
2026-12-24 · Dorada · Aktivna ili pauzirana sesija je prva, obrasci se prilagodavaju sirini, a postavke imaju ujednacene retke. Proslo osam testova u pregledniku i cetiri testa rasporeda.

### 04-073 · Simulacija sesije i ishod borbe
2026-12-24 · Dorada · Ishod i nagrade premjesteni su uz kontrole poteza. Prosli testovi rasporeda i simulacije od pokretanja sesije preko pauze i promjene poteza do potvrde ishoda borbe.

### 04-074 · Pauza telepromptera tijekom borbe
2026-12-24 · Ispravak · Soundboard, kockice i postavke zaustavljaju automatsko pomicanje teksta. Cetiri testa prosla, ukljucujuci povratak s karte na isto mjesto u tekstu i provjeru poteza.

### 04-075 · Promjena scene tijekom borbe
2026-12-24 · Ispravak · Novi Dashboard pamti mjesto citanja po sceni i sesiji. Tri testa prosla, ukljucujuci promjenu karte, nacrte biljeski, stanje borbe i pocetak citanja u novoj sesiji.

### 04-076 · Povratak veze tijekom borbe
2026-12-24 · Dorada · Dashboard prikazuje Bez veze kada preglednik prijavi prekid i odmah se ponovno povezuje po povratku mreze. Proslo pet testova, ukljucujuci osvjezavanje, propusteni potez, lokalni nacrt i zajednicke karte.

### 04-077 · Dvostruki klik tijekom borbe
2026-12-24 · Ispravak · Dashboard ignorira uzastopno ponavljanje istog poteza ili iste stete unutar 500 ms. Proslo 30 testova, ukljucujuci promjenu scene, zavrsetak borbe i namjerno ponavljanje stete.

### 04-078 · Akcije i efekti u redoslijedu borbe
2026-12-24 · Dorada · Oznake A/B/R prikazuju potrosnju akcija, a efekti trajanje i promjene statistika. Prosla dva testa u pregledniku, ukljucujuci obnovu akcija, istek efekta i pet velicina zaslona.

### 04-079 · Brza promjena HP-a na karti
2026-12-24 · Dorada · Klik na HP u redoslijedu borbe otvara unos obicne stete ili lijecenja uz potvrdu. Dva testa prosla, ukljucujuci odustajanje, promjenu HP-a neprijatelja bez gubitka karte i poteza te pet velicina zaslona.

### 04-080 · Probna borba i pokretanje susreta
2026-12-24 · Ispravak · Dodavanje sesije ostavlja otvoren panel Sesije, Borba izravno prikazuje pripremu i nudi lokalnu probu bez igraca. Cetiri testa prosla, ukljucujuci pokretanje stvarnog susreta u izoliranoj kampanji i pregled statistika uz HP na karti.

### 04-081 · HP i akcije u probnoj borbi
2026-12-24 · Dorada · Lokalna proba podrzava stetu, lijecenje, trosenje akcija, njihovu obnovu i povratak na pocetno stanje. Prosla dva testa u pregledniku, ukljucujuci provjeru da se verzija stvarne borbe ne mijenja.

### 04-082 · Karta u probnoj borbi
2026-12-24 · Dorada · Probni tokeni na pozadini scene podrzavaju odabir, povlacenje, strelice i reset bez upisa na stvarnu kartu. Prosla tri testa u pregledniku.

### 04-083 · Napad na karti u probnoj borbi
2026-12-24 · Dorada · Aktivni sudionik napada odabranu metu uz lokalno bacanje d20, provjeru AC-a, izracun stete i trosenje akcije. Prosla tri testa izracuna i dva testa u pregledniku.

### 04-084 · Prikaz napada na probnoj karti
2026-12-25 · Dorada · Strelica prati metu, a oznaka prikazuje stvarni gubitak HP-a ili promasaj. Prosla tri testa izracuna i dva testa u pregledniku.

### 04-085 · Udaljenost i doseg napada
2026-12-25 · Dorada · Probna borba mjeri udaljenost prema mrezi karte i prikazuje odabrani doseg za svakog napadaca. Napad izvan dosega ne trosi akciju. Proslo sedam testova izracuna i dva testa u pregledniku.

### 04-086 · Kretanje u probnoj borbi
2026-12-25 · Dorada · Kretanje je ograniceno na aktivnog sudionika i njegovu brzinu. Prikaz dosega pri povlacenju, ponistavanje jednog pomaka i obnova kretanja na pocetku poteza provjereni su u sklopu devet testova.

### 04-087 · Stabilno zaglavlje i izbornik
2026-12-26 · Ispravak · Novi DM Dashboard je poravnat uz vrh i promjena panela vise ne pomice cijelu stranicu. Proslo sest testova u pregledniku, ukljucujuci svih 15 stavki na pet velicina zaslona.

### 04-088 · Dash, Dodge i Disengage
2026-12-26 · Dorada · Probna borba podrzava tri akcije i napad iz prilike uz potvrdu. Prosli su testovi pravila i prikaza u pregledniku.

### 04-089 · Nova proba izbliza
2026-12-26 · Dorada · DOC i agent krecu sa susjednih polja. Provjeren izlazak sa i bez Disengagea. Oba testa prosla u ponavljanju nakon jednog dvostrukog slanja naredbe next u testu.

### 04-090 · Izravan ulaz u probu izbliza
2026-12-26 · Dorada · Obje probe dostupne su i tijekom aktivne ili pauzirane borbe. Testovi rasporeda i povratka iz probe bez promjene stanja borbe su prosli.

### 04-091 · Napad iz prilike uz promašaj
2026-12-27 · Test · Nakon potvrde agent je automatski bacio d20, prikazan je rezultat i potrosena reakcija. DOC je zadrzao HP i potez, a steta kod pogotka ostaje za provjeru. Provjera pogotka dovršena u 04-106.

### 04-092 · Disengage i sigurno udaljavanje
2026-12-27 · Test · DOC je potrosio glavnu akciju, dobio oznaku Disengage i udaljio se bez upita za napad iz prilike. Agent je zadrzao reakciju, a DOC HP i potez.

### 04-093 · Dodge i napad s nedostatkom
2026-12-27 · Test · DOC je potrosio glavnu akciju i zadrzao oznaku Dodge tijekom Helixova poteza. Prikazana su oba d20, primijenjen je nizi rezultat i potvrden ispravan obracun HP-a.

### 04-094 · Trajanje Dodgea
2026-12-27 · Test · Dodge je ostao aktivan tijekom poteza HEX-a i RIOT-a te istekao na pocetku DOC-ova poteza u drugoj rundi. Obnovljeni su A, B, R i kretanje na 30/30 ft uz sacuvan HP.

### 04-095 · Dash i dvostruko kretanje
2026-12-27 · Test · Dash je povecao kretanje na 60/60 ft, potrosio A, ostavio B i R dostupnima te onemogucio Dodge i Disengage. Potvrdeni su oznaka na tokenu, kretanje preko 30 ft i tocan prikaz preostale udaljenosti.

### 04-096 · Ograničenje kretanja uz Dash
2026-12-27 · Test · Pri 5/60 ft pomak od 10 ft odbijen je bez promjene pozicije, a posljednjih 5 ft DOC je mogao iskoristiti. Na 0/60 ft daljnji pomak je blokiran uz poruku o potrosenom kretanju i DOC je ostao na potezu.

### 04-097 · Prestanak Dasha i obnova kretanja
2026-12-27 · Test · Dash je nestao na kraju DOC-ova poteza. U trecoj rundi DOC je ponovno na potezu s 30/30 ft, dostupnim A, B, R i svim trima taktikama uz sacuvanu poziciju i HP.

### 04-098 · Dash nakon djelomičnog kretanja
2026-12-27 · Test · Nakon 15 ft Dash je promijenio prikaz s 15/30 na 45/60 ft, a dodatnih 10 ft ostavilo je 35/60 ft. Potrosena je samo glavna akcija i ponovni Dash je blokiran.

### 04-099 · Kretanje prije i nakon napada
2026-12-27 · Test · DOC je nakon 5 ft napao i zadrzao 25/30 ft kretanja, a nakon dodatnih 10 ft ostalo je 15/30 ft. Glavna akcija je potrosena, a drugi napad, Dash, Dodge i Disengage blokirani su.

### 04-100 · Napad iz prilike nakon glavne akcije
2026-12-27 · Test · DOC je nakon iskoristene glavne akcije reagirao napadom iz prilike uz automatski d20 i prikaz rezultata. DOC je potrosio reakciju, a Helixov agent zadrzao glavnu akciju i potez.

### 04-101 · Sprječavanje dvostruke reakcije
2026-12-27 · Test · Helixov agent ponovno je prišao DOC-u i udaljio se bez novog upita ili bacanja d20. DOC-ova reakcija ostala je potrošena, a agent je zadržao HP i potez.

### 04-102 · Obnavljanje reakcije
2026-12-27 · Test · DOC-ova reakcija ostala je potrošena tijekom poteza HEX-a i RIOT-a te se obnovila na početku DOC-ova poteza. Potvrđeni su A, B, R i 30/30 ft uz sačuvane pozicije i HP svih sudionika.

### 04-103 · Odbijanje napada iz prilike
2026-12-27 · Test · Nakon odbijanja DOC je dovršio pomak bez bacanja d20 ili gubitka HP-a, a agent je zadržao reakciju. Tek nakon potvrde pri drugom udaljavanju agent je bacio d20 i potrošio reakciju, a DOC je ostao na potezu.

### 04-104 · Poništavanje pomaka nakon napada iz prilike
2026-12-27 · Test · Potvrda napada blokirala je poništavanje, a nakon odbijanja DOC se mogao jednom vratiti na početno polje s 30/30 ft. HP i potez DOC-a te reakcija agenta ostali su sačuvani.

### 04-105 · Prestanak Disengagea
2026-12-27 · Test · DOC se udaljio bez napada iz prilike i zadržao poziciju i HP. Disengage je nestao na kraju poteza, a Helixov agent preuzeo je potez s dostupnom reakcijom.

### 04-106 · Pogodak pri napadu iz prilike
2026-12-27 · Test · Dovršena provjera iz 04-091. Helixov agent pogodio je DOC-a (14 + 5 = 19 protiv AC 14), nanio 4 + 3 = 7 štete i potrošio reakciju. Token i panel prikazali su pad sa 16 na 9 HP, poništavanje je blokirano i DOC je ostao na potezu.

### 04-107 · Pregled DM Dashboarda prije faze 05
2026-12-27 · Plan · Razgovor 04 ostaje za DM Dashboard. Prije objave povezati probne taktike i napade iz prilike sa stvarnom borbom i listovima likova, uskladiti stanje na 0 HP i ukljuciti nove datoteke u Git. Redoslijed je 05, objava uz 10-004, zatim 09.

## 05 – Character Sheets

### 05-001 · Pregled dodijeljenih likova
2026-12-14 · Napredak · U razgovoru 05.Character Sheets dodan je pregled vlastitih i povjerenih likova u čekaonici uz provjeru vidljivosti. Prošli su izgradnja i pet testova za likove, a provjera na mobitelu ostaje otvorena.

### 05-002 · Mobilna navigacija lista lika
2026-12-14 · Napredak · U 05-A dodani su odabir dodijeljenog lika, tri prikaza sa stalno vidljivim HP-om i pomoć početnicima. Nakon ispravka rasporeda prošli su izgradnja i Chrome test na 320 px, dok fizički mobitel iz 05-001 ostaje za provjeru.

### 05-003 · Uređivanje HP-a i atributa
2026-12-14 · Napredak · U 05-B igrač može predložiti promjene HP-a, AC-a, brzine, inicijative i šest atributa uz provjeru ovlasti i verzije lista. Prošli su izgradnja, pet testova za likove i Chrome test odbijanja i odobrenja HP-a i AC-a s dva računa na 320 px.

### 05-004 · Bacanje kockica s lista lika
2026-12-14 · Napredak · U 05-C dodane su provjere atributa i vještina s virtualnim ili fizičkim d20, izborom vidljivosti i poslužiteljskom provjerom ovlasti, verzije i bonusa. Prošli su izgradnja, TypeScript s uključenim JS modulima, 12 testova borbe i Chrome scenarij s dva računa i prikazom igrača na 320 px.

### 05-005 · Inventar, oprema i valute
2026-12-14 · Napredak · U 05-D dodani su osobni spremnici, filtri, mreža i popis, premještanje, vezivanje i opremanje predmeta, potrošnja i zamjena valuta s pregledom salda. Prošli su izgradnja, pet testova inventara i Chrome na 320 px s premještanjem prstena, promjenom AC-a i zamjenom valute.

### 05-006 · Sposobnosti i čarolije
2026-12-14 · Napredak · U 05-E dodani su pretraga i filtriranje te potvrda potrošnje akcije i odabranog resursa u borbi. Igrač bira trošak, a DM određuje učinke jer su zapisi tekstualni. Prošli su izgradnja, TypeScript, 12 testova borbe i Chrome na 320 px.

### 05-007 · Borbeni prikaz igrača i statusni efekti
2026-12-14 · Napredak · U 05-F kartica Borba prikazuje potez, dostupne akcije, učinke koje DM otkrije i preostalo kretanje te omogućuje pripremu akcije. Prošli su izgradnja, TypeScript, 12 testova borbe i Chrome na 320 px nakon što je test pričekao sinkronizaciju usporavanja.

### 05-008 · Privatne bilješke i dnevnik igrača
2026-12-14 · Napredak · U 05-G kartica Dnevnik povezuje privatne bilješke s likom, podržava uređivanje, pretragu i prikvačivanje te odvaja ostale dostupne zapise. Prošli su izgradnja, 11 testova dnevnika i Chrome na 320 px s provjerom privatnosti prema DM-u i očuvanja nacrta pri promjeni kartice istog lika.

### 05-009 · Sinkronizacija s DM Dashboardom
2026-12-14 · Napredak · U 05-H WebSocket članovima igre signalizira promjene borbe, likova, inventara i sesija bez sadržaja zapisa, a klijenti dohvaćaju stanje prema ovlastima uz periodičku provjeru i ponovno povezivanje. Prošli su izgradnja, TypeScript i pet Chrome scenarija, uključujući prekid veze i dohvat nove runde nakon povratka.

### 05-010 · Završna provjera osnovnog opsega
2026-12-14 · Napredak · U 05-I dodani su pregled povijesti lika, povratak u odabranu čekaonicu nakon osvježavanja i npm run test:sheets. Prošli su izgradnja, TypeScript, 113 Node testova, jedan Vitest test i deset Chrome scenarija, a prošireni test povratka i usporedbe AC-a prošao je i nakon izmjena.

### 05-011 · Preostali opseg za igrače
2026-12-14 · Stanje · U nastavku faze 05 povezati trgovce, ponude među igračima i zajednički plijen iz 03-013 te provjeriti izbor pripremljenih likova, personalizaciju i odmor iz 03-012. Prije v1.0 u 09 provjeriti pune listove na fizičkim mobitelima i cijelu kampanju Neon Saints, jer dosadašnji LAN test pokriva samo probno bacanje. **Djelomično riješeno:** trgovci u [05-012](#05-012--trgovci-kupnja-i-prodaja), razmjena u [05-013](#05-013--trgovina-između-igrača). Plijen riješen u [05-014](#05-014--zajednički-inventar-i-podjela-plijena). Odabir riješen u [05-015](#05-015--odabir-pripremljenih-likova). Personalizacija riješena u [05-016](#05-016--personalizacija-lista-lika). Odmor riješen u [05-017](#05-017--kratki-i-dugi-odmor). Funkcije provjerene u [05-018](#05-018--završna-provjera-listova-likova), sadržaj i uređaji ostaju otvoreni u [05-019](#05-019--početni-podaci-za-neon-saints).

### 05-012 · Trgovci, kupnja i prodaja
2026-12-14 · Napredak · U 05-J povezan je dio 05-011 za trgovce s osobnim inventarom, zalihama, pregledom salda i doplatom drugom valutom. Nakon ispravka dvostrukog prikaza prošli su izgradnja, TypeScript, pet testova inventara i Chrome na 320 px s kupnjom i prodajom.

### 05-013 · Trgovina između igrača
2026-12-14 · Napredak · U 05-K povezan je dio 05-011 za ponude i protuponude, potvrde, otkazivanje i prikaz statusa DM odobrenja bez prikaza tuđih zaliha. Prošli su izgradnja, TypeScript, pet testova inventara i Chrome s dva igrača na 320 px uz provjeru poništavanja potvrda, salda i prijenosa predmeta.

### 05-014 · Zajednički inventar i podjela plijena
2026-12-14 · Napredak · U 05-L prema 05-011 i 02-025 povezani su preuzimanje, zahtjevi, glasovi, DM dodjela i podjela valute s ostatkom, uz blokadu izravnog preuzimanja dok postoji zahtjev. Prošli su izgradnja, TypeScript, pet testova inventara i Chrome s DM-om i dva igrača nakon sinkronizacije zahtjeva.

### 05-015 · Odabir pripremljenih likova
2026-12-14 · Napredak · U 05-M prema 05-011 igrač bez lika može poslati, promijeniti ili povući jedan zahtjev po igri, a DM odlučuje o dodjeli i tada se zatvaraju suparnički zahtjevi. Na privremenim bazama provjereni su prijelaz s v17 na v18, dva zahtjeva za istog lika i Chrome na 320 px.

### 05-016 · Personalizacija lista lika
2026-12-14 · Napredak · U 05-N prema 05-011 nadimak se sprema na poslužitelju prema ovlastima, a boja, veličina teksta i početna kartica u pregledniku po računu, igri i liku. Prošli su izgradnja, TypeScript, šest testova likova i pet Chrome scenarija uključujući ponovno učitavanje na 320 px.

### 05-017 · Kratki i dugi odmor
2026-12-14 · Napredak · U 05-O prema 05-011 DM potvrđuje odmor pojedinog lika izvan borbe, igrač vidi obnovu HP-a i resursa, a ručni način zadržava resurse. Prošli su izgradnja, TypeScript, 13 testova borbe i Chrome s prikazom igrača na 320 px.

### 05-018 · Završna provjera listova likova
2026-12-14 · Završetak · U 05-P za funkcije iz 05-011 prošli su izgradnja, TypeScript poslužitelja, 116 Node testova, jedan Vitest test i deset Chrome scenarija na privremenim bazama. Prikaz na 320 px provjeren je u Chromeu.

### 05-019 · Početni podaci za Neon Saints
2026-12-14 · Prepreka · Provjera nove igre u 05-P vratila je prazne listove za DOC, HEX, REX-09 i RIOT, a testovi iz 05-018 zasebno upisuju podatke. Za v1.0 treba povezati izvorne podatke s novom igrom te u fazi 09 provjeriti cijelu kampanju na fizičkim uređajima prema 05-011. **Podaci povezani:** [05-020](#05-020--izvorni-listovi-neon-saints), fizički uređaji ostaju za 09.

### 05-020 · Izvorni listovi Neon Saints
2026-12-14 · Završetak · U 05-Q riješen je unos iz 05-019 iz dokumenata DOC, HEX, REX-09 i RIOT za nove igre iz sučelja, uključujući početnu opremu, priče i tajne, bez izmjene postojećih igara. Prošli su izgradnja, TypeScript, sedam testova likova i dva Chrome scenarija, a fizičke uređaje i cijelu kampanju provjeriti u 09.

### 05-021 · Probni pregled listova likova
2026-12-27 · Napredak · START-SHEETS.bat pokreće izoliranu lokalnu probu na portu 4188 za DOC, HEX, REX-09 i RIOT bez promjene dizajna. U Chromeu je na 390 px potvrđen prikaz sva četiri lika u testnom procesu, a pristup iz drugog procesa nije potvrđen. Pokretač zamijenjen u 05-022.

### 05-022 · DOC na računalu i mobitelu
2026-12-27 · Napredak · START-SHEETS.bat sada otvara samo DOC-a na portu 4189 s lijevim izbornikom od 960 px, a u Chromeu su provjerene dvije istodobne prijave, zasebne kartice i sinkronizacija HP-a. Nakon pregleda prenijeti dogovorene izmjene na ostale likove i testirati na fizičkim uređajima u 09. Pokretanje izmijenjeno u 05-023.

### 05-023 · Automatsko otvaranje DOC-a
2026-12-27 · Ispravak · Nakon prijave iz 05-022 pokretac bira slobodan port, ispisuje poveznicu i poziva preglednik kad je posluzitelj spreman. Provjereni su BAT i prikaz lista u Chromeu, a automatsko otvaranje na korisnikovoj radnoj povrsini treba potvrditi.

### 05-024 · Avatar i prikaz opreme
2026-12-27 · Zahtjev · Korisnik je potvrdio automatsko otvaranje iz 05-023 i zatražio avatar za svakog lika, prvo za DOC-a. Prikaz cijele figure s opremom na klik još je prijedlog. Izvedeno u 05-025.

### 05-025 · DOC u tri panela
2026-12-27 · Napredak · Za 05-024 dodani su portret, statična figura s interaktivnom opremom, pregled atributa i desni panel sa stanjem lika. Chrome je potvrdio sinkronizaciju HP-a i opreme između dvije prijave, a nakon pregleda DOC-a slijede ostali likovi i fizička provjera u 09.

### 05-026 · Sažeti prikaz opreme
2026-12-27 · Ispravak · U DOC-ovu prozoru Lik i oprema gumb Opremi ili Skini sada je uz naziv i dostupne bonuse, a strelica otvara detalje. Chrome je potvrdio otvaranje detalja i sinkronizaciju opremanja bez širenja retka.

### 05-027 · DOC i mjesta za opremu
2026-12-27 · Napredak · Odabrana opcija C zamjenjuje prikaz iz 05-026 s deset mjesta oko figure, filtriranjem prema nazivu i kategoriji te usporedbom prije opremanja. Chrome je potvrdio sinkronizaciju opremanja i skidanja štita u dvije prijave.

### 05-028 · Prihvaćen prikaz opreme
2026-12-27 · Odluka · Korisnik je prihvatio izgled DOC-ova prikaza opreme iz 05-027. Nakon dovršetka DOC-a primijeniti raspored na ostale likove i testirati u fazi 09.

### 05-029 · DOC i pregled provjera
2026-12-27 · Napredak · DOC ima odvojene atribute, spašavanja, vještine i pasivne provjere, pomoć početnicima i prikaz oporavka uz DM potvrdu. Chrome je za unos 10 potvrdio WIS 13, spašavanja WIS 15 i CHA 11 te Medicinu 15 uz dvije istodobne prijave.

### 05-030 · Široki prikaz i sažeti izbornik
2026-12-27 · Napredak · DOC na računalu koristi punu širinu, a na mobitelu su kartice u dva reda. U Chromeu je provjerena dostupnost izbornika pri pomicanju i povratak na početak sadržaja na širinama 1920, 1366 i 390 px.

### 05-031 · Mapa, zaglavlje i bacanja uz HP
2026-12-27 · Napredak · DOC ima Mapu u lijevom izborniku, objedinjeno zaglavlje i atribute sa spašavanjima uz HP na svim karticama. U Chromeu su prošli testovi lista i borbe te provjere zastora i odjave u lokalnoj probi.

### 05-032 · Manja mapa i pregled kartica
2026-12-27 · Ispravak · DOC-ova mapa na 1366 × 768 smanjena je s 473 na 425 px visine, a na mobilnom prikazu ujednačena je širina sadržaja. Pregledano je sedam kartica i prošli su testovi lista i borbe u Chromeu.

### 05-033 · DOC, sposobnosti i inventar
2026-12-27 · Napredak · Na 1366 × 768 dva stupca i sažeti filtri smanjili su visinu Sposobnosti s 1573 na 797 px, a Inventara s 1083 na 722 px uz predmete iznad razmjene i trgovine. U Chromeu su prošli pretraga, filtri, detalji i promjena prikaza na računalu i simuliranom mobitelu.

### 05-034 · Ponavljanje panela kockica
2026-12-27 · Ispravak · Razdvojeni su jednaki React ključevi panela igrača. Nakon 24 promjene kartice i osvježavanja ostao je jedan panel umjesto 50.

### 05-035 · Borba i brze radnje
2026-12-27 · Napredak · DOC ima osam lokalno podesivih prečaca, prikaz redoslijeda poteza i preostalog kretanja. Prošli su testovi lista i borbe u Chromeu.

### 05-036 · Kockice ispod HP-a
2026-12-27 · Napredak · Jedini DOC-ov panel kockica premješten je ispod HP-a uz sažetak zadnjeg bacanja i vidljive zahtjeve DM-a. Prošli su testovi lista, prečaca, fizičkog unosa i zahtjeva DM-a u Chromeu.

### 05-037 · DOC, Dnevnik i Priča
2026-12-27 · Napredak · Prihvaćen je položaj kockica iz 05-036, Dnevnik je dobio odvojeni uređivač i popis, a Priča portret uz biografiju. Chrome je potvrdio zatvorenu tajnu te spremanje, pretragu bez dijakritika i sinkronizaciju uređene bilješke između dvije prijave istog računa.

### 05-038 · Završni pregled DOC-a u borbi
2026-12-27 · Napredak · START-DOC-BORBA.bat otvara izoliranu borbu na DOC-ovu potezu, a skraćeni obrasci ostavljaju gumbe vidljivima iznad prečaca. Prošla su tri Chrome testa, uključujući potrošnju akcije, izmjenu poteza, pauzu, nastavak i završetak borbe uz dvije prijave.

### 05-039 · Kretanje na karti iz Borbe
2026-12-27 · Napredak · DOC iz Borbe otvara kartu s odabirom cilja, pregledom udaljenosti i preostalog kretanja, uz zaseban ručni unos. Samo proba iz 05-038 dopušta izravnu potvrdu umjesto čekanja DM-a, a Chrome je provjerio potrošnju 5 od 30 ft i blokadu predalekog pomaka.

### 05-040 · Doseg i putanja na karti
2026-12-27 · Napredak · U DOC-ovu prikazu iz 05-039 označeni su izravni doseg, putanja i nedostupni cilj, uz provjeru kroz 10 testova karte i 3 testa u Chromeu. U fazi 08 provjeriti nacrtane zidove bez unesene prepreke na karti Posljednja stanica prije testiranja u 09. Otvoreno u 08-013.

### 05-041 · Listovi svih četiriju likova
2026-12-27 · Napredak · Raspored DOC-a prenesen je na HEX, RIOT i REX-09 uz zasebne ilustracije, opremu i prečace te lokalni izbor kroz START-LIKOVI.bat. U Chromeu je provjeren prikaz sva četiri lika i prošla su četiri automatizirana testa, a provjera na fizičkim uređajima slijedi u 09 nakon 08-013.

### 05-042 · Odobren izgled svih likova
2026-12-27 · Odluka · Danijel je prihvatio izgled iz 05-041 i odobrio slanje izmjena DM ploče i listova likova na zasebnu granu uz PR prema main. Prije provjere na uređajima slijedi 08-013.

## 06 – Soundboard i Asset Manager

### 06-001 · Početna zbirka zvukova i glazbe
2026-12-14 · Napredak · U razgovoru 05.Character Sheets Danijel potvrđuje da je pripremio manju zbirku zvučnih efekata i glazbe za 00-003. U fazi 06 provjeriti lokaciju i pripremiti uvoz jer u projektnoj mapi nisu pronađene audiodatoteke. **Pronađeno:** [06-003](#06-003--pregled-mapa-music-i-sounds), uvoz otvoren. **Probni uvoz završen:** [06-004](#06-004--uvoz-zvuka-iz-podmapa).

### 06-002 · Provjera zbirke i zvuka na poslužitelju
2026-12-14 · Napredak · Prošlo je svih devet testova materijala i zvuka na poslužitelju. Uvoz zbirke iz 06-001 i reprodukcija u pregledniku ostaju otvoreni.

### 06-003 · Pregled mapa Music i Sounds
2026-12-14 · Napredak · U razgovoru 05.Character Sheets pronađena je zbirka iz 06-001 i 06-002 u korijenu projekta, s 18 audiodatoteka u Music i 490 u Sounds. SHA-256 potvrđuje 460 različitih sadržaja i 48 dodatnih kopija, a uvoz u aplikaciju ostaje otvoren. **Probni uvoz završen:** [06-004](#06-004--uvoz-zvuka-iz-podmapa).

### 06-004 · Uvoz zvuka iz podmapa
2026-12-14 · Napredak · Za 06-003 dodan je DM pregled i odabir podmapa s preskakanjem kopija po sadržaju. Na privremenoj bazi prošli su uvoz 460 od 508 zapisa i ponovni pregled bez novih unosa, dok provjera sučelja i uvoz u stvarnu igru ostaju otvoreni. **Sučelje provjereno:** [06-005](#06-005--pregled-materijala-igre).

### 06-005 · Pregled materijala igre
2026-12-14 · Napredak · U 06-C dodani su pretraga, kategorije, favoriti i lokalni pregled materijala igre. Izgradnja i Chrome test uvoza iz 06-004, filtriranja, favorita, učitavanja WAV-a i zastora prošli su na privremenoj bazi, a stvarna igra ostaje neizmijenjena.

### 06-006 · Lokalni Soundboard za DM-a
2026-12-14 · Napredak · U 06-D dodane su istodobne trake, četiri kanala, zasebne glasnoće, petlje, prijelazi i trenutno zaustavljanje svega. Izgradnja i Chrome test s dvije trake prošli su na privremenoj bazi, a sinkronizacija uređaja ostaje za 06-H. **Provjera u Chromeu:** [06-010](#06-010--zvuk-na-uređajima-igrača).

### 06-007 · Uređivanje zvučnih isječaka
2026-12-14 · Napredak · U 06-E dodani su zvučni val, milisekundne granice isječka i petlje, normalizacija vršne razine i lokalno preslušavanje. Izgradnja i Chrome test spremanja i ponovnog otvaranja dvaju isječaka kao zasebnih kombinacija s jednom trakom prošli su na privremenoj bazi, a povezivanje s višekanalnim kombinacijama slijedi u 06-F. **Povezano:** [06-008](#06-008--zvučne-kombinacije).

### 06-008 · Zvučne kombinacije
2026-12-15 · Napredak · U 06-F povezani su isječci iz 06-007 i cijele datoteke uz kanale, petlje, odgode, nasumične stanke i prijelaze. Izgradnja i Chrome test spremanja, pokretanja, zamjene i zaustavljanja dviju kombinacija prošli su na privremenoj bazi.

### 06-009 · Zvuk pri ulasku u scenu
2026-12-15 · Napredak · U 06-G DM povezuje kombinaciju sa scenom ili završetkom, a potvrđen prijelaz pokreće lokalnu reprodukciju uz mogućnost ručnog upravljanja. Prošli su izgradnja, devet poslužiteljskih testova i Chrome provjera tihog pregleda, pokretanja, zaustavljanja i uklanjanja veze na privremenoj bazi.

### 06-010 · Zvuk na uređajima igrača
2026-12-15 · Napredak · Za 06-006 dodani su Tabletop, Online i Hybrid za kombinacije, prava po datoteci, osobne glasnoće i nastavak prema vremenu poslužitelja. Prošli su izgradnja, devet testova i dva Chrome prozora s ponovnim učitavanjem i opozivom pristupa, a u 06-I treba izmjeriti kašnjenje i provjeriti kratke efekte na fizičkim uređajima. **Djelomično provjereno:** [06-011](#06-011--kratki-efekti-i-mobilni-prikaz), fizički uređaji ostaju za 09.

### 06-011 · Kratki efekti i mobilni prikaz
2026-12-15 · Napredak · Za 06-010 u 06-I uvedeni su odgoda od 450 ms za mrežni zvuk i provjera svakih 200 ms te popravljen prikaz na 320 px. Prošli su izgradnja, 117 Node testova i Chrome test s 80 ms isječkom uz razliku zakazanih početaka od 4,5 ms na istom računalu, a stvarno kašnjenje zvučnika i Wi-Fi provjeriti na fizičkim uređajima u 09.

## 07 – Campaign Editor

### 07-001 · Veze scena u privatnim nacrtima
2026-12-15 · Napredak · U 07-A proširen je prikaz iz 04-041 pregledom dolazaka, izbora i zajedničkih radnji te otvaranjem povezanog nacrta bez prijelaza u igri. Izgradnja je prošla, provjera u pregledniku još nije provedena. **Provjereno:** [07-002](#07-002--stablo-priče).

### 07-002 · Stablo priče
2026-12-15 · Napredak · U 07-B dodan je pregled grana od aktivne scene, povratnih veza i završetaka s otvaranjem nacrta. Izgradnja i Chrome provjera 07-001 i 07-002 prošle su na privremenoj bazi s dodatnom scenom i povratnom vezom jer nova igra sadrži samo Posljednju stanicu.

### 07-003 · Uređivanje izbora i posljedica
2026-12-15 · Napredak · U 07-C DM može dodavati i mijenjati nedovršene izbore, polazište, odredište, vidljivost, uvjete i posljedice. Izgradnja i Chrome test na privremenoj bazi prošli su uz očuvanje uvjeta i posljedica nakon preimenovanja te bez promjene stanja svijeta i aktivne scene, a kod sukoba verzija unos treba ručno prenijeti.

### 07-004 · NPC-evi i dijalozi
2026-12-15 · Napredak · U 07-D DM povezuje dijalog s NPC-em iz igre, preuzima replike s lista lika te uređuje upute, vidljivost, uvjete, posljedice i prijelaze uz prikaz u skripti. Prošli su izgradnja, osam testova priče i Chrome provjera javne replike i privatnih uputa na privremenoj bazi.

### 07-005 · Mape, zvukovi i predmeti scena
2026-12-15 · Napredak · U 07-E Priprema povezuje scenu ili završetak s privatnim pregledom mape i popisom predmeta u skripti bez objave ili dodjele, a zvuk koristi vezu iz 06-009 i osvježava Soundboard. Prošli su izgradnja, osam testova priče i dva Chrome scenarija na privremenim bazama.

### 07-006 · Provjera logike kampanje
2026-12-15 · Napredak · U 07-F Priprema prikazuje prekinute veze, proturječne uvjete, nedostupne scene i grane bez puta do završetka. Provjera je strukturna i ne simulira sve moguće odluke igrača.

### 07-007 · Iznenadne scene s povratkom
2026-12-15 · Napredak · DM može pregledati i aktivirati iznenadnu scenu te nastaviti izvornu bez ponavljanja ulaznih posljedica, uz očuvanje odluka i promjena stanja. Prijelaz u drugu redovnu scenu zatvara povratak, a za 07-006 i 07-007 prošli su izgradnja, 14 testova i Chrome scenarij na privremenoj bazi.

### 07-008 · Završna provjera Campaign Editora
2026-12-15 · Završetak · U 07-G prošli su izgradnja, 124 redovna Node testa, zasebno uključeni test uvoza lokalnog zvuka i pet Chrome scenarija na privremenim bazama. Za 07-007 potvrđen je povratak nakon osvježavanja i provjeren je prikaz izbora na 320 px, a cijelu kampanju Neon Saints i fizičke uređaje treba provjeriti u 09.

## 08 – Interaktivne mape

### 08-001 · Odabir oznaka na karti borbe
2026-12-15 · Napredak · U 08-A DM iz karte ili legende lokalno ističe oznaku i vidi stupac i redak od 1. Prošli su izgradnja, osam testova mapa i Chrome provjera odabira i skrivanja privatne oznake.

### 08-002 · Zumiranje i pomicanje karte
2026-12-15 · Napredak · U 08-B DM lokalno povećava kartu borbe do 500 %, pomiče je i vraća cijeli prikaz. Prošli su izgradnja, osam testova mapa i Chrome test mišem i simuliranim dodirom s dva prsta, a fizičke uređaje provjeriti u 09.

### 08-003 · Pomicanje tokena i dozvole kretanja
2026-12-15 · Napredak · U 08-C DM postavlja skrivene tokene likova i NPC-eva s listom, potvrđuje pomak, uređuje vidljivost i dozvole te odlučuje o zahtjevima. Prošli su izgradnja, osam testova mapa i Chrome provjera postavljanja, dozvole, povlačenja i privatnosti, a slanje zahtjeva iz sučelja igrača ostaje za 08-H. **Dovršeno u pregledniku:** [08-008](#08-008--sinkronizacija-karata-i-pomaka).

### 08-004 · Magla i otkrivanje područja
2026-12-15 · Napredak · U 08-D DM uređuje polja i pravokutnike za grupu ili pojedinca, vraća grupne postavke i poništava ili ponavlja zadnju promjenu. Prošli su izgradnja, osam testova mapa i Chrome provjera, a uz maglu igrači vide polja i dopuštene oznake bez pozadinske slike.

### 08-005 · Interaktivni objekti i tajni prolazi
2026-12-15 · Napredak · U 08-E DM postavlja i uređuje skrivene objekte, provjerava DC, mijenja prohodnost i potvrđuje dodjelu povezane karte grupi. Izgradnja i Chrome test potvrdili su odbijanje slabog rezultata i dodjelu karte igraču preko API-ja, a automatski prikaz na uređajima igrača provjeriti u 08-H. **Dovršeno u pregledniku:** [08-008](#08-008--sinkronizacija-karata-i-pomaka).

### 08-006 · Mjerenje udaljenosti i područja efekata
2026-12-15 · Napredak · DM privatno mjeri izravnu udaljenost, provjerava prepreke i raspoloživo kretanje te pregledava tokene u krugu, stošcu, liniji, kvadratu i prstenu. Prošli su izgradnja, osam testova mapa i Chrome provjera svih šest načina bez promjene verzije karte.

### 08-007 · Karta aktivne scene
2026-12-15 · Napredak · U 08-G karta borbe prati vezu iz 07-005 uz mogućnost ručnog odabira, bez automatske objave igračima. Prošli su izgradnja i dva Chrome scenarija, uključujući pregled iznenađenja, scenu bez karte i povratak nakon osvježavanja s isključenim privatnim slojevima.

### 08-008 · Sinkronizacija karata i pomaka
2026-12-15 · Napredak · U 08-H za 08-003 i 08-005 dodani su dodjela karte grupi, prikaz igraču i zahtjevi za kretanje uz zaštitu od dvostrukog slanja. Prošli su izgradnja, 124 Node testa (jedan preskočen) i dva Chrome scenarija s provjerom odbijanja, odobrenja i promjene karte na 375 px, a fizičke uređaje provjeriti u 09.

### 08-009 · Ping i crtanje po karti
2026-12-15 · Napredak · U 08-I DM i igrači mogu označiti polje na osam sekundi, crtati, dodavati tekst i uklanjati vlastite oznake, a DM upravlja dozvolom crtanja. Prošli su izgradnja, osam testova mapa i dva Chrome scenarija s provjerama isteka pinga i privatnosti crteža.

### 08-010 · Pozadina karte pod maglom
2026-12-15 · Napredak · Za 02-110 i 04-045 lokalni Windows poslužitelj izrađuje zaseban PNG grupne ili osobne karte bez skrivenih piksela, uz zatamnjenje istraženih polja i provjeru ovlasti prije slanja. Prošli su izgradnja, 124 Node testa (jedan preskočen), dva Chrome scenarija i pet istodobnih zahtjeva, a pri selidbi na hosting provjeriti zamjenu za Windows System.Drawing. **Zamijenjeno:** [10-009](#10-009--magla-bez-powershella).

### 08-011 · Završna provjera interaktivnih mapa
2026-12-15 · Završetak · U 08-K DM može izraditi prvu kartu sa slikom i neobaveznom maglom, a novi odabir magle čeka spremljenu verziju. Prošli su izgradnja, 124 redovna Node testa, zaseban test uvoza zvuka, Vitest i tri Chrome scenarija na privremenim bazama, dok u 09 treba pripremiti stvarne karte Neon Saintsa i provjeriti fizičke uređaje.

### 08-012 · Procjena dinamičnog osvjetljenja
2026-12-15 · Procjena · Za 00-038 provjereno je da prepreke određuju prohodnost, a za dinamično osvjetljenje treba zasebno opisati zaklanjanje pogleda, izvore svjetla i vid likova. Trenutačno otkrivanjem upravlja DM, a o automatizaciji se može odlučiti nakon probne igre u 09.

### 08-013 · Zidovi i prepreke na Posljednjoj stanici
2026-12-27 · Odgoda · Prije faze 09 uskladiti prohodnost s nacrtanim zidovima, vratima i preprekama na karti Posljednja stanica iz 05-040. Provjeriti da doseg i potvrda pomaka blokiraju prolazak kroz zid, dopuštaju otvorene prolaze i ne otkrivaju skrivene DM podatke.

## 09 – Testiranje i ispravci

### 09-001 · Početna regresijska provjera
2026-12-15 · Napredak · Razdvojeni su Vitest i Playwright, dodana je naredba npm run test:regression i ispravljena provjera jezika i sinkronizacije na privremenoj bazi nakon osvježavanja. U odvojenim pokretanjima prošli su izgradnja, 124 redovna Node testa, uvoz zvuka, jedan Vitest test i 13 Chrome scenarija, a za 08-011 ostaju stvarne karte i fizički uređaji.

### 09-002 · Provjera sadržaja nove igre
2026-12-15 · Prepreka · Provjera 09-B skriptom scripts/check-neon.mjs potvrđuje četiri popunjena lista iz 05-020, ali od sedam scena iz DM priručnika postoji samo naslov prve, bez odluka i sva tri završetka. Prije probne igre u 09 treba povezati priču, NPC-e, susrete, karte i zvuk s novom igrom.

**Djelomično riješeno** — [09-003](#09-003--priča-i-završeci-neon-saintsa). NPC-i povezani u [09-004](#09-004--npc-i-i-razgovori-po-scenama). Susreti povezani u [09-005](#09-005--borbeni-susreti-neon-saintsa). Karte povezane u [09-006](#09-006--karte-neon-saintsa). Zvuk povezan u [09-008](#09-008--glazba-i-efekti-scena).

### 09-003 · Priča i završeci Neon Saintsa
2026-12-15 · Napredak · U 09-B.1 za 09-002 nove igre dobivaju sedam scena, 11 odluka, tri završetka i privatne DM upute za bacanja. Prošlo je 126 Node testova uključujući 12 putanja te Chrome provjera uvoda, a NPC-i, susreti, karte i zvuk ostaju za nastavak faze 09.

### 09-004 · NPC-i i razgovori po scenama
2026-12-15 · Napredak · Za 09-002 i 09-003 u 09-B.2 dodano je devet NPC-eva s privatnim bilješkama, početnim odnosima i 11 razgovora u novim igrama. Prošlo je osam Node testova s provjerama 12 putanja i Chrome provjera ponude Tete Static, a susreti, karte i zvuk ostaju za nastavak faze 09.

### 09-005 · Borbeni susreti Neon Saintsa
2026-12-15 · Napredak · Za 09-002 i 09-004 u 09-B.3 dodano je 29 predložaka za tri ili četiri igrača, osam borbenih listova i dolazak pojačanja uz potvrdu DM-a. Prošla je izgradnja, 22 Node testa i provjera odabira u Chromeu, a karte i zvuk ostaju za nastavak faze 09.

### 09-006 · Karte Neon Saintsa
2026-12-15 · Napredak · Za 09-002 i 09-005 u 09-C.1 četiri izvorne karte bez magle povezane su sa šest scena u novim igrama, uz ručnu dodjelu grupi i 17 privatnih oznaka. Prošlo je 128 Node testova i provjera prikaza bara u Chromeu, a raspored oznaka treba potvrditi na probnoj igri.

### 09-007 · Automatska promjena karata i početni tokeni
2026-12-15 · Napredak · Za 09-006 u 09-C.2 DM može uključiti praćenje javne scene za grupu uz očuvane osobne dodjele, a nove igre dobivaju četiri tokena po karti uz odobravanje pomaka. Prošlo je 129 Node testova i provjera spremanja postavke u Chromeu, a položaje provjeriti na probnoj igri.

### 09-008 · Glazba i efekti scena
2026-12-15 · Napredak · Za 09-002 u 09-C.3 nove igre iz lokalne kolekcije učitavaju deset kombinacija za sedam scena i tri završetka te deset ručnih efekata na DM uređaju. Prošlo je 130 Node testova i dva Chrome scenarija uključujući pokretanje uvoda, a glasnoću i sinkronizaciju na fizičkim uređajima provjeriti u 09-G.

### 09-009 · Jezik po kartici preglednika
2026-12-15 · Ispravak · U 09-D ponovljen je i ispravljen prijenos jezika pri osvježavanju početnog zaslona u dvije kartice istog profila, a aplikacija traži da preglednik ne prevodi sadržaj. Prošle su izgradnja i tri Chrome scenarija s ponovnim spajanjem i promjenom scene, dok puni engleski prijevod DM i igračkog sučelja ostaje otvoren za nastavak 09-D.

**Djelomično riješeno** u [09-010](#09-010--zajednički-izbor-jezika).

### 09-010 · Zajednički izbor jezika
2026-12-15 · Napredak · U 09-D.2 za 09-009 povezan je izbor HR/EN po kartici za početni zaslon, prijavu, čekaonicu, navigaciju, sesije i osnovne kontrole karte igrača. Prošla je izgradnja i tri Chrome scenarija uključujući očuvanje unosa, a preostale panele i listove likova treba prevesti u nastavku 09-D.

**Djelomično riješeno** u [09-011](#09-011--listovi-likova-inventar-i-borba).

### 09-011 · Listovi likova, inventar i borba
2026-12-15 · Napredak · U 09-D.3 za 09-010 dodani su HR/EN prijevodi u 17 komponenti za likove, trgovinu, plijen, sposobnosti, odmor i borbu. Prošle su izgradnja i pet Chrome scenarija s provjerama odabranog predmeta, resursa i runde, a ostali DM paneli ostaju za nastavak 09-D.

### 09-012 · DM paneli i promjena jezika
2026-12-15 · Napredak · U 09-D.4 za 09-010 dodana su 972 prijevoda za DM panele, kockice, zvuk, karte i uređivanje kampanje. Prošli su izgradnja i svih 13 Chrome scenarija. Provjeren je nespremljeni tekst scene i zasebno prošireni test kockica za formulu, fizički unos i 3D postavku. Preostaje provjera dinamičkih poruka i dijaloga.
### 09-013 · Promjena jezika obavijesti
2026-12-17 · 09-D.5 · U 23 komponente prijevod statusnih poruka određuje se pri prikazu. Ispravljeni su i dijalozi kockica i rasporeda. Novi test otkrio je zaostalu englesku potvrdu slanja provjere. Nakon ispravka prošli su izgradnja i svih 13 Chrome scenarija. Preostaju složene poruke s promjenjivim podacima, primjerice napredak uvoza zvuka.

### 09-014 · Složene poruke u igri
2026-12-17 · 09-D.6 · U osam komponenti poruke se prevode pri prikazu. Prošireni testovi provjeravaju broj pregledanih zvukova, ime dobitnika plijena i potrošnju resursa nakon promjene jezika. Prošla je produkcijska izgradnja i svih 13 Chrome scenarija.

### 09-015 · Provjera HR/EN sučelja
2026-12-17 · 09-D.7 · Dopunjeni prijevodi rasporeda, glasova, uloga, primatelja i mjerenja. Prošli su izgradnja i svih 13 Chrome scenarija s proširenim provjerama glasova i rasporeda. Zasebna provjera šest načina mjerenja na oglednoj karti dala je iste rezultate na oba jezika.

### 09-016 · Istodobna bacanja i prekid veze
2026-12-17 · 09-E.1 · DM i dva igrača u odvojenim Chrome sesijama. Kod sukoba verzija drugi igrač provjerava stanje i ponavlja bacanje. Simulirani prekid čuva opis, blokira bacanje i nakon povratka veze osvježava povijest bez duplikata. Prošla je izgradnja i svih 14 testova. Fizički uređaji nisu korišteni.

### 09-017 · Sinkronizacija karata i scena
2026-12-17 · 09-E.2 · DM naredbe preko API-ja i dva igrača u Chromeu. Provjereni pomak DOC-a, ponovno spajanje u klubu, scena bez karte, povratak u bar i zasebna osobna karta dok grupa prelazi na postaju. Prošla dva Node testa i dva Chrome scenarija. Igračka karta i dalje se osvježava svake dvije sekunde.

### 09-018 · Brže osvježavanje karata
2026-12-17 · 09-E.3 · WebSocket najavljuje promjene karte i priče bez slanja sadržaja. Klijenti dohvaćaju svoj prikaz, uz rezervnu provjeru igračke karte svake dvije sekunde. Lokalno u Chromeu pomak na oba prikaza 2451 ms prije, 257 i 211 ms poslije. Naslov scene 1853 ms prije, 866 i 907 ms poslije. Prošla izgradnja, 15 Chrome scenarija i 2 Node testa karata.

### 09-019 · Sinkronizacija zvuka i scena
2026-12-17 · 09-E.4 · Obavijesti za zvuk i scene preko WebSocketa, rezervna provjera svakih 1,5 s uz aktivnu vezu i 200 ms bez nje. Nakon propuštenog kratkog efekta uvedena brža rezerva. Prošlo svih 15 Chrome scenarija i Node provjera zvuka deset scena. Dva mjerenja razlike zakazanih početaka efekta 6,5 i 4,6 ms. Uz zvuk i prekid veze drugog igrača prikaz naslova kluba trajao je 6,47 i 6,69 s. Uzrok još treba utvrditi.

### 09-020 · Kašnjenje pri promjeni scene
2026-12-17 · 09-E.5 · Objedinjen dohvat dodijeljene karte i revizije slike, karta dobiva prednost pri promjeni scene. Mjeri se i dekodiranje slike. Uz odvojene Chrome procese 101–123 ms do slike kluba, 114 ms u završnom testu. Prošlo svih 15 zadanih Chrome scenarija i dva Node testa. Dodatna proba s DND_SHARED_CHROME=1 i simuliranim prekidom u istom pregledniku i dalje pokazuje kašnjenje i povremeni neuspjeh provjere zvuka. Treba usporediti fizičke uređaje.

### 09-021 · Priprema Wi-Fi probe
2026-12-17 · 09-F.1 · START-WIFI-PROBA.bat gradi punu aplikaciju na privatnoj Wi-Fi adresi, port 4175. Privremena proba za DM-a, DOC-a i HEX-a traje najviše dva sata. Prošla izgradnja i svih 16 Chrome testova, uključujući lokalnu probu s dva mobilna prikaza i bacanjem bez ugrađenog randomUUID. Stvarni Wi-Fi i fizičke mobitele treba provjeriti prema README.md.

### 09-022 · Ulazak s mobitela
2026-12-17 · 09-F.2 · Oba mobitela pokazala su prijavu za DM-a. U probi osnovna adresa i /?dm sada nude unos 12 znakova iza /seat/ iz retka DOC ili HEX. Provjereno na aktivnoj Wi-Fi adresi u Chromeu i s oba probna koda na zasebnoj bazi. Čeka se potvrda s mobitela.

### 09-023 · Bacač kockica
2026-12-17 · 09-F.3 · Na tri fizička uređaja korisnik je odmah vidio javno bacanje 15 bez imena. Poslužitelj sada bilježi ime bacača pri bacanju, a zadnji rezultat i povijest prikazuju ga odvojeno od lika. Prošlo je 13 Node i 4 Chrome testa. Za fizičku provjeru izmjene treba ponovno pokrenuti probu.

### 09-024 · Potvrda prikaza bacača
2026-12-17 · 09-F.3 · Korisnik potvrdio prikaz zadnjeg bacanja DOC 11 i povijesti DOC 11, HEX 1 u engleskom sučelju fizičke probe.

### 09-025 · Pomicanje tokena na mobitelima
2026-12-17 · 09-F.4 · Korisnik potvrđuje da je zahtjev vidljiv i da se tokeni odmah pomiču na karti na mobitelima.

### 09-026 · Zasebna karta za DM-a
2026-12-17 · 09-F.4 · Korisnik potvrdio pomicanje tokena s DM računala i prikaz na oba mobitela. Na njegov prijedlog karta je izdvojena u zaseban panel s gumbom Otvori kartu u zaglavlju i prečacem iz borbe. Prošla četiri testa rasporeda i pet Chrome scenarija.

### 09-027 · Prijelaz iz bara u Crni Orhidej
2026-12-17 · 09-F.5 · U izoliranoj probi DM je kroz sučelje pregledao pa potvrdio izbor. Oba mobilna prikaza zadržala su kartu bara do potvrde, zatim dekodirala kartu kluba i preuzela pripadajući zvuk. Preostaje fizička potvrda prikaza i zvuka.

### 09-028 · Fizička potvrda promjene scene
2026-12-17 · 09-F.5 · Korisnik potvrđuje promjenu glazbe i karte, vidljive tokene i prijelaz bez primjetnog kašnjenja na fizičkoj probi.

### 09-029 · Zajednički san i povratak u bar
2026-12-17 · 09-F.6 · Korisnik potvrđuje da je karta nestala tijekom sna, pri povratku se prikazala karta bara sa sačuvanim položajima tokena i glazba se promijenila.

### 09-030 · Ponovno povezivanje HEX-a
2026-12-21 · 09-F.7 · Korisnik potvrdio da se karta prikazala i glazba odmah nastavila bez ručnog osvježavanja nakon povratka veze.

### 09-031 · Inicijativa i povratak HEX-a
2026-12-21 · 09-F.8 · Korisnik potvrdio prvu rundu, DOC na potezu i blokadu HEX-ovih akcija. Prijavljen povratak na unos koda. Ispravljena ponovna uporaba poništene prijave nakon odjave. Chrome test potvrdio novi token za isti kod i odbijanje starog tokena. Čeka se fizička provjera.

### 09-032 · Ponovni ulazak HEX-a
2026-12-21 · 09-F.8 · Korisnik na mobitelu potvrdio uspješan ulazak, odjavu i ponovni ulazak HEX-a istim kodom.

### 09-033 · Potrošnja akcija i izmjena poteza
2026-12-21 · 09-F.9 · Korisnik potvrdio potrošnju DOC-ove akcije, prelazak na HEX i bonus akciju te DOC-ov novi potez s obnovljenom akcijom u drugoj rundi.

### 09-034 · Provjera HP-a
2026-12-21 · 09-F.10 · Promjena se vidjela na mobitelu. Prijavljeno 14 → 19 HP. Treba razjasniti je li 14 bilo prije ili nakon štete te potvrditi pojedinačne iznose.

### 09-035 · Ispravak završnog HP-a
2026-12-21 · 09-F.10 · Korisnik ispravio završni HP na 17. Ako je 14 stanje nakon štete, liječenje od 3 HP odgovara rezultatu.

### 09-036 · Privremeni HP
2026-12-21 · 09-F.11 · Nakon testa s 5 privremenih HP i 7 štete korisnik potvrdio očekivanih 15 HP na računalu i mobitelu.

### 09-037 · Osobni efekti u borbi
2026-12-21 · 09-F.12 · Korisnik potvrdio AC +5 i Shield s jednim preostalim potezom nakon uključivanja Statuses. Dogovoreno i implementirano da upravljač lika vidi efekte, trajanje i dopuštene promjene AC-a i brzine neovisno o javnim statusima. Prošlo 14 Node testova i mobilni Chrome test. Preostaje fizička potvrda isteka.

### 09-038 · DM pregled efekata
2026-12-21 · 09-F.12 · Odvojen je prikaz aktivnih efekata od polja za novi unos. DM vidi trajanje, izvor, promjene AC-a i brzine ili poruku da nema efekata. Prošla izgradnja i dva Chrome scenarija.

### 09-039 · Potvrda DM prikaza
2026-12-21 · 09-F.12 · Korisnik potvrđuje da se vidi novi odjeljak Active effects. Istek Shielda i povratak AC-a još nisu potvrđeni.

### 09-040 · Istek Shielda
2026-12-21 · 09-F.12 · Korisnik potvrdio da je DM vidio No active effects, DOC-ov AC smanjio se za 5 i Shield je nestao na DOC-ovu mobitelu.

### 09-041 · Pauziranje i nastavak borbe
2026-12-21 · 09-F.13 · Oba mobitela odmah su prikazala pauzu i blokirala akcije. Nastavak je zadržao rundu i aktivnog igrača te ponovno omogućio akcije.

### 09-042 · Poništavanje i ponavljanje poteza
2026-12-21 · 09-F.14 · Fizička proba potvrdila prijelaz s HEX-a u četvrtu rundu, Undo na treću i Redo na četvrtu uz očekivanu dostupnost akcija.

### 09-043 · Završetak borbe
2026-12-21 · 09-F.15 · Oba mobitela prikazuju završenu borbu, DOC zadržava 15 HP-a, tokeni su na karti, karta i glazba nastavljaju raditi, DM je primio potvrdu.
### 09-044 · Kratki odmor
2026-12-21 · 09-F.16 · DOC je nakon kratkog odmora presao s 15 na 17 HP-a. Mobitel je odmah prikazao 17 HP-a, HEX-ov HP ostao je isti, a DM je primio potvrdu.

### 09-045 · Dugi odmor
2026-12-21 · 09-F.17 · DOC je nakon dugog odmora presao sa 17 na 19/19 HP-a. Mobitel je odmah prikazao maksimum, HEX-ov HP ostao je isti, a DM je na vrhu panela Party vidio "Change saved.".

### 09-046 · Osvjezavanje na tri uredaja
2026-12-21 · 09-F.18 · Nakon osvjezavanja oba igraca ostala su prijavljena, DOC ima 19/19 HP-a i borba nije aktivna. Karta i polozaji tokena su sacuvani, glazba radi uredno.

### 09-047 · Ponovno povezivanje HEX-a
2026-12-21 · 09-F.19 · HEX je dobio obavijest o prekidu veze i automatski se ponovno povezao bez nove prijave ili osvjezavanja. Vidio je novu poziciju tokena i propusteno bacanje, a DOC je cijelo vrijeme radio uredno.

### 09-048 · Otkljucavanje DOC-ova mobitela
2026-12-21 · 09-F.20 · DOC je nakon otkljucavanja ostao prijavljen i bez osvjezavanja vidio novu scenu, ispravan polozaj tokena i propusteno bacanje. Glazba se automatski nastavila, a HEX je cijelo vrijeme radio uredno.

### 09-049 · Istovremena bacanja
2026-12-21 · 09-F.21 · Prema dojmu korisnika, pri istovremenim bacanjima DOC-a i HEX-a nisu uocene nepravilnosti u prikazu, redoslijedu, imenima igraca ni stabilnosti. Tocan broj zapisa nije zasebno potvrdjen.

### 09-050 · Vidljivost bacanja
2026-12-21 · 09-F.22 · Na uredajima potvrdeni Only me i Everyone in the game. Dodan Send to DM u Dice i dohvat aktualne verzije prije igraceva bacanja. Playwright potvrduje vidljivost posiljatelju i DM-u nakon bacanja iz lista lika, skrivanje od drugog igraca i tajnost DM provjera. Preostaje fizicka provjera Send to DM.

### 09-051 · Potvrda ispravka 09-050
2026-12-21 · 09-F.22 · Fizicka provjera Send to DM prosla je na tri uredaja. DOC i DM vide rezultat, a HEX ga ne vidi ni u povijesti. Sve tri opcije vidljivosti su potvrdene.

### 09-052 · Tajna provjera na zahtjev DM-a
2026-12-21 · 09-F.23 · Samo je DOC primio zahtjev i odgovorio bacanjem. Rezultat i ishod vidio je samo DM, a zahtjev je nakon bacanja nestao.

### 09-053 · Povlacenje zahtjeva za bacanje
2026-12-21 · 09-F.24 · Povuceni zahtjev nestao je kod HEX-a i DM-a bez promjene povijesti bacanja. DM je mogao odmah poslati novi zahtjev, a HEX je uspjesno odgovorio.

### 09-054 · Fizicke kockice
2026-12-21 · 09-F.25 · DOC je rucno unio 17 na d20 uz DC 15. Sva tri uredaja prikazala su rezultat, uspjeh, oznaku Physical i DOC-a kao bacaca, uz zapis u povijesti.

### 09-055 · Provjera fizickog unosa
2026-12-21 · 09-F.26 · Prijavljen reset panela bez vidljive poruke. Dodana lokalna provjera uz zadrzavanje unosa. Playwright potvrdio odbijanje 25, 0, -5 i abc, prihvat 20 te upozorenje za premalo rezultata. Ceka se provjera na mobitelu.

### 09-056 · Mobilni prikaz pogreske (dopuna 09-055)
2026-12-21 · 09-F.26 · Na mobitelu poruka nije bila vidljiva. Upozorenje se sada prikazuje tijekom unosa iznad polja i pri slanju se pomice u vidljivo podrucje. Playwright 320x480 prosao, ceka se provjera na DOC-ovu mobitelu.

### 09-057 · Potvrda ispravka 09-056
2026-12-21 · 09-F.26 · Na DOC-ovu mobitelu potvrden prikaz crvene poruke odmah pri unosu 25 za d20, prije slanja. Provjera zavrsena.

### 09-058 · Advantage i Disadvantage
2026-12-21 · 09-F.27 · Za 7 i 18 uz DC 15 potvrdeni su Advantage 18 (uspjeh) i Disadvantage 7 (neuspjeh). Na sva tri uredaja rezultati su uskladeni, obje vrijednosti vidljive i nacini bacanja zabiljezeni u povijesti.

### 09-059 · Vise kockica i modifikatori
2026-12-21 · 09-F.28 · Na sva tri uredaja potvrdeni su rezultati 2d6+3 = 12, 1d20-2 = 14 i 2d6+1d4+2 = 14, prikaz kockica i povijest. Rezultat jednak DC-u priznat je kao uspjeh.

### 09-060 · Zadrzavanje najvisih i najnizih vrijednosti
2026-12-21 · 09-F.29 · Za unos 2, 6, 4, 5 potvrdeni su rezultati 4d6kh3 = 15 i 4d6kl3 = 11. Prikaz svih kockica, zadrzanih vrijednosti i povijesti uredan je na sva tri uredaja.

### 09-061 · Spremanje i ponovno koristenje formula
2026-12-21 · 09-F.30 · DOC je nakon osvjezavanja ucitao i koristio Attack_DOC (2d6+3). Formula nije bila vidljiva u kolekcijama HEX-a i DM-a.

### 09-062 · Zamjena spremljene formule
2026-12-21 · 09-F.31 · Nakon zamjene i osvjezavanja DOC ima samo jedan zapis Attack_DOC s novom formulom 3d6+5. Nisu prijavljene nepravilnosti.

### 09-063 · Visestruko bacanje
2026-12-21 · 09-F.32 · Pet DOC-ovih rezultata 1d20 bilo je u rasponu 1 do 20 i prikazano istim redoslijedom na sva tri uredaja. Povijest ih prikazuje u jednom zapisu.

### 09-064 · Granice broja bacanja
2026-12-21 · 09-F.33 · Mobitel blokira 0 i 31, a 30 bacanja prikazano je uredno. Tipkovnica ne nudi minus pa je -1 provjeren izravno u validacijskoj funkciji servera koja odbija -1, 0 i 31 te prihvaca 1 i 30.

### 09-065 · Automatski modifikator DEX
2026-12-21 · 09-F.34 · DOC ima DEX 0 pa je fizicki unos 10 ostao 10 na sva tri uredaja. Formula je spremljena u povijesti. Preostaje provjera s modifikatorom razlicitim od nule.

### 09-066 · Pozitivni i negativni modifikatori
2026-12-21 · 09-F.35 · Na uredaju potvrden zbroj za INT +1 uz zaseban prikaz bacanja i bonusa. U izoliranom Playwright testu na listu lika STR 9 dao je 8 - 1 = 7.

### 09-067 · Istovremeni zahtjevi za dva igraca
2026-12-21 · 09-F.36 · DM je vidio oba zahtjeva, a svaki igrac samo svoj. HEX je prvi odgovorio (Perception 17, uspjeh), zatim DOC (Investigation 8, neuspjeh). Zahtjevi su se uklonili zasebno, a opisi su ostali u povijesti.

### 09-068 · Dva zahtjeva razlicite vidljivosti za DOC-a
2026-12-21 · 09-F.37 · DOC je vidio oba zahtjeva i odgovorio obrnutim redoslijedom. Stealth je ostao aktivan nakon Perceptiona, a oba su nestala nakon odgovora. DM je vidio oba rezultata, HEX samo javni, uz ocuvanu privatnost u povijesti.

### 09-069 · Prekid veze tijekom aktivnog zahtjeva
2026-12-21 · 09-F.38 · Zahtjev je ostao aktivan kod DM-a, a DOC je nakon automatskog povezivanja vidio zahtjev i propusteno DM-ovo bacanje. Rezultat 16 uz DC 15 evidentiran je jednom kao uspjeh i zahtjev je nestao.

### 09-070 · Otkazivanje zahtjeva dok je HEX odspojen
2026-12-21 · 09-F.39 · DM je otkazao zahtjev dok je HEX bio odspojen. Nakon automatskog povezivanja zahtjev je nestao bez promjene povijesti, a HEX je primio novi zahtjev i odgovorio na njega.

### 09-071 · Slanje zahtjeva odspojenom igracu
2026-12-21 · 09-F.40 · DM je poslao zahtjev odspojenom HEX-u. Nakon povezivanja HEX ga je primio jednom, sva tri uredaja prikazala su 14 uz DC 12 kao uspjeh i zahtjev je nestao.

### 09-072 · Automatska regresija i inventar
2026-12-21 · Testiranje · Proslo je 132 Node testa s ukljucenim zvukom, 1 Vitest i 16 Playwright testova. Dodane provjere istodobne kupnje zadnjeg predmeta i privatnosti opreme DOC-a i HEX-a nakon ponovne prijave. Build prolazi uz upozorenje o JS paketu od 596 kB.
Pri povratku na fizicke uredaje nastaviti 09-F.41 Inventory: DOC 5 vrsta predmeta, HEX 4, zasebna oprema i prikaz bez vodoravnog pomicanja.

### 09-073 · Pregled inventara na mobitelima
2026-12-22 · 09-F.41 · Potvrdeni su zasebni inventari DOC-a (5 predmeta) i HEX-a (4), detalji predmeta i uredan prikaz bez vodoravnog pomicanja.

### 09-074 · Opremanje i skidanje stita
2026-12-22 · 09-F.42 · DOC je opremio stit, provjerio oznaku i Unequip nakon osvjezavanja te skinuo stit. Gumb se vratio na Equip, a HEX-ov inventar ostao je nepromijenjen.

### 09-075 · Omiljeni predmeti i filtriranje
2026-12-22 · 09-F.43 · Oba favorita ostala su spremljena nakon osvjezavanja. Nakon uklanjanja Buzdovana u favoritima je ostao samo Medicinski ruksak, All prikazuje svih pet predmeta, a HEX-ov inventar nije promijenjen.

### 09-076 · Pretraga inventara bez kvacica
2026-12-22 · 09-F.44 · Na mobitelu je pretraga radila osim unosa stit za Stit s kvacicom. Uvedena je pretraga naziva i kategorija bez dijakritika. Prosla su dva jedinicna testa i dva testa u pregledniku, ceka se ponovna provjera na mobitelu.

### 09-077 · Potvrda ispravka 09-076
2026-12-22 · 09-F.44 · DOC je bez kvacica pronasao stit i lancani oklop, a HEX bodez. Provjera na oba mobitela je zavrsena.

### 09-078 · Mobilni Grid i ikone opreme
2026-12-22 · 09-F.45 · Grid je izgledao kao popis i nije bilo slika. Uvedena su dva stupca na mobitelu, detalji pune sirine i SVG ikone prema nazivu u oba prikaza. Oba Playwright testa prosla su, ukljucujuci provjere na 320, 360 i 390 px. Preostaje fizicka provjera.

### 09-079 · Kolicina u Grid prikazu
2026-12-22 · 09-F.45 · Na mobitelima potvrdeni stupci, ikone i detalji iz 09-078. Kolicina je premjestena u zaseban red bez prijeloma. Za Medicinski ruksak i Holografsku knjigu potvrdeno u pregledniku na 320, 360 i 390 px.

### 09-080 · Potvrda prikaza kolicine
2026-12-22 · 09-F.45 · Potvrden ispravak 09-079 na mobitelima. Kolicina je jasno vidljiva u zasebnom redu ispod svakog predmeta.

### 09-081 · Slanje ponude za razmjenu
2026-12-22 · 09-F.46 · DOC je ponudio HEX-u jedan Buzdovan. HEX je odmah vidio posiljatelja i predmet, a Buzdovan je prije potvrde ostao u DOC-ovu inventaru.

### 09-082 · Prihvacanje razmjene
2026-12-22 · 09-F.47 · Nakon prve potvrde Buzdovan je ostao kod DOC-a. Nakon obje potvrde presao je HEX-u (DOC 4, HEX 5), a ponuda je nestala kod oba igraca. Poruka o cekanju DM-a nije prikazana, zasebna potvrda na racunalu jos nije razjasnjena.

### 09-083 · Potvrda razmjene bez intervencije DM-a
2026-12-22 · 09-F.47 · Razjasnjen zapis 09-082. Nakon potvrda HEX-a i DOC-a razmjena je zavrsena bez poruke ili intervencije DM-a, u skladu sa zadanom postavkom. Test je prosao.

### 09-084 · Protuponuda i ponistavanje potvrda
2026-12-22 · 09-F.48 · HEX je vidio protuponudu Buzdovan za Samostrel. Potvrde su vracene na 0/2, predmeti su ostali kod vlasnika i oba igraca mogu ponovno potvrditi ponudu.

### 09-085 · Otkazivanje djelomicno potvrdjene razmjene
2026-12-22 · 09-F.49 · Nakon potvrde otkazivanja ponuda je nestala na oba mobitela. DOC je zadrzao Samostrel i cetiri predmeta, HEX Buzdovan i pet predmeta. Oba igraca mogu pokrenuti novu razmjenu.

### 09-086 · Obostrana razmjena predmeta
2026-12-22 · 09-F.50 · DOC je dobio Buzdovan, a HEX Samostrel. Oba mobitela istovremeno su prikazala prijenos i uklonila ponudu. Nakon osvjezavanja DOC ima cetiri predmeta, a HEX pet.

### 09-087 · Zastita opremljenih predmeta
2026-12-22 · 09-F.51 · Opremljeni Buzdovan imao je dostupnu kolicinu 0. Slanje je blokirano uz razumljivo upozorenje, predmet je ostao opremljen, a HEX-ov inventar nepromijenjen. Nakon skidanja dostupna kolicina vratila se na 1.

### 09-088 · Upozorenje uz blokiranu razmjenu
2026-12-22 · 09-F.52 · Prijenos opremljenog Buzdovana pravilno je blokiran bez vidljivog upozorenja. Dodana poruka uz ponudu i blokada potvrde za oba igraca za vec potvrdjeni predmet. Proslo 7 testova inventara i 1 Playwright test. Aktivna proba zadrzana, automatsko upozorenje drugom igracu provjeriti u novoj sesiji. Provjera zatvorena u 09-090.

### 09-089 · Nastavak blokirane razmjene
2026-12-22 · 09-F.53 · Nakon sto je DOC skinuo Buzdovan, HEX je potvrdio istu ponudu i dobio predmet. Ponuda je nestala na oba uredaja, DOC ima tri predmeta, a HEX sest. Provjera upozorenja iz 09-088 jos je otvorena. Zatvoreno u 09-090.

### 09-090 · Potvrda upozorenja uz blokiranu razmjenu
2026-12-22 · 09-F.54 · Zakljucena provjera 09-088 i 09-089. Oba igraca vidjela su naziv predmeta i upozorenje, potvrda je bila blokirana. Nakon skidanja predmeta upozorenje je nestalo i HEX je mogao potvrditi razmjenu.

### 09-091 · Razmjena tijekom prekida veze
2026-12-22 · 09-F.55 · DOC je dovrsio razmjenu dok je HEX bio odspojen i primio jedan Bodez. Nakon automatskog povezivanja HEX vise nije imao Bodez, ponuda je nestala kod oba igraca i predmet nije dupliciran.

### 09-092 · Izmjena ponude dok je DOC odspojen
2026-12-22 · 09-F.56 · HEX je dodao Rukavicu u zamjenu za Bodez. Nakon automatskog povezivanja DOC je vidio nove uvjete i 0/2 potvrde. Predmeti su ostali kod vlasnika i oba igraca mogu ponovno potvrditi ponudu.

### 09-093 · Istovremene potvrde razmjene
2026-12-22 · 09-F.57 · Na mobitelima je ostalo 1/2 potvrda. Server sada prihvaca drugu potvrdu sa zajednicke verzije samo ako je jedina promjena potvrda druge strane iste ponude. Proslo 8 testova inventara i Playwright s oba otvorena dijaloga. Ponoviti fizicki na novom serveru. Fizicka provjera zavrsena u 09-094.

### 09-094 · Potvrda ispravka istovremene razmjene
2026-12-22 · 09-F.57 · Potvrden ispravak 09-093. DOC je dobio Rukavicu, a HEX Buzdovan bez ponovnog klika. Ponuda je nestala na oba mobitela, svaki je predmet prenesen samo jednom.

### 09-095 · Upozorenje za zastarjelu potvrdu
2026-12-22 · 09-F.58 · Stara potvrda odbijena je uz 0/2 i bez prijenosa, ali HEX nije vidio upozorenje. Dodana usporedba uvjeta i poruka uz ponudu. Playwright provjerio HR i EN, preostaje provjera na mobitelu. Fizicka provjera zavrsena u 09-096.

### 09-096 · Potvrda upozorenja za zastarjelu potvrdu
2026-12-22 · 09-F.58 · Potvrden ispravak 09-095. HEX je vidio trajno upozorenje i izmijenjenu ponudu samo za Rukavicu. Potvrde su ostale na 0/2, a oba predmeta kod DOC-a.

### 09-097 · Upozorenje nakon otkazivanja ponude
2026-12-22 · 09-F.59 · Otkazana ponuda nestala je bez prijenosa Rukavice i bez upozorenja HEX-u. Dodana poruka u Player trades izvan uklonjene ponude. Playwright provjerio odbijanje, inventare, HR/EN prikaz i zatvaranje poruke. Preostaje provjera na mobitelu. Fizicka provjera zavrsena u 09-098.

### 09-098 · Potvrda upozorenja nakon otkazivanja ponude
2026-12-22 · 09-F.59 · Potvrden ispravak 09-097. HEX je nakon nestanka ponude vidio upozorenje i zatvorio ga gumbom Dismiss warning. Rukavica je ostala kod DOC-a.

### 09-099 · Prijevod sposobnosti i carolija
2026-12-22 · 09-F.60 · Na oba mobitela prikaz, detalji i pretraga rade, ali opisi su ostali na hrvatskom. Dodani su engleski prijevodi za sva cetiri pripremljena lika. Dva Playwright testa prosla su, preostaje provjera jezika na mobitelima.

### 09-100 · Hrvatski nazivi sposobnosti i carolija
2026-12-22 · 09-F.60 · Potvrdeni prijevodi opisa iz 09-099 i neovisan odabir jezika. Dodani hrvatski nazivi za cetiri lika i pretraga po engleskom nazivu na hrvatskom prikazu. Tri Playwright testa prosla, preostaje provjera naziva na mobitelima. Fizicka provjera zavrsena u 09-101.

### 09-101 · Potvrda prijevoda sposobnosti i vjestina
2026-12-22 · 09-F.60 · Potvrden ispravak 09-100. Hrvatski nazivi prikazuju se na mobitelima, Mage Hand pronalazi Carobnu ruku, a prelazak na engleski vraca izvorne nazive.

### 09-102 · Bacanje vjestine iz lista lika
2026-12-22 · 09-F.61 · DOC je za Medicine dobio automatsku formulu d20+5 i rezultat 17 za fizicki unos 12. DM i HEX vidjeli su rezultat, a povijest prikazuje DOC-a, vjestinu i fizicko bacanje.

### 09-103 · Privatna provjera vjestine s prednoscu
2026-12-22 · 09-F.62 · HEX je za Perception uz Advantage dobio 16 + 3 = 19. HEX i DM vidjeli su rezultat, DOC nije. Povijest prikazuje Advantage i oba bacanja (6 i 16).

### 09-104 · Privatno bacanje s nepovoljnoscu
2026-12-22 · 09-F.63 · DOC je za Insight uz Disadvantage dobio 4 + 5 = 9. Rezultat je ostao vidljiv samo DOC-u i nakon osvjezavanja. DM i HEX nisu ga vidjeli ni u povijesti.

### 09-105 · Virtualno bacanje iz lista lika
2026-12-22 · 09-F.64 · HEX je za Arcana dobio virtualni d20 uz bonus +5. Sva tri uredaja prikazala su isti rezultat, a povijest je zabiljezila HEX-a, Arcana i Virtual.

### 09-106 · Pauza prije provjere Fire Bolta
2026-12-22 · Odgoda · Pri povratku nastaviti od 09-F.65. Provjeriti dostupnost Wi-Fi sesije i stanje borbe, zatim potrosnju HEX-ove glavne akcije za Fire Bolt bez resursa. Rezultati jos nisu potvrdeni. Nastavljeno u 09-107.

### 09-107 · DM prikaz potrosnje akcija
2026-12-22 · 09-F.65 · Fire Bolt trosi HEX-ovu akciju i blokira ponavljanje, bonus akcija i reakcija ostaju. Dodane oznake za DM-a ispod HP-a u redoslijedu borbe. Prosla oba Playwright testa, preostaje provjera na racunalu.

### 09-108 · Vizualne oznake akcija
2026-12-22 · 09-F.65 · DM je vidio tekst iz 09-107 bez ikona. Dodani su crveni minus i zelena kvacica te obrubi. Playwright je potvrdio vidljivost i boje svih triju ikona.

### 09-109 · Potvrda vizualnih oznaka akcija
2026-12-22 · 09-F.65 · DM je potvrdio uredan prikaz ikona iz 09-108 nakon HEX-ova Fire Bolta.

### 09-110 · HEX koristi reakciju izvan poteza
2026-12-22 · 09-F.66 · Potvrdena potrosnja reakcije, crvena oznaka i blokada ponavljanja bez promjene DOC-ova poteza. Pocetni AC na listu je 12, trenutna vrijednost jos nije potvrdjena.

### 09-111 · Shield i AC nakon reakcije
2026-12-22 · 09-F.66 · Potvrdeno za 09-110 da je HEX nakon reakcije Shield ostao na AC 12. Koristenje sposobnosti trosi reakciju, a DM zasebno primjenjuje efekt. Automatski bonus nije uveden.

### 09-112 · Automatizacija pet carolija
2026-12-22 · 09-F.67 · Nakon 09-111 odobrena i dodana automatizacija Shield, Mage Armor, Healing Word, Cure Wounds i Bless za pripremljene opise u borbi. DM moze mijenjati i ukloniti efekte, resurs ostaje rucni izbor, Bless trazi oznaku napada ili spasavanja. Proslo 16 testova borbe i 4 scenarija preglednika nakon ponavljanja testa odmora. Slijedi fizicka provjera Shielda 12-17-12.

### 09-113 · Automatski Shield
2026-12-22 · 09-F.67 · Svih sedam provjera proslo. HEX i DM vidjeli su AC 17, Shield je bio aktivan i reakcija potrosena. Na pocetku HEX-ova poteza Shield je nestao, AC se vratio na 12 i reakcija se obnovila.

### 09-114 · Mage Armor i Shield
2026-12-22 · 09-F.68 · Potvrden AC 12-15-20-15 i istek samo Shielda. Naziv, vrijeme i AC sada su zajedno iznad uredivanja. Playwright potvrdio 8 h i 7 h 59 min 54 s nakon jedne runde. Provjeriti izgled na uredajima.

### 09-115 · Potvrda prikaza Mage Armora
2026-12-22 · 09-F.68 · Korisnik potvrdio uredan prikaz trajanja i AC bonusa iz 09-114.

### 09-116 · Prikaz i povijest lijecenja
2026-12-22 · 09-F.69 · Healing Word ispravno mijenja HP i trosi bonus akciju, ali bacanje nije bilo vidljivo. Dodan prikaz kockica i zbroja za Healing Word i Cure Wounds te povijest za bacaca i DM-a. Proslo 16 testova borbe i dva testa preglednika. Ponoviti na mobitelima u novoj sesiji. Fizicka provjera zavrsena u 09-117.

### 09-117 · Potvrda prikaza Healing Word
2026-12-22 · 09-F.69 · Potvrden ispravak 09-116. DOC vidi pojedinacne kockice i zbroj, DOC i DM vide zapis u povijesti, a porast HEX-ova HP-a odgovara rezultatu lijecenja.

### 09-118 · Cure Wounds i maksimalni HP
2026-12-22 · 09-F.70 · Bacanje 4 + 8 + 3 = 15 vratilo je HEX-u 2 HP-a do 14/14. DM i HEX vide isti HP, zapis je u povijesti. DOC je potrosio obje akcije, a reakcija je dostupna.

### 09-119 · Bless na dvije mete
2026-12-22 · 09-F.71 · Svih sedam provjera proslo. DOC i HEX imaju Bless na 10 poteza, DM vidi koncentraciju i oba efekta, DOC je potrosio glavnu akciju. Prijavljen pomak potvrdnih kucica u vise obrazaca.

### 09-120 · Poravnanje potvrdnih kucica
2026-12-22 · 09-F.71 · Zajednicki stil za DM i igrace. Build i oba Playwright testa prosla, ukljucujuci poravnanje u DM Dice i mobilnom odabiru meta za Bless. Ceka se vizualna provjera na uredajima.

### 09-121 · Vizualna provjera
2026-12-22 · Korisnik potvrduje da poravnanje kucica trenutno izgleda uredno.

### 09-122 · Bless na napad
2026-12-22 · 09-F.72 · Svih sest provjera proslo. DOC dobiva zaseban bonus 1d4, zbroj i povijest uredni, sva tri uredaja uskladena. Bless ostaje na oba lika.

### 09-123 · Bless na bacanje spasavanja
2026-12-22 · 09-F.73 · Svih sedam provjera proslo. HEX dobiva Bless na spasavanje tijekom DOC-ova poteza. Rezultat i autor uredni, sva tri uredaja uskladena, oba efekta aktivna.

### 09-124 · Bless i Medicine
2026-12-22 · 09-F.74 · 5/6 potvrdeno. Medicine 10+5=15 bez Bless bonusa, povijest i sinkronizacija uredne, oba efekta aktivna. DOC vise nije na potezu prema prijavi. Uzrok i trenutak promjene jos nisu utvrdeni.

### 09-125 · Provjera poteza
2026-12-22 · 09-F.74.A · HEX na potezu, runda 3, uredaji uskladeni. Bless na obje mete i dalje 10. Ceka se zapis borbe.

### 09-126 · Bless i pocetak poteza
2026-12-22 · 09-F.74.B · Zapis #13 Next turn. Bless ima expiresAtStart pa obje mete ostaju na 10 do pocetka DOC-ova poteza. DM zapis ne prikazuje privatnu naredbu igraca za Bless. Uzrok pokretanja #13 nije potvrden.

### 09-127 · Pocetak cetvrte runde
2026-12-22 · 09-F.75 · DOC na potezu, sve akcije dostupne, koncentracija aktivna, Bless 9 na obje mete. Mage Armor nije vidljiv prema prijavi. Treba provjeriti HEX-ov AC i aktivne efekte na oba prikaza te je li carolija bacena u ovoj borbi.

### 09-128 · Provjera Mage Armora
2026-12-22 · 09-F.75.A · HEX AC 12 i samo Bless na oba prikaza. Moguca nova borba, uzrok nepotvrden. Ponoviti kombinaciju u istoj borbi nakon provjera koncentracije.

 Prikaz potvrden u 09-138.

### 09-130 · Uspjesna provjera koncentracije
2026-12-22 · 09-F.77 · Svih sest provjera proslo. Rezultat 10 na DC 10 uklonio je upozorenje kod DM-a. DOC i HEX zadrzali su Bless na 9 poteza, DOC je ostao na potezu bez promjene HP-a.

### 09-131 · Prekid koncentracije
2026-12-22 · 09-F.78 · Nakon 2 stete i rezultata 9 na DC 10 Bless je nestao s oba lika bez osvjezavanja. DOC ostaje na potezu u 4. rundi. Polje DC 10 pojavilo se, zasebno upozorenje nije uoceno. Mobilnu izmjenu 09-129 provjeriti nakon ponovnog pokretanja.

### 09-132 · Bacanja nakon prekida koncentracije
2026-12-22 · 09-F.79 · Svih sest provjera proslo. DOC 10 i HEX 15 bez bonusa, povijest sacuvana. Promjena poteza iz 09-124 nije se ponovila na uredajima ni u novom Playwright testu koji provjerava aktivnog lika, rundu i broj poteza nakon oba bacanja.

### 09-133 · Mage Armor prije Blessa
2026-12-22 · 09-F.80 · Svih sest provjera proslo. HEX AC 12 na 15, trajanje 8 sati, glavna akcija potrosena. DM vidi efekt i AC, DOC nema aktivnih efekata.

 Prikaz potvrden u 09-137.

### 09-135 · Neovisnost efekata
2026-12-22 · 09-F.82 · Svih sedam provjera proslo. Nakon prekida koncentracije Bless je nestao s oba lika, HEX zadrzao Mage Armor, trajanje i AC 15. Promjene odmah vidljive na svim uredajima, DOC ostao na potezu.

### 09-136 · Osvjezavanje tijekom borbe
2026-12-22 · 09-F.83 · Svih osam provjera proslo. Nakon osvjezavanja sva tri uredaja sacuvani su prijave, DOC-ov HP i potez u petoj rundi, akcije, HEX-ov Mage Armor s istim trajanjem i AC 15. Bless ostao uklonjen.

### 09-137 · Oznake koncentracije
2026-12-22 · 09-F.84 · Svih pet fizickih provjera iz 09-134 proslo. DOC vidi da odrzava Bless, HEX vidi samo efekt, DM vidi DOC-a kao izvor koncentracije na obje mete. Trajanje je 10 poteza, oznake citljive.

### 09-138 · Mobilno upozorenje za koncentraciju
2026-12-22 · 09-F.85 · Svih sedam provjera prikaza iz 09-129 proslo. DOC vidi DC 10 na svim testiranim karticama i nakon osvjezavanja, HEX ne vidi upozorenje. Bless ostaje aktivan na oba lika.

### 09-139 · Uklanjanje upozorenja nakon uspjeha
2026-12-22 · 09-F.86 · Svih sedam provjera proslo. Rezultat 12 na DC 10 uklonio je upozorenje kod DOC-a i DM-a, a nakon osvjezavanja nije se vratilo. DOC ostao na potezu i zadrzao koncentraciju, Bless na obje mete ostao na 10 poteza.

### 09-140 · Prekid koncentracije i uklanjanje upozorenja
2026-12-22 · 09-F.87 · Svih sedam provjera proslo. Nakon rezultata 9 na DC 10 nestali su upozorenje, oznaka koncentracije, oba Bless efekta i bonus 1d4. Stanje sacuvano nakon osvjezavanja, DOC ostao na potezu.

### 09-141 · Fire Bolt i prikaz sposobnosti
2026-12-22 · 09-F.88 · Uklonjen dvostruki prikaz Fire Bolta uz Bodez i odvojene grupe sposobnosti i carolija. Fire Bolt dobio metu, napad protiv AC-a, bacanje stete kod pogotka i povijest za igraca i DM-a, HP mijenja DM. Proslo 17 testova borbe i dvije Playwright probe.

### 09-142 · Fizicka provjera Fire Bolta
2026-12-22 · 09-F.89 · Korisnik potvrdio uredan prikaz, odabir mete, bacanje, povijest i potrosnju akcije. Tocan ishod i vrijednosti nisu navedeni.

### 09-143 · Otkazivanje Fire Bolta
2026-12-22 · 09-F.90 · Svih sest provjera proslo. Cancel nije potrosio akciju, promijenio povijest ni DOC-ovih 19/19 HP. HEX ostao na potezu i moze ponovno pokrenuti napad.

### 09-144 · Dvostruki dodir za Fire Bolt
2026-12-22 · 09-F.91 · Svih sedam provjera proslo. Jedan napad i jedan zapis, glavna akcija potrosena, ponovni napad blokiran. HEX ostao na potezu s dostupnom bonus akcijom i reakcijom. Brojcani rezultat jos nije prijavljen.

### 09-145 · Fire Bolt pogodak
2026-12-22 · 09-F.92 · HEX je bacio 19 + 5 = 24 protiv DOC-ova AC 18. Ispravan Hit i 10 vatrene stete na 1d10. DOC prije rucne primjene ima 19/19 HP.

### 09-146 · Potvrda vatrene štete
2026-12-22 · 09-F.93 · Svih sedam provjera ručne primjene prošlo. DM sada dobiva prijedlog za nove Fire Bolt pogotke, može promijeniti iznos i potvrditi pregled HP-a. Poslužitelj veže prijedlog uz metu i sesiju te odbija ponovnu primjenu. Prošlo 17 testova borbe i tri probe preglednika. Za 09-F.94 pripremljena zasebna proba s 8 štete na čekanju.

### 09-147 · Pregled HP-a prije potvrde
2026-12-22 · 09-F.94 · Dodan pregled HP-a uz izmijenjeni iznos i podrška za HTTP bez randomUUID. Zasebna Chrome proba potvrdila jednu karticu, HP 19 na 14, zadržavanje 5 nakon odustajanja i uklanjanje nakon primjene. U prijavi se ponavlja #4 sa 6 štete, treba provjeriti na uređaju.

### 09-148 · Provjera pregleda HP-a
2026-12-22 · 09-F.94.A · Potvrden pregled iz 09-147 za promjene 5, 3, 5 uz HP 14, 16, 14. Prijedlog se prikazuje jednom, samo je dvaput kopiran u poruku.

### 09-149 · Iznos štete u zapisu borbe
2026-12-22 · 09-F.95 · DOC 14/19, HEX 14/14 na potezu, ponovna primjena blokirana. Dodani iznos i vrsta štete te izvorno bacanje. Nova verzija poslužitelja sprema i prijašnji HP, privremeni HP i štetu nakon otpornosti. Prošlo 17 testova i zasebna Chrome provjera.

### 09-150 · Ujednačen prikaz zapisa borbe
2026-12-22 · 09-F.96 · Svih pet provjera sadržaja prošlo. Uklonjeno isticanje zapisa štete. Chrome potvrdio istu veličinu i debljinu slova, visinu retka i margine kao kod zapisa akcije.

### 09-151 · Potvrda izgleda i priprema otpornosti
2026-12-22 · Potvrđen ujednačen prikaz iz 09-150. Za 09-F.97 pripremljena odvojena proba s otpornošću DOC-a na vatru. Pregled na poslužitelju za 9 štete daje 4 i HP 19 na 15, bez primjene.

### 09-152 · Ulazak u Wi-Fi probu
2026-12-22 · Obrazac sada prima kod igrača, DM kod na računalu domaćinu i poveznice iste probe. Chrome provjera na portu 4185 uspješno otvorila DM, DOC i HEX bez primjene štete #5.

### 09-153 · Dostupnost Wi-Fi probe
2026-12-22 · DM radi, oba fizička mobitela prijavljuju nedostupnu lokaciju na 4185. Lokalno DOC i HEX rade. Dodana poruka pri učitavanju, provjerena na 4184 i 4185. Pristup s mobitela još nije potvrđen.

### 09-154 · Izravno pokretanje probe otpornosti
2026-12-22 · Oba porta 4184 i 4185 daju timeout na mobitelima. Dodan START-WIFI-OTPORNOST.bat na 4175 s pripremom borbe za 09-F.97. Lokalna inicijalizacija prošla, dostupnost s telefona još treba provjeriti.

### 09-155 · Wi-Fi pristup na portu 4175
2026-12-22 · Korisnik potvrđuje otvaranje stranice nakon izravnog pokretanja iz 09-154. Za fizičke probe koristiti lokalni Windows pokretač. Uzrok ranijeg timeouta nije potvrđen.

### 09-156 · Otpornost na vatru
2026-12-22 · 09-F.97 · Svih šest provjera prošlo. Od 9 vatrene štete DOC primio 4, HP 19 na 15. Potvrda, mobitel i zapis borbe usklađeni. HEX ostao na potezu s 14/14 HP-a.

### 09-157 · Hladna šteta uz otpornost na vatru
2026-12-22 · 09-F.98 · Svih šest provjera prošlo. DOC primio svih 9 bodova hladne štete, HP 15 na 6. Potvrda, mobitel i zapis borbe usklađeni. HEX ostao na potezu s 14/14 HP-a.

### 09-158 · Minimalna vatrena šteta
2026-12-22 · 09-F.99 · Svih šest provjera prošlo. Otpornost smanjila 1 na 0, DOC ostao na 6/19 HP, HEX na potezu. Potvrda i zapis ispravni.

### 09-159 · Pravila štete u borbi
2026-12-22 · DM može mijenjati otpornost, imunitet i ranjivost po sudioniku. Zasebna Chrome proba potvrdila spremanje fire i cold te pregled 9 hladne štete na 0.

### 09-160 · Imunitet i ranjivost
2026-12-22 · 09-F.100 potvrđen pregled 10 cold na 0 štete, HP 6 na 6. 09-F.101 svih pet provjera prošlo, lightning 2 na 4, DOC 2/19, pravila fire i cold ostala spremljena, HEX na potezu.

### 09-161 · Gubitak svijesti na listu igrača
2026-12-22 · 09-F.102 · DOC 0/19, DM vidi stanje i obje provjere 0/3, HEX na potezu. Dodana oznaka stanja ispod HP-a. Chrome provjera u zasebnoj borbi potvrdila HR i EN te blokadu sva tri gumba.

### 09-162 · Mobilni prikaz gubitka svijesti
2026-12-22 · 09-F.103 · Svih sedam provjera prošlo. Oznaka iz 09-161 vidljiva na karticama, akcije i čarolije blokirane, inventar i statistike dostupni. HEX nepromijenjen.

### 09-163 · Provjere smrti na mobitelu
2026-12-22 · 09-F.104 · DM potvrdio uspjeh 10, DOC nije vidio brojače ni rezultat. Dodani osobni prikaz i virtualni d20 na vlastitom potezu u automatskom načinu, jedna provjera po potezu. Prošlo 18 testova i Chrome proba na 360 px. START-WIFI-DEATH.bat na 4176 priprema odvojenu probu s prvim uspjehom.

### 09-164 · Vidljivost gumba Death save
2026-12-22 · 09-F.105 · Potvrđeni brojači, povijest i privatnost. Gumb ostaje vidljiv uz razlog nedostupnosti. U zasebnoj Chrome probi provjereni blokada, aktivacija na sljedećem potezu i ponovna blokada nakon bacanja.

### 09-165 · Prirodna 20 na provjeri smrti
2026-12-22 · 09-F.106 · DOC samostalno bacio 20 u drugoj rundi. DM i DOC vide isti rezultat, zapis #9 HP 1. Dostupnost akcije nakon oporavka očekivana. Provjeriti prikaz oporavka na mobitelu.

### 09-166 · Provjera smrti u povijesti bacanja
2026-12-22 · 09-F.107 · Oporavak na 1 HP i akcije potvrđeni. Provjere smrti dodane u Dice iz spremljenih rezultata. Prošlo 18 testova, Chrome proba DM 2, DOC 2, HEX 0. START-WIFI-RECOVERY.bat na 4177 postavlja probne rezultate 10 i 20 za 09-F.108.

### 09-167 · Fizička provjera povijesti oporavka
2026-12-22 · 09-F.108 · Svih sedam provjera prošlo. DM i DOC vide 10 i 20 s ispravnim ishodima, HEX ne vidi zapise. DOC 1/19 HP i sve tri akcije dostupne.

### 09-168 · Prirodna 1 na provjeri smrti
2026-12-22 · 09-F.109 · Svih sedam provjera prošlo. DOC na 0 HP bez svijesti, 0/3 uspjeha i 2/3 neuspjeha. DM i DOC vide ishod, HEX ne vidi rezultat, ponavljanje blokirano.

### 09-169 · Stabilizacija DOC-a
2026-12-22 · 09-F.110 · Svih osam provjera prošlo. DM i DOC vide stabilizaciju, HP 0/19, brojači i gumb skriveni, akcije blokirane. Zapis stabilizacije i povijest prirodne 1 potvrđeni.

### 09-170 · Očuvanje stabilizacije
2026-12-22 · 09-F.111 · Svih sedam provjera prošlo. DOC ostao stabiliziran na 0/19 HP-a u četvrtoj rundi i nakon osvježavanja. Akcije blokirane, bez nove provjere smrti, prikazi usklađeni.

### 09-171 · Šteta nakon stabilizacije
2026-12-22 · 09-F.112 · Svih osam provjera prošlo. DOC na 0/19 HP izgubio stabilizaciju, ostao živ s jednim neuspjehom. Provjera smrti dostupna, akcije blokirane, zapis štete potvrđen.

### 09-172 · Prikaz nakon oporavka
2026-12-22 · 09-F.113 · DOC izliječen na 5/19. Prema dogovoru odjeljak Death save nestaje iz Combata nakon povratka svijesti. Zasebna Chrome proba potvrdila skrivanje nakon prirodne 20 i liječenja, ponovni prikaz na 0 HP te očuvanje tri zapisa za DOC i privatnost prema HEX-u.

### 09-173 · Ponovni pad na 0 HP
2026-12-22 · 09-F.114 · Svih pet provjera prošlo. Brojači krenuli od nule. Nakon prirodne 1 DOC je bez svijesti na 0/19 HP s 2/3 neuspjeha, povijest sačuvana.

### 09-174 · Smrt lika u zapisu borbe
2026-12-22 · 09-F.115 · DM prikazuje završne brojače i ishod smrti prema spremljenom rezultatu provjere ili štete. Zasebna Chrome proba potvrdila 3/3 nakon osvježavanja i opis na oba jezika. HEX u ovoj probi vidi samo ime, bez privatnih provjera.

### 09-175 · Ograničenja mrtvog lika
2026-12-22 · 09-F.116 · Potvrđen prikaz smrti i 3/3 nakon osvježavanja. DOC može bacati kockice, pokrenuti razmjenu i zatražiti pomak. Poslužitelj provjerava životno stanje pri odobrenju pomaka u borbi, ali ne pri slanju ni razmjeni. Redoslijed po kodu uključuje mrtve likove, fizička provjera još nije potvrđena.

### 09-176 · Mrtvi sudionici i povratak u borbu
2026-12-22 · 09-F.116 potvrđeno vraćanje poteza mrtvom DOC-u. Po odobrenju korisnika dodani preskakanje mrtvih, povrat nakon oživljavanja, blokada razmjene i pomicanja za mrtvog igrača, oznaka lubanje uz postavku vidljivosti, DM pomicanje tijela i raspodjela opreme. Prošlo 37 poslužiteljskih i 4 Playwright testa. START-WIFI-REVIVE.bat na 4178 za 09-F.117.

### 09-177 · Kratki kodovi za probu
2026-12-22 · Pri svakom pokretanju probe DOC i HEX dobivaju različite šesteroznamenkaste kodove. Pune poveznice i DM pristup ostaju dostupni. Obje Playwright probe prošle. Nastavak fizičkog testa 09-F.117.

### 09-178 · Ispis kodova za mobitele
2026-12-23 · Korisnik pronašao kratke kodove. Od sljedećeg pokretanja poveznice DOC i HEX koriste iste šesteroznamenkaste kodove kao i sažetak na dnu prozora. Obje probe prošle.

### 09-179 · Prečac za pomicanje tijela
2026-12-23 · 09-F.117 · Kodovi i ograničenja potvrđeni, DM nije pronašao Move body. Ispravljen prikaz kontrola za mrtvi token i dodan prečac uz raspodjelu predmeta. Playwright potvrdio otvaranje karte i odabir tijela. Čeka se fizička provjera gumba i preskakanja poteza.

### 09-180 · Mreza predmeta za raspodjelu
2026-12-23 · 09-F.117 · DM kartice koriste ikone inventara i izdvojenu kolicinu. Playwright potvrdio ikonu, kolicinu i prijenos.

### 09-181 · Manje kartice za raspodjelu
2026-12-23 · 09-F.117 · Potvrdeni precac Move body i preglednost mreze. Smanjene kartice, ikone i razmaci, test prijenosa prosao.

### 09-182 · Pomicanje tijela
2026-12-23 · 09-F.117 · Potvrdene manje kartice i DM pomicanje tijela na sva tri uredaja. Polozaj ostaje nakon osvjezavanja, oznaka smrti i blokada pomicanja ostaju aktivne.

### 09-183 · Preskakanje mrtvog lika
2026-12-23 · 09-F.117 · Na sva tri uredaja potvrdeno preskakanje mrtvog DOC-a bez provjere smrti. HEX ostaje na potezu u novoj rundi sa sve tri dostupne akcije.

### 09-184 · Otkazivanje raspodjele predmeta
2026-12-23 · 09-F.117 · Potvrda ispravno prikazuje DOC → HEX, predmet i kolicinu. Otkazivanje ne mijenja inventare, status smrti ni potez, a prijenos se moze ponovno pokrenuti.

### 09-185 · Prijenos predmeta mrtvog lika
2026-12-23 · 09-F.117 · DM prenio jedan primjerak s DOC-a na HEX-a bez dupliciranja i potvrde igraca. Oba mobitela odmah uskladena, stanje sacuvano nakon osvjezavanja, DOC mrtav i HEX na potezu.

### 09-186 · Oživljavanje DOC-a
2026-12-23 · 09-F.117 · DOC ima 5/19 HP-a, oznaka smrti i neuspjesi uklonjeni, token, pomicanje i razmjena obnovljeni. HEX zadržao predmet i potez, oživljavanje zabilježeno u Combat logu.

### 09-187 · Povratak u redoslijed borbe
2026-12-23 · 09-F.117 · HEX (18) pa DOC (10) igraju u istoj rundi. Potvrden povratak DOC-a s 5/19 HP-a i svim akcijama na sva tri uredaja.

### 09-188 · Spremanje nakon oživljavanja
2026-12-23 · 09-F.117 · Nakon osvježavanja sačuvani su DOC-ovih 5/19 HP-a, potez, runda, akcije, položaj tokena bez lubanje, predmet kod HEX-a, Combat log i obje prijave. Čeka se potvrda prijelaza na HEX-a u novoj rundi.

### 09-189 · Nova runda nakon oživljavanja
2026-12-23 · 09-F.117 · Završena provjera iz 09-188. Sva tri uređaja potvrđuju novu rundu, HEX ima sve tri akcije, DOC 5/19 HP-a i samo reakciju. Završeno fizičko testiranje ovog scenarija smrti, stabilizacije i oživljavanja.

## 10 – Objava na Vercelu

### 10-001 · Odluke o hostingu
2026-12-23 · Odluka · Za 00-013 odabran je Vercel na Hobby planu za vlastitu grupu, uz praznu bazu u oblaku i lokalni Windows način koji ostaje raditi. Baza u oblaku ide na Turso, a materijali u privatni Vercel Blob.

### 10-002 · Plan po prekretnicama
2026-12-23 · Odluka · Prihvaćen je plan M0 do M6: dokaz izvedivosti, odvajanje poslužitelja od stroja, prvi deploy, sinkronizacija uživo, učvršćivanje, optimizacija i produkcija. Rad ide na grani vercel, a main dobiva spajanje nakon svake prekretnice.

### 10-003 · Polazno stanje testova
2026-12-23 · Napredak · Node 24.24.0 instaliran je uz postojeći Node 16, koji ostaje zadani. Prije izmjena poslužitelja: build prolazi, Node testovi 137 od 139 uz 2 preskočena, Vitest 2 od 2, Playwright 16 od 17. Pada `tests/sync.spec.ts` na provjeri reprodukcije zvuka, uzrok nije istražen.

### 10-004 · Asinkrono sučelje baze
2026-12-23 · Odluka · Poslužitelj prelazi na asinkrono sučelje `storage/db.ts`. Lokalno i dalje omata `node:sqlite`, a transakcija se prenosi kroz `AsyncLocalStorage`, pa pomoćne funkcije ne primaju ručku transakcije. Pod `node --test` svaki poziv baze bez `await` ruši test.

### 10-005 · Zajednička jezgra poslužitelja
2026-12-23 · Napredak · API i kanal `/game-sync` izdvojeni su iz `main.ts` u `apps/server/src/app.ts`, koji će koristiti i Vercel funkcija. Provjera adrese čita popis dopuštenih adresa, a bez popisa vrijedi dosadašnje lokalno pravilo.

### 10-006 · Poslužitelj na asinkronoj bazi
2026-12-23 · Završetak · Svi poslužiteljski moduli koriste asinkrono sučelje iz 10-004, a pozivnica i provjera adrese čitaju javnu adresu iz konteksta. Node testovi 142 od 144 uz 2 preskočena kao u 10-003, Vitest 2 od 2, Playwright 16 od 17. `backup.mjs` i `openDatabase` ostaju sinkroni jer rade samo lokalno.

### 10-007 · Nestabilni preglednički testovi
2026-12-23 · Prepreka · `tests/battle.spec.ts` (ping nakon odobrenog pomaka) i `tests/sync.spec.ts` (reprodukcija zvuka) povremeno padaju s dva radnika. Ponavljanje na izvornom commitu 70fa1e8 daje isti pad testa borbe, pa uzrok nije pretvorba baze. Vratiti se prije vrata prekretnice M1. **Riješeno:** [10-012](#10-012--vrata-prekretnice-m1).

### 10-008 · Probni projekt za hosting
2026-12-23 · Napredak · Lokalna grana `spike` u mapi `D:\projects\crit-happend-spike` sadrži probni Fastify poslužitelj s provjerama za WebSocket, Turso, privatni Blob i `includeFiles`. Lokalno prolazi nad libSQL datotekom. Čeka Vercel projekt, Turso bazu i Blob store koje otvara korisnik.

### 10-009 · Magla bez PowerShella
2026-12-23 · Završetak · Za 08-010 sliku karte pod maglom sada dekodira `sharp` umjesto PowerShella i System.Drawing, pa ista izvedba radi na Windowsu i na Linuxu. Novi `tests/fog.test.mjs` provjerava piksele vidljivih, istraženih i skrivenih polja. Na tri karte kampanje izlaz se od starog razlikuje u najviše 0,09 % bajtova, na rubu uklopljene slike, a crtanje je oko tri puta brže.

### 10-010 · Sučelje za datoteke materijala
2026-12-23 · Završetak · Novi `assets/store.ts` skriva gdje leže datoteke materijala. Rute materijala, sjeme Neon Saints, izvoz dnevnika, magla i provjera kontrolnih točaka idu kroz njega, zasad s upravljačem za disk. `backup.mjs` i dalje čita disk izravno jer radi samo lokalno.

### 10-011 · Kratkotrajno stanje u bazi
2026-12-23 · Završetak · Migracija 019 dodaje tablice `presence`, `screens` i `login_attempts`, pa prisutnost, grupni prikaz i ograničenje prijava više ne žive u memoriji procesa. Ograničenje prijava sada vrijedi po adresi (30 u minuti) i po računu (10 u minuti) umjesto jednog brojača za sve. Verzija sheme čita se iz zadnje datoteke migracije.

### 10-012 · Vrata prekretnice M1
2026-12-23 · Završetak · Za 10-007 test borbe sada čeka da DM-ova karta primi odobreni pomak, a test zvuka čeka do 15 s. Stanje nakon M1: build prolazi, Node testovi 146 od 148 uz 2 preskočena, Vitest 2 od 2, Playwright 17 od 17, Wi-Fi proba se podiže. Preostaje fizička provjera `START-WIFI-PROBA.bat` s mobitelima.

### 10-013 · Pokretanje traži Node 24
2026-12-23 · Napredak · `scripts\start.bat` je na ovom računalu birao Node 16 iz Program Files, koji ne može pokrenuti projekt. Novi `scripts\find-node.bat` uzima prvi Node 24 ili noviji s PATH-a, iz Program Files, iz nvm-a ili iz Codex okruženja.

### 10-014 · Upravljač za udaljenu bazu
2026-12-23 · Napredak · `storage/turso.ts` daje isto asinkrono sučelje nad libSQL klijentom i u jednoj instanci propušta jedno pisanje odjednom. `npm run test:hosted` vrti postojeće Node testove kroz taj upravljač nad lokalnom libSQL datotekom, bez mreže: 146 od 148 uz 2 preskočena, isto kao lokalno. Ponašanje na pravom Tursu još treba potvrditi probnim projektom iz 10-008.

### 10-015 · M1 i M2.1 u grani main
2026-12-23 · Napredak · Na zahtjev korisnika grana `vercel` spojena je u `main` i poslana na GitHub: asinkrona baza, zajednička jezgra, sučelje za datoteke, magla bez PowerShella, migracija 019 i upravljač za udaljenu bazu. Grana `spike` iz 10-008 ostaje lokalna dok ne postoje Vercel projekt i Turso baza.
