'use client';

import { useEffect, useState } from 'react';
import {
  EllipsisHorizontalIcon,
  HandThumbUpIcon,
} from '@heroicons/react/20/solid';
import clsx from 'clsx';
import Artwork from 'components/Artwork';
import { useApp } from 'components/AppProvider';
import { formatTime } from 'utils/media';

const Elapsed = ({ since, label }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return `${label} ${formatTime(Math.max(0, (now - new Date(since)) / 1000))}`;
};

const SongRow = ({ song }) => {
  const { current, play, openSheet, setExpanded } = useApp();
  const active = current?.id === song.id;

  const select = () => {
    play(song.id);
    // Tapping the song that is already playing opens the player.
    if (active) setExpanded(true);
  };

  return (
    <li className="flex items-center gap-1 rounded-2xl px-4 py-1.5 active:bg-white/5 lg:hover:bg-white/5">
      <button
        type="button"
        disabled={song.pending && !song.streamUrl}
        onClick={select}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Artwork
          id={song.id}
          className={clsx('h-16 w-16 rounded-xl', song.pending && 'shimmer')}
        >
          {!song.pending && song.duration > 0 && (
            <span className="font-mono absolute bottom-1 right-1 rounded-md bg-black/60 px-1 text-[10px]">
              {formatTime(song.duration)}
            </span>
          )}
        </Artwork>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span
              className={clsx('truncate text-[15px]', active && 'text-accent')}
            >
              {song.title}
            </span>
            <span className="font-mono shrink-0 text-[10px] uppercase text-accent/80">
              {song.major_model_version}
            </span>
          </span>
          <span className="block truncate text-[13px] text-white/45">
            {song.pending ? (
              <Elapsed
                since={song.created_at}
                label={song.streamUrl ? '▶ Listen now ·' : 'Generating…'}
              />
            ) : (
              song.metadata?.tags
            )}
          </span>
        </span>
      </button>
      {song.liked && <HandThumbUpIcon className="h-4 w-4 text-white/70" />}
      {!song.pending && (
        <button
          type="button"
          aria-label={`Options for ${song.title}`}
          onClick={() => openSheet(song.id)}
          className="p-2 text-white/70"
        >
          <EllipsisHorizontalIcon className="h-5 w-5" />
        </button>
      )}
    </li>
  );
};

export default SongRow;
