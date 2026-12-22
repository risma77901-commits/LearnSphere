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
    description: "Read one of OpenLab's lessons: title, Markdown material, the simulation link and what there is to find in it, and the practice questions with their choices (never the answers). Changes nothing.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        competencyId: {
          type: "string",
          enum: ["geo.plate-quake.01", "bio.selection.01", "stat.sampling.01"],
          description: "geo.plate-quake.01 = plates and earthquakes, bio.selection.01 = natural selection, stat.sampling.01 = samples and claims.",
        },
        level: {
          type: "string",
          enum: ["initial", "remedial"],
          description: "initial = the first lesson; remedial = a shorter second look at what students miss most.",
        },
      },
      required: ["competencyId", "level"],
      additionalProperties: false,
    },
    async execute(args) {
      const url = new URL("/api/public/material", import.meta.url);
      url.searchParams.set("competencyId", args.competencyId);
      url.searchParams.set("level", args.level);
      const res = await fetch(url, { credentials: "omit" });
      if (!res.ok) {
        return { ok: false, reason: `OpenLab could not load the material (HTTP ${res.status}).` };
      }
      return await res.json();
    },
    ...extra,
  };
}
