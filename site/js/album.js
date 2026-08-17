/* ============================================================
   ALBUM — nahrávanie fotiek a videí od hostí (album.html)

   Ako to funguje:

   1. Stránka požiada Apps Script o „adresu prenosu“ pre každý súbor.
      Posiela sa to rovnako ako potvrdenie účasti — obyčajným POST
      bez vlastných hlavičiek, takže odpadá predletová kontrola.
   2. Samotné dáta potom prehliadač posiela PO KÚSKOCH priamo na
      servery Googlu. Neidú cez Apps Script, takže neplatí jeho
      limit 50 MB a prejde aj dlhé video.
   3. Keby prehliadač odpoveď od Googlu prečítať nesmel (stáva sa to
      pri cudzej doméne), spýta sa skriptu, koľko dát Disk naozaj má.
      Nahrávanie tak dobehne aj vtedy — viď stavPrenosu nižšie.

   Hosť sa nikam neprihlasuje, nevidí cudzie fotky a nič nemôže zmazať.
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.SVADBA || {};
  var ADRESA_SKRIPTU = String(CFG.albumEndpoint || '').trim();

  /* Demo režim (config.js → demo: true) — pre ukážkovú verziu webu.
     Fronta, pruh priebehu, hlásky aj tlačidlo „Pridať ďalšie“ fungujú
     presne ako v ostrej verzii, len sa namiesto prenosu na Disk odpočíta
     simulovaný priebeh. Súbor sa ani neotvára a neodchádza žiadna
     sieťová požiadavka — nikto sem teda nedokáže nič nahrať. */
  var DEMO = CFG.demo === true;

  var KUS = 8 * 1024 * 1024;   /* 8 MB — musí byť násobok 256 KB */
  var POKUSOV = 3;

  /* Ako dlho smie byť ticho, kým prenos vyhlásime za mŕtvy.

     TICHO_MS platí počas posielania dát — keď sa pri 8 MB kúsku pol
     minúty nepohne ani bajt, spojenie zamrzlo. Bez tohto by stránka
     čakala donekonečna, percentá by stáli na mieste a ďalšie fotky
     by sa už nezačali nahrávať.

     ODPOVED_MS platí potom, čo sú dáta odoslané a čaká sa na Google.
     Vtedy sa žiadny posun hlásiť nemôže, tak je čas dlhší — pri
     veľkom videu si Disk kúsok chvíľu ukladá. */
  var TICHO_MS   = 45000;
  var ODPOVED_MS = 120000;

  /* Koľko čakáme na odpoveď skriptu (adresa prenosu, stav prenosu). */
  var SKRIPT_MS = 25000;

  var poleMeno = document.getElementById('meno');
  var vstup    = document.getElementById('subory');
  var zoznam   = document.getElementById('zoznam');
  var hlaska   = document.getElementById('hlaska');
  var znova    = document.getElementById('znova');
  var obsah    = document.getElementById('albumObsah');
  var chybaNastavenia = document.getElementById('albumNenastavene');

  if (!vstup || !zoznam) return;

  /* Bez adresy skriptu nemá stránka kam nahrávať — povieme to rovno,
     nech hosť nekliká do prázdna. V demo režime adresu nepotrebujeme,
     lebo sa aj tak nikam nič neposiela. */
  if (!ADRESA_SKRIPTU && !DEMO) {
    if (chybaNastavenia) chybaNastavenia.hidden = false;
    if (obsah) obsah.hidden = true;
    return;
  }

  var fronta = [];
  var bezi = false;
  var hotovych = 0;
  var chybnych = 0;

  /* Meno si pamätáme, nech ho hosť pri druhom nahrávaní nepíše znova. */
  try {
    var ulozene = window.localStorage.getItem('svadba-meno');
    if (ulozene && poleMeno) poleMeno.value = ulozene;
  } catch (e) { /* súkromný režim — nevadí */ }

  function zapamatajMeno() {
    try { window.localStorage.setItem('svadba-meno', dajMeno()); } catch (e) {}
  }

  function dajMeno() {
    return poleMeno ? poleMeno.value.trim() : '';
  }

  if (poleMeno) poleMeno.addEventListener('change', zapamatajMeno);

  vstup.addEventListener('change', function () {
    var vybrane = Array.prototype.slice.call(vstup.files || []);
    vstup.value = '';                 /* nech sa dá vybrať tá istá fotka znova */
    if (!vybrane.length) return;

    ukazHlasku('');
    znova.hidden = true;

    /* Uložíme aj tu — na mobile hosť často klikne rovno na výber
       fotiek a udalosť „change“ na políčku s menom nestihne prísť. */
    zapamatajMeno();

    vybrane.forEach(function (subor) {
      fronta.push({ subor: subor, riadok: pridajRiadok(subor.name) });
    });

    if (!bezi) {
      drzObrazovku();
      spracujFrontu();
    }
  });

  znova.addEventListener('click', function () { vstup.click(); });

  /* Kým sa nahráva, odchod zo stránky prenos preruší. */
  window.addEventListener('beforeunload', function (e) {
    if (!bezi) return;
    e.preventDefault();
    e.returnValue = '';
  });


  /* ==========================================================
     Zámok obrazovky

     Osemminútové video sa nahráva desiatky minút a hosť po ňom
     nemusí celý ten čas pozerať. Keby však telefón zhasol a uspal
     stránku, prenos zomrie. Preto si na čas nahrávania vypýtame,
     aby obrazovka zostala svietiť.

     Nie každý prehliadač to vie a vypýtať sa dá len vtedy, keď je
     stránka navrchu — keď to nevyjde, nahrávanie beží ďalej ako
     doteraz, len si hosť musí telefón postrážiť sám.
     ========================================================== */

  var zamokObrazovky = null;

  function drzObrazovku() {
    if (zamokObrazovky) return;
    try {
      navigator.wakeLock.request('screen').then(function (zamok) {
        zamokObrazovky = zamok;
      }).catch(function () { /* odmietnuté — nevadí */ });
    } catch (e) { /* prehliadač to nepozná — nevadí */ }
  }

  function pustiObrazovku() {
    if (!zamokObrazovky) return;
    try { zamokObrazovky.release(); } catch (e) {}
    zamokObrazovky = null;
  }

  /* Keď sa hosť prepne inam, systém zámok sám zruší. Po návrate ho
     teda vypýtame znova, nech obrazovka počas zvyšku prenosu
     opäť nezhasína. */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && bezi) {
      zamokObrazovky = null;
      drzObrazovku();
    }
  });


  /* ==========================================================
     Fronta — nahráva sa po jednom súbore
     ========================================================== */

  function spracujFrontu() {
    var dalsi = fronta.shift();

    if (!dalsi) {
      bezi = false;
      dokoncene();
      return;
    }

    bezi = true;

    nahraj(dalsi.subor, dalsi.riadok)
      .then(function () {
        hotovych++;
        stav(dalsi.riadok, 'hotovo', 'nahraté');
      })
      .catch(function (chyba) {
        chybnych++;
        stav(dalsi.riadok, 'chyba', String(chyba && chyba.message || chyba));
      })
      .then(spracujFrontu);
  }

  function dokoncene() {
    pustiObrazovku();
    znova.hidden = false;

    if (chybnych && !hotovych) {
      ukazHlasku('Nepodarilo sa to. Dôvod je napísaný pri názve súboru — ' +
                 'ak išlo o spojenie, zvyčajne stačí skúsiť znova.', true);
    } else if (chybnych) {
      ukazHlasku('Hotovo — nahraných ' + hotovych + '. ' +
                 'Pri ' + (chybnych === 1 ? 'jednom súbore' : chybnych + ' súboroch') +
                 ' sa to nepodarilo — dôvod je napísaný pri názve.', true);
    } else {
      ukazHlasku('Ďakujeme! ' + (hotovych === 1 ? 'Fotka je' : 'Fotky sú') +
                 ' u nás. Pokojne pridajte aj ďalšie.');
    }
  }


  /* ==========================================================
     Jeden súbor
     ========================================================== */

  function nahraj(subor, riadok) {
    stav(riadok, '', 'pripravujeme…');

    if (DEMO) return nahrajNaoko(subor, riadok);

    return zalozPrenos(subor, riadok)
      .then(function (prenos) {
        /* Disk mal súbor celý už z minula — netreba posielať nič. */
        if (prenos.hotovo) {
          priebeh(riadok, 1);
          return true;
        }
        return posliPoKuskoch(prenos.adresa, subor, riadok, prenos.odkial);
      })
      .then(
        function (vysledok) {
          zabudniPrenos(subor);           /* dokončené — netreba pamätať */
          return vysledok;
        },
        function (chyba) {
          /* Poznámku si necháme, nech sa dá nadviazať. Zahodíme ju len
             vtedy, keď server súbor odmietol vecne — ten sa nikdy
             nedonahráva a záznam by tam ostal navždy. */
          if (chyba && chyba.odmietnute) zabudniPrenos(subor);
          throw chyba;
        }
      );
  }

  /* ==========================================================
     Simulovaný prenos — len demo režim

     Priebeh sa odvíja od veľkosti súboru pri pevnej „rýchlosti linky“,
     takže veľké video trvá dlhšie než malá fotka, rovnako ako naozaj.
     Zdola aj zhora je to orezané: pod pol sekundou by pruh iba preblikol
     a nad pár sekúnd by návštevníka ukážky zbytočne zdržiavalo.

     Súbor sa ani neotvára — pracuje sa len s jeho veľkosťou.
     ========================================================== */

  var DEMO_RYCHLOST = 2.5 * 1024 * 1024;   /* bajtov za sekundu */
  var DEMO_MIN_MS   = 700;
  var DEMO_MAX_MS   = 6000;
  var DEMO_KROK_MS  = 70;

  function nahrajNaoko(subor, riadok) {
    return new Promise(function (splniť) {
      var trvanie = Math.min(DEMO_MAX_MS,
                             Math.max(DEMO_MIN_MS, subor.size / DEMO_RYCHLOST * 1000));

      /* Ticho na začiatku zodpovedá tomu, kým si ostrá verzia vypýta
         od Googlu adresu prenosu — dovtedy stojí pri súbore
         „pripravujeme…“, presne ako tam. */
      setTimeout(function () {
        var zaciatok = Date.now();
        priebeh(riadok, 0);

        var tik = setInterval(function () {
          var podiel = Math.min(1, (Date.now() - zaciatok) / trvanie);
          priebeh(riadok, podiel);

          if (podiel === 1) {
            clearInterval(tik);
            splniť(true);
          }
        }, DEMO_KROK_MS);
      }, 300);
    });
  }

  /* Zavolá Apps Script a počká na adresu prenosu.

     Telo posielame ako obyčajný reťazec a bez vlastných hlavičiek —
     prehliadač to pošle ako text/plain, takže odpadá predletová
     kontrola (preflight), ktorú Apps Script nezvláda. Rovnako to
     robí aj formulár účasti. */
  /* Skúša to niekoľkokrát. Práve tu sa to totiž pod náporom láme:
     Apps Script zvládne 30 naraz bežiacich volaní a keď na svadbe
     nahráva viac hostí súčasne, ďalších pár odmietne. Je to chvíľkové —
     stačí počkať sekundu a skúsiť znova.

     Keď skript odpovie a povie NIE (nepodporovaný súbor, plný Disk),
     opakovanie nemá zmysel a hosťovi rovno ukážeme dôvod. */
  /* Vráti { adresa, odkial } — alebo { hotovo: true }, keď Disk súbor
     medzičasom dostal celý.

     Najprv sa pozrie, či po tomto súbore nezostal nedokončený prenos
     z minula (hosťovi zhasol telefón, zavrel stránku…). Ak áno, spýta
     sa Disku, koľko z neho už má, a nadviaže sa tam — namiesto toho,
     aby sa trojgigabajtové video posielalo znova od nuly. */
  function zalozPrenos(subor, riadok) {
    var stara = najdiPrenos(subor);

    if (stara) {
      stav(riadok, '', 'nadväzujeme na minule…');

      return stavPrenosu(stara, subor.size).then(function (stavDisku) {
        if (stavDisku && stavDisku.hotovo) return { hotovo: true };
        if (stavDisku && stavDisku.ok) {
          return { adresa: stara, odkial: stavDisku.prijate };
        }
        /* Adresa už neplatí (Google ju drží týždeň) — začneme odznova. */
        zabudniPrenos(subor);
        return zalozNovy(subor, riadok);
      });
    }

    return zalozNovy(subor, riadok);
  }

  function zalozNovy(subor, riadok) {
    var pokus = 0;

    function skus() {
      return posliSkriptu({
        akcia: 'zacni',
        nazov: subor.name,
        typ: subor.type || '',
        velkost: subor.size,
        meno: dajMeno(),
        /* Adresu tejto stránky potrebuje skript na to, aby nám Google
           dovolil čítať odpovede pri nahrávaní. */
        odkial: window.location.origin
      })
      .then(function (odpoved) {
        if (odpoved && odpoved.ok && odpoved.adresa) {
          zapamatajPrenos(subor, odpoved.adresa);
          return { adresa: odpoved.adresa, odkial: 0 };
        }
        throw odmietnutie(odpoved && odpoved.chyba || 'server odmietol prenos');
      })
      .catch(function (chyba) {
        if (chyba && chyba.odmietnute) throw chyba;

        pokus++;
        if (pokus >= POKUSOV) throw chyba;

        stav(riadok, '', 'čakáme na server…');
        return pockaj(1500 * pokus).then(skus);
      });
    }

    return skus();
  }

  /* ==========================================================
     Pamäť nedokončených prenosov

     Adresa prenosu je u Googlu platná týždeň, takže sa k rozrobenému
     videu dá vrátiť aj po zavretí stránky. Samotný súbor si prehliadač
     zapamätať nesmie — hosť ho musí vybrať znova. Poznáme ho podľa
     názvu, veľkosti a času poslednej zmeny.
     ========================================================== */

  var KLUC_PRENOSOV = 'svadba-prenosy';
  var PLATNOST_DNI = 6;          /* o deň menej než drží Google */

  function znackaSuboru(subor) {
    return [subor.name, subor.size, subor.lastModified || 0].join('|');
  }

  /* Načíta poznámky a rovno zahodí tie, ktorým vypršala platnosť. */
  function nacitajPrenosy() {
    var vsetky;

    try {
      vsetky = JSON.parse(window.localStorage.getItem(KLUC_PRENOSOV) || '{}') || {};
    } catch (e) {
      return {};
    }

    var hranica = Date.now() - PLATNOST_DNI * 24 * 3600 * 1000;
    var ubudlo = false;

    Object.keys(vsetky).forEach(function (kluc) {
      if (!vsetky[kluc] || !(vsetky[kluc].kedy > hranica)) {
        delete vsetky[kluc];
        ubudlo = true;
      }
    });

    if (ubudlo) zapisPrenosy(vsetky);
    return vsetky;
  }

  function zapisPrenosy(vsetky) {
    try {
      window.localStorage.setItem(KLUC_PRENOSOV, JSON.stringify(vsetky));
    } catch (e) { /* súkromný režim alebo plná pamäť — nevadí */ }
  }

  function najdiPrenos(subor) {
    var zaznam = nacitajPrenosy()[znackaSuboru(subor)];
    return zaznam ? zaznam.adresa : null;
  }

  function zapamatajPrenos(subor, adresa) {
    var vsetky = nacitajPrenosy();
    vsetky[znackaSuboru(subor)] = { adresa: adresa, kedy: Date.now() };
    zapisPrenosy(vsetky);
  }

  function zabudniPrenos(subor) {
    var vsetky = nacitajPrenosy();
    delete vsetky[znackaSuboru(subor)];
    zapisPrenosy(vsetky);
  }

  /* Po otvorení stránky pripomenieme, čo zostalo rozrobené. Súbor sám
     ponúknuť nemôžeme — prehliadač nám k nemu prístup nedá — ale hosť
     stačí vyberie ten istý a nadviaže sa, kde skončil. */
  (function pripomenNedokoncene() {
    if (DEMO) return;          /* v demo režime žiadne prenosy nevznikajú */

    var mena = Object.keys(nacitajPrenosy()).map(function (kluc) {
      return kluc.split('|')[0];
    });

    if (!mena.length) return;

    ukazHlasku('Minule sa nedokončilo nahrávanie súboru ' + mena.join(', ') +
               '. Vyberte ho prosím znova — nadviažeme tam, kde to skončilo, ' +
               'a nahrá sa len zvyšok.');
  })();


  /* Chyba, ktorú netreba opakovať — server odpovedal a dôvod je vecný. */
  function odmietnutie(sprava) {
    var chyba = new Error(sprava);
    chyba.odmietnute = true;
    return chyba;
  }

  /* Opýta sa skriptu, koľko bajtov už Disk prijal. Používa sa vtedy,
     keď prehliadač odpoveď od Googlu prečítať nesmie — dáta vtedy
     dorazia, ale nám to vyzerá ako chyba. Skript sa pozerá zo svojej
     strany, kde žiadne obmedzenia prehliadača neplatia. */
  function stavPrenosu(adresa, celkom) {
    return posliSkriptu({ akcia: 'stav', adresa: adresa, celkom: celkom })
      .catch(function () { return null; });
  }

  function posliSkriptu(udaje) {
    var prerus = null;
    var casovac = null;

    try {
      prerus = new AbortController();
      casovac = setTimeout(function () { prerus.abort(); }, SKRIPT_MS);
    } catch (e) { /* starší prehliadač — pôjde to bez prerušenia */ }

    function dojedz() { if (casovac) clearTimeout(casovac); }

    return fetch(ADRESA_SKRIPTU, {
      method: 'POST',
      body: JSON.stringify(udaje),
      signal: prerus ? prerus.signal : undefined
    })
      /* Odpoveď rozbaľujeme sami. Keď sa rozbaliť nedá, je to chyba —
         Apps Script pri preťažení vracia HTML stránku, a to aj so
         stavom 200. Pôvodné r.json() by na tom spadlo s nezrozumiteľnou
         hláškou o neočakávanom znaku „<“. */
      .then(function (r) {
        return r.text().then(function (telo) {
          try {
            return JSON.parse(telo);
          } catch (e) {
            throw new Error('server je zaneprázdnený (' + r.status + ')');
          }
        });
      })
      .then(
        function (odpoved) { dojedz(); return odpoved; },
        function (chyba)   { dojedz(); throw chyba; }
      );
  }


  /* ==========================================================
     Posielanie po kúskoch
     ========================================================== */

  function posliPoKuskoch(adresa, subor, riadok, zaciatok) {
    var celkom = subor.size;
    var odkial = zaciatok || 0;
    var pokus = 0;

    /* Pri nadviazaní nech pruh hneď ukáže, koľko je už za nami. */
    if (odkial) priebeh(riadok, odkial / celkom);

    function dalsiKus() {
      var pokial = Math.min(odkial + KUS, celkom);
      var kus = subor.slice(odkial, pokial);

      return posliKus(adresa, kus, odkial, pokial - 1, celkom, function (vKuse) {
        priebeh(riadok, (odkial + vKuse) / celkom);
      })
      .then(function (vysledok) {
        pokus = 0;

        if (vysledok.hotovo) {
          priebeh(riadok, 1);
          return true;
        }

        /* Server povie, čo naozaj prijal. Keď sa to nedá prečítať,
           veríme vlastnému počítadlu — kusy posielame po jednom. */
        odkial = vysledok.prijate !== null ? vysledok.prijate : pokial;
        return dalsiKus();
      })
      .catch(function (chyba) {
        /* Spojenie spadlo — alebo dáta v poriadku dorazili, len nám
           prehliadač odpoveď nedal prečítať. Rozhodne to skript. */
        return stavPrenosu(adresa, celkom).then(function (stavDisku) {
          if (stavDisku && stavDisku.hotovo) {
            priebeh(riadok, 1);
            return true;
          }

          /* Prenos sa posunul → pokračujeme tam, kde Disk skončil. */
          if (stavDisku && stavDisku.ok && stavDisku.prijate > odkial) {
            pokus = 0;
            odkial = stavDisku.prijate;
            return dalsiKus();
          }

          pokus++;
          if (pokus >= POKUSOV) throw chyba;

          stav(riadok, '', 'skúšame znova…');

          return pockaj(1200 * pokus).then(function () {
            if (stavDisku && stavDisku.ok) odkial = stavDisku.prijate;
            return dalsiKus();
          });
        });
      });
    }

    return dalsiKus();
  }

  function posliKus(adresa, kus, od, po, celkom, naPriebeh) {
    return new Promise(function (splniť, zamietnuť) {
      var xhr = new XMLHttpRequest();
      var hliadka = null;

      /* Hliadka meria ticho, nie celkový čas. Pomalé spojenie tým
         nepotrestáme — kým sa dáta hýbu, čas sa stále odznova naťahuje.
         Zabije to iba prenos, ktorý naozaj stojí. */
      function natiahni(kolko) {
        if (hliadka) clearTimeout(hliadka);
        hliadka = setTimeout(function () {
          hliadka = null;
          /* Najprv dôvod, až potom abort. Abort totiž hneď spustí onabort,
             ktorý by prenos zamietol so všeobecným „prerušený“ a hosť by
             sa nedozvedel, že spojenie stálo. */
          zamietnuť(new Error('spojenie zamrzlo'));
          try { xhr.abort(); } catch (e) {}
        }, kolko);
      }

      function dost() {
        if (hliadka) clearTimeout(hliadka);
        hliadka = null;
      }

      xhr.open('PUT', adresa, true);
      xhr.setRequestHeader('Content-Range', 'bytes ' + od + '-' + po + '/' + celkom);

      xhr.upload.onprogress = function (e) {
        natiahni(TICHO_MS);
        if (e.lengthComputable) naPriebeh(e.loaded);
      };

      /* Dáta sú vonku, teraz čaká na Google. Posun sa už hlásiť nemôže,
         tak hliadke predĺžime ruku. */
      xhr.upload.onload = function () { natiahni(ODPOVED_MS); };

      xhr.onload = function () {
        dost();

        if (xhr.status === 200 || xhr.status === 201) {
          splniť({ hotovo: true, prijate: null });
        } else if (xhr.status === 308) {
          splniť({ hotovo: false, prijate: precitajRozsah(xhr) });
        } else {
          zamietnuť(new Error('prenos zlyhal (' + xhr.status + ')'));
        }
      };

      xhr.onerror = function () { dost(); zamietnuť(new Error('prerušené spojenie')); };
      xhr.ontimeout = function () { dost(); zamietnuť(new Error('vypršal čas')); };
      xhr.onabort = function () { dost(); zamietnuť(new Error('prenos prerušený')); };

      natiahni(TICHO_MS);
      xhr.send(kus);
    });
  }

  /* Z hlavičky „Range: bytes=0-8388607“ vytiahne počet prijatých bajtov. */
  function precitajRozsah(xhr) {
    var hlavicka = '';
    try { hlavicka = xhr.getResponseHeader('Range') || ''; } catch (e) {}

    var zhoda = hlavicka.match(/bytes=0-(\d+)/);
    return zhoda ? Number(zhoda[1]) + 1 : null;
  }

  function pockaj(ms) {
    return new Promise(function (splniť) { setTimeout(splniť, ms); });
  }


  /* ==========================================================
     Zobrazenie
     ========================================================== */

  function pridajRiadok(nazov) {
    var li = document.createElement('li');
    li.className = 'polozka-suboru';

    var riadok = document.createElement('div');
    riadok.className = 'polozka-suboru__riadok';

    var meno = document.createElement('span');
    meno.className = 'polozka-suboru__nazov';
    meno.textContent = nazov;

    var stavEl = document.createElement('span');
    stavEl.className = 'polozka-suboru__stav';
    stavEl.textContent = 'čaká';

    riadok.appendChild(meno);
    riadok.appendChild(stavEl);

    var pruh = document.createElement('div');
    pruh.className = 'pruh';

    var vypln = document.createElement('div');
    vypln.className = 'pruh__vypln';
    pruh.appendChild(vypln);

    li.appendChild(riadok);
    li.appendChild(pruh);
    zoznam.appendChild(li);

    return { li: li, stav: stavEl, vypln: vypln };
  }

  function priebeh(riadok, podiel) {
    var percent = Math.max(0, Math.min(100, Math.round(podiel * 100)));
    riadok.vypln.style.width = percent + '%';
    riadok.stav.textContent = percent + ' %';
  }

  function stav(riadok, trieda, text) {
    riadok.li.className = 'polozka-suboru' + (trieda ? ' polozka-suboru--' + trieda : '');
    riadok.stav.textContent = text;
  }

  function ukazHlasku(text, jeChyba) {
    hlaska.textContent = text;
    hlaska.className = 'album__hlaska' + (jeChyba ? ' album__hlaska--chyba' : '');
    hlaska.hidden = !text;
  }
})();
