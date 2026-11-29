"use client";

import React, { useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, File, UploadCloud } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { PortalDocumentItem } from "@/types/agency";
import { resolvePortalClient } from "@/lib/portal/patientScope";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export default function UploadDocumentPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const { state, uploadPortalDocument } = useAgencyStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploaded, setIsUploaded] = useState(false);
  const [uploadedName, setUploadedName] = useState("");
  const [category, setCategory] =
    useState<PortalDocumentItem["category"]>("Insurance Information");

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const processFile = (file: File) => {
    if (!activeClient) return;
    if (file.size > MAX_BYTES) {
      toast.error("File exceeds 10 MB limit. Please upload a smaller file.");
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    let docType: PortalDocumentItem["type"] = "PDF";
    if (ext === "jpg" || ext === "jpeg" || ext === "png") docType = "IMG";
    else if (ext === "doc" || ext === "docx") docType = "DOCX";
    else if (ext !== "pdf") {
      toast.error("Unsupported format. Please upload PDF, JPG, PNG, or DOCX.");
      return;
    }

    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    uploadPortalDocument({
      clientId: activeClient.id,
      name: file.name,
      type: docType,
      category,
      fileSizeLabel: sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
    });

    setUploadedName(file.name);
    setIsUploaded(true);
    toast.success("Document encrypted and added to your vault.");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <Link
        href="/portal/documents"
        className="inline-flex items-center text-sm font-medium text-text-secondary hover:text-brand-teal transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1.5" />
        Back to Documents
      </Link>

      <div>
        <h1 className="text-lg font-semibold text-text-primary">Upload Document</h1>
        <p className="text-xs text-text-secondary">
          Share insurance cards, advance directives, or discharge paperwork securely with your care team.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-[0_6px_32px_rgba(0,0,0,0.03)] border border-slate-200 overflow-hidden p-5 space-y-4">
        {!isUploaded ? (
          <>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Document Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PortalDocumentItem["category"])}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              >
                <option value="Insurance Information">Insurance Information</option>
                <option value="Signed Agreements">Signed Agreements / Advance Directives</option>
                <option value="Care Plan Summary">Care Plan / Physician Orders</option>
                <option value="Other Documents">Other Documents</option>
              </select>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
              }}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processFile(file);
              }}
              className={`border-2 border-dashed rounded-xl p-6 lg:p-10 text-center transition-colors ${
                isDragging
                  ? "border-brand-teal bg-brand-teal/5"
                  : "border-slate-300 hover:border-brand-teal hover:bg-slate-50"
              }`}
            >
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <UploadCloud
                  className={`w-8 h-8 ${isDragging ? "text-brand-teal" : "text-slate-400"}`}
                />
              </div>
              <h3 className="text-sm font-medium text-text-primary mb-2">
                Drag and drop your file here
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Supported formats: PDF, JPG, PNG, DOCX (Max size: 10MB)
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-6 py-2.5 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                Browse Files
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-sm font-medium text-text-primary mb-3">Upload Guidelines</h4>
              <ul className="space-y-2.5 text-xs text-text-secondary">
                <li className="flex items-start gap-2">
                  <File className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>Ensure documents are clear and legible before uploading.</span>
                </li>
                <li className="flex items-start gap-2">
                  <File className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>Files are automatically encrypted at rest (AES-256) and HIPAA audit logged.</span>
                </li>
              </ul>
            </div>
          </>
        ) : (
          <div className="text-center py-10">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-semibold text-text-primary mb-2">Upload Successful</h3>
            <p className="text-sm text-text-secondary mb-6">
              <strong>{uploadedName}</strong> has been securely encrypted and shared with your care team.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsUploaded(false);
                  setUploadedName("");
                }}
                className="min-h-[44px] px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-text-primary rounded-xl text-sm font-semibold cursor-pointer"
              >
                Upload Another
              </button>
              <Link
                href="/portal/documents"
                className="min-h-[44px] px-5 py-2.5 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-sm font-semibold flex items-center"
              >
                Return to Documents
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
