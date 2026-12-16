# Změny

## 2.0.0

Nový vzhled a nové chování katalogu podle redesignu Portálu otevřených dat Ministerstva financí. Kód pro vložení, adresy stránek katalogu (`#/datasets/…`) i dosavadní atributy zůstávají, verze 2.0 ale vypadá a chová se jinak, proto je to nová hlavní verze.

### Jak přejít z verze 1.x

1. V kódu pro vložení změňte verzi skriptu, např. `…/opendata-catalog@2/package/catalog.js`. Odkaz s `@latest` dostane verzi 2.0 automaticky, jakmile se stane výchozí.
2. Zkontrolujte atribut `hide-child`, jeho význam se změnil (viz níže).
3. Volitelně doplňte nové atributy `contact-email` a `page-header`.
4. Pokud jste upravovali barvy přes CSS proměnné, zkontrolujte vzhled (viz Vzhled).

### Výpis datových sad

- Karty datových sad se štítky formátů (CSV, XLSX, JSON, API…). U souboru datových sad se ukazují formáty jeho částí a počet datových sad v ní.
- Hledání ignoruje diakritiku a koncovky slov: „rozpocet“ najde „Rozpočet“ a „rozpočet“ najde i „rozpočtu“. Výsledky se shodou v názvu jsou první.
- Filtry Téma, Poskytovatel a Formát dat s počty výsledků u každé hodnoty. Formát „API (datová služba)“ najde datové sady s datovou službou.
- Aktivní filtry jako štítky s možností je jednotlivě zrušit. Filtry, hledání, řazení i stránka jsou v adrese, odkaz lze sdílet.
- Stránkování po 10 datových sadách (místo „Načíst další“), řazení podle názvu A–Z a Z–A.
- Přepínač „Soubory datových sad a samostatné sady“ / „Jednotlivé datové sady“. Při hledání nebo filtrování se výpis přepne na jednotlivé datové sady a nad výsledky ukáže odpovídající soubory datových sad.

### Stránka datové sady

- Datové soubory jako karty: formát, velikost a datum poslední změny (když je server souboru poskytne), tlačítko „Stáhnout“, podmínky užití, metadata distribuce a ukázka dat. Datové služby (API) s odkazem na popis služby.
- Soubor datových sad: seznam jeho částí s filtrem podle názvu.
- Metadata datové sady v postranním sloupci, chybějící údaje jako „neuvedeno“, kopírování IRI.
- Údaje pod nadpisem: „Součást: …“ (soubor datových sad, do kterého datová sada patří), frekvence aktualizace, počet souborů a podřízených datových sad. Odkaz na dokumentaci, nebo karta „Více o těchto datech v Průvodci daty“, když dokumentace vede na článek Průvodce daty portálu MF.
- Frekvence „nikdy“ se zobrazuje jako „neaktualizuje se (uzavřená data)“.

### Atributy

- **Změna:** `hide-child` nově určuje, čím výpis začíná při procházení. `true` = přehled souborů datových sad a samostatných sad, `false` (výchozí) = jednotlivé datové sady. Dříve `false` zobrazovalo všechny datové sady najednou, takový pohled už katalog nemá. Při hledání a filtrování se vždy zobrazí jednotlivé datové sady. Katalog bez souborů datových sad přepínač nezobrazí.
- **Nový:** `contact-email`. E-mail, který katalog nabídne v chybových hláškách („Pokud potíže trvají, napište nám na …“).
- **Nový:** `page-header`. Výchozí `true`: katalog zobrazuje vlastní záhlaví (drobečkovou navigaci, nadpis, perex a údaje datové sady). `false`: záhlaví zobrazuje váš web podle události `page-header-change`. Návod je v README v části „Záhlaví stránky“.

### Vzhled

- Výchozí barvy, písmo a tvary jsou nově podle portálu MF (modrá #00469b). Katalog přebírá designové tokeny stránky (CSS proměnné `--color-*`, `--type-*`, `--radius-*`), takže se přizpůsobí webu, který je definuje, včetně tmavého režimu. Seznam tokenů je v README v části „Stylování“.
- CSS proměnné verze 1.x (`--primary`, `--link-color`, `--border-radius`, `--bg-light`) dál fungují, pokud stránka nedefinuje odpovídající token.
- Katalog se vykresluje v Shadow DOM: styly stránky ho neovlivní a styly katalogu neovlivní stránku. Upravovat ho lze jen přes CSS proměnné.
- Hlášky (načítání, chyby, prázdný výsledek) a kostry obsahu během načítání ve stylu portálu.
- Přístupnost podle WCAG 2.1 AA: ovládání klávesnicí, viditelný fokus, popisky pro čtečky, kontrast ve světlém i tmavém režimu.

### Technické

- Postaveno na Angularu 21 (dříve 11). Katalog funguje v aktuálních prohlížečích, Internet Explorer už podporovaný není.
- Bootstrap už katalog nepoužívá.
