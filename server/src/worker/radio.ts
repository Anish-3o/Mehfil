// The Mehfil Radio worker. Run once a week (Sunday morning) on a machine with ffmpeg, for
// example a Render or Railway cron job using server/Dockerfile.radio:
//   node dist/worker/radio.js        (after npm run build)
//   npm run radio                    (while developing)
// It uses the same settings (.env) as the API: MongoDB, WhatsApp, Sarvam, and FFMPEG_PATH.
// Running it twice in a week is safe: shows already planned or sent are not done again.
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { runRadio } from '../features/radio/show';
import { ffmpegJoiner } from '../utils/ffmpeg';

async function main(): Promise<void> {
  await connectDB();
  try {
    const summary = await runRadio(ffmpegJoiner(env.FFMPEG_PATH ?? 'ffmpeg'));
    console.log('📻 Mehfil Radio done:', summary);
  } finally {
    await disconnectDB();
  }
}

main().catch((err: unknown) => {
  console.error('📻 Mehfil Radio failed:', err);
  process.exit(1);
});
