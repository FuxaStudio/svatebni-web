# Case study — svatební web na klíč

**Klient:** svatební pár ze Slovenska
**Rozsah:** návrh, copy, kód, nasazení, napojení na Google tabulku a Disk
**Technologie:** HTML, CSS, vanilla JavaScript — bez frameworku a bez build kroku
**Odkaz:** [ukázková verze](README.md) (jména, místa i data jsou v ní vymyšlené)

---

## Zadání

Pár potřeboval jedno místo, kde hosté najdou všechno o svatebním dni, potvrdí
účast a po svatbě nahrají svoje fotky. Do té doby si vystačili s Excelem
a skupinovým chatem — a bylo jasné, že se to u zhruba stovky hostů rozpadne.

Podmínky byly tři:

1. **Nulové provozní náklady a žádná údržba.** Pár nechtěl řešit hosting, databázi
   ani předplatné. Po svatbě má web zůstat funkční, aniž by se o něj někdo staral.
2. **Odpovědi tam, kde s nimi umí pracovat.** Účast měla padat rovnou do Google
   tabulky, ke které mají oba přístup a která jde poslat cateringu.
3. **Musí to zvládnout babička i kamarád s rozbitým telefonem.** Žádné zakládání účtů,
   žádné přihlašování, funguje to na deset let starém Androidu.

---

## Rozhodnutí a proč

### Statický web místo CMS

Web nemá server ani databázi. Jsou to soubory na CDN, takže hosting stojí nula,
načte se okamžitě a není co hacknout ani aktualizovat. Web přežije, i kdyby o něj
už nikdo nikdy nezavadil.

Cena za to je, že obsah nejde měnit klikáním. Vyřešil to jediný soubor
`js/config.js` — menu, harmonogram, mapové body, heslo i termíny na jednom místě,
komentované v jazyce klienta, s návodem v každé sekci. Pár si sám měnil menu
i harmonogram, aniž by uměl programovat.

### Google Apps Script místo backendu

RSVP potřebuje někde skončit. Vlastní backend by znamenal server, zálohy
a měsíční platbu za formulář, který se použije stokrát za rok.

Apps Script je zdarma, běží na Googlu a zapisuje rovnou do tabulky, kterou pár
už používá. Má ale svoje meze a ty určily řadu detailů v kódu:

- **Nezvládá CORS preflight.** Tělo požadavku se proto posílá jako prostý řetězec
  bez vlastních hlaviček — prohlížeč to odešle jako `text/plain` a předletová
  kontrola odpadne.
- **Při přetížení vrací HTML stránku se stavem 200.** Naivní `response.json()`
  by spadl na nesrozumitelné hlášce o znaku `<`. Horší je, že kdyby se taková
  odpověď spolkla jako úspěch, host by viděl „Máme to“ a v tabulce by nebylo nic.
  Odpověď se proto čte jako text a rozbaluje ručně; co nejde rozbalit, je chyba.
- **Zvládne 30 souběžných volání.** Když na svatbě nahrává fotky víc hostů naráz,
  několik dalších odmítne. Je to chvilkové, takže se to zkouší třikrát s rostoucí
  pauzou. Když ale skript odpoví a řekne věcné „ne“ (nepodporovaný soubor, plný
  Disk), opakování nemá smysl a hostovi se rovnou ukáže důvod.

### Fotky přímo na Google, ne přes skript

Apps Script neunese soubor nad 50 MB — což je jedno osmiminutové video z telefonu.

Stránka si proto od skriptu vyžádá jen „adresu přenosu“ a data pak posílá
**po 8MB kouscích přímo na servery Googlu**. Skript se souborů vůbec nedotkne,
takže jeho limit neplatí a projde i tříGB video.

Z toho vyplynuly tři věci, na které se v návrhu snadno zapomene:

- **Nedokončený přenos jde navázat.** Adresa přenosu je u Googlu platná týden,
  takže se ukládá do `localStorage`. Když hostovi zhasne telefon uprostřed videa,
  příště vybere ten samý soubor a dopošle se jen zbytek. Soubor sám si prohlížeč
  zapamatovat nesmí, pozná se tedy podle jména, velikosti a času změny.
- **Hlídka měří ticho, ne celkový čas.** Timeout na celý přenos by na svatební
  wifi zabíjel i přenosy, které normálně běží. Časovač se proto natahuje pokaždé,
  když se pohnou data — zabije jen spojení, které opravdu stojí.
- **Telefon nesmí zhasnout.** Nahrávání velkého videa trvá desítky minut a host
  u toho nestojí. Stránka si na tu dobu vyžádá `wakeLock`, a když ho systém při
  přepnutí jinam zruší, po návratu si ho vezme znovu.

Je tu ještě jedna past: pokud prohlížeč nesmí přečíst odpověď od Googlu — což se
u cizí domény stává — data v pořádku dorazí, ale stránce to vypadá jako chyba.
Řeší to dotaz zpátky na skript: *kolik bajtů Disk doopravdy má?* Ze své strany to
Google vidí bez omezení prohlížeče, takže nahrávání doběhne i tehdy.

### Brána na heslo, o které se nelže

Web je na veřejné doméně a je na něm adresa bydliště i telefon. Pár chtěl, aby
na něj nenatrafil kdokoliv.

Statický web ale nemá kde heslo ověřovat — dělá se to v prohlížeči a kdo umí
otevřít zdrojový kód, najde si ho. To je v komentářích i v dokumentaci pro klienta
napsané rovnou: **je to zámek na dveře, ne trezor.** Náhodnému návštěvníkovi to
zabrání vejít, na skutečná tajemství se to stavět nemá.

Dvě věci to i tak dělá pořádně: brána se vyhodnocuje ještě v `<head>`, takže obsah
ani na okamžik neproblikne, a do `localStorage` se ukládá otisk hesla, ne heslo
samo — po jeho změně v configu tedy staré otisky přestanou sedět.

### Mapa, která nikdy nezůstane prázdná

Google Maps s vlastním stylem (skryté podniky a MHD, jen ulice a názvy) vypadají
nejlépe, ale závisí na API klíči, fakturaci a kvótě. Když cokoliv z toho selže,
mapa spadne na dlaždice CARTO/OpenStreetMap, které klíč nepotřebují. Celá nadstavba
— značky, pěší trasa, legenda, přepínač obřad/hostina — je na Leafletu, takže se
při výpadku nemění vůbec nic. *(Ukázková verze běží právě na té záložní vrstvě.)*

### QR kód se kreslí až v prohlížeči

Na stolech měly být kartičky s QR kódem na fotoalbum. Obrázek připravený dopředu
by po přesunu webu na jinou doménu zůstal starý a odkazoval by do prázdna. Kód se
proto skládá z aktuální adresy stránky až za běhu.

Nevede přitom rovnou na Apps Script: přihlášeným návštěvníkům Google adresu skriptu
přepisuje na tvar vázaný na jejich účet a na mobilu to často skončí chybou
„soubor nelze otevřít“. Kód proto míří na `album.html` na vlastní doméně.
Úroveň korekce chyb `Q` snese tisk na kartičku i šero v sále.

---

## Detaily, které rozhodly

**Formulář za celou rodinu.** Pozvánky chodí párům a rodinám, ne jednotlivcům.
Do jednoho odeslání se zapíše kdokoliv — a děti zvlášť, protože u nich se řeší
jiné věci (dětské menu, židlička).

**Otázky se odkrývají postupně.** Výběr menu, alergie a přípitek se ukážou jen
tomu, kdo dorazí. Celá sekce „Děti“ se objeví, teprve když někdo potvrdí účast
na hostině — na samotném obřadu se pro děti nic nezajišťuje. Skrytá sekce je
`inert`, takže se do ní nedá ani vytabovat, a zahodí předchozí odpovědi: jinak
by se odeslaly děti i u hosta, který mezitím přepnul na „nepřijdu“.

**Nic není předvyplněné.** Žádný přepínač nemá `checked`. Host musí vybrat sám,
aby menu ani přípitek neprošly jen proklikáním.

**Pojistka proti dvojímu zápisu.** Když potvrzení do tabulky dorazí, ale odpověď
se cestou ztratí, hostovi to vypadá jako chyba — klikne znovu a rodina by
v tabulce skončila dvakrát. Každé vyplnění proto nese vlastní značku, která se
mění až po úspěšném odeslání, takže skript opakovaný pokus pozná.

**Shrnutí po odeslání.** Host vidí, co odešel — jména, menu, přípitek, vzkaz.
Bez toho chodily dotazy „přišlo vám to?“.

**Přístupnost není nášlepka.** `role="radiogroup"`, chyby navázané přes
`aria-describedby`, fokus skáče na první chybu, `prefers-reduced-motion` vypne
animace i přelet mapy. Kontrast textu v patičce se ladil, dokud neprošel AA.

**Rychlost.** Fonty jsou self-hostované — kromě rychlosti to znamená i nulové
volání na Google CDN, tedy o starost s GDPR míň. Variabilní Fraunces má osy
`SOFT` a `WONK` zapečené na použité hodnoty a odstraněné z fontu, což ušetřilo
47 % velikosti (494 kB → 260 kB).

---

## Výsledek

Web zvládl celý průběh svatby: informace, potvrzení účasti za celé rodiny
i nahrávání fotek přímo z místa. Provozní náklady jsou nulové, obsah si pár
mění sám a po svatbě zůstal web fungovat bez zásahu.

---

## Poznámka k této ukázce

Repozitář je sanitovaná verze skutečného projektu. Odstraněné je vše, co patří
klientovi nebo by šlo zneužít: fotky páru (nahradila je volná fotografie pod
CC0 a rozostřené výřezy sálu), skutečná místa a souřadnice, telefonní číslo,
adresy obou Apps Scriptů, Google Maps API klíč i doména. RSVP formulář a nahrávání
fotek běží v simulovaném režimu — kód je stejný jako v ostré verzi, jen se
přepínačem `demo: true` obchází odesílání, takže do ukázky nelze nic poslat.

Rozdíly proti ostré verzi jsou vypsané v [README](README.md#demo-vs-ostrá-verze).
