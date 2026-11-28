"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Canonical redirect to unified /settings (ADMIN sees Agency Master + Personal tabs).
 */
export default function AdminSettingsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/settings");
  }, [router]);

  return (
    <div className="p-8 text-center text-sm text-slate-500">
      Redirecting to Unified Agency Settings...
    </div>
  );
}
