"""SlowFast 4x16 ResNet-50 built with PyTorchVideo, configured to match PySlowFast."""
import argparse

import torch
from pytorchvideo.models.slowfast import create_slowfast

from utils import load_config, save_json


def build_model(cfg, load_weights=True):
    m = cfg["model"]
    d = cfg["data"]
    t_fast = d["num_frames"]
    t_slow = t_fast // m["alpha"]
    s = d["train_crop_size"] // 32
    model = create_slowfast(
        model_depth=50,
        model_num_class=m["num_classes"],
        slowfast_channel_reduction_ratio=(m["beta_inv"],),
        slowfast_conv_channel_fusion_ratio=m["fusion_conv_channel_ratio"],
        slowfast_fusion_conv_kernel_size=(m["fusion_kernel_size"], 1, 1),
        slowfast_fusion_conv_stride=(m["alpha"], 1, 1),
        dropout_rate=m["dropout"],
        head_pool_kernel_sizes=((t_slow, s, s), (t_fast, s, s)),
        head_activation=None,  # logits; softmax is applied at test time
    )
    if load_weights and m.get("pretrained_path"):  # Assignment 03: Kinetics-400 initialisation
        m["pretrained_report"] = load_pretrained(model, m["pretrained_path"])
    return model


# PyTorchVideo model zoo, SlowFast R50 4x16 trained on Kinetics-400 (75.34% top-1).
KINETICS_4x16_URL = ("https://dl.fbaipublicfiles.com/pytorchvideo/model_zoo/"
                     "kinetics/SLOWFAST_4x16_R50.pyth")


def _strip_prefix(sd):
    """Checkpoints saved from PySlowFast wrappers may prefix keys with 'module.' / 'model.'."""
    for p in ("module.", "model."):
        if sd and all(k.startswith(p) for k in sd):
            sd = {k[len(p):]: v for k, v in sd.items()}
    return sd


def load_pretrained(model, path_or_url):
    """Load Kinetics weights into the 12-class SlowFast 4x16.

    * the 400-way classifier (blocks.6.proj) is dropped; the new 12-way head stays random
    * a lateral-connection kernel of a different temporal length (e.g. 7 taps from an
      8x8 checkpoint) is centre-cropped to our 5 taps
    * anything else that does not match raises, so a silent partial load is impossible
    """
    if str(path_or_url).startswith("http"):
        ck = torch.hub.load_state_dict_from_url(path_or_url, map_location="cpu", progress=True)
    else:
        ck = torch.load(path_or_url, map_location="cpu", weights_only=False)
    sd = ck.get("model_state", ck.get("model", ck)) if isinstance(ck, dict) else ck
    sd = _strip_prefix(dict(sd))
    own = model.state_dict()
    kept, dropped_head, cropped = {}, [], []
    for k, v in sd.items():
        if k.startswith("blocks.6.proj"):
            dropped_head.append(k)
            continue
        if k in own and v.shape != own[k].shape and v.dim() == 5 and \
                v.shape[:2] == own[k].shape[:2] and v.shape[3:] == own[k].shape[3:]:
            t_src, t_dst = v.shape[2], own[k].shape[2]
            s = (t_src - t_dst) // 2
            v = v[:, :, s:s + t_dst].contiguous()
            cropped.append(f"{k}: {t_src} -> {t_dst} taps")
        kept[k] = v
    bad_shape = [k for k, v in kept.items() if k in own and v.shape != own[k].shape]
    if bad_shape:
        raise RuntimeError(f"Shape mismatch for {len(bad_shape)} tensors, e.g. {bad_shape[:3]}")
    missing, unexpected = model.load_state_dict(kept, strict=False)
    missing = [k for k in missing if not k.startswith("blocks.6.proj")]
    if missing or unexpected:
        raise RuntimeError(f"Pretrained load incomplete: missing={missing[:5]} "
                           f"unexpected={unexpected[:5]}")
    report = {"source": str(path_or_url), "tensors_loaded": len(kept),
              "tensors_in_model": len(own), "reinitialised": ["blocks.6.proj.weight", "blocks.6.proj.bias"],
              "dropped_from_checkpoint": dropped_head, "temporally_cropped": cropped}
    print(f"Loaded Kinetics weights: {len(kept)}/{len(own)} tensors, new 12-way head, "
          f"cropped={cropped or 'none'}")
    return report


def summarise(cfg, out_path=None):
    """Per-stage output shapes for both pathways, parameter count, GFLOPs."""
    model = build_model(cfg, load_weights=False).eval()
    d = cfg["data"]
    c = d["train_crop_size"]
    x = [torch.zeros(1, 3, d["num_frames"] // cfg["model"]["alpha"], c, c),
         torch.zeros(1, 3, d["num_frames"], c, c)]
    rows = []

    def hook(name):
        def f(_, __, out):
            if isinstance(out, (list, tuple)):
                rows.append((name, [list(o.shape[1:]) for o in out]))
            else:
                rows.append((name, [list(out.shape[1:])]))
        return f

    names = ["stem (conv1 + pool)", "res2", "res3", "res4", "res5", "pathway pool", "head"]
    for i, blk in enumerate(model.blocks):
        blk.register_forward_hook(hook(names[i] if i < len(names) else f"block{i}"))
    in_shapes = [list(t.shape[1:]) for t in x]
    with torch.no_grad():
        model(list(x))  # PyTorchVideo fuses pathways in place, so pass a copy
    total = sum(p.numel() for p in model.parameters())
    summary = {
        "input_slow_CTHW": in_shapes[0],
        "input_fast_CTHW": in_shapes[1],
        "note": "slow-pathway channels after each stage include the channels fused in from the fast pathway",
        "stages": [{"stage": n, "output_shapes_CTHW": s} for n, s in rows],
        "params_million": round(total / 1e6, 2),
    }
    try:
        from fvcore.nn import FlopCountAnalysis
        fl = FlopCountAnalysis(model, ([t.clone() for t in x],))
        fl.unsupported_ops_warnings(False)
        fl.uncalled_modules_warnings(False)
        summary["gflops_per_view"] = round(fl.total() / 1e9, 1)
    except Exception as e:
        summary["gflops_per_view"] = f"n/a ({type(e).__name__})"
    if out_path:
        save_json(summary, out_path)
        with open(out_path.replace(".json", ".txt"), "w") as f:
            f.write(str(model))
    return summary


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", required=True)
    ap.add_argument("--out", default="model_summary.json")
    args = ap.parse_args()
    import json
    print(json.dumps(summarise(load_config(args.config), args.out), indent=2))
