import {
  formatBps,
  formatPct,
  normalizeDocument,
  pctToBps,
  validateTrack,
} from "./schema.js";

export const DISCLAIMER_TITLE =
  "Informational Template Only (Not Legal Advice)";

export const DISCLAIMER_TEXT =
  "This split sheet is an informational studio documentation template intended to record agreed songwriting, publishing, and master-recording percentages after a recording session. It is not legal advice and does not create an attorney-client relationship. For formal publishing contracts, label agreements, or multi-party buyouts, consult a qualified music or entertainment attorney in your jurisdiction.";

/**
 * Escape HTML special characters safely.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * RFC-4180 CSV field escaping.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeCsvField(value) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function effectiveTrackMeta(doc, track) {
  return {
    workTitle: track.workTitle || "Untitled Work",
    releaseTitle: doc.releaseTitle || track.workTitle || "Untitled Release",
    artistName: doc.artistName || "",
    recordingDates: track.recordingDates || doc.recordingDates || "",
    recordingStudio: track.recordingStudio || doc.recordingStudio || "",
    isrc: track.isrc || "",
    iswc: track.iswc || "",
    governingNote: doc.governingNote || "",
    producerPointsNote: track.producerPointsNote || doc.producerPointsNote || "",
  };
}

function renderTrackSheetHtml(doc, track, trackIndex, totalTracks) {
  const meta = effectiveTrackMeta(doc, track);
  const report = validateTrack(track, trackIndex);
  const compositionRows = track.contributors.map((c) => {
    const name = c.legalName || "(Legal name required)";
    const artist = c.artistName || "-";
    const pro = c.pro || "Other / None";
    const ipi = c.ipiNumber || "-";
    const publisher = c.publisherName || "-";
    return `<tr>
      <td><strong>${escapeHtml(name)}</strong></td>
      <td>${escapeHtml(artist)}</td>
      <td>${escapeHtml(c.role)}</td>
      <td>${escapeHtml(pro)}</td>
      <td class="sheet-mono">${escapeHtml(ipi)}</td>
      <td>${escapeHtml(publisher)}</td>
      <td class="sheet-num">${escapeHtml(formatPct(c.writerSharePct))}</td>
      <td class="sheet-num">${escapeHtml(formatPct(c.publishingSharePct))}</td>
    </tr>`;
  });

  const masterRows = track.contributors.map((c) => {
    const name = c.legalName || c.artistName || "(Legal name / entity required)";
    const artistRole = c.artistName
      ? `${c.artistName} (${c.role})`
      : c.role;
    const email = c.email || "-";
    return `<tr>
      <td><strong>${escapeHtml(name)}</strong></td>
      <td>${escapeHtml(artistRole)}</td>
      <td class="sheet-mono">${escapeHtml(email)}</td>
      <td class="sheet-num">${escapeHtml(formatPct(c.masterSharePct))}</td>
    </tr>`;
  });

  const signatureBlocks = track.contributors.map((c, idx) => {
    const legal = c.legalName || `Contributor ${idx + 1}`;
    const roleSummary = `Writer ${formatPct(c.writerSharePct)} | Pub ${formatPct(c.publishingSharePct)} | Master ${formatPct(c.masterSharePct)}`;
    return `<div class="sheet-sig-card">
      <div class="sheet-sig-line"></div>
      <div class="sheet-sig-meta">
        <span class="sheet-sig-label">Signature</span>
        <span class="sheet-sig-date">Date: __________________</span>
      </div>
      <div class="sheet-sig-name">${escapeHtml(legal)}${c.artistName && c.artistName !== c.legalName ? ` (${escapeHtml(c.artistName)})` : ""}</div>
      <div class="sheet-sig-shares">${escapeHtml(c.role)} | ${escapeHtml(roleSummary)}</div>
    </div>`;
  });

  const trackCounter =
    totalTracks > 1 ? `Track ${trackIndex + 1} of ${totalTracks}` : "Single Work";

  const writerTotalClass = report.pools.writer.valid ? "sheet-ok" : "sheet-warn";
  const pubTotalClass = report.pools.publishing.valid ? "sheet-ok" : "sheet-warn";
  const masterTotalClass = report.pools.master.valid ? "sheet-ok" : "sheet-warn";

  return `<article class="sheet-page" data-track-index="${trackIndex}">
  <header class="sheet-header">
    <div>
      <div class="sheet-kicker">STUDIO SPLIT SHEET AGREEMENT SUMMARY (${escapeHtml(trackCounter)})</div>
      <h2 class="sheet-title">${escapeHtml(meta.workTitle)}</h2>
      <div class="sheet-subtitle">${meta.artistName ? `${escapeHtml(meta.artistName)} / ` : ""}${escapeHtml(meta.releaseTitle)}</div>
    </div>
    <div class="sheet-meta-box">
      <div><strong>ISRC:</strong> <span class="sheet-mono">${escapeHtml(meta.isrc || "Not assigned")}</span></div>
      <div><strong>ISWC:</strong> <span class="sheet-mono">${escapeHtml(meta.iswc || "Not assigned")}</span></div>
      <div><strong>Dates:</strong> ${escapeHtml(meta.recordingDates || "Not specified")}</div>
      <div><strong>Studio:</strong> ${escapeHtml(meta.recordingStudio || "Not specified")}</div>
    </div>
  </header>

  ${meta.governingNote ? `<div class="sheet-note-strip"><strong>Jurisdiction / Governing Note:</strong> ${escapeHtml(meta.governingNote)}</div>` : ""}

  <section class="sheet-section">
    <h3>1. Composition Ownership (Writer's Share &amp; Publishing Share)</h3>
    <p class="sheet-caption">Applies to the underlying musical composition and lyrics (registered with PROs such as KODA, STIM, PRS, ASCAP, BMI, GEMA, SOCAN). Both pools must sum to 100.00%.</p>
    <table class="sheet-table">
      <thead>
        <tr>
          <th>Legal Name</th>
          <th>Artist Name</th>
          <th>Role</th>
          <th>PRO</th>
          <th>IPI / CAE</th>
          <th>Publisher</th>
          <th class="sheet-num">Writer %</th>
          <th class="sheet-num">Publishing %</th>
        </tr>
      </thead>
      <tbody>
        ${compositionRows.join("\n        ")}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="6"><strong>Total Composition Shares</strong>${track.mirrorPublishing ? " (Publishing mirrors Writer's Share)" : ""}</td>
          <td class="sheet-num ${writerTotalClass}"><strong>${escapeHtml(formatBps(report.pools.writer.totalBps))}</strong></td>
          <td class="sheet-num ${pubTotalClass}"><strong>${escapeHtml(formatBps(report.pools.publishing.totalBps))}</strong></td>
        </tr>
      </tfoot>
    </table>
  </section>

  <section class="sheet-section">
    <h3>2. Sound Recording / Master Rights Ownership</h3>
    <p class="sheet-caption">Applies to ownership of the recorded audio master (distributed to streaming platforms, vinyl, cassette, and sync licensing). Strictly separate from songwriting equity.</p>
    <table class="sheet-table">
      <thead>
        <tr>
          <th>Legal Name / Rights Holder</th>
          <th>Artist / Role</th>
          <th>Email (Local Archive Only)</th>
          <th class="sheet-num">Master %</th>
        </tr>
      </thead>
      <tbody>
        ${masterRows.join("\n        ")}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="3"><strong>Total Master Recording Ownership</strong></td>
          <td class="sheet-num ${masterTotalClass}"><strong>${escapeHtml(formatBps(report.pools.master.totalBps))}</strong></td>
        </tr>
      </tfoot>
    </table>
  </section>

  <section class="sheet-section">
    <h3>3. Producer Royalty / Points Addendum (Separate from Composition Equity)</h3>
    <div class="sheet-addendum">${meta.producerPointsNote ? escapeHtml(meta.producerPointsNote).replace(/\n/g, "<br>") : "None specified. Any producer royalty points or studio fees are handled separately from songwriting and publishing splits unless explicitly listed in Section 1."}</div>
  </section>

  <section class="sheet-section">
    <h3>4. Contributor Acknowledgements &amp; Signatures</h3>
    <p class="sheet-caption">By signing below, each contributor confirms that the composition (Writer and Publishing) and master-recording percentages recorded above accurately reflect their agreed contributions to this work.</p>
    <div class="sheet-sig-grid">
      ${signatureBlocks.join("\n      ")}
    </div>
  </section>

  <footer class="sheet-disclaimer">
    <strong>${escapeHtml(DISCLAIMER_TITLE)}:</strong> ${escapeHtml(DISCLAIMER_TEXT)}
  </footer>
</article>`;
}

const STANDALONE_PRINT_CSS = `
  @page { size: auto; margin: 14mm; }
  * { box-sizing: border-box; border-radius: 0; }
  body { margin: 0; padding: 16px; background: #ffffff; color: #000000; font-family: "IBM Plex Mono", "Courier New", monospace; font-size: 11px; line-height: 1.45; }
  .sheet-page { max-width: 820px; margin: 0 auto 24px; padding: 20px; border: 1px solid #000000; background: #ffffff; page-break-after: always; break-after: page; }
  .sheet-page:last-child { page-break-after: auto; break-after: auto; }
  .sheet-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 12px; border-bottom: 1px solid #000000; margin-bottom: 12px; }
  .sheet-kicker { font-size: 9px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #333333; margin-bottom: 4px; }
  .sheet-title { margin: 0 0 4px; font-family: "Hanken Grotesk", Helvetica, Arial, sans-serif; font-size: 20px; font-weight: 600; color: #000000; }
  .sheet-subtitle { font-size: 12px; color: #333333; }
  .sheet-meta-box { font-size: 10px; text-align: right; min-width: 210px; }
  .sheet-note-strip { padding: 6px 8px; border: 1px dashed #666666; margin-bottom: 12px; font-size: 10px; }
  .sheet-section { margin-top: 14px; }
  .sheet-section h3 { margin: 0 0 4px; font-family: "Hanken Grotesk", Helvetica, Arial, sans-serif; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px dashed #666666; padding-bottom: 3px; }
  .sheet-caption { margin: 0 0 6px; font-size: 9.5px; color: #444444; }
  .sheet-table { width: 100%; border-collapse: collapse; font-size: 10px; }
  .sheet-table th, .sheet-table td { border: 1px solid #000000; padding: 4px 6px; text-align: left; vertical-align: top; }
  .sheet-table th { background: #f2f2f2; font-weight: 600; text-transform: uppercase; font-size: 9px; letter-spacing: 0.05em; }
  .sheet-table tfoot td { background: #fafafa; }
  .sheet-num { text-align: right !important; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .sheet-mono { font-family: "IBM Plex Mono", "Courier New", monospace; }
  .sheet-ok { color: #000000; }
  .sheet-warn { color: #b42318; }
  .sheet-addendum { border: 1px dashed #666666; padding: 8px 10px; font-size: 10.5px; }
  .sheet-sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; margin-top: 10px; }
  .sheet-sig-card { break-inside: avoid; page-break-inside: avoid; }
  .sheet-sig-line { height: 26px; border-bottom: 1px solid #000000; }
  .sheet-sig-meta { display: flex; justify-content: space-between; font-size: 9px; color: #333333; margin-top: 3px; }
  .sheet-sig-name { font-weight: 600; font-size: 10.5px; margin-top: 2px; }
  .sheet-sig-shares { font-size: 9px; color: #444444; }
  .sheet-disclaimer { margin-top: 14px; padding-top: 8px; border-top: 1px dashed #666666; font-size: 9px; color: #333333; }
  @media print { body { padding: 0; } .sheet-page { border: 0; padding: 0; margin: 0; max-width: none; } }
`;

/**
 * Render an ink-friendly, A4/US-Letter black-and-white studio split sheet HTML document.
 * @param {any} docInput
 * @param {{ standalone?: boolean, trackIndex?: number|null }} [options={}]
 * @returns {string}
 */
export function renderPrintableSplitSheetHtml(docInput, options = {}) {
  const doc = normalizeDocument(docInput);
  const standalone = Boolean(options.standalone);
  const hasSpecificTrack =
    Number.isInteger(options.trackIndex) &&
    options.trackIndex >= 0 &&
    options.trackIndex < doc.tracks.length;

  const pages = hasSpecificTrack
    ? [renderTrackSheetHtml(doc, doc.tracks[options.trackIndex], options.trackIndex, doc.tracks.length)]
    : doc.tracks.map((track, idx) =>
        renderTrackSheetHtml(doc, track, idx, doc.tracks.length)
      );

  const innerHtml = `<div class="split-sheet-doc">\n${pages.join("\n")}\n</div>`;
  if (!standalone) return innerHtml;

  const title = doc.releaseTitle || doc.tracks[0]?.workTitle || "Studio Split Sheet";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | Split Sheet</title>
<style>${STANDALONE_PRINT_CSS}</style>
</head>
<body>
${innerHtml}
</body>
</html>\n`;
}

/**
 * Map a split-sheet contributor role to a `@tapetown-audio/release-credits` CreditRoleId.
 * Returns null for non-credit roles such as "Label / Investor".
 * @param {string} role
 * @returns {"producer"|"musician"|null}
 */
function mapRoleToReleaseCreditsRole(role) {
  if (role === "Label / Investor") return null;
  if (role === "Producer") return "producer";
  return "musician";
}

function buildContributorDisplayName(contributor) {
  return contributor.artistName || contributor.legalName || "";
}

function buildRoleInstrumentLabel(contributor) {
  const tags = [];
  if (contributor.role && contributor.role !== "Producer") {
    tags.push(contributor.role);
  }
  if (pctToBps(contributor.writerSharePct) > 0 && !tags.includes("Songwriter") && !tags.includes("Composer") && !tags.includes("Lyricist")) {
    tags.push("Songwriter");
  }
  return tags.join(", ");
}

/**
 * Export a JSON handoff payload directly compatible with `@tapetown-audio/release-credits`
 * (`credits.tapetownstudio.com`), mapping writers, performers, producers, ISRC, and
 * recording studio metadata.
 * @param {any} docInput
 * @returns {object}
 */
export function toReleaseCreditsJson(docInput) {
  const doc = normalizeDocument(docInput);
  const trackCount = doc.tracks.length;
  const releaseType = trackCount <= 1 ? "Single" : trackCount <= 6 ? "EP" : "Album";

  const studioName = doc.recordingStudio || doc.tracks[0]?.recordingStudio || "";
  const isTapetown = /tapetown/i.test(studioName);

  // Detect label from any contributor with role "Label / Investor"
  let labelName = "";
  for (const track of doc.tracks) {
    const labelEntry = track.contributors.find((c) => c.role === "Label / Investor");
    if (labelEntry) {
      labelName = labelEntry.legalName || labelEntry.artistName || "";
      if (labelName) break;
    }
  }

  // Build deduplicated release-level credits
  const seenCreditKeys = new Set();
  const credits = [];

  for (const track of doc.tracks) {
    for (const c of track.contributors) {
      const mappedRole = mapRoleToReleaseCreditsRole(c.role);
      if (!mappedRole) continue;
      const displayName = buildContributorDisplayName(c);
      if (!displayName) continue;

      const key = `${mappedRole}:${displayName.toLowerCase()}`;
      if (seenCreditKeys.has(key)) continue;
      seenCreditKeys.add(key);

      const alias =
        c.legalName && c.artistName && c.legalName !== c.artistName
          ? c.legalName
          : "";

      credits.push({
        role: mappedRole,
        name: displayName,
        alias,
        instrument: mappedRole === "musician" ? buildRoleInstrumentLabel(c) : "",
        url: "",
        sameAs: [],
      });
    }
  }

  const tracks = doc.tracks.map((track, idx) => {
    const writers = track.contributors
      .filter((c) => pctToBps(c.writerSharePct) > 0)
      .map((c) => `${c.legalName || c.artistName} (${formatPct(c.writerSharePct)})`);
    const noteParts = [];
    if (track.iswc) noteParts.push(`ISWC: ${track.iswc}`);
    if (writers.length > 0) noteParts.push(`Writers: ${writers.join(", ")}`);
    const prodNote = track.producerPointsNote || doc.producerPointsNote;
    if (prodNote) noteParts.push(`Producer note: ${prodNote}`);

    return {
      position: idx + 1,
      title: track.workTitle || `Track ${idx + 1}`,
      duration: "",
      isrc: track.isrc || "",
      note: noteParts.join(" | "),
      credits: [],
    };
  });

  return {
    format: "tapetown-release-credits",
    schemaVersion: "1.0.0",
    source: "tapetown-split-sheet",
    release: {
      artistName: doc.artistName || "",
      artistUrl: "",
      artistSameAs: [],
      releaseTitle: doc.releaseTitle || doc.tracks[0]?.workTitle || "",
      releaseType,
      releaseDate: "",
      releaseUrl: "",
      catalogNumber: "",
      upc: "",
      label: {
        name: labelName,
        url: "",
      },
      studio: {
        name: studioName,
        city: isTapetown ? "Aarhus" : "",
        country: isTapetown ? "Denmark" : "",
        url: isTapetown ? "https://www.tapetownstudio.com/" : "",
        sameAs: isTapetown
          ? [
              "https://musicbrainz.org/place/3ca874cb-f20a-45b9-a1b9-62f84a5beb29",
              "https://www.wikidata.org/wiki/Q141609879",
              "https://www.discogs.com/label/1115952-Tapetown-Studio",
            ]
          : [],
      },
      credits,
      tracks,
    },
  };
}

/**
 * Format the `@tapetown-audio/release-credits` handoff payload as pretty JSON.
 * @param {any} docInput
 * @returns {string}
 */
export function formatReleaseCreditsJson(docInput) {
  return JSON.stringify(toReleaseCreditsJson(docInput), null, 2) + "\n";
}

/**
 * Generate a clean plain-text archive/email summary ready for `SESSION_SPLITS.txt`.
 * @param {any} docInput
 * @returns {string}
 */
export function toPlainTextSummary(docInput) {
  const doc = normalizeDocument(docInput);
  const lines = [];

  lines.push("STUDIO SPLIT SHEET SUMMARY");
  lines.push("==========================");
  if (doc.artistName) lines.push(`Artist / Band:     ${doc.artistName}`);
  if (doc.releaseTitle) lines.push(`Release Title:     ${doc.releaseTitle}`);
  if (doc.recordingDates) lines.push(`Recording Dates:   ${doc.recordingDates}`);
  if (doc.recordingStudio) lines.push(`Recording Studio:  ${doc.recordingStudio}`);
  if (doc.governingNote) lines.push(`Governing Note:    ${doc.governingNote}`);
  lines.push(`Tracks Included:   ${doc.tracks.length}`);
  lines.push("");

  doc.tracks.forEach((track, idx) => {
    const meta = effectiveTrackMeta(doc, track);
    const report = validateTrack(track, idx);

    lines.push(`TRACK ${idx + 1}: ${meta.workTitle}`);
    lines.push("----------------------------------------------------------");
    if (meta.isrc) lines.push(`ISRC:              ${meta.isrc}`);
    if (meta.iswc) lines.push(`ISWC:              ${meta.iswc}`);
    if (track.recordingDates && track.recordingDates !== doc.recordingDates) {
      lines.push(`Recording Dates:   ${track.recordingDates}`);
    }
    if (track.recordingStudio && track.recordingStudio !== doc.recordingStudio) {
      lines.push(`Recording Studio:  ${track.recordingStudio}`);
    }
    lines.push("");
    lines.push("Contributors:");
    track.contributors.forEach((c, cIdx) => {
      const displayName = c.legalName || c.artistName || `Contributor ${cIdx + 1}`;
      const aka = c.artistName && c.legalName && c.artistName !== c.legalName ? ` (a.k.a. ${c.artistName})` : "";
      const proInfo = [
        c.pro && c.pro !== "Other / None" ? `PRO: ${c.pro}` : null,
        c.ipiNumber ? `IPI: ${c.ipiNumber}` : null,
        c.publisherName ? `Publisher: ${c.publisherName}` : null,
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push(
        `  ${cIdx + 1}. ${displayName}${aka} [${c.role}]`
      );
      lines.push(
        `     Writer: ${formatPct(c.writerSharePct)} | Publishing: ${formatPct(c.publishingSharePct)} | Master: ${formatPct(c.masterSharePct)}`
      );
      if (proInfo) {
        lines.push(`     ${proInfo}`);
      }
      if (c.email) {
        lines.push(`     Email (local): ${c.email}`);
      }
    });

    lines.push("");
    lines.push(
      `Totals -> Writer: ${formatBps(report.pools.writer.totalBps)} (${report.pools.writer.status.toUpperCase()}) | Publishing: ${formatBps(report.pools.publishing.totalBps)} (${report.pools.publishing.status.toUpperCase()}) | Master: ${formatBps(report.pools.master.totalBps)} (${report.pools.master.status.toUpperCase()})`
    );

    if (meta.producerPointsNote) {
      lines.push(`Producer Points / Fee Note (separate from composition equity):`);
      lines.push(`  ${meta.producerPointsNote}`);
    }
    lines.push("");
  });

  lines.push(`NOTICE: ${DISCLAIMER_TITLE}`);
  lines.push(DISCLAIMER_TEXT);
  lines.push("");

  return lines.join("\n");
}

/**
 * Generate an RFC-4180 CSV export for distributors, PRO registration (KODA/PRS/ASCAP/BMI),
 * and accounting spreadsheets.
 * Columns: track,legal_name,artist_name,role,pro,ipi,publisher,writer_pct,publishing_pct,master_pct
 * @param {any} docInput
 * @returns {string}
 */
export function toCsv(docInput) {
  const doc = normalizeDocument(docInput);
  const header = [
    "track",
    "legal_name",
    "artist_name",
    "role",
    "pro",
    "ipi",
    "publisher",
    "writer_pct",
    "publishing_pct",
    "master_pct",
  ];
  const rows = [header.join(",")];

  for (const track of doc.tracks) {
    const trackTitle = track.workTitle || "Untitled Work";
    for (const c of track.contributors) {
      const cols = [
        trackTitle,
        c.legalName,
        c.artistName,
        c.role,
        c.pro,
        c.ipiNumber,
        c.publisherName,
        (pctToBps(c.writerSharePct) / 100).toFixed(2),
        (pctToBps(c.publishingSharePct) / 100).toFixed(2),
        (pctToBps(c.masterSharePct) / 100).toFixed(2),
      ];
      rows.push(cols.map(escapeCsvField).join(","));
    }
  }

  return rows.join("\n") + "\n";
}
