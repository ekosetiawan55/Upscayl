# Model Credits / Lisensi Model

Model-model berikut didistribusikan dengan aplikasi ini. Kredit wajib disertakan
sesuai lisensi masing-masing.

## lsdirplus-4x (4xLSDIRplus)
- Penulis: Helaman
- Lisensi: CC BY 4.0 (Attribution/commercial use allowed, credit required)
- Sumber: https://openmodeldb.info/models/4x-LSDIRplus
- Deskripsi: Interpolasi 4xLSDIRplusC dan 4xLSDIRplusR, dataset LSDIR,
  menangani kompresi JPG serta sedikit noise/blur.

## nomos8k-sc-4x (4xNomos8kSC)
- Penulis: Helaman
- Lisensi: CC BY 4.0 (commercial use allowed, credit required)
- Sumber: https://openmodeldb.info/models/4x-Nomos8kSC
- Deskripsi: Photo upscaler 4x dengan degradasi OTF kompresi JPG dan blur,
  dataset Nomos8k_sfw oleh musl.

Konversi NCNN dibuat dengan chaiNNer oleh proyek Universal-NCNN-Upscaler
(TNTwise): https://github.com/TNTwise/Universal-NCNN-Upscaler
Model tetap tunduk pada lisensi pemiliknya masing-masing.

## realesrgan-anime-4x (RealESRGAN_x4plus_anime_6B)
- Penulis: Tencent ARC Lab (Xintao Wang dkk.)
- Lisensi: BSD 3-Clause
- Sumber: https://github.com/xinntao/Real-ESRGAN
- Deskripsi: Model ESRGAN kecil 6-block yang dioptimasi untuk anime/animasi 4x.

## denoise-1x (1x-WB-Denoise)
- Sumber: https://huggingface.co/uwg/upscaler (ESRGAN/1x-WB-Denoise.pth)
- Lisensi repo: MIT
- Arsitektur: SRVGGNetCompact 1x (150.275 parameter)
- Konversi: spandrel (load) -> TorchScript trace -> pnnx ke NCNN fp16;
  nama blob input/output diselaraskan menjadi `data`/`output` agar kompatibel
  dengan upscayl-bin. Dipakai hanya sebagai pass 1x sebelum upscale bila
  Noise Reduction diaktifkan; tidak muncul di daftar model.
