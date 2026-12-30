// Server only: keys must never reach the browser.
// Each provider has isConfigured(), submit(request) -> job, and check(job),
// which resolves to null while pending, to { streamUrl } if it can be heard
// already, or to { bytes, contentType, lyrics } when finished.
// An error with a 4xx status (other than 429) means the song will never arrive.

const env = (name, fallback) => process.env[name] || fallback;

const request = async (url, options = {}) => {
  const res = await fetch(url, { ...options, cache: 'no-store' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(body.detail)
      ? body.detail.map((d) => d.msg).join(', ')
      : body.detail || body.message || body.error;
    throw Object.assign(new Error(detail || `Provider returned ${res.status}`), {
      status: res.status,
    });
  }
  return { status: res.status, body };
};

const download = async (url, options = {}) => {
  const res = await fetch(url, { ...options, cache: 'no-store' });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  return {
    bytes: Buffer.from(await res.arrayBuffer()),
    contentType: res.headers.get('content-type') || 'audio/mpeg',
  };
};

const rejected = (message) => Object.assign(new Error(message), { status: 422 });

const json = (authorization, body) => ({
  method: body ? 'POST' : 'GET',
  headers: { Authorization: authorization, 'Content-Type': 'application/json' },
  body: body && JSON.stringify(body),
});

const falAuth = () => `Key ${process.env.FAL_KEY}`;

const fal = {
  isConfigured: () => !!process.env.FAL_KEY,
  submit: async ({ endpoint, input }) => {
    const options = json(falAuth(), input);
    // We copy the file straight away, so fal need not keep it for long.
    options.headers['X-Fal-Object-Lifecycle-Preference'] = JSON.stringify({
      expiration_duration_seconds: 86400,
    });
    const base = env('FAL_QUEUE_URL', 'https://queue.fal.run');
    const { body } = await request(`${base}/${endpoint}`, options);
    return { statusUrl: body.status_url, responseUrl: body.response_url };
  },
  check: async ({ statusUrl, responseUrl }) => {
    const { body } = await request(statusUrl, json(falAuth()));
    if (body.status !== 'COMPLETED') return null;
    if (body.error) throw rejected(body.error);
    const { body: result } = await request(responseUrl, json(falAuth()));
    return { ...(await download(result.audio.url)), lyrics: result.lyrics };
  },
};

const trebloUrl = () => env('TREBLO_API_URL', 'https://api.treblo.com/v1');
const trebloAuth = () => `Bearer ${process.env.TREBLO_API_KEY}`;

const treblo = {
  isConfigured: () => !!process.env.TREBLO_API_KEY,
  balance: async () => {
    const { body } = await request(
      `${trebloUrl()}/credits/balance`,
      json(trebloAuth()),
    );
    return body.num_credits + body.num_credits_payg;
  },
  submit: async ({ input }) => {
    const { body } = await request(
      `${trebloUrl()}/generations/v3`,
      json(trebloAuth(), input),
    );
    return { taskId: body.task_id };
  },
  check: async ({ taskId }) => {
    const { body: status } = await request(
      `${trebloUrl()}/generations/status/${taskId}`,
      json(trebloAuth()),
    );
    if (status === 'GENERATING_STREAMING_READY') {
      const base = env('TREBLO_STREAM_URL', 'https://api-stream.treblo.com');
      return { streamUrl: `${base}/stream/${taskId}` };
    }
    if (status !== 'SUCCESS' && status !== 'FAILURE') return null;
    const { body: song } = await request(
      `${trebloUrl()}/generations/${taskId}`,
      json(trebloAuth()),
    );
    if (status === 'FAILURE')
      throw rejected(song.error_message || 'Treblo could not make this song');
    return {
      ...(await download(song.song_paths[0])),
      lyrics: typeof song.lyrics === 'string' ? song.lyrics : undefined,
    };
  },
};

const modalAuth = () => `Bearer ${process.env.MODAL_MUSIC_TOKEN}`;

const modal = {
  isConfigured: () =>
    !!(process.env.MODAL_MUSIC_URL && process.env.MODAL_MUSIC_TOKEN),
  submit: async ({ input }) => {
    const { body } = await request(
      `${process.env.MODAL_MUSIC_URL}/generate`,
      json(modalAuth(), input),
    );
    return { callId: body.id };
  },
  check: async ({ callId }) => {
    const url = `${process.env.MODAL_MUSIC_URL}/result/${callId}`;
    const headers = { Authorization: modalAuth() };
    const res = await fetch(url, { headers, cache: 'no-store' });
    if (res.status === 202) return null;
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw Object.assign(
        new Error(body.detail || `Modal returned ${res.status}`),
        { status: res.status },
      );
    }
    return {
      bytes: Buffer.from(await res.arrayBuffer()),
      contentType: res.headers.get('content-type') || 'audio/mpeg',
    };
  },
};

export const PROVIDERS = { fal, treblo, modal };
