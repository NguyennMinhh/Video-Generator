import { useState } from 'react'
import { useEditorStore } from '../../../store/editorStore'

const SUBTITLE_STYLES = [
  { value: 'classic',  label: 'Classic',  desc: 'White text, black border' },
  { value: 'netflix',  label: 'Netflix',  desc: 'White on semi-transparent bg' },
  { value: 'bold_pop', label: 'Bold Pop', desc: 'Yellow with thick black border' },
  { value: 'minimal',  label: 'Minimal',  desc: 'Small white text, fade in/out' },
]

export default function SubtitlesTab() {
  const {
    subtitles, setSubtitles, updateSubtitle, deleteSubtitle,
    subtitle_style, setSubtitleStyle,
    subtitle_position, setSubtitlePosition,
    subtitle_start, subtitle_end, setSubtitleWindow,
    subtitle_font_size, setSubtitleFontSize,
    show_subtitles, setShowSubtitles,
    transcript_timestamp_interval, setTranscriptTimestampInterval,
    title,
  } = useEditorStore()

  const [maxWords, setMaxWords] = useState(10)

  const splitLongSegments = () => {
    const result = []
    for (const seg of subtitles) {
      const words = seg.text.trim().split(/\s+/)
      if (words.length <= maxWords) {
        result.push(seg)
        continue
      }
      const chunks = []
      for (let i = 0; i < words.length; i += maxWords) {
        chunks.push(words.slice(i, i + maxWords).join(' '))
      }
      const chunkDur = (seg.end - seg.start) / chunks.length
      chunks.forEach((text, idx) => {
        result.push({
          id:    `${seg.id}_${idx}`,
          start: parseFloat((seg.start + idx * chunkDur).toFixed(2)),
          end:   parseFloat((seg.start + (idx + 1) * chunkDur - 0.1).toFixed(2)),
          text,
        })
      })
    }
    setSubtitles(result)
  }

  const translationMap = Object.fromEntries(
    useEditorStore.getState().translations.map((t) => [t.id, t.vi_text])
  )

  return (
    <div className="space-y-5">

      {/* Show subtitles on video */}
      <label className="flex items-center justify-between cursor-pointer select-none">
        <div>
          <span className="text-xs font-medium text-zinc-300 block">Show subtitles on video</span>
          <span className="text-[10px] text-zinc-600">Toggle subtitle overlay on the preview</span>
        </div>
        <button
          onClick={() => setShowSubtitles(!show_subtitles)}
          className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
            show_subtitles ? 'bg-violet-600' : 'bg-zinc-700'
          }`}>
          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            show_subtitles ? 'translate-x-5' : 'translate-x-0.5'
          }`} />
        </button>
      </label>

      {/* Transcript timestamp interval */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-zinc-400">Timestamp frequency</label>
          <span className="text-xs text-zinc-500 font-mono">
            {transcript_timestamp_interval === 0 ? 'every segment' : `every ${transcript_timestamp_interval}s`}
          </span>
        </div>
        <p className="text-[10px] text-zinc-600 mb-2">How often timestamps appear in the transcript panel</p>
        <input
          type="range" min={0} max={30} step={1}
          value={transcript_timestamp_interval}
          onChange={(e) => setTranscriptTimestampInterval(Number(e.target.value))}
          className="w-full accent-violet-500 h-1.5"
        />
      </div>

      {/* Timing window */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-1">
          Display Window (seconds)
        </label>
        <p className="text-[10px] text-zinc-600 mb-2">
          Set start after title ends (currently title ends at {title.end}s)
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">Start from</label>
            <input type="number" min={0} step={0.5} value={subtitle_start}
              onChange={(e) => setSubtitleWindow(Number(e.target.value), subtitle_end)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
          <span className="text-zinc-600 mt-5">→</span>
          <div className="flex-1">
            <label className="text-[10px] text-zinc-600 block mb-1">End at (blank = video end)</label>
            <input type="number" min={0} step={0.5}
              value={subtitle_end ?? ''}
              placeholder="auto"
              onChange={(e) => setSubtitleWindow(subtitle_start, e.target.value ? Number(e.target.value) : null)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-center outline-none focus:border-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Position */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Position</label>
        <div className="grid grid-cols-2 gap-2">
          {['bottom', 'top'].map((p) => (
            <button key={p} onClick={() => setSubtitlePosition(p)}
              className={`py-2 rounded-lg text-xs capitalize transition-colors ${
                subtitle_position === p
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}>
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Style */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Style</label>
        <div className="space-y-2">
          {SUBTITLE_STYLES.map((s) => (
            <button key={s.value} onClick={() => setSubtitleStyle(s.value)}
              className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                subtitle_style === s.value
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}>
              <span className="text-sm font-medium">{s.label}</span>
              <span className={`text-xs ml-2 ${subtitle_style === s.value ? 'text-violet-200' : 'text-zinc-500'}`}>
                {s.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Font size */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-zinc-400">Font Size</label>
          <span className="text-xs text-zinc-500">{subtitle_font_size}px</span>
        </div>
        <input
          type="range" min={12} max={48} step={1}
          value={subtitle_font_size}
          onChange={(e) => setSubtitleFontSize(Number(e.target.value))}
          className="w-full accent-violet-500 h-1.5"
        />
      </div>

      {/* Max words per segment */}
      {subtitles.length > 0 && (
        <div>
          <label className="text-xs font-medium text-zinc-400 block mb-2">
            Split Long Segments
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number" min={1} max={30} step={1}
              value={maxWords}
              onChange={(e) => setMaxWords(Number(e.target.value))}
              className="w-16 bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1.5 text-sm text-center outline-none focus:border-violet-500"
            />
            <span className="text-xs text-zinc-500 flex-1">max words per segment</span>
            <button
              onClick={splitLongSegments}
              className="px-3 py-1.5 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs whitespace-nowrap">
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Segment list */}
      {subtitles.length === 0
        ? <p className="text-zinc-600 text-sm text-center py-4">
            No subtitles yet. Add content in the Content tab.
          </p>
        : (
          <div>
            <label className="text-xs font-medium text-zinc-400 block mb-2">
              Segments — click text to edit
            </label>
            <div className="space-y-2">
              {subtitles.map((seg) => (
                <div key={seg.id} className="bg-zinc-800 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex gap-2 items-center">
                      <input type="number" step={0.1}
                        value={seg.start}
                        onChange={(e) => updateSubtitle(seg.id, { start: Number(e.target.value) })}
                        className="w-14 bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-[10px] text-center"
                      />
                      <span className="text-zinc-600 text-[10px]">→</span>
                      <input type="number" step={0.1}
                        value={seg.end}
                        onChange={(e) => updateSubtitle(seg.id, { end: Number(e.target.value) })}
                        className="w-14 bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-[10px] text-center"
                      />
                    </div>
                    <button onClick={() => deleteSubtitle(seg.id)}
                      className="text-zinc-600 hover:text-red-400 text-xs">✕</button>
                  </div>
                  <textarea value={seg.text} rows={2}
                    onChange={(e) => updateSubtitle(seg.id, { text: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-xs resize-none outline-none focus:border-violet-500"
                  />
                  {translationMap[seg.id] && (
                    <p className="text-violet-300 text-[11px] mt-1.5 leading-relaxed">
                      {translationMap[seg.id]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      }
    </div>
  )
}
