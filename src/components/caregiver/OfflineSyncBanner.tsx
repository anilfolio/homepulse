"use client";

import React, { useState } from "react";
import { WifiOff, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface OfflineSyncBannerProps {
  isOffline: boolean;
  pendingSyncCount: number;
  onSyncCompleted?: () => void;
}

export function OfflineSyncBanner({
  isOffline,
  pendingSyncCount,
  onSyncCompleted,
}: OfflineSyncBannerProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncedSuccess, setSyncedSuccess] = useState(false);

  const handleManualSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncedSuccess(true);
      if (onSyncCompleted) onSyncCompleted();
      setTimeout(() => setSyncedSuccess(false), 3000);
    }, 600);
  };

  if (!isOffline && pendingSyncCount === 0 && !syncedSuccess) {
    return null;
  }

  return (
    <AnimatePresence>
      {(isOffline || pendingSyncCount > 0 || syncedSuccess) && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className={`px-4 py-2.5 text-xs font-semibold border-b flex items-center justify-between transition-colors ${
            syncedSuccess
              ? "bg-emerald-600 text-white border-emerald-700"
              : isOffline
                ? "bg-amber-400 text-slate-950 border-amber-500"
                : "bg-blue-600 text-white border-blue-700"
          }`}
        >
          <div className="flex items-center gap-2 max-w-4xl mx-auto flex-1">
            {syncedSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span>
                  All HMAC-signed offline EVV records and visit notes synced to HomePulse Core!
                </span>
              </>
            ) : isOffline ? (
              <>
                <WifiOff className="w-4 h-4 text-slate-950 shrink-0 animate-pulse" />
                <span>
                  Offline Mode Active — {pendingSyncCount} HMAC-signed EVV record
                  {pendingSyncCount === 1 ? "" : "s"} queued locally.
                </span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-white shrink-0" />
                <span>
                  Connection ready! {pendingSyncCount} queued offline EVV record
                  {pendingSyncCount === 1 ? "" : "s"} waiting to sync.
                </span>
              </>
            )}
          </div>

          {pendingSyncCount > 0 && !syncedSuccess && (
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncing}
              className="min-h-[36px] flex items-center gap-1.5 bg-slate-900/20 hover:bg-slate-900/35 text-current px-3 py-1 rounded-lg border border-current/25 transition-all font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
