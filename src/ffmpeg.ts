import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { MediaInfo } from "./types";

export function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise();
      } else {
        reject(new Error(`${command} exited with code ${code}`));
      }
    });
  });
}

export function runCapture(command: string, args: string[]): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "inherit"] });
    const chunks: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise(Buffer.concat(chunks).toString("utf8"));
      } else {
        reject(new Error(`${command} exited with code ${code}`));
      }
    });
  });
}

export async function readMediaInfo(inputPath: string): Promise<MediaInfo> {
  const [formatJson, streamsJson] = await Promise.all([
    runCapture("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "json",
      inputPath,
    ]),
    runCapture("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "a",
      "-show_entries",
      "stream=index,codec_name,channels:stream_tags=language,title",
      "-of",
      "json",
      inputPath,
    ]),
  ]);

  const format = JSON.parse(formatJson) as { format?: { duration?: string } };
  const streams = JSON.parse(streamsJson) as {
    streams?: Array<{
      index?: number;
      codec_name?: string;
      channels?: number;
      tags?: {
        language?: string;
        title?: string;
      };
    }>;
  };

  return {
    durationSeconds: Number.parseFloat(format.format?.duration ?? "0"),
    audioStreams: (streams.streams ?? []).map((stream, audioIndex) => ({
      index: stream.index ?? audioIndex,
      audioIndex,
      codec: stream.codec_name,
      channels: stream.channels,
      title: stream.tags?.title,
      language: stream.tags?.language,
    })),
  };
}

export async function extractAudio(inputPath: string, outputPath: string, audioStream: number): Promise<string> {
  mkdirSync(dirname(outputPath), { recursive: true });

  await run("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-i",
    inputPath,
    "-map",
    `0:a:${audioStream}`,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    outputPath,
  ]);

  return outputPath;
}
