import "../env.js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../db/client.js";
import { normalizeCatalogText } from "../lib/program-catalog.js";

type EnrichmentQueueRow = {
  catalogSource: string;
  catalogSourceId: string;
  schoolName: string;
  level: "college" | "pro";
  division: string;
  state: string;
  conference: string;
  website: string;
  coachContactName: string;
  coachContactEmail: string;
  admissionsContactEmail: string;
  crossCountryFocus: string;
  cultureNote: string;
  sourceOrganization: string;
  standards_json: string;
};

function csvEscape(value: string): string {
  return `"${value.replaceAll("\"", "\"\"")}"`;
}

function slugify(value: string): string {
  return normalizeCatalogText(value) || "unknown";
}

async function writeCsv(path: string, rows: EnrichmentQueueRow[]): Promise<void> {
  const headers = [
    "catalogSource",
    "catalogSourceId",
    "schoolName",
    "level",
    "division",
    "state",
    "conference",
    "website",
    "coachContactName",
    "coachContactEmail",
    "admissionsContactEmail",
    "crossCountryFocus",
    "cultureNote",
    "sourceOrganization",
    "standards_json"
  ];
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((header) => csvEscape(String(row[header as keyof EnrichmentQueueRow] ?? ""))).join(",")
    )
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
      const packageJson = await readFile(resolve(candidate, "package.json"), "utf8");
      if (packageJson.includes("\"name\": \"victory-lap\"")) {
        return candidate;
      }
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error("Unable to resolve the Victory Lap repository root for program enrichment batches.");
}

async function main(): Promise<void> {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = await resolveRepoRoot(scriptDir);
  const outputRoot = resolve(repoRoot, "apps/api/src/data/program-enrichment-batches");
  const programs = await prisma.collegeProgram.findMany({
    where: {
      catalogSource: "ncaa_sponsorship_directory"
    },
    include: {
      standards: {
        orderBy: [{ eventName: "asc" }, { category: "asc" }]
      }
    },
    orderBy: [{ division: "asc" }, { conference: "asc" }, { schoolName: "asc" }]
  });

  const grouped = new Map<string, EnrichmentQueueRow[]>();

  for (const program of programs) {
    const divisionKey = program.division;
    const conferenceKey = program.conference || "Unknown conference";
    const groupKey = `${divisionKey}|||${conferenceKey}`;
    const row: EnrichmentQueueRow = {
      catalogSource: program.catalogSource ?? "",
      catalogSourceId: program.catalogSourceId ?? "",
      schoolName: program.schoolName,
      level: program.level,
      division: program.division,
      state: program.state,
      conference: program.conference,
      website: program.website ?? "",
      coachContactName: program.coachContactName ?? "",
      coachContactEmail: program.coachContactEmail ?? "",
      admissionsContactEmail: program.admissionsContactEmail ?? "",
      crossCountryFocus: program.crossCountryFocus,
      cultureNote: program.cultureNote,
      sourceOrganization: program.sourceOrganization ?? "",
      standards_json: JSON.stringify(
        program.standards.map((standard) => ({
          eventName: standard.eventName,
          mark: standard.mark,
          category: standard.category
        }))
      )
    };
    const existing = grouped.get(groupKey) ?? [];
    existing.push(row);
    grouped.set(groupKey, existing);
  }

  const summary: Array<{
    division: string;
    conference: string;
    schoolCount: number;
    file: string;
  }> = [];

  for (const [key, rows] of grouped.entries()) {
    const [division, conference] = key.split("|||");
    rows.sort((left, right) => left.schoolName.localeCompare(right.schoolName));
    const fileName = `${slugify(conference)}.csv`;
    const filePath = resolve(outputRoot, division, fileName);
    await writeCsv(filePath, rows);
    summary.push({
      division,
      conference,
      schoolCount: rows.length,
      file: `apps/api/src/data/program-enrichment-batches/${division}/${fileName}`
    });
  }

  summary.sort((left, right) =>
    left.division === right.division
      ? right.schoolCount - left.schoolCount || left.conference.localeCompare(right.conference)
      : left.division.localeCompare(right.division)
  );

  await writeJson(resolve(outputRoot, "conference-summary.json"), {
    generatedAt: new Date().toISOString(),
    totalBatches: summary.length,
    totalPrograms: programs.length,
    conferences: summary
  });

  console.log(`Built ${summary.length} enrichment batch files for ${programs.length} NCAA programs.`);
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to build program enrichment batches.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
