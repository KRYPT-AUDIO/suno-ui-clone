// Songs live on this server's disk so they outlast fal's file links.
import { mkdir, readFile, rename, rm, writeFile } from 'fs/promises';
import path from 'path';

const DIR = path.resolve(process.env.STORAGE_DIR || 'storage');
const DB = path.join(DIR, 'songs.json');

export const audioPath = (id) => path.join(DIR, 'audio', id);

export const read = async () => {
  try {
    return JSON.parse(await readFile(DB, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return { songs: [], requests: [] };
    throw error;
  }
};

// Writes run one at a time, so two requests cannot overwrite each other.
let queue = Promise.resolve();
export const update = (change) => {
  const run = queue.then(async () => {
    const db = await read();
    const result = change(db);
    await mkdir(DIR, { recursive: true });
    await writeFile(`${DB}.tmp`, JSON.stringify(db, null, 2));
    await rename(`${DB}.tmp`, DB);
    return result;
  });
  queue = run.catch(() => {});
  return run;
};

export const saveAudio = async (id, bytes) => {
  await mkdir(path.join(DIR, 'audio'), { recursive: true });
  await writeFile(audioPath(id), bytes);
};

export const removeAudio = (id) => rm(audioPath(id), { force: true });

// What the browser is allowed to see.
export const publicSong = ({ job, ...song }) => song;
