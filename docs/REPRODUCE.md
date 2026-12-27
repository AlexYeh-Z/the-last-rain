# Rebuild and check the study

[Home](../README.md) · [Methods](METHODS.md) · [Data dictionary](DATA.md) · [Air-flow calculation](AIR.md)

## Read without installing

Save [index.html](https://github.com/AlexYeh-Z/the-last-rain/releases/download/v1.0.0/index.html) locally, then open it in a modern browser. GitHub’s source viewer displays the code. It does not execute the lab. The file contains the reader, font, solver, 512 inputs and summaries. Network access is unnecessary. Only explicitly followed links lead to external pages. The system needs a Chinese font to display Chinese.

The top sections and curve show an individual run of the instant model. Switch the 90 s event on or off. The lower table compares fixed panel means and can switch between models independently. Teal is the trial trace in the reader and the early discharge in the separate water-balance figure. Use the line style and the legend in each view.

## Core verification

Use Node.js 20 or newer, npm and optionally Python 3.9 or newer. No packages need to be installed for the following commands.

```sh
git clone https://github.com/AlexYeh-Z/the-last-rain.git
cd the-last-rain
git switch --detach v1.0.0
npm test
npm run verify
python3 audit/review.py
npm run example
```

- `npm test` checks the physics, conservation, input generation, paired analysis, replay of published results, examples, offline file, figures, fields, movie container and local documentation links.
- `npm run verify` regenerates **42 outputs** in a temporary directory, compares bytes with the repository and removes the temporary copy. This covers 29 derived data files, eight SVGs, four STLs and the lab. It reads the supplied C++ raw table. Recompute that separately below.
- `python3 audit/review.py` independently recovers selection from the screen tables, checks mass balance, repeats the primary paired intervals, verifies sign matrices and inspects each binary mesh. Use normal Python with assertions enabled. These checks test the published arithmetic, without validating the assumed wetting physics.
- `npm run example` reads the fictional example, which has six pairs, a mean late difference of about −5.17 g and two unresolved pairs at a 1 g bound.

The default case in the lab is an overhead head, 92% full, level versus 15°. At 30 s the display should read 178.5 and 21.4 mL. The counterexample shows case 90 at 92 s, with largest air-test bins of 0.0 and 57.5 mL. At rest or with reduced motion, click the timeline directly.

## Recompute the pressure paths

The independent replay needs a C++17 compiler on the path as `c++` or set `CXX` to the compiler executable. It uses the Python standard library.

```sh
python3 audit/air.py --quick
python3 audit/air.py --jobs 4
cmp build/finite-air.csv data/finite-air.csv
```

The quick check only writes `build/quick.csv`. The full comparison emits 8,704 rows, including sensitivity checks. The reference build used `-std=c++17 -O3 -ffp-contract=off`. Changes to math libraries, rounding or compiler can affect last digits. For discrepancies, join by panel, family, ID and arm. Compare water balances, unrounded differences and [resolution checks](../data/resolution.json) before interpreting a changed near-tie. A byte mismatch is still a mismatch.

### If you are changing the study

Work on a separate branch. The following commands regenerate tracked files. Keep the grids, constants in both solvers and Python panel sizes in sync. The current review and release checks deliberately expect the published panel sizes and examples.

```sh
node study/select.js
node study/evaluate.js
python3 audit/air.py --jobs 4 --refresh
npm run reproduce
python3 audit/review.py
```

`--refresh` replaces the raw finite-air table with a full run. `npm run reproduce` rewrites the derived outputs and runs tests. The order is selection, paired evaluation, sensitivity checks, pressure comparison, preference tests, drop packets, figures, plates and HTML. The separate `npm run build` only redraws figures and meshes and bundles the reader from existing results.

[study/protocol.json](../study/protocol.json) specifies the design and the sampling ranges. The scoring windows also appear in both solvers, the event logger, documents and plots. Treat a change of time basis as a new protocol requiring corresponding code changes.

## Optional publishing tools

The reference machine used Node 26.15.0 on macOS, Playwright 1.62.1, Sharp 0.35.5, @napi-rs/canvas 0.1.100 and pypdf 6.21.4. Use a current Node release compatible with these optional packages. No cloud renderer, image service or external font request is involved. The following examples use a POSIX shell.

```sh
npm install --no-save --no-package-lock playwright@1.62.1 sharp@0.35.5 @napi-rs/canvas@0.1.100
python3 -m venv .venv
.venv/bin/python -m pip install pypdf==6.21.4
npx playwright install chromium
npm run test:browser
npm run movies
PYTHON=.venv/bin/python npm run brief
```

Set `BROWSER_BIN` to a local Chrome, Chromium or Edge binary to skip the Chromium download. The scripts automatically choose an installed macOS Edge binary when present. Browser tests and printing run offline with the browser sandbox enabled. Use a regular OS account that supports the browser sandbox. A Noto Sans CJK SC or PingFang SC installation is needed for the Chinese print page.

- [Browser suite](../test/browser.js) uses 16 viewport widths, both languages, keyboard controls, plot and slider state, counterexample, file import, local downloads, timed marks, an empty run, a completed zero-mark run, print and reduced motion. Set `SNAPSHOT_DIR=build/screens` for seven review captures.
- [Movie builder](../tools/movies.js) draws 152 frames at 848 × 662 for each of four lossless animated WebPs. Run `node tools/movies.js --preview` to inspect stills. The fixed-width timer shows elapsed model seconds. The renderer dwells at major boundaries and skips empty intervals. Image metadata stores the source. Fonts and graphics backends affect exact pixels.
- [Print builder](../tools/brief.js) places the diagrams and means in [eight print sections](../site/brief.html), verifies margins and prepares cell coordinates. [tools/forms.py](../tools/forms.py) adds 48 blank fields on page 7, fills a disposable copy, saves, reopens and checks widget values and appearance streams. The release PDF is the blank copy. Review printed pages if changing fonts. PDF metadata and subset fonts make byte identity across systems unlikely.

## Check a downloaded bundle

The release includes the standalone HTML, blank PDF, source bundle and a SHA-256 file covering **the named project bundle**. GitHub’s separate automatically generated source archives have different bytes.

```sh
shasum -a 256 -c the-last-rain-v1.0.0.zip.sha256
unzip the-last-rain-v1.0.0.zip
cd the-last-rain
npm test
npm run verify
```

The bundle contains the public project files under one folder. It excludes Git history, dependency caches, local measurements and build scratch files.
