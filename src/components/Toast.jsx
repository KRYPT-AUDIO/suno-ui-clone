'use client';

import { useApp } from 'components/AppProvider';

const Toast = () => {
  const { toast, dismissToast, play, setExpanded } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      className="pt-safe pointer-events-none fixed inset-x-3 top-0 z-[60] flex justify-center"
    >
      <button
        type="button"
        onClick={() => {
          if (toast.songId) {
            play(toast.songId);
            setExpanded(true);
          }
          dismissToast();
        }}
        className="glass pointer-events-auto mt-2 rounded-full px-5 py-3 text-sm"
      >
        {toast.message}
      </button>
    </div>
  );
};

export default Toast;
