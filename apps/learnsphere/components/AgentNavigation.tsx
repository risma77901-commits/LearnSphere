"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Lets the assistant's site actions (public/site-actions.js) open a page with
 * client-side navigation, so the chat and the runtime keep running.
 */
export function AgentNavigation() {
  const router = useRouter();
  useEffect(() => {
    const go = (e: Event) => {
      const path = (e as CustomEvent<string>).detail;
      if (typeof path === "string" && path.startsWith("/")) router.push(path);
    };
    window.addEventListener("learnsphere:navigate", go);
    return () => window.removeEventListener("learnsphere:navigate", go);
  }, [router]);
  return null;
}
