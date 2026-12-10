# Status Penghapusan Telemetri & Mode Offline

Proyek: `upscayl-2.15.0`
Tujuan: menghapus telemetri dan semua permintaan jaringan otomatis agar aplikasi berjalan offline.

## Keputusan

- Menghapus **semua request otomatis** (PostHog, auto-updater, berita, Firebase, termbin, video YouTube).
- Menghapus toggle UI terkait (`Help Improve Upscayl`, `Auto Update`) beserta atom dan terjemahannya.
- Membuang dependensi yang tidak dipakai dari `package.json` dan `package-lock.json`.
- Tautan eksternal yang hanya dibuka saat diklik (docs, GitHub, donate, mailto) **sengaja dipertahankan**.

## Rencana implementasi

1. Cabut PostHog: hapus wrapper, import, `capture`, dan dependensinya.
2. Bersihkan atom, toggle settings, opsi onboarding, dan string locale.
3. Matikan `electron-updater`: import, listener, blok pengecekan update, file perintah, konfigurasi publish.
4. Hapus/news fetch, Firebase/cloud modal, termbin POST, dan iframe YouTube.
5. Buang dependensi dari manifest dan lockfile.
6. Verifikasi: grep menyeluruh + `npm run tsc` + `npm run build`.

## Yang sudah dikerjakan

### Telemetri (PostHog)
- Menghapus `renderer/components/posthog-provider-wrapper.tsx` (API key `phc_...`, `api_host`, `app_launched`, register data sistem).
- `renderer/pages/_app.tsx`: menghapus import dan `<PostHogProviderWrapper>`.
- `renderer/components/sidebar/upscayl-tab/select-model-dialog.tsx`: menghapus import `posthog` dan `posthog.capture("model_selected", ...)`.
- `posthog-js` dibuang dari `package.json` dan `package-lock.json`.

### Auto-updater
- `electron/main-window.ts`: menghapus import `autoUpdater` dan blok `checkForUpdates()`.
- `electron/index.ts`: menghapus import `autoUpdater`, import `autoUpdate`, dan listener `update-downloaded`.
- Menghapus `electron/commands/auto-update.ts`.
- `electron-updater`, script `publish-*`, dan `build.publish` dibuang dari `package.json`.

### Request jaringan lain
- Menghapus `renderer/components/news-modal.tsx` dan `renderer/atoms/news-atom.ts` (fetch berita dari GitHub).
- `renderer/components/sidebar/index.tsx`: menghapus import dan render `<NewsModal />`.
- `renderer/components/footer.tsx`: ditulis ulang tanpa atom/tombol berita.
- Menghapus `renderer/firebase.ts` dan `renderer/components/upscayl-cloud-modal.tsx`.
- `renderer/components/sidebar/settings-tab/index.tsx`: menghapus blok modal cloud dan fungsi `sendToTermbin` (POST ke `termbin.com:9999`).
- `renderer/components/main-content/onboarding-dialog.tsx`: menghapus opsi video YouTube, `<iframe>`, tipe `video`/`switch`, state terkait, dan padding khusus video.
- `common/feature-flags.ts`: menghapus `SHOW_UPSCAYL_CLOUD_INFO`.
- Dependensi dibuang: `firebase`, `gray-matter`, `react-markdown`, `remark-gfm`.

### Atom & UI
- `renderer/atoms/user-settings-atom.ts`: menghapus `dontShowCloudModalAtom`, `autoUpdateAtom`, `enableContributionAtom`.
- Menghapus `renderer/components/sidebar/settings-tab/enable-contributions-toggle.tsx` dan `auto-update-toggle.tsx`.
- `renderer/components/sidebar/settings-tab/index.tsx`: menghapus import toggle, props `show`/`setShow`/`setDontShowCloudModal`, dan render kedua toggle.
- `renderer/components/sidebar/index.tsx`: menghapus atom `dontShowCloudModalAtom`, state `showCloudModal`, `setDontShowCloudModal`, serta props yang dikirim ke `SettingsTab`.
- 9 file locale (`en`, `es`, `fr`, `id`, `ja`, `pt`, `ru`, `vi`, `zh`): blok `AUTO_UPDATE`, `ENABLE_CONTRIBUTION`, dan `UPSCAYL_CLOUD` dihapus; semua masih JSON valid.

### Dependensi
- `package.json` sudah dibersihkan.
- `package-lock.json` sudah berhasil disinkronkan (`npm install --package-lock-only --ignore-scripts --no-audit --no-fund`).

### Verifikasi statis (lolos)
Tidak ada lagi referensi di source (`*.ts`, `*.tsx`, `*.js`, `*.jsx`, `*.json`, kecuali lockfile) untuk:
`posthog`, `firebase`, `autoUpdater`, `termbin`, `youtube-nocookie`, `raw.githubusercontent.com`, `newsAtom`, `showNewsModalAtom`, `enableContributionAtom`, `autoUpdateAtom`, `dontShowCloudModalAtom`, `NewsModal`, `UpscaylCloudModal`, `EnableContributionToggle`, `AutoUpdateToggle`, `SHOW_UPSCAYL_CLOUD_INFO`, `fetch(`, `XMLHttpRequest`, `electron.net`.

## Yang belum dikerjakan

1. **Instalasi dependensi lengkap gagal** — `npm install --ignore-scripts --no-audit --no-fund` dua kali gagal:
   - Pertama: `EACCES` karena volume `/Volumes/LEXAR` sempat terlepas saat proses berjalan (`exit 243`).
   - Kedua: timeout (`SIGKILL`) saat mengunduh paket besar seperti `electron`, `electron-builder`, `next`.
   - `node_modules` ada tetapi tidak lengkap (`.bin/tsc` dan `.bin/next` belum ada).
2. **`npm run tsc` dan `npm run build` belum dijalankan** — menunggu instalasi dependensi selesai.
3. **Opsional / kosmetik**: teks `ONBOARDING_DIALOG.STEP_3` di 9 file locale masih menyebut "Watch this short video", padahal videonya sudah dihapus. Tidak berpengaruh pada offline.

## Cara melanjutkan

```bash
cd /Volumes/LEXAR/Repo/upscayl-2.15.0
npm install --ignore-scripts --no-audit --no-fund
npm run tsc
npm run build
```

`npm install` memerlukan koneksi internet kecuali cache npm lokal sudah berisi semua paket. Alternatif bila ingin memaksa offline: `npm ci --offline --ignore-scripts` (hanya berhasil jika cache lengkap). Koneksi tersebut hanya dibutuhkan saat build/install, bukan saat aplikasi berjalan.

Setelah build lolos, jalankan grep final:

```bash
grep -rInE --exclude-dir=node_modules --exclude=package-lock.json \
  --include='*.ts' --include='*.tsx' --include='*.js' --include='*.jsx' \
  'posthog|firebase|autoUpdater|termbin|fetch\(|youtube-nocookie|raw\.githubusercontent' \
  renderer electron common scripts
```
