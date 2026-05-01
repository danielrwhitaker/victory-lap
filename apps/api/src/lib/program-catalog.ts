export function normalizeCatalogText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

  const FIRST_NAME_EQUIVALENTS: string[][] = [
    ["alexander", "alex"],
    ["alexandria", "alex", "lexi", "lexie"],
    ["addison", "addy"],
    ["abigail", "abby", "abbey", "abbie"],
    ["aubrey", "aubry"],
  ["elizabeth", "liz", "lizzy", "lizzie", "lizzee", "beth", "betsy", "eliza"],
  ["gabriel", "gabe"],
  ["gabriella", "gabi", "gabby"],
  ["isabella", "bella"],
  ["isabelle", "issy", "izzy"],
  ["evangeline", "evie", "eva"],
  ["jacob", "jake"],
  ["jacqueline", "jackie"],
  ["joseph", "joe", "joey"],
  ["joshua", "josh"],
  ["katelyn", "kaitlyn", "katelin", "katie", "kate"],
    ["lillian", "lilly", "lily"],
    ["madeline", "madelyn", "maddie", "maddy"],
    ["matthew", "matt"],
    ["michael", "mike", "mikey"],
    ["nathaniel", "nathan", "nate"],
  ["natnael", "nati"],
  ["nicholas", "nick"],
  ["patrick", "pat"],
  ["samuel", "sam"],
  ["sofia", "sophia"],
  ["theodore", "theo", "ted"],
  ["william", "will", "bill", "billy"]
];

function buildFirstNameVariants(value: string): string[] {
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const variants = new Set([normalized]);
  for (const group of FIRST_NAME_EQUIVALENTS) {
    if (group.includes(normalized)) {
      for (const variant of group) {
        variants.add(variant);
      }
    }
  }

  if (normalized.includes("-")) {
    const tokens = normalized.split("-");
    tokens.forEach((token, tokenIndex) => {
      for (const group of FIRST_NAME_EQUIVALENTS) {
        if (!group.includes(token)) {
          continue;
        }

        for (const variant of group) {
          const expandedTokens = [...tokens];
          expandedTokens[tokenIndex] = variant;
          variants.add(expandedTokens.join("-"));
        }
      }
    });
  }

  return [...variants];
}

function applyTokenCasing(template: string, value: string): string {
  if (!template) {
    return value;
  }

  if (template === template.toUpperCase()) {
    return value.toUpperCase();
  }

  if (template[0] === template[0].toUpperCase()) {
    return value
      .split("-")
      .map((token) => (token ? `${token[0].toUpperCase()}${token.slice(1)}` : token))
      .join("-");
  }

  return value;
}

export function buildPersonNameAliases(...values: Array<string | undefined | null>): string[] {
  const aliases = new Set<string>();

  const addAlias = (value: string): void => {
    const cleaned = value.replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
    if (!cleaned) {
      return;
    }
    aliases.add(cleaned);

    if (cleaned.includes(",")) {
      const [lastName, ...rest] = cleaned.split(",");
      const flipped = `${rest.join(" ").trim()} ${lastName.trim()}`.replace(/\s+/g, " ").trim();
      if (flipped) {
        aliases.add(flipped);
      }
    }

    const tokens = cleaned
      .replace(/,/g, " ")
      .split(/\s+/)
      .map((token) => token.trim())
      .filter(Boolean);

    if (tokens.length >= 2) {
      const [firstToken, ...restTokens] = tokens;
      const remainder = restTokens.join(" ");
      for (const firstNameVariant of buildFirstNameVariants(firstToken)) {
        if (firstNameVariant.toLowerCase() !== firstToken.toLowerCase()) {
          aliases.add(`${applyTokenCasing(firstToken, firstNameVariant)} ${remainder}`.replace(/\s+/g, " ").trim());
        }
      }
    }

      if (tokens.length > 2) {
        const [firstToken, ...restTokens] = tokens;
        const lastToken = restTokens[restTokens.length - 1];
        aliases.add(`${firstToken} ${lastToken}`);

        for (const token of restTokens.slice(0, -1)) {
          aliases.add(`${firstToken} ${token}`);
        }

        aliases.add(`${firstToken} ${restTokens.join("")}`);

        if (restTokens.length === 2) {
          aliases.add(`${firstToken} ${restTokens[0]}-${restTokens[1]}`);
          aliases.add(`${firstToken} ${restTokens[1]}-${restTokens[0]}`);
        }
      }
  };

  for (const value of values) {
    if (!value) {
      continue;
    }

    addAlias(value);
  }

  return [...aliases];
}

export function buildPersonNameLookupKeys(...values: Array<string | undefined | null>): string[] {
  const keys = new Set<string>();

  for (const alias of buildPersonNameAliases(...values)) {
    const normalized = normalizeCatalogText(alias);
    if (normalized) {
      keys.add(normalized);
    }
  }

  return [...keys];
}

export function buildProgramCanonicalKey(input: {
  schoolName: string;
  level: "college" | "pro";
  division: "ncaa_d1" | "ncaa_d2" | "ncaa_d3" | "naia" | "njcaa" | "pro";
  state: string;
}): string {
  return [
    normalizeCatalogText(input.schoolName),
    normalizeCatalogText(input.level),
    normalizeCatalogText(input.division),
    normalizeCatalogText(input.state)
  ].join(":");
}

export function buildProgramSearchDocument(input: {
  schoolName: string;
  city: string;
  state: string;
  conference: string;
  crossCountryFocus: string;
  cultureNote: string;
  coachContactName?: string;
  coachStaff?: Array<{ name: string; title?: string }>;
  sourceOrganization?: string;
  standards?: Array<{ eventName: string; mark: string }>;
}): string {
  const standardsText = (input.standards ?? [])
    .map((standard) => `${standard.eventName} ${standard.mark}`)
    .join(" ");
  const coachStaffText = (input.coachStaff ?? []).map((coach) => [coach.name, coach.title].filter(Boolean).join(" ")).join(" ");

  return [
    input.schoolName,
    input.city,
    input.state,
    input.conference,
    input.crossCountryFocus,
    input.cultureNote,
    input.coachContactName ?? "",
    coachStaffText,
    input.sourceOrganization ?? "",
    standardsText
  ]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
