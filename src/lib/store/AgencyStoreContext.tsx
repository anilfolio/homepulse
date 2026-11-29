"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { createAuditEvent } from "@/app/evv-monitoring/evvRules";
import { EVVMethod } from "@/app/evv-monitoring/types";
import { useAuth } from "@/lib/auth/RBACContext";
import {
  draftClaimAppealLetter,
  parseVoiceNoteToCharting,
  VOICE_NOTE_PRESETS,
} from "@/lib/engine/aiCopilotSimulator";
import { rankCaregiversForShift } from "@/lib/engine/dispatchEngine";
import {
  evaluateVisitCompletion,
  normalizeEvvMethod,
} from "@/lib/engine/evvAutomation";
import {
  buildIncidentAutomationBundle,
  ReportIncidentInput,
} from "@/lib/engine/complianceAutomation";
import {
  mapStageToPartnerStatus,
  runEligibilityCheck,
  scoreReferralUrgency,
} from "@/lib/engine/intakeAutomation";
import {
  buildCaregiverFromCandidate,
  evaluateCandidateHireReadiness,
} from "@/lib/engine/hrAndLmsAutomation";
import {
  loadPersistedOfflineEvvQueue,
  persistOfflineEvvQueue,
  signEvvPayloadHmac,
} from "@/lib/engine/offlineEvvQueue";
import { buildInitialAgencyStoreState } from "@/lib/store/agencySeedData";
import { isVitalAbnormal } from "@/lib/clinical/clinicalScope";
import {
  PartnerOrganization,
  PartnerTeamMember,
  ReferralStatus as PartnerReferralStatus,
} from "@/lib/partner/types";
import { Candidate } from "@/types/hr";
import {
  AgencyAuditAction,
  AgencyAuditLogEntry,
  AgencyCaregiver,
  AgencyCarePlanReview,
  AgencyClaim,
  AgencyClaimStatus,
  AgencyClient,
  AgencyConversationCategory,
  AgencyFieldFinding,
  AgencyLmsCourse,
  AgencyMessageChannel,
  AgencyNotification,
  AgencyPrivatePayInvoice,
  AgencyQaAudit,
  AgencyQaFinding,
  AgencyReferral,
  AgencyShiftStatus,
  AgencyShiftVisit,
  AgencyStoreState,
  AgencySupervisoryVisit,
  AgencyVisitTask,
  Billing835EraEntry,
  Billing837BatchEntry,
  BillingSettingsConfig,
  BriefingActionItem,
  CaregiverPreferences,
  CaregiverTimeOffEntry,
  ClinicalSettingsConfig,
  FieldCoachingNoteEntry,
  FieldSupervisorSettingsConfig,
  HrSeparationEntry,
  HrSettingsConfig,
  IntakeSettingsConfig,
  OfflineEvvRecord,
  PortalDocumentItem,
  PortalFamilyMemberAccess,
  PortalFeedbackEntry,
  PortalPaymentMethod,
  PortalScheduleRequest,
  PortalUserPreferences,
  PortalVisitFeedback,
  RankedCaregiverCandidate,
  SchedulerSettingsConfig,
} from "@/types/agency";

const AGENCY_STORE_STORAGE_KEY = "homepulse_agency_store_v1";

export interface ResolveVisitPayload {
  visitId: string;
  reasonCode: string;
  reasonLabel?: string;
  notes: string;
  attestationRef: string;
}

export interface CreateShiftInput {
  clientId: string;
  caregiverId: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  scheduledHours: number;
  requiredSkills: string[];
  region: string;
  visitDate?: string;
  visitDateLabel?: string;
  visitNotes?: string;
}

export interface AdminClientInput {
  name: string;
  address: string;
  cityStateZip?: string;
  phone: string;
  payer: AgencyClient["payer"];
  serviceCode?: string;
  serviceName?: string;
  hourlyBillRate?: number;
  authorizedUnitsTotal?: number;
  fallRiskLevel?: AgencyClient["fallRiskLevel"];
  authNumber?: string;
}

export interface AdminCaregiverInput {
  name: string;
  roleTitle: string;
  credentials?: string[];
  skills?: string[];
  hourlyRate?: number;
  maxWeeklyHours?: number;
  complianceValid?: boolean;
}

export interface CreateClaimInput {
  clientId: string;
  visitId?: string | null;
  payer?: AgencyClaim["payer"];
  serviceCode: string;
  amount: number;
  authNumber?: string;
  date?: string;
}

export interface SubmitPartnerReferralInput {
  firstName: string;
  lastName: string;
  dob?: string;
  phone?: string;
  serviceRequested: string;
  isUrgent: boolean;
  notes?: string;
  submittingMember?: string;
  partnerOrgName?: string;
  attachmentName?: string;
}

export interface CreateIntakeReferralInput {
  workflowType: "Inquiry" | "Referral";
  clientName: string;
  dob?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  gender?: string;
  facilityName?: string;
  physicianName?: string;
  npi?: string;
  payer?: string;
  urgency?: "Low" | "Medium" | "High";
  notes?: string;
}

interface AgencyStoreContextValue {
  state: AgencyStoreState;
  isHydrated: boolean;
  getClientById: (clientId: string) => AgencyClient | undefined;
  getCaregiverById: (caregiverId: string | null) => AgencyCaregiver | undefined;
  getRankedCandidates: (visitId: string) => RankedCaregiverCandidate[];
  // Dispatch (Manual + Automated)
  createShift: (input: CreateShiftInput) => AgencyShiftVisit | null;
  assignShift: (visitId: string, caregiverId: string) => void;
  autoAssignBestCaregiver: (visitId: string) => boolean;
  autoFillAllUnfilled: () => number;
  triggerCallOff: (visitId: string, reason: string) => void;
  acceptBackfillOffer: (visitId: string, caregiverId: string) => void;
  // Caregiver Point-of-Care (Manual + Automated)
  clockInVisit: (
    visitId: string,
    method: "gps" | "ivr" | "fvv" | "manual",
    gpsDistanceMeters: number,
    reason?: string,
    syncedOffline?: boolean
  ) => void;
  toggleVisitTask: (visitId: string, taskId: string) => void;
  skipVisitTask: (visitId: string, taskId: string, reason: string) => void;
  logVisitMedication: (
    visitId: string,
    medId: string,
    status: "pending" | "reminded" | "took" | "declined"
  ) => void;
  applyVoiceNoteToVisit: (
    visitId: string,
    presetKey: keyof typeof VOICE_NOTE_PRESETS
  ) => void;
  clockOutVisit: (
    visitId: string,
    payload: {
      notes: string;
      signatureCaptured: boolean;
      unableToSignReason?: string;
      mileage?: number;
      vitals?: {
        bp?: string;
        hr?: string;
        temp?: string;
        pain?: string;
      };
      photoCount?: number;
      hasSensitivePhotos?: boolean;
    }
  ) => void;
  // EVV & Billing (Manual + Automated)
  resolveEvvException: (payload: ResolveVisitPayload) => void;
  autoResolveMinorEvv: () => number;
  moveClaimStatus: (claimId: string, status: AgencyClaimStatus) => void;
  releaseClearedClaimsBatch: () => number;
  generateAiAppealDraft: (claimId: string) => string;
  createClaim: (input: CreateClaimInput) => AgencyClaim | null;
  updateClaim: (claimId: string, updates: Partial<AgencyClaim>) => void;
  deleteClaim: (claimId: string) => void;
  autoGenerateClaimsFromCompletedVisits: () => number;
  approveVisitForBilling: (visitId: string, overrideReason?: string) => void;
  transmitClaims837Batch: () => { batchId: string; count: number; totalAmount: number };
  reconcileEra835Batch: () => { paidCount: number; deniedCount: number; totalPaid: number };
  // Wave 2: Partner, Intake, Clinical & QA Compliance
  submitPartnerReferral: (input: SubmitPartnerReferralInput) => AgencyReferral;
  createIntakeReferral: (input: CreateIntakeReferralInput) => AgencyReferral;
  updateReferral: (updated: AgencyReferral) => void;
  autoTriagePendingReferrals: () => number;
  scheduleReferralAssessment: (
    referralId: string,
    rnName: string,
    scheduledDate?: string
  ) => void;
  admitReferralToActiveCare: (referralId: string) => AgencyClient | null;
  declineOrReferOutReferral: (
    referralId: string,
    reason: string,
    partnerStatus: PartnerReferralStatus
  ) => void;
  acknowledgeEscalation: (escalationId: string) => void;
  triageClinicalEscalation: (input: {
    escalationId: string;
    status: "triaging" | "md_notified" | "resolved";
    sbarNote: string;
    actionTaken: string;
    scheduleSupVisit?: boolean;
  }) => void;
  completeCarePlanReview: (
    reviewId: string,
    signedBy?: string,
    poaSignedBy?: string
  ) => void;
  markCarePlanMdSigned: (reviewId: string, mdName?: string) => void;
  completeSupervisoryVisit: (
    visitId: string,
    payload?: { fieldNotes?: string; competencyScore?: number }
  ) => void;
  scheduleSupervisoryVisit: (input: {
    visitId?: string;
    clientId: string;
    assignedRn: string;
    visitType: AgencySupervisoryVisit["visitType"];
    dueDate: string;
  }) => void;
  coSignVisitNote: (visitId: string, reviewNote?: string) => void;
  updateClinicalSettings: (updates: Partial<ClinicalSettingsConfig>) => void;
  createQaAudit: (input: {
    type: AgencyQaAudit["type"];
    subjectName: string;
    subjectType: "Patient" | "Caregiver";
    subjectId?: string;
    assignedSupervisor?: string;
    dueDate: string;
  }) => AgencyQaAudit;
  resolveQaFinding: (
    findingId: string,
    status: AgencyQaFinding["status"],
    correctiveNote?: string
  ) => void;
  reportIncident: (input: ReportIncidentInput) => string;
  resolveRestrictedIncident: (
    incidentId: string,
    action: "acknowledge" | "resolve"
  ) => void;
  submitStateReport: (deadlineId: string) => void;
  verifyComplianceDocument: (itemId: string, approved: boolean) => void;
  // Wave 3: HR, Trainer LMS & Field Supervisor
  addCandidate: (candidate: Candidate) => void;
  updateCandidate: (updated: Candidate) => void;
  autoClearAndHireEligibleCandidates: () => number;
  resolveHrActionItem: (actionId: string) => void;
  sendCredentialReminder: (watchItemId: string) => void;
  publishLmsCourse: (input: {
    id?: string;
    title: string;
    category: AgencyLmsCourse["category"];
    durationMinutes?: number;
    ceUnits?: number;
    description?: string;
    complianceLinked: boolean;
  }) => void;
  archiveLmsCourse: (courseId: string) => void;
  completeCaregiverCourse: (courseId: string) => void;
  submitFieldEvaluation: (payload: {
    visitId?: string;
    clientName: string;
    caregiverName: string;
    visitType?: string;
    isUnannounced?: boolean;
    flagCarePlanReview?: boolean;
    findings: { description: string; severity: "minor" | "moderate" | "urgent" }[];
  }) => void;
  resolveFieldFinding: (findingId: string, action: "followup" | "escalate") => void;
  // Wave 4: HIPAA Audit, Offline HMAC EVV, Care Plan Sync, Authorizations, Private-Pay & Unified Comms
  logAuditEvent: (input: {
    action: AgencyAuditAction;
    resourceType: AgencyAuditLogEntry["resourceType"];
    resourceId: string;
    summary: string;
    status?: "Success" | "Flagged";
  }) => void;
  updateVisitStatus: (visitId: string, status: AgencyShiftStatus) => void;
  queueOfflineEvvClock: (input: {
    visitId: string;
    actionType: "CLOCK_IN" | "CLOCK_OUT";
    method: "gps" | "ivr" | "fvv";
    gpsDistanceMeters: number;
    notes?: string;
    signatureCaptured?: boolean;
    mileage?: number;
  }) => Promise<OfflineEvvRecord | null>;
  syncOfflineEvvQueue: () => number;
  syncCarePlanToClientVisits: (input: {
    clientId: string;
    goals: string[];
    taskTitles: string[];
    medicationReminders: string[];
    signedBy?: string;
  }) => number;
  requestAuthorizationRenewal: (clientId: string) => void;
  createClientAuthorization: (input: {
    clientId: string;
    authNumber: string;
    additionalUnits: number;
    expiresInDays: number;
    serviceCode?: string;
  }) => void;
  processDraftInvoices: () => number;
  markInvoicePaid: (invoiceId: string) => void;
  sendConversationMessage: (input: {
    conversationId: string;
    content: string;
    channelMode: AgencyMessageChannel;
    isInternalNote: boolean;
  }) => void;
  createConversationThread: (input: {
    categoryId: AgencyConversationCategory;
    title: string;
    participantRole: string;
    initialMessage: string;
    channelMode: AgencyMessageChannel;
    linkedClientId?: string;
  }) => string;
  markConversationRead: (conversationId: string) => void;
  // Role 1: Partner Organization, Team & Two-Way Info Sync
  updatePartnerOrgProfile: (updates: Partial<PartnerOrganization>) => void;
  addPartnerTeamMember: (member: { name: string; email: string; role: string; phone?: string }) => void;
  updatePartnerTeamMemberRole: (memberId: string, role: string) => void;
  removePartnerTeamMember: (memberId: string) => void;
  respondToPartnerReferralInfo: (referralId: string, note: string, attachmentName?: string) => void;
  // Admin / Client & Caregiver Full CRUD (Synced Across All Portals)
  addClient: (input: AdminClientInput) => AgencyClient;
  updateClient: (clientId: string, updates: Partial<AgencyClient>) => void;
  deleteClient: (clientId: string) => void;
  addCaregiver: (input: AdminCaregiverInput) => AgencyCaregiver;
  updateCaregiver: (caregiverId: string, updates: Partial<AgencyCaregiver>) => void;
  deleteCaregiver: (caregiverId: string) => void;
  // Admin / Scenarios / Notifications
  executeBriefingAction: (actionType: BriefingActionItem["actionType"]) => void;
  simulateOutOfRadiusException: () => void;
  simulateUrgentHospitalReferral: () => void;
  simulateCaregiverFallIncident: () => void;
  simulateHrCandidateHire: () => void;
  simulateFieldFindingEscalation: () => void;
  markNotificationRead: (notifId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
  // Patient & Family Portal Actions
  submitPortalFeedback: (input: {
    clientId: string;
    rating: number;
    category: string;
    description: string;
    isComplaint: boolean;
    requestCallback: boolean;
    attachmentName?: string;
  }) => PortalFeedbackEntry;
  ratePortalVisit: (input: {
    visitId: string;
    rating: number;
    note: string;
  }) => void;
  signPortalDocument: (docId: string, signedBy: string) => void;
  uploadPortalDocument: (input: {
    clientId: string;
    name: string;
    type: PortalDocumentItem["type"];
    category: PortalDocumentItem["category"];
    fileSizeLabel: string;
  }) => PortalDocumentItem;
  confirmPortalVisit: (visitId: string) => void;
  signPortalVisitEvv: (visitId: string, signedBy: string) => void;
  requestPortalVisitChange: (input: {
    clientId: string;
    visitId?: string;
    requestType: PortalScheduleRequest["requestType"];
    preferredDate?: string;
    preferredTimeWindow?: string;
    reason: string;
  }) => void;
  logPortalMedicationAction: (input: {
    visitId: string;
    medId: string;
    action: "took" | "declined" | "refill_requested";
    note?: string;
  }) => void;
  reportPatientConcern: (input: {
    clientId: string;
    clientName: string;
    whatChanged: string;
    urgency: "urgent_question" | "condition_change";
  }) => void;
  togglePortalTodo: (todoId: string) => void;
  addPortalPaymentMethod: (input: {
    brand: PortalPaymentMethod["brand"];
    last4: string;
    expiry: string;
    cardholderName: string;
  }) => void;
  setDefaultPaymentMethod: (methodId: string) => void;
  updatePortalPreferences: (updates: Partial<PortalUserPreferences>) => void;
  invitePortalFamilyMember: (input: {
    clientId: string;
    name: string;
    relationship: string;
    email: string;
    accessLevel: PortalFamilyMemberAccess["accessLevel"];
  }) => void;
  updatePortalFamilyAccess: (
    memberId: string,
    accessLevel: PortalFamilyMemberAccess["accessLevel"]
  ) => void;
  removePortalFamilyMember: (memberId: string) => void;
  submitCoppaPrivacyRequest: (input: {
    clientId: string;
    requestType: "export" | "expungement";
    reason?: string;
  }) => void;
  // Caregiver Portal Live Sync Actions
  saveCaregiverAvailability: (availability: Record<string, boolean>) => void;
  submitCaregiverTimeOff: (input: {
    caregiverId: string;
    startDate: string;
    endDate: string;
    reason: string;
  }) => CaregiverTimeOffEntry;
  updateCaregiverSettings: (
    updates: Partial<CaregiverPreferences> & {
      name?: string;
      roleTitle?: string;
      caregiverId?: string;
    }
  ) => void;
  saveVisitVitals: (
    visitId: string,
    vitals: { bp?: string; hr?: string; temp?: string; pain?: string }
  ) => void;
  reportCaregiverConditionChange: (input: {
    clientId: string;
    clientName: string;
    whatChanged: string;
    type: "condition_change" | "urgent_question";
  }) => void;
  uploadCaregiverComplianceDoc: (caregiverId: string, docName: string) => void;
  // Scheduler & Cross-Role Dispatch Sync Actions
  updateVisitSchedule: (input: {
    visitId: string;
    visitDate?: string;
    visitDateLabel?: string;
    scheduledStart?: string;
    scheduledEnd?: string;
    caregiverId?: string | null;
    status?: AgencyShiftStatus;
    dispatchInstructions?: string;
  }) => void;
  reviewPortalScheduleRequest: (
    requestId: string,
    decision: "Approved" | "Declined" | "Reviewed",
    reviewerNote?: string
  ) => void;
  reviewCaregiverTimeOff: (
    timeOffId: string,
    decision: "Approved" | "Denied",
    reviewerNote?: string
  ) => void;
  toggleRecurringPatternPause: (clientId: string) => void;
  updateSchedulerSettings: (updates: Partial<SchedulerSettingsConfig>) => void;
  // Intake Coordinator (WellSky & AxisCare Parity) Actions
  claimInboundReferral: (referralId: string) => void;
  verifyReferralEligibilityAndAuth: (input: {
    referralId: string;
    payer: string;
    authNumber?: string;
    authorizedHours?: number;
    verified: boolean;
  }) => void;
  updateReferralDocumentStatus: (input: {
    referralId: string;
    docName: string;
    action: "efax_hospital" | "sms_family" | "verify_upload";
  }) => void;
  reassignSupervisoryRn: (visitId: string, rnName: string) => void;
  mergeDuplicateReferral: (referralId: string) => void;
  updateIntakeSettings: (updates: Partial<IntakeSettingsConfig>) => void;
  // HR Operations, Retention & Credential Compliance Actions
  updateCaregiverHrStatus: (input: {
    caregiverId: string;
    newStatus: "Active" | "Onboarding" | "Leave of Absence" | "Terminated";
    reasonCode: string;
    effectiveDate: string;
    exitInterview?: {
      wouldRehire: boolean;
      primaryReason: string;
      exitNotes: string;
    };
  }) => void;
  verifyAndRenewCredential: (watchItemId: string, newExpiryDate?: string) => void;
  updateHrSettings: (updates: Partial<HrSettingsConfig>) => void;
  // Billing & Revenue Cycle (WellSky / AxisCare Parity) Actions
  postPatientResponsibilityInvoice: (input: {
    claimId: string;
    amount: number;
    note?: string;
  }) => AgencyPrivatePayInvoice | null;
  updateBillingSettings: (updates: Partial<BillingSettingsConfig>) => void;
  // Field Supervisor Sync Actions
  logFieldCoachingNote: (caregiverId: string, note: string) => FieldCoachingNoteEntry | null;
  updateFieldSupervisorSettings: (updates: Partial<FieldSupervisorSettingsConfig>) => void;
}

const AgencyStoreContext = createContext<AgencyStoreContextValue | null>(null);

export function AgencyStoreProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const [state, setState] = useState<AgencyStoreState>(buildInitialAgencyStoreState);
  const [isHydrated, setIsHydrated] = useState(false);

  const actorName = currentUser?.name ?? "System Operator";
  const actorRole = currentUser?.role ?? "ADMIN";

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(AGENCY_STORE_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<AgencyStoreState>;
          const fallback = buildInitialAgencyStoreState();
          if (parsed && Array.isArray(parsed.visits) && Array.isArray(parsed.claims)) {
            setState({
              ...fallback,
              ...parsed,
              referrals: Array.isArray(parsed.referrals) ? parsed.referrals : fallback.referrals,
              clinicalEscalations: Array.isArray(parsed.clinicalEscalations)
                ? parsed.clinicalEscalations
                : fallback.clinicalEscalations,
              carePlanReviews: Array.isArray(parsed.carePlanReviews)
                ? parsed.carePlanReviews
                : fallback.carePlanReviews,
              supervisoryVisits: Array.isArray(parsed.supervisoryVisits)
                ? parsed.supervisoryVisits
                : fallback.supervisoryVisits,
              incidents: Array.isArray(parsed.incidents) ? parsed.incidents : fallback.incidents,
              stateDeadlines: Array.isArray(parsed.stateDeadlines)
                ? parsed.stateDeadlines
                : fallback.stateDeadlines,
              verificationQueue: Array.isArray(parsed.verificationQueue)
                ? parsed.verificationQueue
                : fallback.verificationQueue,
              candidates: Array.isArray(parsed.candidates)
                ? parsed.candidates
                : fallback.candidates,
              hrActionQueue: Array.isArray(parsed.hrActionQueue)
                ? parsed.hrActionQueue
                : fallback.hrActionQueue,
              credentialWatchlist: Array.isArray(parsed.credentialWatchlist)
                ? parsed.credentialWatchlist
                : fallback.credentialWatchlist,
              lmsCourses: Array.isArray(parsed.lmsCourses)
                ? parsed.lmsCourses
                : fallback.lmsCourses,
              fieldFindings: Array.isArray(parsed.fieldFindings)
                ? parsed.fieldFindings
                : fallback.fieldFindings,
              auditLogs: Array.isArray(parsed.auditLogs)
                ? parsed.auditLogs
                : fallback.auditLogs,
              offlineEvvQueue:
                Array.isArray(parsed.offlineEvvQueue) && parsed.offlineEvvQueue.length > 0
                  ? parsed.offlineEvvQueue
                  : loadPersistedOfflineEvvQueue(),
              invoices: Array.isArray(parsed.invoices)
                ? parsed.invoices
                : fallback.invoices,
              conversations: Array.isArray(parsed.conversations)
                ? parsed.conversations
                : fallback.conversations,
              partnerOrg: parsed.partnerOrg ? parsed.partnerOrg : fallback.partnerOrg,
              partnerTeamMembers: Array.isArray(parsed.partnerTeamMembers)
                ? parsed.partnerTeamMembers
                : fallback.partnerTeamMembers,
              portalDocuments: Array.isArray(parsed.portalDocuments)
                ? parsed.portalDocuments
                : fallback.portalDocuments,
              portalFeedback: Array.isArray(parsed.portalFeedback)
                ? parsed.portalFeedback
                : fallback.portalFeedback,
              portalVisitFeedback:
                parsed.portalVisitFeedback && typeof parsed.portalVisitFeedback === "object"
                  ? parsed.portalVisitFeedback
                  : fallback.portalVisitFeedback,
              portalPaymentMethods: Array.isArray(parsed.portalPaymentMethods)
                ? parsed.portalPaymentMethods
                : fallback.portalPaymentMethods,
              portalTodos: Array.isArray(parsed.portalTodos)
                ? parsed.portalTodos
                : fallback.portalTodos,
              portalFamilyMembers: Array.isArray(parsed.portalFamilyMembers)
                ? parsed.portalFamilyMembers
                : fallback.portalFamilyMembers,
              portalScheduleRequests: Array.isArray(parsed.portalScheduleRequests)
                ? parsed.portalScheduleRequests
                : fallback.portalScheduleRequests,
              portalPreferences: parsed.portalPreferences
                ? { ...fallback.portalPreferences, ...parsed.portalPreferences }
                : fallback.portalPreferences,
              caregiverAvailability:
                parsed.caregiverAvailability &&
                typeof parsed.caregiverAvailability === "object"
                  ? parsed.caregiverAvailability
                  : fallback.caregiverAvailability,
              caregiverTimeOff: Array.isArray(parsed.caregiverTimeOff)
                ? parsed.caregiverTimeOff
                : fallback.caregiverTimeOff,
              caregiverPreferences: parsed.caregiverPreferences
                ? { ...fallback.caregiverPreferences, ...parsed.caregiverPreferences }
                : fallback.caregiverPreferences,
              caregiverPayStubs: Array.isArray(parsed.caregiverPayStubs)
                ? parsed.caregiverPayStubs
                : fallback.caregiverPayStubs,
              clinicalSettings: parsed.clinicalSettings
                ? { ...fallback.clinicalSettings, ...parsed.clinicalSettings }
                : fallback.clinicalSettings,
              qaAudits: Array.isArray(parsed.qaAudits) ? parsed.qaAudits : fallback.qaAudits,
              qaFindings: Array.isArray(parsed.qaFindings)
                ? parsed.qaFindings
                : fallback.qaFindings,
              schedulerSettings: parsed.schedulerSettings
                ? { ...fallback.schedulerSettings, ...parsed.schedulerSettings }
                : fallback.schedulerSettings,
              pausedRecurringClientIds: Array.isArray(parsed.pausedRecurringClientIds)
                ? parsed.pausedRecurringClientIds
                : fallback.pausedRecurringClientIds,
              intakeSettings: parsed.intakeSettings
                ? { ...fallback.intakeSettings, ...parsed.intakeSettings }
                : fallback.intakeSettings,
              hrSettings: parsed.hrSettings
                ? { ...fallback.hrSettings, ...parsed.hrSettings }
                : fallback.hrSettings,
              hrSeparations: Array.isArray(parsed.hrSeparations)
                ? parsed.hrSeparations
                : fallback.hrSeparations,
              billingSettings: parsed.billingSettings
                ? { ...fallback.billingSettings, ...parsed.billingSettings }
                : fallback.billingSettings,
              billingBatches: Array.isArray(parsed.billingBatches)
                ? parsed.billingBatches
                : fallback.billingBatches,
              billingEras: Array.isArray(parsed.billingEras)
                ? parsed.billingEras
                : fallback.billingEras,
              fieldSupervisorSettings: parsed.fieldSupervisorSettings
                ? { ...fallback.fieldSupervisorSettings, ...parsed.fieldSupervisorSettings }
                : fallback.fieldSupervisorSettings,
              fieldCoachingNotes: Array.isArray(parsed.fieldCoachingNotes)
                ? parsed.fieldCoachingNotes
                : fallback.fieldCoachingNotes,
            });
          }
        }
      } catch {
        // Fall back safely to initial seed data without logging PHI
      } finally {
        setIsHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const commitState = useCallback(
    (updater: (prev: AgencyStoreState) => AgencyStoreState) => {
      setState((prev) => {
        const next = {
          ...updater(prev),
          lastUpdatedAt: new Date().toISOString(),
        };
        try {
          localStorage.setItem(AGENCY_STORE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors cleanly
        }
        return next;
      });
    },
    []
  );

  const makeAuditEntry = useCallback(
    (
      action: AgencyAuditAction,
      resourceType: AgencyAuditLogEntry["resourceType"],
      resourceId: string,
      summary: string
    ): AgencyAuditLogEntry => ({
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      timestampUtc: new Date().toISOString(),
      actorName,
      actorRole,
      action,
      resourceType,
      resourceId,
      summary,
      status: "Success",
    }),
    [actorName, actorRole]
  );

  const getClientById = useCallback(
    (clientId: string) => state.clients.find((c) => c.id === clientId),
    [state.clients]
  );

  const getCaregiverById = useCallback(
    (caregiverId: string | null) =>
      caregiverId ? state.caregivers.find((cg) => cg.id === caregiverId) : undefined,
    [state.caregivers]
  );

  const getRankedCandidates = useCallback(
    (visitId: string): RankedCaregiverCandidate[] => {
      const visit = state.visits.find((v) => v.id === visitId);
      if (!visit) return [];
      const client = state.clients.find((c) => c.id === visit.clientId);
      return rankCaregiversForShift(visit, client, state.caregivers, {
        maxTravelRadius: Number(state.schedulerSettings.maxTravelRadius) || 10,
        overtimeWarningHours: Number(state.schedulerSettings.overtimeWarning) || 38,
        rankingWeight: state.schedulerSettings.rankingWeight,
        skillWeight: state.schedulerSettings.skillWeight,
      });
    },
    [state.visits, state.clients, state.caregivers, state.schedulerSettings]
  );

  const createShift = useCallback(
    (input: CreateShiftInput): AgencyShiftVisit | null => {
      const client = state.clients.find((c) => c.id === input.clientId);
      if (!client) return null;
      const newId = `sh-${Date.now()}`;
      const newEvvId = `EVV-2026-${Math.floor(100 + Math.random() * 899)}`;
      const isAssigned = Boolean(input.caregiverId);

      const visitDate = input.visitDate || "2026-07-22";
      const visitDateLabel =
        input.visitDateLabel || (visitDate === "2026-07-22" ? "Today" : visitDate);

      const created: AgencyShiftVisit = {
        id: newId,
        evvId: newEvvId,
        shiftNumber: `SH-${Math.floor(500 + Math.random() * 499)}`,
        clientId: client.id,
        caregiverId: input.caregiverId,
        region: input.region || "Springfield North",
        visitDate,
        visitDateLabel,
        scheduledStart: input.scheduledStart,
        scheduledEnd: input.scheduledEnd,
        scheduledHours: input.scheduledHours,
        requiredSkills: input.requiredSkills,
        status: isAssigned ? "Scheduled" : "Unfilled",
        clockInTime: null,
        clockOutTime: null,
        evvMethod: "GPS",
        evvCompliance: isAssigned ? "Verified" : "Exception",
        exceptionCategory: isAssigned ? "None" : "Missed Call",
        exceptionDetail: isAssigned
          ? "Assigned shift ready for clock-in."
          : "New open shift awaiting caregiver assignment.",
        visitNotes: input.visitNotes?.trim() || undefined,
        gpsDistanceMeters: 15,
        timeVarianceMinutes: 0,
        geofenceThresholdMeters: 100,
        tasks: [
          { id: `t-${Date.now()}-1`, category: "Personal Care", title: "Assist with daily hygiene & comfort", completed: false },
          { id: `t-${Date.now()}-2`, category: "Mobility", title: "Safe transfer & ambulation check", completed: false },
          { id: `t-${Date.now()}-3`, category: "Health Monitoring", title: "Medication & hydration reminder", completed: false },
        ],
        medications: [],
        billingStatus: isAssigned ? "Pending Review" : "Hold",
        auditHistory: [
          createAuditEvent({
            actorName,
            actorRole,
            actionType: "EVV_CAPTURE",
            summary: `Shift ${newEvvId} created (${isAssigned ? "Assigned" : "Unfilled"}).`,
          }),
        ],
      };

      commitState((prev) => ({
        ...prev,
        visits: [created, ...prev.visits],
        caregivers: input.caregiverId
          ? prev.caregivers.map((c) =>
              c.id === input.caregiverId
                ? { ...c, weeklyHoursScheduled: c.weeklyHoursScheduled + input.scheduledHours }
                : c
            )
          : prev.caregivers,
      }));
      return created;
    },
    [actorName, actorRole, commitState, state.clients]
  );

  const assignShift = useCallback(
    (visitId: string, caregiverId: string) => {
      const cg = state.caregivers.find((c) => c.id === caregiverId);
      if (!cg) return;

      commitState((prev) => {
        const targetVisit = prev.visits.find((v) => v.id === visitId);
        const client = targetVisit
          ? prev.clients.find((c) => c.id === targetVisit.clientId)
          : undefined;

        const nextVisits = prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          return {
            ...v,
            caregiverId: cg.id,
            status: "Scheduled" as const,
            evvCompliance: "Verified" as const,
            exceptionCategory: "None" as const,
            exceptionDetail: `Assigned to ${cg.name}; ready for EVV clock-in.`,
            billingStatus: "Pending Review" as const,
            billingHoldReason: undefined,
            backfillOffers: v.backfillOffers?.map((o) => ({
              ...o,
              offerStatus:
                o.caregiverId === cg.id ? ("Accepted" as const) : ("Declined" as const),
            })),
            auditHistory: [
              createAuditEvent({
                actorName,
                actorRole,
                actionType: "RESOLUTION_SAVED",
                summary: `Assigned shift to ${cg.name}.`,
                previousValue: v.status,
                newValue: "Scheduled",
              }),
              ...v.auditHistory,
            ],
          };
        });

        const previousCgId = targetVisit?.caregiverId;
        const nextCaregivers = prev.caregivers.map((c) => {
          if (!targetVisit || previousCgId === cg.id) return c;
          if (c.id === cg.id) {
            return {
              ...c,
              weeklyHoursScheduled: c.weeklyHoursScheduled + targetVisit.scheduledHours,
            };
          }
          if (previousCgId && c.id === previousCgId) {
            return {
              ...c,
              weeklyHoursScheduled: Math.max(0, c.weeklyHoursScheduled - targetVisit.scheduledHours),
            };
          }
          return c;
        });

        const newNotif: AgencyNotification = {
          id: `notif-${Date.now()}`,
          type: "success",
          title: "Shift Assigned",
          description: `${cg.name} assigned to ${client?.name ?? "client"} (${targetVisit?.scheduledStart ?? ""}).`,
          timeLabel: "Just now",
          route: "/caregiver",
          read: false,
        };

        return {
          ...prev,
          visits: nextVisits,
          caregivers: nextCaregivers,
          notifications: [newNotif, ...prev.notifications],
        };
      });
    },
    [actorName, actorRole, commitState, state.caregivers]
  );

  const autoAssignBestCaregiver = useCallback(
    (visitId: string): boolean => {
      const ranked = getRankedCandidates(visitId);
      const best = ranked.find((r) => r.caregiver.complianceValid);
      if (!best) return false;
      assignShift(visitId, best.caregiver.id);
      return true;
    },
    [assignShift, getRankedCandidates]
  );

  const autoFillAllUnfilled = useCallback((): number => {
    const openVisits = state.visits.filter(
      (v) => v.status === "Unfilled" || v.status === "Call-Off"
    );
    let filled = 0;
    openVisits.forEach((v) => {
      const ranked = rankCaregiversForShift(
        v,
        state.clients.find((c) => c.id === v.clientId),
        state.caregivers
      );
      const best = ranked.find((r) => r.caregiver.complianceValid);
      if (best) {
        assignShift(v.id, best.caregiver.id);
        filled += 1;
      }
    });
    return filled;
  }, [assignShift, state.caregivers, state.clients, state.visits]);

  const triggerCallOff = useCallback(
    (visitId: string, reason: string) => {
      commitState((prev) => {
        const target = prev.visits.find((v) => v.id === visitId);
        if (!target) return prev;
        const previousCg = prev.caregivers.find((c) => c.id === target.caregiverId);
        const client = prev.clients.find((c) => c.id === target.clientId);
        const candidates = rankCaregiversForShift(
          target,
          client,
          prev.caregivers.filter((c) => c.id !== target.caregiverId)
        ).slice(0, 3);

        const nextVisits = prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          return {
            ...v,
            caregiverId: null,
            status: "Call-Off" as const,
            callOffReason: reason,
            calledOffByName: previousCg?.name ?? "Assigned Caregiver",
            calledOffAt: "Just now",
            evvCompliance: "Exception" as const,
            exceptionCategory: "Missed In" as const,
            exceptionDetail: `Caregiver call-off (${reason}). Top-${candidates.length} backfill offers sent.`,
            billingStatus: "Hold" as const,
            billingHoldReason: "Caregiver call-off — backfill pending",
            backfillOffers: candidates.map((c) => ({
              caregiverId: c.caregiver.id,
              caregiverName: c.caregiver.name,
              matchScore: c.matchScore,
              distanceMiles: c.caregiver.distanceMiles,
              overtimeRisk: c.overtimeRisk,
              offerStatus: "Pending" as const,
            })),
            auditHistory: [
              createAuditEvent({
                actorName,
                actorRole,
                actionType: "EXCEPTION_DETECTED",
                summary: `Call-off triggered (${reason}). Dispatched automated backfill offers to ${candidates.length} candidates.`,
                previousValue: "Scheduled",
                newValue: "Call-Off",
              }),
              ...v.auditHistory,
            ],
          };
        });

        const notif: AgencyNotification = {
          id: `notif-${Date.now()}`,
          type: "alert",
          title: "Urgent Call-Off — Auto-Backfill Sent",
          description: `${previousCg?.name ?? "Caregiver"} called off for ${client?.name ?? "client"}. ${candidates.length} replacement offers sent.`,
          timeLabel: "Just now",
          route: "/scheduler",
          read: false,
        };

        return {
          ...prev,
          visits: nextVisits,
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const acceptBackfillOffer = useCallback(
    (visitId: string, caregiverId: string) => {
      assignShift(visitId, caregiverId);
    },
    [assignShift]
  );

  const clockInVisit = useCallback(
    (
      visitId: string,
      method: "gps" | "ivr" | "fvv" | "manual",
      gpsDistanceMeters: number,
      reason?: string,
      syncedOffline?: boolean
    ) => {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const evvMethod: EVVMethod = normalizeEvvMethod(method);

      commitState((prev) => {
        const nextVisits = prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          const isGeoAlert =
            evvMethod === "GPS" && gpsDistanceMeters > v.geofenceThresholdMeters;
          return {
            ...v,
            status: "In Progress" as const,
            clockInTime: nowTime,
            evvMethod,
            gpsDistanceMeters,
            syncedOffline: Boolean(syncedOffline),
            evvCompliance: isGeoAlert ? ("Exception" as const) : ("Verified" as const),
            exceptionCategory: isGeoAlert ? ("Location Mismatch" as const) : ("None" as const),
            exceptionDetail: isGeoAlert
              ? `Clock-in captured ${gpsDistanceMeters}m from home (limit ${v.geofenceThresholdMeters}m). ${reason ?? ""}`.trim()
              : `Clocked in via ${evvMethod} (${gpsDistanceMeters}m).`,
            auditHistory: [
              createAuditEvent({
                actorName,
                actorRole,
                actionType: "EVV_CAPTURE",
                summary: `Clock-in at ${nowTime} via ${evvMethod} (${gpsDistanceMeters}m)${syncedOffline ? " [Offline Cached]" : ""}.`,
                previousValue: v.status,
                newValue: "In Progress",
              }),
              ...v.auditHistory,
            ],
          };
        });
        return { ...prev, visits: nextVisits };
      });
    },
    [actorName, actorRole, commitState]
  );

  const toggleVisitTask = useCallback(
    (visitId: string, taskId: string) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          return {
            ...v,
            tasks: v.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    completed: !t.completed,
                    completedAt: !t.completed
                      ? new Date().toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : undefined,
                    skipped: false,
                  }
                : t
            ),
          };
        }),
      }));
    },
    [commitState]
  );

  const skipVisitTask = useCallback(
    (visitId: string, taskId: string, reason: string) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          return {
            ...v,
            tasks: v.tasks.map((t) =>
              t.id === taskId
                ? { ...t, completed: false, skipped: true, skipReason: reason }
                : t
            ),
          };
        }),
      }));
    },
    [commitState]
  );

  const logVisitMedication = useCallback(
    (
      visitId: string,
      medId: string,
      status: "pending" | "reminded" | "took" | "declined"
    ) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          return {
            ...v,
            medications: v.medications.map((m) =>
              m.id === medId
                ? { ...m, status, loggedAt: new Date().toLocaleTimeString() }
                : m
            ),
          };
        }),
      }));
    },
    [commitState]
  );

  const applyVoiceNoteToVisit = useCallback(
    (visitId: string, presetKey: keyof typeof VOICE_NOTE_PRESETS) => {
      const parsed = parseVoiceNoteToCharting(presetKey);
      if (!parsed) return;
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          const updatedTasks = v.tasks.map((t) => {
            const matched = parsed.taskKeywordsToComplete.some((kw) =>
              t.title.toLowerCase().includes(kw) || t.category.toLowerCase().includes(kw)
            );
            return matched && !t.completed
              ? { ...t, completed: true, completedAt: nowTime, skipped: false }
              : t;
          });
          return {
            ...v,
            tasks: updatedTasks,
            vitals: parsed.vitals,
            visitNotes: v.visitNotes
              ? `${v.visitNotes}\n${parsed.formattedNote}`
              : parsed.formattedNote,
          };
        }),
      }));
    },
    [commitState]
  );

  const clockOutVisit = useCallback(
    (
      visitId: string,
      payload: {
        notes: string;
        signatureCaptured: boolean;
        unableToSignReason?: string;
        mileage?: number;
        vitals?: {
          bp?: string;
          hr?: string;
          temp?: string;
          pain?: string;
        };
        photoCount?: number;
        hasSensitivePhotos?: boolean;
      }
    ) => {
      const nowTime = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      commitState((prev) => {
        const target = prev.visits.find((v) => v.id === visitId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.clientId);

        const prepared: AgencyShiftVisit = {
          ...target,
          clockInTime: target.clockInTime ?? target.scheduledStart,
          clockOutTime: nowTime,
          visitNotes: payload.notes,
          signatureCaptured: payload.signatureCaptured,
          unableToSignReason: payload.unableToSignReason,
          mileageRecorded: payload.mileage,
          vitals: payload.vitals
            ? { ...target.vitals, ...payload.vitals }
            : target.vitals,
          photoCount: payload.photoCount ?? target.photoCount,
          hasSensitivePhotos: payload.hasSensitivePhotos ?? target.hasSensitivePhotos,
        };

        const evalResult = evaluateVisitCompletion(
          prepared,
          client,
          actorName,
          actorRole
        );

        const newClaimId = target.claimId ?? `CLM-${Math.floor(10300 + Math.random() * 699)}`;
        const claimAmount = Math.round(
          prepared.scheduledHours * (client?.hourlyBillRate ?? 38)
        );

        const newClaim: AgencyClaim = {
          id: newClaimId,
          visitId: prepared.id,
          patientId: client?.id ?? prepared.clientId,
          patientName: client?.name ?? "Client",
          payer: client?.payer ?? "Medicaid",
          amount: claimAmount,
          status: "Draft",
          scrubStatus: evalResult.shouldCreateCleanClaim ? "Passed" : "Blocked",
          scrubIssues: evalResult.scrubIssues,
          serviceCode: client?.serviceCode ?? "T1019",
          authNumber: client?.authNumber ?? "AUTH-PENDING",
          date: "Today",
          age: "",
        };

        const finalVisit: AgencyShiftVisit = {
          ...evalResult.updatedVisit,
          claimId: newClaimId,
        };

        const existingClaimIndex = prev.claims.findIndex((c) => c.id === newClaimId);
        const nextClaims =
          existingClaimIndex >= 0
            ? prev.claims.map((c, idx) => (idx === existingClaimIndex ? newClaim : c))
            : [newClaim, ...prev.claims];

        const nextClients = prev.clients.map((c) =>
          c.id === client?.id && evalResult.unitsDeducted > 0
            ? {
                ...c,
                authorizedUnitsRemaining: Math.max(
                  0,
                  c.authorizedUnitsRemaining - evalResult.unitsDeducted
                ),
              }
            : c
        );

        const notif: AgencyNotification = evalResult.shouldCreateCleanClaim
          ? {
              id: `notif-${Date.now()}`,
              type: "success",
              title: "Visit Auto-Scrubbed & Claim Ready",
              description: `${client?.name ?? "Visit"} verified via EVV (${finalVisit.gpsDistanceMeters}m). Draft claim ${newClaimId} ($${claimAmount}) cleared.`,
              timeLabel: "Just now",
              route: "/billing/workspace",
              read: false,
            }
          : {
              id: `notif-${Date.now()}`,
              type: "alert",
              title: "EVV Exception — Billing Placed on Hold",
              description: `${finalVisit.evvId} (${client?.name ?? "Visit"}) flagged for ${finalVisit.exceptionCategory}.`,
              timeLabel: "Just now",
              route: "/evv-monitoring",
              read: false,
            };

        const clockOutAudit: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          timestampUtc: new Date().toISOString(),
          actorName,
          actorRole,
          action: "UPDATE",
          resourceType: "Visit",
          resourceId: finalVisit.evvId,
          summary: `Visit clocked out (${finalVisit.evvCompliance}); claim ${newClaimId} scrub=${newClaim.scrubStatus}`,
          status: evalResult.shouldCreateCleanClaim ? "Success" : "Flagged",
        };

        const shouldCreatePrivateInvoice = client?.payer === "Private Pay" && evalResult.shouldCreateCleanClaim;
        const nextInvoices = shouldCreatePrivateInvoice
          ? [
              {
                id: `INV-${new Date().getFullYear()}-${Math.floor(1100 + Math.random() * 8899)}`,
                clientId: client.id,
                clientName: client.name,
                visitIds: [finalVisit.id],
                visitCount: 1,
                totalHours: finalVisit.scheduledHours,
                amount: claimAmount,
                status: "Draft" as const,
                scheduledDateLabel: "Today, 5:00 PM",
                createdAtIso: new Date().toISOString(),
              },
              ...prev.invoices,
            ]
          : prev.invoices;

        const vitalEval = prev.clinicalSettings.enableCriticalAlerts
          ? isVitalAbnormal(payload.vitals, prev.clinicalSettings)
          : { abnormal: false, reasons: [] };

        const vitalEscalations =
          vitalEval.abnormal && client
            ? [
                {
                  id: `esc-vital-${Date.now()}`,
                  clientName: client.name,
                  clientId: client.id,
                  reporter: actorName,
                  reporterRole: "Caregiver (EVV Vitals)",
                  whatChanged: `Critical vitals logged at clock-out: ${vitalEval.reasons.join("; ")}.`,
                  timeReported: new Date().toISOString(),
                  type: "condition_change" as const,
                  status: "open" as const,
                },
                ...prev.clinicalEscalations,
              ]
            : prev.clinicalEscalations;

        const extraVitalNotif: AgencyNotification[] =
          vitalEval.abnormal && client
            ? [
                {
                  id: `notif-vital-${Date.now()}`,
                  type: "alert",
                  title: `Critical Vitals Alert — ${client.name}`,
                  description: `${vitalEval.reasons.join("; ")} logged by ${actorName}.`,
                  timeLabel: "Just now",
                  route: "/clinical",
                  read: false,
                },
              ]
            : [];

        return {
          ...prev,
          visits: prev.visits.map((v) => (v.id === visitId ? finalVisit : v)),
          claims: nextClaims,
          clients: nextClients,
          invoices: nextInvoices,
          clinicalEscalations: vitalEscalations,
          auditLogs: [clockOutAudit, ...prev.auditLogs].slice(0, 150),
          notifications: [...extraVitalNotif, notif, ...prev.notifications],
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const resolveEvvException = useCallback(
    (payload: ResolveVisitPayload) => {
      commitState((prev) => {
        const target = prev.visits.find(
          (v) => v.id === payload.visitId || v.evvId === payload.visitId
        );
        if (!target) return prev;

        const client = prev.clients.find((c) => c.id === target.clientId);
        const auditEvent = createAuditEvent({
          actorName,
          actorRole,
          actionType: "RESOLUTION_SAVED",
          reasonCode: payload.reasonCode,
          summary: `Exception resolved (${payload.reasonCode}): ${payload.notes} [Ref: ${payload.attestationRef}]`,
          previousValue: target.evvCompliance,
          newValue: "Resolved / Cleared",
        });

        const updatedVisit: AgencyShiftVisit = {
          ...target,
          status: target.status === "Incomplete" ? "Completed" : target.status,
          clockInTime: target.clockInTime ?? target.scheduledStart,
          clockOutTime: target.clockOutTime ?? target.scheduledEnd,
          evvCompliance: "Resolved",
          exceptionDetail: `Resolved (${payload.reasonCode}): ${payload.notes}`,
          billingStatus: "Cleared",
          billingHoldReason: undefined,
          auditHistory: [auditEvent, ...target.auditHistory],
        };

        const nextClaims = prev.claims.map((c) =>
          c.visitId === target.id || c.id === target.claimId
            ? {
                ...c,
                scrubStatus: "Passed" as const,
                scrubIssues: [],
              }
            : c
        );

        const notif: AgencyNotification = {
          id: `notif-${Date.now()}`,
          type: "success",
          title: "EVV Exception Resolved — Billing Released",
          description: `${target.evvId} (${client?.name ?? "Visit"}) cleared for billing.`,
          timeLabel: "Just now",
          route: "/billing/workspace",
          read: false,
        };

        return {
          ...prev,
          visits: prev.visits.map((v) => (v.id === target.id ? updatedVisit : v)),
          claims: nextClaims,
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const autoResolveMinorEvv = useCallback((): number => {
    const exceptions = state.visits.filter(
      (v) => v.evvCompliance === "Exception" && v.status === "Completed"
    );
    exceptions.forEach((v) => {
      resolveEvvException({
        visitId: v.id,
        reasonCode: "RC-04",
        notes: "Supervisor automated review — verified GPS drift within adjacent apartment boundary.",
        attestationRef: `AUTO-ATT-${Date.now().toString().slice(-4)}`,
      });
    });
    return exceptions.length;
  }, [resolveEvvException, state.visits]);

  const moveClaimStatus = useCallback(
    (claimId: string, status: AgencyClaimStatus) => {
      commitState((prev) => ({
        ...prev,
        claims: prev.claims.map((c) => {
          if (c.id !== claimId) return c;
          if (status === "Submitted" && c.scrubStatus === "Blocked") {
            return c;
          }
          return {
            ...c,
            status,
            age:
              status === "Submitted" || status === "Pending"
                ? `0d in ${status.toLowerCase()}`
                : "",
            date: status === "Submitted" || status === "Pending" ? "" : c.date || "Today",
          };
        }),
      }));
    },
    [commitState]
  );

  const releaseClearedClaimsBatch = useCallback((): number => {
    const eligible = state.claims.filter(
      (c) => c.status === "Draft" && c.scrubStatus === "Passed"
    );
    if (eligible.length === 0) return 0;

    commitState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.status === "Draft" && c.scrubStatus === "Passed"
          ? { ...c, status: "Submitted", age: "0d in submitted", date: "" }
          : c
      ),
      visits: prev.visits.map((v) =>
        eligible.some((e) => e.id === v.claimId)
          ? { ...v, billingStatus: "Billed" }
          : v
      ),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: "success",
          title: "837 Claims Batch Submitted",
          description: `${eligible.length} clean claim(s) submitted to clearinghouse.`,
          timeLabel: "Just now",
          route: "/billing/workspace",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    return eligible.length;
  }, [commitState, state.claims]);

  const generateAiAppealDraft = useCallback(
    (claimId: string): string => {
      const claim = state.claims.find((c) => c.id === claimId);
      if (!claim) return "";
      const linkedVisit = state.visits.find(
        (v) => v.id === claim.visitId || v.clientId === claim.patientId
      );
      const draft = draftClaimAppealLetter(claim, linkedVisit);
      commitState((prev) => ({
        ...prev,
        claims: prev.claims.map((c) =>
          c.id === claimId
            ? { ...c, appealDraft: draft, denialStatus: "Appealing" }
            : c
        ),
      }));
      return draft;
    },
    [commitState, state.claims, state.visits]
  );

  // =========================================================================
  // WAVE 2: PARTNER -> INTAKE -> CLINICAL -> QA COMPLIANCE -> WAVE 1 BRIDGE
  // =========================================================================

  const submitPartnerReferral = useCallback(
    (input: SubmitPartnerReferralInput): AgencyReferral => {
      const fullName = `${input.firstName.trim()} ${input.lastName.trim()}`.trim();
      const initials = `${input.firstName.trim().charAt(0)}${input.lastName.trim().charAt(0)}`.toUpperCase() || "PT";
      const id = `ref-${Date.now().toString().slice(-5)}`;
      const nowIso = new Date().toISOString();
      const orgName = input.partnerOrgName || "Mercy General Hospital";
      const submitter = input.submittingMember || "Dr. Sarah Jenkins";

      const newRef: AgencyReferral = {
        id,
        workflowType: "Referral",
        clientName: fullName,
        clientInitials: initials,
        dob: input.dob,
        phone: input.phone,
        source: input.isUrgent ? "Hospital Discharge" : "Hospital",
        sourceDetails: orgName,
        referringParty: `${submitter} (${orgName})`,
        partnerOrgName: orgName,
        serviceRequested: input.serviceRequested || "Post-op & ADL Care",
        intakeNotes: input.notes || "Submitted directly via B2B Referral Partner Portal.",
        dateReceived: nowIso,
        stage: "Referral Received",
        partnerStatus: "Received",
        urgency: input.isUrgent ? "High" : "Medium",
        dischargeDeadline: input.isUrgent
          ? new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString()
          : undefined,
        daysInStage: 0,
        assignedCoordinator: { name: "James Wilson" },
        serviceZoneStatus: "in-zone",
        serviceZoneName: "Springfield North",
        clinicalReviewStatus: "Pending",
        authorizationStatus: "Pending",
        documents: [
          {
            name: input.attachmentName || "Hospital Referral Packet",
            status: input.attachmentName ? "Uploaded" : "Missing",
          },
          { name: "Physician Orders", status: "Missing" },
        ],
        consents: [{ name: "HIPAA Consent", signed: false }],
        communications: [
          {
            id: `comm-${Date.now()}`,
            timestamp: nowIso,
            author: submitter,
            type: "note",
            content: `Partner referral submitted (${input.serviceRequested})${input.isUrgent ? " — URGENT 24-48h discharge." : "."}`,
          },
        ],
        insurance: { payer: "Medicare Part A & B", status: "Pending" },
      };
      newRef.triageScore = scoreReferralUrgency(newRef);

      commitState((prev) => ({
        ...prev,
        referrals: [newRef, ...prev.referrals],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: input.isUrgent ? "alert" : "info",
            title: input.isUrgent
              ? "Urgent Hospital Discharge Referral"
              : "New Partner Referral Received",
            description: `${orgName} referred ${fullName} (${newRef.serviceRequested}).`,
            timeLabel: "Just now",
            route: "/intake/referrals",
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      return newRef;
    },
    [commitState]
  );

  const createIntakeReferral = useCallback(
    (input: CreateIntakeReferralInput): AgencyReferral => {
      const parts = input.clientName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
          : input.clientName.slice(0, 2).toUpperCase() || "PT";
      const id = `ref-${Date.now().toString().slice(-5)}`;
      const nowIso = new Date().toISOString();

      const created: AgencyReferral = {
        id,
        workflowType: input.workflowType,
        clientName: input.clientName.trim(),
        clientInitials: initials,
        dob: input.dob,
        phone: input.phone,
        source: input.workflowType === "Referral" ? "Hospital" : "Online Form",
        sourceDetails: input.facilityName || "Direct Intake",
        referringParty: input.physicianName || input.facilityName,
        partnerOrgName: input.facilityName || "Direct Intake",
        serviceRequested: input.notes || "Home Care Services",
        intakeNotes: input.notes,
        npi: input.npi,
        dateReceived: nowIso,
        stage: "Referral Received",
        partnerStatus: "Received",
        urgency: input.urgency || "Medium",
        daysInStage: 0,
        assignedCoordinator: { name: actorName },
        serviceZoneStatus: "in-zone",
        serviceZoneName: input.city || "Springfield North",
        clinicalReviewStatus: "Pending",
        authorizationStatus: "Pending",
        documents: [{ name: "Intake Inquiry Form", status: "Verified" }],
        consents: [{ name: "HIPAA Consent", signed: false }],
        communications: [],
        insurance: {
          payer: input.payer || "Medicare Part A & B",
          status: "Pending",
        },
        demographics: {
          gender: input.gender,
          address: input.address,
          city: input.city,
          state: input.state,
          zip: input.zip,
          phone: input.phone,
          email: input.email,
        },
      };
      created.triageScore = scoreReferralUrgency(created);

      commitState((prev) => ({
        ...prev,
        referrals: [created, ...prev.referrals],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info",
            title: `New ${input.workflowType} Logged`,
            description: `${created.clientName} added to Intake pipeline.`,
            timeLabel: "Just now",
            route: "/intake/referrals",
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      return created;
    },
    [actorName, commitState]
  );

  const updateReferral = useCallback(
    (updated: AgencyReferral) => {
      const syncedPartnerStatus = mapStageToPartnerStatus(
        updated.stage,
        updated.partnerStatus
      );
      commitState((prev) => ({
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === updated.id
            ? {
                ...updated,
                partnerStatus: syncedPartnerStatus,
                triageScore: scoreReferralUrgency(updated),
              }
            : r
        ),
      }));
    },
    [commitState]
  );

  const autoTriagePendingReferrals = useCallback((): number => {
    const pending = state.referrals.filter(
      (r) => r.stage === "Referral Received" || r.stage === "Insurance Verification"
    );
    if (pending.length === 0) return 0;

    commitState((prev) => ({
      ...prev,
      referrals: prev.referrals.map((r) => {
        if (r.stage !== "Referral Received" && r.stage !== "Insurance Verification") {
          return r;
        }
        const check = runEligibilityCheck(r);
        const nextStage = check.verified ? "Clinical Review" : "Contact Attempted";
        return {
          ...r,
          stage: nextStage,
          daysInStage: 0,
          partnerStatus: mapStageToPartnerStatus(nextStage, r.partnerStatus),
          authorizationStatus: check.verified ? "Approved" : "Pending",
          insurance: {
            payer: check.payer,
            status: check.verified ? "Verified" : "Pending",
            authorizedHours: check.authorizedHours,
            verificationDate: new Date().toISOString(),
          },
          communications: [
            {
              id: `comm-ai-${Date.now()}-${r.id}`,
              timestamp: new Date().toISOString(),
              author: "AI Intake Triage",
              type: "note",
              content: check.summary,
            },
            ...r.communications,
          ],
        };
      }),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: "success",
          title: "Automated Referral Triage Complete",
          description: `Verified 270/271 eligibility & routed ${pending.length} referral(s) to Clinical Review.`,
          timeLabel: "Just now",
          route: "/intake/referrals",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    return pending.length;
  }, [commitState, state.referrals]);

  const scheduleReferralAssessment = useCallback(
    (referralId: string, rnName: string, scheduledDate?: string) => {
      const target = state.referrals.find((r) => r.id === referralId);
      if (!target) return;
      const dueIso =
        scheduledDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      commitState((prev) => ({
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === referralId
            ? {
                ...r,
                stage: "Initial Assessment Scheduled",
                partnerStatus: "Assessment Scheduled",
                daysInStage: 0,
                assessment: {
                  assignedAssessor: rnName,
                  scheduledDate: dueIso,
                  type: "Initial RN Assessment",
                  status: "Pending",
                },
              }
            : r
        ),
        supervisoryVisits: [
          {
            id: `sv-ref-${Date.now().toString().slice(-4)}`,
            clientName: target.clientName,
            clientId: target.id,
            assignedRn: rnName,
            dueDate: dueIso,
            visitType: "initial_30",
            status: "scheduled",
            location: target.demographics?.address || "Client Home",
          },
          ...prev.supervisoryVisits,
        ],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info",
            title: "Initial RN Assessment Scheduled",
            description: `${rnName} scheduled for ${target.clientName}. Partner portal updated.`,
            timeLabel: "Just now",
            route: "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState, state.referrals]
  );

  const admitReferralToActiveCare = useCallback(
    (referralId: string): AgencyClient | null => {
      const target = state.referrals.find((r) => r.id === referralId);
      if (!target) return null;

      const existingClient = state.clients.find(
        (c) =>
          c.id === target.admittedClientId ||
          c.name.toLowerCase() === target.clientName.toLowerCase()
      );

      const newClientId = existingClient?.id || `cl-${Date.now().toString().slice(-5)}`;
      const newClient: AgencyClient = existingClient || {
        id: newClientId,
        name: target.clientName,
        mrn: `MRN-${Math.floor(40000 + Math.random() * 59000)}`,
        address: target.demographics?.address || "520 Willow Creek Dr",
        cityStateZip: `${target.demographics?.city || "Springfield"}, ${target.demographics?.state || "IL"} ${target.demographics?.zip || "62704"}`,
        phone: target.phone || target.demographics?.phone || "(217) 555-0199",
        coords: { lat: 39.7832, lng: -89.6478 },
        medicaidIdMasked: `•••••${Math.floor(1000 + Math.random() * 8999)}`,
        payer: target.insurance?.payer?.includes("Medicaid")
          ? "Medicaid"
          : target.insurance?.payer?.includes("Commercial")
            ? "Commercial"
            : "Medicare",
        serviceCode: "T1019",
        serviceName: target.serviceRequested || "Personal Care & ADLs",
        hourlyBillRate: 42,
        authorizedUnitsRemaining: target.insurance?.authorizedHours || 24,
        authorizedUnitsTotal: Math.max(40, target.insurance?.authorizedHours || 40),
        authNumber: `AUTH-${Math.floor(10000 + Math.random() * 89999)}N`,
        authExpiresInDays: 30,
        fallRiskLevel: target.readmissionRisk === "High" ? "High" : "Medium",
      };

      const initialShiftId = `sh-adm-${Date.now().toString().slice(-5)}`;
      const initialShift: AgencyShiftVisit = {
        id: initialShiftId,
        evvId: `EVV-2026-${Math.floor(600 + Math.random() * 399)}`,
        shiftNumber: `SH-${Math.floor(600 + Math.random() * 399)}`,
        clientId: newClientId,
        caregiverId: null,
        region: target.serviceZoneName || "Springfield North",
        visitDate: "2026-07-22",
        visitDateLabel: "Today",
        scheduledStart: "03:00 PM",
        scheduledEnd: "07:00 PM",
        scheduledHours: 4,
        requiredSkills: ["CNA", "Personal Care"],
        status: "Unfilled",
        clockInTime: null,
        clockOutTime: null,
        evvMethod: "GPS",
        evvCompliance: "Exception",
        exceptionCategory: "Missed Call",
        exceptionDetail: "Newly admitted client — initial shift awaiting Smart Dispatch.",
        gpsDistanceMeters: 0,
        timeVarianceMinutes: 0,
        geofenceThresholdMeters: 100,
        tasks: [
          {
            id: `t-adm-${Date.now()}-1`,
            category: "Personal Care",
            title: "Start-of-care hygiene & home safety orientation",
            completed: false,
          },
          {
            id: `t-adm-${Date.now()}-2`,
            category: "Health Monitoring",
            title: "Baseline vitals & medication reconciliation check",
            completed: false,
          },
        ],
        medications: [],
        billingStatus: "Hold",
        billingHoldReason: "Unfilled shift — assign caregiver in Scheduler",
        auditHistory: [
          createAuditEvent({
            actorName,
            actorRole,
            actionType: "EVV_CAPTURE",
            summary: `Admitted from Intake referral ${target.id}; open start-of-care shift queued for Scheduler.`,
          }),
        ],
      };

      const carePlanReview: AgencyCarePlanReview = {
        id: `cp-adm-${Date.now().toString().slice(-4)}`,
        clientName: newClient.name,
        clientId: newClientId,
        dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        triggerReason: "initial_admission",
        status: "approaching",
        mdCoSignStatus: "Pending",
        mdName: target.referringParty || "Attending Physician, MD",
        linkedReferralId: target.id,
      };

      commitState((prev) => ({
        ...prev,
        clients: existingClient ? prev.clients : [newClient, ...prev.clients],
        visits: [initialShift, ...prev.visits],
        carePlanReviews: [carePlanReview, ...prev.carePlanReviews],
        referrals: prev.referrals.map((r) =>
          r.id === referralId
            ? {
                ...r,
                stage: "Admitted",
                partnerStatus: "Accepted as Client",
                admittedClientId: newClientId,
                clinicalReviewStatus: "Approved",
                authorizationStatus: "Approved",
                daysInStage: 0,
              }
            : r
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "Client Admitted — Shift Queued in Scheduler",
            description: `${newClient.name} admitted. Initial RN Care Plan queued & open shift created in Dispatch.`,
            timeLabel: "Just now",
            route: "/scheduler",
            read: false,
          },
          ...prev.notifications,
        ],
      }));

      return newClient;
    },
    [actorName, actorRole, commitState, state.clients, state.referrals]
  );

  const declineOrReferOutReferral = useCallback(
    (referralId: string, reason: string, partnerStatus: PartnerReferralStatus) => {
      commitState((prev) => ({
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === referralId
            ? {
                ...r,
                stage: "Converted",
                partnerStatus,
                intakeNotes: reason ? `${r.intakeNotes ?? ""} [Closed: ${reason}]`.trim() : r.intakeNotes,
              }
            : r
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info",
            title: `Referral Status Updated: ${partnerStatus}`,
            description: `Partner portal notified for referral ${referralId}.`,
            timeLabel: "Just now",
            route: "/partner/referrals",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState]
  );

  const acknowledgeEscalation = useCallback(
    (escalationId: string) => {
      commitState((prev) => ({
        ...prev,
        clinicalEscalations: prev.clinicalEscalations.filter((e) => e.id !== escalationId),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "Clinical Escalation Acknowledged",
            description: `RN Supervisor ${actorName} triaged escalation ${escalationId}.`,
            timeLabel: "Just now",
            route: "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Client",
            escalationId,
            `RN acknowledged clinical escalation ${escalationId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry]
  );

  const triageClinicalEscalation = useCallback(
    (input: {
      escalationId: string;
      status: "triaging" | "md_notified" | "resolved";
      sbarNote: string;
      actionTaken: string;
      scheduleSupVisit?: boolean;
    }) => {
      commitState((prev) => {
        const target = prev.clinicalEscalations.find((e) => e.id === input.escalationId);
        if (!target) return prev;
        const client = prev.clients.find((c) => c.id === target.clientId);

        const nextEscalations =
          input.status === "resolved"
            ? prev.clinicalEscalations.filter((e) => e.id !== input.escalationId)
            : prev.clinicalEscalations.map((e) =>
                e.id === input.escalationId
                  ? {
                      ...e,
                      status: input.status,
                      sbarNote: input.sbarNote,
                      actionTaken: input.actionTaken,
                      triagedBy: actorName,
                      triagedAt: new Date().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      }),
                    }
                  : e
              );

        const nextSupVisits = input.scheduleSupVisit
          ? [
              {
                id: `sv-triage-${Date.now()}`,
                clientName: target.clientName,
                clientId: target.clientId,
                assignedRn: actorName,
                dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
                visitType: "post_incident" as const,
                status: "scheduled" as const,
                location: client ? `Home (${client.address})` : "Client Home",
              },
              ...prev.supervisoryVisits,
            ]
          : prev.supervisoryVisits;

        return {
          ...prev,
          clinicalEscalations: nextEscalations,
          supervisoryVisits: nextSupVisits,
          notifications: [
            {
              id: `notif-triage-${Date.now()}`,
              type: input.status === "resolved" ? "success" : "info",
              title: `SBAR Triage Saved (${input.actionTaken})`,
              description: `${actorName} documented RN triage for ${target.clientName}.`,
              timeLabel: "Just now",
              route: "/clinical",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Client",
              target.clientId,
              `RN SBAR triage (${input.status}) action=${input.actionTaken}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const completeCarePlanReview = useCallback(
    (reviewId: string, signedBy?: string, poaSignedBy?: string) => {
      const review = state.carePlanReviews.find((c) => c.id === reviewId);
      const signer = signedBy || actorName;
      const nowIso = new Date().toISOString();
      commitState((prev) => ({
        ...prev,
        carePlanReviews: prev.carePlanReviews.map((c) =>
          c.id === reviewId
            ? {
                ...c,
                status: "completed" as const,
                signedBy: signer,
                signedAt: nowIso,
                poaSignedBy: poaSignedBy ?? c.poaSignedBy,
                poaSignedAt: poaSignedBy ? "Captured Today" : c.poaSignedAt,
                mdCoSignStatus: c.mdCoSignStatus ?? "Pending",
              }
            : c
        ),
        referrals: review?.linkedReferralId
          ? prev.referrals.map((r) =>
              r.id === review.linkedReferralId
                ? { ...r, clinicalReviewStatus: "Approved" }
                : r
            )
          : prev.referrals,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "RN Care Plan Signed Off",
            description: `${signer} signed off care plan review${review ? ` for ${review.clientName}` : ""}.`,
            timeLabel: "Just now",
            route: "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "CARE_PLAN_SYNC",
            "CarePlan",
            review?.clientId ?? reviewId,
            `RN signed off care plan review (${reviewId}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry, state.carePlanReviews]
  );

  const markCarePlanMdSigned = useCallback(
    (reviewId: string, mdName?: string) => {
      commitState((prev) => ({
        ...prev,
        carePlanReviews: prev.carePlanReviews.map((c) =>
          c.id === reviewId
            ? {
                ...c,
                mdCoSignStatus: "Signed" as const,
                mdName: mdName || c.mdName || "Primary Care Physician, MD",
                mdSignedAt: new Date().toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }),
              }
            : c
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "CarePlan",
            reviewId,
            `Recorded physician co-sign clearance on review ${reviewId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const completeSupervisoryVisit = useCallback(
    (
      visitId: string,
      payload?: { fieldNotes?: string; competencyScore?: number }
    ) => {
      commitState((prev) => {
        const target = prev.supervisoryVisits.find((sv) => sv.id === visitId);
        return {
          ...prev,
          supervisoryVisits: prev.supervisoryVisits.map((sv) =>
            sv.id === visitId
              ? {
                  ...sv,
                  status: "completed" as const,
                  assignedRn: sv.assignedRn === "Unassigned" ? actorName : sv.assignedRn,
                  fieldNotes: payload?.fieldNotes ?? "30/60-day RN supervisory evaluation completed cleanly.",
                  competencyScore: payload?.competencyScore ?? 96,
                  completedAt: new Date().toLocaleDateString("en-US"),
                }
              : sv
          ),
          notifications: target
            ? [
                {
                  id: `notif-sup-${Date.now()}`,
                  type: "success" as const,
                  title: "Supervisory Visit Completed",
                  description: `${actorName} verified supervisory visit for ${target.clientName}.`,
                  timeLabel: "Just now",
                  route: "/clinical/supervisory-visits",
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Compliance",
              target?.clientId ?? visitId,
              `Completed RN supervisory evaluation (${visitId}).`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const scheduleSupervisoryVisit = useCallback(
    (input: {
      visitId?: string;
      clientId: string;
      assignedRn: string;
      visitType: AgencySupervisoryVisit["visitType"];
      dueDate: string;
    }) => {
      commitState((prev) => {
        const client = prev.clients.find((c) => c.id === input.clientId);
        const existing = input.visitId
          ? prev.supervisoryVisits.find((sv) => sv.id === input.visitId)
          : undefined;
        const nextVisits = existing
          ? prev.supervisoryVisits.map((sv) =>
              sv.id === existing.id
                ? {
                    ...sv,
                    assignedRn: input.assignedRn,
                    dueDate: input.dueDate,
                    visitType: input.visitType,
                    status: "scheduled" as const,
                  }
                : sv
            )
          : [
              {
                id: `sv-${Date.now()}`,
                clientId: input.clientId,
                clientName: client?.name ?? "Client",
                assignedRn: input.assignedRn,
                dueDate: input.dueDate,
                visitType: input.visitType,
                status: "scheduled" as const,
                location: client ? `Home (${client.address})` : "Client Home",
              },
              ...prev.supervisoryVisits,
            ];

        return {
          ...prev,
          supervisoryVisits: nextVisits,
          auditLogs: [
            makeAuditEntry(
              "CREATE",
              "Compliance",
              input.clientId,
              `Scheduled ${input.visitType} RN supervisory visit due ${input.dueDate}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const coSignVisitNote = useCallback(
    (visitId: string, reviewNote?: string) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v.id === visitId
            ? {
                ...v,
                rnCoSignedBy: actorName,
                rnCoSignedAt: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
                rnReviewNote: reviewNote?.trim() || v.rnReviewNote,
              }
            : v
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            visitId,
            `RN Supervisor co-signed point-of-care visit documentation (${visitId}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry]
  );

  const updateClinicalSettings = useCallback(
    (updates: Partial<ClinicalSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        clinicalSettings: {
          ...prev.clinicalSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Compliance",
            "clinical-settings",
            "Updated Clinical Governance thresholds and supervision preferences."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const createQaAudit = useCallback(
    (input: {
      type: AgencyQaAudit["type"];
      subjectName: string;
      subjectType: "Patient" | "Caregiver";
      subjectId?: string;
      assignedSupervisor?: string;
      dueDate: string;
    }): AgencyQaAudit => {
      const created: AgencyQaAudit = {
        id: `AUD-${Math.floor(100 + Math.random() * 899)}`,
        type: input.type,
        subjectName: input.subjectName.trim() || "Agency Sample",
        subjectType: input.subjectType,
        subjectId: input.subjectId || `SUB-${Date.now()}`,
        assignedSupervisor: input.assignedSupervisor || actorName,
        dueDate: input.dueDate,
        status: "Scheduled",
        avatarUrl: "",
      };

      commitState((prev) => ({
        ...prev,
        qaAudits: [created, ...prev.qaAudits],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Compliance",
            created.id,
            `Scheduled ${created.type} (${created.id}) due ${created.dueDate}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));

      return created;
    },
    [actorName, commitState, makeAuditEntry]
  );

  const resolveQaFinding = useCallback(
    (findingId: string, status: AgencyQaFinding["status"], correctiveNote?: string) => {
      commitState((prev) => ({
        ...prev,
        qaFindings: prev.qaFindings.map((f) =>
          f.id === findingId
            ? {
                ...f,
                status,
                correctiveNote: correctiveNote?.trim() || f.correctiveNote,
              }
            : f
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Compliance",
            findingId,
            `Updated QA finding ${findingId} status -> ${status}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const reportIncident = useCallback(
    (input: ReportIncidentInput): string => {
      const bundle = buildIncidentAutomationBundle(input, actorName);
      commitState((prev) => ({
        ...prev,
        incidents: [bundle.incident, ...prev.incidents],
        clinicalEscalations: bundle.clinicalEscalation
          ? [bundle.clinicalEscalation, ...prev.clinicalEscalations]
          : prev.clinicalEscalations,
        carePlanReviews: bundle.carePlanReview
          ? [bundle.carePlanReview, ...prev.carePlanReviews]
          : prev.carePlanReviews,
        supervisoryVisits: bundle.supervisoryVisit
          ? [bundle.supervisoryVisit, ...prev.supervisoryVisits]
          : prev.supervisoryVisits,
        stateDeadlines: bundle.stateDeadline
          ? [bundle.stateDeadline, ...prev.stateDeadlines]
          : prev.stateDeadlines,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: bundle.incident.isRestricted ? "alert" : "warning",
            title: bundle.incident.isRestricted
              ? `RESTRICTED Incident Filed (${bundle.incident.type})`
              : `Incident Reported: ${bundle.incident.type}`,
            description: `${bundle.incident.id} routed to ${bundle.incident.isRestricted ? "QA Compliance & Clinical RN" : "Clinical RN"}${bundle.stateDeadline ? " with state deadline timer." : "."}`,
            timeLabel: "Just now",
            route: bundle.incident.isRestricted ? "/compliance" : "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
      return bundle.incident.id;
    },
    [actorName, commitState]
  );

  const resolveRestrictedIncident = useCallback(
    (incidentId: string, action: "acknowledge" | "resolve") => {
      commitState((prev) => ({
        ...prev,
        incidents: prev.incidents.map((inc) => {
          if (inc.id !== incidentId) return inc;
          if (action === "acknowledge") {
            return { ...inc, status: "Investigated", investigatorName: actorName };
          }
          return {
            ...inc,
            status: "Closed",
            signOff: { name: actorName, date: new Date().toISOString() },
          };
        }),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title:
              action === "resolve"
                ? `Restricted Incident ${incidentId} Closed`
                : `Restricted Incident ${incidentId} Under Investigation`,
            description: `Action attested by ${actorName}.`,
            timeLabel: "Just now",
            route: "/compliance",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [actorName, commitState]
  );

  const submitStateReport = useCallback(
    (deadlineId: string) => {
      commitState((prev) => ({
        ...prev,
        stateDeadlines: prev.stateDeadlines.filter((d) => d.id !== deadlineId),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "State Regulatory Report Submitted",
            description: `Filing ${deadlineId} confirmed and logged in immutable audit trail.`,
            timeLabel: "Just now",
            route: "/compliance",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState]
  );

  const verifyComplianceDocument = useCallback(
    (itemId: string, approved: boolean) => {
      const target = state.verificationQueue.find((v) => v.id === itemId);
      commitState((prev) => ({
        ...prev,
        verificationQueue: prev.verificationQueue.filter((v) => v.id !== itemId),
        caregivers: target
          ? prev.caregivers.map((cg) =>
              cg.name.toLowerCase().includes(target.caregiver.name.toLowerCase())
                ? { ...cg, complianceValid: approved }
                : cg
            )
          : prev.caregivers,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: approved ? "success" : "warning",
            title: approved ? "Credential Verified" : "Credential Rejected",
            description: target
              ? `${target.documentType} for ${target.caregiver.name} ${approved ? "approved" : "rejected"}.`
              : `Verification item ${itemId} processed.`,
            timeLabel: "Just now",
            route: "/compliance",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState, state.verificationQueue]
  );

  const simulateUrgentHospitalReferral = useCallback(() => {
    submitPartnerReferral({
      firstName: "Arthur",
      lastName: "Pendelton",
      dob: "1943-09-14",
      phone: "(217) 555-0177",
      serviceRequested: "Post-op Hip Rehab & Daily ADLs",
      isUrgent: true,
      notes: "Discharging from Mercy General within 24 hours; high fall-risk monitoring needed.",
      submittingMember: "Marcus Webb",
      partnerOrgName: "Mercy General Hospital",
      attachmentName: "Mercy_Discharge_Summary.pdf",
    });
  }, [submitPartnerReferral]);

  const simulateCaregiverFallIncident = useCallback(() => {
    reportIncident({
      type: "Fall",
      patientName: "Eleanor Ruth Whitfield",
      patientId: "cl-eleanor",
      caregiverName: "Maria Santos, CNA",
      location: "Patient Home — Hallway",
      description:
        "Client lost balance turning near bedroom doorway; caregiver assisted to chair, zero visible injury, vitals stable. RN reassessment requested.",
      notifySupervisor: true,
    });
  }, [reportIncident]);

  // =========================================================================
  // WAVE 3: HR -> TRAINER LMS -> FIELD SUPERVISOR -> DISPATCH / CLINICAL BRIDGE
  // =========================================================================

  const addCandidate = useCallback(
    (candidate: Candidate) => {
      commitState((prev) => ({
        ...prev,
        candidates: [candidate, ...prev.candidates],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info",
            title: "New Recruiting Candidate Added",
            description: `${candidate.name} (${candidate.positionApplied}) entered HR pipeline.`,
            timeLabel: "Just now",
            route: "/hr/recruiting",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState]
  );

  const updateCandidate = useCallback(
    (updated: Candidate) => {
      commitState((prev) => {
        const previous = prev.candidates.find((c) => c.id === updated.id);
        const newlyHired =
          updated.stage === "Hired" && previous?.stage !== "Hired";
        const newCaregiver = newlyHired
          ? buildCaregiverFromCandidate(updated)
          : null;
        const alreadyInRoster = newCaregiver
          ? prev.caregivers.some((cg) => cg.id === newCaregiver.id)
          : true;

        const isOigResolved =
          updated.oigSamCheck.status === "Clear" || Boolean(updated.oigSamCheck.overrideBy);
        const isBgResolved = updated.backgroundCheck.status === "Clear";
        const isOnboardingComplete =
          updated.onboardingChecklist.policyAcknowledged &&
          updated.onboardingChecklist.hipaaTrainingCompleted &&
          updated.onboardingChecklist.abuseReportingCompleted;
        const isTaxDocsComplete =
          updated.onboardingChecklist.i9Submitted && updated.onboardingChecklist.w4Submitted;
        const isOfferComplete =
          updated.offerLetter.status === "Signed" || updated.stage === "Hired";

        const nextHrQueue = prev.hrActionQueue.filter((item) => {
          if (item.relatedId !== updated.id) return true;
          if (item.category === "oig_sam" && isOigResolved) return false;
          if (item.category === "background_check" && isBgResolved) return false;
          if (item.category === "onboarding" && isOnboardingComplete) return false;
          if (item.category === "i9_w4" && isTaxDocsComplete) return false;
          if (item.category === "offer_letter" && isOfferComplete) return false;
          return updated.stage !== "Hired";
        });

        return {
          ...prev,
          candidates: prev.candidates.map((c) =>
            c.id === updated.id ? updated : c
          ),
          caregivers:
            newCaregiver && !alreadyInRoster
              ? [newCaregiver, ...prev.caregivers]
              : prev.caregivers,
          hrActionQueue: nextHrQueue,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Compliance",
              updated.id,
              newlyHired
                ? `Hired candidate ${updated.name} (${updated.credentialVerification.licenseType}) & synced to Scheduler roster.`
                : `Updated HR candidate record ${updated.name} (Stage: ${updated.stage}).`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
          notifications: newlyHired
            ? [
                {
                  id: `notif-${Date.now()}`,
                  type: "success",
                  title: "New Hire Activated in Dispatch Roster",
                  description: `${updated.name} (${updated.credentialVerification.licenseType}) passed HR checks & is now eligible for Smart Dispatch.`,
                  timeLabel: "Just now",
                  route: "/scheduler",
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const autoClearAndHireEligibleCandidates = useCallback((): number => {
    const eligible = state.candidates.filter(
      (c) =>
        c.stage !== "Hired" &&
        c.backgroundCheck.status === "Clear" &&
        c.oigSamCheck.status !== "Flagged" &&
        c.credentialVerification.status === "Verified"
    );
    if (eligible.length === 0) return 0;

    commitState((prev) => {
      const hiredCaregivers: AgencyCaregiver[] = [];
      const nextCandidates = prev.candidates.map((c) => {
        const isTarget = eligible.some((e) => e.id === c.id);
        if (!isTarget) return c;
        const completedCandidate: Candidate = {
          ...c,
          stage: "Hired",
          statusTag: "Active — Dispatch Ready",
          offerLetter: { status: "Signed", sentDate: new Date().toISOString().split("T")[0] },
          onboardingChecklist: {
            policyAcknowledged: true,
            hipaaTrainingCompleted: true,
            abuseReportingCompleted: true,
            i9Submitted: true,
            w4Submitted: true,
          },
        };
        const readiness = evaluateCandidateHireReadiness(completedCandidate);
        if (readiness.canHire) {
          const cg = buildCaregiverFromCandidate(completedCandidate);
          if (!prev.caregivers.some((existing) => existing.id === cg.id)) {
            hiredCaregivers.push(cg);
          }
        }
        return completedCandidate;
      });

      return {
        ...prev,
        candidates: nextCandidates,
        caregivers: [...hiredCaregivers, ...prev.caregivers],
        hrActionQueue: prev.hrActionQueue.filter(
          (aq) => !eligible.some((e) => e.id === aq.relatedId)
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: `${eligible.length} Candidate(s) Hired & Rostered`,
            description: `${eligible.map((e) => e.name).join(", ")} onboarded & added to Scheduler Smart Dispatch.`,
            timeLabel: "Just now",
            route: "/scheduler",
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });

    return eligible.length;
  }, [commitState, state.candidates]);

  const resolveHrActionItem = useCallback(
    (actionId: string) => {
      commitState((prev) => ({
        ...prev,
        hrActionQueue: prev.hrActionQueue.filter((item) => item.id !== actionId),
      }));
    },
    [commitState]
  );

  const sendCredentialReminder = useCallback(
    (watchItemId: string) => {
      const target = state.credentialWatchlist.find((w) => w.id === watchItemId);
      commitState((prev) => ({
        ...prev,
        credentialWatchlist: prev.credentialWatchlist.map((w) =>
          w.id === watchItemId ? { ...w, lastNotified: "Just now" } : w
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info",
            title: "Credential Renewal Assigned",
            description: target
              ? `LMS renewal reminder dispatched to ${target.caregiverName} (${target.credentialType}).`
              : "Credential renewal notification sent.",
            timeLabel: "Just now",
            route: "/caregiver/training",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [commitState, state.credentialWatchlist]
  );

  const publishLmsCourse = useCallback(
    (input: {
      id?: string;
      title: string;
      category: AgencyLmsCourse["category"];
      durationMinutes?: number;
      ceUnits?: number;
      description?: string;
      complianceLinked: boolean;
    }) => {
      commitState((prev) => {
        const existing = input.id
          ? prev.lmsCourses.find((c) => c.id === input.id)
          : undefined;
        let nextCourses: AgencyLmsCourse[];

        if (existing) {
          nextCourses = prev.lmsCourses.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  title: input.title || c.title,
                  publishState: "published",
                  complianceLinked: input.complianceLinked,
                  version: "v2.0",
                }
              : c
          );
        } else {
          const created: AgencyLmsCourse = {
            id: `tr-${Date.now().toString().slice(-4)}`,
            title: input.title,
            category: input.category,
            dueDate: "Sep 15, 2026",
            durationMinutes: input.durationMinutes || 35,
            progressPercent: 0,
            status: "Not Started",
            publishState: "published",
            version: "v1.0",
            enrollments: 24,
            complianceLinked: input.complianceLinked,
            ceUnits: input.ceUnits || 1.5,
            description:
              input.description ||
              "Published by Training Admin and automatically assigned to eligible field caregivers.",
            thumbnail:
              "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=400",
          };
          nextCourses = [created, ...prev.lmsCourses];
        }

        return {
          ...prev,
          lmsCourses: nextCourses,
          notifications: [
            {
              id: `notif-${Date.now()}`,
              type: "success",
              title: "LMS Course Published to Field Staff",
              description: `"${input.title}" is now live in Caregiver Training Portal.`,
              timeLabel: "Just now",
              route: "/caregiver/training",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    [commitState]
  );

  const archiveLmsCourse = useCallback(
    (courseId: string) => {
      commitState((prev) => ({
        ...prev,
        lmsCourses: prev.lmsCourses.map((c) =>
          c.id === courseId ? { ...c, publishState: "archived" } : c
        ),
      }));
    },
    [commitState]
  );

  const completeCaregiverCourse = useCallback(
    (courseId: string) => {
      const target = state.lmsCourses.find((c) => c.id === courseId);
      commitState((prev) => ({
        ...prev,
        lmsCourses: prev.lmsCourses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                progressPercent: 100,
                status: "Completed",
                enrollments: c.enrollments + 1,
              }
            : c
        ),
        caregivers: prev.caregivers.map((cg) =>
          cg.id === "cg-101"
            ? { ...cg, complianceValid: true, certExpiresInDays: 365 }
            : cg
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "Caregiver Certification Completed",
            description: `${actorName} completed "${target?.title ?? courseId}" (+${target?.ceUnits ?? 1} CE). LMS compliance updated.`,
            timeLabel: "Just now",
            route: "/training-admin",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [actorName, commitState, state.lmsCourses]
  );

  const submitFieldEvaluation = useCallback(
    (payload: {
      visitId?: string;
      clientName: string;
      caregiverName: string;
      visitType?: string;
      isUnannounced?: boolean;
      flagCarePlanReview?: boolean;
      findings: { description: string; severity: "minor" | "moderate" | "urgent" }[];
    }) => {
      const nowIso = new Date().toISOString();
      const matchedClient = state.clients.find(
        (c) => c.name.toLowerCase() === payload.clientName.toLowerCase()
      );
      const resolvedClientId = matchedClient?.id ?? "cl-eleanor";

      const newFindings: AgencyFieldFinding[] = payload.findings
        .filter((f) => f.description.trim().length > 0)
        .map((f, idx) => ({
          id: `ff-${Date.now()}-${idx}`,
          clientId: resolvedClientId,
          clientName: payload.clientName,
          caregiverName: payload.caregiverName,
          description: f.description,
          severity: f.severity,
          dateIdentified: "Just now",
          status: f.severity === "urgent" ? "Escalated" : "Open",
        }));

      const urgentEscalations = newFindings
        .filter((f) => f.severity === "urgent")
        .map((f, idx) => ({
          id: `esc-fld-${Date.now()}-${idx}`,
          clientName: f.clientName,
          clientId: resolvedClientId,
          reporter: actorName,
          reporterRole: "Field Supervisor",
          whatChanged: `Field Evaluation Urgent Finding: ${f.description}`,
          timeReported: nowIso,
          type: "reassessment_request" as const,
        }));

      const carePlanEscalation = payload.flagCarePlanReview
        ? [
            {
              id: `esc-cp-${Date.now()}`,
              clientName: payload.clientName,
              clientId: resolvedClientId,
              reporter: actorName,
              reporterRole: "Field Supervisor",
              whatChanged: `Supervisory Evaluation flagged Care Plan Review needed (${payload.visitType || "Periodic"}${payload.isUnannounced ? ", Unannounced" : ""}).`,
              timeReported: nowIso,
              type: "reassessment_request" as const,
            },
          ]
        : [];

      const totalEscalations = [...urgentEscalations, ...carePlanEscalation];

      commitState((prev) => ({
        ...prev,
        supervisoryVisits: payload.visitId
          ? prev.supervisoryVisits.map((sv) =>
              sv.id === payload.visitId
                ? {
                    ...sv,
                    status: "completed",
                    visitType: payload.isUnannounced
                      ? "annual_unannounced"
                      : sv.visitType,
                  }
                : sv
            )
          : prev.supervisoryVisits.map((sv) =>
              sv.clientName.toLowerCase() === payload.clientName.toLowerCase() &&
              sv.status !== "completed"
                ? {
                    ...sv,
                    status: "completed",
                    visitType: payload.isUnannounced
                      ? "annual_unannounced"
                      : sv.visitType,
                  }
                : sv
            ),
        fieldFindings: [...newFindings, ...prev.fieldFindings],
        clinicalEscalations: [...totalEscalations, ...prev.clinicalEscalations],
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "CarePlan",
            payload.visitId || resolvedClientId,
            `Field evaluation logged for ${payload.clientName} (${newFindings.length} finding(s)${payload.flagCarePlanReview ? ", Care Plan flagged" : ""}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: totalEscalations.length > 0 ? "alert" : "success",
            title:
              totalEscalations.length > 0
                ? "Field Evaluation Escalated to Clinical RN"
                : "Supervisory Visit Evaluation Logged",
            description: `${payload.clientName} (${payload.caregiverName}) evaluated with ${newFindings.length} finding(s).`,
            timeLabel: "Just now",
            route: totalEscalations.length > 0 ? "/clinical" : "/field-supervisor",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [actorName, commitState, makeAuditEntry, state.clients]
  );

  const resolveFieldFinding = useCallback(
    (findingId: string, action: "followup" | "escalate") => {
      const target = state.fieldFindings.find((f) => f.id === findingId);
      commitState((prev) => ({
        ...prev,
        fieldFindings: prev.fieldFindings.filter((f) => f.id !== findingId),
        clinicalEscalations:
          action === "escalate" && target
            ? [
                {
                  id: `esc-ff-${Date.now()}`,
                  clientName: target.clientName,
                  clientId: target.clientId || "cl-mabel",
                  reporter: actorName,
                  reporterRole: "Field Supervisor",
                  whatChanged: `Field Finding Escalated: ${target.description}`,
                  timeReported: new Date().toISOString(),
                  type: "reassessment_request",
                },
                ...prev.clinicalEscalations,
              ]
            : prev.clinicalEscalations,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: action === "escalate" ? "warning" : "success",
            title:
              action === "escalate"
                ? "Field Finding Escalated to Clinical RN"
                : "Field Coaching Follow-Up Logged",
            description: target
              ? `${target.clientName}: ${target.description}`
              : `Finding ${findingId} updated.`,
            timeLabel: "Just now",
            route: action === "escalate" ? "/clinical" : "/field-supervisor",
            read: false,
          },
          ...prev.notifications,
        ],
      }));
    },
    [actorName, commitState, state.fieldFindings]
  );

  const simulateHrCandidateHire = useCallback(() => {
    const count = autoClearAndHireEligibleCandidates();
    if (count === 0) {
      const newCand: Candidate = {
        id: `cand-sim-${Date.now().toString().slice(-4)}`,
        name: "Maya Lin",
        email: "maya.lin@example.com",
        phone: "(217) 555-0188",
        positionApplied: "Certified Nursing Assistant (CNA)",
        source: "Employee Referral",
        dateApplied: "2026-07-22",
        assignedRecruiter: "Marcus Thompson",
        statusTag: "Active — Dispatch Ready",
        stage: "Hired",
        experienceYears: 4,
        backgroundCheck: { status: "Clear", provider: "Checkr" },
        sexOffenderCheck: { status: "Clear" },
        oigSamCheck: { status: "Clear" },
        tbTest: { result: "Negative" },
        credentialVerification: {
          licenseType: "CNA",
          licenseNumber: "CNA-772104",
          status: "Verified",
          cprCertified: true,
        },
        offerLetter: { status: "Signed" },
        onboardingChecklist: {
          policyAcknowledged: true,
          hipaaTrainingCompleted: true,
          abuseReportingCompleted: true,
          i9Submitted: true,
          w4Submitted: true,
        },
        notes: [],
      };
      addCandidate(newCand);
      updateCandidate(newCand);
    }
  }, [addCandidate, autoClearAndHireEligibleCandidates, updateCandidate]);

  const simulateFieldFindingEscalation = useCallback(() => {
    submitFieldEvaluation({
      clientName: "Mabel Ortiz",
      caregiverName: "Maria Alvarez",
      findings: [
        {
          description: "Observed slight shortness of breath during transfer; RN supervisory check requested.",
          severity: "urgent",
        },
      ],
    });
  }, [submitFieldEvaluation]);

  const executeBriefingAction = useCallback(
    (actionType: BriefingActionItem["actionType"]) => {
      if (actionType === "AUTO_FILL_ALL") {
        const count = autoFillAllUnfilled();
        toast.success(`Smart Dispatch assigned ${count} open shift(s).`);
      } else if (actionType === "RESOLVE_MINOR_EVV") {
        const count = autoResolveMinorEvv();
        toast.success(`Resolved ${count} EVV exception(s) and released billing holds.`);
      } else if (actionType === "RELEASE_CLEARED_CLAIMS") {
        const count = releaseClearedClaimsBatch();
        toast.success(`Submitted ${count} scrubbed claim(s) in 837 batch.`);
      } else if (actionType === "SEND_AUTH_ALERTS") {
        toast.success("Renewal reminders queued for expiring payer authorizations.");
      } else if (actionType === "AUTO_TRIAGE_REFERRALS") {
        const count = autoTriagePendingReferrals();
        toast.success(`Auto-verified eligibility & triaged ${count} inbound referral(s).`);
      } else if (actionType === "SUBMIT_DUE_STATE_REPORTS") {
        const first = state.stateDeadlines[0];
        if (first) {
          submitStateReport(first.id);
          toast.success(`Submitted state filing ${first.id} to regulatory portal.`);
        } else {
          toast.info("No pending state regulatory filings.");
        }
      } else if (actionType === "HIRE_ELIGIBLE_CANDIDATES") {
        const count = autoClearAndHireEligibleCandidates();
        toast.success(`Onboarded ${count} cleared candidate(s) into Dispatch roster.`);
      } else if (actionType === "ASSIGN_OVERDUE_SUPERVISORY") {
        const overdue = state.supervisoryVisits.find((sv) => sv.status === "overdue");
        if (overdue) {
          submitFieldEvaluation({
            visitId: overdue.id,
            clientName: overdue.clientName,
            caregiverName: "Maria Santos, CNA",
            findings: [],
          });
          toast.success(`Completed overdue supervisory visit for ${overdue.clientName}.`);
        }
      }
    },
    [
      autoClearAndHireEligibleCandidates,
      autoFillAllUnfilled,
      autoResolveMinorEvv,
      autoTriagePendingReferrals,
      releaseClearedClaimsBatch,
      state.stateDeadlines,
      state.supervisoryVisits,
      submitFieldEvaluation,
      submitStateReport,
    ]
  );

  const simulateOutOfRadiusException = useCallback(() => {
    const newId = `sim-evv-${Date.now()}`;
    const newClaimId = `CLM-${Math.floor(10400 + Math.random() * 599)}`;
    const client = state.clients[0];

    const simulatedVisit: AgencyShiftVisit = {
      id: newId,
      evvId: `EVV-2026-${Math.floor(700 + Math.random() * 299)}`,
      shiftNumber: `SH-${Math.floor(700 + Math.random() * 299)}`,
      clientId: client.id,
      caregiverId: "cg-101",
      region: "Springfield North",
      visitDate: "2026-07-22",
      visitDateLabel: "Today",
      scheduledStart: "07:00 AM",
      scheduledEnd: "11:00 AM",
      scheduledHours: 4,
      requiredSkills: ["CNA"],
      status: "Completed",
      clockInTime: "07:03 AM",
      clockOutTime: "11:02 AM",
      evvMethod: "GPS",
      evvCompliance: "Exception",
      exceptionCategory: "Location Mismatch",
      exceptionDetail: "GPS capture was 210m from client residence (limit 100m).",
      gpsDistanceMeters: 210,
      timeVarianceMinutes: 3,
      geofenceThresholdMeters: 100,
      tasks: [
        { id: `t-${Date.now()}`, category: "Personal Care", title: "Morning care completed", completed: true },
      ],
      medications: [],
      signatureCaptured: true,
      billingStatus: "Hold",
      billingHoldReason: "GPS capture was 210m from client residence (limit 100m).",
      claimId: newClaimId,
      auditHistory: [
        createAuditEvent({
          actorName: "Demo Simulator",
          actorRole: "SYSTEM",
          actionType: "EXCEPTION_DETECTED",
          summary: "Simulated >100m GPS exception (210m). Billing placed on Hold.",
        }),
      ],
    };

    const blockedClaim: AgencyClaim = {
      id: newClaimId,
      visitId: newId,
      patientId: client.id,
      patientName: client.name,
      payer: client.payer,
      amount: Math.round(4 * client.hourlyBillRate),
      status: "Draft",
      scrubStatus: "Blocked",
      scrubIssues: ["GPS capture was 210m from client residence (limit 100m)."],
      serviceCode: client.serviceCode,
      authNumber: client.authNumber,
      date: "Today",
      age: "",
    };

    commitState((prev) => ({
      ...prev,
      visits: [simulatedVisit, ...prev.visits],
      claims: [blockedClaim, ...prev.claims],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          type: "alert",
          title: "Simulated Geofence Exception (210m)",
          description: `${simulatedVisit.evvId} flagged in EVV Monitoring; claim ${newClaimId} held.`,
          timeLabel: "Just now",
          route: "/evv-monitoring",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
  }, [commitState, state.clients]);

  // =========================================================================
  // WAVE 4: AUDIT TRAIL, OFFLINE HMAC EVV, CARE PLAN SYNC, AUTHS, INVOICING & COMMS
  // =========================================================================

  const logAuditEvent = useCallback(
    (input: {
      action: AgencyAuditAction;
      resourceType: AgencyAuditLogEntry["resourceType"];
      resourceId: string;
      summary: string;
      status?: "Success" | "Flagged";
    }) => {
      const entry: AgencyAuditLogEntry = {
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestampUtc: new Date().toISOString(),
        actorName,
        actorRole,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        summary: input.summary,
        status: input.status ?? "Success",
      };
      commitState((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 150),
      }));
    },
    [actorName, actorRole, commitState]
  );

  const updateVisitStatus = useCallback(
    (visitId: string, status: AgencyShiftStatus) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) => {
          if (v.id !== visitId) return v;
          if (status === "Unfilled") {
            return {
              ...v,
              status,
              caregiverId: null,
              evvCompliance: "Exception",
              exceptionCategory: "Missed Call",
              exceptionDetail: "Moved back to Unfilled queue from Dispatch Board.",
            };
          }
          return { ...v, status };
        }),
      }));
    },
    [commitState]
  );

  const queueOfflineEvvClock = useCallback(
    async (input: {
      visitId: string;
      actionType: "CLOCK_IN" | "CLOCK_OUT";
      method: "gps" | "ivr" | "fvv";
      gpsDistanceMeters: number;
      notes?: string;
      signatureCaptured?: boolean;
      mileage?: number;
    }): Promise<OfflineEvvRecord | null> => {
      const visit = state.visits.find((v) => v.id === input.visitId);
      if (!visit) return null;

      const capturedAtIso = new Date().toISOString();
      const hmacSignature = await signEvvPayloadHmac({
        visitId: visit.id,
        actionType: input.actionType,
        capturedAtIso,
        gpsDistanceMeters: input.gpsDistanceMeters,
      });

      const record: OfflineEvvRecord = {
        id: `off-${Date.now()}`,
        visitId: visit.id,
        evvId: visit.evvId,
        actionType: input.actionType,
        method: input.method,
        gpsDistanceMeters: input.gpsDistanceMeters,
        capturedAtIso,
        hmacSignature,
        notes: input.notes,
        signatureCaptured: input.signatureCaptured,
        mileage: input.mileage,
        synced: false,
      };

      commitState((prev) => {
        const nextQueue = [record, ...prev.offlineEvvQueue];
        persistOfflineEvvQueue(nextQueue);
        const auditEntry: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: capturedAtIso,
          actorName,
          actorRole,
          action: "EVV_OFFLINE_SYNC",
          resourceType: "Visit",
          resourceId: visit.evvId,
          summary: `Offline ${input.actionType} cached with HMAC signature (${hmacSignature.slice(0, 18)}...)`,
          status: "Success",
        };
        return {
          ...prev,
          offlineEvvQueue: nextQueue,
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 150),
        };
      });

      return record;
    },
    [actorName, actorRole, commitState, state.visits]
  );

  const syncOfflineEvvQueue = useCallback((): number => {
    const pending = state.offlineEvvQueue.filter((r) => !r.synced);
    if (pending.length === 0) return 0;

    pending.forEach((rec) => {
      if (rec.actionType === "CLOCK_IN") {
        clockInVisit(
          rec.visitId,
          rec.method,
          rec.gpsDistanceMeters,
          `Offline HMAC sync (${rec.hmacSignature.slice(0, 16)})`,
          true
        );
      } else {
        clockOutVisit(rec.visitId, {
          notes: rec.notes || `Offline HMAC clock-out synced (${rec.hmacSignature.slice(0, 16)})`,
          signatureCaptured: rec.signatureCaptured ?? true,
          mileage: rec.mileage,
        });
      }
    });

    commitState((prev) => {
      const nextQueue = prev.offlineEvvQueue.map((r) => ({ ...r, synced: true }));
      persistOfflineEvvQueue(nextQueue);
      return {
        ...prev,
        offlineEvvQueue: nextQueue,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "success",
            title: "Offline HMAC EVV Queue Synced",
            description: `${pending.length} cryptographically signed EVV event(s) reconciled to live visits.`,
            timeLabel: "Just now",
            route: "/evv-monitoring",
            read: false,
          },
          ...prev.notifications,
        ],
      };
    });

    return pending.length;
  }, [clockInVisit, clockOutVisit, commitState, state.offlineEvvQueue]);

  const syncCarePlanToClientVisits = useCallback(
    (input: {
      clientId: string;
      goals: string[];
      taskTitles: string[];
      medicationReminders: string[];
      signedBy?: string;
    }): number => {
      let updatedVisitsCount = 0;
      const signer = input.signedBy || actorName;
      const nowIso = new Date().toISOString();

      commitState((prev) => {
        const client = prev.clients.find((c) => c.id === input.clientId);
        if (!client) return prev;

        const nextClients = prev.clients.map((c) =>
          c.id === input.clientId
            ? {
                ...c,
                carePlanVersion: "v2.2 (RN Signed)",
                carePlanGoals: input.goals,
                carePlanUpdatedAt: nowIso,
              }
            : c
        );

        const nextVisits = prev.visits.map((v) => {
          if (v.clientId !== input.clientId) return v;
          if (v.status === "Completed") return v;
          updatedVisitsCount += 1;

          const existingTitles = new Set(v.tasks.map((t) => t.title.toLowerCase()));
          const addedTasks: AgencyVisitTask[] = input.taskTitles
            .filter((title) => !existingTitles.has(title.toLowerCase()))
            .map((title, idx) => ({
              id: `cp-task-${Date.now()}-${idx}`,
              category: "Personal Care",
              title,
              description: "Synced from RN Comprehensive Care Plan",
              completed: false,
            }));

          const existingMeds = new Set(
            v.medications.map((m) => m.medicationName.toLowerCase())
          );
          const addedMeds = input.medicationReminders
            .filter((m) => m.trim().length > 0 && !existingMeds.has(m.toLowerCase()))
            .map((medName, idx) => ({
              id: `cp-med-${Date.now()}-${idx}`,
              medicationName: medName,
              dosage: "Per Care Plan",
              scheduleTime: v.scheduledStart,
              instructions: "Reminder only — synced from RN Care Plan",
              status: "pending" as const,
            }));

          return {
            ...v,
            tasks: [...v.tasks, ...addedTasks],
            medications: [...v.medications, ...addedMeds],
          };
        });

        const nextReviews = prev.carePlanReviews.map((r) =>
          r.clientId === input.clientId && r.status !== "completed"
            ? {
                ...r,
                status: "completed" as const,
                signedBy: signer,
                signedAt: "Just now",
              }
            : r
        );

        const carePlanAudit: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: nowIso,
          actorName: signer,
          actorRole,
          action: "CARE_PLAN_SYNC",
          resourceType: "CarePlan",
          resourceId: client.id,
          summary: `Care Plan signed & synced (${input.taskTitles.length} tasks) to ${updatedVisitsCount} active/upcoming visit(s).`,
          status: "Success",
        };

        return {
          ...prev,
          clients: nextClients,
          visits: nextVisits,
          carePlanReviews: nextReviews,
          auditLogs: [carePlanAudit, ...prev.auditLogs].slice(0, 150),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              type: "success",
              title: "Care Plan Synced to Field Caregivers",
              description: `${client.name}'s updated ADL tasks & meds pushed to ${updatedVisitsCount} visit(s).`,
              timeLabel: "Just now",
              route: "/caregiver",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });

      return updatedVisitsCount;
    },
    [actorName, actorRole, commitState]
  );

  const requestAuthorizationRenewal = useCallback(
    (clientId: string) => {
      commitState((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        if (!client) return prev;
        const authAudit: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: new Date().toISOString(),
          actorName,
          actorRole,
          action: "UPDATE",
          resourceType: "Authorization",
          resourceId: client.authNumber,
          summary: `Payer authorization renewal packet queued for ${client.payer} (${client.authNumber}).`,
          status: "Success",
        };
        return {
          ...prev,
          auditLogs: [authAudit, ...prev.auditLogs].slice(0, 150),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              type: "info",
              title: "Authorization Renewal Requested",
              description: `278 Prior Auth renewal sent to ${client.payer} for ${client.name} (${client.authNumber}).`,
              timeLabel: "Just now",
              route: "/billing/authorizations",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const createClientAuthorization = useCallback(
    (input: {
      clientId: string;
      authNumber: string;
      additionalUnits: number;
      expiresInDays: number;
      serviceCode?: string;
    }) => {
      commitState((prev) => {
        const client = prev.clients.find((c) => c.id === input.clientId);
        if (!client) return prev;

        const nextClients = prev.clients.map((c) =>
          c.id === input.clientId
            ? {
                ...c,
                authNumber: input.authNumber,
                serviceCode: input.serviceCode || c.serviceCode,
                authorizedUnitsRemaining: c.authorizedUnitsRemaining + input.additionalUnits,
                authorizedUnitsTotal: c.authorizedUnitsTotal + input.additionalUnits,
                authExpiresInDays: Math.max(c.authExpiresInDays, input.expiresInDays),
              }
            : c
        );

        const nextClaims = prev.claims.map((cl) =>
          cl.patientId === input.clientId &&
          cl.scrubIssues.some((i) => i.toLowerCase().includes("auth"))
            ? {
                ...cl,
                authNumber: input.authNumber,
                scrubIssues: cl.scrubIssues.filter((i) => !i.toLowerCase().includes("auth")),
                scrubStatus:
                  cl.scrubIssues.filter((i) => !i.toLowerCase().includes("auth")).length === 0
                    ? ("Passed" as const)
                    : ("Blocked" as const),
              }
            : cl
        );

        const createAuthAudit: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: new Date().toISOString(),
          actorName,
          actorRole,
          action: "CREATE",
          resourceType: "Authorization",
          resourceId: input.authNumber,
          summary: `Added ${input.additionalUnits} authorized units (${input.expiresInDays}d window) for Client ID ${client.id}.`,
          status: "Success",
        };

        return {
          ...prev,
          clients: nextClients,
          claims: nextClaims,
          auditLogs: [createAuthAudit, ...prev.auditLogs].slice(0, 150),
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const processDraftInvoices = useCallback((): number => {
    const drafts = state.invoices.filter((inv) => inv.status === "Draft");
    if (drafts.length === 0) return 0;

    const invoiceAudit: AgencyAuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestampUtc: new Date().toISOString(),
      actorName,
      actorRole,
      action: "UPDATE",
      resourceType: "Invoice",
      resourceId: drafts.map((d) => d.id).join(","),
      summary: `Auto-dispatched ${drafts.length} private-pay draft invoice(s).`,
      status: "Success",
    };

    commitState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.status === "Draft"
          ? { ...inv, status: "Sent", scheduledDateLabel: "Sent just now" }
          : inv
      ),
      auditLogs: [invoiceAudit, ...prev.auditLogs].slice(0, 150),
    }));

    return drafts.length;
  }, [actorName, actorRole, commitState, state.invoices]);

  const markInvoicePaid = useCallback(
    (invoiceId: string) => {
      const invoiceAudit: AgencyAuditLogEntry = {
        id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        timestampUtc: new Date().toISOString(),
        actorName,
        actorRole,
        action: "UPDATE",
        resourceType: "Invoice",
        resourceId: invoiceId,
        summary: `Patient/Family settled statement ${invoiceId} via Portal.`,
        status: "Success",
      };
      commitState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? { ...inv, status: "Paid", scheduledDateLabel: "Paid today" }
            : inv
        ),
        auditLogs: [invoiceAudit, ...prev.auditLogs].slice(0, 150),
      }));
    },
    [actorName, actorRole, commitState]
  );

  const sendConversationMessage = useCallback(
    (input: {
      conversationId: string;
      content: string;
      channelMode: AgencyMessageChannel;
      isInternalNote: boolean;
    }) => {
      const trimmed = input.content.trim();
      if (!trimmed) return;

      const msgId = `msg-${Date.now()}`;
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });

      commitState((prev) => {
        const targetConv = prev.conversations.find((c) => c.id === input.conversationId);
        if (!targetConv) return prev;

        const nextMessage = {
          id: msgId,
          conversationId: input.conversationId,
          senderName: actorName,
          senderRole: actorRole,
          isCurrentUser: true,
          content: trimmed,
          timestampLabel: timeLabel,
          channelMode: input.channelMode,
          isInternalNote: input.isInternalNote,
          deliveryStatus: "delivered" as const,
        };

        const msgAudit: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: new Date().toISOString(),
          actorName,
          actorRole,
          action: "MESSAGE_SENT",
          resourceType: "Communication",
          resourceId: input.conversationId,
          summary: `Sent ${input.isInternalNote ? "internal clinical note" : input.channelMode} message on thread ${input.conversationId}.`,
          status: "Success",
        };

        return {
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === input.conversationId
              ? {
                  ...c,
                  unreadCount: 0,
                  messages: [...c.messages, nextMessage],
                }
              : c
          ),
          auditLogs: [msgAudit, ...prev.auditLogs].slice(0, 150),
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const createConversationThread = useCallback(
    (input: {
      categoryId: AgencyConversationCategory;
      title: string;
      participantRole: string;
      initialMessage: string;
      channelMode: AgencyMessageChannel;
      linkedClientId?: string;
    }): string => {
      const id = `conv-${Date.now()}`;
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const linkedClient = input.linkedClientId
        ? state.clients.find((c) => c.id === input.linkedClientId)
        : undefined;

      commitState((prev) => ({
        ...prev,
        conversations: [
          {
            id,
            categoryId: input.categoryId,
            title: input.title,
            participantRole: input.participantRole,
            participantStatus: "online",
            phoneMasked: linkedClient ? "(•••) •••-0194" : "(•••) •••-0100",
            linkedRecord: linkedClient
              ? {
                  id: linkedClient.id,
                  type: "Client",
                  label: `Client Chart • ${linkedClient.id}`,
                  route: `/patients/${linkedClient.id}`,
                }
              : undefined,
            unreadCount: 0,
            isUrgent: false,
            messages: [
              {
                id: `msg-${Date.now()}`,
                conversationId: id,
                senderName: actorName,
                senderRole: actorRole,
                isCurrentUser: true,
                content: input.initialMessage,
                timestampLabel: timeLabel,
                channelMode: input.channelMode,
                isInternalNote: input.channelMode === "in-app",
                deliveryStatus: "delivered",
              },
            ],
          },
          ...prev.conversations,
        ],
      }));

      return id;
    },
    [actorName, actorRole, commitState, state.clients]
  );

  const markConversationRead = useCallback(
    (conversationId: string) => {
      commitState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === conversationId ? { ...c, unreadCount: 0 } : c
        ),
      }));
    },
    [commitState]
  );

  const updatePartnerOrgProfile = useCallback(
    (updates: Partial<PartnerOrganization>) => {
      commitState((prev) => ({
        ...prev,
        partnerOrg: { ...prev.partnerOrg, ...updates },
      }));
    },
    [commitState]
  );

  const addPartnerTeamMember = useCallback(
    (member: { name: string; email: string; role: string; phone?: string }) => {
      const created: PartnerTeamMember = {
        id: `tm-${Date.now()}`,
        name: member.name.trim(),
        email: member.email.trim(),
        role: member.role,
        phone: member.phone?.trim() || "(555) 019-2000",
        status: "Active",
      };
      commitState((prev) => ({
        ...prev,
        partnerTeamMembers: [...prev.partnerTeamMembers, created],
      }));
    },
    [commitState]
  );

  const updatePartnerTeamMemberRole = useCallback(
    (memberId: string, role: string) => {
      commitState((prev) => ({
        ...prev,
        partnerTeamMembers: prev.partnerTeamMembers.map((m) =>
          m.id === memberId ? { ...m, role } : m
        ),
      }));
    },
    [commitState]
  );

  const removePartnerTeamMember = useCallback(
    (memberId: string) => {
      commitState((prev) => ({
        ...prev,
        partnerTeamMembers: prev.partnerTeamMembers.filter((m) => m.id !== memberId),
      }));
    },
    [commitState]
  );

  const respondToPartnerReferralInfo = useCallback(
    (referralId: string, note: string, attachmentName?: string) => {
      const nowIso = new Date().toISOString();
      commitState((prev) => {
        const target = prev.referrals.find((r) => r.id === referralId);
        if (!target) return prev;

        const nextReferrals = prev.referrals.map((r) => {
          if (r.id !== referralId) return r;
          const updatedDocs = attachmentName
            ? [
                ...r.documents,
                { name: attachmentName, status: "Uploaded" as const },
              ]
            : r.documents;
          return {
            ...r,
            partnerStatus: "Under Review" as const,
            intakeNotes: note ? `${r.intakeNotes ?? ""} | Partner Update: ${note}`.trim() : r.intakeNotes,
            documents: updatedDocs,
            communications: [
              {
                id: `comm-${Date.now()}`,
                timestamp: nowIso,
                author: prev.partnerOrg.primaryContact,
                type: "note" as const,
                content: `Partner response: ${note}${attachmentName ? ` [Attached: ${attachmentName}]` : ""}`,
              },
              ...r.communications,
            ],
          };
        });

        const auditEntry: AgencyAuditLogEntry = {
          id: `aud-${Date.now()}`,
          timestampUtc: nowIso,
          actorName,
          actorRole,
          action: "UPDATE",
          resourceType: "Client",
          resourceId: referralId,
          summary: `Partner submitted requested clinical/intake documentation for Referral ${referralId}.`,
          status: "Success",
        };

        return {
          ...prev,
          referrals: nextReferrals,
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 150),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              type: "info",
              title: "Partner Sent Requested Referral Info",
              description: `${prev.partnerOrg.name} updated referral ${target.clientName}${attachmentName ? ` (+${attachmentName})` : ""}.`,
              timeLabel: "Just now",
              route: "/intake/referrals",
              read: false,
            },
            ...prev.notifications,
          ],
        };
      });
    },
    [actorName, actorRole, commitState]
  );

  const createClaim = useCallback(
    (input: CreateClaimInput): AgencyClaim | null => {
      const client = state.clients.find((c) => c.id === input.clientId);
      if (!client) return null;
      const linkedVisit = input.visitId
        ? state.visits.find((v) => v.id === input.visitId)
        : undefined;
      const evvBlocked = linkedVisit?.evvCompliance === "Exception";
      const id = `CLM-${Math.floor(10500 + Math.random() * 89000)}`;
      const claim: AgencyClaim = {
        id,
        visitId: linkedVisit?.id ?? null,
        patientId: client.id,
        patientName: client.name,
        payer: input.payer ?? client.payer,
        amount: Math.max(0, Number(input.amount) || 0),
        status: "Draft",
        scrubStatus: evvBlocked ? "Blocked" : "Passed",
        scrubIssues: evvBlocked
          ? [linkedVisit?.exceptionDetail || "EVV Exception hold"]
          : [],
        serviceCode: input.serviceCode || client.serviceCode,
        authNumber: input.authNumber || client.authNumber,
        date: input.date || new Date().toISOString().slice(0, 10),
        age: "Today",
      };

      commitState((prev) => ({
        ...prev,
        claims: [claim, ...prev.claims],
        visits: linkedVisit
          ? prev.visits.map((v) =>
              v.id === linkedVisit.id
                ? {
                    ...v,
                    claimId: id,
                    billingStatus: evvBlocked ? ("Hold" as const) : ("Billed" as const),
                  }
                : v
            )
          : prev.visits,
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Claim",
            id,
            `Generated 837P claim ${id} ($${claim.amount}) for ${claim.payer} (${claim.scrubStatus}).`
          ),
          ...prev.auditLogs,
        ],
      }));
      return claim;
    },
    [commitState, makeAuditEntry, state.clients, state.visits]
  );

  const updateClaim = useCallback(
    (claimId: string, updates: Partial<AgencyClaim>) => {
      commitState((prev) => ({
        ...prev,
        claims: prev.claims.map((c) => (c.id === claimId ? { ...c, ...updates } : c)),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Claim",
            claimId,
            `Updated claim ${claimId} billing codes/amount or adjudication status.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [commitState, makeAuditEntry]
  );

  const deleteClaim = useCallback(
    (claimId: string) => {
      commitState((prev) => {
        const target = prev.claims.find((c) => c.id === claimId);
        return {
          ...prev,
          claims: prev.claims.filter((c) => c.id !== claimId),
          visits: target?.visitId
            ? prev.visits.map((v) =>
                v.id === target.visitId
                  ? { ...v, claimId: undefined, billingStatus: "Pending Review" as const }
                  : v
              )
            : prev.visits,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Claim",
              claimId,
              `Voided and removed draft claim ${claimId}.`
            ),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const autoGenerateClaimsFromCompletedVisits = useCallback((): number => {
    let generatedCount = 0;
    commitState((prev) => {
      const existingVisitClaimIds = new Set(
        prev.claims.map((c) => c.visitId).filter(Boolean) as string[]
      );
      const clientMap = new Map(prev.clients.map((c) => [c.id, c]));
      const newClaims: AgencyClaim[] = [];
      const deductedUnits = new Map<string, number>();

      const nextVisits = prev.visits.map((v) => {
        const hasClaim = Boolean(v.claimId) || existingVisitClaimIds.has(v.id);
        if (v.status !== "Completed" || hasClaim) return v;
        const client = clientMap.get(v.clientId);
        if (!client) return v;

        const isBlocked = v.evvCompliance === "Exception";
        const claimId = `CLM-${Math.floor(20000 + Math.random() * 70000)}`;
        const amount = Math.round(v.scheduledHours * (client.hourlyBillRate || 34));
        generatedCount += 1;

        newClaims.push({
          id: claimId,
          visitId: v.id,
          patientId: client.id,
          patientName: client.name,
          payer: client.payer,
          amount,
          status: "Draft",
          scrubStatus: isBlocked ? "Blocked" : "Passed",
          scrubIssues: isBlocked
            ? [v.exceptionDetail || "EVV Verification Hold"]
            : [],
          serviceCode: client.serviceCode,
          authNumber: client.authNumber,
          date: v.visitDate || new Date().toISOString().slice(0, 10),
          age: "Today",
        });

        if (!isBlocked) {
          deductedUnits.set(
            client.id,
            (deductedUnits.get(client.id) ?? 0) + v.scheduledHours
          );
        }

        return {
          ...v,
          claimId,
          billingStatus: isBlocked ? ("Hold" as const) : ("Billed" as const),
        };
      });

      if (newClaims.length === 0) return prev;

      const nextClients = prev.clients.map((c) => {
        const deduct = deductedUnits.get(c.id) ?? 0;
        if (deduct === 0) return c;
        return {
          ...c,
          authorizedUnitsRemaining: Math.max(0, c.authorizedUnitsRemaining - deduct),
        };
      });

      return {
        ...prev,
        claims: [...newClaims, ...prev.claims],
        visits: nextVisits,
        clients: nextClients,
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Claim",
            "AUTO-CLAIM-BATCH",
            `Auto-generated ${newClaims.length} 837P claim(s) from completed EVV visits.`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    return generatedCount;
  }, [commitState, makeAuditEntry]);

  const approveVisitForBilling = useCallback(
    (visitId: string, overrideReason?: string) => {
      commitState((prev) => {
        const target = prev.visits.find((v) => v.id === visitId);
        if (!target) return prev;

        const nextVisits = prev.visits.map((v) =>
          v.id === visitId
            ? {
                ...v,
                evvCompliance: "Verified" as const,
                exceptionCategory: "None" as const,
                exceptionDetail:
                  overrideReason || "Pre-Billing QA Scrub approved by Agency Admin.",
                billingStatus: "Cleared" as const,
                billingHoldReason: undefined,
                signatureCaptured: true,
              }
            : v
        );

        const nextClaims = prev.claims.map((c) =>
          c.visitId === visitId
            ? { ...c, scrubStatus: "Passed" as const, scrubIssues: [] }
            : c
        );

        return {
          ...prev,
          visits: nextVisits,
          claims: nextClaims,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Visit",
              visitId,
              `Approved EVV QA Scrub for visit ${target.evvId}; cleared for billing.`
            ),
            ...prev.auditLogs,
          ],
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const transmitClaims837Batch = useCallback(() => {
    const ready = state.claims.filter(
      (c) => c.status === "Draft" && c.scrubStatus === "Passed"
    );
    const batchId = `BATCH-${Math.floor(8900 + Math.random() * 999)}`;
    const totalAmount = ready.reduce((s, c) => s + c.amount, 0);
    if (ready.length === 0) {
      return { batchId, count: 0, totalAmount: 0 };
    }

    const readyIds = new Set(ready.map((r) => r.id));
    const batchEntry: Billing837BatchEntry = {
      id: batchId,
      type: "X12 837P Professional",
      count: ready.length,
      amount: totalAmount,
      status: "Transmitted",
      date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      provider: "Waystar EDI",
    };
    commitState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        readyIds.has(c.id) ? { ...c, status: "Submitted" as const } : c
      ),
      billingBatches: [batchEntry, ...prev.billingBatches],
      auditLogs: [
        makeAuditEntry(
          "EXPORT",
          "Claim",
          batchId,
          `Transmitted X12 837P batch ${batchId} (${ready.length} claims, $${totalAmount}).`
        ),
        ...prev.auditLogs,
      ],
    }));

    return { batchId, count: ready.length, totalAmount };
  }, [commitState, makeAuditEntry, state.claims]);

  const reconcileEra835Batch = useCallback(() => {
    const candidates = state.claims.filter(
      (c) => c.status === "Submitted" || c.status === "Pending"
    );
    if (candidates.length === 0) {
      return { paidCount: 0, deniedCount: 0, totalPaid: 0 };
    }

    let paidCount = 0;
    let deniedCount = 0;
    let totalPaid = 0;

    commitState((prev) => {
      const nextClaims = prev.claims.map((c) => {
        if (c.status !== "Submitted" && c.status !== "Pending") return c;
        const missingAuth = !c.authNumber || c.scrubStatus === "Blocked";
        if (missingAuth) {
          deniedCount += 1;
          return {
            ...c,
            status: "Denied" as const,
            denialReason: "CO-197 Precertification/authorization absent or EVV hold",
            denialStatus: "Needs Action" as const,
          };
        }
        paidCount += 1;
        totalPaid += c.amount;
        return { ...c, status: "Paid" as const };
      });

      const eraId = `ERA-835-${String(Date.now()).slice(-4)}`;
      const eraEntry: Billing835EraEntry = {
        id: eraId,
        amount: totalPaid,
        paidCount,
        deniedCount,
        date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      return {
        ...prev,
        claims: nextClaims,
        billingEras: [eraEntry, ...prev.billingEras],
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Claim",
            eraId,
            `Auto-posted 835 ERA remittance: ${paidCount} Paid ($${totalPaid}), ${deniedCount} Denied.`
          ),
          ...prev.auditLogs,
        ],
      };
    });

    return { paidCount, deniedCount, totalPaid };
  }, [commitState, makeAuditEntry, state.claims]);

  const addClient = useCallback(
    (input: AdminClientInput): AgencyClient => {
      const id = `c-${Date.now()}`;
      const totalUnits = input.authorizedUnitsTotal ?? 120;
      const newClient: AgencyClient = {
        id,
        name: input.name.trim(),
        mrn: `MRN-${Math.floor(1000 + Math.random() * 8999)}`,
        address: input.address.trim() || "120 Care Way",
        cityStateZip: input.cityStateZip?.trim() || "Springfield, IL 62701",
        phone: input.phone.trim() || "(555) 201-4400",
        coords: { lat: 39.782, lng: -89.651 },
        medicaidIdMasked: `MCD-***-${Math.floor(1000 + Math.random() * 8999)}`,
        payer: input.payer,
        serviceCode: input.serviceCode || "T1019",
        serviceName: input.serviceName || "Personal Care Services",
        hourlyBillRate: input.hourlyBillRate ?? 34,
        authorizedUnitsTotal: totalUnits,
        authorizedUnitsRemaining: totalUnits,
        authNumber: input.authNumber || `AUTH-${Math.floor(1000 + Math.random() * 8999)}`,
        authExpiresInDays: 90,
        fallRiskLevel: input.fallRiskLevel || "Low",
        carePlanVersion: "v1.0",
        carePlanGoals: ["Maintain safe ADLs & medication adherence"],
        carePlanUpdatedAt: "Today",
      };
      commitState((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Client",
            id,
            `Admitted client ${id} (${newClient.payer} · ${newClient.serviceCode}).`
          ),
          ...prev.auditLogs,
        ],
      }));
      return newClient;
    },
    [commitState, makeAuditEntry]
  );

  const updateClient = useCallback(
    (clientId: string, updates: Partial<AgencyClient>) => {
      commitState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === clientId ? { ...c, ...updates } : c)),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Client",
            clientId,
            `Updated client profile / billing & authorization settings (${clientId}).`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [commitState, makeAuditEntry]
  );

  const deleteClient = useCallback(
    (clientId: string) => {
      commitState((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== clientId),
        visits: prev.visits.filter(
          (v) => v.clientId !== clientId || v.status === "Completed"
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Client",
            clientId,
            `Discharged & removed active client record ${clientId}.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [commitState, makeAuditEntry]
  );

  const addCaregiver = useCallback(
    (input: AdminCaregiverInput): AgencyCaregiver => {
      const id = `cg-${Date.now()}`;
      const newCg: AgencyCaregiver = {
        id,
        name: input.name.trim(),
        roleTitle: input.roleTitle || "Home Health Aide (HHA)",
        credentials:
          input.credentials && input.credentials.length > 0
            ? input.credentials
            : ["HHA", "CPR"],
        skills:
          input.skills && input.skills.length > 0
            ? input.skills
            : ["Personal Care", "CPR"],
        rating: 4.9,
        distanceMiles: 2.5,
        weeklyHoursScheduled: 0,
        maxWeeklyHours: input.maxWeeklyHours ?? 40,
        hourlyRate: input.hourlyRate ?? 22,
        homeCoords: { lat: 39.789, lng: -89.644 },
        complianceValid: input.complianceValid ?? true,
        certExpiresInDays: 180,
      };
      commitState((prev) => ({
        ...prev,
        caregivers: [newCg, ...prev.caregivers],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Compliance",
            id,
            `Added staff member ${id} (${newCg.roleTitle}) to active roster.`
          ),
          ...prev.auditLogs,
        ],
      }));
      return newCg;
    },
    [commitState, makeAuditEntry]
  );

  const updateCaregiver = useCallback(
    (caregiverId: string, updates: Partial<AgencyCaregiver>) => {
      commitState((prev) => ({
        ...prev,
        caregivers: prev.caregivers.map((cg) =>
          cg.id === caregiverId ? { ...cg, ...updates } : cg
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Compliance",
            caregiverId,
            `Updated caregiver record ${caregiverId} (pay/hours/compliance synced).`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [commitState, makeAuditEntry]
  );

  const deleteCaregiver = useCallback(
    (caregiverId: string) => {
      commitState((prev) => ({
        ...prev,
        caregivers: prev.caregivers.filter((cg) => cg.id !== caregiverId),
        visits: prev.visits.map((v) =>
          v.caregiverId === caregiverId && v.status !== "Completed"
            ? {
                ...v,
                caregiverId: null,
                status: "Unfilled" as const,
                exceptionDetail: "Assigned caregiver removed; shift reopened for dispatch.",
              }
            : v
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            caregiverId,
            `Removed caregiver ${caregiverId}; reopened active assigned shifts.`
          ),
          ...prev.auditLogs,
        ],
      }));
    },
    [commitState, makeAuditEntry]
  );

  const markNotificationRead = useCallback(
    (notifId: string) => {
      commitState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notifId ? { ...n, read: true } : n
        ),
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, [commitState]);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialAgencyStoreState();
    setState(fresh);
    try {
      localStorage.setItem(AGENCY_STORE_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  }, []);

  // =========================================================================
  // PATIENT & FAMILY PORTAL ACTIONS (HIPAA Audited & Cross-Portal Synced)
  // =========================================================================

  const submitPortalFeedback = useCallback(
    (input: {
      clientId: string;
      rating: number;
      category: string;
      description: string;
      isComplaint: boolean;
      requestCallback: boolean;
      attachmentName?: string;
    }): PortalFeedbackEntry => {
      const entryId = `fb-${Date.now()}`;
      const entry: PortalFeedbackEntry = {
        id: entryId,
        clientId: input.clientId,
        date: "Today",
        rating: input.rating,
        category: input.category,
        type: input.isComplaint ? "complaint" : "feedback",
        status: input.isComplaint ? "Being Reviewed" : "Submitted",
        description: input.description.trim(),
        requestCallback: input.requestCallback,
        attachmentName: input.attachmentName,
      };

      commitState((prev) => {
        const nextNotifications = input.isComplaint
          ? [
              {
                id: `notif-fb-${Date.now()}`,
                type: "warning" as const,
                title: `Formal Portal Complaint (${input.category})`,
                description: input.requestCallback
                  ? "Client/Family requested a supervisor callback within 24 hours."
                  : "Submitted for QA/Supervisor review.",
                timeLabel: "Just now",
                route: "/compliance",
                read: false,
              },
              ...prev.notifications,
            ]
          : prev.notifications;

        return {
          ...prev,
          portalFeedback: [entry, ...prev.portalFeedback],
          notifications: nextNotifications,
          auditLogs: [
            {
              ...makeAuditEntry(
                "CREATE",
                "Compliance",
                entryId,
                `Portal ${input.isComplaint ? "formal complaint" : "care feedback"} submitted for client ${input.clientId}.`
              ),
              status: input.isComplaint ? ("Flagged" as const) : ("Success" as const),
            },
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
      return entry;
    },
    [commitState, makeAuditEntry]
  );

  const ratePortalVisit = useCallback(
    (input: { visitId: string; rating: number; note: string }) => {
      const feedback: PortalVisitFeedback = {
        visitId: input.visitId,
        rating: input.rating,
        note: input.note.trim(),
        submittedAt: "Just now",
      };
      commitState((prev) => ({
        ...prev,
        portalVisitFeedback: {
          ...prev.portalVisitFeedback,
          [input.visitId]: feedback,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            input.visitId,
            `Patient submitted ${input.rating}-star rating for visit ${input.visitId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const signPortalDocument = useCallback(
    (docId: string, signedBy: string) => {
      commitState((prev) => ({
        ...prev,
        portalDocuments: prev.portalDocuments.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                needsSignature: false,
                signedAt: "Today",
                signedBy,
              }
            : doc
        ),
        portalTodos: prev.portalTodos.map((t) =>
          t.category === "document" ? { ...t, completed: true } : t
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Compliance",
            docId,
            `Electronic signature attested on portal document ${docId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const uploadPortalDocument = useCallback(
    (input: {
      clientId: string;
      name: string;
      type: PortalDocumentItem["type"];
      category: PortalDocumentItem["category"];
      fileSizeLabel: string;
    }): PortalDocumentItem => {
      const docId = `doc-${Date.now()}`;
      const newDoc: PortalDocumentItem = {
        id: docId,
        clientId: input.clientId,
        name: input.name,
        date: "Today",
        type: input.type,
        category: input.category,
        needsSignature: false,
        fileSizeLabel: input.fileSizeLabel,
        summaryText: "Uploaded securely via Patient Portal encrypted vault.",
      };
      commitState((prev) => ({
        ...prev,
        portalDocuments: [newDoc, ...prev.portalDocuments],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Compliance",
            docId,
            `Patient uploaded encrypted portal document ${docId} (${input.type}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
      return newDoc;
    },
    [commitState, makeAuditEntry]
  );

  const confirmPortalVisit = useCallback(
    (visitId: string) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v.id === visitId
            ? {
                ...v,
                patientConfirmed: true,
                patientConfirmedAt: "Confirmed today",
              }
            : v
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            visitId,
            `Patient confirmed scheduled visit ${visitId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const signPortalVisitEvv = useCallback(
    (visitId: string, signedBy: string) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v.id === visitId
            ? {
                ...v,
                signatureCaptured: true,
                patientEvvSigned: true,
                patientEvvSignedAt: `Signed today by ${signedBy}`,
              }
            : v
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            visitId,
            `Patient completed EVV arrival/visit verification signature for ${visitId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const requestPortalVisitChange = useCallback(
    (input: {
      clientId: string;
      visitId?: string;
      requestType: PortalScheduleRequest["requestType"];
      preferredDate?: string;
      preferredTimeWindow?: string;
      reason: string;
    }) => {
      const reqId = `sreq-${Date.now()}`;
      const newReq: PortalScheduleRequest = {
        id: reqId,
        clientId: input.clientId,
        visitId: input.visitId,
        requestType: input.requestType,
        preferredDate: input.preferredDate,
        preferredTimeWindow: input.preferredTimeWindow,
        reason: input.reason.trim(),
        status: "Pending Dispatch",
        createdAtLabel: "Just now",
      };

      commitState((prev) => ({
        ...prev,
        portalScheduleRequests: [newReq, ...prev.portalScheduleRequests],
        notifications: [
          {
            id: `notif-sched-${Date.now()}`,
            type: "info" as const,
            title: `Portal Schedule Request (${input.requestType})`,
            description: `Client ${input.clientId} requested a schedule update${input.preferredDate ? ` for ${input.preferredDate}` : ""}.`,
            timeLabel: "Just now",
            route: "/scheduler",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Visit",
            input.visitId ?? input.clientId,
            `Submitted portal schedule ${input.requestType} request (${reqId}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const logPortalMedicationAction = useCallback(
    (input: {
      visitId: string;
      medId: string;
      action: "took" | "declined" | "refill_requested";
      note?: string;
    }) => {
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v.id !== input.visitId
            ? v
            : {
                ...v,
                medications: v.medications.map((m) =>
                  m.id !== input.medId
                    ? m
                    : {
                        ...m,
                        status:
                          input.action === "refill_requested" ? m.status : input.action,
                        loggedAt: timeLabel,
                        note:
                          input.action === "refill_requested"
                            ? "Refill requested via Patient Portal"
                            : input.note?.trim() || m.note,
                      }
                ),
              }
        ),
        notifications:
          input.action === "refill_requested" || input.action === "declined"
            ? [
                {
                  id: `notif-med-${Date.now()}`,
                  type: input.action === "declined" ? ("warning" as const) : ("info" as const),
                  title:
                    input.action === "refill_requested"
                      ? "Patient Medication Refill Request"
                      : "Medication Declined / Side Effect Logged",
                  description: `Medication action logged on visit ${input.visitId}. Clinical RN notified.`,
                  timeLabel: "Just now",
                  route: "/clinical",
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "CarePlan",
            input.medId,
            `Patient logged medication event (${input.action}) for item ${input.medId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const reportPatientConcern = useCallback(
    (input: {
      clientId: string;
      clientName: string;
      whatChanged: string;
      urgency: "urgent_question" | "condition_change";
    }) => {
      const escId = `esc-pt-${Date.now()}`;
      commitState((prev) => ({
        ...prev,
        clinicalEscalations: [
          {
            id: escId,
            clientName: input.clientName,
            clientId: input.clientId,
            reporter: actorName,
            reporterRole: actorRole,
            whatChanged: input.whatChanged.trim(),
            timeReported: "Just now",
            type: input.urgency,
          },
          ...prev.clinicalEscalations,
        ],
        notifications: [
          {
            id: `notif-pt-esc-${Date.now()}`,
            type: "alert" as const,
            title: "Patient Health Concern Reported",
            description: `Self-reported ${input.urgency === "condition_change" ? "condition change" : "RN question"} queued for Clinical Supervisor review.`,
            timeLabel: "Just now",
            route: "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          {
            ...makeAuditEntry(
              "CREATE",
              "CarePlan",
              input.clientId,
              `Patient submitted clinical concern (${input.urgency}) -> ${escId}.`
            ),
            status: "Flagged" as const,
          },
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, actorRole, commitState, makeAuditEntry]
  );

  const togglePortalTodo = useCallback(
    (todoId: string) => {
      commitState((prev) => ({
        ...prev,
        portalTodos: prev.portalTodos.map((t) =>
          t.id === todoId ? { ...t, completed: !t.completed } : t
        ),
      }));
    },
    [commitState]
  );

  const addPortalPaymentMethod = useCallback(
    (input: {
      brand: PortalPaymentMethod["brand"];
      last4: string;
      expiry: string;
      cardholderName: string;
    }) => {
      const methodId = `pm-${Date.now()}`;
      const newMethod: PortalPaymentMethod = {
        id: methodId,
        brand: input.brand,
        last4: input.last4,
        expiry: input.expiry,
        cardholderName: input.cardholderName,
        isDefault: true,
      };
      commitState((prev) => ({
        ...prev,
        portalPaymentMethods: [
          newMethod,
          ...prev.portalPaymentMethods.map((m) => ({ ...m, isDefault: false })),
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Invoice",
            methodId,
            `Added tokenized payment method ending in ${input.last4}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const setDefaultPaymentMethod = useCallback(
    (methodId: string) => {
      commitState((prev) => ({
        ...prev,
        portalPaymentMethods: prev.portalPaymentMethods.map((m) => ({
          ...m,
          isDefault: m.id === methodId,
        })),
      }));
    },
    [commitState]
  );

  const updatePortalPreferences = useCallback(
    (updates: Partial<PortalUserPreferences>) => {
      commitState((prev) => ({
        ...prev,
        portalPreferences: {
          ...prev.portalPreferences,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            currentUser?.id ?? "portal-user",
            "Updated portal accessibility/notification preferences."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, currentUser?.id, makeAuditEntry]
  );

  const invitePortalFamilyMember = useCallback(
    (input: {
      clientId: string;
      name: string;
      relationship: string;
      email: string;
      accessLevel: PortalFamilyMemberAccess["accessLevel"];
    }) => {
      const famId = `fam-${Date.now()}`;
      commitState((prev) => ({
        ...prev,
        portalFamilyMembers: [
          ...prev.portalFamilyMembers,
          {
            id: famId,
            clientId: input.clientId,
            name: input.name.trim(),
            relationship: input.relationship,
            email: input.email.trim(),
            accessLevel: input.accessLevel,
            lastActive: "Pending Invitation",
          },
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Client",
            input.clientId,
            `Invited proxy/family member (${input.accessLevel}) for client ${input.clientId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const updatePortalFamilyAccess = useCallback(
    (memberId: string, accessLevel: PortalFamilyMemberAccess["accessLevel"]) => {
      commitState((prev) => ({
        ...prev,
        portalFamilyMembers: prev.portalFamilyMembers.map((m) =>
          m.id === memberId ? { ...m, accessLevel } : m
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Client",
            memberId,
            `Updated family proxy access level to ${accessLevel}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const removePortalFamilyMember = useCallback(
    (memberId: string) => {
      commitState((prev) => ({
        ...prev,
        portalFamilyMembers: prev.portalFamilyMembers.filter((m) => m.id !== memberId),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Client",
            memberId,
            `Revoked family proxy access for member ${memberId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const submitCoppaPrivacyRequest = useCallback(
    (input: {
      clientId: string;
      requestType: "export" | "expungement";
      reason?: string;
    }) => {
      commitState((prev) => ({
        ...prev,
        notifications: [
          {
            id: `notif-coppa-${Date.now()}`,
            type: "info" as const,
            title:
              input.requestType === "expungement"
                ? "HIPAA/COPPA Record Deletion Request"
                : "HIPAA/COPPA Data Export Requested",
            description: `Compliance Officer review queued for client ${input.clientId}.`,
            timeLabel: "Just now",
            route: "/compliance",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            input.requestType === "export" ? "EXPORT" : "UPDATE",
            "Compliance",
            input.clientId,
            `Submitted ${input.requestType} privacy request via Portal (HIPAA/COPPA).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  // =========================================================================
  // CAREGIVER PORTAL LIVE SYNC ACTIONS
  // =========================================================================

  const saveCaregiverAvailability = useCallback(
    (availability: Record<string, boolean>) => {
      commitState((prev) => ({
        ...prev,
        caregiverAvailability: availability,
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            currentUser?.id ?? "cg-101",
            "Updated caregiver weekly availability matrix for scheduler dispatch."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, currentUser?.id, makeAuditEntry]
  );

  const submitCaregiverTimeOff = useCallback(
    (input: {
      caregiverId: string;
      startDate: string;
      endDate: string;
      reason: string;
    }): CaregiverTimeOffEntry => {
      const reqId = `to-${Date.now()}`;
      const newReq: CaregiverTimeOffEntry = {
        id: reqId,
        caregiverId: input.caregiverId,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason.trim(),
        status: "Pending",
        submittedAt: new Date().toISOString().split("T")[0],
      };

      commitState((prev) => ({
        ...prev,
        caregiverTimeOff: [newReq, ...prev.caregiverTimeOff],
        hrActionQueue: [
          {
            id: `hr-to-${Date.now()}`,
            title: `Time-Off Request (${input.startDate} to ${input.endDate})`,
            subtitle: `${actorName} • ${input.reason}`,
            candidateOrCaregiverName: actorName,
            priority: "normal",
            category: "time_off",
            actionLabel: "Review in HR",
            relatedId: input.caregiverId,
          },
          ...prev.hrActionQueue,
        ],
        notifications: [
          {
            id: `notif-to-${Date.now()}`,
            type: "info" as const,
            title: "Caregiver Time-Off Requested",
            description: `${actorName} requested time off (${input.startDate} – ${input.endDate}).`,
            timeLabel: "Just now",
            route: "/caregivers/time-off",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Session",
            reqId,
            `Caregiver submitted time-off request (${input.startDate} to ${input.endDate}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));

      return newReq;
    },
    [actorName, commitState, makeAuditEntry]
  );

  const updateCaregiverSettings = useCallback(
    (
      updates: Partial<CaregiverPreferences> & {
        name?: string;
        roleTitle?: string;
        caregiverId?: string;
      }
    ) => {
      const { name, roleTitle, caregiverId, ...prefUpdates } = updates;
      commitState((prev) => ({
        ...prev,
        caregiverPreferences: {
          ...prev.caregiverPreferences,
          ...prefUpdates,
        },
        caregivers:
          caregiverId && (name || roleTitle)
            ? prev.caregivers.map((cg) =>
                cg.id === caregiverId
                  ? {
                      ...cg,
                      name: name ?? cg.name,
                      roleTitle: roleTitle ?? cg.roleTitle,
                    }
                  : cg
              )
            : prev.caregivers,
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            caregiverId ?? "cg-101",
            "Updated caregiver profile, EVV geofence & accessibility settings."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const saveVisitVitals = useCallback(
    (
      visitId: string,
      vitals: { bp?: string; hr?: string; temp?: string; pain?: string }
    ) => {
      commitState((prev) => ({
        ...prev,
        visits: prev.visits.map((v) =>
          v.id === visitId ? { ...v, vitals: { ...v.vitals, ...vitals } } : v
        ),
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Visit",
            visitId,
            `Recorded point-of-care vitals for visit ${visitId}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const reportCaregiverConditionChange = useCallback(
    (input: {
      clientId: string;
      clientName: string;
      whatChanged: string;
      type: "condition_change" | "urgent_question";
    }) => {
      const escId = `esc-cg-${Date.now()}`;
      commitState((prev) => ({
        ...prev,
        clinicalEscalations: [
          {
            id: escId,
            clientName: input.clientName,
            clientId: input.clientId,
            reporter: actorName,
            reporterRole: "CNA / Field Caregiver",
            whatChanged: input.whatChanged.trim(),
            timeReported: "Just now",
            type: input.type,
          },
          ...prev.clinicalEscalations,
        ],
        notifications: [
          {
            id: `notif-cg-esc-${Date.now()}`,
            type: "alert" as const,
            title: "Field Caregiver Condition Change Alert",
            description: `${actorName} escalated clinical observation for client ${input.clientId}.`,
            timeLabel: "Just now",
            route: "/clinical",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          {
            ...makeAuditEntry(
              "CREATE",
              "CarePlan",
              input.clientId,
              `Field caregiver escalated ${input.type} -> ${escId}.`
            ),
            status: "Flagged" as const,
          },
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry]
  );

  const uploadCaregiverComplianceDoc = useCallback(
    (caregiverId: string, docName: string) => {
      commitState((prev) => ({
        ...prev,
        caregiverPreferences: {
          ...prev.caregiverPreferences,
          tbClearanceUploaded: true,
          tbClearanceUploadedAt: "Submitted Today",
        },
        caregivers: prev.caregivers.map((cg) =>
          cg.id === caregiverId
            ? { ...cg, complianceValid: true, certExpiresInDays: Math.max(cg.certExpiresInDays, 365) }
            : cg
        ),
        notifications: [
          {
            id: `notif-cred-${Date.now()}`,
            type: "success" as const,
            title: "Caregiver Compliance Document Uploaded",
            description: `${actorName} uploaded "${docName}" for HR & QA verification.`,
            timeLabel: "Just now",
            route: "/hr/caregivers",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Compliance",
            caregiverId,
            `Uploaded compliance clearance document (${docName}).`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry]
  );

  const updateVisitSchedule = useCallback(
    (input: {
      visitId: string;
      visitDate?: string;
      visitDateLabel?: string;
      scheduledStart?: string;
      scheduledEnd?: string;
      caregiverId?: string | null;
      status?: AgencyShiftStatus;
      dispatchInstructions?: string;
    }) => {
      commitState((prev) => {
        const target = prev.visits.find((v) => v.id === input.visitId);
        if (!target) return prev;

        const prevCgId = target.caregiverId;
        const nextCgId = input.caregiverId !== undefined ? input.caregiverId : target.caregiverId;
        const nextStatus: AgencyShiftStatus =
          input.status ?? (nextCgId ? target.status === "Unfilled" ? "Scheduled" : target.status : "Unfilled");

        const nextCaregivers =
          prevCgId !== nextCgId
            ? prev.caregivers.map((c) => {
                if (c.id === nextCgId) {
                  return { ...c, weeklyHoursScheduled: c.weeklyHoursScheduled + target.scheduledHours };
                }
                if (prevCgId && c.id === prevCgId) {
                  return {
                    ...c,
                    weeklyHoursScheduled: Math.max(0, c.weeklyHoursScheduled - target.scheduledHours),
                  };
                }
                return c;
              })
            : prev.caregivers;

        const nextVisits = prev.visits.map((v) => {
          if (v.id !== input.visitId) return v;
          return {
            ...v,
            visitDate: input.visitDate ?? v.visitDate,
            visitDateLabel:
              input.visitDateLabel ??
              (input.visitDate && input.visitDate !== v.visitDate ? input.visitDate : v.visitDateLabel),
            scheduledStart: input.scheduledStart ?? v.scheduledStart,
            scheduledEnd: input.scheduledEnd ?? v.scheduledEnd,
            caregiverId: nextCgId,
            status: nextStatus,
            dispatchInstructions:
              input.dispatchInstructions !== undefined
                ? input.dispatchInstructions
                : v.dispatchInstructions,
            auditHistory: [
              createAuditEvent({
                actorName,
                actorRole,
                actionType: "RESOLUTION_SAVED",
                summary: `Updated schedule window/assignment (${input.scheduledStart ?? v.scheduledStart}–${input.scheduledEnd ?? v.scheduledEnd}).`,
              }),
              ...v.auditHistory,
            ],
          };
        });

        return {
          ...prev,
          visits: nextVisits,
          caregivers: nextCaregivers,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Visit",
              input.visitId,
              `Updated scheduled visit details for ${input.visitId}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, actorRole, commitState, makeAuditEntry]
  );

  const reviewPortalScheduleRequest = useCallback(
    (
      requestId: string,
      decision: "Approved" | "Declined" | "Reviewed",
      reviewerNote?: string
    ) => {
      commitState((prev) => {
        const req = prev.portalScheduleRequests.find((r) => r.id === requestId);
        if (!req) return prev;

        let nextVisits = prev.visits;
        if (decision === "Approved" && req.visitId) {
          if (req.requestType === "reschedule") {
            const parts = req.preferredTimeWindow?.split("-").map((s) => s.trim()) ?? [];
            nextVisits = prev.visits.map((v) =>
              v.id === req.visitId
                ? {
                    ...v,
                    visitDate: req.preferredDate || v.visitDate,
                    visitDateLabel: req.preferredDate ? req.preferredDate : v.visitDateLabel,
                    scheduledStart: parts[0] || v.scheduledStart,
                    scheduledEnd: parts[1] || v.scheduledEnd,
                    patientConfirmed: true,
                    exceptionDetail: `Rescheduled per Client Request (${req.preferredDate ?? v.visitDateLabel}).`,
                  }
                : v
            );
          } else if (req.requestType === "cancel") {
            nextVisits = prev.visits.map((v) =>
              v.id === req.visitId
                ? {
                    ...v,
                    status: "Call-Off" as const,
                    callOffReason: `Client requested cancellation: ${req.reason}`,
                    calledOffByName: "Client Portal Request",
                    calledOffAt: "Just now",
                  }
                : v
            );
          }
        }

        const client = prev.clients.find((c) => c.id === req.clientId);
        return {
          ...prev,
          visits: nextVisits,
          portalScheduleRequests: prev.portalScheduleRequests.map((r) =>
            r.id === requestId
              ? {
                  ...r,
                  status: decision,
                  reviewerNote: reviewerNote?.trim() || r.reviewerNote,
                  reviewedAtLabel: "Reviewed Today",
                }
              : r
          ),
          notifications: [
            {
              id: `notif-psr-${Date.now()}`,
              type: decision === "Approved" ? "success" : "info",
              title: `Schedule Request ${decision}`,
              description: `Dispatch marked ${req.requestType} request for ${client?.name ?? "Client"} as ${decision}.`,
              timeLabel: "Just now",
              route: "/portal/schedule",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Visit",
              req.visitId ?? req.clientId,
              `Dispatch ${decision} portal schedule request (${req.requestType}).`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const reviewCaregiverTimeOff = useCallback(
    (
      timeOffId: string,
      decision: "Approved" | "Denied",
      reviewerNote?: string
    ) => {
      commitState((prev) => {
        const req = prev.caregiverTimeOff.find((t) => t.id === timeOffId);
        if (!req) return prev;
        const cg = prev.caregivers.find((c) => c.id === req.caregiverId);

        return {
          ...prev,
          caregiverTimeOff: prev.caregiverTimeOff.map((t) =>
            t.id === timeOffId
              ? {
                  ...t,
                  status: decision,
                  reviewerNote: reviewerNote?.trim() || `Processed by ${actorName}`,
                }
              : t
          ),
          notifications: [
            {
              id: `notif-to-rev-${Date.now()}`,
              type: decision === "Approved" ? "success" : "warning",
              title: `Time-Off Request ${decision}`,
              description: `${cg?.name ?? "Caregiver"} PTO (${req.startDate}–${req.endDate}) was ${decision.toLowerCase()}.`,
              timeLabel: "Just now",
              route: "/caregiver/schedule",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Session",
              req.caregiverId,
              `Scheduler ${decision} caregiver time-off ${timeOffId}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const toggleRecurringPatternPause = useCallback(
    (clientId: string) => {
      commitState((prev) => {
        const exists = prev.pausedRecurringClientIds.includes(clientId);
        const nextPaused = exists
          ? prev.pausedRecurringClientIds.filter((id) => id !== clientId)
          : [...prev.pausedRecurringClientIds, clientId];
        return {
          ...prev,
          pausedRecurringClientIds: nextPaused,
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Visit",
              clientId,
              `${exists ? "Resumed" : "Paused"} recurring shift cadence for client ${clientId}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const updateSchedulerSettings = useCallback(
    (updates: Partial<SchedulerSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        schedulerSettings: {
          ...prev.schedulerSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            "scheduler-settings",
            "Updated Smart Dispatch ranking weights, OT thresholds, and territory settings."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const claimInboundReferral = useCallback(
    (referralId: string) => {
      commitState((prev) => {
        const target = prev.referrals.find((r) => r.id === referralId);
        if (!target) return prev;

        return {
          ...prev,
          referrals: prev.referrals.map((r) =>
            r.id === referralId
              ? {
                  ...r,
                  assignedCoordinator: { name: actorName },
                  stage: r.stage === "Referral Received" ? "Contact Attempted" : r.stage,
                  partnerStatus: r.partnerStatus === "Received" ? "Under Review" : r.partnerStatus,
                  daysInStage: 0,
                  communications: [
                    {
                      id: `comm-claim-${Date.now()}`,
                      timestamp: new Date().toISOString(),
                      author: actorName,
                      type: "note" as const,
                      content: `Claimed inbound referral for intake coordinator follow-up.`,
                    },
                    ...r.communications,
                  ],
                }
              : r
          ),
          auditLogs: [
            makeAuditEntry("UPDATE", "Client", referralId, `Coordinator claimed inbound referral ${referralId}.`),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const verifyReferralEligibilityAndAuth = useCallback(
    (input: {
      referralId: string;
      payer: string;
      authNumber?: string;
      authorizedHours?: number;
      verified: boolean;
    }) => {
      commitState((prev) => {
        const target = prev.referrals.find((r) => r.id === input.referralId);
        if (!target) return prev;
        const hrs = input.authorizedHours ?? target.insurance?.authorizedHours ?? 24;

        return {
          ...prev,
          referrals: prev.referrals.map((r) =>
            r.id === input.referralId
              ? {
                  ...r,
                  stage: input.verified && (r.stage === "Referral Received" || r.stage === "Contact Attempted" || r.stage === "Insurance Verification")
                    ? "Clinical Review"
                    : r.stage,
                  partnerStatus: input.verified ? "Under Review" : "Additional Info Requested",
                  authorizationStatus: input.verified ? "Approved" : "Pending",
                  daysInStage: 0,
                  insurance: {
                    payer: input.payer || r.insurance?.payer || "Medicare",
                    status: input.verified ? "Verified" : "Denied",
                    authorizedHours: hrs,
                    verificationDate: new Date().toISOString(),
                  },
                  communications: [
                    {
                      id: `comm-270-${Date.now()}`,
                      timestamp: new Date().toISOString(),
                      author: actorName,
                      type: "note" as const,
                      content: input.verified
                        ? `270/271 Eligibility Verified (${input.payer}) • ${hrs} hrs authorized${input.authNumber ? ` • Auth ${input.authNumber}` : ""}.`
                        : `270/271 Payer Verification flagged issue for ${input.payer}.`,
                    },
                    ...r.communications,
                  ],
                }
              : r
          ),
          notifications: [
            {
              id: `notif-elig-${Date.now()}`,
              type: input.verified ? "success" : "warning",
              title: input.verified ? "Payer Eligibility Verified (270/271)" : "Payer Verification Exception",
              description: `${target.clientName}: ${input.payer} (${hrs}h/wk authorized). Ready for Clinical & Billing auth sync.`,
              timeLabel: "Just now",
              route: "/billing/authorizations",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Authorization",
              input.referralId,
              `Verified payer eligibility (${input.verified ? "Verified" : "Denied"}) for referral ${input.referralId}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const updateReferralDocumentStatus = useCallback(
    (input: {
      referralId: string;
      docName: string;
      action: "efax_hospital" | "sms_family" | "verify_upload";
    }) => {
      commitState((prev) => {
        const target = prev.referrals.find((r) => r.id === input.referralId);
        if (!target) return prev;

        const isUpload = input.action === "verify_upload";
        const newDocStatus: "Uploaded" | "Verified" = isUpload ? "Verified" : "Uploaded";
        const actionMsg =
          input.action === "efax_hospital"
            ? `Sent HIPAA eFax document request to discharging hospital for "${input.docName}".`
            : input.action === "sms_family"
              ? `Sent secure SMS e-Sign upload link to patient/family for "${input.docName}".`
              : `Uploaded & verified "${input.docName}" into Intake compliance packet.`;

        return {
          ...prev,
          referrals: prev.referrals.map((r) => {
            if (r.id !== input.referralId) return r;
            const hasDoc = r.documents.some((d) => d.name === input.docName);
            const nextDocs = hasDoc
              ? r.documents.map((d) =>
                  d.name === input.docName
                    ? { ...d, status: newDocStatus, uploadDate: new Date().toISOString() }
                    : d
                )
              : r.documents;
            const nextConsents = r.consents.map((c) =>
              c.name === input.docName && isUpload
                ? { ...c, signed: true, date: new Date().toISOString() }
                : c
            );
            return {
              ...r,
              documents: nextDocs,
              consents: nextConsents,
              communications: [
                {
                  id: `comm-doc-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  author: actorName,
                  type: input.action === "sms_family" ? ("text" as const) : ("note" as const),
                  content: actionMsg,
                },
                ...r.communications,
              ],
            };
          }),
          auditLogs: [
            makeAuditEntry("UPDATE", "Client", input.referralId, actionMsg),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [actorName, commitState, makeAuditEntry]
  );

  const reassignSupervisoryRn = useCallback(
    (visitId: string, rnName: string) => {
      commitState((prev) => {
        const target = prev.supervisoryVisits.find((v) => v.id === visitId);
        return {
          ...prev,
          supervisoryVisits: prev.supervisoryVisits.map((v) =>
            v.id === visitId ? { ...v, assignedRn: rnName } : v
          ),
          referrals: target
            ? prev.referrals.map((r) =>
                r.id === target.clientId && r.assessment
                  ? {
                      ...r,
                      assessment: { ...r.assessment, assignedAssessor: rnName },
                    }
                  : r
              )
            : prev.referrals,
          auditLogs: [
            makeAuditEntry("UPDATE", "Compliance", visitId, `Reassigned RN assessor to ${rnName}.`),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const mergeDuplicateReferral = useCallback(
    (referralId: string) => {
      commitState((prev) => ({
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === referralId
            ? {
                ...r,
                isPossibleDuplicate: false,
                duplicateMatches: [],
                communications: [
                  {
                    id: `comm-merge-${Date.now()}`,
                    timestamp: new Date().toISOString(),
                    author: actorName,
                    type: "note" as const,
                    content: "Verified patient identity & cleared potential duplicate alert.",
                  },
                  ...r.communications,
                ],
              }
            : r
        ),
        auditLogs: [
          makeAuditEntry("UPDATE", "Client", referralId, `Resolved possible duplicate flag on ${referralId}.`),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [actorName, commitState, makeAuditEntry]
  );

  const updateIntakeSettings = useCallback(
    (updates: Partial<IntakeSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        intakeSettings: {
          ...prev.intakeSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            "intake-settings",
            "Updated Intake triage SLA, RN auto-assignment, and notification preferences."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const updateCaregiverHrStatus = useCallback(
    (input: {
      caregiverId: string;
      newStatus: "Active" | "Onboarding" | "Leave of Absence" | "Terminated";
      reasonCode: string;
      effectiveDate: string;
      exitInterview?: {
        wouldRehire: boolean;
        primaryReason: string;
        exitNotes: string;
      };
    }) => {
      commitState((prev) => {
        const target = prev.caregivers.find((c) => c.id === input.caregiverId);
        const isEligible = input.newStatus === "Active";
        const newSeparation: HrSeparationEntry | null =
          input.newStatus === "Terminated"
            ? {
                id: `sep-${Date.now()}`,
                caregiverName: target?.name ?? input.caregiverId,
                role: target?.roleTitle ?? "Caregiver",
                effectiveDate: input.effectiveDate || new Date().toISOString().split("T")[0],
                type:
                  input.reasonCode.toLowerCase().includes("policy") ||
                  input.reasonCode.toLowerCase().includes("involuntary") ||
                  input.reasonCode.toLowerCase().includes("no-show")
                    ? "Involuntary"
                    : "Voluntary",
                reasonCode: input.exitInterview?.primaryReason || input.reasonCode,
                wouldRehire: input.exitInterview?.wouldRehire ?? true,
                exitNotes: input.exitInterview?.exitNotes,
              }
            : null;

        return {
          ...prev,
          caregivers: prev.caregivers.map((cg) =>
            cg.id === input.caregiverId
              ? {
                  ...cg,
                  hrStatus: input.newStatus,
                  hrStatusReason: input.reasonCode,
                  complianceValid: isEligible,
                }
              : cg
          ),
          hrSeparations: newSeparation
            ? [newSeparation, ...prev.hrSeparations]
            : prev.hrSeparations,
          notifications: [
            {
              id: `notif-hr-status-${Date.now()}`,
              type: isEligible ? ("success" as const) : ("warning" as const),
              title: `Caregiver Status: ${input.newStatus}`,
              description: `${target?.name ?? input.caregiverId} status changed to ${input.newStatus} (${input.reasonCode}) — Scheduler eligibility updated.`,
              timeLabel: "Just now",
              route: "/scheduler/caregivers",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Compliance",
              input.caregiverId,
              `HR status set to ${input.newStatus} (${input.reasonCode}) effective ${input.effectiveDate}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const verifyAndRenewCredential = useCallback(
    (watchItemId: string, newExpiryDate = "2027-07-31") => {
      commitState((prev) => {
        const target = prev.credentialWatchlist.find((w) => w.id === watchItemId);
        if (!target) return prev;
        return {
          ...prev,
          credentialWatchlist: prev.credentialWatchlist.filter((w) => w.id !== watchItemId),
          caregivers: prev.caregivers.map((cg) =>
            cg.id === target.caregiverId || cg.name.toLowerCase() === target.caregiverName.toLowerCase()
              ? {
                  ...cg,
                  complianceValid: true,
                  certExpiresInDays: 365,
                  hrStatus: cg.hrStatus === "Terminated" ? "Terminated" : "Active",
                }
              : cg
          ),
          notifications: [
            {
              id: `notif-cred-renew-${Date.now()}`,
              type: "success",
              title: "Credential Renewed & Verified",
              description: `${target.caregiverName} (${target.credentialType}) verified through ${newExpiryDate} — dispatch clearance restored.`,
              timeLabel: "Just now",
              route: "/caregiver/profile",
              read: false,
            },
            ...prev.notifications,
          ],
          auditLogs: [
            makeAuditEntry(
              "UPDATE",
              "Compliance",
              target.caregiverId,
              `Verified and renewed ${target.credentialType} for ${target.caregiverName} until ${newExpiryDate}.`
            ),
            ...prev.auditLogs,
          ].slice(0, 150),
        };
      });
    },
    [commitState, makeAuditEntry]
  );

  const updateHrSettings = useCallback(
    (updates: Partial<HrSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        hrSettings: {
          ...prev.hrSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            "hr-settings",
            "Updated HR portal profile, recruiting alerts, and preferences."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const postPatientResponsibilityInvoice = useCallback(
    (input: { claimId: string; amount: number; note?: string }): AgencyPrivatePayInvoice | null => {
      const claim = state.claims.find((c) => c.id === input.claimId);
      if (!claim) return null;
      const linkedVisit = claim.visitId
        ? state.visits.find((v) => v.id === claim.visitId)
        : undefined;
      const matchedClient =
        (linkedVisit ? state.clients.find((c) => c.id === linkedVisit.clientId) : undefined) ??
        state.clients.find((c) => c.name.toLowerCase() === claim.patientName.toLowerCase());
      const prefix = state.billingSettings.invoicePrefix || "INV-";
      const invId = `${prefix}${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
      const newInvoice: AgencyPrivatePayInvoice = {
        id: invId,
        clientId: matchedClient?.id ?? claim.id,
        clientName: claim.patientName,
        visitIds: claim.visitId ? [claim.visitId] : [],
        visitCount: 1,
        totalHours: Math.max(1, Math.round(input.amount / 30)),
        amount: Math.max(1, input.amount),
        status: "Sent",
        scheduledDateLabel: state.billingSettings.invoiceTerm || "Net 30",
        createdAtIso: new Date().toISOString(),
      };

      commitState((prev) => ({
        ...prev,
        invoices: [newInvoice, ...prev.invoices],
        notifications: [
          {
            id: `notif-copay-${Date.now()}`,
            type: "info",
            title: "Patient Responsibility Statement Issued",
            description: `${invId} ($${newInvoice.amount.toFixed(2)}) posted from claim ${claim.id} to Client Portal billing.`,
            timeLabel: "Just now",
            route: "/portal/billing",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "CREATE",
            "Invoice",
            invId,
            `Posted patient responsibility invoice ${invId} ($${newInvoice.amount}) from claim ${claim.id}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
      return newInvoice;
    },
    [
      commitState,
      makeAuditEntry,
      state.billingSettings.invoicePrefix,
      state.billingSettings.invoiceTerm,
      state.claims,
      state.clients,
      state.visits,
    ]
  );

  const updateBillingSettings = useCallback(
    (updates: Partial<BillingSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        billingSettings: {
          ...prev.billingSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            "billing-settings",
            "Updated organization tax/NPI, invoicing terms, and payment gateway configuration."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  const logFieldCoachingNote = useCallback(
    (caregiverId: string, note: string): FieldCoachingNoteEntry | null => {
      const trimmed = note.trim();
      if (!trimmed) return null;
      const cg = state.caregivers.find((c) => c.id === caregiverId);
      const entry: FieldCoachingNoteEntry = {
        id: `fcn-${Date.now()}`,
        caregiverId,
        caregiverName: cg?.name ?? caregiverId,
        note: trimmed,
        author: state.fieldSupervisorSettings.name || actorName,
        createdAtLabel: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      commitState((prev) => ({
        ...prev,
        fieldCoachingNotes: [entry, ...prev.fieldCoachingNotes],
        notifications: [
          {
            id: `notif-fcn-${Date.now()}`,
            type: "info",
            title: "Field Coaching Note Logged",
            description: `${entry.caregiverName}: ${trimmed}`,
            timeLabel: "Just now",
            route: "/caregiver/messages",
            read: false,
          },
          ...prev.notifications,
        ],
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Compliance",
            caregiverId,
            `Field Supervisor logged coaching feedback for ${entry.caregiverName}.`
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
      return entry;
    },
    [actorName, commitState, makeAuditEntry, state.caregivers, state.fieldSupervisorSettings.name]
  );

  const updateFieldSupervisorSettings = useCallback(
    (updates: Partial<FieldSupervisorSettingsConfig>) => {
      commitState((prev) => ({
        ...prev,
        fieldSupervisorSettings: {
          ...prev.fieldSupervisorSettings,
          ...updates,
        },
        auditLogs: [
          makeAuditEntry(
            "UPDATE",
            "Session",
            "field-supervisor-settings",
            "Updated Field Supervisor territory cadence, EVV exception rules, and alerts."
          ),
          ...prev.auditLogs,
        ].slice(0, 150),
      }));
    },
    [commitState, makeAuditEntry]
  );

  return (
    <AgencyStoreContext.Provider
      value={{
        state,
        isHydrated,
        getClientById,
        getCaregiverById,
        getRankedCandidates,
        createShift,
        assignShift,
        autoAssignBestCaregiver,
        autoFillAllUnfilled,
        triggerCallOff,
        acceptBackfillOffer,
        clockInVisit,
        toggleVisitTask,
        skipVisitTask,
        logVisitMedication,
        applyVoiceNoteToVisit,
        clockOutVisit,
        resolveEvvException,
        autoResolveMinorEvv,
        moveClaimStatus,
        releaseClearedClaimsBatch,
        generateAiAppealDraft,
        submitPartnerReferral,
        createIntakeReferral,
        updateReferral,
        autoTriagePendingReferrals,
        scheduleReferralAssessment,
        admitReferralToActiveCare,
        declineOrReferOutReferral,
        acknowledgeEscalation,
        triageClinicalEscalation,
        completeCarePlanReview,
        markCarePlanMdSigned,
        completeSupervisoryVisit,
        scheduleSupervisoryVisit,
        coSignVisitNote,
        updateClinicalSettings,
        createQaAudit,
        resolveQaFinding,
        reportIncident,
        resolveRestrictedIncident,
        submitStateReport,
        verifyComplianceDocument,
        addCandidate,
        updateCandidate,
        autoClearAndHireEligibleCandidates,
        resolveHrActionItem,
        sendCredentialReminder,
        publishLmsCourse,
        archiveLmsCourse,
        completeCaregiverCourse,
        submitFieldEvaluation,
        resolveFieldFinding,
        executeBriefingAction,
        simulateOutOfRadiusException,
        simulateUrgentHospitalReferral,
        simulateCaregiverFallIncident,
        simulateHrCandidateHire,
        simulateFieldFindingEscalation,
        logAuditEvent,
        updateVisitStatus,
        queueOfflineEvvClock,
        syncOfflineEvvQueue,
        syncCarePlanToClientVisits,
        requestAuthorizationRenewal,
        createClientAuthorization,
        processDraftInvoices,
        markInvoicePaid,
        sendConversationMessage,
        createConversationThread,
        markConversationRead,
        updatePartnerOrgProfile,
        addPartnerTeamMember,
        updatePartnerTeamMemberRole,
        removePartnerTeamMember,
        respondToPartnerReferralInfo,
        addClient,
        updateClient,
        deleteClient,
        addCaregiver,
        updateCaregiver,
        deleteCaregiver,
        createClaim,
        updateClaim,
        deleteClaim,
        autoGenerateClaimsFromCompletedVisits,
        approveVisitForBilling,
        transmitClaims837Batch,
        reconcileEra835Batch,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
        submitPortalFeedback,
        ratePortalVisit,
        signPortalDocument,
        uploadPortalDocument,
        confirmPortalVisit,
        signPortalVisitEvv,
        requestPortalVisitChange,
        logPortalMedicationAction,
        reportPatientConcern,
        togglePortalTodo,
        addPortalPaymentMethod,
        setDefaultPaymentMethod,
        updatePortalPreferences,
        invitePortalFamilyMember,
        updatePortalFamilyAccess,
        removePortalFamilyMember,
        submitCoppaPrivacyRequest,
        saveCaregiverAvailability,
        submitCaregiverTimeOff,
        updateCaregiverSettings,
        saveVisitVitals,
        reportCaregiverConditionChange,
        uploadCaregiverComplianceDoc,
        updateVisitSchedule,
        reviewPortalScheduleRequest,
        reviewCaregiverTimeOff,
        toggleRecurringPatternPause,
        updateSchedulerSettings,
        claimInboundReferral,
        verifyReferralEligibilityAndAuth,
        updateReferralDocumentStatus,
        reassignSupervisoryRn,
        mergeDuplicateReferral,
        updateIntakeSettings,
        updateCaregiverHrStatus,
        verifyAndRenewCredential,
        updateHrSettings,
        postPatientResponsibilityInvoice,
        updateBillingSettings,
        logFieldCoachingNote,
        updateFieldSupervisorSettings,
      }}
    >
      {children}
    </AgencyStoreContext.Provider>
  );
}

export function useAgencyStore() {
  const ctx = useContext(AgencyStoreContext);
  if (!ctx) {
    throw new Error("useAgencyStore must be used within an AgencyStoreProvider");
  }
  return ctx;
}
