"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  PenTool,
  Upload,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { PortalDocumentItem } from "@/types/agency";
import { PageHeroHeader } from "@/components/ui/PageHeroHeader";
import { resolvePortalClient } from "@/lib/portal/patientScope";

const PRE_RENDERED_DOC_IDS = new Set(["doc-1", "doc-2", "doc-3", "doc-4", "doc-5"]);

export default function PortalDocumentsPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const { state, logAuditEvent } = useAgencyStore();
  const isClient = currentUser?.role === "CLIENT";

  const [previewDoc, setPreviewDoc] = useState<PortalDocumentItem | null>(null);

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const scopedDocs = useMemo(
    () =>
      activeClient
        ? state.portalDocuments.filter((d) => d.clientId === activeClient.id)
        : [],
    [state.portalDocuments, activeClient]
  );

  const categories: PortalDocumentItem["category"][] = [
    "Care Plan Summary",
    "Signed Agreements",
    "Invoices & Receipts",
    "Insurance Information",
    "Other Documents",
  ];

  const handleDownload = (doc: PortalDocumentItem) => {
    logAuditEvent({
      action: "EXPORT",
      resourceType: "Compliance",
      resourceId: doc.id,
      summary: `Downloaded portal document ${doc.id}.`,
      status: "Success",
    });
    toast.success(`Downloading ${doc.name}...`);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <PageHeroHeader
        eyebrow="Encrypted Health & Consent Vault"
        title={isClient ? "My Documents & Agreements" : "Patient Documents Vault"}
        subtitle="View care plan summaries, sign consent agreements electronically, and upload insurance cards or advance directives."
        stats={[
          { label: "Total Files", value: scopedDocs.length, accent: "blue" },
          {
            label: "Needs Signature",
            value: scopedDocs.filter((d) => d.needsSignature).length,
            accent: scopedDocs.some((d) => d.needsSignature) ? "amber" : "mint",
          },
          { label: "Encryption", value: "AES-256", accent: "mint" },
          { label: "HIPAA Audit", value: "Active" },
        ]}
        actions={
          <Link
            href="/portal/documents/upload"
            className="min-h-[44px] hp-primary-btn text-white flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold"
          >
            <Upload className="w-4 h-4" />
            Upload Document
          </Link>
        }
      />

      <div className="space-y-6">
        {categories.map((category) => {
          const docsInCategory = scopedDocs.filter((d) => d.category === category);
          if (docsInCategory.length === 0) return null;

          return (
            <div key={category}>
              <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider mb-3 pl-1 border-b border-border-subtle pb-2">
                {category}
              </h2>
              <div className="bg-white rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden">
                <div className="divide-y divide-slate-200">
                  {docsInCategory.map((doc) => {
                    const isStaticRoute = PRE_RENDERED_DOC_IDS.has(doc.id);
                    return (
                      <div
                        key={doc.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between hover:bg-slate-50 transition-colors gap-4 sm:gap-0"
                      >
                        <div className="flex items-start sm:items-center gap-4">
                          {isStaticRoute ? (
                            <Link
                              href={`/portal/documents/${doc.id}`}
                              className="w-10 h-10 rounded-xl bg-brand-teal/15 text-brand-teal flex items-center justify-center shrink-0 hover:bg-brand-teal/25 transition-colors"
                            >
                              {doc.type === "IMG" ? (
                                <ImageIcon className="w-5 h-5" />
                              ) : (
                                <FileText className="w-5 h-5" />
                              )}
                            </Link>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc(doc)}
                              className="w-10 h-10 rounded-xl bg-brand-teal/15 text-brand-teal flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              {doc.type === "IMG" ? (
                                <ImageIcon className="w-5 h-5" />
                              ) : (
                                <FileText className="w-5 h-5" />
                              )}
                            </button>
                          )}

                          <div>
                            {isStaticRoute ? (
                              <Link
                                href={`/portal/documents/${doc.id}`}
                                className="font-semibold text-text-primary text-sm sm:text-base hover:text-brand-teal transition-colors"
                              >
                                {doc.name}
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="font-semibold text-text-primary text-sm sm:text-base hover:text-brand-teal transition-colors text-left cursor-pointer"
                              >
                                {doc.name}
                              </button>
                            )}
                            <div className="text-xs text-text-secondary mt-0.5">
                              Shared {doc.date}
                              {doc.fileSizeLabel ? ` • ${doc.fileSizeLabel}` : ""}
                              {doc.signedAt ? ` • Signed ${doc.signedAt}` : ""}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 pl-14 sm:pl-0">
                          {doc.needsSignature ? (
                            <Link href={`/portal/documents/${doc.id}`}>
                              <motion.div
                                animate={{ scale: [1, 1.02, 1] }}
                                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                className="min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-semibold transition-colors shrink-0"
                              >
                                <PenTool className="w-3.5 h-3.5" /> Review &amp; Sign
                              </motion.div>
                            </Link>
                          ) : doc.signedAt ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Signed
                            </span>
                          ) : null}

                          <div className="flex items-center gap-1">
                            <span className="hidden sm:inline-block px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded mr-1">
                              {doc.type}
                            </span>
                            {isStaticRoute ? (
                              <Link
                                href={`/portal/documents/${doc.id}`}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-brand-teal hover:bg-brand-teal/10 rounded-xl transition-colors"
                                title="View Document"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-brand-teal hover:bg-brand-teal/10 rounded-xl transition-colors cursor-pointer"
                                title="Preview Document"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownload(doc)}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-brand-teal hover:bg-brand-teal/10 rounded-xl transition-colors cursor-pointer"
                              title="Download Document"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {scopedDocs.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-text-secondary">
            <FileText className="w-8 h-8 mx-auto mb-3 text-slate-300" />
            <p>
              {isClient
                ? "No documents yet — anything my care team shares will appear here."
                : "No documents yet — anything your care team shares will appear here."}
            </p>
          </div>
        )}
      </div>

      {/* Inline Preview Modal for Newly Uploaded Documents */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{previewDoc.name}</h3>
                <p className="text-xs text-slate-500">
                  {previewDoc.category} • {previewDoc.date} • {previewDoc.fileSizeLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
              {previewDoc.summaryText ?? "Encrypted file stored in Patient Portal vault."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
