// OpenLab's read action, shared by the page (site-actions.js) and the action bridge
// (bridge/bridge-actions.js), so both run the same code. It reads OpenLab's own public
// endpoint on this origin, which never returns answer keys.

/**
 * Build the get_learning_material action.
 *
 * :param extra: Fields that differ between the page and the bridge, such as availability.
 * :return: The action definition.
 */
export function learningMaterialAction(extra = {}) {
  return {
    name: "get_learning_material",
    description: "Read OpenLab's public learning material for the competency 'Explain how plate movement relates to earthquake types': title, Markdown material, the plate-boundary simulation link, and the practice questions with their choices (never the answers). Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        level: {
          type: "string",
          enum: ["initial", "remedial"],
          description: "initial = the first lesson; remedial = the focused lesson on earthquake depth and subduction.",
        },
      },
      required: ["level"],
      additionalProperties: false,
    },
    async execute(args) {
      const url = new URL(`/api/public/material?level=${encodeURIComponent(args.level)}`, import.meta.url);
      const res = await fetch(url, { credentials: "omit" });
      if (!res.ok) {
        return { ok: false, reason: `OpenLab could not load the material (HTTP ${res.status}).` };
      }
      return await res.json();
    },
    ...extra,
  };
}
