import { PROVIDERS } from 'server/providers';
import { read } from 'server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { treblo } = PROVIDERS;
  const credits = treblo.isConfigured()
    ? await treblo.balance().catch(() => null)
    : null;
  const { songs, requests } = await read();
  const dayAgo = Date.now() - 86400000;
  return Response.json({
    credits,
    songs: songs.filter((s) => !s.pending && !s.error).length,
    today: requests.filter((t) => t > dayAgo).length,
    dailyLimit: Number(process.env.DAILY_LIMIT || 20),
  });
}
