# Tap coverage and child diarrhoea: results

**Answer.** Across Karnataka's 30 districts, higher tap coverage was not clearly associated with lower child diarrhoea once sanitation was controlled for: the slope was -0.022 percentage points of diarrhoea per percentage point of taps, and its 95% confidence interval (-0.103 to 0.059) includes zero. There was no good evidence of a curve, so the straight line is reported, and the wider test on 321 districts agreed on both points.

| Model | n | Taps | Taps squared | Sanitation (or schooling) | R² / adjusted | Leave-one-out error |
|---|---|---|---|---|---|---|
| A: taps | 30 | -0.055 [-0.142, 0.031], p = 0.201 | - | - | 0.059 / 0.025 | 2.32 |
| **B: taps + sanitation (main)** | 30 | -0.022 [-0.103, 0.059], p = 0.577 | - | -0.063 [-0.107, -0.019], p = 0.006 | 0.296 / 0.244 | 2.09 |
| C: B + taps squared | 30 | -0.018 [-0.120, 0.083], p = 0.713 | -0.0006 [-0.0070, 0.0058], p = 0.844 | -0.063 [-0.109, -0.017], p = 0.009 | 0.298 / 0.217 | 2.18 |
| B without Bangalore | 29 | -0.030 [-0.109, 0.050], p = 0.449 | - | -0.058 [-0.102, -0.015], p = 0.011 | 0.285 / 0.229 | 2.06 |
| C without Bangalore | 29 | -0.025 [-0.120, 0.069], p = 0.588 | -0.0007 [-0.0059, 0.0044], p = 0.767 | -0.058 [-0.103, -0.013], p = 0.014 | 0.287 / 0.202 | 2.13 |
| B with schooling, not sanitation | 30 | -0.036 [-0.119, 0.047], p = 0.376 | - | -0.097 [-0.183, -0.010], p = 0.030 | 0.213 / 0.155 | 2.19 |
| B, phase 1 + state effects | 321 | -0.0004 [-0.0299, 0.0291], p = 0.978 | - | -0.123 [-0.192, -0.055], p = 0.001 | 0.369 / 0.322 | 4.00 |
| C, phase 1 + state effects | 321 | 0.013 [-0.017, 0.042], p = 0.380 | -0.0003 [-0.0010, 0.0003], p = 0.269 | -0.123 [-0.191, -0.055], p = 0.001 | 0.369 / 0.321 | 4.01 |

Cells show coefficient [95% confidence interval], p-value. Karnataka uses HC3 standard errors; phase 1 clusters by state (21 states) and its R² includes the state effects. In Model C, taps are centred on their mean. Karnataka intercepts are in `output/karnataka_models.csv`; Cook's distances are in `output/full_output.txt`.

**Curve decision (rule fixed in advance).** All four conditions failed in Karnataka: squared term p = 0.844; adjusted R² 0.217 against 0.244 for Model B; leave-one-out error 2.18 against 2.09; and p = 0.767 without Bangalore. The joint F-test on both tap terms gave F = 0.10, p = 0.906 (phase 1: F = 0.67, p = 0.521). The turning points (9.5% and 41.7%) fall inside the data range, but mean little when the squared term is indistinguishable from zero.

**Was my prediction right?** Not supported. I predicted less diarrhoea with more taps; the Karnataka slope is in that direction, but the data can't tell it apart from zero. The reason I gave (less crowding at each tap) was not tested.

**Mysore.** Reported diarrhoea was 3.0%; Model B predicts 4.7%, so Mysore is 1.7 points lower than predicted. That is within a typical miss for this model (residual standard deviation 2.0 points).

**Limitations**
- Districts aren't individuals: a district pattern may not hold for households or children.
- Tap data is rural, but health data covers whole districts. Bangalore is the extreme case.
- Diarrhoea is self-reported, for the two weeks before the survey.
- A tap doesn't guarantee clean water, or a steady supply.
- Richer districts may differ in other ways that these models leave out.
- Tap coverage divides 2019 connections by the dashboard's December 2026 household count, because no 2019 count was in the file.
- 30 districts is few: a real but modest association could be missed.
- Phase 1 dropped 20 of 341 districts: 11 in Andhra Pradesh, 5 in other states with redrawn boundaries, and 4 cities with no rural tap data. Lakshadweep is not in the health file. The three districts of Dadra & Nagar Haveli and Daman & Diu are recorded as exactly 0% taps in 2019, and Gandhinagar as 100%; these were kept as recorded.
