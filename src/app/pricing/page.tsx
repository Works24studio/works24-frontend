import { Navbar } from "@/components/shared/navbar";
import { MasterFooter } from "@/components/shared/master-footer";
import { PricingPlansSection } from "@/components/public/pricing-plans-section";
import { PricingBrandComparison } from "@/components/public/pricing-brand-comparison";
import { PricingCtaBanner } from "@/components/public/pricing-cta-banner";

export default function PricingPage() {
  return (
    <div className="bg-w24-grid flex min-h-dvh flex-col text-[#041E42]">
      <Navbar />

      <main className="flex-1">
        <PricingPlansSection />
        <PricingBrandComparison />
        <PricingCtaBanner />
      </main>

      <MasterFooter />
    </div>
  );
}