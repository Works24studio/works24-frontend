"use client";

import { Navbar } from "@/components/shared/navbar";
import { PublicSearchHero } from "@/components/public/public-search-hero";
import { MasterFooter } from "@/components/shared/master-footer";

export default function HomePage() {
  return (
    <div className="bg-w24-grid relative min-h-dvh w-full overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,#F6F7F9_92%)]"
      />
      <Navbar />
      <PublicSearchHero />
      <MasterFooter/>
    </div>
  );
}