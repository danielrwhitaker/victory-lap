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
  buildDukeSidearmConfig,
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
  buildBostonUniversitySidearmConfig,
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
  buildCincinnatiSidearmConfig,
  buildCoastalCarolinaSidearmConfig,
  buildDePaulSidearmConfig,
  buildHolyCrossSidearmConfig,
  buildLafayetteSidearmConfig,
  buildLehighSidearmConfig,
  buildLoyolaChicagoSidearmConfig,
  buildLoyolaMarylandSidearmConfig,
  buildColoradoSidearmConfig,
  buildColoradoStateSidearmConfig,
  buildCornellSidearmConfig,
  buildArizonaSidearmConfig,
  buildArizonaStateSidearmConfig,
  buildFloridaSidearmConfig,
  buildGeorgiaTechSidearmConfig,
  buildGeorgetownSidearmConfig,
  buildGonzagaSidearmConfig,
  buildHarvardSidearmConfig,
  buildHoustonSidearmConfig,
  buildIllinoisSidearmConfig,
  buildIndianaSidearmConfig,
  buildIowaSidearmConfig,
  buildIowaStateSidearmConfig,
  buildKansasSidearmConfig,
  buildKansasStateSidearmConfig,
  buildLaSalleSidearmConfig,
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
  buildStanfordSidearmConfig,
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
  buildWestVirginiaSidearmConfig,
  buildSidearmTrackXcProgramImport,
  buildVanderbiltSidearmConfig,
  buildVillanovaSidearmConfig,
  buildVcuSidearmConfig,
  buildTulsaSidearmConfig,
  buildUabSidearmConfig,
  buildUAlbanySidearmConfig,
  buildUnlvSidearmConfig,
  buildUtahStateSidearmConfig,
  buildUtsaSidearmConfig,
  buildUclaSidearmConfig,
  buildUmassSidearmConfig,
  buildUnhSidearmConfig,
  buildUsdSidearmConfig,
  buildUscSidearmConfig,
  buildUtahSidearmConfig,
  buildUsfSidearmConfig,
  buildMarquetteSidearmConfig,
  buildSanJoseStateSidearmConfig,
  buildVirginiaSidearmConfig,
  buildWakeForestSidearmConfig,
  buildWashingtonSidearmConfig,
  buildWashingtonStateSidearmConfig,
  buildWichitaStateSidearmConfig,
  buildWisconsinSidearmConfig,
  buildWyomingSidearmConfig,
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
  type SidearmTrackXcImportConfig,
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
  verificationStatus: z.enum(["pending", "verified", "rejected"]).optional(),
  coachStaff: z.array(
    z.object({
      name: z.string().min(1),
      title: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional()
    })
  ).optional()
});

const registrySchema = z.object({
  sources: z.array(
    z.object({
      label: z.string().min(1),
      type: z.enum(["preset", "config"]),
      value: z.string().min(1)
    })
  ).min(1)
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

async function resolveConfig(type: "preset" | "config", value: string): Promise<SidearmTrackXcImportConfig> {
  if (type === "preset") {
    if (value === "pepperdine" || value === "pepperdine-track-xc") {
      return buildPepperdineSidearmConfig();
    }
    if (value === "gonzaga" || value === "gonzaga-track-xc") {
      return buildGonzagaSidearmConfig();
    }
    if (value === "butler" || value === "butler-track-xc" || value === "butler-bulldogs-track-xc") {
      return buildButlerSidearmConfig();
    }
    if (value === "air-force" || value === "air-force-track-xc" || value === "falcons-air-force-track-xc" || value === "usafa-track-xc") {
      return buildAirForceSidearmConfig();
    }
    if (value === "american" || value === "american-track-xc" || value === "american-university-track-xc" || value === "eagles-american-track-xc") {
      return buildAmericanSidearmConfig();
    }
    if (value === "albany" || value === "ualbany" || value === "ualbany-track-xc" || value === "albany-track-xc") {
      return buildUAlbanySidearmConfig();
    }
    if (value === "app-state" || value === "app-state-track-xc" || value === "appalachian-state" || value === "mountaineers-app-state-track-xc") {
      return buildAppStateSidearmConfig();
    }
    if (value === "binghamton" || value === "binghamton-track-xc" || value === "bearcats-binghamton-track-xc") {
      return buildBinghamtonSidearmConfig();
    }
      if (value === "bryant" || value === "bryant-track-xc" || value === "bryant-bulldogs-track-xc") {
        return buildBryantSidearmConfig();
      }
      if (value === "maine" || value === "maine-track-xc" || value === "black-bears-maine-track-xc") {
        return buildMaineSidearmConfig();
      }
      if (value === "marist" || value === "marist-track-xc" || value === "red-foxes-marist-track-xc") {
        return buildMaristSidearmConfig();
      }
      if (value === "fairfield" || value === "fairfield-track-xc" || value === "stags-fairfield-track-xc") {
        return buildFairfieldSidearmConfig();
      }
      if (value === "iona" || value === "iona-track-xc" || value === "gaels-iona-track-xc") {
        return buildIonaSidearmConfig();
      }
      if (value === "army" || value === "army-track-xc" || value === "west-point-track-xc" || value === "black-knights-track-xc") {
        return buildArmySidearmConfig();
      }
    if (value === "arkansas-state" || value === "arkansas-state-track-xc" || value === "red-wolves-track-xc") {
      return buildArkansasStateSidearmConfig();
    }
    if (value === "boise-state" || value === "boise-state-track-xc" || value === "broncos-boise-state-track-xc") {
      return buildBoiseStateSidearmConfig();
    }
    if (value === "boston-university" || value === "boston-university-track-xc" || value === "bu-track-xc" || value === "terriers-bu-track-xc") {
      return buildBostonUniversitySidearmConfig();
    }
    if (value === "colorado-state" || value === "colorado-state-track-xc" || value === "csu-rams-track-xc" || value === "rams-colorado-state-track-xc") {
      return buildColoradoStateSidearmConfig();
    }
    if (value === "fresno-state" || value === "fresno-state-track-xc" || value === "bulldogs-fresno-state-track-xc") {
      return buildFresnoStateSidearmConfig();
    }
    if (value === "memphis" || value === "memphis-track-xc" || value === "tigers-memphis-track-xc") {
      return buildMemphisSidearmConfig();
    }
    if (value === "marshall" || value === "marshall-track-xc" || value === "thundering-herd-track-xc") {
      return buildMarshallSidearmConfig();
    }
    if (value === "lehigh" || value === "lehigh-track-xc" || value === "mountain-hawks-track-xc") {
      return buildLehighSidearmConfig();
    }
    if (value === "uab" || value === "uab-track-xc" || value === "blazers-track-xc") {
      return buildUabSidearmConfig();
    }
    if (value === "charlotte" || value === "charlotte-track-xc" || value === "49ers-track-xc") {
      return buildCharlotteSidearmConfig();
    }
    if (value === "north-texas" || value === "north-texas-track-xc" || value === "unt-track-xc" || value === "mean-green-track-xc") {
      return buildNorthTexasSidearmConfig();
    }
    if (value === "new-mexico" || value === "new-mexico-track-xc" || value === "lobos-track-xc" || value === "unm-track-xc") {
      return buildNewMexicoSidearmConfig();
    }
    if (value === "nevada" || value === "nevada-track-xc" || value === "wolf-pack-track-xc" || value === "unr-track-xc") {
      return buildNevadaSidearmConfig();
    }
    if (value === "san-diego-state" || value === "san-diego-state-track-xc" || value === "aztecs-track-xc" || value === "sdsu-track-xc") {
      return buildSanDiegoStateSidearmConfig();
    }
    if (value === "utah-state" || value === "utah-state-track-xc" || value === "aggies-utah-state-track-xc" || value === "usu-track-xc") {
      return buildUtahStateSidearmConfig();
    }
    if (value === "san-jose-state" || value === "san-jose-state-track-xc" || value === "spartans-sjsu-track-xc" || value === "sjsu-track-xc") {
      return buildSanJoseStateSidearmConfig();
    }
    if (value === "unlv" || value === "unlv-track-xc" || value === "rebels-unlv-track-xc") {
      return buildUnlvSidearmConfig();
    }
    if (value === "wyoming" || value === "wyoming-track-xc" || value === "cowboys-cowgirls-wyoming-track-xc") {
      return buildWyomingSidearmConfig();
    }
    if (value === "rice" || value === "rice-track-xc" || value === "owls-track-xc") {
      return buildRiceSidearmConfig();
    }
    if (value === "florida-atlantic" || value === "florida-atlantic-track-xc" || value === "fau-track-xc" || value === "owls-fau-track-xc") {
      return buildFloridaAtlanticSidearmConfig();
    }
    if (value === "temple" || value === "temple-track-xc" || value === "owls-temple-track-xc") {
      return buildTempleSidearmConfig();
    }
    if (value === "tulane" || value === "tulane-track-xc" || value === "green-wave-track-xc") {
      return buildTulaneSidearmConfig();
    }
    if (value === "utsa" || value === "utsa-track-xc" || value === "roadrunners-track-xc") {
      return buildUtsaSidearmConfig();
    }
    if (value === "wichita-state" || value === "wichita-state-track-xc" || value === "shockers-track-xc") {
      return buildWichitaStateSidearmConfig();
    }
    if (value === "navy" || value === "navy-track-xc" || value === "naval-academy-track-xc" || value === "midshipmen-track-xc") {
      return buildNavySidearmConfig();
    }
    if (value === "princeton" || value === "princeton-track-xc" || value === "tigers-princeton-track-xc") {
      return buildPrincetonSidearmConfig();
    }
    if (value === "yale" || value === "yale-track-xc" || value === "bulldogs-yale-track-xc") {
      return buildYaleSidearmConfig();
    }
    if (value === "cornell" || value === "cornell-track-xc" || value === "big-red-track-xc") {
      return buildCornellSidearmConfig();
    }
    if (value === "brown" || value === "brown-track-xc" || value === "bears-brown-track-xc") {
      return buildBrownSidearmConfig();
    }
    if (value === "bucknell" || value === "bucknell-track-xc" || value === "bison-bucknell-track-xc") {
      return buildBucknellSidearmConfig();
    }
    if (value === "dartmouth" || value === "dartmouth-track-xc" || value === "big-green-track-xc") {
      return buildDartmouthSidearmConfig();
    }
    if (value === "columbia" || value === "columbia-track-xc" || value === "lions-columbia-track-xc") {
      return buildColumbiaSidearmConfig();
    }
    if (value === "penn" || value === "penn-track-xc" || value === "upenn" || value === "quakers-track-xc") {
      return buildPennSidearmConfig();
    }
    if (value === "harvard" || value === "harvard-track-xc" || value === "crimson-track-xc") {
      return buildHarvardSidearmConfig();
    }
    if (value === "east-carolina" || value === "east-carolina-track-xc" || value === "ecu-track-xc" || value === "pirates-track-xc") {
      return buildEastCarolinaSidearmConfig();
    }
    if (value === "south-florida" || value === "south-florida-track-xc" || value === "usf-bulls-track-xc" || value === "bulls-track-xc") {
      return buildSouthFloridaSidearmConfig();
    }
    if (value === "tulsa" || value === "tulsa-track-xc" || value === "golden-hurricane-track-xc") {
      return buildTulsaSidearmConfig();
    }
    if (value === "la-salle" || value === "la-salle-track-xc" || value === "lasalle-track-xc" || value === "explorers-track-xc") {
      return buildLaSalleSidearmConfig();
    }
    if (value === "davidson" || value === "davidson-track-xc" || value === "wildcats-track-xc") {
      return buildDavidsonSidearmConfig();
    }
    if (value === "fordham" || value === "fordham-track-xc" || value === "rams-track-xc") {
      return buildFordhamSidearmConfig();
    }
    if (value === "george-mason" || value === "george-mason-track-xc" || value === "mason-track-xc") {
      return buildGeorgeMasonSidearmConfig();
    }
    if (value === "george-washington" || value === "george-washington-track-xc" || value === "gw-track-xc") {
      return buildGeorgeWashingtonSidearmConfig();
    }
    if (value === "dayton" || value === "dayton-track-xc" || value === "flyers-track-xc") {
      return buildDaytonSidearmConfig();
    }
    if (value === "vcu" || value === "vcu-track-xc" || value === "rams-vcu-track-xc") {
      return buildVcuSidearmConfig();
    }
    if (value === "st-bonaventure" || value === "st-bonaventure-track-xc" || value === "bonnies-track-xc") {
      return buildStBonaventureSidearmConfig();
    }
    if (value === "loyola-chicago" || value === "loyola-chicago-track-xc" || value === "loyola-track-xc" || value === "ramblers-track-xc") {
      return buildLoyolaChicagoSidearmConfig();
    }
    if (value === "loyola-maryland" || value === "loyola-maryland-track-xc" || value === "greyhounds-track-xc") {
      return buildLoyolaMarylandSidearmConfig();
    }
    if (value === "saint-josephs" || value === "saint-josephs-track-xc" || value === "st-joes-track-xc" || value === "hawks-track-xc") {
      return buildSaintJosephsSidearmConfig();
    }
    if (value === "saint-louis" || value === "saint-louis-track-xc" || value === "slu-track-xc" || value === "billikens-track-xc") {
      return buildSaintLouisSidearmConfig();
    }
    if (value === "rhode-island" || value === "rhode-island-track-xc" || value === "uri-track-xc" || value === "rhody-track-xc") {
      return buildRhodeIslandSidearmConfig();
    }
    if (value === "richmond" || value === "richmond-track-xc" || value === "spiders-track-xc") {
      return buildRichmondSidearmConfig();
    }
    if (value === "umass" || value === "umass-track-xc" || value === "umass-amherst-track-xc" || value === "minutemen-track-xc") {
      return buildUmassSidearmConfig();
    }
      if (value === "umbc" || value === "umbc-track-xc" || value === "retrievers-track-xc") {
        return buildUmbcSidearmConfig();
      }
      if (
        value === "umass-lowell" ||
        value === "umass-lowell-track-xc" ||
        value === "river-hawks-umass-lowell-track-xc"
      ) {
        return buildUmassLowellSidearmConfig();
      }
      if (value === "quinnipiac" || value === "quinnipiac-track-xc" || value === "bobcats-quinnipiac-track-xc") {
        return buildQuinnipiacSidearmConfig();
      }
      if (value === "rider" || value === "rider-track-xc" || value === "broncs-rider-track-xc") {
        return buildRiderSidearmConfig();
      }
      if (value === "manhattan" || value === "manhattan-track-xc" || value === "jaspers-manhattan-track-xc") {
        return buildManhattanSidearmConfig();
      }
    if (value === "duquesne" || value === "duquesne-track-xc" || value === "dukes-track-xc") {
      return buildDuquesneSidearmConfig();
    }
    if (value === "creighton" || value === "creighton-track-xc" || value === "bluejays-track-xc") {
      return buildCreightonSidearmConfig();
    }
    if (value === "arkansas" || value === "arkansas-track-xc" || value === "razorbacks-track-xc" || value === "uark-track-xc") {
      return buildArkansasSidearmConfig();
    }
    if (value === "auburn" || value === "auburn-track-xc" || value === "auburn-tigers-track-xc") {
      return buildAuburnSidearmConfig();
    }
    if (value === "georgia" || value === "georgia-track-xc" || value === "uga" || value === "uga-track-xc") {
      return buildGeorgiaSidearmConfig();
    }
    if (value === "georgia-state" || value === "georgia-state-track-xc" || value === "panthers-track-xc") {
      return buildGeorgiaStateSidearmConfig();
    }
    if (value === "georgia-southern" || value === "georgia-southern-track-xc" || value === "eagles-georgia-southern-track-xc") {
      return buildGeorgiaSouthernSidearmConfig();
    }
    if (value === "south-alabama" || value === "south-alabama-track-xc" || value === "jaguars-track-xc") {
      return buildSouthAlabamaSidearmConfig();
    }
    if (value === "southern-miss" || value === "southern-miss-track-xc" || value === "southern-mississippi-track-xc" || value === "golden-eagles-track-xc") {
      return buildSouthernMissSidearmConfig();
    }
    if (value === "texas-state" || value === "texas-state-track-xc" || value === "bobcats-track-xc") {
      return buildTexasStateSidearmConfig();
    }
    if (value === "troy" || value === "troy-track-xc" || value === "trojans-track-xc") {
      return buildTroySidearmConfig();
    }
    if (
      value === "james-madison" ||
      value === "james-madison-track-xc" ||
      value === "jmu-track-xc" ||
      value === "dukes-track-xc"
    ) {
      return buildJamesMadisonSidearmConfig();
    }
    if (
      value === "louisiana" ||
      value === "louisiana-track-xc" ||
      value === "ragin-cajuns-track-xc" ||
      value === "louisiana-lafayette-track-xc"
    ) {
      return buildLouisianaSidearmConfig();
    }
    if (value === "ulm" || value === "ulm-track-xc" || value === "warhawks-track-xc") {
      return buildUlmSidearmConfig();
    }
    if (value === "kentucky" || value === "kentucky-track-xc" || value === "uky" || value === "uky-track-xc") {
      return buildKentuckySidearmConfig();
    }
    if (
      value === "south-carolina" ||
      value === "south-carolina-track-xc" ||
      value === "uofsc" ||
      value === "uofsc-track-xc" ||
      value === "gamecocks-track-xc"
    ) {
      return buildSouthCarolinaSidearmConfig();
    }
    if (value === "usf" || value === "usf-track-xc") {
      return buildUsfSidearmConfig();
    }
    if (value === "lmu" || value === "lmu-track-xc") {
      return buildLmuSidearmConfig();
    }
    if (value === "depaul" || value === "depaul-track-xc" || value === "depaul-blue-demons-track-xc") {
      return buildDePaulSidearmConfig();
    }
    if (value === "marquette" || value === "marquette-track-xc" || value === "golden-eagles-track-xc") {
      return buildMarquetteSidearmConfig();
    }
    if (value === "smc" || value === "smc-track-xc") {
      return buildSmcSidearmConfig();
    }
    if (value === "portland" || value === "portland-track-xc") {
      return buildPortlandSidearmConfig();
    }
    if (value === "usd" || value === "usd-track-xc") {
      return buildUsdSidearmConfig();
    }
    if (value === "pacific" || value === "pacific-track-xc") {
      return buildPacificSidearmConfig();
    }
    if (value === "providence" || value === "providence-track-xc" || value === "friars-track-xc") {
      return buildProvidenceSidearmConfig();
    }
    if (value === "duke" || value === "duke-track-xc") {
      return buildDukeSidearmConfig();
    }
    if (value === "louisville" || value === "louisville-track-xc") {
      return buildLouisvilleSidearmConfig();
    }
    if (
      value === "mississippi-state" ||
      value === "mississippi-state-track-xc" ||
      value === "ms-state" ||
      value === "hailstate-track-xc"
    ) {
      return buildMississippiStateSidearmConfig();
    }
    if (value === "ole-miss" || value === "ole-miss-track-xc" || value === "mississippi" || value === "olemiss-track-xc") {
      return buildOleMissSidearmConfig();
    }
    if (
      value === "missouri" ||
      value === "missouri-track-xc" ||
      value === "mizzou" ||
      value === "mizzou-track-xc"
    ) {
      return buildMissouriSidearmConfig();
    }
    if (value === "nc-state" || value === "nc-state-track-xc" || value === "ncsu" || value === "ncsu-track-xc") {
      return buildNcStateSidearmConfig();
    }
    if (value === "pitt" || value === "pitt-track-xc" || value === "pittsburgh" || value === "pittsburgh-track-xc") {
      return buildPittSidearmConfig();
    }
    if (value === "miami" || value === "miami-track-xc" || value === "miami-fl" || value === "miami-fl-track-xc") {
      return buildMiamiSidearmConfig();
    }
    if (value === "wake-forest" || value === "wake-forest-track-xc" || value === "wake" || value === "wake-track-xc") {
      return buildWakeForestSidearmConfig();
    }
    if (value === "california" || value === "california-track-xc" || value === "cal" || value === "cal-track-xc") {
      return buildCaliforniaSidearmConfig();
    }
    if (value === "colgate" || value === "colgate-track-xc" || value === "raiders-colgate-track-xc") {
      return buildColgateSidearmConfig();
    }
    if (value === "smu" || value === "smu-track-xc" || value === "southern-methodist" || value === "southern-methodist-track-xc") {
      return buildSmuSidearmConfig();
    }
    if (value === "virginia" || value === "virginia-track-xc" || value === "uva" || value === "uva-track-xc") {
      return buildVirginiaSidearmConfig();
    }
    if (value === "georgia-tech" || value === "georgia-tech-track-xc" || value === "gatech" || value === "gt-track-xc") {
      return buildGeorgiaTechSidearmConfig();
    }
    if (value === "georgetown" || value === "georgetown-track-xc" || value === "hoyas-track-xc") {
      return buildGeorgetownSidearmConfig();
    }
    if (value === "holy-cross" || value === "holy-cross-track-xc" || value === "college-of-the-holy-cross-track-xc" || value === "crusaders-track-xc") {
      return buildHolyCrossSidearmConfig();
    }
    if (value === "lafayette" || value === "lafayette-track-xc" || value === "leopards-track-xc") {
      return buildLafayetteSidearmConfig();
    }
    if (value === "stanford" || value === "stanford-track-xc") {
      return buildStanfordSidearmConfig();
    }
    if (value === "baylor" || value === "baylor-track-xc") {
      return buildBaylorSidearmConfig();
    }
    if (value === "arizona" || value === "arizona-track-xc" || value === "uofa-track-xc") {
      return buildArizonaSidearmConfig();
    }
    if (value === "arizona-state" || value === "arizona-state-track-xc" || value === "asu-track-xc") {
      return buildArizonaStateSidearmConfig();
    }
    if (value === "byu" || value === "byu-track-xc") {
      return buildByuSidearmConfig();
    }
    if (value === "colorado" || value === "colorado-track-xc" || value === "cu-boulder-track-xc") {
      return buildColoradoSidearmConfig();
    }
    if (value === "michigan" || value === "michigan-track-xc" || value === "umich" || value === "umich-track-xc") {
      return buildMichiganSidearmConfig();
    }
    if (value === "illinois" || value === "illinois-track-xc" || value === "uiuc" || value === "illini-track-xc") {
      return buildIllinoisSidearmConfig();
    }
    if (value === "indiana" || value === "indiana-track-xc" || value === "iu" || value === "hoosiers-track-xc") {
      return buildIndianaSidearmConfig();
    }
    if (value === "michigan-state" || value === "michigan-state-track-xc" || value === "msu-track-xc" || value === "spartans-track-xc") {
      return buildMichiganStateSidearmConfig();
    }
    if (value === "northwestern" || value === "northwestern-track-xc" || value === "northwestern-women-track-xc" || value === "wildcats-track-xc") {
      return buildNorthwesternSidearmConfig();
    }
    if (value === "new-hampshire" || value === "unh" || value === "unh-track-xc" || value === "new-hampshire-track-xc") {
      return buildUnhSidearmConfig();
    }
    if (value === "njit" || value === "njit-track-xc" || value === "highlanders-njit-track-xc") {
      return buildNjitSidearmConfig();
    }
    if (value === "purdue" || value === "purdue-track-xc" || value === "boilermakers-track-xc") {
      return buildPurdueSidearmConfig();
    }
    if (value === "rutgers" || value === "rutgers-track-xc" || value === "scarlet-knights-track-xc") {
      return buildRutgersSidearmConfig();
    }
    if (value === "iowa" || value === "iowa-track-xc" || value === "hawkeyes-track-xc") {
      return buildIowaSidearmConfig();
    }
    if (value === "kansas" || value === "kansas-track-xc" || value === "ku-track-xc") {
      return buildKansasSidearmConfig();
    }
    if (
      value === "iowa-state" ||
      value === "iowa-state-track-xc" ||
      value === "isu-track-xc" ||
      value === "cyclones-track-xc"
    ) {
      return buildIowaStateSidearmConfig();
    }
    if (
      value === "kansas-state" ||
      value === "kansas-state-track-xc" ||
      value === "kstate-track-xc" ||
      value === "wildcats-track-xc"
    ) {
      return buildKansasStateSidearmConfig();
    }
    if (
      value === "tcu" ||
      value === "tcu-track-xc" ||
      value === "texas-christian" ||
      value === "texas-christian-track-xc" ||
      value === "horned-frogs-track-xc"
    ) {
      return buildTcuSidearmConfig();
    }
    if (value === "houston" || value === "houston-track-xc" || value === "uh-track-xc" || value === "cougars-track-xc") {
      return buildHoustonSidearmConfig();
    }
    if (
      value === "ucf" ||
      value === "ucf-track-xc" ||
      value === "central-florida" ||
      value === "central-florida-track-xc" ||
      value === "knights-track-xc"
    ) {
      return buildUcfSidearmConfig();
    }
    if (
      value === "cincinnati" ||
      value === "cincinnati-track-xc" ||
      value === "uc" ||
      value === "bearcats-track-xc"
    ) {
      return buildCincinnatiSidearmConfig();
    }
    if (value === "coastal-carolina" || value === "coastal-carolina-track-xc" || value === "chanticleers-track-xc") {
      return buildCoastalCarolinaSidearmConfig();
    }
    if (
      value === "west-virginia" ||
      value === "west-virginia-track-xc" ||
      value === "wvu" ||
      value === "mountaineers-track-xc"
    ) {
      return buildWestVirginiaSidearmConfig();
    }
    if (value === "alabama" || value === "alabama-track-xc" || value === "bama" || value === "crimson-tide-track-xc") {
      return buildAlabamaSidearmConfig();
    }
    if (value === "florida" || value === "florida-track-xc" || value === "uf" || value === "gators-track-xc") {
      return buildFloridaSidearmConfig();
    }
    if (value === "lsu" || value === "lsu-track-xc" || value === "tigers-track-xc") {
      return buildLsuSidearmConfig();
    }
    if (value === "tennessee" || value === "tennessee-track-xc" || value === "utk" || value === "vols-track-xc") {
      return buildTennesseeSidearmConfig();
    }
    if (value === "texas" || value === "texas-track-xc" || value === "ut-austin" || value === "longhorns-track-xc") {
      return buildTexasSidearmConfig();
    }
    if (
      value === "texas-am" ||
      value === "texas-am-track-xc" ||
      value === "tamu" ||
      value === "aggies-track-xc"
    ) {
      return buildTexasAmSidearmConfig();
    }
    if (value === "maryland" || value === "maryland-track-xc" || value === "umd-track-xc" || value === "terps-track-xc") {
      return buildMarylandSidearmConfig();
    }
    if (value === "oklahoma-state" || value === "oklahoma-state-track-xc" || value === "osu-cowboys-track-xc") {
      return buildOklahomaStateSidearmConfig();
    }
    if (
      value === "oklahoma" ||
      value === "oklahoma-track-xc" ||
      value === "sooners-track-xc"
    ) {
      return buildOklahomaSidearmConfig();
    }
    if (value === "minnesota" || value === "minnesota-track-xc" || value === "umn" || value === "gophers-track-xc") {
      return buildMinnesotaSidearmConfig();
    }
    if (value === "utah" || value === "utah-track-xc" || value === "utes-track-xc") {
      return buildUtahSidearmConfig();
    }
    if (value === "texas-tech" || value === "texas-tech-track-xc" || value === "ttu-track-xc" || value === "red-raiders-track-xc") {
      return buildTexasTechSidearmConfig();
    }
    if (value === "nebraska" || value === "nebraska-track-xc" || value === "unl" || value === "huskers-track-xc") {
      return buildNebraskaSidearmConfig();
    }
    if (value === "wisconsin" || value === "wisconsin-track-xc" || value === "uw-madison" || value === "uw-madison-track-xc") {
      return buildWisconsinSidearmConfig();
    }
    if (value === "washington" || value === "washington-track-xc" || value === "uw" || value === "uw-track-xc") {
      return buildWashingtonSidearmConfig();
    }
    if (value === "washington-state" || value === "washington-state-track-xc" || value === "wsu" || value === "wsu-track-xc") {
      return buildWashingtonStateSidearmConfig();
    }
    if (value === "oregon-state" || value === "oregon-state-track-xc" || value === "beavers-track-xc") {
      return buildOregonStateSidearmConfig();
    }
    if (value === "oregon" || value === "oregon-track-xc" || value === "uo" || value === "uo-track-xc") {
      return buildOregonSidearmConfig();
    }
    if (value === "ucla" || value === "ucla-track-xc") {
      return buildUclaSidearmConfig();
    }
    if (value === "uconn" || value === "uconn-track-xc" || value === "connecticut-track-xc") {
      return buildUConnSidearmConfig();
    }
    if (value === "xavier" || value === "xavier-track-xc" || value === "musketeers-track-xc") {
      return buildXavierSidearmConfig();
    }
    if (value === "usc" || value === "usc-track-xc" || value === "southern-cal" || value === "southern-cal-track-xc") {
      return buildUscSidearmConfig();
    }
    if (value === "ohio-state" || value === "ohio-state-track-xc" || value === "osu" || value === "osu-track-xc") {
      return buildOhioStateSidearmConfig();
    }
    if (value === "penn-state" || value === "penn-state-track-xc" || value === "psu" || value === "psu-track-xc") {
      return buildPennStateSidearmConfig();
    }
    if (value === "seattle" || value === "seattle-track-xc") {
      return buildSeattleSidearmConfig();
    }
    if (value === "seton-hall" || value === "seton-hall-track-xc" || value === "pirates-track-xc") {
      return buildSetonHallSidearmConfig();
    }
    if (value === "santa-clara" || value === "santa-clara-track-xc") {
      return buildSantaClaraSidearmConfig();
    }
    if (
      value === "st-johns" ||
      value === "st-johns-track-xc" ||
      value === "st-johns-ny-track-xc" ||
      value === "red-storm-track-xc"
    ) {
      return buildStJohnsSidearmConfig();
    }
    if (value === "villanova" || value === "villanova-track-xc" || value === "nova-track-xc") {
      return buildVillanovaSidearmConfig();
    }
    if (
      value === "vanderbilt" ||
      value === "vanderbilt-track-xc" ||
      value === "vandy-track-xc"
    ) {
      return buildVanderbiltSidearmConfig();
    }
      if (value === "vermont" || value === "vermont-track-xc" || value === "catamounts-track-xc") {
        return buildVermontSidearmConfig();
      }
      if (
        value === "sacred-heart" ||
        value === "sacred-heart-track-xc" ||
        value === "pioneers-sacred-heart-track-xc"
      ) {
        return buildSacredHeartSidearmConfig();
      }

    throw new Error(`Unknown public program preset: ${value}`);
  }

  return sidearmConfigSchema.parse(JSON.parse(await loadText(value)));
}

async function importRegistry(input?: string): Promise<void> {
  const registryPath = input ?? "./apps/api/src/data/public-program-registry.sample.json";
  const registry = registrySchema.parse(JSON.parse(await loadText(registryPath)));
  let importedCount = 0;

  for (const source of registry.sources) {
    const config = await resolveConfig(source.type, source.value);
    const program = await buildSidearmTrackXcProgramImport(config);
    await importProgramCatalogPayload({ programs: [program] });
    importedCount += 1;
    console.log(`Imported public program source: ${source.label}`);
  }

  console.log(`Imported ${importedCount} public program source${importedCount === 1 ? "" : "s"} from registry ${registryPath}`);
}

void importRegistry(process.argv[2])
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Public program registry import failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
