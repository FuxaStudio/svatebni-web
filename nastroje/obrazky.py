# -*- coding: utf-8 -*-
"""Vyrobí odvodené obrázky webu z jednej zdrojovej fotografie páru.

Spustenie:  python nastroje/obrazky.py
Potrebuje:  pip install pillow

Zdroj je nastroje/par-zdroj.jpg — voľná fotografia (CC0, Brooke Cagle /
Unsplash). V ostrej verzii sem patrí vlastná fotka páru; stačí ju pod týmto
názvom nahradiť a skript spustiť znova. Výrezy sa počítajú z rozmerov,
nie z pevných súradníc, takže si poradí aj s inou fotkou.

Vyrobí:

  par.jpg             zvislý portrét do oblúka v sekcii „Vitajte“
  formular.jpg        široké pozadie sekcie „Prídete?“ od šírky okna
                      720 px (tablet, počítač)
  formular-mobil.jpg  to isté na výšku pre telefóny. Zo širokého záberu
                      by úzky displej ukázal sotva tretinu šírky a pár by
                      z neho vypadol, preto má mobil vlastný výrez.

Pozadia sa nechávajú ostré — čitateľnosť textu drží teplý závoj
(.vyzva::after v sekcie.css), nie rozostrenie.
"""
from PIL import Image
import os

TU = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(os.path.dirname(TU), "site", "img")

ZDROJ = os.path.join(TU, "par-zdroj.jpg")

# Cieľové rozmery — musia sedieť s tým, čo čaká HTML a CSS.
PORTRET = (900, 1153)    # index.html, sekcia „Vitajte“
SIROKE = (2400, 1090)    # sekcie.css, .vyzva od 720 px
MOBIL = (1002, 1600)     # sekcie.css, .vyzva do 720 px

# Zvislé posuny výrezov. 0 = orezať len zdola, 1 = len zhora.
# Pri širokom zábere je to to hlavné: rozhoduje, či v páse zostanú tváre.
POSUN_PORTRET = 0.35
POSUN_SIROKE = 0.38


def vyrez(obrazok, pomer, posun=0.5):
    """Najväčší možný výrez daného pomeru strán (šírka / výška)."""
    sirka, vyska = obrazok.size

    if sirka / vyska > pomer:          # zdroj je širší — orezávame po stranách
        nova_sirka = round(vyska * pomer)
        lavy = round((sirka - nova_sirka) * posun)
        return obrazok.crop((lavy, 0, lavy + nova_sirka, vyska))

    nova_vyska = round(sirka / pomer)  # zdroj je vyšší — orezávame zhora/zdola
    horny = round((vyska - nova_vyska) * posun)
    return obrazok.crop((0, horny, sirka, horny + nova_vyska))


def uloz(obrazok, meno, kvalita=82):
    cesta = os.path.join(IMG, meno)
    obrazok.save(cesta, "JPEG", quality=kvalita, optimize=True, progressive=True)
    print(meno, obrazok.size, str(round(os.path.getsize(cesta) / 1024)) + " kB")


zdroj = Image.open(ZDROJ).convert("RGB")

for meno, rozmer, posun, kvalita in (
    ("par.jpg", PORTRET, POSUN_PORTRET, 86),
    ("formular.jpg", SIROKE, POSUN_SIROKE, 80),
    ("formular-mobil.jpg", MOBIL, 0.5, 80),
):
    uloz(vyrez(zdroj, rozmer[0] / rozmer[1], posun).resize(rozmer, Image.LANCZOS),
         meno, kvalita)
