'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BoltIcon,
  FireIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  MusicalNoteIcon,
  PencilIcon,
  SparklesIcon,
  SunIcon,
} from '@heroicons/react/24/solid';
import clsx from 'clsx';
import SongRow from 'components/SongRow';
import { useApp } from 'components/AppProvider';

const SPINS = [
  {
    name: 'Winter Jazz',
    tags: ['smooth jazz', 'cozy'],
    hues: [258, 190],
    icon: SparklesIcon,
  },
  {
    name: 'Bright Pop',
    tags: ['pop', 'euphoric'],
    hues: [190, 255],
    icon: SunIcon,
  },
  {
    name: 'Late Lo-fi',
    tags: ['lo-fi', 'chill'],
    hues: [243, 265],
    icon: MoonIcon,
  },
  {
    name: 'Rave Fuel',
    tags: ['rawstyle', 'high energy'],
    hues: [270, 188],
    icon: BoltIcon,
  },
];

const PROMPTS = [
  {
    label: 'Daily challenge',
    text: 'Make a song for your cozy-season person',
    colors: 'from-atmosphere via-surface to-ink ring-2 ring-accent',
  },
  {
    text: 'Turn group chat drama into a song',
    colors: 'from-violet-700 via-indigo-900 to-ink',
  },
  {
    text: 'Make a song from a vibe',
    colors: 'from-cyan/30 via-indigo-950 to-ink',
  },
];

const untilMidnight = () => {
  const now = new Date();
  const left = Math.floor((new Date(now).setHours(24, 0, 0, 0) - now) / 1000);
  return [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
    .map((n, i) => (i ? String(n).padStart(2, '0') : n))
    .join(':');
};

const disc = ([a, b]) => ({
  backgroundImage: `repeating-conic-gradient(from 20deg, hsl(${a} 65% 55%) 0deg, hsl(${b} 70% 75%) 30deg, hsl(${a} 60% 35%) 60deg)`,
});

const Heading = ({ title, children }) => (
  <div className="flex items-center justify-between px-4 pb-3 pt-6">
    <h2 className="text-lg font-medium">{title}</h2>
    {children}
  </div>
);

const Home = () => {
  const router = useRouter();
  const { songs, updateDraft, current } = useApp();
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    setCountdown(untilMidnight());
    const timer = setInterval(() => setCountdown(untilMidnight()), 1000);
    return () => clearInterval(timer);
  }, []);

  const startWith = (changes) => {
    updateDraft(changes);
    router.push('/create');
  };

  return (
    <div
      className={clsx(
        'pt-safe h-full overflow-y-auto',
        current ? 'pb-44' : 'pb-28',
      )}
    >
      <div className="mx-auto max-w-3xl">
        <header className="flex h-14 items-center justify-between px-4">
          <h1 className="brand">ONUS</h1>
          <Link
            href="/library"
            aria-label="Search your songs"
            className="rounded-full bg-white/10 p-2.5"
          >
            <MagnifyingGlassIcon className="h-5 w-5" />
          </Link>
        </header>

        <div className="mx-4 mt-2 flex items-center gap-3 rounded-2xl bg-[radial-gradient(ellipse_at_50%_-10%,#302052,#151522_75%)] border border-line p-4">
          <div className="min-w-0 flex-1">
            <p>Spin: hear it as you steer it.</p>
            <p className="mt-1 text-xs text-white/55">
              Pick a mood, then reshape the song until it feels right.
            </p>
          </div>
          <button
            type="button"
            onClick={() => startWith({ mode: 'advanced' })}
            className="shrink-0 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-black"
          >
            Try Now
          </button>
        </div>

        <Heading title="Start a Spin" />
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-4">
          {SPINS.map(({ name, tags, hues, icon: Icon }) => (
            <button
              key={name}
              type="button"
              onClick={() =>
                startWith({ mode: 'advanced', styles: tags.join(', ') })
              }
              className="w-32 shrink-0 text-left"
            >
              <span
                className="flex aspect-square items-center justify-center rounded-full"
                style={disc(hues)}
              >
                <span className="flex h-[42%] w-[42%] items-center justify-center rounded-full bg-black">
                  <Icon className="h-6 w-6" />
                </span>
              </span>
              <span className="mt-3 block text-sm">{name}</span>
              <span className="block text-xs capitalize text-white/45">
                {tags.join(' • ')}
              </span>
            </button>
          ))}
        </div>

        <Heading title="Make a song every day">
          <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-sm">
            <FireIcon className="h-4 w-4 text-cyan" />1
          </span>
        </Heading>
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 py-0.5">
          {PROMPTS.map(({ label, text, colors }) => (
            <button
              key={text}
              type="button"
              onClick={() => startWith({ mode: 'simple', prompt: text })}
              className={clsx(
                'relative flex h-44 w-36 shrink-0 flex-col rounded-2xl bg-gradient-to-br p-3 text-left text-sm',
                colors,
              )}
            >
              {label && <span className="text-xs text-accent">{label}</span>}
              {text}
              <span className="mt-auto flex w-full items-end justify-between">
                <span className="font-mono text-xs text-accent">
                  {label && countdown}
                </span>
                <span className="rounded-full border border-dashed border-white/40 p-2">
                  {label ? (
                    <MusicalNoteIcon className="h-4 w-4" />
                  ) : (
                    <PencilIcon className="h-4 w-4" />
                  )}
                </span>
              </span>
            </button>
          ))}
        </div>

        <Heading title="From your library">
          <Link href="/library" className="text-sm text-white/45">
            See All
          </Link>
        </Heading>
        <ul>
          {songs.slice(0, 5).map((song) => (
            <SongRow key={song.id} song={song} />
          ))}
        </ul>
        {!songs.length && (
          <p className="px-4 pb-4 text-sm text-white/45">
            Your songs will show up here.
          </p>
        )}
      </div>
    </div>
  );
};

export default Home;
