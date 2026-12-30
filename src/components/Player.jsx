'use client';

import { useState } from 'react';
import { Dialog, DialogPanel } from '@headlessui/react';
import {
  ArrowsPointingOutIcon,
  ArrowPathIcon,
  ArrowPathRoundedSquareIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  DocumentDuplicateIcon,
  EllipsisHorizontalIcon,
  XMarkIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
} from '@heroicons/react/24/outline';
import {
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
} from '@heroicons/react/24/solid';
import clsx from 'clsx';
import Artwork from 'components/Artwork';
import SongSheet from 'components/SongSheet';
import Toast from 'components/Toast';
import { useApp } from 'components/AppProvider';
import { artFor, formatTime } from 'utils/media';

export const MiniPlayer = () => {
  const { current, playing, time, toggle, skip, setExpanded } = useApp();
  if (!current) return null;
  return (
    <div className="glass pointer-events-auto relative flex w-full items-center gap-2 overflow-hidden rounded-full p-2 pr-3 lg:max-w-2xl">
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Artwork id={current.id} className="h-11 w-11 rounded-full" />
        <span className="min-w-0">
          <span className="block truncate text-sm">{current.title}</span>
          <span className="block truncate text-xs text-white/45">
            {current.display_name}
          </span>
        </span>
      </button>
      <button
        type="button"
        aria-label={playing ? 'Pause' : 'Play'}
        onClick={toggle}
        className="p-2"
      >
        {playing ? (
          <PauseIcon className="h-6 w-6" />
        ) : (
          <PlayIcon className="h-6 w-6" />
        )}
      </button>
      <button
        type="button"
        aria-label="Next song"
        onClick={() => skip(1)}
        className="p-2"
      >
        <ForwardIcon className="h-6 w-6" />
      </button>
      <span
        className="absolute bottom-0 left-6 h-0.5 bg-accent"
        style={{
          width: `calc(${time / (current.duration || 1)} * (100% - 3rem))`,
        }}
      />
    </div>
  );
};

const Card = ({ title, action, children }) => (
  <section className="panel p-5">
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-sm font-bold">{title}</h2>
      {action}
    </div>
    <div className="whitespace-pre-line text-sm leading-7 text-white/70">
      {children}
    </div>
  </section>
);

const Player = () => {
  const app = useApp();
  const { current: song, playing, time } = app;
  const [vibe, setVibe] = useState('');
  const [reading, setReading] = useState(false);
  if (!song) return null;

  const copy = (text) =>
    navigator.clipboard
      ? navigator.clipboard.writeText(text).then(() => app.notify('Copied'))
      : app.notify('Copying needs HTTPS');

  const copyButton = (text) => (
    <button type="button" aria-label="Copy" onClick={() => copy(text)}>
      <DocumentDuplicateIcon className="h-4 w-4 text-white/50" />
    </button>
  );

  const createAgain = async (styles) => {
    const started = await app.generate({
      mode: 'advanced',
      title: song.title,
      styles,
      lyrics: song.metadata?.prompt ?? '',
      instrumental: false,
    });
    if (started) app.notify('Generating a new version…');
  };

  const submitVibe = (e) => {
    e.preventDefault();
    if (!vibe.trim()) return;
    createAgain(`${song.metadata?.tags}, ${vibe.trim()}`);
    setVibe('');
  };

  const rate = (key, other) => () =>
    app.updateSong(song.id, { [key]: !song[key], [other]: false });

  const pill = 'flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-4';

  return (
    <Dialog
      open={app.expanded}
      onClose={() =>
        reading ? setReading(false) : app.setExpanded(false)
      }
      className="relative z-40"
    >
      <DialogPanel className="sheet-in fixed inset-0 flex flex-col atmosphere">
        <div
          className="pointer-events-none absolute inset-0 opacity-25 blur-3xl"
          style={artFor(song.id)}
        />
        <div className="pt-safe relative flex justify-between px-4">
          <button
            type="button"
            aria-label="Close player"
            onClick={() => app.setExpanded(false)}
            className="mt-2 rounded-full bg-white/10 p-2"
          >
            <ChevronDownIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-6">
          <div className="mx-auto max-w-md lg:grid lg:max-w-5xl lg:grid-cols-2 lg:gap-12 lg:[&_.artwork]:max-w-[min(100%,48dvh)]">
            <div>
              <Artwork
                id={song.id}
                className="artwork mx-auto my-3 aspect-square w-full max-w-[min(100%,32dvh)] rounded-3xl"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-bold">{song.title}</h1>
                  <p className="text-sm text-white/45">{song.display_name}</p>
                </div>
                <button
                  type="button"
                  aria-label="Song options"
                  onClick={() => app.openSheet(song.id)}
                  className="p-2"
                >
                  <EllipsisHorizontalIcon className="h-6 w-6" />
                </button>
              </div>
              <div className="no-scrollbar mt-4 flex h-11 gap-2 overflow-x-auto text-sm">
                <button
                  type="button"
                  aria-label="Like"
                  aria-pressed={song.liked}
                  onClick={rate('liked', 'disliked')}
                  className={clsx(pill, song.liked && 'text-accent')}
                >
                  <HandThumbUpIcon className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Dislike"
                  aria-pressed={song.disliked}
                  onClick={rate('disliked', 'liked')}
                  className={clsx(pill, song.disliked && 'text-accent')}
                >
                  <HandThumbDownIcon className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => createAgain(song.metadata?.tags)}
                  className={pill}
                >
                  <ArrowPathIcon className="h-5 w-5" />
                  Create again
                </button>
              </div>
              <input
                type="range"
                aria-label="Seek"
                min="0"
                max={song.duration}
                step="0.1"
                value={time}
                onChange={(e) => app.seek(Number(e.target.value))}
                className="seek mt-5 w-full"
                style={{
                  '--progress': `${(time / (song.duration || 1)) * 100}%`,
                }}
              />
              <div className="font-mono flex justify-between text-xs text-white/45">
                <span>{formatTime(time)}</span>
                <span>{formatTime(song.duration)}</span>
              </div>
              <div className="my-3 flex items-center justify-between px-2">
                <button
                  type="button"
                  aria-label="Repeat"
                  aria-pressed={app.repeat}
                  onClick={() => app.setRepeat(!app.repeat)}
                  className={clsx('p-2', app.repeat && 'text-accent')}
                >
                  <ArrowPathRoundedSquareIcon className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  aria-label="Previous song"
                  onClick={() => app.skip(-1)}
                  className="p-2"
                >
                  <BackwardIcon className="h-8 w-8" />
                </button>
                <button
                  type="button"
                  aria-label={playing ? 'Pause' : 'Play'}
                  onClick={app.toggle}
                  className="p-2"
                >
                  {playing ? (
                    <PauseIcon className="h-12 w-12" />
                  ) : (
                    <PlayIcon className="h-12 w-12" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Next song"
                  onClick={() => app.skip(1)}
                  className="p-2"
                >
                  <ForwardIcon className="h-8 w-8" />
                </button>
                <span className="w-10" />
              </div>
            </div>
            <div className="space-y-3 lg:my-4">
              <Card title="About this Song">
                Created on{' '}
                {new Date(song.created_at).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}{' '}
                with {song.major_model_version}
              </Card>
              <Card
                title="Style Description"
                action={copyButton(song.metadata?.tags ?? '')}
              >
                {song.metadata?.tags}
              </Card>
              <Card
                title="Lyrics"
                action={
                  <div className="flex gap-4">
                    <button
                      type="button"
                      aria-label="Full screen lyrics"
                      onClick={() => setReading(true)}
                    >
                      <ArrowsPointingOutIcon className="h-4 w-4 text-white/50" />
                    </button>
                    {copyButton(song.metadata?.prompt ?? '')}
                  </div>
                }
              >
                {song.metadata?.prompt || 'Instrumental'}
              </Card>
            </div>
          </div>
        </div>
        <form onSubmit={submitVibe} className="pb-safe relative px-4">
          <div className="glass mx-auto mb-14 flex max-w-md items-center rounded-full p-1.5 pl-3">
            <input
              value={vibe}
              onChange={(e) => setVibe(e.target.value)}
              placeholder="Change the vibe of the song"
              aria-label="Change the vibe of the song"
              className="focus:ring-0 min-w-0 flex-1 border-0 bg-transparent text-base placeholder:text-white/40"
            />
            <button
              type="submit"
              aria-label="Generate"
              className="create-gradient rounded-full p-2"
            >
              <ArrowUpIcon className="h-5 w-5" />
            </button>
          </div>
        </form>
        {reading && (
          <div className="pt-safe absolute inset-0 z-10 flex flex-col atmosphere">
            <div className="flex items-center justify-between gap-3 px-5 py-3">
              <h2 className="truncate font-bold">{song.title}</h2>
              <button
                type="button"
                aria-label="Close lyrics"
                onClick={() => setReading(false)}
                className="rounded-full bg-white/10 p-2"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <p className="pb-safe min-h-0 flex-1 overflow-y-auto whitespace-pre-line px-5 pb-16 text-2xl font-bold leading-10">
              {song.metadata?.prompt || 'Instrumental'}
            </p>
          </div>
        )}
        <SongSheet />
        <Toast />
      </DialogPanel>
    </Dialog>
  );
};

export default Player;
