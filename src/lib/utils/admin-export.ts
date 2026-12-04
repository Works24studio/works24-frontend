import type { AdminCompanyListItem } from "@/types/admin-governance";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Exports organisations with a structured corporate Excel design (.xls HTML table format)
 * so Excel opens styled headers, borders, column widths, and status badges properly.
 */
export function exportCompaniesToStyledExcel(
  companies: AdminCompanyListItem[],
  filePrefix = "works24-organisations"
) {
  const rowsHtml = companies
    .map((c, idx) => {
      const bg = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
      const statusColor =
        c.verification_status === "VERIFIED"
          ? "#15803D"
          : c.verification_status === "REJECTED"
            ? "#B91C1C"
            : "#B45309";
      return `
        <tr style="background:${bg};">
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${idx + 1}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;color:#041E42;">${escapeHtml(c.name)}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(c.account_type.replaceAll("_", " "))}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(c.profile_status)}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;color:${statusColor};">${escapeHtml(c.verification_status)}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(c.city || "-")}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml((c.industries || []).join(", ") || "-")}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(c.representative_name || "-")}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(c.work_email || "-")}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${c.work_email_verified ? "Verified" : "Pending"}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${c.is_authorized ? "Yes" : "No"}</td>
          <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:11pt;">${escapeHtml(new Date(c.created_at).toLocaleDateString("en-IN"))}</td>
        </tr>
      `;
    })
    .join("");

  const htmlDocument = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Organisations</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      </head>
      <body>
        <table style="border-collapse:collapse;width:100%;">
          <tr>
            <td colspan="12" style="background:#041E42;color:#C69749;font-family:Calibri,Arial,sans-serif;font-size:15pt;font-weight:bold;padding:12px 14px;border:1px solid #041E42;">
              WORKS24 CRM — ORGANISATIONS &amp; VERIFICATION COMMAND EXPORT
            </td>
          </tr>
          <tr>
            <td colspan="12" style="background:#0A2E5C;color:#FFFFFF;font-family:Calibri,Arial,sans-serif;font-size:10pt;padding:6px 14px;border:1px solid #0A2E5C;">
              Generated on: ${escapeHtml(new Date().toLocaleString("en-IN"))} &nbsp;|&nbsp; Total Records: ${companies.length}
            </td>
          </tr>
          <tr style="background:#C69749;color:#041E42;">
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">#</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Organisation Name</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Account Type</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Profile Status</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Verification</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">City</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Industries</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Representative</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Work Email</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Email Status</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Authorized</th>
            <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:11pt;font-weight:bold;text-align:left;">Created Date</th>
          </tr>
          ${rowsHtml}
        </table>
      </body>
    </html>
  `;

  const blob = new Blob(["\ufeff", htmlDocument], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  triggerDownload(blob, `${filePrefix}-${new Date().toISOString().slice(0, 10)}.xls`);
}

/**
 * Opens a styled corporate print report ready to save as PDF.
 */
export function exportCompaniesToPdfReport(companies: AdminCompanyListItem[]) {
  const printWindow = window.open("", "_blank", "width=1100,height=780");
  if (!printWindow) return;

  const rows = companies
    .map(
      (c, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(c.name)}</strong></td>
        <td>${escapeHtml(c.account_type.replaceAll("_", " "))}</td>
        <td>${escapeHtml(c.verification_status)}</td>
        <td>${escapeHtml(c.city || "-")}</td>
        <td>${escapeHtml((c.industries || []).join(", ") || "-")}</td>
        <td>${escapeHtml(c.representative_name || "-")}</td>
        <td>${escapeHtml(c.work_email || "-")}</td>
      </tr>
    `
    )
    .join("");

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Works24 CRM — Organisations Report</title>
        <style>
          body { font-family: Arial, sans-serif; color: #041E42; margin: 24px; }
          .banner { background: #041E42; color: #FFFFFF; padding: 16px 20px; border-radius: 10px; border-bottom: 4px solid #C69749; }
          .banner h1 { margin: 0; font-size: 18px; }
          .banner p { margin: 4px 0 0; font-size: 12px; color: #E2E8F0; }
          table { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: 11px; }
          th { background: #041E42; color: #C69749; text-align: left; padding: 9px 10px; }
          td { border-bottom: 1px solid #E2E8F0; padding: 8px 10px; }
          tr:nth-child(even) { background: #F8FAFC; }
          @media print { body { margin: 10px; } }
        </style>
      </head>
      <body>
        <div class="banner">
          <h1>Works24 CRM — Organisations &amp; Verification Report</h1>
          <p>Exported: ${escapeHtml(new Date().toLocaleString("en-IN"))} • Total Organisations: ${companies.length}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Organisation</th>
              <th>Type</th>
              <th>Status</th>
              <th>City</th>
              <th>Industries</th>
              <th>Representative</th>
              <th>Work Email</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <script>window.onload = function() { window.print(); };</script>
      </body>
    </html>
  `);
  printWindow.document.close();
}