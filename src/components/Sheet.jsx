'use client';

import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import clsx from 'clsx';

// Bottom sheet on phones, centred dialog on larger screens.
const Sheet = ({ open, onClose, title, full, children }) => (
  <Dialog open={open} onClose={onClose} className="relative z-50">
    <div className="fixed inset-0 bg-black/60" aria-hidden="true" />
    <div className="fixed inset-0 flex items-end justify-center lg:items-center">
      <DialogPanel
        className={clsx(
          'sheet-in pb-safe flex w-full flex-col rounded-t-[2rem] border border-white/5 bg-surface lg:max-w-md lg:rounded-[2rem]',
          full ? 'h-[94dvh] lg:h-[80dvh] lg:max-w-2xl' : 'max-h-[90dvh]',
        )}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="mx-auto flex h-6 w-24 shrink-0 items-center justify-center"
        >
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </button>
        {title && (
          <DialogTitle className="pb-3 text-center font-bold">
            {title}
          </DialogTitle>
        )}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4">
          {children}
        </div>
      </DialogPanel>
    </div>
  </Dialog>
);

export default Sheet;
