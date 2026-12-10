#!/usr/bin/env python3
"""Benchmark Upscayl Jalur A: jalankan model pada gambar LR di manifest.json,
hitung PSNR/SSIM terhadap HR pasangannya, dan tulis ringkasan hasil.
Semua run bersifat sekuensial (satu proses upscayl-bin per run)."""
import argparse
import csv
import json
import pathlib
import statistics
import subprocess
import tempfile
import time
import zipfile

import numpy as np
from PIL import Image, ImageDraw

BASE = pathlib.Path(__file__).resolve().parent
ROOT = BASE.parent
BIN = ROOT / "resources" / "win" / "bin" / "upscayl-bin.exe"


def psnr(a, b):
    mse = float(np.mean((a.astype(np.float64) - b.astype(np.float64)) ** 2))
    if mse == 0:
        return float("inf")
    return 10 * np.log10(255.0**2 / mse)


def _uniform(x, win=11):
    # integral image untuk rata-rata jendela (padding refleksi)
    pad = win // 2
    xp = np.pad(x, pad, mode="reflect")
    ii = np.pad(xp, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    s = (ii[win:, win:] - ii[:-win, win:] - ii[win:, :-win] + ii[:-win, :-win])
    return s / (win * win)


def ssim(a, b):
    a = a.astype(np.float64)
    b = b.astype(np.float64)
    c1 = (0.01 * 255) ** 2
    c2 = (0.03 * 255) ** 2
    scores = []
    for ch in range(a.shape[2]):
        x, y = a[:, :, ch], b[:, :, ch]
        mx, my = _uniform(x), _uniform(y)
        vx = np.maximum(_uniform(x * x) - mx * mx, 0)
        vy = np.maximum(_uniform(y * y) - my * my, 0)
        cov = _uniform(x * y) - mx * my
        m = ((2 * mx * my + c1) * (2 * cov + c2)) / ((mx * mx + my * my + c1) * (vx + vy + c2))
        scores.append(float(np.mean(m)))
    return float(np.mean(scores))


def prepare_legacy():
    candidates = [ROOT / "backups" / "models-2.15.0-legacy.zip",
                  ROOT.parent / "upscayl-legacy-backup" / "models-2.15.0-legacy.zip"]
    zpath = next((c for c in candidates if c.exists()), candidates[0])
    if not zpath.exists():
        return None
    dest = pathlib.Path(tempfile.gettempdir()) / "legacy-models"
    dest.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zpath) as z:
        for name in z.namelist():
            if "upscayl-standard-4x" in name or "upscayl-lite-4x" in name:
                z.extract(name, dest)
    return dest


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-legacy", action="store_true", help="jangan jalankan baseline model lama")
    ap.add_argument("--only", nargs="*", help="filter nama model, mis. lsdirplus-4x")
    args = ap.parse_args()

    manifest = json.loads((BASE / "manifest.json").read_text(encoding="utf-8"))
    models = [
        ("lsdirplus-4x", ROOT / "resources" / "models", "lsdirplus-4x"),
        ("nomos8k-sc-4x", ROOT / "resources" / "models", "nomos8k-sc-4x"),
        ("realesrgan-anime-4x", ROOT / "resources" / "models", "realesrgan-anime-4x"),
    ]
    if not args.skip_legacy:
        legacy = prepare_legacy()
        if legacy:
            models += [
                ("legacy-standard-4x", legacy, "upscayl-standard-4x"),
                ("legacy-lite-4x", legacy, "upscayl-lite-4x"),
            ]
    if args.only:
        models = [m for m in models if m[0] in args.only]

    results_dir = BASE / "results"
    rows = []
    for label, models_path, model_name in models:
        out_dir = results_dir / label
        out_dir.mkdir(parents=True, exist_ok=True)
        for item in manifest:
            lr = BASE / item["lr"]
            hr = BASE / item["hr"]
            out = out_dir / f"{item['id']}-{item['category']}.png"
            cmd = [str(BIN), "-i", str(lr), "-o", str(out), "-m", str(models_path),
                   "-n", model_name, "-g", "0", "-f", "png"]
            t0 = time.time()
            try:
                cp = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
                secs = time.time() - t0
                tail = (cp.stderr or "")[-300:].replace("\n", " ")
            except Exception as e:  # timeout dsb.
                secs = time.time() - t0
                rows.append({"model": label, "item": item["id"], "category": item["category"],
                             "success": False, "seconds": round(secs, 2), "out_w": "", "out_h": "",
                             "psnr": "", "ssim": "", "error": str(e)[:200]})
                print("FAIL", label, item["id"], e, flush=True)
                continue
            if out.exists():
                o = np.asarray(Image.open(out).convert("RGB"))
                h = np.asarray(Image.open(hr).convert("RGB"))
                ok = o.shape == h.shape
                row = {"model": label, "item": item["id"], "category": item["category"],
                       "success": ok, "seconds": round(secs, 2),
                       "out_w": o.shape[1], "out_h": o.shape[0],
                       "psnr": round(psnr(o, h), 3) if ok else "",
                       "ssim": round(ssim(o, h), 4) if ok else "",
                       "error": "" if ok else f"shape {o.shape} != HR {h.shape}"}
            else:
                row = {"model": label, "item": item["id"], "category": item["category"],
                       "success": False, "seconds": round(secs, 2), "out_w": "", "out_h": "",
                       "psnr": "", "ssim": "", "error": tail}
            rows.append(row)
            print(f"{label:22s} item {item['id']} {item['category']:18s} "
                  f"ok={row['success']} {row['seconds']}s psnr={row['psnr']} ssim={row['ssim']}", flush=True)

    with open(BASE / "results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)

    summary = {}
    for label, _, _ in models:
        rs = [r for r in rows if r["model"] == label and r["success"]]
        if rs:
            summary[label] = {
                "n_ok": len(rs), "n_total": len([r for r in rows if r["model"] == label]),
                "mean_seconds": round(statistics.mean(r["seconds"] for r in rs), 2),
                "mean_psnr": round(statistics.mean(r["psnr"] for r in rs), 3),
                "median_psnr": round(statistics.median(r["psnr"] for r in rs), 3),
                "mean_ssim": round(statistics.mean(r["ssim"] for r in rs), 4),
            }
    (BASE / "results-summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")

    lines = ["# Ringkasan Benchmark Jalur A", "",
             "| Model | Berhasil | Rata2 Waktu (dtk) | Rata2 PSNR (dB) | Median PSNR | Rata2 SSIM |",
             "|---|---|---|---|---|---|"]
    for label, s in summary.items():
        lines.append(f"| {label} | {s['n_ok']}/{s['n_total']} | {s['mean_seconds']} | {s['mean_psnr']} | {s['median_psnr']} | {s['mean_ssim']} |")
    lines += ["", "Detail per gambar ada di `results.csv`; SSIM dihitung per channel dengan jendela 11x11.",
              "PSNR/SSIM hanya bermakna untuk item yang LR-nya diturunkan dari HR yang sama (semua item di manifest)."]
    (BASE / "results-summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # contact sheet: baris=item, kolom=model lalu HR
    cols = [m[0] for m in models]
    thumb = 150
    sheet = Image.new("RGB", ((len(cols) + 1) * (thumb + 8) + 8, len(manifest) * (thumb + 22) + 8), "white")
    d = ImageDraw.Draw(sheet)
    for j, label in enumerate(cols + ["HR"]):
        d.text((8 + j * (thumb + 8) + 4, 4), label, fill=(0, 0, 0))
    for i, item in enumerate(manifest):
        y = 8 + 20 + i * (thumb + 22)
        for j, label in enumerate(cols + ["HR"]):
            if label == "HR":
                p = BASE / item["hr"]
            else:
                p = results_dir / label / f"{item['id']}-{item['category']}.png"
            x = 8 + j * (thumb + 8)
            if p.exists():
                im = Image.open(p).convert("RGB"); im.thumbnail((thumb, thumb))
                sheet.paste(im, (x + (thumb - im.width) // 2, y))
    sheet.save(results_dir / "contact-sheet.jpg", quality=88)
    print("SELESAI. Ringkasan:", json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
