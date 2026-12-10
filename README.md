# LearnSphere — Open Agentic Web MVP

Tiga situs independen yang saling berbicara lewat protokol JSON sederhana:

| App | Port lokal | Peran |
|---|---|---|
| `apps/learnsphere` | 3000 | **Koordinator**. Satu-satunya UI siswa. Mengorkestrasi agent lain, menampilkan Agent Activity Trace, menyimpan Learning Passport. |
| `apps/openlab` | 3001 | **Penyedia materi**. Materi, simulasi slider batas lempeng (`/sim`), latihan + kunci jawaban (tidak pernah dibagikan). |
| `apps/verifylab` | 3002 | **Evaluator independen**. Membuat 1–2 skenario transfer baru, menilai esai dengan rubrik, menandatangani hasil (Ed25519). |
| `packages/protocol` | – | Skema bersama (zod), envelope pesan, agent card, JSON kanonik, signing/verify. |

Stack: Next.js 16 (App Router) + TypeScript + zod, npm workspaces. Semua layanan bisa dipakai gratis: Vercel Hobby, Upstash Redis, Gemini/Groq free tier. Tanpa login.

## Menjalankan secara lokal

```bash
npm install
npm run dev          # menjalankan ketiga app sekaligus
```

Buka http://localhost:3000, pilih kompetensi, lalu ikuti alurnya.

Opsional: `npm run keys` membuat kunci Ed25519 tetap untuk tiap agent di `apps/<agent>/.env.local`.
Tanpa itu, setiap agent membuat kunci sementara saat start (cukup untuk demo lokal).

Perintah lain: `npm run typecheck`, `npm run build`.

### Penilai esai VerifyLab (gratis)

Atur di `apps/verifylab/.env.local` (lihat `.env.example`):

```bash
VERIFYLAB_GRADER=auto      # auto | gemini | groq | claude | stub
GEMINI_API_KEY=...         # gratis: https://aistudio.google.com/apikey
GROQ_API_KEY=...           # gratis: https://console.groq.com/keys (cadangan)
# ANTHROPIC_API_KEY=...    # opsional, berbayar
```

- `auto`: mencoba penyedia yang key-nya ada dengan urutan Gemini → Groq → Claude. Bila semuanya gagal (kuota, jaringan), VerifyLab memakai stub kata kunci, jadi demo tidak macet.
- Semua penyedia memakai prompt dan skema output yang sama (`lib/grading-prompt.ts`).
- Status Mastered/Belum dihitung oleh kode dari skor rubrik dan ambang, bukan dari opini model.
- Penilai yang dipakai tercatat di `gradedBy` (ikut ditandatangani) dan tampil di Passport.

### Penyimpanan

Jika `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` diisi, data disimpan di Upstash Redis (gratis). Jika tidak, data disimpan di memori (cukup untuk lokal).
Cek status di `/api/health` pada tiap app.

## Alur demo

1. Siswa memilih kompetensi *"Menjelaskan hubungan pergerakan lempeng dengan jenis gempa"*.
2. LearnSphere → OpenLab `activity.request` (level `initial`) → materi, URL simulasi, soal latihan.
3. Siswa memakai simulasi (di-embed via iframe; interaksi dikirim lewat `postMessage`) dan mengerjakan latihan.
4. LearnSphere → OpenLab `practice.submit` → hasil latihan (dinilai OpenLab dengan kuncinya sendiri).
5. LearnSphere → VerifyLab `assessment.scenarios` dengan **hanya** kompetensi + ringkasan aktivitas
   (`ActivitySummary` bersifat `.strict()`: field tambahan seperti kunci jawaban ditolak).
6. Siswa menjawab esai → LearnSphere → VerifyLab `assessment.grade` → hasil + rubrik + alasan + tanda tangan.
7. LearnSphere memverifikasi asal-usul (kunci publik dari agent card VerifyLab, keyId, tanda tangan, asesor, assessmentId).
8. Passport diperbarui: **Mastered** atau **Belum tuntas**.
9. **Keputusan otonom**: jika belum tuntas, LearnSphere langsung meminta `activity.request` level `remedial`
   ke OpenLab dengan `gaps` dari VerifyLab, lalu siklus 3–8 berulang.

Semua langkah tercatat di **Agent Activity Trace** (`/learn/<id>` panel kanan, juga di Passport).

## Protokol (`packages/protocol`)

- **Agent card**: `GET /.well-known/agent.json` di tiap situs — id, endpoint, intent yang didukung, kunci publik, kebijakan.
- **Endpoint**: `POST /api/agent` menerima `AgentMessage`:

```json
{
  "protocol": "learnsphere-agent/0.1",
  "messageId": "msg_ab12cd34",
  "from": "learnsphere",
  "to": "verifylab",
  "intent": "assessment.scenarios",
  "reason": "Latihan selesai; minta evaluator independen membuat skenario transfer baru.",
  "sentAt": "2026-12-09T10:00:00.000Z",
  "payload": { "competency": { "...": "..." }, "activitySummary": { "...": "..." } }
}
```

- Balasan `AgentReply` berisi `status`, `payload`, dan `signature` (Ed25519 atas `canonicalJson(payload)`).
  Untuk `assessment.grade`, payload-nya `{ result, signature }`; tanda tangan atas `result` ini yang disimpan di Passport.
- Intent & skema: lihat `IntentSchemas` di `packages/protocol/src/schemas.ts`.

| Intent | Dari → Ke | Request | Response |
|---|---|---|---|
| `activity.request` | LearnSphere → OpenLab | `ActivityRequest` | `ActivityResponse` |
| `practice.submit` | LearnSphere → OpenLab | `PracticeSubmit` | `PracticeResult` |
| `assessment.scenarios` | LearnSphere → VerifyLab | `ScenarioRequest` | `ScenarioResponse` |
| `assessment.grade` | LearnSphere → VerifyLab | `GradeRequest` | `SignedAssessmentResult` |

Komponen client mengimpor dari `@learnsphere/protocol/shared` (tanpa `node:crypto`); kode server dari `@learnsphere/protocol`.

## Struktur folder

```
packages/protocol/src/
  constants.ts      versi protokol, daftar kompetensi
  schemas.ts        semua skema zod + agent card
  canonical.ts      JSON kanonik untuk signing
  signing.ts        kunci Ed25519, sign/verify
  messaging.ts      fetchAgentCard, sendAgentMessage
  server.ts         handleAgentRequest (router endpoint agent)
  store.ts          penyimpanan: Upstash Redis atau memori
apps/learnsphere/
  lib/orchestrator.ts   alur inti + keputusan remedial otonom + cek provenance
  lib/store.ts          sesi + trace (lewat createStore)
  components/AgentTrace.tsx, components/LearnView.tsx
  app/learn/[id], app/passport/[id], app/api/session/...
apps/openlab/
  lib/content.ts    materi, soal, KUNCI JAWABAN (privat)
  app/sim/page.tsx  simulasi slider
apps/verifylab/
  lib/scenarios.ts  bank skenario transfer
  lib/grader.ts         skor rubrik, ambang, gaps; stub sebagai cadangan
  lib/grading-prompt.ts prompt + skema output bersama
  lib/providers/        gemini.ts, groq.ts, claude.ts + urutan pemilihan
  lib/rubric.ts     rubrik publik
scripts/gen-keys.mjs
```

## Deploy (gratis)

Ikuti **[DEPLOY.md](DEPLOY.md)**: GitHub + Vercel Hobby (3 project) + Upstash Redis + Gemini/Groq free tier.

## TODO berikutnya

- Generator skenario dinamis di VerifyLab (saat ini memilih dari bank).
