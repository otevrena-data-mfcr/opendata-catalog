# Katalog otevřených dat

Projekt sdíleného katalogu otevřených dat pro české organizace, který zobrazuje data z vystaveného SPARQL endpointu dle [OFN Ministerstva vnitra](https://ofn.gov.cz/rozhran%C3%AD-katalog%C5%AF-otev%C5%99en%C3%BDch-dat/draft/).

Pro instalaci stačí do HTML stránky vložit HTML tag a skript.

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
| `hide-child` | `false` | `true` skryje ve výpisu podřízené datové sady. |
| `themes-prefix` | všechna témata | Zobrazí jen témata, jejichž IRI začíná touto adresou. |
| `breadcrumbs` | `true` | `false` skryje drobečkovou navigaci katalogu, když ji zobrazuje váš web (viz [Drobečková navigace](#drobečková-navigace)). Od verze 2.0. |

#### Drobečková navigace

Drobečková navigace je řádek odkazů nad obsahem, který ukazuje, kde se návštěvník nachází, např. „Katalog datových sad › MONITOR Státní pokladny › Příloha“. Od verze 2.0 ji katalog umí. Máte dvě možnosti:

**A) Drobečkovou navigaci zobrazuje katalog** (výchozí stav)

Nemusíte nic nastavovat. Katalog zobrazí drobečkovou navigaci sám, nad obsahem:

> Katalog datových sad › MONITOR Státní pokladny › Příloha

**B) Drobečkovou navigaci zobrazuje váš web**

Hodí se, když má váš web vlastní drobečkovou navigaci a chcete, aby na ni katalog navazoval:

> Úvod › Katalog datových sad › MONITOR Státní pokladny › Příloha

Postup:

1. Do prvku `<opendata-catalog>` přidejte `breadcrumbs="false"`. Katalog pak svou drobečkovou navigaci nezobrazí.

   ```html
   <opendata-catalog endpoint="https://data.mf.gov.cz/lod/sparql" breadcrumbs="false"></opendata-catalog>
   ```

2. Do stránky vložte skript, který při každém přechodu v katalogu doplní drobečkovou navigaci vašeho webu. Vložte ho **před** skript katalogu. Upravte v něm `id` seznamu a odkaz na úvodní stránku podle svého webu:

   ```html
   <nav aria-label="Drobečková navigace">
     <ol id="breadcrumbs"></ol>
   </nav>

   <opendata-catalog endpoint="https://data.mf.gov.cz/lod/sparql" breadcrumbs="false"></opendata-catalog>

   <script>
     document.querySelector("opendata-catalog").addEventListener("breadcrumbs-change", function (event) {
       var list = document.getElementById("breadcrumbs");
       var items = event.detail.items;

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

       list.textContent = "";
       addItem("Úvod", "/");
       addItem("Katalog datových sad", items.length ? "#/" : null);
       items.forEach(function (item) { addItem(item.title, item.url); });
     });
   </script>
   <script src="https://cdn.jsdelivr.net/npm/@otevrena-data-mfcr/opendata-catalog@2/package/catalog.js"></script>
   ```

Funkční ukázku obou variant najdete na vývojové stránce [`catalog/src/index.html`](catalog/src/index.html) (tlačítko „Drobečky v portálu“ mezi nimi přepíná). Portál MF používá variantu B.

<details>
<summary>Technické podrobnosti pro vývojáře</summary>

- Katalog při každé změně stránky vyšle na prvku `<opendata-catalog>` událost `breadcrumbs-change`. Událost probublává, lze ji tedy poslouchat i na `document`.
- `event.detail.items` je seznam `{ title, url }` s částí cesty **pod** „Katalogem datových sad“. Úvod webu ani samotný katalog v něm nejsou, ty si doplňuje web.
  - Ve výpisu datových sad je seznam prázdný.
  - Na detailu obsahuje nadřazené datové sady a nakonec aktuální datovou sadu.
  - `url` je odkaz v rámci stránky (např. `#/datasets/…`), u aktuální stránky je `null`.
- Názvy pocházejí z dat endpointu. Do stránky je vkládejte jako text (`textContent`), ne jako HTML.
- První událost přijde, až katalog načte data. Posluchač stačí zaregistrovat před načtením skriptu katalogu nebo hned po něm.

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

**Tmavý režim:** katalog nemá vlastní přepínač, řídí se stránkou. Pro tmavý režim stránka nastaví tokeny na tmavé hodnoty (portál MF to dělá třídou `dark` na `<html>`, hodnoty jsou ve stejném souboru `tokens.css`).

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

#### Sestavení balíčku

V kořeni projektu (výsledek je `package/catalog.js`, jeden skript pro vložení do stránky):
```sh
npm install
npm run build:catalog
npm run package
```
