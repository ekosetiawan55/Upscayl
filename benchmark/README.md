# Benchmark Upscayl Jalur A ? 15 Gambar Uji

Direktori ini berisi set benchmark berpasangan untuk Fase 1 rencana Jalur A
(lihat `../dokumentasi.md`): setiap item punya gambar HR (referensi bersih) dan
LR (input terdegradasi hasil downscale 4x + degradasi sesuai kategori).
Karena ada pasangan HR/LR, kualitas model dapat diukur secara kuantitatif
(PSNR/SSIM) di samping penilaian visual.

## Struktur

```
benchmark/
  README.md            (file ini)
  manifest.json        (metadata 15 item)
  contact-sheet-lr.jpg (pratinjau semua LR dalam satu gambar)
  images/
    HR/                (15 gambar referensi)
    LR/                (15 gambar input terdegradasi)
```

## Daftar Gambar

| ID | Kategori | Sumber | Degradasi LR | Ukuran HR -> LR |
|---|---|---|---|---|
| 01 | photo-clean | 1080p_explainer.jpg crop foto tengah (700,560) | bicubic downscale 4x | 512x512 -> 128x128 |
| 02 | photo-jpeg | 1080p_explainer.jpg crop foto (950,500) | bicubic 4x + JPEG q35 | 512x512 -> 128x128 |
| 03 | photo-noise | 1080p_explainer.jpg crop foto (650,650) | bicubic 4x + Gaussian noise sigma18 + JPEG q70 | 512x512 -> 128x128 |
| 04 | photo-blur | 1080p_explainer.jpg crop center-right | bicubic 4x + blur radius1.2 | 512x512 -> 128x128 |
| 05 | photo-mixed | 1080p_explainer.jpg crop foto (1200,650) | bicubic 4x + blur0.8 + noise sigma12 + JPEG q45 | 512x512 -> 128x128 |
| 06 | ui-text-clean | screen1.png UI crop | bicubic 4x | 512x512 -> 128x128 |
| 07 | ui-text-jpeg | screen1.png UI crop 2 | bicubic 4x + JPEG q40 | 512x512 -> 128x128 |
| 08 | anime-clean | to_upscale.jpeg (asli 256px) | bicubic downscale 4x (256->64) | 256x256 -> 64x64 |
| 09 | anime-jpeg | sintetik flat shapes | bicubic 4x + JPEG q50 | 512x512 -> 128x128 |
| 10 | digital-grad | sintetik gradient halus | bicubic 4x + JPEG q60 | 512x512 -> 128x128 |
| 11 | architecture-real | Internet (Openverse): Amsterdam School architecture facade (Fons Heijnsbroek) | bicubic downscale 4x | 512x512 -> 128x128 |
| 12 | animal-fur | Internet (Openverse): Close-up tabby cat (Openverse) | bicubic downscale 4x | 512x512 -> 128x128 |
| 13 | night-real | Internet (Openverse): City night street car (Openverse) | bicubic 4x + Gaussian noise sigma15 | 512x512 -> 128x128 |
| 14 | portrait-real | Internet (Openverse): Woman's face (Openverse) | bicubic 4x + Gaussian noise sigma10 | 512x512 -> 128x128 |
| 15 | old-photo-real | Internet (Openverse): Exterior of Residence of George W Callahan, 1904 | bicubic 4x + noise sigma8 + JPEG q55 | 512x512 -> 128x128 |
## Catatan sumber

- Item 01-08 memakai crop dari aset proyek sendiri (`1080p_banner.jpg`, `1080p_explainer.jpg`, `screen1.png`, `to_upscale.jpeg`).
- Item 11-15 adalah foto asli yang diunduh dari Openverse (CC0 / Public Domain Mark), file mentahnya disimpan di `sources_raw/` dengan URL dan lisensi tercatat di `manifest.json`.
- Item 09-10 adalah pola sintetik yang digenerate dengan PIL (bentuk datar anime dan gradien digital) untuk kategori yang tidak tersedia sebagai foto lisensi bebas.
- Karena itu set ini berfungsi sebagai benchmark awal yang dapat direproduksi di samping foto asli dari Openverse.

## Cara menjalankan benchmark (contoh CLI)

Untuk setiap model di `resources/models`, jalankan `upscayl-bin.exe` pada
semua LR dengan tile/GPU/TTA yang sama, lalu bandingkan output 4x terhadap HR:

```powershell
# contoh satu item
& .\resources\win\bin\upscayl-bin.exe `
  -i benchmark\images\LR\01-photo-clean-lr.png `
  -o benchmark\output\lsdirplus-4x\01.png `
  -m resources\models -n lsdirplus-4x -g 0 -f png
```

Ukur untuk setiap model: waktu proses, keberhasilan (exit/output ada),
dimensi output, PSNR/SSIM terhadap HR padanannya, dan penilaian visual crop 100%
(terutama item 05 mixed, 13 lowlight-noise, 15 old-photo-faded).

## Batasan

- Degradasi bersifat simulasi terkontrol, bukan degradasi kamera nyata.
- Item 14 (gradien kulit) dan 15 (sepia simulasi) adalah proksi untuk wajah
  dan foto lawas, bukan foto orang/foto lawas asli.
- Set ini tidak masuk ke installer aplikasi (electron-builder hanya
  mempack `export/` dan `renderer/out`).
