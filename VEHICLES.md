# Vehicle profiles and driver logs

The four additional classes use approximate specifications. Mass includes a driver allowance where needed. Engine power is reduced to an assumed wheel power, and top speed is a ceiling. Effective aero areas, tyre friction, brake caps, load sensitivity, rolling resistance and driven-axle limits are modelling assumptions, not measured maps.

| Profile | Mass (kg) | Wheel power (kW) | Reference |
| --- | ---: | ---: | --- |
| Formula 2 | 795 | 426 | [F2 car specification](https://www.fiaformula2.com/en/information/the-car-and-engine-f2.14LCsEEMG9yyx5DkhcN1J8) |
| Formula 3 | 705 | 260 | [F3 car specification](https://www.fiaformula3.com/en/information/the-car-and-engine-f3.5tGE8Qr5FdTJJwaUN0YbWq) |
| WEC Hypercar | 1060 | 470 | [FIA WEC category overview](https://press.fiawec.com/assets/fileuploads/63/fe/63fe1e571c7a7.pdf#page=8) |
| GT4 | 1410 | 321 | [Porsche 718 Cayman GT4 RS Clubsport](https://racing.porsche.com/en-US/articles/gt4-rs-clubsport-available-trackday-customers) |

No class-specific telemetry validation is claimed for these four cars. Wind direction assumes east and north axes. Wet mode does not switch compounds or model aquaplaning.

## Local lap calibration

Use a comma-separated text file headed `time_s,speed_kmh,brake`. Export one lap from a data logger, starting at the timing beam at exactly 0 and ending at the same beam. Supply 20–50,000 samples, up to 2 MB. Use strictly increasing times with no gap over 1.25 s, speed in km/h, brake input normalized to 0–1. A brake fraction of 0.05 or higher is counted as active. The imported distance must agree with the loaded layout within 6%. Check direction, units and exact configuration yourself. Matching length alone cannot identify a circuit.

Six candidates vary grip and braking capability. The planner uses the same uploaded lap for tuning and display. These are in-sample residuals. No local lap is stored or sent to the weather provider. Select Clear lap or change the car, track or conditions to discard it.
