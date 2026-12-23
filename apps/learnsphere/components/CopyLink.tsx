"use client";

import { useState } from "react";

/** Copies the address of this page. */
export function CopyLink() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className="btn quiet"
      onClick={() =>
        navigator.clipboard.writeText(location.href.split("#")[0]).then(
          () => setState("copied"),
          () => setState("failed"),
        )
      }
    >
      <span role="status">{state === "copied" ? "Link copied" : state === "failed" ? "Copy it from the address bar" : "Copy the link"}</span>
    </button>
  );
}
