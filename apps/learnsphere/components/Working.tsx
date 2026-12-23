/** What the agents are doing right now. The empty element stays, so screen readers announce changes. */
export function Working({ text }: { text?: string }) {
  return (
    <span className="working" role="status">
      {text && (
        <>
          <i className="spinner" /> {text}
        </>
      )}
    </span>
  );
}
