import { MODEL_CHOICES, Options } from "./types";

export function printHelp(): void {
  console.log(`Usage:
  npm run transcribe -- <video-or-audio> [more files...]

Options:
  -m, --model <name>          Whisper model: tiny, base, small, medium, large, large-v3-turbo
                              Default: small
  -l, --language <code>       Language hint: ru, en, uk. Omit for auto-detect (or uses metadata).
                              Explicitly setting this prevents unwanted translation.
  -o, --output-dir <dir>      Where to write .txt, .srt, and .json files.
                              Default: transcripts
  --model-cache <dir>         Where downloaded models are stored.
                              Default: .whisper-cache-node
  --audio-stream <index>      Only transcribe one audio stream. Omit to transcribe all audio tracks.
  --estimate-only             Print duration and time estimate without transcribing.
  --translate                 Translate speech to English instead of transcribing original language.
  -h, --help                  Show this help.

Examples:
  npm run transcribe -- video.mp4 --model small
  npm run transcribe -- video.mov --language ru
  npm run transcribe -- video.mov --audio-stream 1
`);
}

function requireValue(option: string, value: string | undefined): string {
  if (!value || value.startsWith("-")) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

export function parseArgs(argv: string[]): Options {
  const options: Options = {
    inputs: [],
    model: "small",
    outputDir: "transcripts",
    modelCache: ".whisper-cache-node",
    translate: false,
    estimateOnly: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];

    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    }

    if (arg === "-m" || arg === "--model") {
      options.model = requireValue(arg, next);
      index += 1;
      continue;
    }

    if (arg === "-l" || arg === "--language") {
      options.language = requireValue(arg, next);
      index += 1;
      continue;
    }

    if (arg === "-o" || arg === "--output-dir") {
      options.outputDir = requireValue(arg, next);
      index += 1;
      continue;
    }

    if (arg === "--model-cache") {
      options.modelCache = requireValue(arg, next);
      index += 1;
      continue;
    }

    if (arg === "--audio-stream") {
      options.audioStream = Number.parseInt(requireValue(arg, next), 10);
      if (!Number.isInteger(options.audioStream) || options.audioStream < 0) {
        throw new Error("--audio-stream must be a non-negative integer");
      }
      index += 1;
      continue;
    }

    if (arg === "--translate") {
      options.translate = true;
      continue;
    }

    if (arg === "--estimate-only") {
      options.estimateOnly = true;
      continue;
    }

    if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    }

    options.inputs.push(arg);
  }

  if (options.inputs.length === 0) {
    throw new Error("Pass at least one video or audio file.");
  }

  if (!MODEL_CHOICES.has(options.model)) {
    throw new Error(`Unsupported model '${options.model}'. Try tiny, base, small, medium, or large-v3-turbo.`);
  }

  return options;
}
