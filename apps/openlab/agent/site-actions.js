// Registers OpenLab's actions for the assistant on OpenLab's own page.
// Only the names in agent-manifest.json "actions.agentTools" become website_* tools.
import { learningMaterialAction } from "./actions-core.js";

export function registerActions(actions) {
  actions.register(learningMaterialAction());
}
