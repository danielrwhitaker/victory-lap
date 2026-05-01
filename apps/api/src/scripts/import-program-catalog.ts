import "../env.js";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { prisma } from "../db/client.js";
import { importProgramCatalogPayload } from "../services/program-catalog-import-service.js";

const importSchema = z.object({
  programs: z.array(
    z.object({
      id: z.string().min(1).optional(),
      schoolName: z.string().min(1),
      level: z.enum(["college", "pro"]),
      division: z.enum(["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"]),
      city: z.string().min(1),
      state: z.string().min(1),
      conference: z.string().min(1),
      website: z.string().optional(),
      coachContactName: z.string().optional(),
      coachContactEmail: z.string().optional(),
      coachStaff: z.array(
        z.object({
          name: z.string().min(1),
          title: z.string().optional(),
          email: z.string().optional(),
          phone: z.string().optional()
        })
      ).optional(),
      admissionsContactEmail: z.string().optional(),
      admissionsContactUrl: z.string().url().optional(),
      crossCountryFocus: z.string().min(1),
      cultureNote: z.string().min(1),
      rosterSize: z.number().int().nonnegative(),
      verificationStatus: z.enum(["pending", "verified", "rejected"]).default("pending"),
      sourceCoachId: z.string().optional(),
      sourceOrganization: z.string().optional(),
      catalogSource: z.string().optional(),
      catalogSourceId: z.string().optional(),
      lastSourceUpdatedAt: z.string().optional(),
      standards: z.array(
        z.object({
          id: z.string().min(1).optional(),
          eventName: z.string().min(1),
          mark: z.string().min(1),
          category: z.enum(["target", "development", "walk_on"])
        })
      ).default([]),
      members: z.array(
        z.object({
          id: z.string().min(1).optional(),
          displayName: z.string().min(1),
          classYear: z.string().optional(),
          hometown: z.string().optional(),
          eventFocus: z.string().min(1),
          objectiveSummary: z.string().min(1),
          isCurrentMember: z.boolean().optional(),
          claimedByUserId: z.string().optional(),
          favoriteMovie: z.string().optional(),
          favoriteAthlete: z.string().optional(),
          personalNote: z.string().optional(),
          marks: z.array(
            z.object({
              id: z.string().min(1).optional(),
              eventName: z.string().min(1),
              mark: z.string().min(1)
            })
          ).default([])
        })
      ).default([])
    })
  )
});

async function loadImportPayload(pathOrUrl: string): Promise<string> {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    const response = await fetch(pathOrUrl);

    if (!response.ok) {
      throw new Error(`Unable to fetch remote catalog: ${response.status} ${response.statusText}`);
    }

    return response.text();
  }

  const candidatePaths = [resolve(process.cwd(), pathOrUrl), resolve(process.cwd(), "..", "..", pathOrUrl)];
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

async function importPrograms(filePathArg?: string): Promise<void> {
  if (!filePathArg) {
    throw new Error("Provide a JSON file path or URL. Example: npm run db:import:programs -- ./apps/api/src/data/program-catalog.sample.json");
  }

  const payloadText = await loadImportPayload(filePathArg);
  const payload = importSchema.parse(JSON.parse(payloadText));
  const failures: Array<{
    index: number;
    schoolName: string;
    division: string;
    state: string;
    catalogSourceId?: string;
    message: string;
  }> = [];
  let importedCount = 0;

  for (const [index, program] of payload.programs.entries()) {
    try {
      await importProgramCatalogPayload({ programs: [program] });
      importedCount += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown import error.";
      const failure = {
        index: index + 1,
        schoolName: program.schoolName,
        division: program.division,
        state: program.state,
        catalogSourceId: program.catalogSourceId,
        message
      };
      failures.push(failure);
      console.error(
        `[${failure.index}/${payload.programs.length}] Failed to import ${failure.schoolName} (${failure.division}, ${failure.state})${failure.catalogSourceId ? ` [${failure.catalogSourceId}]` : ""}: ${failure.message}`
      );
    }
  }

  console.log(
    `Imported ${importedCount}/${payload.programs.length} program${payload.programs.length === 1 ? "" : "s"} from ${filePathArg}`
  );

  if (failures.length) {
    throw new Error(`Program catalog import completed with ${failures.length} failure${failures.length === 1 ? "" : "s"}.`);
  }
}

void importPrograms(process.argv[2])
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Program catalog import failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
