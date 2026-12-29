'use client';

import CreateForm from './CreateForm';
import SongRow from 'components/SongRow';
import { useApp } from 'components/AppProvider';

const Create = () => {
  const { songs } = useApp();
  return (
    <div className="flex h-full">
      <div className="h-full w-full lg:w-[420px] lg:shrink-0 lg:border-r lg:border-white/5">
        <CreateForm />
      </div>
      <ul className="hidden h-full flex-1 overflow-y-auto py-4 pb-28 lg:block">
        {songs.map((song) => (
          <SongRow key={song.id} song={song} />
        ))}
      </ul>
    </div>
  );
};

export default Create;
