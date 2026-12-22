// The reads VerifyLab shares with other agent sites through its action bridge. They run
// in a hidden frame on VerifyLab's origin when another site's assistant runs VerifyLab's
// network. Every site may use both. The rubrics are public, and the check answers only
// callers who already hold a result's signature, so it gives nothing away.
import { rubricAction, verifyAction } from "../actions-core.js";

export function registerActions(actions) {
  actions.register(rubricAction({ availability: "bridge", callerOrigins: ["*"] }));
  actions.register(verifyAction({ availability: "bridge", callerOrigins: ["*"] }));
}
