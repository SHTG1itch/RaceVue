# Do individual laps change the braking forecast?

**The 19 laps do not support a claim of 150 matches with zero extras.** The pre-lap planner remains the default. The new experiment reduces false calls with live motion inputs at the expense of missed applications and location accuracy.

| Method | Matches / 150 | Misses | Extras | Within 25 m | Mean error per match |
| --- | ---: | ---: | ---: | ---: | ---: |
| Existing pre-lap planner | 132 | 18 | 8 | 123 | 10.64 m¹ |
| Next-sample forecast | 129 | 21 | 3 | 109 | 15.20 m |
| Current sample estimate | 133 | 17 | 11 | 115 | 10.02 m |
| One-sample delayed estimate | 136 | 14 | 12 | 103 | 16.92 m |

¹ The baseline averages each lap’s matched mean equally. The experimental rows pool absolute error over matched events. The last two methods use data at or after the estimated event. They are diagnostics, not forward predictions. The next-sample method means forecasting the next recorded pedal state. It does not guarantee advance warning. The 100 m window can accept late detections.

## Why the counts differ

Silverstone's three laps have six, seven and nine measured pedal onsets. Even the best fixed count there incurs at least three count errors. Across the seven conditions, minimizing the sum of absolute deviations from a fixed count per condition gives ten unavoidable misses or extras before considering location. Driver corrections and brief taps are not always predictable from the circuit and weather.

## Reproduction

Run `node --max-old-space-size=96 forecast-report.js` to reproduce all three experiments. Run `node braking.js` for the original comparison and earlier laps. The HTML shows the saved evaluation. The forecast code runs locally in Node and leaves the driving commands unchanged.

- Time-aligned throttle percentage, gear and engine RPM in data/motion.js come from the same [OpenF1](https://openf1.org/docs/) car-data records as [the field](data/FIELD.md) and [original references](data/SESSIONS.md). Keys contain session, driver and lap. Each triple lines up with one speed sample. The evaluation laps' brake flags are used only by the scorer.
- Fit on 57 reference laps. None of the 19 evaluation laps or their drivers in the same session supply training labels. Each training example uses other drivers for its circuit reference. Each of five validation folds excludes a whole circuit from tree training, keeping wet and dry sessions together. The held-out circuit still supplies other-driver reference profiles. This tests a circuit with prior telemetry, not a previously unseen layout without data.
- Two small seeded ensembles estimate pedal state and a rising edge. Features use speed, gear, RPM, throttle, motion changes, integrated distance and nearby reference events and speeds. Forecasts project distance by 0.25 s at current speed. No target lap duration or future motion is used to create the forecast. Lap boundaries trim the results for scoring.
- Select a blend and threshold using event F1 on the 57 reference laps in the circuit folds. Reset the detector below 60% of its activation threshold. The evaluation uses the original one-to-one 100 m gate on the same simulated lap length. The 25 m column counts a tighter subset of those matches.
- The initial 44-lap forecast scored 131 matches and five extras. Adding the 13 original training laps produced the reported 57-lap run. These 19 laps were examined during development, so this is a retrospective comparison. An untouched session is needed to estimate generalization. No manual exceptions, target event-count adjustments or edits to the original planner were made.
