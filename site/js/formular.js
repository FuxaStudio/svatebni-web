/* ============================================================
   RSVP formulár — viac osôb v jednom odoslaní
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.SVADBA || {};
  var MENU = CFG.menu || [];
  var DETSKE = CFG.detskeMenu || {};       // zloženie detského menu (nepovinné)

  var formular   = document.getElementById('formular');
  var osobyObal  = document.getElementById('osoby');
  var pridatBtn  = document.getElementById('pridatOsobu');
  var odoslatBtn = document.getElementById('odoslat');
  var hotovo     = document.getElementById('hotovo');
  var chybaBox   = document.getElementById('chybaFormular');

  var detiObal     = document.getElementById('deti');
  var pridatDietaBtn = document.getElementById('pridatDieta');
  var detiDetaily  = formular.querySelector('[data-deti-detaily]');
  var detiSekcia   = formular.querySelector('[data-deti-sekcia]');

  var pocitadlo = 0;      // rastie stále, aby boli id/name jedinečné aj po mazaní
  var pocitadloDeti = 0;

  /* ----------------------------------------------------------
     Dva režimy bez tabuľky

     DEMO (config.js → demo: true) — pre ukážkovú verziu webu.
     Formulár prejde celým procesom vrátane „Odosielame…“, poďakovania
     aj zhrnutia, takže je vidieť presne to, čo uvidí hosť. Neodchádza
     pritom ani jedna sieťová požiadavka, takže sem nikto nedokáže nič
     poslať.

     SKÚŠOBNÝ — keď adresa tabuľky ešte nie je vyplnená. Odoslanie sa
     preskočí a hosťovi sa rovno napíše, že sa nič neuložilo.
     ---------------------------------------------------------- */
  var demo = CFG.demo === true;
  var skusobny = !demo && !CFG.rsvpEndpoint;

  if (skusobny) {
    var oznam = document.getElementById('skusobny');
    if (oznam) oznam.hidden = false;
  }

  var doKedy = document.getElementById('doKedy');
  if (doKedy) doKedy.textContent = CFG.rsvpDoKedy || 'čo najskôr';

  /* ----------------------------------------------------------
     Pomocníci
     ---------------------------------------------------------- */
  function bezpecne(text) {
    var d = document.createElement('div');
    d.textContent = text == null ? '' : String(text);
    return d.innerHTML;
  }

  function ukazChybu(el, sprava) {
    var chyba = document.getElementById(el.getAttribute('aria-describedby'));
    el.setAttribute('aria-invalid', 'true');
    if (chyba) { chyba.textContent = sprava; chyba.hidden = false; }
  }

  function zmazChybu(el) {
    var chyba = document.getElementById(el.getAttribute('aria-describedby'));
    el.removeAttribute('aria-invalid');
    if (chyba) { chyba.hidden = true; }
  }

  /* Chyba pri skupine prepínačov (nič nie je predvyplnené, takže
     kým hosť nevyberie, formulár sa neodošle). */
  function ukazChybuSkupiny(idChyby, sprava) {
    var chyba = document.getElementById(idChyby);
    if (chyba) { chyba.textContent = sprava; chyba.hidden = false; }
  }

  function zmazChybuSkupiny(idChyby) {
    var chyba = document.getElementById(idChyby);
    if (chyba) { chyba.hidden = true; }
  }

  /* Jedna možnosť prepínača — zámerne bez „checked“: hosť musí
     vybrať sám, nech mu nič neprejde len odklikaním. */
  function volba(nazovPola, hodnota, popis) {
    return '' +
      '<label class="volba">' +
        '<input type="radio" name="' + nazovPola + '" value="' + bezpecne(hodnota) + '">' +
        '<span class="volba__bod" aria-hidden="true"></span>' +
        '<span class="volba__text"><span class="volba__nazov">' + bezpecne(popis) + '</span></span>' +
      '</label>';
  }

  /* ----------------------------------------------------------
     Blok jednej osoby
     ---------------------------------------------------------- */
  function chodyZoznam(m) {
    var chody = m.chody || [];
    if (!chody.length) return '';
    return '<ul class="menu-karta__zoznam">' +
      chody.map(function (c) {
        return '<li>' +
          '<span class="menu-karta__chod">' + bezpecne(c.chod) + '</span>' +
          '<span class="menu-karta__jedlo">' + bezpecne(c.jedlo) + '</span>' +
        '</li>';
      }).join('') +
    '</ul>';
  }

  /* Rozbaľovacie „Zobraziť zloženie“ — používa ho menu pri osobe
     aj detské menu pri dieťati. */
  function zlozenie(id, m, rovno) {
    if (!(m.chody || []).length) return '';
    return '' +
      '<button type="button" class="menu-zlozenie__prepinac' + (rovno ? ' menu-zlozenie__prepinac--rovno' : '') + '" ' +
              'aria-expanded="false" aria-controls="' + id + '">' +
        '<span class="menu-zlozenie__text">Zobraziť zloženie</span>' +
        '<span class="menu-zlozenie__sipka" aria-hidden="true"></span>' +
      '</button>' +
      '<div class="menu-zlozenie' + (rovno ? ' menu-zlozenie--rovno' : '') + '" id="' + id + '" hidden>' +
        chodyZoznam(m) +
        (m.poznamka ? '<p class="menu-karta__poznamka">' + bezpecne(m.poznamka) + '</p>' : '') +
      '</div>';
  }

  function napojZlozenie(koren) {
    koren.querySelectorAll('.menu-zlozenie__prepinac').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var text = btn.querySelector('.menu-zlozenie__text');
      btn.addEventListener('click', function () {
        var otvorene = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!otvorene));
        if (panel) panel.hidden = otvorene;
        if (text) text.textContent = otvorene ? 'Zobraziť zloženie' : 'Skryť zloženie';
      });
    });
  }

  function menuVolby(i) {
    if (!MENU.length) return '';
    return MENU.map(function (m) {
      var idZlozenie = 'zlozenie-' + bezpecne(m.id || m.nazov) + '-' + i;
      return '' +
        '<div class="volba-menu">' +
          '<label class="volba">' +
            '<input type="radio" name="menu-' + i + '" value="' + bezpecne(m.nazov) + '">' +
            '<span class="volba__bod" aria-hidden="true"></span>' +
            '<span class="volba__text">' +
              '<span class="volba__nazov">' + bezpecne(m.nazov) + '</span>' +
              (m.podnazov ? '<span class="volba__podnazov">' + bezpecne(m.podnazov) + '</span>' : '') +
            '</span>' +
          '</label>' +
          zlozenie(idZlozenie, m) +
        '</div>';
    }).join('');
  }

  function pridajOsobu(prva) {
    var i = ++pocitadlo;

    var blok = document.createElement('div');
    blok.className = 'osoba';
    blok.dataset.osoba = String(i);

    blok.innerHTML = '' +
      '<div class="osoba__hlavicka">' +
        '<p class="osoba__cislo">Osoba <span class="osoba__poradie"></span></p>' +
        (prva ? '' : '<button type="button" class="osoba__zmazat">Odobrať ×</button>') +
      '</div>' +

      '<div class="pole">' +
        '<label class="pole__popis" for="meno-' + i + '">Meno a priezvisko&nbsp;<span class="povinne" aria-hidden="true">*</span></label>' +
        '<input class="pole__vstup" type="text" id="meno-' + i + '" name="meno-' + i + '" ' +
               'autocomplete="name" required aria-describedby="meno-chyba-' + i + '">' +
        '<p class="chyba" id="meno-chyba-' + i + '" hidden></p>' +
      '</div>' +

      /* Jediná otázka na účasť. Hodnota „Obrad aj hostina“ zostáva kvôli
         už nasadenej tabuľke (Apps Script) — mení sa len text pre hosťa. */
      '<div class="pole">' +
        '<span class="pole__popis" id="ucast-popis-' + i + '">Prídete na svadbu?&nbsp;<span class="povinne" aria-hidden="true">*</span></span>' +
        '<div class="volby" role="radiogroup" aria-labelledby="ucast-popis-' + i + '" ' +
             'aria-describedby="ucast-chyba-' + i + '">' +
          volba('ucast-' + i, 'Obrad aj hostina', 'Áno, prídem') +
          volba('ucast-' + i, 'Neprídem',         'Bohužiaľ nemôžem prísť') +
        '</div>' +
        '<p class="chyba" id="ucast-chyba-' + i + '" hidden></p>' +
      '</div>' +

      // Menu, alergie a prípitok — len pre toho, kto príde
      '<div class="detaily" data-detaily>' +
        '<div class="detaily__vnutro"><div>' +

          (MENU.length ?
          '<div class="pole">' +
            '<span class="pole__popis" id="menu-popis-' + i + '">Výber menu&nbsp;<span class="povinne" aria-hidden="true">*</span></span>' +
            '<div class="volby" role="radiogroup" aria-labelledby="menu-popis-' + i + '" ' +
                 'aria-describedby="menu-chyba-' + i + '">' +
              menuVolby(i) +
            '</div>' +
            '<p class="chyba" id="menu-chyba-' + i + '" hidden></p>' +
          '</div>' : '') +

          '<div class="pole">' +
            '<label class="pole__popis" for="alergie-' + i + '">Alergie alebo špeciálne stravovanie&nbsp;<span class="volitelne">nepovinné</span></label>' +
            /* Jeden krátky príklad stačí — dlhší sa na úzkom displeji
               oreže uprostred slova. */
            '<input class="pole__vstup" type="text" id="alergie-' + i + '" name="alergie-' + i + '" ' +
                   'placeholder="Napr. bez lepku">' +
          '</div>' +

          '<div class="pole">' +
            '<span class="pole__popis" id="pripitok-popis-' + i + '">Prípitok&nbsp;<span class="povinne" aria-hidden="true">*</span></span>' +
            '<div class="volby volby--vedla" role="radiogroup" aria-labelledby="pripitok-popis-' + i + '" ' +
                 'aria-describedby="pripitok-chyba-' + i + '">' +
              volba('pripitok-' + i, 'Alkoholický',    'Alkoholický') +
              volba('pripitok-' + i, 'Nealkoholický',  'Nealkoholický') +
            '</div>' +
            '<p class="chyba" id="pripitok-chyba-' + i + '" hidden></p>' +
          '</div>' +

        '</div></div>' +
      '</div>';

    osobyObal.appendChild(blok);

    /* Menu, alergie a prípitok sa ukážu len tomu, kto príde. */
    var detaily = blok.querySelector('[data-detaily]');

    function synchronizuj() {
      var zvolene = blok.querySelector('input[name="ucast-' + i + '"]:checked');
      var hostina = !!zvolene && zvolene.value === 'Obrad aj hostina';
      detaily.dataset.skryte = String(!hostina);
      if (zvolene) zmazChybuSkupiny('ucast-chyba-' + i);
      synchronizujSekciuDeti();
    }

    blok.querySelectorAll('input[name="ucast-' + i + '"]')
        .forEach(function (r) { r.addEventListener('change', synchronizuj); });
    synchronizuj();

    /* Rozbaľovanie zloženia menu pri každej voľbe */
    napojZlozenie(blok);

    var zmazat = blok.querySelector('.osoba__zmazat');
    if (zmazat) {
      zmazat.addEventListener('click', function () {
        blok.style.opacity = '0';
        blok.style.transform = 'translateY(-8px)';
        blok.style.transition = 'opacity .25s ease, transform .25s ease';
        setTimeout(function () {
          blok.remove();
          precisluj();
          synchronizujSekciuDeti();
        }, 250);
      });
    }

    var meno = blok.querySelector('#meno-' + i);
    meno.addEventListener('input', function () { if (meno.value.trim()) zmazChybu(meno); });

    precisluj();
    return blok;
  }

  /* Poradové čísla musia sedieť aj po zmazaní osoby zo stredu */
  function precisluj() {
    var bloky = osobyObal.querySelectorAll('.osoba');
    bloky.forEach(function (b, idx) {
      b.querySelector('.osoba__poradie').textContent = String(idx + 1);
    });
  }

  /* ----------------------------------------------------------
     Blok jedného dieťaťa — pýtame sa naň zvlášť, aby sme vedeli
     meno, či chce detské menu a čo preň treba zabezpečiť.
     ---------------------------------------------------------- */
  function pridajDieta() {
    var i = ++pocitadloDeti;

    var blok = document.createElement('div');
    blok.className = 'osoba';
    blok.dataset.dieta = String(i);

    blok.innerHTML = '' +
      '<div class="osoba__hlavicka">' +
        '<p class="osoba__cislo">Dieťa <span class="dieta__poradie"></span></p>' +
        '<button type="button" class="osoba__zmazat">Odobrať ×</button>' +
      '</div>' +

      '<div class="pole">' +
        '<label class="pole__popis" for="dieta-meno-' + i + '">Meno dieťaťa&nbsp;<span class="povinne" aria-hidden="true">*</span></label>' +
        '<input class="pole__vstup" type="text" id="dieta-meno-' + i + '" name="dieta-meno-' + i + '" ' +
               'autocomplete="off" aria-describedby="dieta-meno-chyba-' + i + '">' +
        '<p class="chyba" id="dieta-meno-chyba-' + i + '" hidden></p>' +
      '</div>' +

      /* Na detské menu sa pýtame vždy — celá sekcia „Deti“ sa ukáže len
         vtedy, keď sa ide aj na hostinu. */
      '<div class="pole">' +
        '<span class="pole__popis" id="dieta-menu-popis-' + i + '">Prosíte si preň detské menu?&nbsp;<span class="povinne" aria-hidden="true">*</span></span>' +

        // Zloženie sa píše do config.js (detskeMenu). Kým tam nie je,
        // hosťovi aspoň povieme, že ho ešte doplníme.
        ((DETSKE.chody || []).length
          ? zlozenie('zlozenie-dieta-' + i, DETSKE, true)
          : '<p class="pole__pomoc">Zloženie detského menu doplníme, len čo ho budeme mať.</p>') +

        '<div class="volby volby--vedla" role="radiogroup" aria-labelledby="dieta-menu-popis-' + i + '" ' +
             'aria-describedby="dieta-menu-chyba-' + i + '">' +
          volba('dieta-menu-' + i, 'Áno', 'Áno') +
          volba('dieta-menu-' + i, 'Nie', 'Nie') +
        '</div>' +
        '<p class="chyba" id="dieta-menu-chyba-' + i + '" hidden></p>' +
      '</div>' +

      '<div class="pole">' +
        '<label class="pole__popis" for="dieta-potreby-' + i + '">Čo pre dieťa potrebujete zabezpečiť?&nbsp;<span class="volitelne">nepovinné</span></label>' +
        '<input class="pole__vstup" type="text" id="dieta-potreby-' + i + '" name="dieta-potreby-' + i + '" ' +
               'placeholder="Napr. detská stolička">' +
      '</div>';

    detiObal.appendChild(blok);

    napojZlozenie(blok);

    blok.querySelectorAll('input[name="dieta-menu-' + i + '"]').forEach(function (r) {
      r.addEventListener('change', function () { zmazChybuSkupiny('dieta-menu-chyba-' + i); });
    });

    var menoDieta = blok.querySelector('#dieta-meno-' + i);
    menoDieta.addEventListener('input', function () {
      if (menoDieta.value.trim()) zmazChybu(menoDieta);
    });

    blok.querySelector('.osoba__zmazat').addEventListener('click', function () {
      blok.style.opacity = '0';
      blok.style.transform = 'translateY(-8px)';
      blok.style.transition = 'opacity .25s ease, transform .25s ease';
      setTimeout(function () { blok.remove(); precislujDeti(); }, 250);
    });

    precislujDeti();
    return blok;
  }

  function precislujDeti() {
    detiObal.querySelectorAll('[data-dieta]').forEach(function (b, idx) {
      b.querySelector('.dieta__poradie').textContent = String(idx + 1);
    });
  }

  /* Pýtať sa na deti má zmysel, až keď aspoň jeden hosť potvrdí, že príde aj
     na hostinu — vtedy sa pre deti rieši jedlo, stolička a miesto pri stole.
     Na samotnom obrade je to jedno, tam sa deti nijako nezabezpečujú. */
  function niektoNaHostinu() {
    var hostina = false;
    osobyObal.querySelectorAll('.osoba').forEach(function (b) {
      var zvolene = b.querySelector('input[name="ucast-' + b.dataset.osoba + '"]:checked');
      if (zvolene && zvolene.value === 'Obrad aj hostina') hostina = true;
    });
    return hostina;
  }

  function synchronizujSekciuDeti() {
    var aktivna = niektoNaHostinu();

    detiSekcia.dataset.skryte = String(!aktivna);
    detiSekcia.inert = !aktivna;              // zo skrytej sekcie sa nedá vytabovať
    detiSekcia.setAttribute('aria-hidden', String(!aktivna));

    /* Skrytá sekcia nesmie držať staré odpovede — inak by sa odoslali
       deti aj v prípade, že hosť medzitým prepol na „Neprídem“. */
    if (!aktivna) {
      formular.querySelectorAll('input[name="sDetmi"]')
              .forEach(function (r) { r.checked = false; });
      zmazChybuSkupiny('deti-chyba');
      synchronizujDeti();
    }
  }

  /* Otázka „Prídete aj s deťmi?“ — pri „Áno“ musí byť aspoň jedno dieťa */
  function synchronizujDeti() {
    var zvolene = formular.querySelector('input[name="sDetmi"]:checked');
    var sDetmi = !!zvolene && zvolene.value === 'Áno';

    detiDetaily.dataset.skryte = String(!sDetmi);

    if (sDetmi && !detiObal.querySelector('[data-dieta]')) pridajDieta();
    if (zvolene) zmazChybuSkupiny('deti-chyba');
  }

  /* ----------------------------------------------------------
     Zber údajov
     ---------------------------------------------------------- */
  /* Značka jedného vyplnenia formulára. Posiela sa spolu s údajmi a skript
     podľa nej pozná, že ten istý formulár už zapísal.

     Je to poistka na prípad, keď potvrdenie do tabuľky dôjde, ale odpoveď
     sa cestou stratí — hosťovi to vyzerá ako chyba, klikne znova a rodina
     by v tabuľke skončila dvakrát. Značka sa mení až po úspešnom odoslaní,
     takže všetky opakované pokusy o to isté potvrdenie nesú tú istú. */
  var znackaOdoslania = null;

  function dajZnackuOdoslania() {
    if (!znackaOdoslania) {
      try {
        znackaOdoslania = window.crypto.randomUUID().slice(0, 8);
      } catch (e) {
        znackaOdoslania = String(Date.now()).slice(-6) +
                          Math.random().toString(36).slice(2, 6);
      }
    }
    return znackaOdoslania;
  }

  function zozbieraj() {
    var osoby = [];

    osobyObal.querySelectorAll('.osoba').forEach(function (b) {
      var i = b.dataset.osoba;
      var zvolene = b.querySelector('input[name="ucast-' + i + '"]:checked');
      var odpoved = zvolene ? zvolene.value : '';

      /* Kto príde, príde na obrad aj hostinu — možnosť „iba obrad“ už nie je.
         Pole „hostina“ sa posiela už len kvôli staršej verzii skriptu
         v tabuľke; aktuálny skript ho ignoruje. */
      var pride = odpoved === 'Obrad aj hostina';

      var menuZvolene = b.querySelector('input[name="menu-' + i + '"]:checked');
      var pripitok = b.querySelector('input[name="pripitok-' + i + '"]:checked');
      var alergie = b.querySelector('#alergie-' + i);

      osoby.push({
        meno: b.querySelector('#meno-' + i).value.trim(),
        ucast: pride ? 'Prídem' : 'Neprídem',
        hostina: pride ? 'Áno' : '',
        menu: pride && menuZvolene ? menuZvolene.value : '',
        alergie: pride && alergie ? alergie.value.trim() : '',
        pripitok: pride && pripitok ? pripitok.value : ''
      });
    });

    var deti = [];
    var sDetmiEl = formular.querySelector('input[name="sDetmi"]:checked');
    var sDetmi = sDetmiEl && sDetmiEl.value === 'Áno';

    if (sDetmi) {
      detiObal.querySelectorAll('[data-dieta]').forEach(function (b) {
        var i = b.dataset.dieta;
        var detskeMenu = b.querySelector('input[name="dieta-menu-' + i + '"]:checked');

        deti.push({
          meno: b.querySelector('#dieta-meno-' + i).value.trim(),
          detskeMenu: detskeMenu ? detskeMenu.value : '',
          potreby: b.querySelector('#dieta-potreby-' + i).value.trim()
        });
      });
    }

    return {
      odoslane: new Date().toISOString(),
      idOdoslania: dajZnackuOdoslania(),
      odkaz: document.getElementById('odkaz').value.trim(),
      sDetmi: sDetmiEl ? sDetmiEl.value : '',
      osoby: osoby,
      deti: deti
    };
  }

  /* ----------------------------------------------------------
     Kontrola
     ---------------------------------------------------------- */
  function skontroluj() {
    var chyby = [];
    var prvaChyba = null;

    /* Nič nie je predvyplnené, takže kontrolujeme aj to, či hosť
       vôbec vybral — bez odpovede sa formulár neodošle. */
    function skupina(vybrane, idChyby, sprava, prvyPrepinac) {
      if (vybrane) { zmazChybuSkupiny(idChyby); return true; }
      ukazChybuSkupiny(idChyby, sprava);
      chyby.push(idChyby);
      if (!prvaChyba) prvaChyba = prvyPrepinac;
      return false;
    }

    osobyObal.querySelectorAll('.osoba').forEach(function (b) {
      var i = b.dataset.osoba;
      var meno = b.querySelector('#meno-' + i);

      if (!meno.value.trim()) {
        ukazChybu(meno, 'Prosíme, doplňte meno.');
        chyby.push('meno');
        if (!prvaChyba) prvaChyba = meno;
      } else {
        zmazChybu(meno);
      }

      var zvolene = b.querySelector('input[name="ucast-' + i + '"]:checked');
      skupina(zvolene, 'ucast-chyba-' + i, 'Prosíme, vyberte jednu z možností.',
              b.querySelector('input[name="ucast-' + i + '"]'));

      if (zvolene && zvolene.value === 'Obrad aj hostina') {
        if (MENU.length) {
          skupina(b.querySelector('input[name="menu-' + i + '"]:checked'),
                  'menu-chyba-' + i, 'Prosíme, vyberte menu.',
                  b.querySelector('input[name="menu-' + i + '"]'));
        }
        skupina(b.querySelector('input[name="pripitok-' + i + '"]:checked'),
                'pripitok-chyba-' + i, 'Prosíme, vyberte prípitok.',
                b.querySelector('input[name="pripitok-' + i + '"]'));
      }
    });

    /* Deti — kontrolujeme len vtedy, keď je sekcia vôbec zobrazená,
       teda keď aspoň jeden hosť ide aj na hostinu. Inak by sme pýtali
       odpoveď na otázku, ktorú hosť ani nevidí. */
    if (niektoNaHostinu()) {
      var sDetmiEl = formular.querySelector('input[name="sDetmi"]:checked');
      skupina(sDetmiEl, 'deti-chyba', 'Prosíme, vyberte jednu z možností.',
              formular.querySelector('input[name="sDetmi"]'));

      if (sDetmiEl && sDetmiEl.value === 'Áno') {
        detiObal.querySelectorAll('[data-dieta]').forEach(function (b) {
          var i = b.dataset.dieta;
          var meno = b.querySelector('#dieta-meno-' + i);

          if (!meno.value.trim()) {
            ukazChybu(meno, 'Prosíme, doplňte meno dieťaťa.');
            chyby.push('dieta-meno');
            if (!prvaChyba) prvaChyba = meno;
          } else {
            zmazChybu(meno);
          }

          skupina(b.querySelector('input[name="dieta-menu-' + i + '"]:checked'),
                  'dieta-menu-chyba-' + i, 'Prosíme, vyberte jednu z možností.',
                  b.querySelector('input[name="dieta-menu-' + i + '"]'));
        });
      }
    }

    return { ok: chyby.length === 0, prvaChyba: prvaChyba };
  }

  /* ----------------------------------------------------------
     Odoslanie
     ---------------------------------------------------------- */
  function zhrnRiadok(popis, hodnota) {
    return '<div class="zhrnutie__riadok">' +
      '<dt>' + bezpecne(popis) + '</dt>' +
      '<dd>' + bezpecne(hodnota) + '</dd>' +
    '</div>';
  }

  /* Prehľad toho, čo hosť práve odoslal — nech si vie skontrolovať, či sedí. */
  function vykresliZhrnutie(udaje) {
    var zhrn = document.getElementById('zhrnutie');
    if (!zhrn) return;

    var osoby = udaje.osoby.map(function (o) {
      var pride = o.ucast === 'Prídem';

      var riadky = '';
      if (pride) {
        if (o.menu)     riadky += zhrnRiadok('Menu', o.menu);
        if (o.alergie)  riadky += zhrnRiadok('Alergie', o.alergie);
        if (o.pripitok) riadky += zhrnRiadok('Prípitok', o.pripitok);
      }

      return '' +
        '<li class="zhrnutie__osoba' + (pride ? '' : ' zhrnutie__osoba--nepride') + '">' +
          '<div class="zhrnutie__hlava">' +
            '<span class="zhrnutie__meno">' + bezpecne(o.meno) + '</span>' +
            '<span class="zhrnutie__odznak' + (pride ? '' : ' zhrnutie__odznak--nie') + '">' +
              (pride ? 'Príde' : 'Nepríde') +
            '</span>' +
          '</div>' +
          (riadky ? '<dl class="zhrnutie__detaily">' + riadky + '</dl>' : '') +
        '</li>';
    }).join('');

    var deti = (udaje.deti || []).map(function (d) {
      var riadky = '';
      if (d.detskeMenu) riadky += zhrnRiadok('Detské menu', d.detskeMenu);
      if (d.potreby)    riadky += zhrnRiadok('Potrebujeme zabezpečiť', d.potreby);

      return '' +
        '<li class="zhrnutie__osoba">' +
          '<div class="zhrnutie__hlava">' +
            '<span class="zhrnutie__meno">' + bezpecne(d.meno) + '</span>' +
            '<span class="zhrnutie__odznak">Dieťa</span>' +
          '</div>' +
          (riadky ? '<dl class="zhrnutie__detaily">' + riadky + '</dl>' : '') +
        '</li>';
    }).join('');

    var pata = '';
    if (udaje.odkaz) pata += zhrnRiadok('Odkaz', udaje.odkaz);

    zhrn.innerHTML = '' +
      '<h3 class="zhrnutie__titul">Čo ste nám poslali</h3>' +
      '<ul class="zhrnutie__osoby">' + osoby + deti + '</ul>' +
      (pata ? '<dl class="zhrnutie__spolu">' + pata + '</dl>' : '');

    zhrn.hidden = false;
  }

  function ukazHotovo(udaje) {
    formular.hidden = true;

    /* V skúšobnom režime upozornenie NEskrývame — inak by tu stálo
       „potvrdenie sme dostali“, hoci sa nikam nič neuložilo. Iba mu
       zmeníme text na minulý čas. */
    var skusobnyBox = document.getElementById('skusobny');
    if (skusobnyBox) {
      if (skusobny) {
        skusobnyBox.innerHTML = '<strong>Skúšobný režim — nič sa neodoslalo.</strong> ' +
          'Nižšie vidíte iba to, aké údaje by odišli, keby bol formulár napojený ' +
          'na tabuľku. Takto to uvidí aj hosť.';
      } else {
        skusobnyBox.hidden = true;
      }
    }

    // Deti sú hostia ako každý iný — počítame ich tiež
    var pocet = udaje.osoby.filter(function (o) { return o.ucast === 'Prídem'; }).length +
                (udaje.deti || []).length;
    var text = document.getElementById('hotovoText');

    if (pocet === 0) {
      text.textContent = 'Mrzí nás, že to nevyjde. Ďakujeme, že ste nám dali vedieť.';
    } else if (pocet === 1) {
      text.textContent = 'Vaše potvrdenie sme dostali. Tešíme sa na Vás 10. septembra!';
    } else {
      // slovenčina: 2–4 osoby, 5 a viac osôb
      var tvar = pocet < 5 ? 'osoby' : 'osôb';
      text.textContent = 'Máme to — potvrdili ste ' + pocet + ' ' + tvar +
                         '. Tešíme sa na Vás 10. septembra!';
    }

    vykresliZhrnutie(udaje);

    hotovo.hidden = false;
    hotovo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  formular.addEventListener('submit', function (e) {
    e.preventDefault();
    chybaBox.hidden = true;

    var kontrola = skontroluj();
    if (!kontrola.ok) {
      chybaBox.textContent = 'Skontrolujte prosím vyznačené políčka.';
      chybaBox.hidden = false;
      if (kontrola.prvaChyba) {
        kontrola.prvaChyba.scrollIntoView({ behavior: 'smooth', block: 'center' });
        kontrola.prvaChyba.focus({ preventScroll: true });
      }
      return;
    }

    var udaje = zozbieraj();

    if (skusobny) {
      ukazHotovo(udaje);
      return;
    }

    odoslatBtn.disabled = true;
    odoslatBtn.querySelector('span').textContent = 'Odosielame…';

    /* Demo režim — nikam nevoláme. Krátka pauza je tu naschvál: bez nej
       by potvrdenie preblislo okamžite a nebolo by vidieť stav
       „Odosielame…“, ktorý hosť v ostrej verzii naozaj uvidí. */
    if (demo) {
      setTimeout(function () {
        znackaOdoslania = null;
        ukazHotovo(udaje);
      }, 900);
      return;
    }

    /* Poistka proti nekonečnému čakaniu. Skript si na zápis berie zámok
       a čaká naň až 25 sekúnd, takže tu musí byť čas výrazne dlhší —
       inak by sme prerušili odoslanie, ktoré ešte len stojí vo fronte.
       Keď spojenie zamrzne, hosť sa aspoň dozvie, že sa nič nedeje. */
    var prerus = null;
    var casovac = null;

    try {
      prerus = new AbortController();
      casovac = setTimeout(function () { prerus.abort(); }, 45000);
    } catch (e) { /* starší prehliadač — pôjde to bez prerušenia */ }

    /* Telo posielame ako obyčajný reťazec a bez vlastných hlavičiek —
       prehliadač to pošle ako text/plain, takže odpadá predletová
       kontrola (preflight), ktorú Apps Script nezvláda. */
    fetch(CFG.rsvpEndpoint, {
      method: 'POST',
      body: JSON.stringify(udaje),
      signal: prerus ? prerus.signal : undefined
    })
      /* Odpoveď čítame ako text a rozbaľujeme sami.
         Keď sa rozbaliť nedá, je to CHYBA — nie úspech. Apps Script
         totiž pri preťažení či zle nasadenom skripte vracia HTML stránku,
         a to často so stavom 200. Keby sme takú odpoveď prehltli, hosť by
         videl „Máme to“ a v tabuľke by nebolo nič. */
      .then(function (r) {
        return r.text().then(function (telo) {
          try {
            return JSON.parse(telo);
          } catch (e) {
            throw new Error('Server odpovedal nečakane (' + r.status + ').');
          }
        });
      })
      .then(function (odpoved) {
        if (!odpoved || odpoved.ok !== true) {
          throw new Error(odpoved && odpoved.chyba || 'Neznáma chyba');
        }
        if (casovac) clearTimeout(casovac);
        /* Zapísané — ďalšie vyplnenie formulára v tomto okne (napr. druhá
           rodina na jednom mobile) už dostane vlastnú značku. */
        znackaOdoslania = null;
        ukazHotovo(udaje);
      })
      .catch(function (err) {
        if (casovac) clearTimeout(casovac);
        odoslatBtn.disabled = false;
        odoslatBtn.querySelector('span').textContent = 'Odoslať potvrdenie';
        chybaBox.innerHTML = 'Odoslanie sa nepodarilo. Skúste to prosím ešte raz — ' +
          'a ak to nepôjde ani na druhýkrát, napíšte nám a zapíšeme Vás ručne.';
        chybaBox.hidden = false;
        chybaBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (window.console) console.error('RSVP:', err);
      });
  });

  pridatBtn.addEventListener('click', function () {
    var novy = pridajOsobu(false);
    novy.querySelector('input[type="text"]').focus();
  });

  formular.querySelectorAll('input[name="sDetmi"]').forEach(function (r) {
    r.addEventListener('change', synchronizujDeti);
  });

  pridatDietaBtn.addEventListener('click', function () {
    var novy = pridajDieta();
    novy.querySelector('input[type="text"]').focus();
  });

  /* Prvá osoba je tam hneď, deti sa ukážu až po odpovedi „Áno“ */
  pridajOsobu(true);
  synchronizujDeti();

})();
