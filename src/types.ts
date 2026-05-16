export const MODEL_CHOICES = new Set([
  "tiny",
  "tiny.en",
  "base",
  "base.en",
  "small",
  "small.en",
  "medium",
  "medium.en",
  "large-v1",
  "large",
  "large-v3-turbo",
]);

export type Options = {
  inputs: string[];
  model: string;
  language?: string;
  outputDir: string;
  modelCache: string;
  audioStream?: number;
  translate: boolean;
  estimateOnly: boolean;
};

export type AudioStream = {
  index: number;
  audioIndex: number;
  codec?: string;
  channels?: number;
  title?: string;
  language?: string;
};

export type MediaInfo = {
  durationSeconds: number;
  audioStreams: AudioStream[];
};

export type GeneratedFiles = {
  txt?: string;
  srt?: string;
  json?: string;
};

export type WhisperSegment = {
  timestamps?: {
    from?: string;
    to?: string;
  };
  offsets?: {
    from?: number;
    to?: number;
  };
  text?: string;
};

export type WhisperJson = {
  transcription?: WhisperSegment[];
};

export type DialogueLine = {
  startMs: number;
  endMs: number;
  trackLabel: string;
  text: string;
};
