// A name for a song made without one: its first sung line, else what was asked for.
export const titleFrom = (lyrics, ...fallbacks) => {
  const line = String(lyrics || '')
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !/^[[(].*[\])]$/.test(l));
  const text = line || fallbacks.find(Boolean) || 'Untitled';
  const short = text.length > 40 ? `${text.slice(0, 39).trim()}…` : text;
  return short.charAt(0).toUpperCase() + short.slice(1);
};
