# RaceVue reference laps

## Formula 1

[OpenF1](https://openf1.org/docs/) qualifying telemetry. Source arrays were reduced to relative time in seconds, km/h and a binary brake flag. The additional 18 laps were retrieved 18 December 2026 Pacific. The driver numbers below identify the fit group and the last driver reserved for comparison. The first release's two Monza laps are retained. In all, there are 20 laps at five venues.

| Layout | Session | Fit | Check | Surface |
| --- | --- | --- | --- | --- |
| Monza | [9586](https://api.openf1.org/v1/laps?session_key=9586) | 4 | 81 | Dry |
| Spielberg | [9541](https://api.openf1.org/v1/laps?session_key=9541) | 1, 4 | 81 | Dry |
| Silverstone | [9943](https://api.openf1.org/v1/laps?session_key=9943) | 63, 44 | 12 | Dry |
| Spa | [9935](https://api.openf1.org/v1/laps?session_key=9935) | 4, 81 | 16 | Dry |
| Spa | [9570](https://api.openf1.org/v1/laps?session_key=9570) | 16, 44 | 4 | Rain |
| Interlagos | [9865](https://api.openf1.org/v1/laps?session_key=9865) | 4, 12 | 87 | Dry |
| Interlagos | [9627](https://api.openf1.org/v1/laps?session_key=9627) | 4, 63 | 22 | Rain |

For each extra session sort timed non-out laps by duration. Match driver and lap against stints. Keep the first three distinct drivers with a complete window and eligible compounds. Query car_data by session, driver and UTC time from one second before the lap to one second after. The wet runs have intermediate tyres and the nearest weather sample to lap start reports rain. Dry runs have soft tyres and rain flag zero. The weather flag is binary. It cannot quantify standing water. Cropping endpoints, integrating speed and matching onsets follow [the original protocol](TELEMETRY.md). Sessions include no measured racing line.

## FIA WEC LMGT3

The nine records in endurance.js pair each driver's Hyperpole time with that driver's best session speed trap. They may occur on different laps. Use only as low-resolution checks on pace and approximate terminal speed. The speed trap is at a fixed location and the simulation peak may occur elsewhere. Never infer pedal timing from these records.

| 2024 event | Driver timing | Speed observations |
| --- | --- | --- |
| Spa | [FIA WEC](https://fiawec.alkamelsystems.com/Results/13_2024/03_SPA%20FRANCORCHAMPS/536_FIA%20WEC/202405101508_Hyperpole%20LMGT3/07_FastestLapByDriver_Hyperpole%20LMGT3.PDF) | [Trap sheet](https://fiawec.alkamelsystems.com/Results/13_2024/03_SPA%20FRANCORCHAMPS/536_FIA%20WEC/202405101508_Hyperpole%20LMGT3/14_BestTopSpeed_Hyperpole%20LMGT3.PDF) |
| Bahrain | [FIA WEC](https://fiawec.alkamelsystems.com/Results/13_2024/08_BAHRAIN%20INTERNATIONAL%20CIRCUIT/575_FIA%20WEC/202411011620_Hyperpole%20LMGT3/07_FastestLapByDriver_Hyperpole%20LMGT3.PDF) | [Trap sheet](https://fiawec.alkamelsystems.com/Results/13_2024/08_BAHRAIN%20INTERNATIONAL%20CIRCUIT/575_FIA%20WEC/202411011620_Hyperpole%20LMGT3/14_BestTopSpeed_Hyperpole%20LMGT3.PDF) |
| Interlagos | [FIA classification](https://www.fia.com/events/world-endurance-championship/season-2024/6-hours-sao-paulo/qualifying-classification) | [Trap sheet](https://fiawec.alkamelsystems.com/Results/13_2024/05_SAO%20PAULO/552_FIA%20WEC/202407131450_Hyperpole%20LMGT3/14_BestTopSpeed_Hyperpole%20LMGT3.PDF) |

First two records per venue are for calibration. The third is for comparison. Results are representative of these drivers and cars only. The GT3 preset does not model individual balance-of-performance settings. Neither real GT3 pedal data nor wet GT3 calibration is included. Consult provider terms before redistributing.
