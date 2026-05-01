import "../env.js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../db/client.js";
import {
  calculateProgramEnrichmentPriority,
  calculateRecruitingProgramCompleteness,
  determineRecruitingContactLevel
} from "../lib/recruiting-program-completeness.js";
import { normalizeCatalogText } from "../lib/program-catalog.js";

type PriorityRow = {
  canonicalKey: string;
  division: string;
  conference: string;
  schoolName: string;
  state: string;
  dataStatus: string;
  contactLevel: string;
  entryBandStatus: string;
  completenessScore: number;
  completenessTier: string;
  currentMemberCount: number;
  priorityScore: number;
  missingSignals: string;
  file: string;
};

function csvEscape(value: string | number): string {
  return `"${String(value).replaceAll("\"", "\"\"")}"`;
}

function slugify(value: string): string {
  return normalizeCatalogText(value) || "unknown";
}

async function writeCsv(path: string, rows: PriorityRow[]): Promise<void> {
  const headers = [
    "division",
    "conference",
    "schoolName",
    "state",
    "dataStatus",
    "contactLevel",
    "entryBandStatus",
    "completenessScore",
    "completenessTier",
    "currentMemberCount",
    "priorityScore",
    "missingSignals"
  ] satisfies Array<keyof Omit<PriorityRow, "file">>;
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(","))
  ];

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${lines.join("\n")}\n`, "utf8");
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

async function resolveRepoRoot(scriptDir: string): Promise<string> {
  const candidates = [
    process.env.INIT_CWD,
    process.cwd(),
    resolve(scriptDir, "../../../../../../../"),
    resolve(scriptDir, "../../../../../")
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    try {
      const packageJsonPath = resolve(candidate, "package.json");
      const packageJson = await readFile(packageJsonPath, "utf8");
      if (packageJson.includes("\"name\": \"victory-lap\"")) {
        return candidate;
      }
    } catch {
      // Try next candidate.
    }
  }

  throw new Error("Unable to resolve the Victory Lap repository root for the enrichment priority report.");
}

async function main(): Promise<void> {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = await resolveRepoRoot(scriptDir);
  const outputRoot = resolve(repoRoot, "apps/api/src/data/program-enrichment-priority");
  const programs = await prisma.collegeProgram.findMany({
    where: {
      level: "college",
      division: {
        in: ["ncaa_d1", "ncaa_d2", "ncaa_d3"]
      }
    },
    include: {
      standards: true,
      reviews: true,
      members: {
        include: {
          marks: true
        }
      }
    },
    orderBy: [{ division: "asc" }, { conference: "asc" }, { schoolName: "asc" }]
  });

  const rows: PriorityRow[] = programs.map((program) => {
    const hasOfficialResults = program.members.some((member) =>
      member.marks.some((mark) => mark.sourceType === "official_results")
    );
    const dataStatus =
      program.verificationStatus === "verified" && program.sourceCoachId
        ? "verified_program"
        : hasOfficialResults
          ? "official_results"
          : program.city !== "Unknown City" || Boolean(program.website) || Boolean(program.admissionsContactEmail)
            ? "identity_enriched"
            : "directory_only";
    const entryBandStatus = program.standards.length
      ? "verified"
      : hasOfficialResults || program.members.some((member) => member.marks.length)
        ? "estimated"
        : "missing";
    const currentMemberCount = program.members.filter((member) => member.isCurrentMember).length;
    const contactLevel = determineRecruitingContactLevel({
      website: program.website,
      coachContactEmail: program.coachContactEmail,
      admissionsContactEmail: program.admissionsContactEmail
    });
    const completeness = calculateRecruitingProgramCompleteness({
      dataStatus,
      entryBandStatus,
      contactLevel,
      currentMemberCount,
      reviewCount: program.reviews.length,
      verifiedReviewCount: 0,
      claimedMemberCount: program.members.filter((member) => member.claimedByUserId).length,
      rosterSize: program.rosterSize,
      hasCrossCountryFocus: Boolean(program.crossCountryFocus.trim()),
      hasCultureNote: Boolean(program.cultureNote.trim())
    });
    const priorityScore = calculateProgramEnrichmentPriority({
      dataStatus,
      entryBandStatus,
      contactLevel,
      currentMemberCount,
      completenessScore: completeness.score
    });
    const fileName = `${slugify(program.conference || "unknown-conference")}.csv`;

    return {
      canonicalKey: program.canonicalKey,
      division: program.division,
      conference: program.conference || "Unknown conference",
      schoolName: program.schoolName,
      state: program.state,
      dataStatus,
      contactLevel,
      entryBandStatus,
      completenessScore: completeness.score,
      completenessTier: completeness.tier,
      currentMemberCount,
      priorityScore,
      missingSignals: completeness.missingSignals.join(";"),
      file: `apps/api/src/data/program-enrichment-priority/${program.division}/${fileName}`
    };
  });

  const dedupedRows = [...rows.reduce((selected, row) => {
    const existing = selected.get(row.canonicalKey);
    if (!existing) {
      selected.set(row.canonicalKey, row);
      return selected;
    }

    const existingStrength =
      existing.completenessScore +
      (existing.dataStatus === "verified_program"
        ? 16
        : existing.dataStatus === "official_results"
          ? 12
          : existing.dataStatus === "identity_enriched"
            ? 6
            : 0) +
      existing.currentMemberCount;
    const nextStrength =
      row.completenessScore +
      (row.dataStatus === "verified_program"
        ? 16
        : row.dataStatus === "official_results"
          ? 12
          : row.dataStatus === "identity_enriched"
            ? 6
            : 0) +
      row.currentMemberCount;

    if (nextStrength > existingStrength) {
      selected.set(row.canonicalKey, row);
    }

    return selected;
  }, new Map<string, PriorityRow>()).values()];

  dedupedRows.sort((left, right) =>
    right.priorityScore - left.priorityScore ||
    left.division.localeCompare(right.division) ||
    left.conference.localeCompare(right.conference) ||
    left.schoolName.localeCompare(right.schoolName)
  );

  const grouped = new Map<string, PriorityRow[]>();
  for (const row of dedupedRows) {
    const key = `${row.division}|||${row.conference}`;
    const existing = grouped.get(key) ?? [];
    existing.push(row);
    grouped.set(key, existing);
  }

  const summary: Array<{
    division: string;
    conference: string;
    schoolCount: number;
    averageCompletenessScore: number;
    averagePriorityScore: number;
    file: string;
  }> = [];

  for (const [key, bucket] of grouped.entries()) {
    const [division, conference] = key.split("|||");
    const fileName = `${slugify(conference)}.csv`;
    const filePath = resolve(outputRoot, division, fileName);
    await writeCsv(filePath, bucket);
    summary.push({
      division,
      conference,
      schoolCount: bucket.length,
      averageCompletenessScore: Number(
        (bucket.reduce((sum, row) => sum + row.completenessScore, 0) / bucket.length).toFixed(1)
      ),
      averagePriorityScore: Number((bucket.reduce((sum, row) => sum + row.priorityScore, 0) / bucket.length).toFixed(1)),
      file: `apps/api/src/data/program-enrichment-priority/${division}/${fileName}`
    });
  }

  summary.sort((left, right) =>
    right.averagePriorityScore - left.averagePriorityScore ||
    left.division.localeCompare(right.division) ||
    left.conference.localeCompare(right.conference)
  );

  await writeJson(resolve(outputRoot, "conference-priority-summary.json"), {
    generatedAt: new Date().toISOString(),
    totalPrograms: dedupedRows.length,
    totalBatches: summary.length,
    conferences: summary
  });

  console.log(`Built ${summary.length} enrichment priority files for ${dedupedRows.length} canonical NCAA programs.`);
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to build the enrichment priority report.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
