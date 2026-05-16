# Video to Text Converter

A simple local Node.js/TypeScript script for speech recognition from video or audio using local Whisper.

Suitable for Russian, English, Ukrainian, and other languages. By default, the language is detected automatically or taken from video/audio metadata.

If you find that Whisper translates speech instead of transcribing (e.g., English to Russian), specify the language explicitly via `--language`.

## Installation

`ffmpeg` must already be installed in the system. Node.js is also required.

```bash
npm install
```

On the first run, the script will download the selected model to the local `.whisper-cache-node/` folder and, if necessary, build `whisper.cpp`. This is a one-time step.

## Usage

```bash
npm run transcribe -- video.mp4
```

Results will appear in the `transcripts/` folder:

- `.wav` - extracted audio track
- `.txt` - plain text
- `.srt` - subtitles with timestamps
- `.json` - full Whisper result with segments
- `.dialogue.txt` - combined dialogue for all recognized tracks, sorted by timestamps

## Useful Options

Auto-detect language:

```bash
npm run transcribe -- video.mov
```

Specify language explicitly:

```bash
npm run transcribe -- video.mov --language ru
  npm run transcribe -- video.mov --language en
  npm run transcribe -- video.mov --language uk
```

If the video has multiple audio tracks, you can select a specific one:

```bash
npm run transcribe -- video.mp4 --audio-stream 1
```

If `--audio-stream` is not specified, the script will process all audio tracks and save each one separately:

```bash
npm run transcribe -- video.mp4 --model small
```

See an estimated time range without running transcription:

```bash
npm run transcribe -- video.mp4 --model small --estimate-only
```

More accurate but slower model:

```bash
npm run transcribe -- video.mov --model medium
```

For a quick test, you can use the fast model:

```bash
npm run transcribe -- video.mp4 --model tiny
```

Faster, but lower quality:

```bash
npm run transcribe -- video.mov --model base
```

Multiple files at once:

```bash
npm run transcribe -- *.mov *.mp4 *.mp3
```

For videos with mixed languages (e.g., Russian and English speech together), it is recommended to use `medium` or `large-v3-turbo` models and not specify the language explicitly so that Whisper can switch between them.

```bash
npm run transcribe -- video.mp4 --model medium
```

## License

MIT
