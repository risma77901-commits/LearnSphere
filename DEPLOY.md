# Panduan Deploy Gratis — LearnSphere (3 situs)

Hasil akhir: tiga situs HTTPS publik yang bisa dibuka juri kapan saja, tanpa biaya.

| Layanan | Untuk apa | Biaya |
|---|---|---|
| **GitHub** | Menyimpan kode; Vercel deploy dari sini | Gratis |
| **Vercel (Hobby)** | Hosting 3 app Next.js, masing-masing domain `*.vercel.app` sendiri | Gratis |
| **Upstash Redis** | Menyimpan sesi, Passport, aktivitas, asesmen (1 database dipakai bersama) | Gratis (500 ribu perintah/bulan, 250 MB) |
| **Google AI Studio (Gemini)** | Penilai esai utama di VerifyLab | Gratis (free tier, ada batas per menit/hari) |
| **Groq** *(opsional, disarankan)* | Penilai cadangan bila kuota Gemini habis | Gratis (free tier) |

Kalau semua penilai LLM gagal, VerifyLab otomatis memakai penilai stub kata kunci, jadi demo tidak pernah macet.

> Kenapa tidak Ollama lokal? Ollama berjalan di laptop sendiri, jadi juri tidak bisa mengaksesnya
> saat laptop mati. Gemini/Groq gratis dan berjalan online.

---

## 0. Yang perlu disiapkan (sekali saja)

1. Akun **GitHub**: https://github.com/signup
2. Akun **Vercel**: https://vercel.com/signup → pilih *Continue with GitHub*, paket **Hobby**.
3. Akun **Upstash**: https://console.upstash.com (bisa login dengan GitHub/Google).
4. API key **Gemini**: buka https://aistudio.google.com/apikey → *Create API key*. Simpan.
5. *(Opsional)* API key **Groq**: https://console.groq.com/keys → *Create API Key*. Simpan.
6. Node.js 20+ di laptop (untuk menjalankan `npm run keys`).

## 1. Upload kode ke GitHub

1. Buat repository baru (boleh private), misalnya `learnsphere`.
2. Ekstrak zip, lalu dari folder `learnsphere`:
   ```bash
   git init
   git add .
   git commit -m "LearnSphere MVP"
   git branch -M main
   git remote add origin https://github.com/<username>/learnsphere.git
   git push -u origin main
   ```
   (Atau pakai GitHub Desktop / upload lewat web.)

## 2. Buat database Upstash Redis

1. Di https://console.upstash.com → **Create Database** (Redis).
2. Nama bebas (mis. `learnsphere`), region terdekat (mis. Singapore), paket **Free**.
3. Buka database → bagian **REST API** → salin **UPSTASH_REDIS_REST_URL** dan **UPSTASH_REDIS_REST_TOKEN**.

Ketiga app memakai database yang sama (datanya dipisah dengan prefix `learnsphere:`, `openlab:`, `verifylab:`).

## 3. Buat kunci tanda tangan untuk tiap agent

Di laptop, dari folder proyek:
```bash
npm install
npm run keys -- --print
```
Keluarannya tiga baris `AGENT_PRIVATE_KEY=...` (untuk learnsphere, openlab, verifylab). Simpan ketiganya.
**Jangan dibagikan atau di-commit.** Kunci ini wajib di Vercel; tanpa itu app akan error dengan pesan yang jelas.

## 4. Deploy 3 project di Vercel

Ulangi langkah ini **tiga kali**, sekali per app. Urutan yang disarankan: **openlab → verifylab → learnsphere**
(karena LearnSphere butuh URL dua app lainnya).

1. https://vercel.com/new → **Import** repository `learnsphere`.
2. **Project Name**: `learnsphere-openlab` (lalu `learnsphere-verifylab`, `learnsphere-app`). Nama ini jadi domain `https://<nama>.vercel.app`.
3. **Root Directory** → **Edit** → pilih `apps/openlab` (lalu `apps/verifylab`, `apps/learnsphere`).
4. Framework terdeteksi **Next.js**. Build & install command biarkan default.
5. Buka **Environment Variables**, isi sesuai tabel di bawah.
6. Klik **Deploy**.

### Environment variables per project

**openlab** (`apps/openlab`)

| Nama | Nilai |
|---|---|
| `AGENT_PRIVATE_KEY` | kunci "openlab" dari langkah 3 |
| `UPSTASH_REDIS_REST_URL` | dari langkah 2 |
| `UPSTASH_REDIS_REST_TOKEN` | dari langkah 2 |

**verifylab** (`apps/verifylab`)

| Nama | Nilai |
|---|---|
| `AGENT_PRIVATE_KEY` | kunci "verifylab" dari langkah 3 |
| `UPSTASH_REDIS_REST_URL` | dari langkah 2 |
| `UPSTASH_REDIS_REST_TOKEN` | dari langkah 2 |
| `GEMINI_API_KEY` | dari Google AI Studio |
| `GROQ_API_KEY` | *(opsional)* dari Groq |
| `VERIFYLAB_GRADER` | `auto` (urutan: Gemini → Groq → stub) |

**learnsphere** (`apps/learnsphere`)

| Nama | Nilai |
|---|---|
| `AGENT_PRIVATE_KEY` | kunci "learnsphere" dari langkah 3 |
| `UPSTASH_REDIS_REST_URL` | dari langkah 2 |
| `UPSTASH_REDIS_REST_TOKEN` | dari langkah 2 |
| `OPENLAB_URL` | `https://learnsphere-openlab.vercel.app` (domain produksi openlab, tanpa `/` di akhir) |
| `VERIFYLAB_URL` | `https://learnsphere-verifylab.vercel.app` |

`PUBLIC_URL` tidak perlu diisi: app otomatis memakai domain produksi Vercel-nya. Isi hanya jika memakai domain sendiri.

> Mengubah environment variable setelah deploy? Buka project → **Deployments** → titik tiga di deployment terbaru → **Redeploy**.

## 5. Cek hasil deploy

Buka di browser (ganti dengan domainmu):

- `https://learnsphere-openlab.vercel.app/api/health` → `"storage": "upstash"`
- `https://learnsphere-verifylab.vercel.app/api/health` → `"storage": "upstash"`, `"graders": ["gemini:...", ...]`
- `https://learnsphere-app.vercel.app/api/health` → `openlab.agentCard` dan `verifylab.agentCard` bernilai `"ok"`

Lalu coba alurnya di `https://learnsphere-app.vercel.app`: pilih kompetensi → latihan → esai → Passport.
Di Passport, baris **penilai** harus menunjukkan `gemini:...` (bukan `stub-keyword`) dan provenance **Terverifikasi**.

## 6. Yang dikirim ke juri

- Link utama: `https://learnsphere-app.vercel.app`
- Agent card: `https://<tiap-domain>/.well-known/agent.json`
- Link Passport dari sesi demo yang sudah selesai (tersimpan di Upstash selama 14 hari).

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| Error `AGENT_PRIVATE_KEY wajib diisi` | Env belum diisi di project itu → isi, lalu Redeploy. |
| `/api/health` menunjukkan `"storage": "memory"` | Env Upstash belum diisi/tertukar → periksa nama & nilai, Redeploy. |
| Provenance **gagal verifikasi** | `AGENT_PRIVATE_KEY` VerifyLab diganti setelah asesmen dibuat, atau `VERIFYLAB_URL` salah. |
| Penilai selalu `stub-keyword` | `GEMINI_API_KEY` salah/kuota harian habis → tambahkan `GROQ_API_KEY` sebagai cadangan. |
| LearnSphere: `Agent card ... HTTP 401/404` | `OPENLAB_URL`/`VERIFYLAB_URL` salah, atau memakai URL *preview* yang terkunci. Pakai domain produksi `*.vercel.app`. |
| Build gagal "Cannot find module @learnsphere/protocol" | Pastikan Root Directory `apps/<nama>` dan opsi *Include files outside of the Root Directory* aktif (default aktif). |

## Catatan privasi

Free tier Gemini dan Groq boleh memakai data request untuk peningkatan layanan. Untuk demo hackathon ini aman
(tidak ada login maupun data pribadi siswa), tetapi jangan masukkan data pribadi sungguhan.
