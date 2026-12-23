# Monza comparison

[OpenF1 laps](https://api.openf1.org/v1/laps?session_key=9586&driver_number=4) and [car data](https://openf1.org/docs/#car-data) for 2024 Italian GP qualifying, session 9586, were queried on 18 December 2026. For drivers 4 and 81, select the shortest positive timed lap, query car_data from one second before start through one second after finish, subtract the lap start and retain elapsed seconds, km/h and a binary brake flag. The resulting local reference arrays contain no position measurements. The brake signal measures pedal state, not pressure.

Run `node validation.js` to reproduce the comparison. Trim by interpolating timing boundaries, integrate speed trapezoidally, divide by the integrated length and interpolate onto the plan's fraction of a lap. Reject gaps over 1.25 seconds. The #81 sample has a 1.119 second gap, interpolated. At roughly 3.7 Hz, samples can be over 20 m apart at speed. Timing-line location, historical geometry, smoothing and differing path lengths add uncertainty.

A 75-case grid on Norris alone minimizes mean absolute speed error in km/h plus absolute time error in seconds, 0.1 times matched mean absolute onset error in metres, two units per missing event and 0.25 per extra. Match each observed rising edge in order to the nearest unused predicted onset within 100 m. The fit selects 1.20 times effective grip, 1.03 times wheel power and a 24 m/s² tyre braking cap before drag. All three land at grid edges. They compensate for model errors and should not be interpreted as measured car properties. Apply only to Monza F1 in manual dry mode. Piastri was excluded from fitting, but inspected during development. This is a same-session check, not independent evidence of generalization.

| Dry F1 case | Lap seconds | Speed MAE (km/h) | Matched onset MAE (m) | Matched / actual | Extra |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nominal vs Norris #4 lap 11 (79.327 s) | 83.709 | 18.30 | 21.24 | 7/7 | 4 |
| Fitted vs Norris | 80.247 | 14.79 | 16.80 | 7/7 | 4 |
| Nominal vs Piastri #81 lap 15 (79.436 s) | 83.709 | 17.09 | 23.69 | 6/6 | 5 |
| Fitted vs Piastri | 80.247 | 14.22 | 15.10 | 6/6 | 5 |

Five extra applications are material. They can include short corrections from imperfect curvature. No GT3, wet-weather or other-venue calibration is claimed. Real driver lines were not observed. Review provider terms before further distribution.
