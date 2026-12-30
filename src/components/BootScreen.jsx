'use client';

import { useEffect, useState } from 'react';

const STEP = 450;

// Shown once per visit: what the server sees about this device.
const BootScreen = () => {
  const [lines, setLines] = useState([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let stopped = false;
    const pause = () => new Promise((resolve) => setTimeout(resolve, STEP));
    const run = async () => {
      if (sessionStorage.getItem('onus-checked')) return setDone(true);
      const info = await fetch('/api/device')
        .then((res) => res.json())
        .catch(() => null);
      const steps = [
        info && `IP address: ${info.ip}`,
        info && `Device: ${info.device}`,
        `Screen: ${screen.width}×${screen.height} @${window.devicePixelRatio}x`,
        `Language: ${navigator.language}`,
        info && `Access: ${info.access}`,
        'Opening your studio…',
      ].filter(Boolean);
      for (let i = 1; i <= steps.length; i++) {
        if (stopped) return;
        setLines(steps.slice(0, i));
        await pause();
      }
      if (stopped) return;
      sessionStorage.setItem('onus-checked', '1');
      setDone(true);
    };
    run();
    return () => {
      stopped = true;
    };
  }, []);

  if (done) return null;

  return (
    <div
      role="status"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink"
    >
      <div className="w-72">
        <div className="mb-6 text-4xl font-black tracking-wide">ONUS</div>
        {['Checking your device…', ...lines].map((line) => (
          <p key={line} className="my-2 text-sm text-white/65">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
};

export default BootScreen;
