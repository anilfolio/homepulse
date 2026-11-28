export interface AgencyProfileSettings {
  legalName: string;
  dbaName: string;
  npi: string;
  taxId: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface ServiceLineItem {
  id: string;
  code: string;
  name: string;
  type: "Non-Medical" | "Medical";
  billRate: number;
  payRate: number;
  status: "Active" | "Inactive";
}

export interface PayerItem {
  id: string;
  name: string;
  type: "Government" | "Commercial MCO" | "Direct";
  clearinghouse: string;
  status: "Active" | "Pending";
}

export interface EvvStateConfig {
  id: string;
  stateName: string;
  aggregator: string;
  providerId: string;
  status: "Connected" | "Pending";
  alertThresholdHours: number;
}

export interface AgencyMasterSettings {
  profile: AgencyProfileSettings;
  serviceLines: ServiceLineItem[];
  payers: PayerItem[];
  evvConfigs: EvvStateConfig[];
}

const STORAGE_KEY = "homepulse_agency_master_settings_v1";

export const DEFAULT_AGENCY_MASTER_SETTINGS: AgencyMasterSettings = {
  profile: {
    legalName: "HomePulse LLC",
    dbaName: "HomePulse Care",
    npi: "1234567890",
    taxId: "12-3456789",
    streetAddress: "100 Healthcare Blvd, Suite 200",
    city: "Springfield",
    state: "IL",
    zipCode: "62701",
  },
  serviceLines: [
    { id: "svc-1", code: "T1019", name: "Personal Care Services", type: "Non-Medical", billRate: 32, payRate: 21, status: "Active" },
    { id: "svc-2", code: "S9122", name: "Home Health Aide", type: "Medical", billRate: 38, payRate: 24, status: "Active" },
    { id: "svc-3", code: "G0156", name: "Skilled Nursing (RN)", type: "Medical", billRate: 85, payRate: 55, status: "Active" },
    { id: "svc-4", code: "S5120", name: "Chore & Homemaker", type: "Non-Medical", billRate: 28, payRate: 18, status: "Inactive" },
  ],
  payers: [
    { id: "pay-1", name: "Medicaid (State Waiver)", type: "Government", clearinghouse: "Waystar", status: "Active" },
    { id: "pay-2", name: "BlueCross BlueShield MCO", type: "Commercial MCO", clearinghouse: "Change Healthcare", status: "Active" },
    { id: "pay-3", name: "Private Pay", type: "Direct", clearinghouse: "Stripe", status: "Active" },
    { id: "pay-4", name: "Aetna Better Health", type: "Commercial MCO", clearinghouse: "Waystar", status: "Pending" },
  ],
  evvConfigs: [
    {
      id: "evv-il",
      stateName: "Illinois (Primary)",
      aggregator: "HHAeXchange",
      providerId: "PRV-849201",
      status: "Connected",
      alertThresholdHours: 48,
    },
  ],
};

export function loadAgencyMasterSettings(): AgencyMasterSettings {
  if (typeof window === "undefined") return DEFAULT_AGENCY_MASTER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AGENCY_MASTER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AgencyMasterSettings>;
    return {
      profile: { ...DEFAULT_AGENCY_MASTER_SETTINGS.profile, ...parsed.profile },
      serviceLines:
        Array.isArray(parsed.serviceLines) && parsed.serviceLines.length > 0
          ? parsed.serviceLines
          : DEFAULT_AGENCY_MASTER_SETTINGS.serviceLines,
      payers:
        Array.isArray(parsed.payers) && parsed.payers.length > 0
          ? parsed.payers
          : DEFAULT_AGENCY_MASTER_SETTINGS.payers,
      evvConfigs:
        Array.isArray(parsed.evvConfigs) && parsed.evvConfigs.length > 0
          ? parsed.evvConfigs
          : DEFAULT_AGENCY_MASTER_SETTINGS.evvConfigs,
    };
  } catch {
    return DEFAULT_AGENCY_MASTER_SETTINGS;
  }
}

export function saveAgencyMasterSettings(settings: AgencyMasterSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event("homepulse-settings-updated"));
  } catch {
    // Ignore storage quota issues safely
  }
}
