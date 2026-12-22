import type { PublicRubric } from "@learnsphere/protocol/shared";

/** The criteria an exam is marked on, with what each number of points takes ("4 = …; 2 = …; 0 = …"). */
export function RubricCriteria({ criteria }: { criteria: PublicRubric["criteria"] }) {
  return (
    <div className="criteria">
      {criteria.map((c) => (
        <div key={c.criterion}>
          <h4>{c.criterion}</h4>
          <ul>
            {c.levels
              .replace(/\.$/, "")
              .split(/;\s*(?=\d)/)
              .map((level) => {
                const [points, text] = level.split(/\s*=\s*/);
                return (
                  <li key={points}>
                    <b>{points}</b> {text}
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );
}
