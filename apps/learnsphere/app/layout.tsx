import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { AgentNavigation } from "@/components/AgentNavigation";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "LearnSphere · AI tutor with agents you can audit",
  description: "An open agentic website: a tutor agent coordinates an independent content lab and an independent examiner.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
        <AgentNavigation />
        <AgentAssistant
          name="LearnSphere"
          intro="Your tutor agent. It works with OpenLab and VerifyLab, asks before contacting them, and never does your practice or essays for you."
        />
      </body>
    </html>
  );
}
