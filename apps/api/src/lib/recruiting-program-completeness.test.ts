import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateProgramEnrichmentPriority,
  calculateRecruitingProgramCompleteness,
  determineRecruitingContactLevel
} from "./recruiting-program-completeness.js";

test("determineRecruitingContactLevel differentiates direct contacts from website-only records", () => {
  assert.equal(
    determineRecruitingContactLevel({
      website: "https://pepperdinewaves.com",
      coachContactEmail: "xc@pepperdine.edu",
      admissionsContactEmail: "admission@pepperdine.edu"
    }),
    "coach_and_admissions"
  );

  assert.equal(
    determineRecruitingContactLevel({
      website: "https://example.edu"
    }),
    "website_only"
  );

  assert.equal(
    determineRecruitingContactLevel({
      website: "https://example.edu",
      coachContactEmail: "coach@example.edu",
      admissionsContactUrl: "https://example.edu/admissions/contact"
    }),
    "coach_and_admissions"
  );
});

test("calculateRecruitingProgramCompleteness rewards richer athlete-facing program pages", () => {
  const result = calculateRecruitingProgramCompleteness({
    dataStatus: "official_results",
    entryBandStatus: "estimated",
    contactLevel: "coach_and_admissions",
    currentMemberCount: 28,
    reviewCount: 4,
    verifiedReviewCount: 2,
    claimedMemberCount: 3,
    rosterSize: 38,
    hasCrossCountryFocus: true,
    hasCultureNote: true
  });

  assert.equal(result.tier, "complete");
  assert.ok(result.score >= 85);
  assert.deepEqual(result.missingSignals, []);
});

test("calculateRecruitingProgramCompleteness identifies thin directory-only records", () => {
  const result = calculateRecruitingProgramCompleteness({
    dataStatus: "directory_only",
    entryBandStatus: "missing",
    contactLevel: "limited",
    currentMemberCount: 0,
    reviewCount: 0,
    verifiedReviewCount: 0,
    claimedMemberCount: 0,
    rosterSize: 0,
    hasCrossCountryFocus: false,
    hasCultureNote: false
  });

  assert.equal(result.tier, "minimal");
  assert.ok(result.missingSignals.includes("missing_entry_bands"));
  assert.ok(result.missingSignals.includes("missing_direct_contacts"));
  assert.ok(result.missingSignals.includes("missing_current_roster"));
});

test("calculateProgramEnrichmentPriority prioritizes missing contacts and missing bands", () => {
  const priority = calculateProgramEnrichmentPriority({
    dataStatus: "directory_only",
    entryBandStatus: "missing",
    contactLevel: "limited",
    currentMemberCount: 0,
    completenessScore: 21
  });

  assert.ok(priority >= 80);
});
