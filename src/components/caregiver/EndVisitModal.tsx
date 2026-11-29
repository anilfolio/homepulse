"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  UploadCloud,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Visit } from "@/lib/caregiver/caregiverPortalData";

export interface CapturedVisitPhoto {
  id: string;
  name: string;
  isSensitive: boolean;
  preview: string;
}

export interface EndVisitCompletionPayload {
  notes: string;
  signatureUrl?: string;
  unableToSignReason?: string;
  photos: CapturedVisitPhoto[];
  mileage: number;
  vitals?: {
    bp?: string;
    hr?: string;
    temp?: string;
    pain?: string;
  };
}

interface EndVisitModalProps {
  isOpen: boolean;
  visit: Visit;
  onClose: () => void;
  onComplete: (data: EndVisitCompletionPayload) => void;
}

export function EndVisitModal({
  isOpen,
  visit,
  onClose,
  onComplete,
}: EndVisitModalProps) {
  if (!isOpen) return null;
  return (
    <EndVisitModalContent
      key={visit.id}
      visit={visit}
      onClose={onClose}
      onComplete={onComplete}
    />
  );
}

function EndVisitModalContent({
  visit,
  onClose,
  onComplete,
}: {
  visit: Visit;
  onClose: () => void;
  onComplete: (data: EndVisitCompletionPayload) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const completedTaskNames = visit.tasks
    .filter((t) => t.completed)
    .map((t) => t.title)
    .join(", ");

  const initialNoteText = completedTaskNames
    ? `Assisted ${visit.clientName} with: ${completedTaskNames}. Patient tolerated care well.`
    : `Completed scheduled visit for ${visit.clientName}.`;

  const [visitNote, setVisitNote] = useState(initialNoteText);
  const [isRecording, setIsRecording] = useState(false);

  // Vitals capture
  const [bp, setBp] = useState("124/78");
  const [hr, setHr] = useState("74 bpm");
  const [temp, setTemp] = useState("98.4°F");
  const [pain, setPain] = useState("1/10");

  // Step 2 Photos
  const [uploadedPhotos, setUploadedPhotos] = useState<CapturedVisitPhoto[]>([]);
  const [isSensitivePhoto, setIsSensitivePhoto] = useState(false);

  // Step 3 Signature
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [unableToSign, setUnableToSign] = useState(false);
  const [unableReason, setUnableReason] = useState("Cognitive impairment / Dementia");

  // Step 4 Mileage
  const [mileage, setMileage] = useState<number>(visit.travelDistanceMiles || 4.2);

  // Step 5 Submit
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (step === 3 && canvasRef.current && !unableToSign) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#6C88FF";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [step, unableToSign]);

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    setIsDrawing(true);
    setHasSignature(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) ctx.beginPath();
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;
    if ("touches" in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasSignature(false);
    }
  };

  const handleToggleVoice = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      setIsRecording(true);
      setTimeout(() => {
        setVisitNote(
          (prev) =>
            `${prev} [Voice Note: Patient ambulated safely with walker; fluids encouraged.]`
        );
        setIsRecording(false);
      }, 1000);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedPhotos((prev) => [
      ...prev,
      {
        id: `ph-${Date.now()}`,
        name: file.name,
        isSensitive: isSensitivePhoto,
        preview: URL.createObjectURL(file),
      },
    ]);
  };

  const handleNextStep = () => {
    if (step === 1 && visitNote.trim().length < 5) {
      toast.error("Please enter a brief visit note before continuing.");
      return;
    }
    if (step === 3 && !unableToSign && !hasSignature) {
      toast.error("Capture client signature or select 'Client unable to sign'.");
      return;
    }
    setStep((prev) => Math.min(5, prev + 1) as 1 | 2 | 3 | 4 | 5);
  };

  const handleFinalSubmit = () => {
    setIsSubmitting(true);
    const signatureDataUrl =
      hasSignature && canvasRef.current
        ? canvasRef.current.toDataURL("image/png")
        : hasSignature
          ? "data:image/png;base64,captured"
          : undefined;
    setTimeout(() => {
      setIsSubmitting(false);
      onComplete({
        notes: visitNote,
        signatureUrl: signatureDataUrl,
        unableToSignReason: unableToSign ? unableReason : undefined,
        photos: uploadedPhotos,
        mileage,
        vitals: { bp, hr, temp, pain },
      });
    }, 450);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]"
      >
        <div className="p-5 border-b border-gray-100 bg-gray-50/80 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-brand-teal uppercase tracking-wider">
              End-of-Visit Flow
            </span>
            <h2 className="text-lg font-bold text-gray-900">
              Clock Out &amp; Verify Visit — {visit.clientName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close end visit modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="px-6 py-3 bg-white border-b border-gray-100 flex items-center justify-between text-xs font-semibold">
          {[
            { num: 1, label: "1. Note & Vitals" },
            { num: 2, label: "2. Photos" },
            { num: 3, label: "3. Signature" },
            { num: 4, label: "4. Mileage" },
            { num: 5, label: "5. Complete" },
          ].map((s) => {
            const isDone = step > s.num;
            const isCurrent = step === s.num;
            return (
              <div
                key={s.num}
                className={`flex items-center gap-1.5 ${
                  isCurrent
                    ? "text-brand-teal font-bold"
                    : isDone
                      ? "text-gray-700"
                      : "text-gray-400"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    isCurrent
                      ? "bg-brand-teal text-white"
                      : isDone
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {isDone ? "✓" : s.num}
                </div>
                <span className="hidden md:inline">{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm font-bold text-gray-900 block">
                  Clinical &amp; Daily Visit Note <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    isRecording
                      ? "bg-rose-500 text-white border-rose-600 animate-pulse"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {isRecording ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-brand-teal" />
                  )}
                  <span>{isRecording ? "Recording..." : "Voice-to-Text"}</span>
                </button>
              </div>

              <textarea
                rows={4}
                value={visitNote}
                onChange={(e) => setVisitNote(e.target.value)}
                className="w-full p-3.5 border border-gray-300 rounded-xl text-xs font-medium text-gray-800 focus:ring-2 focus:ring-brand-teal outline-none"
              />

              {/* Vitals Quick Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div>
                  <label className="font-semibold text-gray-600 block mb-1">BP (mmHg)</label>
                  <input
                    type="text"
                    value={bp}
                    onChange={(e) => setBp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-600 block mb-1">Heart Rate</label>
                  <input
                    type="text"
                    value={hr}
                    onChange={(e) => setHr(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-600 block mb-1">Temperature</label>
                  <input
                    type="text"
                    value={temp}
                    onChange={(e) => setTemp(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-600 block mb-1">Pain (0–10)</label>
                  <input
                    type="text"
                    value={pain}
                    onChange={(e) => setPain(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  "Vitals within normal limits",
                  "Assisted with 20-min walk",
                  "Appetite good",
                  "Skin intact / no redness",
                ].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setVisitNote((prev) => `${prev} ${tag}.`)}
                    className="text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-2.5 py-1.5 rounded-lg cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Visit Photos &amp; Documentation (Optional)
                </h3>
                <p className="text-xs text-gray-500">
                  Upload wound care, meal prep, or home safety hazard photos.
                </p>
              </div>

              <label className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs cursor-pointer">
                <div className="flex items-center gap-2 text-amber-900 font-semibold">
                  <Lock className="w-4 h-4 text-amber-600" />
                  <span>Flag upload as Sensitive / PHI (Audited)</span>
                </div>
                <input
                  type="checkbox"
                  checked={isSensitivePhoto}
                  onChange={(e) => setIsSensitivePhoto(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <label className="border-2 border-dashed border-gray-300 hover:border-brand-teal rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50">
                <UploadCloud className="w-10 h-10 text-brand-teal mb-2" />
                <span className="text-xs font-bold text-gray-800">
                  Click to select or drop photo
                </span>
                <span className="text-[11px] text-gray-400 mt-1">Supports PNG, JPG, WEBP</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {uploadedPhotos.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {uploadedPhotos.map((p) => (
                    <div
                      key={p.id}
                      className="p-2 border border-slate-200 rounded-xl flex items-center gap-3 bg-white"
                    >
                      <img src={p.preview} alt={p.name} className="w-12 h-12 rounded-lg object-cover" />
                      <div className="flex-1 min-w-0 text-xs">
                        <p className="font-semibold text-gray-800 truncate">{p.name}</p>
                        {p.isSensitive && (
                          <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-1.5 py-0.5 rounded">
                            Sensitive PHI
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Client Signature Verification
                  </h3>
                  <p className="text-xs text-gray-500">
                    Required for 21st Century Cures Act EVV claim clearance.
                  </p>
                </div>

                <label className="text-xs text-gray-700 font-semibold cursor-pointer flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={unableToSign}
                    onChange={(e) => setUnableToSign(e.target.checked)}
                    className="w-4 h-4 accent-brand-teal rounded"
                  />
                  <span>Client unable to sign</span>
                </label>
              </div>

              {!unableToSign ? (
                <div className="space-y-2">
                  <div className="border-2 border-gray-300 rounded-2xl bg-white p-2 relative shadow-inner">
                    <canvas
                      ref={canvasRef}
                      width={520}
                      height={180}
                      onMouseDown={startDrawing}
                      onMouseUp={stopDrawing}
                      onMouseMove={draw}
                      onTouchStart={startDrawing}
                      onTouchEnd={stopDrawing}
                      onTouchMove={draw}
                      className="w-full h-44 rounded-xl cursor-crosshair touch-none bg-gray-50/50"
                    />
                    <span className="absolute bottom-3 left-4 text-[11px] text-gray-400 font-mono pointer-events-none">
                      Sign here using mouse, trackpad, or touchscreen
                    </span>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="text-xs text-gray-500 hover:text-rose-600 font-medium underline cursor-pointer"
                    >
                      Clear Signature
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-900 font-semibold">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Alternate Path: Client Unable to Sign</p>
                      <p className="text-amber-800 font-normal mt-0.5">
                        Visit will be flagged for supervisor attestation.
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-700 block mb-1">
                      Required Reason <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={unableReason}
                      onChange={(e) => setUnableReason(e.target.value)}
                      className="w-full p-2.5 border border-gray-300 rounded-xl text-xs font-medium text-gray-800 bg-white"
                    >
                      <option value="Cognitive impairment / Dementia">
                        Cognitive impairment / Dementia
                      </option>
                      <option value="Physical limitation / Tremor">
                        Physical limitation / Tremor
                      </option>
                      <option value="Client refused to sign">Client refused to sign</option>
                      <option value="Client asleep / Resting">Client asleep / Resting</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Billable Travel Mileage Entry</h3>
                <p className="text-xs text-gray-500">
                  Recorded mileage automatically feeds Payroll reimbursement ($0.67/mi).
                </p>
              </div>
              <div className="p-4 bg-gray-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 font-medium">Auto-Calculated Distance:</span>
                  <span className="font-mono font-bold text-gray-900">
                    {visit.travelDistanceMiles || 4.2} miles
                  </span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Recorded Mileage
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={mileage}
                      onChange={(e) => setMileage(Number(e.target.value))}
                      className="w-full p-3 border border-gray-300 rounded-xl text-sm font-bold text-gray-900 outline-none focus:ring-2 focus:ring-brand-teal"
                    />
                    <span className="absolute right-4 top-3.5 text-xs text-gray-400 font-medium">
                      miles
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-brand-teal mx-auto flex items-center justify-center shadow-lg">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Ready to Complete Visit</h3>
              <p className="text-xs text-gray-600 max-w-md mx-auto">
                Vitals, EVV GPS coordinates, care plan tasks, photos ({uploadedPhotos.length}), and verification are ready to sync.
              </p>
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium max-w-md mx-auto text-left space-y-1">
                <div>
                  • Vitals: <strong>BP {bp} • HR {hr} • Temp {temp}</strong>
                </div>
                <div>
                  • Signature:{" "}
                  <strong>{unableToSign ? `Unable (${unableReason})` : "Captured"}</strong>
                </div>
                <div>
                  • Mileage: <strong>{mileage} miles</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          {step > 1 && step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4 | 5)}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-slate-200 rounded-xl hover:bg-gray-100 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="min-h-[44px] px-5 py-2.5 text-xs font-bold text-white bg-brand-teal hover:bg-teal-600 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="min-h-[44px] px-6 py-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md flex items-center gap-2 ml-auto cursor-pointer"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>Complete &amp; Submit Visit</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
