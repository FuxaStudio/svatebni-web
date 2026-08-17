/* ============================================================
   Miška & Kubo — správanie hlavnej stránky
   ============================================================ */
(function () {
  'use strict';

  var jemnyRezim = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     Navigácia — prilepenie, mobilné menu, aktívna sekcia
     ---------------------------------------------------------- */
  var nav = document.getElementById('nav');
  var hamburger = document.getElementById('hamburger');
  var odkazy = document.getElementById('navOdkazy');
  var hero = document.getElementById('hero');

  var plavak = document.getElementById('plavak');

  if (nav && hero) {
    // Nav zosvetlí, keď hero odíde z obrazu; zároveň pustíme plávajúce CTA,
    // aby cez hero neprekrývalo mená a dátum.
    var straz = new IntersectionObserver(function (zaznamy) {
      var mimoHero = !zaznamy[0].isIntersecting;
      nav.classList.toggle('nav--prilepena', mimoHero);
      if (plavak) plavak.classList.toggle('plavak--vidno', mimoHero);
    }, { rootMargin: '-88% 0px 0px 0px' });
    straz.observe(hero);
  }

  // Keď je na obrazovke veľká RSVP výzva, plávajúce tlačidlo schováme —
  // dve rovnaké CTA vedľa seba pôsobia otravne.
  var vyzva = document.getElementById('rsvp');

  if (plavak && vyzva && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (zaznamy) {
      plavak.classList.toggle('plavak--ticho', zaznamy[0].isIntersecting);
    }, { threshold: 0.2 }).observe(vyzva);
  }

  function zavriMenu() {
    if (!odkazy) return;
    odkazy.removeAttribute('data-otvorene');
    nav.removeAttribute('data-menu');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (hamburger && odkazy) {
    hamburger.addEventListener('click', function () {
      var otvorene = odkazy.getAttribute('data-otvorene') === 'true';
      if (otvorene) {
        zavriMenu();
      } else {
        odkazy.setAttribute('data-otvorene', 'true');
        nav.setAttribute('data-menu', 'true');
        hamburger.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      }
    });

    odkazy.addEventListener('click', function (e) {
      if (e.target.closest('a')) zavriMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') zavriMenu();
    });
  }

  // Zvýraznenie odkazu na práve čítanú sekciu
  var sekcie = Array.prototype.slice.call(
    document.querySelectorAll('main section[id], header[id]')
  );
  var navOdkazy = Array.prototype.slice.call(document.querySelectorAll('.nav__odkaz'));

  if (sekcie.length && navOdkazy.length && 'IntersectionObserver' in window) {
    var sledovac = new IntersectionObserver(function (zaznamy) {
      zaznamy.forEach(function (z) {
        if (!z.isIntersecting) return;
        navOdkazy.forEach(function (a) {
          var trafene = a.getAttribute('href') === '#' + z.target.id;
          if (trafene) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sekcie.forEach(function (s) { sledovac.observe(s); });
  }

  /* ----------------------------------------------------------
     Odhaľovanie pri scrollovaní
     ---------------------------------------------------------- */
  var odhalitelne = document.querySelectorAll('[data-odhal]');

  if (jemnyRezim || !('IntersectionObserver' in window)) {
    odhalitelne.forEach(function (el) { el.classList.add('je-viditelny'); });
  } else {
    var odhalovac = new IntersectionObserver(function (zaznamy, self) {
      zaznamy.forEach(function (z) {
        if (!z.isIntersecting) return;
        z.target.classList.add('je-viditelny');
        self.unobserve(z.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    odhalitelne.forEach(function (el) { odhalovac.observe(el); });
  }

  /* ----------------------------------------------------------
     Akordeón „Dobré vedieť“
     ---------------------------------------------------------- */
  document.querySelectorAll('.polozka__tlacidlo').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var otvorene = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!otvorene));
    });
  });

  /* ----------------------------------------------------------
     FOTOALBUM — QR kód vedie na stránku album.html

     Adresa sa skladá z toho, odkiaľ je práve otvorená hlavná
     stránka, takže po nasadení na doménu je kód rovno správny
     a nikde sa nič neprepisuje. Kreslí sa až v prehliadači —
     obrázok pripravený dopredu by po presune webu zostal starý.

     Kód nevedie priamo na Apps Script zámerne: adresu skriptu
     Google prihláseným návštevníkom prepisuje na tvar viazaný
     na ich účet (/macros/u/1/s/…) a na mobile to často skončí
     chybou „súbor momentálne nelze otevřít“.
     ---------------------------------------------------------- */
  var albumBlok = document.getElementById('albumQr');
  var albumAdresa = '';

  /* Bez adresy skriptu by stránka albumu nemala kam nahrávať,
     takže QR kód ukážeme, až keď je nastavená. Výnimkou je demo režim —
     tam album.html funguje tiež, len je nahrávanie simulované, a QR kód
     je jedna z vecí, ktoré má ukážka ukázať. */
  if (window.SVADBA && (window.SVADBA.demo === true ||
      String(window.SVADBA.albumEndpoint || '').trim())) {
    albumAdresa = new URL('album.html', window.location.href).href;
  }

  if (albumBlok && albumAdresa && typeof window.qrcode === 'function') {
    var albumOdkaz = albumBlok.querySelector('[data-album-odkaz]');
    var ramik = albumBlok.querySelector('[data-album-ramik]');

    /* Úroveň opravy chýb „Q“ znesie aj tlač na kartičku a šero v sále —
       kód sa prečíta, aj keď je časť zašpinená alebo prekrytá. */
    var kod = window.qrcode(0, 'Q');
    kod.addData(albumAdresa);
    kod.make();

    if (ramik) {
      ramik.innerHTML = qrSvg(kod, 'QR kód — nahranie fotiek do svadobného albumu');
    }

    if (albumOdkaz) {
      albumOdkaz.href = albumAdresa;
      albumOdkaz.target = '_blank';
      albumOdkaz.rel = 'noopener';
      albumOdkaz.removeAttribute('data-priprava');
      albumOdkaz.removeAttribute('aria-disabled');
      albumOdkaz.removeAttribute('title');
    }
  }

  /* Poskladá QR ako SVG. */
  function qrSvg(kod, popis) {
    var pocet = kod.getModuleCount();
    var okraj = 4;                       // tichá zóna, norma žiada aspoň 4 moduly
    var strana = pocet + okraj * 2;
    var cesta = '';

    for (var r = 0; r < pocet; r++) {
      for (var c = 0; c < pocet; c++) {
        if (kod.isDark(r, c)) {
          cesta += 'M' + (c + okraj) + ' ' + (r + okraj) + 'h1v1h-1z';
        }
      }
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" class="qr__kod" ' +
           'viewBox="0 0 ' + strana + ' ' + strana + '" ' +
           'shape-rendering="crispEdges" role="img" aria-label="' + popis + '">' +
           '<title>' + popis + '</title>' +
           '<rect width="' + strana + '" height="' + strana + '" fill="#FFFFFF"/>' +
           '<path d="' + cesta + '" fill="currentColor"/>' +
           '</svg>';
  }

  // Odkazy „pripravujeme“ zatiaľ nikam nevedú — kým doplníme cieľ,
  // klik nemá odscrollovať na začiatok stránky.
  document.querySelectorAll('[data-priprava]').forEach(function (odkaz) {
    odkaz.addEventListener('click', function (e) { e.preventDefault(); });
  });

  /* ----------------------------------------------------------
     MENU — karty „Strava a prípitok“ sa stavajú z config.js,
     z toho istého poľa `menu`, ktoré používa aj RSVP formulár.
     ---------------------------------------------------------- */
  var menuObal = document.getElementById('menuKarty');
  var menuData = window.SVADBA && window.SVADBA.menu;

  if (menuObal && menuData && menuData.length) {
    menuData.forEach(function (m, index) {
      var karta = document.createElement('div');
      karta.className = 'menu-karta';

      var stitok = document.createElement('p');
      stitok.className = 'menu-karta__stitok';
      stitok.textContent = m.nazov;
      karta.appendChild(stitok);

      // Nepovinný krátky popis (napr. „Klasické mäsové")
      if (m.podnazov) {
        var podnazov = document.createElement('p');
        podnazov.className = 'menu-karta__podnazov';
        podnazov.textContent = m.podnazov;
        karta.appendChild(podnazov);
      }

      var chody = m.chody || [];

      // Zloženie je na stránke rovno otvorené — hostia naň nemusia klikať.
      if (chody.length) {
        var panel = document.createElement('div');
        panel.className = 'menu-zlozenie menu-zlozenie--otvorene';

        var zoznam = document.createElement('ul');
        zoznam.className = 'menu-karta__zoznam';

        chody.forEach(function (c) {
          var li = document.createElement('li');

          var chod = document.createElement('span');
          chod.className = 'menu-karta__chod';
          chod.textContent = c.chod;

          var jedlo = document.createElement('span');
          jedlo.className = 'menu-karta__jedlo';
          jedlo.textContent = c.jedlo;

          li.appendChild(chod);
          li.appendChild(jedlo);
          zoznam.appendChild(li);
        });

        panel.appendChild(zoznam);
        karta.appendChild(panel);
      }

      // Nepovinná drobná poznámka pod zložením (napr. „* vhodné aj pre vegánov")
      if (m.poznamka) {
        var poznamka = document.createElement('p');
        poznamka.className = 'menu-karta__poznamka';
        poznamka.textContent = m.poznamka;
        karta.appendChild(poznamka);
      }

      menuObal.appendChild(karta);
    });
  }

  /* ----------------------------------------------------------
     HARMONOGRAM — časová os sa stavia z config.js

     Kým sa nevykreslí, v obale ostáva statická veta „Ešte na ňom
     pracujeme“. Ak sú dáta prázdne, necháme ju tam — prázdna
     sekcia by vyzerala ako chyba.
     ---------------------------------------------------------- */
  var osaObal = document.getElementById('harmonogramOsa');
  var body = window.SVADBA && window.SVADBA.harmonogram;

  if (osaObal && body && body.length) {
    var zoznam = document.createElement('ol');
    zoznam.className = 'osa';

    body.forEach(function (bod) {
      var polozka = document.createElement('li');
      polozka.className = 'osa__bod';

      // Bod bez času (gratulácie, presun) — miesto po čase zostane prázdne
      var cas = document.createElement('time');
      cas.className = 'osa__cas';
      cas.textContent = bod.cas || '';

      var znak = document.createElement('span');
      znak.className = 'osa__znak';
      znak.setAttribute('aria-hidden', 'true');

      var telo = document.createElement('div');
      telo.className = 'osa__telo';

      var nazov = document.createElement('h3');
      nazov.className = 'osa__nazov';
      nazov.textContent = bod.nazov;
      telo.appendChild(nazov);

      // Prázdny popis nemá robiť prázdny odstavec
      if (bod.popis) {
        var popis = document.createElement('p');
        popis.className = 'osa__popis';
        popis.textContent = bod.popis;
        telo.appendChild(popis);
      }

      // Nepovinný odkaz na mapu — prepne cieľ (obrad/hostina).
      // Handler naň navesíme nižšie, v bloku mapy.
      if (bod.cielMapy) {
        var mapaOdkaz = document.createElement('a');
        mapaOdkaz.className = 'mapa-odkaz osa__mapa';
        mapaOdkaz.href = '#mapa-kotva';
        mapaOdkaz.setAttribute('data-ciel-mapa', bod.cielMapy);
        mapaOdkaz.setAttribute('aria-label', 'Zobraziť na mape: ' + bod.nazov);
        mapaOdkaz.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M20 10c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 0 1 16 0Z"/>' +
          '<circle cx="12" cy="10" r="2.6"/></svg>';
        mapaOdkaz.appendChild(document.createTextNode('Zobraziť na mape'));
        telo.appendChild(mapaOdkaz);
      }

      polozka.appendChild(cas);
      polozka.appendChild(znak);
      polozka.appendChild(telo);
      zoznam.appendChild(polozka);
    });

    // Prázdny bod na konci — drží miesto pre linku, ktorá sa stráca.
    var koniec = document.createElement('li');
    koniec.className = 'osa__koniec';
    koniec.setAttribute('aria-hidden', 'true');
    zoznam.appendChild(koniec);

    osaObal.innerHTML = '';
    osaObal.appendChild(zoznam);
  }

  /* ----------------------------------------------------------
     MAPA
     ---------------------------------------------------------- */
  var mapaEl = document.getElementById('mapa');

  if (mapaEl && window.L && window.SVADBA) {
    var CFG = window.SVADBA;

    var mapa = L.map(mapaEl, {
      scrollWheelZoom: false,   // aby scrollovanie stránky neuviazlo v mape
      zoomControl: true
    }).setView(CFG.mapa.obrad.stred, CFG.mapa.obrad.zoom);

    // Podklad mapy = OFICIÁLNE Google Maps cez doplnok GoogleMutant.
    // Vlastný štýl skryje podniky a ikonky ("veci okolo") — nechá len
    // ulice a názvy. Celá nadstavba (značky, trasa, legenda, prepínač)
    // ostáva na Leaflete, nezmenená.
    var googleStyl = [
      { featureType: 'poi', stylers: [{ visibility: 'off' }] },        // podniky, múzeá, školy, parky-ikonky
      { featureType: 'transit', stylers: [{ visibility: 'off' }] }     // zastávky MHD a pod.
    ];

    function pridajGooglePodklad() {
      L.gridLayer.googleMutant({
        type: 'roadmap',
        maxZoom: 20,
        styles: googleStyl
      }).addTo(mapa);
    }

    // Záložná vrstva, ak by Google kľúč chýbal alebo zlyhal — mapa tak
    // nikdy neostane prázdna.
    //
    // Zámerne je to CARTO „Voyager“, nie svetlý „light_all“: light_all je
    // takmer biely a po teplom filtri (viď .leaflet-tile-pane v sekcie.css,
    // ladený na sýtejšie dlaždice Googlu) z neho zostane bledá plocha,
    // na ktorej nie sú vidieť ulice. Voyager má farebné cesty, zeleň aj
    // vodu, takže filter znesie a mapa vyzerá ako mapa.
    function pridajZaloznyPodklad() {
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 20,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      }).addTo(mapa);

      // Podľa tejto značky si CSS dotiahne filter — dlaždice CARTO znesú
      // iné pretónovanie než Google.
      mapaEl.classList.add('mapa--zaloha');
    }

    if (CFG.mapaApiKey && window.L && L.gridLayer && L.gridLayer.googleMutant) {
      if (window.google && window.google.maps) {
        pridajGooglePodklad();
      } else {
        // Google API načítame dynamicky, s kľúčom z config.js.
        window.__svadbaGoogleReady = function () {
          try { pridajGooglePodklad(); } catch (e) { pridajZaloznyPodklad(); }
        };
        var gs = document.createElement('script');
        gs.async = true;
        gs.src = 'https://maps.googleapis.com/maps/api/js?key=' +
          encodeURIComponent(CFG.mapaApiKey) + '&callback=__svadbaGoogleReady&loading=async';
        gs.onerror = pridajZaloznyPodklad;
        document.head.appendChild(gs);
      }
    } else {
      pridajZaloznyPodklad();
    }

    // Klik do mapy povolí koliesko, opustenie ho zase vypne
    mapa.on('click', function () { mapa.scrollWheelZoom.enable(); });
    mapa.on('mouseout', function () { mapa.scrollWheelZoom.disable(); });

    function spravPin(bod) {
      return L.divIcon({
        className: '',
        html: '<div class="pin pin--' + bod.typ + '"><span>' + bod.ikona + '</span></div>',
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -34]
      });
    }

    var vrstvy = {};

    Object.keys(CFG.mapa).forEach(function (kluc) {
      var skupina = L.layerGroup();
      CFG.mapa[kluc].body.forEach(function (bod) {
        L.marker(bod.poz, { icon: spravPin(bod), title: bod.nazov })
          .bindPopup(
            '<span class="pop-typ">' + (bod.typ === 'miesto' ? 'Miesto' : 'Parkovanie') + '</span>' +
            '<b>' + bod.nazov + '</b><br>' + bod.popis +
            '<br><a href="https://www.google.com/maps/search/?api=1&query=' + bod.poz[0] + ',' + bod.poz[1] +
            '" target="_blank" rel="noopener">Otvoriť v Google Maps ↗</a>'
          )
          .addTo(skupina);
      });
      vrstvy[kluc] = skupina;
    });

    // Pešia trasa medzi kaplnkou a Starou Manufaktúrou (v ukážke približná)
    var trasa = L.polyline(CFG.trasaPeso, {
      color: '#96572D',
      weight: 3,
      opacity: .75,
      dashArray: '2 7',
      lineCap: 'round'
    });

    var aktivna = null;

    function prepni(ciel) {
      if (aktivna) mapa.removeLayer(vrstvy[aktivna]);
      aktivna = ciel;
      vrstvy[ciel].addTo(mapa);

      // Trasu ukazujeme len pri hostine — tam dáva zmysel
      if (ciel === 'hostina') trasa.addTo(mapa);
      else if (mapa.hasLayer(trasa)) mapa.removeLayer(trasa);

      mapa.flyTo(CFG.mapa[ciel].stred, CFG.mapa[ciel].zoom, {
        duration: jemnyRezim ? 0 : 1.1
      });
    }

    prepni('obrad');

    document.querySelectorAll('.prep__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.prep__btn').forEach(function (b) {
          b.setAttribute('aria-selected', String(b === btn));
        });
        prepni(btn.dataset.ciel);
      });
    });

    // Odkazy „Zobraziť na mape“ z kariet Obrad/Hostina.
    // Odkaz vedie na #mapa-kotva (prepínač + mapa na konci sekcie Doprava),
    // klik navyše prepne mapu na správny cieľ aj s prepínačom.
    function nastavCiel(ciel) {
      if (!vrstvy[ciel]) return;
      document.querySelectorAll('.prep__btn').forEach(function (b) {
        b.setAttribute('aria-selected', String(b.dataset.ciel === ciel));
      });
      prepni(ciel);
    }

    document.querySelectorAll('[data-ciel-mapa]').forEach(function (odkaz) {
      odkaz.addEventListener('click', function () {
        nastavCiel(odkaz.dataset.cielMapa);
      });
    });

    // Mapa sa kreslí až keď je viditeľná — inak by mala zlé rozmery
    if ('IntersectionObserver' in window) {
      var mapaStraz = new IntersectionObserver(function (z, self) {
        if (z[0].isIntersecting) { mapa.invalidateSize(); self.disconnect(); }
      });
      mapaStraz.observe(mapaEl);
    }
  }

})();
