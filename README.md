# The Last Rain

### Why a showerhead goes quiet, then rains on your towel

*Two showerheads. Sixteen parking angles each. 384 internal layouts. One towel already out of reach.*

[Download the offline lab](https://github.com/AlexYeh-Z/the-last-rain/releases/download/v1.0.0/index.html) · [Illustrated guide and fillable worksheet](output/pdf/the-last-rain.pdf) · [中文摘要](docs/zh-CN.md) · [Reproduce the study](docs/REPRODUCE.md)

| [Part I · Change the angle](#part-i-the-parking-angle) | [Part II · Change the head](#part-ii-the-showerhead) |
| :---: | :---: |
| [![Overhead example. A level face holds 178.5 mL at 30 seconds. A 15 degree tilt leaves 21.4 mL.](media/rain-park.webp)](media/rain-park.webp) | [![Handheld example. At the same 12 degree angle, compare a flat chamber with a sloped chamber and an air return.](media/hand-design.webp)](media/hand-design.webp) |
| Overhead · [Other example, handheld](media/hand-park.webp) | Handheld · [Other example, overhead](media/rain-design.webp) |

**Try this first.** Keep people and towels clear. If the head has an easy, permitted adjustment, turn it gently towards the wet area after shutoff and let it drain there. Compare the usual position with one marked tilt. Leave a fixed or hard-to-reach head alone. Never climb, force a joint or alter a fitting.

**The catch.** An almost silent showerhead can still be nearly full. A tilt can empty more of it early, yet leave you with **more** water falling over the next five minutes. We measure both.

This is a **numerical study**. We have no measurements from real showers yet. Both movies show individual examples at variable playback speed. The clock reads seconds since shutoff. At **90 seconds** the model gives air a way in as a deliberate test. It cannot tell when your shower will drip. Switch that test off in the [single-file lab](https://github.com/AlexYeh-Z/the-last-rain/releases/download/v1.0.0/index.html) or use the [still diagrams](#why-does-it-wait).

## The short answer

Compare the **same 512 simulated settings** for each change. Angle keeps the original hardware. Design keeps the original angle. Both changes together make the fourth arm. Here are mean volumes in mL from the instant pressure model.

| Head | Change | Left at 30 s ↓ | Largest late 5 s ↓ | Late, undisturbed | Late, air test |
| --- | --- | ---: | ---: | ---: | ---: |
| Handheld | Usual | 11.49 | 6.54 | 0.05 | 8.04 |
| | **Angle** | **5.93** | **2.49** | 0.00 | 2.74 |
| | Design | 2.25 | <0.01 | <0.01 | <0.01 |
| | Both | 2.16 | <0.01 | <0.01 | <0.01 |
| Overhead | Usual | 172.83 | 49.09 | 0.49 | 94.83 |
| | **Angle** | **36.42** | **10.50** | 1.61 | 20.26 |
| | Design | 44.70 | 2.74 | 11.98 | 11.98 |
| | Both | 12.65 | 0.26 | 0.36 | 0.36 |

**Late** spans 30–330 s. Each run continues twice, once undisturbed and once with air admitted from 90 s. **Largest late 5 s** takes the largest fixed five-second catch in either branch of each run, then averages it across runs. It overlaps the water left at 30 s. The threshold of 30 s is a comparison point, never a promise that it is safe to step under the head.

- **A quieter five minutes.** In 510 of 512 usual overhead cases, less than 0.1 mL came out undisturbed after 30 s while over half the starting water remained at 330 s. The model deliberately includes many nearly horizontal heads.
- **A smaller surprise.** Tilting reduced the overhead five-second peak in 400 pairs, increased it in 111 and tied once, allowing 0.01 mL. In **447** pairs the undisturbed late catch increased. Decide which outcome matters to you before testing.
- **Waiting.** With the tilted overhead, the mean undisturbed release still to come by 330 s fell from 1.61 mL at 30 s to 0.16 mL at 45 s and 0.01 mL at 60 s. About 34.82 mL was still inside at 60 s. Keep the towel clear even if the drops stop.

[4,096 held-out runs](data/holdout.csv) · [Paired results](data/holdout.json) · [Water balance](figures/balance.svg) · [Wait times](data/wait.csv) · [Field test](#try-it-with-your-shower)

## How quickly does it drain?

![Handheld and overhead, with the same 512 unforced cases per arm. Green bars give the mean fraction out by 30 seconds. Counts show when 95 percent left and how often more than 0.1 mL fell late.](figures/emptying.svg)

**Handheld.** With just a tilt, the average fraction out by 30 s rose from **70.5% to 84.8%**. Yet the number that released at least 95% by 330 s fell from 74 to 63. The design alone got 263 across that line. A smaller average residue and more nearly empty heads are different goals.

**Overhead.** Tilting raised the early fraction from **under 0.1% to 78.8%**. Combining both changes reached 92.6%. Even then, only 194 out of 512 reached 95% by 330 s. A fast start can leave a stubborn final layer. These are per-run fractions averaged across cases. There is no forced air event in this chart.

To study **intermittent drops**, measure late grams and log the times of actual releases. The 0.1 mL threshold in the chart counts cases with measurable bulk discharge in the model. It says nothing about the number or sound of drops. The [field clock](docs/PROTOCOL.md#logging-event-times) separates gaps between marks from a quiet end.

## Why does it wait?

Water leaving a small opening needs a pressure difference. A wet rim can hold a curved surface in place. As water leaves, the air above it can expand, lowering the pressure inside. If replacement air struggles to enter, flow may stall. Tilting separates high openings from low ones. The high side can admit air as the low side drains.

![Three overhead cross sections. A level head and a tilted one at 30 seconds, then a level head five seconds into the air test.](figures/mechanism.svg)

The phenomenon is often called **drain down**. [Mira](https://www.mirashowers.co.uk/support/help-and-faq/why-my-deluge-shower-head-keeps-dripping-after-use) describes intermittent releases. [Hansgrohe](https://www.hansgrohe.com/service/faq/showers) suggests tilting a compatible overhead head. [TOTO](https://jp.toto.com/support/repair/bath/showerdrip/) distinguishes retained water from a continuing leak. The model starts with one finite charge and no incoming water. For continuing flow, contact the maker or a qualified service technician.

## Part I. The parking angle

Call a level, downward-facing spray plate **0°**. In 96 screening settings we chose a fixed angle that reduced the combined cost of water still inside at 30 s and the largest later five-second catch. We favoured a smaller movement from level when scores were close. The curves below use a separate test panel.

![The handheld benefit levels off as the angle rises. The overhead sweep ends at 15 degrees. The two vertical lines mark the selected targets.](figures/parking.svg)

**Handheld.** If it usually hangs nearly flat, compare with a comfortably inclined position. In the model, **45–50°** was a useful region. At starting angles of 4–14.2°, mean water left fell from 29.60 to 6.25 mL. At 44.8–55° it went from 6.17 to 6.18 mL. A head that already hangs steeply has little average reason to move.

**Overhead.** The screen picked **15°**, the limit of our test. Resampling picked 14° or 15°. Only use the movement your fitting permits. A fixed installation can still benefit from moving the towel or observing the usual release window.

**Why not tilt, then turn it back?** A second screen tried 48 two-stage schedules per head. Returning the overhead towards level after 20 s cut the peak from 10.50 to 3.32 mL versus holding the tilt, but increased water left at 30 s from 36.42 to 40.53 mL. The model does not include the slosh from that movement. We kept the simpler single tilt for the main comparison.

[Angle screen](data/parking.csv) · [Starting angle](data/by-start.csv) · [Two-stage screen](data/switches.csv) · [How often each choice won](data/winner-stability.csv)

## Part II. The showerhead

Can a head release most of its water while you are still in the shower? We varied internal fall, row spread, outer-row bore and a dedicated return for air after shutoff. Chamber volume, hole count and total opening area stay fixed within each comparison.

![Hole positions, end diameters and internal falls for the two selected concepts.](figures/plates.svg)

| Family | Nominal gallery | Openings | Baseline diameter | Pattern models |
| --- | --- | ---: | ---: | --- |
| Handheld | 92 × 60 × 8 mm | 60 | 1.25 mm | [Original](models/hand.stl) · [178](models/hand-178.stl) |
| Overhead | 210 × 154 × 6 mm | 180 | 1.05 mm | [Original](models/rain.stl) · [176](models/rain-176.stl) |

On the handheld, the [separate controls](data/controls.csv) left **11.12 mL** with altered openings, **6.87** with slope alone, **3.46** with the air path alone and **2.25** with all three.

On the usual overhead, changing the openings alone left **172.26 mL** at 30 s. A slope alone left **142.39**, an ideal air return alone **84.45**, and the full design **44.70**. Both selected designs hit the 15 mm internal fall limit. That extra depth must fit somewhere. The [192 layouts per family](data/structures.csv) include all the candidates that failed our geometric constraints.

The [STL plates](models/README.md) show only the patterns. They are for dry inspection. Do not fit them, drill holes or bypass valves. An engineer would still need to establish pressure integrity, spray performance, drainage, hygiene and backflow protection.

## Where the prediction changes

![Blue and teal bars compare overhead results with immediate or restricted replacement air.](figures/air.svg)

The first calculation admits replacement air as fast as necessary once a threshold is reached. The [second](docs/AIR.md) tracks pressure and limits air flow. The usual overhead peak changes from **49.09 to 20.12 mL**. The tilted value changes from **10.50 to 8.70 mL**. A narrow air return can move drainage into exactly the interval we want to keep dry.

A separate [bottle experiment by Rod Cross](https://doi.org/10.1088/0031-9120/51/4/045014) exposes another weakness. The reported stopping height is above the main range we assumed for a 2 mm hole. With a stronger pinning threshold inspired by that observation, tilting **increases** the mean overhead peak in a [128-case check](data/sensitivity.csv). We need measurements on actual nozzles.

### Try case 90

![At 92 seconds the tilted overhead is releasing water while the nearly level one holds it. The tilted peak is 57.5 mL higher.](figures/reversal.svg)

Open the lab and choose **Show a counterexample**. Compare 30 s and 95 s, then turn off **Admit air at 90 s**. The tilted head has 56.88 mL less water at 30 s. When air enters, it releases **57.47 mL** in five seconds. The nearly level head releases none. Both calculations find this reversal. [Cases where at least one outcome worsened](data/holdout-exceptions.csv)

## Try it with your shower

![Two catches per run. Weigh from shutoff to 30 seconds, then until 330 seconds. Record whether anything fell during the final 30 seconds.](figures/field.svg)

Use cool water, a dry observer, two wide containers and a scale away from the wet area. Compare six pairs with the same shower mode, flow and run time. A is the usual position. B changes one thing. Weigh the catches separately. For each pair, subtract A from B. A smaller late catch could mean earlier drainage or more water trapped.

[Full protocol](docs/PROTOCOL.md) · [Blank CSV](examples/blank.csv) · [Fillable sheet on page 7](output/pdf/the-last-rain.pdf) · [Contribute an observation](CONTRIBUTING.md)

## Reproduce it

The primary model, data rebuild, figures, meshes, offline lab and core tests use Node.js 20 or newer. No package installation is needed for these steps.

```sh
git clone https://github.com/AlexYeh-Z/the-last-rain.git
cd the-last-rain
npm test
npm run verify
python3 audit/review.py
```

The pressure replay also needs a C++17 compiler. [Build and review instructions](docs/REPRODUCE.md) · [Equations and assumptions](docs/METHODS.md) · [Data dictionary](docs/DATA.md) · [Sources](docs/SOURCES.md)

## 中文摘要

花洒停滴，不代表水已经排空。关水后先让人和毛巾离开落水区。若原有机构允许且伸手可及，可以轻轻把喷面倾向湿区。用两只盆分别接前 30 秒和接下来 5 分钟的水，比较平常位置和倾斜位置。固定顶喷保持原位。第 90 秒进气是人为安排的模拟试验，家里的落水时刻无法由此预测。[中文结果与实测方法](docs/zh-CN.md)

## Credits

The two-part format follows [noclipepe’s Poseidon’s Kiss](https://github.com/noclipepe/poseidons-kiss). This project continues [Cold Water Sandwich](https://github.com/AlexYeh-Z/cold-water-sandwich) and [Poseidon’s Revenge](https://github.com/AlexYeh-Z/poseidons-revenge). The showerhead equations, scenarios, artwork and controls were developed for this study.

[MIT license](LICENSE) for the project. Source Serif 4 has its own [OFL license](site/OFL.txt).
