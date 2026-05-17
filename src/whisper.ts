import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { nodewhisper } from "nodejs-whisper";
import { AudioStream, DialogueLine, GeneratedFiles, Options, WhisperJson } from "./types";
import { extractAudio, readMediaInfo } from "./ffmpeg";
import {
  fileStem,
  formatDuration,
  formatTimestamp,
  trackLabel,
  trackStem,
} from "./utils";

export function moveGeneratedFiles(audioPath: string, outputDir: string, stem: string): GeneratedFiles {
  const sourceDir = resolve(audioPath, "..");
  const sourceName = basename(audioPath);
  const generatedFiles = readdirSync(sourceDir).filter((file) => file.startsWith(`${sourceName}.`));
  const result: GeneratedFiles = {};

  for (const file of generatedFiles) {
    const extension = extname(file);
    if (![".txt", ".srt", ".json", ".vtt"].includes(extension)) {
      continue;
    }

    const from = join(sourceDir, file);
    const to = join(outputDir, `${stem}${extension}`);
    renameSync(from, to);
    console.log(`  ${extension.slice(1)}: ${to}`);

    if (extension === ".txt") {
      result.txt = to;
    } else if (extension === ".srt") {
      result.srt = to;
    } else if (extension === ".json") {
      result.json = to;
    }
  }

  return result;
}

export function readDialogueLines(jsonPath: string, audioStream: AudioStream): DialogueLine[] {
  const parsed = JSON.parse(readFileSync(jsonPath, "utf8")) as WhisperJson;

  return (parsed.transcription ?? [])
    .map((segment) => ({
      startMs: segment.offsets?.from ?? 0,
      endMs: segment.offsets?.to ?? segment.offsets?.from ?? 0,
      trackLabel: trackLabel(audioStream),
      text: (segment.text ?? "").trim(),
    }))
    .filter((line) => line.text.length > 0);
}

export function writeCombinedDialogue(outputDir: string, stem: string, lines: DialogueLine[]): string {
  const outputPath = join(outputDir, `${stem}.dialogue.txt`);

  // Deduplicate lines that have the same time and text across different tracks
  const uniqueLines: DialogueLine[] = [];
  const seen = new Set<string>();

  const sorted = [...lines].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs || a.trackLabel.localeCompare(b.trackLabel));

  for (const line of sorted) {
    const key = `${line.startMs}-${line.endMs}-${line.text}`;
    if (!seen.has(key)) {
      uniqueLines.push(line);
      seen.add(key);
    }
  }

  const body = uniqueLines
    .map((line) => `[${formatTimestamp(line.startMs)} - ${formatTimestamp(line.endMs)}] ${line.trackLabel}: ${line.text}`)
    .join("\n");

  writeFileSync(outputPath, `${body}\n`, "utf8");
  return outputPath;
}

export function modelEstimateRange(model: string): [number, number] {
  if (model.startsWith("tiny")) {
    return [0.1, 0.25];
  }
  if (model.startsWith("base")) {
    return [0.2, 0.5];
  }
  if (model.startsWith("small")) {
    return [0.6, 1.3];
  }
  if (model.startsWith("medium")) {
    return [1.4, 3.0];
  }
  if (model.includes("turbo")) {
    return [0.45, 1.1];
  }
  return [3.0, 6.0];
}

export function printEstimate(durationSeconds: number, streamCount: number, model: string): void {
  const [minFactor, maxFactor] = modelEstimateRange(model);
  const totalAudioSeconds = durationSeconds * streamCount;

  console.log(`Audio duration: ${formatDuration(durationSeconds)} x ${streamCount} track(s) = ${formatDuration(totalAudioSeconds)}`);
  console.log(`Rough estimate for model '${model}': ${formatDuration(totalAudioSeconds * minFactor)} - ${formatDuration(totalAudioSeconds * maxFactor)}`);
}

export async function transcribeTrack(
  inputPath: string,
  outputDir: string,
  modelCache: string,
  audioStream: AudioStream,
  options: Options,
): Promise<DialogueLine[]> {
  const stem = trackStem(inputPath, options.model, audioStream);
  const audioPath = join(outputDir, `${stem}.wav`);

  console.log(`\nExtracting ${trackLabel(audioStream)} -> ${audioPath}`);
  await extractAudio(inputPath, audioPath, audioStream.audioIndex);

  console.log(`Transcribing ${trackLabel(audioStream)}...`);
  const language = options.language || audioStream.language;
  if (language) {
    console.log(`Using language: ${language}`);
  } else {
    console.log("Language not specified, Whisper will auto-detect.");
  }

  await nodewhisper(audioPath, {
    modelName: options.model,
    autoDownloadModelName: options.model,
    modelRootPath: modelCache,
    removeWavFileAfterTranscription: false,
    withCuda: false,
    whisperOptions: {
      outputInText: true,
      outputInSrt: true,
      outputInJson: true,
      translateToEnglish: options.translate,
      noGpu: true,
      ...(language ? { language } : {}),
    },
  });

  const generated = moveGeneratedFiles(audioPath, outputDir, stem);
  return generated.json ? readDialogueLines(generated.json, audioStream) : [];
}

export async function transcribeFile(input: string, options: Options): Promise<void> {
  const inputPath = resolve(input);
  const outputDir = resolve(options.outputDir);
  const modelCache = resolve(options.modelCache);

  if (!existsSync(inputPath)) {
    console.error(`Skip: ${inputPath} does not exist`);
    return;
  }

  mkdirSync(outputDir, { recursive: true });
  mkdirSync(modelCache, { recursive: true });

  const mediaInfo = await readMediaInfo(inputPath);
  const selectedStreams = options.audioStream === undefined
    ? mediaInfo.audioStreams
    : mediaInfo.audioStreams.filter((stream) => stream.audioIndex === options.audioStream);

  if (selectedStreams.length === 0) {
    throw new Error(`No audio streams found for ${inputPath}`);
  }

  console.log(`Transcribing: ${inputPath}`);
  printEstimate(mediaInfo.durationSeconds, selectedStreams.length, options.model);

  if (options.estimateOnly) {
    return;
  }

  const dialogueLines: DialogueLine[] = [];
  for (const stream of selectedStreams) {
    dialogueLines.push(...await transcribeTrack(inputPath, outputDir, modelCache, stream, options));
  }

  const dialoguePath = writeCombinedDialogue(outputDir, fileStem(inputPath, options.model), dialogueLines);
  console.log(`\nCombined dialogue: ${dialoguePath}`);
}
