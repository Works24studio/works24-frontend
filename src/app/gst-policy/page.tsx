import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

export const metadata: Metadata = {
  title: "GST & Billing Policy",
  description:
    "Works24 Indian GST compliance policy covering 18% GST, CGST/SGST and IGST splits, B2B Input Tax Credit under Section 16 of the CGST Act, and GSTIN verification.",
};

const GST_SECTIONS: LegalSection[] = [
  {
    id: "applicability-and-supplier",
    heading: "Supplier Details & GST Applicability",
    paragraphs: [
      "All paid subscription plans, credit packages, and introductory trials on Works24 (works24.in) are billed by VAM Capital Advisors Private Limited under Service Accounting Code (SAC) 998513 (Recruitment and Placement Services).",
      "In accordance with the Central Goods and Services Tax (CGST) Act, 2017 and applicable State/Integrated GST laws, Goods and Services Tax (GST) at 18% is levied on the net taxable value (base plan price minus any valid promotional discount) of every transaction.",
    ],
  },
  {
    id: "tax-split-cgst-sgst-igst",
    heading: "18% GST Calculation & Tax Split (CGST / SGST vs. IGST)",
    paragraphs: [
      "During checkout, Works24 automatically determines the applicable tax split based on the Place of Supply (derived from your verified 15-character GSTIN state code or selected billing state):",
    ],
    bullets: [
      "Intra-State Supply (9% CGST + 9% SGST): Where the recipient's Place of Supply is in the same state/union territory as VAM Capital Advisors Private Limited's registered GST office, the 18% tax is split equally into 9% Central GST (CGST) and 9% State GST (SGST).",
      "Inter-State Supply (18% IGST): Where the recipient's Place of Supply is outside the registered state of supply, Integrated GST (IGST) at 18% applies.",
      "Introductory 7-Day Trial: Where an eligible employer activates the 7-day ₹1.00 trial, 18% GST (₹0.18) applies, resulting in a total payable amount of ₹1.18.",
    ],
  },
  {
    id: "b2b-vs-b2c-invoices",
    heading: "B2B Tax Invoices (Section 16 ITC) vs. B2C Tax Invoices",
    paragraphs: [
      "Providing a GST Identification Number (GSTIN) at checkout is optional. Your selection determines the type of tax invoice issued:",
    ],
    bullets: [
      "Employers Providing a Valid 15-Digit GSTIN (B2B Tax Invoice): You receive a compliant B2B Tax Invoice displaying both supplier and recipient GSTINs, legal business name, registered address, Place of Supply, SAC 998513, and itemized tax breakup. Eligible businesses may claim Input Tax Credit (ITC) under Section 16 of the CGST Act, 2017, subject to business-use eligibility, receipt of services, and timely GSTR return compliance.",
      "Users or Employers Without a GSTIN (B2C Tax Invoice): You pay the standard 18% GST and receive a B2C Tax Invoice. Input Tax Credit (ITC) is not claimable on B2C invoices.",
    ],
  },
  {
    id: "gstin-verification-and-refunds",
    heading: "GSTIN Verification, Discrepancies & Refund Procedure",
    paragraphs: [
      "At checkout, Works24 validates the 15-character GSTIN format and checksum and allows you to confirm your legal entity name and registered address. All B2B GSTIN submissions are subsequently reviewed by our billing compliance team:",
    ],
    bullets: [
      "Approved GSTINs: Once verified, your B2B Tax Invoice remains valid for GST return filing and ITC reconciliation.",
      "Invalid or Mismatched GST Details: If a submitted GSTIN, legal name, or registered address is found invalid or mismatched during verification, Works24 marks the GST profile as Rejected, voids the B2B Tax Invoice for statutory compliance, and initiates a refund of the transaction amount via Cashfree to your original payment method.",
      "Discrepancy Notice & Re-Checkout: Affected employers receive an email notice detailing the discrepancy so they can update their GSTIN or billing address and complete checkout accurately.",
    ],
  },
  {
    id: "invoice-delivery-and-records",
    heading: "Invoice Issuance, Record Retention & Billing Support",
    paragraphs: [
      "Upon successful payment settlement via Cashfree, Works24 generates an official PDF Tax Invoice (numbered sequentially as W24-INV-...) and dispatches it to your registered email address alongside your payment receipt. You can also view payment IDs, GST breakdowns, and download Tax Invoice PDFs anytime from your Employer Billing dashboard (/employer/billing).",
      "Issued tax invoices are immutable for statutory audit compliance; any approved post-settlement refund voids the original invoice rather than altering historical tax records. For billing or GST queries, contact support@works24.in or +91 95990 41555.",
    ],
  },
];

export default function GstPolicyPage() {
  return (
    <LegalPageLayout
      badge="Tax & Billing Compliance"
      title="GST & Billing Policy"
      subtitle="How Works24 calculates 18% GST (CGST/SGST and IGST), issues B2B Section 16 ITC and B2C tax invoices, and verifies employer GSTIN details."
      effectiveDate="December 16, 2026"
      sections={GST_SECTIONS}
    />
  );
}