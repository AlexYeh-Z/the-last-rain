# A catch test for the last rain

[Download the offline lab](https://github.com/AlexYeh-Z/the-last-rain/releases/download/v1.0.0/index.html) · [Worksheet, page 7](../output/pdf/the-last-rain.pdf) · [Blank CSV](../examples/blank.csv) · [中文](zh-CN.md#在家验证)

**Question for one shower.** After you turn the water off, does one allowed parking position reduce the water that falls later? The same equipment can also test whether the longest quiet gap is a reliable guide. A household catch cannot tell you the total remaining in a connected head and hose.

![Two main collection windows and an optional recovery catch.](../figures/field.svg)

## Before turning on the tap

Use cool water and a stable place to stand outside the falling water. Keep phones, timers, scales and electrical equipment dry. Prefer a second person to mark the time from a dry area. Use wide, stable, nonbreakable containers with room for the whole catch in either position. Leave the drain open and the walking area clear. Stop if the setup requires reaching, climbing, awkward handling or standing beneath the head.

Only use the normal shutoff and adjustments the maker permits. Do not drill, plug, disconnect, shake or defeat a valve. Do not try to open an air path at 90 s. That intervention exists only in the calculation. Leave a fixed head alone. A continuing stream or recurring water that suggests a supply problem belongs with the manufacturer or a qualified technician. There is no diagnostic time threshold here. [Manufacturer guidance](SOURCES.md#what-manufacturers-say)

### Decide what would help

- **Keep a towel dry.** Make net grams in the late catch your main outcome. Add a note about where the water landed. A smaller amount in a narrow container can simply mean you missed the new direction.
- **Avoid a sudden release.** Log the first mark, the pattern of releases and any renewed burst. To compare actual five-second maxima, use a separate time-resolved bench trace. Neither two catch masses nor button presses can reconstruct peak volume.
- **Understand silence.** Mark each distinct visible release or start of a continuous episode. Use one definition throughout. If you cannot reliably distinguish drops, count episodes and record that choice. Do not convert marks to grams.

A is your usual position. B is one other repeatable position in the permitted range, with the spray aimed into the wet area. Describe these with a sketch or approximate face angle. A horizontal downward spray face is 0°. Do not use a phone as an inclinometer near water. An immovable head can still supply repeated A observations and event times. Do not make up B data for the paired analyser.

### Keep the comparison fair

Record head type, an approximate face size, mode, run duration, ordinary flow setting, position of the hose and how you reset between runs. Use a repeatable low-waste run that reaches steady spray. Hold all these factors fixed. If a controlled repeat is impractical, collect during otherwise comparable ordinary uses and describe that limitation. The test can be spread over several days.

1. Weigh the empty collectors dry, label them and record the tare for each. Check how the balance behaves with repeated weighings and with an empty handling cycle. Pick a conservative error bound `b` on one **net** catch. Include both weighing errors, transfer and timing uncertainty. The default 1 g in the lab is just an example.
2. Rehearse timing and switching with no water. Both possible landing zones must be covered. Use a consistent reset or wait between runs. Avoid pooling water on the rim of a collector. Keep each earlier record even if it is inconvenient.
3. Use the order **AB, BA, BA, AB, AB, BA**. This balances order without claiming full randomisation. Start a fresh run for each letter. Give the head the same initial position and spray period before each shutoff.

## One run

| Time after shutoff | Action | Record |
| --- | --- | --- |
| 0 s | Shut off normally, start the clock and catch the discharge from that instant. For B, gently move to the test position right away. | Note any delay or missed spray. |
| 0–30 s | Catch the early discharge. Keep the head still after the initial movement. | `early_g` |
| 30–330 s | Switch collectors at 30 s. Keep everyone out of the falling water. | `late_g` |
| 300–330 s | Watch the final 30 s of the late catch for water. | `tail` is 1 for any release, otherwise 0. |
| 330–360 s | Optional. Use the same safe move to a common third position from A and B. Collect separately. Skip if impractical. | `recovery_g` on all twelve rows or empty on all twelve. |

The final 30 s belong to the late catch. We count them once. Weigh away from the shower and subtract each tare. Water in a container can include discharge from upstream plumbing and exterior drops. A recovery catch only measures the additional amount you observed. Remaining water can stay behind after recovery.

Flag a missed start, spill, wrong setting, blocked view, interrupted run or badly timed switch. Keep the reason, repeat the whole pair and use the complete repeat in the import. A lost catch is missing data. A measured zero is a valid reading. If water keeps flowing, end the experiment and seek service.

## Weighing analysis

Download the blank CSV. Keep the exact headings, order and twelve rows. Use decimal points, grams without units and no extra columns. Do not upload this file to a public issue unless intentionally sharing a redacted example. Open the lab on your device and choose your local file. Alternatively run

```sh
node tools/check-log.js local/my-pairs.csv 1
```

The final number is the bound `b` in grams. A reading of 12 g from A and 9 g from B makes `B − A = −3 g`. With `b = 1 g` that favours B because the difference exceeds 2 g in magnitude. A difference of exactly 2 g is unresolved. If each **weighing** alone could be off by 1 g, the error of gross minus tare could be 2 g before handling effects. Choose the bound on that basis.

For every window report arm means, the six paired differences, their mean and median, and the counts below `−2b`, above `+2b` or between. Inspect A-first and B-first pairs separately. A large order effect suggests imperfect resetting. Six pairs are a first check on this installation. There is no population inference.

| What you see | What to check next |
| --- | --- |
| More early, less late, similar total | Compatible with earlier drainage. Repeat on another day and check tail marks. |
| Less late, more recovery | Some of the apparent benefit may be retained water. |
| Less in both catches | Check aiming, missed spray, reset and continuing retention before giving the position credit. |
| Less held in the simulation but more late in the catches | A quiet baseline may be trapping water. Compare the unforced lab branch. |
| Mostly unresolved or inconsistent signs | Keep the more convenient position. Improve collection accuracy before making a stronger claim. |

[The fictional example](../examples/synthetic.csv) gives a mean late difference of **−5.17 g**, four lower pairs, zero higher and two unresolved at `b = 1 g`. It tests the parser only.

## Logging event times

Open **Record a quiet interval**. Start when the water is shut off. Mark the release starts. The live timer stops at 330 s unless you stop early. An observer can also enter increasing times in seconds from a complete observation. Export the JSON before leaving the page. An untouched record cannot be exported. A completed live run with no marks is valid.

For marks at 2, 18 and 106 s, the longest **between marks** is 88 s. From the final mark to the observation limit is another 224 s. That final stretch is right-censored. Another release could still occur. With fewer than two marks there is no internal gap. A `tail` flag marks evidence of very late activity. Even a run with no such flag is time-limited. Describe a run still dripping at 330 s as unfinished.

A hidden page, observer reaction time or a continuous stream can make the event list incomplete. The live log records if the page was hidden. Treat unobserved intervals as missing, and never use a start-to-start gap as proof of continuous silence during a prolonged burst. The CSV and event log are independent. Files stay local.

## Optional study for a design lab

Use an isolated, unpressurised, transparent gravity model on a wet bench, with cool water, a catch tray and no connection to building plumbing. A free-standing model can be weighed empty and full. The downloadable STL patterns are visual references only. An engineer must separately design any safe experimental vessel.

1. At fixed initial fill and position, compare a reference, only a slope, only a changed hole pattern, only an air return and the combined geometry. Keep outlet count, total area and gallery volume fixed. Independently vary orientation with the baseline plate.
2. Use a matched water charge and record empty and loaded mass before each run. Log total receiver gain over time on the bench, separately from any support load. In another repeat measure retained mass directly at 30 s. Use a dry dummy to estimate drift. Blank correction, collector response time and timing error belong with the data.
3. Pair undisturbed trials with trials where an experimental vessel's existing atmospheric return becomes available at a known time. Record the actual air event. Do this only in the isolated bench apparatus. Use a synchronized trace to difference masses at 30, 35, …, 330 s.
4. Check early + late + final inventory against the starting charge. Record any loss outside the collector, as well as liquid in tips and on exterior surfaces. Report closure error in grams. Repeat the paired sequence under each return condition.
5. Before extrapolating, check one opening's stopping height with the same material, cleaning and wetting history. Measure variation across nominally identical holes. Compare the two solvers on a new head without refitting. Publish adverse cases as carefully as favourable ones.

This experiment addresses gravity drain-down alone. A separate, professionally designed evaluation is needed for normal spray coverage, pressure and flow range, structural strength, durability, hygiene and serviceability.
