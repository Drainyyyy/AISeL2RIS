// ==UserScript==
// @name         AISeL2RIS
// @namespace    https://github.com/Drainyyyy/AISeL2RIS
// @version      1.0.0
// @description  Export AIS Electronic Library (AISeL) search results to cleanly classified, Zotero-ready RIS files with category and individual article selection.
// @author       JR
// @match        https://aisel.aisnet.org/do/search*
// @match        http://aisel.aisnet.org/do/search*
// @icon         https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/res/img/logo.svg
// @updateURL    https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js
// @downloadURL  https://raw.githubusercontent.com/Drainyyyy/AISeL2RIS/main/aisel2ris.user.js
// @supportURL   https://github.com/Drainyyyy/AISeL2RIS/issues
// @grant        none
// @license      MIT
// ==/UserScript==

(function() {
    'use strict';
    console.log("[AISeL2RIS] AISeL2RIS is active. https://github.com/Drainyyyy/AISeL2RIS");

    // =========================================================================
    // 1. Constants, Brand Assets & AISeL Venue Knowledge Base
    // =========================================================================

    const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="24" height="24" aria-hidden="true"><rect width="128" height="128" rx="24" fill="#1e2a36"/><path d="M30 44V24h22v6h46v14" fill="#e8e1d3"/><path d="M36 44V34h22v4h34v6" fill="#cfc5b0"/><rect x="18" y="44" width="92" height="66" rx="4" fill="#6b4a36"/><rect x="40" y="54" width="48" height="26" rx="2" fill="#e8e1d3" stroke="#c2a66b" stroke-width="3"/><text x="65.5" y="74" font-family="Arial, Helvetica, sans-serif" font-size="20" font-weight="700" letter-spacing="3" text-anchor="middle" fill="#1e2a36">RIS</text><path d="M64 84v17M57 94l7 7 7-7M55 107h18" fill="none" stroke="#c2a66b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const SPINNER_SVG = `<svg class="aisel2ris-spin" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10"/></svg>`;

    const CATEGORIES = [
        {
            id: "journal",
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
            label: "Conference Papers",
            shortLabel: "Conference",
            risBadge: "CONF",
            color: "#1e6f50",
            bg: "#ecfdf5",
            border: "#a7f3d0",
            core: true,
            description: "Full papers in conference proceedings (ICIS, ECIS, HICSS, AMCIS, PACIS, WI, ACIS, etc.)"
        },
        {
            id: "rip",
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

    const RENDER_BATCH_SIZE = 80;
    const ENRICH_CONCURRENCY = 6;

    // =========================================================================
    // 2. Passive Search Query Tracking (YUI3 AJAX + URL + Advanced Search Form)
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

    // Check already-completed resource entries in case YUI3 fired before script init
    if (typeof performance !== "undefined" && typeof performance.getEntriesByType === "function") {
        for (const entry of performance.getEntriesByType("resource")) {
            captureResultsUrl(entry.name);
        }
    }

    // Passively observe future YUI3 XHR calls for facet clicks & pagination
    const origXhrOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        captureResultsUrl(typeof url === "string" ? url : String(url ?? ""));
        return origXhrOpen.call(this, method, url, ...rest);
    };

    /**
     * Builds the exact AISeL native Bibliography Export (`/do/search/results/refer`) URL
     * matching the active search query, sidebar facets, sort order, and advanced filters.
     */
    function buildReferExportUrl() {
        const exportUrl = new URL("/do/search/results/refer", window.location.origin);

        // Priority 1: If YUI3 has issued a live `/do/search/results/json` request (facets/sort/query),
        // mirror its exact parameters.
        if (lastObservedResultsJsonUrl) {
            const jsonParams = new URL(lastObservedResultsJsonUrl, window.location.origin).searchParams;
            for (const [k, v] of jsonParams.entries()) {
                if (k === "start" || k === "format" || k === "dlt" || k === "callback") continue;
                if (k === "facet" && !v.trim()) continue;
                exportUrl.searchParams.append(k, v);
            }
        } else {
            // Priority 2: Combine current page query parameters + `#advanced-search` form if on `/do/search/advanced`
            const pageParams = new URL(window.location.href).searchParams;
            const advForm = document.querySelector("form#advanced-search");
            const isOnAdvancedPage = window.location.pathname.includes("/advanced") && advForm;

            if (isOnAdvancedPage) {
                const formData = new FormData(advForm);
                for (const [k, v] of formData.entries()) {
                    const strVal = String(v).trim();
                    if (!strVal || k === "start" || k === "format" || k === "search") continue;
                    exportUrl.searchParams.append(k, strVal);
                }
            } else {
                for (const [k, v] of pageParams.entries()) {
                    if (k === "start" || k === "format" || k === "dlt") continue;
                    if (k === "facet" && !v.trim()) continue;
                    exportUrl.searchParams.append(k, v);
                }
            }

            // Ensure live search box edits are reflected if `q` wasn't in URL yet
            if (!exportUrl.searchParams.get("q")) {
                const liveQ = document.querySelector('#local-search input[name="q"], #advanced-search input[name="q"], input[name="q"]');
                if (liveQ && liveQ.value.trim()) {
                    exportUrl.searchParams.set("q", liveQ.value.trim());
                }
            }

            // Default context to AISeL (509156) if neither context nor fq is set
            if (!exportUrl.searchParams.has("context") && !exportUrl.searchParams.has("fq")) {
                exportUrl.searchParams.set("context", "509156");
            }
        }

        // Always start export at index 0 so browsing page 2+ doesn't skip earlier hits
        exportUrl.searchParams.set("start", "0");
        if (!exportUrl.searchParams.has("sort")) {
            exportUrl.searchParams.set("sort", "score");
        }
        exportUrl.searchParams.set("dlt", `Export${Math.floor(10000 + Math.random() * 89999)}`);

        return exportUrl.href;
    }

    /**
     * Collects direct PDF links already visible on the current search results DOM for zero-cost enrichment.
     */
    function harvestVisibleDomPdfLinks() {
        const pdfMap = new Map();
        for (const item of document.querySelectorAll("#results-list .result")) {
            const titleAnchor = item.querySelector(".title a[href]");
            const pdfAnchor = item.querySelector(".download.pdf a[href], a.pdf[href]");
            if (titleAnchor && pdfAnchor) {
                const normItemUrl = normalizeAiselUrl(titleAnchor.href);
                pdfMap.set(normItemUrl, normalizeAiselUrl(pdfAnchor.href));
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

    /**
     * Parses AISeL's EndNote Refer (`search_results-refer.txt`) payload into raw objects.
     * Handles multi-line titles (`%T`), multi-paragraph abstracts (`%X`), and stray blank lines.
     */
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
                // Start a new record when `%T` (or `%0` before `%T`) begins after a blank boundary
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
                // Continuation line (e.g. wrapped `%T` title or multi-line `%X` abstract)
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

    /**
     * Parses AISeL URL segments for slug, volume, issue, track/minitrack, and article number.
     */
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
                // Extract meaningful conference track/minitrack from intermediate path segments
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
            // Keep empty defaults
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

    /**
     * Parses AISeL `%8` date strings (e.g. "September  4, 2024", "12/2024", "2024")
     * into RIS `DA` (`YYYY/MM/DD/`) and 4-digit `year`.
     */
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
            // Format: "September 4, 2024" or "May 28, 2024"
            const mdy = cleanDate.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
            if (mdy) {
                month = MONTHS[mdy[1].toLowerCase()] || "";
                day = mdy[2].padStart(2, "0");
                if (!year) year = mdy[3];
            } else {
                // Format: "MM/YYYY" or "YYYY/MM/DD"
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
     * Classifies an AISeL record cleanly, fixing AISeL's broken `%0 Journal Article` tags
     * and generic `%B` collection titles (such as bare "Research Papers" or "Panels").
     */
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

        // Extract conference location if embedded in `%B`, e.g. "ICEB 2020 Proceedings (Hong Kong, SAR China)"
        let confLocation = "";
        const locMatch = rawPub.match(/\bProceedings\s*\(([^)]+)\)\s*$/i);
        if (locMatch && !/^HICSS-\d+$/i.test(locMatch[1].trim())) {
            confLocation = locMatch[1].trim();
        }

        // Match known journal or conference series
        const journalMeta = (slug !== "jais_preprints") ? JOURNAL_BY_SLUG[slug] : null;
        let confSeries = null;
        for (const cs of CONFERENCE_SERIES) {
            if (cs.pattern.test(slug)) {
                confSeries = cs;
                break;
            }
        }

        // Extract conference year from slug if needed (for fixing generic `%B` like "Research Papers" on `ecis2019_rp`)
        const slugYearMatch = slug.match(/(19\d{2}|20\d{2})/);
        const venueYear = slugYearMatch ? slugYearMatch[1] : dateInfo.year;

        // Fix generic/ambiguous `%B` titles in AISeL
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

        // Extract volume/issue from `%B` or URL if missing in `%V`/`%N`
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

        // Deterministic classification hierarchy
        let category = "other";
        let risType = "GEN";
        let subtype = "";
        let venueGroup = publicationTitle || "Uncategorized";
        let seriesTitle = "";
        let journalAbbr = "";
        let issn = "";
        let publisher = "Association for Information Systems";
        let language = "";

        const isJournalSignal = Boolean(
            journalMeta ||
            /\/vol\d+\/iss\d+\//i.test(url) ||
            ((rawVol && rawIss) && !/\b(Proceedings|Conference|Workshop|Symposium|TREOs?|Sprouts)\b/i.test(publicationTitle)) ||
            (/\b(Journal|Quarterly|Transactions on|Communications of the Association for Information Systems|Business & Information Systems Engineering|Electronic Markets|Systèmes d'Information et Management)\b/i.test(publicationTitle) &&
                !/\b(Preprints?|Forthcoming|Proceedings|Conference|Workshop)\b/i.test(publicationTitle))
        );

        // 1. Video & Session Recordings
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
        }
        // 2. Preprints, Working Papers & Institutional Directories/Reports
        else if (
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
        }
        // 3. Books, Book Chapters & Cases
        else if (
            slug.includes("aisbooks") ||
            /\b(AIS Books|Book Series|Monograph|Textbook)\b/i.test(publicationTitle) ||
            /^(Book|Book Section|Book Chapter)$/i.test(rawType)
        ) {
            category = "book";
            risType = urlInfo.articleNumber ? "CHAP" : "BOOK";
            subtype = risType === "CHAP" ? "Book Chapter" : "Book";
            venueGroup = publicationTitle || "AIS Books";
        }
        // 4. TREOs, Posters, Roundtables & Exhibition Items
        // Note: `GeneralPresentations` in AMCIS 2014-2015 is bepress's folder name for full papers, NOT TREOs!
        else if (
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
        }
        // 5. Panels, Keynotes, Editorials & Minitrack Introductions
        else if (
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
        }
        // 6. Journal Articles
        else if (isJournalSignal) {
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
        }
        // 7. Research-in-Progress & Short Papers
        else if (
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
        }
        // 8. Workshops & SIG Symposia
        else if (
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
        }
        // 9. Conference Full Papers
        else if (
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
            category,
            risType,
            subtype,
            venueGroup,
            seriesTitle,
            journalAbbr,
            year: dateInfo.year || "Unknown",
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

    /**
     * Fetches an individual AISeL item HTML page (same-origin) to extract DOIs, author keywords,
     * ISSNs/ISBNs, PDF links, exact page numbers, and author affiliations from `bepress_citation_*` tags.
     */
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

        // DOI
        const rawDoi = getMeta("bepress_citation_doi");
        if (rawDoi) {
            record.doi = rawDoi.replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "").trim();
        } else {
            // Fallback: check `#recommended_citation` or `.doi` element on page
            const recCite = doc.querySelector("#recommended_citation, #doi, .doi")?.textContent || "";
            const doiMatch = recCite.match(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)\b/);
            if (doiMatch) {
                record.doi = doiMatch[1].replace(/[.,;]+$/, "");
            }
        }

        // ISSN / ISBN
        const metaIssn = getMeta("bepress_citation_issn");
        if (metaIssn) record.issn = metaIssn;
        const metaIsbn = getMeta("bepress_citation_isbn");
        if (metaIsbn) record.isbn = metaIsbn;

        // Direct PDF URL
        const metaPdf = getMeta("bepress_citation_pdf_url");
        if (metaPdf) record.pdfUrl = normalizeAiselUrl(metaPdf);

        // Pages & Volume/Issue fallback
        const fp = getMeta("bepress_citation_firstpage");
        const lp = getMeta("bepress_citation_lastpage");
        if (fp && !record.startPage) record.startPage = fp;
        if (lp && !record.endPage) record.endPage = lp;
        const mv = getMeta("bepress_citation_volume");
        const mi = getMeta("bepress_citation_issue");
        if (mv && !record.volume) record.volume = mv;
        if (mi && !record.issue) record.issue = mi;

        // Author institutions / affiliations
        const institutions = [...new Set(getAllMeta("bepress_citation_author_institution"))];
        if (institutions.length > 0) {
            record.affiliations = institutions;
        }

        // Keywords (from `<meta name="keywords">` and `#keywords` / subject pills)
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

        // Abstract fallback if Refer omitted `%X`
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
        let cursor = 0;

        async function worker() {
            while (cursor < total) {
                if (userSignal?.aborted) throw new DOMException("Aborted", "AbortError");
                const currentIdx = cursor++;
                const rec = records[currentIdx];
                try {
                    await enrichRecordFromArticlePage(rec, userSignal);
                } catch (err) {
                    if (userSignal?.aborted) throw err;
                    // Continue gracefully if an individual article page times out or 404s
                }
                completed++;
                onProgress?.(completed, total);
            }
        }

        const workers = Array.from(
            { length: Math.min(ENRICH_CONCURRENCY, total) },
            () => worker()
        );
        await Promise.all(workers);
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

            // 1. Mandatory first tag: Reference Type
            lines.push(`TY  - ${rec.risType}`);

            // 2. Stable Record ID
            pushTag("ID", rec.id);

            // 3. Primary Title & Authors
            pushTag("TI", rec.title);
            for (const author of rec.authors) {
                pushTag("AU", author);
            }

            // 4. Container / Publication / Proceedings / Series Mapping for Zotero
            if (rec.risType === "JOUR") {
                pushTag("T2", rec.publicationTitle);
                pushTag("JF", rec.publicationTitle);
                pushTag("JO", rec.publicationTitle);
                if (rec.journalAbbr) pushTag("JA", rec.journalAbbr);
            } else if (rec.risType === "CONF") {
                // In Zotero's RIS translator, T2 & C3 map to `proceedingsTitle` on `conferencePaper`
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

            // 5. Dates
            if (rec.year && /^\d{4}$/.test(rec.year)) {
                pushTag("PY", rec.year);
            }
            if (rec.risDate) {
                pushTag("DA", rec.risDate);
            }

            // 6. Volume, Issue, Pages & Article/Paper Number
            pushTag("VL", rec.volume);
            pushTag("IS", rec.issue);
            if (rec.startPage) {
                pushTag("SP", rec.startPage);
                if (rec.endPage) pushTag("EP", rec.endPage);
            } else if (rec.articleNumber) {
                // Standard RIS custom field for Article / Paper Number when page ranges are absent
                pushTag("C7", rec.articleNumber);
            }

            // 7. Identifiers, Publisher, Location & Subtype
            pushTag("DO", rec.doi);
            pushTag("SN", rec.issn || rec.isbn);
            pushTag("PB", rec.publisher);
            pushTag("CY", rec.confLocation);
            pushTag("M3", rec.subtype);
            pushTag("LA", rec.language);

            // 8. URLs & Full-Text Links
            pushTag("UR", rec.url);
            pushTag("L1", rec.pdfUrl);

            // 9. Abstract (use single CRLF between paragraphs so no blank line splits strict RIS parsers)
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

            // 10. Keywords (author keywords + track + subtype tags for Zotero organization)
            const kwList = new Set(rec.keywords);
            if (rec.track) kwList.add(rec.track);
            if (rec.category === "rip") kwList.add("Research-in-Progress");
            if (rec.category === "treo") kwList.add("TREO");
            if (rec.category === "workshop") kwList.add("Workshop");
            for (const kw of kwList) {
                pushTag("KW", kw);
            }

            // 11. Author Affiliations
            for (const aff of rec.affiliations) {
                pushTag("AD", aff);
            }

            // 12. Archive / Database Provenance & Access Date
            pushTag("DB", "AIS Electronic Library (AISeL)");
            pushTag("DP", "Association for Information Systems");
            pushTag("Y2", accessDate);

            // 13. Consolidated single note for AISeL track / paper number metadata (avoids multiple child notes in Zotero)
            const noteParts = [];
            if (rec.track) noteParts.push(`Track: ${rec.track}`);
            if (rec.articleNumber && !rec.startPage) noteParts.push(`Paper/Article No.: ${rec.articleNumber}`);
            if (noteParts.length > 0) {
                pushTag("N1", noteParts.join(" | "));
            }

            // 14. Mandatory End-of-Record tag
            lines.push("ER  - ");
            outBlocks.push(lines.join("\r\n"));
        }

        return outBlocks.join("\r\n\r\n") + "\r\n";
    }

    function buildExportFilename() {
        const params = new URL(window.location.href).searchParams;
        const rawQ = params.get("q") || document.querySelector('input[name="q"]')?.value || "search";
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
        if (document.getElementById("aisel2ris-styles")) return;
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

            /* Toolbar button integrated into AISeL's #results-sub-header */
            button.aisel2ris-toolbar-btn {
                flex: 1 1 auto;
                display: inline-flex !important;
                align-items: center;
                justify-content: center;
                gap: 6px;
                margin: 0 !important;
                padding: 0.75em 12px !important;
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
            button.aisel2ris-toolbar-btn:hover:not(:disabled) {
                background: #2b3d4f !important;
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
                width: 16px;
                height: 16px;
                flex-shrink: 0;
            }

            /* Standalone button next to AISeL search submit buttons */
            button.aisel2ris-inline-btn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                margin: 0 5px 0 6px;
                padding: 4px 10px;
                border-radius: 3px;
                border: 1px solid #1e2a36;
                background: #1e2a36;
                color: #f8fafc !important;
                font-family: Arial, Helvetica, sans-serif;
                font-size: 12px;
                font-weight: 700;
                line-height: 1.4;
                cursor: pointer;
                vertical-align: middle;
                box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
                transition: background-color 0.15s ease;
            }
            button.aisel2ris-inline-btn:hover:not(:disabled) {
                background: #2b3d4f;
            }
            button.aisel2ris-inline-btn:focus-visible {
                outline: 3px solid #005fcc;
                outline-offset: 2px;
            }
            button.aisel2ris-inline-btn:disabled {
                cursor: wait;
                background: #334155;
                color: #fde68a !important;
            }
            button.aisel2ris-inline-btn svg {
                width: 15px;
                height: 15px;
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
                width: min(1080px, 94vw);
                height: min(820px, 90vh);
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
                padding: 14px 20px;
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
                font-size: 17px;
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

            /* Cap Warning Banner */
            .aisel2ris-cap-banner {
                padding: 8px 20px;
                background: #fffbeb;
                border-bottom: 1px solid #fde68a;
                color: #92400e;
                font-size: 12px;
                flex-shrink: 0;
            }

            /* Two-Column Workspace */
            .aisel2ris-body {
                display: grid;
                grid-template-columns: 330px 1fr;
                flex: 1 1 auto;
                min-height: 0;
                overflow: hidden;
            }
            @media (max-width: 820px) {
                .aisel2ris-body {
                    grid-template-columns: 1fr;
                    grid-template-rows: 240px 1fr;
                }
            }

            /* Left Sidebar: Presets + Category / Venue / Year Selection */
            .aisel2ris-sidebar {
                display: flex;
                flex-direction: column;
                border-right: 1px solid var(--aisel2ris-border);
                background: var(--aisel2ris-subtle);
                min-height: 0;
                overflow: hidden;
            }
            .aisel2ris-presets {
                padding: 12px 14px 10px;
                border-bottom: 1px solid var(--aisel2ris-border);
                flex-shrink: 0;
            }
            .aisel2ris-presets-label {
                display: block;
                font-size: 11px;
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
                padding: 8px 6px;
                border: none;
                border-bottom: 2px solid transparent;
                border-radius: 0;
                background: transparent;
                color: var(--aisel2ris-muted) !important;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: none;
            }
            .aisel2ris-tab[aria-selected="true"] {
                background: #ffffff;
                color: var(--aisel2ris-accent) !important;
                border-bottom-color: var(--aisel2ris-accent);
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

            /* Right Pane: Search Filter & Individual Articles */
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
                flex: 1 1 220px;
                padding: 6px 10px;
                border: 1px solid #cbd5e1;
                border-radius: 6px;
                font-size: 13px;
                color: var(--aisel2ris-text);
                background: #f8fafc;
            }
            .aisel2ris-search-input:focus {
                outline: 2px solid var(--aisel2ris-accent);
                outline-offset: -1px;
                background: #ffffff;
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
                padding: 12px 20px;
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
                font-size: 13px;
                font-weight: 700;
                color: var(--aisel2ris-text);
                font-variant-numeric: tabular-nums;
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
                align-items: center;
                gap: 8px;
            }
            .aisel2ris-secondary-btn {
                margin: 0;
                padding: 8px 14px;
                border-radius: 7px;
                border: 1px solid #cbd5e1;
                background: #ffffff;
                color: #334155 !important;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                box-shadow: none;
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
                max-width: 380px;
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

    let isFetchingRefer = false;
    let activeDownloadAbort = null;

    function parseSvgMarkup(svgStr) {
        const doc = new DOMParser().parseFromString(svgStr, "image/svg+xml");
        return document.importNode(doc.documentElement, true);
    }

    function setButtonExportingState(btn, exporting, labelOverride) {
        if (!btn) return;
        btn.disabled = exporting;
        btn.setAttribute("aria-busy", exporting ? "true" : "false");
        if (exporting) {
            btn.replaceChildren(parseSvgMarkup(SPINNER_SVG), document.createTextNode(labelOverride || "Exporting..."));
        } else {
            btn.replaceChildren(parseSvgMarkup(LOGO_SVG), document.createTextNode("Export RIS"));
        }
    }

    function setAllPageButtonsExporting(exporting) {
        isFetchingRefer = exporting;
        for (const btn of document.querySelectorAll(".aisel2ris-trigger-btn")) {
            setButtonExportingState(btn, exporting);
        }
    }

    function showToast(message, kind = "info") {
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
        toast._hideTimer = setTimeout(() => toast.remove(), 5000);
    }

    function mountSearchButtons() {
        injectStyles();

        // 1. Primary placement: inside `#results-sub-header` toolbar (next to "Save this search")
        const subHeader = document.querySelector("#results-sub-header");
        if (subHeader && !subHeader.querySelector("#aisel2ris-toolbar-btn")) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.id = "aisel2ris-toolbar-btn";
            btn.className = "aisel2ris-toolbar-btn aisel2ris-trigger-btn";
            btn.title = "Classify and export search results to Zotero-ready RIS (AISeL2RIS)";
            setButtonExportingState(btn, isFetchingRefer);
            btn.addEventListener("click", handleOpenExportFlow);

            const saveForm = subHeader.querySelector("form#save_search");
            if (saveForm) {
                saveForm.appendChild(btn);
            } else {
                btn.style.float = "right";
                subHeader.appendChild(btn);
            }
        }

        // 2. Secondary placement: next to `#do-search` / `#do-search-advanced` submit button
        for (const submitBtn of document.querySelectorAll("#do-search, #do-search-advanced")) {
            const parent = submitBtn.parentElement;
            if (!parent || parent.querySelector(".aisel2ris-inline-btn")) continue;
            const inlineBtn = document.createElement("button");
            inlineBtn.type = "button";
            inlineBtn.className = "aisel2ris-inline-btn aisel2ris-trigger-btn";
            inlineBtn.title = "Export search results to RIS format (AISeL2RIS)";
            setButtonExportingState(inlineBtn, isFetchingRefer);
            inlineBtn.addEventListener("click", handleOpenExportFlow);
            submitBtn.insertAdjacentElement("afterend", inlineBtn);
        }
    }

    // =========================================================================
    // 8. Selection & Export Modal (<dialog>) Controller
    // =========================================================================

    const state = {
        allRecords: [],
        selectedIds: new Set(),
        sidebarTab: "categories", // "categories" | "venues" | "years"
        activeFilter: null,       // { type: "category" | "venue" | "year", value: string } | null
        searchQuery: "",
        filteredRecords: [],
        renderedCount: 0,
        deepEnrich: false,
        totalOnPage: null
    };

    let dialogEl = null;
    let scrollObserver = null;

    function ensureDialog() {
        if (dialogEl && document.body.contains(dialogEl)) return dialogEl;

        dialogEl = document.createElement("dialog");
        dialogEl.id = "aisel2ris-dialog";
        dialogEl.setAttribute("closedby", "any");
        dialogEl.setAttribute("aria-labelledby", "aisel2ris-dialog-title");

        // Header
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

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "aisel2ris-close-btn";
        closeBtn.setAttribute("aria-label", "Close AISeL2RIS dialog");
        closeBtn.textContent = "✕";
        closeBtn.addEventListener("click", () => dialogEl.close());
        header.append(brand, closeBtn);

        // Optional 3,000-cap warning banner
        const capBanner = document.createElement("div");
        capBanner.className = "aisel2ris-cap-banner";
        capBanner.id = "aisel2ris-cap-banner";
        capBanner.hidden = true;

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
            { label: "Core Literature", title: "Select Journals, Conference Papers, RIP & Workshops (exclude TREOs, Panels/Intros, Videos & Reports)", action: () => applyPreset("core") },
            { label: "Journals Only", action: () => applyPreset("journal") },
            { label: "Conferences Only", action: () => applyPreset("conference") }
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
            { id: "categories", label: "Categories" },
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

        const facetList = document.createElement("div");
        facetList.className = "aisel2ris-facet-list";
        facetList.id = "aisel2ris-facet-list";
        sidebar.append(presetsBox, tabsRow, facetList);

        // Main Pane
        const main = document.createElement("div");
        main.className = "aisel2ris-main";

        const filterBar = document.createElement("div");
        filterBar.className = "aisel2ris-filterbar";

        const searchInput = document.createElement("input");
        searchInput.type = "search";
        searchInput.id = "aisel2ris-search-input";
        searchInput.className = "aisel2ris-search-input";
        searchInput.placeholder = "Filter articles by title, author, publication, year, or abstract...";
        searchInput.setAttribute("aria-label", "Filter loaded articles");
        searchInput.autofocus = true;
        searchInput.addEventListener("input", () => {
            state.searchQuery = searchInput.value;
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

        filterBar.append(searchInput, selectVisibleBtn, deselectVisibleBtn);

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

        const selSummary = document.createElement("div");
        selSummary.className = "aisel2ris-selection-summary";
        selSummary.id = "aisel2ris-selection-summary";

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
        footerLeft.append(selSummary, enrichLabel);

        const footerActions = document.createElement("div");
        footerActions.className = "aisel2ris-footer-actions";

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "aisel2ris-secondary-btn";
        cancelBtn.id = "aisel2ris-cancel-btn";
        cancelBtn.textContent = "Close";
        cancelBtn.addEventListener("click", () => {
            if (activeDownloadAbort) {
                activeDownloadAbort.abort();
            } else {
                dialogEl.close();
            }
        });

        const downloadBtn = document.createElement("button");
        downloadBtn.type = "button";
        downloadBtn.className = "aisel2ris-primary-btn";
        downloadBtn.id = "aisel2ris-download-btn";
        downloadBtn.addEventListener("click", handleDownloadSelectedRis);

        footerActions.append(cancelBtn, downloadBtn);
        footer.append(footerLeft, footerActions);

        dialogEl.append(header, capBanner, body, footer);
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
                if (pressedOutside && ev.target === dialogEl && isOutsideDialog(ev, dialogEl) && !activeDownloadAbort) {
                    dialogEl.close();
                }
                pressedOutside = false;
            });
        }

        dialogEl.addEventListener("close", () => {
            dialogEl.returnValue = "";
            if (activeDownloadAbort) {
                activeDownloadAbort.abort();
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
            } else if (presetName === "journal" && rec.category === "journal") {
                state.selectedIds.add(rec.id);
            } else if (presetName === "conference" && (rec.category === "conference" || rec.category === "rip" || rec.category === "workshop")) {
                state.selectedIds.add(rec.id);
            }
        }
        refreshAllViewsAfterSelectionChange();
    }

    function renderSidebarList() {
        const listEl = document.getElementById("aisel2ris-facet-list");
        if (!listEl) return;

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

    function recomputeFilteredAndRenderArticles() {
        const q = state.searchQuery.trim().toLowerCase();
        const af = state.activeFilter;

        state.filteredRecords = state.allRecords.filter((rec) => {
            if (af) {
                if (af.type === "category" && rec.category !== af.value) return false;
                if (af.type === "venue" && rec.venueGroup !== af.value) return false;
                if (af.type === "year" && rec.year !== af.value) return false;
            }
            if (q) {
                const haystack = `${rec.title} ${rec.authors.join(" ")} ${rec.publicationTitle} ${rec.year} ${rec.abstract}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });

        renderFilterStatusBar();
        renderArticleListInitial();
    }

    function renderFilterStatusBar() {
        const bar = document.getElementById("aisel2ris-filter-status");
        if (!bar) return;

        const leftSpan = document.createElement("span");
        let statusText = `Showing ${state.filteredRecords.length.toLocaleString()} of ${state.allRecords.length.toLocaleString()} loaded articles`;
        if (state.activeFilter) {
            const filterName = state.activeFilter.type === "category"
                ? (CATEGORY_MAP[state.activeFilter.value]?.label || state.activeFilter.value)
                : state.activeFilter.value;
            statusText += ` · Filtered by: ${filterName}`;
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

        topRow.append(badge, venueSpan);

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
        const sentinelExisting = listEl.querySelector(".aisel2ris-sentinel");
        sentinelExisting?.remove();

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
                { root: listEl, rootMargin: "280px" }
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
        const count = state.selectedIds.size;
        const total = state.allRecords.length;

        if (summaryEl) {
            summaryEl.textContent = `${count.toLocaleString()} of ${total.toLocaleString()} articles selected for RIS export`;
        }
        if (downloadBtn && downloadBtn.dataset.busy !== "true") {
            downloadBtn.disabled = count === 0;
            downloadBtn.replaceChildren(
                document.createTextNode(`Download RIS (${count.toLocaleString()})`)
            );
        }
    }

    function refreshAllViewsAfterSelectionChange() {
        renderSidebarList();
        syncVisibleArticleCheckboxes();
        updateFooterSummary();
    }

    // =========================================================================
    // 9. End-to-End Export Actions
    // =========================================================================

    async function handleOpenExportFlow() {
        if (isFetchingRefer) return;

        setAllPageButtonsExporting(true);
        try {
            const referUrl = buildReferExportUrl();
            const response = await fetch(referUrl, {
                credentials: "same-origin",
                signal: AbortSignal.timeout(45000)
            });

            if (!response.ok) {
                throw new Error(`AISeL export endpoint returned HTTP ${response.status}`);
            }

            const referText = await response.text();
            const rawRecords = parseReferExport(referText);

            if (rawRecords.length === 0) {
                showToast("No exportable records were returned for this AISeL search.", "error");
                return;
            }

            const domPdfMap = harvestVisibleDomPdfLinks();
            const records = rawRecords.map((raw, idx) => classifyAndNormalizeRecord(raw, idx, domPdfMap));

            state.allRecords = records;
            state.selectedIds = new Set(records.map((r) => r.id));
            state.activeFilter = null;
            state.searchQuery = "";
            state.totalOnPage = getTotalResultsOnPage();
            // Auto-enable Deep Enrichment when result set is concise (<= 25 items), toggleable any time
            state.deepEnrich = records.length <= 25;

            const dlg = ensureDialog();
            const enrichCheck = document.getElementById("aisel2ris-enrich-check");
            if (enrichCheck) enrichCheck.checked = state.deepEnrich;

            const searchInput = document.getElementById("aisel2ris-search-input");
            if (searchInput) searchInput.value = "";

            const subtitle = document.getElementById("aisel2ris-subtitle");
            if (subtitle) {
                const catSummaryCount = new Set(records.map((r) => r.category)).size;
                subtitle.textContent = `Classified ${records.length.toLocaleString()} records from AISeL Bibliography Export across ${catSummaryCount} categories`;
            }

            const capBanner = document.getElementById("aisel2ris-cap-banner");
            if (capBanner) {
                if (state.totalOnPage && state.totalOnPage > records.length && records.length >= 2990) {
                    capBanner.hidden = false;
                    capBanner.textContent = `Note: AISeL caps single bibliography exports at 3,000 records (your search matched ${state.totalOnPage.toLocaleString()} total results). Add a Publication Year or Publication facet on AISeL to export in smaller batches if needed.`;
                } else {
                    capBanner.hidden = true;
                }
            }

            renderSidebarList();
            recomputeFilteredAndRenderArticles();
            updateFooterSummary();

            if (!dlg.open) {
                dlg.showModal();
            }
        } catch (err) {
            const msg = (err instanceof DOMException && err.name === "TimeoutError")
                ? "AISeL export request timed out. Try narrowing your search query."
                : `Export failed: ${err.message || err}`;
            console.error("[AISeL2RIS]", new Error(msg, { cause: err }));
            showToast(msg, "error");
        } finally {
            setAllPageButtonsExporting(false);
        }
    }

    async function handleDownloadSelectedRis() {
        const selectedRecords = state.allRecords.filter((r) => state.selectedIds.has(r.id));
        if (selectedRecords.length === 0 || activeDownloadAbort) return;

        const downloadBtn = document.getElementById("aisel2ris-download-btn");
        const cancelBtn = document.getElementById("aisel2ris-cancel-btn");
        const abortController = new AbortController();
        activeDownloadAbort = abortController;

        setAllPageButtonsExporting(true);
        if (downloadBtn) {
            downloadBtn.dataset.busy = "true";
            downloadBtn.disabled = true;
            downloadBtn.replaceChildren(parseSvgMarkup(SPINNER_SVG), document.createTextNode("Exporting..."));
        }
        if (cancelBtn && state.deepEnrich) {
            cancelBtn.textContent = "Abort";
        }

        try {
            if (state.deepEnrich) {
                const unenriched = selectedRecords.filter((r) => !r.enriched);
                if (unenriched.length > 0) {
                    await enrichRecordsPool(unenriched, abortController.signal, (done, total) => {
                        const progressLabel = `Exporting... (${done}/${total})`;
                        if (downloadBtn) {
                            downloadBtn.replaceChildren(
                                parseSvgMarkup(SPINNER_SVG),
                                document.createTextNode(progressLabel)
                            );
                        }
                        for (const btn of document.querySelectorAll(".aisel2ris-trigger-btn")) {
                            setButtonExportingState(btn, true, progressLabel);
                        }
                    });
                }
            }

            const risContent = buildRisContent(selectedRecords);
            const filename = buildExportFilename();
            triggerRisDownload(risContent, filename);

            dialogEl?.close();
            showToast(`Exported ${selectedRecords.length.toLocaleString()} references to ${filename}`);
        } catch (err) {
            if (err instanceof DOMException && err.name === "AbortError") {
                showToast("Export cancelled.");
            } else {
                console.error("[AISeL2RIS] RIS generation error", new Error("Failed during RIS export", { cause: err }));
                showToast(`Export error: ${err.message || err}`, "error");
            }
        } finally {
            activeDownloadAbort = null;
            setAllPageButtonsExporting(false);
            if (downloadBtn) {
                delete downloadBtn.dataset.busy;
            }
            if (cancelBtn) {
                cancelBtn.textContent = "Close";
            }
            updateFooterSummary();
        }
    }

    // =========================================================================
    // 10. Initialization & YUI3 Dynamic DOM Observer
    // =========================================================================

    mountSearchButtons();

    const domObserver = new MutationObserver(() => {
        if (!document.getElementById("aisel2ris-toolbar-btn") || document.querySelectorAll(".aisel2ris-inline-btn").length === 0) {
            mountSearchButtons();
        }
    });

    if (document.body) {
        domObserver.observe(document.body, { childList: true, subtree: true });
    } else {
        window.addEventListener("DOMContentLoaded", () => {
            mountSearchButtons();
            domObserver.observe(document.body, { childList: true, subtree: true });
        });
    }

})();
