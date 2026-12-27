# Reading the files

[Study](../README.md) · [Methods](METHODS.md) · [Rebuild](REPRODUCE.md)

All files in [data](../data) are simulated inputs, model outputs or numerical checks. The one external stopping-height comparison is labelled in [bottle.json](../data/bottle.json). CSV uses UTF-8, commas and a header. Blank times mean the threshold was never observed. Keep the panel name with an ID. The 90th test case and an intervention at 90 s are unrelated.

## Find the case

1. Look up `id` in [holdout-inputs.csv](../data/holdout-inputs.csv). IDs start at 1. The default movie settings are a separate example, `standard` in [src/drain.js](../src/drain.js).
2. Match `family,id,arm` in [holdout.csv](../data/holdout.csv). `hand` and `rain` are handheld and overhead. `asFound` keeps the baseline geometry and sampled angle. `park` uses the selected angle. `design` keeps the sampled angle and changes geometry and air return. `both` combines them.
3. Compare the same keys in [finite-air.csv](../data/finite-air.csv) with `panel=holdout`. Row order differs between engines. Use IDs for joins.
4. For [stress-inputs.csv](../data/stress-inputs.csv) use [stress.csv](../data/stress.csv) and `panel=stress` instead. Do not combine the two panels.

### Input columns

| Columns | Meaning |
| --- | --- |
| `scale, gapScale, boreScale` | Common plan scale, chamber depth multiplier and nominal hole diameter multiplier |
| `fill` | Initial bulk fraction of capacity |
| `water, air, film` | Water pinning, wet air entry and remaining film on an exposed hole, all dimensionless |
| `cd, jet` | Water discharge coefficient and effective passage length in mm |
| `sigma, nu` | Surface tension in N/m and kinematic viscosity in mm²/s |
| `warp` | Signed rise deviation in mm |
| `angleHand, angleRain` | Absolute starting face angles in degrees |
| `errorHand, errorRain` | Offsets to target angle in degrees before clipping |

### Per-run outputs

All water quantities are mL. All times are seconds. Quantities are computed before rounding. CSV exports retain up to nine decimal places to support software comparisons.

| Field | Interpretation |
| --- | --- |
| `init, early, v30` | Initial charge, amount released through 30 s and inventory at 30 s |
| `late, left` | Undisturbed discharge from 30–330 s and residual at 330 s |
| `challenged, leftOpen` | Same with the dry air path available from 90 s |
| `peakStill, peakOpen, peak5` | Largest late 5 s bin for each branch and the larger of those two |
| `extra5` | Additional discharge in the first 5 s of the challenge relative to the quiet branch |
| `before, first5` | Inventory at the trigger and absolute discharge in the following 5 s on the challenge branch, main solver only |
| `loss` | Dimensionless `(v30 + peak5)/init` |
| `t95, t95Open` | First time residual falls to 5% or less in each branch, main solver only |
| `suction30` | Pressure deficit in mm of water at 30 s, finite solver only |

[holdout.json](../data/holdout.json) and [stress.json](../data/stress.json) report each mean, average per-run share and paired comparisons. `t95By30` and `t95Reached` count unforced runs reaching 95% by 30 and 330 s. `reachesAfterAir` counts all cases reaching that threshold in the air-test branch, including cases already there. `t95MedianAmongReached` excludes all censored times. `lateOverPointOne` counts undisturbed late discharge above 0.1 mL. `silentButHeld` counts less than 0.1 mL late with over half of the starting volume still inside at the end.

A `park-asFound` delta is the paired average of park minus usual. `low,high` are resampled percentiles, `down,tie,up` use a tolerance of 0.01 mL or 10⁻⁷ for loss. `dominates` counts a clear improvement in either primary metric with neither clearly worse. `interaction` is the mean of both minus angle minus design plus usual. [Holdout exceptions](../data/holdout-exceptions.csv) and [stress exceptions](../data/stress-exceptions.csv) include each changed arm with a worsening over 0.01 mL in any of v30, peak5, late or challenged. An ID may occur several times.

## Index of other tables

| Files | Contents |
| --- | --- |
| [Screen inputs](../data/screen-inputs.csv), [parking](../data/parking.csv), [switches](../data/switches.csv) | 96 inputs, 32 static targets and 96 two-stage schedules. First and final angles in degrees, switch after the stated seconds. |
| [Structures](../data/structures.csv), [selected](../data/selected.json) | 384 profiles. Fall in mm, span as fraction of length, edge as diameter ratio, vent boolean, moment relative to reference, eligibility 0 or 1. IDs restart per family. |
| [Angle check](../data/angle-check.csv), [by start](../data/by-start.csv) | 31 test angles per family and five starting-angle intervals with paired counts. Same holdout, never used for selection. |
| [Controls](../data/controls.csv), [wait](../data/wait.csv) | Component changes, half and full angles, return-to-level schedule and reversed slope. At each cut, held and airBranch are inventories. Future is unforced volume still to fall through 330 s. movingOverPointOne counts cases over 0.1 mL in that future. |
| [Sensitivity](../data/sensitivity.csv), [trigger](../data/trigger.csv) | 17 physical variants and seven trigger times, first 128 held-out inputs. See [overrides](../study/challenge.js). |
| [Resolution](../data/resolution.json), [drops](../data/drops.csv) | Main step refinement and 48 drop packet checks. potential is capacity across tips. finalDrips is the undetached amount in the unforced branch. |
| [Winner stability](../data/winner-stability.csv), [preferences](../data/preferences.csv) | Resampled wins and alternative screening losses `(v30 + peakWeight × peak5 + quietLateWeight × late)/init`. |
| [Air summary](../data/air-summary.json), [changes](../data/air-changes.csv), [variants](../data/air-variants.csv) | Finite pressure means, paired changes, sign tables by instant sign and 32 matched subset checks. Ref uses the same IDs at nominal finite settings. |
| [Air weights](../data/air-weights.csv), [ties](../data/ties.csv) | Branch mixtures at 1% steps, changed arm minus usual, and analytic crossover weight. Blank means no strict sign crossing. |

## Field files

[Blank CSV](../examples/blank.csv) and [fictional CSV](../examples/synthetic.csv) use `pair,order,arm,early_g,late_g,recovery_g,tail`. The six pairs are AB, BA, BA, AB, AB, BA. Net masses are decimal grams, 0–5000, no grouping or unit suffix. Recovery is either present in every row or blank throughout. Tail is 0 or 1 for activity during the final 30 seconds. These data do not enter the synthetic summaries.

The lab exports `rain-setup.json` with inputs, trial geometry, actual angle, displayed whole second and both outcome branches. `rain-events.json` holds the observation length, live or manual origin, whether the document was hidden, and increasing mark times plus timing diagnostics. Manual input assumes a complete 330 s observation. Neither export contains an account name, timestamp or network destination. [Protocol](PROTOCOL.md)
