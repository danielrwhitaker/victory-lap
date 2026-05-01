import { load } from "cheerio";
import type { CatalogImportProgram } from "../services/program-catalog-import-service.js";
import { normalizeCatalogText } from "../lib/program-catalog.js";

export type SidearmTrackXcImportConfig = {
  schoolName: string;
  level: "college" | "pro";
  division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  city: string;
  state: string;
  conference: string;
  website?: string;
  sourceOrganization: string;
  catalogSource: string;
  catalogSourceId: string;
  crossCountryFocus: string;
  cultureNote: string;
  rosterUrls: string[];
  coachesUrl?: string;
  admissionsUrl?: string;
  includeTrackPositions?: string[];
  coachContactNameOverride?: string;
  coachContactEmailOverride?: string;
  admissionsContactEmailOverride?: string;
  coachStaff?: Array<{
    name: string;
    title?: string;
    email?: string;
    phone?: string;
  }>;
  verificationStatus?: "pending" | "verified" | "rejected";
};

type ImportedRosterMember = NonNullable<CatalogImportProgram["members"]>[number];

type SidearmApiSportRecord = {
  id: number;
  title?: string | null;
  shortDisplay?: string | null;
  globalSportShortName?: string | null;
  rosterId?: number | null;
};

type SidearmApiRosterPlayer = {
  firstName?: string | null;
  lastName?: string | null;
  hometown?: string | null;
  highSchool?: string | null;
  previousSchool?: string | null;
  academicYearShort?: string | null;
  academicYearLong?: string | null;
  positionShort?: string | null;
  positionLong?: string | null;
  sport?: {
    title?: string | null;
    shortDisplay?: string | null;
  } | null;
};

type SidearmApiRosterResponse = {
  displayTitle?: string | null;
  players?: SidearmApiRosterPlayer[] | null;
};

type SidearmEmbeddedRosterPlayer = {
  first_name?: string | null;
  last_name?: string | null;
  hometown?: string | null;
  highschool?: string | null;
  previous_school?: string | null;
  academic_year_short?: string | null;
  academic_year_long?: string | null;
  position_short?: string | null;
  position_long?: string | null;
};

type SidearmEmbeddedRosterPayload = {
  sport?: {
    title?: string | null;
    short_display?: string | null;
  } | null;
  players?: SidearmEmbeddedRosterPlayer[] | null;
};

function isCoachName(displayName: string, coachStaff?: SidearmTrackXcImportConfig["coachStaff"]): boolean {
  const normalizedName = normalizeCatalogText(displayName);
  return (coachStaff ?? []).some((coach) => normalizeCatalogText(coach.name) === normalizedName);
}

function cleanLabelText(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/^(Academic Year|Hometown|Position|Height|Last School)\s*/i, "")
    .trim();
}

function buildPositionPattern(includeTrackPositions?: string[]): RegExp | null {
  if (!includeTrackPositions?.length) {
    return null;
  }

  const normalizedTokens = new Set(includeTrackPositions.map((value) => normalizeCatalogText(value)));

  if (normalizedTokens.has("distance")) {
    normalizedTokens.add("dist");
  }
  if (normalizedTokens.has("mid-distance") || normalizedTokens.has("middle distance")) {
    normalizedTokens.add("mid-dist");
    normalizedTokens.add("mid dist");
    normalizedTokens.add("middle-dist");
    normalizedTokens.add("md");
  }
  if (normalizedTokens.has("cross country")) {
    normalizedTokens.add("xc");
  }

  const escapedTokens = [...normalizedTokens]
    .filter(Boolean)
    .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

  return escapedTokens.length ? new RegExp(escapedTokens.join("|"), "i") : null;
}

function buildMemberSummary(year?: string, hometown?: string, extra?: string): string {
  const parts = [year, hometown, extra].filter(Boolean);
  return parts.length ? `Official roster import | ${parts.join(" | ")}` : "Official roster import";
}

function isStaffPosition(value?: string): boolean {
  if (!value) {
    return false;
  }

  return /\b(coach|director|staff|operations|trainer)\b/i.test(value);
}

function isRosterSectionLabel(
  displayName: string,
  classYear?: string,
  hometown?: string,
  highSchool?: string,
  eventFocus?: string
): boolean {
  const normalizedName = normalizeCatalogText(displayName);
  if (!normalizedName) {
    return false;
  }

  if (classYear || hometown || highSchool) {
    return false;
  }

  if (eventFocus && normalizeCatalogText(eventFocus) !== "distance") {
    return false;
  }

  return new Set([
    "distance",
    "distance xc",
    "distance cross country",
    "mid distance",
    "middle distance",
    "combined events",
    "jumps",
    "throws",
    "pole vault",
    "sprints",
    "sprints hurdles",
    "hurdles"
  ]).has(normalizedName);
}

async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 VictoryLapCatalogBot/1.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Unable to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  return response.text();
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "user-agent": "Mozilla/5.0 VictoryLapCatalogBot/1.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Unable to fetch ${url}: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as T;
}

async function fetchHtmlIfAvailable(url?: string): Promise<string> {
  if (!url) {
    return "";
  }

  try {
    return await fetchHtml(url);
  } catch {
    return "";
  }
}

function mergeRosterMembers(members: ImportedRosterMember[]): ImportedRosterMember[] {
  const membersByKey = new Map<string, ImportedRosterMember>();

  for (const member of members) {
    const key = normalizeCatalogText(member.displayName);
    const existingMember = membersByKey.get(key);

    if (!existingMember) {
      membersByKey.set(key, member);
      continue;
    }

    const mergedEventFocus = [...new Set([existingMember.eventFocus, member.eventFocus].filter(Boolean))]
      .join(" / ")
      .replace(/\s+/g, " ")
      .trim();
    const mergedSummaryParts = [
      existingMember.objectiveSummary.replace(/^Official roster import \| /, ""),
      member.objectiveSummary.replace(/^Official roster import \| /, "")
    ].filter(Boolean);

    membersByKey.set(key, {
      ...existingMember,
      classYear: existingMember.classYear || member.classYear,
      hometown: existingMember.hometown || member.hometown,
      eventFocus: mergedEventFocus || existingMember.eventFocus,
      objectiveSummary: mergedSummaryParts.length
        ? `Official roster import | ${[...new Set(mergedSummaryParts)].join(" | ")}`
        : existingMember.objectiveSummary
    });
  }

  return [...membersByKey.values()].sort((left, right) => left.displayName.localeCompare(right.displayName));
}

function resolveNuxtValue(data: unknown[], value: unknown): unknown {
  const seen = new Set<number>();
  let current = value;

  while (typeof current === "number" && current >= 0 && current < data.length && !seen.has(current)) {
    seen.add(current);
    current = data[current];
  }

  return current;
}

function resolveNuxtString(data: unknown[], value: unknown): string | undefined {
  const resolved = resolveNuxtValue(data, value);
  return typeof resolved === "string" ? cleanLabelText(resolved) : undefined;
}

function resolveNuxtObject<T extends Record<string, unknown>>(data: unknown[], value: unknown): T | undefined {
  const resolved = resolveNuxtValue(data, value);
  return resolved && typeof resolved === "object" && !Array.isArray(resolved) ? (resolved as T) : undefined;
}

function resolveNuxtArray(data: unknown[], value: unknown): unknown[] {
  const resolved = resolveNuxtValue(data, value);
  return Array.isArray(resolved) ? resolved : [];
}

function extractBalancedJsonObject(input: string, startIndex: number): string | undefined {
  if (startIndex < 0 || input[startIndex] !== "{") {
    return undefined;
  }

  let depth = 0;
  let inString = false;
  let isEscaped = false;

  for (let index = startIndex; index < input.length; index += 1) {
    const character = input[index];

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
        continue;
      }

      if (character === "\\") {
        isEscaped = true;
        continue;
      }

      if (character === "\"") {
        inString = false;
      }

      continue;
    }

    if (character === "\"") {
      inString = true;
      continue;
    }

    if (character === "{") {
      depth += 1;
      continue;
    }

    if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        return input.slice(startIndex, index + 1);
      }
    }
  }

  return undefined;
}

function extractNuxtRosterMembers(html: string, includeTrackPositions?: string[]): ImportedRosterMember[] {
  const nuxtDataMatch = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);

  if (!nuxtDataMatch) {
    return [];
  }

  let data: unknown[];
  try {
    data = JSON.parse(nuxtDataMatch[1]) as unknown[];
  } catch {
    return [];
  }

  const routeData = data.find(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      Object.keys(entry as Record<string, unknown>).some((key) => /^roster-\d+-players-list-page-\d+$/.test(key))
  ) as Record<string, unknown> | undefined;

  if (!routeData) {
    return [];
  }

  const positionPattern = buildPositionPattern(includeTrackPositions);
  const members: ImportedRosterMember[] = [];
  const playerListRefs = Object.entries(routeData)
    .filter(([key]) => /^roster-\d+-players-list-page-\d+$/.test(key))
    .map(([, value]) => value);

  for (const playerListRef of playerListRefs) {
    const playerList = resolveNuxtObject<{ players?: unknown }>(data, playerListRef);
    const playerRefs = resolveNuxtArray(data, playerList?.players);

    for (const playerRef of playerRefs) {
      const rosterPlayer = resolveNuxtObject<Record<string, unknown>>(data, playerRef);
      const player = resolveNuxtObject<Record<string, unknown>>(data, rosterPlayer?.player);
      const position = resolveNuxtObject<Record<string, unknown>>(data, rosterPlayer?.player_position);
      const name = resolveNuxtString(data, player?.full_name);

      if (!name) {
        continue;
      }

      const eventFocus =
        resolveNuxtString(data, position?.name) ||
        resolveNuxtString(data, position?.abbreviation) ||
        "Distance";

      if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
        continue;
      }
      if (isStaffPosition(eventFocus)) {
        continue;
      }

      const classYear = resolveNuxtString(data, resolveNuxtObject<Record<string, unknown>>(data, rosterPlayer?.class_level)?.name);
      const hometown = resolveNuxtString(data, player?.hometown);
      const highSchool = resolveNuxtString(data, player?.high_school);

      members.push({
        displayName: name,
        classYear: classYear || undefined,
        hometown: hometown || undefined,
        eventFocus,
        objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
        isCurrentMember: true,
        marks: []
      });
    }
  }

  return members;
}

function inferSidearmApiSportType(pathname: string): "cross-country" | "track" | null {
  if (/cross-country/i.test(pathname)) {
    return "cross-country";
  }
  if (/track/i.test(pathname)) {
    return "track";
  }
  return null;
}

function inferSidearmApiGender(pathname: string): "men" | "women" | null {
  if (/(^|\/)(mens|men)(-|\/)/i.test(pathname)) {
    return "men";
  }
  if (/(^|\/)(womens|women)(-|\/)/i.test(pathname)) {
    return "women";
  }
  return null;
}

function selectSidearmApiSportsForRosterUrl(
  sports: SidearmApiSportRecord[],
  rosterUrl: string
): SidearmApiSportRecord[] {
  const { pathname } = new URL(rosterUrl);
  const sportType = inferSidearmApiSportType(pathname);

  if (!sportType) {
    return [];
  }

  const gender = inferSidearmApiGender(pathname);

  return sports.filter((sport) => {
    if (!sport.rosterId) {
      return false;
    }

    const title = `${sport.title ?? ""} ${sport.shortDisplay ?? ""} ${sport.globalSportShortName ?? ""}`.toLowerCase();
    const matchesSportType =
      sportType === "cross-country" ? title.includes("cross country") : title.includes("track");

    if (!matchesSportType) {
      return false;
    }

    if (gender === "men") {
      return /\bmen'?s\b|\bm cross country\b|\bm indoor\b|\bm outdoor\b/.test(title);
    }
    if (gender === "women") {
      return /\bwomen'?s\b|\bw cross country\b|\bw indoor\b|\bw outdoor\b/.test(title);
    }

    return true;
  });
}

function mapSidearmApiRosterPlayers(
  players: SidearmApiRosterPlayer[] | null | undefined,
  includeTrackPositions?: string[]
): ImportedRosterMember[] {
  const positionPattern = buildPositionPattern(includeTrackPositions);
  const members: ImportedRosterMember[] = [];

  for (const player of players ?? []) {
    const displayName = cleanLabelText(`${player.firstName ?? ""} ${player.lastName ?? ""}`);

    if (!displayName) {
      continue;
    }

    const classYear = cleanLabelText(player.academicYearShort || player.academicYearLong || "");
    const hometown = cleanLabelText(player.hometown || "");
    const highSchool = cleanLabelText(player.highSchool || player.previousSchool || "");
    const eventFocus = cleanLabelText(
      player.positionLong ||
        player.positionShort ||
        player.sport?.shortDisplay ||
        player.sport?.title ||
        ""
    );
    const fallbackEventFocus = /cross country/i.test(eventFocus) ? "Cross Country" : eventFocus || "Distance";

    if (positionPattern && fallbackEventFocus && !positionPattern.test(fallbackEventFocus)) {
      continue;
    }
    if (isStaffPosition(fallbackEventFocus)) {
      continue;
    }

    members.push({
      displayName,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: fallbackEventFocus,
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
      isCurrentMember: true,
      marks: []
    });
  }

  return members;
}

function normalizeEmbeddedRosterPlayer(
  player: SidearmEmbeddedRosterPlayer,
  sport?: SidearmEmbeddedRosterPayload["sport"]
): SidearmApiRosterPlayer {
  return {
    firstName: player.first_name ?? undefined,
    lastName: player.last_name ?? undefined,
    hometown: player.hometown ?? undefined,
    highSchool: player.highschool ?? undefined,
    previousSchool: player.previous_school ?? undefined,
    academicYearShort: player.academic_year_short ?? undefined,
    academicYearLong: player.academic_year_long ?? undefined,
    positionShort: player.position_short ?? undefined,
    positionLong: player.position_long ?? undefined,
    sport: sport
      ? {
          title: sport.title ?? undefined,
          shortDisplay: sport.short_display ?? undefined
        }
      : undefined
  };
}

function extractEmbeddedRosterPayloadMembers(html: string, includeTrackPositions?: string[]): ImportedRosterMember[] {
  const members: ImportedRosterMember[] = [];
  const rosterPayloadPattern = /data:\s*\(\)\s*=>\s*\(\{\s*roster:\s*/g;
  const seenPayloads = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = rosterPayloadPattern.exec(html))) {
    const objectStartIndex = html.indexOf("{", match.index + match[0].length - 1);
    if (objectStartIndex < 0) {
      continue;
    }

    const rosterJson = extractBalancedJsonObject(html, objectStartIndex);
    if (!rosterJson || seenPayloads.has(rosterJson)) {
      continue;
    }

    seenPayloads.add(rosterJson);

    let rosterPayload: SidearmEmbeddedRosterPayload;
    try {
      rosterPayload = JSON.parse(rosterJson) as SidearmEmbeddedRosterPayload;
    } catch {
      continue;
    }

    const normalizedPlayers = (rosterPayload.players ?? []).map((player) =>
      normalizeEmbeddedRosterPlayer(player, rosterPayload.sport)
    );
    members.push(...mapSidearmApiRosterPlayers(normalizedPlayers, includeTrackPositions));
  }

  return members;
}

function findHeaderIndex(headers: string[], patterns: RegExp[]): number {
  return headers.findIndex((header) => patterns.some((pattern) => pattern.test(header)));
}

function extractGenericRosterTableMembers(html: string, includeTrackPositions?: string[]): ImportedRosterMember[] {
  const $ = load(html);
  const positionPattern = buildPositionPattern(includeTrackPositions);
  const members: ImportedRosterMember[] = [];

  $("table").each((_, element) => {
    const table = $(element);
    const headers = table
      .find("thead th")
      .map((__, cell) => normalizeCatalogText($(cell).text()))
      .get()
      .filter(Boolean);

    if (!headers.length) {
      return;
    }

    const nameIndex = findHeaderIndex(headers, [/^name$/, /\bname\b/]);
    const positionIndex = findHeaderIndex(headers, [/^pos$/, /^position$/, /\bevent\b/]);
    const classIndex = findHeaderIndex(headers, [/^class$/, /academic year/, /^yr$/, /^year$/]);
    const hometownIndex = findHeaderIndex(headers, [/^hometown$/, /\bhometown\b/]);
    const schoolIndex = findHeaderIndex(headers, [/high school/, /last school/, /previous school/]);

    if (nameIndex < 0 || (positionIndex < 0 && classIndex < 0 && hometownIndex < 0 && schoolIndex < 0)) {
      return;
    }

    table.find("tbody tr").each((__, rowElement) => {
      const cells = $(rowElement).find("td");
      if (!cells.length) {
        return;
      }

      const readCell = (index: number): string => {
        if (index < 0 || index >= cells.length) {
          return "";
        }

        const cell = $(cells[index]);
        return cleanLabelText(cell.find("a").first().text()) || cleanLabelText(cell.text());
      };

      const name = readCell(nameIndex);
      const eventFocus = readCell(positionIndex);
      const classYear = readCell(classIndex);
      const hometown = readCell(hometownIndex);
      const highSchool = readCell(schoolIndex);

      if (!name) {
        return;
      }
      if (isRosterSectionLabel(name, classYear || undefined, hometown || undefined, highSchool || undefined, eventFocus || undefined)) {
        return;
      }
      if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
        return;
      }
      if (isStaffPosition(eventFocus)) {
        return;
      }

      members.push({
        displayName: name,
        classYear: classYear || undefined,
        hometown: hometown || undefined,
        eventFocus: eventFocus || "Distance",
        objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
        isCurrentMember: true,
        marks: []
      });
    });
  });

  return members;
}

async function fetchSidearmApiRosterMembers(
  rosterUrls: string[],
  includeTrackPositions?: string[]
): Promise<ImportedRosterMember[]> {
  if (!rosterUrls.length) {
    return [];
  }

  const origin = new URL(rosterUrls[0]).origin;
  let sports: SidearmApiSportRecord[];

  try {
    sports = await fetchJson<SidearmApiSportRecord[]>(`${origin}/api/v2/sports`);
  } catch {
    return [];
  }

  const rosterIds = new Set<number>();
  for (const rosterUrl of rosterUrls) {
    for (const sport of selectSidearmApiSportsForRosterUrl(sports, rosterUrl)) {
      if (sport.rosterId) {
        rosterIds.add(sport.rosterId);
      }
    }
  }

  if (!rosterIds.size) {
    return [];
  }

  const rosterResponses = await Promise.all(
    [...rosterIds].map(async (rosterId) => {
      try {
        return await fetchJson<SidearmApiRosterResponse>(`${origin}/api/v2/rosters/${rosterId}`);
      } catch {
        return null;
      }
    })
  );

  return rosterResponses.flatMap((response) => mapSidearmApiRosterPlayers(response?.players, includeTrackPositions));
}

function extractRosterMembers(html: string, includeTrackPositions?: string[]): ImportedRosterMember[] {
  const $ = load(html);
  const positionPattern = buildPositionPattern(includeTrackPositions);
  const nuxtMembers = extractNuxtRosterMembers(html, includeTrackPositions);
  const embeddedRosterMembers = extractEmbeddedRosterPayloadMembers(html, includeTrackPositions);
  const genericTableMembers = extractGenericRosterTableMembers(html, includeTrackPositions);

  const members: ImportedRosterMember[] = [];

  $(".s-person-card__content").each((_, element) => {
    const card = $(element);
    const detailRoot = card.find("[data-test-id='s-person-details__root']").first();
    const name = cleanLabelText(detailRoot.find("h3").first().text());

    if (!name) {
      return;
    }

    const classYear = cleanLabelText(
      detailRoot.find("[data-test-id*='person-title'], [data-test-id*='academic-year-short']").first().text()
    );
    const eventFocus = cleanLabelText(
      detailRoot.find("[data-test-id*='person-position-short'], [data-test-id*='position']").first().text()
    );
    const hometown = cleanLabelText(card.find("[data-test-id*='person-hometown']").first().text());
    const highSchool = cleanLabelText(card.find("[data-test-id*='high-school']").first().text());

    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  $(".sidearm-roster-player").each((_, element) => {
    const card = $(element);
    const name =
      cleanLabelText(card.find(".sidearm-roster-player-name a").first().text()) ||
      cleanLabelText(card.find(".sidearm-roster-player-name").first().text());

    if (!name) {
      return;
    }

    const classYear = cleanLabelText(card.find(".sidearm-roster-player-academic-year").first().text());
    const hometown = cleanLabelText(card.find(".sidearm-roster-player-hometown").first().text());
    const highSchool = cleanLabelText(card.find(".sidearm-roster-player-highschool").first().text());
    const eventFocus = cleanLabelText(card.find(".sidearm-roster-player-position").first().text());

    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  $(".roster-card").each((_, element) => {
    const card = $(element);
    const name =
      cleanLabelText(card.find(".roster-card__title-link").first().text()) ||
      cleanLabelText(card.find(".roster-card__title").first().text());

    if (!name) {
      return;
    }

    const eventFocus = cleanLabelText(card.find(".roster-card__position").first().text());
    const classYear = cleanLabelText(card.find(".roster-player-card-profile-field__value--class").first().text());
    const hometown = cleanLabelText(card.find(".roster-player-card-profile-field__value--hometown").first().text());

    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  $(".roster-list-item").each((_, element) => {
    const card = $(element);
    const name = cleanLabelText(card.find(".roster-list-item__title").first().text());

    if (!name) {
      return;
    }

    const classYear = cleanLabelText(card.find(".roster-player-list-profile-field--class-level").first().text());
    const hometown = cleanLabelText(card.find(".roster-player-list-profile-field--hometown").first().text());
    const highSchool = cleanLabelText(card.find(".roster-player-list-profile-field--high-school").first().text());
    const eventFocus =
      cleanLabelText(card.find(".roster-player-list-profile-field--position").first().text()) ||
      cleanLabelText(card.find(".roster-player-list-profile-field--events").first().text());

    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  $("table#roster_sort tbody tr").each((_, element) => {
    const row = $(element);
    const cells = row.find("td");

    if (cells.length < 6) {
      return;
    }

    const name = cleanLabelText($(cells[0]).find("a").first().text()) || cleanLabelText($(cells[0]).text());
    const eventFocus = cleanLabelText($(cells[1]).text());
    const classYear = cleanLabelText($(cells[2]).text());
    const hometown = cleanLabelText($(cells[4]).text());
    const highSchool = cleanLabelText($(cells[5]).text());

    if (!name) {
      return;
    }
    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  $(".player").each((_, element) => {
    const card = $(element);
    const name = cleanLabelText(card.find(".player__meta h3").first().text());

    if (!name) {
      return;
    }

    const classYear = cleanLabelText(card.find(".player__meta p span").first().text());
    const eventFocus = cleanLabelText(
      card
        .find(".data .item")
        .filter((__, item) => /position/i.test($(item).find("span").first().text()))
        .first()
        .find("strong")
        .text()
    );
    const hometown = cleanLabelText(
      card
        .find(".data .item")
        .filter((__, item) => /hometown/i.test($(item).find("span").first().text()))
        .first()
        .find("strong")
        .text()
    );
    const highSchool = cleanLabelText(
      card
        .find(".data .item")
        .filter((__, item) => /high school|last school/i.test($(item).find("span").first().text()))
        .first()
        .find("strong")
        .text()
    );

    if (positionPattern && eventFocus && !positionPattern.test(eventFocus)) {
      return;
    }
    if (isStaffPosition(eventFocus)) {
      return;
    }

    members.push({
      displayName: name,
      classYear: classYear || undefined,
      hometown: hometown || undefined,
      eventFocus: eventFocus || "Distance",
      objectiveSummary: buildMemberSummary(classYear || undefined, hometown || undefined, highSchool || undefined),
      isCurrentMember: true,
      marks: []
    });
  });

  return mergeRosterMembers([...nuxtMembers, ...embeddedRosterMembers, ...genericTableMembers, ...members]);
}

function extractCoachContact(html: string): Pick<CatalogImportProgram, "coachContactName" | "coachContactEmail"> {
  const $ = load(html);

  for (const row of $("tr").filter((_, element) => $(element).find("a[href*='/roster/coaches/']").length > 0).toArray()) {
    const cells = $(row).find("td");
    if (!cells.length) {
      continue;
    }

    const name = cleanLabelText($(cells[0]).text()) || $(cells[0]).find("a").first().text().trim();
    const title = cleanLabelText($(cells[1]).text());
    const email = cleanLabelText($(cells[3]).text()) || $(cells[3]).find("a[href^='mailto:']").first().text().trim();

    if (name && /head coach/i.test(title)) {
      return {
        coachContactName: name,
        coachContactEmail: email || undefined
      };
    }
  }

  const firstMailto = $("a[href^='mailto:']").first();
  const fallbackEmail = firstMailto.text().trim() || firstMailto.attr("href")?.replace(/^mailto:/, "").trim();
  const headingText = $("h3").filter((_, element) => /coach/i.test($(element).text())).first().text().trim();

  return {
    coachContactName: headingText || undefined,
    coachContactEmail: fallbackEmail || undefined
  };
}

function extractAdmissionsEmail(html: string): string | undefined {
  const match = html.match(/mailto:([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
  return match?.[1];
}

export async function buildSidearmTrackXcProgramImport(
  config: SidearmTrackXcImportConfig
): Promise<CatalogImportProgram> {
  const rosterHtmlPages = await Promise.all(config.rosterUrls.map((url) => fetchHtml(url)));
  const shouldFilterPrimaryRosterPage = config.rosterUrls.length === 1;
  const extractedRosterMembers = rosterHtmlPages.flatMap((html, index) =>
    extractRosterMembers(
      html,
      index === 0 && !shouldFilterPrimaryRosterPage ? undefined : config.includeTrackPositions
    )
  );
  const apiRosterMembers =
    extractedRosterMembers.length > 0
      ? []
      : await fetchSidearmApiRosterMembers(config.rosterUrls, config.includeTrackPositions);
  const rosterMembers = mergeRosterMembers([...extractedRosterMembers, ...apiRosterMembers]).filter(
    (member) => !isCoachName(member.displayName, config.coachStaff)
  );

  const coachesHtml = (await fetchHtmlIfAvailable(config.coachesUrl)) || rosterHtmlPages[0];
  const admissionsHtml = await fetchHtmlIfAvailable(config.admissionsUrl);
  const coachContact = extractCoachContact(coachesHtml);
  const coachStaff = config.coachStaff;
  const admissionsContactEmail = config.admissionsContactEmailOverride ?? (admissionsHtml ? extractAdmissionsEmail(admissionsHtml) : undefined);

  return {
    schoolName: config.schoolName,
    level: config.level,
    division: config.division,
    city: config.city,
    state: config.state,
    conference: config.conference,
    website: config.website ?? config.rosterUrls[0],
    coachContactName: config.coachContactNameOverride ?? coachContact.coachContactName,
    coachContactEmail: config.coachContactEmailOverride ?? coachContact.coachContactEmail,
    coachStaff,
    admissionsContactEmail,
    admissionsContactUrl: config.admissionsUrl,
    crossCountryFocus: config.crossCountryFocus,
    cultureNote: config.cultureNote,
    rosterSize: rosterMembers.length,
    sourceOrganization: config.sourceOrganization,
    catalogSource: config.catalogSource,
    catalogSourceId: config.catalogSourceId,
    verificationStatus: config.verificationStatus ?? "pending",
    members: rosterMembers,
    standards: []
  };
}

export function buildPepperdineSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Pepperdine University",
    level: "college",
    division: "ncaa_d1",
    city: "Malibu",
    state: "CA",
    conference: "WCC",
    website: "https://pepperdinewaves.com",
    sourceOrganization: "Pepperdine Waves Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "pepperdine-track-xc",
    crossCountryFocus: "Official Pepperdine Waves cross country and track roster import for distance and mid-distance pathways.",
    cultureNote: "Imported from official Pepperdine athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://pepperdinewaves.com/sports/cross-country/roster",
      "https://pepperdinewaves.com/sports/track-and-field/roster/2026"
    ],
    coachesUrl: "https://pepperdinewaves.com/sports/cross-country/coaches",
    admissionsUrl: "https://seaver.pepperdine.edu/admission/college-counselor/",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachStaff: [
      { name: "Lauren Floris", title: "Head Coach", email: "XCTrack@Pepperdine.edu", phone: "(310) 506-4165" },
      { name: "Victor Pataky", title: "Assistant Coach", email: "XCTrack@Pepperdine.edu", phone: "(310) 506-4165" },
      { name: "Rayshawn Johnson", title: "Assistant Coach (Sprints/Hurdles)", email: "XCTrack@Pepperdine.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGonzagaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Gonzaga University",
    level: "college",
    division: "ncaa_d1",
    city: "Spokane",
    state: "WA",
    conference: "WCC",
    website: "https://gozags.com",
    sourceOrganization: "Gonzaga University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "gonzaga-track-xc",
    crossCountryFocus: "Official Gonzaga cross country and track roster import for distance, middle distance, and steeple pathways.",
    cultureNote: "Imported from official Gonzaga athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gozags.com/sports/cross-country/roster/2025",
      "https://gozags.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gozags.com/sports/track-and-field/roster",
    admissionsUrl: "https://www.gonzaga.edu/undergraduate-admission/contact",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Pat Tyson",
    coachContactEmailOverride: "tyson@gonzaga.edu",
    admissionsContactEmailOverride: "admissions@gonzaga.edu",
    coachStaff: [
      { name: "Pat Tyson", title: "Director of Cross Country/Track & Field; Men's Head Coach", email: "tyson@gonzaga.edu", phone: "541-731-1809" },
      { name: "Jake Stewart", title: "Women's Head Coach", email: "stewartj2@gonzaga.edu", phone: "509-313-4257" },
      { name: "Cooper Laird", title: "Men's Assistant Coach" },
      { name: "Piper Kunesh", title: "Women's Assistant Coach" },
      { name: "Steve Surface", title: "Men's Assistant Coach" },
      { name: "McKenna Hansen", title: "Women's Assistant Coach" },
      { name: "Steve Kiesel", title: "Men's Assistant Coach" },
      { name: "Andrew Vandine", title: "Women's Assistant Coach" },
      { name: "Jack Pearce", title: "Men's Assistant Coach" },
      { name: "Lauren Bergam", title: "Women's Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUsfSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of San Francisco",
    level: "college",
    division: "ncaa_d1",
    city: "San Francisco",
    state: "CA",
    conference: "WCC",
    website: "https://usfdons.com",
    sourceOrganization: "University of San Francisco Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "usf-track-xc",
    crossCountryFocus: "Official USF cross country and track roster import for distance, middle distance, and steeple pathways.",
    cultureNote: "Imported from official USF athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://usfdons.com/sports/cross-country/roster",
      "https://usfdons.com/sports/tf/roster"
    ],
    coachesUrl: "https://usfdons.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.usfca.edu/directions/contact",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Jordan Carpenter",
    coachContactEmailOverride: "jcarpenter6@usfca.edu",
    admissionsContactEmailOverride: "admission@usfca.edu",
    coachStaff: [
      { name: "Jordan Carpenter", title: "Head Cross Country/Track & Field Coach", email: "jcarpenter6@usfca.edu" },
      { name: "Sierra Brill", title: "Assistant Coach/Director of Operations", email: "sbrill2@usfca.edu" },
      { name: "Rich Marcello", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLmuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Loyola Marymount University",
    level: "college",
    division: "ncaa_d1",
    city: "Los Angeles",
    state: "CA",
    conference: "West Coast Conference",
    website: "https://lmulions.com",
    sourceOrganization: "Loyola Marymount University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "lmu-track-xc",
    crossCountryFocus: "Official Loyola Marymount cross country roster import for women's distance development and progression.",
    cultureNote: "Imported from official LMU athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: ["https://lmulions.com/sports/womens-cross-country/roster"],
    coachesUrl: "https://lmulions.com/sports/womens-cross-country/coaches",
    coachContactNameOverride: "Chloe Curtis",
    coachContactEmailOverride: "Chloe.Curtis@lmu.edu",
    admissionsContactEmailOverride: "admission@lmu.edu",
    verificationStatus: "pending"
  };
}

export function buildSmcSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Saint Mary's College of California",
    level: "college",
    division: "ncaa_d1",
    city: "Moraga",
    state: "CA",
    conference: "West Coast Conference",
    website: "https://smcgaels.com",
    sourceOrganization: "SMC Gaels Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "smc-track-xc",
    crossCountryFocus: "Official Saint Mary's cross country and track roster import for distance and middle distance pathways.",
    cultureNote: "Imported from official Saint Mary's athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://smcgaels.com/sports/mens-cross-country/roster",
      "https://smcgaels.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://smcgaels.com/sports/mens-cross-country/coaches",
    coachContactNameOverride: "Marty Kinsey",
    coachContactEmailOverride: "mmk1@stmarys-ca.edu",
    admissionsContactEmailOverride: "smcadmit@stmarys-ca.edu",
    verificationStatus: "pending"
  };
}

export function buildPortlandSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Portland",
    level: "college",
    division: "ncaa_d1",
    city: "Portland",
    state: "OR",
    conference: "West Coast Conference",
    website: "https://portlandpilots.com",
    sourceOrganization: "University of Portland Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "portland-track-xc",
    crossCountryFocus: "Official Portland cross country and track roster import for distance, middle distance, and cross country progression.",
    cultureNote: "Imported from official Portland athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://portlandpilots.com/sports/mens-cross-country/roster",
      "https://portlandpilots.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://portlandpilots.com/sports/mens-cross-country/coaches",
    coachContactNameOverride: "Rob Conner",
    coachContactEmailOverride: "conner@up.edu",
    admissionsContactEmailOverride: "admissions@up.edu",
    verificationStatus: "pending"
  };
}

export function buildUsdSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of San Diego",
    level: "college",
    division: "ncaa_d1",
    city: "San Diego",
    state: "CA",
    conference: "West Coast Conference",
    website: "https://usdtoreros.com",
    sourceOrganization: "University of San Diego Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "usd-track-xc",
    crossCountryFocus: "Official USD cross country roster import for men's and women's distance progression.",
    cultureNote: "Imported from official USD athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://usdtoreros.com/sports/mens-cross-country/roster",
      "https://usdtoreros.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://usdtoreros.com/sports/mens-cross-country/coaches",
    coachContactNameOverride: "Will Guarino",
    coachContactEmailOverride: "wguarino@sandiego.edu",
    admissionsContactEmailOverride: "admissions@sandiego.edu",
    verificationStatus: "pending"
  };
}

export function buildPacificSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of the Pacific",
    level: "college",
    division: "ncaa_d1",
    city: "Stockton",
    state: "CA",
    conference: "West Coast Conference",
    website: "https://pacifictigers.com",
    sourceOrganization: "Pacific Tigers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "pacific-track-xc",
    crossCountryFocus: "Official Pacific cross country roster import for men's and women's distance pathways.",
    cultureNote: "Imported from official Pacific athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://pacifictigers.com/sports/mens-cross-country/roster",
      "https://pacifictigers.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://pacifictigers.com/sports/mens-cross-country/coaches",
    coachContactNameOverride: "Isaac Wood",
    coachContactEmailOverride: "iwood@pacific.edu",
    admissionsContactEmailOverride: "admission@pacific.edu",
    verificationStatus: "pending"
  };
}

export function buildDukeSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Duke University",
    level: "college",
    division: "ncaa_d1",
    city: "Durham",
    state: "NC",
    conference: "Atlantic Coast Conference",
    website: "https://goduke.com/sports/cross-country",
    sourceOrganization: "Duke Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "duke-track-xc",
    crossCountryFocus: "Official Duke cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Duke athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goduke.com/sports/cross-country/roster",
      "https://goduke.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goduke.com/sports/track-and-field/coaches",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Kevin Jermyn",
    coachContactEmailOverride: "jermyn@duke.edu",
    admissionsContactEmailOverride: "undergrad-admissions@duke.edu",
    verificationStatus: "pending"
  };
}

export function buildLouisvilleSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Louisville",
    level: "college",
    division: "ncaa_d1",
    city: "Louisville",
    state: "KY",
    conference: "Atlantic Coast Conference",
    website: "https://gocards.com/sports/cross-country",
    sourceOrganization: "Louisville Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "louisville-track-xc",
    crossCountryFocus: "Official Louisville cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Louisville athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gocards.com/sports/cross-country/roster",
      "https://gocards.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gocards.com/sports/track-and-field/coaches",
    admissionsUrl: "https://louisville.edu/admissions/contact-us",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Joe Franklin",
    coachContactEmailOverride: "joseph.franklin.1@louisville.edu",
    admissionsContactEmailOverride: "admitme@louisville.edu",
    coachStaff: [
      { name: "Joe Franklin", title: "Director of Track & Field and Cross Country", email: "joseph.franklin.1@louisville.edu" },
      { name: "Cory Martin", title: "Assistant Coach/Throws", email: "cory@gocards.com" },
      { name: "Baylee Mires", title: "Assistant Coach/Distance", email: "baylee@gocards.com" },
      { name: "Brooke Rasnick", title: "Assistant Coach/Pole Vault", email: "brooked@gocards.com" },
      { name: "Wyatt Rhoads", title: "Assistant Coach/Multis/Operations/Meet Director", email: "wyatt@gocards.com" },
      { name: "Bob Thurnhoffer", title: "Assistant Coach/Jumps", email: "bob@gocards.com" },
      { name: "Ronnie Williams", title: "Assistant Coach/Sprints and Hurdles", email: "ronnie@gocards.com" },
      { name: "Brianna McCarthy", title: "Director of Track & Field/Cross Country Operations & Academic Services", email: "brianna@gocards.com" }
    ],
    verificationStatus: "pending"
  };
}

export function buildFloridaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Florida State University",
    level: "college",
    division: "ncaa_d1",
    city: "Tallahassee",
    state: "FL",
    conference: "Atlantic Coast Conference",
    website: "https://seminoles.com/sports/cross-country/",
    sourceOrganization: "Florida State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-state-track-xc",
    crossCountryFocus: "Official Florida State cross country roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Florida State athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://seminoles.com/sports/mens-cross-country/roster/2024?path=cross",
      "https://seminoles.com/sports/womens-cross-country/roster/2024",
      "https://seminoles.com/sports/mens-track-and-field/roster",
      "https://seminoles.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://seminoles.com/sports/cross-country/coaches/",
    admissionsUrl: "https://admissions.fsu.edu/contact",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Matt Kane",
    coachContactEmailOverride: "mkane2@fsu.edu",
    admissionsContactEmailOverride: "admissions@fsu.edu",
    verificationStatus: "pending"
  };
}

export function buildVirginiaTechSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Virginia Polytechnic Institute and State University",
    level: "college",
    division: "ncaa_d1",
    city: "Blacksburg",
    state: "VA",
    conference: "Atlantic Coast Conference",
    website: "https://hokiesports.com/sports/cross-country",
    sourceOrganization: "Virginia Tech Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "virginia-tech-track-xc",
    crossCountryFocus: "Official Virginia Tech cross country roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Virginia Tech athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://hokiesports.com/sports/cross-country/roster",
      "https://hokiesports.com/sports/track-field/roster"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Eric Johannigmeier",
    coachContactEmailOverride: "ericj89@vt.edu",
    admissionsContactEmailOverride: "admissions@vt.edu",
    coachStaff: [
      { name: "Eric Johannigmeier", title: "Head Cross Country and Distance Coach", email: "ericj89@vt.edu" },
      { name: "Ben Thomas", title: "Head Track and Field Coach" },
      { name: "Alan Dunson", title: "Associate Head Coach (Sprints, Hurdles & Relays)" },
      { name: "Bob Phillips", title: "Assistant Coach (Pole Vault)" },
      { name: "Cleopatra Borel", title: "Assistant Coach (Throws)" },
      { name: "Tim Sykes", title: "Assistant Coach (Distance) / XC Recruiting Coordinator" },
      { name: "Hannah Long", title: "Assistant Coach (Distance)" },
      { name: "Benji Pinckney", title: "Assistant Coach (Distance) / Director of Operations" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUncSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of North Carolina, Chapel Hill",
    level: "college",
    division: "ncaa_d1",
    city: "Chapel Hill",
    state: "NC",
    conference: "Atlantic Coast Conference",
    website: "https://goheels.com/sports/cross-country",
    sourceOrganization: "UNC Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "unc-track-xc",
    crossCountryFocus: "Official UNC cross country roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official UNC athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goheels.com/sports/cross-country/roster",
      "https://goheels.com/sports/track-field/roster"
    ],
    coachesUrl: "https://goheels.com/sports/track-field/coaches",
    admissionsUrl: "https://admissions.unc.edu/questions/how-to-reach-us/",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Chris Miltenberg",
    coachContactEmailOverride: "unctrack@unc.edu",
    admissionsContactEmailOverride: "unchelp@admissions.unc.edu",
    coachStaff: [{ name: "Chris Miltenberg", title: "Director of Track and Field/Cross Country", email: "unctrack@unc.edu" }],
    verificationStatus: "pending"
  };
}

export function buildNotreDameSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Notre Dame",
    level: "college",
    division: "ncaa_d1",
    city: "Notre Dame",
    state: "IN",
    conference: "Atlantic Coast Conference",
    website: "https://fightingirish.com/sports/cross-country/",
    sourceOrganization: "Notre Dame Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "notre-dame-track-xc",
    crossCountryFocus: "Official Notre Dame cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Notre Dame athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://fightingirish.com/sports/cross/roster/season/2025-26/",
      "https://fightingirish.com/sports/track/roster/season/2025-26/"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Matt Sparks",
    coachContactEmailOverride: "msparks@nd.edu",
    admissionsContactEmailOverride: "admissions@nd.edu",
    coachStaff: [{ name: "Matt Sparks", title: "Director of Track and Field and Cross Country", email: "msparks@nd.edu" }],
    verificationStatus: "pending"
  };
}

export function buildBostonCollegeSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Boston College",
    level: "college",
    division: "ncaa_d1",
    city: "Chestnut Hill",
    state: "MA",
    conference: "Atlantic Coast Conference",
    website: "https://bceagles.com/sports/cross-country",
    sourceOrganization: "Boston College Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "boston-college-track-xc",
    crossCountryFocus: "Official Boston College cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Boston College athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://bceagles.com/sports/mens-cross-country/roster",
      "https://bceagles.com/sports/womens-cross-country/roster",
      "https://bceagles.com/sports/mens-track-and-field/roster",
      "https://bceagles.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://bceagles.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.bc.edu/content/bc-web/admission/visit/contact-admission.html",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Pete Watson",
    coachContactEmailOverride: "watsonpe@bc.edu",
    admissionsContactEmailOverride: "admission@bc.edu",
    coachStaff: [
      { name: "Pete Watson", title: "Director of Men's and Women's Track & Field and Cross Country", email: "watsonpe@bc.edu" },
      { name: "Tim McGowan", title: "Assistant Coach", email: "mcgowatb@bc.edu" },
      { name: "Elisabeth Danis", title: "Assistant Coach", email: "danisel@bc.edu" },
      { name: "Shannon Malone", title: "Assistant Coach", email: "malonsh@bc.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSyracuseSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Syracuse University",
    level: "college",
    division: "ncaa_d1",
    city: "Syracuse",
    state: "NY",
    conference: "Atlantic Coast Conference",
    website: "https://cuse.com/sports/cross-country",
    sourceOrganization: "Syracuse Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "syracuse-track-xc",
    crossCountryFocus: "Official Syracuse cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Syracuse athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://cuse.com/sports/cross-country/roster",
      "https://cuse.com/sports/track-and-field/roster"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Brien Bell",
    coachContactEmailOverride: "bbell@syr.edu",
    admissionsContactEmailOverride: "orange@syr.edu",
    coachStaff: [
      { name: "Brien Bell", title: "Head Coach", email: "bbell@syr.edu" },
      { name: "Dave Hegland", title: "Assistant Coach" },
      { name: "Leah Bello", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildClemsonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Clemson University",
    level: "college",
    division: "ncaa_d1",
    city: "Clemson",
    state: "SC",
    conference: "Atlantic Coast Conference",
    website: "https://clemsontigers.com/sports/cross-country/",
    sourceOrganization: "Clemson Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "clemson-track-xc",
    crossCountryFocus: "Official Clemson cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Clemson athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://clemsontigers.com/sports/cross-country/roster/",
      "https://clemsontigers.com/sports/track-field/roster/"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Mark Elliott",
    coachContactEmailOverride: "maellio@clemson.edu",
    admissionsContactEmailOverride: "apply@admission.clemson.edu",
    verificationStatus: "pending"
  };
}

export function buildNcStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "North Carolina State University",
    level: "college",
    division: "ncaa_d1",
    city: "Raleigh",
    state: "NC",
    conference: "Atlantic Coast Conference",
    website: "https://gopack.com/sports/cross-country",
    sourceOrganization: "NC State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "nc-state-track-xc",
    crossCountryFocus: "Official NC State cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official NC State athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gopack.com/sports/cross-country/roster",
      "https://gopack.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gopack.com/sports/track-and-field/coaches",
    admissionsUrl: "https://admissions.ncsu.edu/connect/",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Laurie Henes",
    coachContactEmailOverride: "lahenes@ncsu.edu",
    admissionsContactEmailOverride: "undergrad-admissions@ncsu.edu",
    coachStaff: [
      { name: "Laurie Henes", title: "Director of Track & Field and Cross Country/Men's and Women's Track & Field Head Coach/Women's Cross Country Head Coach", email: "lahenes@ncsu.edu" },
      { name: "Rollie Geiger", title: "Senior Associate Director Track & Field and Cross Country/Men's Cross Country Head Coach", email: "rggeiger@ncsu.edu" },
      { name: "Chad Pearson", title: "Assistant Coach/Recruiting Coordinator", email: "clpearso@ncsu.edu" },
      { name: "Jacob Seeber", title: "Assistant Coach", email: "jtseeber@ncsu.edu" },
      { name: "Ryan Hill", title: "Assistant Coach", email: "rwhill@ncsu.edu" },
      { name: "Jackie Brooks", title: "Director of Operations", email: "jjbrooks@ncsu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildPittSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Pittsburgh",
    level: "college",
    division: "ncaa_d1",
    city: "Pittsburgh",
    state: "PA",
    conference: "Atlantic Coast Conference",
    website: "https://pittsburghpanthers.com/sports/cross-country",
    sourceOrganization: "Pitt Panthers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "pitt-track-xc",
    crossCountryFocus: "Official Pitt cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Pitt athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://pittsburghpanthers.com/sports/cross-country/roster",
      "https://pittsburghpanthers.com/sports/track-and-field/roster"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Griff Graves",
    coachContactEmailOverride: "ggraves@athletics.pitt.edu",
    admissionsContactEmailOverride: "pitt.admissions@pitt.edu",
    coachStaff: [{ name: "Griff Graves", title: "Director of Cross Country / Distance / Middle Distance", email: "ggraves@athletics.pitt.edu" }],
    verificationStatus: "pending"
  };
}

export function buildMiamiSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Miami (Florida)",
    level: "college",
    division: "ncaa_d1",
    city: "Coral Gables",
    state: "FL",
    conference: "Atlantic Coast Conference",
    website: "https://miamihurricanes.com/sports/cross/",
    sourceOrganization: "University of Miami Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "miami-track-xc",
    crossCountryFocus: "Official Miami cross country and track roster import for ACC middle-distance, distance, and cross country progression.",
    cultureNote: "Imported from official Miami athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://miamihurricanes.com/sports/cross/roster/",
      "https://miamihurricanes.com/sports/track/roster/"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Damon Griffiths",
    coachContactEmailOverride: "dgriffiths@miami.edu",
    admissionsContactEmailOverride: "admission@miami.edu",
    coachStaff: [{ name: "Damon Griffiths", title: "Director of Track and Field / Cross Country", email: "dgriffiths@miami.edu" }],
    verificationStatus: "pending"
  };
}

export function buildWakeForestSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Wake Forest University",
    level: "college",
    division: "ncaa_d1",
    city: "Winston-Salem",
    state: "NC",
    conference: "Atlantic Coast Conference",
    website: "https://godeacs.com/sports/cross-country",
    sourceOrganization: "Wake Forest Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "wake-forest-track-xc",
    crossCountryFocus: "Official Wake Forest cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Wake Forest athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://godeacs.com/sports/cross-country/roster/",
      "https://godeacs.com/sports/track-field/roster/"
    ],
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "John Hayes",
    coachContactEmailOverride: "hayesjw@wfu.edu",
    admissionsContactEmailOverride: "admissions@wfu.edu",
    coachStaff: [{ name: "John Hayes", title: "Director of Track and Field / Cross Country", email: "hayesjw@wfu.edu" }],
    verificationStatus: "pending"
  };
}

export function buildVirginiaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Virginia",
    level: "college",
    division: "ncaa_d1",
    city: "Charlottesville",
    state: "VA",
    conference: "Atlantic Coast Conference",
    website: "https://virginiasports.com/sports/xctrack/",
    sourceOrganization: "Virginia Cavaliers Official Athletic Site (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "virginia-track-xc",
    crossCountryFocus: "Official Virginia cross country and track roster import for ACC distance and middle-distance progression.",
    cultureNote: "Imported from official Virginia athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: ["https://virginiasports.com/sports/xctrack/roster/"],
    coachesUrl: "https://virginiasports.com/staff-directory/",
    admissionsUrl: "https://admission.virginia.edu/",
    includeTrackPositions: ["distance", "middle distance", "mid-distance", "cross country", "steeple"],
    coachContactNameOverride: "Vin Lananna",
    coachContactEmailOverride: "coachvin@virginia.edu",
    admissionsContactEmailOverride: "undergradadmission@virginia.edu",
    coachStaff: [
      {
        name: "Vin Lananna",
        title: "Director of Track and Field and Cross Country/Associate Athletics Director for Administration",
        email: "coachvin@virginia.edu",
        phone: "434-243-1067"
      },
      { name: "Trevor Dunbar", title: "Assistant Coach - Distance", email: "tdunbar@virginia.edu" },
      { name: "Joelle Amaral", title: "Assistant Coach - Distance", email: "coachjoelle@virginia.edu" },
      { name: "Mario Wilson", title: "Associate Head Coach - Jumps/Decathlon", email: "mariowilson@virginia.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCaliforniaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of California, Berkeley",
    level: "college",
    division: "ncaa_d1",
    city: "Berkeley",
    state: "CA",
    conference: "Atlantic Coast Conference",
    website: "https://calbears.com/sports/cross-country",
    sourceOrganization: "California Golden Bears Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "california-track-xc",
    crossCountryFocus: "Official California cross country and track roster import for ACC distance and middle-distance progression.",
    cultureNote: "Imported from official California athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://calbears.com/sports/cross-country/roster",
      "https://calbears.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://calbears.com/sports/track-and-field/coaches",
    admissionsUrl: "https://admissions.berkeley.edu/contact-us",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "cross country", "steeple"],
    coachContactNameOverride: "Bobby Lockhart",
    coachContactEmailOverride: "bobby.lockhart@berkeley.edu",
    coachStaff: [
      { name: "Robyne Johnson", title: "Director of Track & Field/Cross Country", email: "robyne@berkeley.edu" },
      { name: "Bobby Lockhart", title: "Cross Country Head Coach/Assistant Coach (Distances & Mid-Distances)", email: "bobby.lockhart@berkeley.edu" },
      { name: "Nicole Matysik", title: "Assistant Coach (Distances)", email: "nmatysik@berkeley.edu" },
      { name: "Carrick Denker", title: "Assistant Coach (Distances)", email: "carrickdenker@berkeley.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSmuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Southern Methodist University",
    level: "college",
    division: "ncaa_d1",
    city: "Dallas",
    state: "TX",
    conference: "Atlantic Coast Conference",
    website: "https://smumustangs.com/sports/womens-cross-country",
    sourceOrganization: "SMU Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "smu-track-xc",
    crossCountryFocus: "Official SMU women's cross country and track roster import for ACC distance and middle-distance progression.",
    cultureNote: "Imported from official SMU athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://smumustangs.com/sports/womens-cross-country/roster",
      "https://smumustangs.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://smumustangs.com/sports/womens-track-and-field/coaches",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "cross country", "steeple"],
    coachContactNameOverride: "A Havahla Haynes",
    coachContactEmailOverride: "haynes@smu.edu",
    admissionsContactEmailOverride: "ugadmission@smu.edu",
    coachStaff: [
      { name: "A Havahla Haynes", title: "Head Coach -- Distance", email: "haynes@smu.edu" },
      { name: "Bridgette Owens", title: "Assistant Coach -- Distance", email: "bridgetteo@smu.edu" },
      { name: "Austin Brobst", title: "Assistant Coach - Jumps/Recruiting Coordinator", email: "abrobst@smu.edu" },
      { name: "Leo Settle", title: "Assistant Coach -- Sprints/Hurdles/Relays", email: "lsettle@smu.edu" },
      { name: "Ashley Mort", title: "Assistant Coach -- Multis", email: "amort@smu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgiaTechSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Georgia Institute of Technology",
    level: "college",
    division: "ncaa_d1",
    city: "Atlanta",
    state: "GA",
    conference: "Atlantic Coast Conference",
    website: "https://ramblinwreck.com/sports/m-xc/",
    sourceOrganization: "Georgia Tech Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-tech-track-xc",
    crossCountryFocus: "Official Georgia Tech cross country and track roster import for distance and mid-distance pathways.",
    cultureNote: "Imported from official Georgia Tech athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ramblinwreck.com/sports/m-xc/roster/",
      "https://ramblinwreck.com/sports/w-xc/roster/",
      "https://ramblinwreck.com/sports/m-track/roster/",
      "https://ramblinwreck.com/sports/w-track/roster/"
    ],
    coachesUrl: "https://ramblinwreck.com/sports/m-track/roster/",
    admissionsUrl: "https://admission.gatech.edu/contact",
    includeTrackPositions: ["distance", "mid-distance", "mid. distance", "middle distance", "cross country"],
    coachContactNameOverride: "Alan Drosky",
    coachContactEmailOverride: "adrosky@athletics.gatech.edu",
    admissionsContactEmailOverride: "admission@gatech.edu",
    coachStaff: [
      { name: "Alan Drosky", title: "Head Coach", email: "adrosky@athletics.gatech.edu" },
      { name: "Becky Megesi", title: "Assistant Coach Cross Country, Distance" },
      { name: "Brian Robinson", title: "Assistant Coach Long Sprints, Middle Distance/Dir of Recruiting" },
      { name: "Nat Page", title: "Assistant Coach Jumps, Hurdles" },
      { name: "Adriane Butler", title: "Assistant Coach Sprints, Hurdles" }
    ],
    verificationStatus: "pending"
  };
}

export function buildStanfordSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Stanford University",
    level: "college",
    division: "ncaa_d1",
    city: "Stanford",
    state: "CA",
    conference: "Atlantic Coast Conference",
    website: "https://gostanford.com/sports/track-field-and-cross-country",
    sourceOrganization: "Stanford Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "stanford-track-xc",
    crossCountryFocus: "Official Stanford cross country and track roster import for ACC distance and cross country progression.",
    cultureNote: "Imported from official Stanford athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gostanford.com/sports/cross-country/roster",
      "https://gostanford.com/sports/track-field/roster"
    ],
    admissionsUrl: "https://admission.stanford.edu/connect/contact/index.html",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "J.J. Clark",
    coachContactEmailOverride: "jjclark1@stanford.edu",
    coachStaff: [{ name: "J.J. Clark", title: "Franklin P. Johnson Director of Track & Field and Cross Country", email: "jjclark1@stanford.edu" }],
    verificationStatus: "pending"
  };
}

export function buildMichiganSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Michigan",
    level: "college",
    division: "ncaa_d1",
    city: "Ann Arbor",
    state: "MI",
    conference: "Big Ten Conference",
    website: "https://mgoblue.com/sports/cross-country",
    sourceOrganization: "Michigan Wolverines Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "michigan-track-xc",
    crossCountryFocus: "Official Michigan cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Michigan athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://mgoblue.com/sports/mens-cross-country/roster",
      "https://mgoblue.com/sports/womens-cross-country/roster",
      "https://mgoblue.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://mgoblue.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admissions.umich.edu/connect/contact-us",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    verificationStatus: "pending"
  };
}

export function buildIllinoisSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Illinois Urbana-Champaign",
    level: "college",
    division: "ncaa_d1",
    city: "Champaign",
    state: "IL",
    conference: "Big Ten Conference",
    website: "https://fightingillini.com/sports/mens-cross-country",
    sourceOrganization: "Illinois Fighting Illini Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "illinois-track-xc",
    crossCountryFocus:
      "Official Illinois cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Illinois athletics roster and coaching pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://fightingillini.com/sports/mens-cross-country/roster",
      "https://fightingillini.com/sports/womens-cross-country/roster",
      "https://fightingillini.com/sports/mens-track-and-field/roster",
      "https://fightingillini.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://fightingillini.com/sports/womens-track-and-field/coaches",
    admissionsUrl: "https://www.admissions.illinois.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Eric Johannigmeier",
    coachContactEmailOverride: "ejohann2@illinois.edu",
    admissionsContactEmailOverride: "admissions@illinois.edu",
    coachStaff: [
      { name: "Petros Kyprianou", title: "Director of Track & Field and Cross Country", email: "pk1@illinois.edu", phone: "217-333-7541" },
      { name: "Eric Johannigmeier", title: "Head Cross Country and Distance Coach", email: "ejohann2@illinois.edu" },
      { name: "Ashley Smith", title: "Assistant Coach - Distance and Operations" },
      { name: "Dillon Yearby", title: "Director of Operations - Track and Field/Cross Country", email: "dcyearby@illinois.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMinnesotaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Minnesota, Twin Cities",
    level: "college",
    division: "ncaa_d1",
    city: "Minneapolis",
    state: "MN",
    conference: "Big Ten Conference",
    website: "https://gophersports.com/sports/mens-cross-country",
    sourceOrganization: "Minnesota Gophers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "minnesota-track-xc",
    crossCountryFocus:
      "Official Minnesota cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Minnesota athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gophersports.com/sports/mens-cross-country/roster",
      "https://gophersports.com/sports/womens-cross-country/roster",
      "https://gophersports.com/sports/mens-track-and-field/roster",
      "https://gophersports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gophersports.com/staff-directory",
    admissionsUrl: "https://admissions.tc.umn.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sarah Hopkins",
    coachStaff: [
      { name: "Matt Bingle", title: "Director of Track & Field / Cross Country - Women's Sprints and Hurdles" },
      { name: "Sarah Hopkins", title: "Cross Country Head Coach/Track & Field Assistant Coach" },
      { name: "Brad Wick", title: "Assistant Cross Country/Track & Field Coach" },
      { name: "Malory Henze", title: "Director of Operations" }
    ],
    verificationStatus: "pending"
  };
}

export function buildIndianaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Indiana University, Bloomington",
    level: "college",
    division: "ncaa_d1",
    city: "Bloomington",
    state: "IN",
    conference: "Big Ten Conference",
    website: "https://iuhoosiers.com/sports/mens-cross-country",
    sourceOrganization: "Indiana Hoosiers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "indiana-track-xc",
    crossCountryFocus: "Official Indiana cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Indiana athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://iuhoosiers.com/sports/mens-cross-country/roster",
      "https://iuhoosiers.com/sports/womens-cross-country/roster",
      "https://iuhoosiers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://iuhoosiers.com/sports/track-and-field/coaches",
    admissionsUrl: "https://admissions.indiana.edu/contact/index.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Eric Heins",
    coachContactEmailOverride: "eheins@iu.edu",
    admissionsContactEmailOverride: "iub.admissions@iu.edu",
    coachStaff: [
      { name: "Ed Beathea", title: "Director of Track and Field and Cross Country", email: "ebeathea@iu.edu" },
      { name: "Eric Heins", title: "Head Cross Country Coach/Associate Track and Field Coach - Distance", email: "eheins@iu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMichiganStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Michigan State University",
    level: "college",
    division: "ncaa_d1",
    city: "East Lansing",
    state: "MI",
    conference: "Big Ten Conference",
    website: "https://msuspartans.com/sports/cross-country",
    sourceOrganization: "Michigan State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "michigan-state-track-xc",
    crossCountryFocus: "Official Michigan State cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Michigan State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://msuspartans.com/sports/cross-country/roster",
      "https://msuspartans.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://msuspartans.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.msu.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Lisa Breznau",
    coachContactEmailOverride: "breznau@ath.msu.edu",
    admissionsContactEmailOverride: "admis@msu.edu",
    coachStaff: [
      { name: "Lisa Breznau", title: "Director of Track & Field/Cross Country", email: "breznau@ath.msu.edu", phone: "517-353-6357" },
      { name: "Aaron Simoneau", title: "Head Men's Cross Country Coach", email: "simonea4@ath.msu.edu", phone: "517-353-9299" },
      { name: "Max Benoit", title: "Assistant Coach", email: "benoitm3@msu.edu" },
      { name: "Rebekah Smeltzer-Pickard", title: "Director of Track & Field Operations", email: "smeltz11@ath.msu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNebraskaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Nebraska-Lincoln",
    level: "college",
    division: "ncaa_d1",
    city: "Lincoln",
    state: "NE",
    conference: "Big Ten Conference",
    website: "https://huskers.com/sports/cross-country",
    sourceOrganization: "Nebraska Huskers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "nebraska-track-xc",
    crossCountryFocus: "Official Nebraska cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Nebraska athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://huskers.com/sports/cross-country/roster",
      "https://huskers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://huskers.com/staff-directory/department/cross-country",
    admissionsUrl: "https://admissions.unl.edu/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Megan Elliott",
    coachContactEmailOverride: "melliott30@huskers.com",
    admissionsContactEmailOverride: "admissions@unl.edu",
    coachStaff: [
      { name: "Megan Elliott", title: "Head Coach", email: "melliott30@huskers.com" },
      { name: "Matt Wackerly", title: "Assistant Coach", email: "mwackerly@huskers.com", phone: "(402) 472-6461" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNorthwesternSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Northwestern University",
    level: "college",
    division: "ncaa_d1",
    city: "Evanston",
    state: "IL",
    conference: "Big Ten Conference",
    website: "https://nusports.com/sports/womens-cross-country",
    sourceOrganization: "Northwestern Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "northwestern-track-xc",
    crossCountryFocus: "Official Northwestern women's cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Northwestern athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://nusports.com/sports/womens-cross-country/roster",
      "https://nusports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://nusports.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://admissions.northwestern.edu/contact-us.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jill Miller",
    coachContactEmailOverride: "jill.miller@northwestern.edu",
    admissionsContactEmailOverride: "ug-admission@northwestern.edu",
    coachStaff: [
      { name: "Jill Miller", title: "Head Cross Country and Track Coach", email: "jill.miller@northwestern.edu" },
      { name: "Megan Slamkowski", title: "Assistant Cross Country and Track Coach", email: "megan.slamkowski@northwestern.edu" },
      { name: "Maryn Lowry", title: "Assistant Cross Country and Track Coach", email: "maryn.lowry@northwestern.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildPurdueSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Purdue University",
    level: "college",
    division: "ncaa_d1",
    city: "West Lafayette",
    state: "IN",
    conference: "Big Ten Conference",
    website: "https://purduesports.com/sports/cross-country",
    sourceOrganization: "Purdue Boilermakers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "purdue-track-xc",
    crossCountryFocus: "Official Purdue cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Purdue athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://purduesports.com/sports/cross-country/roster",
      "https://purduesports.com/sports/track-field/roster"
    ],
    coachesUrl: "https://purduesports.com/staff-directory/department/track-field-cross-country",
    admissionsUrl: "https://admissions.purdue.edu/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "John Oliver",
    coachContactEmailOverride: "coachz@purdue.edu",
    admissionsContactEmailOverride: "admissions@purdue.edu",
    coachStaff: [
      { name: "Norbert Elliott", title: "Director of Track & Field and Cross Country" },
      { name: "John Oliver", title: "Cross Country Head Coach/Assistant Track & Field Coach", email: "coachz@purdue.edu" },
      { name: "Jackie Barlow", title: "Assistant Cross Country and Track & Field Coach", email: "coachjbarnes@purdue.edu" },
      { name: "Amanda Miller", title: "Associate Head Coach", email: "CoachMiller@Purdue.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildRutgersSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Rutgers, The State University of New Jersey, New Brunswick",
    level: "college",
    division: "ncaa_d1",
    city: "Piscataway",
    state: "NJ",
    conference: "Big Ten Conference",
    website: "https://scarletknights.com/sports/cross-country",
    sourceOrganization: "Rutgers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "rutgers-track-xc",
    crossCountryFocus: "Official Rutgers cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Rutgers athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://scarletknights.com/sports/cross-country/roster",
      "https://scarletknights.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://scarletknights.com/sports/track-and-field/coaches",
    admissionsUrl: "https://admissions.rutgers.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Natalie Traynor",
    coachContactEmailOverride: "ntraynor@scarletknights.com",
    coachStaff: [
      { name: "Pete Farrell", title: "Director of Track & Field and Cross Country", email: "rfarrell@scarletknights.com" },
      { name: "Natalie Traynor", title: "Head Coach / Distance", email: "ntraynor@scarletknights.com" },
      { name: "April Westley", title: "Assistant Coach", email: "awestley@scarletknights.com" }
    ],
    verificationStatus: "pending"
  };
}

export function buildIowaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Iowa",
    level: "college",
    division: "ncaa_d1",
    city: "Iowa City",
    state: "IA",
    conference: "Big Ten Conference",
    website: "https://hawkeyesports.com/sports/track",
    sourceOrganization: "Iowa Hawkeyes Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "iowa-track-xc",
    crossCountryFocus: "Official Iowa track and cross country roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Iowa athletics roster and track/cross country staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: ["https://hawkeyesports.com/sports/track/roster"],
    coachesUrl: "https://hawkeyesports.com/contact-track-field",
    admissionsUrl: "https://admissions.uiowa.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Randy Hasenbank",
    coachContactEmailOverride: "randy-hasenbank@uiowa.edu",
    admissionsContactEmailOverride: "admissions@uiowa.edu",
    coachStaff: [
      { name: "Joey Woody", title: "Director, Track and Field/Cross Country", email: "joey-woody@uiowa.edu" },
      { name: "Randy Hasenbank", title: "Associate Head Coach of Cross Country", email: "randy-hasenbank@uiowa.edu" },
      { name: "Jason Wakenight", title: "Assistant Coach/Recruiting Coordinator", email: "jason-wakenight@uiowa.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMarylandSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Maryland, College Park",
    level: "college",
    division: "ncaa_d1",
    city: "College Park",
    state: "MD",
    conference: "Big Ten Conference",
    website: "https://umterps.com/sports/womens-cross-country",
    sourceOrganization: "University of Maryland Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "maryland-track-xc",
    crossCountryFocus: "Official Maryland cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Maryland athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://umterps.com/sports/womens-cross-country/roster",
      "https://umterps.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://umterps.com/sports/track-and-field/coaches",
    admissionsUrl: "https://admissions.umd.edu/connect",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Danielle Siebert",
    coachContactEmailOverride: "dsiebert@umd.edu",
    admissionsContactEmailOverride: "ApplyMaryland@umd.edu",
    coachStaff: [
      { name: "Andrew Valmon", title: "Head Track Coach", email: "avalmon@umd.edu" },
      { name: "Danielle Siebert", title: "Associate Head Coach - Distance/Cross Country", email: "dsiebert@umd.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildByuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Brigham Young University",
    level: "college",
    division: "ncaa_d1",
    city: "Provo",
    state: "UT",
    conference: "Big 12 Conference",
    website: "https://byucougars.com/sports/mens-cross-country",
    sourceOrganization: "BYU Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "byu-track-xc",
    crossCountryFocus: "Official BYU cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official BYU athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://byucougars.com/sports/mens-cross-country/roster",
      "https://byucougars.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://byucougars.com/staff-directory/department/track-field-cross-country",
    admissionsUrl: "https://enrollment.byu.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Diljeet Taylor",
    coachContactEmailOverride: "diljeet_taylor@byu.edu",
    coachStaff: [
      { name: "Ed Eyestone", title: "Men's Cross Country Head Coach", email: "ed_eyestone@byu.edu" },
      { name: "Diljeet Taylor", title: "Women's Cross Country Head Coach", email: "diljeet_taylor@byu.edu" },
      { name: "Tiffany Hogan", title: "Assistant Coach", email: "tiffany_hogan@byu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildBaylorSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Baylor University",
    level: "college",
    division: "ncaa_d1",
    city: "Waco",
    state: "TX",
    conference: "Big 12 Conference",
    website: "https://baylorbears.com/sports/cross-country",
    sourceOrganization: "Baylor Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "baylor-track-xc",
    crossCountryFocus: "Official Baylor cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Baylor athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://baylorbears.com/sports/cross-country/roster",
      "https://baylorbears.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://baylorbears.com/sports/track-and-field/roster",
    admissionsUrl: "https://admissions.web.baylor.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "David Barnett",
    coachContactEmailOverride: "David_Barnett@Baylor.edu",
    coachStaff: [
      { name: "Michael Ford", title: "Director of Track & Field and Cross Country", email: "Michael_Ford@Baylor.edu" },
      { name: "Stacey Smith", title: "Head Coach", email: "Stacey_Smith@Baylor.edu" },
      { name: "David Barnett", title: "Cross Country Coach", email: "David_Barnett@Baylor.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildColoradoSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Colorado Boulder",
    level: "college",
    division: "ncaa_d1",
    city: "Boulder",
    state: "CO",
    conference: "Big 12 Conference",
    website: "https://cubuffs.com/sports/cross-country",
    sourceOrganization: "Colorado Buffaloes Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "colorado-track-xc",
    crossCountryFocus: "Official Colorado cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Colorado athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://cubuffs.com/sports/cross-country/roster",
      "https://cubuffs.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://cubuffs.com/sports/cross-country/roster",
    admissionsUrl: "https://www.colorado.edu/admissions/connect/contact-admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Ellen Hurst",
    coachContactEmailOverride: "Ellen.Hurst@colorado.edu",
    admissionsContactEmailOverride: "admissions@colorado.edu",
    coachStaff: [
      { name: "Ellen Hurst", title: "Head Coach", email: "Ellen.Hurst@colorado.edu" },
      { name: "Kate Mattison", title: "Assistant Coach", email: "kate.mattison@colorado.edu" },
      { name: "Dalton Hengst", title: "Assistant Coach", email: "dalton.hengst@colorado.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildBoiseStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Boise State University",
    level: "college",
    division: "ncaa_d1",
    city: "Boise",
    state: "ID",
    conference: "Mountain West Conference",
    website: "https://broncosports.com/sports/cross-country",
    sourceOrganization: "Boise State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "boise-state-track-xc",
    crossCountryFocus: "Official Boise State cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Boise State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://broncosports.com/sports/cross-country/roster",
      "https://broncosports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://broncosports.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.boisestate.edu/admissions/connect/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Pat McCurry",
    coachContactEmailOverride: "patmccurry@boisestate.edu",
    admissionsContactEmailOverride: "admissions@boisestate.edu",
    coachStaff: [
      { name: "Pat McCurry", title: "Head Coach- Track and Field/Cross Country", email: "patmccurry@boisestate.edu" },
      { name: "Emma Wren", title: "Associate Head Coach - Cross Country, Distance", email: "emmawren@boisestate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildAirForceSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "United States Air Force Academy",
    level: "college",
    division: "ncaa_d1",
    city: "USAF Academy",
    state: "CO",
    conference: "Mountain West Conference",
    website: "https://goairforcefalcons.com/sports/cross-country",
    sourceOrganization: "Air Force Academy Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "air-force-track-xc",
    crossCountryFocus: "Official Air Force cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Air Force athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goairforcefalcons.com/sports/cross-country/roster",
      "https://goairforcefalcons.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goairforcefalcons.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.academyadmissions.com/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Ryan Cole",
    coachContactEmailOverride: "robert.cole@afacademy.af.edu",
    coachStaff: [
      { name: "Ryan Cole", title: "Director of Track & Field and Cross Country", email: "robert.cole@afacademy.af.edu" },
      { name: "Laura Bowerman", title: "Head Cross Country Coach", email: "laura.bowerman@afacademy.af.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildColoradoStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Colorado State University",
    level: "college",
    division: "ncaa_d1",
    city: "Fort Collins",
    state: "CO",
    conference: "Mountain West Conference",
    website: "https://csurams.com/sports/cross-country",
    sourceOrganization: "Colorado State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "colorado-state-track-xc",
    crossCountryFocus: "Official Colorado State cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Colorado State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://csurams.com/sports/cross-country/roster",
      "https://csurams.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://csurams.com/sports/track/coaches",
    admissionsUrl: "https://admissions.colostate.edu/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kelly Hart",
    coachContactEmailOverride: "kelly.hart@colostate.edu",
    admissionsContactEmailOverride: "admissions@colostate.edu",
    coachStaff: [
      { name: "Kelly Hart", title: "Head Cross Country Coach", email: "kelly.hart@colostate.edu" },
      { name: "John Elders", title: "Assistant Coach - Distance Events / Director of Operations & Event Management" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNewMexicoSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of New Mexico",
    level: "college",
    division: "ncaa_d1",
    city: "Albuquerque",
    state: "NM",
    conference: "Mountain West Conference",
    website: "https://golobos.com/sports/cross",
    sourceOrganization: "New Mexico Lobos Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "new-mexico-track-xc",
    crossCountryFocus: "Official New Mexico cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official New Mexico athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://golobos.com/sports/cross/roster",
      "https://golobos.com/sports/track/roster/"
    ],
    coachesUrl: "https://golobos.com/staff-directory/department/track-field-cross-country",
    admissionsUrl: "https://admissions.unm.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Darren Gauson",
    coachContactEmailOverride: "dgauson@unm.edu",
    admissionsContactEmailOverride: "unmlobos@unm.edu",
    coachStaff: [{ name: "Darren Gauson", title: "Head Coach", email: "dgauson@unm.edu" }],
    verificationStatus: "pending"
  };
}

export function buildFresnoStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "California State University, Fresno",
    level: "college",
    division: "ncaa_d1",
    city: "Fresno",
    state: "CA",
    conference: "Mountain West Conference",
    website: "https://gobulldogs.com/sports/cross-country",
    sourceOrganization: "Fresno State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "fresno-state-track-xc",
    crossCountryFocus: "Official Fresno State cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Fresno State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gobulldogs.com/sports/cross-country/roster",
      "https://gobulldogs.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gobulldogs.com/staff-directory",
    admissionsUrl: "https://studentaffairs.fresnostate.edu/are/contact-us/index.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jason Drake",
    coachContactEmailOverride: "jdrake@mail.fresnostate.edu",
    coachStaff: [
      { name: "Jason Drake", title: "Director of Track & Field/Cross Country", email: "jdrake@mail.fresnostate.edu" },
      { name: "Christine Engel", title: "Assistant Coach (Distance)" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSanDiegoStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "San Diego State University",
    level: "college",
    division: "ncaa_d1",
    city: "San Diego",
    state: "CA",
    conference: "Mountain West Conference",
    website: "https://goaztecs.com/sports/womens-cross-country",
    sourceOrganization: "San Diego State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "san-diego-state-track-xc",
    crossCountryFocus: "Official San Diego State women's cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official San Diego State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goaztecs.com/sports/womens-cross-country/roster",
      "https://goaztecs.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goaztecs.com/staff-directory/department/cross-countrytrack-field-womens/",
    admissionsUrl: "https://admissions.sdsu.edu/contact/index.aspx",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Robert Lusitana",
    coachContactEmailOverride: "goaztecsxctf@sdsu.edu",
    coachStaff: [
      { name: "Shelia Burrell", title: "Head Coach", email: "sburrell@sdsu.edu" },
      { name: "Robert Lusitana", title: "Assistant Coach (Cross Country/Distance)", email: "goaztecsxctf@sdsu.edu" },
      { name: "Alrick Munroe", title: "Assistant Coach/Recruiting Coordinator (Sprints/Hurdles)", email: "amunroe@sdsu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNevadaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Nevada, Reno",
    level: "college",
    division: "ncaa_d1",
    city: "Reno",
    state: "NV",
    conference: "Mountain West Conference",
    website: "https://nevadawolfpack.com/sports/mens-cross-country",
    sourceOrganization: "University of Nevada Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "nevada-track-xc",
    crossCountryFocus: "Official Nevada cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Nevada athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://nevadawolfpack.com/sports/mens-cross-country/roster/2025",
      "https://nevadawolfpack.com/sports/womens-cross-country/roster/2025",
      "https://nevadawolfpack.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://nevadawolfpack.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.unr.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Logan Stahl",
    coachContactEmailOverride: "loganstahl@unr.edu",
    admissionsContactEmailOverride: "admissions@unr.edu",
    coachStaff: [
      { name: "Shantel Twiggs", title: "Women's Track & Field Head Coach" },
      { name: "Logan Stahl", title: "Assist Coach - Cross Country/Distance", email: "loganstahl@unr.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUtahStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Utah State University",
    level: "college",
    division: "ncaa_d1",
    city: "Logan",
    state: "UT",
    conference: "Mountain West Conference",
    website: "https://utahstateaggies.com/sports/cross-country",
    sourceOrganization: "Utah State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "utah-state-track-xc",
    crossCountryFocus: "Official Utah State cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Utah State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://utahstateaggies.com/sports/cross-country/roster/2025",
      "https://utahstateaggies.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://utahstateaggies.com/sports/track-and-field/coaches",
    admissionsUrl: "https://www.usu.edu/admissions/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Artie Gulden",
    coachContactEmailOverride: "arthur.gulden@usu.edu",
    coachStaff: [
      { name: "Artie Gulden", title: "Director of Track & Field and Cross Country", email: "arthur.gulden@usu.edu" },
      { name: "Sarah Nardoni", title: "Associate Head Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSanJoseStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "San Jose State University",
    level: "college",
    division: "ncaa_d1",
    city: "San Jose",
    state: "CA",
    conference: "Mountain West Conference",
    website: "https://sjsuspartans.com/sports/cross-country",
    sourceOrganization: "SJSU Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "san-jose-state-track-xc",
    crossCountryFocus: "Official San Jose State cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official San Jose State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: ["https://sjsuspartans.com/sports/track-and-field/roster"],
    coachesUrl: "https://sjsuspartans.com/staff-directory",
    admissionsUrl: "https://www.sjsu.edu/admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Charles Ryan",
    coachContactEmailOverride: "charles.ryan@sjsu.edu",
    admissionsContactEmailOverride: "admissions@sjsu.edu",
    coachStaff: [
      { name: "Charles Ryan", title: "Director of Track & Field and Cross Country", email: "charles.ryan@sjsu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUnlvSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Nevada, Las Vegas",
    level: "college",
    division: "ncaa_d1",
    city: "Las Vegas",
    state: "NV",
    conference: "Mountain West Conference",
    website: "https://unlvrebels.com/sports/womens-cross-country",
    sourceOrganization: "UNLV Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "unlv-track-xc",
    crossCountryFocus: "Official UNLV women's cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official UNLV athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://unlvrebels.com/sports/womens-cross-country/roster",
      "https://unlvrebels.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://unlvrebels.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://www.unlv.edu/admissions/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Carmelita Jeter",
    coachContactEmailOverride: "carmelita.jeter@unlv.edu",
    admissionsContactEmailOverride: "admissions@unlv.edu",
    coachStaff: [
      { name: "Carmelita Jeter", title: "Head Coach", email: "carmelita.jeter@unlv.edu" },
      { name: "Brooke Koblitz", title: "Assistant Coach, Distance & Cross Country", email: "brooke.koblitz@unlv.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildWyomingSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Wyoming",
    level: "college",
    division: "ncaa_d1",
    city: "Laramie",
    state: "WY",
    conference: "Mountain West Conference",
    website: "https://gowyo.com/sports/cross-country",
    sourceOrganization: "University of Wyoming Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "wyoming-track-xc",
    crossCountryFocus: "Official Wyoming cross country and track roster import for Mountain West distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Wyoming athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gowyo.com/sports/cross-country/roster",
      "https://gowyo.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gowyo.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.uwyo.edu/admissions/contact.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Oisin O'Gailin",
    coachContactEmailOverride: "oogailin@uwyo.edu",
    admissionsContactEmailOverride: "admissions@uwyo.edu",
    coachStaff: [
      { name: "Oisin O'Gailin", title: "Assistant Coach - Cross Country/Distance", email: "oogailin@uwyo.edu", phone: "(307) 766-5114" }
    ],
    verificationStatus: "pending"
  };
}

export function buildKansasSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Kansas",
    level: "college",
    division: "ncaa_d1",
    city: "Lawrence",
    state: "KS",
    conference: "Big 12 Conference",
    website: "https://kuathletics.com/sports/cross-country",
    sourceOrganization: "Kansas Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "kansas-track-xc",
    crossCountryFocus: "Official Kansas cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Kansas athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://kuathletics.com/sports/cross-country/roster",
      "https://kuathletics.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://kuathletics.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.ku.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Stan Redwine",
    coachContactEmailOverride: "sredwine@ku.edu",
    admissionsContactEmailOverride: "adm@ku.edu",
    coachStaff: [
      { name: "Stan Redwine", title: "Director of Track & Field and Cross Country", email: "sredwine@ku.edu" },
      { name: "Michael Whittlesey", title: "Assistant Coach", email: "mwhittlesey@ku.edu" },
      { name: "Tim Byers", title: "Assistant Coach", email: "timbyers@ku.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildIowaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Iowa State University",
    level: "college",
    division: "ncaa_d1",
    city: "Ames",
    state: "IA",
    conference: "Big 12 Conference",
    website: "https://cyclones.com/sports/cross-country",
    sourceOrganization: "Iowa State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "iowa-state-track-xc",
    crossCountryFocus: "Official Iowa State cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Iowa State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://cyclones.com/sports/cross-country/roster",
      "https://cyclones.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://cyclones.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.iastate.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jeremy Sudbury",
    coachContactEmailOverride: "jsudbury@iastate.edu",
    admissionsContactEmailOverride: "admissions@iastate.edu",
    coachStaff: [
      { name: "Jeremy Sudbury", title: "Director of Track & Field/Cross Country", email: "jsudbury@iastate.edu" },
      { name: "Cale Wallace", title: "Women's Cross Country Associate Head Coach", email: "calew@iastate.edu" },
      { name: "Patrick Peterson", title: "Assistant Coach", email: "patrickp@iastate.edu" },
      { name: "Katie Osika", title: "Assistant Coach", email: "kosika@iastate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildKansasStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Kansas State University",
    level: "college",
    division: "ncaa_d1",
    city: "Manhattan",
    state: "KS",
    conference: "Big 12 Conference",
    website: "https://www.kstatesports.com/sports/cross-country",
    sourceOrganization: "Kansas State University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "kansas-state-track-xc",
    crossCountryFocus: "Official Kansas State cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Kansas State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://www.kstatesports.com/sports/cross-country/roster",
      "https://www.kstatesports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://www.kstatesports.com/staff-directory",
    admissionsUrl: "https://www.k-state.edu/admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Travis Geopfert",
    coachContactEmailOverride: "tgeopfert@kstatesports.com",
    admissionsContactEmailOverride: "apply@k-state.edu",
    coachStaff: [
      { name: "Travis Geopfert", title: "Director of Track and Field/Cross Country", email: "tgeopfert@kstatesports.com" },
      { name: "Kate Bucknam", title: "Head Cross Country Coach" },
      { name: "Trey Brokaw", title: "Assistant Coach/Recruiting Coordinator" },
      { name: "Stephanie Brokaw", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTcuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Texas Christian University",
    level: "college",
    division: "ncaa_d1",
    city: "Fort Worth",
    state: "TX",
    conference: "Big 12 Conference",
    website: "https://gofrogs.com/sports/cross-country",
    sourceOrganization: "TCU Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "tcu-track-xc",
    crossCountryFocus: "Official TCU cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official TCU athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gofrogs.com/sports/cross-country/roster",
      "https://gofrogs.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gofrogs.com/staff-directory",
    admissionsUrl: "https://admissions.tcu.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Khadevis Robinson",
    coachContactEmailOverride: "HornedFrogTFXC@tcu.edu",
    admissionsContactEmailOverride: "frogmail@tcu.edu",
    coachStaff: [
      { name: "Khadevis Robinson", title: "Director of Track and Field", email: "HornedFrogTFXC@tcu.edu" },
      { name: "Michael Porter", title: "Assistant Coach - Track and Field/Cross Country", email: "HornedFrogTFXC@tcu.edu" },
      { name: "Tyree Price", title: "Assistant Coach (Jumps/Recruiting Analyst)", email: "t.price@tcu.edu" },
      { name: "Gisele Kates", title: "Coordinator of Office Services", email: "g.kates@tcu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildArizonaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Arizona",
    level: "college",
    division: "ncaa_d1",
    city: "Tucson",
    state: "AZ",
    conference: "Big 12 Conference",
    website: "https://arizonawildcats.com/sports/cross-country",
    sourceOrganization: "University of Arizona Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "arizona-track-xc",
    crossCountryFocus: "Official Arizona cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Arizona athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://arizonawildcats.com/sports/cross-country/roster",
      "https://arizonawildcats.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://arizonawildcats.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.arizona.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Fred Harvey",
    coachContactEmailOverride: "flh@arizona.edu",
    coachStaff: [
      { name: "Fred Harvey", title: "Head Cross Country Coach", email: "flh@arizona.edu" },
      { name: "Ana Salgado", title: "Assistant Coach", email: "asalgado@arizona.edu" },
      { name: "Jessica Kendrick", title: "Assistant Coach", email: "kendrickj@arizona.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildArizonaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Arizona State University",
    level: "college",
    division: "ncaa_d1",
    city: "Tempe",
    state: "AZ",
    conference: "Big 12 Conference",
    website: "https://thesundevils.com/sports/cross-country",
    sourceOrganization: "ASU Sun Devil Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "arizona-state-track-xc",
    crossCountryFocus: "Official Arizona State cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Arizona State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://thesundevils.com/sports/cross-country/roster",
      "https://thesundevils.com/sports/track-field/roster"
    ],
    coachesUrl: "https://thesundevils.com/staff/cory-leslie",
    admissionsUrl: "https://admission.asu.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Cory Leslie",
    coachContactEmailOverride: "cleslie3@asu.edu",
    admissionsContactEmailOverride: "enrollmentonline@asu.edu",
    coachStaff: [
      { name: "Cory Leslie", title: "Director of Track and Field/Cross Country", email: "cleslie3@asu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOklahomaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Oklahoma State University",
    level: "college",
    division: "ncaa_d1",
    city: "Stillwater",
    state: "OK",
    conference: "Big 12 Conference",
    website: "https://okstate.com/sports/cross-country",
    sourceOrganization: "Oklahoma State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "oklahoma-state-track-xc",
    crossCountryFocus: "Official Oklahoma State cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Oklahoma State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://okstate.com/sports/womens-cross-country-track/roster"
    ],
    coachesUrl: "https://okstate.com/sports/cross-country/coaches",
    admissionsUrl: "https://go.okstate.edu/admissions/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Dave Smith",
    coachContactEmailOverride: "dave.smith@okstate.edu",
    coachStaff: [
      { name: "Dave Smith", title: "Head Coach", email: "dave.smith@okstate.edu" },
      { name: "Chris Caton", title: "Assistant Coach", email: "chris.caton@okstate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUtahSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Utah",
    level: "college",
    division: "ncaa_d1",
    city: "Salt Lake City",
    state: "UT",
    conference: "Big 12 Conference",
    website: "https://utahutes.com/sports/cross-country",
    sourceOrganization: "University of Utah Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "utah-track-xc",
    crossCountryFocus: "Official Utah cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Utah athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://utahutes.com/sports/cross-country/roster",
      "https://utahutes.com/sports/track-field/roster"
    ],
    coachesUrl: "https://utahutes.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.utah.edu/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kyle Kepler",
    coachContactEmailOverride: "kkepler@huntsman.utah.edu",
    admissionsContactEmailOverride: "admissions@utah.edu",
    coachStaff: [
      { name: "Kyle Kepler", title: "Head Coach", email: "kkepler@huntsman.utah.edu" },
      { name: "Clinton Benge", title: "Assistant Coach", email: "clinton@huntsman.utah.edu" },
      { name: "Ryan Campbell", title: "Assistant Coach", email: "rcampbell@huntsman.utah.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildHoustonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Houston",
    level: "college",
    division: "ncaa_d1",
    city: "Houston",
    state: "TX",
    conference: "Big 12 Conference",
    website: "https://uhcougars.com/sports/cross-country",
    sourceOrganization: "University of Houston Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "houston-track-xc",
    crossCountryFocus: "Official Houston cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Houston athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uhcougars.com/sports/cross-country/roster",
      "https://uhcougars.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://uhcougars.com/sports/cross-country/coaches",
    admissionsUrl: "https://uh.edu/undergraduate-admissions/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kyle Gibson",
    coachContactEmailOverride: "kjgibson@central.uh.edu",
    admissionsContactEmailOverride: "admissions@uh.edu",
    coachStaff: [
      { name: "Kyle Gibson", title: "Head Coach", email: "kjgibson@central.uh.edu" },
      { name: "Will Blackburn", title: "Assistant Coach", email: "wmblackb@central.uh.edu" },
      { name: "Katy Austin", title: "Assistant Coach", email: "kpaustin@central.uh.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUcfSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Central Florida",
    level: "college",
    division: "ncaa_d1",
    city: "Orlando",
    state: "FL",
    conference: "Big 12 Conference",
    website: "https://ucfknights.com/sports/cross-country",
    sourceOrganization: "UCF Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ucf-track-xc",
    crossCountryFocus: "Official UCF cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official UCF athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ucfknights.com/sports/cross-country/roster",
      "https://ucfknights.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://ucfknights.com/staff-directory/department/track-field",
    admissionsUrl: "https://www.ucf.edu/admissions/undergraduate/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Dana Boone",
    coachContactEmailOverride: "dboone@athletics.ucf.edu",
    admissionsContactEmailOverride: "admission@ucf.edu",
    coachStaff: [
      { name: "Dana Boone", title: "Head Coach", email: "dboone@athletics.ucf.edu" },
      { name: "Bryan Harmon", title: "Assistant Coach - Distance", email: "bharmon@athletics.ucf.edu" },
      { name: "Jasmyne Graham", title: "Assistant Coach", email: "jgraham@athletics.ucf.edu" },
      { name: "Brody Honeycutt", title: "Assistant Coach - Field Events", email: "bhoneycutt@athletics.ucf.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCincinnatiSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Cincinnati",
    level: "college",
    division: "ncaa_d1",
    city: "Cincinnati",
    state: "OH",
    conference: "Big 12 Conference",
    website: "https://gobearcats.com/sports/cross-country",
    sourceOrganization: "University of Cincinnati Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "cincinnati-track-xc",
    crossCountryFocus:
      "Official Cincinnati cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Cincinnati athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gobearcats.com/sports/cross-country/roster",
      "https://gobearcats.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gobearcats.com/staff-directory",
    admissionsUrl: "https://admissions.uc.edu/contact.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Lucas Rothenberger",
    coachContactEmailOverride: "lucas.rothenberger@uc.edu",
    admissionsContactEmailOverride: "admissions@uc.edu",
    coachStaff: [
      { name: "Lucas Rothenberger", title: "Assistant Track & Field Coach / Men's Cross Country, Distance", email: "lucas.rothenberger@uc.edu" },
      { name: "Jed Helker", title: "Assistant Coach (Distance)", email: "helkerje@ucmail.uc.edu" },
      { name: "Chris Wineberg", title: "Cross Country Assistant Coach", email: "winebect@ucmail.uc.edu" },
      { name: "Susan Seaton", title: "Director of Cross Country / Track & Field - Throws", email: "susan.seaton@uc.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildButlerSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Butler University",
    level: "college",
    division: "ncaa_d1",
    city: "Indianapolis",
    state: "IN",
    conference: "Big East Conference",
    website: "https://butlersports.com/sports/mens-cross-country",
    sourceOrganization: "Butler University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "butler-track-xc",
    crossCountryFocus: "Official Butler cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Butler roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://butlersports.com/sports/mens-cross-country/roster",
      "https://butlersports.com/sports/womens-cross-country/roster",
      "https://butlersports.com/sports/mens-track-and-field/roster",
      "https://butlersports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://butlersports.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.butler.edu/admission-aid",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Matt Roe",
    coachContactEmailOverride: "mroe@butler.edu",
    admissionsContactEmailOverride: "admission@butler.edu",
    coachStaff: [
      { name: "Matt Roe", title: "Director of Cross Country and Track & Field", email: "mroe@butler.edu" },
      { name: "Cole Hester", title: "Assistant Coach", email: "bchester@butler.edu" },
      { name: "Jeff Fiebelkorn", title: "Assistant Coach", email: "jfiebelkorn@butler.edu" },
      { name: "Mikayla Reed", title: "Assistant Coach", email: "mmreed@butler.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLaSalleSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "La Salle University",
    level: "college",
    division: "ncaa_d1",
    city: "Philadelphia",
    state: "PA",
    conference: "Atlantic 10 Conference",
    website: "https://goexplorers.com/sports/mens-cross-country",
    sourceOrganization: "La Salle University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "la-salle-track-xc",
    crossCountryFocus: "Official La Salle cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official La Salle roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goexplorers.com/sports/mens-cross-country/roster",
      "https://goexplorers.com/sports/womens-cross-country/roster",
      "https://goexplorers.com/sports/mens-track-and-field/roster",
      "https://goexplorers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goexplorers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://apply.lasalle.edu/register/meet_your_counselor",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Tom Peterson",
    coachContactEmailOverride: "petersont@lasalle.edu",
    admissionsContactEmailOverride: "admiss@lasalle.edu",
    coachStaff: [
      { name: "Tom Peterson", title: "Director of Cross Country and Track & Field", email: "petersont@lasalle.edu" },
      { name: "Tyler Jakubek", title: "Assistant Coach", email: "jakubek@lasalle.edu" },
      { name: "Zachary Lefever", title: "Assistant Coach", email: "lefever@lasalle.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildDavidsonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Davidson College",
    level: "college",
    division: "ncaa_d1",
    city: "Davidson",
    state: "NC",
    conference: "Atlantic 10 Conference",
    website: "https://davidsonwildcats.com/sports/mens-cross-country",
    sourceOrganization: "Davidson College Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "davidson-track-xc",
    crossCountryFocus: "Official Davidson cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Davidson roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://davidsonwildcats.com/sports/mens-cross-country/roster",
      "https://davidsonwildcats.com/sports/womens-cross-country/roster",
      "https://davidsonwildcats.com/sports/mens-track-and-field/roster",
      "https://davidsonwildcats.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://davidsonwildcats.com/staff-directory",
    admissionsUrl: "https://www.davidson.edu/admission-and-financial-aid",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Andrew Allden",
    coachContactEmailOverride: "anallden@davidson.edu",
    admissionsContactEmailOverride: "admission@davidson.edu",
    coachStaff: [
      { name: "Andrew Allden", title: "Men's Cross Country Coach", email: "anallden@davidson.edu" },
      { name: "Matt Stuck", title: "Director of Men's Cross Country and Track & Field", email: "mastuck@davidson.edu" },
      { name: "Jen Straub", title: "Director of Women's Cross Country/Track & Field" }
    ],
    verificationStatus: "pending"
  };
}

export function buildRichmondSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Richmond",
    level: "college",
    division: "ncaa_d1",
    city: "Richmond",
    state: "VA",
    conference: "Atlantic 10 Conference",
    website: "https://richmondspiders.com/sports/cross-country/roster",
    sourceOrganization: "University of Richmond Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "richmond-track-xc",
    crossCountryFocus: "Official Richmond cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Richmond roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://richmondspiders.com/sports/cross-country/roster",
      "https://richmondspiders.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://richmondspiders.com/sports/cross-country/roster",
    admissionsUrl: "https://www.admissions.richmond.edu/contact/index.html",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Lori Taylor",
    coachContactEmailOverride: "ltaylor2@richmond.edu",
    admissionsContactEmailOverride: "admission@richmond.edu",
    coachStaff: [
      { name: "Lori Taylor", title: "Director of Track/Head Women's Cross Country and Track & Field Coach", email: "ltaylor2@richmond.edu" },
      { name: "Steve Taylor", title: "Head Men's Cross Country Coach and Assistant Track & Field Coach", email: "staylor7@richmond.edu" },
      { name: "Billy Caldwell", title: "Associate Head Coach", email: "billy.caldwell@richmond.edu" },
      { name: "Andre Moore", title: "Assistant Coach", email: "amoore4@richmond.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildFordhamSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Fordham University",
    level: "college",
    division: "ncaa_d1",
    city: "Bronx",
    state: "NY",
    conference: "Atlantic 10 Conference",
    website: "https://fordhamsports.com/sports/mens-cross-country/roster/2025",
    sourceOrganization: "Fordham University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "fordham-track-xc",
    crossCountryFocus: "Official Fordham cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Fordham roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://fordhamsports.com/sports/mens-cross-country/roster/2025",
      "https://fordhamsports.com/sports/womens-cross-country/roster/2025",
      "https://fordhamsports.com/sports/mens-track-and-field/roster/2024-25",
      "https://fordhamsports.com/sports/womens-track-and-field/roster/2024-25"
    ],
    coachesUrl: "https://fordhamsports.com/sports/2022/8/29/recruiting-central.aspx",
    admissionsUrl: "https://www.fordham.edu/undergraduate-admission/contact-us/",
    includeTrackPositions: ["distance", "xc/distance", "distance/xc", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Brian Horowitz",
    coachContactEmailOverride: "bhorowitz@fordham.edu",
    admissionsContactEmailOverride: "admission@fordham.edu",
    coachStaff: [
      { name: "Brian Horowitz", title: "Head Coach", email: "bhorowitz@fordham.edu" },
      { name: "Nickeela Austin", title: "Assistant Coach (Sprints/Horizontal Jumps)", email: "naustin6@fordham.edu" },
      { name: "Sean Atkinson", title: "Assistant Coach (Long Sprints/Middle Distance)", email: "satkinson@fordham.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgeMasonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "George Mason University",
    level: "college",
    division: "ncaa_d1",
    city: "Fairfax",
    state: "VA",
    conference: "Atlantic 10 Conference",
    website: "https://gomason.com/sports/mens-cross-country/roster",
    sourceOrganization: "George Mason University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "george-mason-track-xc",
    crossCountryFocus: "Official George Mason cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official George Mason roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gomason.com/sports/mens-cross-country/roster",
      "https://gomason.com/sports/womens-cross-country/roster",
      "https://gomason.com/sports/mens-track-and-field/roster",
      "https://gomason.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gomason.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://admissions.gmu.edu/uversity/how/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Andrew Gerard",
    coachContactEmailOverride: "agerard@gmu.edu",
    admissionsContactEmailOverride: "admissions@gmu.edu",
    coachStaff: [
      { name: "Andrew Gerard", title: "Head Coach", email: "agerard@gmu.edu" },
      { name: "Tim Nickas", title: "Associate Head Coach", email: "tnickas@gmu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgeWashingtonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "George Washington University",
    level: "college",
    division: "ncaa_d1",
    city: "Washington",
    state: "DC",
    conference: "Atlantic 10 Conference",
    website: "https://gwsports.com/sports/mens-cross-country/roster",
    sourceOrganization: "George Washington University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "george-washington-track-xc",
    crossCountryFocus: "Official George Washington cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official George Washington roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gwsports.com/sports/mens-cross-country/roster",
      "https://gwsports.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://gwsports.com/sports/mens-cross-country/roster",
    admissionsUrl: "https://undergraduate.admissions.gwu.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Terry Weir",
    coachContactEmailOverride: "tweir@gwu.edu",
    admissionsContactEmailOverride: "gwadm@gwu.edu",
    coachStaff: [
      { name: "Terry Weir", title: "Head Coach", email: "tweir@gwu.edu" },
      { name: "Samantha Nadel", title: "Associate Head Coach / Recruiting Coordinator", email: "snadel@gwu.edu" },
      { name: "Justin Lupone", title: "Assistant Coach", email: "justin.lupone@gwu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLoyolaChicagoSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Loyola University Chicago",
    level: "college",
    division: "ncaa_d1",
    city: "Chicago",
    state: "IL",
    conference: "Atlantic 10 Conference",
    website: "https://loyolaramblers.com/sports/cross-country/roster",
    sourceOrganization: "Loyola University Chicago Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "loyola-chicago-track-xc",
    crossCountryFocus: "Official Loyola Chicago cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Loyola Chicago roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://loyolaramblers.com/sports/cross-country/roster",
      "https://loyolaramblers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://loyolaramblers.com/sports/track-and-field/roster/coaches/gavin-kennedy/588",
    admissionsUrl: "https://www.luc.edu/undergrad/admission/contactus/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Gavin Kennedy",
    coachContactEmailOverride: "gkennedy@luc.edu",
    coachStaff: [
      { name: "Gavin Kennedy", title: "Director of Track & Field and Cross Country", email: "gkennedy@luc.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSaintJosephsSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Saint Joseph's University",
    level: "college",
    division: "ncaa_d1",
    city: "Philadelphia",
    state: "PA",
    conference: "Atlantic 10 Conference",
    website: "https://www.sjuhawks.com/sports/mens-cross-country/roster",
    sourceOrganization: "Saint Joseph's University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "saint-josephs-track-xc",
    crossCountryFocus: "Official Saint Joseph's cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Saint Joseph's roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://www.sjuhawks.com/sports/mens-cross-country/roster",
      "https://www.sjuhawks.com/sports/womens-cross-country/roster",
      "https://www.sjuhawks.com/sports/mens-track-and-field/roster",
      "https://www.sjuhawks.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://www.sjuhawks.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://www.sju.edu/admission",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Mike Glavin",
    coachContactEmailOverride: "mglavin@sju.edu",
    coachStaff: [
      { name: "Mike Glavin", title: "Director of Men's and Women's Cross Country and Track and Field", email: "mglavin@sju.edu" },
      { name: "Chris Tarello", title: "Associate Head Coach/Recruiting Coordinator", email: "ctarello@sju.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSaintLouisSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Saint Louis University",
    level: "college",
    division: "ncaa_d1",
    city: "St. Louis",
    state: "MO",
    conference: "Atlantic 10 Conference",
    website: "https://slubillikens.com/sports/cross-country/roster",
    sourceOrganization: "Saint Louis University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "saint-louis-track-xc",
    crossCountryFocus: "Official Saint Louis cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Saint Louis roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://slubillikens.com/sports/cross-country/roster",
      "https://slubillikens.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://slubillikens.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.slu.edu/admission/index.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jon Bell",
    coachContactEmailOverride: "jon.bell@slu.edu",
    coachStaff: [
      { name: "Jon Bell", title: "Head Coach", email: "jon.bell@slu.edu" },
      { name: "Rexi Parcells", title: "Assistant Coach", email: "rexi.parcells@slu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildRhodeIslandSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Rhode Island",
    level: "college",
    division: "ncaa_d1",
    city: "Kingston",
    state: "RI",
    conference: "Atlantic 10 Conference",
    website: "https://gorhody.com/sports/mens-cross-country/roster",
    sourceOrganization: "University of Rhode Island Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "rhode-island-track-xc",
    crossCountryFocus: "Official Rhode Island cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Rhode Island roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gorhody.com/sports/mens-cross-country/roster",
      "https://gorhody.com/sports/womens-cross-country/roster",
      "https://gorhody.com/sports/mens-track-and-field/roster",
      "https://gorhody.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gorhody.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://web.uri.edu/admission/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Laurie Feit-Melnick",
    coachContactEmailOverride: "lauriefm@uri.edu",
    admissionsContactEmailOverride: "admission@uri.edu",
    coachStaff: [
      { name: "Laurie Feit-Melnick", title: "Head Coach", email: "lauriefm@uri.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildDaytonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Dayton",
    level: "college",
    division: "ncaa_d1",
    city: "Dayton",
    state: "OH",
    conference: "Atlantic 10 Conference",
    website: "https://daytonflyers.com/sports/mens-cross-country/roster",
    sourceOrganization: "University of Dayton Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "dayton-track-xc",
    crossCountryFocus: "Official Dayton cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Dayton roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://daytonflyers.com/sports/mens-cross-country/roster",
      "https://daytonflyers.com/sports/womens-cross-country/roster",
      "https://daytonflyers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://daytonflyers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://udayton.edu/apply/undergraduate/contact/index.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "David Dobson",
    coachContactEmailOverride: "dobsond1@udayton.edu",
    admissionsContactEmailOverride: "info@udayton.edu",
    coachStaff: [
      { name: "David Dobson", title: "Head Cross Country Coach / Assistant T&F Coach", email: "dobsond1@udayton.edu" },
      { name: "Rayana Burns", title: "Graduate Assistant", email: "burnsr8@udayton.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildVcuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Virginia Commonwealth University",
    level: "college",
    division: "ncaa_d1",
    city: "Richmond",
    state: "VA",
    conference: "Atlantic 10 Conference",
    website: "https://vcuathletics.com/sports/mens-cross-country/roster",
    sourceOrganization: "Virginia Commonwealth University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "vcu-track-xc",
    crossCountryFocus: "Official VCU cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official VCU roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://vcuathletics.com/sports/mens-cross-country/roster",
      "https://vcuathletics.com/sports/womens-cross-country/roster",
      "https://vcuathletics.com/sports/mens-track-and-field/roster",
      "https://vcuathletics.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://vcuathletics.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admissions.vcu.edu/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jon Riley",
    coachContactEmailOverride: "jlriley@vcu.edu",
    coachStaff: [
      { name: "Jon Riley", title: "Head Coach", email: "jlriley@vcu.edu" },
      { name: "Austin Savage", title: "Director of Cross Country/Assistant Track & Field Coach", email: "savagea3@vcu.edu" },
      { name: "Cassidy Guyton", title: "Graduate Assistant", email: "guytoncp@vcu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildStBonaventureSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "St. Bonaventure University",
    level: "college",
    division: "ncaa_d1",
    city: "St. Bonaventure",
    state: "NY",
    conference: "Atlantic 10 Conference",
    website: "https://gobonnies.com/sports/mens-cross-country/roster",
    sourceOrganization: "St. Bonaventure University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "st-bonaventure-track-xc",
    crossCountryFocus: "Official St. Bonaventure cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official St. Bonaventure roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gobonnies.com/sports/mens-cross-country/roster",
      "https://gobonnies.com/sports/womens-cross-country/roster",
      "https://gobonnies.com/sports/mens-track-and-field/roster",
      "https://gobonnies.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gobonnies.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.sbu.edu/admissions/undergraduate-admissions/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Bob Macfarlane",
    coachContactEmailOverride: "rmacfarl@sbu.edu",
    admissionsContactEmailOverride: "sbuinfo@sbu.edu",
    coachStaff: [
      { name: "Bob Macfarlane", title: "Head Coach", email: "rmacfarl@sbu.edu" },
      { name: "Sarah Lonzi", title: "Associate Head Coach", email: "slonzi@sbu.edu" },
      { name: "Matt Walter", title: "Assistant Men's & Women's Track Coach", email: "mwalter@sbu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMemphisSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Memphis",
    level: "college",
    division: "ncaa_d1",
    city: "Memphis",
    state: "TN",
    conference: "American Athletic Conference",
    website: "https://gotigersgo.com/sports/track-and-field/roster",
    sourceOrganization: "University of Memphis Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "memphis-track-xc",
    crossCountryFocus: "Official Memphis cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Memphis roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gotigersgo.com/sports/cross-country/roster",
      "https://gotigersgo.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gotigersgo.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.memphis.edu/admissions/contact.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kevin Robinson",
    coachContactEmailOverride: "kmrobnsn@memphis.edu",
    coachStaff: [
      { name: "Kevin Robinson", title: "Head Coach", email: "kmrobnsn@memphis.edu" },
      { name: "CJ Jones", title: "Assistant Coach (Cross Country/Distance)" }
    ],
    verificationStatus: "pending"
  };
}

export function buildEastCarolinaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "East Carolina University",
    level: "college",
    division: "ncaa_d1",
    city: "Greenville",
    state: "NC",
    conference: "American Athletic Conference",
    website: "https://ecupirates.com/sports/cross-country/roster",
    sourceOrganization: "East Carolina University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "east-carolina-track-xc",
    crossCountryFocus: "Official East Carolina cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official East Carolina roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ecupirates.com/sports/cross-country/roster",
      "https://ecupirates.com/sports/track-field/roster"
    ],
    coachesUrl: "https://ecupirates.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.ecu.edu/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Virgil Givens",
    coachContactEmailOverride: "givensvi24@ecu.edu",
    coachStaff: [
      { name: "Virgil Givens", title: "Director of Track & Field/Cross Country", email: "givensvi24@ecu.edu" },
      { name: "Luke Cunningham", title: "Assistant Coach - Distance", email: "cunninghaml25@ecu.edu" },
      { name: "Emma Sheppard", title: "Director of Operations", email: "shepparde25@ecu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSouthFloridaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of South Florida",
    level: "college",
    division: "ncaa_d1",
    city: "Tampa",
    state: "FL",
    conference: "American Athletic Conference",
    website: "https://gousfbulls.com/sports/cross-country/roster",
    sourceOrganization: "University of South Florida Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-florida-track-xc",
    crossCountryFocus: "Official South Florida cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official South Florida roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gousfbulls.com/sports/cross-country/roster",
      "https://gousfbulls.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gousfbulls.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.usf.edu/admissions/freshmen/contact-us/index.aspx",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Erik Jenkins",
    coachContactEmailOverride: "erikjenkins@usf.edu",
    admissionsContactEmailOverride: "admissions@usf.edu",
    coachStaff: [
      { name: "Erik Jenkins", title: "Head Coach", email: "erikjenkins@usf.edu" },
      { name: "Tony Nicolosi", title: "Assistant Coach", email: "nicolosi@usf.edu" },
      { name: "Craig Dickinson", title: "Volunteer Assistant Coach (Jumps/Distance)", email: "cadickinson@usf.edu" },
      { name: "Alyssa Estrada", title: "Director of Operations", email: "alyssae@usf.edu" },
      { name: "Caroline Ryan", title: "Distance Graduate Assistant", email: "Carolineryan@usf.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTulsaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Tulsa",
    level: "college",
    division: "ncaa_d1",
    city: "Tulsa",
    state: "OK",
    conference: "American Athletic Conference",
    website: "https://tulsahurricane.com/sports/cross-country/roster",
    sourceOrganization: "University of Tulsa Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "tulsa-track-xc",
    crossCountryFocus: "Official Tulsa cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Tulsa roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://tulsahurricane.com/sports/cross-country/roster",
      "https://tulsahurricane.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://tulsahurricane.com/sports/cross-country/coaches",
    admissionsUrl: "https://admission.utulsa.edu/contact-us/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Steve Gulley",
    coachContactEmailOverride: "steven-gulley@utulsa.edu",
    coachStaff: [
      { name: "Steve Gulley", title: "Head Coach", email: "steven-gulley@utulsa.edu" },
      { name: "Taylor Gulley", title: "Associate Head Coach", email: "taylor-gulley@utulsa.edu" },
      { name: "Mollie Dalton", title: "Assistant Coach", email: "mollie-dalton@utulsa.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUabSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Alabama at Birmingham",
    level: "college",
    division: "ncaa_d1",
    city: "Birmingham",
    state: "AL",
    conference: "American Athletic Conference",
    website: "https://uabsports.com/sports/cross-country/roster",
    sourceOrganization: "University of Alabama at Birmingham Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "uab-track-xc",
    crossCountryFocus: "Official UAB cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official UAB roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uabsports.com/sports/cross-country/roster",
      "https://uabsports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://uabsports.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.uab.edu/admissions/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Travis Pope",
    coachContactEmailOverride: "trpope@uab.edu",
    coachStaff: [
      { name: "Travis Pope", title: "Head Cross Country Coach and Assistant Track and Field Coach", email: "trpope@uab.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCharlotteSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Charlotte",
    level: "college",
    division: "ncaa_d1",
    city: "Charlotte",
    state: "NC",
    conference: "American Athletic Conference",
    website: "https://charlotte49ers.com/sports/cross-country/roster",
    sourceOrganization: "Charlotte Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "charlotte-track-xc",
    crossCountryFocus: "Official Charlotte cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Charlotte roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://charlotte49ers.com/sports/cross-country/roster",
      "https://charlotte49ers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://charlotte49ers.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.charlotte.edu/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Joseph Lynn",
    coachContactEmailOverride: "jlynn9@charlotte.edu",
    coachStaff: [
      { name: "Bob Olesen", title: "Director of Track and Field and Cross Country", email: "rjolesen@charlotte.edu" },
      { name: "Joseph Lynn", title: "Head Cross Country Coach", email: "jlynn9@charlotte.edu" },
      { name: "Loren Donohue", title: "Assistant Coach", email: "ldonohu1@charlotte.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNorthTexasSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of North Texas",
    level: "college",
    division: "ncaa_d1",
    city: "Denton",
    state: "TX",
    conference: "American Athletic Conference",
    website: "https://meangreensports.com/sports/cross-country/roster",
    sourceOrganization: "University of North Texas Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "north-texas-track-xc",
    crossCountryFocus: "Official North Texas cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official North Texas roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://meangreensports.com/sports/cross-country/roster",
      "https://meangreensports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://meangreensports.com/sports/track-field-xc/coaches",
    admissionsUrl: "https://admissions.unt.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Erik Stevens",
    coachContactEmailOverride: "Larry.Stevens@unt.edu",
    admissionsContactEmailOverride: "undergrad@unt.edu",
    coachStaff: [
      { name: "Erik Stevens", title: "Assistant Coach / Distance", email: "Larry.Stevens@unt.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildRiceSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Rice University",
    level: "college",
    division: "ncaa_d1",
    city: "Houston",
    state: "TX",
    conference: "American Athletic Conference",
    website: "https://riceowls.com/sports/mens-cross-country/roster",
    sourceOrganization: "Rice University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "rice-track-xc",
    crossCountryFocus: "Official Rice cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Rice roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://riceowls.com/sports/mens-cross-country/roster",
      "https://riceowls.com/sports/womens-cross-country/roster",
      "https://riceowls.com/sports/mens-track-and-field/roster",
      "https://riceowls.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://riceowls.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admission.rice.edu/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jon Warren",
    coachContactEmailOverride: "jhwarren@rice.edu",
    admissionsContactEmailOverride: "admission@rice.edu",
    coachStaff: [
      { name: "Jon Warren", title: "Head Coach", email: "jhwarren@rice.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildFloridaAtlanticSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Florida Atlantic University",
    level: "college",
    division: "ncaa_d1",
    city: "Boca Raton",
    state: "FL",
    conference: "American Athletic Conference",
    website: "https://fausports.com/sports/mens-cross-country/roster",
    sourceOrganization: "Florida Atlantic Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-atlantic-track-xc",
    crossCountryFocus:
      "Official Florida Atlantic cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Florida Atlantic roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://fausports.com/sports/mens-cross-country/roster",
      "https://fausports.com/sports/womens-cross-country/roster",
      "https://fausports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://fausports.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.fau.edu/admissions/contact-us/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Alex Smolka",
    coachContactEmailOverride: "asmolka@fau.edu",
    coachStaff: [
      { name: "Alex Smolka", title: "Head Coach", email: "asmolka@fau.edu" },
      { name: "Sonja Friend-Uhl", title: "Assistant Coach", email: "sfrienduhl@fau.edu" },
      { name: "Jessica Carter", title: "Assistant Coach", email: "carterj@fau.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTempleSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Temple University",
    level: "college",
    division: "ncaa_d1",
    city: "Philadelphia",
    state: "PA",
    conference: "American Athletic Conference",
    website: "https://owlsports.com/sports/mens-cross-country/roster",
    sourceOrganization: "Temple Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "temple-track-xc",
    crossCountryFocus:
      "Official Temple cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Temple roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://owlsports.com/sports/mens-cross-country/roster",
      "https://owlsports.com/sports/womens-cross-country/roster",
      "https://owlsports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://owlsports.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.temple.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Elvis Forde",
    coachContactEmailOverride: "elvis.forde@temple.edu",
    coachStaff: [
      { name: "Elvis Forde", title: "Head Coach", email: "elvis.forde@temple.edu" },
      { name: "Riley Buchholz", title: "Assistant Coach", email: "riley.buchholz@temple.edu" },
      { name: "Michael Griffin", title: "Assistant Coach", email: "michael.griffin0005@temple.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTulaneSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Tulane University",
    level: "college",
    division: "ncaa_d1",
    city: "New Orleans",
    state: "LA",
    conference: "American Athletic Conference",
    website: "https://tulanegreenwave.com/sports/cross-country/roster",
    sourceOrganization: "Tulane Green Wave Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "tulane-track-xc",
    crossCountryFocus:
      "Official Tulane cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Tulane roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://tulanegreenwave.com/sports/cross-country/roster",
      "https://tulanegreenwave.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://tulanegreenwave.com/sports/cross-country/coaches",
    admissionsUrl: "https://admission.tulane.edu/contact",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Adrian Myers",
    coachContactEmailOverride: "amyers10@tulane.edu",
    admissionsContactEmailOverride: "undergrad.admission@tulane.edu",
    coachStaff: [
      { name: "Adrian Myers", title: "Director of Cross Country/Track & Field", email: "amyers10@tulane.edu" },
      { name: "David Silversmith", title: "Assistant Coach, Cross Country / Track & Field", email: "dsilversmith@tulane.edu" },
      { name: "Shea Sousa", title: "Assistant Coach, Track & Field", email: "ssousa1@tulane.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUtsaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "The University of Texas at San Antonio",
    level: "college",
    division: "ncaa_d1",
    city: "San Antonio",
    state: "TX",
    conference: "American Athletic Conference",
    website: "https://goutsa.com/sports/cross-country/roster",
    sourceOrganization: "UTSA Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "utsa-track-xc",
    crossCountryFocus:
      "Official UTSA cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official UTSA roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goutsa.com/sports/cross-country/roster",
      "https://goutsa.com/sports/track-fieldcross-country/roster/season/2025-26"
    ],
    coachesUrl: "https://goutsa.com/staff-directory",
    admissionsUrl: "https://future.utsa.edu/contact/",
    includeTrackPositions: ["distance", "distances", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Harrison Tillman",
    coachContactEmailOverride: "harrison.tillman@utsa.edu",
    coachStaff: [
      { name: "Aaron Fox", title: "Director of Track & Field/Cross Country", email: "aaron.fox@utsa.edu", phone: "(210) 458-4205" },
      { name: "Harrison Tillman", title: "Assistant Coach (Cross Country/Distances)", email: "harrison.tillman@utsa.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildWichitaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Wichita State University",
    level: "college",
    division: "ncaa_d1",
    city: "Wichita",
    state: "KS",
    conference: "American Athletic Conference",
    website: "https://goshockers.com/sports/cross-country/roster",
    sourceOrganization: "Wichita State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "wichita-state-track-xc",
    crossCountryFocus:
      "Official Wichita State cross country and track roster import for American Athletic Conference distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Wichita State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goshockers.com/sports/cross-country/roster",
      "https://goshockers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goshockers.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.wichita.edu/admissions/undergraduate/contact.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kirk Hunter",
    coachContactEmailOverride: "khunter@goshockers.com",
    admissionsContactEmailOverride: "admissions@wichita.edu",
    coachStaff: [
      { name: "Kirk Hunter", title: "Head Coach", email: "khunter@goshockers.com", phone: "316-789-4344" },
      { name: "Adam Moore", title: "Director of Operations / Assistant Coach", email: "amoore@goshockers.com" }
    ],
    verificationStatus: "pending"
  };
}

export function buildNavySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "United States Naval Academy",
    level: "college",
    division: "ncaa_d1",
    city: "Annapolis",
    state: "MD",
    conference: "Patriot League",
    website: "https://navysports.com/sports/mens-cross-country/roster",
    sourceOrganization: "Naval Academy Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "navy-track-xc",
    crossCountryFocus:
      "Official Navy cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Navy roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://navysports.com/sports/mens-cross-country/roster",
      "https://navysports.com/sports/womens-cross-country/roster",
      "https://navysports.com/sports/mens-track-and-field/roster",
      "https://navysports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://navysports.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.usna.edu/Admissions/Connect/index.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Aaron Lanzel",
    coachContactEmailOverride: "lanzel@usna.edu",
    admissionsContactEmailOverride: "inquire@usna.edu",
    coachStaff: [
      { name: "Jamie Cook", title: "Director of Track and Field / Cross Country", email: "jcook@usna.edu" },
      { name: "Aaron Lanzel", title: "Men's Cross Country Head Coach", email: "lanzel@usna.edu", phone: "410-293-5574" },
      { name: "Kim Lewnes", title: "Women's Cross Country Head Coach", email: "lewnes@usna.edu", phone: "410-293-5570" }
    ],
    verificationStatus: "pending"
  };
}

export function buildAmericanSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "American University",
    level: "college",
    division: "ncaa_d1",
    city: "Washington",
    state: "DC",
    conference: "Patriot League",
    website: "https://aueagles.com/sports/cross-country/roster",
    sourceOrganization: "American University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "american-track-xc",
    crossCountryFocus:
      "Official American cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official American roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://aueagles.com/sports/cross-country/roster",
      "https://aueagles.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://aueagles.com/sports/track-and-field/coaches",
    admissionsUrl: "https://www.american.edu/admissions/contact.cfm",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sean Graham",
    coachContactEmailOverride: "sgraham@american.edu",
    admissionsContactEmailOverride: "admissions@american.edu",
    coachStaff: [
      { name: "Sean Graham", title: "Head Coach", email: "sgraham@american.edu", phone: "(202) 885-3026" },
      { name: "Zach Prescott", title: "Associate Head Coach/Recruiting Coordinator", email: "zprescott@american.edu" },
      { name: "Madison Neuner", title: "Assistant Coach", email: "mneuner@american.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildBostonUniversitySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Boston University",
    level: "college",
    division: "ncaa_d1",
    city: "Boston",
    state: "MA",
    conference: "Patriot League",
    website: "https://goterriers.com/sports/mens-cross-country/roster",
    sourceOrganization: "Boston University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "boston-university-track-xc",
    crossCountryFocus:
      "Official Boston University cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Boston University roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goterriers.com/sports/mens-cross-country/roster",
      "https://goterriers.com/sports/womens-cross-country/roster",
      "https://goterriers.com/sports/mens-track-and-field/roster",
      "https://goterriers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goterriers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.bu.edu/admissions/apply/contact-us/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jon Molz",
    coachContactEmailOverride: "jm2sx@bu.edu",
    admissionsContactEmailOverride: "admissions@bu.edu",
    coachStaff: [
      { name: "Grant Cartwright", title: "Director of Track & Field and Cross Country - Throws", email: "gcartwri@bu.edu", phone: "(617) 353-8679" },
      { name: "Jon Molz", title: "Head Coach, Cross Country; Assistant Coach, Track & Field", email: "jm2sx@bu.edu" },
      { name: "Brooke Mullins", title: "Assistant Coach - Distance", email: "bmull@bu.edu" },
      { name: "Tyler Jakubek", title: "Assistant Coach - Distance", email: "Jakubek@bu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildBucknellSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Bucknell University",
    level: "college",
    division: "ncaa_d1",
    city: "Lewisburg",
    state: "PA",
    conference: "Patriot League",
    website: "https://bucknellbison.com/sports/mens-cross-country/roster",
    sourceOrganization: "Bucknell University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "bucknell-track-xc",
    crossCountryFocus:
      "Official Bucknell cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Bucknell roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://bucknellbison.com/sports/mens-cross-country/roster",
      "https://bucknellbison.com/sports/womens-cross-country/roster",
      "https://bucknellbison.com/sports/mens-track-and-field/roster",
      "https://bucknellbison.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://bucknellbison.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.bucknell.edu/admissions-aid/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Kevin Donner",
    coachContactEmailOverride: "kdonner@bucknell.edu",
    admissionsContactEmailOverride: "admissions@bucknell.edu",
    coachStaff: [
      { name: "Kevin Donner", title: "Head Coach", email: "kdonner@bucknell.edu", phone: "570-577-1482" }
    ],
    verificationStatus: "pending"
  };
}

export function buildColgateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Colgate University",
    level: "college",
    division: "ncaa_d1",
    city: "Hamilton",
    state: "NY",
    conference: "Patriot League",
    website: "https://colgateathletics.com/sports/mens-cross-country/roster",
    sourceOrganization: "Colgate University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "colgate-track-xc",
    crossCountryFocus:
      "Official Colgate cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Colgate roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://colgateathletics.com/sports/mens-cross-country/roster",
      "https://colgateathletics.com/sports/womens-cross-country/roster",
      "https://colgateathletics.com/sports/mens-track-and-field/roster",
      "https://colgateathletics.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://colgateathletics.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://www.colgate.edu/admission-financial-aid/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Chelsea France",
    coachContactEmailOverride: "cfrance@colgate.edu",
    admissionsContactEmailOverride: "admission@colgate.edu",
    coachStaff: [
      { name: "Chelsea France", title: "Head Coach, Track & Field and Cross Country", email: "cfrance@colgate.edu" },
      { name: "Tanner Beebe", title: "Assistant Cross Country and Track & Field Coach" },
      { name: "Lou Fiorillo", title: "Assistant Cross Country and Track & Field Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildArmySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "United States Military Academy",
    level: "college",
    division: "ncaa_d1",
    city: "West Point",
    state: "NY",
    conference: "Patriot League",
    website: "https://goarmywestpoint.com/sports/mens-cross-country/roster",
    sourceOrganization: "Army West Point Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "army-track-xc",
    crossCountryFocus:
      "Official Army West Point cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Army roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goarmywestpoint.com/sports/mens-cross-country/roster",
      "https://goarmywestpoint.com/sports/womens-cross-country/roster",
      "https://goarmywestpoint.com/sports/mens-track-and-field/roster",
      "https://goarmywestpoint.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goarmywestpoint.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://www.westpoint.edu/contact-the-office-of-admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Mike Smith",
    coachContactEmailOverride: "michael.smith@westpoint.edu",
    admissionsContactEmailOverride: "admissions@westpoint.edu",
    coachStaff: [
      { name: "Mike Smith", title: "Director of Track and Field/Cross Country", email: "michael.smith@westpoint.edu" },
      { name: "Elise Moore", title: "Assistant Track and Field Coach", email: "elise.moore@westpoint.edu" },
      { name: "Jonathan Graupmann", title: "Assistant Track and Field Coach", email: "jonathan.graupmann@westpoint.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildPrincetonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Princeton University",
    level: "college",
    division: "ncaa_d1",
    city: "Princeton",
    state: "NJ",
    conference: "Ivy League",
    website: "https://goprincetontigers.com/sports/mens-cross-country/roster",
    sourceOrganization: "Princeton University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "princeton-track-xc",
    crossCountryFocus:
      "Official Princeton cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Princeton roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goprincetontigers.com/sports/mens-cross-country/roster",
      "https://goprincetontigers.com/sports/womens-cross-country/roster",
      "https://goprincetontigers.com/sports/mens-track-and-field/roster",
      "https://goprincetontigers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goprincetontigers.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admission.princeton.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jason Vigilante",
    coachContactEmailOverride: "jasonv@princeton.edu",
    admissionsContactEmailOverride: "uaoffice@princeton.edu",
    coachStaff: [
      { name: "Jason Vigilante", title: "Head Coach of Men's Track & Field/Cross Country", email: "jasonv@princeton.edu", phone: "609-258-3526" },
      { name: "Natalie Gehring", title: "Head Coach of Women's Track & Field/Cross Country", email: "nmccarty@princeton.edu" },
      { name: "Kimberly Keenan", title: "Director of Track Operations", email: "kk8213@princeton.edu", phone: "609-258-1231" }
    ],
    verificationStatus: "pending"
  };
}

export function buildYaleSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Yale University",
    level: "college",
    division: "ncaa_d1",
    city: "New Haven",
    state: "CT",
    conference: "Ivy League",
    website: "https://yalebulldogs.com/sports/mens-cross-country/roster",
    sourceOrganization: "Yale Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "yale-track-xc",
    crossCountryFocus:
      "Official Yale cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Yale roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://yalebulldogs.com/sports/mens-cross-country/roster",
      "https://yalebulldogs.com/sports/womens-cross-country/roster",
      "https://yalebulldogs.com/sports/mens-track-and-field/roster",
      "https://yalebulldogs.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://yalebulldogs.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admissions.yale.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Courtney Jaworski",
    coachContactEmailOverride: "courtney.jaworski@yale.edu",
    admissionsContactEmailOverride: "apply.questions@yale.edu",
    coachStaff: [
      { name: "Courtney Jaworski", title: "Head Coach", email: "courtney.jaworski@yale.edu" },
      { name: "Duke Taylor", title: "Assistant Coach - Throws / Director of Operations", email: "duke.taylor@yale.edu", phone: "203-432-1406" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCornellSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Cornell University",
    level: "college",
    division: "ncaa_d1",
    city: "Ithaca",
    state: "NY",
    conference: "Ivy League",
    website: "https://cornellbigred.com/sports/mens-cross-country/roster",
    sourceOrganization: "Cornell Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "cornell-track-xc",
    crossCountryFocus:
      "Official Cornell cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Cornell roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://cornellbigred.com/sports/mens-cross-country/roster",
      "https://cornellbigred.com/sports/womens-cross-country/roster",
      "https://cornellbigred.com/sports/mens-track-and-field/roster",
      "https://cornellbigred.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://cornellbigred.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admissions.cornell.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Mike Henderson",
    coachContactEmailOverride: "mh2425@cornell.edu",
    admissionsContactEmailOverride: "engage@admissions.cornell.edu",
    coachStaff: [
      { name: "Adrian Durant", title: "Head Coach of Men's Track & Field", email: "akd72@cornell.edu" },
      { name: "Mike Henderson", title: "Assistant Coach", email: "mh2425@cornell.edu" },
      { name: "Kayla Evans", title: "Assistant Coach", email: "kayla.evans@cornell.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildBrownSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Brown University",
    level: "college",
    division: "ncaa_d1",
    city: "Providence",
    state: "RI",
    conference: "Ivy League",
    website: "https://brownbears.com/sports/mens-cross-country/roster",
    sourceOrganization: "Brown Bears Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "brown-track-xc",
    crossCountryFocus:
      "Official Brown cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Brown roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://brownbears.com/sports/mens-cross-country/roster",
      "https://brownbears.com/sports/womens-cross-country/roster",
      "https://brownbears.com/sports/mens-track-and-field/roster",
      "https://brownbears.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://brownbears.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admission.brown.edu/ask",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Collin Zeffer",
    coachContactEmailOverride: "collin_zeffer@brown.edu",
    admissionsContactEmailOverride: "admission@brown.edu",
    coachStaff: [
      { name: "Kenneth Hunt", title: "Alden-Rothenberg Men's and Women's Cross Country/Track & Field Coaching Chair", email: "kenneth_hunt@brown.edu" },
      { name: "Collin Zeffer", title: "Head Men's Cross Country Coach / Assistant Coach, Distance", email: "collin_zeffer@brown.edu" },
      { name: "John Kenworthy", title: "Head Women's Cross Country Coach / Assistant Coach, Distance", email: "john_kenworthy@brown.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildDartmouthSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Dartmouth College",
    level: "college",
    division: "ncaa_d1",
    city: "Hanover",
    state: "NH",
    conference: "Ivy League",
    website: "https://dartmouthsports.com/sports/mens-cross-country/roster",
    sourceOrganization: "Dartmouth College Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "dartmouth-track-xc",
    crossCountryFocus:
      "Official Dartmouth cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Dartmouth roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://dartmouthsports.com/sports/mens-cross-country/roster",
      "https://dartmouthsports.com/sports/womens-cross-country/roster",
      "https://dartmouthsports.com/sports/mens-track-and-field/roster",
      "https://dartmouthsports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://dartmouthsports.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admissions.dartmouth.edu/glossary-term/contact",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Mike Nelson",
    coachContactEmailOverride: "mike.nelson@dartmouth.edu",
    admissionsContactEmailOverride: "reply@dartmouth.edu",
    coachStaff: [
      { name: "Mike Nelson", title: "Director of Dartmouth Track & Field and Cross Country", email: "mike.nelson@dartmouth.edu" },
      { name: "Ben True", title: "Assistant Coach - Cross Country and Track and Field", email: "ben.true@dartmouth.edu" },
      { name: "Kristin Cupido", title: "Assistant Coach - Women's Cross Country & Distance", email: "Kristin.r.cupido@dartmouth.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildColumbiaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Columbia University",
    level: "college",
    division: "ncaa_d1",
    city: "New York",
    state: "NY",
    conference: "Ivy League",
    website: "https://gocolumbialions.com/sports/cross-country/roster",
    sourceOrganization: "Columbia University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "columbia-track-xc",
    crossCountryFocus:
      "Official Columbia cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Columbia roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gocolumbialions.com/sports/cross-country/roster",
      "https://gocolumbialions.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gocolumbialions.com/sports/cross-country/coaches",
    admissionsUrl: "https://undergrad.admissions.columbia.edu/contact",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple", "mid dis", "mid dis / dis"],
    coachContactNameOverride: "Daniel Ireland",
    coachContactEmailOverride: "dli2108@columbia.edu",
    admissionsContactEmailOverride: "ugrad-ask@columbia.edu",
    coachStaff: [
      { name: "Daniel Ireland", title: "Director of Cross Country/Track & Field", email: "dli2108@columbia.edu", phone: "212-854-3436" },
      { name: "Delaney Rasmussen", title: "Assistant Men's and Women's Cross Country and Track & Field Coach", email: "djr2202@columbia.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildPennSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Pennsylvania",
    level: "college",
    division: "ncaa_d1",
    city: "Philadelphia",
    state: "PA",
    conference: "Ivy League",
    website: "https://pennathletics.com/sports/mens-cross-country/roster",
    sourceOrganization: "University of Pennsylvania Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "penn-track-xc",
    crossCountryFocus:
      "Official Penn cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Penn roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://pennathletics.com/sports/mens-cross-country/roster",
      "https://pennathletics.com/sports/womens-cross-country/roster",
      "https://pennathletics.com/sports/mens-track-and-field/roster",
      "https://pennathletics.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://pennathletics.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://admissions.upenn.edu/visit-connect/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Steve Dolan",
    coachContactEmailOverride: "stdolan@upenn.edu",
    admissionsContactEmailOverride: "info@admissions.upenn.edu",
    coachStaff: [
      { name: "Steve Dolan", title: "Director of Track & Field and Cross Country", email: "stdolan@upenn.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildHarvardSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Harvard University",
    level: "college",
    division: "ncaa_d1",
    city: "Cambridge",
    state: "MA",
    conference: "Ivy League",
    website: "https://gocrimson.com/sports/cross-country/roster",
    sourceOrganization: "Harvard University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "harvard-track-xc",
    crossCountryFocus:
      "Official Harvard cross country and track roster import for Ivy League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Harvard roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gocrimson.com/sports/cross-country/roster",
      "https://gocrimson.com/sports/mens-track-and-field/roster"
    ],
    coachesUrl: "https://gocrimson.com/sports/cross-country/coaches/2021",
    admissionsUrl: "https://college.harvard.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jason Saretsky",
    coachContactEmailOverride: "trackandfieldxc@fas.harvard.edu",
    coachStaff: [
      { name: "Jason Saretsky", title: "The William W. 'Bill' McCurdy Director of Track and Field/Cross Country", email: "trackandfieldxc@fas.harvard.edu" },
      { name: "Alex Gibby", title: "Associate Head Coach - Women's and Men's Distance/Middle-Distance", email: "alex_gibby@fas.harvard.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUmassSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Massachusetts Amherst",
    level: "college",
    division: "ncaa_d1",
    city: "Amherst",
    state: "MA",
    conference: "Atlantic 10 Conference",
    website: "https://umassathletics.com/sports/mens-cross-country/roster",
    sourceOrganization: "University of Massachusetts Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "umass-track-xc",
    crossCountryFocus: "Official UMass cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official UMass roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://umassathletics.com/sports/mens-cross-country/roster",
      "https://umassathletics.com/sports/womens-cross-country/roster",
      "https://umassathletics.com/sports/mens-track-and-field/roster",
      "https://umassathletics.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://umassathletics.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://www.umass.edu/gateway/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Christine Engel",
    coachContactEmailOverride: "christineeng@umass.edu",
    admissionsContactEmailOverride: "admissions@umass.edu",
    coachStaff: [
      { name: "Tim Ritchie", title: "Men's Track and Field and Cross Country Head Coach", email: "tritchie@umass.edu" },
      { name: "Christine Engel", title: "Women's Cross Country and Track and Field Head Coach", email: "christineeng@umass.edu" },
      { name: "David Jackson", title: "Director of Track and Field and Cross Country / Women's Track & Field", email: "coach_jackson@admin.umass.edu" },
      { name: "Julie LaFreniere", title: "Associate Head Coach", email: "julie@admin.umass.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildDuquesneSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Duquesne University",
    level: "college",
    division: "ncaa_d1",
    city: "Pittsburgh",
    state: "PA",
    conference: "Atlantic 10 Conference",
    website: "https://goduquesne.com/sports/mens-cross-country/roster",
    sourceOrganization: "Duquesne University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "duquesne-track-xc",
    crossCountryFocus: "Official Duquesne cross country and track roster import for Atlantic 10 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Duquesne roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goduquesne.com/sports/mens-cross-country/roster",
      "https://goduquesne.com/sports/womens-cross-country/roster",
      "https://goduquesne.com/sports/mens-track-and-field/roster",
      "https://goduquesne.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goduquesne.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.duq.edu/academics/university-catalogs/2023-2024-catalog/undergraduate/about-duquesne/admissions.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jeff Gibson",
    coachContactEmailOverride: "gibsonj2@duq.edu",
    admissionsContactEmailOverride: "admissions@duq.edu",
    coachStaff: [
      { name: "Jeff Gibson", title: "Head Coach", email: "gibsonj2@duq.edu" },
      { name: "Jim Spisak", title: "Assistant Coach", email: "spisakj@duq.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildDePaulSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "DePaul University",
    level: "college",
    division: "ncaa_d1",
    city: "Chicago",
    state: "IL",
    conference: "Big East Conference",
    website: "https://depaulbluedemons.com/sports/cross-country",
    sourceOrganization: "DePaul University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "depaul-track-xc",
    crossCountryFocus: "Official DePaul cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official DePaul roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://depaulbluedemons.com/sports/cross-country/roster",
      "https://depaulbluedemons.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://depaulbluedemons.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.depaul.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Dave Dopek",
    coachContactEmailOverride: "ddopek@depaul.edu",
    admissionsContactEmailOverride: "admission@depaul.edu",
    coachStaff: [
      { name: "Dave Dopek", title: "Director of Cross Country/Track & Field", email: "ddopek@depaul.edu" },
      { name: "Geoff Wayton", title: "Head Cross Country Coach / Assistant Track & Field Coach", email: "gwayton@depaul.edu" },
      { name: "Derrick Peterson", title: "Associate Head Coach", email: "derrick.peterson@depaul.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCreightonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Creighton University",
    level: "college",
    division: "ncaa_d1",
    city: "Omaha",
    state: "NE",
    conference: "Big East Conference",
    website: "https://gocreighton.com/sports/mens-cross-country",
    sourceOrganization: "Creighton University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "creighton-track-xc",
    crossCountryFocus: "Official Creighton cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Creighton roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gocreighton.com/sports/mens-cross-country/roster",
      "https://gocreighton.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://gocreighton.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.creighton.edu/admissions/contact",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Chris Gannon",
    coachContactEmailOverride: "ChrisGannon@creighton.edu",
    admissionsContactEmailOverride: "admissions@creighton.edu",
    coachStaff: [
      { name: "Chris Gannon", title: "Head Coach", email: "ChrisGannon@creighton.edu" },
      { name: "Matthew Fayers", title: "Assistant Coach/Recruiting Coordinator", email: "MatthewFayers@creighton.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgetownSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Georgetown University",
    level: "college",
    division: "ncaa_d1",
    city: "Washington",
    state: "DC",
    conference: "Big East Conference",
    website: "https://guhoyas.com/sports/mens-track-and-field-xc",
    sourceOrganization: "Georgetown University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgetown-track-xc",
    crossCountryFocus: "Official Georgetown cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Georgetown roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://guhoyas.com/sports/mens-track-and-field-xc/roster",
      "https://guhoyas.com/sports/womens-track-and-field/roster"
    ],
    admissionsUrl: "https://www.georgetown.edu/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Alton McKenzie",
    coachContactEmailOverride: "aam83@georgetown.edu",
    admissionsContactEmailOverride: "guadmiss@georgetown.edu",
    coachStaff: [
      { name: "Alton McKenzie", title: "Director of Track & Field/Cross Country", email: "aam83@georgetown.edu" },
      { name: "Brandon Bonsey", title: "Head Men's Cross Country Coach / Assistant Coach for Track & Field", email: "bcb27@georgetown.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSetonHallSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Seton Hall University",
    level: "college",
    division: "ncaa_d1",
    city: "South Orange",
    state: "NJ",
    conference: "Big East Conference",
    website: "https://shupirates.com/sports/mens-cross-country",
    sourceOrganization: "Seton Hall University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "seton-hall-track-xc",
    crossCountryFocus: "Official Seton Hall cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Seton Hall roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://shupirates.com/sports/mens-cross-country/roster",
      "https://shupirates.com/sports/womens-cross-country/roster",
      "https://shupirates.com/sports/mens-track-and-field/roster",
      "https://shupirates.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://shupirates.com/sports/womens-cross-country/roster/coaches/jacob-simon/3851",
    admissionsUrl: "https://www.shu.edu/undergraduate-admissions/contact-us.html",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jacob Simon",
    coachContactEmailOverride: "jacob.simon@shu.edu",
    coachStaff: [
      { name: "Jacob Simon", title: "Head Coach", email: "jacob.simon@shu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildStJohnsSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "St. John's University (New York)",
    level: "college",
    division: "ncaa_d1",
    city: "Queens",
    state: "NY",
    conference: "Big East Conference",
    website: "https://redstormsports.com/sports/womens-track-and-field",
    sourceOrganization: "St. John's University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "st-johns-track-xc",
    crossCountryFocus: "Official St. John's cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official St. John's roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://redstormsports.com/sports/womens-cross-country/roster",
      "https://redstormsports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://redstormsports.com/staff-directory",
    admissionsUrl: "https://www.stjohns.edu/admission/connect-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple", "md", "md/d"],
    coachContactNameOverride: "Aliann Pompey",
    coachContactEmailOverride: "pompeya@stjohns.edu",
    admissionsContactEmailOverride: "admission@stjohns.edu",
    coachStaff: [
      { name: "Aliann Pompey", title: "Director of Track & Field/Cross Country", email: "pompeya@stjohns.edu" },
      { name: "Elliott Blount", title: "Cross Country Head Coach/Recruiting Coordinator", email: "blounte@stjohns.edu" },
      { name: "Lexia Robinson", title: "Assistant Coach", email: "robinsl2@stjohns.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMarquetteSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Marquette University",
    level: "college",
    division: "ncaa_d1",
    city: "Milwaukee",
    state: "WI",
    conference: "Big East Conference",
    website: "https://gomarquette.com/sports/cross-country",
    sourceOrganization: "Marquette University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "marquette-track-xc",
    crossCountryFocus: "Official Marquette cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Marquette roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gomarquette.com/sports/cross-country/roster",
      "https://gomarquette.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gomarquette.com/staff-directory/bert-rogers/228",
    admissionsUrl: "https://www.marquette.edu/explore/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Bert Rogers",
    coachContactEmailOverride: "bert.rogers@marquette.edu",
    admissionsContactEmailOverride: "admissions@marquette.edu",
    coachStaff: [
      { name: "Bert Rogers", title: "Director of Track & Field and Cross Country", email: "bert.rogers@marquette.edu" },
      { name: "Jack Hackett", title: "Associate Head Cross Country Coach / Assistant Track and Field Coach", email: "jack.hackett@marquette.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildXavierSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Xavier University",
    level: "college",
    division: "ncaa_d1",
    city: "Cincinnati",
    state: "OH",
    conference: "Big East Conference",
    website: "https://goxavier.com/sports/cross-country",
    sourceOrganization: "Xavier University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "xavier-track-xc",
    crossCountryFocus: "Official Xavier cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Xavier roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goxavier.com/sports/cross-country/roster",
      "https://goxavier.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goxavier.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.xavier.edu/undergraduate-admission/contact",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sam Burroughs",
    coachContactEmailOverride: "burroughss@xavier.edu",
    admissionsContactEmailOverride: "xuadmit@xavier.edu",
    coachStaff: [
      { name: "Sam Burroughs", title: "Head Coach / Cross Country", email: "burroughss@xavier.edu" },
      { name: "Lauren Etheridge", title: "Associate Head Coach / Cross Country", email: "etheridgel@xavier.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildProvidenceSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Providence College",
    level: "college",
    division: "ncaa_d1",
    city: "Providence",
    state: "RI",
    conference: "Big East Conference",
    website: "https://friars.com/sports/mens-cross-country",
    sourceOrganization: "Providence College Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "providence-track-xc",
    crossCountryFocus: "Official Providence cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Providence roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://friars.com/sports/mens-cross-country/roster",
      "https://friars.com/sports/womens-cross-country/roster",
      "https://friars.com/sports/mens-track-and-field/roster",
      "https://friars.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://friars.com/sports/mens-cross-country/roster/coaches/tim-brock/622",
    admissionsUrl: "https://admission.providence.edu/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Tim Brock",
    coachContactEmailOverride: "tbrock1@providence.edu",
    admissionsContactEmailOverride: "pcadmiss@providence.edu",
    coachStaff: [
      { name: "Tim Brock", title: "Director of Cross Country/Track and Field", email: "tbrock1@providence.edu" },
      { name: "Catarina Braz-Rocha", title: "Head Coach (Women's Cross Country / Track & Field)", email: "cbrazroc@providence.edu" },
      { name: "Sinead Delahunty Evans", title: "Head Coach (Women's Track & Field) / Assistant Coach", email: "sevans5@providence.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUConnSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Connecticut",
    level: "college",
    division: "ncaa_d1",
    city: "Storrs",
    state: "CT",
    conference: "Big East Conference",
    website: "https://uconnhuskies.com/sports/womens-cross-country",
    sourceOrganization: "University of Connecticut Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "uconn-track-xc",
    crossCountryFocus: "Official UConn cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official UConn roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uconnhuskies.com/sports/mens-cross-country/roster",
      "https://uconnhuskies.com/sports/womens-cross-country/roster",
      "https://uconnhuskies.com/sports/mens-track-and-field/roster",
      "https://uconnhuskies.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://uconnhuskies.com/sports/womens-cross-country/roster/coaches/beth-alfordsullivan/1348",
    admissionsUrl: "https://admissions.uconn.edu/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Beth Alford-Sullivan",
    coachContactEmailOverride: "elisabeth.alford-sullivan@uconn.edu",
    admissionsContactEmailOverride: "onestop@uconn.edu",
    coachStaff: [
      { name: "Beth Alford-Sullivan", title: "Director of Track & Field and Cross Country", email: "elisabeth.alford-sullivan@uconn.edu" },
      { name: "Connor Mahoney-Ashberry", title: "Assistant Coach / Distance", email: "connor.mahoney-ashberry@uconn.edu" },
      { name: "Austin Whitelaw", title: "Assistant Coach / Distance", email: "austin.whitelaw@uconn.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildVillanovaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Villanova University",
    level: "college",
    division: "ncaa_d1",
    city: "Villanova",
    state: "PA",
    conference: "Big East Conference",
    website: "https://villanova.com/sports/2024/10/11/villanova-track-field-and-cross-country",
    sourceOrganization: "Villanova University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "villanova-track-xc",
    crossCountryFocus: "Official Villanova cross country and track roster import for Big East distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Villanova roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://villanova.com/sports/mens-cross-country/roster",
      "https://villanova.com/sports/womens-cross-country/roster",
      "https://villanova.com/sports/mens-track-and-field/roster",
      "https://villanova.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://villanova.com/sports/2019/9/13/track-field-coaching-staff",
    admissionsUrl: "https://www.villanova.edu/university/undergraduate-admission/contact-admission.html",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "middle distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Marcus O'Sullivan",
    coachContactEmailOverride: "marcus.osullivan@villanova.edu",
    admissionsContactEmailOverride: "gotovu@villanova.edu",
    coachStaff: [
      { name: "Marcus O'Sullivan", title: "Head Coach: Men's Track & Field/Cross Country", email: "marcus.osullivan@villanova.edu" },
      { name: "Gina Procaccio", title: "Head Coach: Women's Track & Field/Cross Country", email: "gina.procaccio@villanova.edu" },
      { name: "Matt Valeriani", title: "Associate Head Coach For Men's Cross Country/Distance", email: "matthew.valeriani@villanova.edu" },
      { name: "Anna Gevirtz", title: "Assistant Coach: Women's Track & Field/Cross Country", email: "anna.gevirtz@villanova.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildWestVirginiaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "West Virginia University",
    level: "college",
    division: "ncaa_d1",
    city: "Morgantown",
    state: "WV",
    conference: "Big 12 Conference",
    website: "https://wvusports.com/sports/cross-country",
    sourceOrganization: "West Virginia University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "west-virginia-track-xc",
    crossCountryFocus:
      "Official West Virginia cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official West Virginia athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://wvusports.com/sports/cross-country/roster",
      "https://wvusports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://wvusports.com/staff-directory",
    admissionsUrl: "https://admissions.wvu.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sean Cleary",
    coachContactEmailOverride: "Sean.Cleary@mail.wvu.edu",
    admissionsContactEmailOverride: "wvuadmissions@mail.wvu.edu",
    coachStaff: [
      { name: "Sean Cleary", title: "Head Coach", email: "Sean.Cleary@mail.wvu.edu", phone: "(304) 293-9875" },
      { name: "Shelly-Ann Gallimore", title: "Associate Head Coach", email: "Shelly-Ann.Gallimore@mail.wvu.edu", phone: "(304) 293-9877" },
      { name: "Erin O'Reilly", title: "Assistant Coach", email: "Reilly@mail.wvu.edu", phone: "(304) 293-9876" },
      { name: "Clara Santucci", title: "Director of Operations", email: "Clara.Santucci@mail.wvu.edu", phone: "(304) 293-9875" }
    ],
    verificationStatus: "pending"
  };
}

export function buildAlabamaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "The University of Alabama",
    level: "college",
    division: "ncaa_d1",
    city: "Tuscaloosa",
    state: "AL",
    conference: "Southeastern Conference",
    website: "https://rolltide.com/sports/cross-country",
    sourceOrganization: "Alabama Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "alabama-track-xc",
    crossCountryFocus: "Official Alabama cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Alabama athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://rolltide.com/sports/cross-country/roster",
      "https://rolltide.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://rolltide.com/staff-directory",
    admissionsUrl: "https://admissions.ua.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Dan Waters",
    coachStaff: [
      { name: "Dan Waters", title: "Head Coach", phone: "205-963-5741" },
      { name: "Nick Stenuf", title: "Assistant Coach (Distance/Cross Country)", phone: "205-963-5830" },
      { name: "Derek Yush", title: "Assistant Coach (Throws)", phone: "205-963-5745" },
      { name: "Blaine Wiley", title: "Assistant Coach (Sprints/Hurdles)", phone: "205-963-5700" }
    ],
    verificationStatus: "pending"
  };
}

export function buildAuburnSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Auburn University",
    level: "college",
    division: "ncaa_d1",
    city: "Auburn",
    state: "AL",
    conference: "Southeastern Conference",
    website: "https://auburntigers.com/sports/xctrack",
    sourceOrganization: "Auburn Tigers (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "auburn-track-xc",
    crossCountryFocus: "Official Auburn cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Auburn roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://auburntigers.com/sports/xctrack/roster/season/2025-26"
    ],
    coachesUrl: "https://auburntigers.com/staff-directory/department/track-field-cross-country",
    admissionsUrl: "https://www.auburn.edu/admissions/connect.php",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Aaron Kindt",
    coachContactEmailOverride: "akindt@auburn.edu",
    admissionsContactEmailOverride: "admissions@auburn.edu",
    coachStaff: [
      { name: "Leroy Burrell", title: "Head Coach" },
      { name: "Ken Harnden", title: "Assistant Head Coach, Men's Sprints and Hurdles" },
      { name: "Lacena Golding-Clarke", title: "Assistant Coach, Women's Sprints and Hurdles" },
      { name: "Aaron Kindt", title: "Cross Country / Distance Coach", email: "akindt@auburn.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgiaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Georgia",
    level: "college",
    division: "ncaa_d1",
    city: "Athens",
    state: "GA",
    conference: "Southeastern Conference",
    website: "https://georgiadogs.com/sports/cross-country",
    sourceOrganization: "University of Georgia Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-track-xc",
    crossCountryFocus: "Official Georgia cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Georgia roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://georgiadogs.com/sports/cross-country/roster/2025",
      "https://georgiadogs.com/sports/track-and-field/roster/2026"
    ],
    coachesUrl: "https://georgiadogs.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.admissions.uga.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Adam Tribble",
    coachContactEmailOverride: "atribble@sports.uga.edu",
    admissionsContactEmailOverride: "apply@uga.edu",
    coachStaff: [
      { name: "Adam Tribble", title: "Head Cross Country Coach | Assistant Track & Field Coach", email: "atribble@sports.uga.edu" },
      { name: "Lauren Hirneisen", title: "Assistant Distance Coach", email: "laurenh@sports.uga.edu" },
      { name: "Caryl Smith Gilbert", title: "Director of Men’s and Women’s Track and Field", email: "UGATFXC@sports.uga.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildKentuckySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Kentucky",
    level: "college",
    division: "ncaa_d1",
    city: "Lexington",
    state: "KY",
    conference: "Southeastern Conference",
    website: "https://ukathletics.com/sports/track/",
    sourceOrganization: "UK Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "kentucky-track-xc",
    crossCountryFocus: "Official Kentucky cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Kentucky roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ukathletics.com/sports/cross/roster/",
      "https://ukathletics.com/sports/track/roster/"
    ],
    coachesUrl: "https://ukathletics.com/staff-directory/",
    admissionsUrl: "https://admission.uky.edu/contact-us",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Tito Medrano",
    coachContactEmailOverride: "tito.medrano@uky.edu",
    admissionsContactEmailOverride: "admissions@uky.edu",
    coachStaff: [
      { name: "Lonnie Greene", title: "Director of XC/Track & Field - Head Coach" },
      { name: "Tito Medrano", title: "Assistant Coach - Distance/XC", email: "tito.medrano@uky.edu" },
      { name: "Pristina Jones", title: "Director of Operations", email: "pristina.jones@uky.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSouthCarolinaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of South Carolina",
    level: "college",
    division: "ncaa_d1",
    city: "Columbia",
    state: "SC",
    conference: "Southeastern Conference",
    website: "https://gamecocksonline.com/sports/track/",
    sourceOrganization: "University of South Carolina Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-carolina-track-xc",
    crossCountryFocus: "Official South Carolina cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official South Carolina roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gamecocksonline.com/sports/wcross/roster/",
      "https://gamecocksonline.com/sports/track/roster/"
    ],
    coachesUrl: "https://gamecocksonline.com/staff-directory/gamecock-nil-803-777-7621/",
    admissionsUrl: "https://www.sc.edu/about/offices_and_divisions/undergraduate_admissions/connect_with_us/index.php",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Brock Moreaux",
    coachContactEmailOverride: "bmoreaux@mailbox.sc.edu",
    admissionsContactEmailOverride: "admissions-ugrad@sc.edu",
    coachStaff: [
      { name: "Tim Hall", title: "Head Coach", email: "TH82@mailbox.sc.edu" },
      { name: "Brock Moreaux", title: "Assistant Coach (Cross Country/Distance)", email: "bmoreaux@mailbox.sc.edu" },
      { name: "Chapin Stewart", title: "Assistant Coach (Distance/Internal Operations)" }
    ],
    verificationStatus: "pending"
  };
}

export function buildArkansasSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Arkansas",
    level: "college",
    division: "ncaa_d1",
    city: "Fayetteville",
    state: "AR",
    conference: "Southeastern Conference",
    website: "https://arkansasrazorbacks.com/sport/w-xc/",
    sourceOrganization: "Arkansas Razorbacks (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "arkansas-track-xc",
    crossCountryFocus: "Official Arkansas cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Arkansas roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://arkansasrazorbacks.com/sport/m-xc/roster/",
      "https://arkansasrazorbacks.com/sport/w-xc/roster/",
      "https://arkansasrazorbacks.com/sport/m-track/roster/",
      "https://arkansasrazorbacks.com/sport/w-track/roster/"
    ],
    coachesUrl: "https://arkansasrazorbacks.com/staff-directory/",
    admissionsUrl: "https://admissions.uark.edu/contact/admissions-counselor.php",
    includeTrackPositions: ["distance", "mid-distance", "mid distance", "distance/xc", "xc/distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Marc Burns",
    coachContactEmailOverride: "mb385@uark.edu",
    admissionsContactEmailOverride: "uofa@uark.edu",
    coachStaff: [
      { name: "Doug Case", title: "Head Coach", email: "dacase@uark.edu" },
      { name: "Chris Johnson", title: "Head Coach" },
      { name: "Marc Burns", title: "XC Head Coach | T&F Assistant Coach", email: "mb385@uark.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMississippiStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Mississippi State University",
    level: "college",
    division: "ncaa_d1",
    city: "Starkville",
    state: "MS",
    conference: "Southeastern Conference",
    website: "https://hailstate.com/sports/track-and-field",
    sourceOrganization: "Mississippi State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "mississippi-state-track-xc",
    crossCountryFocus: "Official Mississippi State cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Mississippi State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://hailstate.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://hailstate.com/sports/track-and-field/coaches",
    admissionsUrl: "https://www.admissions.msstate.edu/faq/contact-information",
    includeTrackPositions: ["dis", "distance", "mid d", "mid-distance", "mid distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Erinn Stenman-Fahey",
    coachContactEmailOverride: "erinnsf@athletics.msstate.edu",
    admissionsContactEmailOverride: "admit@msstate.edu",
    coachStaff: [
      { name: "Chris Woods", title: "Head Track & Field Coach", email: "cwoods@athletics.msstate.edu", phone: "662-325-4811" },
      { name: "Erinn Stenman-Fahey", title: "Assistant Coach/Cross Country & Track", email: "erinnsf@athletics.msstate.edu" },
      { name: "Aniecia Brewster", title: "Director of Track & Field Operations", email: "abrewster@athletics.msstate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOleMissSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Mississippi",
    level: "college",
    division: "ncaa_d1",
    city: "Oxford",
    state: "MS",
    conference: "Southeastern Conference",
    website: "https://olemisssports.com/sports/cross-country",
    sourceOrganization: "Ole Miss Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ole-miss-track-xc",
    crossCountryFocus: "Official Ole Miss cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Ole Miss roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://olemisssports.com/sports/cross-country/roster",
      "https://olemisssports.com/sports/track/roster"
    ],
    coachesUrl: "https://olemisssports.com/staff-directory",
    admissionsUrl: "https://test.olemiss.edu/admissions/",
    includeTrackPositions: ["distance", "mid-distance", "mid distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Adam Smith",
    coachContactEmailOverride: "ajsmit18@olemiss.edu",
    admissionsContactEmailOverride: "admissions@olemiss.edu",
    coachStaff: [
      { name: "Connie Price-Smith", title: "Head Coach", email: "cmprices@olemiss.edu", phone: "662-915-7538" },
      { name: "Adam Smith", title: "Associate Head Cross Country Coach / Assistant Track Coach - Distance", email: "ajsmit18@olemiss.edu", phone: "662-915-7538" },
      { name: "Ally Anusauskas", title: "Assistant Coach", email: "aaanusau@olemiss.edu", phone: "662-915-7538" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMissouriSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Missouri",
    level: "college",
    division: "ncaa_d1",
    city: "Columbia",
    state: "MO",
    conference: "Southeastern Conference",
    website: "https://mutigers.com/sports/cross-country/roster",
    sourceOrganization: "University of Missouri Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "missouri-track-xc",
    crossCountryFocus: "Official Missouri cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Missouri roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://mutigers.com/sports/cross-country/roster",
      "https://mutigers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://mutigers.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.missouri.edu/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Brett Halter",
    coachContactEmailOverride: "halterb@missouri.edu",
    admissionsContactEmailOverride: "AskMizzou@missouri.edu",
    coachStaff: [
      { name: "Brett Halter", title: "Head Coach", email: "halterb@missouri.edu" },
      { name: "Kyle Levermore", title: "Assistant Coach", email: "klevermore@missouri.edu" },
      { name: "Paige Duca", title: "Assistant Coach", email: "paigeduca@missouri.edu" },
      { name: "Tanner Anderson", title: "Assistant Coach", email: "tanneranderson@missouri.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOklahomaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Oklahoma",
    level: "college",
    division: "ncaa_d1",
    city: "Norman",
    state: "OK",
    conference: "Southeastern Conference",
    website: "https://soonersports.com/sports/cross-country/roster",
    sourceOrganization: "University of Oklahoma Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "oklahoma-track-xc",
    crossCountryFocus: "Official Oklahoma cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Oklahoma roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://soonersports.com/sports/cross-country/roster",
      "https://soonersports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://soonersports.com/sports/track-and-field/coaches",
    admissionsUrl: "https://www.ou.edu/admissions",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jay Weaver",
    coachContactEmailOverride: "weaverjc@ou.edu",
    admissionsContactEmailOverride: "admissions@ou.edu",
    coachStaff: [
      { name: "James Thomas", title: "Head Coach", email: "coach.thomas@ou.edu" },
      { name: "Jay Weaver", title: "Co-Head Cross Country Coach, Assistant Coach - Distance", email: "weaverjc@ou.edu" },
      { name: "Anna Bearss", title: "Co-Head Cross Country Coach, Assistant Coach - Distance", email: "anna.bearss@ou.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildVanderbiltSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Vanderbilt University",
    level: "college",
    division: "ncaa_d1",
    city: "Nashville",
    state: "TN",
    conference: "Southeastern Conference",
    website: "https://vucommodores.com/sports/wcross/",
    sourceOrganization: "Vanderbilt University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "vanderbilt-track-xc",
    crossCountryFocus: "Official Vanderbilt cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Vanderbilt roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://vucommodores.com/sports/mcross/roster/",
      "https://vucommodores.com/sports/wcross/roster/",
      "https://vucommodores.com/sports/wtrack/roster/"
    ],
    admissionsUrl: "https://admissions.vanderbilt.edu/contact/",
    includeTrackPositions: ["distance", "distance/xc", "xc/distance", "mid-distance", "mid distance", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Michael Porter",
    coachContactEmailOverride: "coach.porter@vanderbilt.edu",
    admissionsContactEmailOverride: "admissions@vanderbilt.edu",
    coachStaff: [
      { name: "Althea Thomas", title: "Director of Cross Country • Track and Field" },
      { name: "Chad Balyo", title: "Assistant Coach • Cross Country, Distance" },
      { name: "Lisa Morgan", title: "Assistant Coach • Cross Country, Distance" },
      { name: "Michael Porter", title: "Assistant Coach • Distance", email: "coach.porter@vanderbilt.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTennesseeSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Tennessee, Knoxville",
    level: "college",
    division: "ncaa_d1",
    city: "Knoxville",
    state: "TN",
    conference: "Southeastern Conference",
    website: "https://utsports.com/sports/cross-country",
    sourceOrganization: "University of Tennessee Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "tennessee-track-xc",
    crossCountryFocus: "Official Tennessee cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Tennessee athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://utsports.com/sports/cross-country/roster",
      "https://utsports.com/sports/track-field/roster"
    ],
    coachesUrl: "https://utsports.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.utk.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Justin Duncan",
    coachContactEmailOverride: "justin.duncan@utk.edu",
    coachStaff: [
      { name: "Justin Duncan", title: "Head Cross Country Coach", email: "justin.duncan@utk.edu" },
      { name: "Brian Biekert", title: "Assistant Coach (Distance)", email: "bbiekert@utk.edu" },
      { name: "Amy Rudolph", title: "Assistant Coach (Distance)", email: "arudol11@utk.edu" },
      { name: "Dylan Smith", title: "Director of Operations", email: "dsmit251@utk.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTexasAmSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Texas A&M University",
    level: "college",
    division: "ncaa_d1",
    city: "College Station",
    state: "TX",
    conference: "Southeastern Conference",
    website: "https://12thman.com/sports/cross-country",
    sourceOrganization: "Texas A&M Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-am-track-xc",
    crossCountryFocus: "Official Texas A&M cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Texas A&M athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://12thman.com/sports/cross-country/roster",
      "https://12thman.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://12thman.com/staff-directory",
    admissionsUrl: "https://admissions.tamu.edu/connect/contact-admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Pat Henry",
    coachStaff: [
      { name: "Pat Henry", title: "Head Coach" },
      { name: "Joe Sarra", title: "Assistant Coach/Director of Operations" },
      { name: "Paul Ereng", title: "Assistant Coach" },
      { name: "Julia Abell", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildFloridaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Florida",
    level: "college",
    division: "ncaa_d1",
    city: "Gainesville",
    state: "FL",
    conference: "Southeastern Conference",
    website: "https://floridagators.com/sports/cross-country",
    sourceOrganization: "Florida Gators (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "florida-track-xc",
    crossCountryFocus: "Official Florida cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Florida athletics roster and coaching pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://floridagators.com/sports/cross-country/roster",
      "https://floridagators.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://floridagators.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.ufl.edu/contacts",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Mike Holloway",
    coachContactEmailOverride: "mouseh@gators.ufl.edu",
    coachStaff: [
      { name: "Mike Holloway", title: "Head Coach - Track & Field, Cross Country", email: "mouseh@gators.ufl.edu" },
      { name: "Will Palmer", title: "Associate Head Coach - Cross Country", email: "WillP@gators.ufl.edu" },
      { name: "Cameron Ponder", title: "Assistant Coach", email: "CamP@gators.ufl.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLsuSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Louisiana State University",
    level: "college",
    division: "ncaa_d1",
    city: "Baton Rouge",
    state: "LA",
    conference: "Southeastern Conference",
    website: "https://lsusports.net/sports/xc/",
    sourceOrganization: "LSU Tigers (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "lsu-track-xc",
    crossCountryFocus: "Official LSU cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official LSU roster, coach, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://lsusports.net/sports/xc/roster/",
      "https://lsusports.net/sports/tf/roster/"
    ],
    coachesUrl: "https://lsusports.net/staff-directory/",
    admissionsUrl: "https://www.lsu.edu/admissions/connect/contact.php",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Houston Franks",
    coachContactEmailOverride: "rfranks1@lsu.edu",
    admissionsContactEmailOverride: "admissions@lsu.edu",
    coachStaff: [
      { name: "Dennis Shaver", title: "Head Coach", email: "shaver@lsu.edu", phone: "(225) 578-8627" },
      { name: "Houston Franks", title: "Cross Country Coach", email: "rfranks1@lsu.edu", phone: "(225) 578-8627" },
      { name: "Sylvia Russell", title: "Assistant Coach", email: "sylviarussell@lsu.edu" },
      { name: "Andy Ponce de Leon", title: "Director of Operations", email: "andypdl@lsu.edu", phone: "(225) 578-0454" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTexasSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "The University of Texas at Austin",
    level: "college",
    division: "ncaa_d1",
    city: "Austin",
    state: "TX",
    conference: "Southeastern Conference",
    website: "https://texaslonghorns.com/sports/cross-country",
    sourceOrganization: "Texas Longhorns (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-track-xc",
    crossCountryFocus: "Official Texas cross country and track roster import for SEC distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Texas roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://texassports.com/sports/cross-country/roster",
      "https://texassports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://texaslonghorns.com/sports/track-and-field/coaches/2024-25",
    admissionsUrl: "https://admissions.utexas.edu/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Edrick Floreal",
    coachContactEmailOverride: "edrick.floreal@athletics.utexas.edu",
    admissionsContactEmailOverride: "admissions@austin.utexas.edu",
    coachStaff: [
      { name: "Edrick Floreal", title: "Head Coach", email: "edrick.floreal@athletics.utexas.edu" },
      { name: "Greg Metcalf", title: "Assistant Coach (Men's Cross Country/Distance)" },
      { name: "Sarah Smith", title: "Assistant Coach (Women's Cross Country/Distance)", email: "sarah.haveman@athletics.utexas.edu", phone: "512-922-3421" },
      { name: "Kayla Parker", title: "Director of Operations", email: "Kayla.Parker@athletics.utexas.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTexasTechSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Texas Tech University",
    level: "college",
    division: "ncaa_d1",
    city: "Lubbock",
    state: "TX",
    conference: "Big 12 Conference",
    website: "https://texastech.com/sports/cross-country",
    sourceOrganization: "Texas Tech Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-tech-track-xc",
    crossCountryFocus: "Official Texas Tech cross country and track roster import for Big 12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Texas Tech athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://texastech.com/sports/cross-country/roster",
      "https://texastech.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://texastech.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.depts.ttu.edu/admissions/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Wes Kittley",
    coachContactEmailOverride: "wes.kittley@ttu.edu",
    admissionsContactEmailOverride: "admissions@ttu.edu",
    coachStaff: [
      { name: "Wes Kittley", title: "Director of Track & Field and Cross Country", email: "wes.kittley@ttu.edu" },
      { name: "Jonathan Murray", title: "Assistant Coach", email: "jonathan.murray@ttu.edu" },
      { name: "Amy Heard", title: "Assistant Coach", email: "amy.heard@ttu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildWisconsinSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Wisconsin-Madison",
    level: "college",
    division: "ncaa_d1",
    city: "Madison",
    state: "WI",
    conference: "Big Ten Conference",
    website: "https://uwbadgers.com/sports/mens-cross-country",
    sourceOrganization: "Wisconsin Badgers Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "wisconsin-track-xc",
    crossCountryFocus: "Official Wisconsin cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Wisconsin athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uwbadgers.com/sports/mens-cross-country/roster",
      "https://uwbadgers.com/sports/womens-cross-country/roster",
      "https://uwbadgers.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://uwbadgers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admissions.wisc.edu/contact/",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    admissionsContactEmailOverride: "onwisconsin@admissions.wisc.edu",
    verificationStatus: "pending"
  };
}

export function buildWashingtonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Washington",
    level: "college",
    division: "ncaa_d1",
    city: "Seattle",
    state: "WA",
    conference: "Big Ten Conference",
    website: "https://gohuskies.com/sports/cross-country",
    sourceOrganization: "University of Washington Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "washington-track-xc",
    crossCountryFocus: "Official Washington cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Washington athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gohuskies.com/sports/cross-country/roster",
      "https://gohuskies.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gohuskies.com/sports/cross-country/coaches",
    admissionsUrl: "https://admit.washington.edu/contact/",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Maurica Powell",
    coachContactEmailOverride: "maurica@uw.edu",
    coachStaff: [
      { name: "Maurica Powell", title: "Director of Cross Country and Track & Field", email: "maurica@uw.edu" },
      { name: "Andy Powell", title: "Head Coach", email: "acpowell@uw.edu" },
      { name: "Kelly Wieckowski", title: "Assistant Coach", email: "kwiatkow@uw.edu" },
      { name: "Stephanie Bork", title: "Assistant Coach", email: "stephbo@uw.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildHolyCrossSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "College of the Holy Cross",
    level: "college",
    division: "ncaa_d1",
    city: "Worcester",
    state: "MA",
    conference: "Patriot League",
    website: "https://goholycross.com/sports/mens-cross-country/roster",
    sourceOrganization: "Holy Cross Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "holy-cross-track-xc",
    crossCountryFocus:
      "Official Holy Cross cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Holy Cross roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goholycross.com/sports/mens-cross-country/roster",
      "https://goholycross.com/sports/womens-cross-country/roster",
      "https://goholycross.com/sports/mens-track-and-field/roster",
      "https://goholycross.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goholycross.com/sports/mens-cross-country/coaches?path=mxc",
    admissionsUrl: "https://www.holycross.edu/admissions-aid",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Stephanie Reilly",
    coachContactEmailOverride: "sreilly@holycross.edu",
    admissionsContactEmailOverride: "admissions@holycross.edu",
    coachStaff: [
      { name: "Stephanie Reilly", title: "Head Coach", email: "sreilly@holycross.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLafayetteSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Lafayette College",
    level: "college",
    division: "ncaa_d1",
    city: "Easton",
    state: "PA",
    conference: "Patriot League",
    website: "https://goleopards.com/sports/cross-country/roster",
    sourceOrganization: "Lafayette Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "lafayette-track-xc",
    crossCountryFocus:
      "Official Lafayette cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Lafayette roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goleopards.com/sports/cross-country/roster",
      "https://goleopards.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goleopards.com/sports/cross-country/roster/coaches",
    admissionsUrl: "https://admissions.lafayette.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Michele Curcio",
    coachContactEmailOverride: "curciomi@lafayette.edu",
    admissionsContactEmailOverride: "admissions@lafayette.edu",
    coachStaff: [
      { name: "Michele Curcio", title: "Head Coach", email: "curciomi@lafayette.edu" },
      { name: "Michael DuPaul", title: "Assistant Coach", email: "dupaulm@lafayette.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLehighSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Lehigh University",
    level: "college",
    division: "ncaa_d1",
    city: "Bethlehem",
    state: "PA",
    conference: "Patriot League",
    website: "https://lehighsports.com/sports/mens-cross-country/roster",
    sourceOrganization: "Lehigh Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "lehigh-track-xc",
    crossCountryFocus:
      "Official Lehigh cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Lehigh roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://lehighsports.com/sports/mens-cross-country/roster",
      "https://lehighsports.com/sports/womens-cross-country/roster",
      "https://lehighsports.com/sports/mens-track-and-field/roster",
      "https://lehighsports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://lehighsports.com/sports/cross-country/coaches",
    admissionsUrl: "https://www2.lehigh.edu/admissions/contact-admissions-counselors",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Todd Etters",
    coachContactEmailOverride: "tme2@lehigh.edu",
    admissionsContactEmailOverride: "admissions@lehigh.edu",
    coachStaff: [
      { name: "Todd Etters", title: "Men's Cross Country Head Coach", email: "tme2@lehigh.edu" },
      { name: "Liam Smith", title: "Assistant Coach", email: "lns205@lehigh.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLoyolaMarylandSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Loyola University Maryland",
    level: "college",
    division: "ncaa_d1",
    city: "Baltimore",
    state: "MD",
    conference: "Patriot League",
    website: "https://loyolagreyhounds.com/sports/cross-country/roster/2026",
    sourceOrganization: "Loyola University Maryland Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "loyola-maryland-track-xc",
    crossCountryFocus:
      "Official Loyola Maryland cross country and track roster import for Patriot League distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Loyola Maryland roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://loyolagreyhounds.com/sports/cross-country/roster/2026"
    ],
    coachesUrl: "https://loyolagreyhounds.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.loyola.edu/admission/undergraduate/connect-visit/counselors/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Amy Horst",
    coachContactEmailOverride: "alhorst@loyola.edu",
    admissionsContactEmailOverride: "admission@loyola.edu",
    coachStaff: [
      { name: "Amy Horst", title: "Director of Cross Country/Track & Field", email: "alhorst@loyola.edu" },
      { name: "Jordyn Pugh", title: "Assistant Coach", email: "jmpugh@loyola.edu" },
      { name: "Emma Gerhold", title: "Assistant Coach", email: "ejgerhold@loyola.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildAppStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Appalachian State University",
    level: "college",
    division: "ncaa_d1",
    city: "Boone",
    state: "NC",
    conference: "Sun Belt Conference",
    website: "https://appstatesports.com/sports/mens-cross-country/roster",
    sourceOrganization: "App State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "app-state-track-xc",
    crossCountryFocus:
      "Official App State cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official App State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://appstatesports.com/sports/mens-cross-country/roster",
      "https://appstatesports.com/sports/womens-cross-country/roster",
      "https://appstatesports.com/sports/mens-track-and-field/roster",
      "https://appstatesports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://appstatesports.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admissions.appstate.edu/connect",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    admissionsContactEmailOverride: "admissions@appstate.edu",
    coachStaff: [
      { name: "Damion McLean", title: "Director of Track & Field/Cross Country" },
      { name: "Brad Herbster", title: "Men's Distance Coach" },
      { name: "Annie Richards", title: "Women's Distance Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildArkansasStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Arkansas State University",
    level: "college",
    division: "ncaa_d1",
    city: "Jonesboro",
    state: "AR",
    conference: "Sun Belt Conference",
    website: "https://astateredwolves.com/sports/track-and-field/roster",
    sourceOrganization: "Arkansas State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "arkansas-state-track-xc",
    crossCountryFocus:
      "Official Arkansas State cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Arkansas State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://astateredwolves.com/sports/cross-country/roster",
      "https://astateredwolves.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://astateredwolves.com/sports/track-and-field/coaches",
    admissionsUrl: "https://www.astate.edu/info/admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    admissionsContactEmailOverride: "admissions@astate.edu",
    coachStaff: [
      { name: "Dr. Jim Patchell", title: "Director of Track & Field/Cross Country" },
      { name: "Matt Kraft", title: "Associate Head Coach", email: "mattkraft@astate.edu" },
      { name: "Matt Vining", title: "Assistant Coach", email: "mvining@astate.edu" },
      { name: "Jesse Duvall", title: "Assistant Coach", email: "jduvall@astate.edu" },
      { name: "Tyra Nabors", title: "Assistant Coach", email: "tnabors@astate.edu" },
      { name: "Nick Upchurch", title: "Assistant Coach", email: "nupchurch@astate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildCoastalCarolinaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Coastal Carolina University",
    level: "college",
    division: "ncaa_d1",
    city: "Conway",
    state: "SC",
    conference: "Sun Belt Conference",
    website: "https://goccusports.com/sports/track-and-field/roster",
    sourceOrganization: "Coastal Carolina Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "coastal-carolina-track-xc",
    crossCountryFocus:
      "Official Coastal Carolina cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Coastal Carolina roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goccusports.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goccusports.com/sports/track-and-field/roster/coaches",
    admissionsUrl: "https://www.coastal.edu/admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sandy Fowler",
    coachContactEmailOverride: "sfowler1@coastal.edu",
    coachStaff: [
      { name: "Sandy Fowler", title: "Director of Track & Field and Cross Country", email: "sfowler1@coastal.edu" },
      { name: "Karl Goodman", title: "Associate Head Coach Track & Field / Sprints & Hurdles", email: "kgoodman@coastal.edu" },
      { name: "Seandell Davis", title: "Assistant Track & Field Coach / Sprints & Hurdles", email: "sdavis16@coastal.edu" },
      { name: "Junior Cadet", title: "Assistant Coach Track & Field", email: "jcadet@coastal.edu" },
      { name: "Chris Ariail", title: "Track & Field/Cross Country Coach", email: "cariail@coastal.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgiaSouthernSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Georgia Southern University",
    level: "college",
    division: "ncaa_d1",
    city: "Statesboro",
    state: "GA",
    conference: "Sun Belt Conference",
    website: "https://gseagles.com/sports/cross-country/roster/2025-26",
    sourceOrganization: "Georgia Southern Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-southern-track-xc",
    crossCountryFocus:
      "Official Georgia Southern cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Georgia Southern roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gseagles.com/sports/cross-country/roster/2025-26",
      "https://gseagles.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://gseagles.com/sports/cross-country/coaches",
    admissionsUrl: "https://www.georgiasouthern.edu/admissions-aid/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "David Neville",
    coachContactEmailOverride: "davidneville@georgiasouthern.edu",
    admissionsContactEmailOverride: "admissions@georgiasouthern.edu",
    coachStaff: [
      { name: "David Neville", title: "Head Coach", email: "davidneville@georgiasouthern.edu" },
      { name: "James Isaac", title: "Associate Head Coach/Recruiting Coordinator", email: "jisaac@georgiasouthern.edu" },
      { name: "Timothy Susko", title: "Assistant Coach (Distance)", email: "tsusko@georgiasouthern.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTexasStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Texas State University",
    level: "college",
    division: "ncaa_d1",
    city: "San Marcos",
    state: "TX",
    conference: "Sun Belt Conference",
    website: "https://txst.com/sports/track-and-field/roster",
    sourceOrganization: "Texas State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "texas-state-track-xc",
    crossCountryFocus:
      "Official Texas State cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Texas State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://txst.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://txst.com/sports/track-and-field/roster/coaches",
    admissionsUrl: "https://www.admissions.txst.edu/contact.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "John Frazier",
    coachContactEmailOverride: "jfrazi13@txstate.edu",
    coachStaff: [
      { name: "John Frazier", title: "Director of Track and Field/Cross Country", email: "jfrazi13@txstate.edu" },
      { name: "Ray Williams", title: "Assistant Coach" },
      { name: "Aries Merritt", title: "Assistant Coach" },
      { name: "Thomas Barnes", title: "Director of Operations" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSouthAlabamaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of South Alabama",
    level: "college",
    division: "ncaa_d1",
    city: "Mobile",
    state: "AL",
    conference: "Sun Belt Conference",
    website: "https://usajaguars.com/sports/mens-track-and-field/roster",
    sourceOrganization: "South Alabama Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "south-alabama-track-xc",
    crossCountryFocus:
      "Official South Alabama cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official South Alabama roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://usajaguars.com/sports/mens-track-and-field/roster",
      "https://usajaguars.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://usajaguars.com/sports/mens-track-and-field/roster/coaches",
    admissionsUrl: "https://www.southalabama.edu/departments/admissions/contactus.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Paul Brueske",
    coachContactEmailOverride: "pbrueske@southalabama.edu",
    coachStaff: [
      { name: "Paul Brueske", title: "Head Coach / Throws", email: "pbrueske@southalabama.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSouthernMissSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "The University of Southern Mississippi",
    level: "college",
    division: "ncaa_d1",
    city: "Hattiesburg",
    state: "MS",
    conference: "Sun Belt Conference",
    website: "https://southernmiss.com/sports/track-and-field/roster",
    sourceOrganization: "Southern Miss Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "southern-miss-track-xc",
    crossCountryFocus:
      "Official Southern Miss cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Southern Miss roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://southernmiss.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://southernmiss.com/sports/track-and-field/roster/coaches",
    admissionsUrl: "https://www.usm.edu/admissions/contact.php",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Jon Stuart",
    coachContactEmailOverride: "jon.stuart@usm.edu",
    coachStaff: [
      { name: "Jon Stuart", title: "Track & Field/Cross Country Head Coach", email: "jon.stuart@usm.edu" },
      { name: "Aaron Kindt", title: "Assistant Coach/Head Cross Country Coach", email: "aaron.kindt@usm.edu" },
      { name: "Jamaal Barnes", title: "Assistant Coach", email: "Jamaal.Barnes@usm.edu" },
      { name: "Nick Gibson", title: "Head Cross Country/Assistant Track Coach", email: "nick.gibson@usm.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildTroySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Troy University",
    level: "college",
    division: "ncaa_d1",
    city: "Troy",
    state: "AL",
    conference: "Sun Belt Conference",
    website: "https://troytrojans.com/sports/track-and-field/roster",
    sourceOrganization: "Troy Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "troy-track-xc",
    crossCountryFocus:
      "Official Troy cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Troy roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://troytrojans.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://troytrojans.com/sports/track-and-field/roster/coaches",
    admissionsUrl: "https://www.troy.edu/admissions/undergraduate/admissions-counselors.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Marc Davis",
    coachContactEmailOverride: "mdavis@troy.edu",
    coachStaff: [
      { name: "Marc Davis", title: "Director of Track & Field/Cross Country", email: "mdavis@troy.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildGeorgiaStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Georgia State University",
    level: "college",
    division: "ncaa_d1",
    city: "Atlanta",
    state: "GA",
    conference: "Sun Belt Conference",
    website: "https://georgiastatesports.com/sports/womens-cross-country/roster",
    sourceOrganization: "Georgia State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "georgia-state-track-xc",
    crossCountryFocus:
      "Official Georgia State cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Georgia State roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://georgiastatesports.com/sports/womens-cross-country/roster",
      "https://georgiastatesports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://georgiastatesports.com/news/2025/9/30/womens-track-and-field-track-and-field-cross-country-announces-additions-to-coaching-staff.aspx",
    admissionsUrl: "https://admissions.gsu.edu/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Charnay Ryland",
    coachStaff: [
      { name: "Charnay Ryland", title: "Head Coach" },
      { name: "Victoria Gonzales", title: "Cross Country/Distance" },
      { name: "Lamont Life", title: "Sprints and Hurdles" },
      { name: "James Atwater", title: "Hurdles" }
    ],
    verificationStatus: "pending"
  };
}

export function buildJamesMadisonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "James Madison University",
    level: "college",
    division: "ncaa_d1",
    city: "Harrisonburg",
    state: "VA",
    conference: "Sun Belt Conference",
    website: "https://jmusports.com/sports/track-and-field/roster",
    sourceOrganization: "James Madison Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "james-madison-track-xc",
    crossCountryFocus:
      "Official James Madison cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official James Madison roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://jmusports.com/sports/track-and-field/roster",
      "https://jmusports.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://jmusports.com/sports/track-and-field/coaches/2023-24",
    admissionsUrl: "https://www.jmu.edu/admissions/contact/index.shtml",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "distance [cc]", "steeple"],
    coachContactNameOverride: "Pete McFadden",
    coachContactEmailOverride: "mcfaddas@jmu.edu",
    coachStaff: [
      { name: "Ta' Frias", title: "Director of Track and Field and Cross Country", email: "friastb@jmu.edu" },
      { name: "Pete McFadden", title: "Head Track & Field Coach/Recruiting Coordinator", email: "mcfaddas@jmu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildMarshallSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Marshall University",
    level: "college",
    division: "ncaa_d1",
    city: "Huntington",
    state: "WV",
    conference: "Sun Belt Conference",
    website: "https://herdzone.com/sports/track-and-field/roster",
    sourceOrganization: "Marshall Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "marshall-track-xc",
    crossCountryFocus:
      "Official Marshall cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Marshall roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://herdzone.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://herdzone.com/news/2023/8/14/track-and-field-marshall-track-field-finalizes-coaching-staff",
    admissionsUrl: "https://www.marshall.edu/admissions/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Keith Roberts",
    coachStaff: [
      { name: "Keith Roberts", title: "Head Coach" },
      { name: "Caleb Bowen", title: "Distance Coach", email: "Bowen130@marshall.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildLouisianaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Louisiana at Lafayette",
    level: "college",
    division: "ncaa_d1",
    city: "Lafayette",
    state: "LA",
    conference: "Sun Belt Conference",
    website: "https://ragincajuns.com/sports/track-and-field/roster",
    sourceOrganization: "Louisiana Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "louisiana-track-xc",
    crossCountryFocus:
      "Official Louisiana cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Louisiana roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ragincajuns.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://ragincajuns.com/sports/cross-country/roster/coaches/tommy-badon/1837",
    admissionsUrl: "https://admissions.louisiana.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "dis", "steeple"],
    coachContactNameOverride: "Tommy Badon",
    coachContactEmailOverride: "tbadon@louisiana.edu",
    coachStaff: [
      { name: "Tommy Badon", title: "Head Coach", email: "tbadon@louisiana.edu" },
      { name: "Lon Badeaux", title: "Head Coach", email: "lon.badeaux@louisiana.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUlmSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Louisiana Monroe",
    level: "college",
    division: "ncaa_d1",
    city: "Monroe",
    state: "LA",
    conference: "Sun Belt Conference",
    website: "https://ulmwarhawks.com/sports/track-and-field/roster",
    sourceOrganization: "ULM Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ulm-track-xc",
    crossCountryFocus:
      "Official ULM cross country and track roster import for Sun Belt distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official ULM roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ulmwarhawks.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://ulmwarhawks.com/sports/track-and-field/roster/coaches/j-d-malone/3819",
    admissionsUrl: "https://www.ulm.edu/admissions/contact.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "J.D. Malone",
    coachStaff: [
      { name: "J.D. Malone", title: "Head Coach" },
      { name: "Chris Manuele", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUAlbanySidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University at Albany",
    level: "college",
    division: "ncaa_d1",
    city: "Albany",
    state: "NY",
    conference: "America East Conference",
    website: "https://ualbanysports.com/sports/mens-cross-country/roster",
    sourceOrganization: "UAlbany Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ualbany-track-xc",
    crossCountryFocus:
      "Official UAlbany cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official UAlbany roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ualbanysports.com/sports/mens-cross-country/roster",
      "https://ualbanysports.com/sports/womens-cross-country/roster",
      "https://ualbanysports.com/sports/mens-track-and-field/roster",
      "https://ualbanysports.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://ualbanysports.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.albany.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildBinghamtonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Binghamton University",
    level: "college",
    division: "ncaa_d1",
    city: "Vestal",
    state: "NY",
    conference: "America East Conference",
    website: "https://bubearcats.com/sports/mens-cross-country/roster",
    sourceOrganization: "Binghamton Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "binghamton-track-xc",
    crossCountryFocus:
      "Official Binghamton cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Binghamton roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://bubearcats.com/sports/mens-cross-country/roster",
      "https://bubearcats.com/sports/womens-cross-country/roster",
      "https://bubearcats.com/sports/mens-track-and-field/roster",
      "https://bubearcats.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://bubearcats.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.binghamton.edu/admissions/contact/index.html",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildUnhSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of New Hampshire",
    level: "college",
    division: "ncaa_d1",
    city: "Durham",
    state: "NH",
    conference: "America East Conference",
    website: "https://unhwildcats.com/sports/mens-cross-country/roster",
    sourceOrganization: "UNH Wildcats Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "unh-track-xc",
    crossCountryFocus:
      "Official New Hampshire cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official New Hampshire roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://unhwildcats.com/sports/mens-cross-country/roster",
      "https://unhwildcats.com/sports/womens-cross-country/roster",
      "https://unhwildcats.com/sports/mens-track-and-field/roster",
      "https://unhwildcats.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://unhwildcats.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://admissions.unh.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildBryantSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Bryant University",
    level: "college",
    division: "ncaa_d1",
    city: "Smithfield",
    state: "RI",
    conference: "America East Conference",
    website: "https://bryantbulldogs.com/sports/cross-country/roster",
    sourceOrganization: "Bryant Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "bryant-track-xc",
    crossCountryFocus:
      "Official Bryant cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Bryant roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://bryantbulldogs.com/sports/cross-country/roster",
      "https://bryantbulldogs.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://bryantbulldogs.com/sports/cross-country/roster/coaches/mitchell-switzer/489",
    admissionsUrl: "https://admission.bryant.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildUmbcSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Maryland, Baltimore County",
    level: "college",
    division: "ncaa_d1",
    city: "Baltimore",
    state: "MD",
    conference: "America East Conference",
    website: "https://umbcretrievers.com/sports/mens-cross-country/roster",
    sourceOrganization: "UMBC Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "umbc-track-xc",
    crossCountryFocus:
      "Official UMBC cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official UMBC roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://umbcretrievers.com/sports/mens-cross-country/roster",
      "https://umbcretrievers.com/sports/womens-cross-country/roster",
      "https://umbcretrievers.com/sports/mens-track-and-field/roster",
      "https://umbcretrievers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://umbcretrievers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://undergraduate.umbc.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildVermontSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Vermont",
    level: "college",
    division: "ncaa_d1",
    city: "Burlington",
    state: "VT",
    conference: "America East Conference",
    website: "https://uvmathletics.com/sports/mens-cross-country/roster",
    sourceOrganization: "Vermont Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "vermont-track-xc",
    crossCountryFocus:
      "Official Vermont cross country roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Vermont roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uvmathletics.com/sports/mens-cross-country/roster",
      "https://uvmathletics.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://uvmathletics.com/sports/mens-cross-country/roster/coaches/matt-belfield/3115",
    admissionsUrl: "https://www.uvm.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildNjitSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "New Jersey Institute of Technology",
    level: "college",
    division: "ncaa_d1",
    city: "Newark",
    state: "NJ",
    conference: "America East Conference",
    website: "https://njithighlanders.com/sports/mens-cross-country/roster",
    sourceOrganization: "NJIT Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "njit-track-xc",
    crossCountryFocus:
      "Official NJIT cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official NJIT roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://njithighlanders.com/sports/mens-cross-country/roster",
      "https://njithighlanders.com/sports/womens-cross-country/roster",
      "https://njithighlanders.com/sports/mens-track-and-field/roster",
      "https://njithighlanders.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://njithighlanders.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.njit.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildMaineSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Maine",
    level: "college",
    division: "ncaa_d1",
    city: "Orono",
    state: "ME",
    conference: "America East Conference",
    website: "https://goblackbears.com/sports/mens-cross-country/roster",
    sourceOrganization: "Maine Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "maine-track-xc",
    crossCountryFocus:
      "Official Maine cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Maine roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goblackbears.com/sports/mens-cross-country/roster",
      "https://goblackbears.com/sports/womens-cross-country/roster",
      "https://goblackbears.com/sports/mens-track-and-field/roster",
      "https://goblackbears.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goblackbears.com/staff-directory/adam-ward/2341",
    admissionsUrl: "https://umaine.edu/admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildUmassLowellSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Massachusetts Lowell",
    level: "college",
    division: "ncaa_d1",
    city: "Lowell",
    state: "MA",
    conference: "America East Conference",
    website: "https://goriverhawks.com/sports/mens-track-and-field/roster/2025-26",
    sourceOrganization: "UMass Lowell Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "umass-lowell-track-xc",
    crossCountryFocus:
      "Official UMass Lowell cross country and track roster import for America East distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official UMass Lowell roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goriverhawks.com/sports/mens-track-and-field/roster/2025-26",
      "https://goriverhawks.com/sports/womens-track-and-field/roster/2025-26"
    ],
    coachesUrl: "https://goriverhawks.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://www.uml.edu/admissions/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildMaristSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Marist College",
    level: "college",
    division: "ncaa_d1",
    city: "Poughkeepsie",
    state: "NY",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://goredfoxes.com/sports/mens-cross-country/roster",
    sourceOrganization: "Marist Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "marist-track-xc",
    crossCountryFocus:
      "Official Marist cross country and track roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Marist roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goredfoxes.com/sports/mens-cross-country/roster",
      "https://goredfoxes.com/sports/womens-cross-country/roster",
      "https://goredfoxes.com/sports/mens-track-and-field/roster",
      "https://goredfoxes.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://goredfoxes.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.marist.edu/admission",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildRiderSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Rider University",
    level: "college",
    division: "ncaa_d1",
    city: "Lawrenceville",
    state: "NJ",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://gobroncs.com/sports/mens-cross-country/roster",
    sourceOrganization: "Rider Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "rider-track-xc",
    crossCountryFocus:
      "Official Rider cross country and track roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Rider roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gobroncs.com/sports/mens-cross-country/roster",
      "https://gobroncs.com/sports/womens-cross-country/roster",
      "https://gobroncs.com/sports/mens-track-and-field/roster",
      "https://gobroncs.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gobroncs.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.rider.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildQuinnipiacSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Quinnipiac University",
    level: "college",
    division: "ncaa_d1",
    city: "Hamden",
    state: "CT",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://gobobcats.com/sports/mens-cross-country/roster",
    sourceOrganization: "Quinnipiac Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "quinnipiac-track-xc",
    crossCountryFocus:
      "Official Quinnipiac cross country and track roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Quinnipiac roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gobobcats.com/sports/mens-cross-country/roster",
      "https://gobobcats.com/sports/womens-cross-country/roster",
      "https://gobobcats.com/sports/mens-track-and-field/roster",
      "https://gobobcats.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://gobobcats.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.qu.edu/admissions/undergraduate/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildSacredHeartSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Sacred Heart University",
    level: "college",
    division: "ncaa_d1",
    city: "Fairfield",
    state: "CT",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://sacredheartpioneers.com/sports/mens-cross-country/roster",
    sourceOrganization: "Sacred Heart Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "sacred-heart-track-xc",
    crossCountryFocus:
      "Official Sacred Heart cross country and track roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Sacred Heart roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://sacredheartpioneers.com/sports/mens-cross-country/roster",
      "https://sacredheartpioneers.com/sports/womens-cross-country/roster",
      "https://sacredheartpioneers.com/sports/mens-track-and-field/roster",
      "https://sacredheartpioneers.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://sacredheartpioneers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.sacredheart.edu/admissions--aid/undergraduate-admissions/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildFairfieldSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Fairfield University",
    level: "college",
    division: "ncaa_d1",
    city: "Fairfield",
    state: "CT",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://fairfieldstags.com/sports/mens-cross-country/roster",
    sourceOrganization: "Fairfield Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "fairfield-track-xc",
    crossCountryFocus:
      "Official Fairfield cross country roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Fairfield roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://fairfieldstags.com/sports/mens-cross-country/roster",
      "https://fairfieldstags.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://fairfieldstags.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://www.fairfield.edu/about/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildIonaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Iona University",
    level: "college",
    division: "ncaa_d1",
    city: "New Rochelle",
    state: "NY",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://ionagaels.com/sports/mens-track-and-field/roster",
    sourceOrganization: "Iona Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "iona-track-xc",
    crossCountryFocus:
      "Official Iona track and field roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Iona roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ionagaels.com/sports/mens-track-and-field/roster",
      "https://ionagaels.com/sports/womens-track-and-field/roster"
    ],
    coachesUrl: "https://ionagaels.com/sports/mens-track-and-field/coaches",
    admissionsUrl: "https://www.iona.edu/admissions",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildManhattanSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Manhattan University",
    level: "college",
    division: "ncaa_d1",
    city: "Riverdale",
    state: "NY",
    conference: "Metro Atlantic Athletic Conference",
    website: "https://gojaspers.com/sports/mens-cross-country/roster",
    sourceOrganization: "Manhattan Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "manhattan-track-xc",
    crossCountryFocus:
      "Official Manhattan cross country roster import for MAAC distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Manhattan roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gojaspers.com/sports/mens-cross-country/roster",
      "https://gojaspers.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://gojaspers.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://manhattan.edu/admissions/undergraduate/contact-admissions.php",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    verificationStatus: "pending"
  };
}

export function buildWashingtonStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Washington State University",
    level: "college",
    division: "ncaa_d1",
    city: "Pullman",
    state: "WA",
    conference: "Pac-12 Conference",
    website: "https://wsucougars.com/sports/cross-country",
    sourceOrganization: "Washington State University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "washington-state-track-xc",
    crossCountryFocus: "Official Washington State cross country and track roster import for Pac-12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Washington State athletics roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://wsucougars.com/sports/cross-country/roster",
      "https://wsucougars.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://wsucougars.com/sports/cross-country/coaches",
    admissionsUrl: "https://admission.wsu.edu/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Wayne Phipps",
    coachContactEmailOverride: "wayne.phipps@wsu.edu",
    admissionsContactEmailOverride: "future.coug@wsu.edu",
    coachStaff: [
      { name: "Wayne Phipps", title: "Director of Cross Country/Track & Field", email: "wayne.phipps@wsu.edu", phone: "509-335-0248" },
      { name: "Laura Harmon", title: "Head Coach Women's Cross Country/Assistant Coach M/W Track & Field", email: "laura.harmon@wsu.edu" },
      { name: "Cameron Dean", title: "Assistant Coach, Cross Country/Track & Field", email: "cameron.dean@wsu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOregonStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Oregon State University",
    level: "college",
    division: "ncaa_d1",
    city: "Corvallis",
    state: "OR",
    conference: "Pac-12 Conference",
    website: "https://osubeavers.com/sports/womens-cross-country",
    sourceOrganization: "Oregon State University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "oregon-state-track-xc",
    crossCountryFocus: "Official Oregon State women's cross country and track roster import for Pac-12 distance, middle-distance, steeple, and cross country progression.",
    cultureNote: "Imported from official Oregon State women's roster, coaching, and admissions sources. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://osubeavers.com/sports/womens-cross-country/roster",
      "https://osubeavers.com/sports/track-and-field/roster/2025"
    ],
    coachesUrl: "https://osubeavers.com/sports/womens-cross-country/coaches",
    admissionsUrl: "https://admissions.oregonstate.edu/contact-information",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Connor Griffin",
    coachContactEmailOverride: "connor.griffin@oregonstate.edu",
    admissionsContactEmailOverride: "osuadmit@oregonstate.edu",
    coachStaff: [
      { name: "Louie Quintana", title: "Head Coach Track and Field/Cross Country", email: "Louie.Quintana@oregonstate.edu" },
      { name: "Connor Griffin", title: "Assistant Coach (Cross Country/Distance)", email: "connor.griffin@oregonstate.edu" },
      { name: "Christine Eckstein", title: "Assistant Coach", email: "christine.eckstein@oregonstate.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOregonSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Oregon",
    level: "college",
    division: "ncaa_d1",
    city: "Eugene",
    state: "OR",
    conference: "Big Ten Conference",
    website: "https://goducks.com/sports/cross-country",
    sourceOrganization: "University of Oregon Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "oregon-track-xc",
    crossCountryFocus: "Official Oregon cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Oregon athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://goducks.com/sports/cross-country/roster",
      "https://goducks.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://goducks.com/sports/cross-country/coaches",
    admissionsUrl: "https://admissions.uoregon.edu/connect-us",
    includeTrackPositions: ["distance", "mid-distance", "middle distance", "steeple", "cross country"],
    coachContactNameOverride: "Shalane Flanagan",
    coachContactEmailOverride: "sflan@uoregon.edu",
    admissionsContactEmailOverride: "admissions@uoregon.edu",
    coachStaff: [
      { name: "Shalane Flanagan", title: "Head Coach", email: "sflan@uoregon.edu" },
      { name: "Chris Solinsky", title: "Associate Head Coach", email: "solinsky@uoregon.edu" },
      { name: "Oregon Distance", title: "Distance Program Contact", email: "oregondistance@uoregon.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUclaSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of California, Los Angeles",
    level: "college",
    division: "ncaa_d1",
    city: "Los Angeles",
    state: "CA",
    conference: "Big Ten Conference",
    website: "https://uclabruins.com/sports/cross-country",
    sourceOrganization: "UCLA Bruins Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ucla-track-xc",
    crossCountryFocus: "Official UCLA cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official UCLA athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://uclabruins.com/sports/cross-country/roster",
      "https://uclabruins.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://uclabruins.com/sports/cross-country/coaches",
    admissionsUrl: "https://admission.ucla.edu/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Andrew Ferris",
    coachContactEmailOverride: "aferris@athletics.ucla.edu",
    admissionsContactEmailOverride: "ucinfo@applyUCsupport.net",
    coachStaff: [
      { name: "Joanna Hayes", title: "The Sherie L. and Donald G. Morrison UCLA Director of Track & Field/Cross Country" },
      { name: "Andrew Ferris", title: "Assistant Coach", email: "aferris@athletics.ucla.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildUscSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "University of Southern California",
    level: "college",
    division: "ncaa_d1",
    city: "Los Angeles",
    state: "CA",
    conference: "Big Ten Conference",
    website: "https://usctrojans.com/sports/cross-country",
    sourceOrganization: "USC Trojans Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "usc-track-xc",
    crossCountryFocus: "Official USC cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official USC athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://usctrojans.com/sports/cross-country/roster",
      "https://usctrojans.com/sports/track-and-field/roster"
    ],
    coachesUrl: "https://usctrojans.com/sports/cross-country/coaches",
    admissionsUrl: "https://admission.usc.edu/contact/",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Brenda Martinez",
    coachContactEmailOverride: "brendam7@usc.edu",
    admissionsContactEmailOverride: "admlors@usc.edu",
    coachStaff: [
      { name: "Quincy Watts", title: "Director of Track & Field And Cross Country", email: "qwatts@usc.edu" },
      { name: "Brenda Martinez", title: "Assistant Coach for Distance and Cross Country", email: "brendam7@usc.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildOhioStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "The Ohio State University",
    level: "college",
    division: "ncaa_d1",
    city: "Columbus",
    state: "OH",
    conference: "Big Ten Conference",
    website: "https://ohiostatebuckeyes.com/sports/mens-cross-country",
    sourceOrganization: "Ohio State Buckeyes Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "ohio-state-track-xc",
    crossCountryFocus: "Official Ohio State cross country and track roster import for Big Ten distance, middle-distance, and cross country progression.",
    cultureNote: "Imported from official Ohio State athletics roster pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://ohiostatebuckeyes.com/sports/mens-cross-country/roster",
      "https://ohiostatebuckeyes.com/sports/womens-cross-country/roster",
      "https://ohiostatebuckeyes.com/sports/track-field/roster"
    ],
    coachesUrl: "https://ohiostatebuckeyes.com/sports/mens-cross-country/coaches",
    admissionsUrl: "https://undergrad.osu.edu/contact-us",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Sara Mason Vergote",
    coachContactEmailOverride: "masonvergote.2@osu.edu",
    admissionsContactEmailOverride: "askabuckeye@osu.edu",
    coachStaff: [
      { name: "Rosalind Joseph", title: "Director, Head Coach of Track & Field and Cross Country", email: "joseph.282@osu.edu" },
      { name: "Sara Mason Vergote", title: "Head Cross Country Coach/Assistant Track and Field Coach (Distance/Mid-Distance)", email: "masonvergote.2@osu.edu" },
      { name: "Eric Brill", title: "Assistant Coach - Track & Field & Cross Country", email: "brill.36@osu.edu" },
      { name: "Fred Barends", title: "Director of Operations", email: "barends.1@osu.edu", phone: "614-736-0320" }
    ],
    verificationStatus: "pending"
  };
}

export function buildPennStateSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Pennsylvania State University",
    level: "college",
    division: "ncaa_d1",
    city: "University Park",
    state: "PA",
    conference: "Big Ten Conference",
    website: "https://gopsusports.com/sports/cross-country",
    sourceOrganization: "Penn State Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "penn-state-track-xc",
    crossCountryFocus:
      "Official Penn State cross country and track roster import for Big Ten distance, middle-distance, steeple, and cross country progression.",
    cultureNote:
      "Imported from official Penn State athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://gopsusports.com/sports/cross-country/roster",
      "https://gopsusports.com/sports/track-field/roster"
    ],
    coachesUrl: "https://gopsusports.com/staff-directory",
    admissionsUrl: "https://www.psu.edu/admission/undergraduate/contact",
    includeTrackPositions: ["distance", "dist", "mid-distance", "middle distance", "mid-dist", "cross country", "xc", "steeple"],
    coachContactNameOverride: "Ryan Foster",
    coachContactEmailOverride: "rgf5028@psu.edu",
    admissionsContactEmailOverride: "admissions@psu.edu",
    coachStaff: [
      { name: "John Gondak", title: "Head Coach", email: "jeg33@psu.edu" },
      { name: "Ryan Foster", title: "Associate Head Coach - Middle Distance/Distance", email: "rgf5028@psu.edu" },
      { name: "Kara Foster", title: "Assistant Coach - Distance", email: "khm127@psu.edu" },
      { name: "Jenna Gearing", title: "Director of Operations", email: "jig5364@psu.edu" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSeattleSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Seattle University",
    level: "college",
    division: "ncaa_d1",
    city: "Seattle",
    state: "WA",
    conference: "West Coast Conference",
    website: "https://goseattleu.com",
    sourceOrganization: "Seattle University Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "seattle-track-xc",
    crossCountryFocus: "Official Seattle University cross country roster import for men's and women's distance progression.",
    cultureNote: "Imported from official Seattle University athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: ["https://goseattleu.com/sports/cross-country/roster"],
    coachContactNameOverride: "Jordana LeSavage",
    coachContactEmailOverride: "jlesavage@seattleu.edu",
    admissionsContactEmailOverride: "admissions@seattleu.edu",
    coachStaff: [
      { name: "Jordana LeSavage", title: "Head Coach", email: "jlesavage@seattleu.edu", phone: "(206) 220-5401" },
      { name: "Alex Jensen", title: "Assistant Coach" },
      { name: "Lance Mason", title: "Assistant Coach" },
      { name: "Karsten Kaufmann", title: "Assistant Coach" }
    ],
    verificationStatus: "pending"
  };
}

export function buildSantaClaraSidearmConfig(): SidearmTrackXcImportConfig {
  return {
    schoolName: "Santa Clara University",
    level: "college",
    division: "ncaa_d1",
    city: "Santa Clara",
    state: "CA",
    conference: "West Coast Conference",
    website: "https://santaclarabroncos.com",
    sourceOrganization: "Santa Clara Broncos Athletics (official public roster)",
    catalogSource: "official_sidearm",
    catalogSourceId: "santa-clara-track-xc",
    crossCountryFocus: "Official Santa Clara cross country and track roster import for men's and women's distance progression.",
    cultureNote: "Imported from official Santa Clara athletics roster and staff pages. Current athletes can claim their profile and add personal details.",
    rosterUrls: [
      "https://santaclarabroncos.com/sports/mens-cross-country/roster",
      "https://santaclarabroncos.com/sports/womens-cross-country/roster"
    ],
    coachesUrl: "https://santaclarabroncos.com/sports/mens-cross-country/coaches",
    coachContactNameOverride: "Felipe Montoro",
    coachContactEmailOverride: "mmontoro@scu.edu",
    admissionsContactEmailOverride: "admission@scu.edu",
    verificationStatus: "pending"
  };
}
