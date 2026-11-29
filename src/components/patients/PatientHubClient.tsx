"use client";

import React, { useMemo } from "react";
import { notFound } from "next/navigation";
import { mockPatients, Patient } from "@/lib/patients/mockData";
import { PatientHeader } from "@/components/patients/PatientHeader";
import { PatientTabs } from "@/components/patients/PatientTabs";
import { useAgencyStore } from "@/lib/store/AgencyStoreContext";
import { AgencyClient } from "@/types/agency";

function buildPatientFromAgencyClient(
  client: AgencyClient,
  visits: ReturnType<typeof useAgencyStore>["state"]["visits"],
  caregivers: ReturnType<typeof useAgencyStore>["state"]["caregivers"]
): Patient {
  const clientVisits = visits.filter((v) => v.clientId === client.id);
  const caregiverMap = new Map(caregivers.map((cg) => [cg.id, cg]));

  const clientProfileMeta: Record<string, { dob: string; age: number; gender: string; pcp: string }> = {
    "cl-eleanor": { dob: "1945-04-12", age: 81, gender: "Female", pcp: "Dr. Sarah Jenkins, MD" },
    "cl-robert": { dob: "1948-09-19", age: 78, gender: "Male", pcp: "Dr. Michael Patel, MD" },
    "cl-mabel": { dob: "1943-11-04", age: 82, gender: "Female", pcp: "Dr. Elena Morales, MD" },
    "cl-dorothy": { dob: "1951-02-28", age: 75, gender: "Female", pcp: "Dr. Sarah Jenkins, MD" },
  };
  const profileMeta = clientProfileMeta[client.id] ?? {
    dob: "1950-06-15",
    age: 76,
    gender: "Not Specified",
    pcp: "Dr. Sarah Jenkins, MD",
  };

  const uniqueMedMap = new Map<string, typeof clientVisits[number]["medications"][number]>();
  for (const v of clientVisits) {
    for (const m of v.medications) {
      if (!uniqueMedMap.has(m.medicationName)) {
        uniqueMedMap.set(m.medicationName, m);
      }
    }
  }
  const scheduledMeds = Array.from(uniqueMedMap.values()).map((m, idx) => ({
    id: m.id || `med-${client.id}-${idx}`,
    name: m.medicationName,
    prescriber: profileMeta.pcp,
    dosage: m.dosage,
    frequency: m.scheduleTime,
    started: m.loggedAt || "Active Care Plan",
  }));

  const marStatuses = clientVisits.flatMap((v) => v.medications.map((m) => m.status));
  const mapMarStatus = (s?: "pending" | "reminded" | "took" | "declined"): "taken" | "missed" | "pending" | "na" => {
    if (s === "took" || s === "reminded") return "taken";
    if (s === "declined") return "missed";
    if (s === "pending") return "pending";
    return "na";
  };

  return {
    id: client.id,
    name: client.name,
    status: "Active",
    age: profileMeta.age,
    address: `${client.address}, ${client.cityStateZip}`,
    primaryDiagnosis: `${client.serviceName} (${client.serviceCode})`,
    riskLevel: client.fallRiskLevel,
    intakeStatus: "Admitted",
    safetyAlerts: {
      dnr: "Full Code",
      isolationProtocols: [],
    },
    demographics: {
      dob: profileMeta.dob,
      gender: profileMeta.gender,
      phone: client.phone,
      email: "portal-verified@homepulse.com",
      preferredLanguage: "English",
      emergencyContacts: [
        { name: `${client.name.split(" ")[0]} Authorized POA`, relation: "Family POA", phone: client.phone },
      ],
    },
    insurance: {
      primary: client.payer,
      policyNumber: client.medicaidIdMasked,
      groupNumber: client.authNumber,
      authorizationStatus: `${client.authorizedUnitsRemaining}/${client.authorizedUnitsTotal} units (${client.authExpiresInDays}d left)`,
    },
    careTeam: {
      pcp: profileMeta.pcp,
      specialists: ["Home Health RN Supervisor"],
      caseManager: { name: "Rachel Miller, RN" },
      primaryCaregivers: Array.from(
        new Set(
          clientVisits
            .map((v) => (v.caregiverId ? caregiverMap.get(v.caregiverId)?.name : undefined))
            .filter(Boolean) as string[]
        )
      ).map((name) => ({ name })),
    },
    riskSummary: {
      fallRisk: { level: client.fallRiskLevel, lastAssessment: "Today" },
      medicationRisk: { level: "Medium", lastAssessment: "Today" },
      cognitiveStatus: { level: "Low", lastAssessment: "Today" },
    },
    recentActivity: clientVisits.slice(0, 5).map((v) => ({
      id: v.id,
      type: "visit",
      title: `${v.evvId} — ${v.status} (${v.evvCompliance})`,
      timestamp: `${v.visitDateLabel} ${v.scheduledStart}`,
      message: v.visitNotes || v.exceptionDetail,
    })),
    carePlan: {
      approval: {
        signer: "Rachel Miller, RN",
        date: client.carePlanUpdatedAt
          ? new Date(client.carePlanUpdatedAt).toLocaleDateString()
          : "Active",
      },
      problems: (client.carePlanGoals ?? [
        "Maintain safe home ambulation & zero falls",
        "100% medication reminder adherence",
      ]).map((goal, idx) => ({
        id: `goal-${idx}`,
        title: goal,
        targetDate: "60-Day Review",
        status: "On track" as const,
      })),
      tasks: (clientVisits[0]?.tasks ?? []).map((t) => ({
        id: t.id,
        task: t.title,
        frequency: "Every Visit",
        assigned: "Assigned Caregiver",
        lastCompleted: t.completed ? "Today" : "Pending",
        nextDue: "Today",
      })),
      versionHistory: { revisions: 2 },
    },
    visits: {
      upcoming: clientVisits
        .filter((v) => v.status !== "Completed")
        .map((v) => ({
          id: v.id,
          date: v.visitDateLabel,
          time: `${v.scheduledStart} - ${v.scheduledEnd}`,
          staff: (v.caregiverId && caregiverMap.get(v.caregiverId)?.name) || "Unassigned",
          duration: `${v.scheduledHours}h`,
          status: "pending" as const,
          type: "Scheduled" as const,
        })),
      history: clientVisits
        .filter((v) => v.status === "Completed")
        .map((v) => ({
          id: v.id,
          date: v.visitDateLabel,
          time: `${v.clockInTime ?? v.scheduledStart} - ${v.clockOutTime ?? v.scheduledEnd}`,
          staff: (v.caregiverId && caregiverMap.get(v.caregiverId)?.name) || "Caregiver",
          duration: `${v.scheduledHours}h`,
          status: v.evvCompliance === "Exception" ? ("flagged" as const) : ("verified" as const),
          type: "Completed" as const,
        })),
    },
    medications: {
      scheduled:
        scheduledMeds.length > 0
          ? scheduledMeds
          : [
              {
                id: `med-${client.id}-default`,
                name: "Daily Maintenance Regimen (See Care Plan)",
                prescriber: profileMeta.pcp,
                dosage: "As Prescribed",
                frequency: "Daily",
                started: "Active Care Plan",
              },
            ],
      prn: [],
      mar: {
        dates: ["D-6", "D-5", "D-4", "D-3", "D-2", "Yest", "Today"],
        am: [
          "taken",
          "taken",
          "taken",
          marStatuses[0] ? mapMarStatus(marStatuses[0]) : "taken",
          "taken",
          "taken",
          marStatuses[1] ? mapMarStatus(marStatuses[1]) : "pending",
        ],
        noon: ["na", "taken", "taken", "na", "taken", "taken", "na"],
        pm: [
          "taken",
          "taken",
          marStatuses[2] ? mapMarStatus(marStatuses[2]) : "taken",
          "taken",
          "taken",
          "taken",
          "pending",
        ],
        night: ["na", "na", "na", "na", "na", "na", "na"],
      },
    },
  };
}

export function PatientHubClient({ patientId }: { patientId: string }) {
  const { state } = useAgencyStore();

  const patient = useMemo(() => {
    const agencyClient = state.clients.find((c) => c.id === patientId);
    if (agencyClient) {
      return buildPatientFromAgencyClient(agencyClient, state.visits, state.caregivers);
    }
    return mockPatients[patientId] ?? null;
  }, [patientId, state.clients, state.visits, state.caregivers]);

  if (!patient) {
    notFound();
  }

  return (
    <div className="w-full">
      <PatientHeader patient={patient} />
      <PatientTabs patient={patient} />
    </div>
  );
}
