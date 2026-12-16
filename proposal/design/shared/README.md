# Sdílené podklady – Portál otevřených dat MF

Tato složka je **stejná v obou projektech** (portál i katalog). Pokud v ní něco změníte, změňte to v obou, případně ji později vyčleňte do společného balíčku.

## Obsah

| Soubor / složka | Co to je |
| --- | --- |
| `tokens.css` | Barvy (světlý + tmavý režim), typografie, zaoblení, stíny, rozměry. Sémantické názvy (`--color-…`) i původní názvy z návrhu (`--bg-ffffff`, `--fg-00469b` …), aby šly návrhové soubory číst 1:1. |
| `tokens.json` | Stejné barvy jako JSON (světlý / tmavý). |
| `assets/logo-mf-svetle.png` | Logo MF pro světlý režim – **jen dočasný rastr** |
| `assets/logo-mf-negativ.png` | Negativní logo MF pro tmavý režim – **jen dočasný rastr** |
| `assets/hero-foto.jpg` | Fotografie v úvodním pruhu úvodní stránky |
| `icons/gov-icons/*.svg` | Ikony použité v návrhu, vytažené z Figma souboru gov-icons 4.7 (24×24, `fill="currentColor"`) |
| `icons/bootstrap/*.svg` | Ikony článků Průvodce daty z Bootstrap Icons (základ gov-icons; 16×16) |
| `icons/cz-outline-vlastni.svg` | Vlastní ikona obrysu ČR (téma Hospodaření státu) – jediná výjimka mimo gov-icons |

## Důležité

1. **Loga:** v návrhu jsou obě loga MF jen jako PNG. Pro web je nutné stáhnout **oficiální SVG obou verzí (světlé i negativní) z brandcloudu** a PNG nahradit.
2. **Fotografie v hero:** před spuštěním ověřit práva k užití.
3. **Ikony:** všechny ikony mají být z gov-icons 4.7 (Figma `EXl2IxlE12dkOLdP0sOeap`). Bootstrap verze ikon článků lze později nahradit verzemi z Figmy (tah může být o chlup jiný).
4. **Komponenty** vycházejí z gov-materials 4.7 (Figma `bv3eod8XDi0HgF1AH8ijCO`) a designsystem.gov.cz, s určitou mírou volnosti.

## Typografie

- Písmo **Roboto** 400 / 500 / 700 (Google Fonts).
- Škála: 12 / 14 / 16 / 18 / 20 / 24 / 28 / 32 / 40 / 48 px.
- H1 40 px (mobil 32 px), H2 sekce 32 px (mobil 24 px), název karty 20 px / 500, text 16–18 px, řádkování 1,5.

## Tvary a rozložení

- Karty: zaoblení 16 px, hover stín `0 4px 12px rgba(0,0,0,.2)`; v tmavém režimu místo stínu obrys 2 px `#3771b8`.
- Tlačítka 6 px, štítky formátů 4 px, pilulky (štítky typu, počty) 999 px.
- Obsah max. 1232 px (včetně 24 px okrajů), sekce 72 px nahoře/dole (mobil 48 px).
- Mobilní zlom **760 px**.
- Focus: obrys 2 px `--color-focus`, odsazení 2 px. Vyhledávací pole při focusu mění jen barvu rámečku (bez dalšího prstence).
- Dotykové cíle min. 44 px.

## Štítky formátů dat

Barva je jen doplněk – text formátu je vždy uveden. Řazení na kartě: tabulky → strojově čitelné → dokumenty.

| Skupina | Formáty | Barva |
| --- | --- | --- |
| Tabulky | CSV, XLSX, XLS | zelená (`--fmt-table-*`) |
| Strojově čitelné | JSON, XML, RDF, JSON-LD | modrá (`--fmt-machine-*`) |
| Dokumenty a ostatní | HTML, PDF, DOCX, BIN | šedá (`--fmt-doc-*`) |

Zkratky na kartách: Excel XLSX → XLSX, Excel XLS → XLS, Word DOCX → DOCX, Binary Data → BIN.
