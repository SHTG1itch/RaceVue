# RaceVue braking comparison

## Seven development laps

The revised controller matched all 52 recorded brake onsets with zero extra predicted zones under the original one-to-one 100 m rule. Of these, 49 landed within 25 m. The largest difference was about 39 m. The seven results were inspected while tuning the model. They describe performance on these laps only.

| Session | Onsets matched | Extras before → after | Mean onset error before → after | Within 25 m |
| --- | ---: | ---: | ---: | ---: |
| Monza dry | 6/6 | 0 → 0 | 12.65 → 11.91 m | 5/6 |
| Spielberg dry | 6/6 | 1 → 0 | 3.71 → 5.82 m | 6/6 |
| Spa wet | 8/8 | 4 → 0 | 9.43 → 9.38 m | 7/8 |
| Spa dry | 10/10 | 1 → 0 | 25.11 → 13.20 m | 9/10 |
| Interlagos wet | 8/8 | 2 → 0 | 9.11 → 9.78 m | 8/8 |
| Interlagos dry | 8/8 | 1 → 0 | 15.55 → 10.83 m | 8/8 |
| Silverstone dry | 6/6 | 5 → 0 | 11.90 → 3.72 m | 6/6 |

| Equally weighted lap means | Prior version | Revised |
| --- | ---: | ---: |
| Absolute onset error | 12.50 m | 9.23 m |
| Absolute speed error | 16.39 km/h | 12.53 km/h |
| Absolute lap-time error | 1.01 s | 0.33 s |

## Earlier laps from the comparison drivers

These 19 additional qualifying laps were kept out of the controller. They come from the same sessions, and their aggregate results were inspected during development. This retrospective check does not establish performance for another race, track, driver or car.

| Measure | Prior version | Revised |
| --- | ---: | ---: |
| Matched within 100 m | 137/150 | 132/150 |
| Matched within 25 m | 113/150 | 123/150 |
| Missed | 13 | 18 |
| Extra | 35 | 8 |
| Mean absolute onset error among matches | 14.54 m | 10.64 m |
| Mean absolute speed error | 16.31 km/h | 12.61 km/h |
| Mean absolute lap-time error | 0.96 s | 0.79 s |

The model calls for fewer brake applications. This improves precision at the expense of five additional misses on the earlier laps. The 25 m counts apply a tighter limit to the original matches. The 100 m window is broad compared with the distance between some pedal taps. Distance comes from speed integration, with approximate alignment of the timing line and roughly 3.7 Hz sampling. An observed brief release may reflect a correction unique to that driver.

## How to reproduce

Run `node braking.js` to obtain both sets of results with per-lap errors. Run `node --test --test-concurrency=1` for regression checks. The [prior model](ACCURACY.md) is still available through `node benchmark.js`. See [driver selection and data notes](data/FIELD.md). Real car-data channels come from [OpenF1](https://openf1.org/docs/).

1. Start with the calibrated line. Refine its sharpest curvature changes inside the sampled clearance bounds. Use only the original training group and 44 additional laps from other drivers in the same sessions.
2. Align field speeds and brake rising edges by lap fraction. Use neighbouring applications, the group's corner speed and support to choose between lifting and braking. Recompute the periodic speed envelope to account for the earlier lift.
3. Allow separate braking phases where reference drivers released and reapplied the pedal. A single qualifying example can influence a high-speed dry approach. Require majority support for wet high-speed and slow entries. The release holds braking at zero over three samples. These rules are heuristic and sensitive to sampling and thresholds.
4. Select a bounded power fraction against training pace and speed. Re-solve the approach after limited brake-cap adjustments. For wet grip the controller prefers earlier observations, limited to 0.12 seconds ahead of the median. Every reported zone is extracted from the resulting force and pedal trace with the original detection thresholds. No model input specifies a desired number of brake events.

These changes apply to the seven supported F1 conditions and use the nearest available surface group for live estimates. Other scenarios and imported single-lap fits retain the previous controller. This is a flat-track simulation. Do not use its markers for on-track driving.

## Delivery revision

Steps 12–14 add the independent driver files, revised solver and measurements, then viewer integration. The shorter delivery calendar supersedes the earlier publication intervals in the development plan and baseline report. These are release budgets for prepared work, not retrospective hours of labour.

| Step | Research | Implementation | Debugging | Verification | Target interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| 12 | 5 h | 5 h | 2 h | 4 h | 16 h |
| 13 | 4 h | 10 h | 5 h | 5 h | 24 h |
| 14 | 1 h | 3 h | 1 h | 3 h | 8 h |
