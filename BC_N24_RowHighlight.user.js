// ==UserScript==
// @name         BC N24
// @description  Oznaczanie pol i kolorowanie wierszy w Business Central dla zespolu N24.
// @match        https://businesscentral.dynamics.com/*
// @match        https://app.hrnest.io/*
// @match        https://visualstudio.com/*
// @match        https://*.visualstudio.com/*
// @match        https://dev.azure.com/*
// @match        https://*.atlassian.net/*
// @match        https://nav24.atlassian.net/wiki/admin/guests
// @match        https://admin.atlassian.com/o/093c4d98-9ef4-4ee0-a422-2f94a77b115f/users
// @run-at       document-end
// @version      1.6.0
// @downloadURL  https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/BC_N24_RowHighlight.user.js
// @updateURL    https://raw.githubusercontent.com/bsiuda/tampermonkey-bc-n24/main/BC_N24_RowHighlight.user.js
// @chatgptURL   https://chatgpt.com/share/6aa50138-faa8-83eb-8104-e1efb7d80301
// ==/UserScript==

(function () {

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 1. PODŚWIETLENIE PÓL (nagłówek dokumentu)
  //    Grupy kolorystyczne dla pól sterowanych przez controlname.
  //    Aby dodać pole: wstaw wpis "controlname": "Etykieta PL"
  //    do wybranej grupy.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const GROUPS = {
    red: {
      controls: {
        "Document Date":            'Data dokumentu ("D")',
        "ITIDeliveryDateInvPeriod": 'Data usługi ("D")',
        "ITI VAT Delivery Date":    'Data usługi ("D")',
        "PostingDate":              "Data księgowania (ostatni dzień msc)",
        "Posting Date":             "Data księgowania (ostatni dzień msc)"
      },
      style: {
        background:      "#ffcdd2",
        border:          "1px solid #ef9a9a",
        inputBackground: "#ef9a9a",
        textColor:       "#111111"
      }
    },
    green: {
      controls: {
        // "SomeField": "Etykieta PL"
      },
      style: {
        background:      "#c8e6c9",
        border:          "1px solid #81c784",
        inputBackground: "#a5d6a7",
        textColor:       "#111111"
      }
    },
    yellow: {
      controls: {
        // "AnotherField": "Etykieta PL"
      },
      style: {
        background:      "#fff9c4",
        border:          "1px solid #f9a825",
        inputBackground: "#fff176",
        textColor:       "#111111"
      }
    }
  };
  const SYSTEM_WIDE_DATE_CONTROLS = new Set([
    "Document Date",
    "PostingDate",
    "Posting Date"
  ]);

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // 2. KOLOROWANIE WIERSZY SIATKI
  //    match     â€” string lub tablica stringĂłw (title= lub textContent)
  //    className â€” klasa CSS dodawana do <tr>
  //    matchMode â€” "equals" (domyĹ›lnie) albo "contains"
  //    CSS klas definiuj w ROW_RULES_CSS poniĹĽej.
  //    Aby dodaÄ‡ reguĹ‚Ä™: dodaj obiekt i odpowiadajÄ…cy wpis w CSS.
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const ROW_RULES = [
    { match: "Fixed Price",          className: "n24-row--fixed-price" },
    { match: "Time & Material",      className: "n24-row--tnm"         },
    { match: ["Suma", "Total"],      className: "n24-row--summary", matchMode: "contains" },
  ];

  const REQUIRED_HEADERS = [
    { key: "W_KLIENT", aliases: ["W_KLIENT", "W_KLIENTA"] },
    { key: "W_LINIA_PRODUKTOWA", aliases: ["W_LINIA PRODUKTOWA", "W_LINIA_PRODUKTOWA"] },
    { key: "W_PROJEKT_TYP", aliases: ["W_PROJEKT TYP", "W_PROJEKT_TYP"] },
    { key: "W_RODZAJ_DZIALANIA", aliases: ["W_RODZAJ DZIAŁANIA", "W_RODZAJ_DZIAŁANIA", "W_RODZAJ DZIALANIA", "W_RODZAJ DZIAŁANIA / PRODUKT"] },
    { key: "W_DZIAL", aliases: ["W_DZIAŁ", "W_DZIAL"] }
  ];

  const COLORING_PAGE_IDS = new Set(["88", "1001", "50100"]);
  const DIMENSION_INDICATOR_PAGE_IDS = new Set(["88", "1001"]);
  const QUANTITY_WARNING_THRESHOLD = 6;
  const ROW_INDICATOR_ATTRIBUTE = "data-n24-row-indicator";
  const LONG_JOURNAL_CONFIRMATION_TEXT = "W dzienniku są zapisy dłuższe niż 8h";
  const JOURNAL_AUTO_NO_STORAGE_KEY = "n24_auto_deny_long_journal_entries";
  const JOURNAL_AUTO_NO_TOGGLE_ID = "n24-journal-auto-no-toggle";
  const PROJECT_JOURNAL_HEADER_SIGNATURE = [
    "Nr zadania projektu",
    "DevOps ID",
    "Zużycie budżetu",
    "Ilość"
  ].map(normalizeText);
  const PROJECT_JOURNAL_QUANTITY_HEADERS = ["Ilość", "Quantity"].map(normalizeText);
  const PROJECT_CARD_TITLE = normalizeText("Kartoteka projektu");
  const PROJECT_TASK_HEADER_SIGNATURE = normalizeText("Nr zadania projektu");
  const PROJECT_TASK_TYPE_HEADER_ALIASES = [
    "Typ zadania projektu",
    "Job Task Type"
  ].map(normalizeText);
  const PROJECT_TASK_COLORING_STATUSES = new Set([
    normalizeText("Posting"),
    normalizeText("Księgowalne")
  ]);
  const PROJECT_CARD_TOGGLE_SECTION_NAMES = [
    "Ogólne",
    "Wartość zakontraktowana",
    "Wymiary",
    "Księgowanie",
    "Faktura i wydanie",
    "Czas trwania",
    "RWT i uznanie",
    "Integracja z systemami zewnętrznymi",
    "Integracje z systemami zewnętrznymi"
  ].map(normalizeText);
  const PROJECT_CARD_SECTION_HIDDEN_CLASS = "n24-project-card-section--hidden";
  const PROJECT_CARD_SECTION_TOGGLE_ID = "n24-project-card-section-toggle";
  const PROJECT_TASK_MAXIMIZED_CLASS = "n24-project-task--maximized";
  const PROJECT_TASK_MAXIMIZE_BUTTON_ID = "n24-project-task-maximize";
  const ATLASSIAN_NAV_BUTTON_ID = "n24-atlassian-admin-navigation";
  const ATLASSIAN_GUESTS_HOST = "nav24.atlassian.net";
  const ATLASSIAN_GUESTS_PATH = "/wiki/admin/guests";
  const ATLASSIAN_USERS_HOST = "admin.atlassian.com";
  const ATLASSIAN_USERS_PATH = "/o/093c4d98-9ef4-4ee0-a422-2f94a77b115f/users";
  const ADO_QUICK_ACTIONS_ID = "n24-ado-quick-actions";
  const JIRA_QUICK_ACTIONS_ID = "n24-jira-quick-actions";
  const ADO_WORK_ITEM_PATH = /\/_workitems\/edit\/(\d+)\/?$/i;
  const ADO_OUTLOOK_COMPOSE_URL = "https://outlook.office.com/mail/deeplink/compose";
  const ADO_BC_TASK_BASE_URL = "https://businesscentral.dynamics.com/1dc3db50-611a-4d1f-a628-3302743e8941/NAV24_PL/";
  const ADO_BC_COMPANY = "NAV24 Sp. z o.o.";
  const ADO_BC_TASK_BOOKMARK = "4A_6QMAAAJ7_1UATQBPAC8AVQBJAFIALwAyADAAMgA0AC8AMQA0AAAAAnv_UgAuADAAMwAuADEAMwAwADcAOQA4AF8ARgBQ";

  const MASK_SOURCE_TEXT = "BE778D2A";
  const MASK_TARGET_TEXT = "DEL_BSIUDA";

  const AUTO_APPROVE_DELAY_MS = 1200;
  const AUTO_APPROVE_CLICK_FLAG_PREFIX = "n24_autoapprove_clicked";
  const AUTO_APPROVE_ALLOWED_PATHS = [
    "/requests",
    "/approvals",
    "/wnioski"
  ];
  const JOURNAL_NO_CLICK_DELAY_MS = 2000;

  let autoApprovePendingClickTimer = null;
  let journalLongEntriesConfirmationTimer = null;
  let journalLongEntriesConfirmationPending = false;
  let projectCardSectionsHidden = false;
  let projectTaskMaximized = false;
  const projectTaskGridOriginalStyles = new Map();
  let projectTaskGridElement = null;
  let projectTaskGridContainerElement = null;
  let projectTaskMaximizedRoot = null;
  let projectTaskRootOriginalTop = null;
  let projectTaskMaximizeListenersAttached = false;

  function normalizeText(value) {
    return (value || "")
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .trim();
  }

  const ROW_RULES_CSS = `
    /* Fixed Price â€” bardzo jasny zielony */
    tr.n24-row--fixed-price td {
      background-color: #e8f5e9 !important;
    }
    /* Time & Material â€” bardzo jasny ĹĽĂłĹ‚ty */
    tr.n24-row--tnm td {
      background-color: #fffde7 !important;
    }
    /* Suma / Total â€” pogrubiony tekst */
    tr.n24-row--summary td {
      font-weight: 700 !important;
    }
    tr.n24-row--summary .stringcontrol-read,
    tr.n24-row--summary a {
      font-weight: 700 !important;
    }

    /* Brak wymaganych pĂłl W_* â€” czerwony caĹ‚y wiersz (priorytet) */
    tr.n24-row--missing-required td {
      background-color: #ffcdd2 !important;
    }
    tr.n24-row--quantity-warning td,
    tr.n24-row--quantity-warning td * {
      background-color: #c62828 !important;
      color: #fff !important;
      font-weight: 700 !important;
    }
    tr.n24-row--missing-dimensions-emphasis td,
    tr.n24-row--missing-dimensions-emphasis td * {
      background-color: #c62828 !important;
      color: #fff !important;
      font-weight: 700 !important;
    }
    [${ROW_INDICATOR_ATTRIBUTE}] {
      display: inline-block;
      margin-right: 6px;
      font-weight: 800;
      vertical-align: middle;
      white-space: nowrap;
    }
    .n24-row-indicator--dimensions {
      color: #b26a00 !important;
    }
    tr.n24-row--quantity-warning [${ROW_INDICATOR_ATTRIBUTE}].n24-row-indicator--quantity {
      color: #b71c1c !important;
      background-color: #fff !important;
      border-radius: 50%;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      font-size: 1em;
      font-weight: 900;
      height: 1.35em;
      line-height: 1.35em;
      min-width: 1.35em;
      text-align: center;
    }
    tr.n24-row--missing-dimensions-emphasis [${ROW_INDICATOR_ATTRIBUTE}].n24-row-indicator--dimensions {
      color: #b26a00 !important;
      background-color: #fff !important;
      border-radius: 50%;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
      font-size: 1em;
      font-weight: 900;
      height: 1.35em;
      line-height: 1.35em;
      min-width: 1.35em;
      text-align: center;
    }
    .${PROJECT_CARD_SECTION_HIDDEN_CLASS} {
      display: none !important;
    }
    .${PROJECT_TASK_MAXIMIZED_CLASS} {
      position: fixed !important;
      top: 40px;
      right: 0 !important;
      bottom: 0 !important;
      left: 0 !important;
      z-index: 99999 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      background: #fff !important;
    }
    #${PROJECT_CARD_SECTION_TOGGLE_ID},
    #${PROJECT_TASK_MAXIMIZE_BUTTON_ID} {
      position: fixed;
      top: 52px;
      z-index: 100000;
      padding: 7px 12px;
      border: 1px solid #0078d4;
      border-radius: 3px;
      background: #fff;
      color: #0078d4;
      font: 600 13px "Segoe UI", sans-serif;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    }
    #${PROJECT_CARD_SECTION_TOGGLE_ID} {
      right: 170px;
    }
    #${PROJECT_TASK_MAXIMIZE_BUTTON_ID} {
      right: 270px;
    }
    #${PROJECT_CARD_SECTION_TOGGLE_ID}:hover,
    #${PROJECT_TASK_MAXIMIZE_BUTTON_ID}:hover {
      background: #f3f9fd;
    }
  `;

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Implementacja â€” nie trzeba tu nic zmieniaÄ‡
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  function buildControlCSS(keys, style) {
    if (!keys.length) return "";

    const sel        = keys.map(k => `[controlname="${k}"]`).join(", ");
    const selEdit    = keys.map(k => `[controlname="${k}"] .edit-container`).join(", ");
    const selInput   = keys.flatMap(k => [
      `[controlname="${k}"] input`,
      `[controlname="${k}"] [role="combobox"]`
    ]).join(", ");
    const selPicker  = keys.map(k => `[controlname="${k}"] .ms-nav-valuepickerbutton-embedded`).join(", ");
    const selCaption = keys.flatMap(k =>
      ["", ":link", ":visited", ":hover", ":focus"].map(
        pseudo => `[controlname="${k}"] .ms-nav-edit-control-caption${pseudo}`
      )
    ).join(", ");

    return `
      ${sel} {
        background: ${style.background} !important;
        border: ${style.border} !important;
        border-radius: 6px !important;
        padding: 4px !important;
      }
      ${selEdit} { background: ${style.background} !important; }
      ${selInput} {
        background: ${style.inputBackground} !important;
        color: ${style.textColor} !important;
        border-color: ${style.textColor} !important;
      }
      ${selPicker} { color: ${style.textColor} !important; }
      ${selCaption} {
        background: transparent !important;
        color: ${style.textColor} !important;
        font-weight: 700 !important;
        text-decoration: none !important;
        white-space: normal !important;
        overflow: visible !important;
        text-overflow: clip !important;
        line-height: 1.2 !important;
      }
    `;
  }

  function buildFieldCSS() {
    return Object.values(GROUPS)
      .map(({ controls, style }) => buildControlCSS(Object.keys(controls), style))
      .join("\n");
  }

  function ensureSystemWideDateStyles() {
    if (document.getElementById("n24-date-style")) return;

    const style = document.createElement("style");
    style.id = "n24-date-style";
    style.textContent = buildControlCSS(
      Object.keys(GROUPS.red.controls).filter(control => SYSTEM_WIDE_DATE_CONTROLS.has(control)),
      GROUPS.red.style
    );
    document.head.appendChild(style);
  }

  function ensureStyles(enabled) {
    const existingStyle = document.getElementById("n24-style");
    if (!enabled) {
      existingStyle?.remove();
      document.querySelectorAll(`[${ROW_INDICATOR_ATTRIBUTE}]`).forEach(indicator => indicator.remove());
      return;
    }
    if (existingStyle) return;
    const style = document.createElement("style");
    style.id = "n24-style";
    style.textContent = buildFieldCSS() + ROW_RULES_CSS;
    document.head.appendChild(style);
  }

  function getBusinessCentralPageId() {
    const pageEntry = [...new URLSearchParams(location.search).entries()]
      .find(([key]) => key.toLowerCase() === "page");
    return pageEntry?.[1] || "";
  }

  function isProjectJournalPage() {
    const pageTitle = normalizeText(document.body?.innerText || "");
    if (!pageTitle.includes(normalizeText("Dzienniki projektów"))) return false;

    const headerElements = [...document.querySelectorAll('[id^="column_header_"]')];
    const headers = headerElements.map(header => normalizeText(header.textContent || ""));
    const hasJournalHeaders = PROJECT_JOURNAL_HEADER_SIGNATURE.every(signature => (
      headers.some(header => header.includes(signature))
    ));
    const hasQuantityHeader = headerElements.some(header => (
      PROJECT_JOURNAL_QUANTITY_HEADERS.includes(normalizeText(header.textContent || ""))
    ));

    return hasJournalHeaders && (
      hasQuantityHeader || Boolean(document.querySelector('[controlname="Quantity"]'))
    );
  }

  function isProjectCardPage() {
    const pageText = normalizeText(document.body?.innerText || "");
    if (!pageText.includes(PROJECT_CARD_TITLE)) return false;

    return [...document.querySelectorAll('[id^="column_header_"]')]
      .some(header => normalizeText(header.textContent || "").includes(PROJECT_TASK_HEADER_SIGNATURE));
  }

  function isColoringPage(pageId, isProjectJournal, isProjectCard) {
    return COLORING_PAGE_IDS.has(pageId) || isProjectJournal || isProjectCard;
  }

  function findProjectJournalDialog() {
    const expectedText = normalizeText(LONG_JOURNAL_CONFIRMATION_TEXT);
    return [...document.querySelectorAll(".message-dialog")]
      .find(element => normalizeText(element.textContent).includes(expectedText));
  }

  function findJournalNoButton(dialog) {
    return [...dialog.querySelectorAll("button")].find(button => (
      normalizeText(button.textContent) === "nie"
      && !button.disabled
      && button.getAttribute("aria-disabled") !== "true"
    ));
  }

  function isJournalAutoNoEnabled() {
    return localStorage.getItem(JOURNAL_AUTO_NO_STORAGE_KEY) !== "false";
  }

  function ensureJournalAutoNoToggle(dialog) {
    let toggle = dialog.querySelector(`#${JOURNAL_AUTO_NO_TOGGLE_ID} input`);
    if (toggle) {
      toggle.checked = isJournalAutoNoEnabled();
      return;
    }

    const label = document.createElement("label");
    label.id = JOURNAL_AUTO_NO_TOGGLE_ID;
    label.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;";

    toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = isJournalAutoNoEnabled();
    toggle.setAttribute("aria-label", "Automatycznie klikaj Nie");
    toggle.addEventListener("change", () => {
      localStorage.setItem(JOURNAL_AUTO_NO_STORAGE_KEY, String(toggle.checked));
      if (!toggle.checked) {
        cancelJournalConfirmation();
      } else {
        applyJournalLongEntriesConfirmation(isProjectJournalPage());
      }
    });

    const text = document.createElement("span");
    text.textContent = "Automatycznie klikaj Nie";
    label.appendChild(toggle);
    label.appendChild(text);
    dialog.appendChild(label);
  }

  function cancelJournalConfirmation() {
    if (journalLongEntriesConfirmationTimer !== null) {
      clearTimeout(journalLongEntriesConfirmationTimer);
      journalLongEntriesConfirmationTimer = null;
    }
    journalLongEntriesConfirmationPending = false;
  }

  function applyJournalLongEntriesConfirmation(isProjectJournal) {
    const dialog = findProjectJournalDialog();
    if (!dialog) {
      cancelJournalConfirmation();
      return;
    }
    ensureJournalAutoNoToggle(dialog);
    if (!isProjectJournal || !isJournalAutoNoEnabled()) {
      cancelJournalConfirmation();
      return;
    }
    if (journalLongEntriesConfirmationPending || !findJournalNoButton(dialog)) return;

    journalLongEntriesConfirmationPending = true;
    journalLongEntriesConfirmationTimer = setTimeout(() => {
      journalLongEntriesConfirmationTimer = null;

      const currentDialog = findProjectJournalDialog();
      if (
        !isJournalAutoNoEnabled()
        || !dialog.isConnected
        || currentDialog !== dialog
        || !isProjectJournalPage()
      ) {
        journalLongEntriesConfirmationPending = false;
        return;
      }

      const confirmButton = findJournalNoButton(currentDialog);
      if (!confirmButton) {
        journalLongEntriesConfirmationPending = false;
        return;
      }

      confirmButton.click();
    }, JOURNAL_NO_CLICK_DELAY_MS);
  }

  function applyControlLabel(target, newText) {
    document.querySelectorAll(`[controlname="${target}"]`).forEach((container) => {
      const label = container.querySelector(".ms-nav-edit-control-caption");
      if (label && label.textContent !== newText) label.textContent = newText;

      const input = container.querySelector('input, [role="combobox"]');
      if (input) input.setAttribute("aria-label", newText);

      const pickerBtn = container.querySelector(".ms-nav-valuepickerbutton-embedded");
      if (pickerBtn) {
        pickerBtn.setAttribute("title", `OtwĂłrz selektor daty dla ${newText}`);
        pickerBtn.setAttribute("aria-label", `OtwĂłrz selektor daty dla ${newText}`);
      }
    });
  }

  function applyFieldLabels() {
    Object.values(GROUPS).forEach(({ controls }) => {
      Object.entries(controls).forEach(([target, newText]) => {
        applyControlLabel(target, newText);
      });
    });
  }

  function applySystemWidePostingDateLabel() {
    const newText = GROUPS.red.controls.PostingDate;
    ["PostingDate", "Posting Date"].forEach(target => applyControlLabel(target, newText));
  }

  function applySensitiveTextMask() {
    const source = MASK_SOURCE_TEXT.toUpperCase();

    document.querySelectorAll('[role="textbox"], a[role="button"], .stringcontrol-read.value').forEach((el) => {
      const text = (el.textContent || "").trim();
      const title = el.getAttribute("title") || "";
      const aria = el.getAttribute("aria-label") || "";

      if (text && text.toUpperCase().includes(source) && text !== MASK_TARGET_TEXT) {
        el.textContent = MASK_TARGET_TEXT;
      }

      if (title && title.toUpperCase().includes(source) && title !== MASK_TARGET_TEXT) {
        el.setAttribute("title", MASK_TARGET_TEXT);
      }

      if (aria && aria.toUpperCase().includes(source) && aria !== MASK_TARGET_TEXT) {
        el.setAttribute("aria-label", MASK_TARGET_TEXT);
      }
    });
  }

  function getMissingRequiredDimensions(row, headerIdByKey) {
    return REQUIRED_HEADERS.filter(required => {
      const headerId = headerIdByKey.get(required.key);
      if (!headerId) return false;

      const cell = row.querySelector(`[aria-labelledby~="${headerId}"]`)
        || row.querySelector(`[controlname="${required.key}"]`);
      if (!cell) return false;

      const valueText = (cell.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const valueTitle = (cell.getAttribute("title") || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const valueAria = (cell.getAttribute("aria-label") || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
      const valueControl = cell.matches?.("input, textarea, select, [role='combobox'], [role='textbox']")
        ? cell
        : cell.querySelector?.("input, textarea, select, [role='combobox'], [role='textbox']");
      const controlValue = String(
        valueControl?.value ?? valueControl?.getAttribute("value") ?? ""
      ).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const ariaSaysEmpty = valueAria.includes("(puste)") || valueAria === "puste";

      return !controlValue && !valueText && !valueTitle
        && (ariaSaysEmpty || !valueAria);
    }).map(required => required.key);
  }

  function isProjectTaskTypeEligible(row, taskTypeHeader) {
    if (!taskTypeHeader) return false;

    const cell = row.querySelector(`[aria-labelledby~="${taskTypeHeader.id}"]`)
      || row.querySelector('[controlname="Job Task Type"]');
    if (!cell) return false;

    const valueControl = cell.matches?.("input, textarea, select, [role='combobox'], [role='textbox']")
      ? cell
      : cell.querySelector?.("input, textarea, select, [role='combobox'], [role='textbox']");
    const taskType = normalizeText(
      valueControl?.value
      || valueControl?.getAttribute("value")
      || cell.getAttribute("title")
      || cell.getAttribute("aria-label")
      || cell.textContent
      || ""
    );
    return PROJECT_TASK_COLORING_STATUSES.has(taskType);
  }

  function getProjectCardSections() {
    const sections = new Set();
    document.querySelectorAll(".caption-text").forEach(caption => {
      if (!PROJECT_CARD_TOGGLE_SECTION_NAMES.includes(normalizeText(caption.textContent || ""))) {
        return;
      }

      const section = caption.closest(".ms-nav-band")
        || caption.closest(".formhost-control.ms-nav-collapsible-part");
      if (section) sections.add(section);
    });
    return [...sections];
  }

  function applyProjectCardSectionVisibility(isProjectCard) {
    const button = document.getElementById(PROJECT_CARD_SECTION_TOGGLE_ID);
    if (!isProjectCard) {
      getProjectCardSections().forEach(section => {
        section.classList.remove(PROJECT_CARD_SECTION_HIDDEN_CLASS);
      });
      button?.remove();
      projectCardSectionsHidden = false;
      return;
    }

    let toggle = button;
    if (!toggle && document.body) {
      toggle = document.createElement("button");
      toggle.id = PROJECT_CARD_SECTION_TOGGLE_ID;
      toggle.type = "button";
      toggle.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        projectCardSectionsHidden = !projectCardSectionsHidden;
        applyProjectCardSectionVisibility(true);
      });
      document.body.appendChild(toggle);
    }
    if (!toggle) return;

    const toggleLabel = projectCardSectionsHidden ? "Pokaż sekcje" : "Ukryj sekcje";
    if (toggle.textContent !== toggleLabel) {
      toggle.textContent = toggleLabel;
    }
    const pressed = String(projectCardSectionsHidden);
    if (toggle.getAttribute("aria-pressed") !== pressed) {
      toggle.setAttribute("aria-pressed", pressed);
    }
    const title = projectCardSectionsHidden
      ? "Pokaż ukryte sekcje Kartoteki projektu"
      : "Ukryj sekcje Kartoteki projektu";
    if (toggle.title !== title) toggle.title = title;
    getProjectCardSections().forEach(section => {
      section.classList.toggle(
        PROJECT_CARD_SECTION_HIDDEN_CLASS,
        projectCardSectionsHidden
      );
    });
  }

  function getProjectTaskSectionRoot() {
    const subform = document.querySelector('[controlname="Job Task Lines Subform"]');
    return subform?.closest(".formhost-control.ms-nav-collapsible-part")
      || subform?.closest(".formhost-control")
      || subform;
  }

  function rememberProjectTaskGridStyles(element) {
    if (projectTaskGridOriginalStyles.has(element)) return;

    const properties = ["height", "min-height", "max-height"];
    projectTaskGridOriginalStyles.set(element, new Map(properties.map(property => [
      property,
      {
        value: element.style.getPropertyValue(property),
        priority: element.style.getPropertyPriority(property)
      }
    ])));
  }

  function restoreProjectTaskGridStyles() {
    projectTaskGridOriginalStyles.forEach((properties, element) => {
      properties.forEach(({ value, priority }, property) => {
        if (value) {
          element.style.setProperty(property, value, priority);
        } else {
          element.style.removeProperty(property);
        }
      });
    });
    projectTaskGridOriginalStyles.clear();
    projectTaskGridElement = null;
    projectTaskGridContainerElement = null;
  }

  function restoreProjectTaskRootTop() {
    if (!projectTaskMaximizedRoot || !projectTaskRootOriginalTop) return;

    projectTaskMaximizedRoot.classList.remove(PROJECT_TASK_MAXIMIZED_CLASS);
    const { value, priority } = projectTaskRootOriginalTop;
    if (value) {
      projectTaskMaximizedRoot.style.setProperty("top", value, priority);
    } else {
      projectTaskMaximizedRoot.style.removeProperty("top");
    }
    projectTaskMaximizedRoot = null;
    projectTaskRootOriginalTop = null;
  }

  function getProjectTaskMaximizedTop(root) {
    const rootTop = root.getBoundingClientRect().top;
    const precedingSectionTops = getProjectCardSections()
      .map(section => section.getBoundingClientRect())
      .filter(rect => rect.height > 0 && rect.top < rootTop)
      .map(rect => rect.top);
    const top = precedingSectionTops.length
      ? Math.min(rootTop, ...precedingSectionTops)
      : rootTop;
    return Math.max(40, top);
  }

  function resizeProjectTaskGrid() {
    if (!projectTaskMaximized) return;

    const grid = document.querySelector(
      '[controlname="Job Task Lines Subform"] .ms-nav-grid-vertical-container'
    );
    if (!grid) return;

    const gridContainer = grid.closest(".ms-nav-grid-horizontal-container") || grid;
    projectTaskGridElement = grid;
    projectTaskGridContainerElement = gridContainer;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    [gridContainer, grid].forEach(element => {
      rememberProjectTaskGridStyles(element);
      const availableHeight = Math.max(
        180,
        viewportHeight - element.getBoundingClientRect().top - 12
      );
      const targetHeight = `${availableHeight}px`;
      ["height", "max-height"].forEach(property => {
        if (element.style.getPropertyValue(property) !== targetHeight
          || element.style.getPropertyPriority(property) !== "important") {
          element.style.setProperty(property, targetHeight, "important");
        }
      });
      if (element.style.getPropertyValue("min-height") !== "0px"
        || element.style.getPropertyPriority("min-height") !== "important") {
        element.style.setProperty("min-height", "0px", "important");
      }
    });
  }

  function setProjectTaskMaximized(maximized) {
    const stateChanged = projectTaskMaximized !== maximized;
    const root = getProjectTaskSectionRoot();
    if (maximized && root && (stateChanged || root !== projectTaskMaximizedRoot)) {
      restoreProjectTaskRootTop();
      projectTaskMaximizedRoot = root;
      projectTaskRootOriginalTop = {
        value: root.style.getPropertyValue("top"),
        priority: root.style.getPropertyPriority("top")
      };
      const top = getProjectTaskMaximizedTop(root);
      root.style.setProperty("top", `${top}px`, "important");
    }

    projectTaskMaximized = maximized;
    const classChanged = root
      && root.classList.contains(PROJECT_TASK_MAXIMIZED_CLASS) !== maximized;
    if (root) {
      if (classChanged) {
        root.classList.toggle(PROJECT_TASK_MAXIMIZED_CLASS, maximized);
      }
    }

    if (maximized) {
      const currentGrid = document.querySelector(
        '[controlname="Job Task Lines Subform"] .ms-nav-grid-vertical-container'
      );
      const currentContainer = currentGrid?.closest(".ms-nav-grid-horizontal-container")
        || currentGrid;
      if (
        stateChanged
        || classChanged
        || currentGrid !== projectTaskGridElement
        || currentContainer !== projectTaskGridContainerElement
      ) {
        resizeProjectTaskGrid();
      }
    } else if (stateChanged || classChanged || projectTaskGridOriginalStyles.size) {
      restoreProjectTaskGridStyles();
      restoreProjectTaskRootTop();
    }

    const button = document.getElementById(PROJECT_TASK_MAXIMIZE_BUTTON_ID);
    if (button) {
      const label = maximized ? "Przywróć zadania" : "Maksymalizuj zadania";
      if (button.textContent !== label) button.textContent = label;
      const pressed = String(maximized);
      if (button.getAttribute("aria-pressed") !== pressed) {
        button.setAttribute("aria-pressed", pressed);
      }
      const title = maximized
        ? "Przywróć zwykły widok Kartoteki projektu"
        : "Rozciągnij listę zadań na obszar roboczy";
      if (button.title !== title) button.title = title;
    }
  }

  function applyProjectTaskMaximizeButton(isProjectCard) {
    let button = document.getElementById(PROJECT_TASK_MAXIMIZE_BUTTON_ID);
    if (!isProjectCard) {
      setProjectTaskMaximized(false);
      button?.remove();
      return;
    }

    if (!button && document.body) {
      button = document.createElement("button");
      button.id = PROJECT_TASK_MAXIMIZE_BUTTON_ID;
      button.type = "button";
      button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        setProjectTaskMaximized(!projectTaskMaximized);
      });
      document.body.appendChild(button);
    }

    if (!projectTaskMaximizeListenersAttached) {
      window.addEventListener("resize", resizeProjectTaskGrid);
      window.addEventListener("keydown", event => {
        if (event.key === "Escape" && projectTaskMaximized) {
          setProjectTaskMaximized(false);
        }
      });
      projectTaskMaximizeListenersAttached = true;
    }

    setProjectTaskMaximized(projectTaskMaximized);
  }

  function parseQuantity(value) {
    let normalized = (value || "").replace(/\u00a0/g, " ").replace(/\s/g, "");
    if (!normalized) return null;

    const lastComma = normalized.lastIndexOf(",");
    const lastDot = normalized.lastIndexOf(".");
    if (lastComma !== -1 && lastDot !== -1) {
      normalized = lastComma > lastDot
        ? normalized.replace(/\./g, "").replace(",", ".")
        : normalized.replace(/,/g, "");
    } else if (lastComma !== -1) {
      normalized = normalized.replace(",", ".");
    }

    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
    const quantity = Number(normalized);
    return Number.isFinite(quantity) ? quantity : null;
  }

  function getRowQuantity(row, quantityHeader) {
    const cell = (quantityHeader?.id
      ? row.querySelector(`[aria-labelledby~="${quantityHeader.id}"]`)
      : null)
      || row.querySelector('[controlname="Quantity"]');
    if (!cell) return null;

    const valueControl = cell.matches?.("input, textarea, select, [role='textbox']")
      ? cell
      : cell.querySelector?.("input, textarea, select, [role='textbox']");
    const value = valueControl?.value
      || valueControl?.getAttribute("value")
      || cell.getAttribute("title")
      || cell.getAttribute("aria-label")
      || cell.textContent
      || "";
    return parseQuantity(value);
  }

  function updateRowIndicator(row, firstCell, indicator) {
    const existingIndicators = [...row.querySelectorAll(`[${ROW_INDICATOR_ATTRIBUTE}]`)];
    if (!indicator || !firstCell) {
      existingIndicators.forEach(existing => existing.remove());
      return;
    }

    const [existing] = existingIndicators;
    if (
      existingIndicators.length === 1
      && existing.parentElement === firstCell
      && existing.textContent === indicator.text
      && existing.title === indicator.title
      && existing.className === indicator.className
    ) {
      return;
    }

    existingIndicators.forEach(existingIndicator => existingIndicator.remove());
    const element = document.createElement("span");
    element.setAttribute(ROW_INDICATOR_ATTRIBUTE, "1");
    element.className = indicator.className;
    element.textContent = indicator.text;
    element.title = indicator.title;
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", indicator.title);
    firstCell.prepend(element);
  }

  function applyRowHighlights(pageId, isProjectJournal, isProjectCard) {
    const allClasses = ROW_RULES.map(r => r.className);
    allClasses.push(
      "n24-row--missing-required",
      "n24-row--missing-dimensions-emphasis",
      "n24-row--quantity-warning"
    );
    const requiredHeaderNorms = REQUIRED_HEADERS.map(h => ({
      key: h.key,
      aliases: h.aliases.map(normalizeText)
    }));

    const dimensionScope = isProjectCard
      ? document.querySelector('[controlname="Job Task Lines Subform"]')
      : document;
    const headers = [...(dimensionScope?.querySelectorAll('[id^="column_header_"]') || [])];
    const journalQuantityHeader = isProjectJournal
      ? headers.find(header => PROJECT_JOURNAL_QUANTITY_HEADERS.includes(
        normalizeText(header.textContent || "")
      ))
      : null;
    const projectTaskTypeHeader = isProjectCard
      ? headers.find(header => PROJECT_TASK_TYPE_HEADER_ALIASES.includes(
        normalizeText(header.textContent || "")
      ))
      : null;
    const headerIdByKey = new Map();
    headers.forEach(h => {
      const headerNorm = normalizeText(h.textContent || "");
      requiredHeaderNorms.forEach(req => {
        const matched = req.aliases.some(alias => headerNorm === alias);
        if (matched) {
          headerIdByKey.set(req.key, h.id);
        }
      });
    });

    document.querySelectorAll('tr[role="row"][rowkey]').forEach(row => {
      const rawValues =
        [...row.querySelectorAll('[role="textbox"], [role="button"], [role="gridcell"] span')]
          .flatMap(el => [el.getAttribute("title"), el.textContent.trim()])
          .filter(Boolean);

      const normalizedValues = rawValues
        .map(v => v.replace(/\s+/g, " ").trim())
        .filter(Boolean);
      const normalizedValuesLower = normalizedValues.map(v => v.toLowerCase());

      row.classList.remove(...allClasses);
      if (isProjectCard && !isProjectTaskTypeEligible(row, projectTaskTypeHeader)) {
        const firstCell = row.querySelector('[role="rowheader"]')
          || row.querySelector('[role="gridcell"]');
        updateRowIndicator(row, firstCell, null);
        return;
      }

      ROW_RULES.forEach(rule => {
        const values = Array.isArray(rule.match) ? rule.match : [rule.match];
        const mode = rule.matchMode || "equals";
        const matched = values.some(v => {
          const needle = String(v).toLowerCase();
          if (mode === "contains") {
            return normalizedValuesLower.some(cell => cell.includes(needle));
          }
          return normalizedValuesLower.some(cell => cell === needle);
        });

        if (matched) {
          row.classList.add(rule.className);
        }
      });

      const isSummaryRow = row.classList.contains("n24-row--summary");
      const isInDimensionScope = !isProjectCard || dimensionScope?.contains(row);
      const missingDimensions = isInDimensionScope && !isSummaryRow && headerIdByKey.size > 0
        ? getMissingRequiredDimensions(row, headerIdByKey)
        : [];
      if (missingDimensions.length) {
        row.classList.add("n24-row--missing-required");
        if (isProjectCard) {
          row.classList.add("n24-row--missing-dimensions-emphasis");
        }
      }

      const firstCell = row.querySelector('[role="rowheader"]')
        || row.querySelector('[role="gridcell"]');
      const quantity = isProjectJournal ? getRowQuantity(row, journalQuantityHeader) : null;
      const hasQuantityWarning = quantity !== null && quantity > QUANTITY_WARNING_THRESHOLD;
      if (hasQuantityWarning) {
        row.classList.add("n24-row--quantity-warning");
      }

      let indicator = null;
      if ((DIMENSION_INDICATOR_PAGE_IDS.has(pageId) || isProjectCard) && missingDimensions.length) {
        const title = `Brak wymiarów: ${missingDimensions.join(", ")}`;
        indicator = {
          className: "n24-row-indicator--dimensions",
          text: "⚠",
          title
        };
      } else if (hasQuantityWarning) {
        indicator = {
          className: "n24-row-indicator--quantity",
          text: "!",
          title: `Quantity > ${QUANTITY_WARNING_THRESHOLD}`
        };
      }
      updateRowIndicator(row, firstCell, indicator);
    });
  }

  function isHrnestAutoApprovePathAllowed() {
    if (location.hostname !== "app.hrnest.io") return false;
    const path = (location.pathname || "").toLowerCase();
    return AUTO_APPROVE_ALLOWED_PATHS.some(prefix => path.startsWith(prefix));
  }

  function isHrnestErrorScreenVisible() {
    const pageText = normalizeText(document.body?.innerText || "");
    if (!pageText) return false;
    return pageText.includes("przepraszamyoperacjaniemozebycwykonana")
      || pageText.includes("zabierzmnienadashboard");
  }

  function findHrnestMatchingRequestRow() {
    const rows = document.querySelectorAll(".form__row.form__row--lg");

    for (const row of rows) {
      const labelEl = row.querySelector(".form-detail__label");
      const valueEl = row.querySelector(".form-detail__content .form-detail__text");

      const label = normalizeText(labelEl?.textContent);
      const value = normalizeText(valueEl?.textContent);

      if (label === "rodzajwniosku" && value === "pracazdomu") {
        return row;
      }
    }

    return null;
  }

  function findHrnestApproveButton() {
    const buttons = document.querySelectorAll('button[type="submit"][value="approve"], button[value="approve"]');

    for (const btn of buttons) {
      const text = normalizeText(btn.textContent);
      const ariaDisabled = btn.getAttribute("aria-disabled");
      const isDisabled = btn.disabled || ariaDisabled === "true";

      if (text === "zatwierdz" && !isDisabled) {
        return btn;
      }
    }

    return null;
  }

  function getHrnestAutoApproveClickFlagKey() {
    return `${AUTO_APPROVE_CLICK_FLAG_PREFIX}:${location.pathname}${location.search}`;
  }

  function applyHrnestAutoApprovePracaZDomu() {
    if (!isHrnestAutoApprovePathAllowed()) return;
    if (autoApprovePendingClickTimer) return;
    if (isHrnestErrorScreenVisible()) return;

    const clickFlagKey = getHrnestAutoApproveClickFlagKey();
    if (sessionStorage.getItem(clickFlagKey) === "1") return;
    if (!findHrnestMatchingRequestRow()) return;

    const approveButton = findHrnestApproveButton();
    if (!approveButton) return;

    autoApprovePendingClickTimer = setTimeout(() => {
      autoApprovePendingClickTimer = null;

      if (!isHrnestAutoApprovePathAllowed()) return;
      if (isHrnestErrorScreenVisible()) return;
      if (sessionStorage.getItem(clickFlagKey) === "1") return;
      if (!findHrnestMatchingRequestRow()) return;

      const freshButton = findHrnestApproveButton();
      if (!freshButton || !freshButton.isConnected) return;

      sessionStorage.setItem(clickFlagKey, "1");
      freshButton.click();

      const ts = new Date().toISOString();
      console.log(`[N24 AutoApprove][${ts}] Kliknieto 'Zatwierdz' po opoznieniu ${AUTO_APPROVE_DELAY_MS}ms dla rodzaju wniosku: Praca z domu`);
    }, AUTO_APPROVE_DELAY_MS);
  }

  function applyHrnestAutoLogin() {
    const btn = document.querySelector('button[type="submit"][name="btn"][value="confirm"]');
    if (!btn || btn.dataset.n24Clicked) return;
    btn.dataset.n24Clicked = "1";
    setTimeout(() => {
      const freshBtn = document.querySelector('button[type="submit"][name="btn"][value="confirm"]');
      if (freshBtn && freshBtn.isConnected) {
        freshBtn.click();
        console.log("[N24 AutoLogin] Kliknieto 'Zaloguj sie' na HRnest.");
      }
    }, 2000);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. LINKIFIKACJA VULCAN
  // ─────────────────────────────────────────────────────────────────────────

  const VULCAN_URL = "https://wiadomosci.eduvulcan.pl/gminawilkowice/App/odebrane";
  const VULCAN_MARKER = "data-n24-vulcan";

  function linkifyVulcanText() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          // Skip already-processed parents and script/style nodes
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "A") return NodeFilter.FILTER_REJECT;
          if (parent.closest(`[${VULCAN_MARKER}]`)) return NodeFilter.FILTER_REJECT;
          return node.nodeValue && node.nodeValue.includes("VULCAN") && node.nodeValue.includes("dziennika elektronicznego")
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
        }
      }
    );

    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);

    nodes.forEach(textNode => {
      const text = textNode.nodeValue;
      const idx = text.indexOf("VULCAN");
      if (idx === -1) return;

      const before = text.slice(0, idx);
      const after  = text.slice(idx + 6);

      const link = document.createElement("a");
      link.href = VULCAN_URL;
      link.textContent = "VULCAN";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute(VULCAN_MARKER, "1");
      link.style.cssText = "color:#1565c0;text-decoration:underline;font-weight:bold;";

      const fragment = document.createDocumentFragment();
      if (before) fragment.appendChild(document.createTextNode(before));
      fragment.appendChild(link);
      if (after)  fragment.appendChild(document.createTextNode(after));

      textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  function applyAtlassianNavigationButton() {
    const path = (location.pathname || "").replace(/\/+$/, "") || "/";
    let target = null;

    if (location.hostname === ATLASSIAN_GUESTS_HOST && path === ATLASSIAN_GUESTS_PATH) {
      target = {
        href: `https://${ATLASSIAN_USERS_HOST}${ATLASSIAN_USERS_PATH}`,
        label: "Przejdź do użytkowników"
      };
    } else if (location.hostname === ATLASSIAN_USERS_HOST && path === ATLASSIAN_USERS_PATH) {
      target = {
        href: `https://${ATLASSIAN_GUESTS_HOST}${ATLASSIAN_GUESTS_PATH}`,
        label: "Przejdź do gości"
      };
    }

    let button = document.getElementById(ATLASSIAN_NAV_BUTTON_ID);
    if (!target) {
      button?.remove();
      return;
    }

    if (!button && document.body) {
      button = document.createElement("a");
      button.id = ATLASSIAN_NAV_BUTTON_ID;
      document.body.appendChild(button);
    }
    if (!button) return;

    const style = [
      "position:fixed",
      "right:24px",
      "bottom:24px",
      "z-index:2147483647",
      "display:inline-flex",
      "align-items:center",
      "padding:12px 18px",
      "border:0",
      "border-radius:6px",
      "background:#d32f2f",
      "color:#fff",
      "font:600 14px/1.2 sans-serif",
      "text-decoration:none",
      "box-shadow:0 2px 8px rgba(0,0,0,.3)"
    ].join(";");

    if (button.href !== target.href) button.href = target.href;
    if (button.textContent !== target.label) button.textContent = target.label;
    if (button.getAttribute("aria-label") !== target.label) {
      button.setAttribute("aria-label", target.label);
    }
    if (button.style.cssText !== style) button.style.cssText = style;
  }

  function trimLeadingWhitespaceFromText(node) {
    if (node.nodeType === 3) {
      const trimmed = node.nodeValue.replace(/^\s+/, "");
      if (trimmed !== node.nodeValue) node.nodeValue = trimmed;
      return trimmed.length > 0;
    }

    for (const child of node.childNodes) {
      if (trimLeadingWhitespaceFromText(child)) return true;
    }
    return false;
  }

  function applyJiraProjectCodeSpacingFix() {
    if (!(location.hostname || "").endsWith(".atlassian.net")) return;

    document.querySelectorAll(".customfield_10490").forEach(trimLeadingWhitespaceFromText);
  }

  function isAzureDevOpsHost(hostname) {
    const host = (hostname || "").toLowerCase();
    return host === "dev.azure.com"
      || host === "visualstudio.com"
      || host.endsWith(".visualstudio.com");
  }

  function getAdoWorkItem() {
    if (!isAzureDevOpsHost(location.hostname)) return null;
    const match = (location.pathname || "").match(ADO_WORK_ITEM_PATH);
    if (!match) return null;
    return {
      id: match[1],
      url: `${location.origin || `https://${location.host || location.hostname}`}${location.pathname}`
    };
  }

  function getJiraIssue() {
    const hostname = (location.hostname || "").toLowerCase();
    if (!hostname.endsWith(".atlassian.net")) return null;

    const pathMatch = (location.pathname || "").match(/(?:^|\/)([A-Z][A-Z0-9]*-\d+)\/?$/i);
    const selectedIssue = new URLSearchParams(location.search || "").get("selectedIssue");
    const key = (pathMatch?.[1] || selectedIssue || "").toUpperCase();
    if (!/^[A-Z][A-Z0-9]*-\d+$/.test(key)) return null;

    return {
      key,
      title: getJiraIssueTitle(key),
      url: location.href
    };
  }

  function getJiraIssueTitle(key) {
    const title = (document.title || "")
      .replace(new RegExp(`^\\s*${escapeRegExp(key)}\\s*[:|\\-–]\\s*`, "i"), "")
      .replace(/\s+-\s+(?:Jira|Atlassian).*$/i, "")
      .trim();
    return title && !/^(?:Jira Service Management|Atlassian)$/i.test(title) ? title : key;
  }

  function getAdoWorkItemTitle() {
    const match = (document.title || "").match(/\d+:\s*(.+)$/);
    return match ? match[1].trim() : (document.title || "").trim();
  }

  function getAdoConfluenceUrl() {
    try {
      const provider = document.getElementById("dataProviders");
      if (!provider) return "";
      const data = JSON.parse(provider.textContent);
      const fields = data.data["ms.vss-work-web.work-item-data-provider"]["work-item-data"].fields;
      const html = fields["2713745"] || "";
      const match = html.match(/href="([^"]+)"/i);
      if (!match) return "";
      const url = new URL(match[1], location.href);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getAdoProjectInfo() {
    const parts = (location.pathname || "").split("/").filter(Boolean);
    const project = decodeURIComponent(parts[1] || "");
    const projectCode = project
      .replace(/\s+Cooperation\b.*$/i, "")
      .trim()
      .split(/\s+/)[0]
      ?.toUpperCase() || "PROJEKT";
    const id = getAdoWorkItem()?.id || "";
    let title = (document.title || "")
      .replace(/^\s*\d+\s*:\s*/, "")
      .replace(new RegExp(`^N24\\s+Meeting\\s+${escapeRegExp(id)}\\s*`, "i"), "")
      .replace(new RegExp(`^${escapeRegExp(id)}\\s*[:-]?\\s*`, "i"), "")
      .replace(/\s+-\s+Azure DevOps.*$/i, "")
      .trim();
    title = title.replace(new RegExp(`^${escapeRegExp(projectCode)}\\s*\\|\\s*`, "i"), "");
    return { projectCode, projectTitle: title };
  }

  function makeOutlookComposeUrl(subject, body) {
    return `${ADO_OUTLOOK_COMPOSE_URL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function getAdoBudgetAmount() {
    const input = document.getElementById("__bolt-Budget-amount-input");
    const value = input ? String(input.value || "").trim() : "";
    if (!value) return "XXX";

    const normalized = value.includes(",")
      ? value.replace(/[\s\u00a0\u202f]/g, "").replace(/\./g, "").replace(",", ".")
      : value.replace(/[\s\u00a0\u202f]/g, "");
    const amount = Number(normalized);
    if (!Number.isFinite(amount)) return "XXX";

    const parts = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 }).formatToParts(amount);
    const integer = parts.filter(part => part.type === "integer").map(part => part.value).join("");
    const fraction = parts.find(part => part.type === "fraction")?.value;
    const sign = parts.find(part => part.type === "minusSign")?.value || "";
    const groupedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    return `${sign}${groupedInteger}${fraction ? `,${fraction}` : ""}`;
  }

  function makeEstimateEmail(workItem) {
    const title = getAdoWorkItemTitle() || `Work item ${workItem.id}`;
    const confluenceUrl = getAdoConfluenceUrl();
    const budgetAmount = getAdoBudgetAmount();
    const subject = `Wycena do akceptacji: ${title} #${workItem.id}`;
    const body = [
      "Dzień dobry,",
      "",
      "przesyłam link do Confluence z opisem modyfikacji do akceptacji.",
      "",
      "Opis modyfikacji zawiera:",
      "",
      "- Wymaganie / cel biznesowy",
      "- Projekt funkcjonalny",
      "- Kryteria akceptacji",
      "- Scenariusze testowe",
      "",
      `Wykonanie niniejszej modyfikacji wyceniliśmy na kwotę ${budgetAmount} PLN.`,
      "Po Państwa akceptacji przystąpimy do realizacji.",
      "",
      title,
      workItem.url,
      ...(confluenceUrl ? [confluenceUrl] : []),
      "",
    ].join("\n");
    const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
    const html = [
      "<p>Dzień dobry,</p>",
      "<p>przesyłam link do Confluence z opisem modyfikacji do akceptacji.</p>",
      "<p>Opis modyfikacji zawiera:</p>",
      "<ul><li>Wymaganie / cel biznesowy</li><li>Projekt funkcjonalny</li><li>Kryteria akceptacji</li><li>Scenariusze testowe</li></ul>",
      `<p>Wykonanie niniejszej modyfikacji wyceniliśmy na kwotę <b>${budgetAmount} PLN</b>.<br>Po Państwa akceptacji przystąpimy do realizacji.</p>`,
      `<p><a href="${escapeHtml(workItem.url)}">${escapeHtml(title)}</a>`,
      ...(confluenceUrl ? [`<br><a href="${escapeHtml(confluenceUrl)}">${escapeHtml(confluenceUrl)}</a>`] : []),
      "</p>"
    ].join("");
    return { subject, body, html };
  }

  function makePlanningEmail(workItem) {
    const { projectCode, projectTitle } = getAdoProjectInfo();
    const subject = `${workItem.id} ${projectCode} | ${projectTitle}`;
    const body = "Dzień dobry,\n\nchciałbym prosić o spotkanie dot. zagadnienia z tytułu maila. Uprzejmie proszę o wybór (zagłosowanie) pasujących Państwu terminów w ankiecie planowania poniżej.";
    return { subject, body };
  }

  function makeBusinessCentralTaskUrl(workItemId) {
    const url = new URL(ADO_BC_TASK_BASE_URL);
    url.searchParams.set("company", ADO_BC_COMPANY);
    url.searchParams.set("page", "50100");
    url.searchParams.set("filter", `'Job Task'.'Billable Issue ID N24' IS '${workItemId}'`);
    url.searchParams.set("bookmark", ADO_BC_TASK_BOOKMARK);
    url.search = url.search.replace(/\+/g, "%20");
    return url.href;
  }

  function makeBusinessCentralPlanningLineUrl(workItemId) {
    const url = new URL(ADO_BC_TASK_BASE_URL);
    url.searchParams.set("company", ADO_BC_COMPANY);
    url.searchParams.set("page", "1007");
    url.searchParams.set("filter", `'Job Planning Line'.'Job Task No.' IS '*${workItemId}*'`);
    url.search = url.search.replace(/\+/g, "%20");
    return url.href;
  }

  function setAdoActionStatus(status, message) {
    const statusElement = document.getElementById(`${ADO_QUICK_ACTIONS_ID}-status`);
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.style.display = message ? "block" : "none";
    if (status) statusElement.setAttribute("data-status", status);
  }

  function openAdoOutlookCompose(url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function normalizeAdoLabel(value) {
    return String(value || "").replace(/[\s:*]+/g, " ").trim().toLowerCase();
  }

  function findAdoTextElement(text, selector) {
    const expected = normalizeAdoLabel(text);
    return [...document.querySelectorAll(selector)].find(element =>
      normalizeAdoLabel(element.getAttribute("aria-label")) === expected
      || normalizeAdoLabel(element.textContent) === expected
    ) || null;
  }

  function hasAdoDropdownBehavior(element) {
    const popup = element.getAttribute("aria-haspopup");
    const expanded = element.getAttribute("aria-expanded");
    const className = String(element.className || "");
    return Boolean(popup && popup !== "false")
      || expanded !== null
      || /dropdown|splitbutton|split-button/i.test(className);
  }

  function findRelatedWorkAddLinkButton() {
    const addLinkSelector = 'button, [role="button"], a';
    const matchesAddLink = element =>
      normalizeAdoLabel(element.getAttribute("aria-label")) === "add link"
      || normalizeAdoLabel(element.textContent) === "add link";
    const headings = [...document.querySelectorAll(
      'h1, h2, h3, h4, [role="heading"], [aria-level], div, span'
    )].filter(element =>
      normalizeAdoLabel(element.textContent) === "related work"
    );

    for (const heading of headings) {
      let section = heading;
      for (let depth = 0; section && depth < 8; depth += 1) {
        const controls = [...section.querySelectorAll(addLinkSelector)];
        const addLinks = controls.filter(matchesAddLink);
        if (addLinks.length) {
          const dropdown = addLinks.find(hasAdoDropdownBehavior);
          if (dropdown) return dropdown;

          const addLink = addLinks.length === 1 ? addLinks[0] : null;
          if (addLink) {
            const menuTrigger = controls.find(control =>
              hasAdoDropdownBehavior(control)
              && control.parentElement === addLink.parentElement
            );
            return menuTrigger || addLink;
          }
        }
        section = section.parentElement;
      }
    }

    const addLinks = [...document.querySelectorAll(addLinkSelector)]
      .filter(matchesAddLink);
    const dropdowns = addLinks.filter(hasAdoDropdownBehavior);
    if (dropdowns.length === 1) return dropdowns[0];
    if (addLinks.length === 1) return addLinks[0];
    return null;
  }

  function waitForAdoElement(findElement, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const deadline = Date.now() + timeoutMs;
      const check = () => {
        const element = findElement();
        if (element) {
          resolve(element);
        } else if (Date.now() >= deadline) {
          reject(new Error("Nie znaleziono oczekiwanego elementu w Azure DevOps."));
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  }

  function findAdoDropdown(label) {
    const expected = normalizeAdoLabel(label);
    const controls = document.querySelectorAll('select, [role="combobox"], input');

    for (const control of controls) {
      const accessibleName = normalizeAdoLabel(control.getAttribute("aria-label"));
      if (accessibleName === expected) return control;

      const labelledBy = (control.getAttribute("aria-labelledby") || "")
        .split(/\s+/)
        .map(id => document.getElementById(id)?.textContent || "")
        .map(normalizeAdoLabel);
      if (labelledBy.includes(expected)) return control;

      const labels = control.labels ? [...control.labels] : [];
      const wrappingLabel = control.closest?.("label");
      if (wrappingLabel) labels.push(wrappingLabel);
      const matchingLabel = labels.some(item =>
        normalizeAdoLabel(item.textContent) === expected
      );
      if (matchingLabel) return control;
    }

    throw new Error(`Nie znaleziono pola „${label}” w formularzu Add link.`);
  }

  async function selectAdoDropdownValue(label, value) {
    const control = findAdoDropdown(label);

    if (control.tagName === "SELECT") {
      const option = [...control.options].find(item =>
        normalizeAdoLabel(item.textContent) === normalizeAdoLabel(value)
        || normalizeAdoLabel(item.value) === normalizeAdoLabel(value)
      );
      if (!option) {
        throw new Error(`Nie znaleziono wartości „${value}” dla pola „${label}”.`);
      }
      control.value = option.value;
      control.dispatchEvent(new Event("input", { bubbles: true }));
      control.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    control.click();
    const option = await waitForAdoElement(() =>
      findAdoTextElement(value, '[role="option"], [role="menuitem"], li, button')
    );
    option.click();
  }

  async function addAdoSubtask(event) {
    event.preventDefault();
    if (!getAdoWorkItem()) {
      setAdoActionStatus("error", "Otwórz element roboczy Azure DevOps przed dodaniem subtaska.");
      return;
    }

    try {
      const addLinkButton = findRelatedWorkAddLinkButton();
      if (!addLinkButton) {
        throw new Error("Nie znaleziono rozwijanego „Add link” w sekcji Related Work.");
      }
      addLinkButton.click();

      const newItemOption = await waitForAdoElement(() =>
        findAdoTextElement("New item", 'button, [role="button"], [role="menuitem"]')
      );
      newItemOption.click();
      setAdoActionStatus("info", "Czekam na formularz Add link…");

      await new Promise(resolve => setTimeout(resolve, 5000));
      await selectAdoDropdownValue("Link type", "Child");
      await selectAdoDropdownValue("Work Item Type", "N24 Task");
      setAdoActionStatus(
        "success",
        "Ustawiono Link type: Child i Work Item Type: N24 Task. Uzupełnij tytuł i kliknij Add link."
      );
    } catch (error) {
      setAdoActionStatus("error", error.message);
    }
  }

  function saveAdoDiscussionComment(message) {
    const editor = document.querySelector(
      '[aria-label="Discussion"][contenteditable="true"]'
    );
    if (!editor) {
      throw new Error("Nie znaleziono edytora Discussion. Komentarz nie został zapisany.");
    }

    editor.focus();
    const inserted = document.execCommand("insertText", false, message);
    if (!inserted) {
      throw new Error("Nie udało się wpisać komentarza do sekcji Discussion.");
    }

    const saveEvent = new KeyboardEvent("keydown", {
      key: "s",
      code: "KeyS",
      ctrlKey: true,
      bubbles: true,
      cancelable: true
    });
    editor.dispatchEvent(saveEvent);
    editor.dispatchEvent(new KeyboardEvent("keyup", {
      key: "s",
      code: "KeyS",
      ctrlKey: true,
      bubbles: true,
      cancelable: true
    }));
    return true;
  }

  async function copyEstimateToClipboard(estimate) {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      throw new Error("Schowek jest niedostępny.");
    }
    if (navigator.clipboard.write && typeof ClipboardItem !== "undefined") {
      const item = new ClipboardItem({
        "text/html": new Blob([estimate.html], { type: "text/html" }),
        "text/plain": new Blob([estimate.body], { type: "text/plain" })
      });
      await navigator.clipboard.write([item]);
      return;
    }
    if (navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(estimate.body);
      return;
    }
    throw new Error("Przeglądarka nie obsługuje zapisu do schowka.");
  }

  function applyAdoQuickActions() {
    const isAdo = isAzureDevOpsHost(location.hostname);
    let panel = document.getElementById(ADO_QUICK_ACTIONS_ID);
    if (!isAdo) {
      panel?.remove();
      return;
    }
    if (!panel && document.body) {
      panel = document.createElement("div");
      panel.id = ADO_QUICK_ACTIONS_ID;
      panel.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:24px",
        "transform:translateX(-50%)",
        "z-index:2147483647",
        "display:flex",
        "flex-direction:row",
        "align-items:center",
        "justify-content:center",
        "flex-wrap:wrap",
        "gap:8px",
        "width:max-content",
        "max-width:calc(100vw - 32px)",
        "font:600 14px/1.2 'Segoe UI',sans-serif"
      ].join(";");
      const makeButton = (id, label, onClick, background = "#0078d4") => {
        const button = document.createElement("button");
        button.id = id;
        button.type = "button";
        button.textContent = label;
        button.style.cssText = [
          "padding:11px 16px",
          "border:0",
          "border-radius:6px",
          `background:${background}`,
          "color:#fff",
          "font:inherit",
          "cursor:pointer",
          "box-shadow:0 2px 8px rgba(0,0,0,.3)",
          "white-space:normal"
        ].join(";");
        button.addEventListener("click", onClick);
        panel.appendChild(button);
      };
      makeButton(`${ADO_QUICK_ACTIONS_ID}-estimate`, "Wyślij wycenę", async event => {
        event.preventDefault();
        const workItem = getAdoWorkItem();
        if (!workItem) {
          setAdoActionStatus("error", "Nie znaleziono ID zadania ADO. Otwórz stronę elementu roboczego.");
          return;
        }
        let discussionStatus = "";
        try {
          saveAdoDiscussionComment("Wysłano wycenę.");
        } catch (error) {
          discussionStatus = ` ${error.message}`;
        }
        const estimate = makeEstimateEmail(workItem);
        openAdoOutlookCompose(makeOutlookComposeUrl(estimate.subject, estimate.body));
        try {
          await copyEstimateToClipboard(estimate);
          setAdoActionStatus(
            discussionStatus ? "warning" : "success",
            `Email gotowy! Treść jest w emailu. W schowku wersja z klikalnymi linkami.${discussionStatus}`
          );
        } catch (error) {
          setAdoActionStatus(
            "warning",
            `${error.message} Treść wiadomości jest dostępna w otwartym Outlooku.${discussionStatus}`
          );
        }
      });
      makeButton(`${ADO_QUICK_ACTIONS_ID}-planning`, "Wyślij ankietę planowania", event => {
        event.preventDefault();
        const workItem = getAdoWorkItem();
        if (!workItem) {
          setAdoActionStatus("error", "Nie znaleziono ID zadania ADO. Otwórz stronę elementu roboczego.");
          return;
        }
        let discussionStatus = "";
        try {
          saveAdoDiscussionComment("Wysłano ankietę planowania.");
        } catch (error) {
          discussionStatus = ` ${error.message}`;
        }
        const email = makePlanningEmail(workItem);
        const url = makeOutlookComposeUrl(email.subject, email.body);
        const popup = window.open(url, "_blank");
        if (!popup) location.href = url;
        setAdoActionStatus(
          discussionStatus ? "warning" : "success",
          discussionStatus || "Ankieta planowania została przygotowana."
        );
      });
      makeButton(`${ADO_QUICK_ACTIONS_ID}-business-central`, "Pokaż Project Task w BC", event => {
        event.preventDefault();
        const workItem = getAdoWorkItem();
        if (!workItem) {
          setAdoActionStatus("error", "Nie znaleziono ID zadania ADO. Otwórz stronę elementu roboczego.");
          return;
        }
        window.open(makeBusinessCentralTaskUrl(workItem.id), "_blank", "noopener,noreferrer");
        setAdoActionStatus("", "");
      }, "#008272");
      makeButton(`${ADO_QUICK_ACTIONS_ID}-planning-lines`, "Otwórz JPL", event => {
        event.preventDefault();
        const workItem = getAdoWorkItem();
        if (!workItem) {
          setAdoActionStatus("error", "Nie znaleziono ID zadania ADO. Otwórz stronę elementu roboczego.");
          return;
        }
        window.open(makeBusinessCentralPlanningLineUrl(workItem.id), "_blank", "noopener,noreferrer");
        setAdoActionStatus("", "");
      }, "#00a69c");
      makeButton(`${ADO_QUICK_ACTIONS_ID}-subtask`, "Dodaj subtask", addAdoSubtask);
      const status = document.createElement("div");
      status.id = `${ADO_QUICK_ACTIONS_ID}-status`;
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.style.cssText = "display:none;flex-basis:100%;box-sizing:border-box;max-width:100%;padding:8px 12px;border-radius:4px;background:#fff;color:#222;font:12px/1.4 'Segoe UI',sans-serif;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.25)";
      panel.appendChild(status);
      document.body.appendChild(panel);
    }
  }

  function setJiraActionStatus(message, status = "") {
    const statusElement = document.getElementById(`${JIRA_QUICK_ACTIONS_ID}-status`);
    if (!statusElement) return;
    statusElement.textContent = message;
    statusElement.style.display = message ? "block" : "none";
    if (status) statusElement.setAttribute("data-status", status);
  }

  function makeJiraEstimateEmail(issue) {
    const title = issue.title || issue.key;
    const subject = `Wycena do akceptacji: ${issue.key} | ${title}`;
    const body = [
      "Dzień dobry,",
      "",
      "przesyłam zgłoszenie do wyceny:",
      "",
      `${issue.key} | ${title}`,
      issue.url,
      ""
    ].join("\n");
    const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
    const html = `<p>Dzień dobry,</p><p>przesyłam zgłoszenie do wyceny:</p><p><a href="${escapeHtml(issue.url)}">${escapeHtml(issue.key)} | ${escapeHtml(title)}</a></p>`;
    return { subject, body, html };
  }

  function applyJiraQuickActions() {
    const issue = getJiraIssue();
    let panel = document.getElementById(JIRA_QUICK_ACTIONS_ID);
    if (!issue) {
      panel?.remove();
      return;
    }

    if (!panel && document.body) {
      panel = document.createElement("div");
      panel.id = JIRA_QUICK_ACTIONS_ID;
      panel.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:24px",
        "transform:translateX(-50%)",
        "z-index:2147483647",
        "display:flex",
        "flex-direction:row",
        "align-items:center",
        "justify-content:center",
        "flex-wrap:wrap",
        "gap:8px",
        "width:max-content",
        "max-width:calc(100vw - 32px)",
        "font:600 14px/1.2 'Segoe UI',sans-serif"
      ].join(";");
      const makeButton = (id, label, onClick, background = "#0078d4") => {
        const button = document.createElement("button");
        button.id = id;
        button.type = "button";
        button.textContent = label;
        button.style.cssText = [
          "padding:11px 16px",
          "border:0",
          "border-radius:6px",
          `background:${background}`,
          "color:#fff",
          "font:inherit",
          "cursor:pointer",
          "box-shadow:0 2px 8px rgba(0,0,0,.3)",
          "white-space:normal"
        ].join(";");
        button.addEventListener("click", onClick);
        panel.appendChild(button);
      };

      makeButton(`${JIRA_QUICK_ACTIONS_ID}-estimate`, "Wyślij wycenę", async event => {
        event.preventDefault();
        const currentIssue = getJiraIssue();
        if (!currentIssue) {
          setJiraActionStatus("Nie znaleziono klucza zgłoszenia Jira.");
          return;
        }
        const estimate = makeJiraEstimateEmail(currentIssue);
        window.open(makeOutlookComposeUrl(estimate.subject, estimate.body), "_blank", "noopener,noreferrer");
        try {
          await copyEstimateToClipboard(estimate);
          setJiraActionStatus("Email gotowy; treść z klikalnym linkiem skopiowano do schowka.", "success");
        } catch (error) {
          setJiraActionStatus(
            `${error.message} Treść wiadomości jest dostępna w otwartym Outlooku.`,
            "warning"
          );
        }
      });
      makeButton(`${JIRA_QUICK_ACTIONS_ID}-planning`, "Wyślij ankietę planowania", event => {
        event.preventDefault();
        const currentIssue = getJiraIssue();
        if (!currentIssue) {
          setJiraActionStatus("Nie znaleziono klucza zgłoszenia Jira.");
          return;
        }
        const subject = `${currentIssue.key} | ${currentIssue.title}`;
        const body = "Dzień dobry,\n\nchciałbym prosić o spotkanie dot. zagadnienia z tytułu maila. Uprzejmie proszę o wybór (zagłosowanie) pasujących Państwu terminów w ankiecie planowania poniżej.";
        const url = makeOutlookComposeUrl(subject, body);
        const popup = window.open(url, "_blank");
        if (!popup) location.href = url;
        setJiraActionStatus("Ankieta planowania została przygotowana.", "success");
      });
      makeButton(`${JIRA_QUICK_ACTIONS_ID}-business-central`, "Pokaż Project Task w BC", event => {
        event.preventDefault();
        const currentIssue = getJiraIssue();
        if (!currentIssue) {
          setJiraActionStatus("Nie znaleziono klucza zgłoszenia Jira.");
          return;
        }
        window.open(makeBusinessCentralTaskUrl(currentIssue.key), "_blank", "noopener,noreferrer");
        setJiraActionStatus("");
      }, "#008272");
      makeButton(`${JIRA_QUICK_ACTIONS_ID}-planning-lines`, "Otwórz JPL", event => {
        event.preventDefault();
        const currentIssue = getJiraIssue();
        if (!currentIssue) {
          setJiraActionStatus("Nie znaleziono klucza zgłoszenia Jira.");
          return;
        }
        window.open(makeBusinessCentralPlanningLineUrl(currentIssue.key), "_blank", "noopener,noreferrer");
        setJiraActionStatus("");
      }, "#00a69c");

      const status = document.createElement("div");
      status.id = `${JIRA_QUICK_ACTIONS_ID}-status`;
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.style.cssText = "display:none;flex-basis:100%;box-sizing:border-box;max-width:100%;padding:8px 12px;border-radius:4px;background:#fff;color:#222;font:12px/1.4 'Segoe UI',sans-serif;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.25)";
      panel.appendChild(status);
      document.body.appendChild(panel);
    }
  }

  function run() {
    applyAtlassianNavigationButton();
    applyJiraProjectCodeSpacingFix();
    applyAdoQuickActions();
    applyJiraQuickActions();

    const host = location.hostname || "";
    const isBC     = host === "businesscentral.dynamics.com";
    const isHRnest = host === "app.hrnest.io";

    if (!isBC && !isHRnest) return;

    if (isBC) {
      ensureSystemWideDateStyles();
      applySystemWidePostingDateLabel();
      const pageId = getBusinessCentralPageId();
      const isProjectJournal = isProjectJournalPage();
      const isProjectCard = isProjectCardPage();
      const coloringEnabled = isColoringPage(pageId, isProjectJournal, isProjectCard);
      ensureStyles(coloringEnabled);
      applySensitiveTextMask();
      applyJournalLongEntriesConfirmation(isProjectJournal);
      applyProjectCardSectionVisibility(isProjectCard);
      applyProjectTaskMaximizeButton(isProjectCard);
      if (coloringEnabled) {
        applyFieldLabels();
        applyRowHighlights(pageId, isProjectJournal, isProjectCard);
      }
    }

    if (isHRnest) {
      applyHrnestAutoLogin();
      applyHrnestAutoApprovePracaZDomu();
    }

    linkifyVulcanText();
  }

  run();

  const observer = new MutationObserver(run);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
