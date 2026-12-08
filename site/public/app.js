import {
  CONTRIBUTOR_ROLES,
  PRO_OPTIONS,
  TOTAL_BPS,
  applyEvenSplit,
  applyTrackSplitsToAll,
  createEmptyDocument,
  escapeHtml,
  formatBps,
  formatReleaseCreditsJson,
  getPresetDocument,
  mirrorWriterToPublishing,
  normalizeDocument,
  parseSplitsJson,
  pctToBps,
  renderPrintableSplitSheetHtml,
  serializeSplitsJson,
  toCsv,
  toPlainTextSummary,
  validateDocument,
  validateIpiNumber,
  validateIsrc,
  validateIswc,
  validateTrack,
} from "./core/index.js";

const STORAGE_KEY = "tapetown.split-sheet.draft.v1";

const state = {
  doc: loadInitialDocument(),
  activeTrackIndex: 0,
  printAllTracks: true,
};

function loadInitialDocument() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = parseSplitsJson(saved);
      if (parsed.ok && parsed.document) {
        return parsed.document;
      }
    }
  } catch {
    // Ignore storage read errors in private browsing modes.
  }
  return getPresetDocument("equal-band");
}

function saveDraftLocal() {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeSplitsJson(state.doc));
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

function activeTrack() {
  if (state.activeTrackIndex >= state.doc.tracks.length) {
    state.activeTrackIndex = Math.max(0, state.doc.tracks.length - 1);
  }
  return state.doc.tracks[state.activeTrackIndex];
}

function slugify(value) {
  const cleaned = String(value || "split-sheet")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "split-sheet";
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let statusTimer = null;
function flashStatus(message) {
  const el = document.getElementById("export-status");
  if (!el) return;
  el.textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    el.textContent = "";
  }, 4000);
}

function renderTrackTabs() {
  const container = document.getElementById("track-tabs");
  const summary = document.getElementById("pack-summary-label");
  const removeBtn = document.getElementById("remove-track-btn");
  const applyAllBtn = document.getElementById("apply-all-btn");

  const docReport = validateDocument(state.doc);
  container.innerHTML = "";

  state.doc.tracks.forEach((track, idx) => {
    const tr = docReport.tracks[idx];
    const dotClass =
      tr.status === "valid"
        ? "tab-dot-pass"
        : tr.status === "under"
          ? "tab-dot-warn"
          : "tab-dot-fail";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tab-btn btn-sm btn-plain";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(idx === state.activeTrackIndex));
    btn.innerHTML = `<span class="tab-status-dot ${dotClass}" aria-hidden="true"></span><span>${String(idx + 1).padStart(2, "0")}. ${escapeHtml(track.workTitle || "Untitled")}</span>`;
    btn.addEventListener("click", () => {
      state.activeTrackIndex = idx;
      renderAll();
    });
    container.appendChild(btn);
  });

  const count = state.doc.tracks.length;
  summary.textContent =
    count === 1
      ? `1 song (${docReport.valid ? "100.00% balanced" : "check totals"})`
      : `${count} songs in pack (${docReport.validTrackCount}/${count} balanced to 100.00%)`;

  removeBtn.disabled = count <= 1;
  applyAllBtn.disabled = count <= 1;
}

function renderMetaInputs() {
  const track = activeTrack();
  document.getElementById("meta-artist").value = state.doc.artistName;
  document.getElementById("meta-release").value = state.doc.releaseTitle;
  document.getElementById("meta-work").value = track.workTitle;
  document.getElementById("meta-dates").value =
    track.recordingDates || state.doc.recordingDates;
  document.getElementById("meta-studio").value =
    track.recordingStudio || state.doc.recordingStudio;
  document.getElementById("meta-governing").value = state.doc.governingNote;
  document.getElementById("meta-isrc").value = track.isrc;
  document.getElementById("meta-iswc").value = track.iswc;
  document.getElementById("meta-producer-note").value =
    track.producerPointsNote || state.doc.producerPointsNote;

  renderCodeHints(track);
}

function renderCodeHints(track) {
  const isrcHintEl = document.getElementById("hint-isrc");
  const iswcHintEl = document.getElementById("hint-iswc");

  const isrcCheck = validateIsrc(track.isrc);
  if (!isrcCheck.valid) {
    isrcHintEl.textContent = isrcCheck.hint;
    isrcHintEl.hidden = false;
  } else {
    isrcHintEl.hidden = true;
  }

  const iswcCheck = validateIswc(track.iswc);
  if (!iswcCheck.valid) {
    iswcHintEl.textContent = iswcCheck.hint;
    iswcHintEl.hidden = false;
  } else {
    iswcHintEl.hidden = true;
  }
}

function updatePoolCard(prefix, pool) {
  const card = document.getElementById(`pool-${prefix}`);
  const totalEl = document.getElementById(`pool-${prefix}-total`);
  const barEl = document.getElementById(`pool-${prefix}-bar`);
  const msgEl = document.getElementById(`pool-${prefix}-msg`);

  card.classList.remove("is-pass", "is-warn", "is-fail");
  if (pool.valid) {
    card.classList.add("is-pass");
  } else if (pool.status === "under") {
    card.classList.add("is-warn");
  } else {
    card.classList.add("is-fail");
  }

  totalEl.textContent = formatBps(pool.totalBps);
  const pctWidth = Math.max(0, Math.min(100, pool.totalBps / 100));
  barEl.style.width = `${pctWidth}%`;
  msgEl.textContent = pool.message;
}

function renderOwnershipChart(track, report) {
  const svg = document.getElementById("ownership-svg");
  const patterns = [
    { fill: "#111111", text: "#ffffff" },
    { fill: "#4a4a4a", text: "#ffffff" },
    { fill: "#828282", text: "#ffffff" },
    { fill: "#b8b8b8", text: "#000000" },
    { fill: "#dcdcdc", text: "#000000" },
    { fill: "#f2f2f2", text: "#000000" },
  ];

  const rows = [
    { label: "WRITER", field: "writerSharePct", pool: report.pools.writer, y: 12 },
    { label: "PUBLISHING", field: "publishingSharePct", pool: report.pools.publishing, y: 58 },
    { label: "MASTER", field: "masterSharePct", pool: report.pools.master, y: 104 },
  ];

  const labelW = 104;
  const barX = labelW;
  const barW = 756;
  const barH = 30;
  const readoutX = barX + barW + 12;

  const parts = [
    `<defs>
      <pattern id="hatch-unallocated" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#8a5200" stroke-width="1.5"/>
      </pattern>
    </defs>`,
  ];

  rows.forEach((row) => {
    parts.push(
      `<text x="0" y="${row.y + 19}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111111">${row.label}</text>`
    );
    parts.push(
      `<rect x="${barX}" y="${row.y}" width="${barW}" height="${barH}" fill="#ffffff" stroke="#000000" stroke-width="1"/>`
    );

    const scaleDenom = Math.max(TOTAL_BPS, row.pool.totalBps);
    let cursorX = barX;

    track.contributors.forEach((c, idx) => {
      const bps = pctToBps(c[row.field]);
      if (bps <= 0) return;
      const segW = (bps / scaleDenom) * barW;
      const style = patterns[idx % patterns.length];
      const name = c.artistName || c.legalName || `#${idx + 1}`;
      const shortName = name.length > 14 ? `${name.slice(0, 13)}.` : name;
      const pctText = `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`;

      parts.push(
        `<rect x="${cursorX.toFixed(2)}" y="${row.y}" width="${segW.toFixed(2)}" height="${barH}" fill="${style.fill}" stroke="#000000" stroke-width="1"><title>${escapeHtml(name)}: ${formatBps(bps)}</title></rect>`
      );

      if (segW >= 82) {
        parts.push(
          `<text x="${(cursorX + segW / 2).toFixed(2)}" y="${row.y + 19}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="${style.text}">${escapeHtml(shortName)} ${pctText}</text>`
        );
      } else if (segW >= 36) {
        parts.push(
          `<text x="${(cursorX + segW / 2).toFixed(2)}" y="${row.y + 19}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="${style.text}">${pctText}</text>`
        );
      }

      cursorX += segW;
    });

    if (row.pool.totalBps < TOTAL_BPS) {
      const remW = barX + barW - cursorX;
      if (remW > 1) {
        parts.push(
          `<rect x="${cursorX.toFixed(2)}" y="${row.y}" width="${remW.toFixed(2)}" height="${barH}" fill="url(#hatch-unallocated)" stroke="#8a5200" stroke-width="1"/>`
        );
      }
    }

    const totalFill = row.pool.valid
      ? "#0a6e31"
      : row.pool.status === "under"
        ? "#8a5200"
        : "#b42318";
    parts.push(
      `<text x="${readoutX}" y="${row.y + 19}" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="600" fill="${totalFill}">${formatBps(row.pool.totalBps)}</text>`
    );
  });

  svg.innerHTML = parts.join("");
}

function renderPoolsAndValidation() {
  const track = activeTrack();
  const report = validateTrack(track, state.activeTrackIndex);

  updatePoolCard("writer", report.pools.writer);
  updatePoolCard("publishing", report.pools.publishing);
  updatePoolCard("master", report.pools.master);

  const mirrorToggle = document.getElementById("mirror-pub-toggle");
  const evenPubBtn = document.getElementById("even-publishing-btn");
  mirrorToggle.checked = Boolean(track.mirrorPublishing);
  evenPubBtn.disabled = Boolean(track.mirrorPublishing);

  renderOwnershipChart(track, report);

  const banner = document.getElementById("validation-banner");
  const bannerTitle = document.getElementById("validation-banner-title");
  const bannerText = document.getElementById("validation-banner-text");

  if (report.errors.length > 0) {
    banner.hidden = false;
    banner.className = "notice-box sev-fail";
    bannerTitle.textContent = "Shares do not total 100.00% on this song";
    bannerText.textContent = report.errors.map((e) => e.message).join(" ");
  } else if (report.warnings.length > 0 || report.hints.length > 0) {
    banner.hidden = false;
    banner.className = "notice-box sev-warn";
    bannerTitle.textContent = "Optional details to check before signing";
    bannerText.textContent = [...report.warnings, ...report.hints]
      .map((m) => m.message)
      .join(" ");
  } else {
    banner.hidden = true;
  }
}

function buildSelectOptions(options, selected) {
  const list = options.includes(selected) ? options : [...options, selected];
  return list
    .map(
      (opt) =>
        `<option value="${escapeHtml(opt)}"${opt === selected ? " selected" : ""}>${escapeHtml(opt)}</option>`
    )
    .join("");
}

function renderContributorTable() {
  const track = activeTrack();
  const tbody = document.getElementById("contrib-tbody");
  tbody.innerHTML = "";

  track.contributors.forEach((c, idx) => {
    const ipiCheck = validateIpiNumber(c.ipiNumber);
    const tr = document.createElement("tr");
    tr.dataset.index = String(idx);

    tr.innerHTML = `
      <td><input type="text" class="cell-input" data-field="legalName" value="${escapeHtml(c.legalName)}" placeholder="Legal full name" aria-label="Legal name row ${idx + 1}"></td>
      <td><input type="text" class="cell-input" data-field="artistName" value="${escapeHtml(c.artistName)}" placeholder="Stage / band name" aria-label="Artist name row ${idx + 1}"></td>
      <td><select class="cell-select" data-field="role" aria-label="Role row ${idx + 1}">${buildSelectOptions(CONTRIBUTOR_ROLES, c.role)}</select></td>
      <td><select class="cell-select" data-field="pro" aria-label="PRO row ${idx + 1}">${buildSelectOptions(PRO_OPTIONS, c.pro)}</select></td>
      <td>
        <input type="text" class="cell-input cell-ipi" data-field="ipiNumber" value="${escapeHtml(c.ipiNumber)}" placeholder="00123456789" aria-label="IPI number row ${idx + 1}">
        ${!ipiCheck.valid ? `<div class="cell-hint">${escapeHtml(ipiCheck.hint)}</div>` : ""}
      </td>
      <td><input type="text" class="cell-input" data-field="publisherName" value="${escapeHtml(c.publisherName)}" placeholder="Self-Published" aria-label="Publisher row ${idx + 1}"></td>
      <td><input type="email" class="cell-input" data-field="email" value="${escapeHtml(c.email)}" placeholder="local@only" aria-label="Email row ${idx + 1}"></td>
      <td><input type="number" step="0.01" min="0" max="100" class="cell-input cell-pct" data-field="writerSharePct" value="${c.writerSharePct.toFixed(2)}" aria-label="Writer share percent row ${idx + 1}"></td>
      <td><input type="number" step="0.01" min="0" max="100" class="cell-input cell-pct" data-field="publishingSharePct" value="${c.publishingSharePct.toFixed(2)}"${track.mirrorPublishing ? " readonly" : ""} aria-label="Publishing share percent row ${idx + 1}"></td>
      <td><input type="number" step="0.01" min="0" max="100" class="cell-input cell-pct" data-field="masterSharePct" value="${c.masterSharePct.toFixed(2)}" aria-label="Master share percent row ${idx + 1}"></td>
      <td><button type="button" class="btn btn-sm btn-danger" data-remove="${idx}" aria-label="Remove contributor row ${idx + 1}"${track.contributors.length <= 1 ? " disabled" : ""}>x</button></td>
    `;

    tbody.appendChild(tr);
  });
}

function renderPrintablePreview() {
  const container = document.getElementById("printable-preview");
  const html = renderPrintableSplitSheetHtml(state.doc, {
    standalone: false,
    trackIndex: state.printAllTracks ? null : state.activeTrackIndex,
  });
  container.innerHTML = html;

  document
    .getElementById("scope-current-btn")
    .setAttribute("aria-pressed", String(!state.printAllTracks));
  document
    .getElementById("scope-all-btn")
    .setAttribute("aria-pressed", String(state.printAllTracks));
}

function renderLiveOutputs() {
  renderTrackTabs();
  renderPoolsAndValidation();
  renderPrintablePreview();
  saveDraftLocal();
}

function renderAll() {
  renderMetaInputs();
  renderContributorTable();
  renderLiveOutputs();
}

function bindEvents() {
  // Presets
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const presetId = btn.dataset.preset;
      state.doc =
        presetId === "blank"
          ? createEmptyDocument()
          : getPresetDocument(presetId);
      state.activeTrackIndex = 0;
      renderAll();
      flashStatus(`Loaded preset: ${btn.textContent}`);
    });
  });

  // Track pack controls
  document.getElementById("add-track-btn").addEventListener("click", () => {
    const current = activeTrack();
    const nextNum = state.doc.tracks.length + 1;
    const clonedContribs = current.contributors.map((c, cIdx) => ({
      ...c,
      id: `t${nextNum}-c${cIdx + 1}`,
    }));
    state.doc.tracks.push({
      id: `track-${Date.now()}`,
      workTitle: `Song ${nextNum}`,
      isrc: "",
      iswc: "",
      recordingDates: "",
      recordingStudio: "",
      producerPointsNote: current.producerPointsNote,
      mirrorPublishing: current.mirrorPublishing,
      contributors: clonedContribs,
    });
    state.activeTrackIndex = state.doc.tracks.length - 1;
    renderAll();
    flashStatus(`Added Song ${nextNum} with current band splits.`);
  });

  document.getElementById("dup-track-btn").addEventListener("click", () => {
    const current = activeTrack();
    const copy = JSON.parse(JSON.stringify(current));
    copy.id = `track-${Date.now()}`;
    copy.workTitle = `${current.workTitle || "Untitled"} (Copy)`;
    copy.isrc = "";
    copy.iswc = "";
    state.doc.tracks.splice(state.activeTrackIndex + 1, 0, copy);
    state.activeTrackIndex += 1;
    renderAll();
    flashStatus("Duplicated current song.");
  });

  document.getElementById("apply-all-btn").addEventListener("click", () => {
    state.doc = applyTrackSplitsToAll(state.doc, state.activeTrackIndex);
    renderAll();
    flashStatus(
      `Applied splits from "${activeTrack().workTitle || "current song"}" to all ${state.doc.tracks.length} songs.`
    );
  });

  document.getElementById("remove-track-btn").addEventListener("click", () => {
    if (state.doc.tracks.length <= 1) return;
    state.doc.tracks.splice(state.activeTrackIndex, 1);
    state.activeTrackIndex = Math.max(0, state.activeTrackIndex - 1);
    renderAll();
    flashStatus("Removed song from pack.");
  });

  // Release & track metadata inputs
  document.getElementById("meta-artist").addEventListener("input", (e) => {
    state.doc.artistName = e.target.value;
    renderLiveOutputs();
  });
  document.getElementById("meta-release").addEventListener("input", (e) => {
    state.doc.releaseTitle = e.target.value;
    renderLiveOutputs();
  });
  document.getElementById("meta-work").addEventListener("input", (e) => {
    activeTrack().workTitle = e.target.value;
    renderLiveOutputs();
  });
  document.getElementById("meta-dates").addEventListener("input", (e) => {
    state.doc.recordingDates = e.target.value;
    activeTrack().recordingDates = "";
    renderLiveOutputs();
  });
  document.getElementById("meta-studio").addEventListener("input", (e) => {
    state.doc.recordingStudio = e.target.value;
    activeTrack().recordingStudio = "";
    renderLiveOutputs();
  });
  document.getElementById("meta-governing").addEventListener("input", (e) => {
    state.doc.governingNote = e.target.value;
    renderLiveOutputs();
  });
  document.getElementById("meta-isrc").addEventListener("input", (e) => {
    const track = activeTrack();
    track.isrc = e.target.value.toUpperCase();
    renderCodeHints(track);
    renderLiveOutputs();
  });
  document.getElementById("meta-iswc").addEventListener("input", (e) => {
    const track = activeTrack();
    track.iswc = e.target.value.toUpperCase();
    renderCodeHints(track);
    renderLiveOutputs();
  });
  document.getElementById("meta-producer-note").addEventListener("input", (e) => {
    const track = activeTrack();
    track.producerPointsNote = e.target.value;
    if (state.doc.tracks.length === 1) {
      state.doc.producerPointsNote = e.target.value;
    }
    renderLiveOutputs();
  });

  // Pool controls
  document.getElementById("even-writer-btn").addEventListener("click", () => {
    const track = activeTrack();
    track.contributors = applyEvenSplit(track.contributors, "writerSharePct");
    if (track.mirrorPublishing) {
      track.contributors = mirrorWriterToPublishing(track.contributors);
    }
    renderContributorTable();
    renderLiveOutputs();
    flashStatus("Writer's Share split evenly to 100.00%.");
  });

  document.getElementById("even-publishing-btn").addEventListener("click", () => {
    const track = activeTrack();
    if (track.mirrorPublishing) return;
    track.contributors = applyEvenSplit(track.contributors, "publishingSharePct");
    renderContributorTable();
    renderLiveOutputs();
    flashStatus("Publishing Share split evenly to 100.00%.");
  });

  document.getElementById("even-master-btn").addEventListener("click", () => {
    const track = activeTrack();
    track.contributors = applyEvenSplit(track.contributors, "masterSharePct");
    renderContributorTable();
    renderLiveOutputs();
    flashStatus("Master Rights split evenly to 100.00%.");
  });

  document.getElementById("mirror-pub-toggle").addEventListener("change", (e) => {
    const track = activeTrack();
    track.mirrorPublishing = e.target.checked;
    if (track.mirrorPublishing) {
      track.contributors = mirrorWriterToPublishing(track.contributors);
    }
    renderContributorTable();
    renderLiveOutputs();
  });

  // Contributor table delegation
  const tbody = document.getElementById("contrib-tbody");
  tbody.addEventListener("input", (e) => {
    const target = e.target;
    const field = target.dataset.field;
    if (!field) return;
    const row = target.closest("tr");
    if (!row) return;
    const idx = Number(row.dataset.index);
    const track = activeTrack();
    const contrib = track.contributors[idx];
    if (!contrib) return;

    if (
      field === "writerSharePct" ||
      field === "publishingSharePct" ||
      field === "masterSharePct"
    ) {
      const bps = pctToBps(target.value);
      contrib[field] = Number((bps / 100).toFixed(2));
      if (field === "writerSharePct" && track.mirrorPublishing) {
        contrib.publishingSharePct = contrib.writerSharePct;
        const pubInput = row.querySelector('[data-field="publishingSharePct"]');
        if (pubInput) {
          pubInput.value = contrib.publishingSharePct.toFixed(2);
        }
      }
    } else {
      contrib[field] = target.value;
      if (field === "ipiNumber") {
        const ipiCheck = validateIpiNumber(target.value);
        const td = target.closest("td");
        let hintEl = td.querySelector(".cell-hint");
        if (!ipiCheck.valid) {
          if (!hintEl) {
            hintEl = document.createElement("div");
            hintEl.className = "cell-hint";
            td.appendChild(hintEl);
          }
          hintEl.textContent = ipiCheck.hint;
        } else if (hintEl) {
          hintEl.remove();
        }
      }
    }

    renderLiveOutputs();
  });

  tbody.addEventListener("change", (e) => {
    const target = e.target;
    const field = target.dataset.field;
    if (!field || target.tagName !== "SELECT") return;
    const row = target.closest("tr");
    if (!row) return;
    const idx = Number(row.dataset.index);
    const contrib = activeTrack().contributors[idx];
    if (!contrib) return;
    contrib[field] = target.value;
    renderLiveOutputs();
  });

  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove]");
    if (!btn) return;
    const track = activeTrack();
    if (track.contributors.length <= 1) return;
    const idx = Number(btn.dataset.remove);
    track.contributors.splice(idx, 1);
    renderContributorTable();
    renderLiveOutputs();
  });

  document.getElementById("add-contrib-btn").addEventListener("click", () => {
    const track = activeTrack();
    track.contributors.push({
      id: `contrib-${Date.now()}`,
      legalName: "",
      artistName: "",
      role: "Songwriter",
      pro: "KODA",
      ipiNumber: "",
      publisherName: "Self-Published",
      email: "",
      writerSharePct: 0,
      publishingSharePct: 0,
      masterSharePct: 0,
    });
    renderContributorTable();
    renderLiveOutputs();
  });

  // Preview scope
  document.getElementById("scope-current-btn").addEventListener("click", () => {
    state.printAllTracks = false;
    renderPrintablePreview();
  });
  document.getElementById("scope-all-btn").addEventListener("click", () => {
    state.printAllTracks = true;
    renderPrintablePreview();
  });

  // Export actions
  document.getElementById("print-pdf-btn").addEventListener("click", () => {
    window.print();
  });

  document.getElementById("download-json-btn").addEventListener("click", () => {
    const base = slugify(state.doc.releaseTitle || activeTrack().workTitle);
    downloadFile(
      `${base}.splits.json`,
      serializeSplitsJson(state.doc),
      "application/json;charset=utf-8"
    );
    flashStatus(`Downloaded ${base}.splits.json`);
  });

  const loadInput = document.getElementById("load-json-input");
  document.getElementById("load-json-btn").addEventListener("click", () => {
    loadInput.value = "";
    loadInput.click();
  });
  loadInput.addEventListener("change", async () => {
    const file = loadInput.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSplitsJson(text);
    if (!parsed.ok || !parsed.document) {
      flashStatus(`Load error: ${parsed.error || "Invalid .splits.json"}`);
      return;
    }
    state.doc = normalizeDocument(parsed.document);
    state.activeTrackIndex = 0;
    renderAll();
    flashStatus(`Loaded ${file.name}`);
  });

  document.getElementById("export-credits-btn").addEventListener("click", () => {
    const base = slugify(state.doc.releaseTitle || activeTrack().workTitle);
    downloadFile(
      `${base}.release-credits.json`,
      formatReleaseCreditsJson(state.doc),
      "application/json;charset=utf-8"
    );
    flashStatus(`Exported ${base}.release-credits.json for credits.tapetownstudio.com`);
  });

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const base = slugify(state.doc.releaseTitle || activeTrack().workTitle);
    downloadFile(`${base}-splits.csv`, toCsv(state.doc), "text/csv;charset=utf-8");
    flashStatus(`Exported ${base}-splits.csv`);
  });

  document.getElementById("copy-text-btn").addEventListener("click", async () => {
    const summary = toPlainTextSummary(state.doc);
    try {
      await navigator.clipboard.writeText(summary);
      flashStatus("Copied plain-text SESSION_SPLITS.txt summary to clipboard.");
    } catch {
      const base = slugify(state.doc.releaseTitle || activeTrack().workTitle);
      downloadFile(`${base}-SESSION_SPLITS.txt`, summary, "text/plain;charset=utf-8");
      flashStatus("Downloaded plain-text summary (clipboard unavailable).");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderAll();
});
