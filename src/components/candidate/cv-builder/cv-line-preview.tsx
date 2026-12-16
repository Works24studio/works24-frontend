"use client";

import { useState } from "react";
import { FileCheck2, ZoomIn, ZoomOut } from "lucide-react";
import type { CvBuilderDocument } from "@/types/cv-builder";

interface CvLivePreviewProps {
  doc: CvBuilderDocument;
}

function clean(val?: string | null): string {
  return (val ?? "").trim();
}

export function CvLivePreview({ doc }: CvLivePreviewProps) {
  const [zoom, setZoom] = useState<75 | 90 | 100>(100);

  const contactParts = [
    clean(doc.header.location),
    clean(doc.header.phone),
    clean(doc.header.email),
    clean(doc.header.linkedin_url),
    clean(doc.header.portfolio_url),
  ].filter(Boolean);

  const validExperiences = doc.experiences.filter((e) =>
    Boolean(
      clean(e.job_title) ||
        clean(e.company) ||
        clean(e.start_date) ||
        clean(e.end_date) ||
        e.bullets.some((b) => clean(b))
    )
  );

  const validEducations = doc.educations.filter((e) =>
    Boolean(
      clean(e.degree) ||
        clean(e.institution) ||
        clean(e.field_of_study) ||
        clean(e.graduation_year) ||
        clean(e.grade)
    )
  );

  const validProjects = doc.projects.filter((p) =>
    Boolean(
      clean(p.name) ||
        clean(p.role_or_tech) ||
        clean(p.date_range) ||
        clean(p.url) ||
        p.bullets.some((b) => clean(b))
    )
  );

  const validCertifications = doc.certifications.filter((c) =>
    Boolean(
      clean(c.name) ||
        clean(c.issuer) ||
        clean(c.year) ||
        clean(c.credential_url)
    )
  );

  const validCustomSections = doc.custom_sections.filter(
    (s) => Boolean(clean(s.title)) && s.items.some((i) => clean(i))
  );

  const hasAnyContent = Boolean(
    clean(doc.header.full_name) ||
      clean(doc.header.headline) ||
      contactParts.length > 0 ||
      clean(doc.summary) ||
      validExperiences.length > 0 ||
      validEducations.length > 0 ||
      doc.skills.length > 0 ||
      validProjects.length > 0 ||
      validCertifications.length > 0 ||
      validCustomSections.length > 0
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-[#E8ECF3] shadow-2xs">
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-[#9A6F26]" />
          <span className="text-xs font-semibold text-[#041E42]">
            Live ATS A4 Preview
          </span>
          <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-block">
            Single-Column ATS Safe
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setZoom(75)}
            className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              zoom === 75
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            75%
          </button>
          <button
            type="button"
            onClick={() => setZoom(90)}
            className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              zoom === 90
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            90%
          </button>
          <button
            type="button"
            onClick={() => setZoom(100)}
            className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
              zoom === 100
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            100%
          </button>
          <span className="px-1 text-slate-400">
            {zoom < 100 ? (
              <ZoomOut className="h-3.5 w-3.5" />
            ) : (
              <ZoomIn className="h-3.5 w-3.5" />
            )}
          </span>
        </div>
      </div>

      {/* A4 Paper Stage */}
      <div className="max-h-[calc(100dvh-210px)] overflow-auto p-4 sm:p-6">
        <div
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: "top center",
          }}
          className="mx-auto min-h-[760px] w-full max-w-[700px] bg-white px-8 py-9 font-sans text-[#111827] shadow-md transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-11 sm:py-11"
        >
          {!hasAnyContent ? (
            <div className="flex min-h-[620px] flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/35">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-[#041E42]">
                Your live ATS-friendly CV will appear here
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                Start typing in any section on the left — or click{" "}
                <strong className="text-[#041E42]">Pre-fill from Profile</strong>{" "}
                to populate your details instantly.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header */}
              {(clean(doc.header.full_name) ||
                clean(doc.header.headline) ||
                contactParts.length > 0) && (
                <header>
                  {clean(doc.header.full_name) && (
                    <h1 className="text-[22px] leading-tight font-bold tracking-tight text-[#111827]">
                      {clean(doc.header.full_name)}
                    </h1>
                  )}
                  {clean(doc.header.headline) && (
                    <p className="mt-0.5 text-[13px] text-[#374151]">
                      {clean(doc.header.headline)}
                    </p>
                  )}
                  {contactParts.length > 0 && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#374151]">
                      {contactParts.join("  |  ")}
                    </p>
                  )}
                </header>
              )}

              {/* Summary */}
              {clean(doc.summary) && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Professional Summary
                  </h2>
                  <p className="mt-1.5 whitespace-pre-line text-[11.5px] leading-[1.45] text-[#111827]">
                    {clean(doc.summary)}
                  </p>
                </section>
              )}

              {/* Work Experience */}
              {validExperiences.length > 0 && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Work Experience
                  </h2>
                  <div className="mt-2 space-y-3">
                    {validExperiences.map((exp, idx) => {
                      const titleParts = [
                        clean(exp.job_title),
                        clean(exp.company),
                      ].filter(Boolean);
                      const endLabel = exp.is_current
                        ? "Present"
                        : clean(exp.end_date);
                      const dateRange = [clean(exp.start_date), endLabel]
                        .filter(Boolean)
                        .join(" - ");
                      const metaParts = [dateRange, clean(exp.location)].filter(
                        Boolean
                      );
                      const cleanBullets = exp.bullets
                        .map((b) => clean(b))
                        .filter(Boolean);

                      return (
                        <div key={idx}>
                          {titleParts.length > 0 && (
                            <p className="text-[12px] font-bold text-[#111827]">
                              {titleParts.join(" — ")}
                            </p>
                          )}
                          {metaParts.length > 0 && (
                            <p className="text-[11px] italic text-[#374151]">
                              {metaParts.join("  |  ")}
                            </p>
                          )}
                          {cleanBullets.length > 0 && (
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11.5px] leading-[1.45] text-[#111827]">
                              {cleanBullets.map((b, bIdx) => (
                                <li key={bIdx}>{b}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Education */}
              {validEducations.length > 0 && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Education
                  </h2>
                  <div className="mt-2 space-y-2">
                    {validEducations.map((edu, idx) => {
                      const degreeLine = [
                        clean(edu.degree),
                        clean(edu.field_of_study),
                      ]
                        .filter(Boolean)
                        .join(" in ");
                      const metaParts = [
                        clean(edu.institution),
                        clean(edu.location),
                        clean(edu.graduation_year),
                        clean(edu.grade) ? `Grade: ${clean(edu.grade)}` : "",
                      ].filter(Boolean);

                      return (
                        <div key={idx}>
                          {degreeLine && (
                            <p className="text-[12px] font-bold text-[#111827]">
                              {degreeLine}
                            </p>
                          )}
                          {metaParts.length > 0 && (
                            <p className="text-[11px] italic text-[#374151]">
                              {metaParts.join("  |  ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Skills */}
              {doc.skills.length > 0 && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Skills
                  </h2>
                  <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[#111827]">
                    {doc.skills.join(", ")}
                  </p>
                </section>
              )}

              {/* Projects */}
              {validProjects.length > 0 && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Projects
                  </h2>
                  <div className="mt-2 space-y-2.5">
                    {validProjects.map((proj, idx) => {
                      const titleParts = [
                        clean(proj.name),
                        clean(proj.role_or_tech),
                      ].filter(Boolean);
                      const metaParts = [
                        clean(proj.date_range),
                        clean(proj.url),
                      ].filter(Boolean);
                      const cleanBullets = proj.bullets
                        .map((b) => clean(b))
                        .filter(Boolean);

                      return (
                        <div key={idx}>
                          {titleParts.length > 0 && (
                            <p className="text-[12px] font-bold text-[#111827]">
                              {titleParts.join(" — ")}
                            </p>
                          )}
                          {metaParts.length > 0 && (
                            <p className="text-[11px] italic text-[#374151]">
                              {metaParts.join("  |  ")}
                            </p>
                          )}
                          {cleanBullets.length > 0 && (
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11.5px] leading-[1.45] text-[#111827]">
                              {cleanBullets.map((b, bIdx) => (
                                <li key={bIdx}>{b}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Certifications */}
              {validCertifications.length > 0 && (
                <section>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    Certifications
                  </h2>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] leading-[1.45] text-[#111827]">
                    {validCertifications.map((cert, idx) => {
                      const parts = [
                        clean(cert.name),
                        clean(cert.issuer),
                        clean(cert.year),
                        clean(cert.credential_url),
                      ].filter(Boolean);
                      return <li key={idx}>{parts.join("  |  ")}</li>;
                    })}
                  </ul>
                </section>
              )}

              {/* Custom Sections */}
              {validCustomSections.map((sec, idx) => (
                <section key={idx}>
                  <h2 className="border-b border-[#9CA3AF] pb-0.5 text-[12px] font-bold tracking-wide text-[#111827] uppercase">
                    {clean(sec.title)}
                  </h2>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11.5px] leading-[1.45] text-[#111827]">
                    {sec.items
                      .map((i) => clean(i))
                      .filter(Boolean)
                      .map((item, iIdx) => (
                        <li key={iIdx}>{item}</li>
                      ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}