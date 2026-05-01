import { StorageMaintenanceService } from "../services/storage-maintenance-service.js";

function getArgValue(args: string[], flag: string): string | undefined {
  const directMatch = args.find((arg) => arg.startsWith(`${flag}=`));
  if (directMatch) {
    return directMatch.slice(flag.length + 1);
  }

  const index = args.indexOf(flag);
  if (index >= 0) {
    return args[index + 1];
  }

  return undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = !args.includes("--apply");
  const minAgeHoursValue = getArgValue(args, "--min-age-hours");
  const bucket = getArgValue(args, "--bucket");
  const minAgeHours =
    typeof minAgeHoursValue === "string" && minAgeHoursValue.trim()
      ? Number(minAgeHoursValue)
      : undefined;

  if (typeof minAgeHours === "number" && Number.isNaN(minAgeHours)) {
    throw new Error("Invalid --min-age-hours value. Provide a numeric hour count.");
  }

  const service = new StorageMaintenanceService();
  const report = await service.cleanupUnreferencedUploads({
    dryRun,
    minAgeHours,
    bucket
  });

  console.log(JSON.stringify(report, null, 2));
}

void main();
