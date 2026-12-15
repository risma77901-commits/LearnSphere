import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import "./globals.css";

export const metadata = { title: "VerifyLab" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        {children}
        <AgentAssistant name="VerifyLab" intro="VerifyLab's assessor agent explains the public rubric and confirms whether a signed result really came from VerifyLab. It cannot change any result." />
      </body>
    </html>
  );
}
