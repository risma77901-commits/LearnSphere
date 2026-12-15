import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = { title: "VerifyLab" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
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
