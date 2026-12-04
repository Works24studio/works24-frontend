"use client";

import { useRouter } from "next/navigation";
import { AdminAuthModal } from "@/components/admin/admin-auth-modal";

export default function AdminLoginPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#041E42] via-[#072B5E] to-[#041E42]">
      <AdminAuthModal
        isOpen={true}
        dismissible={false}
        onSuccess={() => router.replace("/admin/dashboard")}
      />
    </main>
  );
}