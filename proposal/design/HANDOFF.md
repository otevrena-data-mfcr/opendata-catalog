# Předání návrhu – Katalog datových sad MF

Tento projekt obsahuje **katalog datových sad**: výpis s filtry, detail datové sady a nadřazenou datovou sadu. Zbytek webu (úvod, Průvodce daty, články, návody, API, vyhledávání) je **samostatný projekt portálu** – oba musí vypadat jako jeden web: stejná hlavička, patička, barvy a tmavý režim (viz `design/shared/`).

## 0. První úkol

**Loga MF:** v návrhu jsou obě loga (světlé i negativní) jen jako PNG v `design/shared/assets/`. Stáhnout oficiální **SVG obou verzí z brandcloudu** a použít je.

## 1. Současný stav a data

- Současný katalog: GitHub `otevrena-data-mfcr/opendata-catalog` – webová komponenta `<opendata-catalog>` v **Angularu 10**, vkládaná do stránky.
- Data čte dotazy **SPARQL** z `https://data.mf.gov.cz/lod/sparql` (DCAT-AP / OFN katalogy). Dotazy v `catalog/src/app/services/catalog.service.ts` lze převzít:
  - témata: `dcat:theme` + `skos:prefLabel` (volitelně `themes-prefix`); **témata ze SPARQL ponechat beze změny**,
  - podřízené sady: `dct:isPartOf` (filtr `hideChild`), nadřazená přes `dct:isPartOf`, podřízené přes `findChildDatasets`,
  - formáty `dct:format`, poskytovatel `dct:publisher`, podmínky užití `pu:specifikace`.
- Vnoření může mít **víc úrovní** (např. MONITOR Státní pokladny → Číselníky aplikace MONITOR → Akce EDS/SMVS/ZED).
- Angular 10 je zastaralý – zvážit přepis na současnou technologii s převzetím dotazů.

## 2. Jak číst návrh

`design/navrh/*.dc.html` jsou **prototypy z Claude Design**, ne produkční kód: šablona `{{hodnota}}` / `<sc-if>` / `<sc-for>`, logika a **ukázková data** ve `<script type="text/x-dc">`, styly inline s CSS proměnnými z `design/shared/tokens.css`, mobil pod 760 px, tmavý režim = třída `dark`. `[Text v hranatých závorkách]` = zástupný text. Hlavička a patička jsou stejné jako v projektu portálu.

| Soubor | Stránka |
| --- | --- |
| `Katalog.dc.html` | Výpis datových sad s vyhledáváním a filtry |
| `KatalogStavy.dc.html` | Stavy: první načtení, aktualizace výsledků, chyba spojení |
| `Detail.dc.html` | Detail datové sady (s distribucemi); tweak „Podřízená“ ukazuje variantu sady, která je součástí řady |
| `Nadrazena.dc.html` | Nadřazená datová sada (jen podřízené sady + metadata) |

## 3. Výpis katalogu

- Záhlaví: drobečková navigace, H1, perex, pole „Hledat v katalogu datových sad“ (hledá v názvu a popisu, bez diakritiky). Toto pole je **jiné** než celostránkové vyhledávání v hlavičce – obě zůstávají.
- Aktivní filtry jako odstranitelné čipy + „Zrušit všechny filtry“.
- **Filtry** (vlevo, na mobilu za tlačítkem „Zobrazit filtry“ a dole tlačítko „Zobrazit N datových sad“):
  - **Téma** (20 témat ze SPARQL) s vyhledáváním „Najít téma“,
  - **Poskytovatel**,
  - **Formát dat** (CSV, Excel XLSX, HTML, XML, RDF, Excel XLS, PDF, JSON, Binary Data, JSON-LD, Word DOCX),
  - v rámci jedné skupiny NEBO, mezi skupinami A; živé počty u voleb; prvních 5 + „Zobrazit více“.
- Přepínač **„Zobrazit i dílčí datové sady (skryto N)“** – podřízené sady jsou ve výchozím stavu skryté.
- Řazení: Naposledy aktualizované / Název A–Z / Z–A (bez „relevance“ – SPARQL ji nevrací); stránkování.
- **Karta výsledku** (pevná výška, aby seznam neposkakoval):
  - 156 px (mobil 216 px); **řada** se štítkem „Soubor N datových sad“ (ikona `folder2-open`) nad názvem: 186 px (mobil 246 px),
  - název 1 řádek (mobil 2), popis 2 řádky, „Aktualizováno …“, u podřízené sady „Součást: <nadřazená>“,
  - poskytovatel ani téma se na kartě nezobrazují,
  - vpravo štítky formátů (barvy dle skupin, řada = souhrn formátů částí), šipka.
- Prázdný výsledek: hláška + „Zrušit všechny filtry“.
- Stavy (`KatalogStavy`): první načtení = kostra karet ve stejné výšce + kolečko; změna filtru = ztlumené dosavadní výsledky + kolečko u počtu; chyba spojení = červený box, „Zkusit znovu“, kontakt. Respektovat `prefers-reduced-motion`.
- Filtry, hledání a stránku držet v **URL** (sdílení odkazem).
- Volitelně nenápadný odkaz „Katalog jako data (SPARQL / DCAT)“.

## 4. Detail datové sady

- Záhlaví: drobečková navigace (u podřízené sady včetně nadřazené), u podřízené sady odkaz „Součást: <nadřazená>“, H1, popis (doslova z dat), „Otevřít dokumentaci“ (`foaf:page`), frekvence aktualizace, počet souborů.
- **Odkaz na článek** „Více o těchto datech v Průvodci daty“ – jen pokud na sadu odkazuje článek z portálu (vazba z CMS).
- **Datové soubory** – karta na distribuci:
  - štítek formátu jako název (velký), pro čtečky skrytý nadpis s plným názvem formátu,
  - velikost souboru výrazně vedle formátu + „Poslední změna …“; chybějící údaj šedě „velikost neuvedena“,
  - tlačítko „Stáhnout“ s ikonou `download` (velikost NE v závorce na tlačítku),
  - 4 podmínky užití **pod sebou** v původním znění se zelenou ikonou `check-circle-fill` a odkazem `info-circle`; „Podmínky užití nejsou specifikovány.“ s `exclamation-circle`,
  - **TODO:** žlutá varianta (ikona `exclamation-triangle` + odkaz „Otevřít licenci“) pro autorskoprávně chráněnou databázi / zvláštní právo pořizovatele,
  - rozbalovací „Metadata distribuce“ (IRI, přístupové URL, URL pro stažení, formát, MIME, komprese, balíček).
- **Distribuce bez formátu a URL nezobrazovat** (chyba v datech).
- **Metadata datové sady** (pravý sloupec): všech 13 polí v původním pořadí; prázdná pole zobrazovat šedou kurzívou „neuvedeno“ (signál kvality dat). U IRI tlačítko Kopírovat.

## 5. Nadřazená datová sada

- Stejné záhlaví a blok metadat jako detail; místo souborů „N podřízených datových sad“.
- Seznam podřízených sad: klikací karty (název, popis na 2 řádky, šipka); podřízená sada, která je sama řadou, má štítek „Obsahuje další datové sady“.
- Pole „Filtrovat podle názvu“ s textem „Zobrazeno X z N“.
- Pokud se popis shoduje s názvem, popis nezobrazovat.

## 6. Otevřené úkoly

- [ ] Oficiální SVG loga (světlé + negativní) z brandcloudu
- [ ] Žlutá varianta podmínek užití (vykřičník + „Otevřít licenci“)
- [ ] Ověřit e-mail otevrenadata@mf.gov.cz (patička, chybová hláška)
- [ ] Rozhraní pro vazbu článek ↔ datová sada (z CMS portálu)
- [ ] Filtry v URL; odfiltrování prázdných distribucí
- [ ] Rozhodnout o technologii (přepis z Angularu 10)
