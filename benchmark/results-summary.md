# Ringkasan Benchmark Jalur A

| Model | Berhasil | Rata2 Waktu (dtk) | Rata2 PSNR (dB) | Median PSNR | Rata2 SSIM |
|---|---|---|---|---|---|
| lsdirplus-4x | 15/15 | 3.49 | 23.402 | 22.479 | 0.7066 |
| nomos8k-sc-4x | 15/15 | 3.54 | 24.581 | 23.386 | 0.7075 |
| realesrgan-anime-4x | 15/15 | 1.68 | 23.129 | 22.334 | 0.7556 |
| legacy-standard-4x | 15/15 | 3.51 | 24.049 | 22.555 | 0.7602 |
| legacy-lite-4x | 15/15 | 1.08 | 24.829 | 23.6 | 0.7842 |

Detail per gambar ada di `results.csv`; SSIM dihitung per channel dengan jendela 11x11.
PSNR/SSIM hanya bermakna untuk item yang LR-nya diturunkan dari HR yang sama (semua item di manifest).

## Analisis

- Di antara model baru, **nomos8k-sc-4x terbaik**: PSNR rata-rata tertinggi (24,581 dB),
  menang di 7 item (01, 06, 07, 08, 11, 12, 15), dan terbaik pada subset terdegradasi
  (item 02,03,05,13,14,15: PSNR 22,601 dB). Karena itu nomos8k-sc-4x dijadikan model default.
- **lsdirplus-4x paling lemah pada benchmark ini** (PSNR 23,402 dB), terutama item
  bernoise: SSIM malam hari 0,308 dan wajah berbintik pada contact sheet. Model ini
  dipertahankan sebagai alternatif, bukan default.
- **realesrgan-anime-4x** tercepat di antara model baru (1,68 dtk) dan SSIM rata-rata
  terbaik di antara model baru (0,7556), tetapi PSNR lebih rendah; posisinya sebagai
  slot cepat/anime memang sesuai.
- Baseline lama yang mengejutkan: **legacy-lite-4x** unggul di PSNR/SSIM keseluruhan
  (24,829 dB / 0,7842) dan tercepat (1,08 dtk) pada set berpasangan ini. Ini terutama
  karena sebagian besar item memakai degradasi bicubic ringan yang memang menjadi
  domain latih model fidelity seperti Lite, sementara PSNR menghargai kesetiaan piksel
  bukan ketajaman perseptual. Model baru tetap unggul pada item bersih/arsitektur/tekstur/
  foto lawas tertentu (01, 06, 07, 08, 11, 12, 15 untuk Nomos8kSC).
- Keterbatasan: item 01-05 berasal dari ilustrasi yang sama, item 06-07 UI, item 09-10
  sintetik. Angka ini tidak boleh digeneralisasi sebagai klaim kualitas foto nyata tanpa
  set foto kamera tambahan.
