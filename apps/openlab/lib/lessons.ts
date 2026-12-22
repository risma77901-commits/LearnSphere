import "server-only"; // The answer keys are in this file. Importing it from browser code is a build error.
import type { ActivityRequest, CompetencyId } from "@learnsphere/protocol";

interface Question {
  id: string;
  prompt: string;
  choices: string[];
  /** Never leaves this server. Students get `note` after they have answered. */
  answer: string;
  note: string;
}

interface Part {
  title: string;
  material: string;
  questions: Question[];
}

export interface Lesson extends Record<ActivityRequest["level"], Part> {
  simulation: { description: string; states: { id: string; label: string }[] };
}

export const LESSONS: Record<CompetencyId, Lesson> = {
  "geo.plate-quake.01": {
    simulation: {
      description: "Choose which way the plates move and watch where the ground breaks, down to 700 km.",
      states: [
        { id: "convergent", label: "Moving together" },
        { id: "transform", label: "Sliding past each other" },
        { id: "divergent", label: "Moving apart" },
      ],
    },
    initial: {
      title: "What plates do, and how deep it hurts",
      material: `## Follow the cold rock
Rock only snaps where it is cold and brittle. Warm rock bends and flows instead. So the question behind every earthquake is how deep the cold rock goes.

- **Moving together (convergent).** One plate bends under the other and sinks. It stays cold for millions of years, so it keeps breaking on the way down: earthquakes from the surface to about 700 km. The largest earthquakes on record happened at boundaries like this, and they can lift the sea floor and start a tsunami.
- **Moving apart (divergent).** Hot rock rises into the gap, and only a thin lid is cold enough to break. Earthquakes are shallow, and usually small to moderate.
- **Sliding past each other (transform).** Nothing sinks, so earthquakes stay shallow. But the two sides stick, bend and then let go all at once, so some are strong.`,
      questions: [
        {
          id: "q1",
          prompt: "An ocean plate bends and sinks under another plate at a … boundary.",
          choices: ["divergent", "convergent", "transform"],
          answer: "convergent",
          note: "Sinking under another plate is called subduction, and it takes two plates moving together.",
        },
        {
          id: "q2",
          prompt: "Earthquakes at a mid-ocean ridge, where plates move apart, are usually…",
          choices: ["shallow", "deep"],
          answer: "shallow",
          note: "Hot rock rises under a ridge, so only the top few kilometres are cold enough to snap.",
        },
        {
          id: "q3",
          prompt: "The San Andreas Fault in California has strong, shallow earthquakes and no sinking plate. It is a … boundary.",
          choices: ["divergent", "convergent", "transform"],
          answer: "transform",
          note: "The two sides slide past each other. They stick for a long time and then let go at once.",
        },
      ],
    },
    remedial: {
      title: "Second look: where deep earthquakes come from",
      material: `## How deep does the cold rock go?
- Under a ridge or a sliding fault, rock turns warm and soft within about 20 km. Soft rock flows instead of snapping, so there are no deep earthquakes.
- Where one plate sinks under another, a whole slab of cold rock is pushed into the mantle. It can still snap hundreds of kilometres down. A deep earthquake gives a sinking plate away.`,
      questions: [
        {
          id: "r1",
          prompt: "Earthquakes along a sinking plate can be…",
          choices: ["shallow depths only", "deep"],
          answer: "deep",
          note: "They range from shallow to about 700 km deep, along the sloping line that the cold plate makes.",
        },
        {
          id: "r2",
          prompt: "An ocean trench, a row of volcanoes and deep earthquakes are the signature of a … boundary.",
          choices: ["divergent", "convergent", "transform"],
          answer: "convergent",
          note: "All three come from one plate sinking under another.",
        },
      ],
    },
  },

  "bio.selection.01": {
    simulation: {
      description: "Be the bird: catch the beetles you can see, and let the ones you missed have young.",
      states: [
        { id: "pale-ground", label: "Pale sand" },
        { id: "dark-ground", label: "Dark lava" },
        { id: "no-variation", label: "Beetles all alike" },
      ],
    },
    initial: {
      title: "How a population changes when no beetle does",
      material: `## Three steps, on repeat
- **Variation.** Beetles of one species hatch in slightly different shades.
- **Selection.** Birds eat the ones they can see. On dark lava, that is mostly the pale ones.
- **Inheritance.** The survivors have young, and the young look like their parents.

Run that loop a few times and the population gets darker. No single beetle changed. A beetle cannot decide to be darker, and being hunted does not repaint it.

Take away any one step and it stops. If all the beetles hatch in the same shade, the birds still eat well, but there is nothing to choose between.`,
      questions: [
        {
          id: "b1",
          prompt: "Beetles living on dark lava get darker over many generations. Why?",
          choices: ["Each beetle turns darker to hide from the birds", "Dark beetles survive more often and pass on their colour", "The lava stains the beetles, and their young inherit the stain"],
          answer: "Dark beetles survive more often and pass on their colour",
          note: "Every beetle keeps the shade it hatched with. What changes is who is left to have young.",
        },
        {
          id: "b2",
          prompt: "All the beetles in a population have the same inherited shade. After ten generations of hunting, their average shade is…",
          choices: ["darker", "paler", "about the same"],
          answer: "about the same",
          note: "Birds can only choose between beetles that differ. Without inherited variation there is nothing to select.",
        },
        {
          id: "b3",
          prompt: "What does natural selection change?",
          choices: ["An individual, during its life", "A population, over generations"],
          answer: "A population, over generations",
          note: "Individuals live or die, have young or don’t. The mix in the next generation is what shifts.",
        },
      ],
    },
    remedial: {
      title: "Second look: needing it does nothing",
      material: `## Who survives, and what gets passed on
The usual slip is to say that living things change **because they need to**. Needing does nothing. Look for these three instead:
- The useful trait **was already there** in some individuals before the change came.
- Those individuals **survived or had young** more often than the rest.
- The trait is **inherited**, so more of the next generation has it.

A new rat poison doesn’t teach rats to resist it. A few rats could already survive it, they had the next litters, and a few years later most rats can.`,
      questions: [
        {
          id: "br1",
          prompt: "A pond is treated with a new insecticide and most mosquito larvae die. The survivors most likely…",
          choices: ["learned to resist it", "could already resist it before it was used"],
          answer: "could already resist it before it was used",
          note: "The insecticide didn’t create the resistance. It removed almost everyone without it.",
        },
        {
          id: "br2",
          prompt: "Where do new inherited differences come from?",
          choices: ["Random mutations, whether or not they help", "Mutations that appear because the animal needs them"],
          answer: "Random mutations, whether or not they help",
          note: "Mutation is random. Selection is the part that isn’t.",
        },
      ],
    },
  },

  "stat.sampling.01": {
    simulation: {
      description: "Poll a town of 1,000 people, at random or at its night market, and compare what you get.",
      states: [
        { id: "random-small", label: "10 at random" },
        { id: "random-large", label: "200 at random" },
        { id: "market-small", label: "10 at the market" },
        { id: "market-large", label: "200 at the market" },
      ],
    },
    initial: {
      title: "Two questions to ask about any poll",
      material: `## Who was asked, and how many?
- **Who was asked?** A sample speaks for a group only if everyone in the group had a fair chance of being in it. Ask about opening hours at a night market and you hear from people who like night markets. That is **bias**.
- **How many were asked?** Small random samples jump around by luck. Larger ones settle near the truth.

Size only cures the second problem. Asking more people in the wrong place gives you a very precise wrong answer.`,
      questions: [
        {
          id: "d1",
          prompt: "You want to know what a town of 1,000 people thinks about its night market. Which poll would you trust more?",
          choices: ["50 residents picked at random", "500 people at the night market"],
          answer: "50 residents picked at random",
          note: "The 500 all chose to be at the market, so they lean one way. Fifty random residents don’t.",
        },
        {
          id: "d2",
          prompt: "You repeat a random poll with bigger and bigger samples. The results…",
          choices: ["spread out more", "land closer to the truth", "always hit the exact truth"],
          answer: "land closer to the truth",
          note: "Luck evens out as a random sample grows, but it never disappears completely.",
        },
        {
          id: "d3",
          prompt: "A website asks its visitors to vote, and 40,000 do. The result mainly tells you about…",
          choices: ["the whole country", "the visitors who chose to vote"],
          answer: "the visitors who chose to vote",
          note: "40,000 is a lot of people. They are still the people who like that website and like voting.",
        },
      ],
    },
    remedial: {
      title: "Second look: luck or lean?",
      material: `## Two ways to be wrong
- **Luck.** A small random sample can miss by chance, in either direction. The cure is to ask more people.
- **Lean (bias).** Some kinds of people are more likely to be asked, so every result misses in the same direction. Asking more of them doesn’t help. Ask different people.

Check for lean first. If a sample leans, its size isn’t worth arguing about.`,
      questions: [
        {
          id: "dr1",
          prompt: "A gym asks 20,000 of its members whether people in their city exercise enough. What is the main problem?",
          choices: ["Too few people were asked", "Gym members are not typical of the city"],
          answer: "Gym members are not typical of the city",
          note: "20,000 is plenty. They were just all found in a gym.",
        },
        {
          id: "dr2",
          prompt: "Six voters are picked at random and five of them agree with a new law. What is the main problem?",
          choices: ["Too few people were asked", "The voters were picked unfairly"],
          answer: "Too few people were asked",
          note: "The method is fair, but with six people one changed mind moves the result by 17 points.",
        },
      ],
    },
  },
};
