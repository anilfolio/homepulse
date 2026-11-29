"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Info,
  MapPin,
  Navigation,
  Phone,
  PhoneCall,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Visit } from "@/lib/caregiver/caregiverPortalData";
import { Avatar } from "@/components/ui/Avatar";
import { maskCaregiverPhone } from "@/lib/caregiver/caregiverScope";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";

interface ClockInOutCardProps {
  visit: Visit;
  clientMrn?: string;
  fallRiskLevel?: "Low" | "Medium" | "High";
  isClockedIn: boolean;
  onClockIn: (method: "gps" | "ivr" | "fvv", reason?: string, distanceMeters?: number) => void;
  onClockOutClick: () => void;
}

export function ClockInOutCard({
  visit,
  clientMrn = "MRN-88491",
  fallRiskLevel = "Medium",
  isClockedIn,
  onClockIn,
  onClockOutClick,
}: ClockInOutCardProps) {
  const { state, logAuditEvent, updateCaregiverSettings } = useAgencyStore();
  const [geoStatus, setGeoStatus] = useState<"in_radius" | "out_of_radius">("in_radius");
  const [distanceMiles, setDistanceMiles] = useState(
    visit.distanceFromClientMiles > 0 ? visit.distanceFromClientMiles : 0.04
  );
  const [showPhone, setShowPhone] = useState(false);
  const [showIVRModal, setShowIVRModal] = useState(false);
  const [showFVVForm, setShowFVVForm] = useState(false);
  const [fvvReason, setFvvReason] = useState("Device GPS unavailable on laptop");
  const [fvvNotes, setFvvNotes] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const geofenceRadiusMeters = state.caregiverPreferences.geofenceRadius || 100;

  const handleTogglePhone = () => {
    const next = !showPhone;
    setShowPhone(next);
    if (next) {
      logAuditEvent({
        action: "VIEW_PHI",
        resourceType: "Client",
        resourceId: visit.clientId,
        summary: `Caregiver revealed masked client contact number on visit ${visit.id}.`,
      });
    }
  };

  const handleSimulateOutOfRadius = () => {
    setGeoStatus("out_of_radius");
    setDistanceMiles(0.4);
  };

  const handleSimulateInRadius = () => {
    setGeoStatus("in_radius");
    setDistanceMiles(0.04);
  };

  const handleFVVSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setShowFVVForm(false);
      const meters = Math.round(distanceMiles * 1609.34);
      onClockIn("fvv", `${fvvReason}: ${fvvNotes || "No extra note"}`, meters);
    }, 600);
  };

  const handleIVRComplete = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      setShowIVRModal(false);
      onClockIn("ivr", "Telephony IVR call verification from client landline", 15);
    }, 600);
  };

  const mapsQuery = encodeURIComponent(`${visit.address}, ${visit.cityStateZip}`);
  const clientPin = visit.clientId.replace(/\D/g, "").slice(-3) || "101";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.04)] hover:border-brand-teal/30 transition-all duration-300 p-5 sm:p-6 relative overflow-hidden">
      <div
        className={`absolute top-0 left-0 right-0 h-1.5 ${
          isClockedIn ? "bg-brand-teal animate-pulse" : "bg-blue-600"
        }`}
      />

      {/* Card Header & Client Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative">
            <Avatar
              src={visit.clientPhoto}
              name={visit.clientName}
              size="xl"
              className="rounded-2xl border-2 border-white shadow-md ring-2 ring-gray-100"
            />
            {isClockedIn && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-brand-teal text-white rounded-full flex items-center justify-center text-[10px] shadow-xs">
                ✓
              </span>
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">{visit.clientName}</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-700">
                {clientMrn}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                  fallRiskLevel === "High"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {fallRiskLevel} Fall Risk
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-brand-teal shrink-0" />
                {visit.address}, {visit.cityStateZip}
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-brand-teal font-semibold hover:underline"
              >
                <Navigation className="w-3 h-3" /> Directions
              </a>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <Phone className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              {showPhone ? (
                <a href={`tel:${visit.phone}`} className="font-semibold text-gray-800 hover:underline">
                  {visit.phone}
                </a>
              ) : (
                <span className="font-mono text-gray-500">{maskCaregiverPhone(visit.phone)}</span>
              )}
              <button
                type="button"
                onClick={handleTogglePhone}
                className="text-[11px] text-brand-teal font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                {showPhone ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {showPhone ? "Hide" : "Reveal"}
              </button>
            </div>
          </div>
        </div>

        {/* Time Window & Status Badge */}
        <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-2 bg-gray-50/80 p-3 sm:p-0 rounded-xl sm:bg-transparent">
          <div>
            <div className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider">
              Scheduled Window
            </div>
            <div className="text-sm font-bold text-gray-900 flex items-center gap-1.5 sm:justify-end mt-0.5">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>
                {visit.scheduledStartTime} - {visit.scheduledEndTime}
              </span>
            </div>
          </div>

          <div>
            {isClockedIn ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-brand-teal animate-ping" />
                In Progress (EVV Active)
              </span>
            ) : visit.status === "Completed" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                Completed &amp; Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold border border-blue-200">
                Scheduled
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Geofence Tolerances & Geolocation Status Body */}
      <div className="py-5">
        {visit.status === "Completed" ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="font-bold text-emerald-950">Visit Completed &amp; Synced to Billing</div>
                <div className="text-emerald-800">
                  Clocked in {visit.clockInTime ?? visit.scheduledStartTime} • Clocked out{" "}
                  {visit.clockOutTime ?? visit.scheduledEndTime}
                </div>
              </div>
            </div>
          </div>
        ) : !isClockedIn ? (
          <div>
            <div className="mb-4">
              {geoStatus === "in_radius" && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
                  <ShieldCheck className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Location Verified ({distanceMiles.toFixed(2)} mi from home)
                    </p>
                    <p className="text-emerald-700 mt-0.5">
                      Within {geofenceRadiusMeters}m geofence radius. Ready for 21st Century Cures Act EVV clock-in.
                    </p>
                  </div>
                </div>
              )}

              {geoStatus === "out_of_radius" && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm text-amber-950">
                        You&apos;re {distanceMiles.toFixed(1)} mi from {visit.clientName.split(" ")[0]}&apos;s home
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        Move closer to enable standard GPS clock-in, or use compliant Telephony IVR / Manual FVV fallback below.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-xl mb-4 border border-gray-100">
              <div className="flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-gray-400" />
                <span>Geofence Tolerance:</span>
                <select
                  value={geofenceRadiusMeters}
                  onChange={(e) =>
                    updateCaregiverSettings({ geofenceRadius: Number(e.target.value) })
                  }
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-gray-700"
                >
                  <option value={100}>100m (Cures Act Strict)</option>
                  <option value={150}>150m (Desktop Wi-Fi Standard)</option>
                  <option value={300}>300m (Rural Zone)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={
                  geoStatus === "in_radius" ? handleSimulateOutOfRadius : handleSimulateInRadius
                }
                className="min-h-[36px] px-2 text-xs font-semibold text-brand-teal hover:underline cursor-pointer"
              >
                {geoStatus === "in_radius" ? "Simulate Out of Radius" : "Simulate In Radius"}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onClockIn("gps", undefined, Math.round(distanceMiles * 1609.34))}
                disabled={geoStatus === "out_of_radius"}
                className={`flex-1 min-h-[44px] py-3 px-6 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                  geoStatus === "out_of_radius"
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
                    : "bg-brand-teal hover:bg-brand-teal/90"
                }`}
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Clock In Now (GPS Verified)</span>
              </button>

              {geoStatus === "out_of_radius" && (
                <button
                  type="button"
                  onClick={() =>
                    onClockIn(
                      "gps",
                      "Out-of-radius GPS capture flagged for EVV review",
                      Math.max(185, Math.round(distanceMiles * 1609.34))
                    )
                  }
                  className="min-h-[44px] px-4 py-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Clock In (Flag Exception)</span>
                </button>
              )}

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowIVRModal(true)}
                  className="min-h-[44px] flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                  <span>IVR Phone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFVVForm(true)}
                  className="min-h-[44px] flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100/60 text-amber-900 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  <span>Manual FVV</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-brand-teal text-white flex items-center justify-center shadow-md">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Visit Active &amp; EVV Verified
                </div>
                <div className="text-sm font-bold text-gray-900 mt-0.5">
                  Clocked in via <span className="uppercase">{visit.clockInMethod || "GPS"}</span> @{" "}
                  {visit.clockInTime || "Active"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClockOutClick}
              className="w-full sm:w-auto min-h-[44px] py-3 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Clock Out &amp; Complete Visit</span>
            </button>
          </div>
        )}
      </div>

      {/* Telephony / IVR Fallback Modal */}
      <AnimatePresence>
        {showIVRModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100"
            >
              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-4">
                <PhoneCall className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Clock In by Telephony / IVR</h3>
              <p className="text-xs text-gray-600 mt-1">
                State-compliant IVR phone system fallback. Dial from the client&apos;s registered landline:
              </p>

              <div className="my-4 p-4 rounded-xl bg-blue-50 border border-blue-200 text-center">
                <div className="text-xs text-blue-700 font-medium uppercase">
                  Toll-Free EVV Clock-in Line
                </div>
                <div className="text-xl font-mono font-bold text-blue-900 mt-1">
                  1-800-555-EVV1 (3881)
                </div>
                <div className="text-xs text-blue-700 mt-2">
                  Caregiver Pin:{" "}
                  <span className="font-mono font-bold text-gray-900">
                    {state.caregiverPreferences.quickPin}
                  </span>{" "}
                  • Client Pin: <span className="font-mono font-bold text-gray-900">{clientPin}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIVRModal(false)}
                  className="min-h-[44px] px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleIVRComplete}
                  disabled={isVerifying}
                  className="min-h-[44px] px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 flex items-center gap-1.5 cursor-pointer"
                >
                  {isVerifying ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Confirm IVR Call Received"
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manual FVV Modal */}
      <AnimatePresence>
        {showFVVForm && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100"
            >
              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">
                Fixed Visit Verification (FVV) Entry
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                State-compliant manual backup log. Requires an explicit reason code.
              </p>

              <form onSubmit={handleFVVSubmit} className="my-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Primary Reason <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fvvReason}
                    onChange={(e) => setFvvReason(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-xs font-medium text-gray-800 bg-white"
                  >
                    <option value="Device GPS unavailable on laptop">
                      Device GPS unavailable / Browser
                    </option>
                    <option value="Cellular dead zone / No signal">
                      Cellular dead zone at client residence
                    </option>
                    <option value="Client Wi-Fi outage">Client Wi-Fi outage</option>
                    <option value="Emergency clock-in override">
                      Emergency clock-in supervisor override
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-700 block mb-1">
                    Additional Note
                  </label>
                  <textarea
                    rows={2}
                    value={fvvNotes}
                    onChange={(e) => setFvvNotes(e.target.value)}
                    placeholder="Enter details..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs text-gray-800"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowFVVForm(false)}
                    className="min-h-[44px] px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying}
                    className="min-h-[44px] px-5 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    {isVerifying ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      "Log FVV Clock In"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
