import { prisma } from "../db/client.js";
import { buildPersonNameAliases, buildPersonNameLookupKeys, buildProgramCanonicalKey, normalizeCatalogText } from "../lib/program-catalog.js";

export type PublicResultsImportMark = {
  eventName: string;
  mark: string;
  sourceUrl?: string;
  sourceLabel?: string;
  importedAt?: string;
};

export type PublicResultsImportAthlete = {
  sourceAthleteId?: string;
  athleteUrl?: string;
  displayName: string;
  classYear?: string;
  marks: PublicResultsImportMark[];
};

export type PublicResultsImportPayload = {
  programId?: string;
  schoolName?: string;
  level?: "college" | "pro";
  division?: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  state?: string;
  catalogSource?: string;
  catalogSourceId?: string;
  sourceType?: string;
  sourceLabel: string;
  athletes: PublicResultsImportAthlete[];
};

type ProgramCoachStaffRecord = {
  name?: string;
};

function buildImportedResultsMemberId(programId: string, displayName: string): string {
  return `${programId}:results-member:${normalizeCatalogText(displayName)}`;
}

function buildImportedResultsMarkId(memberProfileId: string, eventName: string, sourceType: string): string {
  return `${memberProfileId}:mark:${normalizeCatalogText(eventName)}:${normalizeCatalogText(sourceType)}`;
}

function inferEventGroup(eventName: string): string {
  const normalized = eventName.toLowerCase();

  if (normalized.includes("xc")) {
    return "Cross Country";
  }
  if (normalized.includes("steeple")) {
    return "Steeple";
  }
  if (
    normalized.includes("800") ||
    normalized.includes("1000") ||
    normalized.includes("1200") ||
    normalized.includes("1500") ||
    normalized.includes("mile")
  ) {
    return "Middle Distance";
  }
  if (
    normalized.includes("3000") ||
    normalized.includes("3200") ||
    normalized.includes("5000") ||
    normalized.includes("5k") ||
    normalized.includes("10000") ||
    normalized.includes("10k")
  ) {
    return "Distance";
  }

  return "Track";
}

function inferEventFocus(marks: PublicResultsImportMark[]): string {
  const counts = new Map<string, number>();

  for (const mark of marks) {
    const group = inferEventGroup(mark.eventName);
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }

  return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? "Distance";
}

function dedupeMarks(marks: PublicResultsImportMark[]): PublicResultsImportMark[] {
  const marksByEvent = new Map<string, PublicResultsImportMark>();

  for (const mark of marks) {
    const normalizedKey = normalizeCatalogText(mark.eventName);
    if (!normalizedKey || !mark.mark.trim()) {
      continue;
    }

    if (!marksByEvent.has(normalizedKey)) {
      marksByEvent.set(normalizedKey, mark);
    }
  }

  return [...marksByEvent.values()];
}

function mergeResultsAthletes(athletes: PublicResultsImportAthlete[]): PublicResultsImportAthlete[] {
  const athletesByKey = new Map<string, PublicResultsImportAthlete>();

  for (const athlete of athletes) {
    const dedupeKey =
      athlete.sourceAthleteId?.trim() ||
      athlete.athleteUrl?.trim() ||
      normalizeCatalogText(`${athlete.displayName}:${athlete.classYear ?? ""}`);

    const existing = athletesByKey.get(dedupeKey);
    if (!existing) {
      athletesByKey.set(dedupeKey, {
        sourceAthleteId: athlete.sourceAthleteId,
        athleteUrl: athlete.athleteUrl,
        displayName: athlete.displayName,
        classYear: athlete.classYear,
        marks: [...athlete.marks]
      });
      continue;
    }

    existing.sourceAthleteId ??= athlete.sourceAthleteId;
    existing.athleteUrl ??= athlete.athleteUrl;

    if (!existing.classYear && athlete.classYear) {
      existing.classYear = athlete.classYear;
    }
    if (athlete.displayName.length > existing.displayName.length) {
      existing.displayName = athlete.displayName;
    }

    existing.marks.push(...athlete.marks);
  }

  const mergedByIdentity = [...athletesByKey.values()].map((athlete) => ({
    ...athlete,
    marks: dedupeMarks(athlete.marks)
  }));
  const athletesByNameAndYear = new Map<string, PublicResultsImportAthlete>();

  for (const athlete of mergedByIdentity) {
    const normalizedDisplayName = normalizeCatalogText(athlete.displayName);
    const nameYearKey = athlete.classYear ? `${normalizedDisplayName}:${normalizeCatalogText(athlete.classYear)}` : "";

    if (!nameYearKey) {
      const fallbackIdentityKey =
        athlete.sourceAthleteId ??
        athlete.athleteUrl ??
        `${normalizedDisplayName}:${athlete.marks.map((mark) => `${mark.eventName}:${mark.mark}`).join("|")}`;
      athletesByNameAndYear.set(`${normalizedDisplayName}:${fallbackIdentityKey}`, athlete);
      continue;
    }

    const existing = athletesByNameAndYear.get(nameYearKey);
    if (!existing) {
      athletesByNameAndYear.set(nameYearKey, athlete);
      continue;
    }

    existing.marks.push(...athlete.marks);
    existing.marks = dedupeMarks(existing.marks);
    existing.sourceAthleteId ??= athlete.sourceAthleteId;
    existing.athleteUrl ??= athlete.athleteUrl;
  }

  return [...athletesByNameAndYear.values()].map((athlete) => ({
    ...athlete,
    marks: dedupeMarks(athlete.marks)
  }));
}

function tokenizeName(value: string): string[] {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9\s-]+/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
}

const FIRST_NAME_EQUIVALENTS: string[][] = [
  ["alexander", "alex"],
  ["alexandria", "alex", "lexi", "lexie"],
  ["addison", "addy"],
  ["aubrey", "aubry"],
  ["elizabeth", "liz", "lizzy", "lizzie", "lizzee", "beth", "betsy", "eliza"],
  ["gabriel", "gabe"],
  ["gabriella", "gabi", "gabby"],
  ["isabelle", "issy", "izzy"],
  ["jacob", "jake"],
  ["jacqueline", "jackie"],
  ["joseph", "joe", "joey"],
  ["joshua", "josh"],
  ["margaret", "maggie", "meg", "marge"],
  ["madeline", "madelyn", "maddie", "maddy"],
  ["matthew", "matt"],
  ["nathaniel", "nathan", "nate"],
  ["natnael", "nati"],
  ["nicholas", "nick"],
  ["patrick", "pat"],
  ["samuel", "sam"],
  ["sofia", "sophia"],
  ["theodore", "theo", "ted"],
  ["william", "will", "bill", "billy"]
];

function buildFirstNameVariants(value: string): string[] {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const variants = new Set([normalized]);

  for (const group of FIRST_NAME_EQUIVALENTS) {
    if (group.includes(normalized)) {
      for (const variant of group) {
        variants.add(variant);
      }
    }
  }

  if (normalized.includes("-")) {
    const tokens = normalized.split("-");
    tokens.forEach((token, tokenIndex) => {
      for (const group of FIRST_NAME_EQUIVALENTS) {
        if (!group.includes(token)) {
          continue;
        }

        for (const variant of group) {
          const expandedTokens = [...tokens];
          expandedTokens[tokenIndex] = variant;
          variants.add(expandedTokens.join("-"));
        }
      }
    });
  }

  return [...variants];
}

function areFirstNamesCompatible(left: string, right: string): boolean {
  if (left === right || left.startsWith(right) || right.startsWith(left)) {
    return true;
  }

  if (left.length >= 4 && right.length >= 4 && levenshteinDistance(left, right) <= 1) {
    return true;
  }

  const leftVariants = buildFirstNameVariants(left);
  const rightVariants = new Set(buildFirstNameVariants(right));
  return leftVariants.some((variant) => rightVariants.has(variant) || [...rightVariants].some((candidate) => levenshteinDistance(variant, candidate) <= 1));
}

function levenshteinDistance(left: string, right: string): number {
  if (left === right) {
    return 0;
  }
  if (!left.length) {
    return right.length;
  }
  if (!right.length) {
    return left.length;
  }

  const matrix = Array.from({ length: left.length + 1 }, () => new Array<number>(right.length + 1).fill(0));

  for (let leftIndex = 0; leftIndex <= left.length; leftIndex += 1) {
    matrix[leftIndex][0] = leftIndex;
  }
  for (let rightIndex = 0; rightIndex <= right.length; rightIndex += 1) {
    matrix[0][rightIndex] = rightIndex;
  }

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      matrix[leftIndex][rightIndex] = Math.min(
        matrix[leftIndex][rightIndex - 1] + 1,
        matrix[leftIndex - 1][rightIndex] + 1,
        matrix[leftIndex - 1][rightIndex - 1] + substitutionCost
      );

      if (
        leftIndex > 1 &&
        rightIndex > 1 &&
        left[leftIndex - 1] === right[rightIndex - 2] &&
        left[leftIndex - 2] === right[rightIndex - 1]
      ) {
        matrix[leftIndex][rightIndex] = Math.min(
          matrix[leftIndex][rightIndex],
          matrix[leftIndex - 2][rightIndex - 2] + 1
        );
      }
    }
  }

  return matrix[left.length][right.length];
}

function buildSurnameVariants(value: string): string[] {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const variants = new Set([normalized]);
  for (const token of normalized.split("-").map((part) => part.trim()).filter(Boolean)) {
    variants.add(token);
  }

  return [...variants];
}

function hasCompatibleLastName(leftTokens: string[], rightTokens: string[]): boolean {
  if (leftTokens.length < 2 || rightTokens.length < 2) {
    return false;
  }

  const leftLast = leftTokens[leftTokens.length - 1];
  const rightLast = rightTokens[rightTokens.length - 1];
  const leftVariants = buildSurnameVariants(leftLast);
  const rightVariants = buildSurnameVariants(rightLast);

  return leftVariants.some((leftVariant) =>
    rightVariants.some((rightVariant) => {
      const distance = levenshteinDistance(leftVariant, rightVariant);
      return (
        leftVariant === rightVariant ||
        distance <= 1 ||
        (leftVariant.length >= 8 && rightVariant.length >= 8 && distance <= 2)
      );
    })
  );
}

function findLooseRosterMatch<TMember extends { displayName: string; nameAliases: string[] }>(
  athleteDisplayName: string,
  rosterMembers: TMember[]
): TMember | undefined {
  const normalizedDisplayName = normalizeCatalogText(athleteDisplayName);
  if (normalizedDisplayName) {
    const exactCandidates = rosterMembers.filter((member) =>
      [member.displayName, ...member.nameAliases].some(
        (alias) => normalizeCatalogText(alias) === normalizedDisplayName
      )
    );

    if (exactCandidates.length === 1) {
      return exactCandidates[0];
    }
  }

  const athleteTokens = tokenizeName(athleteDisplayName);
  if (athleteTokens.length < 2) {
    return undefined;
  }

  const athleteFirst = athleteTokens[0];
  const candidates = rosterMembers.filter((member) =>
    [member.displayName, ...member.nameAliases].some((alias) => {
      const aliasTokens = tokenizeName(alias);
      if (aliasTokens.length < 2) {
        return false;
      }

      return (
        hasCompatibleLastName(athleteTokens, aliasTokens) &&
        areFirstNamesCompatible(athleteFirst, aliasTokens[0])
      );
    })
  );

  return candidates.length === 1 ? candidates[0] : undefined;
}

function shouldCreateResultsOnlyProfileForRosterBackedProgram(marks: PublicResultsImportMark[]): boolean {
  return marks.some((mark) => {
    const group = inferEventGroup(mark.eventName);
    return group === "Cross Country" || group === "Distance" || group === "Steeple";
  });
}

function buildCoachStaffNameSet(coachContactName?: string | null, coachStaffJson?: unknown): Set<string> {
  const staffNames = new Set<string>();

  if (coachContactName) {
    const normalizedCoachContact = normalizeCatalogText(coachContactName);
    if (normalizedCoachContact) {
      staffNames.add(normalizedCoachContact);
    }
  }

  if (!Array.isArray(coachStaffJson)) {
    return staffNames;
  }

  for (const staffMember of coachStaffJson as ProgramCoachStaffRecord[]) {
    const normalizedName = normalizeCatalogText(staffMember?.name ?? "");
    if (normalizedName) {
      staffNames.add(normalizedName);
    }
  }

  return staffNames;
}

export async function importPublicResultsPayload(
  payload: PublicResultsImportPayload
): Promise<{ programId: string; matchedMembers: number; createdMembers: number; importedMarks: number }> {
  const sourceType = payload.sourceType ?? "official_results";
  const program =
    (payload.programId
      ? await prisma.collegeProgram.findUnique({
          where: { id: payload.programId },
          select: { id: true, catalogSource: true, coachContactName: true, coachStaffJson: true }
        })
      : null) ??
    (payload.catalogSource && payload.catalogSourceId
      ? await prisma.collegeProgram.findFirst({
          where: {
            catalogSource: payload.catalogSource,
            catalogSourceId: payload.catalogSourceId
          },
          select: { id: true, catalogSource: true, coachContactName: true, coachStaffJson: true }
        })
      : null) ??
    (payload.schoolName && payload.level && payload.division && payload.state
      ? await prisma.collegeProgram.findUnique({
          where: {
            canonicalKey: buildProgramCanonicalKey({
              schoolName: payload.schoolName,
              level: payload.level,
              division: payload.division,
              state: payload.state
            })
          },
          select: { id: true, catalogSource: true, coachContactName: true, coachStaffJson: true }
        })
      : null);

  if (!program) {
    throw new Error("Target program not found for public results import.");
  }

  const mergedAthletes = mergeResultsAthletes(payload.athletes);
  const coachStaffNameSet = buildCoachStaffNameSet(program.coachContactName, program.coachStaffJson);

  const existingMembers = await prisma.programMemberProfile.findMany({
    where: { programId: program.id },
    select: {
      id: true,
      displayName: true,
      objectiveSummary: true,
      nameAliases: true,
      externalIdentities: {
        select: {
          sourceType: true,
          sourceId: true,
          sourceUrl: true
        }
      }
    }
  });
  type ExistingMemberRecord = (typeof existingMembers)[number];
  const rosterBackedProgram =
    (program.catalogSource === "official_sidearm" || program.catalogSource === "public_roster") &&
    existingMembers.some((member) => /^Official roster import/i.test(member.objectiveSummary));

  const memberLookup = new Map<string, ExistingMemberRecord>();
  const nonResultsMemberLookup = new Map<string, ExistingMemberRecord>();
  const rosterMemberLookup = new Map<string, ExistingMemberRecord>();
  const identityLookup = new Map<string, ExistingMemberRecord>();
  for (const member of existingMembers) {
    const isResultsOnlyMember = /^Official results import/i.test(member.objectiveSummary);
    for (const key of buildPersonNameLookupKeys(member.displayName, ...member.nameAliases)) {
      if (!memberLookup.has(key)) {
        memberLookup.set(key, member);
      }
      if (!isResultsOnlyMember && !nonResultsMemberLookup.has(key)) {
        nonResultsMemberLookup.set(key, member);
      }
      if (
        rosterBackedProgram &&
        /^Official roster import/i.test(member.objectiveSummary) &&
        !rosterMemberLookup.has(key)
      ) {
        rosterMemberLookup.set(key, member);
      }
    }
    for (const identity of member.externalIdentities) {
      if (identity.sourceId) {
        identityLookup.set(`${identity.sourceType}:${identity.sourceId}`, member);
      }
      if (identity.sourceUrl) {
        identityLookup.set(`${identity.sourceType}:${normalizeCatalogText(identity.sourceUrl)}`, member);
      }
    }
  }

  let matchedMembers = 0;
  let createdMembers = 0;
  let importedMarks = 0;

  await prisma.$transaction(async (tx) => {
    const seenImportedMarkIds = new Set<string>();

    await tx.programMemberMark.deleteMany({
      where: {
        sourceType,
        memberProfile: {
          programId: program.id
        }
      }
    });

    for (const athlete of mergedAthletes) {
      if (coachStaffNameSet.has(normalizeCatalogText(athlete.displayName))) {
        continue;
      }

      const marks = athlete.marks;
      if (!marks.length) {
        continue;
      }

      const eligibleResultsOnlyProfile =
        !rosterBackedProgram || shouldCreateResultsOnlyProfileForRosterBackedProgram(marks);
      const identityMatchedMember =
        (athlete.sourceAthleteId ? identityLookup.get(`${sourceType}:${athlete.sourceAthleteId}`) : undefined) ??
        (athlete.athleteUrl ? identityLookup.get(`${sourceType}:${normalizeCatalogText(athlete.athleteUrl)}`) : undefined);
      const reusableIdentityMatch =
        identityMatchedMember &&
        (!rosterBackedProgram ||
          !/^Official results import/i.test(identityMatchedMember.objectiveSummary) ||
          eligibleResultsOnlyProfile)
          ? identityMatchedMember
          : undefined;

      const matchedMember: ExistingMemberRecord | undefined =
        (rosterBackedProgram
          ? buildPersonNameLookupKeys(athlete.displayName)
              .map((key) => rosterMemberLookup.get(key))
              .find((member): member is ExistingMemberRecord => Boolean(member))
          : undefined) ??
        (rosterBackedProgram ? findLooseRosterMatch(athlete.displayName, existingMembers.filter((member) => /^Official roster import/i.test(member.objectiveSummary))) : undefined) ??
        reusableIdentityMatch ??
        buildPersonNameLookupKeys(athlete.displayName)
          .map((key) => (rosterBackedProgram ? nonResultsMemberLookup.get(key) : memberLookup.get(key)))
          .find((member): member is ExistingMemberRecord => Boolean(member));

      let memberProfileId: string;
      if (matchedMember) {
        memberProfileId = matchedMember.id;
        matchedMembers += 1;
        await tx.programMemberProfile.update({
          where: { id: memberProfileId },
          data: {
            nameAliases: buildPersonNameAliases(athlete.displayName, matchedMember.displayName, ...matchedMember.nameAliases)
          }
        });
      } else {
        if (!eligibleResultsOnlyProfile) {
          continue;
        }

        memberProfileId = buildImportedResultsMemberId(program.id, athlete.displayName);
        await tx.programMemberProfile.upsert({
          where: { id: memberProfileId },
          update: {
            programId: program.id,
            displayName: athlete.displayName,
            nameAliases: buildPersonNameAliases(athlete.displayName),
            classYear: athlete.classYear,
            eventFocus: inferEventFocus(marks),
            objectiveSummary: rosterBackedProgram
              ? "Official results import | Results-only athlete not matched to the current official roster."
              : "Official results import | Athlete matched from public results.",
            isCurrentMember: !rosterBackedProgram
          },
          create: {
            id: memberProfileId,
            programId: program.id,
            displayName: athlete.displayName,
            nameAliases: buildPersonNameAliases(athlete.displayName),
            classYear: athlete.classYear,
            eventFocus: inferEventFocus(marks),
            objectiveSummary: rosterBackedProgram
              ? "Official results import | Results-only athlete not matched to the current official roster."
              : "Official results import | Athlete matched from public results.",
            isCurrentMember: !rosterBackedProgram
          }
        });
        createdMembers += 1;
      }

      if (athlete.sourceAthleteId) {
        await tx.programMemberExternalIdentity.upsert({
          where: {
            sourceType_sourceId: {
              sourceType,
              sourceId: athlete.sourceAthleteId
            }
          },
          update: {
            memberProfileId,
            sourceUrl: athlete.athleteUrl,
            sourceLabel: payload.sourceLabel
          },
          create: {
            memberProfileId,
            sourceType,
            sourceId: athlete.sourceAthleteId,
            sourceUrl: athlete.athleteUrl,
            sourceLabel: payload.sourceLabel
          }
        });
      } else if (athlete.athleteUrl) {
        await tx.programMemberExternalIdentity.upsert({
          where: {
            sourceType_sourceUrl: {
              sourceType,
              sourceUrl: athlete.athleteUrl
            }
          },
          update: {
            memberProfileId,
            sourceLabel: payload.sourceLabel
          },
          create: {
            memberProfileId,
            sourceType,
            sourceUrl: athlete.athleteUrl,
            sourceLabel: payload.sourceLabel
          }
        });
      }

      const uniqueMarkRows = marks
        .map((mark) => ({
          id: buildImportedResultsMarkId(memberProfileId, mark.eventName, sourceType),
          memberProfileId,
          eventName: mark.eventName,
          mark: mark.mark,
          sourceType,
          sourceLabel: mark.sourceLabel ?? payload.sourceLabel,
          sourceUrl: mark.sourceUrl ?? athlete.athleteUrl,
          importedAt: mark.importedAt ? new Date(mark.importedAt) : new Date()
        }))
        .filter((markRow) => {
          if (seenImportedMarkIds.has(markRow.id)) {
            return false;
          }

          seenImportedMarkIds.add(markRow.id);
          return true;
        });

      if (uniqueMarkRows.length) {
        await tx.programMemberMark.createMany({
          data: uniqueMarkRows
        });

        importedMarks += uniqueMarkRows.length;
      }
    }

    if (rosterBackedProgram) {
      const refreshedMembers = await tx.programMemberProfile.findMany({
        where: { programId: program.id },
        select: {
          id: true,
          displayName: true,
          objectiveSummary: true,
          nameAliases: true
        }
      });
      const rosterMembers = refreshedMembers.filter((member) => /^Official roster import/i.test(member.objectiveSummary));
      const resultsOnlyMembers = refreshedMembers.filter((member) =>
        /^Official results import/i.test(member.objectiveSummary)
      );

      for (const resultsOnlyMember of resultsOnlyMembers) {
        const rosterMatch = findLooseRosterMatch(resultsOnlyMember.displayName, rosterMembers);
        if (!rosterMatch || rosterMatch.id === resultsOnlyMember.id) {
          continue;
        }

        await tx.programMemberProfile.update({
          where: { id: rosterMatch.id },
          data: {
            nameAliases: buildPersonNameAliases(
              resultsOnlyMember.displayName,
              rosterMatch.displayName,
              ...rosterMatch.nameAliases
            )
          }
        });
        await tx.programMemberMark.updateMany({
          where: { memberProfileId: resultsOnlyMember.id, sourceType },
          data: { memberProfileId: rosterMatch.id }
        });
        await tx.programMemberExternalIdentity.updateMany({
          where: { memberProfileId: resultsOnlyMember.id, sourceType },
          data: { memberProfileId: rosterMatch.id }
        });
        await tx.programMemberProfile.delete({
          where: { id: resultsOnlyMember.id }
        });
      }

      await tx.programMemberProfile.updateMany({
        where: {
          programId: program.id,
          objectiveSummary: {
            startsWith: "Official results import"
          }
        },
        data: {
          isCurrentMember: false
        }
      });

      await tx.programMemberProfile.deleteMany({
        where: {
          programId: program.id,
          claimedByUserId: null,
          objectiveSummary: {
            startsWith: "Official results import"
          },
          marks: {
            none: {}
          }
        }
      });
    }
  });

  return {
    programId: program.id,
    matchedMembers,
    createdMembers,
    importedMarks
  };
}
