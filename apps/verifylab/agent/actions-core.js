// VerifyLab's read actions, shared by the page (site-actions.js) and the action bridge
// (bridge/bridge-actions.js). Both read VerifyLab's own public endpoints on this origin.
// Grading and signing never run here: they stay on VerifyLab's server.

async function readJson(path) {
  const res = await fetch(new URL(path, import.meta.url), { credentials: "omit" });
  if (!res.ok) {
    return { ok: false, reason: `VerifyLab could not answer (HTTP ${res.status}).` };
  }
  return await res.json();
}

/** get_rubric: an exam's public rubric, the threshold and the signing key. */
export function rubricAction(extra = {}) {
  return {
    name: "get_rubric",
    description: "Read the public rubric of one of VerifyLab's exams: criteria with points, maximum score, mastery threshold, how grading works, what VerifyLab is allowed to see, and its Ed25519 signing key. Also lists all exams. Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        competencyId: {
          type: "string",
          enum: ["geo.plate-quake.01", "bio.selection.01", "stat.sampling.01"],
          description: "The exam: geo.plate-quake.01 = plates and earthquakes (the default), bio.selection.01 = natural selection, stat.sampling.01 = samples and claims.",
        },
      },
      additionalProperties: false,
    },
    execute: (args) => readJson(`/api/public/rubric${args?.competencyId ? `?competencyId=${encodeURIComponent(args.competencyId)}` : ""}`),
    ...extra,
  };
}

/** verify_assessment: did VerifyLab issue this exact signed result? */
export function verifyAction(extra = {}) {
  return {
    name: "verify_assessment",
    description: "Check whether VerifyLab really issued an assessment result. Pass the assessmentId and the signature value exactly as they appear on the Learning Passport. Returns issuedByVerifyLab and, when true, the status, score, issue date and keyId. Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        assessmentId: { type: "string", minLength: 1, maxLength: 80, description: "The assessmentId, such as asm_ab12cd34, from the Passport or the requester." },
        signature: { type: "string", minLength: 1, maxLength: 200, description: "The base64 Ed25519 signature value from the Passport, copied exactly." },
      },
      required: ["assessmentId", "signature"],
      additionalProperties: false,
    },
    execute: (args) =>
      readJson(`/api/public/verify?assessmentId=${encodeURIComponent(args.assessmentId)}&signature=${encodeURIComponent(args.signature)}`),
    ...extra,
  };
}
