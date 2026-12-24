# Split Sheet Builder (`@tapetown-audio/split-sheet`)

A split sheet records who wrote a song and who owns the recording, in percentages that everyone signs. Use it at [splits.tapetownstudio.com](https://splits.tapetownstudio.com/).

Zero-account, browser-local songwriting, publishing, and master-recording split-sheet builder and printable PDF generator for independent bands leaving a studio session.

Live tool: https://splits.tapetownstudio.com/

Built at [Tapetown Studio](https://www.tapetownstudio.com/) (Rasmus Bredvig, producer and mixing engineer, and Gustav Scheel, mixing and mastering engineer). MIT open source.

## Features

- **Three distinct 100.00% pools**:
  1. **Writer's Share** (Composition, sums to `100.00%`)
  2. **Publishing Share** (Composition, sums to `100.00%`, with a 1-click **Mirror Writer -> Publishing** toggle for self-published bands)
  3. **Master Rights Ownership** (Sound Recording, sums to `100.00%`, kept separate from composition so band members, indie labels, or investors can hold different master splits)
- **Exact integer basis-point math (`10000` bps = `100.00%`)**: Handles 3-way and N-way splits cleanly (`33.34 / 33.33 / 33.33 = 100.00%`) with clear `valid` / `under` / `over` status and exact remaining percentage.
- **Single Track or Multi-Track EP / Album Pack**: Add multiple songs, apply identical band splits across all tracks in 1 click, then tweak co-writes per song.
- **PRO & IPI/CAE Support**: Built-in list for KODA, STIM, TONO, PRS, ASCAP, BMI, GEMA, SOCAN, APRA AMCOS, SACEM, and Other / None, plus non-blocking 9 to 11 digit IPI/CAE, ISRC, and ISWC format hints.
- **Producer Points Addendum**: Keeps producer royalty points and studio fees separate from songwriting equity.
- **Direct Release Credits Handoff**: Exports JSON directly compatible with `@tapetown-audio/release-credits` ([credits.tapetownstudio.com](https://credits.tapetownstudio.com/)).
- **Exports**: Ink-friendly black-and-white printable PDF (`@media print`), `.splits.json` v1 save/load, RFC-4180 `.csv` to copy from when registering songs, and plain-text `SESSION_SPLITS.txt` archive summary.
- **100% Browser-Local**: Zero servers, zero logins, zero stored personal data, zero tracking scripts.

## Repository Structure

```text
packages/core/
  src/
    schema.js      # .splits.json v1 normalizer, 10000-bps math, pool & format validation
    exporters.js   # Printable HTML/PDF renderer, Release Credits handoff, CSV, plain text
    presets.js     # 3 indie-band presets (equal split, principal writer, label 50/50 + points)
    index.js       # Public ESM barrel export
    index.d.ts     # TypeScript declarations
  test/
    split-sheet.test.js
site/
  build.mjs        # Syncs packages/core/src -> site/public/core
  wrangler.jsonc   # Cloudflare Workers static assets config (splits.tapetownstudio.com)
  public/          # Static workbench UI (HTML, CSS, JS, self-hosted fonts, llms.txt)
```

## Local Development & Verification

```bash
# Sync core ESM modules into site/public/core
node site/build.mjs

# Run unit tests (Node.js 18+ built-in test runner, zero dependencies)
node --test packages/core/test/split-sheet.test.js

# Serve locally
npm run dev
```

## Library Usage (`@tapetown-audio/split-sheet`)

```js
import {
  getPresetDocument,
  validateDocument,
  renderPrintableSplitSheetHtml,
  toReleaseCreditsJson,
  toCsv,
  toPlainTextSummary,
} from "@tapetown-audio/split-sheet";

const doc = getPresetDocument("equal-band");
const report = validateDocument(doc);
const printableHtml = renderPrintableSplitSheetHtml(doc, { standalone: true });
const creditsHandoff = toReleaseCreditsJson(doc);
const csv = toCsv(doc);
const text = toPlainTextSummary(doc);
```

## Disclaimer

Split Sheet Builder is an informational studio documentation template and is not legal advice. For formal publishing contracts, record label agreements, or buyouts, consult a qualified music or entertainment attorney in your jurisdiction.

## License

MIT License. Copyright (c) 2026 Tapetown Studio.
