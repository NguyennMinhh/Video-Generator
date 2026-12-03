import { useState } from 'react'
import { useEditorStore } from '../../../store/editorStore'
import { api } from '../../../api/client'
import { buildDraft, splitScript } from '../../../utils/autoDraft'

export default function ContentTab() {
  const {
    content_text, setContentText,
    subtitles, setSubtitles,
    translations, setTranslations,
    images, reorderImages, subtitle_start, setSubtitleWindow, setTts,
  } = useEditorStore()

  const [ytUrl,       setYtUrl]       = useState('')
  const [loading,     setLoading]     = useState(null)  // 'youtube' | 'split' | 'translate'
  const [error,       setError]       = useState(null)
  const [source,      setSource]      = useState('manual')  // 'manual' | 'youtube'
  const [doTranslate, setDoTranslate] = useState(false)
  const [generateNarration, setGenerateNarration] = useState(false)
  const [draftMessage, setDraftMessage] = useState('')

  const autoBuild = async () => {
    setError(null)
    setDraftMessage('')
    if (!content_text.trim() || !images.length) {
      setError('Add story text and at least one image before auto-building.')
      return
    }
    setLoading('auto')
    try {
      let script = content_text.trim()
      const sourceLines = splitScript(script)
      if (doTranslate) {
        const sourceSegments = sourceLines.map((text, i) => ({ id: `auto-${i}`, text }))
        const { translations: result } = await api.post('/ai/translate', {
          segments: sourceSegments,
          source_lang: 'en',
          target_lang: 'vi',
        })
        const translated = new Map(result.map((item) => [item.id, item.vi_text]))
        script = sourceSegments.map((item) => translated.get(item.id) || item.text).join(' ')
        setTranslations(result)
      } else {
        setTranslations([])
      }

      let voiceDuration = 0
      if (generateNarration) {
        const voice = await api.post('/ai/tts', { text: script })
        setTts({ ...voice, volume: 1, source: 'api' })
        voiceDuration = voice.duration_seconds || 0
      }

      const draft = buildDraft(script, images.length, voiceDuration)
      reorderImages(images.map((img, index) => ({ ...img, duration_seconds: draft.imageDurations[index] })))
      setSubtitles(draft.subtitles)
      setSubtitleWindow(0, null)
      setDraftMessage(`Draft ready: ${draft.subtitles.length} subtitles, ${images.length} images, ~${draft.duration}s. Review timing before export.`)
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
      const translated = new Map(result.map((item) => [item.id, item.vi_text]))
      setSubtitles(segs.map((seg) => ({
        ...seg,
        source_text: seg.source_text || seg.text,
        text: translated.get(seg.id) || seg.text,
      })))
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
          {source === 'youtube' && (
            <span className="text-[10px] px-2 py-0.5 bg-zinc-700 rounded-full text-zinc-400">
              from YouTube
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
        {source === 'youtube' && (
          <span className="text-[10px] text-violet-400">recommended</span>
        )}
      </label>

      <div className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-3 space-y-3">
        <div>
          <p className="text-sm font-medium">Auto-build draft</p>
          <p className="text-xs text-zinc-400 mt-1">Create timed subtitles and fit your images to the story. Narration uses your configured TTS provider.</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input type="checkbox" checked={generateNarration}
            onChange={(e) => setGenerateNarration(e.target.checked)}
            className="accent-violet-500" />
          Generate narration too (requires a TTS API key)
        </label>
        <button onClick={autoBuild} disabled={!!loading || !content_text.trim() || !images.length}
          className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50">
          {loading === 'auto' ? 'Building draft...' : 'Auto-build from story + images'}
        </button>
        {!images.length && <p className="text-xs text-zinc-500">Upload images in the Images tab first.</p>}
        {draftMessage && <p className="text-xs text-green-400">{draftMessage}</p>}
      </div>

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
