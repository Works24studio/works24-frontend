import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

const CHILDREN_SECTIONS: LegalSection[] = [
  {
    id: "minimum-age-requirement",
    heading: "Minimum Age Requirement (18+ Platform)",
    paragraphs: [
      "Works24 (works24.in), operated by VAM Capital Advisors Private Limited, is strictly intended for adults aged 18 years and older. Individuals under the age of 18 ('Children' or 'Minors' under the Digital Personal Data Protection Act, 2023 and the Indian Majority Act, 1875) are not permitted to register accounts, upload resumes, or apply for employment on Works24.",
    ],
  },
  {
    id: "prohibition-of-child-labor",
    heading: "Zero Tolerance for Child & Adolescent Labor Violations",
    paragraphs: [
      "In strict compliance with the Child and Adolescent Labour (Prohibition and Regulation) Act, 1986 (as amended) and applicable Indian labor laws, Works24 strictly prohibits any employer or recruitment agency from posting vacancies intended for minors or engaging underage workers through our platform.",
    ],
    bullets: [
      "Employers and agencies must ensure all listed roles, internships, and apprenticeships comply with statutory minimum age laws.",
      "Any job listing found soliciting or targeting individuals under 18 years of age will be immediately removed and the posting organization suspended.",
    ],
  },
  {
    id: "no-intentional-data-collection",
    heading: "No Intentional Collection of Children's Personal Data",
    paragraphs: [
      "Works24 does not knowingly collect, process, profile, or store personal information, resumes, or behavioral telemetry from anyone under 18 years of age.",
    ],
  },
  {
    id: "parental-reporting-and-deletion",
    heading: "Reporting & Immediate Removal of Underage Accounts",
    paragraphs: [
      "If you are a parent or legal guardian and believe that a minor under 18 has created an account or submitted personal data on Works24, please notify us immediately at support@works24.in or +91 9599041555.",
      "Upon verification, we will promptly deactivate the account, revoke active sessions, and permanently purge all associated personal data and uploaded files from our systems.",
    ],
  },
];

export default function ChildrenPolicyPage() {
  return (
    <LegalPageLayout
      badge="Child Safety & Compliance"
      title="Children's Policy & Age Eligibility"
      subtitle="Works24's 18+ age eligibility rule, strict prohibition against underage employment listings, and immediate data deletion commitments."
      effectiveDate="December 5, 2026"
      sections={CHILDREN_SECTIONS}
    />
  );
}