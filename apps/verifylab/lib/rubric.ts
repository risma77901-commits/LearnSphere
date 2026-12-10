/** VerifyLab's public rubric for competency geo.plate-quake.01. */
export const RUBRIC_ID = "rubric.geo.plate-quake.01.v1";
export const THRESHOLD = 0.67; // minimum score ratio for "mastered"

export const CRITERIA = [
  {
    id: "boundary",
    criterion: "Identifies the correct plate boundary type",
    maxPoints: 4,
    levels: "4 = correct boundary type, supported with evidence from the context; 2 = correct without evidence, or partly wrong; 0 = wrong/missing.",
  },
  {
    id: "quake",
    criterion: "Links the plate boundary to earthquake depth/character",
    maxPoints: 4,
    levels: "4 = correct depth/character, linked to the process at that boundary; 2 = stated without the link; 0 = wrong/missing.",
  },
  {
    id: "reasoning",
    criterion: "Clear cause-and-effect reasoning",
    maxPoints: 4,
    levels: "4 = complete causal chain from plate motion to earthquake; 2 = some cause and effect but with gaps; 0 = isolated facts only.",
  },
] as const;

export type CriterionId = (typeof CRITERIA)[number]["id"];
