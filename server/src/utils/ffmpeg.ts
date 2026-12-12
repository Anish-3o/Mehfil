import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Joins audio clips into one file with ffmpeg: used by the Mehfil Radio worker
// (src/worker/radio.ts), which runs outside Vercel where ffmpeg can be installed.
// Every clip is converted to the same format (48 kHz mono), followed by a short pause, and
// the result is one Ogg/Opus file, which WhatsApp plays as an audio message.

export interface AudioPart {
  data: Buffer;
  mimeType: string;
  /** Keep only the first this-many seconds (a long recording is cut, not skipped). */
  maxSeconds?: number;
}
export type AudioJoiner = (parts: AudioPart[]) => Promise<Buffer>;

export const JOINED_MIME_TYPE = 'audio/ogg';
const PAUSE_SECONDS = 0.6;
const TIMEOUT_MS = 5 * 60 * 1000;

const EXTENSIONS: Record<string, string> = {
  'audio/ogg': 'ogg',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/amr': 'amr',
  'audio/wav': 'wav',
};
const extensionOf = (mimeType: string) => EXTENSIONS[mimeType.split(';')[0].trim()] ?? 'bin';

/** The ffmpeg arguments for joining `inputs` (file paths) into `output`. */
export function joinArgs(
  inputs: { path: string; maxSeconds?: number }[],
  output: string,
): string[] {
  const args = ['-hide_banner', '-loglevel', 'error', '-y'];
  for (const input of inputs) {
    if (input.maxSeconds) args.push('-t', String(input.maxSeconds));
    args.push('-i', input.path);
  }
  const each = inputs.map(
    (_, i) =>
      `[${i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=mono,apad=pad_dur=${PAUSE_SECONDS}[a${i}]`,
  );
  const all = `${inputs.map((_, i) => `[a${i}]`).join('')}concat=n=${inputs.length}:v=0:a=1[out]`;
  args.push('-filter_complex', [...each, all].join(';'));
  args.push('-map', '[out]', '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', '-ar', '48000', output);
  return args;
}

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => (stderr = (stderr + chunk.toString()).slice(-2000)));
    const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT_MS);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`Could not start ffmpeg (${command}): ${err.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg failed (exit ${code}): ${stderr.trim()}`));
    });
  });
}

/** An AudioJoiner that runs ffmpeg (from FFMPEG_PATH, or "ffmpeg" on the PATH). */
export function ffmpegJoiner(ffmpegPath = 'ffmpeg'): AudioJoiner {
  return async (parts) => {
    if (parts.length === 0) throw new Error('Nothing to join');
    const dir = await mkdtemp(join(tmpdir(), 'mehfil-radio-'));
    try {
      const inputs = await Promise.all(
        parts.map(async (part, i) => {
          const path = join(dir, `part${i}.${extensionOf(part.mimeType)}`);
          await writeFile(path, part.data);
          return { path, maxSeconds: part.maxSeconds };
        }),
      );
      const output = join(dir, 'show.ogg');
      await run(ffmpegPath, joinArgs(inputs, output));
      return await readFile(output);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  };
}
