import {
  AgencyCaregiver,
  AgencyClient,
  AgencyShiftStatus,
  AgencyShiftVisit,
  CaregiverTimeOffEntry,
} from "@/types/agency";
import type { CreateShiftInput } from "@/lib/store/AgencyStoreContext";
import { Caregiver, Shift, ShiftStatus } from "@/lib/scheduling/mockData";

export function mapAgencyToBoardStatus(status: AgencyShiftStatus): ShiftStatus {
  switch (status) {
    case "Unfilled":
      return "Unfilled";
    case "Call-Off":
      return "Call-Off";
    case "Offer Sent":
      return "Pending Confirmation";
    case "Scheduled":
      return "Confirmed";
    case "In Progress":
      return "In Progress";
    case "Completed":
    case "Incomplete":
      return "Completed";
  }
}

export function mapBoardToAgencyStatus(status: ShiftStatus): AgencyShiftStatus {
  switch (status) {
    case "Unfilled":
      return "Unfilled";
    case "Call-Off":
      return "Call-Off";
    case "Pending Confirmation":
      return "Offer Sent";
    case "Confirmed":
      return "Scheduled";
    case "In Progress":
      return "In Progress";
    case "Completed":
      return "Completed";
  }
}

function parseLabelTimeToIso(visitDate: string, timeStr: string): string {
  // Expected formats like "08:30 AM" or "02:00 PM"
  // Omit trailing "Z" so parseISO / Date.getHours() render in local schedule time without UTC drift.
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeStr.trim());
  if (!match) {
    return `${visitDate}T09:00:00`;
  }
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return `${visitDate}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
}

export function formatTime24ToLabel(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(time24.trim());
  if (!match) return "09:00 AM";
  const rawHour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = rawHour >= 12 ? "PM" : "AM";
  const displayHour = rawHour % 12 === 0 ? 12 : rawHour % 12;
  return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`;
}

export function calculateHoursBetween(start24: string, end24: string): number {
  const s = /^(\d{1,2}):(\d{2})/.exec(start24.trim());
  const e = /^(\d{1,2}):(\d{2})/.exec(end24.trim());
  if (!s || !e) return 4;
  const startMins = Number(s[1]) * 60 + Number(s[2]);
  const endMins = Number(e[1]) * 60 + Number(e[2]);
  const diffMins = endMins > startMins ? endMins - startMins : 24 * 60 - startMins + endMins;
  return Math.max(0.5, Math.round((diffMins / 60) * 10) / 10);
}

export function buildCreateShiftInputFromModal(
  newShift: Shift,
  clients: AgencyClient[]
): { client: AgencyClient; input: CreateShiftInput } | null {
  const client =
    clients.find((c) => c.id === newShift.patientId) ??
    clients.find((c) =>
      c.name.toLowerCase().includes(newShift.patientName.toLowerCase())
    ) ??
    clients[0];

  if (!client) return null;

  const startTimePart = newShift.startTime.includes("T")
    ? newShift.startTime.split("T")[1]?.slice(0, 5) ?? "09:00"
    : "09:00";
  const endTimePart = newShift.endTime.includes("T")
    ? newShift.endTime.split("T")[1]?.slice(0, 5) ?? "13:00"
    : "13:00";
  const visitDate = newShift.startTime.includes("T")
    ? newShift.startTime.split("T")[0]
    : undefined;

  return {
    client,
    input: {
      clientId: client.id,
      caregiverId: newShift.assignedCaregiverId ?? null,
      scheduledStart: formatTime24ToLabel(startTimePart),
      scheduledEnd: formatTime24ToLabel(endTimePart),
      scheduledHours: calculateHoursBetween(startTimePart, endTimePart),
      requiredSkills: newShift.requiredSkills.length > 0 ? newShift.requiredSkills : ["CNA"],
      region: newShift.region || "Springfield North",
      visitDate,
      visitNotes: newShift.notes,
    },
  };
}

export interface AssignmentGuardrailResult {
  canAssign: boolean;
  blockReason?: string;
  overtimeRisk: boolean;
  lowAuthWarning?: string;
}

function parseMinutesFromLabel(timeStr: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeStr.trim());
  if (!match) return 9 * 60;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return hour * 60 + minute;
}

export function validateAssignmentGuardrail(
  visitId: string,
  caregiverId: string,
  visits: AgencyShiftVisit[],
  caregivers: AgencyCaregiver[],
  clients: AgencyClient[],
  options?: {
    caregiverTimeOff?: CaregiverTimeOffEntry[];
    overtimeWarningHours?: number;
  }
): AssignmentGuardrailResult {
  const visit = visits.find((v) => v.id === visitId);
  const caregiver = caregivers.find((c) => c.id === caregiverId);
  if (!visit || !caregiver) {
    return { canAssign: false, blockReason: "Shift or caregiver record unavailable.", overtimeRisk: false };
  }
  if (!caregiver.complianceValid) {
    return {
      canAssign: false,
      blockReason:
        caregiver.certExpiresInDays <= 0
          ? "Compliance hold: Expired certification"
          : "Compliance hold: Pending credential verification",
      overtimeRisk: false,
    };
  }

  // Cross-role check: block if Caregiver has an Approved time-off window covering the visit date
  const approvedTimeOff = (options?.caregiverTimeOff ?? []).find(
    (t) =>
      t.caregiverId === caregiver.id &&
      t.status === "Approved" &&
      visit.visitDate >= t.startDate &&
      visit.visitDate <= t.endDate
  );
  if (approvedTimeOff) {
    return {
      canAssign: false,
      blockReason: `Approved Time-Off (${approvedTimeOff.startDate} to ${approvedTimeOff.endDate})`,
      overtimeRisk: false,
    };
  }

  const vStart = parseMinutesFromLabel(visit.scheduledStart);
  const vEnd = parseMinutesFromLabel(visit.scheduledEnd);
  const conflictVisit = visits.find((other) => {
    if (other.id === visit.id || other.caregiverId !== caregiver.id) return false;
    if (other.status === "Call-Off" || other.status === "Completed") return false;
    if (other.visitDate !== visit.visitDate) return false;
    const oStart = parseMinutesFromLabel(other.scheduledStart);
    const oEnd = parseMinutesFromLabel(other.scheduledEnd);
    return vStart < oEnd && oStart < vEnd;
  });

  if (conflictVisit) {
    return {
      canAssign: false,
      blockReason: `Time overlap with ${conflictVisit.shiftNumber} (${conflictVisit.scheduledStart}–${conflictVisit.scheduledEnd})`,
      overtimeRisk: false,
    };
  }

  const otLimit = options?.overtimeWarningHours ?? caregiver.maxWeeklyHours;
  const overtimeRisk =
    caregiver.weeklyHoursScheduled + visit.scheduledHours >
    Math.min(caregiver.maxWeeklyHours, otLimit);

  const client = clients.find((c) => c.id === visit.clientId);
  const lowAuthWarning =
    client && client.authorizedUnitsRemaining < visit.scheduledHours
      ? `Only ${client.authorizedUnitsRemaining}u remaining on ${client.authNumber}`
      : undefined;

  return { canAssign: true, overtimeRisk, lowAuthWarning };
}

export function mapAgencyVisitsToShifts(
  visits: AgencyShiftVisit[],
  clients: AgencyClient[],
  caregivers: AgencyCaregiver[]
): Shift[] {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const caregiverMap = new Map(caregivers.map((cg) => [cg.id, cg]));

  return visits.map((v) => {
    const client = clientMap.get(v.clientId);
    const cg = v.caregiverId ? caregiverMap.get(v.caregiverId) : undefined;
    const dateBase = v.visitDate || "2026-07-22";

    return {
      id: v.id,
      patientId: v.clientId,
      patientName: client?.name ?? "Assigned Client",
      patientAddress: client ? `${client.address}, ${client.cityStateZip}` : "Springfield, IL",
      requiredSkills: v.requiredSkills,
      startTime: parseLabelTimeToIso(dateBase, v.scheduledStart),
      endTime: parseLabelTimeToIso(dateBase, v.scheduledEnd),
      status: mapAgencyToBoardStatus(v.status),
      region: v.region,
      assignedCaregiverId: v.caregiverId,
      assignedCaregiverName: cg?.name,
      assignedCaregiverAvatar: cg?.avatarUrl,
      shiftNumber: v.shiftNumber,
      // PoLP: Scheduler view displays dispatch logistics & EVV exceptions, never clinical point-of-care nursing notes
      notes: v.dispatchInstructions || v.exceptionDetail,
    };
  });
}

export function mapAgencyCaregiversToScheduling(caregivers: AgencyCaregiver[]): Caregiver[] {
  return caregivers.map((cg) => ({
    id: cg.id,
    name: cg.name,
    avatarUrl: cg.avatarUrl,
    credentials: cg.credentials,
    rating: cg.rating,
    distanceMiles: cg.distanceMiles,
  }));
}
