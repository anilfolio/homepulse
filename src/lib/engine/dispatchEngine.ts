import {
  AgencyCaregiver,
  AgencyClient,
  AgencyShiftVisit,
  RankedCaregiverCandidate,
  SchedulerSettingsConfig,
} from "@/types/agency";

export interface DispatchRankingOptions {
  maxTravelRadius?: number;
  overtimeWarningHours?: number;
  rankingWeight?: SchedulerSettingsConfig["rankingWeight"];
  skillWeight?: SchedulerSettingsConfig["skillWeight"];
}

/**
 * Ranks caregivers for a given shift using configurable multi-factor scoring
 * aligned with live Scheduler Settings preferences.
 */
export function rankCaregiversForShift(
  shift: Pick<AgencyShiftVisit, "requiredSkills" | "scheduledHours" | "caregiverId">,
  _client: AgencyClient | undefined,
  caregivers: AgencyCaregiver[],
  options: DispatchRankingOptions = {}
): RankedCaregiverCandidate[] {
  const maxTravel = options.maxTravelRadius ?? 10;
  const rankingWeight = options.rankingWeight ?? "Proximity";
  const skillWeight = options.skillWeight ?? "Strict";
  const otWarnLimit = options.overtimeWarningHours ?? 40;

  return caregivers
    .map((cg) => {
      const matchingSkills = shift.requiredSkills.filter(
        (skill) =>
          cg.skills.some((s) => s.toLowerCase() === skill.toLowerCase()) ||
          cg.credentials.some((c) => c.toLowerCase() === skill.toLowerCase())
      );
      const missingSkills = shift.requiredSkills.filter(
        (skill) => !matchingSkills.includes(skill)
      );

      const skillRatio =
        shift.requiredSkills.length > 0
          ? matchingSkills.length / shift.requiredSkills.length
          : 1;
      const skillCap = skillWeight === "Strict" ? 45 : 35;
      const missingPenalty = skillWeight === "Strict" ? 12 : 6;
      const skillScore = Math.round(skillRatio * skillCap) - missingSkills.length * missingPenalty;

      const distanceMultiplier = rankingWeight === "Proximity" ? 38 : 26;
      const distanceScore =
        cg.distanceMiles <= maxTravel
          ? Math.max(4, Math.round(distanceMultiplier - cg.distanceMiles * 3.5))
          : Math.max(-10, Math.round(10 - (cg.distanceMiles - maxTravel) * 4));

      const ratingMultiplier = rankingWeight === "Rating" ? 24 : 15;
      const ratingScore = Math.round((cg.rating / 5) * ratingMultiplier);
      const complianceScore = cg.complianceValid ? 10 : -45;

      const projectedHours = cg.weeklyHoursScheduled + shift.scheduledHours;
      const effectiveCap = Math.min(cg.maxWeeklyHours, otWarnLimit);
      const overtimeRisk = projectedHours > effectiveCap;
      const overtimePenalty = overtimeRisk
        ? rankingWeight === "OvertimeAvoidance"
          ? 34
          : 25
        : 0;

      const rawScore =
        skillScore + distanceScore + ratingScore + complianceScore - overtimePenalty;
      const matchScore = Math.max(10, Math.min(99, rawScore));

      const reasons: string[] = [];
      if (missingSkills.length === 0) {
        reasons.push("100% required skill match");
      } else {
        reasons.push(`Missing: ${missingSkills.join(", ")}`);
      }
      reasons.push(
        cg.distanceMiles > maxTravel
          ? `${cg.distanceMiles.toFixed(1)} mi (over ${maxTravel} mi target)`
          : `${cg.distanceMiles.toFixed(1)} mi away`
      );
      if (overtimeRisk) {
        reasons.push(`Overtime warning (> ${effectiveCap}h)`);
      } else {
        reasons.push("Within regular hours");
      }
      if (!cg.complianceValid) {
        reasons.push("Compliance hold");
      }

      return {
        caregiver: cg,
        matchScore,
        overtimeRisk,
        matchingSkills,
        missingSkills,
        reasons,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}
