<div align="center">
  <img src="res/img/logo.svg" alt="Project Logo" width="200">
  <h1>AISeL2RIS</h1>
  <p>
    A Tampermonkey userscript that exports <strong>all</strong> AIS Electronic Library (AISeL) search results into cleanly classified, richly annotated, Zotero-ready RIS files—with both AISeL &amp; AISeL2RIS category sorting, selection, and 1-click direct download.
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
* **Complete Search Export (Beyond 25 / 3,000 Limits):** Exports **all** matching search results—not just the 25 items displayed on the current page, and automatically slices across AISeL's native 3,000-record cap with live **`Exporting... (X/Y)`** progress feedback.
* **1-Click Direct Download & Interactive Modal:** Click **Direct RIS** in the AISeL toolbar to immediately download all search hits into a `.ris` file, or click **Export RIS** to inspect, sort, and filter before downloading.
* **Dual Taxonomy (AISeL Types + AISeL2RIS Categories):** Filter, select, and sort by AISeL's coarse container categories (`Journal`, `Conference`, `Series`), AISeL2RIS's scholarly document types, normalized venues (`ICIS`, `ECIS`, `HICSS`, `AMCIS`, `PACIS`, `MISQ`, `JAIS`, `CAIS`, …), publication years, or individual articles.
* **Complete Zotero Metadata:** Maps titles, authors, normalized proceedings/journal names, series titles, journal abbreviations, ISSNs, volumes, issues, page ranges, article/paper numbers, conference locations, tracks, abstracts, and URLs—plus optional **Deep Metadata Enrichment** for DOIs, author keywords, PDF links, and affiliations.

## Installation

1. Install a userscript manager like [Tampermonkey](https://www.tampermonkey.net/) for your browser (Chrome, Brave, Firefox, Edge, Safari).
2. Install the script directly from GitHub:

**[Install AISeL2RIS (`aisel2ris.user.js`)](https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js)**

*(Alternatively, open `aisel2ris.user.js` in this repository and click **Raw** to trigger Tampermonkey's installation prompt.)*

## Why AISeL Categories (`Journal`, `Conference`, `Series`) Differ from AISeL2RIS
AISeL runs on **Elsevier Digital Commons (bepress)**. Its sidebar `Publication Type` facet (`Journal`, `Conference`, `Series`) reflects the **internal database container template** chosen when a collection was created—not the scholarly document type:
* **`Journal` (`ir_journal`):** Uses `/volX/issY/` structure (also includes editorials and comments inside issues).
* **`Conference` (`ir_event`):** Multi-track conference containers (e.g., *HICSS*, newer *ICIS*/*AMCIS*/*ECIS*), which also contain HICSS minitrack introductions, panels, and keynotes.
* **`Series` (`ir_series`):** Flat-numbered series containers (`/slug/number`). Many major conference proceedings (*ECIS 2019–2023*, *PACIS ≤2023*, *Wirtschaftsinformatik*, *ACIS*, *ICEB*, *UKAIS*, *MWAIS*), standalone *TREO* collections, *Sprouts* working papers, and *JAIS Preprints* are hosted in `Series` containers—and AISeL's raw Refer export mislabels them as `%0 Journal Article`.

`AISeL2RIS` preserves AISeL's original `Journal` / `Conference` / `Series` tags for sorting and filtering while mapping every record to its true Zotero RIS reference type:

| AISeL2RIS Category | RIS `TY` | Zotero Item Type |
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
