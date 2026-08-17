# Svadobný web — Miška & Kubo

**[▶ Živá ukázka](https://fuxastudio.github.io/svatebni-web/)** · [case study](CASE-STUDY.md) · návrh a vývoj [FuxaStudio](https://fuxastudio.cz)

Statický svatební web na klíč: všechny informace pro hosty, RSVP formulář pro celou
rodinu, nahrávání fotek od hostů přes QR kód, mapa s parkováním a vstupní brána na heslo.
Bez frameworku, bez build kroku — jen HTML, CSS a vanilla JavaScript.

> ⚠️ **Toto je ukázková (demo) verze.**
> Jména, datum, místa, souřadnice i menu jsou vymyšlené a na uvedených adresách se
> nekoná žádná svatba. RSVP formulář ani fotoalbum nikam nic neodesílají — vše běží
> jen v prohlížeči. Podrobnosti v sekci [Demo vs. ostrá verze](#demo-vs-ostrá-verze).
>
> **Heslo do ukázky: `2026`**

> 🇬🇧 *A Slovak wedding website built for a real client, republished here as a
> sanitised demo. Static site, no build step, vanilla JS. Features a password gate,
> a multi-person RSVP form, resumable chunked photo uploads, a QR code generated in
> the browser, and an interactive map. All personal data, live endpoints and API keys
> have been removed; the RSVP and upload flows run fully simulated in the browser.*

![Úvodní obrazovka](docs/nahlad-hero.jpg)

---

## Co web umí

**Vstupní brána na heslo**
Web je na veřejné doméně, ale otevře ho až heslo z pozvánky. Brána se vyhodnocuje
ještě v `<head>`, takže obsah ani na okamžik neproblikne. Do prohlížeče se neukládá
heslo, ale jeho otisk — po změně hesla v configu ho všichni zadají znovu. Bez
JavaScriptu se zobrazí jen vysvětlení, nikdy ne obsah.

**RSVP formulář pro víc osob najednou**
Jedna rodina = jedno odeslání. Otázky se odkrývají postupně: výběr menu, alergie
a přípitek se ukážou jen tomu, kdo dorazí; celá sekce „Děti“ se objeví, teprve když
někdo potvrdí účast na hostině. Skrytá sekce je `inert`, takže se do ní nedá ani
vytabovat, a zahodí předchozí odpovědi. Každé odeslání nese vlastní značku, takže
opakovaný pokus po ztracené odpovědi nezaloží v tabulce druhý záznam.

**Fotoalbum pro hosty**
Hosté nahrávají fotky a videa přes QR kód na stolech — bez přihlašování a bez
zakládání účtu. Soubory jdou po 8MB kouscích přímo na Google, ne přes Apps Script,
takže neplatí jeho limit 50 MB a projde i dlouhé video. Nedokončený přenos se dá
navázat i po zavření stránky. Hlídka měří ticho, ne celkový čas, takže pomalé
připojení netrestá. Během nahrávání si stránka vyžádá, aby telefon nezhasl.

**QR kód generovaný v prohlížeči**
Kód se kreslí až za běhu z aktuální adresy stránky, takže po přesunu webu na jinou
doménu sedí sám od sebe. Úroveň korekce chyb `Q` snese i tisk na kartičku a šero v sále.

**Mapa se dvěma cíli**
Přepínač obřad / hostina, doporučená parkovací místa a pěší trasa mezi
nimi (767 m) — skutečná, spočítaná chodeckým routerem nad daty
OpenStreetMap, takže kopíruje ulice.
V ostré verzi jede na Google Maps s vlastním stylem (skryté podniky a MHD);
když klíč chybí nebo selže, spadne na dlaždice CARTO/OpenStreetMap — mapa tedy
nikdy nezůstane prázdná. V této ukázce běží právě na té záložní vrstvě.

**Přístupnost a ohleduplnost**
`aria-expanded`, `role="radiogroup"`, chyby navázané přes `aria-describedby`,
přesun fokusu na první chybu, respektování `prefers-reduced-motion`, kontrast
textu laděný na AA. Fonty jsou self-hostované (žádné volání na Google CDN),
hero fotka má `srcset`, zbytek `loading="lazy"`.

**Vše na jednom místě**
Menu, harmonogram, mapové body, heslo i termíny se mění v jediném souboru
`site/js/config.js`, komentovaném v jazyce klienta. Menu se z něj čte dvakrát —
v sekci na hlavní stránce i ve formuláři — takže se nemůžou rozejít.

| | |
|---|---|
| ![Brána na heslo](docs/nahlad-brana.jpg) | ![RSVP formulář](docs/nahlad-rsvp.jpg) |
| Vstupní brána | RSVP formulář |
| ![Mapa](docs/nahlad-mapa.jpg) | ![Úvodní sekce](docs/nahlad-uvod.jpg) |
| Mapa s parkováním a pěší trasou | Úvodní sekce |

---

## Spuštění

Web je čistě statický — stačí ho servírovat jako soubory. Například:

```bash
cd site
python -m http.server 8000
```

a otevřít <http://localhost:8000>. Heslo do ukázky je **`2026`**.

> Otevření `index.html` přímo ze souboru (`file://`) nestačí — QR kód se skládá
> z adresy stránky a některé prohlížeče blokují lokální soubory.

---

## Struktura

```
site/
  index.html        hlavní stránka
  rsvp.html         potvrzení účasti
  album.html        nahrávání fotek od hostů
  css/
    style.css       barvy, typografie, tlačítka, navigace, hero
    sekcie.css      jednotlivé sekce hlavní stránky + patička
    formular.css    RSVP formulář a shrnutí po odeslání
    album.css       nahrávání souborů
    brana.css       vstupní brána
  js/
    config.js       ⭐ veškerý obsah, který se mění (menu, harmonogram, mapa, heslo)
    brana.js        ověření hesla
    main.js         navigace, animace, mapa, QR kód, harmonogram, menu
    formular.js     RSVP formulář
    album.js        nahrávání po částech s navázáním
  fonts/            self-hostované woff2 (latin + latin-ext)
  vendor/           Leaflet, GoogleMutant, qrcode-generator
  img/
nastroje/
  par-zdroj.jpg     zdrojová fotka páru (CC0) — v ostré verzi vlastní
  obrazky.py        vyrobí z ní portrét i obě pozadí sekce „Prídete?“
docs/               náhledy do tohoto README
.github/workflows/
  pages.yml         nasazení složky site/ na GitHub Pages
```

### Nasazení

Web je statický, takže ho obslouží jakýkoliv hosting. Tenhle repozitář
jede na GitHub Pages přes workflow `.github/workflows/pages.yml`, který
publikuje složku `site/`.

> Aby se workflow chytilo, je potřeba jednou nastavit
> **Settings → Pages → Build and deployment → Source: _GitHub Actions_**.
> Volba „Deploy from a branch“ by nefungovala — `index.html` není
> v kořeni repozitáře, ale v `site/`.

---

## Konfigurace

Vše podstatné je v `site/js/config.js`:

| Klíč | K čemu |
|---|---|
| `demo` | `true` = nic se neodesílá, RSVP i album jsou simulované |
| `heslo` | vstupní heslo; prázdné `""` bránu vypne a web je veřejný |
| `hesloPomocka` | věta pod tlačítkem „Vstúpiť“ (v ukázce prázdná) |
| `hesloUkazka` | `true` = nad polem se ukáže rámeček s heslem a kliknutím vstoupí |
| `rsvpEndpoint` | adresa Google Apps Scriptu, který zapisuje účast do tabulky |
| `rsvpDoKedy` | termín pro potvrzení účasti |
| `albumEndpoint` | adresa druhého Apps Scriptu, který ukládá fotky na Disk |
| `menu`, `detskeMenu` | složení menu — čte formulář i hlavní stránka |
| `harmonogram` | body časové osy; pořadí zde = pořadí na stránce |
| `mapaApiKey` | klíč Google Maps; prázdný = záložní dlaždice CARTO |
| `mapa`, `trasaPeso` | mapové body, parkování a pěší trasa |

### Jak zapnout ostrou verzi

1. Nasadit dva Google Apps Scripty (zápis RSVP do tabulky, ukládání fotek na Disk)
   jako webové aplikace a jejich adresy vložit do `rsvpEndpoint` a `albumEndpoint`.
2. Nastavit `demo: false`.
3. Volitelně doplnit `mapaApiKey` (v Google Cloud ho omezit na vlastní doménu).
4. V `index.html` přepsat `og:url` a `og:image` na skutečnou doménu.
5. V `config.js` nastavit skutečné `heslo`, dát `hesloUkazka: false`
   (jinak by web heslo rovnou prozradil) a doplnit `hesloPomocka`,
   např. „Heslo ste dostali spolu s pozvánkou.“

Skripty pro Apps Script v tomto repozitáři nejsou — jejich adresa je zároveň
zápisový přístup do tabulky a na Disk, takže do veřejného repa nepatří.

---

## Demo vs. ostrá verze

| | Ostrá verze | Tato ukázka |
|---|---|---|
| Jména, datum, místa | skutečná | vymyšlená (souřadnice míří do Bratislavy) |
| Fotky páru | skutečné | volná fotka pod CC0 (stejná jako v ostré verzi svým místem i rolí) |
| RSVP | zapisuje do Google tabulky | simulované, žádný síťový požadavek |
| Nahrávání fotek | přímo na Google Disk po částech | simulovaný průběh, soubor se ani neotevře |
| Podklad mapy | Google Maps s vlastním stylem | záložní vrstva CARTO/OpenStreetMap |
| Heslo | z pozvánky | `2026`, ukázané rovnou v bráně |
| Doména v `og:` značkách | skutečná | adresa nasazené ukázky |

Kód obou režimů je stejný — přepíná se jediným `demo: true` v configu.
V demo režimu neodejde z formuláře ani z alba jediný `fetch` či
`XMLHttpRequest`, takže do ukázky nelze nic odeslat ani uložit. Jediné,
co web stahuje zvenčí, jsou dlaždice mapy z CARTO/OpenStreetMap.

---

## Použité knihovny a fonty

| | Licence |
|---|---|
| [Leaflet](https://leafletjs.com) 1.9.4 | BSD-2-Clause |
| [Leaflet.GridLayer.GoogleMutant](https://gitlab.com/IvanSanchez/Leaflet.GridLayer.GoogleMutant) | „Beerware“ / MIT |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) | MIT |
| Fraunces, Instrument Sans, Great Vibes | SIL Open Font License 1.1 |
| Ikony [Lucide](https://lucide.dev) | ISC |
| Ikony [Phosphor](https://phosphoricons.com) | MIT |
| Fotka páru — [Brooke Cagle](https://commons.wikimedia.org/wiki/File:Bride_leans_into_husband_(Unsplash).jpg) / Unsplash | CC0 |

Fotka sálu je generovaná — neukazuje skutečné místo. Fotka páru (sekce
„Vitajte“ i pozadí sekce „Prídete?“) je volná fotografie pod CC0 — bez
povinné atribuce a bez share-alike; nejsou to lidé z původního webu.
Snímky skutečného páru byly z repozitáře odstraněny.

Zdrojová fotka je v `nastroje/par-zdroj.jpg`; všechny tři odvozené
velikosti z ní vyrobí `nastroje/obrazky.py`.

---

## Licence

Kód v tomto repozitáři je pod [MIT licencí](LICENSE). Netýká se to knihoven
ve složce `vendor/`, fontů a obrázků — ty mají vlastní licence uvedené výše.

---

## Kontakt

Podobný web pro vaši svatbu nebo jinou zakázku?
**[FuxaStudio](https://fuxastudio.cz)** — [fuxastudio.cz](https://fuxastudio.cz)
