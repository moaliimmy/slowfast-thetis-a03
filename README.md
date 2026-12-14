# SlowFast 4x16 R50 on THETIS RGB: reproduction (A02), Kinetics transfer learning (A03) and final paper (A04)

Assignments 02 and 03 (Deep Learning), Bahria University Islamabad.

Assignment 02 baseline repository: https://github.com/ZaviyarChouhdry/slowfast-thetis-repro (its code and results are included here; Assignment 03 adds the files marked [A03]).
Muhammad Zaviyar Choudhry (01-134232-254) and Muhammad Ali (01-134232-226).

This repository reproduces the best baseline of:

> E. Hovad, T. Hougaard-Jensen and L. K. H. Clemmensen, "Classification of Tennis Actions Using Deep Learning," arXiv:2402.02545, 2024. DOI: [10.48550/arXiv.2402.02545](https://doi.org/10.48550/arXiv.2402.02545)

The paper trains SlowFast (ResNet-50 backbone) from scratch on THETIS RGB and reports **73.96 % test accuracy** for the 4x16 variant. We re-implement that pipeline in PyTorch + PyTorchVideo and fill the settings the paper leaves out with the defaults of PySlowFast, the framework the authors say they used.

## Repository layout

```
configs/slowfast_4x16_r50_thetis.yaml   every setting, each tagged [paper], [pyslowfast] or [ours]
src/prepare_thetis.py   index videos, cache JPEG frames, 70/20/10 split, dataset figures
src/dataset.py          PySlowFast-style clip sampling, augmentation, slow/fast packing
src/model.py            SlowFast 4x16 R50 (PyTorchVideo) + shape/param/FLOP summary
src/train.py            training loop (SGD, warmup + cosine, AMP, resume, curves)
src/evaluate.py         2 clips x 3 crops test, metrics, confusion matrix, comparison table
src/compare.py          [A03] baseline vs improved: tables, paired bootstrap CI, McNemar, figures
configs/slowfast_4x16_r50_thetis_kinetics_ft.yaml   [A03] improved model (Kinetics init + fine-tune)
notebooks/colab_a03_kinetics_finetune.ipynb         [A03] Colab runner for the improved model
results/a02_baseline/   Assignment 02 outputs used as the fixed baseline (incl. splits.csv)
results/a03_kinetics_ft/  Assignment 03 outputs (copied in after the Colab run)
notebooks/colab_reproduce_slowfast_thetis.ipynb   Google Colab runner (T4, Drive checkpoints)
notebooks/reproduce_slowfast_thetis.ipynb         Kaggle runner
results/                tables and figures from our run (copied in after training)
```

## 1. Environment

Targets Python 3.10+, PyTorch 2.x, PyTorchVideo 0.1.5, fvcore, one 16 GB GPU (Kaggle T4 or P100). `ffmpeg`/`ffprobe` must be on `PATH`.

```bash
pip install -r requirements.txt
```

The exact versions and GPU used in our run are written to `results/environment.json`.

## 2. Dataset (not included in this repo)

THETIS RGB: 1,980 AVI clips, 12 stroke classes x 165 clips, 55 players (Gourgari et al., CVPR Workshops 2013, DOI [10.1109/CVPRW.2013.102](https://doi.org/10.1109/CVPRW.2013.102)).

The videos are hosted by the dataset authors on GitHub: [THETIS-dataset/dataset](https://github.com/THETIS-dataset/dataset). Only the `VIDEO_RGB` folder is needed (1,980 AVI files, 640x480 at 18 fps, about 3.7 GB). Fetch just that folder:

```bash
git clone --filter=blob:none --no-checkout --depth 1 https://github.com/THETIS-dataset/dataset.git thetis
cd thetis && git sparse-checkout init --no-cone && git sparse-checkout set 'VIDEO_RGB/' && git checkout main
```

Then set `data.root` to `thetis/VIDEO_RGB`. The Colab notebook does this for you.

The dataset is not redistributed here; please follow the dataset authors' terms.

## 3. Reproduce

```bash
CFG=configs/slowfast_4x16_r50_thetis.yaml
OPTS="data.root=/path/to/THETIS data.cache_dir=./cache train.output_dir=./runs/sf4x16 data.split_csv=./runs/splits.csv"

python src/prepare_thetis.py --config $CFG --opts $OPTS   # ~10 min, ~3 GB of JPEG frames
python src/train.py          --config $CFG --opts $OPTS   # ~4-6 h on a T4/P100, resumes automatically
python src/evaluate.py       --config $CFG --opts $OPTS   # writes comparison_table.md, results.json, figures/
```

Any config value can be overridden with `--opts section.key=value` (e.g. `train.batch_size=8` if you run out of memory; the learning rate rescales itself).

**Google Colab (what we used):** open `notebooks/colab_reproduce_slowfast_thetis.ipynb`, set the runtime to T4 GPU, edit `REPO_URL`, and Run all. Checkpoints go to Google Drive, so after a disconnect, Run all again resumes training. A Kaggle version is in `notebooks/reproduce_slowfast_thetis.ipynb`.

## 4. Training settings

| Setting | Value | Source |
|---|---|---|
| Model | SlowFast 4x16, ResNet-50, alpha = 8, beta = 1/8, lateral 5x1x1 conv | paper + PySlowFast |
| Initialisation | random (no pretraining) | paper |
| Input | 64-frame window, 32 fast / 4 slow frames, 224x224 | paper + PySlowFast |
| Train augmentation | short side jittered in [256, 320], random 224 crop, horizontal flip | PySlowFast |
| Split | 70 / 20 / 10, stratified by class, seed 0 | paper (seed ours) |
| Loss | cross-entropy | PySlowFast |
| Optimiser | SGD, momentum 0.9, Nesterov, weight decay 1e-4 (none on BN) | PySlowFast |
| Learning rate | 0.1 x (batch / 64), 34-epoch linear warmup from 0.01 x (batch / 64), then cosine | PySlowFast |
| Epochs | 196, checkpoint with best validation accuracy kept | paper = PySlowFast |
| Batch size | 16 (PySlowFast used 64 across 8 GPUs) | ours, GPU memory |
| Dropout | 0.5 before the classifier | PySlowFast |
| Precision | mixed (AMP) | ours |
| BatchNorm | precise BN statistics recomputed before testing | PySlowFast |
| Test protocol | 2 temporal clips x 3 spatial crops, softmax summed | paper |

Why PySlowFast defaults: the paper names PySlowFast and trains for exactly 196 epochs, which is `MAX_EPOCH` in PySlowFast's `SLOWFAST_4x16_R50.yaml`. The optimiser, learning rate and batch size are not reported, so we take them from that same file.

## 5. Assignment 02 results (baseline, 25 epochs from scratch)

The 196-epoch schedule needed ~24 GPU-hours on a free T4, so the run used a 40-epoch schedule (7-epoch warmup) stopped after epoch 25 (~2.9 GPU-hours); best validation checkpoint = epoch 23. Files in `results/a02_baseline/`.

| Evaluation metric | Original paper | Reproduced model | Difference |
|---|---|---|---|
| Train accuracy (%) | 80.39 | 14.83 | -65.56 |
| Validation accuracy (%) | 70.20 | 17.93 | -52.27 |
| Test accuracy, 2x3 views (%) | 73.96 | 13.13 | -60.83 |
| Test macro F1 (%) | - | 8.54 | - |

## 6. Known deviations from the paper

- Batch 16 on one GPU instead of PySlowFast's 64 on eight; learning rate scaled linearly.
- PyTorchVideo implementation of SlowFast rather than PySlowFast itself (same architecture, verified shapes in `model_summary.json`: 33.6 M parameters, 27.8 GFLOPs per 224x224 view).
- The paper's split seed is unknown, so our 70/20/10 test set is a different 198 clips. With ~16 test clips per class, one clip moves per-class accuracy by about 6 points.
- The paper's "beginner" error group needs per-player skill labels that are not in the RGB release, so it is not computed.

## 7. Assignment 03: Kinetics-400 initialisation

**Limitation addressed.** The baseline is trained from random weights on 1,386 training clips; after 25 epochs it is barely above chance (13.13%) and collapses onto a few "default" classes.

**Change.** Initialise the identical SlowFast 4x16 R50 from the PyTorchVideo Kinetics-400 checkpoint (`SLOWFAST_4x16_R50.pyth`, 75.34% K400 top-1), replace the 400-way classifier with a new 12-way one, and fine-tune all layers. Everything else is unchanged.

| Setting | Baseline (A02) | Improved (A03) |
|---|---|---|
| Initialisation | random | Kinetics-400 (660/662 tensors; only the classifier is new) |
| Base LR (batch 16) | 0.025 | 0.005, classifier x10 |
| Warmup / schedule | 7 epochs, cosine over 40 (stopped at 25) | 1 epoch, cosine over 15 |
| Epochs | 25 | 15 |
| Architecture, input, augmentation, optimiser, weight decay, dropout, batch, AMP, precise BN, split, test protocol | identical | identical |

Run (Colab: `notebooks/colab_a03_kinetics_finetune.ipynb`, Run all):

```bash
CFG=configs/slowfast_4x16_r50_thetis_kinetics_ft.yaml
OPTS="data.root=/path/to/THETIS data.cache_dir=./cache train.output_dir=./runs/a03 data.split_csv=./runs/a03/splits.csv"
python src/prepare_thetis.py --config $CFG --opts $OPTS   # same seed-0 split; the notebook asserts it equals results/a02_baseline/splits.csv
python src/train.py          --config $CFG --opts $OPTS   # downloads the Kinetics weights, ~2 h on a T4
python src/evaluate.py       --config $CFG --opts $OPTS
python src/compare.py --baseline results/a02_baseline --improved runs/a03 --out runs/a03/a03_comparison
```

`compare.py` checks both models were scored on the same test videos, then writes `comparison_table.md` (accuracy, macro precision / recall / F1, serve-class accuracy, error groups, cost), `per_class_comparison.csv`, a paired bootstrap 95% CI and an exact McNemar test (`comparison.json`), and four figures.

Optional ablation (notebook, last section): the same fine-tune with the three serve classes weighted x2 in the loss (`train.class_weight`).

**Results (same 198 test videos, 2 clips x 3 crops):**

| Metric | Baseline (A02) | Improved (A03) |
|---|---|---|
| Test accuracy (%) | 13.13 | 77.27 |
| Macro F1 (%) | 8.54 | 77.09 |
| Validation accuracy, best epoch (%) | 17.93 | 74.49 |
| Training GPU-hours | 2.85 | 1.89 |

Paired bootstrap 95% CI of the difference: [56.57, 71.21] points; exact McNemar p = 6.26e-34. Full tables, figures and logs: `results/a03_kinetics_ft/`.


## Assignment 04: final paper and presentation

| Deliverable | File |
|---|---|
| Research paper (PDF) | `paper/A04_Research_Paper_Muhammad_Ali_Zaviyar.pdf` |
| Research paper (Word, editable) | `paper/A04_Research_Paper_Muhammad_Ali_Zaviyar.docx` |
| Presentation (PowerPoint / PDF) | `presentation/A04_Presentation_Muhammad_Ali_Zaviyar.pptx`, `.pdf` |
| Paper figures | `paper/figures/` (regenerate with `python paper/scripts/make_figs.py`) |

All figures are generated from the run outputs in `results/` (and, for the dataset figures, from THETIS sample clips of player p10).

**Headline result (same 198 test videos):** baseline from scratch 13.13% test accuracy / 8.54% macro F1 (25 epochs) vs Kinetics-400 fine-tune 77.27% / 77.09% (15 epochs); exact McNemar p = 6.26e-34. Published result of Hovad et al. (different split): 73.96%.

## Citation

```bibtex
@article{hovad2024tennis,
  title   = {Classification of Tennis Actions Using Deep Learning},
  author  = {Hovad, Emil and Hougaard-Jensen, Therese and Clemmensen, Line Katrine Harder},
  journal = {arXiv preprint arXiv:2402.02545},
  year    = {2024},
  doi     = {10.48550/arXiv.2402.02545}
}
```

Assignment 03 additionally uses the Kinetics-400 SlowFast 4x16 R50 checkpoint from the PyTorchVideo model zoo (Kay et al., 2017; Fan et al., 2021).

Also cite THETIS (Gourgari et al., 2013), SlowFast (Feichtenhofer et al., ICCV 2019), PySlowFast and PyTorchVideo if you build on this code.
