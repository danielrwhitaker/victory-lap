import test from "node:test";
import assert from "node:assert/strict";
import { importPublicResultsPayload } from "./program-results-import-service.js";
import { prisma } from "../db/client.js";

test("importPublicResultsPayload uses loose roster matching and deletes stale results-only profiles", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const deleteCalls: any[] = [];
  let upsertCalled = false;

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-1",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-roster-1",
      displayName: "Ben Reynolds",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Ben Reynolds"],
      externalIdentities: []
    },
    {
      id: "member-results-1",
      displayName: "BENJAMIN REYNOLDS",
      objectiveSummary: "Official results import | Results-only athlete not matched to the current official roster.",
      nameAliases: ["BENJAMIN REYNOLDS"],
      externalIdentities: [
        {
          sourceType: "official_results",
          sourceId: "athlete-123",
          sourceUrl: "https://tf.tfrrs.org/athletes/athlete-123"
        }
      ]
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          upsertCalled = true;
          return {};
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async (args: any) => {
          deleteCalls.push(args);
          return { count: 1 };
        }
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Virginia Polytechnic Institute and State University",
      level: "college",
      division: "ncaa_d1",
      state: "VA",
      catalogSource: "official_sidearm",
      catalogSourceId: "virginia-tech-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          sourceAthleteId: "athlete-123",
          athleteUrl: "https://tf.tfrrs.org/athletes/athlete-123",
          displayName: "BENJAMIN REYNOLDS",
          marks: [{ eventName: "5K XC", mark: "14:12.00" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 1);
    assert.equal(summary.createdMembers, 0);
    assert.equal(upsertCalled, false);
    assert.equal(updateCalls[0]?.where.id, "member-roster-1");
    assert.deepEqual(deleteCalls[0], {
      where: {
        programId: "program-1",
        claimedByUserId: null,
        objectiveSummary: {
          startsWith: "Official results import"
        },
        marks: {
          none: {}
        }
      }
    });
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload prefers an exact normalized roster alias match before loose nickname matching", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const markUpdateCalls: any[] = [];
  const identityUpdateCalls: any[] = [];
  const deletedProfileIds: string[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-exact-1",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-lexi",
      displayName: "Lexi Tepper",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Lexi Tepper", "Alexis Tepper"],
      externalIdentities: []
    },
    {
      id: "member-alex",
      displayName: "Alex Tepper",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["Alex Tepper", "Alexander Tepper"],
      externalIdentities: []
    },
    {
      id: "member-results",
      displayName: "ALEXIS TEPPER",
      objectiveSummary: "Official results import | Athlete matched from public results.",
      nameAliases: ["ALEXIS TEPPER"],
      externalIdentities: [
        {
          sourceType: "official_results",
          sourceId: "athlete-exact-1",
          sourceUrl: "https://tf.tfrrs.org/athletes/athlete-exact-1"
        }
      ]
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length }),
        updateMany: async (args: any) => {
          markUpdateCalls.push(args);
          return { count: 1 };
        }
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for exact alias match test");
        },
        findMany: async () => [
          {
            id: "member-lexi",
            displayName: "Lexi Tepper",
            objectiveSummary: "Official roster import | Senior",
            nameAliases: ["Lexi Tepper", "Alexis Tepper"]
          },
          {
            id: "member-alex",
            displayName: "Alex Tepper",
            objectiveSummary: "Official roster import | Junior",
            nameAliases: ["Alex Tepper", "Alexander Tepper"]
          },
          {
            id: "member-results",
            displayName: "ALEXIS TEPPER",
            objectiveSummary: "Official results import | Athlete matched from public results.",
            nameAliases: ["ALEXIS TEPPER"]
          }
        ],
        updateMany: async () => ({ count: 0 }),
        delete: async ({ where }: any) => {
          deletedProfileIds.push(where.id);
          return {};
        },
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async (args: any) => {
          identityUpdateCalls.push(args);
          return { count: 1 };
        }
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "University of Maryland, Baltimore County",
      level: "college",
      division: "ncaa_d1",
      state: "MD",
      catalogSource: "official_sidearm",
      catalogSourceId: "umbc-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          sourceAthleteId: "athlete-exact-1",
          athleteUrl: "https://tf.tfrrs.org/athletes/athlete-exact-1",
          displayName: "ALEXIS TEPPER",
          marks: [{ eventName: "5000m", mark: "17:01.22" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 1);
    assert.equal(summary.createdMembers, 0);
    assert.equal(updateCalls[0]?.where.id, "member-lexi");
    assert.deepEqual(markUpdateCalls, [
      {
        where: { memberProfileId: "member-results", sourceType: "official_results" },
        data: { memberProfileId: "member-lexi" }
      }
    ]);
    assert.deepEqual(identityUpdateCalls, [
      {
        where: { memberProfileId: "member-results", sourceType: "official_results" },
        data: { memberProfileId: "member-lexi" }
      }
    ]);
    assert.deepEqual(deletedProfileIds, ["member-results"]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload matches common nicknames and skips unmatched middle-distance-only results on roster-backed programs", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const upsertCalls: any[] = [];
  const createdMarkCounts: number[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-2",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-jake",
      displayName: "Jake Serra",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Jake Serra"],
      externalIdentities: []
    },
    {
      id: "member-maddie",
      displayName: "Maddie Dinneen",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["Maddie Dinneen"],
      externalIdentities: []
    },
    {
      id: "member-daniel-results",
      displayName: "DANIEL KIDD",
      objectiveSummary: "Official results import | Results-only athlete not matched to the current official roster.",
      nameAliases: ["DANIEL KIDD"],
      externalIdentities: [
        {
          sourceType: "official_results",
          sourceId: "athlete-600",
          sourceUrl: "https://tf.tfrrs.org/athletes/athlete-600"
        }
      ]
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => {
          createdMarkCounts.push(data.length);
          return { count: data.length };
        }
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async (args: any) => {
          upsertCalls.push(args);
          return {};
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Clemson University",
      level: "college",
      division: "ncaa_d1",
      state: "SC",
      catalogSource: "official_sidearm",
      catalogSourceId: "clemson-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "JACOB SERRA",
          marks: [{ eventName: "8K XC", mark: "24:11.2" }]
        },
        {
          displayName: "MADELYN DINNEEN",
          marks: [{ eventName: "5000m", mark: "16:42.11" }]
        },
        {
          displayName: "DANIEL KIDD",
          sourceAthleteId: "athlete-600",
          athleteUrl: "https://tf.tfrrs.org/athletes/athlete-600",
          marks: [{ eventName: "600m", mark: "1:19.44" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 2);
    assert.equal(summary.createdMembers, 0);
    assert.deepEqual(
      updateCalls.map((call) => call.where.id).sort(),
      ["member-jake", "member-maddie"]
    );
    assert.equal(upsertCalls.length, 0);
    assert.deepEqual(createdMarkCounts, [1, 1]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload matches roster aliases like Issy and Joe", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-3",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-issy",
      displayName: "Issy Goldstein",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["Issy Goldstein"],
      externalIdentities: []
    },
    {
      id: "member-joe",
      displayName: "Joe O'Brien",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Joe O'Brien"],
      externalIdentities: []
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for alias match test");
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Wake Forest University",
      level: "college",
      division: "ncaa_d1",
      state: "NC",
      catalogSource: "official_sidearm",
      catalogSourceId: "wake-forest-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "ISABELLE GOLDSTEIN",
          marks: [{ eventName: "5K XC", mark: "17:02.11" }]
        },
        {
          displayName: "JOSEPH O'BRIEN",
          marks: [{ eventName: "8K XC", mark: "23:55.22" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 2);
    assert.equal(summary.createdMembers, 0);
    assert.deepEqual(
      updateCalls.map((call) => call.where.id).sort(),
      ["member-issy", "member-joe"]
    );
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload matches hyphenated first-name variants like Sofia and Sophia", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-bc-1",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-sini",
      displayName: "Sini-Sophia Rajaniemi",
      objectiveSummary: "Official roster import | Sophomore",
      nameAliases: ["Sini-Sophia Rajaniemi"],
      externalIdentities: []
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for hyphenated variant test");
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Boston College",
      level: "college",
      division: "ncaa_d1",
      state: "MA",
      catalogSource: "official_sidearm",
      catalogSourceId: "boston-college-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "SINI-SOFIA RAJANIEMI",
          marks: [{ eventName: "5K XC", mark: "17:47.2" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 1);
    assert.equal(summary.createdMembers, 0);
    assert.equal(updateCalls[0]?.where.id, "member-sini");
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload merges stale results-only aliases into a unique roster match", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const markUpdateCalls: any[] = [];
  const identityUpdateCalls: any[] = [];
  const deletedProfileIds: string[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-4",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-issy",
      displayName: "Issy Goldstein",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Issy Goldstein"],
      externalIdentities: []
    },
    {
      id: "member-results",
      displayName: "ISABELLE GOLDSTEIN",
      objectiveSummary: "Official results import | Results-only athlete not matched to the current official roster.",
      nameAliases: ["ISABELLE GOLDSTEIN"],
      externalIdentities: [
        {
          sourceType: "official_results",
          sourceId: "athlete-123",
          sourceUrl: "https://tf.tfrrs.org/athletes/athlete-123"
        }
      ]
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length }),
        updateMany: async (args: any) => {
          markUpdateCalls.push(args);
          return { count: 1 };
        }
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for stale alias merge test");
        },
        findMany: async () => [
          {
            id: "member-issy",
            displayName: "Issy Goldstein",
            objectiveSummary: "Official roster import | Senior",
            nameAliases: ["Issy Goldstein"]
          },
          {
            id: "member-results",
            displayName: "ISABELLE GOLDSTEIN",
            objectiveSummary: "Official results import | Results-only athlete not matched to the current official roster.",
            nameAliases: ["ISABELLE GOLDSTEIN"]
          }
        ],
        updateMany: async () => ({ count: 0 }),
        delete: async ({ where }: any) => {
          deletedProfileIds.push(where.id);
          return {};
        },
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async (args: any) => {
          identityUpdateCalls.push(args);
          return { count: 1 };
        }
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Wake Forest University",
      level: "college",
      division: "ncaa_d1",
      state: "NC",
      catalogSource: "official_sidearm",
      catalogSourceId: "wake-forest-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "ISABELLE GOLDSTEIN",
          marks: [{ eventName: "5K XC", mark: "17:02.11" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 1);
    assert.equal(summary.createdMembers, 0);
    assert.equal(updateCalls[0]?.where.id, "member-issy");
    assert.deepEqual(markUpdateCalls, [
      {
        where: { memberProfileId: "member-results", sourceType: "official_results" },
        data: { memberProfileId: "member-issy" }
      }
    ]);
    assert.deepEqual(identityUpdateCalls, [
      {
        where: { memberProfileId: "member-results", sourceType: "official_results" },
        data: { memberProfileId: "member-issy" }
      }
    ]);
    assert.deepEqual(deletedProfileIds, ["member-results"]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload merges duplicate athlete rows from separate team pages", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const createdMarkCounts: number[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-5",
    catalogSource: "official_sidearm"
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-uva-1",
      displayName: "Mia Carter",
      objectiveSummary: "Official roster import | Sophomore",
      nameAliases: ["Mia Carter"],
      externalIdentities: []
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => {
          createdMarkCounts.push(data.length);
          return { count: data.length };
        },
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for duplicate athlete merge test");
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "University of Virginia",
      level: "college",
      division: "ncaa_d1",
      state: "VA",
      catalogSource: "official_sidearm",
      catalogSourceId: "virginia-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          sourceAthleteId: "athlete-track-900",
          athleteUrl: "https://tf.tfrrs.org/athletes/900",
          displayName: "Mia Carter",
          classYear: "SO-2",
          marks: [{ eventName: "1500m", mark: "4:15.00" }]
        },
        {
          sourceAthleteId: "athlete-xc-900",
          athleteUrl: "https://www.tfrrs.org/athletes/901",
          displayName: "Mia Carter",
          classYear: "SO-2",
          marks: [{ eventName: "5K XC", mark: "16:55.0" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 1);
    assert.equal(summary.createdMembers, 0);
    assert.deepEqual(updateCalls.map((call) => call.where.id), ["member-uva-1"]);
    assert.deepEqual(createdMarkCounts, [2]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload dedupes imported marks when two public rows reconcile to the same roster member", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const createdMarkCounts: number[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-7",
    catalogSource: "official_sidearm"
  });
  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-arizona-1",
      displayName: "Alex Runner",
      objectiveSummary: "Official roster import | Distance",
      nameAliases: ["alex runner", "alexander runner"],
      externalIdentities: []
    }
  ];
  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => {
          createdMarkCounts.push(data.length);
          return { count: data.length };
        },
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for duplicate mark reconciliation test");
        },
        findMany: async () => [
          {
            id: "member-arizona-1",
            displayName: "Alex Runner",
            objectiveSummary: "Official roster import | Distance",
            nameAliases: ["alex runner", "alexander runner"]
          }
        ],
        updateMany: async () => ({ count: 0 }),
        deleteMany: async () => ({ count: 0 }),
        delete: async () => ({})
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "University of Arizona",
      level: "college",
      division: "ncaa_d1",
      state: "AZ",
      catalogSource: "official_sidearm",
      catalogSourceId: "arizona-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "Alexander Runner",
          marks: [{ eventName: "5000m", mark: "14:02.00" }]
        },
        {
          displayName: "Alex Runner",
          marks: [{ eventName: "5000m", mark: "14:02.00" }]
        }
      ]
    });

    assert.equal(summary.createdMembers, 0);
    assert.equal(summary.importedMarks, 1);
    assert.equal(updateCalls.length, 2);
    assert.deepEqual(createdMarkCounts, [1]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload falls back to current results-backed members when an official-sidearm program has no imported roster members", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const upsertCalls: any[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-8",
    catalogSource: "official_sidearm",
    coachContactName: "Dave Smith",
    coachStaffJson: []
  });
  (prisma.programMemberProfile as any).findMany = async () => [];
  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length }),
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async () => ({}),
        upsert: async (args: any) => {
          upsertCalls.push(args);
          return {};
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        deleteMany: async () => ({ count: 0 }),
        delete: async () => ({})
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Oklahoma State University",
      level: "college",
      division: "ncaa_d1",
      state: "OK",
      catalogSource: "official_sidearm",
      catalogSourceId: "oklahoma-state-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "Alex Cowboy",
          marks: [{ eventName: "8K XC", mark: "23:51.0" }]
        }
      ]
    });

    assert.equal(summary.createdMembers, 1);
    assert.equal(upsertCalls[0]?.create?.isCurrentMember, true);
    assert.match(upsertCalls[0]?.create?.objectiveSummary, /Athlete matched from public results/);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload skips coach staff names from official results payloads", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];
  const upsertCalls: any[] = [];
  const createdMarkCounts: number[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-6",
    catalogSource: "official_sidearm",
    coachContactName: "Bobby Lockhart",
    coachStaffJson: [
      { name: "Bobby Lockhart" },
      { name: "Carrick Denker" }
    ]
  });

  (prisma.programMemberProfile as any).findMany = async () => [];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => {
          createdMarkCounts.push(data.length);
          return { count: data.length };
        },
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async (args: any) => {
          upsertCalls.push(args);
          return {};
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "University of California, Berkeley",
      level: "college",
      division: "ncaa_d1",
      state: "CA",
      catalogSource: "official_sidearm",
      catalogSourceId: "california-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "Carrick Denker",
          marks: [{ eventName: "5000m", mark: "13:59.10" }]
        },
        {
          displayName: "Ella Runner",
          marks: [{ eventName: "5K XC", mark: "17:22.0" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 0);
    assert.equal(summary.createdMembers, 1);
    assert.equal(updateCalls.length, 0);
    assert.equal(upsertCalls.length, 1);
    assert.deepEqual(createdMarkCounts, [1]);
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload matches roster names with nicknames and minor first-name typos", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-7",
    catalogSource: "official_sidearm",
    coachContactName: "Matt Kane",
    coachStaffJson: []
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-fsu-1",
      displayName: "Margaret Bartlow",
      objectiveSummary: "Official roster import | Fr.",
      nameAliases: ["Margaret Bartlow"],
      externalIdentities: []
    },
    {
      id: "member-fsu-2",
      displayName: "Bernado Barnhart",
      objectiveSummary: "Official roster import | So.",
      nameAliases: ["Bernado Barnhart"],
      externalIdentities: []
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length }),
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for nickname typo match test");
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Florida State University",
      level: "college",
      division: "ncaa_d1",
      state: "FL",
      catalogSource: "official_sidearm",
      catalogSourceId: "florida-state-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        {
          displayName: "MAGGIE BARTLOW",
          marks: [{ eventName: "5000m", mark: "16:15.00" }]
        },
        {
          displayName: "BERNARDO BARNHART",
          marks: [{ eventName: "8K XC", mark: "23:44.0" }]
        }
      ]
    });

    assert.equal(summary.matchedMembers, 2);
    assert.equal(summary.createdMembers, 0);
    assert.deepEqual(
      updateCalls.map((call) => call.where.id).sort(),
      ["member-fsu-1", "member-fsu-2"]
    );
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});

test("importPublicResultsPayload matches broader nickname, hyphenated surname, and transposed surname cases", async () => {
  const originalCollegeProgramFindFirst = prisma.collegeProgram.findFirst;
  const originalProgramMemberProfileFindMany = prisma.programMemberProfile.findMany;
  const originalTransaction = prisma.$transaction;

  const updateCalls: any[] = [];

  (prisma.collegeProgram as any).findFirst = async () => ({
    id: "program-9",
    catalogSource: "official_sidearm",
    coachContactName: "Coach Example",
    coachStaffJson: []
  });

  (prisma.programMemberProfile as any).findMany = async () => [
    {
      id: "member-lizzee",
      displayName: "Lizzee Winkler",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Lizzee Winkler"],
      externalIdentities: []
    },
    {
      id: "member-gabe",
      displayName: "Gabe Falting",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Gabe Falting"],
      externalIdentities: []
    },
    {
      id: "member-addison",
      displayName: "Addison Laughlin",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["Addison Laughlin"],
      externalIdentities: []
    },
    {
      id: "member-david",
      displayName: "David Mendez-Serrato",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["David Mendez-Serrato"],
      externalIdentities: []
    },
    {
      id: "member-aubry",
      displayName: "Aubry Zuberi",
      objectiveSummary: "Official roster import | Sophomore",
      nameAliases: ["Aubry Zuberi"],
      externalIdentities: []
    },
    {
      id: "member-samantha",
      displayName: "Samantha Meinkheim",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Samantha Meinkheim"],
      externalIdentities: []
    },
    {
      id: "member-anthony",
      displayName: "Anthony Sandoval",
      objectiveSummary: "Official roster import | Junior",
      nameAliases: ["Anthony Sandoval"],
      externalIdentities: []
    },
    {
      id: "member-nati",
      displayName: "Nati Enright",
      objectiveSummary: "Official roster import | Senior",
      nameAliases: ["Nati Enright"],
      externalIdentities: []
    }
  ];

  (prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) =>
    callback({
      programMemberMark: {
        deleteMany: async () => ({ count: 0 }),
        createMany: async ({ data }: any) => ({ count: data.length }),
        updateMany: async () => ({ count: 0 })
      },
      programMemberProfile: {
        update: async (args: any) => {
          updateCalls.push(args);
          return {};
        },
        upsert: async () => {
          throw new Error("Unexpected upsert for broader matching test");
        },
        findMany: async () => [],
        updateMany: async () => ({ count: 0 }),
        delete: async () => ({}),
        deleteMany: async () => ({ count: 0 })
      },
      programMemberExternalIdentity: {
        upsert: async () => ({}),
        updateMany: async () => ({ count: 0 })
      }
    });

  try {
    const summary = await importPublicResultsPayload({
      schoolName: "Sun Belt Example University",
      level: "college",
      division: "ncaa_d1",
      state: "GA",
      catalogSource: "official_sidearm",
      catalogSourceId: "sun-belt-example-track-xc",
      sourceLabel: "TFRRS official public results",
      athletes: [
        { displayName: "ELIZABETH WINKLER", marks: [{ eventName: "5K XC", mark: "17:02.11" }] },
        { displayName: "GABRIEL FALTING", marks: [{ eventName: "8K XC", mark: "24:01.10" }] },
        { displayName: "ADDY LAUGHLIN", marks: [{ eventName: "5K XC", mark: "17:20.00" }] },
        { displayName: "DAVID SERRATO", marks: [{ eventName: "5000m", mark: "14:20.00" }] },
        { displayName: "AUBREY ZUBREI", marks: [{ eventName: "5K XC", mark: "17:18.00" }] },
        { displayName: "SAMANTHA MENIKHEIM", marks: [{ eventName: "5000m", mark: "16:44.00" }] },
        { displayName: "ANTHONY SANDAVOL", marks: [{ eventName: "8K XC", mark: "25:02.6" }] },
        { displayName: "NATNAEL ENRIGHT", marks: [{ eventName: "8K XC", mark: "23:38.6" }] }
      ]
    });

    assert.equal(summary.matchedMembers, 8);
    assert.equal(summary.createdMembers, 0);
    assert.deepEqual(
      updateCalls.map((call) => call.where.id).sort(),
      ["member-addison", "member-anthony", "member-aubry", "member-david", "member-gabe", "member-lizzee", "member-nati", "member-samantha"]
    );
  } finally {
    (prisma.collegeProgram as any).findFirst = originalCollegeProgramFindFirst;
    (prisma.programMemberProfile as any).findMany = originalProgramMemberProfileFindMany;
    (prisma as any).$transaction = originalTransaction;
  }
});
