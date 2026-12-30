'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useApp } from 'components/AppProvider';

const get = (url) =>
  fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

const Rows = ({ title, rows }) => (
  <section className="panel mx-4 mt-4 p-5">
    <h2 className="mb-1 text-sm font-bold">{title}</h2>
    {rows.map(([label, value]) => (
      <div key={label} className="flex justify-between gap-4 py-1.5 text-sm">
        <span className="text-white/45">{label}</span>
        <span className="min-w-0 break-words text-right">{value}</span>
      </div>
    ))}
  </section>
);

const Profile = () => {
  const { current, repeat, setRepeat } = useApp();
  const [account, setAccount] = useState(null);
  const [device, setDevice] = useState(null);

  useEffect(() => {
    get('/api/account').then(setAccount);
    get('/api/device').then(setDevice);
  }, []);

  const credits = account?.credits;

  return (
    <div
      className={clsx(
        'pt-safe h-full overflow-y-auto',
        current ? 'pb-44' : 'pb-28',
      )}
    >
      <div className="mx-auto max-w-3xl">
        <header className="flex h-14 items-center px-4">
          <h1 className="text-2xl font-bold">Profile</h1>
        </header>

        <div className="create-gradient mx-4 rounded-[20px] p-5">
          <p className="text-sm text-white/80">Treblo credits</p>
          <p className="text-4xl font-black">
            {credits?.toLocaleString() ?? '–'}
          </p>
          <p className="text-sm text-white/80">
            {credits != null && `About ${Math.floor(credits / 100)} songs left`}
          </p>
        </div>

        <Rows
          title="Your studio"
          rows={[
            ['Songs saved', account?.songs ?? '–'],
            [
              'Made in the last 24 hours',
              account ? `${account.today} of ${account.dailyLimit}` : '–',
            ],
          ]}
        />
        <Rows
          title="This device"
          rows={[
            ['Device', device?.device ?? '–'],
            ['IP address', device?.ip ?? '–'],
            ['Access', device?.access ?? '–'],
          ]}
        />

        <section className="panel mx-4 mt-4 p-5">
          <h2 className="mb-1 text-sm font-bold">Settings</h2>
          <label className="flex items-center justify-between py-1.5 text-sm">
            Repeat the current song
            <input
              type="checkbox"
              checked={repeat}
              onChange={(e) => setRepeat(e.target.checked)}
              className="rounded bg-white/10 text-accent focus:ring-accent"
            />
          </label>
        </section>
      </div>
    </div>
  );
};

export default Profile;
