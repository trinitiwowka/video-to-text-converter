import { parseArgs } from "./args";
import { transcribeFile } from "./whisper";

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  for (const input of options.inputs) {
    await transcribeFile(input, options);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
