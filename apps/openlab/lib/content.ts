import type { ActivityRequest, ActivityResponse, PracticeSubmit, PracticeResult } from "@learnsphere/protocol";
import { createStore, newId } from "@learnsphere/protocol";
import { SELF_URL } from "./config";

/**
 * KUNCI JAWABAN — hanya ada di server OpenLab.
 * Tidak pernah dikirim ke LearnSphere maupun VerifyLab.
 */
const ANSWER_KEYS: Record<string, { answer: string; note: string }> = {
  q1: { answer: "konvergen", note: "Subduksi terjadi di batas konvergen: lempeng samudra menunjam ke bawah lempeng lain." },
  q2: { answer: "dangkal", note: "Batas divergen menghasilkan gempa dangkal karena kerak menipis dan magma naik." },
  q3: { answer: "transform", note: "Sesar San Andreas adalah batas transform: lempeng bergeser mendatar." },
  r1: { answer: "dalam", note: "Di zona subduksi, gempa bisa dangkal hingga dalam (zona Benioff) mengikuti lempeng yang menunjam." },
  r2: { answer: "konvergen", note: "Palung + gunung api + gempa dalam = ciri batas konvergen (subduksi)." },
};

// Aktivitas yang sudah diterbitkan (Upstash Redis saat online, memori saat lokal).
const activities = createStore<ActivityResponse>("openlab:activity");

const MATERIAL_INITIAL = `## Pergerakan lempeng & jenis gempa
- **Divergen** (saling menjauh): kerak tipis, magma naik → gempa **dangkal**, umumnya kecil–sedang.
- **Konvergen** (saling mendekat): bila terjadi subduksi, gempa **dangkal sampai dalam** (hingga ±700 km) sepanjang lempeng yang menunjam. Berpotensi gempa besar & tsunami.
- **Transform** (bergeser mendatar): gempa **dangkal**, bisa kuat karena tegangan gesek menumpuk.

Coba simulasi: geser slider untuk mengubah arah gerak lempeng dan amati kedalaman gempa.`;

const MATERIAL_REMEDIAL = `## Fokus: dari mana kedalaman gempa berasal
Kedalaman gempa ditentukan oleh **di mana batuan patah**. Di zona subduksi lempeng menunjam jauh ke mantel,
jadi batuan rapuh ada hingga ratusan km → gempa dalam. Di batas divergen dan transform, bagian rapuh hanya di kerak atas → gempa dangkal.`;

export async function createActivity(req: ActivityRequest): Promise<ActivityResponse> {
  const remedial = req.level === "remedial";
  const activity: ActivityResponse = {
    activityId: newId("act"),
    level: req.level,
    title: remedial ? "Remedial: Kedalaman gempa & subduksi" : "Eksplorasi batas lempeng",
    material: remedial
      ? `${MATERIAL_REMEDIAL}\n\n**Celah yang perlu ditutup:**\n${req.gaps.map((g) => `- ${g}`).join("\n") || "- (tidak disebutkan)"}`
      : MATERIAL_INITIAL,
    simulation: {
      embedUrl: `${SELF_URL}/sim`,
      description: "Geser slider arah gerak lempeng; simulasi menampilkan jenis batas dan karakter gempa.",
    },
    practice: remedial
      ? [
          { id: "r1", prompt: "Gempa di zona subduksi bisa mencapai kedalaman…", choices: ["dangkal saja", "dalam"] },
          { id: "r2", prompt: "Palung laut + gunung api + gempa dalam adalah ciri batas…", choices: ["divergen", "konvergen", "transform"] },
        ]
      : [
          { id: "q1", prompt: "Subduksi terjadi pada batas lempeng…", choices: ["divergen", "konvergen", "transform"] },
          { id: "q2", prompt: "Gempa di punggung tengah samudra (divergen) umumnya…", choices: ["dangkal", "dalam"] },
          { id: "q3", prompt: "Sesar San Andreas termasuk batas…", choices: ["divergen", "konvergen", "transform"] },
        ],
  };
  await activities.set(activity.activityId, activity);
  return activity;
}

export async function gradePractice(sub: PracticeSubmit): Promise<PracticeResult> {
  const activity = await activities.get(sub.activityId);
  if (!activity) throw new Error(`activityId tidak dikenal: ${sub.activityId}`);
  const feedback = activity.practice.map((q) => {
    const given = sub.answers.find((a) => a.questionId === q.id)?.answer ?? "";
    const key = ANSWER_KEYS[q.id];
    const correct = given.toLowerCase().includes(key.answer);
    return { questionId: q.id, correct, note: key.note };
  });
  const correct = feedback.filter((f) => f.correct).length;
  const explored = [...new Set(sub.interactions.map((i) => i.boundary))];
  return {
    activityId: sub.activityId,
    correct,
    total: feedback.length,
    feedback,
    summary: `Latihan ${correct}/${feedback.length} benar. Batas yang dieksplorasi di simulasi: ${explored.join(", ") || "belum ada"}.`,
  };
}
