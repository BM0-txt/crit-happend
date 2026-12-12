# D&D online — evidencija razvoja

Svaki zapis ima trajnu oznaku faze i redni broj. Primjer upita za izmjenu je „Promijenimo dogovor iz 00-002”. Naslov iza oznake služi kao naziv sekcije u razgovoru.

## Pregled faza

| Faza | Razgovor | Stanje |
|---|---|---|
| 00 | Glavni plan i evidencija razvoja | U tijeku |
| 01 | Arhitektura aplikacije i struktura foldera | U tijeku |
| 02 | Baza podataka | Planirano |
| 03 | Dizajn korisničkog sučelja | Planirano |
| 04 | DM Dashboard | Planirano |
| 05 | Character Sheets | Planirano |
| 06 | Soundboard i Asset Manager | Planirano |
| 07 | Campaign Editor | Planirano |
| 08 | Interaktivne mape | Planirano |
| 09 | Testiranje i ispravci | Planirano |

## 00 – Glavni plan i evidencija razvoja

### 00-001 · Organizacija razgovora
2026-12-12 · Odluka · Danijel otvara razgovore pojedinačno po fazama. Zajednička evidencija čuva odluke, odgođene zadatke i napredak kroz sve faze.

### 00-002 · Opseg aplikacije
2026-12-12 · Odluka · U pregledniku će DM moći voditi sesije i stvarati nove priče. Aplikacija će uključivati listove likova i omogućiti dodavanje materijala kroz sučelje uz pohranu u bazu.

### 00-003 · Zbirka zvukova
2026-12-12 · Za kasnije · U fazi 06 pregledati i pripremiti uvoz Danijelove zbirke zvukova kad bude dostupna na računalu.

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
2026-12-12 · Za kasnije · Za 00-010 u fazi 03 odabrati naziv ili ikonu gumba te popis ili skočni prozor. U fazi 06 dogovoriti praktičan način organizacije i odabira podmapa.

### 00-013 · Lokalno testiranje i online igra
2026-12-12 · Odluka · Nastavak 00-009. Arhitektura od početka podržava istu sesiju na više računala i sinkronizaciju uživo, uz lokalno testiranje bez interneta prije objave. Izbor hostinga ostaje otvoren do pripreme objave.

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
2026-12-12 · Odluka · Gostovanje je sporedna opcija uz upozorenje prije ulaska da se podaci i rad gosta ne spremaju. U fazi 02 razjasniti kako tretirati posljedice gostovih poteza u zajedničkom stanju i dnevniku iz 00-015.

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
2026-12-12 · Za kasnije · DM pokreće glasanje i određuje koji igrači smiju glasati o pojedinom pitanju. Detalje razraditi u fazi 04 uz odobrenja.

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
2026-12-12 · Prepreka · Instalacijski zapis navodi Vitest i Tinypool. U fazi 01 provjeriti nadogradnju i ponoviti npm audit kad registar bude dostupan. **Status:** otvoreno, nastavak u [01-014](#01-014--završna-provjera-prototipa).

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
2026-12-12 · Napredak · Dopunjena je dokumentacija i prošli su izgradnja, test sinkronizacije i jedinični test s postojećim paketima. Za 01-008 pripremljen je FINISH-01.bat jer okruženje ne može pristupiti npm registru ni zapisati .git/index.lock pa nadogradnja, audit i prva Git kontrolna točka još nisu potvrđeni.

## 02 – Baza podataka

## 03 – Dizajn korisničkog sučelja

## 04 – DM Dashboard

## 05 – Character Sheets

## 06 – Soundboard i Asset Manager

Otvoreno za kasnije — vidi 00-003.

## 07 – Campaign Editor

## 08 – Interaktivne mape

## 09 – Testiranje i ispravci
