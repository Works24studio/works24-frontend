"use client";

import { useState } from "react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { SupportHelpdeskScreen } from "@/components/admin/crm/support-helpdesk-screen";

export default function AdminSupportPage() {
  const [toast, setToast] = useState<SideToastState | null>(null);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />
      <SupportHelpdeskScreen onToast={setToast} />
    </AdminShell>
  );
}