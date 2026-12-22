import { siteUrls } from "@learnsphere/protocol";
import { SiteFooter, SiteHeader } from "@learnsphere/ui";
import { fonts } from "@learnsphere/ui/fonts";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AgentAssistant } from "@/components/AgentAssistant";
import { SELF_URL } from "@/lib/config";
import "../globals.css";

const description = "Small simulations and lessons that other agents can borrow: break the ground, hunt the beetles, poll the town.";

export const metadata: Metadata = {
  metadataBase: new URL(SELF_URL),
  title: "OpenLab: things to poke until they make sense",
  description,
  openGraph: { title: "OpenLab: things to poke until they make sense", description, type: "website" },
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  const urls = siteUrls();
  return (
    <html lang="en" className={fonts}>
      <head>
        <link rel="stylesheet" href="/assistant.css" />
      </head>
      <body>
        <div className="ls" data-site="openlab">
          <SiteHeader agent="openlab">
            <a href="/#lab">Simulations</a>
            <a href="/#embed" className="wide-only">
              Use them on your site
            </a>
            <a href="/#developers" className="wide-only">
              For developers
            </a>
            <a href={urls.learnsphere}>LearnSphere</a>
          </SiteHeader>
          {children}
          <SiteFooter
            agent="openlab"
            urls={urls}
            files={[
              { href: "/agent-manifest.json", label: "Agent manifest" },
              { href: "/openlab_guide.network.json", label: "Agent network" },
              { href: "/.well-known/agent.json", label: "Agent card" },
            ]}
          >
            <p>The content provider in the LearnSphere network. It makes the lessons and simulations, checks practice answers and keeps the answer key to itself.</p>
          </SiteFooter>
        </div>
        <AgentAssistant name="OpenLab" intro="OpenLab's learning-material agent explains its lessons on earthquakes, natural selection and sampling from OpenLab's own material. It never reveals practice answers." />
      </body>
    </html>
  );
}
