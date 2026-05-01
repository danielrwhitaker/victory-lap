import "../env.js";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { prisma } from "../db/client.js";
import { buildProgramCanonicalKey, buildProgramSearchDocument } from "../lib/program-catalog.js";

const enrichmentSchema = z.object({
  programs: z.array(
    z.object({
      catalogSource: z.string().min(1).optional(),
      catalogSourceId: z.string().min(1).optional(),
      schoolName: z.string().min(1),
      level: z.enum(["college", "pro"]).default("college"),
      division: z.enum(["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"]),
      state: z.string().min(1),
      website: z.string().url().optional(),
      coachContactName: z.string().min(1).optional(),
      coachContactEmail: z.string().email().optional(),
      admissionsContactEmail: z.string().email().optional(),
      admissionsContactUrl: z.string().url().optional(),
      crossCountryFocus: z.string().min(1).optional(),
      cultureNote: z.string().min(1).optional(),
      sourceOrganization: z.string().min(1).optional(),
      standards: z
        .array(
          z.object({
            eventName: z.string().min(1),
            mark: z.string().min(1),
            category: z.enum(["target", "development", "walk_on"])
          })
        )
        .optional()
    })
  )
});

type EnrichmentProgramPatch = z.infer<typeof enrichmentSchema>["programs"][number];

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentValue = "";
  let inQuotes = false;

  for (let index = 0; index < csvText.length; index += 1) {
    const character = csvText[index];
    const nextCharacter = csvText[index + 1];

    if (character === '"') {
      if (inQuotes && nextCharacter === '"') {
        currentValue += '"';
        index += 1;
        continue;
      }

      inQuotes = !inQuotes;
      continue;
    }

    if (character === "," && !inQuotes) {
      currentRow.push(currentValue);
      currentValue = "";
      continue;
    }

    if ((character === "\n" || character === "\r") && !inQuotes) {
      if (character === "\r" && nextCharacter === "\n") {
        index += 1;
      }

      currentRow.push(currentValue);
      currentValue = "";

      if (currentRow.some((value) => value.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      continue;
    }

    currentValue += character;
  }

  currentRow.push(currentValue);
  if (currentRow.some((value) => value.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

async function loadPayload(pathArg?: string): Promise<string> {
  if (!pathArg) {
    throw new Error(
      "Provide a JSON file path. Example: npm run db:apply:program-enrichment -- ./apps/api/src/data/program-enrichment.sample.json"
    );
  }

  const candidatePaths = [resolve(process.cwd(), pathArg), resolve(process.cwd(), "..", "..", pathArg)];
  let resolvedPath = candidatePaths[0];

  for (const candidatePath of candidatePaths) {
    try {
      await access(candidatePath);
      resolvedPath = candidatePath;
      break;
    } catch {
      // Try the next candidate.
    }
  }

  return readFile(resolvedPath, "utf8");
}

function parseCsvPayload(csvText: string): { programs: EnrichmentProgramPatch[] } {
  const rows = parseCsvRows(csvText);
  if (!rows.length) {
    return { programs: [] };
  }

  const [headerRow, ...valueRows] = rows;
  const headers = headerRow.map((value) => value.trim());

  return {
    programs: valueRows
      .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""])))
      .map((row): EnrichmentProgramPatch | null => {
        const standardsText = String(row.standards_json ?? "").trim();
        const standards = standardsText ? (JSON.parse(standardsText) as EnrichmentProgramPatch["standards"]) : undefined;
        const schoolName = String(row.schoolName ?? "").trim();
        const division = String(row.division ?? "").trim() as EnrichmentProgramPatch["division"];
        const state = String(row.state ?? "").trim();
        if (!schoolName || !division || !state) {
          return null;
        }
        const patch: EnrichmentProgramPatch = {
          catalogSource: String(row.catalogSource ?? "").trim() || undefined,
          catalogSourceId: String(row.catalogSourceId ?? "").trim() || undefined,
          schoolName,
          level: (String(row.level ?? "").trim() || "college") as "college" | "pro",
          division,
          state,
          website: String(row.website ?? "").trim() || undefined,
          coachContactName: String(row.coachContactName ?? "").trim() || undefined,
          coachContactEmail: String(row.coachContactEmail ?? "").trim() || undefined,
          admissionsContactEmail: String(row.admissionsContactEmail ?? "").trim() || undefined,
          admissionsContactUrl: String(row.admissionsContactUrl ?? "").trim() || undefined,
          crossCountryFocus: String(row.crossCountryFocus ?? "").trim() || undefined,
          cultureNote: String(row.cultureNote ?? "").trim() || undefined,
          sourceOrganization: String(row.sourceOrganization ?? "").trim() || undefined,
          standards
        };
        return patch;
      })
      .filter((row): row is EnrichmentProgramPatch => Boolean(row))
  };
}

async function main(pathArg?: string): Promise<void> {
  const payloadText = await loadPayload(pathArg);
  const payload = enrichmentSchema.parse(
    pathArg?.toLowerCase().endsWith(".csv") ? parseCsvPayload(payloadText) : JSON.parse(payloadText)
  );
  let updatedCount = 0;

  for (const patch of payload.programs) {
    const canonicalKey = buildProgramCanonicalKey({
      schoolName: patch.schoolName,
      level: patch.level,
      division: patch.division,
      state: patch.state
    });
    const program =
      (patch.catalogSource && patch.catalogSourceId
        ? await prisma.collegeProgram.findFirst({
            where: {
              catalogSource: patch.catalogSource,
              catalogSourceId: patch.catalogSourceId
            },
            include: {
              standards: true
            }
          })
        : null) ??
      (await prisma.collegeProgram.findUnique({
        where: { canonicalKey },
        include: {
          standards: true
        }
      }));

    if (!program) {
      throw new Error(
        `Unable to find program for enrichment patch: ${patch.schoolName} (${patch.division}, ${patch.state})${patch.catalogSourceId ? ` [${patch.catalogSourceId}]` : ""}`
      );
    }

    const nextWebsite = patch.website ?? program.website ?? undefined;
    const nextCoachContactName = patch.coachContactName ?? program.coachContactName ?? undefined;
    const nextSourceOrganization = patch.sourceOrganization ?? program.sourceOrganization ?? undefined;
    const nextState = patch.state || program.state;
    const nextCanonicalKey = buildProgramCanonicalKey({
      schoolName: program.schoolName,
      level: program.level,
      division: program.division,
      state: nextState
    });
    const nextStandards = patch.standards ?? program.standards.map((standard) => ({
      eventName: standard.eventName,
      mark: standard.mark,
      category: standard.category
    }));
    const searchDocument = buildProgramSearchDocument({
      schoolName: program.schoolName,
      city: program.city,
      state: nextState,
      conference: program.conference,
      crossCountryFocus: patch.crossCountryFocus ?? program.crossCountryFocus,
      cultureNote: patch.cultureNote ?? program.cultureNote,
      coachContactName: nextCoachContactName,
      sourceOrganization: nextSourceOrganization,
      standards: nextStandards
    });

    await prisma.$transaction(async (tx) => {
      await tx.collegeProgram.update({
        where: { id: program.id },
        data: {
          state: nextState,
          canonicalKey: nextCanonicalKey,
          website: nextWebsite,
          coachContactName: nextCoachContactName,
          coachContactEmail: patch.coachContactEmail ?? program.coachContactEmail,
          admissionsContactEmail: patch.admissionsContactEmail ?? program.admissionsContactEmail,
          admissionsContactUrl: patch.admissionsContactUrl ?? program.admissionsContactUrl,
          crossCountryFocus: patch.crossCountryFocus ?? program.crossCountryFocus,
          cultureNote: patch.cultureNote ?? program.cultureNote,
          sourceOrganization: nextSourceOrganization,
          searchDocument,
          lastImportedAt: new Date()
        }
      });

      if (patch.standards) {
        await tx.recruitingStandard.deleteMany({
          where: { programId: program.id }
        });
        if (patch.standards.length) {
          await tx.recruitingStandard.createMany({
            data: patch.standards.map((standard) => ({
              id: `${program.id}:manual-enrichment:${standard.category}:${standard.eventName.toLowerCase().replace(/\s+/g, "-")}`,
              programId: program.id,
              eventName: standard.eventName,
              mark: standard.mark,
              category: standard.category
            }))
          });
        }
      }
    });

    updatedCount += 1;
  }

  console.log(`Applied enrichment patches to ${updatedCount}/${payload.programs.length} programs.`);
}

void main(process.argv[2])
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Program enrichment failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
