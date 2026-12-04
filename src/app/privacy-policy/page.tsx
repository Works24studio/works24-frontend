import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "scope-and-controller",
    heading: "Scope & Data Fiduciary",
    paragraphs: [
      "This Privacy Policy explains how VAM Capital Advisors Private Limited ('Works24', 'we', 'us', or 'our') collects, processes, stores, and protects personal data when you access works24.in across our Candidate, Employer/Agency, and Support portals.",
      "Our data practices are designed in alignment with the Information Technology Act, 2000, the SPDI Rules, and India's Digital Personal Data Protection Act, 2023 (DPDP Act).",
    ],
  },
  {
    id: "information-we-collect",
    heading: "Personal Data We Collect",
    paragraphs: [
      "We collect only the information necessary to provide verified recruitment, profile building, resume parsing, and support services:",
    ],
    bullets: [
      "Account & Identity Data: Full name, email address, phone number, encrypted password credentials, and role assignments.",
      "Candidate Profile & Resume Data: Uploaded resumes (PDF/DOCX), structured work experience, education, projects, certifications, canonical skills, and job preferences.",
      "Sensitive & Private-by-Default Fields: Date of birth and compensation details are kept private from employers by default unless explicitly shared where required.",
      "Employer & Agency Workspace Data: Organization name, work email, verification documents, recruiter team memberships, and client mandate details.",
      "Security & Audit Telemetry: Session tokens, IP-based rate-limiting logs, support ticket conversations, and immutable audit trails for security governance.",
    ],
  },
  {
    id: "how-we-use-data",
    heading: "How We Use Your Information",
    paragraphs: [
      "Your personal data is processed strictly for legitimate platform purposes:",
    ],
    bullets: [
      "Creating and maintaining your Candidate, Employer, or Recruitment Agency workspace.",
      "Parsing uploaded resumes, generating CV Quality feedback, and running 100-Point CV & Profile Sync comparisons.",
      "Computing AI job compatibility scores, Skill Gap Checks, and delivering opted-in Daily or Weekly Job Alerts.",
      "Facilitating job applications, recruiter shortlisting, company verification, and support ticket resolution.",
      "Preventing fraud, enforcing role-based access control (RBAC), and complying with statutory obligations.",
    ],
  },
  {
    id: "visibility-and-sharing",
    heading: "Profile Visibility Controls & Data Sharing",
    paragraphs: [
      "We do not sell your personal data to third-party data brokers. Candidates retain granular control over profile discoverability, including visibility status (Active Looking, Open to Offers, Not Looking) and company domain blocklists.",
      "When you apply for a job, your application snapshot and resume are shared with the designated employer or authorized recruitment agency managing that role.",
    ],
  },
  {
    id: "security-and-retention",
    heading: "Data Security, Encryption & Retention",
    paragraphs: [
      "We employ industry-standard encryption in transit (TLS/HTTPS), hashed credentials, isolated authentication realms, and strict access controls. Personal data is retained only for as long as your account remains active or as required by applicable legal and audit obligations.",
    ],
  },
  {
    id: "your-rights",
    heading: "Your Privacy Rights & Consent Withdrawal",
    paragraphs: [
      "You may access, update, download, or delete your profile and uploaded resumes at any time through your account settings, or request account deactivation and grievance redressal by writing to support@works24.in.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      badge="Data Protection"
      title="Privacy Policy"
      subtitle="How Works24 collects, safeguards, and empowers you to control your career, resume, and organization data."
      effectiveDate="December 5, 2026"
      sections={PRIVACY_SECTIONS}
    />
  );
}