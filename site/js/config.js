/* ============================================================
   NASTAVENIE — všetko, čo sa môže meniť, je na tomto jednom mieste.
   Netreba vedieť programovať: prepíšte hodnotu medzi úvodzovkami.

   ⚠️  TOTO JE UKÁŽKOVÁ (DEMO) VERZIA WEBU.
   Mená, dátum, miesta, súradnice aj menu sú vymyslené. Formulár ani
   album nikam nič neposielajú — viď prepínač `demo` hneď nižšie.
   ============================================================ */

window.SVADBA = {

  /* ----------------------------------------------------------
     DEMO REŽIM
     Kým je `true`, web sa správa presne ako ostrá verzia — formulár
     validuje, odosiela, ukáže poďakovanie aj zhrnutie; album ukáže
     pruh priebehu a dokončí nahrávanie — ale všetko sa deje len
     v prehliadači. Neodchádza jediná sieťová požiadavka, takže sem
     nikto nedokáže poslať nič, čo by sa niekam uložilo.

     Pre ostrú verziu dajte `false` a vyplňte adresy v bode 1 a 1b.
     ---------------------------------------------------------- */
  demo: true,

  /* ----------------------------------------------------------
     0) HESLO NA VSTUP
     Stránka je na verejnej doméne, takže by na ňu teoreticky mohol
     natrafiť ktokoľvek. Preto ju otvorí až toto heslo — kým ho
     návštevník nezadá, nevidí z webu vôbec nič.

     Prehliadač si správne zadané heslo zapamätá, takže sa hosťa
     pýtame len raz. Keď heslo nižšie zmeníte, všetci ho zadajú znova.

     Ak sem napíšete prázdne úvodzovky (""), brána sa vypne
     a web bude verejný.

     ⚠️  Je to zámok na dvere, nie trezor: web je statický, heslo sa
     overuje priamo v prehliadači a človek, ktorý vie čítať zdrojový
     kód stránky, si ho vie nájsť. Náhodnému návštevníkovi to zabráni
     vojsť — na ozajstné tajomstvá to ale nestavajte.
     ---------------------------------------------------------- */
  heslo: "2026",

  /* Nepovinná drobná veta pod tlačidlom „Vstúpiť“ — pripomenie hosťom,
     kde heslo hľadať. Ak ju necháte prázdnu (""), nezobrazí sa.
     V ostrej verzii tu bolo: „Heslo ste dostali spolu s pozvánkou.“ */
  hesloPomocka: "",

  /* Iba pre ukážkovú verziu. Pri `true` sa nad políčkom ukáže veľký
     rámček s heslom (berie sa z `heslo` vyššie, takže sa nemôžu rozísť)
     a kliknutím naň sa rovno vstúpi.

     V ostrej verzii dajte `false` — heslo sa potom nikde nezobrazí. */
  hesloUkazka: true,

  /* ----------------------------------------------------------
     1) RSVP FORMULÁR
     Adresa webovej aplikácie z Google Apps Scriptu, ktorá odpovede
     zapisuje do tabuľky. Kým je prázdna, formulár beží v skúšobnom
     režime a nič neodosiela — len ukáže, čo by odoslal.

     V ukážkovej verzii je zámerne prázdna: adresa skriptu je zároveň
     zápisový prístup do tabuľky, takže do verejného repozitára
     nepatrí.
     ---------------------------------------------------------- */
  rsvpEndpoint: "",

  /* Dátum, dokedy prosíme o potvrdenie (zobrazuje sa vo formulári). */
  rsvpDoKedy: "10. augusta 2027",

  /* ----------------------------------------------------------
     1b) FOTOALBUM — kam hostia nahrávajú fotky
     Adresa druhého Apps Scriptu, ktorý fotky ukladá na Disk.
     Podľa nej sa na stránke sám vykreslí QR kód, ktorý sa dá
     stiahnuť aj pre tlačiara.

     Kým je prázdna a `demo` je vypnuté, odkaz aj QR zostanú v režime
     „Pripravujeme“ a nič sa nerozbije. V ukážkovej verzii QR kód
     normálne vedie na album.html, len nahrávanie je simulované.
     ---------------------------------------------------------- */
  albumEndpoint: "",

  /* ----------------------------------------------------------
     2) MENU
     Jediné miesto so zložením menu — číta z neho formulár
     (výber pri každej osobe) aj sekcia „Menu a prípitok"
     na hlavnej stránke. Stačí prepísať jedlá nižšie.

     „podnazov“ je nepovinný krátky popis pod názvom menu;
     ak ho necháte prázdny (""), nezobrazí sa. Zámerne je
     prázdny — menu sa nemá označovať ako mäsové či rybie.

     „poznamka“ je nepovinná drobná veta pod zložením
     (napr. „* bez mlieka").

     Každý chod je riadok { chod: "…", jedlo: "…" }. Chod
     pridáte/uberiete pridaním/zmazaním celej zloženej zátvorky.
     ---------------------------------------------------------- */
  menu: [
    {
      id: "menuA",
      nazov: "Menu A",
      podnazov: "",
      poznamka: "* bez mlieka",
      chody: [
        { chod: "Predjedlo",    jedlo: "Caprese s burratou a prosciutto, bageta" },
        { chod: "Polievka",     jedlo: "Kurací vývar, zelenina, celestínske rezance" },
        { chod: "Hlavné jedlo", jedlo: "Sous-vide bravčová panenka, pečené zemiaky*, jesenná zelenina" }
      ]
    },
    {
      id: "menuB",
      nazov: "Menu B",
      podnazov: "",
      poznamka: "",
      chody: [
        { chod: "Predjedlo",    jedlo: "Zeleninový tatarák" },
        { chod: "Polievka",     jedlo: "Hokkaido krém s kokosovým mliekom" },
        { chod: "Hlavné jedlo", jedlo: "Šošovicové karbonátky na kari, zelenina, batáty" }
      ]
    }
  ],

  /* ----------------------------------------------------------
     2b) DETSKÉ MENU
     Zloženie detského menu. Vo formulári sa ukáže pri každom
     dieťati, hneď pod otázkou „Prosíte si preň detské menu?“.

     Vo formulári sa zobrazí ako rozbaľovacie „Zobraziť zloženie“,
     rovnako ako pri menu pre dospelých. Ak by ste chody zmazali
     všetky (prázdne pole), formulár namiesto toho len napíše,
     že zloženie ešte doplníme.

     „poznamka“ je nepovinná drobná veta pod zložením. Ak ju
     necháte prázdnu (""), nezobrazí sa.
     ---------------------------------------------------------- */
  detskeMenu: {
    poznamka: "",
    chody: [
      { chod: "Predjedlo",    jedlo: "Obložená bageta" },
      { chod: "Polievka",     jedlo: "Detská polievka" },
      { chod: "Hlavné jedlo", jedlo: "Vyprážaný kurací rezeň, hranolky, kečup" }
    ]
  },

  /* ----------------------------------------------------------
     3) HARMONOGRAM
     Poradie na stránke = poradie tu. Bod pribudne pridaním
     ďalšej zloženej zátvorky, zmizne zmazaním celej.

     „cas“ je nepovinný — ak ho necháte prázdny (""), bod
     bude bez času (napr. gratulácie, presun). Za posledným
     bodom sa linka stráca — deň pokračuje, program doplníme.

     „popis“ je nepovinný — ak ho necháte prázdny (""),
     riadok bude mať len čas a názov.

     „cielMapy“ je tiež nepovinný. Ak ho uvediete ("obrad"
     alebo "hostina"), pod bodom pribudne odkaz „Zobraziť na
     mape“, ktorý odscrolluje k mape vyššie a prepne ju na
     dané miesto.
     ---------------------------------------------------------- */
  harmonogram: [
    {
      cas: "14:45",
      nazov: "Príchod hostí",
      popis: "Prosíme Vás, aby ste prišli s dostatočným predstihom — nech si spolu vychutnáme každý moment už od začiatku."
    },
    {
      cas: "15:00",
      nazov: "Obrad",
      popis: "Kaplnka pod Vežou, Primaciálne námestie 3",
      cielMapy: "obrad"
    },
    {
      cas: "",
      nazov: "Gratulácie",
      popis: "Hneď po obrade, pred kaplnkou."
    },
    {
      cas: "",
      nazov: "Presun do Starej Manufaktúry",
      popis: "Stará Manufaktúra, Kollárovo námestie 6",
      cielMapy: "hostina"
    }
    /* Ďalšie body (hostina, prvý tanec, torta…) doplníme, až keď
       bude program potvrdený. Dovtedy sa linka za posledným bodom
       stráca — hosť vidí, že deň pokračuje. */
  ],

  /* ----------------------------------------------------------
     4) MAPA
     ⚠️  Ukážková verzia: miesta sú vymyslené. Súradnice ukazujú do
     Bratislavy len preto, aby mapa, prepínač aj pešia trasa mali
     na čom fungovať — na žiadnej z týchto adries sa nekoná svadba.

     Podklad mapy sú v ostrej verzii oficiálne Google Maps. Aby
     fungovali, treba Google Maps API kľúč (vytvára sa v
     console.cloud.google.com, zapnúť „Maps JavaScript API").
     Kľúč vložte medzi úvodzovky a v Google Cloud ho obmedzte
     na svoju doménu.

     Tu je zámerne prázdny — fakturovateľný kľúč do verejného
     repozitára nepatrí. Mapa preto beží na voľnej dlaždicovej
     vrstve CARTO/OpenStreetMap, ktorá kľúč nepotrebuje.
     ---------------------------------------------------------- */
  mapaApiKey: "",

  mapa: {
    obrad: {
      stred: [48.14360, 17.10950],
      zoom: 16,
      body: [
        {
          typ: "miesto",
          poz: [48.143300, 17.109300],
          nazov: "Kaplnka pod Vežou",
          popis: "Primaciálne námestie 3, Bratislava<br>Obrad o 15:00 — prosíme prísť do 14:45.",
          ikona: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 9h4"/><path d="M12 7v5"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="m18 9 3.52 2.147a1 1 0 0 1 .48.854V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6.999a1 1 0 0 1 .48-.854L6 9"/><path d="M6 21V7a1 1 0 0 1 .376-.782l5-3.999a1 1 0 0 1 1.249.001l5 4A1 1 0 0 1 18 7v14"/></svg>'
        },
        {
          typ: "parking",
          poz: [48.144000, 17.110200],
          nazov: "Parkovací dom — Primaciálne námestie",
          popis: "Kryté státie, asi 2 minúty pešo ku kaplnke.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.142550, 17.108400],
          nazov: "Parkovanie — Laurinská",
          popis: "Miesta pozdĺž ulice, asi 2 minúty pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.144350, 17.108300],
          nazov: "Parkovanie — Uršulínska",
          popis: "Miesta pozdĺž ulice, asi 3 minúty pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.142350, 17.110100],
          nazov: "Parkovanie — Gorkého",
          popis: "Miesta pozdĺž ulice, asi 2 minúty pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.144800, 17.111800],
          nazov: "Parkovisko — Špitálska",
          popis: "Platené parkovisko, asi 4 minúty pešo.",
          ikona: "P"
        }
      ]
    },

    hostina: {
      stred: [48.14740, 17.11120],
      zoom: 16,
      body: [
        {
          typ: "miesto",
          poz: [48.147800, 17.111200],
          nazov: "Stará Manufaktúra",
          popis: "Kollárovo námestie 6, Bratislava<br>Svadobná hostina.",
          ikona: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
        },
        {
          typ: "parking",
          poz: [48.147400, 17.111900],
          nazov: "Parkovisko — Kollárovo námestie",
          popis: "Platené parkovisko, asi minútka pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.148200, 17.112900],
          nazov: "Parkovanie — Vazovova",
          popis: "Miesta pozdĺž ulice, asi 2 minúty pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.148700, 17.110600],
          nazov: "Parkovanie — Radlinského",
          popis: "Miesta pozdĺž ulice, asi 2 minúty pešo.",
          ikona: "P"
        },
        {
          typ: "parking",
          poz: [48.147000, 17.110000],
          nazov: "Parkovanie — Poštová",
          popis: "Miesta pozdĺž ulice, asi 3 minúty pešo.",
          ikona: "P"
        }
      ]
    }
  },

  /* Pešia trasa kaplnka -> Stará Manufaktúra: 767 m, asi 10 minút.
     Vedie po skutočných uliciach (Radničná, Hlavné námestie, Primaciálne
     námestie, Treskoňova, Kolárska, Jedlíkova) — trasu vypočítal chodecký
     router nad dátami OpenStreetMap, nie je kreslená od ruky.
     Zobrazí sa ako prerušovaná čiara. */
  trasaPeso: [[48.14327,17.10927],[48.14333,17.10913],[48.14344,17.10891],[48.14352,17.10879],[48.14361,17.10869],[48.14369,17.10861],[48.14379,17.1085],[48.14383,17.10859],[48.14401,17.10902],[48.14404,17.10915],[48.14405,17.10919],[48.1441,17.10924],[48.14419,17.10945],[48.14428,17.10967],[48.14429,17.10969],[48.1443,17.10971],[48.14431,17.10972],[48.14431,17.10974],[48.1443,17.10975],[48.14426,17.1098],[48.14422,17.10985],[48.14421,17.10987],[48.1447,17.11071],[48.14506,17.11135],[48.14512,17.11139],[48.14514,17.11129],[48.14516,17.1113],[48.14522,17.11134],[48.14525,17.11136],[48.14528,17.11139],[48.1453,17.1114],[48.14532,17.11141],[48.14535,17.11144],[48.14537,17.11144],[48.14541,17.11147],[48.14555,17.11154],[48.1456,17.1116],[48.14576,17.11177],[48.14583,17.11185],[48.14584,17.11182],[48.14588,17.11187],[48.1461,17.11144],[48.14614,17.11135],[48.14621,17.11125],[48.14655,17.11079],[48.14666,17.11064],[48.14668,17.11067],[48.1468,17.1109],[48.14685,17.11098],[48.14693,17.11101],[48.14725,17.11069],[48.14743,17.11058],[48.14751,17.1105],[48.14751,17.1105],[48.14769,17.11086],[48.14784,17.11116]]
};
