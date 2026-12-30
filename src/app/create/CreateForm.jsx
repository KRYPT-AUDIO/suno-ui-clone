'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  MusicalNoteIcon,
  PlusIcon,
} from '@heroicons/react/20/solid';
import {
  ArrowPathIcon,
  ArrowsPointingOutIcon,
  SparklesIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import clsx from 'clsx';
import Sheet from 'components/Sheet';
import { useApp } from 'components/AppProvider';
import TickSlider from './TickSlider';
import {
  getRandomDescriptiveGenre,
  getRandomLyrics,
  getRandomPrompt,
} from 'utils/random';

const card = 'panel';
const chip =
  'flex shrink-0 items-center gap-1.5 rounded-full bg-white/5 px-4 py-2 text-sm';
const field =
  'w-full resize-none border-0 bg-transparent text-base placeholder:text-white/35 focus:ring-0';
const tags = () =>
  Array.from({ length: 6 }, () => getRandomDescriptiveGenre().split(' ').pop());

const Dropdown = ({ label, className, options, value, onSelect }) => (
  <Menu>
    <MenuButton className={clsx('flex items-center gap-1', className)}>
      {label}
      <ChevronDownIcon className="h-4 w-4" />
    </MenuButton>
    <MenuItems
      anchor="bottom"
      className="glass z-30 mt-2 w-56 rounded-3xl p-2 focus:outline-none"
    >
      {options.map((option) => (
        <MenuItem key={option.value}>
          <button
            type="button"
            onClick={() => onSelect(option.value)}
            className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left data-[focus]:bg-white/10"
          >
            <CheckIcon
              className={clsx('h-4 w-4', option.value !== value && 'invisible')}
            />
            {option.label}
          </button>
        </MenuItem>
      ))}
    </MenuItems>
  </Menu>
);

const Section = ({ title, open, onToggle, children }) => (
  <section className={card}>
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="flex w-full items-center gap-2 p-4 text-sm font-medium"
    >
      {open ? (
        <ChevronDownIcon className="h-4 w-4" />
      ) : (
        <ChevronRightIcon className="h-4 w-4" />
      )}
      {title}
    </button>
    {open && <div className="px-3 pb-3">{children}</div>}
  </section>
);

const CreateForm = () => {
  const router = useRouter();
  const app = useApp();
  const { draft, updateDraft: set } = app;
  const simple = draft.mode === 'simple';
  const [open, setOpen] = useState({ lyrics: true, styles: true, more: false });
  const [editor, setEditor] = useState(null);
  const [hint, setHint] = useState('Describe your song');
  const [suggestions, setSuggestions] = useState([]);

  // Random content is picked after mount so server and client HTML match.
  useEffect(() => {
    setHint(getRandomPrompt());
    setSuggestions(tags());
  }, []);

  const flip = (key) => () => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const addStyle = (tag) =>
    set({ styles: draft.styles ? `${draft.styles}, ${tag}` : tag });
  const ready = simple
    ? !!(draft.prompt || draft.lyrics || draft.styles)
    : !!(draft.styles || draft.lyrics);
  const dirty = ready || !!draft.title;

  const [starting, setStarting] = useState(false);
  const create = async () => {
    setStarting(true);
    const started = await app.generate();
    setStarting(false);
    if (!started) return;
    app.resetDraft();
    if (window.matchMedia('(max-width: 1023px)').matches)
      router.push('/library');
  };

  const tools = (key, random) => (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => set({ [key]: random() })}
        aria-label="Surprise me"
        className={chip}
      >
        <SparklesIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => setEditor(key)}
        aria-label="Expand"
        className={chip}
      >
        <ArrowsPointingOutIcon className="h-5 w-5" />
      </button>
    </div>
  );

  const sliders = (
    <div className="space-y-2">
      <input
        value={draft.exclude}
        onChange={(e) => set({ exclude: e.target.value })}
        placeholder="Exclude styles"
        aria-label="Exclude styles"
        className={clsx(field, 'rounded-2xl bg-white/5')}
      />
      <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-2 text-sm">
        Vocal Gender
        <div className="flex gap-1">
          {['Male', 'Female'].map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={draft.gender === g}
              onClick={() => set({ gender: draft.gender === g ? null : g })}
              className={clsx(
                'rounded-full px-3 py-1',
                draft.gender === g ? 'bg-white/20' : 'text-white/40',
              )}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
      <TickSlider
        label="Weirdness"
        value={draft.weirdness}
        onChange={(weirdness) => set({ weirdness })}
      />
      <TickSlider
        label="Style Influence"
        value={draft.influence}
        onChange={(influence) => set({ influence })}
      />
      <TickSlider
        label="Variety"
        value={draft.variety}
        onChange={(variety) => set({ variety })}
        step={25}
        format={(v) => (v ? `${v}%` : 'Off')}
      />
    </div>
  );

  return (
    <div className="pt-safe flex h-full flex-col">
      <header className="relative flex h-14 shrink-0 items-center justify-center px-4">
        <Dropdown
          className="text-base font-medium"
          label={simple ? 'Simple' : 'Advanced'}
          value={draft.mode}
          onSelect={(mode) => set({ mode })}
          options={[
            { label: 'Simple', value: 'simple' },
            { label: 'Advanced', value: 'advanced' },
          ]}
        />
        <div className="absolute right-4">
          <Dropdown
            className="rounded-full bg-white/10 px-3 py-2 text-sm"
            label={app.model.name}
            value={app.model.id}
            onSelect={(id) => app.setModel(app.models.find((m) => m.id === id))}
            options={app.models.map((m) => ({
              label: `${m.name} · ${m.price}`,
              value: m.id,
            }))}
          />
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 pb-3">
        {simple ? (
          <div className={clsx(card, 'p-3')}>
            <div className="flex flex-wrap gap-2">
              {[
                ['Audio', () => app.notify("Audio upload isn't wired up yet")],
                ['Styles', () => setEditor('styles')],
                ['Lyrics', () => setEditor('lyrics')],
                ['Voice', () => app.notify("Voices aren't wired up yet")],
              ].map(([name, action]) => (
                <button
                  key={name}
                  type="button"
                  onClick={action}
                  className={clsx(
                    chip,
                    draft[name.toLowerCase()] && 'ring-1 ring-accent',
                  )}
                >
                  <PlusIcon className="h-4 w-4" />
                  {name}
                </button>
              ))}
            </div>
            <textarea
              rows={8}
              value={draft.prompt}
              onChange={(e) => set({ prompt: e.target.value })}
              placeholder={hint}
              aria-label="Song description"
              className={clsx(field, 'mt-3 px-1')}
            />
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => set({ prompt: getRandomPrompt() })}
                className={chip}
              >
                <SparklesIcon className="h-4 w-4" />
                Surprise me
              </button>
              <button
                type="button"
                onClick={() => setEditor('more')}
                className={chip}
              >
                Advanced
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 divide-x divide-white/10 rounded-full bg-surface py-3 text-sm">
              {['Audio', 'Voice'].map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => app.notify(`${name} isn't wired up yet`)}
                >
                  + {name}
                </button>
              ))}
            </div>
            <Section
              title="Lyrics"
              open={open.lyrics}
              onToggle={flip('lyrics')}
            >
              <textarea
                rows={5}
                disabled={draft.instrumental}
                value={draft.lyrics}
                onChange={(e) => set({ lyrics: e.target.value })}
                placeholder="Write lyrics or a prompt, or leave empty for instrumental"
                aria-label="Lyrics"
                className={clsx(field, 'px-1 disabled:opacity-30')}
              />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-pressed={draft.instrumental}
                  onClick={() => set({ instrumental: !draft.instrumental })}
                  className={clsx(
                    chip,
                    draft.instrumental && '!bg-white !text-black',
                  )}
                >
                  <CheckIcon className="h-4 w-4" />
                  Instrumental
                </button>
                {tools('lyrics', getRandomLyrics)}
              </div>
            </Section>
            <Section
              title="Styles"
              open={open.styles}
              onToggle={flip('styles')}
            >
              <textarea
                rows={3}
                value={draft.styles}
                onChange={(e) => set({ styles: e.target.value })}
                placeholder="Describe what you want your song to sound like"
                aria-label="Styles"
                className={clsx(field, 'px-1')}
              />
              <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
                <button
                  type="button"
                  aria-label="More suggestions"
                  onClick={() => setSuggestions(tags())}
                  className={chip}
                >
                  <ArrowPathIcon className="h-4 w-4" />
                </button>
                {suggestions.map((tag, i) => (
                  <button
                    key={`${tag}-${i}`}
                    type="button"
                    onClick={() => addStyle(tag)}
                    className={chip}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              {tools('styles', getRandomDescriptiveGenre)}
            </Section>
            <Section
              title="More Options"
              open={open.more}
              onToggle={flip('more')}
            >
              {sliders}
            </Section>
            <label className={clsx(card, 'flex items-center gap-2 px-4 py-1')}>
              <MusicalNoteIcon className="h-4 w-4 text-white/40" />
              <input
                value={draft.title}
                onChange={(e) => set({ title: e.target.value })}
                placeholder="Song Title"
                aria-label="Song title"
                className={field}
              />
            </label>
          </>
        )}
        {['treblo', 'modal'].includes(app.model.id) && (
          <div className="flex items-center gap-2 px-1 text-sm">
            <span className="mr-auto text-muted">Length</span>
            {[null, 60, 120, 180, 240].map((seconds) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={draft.length === seconds}
                onClick={() => set({ length: seconds })}
                className={clsx(
                  'rounded-full px-3 py-1.5',
                  draft.length === seconds ? 'bg-white/20' : 'text-white/40',
                )}
              >
                {seconds ? `${seconds / 60}m` : 'Auto'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom padding clears the floating tab bar and mini player. */}
      <div
        className={clsx(
          'flex shrink-0 gap-2 px-3',
          app.current ? 'pb-40 lg:pb-24' : 'pb-24 lg:pb-4',
        )}
      >
        {dirty && (
          <button
            type="button"
            aria-label="Clear form"
            onClick={app.resetDraft}
            className="rounded-full bg-surface p-4"
          >
            <TrashIcon className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          disabled={!ready || starting}
          onClick={create}
          className={clsx(
            'flex flex-1 items-center justify-center gap-2 rounded-[13px] py-4 font-medium',
            ready ? 'create-gradient' : 'bg-secondary text-white/35',
          )}
        >
          <MusicalNoteIcon className="h-5 w-5" />
          Create
        </button>
      </div>

      <Sheet
        open={editor === 'lyrics' || editor === 'styles'}
        onClose={() => setEditor(null)}
        full
      >
        {(editor === 'lyrics' || editor === 'styles') && (
          <>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                aria-label="Clear"
                onClick={() => set({ [editor]: '' })}
                className={chip}
              >
                <TrashIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Surprise me"
                onClick={() =>
                  set({
                    [editor]:
                      editor === 'lyrics'
                        ? getRandomLyrics()
                        : getRandomDescriptiveGenre(),
                  })
                }
                className={chip}
              >
                <SparklesIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Done"
                onClick={() => setEditor(null)}
                className="rounded-full bg-accent p-2"
              >
                <CheckIcon className="h-5 w-5" />
              </button>
            </div>
            <h2 className="mt-3 px-1 text-2xl font-bold capitalize">
              {editor}
            </h2>
            <textarea
              value={draft[editor]}
              onChange={(e) => set({ [editor]: e.target.value })}
              placeholder={
                editor === 'lyrics'
                  ? '[Verse 1]\nWrite an interesting story\n\n[Chorus]\nMake something they can’t forget'
                  : 'Describe what you want your song to sound like'
              }
              aria-label={editor}
              className={clsx(field, 'min-h-0 flex-1 px-1')}
            />
            {editor === 'styles' && (
              <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto">
                {suggestions.map((tag, i) => (
                  <button
                    key={`${tag}-${i}`}
                    type="button"
                    onClick={() => addStyle(tag)}
                    className={chip}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </Sheet>
      <Sheet
        open={editor === 'more'}
        onClose={() => setEditor(null)}
        title="Advanced"
      >
        {sliders}
      </Sheet>
    </div>
  );
};

export default CreateForm;
