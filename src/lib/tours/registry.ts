export interface TourStep {
  id: string;
  target: string; // matches data-tour="..."
  title: string;
  description: string;
  placement?: "top" | "bottom" | "left" | "right";
}

export interface TourDefinition {
  id: string;
  realm: "platform" | "admin";
  routePrefix: string;
  title: string;
  steps: TourStep[];
}

export const WORKS24_TOURS: TourDefinition[] = [
  // 1. CANDIDATE TOURS
  {
    id: "candidate_home_v1",
    realm: "platform",
    routePrefix: "/candidate/home",
    title: "Candidate Workspace Tour",
    steps: [
      {
        id: "cand-dashboard",
        target: '[data-tour="cand-nav-dashboard"]',
        title: "Your Career Dashboard",
        description: "Track recruiter profile views, saved jobs, alerts, and your active applications from one place.",
        placement: "right",
      },
      {
        id: "cand-profile",
        target: '[data-tour="cand-nav-profile"]',
        title: "Complete Your Profile",
        description: "Fill in your skills, education, and experience so employers can discover you and AI matching works accurately.",
        placement: "right",
      },
      {
        id: "cand-cv-tools",
        target: '[data-tour="cand-nav-cv-tools"]',
        title: "CV Tools & Sync",
        description: "Upload your PDF or DOCX resume to get your 100-point CV quality score and sync updates straight to your profile.",
        placement: "right",
      },
      {
        id: "cand-cv-builder",
        target: '[data-tour="cand-nav-cv-builder"]',
        title: "Design Your CV",
        description: "Create and download ATS-ready CVs for yourself for free, anytime.",
        placement: "right",
      },
      {
        id: "cand-coins",
        target: '[data-tour="cand-coins-badge"]',
        title: "Works24 Coins",
        description: "Your own CV is free. Use Works24 Coins only when creating a CV for someone else.",
        placement: "bottom",
      },
    ],
  },
  {
    id: "candidate_cv_tools_v1",
    realm: "platform",
    routePrefix: "/candidate/cv-tools",
    title: "CV Tools & Sync Tour",
    steps: [
      {
        id: "cand-cv-upload",
        target: '[data-tour="cand-nav-cv-tools"]',
        title: "Analyze Your Resume",
        description: "Upload or re-scan your resume here to inspect formatting, evidence of work, and tailored bullet suggestions.",
        placement: "right",
      },
      {
        id: "cand-ai-match",
        target: '[data-tour="cand-nav-ai-match"]',
        title: "Find AI Matched Jobs",
        description: "Once your profile and CV are synced, jump to AI Match Jobs to see roles ranked for your background.",
        placement: "right",
      },
    ],
  },

  // 2. EMPLOYER & AGENCY TOURS
  {
    id: "employer_home_v1",
    realm: "platform",
    routePrefix: "/employer/home",
    title: "Employer & Agency Tour",
    steps: [
      {
        id: "emp-post-job",
        target: '[data-tour="emp-post-job-cta"]',
        title: "Post a Job Opening",
        description: "Publish direct employer vacancies or confidential agency client roles in minutes.",
        placement: "bottom",
      },
      {
        id: "emp-jobs",
        target: '[data-tour="emp-nav-jobs"]',
        title: "Manage Jobs & ATS",
        description: "Track drafts, active listings, and move candidates through every hiring stage.",
        placement: "right",
      },
      {
        id: "emp-applicants",
        target: '[data-tour="emp-nav-applicants"]',
        title: "Candidate Applications",
        description: "Review ranked applicants, match scores, and download resumes cleanly.",
        placement: "right",
      },
      {
        id: "emp-team",
        target: '[data-tour="emp-nav-team"]',
        title: "Collaborate With Your Team",
        description: "Invite recruiters and manage workspace access under your company account.",
        placement: "right",
      },
      {
        id: "emp-billing",
        target: '[data-tour="emp-nav-billing"]',
        title: "Plans, Billing & GST Invoices",
        description: "Monitor job credits, resume unlocks, and download GST tax invoices.",
        placement: "right",
      },
    ],
  },

  // 3. SUPER ADMIN / SUPPORT TOUR
  {
    id: "admin_dashboard_v1",
    realm: "admin",
    routePrefix: "/admin/dashboard",
    title: "Admin Control Panel Tour",
    steps: [
      {
        id: "adm-dashboard",
        target: '[data-tour="admin-nav-dashboard"]',
        title: "Operations Overview",
        description: "Monitor live platform KPIs, pending verifications, and revenue at a glance.",
        placement: "right",
      },
      {
        id: "adm-verifications",
        target: '[data-tour="admin-nav-company-verification"]',
        title: "Company Verification",
        description: "Verify direct employers and recruitment agencies to keep listings trustworthy.",
        placement: "right",
      },
      {
        id: "adm-jobs",
        target: '[data-tour="admin-nav-manage-jobs"]',
        title: "Job Moderation",
        description: "Approve, reject, or suspend job postings and inspect ATS pipeline snapshots.",
        placement: "right",
      },
      {
        id: "adm-plans",
        target: '[data-tour="admin-nav-plans-pricing"]',
        title: "Plans, Pricing & Coins",
        description: "Edit subscription plans, toggle trials, and govern candidate coins from one section.",
        placement: "right",
      },
    ],
  },
];

export function findTourForRoute(
  pathname: string,
  realm: "platform" | "admin"
): TourDefinition | null {
  return (
    WORKS24_TOURS.find(
      (t) => t.realm === realm && pathname.startsWith(t.routePrefix)
    ) ?? null
  );
}