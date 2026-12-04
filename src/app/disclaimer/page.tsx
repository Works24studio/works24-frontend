import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

const DISCLAIMER_SECTIONS: LegalSection[] = [
  {
    id: "platform-role",
    heading: "Intermediary & Platform Role",
    paragraphs: [
      "Works24 (works24.in), owned and operated by VAM Capital Advisors Private Limited, is an online career discovery, recruitment workflow, and candidate-employer matching platform.",
      "Works24 acts solely as a technology intermediary connecting job seekers with direct employers and authorized recruitment agencies. We do not guarantee job placement, interview selection, salary outcomes, or continuous availability of any listed vacancy.",
    ],
  },
  {
    id: "accuracy-of-listings",
    heading: "Job Listings, Employer Representations & Agency Mandates",
    paragraphs: [
      "Job descriptions, compensation bands, workplace modes, eligibility criteria, and client confidentiality disclosures are submitted directly by registered employers or recruitment agencies.",
      "While Works24 conducts administrative verification checks on organizations and moderates listings prior to activation, candidates are advised to independently verify offer terms, company credentials, and employment contracts before accepting any engagement.",
    ],
  },
  {
    id: "ai-match-and-cv-scores",
    heading: "Automated CV Scoring & AI Match Indicators",
    paragraphs: [
      "Features such as CV Quality Scores, 100-Point CV & Profile Sync comparisons, Skill Gap Checks, and AI Profile Match percentages are decision-support tools designed to help users organize profile data and evaluate role alignment.",
      "Automated scores are indicative only and do not constitute professional career advice, legal certification, or binding hiring evaluations.",
    ],
  },
  {
    id: "anti-fraud-notice",
    heading: "Recruitment Fraud & Zero-Fee Advisory",
    paragraphs: [
      "Works24 never charges job seekers any fee for applying to jobs, scheduling interviews, or receiving offer letters. Beware of unauthorized individuals claiming to represent Works24 or listed employers who demand security deposits, training fees, or bank credentials.",
    ],
    bullets: [
      "Never pay money to secure an interview or offer letter.",
      "Verify that official communications come from verified @works24.in domains or the hiring organization's official domain.",
      "Report suspicious job postings immediately to support@works24.in.",
    ],
  },
  {
    id: "limitation-of-liability",
    heading: "Limitation of Liability",
    paragraphs: [
      "To the fullest extent permitted under applicable Indian law, VAM Capital Advisors Private Limited shall not be liable for any direct, indirect, incidental, consequential, or punitive damages arising from reliance on platform content, third-party external links, temporary service interruptions, or offline interactions between candidates and hiring organizations.",
    ],
  },
];

export default function DisclaimerPage() {
  return (
    <LegalPageLayout
      badge="Legal Notice"
      title="Platform Disclaimer"
      subtitle="Important disclosures regarding Works24's role as a recruitment technology platform, job listing accuracy, AI scoring indicators, and candidate safety."
      effectiveDate="December 5, 2026"
      sections={DISCLAIMER_SECTIONS}
    />
  );
}