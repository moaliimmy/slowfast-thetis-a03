"""Figures for the Assignment 04 paper and slides (all from real run outputs)."""
import os
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
from PIL import Image
from sklearn.metrics import confusion_matrix

R = "/home/claude/a03push"
OUT = "/home/claude/paper/figs"
FR = "/home/claude/paper/frames"
os.makedirs(OUT, exist_ok=True)

BLUE, GREY, INK, MUTED, GRID = "#2F6DB5", "#A3A8AE", "#1F2328", "#5F6670", "#E3E6EA"
plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": "#B9BEC4",
    "axes.labelcolor": INK, "xtick.color": MUTED, "ytick.color": MUTED,
    "axes.spines.top": False, "axes.spines.right": False, "axes.titleweight": "bold",
    "axes.titlesize": 11, "axes.titlecolor": INK, "legend.frameon": False,
})

CLASSES = ["backhand", "backhand2hands", "backhand_slice", "backhand_volley", "flat_service",
           "forehand_flat", "forehand_openstands", "forehand_slice", "forehand_volley",
           "kick_service", "slice_service", "smash"]
PRETTY = {"backhand": "Backhand", "backhand2hands": "Backhand 2H", "backhand_slice": "BH slice",
          "backhand_volley": "BH volley", "flat_service": "Flat serve", "forehand_flat": "Forehand flat",
          "forehand_openstands": "FH open stance", "forehand_slice": "FH slice",
          "forehand_volley": "FH volley", "kick_service": "Kick serve", "slice_service": "Slice serve",
          "smash": "Smash"}
CLIP = {"backhand": "p10_backhand_s1", "backhand2hands": "p10_backhand2h_s1", "backhand_slice": "p10_bslice_s1",
        "backhand_volley": "p10_bvolley_s1", "flat_service": "p10_serflat_s1", "forehand_flat": "p10_foreflat_s1",
        "forehand_openstands": "p10_foreopen_s1", "forehand_slice": "p10_fslice_s1",
        "forehand_volley": "p10_fvolley_s1", "kick_service": "p10_serkick_s1",
        "slice_service": "p10_serslice_s1", "smash": "p10_smash_s1"}


def frame(clip, frac):
    fs = sorted(os.listdir(f"{FR}/{clip}"))
    return Image.open(f"{FR}/{clip}/{fs[int(frac * (len(fs) - 1))]}")


def save(fig, name):
    fig.savefig(f"{OUT}/{name}.png", dpi=220, bbox_inches="tight", facecolor="white")
    plt.close(fig)


# 1. dataset samples
fig, axes = plt.subplots(2, 6, figsize=(12, 3.7))
for ax, c in zip(axes.flat, CLASSES):
    im = frame(CLIP[c], 0.55).crop((80, 0, 560, 480))
    ax.imshow(im); ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values(): s.set_visible(False)
    ax.set_title(PRETTY[c], fontsize=10, fontweight="normal")
fig.tight_layout(pad=0.4)
save(fig, "fig_dataset_samples")

# 2. dataset statistics
s = pd.read_csv(f"{R}/splits.csv")
fig, ax = plt.subplots(1, 2, figsize=(11, 3.4), gridspec_kw={"width_ratios": [1, 1.25]})
ax[0].hist(s.n_frames, bins=range(20, 155, 4), color=BLUE, edgecolor="white", linewidth=0.8)
ax[0].axvline(64, color=INK, ls="--", lw=1.2)
ax[0].annotate("64-frame clip window", xy=(64, 205), xytext=(98, 205), fontsize=9, color=INK, va="center", arrowprops=dict(arrowstyle="-|>", color=INK, lw=0.9))
ax[0].set_xlabel("Frames per video (18 fps)"); ax[0].set_ylabel("Videos")
ax[0].set_title("Video length (24.6% are shorter than 64 frames)", loc="left")
ax[0].grid(axis="y", color=GRID); ax[0].set_axisbelow(True)
ct = s.groupby(["label", "split"]).size().unstack()[["train", "val", "test"]].loc[CLASSES]
x = np.arange(12); bottom = np.zeros(12)
for sp, col in [("train", BLUE), ("val", "#7FA6D6"), ("test", "#C9D9EE")]:
    ax[1].bar(x, ct[sp], bottom=bottom, color=col, edgecolor="white", linewidth=1, label=f"{sp} ({ct[sp].sum()})")
    bottom += ct[sp].values
ax[1].set_xticks(x); ax[1].set_xticklabels([PRETTY[c] for c in CLASSES], rotation=40, ha="right", fontsize=8.5)
ax[1].set_ylabel("Videos"); ax[1].set_title("Stratified 70/20/10 split, seed 0", loc="left")
ax[1].legend(ncol=3, loc="upper center", bbox_to_anchor=(0.5, 1.0), fontsize=8.5)
ax[1].set_ylim(0, 200); ax[1].grid(axis="y", color=GRID); ax[1].set_axisbelow(True)
fig.tight_layout()
save(fig, "fig_dataset_stats")

# 3. serve qualitative comparison
fig, axes = plt.subplots(3, 5, figsize=(11, 5.2))
for r, c in enumerate(["flat_service", "kick_service", "slice_service"]):
    for k, f in enumerate([0.15, 0.35, 0.5, 0.62, 0.8]):
        a = axes[r, k]
        a.imshow(frame(CLIP[c], f).crop((120, 0, 520, 400)))
        a.set_xticks([]); a.set_yticks([])
        for sp in a.spines.values(): sp.set_visible(False)
        if k == 0: a.set_ylabel(PRETTY[c], fontsize=10.5, color=INK)
        if r == 0: a.set_title(["Stance", "Toss", "Trophy", "Contact", "Follow-through"][k], fontsize=10, fontweight="normal")
fig.tight_layout(pad=0.4)
save(fig, "fig_serve_frames")

# 4. learning curves
hb = pd.read_csv(f"{R}/results/a02_baseline/history.csv")
hi = pd.read_csv(f"{R}/results/a03_kinetics_ft/history.csv")
fig, ax = plt.subplots(1, 2, figsize=(11, 3.6))
for h, name, col in [(hb, "Baseline (scratch)", GREY), (hi, "Improved (Kinetics)", BLUE)]:
    ax[0].plot(h.epoch, h.val_loss, color=col, lw=2, label=f"{name}, val")
    ax[0].plot(h.epoch, h.train_loss, color=col, lw=1.4, ls="--", label=f"{name}, train")
    ax[1].plot(h.epoch, 100 * h.val_acc, color=col, lw=2, label=f"{name}, val")
    ax[1].plot(h.epoch, 100 * h.train_acc, color=col, lw=1.4, ls="--", label=f"{name}, train")
ax[0].axhline(np.log(12), color=MUTED, lw=0.9, ls=":"); ax[0].text(25, np.log(12) + 0.05, "chance", ha="right", color=MUTED, fontsize=8.5)
ax[1].axhline(100 / 12, color=MUTED, lw=0.9, ls=":"); ax[1].text(1, 2.0, "chance (8.3%)", ha="left", color=MUTED, fontsize=8.5)
ax[1].annotate("74.5% (epoch 15)", (15, 74.49), xytext=(17, 62), fontsize=9, color=INK, arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.8))
ax[1].annotate("17.9% (epoch 23)", (23, 17.93), xytext=(18, 30), fontsize=9, color=INK, arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.8))
ax[0].set_title("Cross-entropy loss", loc="left"); ax[1].set_title("Top-1 accuracy (%)", loc="left")
for a in ax:
    a.set_xlabel("Epoch"); a.grid(color=GRID); a.set_axisbelow(True); a.set_xlim(0.5, 25.5)
ax[0].legend(fontsize=8, loc="center right"); ax[1].set_ylim(0, 100)
fig.tight_layout()
save(fig, "fig_learning_curves")

# 5. headline metrics
names = ["Accuracy", "Macro\nprecision", "Macro\nrecall", "Macro F1", "Serve-class\naccuracy"]
vb = [13.13, 7.44, 13.14, 8.54, 8.16]; vi = [77.27, 79.10, 76.96, 77.09, 48.98]
x = np.arange(5); w = 0.36
fig, ax = plt.subplots(figsize=(8.5, 3.6))
b1 = ax.bar(x - w / 2 - 0.01, vb, w, color=GREY, label="Baseline (A02, from scratch, 25 epochs)")
b2 = ax.bar(x + w / 2 + 0.01, vi, w, color=BLUE, label="Improved (A03, Kinetics fine-tune, 15 epochs)")
for bars in (b1, b2):
    for b in bars:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 1.2, f"{b.get_height():.1f}", ha="center", fontsize=9, color=INK)
ax.set_xticks(x); ax.set_xticklabels(names); ax.set_ylabel("%"); ax.set_ylim(0, 100)
ax.axhline(73.96, color=MUTED, ls=":", lw=1.2, label="Published test accuracy, Hovad et al. (73.96%)")
ax.legend(loc="upper left", bbox_to_anchor=(0, 1.2), ncol=2, fontsize=8.5)
ax.grid(axis="y", color=GRID); ax.set_axisbelow(True)
fig.tight_layout()
save(fig, "fig_metrics")

# 6. per-class accuracy (sorted by improved)
pb = pd.read_csv(f"{R}/results/a02_baseline/test_predictions.csv")
pi = pd.read_csv(f"{R}/results/a03_kinetics_ft/test_predictions.csv")
def per_class(p):
    return {c: 100 * (p[p.true == c].pred == c).mean() for c in CLASSES}
ab, ai = per_class(pb), per_class(pi)
order = sorted(CLASSES, key=lambda c: ai[c])
y = np.arange(12)
fig, ax = plt.subplots(figsize=(8.5, 4.6))
ax.barh(y - 0.2, [ab[c] for c in order], 0.38, color=GREY, label="Baseline (13.1% overall)")
ax.barh(y + 0.2, [ai[c] for c in order], 0.38, color=BLUE, label="Improved (77.3% overall)")
for i, c in enumerate(order):
    ax.text(ai[c] + 1, i + 0.2, f"{ai[c]:.0f}", va="center", fontsize=8.5, color=INK)
ax.set_yticks(y); ax.set_yticklabels([PRETTY[c] for c in order])
for t, c in zip(ax.get_yticklabels(), order):
    if "service" in c: t.set_fontweight("bold")
ax.set_xlabel("Test accuracy (%)"); ax.set_xlim(0, 105)
ax.legend(loc="lower right", fontsize=8.5); ax.grid(axis="x", color=GRID); ax.set_axisbelow(True)
ax.set_title("Serves (bold) remain the hardest classes", loc="left")
fig.tight_layout()
save(fig, "fig_per_class")

# 7. confusion matrices
fig, axs = plt.subplots(1, 2, figsize=(12.5, 5.6))
for a, p, name in [(axs[0], pb, "Baseline (A02): 13.13%"), (axs[1], pi, "Improved (A03): 77.27%")]:
    cm = confusion_matrix(p.true, p.pred, labels=CLASSES); cmn = cm / cm.sum(1, keepdims=True)
    a.imshow(cmn, cmap="Blues", vmin=0, vmax=1)
    for r in range(12):
        for c in range(12):
            if cm[r, c]:
                a.text(c, r, cm[r, c], ha="center", va="center", fontsize=7.5, color="white" if cmn[r, c] > 0.55 else INK)
    lab = [PRETTY[c] for c in CLASSES]
    a.set_xticks(range(12)); a.set_xticklabels(lab, rotation=50, ha="right", fontsize=8)
    a.set_yticks(range(12)); a.set_yticklabels(lab, fontsize=8)
    a.set_xlabel("Predicted"); a.set_ylabel("True"); a.set_title(name, loc="left")
    for sp in a.spines.values(): sp.set_visible(False)
fig.tight_layout()
save(fig, "fig_confusion")


# 8. architecture diagram
def box(ax, x, y, w, h, text, fc="white", ec="#8C939B", lw=1.1, fs=8.5, bold=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.08", fc=fc, ec=ec, lw=lw))
    ax.text(x + w / 2, y + h / 2, text, ha="center", va="center", fontsize=fs, color=INK, fontweight="bold" if bold else "normal")

def arrow(ax, p, q, col="#8C939B", lw=1.1):
    ax.add_patch(FancyArrowPatch(p, q, arrowstyle="-|>", mutation_scale=9, color=col, lw=lw))

fig, ax = plt.subplots(figsize=(12, 4.8)); ax.set_xlim(0, 12); ax.set_ylim(0, 4.7); ax.axis("off")
ax.text(0.05, 4.45, "SlowFast 4x16, ResNet-50 (identical in baseline and improved model; only the initial weights differ)",
        fontsize=10.5, fontweight="bold", color=INK)
stages = ["stem", "res2", "res3", "res4", "res5"]
slow = ["80x4x56²", "320x4x56²", "640x4x28²", "1280x4x14²", "2048x4x7²"]
fast = ["8x32x56²", "32x32x56²", "64x32x28²", "128x32x14²", "256x32x7²"]
box(ax, 0.05, 2.95, 1.35, 0.75, "Slow input\n3x4x224²", fs=8.5, bold=True)
box(ax, 0.05, 0.75, 1.35, 0.75, "Fast input\n3x32x224²", fs=8.5, bold=True)
for i, (st, a, b) in enumerate(zip(stages, slow, fast)):
    x = 1.75 + i * 1.45
    box(ax, x, 2.95, 1.2, 0.75, f"{st}\n{a}")
    box(ax, x, 0.75, 1.2, 0.75, f"{st}\n{b}")
    arrow(ax, (x - 0.33 if i == 0 else x - 0.25, 3.32), (x, 3.32))
    arrow(ax, (x - 0.33 if i == 0 else x - 0.25, 1.12), (x, 1.12))
    if i < 4:
        arrow(ax, (x + 0.6, 1.5), (x + 0.6, 2.95), col=BLUE, lw=1.4)
ax.text(1.75, 3.88, "Blue arrows: lateral connections (5x1x1 conv, temporal stride 8) fuse fast features into the slow pathway after stem and res2-res4", fontsize=8.3, color=BLUE)
hx = 1.75 + 5 * 1.45
box(ax, hx, 0.75, 1.55, 2.95, "Head\n\nglobal avg-pool\n(each pathway)\nconcat 2304-d\ndropout 0.5\nFC -> 12 classes", fc="#EEF3FA", ec=BLUE, lw=1.5)
arrow(ax, (hx - 0.25, 3.32), (hx, 3.32)); arrow(ax, (hx - 0.25, 1.12), (hx, 1.12))
ax.text(1.75, 0.35, "Slow pathway: 4 frames, full width (appearance).  Fast pathway: 32 frames, 1/8 channels (motion).  Shapes: C x T x H x W, one 224x224 view.",
        fontsize=8.3, color=MUTED)
ax.text(1.75, 0.05, "Baseline: all 33.6 M weights random.  Improved: 660 of 662 tensors from Kinetics-400 (PyTorchVideo SLOWFAST_4x16_R50); only the FC layer is new.",
        fontsize=8.3, color=BLUE, fontweight="bold")
save(fig, "fig_architecture")

# 9. experimental workflow
fig, ax = plt.subplots(figsize=(12.8, 4.0)); ax.set_xlim(0, 12.75); ax.set_ylim(-0.05, 3.65); ax.axis("off")
ax.text(0.05, 3.5, "Experimental workflow: one shared data and evaluation path, two initialisations", fontsize=10.5, fontweight="bold", color=INK)
box(ax, 0.05, 1.45, 1.8, 1.1, "THETIS RGB\n1,980 clips\n12 classes, 55 players")
box(ax, 2.1, 1.45, 2.4, 1.1, "Preprocessing\nffmpeg frames, short side 256\n64-frame clip window")
box(ax, 4.75, 1.45, 1.65, 1.1, "Split (seed 0)\n1,386 / 396 / 198\nverified identical")
box(ax, 6.7, 2.4, 2.9, 1.0, "Baseline (A02)\nrandom init, LR 0.025\n25 epochs, 2.85 GPU-h")
box(ax, 6.7, 0.5, 2.9, 1.05, "Improved (A03)\nKinetics-400 init, LR 0.005\n(head x10), 15 epochs, 1.89 GPU-h", fc="#EEF3FA", ec=BLUE, lw=1.5)
box(ax, 9.9, 1.45, 1.35, 1.1, "Test\n2 clips x 3 crops\nprecise BN")
box(ax, 11.45, 1.45, 1.25, 1.1, "Compare\npaired bootstrap\nMcNemar", fs=8.3)
arrow(ax, (1.85, 2.0), (2.1, 2.0)); arrow(ax, (4.5, 2.0), (4.75, 2.0))
arrow(ax, (6.4, 2.15), (6.7, 2.85)); arrow(ax, (6.4, 1.85), (6.7, 1.05), col=BLUE)
arrow(ax, (9.6, 2.85), (9.9, 2.2)); arrow(ax, (9.6, 1.05), (9.9, 1.8), col=BLUE)
arrow(ax, (11.25, 2.0), (11.45, 2.0))
ax.text(0.05, 0.08, "Identical in both arms: architecture, augmentation (scale jitter 256-320, 224 crop, flip), SGD with Nesterov momentum 0.9, batch 16, weight decay 1e-4, dropout 0.5, mixed precision, evaluation.",
        fontsize=8.3, color=MUTED)
save(fig, "fig_workflow")
print("done", sorted(os.listdir(OUT)))
