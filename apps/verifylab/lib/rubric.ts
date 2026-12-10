/** Rubrik publik VerifyLab untuk kompetensi geo.plate-quake.01. */
export const RUBRIC_ID = "rubric.geo.plate-quake.01.v1";
export const THRESHOLD = 0.67; // proporsi skor minimal untuk "mastered"

export const CRITERIA = [
  {
    id: "boundary",
    criterion: "Mengidentifikasi jenis batas lempeng yang tepat",
    maxPoints: 4,
    levels: "4 = jenis batas tepat dan disebut dengan bukti dari konteks; 2 = tepat tanpa bukti atau sebagian keliru; 0 = salah/tidak ada.",
  },
  {
    id: "quake",
    criterion: "Menghubungkan batas lempeng dengan kedalaman/karakter gempa",
    maxPoints: 4,
    levels: "4 = kedalaman/karakter gempa tepat dan dikaitkan dengan proses di batas itu; 2 = disebut tanpa kaitan; 0 = salah/tidak ada.",
  },
  {
    id: "reasoning",
    criterion: "Penalaran sebab-akibat yang runtut",
    maxPoints: 4,
    levels: "4 = rantai sebab-akibat lengkap dari gerak lempeng ke gempa; 2 = ada sebab-akibat tetapi melompat; 0 = hanya fakta lepas.",
  },
] as const;

export type CriterionId = (typeof CRITERIA)[number]["id"];
