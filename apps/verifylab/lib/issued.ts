import { createStore, type SignedAssessmentResult } from "@learnsphere/protocol";

/** Every signed result VerifyLab has issued, by assessmentId (used by the public verify check). */
export const issued = createStore<SignedAssessmentResult>("verifylab:issued");
