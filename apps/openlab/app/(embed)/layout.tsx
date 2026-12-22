import { fonts } from "@learnsphere/ui/fonts";
import type { ReactNode } from "react";
import "../globals.css";

export const metadata = { title: "OpenLab simulation" };

/** Bare pages for other sites to embed: no header, footer or assistant. */
export default function EmbedLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>
        <div className="ls embed" data-site="openlab">
          {children}
        </div>
      </body>
    </html>
  );
}
