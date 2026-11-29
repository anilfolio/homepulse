"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MessageSquare, Plus, Search, Send, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRBAC } from "@/lib/rbac/rbacStore";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { Avatar } from "@/components/ui/Avatar";
import {
  filterPortalConversations,
  getVisiblePortalMessages,
  resolvePortalClient,
} from "@/lib/portal/patientScope";

export default function PortalMessagesPage() {
  const { currentUser } = useAuth();
  const { users: rbacUsers } = useRBAC();
  const {
    state,
    sendConversationMessage,
    createConversationThread,
    markConversationRead,
  } = useAgencyStore();
  const isClient = currentUser?.role === "CLIENT";

  const activeClient = useMemo(
    () => resolvePortalClient(currentUser, rbacUsers, state.clients),
    [currentUser, rbacUsers, state.clients]
  );

  const portalConversations = useMemo(
    () => filterPortalConversations(state.conversations, activeClient),
    [state.conversations, activeClient]
  );

  const [selectedId, setSelectedId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [recipientRole, setRecipientRole] = useState("Care Coordinator (Rachel Miller, RN)");
  const [newMessageText, setNewMessageText] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active || typeof window === "undefined") return;
      const threadParam = new URLSearchParams(window.location.search).get("thread");
      if (threadParam && portalConversations.some((c) => c.id === threadParam)) {
        setSelectedId(threadParam);
        markConversationRead(threadParam);
      }
    });
    return () => {
      active = false;
    };
  }, [portalConversations, markConversationRead]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return portalConversations;
    return portalConversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.participantRole.toLowerCase().includes(q)
    );
  }, [portalConversations, searchQuery]);

  const activeThread =
    filtered.find((c) => c.id === selectedId) ||
    portalConversations.find((c) => c.id === selectedId) ||
    filtered[0] ||
    portalConversations[0];

  const visibleMessages = useMemo(
    () => (activeThread ? getVisiblePortalMessages(activeThread.messages) : []),
    [activeThread]
  );

  const handleSelect = (id: string) => {
    setSelectedId(id);
    markConversationRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !activeThread) return;
    sendConversationMessage({
      conversationId: activeThread.id,
      content: inputValue.trim(),
      channelMode: "in-app",
      isInternalNote: false,
    });
    setInputValue("");
    toast.success("Message delivered securely to your Care Team");
  };

  const handleCreateThread = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeClient) return;
    const newId = createConversationThread({
      categoryId: "Clients",
      title: recipientRole,
      participantRole: `${activeClient.name} • Direct Care Line`,
      initialMessage: newMessageText.trim(),
      channelMode: "in-app",
      linkedClientId: activeClient.id,
    });
    setSelectedId(newId);
    setNewMessageText("");
    setShowNewModal(false);
    toast.success("New encrypted thread started!");
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-160px)] flex flex-col space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">
            {isClient ? "My Care Team Messages" : "Messages"}
          </h1>
          <p className="text-xs text-text-secondary">
            Encrypted two-way messaging scoped to your Care Team, Supervising RN, &amp; Scheduler.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> HIPAA Encrypted
          </span>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="min-h-[44px] px-3.5 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Message
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-[0_6px_32px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col md:flex-row min-h-0">
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col bg-slate-50/60 max-h-56 md:max-h-none">
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search care team threads..."
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filtered.map((thread) => {
              const visibleMsgs = getVisiblePortalMessages(thread.messages);
              const lastMsg = visibleMsgs[visibleMsgs.length - 1];
              const isActive = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleSelect(thread.id)}
                  className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    isActive ? "bg-white border-l-4 border-l-brand-teal" : "hover:bg-white"
                  }`}
                >
                  <Avatar name={thread.title} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {thread.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {lastMsg?.timestampLabel ?? ""}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {lastMsg?.content ?? thread.participantRole}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {activeThread ? (
          <div className="flex-1 flex flex-col bg-white min-w-0 min-h-0">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar name={activeThread.title} size="md" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{activeThread.title}</h2>
                  <p className="text-xs text-slate-500">{activeThread.participantRole}</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/40">
              {visibleMessages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No messages in this thread yet. Send a message below to reach your care team.
                </p>
              ) : (
                visibleMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.isCurrentUser ? "items-end" : "items-start"}`}
                  >
                    <div className="text-[11px] text-slate-500 mb-1">
                      {m.senderName} • {m.timestampLabel}
                    </div>
                    <div
                      className={`max-w-md px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        m.isCurrentUser
                          ? "bg-brand-teal text-white rounded-tr-none"
                          : "bg-white border border-slate-200 text-slate-800 rounded-tl-none"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-slate-100 flex items-center gap-2 bg-white"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Write a message to your care team..."
                className="flex-1 min-h-[44px] px-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 py-2 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
            <p className="text-xs">No active threads yet. Click &quot;New Message&quot; to start one.</p>
          </div>
        )}
      </div>

      {/* New Message Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-5 border border-slate-200 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Message Care Team</h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Close new message dialog"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateThread} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Recipient</label>
                <select
                  value={recipientRole}
                  onChange={(e) => setRecipientRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Care Coordinator (Rachel Miller, RN)">
                    Care Coordinator (Rachel Miller, RN)
                  </option>
                  <option value="Primary Caregiver (Maria Santos, CNA)">
                    Primary Caregiver (Maria Santos, CNA)
                  </option>
                  <option value="Scheduling & Dispatch Desk">Scheduling &amp; Dispatch Desk</option>
                  <option value="Billing & Insurance Support">Billing &amp; Insurance Support</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  placeholder="Write your question or update..."
                  className="w-full p-3 border border-slate-200 rounded-xl resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] py-2.5 bg-brand-teal hover:bg-teal-600 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Send Secure Message
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
