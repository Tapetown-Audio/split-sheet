import { normalizeDocument } from "./schema.js";

/**
 * Preset 1: 4-Piece Indie Band (Equal Split)
 * All 4 members split Composition (Writer & Publishing) and Master 25% each.
 * Includes 2 tracks to demonstrate multi-track EP/album handling.
 */
export const PRESET_EQUAL_BAND = Object.freeze({
  id: "equal-band",
  name: "4-Piece Indie Band (Equal Split)",
  shortName: "4-Piece Equal Split",
  description:
    "Four band members split Composition (Writer and Publishing) and Master Recording equally at 25.00% each, self-published.",
  document: normalizeDocument({
    artistName: "North Pier",
    releaseTitle: "Harbour Signals (Example EP)",
    recordingDates: "2026-10-12 to 2026-10-15",
    recordingStudio: "Tapetown Studio, Aarhus",
    governingNote: "Denmark (informational band studio split summary)",
    producerPointsNote:
      "Flat session recording and mixing fee paid in full. Zero producer royalty points on composition or master.",
    mirrorPublishing: true,
    tracks: [
      {
        id: "track-1",
        workTitle: "Sodium Lamps",
        isrc: "DK-ZZ9-26-00401",
        iswc: "T-012.345.678-9",
        mirrorPublishing: true,
        contributors: [
          {
            id: "np-1",
            legalName: "Freja Lind",
            artistName: "Freja Lind",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "00123456789",
            publisherName: "Self-Published",
            email: "freja@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np-2",
            legalName: "Kasper Nissen",
            artistName: "Kasper Nissen",
            role: "Composer",
            pro: "KODA",
            ipiNumber: "00234567890",
            publisherName: "Self-Published",
            email: "kasper@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np-3",
            legalName: "Maja Holm",
            artistName: "Maja Holm",
            role: "Performer",
            pro: "PRS",
            ipiNumber: "00345678901",
            publisherName: "Self-Published",
            email: "maja@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np-4",
            legalName: "Jonas Vester",
            artistName: "Jonas Vester",
            role: "Performer",
            pro: "ASCAP",
            ipiNumber: "00456789012",
            publisherName: "Self-Published",
            email: "jonas@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
        ],
      },
      {
        id: "track-2",
        workTitle: "Cold Pier",
        isrc: "DK-ZZ9-26-00402",
        iswc: "",
        mirrorPublishing: true,
        contributors: [
          {
            id: "np2-1",
            legalName: "Freja Lind",
            artistName: "Freja Lind",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "00123456789",
            publisherName: "Self-Published",
            email: "freja@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np2-2",
            legalName: "Kasper Nissen",
            artistName: "Kasper Nissen",
            role: "Composer",
            pro: "KODA",
            ipiNumber: "00234567890",
            publisherName: "Self-Published",
            email: "kasper@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np2-3",
            legalName: "Maja Holm",
            artistName: "Maja Holm",
            role: "Performer",
            pro: "PRS",
            ipiNumber: "00345678901",
            publisherName: "Self-Published",
            email: "maja@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
          {
            id: "np2-4",
            legalName: "Jonas Vester",
            artistName: "Jonas Vester",
            role: "Performer",
            pro: "ASCAP",
            ipiNumber: "00456789012",
            publisherName: "Self-Published",
            email: "jonas@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 25,
          },
        ],
      },
    ],
  }),
});

/**
 * Preset 2: Principal Songwriter + Full Band Master
 * Primary writer holds 70% composition with a 30% co-writer, while all 4 band members
 * share Master Recording ownership equally at 25% each.
 */
export const PRESET_PRINCIPAL_WRITER = Object.freeze({
  id: "principal-writer",
  name: "Principal Songwriter + Full Band Master",
  shortName: "Principal Songwriter + Band Master",
  description:
    "Primary writer (70%) and co-writer (30%) split Composition; all four band members share Master Recording rights equally at 25.00% each.",
  document: normalizeDocument({
    artistName: "Glass Canal",
    releaseTitle: "Winter Static (Example Single)",
    recordingDates: "2026-11-02 to 2026-11-04",
    recordingStudio: "Tapetown Studio, Aarhus",
    governingNote: "Informational band studio record",
    producerPointsNote: "No producer points attached to this recording.",
    mirrorPublishing: true,
    tracks: [
      {
        id: "track-1",
        workTitle: "Winter Static",
        isrc: "GB-ZZ9-26-00501",
        iswc: "T-098.765.432-1",
        mirrorPublishing: true,
        contributors: [
          {
            id: "gc-1",
            legalName: "Clara Sorensen",
            artistName: "Clara Sorensen",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "00567890123",
            publisherName: "Self-Published",
            email: "clara@example.org",
            writerSharePct: 70,
            publishingSharePct: 70,
            masterSharePct: 25,
          },
          {
            id: "gc-2",
            legalName: "Henrik Dalgaard",
            artistName: "Henrik Dalgaard",
            role: "Composer",
            pro: "STIM",
            ipiNumber: "00678901234",
            publisherName: "Self-Published",
            email: "henrik@example.org",
            writerSharePct: 30,
            publishingSharePct: 30,
            masterSharePct: 25,
          },
          {
            id: "gc-3",
            legalName: "Signe Krogh",
            artistName: "Signe Krogh",
            role: "Performer",
            pro: "Other / None",
            ipiNumber: "",
            publisherName: "",
            email: "signe@example.org",
            writerSharePct: 0,
            publishingSharePct: 0,
            masterSharePct: 25,
          },
          {
            id: "gc-4",
            legalName: "Lukas Bruun",
            artistName: "Lukas Bruun",
            role: "Performer",
            pro: "Other / None",
            ipiNumber: "",
            publisherName: "",
            email: "lukas@example.org",
            writerSharePct: 0,
            publishingSharePct: 0,
            masterSharePct: 25,
          },
        ],
      },
    ],
  }),
});

/**
 * Preset 3: Indie Band + Label 50/50 Master + Producer Points
 * Band keeps 100% composition/publishing; Master split 50% Indie Label / 50% Band,
 * with a separate 3% producer-points note outside composition equity.
 */
export const PRESET_BAND_LABEL_PRODUCER = Object.freeze({
  id: "band-label-producer",
  name: "Indie Band + Label 50/50 Master + Producer Points",
  shortName: "Band + Indie Label + Producer Points",
  description:
    "Band retains 100% Composition and Publishing; Master Recording is split 50% Indie Label and 50% Band (12.50% per member), with a separate 3% producer-points note.",
  document: normalizeDocument({
    artistName: "Grey Fjord",
    releaseTitle: "Low Tide Echoes (Example Album)",
    recordingDates: "2026-09-18 to 2026-09-25",
    recordingStudio: "Tapetown Studio, Aarhus",
    governingNote: "Independent net-profit label split reference",
    producerPointsNote:
      "Producer receives 3% of net master receipts (3 points) after agreed studio recoupment, accounted strictly from the Master Recording side and kept separate from composition equity (0% songwriting/publishing).",
    mirrorPublishing: true,
    tracks: [
      {
        id: "track-1",
        workTitle: "Low Tide Echoes",
        isrc: "US-ZZ9-26-00601",
        iswc: "T-044.556.677-8",
        mirrorPublishing: true,
        contributors: [
          {
            id: "gf-1",
            legalName: "Nora Albrechtsen",
            artistName: "Nora Albrechtsen",
            role: "Songwriter",
            pro: "KODA",
            ipiNumber: "00789012345",
            publisherName: "Self-Published",
            email: "nora@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 12.5,
          },
          {
            id: "gf-2",
            legalName: "Emil Lindholm",
            artistName: "Emil Lindholm",
            role: "Composer",
            pro: "TONO",
            ipiNumber: "00890123456",
            publisherName: "Self-Published",
            email: "emil.l@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 12.5,
          },
          {
            id: "gf-3",
            legalName: "Astrid Mikkelsen",
            artistName: "Astrid Mikkelsen",
            role: "Lyricist",
            pro: "PRS",
            ipiNumber: "00901234567",
            publisherName: "Self-Published",
            email: "astrid@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 12.5,
          },
          {
            id: "gf-4",
            legalName: "Oscar Vinding",
            artistName: "Oscar Vinding",
            role: "Performer",
            pro: "BMI",
            ipiNumber: "00912345678",
            publisherName: "Self-Published",
            email: "oscar@example.org",
            writerSharePct: 25,
            publishingSharePct: 25,
            masterSharePct: 12.5,
          },
          {
            id: "gf-5",
            legalName: "Harbour Tapes ApS",
            artistName: "Harbour Tapes",
            role: "Label / Investor",
            pro: "Other / None",
            ipiNumber: "",
            publisherName: "",
            email: "label@example.org",
            writerSharePct: 0,
            publishingSharePct: 0,
            masterSharePct: 50,
          },
          {
            id: "gf-6",
            legalName: "Martin Bjerre",
            artistName: "Martin Bjerre",
            role: "Producer",
            pro: "KODA",
            ipiNumber: "",
            publisherName: "",
            email: "producer@example.org",
            writerSharePct: 0,
            publishingSharePct: 0,
            masterSharePct: 0,
          },
        ],
      },
    ],
  }),
});

export const PRESETS = Object.freeze([
  PRESET_EQUAL_BAND,
  PRESET_PRINCIPAL_WRITER,
  PRESET_BAND_LABEL_PRODUCER,
]);

/**
 * Return a deep-cloned document for a preset ID (defaults to PRESET_EQUAL_BAND).
 * @param {string} presetId
 * @returns {object}
 */
export function getPresetDocument(presetId) {
  const found = PRESETS.find((p) => p.id === presetId) || PRESET_EQUAL_BAND;
  return normalizeDocument(JSON.parse(JSON.stringify(found.document)));
}
