// The reads OpenLab shares with other agent sites through its action bridge.
// When another site's assistant (such as LearnSphere's) runs OpenLab's network, this
// module runs in a hidden frame on OpenLab's origin. The material is public, so every
// site may read it.
import { learningMaterialAction } from "../actions-core.js";

export function registerActions(actions) {
  actions.register(learningMaterialAction({ availability: "bridge", callerOrigins: ["*"] }));
}
