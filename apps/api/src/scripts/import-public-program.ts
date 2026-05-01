import "../env.js";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { prisma } from "../db/client.js";
import {
  buildAmericanSidearmConfig,
  buildAirForceSidearmConfig,
  buildAppStateSidearmConfig,
  buildArmySidearmConfig,
  buildBostonCollegeSidearmConfig,
  buildBostonUniversitySidearmConfig,
  buildAlabamaSidearmConfig,
  buildBryantSidearmConfig,
  buildFairfieldSidearmConfig,
  buildIonaSidearmConfig,
  buildMaineSidearmConfig,
  buildManhattanSidearmConfig,
  buildMaristSidearmConfig,
  buildBoiseStateSidearmConfig,
  buildBinghamtonSidearmConfig,
  buildArkansasSidearmConfig,
  buildArkansasStateSidearmConfig,
  buildAuburnSidearmConfig,
  buildBaylorSidearmConfig,
  buildBrownSidearmConfig,
  buildBucknellSidearmConfig,
  buildColumbiaSidearmConfig,
  buildButlerSidearmConfig,
  buildByuSidearmConfig,
  buildCaliforniaSidearmConfig,
  buildColgateSidearmConfig,
  buildCreightonSidearmConfig,
  buildDavidsonSidearmConfig,
  buildDaytonSidearmConfig,
  buildDartmouthSidearmConfig,
  buildDuquesneSidearmConfig,
  buildEastCarolinaSidearmConfig,
  buildCharlotteSidearmConfig,
  buildFordhamSidearmConfig,
  buildFloridaAtlanticSidearmConfig,
  buildFresnoStateSidearmConfig,
  buildGeorgeMasonSidearmConfig,
  buildGeorgeWashingtonSidearmConfig,
  buildGeorgiaSidearmConfig,
  buildGeorgiaStateSidearmConfig,
  buildGeorgiaSouthernSidearmConfig,
  buildFloridaSidearmConfig,
  buildClemsonSidearmConfig,
  buildCincinnatiSidearmConfig,
  buildCoastalCarolinaSidearmConfig,
  buildDePaulSidearmConfig,
  buildHolyCrossSidearmConfig,
  buildLafayetteSidearmConfig,
  buildLehighSidearmConfig,
  buildLoyolaChicagoSidearmConfig,
  buildLoyolaMarylandSidearmConfig,
  buildLaSalleSidearmConfig,
  buildColoradoSidearmConfig,
  buildColoradoStateSidearmConfig,
  buildCornellSidearmConfig,
  buildArizonaSidearmConfig,
  buildArizonaStateSidearmConfig,
  buildFloridaStateSidearmConfig,
  buildDukeSidearmConfig,
  buildGeorgetownSidearmConfig,
  buildGeorgiaTechSidearmConfig,
  buildGonzagaSidearmConfig,
  buildHarvardSidearmConfig,
  buildHoustonSidearmConfig,
  buildIllinoisSidearmConfig,
  buildIndianaSidearmConfig,
  buildIowaSidearmConfig,
  buildIowaStateSidearmConfig,
  buildKansasSidearmConfig,
  buildKansasStateSidearmConfig,
  buildLmuSidearmConfig,
  buildLouisianaSidearmConfig,
  buildLsuSidearmConfig,
  buildLouisvilleSidearmConfig,
  buildMarylandSidearmConfig,
  buildMemphisSidearmConfig,
  buildMarshallSidearmConfig,
  buildMiamiSidearmConfig,
  buildMichiganSidearmConfig,
  buildMichiganStateSidearmConfig,
  buildMissouriSidearmConfig,
  buildMississippiStateSidearmConfig,
  buildMinnesotaSidearmConfig,
  buildNcStateSidearmConfig,
  buildNevadaSidearmConfig,
  buildNebraskaSidearmConfig,
  buildNewMexicoSidearmConfig,
  buildNorthTexasSidearmConfig,
  buildNavySidearmConfig,
  buildNorthwesternSidearmConfig,
  buildKentuckySidearmConfig,
  buildSouthAlabamaSidearmConfig,
  buildSouthernMissSidearmConfig,
  buildTexasStateSidearmConfig,
  buildTroySidearmConfig,
  buildPennSidearmConfig,
  buildPennStateSidearmConfig,
  buildOhioStateSidearmConfig,
  buildOklahomaSidearmConfig,
  buildOleMissSidearmConfig,
  buildNotreDameSidearmConfig,
  buildOregonSidearmConfig,
  buildOklahomaStateSidearmConfig,
  buildPepperdineSidearmConfig,
  buildPacificSidearmConfig,
  buildPittSidearmConfig,
  buildPortlandSidearmConfig,
  buildPrincetonSidearmConfig,
  buildProvidenceSidearmConfig,
  buildPurdueSidearmConfig,
  buildRichmondSidearmConfig,
  buildRhodeIslandSidearmConfig,
  buildRutgersSidearmConfig,
  buildSanDiegoStateSidearmConfig,
  buildSantaClaraSidearmConfig,
  buildSeattleSidearmConfig,
  buildSetonHallSidearmConfig,
  buildSmcSidearmConfig,
  buildSmuSidearmConfig,
  buildSidearmTrackXcProgramImport,
  buildStanfordSidearmConfig,
  buildSyracuseSidearmConfig,
  buildTennesseeSidearmConfig,
  buildTexasSidearmConfig,
  buildTexasAmSidearmConfig,
  buildTexasTechSidearmConfig,
  buildTcuSidearmConfig,
  buildUcfSidearmConfig,
  buildUConnSidearmConfig,
  buildSouthCarolinaSidearmConfig,
  buildSouthFloridaSidearmConfig,
  buildStJohnsSidearmConfig,
  buildUclaSidearmConfig,
  buildUmassSidearmConfig,
  buildUncSidearmConfig,
  buildVanderbiltSidearmConfig,
  buildVillanovaSidearmConfig,
  buildVcuSidearmConfig,
  buildWestVirginiaSidearmConfig,
  buildTulsaSidearmConfig,
  buildUabSidearmConfig,
  buildUAlbanySidearmConfig,
  buildUtsaSidearmConfig,
  buildUnlvSidearmConfig,
  buildUtahSidearmConfig,
  buildWyomingSidearmConfig,
  buildUscSidearmConfig,
  buildUsdSidearmConfig,
  buildUsfSidearmConfig,
  buildUnhSidearmConfig,
  buildMarquetteSidearmConfig,
  buildSanJoseStateSidearmConfig,
  buildVirginiaSidearmConfig,
  buildVirginiaTechSidearmConfig,
  buildWakeForestSidearmConfig,
  buildWashingtonSidearmConfig,
  buildWashingtonStateSidearmConfig,
  buildWichitaStateSidearmConfig,
  buildWisconsinSidearmConfig,
  buildXavierSidearmConfig,
  buildYaleSidearmConfig,
  buildSaintJosephsSidearmConfig,
  buildSaintLouisSidearmConfig,
  buildStBonaventureSidearmConfig,
  buildRiceSidearmConfig,
  buildTempleSidearmConfig,
  buildTulaneSidearmConfig,
  buildUlmSidearmConfig,
  buildUmbcSidearmConfig,
  buildUmassLowellSidearmConfig,
  buildQuinnipiacSidearmConfig,
  buildRiderSidearmConfig,
  buildOregonStateSidearmConfig,
  buildSacredHeartSidearmConfig,
  type SidearmTrackXcImportConfig
  ,
  buildUtahStateSidearmConfig,
  buildJamesMadisonSidearmConfig,
  buildVermontSidearmConfig,
  buildNjitSidearmConfig
} from "../importers/sidearm-track-xc-importer.js";
import { importProgramCatalogPayload } from "../services/program-catalog-import-service.js";

const sidearmConfigSchema = z.object({
  schoolName: z.string().min(1),
  level: z.enum(["college", "pro"]),
  division: z.enum(["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"]),
  city: z.string().min(1),
  state: z.string().min(1),
  conference: z.string().min(1),
  website: z.string().url().optional(),
  sourceOrganization: z.string().min(1),
  catalogSource: z.string().min(1),
  catalogSourceId: z.string().min(1),
  crossCountryFocus: z.string().min(1),
  cultureNote: z.string().min(1),
  rosterUrls: z.array(z.string().url()).min(1),
  coachesUrl: z.string().url().optional(),
  admissionsUrl: z.string().url().optional(),
  includeTrackPositions: z.array(z.string().min(1)).optional(),
  verificationStatus: z.enum(["pending", "verified", "rejected"]).optional()
});

async function loadText(pathOrUrl: string): Promise<string> {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    const response = await fetch(pathOrUrl);

    if (!response.ok) {
      throw new Error(`Unable to fetch ${pathOrUrl}: ${response.status} ${response.statusText}`);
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
      // Try next candidate.
    }
  }

  return readFile(resolvedPath, "utf8");
}

async function resolveConfig(input?: string): Promise<{ label: string; config: SidearmTrackXcImportConfig }> {
  if (!input || input === "pepperdine" || input === "pepperdine-track-xc") {
    return {
      label: "pepperdine-track-xc",
      config: buildPepperdineSidearmConfig()
    };
  }
  if (input === "gonzaga" || input === "gonzaga-track-xc") {
    return {
      label: "gonzaga-track-xc",
      config: buildGonzagaSidearmConfig()
    };
  }
  if (input === "butler" || input === "butler-track-xc" || input === "butler-bulldogs-track-xc") {
    return {
      label: "butler-track-xc",
      config: buildButlerSidearmConfig()
    };
  }
  if (input === "air-force" || input === "air-force-track-xc" || input === "falcons-air-force-track-xc" || input === "usafa-track-xc") {
    return {
      label: "air-force-track-xc",
      config: buildAirForceSidearmConfig()
    };
  }
  if (input === "american" || input === "american-track-xc" || input === "american-university-track-xc" || input === "eagles-american-track-xc") {
    return {
      label: "american-track-xc",
      config: buildAmericanSidearmConfig()
    };
  }
  if (input === "albany" || input === "ualbany" || input === "ualbany-track-xc" || input === "albany-track-xc") {
    return {
      label: "ualbany-track-xc",
      config: buildUAlbanySidearmConfig()
    };
  }
  if (input === "app-state" || input === "app-state-track-xc" || input === "appalachian-state" || input === "mountaineers-app-state-track-xc") {
    return {
      label: "app-state-track-xc",
      config: buildAppStateSidearmConfig()
    };
  }
  if (input === "binghamton" || input === "binghamton-track-xc" || input === "bearcats-binghamton-track-xc") {
    return {
      label: "binghamton-track-xc",
      config: buildBinghamtonSidearmConfig()
    };
  }
  if (input === "bryant" || input === "bryant-track-xc" || input === "bryant-bulldogs-track-xc") {
    return {
      label: "bryant-track-xc",
      config: buildBryantSidearmConfig()
    };
  }
  if (input === "maine" || input === "maine-track-xc" || input === "black-bears-maine-track-xc") {
    return {
      label: "maine-track-xc",
      config: buildMaineSidearmConfig()
    };
  }
  if (input === "marist" || input === "marist-track-xc" || input === "red-foxes-marist-track-xc") {
    return {
      label: "marist-track-xc",
      config: buildMaristSidearmConfig()
    };
  }
  if (input === "fairfield" || input === "fairfield-track-xc" || input === "stags-fairfield-track-xc") {
    return {
      label: "fairfield-track-xc",
      config: buildFairfieldSidearmConfig()
    };
  }
  if (input === "iona" || input === "iona-track-xc" || input === "gaels-iona-track-xc") {
    return {
      label: "iona-track-xc",
      config: buildIonaSidearmConfig()
    };
  }
  if (input === "army" || input === "army-track-xc" || input === "west-point-track-xc" || input === "black-knights-track-xc") {
    return {
      label: "army-track-xc",
      config: buildArmySidearmConfig()
    };
  }
  if (input === "arkansas-state" || input === "arkansas-state-track-xc" || input === "red-wolves-track-xc") {
    return {
      label: "arkansas-state-track-xc",
      config: buildArkansasStateSidearmConfig()
    };
  }
  if (input === "boise-state" || input === "boise-state-track-xc" || input === "broncos-boise-state-track-xc") {
    return {
      label: "boise-state-track-xc",
      config: buildBoiseStateSidearmConfig()
    };
  }
  if (input === "boston-university" || input === "boston-university-track-xc" || input === "bu-track-xc" || input === "terriers-bu-track-xc") {
    return {
      label: "boston-university-track-xc",
      config: buildBostonUniversitySidearmConfig()
    };
  }
  if (input === "colorado-state" || input === "colorado-state-track-xc" || input === "csu-rams-track-xc" || input === "rams-colorado-state-track-xc") {
    return {
      label: "colorado-state-track-xc",
      config: buildColoradoStateSidearmConfig()
    };
  }
  if (input === "fresno-state" || input === "fresno-state-track-xc" || input === "bulldogs-fresno-state-track-xc") {
    return {
      label: "fresno-state-track-xc",
      config: buildFresnoStateSidearmConfig()
    };
  }
  if (input === "memphis" || input === "memphis-track-xc" || input === "tigers-memphis-track-xc") {
    return {
      label: "memphis-track-xc",
      config: buildMemphisSidearmConfig()
    };
  }
  if (input === "marshall" || input === "marshall-track-xc" || input === "thundering-herd-track-xc") {
    return {
      label: "marshall-track-xc",
      config: buildMarshallSidearmConfig()
    };
  }
  if (input === "lehigh" || input === "lehigh-track-xc" || input === "mountain-hawks-track-xc") {
    return {
      label: "lehigh-track-xc",
      config: buildLehighSidearmConfig()
    };
  }
  if (input === "uab" || input === "uab-track-xc" || input === "blazers-track-xc") {
    return {
      label: "uab-track-xc",
      config: buildUabSidearmConfig()
    };
  }
  if (input === "charlotte" || input === "charlotte-track-xc" || input === "49ers-track-xc") {
    return {
      label: "charlotte-track-xc",
      config: buildCharlotteSidearmConfig()
    };
  }
  if (input === "north-texas" || input === "north-texas-track-xc" || input === "unt-track-xc" || input === "mean-green-track-xc") {
    return {
      label: "north-texas-track-xc",
      config: buildNorthTexasSidearmConfig()
    };
  }
  if (input === "new-mexico" || input === "new-mexico-track-xc" || input === "lobos-track-xc" || input === "unm-track-xc") {
    return {
      label: "new-mexico-track-xc",
      config: buildNewMexicoSidearmConfig()
    };
  }
  if (input === "nevada" || input === "nevada-track-xc" || input === "wolf-pack-track-xc" || input === "unr-track-xc") {
    return {
      label: "nevada-track-xc",
      config: buildNevadaSidearmConfig()
    };
  }
  if (input === "san-diego-state" || input === "san-diego-state-track-xc" || input === "aztecs-track-xc" || input === "sdsu-track-xc") {
    return {
      label: "san-diego-state-track-xc",
      config: buildSanDiegoStateSidearmConfig()
    };
  }
  if (input === "utah-state" || input === "utah-state-track-xc" || input === "aggies-utah-state-track-xc" || input === "usu-track-xc") {
    return {
      label: "utah-state-track-xc",
      config: buildUtahStateSidearmConfig()
    };
  }
  if (input === "san-jose-state" || input === "san-jose-state-track-xc" || input === "spartans-sjsu-track-xc" || input === "sjsu-track-xc") {
    return {
      label: "san-jose-state-track-xc",
      config: buildSanJoseStateSidearmConfig()
    };
  }
  if (input === "unlv" || input === "unlv-track-xc" || input === "rebels-unlv-track-xc") {
    return {
      label: "unlv-track-xc",
      config: buildUnlvSidearmConfig()
    };
  }
  if (input === "wyoming" || input === "wyoming-track-xc" || input === "cowboys-cowgirls-wyoming-track-xc") {
    return {
      label: "wyoming-track-xc",
      config: buildWyomingSidearmConfig()
    };
  }
  if (input === "rice" || input === "rice-track-xc" || input === "owls-track-xc") {
    return {
      label: "rice-track-xc",
      config: buildRiceSidearmConfig()
    };
  }
  if (input === "florida-atlantic" || input === "florida-atlantic-track-xc" || input === "fau-track-xc" || input === "owls-fau-track-xc") {
    return {
      label: "florida-atlantic-track-xc",
      config: buildFloridaAtlanticSidearmConfig()
    };
  }
  if (input === "temple" || input === "temple-track-xc" || input === "owls-temple-track-xc") {
    return {
      label: "temple-track-xc",
      config: buildTempleSidearmConfig()
    };
  }
  if (input === "tulane" || input === "tulane-track-xc" || input === "green-wave-track-xc") {
    return {
      label: "tulane-track-xc",
      config: buildTulaneSidearmConfig()
    };
  }
  if (input === "utsa" || input === "utsa-track-xc" || input === "roadrunners-track-xc") {
    return {
      label: "utsa-track-xc",
      config: buildUtsaSidearmConfig()
    };
  }
  if (input === "wichita-state" || input === "wichita-state-track-xc" || input === "shockers-track-xc") {
    return {
      label: "wichita-state-track-xc",
      config: buildWichitaStateSidearmConfig()
    };
  }
  if (input === "navy" || input === "navy-track-xc" || input === "naval-academy-track-xc" || input === "midshipmen-track-xc") {
    return {
      label: "navy-track-xc",
      config: buildNavySidearmConfig()
    };
  }
  if (input === "princeton" || input === "princeton-track-xc" || input === "tigers-princeton-track-xc") {
    return {
      label: "princeton-track-xc",
      config: buildPrincetonSidearmConfig()
    };
  }
  if (input === "yale" || input === "yale-track-xc" || input === "bulldogs-yale-track-xc") {
    return {
      label: "yale-track-xc",
      config: buildYaleSidearmConfig()
    };
  }
  if (input === "cornell" || input === "cornell-track-xc" || input === "big-red-track-xc") {
    return {
      label: "cornell-track-xc",
      config: buildCornellSidearmConfig()
    };
  }
  if (input === "brown" || input === "brown-track-xc" || input === "bears-brown-track-xc") {
    return {
      label: "brown-track-xc",
      config: buildBrownSidearmConfig()
    };
  }
  if (input === "bucknell" || input === "bucknell-track-xc" || input === "bison-bucknell-track-xc") {
    return {
      label: "bucknell-track-xc",
      config: buildBucknellSidearmConfig()
    };
  }
  if (input === "dartmouth" || input === "dartmouth-track-xc" || input === "big-green-track-xc") {
    return {
      label: "dartmouth-track-xc",
      config: buildDartmouthSidearmConfig()
    };
  }
  if (input === "columbia" || input === "columbia-track-xc" || input === "lions-columbia-track-xc") {
    return {
      label: "columbia-track-xc",
      config: buildColumbiaSidearmConfig()
    };
  }
  if (input === "penn" || input === "penn-track-xc" || input === "upenn" || input === "quakers-track-xc") {
    return {
      label: "penn-track-xc",
      config: buildPennSidearmConfig()
    };
  }
  if (input === "harvard" || input === "harvard-track-xc" || input === "crimson-track-xc") {
    return {
      label: "harvard-track-xc",
      config: buildHarvardSidearmConfig()
    };
  }
  if (input === "east-carolina" || input === "east-carolina-track-xc" || input === "ecu-track-xc" || input === "pirates-track-xc") {
    return {
      label: "east-carolina-track-xc",
      config: buildEastCarolinaSidearmConfig()
    };
  }
  if (input === "south-florida" || input === "south-florida-track-xc" || input === "usf-bulls-track-xc" || input === "bulls-track-xc") {
    return {
      label: "south-florida-track-xc",
      config: buildSouthFloridaSidearmConfig()
    };
  }
  if (input === "tulsa" || input === "tulsa-track-xc" || input === "golden-hurricane-track-xc") {
    return {
      label: "tulsa-track-xc",
      config: buildTulsaSidearmConfig()
    };
  }
  if (input === "la-salle" || input === "la-salle-track-xc" || input === "lasalle-track-xc" || input === "explorers-track-xc") {
    return {
      label: "la-salle-track-xc",
      config: buildLaSalleSidearmConfig()
    };
  }
  if (input === "davidson" || input === "davidson-track-xc" || input === "wildcats-track-xc") {
    return {
      label: "davidson-track-xc",
      config: buildDavidsonSidearmConfig()
    };
  }
  if (input === "fordham" || input === "fordham-track-xc" || input === "rams-track-xc") {
    return {
      label: "fordham-track-xc",
      config: buildFordhamSidearmConfig()
    };
  }
  if (input === "george-mason" || input === "george-mason-track-xc" || input === "mason-track-xc") {
    return {
      label: "george-mason-track-xc",
      config: buildGeorgeMasonSidearmConfig()
    };
  }
  if (input === "george-washington" || input === "george-washington-track-xc" || input === "gw-track-xc") {
    return {
      label: "george-washington-track-xc",
      config: buildGeorgeWashingtonSidearmConfig()
    };
  }
  if (input === "dayton" || input === "dayton-track-xc" || input === "flyers-track-xc") {
    return {
      label: "dayton-track-xc",
      config: buildDaytonSidearmConfig()
    };
  }
  if (input === "vcu" || input === "vcu-track-xc" || input === "rams-vcu-track-xc") {
    return {
      label: "vcu-track-xc",
      config: buildVcuSidearmConfig()
    };
  }
  if (input === "st-bonaventure" || input === "st-bonaventure-track-xc" || input === "bonnies-track-xc") {
    return {
      label: "st-bonaventure-track-xc",
      config: buildStBonaventureSidearmConfig()
    };
  }
  if (input === "loyola-chicago" || input === "loyola-chicago-track-xc" || input === "loyola-track-xc" || input === "ramblers-track-xc") {
    return {
      label: "loyola-chicago-track-xc",
      config: buildLoyolaChicagoSidearmConfig()
    };
  }
  if (input === "loyola-maryland" || input === "loyola-maryland-track-xc" || input === "greyhounds-track-xc") {
    return {
      label: "loyola-maryland-track-xc",
      config: buildLoyolaMarylandSidearmConfig()
    };
  }
  if (input === "saint-josephs" || input === "saint-josephs-track-xc" || input === "st-joes-track-xc" || input === "hawks-track-xc") {
    return {
      label: "saint-josephs-track-xc",
      config: buildSaintJosephsSidearmConfig()
    };
  }
  if (input === "saint-louis" || input === "saint-louis-track-xc" || input === "slu-track-xc" || input === "billikens-track-xc") {
    return {
      label: "saint-louis-track-xc",
      config: buildSaintLouisSidearmConfig()
    };
  }
  if (input === "rhode-island" || input === "rhode-island-track-xc" || input === "uri-track-xc" || input === "rhody-track-xc") {
    return {
      label: "rhode-island-track-xc",
      config: buildRhodeIslandSidearmConfig()
    };
  }
  if (input === "richmond" || input === "richmond-track-xc" || input === "spiders-track-xc") {
    return {
      label: "richmond-track-xc",
      config: buildRichmondSidearmConfig()
    };
  }
  if (input === "umass" || input === "umass-track-xc" || input === "umass-amherst-track-xc" || input === "minutemen-track-xc") {
    return {
      label: "umass-track-xc",
      config: buildUmassSidearmConfig()
    };
  }
  if (input === "umbc" || input === "umbc-track-xc" || input === "retrievers-track-xc") {
    return {
      label: "umbc-track-xc",
      config: buildUmbcSidearmConfig()
    };
  }
  if (
    input === "umass-lowell" ||
    input === "umass-lowell-track-xc" ||
    input === "river-hawks-umass-lowell-track-xc"
  ) {
    return {
      label: "umass-lowell-track-xc",
      config: buildUmassLowellSidearmConfig()
    };
  }
  if (input === "quinnipiac" || input === "quinnipiac-track-xc" || input === "bobcats-quinnipiac-track-xc") {
    return {
      label: "quinnipiac-track-xc",
      config: buildQuinnipiacSidearmConfig()
    };
  }
  if (input === "rider" || input === "rider-track-xc" || input === "broncs-rider-track-xc") {
    return {
      label: "rider-track-xc",
      config: buildRiderSidearmConfig()
    };
  }
  if (input === "manhattan" || input === "manhattan-track-xc" || input === "jaspers-manhattan-track-xc") {
    return {
      label: "manhattan-track-xc",
      config: buildManhattanSidearmConfig()
    };
  }
  if (input === "duquesne" || input === "duquesne-track-xc" || input === "dukes-track-xc") {
    return {
      label: "duquesne-track-xc",
      config: buildDuquesneSidearmConfig()
    };
  }
  if (input === "creighton" || input === "creighton-track-xc" || input === "bluejays-track-xc") {
    return {
      label: "creighton-track-xc",
      config: buildCreightonSidearmConfig()
    };
  }
  if (input === "arkansas" || input === "arkansas-track-xc" || input === "razorbacks-track-xc" || input === "uark-track-xc") {
    return {
      label: "arkansas-track-xc",
      config: buildArkansasSidearmConfig()
    };
  }
  if (input === "auburn" || input === "auburn-track-xc" || input === "auburn-tigers-track-xc") {
    return {
      label: "auburn-track-xc",
      config: buildAuburnSidearmConfig()
    };
  }
  if (input === "georgia" || input === "georgia-track-xc" || input === "uga" || input === "uga-track-xc") {
    return {
      label: "georgia-track-xc",
      config: buildGeorgiaSidearmConfig()
    };
  }
  if (input === "georgia-state" || input === "georgia-state-track-xc" || input === "panthers-track-xc") {
    return {
      label: "georgia-state-track-xc",
      config: buildGeorgiaStateSidearmConfig()
    };
  }
  if (input === "georgia-southern" || input === "georgia-southern-track-xc" || input === "eagles-georgia-southern-track-xc") {
    return {
      label: "georgia-southern-track-xc",
      config: buildGeorgiaSouthernSidearmConfig()
    };
  }
  if (input === "south-alabama" || input === "south-alabama-track-xc" || input === "jaguars-track-xc") {
    return {
      label: "south-alabama-track-xc",
      config: buildSouthAlabamaSidearmConfig()
    };
  }
  if (input === "southern-miss" || input === "southern-miss-track-xc" || input === "southern-mississippi-track-xc" || input === "golden-eagles-track-xc") {
    return {
      label: "southern-miss-track-xc",
      config: buildSouthernMissSidearmConfig()
    };
  }
  if (input === "texas-state" || input === "texas-state-track-xc" || input === "bobcats-track-xc") {
    return {
      label: "texas-state-track-xc",
      config: buildTexasStateSidearmConfig()
    };
  }
  if (input === "troy" || input === "troy-track-xc" || input === "trojans-track-xc") {
    return {
      label: "troy-track-xc",
      config: buildTroySidearmConfig()
    };
  }
  if (
    input === "james-madison" ||
    input === "james-madison-track-xc" ||
    input === "jmu-track-xc" ||
    input === "dukes-track-xc"
  ) {
    return {
      label: "james-madison-track-xc",
      config: buildJamesMadisonSidearmConfig()
    };
  }
  if (
    input === "louisiana" ||
    input === "louisiana-track-xc" ||
    input === "ragin-cajuns-track-xc" ||
    input === "louisiana-lafayette-track-xc"
  ) {
    return {
      label: "louisiana-track-xc",
      config: buildLouisianaSidearmConfig()
    };
  }
  if (input === "ulm" || input === "ulm-track-xc" || input === "warhawks-track-xc") {
    return {
      label: "ulm-track-xc",
      config: buildUlmSidearmConfig()
    };
  }
  if (input === "kentucky" || input === "kentucky-track-xc" || input === "uky" || input === "uky-track-xc") {
    return {
      label: "kentucky-track-xc",
      config: buildKentuckySidearmConfig()
    };
  }
  if (
    input === "south-carolina" ||
    input === "south-carolina-track-xc" ||
    input === "uofsc" ||
    input === "uofsc-track-xc" ||
    input === "gamecocks-track-xc"
  ) {
    return {
      label: "south-carolina-track-xc",
      config: buildSouthCarolinaSidearmConfig()
    };
  }
  if (input === "usf" || input === "usf-track-xc") {
    return {
      label: "usf-track-xc",
      config: buildUsfSidearmConfig()
    };
  }
  if (input === "lmu" || input === "lmu-track-xc") {
    return {
      label: "lmu-track-xc",
      config: buildLmuSidearmConfig()
    };
  }
  if (input === "depaul" || input === "depaul-track-xc" || input === "depaul-blue-demons-track-xc") {
    return {
      label: "depaul-track-xc",
      config: buildDePaulSidearmConfig()
    };
  }
  if (input === "marquette" || input === "marquette-track-xc" || input === "golden-eagles-track-xc") {
    return {
      label: "marquette-track-xc",
      config: buildMarquetteSidearmConfig()
    };
  }
  if (input === "smc" || input === "smc-track-xc") {
    return {
      label: "smc-track-xc",
      config: buildSmcSidearmConfig()
    };
  }
  if (input === "portland" || input === "portland-track-xc") {
    return {
      label: "portland-track-xc",
      config: buildPortlandSidearmConfig()
    };
  }
  if (input === "usd" || input === "usd-track-xc") {
    return {
      label: "usd-track-xc",
      config: buildUsdSidearmConfig()
    };
  }
  if (input === "pacific" || input === "pacific-track-xc") {
    return {
      label: "pacific-track-xc",
      config: buildPacificSidearmConfig()
    };
  }
  if (input === "providence" || input === "providence-track-xc" || input === "friars-track-xc") {
    return {
      label: "providence-track-xc",
      config: buildProvidenceSidearmConfig()
    };
  }
  if (input === "duke" || input === "duke-track-xc") {
    return {
      label: "duke-track-xc",
      config: buildDukeSidearmConfig()
    };
  }
  if (input === "louisville" || input === "louisville-track-xc") {
    return {
      label: "louisville-track-xc",
      config: buildLouisvilleSidearmConfig()
    };
  }
  if (
    input === "mississippi-state" ||
    input === "mississippi-state-track-xc" ||
    input === "ms-state" ||
    input === "hailstate-track-xc"
  ) {
    return {
      label: "mississippi-state-track-xc",
      config: buildMississippiStateSidearmConfig()
    };
  }
  if (input === "ole-miss" || input === "ole-miss-track-xc" || input === "mississippi" || input === "olemiss-track-xc") {
    return {
      label: "ole-miss-track-xc",
      config: buildOleMissSidearmConfig()
    };
  }
  if (
    input === "missouri" ||
    input === "missouri-track-xc" ||
    input === "mizzou" ||
    input === "mizzou-track-xc"
  ) {
    return {
      label: "missouri-track-xc",
      config: buildMissouriSidearmConfig()
    };
  }
  if (input === "florida-state" || input === "florida-state-track-xc" || input === "fsu" || input === "fsu-track-xc") {
    return {
      label: "florida-state-track-xc",
      config: buildFloridaStateSidearmConfig()
    };
  }
  if (
    input === "virginia-tech" ||
    input === "virginia-tech-track-xc" ||
    input === "vt" ||
    input === "vt-track-xc"
  ) {
    return {
      label: "virginia-tech-track-xc",
      config: buildVirginiaTechSidearmConfig()
    };
  }
  if (input === "unc" || input === "unc-track-xc" || input === "north-carolina" || input === "north-carolina-track-xc") {
    return {
      label: "unc-track-xc",
      config: buildUncSidearmConfig()
    };
  }
  if (
    input === "notre-dame" ||
    input === "notre-dame-track-xc" ||
    input === "nd" ||
    input === "nd-track-xc"
  ) {
    return {
      label: "notre-dame-track-xc",
      config: buildNotreDameSidearmConfig()
    };
  }
  if (
    input === "boston-college" ||
    input === "boston-college-track-xc" ||
    input === "bc" ||
    input === "bc-track-xc"
  ) {
    return {
      label: "boston-college-track-xc",
      config: buildBostonCollegeSidearmConfig()
    };
  }
  if (input === "syracuse" || input === "syracuse-track-xc" || input === "cuse" || input === "cuse-track-xc") {
    return {
      label: "syracuse-track-xc",
      config: buildSyracuseSidearmConfig()
    };
  }
  if (input === "clemson" || input === "clemson-track-xc") {
    return {
      label: "clemson-track-xc",
      config: buildClemsonSidearmConfig()
    };
  }
  if (input === "nc-state" || input === "nc-state-track-xc" || input === "ncsu" || input === "ncsu-track-xc") {
    return {
      label: "nc-state-track-xc",
      config: buildNcStateSidearmConfig()
    };
  }
  if (input === "pitt" || input === "pitt-track-xc" || input === "pittsburgh" || input === "pittsburgh-track-xc") {
    return {
      label: "pitt-track-xc",
      config: buildPittSidearmConfig()
    };
  }
  if (input === "miami" || input === "miami-track-xc" || input === "miami-fl" || input === "miami-fl-track-xc") {
    return {
      label: "miami-track-xc",
      config: buildMiamiSidearmConfig()
    };
  }
  if (input === "wake-forest" || input === "wake-forest-track-xc" || input === "wake" || input === "wake-track-xc") {
    return {
      label: "wake-forest-track-xc",
      config: buildWakeForestSidearmConfig()
    };
  }
  if (input === "california" || input === "california-track-xc" || input === "cal" || input === "cal-track-xc") {
    return {
      label: "california-track-xc",
      config: buildCaliforniaSidearmConfig()
    };
  }
  if (input === "colgate" || input === "colgate-track-xc" || input === "raiders-colgate-track-xc") {
    return {
      label: "colgate-track-xc",
      config: buildColgateSidearmConfig()
    };
  }
  if (input === "smu" || input === "smu-track-xc" || input === "southern-methodist" || input === "southern-methodist-track-xc") {
    return {
      label: "smu-track-xc",
      config: buildSmuSidearmConfig()
    };
  }
  if (input === "virginia" || input === "virginia-track-xc" || input === "uva" || input === "uva-track-xc") {
    return {
      label: "virginia-track-xc",
      config: buildVirginiaSidearmConfig()
    };
  }
  if (input === "georgia-tech" || input === "georgia-tech-track-xc" || input === "gatech" || input === "gt-track-xc") {
    return {
      label: "georgia-tech-track-xc",
      config: buildGeorgiaTechSidearmConfig()
    };
  }
  if (input === "georgetown" || input === "georgetown-track-xc" || input === "hoyas-track-xc") {
    return {
      label: "georgetown-track-xc",
      config: buildGeorgetownSidearmConfig()
    };
  }
  if (input === "holy-cross" || input === "holy-cross-track-xc" || input === "college-of-the-holy-cross-track-xc" || input === "crusaders-track-xc") {
    return {
      label: "holy-cross-track-xc",
      config: buildHolyCrossSidearmConfig()
    };
  }
  if (input === "lafayette" || input === "lafayette-track-xc" || input === "leopards-track-xc") {
    return {
      label: "lafayette-track-xc",
      config: buildLafayetteSidearmConfig()
    };
  }
  if (input === "stanford" || input === "stanford-track-xc") {
    return {
      label: "stanford-track-xc",
      config: buildStanfordSidearmConfig()
    };
  }
  if (input === "baylor" || input === "baylor-track-xc") {
    return {
      label: "baylor-track-xc",
      config: buildBaylorSidearmConfig()
    };
  }
  if (input === "arizona" || input === "arizona-track-xc" || input === "uofa-track-xc") {
    return {
      label: "arizona-track-xc",
      config: buildArizonaSidearmConfig()
    };
  }
  if (input === "arizona-state" || input === "arizona-state-track-xc" || input === "asu-track-xc") {
    return {
      label: "arizona-state-track-xc",
      config: buildArizonaStateSidearmConfig()
    };
  }
  if (input === "byu" || input === "byu-track-xc") {
    return {
      label: "byu-track-xc",
      config: buildByuSidearmConfig()
    };
  }
  if (input === "colorado" || input === "colorado-track-xc" || input === "cu-boulder-track-xc") {
    return {
      label: "colorado-track-xc",
      config: buildColoradoSidearmConfig()
    };
  }
  if (input === "michigan" || input === "michigan-track-xc" || input === "umich" || input === "umich-track-xc") {
    return {
      label: "michigan-track-xc",
      config: buildMichiganSidearmConfig()
    };
  }
  if (input === "illinois" || input === "illinois-track-xc" || input === "uiuc" || input === "illini-track-xc") {
    return {
      label: "illinois-track-xc",
      config: buildIllinoisSidearmConfig()
    };
  }
  if (input === "indiana" || input === "indiana-track-xc" || input === "iu" || input === "hoosiers-track-xc") {
    return {
      label: "indiana-track-xc",
      config: buildIndianaSidearmConfig()
    };
  }
  if (input === "michigan-state" || input === "michigan-state-track-xc" || input === "msu-track-xc" || input === "spartans-track-xc") {
    return {
      label: "michigan-state-track-xc",
      config: buildMichiganStateSidearmConfig()
    };
  }
  if (input === "northwestern" || input === "northwestern-track-xc" || input === "northwestern-women-track-xc" || input === "wildcats-track-xc") {
    return {
      label: "northwestern-track-xc",
      config: buildNorthwesternSidearmConfig()
    };
  }
  if (input === "new-hampshire" || input === "unh" || input === "unh-track-xc" || input === "new-hampshire-track-xc") {
    return {
      label: "unh-track-xc",
      config: buildUnhSidearmConfig()
    };
  }
  if (input === "njit" || input === "njit-track-xc" || input === "highlanders-njit-track-xc") {
    return {
      label: "njit-track-xc",
      config: buildNjitSidearmConfig()
    };
  }
  if (input === "purdue" || input === "purdue-track-xc" || input === "boilermakers-track-xc") {
    return {
      label: "purdue-track-xc",
      config: buildPurdueSidearmConfig()
    };
  }
  if (input === "rutgers" || input === "rutgers-track-xc" || input === "scarlet-knights-track-xc") {
    return {
      label: "rutgers-track-xc",
      config: buildRutgersSidearmConfig()
    };
  }
  if (input === "iowa" || input === "iowa-track-xc" || input === "hawkeyes-track-xc") {
    return {
      label: "iowa-track-xc",
      config: buildIowaSidearmConfig()
    };
  }
  if (input === "kansas" || input === "kansas-track-xc" || input === "ku-track-xc") {
    return {
      label: "kansas-track-xc",
      config: buildKansasSidearmConfig()
    };
  }
  if (
    input === "iowa-state" ||
    input === "iowa-state-track-xc" ||
    input === "isu-track-xc" ||
    input === "cyclones-track-xc"
  ) {
    return {
      label: "iowa-state-track-xc",
      config: buildIowaStateSidearmConfig()
    };
  }
  if (
    input === "kansas-state" ||
    input === "kansas-state-track-xc" ||
    input === "kstate-track-xc" ||
    input === "wildcats-track-xc"
  ) {
    return {
      label: "kansas-state-track-xc",
      config: buildKansasStateSidearmConfig()
    };
  }
  if (
    input === "tcu" ||
    input === "tcu-track-xc" ||
    input === "texas-christian" ||
    input === "texas-christian-track-xc" ||
    input === "horned-frogs-track-xc"
  ) {
    return {
      label: "tcu-track-xc",
      config: buildTcuSidearmConfig()
    };
  }
  if (input === "houston" || input === "houston-track-xc" || input === "uh-track-xc" || input === "cougars-track-xc") {
    return {
      label: "houston-track-xc",
      config: buildHoustonSidearmConfig()
    };
  }
  if (
    input === "ucf" ||
    input === "ucf-track-xc" ||
    input === "central-florida" ||
    input === "central-florida-track-xc" ||
    input === "knights-track-xc"
  ) {
    return {
      label: "ucf-track-xc",
      config: buildUcfSidearmConfig()
    };
  }
  if (
    input === "cincinnati" ||
    input === "cincinnati-track-xc" ||
    input === "uc" ||
    input === "bearcats-track-xc"
  ) {
    return {
      label: "cincinnati-track-xc",
      config: buildCincinnatiSidearmConfig()
    };
  }
  if (input === "coastal-carolina" || input === "coastal-carolina-track-xc" || input === "chanticleers-track-xc") {
    return {
      label: "coastal-carolina-track-xc",
      config: buildCoastalCarolinaSidearmConfig()
    };
  }
  if (
    input === "west-virginia" ||
    input === "west-virginia-track-xc" ||
    input === "wvu" ||
    input === "mountaineers-track-xc"
  ) {
    return {
      label: "west-virginia-track-xc",
      config: buildWestVirginiaSidearmConfig()
    };
  }
  if (input === "alabama" || input === "alabama-track-xc" || input === "bama" || input === "crimson-tide-track-xc") {
    return {
      label: "alabama-track-xc",
      config: buildAlabamaSidearmConfig()
    };
  }
  if (input === "florida" || input === "florida-track-xc" || input === "uf" || input === "gators-track-xc") {
    return {
      label: "florida-track-xc",
      config: buildFloridaSidearmConfig()
    };
  }
  if (input === "lsu" || input === "lsu-track-xc" || input === "tigers-track-xc") {
    return {
      label: "lsu-track-xc",
      config: buildLsuSidearmConfig()
    };
  }
  if (input === "tennessee" || input === "tennessee-track-xc" || input === "utk" || input === "vols-track-xc") {
    return {
      label: "tennessee-track-xc",
      config: buildTennesseeSidearmConfig()
    };
  }
  if (input === "texas" || input === "texas-track-xc" || input === "ut-austin" || input === "longhorns-track-xc") {
    return {
      label: "texas-track-xc",
      config: buildTexasSidearmConfig()
    };
  }
  if (
    input === "texas-am" ||
    input === "texas-am-track-xc" ||
    input === "tamu" ||
    input === "aggies-track-xc"
  ) {
    return {
      label: "texas-am-track-xc",
      config: buildTexasAmSidearmConfig()
    };
  }
  if (input === "maryland" || input === "maryland-track-xc" || input === "umd-track-xc" || input === "terps-track-xc") {
    return {
      label: "maryland-track-xc",
      config: buildMarylandSidearmConfig()
    };
  }
  if (input === "oklahoma-state" || input === "oklahoma-state-track-xc" || input === "osu-cowboys-track-xc") {
    return {
      label: "oklahoma-state-track-xc",
      config: buildOklahomaStateSidearmConfig()
    };
  }
  if (
    input === "oklahoma" ||
    input === "oklahoma-track-xc" ||
    input === "sooners-track-xc"
  ) {
    return {
      label: "oklahoma-track-xc",
      config: buildOklahomaSidearmConfig()
    };
  }
  if (input === "minnesota" || input === "minnesota-track-xc" || input === "umn" || input === "gophers-track-xc") {
    return {
      label: "minnesota-track-xc",
      config: buildMinnesotaSidearmConfig()
    };
  }
  if (input === "utah" || input === "utah-track-xc" || input === "utes-track-xc") {
    return {
      label: "utah-track-xc",
      config: buildUtahSidearmConfig()
    };
  }
  if (input === "texas-tech" || input === "texas-tech-track-xc" || input === "ttu-track-xc" || input === "red-raiders-track-xc") {
    return {
      label: "texas-tech-track-xc",
      config: buildTexasTechSidearmConfig()
    };
  }
  if (input === "nebraska" || input === "nebraska-track-xc" || input === "unl" || input === "huskers-track-xc") {
    return {
      label: "nebraska-track-xc",
      config: buildNebraskaSidearmConfig()
    };
  }
  if (input === "wisconsin" || input === "wisconsin-track-xc" || input === "uw-madison" || input === "uw-madison-track-xc") {
    return {
      label: "wisconsin-track-xc",
      config: buildWisconsinSidearmConfig()
    };
  }
  if (input === "washington" || input === "washington-track-xc" || input === "uw" || input === "uw-track-xc") {
    return {
      label: "washington-track-xc",
      config: buildWashingtonSidearmConfig()
    };
  }
  if (input === "washington-state" || input === "washington-state-track-xc" || input === "wsu" || input === "wsu-track-xc") {
    return {
      label: "washington-state-track-xc",
      config: buildWashingtonStateSidearmConfig()
    };
  }
  if (input === "oregon-state" || input === "oregon-state-track-xc" || input === "beavers-track-xc") {
    return {
      label: "oregon-state-track-xc",
      config: buildOregonStateSidearmConfig()
    };
  }
  if (input === "oregon" || input === "oregon-track-xc" || input === "uo" || input === "uo-track-xc") {
    return {
      label: "oregon-track-xc",
      config: buildOregonSidearmConfig()
    };
  }
  if (input === "ucla" || input === "ucla-track-xc") {
    return {
      label: "ucla-track-xc",
      config: buildUclaSidearmConfig()
    };
  }
  if (input === "uconn" || input === "uconn-track-xc" || input === "connecticut-track-xc") {
    return {
      label: "uconn-track-xc",
      config: buildUConnSidearmConfig()
    };
  }
  if (input === "xavier" || input === "xavier-track-xc" || input === "musketeers-track-xc") {
    return {
      label: "xavier-track-xc",
      config: buildXavierSidearmConfig()
    };
  }
  if (input === "usc" || input === "usc-track-xc" || input === "southern-cal" || input === "southern-cal-track-xc") {
    return {
      label: "usc-track-xc",
      config: buildUscSidearmConfig()
    };
  }
  if (input === "ohio-state" || input === "ohio-state-track-xc" || input === "osu-track-xc" || input === "osu") {
    return {
      label: "ohio-state-track-xc",
      config: buildOhioStateSidearmConfig()
    };
  }
  if (input === "penn-state" || input === "penn-state-track-xc" || input === "psu" || input === "psu-track-xc") {
    return {
      label: "penn-state-track-xc",
      config: buildPennStateSidearmConfig()
    };
  }
  if (input === "seattle" || input === "seattle-track-xc") {
    return {
      label: "seattle-track-xc",
      config: buildSeattleSidearmConfig()
    };
  }
  if (input === "seton-hall" || input === "seton-hall-track-xc" || input === "pirates-track-xc") {
    return {
      label: "seton-hall-track-xc",
      config: buildSetonHallSidearmConfig()
    };
  }
  if (input === "santa-clara" || input === "santa-clara-track-xc") {
    return {
      label: "santa-clara-track-xc",
      config: buildSantaClaraSidearmConfig()
    };
  }
  if (
    input === "st-johns" ||
    input === "st-johns-track-xc" ||
    input === "st-johns-ny-track-xc" ||
    input === "red-storm-track-xc"
  ) {
    return {
      label: "st-johns-track-xc",
      config: buildStJohnsSidearmConfig()
    };
  }
  if (input === "villanova" || input === "villanova-track-xc" || input === "nova-track-xc") {
    return {
      label: "villanova-track-xc",
      config: buildVillanovaSidearmConfig()
    };
  }
  if (
    input === "vanderbilt" ||
    input === "vanderbilt-track-xc" ||
    input === "vandy-track-xc"
  ) {
    return {
      label: "vanderbilt-track-xc",
      config: buildVanderbiltSidearmConfig()
    };
  }
  if (input === "vermont" || input === "vermont-track-xc" || input === "catamounts-track-xc") {
    return {
      label: "vermont-track-xc",
      config: buildVermontSidearmConfig()
    };
  }
  if (
    input === "sacred-heart" ||
    input === "sacred-heart-track-xc" ||
    input === "pioneers-sacred-heart-track-xc"
  ) {
    return {
      label: "sacred-heart-track-xc",
      config: buildSacredHeartSidearmConfig()
    };
  }

  const text = await loadText(input);
  return {
    label: input,
    config: sidearmConfigSchema.parse(JSON.parse(text))
  };
}

async function importPublicProgram(input?: string): Promise<void> {
  const { label, config } = await resolveConfig(input);
  const program = await buildSidearmTrackXcProgramImport(config);
  await importProgramCatalogPayload({ programs: [program] });
  console.log(`Imported public program source: ${label}`);
}

void importPublicProgram(process.argv[2])
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Public program import failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
