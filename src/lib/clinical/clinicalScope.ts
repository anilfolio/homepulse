import { AgencyShiftVisit, ClinicalSettingsConfig } from "@/types/agency";
import { Incident } from "@/types/incidents";

export const CLINICAL_INCIDENT_TYPES = new Set<string>([
  "Fall",
  "Medication Error",
  "Emergency",
  "Hospital Transfer",
]);

/**
 * Shared HIPAA Minimum Necessary scope filter for CLINICAL_SUPERVISOR_RN across
 * Clinical Dashboard KPIs, Incident Review Queue, and Incidents Management page.
 */
export function filterClinicalSupervisorIncidents(incidents: Incident[]): Incident[] {
  return incidents.filter(
    (inc) => CLINICAL_INCIDENT_TYPES.has(inc.type) || Boolean(inc.isRestricted)
  );
}

/**
 * Parses systolic pressure from blood pressure notation such as "162/94".
 */
export function parseSystolicBp(bp?: string): number | null {
  if (!bp) return null;
  const match = bp.trim().match(/^(\d{2,3})/);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

/**
 * Evaluates captured caregiver point-of-care vitals against active Clinical Settings thresholds.
 */
export function isVitalAbnormal(
  vitals: AgencyShiftVisit["vitals"],
  settings: ClinicalSettingsConfig
): { abnormal: boolean; reasons: string[] } {
  if (!vitals) return { abnormal: false, reasons: [] };

  const reasons: string[] = [];
  const highSys = Number(settings.bpHighSystolic) || 160;
  const lowSys = Number(settings.bpLowSystolic) || 90;

  const systolic = parseSystolicBp(vitals.bp);
  if (systolic !== null) {
    if (systolic >= highSys) {
      reasons.push(`Elevated systolic BP (${vitals.bp} >= ${highSys})`);
    } else if (systolic <= lowSys) {
      reasons.push(`Low systolic BP (${vitals.bp} <= ${lowSys})`);
    }
  }

  if (vitals.temp) {
    const tempVal = Number.parseFloat(vitals.temp);
    if (Number.isFinite(tempVal) && tempVal >= 100.4) {
      reasons.push(`Fever alert (${vitals.temp}°F)`);
    }
  }

  if (vitals.pain) {
    const painMatch = vitals.pain.match(/(\d{1,2})/);
    if (painMatch) {
      const painVal = Number(painMatch[1]);
      if (Number.isFinite(painVal) && painVal >= 7) {
        reasons.push(`High pain score (${vitals.pain})`);
      }
    }
  }

  return {
    abnormal: reasons.length > 0,
    reasons,
  };
}
