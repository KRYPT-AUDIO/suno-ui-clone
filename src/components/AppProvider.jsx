'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { MODELS, SONGS, USER } from 'utils/data';
import { durationFor, makeWav } from 'utils/media';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const EMPTY_DRAFT = {
  mode: 'simple',
  prompt: '',
  lyrics: '',
  styles: '',
  exclude: '',
  title: '',
  instrumental: false,
  gender: null,
  length: null,
  weirdness: 50,
  influence: 50,
  variety: 0,
};

const isSaved = (id) => id.startsWith('gen-');

// A server song's length is unknown until the browser loads its audio.
const fromServer = (song) => ({ ...song, display_name: 'You', duration: 0 });

const prepare = (song) => ({
  ...song,
  duration: durationFor(song.id),
  liked: false,
  disliked: false,
});

const AppProvider = ({ children }) => {
  const [songs, setSongs] = useState([]);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [model, setModel] = useState(MODELS[0]);
  const [currentId, setCurrentId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sheetId, setSheetId] = useState(null);
  const [toast, setToast] = useState(null);
  const audio = useRef(null);
  const url = useRef(null);
  const source = useRef(null);
  const announced = useRef(new Set());
  const counter = useRef(0);
  const timers = useRef([]);
  const live = useRef(false);
  const [available, setAvailable] = useState([]);

  const notify = useCallback((message, songId) => {
    setToast({ message, songId });
  }, []);

  // Songs saved on the server, and whether real generation is switched on.
  useEffect(() => {
    fetch('/api/songs')
      .then((res) => res.json())
      .then((data) => {
        live.current = data.models.length > 0;
        const usable = MODELS.filter((m) => data.models.includes(m.id));
        setAvailable(usable);
        if (usable.length) setModel(usable[0]);
        const saved = data.songs.filter((s) => !s.error).map(fromServer);
        // The sample songs are only for the demo, when nothing is set up.
        const samples = live.current
          ? []
          : [...SONGS]
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
              .map(prepare);
        setSongs((list) => [
          ...list.filter((s) => !saved.some((x) => x.id === s.id)),
          ...saved,
          ...samples,
        ]);
      })
      .catch(() => notify("Couldn't load your saved songs"));
  }, [notify]);

  const waiting = songs
    .filter((s) => s.pending && isSaved(s.id))
    .map((s) => s.id)
    .join();

  useEffect(() => {
    if (!waiting) return;
    let timer;
    let stopped = false;
    const poll = async () => {
      for (const id of waiting.split(',')) {
        const res = await fetch(`/api/songs/${id}`).catch(() => null);
        if (stopped) return;
        if (!res?.ok) continue;
        const song = await res.json();
        if (song.pending) {
          if (song.streamUrl && !announced.current.has(id)) {
            announced.current.add(id);
            updateLocal(id, { streamUrl: song.streamUrl });
            notify('Tap to listen while it finishes', id);
          }
          continue;
        }
        if (song.error) {
          notify(`Generation failed: ${song.error}`);
          remove(id);
        } else {
          // Keep a length already read from the stream.
          const { duration, ...finished } = fromServer(song);
          updateLocal(id, finished);
          notify('Song ready, tap to play!', id);
        }
      }
      if (!stopped) timer = setTimeout(poll, 4000);
    };
    timer = setTimeout(poll, 2000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // remove and updateLocal only use state setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, notify]);

  const current = songs.find((s) => s.id === currentId) ?? null;

  const updateDraft = useCallback(
    (changes) => setDraft((d) => ({ ...d, ...changes })),
    [],
  );

  const updateLocal = (id, changes) =>
    setSongs((list) =>
      list.map((s) => (s.id === id ? { ...s, ...changes } : s)),
    );

  const updateSong = (id, changes) => {
    updateLocal(id, changes);
    if (isSaved(id))
      fetch(`/api/songs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(changes),
      }).catch(() => notify("Couldn't save that change"));
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  // Must run inside a tap handler, or iOS Safari refuses to start audio.
  const play = (id) => {
    const el = audio.current;
    const song = songs.find((s) => s.id === id);
    const saved = song?.audioUrl || song?.streamUrl;
    // A finished song swaps its temporary stream for the saved file.
    const stale = id === currentId && el.paused && saved !== source.current;
    if (id !== currentId || (saved && stale)) {
      const resume = id === currentId && !el.ended ? el.currentTime : 0;
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = saved ? null : URL.createObjectURL(makeWav(id));
      source.current = saved;
      el.src = saved || url.current;
      if (resume) el.currentTime = resume;
      setCurrentId(id);
      setTime(resume);
    }
    el.play().catch(() => setPlaying(false));
  };

  const toggle = () => (playing ? audio.current.pause() : play(currentId));

  const skip = (direction) => {
    if (direction > 0 && queue.length) {
      setQueue(queue.slice(1));
      return play(queue[0]);
    }
    if (direction < 0 && audio.current.currentTime > 3) return seek(0);
    const ready = songs.filter((s) => !s.pending);
    if (!ready.length) return;
    const at = ready.findIndex((s) => s.id === currentId);
    play(ready[(at + direction + ready.length) % ready.length].id);
  };

  const seek = (seconds) => {
    audio.current.currentTime = seconds;
    setTime(seconds);
  };

  const remove = (id) => {
    if (isSaved(id))
      fetch(`/api/songs/${id}`, { method: 'DELETE' }).catch(() => {});
    if (id === currentId) {
      audio.current.pause();
      setCurrentId(null);
      setExpanded(false);
    }
    setQueue((q) => q.filter((x) => x !== id));
    setSongs((list) => list.filter((s) => s.id !== id));
  };

  const generateReal = async (input) => {
    try {
      const res = await fetch('/api/songs', {
        method: 'POST',
        body: JSON.stringify({ ...input, model: model.id }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setSongs((list) => [fromServer(body), ...list]);
      return true;
    } catch (error) {
      notify(error.message || "Couldn't start the song");
      return false;
    }
  };

  // Resolves to false if nothing started, so the form can keep its text.
  // With no provider set up it fakes two results after a short wait.
  const generate = async (overrides = {}) => {
    const input = { ...draft, ...overrides };
    if (live.current) return generateReal(input);
    const simple = input.mode === 'simple';
    const tags = input.styles || (simple ? input.prompt : '') || 'electronic';
    const title =
      input.title || (simple && input.prompt.slice(0, 40)) || 'Untitled';
    const created = [1, 2].map(() => {
      counter.current += 1;
      return {
        ...prepare({
          id: `new-${Date.now()}-${counter.current}`,
          title,
          display_name: USER.username,
          major_model_version: model.name,
          created_at: new Date().toISOString(),
          metadata: {
            tags,
            prompt: input.instrumental ? '' : input.lyrics,
            gpt_description_prompt: simple ? input.prompt : '',
          },
        }),
        pending: true,
      };
    });
    setSongs((list) => [...created, ...list]);
    timers.current.push(
      setTimeout(() => {
        const ids = created.map((s) => s.id);
        setSongs((list) =>
          list.map((s) => (ids.includes(s.id) ? { ...s, pending: false } : s)),
        );
        notify('Demo songs ready, tap to play!', ids[0]);
      }, 4000),
    );
    return true;
  };

  const value = {
    songs,
    draft,
    updateDraft,
    resetDraft: () => setDraft((d) => ({ ...EMPTY_DRAFT, mode: d.mode })),
    model,
    setModel,
    // With nothing set up, the whole menu is shown for the demo.
    models: available.length ? available : MODELS,
    current,
    playing,
    time,
    repeat,
    setRepeat,
    expanded,
    setExpanded,
    sheetSong: songs.find((s) => s.id === sheetId) ?? null,
    openSheet: setSheetId,
    closeSheet: () => setSheetId(null),
    toast,
    dismissToast: () => setToast(null),
    notify,
    play,
    toggle,
    skip,
    seek,
    remove,
    generate,
    updateSong,
    enqueue: (id) => setQueue((q) => [...q, id]),
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <audio
        ref={audio}
        loop={repeat}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.target.currentTime)}
        onDurationChange={(e) => {
          const { duration } = e.target;
          if (Number.isFinite(duration)) updateLocal(currentId, { duration });
        }}
        onEnded={() => skip(1)}
      />
    </AppContext.Provider>
  );
};

export default AppProvider;
