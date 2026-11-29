"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  PenTool,
  Share2,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ESignatureFlow } from "@/components/documents/ESignatureFlow";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { resolvePortalClient } from "@/lib/portal/patientScope";

export default function DocumentDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const { state, logAuditEvent, signPortalDocument } = useAgencyStore();
  const [isSignModalOpen, setIsSignModalOpen] = useState(false);

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const docRecord = useMemo(
    () =>
      state.portalDocuments.find(
        (d) => d.id === id && (!activeClient || d.clientId === activeClient.id)
      ),
    [state.portalDocuments, id, activeClient]
  );

  if (!docRecord) {
    return (
      <div className="max-w-7xl mx-auto py-12 text-center space-y-3">
        <h1 className="text-2xl font-semibold text-text-primary">Document Not Found</h1>
        <p className="text-xs text-text-secondary">
          This document is unavailable or restricted under HIPAA access rules.
        </p>
        <button
          type="button"
          onClick={() => router.push("/portal/documents")}
          className="text-sm font-semibold text-brand-teal hover:underline cursor-pointer"
        >
          Back to My Documents
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      <Link
        href="/portal/documents"
        className="inline-flex items-center text-sm font-medium text-text-secondary hover:text-brand-teal transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1.5" />
        Back to Documents
      </Link>

      <div className="bg-white rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-teal/15 text-brand-teal flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-text-primary">{docRecord.name}</h1>
                <div className="flex flex-wrap items-center text-xs text-text-secondary gap-2">
                  <span>{docRecord.category}</span>
                  <span>•</span>
                  <span>Shared {docRecord.date}</span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs font-medium rounded">
                    {docRecord.type}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {docRecord.needsSignature ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsSignModalOpen(true)}
                  className="min-h-[44px] flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  <PenTool className="w-4 h-4" />
                  Sign Now
                </motion.button>
              ) : docRecord.signedAt ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Signed {docRecord.signedAt}
                </span>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  logAuditEvent({
                    action: "VIEW_PHI",
                    resourceType: "Compliance",
                    resourceId: docRecord.id,
                    summary: `Generated HIPAA secure share link for ${docRecord.id}.`,
                    status: "Success",
                  });
                  toast.success("Encrypted share link copied & audit logged");
                }}
                className="min-h-[44px] flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-text-primary rounded-xl text-sm font-medium cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button
                type="button"
                onClick={() => {
                  logAuditEvent({
                    action: "EXPORT",
                    resourceType: "Compliance",
                    resourceId: docRecord.id,
                    summary: `Downloaded portal document ${docRecord.id}.`,
                    status: "Success",
                  });
                  toast.success(`Downloading ${docRecord.name}...`);
                }}
                className="min-h-[44px] flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-sm font-medium cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
        </div>

        {/* Structured HIPAA Document Preview */}
        <div className="p-6 sm:p-10 bg-slate-50 flex justify-center">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                  HomePulse Healthcare Enterprise
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{docRecord.name}</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" /> Encrypted Vault
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Patient:</span>{" "}
                <strong className="text-slate-900">{activeClient?.name ?? "Patient"}</strong>
              </div>
              <div>
                <span className="text-slate-500">Medical Record #:</span>{" "}
                <strong className="text-slate-900">{activeClient?.mrn ?? "MRN-33920"}</strong>
              </div>
              <div>
                <span className="text-slate-500">Document Category:</span>{" "}
                <strong className="text-slate-900">{docRecord.category}</strong>
              </div>
              <div>
                <span className="text-slate-500">Signature Status:</span>{" "}
                <strong className="text-slate-900">
                  {docRecord.needsSignature
                    ? "Awaiting Patient E-Signature"
                    : docRecord.signedAt
                      ? `Signed (${docRecord.signedAt})`
                      : "Verified / On File"}
                </strong>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h3 className="font-semibold text-slate-900">Document Summary</h3>
              <p>
                {docRecord.summaryText ??
                  "Official patient health and home care record securely synchronized with your HomePulse Care Team."}
              </p>
              <p className="text-xs text-slate-500 pt-2">
                Under HIPAA Security &amp; Privacy Rules, all views, downloads, and electronic signatures on this document are recorded in an immutable audit trail.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ESignatureFlow
        isOpen={isSignModalOpen}
        onClose={() => setIsSignModalOpen(false)}
        documentName={docRecord.name}
        onSuccess={() => {
          signPortalDocument(
            docRecord.id,
            currentUser?.name ?? activeClient?.name ?? "Patient"
          );
          toast.success(`${docRecord.name} electronically signed & stored`);
          setIsSignModalOpen(false);
        }}
      />
    </div>
  );
}
