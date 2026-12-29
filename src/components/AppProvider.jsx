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
  weirdness: 50,
  influence: 50,
  variety: 0,
};

const prepare = (song) => ({
  ...song,
  duration: durationFor(song.id),
  liked: false,
  disliked: false,
});

const AppProvider = ({ children }) => {
  const [songs, setSongs] = useState(() =>
    [...SONGS]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(prepare),
  );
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
  const counter = useRef(0);
  const timers = useRef([]);

  const current = songs.find((s) => s.id === currentId) ?? null;

  const updateDraft = useCallback(
    (changes) => setDraft((d) => ({ ...d, ...changes })),
    [],
  );

  const updateSong = (id, changes) =>
    setSongs((list) =>
      list.map((s) => (s.id === id ? { ...s, ...changes } : s)),
    );

  const notify = useCallback((message, songId) => {
    setToast({ message, songId });
  }, []);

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
    if (id !== currentId) {
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(makeWav(id));
      el.src = url.current;
      setCurrentId(id);
      setTime(0);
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
    const at = ready.findIndex((s) => s.id === currentId);
    play(ready[(at + direction + ready.length) % ready.length].id);
  };

  const seek = (seconds) => {
    audio.current.currentTime = seconds;
    setTime(seconds);
  };

  const remove = (id) => {
    if (id === currentId) {
      audio.current.pause();
      setCurrentId(null);
      setExpanded(false);
    }
    setQueue((q) => q.filter((x) => x !== id));
    setSongs((list) => list.filter((s) => s.id !== id));
  };

  // There is no music backend, so this fakes two results after a short wait.
  const generate = (overrides = {}) => {
    const input = { ...draft, ...overrides };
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
        notify('Songs ready, tap to play!', ids[0]);
      }, 4000),
    );
  };

  const value = {
    songs,
    draft,
    updateDraft,
    resetDraft: () => setDraft((d) => ({ ...EMPTY_DRAFT, mode: d.mode })),
    model,
    setModel,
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
        onEnded={() => skip(1)}
      />
    </AppContext.Provider>
  );
};

export default AppProvider;
