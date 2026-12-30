import { PROVIDERS } from 'server/providers';
import { publicSong, read, removeAudio, saveAudio, update } from 'server/store';
import { titleFrom } from 'server/titles';

export const dynamic = 'force-dynamic';

const missing = () => Response.json({ error: 'Not found' }, { status: 404 });

const patch = (id, changes) =>
  update((db) => {
    const song = db.songs.find((s) => s.id === id);
    if (song) Object.assign(song, changes);
    return song;
  });

const finishing = new Map();

const finish = async (song) => {
  try {
    const file = await PROVIDERS[song.job.provider].check(song.job);
    if (!file) return song;
    if (file.streamUrl) return patch(song.id, { streamUrl: file.streamUrl });
    await saveAudio(song.id, file.bytes);
    return patch(song.id, {
      pending: false,
      job: undefined,
      streamUrl: undefined,
      contentType: file.contentType,
      audioUrl: `/api/audio/${song.id}`,
      ...(song.autoTitle &&
        file.lyrics && { title: titleFrom(file.lyrics), autoTitle: false }),
      metadata: {
        ...song.metadata,
        prompt: file.lyrics || song.metadata.prompt,
      },
    });
  } catch (error) {
    // A rejected job stays failed; a network blip is retried on the next poll.
    if (error.status >= 400 && error.status < 500 && error.status !== 429)
      return patch(song.id, {
        pending: false,
        job: undefined,
        error: error.message,
      });
    console.error(song.id, error.message);
    return song;
  }
};

export async function GET(_request, { params }) {
  const song = (await read()).songs.find((s) => s.id === params.id);
  if (!song) return missing();
  if (!song.pending) return Response.json(publicSong(song));

  if (!finishing.has(song.id))
    finishing.set(
      song.id,
      finish(song).finally(() => finishing.delete(song.id)),
    );
  const latest = await finishing.get(song.id);
  return latest ? Response.json(publicSong(latest)) : missing();
}

export async function PATCH(request, { params }) {
  const body = await request.json().catch(() => ({}));
  const changes = {};
  if (typeof body.title === 'string' && body.title.trim())
    Object.assign(changes, {
      title: body.title.trim().slice(0, 100),
      autoTitle: false,
    });
  if (typeof body.liked === 'boolean') changes.liked = body.liked;
  if (typeof body.disliked === 'boolean') changes.disliked = body.disliked;
  const song = await patch(params.id, changes);
  return song ? Response.json(publicSong(song)) : missing();
}

export async function DELETE(_request, { params }) {
  const removed = await update((db) => {
    const before = db.songs.length;
    db.songs = db.songs.filter((s) => s.id !== params.id);
    return db.songs.length < before;
  });
  if (!removed) return missing();
  await removeAudio(params.id);
  return new Response(null, { status: 204 });
}
