# Katalog otevřených dat

Projekt sdíleného katalogu otevřených dat pro české organizace, který zobrazuje data z vystaveného SPARQL endpointu dle [OFN Ministerstva vnitra](https://ofn.gov.cz/rozhran%C3%AD-katalog%C5%AF-otev%C5%99en%C3%BDch-dat/draft/).

Pro instalaci stačí do HTML stránky vložit HTML tag a skript.

## Použití

#### Kód pro vložení do webu
 
Kód pro vložení do webu si vygenerujte na https://otevrena-data-mfcr.github.io/opendata-catalog/.
 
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
