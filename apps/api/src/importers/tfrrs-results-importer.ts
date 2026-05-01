import { load } from "cheerio";
import type { PublicResultsImportAthlete, PublicResultsImportPayload } from "../services/program-results-import-service.js";

export type TfrrsResultsImportConfig = {
  schoolName: string;
  level: "college" | "pro";
  division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  state: string;
  catalogSource?: string;
  catalogSourceId?: string;
  sourceLabel?: string;
  teamUrls: string[];
};

const TFRRS_BASE_URL = "https://tf.tfrrs.org";
const TFRRS_ALT_BASE_URL = "https://www.tfrrs.org";
const RETRYABLE_STATUS_CODES = new Set([408, 425, 429, 500, 502, 503, 504]);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchHtml(url: string): Promise<string> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": "Mozilla/5.0 VictoryLapCatalogBot/1.0"
        },
        signal: AbortSignal.timeout(15000)
      });

      if (!response.ok) {
        if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < 2) {
          await wait(500 * (attempt + 1));
          continue;
        }

        throw new Error(`Unable to fetch ${url}: ${response.status} ${response.statusText}`);
      }

      return response.text();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < 2) {
        await wait(500 * (attempt + 1));
        continue;
      }
    }
  }

  throw lastError ?? new Error(`Unable to fetch ${url}.`);
}

function resolveTfrrsUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }

  return new URL(pathOrUrl, TFRRS_ALT_BASE_URL).toString();
}

function canonicalizeAthleteUrl(pathOrUrl: string): string {
  const url = new URL(resolveTfrrsUrl(pathOrUrl));
  url.hostname = "tf.tfrrs.org";
  url.pathname = url.pathname.replace(/\.html$/i, "");
  return url.toString();
}

function normalizeAthleteName(value: string): string {
  const cleaned = value.replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
  if (!cleaned.includes(",")) {
    return cleaned;
  }

  const [lastName, ...rest] = cleaned.split(",");
  return `${rest.join(" ").trim()} ${lastName.trim()}`.replace(/\s+/g, " ").trim();
}

function normalizeEventName(value: string): string {
  const cleaned = value.replace(/\s+/g, " ").trim();

  const xcMatch = cleaned.match(/^(\d+(?:\.\d+)?)K\s*\(XC\)$/i);
  if (xcMatch) {
    return `${xcMatch[1]}K XC`;
  }

  const steepleMatch = cleaned.match(/^(\d{3,4})S$/i);
  if (steepleMatch) {
    return `${steepleMatch[1]}m Steeplechase`;
  }

  const meterMatch = cleaned.match(/^(\d{3,5}(?:,\d{3})?)$/);
  if (meterMatch) {
    return `${meterMatch[1].replace(",", "")}m`;
  }

  return cleaned.replace(/\(XC\)/gi, "XC").replace(/\s+/g, " ").trim();
}

function inferRelevantRunningEventGroup(eventName: string): "cross_country" | "steeple" | "middle_distance" | "distance" | "other" {
  const normalized = eventName.toLowerCase();

  if (normalized.includes("xc")) {
    return "cross_country";
  }
  if (normalized.includes("steeple")) {
    return "steeple";
  }
  if (
    normalized.includes("600") ||
    normalized.includes("800") ||
    normalized.includes("1000") ||
    normalized.includes("1200") ||
    normalized.includes("1500") ||
    normalized.includes("mile") ||
    normalized.includes("dmr") ||
    normalized.includes("distance medley") ||
    normalized.includes("4x800")
  ) {
    return "middle_distance";
  }
  if (
    normalized.includes("3000") ||
    normalized.includes("3200") ||
    normalized.includes("5000") ||
    normalized.includes("5k") ||
    normalized.includes("10000") ||
    normalized.includes("10k")
  ) {
    return "distance";
  }

  return "other";
}

function isRelevantRunningEvent(eventName: string): boolean {
  return inferRelevantRunningEventGroup(eventName) !== "other";
}

function shouldKeepMark(mark: string): boolean {
  const normalized = mark.trim().toUpperCase();
  return Boolean(normalized) && !["DNF", "DNS", "NM", "SCR"].includes(normalized);
}

function parseBestsCells(cells: string[]): Array<{ eventName: string; mark: string }> {
  const marks: Array<{ eventName: string; mark: string }> = [];

  for (let index = 0; index < cells.length; index += 2) {
    const eventName = normalizeEventName(cells[index] ?? "");
    const mark = (cells[index + 1] ?? "").trim();

    if (!eventName || !shouldKeepMark(mark)) {
      continue;
    }
    if (!isRelevantRunningEvent(eventName)) {
      continue;
    }

    marks.push({ eventName, mark });
  }

  return marks;
}

function extractAthleteLinks(html: string): Array<{ displayName: string; athleteUrl: string; sourceAthleteId?: string }> {
  const $ = load(html);
  const athletesByKey = new Map<string, { displayName: string; athleteUrl: string; sourceAthleteId?: string }>();

  $("a[href*='/athletes/']").each((_, element) => {
    const href = $(element).attr("href");
    const text = $(element).text().replace(/\s+/g, " ").trim();

    if (!href || !text) {
      return;
    }

    const athleteUrl = canonicalizeAthleteUrl(href);
    const sourceAthleteId = athleteUrl.match(/\/athletes\/(\d+)\//)?.[1];
    const dedupeKey = sourceAthleteId ?? athleteUrl;
    athletesByKey.set(dedupeKey, {
      displayName: normalizeAthleteName(text),
      athleteUrl,
      sourceAthleteId
    });
  });

  return [...athletesByKey.values()];
}

function extractAthleteResults(
  html: string,
  fallback: { displayName: string; athleteUrl: string; sourceAthleteId?: string },
  sourceLabel: string
): PublicResultsImportAthlete | null {
  const $ = load(html);
  const headerText =
    $("h3, h1")
      .map((_, element) => $(element).text().replace(/\s+/g, " ").trim())
      .get()
      .find((text) => /\([A-Z]{2,}/.test(text)) ?? "";
  const classYear = headerText.match(/\(([^)]+)\)/)?.[1];
  const pageDisplayName = headerText.replace(/\s*\([^)]+\)\s*$/, "").trim();
  const allBestsTable = $("#all_bests");
  const bestsTables = allBestsTable.length
    ? allBestsTable
    : $("table").filter((_, element) => /bests/.test($(element).attr("class") ?? ""));
  const marksByEvent = new Map<string, { eventName: string; mark: string }>();

  bestsTables.each((_, element) => {
    const cells = $(element)
      .find("th, td")
      .map((__, cell) => $(cell).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean);

    for (const mark of parseBestsCells(cells)) {
      if (!marksByEvent.has(mark.eventName)) {
        marksByEvent.set(mark.eventName, mark);
      }
    }
  });

  const marks = [...marksByEvent.values()].map((mark) => ({
    eventName: mark.eventName,
    mark: mark.mark,
    sourceUrl: fallback.athleteUrl,
    sourceLabel
  }));

  if (!marks.length) {
    return null;
  }

  return {
    sourceAthleteId: fallback.sourceAthleteId,
    athleteUrl: fallback.athleteUrl,
    displayName: pageDisplayName || fallback.displayName,
    classYear,
    marks
  };
}

async function mapWithConcurrency<TInput, TOutput>(
  items: TInput[],
  concurrency: number,
  task: (item: TInput) => Promise<TOutput>
): Promise<TOutput[]> {
  const results: TOutput[] = [];
  const queue = [...items];

  const workers = Array.from({ length: Math.max(1, concurrency) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) {
        return;
      }

      results.push(await task(item));
    }
  });

  await Promise.all(workers);
  return results;
}

export async function buildTfrrsResultsImport(config: TfrrsResultsImportConfig): Promise<PublicResultsImportPayload> {
  const teamPages = (
    await Promise.all(
      config.teamUrls.map(async (url) => {
        try {
          return await fetchHtml(resolveTfrrsUrl(url));
        } catch (error) {
          console.warn(
            `Skipping TFRRS team page ${resolveTfrrsUrl(url)} for ${config.schoolName}: ${error instanceof Error ? error.message : String(error)}`
          );
          return null;
        }
      })
    )
  ).filter((page): page is string => Boolean(page));
  const athletesByUrl = new Map<string, { displayName: string; athleteUrl: string; sourceAthleteId?: string }>();

  for (const page of teamPages) {
    for (const athlete of extractAthleteLinks(page)) {
      athletesByUrl.set(athlete.athleteUrl, athlete);
    }
  }

  const sourceLabel = config.sourceLabel ?? "TFRRS official public results";
  const athleteResults = await mapWithConcurrency([...athletesByUrl.values()], 6, async (athlete) => {
    try {
      const html = await fetchHtml(athlete.athleteUrl);
      return extractAthleteResults(html, athlete, sourceLabel);
    } catch (error) {
      console.warn(
        `Skipping TFRRS athlete page for ${athlete.displayName} (${athlete.athleteUrl}): ${error instanceof Error ? error.message : String(error)}`
      );
      return null;
    }
  });

  return {
    schoolName: config.schoolName,
    level: config.level,
    division: config.division,
    state: config.state,
    catalogSource: config.catalogSource,
    catalogSourceId: config.catalogSourceId,
    sourceType: "official_results",
    sourceLabel,
    athletes: athleteResults.filter((athlete): athlete is PublicResultsImportAthlete => Boolean(athlete))
  };
}

export function buildPepperdineTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Pepperdine University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "pepperdine-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/CA_college_m_Pepperdine.html",
      "https://www.tfrrs.org/teams/xc/CA_college_m_Pepperdine.html"
    ]
  };
}

export function buildGonzagaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Gonzaga University",
    level: "college",
    division: "ncaa_d1",
    state: "WA",
    catalogSource: "official_sidearm",
    catalogSourceId: "gonzaga-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/WA_college_m_Gonzaga.html",
      "https://www.tfrrs.org/teams/tf/WA_college_f_Gonzaga.html"
    ]
  };
}

export function buildUsfTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of San Francisco",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "usf-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/CA_college_m_San_Francisco.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_San_Francisco.html"
    ]
  };
}

export function buildDukeTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Duke University",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "duke-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/NC_college_m_Duke.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_Duke.html",
      "https://www.tfrrs.org/teams/xc/NC_college_m_Duke.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_Duke.html"
    ]
  };
}

export function buildLmuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Loyola Marymount University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "lmu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: ["https://www.tfrrs.org/teams/tf/CA_college_f_Loyola_Marymount.html"]
  };
}

export function buildLouisvilleTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Louisville",
    level: "college",
    division: "ncaa_d1",
    state: "KY",
    catalogSource: "official_sidearm",
    catalogSourceId: "louisville-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/KY_college_m_Louisville.html",
      "https://www.tfrrs.org/teams/tf/KY_college_f_Louisville.html",
      "https://www.tfrrs.org/teams/xc/KY_college_m_Louisville.html",
      "https://www.tfrrs.org/teams/xc/KY_college_f_Louisville.html"
    ]
  };
}

export function buildFloridaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Florida State University",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/FL_college_m_Florida_State.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_Florida_State.html",
      "https://www.tfrrs.org/teams/xc/FL_college_m_Florida_State.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_Florida_State.html"
    ]
  };
}

export function buildVirginiaTechTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Virginia Polytechnic Institute and State University",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "virginia-tech-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/VA_college_m_Virginia_Tech.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_Virginia_Tech.html",
      "https://www.tfrrs.org/teams/xc/VA_college_m_Virginia_Tech.html",
      "https://www.tfrrs.org/teams/xc/VA_college_f_Virginia_Tech.html"
    ]
  };
}

export function buildUncTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of North Carolina, Chapel Hill",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "unc-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/NC_college_m_North_Carolina.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_North_Carolina.html",
      "https://www.tfrrs.org/teams/xc/NC_college_m_North_Carolina.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_North_Carolina.html"
    ]
  };
}

export function buildNotreDameTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Notre Dame",
    level: "college",
    division: "ncaa_d1",
    state: "IN",
    catalogSource: "official_sidearm",
    catalogSourceId: "notre-dame-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/IN_college_m_Notre_Dame_IN.html",
      "https://www.tfrrs.org/teams/tf/IN_college_f_Notre_Dame_IN.html",
      "https://www.tfrrs.org/teams/xc/IN_college_m_Notre_Dame_IN.html",
      "https://www.tfrrs.org/teams/xc/IN_college_f_Notre_Dame_IN.html"
    ]
  };
}

export function buildBostonCollegeTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Boston College",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "boston-college-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/MA_college_m_Boston_College.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_Boston_College.html",
      "https://www.tfrrs.org/teams/xc/MA_college_m_Boston_College.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_Boston_College.html"
    ]
  };
}

export function buildSyracuseTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Syracuse University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "syracuse-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/NY_college_m_Syracuse.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Syracuse.html",
      "https://www.tfrrs.org/teams/xc/NY_college_m_Syracuse.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Syracuse.html"
    ]
  };
}

export function buildClemsonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Clemson University",
    level: "college",
    division: "ncaa_d1",
    state: "SC",
    catalogSource: "official_sidearm",
    catalogSourceId: "clemson-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/SC_college_m_Clemson.html",
      "https://www.tfrrs.org/teams/tf/SC_college_f_Clemson.html",
      "https://www.tfrrs.org/teams/xc/SC_college_m_Clemson.html",
      "https://www.tfrrs.org/teams/xc/SC_college_f_Clemson.html"
    ]
  };
}

export function buildNcStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "North Carolina State University",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "nc-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/NC_college_m_North_Carolina_St.html",
      "https://www.tfrrs.org/teams/tf/NC_college_w_North_Carolina_St.html",
      "https://www.tfrrs.org/teams/xc/NC_college_m_North_Carolina_St.html",
      "https://www.tfrrs.org/teams/xc/NC_college_w_North_Carolina_St.html"
    ]
  };
}

export function buildPittTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Pittsburgh",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "pitt-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/PA_college_m_Pittsburgh.html",
      "https://www.tfrrs.org/teams/tf/PA_college_w_Pittsburgh.html",
      "https://www.tfrrs.org/teams/xc/PA_college_m_Pittsburgh.html",
      "https://www.tfrrs.org/teams/xc/PA_college_w_Pittsburgh.html"
    ]
  };
}

export function buildMiamiTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Miami (Florida)",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "miami-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/FL_college_m_Miami_FL.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_Miami_FL.html",
      "https://www.tfrrs.org/teams/xc/FL_college_m_Miami_FL.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_Miami_FL.html"
    ]
  };
}

export function buildWakeForestTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Wake Forest University",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "wake-forest-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/NC_college_m_Wake_Forest.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_Wake_Forest.html",
      "https://www.tfrrs.org/teams/xc/NC_college_m_Wake_Forest.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_Wake_Forest.html"
    ]
  };
}

export function buildGeorgiaTechTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Georgia Institute of Technology",
    level: "college",
    division: "ncaa_d1",
    state: "GA",
    catalogSource: "official_results",
    catalogSourceId: "georgia-tech-tfrrs",
    sourceLabel: "Official TFRRS results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/GA_college_m_Georgia_Tech.html",
      "https://www.tfrrs.org/teams/tf/GA_college_f_Georgia_Tech.html",
      "https://www.tfrrs.org/teams/xc/GA_college_m_Georgia_Tech.html",
      "https://www.tfrrs.org/teams/xc/GA_college_f_Georgia_Tech.html"
    ]
  };
}

export function buildVirginiaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Virginia",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "virginia-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/VA_college_m_Virginia.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_Virginia.html",
      "https://www.tfrrs.org/teams/xc/VA_college_m_Virginia.html",
      "https://www.tfrrs.org/teams/xc/VA_college_f_Virginia.html"
    ]
  };
}

export function buildCaliforniaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of California, Berkeley",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "california-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/CA_college_m_California_CA.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_California_CA.html",
      "https://www.tfrrs.org/teams/xc/CA_college_m_California_CA.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_California_CA.html"
    ]
  };
}

export function buildSmuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Southern Methodist University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "smu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/TX_college_f_SMU.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_SMU.html"
    ]
  };
}

export function buildStanfordTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Stanford University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "stanford-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/CA_college_m_Stanford.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_Stanford.html",
      "https://www.tfrrs.org/teams/xc/CA_college_m_Stanford.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_Stanford.html"
    ]
  };
}

export function buildMichiganTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Michigan",
    level: "college",
    division: "ncaa_d1",
    state: "MI",
    catalogSource: "official_sidearm",
    catalogSourceId: "michigan-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MI_college_m_Michigan.html",
      "https://www.tfrrs.org/teams/xc/MI_college_f_Michigan.html",
      "https://www.tfrrs.org/teams/tf/MI_college_m_Michigan.html",
      "https://www.tfrrs.org/teams/tf/MI_college_f_Michigan.html"
    ]
  };
}

export function buildIllinoisTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Illinois Urbana-Champaign",
    level: "college",
    division: "ncaa_d1",
    state: "IL",
    catalogSource: "official_sidearm",
    catalogSourceId: "illinois-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IL_college_m_Illinois.html",
      "https://www.tfrrs.org/teams/xc/IL_college_f_Illinois.html",
      "https://www.tfrrs.org/teams/tf/IL_college_m_Illinois.html",
      "https://www.tfrrs.org/teams/tf/IL_college_f_Illinois.html"
    ]
  };
}

export function buildMinnesotaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Minnesota, Twin Cities",
    level: "college",
    division: "ncaa_d1",
    state: "MN",
    catalogSource: "official_sidearm",
    catalogSourceId: "minnesota-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MN_college_m_Minnesota.html",
      "https://www.tfrrs.org/teams/xc/MN_college_f_Minnesota.html",
      "https://www.tfrrs.org/teams/tf/MN_college_m_Minnesota.html",
      "https://www.tfrrs.org/teams/tf/MN_college_f_Minnesota.html"
    ]
  };
}

export function buildIndianaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Indiana University, Bloomington",
    level: "college",
    division: "ncaa_d1",
    state: "IN",
    catalogSource: "official_sidearm",
    catalogSourceId: "indiana-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/IN_college_m_Indiana_IN.html",
      "https://www.tfrrs.org/teams/tf/IN_college_f_Indiana_IN.html"
    ]
  };
}

export function buildMichiganStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Michigan State University",
    level: "college",
    division: "ncaa_d1",
    state: "MI",
    catalogSource: "official_sidearm",
    catalogSourceId: "michigan-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MI_college_m_Michigan_State.html",
      "https://www.tfrrs.org/teams/xc/MI_college_f_Michigan_State.html",
      "https://www.tfrrs.org/teams/tf/MI_college_m_Michigan_State.html",
      "https://www.tfrrs.org/teams/tf/MI_college_f_Michigan_State.html"
    ]
  };
}

export function buildNebraskaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Nebraska-Lincoln",
    level: "college",
    division: "ncaa_d1",
    state: "NE",
    catalogSource: "official_sidearm",
    catalogSourceId: "nebraska-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NE_college_m_Nebraska.html",
      "https://www.tfrrs.org/teams/xc/NE_college_f_Nebraska.html",
      "https://www.tfrrs.org/teams/tf/NE_college_m_Nebraska.html",
      "https://www.tfrrs.org/teams/tf/NE_college_f_Nebraska.html"
    ]
  };
}

export function buildNorthwesternTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Northwestern University",
    level: "college",
    division: "ncaa_d1",
    state: "IL",
    catalogSource: "official_sidearm",
    catalogSourceId: "northwestern-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IL_college_f_Northwestern_IL.html",
      "https://www.tfrrs.org/teams/tf/IL_college_f_Northwestern_IL.html"
    ]
  };
}

export function buildPurdueTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Purdue University",
    level: "college",
    division: "ncaa_d1",
    state: "IN",
    catalogSource: "official_sidearm",
    catalogSourceId: "purdue-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IN_college_m_Purdue.html",
      "https://www.tfrrs.org/teams/xc/IN_college_f_Purdue.html",
      "https://www.tfrrs.org/teams/tf/IN_college_m_Purdue.html",
      "https://www.tfrrs.org/teams/tf/IN_college_f_Purdue.html"
    ]
  };
}

export function buildRutgersTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Rutgers, The State University of New Jersey, New Brunswick",
    level: "college",
    division: "ncaa_d1",
    state: "NJ",
    catalogSource: "official_sidearm",
    catalogSourceId: "rutgers-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NJ_college_m_Rutgers.html",
      "https://www.tfrrs.org/teams/xc/NJ_college_f_Rutgers.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_m_Rutgers.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_f_Rutgers.html"
    ]
  };
}

export function buildIowaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Iowa",
    level: "college",
    division: "ncaa_d1",
    state: "IA",
    catalogSource: "official_sidearm",
    catalogSourceId: "iowa-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IA_college_m_Iowa.html",
      "https://www.tfrrs.org/teams/xc/IA_college_f_Iowa.html",
      "https://www.tfrrs.org/teams/tf/IA_college_m_Iowa.html",
      "https://www.tfrrs.org/teams/tf/IA_college_f_Iowa.html"
    ]
  };
}

export function buildMarylandTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Maryland, College Park",
    level: "college",
    division: "ncaa_d1",
    state: "MD",
    catalogSource: "official_sidearm",
    catalogSourceId: "maryland-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MD_college_m_Maryland.html",
      "https://www.tfrrs.org/teams/xc/MD_college_f_Maryland.html",
      "https://www.tfrrs.org/teams/tf/MD_college_m_Maryland.html",
      "https://www.tfrrs.org/teams/tf/MD_college_f_Maryland.html"
    ]
  };
}

export function buildByuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Brigham Young University",
    level: "college",
    division: "ncaa_d1",
    state: "UT",
    catalogSource: "official_sidearm",
    catalogSourceId: "byu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/UT_college_m_BYU.html",
      "https://www.tfrrs.org/teams/xc/UT_college_f_BYU.html",
      "https://www.tfrrs.org/teams/tf/UT_college_m_BYU.html",
      "https://www.tfrrs.org/teams/tf/UT_college_f_BYU.html"
    ]
  };
}

export function buildBaylorTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Baylor University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "baylor-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Baylor.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Baylor.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Baylor.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Baylor.html"
    ]
  };
}

export function buildColoradoTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Colorado Boulder",
    level: "college",
    division: "ncaa_d1",
    state: "CO",
    catalogSource: "official_sidearm",
    catalogSourceId: "colorado-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CO_college_m_Colorado.html",
      "https://www.tfrrs.org/teams/xc/CO_college_f_Colorado.html",
      "https://www.tfrrs.org/teams/tf/CO_college_m_Colorado.html",
      "https://www.tfrrs.org/teams/tf/CO_college_f_Colorado.html"
    ]
  };
}

export function buildBoiseStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Boise State University",
    level: "college",
    division: "ncaa_d1",
    state: "ID",
    catalogSource: "official_sidearm",
    catalogSourceId: "boise-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/ID_college_m_Boise_State.html",
      "https://www.tfrrs.org/teams/xc/ID_college_f_Boise_State.html",
      "https://www.tfrrs.org/teams/tf/ID_college_m_Boise_State.html",
      "https://www.tfrrs.org/teams/tf/ID_college_f_Boise_State.html"
    ]
  };
}

export function buildAirForceTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "United States Air Force Academy",
    level: "college",
    division: "ncaa_d1",
    state: "CO",
    catalogSource: "official_sidearm",
    catalogSourceId: "air-force-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CO_college_m_Air_Force.html",
      "https://www.tfrrs.org/teams/xc/CO_college_f_Air_Force.html",
      "https://www.tfrrs.org/teams/tf/CO_college_m_Air_Force.html",
      "https://www.tfrrs.org/teams/tf/CO_college_f_Air_Force.html"
    ]
  };
}

export function buildColoradoStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Colorado State University",
    level: "college",
    division: "ncaa_d1",
    state: "CO",
    catalogSource: "official_sidearm",
    catalogSourceId: "colorado-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CO_college_m_Colorado_State.html",
      "https://www.tfrrs.org/teams/xc/CO_college_f_Colorado_State.html",
      "https://www.tfrrs.org/teams/tf/CO_college_m_Colorado_State.html",
      "https://www.tfrrs.org/teams/tf/CO_college_f_Colorado_State.html"
    ]
  };
}

export function buildNewMexicoTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of New Mexico",
    level: "college",
    division: "ncaa_d1",
    state: "NM",
    catalogSource: "official_sidearm",
    catalogSourceId: "new-mexico-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NM_college_m_New_Mexico.html",
      "https://www.tfrrs.org/teams/xc/NM_college_f_New_Mexico.html",
      "https://www.tfrrs.org/teams/tf/NM_college_m_New_Mexico.html",
      "https://www.tfrrs.org/teams/tf/NM_college_f_New_Mexico.html"
    ]
  };
}

export function buildFresnoStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "California State University, Fresno",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "fresno-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_m_Fresno_State.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_Fresno_State.html",
      "https://www.tfrrs.org/teams/tf/CA_college_m_Fresno_State.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_Fresno_State.html"
    ]
  };
}

export function buildSanDiegoStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "San Diego State University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "san-diego-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_f_San_Diego_State.html",
      "https://www.tfrrs.org/teams/CA_college_f_San_Diego_State.html"
    ]
  };
}

export function buildNevadaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Nevada, Reno",
    level: "college",
    division: "ncaa_d1",
    state: "NV",
    catalogSource: "official_sidearm",
    catalogSourceId: "nevada-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NV_college_m_Nevada.html",
      "https://www.tfrrs.org/teams/xc/NV_college_f_Nevada.html",
      "https://www.tfrrs.org/teams/tf/NV_college_m_Nevada.html",
      "https://www.tfrrs.org/teams/tf/NV_college_f_Nevada.html"
    ]
  };
}

export function buildUtahStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Utah State University",
    level: "college",
    division: "ncaa_d1",
    state: "UT",
    catalogSource: "official_sidearm",
    catalogSourceId: "utah-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/UT_college_m_Utah_State.html",
      "https://www.tfrrs.org/teams/xc/UT_college_f_Utah_State.html",
      "https://www.tfrrs.org/teams/tf/UT_college_m_Utah_State.html",
      "https://www.tfrrs.org/teams/tf/UT_college_f_Utah_State.html"
    ]
  };
}

export function buildSanJoseStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "San Jose State University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "san-jose-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_m_San_Jose_State.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_San_Jose_State.html",
      "https://www.tfrrs.org/teams/tf/CA_college_m_San_Jose_State.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_San_Jose_State.html"
    ]
  };
}

export function buildUnlvTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Nevada, Las Vegas",
    level: "college",
    division: "ncaa_d1",
    state: "NV",
    catalogSource: "official_sidearm",
    catalogSourceId: "unlv-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NV_college_f_UNLV.html",
      "https://www.tfrrs.org/teams/tf/NV_college_f_UNLV.html"
    ]
  };
}

export function buildWyomingTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Wyoming",
    level: "college",
    division: "ncaa_d1",
    state: "WY",
    catalogSource: "official_sidearm",
    catalogSourceId: "wyoming-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WY_college_m_Wyoming.html",
      "https://www.tfrrs.org/teams/xc/WY_college_f_Wyoming.html",
      "https://www.tfrrs.org/teams/tf/WY_college_m_Wyoming.html",
      "https://www.tfrrs.org/teams/tf/WY_college_f_Wyoming.html"
    ]
  };
}

export function buildKansasTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Kansas",
    level: "college",
    division: "ncaa_d1",
    state: "KS",
    catalogSource: "official_sidearm",
    catalogSourceId: "kansas-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/KS_college_m_Kansas.html",
      "https://www.tfrrs.org/teams/xc/KS_college_f_Kansas.html",
      "https://www.tfrrs.org/teams/tf/KS_college_m_Kansas.html",
      "https://www.tfrrs.org/teams/tf/KS_college_f_Kansas.html"
    ]
  };
}

export function buildIowaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Iowa State University",
    level: "college",
    division: "ncaa_d1",
    state: "IA",
    catalogSource: "official_sidearm",
    catalogSourceId: "iowa-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IA_college_m_Iowa_State.html",
      "https://www.tfrrs.org/teams/xc/IA_college_f_Iowa_State.html",
      "https://www.tfrrs.org/teams/tf/IA_college_m_Iowa_State.html",
      "https://www.tfrrs.org/teams/tf/IA_college_f_Iowa_State.html"
    ]
  };
}

export function buildKansasStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Kansas State University",
    level: "college",
    division: "ncaa_d1",
    state: "KS",
    catalogSource: "official_sidearm",
    catalogSourceId: "kansas-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/KS_college_m_Kansas_State.html",
      "https://www.tfrrs.org/teams/xc/KS_college_f_Kansas_State.html",
      "https://www.tfrrs.org/teams/tf/KS_college_m_Kansas_State.html",
      "https://www.tfrrs.org/teams/tf/KS_college_f_Kansas_State.html"
    ]
  };
}

export function buildTcuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Texas Christian University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "tcu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_TCU.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_TCU.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_TCU.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_TCU.html"
    ]
  };
}

export function buildArizonaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Arizona",
    level: "college",
    division: "ncaa_d1",
    state: "AZ",
    catalogSource: "official_sidearm",
    catalogSourceId: "arizona-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AZ_college_m_Arizona.html",
      "https://www.tfrrs.org/teams/xc/AZ_college_f_Arizona.html",
      "https://www.tfrrs.org/teams/tf/AZ_college_m_Arizona.html",
      "https://www.tfrrs.org/teams/tf/AZ_college_f_Arizona.html"
    ]
  };
}

export function buildArizonaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Arizona State University",
    level: "college",
    division: "ncaa_d1",
    state: "AZ",
    catalogSource: "official_sidearm",
    catalogSourceId: "arizona-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AZ_college_m_Arizona_State.html",
      "https://www.tfrrs.org/teams/xc/AZ_college_f_Arizona_State.html",
      "https://www.tfrrs.org/teams/tf/AZ_college_m_Arizona_State.html",
      "https://www.tfrrs.org/teams/tf/AZ_college_f_Arizona_State.html"
    ]
  };
}

export function buildOklahomaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Oklahoma State University",
    level: "college",
    division: "ncaa_d1",
    state: "OK",
    catalogSource: "official_sidearm",
    catalogSourceId: "oklahoma-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OK_college_m_Oklahoma_State.html",
      "https://www.tfrrs.org/teams/xc/OK_college_f_Oklahoma_State.html",
      "https://www.tfrrs.org/teams/tf/OK_college_m_Oklahoma_State.html",
      "https://www.tfrrs.org/teams/tf/OK_college_f_Oklahoma_State.html"
    ]
  };
}

export function buildUtahTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Utah",
    level: "college",
    division: "ncaa_d1",
    state: "UT",
    catalogSource: "official_sidearm",
    catalogSourceId: "utah-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/UT_college_m_Utah.html",
      "https://www.tfrrs.org/teams/xc/UT_college_f_Utah.html",
      "https://www.tfrrs.org/teams/tf/UT_college_m_Utah.html",
      "https://www.tfrrs.org/teams/tf/UT_college_f_Utah.html"
    ]
  };
}

export function buildHoustonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Houston",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "houston-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Houston.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Houston.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Houston.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Houston.html"
    ]
  };
}

export function buildUcfTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Central Florida",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "ucf-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/FL_college_m_Central_Florida.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_Central_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_m_Central_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_Central_Florida.html"
    ]
  };
}

export function buildCincinnatiTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Cincinnati",
    level: "college",
    division: "ncaa_d1",
    state: "OH",
    catalogSource: "official_sidearm",
    catalogSourceId: "cincinnati-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OH_college_m_Cincinnati.html",
      "https://www.tfrrs.org/teams/xc/OH_college_f_Cincinnati.html",
      "https://www.tfrrs.org/teams/tf/OH_college_m_Cincinnati.html",
      "https://www.tfrrs.org/teams/tf/OH_college_f_Cincinnati.html"
    ]
  };
}

export function buildButlerTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Butler University",
    level: "college",
    division: "ncaa_d1",
    state: "IN",
    catalogSource: "official_sidearm",
    catalogSourceId: "butler-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IN_college_m_Butler.html",
      "https://www.tfrrs.org/teams/xc/IN_college_f_Butler.html",
      "https://www.tfrrs.org/teams/tf/IN_college_m_Butler.html",
      "https://www.tfrrs.org/teams/tf/IN_college_f_Butler.html"
    ]
  };
}

export function buildLaSalleTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "La Salle University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "la-salle-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_La_Salle.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_La_Salle.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_La_Salle.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_La_Salle.html"
    ]
  };
}

export function buildDavidsonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Davidson College",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "davidson-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NC_college_m_Davidson.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_Davidson.html",
      "https://www.tfrrs.org/teams/tf/NC_college_m_Davidson.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_Davidson.html"
    ]
  };
}

export function buildRichmondTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Richmond",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "richmond-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/VA_college_m_Richmond.html",
      "https://www.tfrrs.org/teams/xc/VA_college_f_Richmond.html",
      "https://www.tfrrs.org/teams/tf/VA_college_m_Richmond.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_Richmond.html"
    ]
  };
}

export function buildFordhamTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Fordham University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "fordham-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Fordham.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Fordham.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Fordham.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Fordham.html"
    ]
  };
}

export function buildGeorgeMasonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "George Mason University",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "george-mason-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/VA_college_m_George_Mason.html",
      "https://www.tfrrs.org/teams/xc/VA_college_f_George_Mason.html",
      "https://www.tfrrs.org/teams/tf/VA_college_m_George_Mason.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_George_Mason.html"
    ]
  };
}

export function buildGeorgeWashingtonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "George Washington University",
    level: "college",
    division: "ncaa_d1",
    state: "DC",
    catalogSource: "official_sidearm",
    catalogSourceId: "george-washington-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/DC_college_m_George_Washington.html",
      "https://www.tfrrs.org/teams/xc/DC_college_f_George_Washington.html",
      "https://www.tfrrs.org/teams/tf/DC_college_m_George_Washington.html",
      "https://www.tfrrs.org/teams/tf/DC_college_f_George_Washington.html"
    ]
  };
}

export function buildLoyolaChicagoTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Loyola University Chicago",
    level: "college",
    division: "ncaa_d1",
    state: "IL",
    catalogSource: "official_sidearm",
    catalogSourceId: "loyola-chicago-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IL_college_m_Loyola_IL.html",
      "https://www.tfrrs.org/teams/xc/IL_college_f_Loyola_IL.html",
      "https://www.tfrrs.org/teams/tf/IL_college_m_Loyola_IL.html",
      "https://www.tfrrs.org/teams/tf/IL_college_f_Loyola_IL.html"
    ]
  };
}

export function buildSaintJosephsTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Saint Joseph's University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "saint-josephs-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_St_Josephs_PA.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_St_Josephs_PA.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_St_Josephs_PA.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_St_Josephs_PA.html"
    ]
  };
}

export function buildSaintLouisTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Saint Louis University",
    level: "college",
    division: "ncaa_d1",
    state: "MO",
    catalogSource: "official_sidearm",
    catalogSourceId: "saint-louis-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MO_college_m_St_Louis_U.html",
      "https://www.tfrrs.org/teams/xc/MO_college_f_St_Louis_U.html",
      "https://www.tfrrs.org/teams/tf/MO_college_m_St_Louis_U.html",
      "https://www.tfrrs.org/teams/tf/MO_college_f_St_Louis_U.html"
    ]
  };
}

export function buildRhodeIslandTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Rhode Island",
    level: "college",
    division: "ncaa_d1",
    state: "RI",
    catalogSource: "official_sidearm",
    catalogSourceId: "rhode-island-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/RI_college_m_Rhode_Island.html",
      "https://www.tfrrs.org/teams/xc/RI_college_f_Rhode_Island.html",
      "https://www.tfrrs.org/teams/tf/RI_college_m_Rhode_Island.html",
      "https://www.tfrrs.org/teams/tf/RI_college_f_Rhode_Island.html"
    ]
  };
}

export function buildDaytonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Dayton",
    level: "college",
    division: "ncaa_d1",
    state: "OH",
    catalogSource: "official_sidearm",
    catalogSourceId: "dayton-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OH_college_m_Dayton.html",
      "https://www.tfrrs.org/teams/xc/OH_college_f_Dayton.html",
      "https://www.tfrrs.org/teams/tf/OH_college_m_Dayton.html",
      "https://www.tfrrs.org/teams/tf/OH_college_f_Dayton.html"
    ]
  };
}

export function buildVcuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Virginia Commonwealth University",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "vcu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/VA_college_m_VCU.html",
      "https://www.tfrrs.org/teams/xc/VA_college_f_VCU.html",
      "https://www.tfrrs.org/teams/tf/VA_college_m_VCU.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_VCU.html"
    ]
  };
}

export function buildStBonaventureTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "St. Bonaventure University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "st-bonaventure-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_St_Bonaventure.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_St_Bonaventure.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_St_Bonaventure.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_St_Bonaventure.html"
    ]
  };
}

export function buildMemphisTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Memphis",
    level: "college",
    division: "ncaa_d1",
    state: "TN",
    catalogSource: "official_sidearm",
    catalogSourceId: "memphis-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TN_college_m_Memphis.html",
      "https://www.tfrrs.org/teams/xc/TN_college_f_Memphis.html",
      "https://www.tfrrs.org/teams/tf/TN_college_m_Memphis.html",
      "https://www.tfrrs.org/teams/tf/TN_college_f_Memphis.html"
    ]
  };
}

export function buildEastCarolinaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "East Carolina University",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "east-carolina-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NC_college_m_East_Carolina.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_East_Carolina.html",
      "https://www.tfrrs.org/teams/tf/NC_college_m_East_Carolina.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_East_Carolina.html"
    ]
  };
}

export function buildSouthFloridaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of South Florida",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-florida-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/FL_college_m_South_Florida.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_South_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_m_South_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_South_Florida.html"
    ]
  };
}

export function buildTulsaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Tulsa",
    level: "college",
    division: "ncaa_d1",
    state: "OK",
    catalogSource: "official_sidearm",
    catalogSourceId: "tulsa-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OK_college_m_Tulsa.html",
      "https://www.tfrrs.org/teams/xc/OK_college_f_Tulsa.html",
      "https://www.tfrrs.org/teams/tf/OK_college_m_Tulsa.html",
      "https://www.tfrrs.org/teams/tf/OK_college_f_Tulsa.html"
    ]
  };
}

export function buildUabTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Alabama at Birmingham",
    level: "college",
    division: "ncaa_d1",
    state: "AL",
    catalogSource: "official_sidearm",
    catalogSourceId: "uab-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AL_college_m_UAB.html",
      "https://www.tfrrs.org/teams/xc/AL_college_f_UAB.html",
      "https://www.tfrrs.org/teams/tf/AL_college_m_UAB.html",
      "https://www.tfrrs.org/teams/tf/AL_college_f_UAB.html"
    ]
  };
}

export function buildCharlotteTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Charlotte",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "charlotte-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NC_college_m_Charlotte.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_Charlotte.html",
      "https://www.tfrrs.org/teams/tf/NC_college_m_Charlotte.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_Charlotte.html"
    ]
  };
}

export function buildNorthTexasTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of North Texas",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "north-texas-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_North_Texas.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_North_Texas.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_North_Texas.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_North_Texas.html"
    ]
  };
}

export function buildRiceTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Rice University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "rice-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Rice.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Rice.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Rice.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Rice.html"
    ]
  };
}

export function buildFloridaAtlanticTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Florida Atlantic University",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-atlantic-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/FL_college_m_Florida_Atlantic.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_Florida_Atlantic.html",
      "https://www.tfrrs.org/teams/tf/FL_college_m_Florida_Atlantic.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_Florida_Atlantic.html"
    ]
  };
}

export function buildTempleTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Temple University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "temple-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Temple.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Temple.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Temple.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Temple.html"
    ]
  };
}

export function buildTulaneTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Tulane University",
    level: "college",
    division: "ncaa_d1",
    state: "LA",
    catalogSource: "official_sidearm",
    catalogSourceId: "tulane-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/LA_college_m_Tulane.html",
      "https://www.tfrrs.org/teams/xc/LA_college_f_Tulane.html",
      "https://www.tfrrs.org/teams/tf/LA_college_m_Tulane.html",
      "https://www.tfrrs.org/teams/tf/LA_college_f_Tulane.html"
    ]
  };
}

export function buildUtsaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "The University of Texas at San Antonio",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "utsa-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_UTSA.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_UTSA.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_UTSA.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_UTSA.html"
    ]
  };
}

export function buildWichitaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Wichita State University",
    level: "college",
    division: "ncaa_d1",
    state: "KS",
    catalogSource: "official_sidearm",
    catalogSourceId: "wichita-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/KS_college_m_Wichita_State.html",
      "https://www.tfrrs.org/teams/xc/KS_college_f_Wichita_State.html",
      "https://www.tfrrs.org/teams/tf/KS_college_m_Wichita_State.html",
      "https://www.tfrrs.org/teams/tf/KS_college_f_Wichita_State.html"
    ]
  };
}

export function buildNavyTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "United States Naval Academy",
    level: "college",
    division: "ncaa_d1",
    state: "MD",
    catalogSource: "official_sidearm",
    catalogSourceId: "navy-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MD_college_m_Navy.html",
      "https://www.tfrrs.org/teams/xc/MD_college_f_Navy.html",
      "https://www.tfrrs.org/teams/tf/MD_college_m_Navy.html",
      "https://www.tfrrs.org/teams/tf/MD_college_f_Navy.html"
    ]
  };
}

export function buildAmericanTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "American University",
    level: "college",
    division: "ncaa_d1",
    state: "DC",
    catalogSource: "official_sidearm",
    catalogSourceId: "american-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/DC_college_m_American.html",
      "https://www.tfrrs.org/teams/xc/DC_college_f_American.html",
      "https://www.tfrrs.org/teams/tf/DC_college_m_American.html",
      "https://www.tfrrs.org/teams/tf/DC_college_f_American.html"
    ]
  };
}

export function buildBostonUniversityTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Boston University",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "boston-university-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MA_college_m_Boston_U.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_Boston_U.html",
      "https://www.tfrrs.org/teams/tf/MA_college_m_Boston_U.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_Boston_U.html"
    ]
  };
}

export function buildBucknellTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Bucknell University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "bucknell-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Bucknell.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Bucknell.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Bucknell.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Bucknell.html"
    ]
  };
}

export function buildColgateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Colgate University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "colgate-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Colgate.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Colgate.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Colgate.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Colgate.html"
    ]
  };
}

export function buildArmyTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "United States Military Academy",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "army-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Army_West_Point.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Army_West_Point.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Army_West_Point.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Army_West_Point.html"
    ]
  };
}

export function buildHolyCrossTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "College of the Holy Cross",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "holy-cross-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MA_college_m_Holy_Cross.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_Holy_Cross.html",
      "https://www.tfrrs.org/teams/tf/MA_college_m_Holy_Cross.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_Holy_Cross.html"
    ]
  };
}

export function buildLafayetteTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Lafayette College",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "lafayette-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Lafayette.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Lafayette.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Lafayette.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Lafayette.html"
    ]
  };
}

export function buildLehighTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Lehigh University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "lehigh-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Lehigh.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Lehigh.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Lehigh.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Lehigh.html"
    ]
  };
}

export function buildLoyolaMarylandTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Loyola University Maryland",
    level: "college",
    division: "ncaa_d1",
    state: "MD",
    catalogSource: "official_sidearm",
    catalogSourceId: "loyola-maryland-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MD_college_m_Loyola_MD.html",
      "https://www.tfrrs.org/teams/xc/MD_college_f_Loyola_MD.html",
      "https://www.tfrrs.org/teams/tf/MD_college_m_Loyola_MD.html",
      "https://www.tfrrs.org/teams/tf/MD_college_f_Loyola_MD.html"
    ]
  };
}

export function buildAppStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Appalachian State University",
    level: "college",
    division: "ncaa_d1",
    state: "NC",
    catalogSource: "official_sidearm",
    catalogSourceId: "app-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NC_college_m_Appalachian_State.html",
      "https://www.tfrrs.org/teams/xc/NC_college_f_Appalachian_State.html",
      "https://www.tfrrs.org/teams/tf/NC_college_m_Appalachian_State.html",
      "https://www.tfrrs.org/teams/tf/NC_college_f_Appalachian_State.html"
    ]
  };
}

export function buildArkansasStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Arkansas State University",
    level: "college",
    division: "ncaa_d1",
    state: "AR",
    catalogSource: "official_sidearm",
    catalogSourceId: "arkansas-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AR_college_m_Arkansas_State.html",
      "https://www.tfrrs.org/teams/xc/AR_college_f_Arkansas_State.html",
      "https://www.tfrrs.org/teams/tf/AR_college_m_Arkansas_State.html",
      "https://www.tfrrs.org/teams/tf/AR_college_f_Arkansas_State.html"
    ]
  };
}

export function buildCoastalCarolinaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Coastal Carolina University",
    level: "college",
    division: "ncaa_d1",
    state: "SC",
    catalogSource: "official_sidearm",
    catalogSourceId: "coastal-carolina-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/SC_college_m_Coastal_Carolina.html",
      "https://www.tfrrs.org/teams/xc/SC_college_f_Coastal_Carolina.html",
      "https://www.tfrrs.org/teams/tf/SC_college_m_Coastal_Carolina.html",
      "https://www.tfrrs.org/teams/tf/SC_college_f_Coastal_Carolina.html"
    ]
  };
}

export function buildGeorgiaSouthernTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Georgia Southern University",
    level: "college",
    division: "ncaa_d1",
    state: "GA",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-southern-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/GA_college_m_Georgia_Southern.html",
      "https://www.tfrrs.org/teams/xc/GA_college_f_Georgia_Southern.html",
      "https://www.tfrrs.org/teams/tf/GA_college_m_Georgia_Southern.html",
      "https://www.tfrrs.org/teams/tf/GA_college_f_Georgia_Southern.html"
    ]
  };
}

export function buildTexasStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Texas State University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Texas_State.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Texas_State.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Texas_State.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Texas_State.html"
    ]
  };
}

export function buildSouthAlabamaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of South Alabama",
    level: "college",
    division: "ncaa_d1",
    state: "AL",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-alabama-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AL_college_m_South_Alabama.html",
      "https://www.tfrrs.org/teams/xc/AL_college_f_South_Alabama.html",
      "https://www.tfrrs.org/teams/tf/AL_college_m_South_Alabama.html",
      "https://www.tfrrs.org/teams/tf/AL_college_f_South_Alabama.html"
    ]
  };
}

export function buildSouthernMissTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "The University of Southern Mississippi",
    level: "college",
    division: "ncaa_d1",
    state: "MS",
    catalogSource: "official_sidearm",
    catalogSourceId: "southern-miss-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MS_college_m_Southern_Miss.html",
      "https://www.tfrrs.org/teams/xc/MS_college_f_Southern_Miss.html",
      "https://www.tfrrs.org/teams/tf/MS_college_m_Southern_Miss.html",
      "https://www.tfrrs.org/teams/tf/MS_college_f_Southern_Miss.html"
    ]
  };
}

export function buildTroyTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Troy University",
    level: "college",
    division: "ncaa_d1",
    state: "AL",
    catalogSource: "official_sidearm",
    catalogSourceId: "troy-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AL_college_m_Troy.html",
      "https://www.tfrrs.org/teams/xc/AL_college_f_Troy.html",
      "https://www.tfrrs.org/teams/tf/AL_college_m_Troy.html",
      "https://www.tfrrs.org/teams/tf/AL_college_f_Troy.html"
    ]
  };
}

export function buildGeorgiaStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Georgia State University",
    level: "college",
    division: "ncaa_d1",
    state: "GA",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/GA_college_f_Georgia_State.html",
      "https://www.tfrrs.org/teams/tf/GA_college_f_Georgia_State.html"
    ]
  };
}

export function buildJamesMadisonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "James Madison University",
    level: "college",
    division: "ncaa_d1",
    state: "VA",
    catalogSource: "official_sidearm",
    catalogSourceId: "james-madison-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/VA_college_f_James_Madison.html",
      "https://www.tfrrs.org/teams/tf/VA_college_f_James_Madison.html"
    ]
  };
}

export function buildMarshallTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Marshall University",
    level: "college",
    division: "ncaa_d1",
    state: "WV",
    catalogSource: "official_sidearm",
    catalogSourceId: "marshall-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WV_college_m_Marshall.html",
      "https://www.tfrrs.org/teams/xc/WV_college_f_Marshall.html",
      "https://www.tfrrs.org/teams/tf/WV_college_m_Marshall.html",
      "https://www.tfrrs.org/teams/tf/WV_college_f_Marshall.html"
    ]
  };
}

export function buildLouisianaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Louisiana at Lafayette",
    level: "college",
    division: "ncaa_d1",
    state: "LA",
    catalogSource: "official_sidearm",
    catalogSourceId: "louisiana-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/LA_college_m_Louisiana.html",
      "https://www.tfrrs.org/teams/xc/LA_college_f_Louisiana.html",
      "https://www.tfrrs.org/teams/tf/LA_college_m_Louisiana.html",
      "https://www.tfrrs.org/teams/tf/LA_college_f_Louisiana.html"
    ]
  };
}

export function buildUlmTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Louisiana Monroe",
    level: "college",
    division: "ncaa_d1",
    state: "LA",
    catalogSource: "official_sidearm",
    catalogSourceId: "ulm-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/LA_college_m_ULM.html",
      "https://www.tfrrs.org/teams/xc/LA_college_f_ULM.html",
      "https://www.tfrrs.org/teams/tf/LA_college_m_ULM.html",
      "https://www.tfrrs.org/teams/tf/LA_college_f_ULM.html"
    ]
  };
}

export function buildUAlbanyTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University at Albany",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "ualbany-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Albany.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Albany.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Albany.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Albany.html"
    ]
  };
}

export function buildBinghamtonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Binghamton University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "binghamton-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Binghamton.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Binghamton.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Binghamton.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Binghamton.html"
    ]
  };
}

export function buildUnhTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of New Hampshire",
    level: "college",
    division: "ncaa_d1",
    state: "NH",
    catalogSource: "official_sidearm",
    catalogSourceId: "unh-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NH_college_m_New_Hampshire.html",
      "https://www.tfrrs.org/teams/xc/NH_college_f_New_Hampshire.html",
      "https://www.tfrrs.org/teams/tf/NH_college_m_New_Hampshire.html",
      "https://www.tfrrs.org/teams/tf/NH_college_f_New_Hampshire.html"
    ]
  };
}

export function buildWashingtonStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Washington State University",
    level: "college",
    division: "ncaa_d1",
    state: "WA",
    catalogSource: "official_sidearm",
    catalogSourceId: "washington-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WA_college_m_Washington_State.html",
      "https://www.tfrrs.org/teams/xc/WA_college_f_Washington_State.html",
      "https://www.tfrrs.org/teams/tf/WA_college_m_Washington_State.html",
      "https://www.tfrrs.org/teams/tf/WA_college_f_Washington_State.html"
    ]
  };
}

export function buildOregonStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Oregon State University",
    level: "college",
    division: "ncaa_d1",
    state: "OR",
    catalogSource: "official_sidearm",
    catalogSourceId: "oregon-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OR_college_f_Oregon_State.html",
      "https://www.tfrrs.org/teams/tf/OR_college_f_Oregon_State.html"
    ]
  };
}

export function buildPrincetonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Princeton University",
    level: "college",
    division: "ncaa_d1",
    state: "NJ",
    catalogSource: "official_sidearm",
    catalogSourceId: "princeton-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NJ_college_m_Princeton.html",
      "https://www.tfrrs.org/teams/xc/NJ_college_f_Princeton.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_m_Princeton.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_f_Princeton.html"
    ]
  };
}

export function buildYaleTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Yale University",
    level: "college",
    division: "ncaa_d1",
    state: "CT",
    catalogSource: "official_sidearm",
    catalogSourceId: "yale-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CT_college_m_Yale.html",
      "https://www.tfrrs.org/teams/xc/CT_college_f_Yale.html",
      "https://www.tfrrs.org/teams/tf/CT_college_m_Yale.html",
      "https://www.tfrrs.org/teams/tf/CT_college_f_Yale.html"
    ]
  };
}

export function buildCornellTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Cornell University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "cornell-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Cornell.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Cornell.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Cornell.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Cornell.html"
    ]
  };
}

export function buildBrownTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Brown University",
    level: "college",
    division: "ncaa_d1",
    state: "RI",
    catalogSource: "official_sidearm",
    catalogSourceId: "brown-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/RI_college_m_Brown.html",
      "https://www.tfrrs.org/teams/xc/RI_college_f_Brown.html",
      "https://www.tfrrs.org/teams/tf/RI_college_m_Brown.html",
      "https://www.tfrrs.org/teams/tf/RI_college_f_Brown.html"
    ]
  };
}

export function buildDartmouthTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Dartmouth College",
    level: "college",
    division: "ncaa_d1",
    state: "NH",
    catalogSource: "official_sidearm",
    catalogSourceId: "dartmouth-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NH_college_m_Dartmouth.html",
      "https://www.tfrrs.org/teams/xc/NH_college_f_Dartmouth.html",
      "https://www.tfrrs.org/teams/tf/NH_college_m_Dartmouth.html",
      "https://www.tfrrs.org/teams/tf/NH_college_f_Dartmouth.html"
    ]
  };
}

export function buildColumbiaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Columbia University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "columbia-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Columbia.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Columbia.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Columbia.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Columbia.html"
    ]
  };
}

export function buildPennTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Pennsylvania",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "penn-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Penn.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Penn.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Penn.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Penn.html"
    ]
  };
}

export function buildHarvardTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Harvard University",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "harvard-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MA_college_m_Harvard.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_Harvard.html",
      "https://www.tfrrs.org/teams/tf/MA_college_m_Harvard.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_Harvard.html"
    ]
  };
}

export function buildUmassTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Massachusetts Amherst",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "umass-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MA_college_m_UMass_Amherst.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_UMass_Amherst.html",
      "https://www.tfrrs.org/teams/tf/MA_college_m_UMass_Amherst.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_UMass_Amherst.html"
    ]
  };
}

export function buildDuquesneTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Duquesne University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "duquesne-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Duquesne.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Duquesne.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Duquesne.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Duquesne.html"
    ]
  };
}

export function buildDePaulTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "DePaul University",
    level: "college",
    division: "ncaa_d1",
    state: "IL",
    catalogSource: "official_sidearm",
    catalogSourceId: "depaul-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/IL_college_m_DePaul.html",
      "https://www.tfrrs.org/teams/xc/IL_college_f_DePaul.html",
      "https://www.tfrrs.org/teams/tf/IL_college_m_DePaul.html",
      "https://www.tfrrs.org/teams/tf/IL_college_f_DePaul.html"
    ]
  };
}

export function buildBryantTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Bryant University",
    level: "college",
    division: "ncaa_d1",
    state: "RI",
    catalogSource: "official_sidearm",
    catalogSourceId: "bryant-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/RI_college_m_Bryant.html",
      "https://www.tfrrs.org/teams/xc/RI_college_f_Bryant.html",
      "https://www.tfrrs.org/teams/tf/RI_college_m_Bryant.html",
      "https://www.tfrrs.org/teams/tf/RI_college_f_Bryant.html"
    ]
  };
}

export function buildUmbcTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Maryland, Baltimore County",
    level: "college",
    division: "ncaa_d1",
    state: "MD",
    catalogSource: "official_sidearm",
    catalogSourceId: "umbc-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MD_college_m_UMBC.html",
      "https://www.tfrrs.org/teams/xc/MD_college_f_UMBC.html",
      "https://www.tfrrs.org/teams/tf/MD_college_m_UMBC.html",
      "https://www.tfrrs.org/teams/tf/MD_college_f_UMBC.html"
    ]
  };
}

export function buildVermontTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Vermont",
    level: "college",
    division: "ncaa_d1",
    state: "VT",
    catalogSource: "official_sidearm",
    catalogSourceId: "vermont-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/VT_college_m_Vermont.html",
      "https://www.tfrrs.org/teams/xc/VT_college_f_Vermont.html",
      "https://www.tfrrs.org/teams/tf/VT_college_m_Vermont.html",
      "https://www.tfrrs.org/teams/tf/VT_college_f_Vermont.html"
    ]
  };
}

export function buildNjitTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "New Jersey Institute of Technology",
    level: "college",
    division: "ncaa_d1",
    state: "NJ",
    catalogSource: "official_sidearm",
    catalogSourceId: "njit-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NJ_college_m_New_Jersey_Institute_Technolog.html",
      "https://www.tfrrs.org/teams/xc/NJ_college_f_New_Jersey_Institute_Technolog.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_m_New_Jersey_Institute_Technolog.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_f_New_Jersey_Institute_Technolog.html"
    ]
  };
}

export function buildMaineTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Maine",
    level: "college",
    division: "ncaa_d1",
    state: "ME",
    catalogSource: "official_sidearm",
    catalogSourceId: "maine-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/ME_college_m_Maine.html",
      "https://www.tfrrs.org/teams/xc/ME_college_f_Maine.html",
      "https://www.tfrrs.org/teams/tf/ME_college_m_Maine.html",
      "https://www.tfrrs.org/teams/tf/ME_college_f_Maine.html"
    ]
  };
}

export function buildUmassLowellTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Massachusetts Lowell",
    level: "college",
    division: "ncaa_d1",
    state: "MA",
    catalogSource: "official_sidearm",
    catalogSourceId: "umass-lowell-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MA_college_m_UMass_Lowell.html",
      "https://www.tfrrs.org/teams/xc/MA_college_f_UMass_Lowell.html",
      "https://www.tfrrs.org/teams/tf/MA_college_m_UMass_Lowell.html",
      "https://www.tfrrs.org/teams/tf/MA_college_f_UMass_Lowell.html"
    ]
  };
}

export function buildMaristTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Marist College",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "marist-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Marist.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Marist.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Marist.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Marist.html"
    ]
  };
}

export function buildRiderTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Rider University",
    level: "college",
    division: "ncaa_d1",
    state: "NJ",
    catalogSource: "official_sidearm",
    catalogSourceId: "rider-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NJ_college_m_Rider.html",
      "https://www.tfrrs.org/teams/xc/NJ_college_f_Rider.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_m_Rider.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_f_Rider.html"
    ]
  };
}

export function buildQuinnipiacTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Quinnipiac University",
    level: "college",
    division: "ncaa_d1",
    state: "CT",
    catalogSource: "official_sidearm",
    catalogSourceId: "quinnipiac-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CT_college_m_Quinnipiac.html",
      "https://www.tfrrs.org/teams/xc/CT_college_f_Quinnipiac.html",
      "https://www.tfrrs.org/teams/tf/CT_college_m_Quinnipiac.html",
      "https://www.tfrrs.org/teams/tf/CT_college_f_Quinnipiac.html"
    ]
  };
}

export function buildSacredHeartTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Sacred Heart University",
    level: "college",
    division: "ncaa_d1",
    state: "CT",
    catalogSource: "official_sidearm",
    catalogSourceId: "sacred-heart-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CT_college_m_Sacred_Heart.html",
      "https://www.tfrrs.org/teams/xc/CT_college_f_Sacred_Heart.html",
      "https://www.tfrrs.org/teams/tf/CT_college_m_Sacred_Heart.html",
      "https://www.tfrrs.org/teams/tf/CT_college_f_Sacred_Heart.html"
    ]
  };
}

export function buildFairfieldTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Fairfield University",
    level: "college",
    division: "ncaa_d1",
    state: "CT",
    catalogSource: "official_sidearm",
    catalogSourceId: "fairfield-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CT_college_m_Fairfield.html",
      "https://www.tfrrs.org/teams/xc/CT_college_f_Fairfield.html",
      "https://www.tfrrs.org/teams/tf/CT_college_m_Fairfield.html",
      "https://www.tfrrs.org/teams/tf/CT_college_f_Fairfield.html"
    ]
  };
}

export function buildIonaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Iona University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "iona-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Iona.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Iona.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Iona.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Iona.html"
    ]
  };
}

export function buildManhattanTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Manhattan University",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "manhattan-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_m_Manhattan.html",
      "https://www.tfrrs.org/teams/xc/NY_college_f_Manhattan.html",
      "https://www.tfrrs.org/teams/tf/NY_college_m_Manhattan.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_Manhattan.html"
    ]
  };
}

export function buildCreightonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Creighton University",
    level: "college",
    division: "ncaa_d1",
    state: "NE",
    catalogSource: "official_sidearm",
    catalogSourceId: "creighton-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NE_college_m_Creighton.html",
      "https://www.tfrrs.org/teams/xc/NE_college_f_Creighton.html",
      "https://www.tfrrs.org/teams/tf/NE_college_m_Creighton.html",
      "https://www.tfrrs.org/teams/tf/NE_college_f_Creighton.html"
    ]
  };
}

export function buildGeorgetownTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Georgetown University",
    level: "college",
    division: "ncaa_d1",
    state: "DC",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgetown-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/DC_college_m_Georgetown_DC.html",
      "https://www.tfrrs.org/teams/xc/DC_college_f_Georgetown_DC.html",
      "https://www.tfrrs.org/teams/tf/DC_college_m_Georgetown_DC.html",
      "https://www.tfrrs.org/teams/tf/DC_college_f_Georgetown_DC.html"
    ]
  };
}

export function buildSetonHallTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Seton Hall University",
    level: "college",
    division: "ncaa_d1",
    state: "NJ",
    catalogSource: "official_sidearm",
    catalogSourceId: "seton-hall-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NJ_college_m_Seton_Hall.html",
      "https://www.tfrrs.org/teams/xc/NJ_college_f_Seton_Hall.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_m_Seton_Hall.html",
      "https://www.tfrrs.org/teams/tf/NJ_college_f_Seton_Hall.html"
    ]
  };
}

export function buildStJohnsTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "St. John's University (New York)",
    level: "college",
    division: "ncaa_d1",
    state: "NY",
    catalogSource: "official_sidearm",
    catalogSourceId: "st-johns-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/NY_college_f_St_Johns_NY.html",
      "https://www.tfrrs.org/teams/tf/NY_college_f_St_Johns_NY.html"
    ]
  };
}

export function buildMarquetteTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Marquette University",
    level: "college",
    division: "ncaa_d1",
    state: "WI",
    catalogSource: "official_sidearm",
    catalogSourceId: "marquette-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WI_college_m_Marquette.html",
      "https://www.tfrrs.org/teams/xc/WI_college_f_Marquette.html",
      "https://www.tfrrs.org/teams/tf/WI_college_m_Marquette.html",
      "https://www.tfrrs.org/teams/tf/WI_college_f_Marquette.html"
    ]
  };
}

export function buildXavierTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Xavier University",
    level: "college",
    division: "ncaa_d1",
    state: "OH",
    catalogSource: "official_sidearm",
    catalogSourceId: "xavier-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OH_college_m_Xavier.html",
      "https://www.tfrrs.org/teams/xc/OH_college_f_Xavier.html",
      "https://www.tfrrs.org/teams/tf/OH_college_m_Xavier.html",
      "https://www.tfrrs.org/teams/tf/OH_college_f_Xavier.html"
    ]
  };
}

export function buildProvidenceTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Providence College",
    level: "college",
    division: "ncaa_d1",
    state: "RI",
    catalogSource: "official_sidearm",
    catalogSourceId: "providence-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/RI_college_m_Providence.html",
      "https://www.tfrrs.org/teams/xc/RI_college_f_Providence.html",
      "https://www.tfrrs.org/teams/tf/RI_college_m_Providence.html",
      "https://www.tfrrs.org/teams/tf/RI_college_f_Providence.html"
    ]
  };
}

export function buildUConnTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Connecticut",
    level: "college",
    division: "ncaa_d1",
    state: "CT",
    catalogSource: "official_sidearm",
    catalogSourceId: "uconn-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CT_college_m_Connecticut.html",
      "https://www.tfrrs.org/teams/xc/CT_college_f_Connecticut.html",
      "https://www.tfrrs.org/teams/tf/CT_college_m_Connecticut.html",
      "https://www.tfrrs.org/teams/tf/CT_college_f_Connecticut.html"
    ]
  };
}

export function buildVillanovaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Villanova University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "villanova-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Villanova.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Villanova.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Villanova.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Villanova.html"
    ]
  };
}

export function buildWestVirginiaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "West Virginia University",
    level: "college",
    division: "ncaa_d1",
    state: "WV",
    catalogSource: "official_sidearm",
    catalogSourceId: "west-virginia-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WV_college_m_West_Virginia.html",
      "https://www.tfrrs.org/teams/xc/WV_college_f_West_Virginia.html",
      "https://www.tfrrs.org/teams/tf/WV_college_m_West_Virginia.html",
      "https://www.tfrrs.org/teams/tf/WV_college_f_West_Virginia.html"
    ]
  };
}

export function buildAlabamaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "The University of Alabama",
    level: "college",
    division: "ncaa_d1",
    state: "AL",
    catalogSource: "official_sidearm",
    catalogSourceId: "alabama-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AL_college_m_Alabama.html",
      "https://www.tfrrs.org/teams/xc/AL_college_f_Alabama.html",
      "https://www.tfrrs.org/teams/tf/AL_college_m_Alabama.html",
      "https://www.tfrrs.org/teams/tf/AL_college_f_Alabama.html"
    ]
  };
}

export function buildAuburnTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Auburn University",
    level: "college",
    division: "ncaa_d1",
    state: "AL",
    catalogSource: "official_sidearm",
    catalogSourceId: "auburn-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AL_college_m_Auburn.html",
      "https://www.tfrrs.org/teams/xc/AL_college_f_Auburn.html",
      "https://www.tfrrs.org/teams/tf/AL_college_m_Auburn.html",
      "https://www.tfrrs.org/teams/tf/AL_college_f_Auburn.html"
    ]
  };
}

export function buildGeorgiaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Georgia",
    level: "college",
    division: "ncaa_d1",
    state: "GA",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/GA_college_m_Georgia.html",
      "https://www.tfrrs.org/teams/xc/GA_college_f_Georgia.html",
      "https://www.tfrrs.org/teams/tf/GA_college_m_Georgia.html",
      "https://www.tfrrs.org/teams/tf/GA_college_f_Georgia.html"
    ]
  };
}

export function buildKentuckyTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Kentucky",
    level: "college",
    division: "ncaa_d1",
    state: "KY",
    catalogSource: "official_sidearm",
    catalogSourceId: "kentucky-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/KY_college_m_Kentucky.html",
      "https://www.tfrrs.org/teams/xc/KY_college_f_Kentucky.html",
      "https://www.tfrrs.org/teams/tf/KY_college_m_Kentucky.html",
      "https://www.tfrrs.org/teams/tf/KY_college_f_Kentucky.html"
    ]
  };
}

export function buildSouthCarolinaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of South Carolina",
    level: "college",
    division: "ncaa_d1",
    state: "SC",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-carolina-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/SC_college_m_South_Carolina.html",
      "https://www.tfrrs.org/teams/xc/SC_college_f_South_Carolina.html",
      "https://www.tfrrs.org/teams/tf/SC_college_m_South_Carolina.html",
      "https://www.tfrrs.org/teams/tf/SC_college_f_South_Carolina.html"
    ]
  };
}

export function buildArkansasTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Arkansas",
    level: "college",
    division: "ncaa_d1",
    state: "AR",
    catalogSource: "official_sidearm",
    catalogSourceId: "arkansas-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/AR_college_m_Arkansas.html",
      "https://www.tfrrs.org/teams/xc/AR_college_f_Arkansas.html",
      "https://www.tfrrs.org/teams/tf/AR_college_m_Arkansas.html",
      "https://www.tfrrs.org/teams/tf/AR_college_f_Arkansas.html"
    ]
  };
}

export function buildMississippiStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Mississippi State University",
    level: "college",
    division: "ncaa_d1",
    state: "MS",
    catalogSource: "official_sidearm",
    catalogSourceId: "mississippi-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MS_college_m_Mississippi_St.html",
      "https://www.tfrrs.org/teams/xc/MS_college_f_Mississippi_St.html",
      "https://www.tfrrs.org/teams/tf/MS_college_m_Mississippi_St.html",
      "https://www.tfrrs.org/teams/tf/MS_college_f_Mississippi_St.html"
    ]
  };
}

export function buildOleMissTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Mississippi",
    level: "college",
    division: "ncaa_d1",
    state: "MS",
    catalogSource: "official_sidearm",
    catalogSourceId: "ole-miss-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MS_college_m_Mississippi.html",
      "https://www.tfrrs.org/teams/xc/MS_college_f_Mississippi.html",
      "https://www.tfrrs.org/teams/tf/MS_college_m_Mississippi.html",
      "https://www.tfrrs.org/teams/tf/MS_college_f_Mississippi.html"
    ]
  };
}

export function buildMissouriTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Missouri",
    level: "college",
    division: "ncaa_d1",
    state: "MO",
    catalogSource: "official_sidearm",
    catalogSourceId: "missouri-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/MO_college_m_Missouri.html",
      "https://www.tfrrs.org/teams/xc/MO_college_f_Missouri.html",
      "https://www.tfrrs.org/teams/tf/MO_college_m_Missouri.html",
      "https://www.tfrrs.org/teams/tf/MO_college_f_Missouri.html"
    ]
  };
}

export function buildOklahomaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Oklahoma",
    level: "college",
    division: "ncaa_d1",
    state: "OK",
    catalogSource: "official_sidearm",
    catalogSourceId: "oklahoma-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OK_college_m_Oklahoma.html",
      "https://www.tfrrs.org/teams/xc/OK_college_f_Oklahoma.html",
      "https://www.tfrrs.org/teams/tf/OK_college_m_Oklahoma.html",
      "https://www.tfrrs.org/teams/tf/OK_college_f_Oklahoma.html"
    ]
  };
}

export function buildVanderbiltTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Vanderbilt University",
    level: "college",
    division: "ncaa_d1",
    state: "TN",
    catalogSource: "official_sidearm",
    catalogSourceId: "vanderbilt-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TN_college_m_Vanderbilt.html",
      "https://www.tfrrs.org/teams/xc/TN_college_f_Vanderbilt.html",
      "https://www.tfrrs.org/teams/tf/TN_college_f_Vanderbilt.html"
    ]
  };
}

export function buildTennesseeTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Tennessee, Knoxville",
    level: "college",
    division: "ncaa_d1",
    state: "TN",
    catalogSource: "official_sidearm",
    catalogSourceId: "tennessee-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TN_college_m_Tennessee.html",
      "https://www.tfrrs.org/teams/xc/TN_college_f_Tennessee.html",
      "https://www.tfrrs.org/teams/tf/TN_college_m_Tennessee.html",
      "https://www.tfrrs.org/teams/tf/TN_college_f_Tennessee.html"
    ]
  };
}

export function buildTexasAmTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Texas A&M University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-am-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Texas_AM.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Texas_AM.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Texas_AM.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Texas_AM.html"
    ]
  };
}

export function buildFloridaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Florida",
    level: "college",
    division: "ncaa_d1",
    state: "FL",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/FL_college_m_Florida.html",
      "https://www.tfrrs.org/teams/xc/FL_college_f_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_m_Florida.html",
      "https://www.tfrrs.org/teams/tf/FL_college_f_Florida.html"
    ]
  };
}

export function buildLsuTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Louisiana State University",
    level: "college",
    division: "ncaa_d1",
    state: "LA",
    catalogSource: "official_sidearm",
    catalogSourceId: "lsu-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/LA_college_m_LSU.html",
      "https://www.tfrrs.org/teams/xc/LA_college_f_LSU.html",
      "https://www.tfrrs.org/teams/tf/LA_college_m_LSU.html",
      "https://www.tfrrs.org/teams/tf/LA_college_f_LSU.html"
    ]
  };
}

export function buildTexasTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "The University of Texas at Austin",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Texas.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Texas.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Texas.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Texas.html"
    ]
  };
}

export function buildTexasTechTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Texas Tech University",
    level: "college",
    division: "ncaa_d1",
    state: "TX",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-tech-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/TX_college_m_Texas_Tech.html",
      "https://www.tfrrs.org/teams/xc/TX_college_f_Texas_Tech.html",
      "https://www.tfrrs.org/teams/tf/TX_college_m_Texas_Tech.html",
      "https://www.tfrrs.org/teams/tf/TX_college_f_Texas_Tech.html"
    ]
  };
}

export function buildWisconsinTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Wisconsin-Madison",
    level: "college",
    division: "ncaa_d1",
    state: "WI",
    catalogSource: "official_sidearm",
    catalogSourceId: "wisconsin-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WI_college_m_Wisconsin.html",
      "https://www.tfrrs.org/teams/xc/WI_college_f_Wisconsin.html",
      "https://www.tfrrs.org/teams/tf/WI_college_m_Wisconsin.html",
      "https://www.tfrrs.org/teams/tf/WI_college_f_Wisconsin.html"
    ]
  };
}

export function buildWashingtonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Washington",
    level: "college",
    division: "ncaa_d1",
    state: "WA",
    catalogSource: "official_sidearm",
    catalogSourceId: "washington-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/WA_college_m_Washington.html",
      "https://www.tfrrs.org/teams/xc/WA_college_f_Washington.html",
      "https://www.tfrrs.org/teams/tf/WA_college_m_Washington.html",
      "https://www.tfrrs.org/teams/tf/WA_college_f_Washington.html"
    ]
  };
}

export function buildOregonTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Oregon",
    level: "college",
    division: "ncaa_d1",
    state: "OR",
    catalogSource: "official_sidearm",
    catalogSourceId: "oregon-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OR_college_m_Oregon.html",
      "https://www.tfrrs.org/teams/xc/OR_college_f_Oregon.html",
      "https://www.tfrrs.org/teams/tf/OR_college_m_Oregon.html",
      "https://www.tfrrs.org/teams/tf/OR_college_f_Oregon.html"
    ]
  };
}

export function buildUclaTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of California, Los Angeles",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "ucla-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_m_UCLA.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_UCLA.html",
      "https://www.tfrrs.org/teams/tf/CA_college_m_UCLA.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_UCLA.html"
    ]
  };
}

export function buildUscTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Southern California",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "usc-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_m_USC.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_USC.html",
      "https://www.tfrrs.org/teams/tf/CA_college_m_USC.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_USC.html"
    ]
  };
}

export function buildOhioStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "The Ohio State University",
    level: "college",
    division: "ncaa_d1",
    state: "OH",
    catalogSource: "official_sidearm",
    catalogSourceId: "ohio-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/OH_college_m_Ohio_State.html",
      "https://www.tfrrs.org/teams/xc/OH_college_f_Ohio_State.html",
      "https://www.tfrrs.org/teams/tf/OH_college_m_Ohio_State.html",
      "https://www.tfrrs.org/teams/tf/OH_college_f_Ohio_State.html"
    ]
  };
}

export function buildPennStateTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Pennsylvania State University",
    level: "college",
    division: "ncaa_d1",
    state: "PA",
    catalogSource: "official_sidearm",
    catalogSourceId: "penn-state-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/PA_college_m_Penn_State.html",
      "https://www.tfrrs.org/teams/xc/PA_college_f_Penn_State.html",
      "https://www.tfrrs.org/teams/tf/PA_college_m_Penn_State.html",
      "https://www.tfrrs.org/teams/tf/PA_college_f_Penn_State.html"
    ]
  };
}

export function buildSmcTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Saint Mary's College of California",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "smc-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/CA_college_m_St_Marys_CA.html",
      "https://www.tfrrs.org/teams/CA_college_f_St_Marys_CA.html"
    ]
  };
}

export function buildPortlandTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of Portland",
    level: "college",
    division: "ncaa_d1",
    state: "OR",
    catalogSource: "official_sidearm",
    catalogSourceId: "portland-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/OR_college_m_Portland.html",
      "https://www.tfrrs.org/teams/tf/OR_college_f_Portland.html"
    ]
  };
}

export function buildUsdTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of San Diego",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "usd-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/tf/CA_college_m_San_Diego.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_San_Diego.html"
    ]
  };
}

export function buildPacificTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "University of the Pacific",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "official_sidearm",
    catalogSourceId: "pacific-track-xc",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/xc/CA_college_m_Pacific_CA.html",
      "https://www.tfrrs.org/teams/xc/CA_college_f_Pacific_CA.html",
      "https://www.tfrrs.org/teams/tf/CA_college_m_Pacific_CA.html",
      "https://www.tfrrs.org/teams/tf/CA_college_f_Pacific_CA.html"
    ]
  };
}

export function buildSeattleTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Seattle University",
    level: "college",
    division: "ncaa_d1",
    state: "WA",
    catalogSource: "ncaa_sponsorship_directory",
    catalogSourceId: "ncaa-ncaa_d1-seattle-university",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/WA_college_m_Seattle_U.html",
      "https://www.tfrrs.org/teams/WA_college_f_Seattle_U.html"
    ]
  };
}

export function buildSantaClaraTfrrsConfig(): TfrrsResultsImportConfig {
  return {
    schoolName: "Santa Clara University",
    level: "college",
    division: "ncaa_d1",
    state: "CA",
    catalogSource: "ncaa_sponsorship_directory",
    catalogSourceId: "ncaa-ncaa_d1-santa-clara-university",
    sourceLabel: "TFRRS official public results",
    teamUrls: [
      "https://www.tfrrs.org/teams/CA_college_m_Santa_Clara.html",
      "https://www.tfrrs.org/teams/CA_college_f_Santa_Clara.html"
    ]
  };
}
