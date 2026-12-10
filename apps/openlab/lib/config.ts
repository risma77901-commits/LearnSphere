import { loadAgentKeys, resolveSelfUrl } from "@learnsphere/protocol";

export const SELF_URL = resolveSelfUrl(3001);
export const keys = () => loadAgentKeys("openlab");
