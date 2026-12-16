# Katalog otevřených dat

Projekt sdíleného katalogu otevřených dat pro české organizace, který zobrazuje data z vystaveného SPARQL endpointu dle [OFN Ministerstva vnitra](https://ofn.gov.cz/rozhran%C3%AD-katalog%C5%AF-otev%C5%99en%C3%BDch-dat/draft/).

Pro instalaci stačí do HTML stránky vložit HTML tag a skript.

Co se změnilo mezi verzemi (a jak přejít z 1.x na 2.0), popisuje [CHANGELOG.md](CHANGELOG.md).

## Použití

#### Kód pro vložení do webu
 
Kód pro vložení do webu si vygenerujte na https://otevrena-data-mfcr.github.io/opendata-catalog/.

#### Konfigurace

Katalog se nastavuje atributy prvku `<opendata-catalog>`:

| Atribut | Výchozí hodnota | Popis |
| --- | --- | --- |
| `endpoint` | (povinný) | Adresa SPARQL endpointu, ze kterého katalog čte data. |
| `publishers` | všichni | IRI poskytovatelů oddělená čárkou; katalog zobrazí jen jejich datové sady. |
| `ordering` | `generic` | Řazení podle názvu: `generic`, nebo `arq_collation` (české řazení, jen pro Apache Jena Fuseki). |
| `cors-gateway` | žádná | Brána pro soubory bez CORS (datum změny, velikost, náhled), např. `https://example.com/gateway/`. |
| `hide-child` | `false` | Výchozí pohled výpisu při procházení. Výpis má přepínač „Soubory datových sad a samostatné sady“ (přehled: soubory datových sad a datové sady, které nejsou součástí žádného souboru) a „Jednotlivé datové sady“ (jen datové sady bez souborů, i části souborů). `true` začíná přehledem, `false` jednotlivými datovými sadami. Jakmile návštěvník hledá nebo filtruje, výpis přejde na „Jednotlivé datové sady“ a nad výsledky ukáže odpovídající soubory datových sad. Katalog bez souborů datových sad přepínač nezobrazí. |
| `themes-prefix` | všechna témata | Zobrazí jen témata, jejichž IRI začíná touto adresou. |
| `contact-email` | žádný | E-mail, který katalog nabídne v chybové hlášce, když se data nepodaří načíst: „Pokud potíže trvají, napište nám na …“. Bez něj hláška kontakt neobsahuje. Od verze 2.0. |
| `page-header` | `true` | `false` skryje záhlaví katalogu (drobečkovou navigaci, nadpis, perex a u datové sady i údaje pod ním), když ho zobrazuje váš web (viz [Záhlaví stránky](#záhlaví-stránky)). Od verze 2.0. |

#### Záhlaví stránky

Záhlaví je horní část stránky katalogu: drobečková navigace (řádek odkazů, který ukazuje, kde se návštěvník nachází), nadpis a perex (krátký úvodní text). Mění se podle toho, co návštěvník v katalogu právě prohlíží:

| Stránka katalogu | Drobečková navigace | Nadpis | Perex |
| --- | --- | --- | --- |
| Výpis datových sad | (žádná) | Katalog datových sad | obecný úvodní text |
| Datová sada | Katalog datových sad › nadřazené datové sady › datová sada | název datové sady | popis datové sady |
| Neexistující adresa | Katalog datových sad › Stránka nebyla nalezena | Stránka nebyla nalezena | vysvětlení |

Na stránce datové sady má záhlaví pod perexem ještě:
- „Součást: …“ – odkaz na soubor datových sad, do kterého datová sada patří,
- údaje: frekvence aktualizace, počet datových souborů, počet podřízených datových sad,
- tlačítko „Otevřít dokumentaci“, nebo místo něj kartu „Více o těchto datech v Průvodci daty“, když dokumentace vede na článek Průvodce daty na portálu MF (článek ke stejnému tématu jako datová sada).

Od verze 2.0 máte dvě možnosti:

**A) Záhlaví zobrazuje katalog** (výchozí stav)

Nemusíte nic nastavovat. Katalog zobrazí drobečkovou navigaci, nadpis i perex sám, nad svým obsahem.

**B) Záhlaví zobrazuje váš web**

Hodí se, když má váš web vlastní záhlaví stránky (drobečkovou navigaci, nadpis) a chcete, aby ho katalog vyplňoval. Například na datové sadě:

> Úvod › Katalog datových sad › MONITOR Státní pokladny › Příloha<br>
> **Příloha – období 12/2016**<br>
> Účetní výkazy: Příloha

Postup:

1. Do prvku `<opendata-catalog>` přidejte `page-header="false"`. Katalog pak drobečkovou navigaci, nadpis, perex ani údaje pod ním nezobrazí.

   ```html
   <opendata-catalog endpoint="https://data.mf.gov.cz/lod/sparql" page-header="false"></opendata-catalog>
   ```

2. Do stránky vložte skript, který při každém přechodu v katalogu vyplní záhlaví vašeho webu. Vložte ho **před** skript katalogu. Upravte v něm `id` prvků a odkaz na úvodní stránku podle svého webu:

   ```html
   <nav aria-label="Drobečková navigace">
     <ol id="breadcrumbs"></ol>
   </nav>
   <h1 id="page-title">Katalog datových sad</h1>
   <p id="page-perex"></p>

   <opendata-catalog endpoint="https://data.mf.gov.cz/lod/sparql" page-header="false"></opendata-catalog>

   <script>
     document.querySelector("opendata-catalog").addEventListener("page-header-change", function (event) {
       var header = event.detail;
       var list = document.getElementById("breadcrumbs");

       function addItem(title, url) {
         var li = document.createElement("li");
         if (url) {
           var a = document.createElement("a");
           a.href = url;
           a.textContent = title;
           li.appendChild(a);
         } else {
           li.setAttribute("aria-current", "page"); // aktuální stránka, bez odkazu
           li.textContent = title;
         }
         list.appendChild(li);
       }

       // Drobečková navigace: Úvod › Katalog datových sad › část z katalogu
       list.textContent = "";
       addItem("Úvod", "/");
       addItem("Katalog datových sad", header.breadcrumbs.length ? "#/" : null);
       header.breadcrumbs.forEach(function (item) { addItem(item.title, item.url); });

       // Nadpis a perex
       document.getElementById("page-title").textContent = header.title;
       document.getElementById("page-perex").textContent = header.perex || "";
     });
   </script>
   <script src="https://cdn.jsdelivr.net/npm/@otevrena-data-mfcr/opendata-catalog@2/package/catalog.js"></script>
   ```

Ukázka vyplňuje jen drobečkovou navigaci, nadpis a perex. Údaje datové sady pod perexem (viz technické podrobnosti) zobrazte, pokud o ně stojíte; bez nich návštěvník nepřijde o nic podstatného, frekvence je i v metadatech datové sady a řada v drobečkové navigaci.

Funkční ukázku obou variant (včetně údajů datové sady) najdete na vývojové stránce [`catalog/src/index.html`](catalog/src/index.html) (tlačítko „Záhlaví v portálu“ mezi nimi přepíná). Portál MF používá variantu B.

<details>
<summary>Technické podrobnosti pro vývojáře</summary>

- Katalog při každé změně stránky vyšle na prvku `<opendata-catalog>` událost `page-header-change`. Událost probublává, lze ji tedy poslouchat i na `document`.
- `event.detail` obsahuje:
  - `title`: nadpis stránky (např. název datové sady),
  - `perex`: úvodní text, nebo `null` (u datové sady se vynechá, pokud popis jen opakuje název),
  - `breadcrumbs`: seznam `{ title, url }` s částí cesty **pod** „Katalogem datových sad“. Úvod webu ani samotný katalog v něm nejsou, ty si doplňuje web. Ve výpisu datových sad je seznam prázdný. `url` je odkaz v rámci stránky (např. `#/datasets/…`), u aktuální stránky `null`.
  - jen na stránce datové sady, jinde `null` nebo prázdný seznam:
    - `partOf`: `{ title, url }` souboru datových sad, do kterého datová sada patří („Součást: …“),
    - `facts`: seznam `{ kind, text }`, `kind` je `frequency`, `files` nebo `children` (např. pro ikonu), `text` např. „Frekvence aktualizace: měsíční“,
    - `documentation`: adresa dokumentace („Otevřít dokumentaci“, otevírat v novém panelu),
    - `guide`: `{ title, url }` článku Průvodce daty (místo `documentation`).
- Než se datová sada načte, přijde záhlaví katalogu („Katalog datových sad“, bez perexu a drobečků).
- Texty pocházejí z dat endpointu. Do stránky je vkládejte jako text (`textContent`), ne jako HTML.
- První událost přijde, až katalog načte data. Posluchač stačí zaregistrovat před načtením skriptu katalogu nebo hned po něm.
- Tip: podle `event.detail.title` můžete měnit i titulek stránky v prohlížeči (`document.title`), jako to dělá portál MF.

</details>

#### Stylování

Katalog používá vzhled [Portálu otevřených dat MF](https://data.mf.gov.cz) podle [designového systému gov.cz](https://designsystem.gov.cz). Bez jakéhokoli nastavení má barvy MF a písmo převezme ze stránky, do které je vložený.

Vzhled lze upravit CSS proměnnými (design tokeny). Stačí je nastavit na prvku `opendata-catalog` nebo na `:root`, katalog je přebírá i přes Shadow DOM. Nejčastěji používané:

```css
opendata-catalog {
  --font-family: Roboto, Arial, sans-serif; /* písmo (výchozí: písmo stránky) */
  --color-text: #262626;           /* základní text */
  --color-heading: #0c1838;        /* nadpisy */
  --color-heading-alt: #0e3578;    /* názvy karet */
  --color-link: #00469b;           /* odkazy */
  --color-primary: #00469b;        /* primární tlačítka */
  --color-primary-hover: #0e3578;  /* primární tlačítka po najetí myší */
  --color-on-primary: #ffffff;     /* text na primárních tlačítkách */
  --color-bg: #ffffff;             /* pozadí */
  --color-bg-tint: #f2f6fc;        /* pozadí karet a štítků */
  --color-border: #e7e7e7;         /* rámečky a oddělovače */
  --color-focus: #007bff;          /* obrys prvku při ovládání klávesnicí */
  --radius-button: 6px;            /* zaoblení tlačítek */
}
```

Úplný seznam tokenů (barvy, typografie, zaoblení, hlášky) je v [`proposal/design/shared/tokens.css`](proposal/design/shared/tokens.css). Výchozí hodnoty pro katalog jsou v [`catalog/src/app/styles/_tokens.scss`](catalog/src/app/styles/_tokens.scss).

**Tmavý režim:** katalog nemá vlastní přepínač, řídí se stránkou. Pro tmavý režim stránka nastaví tokeny na tmavé hodnoty (portál MF to dělá třídou `dark` na `<html>`, hodnoty jsou ve stejném souboru `tokens.css`). Nastavte stránce v tmavém režimu i `color-scheme: dark`, aby byla tmavá i zaškrtávátka a rozbalovací seznamy katalogu.

**Proměnné z verze 1.x** (`--primary`, `--link-color`, `--border-radius`, `--bg-light`) stále fungují, pokud stránka nenastaví odpovídající nový token (`--color-primary`, `--color-link`, `--radius-button`, `--color-bg-tint`). Do budoucna doporučujeme přejít na nové názvy.

## Kde je implementováno

 - Ministerstvo financí (https://data.mf.gov.cz/catalog)

## Vývoj

#### Prerekvizity
  - Znalost TypeScript, HTML, SCSS
  - Znalost Angular 21 (pro drobné opravy netřeba)
  - Node.js 22.12+ nebo 24 (s nvm stačí `nvm use`, verze je v `.nvmrc`)

#### Spuštění

Vývoj katalogu probíhá ve složce `catalog`

##### Instalace balíčků:
```sh
npm install
```

##### Spuštění vývojového serveru na http://localhost:4200
```sh
npm run dev
```

Vývojová stránka (`catalog/src/index.html`) napodobuje stránku katalogu na portálu: písmo Roboto, tokeny portálu a přepínač tmavého režimu. Tokeny se před spuštěním zkopírují z `proposal/design/shared/tokens.css` (složka sdílená s projektem portálu).

##### Spuštění společně s portálem

Portál (repozitář `opendata-portal`) umí místo vydané verze katalogu načíst katalog z vývojového serveru, takže lze proklikat portál i katalog dohromady:

1. Zde ve složce `catalog`: `npm run dev` (katalog na portu 4200).
2. V repozitáři portálu: `CATALOG_DEV=1 docker compose up` (portál na portu 4000, nastavení v `_config_catalog_dev.yml`).
3. Otevřete http://localhost:4000/catalog/. Po změně v katalogu se stránka portálu sama načte znovu.

#### Testy

Testy logiky (hledání, štítky formátů) ve složce `catalog/src/app/lib/*.spec.ts`, spuštění ve složce `catalog`:
```sh
npm test -- --watch=false --browsers=ChromeHeadless
```
Potřebují Chrome; jinou cestu k němu nastavíte proměnnou `CHROME_BIN`.

#### Sestavení balíčku

V kořeni projektu (výsledek je `package/catalog.js`, jeden skript pro vložení do stránky):
```sh
npm install
npm run build:catalog
npm run package
```
