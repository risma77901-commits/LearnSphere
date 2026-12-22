/**
 * Prepared answers for the tour. They fit VerifyLab's specimen paper only, which no real exam
 * uses, so having them here gives nothing away. There are no prepared practice answers:
 * LearnSphere doesn't know the right ones, only OpenLab does.
 */
export const TOUR_ESSAYS: Record<string, { weak: string; strong: string }> = {
  "s-specimen-chile": {
    weak: "There are many earthquakes in Chile because it is next to the ocean and the water pushes against the land. They are deeper inland because the ground is thicker there.",
    strong:
      "This is a convergent boundary. The ocean plate moves towards South America and sinks under it, which explains the trench and the volcanoes. The earthquakes happen along the sinking plate, and because that plate slopes down towards the east, they are deeper the farther inland you go. The plate is still cold and brittle, so it can break more than 100 km down.",
  },
  "s-specimen-rift": {
    weak: "The valley gets wider because of the earthquakes. They are small because Africa is an old continent, and deep earthquakes only happen under the sea.",
    strong:
      "This is a divergent boundary: the plates move apart, so the crust stretches and the valley gets wider. Hot rock rises into the gap and feeds the volcanoes. Because the rock is hot and soft a few kilometres down, only a thin layer on top is brittle enough to break, which means shallow and mostly small earthquakes. No plate sinks here, so there is no cold rock deep down that could break.",
  },
};
