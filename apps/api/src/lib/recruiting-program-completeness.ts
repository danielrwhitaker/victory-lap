export type RecruitingProgramDataStatus =
  | "verified_program"
  | "official_results"
  | "identity_enriched"
  | "directory_only";

export type RecruitingProgramEntryBandStatus = "verified" | "estimated" | "missing";

export type RecruitingProgramContactLevel =
  | "coach_and_admissions"
  | "coach_only"
  | "admissions_only"
  | "website_only"
  | "limited";

export type RecruitingProgramCompletenessTier = "complete" | "strong" | "developing" | "minimal";

export type RecruitingProgramCompletenessSignal =
  | "missing_entry_bands"
  | "missing_direct_contacts"
  | "missing_admissions_contact"
  | "missing_current_roster"
  | "missing_program_notes"
  | "missing_reviews";

export function determineRecruitingContactLevel(program: {
  website?: string | null;
  coachContactEmail?: string | null;
  admissionsContactEmail?: string | null;
  admissionsContactUrl?: string | null;
}): RecruitingProgramContactLevel {
  const hasCoach = Boolean(program.coachContactEmail);
  const hasAdmissions = Boolean(program.admissionsContactEmail || program.admissionsContactUrl);
  const hasWebsite = Boolean(program.website);

  if (hasCoach && hasAdmissions) {
    return "coach_and_admissions";
  }

  if (hasCoach) {
    return "coach_only";
  }

  if (hasAdmissions) {
    return "admissions_only";
  }

  if (hasWebsite) {
    return "website_only";
  }

  return "limited";
}

export function calculateRecruitingProgramCompleteness(input: {
  dataStatus: RecruitingProgramDataStatus;
  entryBandStatus: RecruitingProgramEntryBandStatus;
  contactLevel: RecruitingProgramContactLevel;
  currentMemberCount: number;
  reviewCount: number;
  verifiedReviewCount: number;
  claimedMemberCount: number;
  rosterSize: number;
  hasCrossCountryFocus: boolean;
  hasCultureNote: boolean;
}): {
  score: number;
  tier: RecruitingProgramCompletenessTier;
  missingSignals: RecruitingProgramCompletenessSignal[];
} {
  let score = 0;

  score +=
    input.dataStatus === "verified_program"
      ? 22
      : input.dataStatus === "official_results"
        ? 18
        : input.dataStatus === "identity_enriched"
          ? 13
          : 8;

  score +=
    input.entryBandStatus === "verified" ? 24 : input.entryBandStatus === "estimated" ? 14 : 0;

  score +=
    input.contactLevel === "coach_and_admissions"
      ? 24
      : input.contactLevel === "coach_only" || input.contactLevel === "admissions_only"
        ? 18
        : input.contactLevel === "website_only"
          ? 10
          : 0;

  score += input.currentMemberCount > 0 ? 10 : 0;
  score += input.rosterSize > 0 ? 4 : 0;
  score += input.reviewCount > 0 ? 4 : 0;
  score += input.verifiedReviewCount > 0 ? 2 : 0;
  score += input.claimedMemberCount > 0 ? 2 : 0;
  score += input.hasCrossCountryFocus ? 5 : 0;
  score += input.hasCultureNote ? 3 : 0;

  const missingSignals: RecruitingProgramCompletenessSignal[] = [];

  if (input.entryBandStatus === "missing") {
    missingSignals.push("missing_entry_bands");
  }

  if (input.contactLevel === "limited" || input.contactLevel === "website_only") {
    missingSignals.push("missing_direct_contacts");
  }

  if (input.contactLevel === "coach_only" || input.contactLevel === "website_only" || input.contactLevel === "limited") {
    missingSignals.push("missing_admissions_contact");
  }

  if (input.currentMemberCount === 0) {
    missingSignals.push("missing_current_roster");
  }

  if (!input.hasCrossCountryFocus || !input.hasCultureNote) {
    missingSignals.push("missing_program_notes");
  }

  if (input.reviewCount === 0) {
    missingSignals.push("missing_reviews");
  }

  const boundedScore = Math.max(0, Math.min(100, score));
  const tier: RecruitingProgramCompletenessTier =
    boundedScore >= 85 ? "complete" : boundedScore >= 65 ? "strong" : boundedScore >= 40 ? "developing" : "minimal";

  return {
    score: boundedScore,
    tier,
    missingSignals
  };
}

export function calculateProgramEnrichmentPriority(input: {
  dataStatus: RecruitingProgramDataStatus;
  entryBandStatus: RecruitingProgramEntryBandStatus;
  contactLevel: RecruitingProgramContactLevel;
  currentMemberCount: number;
  completenessScore: number;
}): number {
  let priority = (100 - input.completenessScore) * 0.45;

  priority += input.entryBandStatus === "missing" ? 18 : input.entryBandStatus === "estimated" ? 8 : 0;
  priority +=
    input.contactLevel === "limited"
      ? 18
      : input.contactLevel === "website_only"
        ? 12
        : input.contactLevel === "coach_only" || input.contactLevel === "admissions_only"
          ? 6
          : 0;
  priority += input.dataStatus === "directory_only" ? 8 : input.dataStatus === "identity_enriched" ? 4 : 0;
  priority += input.currentMemberCount === 0 ? 5 : 0;

  return Math.max(0, Math.min(100, Math.round(priority)));
}
