import type { ProgramMemberReconciliationCandidate, ProgramMemberReconciliationCandidateMember } from "@victorylap/domain";
import { prisma } from "../db/client.js";
import { buildPersonNameAliases, buildPersonNameLookupKeys, normalizeCatalogText } from "../lib/program-catalog.js";

type CandidateMemberRecord = {
  id: string;
  displayName: string;
  nameAliases: string[];
  classYear: string | null;
  hometown: string | null;
  eventFocus: string;
  objectiveSummary: string;
  isCurrentMember: boolean;
  claimedByUserId: string | null;
  claimedBy: { displayName: string } | null;
  marks: Array<{
    eventName: string;
    mark: string;
    sourceType: string;
  }>;
  externalIdentities: Array<{
    sourceType: string;
    sourceId: string | null;
    sourceUrl: string | null;
  }>;
};

function getNameSignature(value: string): { first: string; last: string; firstInitial: string } | null {
  const tokens = value
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length < 2) {
    return null;
  }

  const first = normalizeCatalogText(tokens[0]);
  const last = normalizeCatalogText(tokens[tokens.length - 1]);
  return {
    first,
    last,
    firstInitial: first[0] ?? ""
  };
}

function hasOfficialResults(member: CandidateMemberRecord): boolean {
  return member.marks.some((mark) => mark.sourceType === "official_results");
}

function getLikelyMatchReason(left: CandidateMemberRecord, right: CandidateMemberRecord): string | null {
  const leftKeys = new Set(buildPersonNameLookupKeys(left.displayName, ...left.nameAliases));
  const rightKeys = new Set(buildPersonNameLookupKeys(right.displayName, ...right.nameAliases));

  for (const key of leftKeys) {
    if (rightKeys.has(key)) {
      return "Matching athlete name";
    }
  }

  const leftSignature = getNameSignature(left.displayName);
  const rightSignature = getNameSignature(right.displayName);
  if (
    leftSignature &&
    rightSignature &&
    leftSignature.last === rightSignature.last &&
    leftSignature.firstInitial === rightSignature.firstInitial &&
    (hasOfficialResults(left) !== hasOfficialResults(right))
  ) {
    return "Same last name and first initial across roster/results sources";
  }

  return null;
}

function mapCandidateMember(member: CandidateMemberRecord): ProgramMemberReconciliationCandidateMember {
  const marksPreview = [...member.marks]
    .sort((left, right) => left.eventName.localeCompare(right.eventName))
    .slice(0, 4)
    .map((mark) => ({
      eventName: mark.eventName,
      mark: mark.mark,
      sourceType: mark.sourceType
    }));

  return {
    id: member.id,
    displayName: member.displayName,
    classYear: member.classYear ?? undefined,
    hometown: member.hometown ?? undefined,
    eventFocus: member.eventFocus,
    objectiveSummary: member.objectiveSummary,
    isCurrentMember: member.isCurrentMember,
    claimedByUserId: member.claimedByUserId ?? undefined,
    claimedByName: member.claimedBy?.displayName ?? undefined,
    nameAliases: member.nameAliases,
    sourceTypes: [...new Set([...member.externalIdentities.map((identity) => identity.sourceType), ...member.marks.map((mark) => mark.sourceType)])].sort(),
    marksPreview
  };
}

export class ProgramMemberReconciliationService {
  async listCandidates(search?: string): Promise<ProgramMemberReconciliationCandidate[]> {
    const trimmedSearch = search?.trim();
    const programs = await prisma.collegeProgram.findMany({
      where: trimmedSearch
        ? {
            OR: [
              {
                schoolName: {
                  contains: trimmedSearch,
                  mode: "insensitive"
                }
              },
              {
                members: {
                  some: {
                    OR: [
                      {
                        displayName: {
                          contains: trimmedSearch,
                          mode: "insensitive"
                        }
                      },
                      {
                        nameAliases: {
                          has: trimmedSearch
                        }
                      }
                    ]
                  }
                }
              }
            ]
          }
        : undefined,
      include: {
        members: {
          include: {
            claimedBy: {
              select: {
                displayName: true
              }
            },
            marks: {
              orderBy: [{ eventName: "asc" }]
            },
            externalIdentities: true
          },
          orderBy: [{ displayName: "asc" }]
        }
      },
      take: 20,
      orderBy: [{ schoolName: "asc" }]
    });

    const candidates: ProgramMemberReconciliationCandidate[] = [];

    for (const program of programs) {
      for (let leftIndex = 0; leftIndex < program.members.length; leftIndex += 1) {
        const leftMember = program.members[leftIndex];
        for (let rightIndex = leftIndex + 1; rightIndex < program.members.length; rightIndex += 1) {
          const rightMember = program.members[rightIndex];
          const reason = getLikelyMatchReason(leftMember, rightMember);
          if (!reason) {
            continue;
          }

          candidates.push({
            id: `${program.id}:${leftMember.id}:${rightMember.id}`,
            programId: program.id,
            schoolName: program.schoolName,
            division: program.division,
            state: program.state,
            matchReason: reason,
            leftMember: mapCandidateMember(leftMember),
            rightMember: mapCandidateMember(rightMember)
          });
        }
      }
    }

    return candidates
      .sort((left, right) => {
        if (left.schoolName !== right.schoolName) {
          return left.schoolName.localeCompare(right.schoolName);
        }
        return left.leftMember.displayName.localeCompare(right.leftMember.displayName);
      })
      .slice(0, 40);
  }

  async mergeMembers(targetMemberId: string, sourceMemberId: string): Promise<void> {
    if (targetMemberId === sourceMemberId) {
      throw new Error("Target and source member IDs must be different.");
    }

    const [targetMember, sourceMember] = await Promise.all([
      prisma.programMemberProfile.findUnique({
        where: { id: targetMemberId },
        include: {
          externalIdentities: true,
          marks: true
        }
      }),
      prisma.programMemberProfile.findUnique({
        where: { id: sourceMemberId },
        include: {
          externalIdentities: true,
          marks: true
        }
      })
    ]);

    if (!targetMember || !sourceMember) {
      throw new Error("Both target and source member profiles must exist.");
    }

    if (targetMember.programId !== sourceMember.programId) {
      throw new Error("Program member profiles must belong to the same program.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.programMemberProfile.update({
        where: { id: targetMemberId },
        data: {
          nameAliases: buildPersonNameAliases(
            targetMember.displayName,
            ...targetMember.nameAliases,
            sourceMember.displayName,
            ...sourceMember.nameAliases
          ),
          classYear: targetMember.classYear ?? sourceMember.classYear,
          hometown: targetMember.hometown ?? sourceMember.hometown,
          eventFocus: targetMember.eventFocus || sourceMember.eventFocus,
          objectiveSummary: targetMember.objectiveSummary || sourceMember.objectiveSummary,
          claimedByUserId: targetMember.claimedByUserId ?? sourceMember.claimedByUserId,
          favoriteMovie: targetMember.favoriteMovie ?? sourceMember.favoriteMovie,
          favoriteAthlete: targetMember.favoriteAthlete ?? sourceMember.favoriteAthlete,
          personalNote: targetMember.personalNote ?? sourceMember.personalNote
        }
      });

      for (const identity of sourceMember.externalIdentities) {
        if (identity.sourceId) {
          await tx.programMemberExternalIdentity.upsert({
            where: {
              sourceType_sourceId: {
                sourceType: identity.sourceType,
                sourceId: identity.sourceId
              }
            },
            update: {
              memberProfileId: targetMemberId,
              sourceUrl: identity.sourceUrl,
              sourceLabel: identity.sourceLabel
            },
            create: {
              memberProfileId: targetMemberId,
              sourceType: identity.sourceType,
              sourceId: identity.sourceId,
              sourceUrl: identity.sourceUrl,
              sourceLabel: identity.sourceLabel
            }
          });
        } else if (identity.sourceUrl) {
          await tx.programMemberExternalIdentity.upsert({
            where: {
              sourceType_sourceUrl: {
                sourceType: identity.sourceType,
                sourceUrl: identity.sourceUrl
              }
            },
            update: {
              memberProfileId: targetMemberId,
              sourceLabel: identity.sourceLabel
            },
            create: {
              memberProfileId: targetMemberId,
              sourceType: identity.sourceType,
              sourceUrl: identity.sourceUrl,
              sourceLabel: identity.sourceLabel
            }
          });
        }
      }

      for (const mark of sourceMember.marks) {
        await tx.programMemberMark.upsert({
          where: {
            memberProfileId_eventName_sourceType: {
              memberProfileId: targetMemberId,
              eventName: mark.eventName,
              sourceType: mark.sourceType
            }
          },
          update: {
            mark: mark.mark,
            sourceLabel: mark.sourceLabel,
            sourceUrl: mark.sourceUrl,
            importedAt: mark.importedAt
          },
          create: {
            id: `${targetMemberId}:merge:${normalizeCatalogText(mark.eventName)}:${normalizeCatalogText(mark.sourceType)}`,
            memberProfileId: targetMemberId,
            eventName: mark.eventName,
            mark: mark.mark,
            sourceType: mark.sourceType,
            sourceLabel: mark.sourceLabel,
            sourceUrl: mark.sourceUrl,
            importedAt: mark.importedAt
          }
        });
      }

      await tx.programMemberExternalIdentity.deleteMany({
        where: { memberProfileId: sourceMemberId }
      });
      await tx.programMemberMark.deleteMany({
        where: { memberProfileId: sourceMemberId }
      });
      await tx.programMemberProfile.delete({
        where: { id: sourceMemberId }
      });
    });
  }
}
