'use client';

import { useRouter } from 'next/navigation';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  HandThumbUpIcon,
  PencilIcon,
  PlusIcon,
  QueueListIcon,
  ShareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import clsx from 'clsx';
import Artwork from 'components/Artwork';
import Sheet from 'components/Sheet';
import { useApp } from 'components/AppProvider';
import { makeWav } from 'utils/media';

const Row = ({ icon: Icon, label, onClick, danger }) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      'flex w-full items-center gap-3 px-4 py-3 text-left text-[15px] active:bg-white/5 lg:hover:bg-white/5',
      danger && 'text-red-400',
    )}
  >
    <Icon className="h-5 w-5" />
    {label}
  </button>
);

const Group = ({ children }) => (
  <div className="mt-3 shrink-0 overflow-hidden rounded-2xl bg-white/5">
    {children}
  </div>
);

const SongSheet = () => {
  const router = useRouter();
  const {
    sheetSong: song,
    closeSheet,
    updateSong,
    updateDraft,
    enqueue,
    remove,
    notify,
    setExpanded,
  } = useApp();

  const run = (action) => () => {
    action();
    closeSheet();
  };

  const rename = () => {
    const title = window.prompt('Song title', song.title);
    if (title?.trim()) updateSong(song.id, { title: title.trim() });
  };

  const download = () => {
    if (song.pending) return notify('Still generating, try again shortly');
    const link = document.createElement('a');
    link.href = song.audioUrl || URL.createObjectURL(makeWav(song.id));
    const mp3 = song.contentType?.includes('mpeg');
    link.download = `${song.title}.${mp3 ? 'mp3' : 'wav'}`;
    link.click();
    if (!song.audioUrl) setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const reuse = () => {
    updateDraft({
      mode: 'advanced',
      title: song.title,
      styles: song.metadata?.tags ?? '',
      lyrics: song.metadata?.prompt ?? '',
    });
    setExpanded(false);
    router.push('/create');
  };

  const soon = (what) => () => notify(`${what} isn't wired up yet`);

  return (
    <Sheet open={!!song} onClose={closeSheet}>
      {song && (
        <>
          <div className="flex items-center gap-3 px-1">
            <Artwork id={song.id} className="h-14 w-14 rounded-xl" />
            <div className="min-w-0">
              <div className="truncate">{song.title}</div>
              <div className="text-sm text-white/45">
                by {song.display_name}
              </div>
            </div>
          </div>
          <div className="mt-4 grid shrink-0 grid-cols-3 gap-2">
            {[
              [PlusIcon, 'Add to Playlist', soon('Playlists')],
              [
                HandThumbUpIcon,
                song.liked ? 'Liked' : 'Like Song',
                () =>
                  updateSong(song.id, { liked: !song.liked, disliked: false }),
              ],
              [ShareIcon, 'Share Song', soon('Sharing')],
            ].map(([Icon, label, action]) => (
              <button
                key={label}
                type="button"
                onClick={run(action)}
                className="flex flex-col items-center gap-1 rounded-2xl bg-white/5 py-3 text-xs"
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>
          <Group>
            <Row icon={PencilIcon} label="Rename Song" onClick={run(rename)} />
            <Row
              icon={ArrowDownTrayIcon}
              label="Download Song"
              onClick={run(download)}
            />
          </Group>
          <Group>
            <Row
              icon={QueueListIcon}
              label="Add to Queue"
              onClick={run(() => {
                enqueue(song.id);
                notify('Added to queue');
              })}
            />
          </Group>
          <Group>
            <Row
              icon={ArrowPathIcon}
              label="Reuse Styles & Lyrics"
              onClick={run(reuse)}
            />
            <Row
              icon={ArrowRightIcon}
              label="Extend"
              onClick={run(soon('Extend'))}
            />
          </Group>
          <Group>
            <Row
              icon={TrashIcon}
              label="Delete"
              danger
              onClick={run(() => remove(song.id))}
            />
          </Group>
        </>
      )}
    </Sheet>
  );
};

export default SongSheet;
