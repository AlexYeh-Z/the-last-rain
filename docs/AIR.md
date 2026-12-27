# What happens when air takes time to get in?

[Methods](METHODS.md) · [Full C++17 calculation](../audit/air.cpp) · [Replay script](../audit/air.py) · [Published rows](../data/finite-air.csv)

Opening a narrow passage need not equalize pressure immediately. The main calculation asks whether an air path can open. The second asks how much gas can get through it while water is leaving. The same liquid properties and pinning factors enter both, so their agreement cannot substitute for an experiment.

![Peak and undisturbed late means from both calculations.](../figures/air.svg)

## Comparison on the same 512 settings

Each cell gives the instant result followed by the finite-flow result, in mL. Where small values round to zero, use the [full summary](../data/air-summary.json). Both designs already have a dry return. The 90 s challenge adds no second copy of that opening.

| Head and change | Left at 30 s | Largest late 5 s | Late, quiet | Late, air test |
| --- | ---: | ---: | ---: | ---: |
| Handheld, usual | 11.49 → 11.49 | 6.54 → 5.87 | 0.05 → 0.05 | 8.04 → 8.04 |
| Handheld, angle | 5.93 → 5.93 | 2.49 → 2.48 | 0 → 0 | 2.74 → 2.74 |
| Handheld, design | 2.25 → 2.25 | <0.01 → <0.01 | <0.01 → <0.01 | <0.01 → <0.01 |
| Handheld, both | 2.16 → 2.16 | <0.01 → <0.01 | <0.01 → <0.01 | <0.01 → <0.01 |
| Overhead, usual | 172.83 → 172.82 | 49.09 → 20.12 | 0.49 → 0.49 | 94.83 → 94.82 |
| Overhead, angle | 36.42 → 36.39 | 10.50 → 8.70 | 1.61 → 1.58 | 20.26 → 20.22 |
| Overhead, design | 44.70 → 54.82 | 2.74 → 5.20 | 11.98 → 22.09 | 11.98 → 22.09 |
| Overhead, both | 12.65 → 13.18 | 0.26 → 0.60 | 0.36 → 0.89 | 0.36 → 0.89 |

The air restriction can spread a release out while preserving its total volume. It can also push early drainage into the scoring window. For the combined overhead treatment the undisturbed late difference versus usual goes from −0.13 mL to +0.41 mL. Even the sign can depend on which question we ask.

### Do individual pairs agree?

For the overhead angle change, define the sign by a 0.01 mL tolerance on the largest late bin. Rows use instantaneous balance. Columns use finite flow.

| Instant ↓ / finite → | Smaller peak | Tied | Larger peak |
| --- | ---: | ---: | ---: |
| Smaller peak | 366 | 0 | **34** |
| Tied | 0 | 1 | 0 |
| Larger peak | 0 | 0 | 111 |

The extra 34 reversals occur because the reference release can also slow down. In **case 90**, both models give zero usual release, and both give a larger peak after tilting, 57.47 mL and 37.55 mL respectively. This is an illustrative counterexample selected after looking at the results. [All sign tables](../data/air-changes.csv)

## Equations and numerical procedure

Use the [same gallery](METHODS.md#2-make-geometry-comparable) and water resistance relation. The C++ implementation constructs its own port list, evaluates volume by integrating the full and partly wetted strips, and inverts by 45 bisections. Water volume `V` is in mL, chamber capacity is `C` and gas volume `G = C − V`. Pressure deficit `s` is measured as mm of water below atmospheric pressure. Set `A = 101325 × 1000 / (998 × 9.81)` mm. At shutoff, set `s = 0`. Assume ideal isothermal gas and incoming air at ambient density 1.2 kg/m³.

For each wet row compute the water-start head `Wᵢ = H − zᵢ + ℓ cos θ − water × Kᵢ`. Use the positive liquid root with excess `Wᵢ − s`. Define the gas barrier `Bᵢ` for each row.

- Wet rows use `max(H − zᵢ + air × Kᵢ, Wᵢ)`. The second term disallows simultaneous counterflow in the same bore.
- Exposed rows use `film × air × Kᵢ`.
- The optional dry path contributes its own area with zero threshold. Nominal diameter is 1.2 mm, independent of the water bores.

For total area `aᵢ` in mm² and `g` in mm/s², the incoming air rate measured at ambient pressure is

```text
Qair(s) = 0.62 × gain × Σ (aᵢ / 1000) √(2g × 998/1.2 × max(0, s − Bᵢ)).
```

The gain is normally 1. The low-pressure-drop orifice law is approximate. In ambient-volume units the gas content is `G(1 − s/A)`. Freeze the water level over one short step and solve the end pressure by 44 bisections. The scalar residual is

```text
Δt [Qwater(s) × (1 − s/A) − Qair(s)] + (s_old − s) G/A = 0.
```

For each trial pressure, cap the step at 0.12 s, the next scoring boundary, the next row exposure and a loss of 1/300 of capacity. Update `V` by the resulting water discharge. Copy the state, including the air deficit, at the challenge. The code exits an unchanging segment when water flow is under 10⁻⁹ mL/s and the pressure change is under 10⁻⁷ mm. The base solver has no tracked pressure state.

### What was changed independently?

| Panel | Cases per treatment | Change from the finite-flow replay |
| --- | ---: | --- |
| holdout | 512 | Nominal return and all held-out cases |
| stress | 128 | Wider independent parameter panel |
| refined | 64 | First 64 held-out cases with both step limits quartered |
| narrow | 128 | First 128 held-out cases with a 0.4 mm dry path |
| wide | 128 | Same 128 with a 2.4 mm path |
| slow | 128 | Same 128 with 15% of all baseline gas conductances |

With four arms and two families there are **8,704** records. Refinement changed the largest single overhead peak among matched runs by at most 0.235 mL and the 30 s inventory by at most 0.244 mL. The limited refinement subset cannot bound every case. In the design-only overhead arm the mean late catch on the matched 128 went from 74.31 mL with the narrow opening to 12.36 mL with the wide opening. The same 128 under reduced gas conductance gave 68.50 mL. [Variants with their matched references](../data/air-variants.csv)

These diameters probe sensitivity. An opening after shutoff is a boundary condition. There is no proposed air valve, sanitary barrier or pressure-rated product here. Cases with several liquid compartments, multiple trapped bubbles, closed elastomer tips or an attached hose need a different physical model.

## Rebuild

```sh
python3 audit/air.py --jobs 4
cmp build/finite-air.csv data/finite-air.csv
node study/finite.js
python3 audit/review.py
```

The first command leaves the published table untouched. The third recomputes summaries from the published table. To use locally changed raw data, see [reproduction](REPRODUCE.md).
