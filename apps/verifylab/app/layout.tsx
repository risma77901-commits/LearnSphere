import { SiteFooter, SiteHeader } from "@learnsphere/ui";
import { fonts } from "@learnsphere/ui/fonts";
import { siteUrls } from "@learnsphere/protocol";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { SELF_URL } from "@/lib/config";
import "./globals.css";

const description = "An independent examiner for learning agents: new questions, a public rubric and signed results that anyone can check.";

export const metadata: Metadata = {
  metadataBase: new URL(SELF_URL),
  title: "VerifyLab: we only grade",
  description,
  openGraph: { title: "VerifyLab: we only grade", description, type: "website" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const urls = siteUrls();
  return (
    <html lang="en" className={fonts}>
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        <div className="ls" data-site="verifylab">
          <SiteHeader agent="verifylab">
            <a href="/#check">Check a passport</a>
            <a href="/#rubrics" className="wide-only">
              Rubrics
            </a>
            <a href="/#developers" className="wide-only">
              For developers
            </a>
            <a href={urls.learnsphere}>LearnSphere</a>
          </SiteHeader>
          {children}
          <SiteFooter
            agent="verifylab"
            urls={urls}
            files={[
              { href: "/agent-manifest.json", label: "Agent manifest" },
              { href: "/verifylab_assessor.network.json", label: "Agent network" },
              { href: "/.well-known/agent.json", label: "Agent card and public key" },
              { href: "/.well-known/did.json", label: "DID document" },
            ]}
          >
            <p>The examiner in the LearnSphere network. It writes new questions, marks the answers and signs the result. This is a demo: its results are not official qualifications.</p>
          </SiteFooter>
        </div>
        <AgentAssistant name="VerifyLab" intro="VerifyLab's assessor agent explains the public rubric and confirms whether a signed result really came from VerifyLab. It cannot change any result." />
      </body>
    </html>
  );
}
