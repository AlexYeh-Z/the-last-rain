# Contributing

A useful negative result is a head for which the proposed change makes things worse. Issues and pull requests may be written in English or Chinese. 欢迎用中文提交对照数据、失败的例子或复现实验时遇到的问题。

## A home observation

Follow the [paired protocol](docs/PROTOCOL.md) using cool water and normal permitted adjustments only. A fixed head can supply event times without a second position. Explain how you recorded the ends of bursts, late releases, failed trials and the observation limit. Include the scale uncertainty, run duration and both favourable and adverse pairs. Describe whether the setup includes a flexible hose.

Keep raw logs under `local/` on your device. Review a redacted copy before sharing. Remove names, home details, faces, voices, private paths, serial numbers, time-of-day metadata and identifying photographs. Use a public issue only for information you intend to make public. Please do not propose drilling into installed equipment or disabling a valve.

## A model or code change

1. Record the version, family, panel, case ID, arm and solver. Include the smallest reproduction and the outcome that changes.
2. Keep measured data separate from simulations and fictional examples. Describe provenance and redistribution permission. Document units and missing or censored fields.
3. Preserve the released scenario panels when testing a new hypothesis. Choose parameters on a screening set and mark any analyses suggested by the test data as exploratory. Show changes to the early, quiet, burst and residual results separately.
4. Edit sources in `src/`, `study/`, `tools/`, `site/` or `audit/`. Add a test, follow [reproduction](docs/REPRODUCE.md) and keep visible wording in English and Chinese consistent. Avoid hand edits to generated figures, HTML and result tables.

Project contributions use the [MIT license](LICENSE). The bundled font uses the [SIL OFL](site/OFL.txt). Link to papers and manufacturer materials instead of copying them into the repository.
