// Previous Logs page (moved out of monitor.js). Self-contained: own Firebase init and helpers.

// =============================
// Firebase config
// =============================
const firebaseConfig = {
  apiKey: "AIzaSyB8ahT56WbEUaGAymsRNNA-DrfZnUnWIwk",
  authDomain: "test-database-55379.firebaseapp.com",
  databaseURL:
    "https://test-database-55379-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "test-database-55379",
  storageBucket: "test-database-55379.firebasestorage.app",
  messagingSenderId: "933688602756",
  appId: "1:933688602756:web:392a3a4ce040cb9d4452d1",
  measurementId: "G-1LSTC0N3NJ",
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

const todayDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
const modal = document.getElementById("comms-modal");
const modalContent = document.getElementById("comms-modal-content");
const modalClose = document.getElementById("comms-modal-close");

// =============================
// Helpers
// =============================
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
function formatTime(isoString) {
  if (!isoString) return "—";
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function calcDuration(log) {
  if (!log.timeIn) return "—";
  const start = new Date(log.timeIn);
  const end = log.timeOut ? new Date(log.timeOut) : new Date();
  const diffMs = end - start;
  const hrs = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

function td(content) {
  const el = document.createElement("td");
  el.className = "px-4 py-3 text-sm";
  el.innerHTML = content;
  return el;
}

function servicesBadge(services) {
  if (!services || !services.length) return "";
  const badges = services.map((s) => {
    const isAM = s === "9AM" || s === "12NN";
    return `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded ${isAM ? "bg-sky-900/60 text-sky-400" : "bg-violet-900/60 text-violet-400"}">${s}</span>`;
  });
  return `<div class="flex gap-1 mt-0.5 flex-wrap">${badges.join("")}</div>`;
}

function servicesLabel(services) {
  if (!services || !services.length) return "—";
  return services.join(", ");
}

function commsButton(commsId) {
  if (commsId && commsId !== "NONE") {
    return td(
      `<button class="font-mono font-bold text-white bg-neutral-800 hover:bg-neutral-700 px-2 py-0.5 rounded text-xs transition duration-150 cursor-pointer comms-history-btn" data-comms="${commsId}">${commsId}</button>`
    );
  }
  return td('<span class="text-neutral-600">—</span>');
}


// =============================
// Previous Logs (all dates)
// =============================
let previousLogsLoaded = false;
let allPreviousEntries = [];
let filteredPreviousEntries = [];
let prevLogsPage = 1;
const PREV_LOGS_PER_PAGE = 25;
let prevLogsSortKey = "date-desc";
let prevLogsDateFilter = null; // null = all, "YYYY-MM-DD" = specific date
let prevLogsSegFilter = "all";
let prevLogsCommsFilter = "all";
let prevLogsIdFilter = "all";
let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();

function loadPreviousLogs() {
  if (previousLogsLoaded) return;
  previousLogsLoaded = true;

  db.ref("logs").once("value", (snapshot) => {
    const allDates = snapshot.val() || {};
    allPreviousEntries = [];
    Object.entries(allDates).forEach(([date, dateLogs]) => {
      Object.entries(dateLogs).forEach(([key, log]) => {
        if (log.status === "pending") return;
        allPreviousEntries.push({ key, date, ...log });
      });
    });
    prevLogsPage = 1;
    renderPrevLogsPills();
    renderCalendar();


    filterAndRenderPreviousLogs();
  });
}

function calcDurationMs(log) {
  if (!log.timeIn) return 0;
  const start = new Date(log.timeIn);
  const end = log.timeOut ? new Date(log.timeOut) : new Date();
  return end - start;
}

function sortPreviousEntries(entries) {
  const key = prevLogsSortKey;
  return entries.slice().sort((a, b) => {
    switch (key) {
      case "date-asc":
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.timeIn || "").localeCompare(b.timeIn || "");
      case "date-desc":
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.timeIn || "").localeCompare(a.timeIn || "");
      case "name-asc": return (a.name || "").localeCompare(b.name || "");
      case "name-desc": return (b.name || "").localeCompare(a.name || "");
      case "segment-asc": return (a.segment || "").localeCompare(b.segment || "");
      case "segment-desc": return (b.segment || "").localeCompare(a.segment || "");
      case "comms-asc": return (a.commsId || "").localeCompare(b.commsId || "");
      case "comms-desc": return (b.commsId || "").localeCompare(a.commsId || "");
      case "timein-asc": return (a.timeIn || "").localeCompare(b.timeIn || "");
      case "timein-desc": return (b.timeIn || "").localeCompare(a.timeIn || "");
      case "timeout-asc": return (a.timeOut || "").localeCompare(b.timeOut || "");
      case "timeout-desc": return (b.timeOut || "").localeCompare(a.timeOut || "");
      case "duration-desc": return calcDurationMs(b) - calcDurationMs(a);
      case "duration-asc": return calcDurationMs(a) - calcDurationMs(b);
      default:
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.timeIn || "").localeCompare(a.timeIn || "");
    }
  });
}

let calendarEntries = [];
let prevView = "list";

function filterAndRenderPreviousLogs() {
  const searchTerm = (document.getElementById("prev-logs-search").value || "").toLowerCase().trim();

  let entries = allPreviousEntries;
  if (searchTerm) {
    entries = entries.filter((log) => {
      const haystack = `${log.date} ${log.name} ${log.segment} ${log.role} ${log.commsId} ${log.numberedId}`.toLowerCase();
      return haystack.includes(searchTerm);
    });
  }
  const applyRest = (list) => {
    if (prevLogsSegFilter !== "all") list = list.filter((e) => e.segment === prevLogsSegFilter);
    if (prevLogsCommsFilter === "has") list = list.filter((e) => e.commsId && e.commsId !== "NONE");
    else if (prevLogsCommsFilter === "none") list = list.filter((e) => !e.commsId || e.commsId === "NONE");
    if (prevLogsIdFilter === "has") list = list.filter((e) => !e.noId);
    else if (prevLogsIdFilter === "none") list = list.filter((e) => e.noId === true);
    return list;
  };
  calendarEntries = applyRest(entries); // everything except the date filter
  if (prevLogsDateFilter) entries = entries.filter((e) => e.date === prevLogsDateFilter);
  entries = applyRest(entries);

  filteredPreviousEntries = sortPreviousEntries(entries);
  updatePrevSortArrows();
  renderPreviousLogsPage();
  if (prevView === "cal") renderBigCalendar();
}

function renderPreviousLogsPage() {
  const section = document.getElementById("previous-logs-section");
  const body = document.getElementById("previous-logs-body");
  const noMsg = document.getElementById("no-prev-logs-message");
  body.innerHTML = "";

  const total = filteredPreviousEntries.length;

  if (allPreviousEntries.length === 0) {
    noMsg.classList.remove("hidden");
    document.getElementById("previous-logs-count").textContent = "(0)";
    return;
  }

  section.classList.remove("hidden");
  document.getElementById("previous-logs-count").textContent = `(${total})`;

  if (total === 0) {
    noMsg.classList.remove("hidden");
    document.getElementById("prev-logs-page-info").textContent = "";
    document.getElementById("prev-logs-page-numbers").innerHTML = "";
    ["prev-logs-first", "prev-logs-prev", "prev-logs-next", "prev-logs-last"].forEach(id => {
      document.getElementById(id).disabled = true;
    });
    return;
  }
  noMsg.classList.add("hidden");

  const totalPages = Math.ceil(total / PREV_LOGS_PER_PAGE);
  if (prevLogsPage > totalPages) prevLogsPage = totalPages;
  if (prevLogsPage < 1) prevLogsPage = 1;

  const startIdx = (prevLogsPage - 1) * PREV_LOGS_PER_PAGE;
  const endIdx = Math.min(startIdx + PREV_LOGS_PER_PAGE, total);
  const pageEntries = filteredPreviousEntries.slice(startIdx, endIdx);

  pageEntries.forEach((log) => {
    const row = document.createElement("tr");
    row.className = "hover:bg-neutral-800 transition duration-150 opacity-50 hover:opacity-80";

    const isToday = log.date === todayDate;
    const dateBadge = isToday
      ? `<span class="font-mono text-green-400 text-xs">${log.date}</span> <span class="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-semibold">TODAY</span>`
      : `<span class="font-mono text-neutral-400 text-xs">${log.date}</span>`;
    row.appendChild(td(dateBadge));
    row.appendChild(td(`<span class="text-neutral-400">${log.name || "—"}</span>`));
    row.appendChild(
      td(`<span class="text-neutral-600 text-xs">${log.segment || "—"}</span><br/><span class="text-neutral-400">${log.role || "—"}</span>${servicesBadge(log.services)}`)
    );
    row.appendChild(commsButton(log.commsId));

    // ID status
    const prevIdTd = document.createElement("td");
    prevIdTd.className = "px-4 py-3 text-sm text-center";
    if (log.noId) {
      prevIdTd.innerHTML = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-semibold uppercase tracking-wide"><span class="material-icons-round text-xs">warning</span>No ID</span>`;
    } else {
      prevIdTd.innerHTML = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-700/30 text-neutral-500 text-[10px] font-semibold uppercase tracking-wide"><span class="material-icons-round text-xs">verified</span>OK</span>`;
    }
    row.appendChild(prevIdTd);

    row.appendChild(td(`<span class="font-mono text-neutral-500 text-xs">${formatTime(log.timeIn)}</span>`));
    row.appendChild(td(`<span class="font-mono text-neutral-500 text-xs">${formatTime(log.timeOut)}</span>`));
    row.appendChild(td(`<span class="font-mono text-neutral-500 text-xs">${calcDuration(log)}</span>`));

    const actionTd = document.createElement("td");
    actionTd.className = "px-4 py-3 text-sm";
    actionTd.innerHTML = `<button class="prev-log-delete-btn text-neutral-600 hover:text-red-400 transition" data-date="${log.date}" data-key="${log.key}" data-name="${log.name || ""}" title="Delete entry"><span class="material-icons-round text-base">delete_outline</span></button>`;
    row.appendChild(actionTd);

    body.appendChild(row);
  });

  // Attach delete handlers
  document.querySelectorAll(".prev-log-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const { date, key, name } = btn.dataset;
      const confirmed = await showConfirm(`Delete log for "${name}" on ${date}?`);
      if (!confirmed) return;
      await db.ref(`logs/${date}/${key}`).remove();
      // Remove from allPreviousEntries
      allPreviousEntries = allPreviousEntries.filter(e => !(e.key === key && e.date === date));
      filterAndRenderPreviousLogs();
      showToast("Log entry deleted", "delete", "text-red-400");
    });
  });

  // Attach comms history click handlers for previous logs
  body.querySelectorAll(".comms-history-btn").forEach((btn) => {
    btn.addEventListener("click", () => showCommsHistory(btn.dataset.comms));
  });

  // Pagination info
  document.getElementById("prev-logs-page-info").textContent = `${startIdx + 1}–${endIdx} of ${total}`;

  // Pagination buttons
  document.getElementById("prev-logs-first").disabled = prevLogsPage <= 1;
  document.getElementById("prev-logs-prev").disabled = prevLogsPage <= 1;
  document.getElementById("prev-logs-next").disabled = prevLogsPage >= totalPages;
  document.getElementById("prev-logs-last").disabled = prevLogsPage >= totalPages;

  // Page numbers
  const pageNumContainer = document.getElementById("prev-logs-page-numbers");
  pageNumContainer.innerHTML = "";
  const maxVisible = 5;
  let startPage = Math.max(1, prevLogsPage - Math.floor(maxVisible / 2));
  let endPage = Math.min(totalPages, startPage + maxVisible - 1);
  if (endPage - startPage + 1 < maxVisible) startPage = Math.max(1, endPage - maxVisible + 1);

  for (let p = startPage; p <= endPage; p++) {
    const btn = document.createElement("button");
    btn.textContent = p;
    btn.className = p === prevLogsPage
      ? "w-8 h-8 rounded-lg text-xs font-bold bg-white text-neutral-900 transition"
      : "w-8 h-8 rounded-lg text-xs font-semibold text-neutral-500 hover:text-white bg-neutral-900 border border-neutral-800 transition";
    btn.addEventListener("click", () => {
      prevLogsPage = p;
      renderPreviousLogsPage();
    });
    pageNumContainer.appendChild(btn);
  }
}

// Pagination button handlers
document.getElementById("prev-logs-first").addEventListener("click", () => { prevLogsPage = 1; renderPreviousLogsPage(); });
document.getElementById("prev-logs-prev").addEventListener("click", () => { prevLogsPage--; renderPreviousLogsPage(); });
document.getElementById("prev-logs-next").addEventListener("click", () => { prevLogsPage++; renderPreviousLogsPage(); });
document.getElementById("prev-logs-last").addEventListener("click", () => { prevLogsPage = Math.ceil(filteredPreviousEntries.length / PREV_LOGS_PER_PAGE); renderPreviousLogsPage(); });

// Search handler for previous logs
document.getElementById("prev-logs-search").addEventListener("input", () => {
  prevLogsPage = 1;
  filterAndRenderPreviousLogs();
});

// Clickable sort headers
document.querySelectorAll(".prev-sort-header").forEach((th) => {
  th.addEventListener("click", () => {
    const col = th.dataset.sort; // date | name | segment | comms | timein | timeout | duration
    const currentBase = prevLogsSortKey.replace(/-asc$|-desc$/, "");
    const currentDir = prevLogsSortKey.endsWith("-asc") ? "asc" : "desc";
    const newDir = (currentBase === col && currentDir === "desc") ? "asc" : "desc";
    prevLogsSortKey = `${col}-${newDir}`;
    prevLogsPage = 1;
    filterAndRenderPreviousLogs();
  });
});

function updatePrevSortArrows() {
  ["date", "name", "segment", "comms", "timein", "timeout", "duration"].forEach((k) => {
    const el = document.getElementById(`prev-arrow-${k}`);
    if (!el) return;
    const base = prevLogsSortKey.replace(/-asc$|-desc$/, "");
    if (base === k) {
      el.textContent = prevLogsSortKey.endsWith("-asc") ? "↑" : "↓";
      el.className = "font-mono text-white text-[10px]";
    } else {
      el.textContent = "";
    }
  });
}

function renderPrevLogsPills() {
  const container = document.getElementById("prev-logs-filter-pills");
  if (!container) return;
  const allSegs = [...new Set(allPreviousEntries.map((e) => e.segment).filter(Boolean))].sort();
  container.innerHTML = "";

  function makePill(label, isActive, onClick) {
    const p = document.createElement("button");
    p.textContent = label;
    p.className = isActive
      ? "px-3 py-1 rounded-full text-xs font-semibold bg-white text-neutral-900 transition"
      : "px-3 py-1 rounded-full text-xs font-semibold bg-neutral-800 text-neutral-400 border border-neutral-700 hover:border-neutral-500 hover:text-white transition";
    p.addEventListener("click", onClick);
    return p;
  }

  function sep() {
    const s = document.createElement("span");
    s.className = "w-px h-5 bg-neutral-700 self-center mx-0.5";
    return s;
  }

  container.appendChild(makePill("All", prevLogsSegFilter === "all", () => { prevLogsSegFilter = "all"; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
  allSegs.forEach((seg) => {
    container.appendChild(makePill(seg, prevLogsSegFilter === seg, () => { prevLogsSegFilter = prevLogsSegFilter === seg ? "all" : seg; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
  });
  container.appendChild(sep());
  container.appendChild(makePill("Has Comms", prevLogsCommsFilter === "has", () => { prevLogsCommsFilter = prevLogsCommsFilter === "has" ? "all" : "has"; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
  container.appendChild(makePill("No Comms", prevLogsCommsFilter === "none", () => { prevLogsCommsFilter = prevLogsCommsFilter === "none" ? "all" : "none"; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
  container.appendChild(sep());
  container.appendChild(makePill("Has ID", prevLogsIdFilter === "has", () => { prevLogsIdFilter = prevLogsIdFilter === "has" ? "all" : "has"; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
  container.appendChild(makePill("No ID", prevLogsIdFilter === "none", () => { prevLogsIdFilter = prevLogsIdFilter === "none" ? "all" : "none"; prevLogsPage = 1; renderPrevLogsPills(); filterAndRenderPreviousLogs(); }));
}

function renderCalendar() {
  const grid = document.getElementById("cal-grid");
  const label = document.getElementById("cal-month-label");
  if (!grid || !label) return;

  label.textContent = new Date(calendarYear, calendarMonth, 1).toLocaleDateString([], { month: "long", year: "numeric" });

  const datesWithEntries = new Set(allPreviousEntries.map((e) => e.date));
  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  grid.innerHTML = "";
  for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement("div"));

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const hasEntries = datesWithEntries.has(dateStr);
    const isSelected = prevLogsDateFilter === dateStr;
    const isToday = dateStr === todayDate;

    const btn = document.createElement("button");
    btn.className = [
      "relative w-8 h-8 mx-auto rounded-lg text-xs transition flex items-center justify-center leading-none",
      isSelected ? "bg-white text-neutral-900 font-bold" :
      isToday && hasEntries ? "text-green-400 font-semibold hover:bg-neutral-800" :
      isToday ? "text-green-400 font-semibold" :
      hasEntries ? "text-white hover:bg-neutral-800" :
      "text-neutral-700 pointer-events-none",
    ].join(" ");
    btn.textContent = d;

    if (hasEntries || isToday) {
      btn.addEventListener("click", () => {
        prevLogsDateFilter = isSelected ? null : dateStr;
        const calLabel = document.getElementById("prev-logs-calendar-label");
        calLabel.textContent = prevLogsDateFilter
          ? new Date(prevLogsDateFilter + "T00:00:00").toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
          : "All Dates";
        document.getElementById("prev-logs-calendar").classList.add("hidden");
        const calBtn = document.getElementById("prev-logs-calendar-btn");
        if (prevLogsDateFilter) calBtn.classList.add("border-white/30", "text-white");
        else calBtn.classList.remove("border-white/30", "text-white");
        prevLogsPage = 1;
        renderCalendar();

        filterAndRenderPreviousLogs();
      });
    }

    if (hasEntries && !isSelected) {
      const dot = document.createElement("span");
      dot.className = "absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full " + (isToday ? "bg-green-500" : "bg-neutral-500");
      btn.appendChild(dot);
    }

    grid.appendChild(btn);
  }
}

// Calendar toggle
document.getElementById("prev-logs-calendar-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  const cal = document.getElementById("prev-logs-calendar");
  cal.classList.toggle("hidden");
  if (!cal.classList.contains("hidden")) renderCalendar();

});

document.addEventListener("click", (e) => {
  const cal = document.getElementById("prev-logs-calendar");
  if (cal && !cal.classList.contains("hidden") && !cal.closest(".relative")?.contains(e.target)) {
    cal.classList.add("hidden");
  }
});

document.getElementById("cal-prev-month")?.addEventListener("click", () => {
  calendarMonth--;
  if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
  renderCalendar();

});
document.getElementById("cal-next-month")?.addEventListener("click", () => {
  calendarMonth++;
  if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
  renderCalendar();

});
document.getElementById("cal-clear")?.addEventListener("click", () => {
  prevLogsDateFilter = null;
  document.getElementById("prev-logs-calendar-label").textContent = "All Dates";
  document.getElementById("prev-logs-calendar-btn").classList.remove("border-white/30", "text-white");
  document.getElementById("prev-logs-calendar").classList.add("hidden");
  prevLogsPage = 1;
  renderCalendar();

  filterAndRenderPreviousLogs();
});


// =============================
// Download XLSX
// =============================
document.getElementById("download-xlsx-btn").addEventListener("click", async () => {
  const btn = document.getElementById("download-xlsx-btn");
  btn.disabled = true;
  btn.classList.add("opacity-50", "pointer-events-none");

  try {
    // Use allPreviousEntries if loaded, otherwise fetch fresh
    let entries = allPreviousEntries;
    if (entries.length === 0) {
      const snap = await db.ref("logs").once("value");
      const allDates = snap.val() || {};
      entries = [];
      Object.entries(allDates).forEach(([date, dateLogs]) => {
        Object.entries(dateLogs).forEach(([key, log]) => {
          if (log.status === "pending") return;
          entries.push({ key, date, ...log });
        });
      });
    }

    // Compute FCFS queue positions per date + comms slot
    const queueMap = {};
    const queueGroups = {};
    entries.forEach((e) => {
      if (!e.commsId || e.commsId === "NONE") return;
      const gk = `${e.date}|${e.commsId}`;
      if (!queueGroups[gk]) queueGroups[gk] = [];
      queueGroups[gk].push(e);
    });
    Object.values(queueGroups).forEach((group) => {
      group.sort((a, b) => (a.timeIn || "").localeCompare(b.timeIn || ""));
      group.forEach((e, i) => {
        queueMap[`${e.date}|${e.commsId}|${e.key}`] = { pos: i + 1, total: group.length };
      });
    });

    // Sort: date desc → first service time asc → comms asc → timeIn asc
    const svcOrder = { "9AM": 1, "12NN": 2, "3PM": 3, "6PM": 4 };
    const firstSvcRank = (svcs) =>
      Array.isArray(svcs) && svcs.length ? Math.min(...svcs.map((s) => svcOrder[s] || 99)) : 99;
    const sorted = [...entries].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      const sr = firstSvcRank(a.services) - firstSvcRank(b.services);
      if (sr !== 0) return sr;
      if ((a.commsId || "") !== (b.commsId || "")) return (a.commsId || "").localeCompare(b.commsId || "");
      return (a.timeIn || "").localeCompare(b.timeIn || "");
    });

    const fmtTime = (ts) =>
      ts ? new Date(ts).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", hour12: true }) : "";

    // Build workbook with ExcelJS
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "LiveProd VM Monitor";
    workbook.created = new Date();
    const ws = workbook.addWorksheet("Logs");

    ws.columns = [
      { header: "Date",      key: "date",      width: 13 },
      { header: "Volunteer", key: "volunteer",  width: 24 },
      { header: "Segment",   key: "segment",    width: 16 },
      { header: "Role",      key: "role",       width: 20 },
      { header: "Services",  key: "services",   width: 14 },
      { header: "Comms",     key: "comms",      width: 10 },
      { header: "Queue #",   key: "queue",      width: 9  },
      { header: "Status",    key: "status",     width: 12 },
      { header: "Seg ID",    key: "segId",      width: 9  },
        { header: "Access ID", key: "accessId",   width: 12 },
      { header: "Time In",   key: "timeIn",     width: 11 },
      { header: "Time Out",  key: "timeOut",    width: 11 },
      { header: "Duration",  key: "duration",   width: 10 },
    ];

    // Header row styling
    const headerRow = ws.getRow(1);
    headerRow.height = 22;
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F1F1F" } };
      cell.font      = { bold: true, color: { argb: "FFFAFAFA" }, size: 10, name: "Calibri" };
      cell.border    = { bottom: { style: "medium", color: { argb: "FF525252" } }, right: { style: "thin", color: { argb: "FF3F3F3F" } } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });

    // Data rows
    sorted.forEach((log, idx) => {
      const qi     = queueMap[`${log.date}|${log.commsId}|${log.key}`];
      const status = log.timeOut ? "Timed Out" : "Active";

      const dataRow = ws.addRow({
        date:      log.date,
        volunteer: log.name || "",
        segment:   log.segment || "",
        role:      log.role || "",
        services:  (log.services || []).join(", "),
        comms:     log.commsId && log.commsId !== "NONE" ? log.commsId : "",
        queue:     qi && qi.total > 1 ? qi.pos : "",
        status,
        segId:     log.numberedId || "",
        timeIn:    fmtTime(log.timeIn),
        timeOut:   fmtTime(log.timeOut),
        duration:  calcDuration(log),
      });
      dataRow.height = 18;

      // Alternating row background + base text style
      const rowBg = idx % 2 === 0 ? "FF1C1C1C" : "FF171717";
      dataRow.eachCell({ includeEmpty: true }, (cell) => {
        cell.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
        cell.font      = { color: { argb: "FFD4D4D4" }, size: 10, name: "Calibri" };
        cell.alignment = { vertical: "middle" };
        cell.border    = { bottom: { style: "hair", color: { argb: "FF2A2A2A" } } };
      });

      // Status column: green = Active, gray = Timed Out
      const statusCell = dataRow.getCell("status");
      statusCell.alignment = { vertical: "middle", horizontal: "center" };
      if (status === "Active") {
        statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14532D" } };
        statusCell.font = { bold: true, color: { argb: "FF4ADE80" }, size: 10, name: "Calibri" };
      } else {
        statusCell.font = { color: { argb: "FF525252" }, size: 10, name: "Calibri" };
      }

      // Queue # column: amber for queued (pos > 1)
      if (qi && qi.total > 1 && qi.pos > 1) {
        const qCell = dataRow.getCell("queue");
        qCell.font = { bold: true, color: { argb: "FFFBBF24" }, size: 10, name: "Calibri" };
        qCell.alignment = { vertical: "middle", horizontal: "center" };
      }
    });

    // Auto-filter across all header columns
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1 + sorted.length, column: 12 } };

    // Freeze top row
    ws.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // Write and trigger browser download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob   = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url    = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href     = url;
    anchor.download = `LiveProd_Logs_${todayDate}.xlsx`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    showToast(`Downloaded ${sorted.length} records`, "download", "text-green-400");
  } catch (err) {
    console.error("XLSX download error:", err);
    showToast("Failed to download", "error", "text-red-400");
  } finally {
    btn.disabled = false;
    btn.classList.remove("opacity-50", "pointer-events-none");
  }
});


loadPreviousLogs();

// =============================
// Toast & Confirm Modal
// =============================
function showToast(msg, icon = "check_circle", color = "text-green-400") {
  const toast = document.getElementById("toast");
  document.getElementById("toast-msg").textContent = msg;
  const iconEl = document.getElementById("toast-icon");
  iconEl.textContent = icon;
  iconEl.className = `material-icons-round text-base ${color}`;
  toast.classList.remove("hidden");
  toast.style.animation = "none";
  toast.offsetHeight;
  toast.style.animation = "toastIn 0.3s ease forwards";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.style.animation = "toastOut 0.3s ease forwards";
    setTimeout(() => toast.classList.add("hidden"), 300);
  }, 3000);
}

function showConfirm(msg) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    document.getElementById("confirm-modal-msg").textContent = msg;
    modal.classList.remove("hidden");

    const okBtn = document.getElementById("confirm-modal-ok");
    const cancelBtn = document.getElementById("confirm-modal-cancel");

    const cleanup = () => {
      modal.classList.add("hidden");
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
    };
    const onOk = () => { cleanup(); resolve(true); };
    const onCancel = () => { cleanup(); resolve(false); };

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
  });
}

// =============================
// Comms History Modal
// =============================
async function showCommsHistory(commsId) {
  modalContent.innerHTML = `
    <div class="flex flex-col items-center gap-2 py-8">
      <div class="sparkle-row"><span class="sparkle-dot"></span><span class="sparkle-dot"></span><span class="sparkle-dot"></span></div>
      <p class="text-xs text-neutral-400 uppercase tracking-widest font-semibold">Loading history...</p>
    </div>`;
  modal.classList.remove("hidden");

  try {
    const [logsSnap, eventsSnap] = await Promise.all([
      db.ref(`logs/${todayDate}`).once("value"),
      db.ref("commsEvents").orderByChild("commsId").equalTo(commsId).once("value"),
    ]);

    const todayLogs = logsSnap.val() || {};
    const allEvents = eventsSnap.val() || {};

    // Build unified timeline entries
    const items = [];

    Object.entries(todayLogs).forEach(([key, log]) => {
      if (log.commsId === commsId) {
        items.push({ _type: "log", _sort: log.timeIn || "", ...log });
      }
    });

    Object.entries(allEvents).forEach(([, ev]) => {
      if (ev.date === todayDate) {
        items.push({ _type: "event", _sort: ev.timestamp || "", ...ev });
      }
    });

    items.sort((a, b) => (b._sort || "").localeCompare(a._sort || ""));

    if (items.length === 0) {
      modalContent.innerHTML = `
        <p class="text-center text-neutral-500 py-8">No history found for <span class="font-mono font-bold text-white">${commsId}</span></p>`;
      return;
    }

    const logCount = items.filter((i) => i._type === "log").length;

    let html = `
      <div class="mb-4 text-center">
        <span class="font-mono font-black text-2xl text-white">${commsId}</span>
        <p class="text-xs text-neutral-500 mt-1">${logCount} session${logCount !== 1 ? "s" : ""} today</p>
      </div>
      <div class="space-y-2 max-h-80 overflow-y-auto pr-1">`;

    items.forEach((h) => {
      if (h._type === "event") {
        let icon, label, color, subLabel;
        if (h.eventType === "transferred_to") {
          icon = "arrow_downward"; color = "text-amber-400"; label = "Assigned to";
          subLabel = h.previousCommsId ? `<span class="text-neutral-600">prev: <span class="font-mono">${h.previousCommsId}</span></span>` : "";
        } else if (h.eventType === "transferred_from") {
          icon = "arrow_upward"; color = "text-sky-400"; label = "Released from";
          subLabel = h.nextCommsId ? `<span class="text-neutral-600">moved to: <span class="font-mono">${h.nextCommsId}</span></span>` : "";
        } else {
          icon = "link_off"; color = "text-neutral-500"; label = "Released by"; subLabel = "";
        }
        html += `
          <div class="flex items-center gap-3 bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2">
            <span class="material-icons-round text-sm ${color} flex-shrink-0">${icon}</span>
            <div class="flex-1 min-w-0">
              <p class="text-xs ${color} font-semibold">${label}</p>
              <p class="text-xs text-neutral-400 truncate">${h.volunteerName || "—"}</p>
              ${subLabel ? `<p class="text-[10px] mt-0.5">${subLabel}</p>` : ""}
            </div>
            <div class="text-xs text-neutral-600 font-mono flex-shrink-0">${formatTime(h.timestamp)}</div>
          </div>`;
      } else {
        const isClockedIn = !h.timeOut;
        const dotColor = isClockedIn ? "bg-green-400 animate-pulse" : "bg-neutral-600";
        const durationMs = calcDurationMs(h);
        const isOverdue = durationMs > 28800000; // 8 hours
        const duration = calcDuration(h);
        html += `
          <div class="flex items-center gap-3 bg-neutral-800 rounded-lg px-3 py-2.5">
            <span class="w-2 h-2 rounded-full ${dotColor} flex-shrink-0"></span>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-white truncate">${h.name || "—"}</p>
              <p class="text-xs text-neutral-500">${h.segment || ""} / ${h.role || ""}</p>
            </div>
            <div class="text-right flex-shrink-0">
              <p class="text-xs font-mono text-green-400">${formatTime(h.timeIn)}</p>
              <p class="text-xs font-mono ${h.timeOut ? "text-red-400" : "text-neutral-600"}">${h.timeOut ? formatTime(h.timeOut) : "active"}</p>
            </div>
            <div class="text-xs font-mono flex-shrink-0 flex items-center gap-1 ${isOverdue ? 'text-red-400 font-bold animate-pulse' : 'text-neutral-500'}">${isOverdue ? '<span class="material-icons-round text-[10px]">warning</span>' : ''}${duration}</div>
          </div>`;
      }
    });

    html += `</div>`;
    modalContent.innerHTML = html;
  } catch (error) {
    console.error("Error fetching comms history:", error);
    modalContent.innerHTML = `<p class="text-center text-red-400 py-8">Failed to load history.</p>`;
  }
}

modalClose.addEventListener("click", () => modal.classList.add("hidden"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.add("hidden");

});



// =============================
// Calendar view (month grid with a count per day)
// =============================
function selectPrevDate(dateStr) {
  prevLogsDateFilter = prevLogsDateFilter === dateStr ? null : dateStr;
  document.getElementById("prev-logs-calendar-label").textContent = prevLogsDateFilter
    ? new Date(prevLogsDateFilter + "T00:00:00").toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
    : "All Dates";
  const calBtn = document.getElementById("prev-logs-calendar-btn");
  if (prevLogsDateFilter) calBtn.classList.add("border-white/30", "text-white");
  else calBtn.classList.remove("border-white/30", "text-white");
  prevLogsPage = 1;
  renderCalendar();
}

function renderBigCalendar() {
  const grid = document.getElementById("prev-cal-big");
  const label = document.getElementById("prev-cal-big-label");
  if (!grid || !label) return;
  label.textContent = new Date(calendarYear, calendarMonth, 1).toLocaleDateString([], { month: "long", year: "numeric" });

  const perDate = {};
  calendarEntries.forEach((e) => {
    const d = (perDate[e.date] = perDate[e.date] || { logs: 0, people: new Set() });
    d.logs++;
    d.people.add(e.volunteerId || e.name || e.key);
  });

  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  grid.innerHTML = "";
  for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement("div"));
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const info = perDate[dateStr];
    const isToday = dateStr === todayDate;
    const isSelected = prevLogsDateFilter === dateStr;
    const cell = document.createElement(info ? "button" : "div");
    cell.dataset.date = dateStr;
    cell.className = [
      "text-left rounded-lg border p-2 min-h-[76px] flex flex-col gap-1 transition",
      isSelected ? "border-white bg-neutral-800" : info ? "border-neutral-700 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-500 cursor-pointer" : "border-neutral-800/60 bg-neutral-950",
    ].join(" ");
    cell.innerHTML = `<span class="text-xs font-bold ${isToday ? "text-green-400" : info ? "text-white" : "text-neutral-700"}">${d}${isToday ? ' <span class="text-[9px] font-semibold">TODAY</span>' : ""}</span>` +
      (info ? `<span class="text-[11px] font-mono text-sky-400">${info.logs} log${info.logs !== 1 ? "s" : ""}</span><span class="text-[10px] text-neutral-500">${info.people.size} ${info.people.size !== 1 ? "people" : "person"}</span>` : "");
    if (info) cell.addEventListener("click", () => { selectPrevDate(dateStr); setPrevView("list"); filterAndRenderPreviousLogs(); });
    grid.appendChild(cell);
  }
}

function setPrevView(v) {
  prevView = v;
  const listEls = [document.getElementById("previous-logs-body").closest(".bg-neutral-900"), document.getElementById("prev-logs-page-info").parentElement];
  listEls.forEach((el) => el && el.classList.toggle("hidden", v === "cal"));
  document.getElementById("prev-calendar-view").classList.toggle("hidden", v !== "cal");
  const on = "px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-neutral-700 text-white transition";
  const off = "px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 text-neutral-500 hover:text-white transition";
  document.getElementById("prev-view-list").className = v === "list" ? on : off;
  document.getElementById("prev-view-cal").className = v === "cal" ? on : off;
  if (v === "cal") renderBigCalendar();
}

document.getElementById("prev-view-list")?.addEventListener("click", () => setPrevView("list"));
document.getElementById("prev-view-cal")?.addEventListener("click", () => setPrevView("cal"));
document.getElementById("prev-cal-big-prev")?.addEventListener("click", () => {
  calendarMonth--; if (calendarMonth < 0) { calendarMonth = 11; calendarYear--; }
  renderBigCalendar(); renderCalendar();
});
document.getElementById("prev-cal-big-next")?.addEventListener("click", () => {
  calendarMonth++; if (calendarMonth > 11) { calendarMonth = 0; calendarYear++; }
  renderBigCalendar(); renderCalendar();
});
document.getElementById("prev-cal-big-clear")?.addEventListener("click", () => {
  if (prevLogsDateFilter) { selectPrevDate(prevLogsDateFilter); filterAndRenderPreviousLogs(); }
});
setPrevView("list");
