import { useState, useRef } from 'react'
import { useEditorStore } from '../../../store/editorStore'
import { api } from '../../../api/client'

export default function ContentTab() {
  const {
    content_text, setContentText,
    subtitles, setSubtitles,
    translations, setTranslations,
    images, subtitle_start,
  } = useEditorStore()

  const [ytUrl,        setYtUrl]        = useState('')
  const [loading,      setLoading]      = useState(null)  // 'youtube' | 'split' | 'translate' | 'audio'
  const [error,        setError]        = useState(null)
  const [source,       setSource]       = useState('manual')  // 'manual' | 'youtube' | 'audio'
  const [doTranslate,  setDoTranslate]  = useState(false)
  const [audioFile,    setAudioFile]    = useState(null)
  const [audioLang,    setAudioLang]    = useState('vi')
  const audioInputRef = useRef(null)

  // ── Audio upload + transcribe ─────────────────────────────────────────────
  const transcribeAudio = async () => {
    if (!audioFile) return
    setLoading('audio')
    setError(null)
    try {
      const { path } = await api.upload('/media/audio', audioFile)
      const { segments } = await api.post('/ai/transcribe', {
        audio_path: path,
        language: audioLang || null,
      })
      setSubtitles(segments)
      setTranslations([])
      setSource('audio')
      if (doTranslate) await translateSegments(segments)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(null)
    }
  }

  // ── YouTube import ────────────────────────────────────────────────────────
  const fetchYoutube = async () => {
    if (!ytUrl.trim()) return
    setLoading('youtube')
    setError(null)
    try {
      const { text, segments } = await api.post('/ai/youtube-transcript', { url: ytUrl })
      setContentText(text)
      setSubtitles(segments)
      setSource('youtube')
      setDoTranslate(true)  // auto-check translate when from YouTube
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(null)
    }
  }

  // ── Split content into subtitle segments ──────────────────────────────────
  const splitIntoSubtitles = async () => {
    if (!content_text.trim()) return
    setLoading('split')
    setError(null)

    const sentences = content_text.match(/[^.!?。！？\n]+[.!?。！？\n]*/g)
      ?? content_text.split('\n').filter(Boolean)

    const total = images.reduce((s, i) => s + (i.duration_seconds || 5), 0) || sentences.length * 3
    const start = subtitle_start || 0
    const dur   = (total - start) / sentences.length

    const segs = sentences.map((text, i) => ({
      id:    `t${i}`,
      start: parseFloat((start + i * dur).toFixed(2)),
      end:   parseFloat((start + (i + 1) * dur - 0.2).toFixed(2)),
      text:  text.trim(),
    })).filter(s => s.text)

    setSubtitles(segs)
    setTranslations([])  // clear stale translations

    // Auto-translate if checkbox is on
    if (doTranslate) {
      await translateSegments(segs)
    }
    setLoading(null)
  }

  // ── Translate ─────────────────────────────────────────────────────────────
  const translateSegments = async (segs = subtitles) => {
    if (!segs.length) return
    setLoading('translate')
    setError(null)
    try {
      const { translations: result } = await api.post('/ai/translate', {
        segments:    segs.map((s) => ({ id: s.id, text: s.text })),
        source_lang: 'en',
        target_lang: 'vi',
      })
      setTranslations(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(null)
    }
  }

  const translationMap = Object.fromEntries(translations.map((t) => [t.id, t.vi_text]))
  const hasSubtitles   = subtitles.length > 0
  const hasTranslation = translations.length > 0

  return (
    <div className="space-y-4">

      {/* ── Audio upload + transcribe ── */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">
          Transcribe Audio
        </label>
        <div className="flex gap-2 mb-2">
          <button
            onClick={() => audioInputRef.current?.click()}
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-left truncate hover:border-zinc-500 transition-colors">
            {audioFile ? audioFile.name : 'Choose audio file…'}
          </button>
          <select
            value={audioLang}
            onChange={(e) => setAudioLang(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-2 text-sm outline-none focus:border-violet-500">
            <option value="vi">VI</option>
            <option value="en">EN</option>
            <option value="ja">JA</option>
            <option value="zh">ZH</option>
            <option value="ko">KO</option>
            <option value="">Auto</option>
          </select>
          <button
            onClick={transcribeAudio}
            disabled={!audioFile || loading === 'audio'}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm disabled:opacity-50 whitespace-nowrap">
            {loading === 'audio' ? 'Transcribing…' : 'Transcribe'}
          </button>
        </div>
        <input
          ref={audioInputRef}
          type="file"
          accept=".mp3,.wav,.ogg,.m4a"
          className="hidden"
          onChange={(e) => setAudioFile(e.target.files[0] ?? null)}
        />
      </div>

      {/* ── YouTube import ── */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">
          Import from YouTube
        </label>
        <div className="flex gap-2">
          <input value={ytUrl} onChange={(e) => setYtUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchYoutube()}
            placeholder="https://youtube.com/watch?v=..."
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500"
          />
          <button onClick={fetchYoutube} disabled={!ytUrl.trim() || loading === 'youtube'}
            className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm disabled:opacity-50 whitespace-nowrap">
            {loading === 'youtube' ? '...' : 'Fetch'}
          </button>
        </div>
      </div>

      {/* ── Story text ── */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-medium text-zinc-400">Story Content</label>
          {(source === 'youtube' || source === 'audio') && (
            <span className="text-[10px] px-2 py-0.5 bg-zinc-700 rounded-full text-zinc-400">
              from {source === 'youtube' ? 'YouTube' : 'audio'}
            </span>
          )}
        </div>
        <textarea value={content_text}
          onChange={(e) => { setContentText(e.target.value); setSource('manual') }}
          placeholder="Paste or type your story here..."
          rows={7}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500 resize-none"
        />
      </div>

      {/* ── Translate checkbox — only shown when source is YouTube or manual opt-in ── */}
      <label className="flex items-center gap-3 cursor-pointer select-none">
        <input type="checkbox"
          checked={doTranslate}
          onChange={(e) => setDoTranslate(e.target.checked)}
          className="w-4 h-4 accent-violet-500 rounded"
        />
        <span className="text-sm text-zinc-300">Translate to Vietnamese (EN → VI)</span>
        {(source === 'youtube' || source === 'audio') && (
          <span className="text-[10px] text-violet-400">recommended</span>
        )}
      </label>

      {/* ── Split button ── */}
      <button
        onClick={splitIntoSubtitles}
        disabled={!content_text.trim() || loading === 'split' || loading === 'translate'}
        className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50 transition-colors">
        {loading === 'split'
          ? 'Splitting...'
          : loading === 'translate'
          ? 'Translating...'
          : hasSubtitles
          ? 'Re-split into Subtitles'
          : 'Split into Subtitles'}
      </button>

      {/* ── Error ── */}
      {error && (
        <p className="text-red-400 text-xs bg-red-900/20 rounded-lg px-3 py-2">{error}</p>
      )}

      {/* ── Subtitle segments ── */}
      {hasSubtitles && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-zinc-400">{subtitles.length} segments</span>
            {doTranslate && !hasTranslation && (
              <button
                onClick={() => translateSegments()}
                disabled={loading === 'translate'}
                className="text-xs px-3 py-1 rounded-lg bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50">
                {loading === 'translate' ? 'Translating...' : 'Translate now'}
              </button>
            )}
            {hasTranslation && (
              <span className="text-[10px] text-violet-400">✓ Translated</span>
            )}
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {subtitles.map((seg) => (
              <div key={seg.id} className="bg-zinc-800 rounded-lg px-3 py-2 text-xs">
                <span className="text-zinc-500 mr-2">
                  {seg.start.toFixed(1)}s–{seg.end.toFixed(1)}s
                </span>
                <span className="text-zinc-200">{seg.text}</span>
                {translationMap[seg.id] && (
                  <p className="text-violet-300 mt-1 leading-relaxed">
                    {translationMap[seg.id]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
