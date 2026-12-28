/**
 * Template generator HTML + SVG untuk Laporan Lalu Lintas Angkutan Udara
 * Kantor UPBU Kelas III Tardamu - Sabu (Desain Lampiran 2).
 *
 * Dapat dipanggil langsung oleh render-server.mjs dengan payload JSON dari n8n:
 * { reportDate, prevDate, startDate, prevStartDate, reportTitle, eventLogoDataUri, flightsRows, paxRows }
 */

export function buildReportHtml({
  reportDate,
  prevDate,
  startDate,
  prevStartDate,
  reportTitle,
  eventLogoDataUri = "",
  flightsRows = [],
  paxRows = [],
}) {
  const effStartDate = startDate || reportDate;
  const effPrevStartDate = prevStartDate || prevDate;

  const BULAN_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatIdNumber(n) {
    return Math.round(Number(n) || 0).toLocaleString("id-ID");
  }

  function parseIsoParts(iso) {
    const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
    return { y, m, d };
  }

  function formatDateUpper(iso) {
    const { y, m, d } = parseIsoParts(iso);
    return `${d} ${BULAN_ID[m - 1].toUpperCase()} ${y}`;
  }

  function formatDateTitle(iso) {
    const { y, m, d } = parseIsoParts(iso);
    return `${d} ${BULAN_ID[m - 1]} ${y}`;
  }

  function getPeriodLabels(iso) {
    const { y, m } = parseIsoParts(iso);
    if (m === 12) {
      return { prevLabel: `${y - 1}/${y}`, currLabel: `${y}/${y + 1}` };
    }
    if (m === 1) {
      return { prevLabel: `${y - 2}/${y - 1}`, currLabel: `${y - 1}/${y}` };
    }
    return { prevLabel: `${y - 1}`, currLabel: `${y}` };
  }

  function toAirportCode(raw) {
    const s = String(raw || "").trim();
    if (!s) return "UNK";
    const paren = s.match(/\(([A-Za-z]{3})\)/);
    if (paren) return paren[1].toUpperCase();
    if (/^[A-Za-z]{3}$/.test(s)) return s.toUpperCase();
    const low = s.toLowerCase();
    if (low.includes("kupang") || low.includes("el tari") || low.includes("eltari")) return "KOE";
    if (low.includes("waingapu") || low.includes("umbu")) return "WGP";
    if (low.includes("ende")) return "ENE";
    if (low.includes("rote")) return "RTI";
    if (low.includes("sabu") || low.includes("tardamu")) return "SAU";
    if (low.includes("labuan")) return "LBJ";
    if (low.includes("denpasar") || low.includes("bali")) return "DPS";
    if (low.includes("lombok")) return "LOP";
    if (low.includes("surabaya")) return "SUB";
    if (low.includes("jakarta")) return "CGK";
    return s.toUpperCase().slice(0, 8);
  }

  function calcPct(prev, curr) {
    if (prev > 0) return Math.round(((curr - prev) / prev) * 100);
    if (curr > 0) return 100;
    return 0;
  }

  // Agregat harian (reportDate vs prevDate) dan kumulatif (effStartDate..reportDate vs effPrevStartDate..prevDate)
  const daily = {
    prev: { pswt: { arrival: 0, departure: 0 }, pnp: { arrival: 0, departure: 0 }, bag: { arrival: 0, departure: 0 }, cgo: { arrival: 0, departure: 0 } },
    curr: { pswt: { arrival: 0, departure: 0 }, pnp: { arrival: 0, departure: 0 }, bag: { arrival: 0, departure: 0 }, cgo: { arrival: 0, departure: 0 } },
  };
  const cumul = {
    prev: { pswt: { arrival: 0, departure: 0 }, pnp: { arrival: 0, departure: 0 }, bag: { arrival: 0, departure: 0 }, cgo: { arrival: 0, departure: 0 } },
    curr: { pswt: { arrival: 0, departure: 0 }, pnp: { arrival: 0, departure: 0 }, bag: { arrival: 0, departure: 0 }, cgo: { arrival: 0, departure: 0 } },
  };

  const routeFlightCountCurr = { arrival: {}, departure: {} };
  const routeStatsCurr = { arrival: {}, departure: {} };

  for (const row of flightsRows) {
    const fDate = String(row.flight_date || "").slice(0, 10);
    const dir = row.type === "departure" ? "departure" : "arrival";

    if (fDate === prevDate) daily.prev.pswt[dir] += 1;
    if (fDate === reportDate) daily.curr.pswt[dir] += 1;
    if (fDate >= effPrevStartDate && fDate <= prevDate) cumul.prev.pswt[dir] += 1;
    if (fDate >= effStartDate && fDate <= reportDate) cumul.curr.pswt[dir] += 1;

    if (fDate === reportDate) {
      const rawRemote = dir === "arrival" ? row.origin : row.destination;
      let code = toAirportCode(rawRemote);
      if (code === "SAU" || code === "UNK") {
        code = toAirportCode(dir === "arrival" ? row.destination : row.origin);
      }
      routeFlightCountCurr[dir][code] = (routeFlightCountCurr[dir][code] || 0) + 1;
    }
  }

  for (const row of paxRows) {
    const pDate = String(row.date || "").slice(0, 10);
    const dir = row.flight_type === "departure" ? "departure" : "arrival";
    const pnp = Number(row.pnp || 0);
    const bag = Number(row.baggage_kg || 0);
    const cgo = Number(row.cargo_kg || 0);

    if (pDate === prevDate) {
      daily.prev.pnp[dir] += pnp;
      daily.prev.bag[dir] += bag;
      daily.prev.cgo[dir] += cgo;
    }
    if (pDate === reportDate) {
      daily.curr.pnp[dir] += pnp;
      daily.curr.bag[dir] += bag;
      daily.curr.cgo[dir] += cgo;
    }
    if (pDate >= effPrevStartDate && pDate <= prevDate) {
      cumul.prev.pnp[dir] += pnp;
      cumul.prev.bag[dir] += bag;
      cumul.prev.cgo[dir] += cgo;
    }
    if (pDate >= effStartDate && pDate <= reportDate) {
      cumul.curr.pnp[dir] += pnp;
      cumul.curr.bag[dir] += bag;
      cumul.curr.cgo[dir] += cgo;
    }

    if (pDate === reportDate) {
      const code = toAirportCode(row.city);
      if (!routeStatsCurr[dir][code]) {
        routeStatsCurr[dir][code] = { pnp: 0, bag: 0, cgo: 0 };
      }
      routeStatsCurr[dir][code].pnp += pnp;
      routeStatsCurr[dir][code].bag += bag;
      routeStatsCurr[dir][code].cgo += cgo;
    }
  }

  const { prevLabel, currLabel } = getPeriodLabels(reportDate);

  // Total kumulatif (ARR + DEP) untuk Presentase Pertumbuhan & Grafik
  const sumDir = (bucket, key) => bucket[key].arrival + bucket[key].departure;

  const totPrevPswt = sumDir(cumul.prev, "pswt");
  const totCurrPswt = sumDir(cumul.curr, "pswt");
  const totPrevPnp = sumDir(cumul.prev, "pnp");
  const totCurrPnp = sumDir(cumul.curr, "pnp");
  const totPrevBag = sumDir(cumul.prev, "bag");
  const totCurrBag = sumDir(cumul.curr, "bag");
  const totPrevCgo = sumDir(cumul.prev, "cgo");
  const totCurrCgo = sumDir(cumul.curr, "cgo");

  const pctPswt = calcPct(totPrevPswt, totCurrPswt);
  const pctPnp = calcPct(totPrevPnp, totCurrPnp);
  const pctBag = calcPct(totPrevBag, totCurrBag);
  const pctCgo = calcPct(totPrevCgo, totCurrCgo);

  let arrowUid = 0;
  function renderArrow(pct) {
    arrowUid += 1;
    const uid = arrowUid;
    const isUp = pct >= 0;

    if (isUp) {
      return `
        <svg width="56" height="62" viewBox="0 0 64 72" aria-hidden="true">
          <defs>
            <linearGradient id="gUpBody${uid}" x1="0.2" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stop-color="#86efac"/>
              <stop offset="28%" stop-color="#22c55e"/>
              <stop offset="75%" stop-color="#15803d"/>
              <stop offset="100%" stop-color="#0f5132"/>
            </linearGradient>
            <linearGradient id="gUpHi${uid}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
            </linearGradient>
            <filter id="shUp${uid}" x="-20%" y="-15%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#14532d" flood-opacity="0.32"/>
            </filter>
          </defs>
          <g filter="url(#shUp${uid})">
            <path d="M27.5 8.5 Q32 4 36.5 8.5 L53.5 26.5 Q57.5 31 53.5 35 Q51 37 46.5 36.5 L42 36.5 L42 58 Q42 64 36 64 L28 64 Q22 64 22 58 L22 36.5 L17.5 36.5 Q13 37 10.5 35 Q6.5 31 10.5 26.5 Z"
              fill="url(#gUpBody${uid})" stroke="#14532d" stroke-width="1.2" stroke-linejoin="round"/>
            <path d="M29 11.5 Q32 8.5 35 11.5 L48 25.5 Q49 27 47 27.5 L38.5 27.5 L38.5 55 Q38.5 58 35.5 58 L30 58 Q26 58 26 55 L26 27.5 L17 27.5 Q15 27 16 25.5 Z"
              fill="url(#gUpHi${uid})"/>
          </g>
        </svg>
      `;
    }

    return `
      <svg width="56" height="62" viewBox="0 0 64 72" aria-hidden="true">
        <defs>
          <linearGradient id="gDownBody${uid}" x1="0.2" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stop-color="#ff7a7a"/>
            <stop offset="25%" stop-color="#ef2323"/>
            <stop offset="75%" stop-color="#b91c1c"/>
            <stop offset="100%" stop-color="#7f1d1d"/>
          </linearGradient>
          <linearGradient id="gDownHi${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.58"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </linearGradient>
          <filter id="shDown${uid}" x="-20%" y="-15%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#7f1d1d" flood-opacity="0.35"/>
          </filter>
        </defs>
        <g filter="url(#shDown${uid})">
          <path d="M28 8 L36 8 Q42 8 42 14 L42 35.5 L46.5 35.5 Q51 35 53.5 37 Q57.5 41 53.5 45.5 L36.5 63.5 Q32 68 27.5 63.5 L10.5 45.5 Q6.5 41 10.5 37 Q13 35 17.5 35.5 L22 35.5 L22 14 Q22 8 28 8 Z"
            fill="url(#gDownBody${uid})" stroke="#7f1d1d" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M29 11 L35 11 Q38.5 11 38.5 14.5 L38.5 39 L45.5 39 Q48 39 46.5 41.5 L34.5 54 Q32 56.5 29.5 54 L17.5 41.5 Q16 39 18.5 39 L25.5 39 L25.5 14.5 Q25.5 11 29 11 Z"
            fill="url(#gDownHi${uid})"/>
        </g>
      </svg>
    `;
  }

  function renderGrowthItem(label, pct) {
    const isUp = pct >= 0;
    const color = isUp ? "#15803d" : "#dc2626";
    const displayPct = `${Math.abs(pct)}%`;
    return `
      <div class="growth-item">
        <div class="growth-label">${escapeHtml(label)}</div>
        <div class="growth-metric">
          <span class="growth-pct" style="color:${color}">${displayPct}</span>
          ${renderArrow(pct)}
        </div>
      </div>
    `;
  }

  function buildRouteLines(dir) {
    const codes = Array.from(new Set([
      ...Object.keys(routeFlightCountCurr[dir]),
      ...Object.keys(routeStatsCurr[dir]),
    ]));
    if (codes.length === 0) {
      return '<div class="rincian-empty">-</div>';
    }
    return codes
      .map((code, idx) => {
        const fl = routeFlightCountCurr[dir][code] || 0;
        const st = routeStatsCurr[dir][code] || { pnp: 0, bag: 0, cgo: 0 };
        const routeStr = dir === "arrival" ? `${code}-SAU` : `SAU-${code}`;
        return `<div class="rincian-line">${idx + 1}. ${escapeHtml(routeStr)} : <i>${fl} Flight, ${formatIdNumber(st.pnp)} Pax, ${formatIdNumber(st.bag)} Kg Bags, ${formatIdNumber(st.cgo)} Kg Cargo</i></div>`;
      })
      .join("\n");
  }

  function renderBarChartSvg(title, prevVal, currVal) {
    const maxVal = Math.max(prevVal, currVal, 0);
    let step = 1;
    if (maxVal > 0) {
      const rough = maxVal / 4;
      const mag = Math.pow(10, Math.floor(Math.log10(rough)));
      const norm = rough / mag;
      let nice = 1;
      if (norm > 5) nice = 10;
      else if (norm > 2) nice = 5;
      else if (norm > 1) nice = 2;
      step = nice * mag;
    } else {
      step = 20;
    }
    const yMax = maxVal === 0 ? 100 : Math.ceil(maxVal / step) * step;
    const ticks = 5;
    const chartLeft = 36;
    const chartRight = 258;
    const chartTop = 18;
    const chartBottom = 188;
    const chartH = chartBottom - chartTop;
    const chartW = chartRight - chartLeft;

    let gridSvg = "";
    for (let i = 0; i <= ticks; i++) {
      const v = (yMax / ticks) * i;
      const y = chartBottom - (v / yMax) * chartH;
      const label = Math.round(v).toLocaleString("id-ID");
      gridSvg += `
        <line x1="${chartLeft}" y1="${y}" x2="${chartRight}" y2="${y}" stroke="#e5e7eb" stroke-width="1"/>
        <text x="${chartLeft - 6}" y="${y + 3}" text-anchor="end" font-size="9" fill="#4b5563">${label}</text>
      `;
    }

    const barW = 78;
    const x1 = chartLeft + 22;
    const x2 = chartLeft + chartW - 22 - barW;

    const h1 = yMax > 0 ? (prevVal / yMax) * chartH : 0;
    const h2 = yMax > 0 ? (currVal / yMax) * chartH : 0;
    const y1 = chartBottom - h1;
    const y2 = chartBottom - h2;

    const drawBar = (x, y, h, val, fill, textColor) => {
      if (h <= 0) return "";
      const r = Math.min(8, h / 2);
      const path = `M ${x} ${chartBottom} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} L ${x + barW - r} ${y} Q ${x + barW} ${y} ${x + barW} ${y + r} L ${x + barW} ${chartBottom} Z`;
      const labelInside = h >= 22;
      const ty = labelInside ? y + 16 : y - 5;
      const tFill = labelInside ? textColor : "#111827";
      return `
        <path d="${path}" fill="${fill}"/>
        <text x="${x + barW / 2}" y="${ty}" text-anchor="middle" font-size="10" font-weight="700" fill="${tFill}">${formatIdNumber(val)}</text>
      `;
    };

    return `
      <div class="chart-card">
        <div class="chart-title">${escapeHtml(title)}</div>
        <div class="chart-legend">
          <span class="leg-item"><span class="dot" style="background:#0810a8"></span>${escapeHtml(prevLabel)}</span>
          <span class="leg-item"><span class="dot" style="background:#ffd51c"></span>${escapeHtml(currLabel)}</span>
        </div>
        <svg viewBox="0 0 270 212" width="100%" height="212">
          ${gridSvg}
          ${drawBar(x1, y1, h1, prevVal, "#0810a8", "#ffffff")}
          ${drawBar(x2, y2, h2, currVal, "#ffd51c", "#111827")}
          <text x="${x1 + barW / 2}" y="${chartBottom + 15}" text-anchor="middle" font-size="10" fill="#111827">${escapeHtml(prevLabel)}</text>
          <text x="${x2 + barW / 2}" y="${chartBottom + 15}" text-anchor="middle" font-size="10" fill="#111827">${escapeHtml(currLabel)}</text>
        </svg>
      </div>
    `;
  }

  function renderTable(bucket) {
    return `
      <table class="data-table">
        <thead>
          <tr class="tr-blue">
            <th style="width:24%">Tahun</th>
            <th colspan="2">${escapeHtml(prevLabel)}</th>
            <th colspan="2">${escapeHtml(currLabel)}</th>
          </tr>
          <tr class="tr-yellow">
            <th>Uraian</th>
            <th>ARR</th>
            <th>DEP</th>
            <th>ARR</th>
            <th>DEP</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="td-label">Pesawat</td>
            <td>${formatIdNumber(bucket.prev.pswt.arrival)}</td>
            <td>${formatIdNumber(bucket.prev.pswt.departure)}</td>
            <td>${formatIdNumber(bucket.curr.pswt.arrival)}</td>
            <td>${formatIdNumber(bucket.curr.pswt.departure)}</td>
          </tr>
          <tr>
            <td class="td-label">Penumpang</td>
            <td>${formatIdNumber(bucket.prev.pnp.arrival)}</td>
            <td>${formatIdNumber(bucket.prev.pnp.departure)}</td>
            <td>${formatIdNumber(bucket.curr.pnp.arrival)}</td>
            <td>${formatIdNumber(bucket.curr.pnp.departure)}</td>
          </tr>
          <tr>
            <td class="td-label">Bagasi (Kg)</td>
            <td>${formatIdNumber(bucket.prev.bag.arrival)}</td>
            <td>${formatIdNumber(bucket.prev.bag.departure)}</td>
            <td>${formatIdNumber(bucket.curr.bag.arrival)}</td>
            <td>${formatIdNumber(bucket.curr.bag.departure)}</td>
          </tr>
          <tr>
            <td class="td-label">Kargo (Kg)</td>
            <td>${formatIdNumber(bucket.prev.cgo.arrival)}</td>
            <td>${formatIdNumber(bucket.prev.cgo.departure)}</td>
            <td>${formatIdNumber(bucket.curr.cgo.arrival)}</td>
            <td>${formatIdNumber(bucket.curr.cgo.departure)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  const eventLogoHtml = eventLogoDataUri
    ? `<img class="event-logo" src="${eventLogoDataUri}" alt="Event Logo" />`
    : "";

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    background: #ffffff;
    color: #111827;
  }
  .report-page {
    position: relative;
    width: 900px;
    background: #ffffff;
    padding: 22px 46px 28px 46px;
    overflow: hidden;
  }
  .bg-ribbon-tl {
    position: absolute;
    top: -10px;
    left: -10px;
    width: 380px;
    height: 150px;
    pointer-events: none;
    z-index: 0;
  }
  .bg-ribbon-br {
    position: absolute;
    bottom: -10px;
    right: -10px;
    width: 380px;
    height: 180px;
    pointer-events: none;
    z-index: 0;
  }
  .content {
    position: relative;
    z-index: 1;
  }
  .top-logos {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    min-height: 52px;
  }
  .left-logos {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .logo-kemenhub {
    height: 44px;
    width: auto;
    object-fit: contain;
  }
  .logo-sau {
    height: 36px;
    width: auto;
    object-fit: contain;
  }
  .event-logo {
    height: 68px;
    width: auto;
    max-width: 180px;
    object-fit: contain;
  }
  .main-title-block {
    text-align: center;
    margin-top: 2px;
  }
  .main-title {
    font-size: 25px;
    font-weight: 800;
    letter-spacing: 0.3px;
    line-height: 1.2;
    color: #0f172a;
  }
  .sub-header-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1.5px solid #9ca3af;
    border-bottom: 1.5px solid #9ca3af;
    padding: 6px 2px;
    margin: 12px 0 14px 0;
    font-size: 13.5px;
    color: #1f2937;
  }
  .section-heading {
    font-size: 17px;
    font-weight: 700;
    margin: 10px 0 8px 0;
    color: #0f172a;
  }
  .data-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    background: #ffffff;
  }
  .data-table th, .data-table td {
    border: 1px solid #d1d5db;
    padding: 7px 10px;
    text-align: center;
  }
  .data-table .tr-blue th {
    background: #0810a8;
    color: #ffffff;
    font-weight: 700;
    font-size: 15px;
  }
  .data-table .tr-yellow th {
    background: #ffd51c;
    color: #111827;
    font-weight: 700;
    font-size: 14px;
  }
  .data-table .td-label {
    text-align: left;
    padding-left: 16px;
    font-weight: 500;
  }
  .pill-badge {
    display: inline-block;
    background: #0810a8;
    color: #ffffff;
    font-weight: 700;
    font-size: 13px;
    padding: 5px 18px;
    border-radius: 999px;
    margin: 14px 0 8px 0;
    letter-spacing: 0.3px;
  }
  .rincian-sub {
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 4px;
  }
  .rincian-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    font-size: 12.5px;
    line-height: 1.5;
  }
  .rincian-col-title {
    font-weight: 700;
    margin-bottom: 2px;
  }
  .rincian-line {
    color: #111827;
  }
  .rincian-catatan {
    margin-top: 8px;
    font-size: 12.5px;
  }
  .growth-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin: 4px 0 12px 0;
  }
  .growth-item {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .growth-label {
    align-self: flex-start;
    padding-left: 10px;
    font-size: 13.5px;
    font-weight: 700;
    margin-bottom: 4px;
  }
  .growth-metric {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .growth-pct {
    font-size: 16px;
    font-weight: 800;
  }
  .banner-grafik {
    background: #0810a8;
    color: #ffffff;
    text-align: center;
    font-weight: 700;
    font-size: 16px;
    padding: 8px 16px;
    border-radius: 999px;
    margin: 14px 0 14px 0;
    letter-spacing: 0.4px;
  }
  .charts-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
  .chart-card {
    text-align: center;
  }
  .chart-title {
    font-size: 13px;
    font-weight: 800;
    margin-bottom: 4px;
  }
  .chart-legend {
    display: flex;
    justify-content: center;
    gap: 12px;
    font-size: 11px;
    margin-bottom: 2px;
  }
  .leg-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  }
  .bottom-note {
    margin-top: 8px;
    font-size: 13.5px;
    color: #111827;
  }
  .footer {
    text-align: center;
    margin-top: 22px;
    font-size: 14px;
    font-weight: 700;
    color: #111827;
  }
</style>
</head>
<body>
  <div class="report-page">
    <!-- Decorative Top-Left Ribbon -->
    <svg class="bg-ribbon-tl" viewBox="0 0 380 150" preserveAspectRatio="none">
      <path d="M-20 75 Q 110 55 240 -15 L 270 -15 Q 130 70 -20 92 Z" fill="#1e3a8a" opacity="0.16"/>
      <path d="M-20 92 Q 130 70 270 -15 L 295 -15 Q 145 80 -20 105 Z" fill="#b91c1c" opacity="0.18"/>
      <path d="M-20 105 Q 145 80 295 -15 L 330 -15 Q 160 95 -20 120 Z" fill="#d97706" opacity="0.12"/>
    </svg>
    <!-- Decorative Bottom-Right Ribbon -->
    <svg class="bg-ribbon-br" viewBox="0 0 380 180" preserveAspectRatio="none">
      <path d="M 80 190 Q 220 125 390 15 L 390 45 Q 235 145 110 190 Z" fill="#b91c1c" opacity="0.18"/>
      <path d="M 110 190 Q 235 145 390 45 L 390 80 Q 250 165 145 190 Z" fill="#3b82f6" opacity="0.18"/>
      <path d="M 145 190 Q 250 165 390 80 L 390 125 Q 280 180 185 190 Z" fill="#15803d" opacity="0.22"/>
    </svg>

    <div class="content">
      <div class="top-logos">
        <div class="left-logos">
          <img class="logo-kemenhub" src="{{KEMENHUB_LOGO_DATA_URI}}" alt="Kemenhub" />
          <img class="logo-sau" src="{{SAU_LOGO_DATA_URI}}" alt="SAU" />
        </div>
        ${eventLogoHtml}
      </div>

      <div class="main-title-block">
        <div class="main-title">LAPORAN LALU LINTAS ANGKUTAN UDARA</div>
        <div class="main-title">${escapeHtml(String(reportTitle || "").toUpperCase())}</div>
      </div>

      <div class="sub-header-bar">
        <span>Kantor UPBU Kelas III Tardamu - Sabu</span>
        <span>${escapeHtml(formatDateTitle(reportDate))}</span>
      </div>

      <div class="section-heading">Penerbangan ${escapeHtml(formatDateTitle(reportDate))}</div>
      ${renderTable(daily)}

      <div class="pill-badge">RINCIAN PENERBANGAN</div>
      <div class="rincian-sub">Penerbangan ${escapeHtml(formatDateTitle(reportDate))}</div>
      <div class="rincian-grid">
        <div>
          <div class="rincian-col-title">Kedatangan</div>
          ${buildRouteLines("arrival")}
        </div>
        <div>
          <div class="rincian-col-title">Keberangkatan</div>
          ${buildRouteLines("departure")}
        </div>
      </div>
      <div class="rincian-catatan">
        <div><b>Catatan</b></div>
        <div>-</div>
      </div>

      <div class="section-heading">Pertumbuhan Hingga ${escapeHtml(formatDateTitle(reportDate))}</div>
      ${renderTable(cumul)}

      <div class="pill-badge">PRESENTASE PERTUMBUHAN</div>
      <div class="growth-grid">
        ${renderGrowthItem("Pesawat", pctPswt)}
        ${renderGrowthItem("Penumpang", pctPnp)}
        ${renderGrowthItem("Bagasi", pctBag)}
        ${renderGrowthItem("Kargo", pctCgo)}
      </div>

      <div class="banner-grafik">GRAFIK PERTUMBUHAN HINGGA ${escapeHtml(formatDateUpper(reportDate))}</div>
      <div class="charts-grid">
        ${renderBarChartSvg("PESAWAT", totPrevPswt, totCurrPswt)}
        ${renderBarChartSvg("PENUMPANG", totPrevPnp, totCurrPnp)}
        ${renderBarChartSvg("KARGO", totPrevCgo, totCurrCgo)}
      </div>

      <div class="bottom-note">Catatan : -</div>

      <div class="footer">UPBU TARDAMU-SABU | @tardamuairport</div>
    </div>
  </div>
</body>
</html>`;
}
