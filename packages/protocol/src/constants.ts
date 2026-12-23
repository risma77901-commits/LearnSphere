/** Inter-agent protocol version. Bump it on incompatible schema changes. */
export const PROTOCOL_VERSION = "learnsphere-agent/0.2" as const;

/** Agent card location on every site. */
export const AGENT_CARD_PATH = "/.well-known/agent.json";

/** DID document location: did:web:<host> resolves here (see credential.ts). */
export const DID_DOCUMENT_PATH = "/.well-known/did.json";

/**
 * The competencies all three sites know. OpenLab teaches them, VerifyLab examines them.
 * `picture` names both the lesson's engraving (packages/ui) and OpenLab's simulation (/sim/<picture>).
 */
export const COMPETENCIES = [
  {
    id: "geo.plate-quake.01",
    title: "Explain how plate movement relates to earthquake types",
    short: "Plates and earthquakes",
    subject: "Earth science",
    picture: "plates",
    teaser: "Push two plates together, slide them past each other or pull them apart, and watch how deep the ground breaks.",
  },
  {
    id: "bio.selection.01",
    title: "Explain how natural selection changes a population",
    short: "Natural selection",
    subject: "Biology",
    picture: "selection",
    teaser: "Put beetles on pale sand or dark lava, let the birds have lunch, and see who is left to have children.",
  },
  {
    id: "stat.sampling.01",
    title: "Judge whether a sample supports a claim",
    short: "Samples and claims",
    subject: "Statistics",
    picture: "sampling",
    teaser: "Poll a town of 1,000 people and find out why asking more of the wrong ones doesn’t help.",
  },
] as const;

export type CompetencyId = (typeof COMPETENCIES)[number]["id"];
export type Picture = (typeof COMPETENCIES)[number]["picture"];

export function findCompetency(id: string) {
  return COMPETENCIES.find((c) => c.id === id);
}

/** Where the sites live online. Environment variables win over these (see siteUrls in store.ts). */
export const PRODUCTION_URLS = {
  learnsphere: "https://learn-sphere-ruddy-ten.vercel.app",
  openlab: "https://learnsphere-openlab.vercel.app",
  verifylab: "https://learnsphere-verifylab.vercel.app",
} as const;

export const REPOSITORY_URL = "https://github.com/risma77901-commits/LearnSphere";
