import type { AtsApplicantItem } from "@/types/ats";

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export interface AtsExportRow {
  applicant: AtsApplicantItem;
  jobTitle: string;
}

export function downloadFormattedAtsExcel(params: {
  rows: AtsExportRow[];
  scopeLabel: string;
  organisationName: string;
}) {
  const { rows, scopeLabel, organisationName } = params;

  const columns: Array<{ header: string; width: number }> = [
    { header: "S.No", width: 48 },
    { header: "Candidate Name", width: 165 },
    { header: "Email Address", width: 195 },
    { header: "Phone", width: 115 },
    { header: "Role Applied", width: 185 },
    { header: "ATS Stage", width: 135 },
    { header: "AI Match (%)", width: 95 },
    { header: "Total Experience", width: 125 },
    { header: "Expected CTC (LPA)", width: 125 },
    { header: "Notice Period", width: 110 },
    { header: "Current City", width: 120 },
    { header: "Matched / Top Skills", width: 220 },
    { header: "Applied Date", width: 105 },
    { header: "Recruiter Notes", width: 240 },
  ];

  const colDefs = columns
    .map((c) => `<Column ss:AutoFitWidth="0" ss:Width="${c.width}"/>`)
    .join("");

  const headerCells = columns
    .map(
      (c) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(c.header)}</Data></Cell>`
    )
    .join("");

  const bodyRows = rows
    .map(({ applicant: item, jobTitle }, idx) => {
      const cand = item.candidate;
      const rowStyle = idx % 2 === 1 ? ' ss:StyleID="Zebra"' : "";
      const numStyle = idx % 2 === 1 ? "ZebraNum" : "Num";

      const skillsText =
        item.skill_gap?.matched_skills?.length
          ? item.skill_gap.matched_skills.join(", ")
          : (cand.skills ?? []).slice(0, 6).join(", ") || "—";

      const noticeText =
        cand.notice_period_days === 0
          ? "Immediate"
          : cand.notice_period_days != null
            ? `${cand.notice_period_days} Days`
            : "—";

      const appliedDate = item.applied_at
        ? new Date(item.applied_at).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "—";

      const cells: Array<{ type: "String" | "Number"; val: string | number; num?: boolean }> = [
        { type: "Number", val: idx + 1, num: true },
        { type: "String", val: cand.full_name || "—" },
        { type: "String", val: cand.email || "—" },
        { type: "String", val: cand.phone || "—" },
        { type: "String", val: jobTitle || "—" },
        { type: "String", val: item.status.replaceAll("_", " ") },
        item.ai_match_score != null
          ? { type: "Number", val: Math.round(item.ai_match_score), num: true }
          : { type: "String", val: "—" },
        { type: "String", val: cand.total_experience_label || "—" },
        cand.expected_ctc_lpa != null
          ? { type: "Number", val: Number(cand.expected_ctc_lpa), num: true }
          : { type: "String", val: "—" },
        { type: "String", val: noticeText },
        { type: "String", val: cand.current_city || "—" },
        { type: "String", val: skillsText },
        { type: "String", val: appliedDate },
        { type: "String", val: item.recruiter_internal_notes || "—" },
      ];

      const cellXml = cells
        .map((cell) => {
          const styleAttr = cell.num
            ? ` ss:StyleID="${numStyle}"`
            : rowStyle;
          return `<Cell${styleAttr}><Data ss:Type="${cell.type}">${escapeXml(cell.val)}</Data></Cell>`;
        })
        .join("");

      return `<Row ss:Height="22">${cellXml}</Row>`;
    })
    .join("");

  const generatedAt = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const workbookXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Alignment ss:Vertical="Center" ss:WrapText="0"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/>
    </Style>
    <Style ss:ID="Banner">
      <Alignment ss:Vertical="Center" ss:WrapText="0"/>
      <Font ss:FontName="Calibri" ss:Size="12" ss:Bold="1" ss:Color="#041E42"/>
      <Interior ss:Color="#FBF7F0" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="Meta">
      <Alignment ss:Vertical="Center" ss:WrapText="0"/>
      <Font ss:FontName="Calibri" ss:Size="9" ss:Color="#475569"/>
    </Style>
    <Style ss:ID="Header">
      <Alignment ss:Vertical="Center" ss:Horizontal="Left" ss:WrapText="0"/>
      <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#041E42" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#C69749"/>
      </Borders>
    </Style>
    <Style ss:ID="Zebra">
      <Alignment ss:Vertical="Center" ss:WrapText="0"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
    <Style ss:ID="Num">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="0"/>
    </Style>
    <Style ss:ID="ZebraNum">
      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="0"/>
      <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
      <Borders>
        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
      </Borders>
    </Style>
  </Styles>
  <Worksheet ss:Name="ATS_Applicants">
    <Table ss:DefaultRowHeight="21">
      ${colDefs}
      <Row ss:Height="26">
        <Cell ss:MergeAcross="${columns.length - 1}" ss:StyleID="Banner">
          <Data ss:Type="String">${escapeXml(`${organisationName} — ATS Applicants Export (${scopeLabel})`)}</Data>
        </Cell>
      </Row>
      <Row ss:Height="19">
        <Cell ss:MergeAcross="${columns.length - 1}" ss:StyleID="Meta">
          <Data ss:Type="String">${escapeXml(`Generated on ${generatedAt} • Total Records: ${rows.length}`)}</Data>
        </Cell>
      </Row>
      <Row ss:Height="26">${headerCells}</Row>
      ${bodyRows}
    </Table>
    <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
      <FreezePanes/>
      <FrozenNoSplit/>
      <SplitHorizontal>3</SplitHorizontal>
      <TopRowBottomPane>3</TopRowBottomPane>
      <ActivePane>2</ActivePane>
    </WorksheetOptions>
  </Worksheet>
</Workbook>`;

  const blob = new Blob([workbookXml], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeSlug = scopeLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  link.href = url;
  link.download = `Works24_ATS_${safeSlug || "Applicants"}_${new Date().toISOString().slice(0, 10)}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}