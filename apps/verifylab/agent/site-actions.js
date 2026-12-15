// Registers VerifyLab's actions for the assistant on VerifyLab's own page.
import { rubricAction, verifyAction } from "./actions-core.js";

export function registerActions(actions) {
  actions.register(rubricAction());
  actions.register(verifyAction());
}
