'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  HandThumbUpIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@heroicons/react/24/solid';
import clsx from 'clsx';
import SongRow from 'components/SongRow';
import { useApp } from 'components/AppProvider';

const FILTERS = ['All', 'Liked', 'New'];

const SORTS = {
  Newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
  Oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
  'A–Z': (a, b) => a.title.localeCompare(b.title),
};

const Library = () => {
  const [sort, setSort] = useState('Newest');
  const { songs } = useApp();
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const matching = songs.filter(
    (song) =>
      (filter !== 'Liked' || song.liked) &&
      (filter !== 'New' || /^(new|gen)-/.test(song.id)) &&
      `${song.title} ${song.metadata?.tags}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const shown = matching.sort(SORTS[sort]);

  return (
    <div className="pt-safe h-full overflow-y-auto pb-44">
      <div className="mx-auto max-w-3xl">
        <header className="flex h-14 items-center justify-between px-4">
          <h1 className="text-2xl font-bold">Library</h1>
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searching}
            onClick={() => {
              setSearching(!searching);
              setQuery('');
            }}
            className="rounded-full bg-white/10 p-2.5"
          >
            <MagnifyingGlassIcon className="h-5 w-5" />
          </button>
        </header>
        {searching && (
          <div className="px-4 pb-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search songs"
              className="w-full rounded-full border-0 bg-white/10 text-base focus:ring-1 focus:ring-accent"
            />
          </div>
        )}
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2">
          {FILTERS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
              className={clsx(
                'rounded-full px-4 py-1.5 text-sm',
                filter === name ? 'bg-white text-black' : 'bg-white/10',
              )}
            >
              {name}
            </button>
          ))}
        </div>

        <h2 className="px-4 pb-2 pt-3 font-medium">Recents</h2>
        <div className="flex gap-3 px-4">
          <Link href="/create" className="w-32">
            <span className="flex aspect-square items-center justify-center rounded-2xl bg-white/5">
              <PlusIcon className="h-7 w-7" />
            </span>
            <span className="mt-2 block text-sm">Create New</span>
          </Link>
          <button
            type="button"
            onClick={() => setFilter('Liked')}
            className="w-32 text-left"
          >
            <span className="flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-b from-accent to-cyan">
              <HandThumbUpIcon className="h-10 w-10 text-white/80" />
            </span>
            <span className="mt-2 block text-sm">Liked Songs</span>
          </button>
        </div>

        <div className="flex items-center justify-between px-4 pb-1 pt-5">
          <h2 className="font-medium">My Songs</h2>
          <select
            aria-label="Sort songs"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-full border-0 bg-white/10 py-1 text-sm focus:ring-1 focus:ring-accent"
          >
            {Object.keys(SORTS).map((name) => (
              <option key={name} className="bg-surface">
                {name}
              </option>
            ))}
          </select>
        </div>
        <ul>
          {shown.map((song) => (
            <SongRow key={song.id} song={song} />
          ))}
        </ul>
        {!shown.length && (
          <p className="px-4 py-6 text-sm text-white/45">No songs here yet.</p>
        )}
      </div>
    </div>
  );
};

export default Library;
