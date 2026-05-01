import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPersonNameAliases,
  buildPersonNameLookupKeys,
  buildProgramCanonicalKey,
  buildProgramSearchDocument,
  normalizeCatalogText
} from "./program-catalog.js";

test("normalizeCatalogText standardizes school and source labels", () => {
  assert.equal(normalizeCatalogText(" Pepperdine & Waves "), "pepperdine-and-waves");
  assert.equal(normalizeCatalogText("Aniol Borras Torramilans"), "aniol-borras-torramilans");
});

test("buildPersonNameAliases preserves and flips comma names", () => {
  assert.deepEqual(
    buildPersonNameAliases("Nilsen, Gordy"),
    ["Nilsen, Gordy", "Gordy Nilsen"]
  );
});

test("buildPersonNameAliases adds useful multi-part variants", () => {
  assert.deepEqual(buildPersonNameAliases("Aniol Borras Torramilans"), [
    "Aniol Borras Torramilans",
    "Aniol Torramilans",
    "Aniol Borras",
    "Aniol BorrasTorramilans",
    "Aniol Borras-Torramilans",
    "Aniol Torramilans-Borras"
  ]);
});

test("buildPersonNameAliases adds first-name nickname variants", () => {
  assert.deepEqual(
    buildPersonNameAliases("Issy Goldstein", "Joe O'Brien"),
    [
      "Issy Goldstein",
      "Isabelle Goldstein",
      "Izzy Goldstein",
      "Joe O'Brien",
      "Joseph O'Brien",
      "Joey O'Brien"
    ]
  );
});

test("buildPersonNameAliases adds Katelyn and Katie variants", () => {
  assert.deepEqual(
    buildPersonNameAliases("Katelyn Watkins"),
    ["Katelyn Watkins", "Kaitlyn Watkins", "Katelin Watkins", "Katie Watkins", "Kate Watkins"]
  );
});

test("buildPersonNameAliases adds Evangeline and Evie variants", () => {
  assert.deepEqual(buildPersonNameAliases("Evangeline Marheineke"), [
    "Evangeline Marheineke",
    "Evie Marheineke",
    "Eva Marheineke"
  ]);
});

test("buildPersonNameAliases adds Lillian and Lilly variants", () => {
  assert.deepEqual(buildPersonNameAliases("Lillian Eckels"), [
    "Lillian Eckels",
    "Lilly Eckels",
    "Lily Eckels"
  ]);
});

test("buildPersonNameAliases adds Bella and Isabella variants", () => {
  assert.deepEqual(buildPersonNameAliases("Bella Turner"), ["Bella Turner", "Isabella Turner"]);
});

test("buildPersonNameAliases adds hyphenated first-name variants", () => {
  assert.deepEqual(
    buildPersonNameAliases("Sini-Sofia Rajaniemi"),
    ["Sini-Sofia Rajaniemi", "Sini-Sophia Rajaniemi"]
  );
});

test("buildPersonNameAliases adds broader nickname variants", () => {
  assert.deepEqual(
    buildPersonNameAliases(
      "Lizzee Winkler",
      "Gabe Falting",
      "Addison Laughlin",
      "Aubrey Zuberi",
      "Nati Enright",
      "Abigail Bossdorf",
      "Michael Dorunda"
    ),
    [
      "Lizzee Winkler",
      "Elizabeth Winkler",
      "Liz Winkler",
      "Lizzy Winkler",
      "Lizzie Winkler",
      "Beth Winkler",
      "Betsy Winkler",
      "Eliza Winkler",
      "Gabe Falting",
      "Gabriel Falting",
      "Addison Laughlin",
      "Addy Laughlin",
      "Aubrey Zuberi",
      "Aubry Zuberi",
      "Nati Enright",
      "Natnael Enright",
      "Abigail Bossdorf",
      "Abby Bossdorf",
      "Abbey Bossdorf",
      "Abbie Bossdorf",
      "Michael Dorunda",
      "Mike Dorunda",
      "Mikey Dorunda"
    ]
  );
});

test("buildPersonNameAliases adds collapsed multi-part surname variants", () => {
  assert.deepEqual(buildPersonNameAliases("Emmi Von Scherr"), [
    "Emmi Von Scherr",
    "Emmi Scherr",
    "Emmi Von",
    "Emmi VonScherr",
    "Emmi Von-Scherr",
    "Emmi Scherr-Von"
  ]);
});

test("buildPersonNameAliases adds reordered hyphenated surname variants", () => {
  assert.deepEqual(buildPersonNameAliases("Alessandro Tullo Alvarez"), [
    "Alessandro Tullo Alvarez",
    "Alessandro Alvarez",
    "Alessandro Tullo",
    "Alessandro TulloAlvarez",
    "Alessandro Tullo-Alvarez",
    "Alessandro Alvarez-Tullo"
  ]);
});

test("buildPersonNameLookupKeys deduplicates name variants", () => {
  assert.deepEqual(
    buildPersonNameLookupKeys("Nilsen, Gordy", "Gordy Nilsen"),
    ["nilsen-gordy", "gordy-nilsen"]
  );
});

test("buildProgramCanonicalKey is stable for school identity", () => {
  assert.equal(
    buildProgramCanonicalKey({
      schoolName: "Pepperdine University",
      level: "college",
      division: "ncaa_d1",
      state: "CA"
    }),
    "pepperdine-university:college:ncaa-d1:ca"
  );
});

test("buildProgramSearchDocument includes coach staff and standards text", () => {
  const document = buildProgramSearchDocument({
    schoolName: "Pepperdine University",
    city: "Malibu",
    state: "CA",
    conference: "WCC",
    crossCountryFocus: "Distance program",
    cultureNote: "Training by the ocean",
    coachContactName: "Lauren Floris",
    coachStaff: [{ name: "Victor Pataky", title: "Assistant Coach" }],
    sourceOrganization: "Pepperdine Waves Athletics",
    standards: [{ eventName: "5K", mark: "15:10" }]
  });

  assert.match(document, /Pepperdine University/);
  assert.match(document, /Victor Pataky Assistant Coach/);
  assert.match(document, /5K 15:10/);
});
