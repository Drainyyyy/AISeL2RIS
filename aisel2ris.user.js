// ==UserScript==
// @name         AISeL2RIS
// @namespace    https://github.com/Drainyyyy/AISeL2RIS
// @version      1.1.0
// @description  Export all AIS Electronic Library (AISeL) search results (even >3,000) to cleanly classified, Zotero-ready RIS files with AISeL & AISeL2RIS category sorting, selection, and 1-click direct download.
// @author       JR
// @match        https://aisel.aisnet.org/do/search*
// @match        http://aisel.aisnet.org/do/search*
// @icon         https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/res/img/logo.svg
// @updateURL    https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js
// @downloadURL  https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js
// @supportURL   https://github.com/Drainyyyy/AISeL2RIS/issues
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function() {
    'use strict';

    const REPO_URL = "https://github.com/Drainyyyy/AISeL2RIS";
    const SCRIPT_VERSION = "1.1.0";
    console.log(`[AISeL2RIS] v${SCRIPT_VERSION} is active. ${REPO_URL}`);

    // =========================================================================
    // 1. Constants, Brand Assets & AISeL Venue Knowledge Base
    // =========================================================================

    const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="24" height="24" aria-hidden="true"><rect width="128" height="128" rx="24" fill="#1e2a36"/><path d="M30 44V24h22v6h46v14" fill="#e8e1d3"/><path d="M36 44V34h22v4h34v6" fill="#cfc5b0"/><rect x="18" y="44" width="92" height="66" rx="4" fill="#6b4a36"/><rect x="40" y="54" width="48" height="26" rx="2" fill="#e8e1d3" stroke="#c2a66b" stroke-width="3"/><text x="65.5" y="74" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" letter-spacing="3" text-anchor="middle" fill="#1e2a36">RIS</text><path d="M64 84v17M57 94l7 7 7-7M55 107h18" fill="none" stroke="#c2a66b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const DOWNLOAD_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v10M6 9l4 4 4-4M4 16h12"/></svg>`;

    const GITHUB_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>`;

    const SPINNER_SVG = `<svg class="aisel2ris-spin" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10"/></svg>`;

    // AISeL's coarse 3-way container classification (`publication_type` in Digital Commons)
    const AISEL_TYPES = [
        {
            id: "Journal",
            label: "Journal",
            order: 1,
            color: "#0b5cab",
            bg: "#eff6ff",
            border: "#bfdbfe",
            description: "AISeL 'Journal' container (ir_journal): Journals using Volume/Issue structure (including editorials inside issues)."
        },
        {
            id: "Conference",
            label: "Conference",
            order: 2,
            color: "#1e6f50",
            bg: "#ecfdf5",
            border: "#a7f3d0",
            description: "AISeL 'Conference' container (ir_event): Multi-track conference proceedings (also contains HICSS minitrack intros, panels & keynotes)."
        },
        {
            id: "Series",
            label: "Series",
            order: 3,
            color: "#7c3aed",
            bg: "#f5f3ff",
            border: "#ddd6fe",
            description: "AISeL 'Series' container (ir_series): Flat-numbered series — includes many full conferences (e.g. ECIS 2019–2023, PACIS ≤2023, WI, ACIS, ICEB), TREOs, Sprouts working papers & preprints."
        }
    ];

    const AISEL_TYPE_MAP = Object.fromEntries(AISEL_TYPES.map((t) => [t.id, t]));

    // AISeL2RIS fine-grained scholarly categories for clean Zotero RIS import
    const CATEGORIES = [
        {
            id: "journal",
            order: 1,
            label: "Journal Articles",
            shortLabel: "Journal",
            risBadge: "JOUR",
            color: "#0b5cab",
            bg: "#eff6ff",
            border: "#bfdbfe",
            core: true,
            description: "Peer-reviewed & practitioner IS journals (MISQ, JAIS, CAIS, JIT, BISE, THCI, MISQE, etc.)"
        },
        {
            id: "conference",
            order: 2,
            label: "Conference Papers",
            shortLabel: "Conference",
            risBadge: "CONF",
            color: "#1e6f50",
            bg: "#ecfdf5",
            border: "#a7f3d0",
            core: true,
            description: "Full papers in conference proceedings (ICIS, ECIS, HICSS, AMCIS, PACIS, WI, ACIS, etc. — including proceedings stored as AISeL 'Series')"
        },
        {
            id: "rip",
            order: 3,
            label: "Research-in-Progress & Short Papers",
            shortLabel: "RIP / Short",
            risBadge: "CONF",
            color: "#0f766e",
            bg: "#f0fdfa",
            border: "#99f6e4",
            core: true,
            description: "Research-in-Progress (RIP), Emergent Research Forum (ERF), and short papers"
        },
        {
            id: "workshop",
            order: 4,
            label: "Workshops & SIG Symposia",
            shortLabel: "Workshop / SIG",
            risBadge: "CONF",
            color: "#6d28d9",
            bg: "#f5f3ff",
            border: "#ddd6fe",
            core: true,
            description: "Pre-ICIS/ECIS workshops & SIG symposia (SIGDSA, SIGHCI, SIGBD, SIGED, DIGIT, WISP, etc.)"
        },
        {
            id: "treo",
            order: 5,
            label: "TREOs, Posters & Presentations",
            shortLabel: "TREO / Poster",
            risBadge: "CONF",
            color: "#b45309",
            bg: "#fffbeb",
            border: "#fde68a",
            core: false,
            description: "TREO talks, extended abstracts, posters, roundtables & exhibition items"
        },
        {
            id: "panel",
            order: 6,
            label: "Panels, Keynotes & Minitrack Intros",
            shortLabel: "Panel / Intro",
            risBadge: "CONF/JOUR",
            color: "#9a3412",
            bg: "#fff7ed",
            border: "#fed7aa",
            core: false,
            description: "Panel descriptions, keynotes, editorials, and HICSS minitrack introductions"
        },
        {
            id: "preprint",
            order: 7,
            label: "Preprints, Working Papers & Reports",
            shortLabel: "Preprint / Report",
            risBadge: "UNPB/RPRT",
            color: "#475569",
            bg: "#f8fafc",
            border: "#cbd5e1",
            core: false,
            description: "JAIS preprints, Sprouts working papers, institutional directories & technical reports"
        },
        {
            id: "book",
            order: 8,
            label: "Books, Chapters & Cases",
            shortLabel: "Book / Chapter",
            risBadge: "CHAP/BOOK",
            color: "#4338ca",
            bg: "#eef2ff",
            border: "#c7d2fe",
            core: true,
            description: "AIS Books, monographs, book chapters, and teaching cases"
        },
        {
            id: "video",
            order: 9,
            label: "Video & Session Recordings",
            shortLabel: "Video",
            risBadge: "VIDEO",
            color: "#be123c",
            bg: "#fff1f2",
            border: "#fecdd3",
            core: false,
            description: "Recorded conference sessions, talks, and panel videos"
        },
        {
            id: "other",
            order: 10,
            label: "Other Repository Items",
            shortLabel: "Other",
            risBadge: "GEN",
            color: "#52525b",
            bg: "#f4f4f5",
            border: "#d4d4d8",
            core: false,
            description: "Miscellaneous archival items"
        }
    ];

    const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

    const JOURNAL_BY_SLUG = {
        misq: { title: "Management Information Systems Quarterly", abbr: "MISQ", issn: "0276-7783", publisher: "Management Information Systems Research Center, University of Minnesota" },
        jais: { title: "Journal of the Association for Information Systems", abbr: "JAIS", issn: "1536-9323", publisher: "Association for Information Systems" },
        cais: { title: "Communications of the Association for Information Systems", abbr: "CAIS", issn: "1529-3181", publisher: "Association for Information Systems" },
        thci: { title: "AIS Transactions on Human-Computer Interaction", abbr: "THCI", issn: "1944-3900", publisher: "Association for Information Systems" },
        aisthci: { title: "AIS Transactions on Human-Computer Interaction", abbr: "THCI", issn: "1944-3900", publisher: "Association for Information Systems" },
        trr: { title: "AIS Transactions on Replication Research", abbr: "TRR", issn: "2331-1231", publisher: "Association for Information Systems" },
        aistrr: { title: "AIS Transactions on Replication Research", abbr: "TRR", issn: "2331-1231", publisher: "Association for Information Systems" },
        misqe: { title: "MIS Quarterly Executive", abbr: "MISQE", issn: "1540-1960", publisher: "Association for Information Systems" },
        jit: { title: "Journal of Information Technology", abbr: "JIT", issn: "0268-3962", publisher: "SAGE Publications" },
        bise: { title: "Business & Information Systems Engineering", abbr: "BISE", issn: "2363-7005", publisher: "Springer" },
        ejis: { title: "European Journal of Information Systems", abbr: "EJIS", issn: "0960-085X", publisher: "Taylor & Francis" },
        isj: { title: "Information Systems Journal", abbr: "ISJ", issn: "1350-1917", publisher: "Wiley" },
        jsis: { title: "Journal of Strategic Information Systems", abbr: "JSIS", issn: "0963-8687", publisher: "Elsevier" },
        pajais: { title: "Pacific Asia Journal of the Association for Information Systems", abbr: "PAJAIS", issn: "1943-7544", publisher: "Association for Information Systems" },
        ajis: { title: "The Australasian Journal of Information Systems", abbr: "AJIS", issn: "1449-8618", publisher: "Australian Computer Society" },
        sjis: { title: "Scandinavian Journal of Information Systems", abbr: "SJIS", issn: "0905-0167", publisher: "IRIS Association" },
        jise: { title: "Journal of Information Systems Education", abbr: "JISE", issn: "2574-3872", publisher: "ISCAP" },
        jitta: { title: "Journal of Information Technology Theory and Application", abbr: "JITTA", issn: "1532-3416", publisher: "Association for Information Systems" },
        ijispm: { title: "International Journal of Information Systems and Project Management", abbr: "IJISPM", issn: "2182-7796", publisher: "Association for Information Systems" },
        jmwais: { title: "Journal of the Midwest Association for Information Systems", abbr: "JMWAIS", issn: "2472-8818", publisher: "Midwest Association for Information Systems" },
        jsais: { title: "The Journal of the Southern Association for Information Systems", abbr: "JSAIS", issn: "2325-4688", publisher: "Southern Association for Information Systems" },
        itd: { title: "Information Technology for Development", abbr: "ITD", issn: "0268-1102", publisher: "Taylor & Francis" },
        sim: { title: "Systèmes d'Information et Management", abbr: "SIM", issn: "1260-4984", publisher: "ESKA", lang: "fr" },
        relcasi: { title: "Revista Latinoamericana y del Caribe de la Asociación de Sistemas de Información", abbr: "RELCASI", issn: "2327-5839", publisher: "Association for Information Systems" },
        emarkets: { title: "Electronic Markets", abbr: "EM", issn: "1019-6781", publisher: "Springer" }
    };

    const CONFERENCE_SERIES = [
        { pattern: /^(?:treos_)?icis(\d{2,4})?/i, code: "ICIS", series: "International Conference on Information Systems (ICIS)", publisher: "Association for Information Systems" },
        { pattern: /^(?:treos_)?ecis(\d{2,4})?/i, code: "ECIS", series: "European Conference on Information Systems (ECIS)", publisher: "Association for Information Systems" },
        { pattern: /^(?:treos_)?amcis(\d{2,4})?/i, code: "AMCIS", series: "Americas Conference on Information Systems (AMCIS)", publisher: "Association for Information Systems" },
        { pattern: /^(?:treos_)?pacis(\d{2,4})?/i, code: "PACIS", series: "Pacific Asia Conference on Information Systems (PACIS)", publisher: "Association for Information Systems" },
        { pattern: /^hicss[-_]?(\d{2,4})?/i, code: "HICSS", series: "Hawaii International Conference on System Sciences (HICSS)", publisher: "Hawaii International Conference on System Sciences" },
        { pattern: /^wi(\d{2,4})?/i, code: "WI", series: "Internationale Tagung Wirtschaftsinformatik (WI)", publisher: "Association for Information Systems" },
        { pattern: /^acis(\d{2,4})?/i, code: "ACIS", series: "Australasian Conference on Information Systems (ACIS)", publisher: "Association for Information Systems" },
        { pattern: /^bled(\d{2,4})?/i, code: "BLED", series: "Bled eConference", publisher: "University of Maribor Press" },
        { pattern: /^isd(\d{2,4})?/i, code: "ISD", series: "International Conference on Information Systems Development (ISD)", publisher: "Association for Information Systems" },
        { pattern: /^mcis(\d{2,4})?/i, code: "MCIS", series: "Mediterranean Conference on Information Systems (MCIS)", publisher: "Association for Information Systems" },
        { pattern: /^scis(\d{2,4})?/i, code: "SCIS", series: "Scandinavian Conference on Information Systems (SCIS)", publisher: "Association for Information Systems" },
        { pattern: /^iris(\d{2,4})?/i, code: "IRIS", series: "Information Systems Research Seminar in Scandinavia (IRIS)", publisher: "IRIS Association" },
        { pattern: /^ukais(\d{2,4})?/i, code: "UKAIS", series: "UK Academy for Information Systems Conference (UKAIS)", publisher: "UK Academy for Information Systems" },
        { pattern: /^mwais(\d{2,4})?/i, code: "MWAIS", series: "Midwest Association for Information Systems Conference (MWAIS)", publisher: "Midwest Association for Information Systems" },
        { pattern: /^sais(\d{2,4})?/i, code: "SAIS", series: "Southern Association for Information Systems Conference (SAIS)", publisher: "Southern Association for Information Systems" },
        { pattern: /^neais(\d{2,4})?/i, code: "NEAIS", series: "Northeast Association for Information Systems Conference (NEAIS)", publisher: "Association for Information Systems" },
        { pattern: /^capsi(\d{2,4})?/i, code: "CAPSI", series: "Conferência da Associação Portuguesa de Sistemas de Informação (CAPSI)", publisher: "Associação Portuguesa de Sistemas de Informação" },
        { pattern: /^confirm(\d{2,4})?/i, code: "CONF-IRM", series: "International Conference on Information Resources Management (CONF-IRM)", publisher: "Association for Information Systems" },
        { pattern: /^iceb(\d{2,4})?/i, code: "ICEB", series: "International Conference on Electronic Business (ICEB)", publisher: "International Consortium for Electronic Business" },
        { pattern: /^whiceb(\d{2,4})?/i, code: "WHICEB", series: "Wuhan International Conference on E-Business (WHICEB)", publisher: "Association for Information Systems" },
        { pattern: /^itais(\d{2,4})?/i, code: "ItAIS", series: "Italian Chapter of AIS Conference (ItAIS)", publisher: "Italian Chapter of AIS" },
        { pattern: /^menacis(\d{2,4})?/i, code: "MENACIS", series: "Middle East & North Africa Conference for Information Systems (MENACIS)", publisher: "Association for Information Systems" },
        { pattern: /^saudicis(\d{2,4})?/i, code: "SaudiCIS", series: "Saudi Conference on Information Systems (SaudiCIS)", publisher: "Association for Information Systems" },
        { pattern: /^cacais(\d{2,4})?/i, code: "CACAIS", series: "Central Asia Chapter of AIS Conference (CACAIS)", publisher: "Association for Information Systems" },
        { pattern: /^isla(\d{2,4})?/i, code: "ISLA", series: "Information Systems in Latin America Conference (ISLA)", publisher: "Association for Information Systems" },
        { pattern: /^irais(\d{2,4})?/i, code: "IRAIS", series: "Iran Chapter of AIS Conference (IRAIS)", publisher: "Association for Information Systems" },
        { pattern: /^asac(\d{2,4})?/i, code: "ASAC", series: "Administrative Sciences Association of Canada Conference (ASAC)", publisher: "Administrative Sciences Association of Canada" },
        { pattern: /^icdss(\d{2,4})?/i, code: "ICDSS", series: "International Conference on Decision Support Systems (ICDSS)", publisher: "Association for Information Systems" },
        { pattern: /^bigs(\d{2,4})?/i, code: "BIGS", series: "Business Information Systems & Global Challenges Conference (BIGS)", publisher: "Association for Information Systems" },
        { pattern: /^sigdsa(\d{2,4})?/i, code: "SIGDSA", series: "Pre-ICIS SIGDSA Symposium", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^sighci(\d{2,4})?/i, code: "SIGHCI", series: "AIS SIGHCI Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^sigbd(\d{2,4})?/i, code: "SIGBD", series: "AIS Special Interest Group on Big Data Workshop (SIGBD)", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^siged(\d{2,4})?/i, code: "SIGED", series: "AIS SIGED International Conference on IS Education and Research", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^(?:sprouts_proceedings_)?sigsvc[_]?(\d{2,4})?/i, code: "SIGSVC", series: "AIS SIGSVC Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^wisp(\d{2,4})?/i, code: "WISP", series: "Workshop on Information Security and Privacy (WISP)", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^digit(\d{2,4})?/i, code: "DIGIT", series: "Workshop on Information Technologies and Systems / DIGIT Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^globdev(\d{2,4})?/i, code: "GlobDev", series: "SIG GlobDev Annual Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^irwitpm(\d{2,4})?/i, code: "IRWITPM", series: "International Research Workshop on IT Project Management (IRWITPM)", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^aiswn(\d{2,4})?/i, code: "AISWN", series: "AISWN International Research Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^oisiworkshop(\d{2,4})?/i, code: "OISI", series: "OISI Workshop", publisher: "Association for Information Systems", isWorkshop: true },
        { pattern: /^icis_risques(\d{2,4})?/i, code: "FRAIS", series: "Pre-ICIS FRAIS Workshop", publisher: "Association for Information Systems", isWorkshop: true }
    ];

    const MONTHS = {
        january: "01", jan: "01",
        february: "02", feb: "02",
        march: "03", mar: "03",
        april: "04", apr: "04",
        may: "05",
        june: "06", jun: "06",
        july: "07", jul: "07",
        august: "08", aug: "08",
        september: "09", sep: "09", sept: "09",
        october: "10", oct: "10",
        november: "11", nov: "11",
        december: "12", dec: "12"
    };

    const REFER_EXPORT_LIMIT = 3000;
    const SLICE_CONCURRENCY = 4;
    const ENRICH_CONCURRENCY = 6;
    const RENDER_BATCH_SIZE = 100;

    // =========================================================================
    // 2. Passive Search Query Tracking & Full-Export Batching (>3,000 Support)
    // =========================================================================

    let lastObservedResultsJsonUrl = null;

    function captureResultsUrl(candidateUrl) {
        if (!candidateUrl || typeof candidateUrl !== "string") return;
        if (candidateUrl.includes("/do/search/results/json")) {
            try {
                lastObservedResultsJsonUrl = new URL(candidateUrl, window.location.origin).href;
            } catch {
                // Ignore malformed URLs
            }
        }
    }

    if (typeof performance !== "undefined" && typeof performance.getEntriesByType === "function") {
        for (const entry of performance.getEntriesByType("resource")) {
            captureResultsUrl(entry.name);
        }
    }

    // Hook XHR immediately at `document-start` so every YUI3 search/facet call is captured
    const origXhrOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        captureResultsUrl(typeof url === "string" ? url : String(url ?? ""));
        return origXhrOpen.call(this, method, url, ...rest);
    };

    /**
     * Extracts clean, authoritative search parameters (`URLSearchParams`) for the current AISeL search,
     * avoiding AISeL's YUI3 pushState bug (`&facet=p&facet=u...` single-character params).
     */
    function extractCleanSearchParams() {
        const clean = new URLSearchParams();

        const appendParamSafely = (k, v) => {
            if (!k || v === undefined || v === null) return;
            const strVal = String(v).trim();
            if (!strVal) return;
            if (k === "start" || k === "format" || k === "dlt" || k === "callback" || k === "search" || k === "query") return;
            // Filter out YUI3's broken character-by-character pushState facet bug (valid facets always look like `field:value`)
            if (k === "facet" && (!strVal.includes(":") || strVal.length < 3)) return;
            clean.append(k, strVal);
        };

        // Priority 1: Live XHR URL issued by AISeL's YUI3 search engine
        if (lastObservedResultsJsonUrl) {
            const xhrParams = new URL(lastObservedResultsJsonUrl, window.location.origin).searchParams;
            for (const [k, v] of xhrParams.entries()) {
                appendParamSafely(k, v);
            }
        } else {
            // Priority 2: Canonical `return_to` URL encoded in `#save-search-submit` if present
            let sourceParams = null;
            const saveLink = document.querySelector("a#save-search-submit[href]");
            if (saveLink) {
                try {
                    const loginUrl = new URL(saveLink.href, window.location.origin);
                    const returnTo = loginUrl.searchParams.get("return_to");
                    if (returnTo) {
                        sourceParams = new URL(returnTo, window.location.origin).searchParams;
                    }
                } catch {
                    sourceParams = null;
                }
            }

            const advForm = document.querySelector("#advanced-search form, form#advanced-search");
            const isOnAdvancedPage = window.location.pathname.includes("/advanced") && advForm;

            if (isOnAdvancedPage) {
                const formData = new FormData(advForm);
                for (const [k, v] of formData.entries()) {
                    appendParamSafely(k, v);
                }
            } else {
                const urlParams = sourceParams || new URL(window.location.href).searchParams;
                for (const [k, v] of urlParams.entries()) {
                    appendParamSafely(k, v);
                }
                // Merge hidden `.facet-hidden` inputs maintained by YUI3 inside `#basic-search-form`
                const existingFacets = new Set(clean.getAll("facet"));
                for (const hiddenFacet of document.querySelectorAll('form#basic-search-form input.facet-hidden[name="facet"]')) {
                    const fv = (hiddenFacet.value || "").trim();
                    if (fv && fv.includes(":") && !existingFacets.has(fv)) {
                        clean.append("facet", fv);
                        existingFacets.add(fv);
                    }
                }
            }
        }

        // Ensure `q` fallback from visible search inputs if still absent
        if (!clean.has("q")) {
            const qInput = document.querySelector('#simple-search, #search-string, input[name="q"]');
            if (qInput && qInput.value.trim()) {
                clean.set("q", qInput.value.trim());
            }
        }

        if (!clean.has("context") && !clean.has("fq")) {
            clean.set("context", "509156");
        }
        if (!clean.has("sort")) {
            clean.set("sort", "score");
        }

        return clean;
    }

    function buildEndpointUrl(endpointPath, baseParams, extraFacets = [], startOffset = 0) {
        const u = new URL(endpointPath, window.location.origin);
        const existingFacets = new Set();

        for (const [k, v] of baseParams.entries()) {
            u.searchParams.append(k, v);
            if (k === "facet") existingFacets.add(v);
        }
        for (const ef of extraFacets) {
            if (ef && !existingFacets.has(ef)) {
                u.searchParams.append("facet", ef);
                existingFacets.add(ef);
            }
        }
        u.searchParams.set("start", String(startOffset));
        if (endpointPath.endsWith("/refer")) {
            u.searchParams.set("dlt", `Export${Math.floor(10000 + Math.random() * 89999)}`);
        }
        return u.href;
    }

    /**
     * Parses Solr `facet_fields` regardless of whether Digital Commons returns
     * `[val, count, val, count]`, `[[val, count], ...]`, or `{ val: count }`.
     */
    function parseSolrFacetCounts(rawField) {
        const result = [];
        if (!rawField) return result;

        if (Array.isArray(rawField)) {
            if (rawField.length > 0 && Array.isArray(rawField[0])) {
                for (const [name, cnt] of rawField) {
                    const n = Number(cnt);
                    if (name && n > 0) result.push({ value: String(name), count: n });
                }
            } else if (rawField.length > 0 && typeof rawField[0] === "object" && rawField[0] !== null) {
                for (const entry of rawField) {
                    const name = entry.name ?? entry.value ?? entry.label;
                    const n = Number(entry.count ?? 0);
                    if (name && n > 0) result.push({ value: String(name), count: n });
                }
            } else {
                for (let i = 0; i + 1 < rawField.length; i += 2) {
                    const name = rawField[i];
                    const n = Number(rawField[i + 1]);
                    if (name && n > 0) result.push({ value: String(name), count: n });
                }
            }
        } else if (typeof rawField === "object") {
            for (const [name, cnt] of Object.entries(rawField)) {
                const n = Number(cnt);
                if (name && n > 0) result.push({ value: name, count: n });
            }
        }
        return result;
    }

    async function fetchSearchJsonMeta(baseParams, extraFacets, startOffset, userSignal) {
        const url = buildEndpointUrl("/do/search/results/json", baseParams, extraFacets, startOffset);
        const signal = userSignal
            ? AbortSignal.any([userSignal, AbortSignal.timeout(30000)])
            : AbortSignal.timeout(30000);
        const resp = await fetch(url, { credentials: "same-origin", signal });
        if (!resp.ok) {
            throw new Error(`AISeL JSON search endpoint returned HTTP ${resp.status}`);
        }
        const data = await resp.json();
        return {
            numFound: Number(data.num_found ?? 0),
            docs: Array.isArray(data.docs) ? data.docs : [],
            facetFields: data.facet_counts?.facet_fields || {}
        };
    }

    async function fetchReferBatch(baseParams, extraFacets, startOffset, userSignal) {
        const url = buildEndpointUrl("/do/search/results/refer", baseParams, extraFacets, startOffset);
        const signal = userSignal
            ? AbortSignal.any([userSignal, AbortSignal.timeout(60000)])
            : AbortSignal.timeout(60000);
        const resp = await fetch(url, { credentials: "same-origin", signal });
        if (!resp.ok) {
            throw new Error(`AISeL export endpoint returned HTTP ${resp.status}`);
        }
        const text = await resp.text();
        return parseReferExport(text);
    }

    async function runPool(items, concurrency, workerFn) {
        let idx = 0;
        const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
            while (idx < items.length) {
                const current = idx++;
                await workerFn(items[current], current);
            }
        });
        await Promise.all(runners);
    }

    function getRawRecordDedupKey(raw) {
        const u = normalizeAiselUrl((raw["%U"] || [])[0] || "");
        if (u) return u;
        const t = cleanWhitespace((raw["%T"] || []).join(" ")).toLowerCase();
        const a = cleanWhitespace((raw["%A"] || [])[0] || "").toLowerCase();
        const d = cleanWhitespace((raw["%D"] || [])[0] || "");
        return `${t}|${a}|${d}`;
    }

    /**
     * Fetches ALL matching records for the active AISeL search (bypassing both the 25-per-page view
     * AND the 3,000-record single-export cap) while tagging every record with its exact AISeL
     * `Publication Type` (`Journal`, `Conference`, or `Series`).
     */
    async function fetchAllSearchRecords(onProgress, userSignal) {
        const baseParams = extractCleanSearchParams();
        const pdfMap = harvestVisibleDomPdfLinks();

        // 1. Inspect total count & AISeL `publication_type` facet distribution via JSON endpoint
        let initialMeta = null;
        try {
            initialMeta = await fetchSearchJsonMeta(baseParams, [], 0, userSignal);
            for (const doc of initialMeta.docs) {
                if (doc.url && doc.download_format === "pdf" && doc.download_link) {
                    pdfMap.set(normalizeAiselUrl(doc.url), normalizeAiselUrl(doc.download_link));
                }
            }
        } catch {
            // Fallback gracefully to direct Refer export if JSON endpoint is unavailable
            initialMeta = null;
        }

        const totalExpected = initialMeta?.numFound ?? getTotalResultsOnPage() ?? 0;
        if (initialMeta && totalExpected === 0) {
            return { records: [], totalExpected: 0 };
        }

        if (totalExpected > 0) {
            onProgress?.(0, totalExpected);
        }

        // Determine whether user already filtered by `publication_type` in AISeL sidebar
        const activeFacets = baseParams.getAll("facet");
        const existingPubTypeFacet = activeFacets.find((f) => f.startsWith("publication_type:"));

        let typeSlices = [];
        if (existingPubTypeFacet) {
            const explicitType = existingPubTypeFacet.split(":")[1] || "";
            typeSlices = [{ aiselType: explicitType, count: totalExpected || REFER_EXPORT_LIMIT, extraFacets: [] }];
        } else if (initialMeta) {
            const pubTypeCounts = parseSolrFacetCounts(initialMeta.facetFields.publication_type);
            if (pubTypeCounts.length > 0) {
                typeSlices = pubTypeCounts.map((pt) => ({
                    aiselType: pt.value,
                    count: pt.count,
                    extraFacets: [`publication_type:${pt.value}`]
                }));
            }
        }

        if (typeSlices.length === 0) {
            typeSlices = [{ aiselType: "", count: totalExpected || REFER_EXPORT_LIMIT, extraFacets: [] }];
        }

        const masterMap = new Map();
        const mergeBatch = (rawList, aiselType) => {
            let added = 0;
            for (const raw of rawList) {
                if (aiselType && !raw._aiselType) {
                    raw._aiselType = aiselType;
                }
                const key = getRawRecordDedupKey(raw);
                if (!masterMap.has(key)) {
                    masterMap.set(key, raw);
                    added++;
                } else if (aiselType && !masterMap.get(key)._aiselType) {
                    masterMap.get(key)._aiselType = aiselType;
                }
            }
            if (added > 0) {
                onProgress?.(masterMap.size, Math.max(totalExpected, masterMap.size));
            }
            return added;
        };

        // 2. Fetch each AISeL `publication_type` slice completely (splitting >3,000 slices automatically)
        await Promise.all(
            typeSlices.map(async (slice) => {
                const firstBatch = await fetchReferBatch(baseParams, slice.extraFacets, 0, userSignal);
                mergeBatch(firstBatch, slice.aiselType);

                if (slice.count <= REFER_EXPORT_LIMIT || firstBatch.length < REFER_EXPORT_LIMIT - 10) {
                    return;
                }

                // Slice exceeds 3,000 records: probe whether `/refer` honors `start=3000`
                const probeBatch = await fetchReferBatch(baseParams, slice.extraFacets, REFER_EXPORT_LIMIT, userSignal);
                const probeAdded = mergeBatch(probeBatch, slice.aiselType);

                if (probeAdded > 0) {
                    // `/refer` supports `start` pagination directly
                    const remainingOffsets = [];
                    for (let offset = REFER_EXPORT_LIMIT * 2; offset < slice.count; offset += REFER_EXPORT_LIMIT) {
                        remainingOffsets.push(offset);
                    }
                    await runPool(remainingOffsets, SLICE_CONCURRENCY, async (offset) => {
                        const batch = await fetchReferBatch(baseParams, slice.extraFacets, offset, userSignal);
                        mergeBatch(batch, slice.aiselType);
                    });
                } else {
                    // `/refer` ignored `start=3000`: slice by `publication_year` facet counts to capture all records
                    const sliceMeta = slice.extraFacets.length > 0
                        ? await fetchSearchJsonMeta(baseParams, slice.extraFacets, 0, userSignal)
                        : initialMeta;
                    const yearBuckets = parseSolrFacetCounts(sliceMeta?.facetFields?.publication_year);

                    await runPool(yearBuckets, SLICE_CONCURRENCY, async (yrEntry) => {
                        const yrFacets = [...slice.extraFacets, `publication_year:${yrEntry.value}`];
                        if (yrEntry.count <= REFER_EXPORT_LIMIT) {
                            const yrBatch = await fetchReferBatch(baseParams, yrFacets, 0, userSignal);
                            mergeBatch(yrBatch, slice.aiselType);
                        } else {
                            // Sub-slice an unusually large single year by `publication_facet`
                            const yrMeta = await fetchSearchJsonMeta(baseParams, yrFacets, 0, userSignal);
                            const venueBuckets = parseSolrFacetCounts(yrMeta.facetFields.publication_facet);
                            for (const vb of venueBuckets) {
                                const vBatch = await fetchReferBatch(
                                    baseParams,
                                    [...yrFacets, `publication_facet:${vb.value}`],
                                    0,
                                    userSignal
                                );
                                mergeBatch(vBatch, slice.aiselType);
                            }
                        }
                    });
                }
            })
        );

        // Safety net: if any un-faceted items remained when totalExpected <= 3,000, merge base pass
        if (totalExpected > 0 && totalExpected <= REFER_EXPORT_LIMIT && masterMap.size < totalExpected && typeSlices.length > 1) {
            const fallbackBatch = await fetchReferBatch(baseParams, [], 0, userSignal);
            mergeBatch(fallbackBatch, "");
        }

        const rawRecords = [...masterMap.values()];
        const records = rawRecords.map((raw, idx) => classifyAndNormalizeRecord(raw, idx, pdfMap));
        return { records, totalExpected: Math.max(totalExpected, records.length) };
    }

    function harvestVisibleDomPdfLinks() {
        const pdfMap = new Map();
        for (const item of document.querySelectorAll("#results-list .result")) {
            const titleAnchor = item.querySelector(".title a[href]");
            const pdfAnchor = item.querySelector(".download.pdf a[href], a.pdf[href]");
            if (titleAnchor && pdfAnchor) {
                pdfMap.set(normalizeAiselUrl(titleAnchor.href), normalizeAiselUrl(pdfAnchor.href));
            }
        }
        return pdfMap;
    }

    function getTotalResultsOnPage() {
        const subHeader = document.querySelector("#results-sub-header");
        if (!subHeader) return null;
        const strongs = subHeader.querySelectorAll("strong");
        if (strongs.length >= 2) {
            const total = parseInt(strongs[1].textContent.replace(/[^0-9]/g, ""), 10);
            return Number.isFinite(total) ? total : null;
        }
        if (strongs.length === 1 && /Exported/i.test(subHeader.textContent)) {
            const total = parseInt(strongs[0].textContent.replace(/[^0-9]/g, ""), 10);
            return Number.isFinite(total) ? total : null;
        }
        return null;
    }

    // =========================================================================
    // 3. Parsing, Classification & Metadata Normalization Engine
    // =========================================================================

    function normalizeAiselUrl(rawUrl) {
        if (!rawUrl) return "";
        const trimmed = rawUrl.trim();
        try {
            const u = new URL(trimmed, "https://aisel.aisnet.org");
            if (u.hostname === "aisel.aisnet.org" && u.protocol === "http:") {
                u.protocol = "https:";
            }
            return u.href.replace(/\/+$/, "");
        } catch {
            return trimmed.replace(/^http:\/\/aisel\.aisnet\.org/i, "https://aisel.aisnet.org");
        }
    }

    function cleanWhitespace(str) {
        return (str || "").replace(/\s+/g, " ").trim();
    }

    function parseReferExport(referText) {
        if (!referText || !referText.trim()) return [];

        const lines = referText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
        const rawRecords = [];
        let current = null;
        let lastTag = null;
        let sawBlankLine = false;

        for (const rawLine of lines) {
            if (!rawLine.trim()) {
                sawBlankLine = true;
                continue;
            }

            const tagMatch = rawLine.match(/^(%[A-Za-z0-9])\s?(.*)$/);
            if (tagMatch) {
                const [, tag, val] = tagMatch;
                const startsNewRecord = !current || (sawBlankLine && (tag === "%T" || (tag === "%0" && current["%T"])));
                if (startsNewRecord) {
                    if (current && (current["%T"] || current["%U"])) {
                        rawRecords.push(current);
                    }
                    current = {};
                }
                sawBlankLine = false;
                lastTag = tag;
                if (!current[tag]) current[tag] = [];
                current[tag].push(val.trim());
            } else if (current && lastTag) {
                const arr = current[lastTag];
                const sep = (sawBlankLine && lastTag === "%X") ? "\n\n" : " ";
                arr[arr.length - 1] = `${arr[arr.length - 1]}${sep}${rawLine.trim()}`;
                sawBlankLine = false;
            }
        }

        if (current && (current["%T"] || current["%U"])) {
            rawRecords.push(current);
        }

        return rawRecords;
    }

    function parseUrlMetadata(url) {
        const info = {
            slug: "",
            volume: "",
            issue: "",
            articleNumber: "",
            track: "",
            pathSegments: [],
            citationKey: ""
        };
        if (!url) return info;

        try {
            const u = new URL(url);
            const segs = u.pathname.split("/").filter(Boolean);
            info.pathSegments = segs;
            if (segs.length > 0) {
                info.slug = segs[0].toLowerCase();
            }

            const volMatch = u.pathname.match(/\/vol(\d+)\/iss(\d+)\/(\d+)/i);
            if (volMatch) {
                info.volume = volMatch[1];
                info.issue = volMatch[2];
                info.articleNumber = volMatch[3];
            } else if (segs.length >= 2 && /^\d+$/.test(segs.at(-1))) {
                info.articleNumber = segs.at(-1);
                const middle = segs.slice(1, -1).filter(
                    (s) => !/^(proceedings\d*|paper|papers|generalpresentations|presentations|treos?|treospds|rip|researchinprogress|erf|shortpapers|panels|keynotes|posters|roundtablepresentations|workshops?|pdw)$/i.test(s)
                );
                if (middle.length > 0) {
                    const uniqueMiddle = [...new Set(middle.map((s) => humanizeTrackSlug(s)))].filter(Boolean);
                    info.track = uniqueMiddle.join(" / ");
                }
            }

            info.citationKey = `aisel-${segs.join("-")}`.replace(/[^A-Za-z0-9_-]/g, "");
        } catch {
            // Keep defaults
        }
        return info;
    }

    function humanizeTrackSlug(slug) {
        if (!slug) return "";
        return slug
            .replace(/^track\d+[_-]?/i, "")
            .replace(/[_-]+/g, " ")
            .replace(/\b([a-z])/g, (m) => m.toUpperCase())
            .trim();
    }

    function parseAiselDate(rawYear, rawDateStr, urlSlug) {
        let year = "";
        let month = "";
        let day = "";

        const cleanYear = cleanWhitespace(rawYear);
        if (/^\d{4}$/.test(cleanYear)) {
            year = cleanYear;
        }

        const cleanDate = cleanWhitespace(rawDateStr);
        if (cleanDate) {
            const mdy = cleanDate.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
            if (mdy) {
                month = MONTHS[mdy[1].toLowerCase()] || "";
                day = mdy[2].padStart(2, "0");
                if (!year) year = mdy[3];
            } else {
                const slashMy = cleanDate.match(/^(\d{1,2})\/(\d{4})$/);
                const slashYmd = cleanDate.match(/^(\d{4})\/(\d{1,2})(?:\/(\d{1,2}))?$/);
                if (slashMy) {
                    month = slashMy[1].padStart(2, "0");
                    if (!year) year = slashMy[2];
                } else if (slashYmd) {
                    if (!year) year = slashYmd[1];
                    month = slashYmd[2].padStart(2, "0");
                    if (slashYmd[3]) day = slashYmd[3].padStart(2, "0");
                } else {
                    const yrInDate = cleanDate.match(/\b(19\d{2}|20\d{2})\b/);
                    if (yrInDate && !year) year = yrInDate[1];
                }
            }
        }

        if (!year && urlSlug) {
            const slugYr = urlSlug.match(/(19\d{2}|20\d{2})/);
            if (slugYr) year = slugYr[1];
        }

        const risDate = year ? `${year}/${month}/${day}/` : "";
        return { year, month, day, risDate };
    }

    function parsePages(rawPages) {
        const clean = cleanWhitespace(rawPages);
        if (!clean) return { startPage: "", endPage: "" };
        const rangeMatch = clean.match(/^([A-Za-z0-9]+)\s*[-–—]\s*([A-Za-z0-9]+)$/);
        if (rangeMatch) {
            return { startPage: rangeMatch[1], endPage: rangeMatch[2] };
        }
        return { startPage: clean, endPage: "" };
    }

    /**
     * Infers AISeL's coarse Digital Commons container type (`Journal`, `Conference`, `Series`)
     * whenever not already stamped directly from AISeL's `publication_type` Solr facet.
     * In Digital Commons:
     * - `ir_journal` uses `/volX/issY/Z` -> `Journal`
     * - `ir_series` uses flat `/slug/Z` and emits `%0 Journal Article` in Refer -> `Series`
     * - `ir_event` uses multi-track `/slug/track/.../Z` and omits `%0` -> `Conference`
     */
    function inferAiselContainerType(rawType, isJournalSignal, urlInfo) {
        if (isJournalSignal) return "Journal";
        if (/^Journal Article$/i.test(rawType) || urlInfo.pathSegments.length === 2) {
            return "Series";
        }
        return "Conference";
    }

    function classifyAndNormalizeRecord(raw, index, domPdfMap) {
        const title = cleanWhitespace((raw["%T"] || []).join(" "));
        const authors = (raw["%A"] || []).map(cleanWhitespace).filter(Boolean);
        const rawPub = cleanWhitespace((raw["%B"] || raw["%J"] || []).join(" "));
        const rawYear = (raw["%D"] || [])[0] || "";
        const rawDate = (raw["%8"] || [])[0] || "";
        const rawVol = cleanWhitespace((raw["%V"] || [])[0] || "");
        const rawIss = cleanWhitespace((raw["%N"] || [])[0] || "");
        const rawPages = cleanWhitespace((raw["%P"] || [])[0] || "");
        const rawType = cleanWhitespace((raw["%0"] || [])[0] || "");
        const url = normalizeAiselUrl((raw["%U"] || [])[0] || "");
        const abstractText = (raw["%X"] || [])
            .map((p) => p.replace(/[ \t]+/g, " ").trim())
            .filter(Boolean)
            .join("\n\n");

        const urlInfo = parseUrlMetadata(url);
        const slug = urlInfo.slug;
        const fullPath = urlInfo.pathSegments.join("/");
        const dateInfo = parseAiselDate(rawYear, rawDate, slug);
        const pageInfo = parsePages(rawPages);

        let confLocation = "";
        const locMatch = rawPub.match(/\bProceedings\s*\(([^)]+)\)\s*$/i);
        if (locMatch && !/^HICSS-\d+$/i.test(locMatch[1].trim())) {
            confLocation = locMatch[1].trim();
        }

        const journalMeta = (slug !== "jais_preprints") ? JOURNAL_BY_SLUG[slug] : null;
        let confSeries = null;
        for (const cs of CONFERENCE_SERIES) {
            if (cs.pattern.test(slug)) {
                confSeries = cs;
                break;
            }
        }

        const slugYearMatch = slug.match(/(19\d{2}|20\d{2})/);
        const venueYear = slugYearMatch ? slugYearMatch[1] : dateInfo.year;

        let publicationTitle = rawPub;
        if (confSeries && /^(Research Papers|Research-in-Progress Papers|Panels|Short Papers|Posters)$/i.test(rawPub)) {
            publicationTitle = `${confSeries.code}${venueYear ? " " + venueYear : ""} ${rawPub}`;
        } else if (slug === "sprouts_all" || /^All Sprouts Content$/i.test(rawPub)) {
            publicationTitle = "Sprouts: Working Papers on Information Systems";
        } else if (!publicationTitle && journalMeta) {
            publicationTitle = journalMeta.title;
        } else if (!publicationTitle && confSeries) {
            publicationTitle = `${confSeries.code}${venueYear ? " " + venueYear : ""} Proceedings`;
        }

        let volume = rawVol || urlInfo.volume;
        let issue = rawIss || urlInfo.issue;
        if (!volume) {
            const bandMatch = publicationTitle.match(/\b(?:Band|Volume|Vol\.?)\s*(\d+)\b/i);
            if (bandMatch) volume = bandMatch[1];
        }
        if (!issue) {
            const issNrMatch = publicationTitle.match(/\bIssue\s*(?:Nr\.?|No\.?)?\s*(\d+)\b/i);
            if (issNrMatch) issue = issNrMatch[1];
        }

        const isJournalSignal = Boolean(
            journalMeta ||
            /\/vol\d+\/iss\d+\//i.test(url) ||
            ((rawVol && rawIss) && !/\b(Proceedings|Conference|Workshop|Symposium|TREOs?|Sprouts)\b/i.test(publicationTitle)) ||
            (/\b(Journal|Quarterly|Transactions on|Communications of the Association for Information Systems|Business & Information Systems Engineering|Information Technology for Development|Electronic Markets|Systèmes d'Information et Management|RELCASI)\b/i.test(publicationTitle) &&
                !/\b(Preprints?|Forthcoming|Proceedings|Conference|Workshop)\b/i.test(publicationTitle))
        );

        const aiselType = AISEL_TYPE_MAP[raw._aiselType]
            ? raw._aiselType
            : inferAiselContainerType(rawType, isJournalSignal, urlInfo);

        let category = "other";
        let risType = "GEN";
        let subtype = "";
        let venueGroup = publicationTitle || "Uncategorized";
        let seriesTitle = "";
        let journalAbbr = "";
        let issn = "";
        let publisher = "Association for Information Systems";
        let language = "";

        if (
            /sessionrecordings|videorecordings/i.test(fullPath) ||
            /\b(Select Recordings|Video Recordings?|Session Recordings?)\b/i.test(publicationTitle) ||
            /^This is a video recording of\b/i.test(abstractText)
        ) {
            category = "video";
            risType = "VIDEO";
            subtype = "Video Recording";
            venueGroup = confSeries ? confSeries.code : publicationTitle;
            seriesTitle = confSeries ? confSeries.series : "";
        } else if (
            slug === "jais_preprints" ||
            /\b(Preprints?|Forthcoming)\b/i.test(publicationTitle)
        ) {
            category = "preprint";
            risType = "UNPB";
            subtype = "Preprint";
            venueGroup = "JAIS Preprints";
            seriesTitle = "Journal of the Association for Information Systems (Forthcoming)";
        } else if (
            (slug.startsWith("sprouts") && !slug.startsWith("sprouts_proceedings")) ||
            /\b(Working Papers?|Sprouts)\b/i.test(publicationTitle)
        ) {
            category = "preprint";
            risType = "UNPB";
            subtype = "Working Paper";
            venueGroup = "Sprouts Working Papers";
            seriesTitle = "Sprouts: Working Papers on Information Systems";
        } else if (
            slug === "institutedirectory" ||
            /\b(Institution Directory|Technical Report|White Paper|Syllabus|Syllabi)\b/i.test(publicationTitle)
        ) {
            category = "preprint";
            risType = "RPRT";
            subtype = "Report / Directory";
            venueGroup = publicationTitle;
        } else if (
            slug.includes("aisbooks") ||
            /\b(AIS Books|Book Series|Monograph|Textbook)\b/i.test(publicationTitle) ||
            /^(Book|Book Section|Book Chapter)$/i.test(rawType)
        ) {
            category = "book";
            risType = urlInfo.articleNumber ? "CHAP" : "BOOK";
            subtype = risType === "CHAP" ? "Book Chapter" : "Book";
            venueGroup = publicationTitle || "AIS Books";
        } else if (
            /(?:^|\/|_)treos?(?:$|\/|_|\d)/i.test(fullPath) ||
            /\/(posters|roundtablepresentations|treospds)\//i.test(`/${fullPath}/`) ||
            /exhibition/i.test(slug) ||
            /\b(TREOs?|Posters?|Exhibition Gallery|Research Slam)\b/i.test(publicationTitle)
        ) {
            category = "treo";
            risType = "CONF";
            subtype = "TREO / Presentation";
            venueGroup = confSeries ? `${confSeries.code} (TREO)` : publicationTitle;
            seriesTitle = confSeries ? confSeries.series : "";
            if (confSeries?.publisher) publisher = confSeries.publisher;
        } else if (
            /(?:_panels|\/panels\/|\/keynotes\/)/i.test(`/${fullPath}/`) ||
            /\bPanels\b/i.test(publicationTitle) ||
            /^(Introduction to the Minitrack|Minitrack Introduction|Panel\s*\d*\s*:|Panel Proposal:|Panel Description:|Keynote\s*:|Editorial\s*:|Editor's Comments|Senior Editors' Comments)/i.test(title)
        ) {
            category = "panel";
            risType = isJournalSignal ? "JOUR" : "CONF";
            if (/Minitrack/i.test(title)) {
                subtype = "Minitrack Introduction";
            } else if (/Keynote/i.test(title) || /keynotes/i.test(fullPath)) {
                subtype = "Keynote";
            } else if (isJournalSignal || /Editorial|Editor's Comments/i.test(title)) {
                subtype = "Editorial";
            } else {
                subtype = "Panel";
            }

            if (isJournalSignal && journalMeta) {
                publicationTitle = journalMeta.title;
                journalAbbr = journalMeta.abbr;
                issn = journalMeta.issn;
                publisher = journalMeta.publisher;
                venueGroup = `${journalMeta.abbr} — ${journalMeta.title}`;
                if (journalMeta.lang) language = journalMeta.lang;
            } else if (confSeries) {
                venueGroup = confSeries.code;
                seriesTitle = confSeries.series;
                publisher = confSeries.publisher;
            }
        } else if (isJournalSignal) {
            category = "journal";
            risType = "JOUR";
            subtype = "Journal Article";
            if (journalMeta) {
                publicationTitle = journalMeta.title;
                journalAbbr = journalMeta.abbr;
                issn = journalMeta.issn;
                publisher = journalMeta.publisher;
                venueGroup = `${journalMeta.abbr} — ${journalMeta.title}`;
                if (journalMeta.lang) language = journalMeta.lang;
            } else {
                venueGroup = publicationTitle;
            }
        } else if (
            /(?:_rip$|_rip\/|\/rip\/|\/researchinprogress\/|\/erf\/|\/shortpapers\/)/i.test(`/${fullPath}/`) ||
            /\b(Research-in-Progress|Research in Progress|Emergent Research Forum|Short Papers?)\b/i.test(publicationTitle) ||
            /\b(Research-in-Progress|Research in Progress|Emergent Research Forum)\b/i.test(title)
        ) {
            category = "rip";
            risType = "CONF";
            subtype = "Research-in-Progress Paper";
            venueGroup = confSeries ? confSeries.code : normalizeConferenceVenueGroup(publicationTitle);
            seriesTitle = confSeries ? confSeries.series : "";
            if (confSeries?.publisher) publisher = confSeries.publisher;
        } else if (
            confSeries?.isWorkshop ||
            /\/(workshops?|pdw|symposium)\//i.test(`/${fullPath}/`) ||
            /\b(Workshop|Symposium|Special Interest Group|Pre-ICIS|Pre-ECIS|SIG[A-Z]{2,})\b/i.test(publicationTitle)
        ) {
            category = "workshop";
            risType = "CONF";
            subtype = "Workshop / Symposium Paper";
            venueGroup = confSeries ? confSeries.code : normalizeConferenceVenueGroup(publicationTitle);
            seriesTitle = confSeries ? confSeries.series : "";
            if (confSeries?.publisher) publisher = confSeries.publisher;
        } else if (
            confSeries ||
            /\b(Proceedings|Conference|Tagung|Conferência|Congress|Colloquium|HICSS|ICIS|ECIS|AMCIS|PACIS|ACIS|MCIS|UKAIS|MWAIS|SAIS|NEAIS|CAPSI|WHICEB|ICEB|BLED|SCIS|IRIS)\b/i.test(publicationTitle)
        ) {
            category = "conference";
            risType = "CONF";
            subtype = "Conference Paper";
            venueGroup = confSeries ? confSeries.code : normalizeConferenceVenueGroup(publicationTitle);
            seriesTitle = confSeries ? confSeries.series : "";
            if (confSeries?.publisher) publisher = confSeries.publisher;
        }

        const pdfUrl = (url && domPdfMap?.get(url)) || "";

        return {
            id: urlInfo.citationKey || `aisel-item-${index + 1}`,
            index,
            title: title || "(Untitled AISeL Record)",
            authors,
            publicationTitle,
            rawPublicationTitle: rawPub,
            rawReferType: rawType,
            aiselType,
            category,
            risType,
            subtype,
            venueGroup,
            seriesTitle,
            journalAbbr,
            year: dateInfo.year || "Unknown",
            numericYear: /^\d{4}$/.test(dateInfo.year) ? Number(dateInfo.year) : 0,
            risDate: dateInfo.risDate,
            displayDate: cleanWhitespace(rawDate) || dateInfo.year || "",
            volume,
            issue,
            startPage: pageInfo.startPage,
            endPage: pageInfo.endPage,
            articleNumber: urlInfo.articleNumber,
            track: urlInfo.track,
            confLocation,
            issn,
            isbn: "",
            doi: "",
            publisher,
            language,
            url,
            pdfUrl,
            abstract: abstractText,
            keywords: [],
            affiliations: [],
            enriched: false
        };
    }

    function normalizeConferenceVenueGroup(pubTitle) {
        if (!pubTitle) return "Other Venues";
        return pubTitle
            .replace(/\s*\([^)]*\)\s*$/g, "")
            .replace(/\b(19\d{2}|20\d{2})\b/g, "")
            .replace(/\bProceedings\b/gi, "")
            .replace(/\s+/g, " ")
            .trim() || pubTitle;
    }

    // =========================================================================
    // 4. Optional Deep Metadata Enrichment (Same-Origin Article `<meta>` Fetch)
    // =========================================================================

    async function enrichRecordFromArticlePage(record, signal) {
        if (!record.url || record.enriched) return;

        let fetchUrl = record.url;
        try {
            const parsed = new URL(record.url, window.location.origin);
            if (parsed.hostname !== window.location.hostname) return;
            parsed.protocol = window.location.protocol;
            fetchUrl = parsed.href;
        } catch {
            return;
        }

        const reqSignal = signal
            ? AbortSignal.any([signal, AbortSignal.timeout(12000)])
            : AbortSignal.timeout(12000);

        const resp = await fetch(fetchUrl, { signal: reqSignal, credentials: "same-origin" });
        if (!resp.ok) return;

        const html = await resp.text();
        const doc = new DOMParser().parseFromString(html, "text/html");

        const getMeta = (name) =>
            doc.querySelector(`meta[name="${name}"]`)?.getAttribute("content")?.trim() || "";
        const getAllMeta = (name) =>
            Array.from(doc.querySelectorAll(`meta[name="${name}"]`))
                .map((m) => m.getAttribute("content")?.trim() || "")
                .filter(Boolean);

        const rawDoi = getMeta("bepress_citation_doi");
        if (rawDoi) {
            record.doi = rawDoi.replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "").trim();
        } else {
            const recCite = doc.querySelector("#recommended_citation, #doi, .doi")?.textContent || "";
            const doiMatch = recCite.match(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/);
            if (doiMatch) {
                record.doi = doiMatch[1].replace(/[.,;]+$/, "");
            }
        }

        const metaIssn = getMeta("bepress_citation_issn");
        if (metaIssn) record.issn = metaIssn;
        const metaIsbn = getMeta("bepress_citation_isbn");
        if (metaIsbn) record.isbn = metaIsbn;

        const metaPdf = getMeta("bepress_citation_pdf_url");
        if (metaPdf) record.pdfUrl = normalizeAiselUrl(metaPdf);

        const fp = getMeta("bepress_citation_firstpage");
        const lp = getMeta("bepress_citation_lastpage");
        if (fp && !record.startPage) record.startPage = fp;
        if (lp && !record.endPage) record.endPage = lp;
        const mv = getMeta("bepress_citation_volume");
        const mi = getMeta("bepress_citation_issue");
        if (mv && !record.volume) record.volume = mv;
        if (mi && !record.issue) record.issue = mi;

        const institutions = [...new Set(getAllMeta("bepress_citation_author_institution"))];
        if (institutions.length > 0) {
            record.affiliations = institutions;
        }

        const kwSet = new Set(record.keywords);
        const rawKw = getMeta("keywords");
        if (rawKw) {
            for (const part of rawKw.split(/[,;]+/)) {
                const cleaned = cleanWhitespace(part);
                if (cleaned && cleaned.length < 100) kwSet.add(cleaned);
            }
        }
        for (const el of doc.querySelectorAll("#keywords p, #disciplines p, .discipline-list a")) {
            for (const part of (el.textContent || "").split(/[,;]+/)) {
                const cleaned = cleanWhitespace(part);
                if (cleaned && cleaned.length < 100) kwSet.add(cleaned);
            }
        }
        record.keywords = [...kwSet];

        if (!record.abstract) {
            const desc = getMeta("description");
            if (desc && !/^By\s+.+,\s+Published on\s+/i.test(desc)) {
                record.abstract = cleanWhitespace(desc);
            } else {
                const absEl = doc.querySelector("#abstract p");
                if (absEl && absEl.textContent.trim()) {
                    record.abstract = Array.from(doc.querySelectorAll("#abstract p"))
                        .map((p) => cleanWhitespace(p.textContent))
                        .filter(Boolean)
                        .join("\n\n");
                }
            }
        }

        record.enriched = true;
    }

    async function enrichRecordsPool(records, userSignal, onProgress) {
        let completed = 0;
        const total = records.length;
        await runPool(records, ENRICH_CONCURRENCY, async (rec) => {
            if (userSignal?.aborted) throw new DOMException("Aborted", "AbortError");
            try {
                await enrichRecordFromArticlePage(rec, userSignal);
            } catch (err) {
                if (userSignal?.aborted) throw err;
            }
            completed++;
            onProgress?.(completed, total);
        });
    }

    // =========================================================================
    // 5. Zotero-Optimized RIS Serialization & File Download
    // =========================================================================

    function buildRisContent(records) {
        const accessDate = new Date().toISOString().slice(0, 10).replace(/-/g, "/");
        const outBlocks = [];

        for (const rec of records) {
            const lines = [];
            const pushTag = (tag, val) => {
                if (val === undefined || val === null) return;
                const s = String(val).replace(/\r\n|\r|\n/g, " ").trim();
                if (s) lines.push(`${tag}  - ${s}`);
            };

            lines.push(`TY  - ${rec.risType}`);
            pushTag("ID", rec.id);
            pushTag("TI", rec.title);
            for (const author of rec.authors) {
                pushTag("AU", author);
            }

            if (rec.risType === "JOUR") {
                pushTag("T2", rec.publicationTitle);
                pushTag("JF", rec.publicationTitle);
                pushTag("JO", rec.publicationTitle);
                if (rec.journalAbbr) pushTag("JA", rec.journalAbbr);
            } else if (rec.risType === "CONF") {
                pushTag("T2", rec.publicationTitle);
                pushTag("C3", rec.publicationTitle);
                if (rec.seriesTitle) pushTag("T3", rec.seriesTitle);
            } else if (rec.risType === "CHAP") {
                pushTag("T2", rec.publicationTitle);
                pushTag("BT", rec.publicationTitle);
            } else {
                pushTag("T2", rec.publicationTitle);
                if (rec.seriesTitle) pushTag("T3", rec.seriesTitle);
            }

            if (rec.year && /^\d{4}$/.test(rec.year)) {
                pushTag("PY", rec.year);
            }
            if (rec.risDate) {
                pushTag("DA", rec.risDate);
            }

            pushTag("VL", rec.volume);
            pushTag("IS", rec.issue);
            if (rec.startPage) {
                pushTag("SP", rec.startPage);
                if (rec.endPage) pushTag("EP", rec.endPage);
            } else if (rec.articleNumber) {
                pushTag("C7", rec.articleNumber);
            }

            pushTag("DO", rec.doi);
            pushTag("SN", rec.issn || rec.isbn);
            pushTag("PB", rec.publisher);
            pushTag("CY", rec.confLocation);
            pushTag("M3", rec.subtype);
            pushTag("LA", rec.language);

            pushTag("UR", rec.url);
            pushTag("L1", rec.pdfUrl);

            if (rec.abstract) {
                const normalizedAbs = rec.abstract
                    .replace(/\r\n|\r/g, "\n")
                    .split(/\n{2,}/)
                    .map((p) => p.replace(/\n+/g, " ").trim())
                    .filter(Boolean)
                    .join("\r\n");
                if (normalizedAbs) {
                    lines.push(`AB  - ${normalizedAbs}`);
                }
            }

            const kwList = new Set(rec.keywords);
            if (rec.track) kwList.add(rec.track);
            if (rec.category === "rip") kwList.add("Research-in-Progress");
            if (rec.category === "treo") kwList.add("TREO");
            if (rec.category === "workshop") kwList.add("Workshop");
            for (const kw of kwList) {
                pushTag("KW", kw);
            }

            for (const aff of rec.affiliations) {
                pushTag("AD", aff);
            }

            pushTag("DB", "AIS Electronic Library (AISeL)");
            pushTag("DP", "Association for Information Systems");
            pushTag("Y2", accessDate);

            const noteParts = [];
            if (rec.aiselType) noteParts.push(`AISeL Type: ${rec.aiselType}`);
            if (rec.track) noteParts.push(`Track: ${rec.track}`);
            if (rec.articleNumber && !rec.startPage) noteParts.push(`Paper/Article No.: ${rec.articleNumber}`);
            if (noteParts.length > 0) {
                pushTag("N1", noteParts.join(" | "));
            }

            lines.push("ER  - ");
            outBlocks.push(lines.join("\r\n"));
        }

        return outBlocks.join("\r\n\r\n") + "\r\n";
    }

    function buildExportFilename() {
        const cleanParams = extractCleanSearchParams();
        const rawQ = cleanParams.get("q") || "search";
        const slugQ = rawQ
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 40) || "results";
        const dateStamp = new Date().toISOString().slice(0, 10);
        return `aisel-${slugQ}-${dateStamp}.ris`;
    }

    function triggerRisDownload(risContent, filename) {
        const bytes = new TextEncoder().encode(risContent);
        const blob = new Blob([bytes], { type: "application/x-research-info-systems;charset=utf-8" });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = filename;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    }

    // =========================================================================
    // 6. Stylesheet Injection (Modern Web Guidance Compliant)
    // =========================================================================

    function injectStyles() {
        if (!document.head || document.getElementById("aisel2ris-styles")) return;
        const style = document.createElement("style");
        style.id = "aisel2ris-styles";
        style.textContent = `
            :root {
                --aisel2ris-navy: #1e2a36;
                --aisel2ris-accent: #0b5cab;
                --aisel2ris-accent-hover: #084785;
                --aisel2ris-gold: #c2a66b;
                --aisel2ris-surface: #ffffff;
                --aisel2ris-subtle: #f8fafc;
                --aisel2ris-border: #cbd5e1;
                --aisel2ris-text: #0f172a;
                --aisel2ris-muted: #475569;
            }

            @keyframes aisel2ris-rotate {
                to { transform: rotate(360deg); }
            }
            .aisel2ris-spin {
                animation: aisel2ris-rotate 0.8s linear infinite;
                flex-shrink: 0;
            }

            /* Toolbar buttons integrated into AISeL's #results-sub-header */
            button.aisel2ris-toolbar-btn {
                flex: 0 1 auto;
                display: inline-flex !important;
                align-items: center;
                justify-content: center;
                gap: 6px;
                margin: 0 !important;
                padding: 0.75em 10px !important;
                line-height: 1.2em !important;
                border: none !important;
                border-left: 1px solid #bbb !important;
                border-radius: 0 !important;
                background: #1e2a36 !important;
                color: #f8fafc !important;
                font-family: Helvetica, Arial, sans-serif !important;
                font-size: 12px !important;
                font-weight: 700 !important;
                cursor: pointer;
                white-space: nowrap;
                box-shadow: none !important;
                transition: background-color 0.15s ease;
            }
            button.aisel2ris-toolbar-btn.aisel2ris-direct-variant {
                background: #2b3d4f !important;
                color: #fde68a !important;
                border-left: 1px solid rgba(255, 255, 255, 0.2) !important;
            }
            button.aisel2ris-toolbar-btn:hover:not(:disabled) {
                background: #0b5cab !important;
                color: #ffffff !important;
            }
            button.aisel2ris-toolbar-btn:focus-visible {
                outline: 3px solid #005fcc !important;
                outline-offset: -3px;
            }
            button.aisel2ris-toolbar-btn:disabled {
                cursor: wait;
                background: #334155 !important;
                color: #fde68a !important;
            }
            button.aisel2ris-toolbar-btn svg {
                width: 15px;
                height: 15px;
                flex-shrink: 0;
            }

            /* Inline button group next to AISeL search submit buttons */
            .aisel2ris-inline-group {
                display: inline-flex;
                align-items: stretch;
                vertical-align: middle;
                margin: 0 5px 0 6px;
                border-radius: 4px;
                overflow: hidden;
                box-shadow: 0 1px 2px rgba(0, 0, 0, 0.14);
            }
            button.aisel2ris-inline-btn {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                margin: 0 !important;
                padding: 4px 9px;
                border-radius: 0 !important;
                border: none;
                background: #1e2a36;
                color: #f8fafc !important;
                font-family: Arial, Helvetica, sans-serif;
                font-size: 12px;
                font-weight: 700;
                line-height: 1.4;
                cursor: pointer;
                transition: background-color 0.15s ease;
            }
            button.aisel2ris-inline-btn.aisel2ris-direct-variant {
                background: #2b3d4f;
                color: #fde68a !important;
                border-left: 1px solid rgba(255, 255, 255, 0.22);
                padding: 4px 8px;
            }
            button.aisel2ris-inline-btn:hover:not(:disabled) {
                background: #0b5cab;
                color: #ffffff !important;
            }
            button.aisel2ris-inline-btn:focus-visible {
                outline: 2px solid #005fcc;
                outline-offset: -2px;
            }
            button.aisel2ris-inline-btn:disabled {
                cursor: wait;
                background: #334155;
                color: #fde68a !important;
            }
            button.aisel2ris-inline-btn svg {
                width: 14px;
                height: 14px;
            }

            /* Native Modal <dialog> — scoped to [open] so closed dialog stays hidden */
            dialog#aisel2ris-dialog {
                padding: 0;
                border: 1px solid var(--aisel2ris-border);
                border-radius: 12px;
                background: var(--aisel2ris-surface);
                color: var(--aisel2ris-text);
                color-scheme: light;
                accent-color: var(--aisel2ris-accent);
                width: min(1140px, 95vw);
                height: min(840px, 91vh);
                max-width: 96vw;
                max-height: 92vh;
                box-shadow: 0 24px 48px rgba(15, 23, 42, 0.28);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                font-size: 13px;
                line-height: 1.45;
            }
            dialog#aisel2ris-dialog[open] {
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            dialog#aisel2ris-dialog:modal {
                overscroll-behavior: contain;
            }
            dialog#aisel2ris-dialog::backdrop {
                overflow: hidden;
                overscroll-behavior: contain;
                background-color: rgba(15, 23, 42, 0.55);
                backdrop-filter: blur(2px);
            }

            /* Progressive-enhancement fallback when CSS accent-color is unsupported */
            @supports not (accent-color: #0b5cab) {
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check {
                    position: absolute !important;
                    clip-path: inset(50%) !important;
                    overflow: hidden !important;
                    width: 1px !important;
                    height: 1px !important;
                    margin: -1px !important;
                    padding: 0 !important;
                    border: 0 !important;
                    white-space: nowrap !important;
                }
                dialog#aisel2ris-dialog label.aisel2ris-check-label {
                    position: relative;
                    padding-left: 24px;
                }
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check + span.aisel2ris-check-text::before {
                    content: "";
                    position: absolute;
                    left: 0;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 16px;
                    height: 16px;
                    border: 2px solid #94a3b8;
                    background: #fff;
                    border-radius: 4px;
                    box-sizing: border-box;
                }
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check:focus-visible + span.aisel2ris-check-text::before {
                    outline: 2px solid #0b5cab;
                    outline-offset: 2px;
                }
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check:checked + span.aisel2ris-check-text::before,
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check:indeterminate + span.aisel2ris-check-text::before {
                    background-color: #0b5cab;
                    border-color: #0b5cab;
                }
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check:checked + span.aisel2ris-check-text::after {
                    content: "✓";
                    position: absolute;
                    left: 3px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #fff;
                    font-size: 11px;
                    font-weight: 700;
                }
                dialog#aisel2ris-dialog input[type="checkbox"].aisel2ris-check:indeterminate + span.aisel2ris-check-text::after {
                    content: "–";
                    position: absolute;
                    left: 4px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #fff;
                    font-size: 12px;
                    font-weight: 700;
                }
            }

            /* Modal Header */
            .aisel2ris-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 13px 20px;
                background: var(--aisel2ris-navy);
                color: #f8fafc;
                border-bottom: 2px solid var(--aisel2ris-gold);
                flex-shrink: 0;
            }
            .aisel2ris-brand {
                display: flex;
                align-items: center;
                gap: 12px;
                min-width: 0;
            }
            .aisel2ris-brand svg {
                width: 34px;
                height: 34px;
                flex-shrink: 0;
            }
            .aisel2ris-brand h1 {
                margin: 0;
                padding: 0;
                font-size: 16.5px;
                font-weight: 700;
                color: #ffffff;
                line-height: 1.2;
                letter-spacing: 0.2px;
            }
            .aisel2ris-subtitle {
                margin: 2px 0 0;
                font-size: 12px;
                color: #cbd5e1;
            }
            .aisel2ris-header-actions {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-shrink: 0;
            }
            a.aisel2ris-repo-link {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 6px 11px;
                border-radius: 6px;
                border: 1px solid rgba(194, 166, 107, 0.55);
                background: rgba(255, 255, 255, 0.08);
                color: #f8fafc !important;
                font-size: 12px;
                font-weight: 600;
                text-decoration: none !important;
                transition: background-color 0.15s ease, border-color 0.15s ease;
            }
            a.aisel2ris-repo-link:hover {
                background: rgba(255, 255, 255, 0.18);
                border-color: var(--aisel2ris-gold);
                color: #ffffff !important;
            }
            .aisel2ris-close-btn {
                margin: 0;
                padding: 6px 10px;
                border-radius: 6px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: rgba(255, 255, 255, 0.08);
                color: #f8fafc !important;
                font-size: 14px;
                font-weight: 700;
                cursor: pointer;
                line-height: 1;
            }
            .aisel2ris-close-btn:hover {
                background: rgba(255, 255, 255, 0.18);
            }

            /* Two-Column Workspace */
            .aisel2ris-body {
                display: grid;
                grid-template-columns: 345px 1fr;
                flex: 1 1 auto;
                min-height: 0;
                overflow: hidden;
            }
            @media (max-width: 860px) {
                .aisel2ris-body {
                    grid-template-columns: 1fr;
                    grid-template-rows: 250px 1fr;
                }
            }

            /* Left Sidebar */
            .aisel2ris-sidebar {
                display: flex;
                flex-direction: column;
                border-right: 1px solid var(--aisel2ris-border);
                background: var(--aisel2ris-subtle);
                min-height: 0;
                overflow: hidden;
            }
            .aisel2ris-presets {
                padding: 10px 12px;
                border-bottom: 1px solid var(--aisel2ris-border);
                flex-shrink: 0;
            }
            .aisel2ris-presets-label {
                display: block;
                font-size: 10.5px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: var(--aisel2ris-muted);
                margin-bottom: 6px;
            }
            .aisel2ris-preset-row {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
            }
            .aisel2ris-chip-btn {
                margin: 0;
                padding: 4px 8px;
                border-radius: 5px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #1e293b !important;
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: none;
            }
            .aisel2ris-chip-btn:hover {
                background: #eff6ff;
                border-color: #93c5fd;
                color: #0b5cab !important;
            }

            .aisel2ris-tabs {
                display: flex;
                border-bottom: 1px solid var(--aisel2ris-border);
                background: #f1f5f9;
                flex-shrink: 0;
            }
            .aisel2ris-tab {
                flex: 1;
                margin: 0;
                padding: 8px 4px;
                border: none;
                border-bottom: 2px solid transparent;
                border-radius: 0;
                background: transparent;
                color: var(--aisel2ris-muted) !important;
                font-size: 11.5px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: none;
                white-space: nowrap;
            }
            .aisel2ris-tab[aria-selected="true"] {
                background: #ffffff;
                color: var(--aisel2ris-accent) !important;
                border-bottom-color: var(--aisel2ris-accent);
            }

            .aisel2ris-tab-hint {
                margin: 8px 10px 2px;
                padding: 7px 9px;
                border-radius: 6px;
                background: #eff6ff;
                border: 1px solid #bfdbfe;
                color: #1e3a8a;
                font-size: 11.5px;
                line-height: 1.4;
                flex-shrink: 0;
            }

            .aisel2ris-facet-list {
                flex: 1 1 auto;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 8px 10px;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .aisel2ris-facet-item {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                padding: 6px 8px;
                border-radius: 6px;
                background: #ffffff;
                border: 1px solid #e2e8f0;
                transition: border-color 0.12s ease, background-color 0.12s ease;
            }
            .aisel2ris-facet-item[data-active-filter="true"] {
                border-color: var(--aisel2ris-accent);
                background: #eff6ff;
            }
            .aisel2ris-facet-item label {
                display: flex;
                align-items: center;
                gap: 8px;
                flex: 1 1 auto;
                min-width: 0;
                cursor: pointer;
                margin: 0;
                font-weight: 500;
                color: var(--aisel2ris-text);
            }
            .aisel2ris-facet-item input[type="checkbox"] {
                width: 15px;
                height: 15px;
                margin: 0;
                flex-shrink: 0;
                cursor: pointer;
            }
            .aisel2ris-facet-name {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                font-size: 12.5px;
            }
            .aisel2ris-facet-meta {
                display: flex;
                align-items: center;
                gap: 4px;
                flex-shrink: 0;
            }
            .aisel2ris-ty-pill {
                font-size: 10px;
                font-weight: 700;
                padding: 1px 5px;
                border-radius: 4px;
                letter-spacing: 0.3px;
            }
            .aisel2ris-count-pill {
                font-size: 11px;
                color: var(--aisel2ris-muted);
                font-variant-numeric: tabular-nums;
            }
            .aisel2ris-only-btn {
                margin: 0;
                padding: 2px 5px;
                font-size: 10.5px;
                font-weight: 600;
                border-radius: 4px;
                border: 1px solid #cbd5e1;
                background: #f8fafc;
                color: #475569 !important;
                cursor: pointer;
                box-shadow: none;
            }
            .aisel2ris-only-btn:hover {
                background: #e2e8f0;
                color: #0f172a !important;
            }

            /* Right Pane: Search, Sort & Individual Articles */
            .aisel2ris-main {
                display: flex;
                flex-direction: column;
                min-height: 0;
                min-width: 0;
                background: #ffffff;
            }
            .aisel2ris-filterbar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
                padding: 10px 16px;
                border-bottom: 1px solid var(--aisel2ris-border);
                background: #ffffff;
                flex-shrink: 0;
            }
            .aisel2ris-search-input {
                flex: 1 1 200px;
                padding: 6px 10px;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                font-size: 12.5px;
                color: var(--aisel2ris-text);
                background: #f8fafc;
            }
            .aisel2ris-search-input:focus,
            .aisel2ris-sort-select:focus {
                outline: 2px solid var(--aisel2ris-accent);
                outline-offset: -1px;
                background: #ffffff;
            }
            .aisel2ris-sort-select {
                padding: 6px 8px;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 600;
                color: var(--aisel2ris-text);
                background: #f8fafc;
                cursor: pointer;
            }
            .aisel2ris-filter-status {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 6px 16px;
                background: #f8fafc;
                border-bottom: 1px solid #e2e8f0;
                font-size: 12px;
                color: var(--aisel2ris-muted);
                flex-shrink: 0;
            }

            .aisel2ris-article-list {
                flex: 1 1 auto;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 10px 16px;
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .aisel2ris-article-card {
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 10px 12px;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                background: #ffffff;
                transition: border-color 0.12s ease, background-color 0.12s ease;
            }
            .aisel2ris-article-card[data-selected="true"] {
                border-color: #bfdbfe;
                background: #fcfdff;
            }
            .aisel2ris-article-card input[type="checkbox"] {
                width: 16px;
                height: 16px;
                margin-top: 3px;
                flex-shrink: 0;
                cursor: pointer;
            }
            .aisel2ris-article-content {
                flex: 1 1 auto;
                min-width: 0;
            }
            .aisel2ris-article-top {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                margin-bottom: 3px;
            }
            .aisel2ris-cat-badge {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                font-size: 11px;
                font-weight: 700;
                padding: 1px 7px;
                border-radius: 999px;
                border: 1px solid transparent;
            }
            .aisel2ris-aisel-pill {
                display: inline-flex;
                align-items: center;
                font-size: 10.5px;
                font-weight: 600;
                padding: 1px 6px;
                border-radius: 4px;
                background: #f1f5f9;
                color: #475569;
                border: 1px solid #cbd5e1;
            }
            .aisel2ris-article-venue {
                font-size: 11.5px;
                color: var(--aisel2ris-muted);
                font-weight: 600;
            }
            .aisel2ris-article-title {
                display: block;
                font-size: 13.5px;
                font-weight: 700;
                color: #0f172a;
                line-height: 1.35;
                margin-bottom: 3px;
            }
            .aisel2ris-article-title a {
                color: inherit;
                text-decoration: none;
            }
            .aisel2ris-article-title a:hover {
                color: var(--aisel2ris-accent);
                text-decoration: underline;
            }
            .aisel2ris-article-authors {
                font-size: 12px;
                color: #334155;
            }
            .aisel2ris-article-details {
                margin-top: 5px;
                font-size: 12px;
                color: #475569;
            }
            .aisel2ris-article-details summary {
                cursor: pointer;
                font-weight: 600;
                color: var(--aisel2ris-accent);
                user-select: none;
            }
            .aisel2ris-article-details p {
                margin: 5px 0 0;
                padding: 8px 10px;
                background: #f8fafc;
                border-radius: 6px;
                border: 1px solid #e2e8f0;
                white-space: pre-line;
                line-height: 1.45;
            }
            .aisel2ris-empty {
                padding: 36px 20px;
                text-align: center;
                color: var(--aisel2ris-muted);
                font-size: 13.5px;
            }
            .aisel2ris-sentinel {
                height: 1px;
                width: 100%;
                flex-shrink: 0;
            }

            /* Modal Footer */
            .aisel2ris-footer {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 11px 20px;
                background: #f8fafc;
                border-top: 1px solid var(--aisel2ris-border);
                flex-shrink: 0;
            }
            .aisel2ris-footer-left {
                display: flex;
                flex-direction: column;
                gap: 4px;
                min-width: 240px;
            }
            .aisel2ris-selection-summary {
                display: flex;
                align-items: center;
                gap: 10px;
                font-size: 13px;
                font-weight: 700;
                color: var(--aisel2ris-text);
                font-variant-numeric: tabular-nums;
            }
            .aisel2ris-footer-repo {
                font-size: 11.5px;
                font-weight: 600;
                color: var(--aisel2ris-accent) !important;
                text-decoration: none;
            }
            .aisel2ris-footer-repo:hover {
                text-decoration: underline;
            }
            .aisel2ris-enrich-toggle {
                display: inline-flex;
                align-items: center;
                gap: 7px;
                font-size: 12px;
                color: var(--aisel2ris-muted);
                cursor: pointer;
                margin: 0;
            }
            .aisel2ris-enrich-toggle input {
                width: 15px;
                height: 15px;
                margin: 0;
                cursor: pointer;
            }
            .aisel2ris-footer-actions {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px;
            }
            .aisel2ris-secondary-btn {
                margin: 0;
                padding: 8px 13px;
                border-radius: 7px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #334155 !important;
                font-size: 12.5px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: none;
                font-variant-numeric: tabular-nums;
            }
            .aisel2ris-secondary-btn:hover:not(:disabled) {
                background: #f1f5f9;
            }
            .aisel2ris-primary-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                margin: 0;
                padding: 8px 18px;
                border-radius: 7px;
                border: 1px solid var(--aisel2ris-accent);
                background: var(--aisel2ris-accent);
                color: #ffffff !important;
                font-size: 13px;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 1px 2px rgba(11, 92, 171, 0.25);
                font-variant-numeric: tabular-nums;
            }
            .aisel2ris-primary-btn:hover:not(:disabled) {
                background: var(--aisel2ris-accent-hover);
                border-color: var(--aisel2ris-accent-hover);
            }
            .aisel2ris-primary-btn:disabled {
                opacity: 0.65;
                cursor: not-allowed;
            }
            .aisel2ris-primary-btn[data-busy="true"] {
                opacity: 1;
                cursor: wait;
                background: var(--aisel2ris-navy);
                border-color: var(--aisel2ris-navy);
            }

            /* Toast Notification */
            .aisel2ris-toast {
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 100000;
                padding: 10px 16px;
                border-radius: 8px;
                background: #1e2a36;
                color: #f8fafc;
                border-left: 4px solid #c2a66b;
                box-shadow: 0 10px 24px rgba(15, 23, 42, 0.3);
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                font-size: 13px;
                font-weight: 500;
                max-width: 400px;
            }
            .aisel2ris-toast[data-kind="error"] {
                border-left-color: #ef4444;
            }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // 7. Page Button Mounting & "Exporting..." Busy State
    // =========================================================================

    let isBusyExporting = false;
    let activeOperationAbort = null;

    function parseSvgMarkup(svgStr) {
        const doc = new DOMParser().parseFromString(svgStr, "image/svg+xml");
        return document.importNode(doc.documentElement, true);
    }

    function setButtonState(btn, exporting, busyText) {
        if (!btn) return;
        const isDirectBtn = btn.dataset.mode === "direct";
        btn.disabled = exporting;
        btn.setAttribute("aria-busy", exporting ? "true" : "false");
        if (exporting) {
            btn.replaceChildren(
                parseSvgMarkup(SPINNER_SVG),
                document.createTextNode(busyText || "Exporting...")
            );
        } else if (isDirectBtn) {
            btn.replaceChildren(
                parseSvgMarkup(DOWNLOAD_ICON_SVG),
                document.createTextNode("Direct RIS")
            );
        } else {
            btn.replaceChildren(
                parseSvgMarkup(LOGO_SVG),
                document.createTextNode("Export RIS")
            );
        }
    }

    function setAllPageButtonsExporting(exporting, busyText) {
        isBusyExporting = exporting;
        for (const btn of document.querySelectorAll(".aisel2ris-trigger-btn")) {
            setButtonState(btn, exporting, busyText);
        }
    }

    function showToast(message, kind = "info") {
        if (!document.body) return;
        let toast = document.getElementById("aisel2ris-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "aisel2ris-toast";
            toast.className = "aisel2ris-toast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }
        toast.dataset.kind = kind;
        toast.textContent = message;
        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => toast.remove(), 5500);
    }

    function mountSearchButtons() {
        if (!document.body) return;
        injectStyles();

        // 1. Primary placement: inside `#results-sub-header` toolbar
        const subHeader = document.querySelector("#results-sub-header");
        if (subHeader && !subHeader.querySelector("#aisel2ris-toolbar-btn")) {
            const modalBtn = document.createElement("button");
            modalBtn.type = "button";
            modalBtn.id = "aisel2ris-toolbar-btn";
            modalBtn.dataset.mode = "modal";
            modalBtn.className = "aisel2ris-toolbar-btn aisel2ris-trigger-btn";
            modalBtn.title = "Load all search results to filter, sort by AISeL / AISeL2RIS categories, and export to RIS";
            setButtonState(modalBtn, isBusyExporting);
            modalBtn.addEventListener("click", () => handleExportEntry(false));

            const directBtn = document.createElement("button");
            directBtn.type = "button";
            directBtn.id = "aisel2ris-toolbar-direct-btn";
            directBtn.dataset.mode = "direct";
            directBtn.className = "aisel2ris-toolbar-btn aisel2ris-direct-variant aisel2ris-trigger-btn";
            directBtn.title = "Directly download ALL matching search results (not just this page) as a Zotero-ready .ris file";
            setButtonState(directBtn, isBusyExporting);
            directBtn.addEventListener("click", () => handleExportEntry(true));

            const saveForm = subHeader.querySelector("form#save_search");
            if (saveForm) {
                saveForm.append(modalBtn, directBtn);
            } else {
                const wrapper = document.createElement("span");
                wrapper.style.cssText = "float: right; display: inline-flex;";
                wrapper.append(modalBtn, directBtn);
                subHeader.appendChild(wrapper);
            }
        }

        // 2. Secondary placement: next to `#do-search` / `#do-search-advanced` submit button
        for (const submitBtn of document.querySelectorAll("#do-search, #do-search-advanced")) {
            const parent = submitBtn.parentElement;
            if (!parent || parent.querySelector(".aisel2ris-inline-group")) continue;

            const group = document.createElement("span");
            group.className = "aisel2ris-inline-group";

            const modalBtn = document.createElement("button");
            modalBtn.type = "button";
            modalBtn.dataset.mode = "modal";
            modalBtn.className = "aisel2ris-inline-btn aisel2ris-trigger-btn";
            modalBtn.title = "Open AISeL2RIS selection & category sorting dialog for all search results";
            setButtonState(modalBtn, isBusyExporting);
            modalBtn.addEventListener("click", () => handleExportEntry(false));

            const directBtn = document.createElement("button");
            directBtn.type = "button";
            directBtn.dataset.mode = "direct";
            directBtn.className = "aisel2ris-inline-btn aisel2ris-direct-variant aisel2ris-trigger-btn";
            directBtn.title = "Directly download ALL search results as a .ris file";
            setButtonState(directBtn, isBusyExporting);
            directBtn.addEventListener("click", () => handleExportEntry(true));

            group.append(modalBtn, directBtn);
            submitBtn.insertAdjacentElement("afterend", group);
        }
    }

    // =========================================================================
    // 8. Selection, Sorting & Export Modal (<dialog>) Controller
    // =========================================================================

    const state = {
        allRecords: [],
        selectedIds: new Set(),
        sidebarTab: "categories", // "categories" | "aiselTypes" | "venues" | "years"
        activeFilter: null,       // { type: "category" | "aiselType" | "venue" | "year", value: string } | null
        sortBy: "relevance",      // "relevance" | "aiselType" | "category" | "yearDesc" | "yearAsc" | "venueAsc" | "titleAsc"
        searchQuery: "",
        filteredRecords: [],
        renderedCount: 0,
        deepEnrich: false
    };

    let dialogEl = null;
    let scrollObserver = null;

    function ensureDialog() {
        if (dialogEl && document.body.contains(dialogEl)) return dialogEl;

        dialogEl = document.createElement("dialog");
        dialogEl.id = "aisel2ris-dialog";
        dialogEl.setAttribute("closedby", "any");
        dialogEl.setAttribute("aria-labelledby", "aisel2ris-dialog-title");

        // Header (includes Logo, Title, Subtitle, GitHub Repository Link, Close Button)
        const header = document.createElement("div");
        header.className = "aisel2ris-header";

        const brand = document.createElement("div");
        brand.className = "aisel2ris-brand";
        const titleWrap = document.createElement("div");
        const h1 = document.createElement("h1");
        h1.id = "aisel2ris-dialog-title";
        h1.textContent = "AISeL2RIS — Literature Classification & RIS Export";
        const subtitle = document.createElement("p");
        subtitle.className = "aisel2ris-subtitle";
        subtitle.id = "aisel2ris-subtitle";
        titleWrap.append(h1, subtitle);
        brand.append(parseSvgMarkup(LOGO_SVG), titleWrap);

        const headerActions = document.createElement("div");
        headerActions.className = "aisel2ris-header-actions";

        const repoLink = document.createElement("a");
        repoLink.href = REPO_URL;
        repoLink.target = "_blank";
        repoLink.rel = "noopener noreferrer";
        repoLink.className = "aisel2ris-repo-link";
        repoLink.title = "Open AISeL2RIS GitHub Repository";
        repoLink.append(parseSvgMarkup(GITHUB_ICON_SVG), document.createTextNode("GitHub Repo"));

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "aisel2ris-close-btn";
        closeBtn.setAttribute("aria-label", "Close AISeL2RIS dialog");
        closeBtn.textContent = "✕";
        closeBtn.addEventListener("click", () => dialogEl.close());

        headerActions.append(repoLink, closeBtn);
        header.append(brand, headerActions);

        // Body
        const body = document.createElement("div");
        body.className = "aisel2ris-body";

        // Sidebar
        const sidebar = document.createElement("aside");
        sidebar.className = "aisel2ris-sidebar";

        const presetsBox = document.createElement("div");
        presetsBox.className = "aisel2ris-presets";
        const presetsLabel = document.createElement("span");
        presetsLabel.className = "aisel2ris-presets-label";
        presetsLabel.textContent = "Quick Selection Presets";
        const presetRow = document.createElement("div");
        presetRow.className = "aisel2ris-preset-row";

        const presets = [
            { label: "All", action: () => applyPreset("all") },
            { label: "None", action: () => applyPreset("none") },
            { label: "Core Literature", title: "Journals + Conference Papers + RIP + Workshops (excludes TREOs, Panels/Intros, Videos & Reports)", action: () => applyPreset("core") },
            { label: "AISeL: Journal", title: "Select items in AISeL's coarse 'Journal' category", action: () => applyPreset("aisel:Journal") },
            { label: "AISeL: Conference", title: "Select items in AISeL's coarse 'Conference' category", action: () => applyPreset("aisel:Conference") },
            { label: "AISeL: Series", title: "Select items in AISeL's coarse 'Series' category", action: () => applyPreset("aisel:Series") }
        ];
        for (const p of presets) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "aisel2ris-chip-btn";
            b.textContent = p.label;
            if (p.title) b.title = p.title;
            b.addEventListener("click", p.action);
            presetRow.appendChild(b);
        }
        presetsBox.append(presetsLabel, presetRow);

        const tabsRow = document.createElement("div");
        tabsRow.className = "aisel2ris-tabs";
        tabsRow.setAttribute("role", "tablist");
        for (const t of [
            { id: "categories", label: "AISeL2RIS" },
            { id: "aiselTypes", label: "AISeL Types" },
            { id: "venues", label: "Venues" },
            { id: "years", label: "Years" }
        ]) {
            const tabBtn = document.createElement("button");
            tabBtn.type = "button";
            tabBtn.className = "aisel2ris-tab";
            tabBtn.dataset.tabId = t.id;
            tabBtn.setAttribute("role", "tab");
            tabBtn.setAttribute("aria-selected", t.id === state.sidebarTab ? "true" : "false");
            tabBtn.textContent = t.label;
            tabBtn.addEventListener("click", () => {
                state.sidebarTab = t.id;
                for (const other of tabsRow.querySelectorAll(".aisel2ris-tab")) {
                    other.setAttribute("aria-selected", other.dataset.tabId === t.id ? "true" : "false");
                }
                renderSidebarList();
            });
            tabsRow.appendChild(tabBtn);
        }

        const tabHint = document.createElement("div");
        tabHint.className = "aisel2ris-tab-hint";
        tabHint.id = "aisel2ris-tab-hint";
        tabHint.hidden = true;

        const facetList = document.createElement("div");
        facetList.className = "aisel2ris-facet-list";
        facetList.id = "aisel2ris-facet-list";
        sidebar.append(presetsBox, tabsRow, tabHint, facetList);

        // Main Pane
        const main = document.createElement("div");
        main.className = "aisel2ris-main";

        const filterBar = document.createElement("div");
        filterBar.className = "aisel2ris-filterbar";

        const searchInput = document.createElement("input");
        searchInput.type = "search";
        searchInput.id = "aisel2ris-search-input";
        searchInput.className = "aisel2ris-search-input";
        searchInput.placeholder = "Filter by title, author, venue, year, or abstract...";
        searchInput.setAttribute("aria-label", "Filter loaded articles");
        searchInput.autofocus = true;
        searchInput.addEventListener("input", () => {
            state.searchQuery = searchInput.value;
            recomputeFilteredAndRenderArticles();
        });

        const sortSelect = document.createElement("select");
        sortSelect.id = "aisel2ris-sort-select";
        sortSelect.className = "aisel2ris-sort-select";
        sortSelect.setAttribute("aria-label", "Sort articles");
        for (const opt of [
            { value: "relevance", label: "Sort: Relevance (AISeL)" },
            { value: "aiselType", label: "Sort: AISeL Type (Journal / Conf / Series)" },
            { value: "category", label: "Sort: AISeL2RIS Category" },
            { value: "yearDesc", label: "Sort: Year (Newest first)" },
            { value: "yearAsc", label: "Sort: Year (Oldest first)" },
            { value: "venueAsc", label: "Sort: Venue / Publication (A–Z)" },
            { value: "titleAsc", label: "Sort: Title (A–Z)" }
        ]) {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            sortSelect.appendChild(o);
        }
        sortSelect.addEventListener("change", () => {
            state.sortBy = sortSelect.value;
            recomputeFilteredAndRenderArticles();
        });

        const selectVisibleBtn = document.createElement("button");
        selectVisibleBtn.type = "button";
        selectVisibleBtn.className = "aisel2ris-chip-btn";
        selectVisibleBtn.textContent = "Select Visible";
        selectVisibleBtn.addEventListener("click", () => {
            for (const rec of state.filteredRecords) state.selectedIds.add(rec.id);
            refreshAllViewsAfterSelectionChange();
        });

        const deselectVisibleBtn = document.createElement("button");
        deselectVisibleBtn.type = "button";
        deselectVisibleBtn.className = "aisel2ris-chip-btn";
        deselectVisibleBtn.textContent = "Deselect Visible";
        deselectVisibleBtn.addEventListener("click", () => {
            for (const rec of state.filteredRecords) state.selectedIds.delete(rec.id);
            refreshAllViewsAfterSelectionChange();
        });

        filterBar.append(searchInput, sortSelect, selectVisibleBtn, deselectVisibleBtn);

        const filterStatus = document.createElement("div");
        filterStatus.className = "aisel2ris-filter-status";
        filterStatus.id = "aisel2ris-filter-status";

        const articleList = document.createElement("div");
        articleList.className = "aisel2ris-article-list";
        articleList.id = "aisel2ris-article-list";

        main.append(filterBar, filterStatus, articleList);
        body.append(sidebar, main);

        // Footer
        const footer = document.createElement("div");
        footer.className = "aisel2ris-footer";

        const footerLeft = document.createElement("div");
        footerLeft.className = "aisel2ris-footer-left";

        const selSummaryRow = document.createElement("div");
        selSummaryRow.className = "aisel2ris-selection-summary";
        const selSummaryText = document.createElement("span");
        selSummaryText.id = "aisel2ris-selection-summary";
        const footerRepoLink = document.createElement("a");
        footerRepoLink.href = REPO_URL;
        footerRepoLink.target = "_blank";
        footerRepoLink.rel = "noopener noreferrer";
        footerRepoLink.className = "aisel2ris-footer-repo";
        footerRepoLink.textContent = `AISeL2RIS v${SCRIPT_VERSION} · GitHub ↗`;
        selSummaryRow.append(selSummaryText, footerRepoLink);

        const enrichLabel = document.createElement("label");
        enrichLabel.className = "aisel2ris-enrich-toggle aisel2ris-check-label";
        const enrichCheck = document.createElement("input");
        enrichCheck.type = "checkbox";
        enrichCheck.id = "aisel2ris-enrich-check";
        enrichCheck.className = "aisel2ris-check";
        enrichCheck.checked = state.deepEnrich;
        enrichCheck.addEventListener("change", () => {
            state.deepEnrich = enrichCheck.checked;
        });
        const enrichText = document.createElement("span");
        enrichText.className = "aisel2ris-check-text";
        enrichText.textContent = "Fetch full article metadata (DOIs, Keywords, ISSNs, PDF URLs & Affiliations)";
        enrichLabel.append(enrichCheck, enrichText);
        footerLeft.append(selSummaryRow, enrichLabel);

        const footerActions = document.createElement("div");
        footerActions.className = "aisel2ris-footer-actions";

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "aisel2ris-secondary-btn";
        cancelBtn.id = "aisel2ris-cancel-btn";
        cancelBtn.textContent = "Close";
        cancelBtn.addEventListener("click", () => {
            if (activeOperationAbort) {
                activeOperationAbort.abort();
            } else {
                dialogEl.close();
            }
        });

        const downloadAllBtn = document.createElement("button");
        downloadAllBtn.type = "button";
        downloadAllBtn.className = "aisel2ris-secondary-btn";
        downloadAllBtn.id = "aisel2ris-download-all-btn";
        downloadAllBtn.title = "Export all search results regardless of current selection";
        downloadAllBtn.addEventListener("click", () => executeRisDownload(state.allRecords));

        const downloadBtn = document.createElement("button");
        downloadBtn.type = "button";
        downloadBtn.className = "aisel2ris-primary-btn";
        downloadBtn.id = "aisel2ris-download-btn";
        downloadBtn.addEventListener("click", () => {
            const selected = state.allRecords.filter((r) => state.selectedIds.has(r.id));
            executeRisDownload(selected);
        });

        footerActions.append(cancelBtn, downloadAllBtn, downloadBtn);
        footer.append(footerLeft, footerActions);

        dialogEl.append(header, body, footer);
        document.body.appendChild(dialogEl);

        // Fallback for browsers without declarative `<dialog closedby="any">` support (e.g. Safari)
        if (!("closedBy" in HTMLDialogElement.prototype)) {
            const isOutsideDialog = (ev, dlg) => {
                const r = dlg.getBoundingClientRect();
                return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
            };
            let pressedOutside = false;
            dialogEl.addEventListener("pointerdown", (ev) => {
                pressedOutside = ev.target === dialogEl && isOutsideDialog(ev, dialogEl);
            });
            dialogEl.addEventListener("pointerup", (ev) => {
                if (pressedOutside && ev.target === dialogEl && isOutsideDialog(ev, dialogEl) && !activeOperationAbort) {
                    dialogEl.close();
                }
                pressedOutside = false;
            });
        }

        dialogEl.addEventListener("close", () => {
            dialogEl.returnValue = "";
            if (activeOperationAbort) {
                activeOperationAbort.abort();
            }
        });

        return dialogEl;
    }

    function groupRecordsBy(items, keyFn) {
        if (typeof Object.groupBy === "function") {
            return Object.groupBy(items, keyFn);
        }
        const map = Object.create(null);
        for (const item of items) {
            const k = keyFn(item);
            (map[k] ??= []).push(item);
        }
        return map;
    }

    function applyPreset(presetName) {
        state.selectedIds.clear();
        for (const rec of state.allRecords) {
            if (presetName === "all") {
                state.selectedIds.add(rec.id);
            } else if (presetName === "core" && CATEGORY_MAP[rec.category]?.core) {
                state.selectedIds.add(rec.id);
            } else if (presetName.startsWith("aisel:")) {
                const targetType = presetName.slice("aisel:".length);
                if (rec.aiselType === targetType) {
                    state.selectedIds.add(rec.id);
                }
            }
        }
        refreshAllViewsAfterSelectionChange();
    }

    function renderSidebarList() {
        const listEl = document.getElementById("aisel2ris-facet-list");
        const hintEl = document.getElementById("aisel2ris-tab-hint");
        if (!listEl) return;

        if (hintEl) {
            if (state.sidebarTab === "aiselTypes") {
                hintEl.hidden = false;
                hintEl.textContent = "AISeL groups collections by Digital Commons container template (Journal, Conference, Series). Many full conferences (e.g. ECIS 2019–2023, PACIS ≤2023, WI, ACIS) and TREOs live inside 'Series', but AISeL2RIS still exports them with clean Zotero RIS types.";
            } else {
                hintEl.hidden = true;
            }
        }

        let buckets = [];
        if (state.sidebarTab === "categories") {
            const grouped = groupRecordsBy(state.allRecords, (r) => r.category);
            for (const cat of CATEGORIES) {
                const items = grouped[cat.id] ?? [];
                if (items.length === 0) continue;
                buckets.push({
                    filterType: "category",
                    key: cat.id,
                    label: cat.label,
                    title: cat.description,
                    badge: cat.risBadge,
                    badgeColor: cat.color,
                    badgeBg: cat.bg,
                    items
                });
            }
        } else if (state.sidebarTab === "aiselTypes") {
            const grouped = groupRecordsBy(state.allRecords, (r) => r.aiselType || "Conference");
            for (const at of AISEL_TYPES) {
                const items = grouped[at.id] ?? [];
                if (items.length === 0) continue;
                buckets.push({
                    filterType: "aiselType",
                    key: at.id,
                    label: `AISeL: ${at.label}`,
                    title: at.description,
                    badge: at.id.toUpperCase(),
                    badgeColor: at.color,
                    badgeBg: at.bg,
                    items
                });
            }
        } else if (state.sidebarTab === "venues") {
            const grouped = groupRecordsBy(state.allRecords, (r) => r.venueGroup);
            buckets = Object.keys(grouped)
                .map((venue) => ({
                    filterType: "venue",
                    key: venue,
                    label: venue,
                    title: venue,
                    badge: "",
                    items: grouped[venue] ?? []
                }))
                .toSorted((a, b) => b.items.length - a.items.length || a.label.localeCompare(b.label));
        } else {
            const grouped = groupRecordsBy(state.allRecords, (r) => r.year);
            buckets = Object.keys(grouped)
                .map((yr) => ({
                    filterType: "year",
                    key: yr,
                    label: yr,
                    title: `Publication Year: ${yr}`,
                    badge: "",
                    items: grouped[yr] ?? []
                }))
                .toSorted((a, b) => b.label.localeCompare(a.label, undefined, { numeric: true }));
        }

        const nodes = buckets.map((bucket) => {
            const selectedInBucket = bucket.items.reduce(
                (acc, r) => acc + (state.selectedIds.has(r.id) ? 1 : 0),
                0
            );
            const allChecked = selectedInBucket === bucket.items.length && bucket.items.length > 0;
            const someChecked = selectedInBucket > 0 && selectedInBucket < bucket.items.length;

            const row = document.createElement("div");
            row.className = "aisel2ris-facet-item";
            const isFiltered = state.activeFilter?.type === bucket.filterType && state.activeFilter?.value === bucket.key;
            row.dataset.activeFilter = isFiltered ? "true" : "false";

            const label = document.createElement("label");
            label.className = "aisel2ris-check-label";
            label.title = bucket.title;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "aisel2ris-check";
            cb.checked = allChecked;
            cb.indeterminate = someChecked;
            cb.addEventListener("change", () => {
                if (cb.checked) {
                    for (const item of bucket.items) state.selectedIds.add(item.id);
                } else {
                    for (const item of bucket.items) state.selectedIds.delete(item.id);
                }
                refreshAllViewsAfterSelectionChange();
            });

            const nameSpan = document.createElement("span");
            nameSpan.className = "aisel2ris-facet-name aisel2ris-check-text";
            nameSpan.textContent = bucket.label;
            label.append(cb, nameSpan);

            const meta = document.createElement("div");
            meta.className = "aisel2ris-facet-meta";

            if (bucket.badge) {
                const tyPill = document.createElement("span");
                tyPill.className = "aisel2ris-ty-pill";
                tyPill.style.color = bucket.badgeColor;
                tyPill.style.backgroundColor = bucket.badgeBg;
                tyPill.textContent = bucket.badge;
                meta.appendChild(tyPill);
            }

            const countPill = document.createElement("span");
            countPill.className = "aisel2ris-count-pill";
            countPill.textContent = `${selectedInBucket}/${bucket.items.length}`;

            const filterBtn = document.createElement("button");
            filterBtn.type = "button";
            filterBtn.className = "aisel2ris-only-btn";
            filterBtn.textContent = isFiltered ? "All" : "View";
            filterBtn.title = isFiltered ? "Clear view filter" : `Filter right-hand list to ${bucket.label}`;
            filterBtn.addEventListener("click", () => {
                if (isFiltered) {
                    state.activeFilter = null;
                } else {
                    state.activeFilter = { type: bucket.filterType, value: bucket.key };
                }
                renderSidebarList();
                recomputeFilteredAndRenderArticles();
            });

            meta.append(countPill, filterBtn);
            row.append(label, meta);
            return row;
        });

        listEl.replaceChildren(...nodes);
    }

    function sortRecordsList(records) {
        switch (state.sortBy) {
            case "aiselType":
                return records.toSorted((a, b) => {
                    const oa = AISEL_TYPE_MAP[a.aiselType]?.order ?? 99;
                    const ob = AISEL_TYPE_MAP[b.aiselType]?.order ?? 99;
                    return oa - ob || (b.numericYear - a.numericYear) || a.index - b.index;
                });
            case "category":
                return records.toSorted((a, b) => {
                    const oa = CATEGORY_MAP[a.category]?.order ?? 99;
                    const ob = CATEGORY_MAP[b.category]?.order ?? 99;
                    return oa - ob || (b.numericYear - a.numericYear) || a.index - b.index;
                });
            case "yearDesc":
                return records.toSorted((a, b) => (b.numericYear - a.numericYear) || a.index - b.index);
            case "yearAsc":
                return records.toSorted((a, b) => {
                    const ya = a.numericYear || 9999;
                    const yb = b.numericYear || 9999;
                    return (ya - yb) || a.index - b.index;
                });
            case "venueAsc":
                return records.toSorted((a, b) => a.publicationTitle.localeCompare(b.publicationTitle) || (b.numericYear - a.numericYear));
            case "titleAsc":
                return records.toSorted((a, b) => a.title.localeCompare(b.title));
            case "relevance":
            default:
                return records.toSorted((a, b) => a.index - b.index);
        }
    }

    function recomputeFilteredAndRenderArticles() {
        const q = state.searchQuery.trim().toLowerCase();
        const af = state.activeFilter;

        const matching = state.allRecords.filter((rec) => {
            if (af) {
                if (af.type === "category" && rec.category !== af.value) return false;
                if (af.type === "aiselType" && rec.aiselType !== af.value) return false;
                if (af.type === "venue" && rec.venueGroup !== af.value) return false;
                if (af.type === "year" && rec.year !== af.value) return false;
            }
            if (q) {
                const haystack = `${rec.title} ${rec.authors.join(" ")} ${rec.publicationTitle} ${rec.aiselType} ${rec.year} ${rec.abstract}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });

        state.filteredRecords = sortRecordsList(matching);
        renderFilterStatusBar();
        renderArticleListInitial();
    }

    function renderFilterStatusBar() {
        const bar = document.getElementById("aisel2ris-filter-status");
        if (!bar) return;

        const leftSpan = document.createElement("span");
        let statusText = `Matching view: ${state.filteredRecords.length.toLocaleString()} of ${state.allRecords.length.toLocaleString()} total search results`;
        if (state.activeFilter) {
            let filterName = state.activeFilter.value;
            if (state.activeFilter.type === "category") {
                filterName = CATEGORY_MAP[state.activeFilter.value]?.label || filterName;
            } else if (state.activeFilter.type === "aiselType") {
                filterName = `AISeL: ${filterName}`;
            }
            statusText += ` · Filter: ${filterName}`;
        }
        leftSpan.textContent = statusText;

        const nodes = [leftSpan];
        if (state.activeFilter || state.searchQuery.trim()) {
            const clearBtn = document.createElement("button");
            clearBtn.type = "button";
            clearBtn.className = "aisel2ris-only-btn";
            clearBtn.textContent = "Reset Filters";
            clearBtn.addEventListener("click", () => {
                state.activeFilter = null;
                state.searchQuery = "";
                const input = document.getElementById("aisel2ris-search-input");
                if (input) input.value = "";
                renderSidebarList();
                recomputeFilteredAndRenderArticles();
            });
            nodes.push(clearBtn);
        }

        bar.replaceChildren(...nodes);
    }

    function createArticleCardNode(rec) {
        const cat = CATEGORY_MAP[rec.category] || CATEGORY_MAP.other;
        const isSelected = state.selectedIds.has(rec.id);

        const card = document.createElement("div");
        card.className = "aisel2ris-article-card";
        card.dataset.recordId = rec.id;
        card.dataset.selected = isSelected ? "true" : "false";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = isSelected;
        cb.setAttribute("aria-label", `Select "${rec.title}"`);
        cb.addEventListener("change", () => {
            if (cb.checked) {
                state.selectedIds.add(rec.id);
            } else {
                state.selectedIds.delete(rec.id);
            }
            card.dataset.selected = cb.checked ? "true" : "false";
            renderSidebarList();
            updateFooterSummary();
        });

        const content = document.createElement("div");
        content.className = "aisel2ris-article-content";

        const topRow = document.createElement("div");
        topRow.className = "aisel2ris-article-top";

        const badge = document.createElement("span");
        badge.className = "aisel2ris-cat-badge";
        badge.style.color = cat.color;
        badge.style.backgroundColor = cat.bg;
        badge.style.borderColor = cat.border;
        badge.textContent = `${cat.shortLabel} · ${rec.risType}`;

        const aiselPill = document.createElement("span");
        aiselPill.className = "aisel2ris-aisel-pill";
        aiselPill.title = `AISeL coarse container category: ${rec.aiselType}`;
        aiselPill.textContent = `AISeL: ${rec.aiselType}`;

        const venueMeta = [];
        if (rec.publicationTitle) venueMeta.push(rec.publicationTitle);
        if (rec.volume) venueMeta.push(`Vol. ${rec.volume}${rec.issue ? `, Iss. ${rec.issue}` : ""}`);
        if (rec.startPage) {
            venueMeta.push(`pp. ${rec.startPage}${rec.endPage ? `–${rec.endPage}` : ""}`);
        } else if (rec.articleNumber) {
            venueMeta.push(`Art./Paper ${rec.articleNumber}`);
        }
        if (rec.year && rec.year !== "Unknown") venueMeta.push(rec.year);

        const venueSpan = document.createElement("span");
        venueSpan.className = "aisel2ris-article-venue";
        venueSpan.textContent = venueMeta.join(" · ");

        topRow.append(badge, aiselPill, venueSpan);

        const titleDiv = document.createElement("div");
        titleDiv.className = "aisel2ris-article-title";
        if (rec.url) {
            const link = document.createElement("a");
            link.href = rec.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = rec.title;
            titleDiv.appendChild(link);
        } else {
            titleDiv.textContent = rec.title;
        }

        const authorsDiv = document.createElement("div");
        authorsDiv.className = "aisel2ris-article-authors";
        authorsDiv.textContent = rec.authors.length > 0 ? rec.authors.join("; ") : "Unknown author";

        content.append(topRow, titleDiv, authorsDiv);

        if (rec.abstract) {
            const details = document.createElement("details");
            details.className = "aisel2ris-article-details";
            const summary = document.createElement("summary");
            summary.textContent = "Abstract";
            const absP = document.createElement("p");
            absP.textContent = rec.abstract;
            details.append(summary, absP);
            content.appendChild(details);
        }

        card.append(cb, content);
        return card;
    }

    function renderArticleListInitial() {
        const listEl = document.getElementById("aisel2ris-article-list");
        if (!listEl) return;

        scrollObserver?.disconnect();
        state.renderedCount = 0;

        if (state.filteredRecords.length === 0) {
            const empty = document.createElement("div");
            empty.className = "aisel2ris-empty";
            empty.textContent = "No articles match the current filter criteria.";
            listEl.replaceChildren(empty);
            listEl.scrollTop = 0;
            return;
        }

        listEl.replaceChildren();
        listEl.scrollTop = 0;
        appendNextArticleBatch(listEl);
    }

    function appendNextArticleBatch(listEl) {
        listEl.querySelector(".aisel2ris-sentinel")?.remove();

        const slice = state.filteredRecords.slice(state.renderedCount, state.renderedCount + RENDER_BATCH_SIZE);
        if (slice.length === 0) return;

        const frag = document.createDocumentFragment();
        for (const rec of slice) {
            frag.appendChild(createArticleCardNode(rec));
        }
        state.renderedCount += slice.length;

        if (state.renderedCount < state.filteredRecords.length) {
            const sentinel = document.createElement("div");
            sentinel.className = "aisel2ris-sentinel";
            frag.appendChild(sentinel);
            listEl.appendChild(frag);

            scrollObserver = new IntersectionObserver(
                (entries) => {
                    if (entries.some((e) => e.isIntersecting)) {
                        scrollObserver?.disconnect();
                        appendNextArticleBatch(listEl);
                    }
                },
                { root: listEl, rootMargin: "300px" }
            );
            scrollObserver.observe(sentinel);
        } else {
            listEl.appendChild(frag);
        }
    }

    function syncVisibleArticleCheckboxes() {
        const listEl = document.getElementById("aisel2ris-article-list");
        if (!listEl) return;
        for (const card of listEl.querySelectorAll(".aisel2ris-article-card")) {
            const id = card.dataset.recordId;
            const checked = state.selectedIds.has(id);
            card.dataset.selected = checked ? "true" : "false";
            const cb = card.querySelector('input[type="checkbox"]');
            if (cb) cb.checked = checked;
        }
    }

    function updateFooterSummary() {
        const summaryEl = document.getElementById("aisel2ris-selection-summary");
        const downloadBtn = document.getElementById("aisel2ris-download-btn");
        const downloadAllBtn = document.getElementById("aisel2ris-download-all-btn");
        const count = state.selectedIds.size;
        const total = state.allRecords.length;

        if (summaryEl) {
            summaryEl.textContent = `${count.toLocaleString()} of ${total.toLocaleString()} search results selected`;
        }
        if (downloadAllBtn) {
            downloadAllBtn.hidden = (count === total || total === 0);
            downloadAllBtn.textContent = `Download All (${total.toLocaleString()})`;
        }
        if (downloadBtn && downloadBtn.dataset.busy !== "true") {
            downloadBtn.disabled = count === 0;
            const label = count === total
                ? `Download All RIS (${total.toLocaleString()})`
                : `Download Selected RIS (${count.toLocaleString()})`;
            downloadBtn.replaceChildren(document.createTextNode(label));
        }
    }

    function refreshAllViewsAfterSelectionChange() {
        renderSidebarList();
        syncVisibleArticleCheckboxes();
        updateFooterSummary();
    }

    // =========================================================================
    // 9. End-to-End Export Flows (Modal Selection & 1-Click Direct Download)
    // =========================================================================

    async function handleExportEntry(directDownload = false) {
        if (isBusyExporting) return;

        const abortController = new AbortController();
        activeOperationAbort = abortController;
        setAllPageButtonsExporting(true, "Exporting...");

        try {
            const { records } = await fetchAllSearchRecords((loaded, total) => {
                const label = total > 0
                    ? `Exporting... (${loaded.toLocaleString()}/${total.toLocaleString()})`
                    : `Exporting... (${loaded.toLocaleString()})`;
                setAllPageButtonsExporting(true, label);
            }, abortController.signal);

            if (records.length === 0) {
                showToast("No exportable records were found for this AISeL search.", "error");
                return;
            }

            // 1-Click Direct Download: export ALL matching search results immediately to `.ris`
            if (directDownload) {
                const risContent = buildRisContent(records);
                const filename = buildExportFilename();
                triggerRisDownload(risContent, filename);
                showToast(`Downloaded all ${records.length.toLocaleString()} search results to ${filename}`);
                return;
            }

            // Open interactive Selection & Category Sorting Modal
            state.allRecords = records;
            state.selectedIds = new Set(records.map((r) => r.id));
            state.activeFilter = null;
            state.searchQuery = "";
            state.sortBy = "relevance";
            state.deepEnrich = records.length <= 25;

            const dlg = ensureDialog();
            const enrichCheck = document.getElementById("aisel2ris-enrich-check");
            if (enrichCheck) enrichCheck.checked = state.deepEnrich;

            const searchInput = document.getElementById("aisel2ris-search-input");
            if (searchInput) searchInput.value = "";

            const sortSelect = document.getElementById("aisel2ris-sort-select");
            if (sortSelect) sortSelect.value = "relevance";

            const subtitle = document.getElementById("aisel2ris-subtitle");
            if (subtitle) {
                const catCount = new Set(records.map((r) => r.category)).size;
                subtitle.textContent = `Loaded all ${records.length.toLocaleString()} search results across ${catCount} categories`;
            }

            renderSidebarList();
            recomputeFilteredAndRenderArticles();
            updateFooterSummary();

            if (!dlg.open) {
                dlg.showModal();
            }
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
                showToast("Export cancelled.");
            } else {
                const msg = (err instanceof DOMException && err.name === "TimeoutError")
                    ? "AISeL export request timed out. Please try again."
                    : `Export failed: ${err.message || err}`;
                console.error("[AISeL2RIS]", new Error(msg, { cause: err }));
                showToast(msg, "error");
            }
        } finally {
            activeOperationAbort = null;
            setAllPageButtonsExporting(false);
        }
    }

    async function executeRisDownload(targetRecords) {
        if (!targetRecords || targetRecords.length === 0 || activeOperationAbort) return;

        const downloadBtn = document.getElementById("aisel2ris-download-btn");
        const downloadAllBtn = document.getElementById("aisel2ris-download-all-btn");
        const cancelBtn = document.getElementById("aisel2ris-cancel-btn");
        const abortController = new AbortController();
        activeOperationAbort = abortController;

        setAllPageButtonsExporting(true, "Exporting...");
        if (downloadBtn) {
            downloadBtn.dataset.busy = "true";
            downloadBtn.disabled = true;
            downloadBtn.replaceChildren(parseSvgMarkup(SPINNER_SVG), document.createTextNode("Exporting..."));
        }
        if (downloadAllBtn) downloadAllBtn.disabled = true;
        if (cancelBtn && state.deepEnrich) cancelBtn.textContent = "Abort";

        try {
            if (state.deepEnrich) {
                const unenriched = targetRecords.filter((r) => !r.enriched);
                if (unenriched.length > 0) {
                    await enrichRecordsPool(unenriched, abortController.signal, (done, total) => {
                        const progressLabel = `Exporting... (${done.toLocaleString()}/${total.toLocaleString()})`;
                        if (downloadBtn) {
                            downloadBtn.replaceChildren(
                                parseSvgMarkup(SPINNER_SVG),
                                document.createTextNode(progressLabel)
                            );
                        }
                        setAllPageButtonsExporting(true, progressLabel);
                    });
                }
            }

            const risContent = buildRisContent(targetRecords);
            const filename = buildExportFilename();
            triggerRisDownload(risContent, filename);

            dialogEl?.close();
            showToast(`Exported ${targetRecords.length.toLocaleString()} references to ${filename}`);
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
                showToast("Export cancelled.");
            } else {
                console.error("[AISeL2RIS] RIS generation error", new Error("Failed during RIS export", { cause: err }));
                showToast(`Export error: ${err.message || err}`, "error");
            }
        } finally {
            activeOperationAbort = null;
            setAllPageButtonsExporting(false);
            if (downloadBtn) delete downloadBtn.dataset.busy;
            if (downloadAllBtn) downloadAllBtn.disabled = false;
            if (cancelBtn) cancelBtn.textContent = "Close";
            updateFooterSummary();
        }
    }

    // =========================================================================
    // 10. Initialization & YUI3 Dynamic DOM Observer
    // =========================================================================

    function initDomIntegration() {
        mountSearchButtons();
        const domObserver = new MutationObserver(() => {
            if (
                !document.getElementById("aisel2ris-toolbar-btn") ||
                document.querySelectorAll(".aisel2ris-inline-group").length === 0
            ) {
                mountSearchButtons();
            }
        });
        if (document.body) {
            domObserver.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (document.readyState === "loading") {
        window.addEventListener("DOMContentLoaded", initDomIntegration, { once: true });
    } else {
        initDomIntegration();
    }

})();
