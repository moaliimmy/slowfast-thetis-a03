"""Assignment 03: baseline (Assignment 02, from scratch) vs improved (Kinetics fine-tune).

Both models are scored on the SAME 198 test videos (same splits.csv) with the same
2 clips x 3 crops protocol, so every comparison below is paired.

Usage:
    python src/compare.py --baseline <A02 run dir> --improved <A03 run dir> --out results_a03

Each run dir needs: results.json, history.csv, test_predictions.csv (written by
train.py / evaluate.py). model_summary.json is optional (params / GFLOPs).
"""
import argparse
import json
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import binomtest
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support

from utils import CLASSES, PRETTY, save_json

SERVES = ["flat_service", "kick_service", "slice_service"]


def load_run(d):
    res = json.load(open(os.path.join(d, "results.json")))
    hist = pd.read_csv(os.path.join(d, "history.csv"))
    pred = pd.read_csv(os.path.join(d, "test_predictions.csv"))
    summ_p = os.path.join(d, "model_summary.json")
    summ = json.load(open(summ_p)) if os.path.exists(summ_p) else {}
    return res, hist, pred, summ


def metrics_from_pred(pred):
    y = pred["true"].map(CLASSES.index).values
    p = pred["pred"].map(CLASSES.index).values
    cm = confusion_matrix(y, p, labels=range(12))
    per_class = cm.diagonal() / cm.sum(1)
    pr, rc, f1, _ = precision_recall_fscore_support(y, p, labels=range(12), average="macro",
                                                    zero_division=0)
    serve_idx = [CLASSES.index(c) for c in SERVES]
    serve_mask = np.isin(y, serve_idx)
    errs = y != p
    serve_serve = int(np.sum(errs & np.isin(y, serve_idx) & np.isin(p, serve_idx)))
    return {
        "y": y, "p": p, "cm": cm, "per_class": per_class,
        "acc": 100 * np.mean(y == p), "precision": 100 * pr, "recall": 100 * rc, "f1": 100 * f1,
        "serve_acc": 100 * np.mean(y[serve_mask] == p[serve_mask]),
        "serve_serve_errors": serve_serve,
        "never_predicted": int(np.sum(cm.sum(0) == 0)),
        "n_errors": int(errs.sum()),
    }


def paired_bootstrap(y, pa, pb, n=10000, seed=0):
    """95% CIs for each accuracy and for the difference (b - a), resampling test videos."""
    rng = np.random.default_rng(seed)
    ca, cb = (pa == y).astype(float), (pb == y).astype(float)
    idx = rng.integers(0, len(y), size=(n, len(y)))
    a, b = 100 * ca[idx].mean(1), 100 * cb[idx].mean(1)
    ci = lambda v: [round(float(np.percentile(v, 2.5)), 2), round(float(np.percentile(v, 97.5)), 2)]
    return {"baseline_acc_ci95": ci(a), "improved_acc_ci95": ci(b), "difference_ci95": ci(b - a)}


def mcnemar(y, pa, pb):
    """Exact McNemar test: videos only one of the two models gets right."""
    a_ok, b_ok = pa == y, pb == y
    n01 = int(np.sum(~a_ok & b_ok))  # improved right, baseline wrong
    n10 = int(np.sum(a_ok & ~b_ok))  # baseline right, improved wrong
    p = binomtest(n01, n01 + n10, 0.5).pvalue if n01 + n10 else 1.0
    return {"improved_only_correct": n01, "baseline_only_correct": n10, "p_value": float(p)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--baseline", required=True)
    ap.add_argument("--improved", required=True)
    ap.add_argument("--out", default="results_a03")
    ap.add_argument("--names", nargs=2, default=["Baseline (A02, scratch)", "Improved (A03, Kinetics)"])
    args = ap.parse_args()
    os.makedirs(os.path.join(args.out, "figures"), exist_ok=True)

    rb, hb, pb_df, sb = load_run(args.baseline)
    ri, hi, pi_df, si = load_run(args.improved)
    assert list(pb_df.video_id) == list(pi_df.video_id), \
        "Test videos differ between runs: the two models were not evaluated on the same split."
    mb, mi = metrics_from_pred(pb_df), metrics_from_pred(pi_df)

    def hours(h):
        return h.epoch_minutes.sum() / 60
    rows = [
        ("Test accuracy, 2x3 views (%)", mb["acc"], mi["acc"]),
        ("Test accuracy, single view (%)", rb["test_acc_single_view"], ri["test_acc_single_view"]),
        ("Macro precision (%)", mb["precision"], mi["precision"]),
        ("Macro recall (%)", mb["recall"], mi["recall"]),
        ("Macro F1-score (%)", mb["f1"], mi["f1"]),
        ("Train accuracy at best epoch (%)", rb["train_acc_at_best_epoch"], ri["train_acc_at_best_epoch"]),
        ("Validation accuracy, best epoch (%)", rb["val_acc_at_best_epoch"], ri["val_acc_at_best_epoch"]),
        ("Serve-class test accuracy (%)", mb["serve_acc"], mi["serve_acc"]),
        ("Serve-vs-serve errors (count)", mb["serve_serve_errors"], mi["serve_serve_errors"]),
        ("Serve-vs-serve errors (% of errors)", rb["err_serve_confusion"], ri["err_serve_confusion"]),
        ("Slice-vs-volley errors (% of errors)", rb["err_slice_volley"], ri["err_slice_volley"]),
        ("Smash-vs-serve errors (% of errors)", rb["err_smash_serve"], ri["err_smash_serve"]),
        ("Classes never predicted", mb["never_predicted"], mi["never_predicted"]),
        ("Lowest / highest per-class acc. (%)",
         f"{100*mb['per_class'].min():.1f} / {100*mb['per_class'].max():.1f}",
         f"{100*mi['per_class'].min():.1f} / {100*mi['per_class'].max():.1f}"),
        ("Epochs trained", len(hb), len(hi)),
        ("Best epoch", rb["checkpoint_epoch"], ri["checkpoint_epoch"]),
        ("GPU-hours (training)", hours(hb), hours(hi)),
        ("Minutes per epoch (mean)", hb.epoch_minutes.mean(), hi.epoch_minutes.mean()),
        ("Parameters (M)", sb.get("params_million", "-"), si.get("params_million", "-")),
        ("GFLOPs per view", sb.get("gflops_per_view", "-"), si.get("gflops_per_view", "-")),
    ]
    NB, NI = args.names
    lines = [f"| Evaluation metric | {NB} | {NI} | Change |",
             "|---|---|---|---|"]
    table = []
    for name, b, i in rows:
        if isinstance(b, (int, float, np.integer, np.floating)) and \
                isinstance(i, (int, float, np.integer, np.floating)):
            fmt = (lambda v: f"{v:.2f}") if isinstance(b, (float, np.floating)) or \
                isinstance(i, (float, np.floating)) else (lambda v: f"{v}")
            ch = i - b
            ch_s = f"{ch:+.2f}" if isinstance(ch, (float, np.floating)) else f"{ch:+d}"
            lines.append(f"| {name} | {fmt(b)} | {fmt(i)} | {ch_s} |")
            table.append({"metric": name, "baseline": float(b), "improved": float(i), "change": float(ch)})
        else:
            lines.append(f"| {name} | {b} | {i} | - |")
            table.append({"metric": name, "baseline": str(b), "improved": str(i), "change": None})

    stats = {**paired_bootstrap(mb["y"], mb["p"], mi["p"]), "mcnemar": mcnemar(mb["y"], mb["p"], mi["p"])}
    lines += ["", f"Paired bootstrap (10,000 resamples of the {len(mb['y'])} test videos): baseline 95% CI "
              f"{stats['baseline_acc_ci95']}, improved {stats['improved_acc_ci95']}, "
              f"difference {stats['difference_ci95']} points.",
              f"Exact McNemar test: improved-only correct {stats['mcnemar']['improved_only_correct']}, "
              f"baseline-only correct {stats['mcnemar']['baseline_only_correct']}, "
              f"p = {stats['mcnemar']['p_value']:.3g}."]
    md = "\n".join(lines)
    open(os.path.join(args.out, "comparison_table.md"), "w").write(md + "\n")
    per_class = pd.DataFrame({"class": CLASSES, "baseline_acc": 100 * mb["per_class"],
                              "improved_acc": 100 * mi["per_class"]})
    per_class["change"] = per_class.improved_acc - per_class.baseline_acc
    per_class.round(2).to_csv(os.path.join(args.out, "per_class_comparison.csv"), index=False)
    save_json({"table": table, "statistics": stats}, os.path.join(args.out, "comparison.json"))
    print(md)

    fig_dir = os.path.join(args.out, "figures")
    # 1. Per-class accuracy, baseline vs improved
    x = np.arange(12)
    plt.figure(figsize=(11, 4.5))
    plt.bar(x - 0.2, 100 * mb["per_class"], 0.4, label=f"{NB} ({mb['acc']:.1f}%)", color="#B0B0B0")
    plt.bar(x + 0.2, 100 * mi["per_class"], 0.4, label=f"{NI} ({mi['acc']:.1f}%)", color="#2F6DB5")
    plt.xticks(x, [PRETTY[c] for c in CLASSES], rotation=40, ha="right")
    plt.ylabel("Test accuracy (%)"); plt.ylim(0, 105); plt.legend()
    plt.title("Per-class test accuracy, same 198 test videos")
    plt.tight_layout(); plt.savefig(os.path.join(fig_dir, "per_class_baseline_vs_improved.png"), dpi=200)
    plt.close()

    # 2. Learning curves on a shared epoch axis
    fig, ax = plt.subplots(1, 2, figsize=(12, 4))
    for h, name, col in [(hb, NB, "#888888"), (hi, NI, "#2F6DB5")]:
        ax[0].plot(h.epoch, h.val_loss, color=col, label=f"{name} val")
        ax[0].plot(h.epoch, h.train_loss, color=col, ls="--", alpha=0.6, label=f"{name} train")
        ax[1].plot(h.epoch, 100 * h.val_acc, color=col, label=f"{name} val")
        ax[1].plot(h.epoch, 100 * h.train_acc, color=col, ls="--", alpha=0.6, label=f"{name} train")
    ax[0].axhline(np.log(12), color="red", lw=0.8, ls=":", label="chance loss")
    ax[1].axhline(100 / 12, color="red", lw=0.8, ls=":", label="chance")
    ax[0].set_title("Cross-entropy loss"); ax[1].set_title("Top-1 accuracy (%)")
    for a in ax:
        a.set_xlabel("epoch"); a.legend(fontsize=7)
    plt.tight_layout(); plt.savefig(os.path.join(fig_dir, "learning_curves_baseline_vs_improved.png"), dpi=200)
    plt.close()

    # 3. Confusion matrices side by side
    fig, ax = plt.subplots(1, 2, figsize=(17, 7.5))
    labels = [PRETTY[c] for c in CLASSES]
    for a, m, name in [(ax[0], mb, NB), (ax[1], mi, NI)]:
        cm = m["cm"]; cmn = cm / cm.sum(1, keepdims=True)
        a.imshow(cmn, cmap="Blues", vmin=0, vmax=1)
        for r in range(12):
            for c in range(12):
                if cm[r, c]:
                    a.text(c, r, cm[r, c], ha="center", va="center", fontsize=7,
                           color="white" if cmn[r, c] > 0.5 else "black")
        a.set_xticks(range(12)); a.set_xticklabels(labels, rotation=45, ha="right", fontsize=8)
        a.set_yticks(range(12)); a.set_yticklabels(labels, fontsize=8)
        a.set_xlabel("Predicted"); a.set_ylabel("True")
        a.set_title(f"{name}: test acc {m['acc']:.2f}%")
    plt.tight_layout(); plt.savefig(os.path.join(fig_dir, "confusion_baseline_vs_improved.png"), dpi=200)
    plt.close()

    # 4. Headline metrics bar chart
    names = ["Accuracy", "Macro precision", "Macro recall", "Macro F1", "Serve-class acc."]
    vb = [mb["acc"], mb["precision"], mb["recall"], mb["f1"], mb["serve_acc"]]
    vi = [mi["acc"], mi["precision"], mi["recall"], mi["f1"], mi["serve_acc"]]
    x = np.arange(len(names))
    plt.figure(figsize=(9, 4))
    plt.bar(x - 0.2, vb, 0.4, label=NB, color="#B0B0B0")
    plt.bar(x + 0.2, vi, 0.4, label=NI, color="#2F6DB5")
    for xx, v in zip(x - 0.2, vb):
        plt.text(xx, v + 1, f"{v:.1f}", ha="center", fontsize=8)
    for xx, v in zip(x + 0.2, vi):
        plt.text(xx, v + 1, f"{v:.1f}", ha="center", fontsize=8)
    plt.xticks(x, names); plt.ylabel("%"); plt.ylim(0, 110); plt.legend()
    plt.title("Test-set metrics, baseline vs improved")
    plt.tight_layout(); plt.savefig(os.path.join(fig_dir, "metrics_baseline_vs_improved.png"), dpi=200)
    plt.close()


if __name__ == "__main__":
    main()
