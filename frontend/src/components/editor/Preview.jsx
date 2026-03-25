import { useEffect, useRef } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { staticUrl } from '../../api/client'

export default function Preview() {
  const {
    images, title, subtitles, subtitle_style, subtitle_position, subtitle_font_size,
    show_subtitles,
    overlay_effects, audio, orientation, currentTime, setCurrentTime,
    isPlaying, setIsPlaying,
    transcript_timestamp_interval,
    manual_duration, setManualDuration,
  } = useEditorStore()

  const canvasRef  = useRef(null)
  const timerRef   = useRef(null)
  const bgmRef     = useRef(null)
  const ttsRef     = useRef(null)
  const sfxRefs    = useRef({})   // { [sfx.id]: HTMLAudioElement }
  const sfxFiredAt = useRef({})   // track last fired time to avoid double-trigger

  // Priority: manual override → TTS audio → last subtitle end → last image start+10 → 30s
  const totalDuration = (() => {
    if (manual_duration)                return manual_duration
    if (audio.tts?.duration_seconds)    return audio.tts.duration_seconds
    if (subtitles.length)               return subtitles[subtitles.length - 1].end
    if (images.length)                  return Math.max(...images.map((i) => i.start_time ?? 0)) + 10
    return 30
  })()

  // ── Active image at currentTime (images sorted by start_time) ─────────────
  const activeImage = (() => {
    if (!images.length) return null
    let active = images[0]
    for (const img of images) {
      if ((img.start_time ?? 0) <= currentTime) active = img
      else break
    }
    return active
  })()

  // ── Active subtitle ─────────────────────────────────────────────────────
  const activeSub = subtitles.find(
    (s) => currentTime >= s.start && currentTime <= s.end
  )

  // ── Playback timer ──────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        const t    = useEditorStore.getState().currentTime
        const next = parseFloat((t + 0.1).toFixed(2))
        if (next >= totalDuration) {
          setIsPlaying(false)
          setCurrentTime(totalDuration)
        } else {
          setCurrentTime(next)
        }
      }, 100)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isPlaying, totalDuration])

  // ── Play / Pause all audio when isPlaying changes ───────────────────────
  useEffect(() => {
    if (isPlaying) {
      // BGM
      if (bgmRef.current) {
        bgmRef.current.volume = audio.bgm?.volume ?? 0.3
        bgmRef.current.play().catch(() => {})
      }
      // TTS / voice
      if (ttsRef.current) {
        ttsRef.current.volume = audio.tts?.volume ?? 1
        ttsRef.current.play().catch(() => {})
      }
    } else {
      bgmRef.current?.pause()
      ttsRef.current?.pause()
      // Pause all SFX
      Object.values(sfxRefs.current).forEach((el) => el?.pause())
    }
  }, [isPlaying])

  // ── Sync audio position when scrubber is dragged (not playing) ──────────
  useEffect(() => {
    if (isPlaying) return   // during playback the audio manages itself

    // BGM: loop-aware seek
    if (bgmRef.current && bgmRef.current.duration > 0) {
      bgmRef.current.currentTime = currentTime % bgmRef.current.duration
    }
    // TTS: seek to exact position
    if (ttsRef.current) {
      ttsRef.current.currentTime = Math.min(currentTime, ttsRef.current.duration || 0)
    }
    // Reset SFX fire tracker on seek
    sfxFiredAt.current = {}
  }, [currentTime, isPlaying])

  // ── Apply volume changes while playing ──────────────────────────────────
  useEffect(() => {
    if (bgmRef.current) bgmRef.current.volume = audio.bgm?.volume ?? 0.3
  }, [audio.bgm?.volume])

  useEffect(() => {
    if (ttsRef.current) ttsRef.current.volume = audio.tts?.volume ?? 1
  }, [audio.tts?.volume])

  // ── SFX: fire at their start_at timestamp ───────────────────────────────
  useEffect(() => {
    if (!isPlaying) return
    audio.sfx?.forEach((sfx) => {
      if (sfx.start_at == null) return
      const el = sfxRefs.current[sfx.id]
      if (!el) return
      const diff = currentTime - sfx.start_at
      // Fire once per SFX per playback: within 200ms window, not fired yet
      if (diff >= 0 && diff < 0.2 && sfxFiredAt.current[sfx.id] !== sfx.start_at) {
        sfxFiredAt.current[sfx.id] = sfx.start_at
        el.volume       = sfx.volume ?? 1
        el.currentTime  = 0
        el.play().catch(() => {})
      }
    })
  }, [currentTime, isPlaying, audio.sfx])

  // ── Reset SFX fire tracker when stopping ────────────────────────────────
  useEffect(() => {
    if (!isPlaying) sfxFiredAt.current = {}
  }, [isPlaying])

  // ── Canvas overlays ─────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (title.text && currentTime >= title.start && currentTime <= title.end) {
      drawTitle(ctx, title, canvas.width, canvas.height)
    }
    if (activeSub && show_subtitles) {
      drawSubtitle(ctx, activeSub.text, subtitle_style, subtitle_position, canvas.width, canvas.height, subtitle_font_size)
    }
    if (overlay_effects.vignette) {
      drawVignette(ctx, canvas.width, canvas.height)
    }
  }, [currentTime, title, activeSub, subtitle_style, subtitle_position, subtitle_font_size, show_subtitles, overlay_effects])

  const togglePlay = () => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0)
      // Rewind audio
      if (bgmRef.current) bgmRef.current.currentTime = 0
      if (ttsRef.current) ttsRef.current.currentTime = 0
      sfxFiredAt.current = {}
    }
    setIsPlaying(!isPlaying)
  }

  const safeTime = typeof currentTime === 'number' ? currentTime : 0
  const previewW = orientation === 'vertical' ? 270 : 480
  const previewH = orientation === 'vertical' ? 480 : 270

  // ── Transcript: compute which segments show their timemark ─────────────────
  const transcriptLines = (() => {
    if (!subtitles.length) return []
    let lastShown = -Infinity
    return subtitles.map((seg) => {
      const show = transcript_timestamp_interval === 0 || seg.start - lastShown >= transcript_timestamp_interval
      if (show) lastShown = seg.start
      return { seg, showMark: show }
    })
  })()

  return (
    <div className="flex items-start gap-4">

      {/* ── Transcript panel — left of video, editor only ── */}
      {subtitles.length > 0 && (
        <div
          className="flex flex-col bg-zinc-900 rounded-xl border border-zinc-700 flex-shrink-0"
          style={{ width: 480, height: previewH }}>
          {/* Header: title + live timer */}
          <div className="px-4 pt-3 pb-2 border-b border-zinc-800 flex-shrink-0 flex items-center justify-between">
            <div>
              <span className="text-sm font-semibold text-zinc-200 block">Transcript</span>
              <span className="text-[10px] text-zinc-500">Highlighted = currently playing</span>
            </div>
            <div className="text-right">
              <span className="text-lg font-mono font-bold text-violet-400 block">
                {formatMilliTime(safeTime)}
              </span>
              <span className="text-[10px] text-zinc-600 font-mono">
                / {formatMilliTime(totalDuration)}
              </span>
            </div>
          </div>
          {/* Segment lines */}
          <div className="overflow-y-auto flex-1 px-4 py-3 space-y-2">
            {transcriptLines.map(({ seg, showMark }) => (
              <div key={seg.id}
                className={`leading-snug ${
                  activeSub?.id === seg.id ? 'text-violet-300' : 'text-zinc-400'
                }`}>
                {showMark && (
                  <span className="text-violet-500 font-mono block text-xs font-semibold mb-0.5">
                    {formatTimemark(seg.start)}
                  </span>
                )}
                <span className="text-sm">{seg.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Video + controls — right column ── */}
      <div className="flex flex-col items-center gap-4">
        {/* Video frame */}
        <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-zinc-700"
          style={{ width: previewW, height: previewH }}>
          {activeImage
            ? <img src={staticUrl(activeImage.url)} alt=""
                className="absolute inset-0 w-full h-full object-cover" />
            : <div className="absolute inset-0 bg-zinc-800 flex items-center justify-center text-zinc-600 text-sm">
                Add images to preview
              </div>
          }
          <canvas ref={canvasRef} width={previewW} height={previewH}
            className="absolute inset-0 w-full h-full" />
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 w-full" style={{ maxWidth: previewW }}>
          <button onClick={togglePlay}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-zinc-700 hover:bg-violet-600 transition-colors text-sm flex-shrink-0">
            {isPlaying ? '⏸' : '▶'}
          </button>
          <input type="range" min={0} max={totalDuration || 1} step={0.1}
            value={safeTime}
            onChange={(e) => { setIsPlaying(false); setCurrentTime(Number(e.target.value)) }}
            className="flex-1 accent-violet-500 h-1.5"
          />
          <span className="text-xs text-zinc-500 flex-shrink-0">{safeTime.toFixed(1)}s</span>
        </div>

        {/* Duration row */}
        <div className="flex items-center gap-2 w-full" style={{ maxWidth: previewW }}>
          <span className="text-[10px] text-zinc-600 flex-shrink-0">Duration</span>
          <input
            type="number" min={1} step={1}
            value={manual_duration ?? totalDuration.toFixed(1)}
            onChange={(e) => setManualDuration(e.target.value ? Number(e.target.value) : null)}
            className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-center outline-none focus:border-violet-500"
          />
          <span className="text-[10px] text-zinc-600">s</span>
          {manual_duration && (
            <button
              onClick={() => setManualDuration(null)}
              className="text-[10px] text-zinc-500 hover:text-violet-400 ml-1">
              reset to auto
            </button>
          )}
          {!manual_duration && (
            <span className="text-[10px] text-zinc-600 italic">
              {audio.tts?.duration_seconds ? 'from audio' : subtitles.length ? 'from transcript' : 'default'}
            </span>
          )}
        </div>

        {/* Volume indicators */}
        {(audio.bgm || audio.tts || audio.sfx?.length > 0) && (
          <div className="flex gap-3 text-[10px] text-zinc-600" style={{ maxWidth: previewW }}>
            {audio.bgm && <span>♪ BGM {Math.round((audio.bgm.volume ?? 0.3) * 100)}%</span>}
            {audio.tts && <span>🎙 Voice {Math.round((audio.tts.volume ?? 1) * 100)}%</span>}
            {audio.sfx?.length > 0 && <span>🔊 {audio.sfx.length} SFX</span>}
          </div>
        )}
      </div>

      {/* Hidden audio elements */}
      {audio.bgm?.url && (
        <audio ref={bgmRef} src={staticUrl(audio.bgm.url)} loop preload="auto"
          style={{ display: 'none' }} />
      )}
      {audio.tts?.url && (
        <audio ref={ttsRef} src={staticUrl(audio.tts.url)} preload="auto"
          style={{ display: 'none' }} />
      )}
      {/* SFX audio elements — one per SFX entry */}
      {audio.sfx?.map((sfx) => (
        sfx.url && (
          <audio key={sfx.id} preload="auto"
            src={staticUrl(sfx.url)}
            ref={(el) => { if (el) sfxRefs.current[sfx.id] = el }}
            style={{ display: 'none' }}
          />
        )
      ))}
    </div>
  )
}


// ── Time helpers (editor UI only) ────────────────────────────────────────────

function formatTimemark(seconds) {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function formatMilliTime(seconds) {
  const totalMs = Math.round((seconds ?? 0) * 1000)
  const ms  = totalMs % 1000
  const s   = Math.floor(totalMs / 1000) % 60
  const m   = Math.floor(totalMs / 60000)
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}

// ── Canvas drawing helpers ────────────────────────────────────────────────────

function drawTitle(ctx, title, w, h) {
  ctx.save()
  const fontSize = title.font_size ?? 36
  const yMap     = { top: h * 0.1, center: h * 0.5, bottom: h * 0.85 }
  const x        = title.x != null ? title.x : w / 2
  const y        = title.y != null ? title.y : (yMap[title.position] ?? h * 0.5)
  const half     = fontSize / 2

  ctx.font         = `bold ${fontSize}px sans-serif`
  ctx.textAlign    = title.x != null ? 'left' : 'center'
  ctx.textBaseline = 'middle'

  if (title.style === 'bold_dark') {
    const metrics = ctx.measureText(title.text)
    const rx = title.x != null ? x - 12 : x - metrics.width / 2 - 12
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(rx, y - half - 4, metrics.width + 24, fontSize + 8)
    ctx.fillStyle = 'white'
  } else if (title.style === 'highlight') {
    ctx.fillStyle = '#FBBF24'
    ctx.fillText(title.text, x, y)
    ctx.restore()
    return
  } else {
    ctx.shadowColor = 'black'
    ctx.shadowBlur  = 8
    ctx.fillStyle   = 'white'
  }
  ctx.fillText(title.text, x, y)
  ctx.restore()
}

function drawSubtitle(ctx, text, style, position, w, h, fontSize = 22) {
  ctx.save()
  const y    = position === 'top' ? h * 0.08 : h * 0.88
  const half = fontSize / 2
  ctx.font         = `bold ${fontSize}px sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'

  if (style === 'netflix') {
    const m = ctx.measureText(text)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(w / 2 - m.width / 2 - 8, y - half - 4, m.width + 16, fontSize + 8)
    ctx.fillStyle = 'white'
  } else if (style === 'bold_pop') {
    ctx.strokeStyle = 'black'
    ctx.lineWidth   = 4
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle   = '#FBBF24'
  } else {
    ctx.strokeStyle = 'black'
    ctx.lineWidth   = 3
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle   = 'white'
  }
  ctx.fillText(text, w / 2, y)
  ctx.restore()
}

function drawVignette(ctx, w, h) {
  const gradient = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(1, 'rgba(0,0,0,0.6)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
}
