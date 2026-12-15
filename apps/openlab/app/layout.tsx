import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import "./globals.css";

export const metadata = { title: "OpenLab" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        {children}
        <AgentAssistant name="OpenLab" intro="OpenLab's learning-material agent explains plate boundaries and earthquakes from OpenLab's own material. It never reveals practice answers." />
      </body>
    </html>
  );
}
