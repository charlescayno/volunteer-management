// Shared Excel export for the volunteer logs (used by monitor.html and previous-logs.html).
// buildLogsWorkbook() is pure (takes the ExcelJS lib) so it can also be tested in Node.

const XLSX_COLORS = {
  ink: "FF171717", muted: "FF6B7280", header: "FF262626", headerText: "FFFFFFFF",
  banner: "FFE5E7EB", band: "FFF9FAFB", white: "FFFFFFFF", line: "FFE5E7EB",
  activeFill: "FFDCFCE7", activeText: "FF166534", warnFill: "FFFEF3C7", warnText: "FF92400E",
  queueText: "FFB45309", accent: "FF0369A1",
};

function xlsxFmtTime(ts) {
  return ts ? new Date(ts).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Manila" }) : "";
}
function xlsxFmtDuration(ms) {
  if (!(ms >= 0)) return "";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
function xlsxFmtDate(d) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
const xlsxPlural = (n, s, p) => `${n} ${n === 1 ? s : p || s + "s"}`;

function buildLogsWorkbook(ExcelJSLib, entries, todayDate, now = new Date()) {
  const C = XLSX_COLORS;

  // FCFS queue position per date + comms slot
  const queueMap = {};
  const groups = {};
  entries.forEach((e) => {
    if (!e.commsId || e.commsId === "NONE") return;
    (groups[`${e.date}|${e.commsId}`] = groups[`${e.date}|${e.commsId}`] || []).push(e);
  });
  Object.values(groups).forEach((g) => {
    g.sort((a, b) => (a.timeIn || "").localeCompare(b.timeIn || ""));
    g.forEach((e, i) => { queueMap[`${e.date}|${e.commsId}|${e.key}`] = { pos: i + 1, total: g.length }; });
  });

  // Sort: date desc, first service asc, comms asc, time in asc
  const svcOrder = { "9AM": 1, "12NN": 2, "3PM": 3, "6PM": 4 };
  const svcRank = (s) => (Array.isArray(s) && s.length ? Math.min(...s.map((x) => svcOrder[x] || 99)) : 99);
  const sorted = [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const r = svcRank(a.services) - svcRank(b.services);
    if (r) return r;
    if ((a.commsId || "") !== (b.commsId || "")) return (a.commsId || "").localeCompare(b.commsId || "");
    return (a.timeIn || "").localeCompare(b.timeIn || "");
  });

  // Row model
  const rows = sorted.map((e) => {
    const qi = queueMap[`${e.date}|${e.commsId}|${e.key}`];
    const stale = !e.timeOut && e.date < todayDate;
    const status = e.timeOut ? "Timed out" : stale ? "No time-out recorded" : "Active";
    const ms = e.timeIn ? (e.timeOut ? new Date(e.timeOut) : now) - new Date(e.timeIn) : NaN;
    return {
      date: e.date, who: e.volunteerId || e.name || e.key,
      volunteer: e.name || "", segment: e.segment || "", role: e.role || "",
      services: (e.services || []).join(" · "),
      comms: e.commsId && e.commsId !== "NONE" ? e.commsId : "",
      queue: qi && qi.total > 1 ? qi.pos : "",
      status, stale,
      segId: e.numberedId || "", accessId: e.accessId || "",
      card: e.accessId ? (e.accessReturned ? "Returned" : "Not returned") : "",
      cardMissing: !!(e.accessId && !e.accessReturned && e.timeOut),
      timeIn: xlsxFmtTime(e.timeIn), timeOut: xlsxFmtTime(e.timeOut),
      duration: stale ? "—" : xlsxFmtDuration(ms),
      completedMs: e.timeOut && ms >= 0 ? ms : 0,
    };
  });

  const dates = [...new Set(rows.map((r) => r.date))];
  const hasQueue = rows.some((r) => r.queue !== "");
  const hasAccess = rows.some((r) => r.accessId !== "");
  const cardsOut = rows.filter((r) => r.card === "Not returned").length;

  const cols = [
    { key: "volunteer", header: "Volunteer", min: 16, max: 28, align: "left" },
    { key: "segment", header: "Segment", min: 12, max: 24, align: "left" },
    { key: "role", header: "Role", min: 14, max: 34, align: "left" },
    { key: "services", header: "Services", min: 10, max: 14, align: "left" },
    { key: "comms", header: "Comms", min: 8, max: 10, align: "center" },
    ...(hasQueue ? [{ key: "queue", header: "Queue #", min: 8, max: 9, align: "center" }] : []),
    { key: "status", header: "Status", min: 12, max: 22, align: "center" },
    { key: "segId", header: "Seg ID", min: 8, max: 9, align: "center" },
    ...(hasAccess ? [{ key: "accessId", header: "Access ID", min: 10, max: 14, align: "center" }, { key: "card", header: "Card", min: 12, max: 14, align: "center" }] : []),
    { key: "timeIn", header: "Time In", min: 10, max: 11, align: "center" },
    { key: "timeOut", header: "Time Out", min: 10, max: 11, align: "center" },
    { key: "duration", header: "Duration", min: 10, max: 11, align: "center" },
  ];
  cols.forEach((c) => {
    const longest = rows.reduce((m, r) => Math.max(m, String(r[c.key]).length), c.header.length);
    c.width = Math.min(c.max, Math.max(c.min, longest + 2));
  });

  const font = (o = {}) => ({ name: "Calibri", size: 10, color: { argb: C.ink }, ...o });
  const fill = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
  const border = { bottom: { style: "thin", color: { argb: C.line } } };
  const wb = new ExcelJSLib.Workbook();
  wb.creator = "Live Production VM";
  wb.created = now;
  const range = dates.length ? `${xlsxFmtDate(dates[dates.length - 1])} – ${xlsxFmtDate(dates[0])}` : "No records";
  const printSetup = (ws, titleRows) => {
    ws.pageSetup = {
      paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.6, header: 0.3, footer: 0.3 },
      printTitlesRow: titleRows,
    };
    ws.headerFooter = { oddFooter: "&LLive Production – Volunteer Logs&RPage &P of &N" };
  };
  const styleHeader = (row) => {
    row.height = 22;
    row.eachCell({ includeEmpty: false }, (cell) => {
      cell.fill = fill(C.header);
      cell.font = font({ bold: true, color: { argb: C.headerText } });
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    });
  };
  const styleStatus = (cell, r) => {
    if (r.status === "Active") { cell.fill = fill(C.activeFill); cell.font = font({ bold: true, color: { argb: C.activeText } }); }
    else if (r.stale) { cell.fill = fill(C.warnFill); cell.font = font({ bold: true, color: { argb: C.warnText } }); }
    else cell.font = font({ color: { argb: C.ink } });
  };
  const styleDataRow = (row, r, idx, dataCols) => {
    row.height = 18;
    const bg = idx % 2 === 0 ? C.white : C.band;
    dataCols.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.fill = fill(bg);
      cell.font = font();
      cell.border = border;
      cell.alignment = { vertical: "middle", horizontal: c.align === "center" ? "center" : "left", wrapText: true };
      if (c.key === "status") styleStatus(cell, r);
      if (c.key === "card" && r.card === "Returned") cell.font = font({ color: { argb: C.activeText } });
      if (c.key === "card" && r.cardMissing) { cell.fill = fill(C.warnFill); cell.font = font({ bold: true, color: { argb: C.warnText } }); }
      if (c.key === "queue" && r.queue > 1) cell.font = font({ bold: true, color: { argb: C.queueText } });
      if (c.key === "duration" && r.stale) cell.font = font({ color: { argb: C.muted } });
      if (["timeIn", "timeOut", "duration", "comms"].includes(c.key)) cell.font = { ...cell.font, name: "Consolas" };
    });
  };

  // ---------- Sheet 1: Summary ----------
  const sum = wb.addWorksheet("Summary", { views: [{ showGridLines: false }] });
  sum.columns = [{ width: 26 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 18 }];
  sum.mergeCells("A1:E1");
  sum.getCell("A1").value = "Live Production – Volunteer Logs";
  sum.getCell("A1").font = font({ size: 18, bold: true });
  sum.getRow(1).height = 30;
  sum.mergeCells("A2:E2");
  sum.getCell("A2").value = `${range}   ·   Generated ${now.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" })}`;
  sum.getCell("A2").font = font({ color: { argb: C.muted } });

  const people = new Set(rows.map((r) => r.who));
  const completedMs = rows.reduce((s, r) => s + r.completedMs, 0);
  const noOut = rows.filter((r) => r.stale).length;
  const kpis = [["Sessions", rows.length], ["Volunteers", people.size], ["Completed hours", (completedMs / 3600000).toFixed(1)], ["No time-out", noOut], ...(hasAccess ? [["Cards outstanding", cardsOut]] : [])];
  kpis.forEach(([label, value], i) => {
    const l = sum.getCell(4, i + 1), v = sum.getCell(5, i + 1);
    l.value = label; l.font = font({ size: 9, color: { argb: C.muted } }); l.fill = fill(C.band);
    v.value = typeof value === "string" ? Number(value) : value;
    v.font = font({ size: 20, bold: true, color: { argb: (i === 3 && noOut) || (i === 4 && cardsOut) ? C.warnText : C.ink } });
    v.fill = fill(C.band); v.numFmt = i === 2 ? "0.0" : "0";
    l.alignment = v.alignment = { horizontal: "left", vertical: "middle", indent: 1 };
  });
  sum.getRow(5).height = 32;

  const table = (startRow, title, firstHeader, data) => {
    sum.getCell(startRow, 1).value = title;
    sum.getCell(startRow, 1).font = font({ size: 12, bold: true });
    const h = sum.getRow(startRow + 1);
    [firstHeader, "Sessions", "Volunteers", "Hours", "No time-out"].forEach((t, i) => { h.getCell(i + 1).value = t; });
    styleHeader(h);
    h.getCell(1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    data.forEach((d, i) => {
      const row = sum.getRow(startRow + 2 + i);
      row.values = [d.label, d.sessions, d.people, d.hours, d.noOut];
      row.height = 18;
      row.eachCell({ includeEmpty: true }, (cell, n) => {
        if (n > 5) return;
        cell.fill = fill(i % 2 === 0 ? C.white : C.band); cell.border = border; cell.font = font();
        cell.alignment = { vertical: "middle", horizontal: n === 1 ? "left" : "center", indent: n === 1 ? 1 : 0 };
      });
      row.getCell(4).numFmt = "0.0";
      if (d.noOut) row.getCell(5).font = font({ bold: true, color: { argb: C.warnText } });
    });
    return startRow + 2 + data.length;
  };
  const agg = (list) => ({
    sessions: list.length, people: new Set(list.map((r) => r.who)).size,
    hours: Number((list.reduce((s, r) => s + r.completedMs, 0) / 3600000).toFixed(1)), noOut: list.filter((r) => r.stale).length,
  });
  let next = table(7, "By date", "Date", dates.map((d) => ({ label: xlsxFmtDate(d), ...agg(rows.filter((r) => r.date === d)) })));
  const segs = [...new Set(rows.map((r) => r.segment || "—"))].sort();
  table(next + 2, "By segment", "Segment", segs.map((s) => ({ label: s, ...agg(rows.filter((r) => (r.segment || "—") === s)) })));
  sum.pageSetup = { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  // ---------- Sheet 2: Logs grouped by date ----------
  const ws = wb.addWorksheet("Logs", { views: [{ state: "frozen", ySplit: 2, showGridLines: false }] });
  ws.columns = cols.map((c) => ({ key: c.key, width: c.width }));
  const lastCol = cols.length;
  ws.mergeCells(1, 1, 1, lastCol);
  ws.getCell(1, 1).value = `Volunteer Logs   ·   ${range}`;
  ws.getCell(1, 1).font = font({ size: 14, bold: true });
  ws.getRow(1).height = 26;
  ws.getCell(1, 1).alignment = { vertical: "middle" };
  const head = ws.getRow(2);
  cols.forEach((c, i) => { head.getCell(i + 1).value = c.header; });
  styleHeader(head);

  dates.forEach((d) => {
    const day = rows.filter((r) => r.date === d);
    const bannerRow = ws.addRow([]);
    ws.mergeCells(bannerRow.number, 1, bannerRow.number, lastCol);
    const b = bannerRow.getCell(1);
    b.value = `${xlsxFmtDate(d)}   ·   ${xlsxPlural(day.length, "session")}   ·   ${xlsxPlural(new Set(day.map((r) => r.who)).size, "volunteer")}`;
    b.font = font({ bold: true, size: 11 });
    b.fill = fill(C.banner);
    b.alignment = { vertical: "middle", indent: 1 };
    bannerRow.height = 22;
    day.forEach((r, i) => {
      const row = ws.addRow(cols.map((c) => r[c.key]));
      styleDataRow(row, r, i, cols);
    });
  });
  printSetup(ws, "1:2");

  // ---------- Sheet 3: Comms History (who used each comms code) ----------
  const byComms = {};
  rows.forEach((r) => {
    if (!r.comms) return;
    const c = (byComms[r.comms] = byComms[r.comms] || { people: {}, segment: "" });
    if (!c.segment && r.segment) c.segment = r.segment;
    const p = (c.people[r.who] = c.people[r.who] || { name: r.volunteer || r.who, count: 0, ms: 0, dates: new Set() });
    p.count++; p.ms += r.completedMs; p.dates.add(r.date);
  });
  const commsCodes = Object.keys(byComms).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (commsCodes.length) {
    const hcols = [
      { header: "Volunteer", width: 28, align: "left" }, { header: "Times used", width: 12, align: "center" },
      { header: "Total hours", width: 12, align: "center" }, { header: "First used", width: 14, align: "center" },
      { header: "Last used", width: 14, align: "center" }, { header: "Dates", width: 46, align: "left" },
    ];
    const hs = wb.addWorksheet("Comms History", { views: [{ state: "frozen", ySplit: 2, showGridLines: false }] });
    hs.columns = hcols.map((c) => ({ width: c.width }));
    hs.mergeCells(1, 1, 1, hcols.length);
    hs.getCell(1, 1).value = `Comms History (who used each comms code)   ·   ${range}`;
    hs.getCell(1, 1).font = font({ size: 14, bold: true });
    hs.getRow(1).height = 26;
    const hh = hs.getRow(2);
    hcols.forEach((c, i) => { hh.getCell(i + 1).value = c.header; });
    styleHeader(hh);
    commsCodes.forEach((code) => {
      const g = byComms[code];
      const list = Object.values(g.people).map((p) => {
        const ds2 = [...p.dates].sort();
        return { ...p, first: ds2[0], last: ds2[ds2.length - 1], dlist: ds2.slice().reverse().map(xlsxFmtDate).join(", ") };
      }).sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
      const br = hs.addRow([]);
      hs.mergeCells(br.number, 1, br.number, hcols.length);
      const b = br.getCell(1);
      b.value = `${code}${g.segment ? "   ·   " + g.segment : ""}   ·   ${xlsxPlural(list.length, "volunteer")}   ·   ${xlsxPlural(list.reduce((s, p) => s + p.count, 0), "use")}`;
      b.font = font({ bold: true, size: 11 }); b.fill = fill(C.banner);
      b.alignment = { vertical: "middle", indent: 1 }; br.height = 22;
      list.forEach((p, i) => {
        const row = hs.addRow([p.name, p.count, Number((p.ms / 3600000).toFixed(1)), xlsxFmtDate(p.first), xlsxFmtDate(p.last), p.dlist]);
        row.height = 18;
        hcols.forEach((c, n) => {
          const cell = row.getCell(n + 1);
          cell.fill = fill(i % 2 === 0 ? C.white : C.band); cell.font = font(); cell.border = border;
          cell.alignment = { vertical: "middle", horizontal: c.align, wrapText: true };
        });
        row.getCell(3).numFmt = "0.0";
      });
    });
    printSetup(hs, "1:2");
  }

  // ---------- Sheet 4: Data (flat, filterable) ----------
  const dcols = [{ key: "date", header: "Date", align: "center", width: 12 }, ...cols];
  const ds = wb.addWorksheet("Data", { views: [{ state: "frozen", ySplit: 1, showGridLines: false }] });
  ds.columns = dcols.map((c) => ({ key: c.key, width: c.width }));
  const dh = ds.getRow(1);
  dcols.forEach((c, i) => { dh.getCell(i + 1).value = c.header; });
  styleHeader(dh);
  rows.forEach((r, i) => styleDataRow(ds.addRow(dcols.map((c) => r[c.key])), r, i, dcols));
  if (rows.length) ds.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1 + rows.length, column: dcols.length } };
  printSetup(ds, "1:1");

  return { workbook: wb, count: rows.length };
}

async function exportLogsXlsx(entries, todayDate) {
  const { workbook, count } = buildLogsWorkbook(ExcelJS, entries, todayDate);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `LiveProd_Logs_${todayDate}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return count;
}

if (typeof module !== "undefined" && module.exports) module.exports = { buildLogsWorkbook };
