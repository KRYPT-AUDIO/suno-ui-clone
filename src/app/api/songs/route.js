import { randomUUID } from 'crypto';
import { MODELS } from 'server/models';
import { PROVIDERS } from 'server/providers';
import { publicSong, read, update } from 'server/store';
import { titleFrom } from 'server/titles';

export const dynamic = 'force-dynamic';

// Stops a stuck finger (or a stranger) from running up a bill.
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 20);

const available = () =>
  Object.keys(MODELS).filter((id) =>
    PROVIDERS[MODELS[id].provider].isConfigured(),
  );

const fail = (error, status) => Response.json({ error }, { status });

const text = (value, max) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function GET() {
  const { songs } = await read();
  return Response.json({
    models: available(),
    songs: songs.map(publicSong),
  });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  const model = MODELS[body?.model];
  if (!model) return fail('Unknown model', 400);
  const provider = PROVIDERS[model.provider];
  if (!provider.isConfigured())
    return fail(`${model.name} is not set up on the server`, 503);

  const d = {
    mode: body.mode === 'simple' ? 'simple' : 'advanced',
    prompt: text(body.prompt, 2000),
    lyrics: text(body.lyrics, 5000),
    styles: text(body.styles, 1000),
    exclude: text(body.exclude, 300),
    title: text(body.title, 100),
    gender: ['Male', 'Female'].includes(body.gender) ? body.gender : null,
    instrumental: !!body.instrumental,
    length: [60, 120, 180, 240].includes(body.length) ? body.length : null,
  };
  if (!d.prompt && !d.lyrics && !d.styles)
    return fail('Describe the song first', 400);

  const dayAgo = Date.now() - 86400000;
  const allowed = await update((db) => {
    db.requests = db.requests.filter((t) => t > dayAgo);
    if (db.requests.length >= DAILY_LIMIT) return false;
    db.requests.push(Date.now());
    return true;
  });
  if (!allowed) return fail(`Daily limit of ${DAILY_LIMIT} songs reached`, 429);

  let job;
  try {
    job = {
      provider: model.provider,
      ...(await provider.submit(model.request(d))),
    };
  } catch (error) {
    return fail(error.message, 502);
  }

  const song = {
    id: `gen-${randomUUID()}`,
    title: d.title || titleFrom(d.lyrics, d.prompt, d.styles),
    // Lets the lyrics the model writes replace this name later.
    autoTitle: !d.title && !d.lyrics,
    major_model_version: model.name,
    created_at: new Date().toISOString(),
    metadata: {
      tags: d.styles || d.prompt || 'electronic',
      prompt: d.instrumental ? '' : d.lyrics,
    },
    liked: false,
    disliked: false,
    pending: true,
    job,
  };
  await update((db) => db.songs.unshift(song));
  return Response.json(publicSong(song), { status: 201 });
}
