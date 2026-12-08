export type ContributorRole =
  | "Songwriter"
  | "Composer"
  | "Lyricist"
  | "Performer"
  | "Producer"
  | "Featured Artist"
  | "Label / Investor";

export type ProAffiliation =
  | "KODA"
  | "STIM"
  | "TONO"
  | "PRS"
  | "ASCAP"
  | "BMI"
  | "GEMA"
  | "SOCAN"
  | "APRA AMCOS"
  | "SACEM"
  | "Other / None";

export type ShareField =
  | "writerSharePct"
  | "publishingSharePct"
  | "masterSharePct";

export type PoolStatus = "valid" | "under" | "over" | "invalid";

export interface ContributorInput {
  id?: string;
  legalName?: string;
  artistName?: string;
  role?: ContributorRole | string;
  pro?: ProAffiliation | string;
  ipiNumber?: string;
  publisherName?: string;
  email?: string;
  writerSharePct?: number | string;
  publishingSharePct?: number | string;
  masterSharePct?: number | string;
}

export interface ContributorSplit {
  id: string;
  legalName: string;
  artistName: string;
  role: ContributorRole;
  pro: string;
  ipiNumber: string;
  publisherName: string;
  email: string;
  writerSharePct: number;
  publishingSharePct: number;
  masterSharePct: number;
}

export interface TrackSplitInput {
  id?: string;
  workTitle?: string;
  isrc?: string;
  iswc?: string;
  recordingDates?: string;
  recordingStudio?: string;
  producerPointsNote?: string;
  mirrorPublishing?: boolean;
  contributors?: ContributorInput[];
}

export interface TrackSplit {
  id: string;
  workTitle: string;
  isrc: string;
  iswc: string;
  recordingDates: string;
  recordingStudio: string;
  producerPointsNote: string;
  mirrorPublishing: boolean;
  contributors: ContributorSplit[];
}

export interface SplitSheetDocumentInput {
  format?: string;
  schemaVersion?: string;
  artistName?: string;
  releaseTitle?: string;
  recordingDates?: string;
  recordingStudio?: string;
  governingNote?: string;
  producerPointsNote?: string;
  mirrorPublishing?: boolean;
  /** Optional single-track shorthand fields */
  workTitle?: string;
  isrc?: string;
  iswc?: string;
  contributors?: ContributorInput[];
  /** Multi-track pack array */
  tracks?: TrackSplitInput[];
}

export interface SplitSheetDocument {
  format: "tapetown-split-sheet";
  schemaVersion: string;
  artistName: string;
  releaseTitle: string;
  recordingDates: string;
  recordingStudio: string;
  governingNote: string;
  producerPointsNote: string;
  mirrorPublishing: boolean;
  tracks: TrackSplit[];
}

export interface FormatValidationResult {
  valid: boolean;
  empty: boolean;
  normalized?: string;
  formatted?: string;
  hint: string;
}

export interface SharePoolValidation {
  field: ShareField;
  totalBps: number;
  totalPct: number;
  remainingBps: number;
  remainingPct: number;
  status: PoolStatus;
  valid: boolean;
  message: string;
}

export interface ValidationMessage {
  code: string;
  trackIndex: number;
  contributorIndex?: number;
  field: string;
  message: string;
}

export interface TrackValidationReport {
  trackIndex: number;
  workTitle: string;
  valid: boolean;
  status: PoolStatus;
  pools: {
    writer: SharePoolValidation;
    publishing: SharePoolValidation;
    master: SharePoolValidation;
  };
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
  hints: ValidationMessage[];
}

export interface DocumentValidationReport {
  valid: boolean;
  status: PoolStatus;
  trackCount: number;
  validTrackCount: number;
  tracks: TrackValidationReport[];
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
  hints: ValidationMessage[];
}

export interface ParseSplitsResult {
  ok: boolean;
  document?: SplitSheetDocument;
  error?: string;
}

export interface SplitSheetPreset {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly document: SplitSheetDocument;
}

export interface RenderPrintableOptions {
  standalone?: boolean;
  trackIndex?: number | null;
}

export const SPLITS_FORMAT_ID: "tapetown-split-sheet";
export const SPLITS_SCHEMA_VERSION: string;
export const TOTAL_BPS: 10000;
export const CONTRIBUTOR_ROLES: readonly ContributorRole[];
export const PRO_OPTIONS: readonly ProAffiliation[];
export const SHARE_FIELDS: readonly ShareField[];
export const DISCLAIMER_TITLE: string;
export const DISCLAIMER_TEXT: string;

export const PRESET_EQUAL_BAND: Readonly<SplitSheetPreset>;
export const PRESET_PRINCIPAL_WRITER: Readonly<SplitSheetPreset>;
export const PRESET_BAND_LABEL_PRODUCER: Readonly<SplitSheetPreset>;
export const PRESETS: readonly Readonly<SplitSheetPreset>[];

export function sanitizeSingleLine(value: unknown): string;
export function sanitizeMultiLine(value: unknown): string;
export function pctToBps(value: unknown): number;
export function bpsToPct(bps: number): number;
export function formatBps(bps: number): string;
export function formatPct(pct: unknown): string;
export function splitEvenlyBps(count: number, totalBps?: number): number[];
export function splitEvenlyPct(count: number): number[];
export function validateIpiNumber(raw: unknown): FormatValidationResult;
export function validateIsrc(raw: unknown): FormatValidationResult;
export function validateIswc(raw: unknown): FormatValidationResult;
export function normalizeContributor(input?: ContributorInput, index?: number): ContributorSplit;
export function mirrorWriterToPublishing(contributors?: ContributorInput[]): ContributorSplit[];
export function applyEvenSplit(
  contributors?: ContributorInput[],
  field?: ShareField,
  indices?: number[] | null
): ContributorSplit[];
export function normalizeTrack(
  input?: TrackSplitInput,
  index?: number,
  docDefaults?: { mirrorPublishing?: boolean }
): TrackSplit;
export function normalizeDocument(input?: SplitSheetDocumentInput): SplitSheetDocument;
export function createEmptyDocument(): SplitSheetDocument;
export function applyTrackSplitsToAll(
  docInput: SplitSheetDocumentInput,
  sourceTrackIndex?: number
): SplitSheetDocument;
export function validateSharePool(
  contributors?: ContributorInput[],
  field?: ShareField
): SharePoolValidation;
export function validateTrack(
  trackInput?: TrackSplitInput,
  trackIndex?: number
): TrackValidationReport;
export function validateDocument(docInput?: SplitSheetDocumentInput): DocumentValidationReport;
export function serializeSplitsJson(docInput: SplitSheetDocumentInput): string;
export function parseSplitsJson(jsonText: string): ParseSplitsResult;

export function escapeHtml(value: unknown): string;
export function escapeCsvField(value: unknown): string;
export function renderPrintableSplitSheetHtml(
  docInput: SplitSheetDocumentInput,
  options?: RenderPrintableOptions
): string;
export function toReleaseCreditsJson(docInput: SplitSheetDocumentInput): Record<string, unknown>;
export function formatReleaseCreditsJson(docInput: SplitSheetDocumentInput): string;
export function toPlainTextSummary(docInput: SplitSheetDocumentInput): string;
export function toCsv(docInput: SplitSheetDocumentInput): string;
export function getPresetDocument(presetId: string): SplitSheetDocument;
