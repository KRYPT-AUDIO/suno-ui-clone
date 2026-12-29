const TICKS = Array.from({ length: 13 }, (_, i) => i);

const TickSlider = ({
  label,
  value,
  onChange,
  step = 1,
  format = (v) => `${v}%`,
}) => (
  <div className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-2 text-sm">
    <span className="w-24 shrink-0">{label}</span>
    <div className="relative h-8 min-w-0 flex-1">
      <div className="absolute inset-0 flex items-center justify-between px-1">
        {TICKS.map((tick) => (
          <span key={tick} className="h-6 w-px bg-white/15" />
        ))}
      </div>
      <span
        className="absolute top-0.5 h-7 w-2 rounded-full bg-accent"
        style={{ left: `calc(${value / 100} * (100% - 0.5rem))` }}
      />
      <input
        type="range"
        aria-label={label}
        min="0"
        max="100"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 h-full w-full opacity-0"
      />
    </div>
    <span className="w-10 text-right text-white/60">{format(value)}</span>
  </div>
);

export default TickSlider;
