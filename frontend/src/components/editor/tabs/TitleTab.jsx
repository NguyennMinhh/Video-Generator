import { useEditorStore } from '../../../store/editorStore'

const TITLE_STYLES = [
  { value: 'simple',    label: 'Simple',    desc: 'White text, soft shadow' },
  { value: 'bold_dark', label: 'Bold Dark', desc: 'White on dark background' },
  { value: 'elegant',   label: 'Elegant',   desc: 'Thin font, strong shadow' },
  { value: 'highlight', label: 'Highlight', desc: 'Yellow/red pop' },
  { value: 'cinematic', label: 'Cinematic', desc: 'Uppercase, wide spacing' },
]

const POSITIONS = [
  { value: 'top',    label: 'Top' },
  { value: 'center', label: 'Center' },
  { value: 'bottom', label: 'Bottom' },
]

export default function TitleTab() {
  const { title, setTitle } = useEditorStore()

  return (
    <div className="space-y-5">
      {/* Text */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Title Text</label>
        <input value={title.text}
          onChange={(e) => setTitle({ text: e.target.value })}
          placeholder="Enter your title..."
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500"
        />
      </div>

      {/* Timing */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Display Time (seconds)</label>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">From</label>
            <input type="number" min={0} step={0.5} value={title.start}
              onChange={(e) => setTitle({ start: Number(e.target.value) })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
          <span className="text-zinc-600 mt-5">→</span>
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">To</label>
            <input type="number" min={0} step={0.5} value={title.end}
              onChange={(e) => setTitle({ end: Number(e.target.value) })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Position preset */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Position Preset</label>
        <div className="grid grid-cols-3 gap-2">
          {POSITIONS.map((p) => (
            <button key={p.value} onClick={() => setTitle({ position: p.value, x: null, y: null })}
              className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                title.position === p.value && title.x == null && title.y == null
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* X / Y offset */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-zinc-400">Custom Position (X / Y)</label>
          {(title.x != null || title.y != null) && (
            <button
              onClick={() => setTitle({ x: null, y: null })}
              className="text-[10px] text-zinc-500 hover:text-violet-400">
              reset
            </button>
          )}
        </div>
        <p className="text-[10px] text-zinc-600 mb-2">
          Pixels from left / top of video. Leave blank to use preset.
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">X</label>
            <input
              type="number" min={0} step={1}
              value={title.x ?? ''}
              placeholder="auto"
              onChange={(e) => setTitle({ x: e.target.value !== '' ? Number(e.target.value) : null })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">Y</label>
            <input
              type="number" min={0} step={1}
              value={title.y ?? ''}
              placeholder="auto"
              onChange={(e) => setTitle({ y: e.target.value !== '' ? Number(e.target.value) : null })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Font size */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-zinc-400">Font Size</label>
          <span className="text-xs text-zinc-500">{title.font_size ?? 36}px</span>
        </div>
        <input
          type="range" min={16} max={96} step={2}
          value={title.font_size ?? 36}
          onChange={(e) => setTitle({ font_size: Number(e.target.value) })}
          className="w-full accent-violet-500 h-1.5"
        />
      </div>

      {/* Style */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Style</label>
        <div className="space-y-2">
          {TITLE_STYLES.map((s) => (
            <button key={s.value} onClick={() => setTitle({ style: s.value })}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                title.style === s.value
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}>
              <span className="text-sm font-medium">{s.label}</span>
              <span className={`text-xs ml-2 ${title.style === s.value ? 'text-violet-200' : 'text-zinc-500'}`}>
                {s.desc}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
