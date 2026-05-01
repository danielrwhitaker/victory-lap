import { Prisma } from "@prisma/client";
import { prisma } from "../db/client.js";
import {
  buildPersonNameAliases,
  buildPersonNameLookupKeys,
  buildProgramCanonicalKey,
  buildProgramSearchDocument,
  normalizeCatalogText
} from "../lib/program-catalog.js";

export type CatalogImportMemberMark = {
  id?: string;
  eventName: string;
  mark: string;
  sourceType?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  importedAt?: string;
};

export type CatalogImportMember = {
  id?: string;
  displayName: string;
  classYear?: string;
  hometown?: string;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember?: boolean;
  claimedByUserId?: string;
  favoriteMovie?: string;
  favoriteAthlete?: string;
  personalNote?: string;
  marks?: CatalogImportMemberMark[];
};

export type CatalogImportStandard = {
  id?: string;
  eventName: string;
  mark: string;
  category: "target" | "development" | "walk_on";
};

export type CatalogImportProgram = {
  id?: string;
  schoolName: string;
  level: "college" | "pro";
  division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  city: string;
  state: string;
  conference: string;
  website?: string;
  coachContactName?: string;
  coachContactEmail?: string;
  coachStaff?: Array<{
    name: string;
    title?: string;
    email?: string;
    phone?: string;
  }>;
  admissionsContactEmail?: string;
  admissionsContactUrl?: string;
  crossCountryFocus: string;
  cultureNote: string;
  rosterSize: number;
  verificationStatus?: "pending" | "verified" | "rejected";
  sourceCoachId?: string;
  sourceOrganization?: string;
  catalogSource?: string;
  catalogSourceId?: string;
  lastSourceUpdatedAt?: string;
  standards?: CatalogImportStandard[];
  members?: CatalogImportMember[];
};

export type CatalogImportPayload = {
  programs: CatalogImportProgram[];
};

function buildImportedMemberId(programId: string, displayName: string): string {
  return `${programId}:member:${normalizeCatalogText(displayName)}`;
}

function buildImportedMemberMarkId(memberProfileId: string, eventName: string, sourceType: string): string {
  return `${memberProfileId}:mark:${normalizeCatalogText(eventName)}:${normalizeCatalogText(sourceType)}`;
}

function buildImportedStandardId(programId: string, eventName: string, category: string): string {
  return `${programId}:standard:${normalizeCatalogText(eventName)}:${normalizeCatalogText(category)}`;
}

export async function importProgramCatalogPayload(payload: CatalogImportPayload): Promise<number> {
  for (const program of payload.programs) {
    const standards = program.standards ?? [];
    const members = program.members ?? [];
    const canonicalKey = buildProgramCanonicalKey({
      schoolName: program.schoolName,
      level: program.level,
      division: program.division,
      state: program.state
    });
    const searchDocument = buildProgramSearchDocument({
      schoolName: program.schoolName,
      city: program.city,
      state: program.state,
      conference: program.conference,
      crossCountryFocus: program.crossCountryFocus,
      cultureNote: program.cultureNote,
      coachContactName: program.coachContactName,
      coachStaff: program.coachStaff,
      sourceOrganization: program.sourceOrganization,
      standards
    });

    const existingProgram =
      (program.catalogSource && program.catalogSourceId
        ? await prisma.collegeProgram.findFirst({
            where: {
              catalogSource: program.catalogSource,
              catalogSourceId: program.catalogSourceId
            },
            select: {
              id: true,
              sourceCoachId: true,
              canonicalKey: true
            }
          })
        : null) ??
      (await prisma.collegeProgram.findUnique({
        where: { canonicalKey },
        select: {
          id: true,
          sourceCoachId: true,
          canonicalKey: true
        }
      }));

    const canonicalOwner = await prisma.collegeProgram.findUnique({
      where: { canonicalKey },
      select: {
        id: true
      }
    });
    const resolvedCanonicalKey =
      existingProgram && canonicalOwner && canonicalOwner.id !== existingProgram.id
        ? existingProgram.canonicalKey
        : canonicalKey;
    const targetProgramId = existingProgram?.id ?? program.id ?? canonicalKey;

    await prisma.$transaction(async (tx) => {
      await tx.collegeProgram.upsert({
        where: existingProgram ? { id: targetProgramId } : { canonicalKey },
        update: {
          schoolName: program.schoolName,
          level: program.level,
          division: program.division,
          city: program.city,
          state: program.state,
          conference: program.conference,
          website: program.website,
          coachContactName: program.coachContactName,
          coachContactEmail: program.coachContactEmail,
          coachStaffJson: program.coachStaff ?? Prisma.JsonNull,
          admissionsContactEmail: program.admissionsContactEmail,
          admissionsContactUrl: program.admissionsContactUrl,
          crossCountryFocus: program.crossCountryFocus,
          cultureNote: program.cultureNote,
          rosterSize: program.rosterSize,
          verificationStatus: existingProgram?.sourceCoachId ? "verified" : (program.verificationStatus ?? "pending"),
          sourceCoachId: existingProgram?.sourceCoachId ?? program.sourceCoachId,
          sourceOrganization: program.sourceOrganization,
          catalogSource: program.catalogSource ?? "external_import",
          catalogSourceId: program.catalogSourceId,
          canonicalKey: resolvedCanonicalKey,
          searchDocument,
          lastImportedAt: new Date(),
          lastSourceUpdatedAt: program.lastSourceUpdatedAt ? new Date(program.lastSourceUpdatedAt) : null
        },
        create: {
          id: targetProgramId,
          schoolName: program.schoolName,
          level: program.level,
          division: program.division,
          city: program.city,
          state: program.state,
          conference: program.conference,
          website: program.website,
          coachContactName: program.coachContactName,
          coachContactEmail: program.coachContactEmail,
          coachStaffJson: program.coachStaff ?? Prisma.JsonNull,
          admissionsContactEmail: program.admissionsContactEmail,
          admissionsContactUrl: program.admissionsContactUrl,
          crossCountryFocus: program.crossCountryFocus,
          cultureNote: program.cultureNote,
          rosterSize: program.rosterSize,
          verificationStatus: program.verificationStatus ?? "pending",
          sourceCoachId: program.sourceCoachId,
          sourceOrganization: program.sourceOrganization,
          catalogSource: program.catalogSource ?? "external_import",
          catalogSourceId: program.catalogSourceId,
          canonicalKey: resolvedCanonicalKey,
          searchDocument,
          lastImportedAt: new Date(),
          lastSourceUpdatedAt: program.lastSourceUpdatedAt ? new Date(program.lastSourceUpdatedAt) : null
        }
      });

      await tx.recruitingStandard.deleteMany({
        where: { programId: targetProgramId }
      });
      if (standards.length) {
        await tx.recruitingStandard.createMany({
          data: standards.map((standard) => ({
            id: standard.id ?? buildImportedStandardId(targetProgramId, standard.eventName, standard.category),
            programId: targetProgramId,
            eventName: standard.eventName,
            mark: standard.mark,
            category: standard.category
          }))
        });
      }

      const existingMembers = await tx.programMemberProfile.findMany({
        where: { programId: targetProgramId },
        include: {
          externalIdentities: true,
          marks: {
            select: {
              sourceType: true
            }
          }
        }
      });
      const memberLookup = new Map<string, (typeof existingMembers)[number]>();
      for (const existingMember of existingMembers) {
        for (const key of buildPersonNameLookupKeys(existingMember.displayName, ...existingMember.nameAliases)) {
          if (!memberLookup.has(key)) {
            memberLookup.set(key, existingMember);
          }
        }
      }
      const matchedExistingMemberIds = new Set<string>();

      for (const member of members) {
        const existingMember = buildPersonNameLookupKeys(member.displayName)
          .map((key) => memberLookup.get(key))
          .find((candidate): candidate is (typeof existingMembers)[number] => Boolean(candidate));
        const memberProfileId = existingMember?.id ?? member.id ?? buildImportedMemberId(targetProgramId, member.displayName);
        if (existingMember) {
          matchedExistingMemberIds.add(existingMember.id);
        }
        const mergedAliases = buildPersonNameAliases(member.displayName, ...(existingMember?.nameAliases ?? []));

        await tx.programMemberProfile.upsert({
          where: { id: memberProfileId },
          update: {
            programId: targetProgramId,
            displayName: member.displayName,
            nameAliases: mergedAliases,
            classYear: member.classYear,
            hometown: member.hometown,
            eventFocus: member.eventFocus,
            objectiveSummary: member.objectiveSummary,
            isCurrentMember: member.isCurrentMember ?? true,
            claimedByUserId: member.claimedByUserId,
            favoriteMovie: member.favoriteMovie,
            favoriteAthlete: member.favoriteAthlete,
            personalNote: member.personalNote
          },
          create: {
            id: memberProfileId,
            programId: targetProgramId,
            displayName: member.displayName,
            nameAliases: mergedAliases,
            classYear: member.classYear,
            hometown: member.hometown,
            eventFocus: member.eventFocus,
            objectiveSummary: member.objectiveSummary,
            isCurrentMember: member.isCurrentMember ?? true,
            claimedByUserId: member.claimedByUserId,
            favoriteMovie: member.favoriteMovie,
            favoriteAthlete: member.favoriteAthlete,
            personalNote: member.personalNote
          }
        });

        await tx.programMemberMark.deleteMany({
          where: {
            memberProfileId,
            sourceType: "external_import"
          }
        });

        const marks = member.marks ?? [];
        if (marks.length) {
          await tx.programMemberMark.createMany({
            data: marks.map((mark) => {
              const sourceType = mark.sourceType ?? "external_import";
              return {
                id: mark.id ?? buildImportedMemberMarkId(memberProfileId, mark.eventName, sourceType),
              memberProfileId,
              eventName: mark.eventName,
              mark: mark.mark,
              sourceType,
              sourceLabel: mark.sourceLabel ?? program.sourceOrganization,
              sourceUrl: mark.sourceUrl,
              importedAt: mark.importedAt ? new Date(mark.importedAt) : new Date()
              };
            })
          });
        }
      }

      const staleMemberIds = existingMembers
        .filter((member) => {
          if (matchedExistingMemberIds.has(member.id)) {
            return false;
          }
          return member.isCurrentMember;
        })
        .map((member) => member.id);

      if (staleMemberIds.length) {
        await tx.programMemberProfile.updateMany({
          where: {
            id: { in: staleMemberIds }
          },
          data: {
            isCurrentMember: false
          }
        });
      }

      const coachStaffNames = (program.coachStaff ?? []).map((coach) => coach.name).filter(Boolean);
      if (coachStaffNames.length) {
        await tx.programMemberProfile.updateMany({
          where: {
            programId: targetProgramId,
            displayName: {
              in: coachStaffNames
            }
          },
          data: {
            isCurrentMember: false
          }
        });
      }
    });
  }

  return payload.programs.length;
}
