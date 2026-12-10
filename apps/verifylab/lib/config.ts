import { loadAgentKeys, resolveSelfUrl } from "@learnsphere/protocol";

export const SELF_URL = resolveSelfUrl(3002);
export const keys = () => loadAgentKeys("verifylab");
