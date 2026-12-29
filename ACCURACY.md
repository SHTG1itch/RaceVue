# RaceVue accuracy extension

This is the milestone 9 baseline. See [the revised braking report](BRAKING.md) for current results and the shorter delivery calendar.

Run `node benchmark.js` for each before-and-after comparison. Use `node benchmark.js --fit` to repeat the parameter searches. Input laps and the driver splits are in [session notes](data/SESSIONS.md). The earlier [Monza baseline](data/TELEMETRY.md) remains reproducible. Only the new viewer uses the revised planner.

## F1 on seven comparison laps

| Measure | Original | Revised |
| --- | ---: | ---: |
| Extra predicted applications | 56 | 14 |
| Matched / observed onsets | 49 / 52 | 49 / 52 |
| Mean absolute lap error | 9.01 s | 1.01 s |
| Mean absolute speed error | 23.80 km/h | 16.39 km/h |
| Mean absolute matched onset error | 14.56 m | 12.50 m |

Absolute errors are averaged equally over the seven laps. Total counts are summed. Speed error uses distance-normalized samples. A rising brake edge is matched to the nearest unused predicted onset within 100 m. Very short pedal taps can count as observed events. The reference driver in each row was excluded from parameter fitting. Results were inspected while developing the algorithm, so these are development comparisons on familiar tracks, not a blind evaluation on new events.

| Venue | Surface | Driver | Lap delta (s) | Onset error (m) | Matched / actual | Extra before → after |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Monza | Dry | 81 | +1.01 | 12.65 | 6/6 | 5 → 0 |
| Spielberg | Dry | 81 | +0.54 | 3.71 | 6/6 | 3 → 1 |
| Spa | Wet | 4 | +0.58 | 9.43 | 8/8 | 15 → 4 |
| Spa | Dry | 16 | +0.93 | 25.11 | 9/10 | 8 → 1 |
| Interlagos | Wet | 22 | +0.56 | 9.11 | 7/8 | 9 → 2 |
| Interlagos | Dry | 87 | −0.09 | 15.55 | 7/8 | 7 → 1 |
| Silverstone | Dry | 12 | +3.38 | 11.90 | 6/6 | 9 → 5 |

Monza lap error increased from 0.81 s to 1.01 s. Dry Spa and Silverstone matched-onset errors increased from 19.24 m and 8.77 m respectively. No marker is removed simply to match a known count. Small corrections can still occur. Precise location cannot be established from low-rate pedal signals and integrated distance alone.

## LMGT3 timing comparison

| Track | Check driver | Original absolute lap error (s) | Revised absolute lap error (s) | Peak minus trap (km/h) |
| --- | --- | ---: | ---: | ---: |
| Spa | Ahmad Al Harthy | 2.39 | 0.20 | −2.35 |
| Sakhir | François Heriau | 2.47 | 0.33 | −2.37 |
| Interlagos | Darren Leung | 0.45 | 0.30 | +3.05 |

These are three 2024 Hyperpole comparisons. Trap speeds are approximations to peak speed. These results cannot validate braking locations, wet GT3 performance or line geometry.

## Method

1. Refine the line with extra fine-scale projected descent and lower path-length weighting. Keep the vehicle clearance constraint.
2. Find adjacent applications with little intervening distance. Retain large applications and those corroborated by the training drivers. For selected short sequences, set the second segment's available braking to zero and solve the whole lap again. The backward pass limits unnecessary acceleration before a second turn.
3. For F1, evaluate 60 combinations of grip, wheel power and effective brake cap per session. Sum speed MAE, absolute time error, 0.13 times onset MAE, two points per missed onset and 0.35 per extra. For GT3, search 60 grip, drag and power combinations against lap error plus 0.12 times absolute peak-to-trap difference. Parameters can hit grid boundaries. Treat them as effective assumptions that can absorb track and surface errors.
4. Use a 90 m training gate for one-to-one onset support. Convert a fraction of the signed training residual at longer applications into local braking-cap adjustments, bounded by the mechanical limit. Solve again and extract all significant zones from the resulting pedal trace. Never tune against the comparison driver's samples.

## Additional milestones

Estimated elapsed budgets include research, implementation, debugging and tests. The existing seven steps and their minimum intervals are preserved.

| Step | Scope | Research | Build | Debug | Test | Minimum |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 8 | Dry and wet telemetry, GT3 references and provenance | 16 h | 14 h | 8 h | 10 h | 48 h |
| 9 | Coasting, local brake limits and cross-driver benchmarks | 12 h | 32 h | 14 h | 14 h | 72 h |
| 10 | Four vehicle profiles and driver-log fitting | 6 h | 9 h | 4 h | 5 h | 24 h |
| 11 | Viewer, export checks and release documentation | 3 h | 10 h | 5 h | 6 h | 24 h |

Total added minimum is 168 hours. Estimates do not represent actual labour. See external progress records for preparation and publishing times.
