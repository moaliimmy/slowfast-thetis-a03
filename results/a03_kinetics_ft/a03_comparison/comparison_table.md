| Evaluation metric | Baseline (A02, scratch) | Improved (A03, Kinetics) | Change |
|---|---|---|---|
| Test accuracy, 2x3 views (%) | 13.13 | 77.27 | +64.14 |
| Test accuracy, single view (%) | 12.12 | 72.22 | +60.10 |
| Macro precision (%) | 7.44 | 79.10 | +71.66 |
| Macro recall (%) | 13.14 | 76.96 | +63.82 |
| Macro F1-score (%) | 8.54 | 77.09 | +68.55 |
| Train accuracy at best epoch (%) | 14.83 | 90.48 | +75.65 |
| Validation accuracy, best epoch (%) | 17.93 | 74.49 | +56.57 |
| Serve-class test accuracy (%) | 8.16 | 48.98 | +40.82 |
| Serve-vs-serve errors (count) | 14 | 25 | +11 |
| Serve-vs-serve errors (% of errors) | 8.14 | 55.56 | +47.42 |
| Slice-vs-volley errors (% of errors) | 15.12 | 20.00 | +4.88 |
| Smash-vs-serve errors (% of errors) | 4.65 | 11.11 | +6.46 |
| Classes never predicted | 3 | 0 | -3 |
| Lowest / highest per-class acc. (%) | 0.0 / 64.7 | 25.0 / 94.1 | - |
| Epochs trained | 25 | 15 | -10 |
| Best epoch | 23 | 15 | -8 |
| GPU-hours (training) | 2.85 | 1.89 | -0.96 |
| Minutes per epoch (mean) | 6.83 | 7.56 | +0.73 |
| Parameters (M) | 33.59 | 33.59 | +0.00 |
| GFLOPs per view | 27.80 | 27.80 | +0.00 |

Paired bootstrap (10,000 resamples of the 198 test videos): baseline 95% CI [8.59, 18.18], improved [71.21, 82.83], difference [56.57, 71.21] points.
Exact McNemar test: improved-only correct 131, baseline-only correct 4, p = 6.26e-34.
