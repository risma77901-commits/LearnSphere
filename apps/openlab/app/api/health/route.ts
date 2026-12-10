import { storageBackend } from "@learnsphere/protocol";
import { SELF_URL, keys } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ agent: "openlab", selfUrl: SELF_URL, storage: storageBackend(), keyId: keys().keyId });
}
