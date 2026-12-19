# RaceVue development plan

RaceVue is a closed-course simulation and data analysis tool. It plans a complete flying lap autonomously and displays the predicted trajectory, speed, throttle demand and braking zones. It does not control a physical car. A line is only feasible relative to its input geometry and model. Never use predicted markers as driving instructions.

## Architecture

Use a dependency-free browser client and Node's built-in test runner. Keep every solver function deterministic and independent of the view. Keep the working set to one active lap and bounded candidate buffers. No backend, tracking, or resident service is necessary.

| Layer | Input and responsibility | Output and checks |
| --- | --- | --- |
| Circuit library | Pin the [TUMFTM circuit database](https://github.com/TUMFTM/racetrack-database/tree/e59595d1f3573b30d1ded6a08984935b957688e0) and carry its license and attribution. Associate each of its 25 layouts with an approximate WGS84 venue point for weather. Accept user centre lines in metres with right and left widths and coordinates supplied separately. | Closed, uniformly spaced points in driving order. Reject bad scales, broken seams and unusable widths. Retain source version and distinguish historical layouts. |
| Vehicle | Expose representative F1 and GT3 mass, width, power, grip, aero areas, brake and velocity limits. Use SI internally. | Speed-dependent lateral and longitudinal force budgets. Check limiting cases against closed form solutions. |
| Surface | Fetch [Open-Meteo current conditions](https://open-meteo.com/en/docs) per venue on demand. Use interval precipitation, temperature, wind and pressure. Bound the wetness proxy, distinguish model time from retrieval time, expire old results and support manual scenarios. | Density, wind and estimated grip. Rain is a proxy for water, with no local drainage or rubber survey. Never silently substitute dry weather for a failed request. |
| Planner | Start from a bounded smooth line, search feasible offsets, and score using lap time. Compare with [TUM's trajectory approaches](https://github.com/TUMFTM/global_racetrajectory_optimization). Include combined grip, drag, rolling resistance, downforce and finite power. | Periodic speed profile, line, predicted brake applications and release points, elapsed time and driver commands. Validate boundary margins, closure, convergence and force limits. |
| Validation | Use [OpenF1](https://openf1.org/docs/) historical qualifying laps. Start with Monza 2024, session 9586. Use one driver's reference for calibration and reserve another for evaluation. | Compare observed and predicted time, speed and brake onset by distance. Document sample resolution, alignment and layout bias. Keep GT3 separate and uncalibrated until comparable data exists. |
| Interface | Render the circuit, racing line, brake markers, telemetry, weather provenance and an interactive lap replay. Load other tracks and export results. | Responsive local viewer. Verify changes across cars, tracks and grip states, and exercise failure paths. |

## Algorithm sketch

```text
load track and check coordinates, widths, scale and loop closure
resample by arc length, compute tangents and normals across the seam
read vehicle, weather snapshot and optional reference calibration
reserve half vehicle width and safety margin on each side
for each candidate family of smooth lateral offsets
    constrain offsets to the available corridor
    recompute length, heading and signed curvature of the displaced path
    solve lateral limit where m v² |curvature| <= available tyre force
    repeat across the finish until the velocity envelope stabilizes
        forward limit v_next² by v² + 2 ds * net drive acceleration
        backward limit v² by v_next² + 2 ds * net braking capacity
        reduce longitudinal capacity with lateral tyre utilization
    score sum(2 ds / (v + v_next)) and retain the best feasible plan
infer brake force after accounting for coasting losses, merge across seam
report zone start, distance to minimum speed, entry speed and target speed
for each reference lap
    time-filter samples, integrate speed, normalize distance, flag missing data
    compare brake events and speeds on the same normalized lap axis
    preserve a held-out driver, report errors and avoid fitting to test results
```

This is a quasi-steady point-mass model on a flat track. Missing banking, grade, tyre temperature, kerb rules, racing surface changes, traffic and actual setup limit accuracy. Use a conservative vehicle envelope and treat wet-line preference as a hypothesis. Even a close lap time cannot establish individual braking accuracy. A later dynamic controller would require independent simulator and safety validation.

## Milestones and acceptance

Each row is an independently testable commit on `main`. Estimates are engineering budgets in hours, including investigation, implementation, debugging and verification. A scheduled day is 24 elapsed hours. These are minimum publication intervals and planning estimates, not time sheets. Preparation may occur ahead of the scheduled integration. Record actual preparation, validation and commit times separately.

| Step | Deliverable and acceptance gate | Research | Build | Debug | Test | Minimum gap |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Circuit ingestion and geography. Check all 25 real loops, attribution, coordinates, spacing, malformed imports and seam continuity. | 2 | 3 | 1 | 2 | 8 h |
| 2 | Vehicle dynamics and speed envelope. Check analytic constant-radius and straight cases, braking, combined force and lap closure for both classes. | 8 | 22 | 8 | 10 | 48 h |
| 3 | Weather and surface model. Verify a live query, response units, wet grip, expired data and failure handling with fixtures. | 4 | 10 | 5 | 5 | 24 h |
| 4 | Autonomous line and braking planner. Check corridor, car and rain sensitivity, driver commands, convergence and timed laps on the library. | 14 | 32 | 12 | 14 | 72 h |
| 5 | Reference telemetry. Reproduce alignment, bounded calibration, held-out errors and limitations from historical measurements. | 10 | 20 | 8 | 10 | 48 h |
| 6 | Interactive viewer and replay. Exercise selection, custom input, weather, exports, small screens and offline use. | 5 | 24 | 9 | 10 | 48 h |
| 7 | Release verification. Run the full regression matrix, inspect documentation and data notices, and verify a clean checkout. | 1 | 2 | 1 | 2 | 6 h |

Total minimum interval is 254 hours (10 days and 14 hours), excluding run duration and delays. Reserve 1–2 hours for a minor corrective follow-up if required. Additional significant changes require their own tested commit.

## Delivery protocol

- Start with this plan alone. Use the authenticated owner's Git identity and actual Git timestamps. Keep operational scripts, preparation bundles, state and logs outside version control.
- Use a single low-priority, one-time Windows task. Start when available after a missed trigger. Each successful run computes the next earliest start from actual completion. Never catch up multiple milestones in a single run.
- Verify bundle digests, expected local and remote parent, branch, clean tree, staged paths, tests and Git object integrity before publishing. Use a normal fast-forward push. Confirm the remote commit before recording success.
- Log actual events, test output and commit IDs. Preserve user changes. On a failed gate, leave a diagnostic and pause publication for inspection. Remove the scheduled task on verified completion.
