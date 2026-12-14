// Assignment 04 manuscript (Word). Run: node build_paper.js <out.docx>
const fs = require("fs");
const sizeOf = (p) => { const b = fs.readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType,
  WidthType, BorderStyle, ShadingType, HeadingLevel, Footer, PageNumber, ExternalHyperlink,
  LevelFormat, TabStopType,
} = require("docx");

const FIG = "/home/claude/paper/figs/";
const FONT = "Times New Roman";
const W = 9026; // A4 text width, 1in margins (DXA)

// ---------- helpers ----------
function runs(text, base = {}) {
  // **bold**, *italic*
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(new TextRun({ text: t.slice(2, -2), bold: true, ...base }));
    else out.push(new TextRun({ text: t.slice(1, -1), italics: true, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text), alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 276 }, ...o });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const B = (t) => new Paragraph({ children: runs(t), numbering: { reference: "bullets", level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 276 } });
const N = (t, ref = "nums") => new Paragraph({ children: runs(t), numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 276 } });

let figNo = 0, tabNo = 0;
function figure(file, caption, widthIn = 6.25) {
  figNo += 1;
  const { w, h } = sizeOf(FIG + file);
  const wpx = widthIn * 96, hpx = Math.round(wpx * h / w);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(FIG + file), transformation: { width: wpx, height: hpx },
        altText: { title: `Figure ${figNo}`, description: caption, name: file } })] }),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 200 },
      children: [new TextRun({ text: `Fig. ${figNo}. `, bold: true, size: 19 }), ...runs(caption, { size: 19 })] }),
  ];
}
const thin = { style: BorderStyle.SINGLE, size: 4, color: "808080" };
const none = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
function table(caption, header, rows, widths, opts = {}) {
  tabNo += 1;
  const total = widths.reduce((a, b) => a + b, 0);
  const mk = (cells, isHead, isLast) => new TableRow({
    tableHeader: isHead, cantSplit: true,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      shading: isHead ? { type: ShadingType.CLEAR, fill: "E8EEF6", color: "auto" } : (opts.hl && opts.hl(cells) ? { type: ShadingType.CLEAR, fill: "F3F6FB", color: "auto" } : undefined),
      borders: { top: isHead ? thin : none, bottom: (isHead || isLast) ? thin : none, left: none, right: none },
      children: [new Paragraph({ alignment: i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
        children: runs(String(c), { size: 19, bold: isHead || undefined, font: FONT }) })],
    })),
  });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80 },
      children: [new TextRun({ text: `TABLE ${roman(tabNo)}. `, bold: true, size: 19 }), ...runs(caption, { size: 19 })] }),
    new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths, alignment: AlignmentType.CENTER,
      rows: [mk(header, true, false), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
    ...(opts.note ? [new Paragraph({ spacing: { before: 60, after: 160 }, children: runs(opts.note, { size: 17, italics: true }) })] : [new Paragraph({ spacing: { after: 120 }, children: [] })]),
  ];
}
function roman(n) { return ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][n]; }
const link = (url) => new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, style: "Hyperlink" })] });

// ---------- content ----------
const C = [];
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: [new TextRun({ text: "Transfer Learning Closes the Data Gap in Tennis-Stroke Recognition: Reproducing and Improving SlowFast on THETIS", bold: true, size: 32 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: "Muhammad Ali (01-134232-226) and Zaviyar Choudary (01-134232-254)", size: 22 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: "Department of Computer Science, Bahria University, Islamabad, Pakistan", size: 21, italics: true })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: [new TextRun({ text: "Deep Learning (BSCS 7A), Assignment 04: Final Research Paper. Submitted to Ma'am Nabeela.", size: 20 })] }));
C.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "Code and results: ", size: 20 }), new ExternalHyperlink({ link: "https://github.com/moaliimmy/slowfast-thetis-a03", children: [new TextRun({ text: "https://github.com/moaliimmy/slowfast-thetis-a03", style: "Hyperlink", size: 20 })] })] }));

C.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 276 }, children: [new TextRun({ text: "Abstract—", bold: true, italics: true }), ...runs(
  "Recognising tennis strokes from video supports coaching, match statistics and highlight retrieval, but the strokes are short, several classes look almost identical, and public datasets are small. Hovad et al. trained a SlowFast 4x16 ResNet-50 network from scratch on the THETIS dataset (1,980 RGB clips, 12 stroke classes) and reported 73.96% test accuracy after 196 epochs. We re-implemented their pipeline in PyTorchVideo and reproduced it under a free-GPU budget: after 25 epochs (2.85 GPU-hours) the from-scratch model reached only 13.13% test accuracy and never predicted three classes, showing how data- and compute-hungry training from random weights is. We then changed one thing—initialising the identical network from Kinetics-400 weights and fine-tuning it—while keeping the data, split, augmentation and evaluation fixed. In 15 epochs (1.89 GPU-hours) the improved model reached 77.27% test accuracy and 77.09% macro F1 on the same 198 test videos, against 13.13% and 8.54% for our baseline (exact McNemar p = 6.3 × 10⁻³⁴), and also exceeded the published 73.96%. All 12 classes are now predicted, but confusions between flat, kick and slice serves cause 55.6% of the remaining errors. Transfer learning, not a new architecture, is the decisive factor for this dataset size; serve discrimination remains the open problem.")] }));
C.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 240 }, children: [new TextRun({ text: "Index Terms—", bold: true, italics: true }), new TextRun({ text: "action recognition, SlowFast, tennis, THETIS, transfer learning, Kinetics-400, reproducibility.", italics: true })] }));

// 1 Introduction
C.push(H1("1. Introduction"));
C.push(H2("1.1 Background"));
C.push(P("Video-based action recognition has moved from hand-crafted spatio-temporal features to deep networks that learn appearance and motion jointly, such as two-stream networks [6], 3D convolutional networks [7], [5], [8] and the two-pathway SlowFast design [3]. Sports are an attractive application because actions are well defined and a working classifier has direct value: it can count shots, build match statistics, retrieve rallies for review and give players feedback without manual annotation [1], [12]."));
C.push(H2("1.2 Importance and motivation"));
C.push(P("Tennis is harder than coarse action recognition. A stroke lasts one to three seconds, the racket and ball occupy a small part of the frame, and several stroke types differ only in racket angle, ball toss or timing [1], [12]. Public tennis video data are also scarce: THETIS [2], the most widely used academic benchmark, has only 1,980 RGB clips. A model that must learn 33.6 million parameters from such a dataset is likely to be limited by data rather than by its design. The topic also prepares our capstone work on padel shot recognition, a closely related racket sport with similar difficulties [24]."));
C.push(H2("1.3 Problem statement"));
C.push(P("Hovad et al. [1] trained SlowFast 4x16 from random weights on THETIS for 196 epochs and reported 73.96% test accuracy; a smaller 2x32 variant failed to learn (7.29%). Their paper omits the optimiser, learning rate and batch size, and their schedule needs about 24 GPU-hours on a T4, beyond a free student budget. Our own reproduction under that budget (Assignment 02) reached only 13.13%. The problem studied here is therefore: **can the same network reach or exceed the published accuracy on THETIS within a small compute budget, without changing the architecture, and which errors remain?**"));
C.push(H2("1.4 Research objectives and questions"));
C.push(P("The objectives were to (i) reproduce the SlowFast 4x16 baseline of [1] with a documented pipeline, (ii) implement the improvement proposed in Assignment 01 and (iii) compare the two under a controlled protocol. We address three research questions:"));
C.push(N("**RQ1.** Does initialising SlowFast 4x16 from Kinetics-400 weights [4] raise test accuracy and macro F1 above the from-scratch baseline on the same split and protocol?"));
C.push(N("**RQ2.** Does it remove the class collapse of the from-scratch model, so that all 12 classes are predicted?"));
C.push(N("**RQ3.** Where do the remaining errors concentrate, and do serve-type confusions still dominate as reported in [1]?"));
C.push(H2("1.5 Contributions"));
C.push(B("A documented PyTorchVideo re-implementation of the pipeline of [1], with the unreported hyperparameters filled from the PySlowFast configuration [21], and an honest reduced-budget reproduction (13.13% after 25 epochs) that quantifies the cost of training from scratch."));
C.push(B("A controlled transfer-learning experiment in which only the initialisation and its fine-tuning schedule change: 77.27% test accuracy in 15 epochs and 1.89 GPU-hours, above the published 73.96%."));
C.push(B("A paired statistical comparison (bootstrap confidence intervals and an exact McNemar test) and a per-class and error analysis showing that serve confusions remain the main failure mode."));
C.push(B("Public code, configurations, logs and figures, so that every number in this paper can be traced to a run output."));

// 2 Related work
C.push(H1("2. Related Work"));
C.push(H2("2.1 Deep learning for video action recognition"));
C.push(P("Two-stream networks [6] process RGB frames and optical flow separately and fuse their predictions. C3D [7] learns spatio-temporal features directly with 3D convolutions, and I3D [5] inflates ImageNet-pretrained 2D filters to 3D; Carreira and Zisserman also showed that pretraining on Kinetics [4] markedly improves accuracy on small datasets such as UCF-101 and HMDB-51. R(2+1)D [8] factorises 3D convolutions, SlowFast [3] uses a low-frame-rate pathway for appearance and a high-frame-rate, low-channel pathway for motion joined by lateral connections, and X3D [9] expands a small network along several axes for efficiency. Transformer models such as TimeSformer [10] and self-supervised VideoMAE [11] reach higher accuracy on large benchmarks but need large-scale pretraining and more compute. Skeleton-based models such as ST-GCN [17] classify actions from estimated joint positions."));
C.push(H2("2.2 Tennis and racket-sport stroke recognition"));
C.push(P("THETIS [2] provides RGB, depth, silhouette and skeleton recordings of 12 tennis strokes by 55 players; its authors reported about 60% accuracy on depth and 54% on 3D skeleton data with hand-crafted features, and no RGB result [1]. Vinyes Mora and Knottenbelt [12] represented THETIS RGB videos as sequences of CNN features classified by an LSTM, reported by [1] as an F1 of 47% for shot type. Cai et al. [13] proposed a historical LSTM that reached 74% average accuracy under five-fold cross-validation. TenniSet [14] uses broadcast footage for dense event recognition, where CNN-RNN models gave the best RGB results. Hovad et al. [1] trained three SlowFast variants from scratch on THETIS RGB and reached 73.96% test accuracy with 4x16, with serve-type confusion as the largest error source (44.4%). Fine-grained benchmarks in other sports, such as FineGym for gymnastics [15] and TTStroke-21 for table tennis [16], show the same pattern: models that perform well on coarse actions lose accuracy when classes differ by subtle motion. Table I summarises the THETIS results."));
C.push(...table("Reported results on THETIS (as stated by the cited sources; protocols differ, so the numbers are not directly comparable).",
  ["Study", "Input and model", "Reported result", "Protocol"],
  [["Gourgari et al. [2]", "Depth / 3D skeleton, hand-crafted", "60% / 54% acc.", "as reported in [1]"],
   ["Vinyes Mora & Knottenbelt [12]", "RGB, CNN features + LSTM", "47% F1 (shot type)", "as reported in [1]"],
   ["Cai et al. [13]", "RGB, historical LSTM", "74% acc.", "five-fold cross-val."],
   ["Hovad et al. [1]", "RGB, SlowFast 4x16 from scratch", "73.96% test acc.", "70/20/10 split"],
   ["**This work**", "**RGB, SlowFast 4x16, Kinetics-400 init**", "**77.27% test acc.**", "**70/20/10 split, seed 0**"]],
  [2350, 2900, 1800, 1976]));
C.push(H2("2.3 Limitations and research gap"));
C.push(P("Three gaps motivate this study. First, all published THETIS results train their video models from scratch or from image features, even though large-scale video pretraining is the standard remedy for small datasets [5], [27]; the collapse of the 2x32 model in [1] is a symptom of data starvation. Second, [1] does not report its optimiser, learning rate or batch size, so its 73.96% cannot be reproduced exactly, and its 196-epoch schedule is out of reach for many users. Third, published work reports overall accuracy and confusion matrices but rarely tests whether a gain is statistically significant on the small THETIS test set. We address these gaps by keeping the architecture of [1] fixed, adding only Kinetics-400 initialisation, documenting every setting, and evaluating with paired statistics."));

// 3 Methodology
C.push(H1("3. Methodology"));
C.push(H2("3.1 Dataset"));
C.push(P("THETIS [2] contains 1,980 RGB videos (640x480, 18 fps) of 12 tennis strokes performed indoors, without a ball, by 55 players (31 beginners and 24 experts). Each class has 165 videos. We downloaded only the VIDEO_RGB folder from the authors' official repository (github.com/THETIS-dataset/dataset); depth, silhouette and skeleton data were not used, as in [1]. Fig. 1 shows one frame per class and Fig. 2 the video lengths and the data split."));
C.push(...figure("fig_dataset_samples.png", "One frame per class from THETIS RGB (player p10, take 1), cropped to the player. Volleys and serves are visually close to other classes at this resolution. Frames from the THETIS dataset [2]."));
C.push(...figure("fig_dataset_stats.png", "Left: number of frames per video; 24.6% of videos are shorter than the 64-frame clip window and are padded by repeating the last frame. Right: videos per class in the stratified 70/20/10 split (seed 0), used unchanged for both models."));
C.push(H2("3.2 Data preprocessing"));
C.push(P("Each video was decoded once with ffmpeg and stored as JPEG frames with the short side resized to 256 pixels. A training sample is a 64-frame window: the fast pathway takes every second frame (32 frames) and the slow pathway every eighth (4 frames). Training clips are rescaled to a random short side of 256–320 pixels, randomly cropped to 224x224 and randomly flipped; pixels are normalised with mean 0.45 and standard deviation 0.225, which are also the Kinetics pretraining statistics. At test time each video gives 2 temporal clips x 3 spatial crops, and the softmax scores are averaged, following [1]."));
C.push(H2("3.3 Baseline architecture and original-paper methodology"));
C.push(P("The baseline is SlowFast 4x16 with a ResNet-50 [18] backbone (Fig. 3). The slow pathway processes 4 frames at full channel width to capture appearance; the fast pathway processes 32 frames with one-eighth of the channels to capture motion. After the stem and stages res2–res4, 5x1x1 lateral convolutions with temporal stride 8 fuse fast features into the slow pathway. Both pathways are average-pooled and concatenated (2,304 features); dropout 0.5 and a 12-way fully connected layer give the class scores. The network has 33.6 M parameters and needs 27.8 GFLOPs per 224x224 view, which matches the PySlowFast reference model [21] after scaling from 256x256."));
C.push(P("Hovad et al. [1] trained this model from random weights with PySlowFast for 196 epochs on a 70/20/10 split, with dropout, augmentation, weight decay and early stopping, and evaluated it with the 2x3 view protocol. They did not report the optimiser, learning rate, batch size or split seed. For our baseline (Assignment 02) we therefore used the PySlowFast defaults for this exact model: SGD with Nesterov momentum 0.9, base learning rate 0.1 for batch 64 (0.025 for our batch of 16, by linear scaling [25]), cosine decay [26], weight decay 10⁻⁴ and cross-entropy loss. Because 196 epochs needed about 24 GPU-hours, the baseline used a 40-epoch schedule with a 7-epoch warmup and was stopped after epoch 25; the best validation checkpoint (epoch 23) was tested."));
C.push(...figure("fig_architecture.png", "SlowFast 4x16 ResNet-50 as used by both models; shapes are channels x frames x height x width for one view. The improved model loads every tensor except the final 12-way classifier from the PyTorchVideo Kinetics-400 checkpoint."));
C.push(H2("3.4 Proposed improvement"));
C.push(P("Assignment 01 diagnosed the baseline's weakness as training a large video network from scratch on fewer than 2,000 clips and proposed three changes: Kinetics-400 pretraining, serve-focused balancing and augmentation, and an auxiliary pose stream. We implemented the first as the main improvement. A class-balanced loss would have no effect because THETIS is perfectly balanced (165 clips per class), so serve weighting was implemented only as an optional ablation; the pose stream was deferred because it needs a separate pose estimator on fast, blurred serves and a second network to train, which did not fit the free-GPU budget."));
C.push(P("The improved model uses exactly the baseline architecture but initialises it from the PyTorchVideo SlowFast R50 4x16 checkpoint trained on Kinetics-400 [4], [19] (75.34% Kinetics top-1). The 400-way classifier is replaced by a new, randomly initialised 12-way layer and all layers are fine-tuned. Kinetics contains about 240,000 clips of 400 human actions, so its features already encode body motion, limb pose and fast arm movement [4], [5]; reusing them should let THETIS teach only the final stroke distinctions [27]. Fine-tuning requires a lower learning rate than training from scratch, otherwise the pretrained features are overwritten, so the base learning rate was reduced to 0.005 (batch 16), the warmup to one epoch and the schedule to 15 epochs of cosine decay, and the new classifier learns ten times faster than the backbone."));
C.push(H2("3.5 Implementation details"));
C.push(P("Both models use the same code base (PyTorch [20] and PyTorchVideo [19]). A weight loader removes the 400-way classifier, strips any key prefixes and centre-crops a lateral kernel if a checkpoint uses a different temporal size; any other shape or key mismatch stops the run, so a silent partial load is impossible. The run log confirms that 660 of 662 tensors were loaded and only the classifier weight and bias were newly initialised. Training uses mixed precision, recomputes BatchNorm statistics over the training set before testing (precise BN) and saves a checkpoint to Google Drive after every epoch, so an interrupted run resumes from the last epoch."));
C.push(H2("3.6 Experimental methodology"));
C.push(P("The comparison is controlled (Fig. 4): both models use the same videos, preprocessing, augmentation, optimiser type, batch size, weight decay, dropout, precision and evaluation. Before training, the improved run regenerates the seed-0 split and asserts that every video falls in the same split as in the baseline. The variables that differ are the initialisation and the fine-tuning schedule that goes with it (learning rate, warmup, epoch count, classifier learning-rate multiplier). Model selection uses validation accuracy only; the test set was used once per model, after training. Because both models classify the same 198 test videos, the comparison is paired: we report a 10,000-sample paired bootstrap of the accuracy difference [23] and an exact McNemar test on the videos that only one model classifies correctly [22]."));
C.push(...figure("fig_workflow.png", "Experimental workflow. Data, split, augmentation and evaluation are shared; only the initialisation and its fine-tuning schedule differ between the baseline (Assignment 02) and the improved model (Assignment 03)."));

// 4 Experimental setup
C.push(H1("4. Experimental Setup"));
C.push(P("Table II lists the dataset split, training configuration and hyperparameters of both models, and Table III the hardware and software environment. Both runs used Google Colab with one NVIDIA T4 GPU."));
C.push(...table("Dataset split and training configuration.",
  ["Setting", "Baseline (A02)", "Improved (A03)"],
  [["Split (train / val / test)", "1,386 / 396 / 198, stratified, seed 0", "same split (verified video by video)"],
   ["Initialisation", "random", "Kinetics-400 (660/662 tensors)"],
   ["Optimiser", "SGD, Nesterov momentum 0.9", "same"],
   ["Batch size", "16", "16"],
   ["Base learning rate (batch 16)", "0.025", "0.005; classifier 0.05 (x10)"],
   ["Schedule", "7-epoch warmup, cosine over 40, stopped at 25", "1-epoch warmup, cosine over 15"],
   ["Epochs trained / best epoch", "25 / 23", "15 / 15"],
   ["Weight decay / dropout", "10⁻⁴ (none on BN) / 0.5", "same"],
   ["Loss", "cross-entropy", "same"],
   ["Clip / crop / augmentation", "64-frame window; 224 crop; jitter 256–320; flip", "same"],
   ["Precision / BN", "mixed precision; precise BN before test", "same"],
   ["Test protocol", "2 clips x 3 crops, softmax average", "same"]],
  [2700, 3163, 3163]));
C.push(...table("Hardware and software environment (from each run's environment.json).",
  ["Component", "Value"],
  [["Platform", "Google Colab (free tier), Linux"],
   ["GPU / CPU", "1 x NVIDIA Tesla T4, 15.6 GB; 2 CPU cores"],
   ["Framework", "Python 3.13, PyTorch 2.14.1 (CUDA 13.0), torchvision 0.29.1"],
   ["Video library", "PyTorchVideo 0.1.5; fvcore; ffmpeg 6.1.1"],
   ["Evaluation", "scikit-learn, SciPy, pandas, matplotlib"]],
  [2500, 6526]));
C.push(P("**Evaluation metrics.** We report top-1 accuracy (single view and 2x3 views), macro-averaged precision, recall and F1 (all classes weighted equally), per-class accuracy, serve-class accuracy (the three serve types together), the error groups defined in [1] (serve vs. serve, slice vs. volley, smash vs. serve) as shares of each model's errors, the confusion matrix, training cost in GPU-hours, and the paired statistics described in Section 3.6."));

// 5 Results
C.push(H1("5. Results"));
C.push(P("Table IV separates the results published by Hovad et al. [1] from the results we obtained. The improved model reaches 77.27% test accuracy, a gain of 64.14 points over our reproduced baseline (13.13%) on the same test videos, and 3.31 points above the published 4x16 result. Because the split seed of [1] is unknown, our test videos differ from theirs, so the comparison with the published numbers is indicative rather than paired."));
C.push(...table("Published versus our results (accuracy, %).",
  ["Model", "Source", "Train", "Val", "Test"],
  [["SlowFast 2x32, from scratch, 196 ep.", "Published [1]", "9.63", "10.10", "7.29"],
   ["SlowFast 4x16, from scratch, 196 ep.", "Published [1]", "80.39", "70.20", "73.96"],
   ["SlowFast 8x8, from scratch, 196 ep.", "Published [1]", "83.98", "67.17", "71.88"],
   ["SlowFast 4x16, from scratch, 25 ep. (baseline)", "Ours (A02)", "14.83", "17.93", "13.13"],
   ["**SlowFast 4x16, Kinetics-400 init, 15 ep. (improved)**", "**Ours (A03)**", "**90.48**", "**74.49**", "**77.27**"]],
  [3926, 1500, 1200, 1200, 1200], { note: "Train accuracy is measured on augmented clips at the best validation epoch; test accuracy uses 2 clips x 3 crops." }));
C.push(...table("Baseline versus improved model on the same 198 test videos.",
  ["Metric", "Baseline (A02)", "Improved (A03)", "Change"],
  [["Test accuracy, 2x3 views (%)", "13.13", "77.27", "+64.14"],
   ["Test accuracy, single view (%)", "12.12", "72.22", "+60.10"],
   ["Macro precision (%)", "7.44", "79.10", "+71.66"],
   ["Macro recall (%)", "13.14", "76.96", "+63.82"],
   ["Macro F1-score (%)", "8.54", "77.09", "+68.55"],
   ["Serve-class test accuracy (%)", "8.16", "48.98", "+40.82"],
   ["Classes never predicted", "3", "0", "−3"],
   ["Lowest / highest per-class accuracy (%)", "0.0 / 64.7", "25.0 / 94.1", "–"],
   ["Test accuracy, 95% bootstrap CI (%)", "[8.59, 18.18]", "[71.21, 82.83]", "[56.57, 71.21]"]],
  [3626, 1800, 1800, 1800], { note: "Exact McNemar test: 131 videos correct only for the improved model, 4 only for the baseline, p = 6.3 × 10⁻³⁴." }));
C.push(P("Fig. 5 summarises the headline metrics. Every metric improves by more than 60 points except serve-class accuracy, which rises from 8.2% to 49.0% but remains far below the other classes."));
C.push(...figure("fig_metrics.png", "Test-set metrics of the baseline and improved models (our results); the dotted line marks the published 4x16 test accuracy of Hovad et al. [1].", 5.6));
C.push(P("**Training behaviour.** Fig. 6 compares the learning curves. The baseline stayed at chance level for 15 epochs and reached its best validation accuracy of 17.9% at epoch 23. The improved model reached 41.9% validation accuracy after its first epoch, 62.1% at epoch 5 and 74.5% at epoch 15, still improving slightly when the schedule ended. Training accuracy (90.5%) ends 16 points above validation accuracy, a sign of moderate overfitting."));
C.push(...figure("fig_learning_curves.png", "Training (dashed) and validation (solid) loss and accuracy per epoch for both models; dotted lines mark chance level (ln 12 and 8.3%)."));
C.push(P("**Per-class results.** Table VI and Fig. 7 give per-class accuracy. Every class improves. Groundstrokes reach 87.5–94.1%, while the three serves remain the weakest classes: flat serve 56.3%, kick serve 64.7% and slice serve 25.0%. Flat serve has the lowest precision (39.1%) because it absorbs many wrong serve and smash predictions."));
C.push(...table("Per-class test results (%); improved-model precision, recall and F1 from its classification report.",
  ["Class", "Baseline acc.", "Improved acc.", "Improved P / R / F1"],
  [["Backhand", "5.88", "94.12", "94.1 / 94.1 / 94.1"],
   ["Forehand flat", "0.00", "94.12", "84.2 / 94.1 / 88.9"],
   ["Forehand slice", "0.00", "94.12", "76.2 / 94.1 / 84.2"],
   ["Forehand open stance", "12.50", "93.75", "93.8 / 93.8 / 93.8"],
   ["Two-handed backhand", "5.88", "88.24", "100 / 88.2 / 93.8"],
   ["Backhand volley", "64.71", "88.24", "88.2 / 88.2 / 88.2"],
   ["Backhand slice", "0.00", "87.50", "87.5 / 87.5 / 87.5"],
   ["Forehand volley", "37.50", "68.75", "91.7 / 68.8 / 78.6"],
   ["Smash", "6.25", "68.75", "100 / 68.8 / 81.5"],
   ["Kick serve", "0.00", "64.71", "50.0 / 64.7 / 56.4"],
   ["Flat serve", "25.00", "56.25", "39.1 / 56.3 / 46.2"],
   ["Slice serve", "0.00", "25.00", "44.4 / 25.0 / 32.0"]],
  [2826, 1800, 1800, 2600]));
C.push(...figure("fig_per_class.png", "Per-class test accuracy of both models on the same 198 test videos, sorted by the improved model; serve classes in bold.", 5.6));
C.push(P("**Error analysis.** Fig. 8 shows both confusion matrices and Table VII the error groups of [1]. The baseline predicted backhand volley for 32% of test videos and never predicted forehand flat, forehand slice or slice serve. The improved model has a clear diagonal; of its 45 errors, 25 (55.6%) are one serve type predicted as another (slice serve as flat or kick, 6 each; flat as kick, 5; kick as flat, 4), 9 (20.0%) are slice-versus-volley confusions, mostly forehand volley predicted as forehand slice (4), and 5 (11.1%) are smashes predicted as serves. The baseline's error shares are low only because its errors are spread over every class. Fig. 9 illustrates why serves are hard: the three serve types share the same stance, toss and trophy position and differ mainly in racket angle at contact, which covers a few pixels."));
C.push(...figure("fig_confusion.png", "Test confusion matrices (rows: true class, columns: predicted class; counts shown, colour is the row-normalised rate). Left: baseline; right: improved model."));
C.push(...table("Error groups as shares of each model's errors (%).",
  ["Error group", "Published 4x16 [1]", "Our baseline", "Our improved"],
  [["Serve vs. serve", "44.4", "8.14", "55.56"],
   ["Slice vs. volley", "20.4", "15.12", "20.00"],
   ["Smash vs. serve", "16.7", "4.65", "11.11"],
   ["Number of test errors", "–", "172", "45"]],
  [3026, 2000, 2000, 2000], { note: "[1] also attributes 9.3% of its errors to beginner-level technique, which we did not annotate." }));
C.push(...figure("fig_serve_frames.png", "Qualitative error analysis: five phases of a flat, kick and slice serve by the same player (THETIS [2]). The body motion is nearly identical; the classes differ mainly in toss position and racket angle at contact, the largest remaining error source."));

// 6 Discussion
C.push(H1("6. Discussion"));
C.push(H2("6.1 Interpretation and objective"));
C.push(P("The improvement achieved its objective. For RQ1, test accuracy rose from 13.13% to 77.27% and macro F1 from 8.54% to 77.09%; the 95% bootstrap interval of the difference, [56.6, 71.2] points, excludes zero, and the McNemar test (131 versus 4 discordant videos) rejects equal accuracy. For RQ2, the improved model predicts all 12 classes, and its weakest class rose from 0% to 25%. For RQ3, serve-type confusion is now the largest error source (55.6%), close to the 44.4% reported in [1], which suggests that both models, once trained, fail on the same visual ambiguity. The result supports the Assignment 01 diagnosis: the baseline was limited by training from scratch on a small dataset, not by its architecture."));
C.push(H2("6.2 Comparison and trade-offs"));
C.push(P("The 64-point gap over our baseline overstates what pretraining adds over a fully trained from-scratch model, because our baseline ran 25 of 196 epochs. The fairer reference is the published 73.96%: the fine-tuned model exceeds it after 15 epochs, roughly one-thirteenth of the published schedule. Table VIII lists the costs. The improvement adds no parameters and no inference cost, reduces training time, and costs only a one-off 264 MB checkpoint download and a dependency on Kinetics-400, a large dataset collected from YouTube."));
C.push(...table("Computational cost and complexity.",
  ["Cost", "Baseline (A02)", "Improved (A03)"],
  [["Parameters", "33.6 M", "33.6 M"],
   ["Inference cost per view", "27.8 GFLOPs", "27.8 GFLOPs"],
   ["Epochs", "25 (196 in [1])", "15"],
   ["Training time", "2.85 GPU-hours", "1.89 GPU-hours"],
   ["Mean time per epoch", "6.83 min", "7.56 min"],
   ["External resources", "none", "Kinetics-400 checkpoint (264 MB)"]],
  [3026, 3000, 3000], { note: "Time per epoch differs slightly because the runs used different Colab sessions." }));
C.push(H2("6.3 Limitations"));
C.push(B("**Single run per model.** Free Colab time allowed one seed per model, so run-to-run variance is unknown; the bootstrap and McNemar test cover test-set sampling only."));
C.push(B("**Under-trained baseline.** The from-scratch baseline ran 25 of 196 epochs, so the comparison with it measures pretraining plus convergence speed, not pretraining alone."));
C.push(B("**Bundled changes.** Initialisation, learning rate and schedule changed together; we did not ablate each, for example Kinetics weights at the baseline learning rate."));
C.push(B("**Clip-level split.** The split is random by clip, so the same player can appear in training and test; a player-disjoint split would test generalisation to new players."));
C.push(B("**Dataset scope.** THETIS is recorded indoors, from a fixed view and without a ball, so the results may not transfer to match footage. With 16–17 test videos per class, one video changes per-class accuracy by about 6 points."));
C.push(B("**Partial implementation of the plan.** The serve-focused loss (implemented, not run) and the pose stream proposed in Assignment 01 were not evaluated."));
C.push(H2("6.4 Challenges encountered"));
C.push(P("The main challenge was compute: the published 196-epoch schedule needed about 24 GPU-hours, which forced the shortened baseline. The missing hyperparameters of [1] had to be taken from the PySlowFast configuration. The PySlowFast 4x16 checkpoint is stored in the older Caffe2 format, so we used the PyTorchVideo checkpoint of the same model and wrote a strict weight loader. Keeping the split identical required regenerating it and checking it video by video. The improved run's Colab session was interrupted once after epoch 1 and resumed from the epoch-1 checkpoint with the same split and settings."));
C.push(H2("6.5 Implications"));
C.push(P("For small sports-video datasets, starting from a large action-recognition checkpoint matters more than the choice between similar architectures, and it also makes training affordable on free hardware. A single overall accuracy hides where models fail; reporting serve-class accuracy and error groups shows that the remaining difficulty is concentrated in a few visually similar classes. This is directly relevant to our padel project, whose shot types have the same property."));

// 7 Conclusion
C.push(H1("7. Conclusion and Future Work"));
C.push(P("We studied tennis-stroke recognition on THETIS with the SlowFast 4x16 network of Hovad et al. [1]. After re-implementing the pipeline and reproducing the from-scratch baseline under a free-GPU budget (13.13% test accuracy after 25 epochs), we kept the network, data and evaluation fixed and initialised it from Kinetics-400 weights. The fine-tuned model reached 77.27% test accuracy and 77.09% macro F1 in 15 epochs and 1.89 GPU-hours, a statistically significant gain over our baseline on the same test videos and 3.3 points above the published result. It predicts all 12 classes, but serve-type confusions cause 55.6% of its remaining errors. Our contributions are a documented reproduction, a controlled transfer-learning experiment with paired statistics, an error analysis, and public code and logs. The main limitations are single runs, an under-trained baseline, bundled training changes and a clip-level split."));
C.push(P("Future work, in order of expected value: repeat both runs with several seeds; ablate the fine-tuning recipe (Kinetics weights at the baseline learning rate, and a frozen-backbone linear probe); evaluate the serve-weighted loss already implemented in the code and serve-specific augmentation; add a pose stream (for example 2D keypoints with ST-GCN [17]) to separate the serve types; test larger pretrained models such as VideoMAE [11]; evaluate on a player-disjoint split; and transfer the recipe to padel footage [24]."));

// Declarations
C.push(H1("Acknowledgements and Disclosures"));
C.push(P("**Data and code.** THETIS RGB videos are used from the authors' public repository [2]. The Kinetics-400 checkpoint is from the PyTorchVideo model zoo [19], and the baseline configuration follows PySlowFast [21]. All results in Sections 5–6 come from our own runs; figures marked with [2] contain THETIS frames. Code, configurations, logs and figures are at https://github.com/moaliimmy/slowfast-thetis-a03 (Assignment 02 baseline repository: https://github.com/ZaviyarChouhdry/slowfast-thetis-repro)."));
C.push(P("**Use of AI tools.** In line with the course policy on disclosure, the authors used a generative AI assistant (Anthropic Claude) to help write and debug code, run and monitor the Colab experiments, generate figures and draft and edit text. The authors selected the research question and the improvement, reviewed all code and text, and take responsibility for the content. All numbers were produced by the reported runs."));

// References
C.push(H1("References"));
const refs = [
  'E. Hovad, T. Hougaard-Jensen, and L. K. H. Clemmensen, "Classification of tennis actions using deep learning," arXiv:2402.02545, 2024.',
  'S. Gourgari, G. Goudelis, K. Karpouzis, and S. Kollias, "THETIS: Three dimensional tennis shots, a human action dataset," in Proc. IEEE Conf. Computer Vision and Pattern Recognition Workshops (CVPRW), 2013.',
  'C. Feichtenhofer, H. Fan, J. Malik, and K. He, "SlowFast networks for video recognition," in Proc. IEEE/CVF Int. Conf. Computer Vision (ICCV), 2019, pp. 6202–6211.',
  'W. Kay et al., "The Kinetics human action video dataset," arXiv:1705.06950, 2017.',
  'J. Carreira and A. Zisserman, "Quo vadis, action recognition? A new model and the Kinetics dataset," in Proc. IEEE CVPR, 2017, pp. 6299–6308.',
  'K. Simonyan and A. Zisserman, "Two-stream convolutional networks for action recognition in videos," in Advances in Neural Information Processing Systems (NeurIPS), 2014.',
  'D. Tran, L. Bourdev, R. Fergus, L. Torresani, and M. Paluri, "Learning spatiotemporal features with 3D convolutional networks," in Proc. IEEE ICCV, 2015, pp. 4489–4497.',
  'D. Tran, H. Wang, L. Torresani, J. Ray, Y. LeCun, and M. Paluri, "A closer look at spatiotemporal convolutions for action recognition," in Proc. IEEE CVPR, 2018, pp. 6450–6459.',
  'C. Feichtenhofer, "X3D: Expanding architectures for efficient video recognition," in Proc. IEEE/CVF CVPR, 2020, pp. 203–213.',
  'G. Bertasius, H. Wang, and L. Torresani, "Is space-time attention all you need for video understanding?" in Proc. Int. Conf. Machine Learning (ICML), 2021.',
  'Z. Tong, Y. Song, J. Wang, and L. Wang, "VideoMAE: Masked autoencoders are data-efficient learners for self-supervised video pre-training," in Advances in NeurIPS, 2022.',
  'S. Vinyes Mora and W. J. Knottenbelt, "Deep learning for domain-specific action recognition in tennis," in Proc. IEEE CVPRW, 2017, pp. 114–122, doi: 10.1109/CVPRW.2017.27.',
  'J. Cai, X. Tang, H. Xia, and M. Chi, "RGB video based tennis action recognition using a deep historical long short-term memory," arXiv:1808.00845, 2018.',
  'H. Faulkner and A. Dick, "TenniSet: A dataset for dense fine-grained event recognition, localisation and description," in Proc. Int. Conf. Digital Image Computing: Techniques and Applications (DICTA), 2017.',
  'D. Shao, Y. Zhao, B. Dai, and D. Lin, "FineGym: A hierarchical video dataset for fine-grained action understanding," in Proc. IEEE/CVF CVPR, 2020.',
  'P.-E. Martin et al., "Sports video: Fine-grained action detection and classification of table tennis strokes from videos for MediaEval 2021," in Proc. MediaEval Workshop, 2021, arXiv:2112.11384.',
  'S. Yan, Y. Xiong, and D. Lin, "Spatial temporal graph convolutional networks for skeleton-based action recognition," in Proc. AAAI Conf. Artificial Intelligence, 2018.',
  'K. He, X. Zhang, S. Ren, and J. Sun, "Deep residual learning for image recognition," in Proc. IEEE CVPR, 2016, pp. 770–778.',
  'H. Fan et al., "PyTorchVideo: A deep learning library for video understanding," in Proc. ACM Int. Conf. Multimedia, 2021.',
  'A. Paszke et al., "PyTorch: An imperative style, high-performance deep learning library," in Advances in NeurIPS, 2019.',
  'H. Fan, Y. Li, B. Xiong, W.-Y. Lo, and C. Feichtenhofer, "PySlowFast," GitHub repository, 2020. [Online]. Available: https://github.com/facebookresearch/SlowFast',
  'Q. McNemar, "Note on the sampling error of the difference between correlated proportions or percentages," Psychometrika, vol. 12, no. 2, pp. 153–157, 1947.',
  'B. Efron and R. J. Tibshirani, An Introduction to the Bootstrap. New York, NY, USA: Chapman & Hall, 1993.',
  'R. Bada-Nerin et al., "PadelTracker100: A dataset for intelligent player and ball tracking in padel sports," Data in Brief, 2026, doi: 10.1016/j.dib.2026.112546.',
  'P. Goyal et al., "Accurate, large minibatch SGD: Training ImageNet in 1 hour," arXiv:1706.02677, 2017.',
  'I. Loshchilov and F. Hutter, "SGDR: Stochastic gradient descent with warm restarts," in Proc. Int. Conf. Learning Representations (ICLR), 2017.',
  'J. Yosinski, J. Clune, Y. Bengio, and H. Lipson, "How transferable are features in deep neural networks?" in Advances in NeurIPS, 2014.',
];
refs.forEach((r, i) => C.push(new Paragraph({ spacing: { after: 60 }, indent: { left: 480, hanging: 480 },
  tabStops: [{ type: TabStopType.LEFT, position: 480 }], alignment: AlignmentType.LEFT,
  children: [new TextRun({ text: `[${i + 1}]\t`, size: 19 }), new TextRun({ text: r, size: 19 })] })));

const doc = new Document({
  creator: "Muhammad Ali, Zaviyar Choudary",
  title: "Transfer Learning Closes the Data Gap in Tennis-Stroke Recognition",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 26, bold: true }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 22, bold: true, italics: true }, paragraph: { spacing: { before: 180, after: 80 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    { reference: "nums", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
    children: C,
  }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(process.argv[2], b); console.log("figs", figNo, "tables", tabNo); });
