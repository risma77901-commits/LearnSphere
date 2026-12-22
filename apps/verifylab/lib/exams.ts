import "server-only"; // The marking notes are in this file. Importing it from browser code is a build error.
import { COMPETENCIES, type CompetencyId, type PublicRubric, type Scenario } from "@learnsphere/protocol";

export interface Criterion {
  id: string;
  criterion: string;
  maxPoints: number;
  levels: string;
  /** What to work on when points are missing. The keyword fallback uses it; an AI grader writes its own. */
  gap: string;
}

interface ExamScenario extends Scenario {
  /** What a good answer says. For the grader only, never shared. */
  reference: string;
  /** Part of every second attempt, because it tests the idea students miss most. */
  core?: boolean;
  /** Words the keyword fallback looks for, per criterion. Used only when no AI grader answers. */
  keywords: Record<string, RegExp[]>;
  /** Words that point to a wrong answer. */
  wrong?: RegExp;
}

export interface Exam {
  rubricId: string;
  criteria: [Criterion, Criterion, Criterion];
  /** Wrong ideas to look out for, told to the grader. */
  misconceptions: string;
  scenarios: ExamScenario[];
  /** Two questions for tours, first and second attempt. Their answers are public, so no real exam uses them. */
  specimens?: [ExamScenario, ExamScenario];
}

/** Share of the maximum score needed for "mastered". */
const THRESHOLD = 0.67;

const CAUSE = /because|so that|therefore|causes?\b|caused|leads? to|as a result|which means|that is why/;

export const EXAMS: Record<CompetencyId, Exam> = {
  "geo.plate-quake.01": {
    rubricId: "rubric.geo.plate-quake.01.v1",
    criteria: [
      {
        id: "boundary",
        criterion: "Identifies the correct plate boundary type",
        maxPoints: 4,
        levels: "4 = correct boundary type, supported with evidence from the context; 2 = correct without evidence, or partly wrong; 0 = wrong/missing.",
        gap: "Naming the type of plate boundary, with evidence from the text",
      },
      {
        id: "quake",
        criterion: "Links the plate boundary to earthquake depth/character",
        maxPoints: 4,
        levels: "4 = correct depth/character, linked to the process at that boundary; 2 = stated without the link; 0 = wrong/missing.",
        gap: "Linking the boundary to how deep the earthquakes are",
      },
      {
        id: "reasoning",
        criterion: "Clear cause-and-effect reasoning",
        maxPoints: 4,
        levels: "4 = complete causal chain from plate motion to earthquake; 2 = some cause and effect but with gaps; 0 = isolated facts only.",
        gap: "Explaining step by step how the moving plates cause the earthquakes",
      },
    ],
    misconceptions: "Naming several boundary types without choosing one. Saying earthquakes get deeper because the ocean does. Saying a deep earthquake is a strong one.",
    scenarios: [
      {
        id: "s-japan",
        core: true,
        context: "In eastern Japan, seismographs record earthquakes 10 km deep near the trench, getting deeper towards the west, down to about 600 km.",
        question: "Explain the type of plate boundary there and why the earthquakes get deeper towards the west.",
        reference:
          "Convergent boundary with subduction. The ocean plate sinks towards the west, and the earthquakes follow the sloping plate, so they are deeper the farther they are from the trench. The plate stays cold and brittle, so it can still break about 600 km down.",
        keywords: { boundary: [/convergent|subduct|moving together|collid/], quake: [/deep/, /sink|subduct|slab|slop|beneath|under|descend/], reasoning: [CAUSE, /cold|brittle|slop|farther|further|follow/] },
        wrong: /divergent|transform/,
      },
      {
        id: "s-iceland",
        context: "Iceland has frequent small, very shallow earthquakes, together with long fissure eruptions.",
        question: "Explain the type of plate boundary in Iceland and how it relates to the character of its earthquakes.",
        reference:
          "Divergent boundary (the Mid-Atlantic Ridge). The plates move apart and magma rises into the gap, which explains the fissure eruptions. The rock is hot and only a thin layer is brittle, so earthquakes are shallow and mostly small.",
        keywords: { boundary: [/divergent|mov\w* apart|spreading/], quake: [/shallow/, /thin|magma|hot|rises?|rising/], reasoning: [CAUSE, /gap|crack|fissure|stretch|pull/] },
        wrong: /convergent|transform|subduct/,
      },
      {
        id: "s-turkey",
        context: "The North Anatolian Fault in Turkey produces repeated strong earthquakes with shallow foci, with no ocean trench or volcanoes.",
        question: "Explain the type of plate boundary and why its earthquakes are shallow yet can be destructive.",
        reference:
          "Transform boundary: the plates slide past each other. Nothing sinks, so earthquakes stay in the brittle upper crust. Friction locks the fault, strain builds up and is released at once in strong earthquakes, and because they are close to the surface the shaking is destructive.",
        keywords: { boundary: [/transform|slid\w* past|strike-slip/], quake: [/shallow/, /friction|stress|strain|stick|stuck|lock|build|release|snap/], reasoning: [CAUSE, /surface|nothing sinks|no plate sinks|suddenly|at once/] },
        wrong: /convergent|divergent|subduct/,
      },
    ],
    specimens: [
      {
        id: "s-specimen-chile",
        context: "Off the coast of northern Chile lies a trench 8 km deep. Earthquakes under the coast are about 40 km deep, and under the volcanoes 250 km inland they are more than 100 km deep.",
        question: "Explain what the plates do there, and why the earthquakes are deeper inland.",
        reference:
          "Convergent boundary with subduction: the Nazca Plate sinks eastwards under South America. The earthquakes follow the sloping plate, so they are deeper the farther inland they are. The plate stays cold and brittle, so it can still break far below the surface.",
        keywords: { boundary: [/convergent|subduct|moving together|collid/], quake: [/deep/, /sink|subduct|slab|slop|beneath|under|descend/], reasoning: [CAUSE, /cold|brittle|slop|farther|further|follow/] },
        wrong: /divergent|transform/,
      },
      {
        id: "s-specimen-rift",
        context: "In East Africa a long valley is slowly getting wider. Volcanoes stand along it, and its earthquakes are shallow, most of them small.",
        question: "Explain what the plates do there, and why there are no deep earthquakes.",
        reference:
          "Divergent boundary: the plates move apart, the crust stretches and hot rock rises, which feeds the volcanoes. Rock gets hot and soft a short way down, so only a thin layer can break. No plate sinks, so there is no cold rock at depth and no deep earthquake.",
        keywords: { boundary: [/divergent|mov\w* apart|pull\w* apart|spreading/], quake: [/shallow/, /thin|magma|hot|rises?|rising|soft/], reasoning: [CAUSE, /no plate sinks|nothing sinks|stretch|no cold|gap|crack/] },
        wrong: /convergent|transform/,
      },
    ],
  },

  "bio.selection.01": {
    rubricId: "rubric.bio.selection.01.v1",
    criteria: [
      {
        id: "variation",
        criterion: "Starts from inherited differences that were already there",
        maxPoints: 4,
        levels: "4 = says the useful trait already existed in some individuals and is inherited; 2 = only one of the two, or unclear where the trait came from; 0 = says individuals changed because they needed to, or leaves variation out.",
        gap: "Starting from differences that were already there and are inherited",
      },
      {
        id: "selection",
        criterion: "Explains who survived or reproduced more, and why",
        maxPoints: 4,
        levels: "4 = says which individuals did better and links it to the conditions in the scenario; 2 = says some survived without saying why; 0 = wrong/missing.",
        gap: "Saying who survived or had more young, and why",
      },
      {
        id: "population",
        criterion: "Describes the change in the population across generations",
        maxPoints: 4,
        levels: "4 = the trait becomes more common over generations because survivors pass it on; 2 = says the population changed, but not through inheritance; 0 = says each individual changed, or missing.",
        gap: "Describing how the population changed, not the single animals",
      },
    ],
    misconceptions:
      "Individuals change because they need or want to. The environment creates the useful trait. The patient, not the bacteria, becomes resistant. Using the word 'adapted' without saying how does not count as an explanation.",
    scenarios: [
      {
        id: "s-antibiotic",
        core: true,
        context: "A patient takes an antibiotic for an infection and stops after three days, as soon as they feel better. The infection comes back, and now the same antibiotic hardly works.",
        question: "Explain what happened to the bacteria.",
        reference:
          "A few bacteria already carried inherited resistance from random mutation. The antibiotic killed the others first, the resistant ones survived, multiplied and passed the resistance on, so the new population is mostly resistant. The bacteria did not learn or get used to the drug.",
        keywords: {
          variation: [/already|some (of them|bacteria|were|had|could)|a few|differen|varia/, /inherit|gene|mutation|mutant|born/],
          selection: [/surviv|killed|died/, /resist/],
          population: [/multipl|reproduc|divid|offspring|pass\w*( it| this| that| them| \w+)? on/, /population|generation|most|more common/],
        },
        wrong: /learn(ed|t) to|got used to|needed to|patient (is|was|became|got) (immune|resistant)/,
      },
      {
        id: "s-finch",
        context: "In 1977 a drought on Daphne Major, a small Galápagos island, left the finches with mostly large, hard seeds. Most of the finches died. In the next generation, the average beak was deeper and stronger than before the drought.",
        question: "Explain how the average beak on the island changed.",
        reference:
          "Beak depth already varied between finches and is inherited. Deep-beaked finches could crack the large hard seeds, so more of them survived and bred. Their young inherited deep beaks, so the average rose. No finch grew a deeper beak because it needed one.",
        keywords: {
          variation: [/already|some (finches|birds|of them|had|were)|differen|varia/, /inherit|gene|born|hatched|parents/],
          selection: [/surviv|died|starv/, /crack|eat|hard seeds|large seeds|food/],
          population: [/offspring|young|bred|breed|reproduc|pass\w*( it| this| that| them| \w+)? on|next generation/, /average|population|more common|most/],
        },
        wrong: /grew (bigger|larger|deeper|stronger)|needed to|learn(ed|t) to|beaks? (got|became) \w+ to /,
      },
      {
        id: "s-mice",
        context: "Rock pocket mice live on pale desert sand and on dark lava rock. On the sand almost all of them are pale, and on the lava almost all of them are dark. Owls hunt them by sight on both.",
        question: "Explain how the mice on the lava came to be mostly dark.",
        reference:
          "Fur colour is inherited, and a few mice were dark because of a random mutation. On lava, owls saw and caught pale mice more often, so dark mice left more young. Over generations dark fur became common there. The mice did not darken in order to hide.",
        keywords: {
          variation: [/already|some (mice|of them|were|had)|a few|differen|varia/, /inherit|gene|mutation|born/],
          selection: [/surviv|eaten|caught|hunted/, /see|saw|spot|visible|camouflage|blend|hidden|hide/],
          population: [/offspring|young|babies|reproduc|pass\w*( it| this| that| them| \w+)? on/, /generation|population|more common|most/],
        },
        wrong: /turned dark|changed (their|its) colou?r|needed to|learn(ed|t) to|in order to hide/,
      },
    ],
  },

  "stat.sampling.01": {
    rubricId: "rubric.stat.sampling.01.v1",
    criteria: [
      {
        id: "who",
        criterion: "Examines how the sample was chosen",
        maxPoints: 4,
        levels: "4 = compares who was asked with the group the claim is about, and says which way that pushes the result; 2 = notices a problem with the sample but not its effect; 0 = wrong/missing.",
        gap: "Asking how people got into the sample",
      },
      {
        id: "size",
        criterion: "Keeps sample size and bias apart",
        maxPoints: 4,
        levels: "4 = says what the size of this sample does and does not fix (luck versus lean); 2 = comments on the size without that link; 0 = says a large sample must be right, or ignores size.",
        gap: "Keeping the size of a sample apart from its bias",
      },
      {
        id: "verdict",
        criterion: "Reaches a justified verdict on the claim",
        maxPoints: 4,
        levels: "4 = says how far the claim can be trusted, with a reason and a better way to test it; 2 = a verdict without a reason or without a better test; 0 = accepts the claim, or gives no verdict.",
        gap: "Reaching a verdict on the claim, and giving the reason",
      },
    ],
    misconceptions: "A large sample must be right. A small sample is the same thing as a biased one. The people who answered can stand for those who did not.",
    scenarios: [
      {
        id: "s-digest",
        core: true,
        context:
          "In 1936 the magazine Literary Digest posted about 10 million ballots, mostly to its own readers and to people listed as car or telephone owners. Some 2.4 million came back, and the magazine predicted that Alf Landon would win the US presidential election. Franklin Roosevelt won it with about 61% of the vote.",
        question: "Explain how a poll with 2.4 million answers could be so wrong, and how you would have done it.",
        reference:
          "Readers and car or telephone owners were better off than most voters in 1936 and leaned towards Landon, and only people who chose to reply were counted. That is bias, and more answers of the same kind do not remove it. A random sample of a few thousand voters would have been closer.",
        keywords: {
          who: [/car|telephone|phone|reader|rich|wealth|better off|afford/, /bias|lean|not (typical|representative)|favou?r|different from|more likely/],
          size: [/million|size|large|big|many|number/, /does(n't| not)|did(n't| not)|still|no matter|cannot|can't|only fix/],
          verdict: [/wrong|not (reliable|represent|trust)|mislead|bias/, /random/],
        },
      },
      {
        id: "s-headache",
        context: "An advert for a headache tea says that it works for 75% of people. The company gave the tea to 8 volunteers, and 6 of them said they felt better the next day.",
        question: "Judge whether this test supports the advert.",
        reference:
          "Eight people are far too few: one answer moves the result by more than 12 points, so luck could explain it. Volunteers who hope the tea works are not typical, and most headaches are gone the next day anyway, so there is nothing to compare with. A fair test needs a larger random group, half of them given an ordinary drink.",
        keywords: {
          who: [/volunteer|chose|hop(e|ed|ing)|want|typical|represent/, /bias|lean|more likely|already|anyway|better by (itself|themselves)/],
          size: [/\b8\b|eight|few|small|size/, /luck|chance|random|one (person|answer|more)|coincidence/],
          verdict: [/not (support|enough|prove|justif|reliable)|does(n't| not) (support|show|prove)|cannot|can't|weak/, /compar|control|more people|larger|random|another drink/],
        },
        wrong: /(does|it) support(s)? the (claim|advert)|proves? (that )?(it|the tea) works/,
      },
      {
        id: "s-lunch",
        context: "A school wants to know whether its students like the new canteen menu. Someone asks 120 students who are standing in the canteen queue, and 85% of them say yes. The school announces that 85% of its students like the menu.",
        question: "Judge whether the announcement is justified.",
        reference:
          "Students in the queue already chose to eat there. Those who dislike the menu bring their own lunch or go elsewhere and were never asked, so 85% is too high. 120 is a fair number, but size does not fix that lean. Asking 50 students picked at random from the whole school list would be better.",
        keywords: {
          who: [/queue|canteen|already|chose to eat|those who (don't|do not|dislike)|never asked|own lunch/, /bias|lean|too high|more likely|not (typical|representative)|higher/],
          size: [/120|size|large|enough|number|many/, /does(n't| not)|still|no matter|cannot|can't|isn't the problem|not the problem/],
          verdict: [/not justified|isn't justified|cannot|can't|only (about|says|tells)|wrong|mislead/, /random|whole school|all (the )?students|list/],
        },
        wrong: /(is|was) justified|85% (is|must be) (right|correct)/,
      },
    ],
  },
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function maxScore(exam: Exam): number {
  return exam.criteria.reduce((sum, c) => sum + c.maxPoints, 0);
}

/** Points needed for "mastered", rounded like the score, so a score equal to the published threshold passes. */
export function threshold(exam: Exam): number {
  return round1(maxScore(exam) * THRESHOLD);
}

/** What students may read before they write: the criteria and what earns points, not the marking notes. */
export function publicRubric(exam: Exam): PublicRubric {
  return {
    criteria: exam.criteria.map(({ criterion, maxPoints, levels }) => ({ criterion, maxPoints, levels })),
    maxScore: maxScore(exam),
    threshold: threshold(exam),
  };
}

/** Any question of an exam, specimen papers included. */
export function findScenario(exam: Exam, id: string): ExamScenario {
  const scenario = [...exam.scenarios, ...(exam.specimens ?? [])].find((s) => s.id === id);
  if (!scenario) throw new Error(`Unknown scenario ${id}`);
  return scenario;
}

export function examFor(competencyId: string): Exam {
  const exam = (EXAMS as Record<string, Exam | undefined>)[competencyId];
  if (!exam) throw new Error(`VerifyLab has no exam for "${competencyId}". It has: ${COMPETENCIES.map((c) => c.id).join(", ")}.`);
  return exam;
}
