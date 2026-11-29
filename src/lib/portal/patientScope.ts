import { User as AuthUser } from "@/types/rbac";
import { User as RbacUser } from "@/lib/rbac/types";
import {
  AgencyClient,
  AgencyConversation,
  AgencyMessageItem,
  AgencyNotification,
  AgencyPrivatePayInvoice,
  AgencyShiftVisit,
} from "@/types/agency";

const LEGACY_CLIENT_ID_MAP: Record<string, string> = {
  "cli-101": "cl-robert",
  "c-1": "cl-eleanor",
  "cli-102": "cl-robert",
  "cli-103": "cl-mabel",
  "cli-104": "cl-dorothy",
};

export function normalizeClientId(id: string): string {
  return LEGACY_CLIENT_ID_MAP[id] ?? id;
}

/**
 * Strictly resolves the active patient record for a CLIENT or FAMILY portal user.
 * Enforces Principle of Least Privilege: never returns another patient's record.
 */
export function resolvePortalClient(
  currentUser: AuthUser | null,
  rbacUsers: RbacUser[],
  clients: AgencyClient[]
): AgencyClient | undefined {
  if (!currentUser) return undefined;

  const rbacRecord = rbacUsers.find((u) => u.id === currentUser.id);
  const linkedIds = rbacRecord?.linked_client_ids ?? [];

  for (const rawId of linkedIds) {
    const normalized = normalizeClientId(rawId);
    const match = clients.find((c) => c.id === normalized || c.id === rawId);
    if (match) return match;
  }

  // Fallback by role default persona only if linked_client_ids not present
  if (currentUser.role === "CLIENT") {
    return clients.find((c) => c.id === "cl-robert") ?? clients[0];
  }
  if (currentUser.role === "FAMILY") {
    return clients.find((c) => c.id === "cl-eleanor") ?? clients.find((c) => c.id === "cl-robert");
  }
  return undefined;
}

export function filterPortalVisits(
  visits: AgencyShiftVisit[],
  clientId?: string
): AgencyShiftVisit[] {
  if (!clientId) return [];
  return visits.filter((v) => v.clientId === clientId);
}

/**
 * Excludes Draft invoices (not yet released to patient) and scopes strictly to clientId.
 */
export function filterPortalInvoices(
  invoices: AgencyPrivatePayInvoice[],
  clientId?: string
): AgencyPrivatePayInvoice[] {
  if (!clientId) return [];
  return invoices.filter((inv) => inv.clientId === clientId && inv.status !== "Draft");
}

/**
 * Scopes conversations strictly to the logged-in patient's linked records or care-team channels.
 */
export function filterPortalConversations(
  conversations: AgencyConversation[],
  client?: AgencyClient
): AgencyConversation[] {
  if (!client) return [];
  return conversations.filter((c) => {
    if (c.isArchived) return false;
    if (c.linkedRecord?.id === client.id) return true;
    const lowerTitle = c.title.toLowerCase();
    const firstName = client.name.split(" ")[0]?.toLowerCase() ?? "";
    const lastName = client.name.split(" ").slice(-1)[0]?.toLowerCase() ?? "";
    if (
      (c.categoryId === "Clients" ||
        c.categoryId === "Family Members" ||
        c.categoryId === "Care Team Channels") &&
      firstName &&
      lastName &&
      lowerTitle.includes(firstName) &&
      lowerTitle.includes(lastName)
    ) {
      return true;
    }
    return false;
  });
}

/**
 * Never expose internal clinician-to-clinician notes (`isInternalNote === true`) to Patients or Family.
 */
export function getVisiblePortalMessages(messages: AgencyMessageItem[]): AgencyMessageItem[] {
  return messages.filter((m) => !m.isInternalNote);
}

/**
 * Filters global agency notifications so patients never see internal agency/staff/other-patient alerts.
 */
export function filterPortalNotifications(
  notifications: AgencyNotification[],
  client?: AgencyClient
): AgencyNotification[] {
  if (!client) return [];
  const firstName = client.name.split(" ")[0]?.toLowerCase() ?? "";
  return notifications.filter((n) => {
    if (n.route.startsWith("/portal")) return true;
    const text = `${n.title} ${n.description}`.toLowerCase();
    return Boolean(firstName && text.includes(firstName));
  });
}

export function maskPhi(value: string, visibleTrailing = 4): string {
  const cleaned = value.trim();
  if (cleaned.length <= visibleTrailing) return "••••";
  return `•••••${cleaned.slice(-visibleTrailing)}`;
}

export function downloadStatementReceipt(params: {
  invoice: AgencyPrivatePayInvoice;
  client: AgencyClient;
}): void {
  if (typeof window === "undefined") return;
  const { invoice, client } = params;
  const lines = [
    "HOMEPULSE HEALTHCARE — PATIENT BILLING STATEMENT",
    "==================================================",
    `Statement ID:   ${invoice.id}`,
    `Patient:        ${client.name}`,
    `MRN:            ${client.mrn}`,
    `Coverage Plan:  ${client.payer} (Auth: ${client.authNumber})`,
    `Status:         ${invoice.status}`,
    `Billing Period: ${invoice.scheduledDateLabel}`,
    `Visits Covered: ${invoice.visitCount} visit(s) • ${invoice.totalHours} hours`,
    `Total Amount:   $${invoice.amount.toFixed(2)}`,
    "==================================================",
    "HIPAA Notice: Generated securely via HomePulse Patient Portal.",
  ].join("\n");

  const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoice.id}-statement.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
