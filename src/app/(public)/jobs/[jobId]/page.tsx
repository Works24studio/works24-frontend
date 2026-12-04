import { Suspense } from "react";
import { redirect } from "next/navigation";

async function ResolvedJobRedirect({
  params,
}: {
  params: Promise<{ jobId: string }>;
}): Promise<never> {
  const { jobId } = await params;
  redirect(`/jobs/${jobId}`);
}

export default function JobDetailRedirectPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] text-sm font-semibold text-[#041E42]">
          Loading job details...
        </div>
      }
    >
      <ResolvedJobRedirect params={params} />
    </Suspense>
  );
}