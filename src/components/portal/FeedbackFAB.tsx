"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircleHeart,
  X,
  Star,
  Camera,
  ChevronDown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldAlert,
  Send,
} from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { resolvePortalClient } from "@/lib/portal/patientScope";

export function FeedbackFAB() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const { state, submitPortalFeedback } = useAgencyStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [hoveredStar, setHoveredStar] = useState(0);

  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [isComplaint, setIsComplaint] = useState(false);
  const [requestCallback, setRequestCallback] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const clientFeedbackHistory = useMemo(() => {
    if (!activeClient) return [];
    return state.portalFeedback.filter((item) => item.clientId === activeClient.id);
  }, [activeClient, state.portalFeedback]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !rating || !category || !description.trim()) return;

    submitPortalFeedback({
      clientId: activeClient.id,
      rating,
      category,
      description,
      isComplaint,
      requestCallback,
      attachmentName: photo?.name,
    });

    toast.success(
      isComplaint
        ? "Formal complaint routed to Clinical & QA Supervisor."
        : "Thank you! Your feedback has been recorded."
    );
    setIsSubmitted(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsSubmitted(false);
      setRating(0);
      setCategory("");
      setDescription("");
      setIsComplaint(false);
      setRequestCallback(false);
      setPhoto(null);
    }, 2200);
  };

  const categories = [
    "Care Quality",
    "Caregiver Conduct",
    "Scheduling",
    "Billing",
    "Communication",
    "Other",
  ];

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Give care feedback"
        className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 min-h-[44px] bg-gradient-to-r from-[#6C88FF] to-[#5371F3] hover:from-[#5A77FF] hover:to-[#3F5BD9] text-white px-4 py-3 rounded-full shadow-[0_8px_30px_rgba(108,136,255,0.35)] transition-all duration-300 flex items-center gap-2.5 group cursor-pointer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.3 }}
      >
        <MessageCircleHeart className="w-5 h-5 group-hover:scale-110 transition-transform" />
        <span className="hidden md:block text-sm font-semibold whitespace-nowrap">
          Give Feedback
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100%-2rem)] max-w-lg max-h-[90vh] flex flex-col bg-white/95 backdrop-blur-xl border border-slate-200 rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-teal/10 rounded-full">
                    <MessageCircleHeart className="w-5 h-5 text-brand-teal" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      We Value Your Feedback
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Shared securely with your Care Coordinator
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close feedback modal"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto flex-1 p-5 custom-scrollbar">
                <AnimatePresence mode="wait">
                  {isSubmitted ? (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex flex-col items-center justify-center py-14 text-center"
                    >
                      <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                        <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-slate-800 mb-2">Thank you!</h3>
                      <p className="text-sm text-slate-500 max-w-xs">
                        {isComplaint
                          ? "We've received your formal complaint. A supervisor will review it and follow up within 24 business hours."
                          : "Your feedback has been saved and shared with our care leadership team."}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onSubmit={handleSubmit}
                      className="space-y-4"
                    >
                      {/* Rating */}
                      <div className="flex flex-col items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Rate your experience
                        </span>
                        <div className="flex gap-1" onMouseLeave={() => setHoveredStar(0)}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Rate ${star} stars`}
                              onClick={() => setRating(star)}
                              onMouseEnter={() => setHoveredStar(star)}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Star
                                className={clsx(
                                  "w-6 h-6 transition-all duration-200",
                                  (hoveredStar || rating) >= star
                                    ? "fill-amber-400 text-amber-400"
                                    : "fill-slate-100 text-slate-300"
                                )}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Category */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-semibold text-slate-700">
                          What is this regarding?
                        </label>
                        <div className="relative">
                          <select
                            required
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:bg-white appearance-none cursor-pointer"
                          >
                            <option value="" disabled>
                              Select a category...
                            </option>
                            {categories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                        </div>
                      </div>

                      {/* Description */}
                      <div className="space-y-1.5">
                        <label className="block text-sm font-semibold text-slate-700">
                          Details
                        </label>
                        <textarea
                          required
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          rows={3}
                          placeholder="Please share your thoughts..."
                          className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:bg-white resize-none"
                        />
                      </div>

                      {/* Photo Attachment */}
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          ref={fileInputRef}
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              setPhoto(e.target.files[0]);
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-teal/10 text-brand-teal text-sm font-semibold hover:bg-brand-teal/15 transition-colors cursor-pointer"
                        >
                          <Camera className="w-4 h-4 shrink-0" />
                          {photo ? (
                            <span className="truncate max-w-[220px]">{photo.name}</span>
                          ) : (
                            <span>Attach a photo (optional)</span>
                          )}
                        </button>
                      </div>

                      {/* Formal Complaint Toggle */}
                      <div
                        className={clsx(
                          "px-4 py-3 rounded-xl border transition-all",
                          isComplaint
                            ? "bg-rose-50 border-rose-200"
                            : "bg-slate-50 border-slate-200"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setIsComplaint((prev) => !prev)}
                          className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              {isComplaint && <ShieldAlert className="w-4 h-4 text-rose-500" />}
                              <span
                                className={clsx(
                                  "text-sm font-bold",
                                  isComplaint ? "text-rose-700" : "text-slate-700"
                                )}
                              >
                                This is a formal complaint
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 block">
                              Reviewed directly by a Clinical/QA Supervisor, not your caregiver.
                            </span>
                          </div>

                          <div
                            className={clsx(
                              "relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors",
                              isComplaint ? "bg-rose-500" : "bg-slate-300"
                            )}
                          >
                            <span
                              className={clsx(
                                "inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition",
                                isComplaint ? "translate-x-5" : "translate-x-0"
                              )}
                            />
                          </div>
                        </button>

                        {isComplaint && (
                          <div className="pt-3 mt-3 border-t border-rose-200">
                            <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={requestCallback}
                                onChange={(e) => setRequestCallback(e.target.checked)}
                                className="w-4 h-4 accent-rose-600 rounded"
                              />
                              I would like a supervisor callback within 24 hours
                            </label>
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={!rating || !category || !description.trim()}
                        className="w-full min-h-[44px] py-3 bg-gradient-to-r from-[#6C88FF] to-[#5371F3] hover:from-[#5A77FF] hover:to-[#3F5BD9] disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-[#6C88FF]/25 disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Submit Feedback</span>
                        <Send className="w-4 h-4" />
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>

                {/* Live Feedback History */}
                {!isSubmitted && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => setShowHistory((prev) => !prev)}
                      className="flex items-center justify-between w-full min-h-[44px] px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-2xl hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-brand-teal" />
                        <span className="font-semibold text-slate-700 text-sm">
                          My Feedback History ({clientFeedbackHistory.length})
                        </span>
                      </div>
                      <ChevronDown
                        className={clsx(
                          "w-4 h-4 text-slate-400 transition-transform",
                          showHistory && "rotate-180"
                        )}
                      />
                    </button>

                    {showHistory && (
                      <div className="space-y-2.5 pt-3">
                        {clientFeedbackHistory.length === 0 ? (
                          <p className="text-xs text-slate-500 text-center py-3">
                            No feedback submitted yet.
                          </p>
                        ) : (
                          clientFeedbackHistory.map((item) => (
                            <div
                              key={item.id}
                              className="bg-white px-4 py-3 rounded-xl border border-slate-200 relative overflow-hidden"
                            >
                              <div
                                className={clsx(
                                  "absolute left-0 top-0 bottom-0 w-1",
                                  item.type === "complaint" ? "bg-amber-400" : "bg-emerald-400"
                                )}
                              />
                              <div className="flex items-center justify-between mb-1 pl-2">
                                <div className="flex items-center gap-1.5">
                                  {item.type === "complaint" ? (
                                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                                  ) : (
                                    <MessageCircleHeart className="w-4 h-4 text-emerald-500" />
                                  )}
                                  <span className="text-xs font-semibold text-slate-800">
                                    {item.category}
                                  </span>
                                </div>
                                <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
                                  {item.date}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 pl-2 leading-relaxed">
                                {item.description}
                              </p>
                              <div className="flex justify-end pl-2 mt-2">
                                <span
                                  className={clsx(
                                    "text-[10px] px-2.5 py-0.5 rounded-full font-semibold",
                                    item.status === "Resolved"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : item.status === "Being Reviewed"
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-blue-100 text-blue-700"
                                  )}
                                >
                                  {item.status}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
