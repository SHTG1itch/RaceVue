# RaceVue

Explore an autonomous flying lap on 25 historical circuits or a custom track. RaceVue estimates a racing line and longitudinal controls for Formula 1, Formula 2, Formula 3, WEC Hypercar, GT3 and GT4. The browser runs the planner locally. This is an open-loop simulation for analysis, unsuitable for driving advice or real vehicle control.

## Run

Open **index.html** in a recent browser. No installation, server, account or API key is needed for manual conditions. Live mode requests current [Open-Meteo](https://open-meteo.com/en/docs) model estimates for the selected venue. Press Live again to refresh. If offline, choose Dry or Wet. The viewer does not poll.

- Select a numbered braking point to inspect the line within the estimated edges. Drag the map to pan. Use Fit to return to the full lap.
- Click the chart or move the slider to seek. Replay advances by simulated time. Brake position is measured along the predicted line from the first circuit sample. “To min” is the distance to the local speed minimum, not necessarily the geometric apex.
- Choose Formula 1 and Dry at Monza, Silverstone, Spielberg, Spa or Interlagos. Try Wet at Spa or Interlagos for real intermediate-tyre comparisons. The blue trace and ticks show observed speed and braking. Every red segment is simulated.
- Choose GT3 and Dry at Spa, Sakhir or Interlagos to see real LMGT3 timing and speed-trap comparisons. These summaries contain no pedal traces. Live estimates interpolate available dry and wet F1 settings using estimated wetness. Where only a dry profile is available, wet grip is estimated.
- Use Fit driver lap for a [local logger CSV](VEHICLES.md). A local fit uses your lap both for calibration and comparison. Clear lap restores the original scenario.
- Export the current profile to CSV. Brake and throttle are demand fractions, steering follows the planned curvature implicitly. Zone numbers mark onset samples. Weather timestamp zero denotes a manual scenario.

## Import

Supply a comma-separated closed loop in driving order with 20–20,000 rows, a maximum file size of 2 MB, gaps from 0.05 to 50 m and total length from 0.2 to 30 km. Include the starting point at the end or close to within a typical sample interval. Use local east and north in metres, then right and left half-widths in metres (1.6–60). Supply WGS84 latitude and longitude separately. Rows beginning with # and the following optional header are accepted.

```csv
x_m,y_m,w_tr_right_m,w_tr_left_m
```

Files stay in the browser. Custom circuits start dry. Live sends coordinates to Open-Meteo. The planner assumes smooth centre lines sampled close to 5 m. A valid file can still contain incorrect geometry, crossing boundaries or an outdated layout.

## Model

The line search minimizes a discrete bending objective at four scales, projects offsets into estimated widths minus half the car and 0.42 m per side, then scores five offset scales by lap time. This does not guarantee a globally optimal or dynamically trackable trajectory. The periodic speed envelope uses lateral speed limits, power and traction caps, a friction circle, aero drag, downforce, rolling resistance and a backward braking pass. The solver estimates speeds at roughly 5 m intervals and integrates segment times. A significant braking zone requires at least two braking samples, above roughly 4% demand, and over 2.8 m/s speed loss. Nearby applications are merged.

Live weather uses air density from pressure and temperature, along-path wind and a heuristic grip penalty. Precipitation is normalized to a rate using the provider's accumulation interval. Wet mode narrows the search corridor and estimates reduced grip near the dry line. These assumptions are not a measured wet map. Snow, aquaplaning, tyre temperature, banking, bumps, load transfer, traffic and setup-specific limits are not solved.

## Verification

Open **19-lap braking study** below the chart to compare the pre-lap planner with the experimental motion forecast. See [forecast evaluation](FORECAST.md) for the method, per-sample timing and limitations. The default planner has not changed.

Run `node braking.js` for the [current F1 comparison](BRAKING.md). It includes the original seven development laps and a separate check on 19 earlier laps. The viewer reports both 100 m and 25 m counts. The model missed more events on the earlier laps despite reducing false positives. See [additional reference data](data/FIELD.md).

With Node.js 24, run `node --test --test-concurrency=1`, then `node benchmark.js --fit` to verify all parameter searches. The earlier `node validation.js` reproduces only the original Monza baseline. Tests run offline. The matrix spans 300 scenarios across all six vehicles, all 25 venues and two manual surfaces. See [benchmark results](ACCURACY.md), [data sources](data/SESSIONS.md), [track origins and licenses](data/NOTICE.md) and [initial plan](DEVELOPMENT.md). Weather data by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Review API terms before commercial use.
