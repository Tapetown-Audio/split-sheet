import test from "node:test";
import assert from "node:assert/strict";

import {
  SPLITS_FORMAT_ID,
  SPLITS_SCHEMA_VERSION,
  TOTAL_BPS,
  DISCLAIMER_TITLE,
  PRESETS,
  PRESET_EQUAL_BAND,
  PRESET_PRINCIPAL_WRITER,
  PRESET_BAND_LABEL_PRODUCER,
  pctToBps,
  bpsToPct,
  formatBps,
  splitEvenlyBps,
  splitEvenlyPct,
  applyEvenSplit,
  mirrorWriterToPublishing,
  validateIpiNumber,
  validateIsrc,
  validateIswc,
  validateSharePool,
  validateTrack,
  validateDocument,
  normalizeDocument,
  createEmptyDocument,
  applyTrackSplitsToAll,
  serializeSplitsJson,
  parseSplitsJson,
  renderPrintableSplitSheetHtml,
  toReleaseCreditsJson,
  toPlainTextSummary,
  toCsv,
  getPresetDocument,
} from "../src/index.js";

test("exact integer basis-point arithmetic handles 3-way even split (33.34 / 33.33 / 33.33 = 100.00%)", () => {
  const bps3 = splitEvenlyBps(3);
  assert.deepEqual(bps3, [3334, 3333, 3333]);
  assert.equal(
    bps3.reduce((sum, v) => sum + v, 0),
    TOTAL_BPS
  );

  const pct3 = splitEvenlyPct(3);
  assert.deepEqual(pct3, [33.34, 33.33, 33.33]);
  assert.equal(
    pct3.reduce((sum, v) => sum + pctToBps(v), 0),
    10000
  );

  // 7-way split also sums cleanly to 10000 bps
  const bps7 = splitEvenlyBps(7);
  assert.equal(bps7.length, 7);
  assert.equal(
    bps7.reduce((sum, v) => sum + v, 0),
    10000
  );
  assert.equal(formatBps(10000), "100.00%");
  assert.equal(pctToBps("33,34"), 3334);
  assert.equal(bpsToPct(3334), 33.34);
});

test("under and over share pool validation reports exact remaining basis points", () => {
  const underPool = validateSharePool(
    [
      { writerSharePct: 33.33 },
      { writerSharePct: 33.33 },
      { writerSharePct: 33.33 },
    ],
    "writerSharePct"
  );
  assert.equal(underPool.valid, false);
  assert.equal(underPool.status, "under");
  assert.equal(underPool.totalBps, 9999);
  assert.equal(underPool.remainingBps, 1);
  assert.equal(underPool.remainingPct, 0.01);
  assert.match(underPool.message, /0\.01%/);

  const overPool = validateSharePool(
    [{ masterSharePct: 60 }, { masterSharePct: 45.25 }],
    "masterSharePct"
  );
  assert.equal(overPool.valid, false);
  assert.equal(overPool.status, "over");
  assert.equal(overPool.totalBps, 10525);
  assert.equal(overPool.remainingBps, -525);
  assert.equal(overPool.remainingPct, -5.25);
  assert.match(overPool.message, /5\.25%/);

  const invalidPool = validateSharePool(
    [{ publishingSharePct: -10 }, { publishingSharePct: 110 }],
    "publishingSharePct"
  );
  assert.equal(invalidPool.valid, false);
  assert.equal(invalidPool.status, "invalid");
});

test("applyEvenSplit and mirrorWriterToPublishing helpers work accurately", () => {
  const contribs = [
    { legalName: "A", writerSharePct: 10, publishingSharePct: 0, masterSharePct: 50 },
    { legalName: "B", writerSharePct: 20, publishingSharePct: 0, masterSharePct: 50 },
    { legalName: "C", writerSharePct: 30, publishingSharePct: 0, masterSharePct: 0 },
  ];

  const evenWriters = applyEvenSplit(contribs, "writerSharePct");
  assert.deepEqual(
    evenWriters.map((c) => c.writerSharePct),
    [33.34, 33.33, 33.33]
  );
  assert.equal(validateSharePool(evenWriters, "writerSharePct").valid, true);

  const mirrored = mirrorWriterToPublishing(evenWriters);
  assert.deepEqual(
    mirrored.map((c) => c.publishingSharePct),
    [33.34, 33.33, 33.33]
  );
  assert.equal(validateSharePool(mirrored, "publishingSharePct").valid, true);

  // Subset split (only first 2 contributors split master)
  const subsetMaster = applyEvenSplit(mirrored, "masterSharePct", [0, 1]);
  assert.deepEqual(
    subsetMaster.map((c) => c.masterSharePct),
    [50, 50, 0]
  );
});

test("multi-track album propagation copies splits while keeping per-track titles and ISRCs", () => {
  const doc = normalizeDocument({
    artistName: "North Pier",
    releaseTitle: "Harbour Signals",
    tracks: [
      {
        workTitle: "Track One",
        isrc: "DK-ZZ9-26-00001",
        iswc: "T-012.345.678-9",
        mirrorPublishing: true,
        producerPointsNote: "3% net master points",
        contributors: [
          { legalName: "Writer One", writerSharePct: 60, masterSharePct: 50 },
          { legalName: "Writer Two", writerSharePct: 40, masterSharePct: 50 },
        ],
      },
      {
        workTitle: "Track Two",
        isrc: "DK-ZZ9-26-00002",
        iswc: "T-098.765.432-1",
        contributors: [
          { legalName: "Old Draft", writerSharePct: 100, publishingSharePct: 100, masterSharePct: 100 },
        ],
      },
    ],
  });

  const propagated = applyTrackSplitsToAll(doc, 0);
  assert.equal(propagated.tracks.length, 2);
  assert.equal(propagated.tracks[1].workTitle, "Track Two");
  assert.equal(propagated.tracks[1].isrc, "DK-ZZ9-26-00002");
  assert.equal(propagated.tracks[1].iswc, "T-098.765.432-1");
  assert.equal(propagated.tracks[1].producerPointsNote, "3% net master points");
  assert.equal(propagated.tracks[1].contributors.length, 2);
  assert.deepEqual(
    propagated.tracks[1].contributors.map((c) => [c.legalName, c.writerSharePct, c.publishingSharePct, c.masterSharePct]),
    [
      ["Writer One", 60, 60, 50],
      ["Writer Two", 40, 40, 50],
    ]
  );
  assert.equal(validateDocument(propagated).valid, true);
});

test("IPI/CAE, ISRC, and ISWC validation provide clean non-blocking hints", () => {
  assert.equal(validateIpiNumber("").valid, true);
  assert.equal(validateIpiNumber("").empty, true);
  assert.equal(validateIpiNumber("00123456789").valid, true);
  assert.equal(validateIpiNumber("123 456 789").valid, true);
  assert.equal(validateIpiNumber("12345").valid, false);
  assert.match(validateIpiNumber("12345").hint, /9 to 11 digits/);
  assert.equal(validateIpiNumber("ABC12345678").valid, false);

  assert.equal(validateIsrc("DK-ZZ9-26-00101").valid, true);
  assert.equal(validateIsrc("BAD-ISRC").valid, false);

  assert.equal(validateIswc("T-012.345.678-9").valid, true);
  assert.equal(validateIswc("T-123").valid, false);

  // Invalid IPI produces a hint but does not block track validity when shares sum to 100%
  const trackReport = validateTrack({
    workTitle: "Test Song",
    contributors: [
      {
        legalName: "Band Member",
        ipiNumber: "12345",
        writerSharePct: 100,
        publishingSharePct: 100,
        masterSharePct: 100,
      },
    ],
  });
  assert.equal(trackReport.valid, true);
  assert.equal(trackReport.hints.length, 1);
  assert.equal(trackReport.hints[0].code, "IPI_FORMAT_HINT");
});

test("printable HTML escapes unsafe input and includes legal disclaimer and signature lines", () => {
  const doc = normalizeDocument({
    artistName: 'Test <script>alert("x")</script> Band',
    releaseTitle: "Safe & Sound",
    workTitle: 'Song "A" <img src=x onerror=1>',
    producerPointsNote: "3% points <bold>separate</bold>",
    contributors: [
      {
        legalName: "Alice <O'Connor>",
        artistName: "Alice",
        role: "Songwriter",
        pro: "KODA",
        ipiNumber: "00123456789",
        publisherName: "Self & Co",
        email: "alice@example.org",
        writerSharePct: 100,
        publishingSharePct: 100,
        masterSharePct: 100,
      },
    ],
  });

  const html = renderPrintableSplitSheetHtml(doc, { standalone: true });
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("<img src=x"), false);
  assert.equal(html.includes("&lt;script&gt;"), true);
  assert.equal(html.includes("Alice &lt;O&#39;Connor&gt;"), true);
  assert.equal(html.includes(DISCLAIMER_TITLE), true);
  assert.equal(html.includes("Not Legal Advice"), true);
  assert.equal(html.includes("Signature"), true);
  assert.equal(html.includes("100.00%"), true);
});

test("toReleaseCreditsJson produces payload compatible with @tapetown-audio/release-credits", () => {
  const payload = toReleaseCreditsJson(PRESET_BAND_LABEL_PRODUCER.document);
  assert.equal(payload.format, "tapetown-release-credits");
  assert.equal(payload.schemaVersion, "1.0.0");
  assert.equal(payload.release.artistName, "Grey Fjord");
  assert.equal(payload.release.releaseTitle, "Low Tide Echoes (Example Album)");
  assert.equal(payload.release.releaseType, "Single");
  assert.equal(payload.release.label.name, "Harbour Tapes ApS");
  assert.equal(payload.release.studio.name, "Tapetown Studio, Aarhus");
  assert.equal(payload.release.studio.url, "https://www.tapetownstudio.com/");
  assert.equal(payload.release.tracks.length, 1);
  assert.equal(payload.release.tracks[0].isrc, "US-ZZ9-26-00601");
  assert.match(payload.release.tracks[0].note, /ISWC: T-044\.556\.677-8/);

  const producerCredit = payload.release.credits.find((c) => c.role === "producer");
  assert.ok(producerCredit);
  assert.equal(producerCredit.name, "Martin Bjerre");

  const musicianCredits = payload.release.credits.filter((c) => c.role === "musician");
  assert.equal(musicianCredits.length, 4);
  // Label / Investor is mapped to release.label, not duplicated as a musician credit
  assert.equal(
    payload.release.credits.some((c) => c.name === "Harbour Tapes"),
    false
  );
});

test("CSV export follows exact header and RFC-4180 escaping for commas and quotes", () => {
  const doc = normalizeDocument({
    workTitle: 'Rain, Fog & "Static"',
    contributors: [
      {
        legalName: 'Lind, Freja "F."',
        artistName: "Freja",
        role: "Songwriter",
        pro: "KODA",
        ipiNumber: "00123456789",
        publisherName: "North, Pier Publishing",
        writerSharePct: 100,
        publishingSharePct: 100,
        masterSharePct: 100,
      },
    ],
  });

  const csv = toCsv(doc);
  const lines = csv.trim().split("\n");
  assert.equal(
    lines[0],
    "track,legal_name,artist_name,role,pro,ipi,publisher,writer_pct,publishing_pct,master_pct"
  );
  assert.equal(
    lines[1],
    '"Rain, Fog & ""Static""","Lind, Freja ""F.""",Freja,Songwriter,KODA,00123456789,"North, Pier Publishing",100.00,100.00,100.00'
  );
});

test("plain-text summary and .splits.json round-trip serialization", () => {
  const original = getPresetDocument("equal-band");
  const json = serializeSplitsJson(original);
  const parsed = parseSplitsJson(json);

  assert.equal(parsed.ok, true);
  assert.equal(parsed.document.format, SPLITS_FORMAT_ID);
  assert.equal(parsed.document.schemaVersion, SPLITS_SCHEMA_VERSION);
  assert.deepEqual(parsed.document, original);

  const badJson = parseSplitsJson("{broken");
  assert.equal(badJson.ok, false);

  const summary = toPlainTextSummary(original);
  assert.match(summary, /STUDIO SPLIT SHEET SUMMARY/);
  assert.match(summary, /Sodium Lamps/);
  assert.match(summary, /Cold Pier/);
  assert.match(summary, /Not Legal Advice/);
  assert.equal(summary.includes("\u2014"), false);
});

test("all 3 presets and empty template validate cleanly to 100.00% across all pools", () => {
  assert.equal(PRESETS.length, 3);
  assert.equal(PRESET_EQUAL_BAND.document.tracks.length, 2);
  assert.equal(PRESET_PRINCIPAL_WRITER.document.tracks.length, 1);
  assert.equal(PRESET_BAND_LABEL_PRODUCER.document.tracks.length, 1);

  for (const preset of PRESETS) {
    const report = validateDocument(preset.document);
    assert.equal(report.valid, true, `Preset "${preset.id}" should be valid`);
    assert.equal(report.status, "valid");
    assert.equal(report.errors.length, 0);
    for (const tr of report.tracks) {
      assert.equal(tr.pools.writer.totalBps, 10000);
      assert.equal(tr.pools.publishing.totalBps, 10000);
      assert.equal(tr.pools.master.totalBps, 10000);
    }
  }

  const emptyDoc = createEmptyDocument();
  const emptyReport = validateDocument(emptyDoc);
  assert.equal(emptyReport.valid, true);
});
