// The reads VerifyLab shares with other agent sites through its action bridge. They run
// in a hidden frame on VerifyLab's origin when another site's assistant runs VerifyLab's
// network. The rubric is public, so every site may read it. The result check is shared
// with LearnSphere only.
import { rubricAction, verifyAction } from "../actions-core.js";

export function registerActions(actions) {
  actions.register(rubricAction({ availability: "bridge", callerOrigins: ["*"] }));
  actions.register(verifyAction({ availability: "bridge", callerOrigins: ["{{LEARNSPHERE_ORIGIN}}"] }));
}
