# What we calculated

[Home](../README.md) · [Finite air flow](AIR.md) · [Field protocol](PROTOCOL.md) · [Sources and assumptions](SOURCES.md)

The question is conditional. Given a connected, partially filled chamber at shutoff, how can angle and layout move water into the first 30 s while limiting a later burst? This is a reduced-order free-surface and pressure calculation. There are no observations of household outcomes in the fit or test panels.

## 1. Set the clock before ranking

[The machine-readable plan](../study/protocol.json) specifies the grids, ranges, seeds, scoring rule and windows. It is part of this release. There is no independent, time-stamped preregistration.

1. At `t = 0` the water supply is off. The gallery contains `V₀` mL. No valve, pipe or hose can add water. A new position applies instantaneously, with the same bulk volume. The normal arm keeps the sampled starting angle.
2. At 30 s record `V₃₀`, the water left. The early discharge is `V₀ − V₃₀`.
3. At 90 s continue two copies. Leave one undisturbed. In the other, force access to room air through 330 s. Where the design already includes this route, opening it again has no effect. The challenge models loss of an air barrier at a known instant. It does not estimate a spontaneous delay, pressure transient at the valve or frequency of failure.
4. In each branch record late discharge `V₃₀ − V₃₃₀` and residual `V₃₃₀`. Check the identity `early + late + residual = V₀`. The first five seconds of the intervention and the extra amount versus its undisturbed twin are separate outputs.
5. Divide 30–330 s into 60 fixed bins of 5 s. For each setting let `P₅` be the largest volume difference over the 120 bins from the two branches. Take this maximum before averaging. Peaks straddling bin boundaries can appear smaller. Individual drips, sound and instantaneous force are outside this metric.

The primary score is the arithmetic mean of `(V₃₀ + P₅) / V₀`. A lower score favours both a small remaining charge and a small worst burst. The burst comes out of that charge, so this deliberately counts it twice. Scores can exceed 1. It gives a 10 mL chamber the same influence as a 100 mL one after normalization. Reported means in mL instead give absolute sizes. Neither is the probability of a wet towel.

**An alternative question** asks only what actually falls late. For any weight `p` from zero to one, we report `(1 − p) × late + p × challenged`. For overhead parking the average change runs from +1.129 to −74.579 mL, crossing zero at 0.01491. The lab slider weights possible outcomes. No measured event rate is available. The slider does not change the upper animation.

## 2. Make geometry comparable

| Nominal quantity | Handheld | Overhead |
| --- | ---: | ---: |
| Length × width × depth, mm | 92 × 60 × 8 | 210 × 154 × 6 |
| Capacity, mL | 44.16 | 194.04 |
| Rows × outlets per row | 12 × 5 | 20 × 9 |
| Round opening diameter, mm | 1.25 | 1.05 |
| Usual angle in normal panel | 4° to 55° | −3° to 3° |
| Available trial targets | 0° to 75° by 5° | 0° to 15° by 1° |
| Targeting error, before clipping | ±3° | ±1.2° |

These are constructed chambers. The nominal sizes and allowed angles are study choices. Each family uses the same construction across all arms. A common multiplier scales both plan dimensions `L,W`. Separate multipliers set depth `T` and bore diameter `d`. The fill fraction multiplies `C = LWT / 1000` in mL. The baseline spans the middle 90% of the length. At 0° the outside face is level with the spray directed down. Positive tilt and positive internal rise reinforce one another. Negative tilt swaps the low edge and can oppose an internal rise.

Let `n` be the number of rows and `m` the holes in each. Row `i = 0,…,n−1` lies at fraction `fᵢ = 0.5 + span × (i/(n−1) − 0.5)`. The two end rows use `d × edge`. Every other row uses `d × √((n − 2 edge²)/(n − 2))`. This keeps total bore area constant. Row plan area is `Aᵢ = m π dᵢ² / 4`.

An internal fall `b` adds height linearly along the length to both the ceiling and the floor. This shear keeps the depth along the original body normal fixed. No extra water capacity is created. The nominal head must accommodate additional outer depth. A small signed manufacturing deviation `w` is also shared across the pair. Write

```text
R = |L sin θ + (b + w) cos θ|
D = T cos θ
a = max(R,D)     c = min(R,D)
zᵢ = R fᵢ
```

Order the symmetric rows from the lower end. The exact submerged fraction at free-surface height `H` above the low inside corner is the CDF of two independent uniform coordinates with vertical spans `a` and `c`. For `0 < H < a+c`,

```text
F(H) = H²/(2ac)                   for H < c
     = (H − c/2)/a               for c ≤ H ≤ a
     = 1 − (a+c−H)²/(2ac)        otherwise
V(H) = C F(H)
```

Outside the chamber use 0 or 1. When `c = 0` the middle rule alone applies. The JavaScript solver inverts those pieces analytically. The [second solver](AIR.md) integrates strips and uses bisection. A hole switches from wet to exposed at `H = zᵢ`. An entire row switches together. Under this one-dimensional tilt, the transverse coordinate drops out.

## 3. Decide whether water can move

Use mm, s, mL, `g = 9810 mm/s²`, `ρ = 998 kg/m³` and surface tension `σ` in N/m. The ideal hemispherical pressure scale `4σ/dᵢ` converted to mm of water is `Kᵢ = 4 × 10⁹ σ / (ρ g dᵢ)` with diameters in mm. Three dimensionless factors stand in for poorly known wetting behaviour.

| Factor | Interpretation | Main panel |
| --- | --- | --- |
| `water` | Fraction of the pressure scale resisting discharge | 0.045–0.42 |
| `air` | Fraction resisting air entry into a wet port | 0.20–0.90 |
| `film` | Multiplier on that entry barrier once exposed | 0 for roughly one third, otherwise 0–1 |

At a fixed height let `S` be the smallest suction, in mm of water, that would admit replacement air by any available route. Take the minimum of these thresholds.

- A wet hole contributes `H − zᵢ + air × Kᵢ`.
- An exposed hole contributes `film × air × Kᵢ`.
- A dedicated dry return or the active air test contributes zero.

The effective driving head at a wet opening of length `ℓ` is `Eᵢ = H − S − zᵢ + ℓ cos θ − water × Kᵢ`. A dry hole or nonpositive excess gives zero discharge. With viscosity `ν` in mm²/s and an effective discharge coefficient `C_d`, solve the positive root for speed `uᵢ` in mm/s.

```text
uᵢ²/(2 g C_d²) + 32 ν ℓ uᵢ/(g dᵢ²) = Eᵢ
Q = Σ Aᵢ uᵢ / 1000     mL/s
dV/dt = −Q
```

The linear term borrows the fully developed tube resistance scale. A short hole can have appreciable entrance effects, so the two losses together are an engineering approximation. The pressure required for air entry is a limiting condition. This solver does not track pressure history. If no port can discharge at that suction, the remaining charge is held. The calculation can miss a small initial discharge due to expansion of trapped gas. In extreme settings a wet row can also supply the limiting entry threshold while carrying outward flow. The finite-air calculation explicitly forbids this simultaneous use.

The stopping condition depends on water level, aperture, film and the difference in elevation of openings. This is why an air path alone cannot always empty the chamber. A flat head with one common row elevation can stay fully pinned. It also explains why a small tilt can increase a late release before larger tilts start draining more of the water early.

### What the pinning range misses

A [reported bottle observation](SOURCES.md#capillarity-and-small-holes) stopped about 10 mm above a 2 mm side hole. At 0.072 N/m our ideal scale is 14.71 mm. With no extra lip drop or trapped air, the implied fraction is about 0.68. The main range at that diameter spans only 0.66–6.18 mm. This is a concrete mismatch. The stress range reaches 12.50 mm. A side hole is a poor calibration for a shower jet, so we retain the original comparison and expose the mismatch.

Setting `water = 0.68` on the first 128 test cases changes usual versus tilted overhead inventory to 169.91 versus 77.91 mL. The corresponding peaks are **0.00 versus 9.47 mL**. Stronger pinning can reverse the peak result even in the mean. [Calculation](../data/bottle.json) · [Single-factor checks](../data/sensitivity.csv)

## 4. Integrate and check resolution

Between events, [src/drain.js](../src/drain.js) integrates `dt = −dV/Q`. It splits at row exposure, the end of an angle stage, 30 s, the intervention and the end of observation. A step is bounded by capacity divided by the requested resolution. Near a zero-flow limit it advances at most 22% of the remaining gap. It halves the interval if the endpoint flow is below 80% of the starting flow and uses the volume midpoint. Interpolation is linear within the saved step. This scheme does not integrate past a pinned state to force the head empty.

Screening uses 128 divisions. Main and stress calculations use 256. We repeated all 4,096 main runs at 64 and 2,048 divisions. Against 2,048, the maximum change in the main peak was 0.0064 mL for handheld and 0.0219 mL for overhead. The largest overhead inventory change was 0.0287 mL or less. The 0.01 mL comparison tolerance is a reporting convention. Individual near-ties can change with step size. [Full numerical differences](../data/resolution.json)

## 5. Select once, compare in pairs

The same deterministic Latin hypercube draws are shared by all arms within each family. [study/lib.js](../study/lib.js) uses Mulberry32 and shuffles the strata independently by column. Draws are rounded to seven decimal places. The lower third of the film column maps to zero, the rest is stretched across 0–1. Dimensions, fractions, angular errors and material factors are intentionally broad, synthetic and mostly independent. The panels are neither product samples nor posterior distributions.

| Panel | Inputs | Seed | Use |
| --- | ---: | ---: | --- |
| Screen | 96 | 5836017 | Choose the angle and internal layout |
| Holdout | 512 | 24172179 | Compare the frozen choices |
| Stress | 128 | 8100473 | Widen the parameter ranges with the same choices |

Within each family, score 16 fixed angles on the original hardware. Use the smallest within 0.01 score units of the minimum. Apply the sampled aiming error to each target and clip to the test range. Choose the design separately at the **original** angle. Internal fall uses 0 to 15 mm in 3 mm steps. Span uses 0.82, 0.90, 0.96 or 0.98. The end multiplier uses 0.90, 1, 1.08 or 1.15. Dry return is on or off.

Require each individual area ratio to lie within 0.75–1.35 and the area-weighted axial second moment `Σ Aᵢ(fᵢ−0.5)²` within 10% of the original. These constraints discourage concentrating the spray at one end. They do not predict pressurised performance. Of 192 choices per family, 72 handheld and 60 overhead qualified. Use the smallest mean score, breaking ties by smaller fall then grid order. A parallel control picks the best eligible design without a dedicated return.

A secondary comparison uses four first angles and four final angles at each of 5, 10 and 20 seconds. Both phases include the same aiming offset. Including these repeated or unchanged schedules, the screens have `2 × (16 + 192 + 48) × 96 = 49,152` candidate runs. Main and stress have four arms each. The additional angle curves, controls and sensitivities are follow-up analyses. They do not replace the selected profiles.

### How much depends on the panel?

- Resample the 96 screening rows with replacement 1,000 times. Keep the panel paired across candidates. Handheld selection splits mainly between 50° (544) and 45° (414). Overhead splits between 15° (645) and 14° (355). Profile 178 wins 749 handheld resamples and profile 176 the other 251. Profile 176 wins all 1,000 overhead resamples. These counts describe sensitivity to this grid.
- For each paired difference, 2,500 draws of matched case IDs with replacement and seed 145919 give the 2.5th and 97.5th percentiles of resampled means. This diagnostic ignores the stratified design. It cannot bound model error or population effects. For overhead parking minus usual, inventory changes by −136.40 mL (−139.41 to −133.26), while the undisturbed late catch changes by +1.13 mL (+0.27 to +1.69).
- In the wider panel, overhead inventory changes from 118.74 to 54.89 mL and the peak from 13.82 to 7.48 mL. The undisturbed catch again rises on average, from 5.34 to 6.42 mL. The smaller differences show how strongly the original baseline matters.

[Winner stability](../data/winner-stability.csv) · [Alternative costs](../data/preferences.csv) · [Holdout](../data/holdout.json) · [Stress](../data/stress.json)

## 6. From continuous flow to a drop

The primary calculation counts water as soon as it leaves the chamber. [study/drops.js](../study/drops.js) partitions each step among rows by their midpoint flux and tests what changes if the tips must accumulate a drop first. Each tip uses the slow-drop scale `πdσ/(ρg)` in consistent SI units, multiplied by 0.5 or 1. Start every tip at 0%, 50% or 95% of that packet. The same initial liquid is counted in the tip balance. The test uses the first 128 held-out settings. It checks conservation to 0.000001 mL and retains undetached liquid at the end.

The full-scale tilted overhead row set has room for about 4.31 mL across the tips on average. Its mean undisturbed late difference from the bulk model stays within 0.007 mL across the six checks. Individual drops and times can still differ. Synchronized identical tips, continuous jets at high flow, hysteresis and splashing all limit this calculation. Animated drops indicate flow and never enter the scoring. [Drop sensitivity](../data/drops.csv)

## 7. Limits and the next evidence

The model leaves out connected plumbing, valve seepage, pressure decay before shutoff, deliberate anti-drip seals, multiple internal chambers, flexible hoses, retained films outside the face, thermal evolution, wetting history, air bubbles with their own dynamics, slosh and the time to move a joint. It cannot estimate sound, microbial risk, certification, water savings or a household leak rate. A low score is an invitation to test a geometry. Measure late catches and event times locally, then measure true retained mass on an isolated bench before using the model for product decisions.
