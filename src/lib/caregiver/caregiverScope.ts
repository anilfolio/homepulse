import { User as AuthUser } from "@/types/rbac";
import {
  AgencyCaregiver,
  AgencyClient,
  AgencyNotification,
  AgencyShiftVisit,
  CaregiverPayStubEntry,
} from "@/types/agency";
import { Incident } from "@/types/incidents";

export function resolveActiveCaregiver(
  currentUser: AuthUser | null,
  caregivers: AgencyCaregiver[]
): AgencyCaregiver | undefined {
  if (!caregivers.length) return undefined;
  if (currentUser?.name) {
    const byName = caregivers.find(
      (cg) => cg.name.toLowerCase() === currentUser.name.toLowerCase()
    );
    if (byName) return byName;
  }
  return caregivers.find((cg) => cg.id === "cg-101") ?? caregivers[0];
}

export function filterCaregiverAssignedVisits(
  visits: AgencyShiftVisit[],
  caregiverId?: string
): AgencyShiftVisit[] {
  if (!caregiverId) return [];
  return visits.filter((v) => v.caregiverId === caregiverId);
}

export function getCaregiverAssignedClients(
  visits: AgencyShiftVisit[],
  clients: AgencyClient[],
  caregiverId?: string
): AgencyClient[] {
  if (!caregiverId) return [];
  const assignedClientIds = new Set(
    visits.filter((v) => v.caregiverId === caregiverId).map((v) => v.clientId)
  );
  return clients.filter((c) => assignedClientIds.has(c.id));
}

/**
 * Principle of Least Privilege (RULES.md 3.4):
 * Caregivers never see restricted incidents (Abuse/Neglect/HIPAA) or incidents for unassigned clients.
 */
export function filterCaregiverIncidents(
  incidents: Incident[],
  assignedClients: AgencyClient[],
  caregiverName?: string
): Incident[] {
  const clientNames = new Set(assignedClients.map((c) => c.name.toLowerCase()));
  const cgLower = caregiverName?.toLowerCase() ?? "";

  return incidents.filter((inc) => {
    if (inc.isRestricted) return false;
    const isAssignedClient =
      (inc.linkedVisit?.patientName &&
        clientNames.has(inc.linkedVisit.patientName.toLowerCase())) ||
      inc.peopleInvolved.some(
        (p) => p.role === "Patient" && clientNames.has(p.name.toLowerCase())
      );
    const isSelfReported =
      Boolean(cgLower) &&
      ((inc.linkedVisit?.caregiverName &&
        inc.linkedVisit.caregiverName.toLowerCase().includes(cgLower.split(",")[0])) ||
        inc.peopleInvolved.some(
          (p) =>
            p.role === "Caregiver" &&
            p.name.toLowerCase().includes(cgLower.split(",")[0])
        ));
    return isAssignedClient || isSelfReported;
  });
}

export function filterCaregiverNotifications(
  notifications: AgencyNotification[],
  assignedClients: AgencyClient[],
  caregiver?: AgencyCaregiver
): AgencyNotification[] {
  const names = assignedClients.map((c) => c.name.split(" ")[0]?.toLowerCase() ?? "");
  return notifications.filter((n) => {
    if (n.route.startsWith("/caregiver")) return true;
    const text = `${n.title} ${n.description}`.toLowerCase();
    if (caregiver && text.includes(caregiver.name.split(",")[0].toLowerCase())) return true;
    return names.some((first) => Boolean(first) && text.includes(first));
  });
}

export function maskCaregiverPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return "••••";
  return `(•••) •••-${trimmed.slice(-4)}`;
}

export function downloadPayStubReceipt(params: {
  stub: CaregiverPayStubEntry;
  caregiverName: string;
  hourlyRate: number;
}): void {
  if (typeof window === "undefined") return;
  const { stub, caregiverName, hourlyRate } = params;
  const lines = [
    "HOMEPULSE HEALTHCARE — CAREGIVER EARNINGS STATEMENT",
    "===================================================",
    `Employee:       ${caregiverName}`,
    `Pay Period:     ${stub.payPeriod}`,
    `Pay Date:       ${stub.payDate}`,
    `Base Pay Rate:  $${hourlyRate.toFixed(2)}/hr`,
    `Regular Hours:  ${stub.regularHours.toFixed(1)} hrs`,
    `Overtime Hours: ${stub.otHours.toFixed(1)} hrs`,
    `Mileage Reimb.: $${stub.mileageAmount.toFixed(2)}`,
    `Gross Pay:      $${stub.grossPay.toFixed(2)}`,
    `Net Pay:        $${stub.netPay.toFixed(2)}`,
    `Status:         ${stub.status}`,
    "===================================================",
    "Generated securely via HomePulse Caregiver Portal.",
  ].join("\n");

  const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${stub.id}-paystub.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
