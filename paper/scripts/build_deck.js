// Assignment 04 presentation. node build_deck.js <out.pptx>
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const { applyTheme } = require("/root/.claude/skills/synced/0ff6ea7f-27a3-45d1-86af-347ee8d3bf94_0b7d62a8-f67e-4c34-a49b-a052ac27dcc5/pptx/scripts/apply_theme.js");
const FIG = "/home/claude/paper/figs/";
const sz = (p) => { const b = fs.readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

const THEME = {
  name: "Court", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "1B2430", lt1: "FFFFFF", dk2: "14213D", lt2: "EEF2F8", accent1: "2F6DB5", accent2: "A3A8AE",
    accent3: "C8DC3C", accent4: "5F6670", accent5: "7FA6D6", accent6: "C0392B", hlink: "2F6DB5", folHlink: "5F6670" },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Transfer learning for tennis-stroke recognition";
pres.author = "Muhammad Ali, Zaviyar Choudary";
const C = pres.SchemeColor;
const SW = 13.333, M = 0.6;

pres.defineSlideMaster({
  title: "DARK", background: { color: THEME.colors.dk2 },
  objects: [{ placeholder: { options: { name: "title", type: "title", x: M, y: 2.2, w: 12.1, h: 1.6, fontFace: "Cambria", fontSize: 40, bold: true, color: C.background1, valign: "top", align: "left" }, text: "" } }],
});
pres.defineSlideMaster({
  title: "CONTENT", background: { color: "FFFFFF" },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.35, w: 12.1, h: 0.85, fontFace: "Cambria", fontSize: 28, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Ali & Choudary · Deep Learning A04 · Bahria University", options: { x: M, y: 7.02, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.55, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
});

function img(slide, file, x, y, maxW, maxH, name) {
  const { w, h } = sz(FIG + file); const r = Math.min(maxW / w, maxH / h);
  const W = w * r, H = h * r;
  slide.addImage({ path: FIG + file, x: x + (maxW - W) / 2, y: y + (maxH - H) / 2, w: W, h: H, altText: name, objectName: name });
}
function bullets(slide, items, x, y, w, h, size = 17) {
  slide.addText(items.map((t, i) => ({ text: t, options: { bullet: { indent: 18 }, breakLine: i < items.length - 1, paraSpaceAfter: 10 } })),
    { x, y, w, h, fontSize: size, color: C.text1, valign: "top", isTextBox: true, margin: 0 });
}
function stat(slide, x, y, w, big, label, color) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.75, rectRadius: 0.12, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: "stat card" });
  slide.addText(big, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.95, fontFace: "Cambria", fontSize: 44, bold: true, color: color || C.accent1, isTextBox: true, margin: 0 });
  slide.addText(label, { x: x + 0.2, y: y + 1.08, w: w - 0.4, h: 0.6, fontSize: 13, color: C.accent4, isTextBox: true, margin: 0, valign: "top" });
}
const content = (title, sec) => { const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: sec }); s.addText(title, { placeholder: "title" }); return s; };
const caption = (s, t, y = 6.62) => s.addText(t, { x: M, y, w: 12.1, h: 0.3, fontSize: 11, italic: true, color: C.accent4, isTextBox: true, margin: 0 });

// 1 Title
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
s.addText("Transfer learning closes the data gap in tennis-stroke recognition", { placeholder: "title" });
s.addText("Reproducing and improving SlowFast on THETIS", { x: M, y: 3.85, w: 12, h: 0.6, fontSize: 22, color: C.accent3, isTextBox: true, margin: 0 });
s.addText([
  { text: "Muhammad Ali (01-134232-226)  ·  Zaviyar Choudary (01-134232-254)", options: { breakLine: true } },
  { text: "Deep Learning, BSCS 7A · Supervisor: Ma'am Nabeela · Bahria University, Islamabad", options: { breakLine: true } },
  { text: "github.com/moaliimmy/slowfast-thetis-a03" },
], { x: M, y: 5.1, w: 12, h: 1.3, fontSize: 15, color: C.background1, isTextBox: true, margin: 0, paraSpaceAfter: 6 });
s.addNotes("Speaker: Ali. Introduce the team and the one-line result: we took a published SlowFast tennis classifier, reproduced it, and showed that starting from Kinetics-400 weights lifts accuracy from 13% (our from-scratch run) to 77% on the same test set, above the paper's 74%. About 30 seconds.");

// 2 Problem & motivation
pres.addSection({ title: "Problem" });
s = content("Tennis strokes are short, similar and poorly covered by data", "Problem");
img(s, "fig_dataset_samples.png", M, 1.35, 7.6, 3.2, "THETIS sample frames, one per class");
bullets(s, [
  "Use: shot counting, match statistics, coaching feedback and highlight retrieval",
  "Hard: a stroke lasts 1–3 s; racket and ball are a few pixels; serves differ mainly in toss and racket angle",
  "Data: THETIS has only 1,980 RGB clips for 12 classes, yet video networks have tens of millions of weights",
], 8.55, 1.45, 4.2, 4.6, 16);
caption(s, "One frame per class from THETIS RGB (Gourgari et al., 2013). Our next step is padel, which shares these difficulties.");
s.addNotes("Speaker: Ali. Motivate the task and why it is hard. Emphasise the data scale: 1,980 clips, 165 per class, 55 players. That is the crux of the whole project. About 45 seconds.");

// 3 Gap & objectives
s = content("Research gap and objectives", "Problem");
const cards = [
  ["Gap", "Published THETIS models are trained from scratch; the paper omits optimiser, LR and batch size; no significance testing on a 198-video test set"],
  ["Objective", "Reproduce SlowFast 4x16 of Hovad et al., then change only the initialisation and compare under one controlled protocol"],
  ["Questions", "RQ1  Does Kinetics-400 init raise accuracy and macro F1?\nRQ2  Does it stop class collapse (all 12 classes predicted)?\nRQ3  Where do the remaining errors concentrate?"],
];
cards.forEach(([h, t], i) => {
  const x = M + i * 4.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.5, w: 3.85, h: 3.9, rectRadius: 0.12, fill: { color: i === 2 ? C.text2 : C.background2 }, line: { color: i === 2 ? C.text2 : C.background2 }, objectName: `${h} card` });
  s.addText(h, { x: x + 0.3, y: 1.75, w: 3.3, h: 0.6, fontFace: "Cambria", fontSize: 24, bold: true, color: i === 2 ? C.accent3 : C.accent1, isTextBox: true, margin: 0 });
  s.addText(t, { x: x + 0.3, y: 2.5, w: 3.3, h: 2.8, fontSize: 16, color: i === 2 ? C.background1 : C.text1, isTextBox: true, margin: 0, valign: "top", paraSpaceAfter: 10 });
});
s.addText("Scope: the network stays fixed so that any change in accuracy can be attributed to how it is initialised and trained.", { x: M, y: 5.7, w: 12.1, h: 0.6, fontSize: 16, italic: true, color: C.text2, isTextBox: true, margin: 0 });
s.addNotes("Speaker: Ali. Three gaps: no pretraining in published THETIS work, missing hyperparameters, no statistics. Read the three research questions; they structure the results section.");

// 4 Baseline paper
pres.addSection({ title: "Baseline" });
s = content("Baseline paper: Hovad et al. (2024), SlowFast on THETIS", "Baseline");
s.addChart(pres.charts.BAR, [
  { name: "Train", labels: ["2x32", "4x16", "8x8"], values: [9.63, 80.39, 83.98] },
  { name: "Validation", labels: ["2x32", "4x16", "8x8"], values: [10.10, 70.20, 67.17] },
  { name: "Test", labels: ["2x32", "4x16", "8x8"], values: [7.29, 73.96, 71.88] },
], { x: M, y: 1.4, w: 6.6, h: 4.9, barDir: "col", barGapWidthPct: 60, chartColors: ["A3A8AE", "7FA6D6", "2F6DB5"],
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10, dataLabelColor: "1B2430", dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
  showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt",
  showTitle: true, title: "Published accuracy (%) of three SlowFast variants", titleFontSize: 14, titleFontFace: "+mn-lt", titleColor: "1B2430",
  valAxisMaxVal: 100, valAxisLabelFontSize: 11, catAxisLabelFontSize: 13, valAxisLabelColor: "5F6670", catAxisLabelColor: "5F6670",
  valAxisLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt", valGridLine: { color: "E3E6EA", size: 0.75 }, catGridLine: { style: "none" } });
bullets(s, [
  "Best model: SlowFast 4x16, ResNet-50, trained from scratch for 196 epochs: 73.96% test",
  "2x32 barely learns (7.29%): a sign of data starvation",
  "Serve vs. serve causes 44.4% of its errors; slice vs. volley 20.4%; smash vs. serve 16.7%",
  "Not reported: optimiser, learning rate, batch size, split seed",
], 7.65, 1.5, 5.1, 4.8, 16);
caption(s, "All numbers on this slide are published results from Hovad et al., arXiv:2402.02545.");
s.addNotes("Speaker: Zaviyar. Explain why this paper: public data, clear protocol, a known weakness. Stress that these are the authors' numbers, not ours. The missing hyperparameters forced us to use PySlowFast defaults.");

// 5 Dataset & preprocessing
s = content("Dataset and preprocessing", "Baseline");
img(s, "fig_dataset_stats.png", M, 1.35, 8.0, 3.0, "video length histogram and split chart");
bullets(s, [
  "THETIS RGB: 1,980 videos, 640x480, 18 fps, 55 players, 165 per class",
  "Frames cached with ffmpeg, short side 256",
  "64-frame window: fast path 32 frames, slow path 4",
  "Train: scale jitter 256–320, 224 crop, flip",
  "Test: 2 clips x 3 crops, averaged",
], 8.9, 1.45, 3.9, 4.8, 15);
s.addText("Split 70/20/10 stratified, seed 0: 1,386 train / 396 val / 198 test, verified identical for both models", { x: M, y: 4.65, w: 8.0, h: 0.9, fontSize: 15, bold: true, color: C.accent1, isTextBox: true, margin: 0 });
caption(s, "24.6% of videos are shorter than 64 frames and are padded by repeating the last frame.");
s.addNotes("Speaker: Zaviyar. Walk through preprocessing exactly as implemented. Mention that the split seed of the paper is unknown, so our test videos differ from theirs; but both of our models use the same split, which the notebook checks video by video.");

// 6 Architecture
s = content("SlowFast 4x16: two pathways, one classifier", "Baseline");
img(s, "fig_architecture.png", M, 1.3, 12.1, 4.3, "SlowFast architecture diagram");
s.addText("Slow path sees appearance (4 frames, full width); fast path sees motion (32 frames, 1/8 channels); lateral connections fuse them. 33.6 M parameters, 27.8 GFLOPs per view.",
  { x: M, y: 5.75, w: 12.1, h: 0.8, fontSize: 16, color: C.text1, isTextBox: true, margin: 0 });
s.addNotes("Speaker: Zaviyar. Be ready to explain alpha = 8 (frame-rate ratio), beta = 1/8 (channel ratio), the 5x1x1 lateral convolutions with stride 8, and the 2,304-dim head. This architecture is identical in both models.");

// 7 Baseline reproduction
s = content("Reproduced baseline: stuck near chance under a free-GPU budget", "Baseline");
stat(s, M, 1.45, 3.0, "13.13%", "test accuracy (26 of 198), chance 8.3%", C.accent6);
stat(s, M, 3.2, 3.0, "25 / 196", "epochs run (2.85 GPU-h); full schedule ≈ 24 GPU-h");
stat(s, M, 4.95, 3.0, "3", "classes never predicted; 32% of videos called BH volley");
s.addChart(pres.charts.LINE, [
  { name: "Validation", labels: Array.from({ length: 25 }, (_, i) => String(i + 1)), values: [8.59, 8.33, 8.59, 8.08, 7.07, 10.61, 10.1, 9.34, 9.34, 10.35, 9.6, 9.09, 9.85, 10.1, 11.62, 9.09, 9.6, 11.87, 14.14, 12.12, 13.38, 14.65, 17.93, 16.92, 12.63] },
  { name: "Train", labels: Array.from({ length: 25 }, (_, i) => String(i + 1)), values: [7.41, 9.81, 10.25, 9.01, 9.08, 9.45, 9.3, 8.65, 9.45, 9.81, 10.25, 9.08, 10.17, 9.3, 9.88, 10.76, 11.63, 10.61, 11.48, 14.1, 13.01, 13.15, 14.83, 14.68, 13.66] },
], { x: 3.95, y: 1.45, w: 8.8, h: 5.05, chartColors: ["C0392B", "A3A8AE"], lineSize: 2, lineDataSymbol: "none",
  showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt",
  showTitle: true, title: "Baseline accuracy per epoch (%)", titleFontSize: 14, titleFontFace: "+mn-lt", titleColor: "1B2430",
  valAxisMinVal: 0, valAxisMaxVal: 25, valAxisLabelFontSize: 11, catAxisLabelFontSize: 10, valAxisLabelColor: "5F6670", catAxisLabelColor: "5F6670",
  valAxisLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt", valGridLine: { color: "E3E6EA", size: 0.75 }, catGridLine: { style: "none" },
  catAxisTitle: "Epoch", showCatAxisTitle: true, catAxisTitleFontSize: 11, catAxisTitleColor: "5F6670" });
s.addNotes("Speaker: Zaviyar. This is Assignment 02. Accuracy stayed at chance for 15 epochs, then began to climb. It is an honest, under-trained reproduction, not evidence that the paper is wrong. The lesson: training from scratch on 1,386 clips is data- and compute-hungry.");

// 8 Proposed improvement
pres.addSection({ title: "Method" });
s = content("Proposed improvement: start from Kinetics-400, then fine-tune", "Method");
const cols = [
  ["Changed", C.accent1, ["Weights: PyTorchVideo SlowFast R50 4x16 trained on Kinetics-400 (75.3% top-1)", "660 of 662 tensors loaded; new 12-way classifier", "LR 0.005 (head x10), 1-epoch warmup, cosine over 15 epochs"]],
  ["Kept identical", C.accent4, ["Architecture, data, split and augmentation", "SGD Nesterov 0.9, batch 16, weight decay 1e-4, dropout 0.5", "Evaluation: 2x3 views, precise BN, same 198 test videos"]],
];
cols.forEach(([h, col, items], i) => {
  const x = M + i * 6.2;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.45, w: 5.9, h: 3.85, rectRadius: 0.12, fill: { color: i === 0 ? "EEF3FA" : C.background2 }, line: { color: i === 0 ? "2F6DB5" : "EEF2F8", width: 1.5 }, objectName: `${h} card` });
  s.addText(h, { x: x + 0.3, y: 1.65, w: 5.3, h: 0.55, fontFace: "Cambria", fontSize: 22, bold: true, color: col, isTextBox: true, margin: 0 });
  bullets(s, items, x + 0.3, 2.35, 5.3, 2.9, 16);
});
s.addText("Why: Kinetics' 240k clips of human actions already encode body motion and arm swings, so THETIS only has to teach the final stroke distinctions. Pose stream and serve-weighted loss from Assignment 01 were deferred (compute; THETIS is already class-balanced).",
  { x: M, y: 5.5, w: 12.1, h: 1.0, fontSize: 15, color: C.text1, isTextBox: true, margin: 0 });
s.addNotes("Speaker: Ali. Justify the single change. Expect the viva question: why a lower LR? Because a from-scratch LR would overwrite the pretrained features. Why x10 on the head? The new layer starts random. Why not the pose stream? It needs a pose estimator on blurred serves and a second network; it did not fit the GPU budget, and we say so in the paper.");

// 9 Workflow
s = content("Experimental methodology: a controlled, paired comparison", "Method");
img(s, "fig_workflow.png", M, 1.3, 12.1, 3.9, "experimental workflow diagram");
bullets(s, [
  "Model selection on validation accuracy only; each model tested once",
  "Paired statistics on the same 198 videos: 10,000-sample bootstrap CI and exact McNemar test",
  "Metrics: accuracy, macro precision / recall / F1, per-class and serve-class accuracy, error groups, GPU-hours",
], M, 5.25, 12.1, 1.5, 15);
s.addNotes("Speaker: Ali. Emphasise control: the notebook asserts the split is identical before training. Explain McNemar simply: it compares the videos that only one model gets right. One run per model, which is a limitation we acknowledge.");

// 10 Headline results
pres.addSection({ title: "Results" });
s = content("Result: test accuracy rises from 13.13% to 77.27%", "Results");
s.addChart(pres.charts.BAR, [
  { name: "Baseline (scratch, 25 ep.)", labels: ["Accuracy", "Macro precision", "Macro recall", "Macro F1", "Serve-class acc."], values: [13.13, 7.44, 13.14, 8.54, 8.16] },
  { name: "Improved (Kinetics, 15 ep.)", labels: ["Accuracy", "Macro precision", "Macro recall", "Macro F1", "Serve-class acc."], values: [77.27, 79.10, 76.96, 77.09, 48.98] },
], { x: M, y: 1.4, w: 8.2, h: 5.15, barDir: "col", barGapWidthPct: 55, chartColors: ["A3A8AE", "2F6DB5"],
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 10, dataLabelColor: "1B2430", dataLabelFontFace: "+mn-lt", dataLabelFormatCode: "0.0",
  showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt",
  showTitle: true, title: "Test-set metrics (%), our runs", titleFontSize: 14, titleFontFace: "+mn-lt", titleColor: "1B2430",
  valAxisMaxVal: 100, valAxisLabelFontSize: 11, catAxisLabelFontSize: 12, valAxisLabelColor: "5F6670", catAxisLabelColor: "5F6670",
  valAxisLabelFontFace: "+mn-lt", catAxisLabelFontFace: "+mn-lt", valGridLine: { color: "E3E6EA", size: 0.75 }, catGridLine: { style: "none" } });
stat(s, 9.15, 1.45, 3.6, "+64.1 pts", "accuracy gain; 95% CI [56.6, 71.2]");
stat(s, 9.15, 3.35, 3.6, "p ≈ 6e-34", "McNemar: 131 vs 4 videos only one model gets right");
stat(s, 9.15, 5.25 - 0.05, 3.6, "77.27%", "vs 73.96% published (different split)", C.text2);
s.addNotes("Speaker: Ali. Answer RQ1 and RQ2: every metric rises by more than 60 points except serve-class accuracy, which rises to 49%. All 12 classes are now predicted. Be careful: the comparison with the paper's 73.96% is indicative only, because the paper's split seed is unknown.");

// 11 Learning curves
s = content("Kinetics weights learn in one epoch what scratch could not in 25", "Results");
img(s, "fig_learning_curves.png", M, 1.3, 12.1, 4.3, "learning curves of both models");
bullets(s, [
  "Improved: 41.9% validation after epoch 1, 62.1% at epoch 5, 74.5% at epoch 15; 1.89 GPU-hours vs 2.85",
  "Train 90.5% vs validation 74.5%: moderate overfitting remains",
], M, 5.7, 12.1, 0.95, 15);
s.addNotes("Speaker: Zaviyar. Point at the blue validation curve leaving chance in the first epoch. Mention the run was interrupted once after epoch 1 and resumed from the saved checkpoint.");

// 12 Per-class & errors
s = content("Every class improves, but serves stay the hardest", "Results");
img(s, "fig_per_class.png", M, 1.25, 6.9, 5.35, "per-class accuracy chart");
bullets(s, [
  "Groundstrokes 87.5–94.1%; slice serve 25.0%, flat 56.3%, kick 64.7%",
  "45 errors left: 25 (55.6%) serve vs. serve, 9 (20.0%) slice vs. volley, 5 (11.1%) smash vs. serve",
  "Flat serve precision only 39%: it absorbs wrong serve and smash predictions",
  "Paper: serves also its largest error source (44.4%)",
], 7.75, 1.5, 5.0, 5.0, 16);
s.addNotes("Speaker: Zaviyar. Answer RQ3. Explain why error shares rose: total errors fell from 172 to 45, and what is left concentrates in a few hard pairs.");

// 13 Serve frames
s = content("Why serves are hard: same motion, different racket angle", "Results");
img(s, "fig_serve_frames.png", M, 1.25, 8.4, 5.35, "flat, kick and slice serve frames");
bullets(s, [
  "Stance, toss and trophy position look alike for all three serves",
  "The difference is toss placement and racket angle at contact, a few pixels at 224x224",
  "Pose keypoints or higher resolution around the racket are the natural next step",
], 9.3, 1.5, 3.45, 5.0, 15);
caption(s, "Frames from THETIS (player p10).");
s.addNotes("Speaker: Ali. Qualitative error analysis. Links to the deferred pose stream from Assignment 01.");

// 14 Discussion & limitations
pres.addSection({ title: "Discussion" });
s = content("Trade-offs and limitations", "Discussion");
s.addTable([
  [{ text: "Cost", options: { bold: true, fill: { color: "E8EEF6" } } }, { text: "Baseline", options: { bold: true, fill: { color: "E8EEF6" } } }, { text: "Improved", options: { bold: true, fill: { color: "E8EEF6" } } }],
  ["Parameters / inference", "33.6 M / 27.8 GFLOPs", "same"],
  ["Training", "25 epochs, 2.85 GPU-h", "15 epochs, 1.89 GPU-h"],
  ["Extra resource", "none", "264 MB Kinetics checkpoint"],
], { x: M, y: 1.5, w: 6.0, colW: [2.0, 2.0, 2.0], fontSize: 14, color: "1B2430", border: { type: "solid", pt: 0.75, color: "C9CFD6" }, rowH: 0.55, valign: "middle", objectName: "cost table" });
s.addText("Limitations", { x: 7.1, y: 1.45, w: 5.6, h: 0.5, fontFace: "Cambria", fontSize: 22, bold: true, color: C.accent1, isTextBox: true, margin: 0 });
bullets(s, [
  "One run per model: seed variance unknown",
  "Baseline under-trained (25 of 196 epochs): the 64-point gap overstates pretraining alone",
  "Initialisation, LR and schedule changed together; no ablation",
  "Clip-level split: players can appear in train and test",
  "THETIS is indoor, fixed view, no ball",
], 7.1, 2.1, 5.65, 4.4, 15);
s.addText("Implication: for small sports datasets, pretraining matters more than the choice of architecture, and it makes training affordable on free hardware.",
  { x: M, y: 4.0, w: 6.0, h: 1.6, fontSize: 16, italic: true, color: C.text2, isTextBox: true, margin: 0 });
s.addNotes("Speaker: Ali. Be upfront about the limitations; examiners respect this. The fair comparison for pretraining alone is the paper's 73.96%, which we exceed in 15 epochs.");

// 15 Conclusion
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Discussion" });
s.addText("Conclusion and future work", { placeholder: "title" });
s.addText([
  { text: "Same network, Kinetics-400 initialisation: 77.27% test accuracy and 77.09% macro F1 in 15 epochs, all 12 classes predicted", options: { bullet: true, breakLine: true } },
  { text: "Statistically significant over our baseline; above the published 73.96%", options: { bullet: true, breakLine: true } },
  { text: "Open problem: serve-type confusion (55.6% of remaining errors)", options: { bullet: true, breakLine: true } },
  { text: "Next: multiple seeds, ablations, serve-weighted loss (implemented), pose stream, player-disjoint split, padel", options: { bullet: true } },
], { x: M, y: 3.6, w: 12.1, h: 3.2, fontSize: 18, color: C.background1, isTextBox: true, margin: 0, paraSpaceAfter: 12, valign: "top" });
s.addNotes("Speaker: Zaviyar. Summarise the answer to each research question in one sentence, then invite questions.");

// 16 References
s = content("References", "Discussion");
s.addText([
  "[1] E. Hovad et al., \"Classification of tennis actions using deep learning,\" arXiv:2402.02545, 2024.",
  "[2] S. Gourgari et al., \"THETIS: Three dimensional tennis shots, a human action dataset,\" CVPRW, 2013.",
  "[3] C. Feichtenhofer et al., \"SlowFast networks for video recognition,\" ICCV, 2019.",
  "[4] W. Kay et al., \"The Kinetics human action video dataset,\" arXiv:1705.06950, 2017.",
  "[5] J. Carreira and A. Zisserman, \"Quo vadis, action recognition?\" CVPR, 2017.",
  "[6] S. Vinyes Mora and W. J. Knottenbelt, \"Deep learning for domain-specific action recognition in tennis,\" CVPRW, 2017.",
  "[7] J. Cai et al., \"RGB video based tennis action recognition using a deep historical LSTM,\" arXiv:1808.00845, 2018.",
  "[8] H. Fan et al., \"PyTorchVideo: A deep learning library for video understanding,\" ACM MM, 2021.",
  "[9] Q. McNemar, Psychometrika, 12(2), 1947;  B. Efron and R. Tibshirani, An Introduction to the Bootstrap, 1993.",
  "Full list (27 references) in the paper. Code, logs and figures: github.com/moaliimmy/slowfast-thetis-a03",
].map((t, i, a) => ({ text: t, options: { breakLine: i < a.length - 1 } })), { x: M, y: 1.4, w: 12.1, h: 5.3, fontSize: 14, color: C.text1, isTextBox: true, margin: 0, paraSpaceAfter: 8, valign: "top" });
s.addNotes("Either speaker. Leave on screen during questions.");

(async () => {
  const out = process.argv[2];
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("ok");
})();
