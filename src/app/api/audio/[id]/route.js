import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { Readable } from 'stream';
import { audioPath, read } from 'server/store';

export const dynamic = 'force-dynamic';

// iOS Safari only plays audio from servers that answer byte-range requests.
export async function GET(request, { params }) {
  const song = (await read()).songs.find((s) => s.id === params.id);
  if (!song?.audioUrl) return new Response('Not found', { status: 404 });

  const file = audioPath(song.id);
  const { size } = await stat(file);
  const headers = {
    'Content-Type': song.contentType,
    'Accept-Ranges': 'bytes',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  let start = 0;
  let end = size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(Number(range[2]), end);
    } else {
      start = Math.max(size - Number(range[2]), 0);
    }
    if (start > end)
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${size}` },
      });
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  headers['Content-Length'] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(file, { start, end })), {
    status: headers['Content-Range'] ? 206 : 200,
    headers,
  });
}
