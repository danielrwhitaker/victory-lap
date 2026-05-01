import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeCatalogText } from "../lib/program-catalog.js";
import type { CatalogImportPayload, CatalogImportProgram } from "../services/program-catalog-import-service.js";

const require = createRequire(import.meta.url);
const ExcelJS = require("exceljs") as {
  Workbook: new () => {
    xlsx: {
      load(buffer: Buffer): Promise<void>;
    };
    getWorksheet(name: string): WorksheetLike | undefined;
  };
};

const NCAA_WORKBOOK_URL =
  "https://ncaaorg.s3.amazonaws.com/research/sportpart/RES_ProjectedSportsSponsorshipbySchool.xlsx";
const CHAMPIONSHIP_SHEET_NAME = "2. Championship Sports";

const DIVISION_MAP = {
  "Division I": "ncaa_d1",
  "Division II": "ncaa_d2",
  "Division III": "ncaa_d3"
} as const;

const SPORT_COLUMNS = {
  mensCrossCountry: "Men's Cross Country ",
  womensCrossCountry: "Women's Cross Country",
  mensTrackIndoor: "Men's Track, Indoor ",
  mensTrackOutdoor: "Men's Track, Outdoor ",
  womensTrackIndoor: "Women's Track_Indoor",
  womensTrackOutdoor: "Women's Track_Outdoor"
} as const;

type NcaaDivisionKey = (typeof DIVISION_MAP)[keyof typeof DIVISION_MAP];
type ChampionshipRow = Record<string, string | undefined>;
type WorksheetLike = {
  rowCount: number;
  getRow(rowNumber: number): {
    values: unknown[];
    getCell(columnNumber: number): {
      value: unknown;
    };
  };
};

function normalizeWorksheetCellValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "object" && value && "text" in value && typeof value.text === "string") {
    return value.text;
  }

  if (typeof value === "object" && value && "richText" in value && Array.isArray(value.richText)) {
    return value.richText
      .map((fragment: { text?: string }) => fragment.text ?? "")
      .join("");
  }

  if (typeof value === "object" && value && "result" in value && value.result !== undefined && value.result !== null) {
    return String(value.result);
  }

  if (typeof value === "object" && value && "hyperlink" in value && typeof value.hyperlink === "string") {
    return value.hyperlink;
  }

  return String(value);
}

function worksheetToJson(worksheet: WorksheetLike): ChampionshipRow[] {
  const headerRow = worksheet.getRow(1);
  const headers = headerRow.values
    .slice(1)
    .map((value: unknown) => normalizeWorksheetCellValue(value).trim());
  const rows: ChampionshipRow[] = [];

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const record: ChampionshipRow = {};
    let hasValue = false;

    headers.forEach((header: string, headerIndex: number) => {
      if (!header) {
        return;
      }

      const value = normalizeWorksheetCellValue(row.getCell(headerIndex + 1).value).trim();
      record[header] = value;
      hasValue = hasValue || value.length > 0;
    });

    if (hasValue) {
      rows.push(record);
    }
  }

  return rows;
}

function isSponsored(value: string | undefined): boolean {
  return value?.trim().toUpperCase() === "X";
}

function buildSponsorshipLabels(row: ChampionshipRow): string[] {
  const labels: string[] = [];

  if (isSponsored(row[SPORT_COLUMNS.mensCrossCountry])) {
    labels.push("Men's Cross Country");
  }
  if (isSponsored(row[SPORT_COLUMNS.womensCrossCountry])) {
    labels.push("Women's Cross Country");
  }
  if (isSponsored(row[SPORT_COLUMNS.mensTrackIndoor])) {
    labels.push("Men's Indoor Track");
  }
  if (isSponsored(row[SPORT_COLUMNS.mensTrackOutdoor])) {
    labels.push("Men's Outdoor Track");
  }
  if (isSponsored(row[SPORT_COLUMNS.womensTrackIndoor])) {
    labels.push("Women's Indoor Track");
  }
  if (isSponsored(row[SPORT_COLUMNS.womensTrackOutdoor])) {
    labels.push("Women's Outdoor Track");
  }

  return labels;
}

function shouldIncludeRow(row: ChampionshipRow): boolean {
  return buildSponsorshipLabels(row).length > 0;
}

function buildCatalogSourceId(division: NcaaDivisionKey, schoolName: string): string {
  return `ncaa-${division}-${normalizeCatalogText(schoolName)}`;
}

function buildDirectoryProgram(row: ChampionshipRow, division: NcaaDivisionKey): CatalogImportProgram {
  const schoolName = row.NAME_OFFICIAL?.trim();

  if (!schoolName) {
    throw new Error("Encountered NCAA row without NAME_OFFICIAL.");
  }

  const sponsorshipLabels = buildSponsorshipLabels(row);
  const conference = row.PRIMARY_CONFERENCE?.trim() || "Unknown conference";
  const sourceOrganization = "NCAA 2025-26 Projected Sports Sponsorship Spreadsheet";

  return {
    schoolName,
    level: "college",
    division,
    city: "Unknown",
    state: "Unknown",
    conference,
    crossCountryFocus: `NCAA directory import. Sponsors ${sponsorshipLabels.join(", ")}.`,
    cultureNote:
      "Imported from the official NCAA 2025-26 projected sports sponsorship workbook. Contact points and entry bands still need enrichment before this record is considered complete.",
    rosterSize: 0,
    verificationStatus: "pending",
    sourceOrganization,
    catalogSource: "ncaa_sponsorship_directory",
    catalogSourceId: buildCatalogSourceId(division, schoolName),
    standards: [],
    members: []
  };
}

function buildPayload(programs: CatalogImportProgram[]): CatalogImportPayload {
  return { programs };
}

async function downloadWorkbook(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Unable to download NCAA workbook: ${response.status} ${response.statusText}`);
  }

  return response.arrayBuffer();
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
    sponsorship: string;
  }>
): Promise<void> {
  const lines = [
    "division,school_name,conference,sponsorship_summary",
    ...rows.map((row) =>
      [row.division, row.schoolName, row.conference, row.sponsorship]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(",")
    )
  ];

  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${lines.join("\n")}\n`, "utf8");
}

async function main(): Promise<void> {
  const workbookBuffer = await downloadWorkbook(NCAA_WORKBOOK_URL);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(Buffer.from(workbookBuffer));
  const sheet = workbook.getWorksheet(CHAMPIONSHIP_SHEET_NAME);

  if (!sheet) {
    throw new Error(`Unable to find worksheet '${CHAMPIONSHIP_SHEET_NAME}' in NCAA workbook.`);
  }

  const rows = worksheetToJson(sheet);

  const programsByDivision: Record<NcaaDivisionKey, CatalogImportProgram[]> = {
    ncaa_d1: [],
    ncaa_d2: [],
    ncaa_d3: []
  };
  const enrichmentQueue: Array<{
    division: string;
    schoolName: string;
    conference: string;
    sponsorship: string;
  }> = [];

  for (const row of rows) {
    const rawDivision = row.PRIMARY_DIVISION?.trim() as keyof typeof DIVISION_MAP | undefined;
    const division = rawDivision ? DIVISION_MAP[rawDivision] : undefined;

    if (!division || !shouldIncludeRow(row)) {
      continue;
    }

    const program = buildDirectoryProgram(row, division);
    programsByDivision[division].push(program);
    enrichmentQueue.push({
      division,
      schoolName: program.schoolName,
      conference: program.conference,
      sponsorship: buildSponsorshipLabels(row).join(" | ")
    });
  }

  for (const division of Object.keys(programsByDivision) as NcaaDivisionKey[]) {
    programsByDivision[division].sort((left, right) => left.schoolName.localeCompare(right.schoolName));
  }
  enrichmentQueue.sort((left, right) =>
    left.division === right.division
      ? left.schoolName.localeCompare(right.schoolName)
      : left.division.localeCompare(right.division)
  );

  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = process.env.INIT_CWD
    ? resolve(process.env.INIT_CWD)
    : resolve(scriptDir, "../../../../../");
  const outputRoot = resolve(repoRoot, "apps/api/src/data/program-directory");
  const divisionFileMap: Record<NcaaDivisionKey, string> = {
    ncaa_d1: "ncaa-d1-track-xc.json",
    ncaa_d2: "ncaa-d2-track-xc.json",
    ncaa_d3: "ncaa-d3-track-xc.json"
  };

  for (const [division, fileName] of Object.entries(divisionFileMap) as Array<[NcaaDivisionKey, string]>) {
    await writeJson(resolve(outputRoot, fileName), buildPayload(programsByDivision[division]));
  }

  const allPrograms = [
    ...programsByDivision.ncaa_d1,
    ...programsByDivision.ncaa_d2,
    ...programsByDivision.ncaa_d3
  ];

  await writeJson(resolve(outputRoot, "ncaa-track-xc-all.json"), buildPayload(allPrograms));
  await writeJson(resolve(outputRoot, "ncaa-track-xc-directory-summary.json"), {
    sourceUrl: NCAA_WORKBOOK_URL,
    generatedAt: new Date().toISOString(),
    counts: {
      ncaa_d1: programsByDivision.ncaa_d1.length,
      ncaa_d2: programsByDivision.ncaa_d2.length,
      ncaa_d3: programsByDivision.ncaa_d3.length,
      total: allPrograms.length
    }
  });
  await writeCsv(resolve(outputRoot, "ncaa-track-xc-enrichment-queue.csv"), enrichmentQueue);

  console.log(
    `Generated NCAA track/XC directory: D1=${programsByDivision.ncaa_d1.length}, D2=${programsByDivision.ncaa_d2.length}, D3=${programsByDivision.ncaa_d3.length}, total=${allPrograms.length}`
  );
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed to build NCAA division directory.");
  process.exitCode = 1;
});
