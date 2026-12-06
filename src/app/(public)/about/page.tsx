"use client";

import { Navbar } from "@/components/shared/navbar";
import { AboutHero } from "@/components/public/about-hero";
import { WhyWorks24Section } from "@/components/public/why-works24-section";
import { AboutPortalsSection } from "@/components/public/about-portals-section";
import { AboutFlowSection } from "@/components/public/about-flow-section";
import { MasterFooter } from "@/components/shared/master-footer";

export default function AboutUsPage() {
  return (
    <div className="bg-w24-grid relative flex min-h-dvh w-full flex-col overflow-x-clip text-[#041E42]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,#F6F7F9_92%)]"
      />
      <Navbar />
      <main className="relative z-10 flex-1">
        <AboutHero />
        <WhyWorks24Section />
        <AboutPortalsSection />
        <AboutFlowSection />
      </main>
      <MasterFooter />
    </div>
  );
}