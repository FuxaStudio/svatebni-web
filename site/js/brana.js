/* ============================================================
   BRÁNA — vstup na heslo
   Stránka sa hosťovi otvorí až po zadaní hesla z js/config.js.

   Ako to funguje:
   1. Tento súbor beží v hlavičke stránky, teda ešte predtým, než
      prehliadač vykreslí obsah. Ak návštevník ešte nezadal heslo,
      dá na stránku značku „zamknute“ — obsah sa vôbec nezobrazí
      a ani na okamih neprebliskne.
   2. Po správnom hesle sa značka odoberie, brána sa jemne rozplynie
      a stránka sa objaví. Zároveň si prehliadač zapamätá, že tento
      človek už heslo zadal, takže sa ho nabudúce nepýtame.

   ⚠️  Toto je zámok na dvere, nie trezor. Web je statický, takže
   heslo sa overuje priamo v prehliadači a niekto, kto vie čítať
   zdrojový kód stránky, si ho vie nájsť. Proti náhodnému
   návštevníkovi, ktorý na doménu natrafí, to stačí; ako ochranu
   naozaj citlivých údajov to brať netreba.
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.SVADBA || {};
  var heslo = String(CFG.heslo == null ? '' : CFG.heslo).trim();

  /* Prázdne heslo v config.js = brána je vypnutá a web je verejný. */
  if (!heslo) return;

  var KLUC = 'svadba-brana';

  /* Krátky odtlačok hesla. Do pamäte prehliadača tak neukladáme
     heslo samotné — a keď ho v config.js zmeníte, starý odtlačok
     prestane sedieť a hostia zadajú nové heslo. */
  function odtlacok(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    return 'v1-' + h.toString(36);
  }

  function normalizuj(text) {
    return String(text).trim().toLowerCase();
  }

  /* Text vkladáme cez textContent, nie innerHTML — heslo je z config.js
     a nemá sa nikdy vykladať ako značky. */
  function prvok(znacka, trieda, text) {
    var el = document.createElement(znacka);
    el.className = trieda;
    el.textContent = text;
    return el;
  }

  var spravny = odtlacok(normalizuj(heslo));

  /* Niektoré prehliadače (napr. súkromné okno) pamäť zakazujú —
     v takom prípade brána funguje ďalej, len sa spýta pri každej
     návšteve. Preto je všetko v try/catch. */
  function precitaj() {
    try { return window.localStorage.getItem(KLUC); } catch (e) { return null; }
  }

  function zapamataj() {
    try { window.localStorage.setItem(KLUC, spravny); } catch (e) { /* nevadí */ }
  }

  if (precitaj() === spravny) return;

  document.documentElement.classList.add('zamknute');

  /* ----------------------------------------------------------
     Obsluha formulára — až keď je stránka načítaná
     ---------------------------------------------------------- */
  function pripoj() {
    var brana  = document.getElementById('brana');
    var forma  = document.getElementById('branaForma');
    var vstup  = document.getElementById('branaHeslo');
    var chyba  = document.getElementById('branaChyba');
    var pomoc  = document.getElementById('branaPomocka');

    /* Keby brána na stránke chýbala, radšej ju odomkneme, než by sme
       nechali hosťa pred prázdnou obrazovkou. */
    if (!brana || !forma || !vstup) {
      document.documentElement.classList.remove('zamknute');
      return;
    }

    /* Pomocná veta pod tlačidlom — text sa mení v config.js. */
    var pomocText = String(CFG.hesloPomocka == null ? '' : CFG.hesloPomocka).trim();
    if (pomoc) {
      if (pomocText) pomoc.textContent = pomocText;
      else pomoc.remove();
    }

    /* Ukážkové heslo (config.js → hesloUkazka). V ostrej verzii je vypnuté
       a nevloží sa vôbec nič. Heslo sa berie z `heslo` vyššie, takže sa
       obe hodnoty nemôžu rozísť.

       Rámček je vlastné tlačidlo mimo formulára — keby bol vnútri, stal by
       sa z neho druhý „submit“ a Enter v políčku by spúšťal jeho, nie
       „Vstúpiť“. */
    if (CFG.hesloUkazka) {
      var ukazka = document.createElement('button');
      ukazka.type = 'button';
      ukazka.className = 'brana__ukazka';

      ukazka.appendChild(prvok('span', 'brana__ukazka-stitok', 'Ukážkové heslo'));
      ukazka.appendChild(prvok('span', 'brana__ukazka-heslo', heslo));
      ukazka.appendChild(prvok('span', 'brana__ukazka-akcia', 'Kliknutím vyplníte a vstúpite'));

      ukazka.addEventListener('click', function () {
        vstup.value = heslo;
        zmazChybu();
        if (forma.requestSubmit) forma.requestSubmit();
        else forma.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      });

      forma.parentNode.insertBefore(ukazka, forma);
    }

    /* Ak je heslo zložené len z číslic, na mobile rovno vyskočí
       číselná klávesnica. */
    if (/^\d+$/.test(heslo)) {
      vstup.setAttribute('inputmode', 'numeric');
      vstup.setAttribute('pattern', '[0-9]*');
      vstup.setAttribute('maxlength', String(heslo.length));
      vstup.setAttribute('placeholder', new Array(heslo.length + 1).join('•'));
    }

    vstup.focus({ preventScroll: true });

    function ukazChybu(text) {
      if (chyba) {
        chyba.textContent = text;
        chyba.hidden = false;
      }
      vstup.setAttribute('aria-invalid', 'true');

      /* Triedu treba najprv odobrať, inak sa animácia druhýkrát nespustí. */
      vstup.classList.remove('brana__vstup--mimo');
      void vstup.offsetWidth;
      vstup.classList.add('brana__vstup--mimo');

      vstup.focus();
      vstup.select();
    }

    function zmazChybu() {
      if (chyba && !chyba.hidden) {
        chyba.hidden = true;
        chyba.textContent = '';
      }
      vstup.removeAttribute('aria-invalid');
      vstup.classList.remove('brana__vstup--mimo');
    }

    vstup.addEventListener('input', zmazChybu);

    function otvor() {
      zapamataj();

      /* Bránu podržíme navrchu, obsah pod ňou už normálne existuje —
         potom sa brána rozplynie a stránka sa vynorí. */
      brana.classList.add('brana--vidno');
      document.documentElement.classList.remove('zamknute');

      /* Mapa aj odhaľovacie animácie si počítajú rozmery. Kým bol obsah
         skrytý, nemali z čoho — týmto ich zdvorilo prebudíme. */
      window.dispatchEvent(new Event('resize'));

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          brana.classList.add('brana--odchod');
          window.dispatchEvent(new Event('resize'));
        });
      });

      var hotovo = false;
      function uprac() {
        if (hotovo) return;
        hotovo = true;
        brana.remove();
        window.dispatchEvent(new Event('resize'));
      }

      brana.addEventListener('transitionend', uprac);
      /* Poistka pre prehliadače, kde prechod nebeží (napr. zapnutý
         režim obmedzeného pohybu) — bránu upraceme aj tak. */
      window.setTimeout(uprac, 900);
    }

    forma.addEventListener('submit', function (e) {
      e.preventDefault();

      var zadane = normalizuj(vstup.value);

      if (!zadane) {
        ukazChybu('Zadajte, prosím, heslo.');
        return;
      }

      if (odtlacok(zadane) !== spravny) {
        ukazChybu('Toto heslo nesedí. Skúste to, prosím, ešte raz.');
        return;
      }

      otvor();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pripoj);
  } else {
    pripoj();
  }
})();
