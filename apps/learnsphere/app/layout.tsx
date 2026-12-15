import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { AgentNavigation } from "@/components/AgentNavigation";
import "./globals.css";

export const metadata = { title: "LearnSphere" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        {children}
        <AgentNavigation />
        <AgentAssistant
          name="LearnSphere"
          intro="Your tutor agent. It works with OpenLab and VerifyLab, asks before contacting them, and never does your practice or essays for you."
        />
      </body>
    </html>
  );
}
