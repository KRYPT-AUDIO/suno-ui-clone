// One entry per model in the menu. `request` turns the Create form into what
// that model's provider expects.
const join = (parts) => parts.filter(Boolean).join('\n');

const style = (d) => (d.mode === 'simple' && !d.styles ? d.prompt : d.styles);

export const MODELS = {
  treblo: {
    name: 'Treblo v3',
    provider: 'treblo',
    request: (d) => {
      const description = join([
        d.mode === 'simple' && d.prompt,
        d.styles,
        !d.instrumental && d.gender && `${d.gender} vocals`,
        d.exclude && `Avoid: ${d.exclude}`,
      ]).slice(0, 2000);
      const lyrics = !d.instrumental && d.lyrics;
      return {
        input: {
          prompt: description || 'pop',
          ...(lyrics && { lyrics }),
          ...(d.instrumental && { instrumental: true }),
          output_format: 'mp3',
          // Lets the song be heard while it is made. MP3 plays on iPhone.
          enable_streaming: true,
          stream_format: 'mp3',
          // Treblo takes a shortest and longest length, in steps of 30s.
          ...(d.length && { length_range: [d.length - 30, d.length + 30] }),
        },
      };
    },
  },
  modal: {
    name: 'ACE-Step 1.5',
    provider: 'modal',
    request: (d) => ({
      input: {
        prompt:
          join([
            style(d) || 'pop',
            !d.instrumental && d.gender && `${d.gender} vocals`,
          ]).slice(0, 2000),
        lyrics: d.instrumental || !d.lyrics ? '[Instrumental]' : d.lyrics,
        duration: d.length || 120,
      },
    }),
  },
  lyria: {
    name: 'Lyria 3.5',
    provider: 'fal',
    request: (d) => ({
      endpoint: 'google/lyria-3.5',
      input: {
        prompt: join([
          d.mode === 'simple' && d.prompt,
          d.styles && `Style: ${d.styles}`,
          d.exclude && `Avoid: ${d.exclude}`,
          d.instrumental
            ? 'Instrumental, no vocals.'
            : d.gender && `${d.gender} vocals.`,
          d.title && `Title: ${d.title}`,
          !d.instrumental && d.lyrics && `Lyrics:\n${d.lyrics}`,
        ]).slice(0, 5000),
      },
    }),
  },
  acestep: {
    name: 'ACE-Step',
    provider: 'fal',
    request: (d) => ({
      endpoint: 'fal-ai/ace-step',
      input: {
        tags: style(d) || 'pop',
        lyrics: d.instrumental || !d.lyrics ? '[inst]' : d.lyrics,
        duration: 120,
      },
    }),
  },
  mureka: {
    name: 'Mureka V9',
    provider: 'fal',
    request: (d) => {
      const prompt = join([d.mode === 'simple' && d.prompt, d.styles]);
      if (d.instrumental)
        return {
          endpoint: 'mureka/v9/generate/instrumental',
          input: { prompt: prompt.slice(0, 1024) || 'instrumental' },
        };
      return {
        endpoint: 'mureka/v9/generate/song',
        input: d.lyrics
          ? {
              lyrics: d.lyrics.slice(0, 5000),
              prompt: prompt.slice(0, 1024) || undefined,
              gender: d.gender?.toLowerCase(),
            }
          : { prompt: prompt.slice(0, 2000) },
      };
    },
  },
};
