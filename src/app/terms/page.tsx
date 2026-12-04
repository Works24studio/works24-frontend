import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "acceptance-of-terms",
    heading: "Acceptance of Terms",
    paragraphs: [
      "By accessing or using Works24 (works24.in), operated by VAM Capital Advisors Private Limited, you agree to be bound by these Terms & Conditions, our Privacy Policy, Disclaimer, and Children's Policy. If you do not agree, please discontinue use of the platform.",
    ],
  },
  {
    id: "eligibility-and-accounts",
    heading: "Account Registration & Security",
    paragraphs: [
      "To use candidate or employer features, you must register with accurate, current, and verifiable information and complete email OTP verification.",
    ],
    bullets: [
      "You are responsible for safeguarding your login credentials and all activity occurring under your account.",
      "Employer and Recruitment Agency accounts must be created only by authorized representatives of the respective organization.",
      "Works24 reserves the right to suspend or revoke sessions for accounts involved in misrepresentation, spam, or policy breaches.",
    ],
  },
  {
    id: "candidate-obligations",
    heading: "Candidate Conduct & Profile Authenticity",
    paragraphs: [
      "Candidates agree to provide truthful employment history, educational qualifications, skills, and authentic resumes. Uploading forged credentials, infringing third-party intellectual property, or submitting automated/bot applications is strictly prohibited.",
    ],
  },
  {
    id: "employer-and-agency-rules",
    heading: "Employer & Recruitment Agency Obligations",
    paragraphs: [
      "Hiring organizations and recruitment agencies agree to post only genuine, lawful job opportunities compliant with Indian labor and equal-opportunity laws.",
    ],
    bullets: [
      "Recruitment agencies recruiting on behalf of clients must maintain valid client authorization and accurately configure client visibility or confidentiality settings.",
      "Employers may use candidate profile and resume data solely for evaluating candidates for genuine employment opportunities and must not harvest or resell candidate contact details.",
      "All job postings are subject to administrative moderation and may be paused, rejected, or closed if found misleading or non-compliant.",
    ],
  },
  {
    id: "intellectual-property",
    heading: "Intellectual Property",
    paragraphs: [
      "All platform software, visual designs, workflows, matching algorithms, trademarks, and content on Works24 are the exclusive property of VAM Capital Advisors Private Limited. Users retain ownership of their uploaded resumes and company logos while granting Works24 a limited license to display and process them to operate platform services.",
    ],
  },
  {
    id: "governing-law",
    heading: "Governing Law & Dispute Resolution",
    paragraphs: [
      "These Terms & Conditions are governed by the laws of India. Any disputes arising out of or relating to the use of Works24 shall be subject to the exclusive jurisdiction of the competent courts at Gautam Buddh Nagar (Noida), Uttar Pradesh, India.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPageLayout
      badge="User Agreement"
      title="Terms & Conditions"
      subtitle="The rules, responsibilities, and acceptable use standards governing Job Seekers, Direct Employers, and Recruitment Agencies on Works24."
      effectiveDate="December 5, 2026"
      sections={TERMS_SECTIONS}
    />
  );
}