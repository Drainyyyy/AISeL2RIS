<div align="center">
  <img src="res/img/logo.svg" alt="Project Logo" width="200">
  <h1>AISeL2RIS</h1>
  <p>
    A Tampermonkey userscript that turns AIS Electronic Library (AISeL) search exports into cleanly classified, richly annotated, Zotero-ready RIS files—complete with category filtering and individual article selection.
  </p>

  <p>
    <a href="https://github.com/Drainyyyy/AISeL2RIS/releases">
      <img src="https://img.shields.io/github/v/release/Drainyyyy/AISeL2RIS?label=version" alt="Version">
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/github/license/Drainyyyy/AISeL2RIS" alt="License">
    </a>
  </p>
</div>

## Features
* **Native Search Integration:** Injects an **Export RIS** button with live **`Exporting...`** status feedback directly into the AISeL search toolbar and search controls.
* **Accurate Content Classification:** Automatically fixes AISeL's broken native `%0 Journal Article` export tags by classifying every item into its true bibliographic category (`Journal Article`, `Conference Paper`, `Research-in-Progress`, `Workshop / SIG Symposium`, `TREO / Poster`, `Panel / Keynote / Minitrack Intro`, `Preprint / Working Paper / Report`, `Book / Chapter`, or `Video Recording`).
* **Category, Venue, Year & Single-Article Selection:** Filter and select literature via interactive category checkboxes, venue/series groupings (e.g., `ICIS`, `ECIS`, `HICSS`, `AMCIS`, `PACIS`, `MISQ`, `JAIS`, `CAIS`), publication years, quick presets (*Core Literature*, *Journals Only*, *Conferences Only*), or individual article cards with expandable abstracts.
* **Complete Zotero Metadata:** Maps titles, authors, normalized proceedings/journal names, series titles, journal abbreviations, ISSNs, volumes, issues, page ranges, article/paper numbers, conference locations, tracks, abstracts, and URLs—plus optional one-click **Deep Metadata Enrichment** to fetch DOIs, author keywords, PDF links, and author affiliations directly from AISeL item pages.

## Installation

1. Install a userscript manager like [Tampermonkey](https://www.tampermonkey.net/) for your browser (Chrome, Brave, Firefox, Edge, Safari).
2. Install the script directly from GitHub:

**[Install AISeL2RIS (`aisel2ris.user.js`)](https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js)**

*(Alternatively, open `aisel2ris.user.js` in this repository and click **Raw** to trigger Tampermonkey's installation prompt.)*

## How It Works
AISeL's built-in *Bibliography Export* hidden inside Advanced Search outputs raw EndNote Refer text (`search_results-refer.txt`) rather than RIS, frequently mislabels conference proceedings, TREO abstracts, and session recordings as `Journal Article`, and omits generic sub-collection prefixes (such as bare `Research Papers` or `Panels`).

`AISeL2RIS` captures your active AISeL search query and sidebar facets, retrieves the underlying bibliography export stream in the background, normalizes all venue and publication metadata against an AISeL journal & conference registry, and opens an interactive selection modal before downloading a clean UTF-8 `.ris` file tailored for Zotero.

| AISeL Category | RIS `TY` | Zotero Item Type |
| :--- | :--- | :--- |
| Journal Articles (`MISQ`, `JAIS`, `CAIS`, `JIT`, `BISE`, `THCI`, …) | `JOUR` | Journal Article |
| Conference Papers (`ICIS`, `ECIS`, `HICSS`, `AMCIS`, `PACIS`, `WI`, …) | `CONF` | Conference Paper |
| Research-in-Progress & Short Papers | `CONF` | Conference Paper *(tagged `Research-in-Progress`)* |
| Workshops & SIG Symposia (`SIGDSA`, `SIGHCI`, `DIGIT`, `WISP`, …) | `CONF` | Conference Paper *(tagged `Workshop`)* |
| TREOs, Posters & Presentations | `CONF` | Conference Paper *(tagged `TREO`)* |
| Panels, Keynotes & Minitrack Introductions | `CONF` / `JOUR` | Conference Paper / Journal Article |
| Preprints, Working Papers & Reports (`JAIS Preprints`, `Sprouts`, …) | `UNPB` / `RPRT` | Manuscript / Report |
| Books, Chapters & Cases | `CHAP` / `BOOK` | Book Section / Book |
| Video & Session Recordings | `VIDEO` | Video Recording |

## License
Distributed under the MIT License. See `LICENSE` for more information.
