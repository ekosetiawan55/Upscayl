import fs from "fs";
import { nativeImage } from "electron";
import logit from "./logit";

// Restorasi klasik untuk foto lawas (tahap pra-proses sebelum denoise/upscale):
// 1) peregangan kontras per-channel (persentil 0,5-99,5) untuk foto pudar,
// 2) sedikit boost saturasi,
// 3) perbaikan goresan/debu: piksel yang menyimpang jauh dari median 3x3
//    diganti dengan warna piksel tetangga yang bermedian.
// Mengembalikan false bila gambar tidak dapat dibaca/ditulis.
export function restoreOldPhoto(inputPath: string, outputPath: string): boolean {
  try {
    const img = nativeImage.createFromPath(inputPath);
    if (img.isEmpty()) return false;
    const { width, height } = img.getSize();
    const bitmap = img.toBitmap(); // BGRA
    const npix = width * height;
    if (bitmap.length < npix * 4) return false;

    // Histogram per channel (B,G,R)
    const hist: number[][] = [new Array(256).fill(0), new Array(256).fill(0), new Array(256).fill(0)];
    for (let i = 0; i < npix; i++) {
      const o = i * 4;
      hist[0][bitmap[o]]++;
      hist[1][bitmap[o + 1]]++;
      hist[2][bitmap[o + 2]]++;
    }
    const lut: number[][] = [];
    for (let c = 0; c < 3; c++) {
      let lo = 0, hi = 255, acc = 0;
      const loT = npix * 0.005, hiT = npix * 0.995;
      for (let v = 0; v < 256; v++) { acc += hist[c][v]; if (acc >= loT) { lo = v; break; } }
      acc = 0;
      for (let v = 0; v < 256; v++) { acc += hist[c][v]; if (acc >= hiT) { hi = v; break; } }
      const scale = 255 / Math.max(hi - lo, 1);
      const channelLut = new Array(256);
      for (let v = 0; v < 256; v++) {
        channelLut[v] = Math.max(0, Math.min(255, Math.round((v - lo) * scale)));
      }
      lut.push(channelLut);
    }
    // Terapkan stretch + saturasi 1.10 berbasis luminansi
    for (let i = 0; i < npix; i++) {
      const o = i * 4;
      const b = lut[0][bitmap[o]], g = lut[1][bitmap[o + 1]], r = lut[2][bitmap[o + 2]];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      bitmap[o] = Math.max(0, Math.min(255, Math.round(lum + (b - lum) * 1.10)));
      bitmap[o + 1] = Math.max(0, Math.min(255, Math.round(lum + (g - lum) * 1.10)));
      bitmap[o + 2] = Math.max(0, Math.min(255, Math.round(lum + (r - lum) * 1.10)));
    }

    // Perbaikan goresan/debu: outlier terhadap median luminansi 3x3
    const lumArr = new Float32Array(npix);
    for (let i = 0; i < npix; i++) {
      const o = i * 4;
      lumArr[i] = 0.299 * bitmap[o + 2] + 0.587 * bitmap[o + 1] + 0.114 * bitmap[o];
    }
    const vals = new Float32Array(9);
    const idxs = new Int32Array(9);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let k = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const idx = (y + dy) * width + (x + dx);
            vals[k] = lumArr[idx];
            idxs[k] = idx;
            k++;
          }
        }
        const sortedIdx = Array.from(idxs);
        const sortedVals = Array.from(vals).sort((a, b) => a - b);
        const med = sortedVals[4];
        const center = y * width + x;
        if (Math.abs(lumArr[center] - med) > 42) {
          let best = sortedIdx[0], bestDiff = Infinity;
          for (let j = 0; j < 9; j++) {
            const d = Math.abs(vals[j] - med);
            if (d < bestDiff) { bestDiff = d; best = idxs[j]; }
          }
          const co = center * 4, bo = best * 4;
          bitmap[co] = bitmap[bo];
          bitmap[co + 1] = bitmap[bo + 1];
          bitmap[co + 2] = bitmap[bo + 2];
        }
      }
    }

    const outImg = nativeImage.createFromBitmap(bitmap, { width, height });
    if (outImg.isEmpty()) return false;
    fs.writeFileSync(outputPath, outImg.toPNG());
    logit("Old-photo restoration done:", outputPath);
    return true;
  } catch (e) {
    logit("Old-photo restoration failed:", e);
    return false;
  }
}
