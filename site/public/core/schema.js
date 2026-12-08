export const SPLITS_FORMAT_ID = "tapetown-split-sheet";
export const SPLITS_SCHEMA_VERSION = "1.0.0";
export const TOTAL_BPS = 10000;

export const CONTRIBUTOR_ROLES = Object.freeze([
  "Songwriter",
  "Composer",
  "Lyricist",
  "Performer",
  "Producer",
  "Featured Artist",
  "Label / Investor",
]);

export const PRO_OPTIONS = Object.freeze([
  "KODA",
  "STIM",
  "TONO",
  "PRS",
  "ASCAP",
  "BMI",
  "GEMA",
  "SOCAN",
  "APRA AMCOS",
  "SACEM",
  "Other / None",
]);

export const SHARE_FIELDS = Object.freeze([
  "writerSharePct",
  "publishingSharePct",
  "masterSharePct",
]);

/**
 * Strip control characters and collapse newlines/tabs into single spaces.
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeSingleLine(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
}

/**
 * Normalize multi-line text while preserving intentional line breaks.
 * @param {unknown} value
 * @returns {string}
 */
export function sanitizeMultiLine(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

/**
 * Convert a percentage number or string (0 to 100) into integer basis points (0.01% = 1 bp).
 * Accepts decimal dots or commas (e.g. "33.34" or "33,34").
 * @param {unknown} value
 * @returns {number}
 */
export function pctToBps(value) {
  if (value === null || value === undefined || value === "") return 0;
  let num;
  if (typeof value === "number") {
    num = value;
  } else {
    const cleaned = String(value).trim().replace(/%/g, "").replace(",", ".");
    if (!cleaned) return 0;
    num = Number(cleaned);
  }
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Convert integer basis points into a percentage number rounded to 2 decimal places.
 * @param {number} bps
 * @returns {number}
 */
export function bpsToPct(bps) {
  const safe = Number.isFinite(bps) ? Math.round(bps) : 0;
  return Number((safe / 100).toFixed(2));
}

/**
 * Format integer basis points as a fixed 2-decimal percentage string (e.g. "33.34%").
 * @param {number} bps
 * @returns {string}
 */
export function formatBps(bps) {
  const safe = Number.isFinite(bps) ? Math.round(bps) : 0;
  return `${(safe / 100).toFixed(2)}%`;
}

/**
 * Format a percentage value as a fixed 2-decimal string (e.g. "25.00%").
 * @param {unknown} pct
 * @returns {string}
 */
export function formatPct(pct) {
  return formatBps(pctToBps(pct));
}

/**
 * Distribute totalBps (default 10000 = 100.00%) evenly across `count` shares using
 * exact integer basis points so the sum is always exactly totalBps.
 * Example: splitEvenlyBps(3) -> [3334, 3333, 3333].
 * @param {number} count
 * @param {number} [totalBps=10000]
 * @returns {number[]}
 */
export function splitEvenlyBps(count, totalBps = TOTAL_BPS) {
  const n = Math.floor(Number(count) || 0);
  if (n <= 0) return [];
  const total = Math.round(Number(totalBps) || 0);
  const base = Math.floor(total / n);
  const remainder = total - base * n;
  const result = new Array(n);
  for (let i = 0; i < n; i += 1) {
    result[i] = i < remainder ? base + 1 : base;
  }
  return result;
}

/**
 * Distribute 100.00% evenly across `count` shares, returning exact 2-decimal percentages.
 * Example: splitEvenlyPct(3) -> [33.34, 33.33, 33.33].
 * @param {number} count
 * @returns {number[]}
 */
export function splitEvenlyPct(count) {
  return splitEvenlyBps(count, TOTAL_BPS).map(bpsToPct);
}

/**
 * Validate an IPI/CAE number (typically 9 to 11 digits). Returns a non-blocking hint on mismatch.
 * @param {unknown} raw
 * @returns {{ valid: boolean, empty: boolean, normalized: string, hint: string }}
 */
export function validateIpiNumber(raw) {
  const cleaned = sanitizeSingleLine(raw);
  if (!cleaned) {
    return { valid: true, empty: true, normalized: "", hint: "" };
  }
  const compact = cleaned.replace(/[\s.-]+/g, "");
  if (/^\d{9,11}$/.test(compact)) {
    return { valid: true, empty: false, normalized: compact, hint: "" };
  }
  return {
    valid: false,
    empty: false,
    normalized: cleaned,
    hint: "IPI/CAE numbers are typically 9 to 11 digits (digits only, e.g. 00123456789).",
  };
}

/**
 * Validate an ISRC code (CC-XXX-YY-NNNNN or 12 alphanumeric characters). Non-blocking hint.
 * @param {unknown} raw
 * @returns {{ valid: boolean, empty: boolean, formatted: string, hint: string }}
 */
export function validateIsrc(raw) {
  const cleaned = sanitizeSingleLine(raw).toUpperCase();
  if (!cleaned) {
    return { valid: true, empty: true, formatted: "", hint: "" };
  }
  const compact = cleaned.replace(/[\s-]+/g, "");
  if (/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(compact)) {
    const formatted = `${compact.slice(0, 2)}-${compact.slice(2, 5)}-${compact.slice(5, 7)}-${compact.slice(7, 12)}`;
    return { valid: true, empty: false, formatted, hint: "" };
  }
  return {
    valid: false,
    empty: false,
    formatted: cleaned,
    hint: "ISRC format is CC-XXX-YY-NNNNN (12 characters, e.g. DK-ZZ9-26-00101).",
  };
}

/**
 * Validate an ISWC code (T-DDD.DDD.DDD-C). Non-blocking hint.
 * @param {unknown} raw
 * @returns {{ valid: boolean, empty: boolean, formatted: string, hint: string }}
 */
export function validateIswc(raw) {
  const cleaned = sanitizeSingleLine(raw).toUpperCase();
  if (!cleaned) {
    return { valid: true, empty: true, formatted: "", hint: "" };
  }
  const compact = cleaned.replace(/[\s.-]+/g, "");
  if (/^T\d{10}$/.test(compact)) {
    const formatted = `T-${compact.slice(1, 4)}.${compact.slice(4, 7)}.${compact.slice(7, 10)}-${compact.slice(10, 11)}`;
    return { valid: true, empty: false, formatted, hint: "" };
  }
  return {
    valid: false,
    empty: false,
    formatted: cleaned,
    hint: "ISWC format is T-DDD.DDD.DDD-C (e.g. T-012.345.678-9).",
  };
}

/**
 * Normalize a contributor entry.
 * @param {any} input
 * @param {number} [index=0]
 * @returns {object}
 */
export function normalizeContributor(input = {}, index = 0) {
  const src = input && typeof input === "object" ? input : {};
  const role = CONTRIBUTOR_ROLES.includes(src.role) ? src.role : "Songwriter";
  const proRaw = sanitizeSingleLine(src.pro ?? "");
  const pro = proRaw || "Other / None";

  const writerBps = pctToBps(src.writerSharePct);
  const pubBps = pctToBps(src.publishingSharePct);
  const masterBps = pctToBps(src.masterSharePct);

  return {
    id: sanitizeSingleLine(src.id) || `contrib-${index + 1}`,
    legalName: sanitizeSingleLine(src.legalName ?? ""),
    artistName: sanitizeSingleLine(src.artistName ?? ""),
    role,
    pro,
    ipiNumber: sanitizeSingleLine(src.ipiNumber ?? ""),
    publisherName: sanitizeSingleLine(src.publisherName ?? ""),
    email: sanitizeSingleLine(src.email ?? ""),
    writerSharePct: bpsToPct(writerBps),
    publishingSharePct: bpsToPct(pubBps),
    masterSharePct: bpsToPct(masterBps),
  };
}

/**
 * Return a new contributor array where every contributor's publishingSharePct
 * matches writerSharePct.
 * @param {Array<object>} contributors
 * @returns {Array<object>}
 */
export function mirrorWriterToPublishing(contributors = []) {
  if (!Array.isArray(contributors)) return [];
  return contributors.map((c, idx) => {
    const norm = normalizeContributor(c, idx);
    return {
      ...norm,
      publishingSharePct: norm.writerSharePct,
    };
  });
}

/**
 * Return a new contributor array with a share field evenly split across all
 * contributors (or only the specified zero-based indices).
 * @param {Array<object>} contributors
 * @param {"writerSharePct"|"publishingSharePct"|"masterSharePct"} field
 * @param {number[]|null} [indices=null]
 * @returns {Array<object>}
 */
export function applyEvenSplit(contributors = [], field = "writerSharePct", indices = null) {
  if (!Array.isArray(contributors) || contributors.length === 0) return [];
  if (!SHARE_FIELDS.includes(field)) {
    throw new Error(`Unknown share field: ${field}`);
  }
  const targetIndices =
    Array.isArray(indices) && indices.length > 0
      ? indices.filter((i) => Number.isInteger(i) && i >= 0 && i < contributors.length)
      : contributors.map((_, i) => i);

  const uniqueTargets = [...new Set(targetIndices)];
  const shares = splitEvenlyPct(uniqueTargets.length);
  const shareByIndex = new Map();
  uniqueTargets.forEach((idx, pos) => {
    shareByIndex.set(idx, shares[pos]);
  });

  return contributors.map((c, idx) => {
    const norm = normalizeContributor(c, idx);
    return {
      ...norm,
      [field]: shareByIndex.has(idx) ? shareByIndex.get(idx) : 0,
    };
  });
}

/**
 * Normalize a single track split entry.
 * @param {any} input
 * @param {number} [index=0]
 * @param {object} [docDefaults={}]
 * @returns {object}
 */
export function normalizeTrack(input = {}, index = 0, docDefaults = {}) {
  const src = input && typeof input === "object" ? input : {};
  const mirrorPublishing =
    typeof src.mirrorPublishing === "boolean"
      ? src.mirrorPublishing
      : typeof docDefaults.mirrorPublishing === "boolean"
        ? docDefaults.mirrorPublishing
        : false;

  let contributors = Array.isArray(src.contributors)
    ? src.contributors.map((c, idx) => normalizeContributor(c, idx))
    : [];

  if (mirrorPublishing) {
    contributors = mirrorWriterToPublishing(contributors);
  }

  return {
    id: sanitizeSingleLine(src.id) || `track-${index + 1}`,
    workTitle: sanitizeSingleLine(src.workTitle ?? ""),
    isrc: sanitizeSingleLine(src.isrc ?? "").toUpperCase(),
    iswc: sanitizeSingleLine(src.iswc ?? "").toUpperCase(),
    recordingDates: sanitizeSingleLine(src.recordingDates ?? ""),
    recordingStudio: sanitizeSingleLine(src.recordingStudio ?? ""),
    producerPointsNote: sanitizeMultiLine(src.producerPointsNote ?? ""),
    mirrorPublishing,
    contributors,
  };
}

/**
 * Normalize either a multi-track document or a single-track flat document into
 * the canonical `.splits.json` v1 structure.
 * @param {any} input
 * @returns {object}
 */
export function normalizeDocument(input = {}) {
  const src = input && typeof input === "object" ? input : {};
  const mirrorDefault = Boolean(src.mirrorPublishing);
  const releaseTitle = sanitizeSingleLine(src.releaseTitle ?? "");
  const artistName = sanitizeSingleLine(src.artistName ?? "");
  const recordingDates = sanitizeSingleLine(src.recordingDates ?? "");
  const recordingStudio = sanitizeSingleLine(src.recordingStudio ?? "");
  const governingNote = sanitizeSingleLine(src.governingNote ?? "");
  const producerPointsNote = sanitizeMultiLine(src.producerPointsNote ?? "");

  let rawTracks;
  if (Array.isArray(src.tracks) && src.tracks.length > 0) {
    rawTracks = src.tracks;
  } else {
    rawTracks = [
      {
        id: "track-1",
        workTitle: src.workTitle ?? "",
        isrc: src.isrc ?? "",
        iswc: src.iswc ?? "",
        recordingDates: "",
        recordingStudio: "",
        producerPointsNote: "",
        mirrorPublishing: mirrorDefault,
        contributors: Array.isArray(src.contributors) ? src.contributors : [],
      },
    ];
  }

  const tracks = rawTracks.map((t, i) =>
    normalizeTrack(t, i, { mirrorPublishing: mirrorDefault })
  );

  return {
    format: SPLITS_FORMAT_ID,
    schemaVersion: SPLITS_SCHEMA_VERSION,
    artistName,
    releaseTitle,
    recordingDates,
    recordingStudio,
    governingNote,
    producerPointsNote,
    mirrorPublishing: mirrorDefault,
    tracks,
  };
}

/**
 * Create a clean blank single-track split-sheet document ready for editing.
 * @returns {object}
 */
export function createEmptyDocument() {
  return normalizeDocument({
    artistName: "",
    releaseTitle: "",
    recordingDates: "",
    recordingStudio: "",
    governingNote: "",
    producerPointsNote: "",
    mirrorPublishing: true,
    tracks: [
      {
        id: "track-1",
        workTitle: "Untitled Track",
        isrc: "",
        iswc: "",
        mirrorPublishing: true,
        contributors: [
          {
            id: "contrib-1",
            legalName: "",
            artistName: "",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "",
            publisherName: "Self-Published",
            email: "",
            writerSharePct: 50,
            publishingSharePct: 50,
            masterSharePct: 50,
          },
          {
            id: "contrib-2",
            legalName: "",
            artistName: "",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "",
            publisherName: "Self-Published",
            email: "",
            writerSharePct: 50,
            publishingSharePct: 50,
            masterSharePct: 50,
          },
        ],
      },
    ],
  });
}

/**
 * Apply the contributors, mirrorPublishing flag, and optional producerPointsNote from
 * `sourceTrackIndex` to all tracks in the document while preserving each track's title,
 * ISRC, and ISWC.
 * @param {any} docInput
 * @param {number} [sourceTrackIndex=0]
 * @returns {object}
 */
export function applyTrackSplitsToAll(docInput, sourceTrackIndex = 0) {
  const doc = normalizeDocument(docInput);
  const idx =
    Number.isInteger(sourceTrackIndex) &&
    sourceTrackIndex >= 0 &&
    sourceTrackIndex < doc.tracks.length
      ? sourceTrackIndex
      : 0;
  const source = doc.tracks[idx];
  const clonedContributors = source.contributors.map((c) => ({ ...c }));

  const updatedTracks = doc.tracks.map((track, tIdx) => {
    if (tIdx === idx) return track;
    return {
      ...track,
      mirrorPublishing: source.mirrorPublishing,
      producerPointsNote: source.producerPointsNote,
      contributors: clonedContributors.map((c, cIdx) => ({
        ...c,
        id: `t${tIdx + 1}-c${cIdx + 1}`,
      })),
    };
  });

  return normalizeDocument({
    ...doc,
    tracks: updatedTracks,
  });
}

/**
 * Validate a single share pool (writerSharePct, publishingSharePct, or masterSharePct)
 * using exact integer basis-point arithmetic (10000 bps = 100.00%).
 * @param {Array<object>} contributors
 * @param {"writerSharePct"|"publishingSharePct"|"masterSharePct"} field
 * @returns {object}
 */
export function validateSharePool(contributors = [], field = "writerSharePct") {
  const list = Array.isArray(contributors) ? contributors : [];
  let totalBps = 0;
  let hasOutOfRange = false;

  for (const c of list) {
    const bps = pctToBps(c?.[field]);
    if (bps < 0 || bps > TOTAL_BPS) {
      hasOutOfRange = true;
    }
    totalBps += bps;
  }

  const remainingBps = TOTAL_BPS - totalBps;
  let status;
  let message;

  if (hasOutOfRange) {
    status = "invalid";
    message = `Share values must be between 0.00% and 100.00% (current sum: ${formatBps(totalBps)}).`;
  } else if (totalBps === TOTAL_BPS) {
    status = "valid";
    message = "Totals 100.00%.";
  } else if (totalBps < TOTAL_BPS) {
    status = "under";
    message = `Under by ${formatBps(remainingBps)} (current total: ${formatBps(totalBps)}).`;
  } else {
    status = "over";
    message = `Over by ${formatBps(Math.abs(remainingBps))} (current total: ${formatBps(totalBps)}).`;
  }

  return {
    field,
    totalBps,
    totalPct: bpsToPct(totalBps),
    remainingBps,
    remainingPct: bpsToPct(remainingBps),
    status,
    valid: !hasOutOfRange && totalBps === TOTAL_BPS,
    message,
  };
}

/**
 * Validate a single track split sheet.
 * @param {any} trackInput
 * @param {number} [trackIndex=0]
 * @returns {object}
 */
export function validateTrack(trackInput, trackIndex = 0) {
  const track = normalizeTrack(trackInput, trackIndex);
  const writer = validateSharePool(track.contributors, "writerSharePct");
  const publishing = validateSharePool(track.contributors, "publishingSharePct");
  const master = validateSharePool(track.contributors, "masterSharePct");

  const errors = [];
  const warnings = [];
  const hints = [];

  if (!track.workTitle) {
    warnings.push({
      code: "MISSING_WORK_TITLE",
      trackIndex,
      field: "workTitle",
      message: `Track ${trackIndex + 1} has no song/work title.`,
    });
  }

  if (track.contributors.length === 0) {
    errors.push({
      code: "NO_CONTRIBUTORS",
      trackIndex,
      field: "contributors",
      message: `Track ${trackIndex + 1} has no contributors.`,
    });
  }

  if (!writer.valid) {
    errors.push({
      code: `WRITER_${writer.status.toUpperCase()}`,
      trackIndex,
      field: "writerSharePct",
      message: `Writer's Share: ${writer.message}`,
    });
  }
  if (!publishing.valid) {
    errors.push({
      code: `PUBLISHING_${publishing.status.toUpperCase()}`,
      trackIndex,
      field: "publishingSharePct",
      message: `Publishing Share: ${publishing.message}`,
    });
  }
  if (!master.valid) {
    errors.push({
      code: `MASTER_${master.status.toUpperCase()}`,
      trackIndex,
      field: "masterSharePct",
      message: `Master Rights: ${master.message}`,
    });
  }

  const isrcCheck = validateIsrc(track.isrc);
  if (!isrcCheck.valid) {
    hints.push({
      code: "ISRC_FORMAT_HINT",
      trackIndex,
      field: "isrc",
      message: isrcCheck.hint,
    });
  }

  const iswcCheck = validateIswc(track.iswc);
  if (!iswcCheck.valid) {
    hints.push({
      code: "ISWC_FORMAT_HINT",
      trackIndex,
      field: "iswc",
      message: iswcCheck.hint,
    });
  }

  track.contributors.forEach((c, cIdx) => {
    if (!c.legalName && !c.artistName) {
      warnings.push({
        code: "MISSING_CONTRIBUTOR_NAME",
        trackIndex,
        contributorIndex: cIdx,
        field: "legalName",
        message: `Row ${cIdx + 1} has no legal name or artist name.`,
      });
    } else if (!c.legalName) {
      warnings.push({
        code: "MISSING_LEGAL_NAME",
        trackIndex,
        contributorIndex: cIdx,
        field: "legalName",
        message: `${c.artistName} is missing a legal name for PRO registration and signatures.`,
      });
    }

    const ipiCheck = validateIpiNumber(c.ipiNumber);
    if (!ipiCheck.valid) {
      hints.push({
        code: "IPI_FORMAT_HINT",
        trackIndex,
        contributorIndex: cIdx,
        field: "ipiNumber",
        message: `${c.legalName || c.artistName || `Row ${cIdx + 1}`}: ${ipiCheck.hint}`,
      });
    }
  });

  const pools = { writer, publishing, master };
  const allValid = writer.valid && publishing.valid && master.valid && track.contributors.length > 0;

  let status = "valid";
  if (
    writer.status === "invalid" ||
    publishing.status === "invalid" ||
    master.status === "invalid" ||
    track.contributors.length === 0
  ) {
    status = "invalid";
  } else if (
    writer.status === "over" ||
    publishing.status === "over" ||
    master.status === "over"
  ) {
    status = "over";
  } else if (
    writer.status === "under" ||
    publishing.status === "under" ||
    master.status === "under"
  ) {
    status = "under";
  }

  return {
    trackIndex,
    workTitle: track.workTitle,
    valid: allValid,
    status,
    pools,
    errors,
    warnings,
    hints,
  };
}

/**
 * Validate an entire single-track or multi-track `.splits.json` document.
 * @param {any} docInput
 * @returns {object}
 */
export function validateDocument(docInput) {
  const doc = normalizeDocument(docInput);
  const trackReports = doc.tracks.map((track, idx) => validateTrack(track, idx));

  const errors = trackReports.flatMap((r) => r.errors);
  const warnings = trackReports.flatMap((r) => r.warnings);
  const hints = trackReports.flatMap((r) => r.hints);

  const valid = trackReports.every((r) => r.valid);
  let status = "valid";
  if (trackReports.some((r) => r.status === "invalid")) {
    status = "invalid";
  } else if (trackReports.some((r) => r.status === "over")) {
    status = "over";
  } else if (trackReports.some((r) => r.status === "under")) {
    status = "under";
  }

  return {
    valid,
    status,
    trackCount: doc.tracks.length,
    validTrackCount: trackReports.filter((r) => r.valid).length,
    tracks: trackReports,
    errors,
    warnings,
    hints,
  };
}

/**
 * Serialize a split-sheet document to formatted `.splits.json` v1 string.
 * @param {any} docInput
 * @returns {string}
 */
export function serializeSplitsJson(docInput) {
  const doc = normalizeDocument(docInput);
  return JSON.stringify(doc, null, 2) + "\n";
}

/**
 * Parse a `.splits.json` string safely.
 * @param {string} jsonText
 * @returns {{ ok: boolean, document?: object, error?: string }}
 */
export function parseSplitsJson(jsonText) {
  if (typeof jsonText !== "string" || !jsonText.trim()) {
    return { ok: false, error: "Input JSON is empty." };
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Split sheet file must contain a JSON object." };
  }
  if (parsed.format && parsed.format !== SPLITS_FORMAT_ID) {
    return {
      ok: false,
      error: `Unsupported file format "${String(parsed.format)}". Expected "${SPLITS_FORMAT_ID}".`,
    };
  }
  return {
    ok: true,
    document: normalizeDocument(parsed),
  };
}
