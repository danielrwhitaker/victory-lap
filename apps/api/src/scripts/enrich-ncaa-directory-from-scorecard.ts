import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { normalizeCatalogText } from "../lib/program-catalog.js";
import type { CatalogImportPayload, CatalogImportProgram } from "../services/program-catalog-import-service.js";

const SCORECARD_API_URL = "https://api.data.gov/ed/collegescorecard/v1/schools";
const SCORECARD_FIELDS = ["id", "school.name", "school.city", "school.state", "school.school_url"];
const SCORECARD_DATA_PAGE_URL = "https://collegescorecard.ed.gov/data/";
const SCORECARD_REFERER = "https://collegescorecard.ed.gov/data/";
const REQUEST_HEADERS = {
  "User-Agent": "Mozilla/5.0 VictoryLapCatalogBot/1.0",
  Referer: SCORECARD_REFERER
};
const PER_PAGE = 100;
const REQUEST_DELAY_MS = 250;
const MAX_RETRIES = 8;
const execFileAsync = promisify(execFile);

type ScorecardSchool = {
  id: number;
  "school.name": string;
  "school.city"?: string;
  "school.state"?: string;
  "school.school_url"?: string;
};

type ScorecardResponse = {
  metadata: {
    page: number;
    total: number;
    per_page: number;
  };
  results: ScorecardSchool[];
};

function buildSchoolLookupKeys(schoolName: string): string[] {
  const normalized = normalizeCatalogText(schoolName);
  const stripped = normalized
    .replace(/\b(the|university|college|campus|at|of|and)\b/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return [...new Set([normalized, stripped].filter(Boolean))];
}

function normalizeWebsite(url?: string): string | undefined {
  if (!url) {
    return undefined;
  }
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `https://${url}`;
}

async function loadCatalog(path: string): Promise<CatalogImportPayload> {
  const text = await readFile(path, "utf8");
  return JSON.parse(text) as CatalogImportPayload;
}

async function resolveScorecardApiKey(): Promise<{ apiKey: string; mode: string }> {
  if (process.env.COLLEGE_SCORECARD_API_KEY) {
    return {
      apiKey: process.env.COLLEGE_SCORECARD_API_KEY,
      mode: "custom_key"
    };
  }

  const response = await fetch(SCORECARD_DATA_PAGE_URL, {
    headers: REQUEST_HEADERS
  });
  if (!response.ok) {
    throw new Error(`Unable to load College Scorecard data page: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  const match = html.match(/apiKey:"([^"]+)"/);

  if (!match?.[1]) {
    throw new Error("Unable to discover College Scorecard public API key from the official data page.");
  }

  return {
    apiKey: match[1],
    mode: "public_site_key"
  };
}

async function fetchJsonWithCurl(url: URL): Promise<{ status: number; body: string }> {
  const { stdout } = await execFileAsync("curl.exe", [
    "-L",
    "-sS",
    "-w",
    "\n%{http_code}",
    url.toString(),
    "-H",
    `User-Agent: ${REQUEST_HEADERS["User-Agent"]}`,
    "-H",
    `Referer: ${REQUEST_HEADERS.Referer}`
  ]);

  const trimmed = stdout.trimEnd();
  const newlineIndex = trimmed.lastIndexOf("\n");

  if (newlineIndex === -1) {
    throw new Error("Unable to parse curl response.");
  }

  return {
    body: trimmed.slice(0, newlineIndex),
    status: Number.parseInt(trimmed.slice(newlineIndex + 1), 10)
  };
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

async function writeCsv(
  path: string,
  rows: Array<{
    division: string;
    schoolName: string;
    conference: string;
    city: string;
    state: string;
    website: string;
    contactStatus: string;
    entryBandStatus: string;
  }>
): Promise<void> {
  const lines = [
    "division,school_name,conference,city,state,website,contact_status,entry_band_status",
    ...rows.map((row) =>
      [
        row.division,
        row.schoolName,
        row.conference,
        row.city,
        row.state,
        row.website,
        row.contactStatus,
        row.entryBandStatus
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(",")
    )
  ];

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${lines.join("\n")}\n`, "utf8");
}

async function fetchScorecardPage(apiKey: string, page: number): Promise<ScorecardResponse> {
  const url = new URL(SCORECARD_API_URL);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("fields", SCORECARD_FIELDS.join(","));
  url.searchParams.set("per_page", String(PER_PAGE));
  url.searchParams.set("page", String(page));

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    let response = await fetch(url, {
      headers: REQUEST_HEADERS
    });

    if (!response.ok && response.status === 403) {
      const curlResponse = await fetchJsonWithCurl(url);
      if (curlResponse.status === 200) {
        return JSON.parse(curlResponse.body) as ScorecardResponse;
      }
      response = new Response(curlResponse.body, {
        status: curlResponse.status,
        statusText: "curl fallback"
      });
    }

    if (response.ok) {
      return (await response.json()) as ScorecardResponse;
    }

    if (response.status !== 429 || attempt === MAX_RETRIES) {
      throw new Error(`College Scorecard request failed on page ${page}: ${response.status} ${response.statusText}`);
    }

    const retryAfterHeader = response.headers.get("retry-after");
    const retryDelayMs = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10) * 1000
      : Math.min(30_000, 1_000 * 2 ** attempt);

    await new Promise((resolvePromise) => {
      setTimeout(resolvePromise, retryDelayMs);
    });
  }

  throw new Error(`College Scorecard request failed on page ${page}: exceeded retry budget.`);
}

async function fetchAllScorecardSchools(apiKey: string): Promise<ScorecardSchool[]> {
  const firstPage = await fetchScorecardPage(apiKey, 0);
  const totalPages = Math.ceil(firstPage.metadata.total / firstPage.metadata.per_page);
  const schools = [...firstPage.results];

  for (let page = 1; page < totalPages; page += 1) {
    await new Promise((resolvePromise) => {
      setTimeout(resolvePromise, REQUEST_DELAY_MS);
    });
    const nextPage = await fetchScorecardPage(apiKey, page);
    schools.push(...nextPage.results);
  }

  return schools;
}

function buildScorecardLookup(schools: ScorecardSchool[]): Map<string, ScorecardSchool[]> {
  const lookup = new Map<string, ScorecardSchool[]>();

  for (const school of schools) {
    for (const key of buildSchoolLookupKeys(school["school.name"])) {
      const existing = lookup.get(key) ?? [];
      existing.push(school);
      lookup.set(key, existing);
    }
  }

  return lookup;
}

function chooseBestMatch(program: CatalogImportProgram, candidates: ScorecardSchool[]): ScorecardSchool | undefined {
  if (!candidates.length) {
    return undefined;
  }

  const exactNameKey = normalizeCatalogText(program.schoolName);
  const exact = candidates.find((candidate) => normalizeCatalogText(candidate["school.name"]) === exactNameKey);
  if (exact) {
    return exact;
  }

  if (candidates.length === 1) {
    return candidates[0];
  }

  return candidates.find((candidate) =>
    candidate["school.name"].toLowerCase().includes(program.schoolName.toLowerCase()) ||
    program.schoolName.toLowerCase().includes(candidate["school.name"].toLowerCase())
  );
}

async function main(): Promise<void> {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = process.env.INIT_CWD
    ? resolve(process.env.INIT_CWD)
    : resolve(scriptDir, "../../../../../");
  const outputRoot = resolve(repoRoot, "apps/api/src/data/program-directory");
  const inputPath = resolve(outputRoot, "ncaa-track-xc-all.json");
  const payload = await loadCatalog(inputPath);
  const { apiKey, mode } = await resolveScorecardApiKey();
  const scorecardSchools = await fetchAllScorecardSchools(apiKey);
  const scorecardLookup = buildScorecardLookup(scorecardSchools);

  let matchedCount = 0;
  let unmatchedCount = 0;

  const enrichedPrograms = payload.programs.map((program) => {
    const candidates = buildSchoolLookupKeys(program.schoolName).flatMap((key) => scorecardLookup.get(key) ?? []);
    const dedupedCandidates = [...new Map(candidates.map((candidate) => [candidate.id, candidate])).values()];
    const match = chooseBestMatch(program, dedupedCandidates);

    if (!match) {
      unmatchedCount += 1;
      return program;
    }

    matchedCount += 1;
    return {
      ...program,
      city: match["school.city"]?.trim() || program.city,
      state: match["school.state"]?.trim() || program.state,
      website: normalizeWebsite(match["school.school_url"]) ?? program.website
    };
  });

  const programsByDivision = {
    ncaa_d1: enrichedPrograms.filter((program) => program.division === "ncaa_d1"),
    ncaa_d2: enrichedPrograms.filter((program) => program.division === "ncaa_d2"),
    ncaa_d3: enrichedPrograms.filter((program) => program.division === "ncaa_d3")
  };

  await writeJson(resolve(outputRoot, "ncaa-track-xc-all.enriched.json"), {
    programs: enrichedPrograms
  });
  await writeJson(resolve(outputRoot, "ncaa-d1-track-xc.enriched.json"), {
    programs: programsByDivision.ncaa_d1
  });
  await writeJson(resolve(outputRoot, "ncaa-d2-track-xc.enriched.json"), {
    programs: programsByDivision.ncaa_d2
  });
  await writeJson(resolve(outputRoot, "ncaa-d3-track-xc.enriched.json"), {
    programs: programsByDivision.ncaa_d3
  });
  await writeJson(resolve(outputRoot, "ncaa-track-xc-scorecard-summary.json"), {
    generatedAt: new Date().toISOString(),
    apiSource: "https://api.data.gov/ed/collegescorecard/v1/schools",
    apiKeyMode: mode,
    matchedCount,
    unmatchedCount,
    totalPrograms: enrichedPrograms.length
  });

  await writeCsv(
    resolve(outputRoot, "ncaa-track-xc-contact-entry-band-queue.csv"),
    enrichedPrograms.map((program) => ({
      division: program.division,
      schoolName: program.schoolName,
      conference: program.conference,
      city: program.city,
      state: program.state,
      website: program.website ?? "",
      contactStatus:
        program.coachContactEmail || program.admissionsContactEmail || program.coachContactName ? "in_progress" : "pending",
      entryBandStatus: program.standards?.length ? "in_progress" : "pending"
    }))
  );

  console.log(
    `Enriched NCAA directory from College Scorecard: matched=${matchedCount}, unmatched=${unmatchedCount}, total=${enrichedPrograms.length}`
  );
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to enrich NCAA directory from College Scorecard.");
  process.exitCode = 1;
});
