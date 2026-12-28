# Additional brake and speed records

These are qualifying data from [OpenF1](https://openf1.org/docs/), accessed 18 December 2026 Pacific. See [session IDs and original driver split](SESSIONS.md). Each record retains session, driver, lap, UTC start, compound, duration and time, speed and binary brake samples. The sample frequency is about 3.7 Hz. A release between samples can be missed.

- **fieldLaps.js** contains 44 additional laps. Within each session the comparison driver and the original training drivers were excluded. Use one eligible lap per additional driver. There are 12 each for dry Spa and dry Interlagos, plus four each for Monza, Spielberg, Silverstone, wet Spa and wet Interlagos.
- **auditLaps.js** contains 19 earlier laps from the seven comparison drivers. There are two per Interlagos session and three per other session. The planner does not read this file. This is a separate retrospective check of repeatability within sessions.

For each session, join laps to stints by driver and lap number. Consider timed non-out laps within 5.5% of the fastest time. Use soft tyres for dry sessions and intermediates for wet sessions. Take the quickest eligible laps with complete samples. For the earlier-lap group also require a start before that driver's comparison lap. Fetch car_data from one second before the start through one second after the finish. Keep at least 100 samples with both endpoints covered and no gap over 1.25 seconds. Some training laps occur later in a session than the check lap. This is retrospective modelling.

Condition labels identify the session and tyre context. Local grip and rainfall can vary between laps. Data selection, candidate rules and evaluation results were inspected during development. Treat these as development datasets. Check provider terms before redistribution.
