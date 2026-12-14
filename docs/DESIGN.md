# Design rules (ITF portal)

The design canvas is the source of truth: https://claude.ai/artifact/8nbjj1Va1Sdm4uR3nWL5Qt. It has four screens: 1 sign-in, 2 dashboard (ITF / ISW tabs), 3 proforma / tax invoice, and 4 ITF client proposal.

## Tokens (`app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--itf-blue` | #2495D3 | Ina blue: i mark, bars, accents |
| `--itf-blue-text` | #1A6FA3 | Blue for text, links and blue backgrounds behind white text (passes 4.5:1) |
| `--itf-navy` | #0B2A4A | Ink and primary buttons. **No black anywhere** |
| `--itf-ground` | #F3F6F9 | ITF page ground |
| `--itf-isw-ground` | #F4F2EE | ISW warm white (ISW tab, ISW proposals) |
| `--itf-tint` | #E3F0FA | Highlights, totals rows |
| `--itf-alert` | #C2552D | Approvals, low KRA scores |

- **Type:** Poppins only (bundled with `@fontsource/poppins`), Light 300 against Bold 700. Headings are light with one bold word.
- **Width:** content max 1280 px; client proposals 1080 px, with 860 px for reading sections.
- **Touch targets:** at least 44 px.
- **Layouts:** must work from 320 to 1440 px with no sideways scroll (tested at 390 px).

## Brand rules

- Ina SpaceWorks is a brand of Ina TechFM. Every document shows **Ina TechFM Global Solution Pvt. Ltd.** as the issuer. ISW appears as the line "Ina SpaceWorks · interior works by Ina TechFM".
- **Vastu:** no line, swoosh or rule overlaps or caps the logo or the i mark. Swoosh lines run along the bottom of the login page only.
- The i mark is one colour (Ina blue).
- **Dot**, the ISW mascot, appears once, on the ISW tab only, and never near the logo.
- Badge text: "8 years · 12 cities · 46+ sites". Tagline: "Empowering people, enriching assets".
- 2D drawings (ISW proposals) follow the sheet's paperspace orientation, cropped so room details fill the frame.

## Code conventions

- CSS class names are long and prefixed (`itf-…`). A short shared name (`.lb`) once blacked out the ISW proposal page.
- Real `<button>`, `<a href>`, `<input>` with `<label>`. No click handlers on divs.
- Any tile showing sample data shows `<SampleTag>`. Phase tags come from `<PhaseTag>`.
