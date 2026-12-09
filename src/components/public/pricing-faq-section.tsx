"use client";

interface BrandComparisonRow {
  platform: string;
  badge?: string;
  startingPlan: string;
  jobPosts: string;
  validity: string;
  costPerJob: string;
  aiMatching: string;
  highlighted?: boolean;
}

const COMPARISON_ROWS: BrandComparisonRow[] = [
  {
    platform: "Works24 (Starter)",
    badge: "BEST VALUE",
    startingPlan: "₹499/mo",
    jobPosts: "5 posts",
    validity: "7 days",
    costPerJob: "₹99.80",
    aiMatching: "Included",
    highlighted: true,
  },
  {
    platform: "Works24 (Pro)",
    badge: "BEST VALUE",
    startingPlan: "₹2,999/mo",
    jobPosts: "40 posts",
    validity: "30 days",
    costPerJob: "₹74.98",
    aiMatching: "Full AI + DB",
    highlighted: true,
  },
  {
    platform: "Naukri",
    startingPlan: "₹3,500 – ₹6,000",
    jobPosts: "2 – 5 posts",
    validity: "30 days",
    costPerJob: "₹1,200 – ₹1,750",
    aiMatching: "Paid Add-on",
  },
  {
    platform: "Apna",
    startingPlan: "₹699 – ₹1,949",
    jobPosts: "1 – 3 posts",
    validity: "15 days",
    costPerJob: "₹649 – ₹699",
    aiMatching: "Limited",
  },
  {
    platform: "WorkIndia",
    startingPlan: "₹2,350",
    jobPosts: "1 active at a time",
    validity: "30 days",
    costPerJob: "—",
    aiMatching: "Limited",
  },
  {
    platform: "Internshala",
    startingPlan: "₹2,999",
    jobPosts: "1 premium post",
    validity: "Varies",
    costPerJob: "₹2,999",
    aiMatching: "Basic",
  },
  {
    platform: "Indeed / LinkedIn",
    startingPlan: "Budget-based (PPC)",
    jobPosts: "Varies",
    validity: "Varies",
    costPerJob: "Uncapped CPC",
    aiMatching: "Pay per click/view",
  },
];

export function PricingBrandComparison() {
  return (
    <section
      id="compare-brands"
      aria-labelledby="compare-brands-heading"
      className="mx-auto w-full max-w-6xl px-4 pt-2 pb-20 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl">
        <h2
          id="compare-brands-heading"
          className="text-2xl font-semibold tracking-tight text-[#041E42] sm:text-3xl"
        >
          Compare Top Hiring Brands
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
          See how Works24 compares against India&apos;s leading job portals on
          cost per job and included AI features.
        </p>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_28px_-14px_rgba(4,30,66,0.1)]">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th className="py-3.5 pr-4 pl-5">Platform</th>
              <th className="px-3.5 py-3.5">Starting Paid Plan</th>
              <th className="px-3.5 py-3.5">Job Posts</th>
              <th className="px-3.5 py-3.5">Validity</th>
              <th className="px-3.5 py-3.5">Cost Per Job</th>
              <th className="py-3.5 pr-5 pl-3.5">
                AI Matching &amp; Unlimited Apps
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {COMPARISON_ROWS.map((row) => (
              <tr
                key={row.platform}
                className={`transition-colors ${
                  row.highlighted
                    ? "bg-[#FBF7F0]/75 hover:bg-[#FBF7F0]"
                    : "bg-white hover:bg-slate-50/80"
                }`}
              >
                <td className="py-3.5 pr-4 pl-5 font-semibold whitespace-nowrap text-[#041E42]">
                  <div className="inline-flex items-center gap-2">
                    <span>{row.platform}</span>
                    {row.badge && (
                      <span className="rounded-full bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#C69749] uppercase">
                        {row.badge}
                      </span>
                    )}
                  </div>
                </td>

                <td
                  className={`px-3.5 py-3.5 whitespace-nowrap tabular-nums ${
                    row.highlighted
                      ? "font-semibold text-[#9A6F26]"
                      : "text-slate-700"
                  }`}
                >
                  {row.startingPlan}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap text-slate-700 tabular-nums">
                  {row.jobPosts}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap text-slate-700">
                  {row.validity}
                </td>

                <td className="px-3.5 py-3.5 whitespace-nowrap tabular-nums">
                  {row.highlighted ? (
                    <span className="inline-flex rounded-full border border-[#C69749] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#9A6F26]">
                      {row.costPerJob}
                    </span>
                  ) : (
                    <span className="text-slate-700">{row.costPerJob}</span>
                  )}
                </td>

                <td
                  className={`py-3.5 pr-5 pl-3.5 whitespace-nowrap ${
                    row.highlighted
                      ? "font-semibold text-[#041E42]"
                      : "text-slate-600"
                  }`}
                >
                  {row.aiMatching}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}