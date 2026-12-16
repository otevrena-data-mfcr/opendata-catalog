# Portál otevřených dat MF – katalog datových sad

Katalog datových sad (výpis s filtry, detail datové sady, nadřazená datová sada). Data ze SPARQL endpointu `https://data.mf.gov.cz/lod/sparql`. Zbytek webu je samostatný projekt portálu se stejným vzhledem.

- Specifikace: `design/HANDOFF.md` – **přečíst před prací**.
- Návrh stránek (prototypy z Claude Design, ne produkční kód): `design/navrh/*.dc.html`.
- Sdílené tokeny, loga, ikony: `design/shared/`.
- Současná implementace pro inspiraci a dotazy SPARQL: GitHub `otevrena-data-mfcr/opendata-catalog` (Angular 10).
- Katalogová témata ze SPARQL se nemění; data a texty z endpointu zobrazovat doslova.

## Zásady (platí pro celý portál)

- Jazyk webu: **jen čeština**. Kód a komentáře mohou být anglicky.
- Vzhled: gov.cz design system (designsystem.gov.cz, Figma gov-materials 4.7) s mírou volnosti. Barvy, typografie a rozměry **jen z `design/shared/tokens.css`** – žádné vlastní hex barvy.
- Ikony **výhradně z gov-icons 4.7** (`design/shared/icons/`); výjimka je vlastní obrys ČR. Žádné emoji.
- **Tmavý režim** je povinný pro všechny komponenty (třída `dark` / `[data-theme="dark"]`).
- Přístupnost WCAG 2.1 AA (zákon č. 99/2019 Sb.): sémantické HTML, kontrast ≥ 4,5:1, viditelný focus, dotykové cíle ≥ 44 px, `aria-label` u ikonových tlačítek.
- Mobilní zlom 760 px; stránky musí fungovat od 320 px šířky.
- Loga MF jsou v návrhu jen PNG – **použít oficiální SVG z brandcloudu** (světlé i negativní).
- Nevymýšlet obsah: texty v `[hranatých závorkách]` jsou zástupné a doplní je MF.
- Hlavička a patička musí být **shodné s druhým projektem** (portál / katalog) – při změně upravit oba.
