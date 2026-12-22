import { siteUrls } from "@learnsphere/protocol";
import { SiteFooter, SiteHeader } from "@learnsphere/ui";
import { fonts } from "@learnsphere/ui/fonts";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { AgentNavigation } from "@/components/AgentNavigation";
import { SiteStatus } from "@/components/SiteStatus";
import { SELF_URL } from "@/lib/config";
import "./globals.css";

const title = "LearnSphere: your AI tutor shouldn't grade its own homework";
const description = "One independent site teaches you, another examines you, and neither can peek at the other's notes. You leave with a signed Learning Passport that anyone can check.";

export const metadata: Metadata = {
  metadataBase: new URL(SELF_URL),
  title: { default: title, template: "%s | LearnSphere" },
  description,
  openGraph: { title, description, type: "website", siteName: "LearnSphere" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts} data-scroll-behavior="smooth">
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        <div className="ls" data-site="learnsphere">
          <SiteHeader agent="learnsphere">
            <a href="/#lessons">Lessons</a>
            <a href="/#how" className="wide-only">
              How it works
            </a>
            <a href="/#developers" className="wide-only">
              For developers
            </a>
            <SiteStatus />
          </SiteHeader>
          {children}
          <SiteFooter
            agent="learnsphere"
            urls={siteUrls()}
            files={[
              { href: "/agent-manifest.json", label: "Agent manifest" },
              { href: "/learnsphere_tutor.network.json", label: "Agent network" },
              { href: "/links.json", label: "Links to partner sites" },
              { href: "/.well-known/agent.json", label: "Agent card and public key" },
            ]}
          >
            <p>A tutor that hires out the two jobs it shouldn&apos;t do alone. This is a demo for the Open Agentic Web Challenge: a Learning Passport is evidence, not an official qualification.</p>
          </SiteFooter>
        </div>
        <AgentNavigation />
        <AgentAssistant
          name="LearnSphere"
          intro="Your tutor agent. It works with OpenLab and VerifyLab, asks before contacting them, and never does your practice or essays for you."
        />
      </body>
    </html>
  );
}
