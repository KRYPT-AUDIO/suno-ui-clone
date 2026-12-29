'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  HomeIcon,
  MusicalNoteIcon,
  Square3Stack3DIcon,
} from '@heroicons/react/24/solid';
import clsx from 'clsx';
import Player, { MiniPlayer } from 'components/Player';
import SongSheet from 'components/SongSheet';
import Toast from 'components/Toast';
import { useApp } from 'components/AppProvider';
import { USER } from 'utils/data';

const TABS = [
  { name: 'Home', href: '/', icon: HomeIcon },
  { name: 'Create', href: '/create', icon: MusicalNoteIcon },
  { name: 'Library', href: '/library', icon: Square3Stack3DIcon },
];

const AppShell = ({ children }) => {
  const pathname = usePathname();
  const { expanded } = useApp();

  return (
    <div className="flex h-[100dvh] flex-col lg:flex-row">
      <nav className="hidden w-44 shrink-0 flex-col border-r border-white/5 px-3 py-5 lg:flex">
        <div className="mb-6 px-3 text-2xl font-black">Onus</div>
        {TABS.map(({ name, href, icon: Icon }) => (
          <Link
            key={name}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            className={clsx(
              'mb-1 flex items-center gap-3 rounded-xl px-3 py-2',
              pathname === href ? 'bg-white/10' : 'text-white/50',
            )}
          >
            <Icon className="h-5 w-5" />
            {name}
          </Link>
        ))}
        <div className="mt-auto px-3 text-sm text-white/45">
          {USER.credits} Credits
        </div>
      </nav>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <main className="min-h-0 flex-1">{children}</main>
        <div className="pb-safe pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-3">
          <MiniPlayer />
          <nav className="glass pointer-events-auto mb-2 flex rounded-full p-1.5 lg:hidden">
            {TABS.map(({ name, href, icon: Icon }) => (
              <Link
                key={name}
                href={href}
                aria-label={name}
                aria-current={pathname === href ? 'page' : undefined}
                className={clsx(
                  'flex h-12 w-20 items-center justify-center rounded-full',
                  pathname === href ? 'bg-white/10' : 'text-white/55',
                )}
              >
                <Icon className="h-6 w-6" />
              </Link>
            ))}
          </nav>
          <div className="hidden h-2 lg:block" />
        </div>
      </div>

      <Player />
      {/* While the player is open it renders these itself, so they stay tappable. */}
      {!expanded && (
        <>
          <SongSheet />
          <Toast />
        </>
      )}
    </div>
  );
};

export default AppShell;
