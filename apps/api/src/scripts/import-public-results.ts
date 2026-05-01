import "../env.js";
import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import { prisma } from "../db/client.js";
import {
  buildAmericanTfrrsConfig,
  buildAirForceTfrrsConfig,
  buildAppStateTfrrsConfig,
  buildArmyTfrrsConfig,
  buildBostonCollegeTfrrsConfig,
  buildBostonUniversityTfrrsConfig,
  buildAlabamaTfrrsConfig,
  buildBryantTfrrsConfig,
  buildFairfieldTfrrsConfig,
  buildIonaTfrrsConfig,
  buildMaineTfrrsConfig,
  buildManhattanTfrrsConfig,
  buildMaristTfrrsConfig,
  buildBoiseStateTfrrsConfig,
  buildBinghamtonTfrrsConfig,
  buildArkansasTfrrsConfig,
  buildArkansasStateTfrrsConfig,
  buildAuburnTfrrsConfig,
  buildBaylorTfrrsConfig,
  buildBrownTfrrsConfig,
  buildBucknellTfrrsConfig,
  buildColumbiaTfrrsConfig,
  buildButlerTfrrsConfig,
  buildByuTfrrsConfig,
  buildCaliforniaTfrrsConfig,
  buildColgateTfrrsConfig,
  buildCreightonTfrrsConfig,
  buildDavidsonTfrrsConfig,
  buildDaytonTfrrsConfig,
  buildDartmouthTfrrsConfig,
  buildDuquesneTfrrsConfig,
  buildEastCarolinaTfrrsConfig,
  buildCharlotteTfrrsConfig,
  buildFordhamTfrrsConfig,
  buildFloridaAtlanticTfrrsConfig,
  buildFresnoStateTfrrsConfig,
  buildGeorgeMasonTfrrsConfig,
  buildGeorgeWashingtonTfrrsConfig,
  buildGeorgiaTfrrsConfig,
  buildGeorgiaStateTfrrsConfig,
  buildGeorgiaSouthernTfrrsConfig,
  buildFloridaTfrrsConfig,
  buildClemsonTfrrsConfig,
  buildCincinnatiTfrrsConfig,
  buildCoastalCarolinaTfrrsConfig,
  buildDePaulTfrrsConfig,
  buildHolyCrossTfrrsConfig,
  buildLafayetteTfrrsConfig,
  buildLehighTfrrsConfig,
  buildLoyolaChicagoTfrrsConfig,
  buildLoyolaMarylandTfrrsConfig,
  buildLaSalleTfrrsConfig,
  buildColoradoTfrrsConfig,
  buildColoradoStateTfrrsConfig,
  buildCornellTfrrsConfig,
  buildArizonaTfrrsConfig,
  buildArizonaStateTfrrsConfig,
  buildFloridaStateTfrrsConfig,
  buildDukeTfrrsConfig,
  buildGeorgetownTfrrsConfig,
  buildGeorgiaTechTfrrsConfig,
  buildGonzagaTfrrsConfig,
  buildHarvardTfrrsConfig,
  buildHoustonTfrrsConfig,
  buildIllinoisTfrrsConfig,
  buildIndianaTfrrsConfig,
  buildIowaTfrrsConfig,
  buildIowaStateTfrrsConfig,
  buildKansasTfrrsConfig,
  buildKansasStateTfrrsConfig,
  buildLmuTfrrsConfig,
  buildLouisianaTfrrsConfig,
  buildLsuTfrrsConfig,
  buildLouisvilleTfrrsConfig,
  buildMarylandTfrrsConfig,
  buildMemphisTfrrsConfig,
  buildMarshallTfrrsConfig,
  buildMiamiTfrrsConfig,
  buildMichiganTfrrsConfig,
  buildMichiganStateTfrrsConfig,
  buildMissouriTfrrsConfig,
  buildMississippiStateTfrrsConfig,
  buildMinnesotaTfrrsConfig,
  buildNcStateTfrrsConfig,
  buildNevadaTfrrsConfig,
  buildNebraskaTfrrsConfig,
  buildNewMexicoTfrrsConfig,
  buildNorthwesternTfrrsConfig,
  buildSouthAlabamaTfrrsConfig,
  buildSouthernMissTfrrsConfig,
  buildTexasStateTfrrsConfig,
  buildTroyTfrrsConfig,
  buildNorthTexasTfrrsConfig,
  buildNavyTfrrsConfig,
  buildKentuckyTfrrsConfig,
  buildPennTfrrsConfig,
  buildPennStateTfrrsConfig,
  buildOhioStateTfrrsConfig,
  buildOklahomaTfrrsConfig,
  buildOleMissTfrrsConfig,
  buildNotreDameTfrrsConfig,
  buildOregonTfrrsConfig,
  buildOklahomaStateTfrrsConfig,
  buildPacificTfrrsConfig,
  buildPepperdineTfrrsConfig,
  buildPittTfrrsConfig,
  buildPortlandTfrrsConfig,
  buildPrincetonTfrrsConfig,
  buildProvidenceTfrrsConfig,
  buildPurdueTfrrsConfig,
  buildRichmondTfrrsConfig,
  buildRhodeIslandTfrrsConfig,
  buildRutgersTfrrsConfig,
  buildSanDiegoStateTfrrsConfig,
  buildSantaClaraTfrrsConfig,
  buildSeattleTfrrsConfig,
  buildSetonHallTfrrsConfig,
  buildSmcTfrrsConfig,
  buildSmuTfrrsConfig,
  buildStanfordTfrrsConfig,
  buildSyracuseTfrrsConfig,
  buildTennesseeTfrrsConfig,
  buildTexasTfrrsConfig,
  buildTexasAmTfrrsConfig,
  buildTexasTechTfrrsConfig,
  buildTcuTfrrsConfig,
  buildUcfTfrrsConfig,
  buildTfrrsResultsImport,
  buildUConnTfrrsConfig,
  buildSouthCarolinaTfrrsConfig,
  buildSouthFloridaTfrrsConfig,
  buildStJohnsTfrrsConfig,
  buildUclaTfrrsConfig,
  buildUmassTfrrsConfig,
  buildUncTfrrsConfig,
  buildVanderbiltTfrrsConfig,
  buildVillanovaTfrrsConfig,
  buildVcuTfrrsConfig,
  buildWestVirginiaTfrrsConfig,
  buildTulsaTfrrsConfig,
  buildUabTfrrsConfig,
  buildUAlbanyTfrrsConfig,
  buildUnlvTfrrsConfig,
  buildUtahStateTfrrsConfig,
  buildUtsaTfrrsConfig,
  buildUtahTfrrsConfig,
  buildUscTfrrsConfig,
  buildUsdTfrrsConfig,
  buildUsfTfrrsConfig,
  buildUnhTfrrsConfig,
  buildMarquetteTfrrsConfig,
  buildSanJoseStateTfrrsConfig,
  buildVirginiaTfrrsConfig,
  buildVirginiaTechTfrrsConfig,
  buildWakeForestTfrrsConfig,
  buildWashingtonTfrrsConfig,
  buildWashingtonStateTfrrsConfig,
  buildWichitaStateTfrrsConfig,
  buildWisconsinTfrrsConfig,
  buildWyomingTfrrsConfig,
  buildXavierTfrrsConfig,
  buildYaleTfrrsConfig,
  buildSaintJosephsTfrrsConfig,
  buildSaintLouisTfrrsConfig,
  buildStBonaventureTfrrsConfig,
  buildRiceTfrrsConfig,
  buildTempleTfrrsConfig,
  buildTulaneTfrrsConfig,
  buildUlmTfrrsConfig,
  buildUmbcTfrrsConfig,
  buildUmassLowellTfrrsConfig,
  buildQuinnipiacTfrrsConfig,
  buildRiderTfrrsConfig,
  buildOregonStateTfrrsConfig,
  buildSacredHeartTfrrsConfig,
  type TfrrsResultsImportConfig,
  buildJamesMadisonTfrrsConfig,
  buildVermontTfrrsConfig,
  buildNjitTfrrsConfig
} from "../importers/tfrrs-results-importer.js";
import { importPublicResultsPayload } from "../services/program-results-import-service.js";

const tfrrsConfigSchema = z.object({
  schoolName: z.string().min(1),
  level: z.enum(["college", "pro"]),
  division: z.enum(["ncaa_d1", "ncaa_d2", "ncaa_d3", "naia", "njcaa", "pro"]),
  state: z.string().min(1),
  catalogSource: z.string().min(1).optional(),
  catalogSourceId: z.string().min(1).optional(),
  sourceLabel: z.string().min(1).optional(),
  teamUrls: z.array(z.string().url()).min(1)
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

async function resolveConfig(input?: string): Promise<{ label: string; config: TfrrsResultsImportConfig }> {
  if (!input || input === "pepperdine" || input === "pepperdine-tfrrs") {
    return {
      label: "pepperdine-tfrrs",
      config: buildPepperdineTfrrsConfig()
    };
  }
  if (input === "gonzaga" || input === "gonzaga-tfrrs") {
    return {
      label: "gonzaga-tfrrs",
      config: buildGonzagaTfrrsConfig()
    };
  }
  if (input === "butler" || input === "butler-tfrrs" || input === "butler-bulldogs-tfrrs") {
    return {
      label: "butler-tfrrs",
      config: buildButlerTfrrsConfig()
    };
  }
  if (input === "air-force" || input === "air-force-tfrrs" || input === "falcons-air-force-tfrrs" || input === "usafa-tfrrs") {
    return {
      label: "air-force-tfrrs",
      config: buildAirForceTfrrsConfig()
    };
  }
  if (input === "american" || input === "american-tfrrs" || input === "american-university-tfrrs" || input === "eagles-american-tfrrs") {
    return {
      label: "american-tfrrs",
      config: buildAmericanTfrrsConfig()
    };
  }
  if (input === "albany" || input === "ualbany" || input === "ualbany-tfrrs" || input === "albany-tfrrs") {
    return {
      label: "ualbany-tfrrs",
      config: buildUAlbanyTfrrsConfig()
    };
  }
  if (input === "app-state" || input === "app-state-tfrrs" || input === "appalachian-state" || input === "mountaineers-app-state-tfrrs") {
    return {
      label: "app-state-tfrrs",
      config: buildAppStateTfrrsConfig()
    };
  }
  if (input === "binghamton" || input === "binghamton-tfrrs" || input === "bearcats-binghamton-tfrrs") {
    return {
      label: "binghamton-tfrrs",
      config: buildBinghamtonTfrrsConfig()
    };
  }
  if (input === "bryant" || input === "bryant-tfrrs" || input === "bryant-bulldogs-tfrrs") {
    return {
      label: "bryant-tfrrs",
      config: buildBryantTfrrsConfig()
    };
  }
  if (input === "maine" || input === "maine-tfrrs" || input === "black-bears-maine-tfrrs") {
    return {
      label: "maine-tfrrs",
      config: buildMaineTfrrsConfig()
    };
  }
  if (input === "marist" || input === "marist-tfrrs" || input === "red-foxes-marist-tfrrs") {
    return {
      label: "marist-tfrrs",
      config: buildMaristTfrrsConfig()
    };
  }
  if (input === "fairfield" || input === "fairfield-tfrrs" || input === "stags-fairfield-tfrrs") {
    return {
      label: "fairfield-tfrrs",
      config: buildFairfieldTfrrsConfig()
    };
  }
  if (input === "iona" || input === "iona-tfrrs" || input === "gaels-iona-tfrrs") {
    return {
      label: "iona-tfrrs",
      config: buildIonaTfrrsConfig()
    };
  }
  if (input === "army" || input === "army-tfrrs" || input === "west-point-tfrrs" || input === "black-knights-tfrrs") {
    return {
      label: "army-tfrrs",
      config: buildArmyTfrrsConfig()
    };
  }
  if (input === "arkansas-state" || input === "arkansas-state-tfrrs" || input === "red-wolves-tfrrs") {
    return {
      label: "arkansas-state-tfrrs",
      config: buildArkansasStateTfrrsConfig()
    };
  }
  if (input === "boise-state" || input === "boise-state-tfrrs" || input === "broncos-boise-state-tfrrs") {
    return {
      label: "boise-state-tfrrs",
      config: buildBoiseStateTfrrsConfig()
    };
  }
  if (input === "boston-university" || input === "boston-university-tfrrs" || input === "bu-tfrrs" || input === "terriers-bu-tfrrs") {
    return {
      label: "boston-university-tfrrs",
      config: buildBostonUniversityTfrrsConfig()
    };
  }
  if (input === "colorado-state" || input === "colorado-state-tfrrs" || input === "csu-rams-tfrrs" || input === "rams-colorado-state-tfrrs") {
    return {
      label: "colorado-state-tfrrs",
      config: buildColoradoStateTfrrsConfig()
    };
  }
  if (input === "fresno-state" || input === "fresno-state-tfrrs" || input === "bulldogs-fresno-state-tfrrs") {
    return {
      label: "fresno-state-tfrrs",
      config: buildFresnoStateTfrrsConfig()
    };
  }
  if (input === "memphis" || input === "memphis-tfrrs" || input === "tigers-memphis-tfrrs") {
    return {
      label: "memphis-tfrrs",
      config: buildMemphisTfrrsConfig()
    };
  }
  if (input === "marshall" || input === "marshall-tfrrs" || input === "thundering-herd-tfrrs") {
    return {
      label: "marshall-tfrrs",
      config: buildMarshallTfrrsConfig()
    };
  }
  if (input === "lehigh" || input === "lehigh-tfrrs" || input === "mountain-hawks-tfrrs") {
    return {
      label: "lehigh-tfrrs",
      config: buildLehighTfrrsConfig()
    };
  }
  if (input === "uab" || input === "uab-tfrrs" || input === "blazers-tfrrs") {
    return {
      label: "uab-tfrrs",
      config: buildUabTfrrsConfig()
    };
  }
  if (input === "charlotte" || input === "charlotte-tfrrs" || input === "49ers-tfrrs") {
    return {
      label: "charlotte-tfrrs",
      config: buildCharlotteTfrrsConfig()
    };
  }
  if (input === "north-texas" || input === "north-texas-tfrrs" || input === "unt-tfrrs" || input === "mean-green-tfrrs") {
    return {
      label: "north-texas-tfrrs",
      config: buildNorthTexasTfrrsConfig()
    };
  }
  if (input === "new-mexico" || input === "new-mexico-tfrrs" || input === "lobos-tfrrs" || input === "unm-tfrrs") {
    return {
      label: "new-mexico-tfrrs",
      config: buildNewMexicoTfrrsConfig()
    };
  }
  if (input === "nevada" || input === "nevada-tfrrs" || input === "wolf-pack-tfrrs" || input === "unr-tfrrs") {
    return {
      label: "nevada-tfrrs",
      config: buildNevadaTfrrsConfig()
    };
  }
  if (input === "san-diego-state" || input === "san-diego-state-tfrrs" || input === "aztecs-tfrrs" || input === "sdsu-tfrrs") {
    return {
      label: "san-diego-state-tfrrs",
      config: buildSanDiegoStateTfrrsConfig()
    };
  }
  if (input === "utah-state" || input === "utah-state-tfrrs" || input === "aggies-utah-state-tfrrs" || input === "usu-tfrrs") {
    return {
      label: "utah-state-tfrrs",
      config: buildUtahStateTfrrsConfig()
    };
  }
  if (input === "san-jose-state" || input === "san-jose-state-tfrrs" || input === "spartans-sjsu-tfrrs" || input === "sjsu-tfrrs") {
    return {
      label: "san-jose-state-tfrrs",
      config: buildSanJoseStateTfrrsConfig()
    };
  }
  if (input === "unlv" || input === "unlv-tfrrs" || input === "rebels-unlv-tfrrs") {
    return {
      label: "unlv-tfrrs",
      config: buildUnlvTfrrsConfig()
    };
  }
  if (input === "wyoming" || input === "wyoming-tfrrs" || input === "cowboys-cowgirls-wyoming-tfrrs") {
    return {
      label: "wyoming-tfrrs",
      config: buildWyomingTfrrsConfig()
    };
  }
  if (input === "rice" || input === "rice-tfrrs" || input === "owls-tfrrs") {
    return {
      label: "rice-tfrrs",
      config: buildRiceTfrrsConfig()
    };
  }
  if (input === "florida-atlantic" || input === "florida-atlantic-tfrrs" || input === "fau-tfrrs" || input === "owls-fau-tfrrs") {
    return {
      label: "florida-atlantic-tfrrs",
      config: buildFloridaAtlanticTfrrsConfig()
    };
  }
  if (input === "temple" || input === "temple-tfrrs" || input === "owls-temple-tfrrs") {
    return {
      label: "temple-tfrrs",
      config: buildTempleTfrrsConfig()
    };
  }
  if (input === "tulane" || input === "tulane-tfrrs" || input === "green-wave-tfrrs") {
    return {
      label: "tulane-tfrrs",
      config: buildTulaneTfrrsConfig()
    };
  }
  if (input === "utsa" || input === "utsa-tfrrs" || input === "roadrunners-tfrrs") {
    return {
      label: "utsa-tfrrs",
      config: buildUtsaTfrrsConfig()
    };
  }
  if (input === "wichita-state" || input === "wichita-state-tfrrs" || input === "shockers-tfrrs") {
    return {
      label: "wichita-state-tfrrs",
      config: buildWichitaStateTfrrsConfig()
    };
  }
  if (input === "navy" || input === "navy-tfrrs" || input === "naval-academy-tfrrs" || input === "midshipmen-tfrrs") {
    return {
      label: "navy-tfrrs",
      config: buildNavyTfrrsConfig()
    };
  }
  if (input === "princeton" || input === "princeton-tfrrs" || input === "tigers-princeton-tfrrs") {
    return {
      label: "princeton-tfrrs",
      config: buildPrincetonTfrrsConfig()
    };
  }
  if (input === "yale" || input === "yale-tfrrs" || input === "bulldogs-yale-tfrrs") {
    return {
      label: "yale-tfrrs",
      config: buildYaleTfrrsConfig()
    };
  }
  if (input === "cornell" || input === "cornell-tfrrs" || input === "big-red-tfrrs") {
    return {
      label: "cornell-tfrrs",
      config: buildCornellTfrrsConfig()
    };
  }
  if (input === "brown" || input === "brown-tfrrs" || input === "bears-brown-tfrrs") {
    return {
      label: "brown-tfrrs",
      config: buildBrownTfrrsConfig()
    };
  }
  if (input === "bucknell" || input === "bucknell-tfrrs" || input === "bison-bucknell-tfrrs") {
    return {
      label: "bucknell-tfrrs",
      config: buildBucknellTfrrsConfig()
    };
  }
  if (input === "dartmouth" || input === "dartmouth-tfrrs" || input === "big-green-tfrrs") {
    return {
      label: "dartmouth-tfrrs",
      config: buildDartmouthTfrrsConfig()
    };
  }
  if (input === "columbia" || input === "columbia-tfrrs" || input === "lions-columbia-tfrrs") {
    return {
      label: "columbia-tfrrs",
      config: buildColumbiaTfrrsConfig()
    };
  }
  if (input === "penn" || input === "penn-tfrrs" || input === "upenn-tfrrs" || input === "quakers-tfrrs") {
    return {
      label: "penn-tfrrs",
      config: buildPennTfrrsConfig()
    };
  }
  if (input === "harvard" || input === "harvard-tfrrs" || input === "crimson-tfrrs") {
    return {
      label: "harvard-tfrrs",
      config: buildHarvardTfrrsConfig()
    };
  }
  if (input === "east-carolina" || input === "east-carolina-tfrrs" || input === "ecu-tfrrs" || input === "pirates-tfrrs") {
    return {
      label: "east-carolina-tfrrs",
      config: buildEastCarolinaTfrrsConfig()
    };
  }
  if (input === "south-florida" || input === "south-florida-tfrrs" || input === "usf-bulls-tfrrs" || input === "bulls-tfrrs") {
    return {
      label: "south-florida-tfrrs",
      config: buildSouthFloridaTfrrsConfig()
    };
  }
  if (input === "tulsa" || input === "tulsa-tfrrs" || input === "golden-hurricane-tfrrs") {
    return {
      label: "tulsa-tfrrs",
      config: buildTulsaTfrrsConfig()
    };
  }
  if (input === "la-salle" || input === "la-salle-tfrrs" || input === "lasalle-tfrrs" || input === "explorers-tfrrs") {
    return {
      label: "la-salle-tfrrs",
      config: buildLaSalleTfrrsConfig()
    };
  }
  if (input === "davidson" || input === "davidson-tfrrs" || input === "wildcats-tfrrs") {
    return {
      label: "davidson-tfrrs",
      config: buildDavidsonTfrrsConfig()
    };
  }
  if (input === "fordham" || input === "fordham-tfrrs" || input === "rams-tfrrs") {
    return {
      label: "fordham-tfrrs",
      config: buildFordhamTfrrsConfig()
    };
  }
  if (input === "george-mason" || input === "george-mason-tfrrs" || input === "mason-tfrrs") {
    return {
      label: "george-mason-tfrrs",
      config: buildGeorgeMasonTfrrsConfig()
    };
  }
  if (input === "george-washington" || input === "george-washington-tfrrs" || input === "gw-tfrrs") {
    return {
      label: "george-washington-tfrrs",
      config: buildGeorgeWashingtonTfrrsConfig()
    };
  }
  if (input === "dayton" || input === "dayton-tfrrs" || input === "flyers-tfrrs") {
    return {
      label: "dayton-tfrrs",
      config: buildDaytonTfrrsConfig()
    };
  }
  if (input === "vcu" || input === "vcu-tfrrs" || input === "rams-vcu-tfrrs") {
    return {
      label: "vcu-tfrrs",
      config: buildVcuTfrrsConfig()
    };
  }
  if (input === "st-bonaventure" || input === "st-bonaventure-tfrrs" || input === "bonnies-tfrrs") {
    return {
      label: "st-bonaventure-tfrrs",
      config: buildStBonaventureTfrrsConfig()
    };
  }
  if (input === "loyola-chicago" || input === "loyola-chicago-tfrrs" || input === "loyola-tfrrs" || input === "ramblers-tfrrs") {
    return {
      label: "loyola-chicago-tfrrs",
      config: buildLoyolaChicagoTfrrsConfig()
    };
  }
  if (input === "loyola-maryland" || input === "loyola-maryland-tfrrs" || input === "greyhounds-tfrrs") {
    return {
      label: "loyola-maryland-tfrrs",
      config: buildLoyolaMarylandTfrrsConfig()
    };
  }
  if (input === "saint-josephs" || input === "saint-josephs-tfrrs" || input === "st-joes-tfrrs" || input === "hawks-tfrrs") {
    return {
      label: "saint-josephs-tfrrs",
      config: buildSaintJosephsTfrrsConfig()
    };
  }
  if (input === "saint-louis" || input === "saint-louis-tfrrs" || input === "slu-tfrrs" || input === "billikens-tfrrs") {
    return {
      label: "saint-louis-tfrrs",
      config: buildSaintLouisTfrrsConfig()
    };
  }
  if (input === "rhode-island" || input === "rhode-island-tfrrs" || input === "uri-tfrrs" || input === "rhody-tfrrs") {
    return {
      label: "rhode-island-tfrrs",
      config: buildRhodeIslandTfrrsConfig()
    };
  }
  if (input === "richmond" || input === "richmond-tfrrs" || input === "spiders-tfrrs") {
    return {
      label: "richmond-tfrrs",
      config: buildRichmondTfrrsConfig()
    };
  }
  if (input === "umass" || input === "umass-tfrrs" || input === "umass-amherst-tfrrs" || input === "minutemen-tfrrs") {
    return {
      label: "umass-tfrrs",
      config: buildUmassTfrrsConfig()
    };
  }
  if (input === "umbc" || input === "umbc-tfrrs" || input === "retrievers-tfrrs") {
    return {
      label: "umbc-tfrrs",
      config: buildUmbcTfrrsConfig()
    };
  }
  if (
    input === "umass-lowell" ||
    input === "umass-lowell-tfrrs" ||
    input === "river-hawks-umass-lowell-tfrrs"
  ) {
    return {
      label: "umass-lowell-tfrrs",
      config: buildUmassLowellTfrrsConfig()
    };
  }
  if (input === "quinnipiac" || input === "quinnipiac-tfrrs" || input === "bobcats-quinnipiac-tfrrs") {
    return {
      label: "quinnipiac-tfrrs",
      config: buildQuinnipiacTfrrsConfig()
    };
  }
  if (input === "rider" || input === "rider-tfrrs" || input === "broncs-rider-tfrrs") {
    return {
      label: "rider-tfrrs",
      config: buildRiderTfrrsConfig()
    };
  }
  if (input === "manhattan" || input === "manhattan-tfrrs" || input === "jaspers-manhattan-tfrrs") {
    return {
      label: "manhattan-tfrrs",
      config: buildManhattanTfrrsConfig()
    };
  }
  if (input === "duquesne" || input === "duquesne-tfrrs" || input === "dukes-tfrrs") {
    return {
      label: "duquesne-tfrrs",
      config: buildDuquesneTfrrsConfig()
    };
  }
  if (input === "creighton" || input === "creighton-tfrrs" || input === "bluejays-tfrrs") {
    return {
      label: "creighton-tfrrs",
      config: buildCreightonTfrrsConfig()
    };
  }
  if (input === "arkansas" || input === "arkansas-tfrrs" || input === "razorbacks-tfrrs" || input === "uark-tfrrs") {
    return {
      label: "arkansas-tfrrs",
      config: buildArkansasTfrrsConfig()
    };
  }
  if (input === "auburn" || input === "auburn-tfrrs" || input === "auburn-tigers-tfrrs") {
    return {
      label: "auburn-tfrrs",
      config: buildAuburnTfrrsConfig()
    };
  }
  if (input === "georgia" || input === "georgia-tfrrs" || input === "uga" || input === "uga-tfrrs") {
    return {
      label: "georgia-tfrrs",
      config: buildGeorgiaTfrrsConfig()
    };
  }
  if (input === "georgia-state" || input === "georgia-state-tfrrs" || input === "panthers-tfrrs") {
    return {
      label: "georgia-state-tfrrs",
      config: buildGeorgiaStateTfrrsConfig()
    };
  }
  if (input === "georgia-southern" || input === "georgia-southern-tfrrs" || input === "eagles-georgia-southern-tfrrs") {
    return {
      label: "georgia-southern-tfrrs",
      config: buildGeorgiaSouthernTfrrsConfig()
    };
  }
  if (input === "south-alabama" || input === "south-alabama-tfrrs" || input === "jaguars-tfrrs") {
    return {
      label: "south-alabama-tfrrs",
      config: buildSouthAlabamaTfrrsConfig()
    };
  }
  if (input === "southern-miss" || input === "southern-miss-tfrrs" || input === "southern-mississippi-tfrrs" || input === "golden-eagles-tfrrs") {
    return {
      label: "southern-miss-tfrrs",
      config: buildSouthernMissTfrrsConfig()
    };
  }
  if (input === "texas-state" || input === "texas-state-tfrrs" || input === "bobcats-tfrrs") {
    return {
      label: "texas-state-tfrrs",
      config: buildTexasStateTfrrsConfig()
    };
  }
  if (input === "troy" || input === "troy-tfrrs" || input === "trojans-tfrrs") {
    return {
      label: "troy-tfrrs",
      config: buildTroyTfrrsConfig()
    };
  }
  if (
    input === "james-madison" ||
    input === "james-madison-tfrrs" ||
    input === "jmu-tfrrs" ||
    input === "dukes-tfrrs"
  ) {
    return {
      label: "james-madison-tfrrs",
      config: buildJamesMadisonTfrrsConfig()
    };
  }
  if (
    input === "louisiana" ||
    input === "louisiana-tfrrs" ||
    input === "ragin-cajuns-tfrrs" ||
    input === "louisiana-lafayette-tfrrs"
  ) {
    return {
      label: "louisiana-tfrrs",
      config: buildLouisianaTfrrsConfig()
    };
  }
  if (input === "ulm" || input === "ulm-tfrrs" || input === "warhawks-tfrrs") {
    return {
      label: "ulm-tfrrs",
      config: buildUlmTfrrsConfig()
    };
  }
  if (input === "kentucky" || input === "kentucky-tfrrs" || input === "uky" || input === "uky-tfrrs") {
    return {
      label: "kentucky-tfrrs",
      config: buildKentuckyTfrrsConfig()
    };
  }
  if (
    input === "south-carolina" ||
    input === "south-carolina-tfrrs" ||
    input === "uofsc" ||
    input === "uofsc-tfrrs" ||
    input === "gamecocks-tfrrs"
  ) {
    return {
      label: "south-carolina-tfrrs",
      config: buildSouthCarolinaTfrrsConfig()
    };
  }
  if (input === "usf" || input === "usf-tfrrs") {
    return {
      label: "usf-tfrrs",
      config: buildUsfTfrrsConfig()
    };
  }
  if (input === "duke" || input === "duke-tfrrs") {
    return {
      label: "duke-tfrrs",
      config: buildDukeTfrrsConfig()
    };
  }
  if (input === "lmu" || input === "lmu-tfrrs") {
    return {
      label: "lmu-tfrrs",
      config: buildLmuTfrrsConfig()
    };
  }
  if (input === "depaul" || input === "depaul-tfrrs" || input === "depaul-blue-demons-tfrrs") {
    return {
      label: "depaul-tfrrs",
      config: buildDePaulTfrrsConfig()
    };
  }
  if (input === "marquette" || input === "marquette-tfrrs" || input === "golden-eagles-tfrrs") {
    return {
      label: "marquette-tfrrs",
      config: buildMarquetteTfrrsConfig()
    };
  }
  if (input === "louisville" || input === "louisville-tfrrs") {
    return {
      label: "louisville-tfrrs",
      config: buildLouisvilleTfrrsConfig()
    };
  }
  if (
    input === "mississippi-state" ||
    input === "mississippi-state-tfrrs" ||
    input === "ms-state" ||
    input === "hailstate-tfrrs"
  ) {
    return {
      label: "mississippi-state-tfrrs",
      config: buildMississippiStateTfrrsConfig()
    };
  }
  if (input === "ole-miss" || input === "ole-miss-tfrrs" || input === "mississippi" || input === "olemiss-tfrrs") {
    return {
      label: "ole-miss-tfrrs",
      config: buildOleMissTfrrsConfig()
    };
  }
  if (
    input === "missouri" ||
    input === "missouri-tfrrs" ||
    input === "mizzou" ||
    input === "mizzou-tfrrs"
  ) {
    return {
      label: "missouri-tfrrs",
      config: buildMissouriTfrrsConfig()
    };
  }
  if (input === "florida-state" || input === "florida-state-tfrrs" || input === "fsu" || input === "fsu-tfrrs") {
    return {
      label: "florida-state-tfrrs",
      config: buildFloridaStateTfrrsConfig()
    };
  }
  if (input === "virginia-tech" || input === "virginia-tech-tfrrs" || input === "vt" || input === "vt-tfrrs") {
    return {
      label: "virginia-tech-tfrrs",
      config: buildVirginiaTechTfrrsConfig()
    };
  }
  if (input === "unc" || input === "unc-tfrrs" || input === "north-carolina" || input === "north-carolina-tfrrs") {
    return {
      label: "unc-tfrrs",
      config: buildUncTfrrsConfig()
    };
  }
  if (input === "notre-dame" || input === "notre-dame-tfrrs" || input === "nd" || input === "nd-tfrrs") {
    return {
      label: "notre-dame-tfrrs",
      config: buildNotreDameTfrrsConfig()
    };
  }
  if (input === "boston-college" || input === "boston-college-tfrrs" || input === "bc" || input === "bc-tfrrs") {
    return {
      label: "boston-college-tfrrs",
      config: buildBostonCollegeTfrrsConfig()
    };
  }
  if (input === "syracuse" || input === "syracuse-tfrrs" || input === "cuse" || input === "cuse-tfrrs") {
    return {
      label: "syracuse-tfrrs",
      config: buildSyracuseTfrrsConfig()
    };
  }
  if (input === "clemson" || input === "clemson-tfrrs") {
    return {
      label: "clemson-tfrrs",
      config: buildClemsonTfrrsConfig()
    };
  }
  if (input === "nc-state" || input === "nc-state-tfrrs" || input === "ncsu" || input === "ncsu-tfrrs") {
    return {
      label: "nc-state-tfrrs",
      config: buildNcStateTfrrsConfig()
    };
  }
  if (input === "pitt" || input === "pitt-tfrrs" || input === "pittsburgh" || input === "pittsburgh-tfrrs") {
    return {
      label: "pitt-tfrrs",
      config: buildPittTfrrsConfig()
    };
  }
  if (input === "miami" || input === "miami-tfrrs" || input === "miami-fl" || input === "miami-fl-tfrrs") {
    return {
      label: "miami-tfrrs",
      config: buildMiamiTfrrsConfig()
    };
  }
  if (input === "wake-forest" || input === "wake-forest-tfrrs" || input === "wake" || input === "wake-tfrrs") {
    return {
      label: "wake-forest-tfrrs",
      config: buildWakeForestTfrrsConfig()
    };
  }
  if (input === "california" || input === "california-tfrrs" || input === "cal" || input === "cal-tfrrs") {
    return {
      label: "california-tfrrs",
      config: buildCaliforniaTfrrsConfig()
    };
  }
  if (input === "colgate" || input === "colgate-tfrrs" || input === "raiders-colgate-tfrrs") {
    return {
      label: "colgate-tfrrs",
      config: buildColgateTfrrsConfig()
    };
  }
  if (input === "smu" || input === "smu-tfrrs" || input === "southern-methodist" || input === "southern-methodist-tfrrs") {
    return {
      label: "smu-tfrrs",
      config: buildSmuTfrrsConfig()
    };
  }
  if (input === "virginia" || input === "virginia-tfrrs" || input === "uva" || input === "uva-tfrrs") {
    return {
      label: "virginia-tfrrs",
      config: buildVirginiaTfrrsConfig()
    };
  }
  if (input === "georgia-tech" || input === "georgia-tech-tfrrs" || input === "gatech" || input === "gt-tfrrs") {
    return {
      label: "georgia-tech-tfrrs",
      config: buildGeorgiaTechTfrrsConfig()
    };
  }
  if (input === "georgetown" || input === "georgetown-tfrrs" || input === "hoyas-tfrrs") {
    return {
      label: "georgetown-tfrrs",
      config: buildGeorgetownTfrrsConfig()
    };
  }
  if (input === "holy-cross" || input === "holy-cross-tfrrs" || input === "college-of-the-holy-cross-tfrrs" || input === "crusaders-tfrrs") {
    return {
      label: "holy-cross-tfrrs",
      config: buildHolyCrossTfrrsConfig()
    };
  }
  if (input === "lafayette" || input === "lafayette-tfrrs" || input === "leopards-tfrrs") {
    return {
      label: "lafayette-tfrrs",
      config: buildLafayetteTfrrsConfig()
    };
  }
  if (input === "stanford" || input === "stanford-tfrrs") {
    return {
      label: "stanford-tfrrs",
      config: buildStanfordTfrrsConfig()
    };
  }
  if (input === "baylor" || input === "baylor-tfrrs") {
    return {
      label: "baylor-tfrrs",
      config: buildBaylorTfrrsConfig()
    };
  }
  if (input === "arizona" || input === "arizona-tfrrs" || input === "uofa-tfrrs") {
    return {
      label: "arizona-tfrrs",
      config: buildArizonaTfrrsConfig()
    };
  }
  if (input === "arizona-state" || input === "arizona-state-tfrrs" || input === "asu-tfrrs") {
    return {
      label: "arizona-state-tfrrs",
      config: buildArizonaStateTfrrsConfig()
    };
  }
  if (input === "byu" || input === "byu-tfrrs") {
    return {
      label: "byu-tfrrs",
      config: buildByuTfrrsConfig()
    };
  }
  if (input === "colorado" || input === "colorado-tfrrs" || input === "cu-boulder-tfrrs") {
    return {
      label: "colorado-tfrrs",
      config: buildColoradoTfrrsConfig()
    };
  }
  if (input === "michigan" || input === "michigan-tfrrs" || input === "umich" || input === "umich-tfrrs") {
    return {
      label: "michigan-tfrrs",
      config: buildMichiganTfrrsConfig()
    };
  }
  if (input === "illinois" || input === "illinois-tfrrs" || input === "uiuc" || input === "illini-tfrrs") {
    return {
      label: "illinois-tfrrs",
      config: buildIllinoisTfrrsConfig()
    };
  }
  if (input === "indiana" || input === "indiana-tfrrs" || input === "iu" || input === "hoosiers-tfrrs") {
    return {
      label: "indiana-tfrrs",
      config: buildIndianaTfrrsConfig()
    };
  }
  if (input === "michigan-state" || input === "michigan-state-tfrrs" || input === "msu" || input === "spartans-tfrrs") {
    return {
      label: "michigan-state-tfrrs",
      config: buildMichiganStateTfrrsConfig()
    };
  }
  if (input === "northwestern" || input === "northwestern-tfrrs" || input === "northwestern-women-tfrrs" || input === "wildcats-tfrrs") {
    return {
      label: "northwestern-tfrrs",
      config: buildNorthwesternTfrrsConfig()
    };
  }
  if (input === "new-hampshire" || input === "unh" || input === "unh-tfrrs" || input === "new-hampshire-tfrrs") {
    return {
      label: "unh-tfrrs",
      config: buildUnhTfrrsConfig()
    };
  }
  if (input === "njit" || input === "njit-tfrrs" || input === "highlanders-njit-tfrrs") {
    return {
      label: "njit-tfrrs",
      config: buildNjitTfrrsConfig()
    };
  }
  if (input === "purdue" || input === "purdue-tfrrs" || input === "boilermakers-tfrrs") {
    return {
      label: "purdue-tfrrs",
      config: buildPurdueTfrrsConfig()
    };
  }
  if (input === "rutgers" || input === "rutgers-tfrrs" || input === "scarlet-knights-tfrrs") {
    return {
      label: "rutgers-tfrrs",
      config: buildRutgersTfrrsConfig()
    };
  }
  if (input === "iowa" || input === "iowa-tfrrs" || input === "hawkeyes-tfrrs") {
    return {
      label: "iowa-tfrrs",
      config: buildIowaTfrrsConfig()
    };
  }
  if (input === "kansas" || input === "kansas-tfrrs" || input === "ku-tfrrs") {
    return {
      label: "kansas-tfrrs",
      config: buildKansasTfrrsConfig()
    };
  }
  if (
    input === "iowa-state" ||
    input === "iowa-state-tfrrs" ||
    input === "isu-tfrrs" ||
    input === "cyclones-tfrrs"
  ) {
    return {
      label: "iowa-state-tfrrs",
      config: buildIowaStateTfrrsConfig()
    };
  }
  if (
    input === "kansas-state" ||
    input === "kansas-state-tfrrs" ||
    input === "kstate-tfrrs" ||
    input === "wildcats-tfrrs"
  ) {
    return {
      label: "kansas-state-tfrrs",
      config: buildKansasStateTfrrsConfig()
    };
  }
  if (
    input === "tcu" ||
    input === "tcu-tfrrs" ||
    input === "texas-christian" ||
    input === "texas-christian-tfrrs" ||
    input === "horned-frogs-tfrrs"
  ) {
    return {
      label: "tcu-tfrrs",
      config: buildTcuTfrrsConfig()
    };
  }
  if (input === "houston" || input === "houston-tfrrs" || input === "uh-tfrrs" || input === "cougars-tfrrs") {
    return {
      label: "houston-tfrrs",
      config: buildHoustonTfrrsConfig()
    };
  }
  if (
    input === "ucf" ||
    input === "ucf-tfrrs" ||
    input === "central-florida" ||
    input === "central-florida-tfrrs" ||
    input === "knights-tfrrs"
  ) {
    return {
      label: "ucf-tfrrs",
      config: buildUcfTfrrsConfig()
    };
  }
  if (
    input === "cincinnati" ||
    input === "cincinnati-tfrrs" ||
    input === "uc" ||
    input === "bearcats-tfrrs"
  ) {
    return {
      label: "cincinnati-tfrrs",
      config: buildCincinnatiTfrrsConfig()
    };
  }
  if (input === "coastal-carolina" || input === "coastal-carolina-tfrrs" || input === "chanticleers-tfrrs") {
    return {
      label: "coastal-carolina-tfrrs",
      config: buildCoastalCarolinaTfrrsConfig()
    };
  }
  if (
    input === "west-virginia" ||
    input === "west-virginia-tfrrs" ||
    input === "wvu" ||
    input === "mountaineers-tfrrs"
  ) {
    return {
      label: "west-virginia-tfrrs",
      config: buildWestVirginiaTfrrsConfig()
    };
  }
  if (input === "alabama" || input === "alabama-tfrrs" || input === "bama" || input === "crimson-tide-tfrrs") {
    return {
      label: "alabama-tfrrs",
      config: buildAlabamaTfrrsConfig()
    };
  }
  if (input === "florida" || input === "florida-tfrrs" || input === "uf" || input === "gators-tfrrs") {
    return {
      label: "florida-tfrrs",
      config: buildFloridaTfrrsConfig()
    };
  }
  if (input === "lsu" || input === "lsu-tfrrs" || input === "tigers-tfrrs") {
    return {
      label: "lsu-tfrrs",
      config: buildLsuTfrrsConfig()
    };
  }
  if (input === "tennessee" || input === "tennessee-tfrrs" || input === "utk" || input === "vols-tfrrs") {
    return {
      label: "tennessee-tfrrs",
      config: buildTennesseeTfrrsConfig()
    };
  }
  if (input === "texas" || input === "texas-tfrrs" || input === "ut-austin" || input === "longhorns-tfrrs") {
    return {
      label: "texas-tfrrs",
      config: buildTexasTfrrsConfig()
    };
  }
  if (
    input === "texas-am" ||
    input === "texas-am-tfrrs" ||
    input === "tamu" ||
    input === "aggies-tfrrs"
  ) {
    return {
      label: "texas-am-tfrrs",
      config: buildTexasAmTfrrsConfig()
    };
  }
  if (input === "maryland" || input === "maryland-tfrrs" || input === "umd" || input === "terps-tfrrs") {
    return {
      label: "maryland-tfrrs",
      config: buildMarylandTfrrsConfig()
    };
  }
  if (input === "oklahoma-state" || input === "oklahoma-state-tfrrs" || input === "osu-cowboys-tfrrs") {
    return {
      label: "oklahoma-state-tfrrs",
      config: buildOklahomaStateTfrrsConfig()
    };
  }
  if (
    input === "oklahoma" ||
    input === "oklahoma-tfrrs" ||
    input === "sooners-tfrrs"
  ) {
    return {
      label: "oklahoma-tfrrs",
      config: buildOklahomaTfrrsConfig()
    };
  }
  if (input === "minnesota" || input === "minnesota-tfrrs" || input === "umn" || input === "gophers-tfrrs") {
    return {
      label: "minnesota-tfrrs",
      config: buildMinnesotaTfrrsConfig()
    };
  }
  if (input === "utah" || input === "utah-tfrrs" || input === "utes-tfrrs") {
    return {
      label: "utah-tfrrs",
      config: buildUtahTfrrsConfig()
    };
  }
  if (input === "texas-tech" || input === "texas-tech-tfrrs" || input === "ttu-tfrrs" || input === "red-raiders-tfrrs") {
    return {
      label: "texas-tech-tfrrs",
      config: buildTexasTechTfrrsConfig()
    };
  }
  if (input === "nebraska" || input === "nebraska-tfrrs" || input === "unl" || input === "huskers-tfrrs") {
    return {
      label: "nebraska-tfrrs",
      config: buildNebraskaTfrrsConfig()
    };
  }
  if (input === "wisconsin" || input === "wisconsin-tfrrs" || input === "uw-madison" || input === "uw-madison-tfrrs") {
    return {
      label: "wisconsin-tfrrs",
      config: buildWisconsinTfrrsConfig()
    };
  }
  if (input === "washington" || input === "washington-tfrrs" || input === "uw" || input === "uw-tfrrs") {
    return {
      label: "washington-tfrrs",
      config: buildWashingtonTfrrsConfig()
    };
  }
  if (input === "washington-state" || input === "washington-state-tfrrs" || input === "wsu" || input === "wsu-tfrrs") {
    return {
      label: "washington-state-tfrrs",
      config: buildWashingtonStateTfrrsConfig()
    };
  }
  if (input === "oregon-state" || input === "oregon-state-tfrrs" || input === "beavers-tfrrs") {
    return {
      label: "oregon-state-tfrrs",
      config: buildOregonStateTfrrsConfig()
    };
  }
  if (input === "oregon" || input === "oregon-tfrrs" || input === "uo" || input === "uo-tfrrs") {
    return {
      label: "oregon-tfrrs",
      config: buildOregonTfrrsConfig()
    };
  }
  if (input === "ucla" || input === "ucla-tfrrs") {
    return {
      label: "ucla-tfrrs",
      config: buildUclaTfrrsConfig()
    };
  }
  if (input === "uconn" || input === "uconn-tfrrs" || input === "connecticut-tfrrs") {
    return {
      label: "uconn-tfrrs",
      config: buildUConnTfrrsConfig()
    };
  }
  if (input === "xavier" || input === "xavier-tfrrs" || input === "musketeers-tfrrs") {
    return {
      label: "xavier-tfrrs",
      config: buildXavierTfrrsConfig()
    };
  }
  if (input === "usc" || input === "usc-tfrrs" || input === "southern-cal" || input === "southern-cal-tfrrs") {
    return {
      label: "usc-tfrrs",
      config: buildUscTfrrsConfig()
    };
  }
  if (input === "ohio-state" || input === "ohio-state-tfrrs" || input === "osu" || input === "osu-tfrrs") {
    return {
      label: "ohio-state-tfrrs",
      config: buildOhioStateTfrrsConfig()
    };
  }
  if (input === "penn-state" || input === "penn-state-tfrrs" || input === "psu" || input === "psu-tfrrs") {
    return {
      label: "penn-state-tfrrs",
      config: buildPennStateTfrrsConfig()
    };
  }
  if (input === "smc" || input === "smc-tfrrs") {
    return {
      label: "smc-tfrrs",
      config: buildSmcTfrrsConfig()
    };
  }
  if (input === "portland" || input === "portland-tfrrs") {
    return {
      label: "portland-tfrrs",
      config: buildPortlandTfrrsConfig()
    };
  }
  if (input === "usd" || input === "usd-tfrrs") {
    return {
      label: "usd-tfrrs",
      config: buildUsdTfrrsConfig()
    };
  }
  if (input === "pacific" || input === "pacific-tfrrs") {
    return {
      label: "pacific-tfrrs",
      config: buildPacificTfrrsConfig()
    };
  }
  if (input === "providence" || input === "providence-tfrrs" || input === "friars-tfrrs") {
    return {
      label: "providence-tfrrs",
      config: buildProvidenceTfrrsConfig()
    };
  }
  if (input === "seattle" || input === "seattle-tfrrs") {
    return {
      label: "seattle-tfrrs",
      config: buildSeattleTfrrsConfig()
    };
  }
  if (input === "seton-hall" || input === "seton-hall-tfrrs" || input === "pirates-tfrrs") {
    return {
      label: "seton-hall-tfrrs",
      config: buildSetonHallTfrrsConfig()
    };
  }
  if (input === "santa-clara" || input === "santa-clara-tfrrs") {
    return {
      label: "santa-clara-tfrrs",
      config: buildSantaClaraTfrrsConfig()
    };
  }
  if (
    input === "st-johns" ||
    input === "st-johns-tfrrs" ||
    input === "st-johns-ny-tfrrs" ||
    input === "red-storm-tfrrs"
  ) {
    return {
      label: "st-johns-tfrrs",
      config: buildStJohnsTfrrsConfig()
    };
  }
  if (input === "villanova" || input === "villanova-tfrrs" || input === "nova-tfrrs") {
    return {
      label: "villanova-tfrrs",
      config: buildVillanovaTfrrsConfig()
    };
  }
  if (
    input === "vanderbilt" ||
    input === "vanderbilt-tfrrs" ||
    input === "vandy-tfrrs"
  ) {
    return {
      label: "vanderbilt-tfrrs",
      config: buildVanderbiltTfrrsConfig()
    };
  }
  if (input === "vermont" || input === "vermont-tfrrs" || input === "catamounts-tfrrs") {
    return {
      label: "vermont-tfrrs",
      config: buildVermontTfrrsConfig()
    };
  }
  if (
    input === "sacred-heart" ||
    input === "sacred-heart-tfrrs" ||
    input === "pioneers-sacred-heart-tfrrs"
  ) {
    return {
      label: "sacred-heart-tfrrs",
      config: buildSacredHeartTfrrsConfig()
    };
  }

  const text = await loadText(input);
  return {
    label: input,
    config: tfrrsConfigSchema.parse(JSON.parse(text))
  };
}

async function importPublicResults(input?: string): Promise<void> {
  const { label, config } = await resolveConfig(input);
  const payload = await buildTfrrsResultsImport(config);
  const summary = await importPublicResultsPayload(payload);
  console.log(
    `Imported public results source: ${label} | matched members: ${summary.matchedMembers} | created members: ${summary.createdMembers} | imported marks: ${summary.importedMarks}`
  );
}

void importPublicResults(process.argv[2])
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Public results import failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
