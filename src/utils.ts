import { basename, extname } from "node:path";
import { AudioStream } from "./types.js";

export function outputStem(inputPath: string): string {
  const fileName = basename(inputPath);
  const extension = extname(fileName);
  return extension ? fileName.slice(0, -extension.length) : fileName;
}

export function fileStem(inputPath: string, model: string): string {
  return `${outputStem(inputPath)}.${model}`;
}

export function trackStem(inputPath: string, model: string, audioStream: AudioStream): string {
  return `${fileStem(inputPath, model)}.track-${audioStream.audioIndex}`;
}

export function trackLabel(audioStream: AudioStream): string {
  const details = [
    `track-${audioStream.audioIndex}`,
    `stream-${audioStream.index}`,
    audioStream.language,
    audioStream.title,
  ].filter(Boolean);

  return details.join(" ");
}

export function formatTimestamp(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const millis = milliseconds % 1000;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

export function formatDuration(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
}
