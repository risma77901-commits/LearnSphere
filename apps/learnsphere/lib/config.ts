import { loadAgentKeys, resolveSelfUrl } from "@learnsphere/protocol";

export const SELF_URL = resolveSelfUrl(3000);
export const OPENLAB_URL = process.env.OPENLAB_URL ?? "http://localhost:3001";
export const VERIFYLAB_URL = process.env.VERIFYLAB_URL ?? "http://localhost:3002";
export const keys = () => loadAgentKeys("learnsphere");
